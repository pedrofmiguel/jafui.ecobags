import { redirect } from 'next/navigation'

/**
 * Keeps a dead backoffice URL inside the backoffice.
 *
 * Without this the root not-found would send her to the public shop for a
 * mistyped or deleted admin link, which reads like being logged out.
 */
export default function AdminNotFound() {
  redirect('/admin')
}
