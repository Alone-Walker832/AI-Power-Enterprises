-- 0011: what the admin dashboard needs: customer blocking, payment records, category rules,
-- stock and photo helpers, and read functions for customers and dashboard figures.
-- Safe to run more than once. No earlier rule is loosened: the only new policies on existing
-- tables are RESTRICTIVE, which can only take access away.

-- ── Blocking a customer ──────────────────────────────────────────────
-- Two locks. The server also bans the account in Supabase Auth (no new sign-in, no session
-- refresh); the flag here cuts off the access token that was already issued.
alter table public.profiles add column if not exists blocked boolean not null default false;
alter table public.profiles add column if not exists blocked_at timestamptz;
alter table public.profiles add column if not exists blocked_reason text
  check (char_length(blocked_reason) <= 500);

create or replace function private.is_not_blocked()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.profiles where id = (select auth.uid()) and blocked
  );
$$;
revoke all on function private.is_not_blocked() from public;
grant execute on function private.is_not_blocked() to authenticated, service_role;

-- Lets the website tell a blocked customer why nothing loads.
create or replace function public.my_account_blocked()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not private.is_not_blocked();
$$;
revoke all on function public.my_account_blocked() from public, anon;
grant execute on function public.my_account_blocked() to authenticated;

-- A restrictive policy is combined with AND: every earlier rule still applies, and a blocked
-- account additionally reads and writes nothing.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'user_roles', 'addresses', 'carts', 'cart_items', 'wishlist_items', 'orders',
    'order_items', 'order_status_history', 'invoices', 'licenses', 'support_tickets',
    'ticket_replies', 'notifications', 'contact_requests'
  ] loop
    execute format('drop policy if exists not_blocked on public.%I', table_name);
    execute format(
      'create policy not_blocked on public.%I as restrictive for all to authenticated '
      'using ((select private.is_not_blocked())) with check ((select private.is_not_blocked()))',
      table_name);
  end loop;
end $$;

-- An administrator is never blocked, so the dashboard cannot lock its owner out.
create or replace function private.protect_admin_accounts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.blocked and not old.blocked
     and exists (select 1 from public.user_roles where user_id = new.id and role = 'admin') then
    raise exception 'an administrator account cannot be blocked' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.protect_admin_accounts() from public;
create or replace trigger protect_admin_accounts before update of blocked on public.profiles
  for each row execute function private.protect_admin_accounts();

create or replace function private.refuse_blocked_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role = 'admin'
     and exists (select 1 from public.profiles where id = new.user_id and blocked) then
    raise exception 'unblock this account before giving it admin rights' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.refuse_blocked_admin() from public;
create or replace trigger refuse_blocked_admin before insert or update on public.user_roles
  for each row execute function private.refuse_blocked_admin();

