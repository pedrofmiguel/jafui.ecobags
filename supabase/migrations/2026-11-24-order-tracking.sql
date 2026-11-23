-- The tracking number of a posted order (client request, 24 Nov 2026).
--
-- She types it when she marks the order as sent; it is kept on the order
-- and goes in the "Encomenda enviada" email. Until this has run, an order
-- can still be marked as sent without one.
--
-- Safe to run more than once. Already folded into supabase/schema.sql.

alter table orders add column if not exists tracking_number text;
