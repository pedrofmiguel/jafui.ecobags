import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Como Funciona — Já Fui Ecobags' }

const steps = [
  {
    number: '01',
    title: 'Escolhe a tua peça',
    body: 'Adiciona os teus artigos favoritos ao carrinho e finaliza o pedido.',
  },
  {
    number: '02',
    title: 'Estado Pendente',
    body: 'Neste momento, a tua encomenda ficará "Pendente". Não será feito qualquer pagamento imediato.',
  },
  {
    number: '03',
    title: 'Validação Manual',
    body: 'Nós recebemos o teu pedido e verificamos fisicamente se a peça ainda está disponível no atelier, uma vez que também vendemos em mercados, eventos e outros pontos de venda.',
  },
  {
    number: '04',
    title: 'Confirmação',
    body: 'Assim que validarmos o stock, enviamos-te um e-mail com os detalhes para pagamento e finalização do envio. Terás 48 horas para concluir o processo.',
  },
]

export default function ComoFuncionaPage() {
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
        <p className="text-sm text-[#D4C4A8]/70 leading-relaxed">
          No Atelier Já Fui, cada peça é única e irrepetível. Como trabalhamos com materiais de
          upcycling e stocks muito limitados, o nosso processo de venda é personalizado.
        </p>
      </div>

      {/* Steps */}
      <div className="space-y-0 mb-14">
        {steps.map((step, i) => (
          <div key={step.number} className="flex gap-6">
            {/* Timeline */}
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 flex items-center justify-center border border-[#D4C4A8]/30 text-[#D4C4A8]/60 text-[10px] tracking-widest flex-shrink-0">
                {step.number}
              </div>
              {i < steps.length - 1 && (
                <div className="w-px flex-1 bg-[#D4C4A8]/15 my-2" />
              )}
            </div>

            {/* Content */}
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
          Desta forma, garantimos que cada peça chega às mãos certas sem margem para erro!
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
