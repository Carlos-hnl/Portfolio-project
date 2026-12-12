/*
  ================================================================
  DADOS DO SITE: é aqui que você edita o conteúdo.
  O passo a passo para adicionar obras está no README.md.
  ================================================================

  Regras simples:
  - Texto sempre entre aspas: "assim".
  - Cada item termina com vírgula.
  - Campo vazio ("") não aparece no site.
*/

// ---------------- Contato e informações gerais ----------------
const SITE = {
  nome: "Carlos HNL",
  descricao: "Artista visual e ilustrador.",
  email: "carloshnl.art@gmail.com",
  instagram: "carlos_hnl",          // só o usuário, sem @
  whatsapp: "",                     // só números: 55 (Brasil) + DDD + número; vazio = não aparece no site

  // ---- Pedido online de prints (formulário + Pix) ----
  // Enquanto algum destes estiver vazio, os prints continuam com os botões de WhatsApp/e-mail.
  formulario: "8c8537e1-8983-4d36-bbd6-5bfee0e3141b", // chave de acesso do Web3Forms (web3forms.com), que envia os pedidos para o seu e-mail
  // Pagamento por cartão/Pix pelo Mercado Pago, pelo servidor da pasta servidor/.
  // ativo: false esconde a opção; para testar, abra pedido.html?testar-pagamento
  pagamentoOnline: {
    url: "https://carloshnl-pagamentos.carloshnl-art.workers.dev",
    ativo: true,
    // Também oferecer o Pix direto (QR code na página, conferido à mão)?
    // Com o pagamento online desligado, o Pix direto volta sozinho.
    pixDireto: false,
  },
  pix: {
    chave: "carloshnl.art@gmail.com", // sua chave Pix
    nome: "Carlos H Nascimento",    // nome do recebedor, como no banco (até 25 letras, sem acento)
    cidade: "Sao Goncalo",          // cidade do recebedor (até 15 letras, sem acento)
  },
};

// ---------------- Prints (reproduções) ----------------
// Valem para todas as obras que tiverem  prints: true  em "venda".
const PRINTS = {
  papel: "Papel couchê semibrilho 250 g/m²",
  observacao: "Assinados à mão.",
  tamanhos: [
    { nome: "A4", medida: "21 × 29,7 cm", valor: 35 },   // valor em reais, sem o frete
    { nome: "A3", medida: "29,7 × 42 cm", valor: 45 },
  ],

  // Print já emoldurado: preço na mesma ordem dos tamanhos (A4, A3).
  // ativo: false esconde a opção de moldura no site.
  moldura: {
    ativo: true,
    valores: [70, 80],
    descricao: "Moldura pronta para pendurar.",
  },

  // Frete por pedido, em reais, de acordo com a região do CEP.
  // Regiões: RJ, Sudeste (SP, MG, ES), Sul, Centro-Oeste, Nordeste, Norte.
  //   semMoldura: um valor por região, vale para A4 e A3.
  //   comMoldura: um valor por região para cada tamanho.
  //   null = frete combinado por mensagem para aquela região.
  //   adicional: quanto soma cada peça a mais no mesmo pedido.
  frete: {
    // Valores das cotações do Melhor Envio (com seguro), arredondados para baixo em múltiplos de 5.
    semMoldura: { "RJ": 10, "Sudeste": 20, "Sul": 20, "Centro-Oeste": 25, "Nordeste": 30, "Norte": 30 },
    comMoldura: {
      A4: { "RJ": 15, "Sudeste": 25, "Sul": 25, "Centro-Oeste": 30, "Nordeste": 35, "Norte": 35 },
      A3: { "RJ": 20, "Sudeste": 30, "Sul": 30, "Centro-Oeste": 35, "Nordeste": 40, "Norte": 40 },
    },
    adicional: { semMoldura: 0, comMoldura: 0 },
  },
};

// ---------------- Categorias ----------------
// Viram filtros na galeria. Use  categoria: "pintura"  na obra.
// Obras sem série e sem categoria aparecem no filtro "Desenhos".
const CATEGORIAS = {
  pintura: "Pinturas",
};

