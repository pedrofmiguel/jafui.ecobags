-- Mark a product as a categoria explicitly.
--
-- Run on DEV, then on PROD. Idempotent: safe to re-run.
--
-- Until now "categoria" meant "product that happens to have children".
-- That breaks in two places: a categoria created before anything is filed
-- inside it would not appear as one at all, and a categoria whose products
-- are all deactivated would quietly turn back into a buyable product.

alter table products
  add column if not exists is_category boolean not null default false;

-- Backfill: anything already holding products is a categoria.
update products
   set is_category = true
 where is_category = false
   and id in (select parent_id from products where parent_id is not null);

create index if not exists products_is_category_idx
  on products(is_category) where is_category;

-- ── Verify ───────────────────────────────────────────────────
select
  count(*) filter (where is_category)                    as categorias,
  count(*) filter (where parent_id is not null)          as produtos_dentro_de_categorias,
  count(*) filter (where not is_category
                     and parent_id is null)              as produtos_soltos
from products;
