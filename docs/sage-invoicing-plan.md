# Sage invoicing (faturas): plan

**Status, 2026-10-07:** waiting for the client to say which Sage product they use.
Phase 1 does not depend on that answer and can start at any time.

## Goal

When an order is paid, the shop issues a certified invoice in the client's Sage
account, records the payment, and emails the PDF to the customer. When a paid
order is refunded, it issues a credit note (nota de crédito).

Out of scope: syncing products or stock to Sage, and invoices for market or
in-person sales (the client keeps issuing those in Sage directly).

## Phase 0: answers we need first

From the client:

1. Which Sage product: Sage One, Sage 50 Faturação, Sage 50 Loja, or another
   (e.g. Sage Active)? Which plan or version? For Sage 50: which computer is it
   installed on, and is that computer on during the day?
2. Sage One only: the Básica plan allows 5 sales documents a month. Online plus
   market sales will need Standard (unlimited).
3. Should invoices go out automatically when payment arrives, or be reviewed
   first?
4. A separate Sage account we can test with (a trial or second subscription).
   We never test in the real company: every invoice there is a final legal
   document that can only be voided or credited, never deleted.

From whoever does the accounting:

5. VAT: normal 23%, or exempt under art. 53 of the CIVA? Same rate on shipping?
6. Document type: invoice plus receipt, or invoice-receipt (fatura-recibo)?
7. A separate document series for the online shop, or the default series?
8. Articles: one generic article, one per product category, or one per product?
9. Anything specific about credit notes for refunds?

## Design

Two layers, so everything except the last step is built once whatever the
answer to question 1:

- **Core:** decides when a document is needed and what goes on it, keeps its
  state, stores the PDF, emails the customer, and shows it all in the admin.
- **Adapter:** one per invoicing system. Issues the document and returns its
  number, total and PDF.

```ts
// lib/invoicing/types.ts
interface InvoiceProvider {
  issueInvoice(draft: InvoiceDraft): Promise<IssuedDocument> // { externalId, number, total }
  recordPayment?(doc: IssuedDocument, payment: PaymentInfo): Promise<void>
  getPdf(doc: IssuedDocument): Promise<Buffer>
  issueCreditNote(invoice: IssuedDocument, draft: InvoiceDraft): Promise<IssuedDocument>
  /** After a timeout, Sage may have created the document anyway. */
  findByReference?(reference: string): Promise<IssuedDocument | null>
}
```

The admin picks a mode on a new Faturação page:

| Mode | What happens on payment |
|---|---|
| Desligado | Nothing. |
| Simulação | A draft is built and shown on the order. Nothing reaches Sage. |
| Manual | The draft is laid out for the client to type into Sage; they paste back the number and upload the PDF, and the shop emails it. Works with any Sage product. |
| Automático | The adapter issues everything. |

Manual mode is the fallback if an API route turns out to be closed.

## Phase 1: core (no Sage needed), about 4–5 days

### 1.1 Database

New migration `supabase/migrations/<date>-invoicing.sql`, mirrored in
`supabase/schema.sql`, applied to both dev and prod.

- `orders`: add `customer_nif text` and `paid_at timestamptz`.
- New table `invoices`, one row per fiscal document:
  - `order_id` references `orders` **on delete restrict**, so fiscal records
    never disappear with an order.
  - `kind` (`invoice` | `credit_note`), `provider`, `status` (`draft` |
    `issuing` | `issued` | `failed` | `cancelled`).
  - `draft jsonb` (what we asked for), `external_id`, `number` (e.g.
    `FT 2026/12`), `total`, `issued_at`.
  - `payment_recorded_at`, `pdf_path`, `emailed_at`, `attempts`,
    `last_error`, timestamps.
  - `unique (order_id, kind)`: a second invoice for the same order is
    impossible at the database level. Correcting an issued invoice (credit note
    plus a new invoice) stays a manual Sage task in this version.
  - RLS: the signed-in admin can read; writes go through the service role only.
- New table `integration_credentials` (provider, tokens, expiry, non-secret
  config). RLS enabled with **no policies**, so only the service role can read it
  and tokens never reach a browser.
- `site_settings`: `invoicing_mode`, `invoicing_live_since` (orders paid before
  this are never invoiced automatically), VAT rate or exemption, default article
  reference, `email_invoice_subject`, `email_invoice_body`.
- `product_categories`: `invoice_item_ref`, only if the accountant wants
  articles per category.
- Private storage bucket `invoices` for the PDFs.
- `supabase/sync-dev-to-prod.sql`, block 2: add the two invoice email columns.
  Do **not** add the mode or config columns, for the same reason `site_mode` is
  left out: dev points at a test Sage account.

### 1.2 NIF at checkout