// ---------------- Ordem da galeria ----------------
// Grupos na ordem em que aparecem na página inicial. Dentro de cada grupo,
// vale a ordem da lista OBRAS abaixo (as mais fortes primeiro).
// "desenhos" = obras sem série e sem categoria.
const ORDEM_GALERIA = ["desenhos", "contorcionismo", "pintura", "quadrinhos"];

// ---------------- Séries ----------------
const SERIES = {
  quadrinhos: {
    nome: "Quadrinhos",
    texto: "Tiras curtas em grafite sobre o cotidiano, a infância e o que se passa dentro da cabeça.",
  },
  contorcionismo: {
    nome: "Flagrantes",
    texto: "Figuras que se dobram sobre si mesmas, com a cabeça substituída por um círculo de luz.",
  },
};

/* ---------------- Obras ----------------

  Modelo para copiar (apague os campos que não usar):

  {
    id: "nome-do-arquivo",          // nome da imagem em img/originais, sem extensão
    titulo: "Título da obra",
    serie: "",                      // id de uma série acima, ou ""
    categoria: "",                  // "pintura" para óleo, giz pastel etc.; "" para desenho
    ano: "2025",
    tecnica: "Grafite sobre papel", // ex.: "Óleo sobre tela", "Fotografia digital"
    dimensoes: "30 × 42 cm",
    descricao: "Texto curto sobre a obra.",
    alt: "Descrição do que aparece na imagem (para leitores de tela e Google).",
    destaque: false,                // true = aparece no topo da página inicial
    venda: {
      original: {
        status: "disponivel",       // "disponivel", "reservado", "vendido" ou "" (não está à venda)
        preco: "R$ 1.200",          // ou "" para "Sob consulta"
        observacao: "Acompanha moldura.",
      },
      prints: true,                 // true = vende reproduções nos tamanhos de PRINTS
    },
  },
*/

