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

/** True for a Google Maps link in any of its forms (google.com/maps, maps.google.com, goo.gl/maps, maps.app.goo.gl). */
export function isMapsLink(url: string): boolean {
  return /^\s*(https?:\/\/)?((www\.)?google\.[a-z.]+\/maps|maps\.google\.|goo\.gl\/maps|maps\.app\.goo\.gl)/i.test(url)
}
