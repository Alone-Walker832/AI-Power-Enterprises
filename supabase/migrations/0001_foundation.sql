-- 0001: extensions, enum types and shared helper functions.
-- Safe to run more than once. Never edit after it has been applied: add a new migration instead.

create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- Helpers live in a schema the Data API does not expose.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

do $$ begin create type public.app_role as enum ('customer', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin create type public.publish_status as enum ('draft', 'published', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin create type public.order_status as enum
  ('pending_approval', 'contacted', 'approved', 'payment_pending', 'paid', 'processing', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin create type public.order_item_type as enum ('product', 'server', 'service');
exception when duplicate_object then null; end $$;

do $$ begin create type public.payment_method as enum ('easypaisa', 'jazzcash', 'bank_transfer', 'cash_on_delivery');
exception when duplicate_object then null; end $$;

do $$ begin create type public.invoice_status as enum ('draft', 'issued', 'paid', 'void');
exception when duplicate_object then null; end $$;

do $$ begin create type public.discount_type as enum ('percent', 'fixed');
exception when duplicate_object then null; end $$;

do $$ begin create type public.stock_reason as enum
  ('purchase', 'sale', 'reservation', 'release', 'return', 'adjustment');
exception when duplicate_object then null; end $$;

do $$ begin create type public.license_status as enum ('active', 'expiring', 'expired', 'revoked');
exception when duplicate_object then null; end $$;

do $$ begin create type public.ticket_status as enum
  ('open', 'in_progress', 'waiting_customer', 'resolved', 'closed');
exception when duplicate_object then null; end $$;

do $$ begin create type public.ticket_priority as enum ('low', 'normal', 'high', 'critical');
exception when duplicate_object then null; end $$;

do $$ begin create type public.contact_status as enum ('new', 'in_progress', 'closed', 'spam');
exception when duplicate_object then null; end $$;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Signed-in customers and admins share the "authenticated" database role, so column rights
-- cannot separate them. This trigger lets a non-admin change only the columns named as
-- trigger arguments. Trigger names starting with "guard_" run before "set_updated_at".
create or replace function private.guard_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'anon' then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if current_user = 'authenticated' and not private.is_admin()
     and (to_jsonb(new) - tg_argv::text[]) is distinct from (to_jsonb(old) - tg_argv::text[]) then
    raise exception 'you may not change these fields' using errcode = '42501';
  end if;
  return new;
end;
$$;