const OBRAS = [
  {
    id: "inalcancavel",
    titulo: "Inalcançável",
    serie: "",
    ano: "2024",
    tecnica: "Grafite sobre papel",
    dimensoes: "A4",
    descricao: "",
    alt: "Uma mão gigante segura um círculo luminoso acima de um pé enorme, por onde pequenas figuras humanas tentam escalar.",
    venda: { original: { status: "", preco: "" }, prints: true },
  },
  {
    id: "livro-fechado",
    titulo: "Livro Fechado",
    serie: "",
    ano: "2024",
    tecnica: "Grafite sobre papel",
    dimensoes: "A4",
    descricao: "",
    alt: "Homem de terno sem cabeça, com a lua no lugar do rosto, caminhando por uma rua de pedra à noite com um livro sob o braço, enquanto dois cães latem.",
    destaque: true,
    venda: { original: { status: "", preco: "" }, prints: true },
  },
  {
    id: "rastro",
    titulo: "Rastro",
    serie: "",
    ano: "2025",
    tecnica: "Grafite sobre papel",
    dimensoes: "A5",
    descricao: "",
    alt: "Pequena figura caminhando sobre a borda de uma folha enorme, sob uma lua cheia.",
    venda: { original: { status: "", preco: "" }, prints: true },
  },
  {
    id: "desespero",
    titulo: "Desespero",
    serie: "",
    ano: "2025",
    tecnica: "Grafite sobre papel",
    dimensoes: "A5",
    descricao: "",
    alt: "Rosto deformado com a boca aberta num grito cheio de dentes, apertado por mãos que cobrem a cabeça.",
    venda: { original: { status: "", preco: "" }, prints: true },
  },
  {
    id: "boteco",
    titulo: "Boteco",
    serie: "",
    ano: "2023",
    tecnica: "Grafite sobre papel",
    dimensoes: "A5",
    descricao: "",
    alt: "Rosto enorme e furioso de um homem com cigarro atrás da orelha, a língua estendida sobre a mesa de um bar; sobre ela caminha uma pequena figura magra, entre um copo, papéis amassados e uma parede de tijolos.",
    venda: { original: { status: "", preco: "" }, prints: true },
  },
  {
    id: "etereo",
    titulo: "Etéreo",
    serie: "",
    ano: "2023",
    tecnica: "Grafite sobre papel",
    dimensoes: "A5",
    descricao: "",
    alt: "Perfil de um homem idoso de olhos fechados à direita, sobre fundo negro; seu dedo estendido avança horizontalmente e dele pende uma pequena figura esquelética.",
    venda: { original: { status: "", preco: "" }, prints: true },
  },
  {
    id: "ao-vento-musica",
    titulo: "Ao Vento, música.",
    serie: "",
    ano: "2024",
    tecnica: "Grafite e tinta acrílica sobre papel",
    dimensoes: "A5",
    descricao: "",
    alt: "Homem de barba e cabelos soprados pelo vento, sentado de pernas cruzadas e abraçado a um violão, em traços arrastados como se o vento levasse tudo.",
    venda: { original: { status: "", preco: "" }, prints: false },
  },
  {
    id: "livro-aberto",
    titulo: "Livro Aberto",
    serie: "",
    ano: "2024",
    tecnica: "Grafite sobre papel",
    dimensoes: "A5",
    descricao: "",
    alt: "Figura de paletó cuja cabeça é um livro aberto com um olho desenhado nas páginas.",
    venda: { original: { status: "", preco: "" }, prints: true },
  },
  {
    id: "jardim",
    titulo: "Jardim",
    serie: "",
    ano: "2025",
    tecnica: "Grafite sobre papel",
    dimensoes: "A5",
    descricao: "",
    alt: "Figura de gorro pontudo, como um gnomo, escondida entre cogumelos gigantes e mato escuro.",
    venda: { original: { status: "", preco: "" }, prints: true },
  },
  {
    id: "soco-no-estomago",
    titulo: "Soco no Estômago",
    serie: "",
    ano: "2026",
    tecnica: "Grafite sobre papel",
    dimensoes: "A5",
    descricao: "",
    alt: "Figura masculina magra e nua arremessada para trás no ar, com o tronco arqueado, os braços abertos e as pernas desencontradas, sobre fundo branco.",
    venda: { original: { status: "", preco: "" }, prints: true },
  },
  {
    id: "contorcionismo-1",
    titulo: "Flagrante I",
    serie: "contorcionismo",
    ano: "2024",
    tecnica: "Grafite sobre papel",
    dimensoes: "A5",
    descricao: "",
    alt: "Figura magra curvada para a frente, apoiada nos pés e nas mãos, com a cabeça dentro de um círculo branco.",
    venda: { original: { status: "", preco: "" }, prints: true },
  },
  {
    id: "contorcionismo-2",
    titulo: "Flagrante II",
    serie: "contorcionismo",
    ano: "2024",
    tecnica: "Grafite sobre papel",
    dimensoes: "A5",
    descricao: "",
    alt: "Figura agachada abraçando os joelhos, com a cabeça dentro de um círculo branco.",
    venda: { original: { status: "", preco: "" }, prints: true },
  },
  {
    id: "contorcionismo-3",
    titulo: "Flagrante III",
    serie: "contorcionismo",
    ano: "2024",
    tecnica: "Grafite sobre papel",
    dimensoes: "A5",
    descricao: "",
    alt: "Figura em ponte, com o rosto de cabeça para baixo dentro de um círculo branco entre as pernas.",
    venda: { original: { status: "", preco: "" }, prints: true },
  },
  {
    id: "janela-lateral",
    titulo: "Janela Lateral",
    serie: "",
    categoria: "pintura",
    ano: "2026",
    tecnica: "Óleo sobre tela",
    dimensoes: "80 × 60 cm",
    descricao: "",
    alt: "Homem tocando violão, iluminado pela luz que entra por uma janela, enquanto a sombra de uma criança se projeta na parede clara ao lado.",
    fotos: [                        // fotos extras (detalhes, a tela no ambiente)
      { id: "janela-lateral-2", legenda: "A tela" },
      { id: "janela-lateral-3", legenda: "Detalhe" },
      { id: "janela-lateral-4", legenda: "Detalhe" },
    ],
    venda: { original: { status: "disponivel", preco: "R$ 2.000", observacao: "Frete a combinar." }, prints: false },
  },
  {
    id: "presa",
    titulo: "Presa",
    serie: "",
    categoria: "pintura",
    ano: "2026",
    tecnica: "Giz pastel oleoso e tinta óleo sobre papel",
    dimensoes: "A5",
    descricao: "",
    alt: "Coruja-das-torres de asas abertas descendo sobre um amontoado de figuras em tons de vermelho e roxo, contra um fundo preto.",
    venda: { original: { status: "", preco: "" }, prints: true },
  },
  {
    id: "portal",
    titulo: "Portal",
    serie: "",
    categoria: "pintura",
    ano: "2024",
    tecnica: "Óleo sobre papel",
    dimensoes: "A4",
    descricao: "",
    alt: "Figura nua encolhida dentro de uma fenda luminosa alaranjada, cercada por mechas escuras como cabelos, com um ponto de luz no alto.",
    venda: { original: { status: "disponivel", preco: "R$ 200", observacao: "Frete a combinar." }, prints: true },
  },
  {
    id: "cama",
    titulo: "Cama",
    serie: "",
    categoria: "pintura",
    ano: "2025",
    tecnica: "Óleo sobre tela",
    dimensoes: "50 x 50 cm",
    descricao: "",
    alt: "Cama vista de cima, em tons de ocre e marrom, sobre um fundo verde-amarelado, com uma pequena figura agarrada à lateral.",
    fotos: [
      { id: "cama-2", legenda: "A tela" },
      { id: "cama-3", legenda: "Detalhe" },
    ],
    venda: { original: { status: "disponivel", preco: "R$ 500", observacao: "Frete a combinar." }, prints: false },
  },
  {
    id: "sombras-no-centro",
    titulo: "Sombras no Centro",
    serie: "",
    categoria: "pintura",
    ano: "2026",
    tecnica: "Óleo sobre tela",
    dimensoes: "40 x 30 cm",
    descricao: "",
    alt: "Beco estreito entre paredes de madeira, com figuras encostadas e sentadas nas laterais e um rosto careca em primeiro plano.",
    venda: { original: { status: "disponivel", preco: "R$ 400", observacao: "Frete a combinar." }, prints: false },
  },
  {
    id: "faminto",
    titulo: "Faminto",
    serie: "",
    categoria: "pintura",
    ano: "2025",
    tecnica: "Giz pastel oleoso sobre papel",
    dimensoes: "13 x 21 cm",
    descricao: "",
    alt: "Figura escura de olhos vermelhos com as mãos unidas diante de um prato azul vazio, onde uma pequena pessoa está sentada, sobre uma mesa vermelha.",
    venda: { original: { status: "", preco: "" }, prints: true },
  },
  {
    id: "cerebro",
    titulo: "Cérebro",
    serie: "quadrinhos",
    ano: "2024",
    tecnica: "Grafite sobre papel",
    dimensoes: "A4",
    descricao: "",
    alt: "Página de quadrinhos: uma figura atravessa túneis e escadas até um cérebro sobre um pedestal e pergunta \"E agora? O que faço?\". Um homem desenhando à mesa responde \"Des-liga.\"",
    venda: { original: { status: "", preco: "" }, prints: true },
  },
  {
    id: "eles-funcionam",
    titulo: "Eles funcionam",
    serie: "quadrinhos",
    ano: "2026",
    tecnica: "Grafite sobre papel",
    dimensoes: "A4",
    descricao: "",
    alt: "Tirinha em três quadros: homem careca aproxima os dedos dos próprios olhos, cobre-os e diz \"É, eles funcionam. Eu realmente vejo o que vejo.\"",
    venda: { original: { status: "", preco: "" }, prints: true },
  },
  {
    id: "pula-pula",
    titulo: "Pula-Pula",
    serie: "quadrinhos",
    ano: "2024",
    tecnica: "Grafite sobre papel",
    dimensoes: "A4",
    descricao: "",
    alt: "Tirinha em três quadros: crianças pulando numa cama elástica cercada por rede, o rosto de um menino rindo e as crianças flutuando no escuro como no espaço.",
    venda: { original: { status: "", preco: "" }, prints: true },
  },
  {
    id: "morto-vivo",
    titulo: "Morto-Vivo",
    serie: "quadrinhos",
    ano: "2024",
    tecnica: "Grafite sobre papel",
    dimensoes: "A4",
    descricao: "",
    alt: "Tirinha em três quadros: homem deitado na cama olhando o celular, cada vez mais abatido. No último quadro ele diz \"Mas eu tô vivo!\" e a legenda responde \"Exatamente...\".",
    venda: { original: { status: "", preco: "" }, prints: true },
  },
];

