-- ============================================================
-- jafui.ecobags — Supabase Schema
-- Run this in the Supabase SQL editor
-- ============================================================

-- Tags
create table if not exists tags (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique
);

-- Products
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

-- Product variants (color, size, surprise)
create table if not exists product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  type text not null check (type in ('color', 'size', 'surprise')),
  label text not null,
  value text not null,
  stock int not null default 0,
  price_modifier numeric(10,2) not null default 0,
  is_active boolean not null default true
);

-- Product ↔ Tag join
create table if not exists product_tags (
  product_id uuid not null references products(id) on delete cascade,
  tag_id uuid not null references tags(id) on delete cascade,
  primary key (product_id, tag_id)
);

-- Store locations (pins on the map)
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
-- Row Level Security
-- ============================================================

alter table tags enable row level security;
alter table products enable row level security;
alter table product_variants enable row level security;
alter table product_tags enable row level security;
alter table store_locations enable row level security;

-- Public read for all tables
create policy "Public read tags" on tags for select using (true);
create policy "Public read products" on products for select using (is_active = true);
create policy "Public read variants" on product_variants for select using (is_active = true);
create policy "Public read product_tags" on product_tags for select using (true);
create policy "Public read store_locations" on store_locations for select using (true);

-- Authenticated admin write
create policy "Admin write tags" on tags for all using (auth.role() = 'authenticated');
create policy "Admin write products" on products for all using (auth.role() = 'authenticated');
create policy "Admin write variants" on product_variants for all using (auth.role() = 'authenticated');
create policy "Admin write product_tags" on product_tags for all using (auth.role() = 'authenticated');
create policy "Admin write store_locations" on store_locations for all using (auth.role() = 'authenticated');

-- ============================================================
-- Storage: product-images bucket
-- Create manually in Supabase dashboard → Storage → New bucket
-- Name: product-images, Public: true
-- ============================================================

-- ============================================================
-- Orders
-- ============================================================

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'pending_approval'
    check (status in ('pending_approval', 'approved', 'declined', 'paid')),
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  address text not null,
  city text not null,
  postal_code text not null,
  notes text,
  total numeric(10,2) not null,
  stripe_multibanco_intent_id text,
  stripe_multibanco_entity text,
  stripe_multibanco_reference text,
  stripe_multibanco_expires_at timestamptz,
  stripe_card_session_id text,
  stripe_card_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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

alter table orders enable row level security;
alter table order_items enable row level security;
create policy "Public insert orders" on orders for insert with check (true);
create policy "Public insert order_items" on order_items for insert with check (true);
create policy "Admin full access orders" on orders for all using (auth.role() = 'authenticated');
create policy "Admin full access order_items" on order_items for all using (auth.role() = 'authenticated');

-- Email templates on site_settings
alter table site_settings
  add column if not exists email_pending_subject text default 'Recebemos o teu pedido — Jafui Ecobags',
  add column if not exists email_pending_body text default 'Obrigada pela tua encomenda! Vamos analisá-la e entraremos em contacto contigo em breve com os próximos passos.',
  add column if not exists email_approved_subject text default 'O teu pedido foi aprovado — Jafui Ecobags',
  add column if not exists email_approved_body text default 'Boa notícia! O teu pedido foi aprovado. Usa o botão abaixo para concluir o pagamento.',
  add column if not exists email_declined_subject text default 'Atualização sobre o teu pedido — Jafui Ecobags',
  add column if not exists email_declined_body text default 'Lamentamos, mas não nos foi possível satisfazer o teu pedido neste momento devido à disponibilidade de stock.';

-- Como Funciona editable content
alter table site_settings
  add column if not exists hiw_intro text default 'No Atelier Já Fui, cada peça é única e irrepetível. Como trabalhamos com materiais de upcycling e stocks muito limitados, o nosso processo de venda é personalizado.',
  add column if not exists hiw_step1_title text default 'Escolhe a tua peça',
  add column if not exists hiw_step1_body text default 'Adiciona os teus artigos favoritos ao carrinho e finaliza o pedido.',
  add column if not exists hiw_step2_title text default 'Estado Pendente',
  add column if not exists hiw_step2_body text default 'Neste momento, a tua encomenda ficará "Pendente". Não será feito qualquer pagamento imediato.',
  add column if not exists hiw_step3_title text default 'Validação Manual',
  add column if not exists hiw_step3_body text default 'Nós recebemos o teu pedido e verificamos fisicamente se a peça ainda está disponível no atelier, uma vez que também vendemos em mercados, eventos e outros pontos de venda.',
  add column if not exists hiw_step4_title text default 'Confirmação',
  add column if not exists hiw_step4_body text default 'Assim que validarmos o stock, enviamos-te um e-mail com os detalhes para pagamento e finalização do envio. Terás 48 horas para este processo.',
  add column if not exists hiw_closing text default 'Desta forma, garantimos que cada peça chega às mãos certas sem margem para erro!';

-- ============================================================
-- Seed some example tags
insert into tags (name, slug) values
  ('Bags', 'bags'),
  ('Tote', 'tote'),
  ('Upcycled', 'upcycled'),
  ('Limited', 'limited'),
  ('Colourful', 'colourful')
on conflict (slug) do nothing;
