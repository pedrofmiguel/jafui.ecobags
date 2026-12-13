-- ============================================================
-- jafui.ecobags — database schema
--
-- The live source of truth is Supabase itself; this file is the
-- written record of it, and what you would run to rebuild from zero.
--
-- Safe to run against an existing database: every statement is
-- idempotent, so it only fills in what is missing.
--
-- One thing it cannot do for you, in the dashboard:
--   Authentication → Users → Add user (each backoffice login). Its role
--   (admin or editor) is then given in the backoffice, under Contas.
--
-- The product-images bucket and its policies ARE handled below.
-- ============================================================


-- ============================================================
-- Backoffice accounts (migrations/2026-11-25-staff-roles.sql)
--
--   admin   everything.
--   editor  products, coleções, tags, Localizações, photographs and every
--           text in Textos. Not orders, coupons, shipping or Definições.
-- An account with no row here cannot open the backoffice. Defined first:
-- the policies below are written in terms of it.
-- ============================================================

create table if not exists public.staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'editor')),
  updated_at timestamptz not null default now()
);

alter table public.staff enable row level security;

drop policy if exists "Read own staff row" on public.staff;
create policy "Read own staff row" on public.staff
  for select to authenticated using (user_id = (select auth.uid()));

-- Only while the table is empty: the accounts there are then keep the full
-- access every account used to have, and a re-run never undoes a role.
insert into public.staff (user_id, role)
select id, 'admin' from auth.users
where not exists (select 1 from public.staff);

create or replace function public.staff_role()
returns text language sql stable security definer set search_path = ''
as $$ select role from public.staff where user_id = auth.uid() $$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.staff where user_id = auth.uid()) $$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.staff where user_id = auth.uid() and role = 'admin') $$;


-- ============================================================
-- Storage: product-images bucket
--
-- Marking a bucket "Public" in the dashboard only grants public READ.
-- Uploading still needs an explicit insert policy on storage.objects, or
-- the backoffice fails with "new row violates row-level security policy".
-- ============================================================

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

-- Anyone may read: product photos are shown on the public shop.
drop policy if exists "Public read product images" on storage.objects;
create policy "Public read product images" on storage.objects
  for select using (bucket_id = 'product-images');

-- Only a backoffice account (admin or editor) may add, replace or remove them.
drop policy if exists "Admin upload product images" on storage.objects;
create policy "Admin upload product images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.is_staff()));

drop policy if exists "Admin update product images" on storage.objects;
create policy "Admin update product images" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and (select public.is_staff()));

drop policy if exists "Admin delete product images" on storage.objects;
create policy "Admin delete product images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and (select public.is_staff()));


-- ============================================================
-- Catalogue
-- ============================================================

create table if not exists tags (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique
);

-- Collections are curated groupings ("Verão 25"); product types describe the
-- object ("Totebag"). Existing rows default to product_type.
alter table tags add column if not exists type text not null default 'product_type';
alter table tags drop constraint if exists tags_type_check;
alter table tags add constraint tags_type_check
  check (type in ('collection', 'product_type'));

-- Folded in from migrations/2026-11-24-tag-english.sql: the English name,
-- shown on the English site (the Portuguese one while it is empty).
alter table tags add column if not exists name_en text;

-- Product types. weight_g drives the shipping estimate.
create table if not exists product_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  weight_g int not null check (weight_g > 0),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- The English name, shown on the English site's type filter (the
-- Portuguese one while it is empty; migrations/2026-11-28-category-english.sql).
alter table product_categories add column if not exists name_en text;

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  price numeric(10,2) not null default 0,
  images text[] not null default '{}',
  is_active boolean not null default true,
  is_surprise boolean not null default false,
  created_at timestamptz not null default now()
);

-- The English name; the English site shows the Portuguese `name` while it
-- is empty (migrations/2026-11-28-product-english.sql).
alter table products add column if not exists name_en text;

-- The English description, the same way: the Portuguese one shows while it
-- is empty (migrations/2026-11-29-product-description-english.sql).
alter table products add column if not exists description_en text;