/* ---------------- Livros ----------------

  Livros que você ilustrou. Cada um ganha uma página própria (livro.html?id=...)
  com capa, ficha, galeria de ilustrações e, se quiser, venda.

  As imagens vão em img/originais/ como as obras. Dica de nomes:
    capa:          nome-do-livro-capa.jpg
    ilustrações:   nome-do-livro-01.jpg, nome-do-livro-02.jpg, ...

  Modelo para copiar:
  {
    id: "nome-do-livro",
    titulo: "Título do Livro",
    trabalho: "Ilustrações",         // ex.: "Ilustrações", "Capa", "Capa e ilustrações"
    tipo: "Livro infantil",          // ex.: "Livro infantil", "Romance", "Poesia"
    autor: "Nome do autor",
    editora: "Nome da editora",      // ou "Independente"
    ano: "2025",
    paginas: "32",
    descricao: "Sobre o livro e sobre o seu trabalho nele.",
    capa: "nome-do-livro-capa",      // id da imagem da capa
    ilustracoes: [                   // ids das imagens; legenda (aparece no site) e alt (descrição para leitores de tela) são opcionais
      { id: "nome-do-livro-01", legenda: "Página dupla de abertura" },
      { id: "nome-do-livro-02", legenda: "" },
    ],
    venda: {
      status: "disponivel",          // "disponivel", "esgotado" ou "" (não está à venda)
      preco: "R$ 45",                // ou "" para "Sob consulta"
      link: "",                      // link de uma loja (editora, Amazon...). Vazio = pedido por WhatsApp/e-mail
      observacao: "Exemplar autografado.",
    },
  },
*/

