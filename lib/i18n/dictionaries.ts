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
  /* The dark bar above the menu on every page of the shop. Set in capitals.
     A single "-" hides it (lib/announcement.ts). */
  announcement: {
    text: 'Enviamos para todo o mundo',
  },
  nav: {
    shop: 'Loja',
    about: 'Sobre nós',
    howItWorks: 'Como funciona',
    whereToFind: 'Onde estamos',
    contact: 'Contactos',
    openMenu: 'Abrir menu',
    openCart: 'Abrir cesto',
    wishlist: 'Favoritos',
    home: 'Já Fui, página inicial',
    main: 'Navegação principal',
  },
  cart: {
    title: 'O teu cesto',
    titleWithCount: 'O teu cesto ({count})',
    empty: 'O teu cesto está vazio',
    emptyLong: 'Ainda não tens nada aqui.',
    /* For a moment, on the cart and checkout pages, while the browser reads the saved cart. */
    loading: 'A abrir o teu cesto…',
    summary: 'Resumo',
    emptyLabel: 'Vazio',
    subtotal: 'Subtotal',
    total: 'Total',
    checkout: 'Finalizar compra',
    continueShopping: 'Continuar a comprar',
    processNote: 'Não pagas já. Confirmamos a peça no atelier e enviamos-te um email com os detalhes de pagamento. A partir daí tens 24 horas para pagar.',
    processLink: 'Como funciona',
    remove: 'Remover',
    close: 'Fechar o cesto',
  },
  product: {
    addToCart: 'Adicionar ao cesto',
    /* The same button once the piece is in the cart: each piece is one of a kind. */
    inCart: 'No cesto',
    outOfStock: 'Esgotado',
    /* Over a piece with nothing left, greyed out in the shop and on its page. */
    soldOut: 'Já fui!',
    backToShop: 'Voltar à loja',
    noImage: 'Sem imagem',
    /* Under a piece's card in the shop, when it comes in options that are not colours. */
    options: '{count} opções',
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
    /* Over the row of other pieces at the foot of a piece's page. */
    related: 'Também podes gostar',
    /* On a phone, under the first 14 colours or options of a piece that has more. {count} is how many in all. */
    allColours: 'Ver todas as cores ({count})',
    allOptions: 'Ver todas as opções ({count})',
    fewerOptions: 'Ver menos',
    /* Heard by screen readers, and shown on hover, on the photo arrows once they move on to another colour or option. */
    prevOption: 'Anterior: {name}',
    nextOption: 'Seguinte: {name}',
    /* Over the colours until one is chosen; in red after "Adicionar ao cesto" is pressed first. */
    chooseColour: 'Escolhe uma cor',
    /* Under options that are not colours, after "Adicionar ao cesto" is pressed before one is chosen. */
    chooseOption: 'Escolhe uma opção',
  },
  wishlist: {
    savedLabel: 'Itens guardados',
    title: 'Favoritos',
    empty: 'Ainda não guardaste nada.',
    /* For a moment, while the browser reads the saved favourites. */
    loading: 'A abrir os teus favoritos…',
    explore: 'Explorar a loja',
    movedToCart: 'Movido para o cesto',
    addToCart: 'Adicionar ao cesto',
  },
  footer: {
    tagline:
      'Malas artesanais feitas de sofás, cortinas e tecidos reutilizados. Feitas com amor no Porto.',
    navigate: 'Navegar',
    follow: 'Seguir',
    /** After "© 2026". */
    rights: 'Já Fui. Porto',
    privacy: 'Privacidade',
    terms: 'Termos e condições',
    /* The link to the Livro de Reclamações Eletrónico, which every shop in Portugal must show. */
    complaints: 'Livro de Reclamações',
    care: 'Instruções de lavagem',
  },
  /* The washing instructions page, linked in the footer. In the body a blank
     line starts a paragraph, and lines starting "1. " are a numbered list. */
  care: {
    title: 'Instruções de lavagem',
    body: 'Como cuidar da tua peça:\n\nFeitas para durar e facilitar a tua rotina, todas as nossas peças são confeccionadas apenas com tecidos laváveis e resistentes, que podem ir à máquina de lavar, para manteres a tua bolsa impecável por muito tempo.\n\nQuando precisar de uma limpeza, podes colocá-la na máquina de lavar seguindo estes cuidados simples:\n\n1. Se possível, vira a peça do avesso para proteger as cores, as texturas e os acabamentos.\n2. Escolhe um programa de água fria ou a baixa temperatura (máximo 30 °C).\n3. Evita a centrifugação (ou opta pela rotação mais suave) para preservar a estrutura original do tecido.\n4. Deixa secar ao natural, à sombra e num local arejado, evitando a máquina de secar.',
  },
  shop: {
    seeCollection: 'Ver toda a coleção',
    /* Under a coleção's description on the Loja and the front page, when it runs long. */
    readMore: 'Ver mais',
    readLess: 'Ver menos',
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
    allProducts: 'Ver a loja',
    oneProduct: 'produto',
    manyProducts: 'produtos',
  },
  home: {
    eyebrow: 'Portugal · Artesanal · Upcycling',
    tagline: 'Damos uma nova vida aos tecidos.',
    taglineSecond: 'Peças únicas e com história.',
    /* The hero caption. Read as a bilingual pair rather than through the
       switcher, so both dictionaries are rendered together there. */
    newArrival: 'Novo lançamento',
    /* The front page opening. A line break in the title is a line of the
       headline. */
    hero: {
      title: 'Tecidos\ncom\nhistória.',
      cta: 'Ver a loja',
      scroll: 'Descer',
    },
    /* [name] is a drawing, after the word it draws ([sofa], [lencol] or
       [cortina]), {words} are set muted, and a line break starts a new line. */
    statement: 'Já fui sofá [sofa],\nlençol [lencol] e cortina [cortina].\nAgora sou tua.',
  },
  checkout: {
    eyebrow: 'Quase lá',
    title: 'Checkout',
    subtitle: 'Preenche os teus dados para finalizar o pedido.',
    emptyTitle: 'Checkout',
    emptyBody: 'O teu cesto está vazio.',
    shopNow: 'Comprar agora',
    contactDetails: 'Dados de contacto',
    firstName: 'Nome',
    lastName: 'Apelido',
    email: 'Email',
    phone: 'Telefone',
    optional: '(opcional)',
    shippingMethod: 'Método de envio',
    mailLabel: 'Envio por correio',
    mailDesc: 'Enviamos para a tua morada',
    pickupLabel: 'Entrega em mãos',
    pickupDesc: 'Mercados e feiras, zona do Porto',
    toBeCalculated: 'A calcular',
    free: 'Grátis',
    pickupNoteTitle: 'Como funciona:',
    pickupNote:
      'Após confirmarmos o teu pedido, iremos contactar-te para combinar o local e data de entrega num mercado ou feira na zona do Porto.',
    /* Under hand delivery, when Localizações lists markets still to come:
       she chooses the one to collect it at (9 Dec 2026). The note above
       shows instead when none is listed. */
    pickupChooseTitle: 'Onde queres levantar?',
    pickupChooseNote: 'Escolhe o mercado onde vais buscar a encomenda. Confirmamos tudo por email quando aprovarmos o pedido.',
    pickupArrangeLabel: 'Nenhuma destas datas me dá jeito',
    pickupArrangeDesc: 'Combinamos outro dia por email.',
    /* The link beside a market that has a page of its own. */
    pickupMarketLink: 'Saber mais',
    estimateTitle: 'Estimativa de envio:',
    estimateNote:
      'Calculada com base no peso total ({weight}, embalagem incluída). O valor final é confirmado por nós antes do pagamento.',
    overweightTitle: 'Envio a calcular:',
    overweightNote:
      'A tua encomenda excede o peso das tarifas automáticas. Iremos calcular o custo exacto e enviar-te por email antes do pagamento.',
    address: 'Morada de entrega',
    addressLine: 'Morada',
    /* The optional second address line. */
    addressLine2: 'Andar, porta',
    city: 'Cidade',
    postalCode: 'Código postal',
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
    notShippedTitle: 'Não enviamos para aqui:',
    notShippedNote: 'Ainda não enviamos para as Ilhas Baleares, as Canárias, Ceuta e Melilla.',
    customsTitle: 'Alfândega:',
    customsNote:
      'Este envio passa uma fronteira aduaneira. No destino podem ser cobrados impostos ou taxas de importação, pagos por ti.',
    notes: 'Notas',
    notesPlaceholder: 'Alguma indicação especial sobre a encomenda?',
    paymentTitle: 'Sobre o pagamento',
    paymentNote:
      'Não pagas já: confirmamos o teu pedido no atelier e enviamos-te um email com os detalhes de pagamento. A partir daí tens 24 horas para pagar.',
    submit: 'Fazer pedido',
    submitting: 'A enviar pedido...',
    /* Under the order button. [termos] and [privacidade] are the links to the two pages. */
    consent: 'Ao fazer o pedido, aceitas os [termos] e a [privacidade].',
    consentTerms: 'Termos e condições',
    consentPrivacy: 'Política de privacidade',
    orderSummary: 'Resumo do pedido',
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
    couponApplied: 'Cupão aplicado: {amount} de desconto.',
    couponInvalid: 'Cupão inválido.',
    couponInactive: 'Este cupão já não está ativo.',
    couponExpired: 'Este cupão expirou.',
    couponUsedUp: 'Este cupão atingiu o limite de utilizações.',
    couponMinimum: 'Este cupão exige um mínimo de {min}.',
    selectShipping: 'Seleciona um método de envio.',
    selectMarket: 'Escolhe onde queres levantar a encomenda.',
    marketError: 'O mercado que escolheste já não está disponível. Escolhe outro.',
    genericError: 'Algo correu mal. Tenta novamente.',
    unavailableError: 'Uma das peças do teu cesto já não está disponível. Remove-a e tenta novamente.',
    addressError: 'A morada está incompleta. Confirma o código postal e os campos obrigatórios.',
    connectionError: 'Erro de ligação. Tenta novamente.',
    thanks: 'Obrigado',
    received: 'Pedido recebido',
    reference: 'Referência',
    receivedBody: 'Recebemos o teu pedido e iremos analisá-lo em breve.',
    receivedBodySecond: 'Receberás um email de confirmação com os próximos passos.',
    keepShopping: 'Continuar a comprar',
  },
  orderConfirmed: {
    eyebrow: 'Pagamento recebido',
    title: 'Obrigada!',
    body:
      'O teu pagamento foi processado com sucesso. Vais receber um email de confirmação em breve com os detalhes da tua encomenda e informações de entrega.',
    cta: 'Continuar a explorar',
  },
  contact: {
    eyebrow: 'Fala connosco',
    title: 'Contactos',
    name: 'Nome',
    email: 'Email',
    message: 'Mensagem',
    send: 'Enviar mensagem',
    sending: 'A enviar...',
    sentToast: 'Mensagem enviada!',
    sendError: 'Erro ao enviar mensagem.',
    sentEyebrow: 'Obrigado',
    sentTitle: 'Mensagem enviada!',
    sentBody: 'Recebemos a tua mensagem e responderemos o mais brevemente possível.',
    sendAnother: 'Enviar outra mensagem',
    findUs: 'Encontra-nos',
    replyTime: 'Respondemos normalmente em 24 horas úteis.',
    /* Why a message was refused, chosen by the code the server returns. */
    errorRejected: 'Não foi possível validar o pedido. Recarrega a página e tenta novamente.',
    errorTooMany: 'Demasiadas tentativas. Aguarda um momento.',
    errorTooFast: 'Submissão demasiado rápida. Tenta novamente.',
    errorRequired: 'Preenche todos os campos obrigatórios.',
    errorEmail: 'Email inválido.',
  },
  whereToFind: {
    eyebrow: 'Encontra-nos pessoalmente',
    title: 'Onde estamos',
    /* Over the image she posts each month (Localizações). */
    marketsTitle: 'Mercados do mês',
    /* Over the list of shops that sell her pieces. */
    storesTitle: 'Lojas de revenda',
    /* Heard by screen readers on the markets image, which opens larger. */
    marketsOpen: 'Ver a imagem maior',
    empty: 'Ainda sem localizações. Volta em breve.',
    viewMap: 'Ver no mapa',
    shopNote: 'Não consegues vir a um mercado? Todas as peças estão também na loja online.',
    shopLink: 'Ver a loja',
  },
  comingSoon: {
    title: 'Em breve',
    body: 'Estamos a preparar algo especial.',
    bodySecond: 'Segue-nos para saber quando abrimos.',
  },
  cookies: {
    label: 'Aviso de cookies',
    text:
      'Este site usa apenas cookies essenciais ao seu funcionamento, como a língua e o cesto. Não usamos cookies de publicidade nem de estatísticas.',
    accept: 'Entendi',
    more: 'Saber mais',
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
  /* The Política de Privacidade page. {empresa}, {nif} and {morada} are the business details below, {email} the shop's email (social.email). A blank line starts a paragraph; lines starting "- " or "1. " are a list. */
  privacy: {
    title: 'Política de privacidade',
    updated: 'Última atualização: 25 de novembro de 2026',
    intro: 'Esta política explica que dados pessoais a Já Fui Ecobags recolhe quando visitas o site, fazes uma encomenda ou nos escreves, para que os usamos e que direitos tens sobre eles.',
    whoTitle: 'Quem trata os teus dados',
    whoBody: 'O responsável pelo tratamento dos teus dados é {empresa}, NIF {nif}, com morada em {morada}.\n\nPara qualquer questão sobre os teus dados, escreve-nos para {email}.',
    dataTitle: 'Que dados recolhemos',
    dataBody: 'Só recolhemos os dados de que precisamos:\n\n- Quando fazes uma encomenda: o nome, o email, o telefone, a morada de entrega (se escolheres o envio por correio) e as notas que nos deixares.\n- Quando nos escreves pelo formulário de contacto: o nome, o email e a mensagem.\n\nNão recolhemos nem guardamos os dados do teu cartão. O pagamento é feito na página segura da SumUp, que trata esses dados diretamente.',
    useTitle: 'Para que usamos os teus dados',
    useBody: '- Para tratar da tua encomenda: confirmar que a peça está disponível, enviar-te o link de pagamento, preparar o envio ou a entrega em mão e falar contigo sobre ela. É necessário para cumprir o contrato de compra.\n- Para emitir a fatura e cumprir as nossas obrigações legais e fiscais.\n- Para responder às mensagens que nos envias, porque nos pediste.\n\nNão usamos os teus dados para publicidade e não os vendemos a ninguém.',
    shareTitle: 'Com quem partilhamos os teus dados',
    shareBody: 'Para o site funcionar, recorremos a alguns prestadores de serviços, que só tratam os teus dados por nossa conta e para estes fins:\n\n- o alojamento do site (Vercel) e a base de dados (Supabase);\n- o envio de emails (Google);\n- os pagamentos (SumUp);\n- a transportadora que faz a entrega, que recebe o nome, a morada e o telefone;\n- o programa de faturação.\n\nAlguns destes prestadores podem tratar dados fora da União Europeia. Quando isso acontece, fazem-no com as garantias previstas no Regulamento Geral sobre a Proteção de Dados, como as cláusulas contratuais-tipo aprovadas pela Comissão Europeia.\n\nSó partilhamos os teus dados com as autoridades quando a lei o exige.',
    keepTitle: 'Durante quanto tempo os guardamos',
    keepBody: '- Os dados das encomendas e as faturas são guardados durante 10 anos, o prazo que a lei fiscal portuguesa exige.\n- As mensagens de contacto são guardadas apenas o tempo necessário para te responder.',
    rightsTitle: 'Os teus direitos',
    rightsBody: 'Podes, a qualquer momento, pedir-nos para:\n\n- aceder aos dados que temos sobre ti;\n- corrigir dados errados ou incompletos;\n- apagar os teus dados, quando já não tivermos de os guardar por lei;\n- limitar o tratamento ou opor-te a ele;\n- receber os teus dados num formato que possas levar para outro lado.\n\nBasta escreveres para {email}. Respondemos no prazo de um mês.\n\nSe achares que os teus dados não estão a ser bem tratados, podes apresentar reclamação à Comissão Nacional de Proteção de Dados (CNPD), em www.cnpd.pt.',
    cookiesTitle: 'Cookies e dados guardados no teu browser',
    cookiesBody: 'O site guarda no teu browser apenas o que é preciso para funcionar:\n\n- a língua que escolheste;\n- o teu cesto e os teus favoritos, para não se perderem quando mudas de página ou voltas mais tarde;\n- a tua resposta ao aviso de cookies.\n\nNão usamos cookies de publicidade, de estatísticas ou de redes sociais, e não seguimos a tua navegação noutros sites. Por serem essenciais ao funcionamento do site, estes dados não precisam do teu consentimento. Podes apagá-los a qualquer momento nas definições do teu browser.',
    changesTitle: 'Alterações a esta política',
    changesBody: 'Se mudarmos esta política, publicamos aqui a nova versão, com a data da última atualização no topo.',
  },
  /* The Termos e Condições page, written the same way. {horas}: the hours to pay (lib/orders.ts). */
  terms: {
    title: 'Termos e condições',
    updated: 'Última atualização: 25 de novembro de 2026',
    intro: 'Estes termos aplicam-se a todas as compras feitas na loja online Já Fui Ecobags. Ao fazeres uma encomenda, estás a aceitá-los.',
    whoTitle: 'Quem somos',
    whoBody: 'A Já Fui Ecobags é uma marca de {empresa}, NIF {nif}, com morada em {morada}.\n\nPodes contactar-nos por email, para {email}.',
    piecesTitle: 'As nossas peças',
    piecesBody: 'Cada peça é feita à mão, a partir de tecidos reutilizados, e é única. As fotografias mostram a peça que vais receber ou, quando há várias opções, cada uma delas.\n\nPequenas diferenças de cor e textura, e as marcas naturais de um tecido com história, fazem parte do encanto de cada peça e não são defeitos.',
    ordersTitle: 'Como funciona uma encomenda',
    ordersBody: '1. Escolhes as peças, pões no cesto e fazes a encomenda. Nesta altura não pagas nada.\n2. Verificamos se as peças ainda estão disponíveis, porque também vendemos em mercados e noutros pontos de venda.\n3. Se estiverem, enviamos-te um email com o link de pagamento. Tens {horas} horas para pagar; depois disso, a encomenda é cancelada e as peças voltam a ficar à venda.\n4. Se uma peça já não estiver disponível, avisamos-te por email e não pagas nada.\n\nA compra fica concluída quando o pagamento é confirmado.',
    pricesTitle: 'Preços e pagamento',
    pricesBody: 'Os preços estão em euros e são preços finais, com os impostos aplicáveis incluídos. Os portes de envio dependem do peso da encomenda e do país de entrega, e são indicados antes de fazeres a encomenda.\n\nO pagamento é feito através de um link seguro da SumUp, por cartão ou pelos outros meios que a SumUp apresentar.',
    shippingTitle: 'Envio e entrega',
    shippingBody: 'Podes escolher:\n\n- Envio por correio, para Portugal e para os outros países disponíveis no checkout. Enviamos depois de confirmado o pagamento e, quando a encomenda sai, avisamos-te por email, com o número de seguimento.\n- Entrega em mão, nos mercados e feiras onde estamos, na zona do Porto. Combinamos contigo o local e o dia.\n\nOs prazos de entrega dependem da transportadora e do destino. Nas encomendas para fora da União Europeia, o país de destino pode cobrar direitos e taxas alfandegárias, que ficam a cargo de quem recebe.\n\nSe a encomenda se atrasar ou chegar danificada, fala connosco.',
    withdrawTitle: 'Direito de livre resolução (devoluções)',
    withdrawBody: 'Tens 14 dias, a contar do dia em que recebes a encomenda, para desistir da compra, sem teres de dar qualquer justificação.\n\nPara isso, envia-nos uma declaração a dizer que queres desistir, por email para {email}. Podes usar o modelo de formulário de livre resolução do Decreto-Lei n.º 24/2014, mas não é obrigatório.\n\nDepois, tens 14 dias para nos devolver a peça, em bom estado. Os portes da devolução ficam a teu cargo.\n\nDevolvemos-te o valor pago, incluindo os portes do envio original na modalidade mais barata, até 14 dias depois de recebermos o teu pedido, pelo mesmo meio de pagamento que usaste. Podemos esperar até recebermos a peça, ou até nos mostrares que já a enviaste, para fazer o reembolso.',
    guaranteeTitle: 'Garantia',
    guaranteeBody: 'As peças têm a garantia legal de conformidade de 3 anos, nos termos do Decreto-Lei n.º 84/2021. Se uma peça tiver um defeito, fala connosco: tens direito a que seja reparada ou substituída e, quando isso não for possível, a uma redução do preço ou ao reembolso. Como cada peça é única, a substituição por uma igual pode não ser possível.\n\nO desgaste normal do uso e as características naturais dos tecidos reutilizados não são defeitos.',
    complaintsTitle: 'Reclamações e resolução de litígios',
    complaintsBody: 'Se tiveres algum problema, escreve-nos primeiro para {email}: queremos resolvê-lo contigo.\n\nPodes também apresentar reclamação no Livro de Reclamações Eletrónico, em www.livroreclamacoes.pt.\n\nEm caso de litígio, podes recorrer a uma entidade de resolução alternativa de litígios de consumo, como o CICAP – Centro de Informação de Consumo e Arbitragem do Porto (www.cicap.pt). Mais informações no Portal do Consumidor, em www.consumidor.gov.pt.',
    lawTitle: 'Lei aplicável',
    lawBody: 'Estes termos regem-se pela lei portuguesa. Podemos atualizá-los; à tua compra aplica-se a versão publicada no dia da encomenda.',
  },
  /* Who sells: on both legal pages. The same in both languages (lib/copy.ts, isSharedText), so only the Portuguese is read. Placeholders until she fills them in. */
  business: {
    name: '[nome ou empresa]',
    nif: '[NIF]',
    address: '[morada]',
  },
  /* Each page's browser-tab title and the description search engines show. */
  meta: {
    /* After the name in a piece's or a coleção's tab title: "Necessaire | Já Fui Ecobags". */
    brand: 'Já Fui Ecobags',
    siteTitle: 'Já Fui Ecobags | Artesanal com tecidos reutilizados',
    siteDescription:
      'Malas artesanais únicas feitas de sofás, cortinas e tecidos reutilizados. Feitas com amor no Porto.',
    shopTitle: 'Loja | Já Fui Ecobags',
    shopDescription:
      'Bolsas, mochilas, totebags e acessórios feitos à mão com tecidos reutilizados. Cada peça é única.',
    aboutTitle: 'Sobre nós | Já Fui Ecobags',
    aboutDescription:
      'Malas artesanais feitas de sofás, cortinas e tecidos reutilizados. Feitas à mão no Porto.',
    howItWorksTitle: 'Como funciona | Já Fui Ecobags',
    howItWorksDescription:
      'Como encomendar uma peça Já Fui: escolhes, confirmamos o stock no atelier e enviamos-te os detalhes de pagamento.',
    whereToFindTitle: 'Onde estamos | Já Fui Ecobags',
    whereToFindDescription: 'Os mercados, feiras e lojas onde podes encontrar as peças Já Fui.',
    contactTitle: 'Contactos | Já Fui Ecobags',
    contactDescription: 'Fala connosco: encomendas, pedidos personalizados ou só uma pergunta.',
    cartTitle: 'O teu cesto | Já Fui Ecobags',
    checkoutTitle: 'Checkout | Já Fui Ecobags',
    wishlistTitle: 'Favoritos | Já Fui Ecobags',
    orderConfirmedTitle: 'Pagamento confirmado | Já Fui Ecobags',
    comingSoonTitle: 'Em breve | Já Fui Ecobags',
    privacyTitle: 'Política de privacidade | Já Fui Ecobags',
    termsTitle: 'Termos e condições | Já Fui Ecobags',
    careTitle: 'Instruções de lavagem | Já Fui Ecobags',
    careDescription: 'Como lavar a tua peça Já Fui: na máquina, a 30 °C no máximo, sem centrifugação, e a secar à sombra.',
  },
}

