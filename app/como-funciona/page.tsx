import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export const revalidate = 60

export const metadata: Metadata = { title: 'Como Funciona — Já Fui Ecobags' }

const DEFAULTS = {
  hiw_intro: 'No Atelier Já Fui, cada peça é única e irrepetível. Como trabalhamos com materiais de upcycling e stocks muito limitados, o nosso processo de venda é personalizado.',
  hiw_step1_title: 'Escolhe a tua peça',
  hiw_step1_body: 'Adiciona os teus artigos favoritos ao carrinho e finaliza o pedido.',
  hiw_step2_title: 'Estado Pendente',
  hiw_step2_body: 'Neste momento, a tua encomenda ficará "Pendente". Não será feito qualquer pagamento imediato.',
  hiw_step3_title: 'Validação Manual',
  hiw_step3_body: 'Nós recebemos o teu pedido e verificamos fisicamente se a peça ainda está disponível no atelier, uma vez que também vendemos em mercados, eventos e outros pontos de venda.',
  hiw_step4_title: 'Confirmação',
  hiw_step4_body: 'Assim que validarmos o stock, enviamos-te um e-mail com os detalhes para pagamento e finalização do envio. Terás 48 horas para este processo.',
  hiw_closing: 'Desta forma, garantimos que cada peça chega às mãos certas sem margem para erro!',
}

export default async function ComoFuncionaPage() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('site_settings')
    .select('hiw_intro, hiw_step1_title, hiw_step1_body, hiw_step2_title, hiw_step2_body, hiw_step3_title, hiw_step3_body, hiw_step4_title, hiw_step4_body, hiw_closing')
    .eq('id', 1)
    .single()

  const s = { ...DEFAULTS, ...data }

  const steps = [
    { number: '01', title: s.hiw_step1_title, body: s.hiw_step1_body },
    { number: '02', title: s.hiw_step2_title, body: s.hiw_step2_body },
    { number: '03', title: s.hiw_step3_title, body: s.hiw_step3_body },
    { number: '04', title: s.hiw_step4_title, body: s.hiw_step4_body },
  ]

  return (
    <div className="max-w-2xl mx-auto px-4 py-20">

      {/* Header */}
      <div className="mb-16">
        <p className="text-[10px] tracking-[0.45em] uppercase text-[#D4C4A8]/50 mb-3">
          Atelier Já Fui
        </p>
        <h1 className="text-3xl font-light tracking-[0.15em] uppercase text-[#F0E8D8] mb-6">
          Como Funciona
        </h1>
        <p className="text-sm text-[#D4C4A8]/70 leading-relaxed">{s.hiw_intro}</p>
      </div>

      {/* Steps */}
      <div className="space-y-0 mb-14">
        {steps.map((step, i) => (
          <div key={step.number} className="flex gap-6">
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 flex items-center justify-center border border-[#D4C4A8]/30 text-[#D4C4A8]/60 text-[10px] tracking-widest flex-shrink-0">
                {step.number}
              </div>
              {i < steps.length - 1 && (
                <div className="w-px flex-1 bg-[#D4C4A8]/15 my-2" />
              )}
            </div>
            <div className="pb-10">
              <p className="text-xs tracking-widest uppercase font-medium text-[#F0E8D8] mb-1.5">
                {step.title}
              </p>
              <p className="text-sm text-[#D4C4A8]/70 leading-relaxed">{step.body}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Closing note */}
      <div className="border border-[#D4C4A8]/20 p-6 mb-10">
        <p className="text-sm text-[#D4C4A8]/70 leading-relaxed">
          <span className="text-[#F0E8D8] tracking-widest uppercase text-xs font-medium block mb-2">
            Porquê este processo?
          </span>
          {s.hiw_closing}
        </p>
      </div>

      {/* CTA */}
      <Link
        href="/"
        className="inline-block border border-[#D4C4A8]/40 text-[#D4C4A8]/70 hover:text-[#F0E8D8] hover:border-[#D4C4A8]/70 text-[11px] tracking-widest uppercase px-8 py-3 transition-colors"
      >
        Ver Loja
      </Link>
    </div>
  )
}
