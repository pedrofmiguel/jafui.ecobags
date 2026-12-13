/**
 * Every text on the site that Textos lets her change, grouped by where it
 * appears, in her words. Keys are places in the dictionary (lib/i18n/
 * dictionaries.ts), except the emails' ("email.<key>", EMAIL_TEXT_DEFAULTS).
 *
 * Labels say what a text is and where it shows, in words she would use
 * herself: "Por cima da caixa do nome", not "Campo: nome". Long groups are
 * split into boxes (inPart) named after what she sees on the page.
 *
 * Textos is one subpage per page of the site (TEXT_PAGES); each group
 * belongs to exactly one of them.
 *
 * Deliberately left out: texts only screen readers hear (the header's
 * "Abrir menu", the photo viewer's arrows, ...), dictionary entries nothing
 * on the site reads any more, and the Sobre and Como Funciona pages, which
 * have editors of their own. A text added to the site belongs here too, or
 * she cannot change it.
 */

import { PAYMENT_WINDOW_HOURS } from '@/lib/orders'

/** A box of texts inside a group that belong together: one email, one part of a form. */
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
   * (lib/copy.ts, isSharedText). 'email': the emails' texts, one set per
   * language, whose originals are EMAIL_DEFAULTS rather than the dictionary.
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
  seguimento: 'o número de seguimento que escreves ao marcar a encomenda como enviada',
  site: 'o link para seguir o envio (as palavras e o endereço estão nas duas caixas seguintes)',
  empresa: 'o nome ou a empresa, em Termos e condições → Dados da loja',
  nif: 'o NIF, em Termos e condições → Dados da loja',
  morada: 'a morada, em Termos e condições → Dados da loja',
  email: 'o email da loja (Redes sociais e email)',
  horas: `as ${PAYMENT_WINDOW_HOURS} horas que o cliente tem para pagar`,
  peca: 'a peça que saiu do pedido',
  nova: 'a peça que entrou no lugar dela',
}

/** The labels every email box shares. */
const EMAIL_SUBJECT = 'Assunto (o que o cliente vê na caixa de entrada)'
const EMAIL_TITLE = 'Título (em letras grandes, no topo do email)'
const EMAIL_MESSAGE = 'Mensagem (logo a seguir ao «Olá …»)'
const EMAIL_CLOSING = 'Última frase (no fim, por baixo da lista das peças)'