-- Nullable on purpose: a product without a type falls back to a
-- default weight rather than blocking the order.
alter table products
  add column if not exists category_id uuid references product_categories(id) on delete set null;

-- The front page shows only what is ticked here; the full catalogue lives
-- on /products.
alter table products
  add column if not exists is_featured boolean not null default false;

-- Folded in from migrations/2026-11-19-stock-sells-out.sql.
-- Pieces left of a product WITHOUT variants: one, unless the atelier raises
-- it. An order takes it, and at 0 the shop shows the product as sold out.
-- A product with variants ignores this; each variant has its own stock.
alter table products
  add column if not exists stock int not null default 1;

create index if not exists products_is_featured_idx
  on products(is_featured) where is_featured;


-- ============================================================
-- Colecoes
--
-- A curated grouping, "Colecao Lava". Never sold, so it is not a
-- product: no price, no stock, no weight, no variants.
-- ============================================================

create table if not exists collections (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image text,
  is_active boolean not null default true,
  is_featured boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- The English description; the English site shows the Portuguese one while
-- it is empty (migrations/2026-11-30-collection-description-english.sql).
alter table collections add column if not exists description_en text;

-- Distinct from products.category_id, which is the shipping WEIGHT bracket.
alter table products
  add column if not exists collection_id uuid references collections(id) on delete set null;

create index if not exists products_collection_id_idx on products(collection_id);

-- Folded in from migrations/2026-10-02-variant-colour-and-accents.sql.
-- The hero band behind a featured coleção, as a hex colour.
alter table collections
  add column if not exists accent_color text;



create table if not exists product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  type text not null default 'co\lor',
  label text,
  value text not null,
  stock int not null default 1,
  price_modifier numeric(10,2) not null default 0,
  is_active boolean not null default true
);

-- One of a kind: a new variant holds one piece. An order that takes the
-- last one switches the variant off (is_active = false), and raising its
-- stock in the backoffice switches it back on.
alter table product_variants alter column stock set default 1;

alter table product_variants add column if not exists image text;

-- A variant's own product type. Takes precedence over the product's when
-- resolving shipping weight, so one collection can hold a 20g porta-chaves
-- and a 400g mochila and each is costed correctly.
alter table product_variants
  add column if not exists category_id uuid references product_categories(id) on delete set null;
-- "Grupo" is optional in the backoffice, so label must be nullable.
alter table product_variants alter column label drop not null;

-- A variant carries a gallery of its own. "image" is kept as a read-only
-- fallback for one release so older rows keep rendering; new writes go to
-- "images" only.
alter table product_variants add column if not exists images text[] not null default '{}';

update product_variants
   set images = array[image]
 where image is not null and image <> '' and images = '{}';

-- Folded in from migrations/2026-10-02-variant-colour-and-accents.sql.
-- A colour option's swatch; null for a group of sizes or materials.
alter table product_variants
  add column if not exists color text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'product_variants_color_hex') then
    alter table product_variants
      add constraint product_variants_color_hex
      check (color is null or color ~* '^#[0-9a-f]{6}$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'collections_accent_hex') then
    alter table collections
      add constraint collections_accent_hex
      check (accent_color is null or accent_color ~* '^#[0-9a-f]{6}$');
  end if;
end $$;

create table if not exists product_tags (
  product_id uuid not null references products(id) on delete cascade,
  tag_id uuid not null references tags(id) on delete cascade,
  primary key (product_id, tag_id)
);

create table if not exists store_locations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  lat float not null,
  lng float not null,
  website text,
  created_at timestamptz not null default now()
);

-- Folded in from migrations/2026-10-03-store-maps-query.sql: a place is
-- found by what you would type into Google Maps, so coordinates are optional.
alter table store_locations
  add column if not exists maps_query text;

update store_locations
set maps_query = trim(both ' ' from coalesce(name, '') || ', ' || coalesce(address, ''))
where maps_query is null;

alter table store_locations alter column lat drop not null;
alter table store_locations alter column lng drop not null;


