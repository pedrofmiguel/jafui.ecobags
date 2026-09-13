/**
 * URL slug from a display name.
 *
 * NFD decomposition splits "ç" into "c" plus a combining cedilla, so dropping
 * the combining marks folds the accent instead of deleting the letter. Without
 * it, [^a-z0-9] removes accented characters outright and "Coleção Lava" becomes
 * "cole-o-lava" rather than "colecao-lava" — for a Portuguese shop that is most
 * names, not an edge case.
 *
 * The combining range is matched by code point rather than a regex character
 * class on purpose: combining marks are invisible in an editor and do not
 * survive re-encoding, so writing them literally is a silent corruption
 * waiting to happen. The examples in this comment are the only non-ASCII
 * characters here; the code itself is plain.
 */
const COMBINING_FIRST = 0x0300
const COMBINING_LAST = 0x036f

export function slugify(name: string): string {
  const folded = Array.from(name.normalize('NFD'))
    .filter((ch) => {
      const cp = ch.codePointAt(0) ?? 0
      return cp < COMBINING_FIRST || cp > COMBINING_LAST
    })
    .join('')

  return folded
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}
