-- 0003: categories, products, product images, services and stock movements.
-- There are deliberately no price columns: prices are quoted privately per order.

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('product', 'server', 'service', 'blog')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  parent_id uuid references public.categories (id) on delete set null,
  sort_order integer not null default 0,
  status public.publish_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (kind, slug)
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) <= 200),
  brand text,
  sku text unique,
  summary text,
  description text,
  specs jsonb not null default '[]'::jsonb check (jsonb_typeof(specs) = 'array'),
  condition text,
  stock integer check (stock >= 0),
  featured boolean not null default false,
  status public.publish_status not null default 'draft',
  sort_order integer not null default 0,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_category_id_idx on public.products (category_id);
create index if not exists products_status_sort_idx on public.products (status, sort_order);
create index if not exists products_name_trgm_idx on public.products using gin (name extensions.gin_trgm_ops);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  path text not null,
  alt text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (product_id, path)
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  short_title text,
  summary text,
  description text,
  href text check (href like '/%' and href not like '//%'),
  icon text,
  image_path text,
  items text[] not null default '{}',
  featured boolean not null default false,
  status public.publish_status not null default 'draft',
  sort_order integer not null default 0,
  seo_title text,
  seo_description text,
  seo_keywords text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists services_category_id_idx on public.services (category_id);

-- A ledger: stock is changed by adding a row, so every change keeps its reason and author.
-- server_id and order_id receive their foreign keys in later migrations.
create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products (id) on delete cascade,
  server_id uuid,
  order_id uuid,
  delta integer not null check (delta <> 0),
  reason public.stock_reason not null,
  note text,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (num_nonnulls(product_id, server_id) = 1)
);
create index if not exists stock_movements_product_id_idx on public.stock_movements (product_id);
create index if not exists stock_movements_server_id_idx on public.stock_movements (server_id);

create or replace trigger set_updated_at before update on public.categories
  for each row execute function private.set_updated_at();
create or replace trigger set_updated_at before update on public.products
  for each row execute function private.set_updated_at();
create or replace trigger set_updated_at before update on public.services
  for each row execute function private.set_updated_at();

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.services enable row level security;
alter table public.stock_movements enable row level security;

revoke all on public.categories, public.products, public.product_images, public.services,
  public.stock_movements from anon, authenticated;
grant select on public.categories, public.products, public.product_images, public.services to anon;
grant select, insert, update, delete on public.categories, public.products, public.product_images,
  public.services to authenticated;
grant select, insert on public.stock_movements to authenticated;

drop policy if exists categories_public on public.categories;
create policy categories_public on public.categories for select to anon, authenticated
  using (status = 'published');
drop policy if exists categories_admin on public.categories;
create policy categories_admin on public.categories for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists products_public on public.products;
create policy products_public on public.products for select to anon, authenticated
  using (status = 'published');
drop policy if exists products_admin on public.products;
create policy products_admin on public.products for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists product_images_public on public.product_images;
create policy product_images_public on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.status = 'published'));
drop policy if exists product_images_admin on public.product_images;
create policy product_images_admin on public.product_images for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists services_public on public.services;
create policy services_public on public.services for select to anon, authenticated
  using (status = 'published');
drop policy if exists services_admin on public.services;
create policy services_admin on public.services for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists stock_movements_admin_read on public.stock_movements;
create policy stock_movements_admin_read on public.stock_movements for select to authenticated
  using ((select private.is_admin()));
drop policy if exists stock_movements_admin_add on public.stock_movements;
create policy stock_movements_admin_add on public.stock_movements for insert to authenticated
  with check ((select private.is_admin()));
