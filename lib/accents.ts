/**
 * The front page's accents (the hero's pieces, the statement's pills):
 * rust, olive and ochre, taken in turn. Como Funciona's and Onde Estamos'
 * numerals wear them, so a list of steps or places carries the site's
 * colour without a box or a band of its own.
 */
const ACCENTS = ['text-jf-rust', 'text-jf-olive', 'text-jf-ochre'] as const

export function accent(i: number): string {
  return ACCENTS[i % ACCENTS.length]
}