/**
 * Derived from the Portuguese file (without `as const`, so values widen to
 * `string`). Adding a key to `pt` makes the English object fail to compile
 * until it's translated too.
 */
export type Dictionary = typeof pt

const en: Dictionary = {
  announcement: {
    text: 'We ship worldwide',
  },
  nav: {
    shop: 'Shop',
    about: 'About us',
    howItWorks: 'How it works',
    whereToFind: 'Where to find us',
    contact: 'Contact',
    openMenu: 'Open menu',
    openCart: 'Open basket',
    wishlist: 'Wishlist',
    home: 'Já Fui, home',
    main: 'Main navigation',
  },
  cart: {
    title: 'Your basket',
    titleWithCount: 'Your basket ({count})',
    empty: 'Your basket is empty',
    emptyLong: 'Nothing here yet.',
    loading: 'Opening your basket…',
    summary: 'Summary',
    emptyLabel: 'Empty',
    subtotal: 'Subtotal',
    total: 'Total',
    checkout: 'Checkout',
    continueShopping: 'Continue shopping',
    processNote: "You don't pay yet. We check the piece at the atelier and email you the payment details. From then on you have 24 hours to pay.",
    processLink: 'How it works',
    remove: 'Remove',
    close: 'Close the basket',
  },
  product: {
    addToCart: 'Add to basket',
    inCart: 'In your basket',
    outOfStock: 'Sold out',
    soldOut: 'Gone!',
    backToShop: 'Back to shop',
    noImage: 'No image',
    options: '{count} options',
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
    related: 'You may also like',
    allColours: 'See all colours ({count})',
    allOptions: 'See all options ({count})',
    fewerOptions: 'Show fewer',
    prevOption: 'Previous: {name}',
    nextOption: 'Next: {name}',
    chooseColour: 'Choose a colour',
    chooseOption: 'Choose an option',
  },
  wishlist: {
    savedLabel: 'Saved items',
    title: 'Wishlist',
    empty: "You haven't saved anything yet.",
    loading: 'Opening your favourites…',
    explore: 'Explore the shop',
    movedToCart: 'Moved to basket',
    addToCart: 'Add to basket',
  },
  footer: {
    tagline:
      'Handmade bags from sofas, curtains and reclaimed fabrics. Made with love in Porto.',
    navigate: 'Navigate',
    follow: 'Follow',
    rights: 'Já Fui. Porto',
    privacy: 'Privacy',
    terms: 'Terms and conditions',
    complaints: 'Complaints Book',
    care: 'Washing instructions',
  },
  care: {
    title: 'Washing instructions',
    body: 'Made to last and simplify your daily routine, all of our pieces are crafted exclusively from durable, washable fabrics that are safe for the washing machine, keeping your bag looking great for years to come.\n\nWhenever it needs a refresh, you can machine wash it by following these simple steps:\n\n1. Turn the piece inside out, if possible, to protect the colors, textures, and finishes.\n2. Choose a cold or low-temperature cycle (maximum 30 °C / 86 °F).\n3. Skip the spin cycle (or choose the gentlest spin setting) to preserve the fabric’s original structure.\n4. Air dry naturally in a shaded, well-ventilated area, avoiding the tumble dryer.',
  },
  shop: {
    seeCollection: 'See the whole collection',
    readMore: 'See more',
    readLess: 'See less',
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
    allProducts: 'Visit the shop',
    oneProduct: 'product',
    manyProducts: 'products',
  },
  home: {
    eyebrow: 'Portugal · Handmade · Upcycled',
    tagline: 'We give fabrics a new life.',
    taglineSecond: 'Unique pieces, each with a history.',
    newArrival: 'New arrival',
    hero: {
      title: 'Fabrics\nwith a\nhistory.',
      cta: 'Visit the shop',
      scroll: 'Scroll down',
    },
    statement: "I've been a sofa [sofa],\na set of sheets [lencol]\nand a curtain [cortina].\nNow I can be yours.",
  },
  checkout: {
    eyebrow: 'Almost there',
    title: 'Checkout',
    subtitle: 'Fill in your details to complete your order.',
    emptyTitle: 'Checkout',
    emptyBody: 'Your basket is empty.',
    shopNow: 'Shop now',
    contactDetails: 'Contact details',
    firstName: 'First name',
    lastName: 'Last name',
    email: 'Email',
    phone: 'Phone',
    optional: '(optional)',
    shippingMethod: 'Delivery method',
    mailLabel: 'Postal delivery',
    mailDesc: 'We ship to your address',
    pickupLabel: 'Hand delivery',
    pickupDesc: 'Markets and fairs, Porto area',
    toBeCalculated: 'To be calculated',
    free: 'Free',
    pickupNoteTitle: 'How it works:',
    pickupNote:
      'Once we confirm your order, we will contact you to arrange a place and date to hand it over at a market or fair in the Porto area.',
    pickupChooseTitle: 'Where would you like to collect it?',
    pickupChooseNote: 'Choose the market where you will collect your order. We confirm everything by email once we approve it.',
    pickupArrangeLabel: 'None of these dates work for me',
    pickupArrangeDesc: 'We will arrange another day by email.',
    pickupMarketLink: 'More info',
    estimateTitle: 'Shipping estimate:',
    estimateNote:
      'Based on the total weight ({weight}, packaging included). We confirm the final amount before payment.',
    overweightTitle: 'Shipping to be calculated:',
    overweightNote:
      'Your order exceeds our automatic rate brackets. We will work out the exact cost and email it to you before payment.',
    address: 'Delivery address',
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
    notShippedTitle: "We don't ship here:",
    notShippedNote: "We don't ship to the Balearic Islands, the Canary Islands, Ceuta or Melilla yet.",
    customsTitle: 'Customs:',
    customsNote:
      'This parcel crosses a customs border. Import taxes or fees may be charged on arrival, paid by you.',
    notes: 'Notes',
    notesPlaceholder: 'Anything we should know about your order?',
    paymentTitle: 'About payment',
    paymentNote:
      "You don't pay yet: we confirm your order at the atelier and email you the payment details. From then on you have 24 hours to pay.",
    submit: 'Place order',
    submitting: 'Sending order...',
    consent: 'By placing your order, you accept the [termos] and the [privacidade].',
    consentTerms: 'Terms and conditions',
    consentPrivacy: 'Privacy policy',
    orderSummary: 'Order summary',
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
    couponApplied: 'Coupon applied: {amount} off.',
    couponInvalid: 'Invalid coupon.',
    couponInactive: 'This coupon is no longer active.',
    couponExpired: 'This coupon has expired.',
    couponUsedUp: 'This coupon has reached its usage limit.',
    couponMinimum: 'This coupon needs a minimum order of {min}.',
    selectShipping: 'Please choose a delivery method.',
    selectMarket: 'Please choose where you would like to collect your order.',
    marketError: 'The market you chose is no longer available. Please choose another.',
    genericError: 'Something went wrong. Please try again.',
    unavailableError: 'One of the pieces in your basket is no longer available. Remove it and try again.',
    addressError: 'The address is incomplete. Check the postcode and the required fields.',
    connectionError: 'Connection error. Please try again.',
    thanks: 'Thank you',
    received: 'Order received',
    reference: 'Reference',
    receivedBody: 'We have received your order and will review it shortly.',
    receivedBodySecond: 'You will get a confirmation email with the next steps.',
    keepShopping: 'Continue shopping',
  },
  orderConfirmed: {
    eyebrow: 'Payment received',
    title: 'Thank you!',
    body:
      'Your payment went through successfully. You will receive a confirmation email shortly with your order details and delivery information.',
    cta: 'Keep exploring',
  },
  contact: {
    eyebrow: 'Talk to us',
    title: 'Contact',
    name: 'Name',
    email: 'Email',
    message: 'Message',
    send: 'Send message',
    sending: 'Sending...',
    sentToast: 'Message sent!',
    sendError: 'Could not send your message.',
    sentEyebrow: 'Thank you',
    sentTitle: 'Message sent!',
    sentBody: 'We have received your message and will reply as soon as we can.',
    sendAnother: 'Send another message',
    findUs: 'Find us',
    replyTime: 'We usually reply within 24 working hours.',
    errorRejected: "We couldn't verify the request. Reload the page and try again.",
    errorTooMany: 'Too many attempts. Please wait a moment.',
    errorTooFast: 'That was a little too quick. Please try again.',
    errorRequired: 'Please fill in all the required fields.',
    errorEmail: 'Invalid email.',
  },
  whereToFind: {
    eyebrow: 'Find us in person',
    title: 'Where to find us',
    marketsTitle: 'Markets of the month',
    storesTitle: 'Resale stores',
    marketsOpen: 'See the image larger',
    empty: 'No locations yet. Check back soon.',
    viewMap: 'View on map',
    shopNote: "Can't make it to a market? Every piece is in the online shop too.",
    shopLink: 'Visit the shop',
  },
  comingSoon: {
    title: 'Coming soon',
    body: 'We are preparing something special.',
    bodySecond: 'Follow us to know when we open.',
  },
  cookies: {
    label: 'Cookie notice',
    text:
      'This site only uses cookies that are essential for it to work, such as your language and basket. We do not use advertising or analytics cookies.',
    accept: 'Got it',
    more: 'Learn more',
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
  privacy: {
    title: 'Privacy policy',
    updated: 'Last updated: 25 November 2026',
    intro: 'This policy explains what personal data Já Fui Ecobags collects when you visit the site, place an order or write to us, what we use it for and what rights you have over it.',
    whoTitle: 'Who handles your data',
    whoBody: 'The controller of your data is {empresa}, tax number (NIF) {nif}, at {morada}.\n\nFor any question about your data, write to us at {email}.',
    dataTitle: 'What data we collect',
    dataBody: 'We only collect the data we need:\n\n- When you place an order: your name, email, phone number, delivery address (if you choose postal delivery) and any notes you leave us.\n- When you write to us through the contact form: your name, email and message.\n\nWe do not collect or keep your card details. Payment happens on SumUp\'s secure page, which handles that data directly.',
    useTitle: 'What we use your data for',
    useBody: '- To handle your order: confirming the piece is available, sending you the payment link, preparing the shipment or hand delivery and talking to you about it. This is needed to carry out the purchase contract.\n- To issue the invoice and meet our legal and tax obligations.\n- To answer the messages you send us, because you asked.\n\nWe do not use your data for advertising and we never sell it.',
    shareTitle: 'Who we share your data with',
    shareBody: 'To run the site we rely on a few service providers, who only handle your data on our behalf and for these purposes:\n\n- website hosting (Vercel) and the database (Supabase);\n- sending emails (Google);\n- payments (SumUp);\n- the carrier that delivers your order, which receives your name, address and phone number;\n- our invoicing software.\n\nSome of these providers may process data outside the European Union. When they do, it is with the safeguards set out in the General Data Protection Regulation, such as the standard contractual clauses approved by the European Commission.\n\nWe only share your data with the authorities when the law requires it.',
    keepTitle: 'How long we keep it',
    keepBody: '- Order data and invoices are kept for 10 years, as Portuguese tax law requires.\n- Contact messages are kept only as long as we need to answer you.',
    rightsTitle: 'Your rights',
    rightsBody: 'At any time, you can ask us to:\n\n- access the data we hold about you;\n- correct data that is wrong or incomplete;\n- erase your data, once the law no longer requires us to keep it;\n- restrict or object to its processing;\n- receive your data in a format you can take elsewhere.\n\nJust write to {email}. We answer within one month.\n\nIf you feel your data is not being handled properly, you can complain to the Portuguese data protection authority (CNPD), at www.cnpd.pt.',
    cookiesTitle: 'Cookies and data kept in your browser',
    cookiesBody: 'The site only keeps in your browser what it needs to work:\n\n- the language you chose;\n- your basket and wishlist, so they are not lost when you change page or come back later;\n- your answer to the cookie notice.\n\nWe do not use advertising, analytics or social media cookies, and we do not follow you around other sites. As they are essential for the site to work, these do not need your consent. You can delete them at any time in your browser settings.',
    changesTitle: 'Changes to this policy',
    changesBody: 'If we change this policy, we publish the new version here, with the date of the last update at the top.',
  },
  terms: {
    title: 'Terms and conditions',
    updated: 'Last updated: 25 November 2026',
    intro: 'These terms apply to every purchase made in the Já Fui Ecobags online shop. By placing an order, you accept them.',
    whoTitle: 'Who we are',
    whoBody: 'Já Fui Ecobags is a brand of {empresa}, tax number (NIF) {nif}, at {morada}.\n\nYou can reach us by email at {email}.',
    piecesTitle: 'Our pieces',
    piecesBody: 'Every piece is handmade from reclaimed fabrics and is one of a kind. The photographs show the piece you will receive or, where there are several options, each of them.\n\nSmall differences in colour and texture, and the natural marks of a fabric with a history, are part of each piece\'s charm and are not defects.',
    ordersTitle: 'How an order works',
    ordersBody: '1. You choose your pieces, add them to the basket and place the order. You pay nothing at this point.\n2. We check the pieces are still available, since we also sell at markets and other shops.\n3. If they are, we email you a payment link. You have {horas} hours to pay; after that, the order is cancelled and the pieces go back on sale.\n4. If a piece is no longer available, we let you know by email and you pay nothing.\n\nThe purchase is complete once payment is confirmed.',
    pricesTitle: 'Prices and payment',
    pricesBody: 'Prices are in euros and are final prices, including any applicable taxes. Shipping depends on the weight of the order and the destination country, and is shown before you place the order.\n\nPayment is made through a secure SumUp link, by card or by the other methods SumUp offers.',
    shippingTitle: 'Shipping and delivery',
    shippingBody: 'You can choose:\n\n- Postal delivery, to Portugal and the other countries available at checkout. We ship once payment is confirmed and email you when the order leaves, with the tracking number.\n- Hand delivery, at the markets and fairs where we sell, in the Porto area. We arrange the place and day with you.\n\nDelivery times depend on the carrier and the destination. For orders outside the European Union, the destination country may charge customs duties and fees, which are paid by the recipient.\n\nIf your order is late or arrives damaged, get in touch.',
    withdrawTitle: 'Right of withdrawal (returns)',
    withdrawBody: 'You have 14 days from the day you receive your order to cancel the purchase, without giving any reason.\n\nTo do so, send us a statement saying you wish to withdraw, by email to {email}. You may use the model withdrawal form from Portuguese Decree-Law 24/2014, but you do not have to.\n\nYou then have 14 days to send the piece back to us, in good condition. Return shipping is at your expense.\n\nWe refund what you paid, including the original shipping at the cheapest rate, within 14 days of receiving your request, using the same payment method you used. We may wait until we receive the piece, or until you show us you have sent it, before refunding.',
    guaranteeTitle: 'Guarantee',
    guaranteeBody: 'Our pieces carry the 3-year legal guarantee of conformity under Portuguese Decree-Law 84/2021. If a piece has a defect, get in touch: you are entitled to have it repaired or replaced and, where that is not possible, to a price reduction or a refund. As every piece is one of a kind, replacing it with an identical one may not be possible.\n\nNormal wear and tear and the natural characteristics of reclaimed fabrics are not defects.',
    complaintsTitle: 'Complaints and dispute resolution',
    complaintsBody: 'If something goes wrong, write to us first at {email}: we want to sort it out with you.\n\nYou can also file a complaint in the Portuguese electronic complaints book, at www.livroreclamacoes.pt.\n\nIn case of a dispute, you can turn to a consumer alternative dispute resolution body, such as CICAP – Centro de Informação de Consumo e Arbitragem do Porto (www.cicap.pt). More information on the Portuguese Consumer Portal, at www.consumidor.gov.pt.',
    lawTitle: 'Governing law',
    lawBody: 'These terms are governed by Portuguese law. We may update them; your purchase is covered by the version published on the day of your order.',
  },
  business: {
    name: '[nome ou empresa]',
    nif: '[NIF]',
    address: '[morada]',
  },
  meta: {
    brand: 'Já Fui Ecobags',
    siteTitle: 'Já Fui Ecobags | Handmade from reclaimed fabrics',
    siteDescription:
      'One-of-a-kind handmade bags made from reclaimed sofas, curtains and fabrics. Made with love in Porto.',
    shopTitle: 'Shop | Já Fui Ecobags',
    shopDescription:
      'Bags, backpacks, totes and accessories handmade from reclaimed fabrics. Every piece is one of a kind.',
    aboutTitle: 'About us | Já Fui Ecobags',
    aboutDescription: 'Handmade bags made from reclaimed sofas, curtains and fabrics. Made by hand in Porto.',
    howItWorksTitle: 'How it works | Já Fui Ecobags',
    howItWorksDescription:
      'How to order a Já Fui piece: you choose, we check the stock at the atelier and email you the payment details.',
    whereToFindTitle: 'Where to find us | Já Fui Ecobags',
    whereToFindDescription: 'The markets, fairs and shops where you can find Já Fui pieces.',
    contactTitle: 'Contact | Já Fui Ecobags',
    contactDescription: 'Get in touch: orders, custom requests or just a question.',
    cartTitle: 'Your basket | Já Fui Ecobags',
    checkoutTitle: 'Checkout | Já Fui Ecobags',
    wishlistTitle: 'Wishlist | Já Fui Ecobags',
    orderConfirmedTitle: 'Payment confirmed | Já Fui Ecobags',
    comingSoonTitle: 'Coming soon | Já Fui Ecobags',
    privacyTitle: 'Privacy policy | Já Fui Ecobags',
    termsTitle: 'Terms and conditions | Já Fui Ecobags',
    careTitle: 'Washing instructions | Já Fui Ecobags',
    careDescription: 'How to wash your Já Fui piece: machine wash at 30 °C at most, no spin, and dry in the shade.',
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
