-- 0014: licenses, invoices, support tickets, reminders, wishlist services and default address.
-- No content or catalog rows are inserted here. Safe to run again.

-- ── licenses ─────────────────────────────────────────────────────────
-- Not validated, so rows entered before this rule existed do not stop the migration.
do $$ begin
  alter table public.licenses add constraint licenses_dates_check
    check (starts_on is null or expires_on is null or starts_on <= expires_on) not valid;
exception when duplicate_object then null; end $$;

create index if not exists licenses_order_id_idx on public.licenses (order_id);

-- A license may only point at an order of the same customer, and one sold with an order has an
-- end date, so it can be reminded about.
create or replace function private.check_license()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.order_id is null then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.order_id is not distinct from old.order_id
     and new.user_id = old.user_id and new.expires_on is not distinct from old.expires_on then
    return new;
  end if;
  if not exists (
    select 1 from public.orders o where o.id = new.order_id and o.user_id = new.user_id
  ) then
    raise exception 'that order belongs to another customer' using errcode = '23514';
  end if;
  if new.expires_on is null then
    raise exception 'a license sold with an order needs an expiry date' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.check_license() from public;

create or replace trigger check_license before insert or update on public.licenses
  for each row execute function private.check_license();

-- ── invoices ─────────────────────────────────────────────────────────
-- One invoice per order that is not void.
create unique index if not exists invoices_one_per_order_idx
  on public.invoices (order_id) where status <> 'void';

