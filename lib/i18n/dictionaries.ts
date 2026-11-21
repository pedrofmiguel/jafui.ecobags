export const LOCALES = ['pt', 'en'] as const
export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'pt'
export const LOCALE_COOKIE = 'jafui-locale'

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
}

/**
 * Portuguese is the source of truth — `Dictionary` is derived from it, so
 * adding a key here forces the English file to define it too.
 *
 * Only interface copy lives here, and these are its defaults: every text the
 * site shows can be changed per language in Textos (lib/text-fields.ts lists
 * them, lib/copy.ts applyCopy() folds her changes in). A text added here that
 * the site shows belongs in lib/text-fields.ts too, or she cannot change it.
 * Content she writes elsewhere in the backoffice (products, Sobre, Como
 * Funciona) has editors of its own.
 */
const pt = {
  nav: {
    shop: 'Loja',
    about: 'Sobre nós',
    howItWorks: 'Como Funciona',
    whereToFind: 'Onde Estamos',
    contact: 'Contactos',
    openMenu: 'Abrir menu',
    openCart: 'Abrir cesto',
    wishlist: 'Favoritos',
    home: 'Já Fui, página inicial',
    main: 'Navegação principal',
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
    checkout: 'Finalizar Compra',
    continueShopping: 'Continuar a Comprar',
    processNote: 'Não pagas já. Confirmamos a peça no atelier e enviamos-te um email com os detalhes de pagamento. A partir daí tens 48 horas para pagar.',
    processLink: 'Como funciona',
    remove: 'Remover',
    close: 'Fechar o cesto',
  },
  product: {
    addToCart: 'Adicionar ao Cesto',
    /* The same button once the piece is in the cart: each piece is one of a kind. */
    inCart: 'No cesto',
    outOfStock: 'Esgotado',
    /* Over a piece with nothing left, greyed out in the shop and on its page. */
    soldOut: 'Já fui, ups!',
    backToShop: 'Voltar à loja',
    noImage: 'Sem imagem',
    morePhotos: 'Mais fotos do produto',
    /* Heard by screen readers on a small photograph that takes the large place. */
    showPhoto: 'Mostrar fotografia',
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
    /** After "© 2026". */
    rights: 'Já Fui. Porto',
  },
  shop: {
    seeCollection: 'Ver toda a coleção',
    looseTitle: 'Outras peças',
    all: 'Todos',
    productTypes: 'Tipo',
    tags: 'Tags',
    clearFilters: 'Limpar filtros',
    search: 'Pesquisar peças',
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
    /* The front page opening. A line break in the title is a line of the
       headline. */
    hero: {
      title: 'Tecidos\ncom\nhistória.',
      cta: 'Ver a loja',
      scroll: 'Descer',
    },
    /* [name] is an image slot (cortina, sofa or tua), {words} are set
       muted, and a line break starts a new line. */
    statement: 'Já fui [cortina] cortina,\nsofá [sofa] e lençol.\nAgora sou [tua] tua.',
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
    /* The optional second address line. */
    addressLine2: 'Andar, porta',
    city: 'Cidade',
    postalCode: 'Código Postal',
    /* Shown by the browser when a Portuguese postal code is not 0000-000. */
    postalCodeFormat: 'Formato 0000-000',
    /* The same, abroad: {example} is a real postcode of that country. */
    postalCodeExample: 'Por exemplo: {example}',
    /* The postcode field, in the countries that call it something else. */
    zipCode: 'Código ZIP',
    pinCode: 'Código PIN',
    eircode: 'Eircode',
    /* The state or province field, by what the country calls it. */
    regionState: 'Estado',
    regionProvince: 'Província',
    regionPrefecture: 'Prefeitura',
    regionCounty: 'Condado',
    region: 'Região',
    country: 'País',
    /* On the hand delivery card when the country is not Portugal. */
    pickupPortugalOnly: 'Só em Portugal',
    unpricedTitle: 'Envio a orçamentar:',
    unpricedNote:
      'Ainda não temos uma tarifa automática para este destino. Calculamos o custo e enviamos-te por email antes do pagamento.',
    customsTitle: 'Alfândega:',
    customsNote:
      'Este envio passa uma fronteira aduaneira. No destino podem ser cobrados impostos ou taxas de importação, pagos por ti.',
    notes: 'Notas',
    notesPlaceholder: 'Alguma indicação especial sobre a encomenda?',
    paymentTitle: 'Sobre o pagamento',
    paymentNote:
      'Não pagas já: confirmamos o teu pedido no atelier e enviamos-te um email com os detalhes de pagamento. A partir daí tens 48 horas para pagar.',
    submit: 'Fazer Pedido',
    submitting: 'A enviar pedido...',
    orderSummary: 'Resumo do Pedido',
    subtotal: 'Subtotal',
    shipping: 'Envio',
    discount: 'Desconto',
    total: 'Total',
    shippingEstimated: 'envio estimado',
    /* Under the total before a shipping method is chosen; the total is then the pieces only. */
    shippingNotChosen: 'envio calculado depois de escolheres o método',
    shippingPending: '+ envio a calcular',
    coupon: 'Cupão',
    couponPlaceholder: 'Código',
    couponApply: 'Aplicar',
    couponRemove: 'Remover',
    couponEmpty: 'Introduz um código.',
    couponError: 'Não foi possível validar o cupão.',
    /* The coupon check's answers, chosen by the code the server returns. */
    couponApplied: 'Cupão aplicado — {amount} de desconto.',
    couponInvalid: 'Cupão inválido.',
    couponInactive: 'Este cupão já não está ativo.',
    couponExpired: 'Este cupão expirou.',
    couponUsedUp: 'Este cupão atingiu o limite de utilizações.',
    couponMinimum: 'Este cupão exige um mínimo de {min}.',
    selectShipping: 'Seleciona um método de envio.',
    genericError: 'Algo correu mal. Tenta novamente.',
    unavailableError: 'Uma das peças do teu cesto já não está disponível. Remove-a e tenta novamente.',
    addressError: 'A morada está incompleta. Confirma o código postal e os campos obrigatórios.',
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
    /* Why a message was refused, chosen by the code the server returns. */
    errorRejected: 'Não foi possível validar o pedido. Recarrega a página e tenta novamente.',
    errorTooMany: 'Demasiadas tentativas. Aguarda um momento.',
    errorTooFast: 'Submissão demasiado rápida. Tenta novamente.',
    errorRequired: 'Preenche todos os campos obrigatórios.',
    errorEmail: 'Email inválido.',
  },
  whereToFind: {
    eyebrow: 'Encontra-nos pessoalmente',
    title: 'Onde Estamos',
    empty: 'Ainda sem localizações. Volta em breve.',
    viewMap: 'Ver no mapa',
    shopNote: 'Não consegues vir a um mercado? Todas as peças estão também na loja online.',
    shopLink: 'Ver a loja',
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
    /* Heard by screen readers on a photograph that opens large. */
    enlargePhoto: 'Ver fotografia em grande',
  },
  about: {
    photos: 'Fotografias',
    previousPhoto: 'Fotografia anterior',
    nextPhoto: 'Fotografia seguinte',
    backToTop: 'Voltar ao topo',
  },
  /* A product link whose piece is gone: sold, withdrawn, or never there. */
  unavailable: {
    eyebrow: 'Peça indisponível',
    title: 'Esta peça já foi vendida',
    body: 'Cada peça é única. Esta já encontrou dono ou saiu da loja, mas há outras à tua espera.',
    shop: 'Ver a loja',
    similar: 'Peças semelhantes',
  },
  /* Any other address that does not exist. */
  notFound: {
    eyebrow: 'Página não encontrada',
    title: 'Esta página não existe',
    body: 'O endereço pode estar errado, ou a página já não existe.',
    shop: 'Ver a loja',
    home: 'Página inicial',
  },
  /* Where to find her, as the footer, Contactos and Em Breve list it. The
     same in both languages: edited once, on the Portuguese side. */
  social: {
    instagramLabel: 'Instagram',
    instagramHandle: '@jafui.ecobags',
    instagramUrl: 'https://www.instagram.com/jafui.ecobags/',
    facebookLabel: 'Facebook',
    facebookHandle: 'Atelier Já Fui',
    facebookUrl: 'https://www.facebook.com/p/Atelier-J%C3%A1-Fui-61579929422040/',
    emailLabel: 'Email',
    email: 'jafui.ecobags@gmail.com',
  },
  paused: {
    eyebrow: 'Já Fui Ecobags',
  },
  /* Each page's browser-tab title and the description search engines show. */
  meta: {
    /* After the name in a piece's or a coleção's tab title: "Necessaire — Já Fui Ecobags". */
    brand: 'Já Fui Ecobags',
    siteTitle: 'Já Fui Ecobags — Artesanal com Tecidos Reutilizados',
    siteDescription:
      'Malas artesanais únicas feitas de sofás, cortinas e tecidos reutilizados. Feitas com amor no Porto.',
    shopTitle: 'Loja — Já Fui Ecobags',
    shopDescription:
      'Bolsas, mochilas, totebags e acessórios feitos à mão com tecidos reutilizados. Cada peça é única.',
    aboutTitle: 'Sobre nós — Já Fui Ecobags',
    aboutDescription:
      'Malas artesanais feitas de sofás, cortinas e tecidos reutilizados. Feitas à mão no Porto.',
    howItWorksTitle: 'Como Funciona — Já Fui Ecobags',
    howItWorksDescription:
      'Como encomendar uma peça Já Fui: escolhes, confirmamos o stock no atelier e enviamos-te os detalhes de pagamento.',
    whereToFindTitle: 'Onde Estamos — Já Fui Ecobags',
    whereToFindDescription: 'Os mercados, feiras e lojas onde podes encontrar as peças Já Fui.',
    contactTitle: 'Contactos — Já Fui Ecobags',
    contactDescription: 'Fala connosco: encomendas, pedidos personalizados ou só uma pergunta.',
    cartTitle: 'O Teu Cesto — Já Fui Ecobags',
    checkoutTitle: 'Checkout — Já Fui Ecobags',
    wishlistTitle: 'Favoritos — Já Fui Ecobags',
    orderConfirmedTitle: 'Pagamento Confirmado — Já Fui Ecobags',
    comingSoonTitle: 'Em breve — Já Fui Ecobags',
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
    about: 'About us',
    howItWorks: 'How It Works',
    whereToFind: 'Where We Are',
    contact: 'Contact',
    openMenu: 'Open menu',
    openCart: 'Open basket',
    wishlist: 'Wishlist',
    home: 'Já Fui, home',
    main: 'Main navigation',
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
    checkout: 'Checkout',
    continueShopping: 'Continue Shopping',
    processNote: "You don't pay yet. We check the piece at the atelier and email you the payment details. From then on you have 48 hours to pay.",
    processLink: 'How it works',
    remove: 'Remove',
    close: 'Close the basket',
  },
  product: {
    addToCart: 'Add to Basket',
    inCart: 'In your basket',
    outOfStock: 'Sold out',
    soldOut: 'Gone, oops!',
    backToShop: 'Back to shop',
    noImage: 'No image',
    morePhotos: 'More product photos',
    showPhoto: 'Show photo',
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
    rights: 'Já Fui. Porto',
  },
  shop: {
    seeCollection: 'See the whole collection',
    looseTitle: 'Other pieces',
    all: 'All',
    productTypes: 'Type',
    tags: 'Tags',
    clearFilters: 'Clear filters',
    search: 'Search pieces',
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
    hero: {
      title: 'Fabrics\nwith a\nhistory.',
      cta: 'Visit the shop',
      scroll: 'Scroll down',
    },
    statement: 'I was a [cortina] curtain,\na sofa [sofa] and a sheet.\nNow I am [tua] yours.',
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
    addressLine2: 'Apartment, floor',
    city: 'City',
    postalCode: 'Postcode',
    postalCodeFormat: 'Format 0000-000',
    postalCodeExample: 'For example: {example}',
    zipCode: 'ZIP code',
    pinCode: 'PIN code',
    eircode: 'Eircode',
    regionState: 'State',
    regionProvince: 'Province',
    regionPrefecture: 'Prefecture',
    regionCounty: 'County',
    region: 'Region',
    country: 'Country',
    pickupPortugalOnly: 'Portugal only',
    unpricedTitle: 'Shipping to be quoted:',
    unpricedNote:
      "We don't have an automatic rate for this destination yet. We will work out the cost and email it to you before payment.",
    customsTitle: 'Customs:',
    customsNote:
      'This parcel crosses a customs border. Import taxes or fees may be charged on arrival, paid by you.',
    notes: 'Notes',
    notesPlaceholder: 'Anything we should know about your order?',
    paymentTitle: 'About payment',
    paymentNote:
      "You don't pay yet: we confirm your order at the atelier and email you the payment details. From then on you have 48 hours to pay.",
    submit: 'Place Order',
    submitting: 'Sending order...',
    orderSummary: 'Order Summary',
    subtotal: 'Subtotal',
    shipping: 'Shipping',
    discount: 'Discount',
    total: 'Total',
    shippingEstimated: 'estimated shipping',
    shippingNotChosen: 'shipping calculated once you choose a method',
    shippingPending: '+ shipping to be calculated',
    coupon: 'Coupon',
    couponPlaceholder: 'Code',
    couponApply: 'Apply',
    couponRemove: 'Remove',
    couponEmpty: 'Enter a code.',
    couponError: 'We could not validate that coupon.',
    couponApplied: 'Coupon applied — {amount} off.',
    couponInvalid: 'Invalid coupon.',
    couponInactive: 'This coupon is no longer active.',
    couponExpired: 'This coupon has expired.',
    couponUsedUp: 'This coupon has reached its usage limit.',
    couponMinimum: 'This coupon needs a minimum order of {min}.',
    selectShipping: 'Please choose a delivery method.',
    genericError: 'Something went wrong. Please try again.',
    unavailableError: 'One of the pieces in your basket is no longer available. Remove it and try again.',
    addressError: 'The address is incomplete. Check the postcode and the required fields.',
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
    errorRejected: "We couldn't verify the request. Reload the page and try again.",
    errorTooMany: 'Too many attempts. Please wait a moment.',
    errorTooFast: 'That was a little too quick. Please try again.',
    errorRequired: 'Please fill in all the required fields.',
    errorEmail: 'Invalid email.',
  },
  whereToFind: {
    eyebrow: 'Find us in person',
    title: 'Where We Are',
    empty: 'No locations yet. Check back soon.',
    viewMap: 'View on map',
    shopNote: "Can't make it to a market? Every piece is in the online shop too.",
    shopLink: 'Visit the shop',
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
    enlargePhoto: 'View photo larger',
  },
  about: {
    photos: 'Photographs',
    previousPhoto: 'Previous photograph',
    nextPhoto: 'Next photograph',
    backToTop: 'Back to top',
  },
  unavailable: {
    eyebrow: 'Piece unavailable',
    title: 'This piece has been sold',
    body: 'Every piece is one of a kind. This one has found its owner or left the shop, but there are others waiting for you.',
    shop: 'Visit the shop',
    similar: 'Similar pieces',
  },
  notFound: {
    eyebrow: 'Page not found',
    title: 'This page does not exist',
    body: 'The address may be wrong, or the page no longer exists.',
    shop: 'Visit the shop',
    home: 'Home',
  },
  social: {
    instagramLabel: 'Instagram',
    instagramHandle: '@jafui.ecobags',
    instagramUrl: 'https://www.instagram.com/jafui.ecobags/',
    facebookLabel: 'Facebook',
    facebookHandle: 'Atelier Já Fui',
    facebookUrl: 'https://www.facebook.com/p/Atelier-J%C3%A1-Fui-61579929422040/',
    emailLabel: 'Email',
    email: 'jafui.ecobags@gmail.com',
  },
  paused: {
    eyebrow: 'Já Fui Ecobags',
  },
  meta: {
    brand: 'Já Fui Ecobags',
    siteTitle: 'Já Fui Ecobags — Handmade from Reclaimed Fabrics',
    siteDescription:
      'One-of-a-kind handmade bags made from reclaimed sofas, curtains and fabrics. Made with love in Porto.',
    shopTitle: 'Shop — Já Fui Ecobags',
    shopDescription:
      'Bags, backpacks, totes and accessories handmade from reclaimed fabrics. Every piece is one of a kind.',
    aboutTitle: 'About us — Já Fui Ecobags',
    aboutDescription: 'Handmade bags made from reclaimed sofas, curtains and fabrics. Made by hand in Porto.',
    howItWorksTitle: 'How It Works — Já Fui Ecobags',
    howItWorksDescription:
      'How to order a Já Fui piece: you choose, we check the stock at the atelier and email you the payment details.',
    whereToFindTitle: 'Where We Are — Já Fui Ecobags',
    whereToFindDescription: 'The markets, fairs and shops where you can find Já Fui pieces.',
    contactTitle: 'Contact — Já Fui Ecobags',
    contactDescription: 'Get in touch: orders, custom requests or just a question.',
    cartTitle: 'Your Basket — Já Fui Ecobags',
    checkoutTitle: 'Checkout — Já Fui Ecobags',
    wishlistTitle: 'Wishlist — Já Fui Ecobags',
    orderConfirmedTitle: 'Payment Confirmed — Já Fui Ecobags',
    comingSoonTitle: 'Coming Soon — Já Fui Ecobags',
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
