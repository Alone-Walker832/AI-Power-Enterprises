-- 0008: notifications and an append-only record of admin activity.

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (char_length(type) <= 40),
  title text not null check (char_length(title) <= 160),
  body text check (char_length(body) <= 1000),
  link text check (link like '/%' and link not like '//%'),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_id_idx on public.notifications (user_id, created_at desc);

create table if not exists public.admin_activity_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_activity_log_created_idx on public.admin_activity_log (created_at desc);

-- Written by triggers, so an admin change cannot skip the log. Only the names of changed
-- fields are kept, not their values, so the log holds no copy of customer data.
create or replace function private.audit_admin_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_row jsonb := case when tg_op = 'INSERT' then '{}'::jsonb else to_jsonb(old) end;
  new_row jsonb := case when tg_op = 'DELETE' then '{}'::jsonb else to_jsonb(new) end;
  current_row jsonb := case when tg_op = 'DELETE' then old_row else new_row end;
begin
  if private.is_admin() then
    insert into public.admin_activity_log (actor_id, action, entity, entity_id, details)
    values (
      auth.uid(), lower(tg_op), tg_table_name, coalesce(current_row ->> 'id', current_row ->> 'key'),
      case when tg_op = 'UPDATE' then jsonb_build_object('changed', (
        select coalesce(jsonb_agg(n.key order by n.key), '[]'::jsonb)
        from jsonb_each(new_row) as n
        where n.value is distinct from old_row -> n.key and n.key <> 'updated_at'))
      else '{}'::jsonb end
    );
  end if;
  return null;
end;
$$;
revoke all on function private.audit_admin_change() from public;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'categories', 'products', 'product_images', 'services', 'servers', 'server_images',
    'stock_movements', 'pages', 'page_sections', 'blog_posts', 'partners', 'clients', 'faqs',
    'site_settings', 'coupons', 'orders', 'order_items', 'invoices', 'licenses',
    'support_tickets', 'contact_requests'
  ] loop
    execute format(
      'create or replace trigger audit_admin after insert or update or delete on public.%I '
      'for each row execute function private.audit_admin_change()', table_name);
  end loop;
end $$;

create or replace trigger guard_columns before update on public.notifications
  for each row execute function private.guard_columns('read_at');

alter table public.notifications enable row level security;
alter table public.admin_activity_log enable row level security;

revoke all on public.notifications, public.admin_activity_log from anon, authenticated;
grant select, insert, update, delete on public.notifications to authenticated;
grant select on public.admin_activity_log to authenticated;

drop policy if exists notifications_read on public.notifications;
create policy notifications_read on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists notifications_mark_read on public.notifications;
create policy notifications_mark_read on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists notifications_admin on public.notifications;
create policy notifications_admin on public.notifications for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists activity_log_admin_read on public.admin_activity_log;
create policy activity_log_admin_read on public.admin_activity_log for select to authenticated
  using ((select private.is_admin()));
