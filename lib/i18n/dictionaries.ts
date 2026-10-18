export const LOCALES = ['pt', 'en'] as const
export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'pt'
export const LOCALE_COOKIE = 'jafui-locale'

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
}

/** One of the statements the front page's green frame holds while it scrolls. */
export interface HomeStatement {
  /** Set above the statement at the same size, as its heading. */
  title?: string
  /** The statement's first line, before the body. */
  lead?: string
  /** A line break starts a new line. */
  body: string
  /** A figure set very large beside the statement, as in "100%". */
  stat?: string
}

/**
 * Portuguese is the source of truth — `Dictionary` is derived from it, so
 * adding a key here forces the English file to define it too.
 *
 * Only interface copy lives here. Content the client writes in the backoffice
 * (products, Sobre, Como Funciona, emails) stays Portuguese, since translating
 * it would mean her maintaining everything twice.
 */
const pt = {
  nav: {
    shop: 'Loja',
    about: 'Sobre',
    howItWorks: 'Como Funciona',
    whereToFind: 'Onde Estamos',
    contact: 'Contactos',
    openMenu: 'Abrir menu',
    openCart: 'Abrir cesto',
    wishlist: 'Favoritos',
    home: 'Já Fui, página inicial',
  },
  cart: {
    title: 'O Teu Cesto',
    titleWithCount: 'O Teu Cesto ({count})',
    empty: 'O teu cesto está vazio',
    emptyLong: 'Ainda não tens nada aqui.',
    summary: 'Resumo',
    emptyLabel: 'Vazio',
    subtotal: 'Subtotal',
    total: 'Total',
    viewCart: 'Ver Cesto',
    checkout: 'Finalizar Compra',
    continueShopping: 'Continuar a Comprar',
    processNote: 'Submetes o pedido sem pagamento imediato. Verificamos o stock no atelier e enviamos-te um email com os detalhes de pagamento.',
    processLink: 'Como funciona',
    remove: 'Remover',
    close: 'Fechar o cesto',
    decrease: 'Diminuir quantidade',
    increase: 'Aumentar quantidade',
  },
  product: {
    addToCart: 'Adicionar ao Cesto',
    addedToCart: 'Adicionado ao cesto',
    outOfStock: 'Esgotado',
    backToShop: 'Voltar à loja',
    noImage: 'Sem imagem',
    morePhotos: 'Mais fotos do produto',
    saveToWishlist: 'Guardar nos favoritos',
    removeFromWishlist: 'Remover dos favoritos',
    savedToWishlist: 'Guardado nos favoritos',
    removedFromWishlist: 'Removido dos favoritos',
    craftNote:
      'Cada peça é única, feita de tecidos reutilizados. Pequenas variações na cor e textura fazem parte do encanto.',
    close: 'Fechar',
    prevImage: 'Imagem anterior',
    nextImage: 'Próxima imagem',
    collectionProducts: 'Produtos desta coleção',
  },
  wishlist: {
    savedLabel: 'Itens guardados',
    title: 'Favoritos',
    empty: 'Ainda não guardaste nada.',
    explore: 'Explorar Loja',
    movedToCart: 'Movido para o cesto',
    addToCart: 'Adicionar ao Cesto',
  },
  footer: {
    tagline:
      'Malas artesanais feitas de sofás, cortinas e tecidos reutilizados. Feitas com amor no Porto.',
    navigate: 'Navegar',
    follow: 'Seguir',
    rights: 'Porto',
  },
  shop: {
    seeCollection: 'Ver toda a coleção',
    looseTitle: 'Outras peças',
    all: 'Todos',
    productTypes: 'Tipo',
    tags: 'Tags',
    clearFilters: 'Limpar filtros',
    search: 'Pesquisar artigos...',
    noResults: 'Nenhum produto encontrado',
    clearSearch: 'Limpar pesquisa',
    priceFrom: 'desde',
    collectionsTitle: 'Coleções',
    allProducts: 'Todos os produtos',
    oneProduct: 'produto',
    manyProducts: 'produtos',
  },
  home: {
    eyebrow: 'Portugal · Artesanal · Upcycling',
    tagline: 'Damos uma nova vida aos tecidos.',
    taglineSecond: 'Peças únicas e com história.',
    /* The hero caption. Read as a bilingual pair rather than through the
       switcher, so both dictionaries are rendered together there. */
    newArrival: 'Novo Lançamento',
    /* The green frame under the hero, one statement at a time. Worded as
       the Sobre page words them. */
    story: [
      {
        body: 'Transformamos o que seria lixo em tesouros únicos com história e design próprio.\nCada peça carrega a memória do tecido de onde veio (um sofá, uma cortina, um lençol) e ganha uma função nova.',
      },
      {
        title: 'De onde vêm os Tecidos?',
        lead: 'Indústria Têxtil',
        body: 'Maioritariamente trabalhamos com tecidos de sofás e lençóis, provenientes de retalhos e sobras da indústria têxtil.',
      },
      {
        body: 'Cada peça é absolutamente única. Não há duas iguais porque trabalhamos com o que vai aparecendo, materiais com memórias, misturados com o nosso toque e design pessoal.',
        stat: '100%',
      },
    ] as HomeStatement[],
  },
  checkout: {
    eyebrow: 'Quase lá',
    title: 'Checkout',
    subtitle: 'Preenche os teus dados para finalizar o pedido.',
    emptyTitle: 'Checkout',
    emptyBody: 'O teu cesto está vazio.',
    shopNow: 'Comprar Agora',
    contactDetails: 'Dados de Contacto',
    firstName: 'Nome',
    lastName: 'Apelido',
    email: 'Email',
    phone: 'Telefone',
    optional: '(opcional)',
    shippingMethod: 'Método de Envio',
    mailLabel: 'Envio por Correio',
    mailDesc: 'Enviamos para a tua morada',
    pickupLabel: 'Entrega em Mãos',
    pickupDesc: 'Mercados e feiras, Zona Porto',
    toBeCalculated: 'A calcular',
    free: 'Grátis',
    pickupNoteTitle: 'Como funciona:',
    pickupNote:
      'Após confirmarmos o teu pedido, iremos contactar-te para combinar o local e data de entrega num mercado ou feira na zona do Porto.',
    estimateTitle: 'Estimativa de envio:',
    estimateNote:
      'Calculada com base no peso total ({weight}, embalagem incluída). O valor final é confirmado por nós antes do pagamento.',
    overweightTitle: 'Envio a calcular:',
    overweightNote:
      'A tua encomenda excede o peso das tarifas automáticas. Iremos calcular o custo exacto e enviar-te por email antes do pagamento.',
    address: 'Morada de Entrega',
    addressLine: 'Morada',
    city: 'Cidade',
    postalCode: 'Código Postal',
    notes: 'Notas',
    notesPlaceholder: 'Alguma indicação especial sobre a encomenda?',
    paymentTitle: 'Sobre o pagamento',
    paymentNote:
      'O pagamento é tratado após analisarmos e aprovarmos o teu pedido. Receberás um email com todos os detalhes de pagamento.',
    submit: 'Fazer Pedido',
    submitting: 'A enviar pedido...',
    orderSummary: 'Resumo do Pedido',
    subtotal: 'Subtotal',
    shipping: 'Envio',
    discount: 'Desconto',
    total: 'Total',
    shippingEstimated: 'envio estimado',
    shippingPending: '+ envio a calcular',
    coupon: 'Cupão',
    couponPlaceholder: 'Código',
    couponApply: 'Aplicar',
    couponRemove: 'Remover',
    couponEmpty: 'Introduz um código.',
    couponError: 'Não foi possível validar o cupão.',
    selectShipping: 'Seleciona um método de envio.',
    genericError: 'Algo correu mal. Tenta novamente.',
    connectionError: 'Erro de ligação. Tenta novamente.',
    thanks: 'Obrigado',
    received: 'Pedido Recebido',
    reference: 'Referência',
    receivedBody: 'Recebemos o teu pedido e iremos analisá-lo em breve.',
    receivedBodySecond: 'Receberás um email de confirmação com os próximos passos.',
    keepShopping: 'Continuar a Comprar',
  },
  orderConfirmed: {
    eyebrow: 'Pagamento recebido',
    title: 'Obrigada!',
    body:
      'O teu pagamento foi processado com sucesso. Vais receber um email de confirmação em breve com os detalhes da tua encomenda e informações de entrega.',
    cta: 'Continuar a Explorar',
  },
  contact: {
    eyebrow: 'Fala Connosco',
    title: 'Contactos',
    name: 'Nome',
    email: 'Email',
    message: 'Mensagem',
    send: 'Enviar Mensagem',
    sending: 'A enviar...',
    sentToast: 'Mensagem enviada!',
    sendError: 'Erro ao enviar mensagem.',
    sentEyebrow: 'Obrigado',
    sentTitle: 'Mensagem enviada!',
    sentBody: 'Recebemos a tua mensagem e responderemos o mais brevemente possível.',
    sendAnother: 'Enviar outra mensagem',
    findUs: 'Encontra-nos',
    replyTime: 'Respondemos normalmente em 24-48 horas úteis.',
  },
  whereToFind: {
    eyebrow: 'Encontra-nos pessoalmente',
    title: 'Onde Estamos',
    empty: 'Ainda sem localizações. Volta em breve.',
  },
  comingSoon: {
    title: 'Em Breve',
    body: 'Estamos a preparar algo especial.',
    bodySecond: 'Segue-nos para saber quando abrimos.',
  },
  cookies: {
    label: 'Aviso de cookies',
    text:
      'Utilizamos cookies essenciais para o funcionamento da loja. Ao continuar, aceita o uso de cookies de acordo com a nossa política de privacidade.',
    accept: 'Aceitar',
    decline: 'Recusar',
  },
  common: {
    language: 'Idioma',
  },
}

