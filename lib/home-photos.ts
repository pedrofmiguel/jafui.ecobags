import type { LocalisedCopy } from '@/lib/copy'

/**
 * The front page's changeable photographs, as the backoffice names them.
 * Ids match HomeHero's PIECES and HomeStatement's SLOTS. A place with no
 * photograph shows a block in its colour, as it always has.
 *
 * Kept out of the components so the backoffice can list them without
 * importing client code.
 */

export interface HomePhotoPlace {
  id: string
  name: string
  /** What fits the place, in her terms. */
  hint: string
  /** The colour block shown until a photograph is chosen. */
  color: string
}

export const HERO_PIECES: HomePhotoPlace[] = [
  { id: 'rust', name: '1 — Em cima, ao centro', hint: 'Fica melhor mais larga do que alta.', color: '#A12E0A' },
  {
    id: 'cintura',
    name: '2 — No meio, a peça com a etiqueta Já Fui',
    hint: 'A maior das cinco, quase quadrada. A etiqueta preta fica no canto de baixo.',
    color: '#CDBFA5',
  },
  { id: 'olive', name: '3 — Em cima, à direita', hint: 'Fica melhor mais larga do que alta.', color: '#6B7D37' },
  {
    id: 'ochre',
    name: '4 — Em baixo, à direita',
    hint: 'Mais larga do que alta. Só aparece em ecrãs largos (computador).',
    color: '#B5651D',
  },
  { id: 'tiracolo', name: '5 — Na ponta direita', hint: 'Fica melhor mais alta do que larga.', color: '#CDBFA5' },
]

export const STATEMENT_SLOTS: HomePhotoPlace[] = [
  { id: 'cortina', name: 'Ao lado de «cortina»', hint: 'Recortada num círculo.', color: '#A12E0A' },
  { id: 'sofa', name: 'Ao lado de «sofá»', hint: 'Recortada num retângulo.', color: '#6B7D37' },
  { id: 'tua', name: 'Ao lado de «tua»', hint: 'Recortada num arco.', color: '#CDBFA5' },
]

/** The chosen photographs, read from the Portuguese slice whatever the language. */
export function homePhotos(all: LocalisedCopy | null | undefined): {
  hero: Record<string, string>
  slots: Record<string, string>
} {
  const home = all?.pt?.home
  return { hero: home?.hero ?? {}, slots: home?.slots ?? {} }
}
