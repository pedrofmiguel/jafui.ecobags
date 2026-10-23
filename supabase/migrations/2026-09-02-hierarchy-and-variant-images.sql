-- Categoria -> Produto -> Variante, plus a gallery per variant.
--
-- Run on DEV first, verify, then run the identical file on PROD.
-- Idempotent: safe to re-run.

-- ── 1. Product hierarchy ──────────────────────────────────────────
-- A "categoria" is just a product that has children, so the existing
-- product flow (form, gallery, tags, slug, page) is reused as-is.
alter table products
  add column if not exists parent_id uuid references products(id) on delete cascade;

create index if not exists products_parent_id_idx on products(parent_id);

-- A categoria may also be sold in its own right. Unchecked, it is a pure
-- container and its page only lists the products underneath it.
alter table products
  add column if not exists sells_directly boolean not null default true;

-- Nesting is capped at one level. Without this a stray edit in the
-- backoffice could build a chain the shop grid would silently drop.
create or replace function enforce_product_depth() returns trigger as $$
begin
  if new.parent_id is null then
    return new;
  end if;
  if new.parent_id = new.id then
    raise exception 'Um produto nao pode ser pai de si proprio';
  end if;
  if exists (select 1 from products p where p.id = new.parent_id and p.parent_id is not null) then
    raise exception 'So e suportado um nivel: categoria -> produto';
  end if;
  if exists (select 1 from products c where c.parent_id = new.id) then
    raise exception 'Um produto com sub-produtos nao pode ser colocado dentro de outro';
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists products_depth_guard on products;
create trigger products_depth_guard
  before insert or update of parent_id on products
  for each row execute function enforce_product_depth();

-- ── 2. Variant galleries ──────────────────────────────────────────
-- "image" stays as a read-only fallback for one release so older rows
-- keep rendering; new writes go to "images" only.
alter table product_variants
  add column if not exists images text[] not null default '{}';

update product_variants
   set images = array[image]
 where image is not null and image <> '' and images = '{}';