create table if not exists public.invoice_status_history (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  old_status public.invoice_status,
  new_status public.invoice_status not null,
  changed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists invoice_status_history_invoice_id_idx
  on public.invoice_status_history (invoice_id, created_at);

alter table public.invoice_status_history enable row level security;
revoke all on public.invoice_status_history from anon, authenticated;
grant select on public.invoice_status_history to authenticated;
drop policy if exists invoice_status_history_admin on public.invoice_status_history;
create policy invoice_status_history_admin on public.invoice_status_history for select
  to authenticated using ((select private.is_admin()));

-- The customer, amount and currency are copied from the order: what a caller sends is ignored.
create or replace function private.new_invoice()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  source record;
begin
  select o.user_id, o.agreed_amount, o.currency, o.status into source
  from public.orders o where o.id = new.order_id for share;
  if not found then
    raise exception 'order not found' using errcode = '23514';
  end if;
  if source.status = 'cancelled' then
    raise exception 'a cancelled order cannot be invoiced' using errcode = '23514';
  end if;
  if source.agreed_amount is null then
    raise exception 'record the agreed amount before creating an invoice' using errcode = '23514';
  end if;
  if new.status not in ('draft', 'issued') then
    raise exception 'a new invoice is a draft or issued' using errcode = '23514';
  end if;
  new.user_id := source.user_id;
  new.amount := source.agreed_amount;
  new.currency := source.currency;
  new.issued_at := case when new.status = 'issued' then now() end;
  new.paid_at := null;
  new.created_at := now();
  return new;
end;
$$;
revoke all on function private.new_invoice() from public;

create or replace trigger new_invoice before insert on public.invoices
  for each row execute function private.new_invoice();

create or replace function private.check_invoice_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (new.invoice_number, new.order_id, new.user_id, new.amount, new.currency, new.created_at)
     is distinct from
     (old.invoice_number, old.order_id, old.user_id, old.amount, old.currency, old.created_at) then
    raise exception 'an invoice number, order, customer and amount never change'
      using errcode = '23514';
  end if;

  if old.status in ('paid', 'void')
     and (new.payment_method, new.payment_reference, new.due_at)
         is distinct from (old.payment_method, old.payment_reference, old.due_at) then
    raise exception 'a % invoice can no longer be edited', old.status using errcode = '23514';
  end if;

  -- Both dates are set here and nowhere else.
  new.issued_at := old.issued_at;
  new.paid_at := old.paid_at;
  if new.status is not distinct from old.status then
    return new;
  end if;

  if not (
    (old.status = 'draft' and new.status in ('issued', 'void'))
    or (old.status = 'issued' and new.status in ('paid', 'void'))
    or (old.status = 'paid' and new.status = 'void' and exists (
      select 1 from public.orders o where o.id = new.order_id and o.status = 'cancelled'))
  ) then
    raise exception 'an invoice cannot move from % to %', old.status, new.status
      using errcode = '23514';
  end if;

  if new.status = 'issued' then
    new.issued_at := now();
  elsif new.status = 'paid' then
    if new.payment_method is null then
      raise exception 'choose the payment method' using errcode = '23514';
    end if;
    -- The same proof an order needs: someone checked that the money arrived.
    if not exists (
      select 1 from public.order_payment_records r where r.order_id = new.order_id and r.verified
    ) then
      raise exception 'add a verified payment record first' using errcode = '23514';
    end if;
    new.paid_at := now();
  end if;
  return new;
end;
$$;
revoke all on function private.check_invoice_change() from public;

create or replace trigger check_invoice_change before update on public.invoices
  for each row execute function private.check_invoice_change();

alter table public.notifications
  add column if not exists ticket_id uuid references public.support_tickets (id) on delete cascade;
alter table public.notifications
  add column if not exists license_id uuid references public.licenses (id) on delete cascade;
create index if not exists notifications_unread_idx
  on public.notifications (user_id) where read_at is null;

create or replace function private.record_invoice_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  previous public.invoice_status := case when tg_op = 'UPDATE' then old.status end;
  words text;
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return null;
  end if;
  insert into public.invoice_status_history (invoice_id, old_status, new_status, changed_by)
  values (new.id, previous, new.status, auth.uid());

  -- A draft, and a draft that was thrown away, are never mentioned to the customer.
  words := case
    when new.status = 'issued' then 'is ready to view'
    when new.status = 'paid' then 'is marked as paid'
    when new.status = 'void' and new.issued_at is not null then 'has been cancelled'
  end;
  if words is not null then
    insert into public.notifications (user_id, type, title, link, order_id)
    values (new.user_id, 'invoice.' || new.status::text,
      'Invoice ' || new.invoice_number || ' ' || words,
      '/dashboard/invoices/' || new.invoice_number, new.order_id);
  end if;
  return null;
end;
$$;
revoke all on function private.record_invoice_status() from public;

create or replace trigger record_invoice_status after insert or update of status
  on public.invoices for each row execute function private.record_invoice_status();

-- A cancelled order must not leave a bill that still asks to be paid.
create or replace function private.void_cancelled_invoices()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.invoices set status = 'void'
  where order_id = new.id and status in ('draft', 'issued');
  return null;
end;
$$;
revoke all on function private.void_cancelled_invoices() from public;

create or replace trigger void_invoices after update of status on public.orders
  for each row when (new.status = 'cancelled' and old.status is distinct from new.status)
  execute function private.void_cancelled_invoices();

-- A customer sees an invoice only once it has been issued, also after it is voided.
drop policy if exists invoices_read on public.invoices;
create policy invoices_read on public.invoices for select to authenticated
  using ((user_id = (select auth.uid()) and status <> 'draft' and issued_at is not null)
    or (select private.is_admin()));

-- ── support tickets ──────────────────────────────────────────────────
alter table public.support_tickets
  add column if not exists license_id uuid references public.licenses (id) on delete set null;
create index if not exists support_tickets_order_id_idx on public.support_tickets (order_id);
create index if not exists support_tickets_license_id_idx on public.support_tickets (license_id);
create index if not exists support_tickets_recent_idx
  on public.support_tickets (user_id, updated_at desc);

-- Runs for every caller: a ticket never links to another customer's order or license. Customers
-- can also reach the API directly, so the limit on new tickets is kept here too.
create or replace function private.check_ticket()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  customer boolean := auth.uid() is not null and not private.is_admin();
begin
  if tg_op = 'UPDATE' and new.order_id is not distinct from old.order_id
     and new.license_id is not distinct from old.license_id and new.user_id = old.user_id then
    return new;
  end if;
  if (new.order_id is not null and not exists (
        select 1 from public.orders o where o.id = new.order_id and o.user_id = new.user_id))
     or (new.license_id is not null and not exists (
        select 1 from public.licenses l where l.id = new.license_id and l.user_id = new.user_id))
  then
    raise exception 'that order or license cannot be linked to this ticket' using errcode = '23514';
  end if;
  if tg_op = 'INSERT' and customer then
    new.updated_at := now();
    if not public.consume_rate_limit('ticket:' || auth.uid()::text, 5, 3600) then
      raise exception 'too_many_tickets' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.check_ticket() from public;

create or replace trigger check_ticket before insert or update on public.support_tickets
  for each row execute function private.check_ticket();

create or replace function private.check_reply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and not private.is_admin() then
    new.created_at := now();
    if not public.consume_rate_limit('reply:' || auth.uid()::text, 20, 600) then
      raise exception 'too_many_replies' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.check_reply() from public;

create or replace trigger check_reply before insert on public.ticket_replies
  for each row execute function private.check_reply();

-- A public reply moves the ticket up the list and tells the other side. An internal note does
-- neither, so the customer cannot even tell that one was written. Administrator notices carry
-- the ticket number only, never the customer's words.
create or replace function private.after_reply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ticket record;
begin
  if new.is_internal then
    return null;
  end if;
  select t.id, t.user_id, t.ticket_number, t.status into ticket
  from public.support_tickets t where t.id = new.ticket_id;

  if new.author_id = ticket.user_id then
    -- The customer answered: a ticket waiting for them, or already resolved, is open again.
    update public.support_tickets set updated_at = now(),
      status = case when status in ('waiting_customer', 'resolved') then 'open' else status end
    where id = ticket.id;
    insert into public.notifications (user_id, type, title, body, ticket_id)
    select r.user_id, 'ticket.reply', 'New reply on ' || ticket.ticket_number,
      'The customer replied to a support ticket.', ticket.id
    from public.user_roles r where r.role = 'admin';
  else
    update public.support_tickets set updated_at = now() where id = ticket.id;
    insert into public.notifications (user_id, type, title, body, link, ticket_id)
    values (ticket.user_id, 'ticket.reply', 'Our team replied to ' || ticket.ticket_number,
      null, '/dashboard/support/' || ticket.ticket_number, ticket.id);
  end if;
  return null;
end;
$$;
revoke all on function private.after_reply() from public;

create or replace trigger after_reply after insert on public.ticket_replies
  for each row execute function private.after_reply();

create or replace function private.notify_ticket()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  page text := '/dashboard/support/' || new.ticket_number;
  by_owner boolean := auth.uid() is not distinct from new.user_id;
begin
  if tg_op = 'INSERT' then
    if private.is_admin() and not by_owner then
      insert into public.notifications (user_id, type, title, link, ticket_id)
      values (new.user_id, 'ticket.new',
        'Support ticket ' || new.ticket_number || ' was opened for you', page, new.id);
    else
      insert into public.notifications (user_id, type, title, body, ticket_id)
      select r.user_id, 'ticket.new', 'New support ticket ' || new.ticket_number,
        'A customer opened a support ticket.', new.id
      from public.user_roles r where r.role = 'admin';
    end if;
  elsif new.status is distinct from old.status then
    if by_owner and new.status = 'closed' then
      insert into public.notifications (user_id, type, title, body, ticket_id)
      select r.user_id, 'ticket.closed', 'Ticket ' || new.ticket_number || ' closed',
        'Closed by the customer.', new.id
      from public.user_roles r where r.role = 'admin';
    elsif private.is_admin() then
      insert into public.notifications (user_id, type, title, link, ticket_id)
      values (new.user_id, 'ticket.status',
        'Ticket ' || new.ticket_number || ': '
          || upper(left(new.status::text, 1)) || replace(substr(new.status::text, 2), '_', ' '),
        page, new.id);
    end if;
  end if;
  return null;
end;
$$;
revoke all on function private.notify_ticket() from public;

create or replace trigger notify_ticket after insert or update of status on public.support_tickets
  for each row execute function private.notify_ticket();

-- ── license notices ──────────────────────────────────────────────────
create or replace function private.notify_license()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  words text;
begin
  if tg_op = 'INSERT' then
    words := 'License added: ';
  elsif new.status = 'revoked' and old.status is distinct from new.status then
    words := 'License revoked: ';
  elsif new.expires_on is distinct from old.expires_on or new.status is distinct from old.status then
    words := 'License updated: ';
  else
    return null;
  end if;
  insert into public.notifications (user_id, type, title, link, license_id, order_id)
  values (new.user_id, case when tg_op = 'INSERT' then 'license.created' else 'license.updated' end,
    left(words || new.product_name, 160),
    '/dashboard/licenses', new.id, new.order_id);
  return null;
end;
$$;
revoke all on function private.notify_license() from public;

create or replace trigger notify_license after insert or update of status, expires_on
  on public.licenses for each row execute function private.notify_license();

-- Sent by hand from the SLA page: there is no scheduler. With no argument it covers every
-- license ending within 7 days; for one license it also works after the end date. A license is
-- reminded at most once in 24 hours. Returns how many notices were written.
create or replace function public.admin_send_expiry_reminders(p_license uuid default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  local_day date := (now() at time zone 'Asia/Karachi')::date;
  sent integer;
begin
  if not private.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  insert into public.notifications (user_id, type, title, body, link, license_id, order_id)
  select l.user_id, 'license.expiry',
    left(case when l.expires_on < local_day then 'License expired: ' else 'License expiring: ' end
      || l.product_name, 160),
    case when l.expires_on < local_day then 'It expired on ' else 'It expires on ' end
      || to_char(l.expires_on, 'DD Mon YYYY') || '. Contact our team to renew.',
    '/dashboard/licenses', l.id, l.order_id
  from public.licenses l
  where l.status <> 'revoked'
    and l.expires_on is not null
    and l.expires_on <= local_day + 7
    and case when p_license is null then l.expires_on >= local_day else l.id = p_license end
    and not exists (
      select 1 from public.notifications n
      where n.license_id = l.id and n.type = 'license.expiry'
        and n.created_at > now() - interval '24 hours');
  get diagnostics sent = row_count;

  insert into public.admin_activity_log (actor_id, action, entity, entity_id, details)
  values (auth.uid(), 'license.reminder', 'licenses', p_license::text,
    jsonb_build_object('sent', sent));
  return sent;
end;
$$;
revoke all on function public.admin_send_expiry_reminders(uuid) from public, anon;
grant execute on function public.admin_send_expiry_reminders(uuid) to authenticated;

-- ── wishlist: services too ───────────────────────────────────────────
alter table public.wishlist_items
  add column if not exists service_id uuid references public.services (id) on delete cascade;
alter table public.wishlist_items
  drop constraint if exists wishlist_items_check,
  drop constraint if exists wishlist_items_user_id_product_id_server_id_key;
do $$ begin
  alter table public.wishlist_items add constraint wishlist_items_one_item_check
    check (num_nonnulls(product_id, server_id, service_id) = 1);
exception when duplicate_object then null; end $$;
create unique index if not exists wishlist_items_unique_idx
  on public.wishlist_items (user_id, product_id, server_id, service_id) nulls not distinct;

-- ── one default address ──────────────────────────────────────────────
update public.addresses a set is_default = false
where a.is_default and a.id <> (
  select b.id from public.addresses b
  where b.user_id = a.user_id and b.is_default
  order by b.updated_at desc, b.id limit 1);
create unique index if not exists addresses_one_default_idx
  on public.addresses (user_id) where is_default;

-- Choosing a new default clears the old one in the same statement.
create or replace function private.single_default_address()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_default then
    update public.addresses set is_default = false
    where user_id = new.user_id and id <> new.id and is_default;
  end if;
  return new;
end;
$$;

create or replace trigger single_default before insert or update of is_default
  on public.addresses for each row execute function private.single_default_address();
