-- 0006: carts, wishlist, coupons, orders, status history and invoices.
-- Money appears only on private records: an order's agreed amount (set by an admin) and invoices.

create sequence if not exists private.order_number_seq;
create sequence if not exists private.invoice_number_seq;

create or replace function private.next_order_number()
returns text
language sql
volatile
security definer
set search_path = ''
as $$
  select 'AIPE-' || to_char(now(), 'YYMM') || '-' || lpad(nextval('private.order_number_seq')::text, 5, '0');
$$;
create or replace function private.next_invoice_number()
returns text
language sql
volatile
security definer
set search_path = ''
as $$
  select 'INV-' || to_char(now(), 'YYMM') || '-' || lpad(nextval('private.invoice_number_seq')::text, 5, '0');
$$;
revoke all on function private.next_order_number(), private.next_invoice_number() from public;
grant execute on function private.next_order_number(), private.next_invoice_number()
  to authenticated, service_role;

create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  product_id uuid references public.products (id) on delete cascade,
  server_id uuid references public.servers (id) on delete cascade,
  service_id uuid references public.services (id) on delete cascade,
  quantity integer not null default 1 check (quantity between 1 and 1000),
  created_at timestamptz not null default now(),
  check (num_nonnulls(product_id, server_id, service_id) = 1),
  unique nulls not distinct (cart_id, product_id, server_id, service_id)
);

