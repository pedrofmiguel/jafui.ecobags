-- The market a hand-delivery order is collected at (client request, 9 Dec 2026).
--
-- Chosen in the checkout from the markets listed in Localizações: kept as the
-- market was then (its name, day, hours, place and link), so editing or
-- removing it from the list later leaves the order as it was. {"id":
-- "combinar"} when none of the dates suited the customer and she arranges one
-- by email. Null on posted orders, on orders from before this, and when no
-- market was listed. Until this has run, orders keep coming in and the choice
-- is written into the order's notes instead.
--
-- Safe to run more than once. Already folded into supabase/schema.sql.

alter table orders add column if not exists pickup_market jsonb;

notify pgrst, 'reload schema';
