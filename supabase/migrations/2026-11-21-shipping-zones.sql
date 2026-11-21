-- Shipping prices by destination, and the state or province an address
-- abroad may need.
--
-- A zone is a group of destinations that share one price list
-- (lib/shipping-zones.ts says which countries and postcodes are in each).
-- The brackets that exist stay as they were, now as mainland Portugal's.
-- The other zones are seeded from BOU express's table in force from
-- 1 Feb 2025, sending from Porto to a home address: BOU's price + 23% IVA,
-- no fuel surcharge, on the same basis as mainland Portugal's. Only a zone
-- with no brackets yet gets them, so running this again changes nothing.
--
-- Until this has run, the shop keeps working: every bracket counts as
-- mainland Portugal's, other destinations show "a orçamentar", and an
-- order's state goes on the end of its city.
--
-- RUN ON: dev first, to see it. Before going live, prod runs
-- supabase/schema.sql, which has all of this too.

alter table shipping_rates add column if not exists zone text not null default 'PT_CONT';

-- A weight's bracket is now unique within its zone, not across all of them.
alter table shipping_rates drop constraint if exists shipping_rates_max_weight_g_key;
create unique index if not exists shipping_rates_zone_weight_key on shipping_rates (zone, max_weight_g);

insert into shipping_rates (zone, max_weight_g, price, sort_order)
select v.zone, v.max_weight_g, v.price, v.sort_order
from (values
  -- Madeira e Açores: Em 2 Dias, domicílio (by sea)
  ('PT_ILHAS', 1000, 6.52, 1),
  ('PT_ILHAS', 5000, 8.07, 2),
  ('PT_ILHAS', 10000, 10.74, 3),
  ('PT_ILHAS', 15000, 14.02, 4),
  ('PT_ILHAS', 20000, 17.30, 5),
  -- Espanha: Em 2 Dias
  ('ES', 1000, 5.01, 1),
  ('ES', 5000, 5.78, 2),
  ('ES', 10000, 7.44, 3),
  ('ES', 15000, 11.11, 4),
  ('ES', 20000, 14.20, 5),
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
  ('EUROPA_Z2', 1000, 13.45, 1),
  ('EUROPA_Z2', 2000, 14.43, 2),
  ('EUROPA_Z2', 3000, 16.39, 3),
  ('EUROPA_Z2', 4000, 18.35, 4),
  ('EUROPA_Z2', 5000, 20.32, 5),
  ('EUROPA_Z2', 10000, 26.20, 6),
  ('EUROPA_Z2', 15000, 36.00, 7),
  ('EUROPA_Z2', 20000, 45.94, 8),
  -- Europa, zona 3
  ('EUROPA_Z3', 1000, 14.33, 1),
  ('EUROPA_Z3', 2000, 15.84, 2),
  ('EUROPA_Z3', 3000, 18.85, 3),
  ('EUROPA_Z3', 4000, 21.88, 4),
  ('EUROPA_Z3', 5000, 24.89, 5),
  ('EUROPA_Z3', 10000, 33.94, 6),
  ('EUROPA_Z3', 15000, 49.03, 7),
  ('EUROPA_Z3', 20000, 64.11, 8),
  -- Noruega: Europa zona 3 + Taxa de Alfândega (19,762)
  ('NORUEGA', 1000, 38.64, 1),
  ('NORUEGA', 2000, 40.15, 2),
  ('NORUEGA', 3000, 43.16, 3),
  ('NORUEGA', 4000, 46.19, 4),
  ('NORUEGA', 5000, 49.20, 5),
  ('NORUEGA', 10000, 58.25, 6),
  ('NORUEGA', 15000, 73.33, 7),
  ('NORUEGA', 20000, 88.42, 8),
  -- Internacional Premium, zonas 2 a 4
  ('PREMIUM_Z2_3_4', 500, 22.13, 1),
  ('PREMIUM_Z2_3_4', 1000, 22.42, 2),
  ('PREMIUM_Z2_3_4', 2000, 26.24, 3),
  ('PREMIUM_Z2_3_4', 3000, 30.90, 4),
  ('PREMIUM_Z2_3_4', 4000, 34.33, 5),
  ('PREMIUM_Z2_3_4', 5000, 38.46, 6),
  ('PREMIUM_Z2_3_4', 10000, 55.81, 7),
  ('PREMIUM_Z2_3_4', 15000, 76.84, 8),
  ('PREMIUM_Z2_3_4', 20000, 97.87, 9),
  -- Internacional Premium, zonas 5 e 6
  ('PREMIUM_Z5_6', 500, 22.77, 1),
  ('PREMIUM_Z5_6', 1000, 23.06, 2),
  ('PREMIUM_Z5_6', 2000, 28.98, 3),
  ('PREMIUM_Z5_6', 3000, 35.07, 4),
  ('PREMIUM_Z5_6', 4000, 40.83, 5),
  ('PREMIUM_Z5_6', 5000, 46.31, 6),
  ('PREMIUM_Z5_6', 10000, 79.25, 7),
  ('PREMIUM_Z5_6', 15000, 113.19, 8),
  ('PREMIUM_Z5_6', 20000, 145.55, 9),
  -- Internacional Premium, zonas 7, 8, 10 a 12, 14 e 15
  ('PREMIUM_Z7_15', 500, 35.40, 1),
  ('PREMIUM_Z7_15', 1000, 35.85, 2),
  ('PREMIUM_Z7_15', 2000, 44.90, 3),
  ('PREMIUM_Z7_15', 3000, 55.62, 4),
  ('PREMIUM_Z7_15', 4000, 66.74, 5),
  ('PREMIUM_Z7_15', 5000, 77.29, 6),
  ('PREMIUM_Z7_15', 10000, 135.04, 7),
  ('PREMIUM_Z7_15', 15000, 186.63, 8),
  ('PREMIUM_Z7_15', 20000, 235.82, 9),
  -- Internacional Premium, zona 9 (Estados Unidos, Canadá)
  ('PREMIUM_Z9', 500, 32.23, 1),
  ('PREMIUM_Z9', 1000, 32.65, 2),
  ('PREMIUM_Z9', 2000, 35.92, 3),
  ('PREMIUM_Z9', 3000, 41.84, 4),
  ('PREMIUM_Z9', 4000, 47.42, 5),
  ('PREMIUM_Z9', 5000, 52.73, 6),
  ('PREMIUM_Z9', 10000, 85.52, 7),
  ('PREMIUM_Z9', 15000, 119.31, 8),
  ('PREMIUM_Z9', 20000, 151.53, 9),
  -- Internacional Premium, zona 13
  ('PREMIUM_Z13', 500, 51.14, 1),
  ('PREMIUM_Z13', 1000, 51.79, 2),
  ('PREMIUM_Z13', 2000, 77.56, 3),
  ('PREMIUM_Z13', 3000, 96.40, 4),
  ('PREMIUM_Z13', 4000, 107.52, 5),
  ('PREMIUM_Z13', 5000, 118.09, 6),
  ('PREMIUM_Z13', 10000, 198.00, 7),
  ('PREMIUM_Z13', 15000, 288.81, 8),
  ('PREMIUM_Z13', 20000, 375.41, 9)
) as v(zone, max_weight_g, price, sort_order)
where not exists (select 1 from shipping_rates r where r.zone = v.zone);

-- State, province, county...: asked where the country's addresses have one
-- (the US, Brazil, Canada...). Null otherwise.
alter table orders add column if not exists region text;
