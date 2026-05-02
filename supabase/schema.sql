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
  price_modifier numeric(10,2) not null default 0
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
create policy "Public read variants" on product_variants for select using (true);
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

-- Seed some example tags
insert into tags (name, slug) values
  ('Bags', 'bags'),
  ('Tote', 'tote'),
  ('Upcycled', 'upcycled'),
  ('Limited', 'limited'),
  ('Colourful', 'colourful')
on conflict (slug) do nothing;
