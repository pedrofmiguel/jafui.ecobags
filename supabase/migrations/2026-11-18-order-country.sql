-- The country an order ships to. The checkout asks for it with Envio por
-- Correio (client request of 16 Nov 2026), and pricing shipping abroad by
-- zone will need it. Null for pickup and for orders placed before this.
--
-- Until this has run, /api/orders appends the country to the address
-- instead, so orders keep working either way.
alter table orders add column if not exists country text;