- Optional "NIF (para fatura com contribuinte)" field in
  `app/checkout/page.tsx`, with PT and EN strings in `lib/i18n/dictionaries.ts`.
- `lib/nif.ts`: 9 digits plus the mod-11 check digit. Used by the form and again
  in `app/api/orders/route.ts`, which never trusts the client. `999999990`
  (consumidor final) counts as empty.
- When a NIF is given, ask for the address even on pickup orders, which
  currently store `-`.
- Show the NIF on the admin order page and in the admin notification email.
- Nice to have: the admin can edit the NIF while the order is still pending or
  approved, since customers often forget it.

### 1.3 Order to invoice draft

`lib/invoicing/draft.ts`, a pure function:

- Customer: with a NIF, a named customer with address; without, an anonymous
  consumer.
- One line per `order_items` row. Description `"{product_name} — {variant_value}"`,
  cut to 60 characters (Sage One's limit). Quantity, VAT-inclusive unit price,
  VAT rate, article reference.
- Coupon: spread `discount_amount` over the product lines only, since coupons
  never touch shipping (`lib/coupons.ts`). Most lines are quantity 1, because
  each variant is one physical piece, so even a fixed € coupon splits exactly to
  the cent.
- Shipping: `shipping_fee` as its own line ("Portes de envio") at the goods' VAT
  rate.
- Check: lines plus shipping must equal `order.total`, which is what SumUp
  charged. If not, the draft fails with the difference shown. We never issue a
  document that doesn't match the payment.
- `scripts/invoice-dry-run.ts` (run with tsx, like `seed.ts`): build drafts for
  every paid order in dev and list any mismatches.

### 1.4 Reconciler

`lib/invoicing/reconcile.ts` exports `reconcileInvoicing(orderId)`. It looks at
the order and does the next missing step. Every step is safe to repeat.

1. Paid order (`paid_at` ≥ `invoicing_live_since`) with no invoice row: insert
   a draft row. The unique constraint absorbs races.
2. Automatic mode: claim it with
   `update … set status = 'issuing' where id = … and status in ('draft', 'failed')`.
   Only the caller that gets the row back talks to Sage.
3. Issued: record the payment, then save the PDF to storage, then email the
   customer. Each step has its own timestamp, so a failure resumes where it
   stopped.
4. Order declined after a refund: if the invoice was issued, create the credit
   note the same way. If it wasn't, mark it `cancelled` so it can never be issued.
5. On failure: `failed` plus `last_error`, and an email to `ADMIN_NOTIFY_EMAIL`.
6. Stuck in `issuing` (a timeout after Sage may already have created it): never
   retried blindly. The admin's "Verificar no Sage" button runs
   `findByReference` first.

Called from:

- `app/api/webhooks/sumup/route.ts`: the update guarded by
  `.eq('status', 'approved')` also sets `paid_at` and adds `.select('id')`. Only
  when a row actually changed, schedule `after(() => reconcileInvoicing(orderId))`
  (`after` from `next/server`, so SumUp gets its answer straight away). Add
  `export const maxDuration = 60`. The handler runs for both GET and POST and
  can fire more than once, which is why the claim matters.
- `app/api/orders/[id]/decline/route.ts`, after a refund succeeds.
- New `POST /api/orders/[id]/invoice`, the admin's retry button.
- Optional: a daily cron (Vercel cron plus `CRON_SECRET`) that sweeps failed or
  unfinished rows.

`proxy.ts` only guards `/admin` pages, so every new `/api` route checks the
session itself, as the approve and ship routes already do.

### 1.5 PDF and email

- `sendEmail` in `lib/resend.ts` gains an optional `attachments` argument
  (nodemailer supports it).
- New `invoiceEmail` in `lib/email-templates.ts`, with subject and body editable
  in Definições like the other four emails. There's no "payment received" email
  today, so this one doubles as it.
- Admin download through `GET /api/orders/[id]/invoice/pdf`, served from the
  private bucket.

### 1.6 Admin

- Order page, new "Fatura" card: status, number, date, PDF download, resend,
  retry or verify, error text, credit note. In manual mode it shows the draft
  laid out for copying into Sage, plus fields for the number and the PDF.
- Orders list: a small invoice indicator. Dashboard: an alert when invoices
  have failed.
- New sidebar page "Faturação" in `app/admin/AdminSidebar.tsx`: mode, VAT,
  articles, Sage connection (connect, disconnect, test), recent documents and
  failures.

## Phase 2A: Sage One adapter, about 3–4 days including testing

Start with a half-day spike (`scripts/sage-spike.ts`) against the test account,
to settle the unknowns before building on them:

- Can we still register an app? Sage One Developer Self Service issues a
  `client_id`, `client_secret` and `signing_secret`.
- Create an anonymous invoice and one with a NIF. Record a payment: the PT PDF
  documents `/accounts/v1/sales_invoices/:id/payments` while everything else is
  v2, so check which works. Fetch the PDF with `Accept: application/pdf`.
  Create a credit note linked to the invoice.
- Is `item_id` required? Can we choose the series? What precision do discounts
  take, and how does Sage round VAT on VAT-inclusive prices?
- Token lifetime, and whether refresh tokens rotate.

Then:

- `lib/invoicing/providers/sage-one/sign.ts`: per-request HMAC-SHA1 signature
  plus nonce. Verify against Sage's test endpoint
  (`/test/accounts/v2/contacts` with `TestSigningSecret`).
- `…/auth.ts`: OAuth. `/api/integrations/sage-one/connect` (admin only, with a
  `state` cookie) sends the client to Sage; `/callback` stores the tokens in
  `integration_credentials`. Refresh before expiry. If refresh fails, the admin
  shows "Sage desligado — volta a ligar" and the admin gets an email.
- `…/index.ts`: the provider. Tax rates (picked by percentage), contacts (found
  by NIF or created), invoices, payments, PDF, credit notes, and
  `findByReference` (matching `reference` = short order id).
- Env: `SAGE_ONE_CLIENT_ID`, `SAGE_ONE_CLIENT_SECRET`, `SAGE_ONE_SIGNING_SECRET`.
  Register a callback URL per environment. Tokens live in each environment's
  database, so dev connects to the test account and prod to the real one.
- The client clicks "Ligar ao Sage" themselves. We never need their Sage
  password.
- Full run on dev against the test account: anonymous and NIF orders, % and
  fixed coupons, mail and pickup, refund.

## Phase 2B: if it's Sage 50

There's no cloud API. Sage 50's API is a Windows COM library that only runs on
the computer where Sage 50 is installed. Options:

1. **Manual mode only** (already built in Phase 1). No extra work; the client
   issues in Sage with the draft in front of them.
2. **Bridge:** a small Windows service (C#, x86, Sage 50 interop DLLs matching
   their version) on their computer. It polls `GET /api/invoicing/queue` with a
   bearer token, issues the documents, and posts back the number and PDF.
   2–4 weeks; it breaks on Sage updates, and the computer must be on.
3. **Third-party web service** for Sage 50 (e.g. PASTADIGITAL): a licence cost,
   and an adapter much like Sage One's.

Recommendation: start with manual mode and build the bridge only if volume
justifies it.

## Phase 3: roll out, about half a day to a day

1. Prod in Simulação for a week or two. Every paid order gets a draft, and the
   client compares them with what they issue by hand.
2. Go live: switch to Automático and set `invoicing_live_since = now()`, so
   older paid orders are skipped.
3. First week: the client checks each invoice in Sage, and the accountant checks
   the first invoices and that month's SAF-T.

## Estimate

| | Sage One | Sage 50 |
|---|---|---|
| Phase 1, core | 4–5 days | 4–5 days |
| Phase 2, adapter | 3–4 days | none (manual) or 2–4 weeks (bridge) |
| Phase 3, rollout | 0.5–1 day | 0.5–1 day |
| **Total** | **about 8–10 days** | **about a week (manual) or 3–5+ weeks (bridge)** |

## Risks

- **Sage One API registration closed or retired.** Manual mode still works, or
  we switch to an invoicing tool with a current API.
- **Rounding.** Sage computes VAT itself, so it could land a cent away from what
  SumUp charged. The pre-issue check catches our side; the spike tests coupon
  cases; after issuing we compare Sage's total with `order.total` and flag any
  difference.
- **Duplicates.** Covered by the unique constraint, the claim, and never
  retrying an `issuing` row blindly.
- **Expired connection.** Admin banner plus email; the client reconnects.
- **No sandbox.** A separate test account, never the real company.
- **Privacy.** The NIF is personal data. The cookie banner mentions a privacy
  policy the site doesn't have yet; this is a good moment to add one.

## References

- Sage One API v2 (PT): https://developers.sageone.com/docs/pt/v2
- Sage One API, Portuguese PDF (anonymous invoices, payments, PDF, series):
  http://mirror.sage.pt/sage/Sage2016/Sage_One/SageOneAPI_PT.pdf
- Sage One plans: https://www.sage.com/pt-pt/produtos/sage-one/software-de-facturacao-online/
- Sage 50 local API: https://github.com/sage-portugal/50c-API
- Sage 50 integration via third-party web service:
  https://communityhub.sage.com/pt/sage-50cloud-portugal/f/forum-geral/268247/integracao-de-loja-online-propria-asp-net-com-sage-50c-via-webapi/644376