create or replace function public.admin_set_customer_blocked(
  p_user uuid,
  p_blocked boolean,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_user = auth.uid() then
    raise exception 'you cannot block your own account' using errcode = '23514';
  end if;
  update public.profiles set
    blocked = p_blocked,
    blocked_at = case when p_blocked then coalesce(blocked_at, now()) end,
    blocked_reason = case when p_blocked then nullif(left(btrim(p_reason), 500), '') end
  where id = p_user;
  if not found then
    raise exception 'account not found' using errcode = 'P0002';
  end if;
  insert into public.admin_activity_log (actor_id, action, entity, entity_id)
  values (auth.uid(), case when p_blocked then 'customer.blocked' else 'customer.unblocked' end,
    'profiles', p_user::text);
end;
$$;
revoke all on function public.admin_set_customer_blocked(uuid, boolean, text) from public, anon;
grant execute on function public.admin_set_customer_blocked(uuid, boolean, text) to authenticated;

-- ── Customers, with the email address that only auth.users holds ─────
create or replace function public.admin_list_customers(
  p_search text default null,
  p_blocked boolean default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns table (
  id uuid,
  email text,
  full_name text,
  company text,
  phone text,
  blocked boolean,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  orders_count bigint,
  total bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
  select p.id, u.email::text, p.full_name, p.company, p.phone, p.blocked, p.created_at,
    u.last_sign_in_at,
    (select count(*) from public.orders o where o.user_id = p.id),
    count(*) over ()
  from public.profiles p
  join auth.users u on u.id = p.id
  join public.user_roles r on r.user_id = p.id and r.role = 'customer'
  where (p_blocked is null or p.blocked = p_blocked)
    -- strpos, not LIKE: a % or _ typed into the search box is an ordinary character.
    and (coalesce(p_search, '') = ''
      or strpos(lower(concat_ws(' ', p.full_name, u.email, p.company, p.phone)), lower(p_search)) > 0)
  order by p.created_at desc, p.id
  limit least(greatest(p_limit, 1), 500) offset greatest(p_offset, 0);
end;
$$;
revoke all on function public.admin_list_customers(text, boolean, integer, integer) from public, anon;
grant execute on function public.admin_list_customers(text, boolean, integer, integer) to authenticated;

-- Contact details for the accounts behind a list of tickets or licenses.
create or replace function public.admin_contacts(p_ids uuid[])
returns table (
  id uuid,
  email text,
  full_name text,
  company text,
  phone text,
  blocked boolean,
  created_at timestamptz,
  last_sign_in_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
  select p.id, u.email::text, p.full_name, p.company, p.phone, p.blocked, p.created_at,
    u.last_sign_in_at
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.id = any (p_ids);
end;
$$;
revoke all on function public.admin_contacts(uuid[]) from public, anon;
grant execute on function public.admin_contacts(uuid[]) to authenticated;

-- ── Payment verification records (never visible to customers) ────────
create table if not exists public.order_payment_records (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  method public.payment_method not null,
  reference text check (char_length(reference) <= 120),
  note text check (char_length(note) <= 2000),
  verified boolean not null default false,
  recorded_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (coalesce(btrim(reference), '') <> '' or coalesce(btrim(note), '') <> '')
);
create index if not exists order_payment_records_order_id_idx
  on public.order_payment_records (order_id, created_at);

alter table public.order_payment_records enable row level security;
revoke all on public.order_payment_records from anon, authenticated;
-- A record is evidence: it can be added and read, never edited or removed through the API.
grant select, insert on public.order_payment_records to authenticated;
drop policy if exists order_payment_records_admin on public.order_payment_records;
create policy order_payment_records_admin on public.order_payment_records for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create or replace trigger audit_admin after insert or update or delete on public.order_payment_records
  for each row execute function private.audit_admin_change();
create or replace trigger audit_admin after insert or update or delete on public.order_internal_notes
  for each row execute function private.audit_admin_change();
create or replace trigger audit_admin after insert or update or delete on public.ticket_replies
  for each row execute function private.audit_admin_change();

create index if not exists orders_created_idx on public.orders (created_at desc);

-- ── Categories ───────────────────────────────────────────────────────
create or replace function private.category_in_use(p_id uuid)
returns boolean
language sql
volatile
security definer
set search_path = ''
as $$
  select exists (select 1 from public.products where category_id = p_id)
      or exists (select 1 from public.servers where category_id = p_id)
      or exists (select 1 from public.services where category_id = p_id)
      or exists (select 1 from public.blog_posts where category_id = p_id)
      or exists (select 1 from public.categories where parent_id = p_id);
$$;
revoke all on function private.category_in_use(uuid) from public;

create or replace function private.guard_category()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if private.category_in_use(old.id) then
      raise exception 'this category still has items; archive it instead' using errcode = '23503';
    end if;
    return old;
  end if;
  if tg_op = 'UPDATE' and new.kind is distinct from old.kind and private.category_in_use(old.id) then
    raise exception 'the type of a category with items cannot be changed' using errcode = '23514';
  end if;
  if new.parent_id is not null then
    if not exists (
      select 1 from public.categories where id = new.parent_id and kind = new.kind and id <> new.id
    ) then
      raise exception 'the parent must be another category of the same type' using errcode = '23514';
    end if;
    if exists (
      with recursive above as (
        select c.id, c.parent_id from public.categories c where c.id = new.parent_id
        union
        select c.id, c.parent_id from public.categories c join above a on c.id = a.parent_id
      )
      select 1 from above where id = new.id
    ) then
      raise exception 'a category cannot be inside itself' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.guard_category() from public;
create or replace trigger guard_category before insert or update or delete on public.categories
  for each row execute function private.guard_category();

-- A server cannot be filed under a blog category, and so on.
create or replace function private.check_category_kind()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.category_id is not null and not exists (
    select 1 from public.categories where id = new.category_id and kind = tg_argv[0]
  ) then
    raise exception 'choose a % category', tg_argv[0] using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.check_category_kind() from public;
create or replace trigger check_category_kind before insert or update of category_id on public.products
  for each row execute function private.check_category_kind('product');
create or replace trigger check_category_kind before insert or update of category_id on public.servers
  for each row execute function private.check_category_kind('server');
create or replace trigger check_category_kind before insert or update of category_id on public.services
  for each row execute function private.check_category_kind('service');
create or replace trigger check_category_kind before insert or update of category_id on public.blog_posts
  for each row execute function private.check_category_kind('blog');

-- ── Stock: set an exact count through the ledger ─────────────────────
-- The row is locked first, so two people adjusting at once cannot lose a change.
create or replace function public.admin_set_stock(
  p_type text,
  p_id uuid,
  p_target integer,
  p_note text default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_stock integer;
begin
  if not private.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_target < 0 then
    raise exception 'stock cannot be negative' using errcode = '23514';
  end if;
  if p_type = 'product' then
    select stock into current_stock from public.products where id = p_id for update;
  elsif p_type = 'server' then
    select stock into current_stock from public.servers where id = p_id for update;
  else
    raise exception 'unknown item type' using errcode = '23514';
  end if;
  if not found then
    raise exception 'item not found' using errcode = 'P0002';
  end if;
  if p_target is not distinct from current_stock then
    return;
  end if;
  -- "Not counted" (null) and "first count is zero" have no quantity to put in the ledger.
  if p_target is null or (current_stock is null and p_target = 0) then
    if p_type = 'product' then
      update public.products set stock = p_target where id = p_id;
    else
      update public.servers set stock = p_target where id = p_id;
    end if;
    return;
  end if;
  insert into public.stock_movements (product_id, server_id, delta, reason, note)
  values (
    case when p_type = 'product' then p_id end,
    case when p_type = 'server' then p_id end,
    p_target - coalesce(current_stock, 0),
    'adjustment',
    nullif(left(btrim(p_note), 500), '')
  );
end;
$$;
revoke all on function public.admin_set_stock(text, uuid, integer, text) from public, anon;
grant execute on function public.admin_set_stock(text, uuid, integer, text) to authenticated;

-- ── Photo order, changed in one statement ────────────────────────────
create or replace function public.admin_reorder_images(p_kind text, p_parent uuid, p_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  matching integer;
  existing integer;
begin
  if not private.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_kind = 'product' then
    select count(*), count(*) filter (where id = any (p_ids)) into existing, matching
    from public.product_images where product_id = p_parent;
  elsif p_kind = 'server' then
    select count(*), count(*) filter (where id = any (p_ids)) into existing, matching
    from public.server_images where server_id = p_parent;
  else
    raise exception 'unknown item type' using errcode = '23514';
  end if;
  if existing <> matching or existing <> cardinality(p_ids) then
    raise exception 'the photos have changed; reload the page' using errcode = '23514';
  end if;
  if p_kind = 'product' then
    update public.product_images i set sort_order = o.position - 1
    from unnest(p_ids) with ordinality as o (image_id, position)
    where i.id = o.image_id and i.product_id = p_parent;
  else
    update public.server_images i set sort_order = o.position - 1
    from unnest(p_ids) with ordinality as o (image_id, position)
    where i.id = o.image_id and i.server_id = p_parent;
  end if;
end;
$$;
revoke all on function public.admin_reorder_images(text, uuid, uuid[]) from public, anon;
grant execute on function public.admin_reorder_images(text, uuid, uuid[]) to authenticated;

-- ── Dashboard figures ────────────────────────────────────────────────
create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Karachi')::date;
begin
  if not private.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'orders_total', (select count(*) from public.orders),
    'orders_pending', (select count(*) from public.orders where status = 'pending_approval'),
    'agreed_total', (select coalesce(sum(agreed_amount), 0) from public.orders
      where status <> 'cancelled' and currency = 'PKR'),
    'agreed_orders', (select count(*) from public.orders
      where agreed_amount is not null and status <> 'cancelled' and currency = 'PKR'),
    'low_stock', (select count(*) from public.products where stock < 5 and status <> 'archived')
      + (select count(*) from public.servers where stock < 5 and status <> 'archived'),
    'unknown_stock', (select count(*) from public.products where stock is null and status <> 'archived')
      + (select count(*) from public.servers where stock is null and status <> 'archived'),
    'expiring_licenses', (select count(*) from public.licenses
      where status <> 'revoked' and expires_on between today and today + 7),
    'expired_licenses', (select count(*) from public.licenses
      where status <> 'revoked' and expires_on < today),
    'new_enquiries', (select count(*) from public.contact_requests where status = 'new'),
    'open_tickets', (select count(*) from public.support_tickets
      where status in ('open', 'in_progress'))
  );
end;
$$;
revoke all on function public.admin_dashboard_stats() from public, anon;
grant execute on function public.admin_dashboard_stats() to authenticated;

-- ── Logos for partners and clients ───────────────────────────────────
-- Same limits as the other image buckets: public by exact link, not listable, admin writes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-images', 'site-images', true, 5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists brand_images_admin_read on storage.objects;
create policy brand_images_admin_read on storage.objects for select to authenticated
  using (bucket_id = 'site-images' and (select private.is_admin()));
drop policy if exists brand_images_admin_insert on storage.objects;
create policy brand_images_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'site-images' and (select private.is_admin()));
drop policy if exists brand_images_admin_update on storage.objects;
create policy brand_images_admin_update on storage.objects for update to authenticated
  using (bucket_id = 'site-images' and (select private.is_admin()))
  with check (bucket_id = 'site-images' and (select private.is_admin()));
drop policy if exists brand_images_admin_delete on storage.objects;
create policy brand_images_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'site-images' and (select private.is_admin()));
