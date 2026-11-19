'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import type { OrderStatus } from '@/types'

type Action = 'approve' | 'decline' | 'check' | 'markPaid' | 'process' | 'ship' | 'return'

/** What "Verificar pagamento" found, in her words. */
const CHECK_MESSAGES: Record<string, { kind: 'success' | 'info' | 'error'; text: string }> = {
  paid: { kind: 'success', text: 'Pagamento confirmado pelo SumUp. A encomenda passou a paga.' },
  already: { kind: 'info', text: 'A encomenda já estava paga.' },
  pending: { kind: 'info', text: 'O SumUp ainda não tem o pagamento: o cliente ainda não pagou.' },
  failed: { kind: 'error', text: 'O pagamento falhou no SumUp. O cliente pode tentar outra vez pelo mesmo link.' },
  expired: { kind: 'error', text: 'O link de pagamento expirou sem pagamento.' },
  'not-approved': { kind: 'error', text: 'O SumUp diz que está pago, mas a encomenda já não estava a aguardar pagamento.' },
  'no-checkout': { kind: 'error', text: 'Esta encomenda não tem link de pagamento do SumUp.' },
  error: { kind: 'error', text: 'Não foi possível falar com o SumUp. Tenta outra vez daqui a pouco.' },
}

const primary =
  'bg-[#0D0D0D] text-white text-xs tracking-widest uppercase px-5 py-2.5 rounded-sm hover:bg-[#5C4030] transition-colors disabled:opacity-40'
const secondary =
  'text-xs tracking-widest uppercase border border-gray-300 text-gray-700 px-4 py-2.5 rounded-sm hover:border-[#0D0D0D] hover:text-[#0D0D0D] transition-colors disabled:opacity-40'
const danger =
  'text-xs tracking-widest uppercase border border-gray-200 text-gray-600 px-4 py-2.5 rounded-sm hover:border-red-300 hover:text-red-600 transition-colors disabled:opacity-40'

