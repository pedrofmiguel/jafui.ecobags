/**
 * Every text on the site that Textos lets her change, grouped by where it
 * appears, in her words. Keys are places in the dictionary (lib/i18n/
 * dictionaries.ts), except the emails' ("email.<key>", EMAIL_TEXT_DEFAULTS).
 *
 * Deliberately left out: texts only screen readers hear (the header's
 * "Abrir menu", the photo viewer's arrows, ...), dictionary entries nothing
 * on the site reads any more, and the Sobre and Como Funciona pages, which
 * have editors of their own. A text added to the site belongs here too, or
 * she cannot change it.
 */

import { PAYMENT_WINDOW_HOURS } from '@/lib/orders'

/** A box of texts inside a group that belong together: one email, in Emails. */
export interface TextPart {
  title: string
  hint?: string
}

export interface TextField {
  key: string
  label: string
  /** Lines for a text box; worked out from the original text when not given. */
  rows?: number
  help?: string
  /** The box it is shown in; set by inPart(). */
  part?: TextPart
}

/** Puts fields in one box. The part is shared, so the form can tell where a box ends. */
function inPart(part: TextPart, fields: TextField[]): TextField[] {
  return fields.map((field) => ({ ...field, part }))
}

export interface TextGroup {
  id: string
  title: string
  /** Where on the site the group's texts appear. */
  where: string
  /**
   * 'shared': the same in both languages, kept on the Portuguese side
   * (lib/copy.ts, isSharedText). 'email': the emails' fixed lines, which go
   * out in Portuguese only.
   */
  scope?: 'shared' | 'email'
  fields: TextField[]
}

/** What each {placeholder} in a text is replaced by, for the help line under it. */
export const PLACEHOLDERS: Record<string, string> = {
  count: 'o número de peças',
  weight: 'o peso da encomenda',
  amount: 'o desconto (por exemplo "10%")',
  min: 'o valor mínimo da encomenda',
  nome: 'o nome do cliente',
  numero: 'o número do pedido',
  example: 'um código postal verdadeiro desse país',
}