const LIVROS = [
  {
    id: "menino-literal",
    titulo: "O Menino Literal",
    trabalho: "Capa e ilustrações",
    tipo: "Livro infantil",
    autor: "Cleia Nascimento",
    editora: "Xará",
    ano: "2026",
    paginas: "",
    descricao: "Este menino curioso entende tudo ao pé da letra, do jeitinho que está no dicionário. Por causa disso, às vezes, parece que o mundo fica... Sem pé nem cabeça!",
    capa: "menino-literal-capa",
    ilustracoes: [
      { id: "menino-literal-01", legenda: "", alt: "Menino lendo um livro numa poltrona enorme, cercado de pontos de interrogação vermelhos, enquanto dois adultos conversam ao fundo." },
      { id: "menino-literal-02", legenda: "", alt: "Menino tocando os dentes de um cavalo sorridente num gramado, ao lado de uma caixa de presente aberta." },
      { id: "menino-literal-04", legenda: "", alt: "Menino sentado na cama à noite, cercado de monstrinhos coloridos espalhados pelo quarto." },
      { id: "menino-literal-07", legenda: "", alt: "Menino e colegas de uniforme escolar, com uma menina assustada em primeiro plano." },
    ],
    venda: {
      status: "",                   // "disponivel" quando for vender
      preco: "",
      link: "",
      observacao: "",
    },
  },
  {
    id: "mamae-brinca-comigo",
    titulo: "Mamãe, brinca comigo?",
    trabalho: "Capa e ilustrações",
    tipo: "Livro infantil",
    autor: "Cleia Nascimento",
    editora: "Litteris",
    ano: "2023",
    paginas: "",
    descricao: "",
    capa: "mamae-brinca-capa",
    ilustracoes: [
      { id: "mamae-brinca-01", legenda: "", alt: "Menino de cabelo cacheado à mesa do lanche, olhando sério para a mãe sorridente, com sanduíches e copos de suco." },
      { id: "mamae-brinca-02", legenda: "", alt: "Menino sentado na grama sob uma árvore, imaginando um homem de terno que olha o relógio, em tons de cinza." },
      { id: "mamae-brinca-03", legenda: "", alt: "Menino de jaleco e óculos de proteção puxa a alavanca de uma máquina num laboratório, com várias mulheres iguais enfileiradas." },
    ],
    venda: {
      status: "",                   // "disponivel" quando for vender
      preco: "",
      link: "",
      observacao: "",
    },
  },
  {
    id: "impressoes-em-versos",
    titulo: "Impressões em versos",
    trabalho: "Capa",
    tipo: "Poesia",
    autor: "Cleia Nascimento",
    editora: "Autografia",
    ano: "2021",
    paginas: "",
    descricao: "",
    capa: "impressoes-em-versos-capa",
    ilustracoes: [],
    venda: {
      status: "",                   // "disponivel" quando for vender
      preco: "",
      link: "",
      observacao: "",
    },
  },
];