-- ============================================================
-- Shipping
-- ============================================================

-- Weight brackets, per shipping zone. The cheapest bracket of the
-- destination's zone covering the order wins.
create table if not exists shipping_rates (
  id uuid primary key default gen_random_uuid(),
  max_weight_g int not null check (max_weight_g > 0),
  price numeric(10,2) not null check (price >= 0),
  sort_order int not null default 0
);

-- Folded in from migrations/2026-11-21-shipping-zones.sql.
-- A zone is a group of destinations sharing one price list; which
-- countries and postcodes are in each is lib/shipping-zones.ts. Brackets
-- from before zones were mainland Portugal's. A weight is unique within
-- its zone.
alter table shipping_rates add column if not exists zone text not null default 'PT_CONT';
alter table shipping_rates drop constraint if exists shipping_rates_max_weight_g_key;
create unique index if not exists shipping_rates_zone_weight_key on shipping_rates (zone, max_weight_g);


-- ============================================================
-- Discounts
-- ============================================================

-- Codes are stored uppercase and validated server-side. There is
-- deliberately NO public read policy: the checkout validates through a
-- service-role route so nobody can enumerate codes from the browser.
create table if not exists coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value numeric(10,2) not null check (discount_value > 0),
  min_order_total numeric(10,2) not null default 0,
  max_uses int,
  used_count int not null default 0,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Atomic, so two simultaneous orders cannot both slip past a usage limit.
create or replace function increment_coupon_use(p_code text)
returns void language sql security definer as $$
  update coupons set used_count = used_count + 1 where code = p_code;
$$;


-- ============================================================
-- Orders
-- ============================================================

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'pending_approval',
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  address text not null,
  city text not null,
  postal_code text not null,
  notes text,
  total numeric(10,2) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table orders
  add column if not exists shipping_method text not null default 'pickup',
  add column if not exists country text,
  -- State, province...: where the country's addresses have one.
  add column if not exists region text,
  add column if not exists shipping_fee numeric(10,2) not null default 0,
  add column if not exists sent_at timestamptz,
  add column if not exists coupon_code text,
  add column if not exists discount_amount numeric(10,2) not null default 0,
  add column if not exists sumup_checkout_id text,
  add column if not exists sumup_checkout_url text,
  add column if not exists sumup_transaction_id text;

-- NOTE: older databases may still carry unused stripe_multibanco_* and
-- stripe_card_* columns from before the move to SumUp. Nothing reads them;
-- they are omitted here rather than dropped, so this file stays non-destructive.

-- Rebuilt rather than created, so re-running picks up newly allowed states.
do $$
declare c text;
begin
  select conname into c from pg_constraint
  where conrelid = 'orders'::regclass and contype = 'c'
    and pg_get_constraintdef(oid) like '%status%';
  if c is not null then execute format('alter table orders drop constraint %I', c); end if;
end $$;

-- pending_approval → approved | declined; approved → paid (SumUp, or by
-- hand); paid → processing; processing → sent; sent → returned.
alter table orders add constraint orders_status_check
  check (status in ('pending_approval', 'approved', 'declined', 'paid', 'processing', 'sent', 'returned'));

-- Folded in from migrations/2026-11-19-order-statuses.sql: when each step
-- happened, and whether the payment was marked by hand (MB Way, cash...).
alter table orders
  add column if not exists paid_at timestamptz,
  add column if not exists paid_manually boolean not null default false,
  add column if not exists processing_at timestamptz,
  add column if not exists returned_at timestamptz;

-- Folded in from migrations/2026-11-24-order-tracking.sql: the tracking
-- number she types when she marks a posted order as sent.
alter table orders add column if not exists tracking_number text;

-- The language the customer shopped in; the order's emails go out in it
-- (migrations/2026-11-29-order-locale.sql).
alter table orders add column if not exists locale text not null default 'pt';
alter table orders drop constraint if exists orders_locale_check;
alter table orders add constraint orders_locale_check check (locale in ('pt', 'en'));

