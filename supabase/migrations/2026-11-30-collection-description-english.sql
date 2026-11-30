-- Each coleção's English description (client request, 30 Nov 2026), as
-- products got on 29 Nov.
--
-- `description` stays the Portuguese one. The English site shows
-- `description_en`, or the Portuguese description while it is empty: on the
-- Loja, the front page and the coleção's own page. Until this has run,
-- coleções keep working in Portuguese only, but the coleção form cannot save
-- an English description (it says so), and scripts/migrate-dev-to-prod.ts
-- stops before copying.
--
-- Safe to run more than once. Already folded into supabase/schema.sql.

alter table collections add column if not exists description_en text;

notify pgrst, 'reload schema';
