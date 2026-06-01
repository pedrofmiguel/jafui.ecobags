import type { Metadata } from 'next'
import { AboutContent } from './AboutContent'

export const metadata: Metadata = {
  title: 'Sobre — Jafui Ecobags',
  description:
    'Malas artesanais feitas de sofás, cortinas e tecidos reutilizados. Feitas à mão no Porto.',
}

export default function AboutPage() {
  return <AboutContent />
}