-- The market a hand-delivery order is collected at, as it was when chosen
-- (migrations/2026-12-09-order-pickup-market.sql).
alter table orders add column if not exists pickup_market jsonb;

-- What she changed in a pending order's pieces before approving it
-- (migrations/2026-12-09-order-item-changes.sql).
alter table orders add column if not exists item_changes jsonb not null default '[]'::jsonb;

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  variant_id uuid references product_variants(id) on delete set null,
  product_name text not null,
  variant_label text,
  variant_value text,
  price numeric(10,2) not null,
  quantity int not null default 1,
  image text
);


-- ============================================================
-- Site settings — a single row, id = 1
-- ============================================================

create table if not exists site_settings (
  id int primary key,
  is_paused boolean not null default false,
  pause_title text default 'Voltamos em breve',
  pause_message text default '',
  updated_at timestamptz not null default now()
);

alter table site_settings
  -- active | paused | coming_soon. is_paused is kept in sync for anything
  -- still reading the old flag.
  add column if not exists site_mode text not null default 'active',
  add column if not exists shipping_packaging_weight_g int not null default 50,
  -- Backoffice-editable page copy, shaped { pt: {...}, en: {...} }.
  -- Nullable: absent means "use the built-in text".
  add column if not exists copy jsonb,
  add column if not exists email_pending_subject text default 'Recebemos o teu pedido | Jafui Ecobags',
  add column if not exists email_pending_body text default 'Obrigada pela tua encomenda! Vamos analisá-la e entraremos em contacto contigo em breve com os próximos passos.',
  add column if not exists email_approved_subject text default 'O teu pedido foi aprovado | Jafui Ecobags',
  add column if not exists email_approved_body text default 'Boa notícia! O teu pedido foi aprovado. Usa o botão abaixo para concluir o pagamento.',
  add column if not exists email_declined_subject text default 'Atualização sobre o teu pedido | Jafui Ecobags',
  add column if not exists email_declined_body text default 'Lamentamos, mas não nos foi possível satisfazer o teu pedido neste momento devido à disponibilidade de stock.',
  add column if not exists email_sent_subject text default 'A tua encomenda seguiu viagem | Jafui Ecobags',
  add column if not exists email_sent_body text default 'A tua encomenda já saiu do atelier! Vais recebê-la em breve.',
  add column if not exists email_processing_subject text default 'Pagamento recebido | Já Fui Ecobags',
  add column if not exists email_processing_body text default 'Recebemos o teu pagamento. A tua encomenda está agora a ser preparada no atelier e avisamos-te assim que seguir.',
  add column if not exists email_returned_subject text default 'Recebemos a tua devolução | Já Fui Ecobags',
  add column if not exists email_returned_body text default 'A tua encomenda foi devolvida e já chegou ao atelier. Vamos tratar do reembolso e entramos em contacto contigo se precisarmos de mais alguma informação.',
  -- Superseded by site_settings.copy, still read as a fallback so anything
  -- written before the move to the copy blob is not lost.
  add column if not exists hiw_intro text,
  add column if not exists hiw_step1_title text,
  add column if not exists hiw_step1_body text,
  add column if not exists hiw_step2_title text,
  add column if not exists hiw_step2_body text,
  add column if not exists hiw_step3_title text,
  add column if not exists hiw_step3_body text,
  add column if not exists hiw_step4_title text,
  add column if not exists hiw_step4_body text,
  add column if not exists hiw_closing text;

alter table site_settings drop constraint if exists site_settings_site_mode_check;
alter table site_settings add constraint site_settings_site_mode_check
  check (site_mode in ('active', 'paused', 'coming_soon'));

-- The app always reads row 1.
insert into site_settings (id) values (1) on conflict (id) do nothing;


-- ============================================================
-- Row Level Security
-- ============================================================

alter table tags                enable row level security;
alter table products            enable row level security;
alter table product_variants    enable row level security;
alter table product_tags        enable row level security;
alter table store_locations     enable row level security;
alter table product_categories  enable row level security;
alter table shipping_rates      enable row level security;
alter table collections         enable row level security;
alter table coupons             enable row level security;
alter table orders              enable row level security;
alter table order_items         enable row level security;
alter table site_settings       enable row level security;

