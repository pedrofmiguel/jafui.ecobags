-- Each tag's English name (client request, 24 Nov 2026).
--
-- `name` stays the Portuguese one. The English site shows `name_en`, or the
-- Portuguese name while it is empty. Both are edited side by side in
-- Admin → Tags. Until this has run, tags keep working in Portuguese only.
--
-- Safe to run more than once. Already folded into supabase/schema.sql.

alter table tags add column if not exists name_en text;
