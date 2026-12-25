-- 0013: placing orders, stock on approval, payment rules, amount history and notifications.
-- No content or catalog rows are inserted here. Safe to run again.

-- ── placing an order ─────────────────────────────────────────────────
-- Customers no longer write orders directly: place_order() is the only way in, so an order is
-- always complete (order, items, history) or not there at all.
drop policy if exists orders_create on public.orders;
create policy orders_create on public.orders for insert to authenticated
  with check ((select private.is_admin()));
drop policy if exists order_items_create on public.order_items;
create policy order_items_create on public.order_items for insert to authenticated
  with check ((select private.is_admin()));

-- Turns the caller's cart into one order. Nothing about money, status or numbering is accepted:
-- names come from the catalog, the number from the sequence and the status from the column default.
-- The message of a refusal is a short code the website turns into a sentence.
create or replace function public.place_order(
  p_name text,
  p_email text,
  p_phone text,
  p_company text,
  p_address text,
  p_city text,
  p_note text,
  p_payment_method public.payment_method
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  buyer uuid := auth.uid();
  cart uuid;
  line record;
  new_order record;
  street text := btrim(coalesce(p_address, ''));
  town text := btrim(coalesce(p_city, ''));
begin
  if buyer is null then
    raise exception 'sign_in_required' using errcode = '42501';
  end if;
  if not private.is_not_blocked() then
    raise exception 'account_blocked' using errcode = '42501';
  end if;
  if char_length(street) not between 5 and 300 or char_length(town) not between 2 and 80
     or p_payment_method is null then
    raise exception 'details_missing' using errcode = '23514';
  end if;

  -- The lock makes a double click wait; the second attempt then finds the cart empty.
  select c.id into cart from public.carts c where c.user_id = buyer for update;
  if cart is null or not exists (select 1 from public.cart_items i where i.cart_id = cart) then
    raise exception 'cart_empty' using errcode = 'P0001';
  end if;

  for line in
    select i.quantity,
      case when i.product_id is not null then p.status = 'published'
           when i.server_id is not null then s.status = 'published'
           else v.status = 'published' end as available,
      coalesce(p.name, s.model, v.title) as name,
      case when i.product_id is not null then p.stock else s.stock end as stock
    from public.cart_items i
    left join public.products p on p.id = i.product_id
    left join public.servers s on s.id = i.server_id
    left join public.services v on v.id = i.service_id
    where i.cart_id = cart
  loop
    if line.available is not true then
      raise exception 'item_unavailable' using errcode = 'P0001';
    end if;
    -- A request reserves nothing; this only refuses what could never be approved.
    if line.stock is not null and line.quantity > line.stock then
      raise exception 'not_enough_stock: %', line.name using errcode = 'P0001';
    end if;
  end loop;

  -- Counted per account and only for orders that succeed (a refusal rolls the count back).
  if not public.consume_rate_limit('order:' || buyer::text, 5, 3600) then
    raise exception 'too_many_orders' using errcode = 'P0001';
  end if;

  insert into public.orders (
    user_id, contact_name, contact_email, contact_phone, company,
    shipping_address, customer_note, payment_method
  ) values (
    buyer, btrim(p_name), lower(btrim(p_email)), btrim(p_phone), nullif(btrim(coalesce(p_company, '')), ''),
    jsonb_build_object('address', street, 'city', town),
    nullif(btrim(coalesce(p_note, '')), ''), p_payment_method
  )
  returning id, order_number into new_order;

  insert into public.order_items (order_id, item_type, product_id, server_id, service_id, name, quantity)
  select new_order.id,
    (case when i.product_id is not null then 'product'
          when i.server_id is not null then 'server'
          else 'service' end)::public.order_item_type,
    i.product_id, i.server_id, i.service_id, coalesce(p.name, s.model, v.title), i.quantity
  from public.cart_items i
  left join public.products p on p.id = i.product_id
  left join public.servers s on s.id = i.server_id
  left join public.services v on v.id = i.service_id
  where i.cart_id = cart
  order by i.created_at;

  delete from public.cart_items i where i.cart_id = cart;
  return new_order.order_number;
end;
$$;
revoke all on function public.place_order(text, text, text, text, text, text, text, public.payment_method)
  from public, anon;
grant execute on function public.place_order(text, text, text, text, text, text, text, public.payment_method)
  to authenticated;

-- ── rules on top of the status flow ──────────────────────────────────
-- The flow itself stays in private.check_order_status() (0006). These are the conditions for a
-- step, and they apply to every caller, the dashboard included.
create or replace function private.check_order_rules()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (new.agreed_amount is distinct from old.agreed_amount
      or new.payment_method is distinct from old.payment_method)
     and old.status in ('paid', 'completed', 'cancelled') then
    raise exception 'amount and payment method are fixed once an order is %', old.status
      using errcode = '23514';
  end if;

  if new.agreed_amount is null
     and new.status in ('payment_pending', 'paid', 'processing', 'completed') then
    raise exception 'record the agreed amount first' using errcode = '23514';
  end if;

  if new.status is distinct from old.status then
    if old.status = 'approved' and new.status = 'processing'
       and new.payment_method is distinct from 'cash_on_delivery' then
      raise exception 'only cash on delivery goes from approved straight to processing'
        using errcode = '23514';
    end if;
    if new.status in ('paid', 'completed') and not exists (
      select 1 from public.order_payment_records r where r.order_id = new.id and r.verified
    ) then
      raise exception 'add a verified payment record first' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.check_order_rules() from public;

-- The zz_ name runs it after validate_status, so a step that is not in the flow says so first.
create or replace trigger zz_order_rules before update of status, agreed_amount, payment_method
  on public.orders for each row execute function private.check_order_rules();

-- ── stock ────────────────────────────────────────────────────────────
create index if not exists stock_movements_order_id_idx on public.stock_movements (order_id);

-- Stock leaves once, when an order is approved, and comes back once if it is cancelled later.
-- Item rows are locked in a fixed order, so two approvals cannot both take the last unit.
-- Items whose stock is not counted (null) are left alone.
create or replace function private.move_order_stock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  line record;
  available integer;
begin
  if new.status = 'approved' and old.status in ('pending_approval', 'contacted') then
    if exists (select 1 from public.stock_movements m where m.order_id = new.id and m.reason = 'sale') then
      return new;
    end if;
    for line in
      select i.product_id, i.server_id, sum(i.quantity)::integer as quantity, max(i.name) as name
      from public.order_items i
      where i.order_id = new.id and (i.product_id is not null or i.server_id is not null)
      group by i.product_id, i.server_id
      order by i.product_id nulls last, i.server_id
    loop
      if line.product_id is not null then
        select stock into available from public.products where id = line.product_id for update;
      else
        select stock into available from public.servers where id = line.server_id for update;
      end if;
      continue when available is null;
      if available < line.quantity then
        raise exception 'not enough stock for %: % in stock, % ordered', line.name, available, line.quantity
          using errcode = '23514';
      end if;
      insert into public.stock_movements (product_id, server_id, order_id, delta, reason, note)
      values (line.product_id, line.server_id, new.id, -line.quantity, 'sale', 'Order ' || new.order_number);
    end loop;

  elsif new.status = 'cancelled' and old.status not in ('pending_approval', 'contacted') then
    -- Returns exactly what the ledger still shows as taken for this order.
    for line in
      select m.product_id, m.server_id, -sum(m.delta)::integer as quantity
      from public.stock_movements m
      where m.order_id = new.id
      group by m.product_id, m.server_id
      having sum(m.delta) < 0
      order by m.product_id nulls last, m.server_id
    loop
      if line.product_id is not null then
        select stock into available from public.products where id = line.product_id for update;
      else
        select stock into available from public.servers where id = line.server_id for update;
      end if;
      -- Counting was switched off for this item meanwhile: there is nothing to add to.
      continue when available is null;
      insert into public.stock_movements (product_id, server_id, order_id, delta, reason, note)
      values (line.product_id, line.server_id, new.id, line.quantity, 'release',
        'Cancelled order ' || new.order_number);
    end loop;
  end if;
  return new;
end;
$$;
revoke all on function private.move_order_stock() from public;

create or replace trigger move_stock after update of status on public.orders
  for each row when (old.status is distinct from new.status)
  execute function private.move_order_stock();

-- ── agreed amount history (administrators only) ──────────────────────
create table if not exists public.order_amount_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  old_amount numeric(14, 2),
  new_amount numeric(14, 2),
  currency text not null default 'PKR',
  changed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists order_amount_history_order_id_idx
  on public.order_amount_history (order_id, created_at);

alter table public.order_amount_history enable row level security;
revoke all on public.order_amount_history from anon, authenticated;
grant select on public.order_amount_history to authenticated;
drop policy if exists order_amount_history_admin on public.order_amount_history;
create policy order_amount_history_admin on public.order_amount_history for select to authenticated
  using ((select private.is_admin()));

create or replace function private.record_order_amount()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.order_amount_history (order_id, old_amount, new_amount, currency, changed_by)
  values (new.id, old.agreed_amount, new.agreed_amount, new.currency, auth.uid());
  return new;
end;
$$;
revoke all on function private.record_order_amount() from public;

create or replace trigger record_amount after update of agreed_amount on public.orders
  for each row when (old.agreed_amount is distinct from new.agreed_amount)
  execute function private.record_order_amount();

-- ── in-app notifications ─────────────────────────────────────────────
alter table public.notifications
  add column if not exists order_id uuid references public.orders (id) on delete cascade;
create index if not exists notifications_order_id_idx on public.notifications (order_id);

create or replace function private.notify_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  page text := '/dashboard/orders/' || new.order_number;
  -- Sentence case, as the website writes it: "Payment pending".
  state text := upper(left(new.status::text, 1)) || replace(substr(new.status::text, 2), '_', ' ');
begin
  if tg_op = 'INSERT' then
    -- No customer details: an administrator can read their own notices before the second factor.
    insert into public.notifications (user_id, type, title, body, link, order_id)
    select r.user_id, 'order.new', 'New order ' || new.order_number,
      'A new order is waiting for approval.', null, new.id
    from public.user_roles r where r.role = 'admin';
    insert into public.notifications (user_id, type, title, body, link, order_id)
    values (new.user_id, 'order.received', 'Order ' || new.order_number || ' received',
      'Our team will contact you to discuss price and payment.', page, new.id);
    return new;
  end if;

  if new.status is distinct from old.status then
    insert into public.notifications (user_id, type, title, body, link, order_id)
    values (new.user_id, 'order.status', 'Order ' || new.order_number || ': ' || state,
      null, page, new.id);
    -- The customer cancelled it: tell the team.
    if new.status = 'cancelled' and auth.uid() = new.user_id then
      insert into public.notifications (user_id, type, title, body, link, order_id)
      select r.user_id, 'order.cancelled', 'Order ' || new.order_number || ' cancelled',
        'Cancelled by the customer.', null, new.id
      from public.user_roles r where r.role = 'admin';
    end if;
  end if;

  if new.agreed_amount is distinct from old.agreed_amount and new.agreed_amount is not null then
    insert into public.notifications (user_id, type, title, body, link, order_id)
    values (new.user_id, 'order.amount', 'Order ' || new.order_number || ': amount recorded',
      'The agreed amount is now shown on your order.', page, new.id);
  end if;
  return new;
end;
$$;
revoke all on function private.notify_order() from public;

create or replace trigger notify_order after insert or update of status, agreed_amount
  on public.orders for each row execute function private.notify_order();
