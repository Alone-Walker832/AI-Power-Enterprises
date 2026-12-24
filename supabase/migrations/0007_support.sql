-- 0007: software licenses, support tickets with replies, and website contact requests.

create table if not exists public.licenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  order_id uuid references public.orders (id) on delete set null,
  product_name text not null,
  vendor text,
  -- Only a hint such as the last characters. Full license keys are never stored.
  key_hint text check (char_length(key_hint) <= 12),
  seats integer check (seats > 0),
  starts_on date,
  expires_on date,
  status public.license_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists licenses_user_id_idx on public.licenses (user_id);
create index if not exists licenses_expires_on_idx on public.licenses (expires_on);

create sequence if not exists private.ticket_number_seq;
create or replace function private.next_ticket_number()
returns text
language sql
volatile
security definer
set search_path = ''
as $$
  select 'TKT-' || lpad(nextval('private.ticket_number_seq')::text, 6, '0');
$$;
revoke all on function private.next_ticket_number() from public;
grant execute on function private.next_ticket_number() to authenticated, service_role;

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text not null unique default private.next_ticket_number(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  order_id uuid references public.orders (id) on delete set null,
  subject text not null check (char_length(subject) between 3 and 200),
  description text not null check (char_length(description) between 10 and 5000),
  priority public.ticket_priority not null default 'normal',
  status public.ticket_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists support_tickets_user_id_idx on public.support_tickets (user_id);
create index if not exists support_tickets_status_idx on public.support_tickets (status, priority);

create table if not exists public.ticket_replies (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets (id) on delete cascade,
  author_id uuid default auth.uid() references auth.users (id) on delete set null,
  body text not null check (char_length(body) between 1 and 5000),
  is_internal boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists ticket_replies_ticket_id_idx on public.ticket_replies (ticket_id, created_at);

create table if not exists public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  company text not null check (char_length(company) between 2 and 160),
  email text not null check (char_length(email) <= 200 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$'),
  phone text not null check (char_length(phone) between 7 and 40),
  priority text not null check (char_length(priority) between 1 and 60),
  message text not null check (char_length(message) between 10 and 4000),
  source text not null default 'website' check (char_length(source) <= 40),
  status public.contact_status not null default 'new',
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists contact_requests_status_idx on public.contact_requests (status, created_at desc);
create index if not exists contact_requests_email_idx on public.contact_requests (lower(email), created_at);

create or replace function private.sanitize_new_ticket()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' and not private.is_admin() then
    new.ticket_number := private.next_ticket_number();
    new.status := 'open';
    new.created_at := now();
  end if;
  return new;
end;
$$;

-- The public key lets anyone post to this table directly, so the database limits the rate
-- itself: 5 an hour for one email address and 30 a minute overall.
create or replace function private.throttle_contact_requests()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.contact_requests
      where lower(email) = lower(new.email) and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.contact_requests
         where created_at > now() - interval '1 minute') >= 30 then
    raise exception 'too many requests' using errcode = 'P0001';
  end if;
  new.created_at := now();
  return new;
end;
$$;
revoke all on function private.throttle_contact_requests() from public;

create or replace trigger sanitize_new_ticket before insert on public.support_tickets
  for each row execute function private.sanitize_new_ticket();
create or replace trigger guard_columns before update on public.support_tickets
  for each row execute function private.guard_columns('status', 'updated_at');
create or replace trigger set_updated_at before update on public.support_tickets
  for each row execute function private.set_updated_at();
create or replace trigger throttle before insert on public.contact_requests
  for each row execute function private.throttle_contact_requests();
create or replace trigger set_updated_at before update on public.contact_requests
  for each row execute function private.set_updated_at();
create or replace trigger set_updated_at before update on public.licenses
  for each row execute function private.set_updated_at();

alter table public.licenses enable row level security;
alter table public.support_tickets enable row level security;
alter table public.ticket_replies enable row level security;
alter table public.contact_requests enable row level security;

revoke all on public.licenses, public.support_tickets, public.ticket_replies, public.contact_requests
  from anon, authenticated;
grant select, insert, update, delete on public.licenses to authenticated;
grant select, insert, update on public.support_tickets to authenticated;
grant select, insert on public.ticket_replies to authenticated;
-- Visitors may send a request but never read one, and cannot set status or notes.
grant insert (name, company, email, phone, priority, message, source) on public.contact_requests to anon;
grant select, insert, update, delete on public.contact_requests to authenticated;

drop policy if exists licenses_read on public.licenses;
create policy licenses_read on public.licenses for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
drop policy if exists licenses_admin on public.licenses;
create policy licenses_admin on public.licenses for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists tickets_read on public.support_tickets;
create policy tickets_read on public.support_tickets for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
drop policy if exists tickets_create on public.support_tickets;
create policy tickets_create on public.support_tickets for insert to authenticated
  with check ((user_id = (select auth.uid())
      and (order_id is null or exists (
        select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()))))
    or (select private.is_admin()));
drop policy if exists tickets_close_own on public.support_tickets;
create policy tickets_close_own on public.support_tickets for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and status = 'closed');
drop policy if exists tickets_admin_update on public.support_tickets;
create policy tickets_admin_update on public.support_tickets for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists ticket_replies_read on public.ticket_replies;
create policy ticket_replies_read on public.ticket_replies for select to authenticated
  using ((select private.is_admin())
    or (not is_internal and exists (
      select 1 from public.support_tickets t where t.id = ticket_id and t.user_id = (select auth.uid()))));
drop policy if exists ticket_replies_create on public.ticket_replies;
create policy ticket_replies_create on public.ticket_replies for insert to authenticated
  with check (author_id = (select auth.uid()) and ((select private.is_admin())
    or (not is_internal and exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id and t.user_id = (select auth.uid()) and t.status <> 'closed'))));

drop policy if exists contact_requests_send on public.contact_requests;
create policy contact_requests_send on public.contact_requests for insert to anon, authenticated
  with check (status = 'new' and admin_note is null);
drop policy if exists contact_requests_admin on public.contact_requests;
create policy contact_requests_admin on public.contact_requests for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
