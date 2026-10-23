import { redirect } from 'next/navigation'

/**
 * Sends any dead URL home instead of showing a 404.
 *
 * Next routes two different cases through this one file: URLs that match no
 * route at all, and notFound() thrown by a page that did match — a product
 * slug that no longer exists, or one the client has deactivated. Both should
 * land somewhere useful rather than on an error.
 */
export default function NotFound() {
  redirect('/')
}