/**
 * Derived from the Portuguese file (without `as const`, so values widen to
 * `string`). Adding a key to `pt` makes the English object fail to compile
 * until it's translated too.
 */
export type Dictionary = typeof pt

const en: Dictionary = {
  nav: {
    shop: 'Shop',
    about: 'About',
    howItWorks: 'How It Works',
    whereToFind: 'Where We Are',
    contact: 'Contact',
    openMenu: 'Open menu',
    openCart: 'Open basket',
    wishlist: 'Wishlist',
    home: 'Já Fui, home',
  },
  cart: {
    title: 'Your Basket',
    titleWithCount: 'Your Basket ({count})',
    empty: 'Your basket is empty',
    emptyLong: 'Nothing here yet.',
    summary: 'Summary',
    emptyLabel: 'Empty',
    subtotal: 'Subtotal',
    total: 'Total',
    viewCart: 'View Basket',
    checkout: 'Checkout',
    continueShopping: 'Continue Shopping',
    processNote: 'You place the order with no immediate payment. We check stock at the atelier and email you the payment details.',
    processLink: 'How it works',
    remove: 'Remove',
    close: 'Close the basket',
    decrease: 'Decrease quantity',
    increase: 'Increase quantity',
  },
  product: {
    addToCart: 'Add to Basket',
    addedToCart: 'Added to basket',
    outOfStock: 'Sold out',
    backToShop: 'Back to shop',
    noImage: 'No image',
    morePhotos: 'More product photos',
    saveToWishlist: 'Save to wishlist',
    removeFromWishlist: 'Remove from wishlist',
    savedToWishlist: 'Saved to wishlist',
    removedFromWishlist: 'Removed from wishlist',
    craftNote:
      'Every piece is one of a kind, made from reclaimed fabrics. Small variations in colour and texture are part of the charm.',
    close: 'Close',
    prevImage: 'Previous image',
    nextImage: 'Next image',
    collectionProducts: 'Products in this collection',
  },
  wishlist: {
    savedLabel: 'Saved items',
    title: 'Wishlist',
    empty: "You haven't saved anything yet.",
    explore: 'Explore Shop',
    movedToCart: 'Moved to basket',
    addToCart: 'Add to Basket',
  },
  footer: {
    tagline:
      'Handmade bags from sofas, curtains and reclaimed fabrics. Made with love in Porto.',
    navigate: 'Navigate',
    follow: 'Follow',
    rights: 'Porto',
  },
  shop: {
    seeCollection: 'See the whole collection',
    looseTitle: 'Other pieces',
    all: 'All',
    productTypes: 'Type',
    tags: 'Tags',
    clearFilters: 'Clear filters',
    search: 'Search items...',
    noResults: 'No products found',
    clearSearch: 'Clear search',
    priceFrom: 'from',
    collectionsTitle: 'Collections',
    allProducts: 'All products',
    oneProduct: 'product',
    manyProducts: 'products',
  },
  home: {
    eyebrow: 'Portugal · Handmade · Upcycled',
    tagline: 'We give fabrics a new life.',
    taglineSecond: 'Unique pieces, each with a history.',
    newArrival: 'New Arrival',
    story: [
      {
        body: 'We turn what would be waste into one-of-a-kind treasures, each with its own story and design.\nEvery piece carries the memory of the fabric it came from (a sofa, a curtain, a bedsheet) and takes on a new purpose.',
      },
      {
        title: 'Where do the fabrics come from?',
        lead: 'The textile industry',
        body: 'We mostly work with sofa and bedsheet fabrics, from offcuts and leftovers of the textile industry.',
      },
      {
        body: 'Every piece is truly one of a kind. No two are alike, because we work with whatever comes our way: materials with memories, mixed with our own touch and design.',
        stat: '100%',
      },
    ],
  },
  checkout: {
    eyebrow: 'Almost there',
    title: 'Checkout',
    subtitle: 'Fill in your details to complete your order.',
    emptyTitle: 'Checkout',
    emptyBody: 'Your basket is empty.',
    shopNow: 'Shop Now',
    contactDetails: 'Contact Details',
    firstName: 'First name',
    lastName: 'Last name',
    email: 'Email',
    phone: 'Phone',
    optional: '(optional)',
    shippingMethod: 'Delivery Method',
    mailLabel: 'Postal Delivery',
    mailDesc: 'We ship to your address',
    pickupLabel: 'Hand Delivery',
    pickupDesc: 'Markets and fairs, Porto area',
    toBeCalculated: 'To be calculated',
    free: 'Free',
    pickupNoteTitle: 'How it works:',
    pickupNote:
      'Once we confirm your order, we will contact you to arrange a place and date to hand it over at a market or fair in the Porto area.',
    estimateTitle: 'Shipping estimate:',
    estimateNote:
      'Based on the total weight ({weight}, packaging included). We confirm the final amount before payment.',
    overweightTitle: 'Shipping to be calculated:',
    overweightNote:
      'Your order exceeds our automatic rate brackets. We will work out the exact cost and email it to you before payment.',
    address: 'Delivery Address',
    addressLine: 'Address',
    city: 'City',
    postalCode: 'Postcode',
    notes: 'Notes',
    notesPlaceholder: 'Anything we should know about your order?',
    paymentTitle: 'About payment',
    paymentNote:
      'Payment is handled after we review and approve your order. You will receive an email with all the payment details.',
    submit: 'Place Order',
    submitting: 'Sending order...',
    orderSummary: 'Order Summary',
    subtotal: 'Subtotal',
    shipping: 'Shipping',
    discount: 'Discount',
    total: 'Total',
    shippingEstimated: 'estimated shipping',
    shippingPending: '+ shipping to be calculated',
    coupon: 'Coupon',
    couponPlaceholder: 'Code',
    couponApply: 'Apply',
    couponRemove: 'Remove',
    couponEmpty: 'Enter a code.',
    couponError: 'We could not validate that coupon.',
    selectShipping: 'Please choose a delivery method.',
    genericError: 'Something went wrong. Please try again.',
    connectionError: 'Connection error. Please try again.',
    thanks: 'Thank you',
    received: 'Order Received',
    reference: 'Reference',
    receivedBody: 'We have received your order and will review it shortly.',
    receivedBodySecond: 'You will get a confirmation email with the next steps.',
    keepShopping: 'Continue Shopping',
  },
  orderConfirmed: {
    eyebrow: 'Payment received',
    title: 'Thank you!',
    body:
      'Your payment went through successfully. You will receive a confirmation email shortly with your order details and delivery information.',
    cta: 'Keep Exploring',
  },
  contact: {
    eyebrow: 'Talk To Us',
    title: 'Contact',
    name: 'Name',
    email: 'Email',
    message: 'Message',
    send: 'Send Message',
    sending: 'Sending...',
    sentToast: 'Message sent!',
    sendError: 'Could not send your message.',
    sentEyebrow: 'Thank you',
    sentTitle: 'Message sent!',
    sentBody: 'We have received your message and will reply as soon as we can.',
    sendAnother: 'Send another message',
    findUs: 'Find us',
    replyTime: 'We usually reply within 24-48 working hours.',
  },
  whereToFind: {
    eyebrow: 'Find us in person',
    title: 'Where We Are',
    empty: 'No locations yet. Check back soon.',
  },
  comingSoon: {
    title: 'Coming Soon',
    body: 'We are preparing something special.',
    bodySecond: 'Follow us to know when we open.',
  },
  cookies: {
    label: 'Cookie notice',
    text:
      'We use essential cookies to run the shop. By continuing, you accept our use of cookies in line with our privacy policy.',
    accept: 'Accept',
    decline: 'Decline',
  },
  common: {
    language: 'Language',
  },
}

export const dictionaries: Record<Locale, Dictionary> = { pt, en }

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE]
}

/** Replaces {placeholders}: t.cart.titleWithCount → "Your Basket (3)". */
export function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in vars ? String(vars[key]) : match
  )
}
