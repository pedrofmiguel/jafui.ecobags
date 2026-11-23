import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { textPage } from '@/lib/text-fields'
import { ContentForm } from '../ContentForm'
import { loadTextos } from '../load'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const page = textPage((await params).slug)
  return { title: page ? `${page.title} — Textos` : 'Textos' }
}

/** One subpage of Textos: the texts of one page of the site. */
export default async function TextPageEditor({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = textPage(slug)
  if (!page) notFound()

  const { copy, howItWorks, defaults, productTypes, oldEmailColumns } = await loadTextos()

  return (
    <div>
      <p className="text-[11px] tracking-widest uppercase text-gray-500 mb-1">Textos do site</p>
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-1">{page.title}</h1>
      <p className="text-sm text-gray-600 mb-6">{page.summary}</p>
      <ContentForm
        key={slug}
        page={page}
        initialCopy={copy}
        initialHowItWorks={howItWorks}
        defaults={defaults}
        productTypes={productTypes}
        oldEmailColumns={oldEmailColumns}
      />
    </div>
  )
}
