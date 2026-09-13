-- ============================================================
-- Purge the catalogue and test transactions.
--
-- Run on DEV, verify with the check query, then run the identical
-- file on PROD. Safe while the site is not yet live. NOT reversible.
--
-- WHAT SURVIVES, on purpose:
--   site_settings      - every text she edited under Textos, PT and EN
--   product_categories - the weight brackets (porta-chaves 20g, mochila 400g)
--   shipping_rates     - the CTT rate tables built from the CSV
--   store_locations    - the markets and shops under Onde Encontrar
-- Optional blocks at the bottom clear those too, if that is what you want.
-- ============================================================

begin;

-- 1. Orders first. order_items cascades from orders, so it needs no
--    statement of its own.
delete from orders;

-- 2. Catalogue. product_variants and product_tags both cascade from
--    products, and products.parent_id cascades too, so removing a
--    categoria takes everything filed under it. Listed explicitly anyway
--    so the intent is readable and each row count is visible.
delete from product_tags;
delete from product_variants;
delete from products;

-- 3. Taxonomy and promos.
delete from tags;
delete from coupons;

commit;

-- ── Check ────────────────────────────────────────────────────
-- The first seven should be 0; the kept_ columns should not be.
select
  (select count(*) from products)           as products,
  (select count(*) from product_variants)   as variants,
  (select count(*) from product_tags)       as product_tags,
  (select count(*) from tags)               as tags,
  (select count(*) from orders)             as orders,
  (select count(*) from order_items)        as order_items,
  (select count(*) from coupons)            as coupons,
  (select count(*) from product_categories) as kept_weight_categories,
  (select count(*) from shipping_rates)     as kept_shipping_rates,
  (select count(*) from store_locations)    as kept_store_locations,
  (select count(*) from site_settings)      as kept_settings;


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