create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id uuid references public.products (id) on delete cascade,
  server_id uuid references public.servers (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (num_nonnulls(product_id, server_id) = 1),
  unique nulls not distinct (user_id, product_id, server_id)
);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code) and char_length(code) between 3 and 40),
  description text,
  discount_type public.discount_type not null,
  discount_value numeric(12, 2) not null check (discount_value > 0),
  starts_at timestamptz,
  ends_at timestamptz,
  max_uses integer check (max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (discount_type <> 'percent' or discount_value <= 100),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default private.next_order_number(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete restrict,
  status public.order_status not null default 'pending_approval',
  contact_name text not null check (char_length(contact_name) between 2 and 120),
  contact_email text not null check (char_length(contact_email) <= 200),
  contact_phone text not null check (char_length(contact_phone) between 7 and 40),
  company text check (char_length(company) <= 160),
  shipping_address jsonb,
  customer_note text check (char_length(customer_note) <= 2000),
  agreed_amount numeric(14, 2) check (agreed_amount >= 0),
  currency text not null default 'PKR' check (char_length(currency) = 3),
  coupon_id uuid references public.coupons (id) on delete set null,
  payment_method public.payment_method,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_user_id_idx on public.orders (user_id, created_at desc);
create index if not exists orders_status_idx on public.orders (status, created_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  item_type public.order_item_type not null,
  product_id uuid references public.products (id) on delete set null,
  server_id uuid references public.servers (id) on delete set null,
  service_id uuid references public.services (id) on delete set null,
  name text not null default '',
  quantity integer not null default 1 check (quantity between 1 and 1000),
  notes text check (char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  check (num_nonnulls(product_id, server_id, service_id) <= 1)
);
create index if not exists order_items_order_id_idx on public.order_items (order_id);

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  changed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists order_status_history_order_id_idx on public.order_status_history (order_id, created_at);

-- Notes the customer must never see live in their own admin-only table.
create table if not exists public.order_internal_notes (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  author_id uuid default auth.uid() references auth.users (id) on delete set null,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists order_internal_notes_order_id_idx on public.order_internal_notes (order_id);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique default private.next_invoice_number(),
  order_id uuid not null references public.orders (id) on delete restrict,
  user_id uuid not null references auth.users (id) on delete restrict,
  amount numeric(14, 2) not null check (amount >= 0),
  currency text not null default 'PKR' check (char_length(currency) = 3),
  status public.invoice_status not null default 'draft',
  payment_method public.payment_method,
  payment_reference text check (char_length(payment_reference) <= 120),
  issued_at timestamptz,
  due_at timestamptz,
  paid_at timestamptz,
  pdf_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists invoices_user_id_idx on public.invoices (user_id);
create index if not exists invoices_order_id_idx on public.invoices (order_id);

do $$ begin
  alter table public.stock_movements add constraint stock_movements_order_id_fkey
    foreign key (order_id) references public.orders (id) on delete set null;
exception when duplicate_object then null; end $$;

-- A customer's new order always starts clean, whatever the request contained.
create or replace function private.sanitize_new_order()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' and not private.is_admin() then
    new.order_number := private.next_order_number();
    new.status := 'pending_approval';
    new.agreed_amount := null;
    new.coupon_id := null;
    new.currency := 'PKR';
    new.created_at := now();
  end if;
  return new;
end;
$$;

-- The item name is copied from the catalog, so a customer cannot invent one.
create or replace function private.fill_order_item()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' and not private.is_admin() then
    new.name := case new.item_type
      when 'product' then (select p.name from public.products p where p.id = new.product_id and p.status = 'published')
      when 'server' then (select s.model from public.servers s where s.id = new.server_id and s.status = 'published')
      when 'service' then (select v.title from public.services v where v.id = new.service_id and v.status = 'published')
    end;
    if new.name is null then
      raise exception 'item is not available' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

-- The approved order flow. Cancelling is possible until the order is completed.
create or replace function private.check_order_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status and not (
    (old.status = 'pending_approval' and new.status in ('contacted', 'approved', 'cancelled')) or
    (old.status = 'contacted' and new.status in ('approved', 'cancelled')) or
    -- cash on delivery goes straight from approval to processing
    (old.status = 'approved' and new.status in ('payment_pending', 'processing', 'cancelled')) or
    (old.status = 'payment_pending' and new.status in ('paid', 'cancelled')) or
    (old.status = 'paid' and new.status in ('processing', 'cancelled')) or
    (old.status = 'processing' and new.status in ('completed', 'cancelled'))
  ) then
    raise exception 'order cannot move from % to %', old.status, new.status using errcode = '23514';
  end if;
  return new;
end;
$$;

create or replace function private.record_order_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history (order_id, to_status, changed_by)
    values (new.id, new.status, auth.uid());
  elsif new.status is distinct from old.status then
    insert into public.order_status_history (order_id, from_status, to_status, changed_by)
    values (new.id, old.status, new.status, auth.uid());
  end if;
  return new;
end;
$$;
revoke all on function private.record_order_status() from public;

create or replace trigger sanitize_new_order before insert on public.orders
  for each row execute function private.sanitize_new_order();
create or replace trigger guard_columns before update on public.orders
  for each row execute function private.guard_columns('status', 'updated_at');
create or replace trigger set_updated_at before update on public.orders
  for each row execute function private.set_updated_at();
create or replace trigger validate_status before update of status on public.orders
  for each row execute function private.check_order_status();
create or replace trigger record_status after insert or update of status on public.orders
  for each row execute function private.record_order_status();
create or replace trigger fill_order_item before insert on public.order_items
  for each row execute function private.fill_order_item();
create or replace trigger set_updated_at before update on public.carts
  for each row execute function private.set_updated_at();
create or replace trigger set_updated_at before update on public.coupons
  for each row execute function private.set_updated_at();
create or replace trigger set_updated_at before update on public.invoices
  for each row execute function private.set_updated_at();

alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.order_internal_notes enable row level security;
alter table public.invoices enable row level security;

revoke all on public.carts, public.cart_items, public.wishlist_items, public.coupons, public.orders,
  public.order_items, public.order_status_history, public.order_internal_notes, public.invoices
  from anon, authenticated;
grant select, insert, update, delete on public.carts, public.cart_items, public.wishlist_items,
  public.coupons to authenticated;
-- Orders and invoices are records: nobody deletes them through the API.
grant select, insert, update on public.orders, public.invoices to authenticated;
grant select, insert, update, delete on public.order_items to authenticated;
grant select on public.order_status_history to authenticated;
grant select, insert on public.order_internal_notes to authenticated;

drop policy if exists carts_own on public.carts;
create policy carts_own on public.carts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists cart_items_own on public.cart_items;
create policy cart_items_own on public.cart_items for all to authenticated
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())));

drop policy if exists wishlist_own on public.wishlist_items;
create policy wishlist_own on public.wishlist_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists coupons_admin on public.coupons;
create policy coupons_admin on public.coupons for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists orders_read on public.orders;
create policy orders_read on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
drop policy if exists orders_create on public.orders;
create policy orders_create on public.orders for insert to authenticated
  with check ((user_id = (select auth.uid()) and status = 'pending_approval' and agreed_amount is null)
    or (select private.is_admin()));
-- A customer's only possible change: cancel before the order is approved.
drop policy if exists orders_cancel on public.orders;
create policy orders_cancel on public.orders for update to authenticated
  using (user_id = (select auth.uid()) and status in ('pending_approval', 'contacted'))
  with check (user_id = (select auth.uid()) and status = 'cancelled');
drop policy if exists orders_admin_update on public.orders;
create policy orders_admin_update on public.orders for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists order_items_read on public.order_items;
create policy order_items_read on public.order_items for select to authenticated
  using ((select private.is_admin())
    or exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));
drop policy if exists order_items_create on public.order_items;
create policy order_items_create on public.order_items for insert to authenticated
  with check ((select private.is_admin())
    or exists (select 1 from public.orders o
      where o.id = order_id and o.user_id = (select auth.uid()) and o.status = 'pending_approval'));
drop policy if exists order_items_admin_change on public.order_items;
create policy order_items_admin_change on public.order_items for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists order_items_admin_delete on public.order_items;
create policy order_items_admin_delete on public.order_items for delete to authenticated
  using ((select private.is_admin()));

drop policy if exists order_history_read on public.order_status_history;
create policy order_history_read on public.order_status_history for select to authenticated
  using ((select private.is_admin())
    or exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));

drop policy if exists order_notes_admin on public.order_internal_notes;
create policy order_notes_admin on public.order_internal_notes for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists invoices_read on public.invoices;
create policy invoices_read on public.invoices for select to authenticated
  using ((user_id = (select auth.uid()) and status <> 'draft') or (select private.is_admin()));
drop policy if exists invoices_admin_create on public.invoices;
create policy invoices_admin_create on public.invoices for insert to authenticated
  with check ((select private.is_admin()));
drop policy if exists invoices_admin_update on public.invoices;
create policy invoices_admin_update on public.invoices for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
