import { TextIndex } from './TextIndex'
import { loadTextos } from './load'

/** Textos: one subpage per page of the site, and a search across all of them. */
export default async function AdminContentPage() {
  const { copy, howItWorks, defaults } = await loadTextos()

  return (
    <div>
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-1">Textos do Site</h1>
      <p className="text-sm text-gray-600 mb-8">
        Escolhe a página do site cujos textos queres mudar, ou procura um texto.
      </p>
      <TextIndex copy={copy} howItWorks={howItWorks} defaults={defaults} />
    </div>
  )
}
