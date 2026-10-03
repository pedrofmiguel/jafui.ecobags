-- Google Maps by name instead of by coordinate.
--
-- store_locations required lat and lng, which meant the only way to add a
-- market was to go and find its coordinates first. That is a research task,
-- not a data-entry one, and it stood between her and publishing a stall she
-- is standing at this weekend.
--
-- What replaces it is the name she would type into Google Maps herself. The
-- site turns that into a maps search link, so a visitor who taps the row
-- lands on the place rather than on a pin we positioned by hand.

alter table store_locations
  add column if not exists maps_query text;

-- Existing rows get a sensible query so nothing goes linkless the moment
-- this lands. Name plus address is what someone would search anyway.
update store_locations
set maps_query = trim(both ' ' from coalesce(name, '') || ', ' || coalesce(address, ''))
where maps_query is null;

-- Coordinates become optional rather than being dropped. They are still the
-- precise answer where a row has them, and throwing away real data to
-- simplify a form is not a trade worth making.
alter table store_locations alter column lat drop not null;
alter table store_locations alter column lng drop not null;