export const TEXT_GROUPS: TextGroup[] = [
  {
    id: 'menu',
    title: 'Menu',
    where: 'Os nomes das páginas no menu que abre no canto do topo (☰).',
    fields: [
      { key: 'nav.shop', label: 'Loja' },
      { key: 'nav.about', label: 'Sobre nós' },
      { key: 'nav.howItWorks', label: 'Como Funciona' },
      { key: 'nav.whereToFind', label: 'Onde Estamos' },
      { key: 'nav.contact', label: 'Contactos' },
    ],
  },
  {
    id: 'inicial',
    title: 'Página Inicial',
    where: 'A entrada do site: o título grande, as linhas por baixo dele, o botão e a frase da segunda parte.',
    fields: [
      { key: 'home.hero.title', label: 'Título grande', help: 'Cada linha aqui é uma linha do título.' },
      { key: 'home.tagline', label: 'Por baixo do título — 1.ª linha' },
      { key: 'home.taglineSecond', label: 'Por baixo do título — 2.ª linha' },
      { key: 'home.hero.cta', label: 'Botão (leva à Loja)' },
      {
        key: 'home.statement',
        label: 'Frase da segunda parte ("Já fui cortina…")',
        help: 'Cada linha aqui é uma linha da frase. [cortina], [sofa] e [tua] são as três fotografias pequenas no meio do texto: mantém-nas e põe-nas onde as queres. O que puseres entre {chavetas} aparece num tom mais claro.',
      },
      { key: 'shop.allProducts', label: 'Botão por baixo das coleções' },
    ],
  },
  {
    id: 'loja',
    title: 'Loja',
    where: 'A página da Loja: o filtro por tipo, as coleções e as peças.',
    fields: [
      { key: 'shop.search', label: 'Pesquisa — texto dentro do campo' },
      { key: 'shop.productTypes', label: 'Nome do filtro' },
      { key: 'shop.all', label: 'Filtro: mostrar tudo' },
      { key: 'shop.clearFilters', label: 'Limpar o filtro' },
      { key: 'shop.seeCollection', label: 'Link para a coleção inteira' },
      { key: 'shop.looseTitle', label: 'Título das peças que não estão em nenhuma coleção' },
      { key: 'shop.oneProduct', label: 'Contagem de peças — uma ("1 produto")' },
      { key: 'shop.manyProducts', label: 'Contagem de peças — várias ("3 produtos")' },
      { key: 'shop.noResults', label: 'Quando não há peças para mostrar' },
      { key: 'product.noImage', label: 'Quando uma peça ainda não tem fotografia' },
    ],
  },
  {
    id: 'produto',
    title: 'Página de Produto',
    where: 'A página de cada peça. O nome, o preço e a descrição de cada uma mudam-se em Produtos.',
    fields: [
      { key: 'product.backToShop', label: 'Link de voltar à loja' },
      { key: 'product.addToCart', label: 'Botão de adicionar ao cesto' },
      { key: 'product.inCart', label: 'O mesmo botão, quando a peça já está no cesto' },
      {
        key: 'product.soldOut',
        label: 'Peça esgotada',
        help: 'Aparece sobre a fotografia, a cinzento, quando já não há stock da peça (na Loja e na página dela), e no lugar do botão de adicionar ao cesto.',
      },
      { key: 'product.craftNote', label: 'Nota por baixo do botão' },
      { key: 'product.savedToWishlist', label: 'Aviso ao guardar nos favoritos' },
      { key: 'product.removedFromWishlist', label: 'Aviso ao tirar dos favoritos' },
    ],
  },
  {
    id: 'favoritos',
    title: 'Favoritos',
    where: 'A página das peças guardadas com o coração.',
    fields: [
      { key: 'wishlist.savedLabel', label: 'Linha pequena por cima do título' },
      { key: 'wishlist.title', label: 'Título' },
      { key: 'wishlist.empty', label: 'Quando ainda não há nada guardado' },
      { key: 'wishlist.explore', label: 'Botão para a Loja (quando não há nada guardado)' },
      { key: 'wishlist.addToCart', label: 'Botão de passar para o cesto' },
      { key: 'wishlist.movedToCart', label: 'Aviso depois de passar para o cesto' },
    ],
  },
  {
    id: 'cesto',
    title: 'Cesto',
    where: 'O cesto que abre de lado (e a página /cart, para quem lá chegar por um link antigo).',
    fields: [
      { key: 'cart.title', label: 'Título' },
      { key: 'cart.emptyLabel', label: 'Linha pequena quando está vazio' },
      { key: 'cart.emptyLong', label: 'Texto quando está vazio' },
      { key: 'cart.summary', label: 'Título do resumo (página do cesto)' },
      { key: 'cart.total', label: 'Total' },
      { key: 'cart.processNote', label: 'Nota sobre o pagamento (por cima do botão de finalizar)' },
      { key: 'cart.processLink', label: 'Link para Como Funciona' },
      { key: 'cart.checkout', label: 'Botão de finalizar a compra' },
      { key: 'cart.continueShopping', label: 'Botão de continuar a comprar' },
    ],
  },
  {
    id: 'checkout',
    title: 'Checkout — formulário',
    where: 'A página onde o cliente põe os dados e faz o pedido.',
    fields: [
      { key: 'checkout.eyebrow', label: 'Linha pequena por cima do título' },
      { key: 'checkout.title', label: 'Título' },
      { key: 'checkout.subtitle', label: 'Texto por baixo do título' },
      { key: 'checkout.emptyTitle', label: 'Com o cesto vazio — título' },
      { key: 'checkout.emptyBody', label: 'Com o cesto vazio — texto' },
      { key: 'checkout.shopNow', label: 'Com o cesto vazio — botão' },
      { key: 'checkout.contactDetails', label: 'Título: dados de contacto' },
      { key: 'checkout.firstName', label: 'Campo: nome' },
      { key: 'checkout.lastName', label: 'Campo: apelido' },
      { key: 'checkout.email', label: 'Campo: email' },
      { key: 'checkout.phone', label: 'Campo: telefone' },
      { key: 'checkout.optional', label: 'Ao lado de um campo opcional (notas)' },
      { key: 'checkout.shippingMethod', label: 'Título: método de envio' },
      { key: 'checkout.mailLabel', label: 'Envio por correio — nome' },
      { key: 'checkout.mailDesc', label: 'Envio por correio — descrição' },
      { key: 'checkout.pickupLabel', label: 'Entrega em mãos — nome' },
      { key: 'checkout.pickupDesc', label: 'Entrega em mãos — descrição' },
      { key: 'checkout.free', label: 'Preço de um envio grátis' },
      { key: 'checkout.toBeCalculated', label: 'Preço de um envio ainda por calcular' },
      { key: 'checkout.pickupPortugalOnly', label: 'Entrega em mãos — com outro país escolhido' },
      { key: 'checkout.pickupNoteTitle', label: 'Entrega em mãos — título da nota' },
      { key: 'checkout.pickupNote', label: 'Entrega em mãos — nota' },
      { key: 'checkout.estimateTitle', label: 'Envio estimado — título da nota' },
      { key: 'checkout.estimateNote', label: 'Envio estimado — nota' },
      { key: 'checkout.overweightTitle', label: 'Envio por calcular — título da nota' },
      { key: 'checkout.overweightNote', label: 'Envio por calcular — nota' },
      { key: 'checkout.unpricedTitle', label: 'Destino sem tarifa automática — título da nota' },
      { key: 'checkout.unpricedNote', label: 'Destino sem tarifa automática — nota' },
      { key: 'checkout.customsTitle', label: 'Alfândega — título da nota' },
      { key: 'checkout.customsNote', label: 'Alfândega — nota', help: 'Aparece nos envios para fora da União Europeia e para as Canárias, Ceuta e Melilla.' },
      { key: 'checkout.address', label: 'Título: morada de entrega' },
      { key: 'checkout.country', label: 'Campo: país', help: 'Os nomes dos países na lista aparecem sozinhos na língua do site.' },
      { key: 'checkout.addressLine', label: 'Campo: morada' },
      { key: 'checkout.addressLine2', label: 'Campo: andar e porta (opcional)' },
      { key: 'checkout.postalCode', label: 'Campo: código postal' },
      { key: 'checkout.postalCodeFormat', label: 'Aviso quando um código postal português não está no formato 0000-000' },
      { key: 'checkout.postalCodeExample', label: 'Aviso quando um código postal estrangeiro não está no formato do país' },
      { key: 'checkout.zipCode', label: 'Campo: código postal nos Estados Unidos (ZIP)' },
      { key: 'checkout.pinCode', label: 'Campo: código postal na Índia (PIN)' },
      { key: 'checkout.eircode', label: 'Campo: código postal na Irlanda (Eircode)' },
      { key: 'checkout.regionState', label: 'Campo: estado (Estados Unidos, Brasil, Austrália...)' },
      { key: 'checkout.regionProvince', label: 'Campo: província (Canadá, Itália, China...)' },
      { key: 'checkout.regionPrefecture', label: 'Campo: prefeitura (Japão)' },
      { key: 'checkout.regionCounty', label: 'Campo: condado (Irlanda)' },
      { key: 'checkout.region', label: 'Campo: região (os outros países que a pedem)' },
      { key: 'checkout.city', label: 'Campo: cidade' },
      { key: 'checkout.notes', label: 'Campo: notas' },
      { key: 'checkout.notesPlaceholder', label: 'Exemplo dentro do campo de notas' },
      { key: 'checkout.paymentTitle', label: 'Pagamento — título da nota' },
      { key: 'checkout.paymentNote', label: 'Pagamento — nota' },
      { key: 'checkout.submit', label: 'Botão de fazer o pedido' },
      { key: 'checkout.submitting', label: 'O mesmo botão, enquanto envia' },
    ],
  },
  {
    id: 'pedido',
    title: 'Checkout — resumo, cupões e confirmação',
    where: 'O resumo ao lado do formulário, as respostas ao cupão, os avisos de erro e o ecrã de pedido recebido.',
    fields: [
      { key: 'checkout.orderSummary', label: 'Título do resumo' },
      { key: 'checkout.subtotal', label: 'Subtotal' },
      { key: 'checkout.shipping', label: 'Envio' },
      { key: 'checkout.shippingEstimated', label: 'Ao lado de um envio estimado' },
      { key: 'checkout.shippingNotChosen', label: 'Por baixo do total, antes de escolher o envio' },
      { key: 'checkout.shippingPending', label: 'Quando o envio ainda está por calcular' },
      { key: 'checkout.discount', label: 'Desconto' },
      { key: 'checkout.total', label: 'Total' },
      { key: 'checkout.coupon', label: 'Cupão — título' },
      { key: 'checkout.couponPlaceholder', label: 'Cupão — exemplo dentro do campo' },
      { key: 'checkout.couponApply', label: 'Cupão — botão de aplicar' },
      { key: 'checkout.couponRemove', label: 'Cupão — botão de remover' },
      { key: 'checkout.couponApplied', label: 'Cupão aceite' },
      { key: 'checkout.couponInvalid', label: 'Cupão que não existe' },
      { key: 'checkout.couponInactive', label: 'Cupão desativado' },
      { key: 'checkout.couponExpired', label: 'Cupão fora de prazo' },
      { key: 'checkout.couponUsedUp', label: 'Cupão que já chegou ao limite de usos' },
      { key: 'checkout.couponMinimum', label: 'Cupão com um mínimo por atingir' },
      { key: 'checkout.couponEmpty', label: 'Cupão — nada escrito' },
      { key: 'checkout.couponError', label: 'Cupão — não foi possível verificar' },
      { key: 'checkout.selectShipping', label: 'Aviso: falta escolher o envio' },
      { key: 'checkout.unavailableError', label: 'Aviso: uma peça já não está disponível' },
      { key: 'checkout.addressError', label: 'Aviso: a morada não está completa' },
      { key: 'checkout.genericError', label: 'Aviso: erro inesperado' },
      { key: 'checkout.connectionError', label: 'Aviso: sem ligação à internet' },
      { key: 'checkout.thanks', label: 'Pedido recebido — linha pequena' },
      { key: 'checkout.received', label: 'Pedido recebido — título' },
      { key: 'checkout.reference', label: 'Pedido recebido — antes do número do pedido' },
      { key: 'checkout.receivedBody', label: 'Pedido recebido — texto' },
      { key: 'checkout.receivedBodySecond', label: 'Pedido recebido — segundo texto' },
      { key: 'checkout.keepShopping', label: 'Pedido recebido — botão' },
    ],
  },
  {
    id: 'pagamento',
    title: 'Pagamento confirmado',
    where: 'A página que o cliente vê depois de pagar.',
    fields: [
      { key: 'orderConfirmed.eyebrow', label: 'Linha pequena por cima do título' },
      { key: 'orderConfirmed.title', label: 'Título' },
      { key: 'orderConfirmed.body', label: 'Texto' },
      { key: 'orderConfirmed.cta', label: 'Botão' },
    ],
  },
  {
    id: 'contactos',
    title: 'Contactos',
    where: 'A página de contacto: o formulário, o que aparece depois de enviar e os avisos de erro.',
    fields: [
      { key: 'contact.eyebrow', label: 'Linha pequena por cima do título' },
      { key: 'contact.title', label: 'Título' },
      { key: 'contact.name', label: 'Campo: nome' },
      { key: 'contact.email', label: 'Campo: email' },
      { key: 'contact.message', label: 'Campo: mensagem' },
      { key: 'contact.send', label: 'Botão de enviar' },
      { key: 'contact.sending', label: 'O mesmo botão, enquanto envia' },
      { key: 'contact.findUs', label: 'Título da coluna ao lado' },
      { key: 'contact.replyTime', label: 'Tempo de resposta' },
      { key: 'contact.sentToast', label: 'Aviso de mensagem enviada' },
      { key: 'contact.sentEyebrow', label: 'Depois de enviar — linha pequena' },
      { key: 'contact.sentTitle', label: 'Depois de enviar — título' },
      { key: 'contact.sentBody', label: 'Depois de enviar — texto' },
      { key: 'contact.sendAnother', label: 'Depois de enviar — botão' },
      { key: 'contact.errorRequired', label: 'Erro: faltam campos' },
      { key: 'contact.errorEmail', label: 'Erro: email inválido' },
      { key: 'contact.errorTooFast', label: 'Erro: enviado depressa demais' },
      { key: 'contact.errorTooMany', label: 'Erro: demasiadas tentativas' },
      { key: 'contact.errorRejected', label: 'Erro: não foi possível validar' },
      { key: 'contact.sendError', label: 'Erro: não foi possível enviar' },
    ],
  },
  {
    id: 'onde-estamos',
    title: 'Onde Estamos',
    where: 'A página dos mercados e lojas. Os locais em si mudam-se em Lojas.',
    fields: [
      { key: 'whereToFind.eyebrow', label: 'Linha pequena por cima do título' },
      { key: 'whereToFind.title', label: 'Título' },
      { key: 'whereToFind.empty', label: 'Quando ainda não há locais' },
      { key: 'whereToFind.viewMap', label: 'Link para o mapa de cada local' },
      { key: 'whereToFind.shopNote', label: 'Texto por cima do link para a Loja' },
      { key: 'whereToFind.shopLink', label: 'Botão para a Loja' },
    ],
  },
  {
    id: 'redes',
    title: 'Redes e contacto',
    where: 'O Instagram, o Facebook e o email, no rodapé, em Contactos e no ecrã Em Breve.',
    scope: 'shared',
    fields: [
      { key: 'social.instagramLabel', label: 'Instagram — nome' },
      { key: 'social.instagramHandle', label: 'Instagram — conta (aparece em Contactos)' },
      { key: 'social.instagramUrl', label: 'Instagram — link' },
      { key: 'social.facebookLabel', label: 'Facebook — nome' },
      { key: 'social.facebookHandle', label: 'Facebook — página (aparece em Contactos)' },
      { key: 'social.facebookUrl', label: 'Facebook — link' },
      { key: 'social.emailLabel', label: 'Email — nome' },
      { key: 'social.email', label: 'Email — endereço' },
    ],
  },
  {
    id: 'indisponivel',
    title: 'Peça vendida e página que não existe',
    where: 'O que aparece a quem abre o link de uma peça que já foi vendida ou retirada, ou um endereço que não existe.',
    fields: [
      { key: 'unavailable.eyebrow', label: 'Peça vendida — linha pequena por cima do título' },
      { key: 'unavailable.title', label: 'Peça vendida — título' },
      { key: 'unavailable.body', label: 'Peça vendida — texto' },
      { key: 'unavailable.shop', label: 'Peça vendida — botão para a Loja' },
      { key: 'unavailable.similar', label: 'Peça vendida — título das peças semelhantes' },
      { key: 'notFound.eyebrow', label: 'Página que não existe — linha pequena por cima do título' },
      { key: 'notFound.title', label: 'Página que não existe — título' },
      { key: 'notFound.body', label: 'Página que não existe — texto' },
      { key: 'notFound.shop', label: 'Página que não existe — botão para a Loja' },
      { key: 'notFound.home', label: 'Página que não existe — link para a página inicial' },
    ],
  },
  {
    id: 'sobre-botoes',
    title: 'Sobre — botão',
    where: 'O botão que aparece na página Sobre depois da primeira parte. Os textos da página mudam-se em Sobre.',
    fields: [{ key: 'about.backToTop', label: 'Botão de voltar ao topo' }],
  },
  {
    id: 'rodape',
    title: 'Rodapé',
    where: 'No fundo de todas as páginas.',
    fields: [{ key: 'footer.rights', label: 'Depois de "© 2026"' }],
  },
  {
    id: 'em-breve',
    title: 'Em Breve e pausa',
    where:
      'Os ecrãs que aparecem quando pões o site em modo "Em breve" ou em pausa, nas Definições. O título e a mensagem da pausa estão nas Definições.',
    fields: [
      { key: 'comingSoon.title', label: 'Em Breve — título' },
      { key: 'comingSoon.body', label: 'Em Breve — 1.ª linha' },
      { key: 'comingSoon.bodySecond', label: 'Em Breve — 2.ª linha' },
      { key: 'paused.eyebrow', label: 'Pausa — linha pequena por cima do título' },
    ],
  },
  {
    id: 'cookies',
    title: 'Aviso de cookies',
    where: 'O aviso que aparece em baixo na primeira visita.',
    fields: [
      { key: 'cookies.text', label: 'Texto' },
      { key: 'cookies.accept', label: 'Botão de aceitar' },
      { key: 'cookies.decline', label: 'Botão de recusar' },
    ],
  },
  {
    id: 'pesquisa',
    title: 'Pesquisa e separadores',
    where:
      'O título que aparece no separador do browser e a descrição que o Google mostra nos resultados. As páginas sem título próprio usam o do site.',
    fields: [
      { key: 'meta.siteTitle', label: 'Site — título (página inicial e páginas sem título próprio)' },
      { key: 'meta.brand', label: 'Nome da marca no fim do título de cada peça e coleção' },
      { key: 'meta.siteDescription', label: 'Site — descrição' },
      { key: 'meta.shopTitle', label: 'Loja — título' },
      { key: 'meta.shopDescription', label: 'Loja — descrição' },
      { key: 'meta.aboutTitle', label: 'Sobre — título' },
      { key: 'meta.aboutDescription', label: 'Sobre — descrição' },
      { key: 'meta.howItWorksTitle', label: 'Como Funciona — título' },
      { key: 'meta.howItWorksDescription', label: 'Como Funciona — descrição' },
      { key: 'meta.whereToFindTitle', label: 'Onde Estamos — título' },
      { key: 'meta.whereToFindDescription', label: 'Onde Estamos — descrição' },
      { key: 'meta.contactTitle', label: 'Contactos — título' },
      { key: 'meta.contactDescription', label: 'Contactos — descrição' },
      { key: 'meta.cartTitle', label: 'Cesto — título' },
      { key: 'meta.checkoutTitle', label: 'Checkout — título' },
      { key: 'meta.wishlistTitle', label: 'Favoritos — título' },
      { key: 'meta.orderConfirmedTitle', label: 'Pagamento confirmado — título' },
      { key: 'meta.comingSoonTitle', label: 'Em Breve — título' },
    ],
  },
  {
    id: 'emails',
    title: 'Emails',
    where:
      'Todos os textos dos emails que os clientes recebem, um email por caixa: o assunto, o título, a mensagem e as outras linhas. A primeira caixa tem o que aparece em todos.',
    scope: 'email',
    fields: [
      ...inPart({ title: 'Em todos os emails', hint: 'O topo, a saudação, a tabela das peças e o rodapé.' }, [
        { key: 'email.brand', label: 'Nome no topo' },
        { key: 'email.orderNumber', label: 'Número do pedido' },
        { key: 'email.greeting', label: 'Saudação' },
        { key: 'email.item', label: 'Tabela — coluna da peça' },
        { key: 'email.quantity', label: 'Tabela — coluna da quantidade' },
        { key: 'email.price', label: 'Tabela — coluna do preço' },
        { key: 'email.subtotal', label: 'Tabela — subtotal' },
        { key: 'email.discount', label: 'Tabela — desconto' },
        { key: 'email.shipping', label: 'Tabela — envio' },
        { key: 'email.total', label: 'Tabela — total' },
        { key: 'email.footer', label: 'Rodapé' },
      ]),
      ...inPart({ title: '1 — Pedido recebido', hint: 'Sai quando o cliente faz o pedido.' }, [
        { key: 'email.pendingSubject', label: 'Assunto' },
        { key: 'email.pendingTitle', label: 'Título' },
        { key: 'email.pendingMessage', label: 'Mensagem (a seguir à saudação)' },
        { key: 'email.pendingClosing', label: 'Última linha' },
      ]),
      ...inPart({ title: '2 — Pedido aprovado', hint: 'Sai quando aprovas o pedido. Leva o botão e o link para pagar.' }, [
        { key: 'email.approvedSubject', label: 'Assunto' },
        { key: 'email.approvedTitle', label: 'Título' },
        { key: 'email.approvedMessage', label: 'Mensagem (a seguir à saudação)' },
        { key: 'email.approvedButton', label: 'Botão de pagar' },
        { key: 'email.approvedMethods', label: 'Formas de pagamento (por baixo do botão)' },
        { key: 'email.approvedFallback', label: 'Antes do link de pagamento (para quando o botão não funciona)' },
      ]),
      ...inPart(
        {
          title: '3 — Pedido recusado ou cancelado',
          hint: 'Sai quando recusas um pedido ou cancelas uma encomenda. Se já estava paga, leva também uma das linhas do reembolso.',
        },
        [
          { key: 'email.declinedSubject', label: 'Assunto' },
          { key: 'email.declinedTitle', label: 'Título' },
          { key: 'email.declinedMessage', label: 'Mensagem (a seguir à saudação)' },
          { key: 'email.refundedSumUp', label: 'Linha do reembolso, quando foi pago pelo SumUp' },
          { key: 'email.refundedManual', label: 'Linha da devolução do dinheiro, quando foi pago à mão (MB Way, dinheiro...)' },
          { key: 'email.declinedClosing', label: 'Última linha' },
        ]
      ),
      ...inPart(
        {
          title: '4 — Pedido cancelado por falta de pagamento',
          hint: `Sai em vez do email 3 quando cancelas uma encomenda cujas ${PAYMENT_WINDOW_HOURS} horas para pagar já passaram. A última linha é a do email 3.`,
        },
        [
          { key: 'email.expiredSubject', label: 'Assunto' },
          { key: 'email.expiredTitle', label: 'Título' },
          { key: 'email.expiredMessage', label: 'Mensagem (a seguir à saudação)' },
        ]
      ),
      ...inPart({ title: '5 — Pagamento recebido', hint: 'Sai quando passas uma encomenda paga a «Em processamento».' }, [
        { key: 'email.processingSubject', label: 'Assunto' },
        { key: 'email.processingTitle', label: 'Título' },
        { key: 'email.processingMessage', label: 'Mensagem (a seguir à saudação)' },
        { key: 'email.processingClosing', label: 'Última linha' },
      ]),
      ...inPart(
        {
          title: '6 — Encomenda enviada ou entregue',
          hint: 'Sai quando marcas a encomenda como enviada (por correio) ou entregue (em mãos).',
        },
        [
          { key: 'email.sentSubject', label: 'Assunto' },
          { key: 'email.sentTitleMail', label: 'Título — enviada por correio' },
          { key: 'email.sentTitlePickup', label: 'Título — entregue em mãos' },
          { key: 'email.sentMessage', label: 'Mensagem (a seguir à saudação)' },
          { key: 'email.sentClosing', label: 'Última linha' },
        ]
      ),
      ...inPart({ title: '7 — Encomenda devolvida', hint: 'Sai quando marcas uma encomenda enviada como devolvida.' }, [
        { key: 'email.returnedSubject', label: 'Assunto' },
        { key: 'email.returnedTitle', label: 'Título' },
        { key: 'email.returnedMessage', label: 'Mensagem (a seguir à saudação)' },
        { key: 'email.returnedClosing', label: 'Última linha' },
      ]),
    ],
  },
]
