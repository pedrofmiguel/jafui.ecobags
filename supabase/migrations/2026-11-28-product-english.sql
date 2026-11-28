-- Each product's English name (client request, 28 Nov 2026).
--
-- `name` stays the Portuguese one. The English site shows `name_en`, or the
-- Portuguese name while it is empty. Both are edited side by side in the
-- product form. Orders and emails keep the Portuguese name. Until this has
-- run, products keep working in Portuguese only, but the product form
-- cannot save (it says so).
--
-- Safe to run more than once. Already folded into supabase/schema.sql.

alter table products add column if not exists name_en text;

notify pgrst, 'reload schema';
