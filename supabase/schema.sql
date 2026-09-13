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
--   Authentication → Users → Add user (the admin login)
--
-- The product-images bucket and its policies ARE handled below.
-- ============================================================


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

-- Only a signed-in admin may add, replace or remove them.
drop policy if exists "Admin upload product images" on storage.objects;
create policy "Admin upload product images" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images');

drop policy if exists "Admin update product images" on storage.objects;
create policy "Admin update product images" on storage.objects
  for update to authenticated using (bucket_id = 'product-images');

drop policy if exists "Admin delete product images" on storage.objects;
create policy "Admin delete product images" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images');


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

-- Product types. weight_g drives the shipping estimate.
create table if not exists product_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  weight_g int not null check (weight_g > 0),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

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

-- Nullable on purpose: a product without a type falls back to a
-- default weight rather than blocking the order.
alter table products
  add column if not exists category_id uuid references product_categories(id) on delete set null;

-- Hierarchy. A "categoria" is just a product that has children, so the whole
-- existing product flow (form, gallery, tags, slug, page) is reused as-is.
-- Nesting is capped at one level: categoria -> produto -> variante.
alter table products
  add column if not exists parent_id uuid references products(id) on delete cascade;

create index if not exists products_parent_id_idx on products(parent_id);

-- A categoria may also be sold in its own right. Unchecked, it is a pure
-- container and its page only lists the products underneath it.
alter table products
  add column if not exists sells_directly boolean not null default true;

-- The front page shows only what is ticked here; the full catalogue lives
-- on /products.
alter table products
  add column if not exists is_featured boolean not null default false;

create index if not exists products_is_featured_idx
  on products(is_featured) where is_featured;

-- Marks a product as a categoria. Explicit rather than inferred from the
-- child count, so an empty categoria is still a categoria.
alter table products
  add column if not exists is_category boolean not null default false;

update products
   set is_category = true
 where is_category = false
   and id in (select parent_id from products where parent_id is not null);

create index if not exists products_is_category_idx
  on products(is_category) where is_category;

create or replace function enforce_product_depth() returns trigger as $
begin
  if new.parent_id is null then
    return new;
  end if;
  if new.parent_id = new.id then
    raise exception 'Um produto nao pode ser pai de si proprio';
  end if;
  if exists (select 1 from products p where p.id = new.parent_id and p.parent_id is not null) then
    raise exception 'So e suportado um nivel: categoria -> produto';
  end if;
  if exists (select 1 from products c where c.parent_id = new.id) then
    raise exception 'Um produto com sub-produtos nao pode ser colocado dentro de outro';
  end if;
  return new;
end;
$ language plpgsql;

drop trigger if exists products_depth_guard on products;
create trigger products_depth_guard
  before insert or update of parent_id on products
  for each row execute function enforce_product_depth();

create table if not exists product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  type text not null default 'color',
  label text,
  value text not null,
  stock int not null default 0,
  price_modifier numeric(10,2) not null default 0,
  is_active boolean not null default true
);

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


-- ============================================================
-- Shipping
-- ============================================================

-- Weight brackets. The cheapest bracket covering the order wins.
create table if not exists shipping_rates (
  id uuid primary key default gen_random_uuid(),
  max_weight_g int not null unique check (max_weight_g > 0),
  price numeric(10,2) not null check (price >= 0),
  sort_order int not null default 0
);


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

alter table orders add constraint orders_status_check
  check (status in ('pending_approval', 'approved', 'declined', 'paid', 'sent'));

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
  add column if not exists email_pending_subject text default 'Recebemos o teu pedido — Jafui Ecobags',
  add column if not exists email_pending_body text default 'Obrigada pela tua encomenda! Vamos analisá-la e entraremos em contacto contigo em breve com os próximos passos.',
  add column if not exists email_approved_subject text default 'O teu pedido foi aprovado — Jafui Ecobags',
  add column if not exists email_approved_body text default 'Boa notícia! O teu pedido foi aprovado. Usa o botão abaixo para concluir o pagamento.',
  add column if not exists email_declined_subject text default 'Atualização sobre o teu pedido — Jafui Ecobags',
  add column if not exists email_declined_body text default 'Lamentamos, mas não nos foi possível satisfazer o teu pedido neste momento devido à disponibilidade de stock.',
  add column if not exists email_sent_subject text default 'A tua encomenda seguiu viagem — Jafui Ecobags',
  add column if not exists email_sent_body text default 'A tua encomenda já saiu do atelier! Vais recebê-la em breve.',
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
alter table coupons             enable row level security;
alter table orders              enable row level security;
alter table order_items         enable row level security;
alter table site_settings       enable row level security;

