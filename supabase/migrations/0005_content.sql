-- 0005: pages and sections, blog, partners, clients, FAQs and site settings.
-- SEO, answer-engine (FAQ) and structured-data fields are editable per record.

create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug like '/%' and slug not like '//%'),
  title text not null,
  seo_title text,
  seo_description text,
  seo_keywords text[] not null default '{}',
  status public.publish_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.page_sections (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages (id) on delete cascade,
  key text not null,
  heading text,
  body text,
  data jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  status public.publish_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (page_id, key)
);

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  excerpt text,
  body text not null default '',
  cover_path text,
  cover_alt text,
  author_id uuid default auth.uid() references auth.users (id) on delete set null,
  author_name text,
  status public.publish_status not null default 'draft',
  published_at timestamptz,
  seo_title text,
  seo_description text,
  seo_keywords text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists blog_posts_published_idx on public.blog_posts (status, published_at desc);

create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  focus text,
  badge text,
  logo_path text,
  website text check (website like 'https://%'),
  sort_order integer not null default 0,
  status public.publish_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  tag text,
  logo_path text,
  sort_order integer not null default 0,
  status public.publish_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (name, category)
);

create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  page_slug text not null default '/',
  question text not null,
  answer text not null,
  sort_order integer not null default 0,
  status public.publish_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (page_slug, question)
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);

create or replace trigger set_updated_at before update on public.pages
  for each row execute function private.set_updated_at();
create or replace trigger set_updated_at before update on public.page_sections
  for each row execute function private.set_updated_at();
create or replace trigger set_updated_at before update on public.blog_posts
  for each row execute function private.set_updated_at();
create or replace trigger set_updated_at before update on public.partners
  for each row execute function private.set_updated_at();
create or replace trigger set_updated_at before update on public.clients
  for each row execute function private.set_updated_at();
create or replace trigger set_updated_at before update on public.faqs
  for each row execute function private.set_updated_at();
create or replace trigger set_updated_at before update on public.site_settings
  for each row execute function private.set_updated_at();

alter table public.pages enable row level security;
alter table public.page_sections enable row level security;
alter table public.blog_posts enable row level security;
alter table public.partners enable row level security;
alter table public.clients enable row level security;
alter table public.faqs enable row level security;
alter table public.site_settings enable row level security;

revoke all on public.pages, public.page_sections, public.blog_posts, public.partners,
  public.clients, public.faqs, public.site_settings from anon, authenticated;
grant select on public.pages, public.page_sections, public.blog_posts, public.partners,
  public.clients, public.faqs, public.site_settings to anon;
grant select, insert, update, delete on public.pages, public.page_sections, public.blog_posts,
  public.partners, public.clients, public.faqs, public.site_settings to authenticated;

drop policy if exists pages_public on public.pages;
create policy pages_public on public.pages for select to anon, authenticated
  using (status = 'published');
drop policy if exists page_sections_public on public.page_sections;
create policy page_sections_public on public.page_sections for select to anon, authenticated
  using (status = 'published'
    and exists (select 1 from public.pages p where p.id = page_id and p.status = 'published'));
drop policy if exists blog_posts_public on public.blog_posts;
create policy blog_posts_public on public.blog_posts for select to anon, authenticated
  using (status = 'published' and published_at <= now());
drop policy if exists partners_public on public.partners;
create policy partners_public on public.partners for select to anon, authenticated
  using (status = 'published');
drop policy if exists clients_public on public.clients;
create policy clients_public on public.clients for select to anon, authenticated
  using (status = 'published');
drop policy if exists faqs_public on public.faqs;
create policy faqs_public on public.faqs for select to anon, authenticated
  using (status = 'published');
drop policy if exists site_settings_public on public.site_settings;
create policy site_settings_public on public.site_settings for select to anon, authenticated
  using (is_public);

drop policy if exists pages_admin on public.pages;
create policy pages_admin on public.pages for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists page_sections_admin on public.page_sections;
create policy page_sections_admin on public.page_sections for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists blog_posts_admin on public.blog_posts;
create policy blog_posts_admin on public.blog_posts for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists partners_admin on public.partners;
create policy partners_admin on public.partners for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists clients_admin on public.clients;
create policy clients_admin on public.clients for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists faqs_admin on public.faqs;
create policy faqs_admin on public.faqs for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists site_settings_admin on public.site_settings;
create policy site_settings_admin on public.site_settings for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
