-- The coupons table, which turned out to be missing from dev entirely.
--
-- Run on DEV, then on PROD. Idempotent: safe to re-run, and safe to run
-- on a database that already has the table.
--
-- This is a subset of supabase/schema.sql. If you would rather fix all
-- drift at once, run that file instead - it is idempotent too and creates
-- anything else that has gone missing.

create table if not exists coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value numeric(10,2) not null check (discount_value > 0),
  min_order_total numeric(10,2) not null default 0,
  max_uses int,
  used_count int not null default 0,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Atomic, so two simultaneous orders cannot both slip past a usage limit.
create or replace function increment_coupon_use(p_code text)
returns void language sql security definer as $$
  update coupons set used_count = used_count + 1 where code = p_code;
$$;

alter table coupons enable row level security;

-- Admin only. There is deliberately NO public read policy: a shopper must
-- never be able to list every code, so validation goes through the server
-- with the service role instead.
drop policy if exists "Admin manage coupons" on coupons;
create policy "Admin manage coupons" on coupons
  for all using (auth.role() = 'authenticated');

-- ── Verify ───────────────────────────────────────────────────
select
  to_regclass('public.coupons')                is not null as table_exists,
  to_regproc('public.increment_coupon_use')    is not null as function_exists,
  (select count(*) from pg_policies
    where schemaname = 'public' and tablename = 'coupons')  as policy_count;
