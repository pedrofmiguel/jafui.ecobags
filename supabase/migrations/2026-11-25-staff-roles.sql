-- Backoffice accounts and what each may do (client request, 25 Nov 2026).
--
--   admin   everything (the client and Pedro).
--   editor  products, coleções, tags, Localizações, photographs and every
--           text in Textos. Not orders, coupons, shipping or Definições.
--
-- Accounts are created in Supabase (Authentication → Users); an admin gives
-- each one its role in the backoffice, under Contas. An account with no
-- role cannot open the backoffice at all.
--
-- The first time this runs, every account that already exists becomes an
-- admin: that is what every account was until now, so nobody is locked
-- out. Check Contas afterwards and change any that should not be.
--
-- Also: products and coleções remember who last changed them in the
-- backoffice, and when (edited_by, edited_at).
--
-- Safe to run more than once. Already folded into supabase/schema.sql.

-- ── Roles ───────────────────────────────────────────────────
create table if not exists public.staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'editor')),
  updated_at timestamptz not null default now()
);

alter table public.staff enable row level security;

-- Each account may read its own role. Roles are written by the server only
-- (Contas, with the service key), never from the browser.
drop policy if exists "Read own staff row" on public.staff;
create policy "Read own staff row" on public.staff
  for select to authenticated using (user_id = (select auth.uid()));

-- Only while the table is empty: the accounts there are now keep the full
-- access they had, and a re-run never undoes a role set in Contas.
insert into public.staff (user_id, role)
select id, 'admin' from auth.users
where not exists (select 1 from public.staff);

-- The signed-in account's role, or null. security definer: it reads staff
-- past its row-level security, for the policies below.
create or replace function public.staff_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.staff where user_id = auth.uid()
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.staff where user_id = auth.uid())
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.staff where user_id = auth.uid() and role = 'admin')
$$;

-- ── Photographs ─────────────────────────────────────────────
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

-- ── Editors and admins: the catalogue ───────────────────────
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
-- One row holds both the texts (Textos) and the settings (site mode,
-- shipping weight...). Editors may update the row, and the trigger below
-- turns away any change of theirs to anything but the texts.
drop policy if exists "Admin write site_settings" on site_settings;
create policy "Admin write site_settings" on site_settings for all using ((select public.is_admin()));

drop policy if exists "Staff update site_settings" on site_settings;
create policy "Staff update site_settings" on site_settings for update using ((select public.is_staff()));

create or replace function public.site_settings_texts_only()
returns trigger
language plpgsql
set search_path = ''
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

-- Stamped on every save from the backoffice. The server's own changes (stock
-- taken by an order, the dev-to-prod copy) have no auth.uid() and leave it.
create or replace function public.stamp_backoffice_edit()
returns trigger
language plpgsql
set search_path = ''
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

-- The API learns the new functions now rather than after a cache refresh.
notify pgrst, 'reload schema';