-- ── Public read ─────────────────────────────────────────────
drop policy if exists "Public read tags" on tags;
create policy "Public read tags" on tags for select using (true);

drop policy if exists "Public read products" on products;
create policy "Public read products" on products for select using (is_active = true);

-- The variants for sale and the sold-out ones (stock 0): the shop strikes
-- those through, and greys out a product with nothing left. A variant
-- switched off with stock left was taken off prod by the migrate script
-- and stays hidden, as do the variants of a switched-off product.
drop policy if exists "Public read variants" on product_variants;
create policy "Public read variants" on product_variants for select
  using (
    (is_active or stock <= 0)
    and exists (select 1 from products p where p.id = product_id and p.is_active)
  );

drop policy if exists "Public read product_tags" on product_tags;
create policy "Public read product_tags" on product_tags for select using (true);

drop policy if exists "Public read store_locations" on store_locations;
create policy "Public read store_locations" on store_locations for select using (true);

drop policy if exists "Public read categories" on product_categories;
create policy "Public read categories" on product_categories for select using (true);

drop policy if exists "Public read shipping_rates" on shipping_rates;
create policy "Public read shipping_rates" on shipping_rates for select using (true);

drop policy if exists "Public read collections" on collections;
create policy "Public read collections" on collections for select using (is_active = true);

drop policy if exists "Public read site_settings" on site_settings;
create policy "Public read site_settings" on site_settings for select using (true);

-- ── Public insert (checkout) ────────────────────────────────
drop policy if exists "Public insert orders" on orders;
create policy "Public insert orders" on orders for insert with check (true);

drop policy if exists "Public insert order_items" on order_items;
create policy "Public insert order_items" on order_items for insert with check (true);

-- ── Editors and admins: the catalogue ───────────────────────
-- (The "Admin write …" names are what these were called before roles.)
drop policy if exists "Admin write tags" on tags;
drop policy if exists "Staff write tags" on tags;
create policy "Staff write tags" on tags for all using ((select public.is_staff()));

drop policy if exists "Admin write products" on products;
drop policy if exists "Staff write products" on products;
create policy "Staff write products" on products for all using ((select public.is_staff()));

drop policy if exists "Admin write variants" on product_variants;
drop policy if exists "Staff write variants" on product_variants;
create policy "Staff write variants" on product_variants for all using ((select public.is_staff()));

drop policy if exists "Admin write product_tags" on product_tags;
drop policy if exists "Staff write product_tags" on product_tags;
create policy "Staff write product_tags" on product_tags for all using ((select public.is_staff()));

drop policy if exists "Admin write collections" on collections;
drop policy if exists "Staff write collections" on collections;
create policy "Staff write collections" on collections for all using ((select public.is_staff()));

drop policy if exists "Admin write store_locations" on store_locations;
drop policy if exists "Staff write store_locations" on store_locations;
create policy "Staff write store_locations" on store_locations for all using ((select public.is_staff()));

-- ── Admins only ─────────────────────────────────────────────
drop policy if exists "Admin write categories" on product_categories;
create policy "Admin write categories" on product_categories for all using ((select public.is_admin()));

drop policy if exists "Admin write shipping_rates" on shipping_rates;
create policy "Admin write shipping_rates" on shipping_rates for all using ((select public.is_admin()));

drop policy if exists "Admin manage coupons" on coupons;
create policy "Admin manage coupons" on coupons for all using ((select public.is_admin()));

drop policy if exists "Admin full access orders" on orders;
create policy "Admin full access orders" on orders for all using ((select public.is_admin()));

drop policy if exists "Admin full access order_items" on order_items;
create policy "Admin full access order_items" on order_items for all using ((select public.is_admin()));

-- ── Site settings: admins all of it, editors the texts ──────
-- One row holds the texts (Textos) and the settings (site mode, shipping
-- weight...). Editors may update the row; site_settings_texts_only (below)
-- turns away any change of theirs to anything but the texts.
drop policy if exists "Admin write site_settings" on site_settings;
create policy "Admin write site_settings" on site_settings for all using ((select public.is_admin()));

