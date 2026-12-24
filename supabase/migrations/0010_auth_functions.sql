-- 0010: sign-in throttling, security audit and the server's rights for authentication.
-- Admin access itself is already enforced by private.is_admin() (role admin AND aal2, 0002).
-- Recovery codes use public.mfa_recovery_codes (0002).

-- Attempt counters live in the database so every server instance sees the same number.
-- Buckets are hashes: no email address or IP address is stored here.
create table if not exists public.auth_throttle (
  bucket text primary key check (char_length(bucket) between 8 and 128),
  window_start timestamptz not null default now(),
  hits integer not null default 0
);
create index if not exists auth_throttle_window_idx on public.auth_throttle (window_start);

alter table public.auth_throttle enable row level security;
revoke all on public.auth_throttle from anon, authenticated;
-- No policies: only the server (service role) can reach it.

-- Counts one attempt and says whether it is still inside the limit. One statement, so
-- parallel requests cannot slip past. Windows are never longer than a day.
create or replace function public.consume_rate_limit(
  p_bucket text,
  p_max integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_hits integer;
  window_length interval := make_interval(secs => least(greatest(p_window_seconds, 1), 86400));
begin
  delete from public.auth_throttle where window_start < now() - interval '1 day';
  insert into public.auth_throttle as t (bucket, window_start, hits)
  values (p_bucket, now(), 1)
  on conflict (bucket) do update set
    hits = case when t.window_start <= now() - window_length then 1 else t.hits + 1 end,
    window_start = case when t.window_start <= now() - window_length then now() else t.window_start end
  returning t.hits into current_hits;
  return current_hits <= p_max;
end;
$$;
revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;

-- Any change that gives or removes admin rights is recorded, however it is made.
create or replace function private.audit_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_role text := case when tg_op = 'INSERT' then null else old.role::text end;
  new_role text := case when tg_op = 'DELETE' then null else new.role::text end;
begin
  if (old_role = 'admin' or new_role = 'admin') and old_role is distinct from new_role then
    insert into public.admin_activity_log (actor_id, action, entity, entity_id, details)
    values (
      auth.uid(), 'role.changed', 'user_roles',
      (case when tg_op = 'DELETE' then old.user_id else new.user_id end)::text,
      jsonb_build_object('from', old_role, 'to', new_role)
    );
  end if;
  return null;
end;
$$;
revoke all on function private.audit_role_change() from public;

create or replace trigger audit_role_change after insert or update or delete on public.user_roles
  for each row execute function private.audit_role_change();

-- Changes to an administrator's own profile are recorded (field names only).
create or replace function private.audit_admin_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  changed jsonb;
begin
  if exists (select 1 from public.user_roles where user_id = new.id and role = 'admin') then
    select coalesce(jsonb_agg(n.key order by n.key), '[]'::jsonb) into changed
    from jsonb_each(to_jsonb(new)) as n
    where n.value is distinct from to_jsonb(old) -> n.key and n.key <> 'updated_at';
    if changed <> '[]'::jsonb then
      insert into public.admin_activity_log (actor_id, action, entity, entity_id, details)
      values (auth.uid(), 'admin.profile.updated', 'profiles', new.id::text,
        jsonb_build_object('changed', changed));
    end if;
  end if;
  return null;
end;
$$;
revoke all on function private.audit_admin_profile() from public;

create or replace trigger audit_admin_profile after update on public.profiles
  for each row execute function private.audit_admin_profile();

-- The server key is used only by server code and the create-admin script. Its rights are
-- stated here rather than relying on Supabase's default grants, which new projects may not have.
grant select, insert, update, delete on public.mfa_recovery_codes, public.auth_throttle to service_role;
grant select, insert, update on public.user_roles to service_role;
grant select, insert on public.admin_activity_log to service_role;
grant select on public.profiles to service_role;