export const TEXT_GROUPS: TextGroup[] = [
  {
    id: 'menu',
    title: 'Menu',
    where: 'Os nomes das páginas no menu que abre no canto do topo (☰).',
    fields: [
      { key: 'nav.shop', label: 'Link para a Loja' },
      { key: 'nav.about', label: 'Link para Sobre nós' },
      { key: 'nav.howItWorks', label: 'Link para Como funciona' },
      { key: 'nav.whereToFind', label: 'Link para Onde estamos' },
      { key: 'nav.contact', label: 'Link para Contactos' },
    ],
  },
  {
    id: 'aviso',
    title: 'Faixa no topo',
    where: 'A faixa escura por cima do menu, em todas as páginas da loja.',
    fields: [
      {
        key: 'announcement.text',
        label: 'Texto da faixa',
        help: 'Uma frase curta: num telemóvel cabem cerca de 35 letras numa linha, e o que passar é cortado com «…». Aparece em maiúsculas. Para esconder a faixa, escreve só um traço (-), em português e em inglês.',
      },
    ],
  },
  {
    id: 'rodape',
    title: 'Rodapé',
    where: 'O fundo de todas as páginas.',
    fields: [
      { key: 'footer.rights', label: 'Frase a seguir a «© 2026»' },
      { key: 'footer.terms', label: 'Link para os Termos e condições' },
      { key: 'footer.privacy', label: 'Link para a Política de privacidade' },
      {
        key: 'footer.complaints',
        label: 'Link para o Livro de Reclamações',
        help: 'Leva ao Livro de Reclamações Eletrónico (livroreclamacoes.pt), que todas as lojas em Portugal têm de mostrar no site.',
      },
      { key: 'footer.care', label: 'Link para as Instruções de lavagem' },
    ],
  },
  {
    id: 'inicial',
    title: 'Textos',
    where: 'O título grande, as frases por baixo dele, o botão e a frase grande mais abaixo.',
    fields: [
      { key: 'home.hero.title', label: 'Título grande', help: 'Cada linha aqui é uma linha do título.' },
      { key: 'home.tagline', label: 'Frase por baixo do título: 1.ª linha' },
      { key: 'home.taglineSecond', label: 'Frase por baixo do título: 2.ª linha' },
      { key: 'home.hero.cta', label: 'Botão que leva à Loja' },
      {
        key: 'home.statement',
        label: 'Frase grande mais abaixo («Já fui sofá…»)',
        help: 'Cada linha aqui é uma linha da frase. [sofa], [lencol] e [cortina] são os três desenhos no meio do texto (o sofá laranja, o lençol vermelho e a cortina verde): põe cada um onde o queres, normalmente logo a seguir à palavra. O que puseres entre {chavetas} aparece num tom mais claro.',
      },
      { key: 'shop.allProducts', label: 'Botão por baixo das coleções, que leva à Loja' },
    ],
  },
  {
    id: 'loja',
    title: 'Loja',
    where: 'A página da Loja: a pesquisa, o filtro por tipo, as coleções e as peças.',
    fields: [
      { key: 'shop.search', label: 'Exemplo escrito dentro da caixa de pesquisa' },
      { key: 'shop.productTypes', label: 'Nome do filtro por tipo de peça' },
      { key: 'shop.all', label: 'Opção do filtro que mostra todas as peças' },
      { key: 'shop.clearFilters', label: 'Botão para tirar o filtro' },
      { key: 'shop.seeCollection', label: 'Link para ver a coleção inteira' },
      { key: 'shop.readMore', label: 'Botão por baixo de uma descrição de coleção comprida, para a ler toda («Ver mais»)' },
      { key: 'shop.readLess', label: 'O mesmo botão com a descrição aberta, para a encolher («Ver menos»)' },
      { key: 'shop.looseTitle', label: 'Título das peças que não estão em nenhuma coleção' },
      { key: 'shop.oneProduct', label: 'Número de peças, quando é só uma («1 produto»)' },
      { key: 'shop.manyProducts', label: 'Número de peças, quando são várias («3 produtos»)' },
      { key: 'shop.noResults', label: 'Quando não há nenhuma peça para mostrar' },
      { key: 'product.noImage', label: 'No lugar da fotografia, quando a peça ainda não tem nenhuma' },
      {
        key: 'product.options',
        label: 'Debaixo de uma peça com variantes («6 opções»)',
        help: '{count} é o número de variantes. Aparece quando as variantes não têm cor; com cores, aparecem as bolinhas das cores.',
      },
    ],
  },
  {
    id: 'produto',
    title: 'Página de uma peça',
    where: 'A página de cada peça. O nome, o preço e a descrição de cada uma mudam-se em Produtos.',
    fields: [
      { key: 'product.backToShop', label: 'Link para voltar à Loja' },
      { key: 'product.addToCart', label: 'Botão de pôr no cesto' },
      { key: 'product.inCart', label: 'O mesmo botão, quando a peça já está no cesto' },
      {
        key: 'product.chooseColour',
        label: 'Por cima das cores, enquanto o cliente ainda não escolheu nenhuma',
        help: 'A página abre sem nenhuma cor escolhida, só com as fotografias gerais da peça. Esta frase fica a vermelho se o cliente carregar no botão do cesto antes de escolher.',
      },
      {
        key: 'product.chooseOption',
        label: 'O mesmo, quando as opções não são cores (números, tecidos)',
        help: 'Só aparece, a vermelho e por baixo das opções, se o cliente carregar no botão do cesto antes de escolher.',
      },
      {
        key: 'product.soldOut',
        label: 'Peça esgotada',
        help: 'Aparece sobre a fotografia, a cinzento, quando já não há stock da peça (na Loja e na página dela), e no lugar do botão do cesto.',
      },
      { key: 'product.craftNote', label: 'Nota por baixo do botão do cesto' },
      { key: 'product.savedToWishlist', label: 'Mensagem quando o cliente carrega no coração' },
      { key: 'product.removedFromWishlist', label: 'Mensagem quando o cliente tira o coração' },
      { key: 'product.related', label: 'Título das outras peças, no fim da página' },
      {
        key: 'product.allColours',
        label: 'No telemóvel, por baixo das primeiras 14 cores de uma peça que tem mais («Ver todas as cores (20)»)',
        help: '{count} é o número de cores. Num computador aparecem todas as cores e este link não aparece.',
      },
      {
        key: 'product.allOptions',
        label: 'O mesmo, quando as opções não são cores (números, tecidos)',
        help: '{count} é o número de opções.',
      },
      { key: 'product.fewerOptions', label: 'O mesmo link, depois de abertas todas as opções' },
    ],
  },
  {
    id: 'vendida',
    title: 'Peça já vendida',
    where: 'O que aparece a quem abre o link de uma peça que já foi vendida ou retirada da loja.',
    fields: [
      { key: 'unavailable.eyebrow', label: 'Linha pequena por cima do título' },
      { key: 'unavailable.title', label: 'Título' },
      { key: 'unavailable.body', label: 'Texto' },
      { key: 'unavailable.shop', label: 'Botão para a Loja' },
      { key: 'unavailable.similar', label: 'Título das peças parecidas, mais abaixo' },
    ],
  },
  {
    id: 'nao-existe',
    title: 'Página que não existe',
    where: 'O que aparece a quem abre um endereço que não existe no site (por exemplo, um link mal escrito).',
    fields: [
      { key: 'notFound.eyebrow', label: 'Linha pequena por cima do título' },
      { key: 'notFound.title', label: 'Título' },
      { key: 'notFound.body', label: 'Texto' },
      { key: 'notFound.shop', label: 'Botão para a Loja' },
      { key: 'notFound.home', label: 'Link para a página inicial' },
    ],
  },
  {
    id: 'favoritos',
    title: 'Favoritos',
    where: 'A página das peças que o cliente guardou com o coração.',
    fields: [
      { key: 'wishlist.savedLabel', label: 'Linha pequena por cima do título' },
      { key: 'wishlist.title', label: 'Título' },
      { key: 'wishlist.empty', label: 'Quando ainda não há nada guardado' },
      { key: 'wishlist.loading', label: 'Por um instante, ao abrir os favoritos, enquanto são lidos' },
      { key: 'wishlist.explore', label: 'Botão para a Loja, quando não há nada guardado' },
      { key: 'wishlist.addToCart', label: 'Botão para passar a peça para o cesto' },
      { key: 'wishlist.movedToCart', label: 'Mensagem depois de passar uma peça para o cesto' },
    ],
  },
  {
    id: 'cesto',
    title: 'Cesto',
    where: 'O cesto que abre de lado quando o cliente carrega no saco, no topo.',
    fields: [
      { key: 'cart.title', label: 'Título' },
      { key: 'cart.emptyLabel', label: 'Cesto vazio: linha pequena' },
      { key: 'cart.emptyLong', label: 'Cesto vazio: texto' },
      { key: 'cart.loading', label: 'Por um instante, ao abrir o cesto ou o checkout, enquanto o cesto é lido' },
      { key: 'cart.summary', label: 'Título do resumo (na página do cesto, para quem lá chega por um link antigo)' },
      { key: 'cart.total', label: 'Total' },
      { key: 'cart.processNote', label: 'Nota sobre o pagamento, por cima do botão de finalizar' },
      { key: 'cart.processLink', label: 'Link para Como funciona, a seguir à nota' },
      { key: 'cart.checkout', label: 'Botão de finalizar a compra' },
      { key: 'cart.continueShopping', label: 'Botão de continuar a comprar' },
    ],
  },
  {
    id: 'checkout',
    title: 'O formulário',
    where: 'A página onde o cliente escreve os dados e faz o pedido.',
    fields: [
      ...inPart({ title: 'Topo da página' }, [
        { key: 'checkout.eyebrow', label: 'Linha pequena por cima do título' },
        { key: 'checkout.title', label: 'Título' },
        { key: 'checkout.subtitle', label: 'Frase por baixo do título' },
      ]),
      ...inPart({ title: 'Com o cesto vazio', hint: 'O que aparece a quem abre esta página sem nada no cesto.' }, [
        { key: 'checkout.emptyTitle', label: 'Título' },
        { key: 'checkout.emptyBody', label: 'Texto' },
        { key: 'checkout.shopNow', label: 'Botão para a Loja' },
      ]),
      ...inPart(
        { title: 'Dados do cliente', hint: 'O título desta parte e o nome escrito por cima de cada caixa onde o cliente escreve.' },
        [
          { key: 'checkout.contactDetails', label: 'Título desta parte' },
          { key: 'checkout.firstName', label: 'Por cima da caixa do nome' },
          { key: 'checkout.lastName', label: 'Por cima da caixa do apelido' },
          { key: 'checkout.email', label: 'Por cima da caixa do email' },
          { key: 'checkout.phone', label: 'Por cima da caixa do telefone' },
          { key: 'checkout.notes', label: 'Por cima da caixa das notas' },
          { key: 'checkout.notesPlaceholder', label: 'Exemplo escrito dentro da caixa das notas' },
          { key: 'checkout.optional', label: 'Ao lado do nome de uma caixa que não é obrigatória' },
        ]
      ),
      ...inPart({ title: 'Escolha do envio', hint: 'As duas opções de envio e o preço que aparece em cada uma.' }, [
        { key: 'checkout.shippingMethod', label: 'Título desta parte' },
        { key: 'checkout.mailLabel', label: 'Envio por correio: nome da opção' },
        { key: 'checkout.mailDesc', label: 'Envio por correio: descrição' },
        { key: 'checkout.pickupLabel', label: 'Entrega em mãos: nome da opção' },
        { key: 'checkout.pickupDesc', label: 'Entrega em mãos: descrição' },
        { key: 'checkout.pickupPortugalOnly', label: 'Entrega em mãos: quando o país escolhido não é Portugal' },
        { key: 'checkout.free', label: 'Preço, quando o envio é grátis' },
        { key: 'checkout.toBeCalculated', label: 'Preço, quando ainda não se sabe' },
      ]),
      ...inPart(
        { title: 'Notas sobre o envio', hint: 'As notas que aparecem por baixo das opções de envio, conforme o caso. Cada uma tem um título e um texto.' },
        [
          {
            key: 'checkout.pickupNoteTitle',
            label: 'Entrega em mãos: título',
            help: 'Só aparece quando não tens mercados por vir em Localizações. Com mercados, aparece a escolha do mercado (a parte a seguir).',
          },
          { key: 'checkout.pickupNote', label: 'Entrega em mãos: texto' },
          { key: 'checkout.estimateTitle', label: 'Preço do envio estimado: título' },
          { key: 'checkout.estimateNote', label: 'Preço do envio estimado: texto' },
          { key: 'checkout.overweightTitle', label: 'Encomenda pesada demais para o preço automático: título' },
          { key: 'checkout.overweightNote', label: 'Encomenda pesada demais para o preço automático: texto' },
          { key: 'checkout.unpricedTitle', label: 'País sem preço automático: título' },
          { key: 'checkout.unpricedNote', label: 'País sem preço automático: texto' },
          {
            key: 'checkout.notShippedTitle',
            label: 'Destino para onde não enviamos: título',
            help: 'Aparece quando o código postal é das Baleares, das Canárias, de Ceuta ou de Melilla.',
          },
          { key: 'checkout.notShippedNote', label: 'Destino para onde não enviamos: texto' },
          { key: 'checkout.customsTitle', label: 'Alfândega: título' },
          {
            key: 'checkout.customsNote',
            label: 'Alfândega: texto',
            help: 'Aparece nos envios para fora da União Europeia.',
          },
        ]
      ),
      ...inPart(
        {
          title: 'Escolha do mercado',
          hint: 'Na entrega em mãos, quando tens mercados por vir em Localizações: o cliente escolhe em qual levanta a encomenda.',
        },
        [
          { key: 'checkout.pickupChooseTitle', label: 'Título por cima dos mercados' },
          { key: 'checkout.pickupChooseNote', label: 'Texto por baixo do título' },
          { key: 'checkout.pickupArrangeLabel', label: 'Última opção, quando nenhum mercado dá jeito' },
          { key: 'checkout.pickupArrangeDesc', label: 'Por baixo da última opção' },
          { key: 'checkout.pickupMarketLink', label: 'Link ao lado de um mercado que tem link' },
        ]
      ),
      ...inPart({ title: 'Morada', hint: 'O título desta parte e o nome escrito por cima de cada caixa da morada.' }, [
        { key: 'checkout.address', label: 'Título desta parte' },
        { key: 'checkout.country', label: 'Por cima da escolha do país', help: 'Os nomes dos países na lista aparecem sozinhos na língua do site.' },
        { key: 'checkout.addressLine', label: 'Por cima da caixa da morada' },
        { key: 'checkout.addressLine2', label: 'Por cima da caixa do andar e porta' },
        { key: 'checkout.postalCode', label: 'Por cima da caixa do código postal' },
        { key: 'checkout.city', label: 'Por cima da caixa da cidade' },
        { key: 'checkout.postalCodeFormat', label: 'Aviso quando um código postal português está mal escrito (não é 0000-000)' },
        { key: 'checkout.postalCodeExample', label: 'Aviso quando um código postal de outro país está mal escrito' },
      ]),
      ...inPart(
        {
          title: 'Morada noutros países',
          hint: 'Alguns países chamam outra coisa ao código postal, ou pedem o estado ou a província. Estes nomes só aparecem quando o cliente escolhe um desses países.',
        },
        [
          { key: 'checkout.zipCode', label: 'Código postal nos Estados Unidos' },
          { key: 'checkout.pinCode', label: 'Código postal na Índia' },
          { key: 'checkout.eircode', label: 'Código postal na Irlanda' },
          { key: 'checkout.regionState', label: 'Estado (Estados Unidos, Brasil, Austrália...)' },
          { key: 'checkout.regionProvince', label: 'Província (Canadá, Itália, China...)' },
          { key: 'checkout.regionPrefecture', label: 'Prefeitura (Japão)' },
          { key: 'checkout.regionCounty', label: 'Condado (Irlanda)' },
          { key: 'checkout.region', label: 'Região (os outros países que a pedem)' },
        ]
      ),
      ...inPart({ title: 'Fim do formulário' }, [
        { key: 'checkout.paymentTitle', label: 'Nota sobre o pagamento: título' },
        { key: 'checkout.paymentNote', label: 'Nota sobre o pagamento: texto' },
        { key: 'checkout.submit', label: 'Botão de fazer o pedido' },
        { key: 'checkout.submitting', label: 'O mesmo botão, enquanto o pedido é enviado' },
      ]),
      ...inPart({ title: 'Por baixo do botão', hint: 'A frase que diz que, ao fazer o pedido, o cliente aceita os termos.' }, [
        {
          key: 'checkout.consent',
          label: 'Frase',
          help: '[termos] e [privacidade] são os links para as duas páginas, com os nomes que estão nas caixas abaixo: mantém-nos na frase.',
        },
        { key: 'checkout.consentTerms', label: 'Nome do link para os termos' },
        { key: 'checkout.consentPrivacy', label: 'Nome do link para a privacidade' },
      ]),
    ],
  },
  {
    id: 'pedido',
    title: 'Resumo, cupão e pedido recebido',
    where: 'O resumo ao lado do formulário, o cupão de desconto, os avisos de erro e o ecrã de pedido recebido.',
    fields: [
      ...inPart({ title: 'Resumo ao lado do formulário' }, [
        { key: 'checkout.orderSummary', label: 'Título do resumo' },
        { key: 'checkout.subtotal', label: 'Subtotal' },
        { key: 'checkout.shipping', label: 'Envio' },
        { key: 'checkout.shippingEstimated', label: 'Ao lado do preço do envio, quando é uma estimativa' },
        { key: 'checkout.shippingNotChosen', label: 'Por baixo do total, antes de o cliente escolher o envio' },
        { key: 'checkout.shippingPending', label: 'Por baixo do total, quando o envio ainda está por calcular' },
        { key: 'checkout.discount', label: 'Desconto' },
        { key: 'checkout.total', label: 'Total' },
      ]),
      ...inPart({ title: 'Cupão de desconto', hint: 'A caixa do cupão e as respostas que o cliente vê depois de carregar em aplicar.' }, [
        { key: 'checkout.coupon', label: 'Título' },
        { key: 'checkout.couponPlaceholder', label: 'Exemplo escrito dentro da caixa' },
        { key: 'checkout.couponApply', label: 'Botão de aplicar' },
        { key: 'checkout.couponRemove', label: 'Botão de tirar o cupão' },
        { key: 'checkout.couponApplied', label: 'Resposta: o cupão foi aceite' },
        { key: 'checkout.couponInvalid', label: 'Resposta: o cupão não existe' },
        { key: 'checkout.couponInactive', label: 'Resposta: o cupão foi desligado' },
        { key: 'checkout.couponExpired', label: 'Resposta: o cupão já passou de prazo' },
        { key: 'checkout.couponUsedUp', label: 'Resposta: o cupão já foi usado o número máximo de vezes' },
        { key: 'checkout.couponMinimum', label: 'Resposta: a encomenda não chega ao valor mínimo do cupão' },
        { key: 'checkout.couponEmpty', label: 'Resposta: carregou em aplicar sem escrever nada' },
        { key: 'checkout.couponError', label: 'Resposta: não foi possível verificar o cupão' },
      ]),
      ...inPart({ title: 'Avisos de erro', hint: 'O que aparece quando o pedido não pode seguir.' }, [
        { key: 'checkout.selectShipping', label: 'Falta escolher o envio' },
        { key: 'checkout.selectMarket', label: 'Falta escolher o mercado (entrega em mãos)' },
        { key: 'checkout.marketError', label: 'O mercado escolhido já passou ou saiu da lista entretanto' },
        { key: 'checkout.unavailableError', label: 'Uma das peças já não está disponível' },
        { key: 'checkout.addressError', label: 'A morada não está completa' },
        { key: 'checkout.genericError', label: 'Erro inesperado' },
        { key: 'checkout.connectionError', label: 'Sem ligação à internet' },
      ]),
      ...inPart({ title: 'Pedido recebido', hint: 'O ecrã que aparece logo depois de o cliente fazer o pedido.' }, [
        { key: 'checkout.thanks', label: 'Linha pequena por cima do título' },
        { key: 'checkout.received', label: 'Título' },
        { key: 'checkout.reference', label: 'Antes do número do pedido' },
        { key: 'checkout.receivedBody', label: 'Primeiro texto' },
        { key: 'checkout.receivedBodySecond', label: 'Segundo texto' },
        { key: 'checkout.keepShopping', label: 'Botão para continuar a comprar' },
      ]),
    ],
  },
  {
    id: 'pagamento',
    title: 'Pagamento confirmado',
    where: 'A página que o cliente vê depois de pagar pelo link do email.',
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
      ...inPart({ title: 'O formulário' }, [
        { key: 'contact.eyebrow', label: 'Linha pequena por cima do título' },
        { key: 'contact.title', label: 'Título' },
        { key: 'contact.name', label: 'Por cima da caixa do nome' },
        { key: 'contact.email', label: 'Por cima da caixa do email' },
        { key: 'contact.message', label: 'Por cima da caixa da mensagem' },
        { key: 'contact.send', label: 'Botão de enviar' },
        { key: 'contact.sending', label: 'O mesmo botão, enquanto envia' },
      ]),
      ...inPart({ title: 'Ao lado do formulário' }, [
        { key: 'contact.findUs', label: 'Título' },
        { key: 'contact.replyTime', label: 'Quanto tempo demoram a responder' },
      ]),
      ...inPart({ title: 'Depois de enviar' }, [
        { key: 'contact.sentToast', label: 'Mensagem rápida no canto do ecrã' },
        { key: 'contact.sentEyebrow', label: 'Linha pequena por cima do título' },
        { key: 'contact.sentTitle', label: 'Título' },
        { key: 'contact.sentBody', label: 'Texto' },
        { key: 'contact.sendAnother', label: 'Botão para enviar outra mensagem' },
      ]),
      ...inPart({ title: 'Avisos de erro', hint: 'O que aparece quando a mensagem não pode ser enviada.' }, [
        { key: 'contact.errorRequired', label: 'Faltam caixas por preencher' },
        { key: 'contact.errorEmail', label: 'O email está mal escrito' },
        { key: 'contact.errorTooFast', label: 'Enviou depressa demais (proteção contra spam)' },
        { key: 'contact.errorTooMany', label: 'Tentou enviar vezes demais seguidas' },
        { key: 'contact.errorRejected', label: 'A proteção contra spam não deixou passar' },
        { key: 'contact.sendError', label: 'Não foi possível enviar' },
      ]),
    ],
  },
  {
    id: 'onde-estamos',
    title: 'Onde estamos',
    where:
      'A página dos mercados e lojas. A imagem dos mercados do mês e as lojas em si mudam-se em Localizações.',
    fields: [
      { key: 'whereToFind.eyebrow', label: 'Linha pequena por cima do título' },
      { key: 'whereToFind.title', label: 'Título' },
      { key: 'whereToFind.marketsTitle', label: 'Título por cima da imagem dos mercados do mês' },
      { key: 'whereToFind.storesTitle', label: 'Título por cima da lista das lojas' },
      { key: 'whereToFind.empty', label: 'Quando ainda não há lojas na lista' },
      { key: 'whereToFind.viewMap', label: 'Link para o mapa, em cada local' },
      { key: 'whereToFind.shopNote', label: 'Frase por cima do botão para a Loja' },
      { key: 'whereToFind.shopLink', label: 'Botão para a Loja' },
    ],
  },
  {
    id: 'redes',
    title: 'Redes sociais e email',
    where: 'O Instagram, o Facebook e o email, no rodapé, em Contactos e no ecrã Em Breve.',
    scope: 'shared',
    fields: [
      ...inPart({ title: 'Instagram' }, [
        { key: 'social.instagramLabel', label: 'Nome que aparece' },
        { key: 'social.instagramHandle', label: 'Nome da conta (aparece em Contactos)' },
        { key: 'social.instagramUrl', label: 'Endereço da página (o link)' },
      ]),
      ...inPart({ title: 'Facebook' }, [
        { key: 'social.facebookLabel', label: 'Nome que aparece' },
        { key: 'social.facebookHandle', label: 'Nome da página (aparece em Contactos)' },
        { key: 'social.facebookUrl', label: 'Endereço da página (o link)' },
      ]),
      ...inPart({ title: 'Email' }, [
        { key: 'social.emailLabel', label: 'Nome que aparece' },
        { key: 'social.email', label: 'Endereço de email' },
      ]),
    ],
  },
  {
    id: 'sobre-botoes',
    title: 'Botão',
    where: 'O botão que aparece no canto, depois da primeira secção.',
    fields: [{ key: 'about.backToTop', label: 'Botão de voltar ao topo' }],
  },
  {
    id: 'em-breve',
    title: 'Em Breve e pausa',
    where:
      'Os ecrãs que aparecem quando pões o site em «Em breve» ou em pausa, nas Definições. O título e a mensagem da pausa mudam-se nas Definições; os textos do «Em breve» também se podem mudar lá, ao lado do botão que o liga.',
    fields: [
      ...inPart({ title: 'Ecrã «Em breve»' }, [
        { key: 'comingSoon.title', label: 'Título' },
        { key: 'comingSoon.body', label: 'Primeira frase' },
        { key: 'comingSoon.bodySecond', label: 'Segunda frase' },
      ]),
      ...inPart({ title: 'Ecrã de pausa' }, [{ key: 'paused.eyebrow', label: 'Linha pequena por cima do título' }]),
    ],
  },
  {
    id: 'cookies',
    title: 'Aviso de cookies',
    where: 'O aviso que aparece em baixo na primeira visita ao site.',
    fields: [
      { key: 'cookies.text', label: 'Texto do aviso' },
      { key: 'cookies.accept', label: 'Botão que fecha o aviso' },
      { key: 'cookies.more', label: 'Link para a parte dos cookies na Política de privacidade' },
    ],
  },
  {
    id: 'dados-loja',
    title: 'Dados da loja',
    where:
      'Quem vende: aparece nos Termos e condições e na Política de privacidade, onde estão {empresa}, {nif} e {morada}. É o mesmo nas duas línguas.',
    scope: 'shared',
    fields: [
      { key: 'business.name', label: 'Nome ou empresa', help: 'O teu nome completo, se vendes em nome próprio, ou o nome da empresa.' },
      { key: 'business.nif', label: 'NIF' },
      { key: 'business.address', label: 'Morada' },
    ],
  },
  {
    id: 'termos',
    title: 'Termos e condições',
    where:
      'A página dos Termos e condições, com link no rodapé e por baixo do botão de fazer o pedido. Está escondida por agora: o texto guarda-se, mas a página e os links não aparecem no site.',
    fields: [
      ...inPart({ title: 'Topo da página' }, [
        { key: 'terms.title', label: 'Título' },
        { key: 'terms.updated', label: 'Data da última atualização', help: 'Muda-a sempre que mudares estes termos.' },
        { key: 'terms.intro', label: 'Frase de abertura' },
      ]),
      ...inPart(
        {
          title: 'Secções',
          hint: 'Cada secção tem um título e um texto. No texto, uma linha em branco começa um parágrafo novo, e as linhas que começam por «- » ou «1. » formam uma lista.',
        },
        [
          { key: 'terms.whoTitle', label: '1. Título' },
          { key: 'terms.whoBody', label: '1. Texto' },
          { key: 'terms.piecesTitle', label: '2. Título' },
          { key: 'terms.piecesBody', label: '2. Texto' },
          { key: 'terms.ordersTitle', label: '3. Título' },
          { key: 'terms.ordersBody', label: '3. Texto' },
          { key: 'terms.pricesTitle', label: '4. Título' },
          { key: 'terms.pricesBody', label: '4. Texto' },
          { key: 'terms.shippingTitle', label: '5. Título' },
          { key: 'terms.shippingBody', label: '5. Texto' },
          { key: 'terms.withdrawTitle', label: '6. Título' },
          { key: 'terms.withdrawBody', label: '6. Texto' },
          { key: 'terms.guaranteeTitle', label: '7. Título' },
          { key: 'terms.guaranteeBody', label: '7. Texto' },
          { key: 'terms.complaintsTitle', label: '8. Título' },
          { key: 'terms.complaintsBody', label: '8. Texto' },
          { key: 'terms.lawTitle', label: '9. Título' },
          { key: 'terms.lawBody', label: '9. Texto' },
        ]
      ),
    ],
  },
  {
    id: 'lavagem',
    title: 'Instruções de lavagem',
    where: 'A página de como lavar as peças, com link no rodapé.',
    fields: [
      { key: 'care.title', label: 'Título' },
      {
        key: 'care.body',
        label: 'Texto',
        rows: 14,
        help: 'Uma linha em branco começa um parágrafo novo. As linhas seguidas que começam por «1. », «2. »… formam uma lista numerada; as que começam por «- », uma lista.',
      },
    ],
  },
  {
    id: 'privacidade',
    title: 'Política de privacidade',
    where:
      'A página da Política de privacidade, com link no rodapé, no aviso de cookies e por baixo do botão de fazer o pedido. O nome, o NIF e a morada mudam-se em Termos e condições → Dados da loja.',
    fields: [
      ...inPart({ title: 'Topo da página' }, [
        { key: 'privacy.title', label: 'Título' },
        { key: 'privacy.updated', label: 'Data da última atualização', help: 'Muda-a sempre que mudares esta política.' },
        { key: 'privacy.intro', label: 'Frase de abertura' },
      ]),
      ...inPart(
        {
          title: 'Secções',
          hint: 'Cada secção tem um título e um texto. No texto, uma linha em branco começa um parágrafo novo, e as linhas que começam por «- » ou «1. » formam uma lista.',
        },
        [
          { key: 'privacy.whoTitle', label: '1. Título' },
          { key: 'privacy.whoBody', label: '1. Texto' },
          { key: 'privacy.dataTitle', label: '2. Título' },
          { key: 'privacy.dataBody', label: '2. Texto' },
          { key: 'privacy.useTitle', label: '3. Título' },
          { key: 'privacy.useBody', label: '3. Texto' },
          { key: 'privacy.shareTitle', label: '4. Título' },
          { key: 'privacy.shareBody', label: '4. Texto' },
          { key: 'privacy.keepTitle', label: '5. Título' },
          { key: 'privacy.keepBody', label: '5. Texto' },
          { key: 'privacy.rightsTitle', label: '6. Título' },
          { key: 'privacy.rightsBody', label: '6. Texto' },
          { key: 'privacy.cookiesTitle', label: '7. Título (o link do aviso de cookies vem para aqui)' },
          { key: 'privacy.cookiesBody', label: '7. Texto' },
          { key: 'privacy.changesTitle', label: '8. Título' },
          { key: 'privacy.changesBody', label: '8. Texto' },
        ]
      ),
    ],
  },
  {
    id: 'pesquisa',
    title: 'Google e separadores',
    where:
      'O título que aparece no separador do browser e a descrição que o Google mostra nos resultados de pesquisa. As páginas sem título próprio usam o do site.',
    fields: [
      ...inPart({ title: 'O site em geral' }, [
        { key: 'meta.siteTitle', label: 'Título (página inicial e páginas sem título próprio)' },
        { key: 'meta.siteDescription', label: 'Descrição no Google' },
        { key: 'meta.brand', label: 'Nome da marca no fim do título de cada peça e coleção («Necessaire | Já Fui Ecobags»)' },
      ]),
      ...inPart({ title: 'Loja' }, [
        { key: 'meta.shopTitle', label: 'Título' },
        { key: 'meta.shopDescription', label: 'Descrição no Google' },
      ]),
      ...inPart({ title: 'Sobre nós' }, [
        { key: 'meta.aboutTitle', label: 'Título' },
        { key: 'meta.aboutDescription', label: 'Descrição no Google' },
      ]),
      ...inPart({ title: 'Como funciona' }, [
        { key: 'meta.howItWorksTitle', label: 'Título' },
        { key: 'meta.howItWorksDescription', label: 'Descrição no Google' },
      ]),
      ...inPart({ title: 'Onde estamos' }, [
        { key: 'meta.whereToFindTitle', label: 'Título' },
        { key: 'meta.whereToFindDescription', label: 'Descrição no Google' },
      ]),
      ...inPart({ title: 'Contactos' }, [
        { key: 'meta.contactTitle', label: 'Título' },
        { key: 'meta.contactDescription', label: 'Descrição no Google' },
      ]),
      ...inPart({ title: 'Outras páginas' }, [
        { key: 'meta.cartTitle', label: 'Cesto: título' },
        { key: 'meta.checkoutTitle', label: 'Checkout: título' },
        { key: 'meta.wishlistTitle', label: 'Favoritos: título' },
        { key: 'meta.orderConfirmedTitle', label: 'Pagamento confirmado: título' },
        { key: 'meta.comingSoonTitle', label: 'Em Breve: título' },
        { key: 'meta.termsTitle', label: 'Termos e condições: título' },
        { key: 'meta.privacyTitle', label: 'Política de privacidade: título' },
        { key: 'meta.careTitle', label: 'Instruções de lavagem: título' },
        { key: 'meta.careDescription', label: 'Instruções de lavagem: descrição no Google' },
      ]),
    ],
  },
  {
    id: 'emails',
    title: 'Emails aos clientes',
    where:
      'Todos os textos dos emails que os clientes recebem, um email por caixa. As duas primeiras caixas têm o que aparece em todos eles.',
    scope: 'email',
    fields: [
      ...inPart({ title: 'Em todos os emails: topo e fundo' }, [
        { key: 'email.brand', label: 'Nome da marca (aparece no lugar do logótipo quando o email não mostra imagens)' },
        { key: 'email.orderNumber', label: 'Número do pedido, por baixo do título' },
        { key: 'email.greeting', label: 'Cumprimento ao cliente («Olá …»)' },
        { key: 'email.footer', label: 'Frase no fundo do email' },
      ]),
      ...inPart(
        {
          title: 'Em todos os emails: lista das peças',
          hint: 'A meio de cada email vai a lista das peças da encomenda, com o preço de cada uma e o total. Estes são os nomes por cima das colunas e das linhas de baixo.',
        },
        [
          { key: 'email.item', label: 'Por cima da coluna com o nome da peça' },
          { key: 'email.quantity', label: 'Por cima da coluna da quantidade' },
          { key: 'email.price', label: 'Por cima da coluna do preço' },
          { key: 'email.subtotal', label: 'Linha do subtotal' },
          { key: 'email.discount', label: 'Linha do desconto' },
          { key: 'email.shipping', label: 'Linha do envio' },
          { key: 'email.total', label: 'Linha do total' },
        ]
      ),
      ...inPart(
        {
          title: 'Em todos os emails: entrega em mãos',
          hint: 'Nas encomendas de entrega em mãos, os emails mostram por baixo da mensagem o mercado que o cliente escolheu no checkout (o que tens em Localizações).',
        },
        [
          { key: 'email.pickupPlace', label: 'Título por cima do mercado' },
          { key: 'email.pickupArranged', label: 'Em vez do mercado, quando nenhuma das datas dava jeito ao cliente' },
        ]
      ),
      ...inPart({ title: '1. Pedido recebido', hint: 'Sai quando o cliente faz o pedido.' }, [
        { key: 'email.pendingSubject', label: EMAIL_SUBJECT },
        { key: 'email.pendingTitle', label: EMAIL_TITLE },
        { key: 'email.pendingMessage', label: EMAIL_MESSAGE },
        { key: 'email.pendingClosing', label: EMAIL_CLOSING },
      ]),
      ...inPart({ title: '2. Pedido aprovado', hint: 'Sai quando aprovas o pedido. Leva o botão e o link para pagar.' }, [
        { key: 'email.approvedSubject', label: EMAIL_SUBJECT },
        { key: 'email.approvedTitle', label: EMAIL_TITLE },
        { key: 'email.approvedMessage', label: EMAIL_MESSAGE },
        { key: 'email.approvedButton', label: 'Botão de pagar' },
        { key: 'email.approvedMethods', label: 'Frase por baixo do botão (as formas de pagamento)' },
        { key: 'email.approvedFallback', label: 'Frase antes do link de pagamento (para quando o botão não funciona)' },
        {
          key: 'email.changesTitle',
          label: 'Título das alterações ao pedido',
          help: 'Só aparece quando tiras ou trocas peças de uma encomenda antes de a aprovares: uma frase por peça, por baixo da mensagem.',
        },
        { key: 'email.changeRemoved', label: 'Frase de uma peça que tiraste do pedido' },
        { key: 'email.changeReplaced', label: 'Frase de uma peça que trocaste por outra' },
      ]),
      ...inPart(
        {
          title: '3. Pedido recusado ou cancelado',
          hint: 'Sai quando recusas um pedido ou cancelas uma encomenda. Se já estava paga, leva também uma das duas frases do reembolso.',
        },
        [
          { key: 'email.declinedSubject', label: EMAIL_SUBJECT },
          { key: 'email.declinedTitle', label: EMAIL_TITLE },
          { key: 'email.declinedMessage', label: EMAIL_MESSAGE },
          { key: 'email.refundedSumUp', label: 'Frase do reembolso, quando o cliente pagou pelo link (SumUp)' },
          { key: 'email.refundedManual', label: 'Frase da devolução do dinheiro, quando pagou de outra forma (MB Way, dinheiro...)' },
          { key: 'email.declinedClosing', label: EMAIL_CLOSING },
        ]
      ),
      ...inPart(
        {
          title: '4. Pedido cancelado por falta de pagamento',
          hint: `Sai em vez do email 3 quando cancelas uma encomenda cujas ${PAYMENT_WINDOW_HOURS} horas para pagar já passaram. A última frase é a do email 3.`,
        },
        [
          { key: 'email.expiredSubject', label: EMAIL_SUBJECT },
          { key: 'email.expiredTitle', label: EMAIL_TITLE },
          { key: 'email.expiredMessage', label: EMAIL_MESSAGE },
        ]
      ),
      ...inPart({ title: '5. Pagamento recebido', hint: 'Sai quando passas uma encomenda paga a «Em processamento».' }, [
        { key: 'email.processingSubject', label: EMAIL_SUBJECT },
        { key: 'email.processingTitle', label: EMAIL_TITLE },
        { key: 'email.processingMessage', label: EMAIL_MESSAGE },
        { key: 'email.processingClosing', label: EMAIL_CLOSING },
      ]),
      ...inPart(
        { title: '6. Encomenda enviada ou entregue', hint: 'Sai quando marcas a encomenda como enviada (por correio) ou entregue (em mãos).' },
        [
          { key: 'email.sentSubject', label: EMAIL_SUBJECT },
          { key: 'email.sentTitleMail', label: 'Título, quando foi enviada por correio' },
          { key: 'email.sentTitlePickup', label: 'Título, quando foi entregue em mãos' },
          { key: 'email.sentMessageMail', label: 'Mensagem, quando foi enviada por correio (logo a seguir ao «Olá …»)' },
          { key: 'email.sentMessage', label: 'Mensagem, quando foi entregue em mãos (logo a seguir ao «Olá …»)' },
          {
            key: 'email.sentTracking',
            label: 'Frase com o número de seguimento (por baixo da mensagem)',
            help: 'Só vai no email quando escreves o número de seguimento ao marcar a encomenda como enviada. O número aparece a negrito.',
          },
          { key: 'email.sentTrackingSite', label: 'Palavras do link para seguir o envio (o {site} da frase de cima)' },
          {
            key: 'email.sentTrackingUrl',
            label: 'Endereço do link para seguir o envio',
            help: 'A página que o link abre. Tem de começar por https://',
          },
          { key: 'email.sentClosing', label: EMAIL_CLOSING },
        ]
      ),
      ...inPart({ title: '7. Encomenda devolvida', hint: 'Sai quando marcas uma encomenda enviada como devolvida.' }, [
        { key: 'email.returnedSubject', label: EMAIL_SUBJECT },
        { key: 'email.returnedTitle', label: EMAIL_TITLE },
        { key: 'email.returnedMessage', label: EMAIL_MESSAGE },
        { key: 'email.returnedClosing', label: EMAIL_CLOSING },
      ]),
    ],
  },
]

