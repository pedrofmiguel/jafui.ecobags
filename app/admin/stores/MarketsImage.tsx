'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { uploadPhoto } from '@/lib/photo-upload'
import { foldLegacyText, mergeOwnedCopy, normaliseCopy, type MarketsCopy } from '@/lib/copy'

/** The photo's size as it will show, read before it goes up. Nothing when the browser cannot read it. */
async function sizeOf(file: File): Promise<{ width: number; height: number } | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const size = { width: bitmap.width, height: bitmap.height }
    bitmap.close()
    return size
  } catch {
    return null
  }
}

/**
 * Onde Estamos' "Mercados do mês": the image she posts on Instagram each
 * month. Choosing one saves it at once, as does taking it away, so there is
 * no save button to forget. It is kept in the site's copy, beside the other
 * page photographs, written onto the copy as it is saved now so nothing
 * Textos saved meanwhile is lost.
 */
export function MarketsImage({ initial }: { initial: MarketsCopy | null }) {
  const [markets, setMarkets] = useState<MarketsCopy | null>(initial?.image ? initial : null)
  const [busy, setBusy] = useState<'upload' | 'remove' | null>(null)

  async function save(next: MarketsCopy | null): Promise<boolean> {
    const supabase = createClient()
    const { data: latest, error: readError } = await supabase.from('site_settings').select('copy').eq('id', 1).single()
    if (readError) {
      console.error('Copy read before save failed:', readError)
      toast.error(`Erro ao guardar: ${readError.message}`)
      return false
    }
    const copy = mergeOwnedCopy(
      foldLegacyText(normaliseCopy(latest?.copy)),
      { pt: { markets: next ?? undefined } },
      { text: [], markets: true }
    )
    const { error } = await supabase
      .from('site_settings')
      .update({ copy, updated_at: new Date().toISOString() })
      .eq('id', 1)
    if (error) {
      console.error('Markets image save failed:', error)
      toast.error(`Erro ao guardar: ${error.message}`)
      return false
    }
    return true
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    // Lets the same file be chosen again later.
    e.target.value = ''
    if (!file) return
    setBusy('upload')
    const [size, result] = await Promise.all([sizeOf(file), uploadPhoto('markets', file)])
    if ('error' in result) {
      toast.error(`Erro no upload: ${result.error}`)
      setBusy(null)
      return
    }
    const next: MarketsCopy = { image: result.url, ...(size ?? {}) }
    if (await save(next)) {
      setMarkets(next)
      toast.success('Imagem guardada!', { description: 'Já aparece em Onde Estamos.' })
    }
    setBusy(null)
  }

  async function handleRemove() {
    if (!window.confirm('Tirar a imagem dos mercados do mês? A secção deixa de aparecer em Onde Estamos.')) return
    setBusy('remove')
    if (await save(null)) {
      setMarkets(null)
      toast.success('Imagem tirada.')
    }
    setBusy(null)
  }

  return (
    <section className="mb-10 bg-white border border-gray-200 rounded-sm p-5 space-y-4">
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-[#0D0D0D]">Mercados do mês</h2>
        <p className="text-[13px] text-gray-600 leading-relaxed">
          A imagem que aparece em Onde Estamos, por cima das lojas de revenda. Troca-a todos os
          meses, por exemplo pela que publicas no Instagram. Fica guardada assim que a escolhes. O
          título muda-se em{' '}
          <Link href="/admin/content/onde-estamos" className="underline hover:text-[#0D0D0D]">
            Textos → Onde Estamos
          </Link>
          .
        </p>
      </div>

      <div className="flex flex-wrap items-start gap-5">
        {markets?.image ? (
          <a
            href={markets.image}
            target="_blank"
            rel="noopener noreferrer"
            className="relative block w-40 bg-gray-100 rounded-sm overflow-hidden"
            title="Abrir a imagem"
          >
            <Image
              src={markets.image}
              alt="Mercados do mês"
              width={markets.width ?? 1080}
              height={markets.height ?? 1350}
              sizes="160px"
              className="w-full h-auto"
            />
          </a>
        ) : (
          <div className="w-40 aspect-[4/5] bg-gray-50 border border-dashed border-gray-300 rounded-sm flex items-center justify-center text-center px-3">
            <span className="text-[12px] text-gray-500">Sem imagem: a secção não aparece no site</span>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <label
            className={`inline-flex items-center gap-2 h-10 px-5 bg-[#0D0D0D] text-white text-[11px] font-semibold tracking-wide uppercase rounded-sm transition-colors ${
              busy ? 'opacity-50 pointer-events-none' : 'cursor-pointer hover:bg-[#5C4030]'
            }`}
          >
            <Upload size={13} aria-hidden />
            {busy === 'upload' ? 'A carregar...' : markets?.image ? 'Trocar imagem' : 'Escolher imagem'}
            <input type="file" accept="image/*" onChange={handleFile} disabled={!!busy} className="hidden" />
          </label>
          {markets?.image && (
            <button
              type="button"
              onClick={handleRemove}
              disabled={!!busy}
              className="inline-flex items-center gap-2 h-9 px-1 text-[13px] text-gray-600 hover:text-red-600 transition-colors disabled:opacity-50"
            >
              <X size={13} aria-hidden />
              {busy === 'remove' ? 'A tirar...' : 'Tirar imagem'}
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
