-- Variant colourways and collection accents.
--
-- The redesign renders a variant group as a row of colour dots rather than
-- text buttons, and the front page hero as a band in the colecao's own
-- colour. Neither value exists anywhere today, so both are added here.
--
-- Deliberately NOT a combination matrix. A variant stays what it already is:
-- one physical piece with its own photographs, stock, price and shipping
-- weight. For an upcycled atelier every bag is one of a kind, so a product
-- carries a single group of options ("Cor" for most, "Tamanho" or "Material"
-- where that fits) and the customer picks exactly one. product_variants.type
-- already stores that group key and `label` its display name, so the grouping
-- needs no schema change at all.

-- The swatch. Nullable because a group of sizes has no colour to show, and
-- the UI falls back to the option's name when this is absent.
alter table product_variants
  add column if not exists color text;

-- The hero band behind a featured colecao, and the tint the design uses on
-- that colecao's own page.
alter table collections
  add column if not exists accent_color text;

-- Guard rail rather than a free text field: a bad value here paints an
-- invisible swatch or an unreadable band, and neither fails loudly.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'product_variants_color_hex'
  ) then
    alter table product_variants
      add constraint product_variants_color_hex
      check (color is null or color ~* '^#[0-9a-f]{6}$');
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'collections_accent_hex'
  ) then
    alter table collections
      add constraint collections_accent_hex
      check (accent_color is null or accent_color ~* '^#[0-9a-f]{6}$');
  end if;
end $$;
