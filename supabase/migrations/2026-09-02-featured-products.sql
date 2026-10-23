-- Front-page curation.
--
-- Run on DEV first, verify, then run the identical file on PROD.
-- Idempotent: safe to re-run.

-- The front page shows only what is ticked here; the full catalogue lives
-- on /products. Default false so turning this on does not suddenly put
-- every existing product on the front page.
alter table products
  add column if not exists is_featured boolean not null default false;

create index if not exists products_is_featured_idx
  on products(is_featured) where is_featured;
