-- Each product's English description (client request, 29 Nov 2026).
--
-- `description` stays the Portuguese one. The English site shows
-- `description_en`, or the Portuguese description while it is empty. Both
-- are edited one under the other in the product form. Until this has run,
-- products keep working in Portuguese only, but the product form cannot save
-- an English description (it says so), and scripts/migrate-dev-to-prod.ts
-- stops before copying.
--
-- Safe to run more than once. Already folded into supabase/schema.sql.

alter table products add column if not exists description_en text;

notify pgrst, 'reload schema';
