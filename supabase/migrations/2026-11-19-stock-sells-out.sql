-- Stock that runs out on its own (client request, 19 Nov 2026).
--
-- Every piece is one of a kind, so a product and each of its variants hold
-- one unit unless the atelier raises it in the backoffice. An order takes
-- the unit: a variant left with none is switched off and cannot be bought,
-- and a product without variants stays in the shop but reads as sold out.
-- When nothing of a product is left, the shop shows it greyed out with
-- "Já fui, ups!".
--
-- Until this has run, a product without variants has no stock of its own
-- and stays for sale, and the shop cannot see a variant that is switched
-- off, so a product whose variants are all gone is not greyed out.
--
-- Safe to run more than once. Already folded into supabase/schema.sql.

alter table products add column if not exists stock int not null default 1;

alter table product_variants alter column stock set default 1;

-- The shop reads the variants it sells and the ones sold out (stock 0), so
-- it can strike those through and grey out a product with nothing left. A
-- variant switched off with pieces still in stock stays hidden: that is one
-- scripts/migrate-dev-to-prod.ts took off prod because it is gone from dev.
-- The variants of a product that is switched off stay hidden with it.
drop policy if exists "Public read variants" on product_variants;
create policy "Public read variants" on product_variants for select
  using (
    (is_active or stock <= 0)
    and exists (select 1 from products p where p.id = product_id and p.is_active)
  );
