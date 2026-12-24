-- 0004: server catalog and gallery images, plus stock bookkeeping. No price columns.

create table if not exists public.servers (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  brand text not null check (brand ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  model text not null check (char_length(model) <= 200),
  short_model text,
  generation text,
  generation_year text,
  form_factor text,
  category text,
  tagline text,
  description text,
  cpu text,
  sockets smallint check (sockets between 1 and 64),
  ram text,
  dimm_slots smallint check (dimm_slots between 1 and 512),
  storage text,
  raid text,
  idrac text, -- iDRAC on Dell, iLO on HPE
  condition text,
  stock integer check (stock >= 0),
  specs jsonb not null default '[]'::jsonb check (jsonb_typeof(specs) = 'array'),
  highlights text[] not null default '{}',
  use_cases text[] not null default '{}',
  featured boolean not null default false,
  status public.publish_status not null default 'draft',
  sort_order integer not null default 0,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists servers_status_sort_idx on public.servers (status, sort_order);
create index if not exists servers_brand_form_idx on public.servers (brand, form_factor);
create index if not exists servers_category_id_idx on public.servers (category_id);
create index if not exists servers_model_trgm_idx on public.servers using gin (model extensions.gin_trgm_ops);

create table if not exists public.server_images (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers (id) on delete cascade,
  path text not null,
  alt text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (server_id, path)
);

do $$ begin
  alter table public.stock_movements add constraint stock_movements_server_id_fkey
    foreign key (server_id) references public.servers (id) on delete cascade;
exception when duplicate_object then null; end $$;

-- Applies a ledger row to the item. Stock that was never counted (null) starts from zero,
-- and the check constraint rejects a movement that would take stock below zero.
create or replace function private.apply_stock_movement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.product_id is not null then
    update public.products set stock = coalesce(stock, 0) + new.delta where id = new.product_id;
  else
    update public.servers set stock = coalesce(stock, 0) + new.delta where id = new.server_id;
  end if;
  return new;
end;
$$;
revoke all on function private.apply_stock_movement() from public;

create or replace trigger apply_stock_movement after insert on public.stock_movements
  for each row execute function private.apply_stock_movement();
create or replace trigger set_updated_at before update on public.servers
  for each row execute function private.set_updated_at();

alter table public.servers enable row level security;
alter table public.server_images enable row level security;

revoke all on public.servers, public.server_images from anon, authenticated;
grant select on public.servers, public.server_images to anon;
grant select, insert, update, delete on public.servers, public.server_images to authenticated;

drop policy if exists servers_public on public.servers;
create policy servers_public on public.servers for select to anon, authenticated
  using (status = 'published');
drop policy if exists servers_admin on public.servers;
create policy servers_admin on public.servers for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists server_images_public on public.server_images;
create policy server_images_public on public.server_images for select to anon, authenticated
  using (exists (select 1 from public.servers s where s.id = server_id and s.status = 'published'));
drop policy if exists server_images_admin on public.server_images;
create policy server_images_admin on public.server_images for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