-- ── Public read ─────────────────────────────────────────────
drop policy if exists "Public read tags" on tags;
create policy "Public read tags" on tags for select using (true);

drop policy if exists "Public read products" on products;
create policy "Public read products" on products for select using (is_active = true);

-- Declining an order deactivates that variant, which removes it from the shop.
drop policy if exists "Public read variants" on product_variants;
create policy "Public read variants" on product_variants for select using (is_active = true);

drop policy if exists "Public read product_tags" on product_tags;
create policy "Public read product_tags" on product_tags for select using (true);

drop policy if exists "Public read store_locations" on store_locations;
create policy "Public read store_locations" on store_locations for select using (true);

drop policy if exists "Public read categories" on product_categories;
create policy "Public read categories" on product_categories for select using (true);

drop policy if exists "Public read shipping_rates" on shipping_rates;
create policy "Public read shipping_rates" on shipping_rates for select using (true);

drop policy if exists "Public read site_settings" on site_settings;
create policy "Public read site_settings" on site_settings for select using (true);

-- ── Public insert (checkout) ────────────────────────────────
drop policy if exists "Public insert orders" on orders;
create policy "Public insert orders" on orders for insert with check (true);

drop policy if exists "Public insert order_items" on order_items;
create policy "Public insert order_items" on order_items for insert with check (true);

-- ── Authenticated admin ─────────────────────────────────────
drop policy if exists "Admin write tags" on tags;
create policy "Admin write tags" on tags for all using (auth.role() = 'authenticated');

drop policy if exists "Admin write products" on products;
create policy "Admin write products" on products for all using (auth.role() = 'authenticated');

drop policy if exists "Admin write variants" on product_variants;
create policy "Admin write variants" on product_variants for all using (auth.role() = 'authenticated');

drop policy if exists "Admin write product_tags" on product_tags;
create policy "Admin write product_tags" on product_tags for all using (auth.role() = 'authenticated');

drop policy if exists "Admin write store_locations" on store_locations;
create policy "Admin write store_locations" on store_locations for all using (auth.role() = 'authenticated');

drop policy if exists "Admin write categories" on product_categories;
create policy "Admin write categories" on product_categories for all using (auth.role() = 'authenticated');

drop policy if exists "Admin write shipping_rates" on shipping_rates;
create policy "Admin write shipping_rates" on shipping_rates for all using (auth.role() = 'authenticated');

drop policy if exists "Admin write site_settings" on site_settings;
create policy "Admin write site_settings" on site_settings for all using (auth.role() = 'authenticated');

drop policy if exists "Admin manage coupons" on coupons;
create policy "Admin manage coupons" on coupons for all using (auth.role() = 'authenticated');

drop policy if exists "Admin full access orders" on orders;
create policy "Admin full access orders" on orders for all using (auth.role() = 'authenticated');

drop policy if exists "Admin full access order_items" on order_items;
create policy "Admin full access order_items" on order_items for all using (auth.role() = 'authenticated');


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
  ('Mochila',                 400, 15),
  -- A container rather than an object. Its weight is never used while the
  -- variants carry their own types, which is the point of collections.
  ('Coleção',                   1, 99)
) as v(name, weight_g, sort_order)
where not exists (select 1 from product_categories);

-- CTT "2 dias — entrega ao domicílio" wholesale rates plus 23% IVA.
-- CONFIRM against a real invoice: the CTT fuel surcharge is NOT included.
insert into shipping_rates (max_weight_g, price, sort_order)
select * from (values
  (1000,  3.54, 1),
  (5000,  3.74, 2),
  (10000, 4.63, 3),
  (15000, 5.71, 4),
  (20000, 6.11, 5)
) as v(max_weight_g, price, sort_order)
where not exists (select 1 from shipping_rates);

insert into tags (name, slug) values
  ('Tote',     'tote'),
  ('Upcycled', 'upcycled'),
  ('Limitado', 'limitado')
on conflict (slug) do nothing;
