-- Changing a pending order's pieces before approving it (client request,
-- 9 Dec 2026).
--
-- When a piece turns out to be gone, she talks to the customer, then takes it
-- off the order or swaps it for another in the backoffice, and approves the
-- rest. The order's lines (order_items) stay what is being bought; this keeps
-- what changed, for the approval email and the backoffice: a list of
-- {"kind": "removed" | "replaced", "item": {...}, "by": {...}, "restocked",
-- "at"}. Until this has run, the backoffice says so instead of changing
-- anything.
--
-- Safe to run more than once. Already folded into supabase/schema.sql.

alter table orders add column if not exists item_changes jsonb not null default '[]'::jsonb;

notify pgrst, 'reload schema';
