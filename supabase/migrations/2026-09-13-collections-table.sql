-- Coleções become a first-class table.
--
-- Run on DEV, verify, then run the identical file on PROD.
-- Idempotent. Intended to run on an empty catalogue (after the purge);
-- it drops the products-as-categories experiment rather than migrating it.
--
-- WHY: a coleção is never sold. It has no price, no stock, no weight and no
-- variants. Modelling it as a product meant every query that means "things a
-- customer can buy" had to remember to exclude them - a tax that produced
-- three separate bugs the day it was introduced.

-- ── 1. The table ─────────────────────────────────────────────
create table if not exists collections (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image text,
  is_active boolean not null default true,
  -- Shown on the front page alongside featured products.
  is_featured boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- Distinct from products.category_id, which is the shipping WEIGHT bracket.
alter table products
  add column if not exists collection_id uuid references collections(id) on delete set null;

create index if not exists products_collection_id_idx on products(collection_id);

-- ── 2. Row level security ────────────────────────────────────
alter table collections enable row level security;

drop policy if exists "Public read collections" on collections;
create policy "Public read collections" on collections
  for select using (is_active = true);

drop policy if exists "Admin write collections" on collections;
create policy "Admin write collections" on collections
  for all using (auth.role() = 'authenticated');

-- ── 3. Retire products-as-categories ─────────────────────────
-- The one-level trigger, then the columns it guarded.
drop trigger if exists products_depth_guard on products;
drop function if exists enforce_product_depth();

alter table products drop column if exists parent_id;
alter table products drop column if exists sells_directly;
alter table products drop column if exists is_category;

-- ── 4. Retire the "Coleção" tag type ─────────────────────────
-- Collections are first-class now, so a tag meaning the same thing is a
-- second way to do one job. Tags keep their type column but only
-- 'product_type' remains in use.
delete from tags where type = 'collection';

-- The 1g "Coleção" weight bracket existed only so a collection-as-product
-- had something to weigh. Nothing weighs a collection any more.
-- Products pointing at it fall back to the 200g default.
delete from product_categories where name = 'Coleção';

-- ── Verify ───────────────────────────────────────────────────
select
  to_regclass('public.collections') is not null                      as collections_table,
  (select count(*) from collections)                                 as collections,
  (select count(*) from products where collection_id is not null)    as products_in_collections,
  (select count(*) from tags where type = 'collection')              as leftover_collection_tags,
  (select count(*) from information_schema.columns
     where table_name = 'products'
       and column_name in ('parent_id','sells_directly','is_category')) as leftover_old_columns;