drop policy if exists "Staff update site_settings" on site_settings;
create policy "Staff update site_settings" on site_settings for update using ((select public.is_staff()));

create or replace function public.site_settings_texts_only()
returns trigger language plpgsql set search_path = ''
as $$
declare
  -- What Textos writes: the texts, and the emails' older subject and
  -- message columns, which it empties once their text is in `copy`.
  texts text[] := array[
    'copy', 'updated_at',
    'email_pending_subject', 'email_pending_body',
    'email_approved_subject', 'email_approved_body',
    'email_declined_subject', 'email_declined_body',
    'email_processing_subject', 'email_processing_body',
    'email_sent_subject', 'email_sent_body',
    'email_returned_subject', 'email_returned_body'
  ];
begin
  -- The server (service key) and the SQL editor have no auth.uid().
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if (to_jsonb(new) - texts) is distinct from (to_jsonb(old) - texts) then
    raise exception 'Só uma conta de administrador pode mudar as definições do site.'
      using errcode = '42501';
  end if;
  return new;
end
$$;

drop trigger if exists site_settings_texts_only on site_settings;
create trigger site_settings_texts_only
  before update on site_settings
  for each row execute function public.site_settings_texts_only();

-- ── Who last changed a product or a coleção ─────────────────
alter table products
  add column if not exists edited_by uuid references auth.users(id) on delete set null,
  add column if not exists edited_at timestamptz;

alter table collections
  add column if not exists edited_by uuid references auth.users(id) on delete set null,
  add column if not exists edited_at timestamptz;

-- Stamped on every save from the backoffice; the server's own changes
-- (stock taken by an order, the dev-to-prod copy) have no auth.uid().
create or replace function public.stamp_backoffice_edit()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if auth.uid() is not null then
    new.edited_by := auth.uid();
    new.edited_at := now();
  end if;
  return new;
end
$$;

drop trigger if exists products_stamp_edit on products;
create trigger products_stamp_edit
  before insert or update on products
  for each row execute function public.stamp_backoffice_edit();

drop trigger if exists collections_stamp_edit on collections;
create trigger collections_stamp_edit
  before insert or update on collections
  for each row execute function public.stamp_backoffice_edit();


-- ============================================================
-- Seed data
--
-- Only inserted while the table is still empty, so re-running never
-- overwrites weights or prices tuned in the backoffice.
-- ============================================================

insert into product_categories (name, weight_g, sort_order)
select * from (values
  ('Porta-chaves',             20,  1),
  ('Porta-óculos',             23,  2),
  ('Carteira',                 35,  3),
  ('Estojo',                   60,  4),
  ('Bolsa cintura pequena',    70,  5),
  ('Nécessaire',               90,  6),
  ('Porta-garrafas',          100,  7),
  ('Capa de livro',           125,  8),
  ('Bolsa de cintura grande', 145,  9),
  ('Banana',                  167, 10),
  ('Tambor',                  180, 11),
  ('Totebag',                 260, 12),
  ('Melancia',                265, 13),
  ('Saco praia',              395, 14),
  ('Mochila',                 400, 15)
) as v(name, weight_g, sort_order)
where not exists (select 1 from product_categories);