/**
 * What a Textos subpage shows, in order: a TEXT_GROUPS id, or one of the
 * editors of their own (the front page's photographs, Sobre's sections,
 * Como Funciona's steps).
 */
export type TextBlock = string

/** The editors that are not a list of texts. */
export const TEXT_EDITORS = ['inicial-fotos', 'sobre', 'como-funciona'] as const

/** One subpage of Textos, at /admin/content/<slug>: one page of the site, or one kind of text. */
export interface TextPage {
  slug: string
  title: string
  /** One line on its card in the list: what she will find there. */
  summary: string
  /** The heading it is listed under. */
  area: 'site' | 'everywhere' | 'other'
  blocks: TextBlock[]
}

export const TEXT_AREAS: { id: TextPage['area']; title: string }[] = [
  { id: 'site', title: 'Páginas do site' },
  { id: 'everywhere', title: 'Em todas as páginas' },
  { id: 'other', title: 'Emails e outros' },
]

export const TEXT_PAGES: TextPage[] = [
  {
    slug: 'pagina-inicial',
    title: 'Página Inicial',
    summary: 'O título grande, as frases e as fotografias da entrada do site.',
    area: 'site',
    blocks: ['inicial', 'inicial-fotos'],
  },
  {
    slug: 'loja',
    title: 'Loja',
    summary: 'A pesquisa, o filtro por tipo e os títulos das coleções.',
    area: 'site',
    blocks: ['loja'],
  },
  {
    slug: 'peca',
    title: 'Página de uma peça',
    summary: 'Os botões e as mensagens da página de cada peça, e o que aparece quando já foi vendida.',
    area: 'site',
    blocks: ['produto', 'vendida'],
  },
  {
    slug: 'sobre',
    title: 'Sobre nós',
    summary: 'As seis secções da vossa história: títulos, textos e fotografias.',
    area: 'site',
    blocks: ['sobre', 'sobre-botoes'],
  },
  {
    slug: 'como-funciona',
    title: 'Como funciona',
    summary: 'Os passos do processo de compra.',
    area: 'site',
    blocks: ['como-funciona'],
  },
  {
    slug: 'onde-estamos',
    title: 'Onde estamos',
    summary: 'Os títulos da página dos mercados do mês e das lojas de revenda.',
    area: 'site',
    blocks: ['onde-estamos'],
  },
  {
    slug: 'contactos',
    title: 'Contactos',
    summary: 'O formulário de contacto, o que aparece depois de enviar e os avisos de erro.',
    area: 'site',
    blocks: ['contactos'],
  },
  {
    slug: 'favoritos',
    title: 'Favoritos',
    summary: 'A página das peças guardadas com o coração.',
    area: 'site',
    blocks: ['favoritos'],
  },
  {
    slug: 'cesto',
    title: 'Cesto',
    summary: 'O cesto que abre de lado, com a nota sobre o pagamento.',
    area: 'site',
    blocks: ['cesto'],
  },
  {
    slug: 'checkout',
    title: 'Checkout e pagamento',
    summary: 'O formulário da encomenda, o resumo, o cupão, o pedido recebido e o pagamento confirmado.',
    area: 'site',
    blocks: ['checkout', 'pedido', 'pagamento'],
  },
  {
    slug: 'termos',
    title: 'Termos e condições',
    summary: 'A página dos termos da loja, e o nome, o NIF e a morada de quem vende.',
    area: 'site',
    blocks: ['dados-loja', 'termos'],
  },
  {
    slug: 'privacidade',
    title: 'Política de privacidade',
    summary: 'A página que explica que dados a loja guarda e porquê, e os cookies.',
    area: 'site',
    blocks: ['privacidade'],
  },
  {
    slug: 'instrucoes-de-lavagem',
    title: 'Instruções de lavagem',
    summary: 'A página de como lavar e cuidar das peças, com link no rodapé.',
    area: 'site',
    blocks: ['lavagem'],
  },
  {
    slug: 'menu-e-rodape',
    title: 'Menu e rodapé',
    summary: 'A faixa no topo, os nomes das páginas no menu, a frase no fundo de todas as páginas e os links do rodapé.',
    area: 'everywhere',
    blocks: ['aviso', 'menu', 'rodape'],
  },
  {
    slug: 'redes',
    title: 'Redes sociais e email',
    summary: 'O Instagram, o Facebook e o email que aparecem no site.',
    area: 'everywhere',
    blocks: ['redes'],
  },
  {
    slug: 'cookies',
    title: 'Aviso de cookies',
    summary: 'O aviso da primeira visita, o botão que o fecha e o link para a privacidade.',
    area: 'everywhere',
    blocks: ['cookies'],
  },
  {
    slug: 'emails',
    title: 'Emails aos clientes',
    summary: 'Todos os textos de cada email, em português e em inglês: o assunto, o título, a mensagem e as outras frases.',
    area: 'other',
    blocks: ['emails'],
  },
  {
    slug: 'google',
    title: 'Google e separadores',
    summary: 'O título no separador do browser e a descrição que o Google mostra, de cada página.',
    area: 'other',
    blocks: ['pesquisa'],
  },
  {
    slug: 'em-breve',
    title: 'Em Breve e pausa',
    summary: 'Os ecrãs que aparecem quando o site está em «Em breve» ou em pausa.',
    area: 'other',
    blocks: ['em-breve'],
  },
  {
    slug: 'nao-existe',
    title: 'Página que não existe',
    summary: 'O que aparece a quem abre um link errado.',
    area: 'other',
    blocks: ['nao-existe'],
  },
]

export function textPage(slug: string): TextPage | undefined {
  return TEXT_PAGES.find((p) => p.slug === slug)
}
