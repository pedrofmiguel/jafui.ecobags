-- Each product type's English name (client request, 28 Nov 2026).
--
-- `name` stays the Portuguese one, and the Loja's ?tipo= links keep being
-- made from it, so a link works in either language. The English site's
-- type filter shows `name_en`, or the Portuguese name while it is empty.
-- Both are edited side by side in Envios → Tipos de Produto. Until this has
-- run, types keep working in Portuguese only, and Envios saves everything
-- but the English name (it says what to run).
--
-- Safe to run more than once. Already folded into supabase/schema.sql.

alter table product_categories add column if not exists name_en text;

notify pgrst, 'reload schema';