function Badge({ dot, tone, children }: { dot: string; tone: string; children: React.ReactNode }) {
  return (
    <div className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-sm border ${tone}`}>
      <span className={`w-2 h-2 rounded-full ${dot}`} />
      <span className="text-sm font-medium">{children}</span>
    </div>
  )
}

function Step({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="p-4 bg-gray-50 border border-gray-200 rounded-sm space-y-3">
      <p className="text-[13px] font-semibold text-gray-700">{title}</p>
      {children}
    </div>
  )
}

export function OrderActions({
  orderId,
  status,
  shippingMethod,
  suggestedFee,
  weightLabel,
}: {
  orderId: string
  status: OrderStatus
  shippingMethod?: string | null
  suggestedFee?: number | null
  weightLabel?: string
}) {
  const router = useRouter()
  const [loading, setLoading] = useState<Action | null>(null)
  const [shippingFee, setShippingFee] = useState(suggestedFee != null ? suggestedFee.toFixed(2) : '')
  const [restock, setRestock] = useState(false)

  const isMail = shippingMethod === 'mail'
  const busy = loading !== null

  /** Calls one of the order's routes; true when it went through. */
  async function call(action: Action, path: string, body?: unknown): Promise<Record<string, unknown> | null> {
    setLoading(action)
    try {
      const res = await fetch(`/api/orders/${orderId}/${path}`, {
        method: 'POST',
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(json.error ?? 'Algo correu mal. Tenta outra vez.')
        return null
      }
      return json
    } catch {
      toast.error('Erro de ligação. Tenta outra vez.')
      return null
    } finally {
      setLoading(null)
    }
  }

  async function handleApprove() {
    const fee = isMail ? parseFloat(shippingFee) : 0
    if (isMail && (isNaN(fee) || fee < 0)) {
      toast.error('Introduz um valor de envio válido.')
      return
    }
    if (await call('approve', 'approve', { shippingFee: fee })) {
      toast.success('Encomenda aprovada — email de pagamento enviado ao cliente')
      router.refresh()
    }
  }

  async function handleDecline() {
    if (
      !confirm(
        'Recusar esta encomenda? O cliente será notificado.\n\nAs peças continuam esgotadas na loja. Para voltar a pôr uma à venda, aumenta o stock dela em Produtos.'
      )
    )
      return
    if (await call('decline', 'decline')) {
      toast.success('Encomenda recusada — cliente notificado')
      router.refresh()
    }
  }

  async function handleCheck() {
    const json = await call('check', 'check-payment')
    if (!json) return
    const message = CHECK_MESSAGES[String(json.result)] ?? CHECK_MESSAGES.error
    if (message.kind === 'success') toast.success(message.text)
    else if (message.kind === 'error') toast.error(message.text)
    else toast(message.text)
    if (json.result === 'paid' || json.result === 'already') router.refresh()
  }

  async function handleMarkPaid() {
    if (
      !confirm(
        'Marcar esta encomenda como paga?\n\nSó para pagamentos feitos fora do SumUp (MB Way, dinheiro, transferência). Se o cliente pagou pelo link, usa antes «Verificar pagamento».'
      )
    )
      return
    if (await call('markPaid', 'mark-paid')) {
      toast.success('Encomenda marcada como paga')
      router.refresh()
    }
  }

  async function handleProcess() {
    if (!confirm('Passar a encomenda a «Em processamento»? O cliente recebe um email a dizer que o pagamento foi recebido e que a encomenda está a ser preparada.'))
      return
    if (await call('process', 'process')) {
      toast.success('Em processamento — email enviado ao cliente')
      router.refresh()
    }
  }

  async function handleShip() {
    const what = isMail ? 'enviada' : 'entregue'
    if (!confirm(`Marcar esta encomenda como ${what}? O cliente receberá um email de confirmação.`)) return
    if (await call('ship', 'ship')) {
      toast.success(isMail ? 'Encomenda marcada como enviada' : 'Encomenda marcada como entregue', {
        description: 'O cliente foi notificado por email.',
      })
      router.refresh()
    }
  }

  async function handleReturn() {
    const pieces = restock
      ? 'As peças voltam a estar à venda na loja.'
      : 'As peças continuam esgotadas na loja.'
    if (!confirm(`Marcar esta encomenda como devolvida? O cliente recebe um email.\n\n${pieces}\n\nO reembolso faz-se à parte, no SumUp.`))
      return
    const json = await call('return', 'return', { restock })
    if (json) {
      toast.success('Encomenda marcada como devolvida — email enviado ao cliente', {
        description: restock ? `${json.restocked ?? 0} peça(s) de volta à venda.` : undefined,
      })
      router.refresh()
    }
  }

  if (status === 'returned') {
    return (
      <div className="space-y-3">
        <Badge dot="bg-gray-500" tone="bg-gray-50 border-gray-300 text-gray-700">Encomenda devolvida</Badge>
        <p className="text-xs text-gray-500 leading-relaxed">
          O reembolso faz-se no SumUp, onde podes reembolsar o total ou só uma parte.
        </p>
      </div>
    )
  }

  if (status === 'sent') {
    return (
      <div className="space-y-4">
        <Badge dot="bg-purple-500" tone="bg-purple-50 border-purple-200 text-purple-800">
          {isMail ? 'Encomenda enviada ao cliente' : 'Encomenda entregue ao cliente'}
        </Badge>
        <Step title="Se a encomenda for devolvida">
          <label className="flex items-start gap-2 text-sm text-[#0D0D0D] cursor-pointer">
            <input
              type="checkbox"
              checked={restock}
              onChange={(e) => setRestock(e.target.checked)}
              className="accent-[#0D0D0D] mt-0.5"
            />
            <span>
              Voltar a pôr as peças à venda
              <span className="block text-xs text-gray-500">Deixa por marcar se a peça voltou estragada.</span>
            </span>
          </label>
          <button onClick={handleReturn} disabled={busy} className={secondary}>
            {loading === 'return' ? 'A marcar...' : 'Marcar como devolvida'}
          </button>
        </Step>
      </div>
    )
  }

  if (status === 'processing') {
    return (
      <div className="space-y-4">
        <Badge dot="bg-teal-500" tone="bg-teal-50 border-teal-200 text-teal-800">Em processamento</Badge>
        <Step title={isMail ? 'Quando seguir para os correios' : 'Quando a entregares'}>
          <p className="text-xs text-gray-500 leading-relaxed">
            {isMail
              ? 'Marca-a como enviada quando a encomenda seguir para os correios. O cliente recebe um email a confirmar.'
              : 'Depois de entregares a encomenda em mãos, marca-a como entregue. O cliente recebe um email a confirmar.'}
          </p>
          <button onClick={handleShip} disabled={busy} className={primary}>
            {loading === 'ship' ? 'A marcar...' : isMail ? 'Marcar como Enviada' : 'Marcar como Entregue'}
          </button>
        </Step>
      </div>
    )
  }

  if (status === 'paid') {
    return (
      <div className="space-y-4">
        <Badge dot="bg-green-500" tone="bg-green-50 border-green-200 text-green-800">Pagamento confirmado</Badge>
        <Step title="Começar a preparar">
          <p className="text-xs text-gray-500 leading-relaxed">
            Passa a encomenda a «Em processamento». O cliente recebe um email a dizer que o pagamento foi
            recebido e que a encomenda está a ser preparada (o texto muda-se em Definições).
          </p>
          <button onClick={handleProcess} disabled={busy} className={primary}>
            {loading === 'process' ? 'A atualizar...' : 'Passar a Em processamento'}
          </button>
        </Step>
      </div>
    )
  }

  if (status === 'declined') {
    return (
      <Badge dot="bg-red-400" tone="bg-red-50 border-red-200 text-red-700">Esta encomenda foi recusada.</Badge>
    )
  }

  if (status === 'approved') {
    return (
      <div className="space-y-4">
        <Badge dot="bg-blue-400" tone="bg-blue-50 border-blue-200 text-blue-700">A aguardar pagamento do cliente</Badge>
        <p className="text-xs text-gray-500 leading-relaxed">
          Quando o cliente paga pelo link, a encomenda passa sozinha a paga. Se o cliente diz que já pagou e
          aqui ainda não aparece, carrega em «Verificar pagamento».
        </p>
        <div className="flex flex-wrap gap-3">
          <button onClick={handleCheck} disabled={busy} className={primary}>
            {loading === 'check' ? 'A verificar...' : 'Verificar pagamento'}
          </button>
          <button onClick={handleMarkPaid} disabled={busy} className={secondary}>
            {loading === 'markPaid' ? 'A marcar...' : 'Marcar como paga'}
          </button>
          <button onClick={handleDecline} disabled={busy} className={danger}>
            {loading === 'decline' ? 'A cancelar...' : 'Cancelar Encomenda'}
          </button>
        </div>
        <p className="text-xs text-gray-500">«Marcar como paga» é só para pagamentos fora do SumUp (MB Way, dinheiro).</p>
      </div>
    )
  }

  // pending_approval
  return (
    <div className="space-y-4">
      {isMail && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-sm space-y-2">
          <p className="text-[11px] font-semibold tracking-wide uppercase text-amber-700">
            Envio por Correio — Custo de Envio
          </p>
          <p className="text-xs text-amber-600">
            {suggestedFee != null
              ? `Sugestão calculada pelo peso da encomenda${weightLabel ? ` (${weightLabel})` : ''}. Ajusta se necessário.`
              : 'Peso acima das tarifas configuradas — introduz o valor manualmente.'}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-sm text-[#0D0D0D] font-medium">€</span>
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="0,00"
              value={shippingFee}
              onChange={(e) => setShippingFee(e.target.value)}
              className="w-28 border border-amber-300 bg-white rounded-sm px-3 py-1.5 text-sm text-[#0D0D0D] focus:outline-none focus:border-amber-500"
            />
            {suggestedFee != null && shippingFee !== suggestedFee.toFixed(2) && (
              <button
                type="button"
                onClick={() => setShippingFee(suggestedFee.toFixed(2))}
                className="text-[11px] font-semibold tracking-wide uppercase text-amber-700 underline hover:text-amber-900"
              >
                Repor sugestão
              </button>
            )}
          </div>
        </div>
      )}
      <div className="flex gap-3">
        <button
          onClick={handleApprove}
          disabled={busy || (isMail && shippingFee === '')}
          className="bg-[#0D0D0D] text-white text-sm tracking-widest uppercase px-6 py-3 rounded-sm hover:bg-gray-800 transition-colors disabled:opacity-40"
        >
          {loading === 'approve' ? 'A aprovar...' : 'Aprovar Encomenda'}
        </button>
        <button
          onClick={handleDecline}
          disabled={busy}
          className="border border-gray-200 text-gray-600 text-sm tracking-widest uppercase px-6 py-3 rounded-sm hover:border-red-300 hover:text-red-600 transition-colors disabled:opacity-40"
        >
          {loading === 'decline' ? 'A recusar...' : 'Recusar Encomenda'}
        </button>
      </div>
    </div>
  )
}
