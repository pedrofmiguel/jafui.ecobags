-- The new order flow (client request, 19 Nov 2026):
--
--   pending_approval → approved | declined
--   approved → paid           SumUp confirms, or she marks it paid by hand
--   paid → processing         she starts preparing it; the customer is emailed
--   processing → sent         she posts it or hands it over; the customer is emailed
--   sent → returned           it came back; the customer is emailed, and she
--                             chooses whether the pieces go back on sale
--
-- Until this has run, "Em processamento" and "Devolvida" cannot be set, and
-- the two new emails use their built-in text.
--
-- Safe to run more than once. Already folded into supabase/schema.sql.

do $$
declare c text;
begin
  select conname into c from pg_constraint
  where conrelid = 'orders'::regclass and contype = 'c'
    and pg_get_constraintdef(oid) like '%status%';
  if c is not null then execute format('alter table orders drop constraint %I', c); end if;
end $$;

alter table orders add constraint orders_status_check
  check (status in ('pending_approval', 'approved', 'declined', 'paid', 'processing', 'sent', 'returned'));

-- When each step happened, for the order page.
alter table orders
  add column if not exists paid_at timestamptz,
  -- True when she marked it paid by hand (MB Way, cash...) rather than SumUp.
  add column if not exists paid_manually boolean not null default false,
  add column if not exists processing_at timestamptz,
  add column if not exists returned_at timestamptz;

alter table site_settings
  add column if not exists email_processing_subject text default 'Pagamento recebido — Já Fui Ecobags',
  add column if not exists email_processing_body text default 'Recebemos o teu pagamento. A tua encomenda está agora a ser preparada no atelier e avisamos-te assim que seguir.',
  add column if not exists email_returned_subject text default 'Recebemos a tua devolução — Já Fui Ecobags',
  add column if not exists email_returned_body text default 'A tua encomenda foi devolvida e já chegou ao atelier. Vamos tratar do reembolso e entramos em contacto contigo se precisarmos de mais alguma informação.';
