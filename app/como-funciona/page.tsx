import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Como Funciona — Jafui Ecobags' }

const steps = [
  {
    number: '01',
    title: 'Escolhe a tua peça',
    body: 'Adiciona os teus artigos favoritos ao carrinho e finaliza o pedido. Cada peça é única e feita de materiais de upcycling.',
  },
  {
    number: '02',
    title: 'Estado Pendente',
    body: 'Após submeteres o pedido, o estado ficará como "Pendente". Não é feito qualquer pagamento neste momento.',
  },
  {
    number: '03',
    title: 'Validação Manual',
    body: 'Recebemos o teu pedido e verificamos fisicamente se a peça ainda está disponível no atelier — como também vendemos em mercados, eventos e outros pontos de venda, o stock é sempre confirmado manualmente.',
  },
  {
    number: '04',
    title: 'Confirmação e Pagamento',
    body: 'Assim que confirmarmos o stock, enviamos-te um e-mail com os detalhes de pagamento e de envio. Terás [XX horas] para concluir o processo.',
  },
]

export default function ComoFuncionaPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-16">
      <div className="mb-12 text-center">
        <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-2">
          Atelier Já Fui
        </p>
        <h1 className="text-3xl font-light tracking-[0.15em] uppercase text-ink mb-4">
          Como Funciona
        </h1>
        <p className="text-sm text-[#8C7D67] leading-relaxed max-w-md mx-auto">
          No Atelier Já Fui, cada peça é única e irrepetível. Como trabalhamos com materiais de
          upcycling e stocks muito limitados, o nosso processo de venda é personalizado.
        </p>
      </div>

      <div className="space-y-0">
        {steps.map((step, i) => (
          <div key={step.number} className="flex gap-6">
            {/* Timeline */}
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 flex items-center justify-center bg-ink text-[#F7F3EE] text-[10px] tracking-widest flex-shrink-0">
                {step.number}
              </div>
              {i < steps.length - 1 && (
                <div className="w-px flex-1 bg-[#A89880]/40 my-2" />
              )}
            </div>

            {/* Content */}
            <div className={`pb-10 ${i === steps.length - 1 ? '' : ''}`}>
              <p className="text-xs tracking-widest uppercase font-medium text-ink mb-1.5">
                {step.title}
              </p>
              <p className="text-sm text-[#8C7D67] leading-relaxed">{step.body}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 p-5 bg-[#EDE5D8] border border-[#D5C5B0]">
        <p className="text-xs text-ink leading-relaxed">
          <span className="tracking-widest uppercase font-medium">Porquê este processo?</span>
          <br />
          Desta forma garantimos que cada peça chega às mãos certas sem margem para erro. A tua
          paciência é muito apreciada — e vale a pena!
        </p>
      </div>

      <div className="mt-6">
        <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-4">Opções de entrega</p>
        <div className="space-y-3">
          <div className="flex gap-4 items-start p-4 bg-[#F7F3EE] border border-[#D5C5B0]">
            <span className="text-[10px] tracking-widest uppercase text-ink mt-0.5 flex-shrink-0">01</span>
            <div>
              <p className="text-xs tracking-widest uppercase font-medium text-ink mb-1">Entrega em mãos</p>
              <p className="text-sm text-[#8C7D67] leading-relaxed">
                Num mercado ou feira que iremos realizar na zona do Porto. Combinamos o ponto de entrega após confirmação do pedido.
              </p>
            </div>
          </div>
          <div className="flex gap-4 items-start p-4 bg-[#F7F3EE] border border-[#D5C5B0]">
            <span className="text-[10px] tracking-widest uppercase text-ink mt-0.5 flex-shrink-0">02</span>
            <div>
              <p className="text-xs tracking-widest uppercase font-medium text-ink mb-1">Envio por correio</p>
              <p className="text-sm text-[#8C7D67] leading-relaxed">
                Enviamos para qualquer ponto de Portugal. Os portes de envio são calculados e informados no e-mail de confirmação.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
