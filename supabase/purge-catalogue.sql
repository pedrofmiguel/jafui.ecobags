-- ============================================================
-- Purge the catalogue and test transactions.
--
-- ORDER MATTERS:
--   1. Run supabase/schema.sql first, on the same database. It is
--      idempotent and creates anything that drifted out of existence.
--   2. Then run this file.
--   3. Verify with the last query here.
-- Do the whole sequence on DEV, confirm, then repeat on PROD.
--
-- Safe while the site is not yet live. NOT reversible.
--
-- WHAT SURVIVES, on purpose:
--   site_settings      - every text she edited under Textos, PT and EN
--   product_categories - the weight brackets (porta-chaves 20g, mochila 400g)
--   shipping_rates     - the CTT rate tables built from the CSV
--   store_locations    - the markets and shops under Onde Encontrar
-- Optional blocks at the bottom clear those too, if that is what you want.
-- ============================================================


-- ── 0. Which expected tables are missing? ────────────────────
-- Run this on BOTH databases before anything else. Anything listed
-- here does not exist, and whatever feature uses it is broken.
select t as missing_table
from unnest(array[
  'tags','product_categories','products','product_variants','product_tags',
  'store_locations','shipping_rates','coupons','orders','order_items',
  'site_settings'
]) as t
where to_regclass('public.' || t) is null;


-- ── 1. The purge ─────────────────────────────────────────────
-- Skips any table that does not exist rather than aborting the whole
-- transaction, because these two databases have drifted apart before.
-- Order is deliberate; the cascades would cover it, but the row counts
-- stay readable this way.
do $$
declare
  t text;
begin
  foreach t in array array[
    'orders',            -- order_items cascades from this
    'product_tags',
    'product_variants',
    'products',          -- parent_id cascades, so categorias take their children
    'tags',
    'coupons'
  ]
  loop
    if to_regclass('public.' || t) is null then
      raise notice 'skipped %: table does not exist', t;
    else
      execute format('delete from public.%I', t);
      raise notice 'cleared %', t;
    end if;
  end loop;
end $$;


-- ── 2. Verify ────────────────────────────────────────────────
-- The first six should be 0. The kept_ ones should not be.
-- Tolerates missing tables: anything absent simply does not appear.
select
  t as table_name,
  (xpath(
     '/row/c/text()',
     query_to_xml(format('select count(*) as c from public.%I', t), false, true, '')
   ))[1]::text::bigint as rows
from unnest(array[
  'products','product_variants','product_tags','tags','orders','order_items',
  'coupons','product_categories','shipping_rates','store_locations','site_settings'
]) as t
where to_regclass('public.' || t) is not null
order by 1;


-- ============================================================
-- OPTIONAL - only if you really do want these gone too.
-- Re-entering the CTT rate tables and her Textos is hours of work,
-- so these are commented out deliberately.
-- ============================================================

-- Weight brackets. Without these every product falls back to 200g and
-- shipping is mispriced until they are seeded again.
-- delete from product_categories;

-- CTT rate tables, the ones built from your CSV.
-- delete from shipping_rates;

-- Markets and shops shown on Onde Encontrar.
-- delete from store_locations;

-- Her entire Textos content, both languages. This is the one that is
-- genuinely painful to lose.
-- update site_settings set copy = '{}'::jsonb;
