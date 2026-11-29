-- The language a customer shopped in (client request, 29 Nov 2026).
--
-- Set when the order is placed, from the site's language at the time. Every
-- email about the order goes out in it: Portuguese or English. Orders from
-- before this are Portuguese. Until this has run, orders keep coming in and
-- their emails go out in Portuguese.
--
-- Safe to run more than once. Already folded into supabase/schema.sql.

alter table orders add column if not exists locale text not null default 'pt';
alter table orders drop constraint if exists orders_locale_check;
alter table orders add constraint orders_locale_check check (locale in ('pt', 'en'));

notify pgrst, 'reload schema';