-- BOU express (CTT Expresso), the price list the client sent on 13 Dec 2026,
-- from mainland Portugal to a home address: BOU's price + 23% IVA, to the cent
-- (npm run shipping:rates sets the same on a live database). The fuel
-- surcharge is NOT included. The Baleares and Canárias/Ceuta/Melilla/
-- Gibraltar are not on that list: BOU's table from 1 Feb 2025, until she
-- confirms them. Only a zone with no brackets yet gets them, so prices
-- tuned in the backoffice are never overwritten.
insert into shipping_rates (zone, max_weight_g, price, sort_order)
select v.zone, v.max_weight_g, v.price, v.sort_order
from (values
  -- Portugal Continental: 2 dias, domicílio
  ('PT_CONT', 1000, 3.54, 1),
  ('PT_CONT', 5000, 3.74, 2),
  ('PT_CONT', 10000, 4.64, 3),
  ('PT_CONT', 15000, 5.71, 4),
  ('PT_CONT', 20000, 6.10, 5),
  ('PT_CONT', 25000, 6.95, 6),
  ('PT_CONT', 30000, 7.37, 7),
  -- Madeira e Açores: 2 dias, domicílio (by sea)
  ('PT_ILHAS', 1000, 6.52, 1),
  ('PT_ILHAS', 5000, 8.07, 2),
  ('PT_ILHAS', 10000, 10.74, 3),
  ('PT_ILHAS', 15000, 14.02, 4),
  ('PT_ILHAS', 20000, 17.31, 5),
  ('PT_ILHAS', 25000, 20.53, 6),
  ('PT_ILHAS', 30000, 23.75, 7),
  -- Espanha: em 2 dias, península
  ('ES', 1000, 5.02, 1),
  ('ES', 5000, 5.78, 2),
  ('ES', 10000, 7.44, 3),
  ('ES', 15000, 11.12, 4),
  ('ES', 20000, 14.19, 5),
  ('ES', 25000, 17.12, 6),
  ('ES', 30000, 19.91, 7),
  -- Ilhas Baleares: 48
  ('ES_BALEARES', 1000, 13.23, 1),
  ('ES_BALEARES', 5000, 25.25, 2),
  ('ES_BALEARES', 10000, 44.03, 3),
  ('ES_BALEARES', 15000, 58.42, 4),
  ('ES_BALEARES', 20000, 75.89, 5),
  -- Canárias, Ceuta, Melilla, Gibraltar: 48 + DUA (25,8489)
  ('ES_FORA_UE', 1000, 45.02, 1),
  ('ES_FORA_UE', 5000, 57.04, 2),
  ('ES_FORA_UE', 10000, 75.82, 3),
  ('ES_FORA_UE', 15000, 90.21, 4),
  ('ES_FORA_UE', 20000, 107.69, 5),
  -- Europa (EMS Economy), zona 2
  ('EUROPA_Z2', 1000, 13.46, 1),
  ('EUROPA_Z2', 2000, 14.43, 2),
  ('EUROPA_Z2', 3000, 16.40, 3),
  ('EUROPA_Z2', 4000, 18.35, 4),
  ('EUROPA_Z2', 5000, 20.32, 5),
  ('EUROPA_Z2', 10000, 26.20, 6),
  ('EUROPA_Z2', 15000, 36.00, 7),
  ('EUROPA_Z2', 20000, 45.94, 8),
  ('EUROPA_Z2', 25000, 55.61, 9),
  ('EUROPA_Z2', 30000, 65.41, 10),
  -- Europa (EMS Economy), zona 3, Norway included
  ('EUROPA_Z3', 1000, 14.33, 1),
  ('EUROPA_Z3', 2000, 15.84, 2),
  ('EUROPA_Z3', 3000, 18.86, 3),
  ('EUROPA_Z3', 4000, 21.88, 4),
  ('EUROPA_Z3', 5000, 24.90, 5),
  ('EUROPA_Z3', 10000, 33.94, 6),
  ('EUROPA_Z3', 15000, 49.03, 7),
  ('EUROPA_Z3', 20000, 64.12, 8),
  ('EUROPA_Z3', 25000, 79.20, 9),
  ('EUROPA_Z3', 30000, 94.29, 10),
  -- Internacional Premium, zonas 2 a 4
  ('PREMIUM_Z2_3_4', 500, 22.13, 1),
  ('PREMIUM_Z2_3_4', 1000, 22.42, 2),
  ('PREMIUM_Z2_3_4', 2000, 26.24, 3),
  ('PREMIUM_Z2_3_4', 3000, 30.90, 4),
  ('PREMIUM_Z2_3_4', 4000, 34.33, 5),
  ('PREMIUM_Z2_3_4', 5000, 38.46, 6),
  ('PREMIUM_Z2_3_4', 10000, 55.82, 7),
  ('PREMIUM_Z2_3_4', 15000, 76.84, 8),
  ('PREMIUM_Z2_3_4', 20000, 97.87, 9),
  ('PREMIUM_Z2_3_4', 25000, 121.73, 10),
  ('PREMIUM_Z2_3_4', 30000, 145.60, 11),
  -- Internacional Premium, zonas 5 e 6
  ('PREMIUM_Z5_6', 500, 22.77, 1),
  ('PREMIUM_Z5_6', 1000, 23.06, 2),
  ('PREMIUM_Z5_6', 2000, 28.98, 3),
  ('PREMIUM_Z5_6', 3000, 35.07, 4),
  ('PREMIUM_Z5_6', 4000, 40.84, 5),
  ('PREMIUM_Z5_6', 5000, 46.31, 6),
  ('PREMIUM_Z5_6', 10000, 79.25, 7),
  ('PREMIUM_Z5_6', 15000, 113.18, 8),
  ('PREMIUM_Z5_6', 20000, 145.55, 9),
  ('PREMIUM_Z5_6', 25000, 177.26, 10),
  ('PREMIUM_Z5_6', 30000, 207.55, 11),
  -- Internacional Premium, zonas 7, 8, 10 a 12, 14 e 15
  ('PREMIUM_Z7_15', 500, 35.40, 1),
  ('PREMIUM_Z7_15', 1000, 35.85, 2),
  ('PREMIUM_Z7_15', 2000, 44.91, 3),
  ('PREMIUM_Z7_15', 3000, 55.62, 4),
  ('PREMIUM_Z7_15', 4000, 66.74, 5),
  ('PREMIUM_Z7_15', 5000, 77.29, 6),
  ('PREMIUM_Z7_15', 10000, 135.04, 7),
  ('PREMIUM_Z7_15', 15000, 186.63, 8),
  ('PREMIUM_Z7_15', 20000, 235.82, 9),
  ('PREMIUM_Z7_15', 25000, 275.85, 10),
  ('PREMIUM_Z7_15', 30000, 314.11, 11),
  -- Internacional Premium, zona 9 (Estados Unidos, Canadá)
  ('PREMIUM_Z9', 500, 32.24, 1),
  ('PREMIUM_Z9', 1000, 32.66, 2),
  ('PREMIUM_Z9', 2000, 35.93, 3),
  ('PREMIUM_Z9', 3000, 41.83, 4),
  ('PREMIUM_Z9', 4000, 47.43, 5),
  ('PREMIUM_Z9', 5000, 52.73, 6),
  ('PREMIUM_Z9', 10000, 85.52, 7),
  ('PREMIUM_Z9', 15000, 119.31, 8),
  ('PREMIUM_Z9', 20000, 151.52, 9),
  ('PREMIUM_Z9', 25000, 183.10, 10),
  ('PREMIUM_Z9', 30000, 213.26, 11),
  -- Internacional Premium, zona 13
  ('PREMIUM_Z13', 500, 51.14, 1),
  ('PREMIUM_Z13', 1000, 51.80, 2),
  ('PREMIUM_Z13', 2000, 77.56, 3),
  ('PREMIUM_Z13', 3000, 96.40, 4),
  ('PREMIUM_Z13', 4000, 107.53, 5),
  ('PREMIUM_Z13', 5000, 118.09, 6),
  ('PREMIUM_Z13', 10000, 197.99, 7),
  ('PREMIUM_Z13', 15000, 288.82, 8),
  ('PREMIUM_Z13', 20000, 375.41, 9),
  ('PREMIUM_Z13', 25000, 419.18, 10),
  ('PREMIUM_Z13', 30000, 461.02, 11)
) as v(zone, max_weight_g, price, sort_order)
where not exists (select 1 from shipping_rates r where r.zone = v.zone);

insert into tags (name, slug) values
  ('Tote',     'tote'),
  ('Upcycled', 'upcycled'),
  ('Limitado', 'limitado')
on conflict (slug) do nothing;