// ---------------- Página Sobre ----------------
const SOBRE = {
  foto: "artista",                  // id da imagem do retrato
  titulo: "Um traço para cada inquietação.",
  bio: [
    "Sou um artista visual que explora emoções humanas por meio do grafite e da pintura a óleo. Cada obra é um fragmento de sentimentos e inquietações que muitas vezes me são revelados durante o processo de produção, ganhando forma no contraste entre luz e sombra.",
    "Meu trabalho transita entre o figurativo e o abstrato, com metáforas visuais e símbolos que buscam provocar reflexão e despertar sensações muitas vezes desconfortáveis em quem observa.",
  ],
  local: "",                        // ex.: "Vive e trabalha em Niterói, RJ"

  // Listas do currículo. Seções vazias não aparecem.
  // Modelo: { ano: "2025", texto: "Nome da exposição — Galeria, Cidade" },
  exposicoes: [
  ],
  formacao: [
  ],
  publicacoes: [
  ],

  // Perguntas frequentes. Revise as respostas para que reflitam como você trabalha.
  faq: [
    {
      pergunta: "Como compro um print?",
      resposta: "Abra a obra, escolha a opção (A4 ou A3, com ou sem moldura) e, se quiser, digite seu CEP para ver o frete na hora. Depois clique em \"Adicionar ao carrinho\". Dá para juntar várias obras num pedido só. No carrinho, preencha seus dados de entrega e siga para o pagamento pelo Mercado Pago, com cartão de crédito (com parcelamento) ou Pix. Se quiser, peça uma dedicatória no formulário.",
    },
    {
      pergunta: "Quanto custam os prints e o frete?",
      resposta: "A4 (21 × 29,7 cm) sai por R$ 35 e A3 (29,7 × 42 cm) por R$ 45. Com moldura, A4 sai por R$ 70 e A3 por R$ 80. O frete é calculado pelo CEP, por região, e é um valor só por pedido, para qualquer quantidade de prints.",
    },
    {
      pergunta: "Como sei que o meu pedido foi confirmado?",
      resposta: "A confirmação é automática: aparece assim que o pagamento é aprovado pelo Mercado Pago, e o comprovante vai para o seu e-mail. Quando o print for postado, você recebe o código de rastreio.",
    },
    {
      pergunta: "Como compro um original?",
      resposta: "Os originais são peças únicas e o frete depende do tamanho e do endereço. Na página da obra, fale comigo por e-mail (a mensagem já vai pronta) ou pela DM do Instagram, e eu respondo com o valor do frete e a forma de pagamento.",
    },
    {
      pergunta: "Qual a diferença entre o original e o print?",
      resposta: "O original é a peça única, feita à mão. O print é uma reprodução impressa sob demanda e assinada.",
    },
    {
      pergunta: "Você envia para todo o Brasil?",
      resposta: "Sim. Os prints vão por transportadora, com rastreio e frete calculado pelo CEP no próprio pedido; para originais, o envio é combinado de acordo com o seu endereço. Em São Gonçalo e Niterói, dá para combinar entrega em mãos pela DM do Instagram.",
    },
    {
      pergunta: "Aceita encomendas e trabalhos de ilustração?",
      resposta: "Sim: retratos, ilustrações, capas de álbuns, capas de livros e livros ilustrados. Conte o que você imagina por e-mail ou pela DM do Instagram e eu respondo com uma proposta de prazo e valor.",
    },
    {
      pergunta: "Posso usar as imagens do site?",
      resposta: "As obras são protegidas por direitos autorais. Para qualquer uso, inclusive em redes sociais com fins comerciais, entre em contato antes.",
    },
  ],
};
