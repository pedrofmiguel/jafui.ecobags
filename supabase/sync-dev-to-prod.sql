-- ============================================================
-- Copy backoffice content from DEV to PROD
--
-- Run before a release, once the client has finished editing on dev.
--
-- HOW IT WORKS
-- Each block is a GENERATOR: you run it on DEV, and it returns ready-made
-- SQL statements. Copy those, paste into PROD, run them there.
--
-- Do NOT hand-copy the JSON or the text — Portuguese apostrophes ("d'água")
-- break naive quoting. format(%L) escapes everything correctly.
--
-- Nothing here is destructive on prod except by overwriting the exact
-- columns named. Orders, products and customers are never touched.
--
-- THE CATALOGUE (products, variants, coleções, types, tags, photographs)
-- is not copied here. Since November 2026 the client builds it on dev, and
-- scripts/migrate-dev-to-prod.ts copies it, photographs included, with a
-- dry run first. That script can also copy the texts (--with-texts), with
-- any photographs in them, which block 1 below cannot.
-- ============================================================


-- ============================================================
-- 1. PAGE TEXTS  (almost always the one you want)
--
-- The `copy` column holds everything under Textos, in BOTH languages:
-- hero taglines, footer, product note, contact reply, coming-soon,
-- all ten Sobre slides, and the whole Como Funciona page with its steps.
--
-- RUN ON: dev   →   paste result into: prod
-- ============================================================

select format(
  'update site_settings set copy = %L::jsonb, updated_at = now() where id = 1;',
  copy
) as run_this_on_prod
from site_settings where id = 1;


-- ============================================================
-- 2. SETTINGS AND EMAIL TEMPLATES  (only if she edited Definições)
--
-- Includes block 1, so run this INSTEAD of it — not as well.
--
-- site_mode is deliberately excluded. If dev happens to be sitting in
-- "paused" or "coming_soon", copying it would take the live shop offline.
-- Prod keeps its own state.
--
-- RUN ON: dev   →   paste result into: prod
-- ============================================================

select format(
  $f$update site_settings set
       copy = %L::jsonb,
       pause_title = %L, pause_message = %L,
       email_pending_subject = %L,  email_pending_body = %L,
       email_approved_subject = %L, email_approved_body = %L,
       email_declined_subject = %L, email_declined_body = %L,
       email_sent_subject = %L,     email_sent_body = %L,
       email_processing_subject = %L, email_processing_body = %L,
       email_returned_subject = %L,   email_returned_body = %L,
       shipping_packaging_weight_g = %s,
       updated_at = now()
     where id = 1;$f$,
  copy, pause_title, pause_message,
  email_pending_subject,  email_pending_body,
  email_approved_subject, email_approved_body,
  email_declined_subject, email_declined_body,
  email_sent_subject,     email_sent_body,
  email_processing_subject, email_processing_body,
  email_returned_subject,   email_returned_body,
  shipping_packaging_weight_g
) as run_this_on_prod
from site_settings where id = 1;


-- ============================================================
-- 3. PRODUCT WEIGHTS AND SHIPPING RATES
--
-- Needed once, and again whenever CTT prices change. Without categories,
-- every product falls back to a default weight and shipping is wrong.
--
-- These are upserts, so re-running is safe and simply refreshes values.
--
-- RUN ON: dev   →   paste ALL returned rows into: prod
-- ============================================================

select format(
  'insert into product_categories (name, weight_g, sort_order) values (%L, %s, %s) '
  'on conflict (name) do update set weight_g = excluded.weight_g, sort_order = excluded.sort_order;',
  name, weight_g, sort_order
) as run_this_on_prod
from product_categories order by sort_order;

select format(
  'insert into shipping_rates (zone, max_weight_g, price, sort_order) values (%L, %s, %s, %s) '
  'on conflict (zone, max_weight_g) do update set price = excluded.price, sort_order = excluded.sort_order;',
  zone, max_weight_g, price, sort_order
) as run_this_on_prod
from shipping_rates order by zone, max_weight_g;


-- ============================================================
-- 4. STORE LOCATIONS  (optional — only if she added markets on dev)
--
-- No natural unique key, so this inserts rather than upserts. Check prod
-- first or you will get duplicate pins on the map.
--
-- RUN ON: dev   →   paste into: prod
-- ============================================================

select format(
  'insert into store_locations (name, address, maps_query, lat, lng, website) values (%L, %L, %L, %L, %L, %L);',
  name, address, maps_query, lat, lng, website
) as run_this_on_prod
from store_locations
where name !~* 'teste'   -- the test market on dev
order by name;


-- ============================================================
-- 5. VERIFY — run on BOTH and compare the two results
-- ============================================================

select
  site_mode,
  length(copy::text)                              as copy_size,
  left(copy->'pt'->>'heroTagline', 40)            as pt_hero,
  left(copy->'en'->>'heroTagline', 40)            as en_hero,
  jsonb_array_length(coalesce(copy->'pt'->'howItWorks'->'steps', '[]'::jsonb)) as pt_steps,
  (select count(*) from product_categories)       as categories,
  (select count(*) from shipping_rates)           as rates,
  (select count(*) from products where category_id is null and is_active = true)
                                                  as products_without_weight
from site_settings where id = 1;

-- copy_size, pt_hero and en_hero should match between the two databases.
-- categories should be 15, rates 5 (or however many you have configured).
-- products_without_weight counts live products that would fall back to the
-- default weight — those need a Tipo assigned in the backoffice.


-- ============================================================
-- NEVER COPY THESE
--
--   orders, order_items   real customer orders live on prod
--   products, product_variants, product_tags, tags, collections
--                         use scripts/migrate-dev-to-prod.ts, never hand-copied SQL
--   coupons               dev codes are throwaway; copying them would make
--                         test discounts redeemable by real customers
--   site_mode             see block 2 — it can take the live shop offline
--   auth.users            admin logins are per-project
-- ============================================================
