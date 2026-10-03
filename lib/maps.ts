/**
 * A Google Maps search link for a place.
 *
 * Built from whatever she typed rather than from coordinates: the query
 * endpoint is documented, works without an API key, and opens the native
 * Maps app on a phone instead of the website. Falls back through the fields
 * most likely to identify the place, so a row saved before `maps_query`
 * existed still links somewhere useful.
 */
export function mapsUrl(place: {
  maps_query?: string | null
  name?: string | null
  address?: string | null
}): string | null {
  const query =
    place.maps_query?.trim() ||
    [place.name, place.address].filter(Boolean).join(', ').trim()

  if (!query) return null
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}
