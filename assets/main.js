/*
  Comportamento do site.
  - O conteúdo (obras, preços, textos) fica em assets/obras.js.
  - O tamanho das imagens fica em assets/imagens.js (gerado automaticamente).
  Cada página tem <body data-pagina="..."> e aqui rodamos só o que ela precisa.
*/

// =============== Utilidades ===============

const $ = (seletor, raiz = document) => raiz.querySelector(seletor);
const $$ = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];

// Protege textos vindos dos dados antes de colocá-los no HTML
function esc(texto = "") {
  return String(texto).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const ESTA_PAGINA = document.body.dataset.pagina;

function caminhoImagem(id, tamanho = 800) {
  const versao = typeof IMAGENS !== "undefined" && IMAGENS[id] && IMAGENS[id][2];
  return `img/obras/${id}-${tamanho}.webp${versao ? `?v=${versao}` : ""}`;
}

function medidas(id) {
  return (typeof IMAGENS !== "undefined" && IMAGENS[id]) || [800, 800];
}

// <img> responsivo: miniatura de 800px e versão de 1600px para telas grandes
function imgHTML(id, alt, { sizes = "(max-width: 700px) 90vw, 30vw", lazy = true, classe = "" } = {}) {
  const [l, a] = medidas(id);
  return `<img src="${caminhoImagem(id)}"
    srcset="${caminhoImagem(id)} ${l}w, ${caminhoImagem(id, 1600)} ${l * 2}w"
    sizes="${sizes}" width="${l}" height="${a}" alt="${esc(alt)}"
    ${lazy ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async" ${classe ? `class="${classe}"` : ""}>`;
}

const linkObra = (obra) => `obra.html?id=${encodeURIComponent(obra.id)}`;
const obraPorId = (id) => OBRAS.find((o) => o.id === id);
const nomeSerie = (obra) => (obra.serie && SERIES[obra.serie] ? SERIES[obra.serie].nome : "");

// Links de pedido com a mensagem já escrita
const linkWhatsApp = (mensagem = "") =>
  `https://wa.me/${SITE.whatsapp}${mensagem ? `?text=${encodeURIComponent(mensagem)}` : ""}`;
const linkEmail = (assunto, mensagem) =>
  `mailto:${SITE.email}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(mensagem)}`;
// Conversa direta (DM) no Instagram
const linkDM = () => `https://ig.me/m/${encodeURIComponent(SITE.instagram)}`;
// "por e-mail ou pela DM do Instagram", com a mensagem já escrita no e-mail
const contatoLinks = (assunto, mensagem) =>
  `<a href="${linkEmail(assunto, mensagem)}">por e-mail</a>` +
  (SITE.instagram ? ` ou <a href="${linkDM()}" target="_blank" rel="noopener">pela DM do Instagram</a>` : "");

// Ícone de marca (arquivo em assets/icones), herda a cor do texto
const icone = (nome) => `<span class="icone icone-${nome}" aria-hidden="true"></span>`;

// "5521988300006" -> "(21) 98830-0006"
function telefoneLegivel(numero = "") {
  const n = numero.replace(/^55/, "");
  return n.length >= 10 ? `(${n.slice(0, 2)}) ${n.slice(2, -4)}-${n.slice(-4)}` : numero;
}

// Pedido online de prints: só liga quando o formulário (Web3Forms) e o Pix estão configurados
function pedidosAtivos() {
  return Boolean(SITE.formulario && SITE.pix && SITE.pix.chave && SITE.pix.nome && SITE.pix.cidade);
}
const linkPedidoPrint = (obra, tamanho = 0, moldura = false, cep = "") =>
  `pedido.html?obra=${encodeURIComponent(obra.id)}&tamanho=${tamanho}${moldura ? "&moldura=1" : ""}${cep ? `&cep=${cep}` : ""}`;

// Par de botões: WhatsApp (principal) e e-mail; sem WhatsApp, e-mail (principal) e DM do Instagram
function botoesPedido(assunto, mensagem, { secundario = false } = {}) {
  const email = `<a class="botao botao-linha" href="${linkEmail(assunto, mensagem)}">Pedir por e-mail</a>`;
  if (!SITE.whatsapp) {
    const dm = SITE.instagram ? `<a class="botao botao-linha" href="${linkDM()}" target="_blank" rel="noopener">Chamar no Instagram</a>` : "";
    return `<div class="pedido-botoes">${email.replace("botao botao-linha", secundario ? "botao botao-linha" : "botao")}${dm}</div>`;
  }
  return `<div class="pedido-botoes">
    <a class="botao${secundario ? " botao-linha" : ""}" href="${linkWhatsApp(mensagem)}" target="_blank" rel="noopener">Pedir pelo WhatsApp</a>
    ${email}
  </div>`;
}

// =============== Regras de venda ===============

const STATUS = { disponivel: "Disponível", reservado: "Reservado", vendido: "Vendido" };

const original = (obra) => (obra.venda && obra.venda.original) || {};
const statusOriginal = (obra) => original(obra).status || "";
const originalAVenda = (obra) => ["disponivel", "reservado"].includes(statusOriginal(obra));
const temPrint = (obra) => Boolean(obra.venda && obra.venda.prints);
const precoOriginal = (obra) => original(obra).preco || "Sob consulta";

// Livros
const linkLivro = (livro) => `livro.html?id=${encodeURIComponent(livro.id)}`;
const vendaLivro = (livro) => livro.venda || {};
const livroAVenda = (livro) => vendaLivro(livro).status === "disponivel";
const precoLivro = (livro) => vendaLivro(livro).preco || "Sob consulta";
const capaLivro = (livro) => livro.capa || (livro.ilustracoes && livro.ilustracoes[0] && livro.ilustracoes[0].id) || "";

// Valores em reais -> "R$ 30"
const reais = (n) => `R$ ${Number(n).toLocaleString("pt-BR")}`;

// ---------- Frete e moldura dos prints (configurados em PRINTS, obras.js) ----------
const REGIOES = {
  "RJ": ["RJ"],
  "Sudeste": ["SP", "MG", "ES"],
  "Sul": ["PR", "SC", "RS"],
  "Centro-Oeste": ["DF", "GO", "MT", "MS"],
  "Nordeste": ["AL", "BA", "CE", "MA", "PB", "PE", "PI", "RN", "SE"],
  "Norte": ["AC", "AM", "AP", "PA", "RO", "RR", "TO"],
};
const regiaoDaUF = (uf) => Object.keys(REGIOES).find((r) => REGIOES[r].includes(uf));
const molduraAtiva = () => Boolean(PRINTS.moldura && PRINTS.moldura.ativo);
const valorPrint = (i, moldura = false) =>
  moldura ? Number(PRINTS.moldura.valores[i]) || 0 : PRINTS.tamanhos[i].valor;
const rotuloPrint = (i, moldura = false) => `${PRINTS.tamanhos[i].nome}${moldura ? " com moldura" : ""}`;

// Opções de compra: A4, A3 e, com a moldura ativa, A4 e A3 com moldura
const opcoesPrint = () => [
  ...PRINTS.tamanhos.map((_, i) => ({ i, moldura: false })),
  ...(molduraAtiva() ? PRINTS.tamanhos.map((_, i) => ({ i, moldura: true })) : []),
];
function opcoesPrintHTML(selTamanho = 0, selMoldura = false) {
  return opcoesPrint()
    .map(({ i, moldura }) => {
      const t = PRINTS.tamanhos[i];
      const v = valorPrint(i, moldura);
      const marcado = i === selTamanho && moldura === selMoldura ? "checked" : "";
      return `
      <label>
        <input type="radio" name="opcao" value="${i}-${moldura ? 1 : 0}" ${marcado}>
        <span><strong>${esc(rotuloPrint(i, moldura))}</strong> ${esc(t.medida)}</span>
        <em>${v ? reais(v) : "Sob consulta"}</em>
      </label>`;
    })
    .join("");
}
const lerOpcao = (valor) => {
  const [i, m] = String(valor).split("-");
  return { tamanho: Number(i) || 0, moldura: m === "1" };
};

// Estado pelo CEP (faixas dos Correios), sem depender de serviço externo
const FAIXAS_CEP = [
  [1000, 19999, "SP"], [20000, 28999, "RJ"], [29000, 29999, "ES"], [30000, 39999, "MG"],
  [40000, 48999, "BA"], [49000, 49999, "SE"], [50000, 56999, "PE"], [57000, 57999, "AL"],
  [58000, 58999, "PB"], [59000, 59999, "RN"], [60000, 63999, "CE"], [64000, 64999, "PI"],
  [65000, 65999, "MA"], [66000, 68899, "PA"], [68900, 68999, "AP"], [69000, 69299, "AM"],
  [69300, 69399, "RR"], [69400, 69899, "AM"], [69900, 69999, "AC"], [70000, 72799, "DF"],
  [72800, 72999, "GO"], [73000, 73699, "DF"], [73700, 76799, "GO"], [76800, 76999, "RO"],
  [77000, 77999, "TO"], [78000, 78899, "MT"], [79000, 79999, "MS"], [80000, 87999, "PR"],
  [88000, 89999, "SC"], [90000, 99999, "RS"],
];
function ufDoCEP(cep) {
  const d = String(cep || "").replace(/\D/g, "");
  if (d.length !== 8) return "";
  const n = Number(d.slice(0, 5));
  const f = FAIXAS_CEP.find(([a, b]) => n >= a && n <= b);
  return f ? f[2] : "";
}
const mascaraCEP = (v) => String(v).replace(/\D/g, "").slice(0, 8).replace(/^(\d{5})(\d)/, "$1-$2");

function tabelaFrete(moldura, i) {
  const f = PRINTS.frete;
  if (typeof f === "number" || !f) return null;
  return moldura ? (f.comMoldura || {})[PRINTS.tamanhos[i].nome] || {} : f.semMoldura || {};
}
// número = valor; null = combinar por mensagem; undefined = falta o estado
function freteCalculado({ uf, tamanho, moldura, quantidade = 1 }) {
  if (typeof PRINTS.frete === "number") return PRINTS.frete;
  const regiao = regiaoDaUF(uf);
  if (!regiao) return undefined;
  const base = tabelaFrete(moldura, tamanho)[regiao];
  if (base === null || base === undefined) return null;
  const extra = Number(((PRINTS.frete.adicional || {})[moldura ? "comMoldura" : "semMoldura"]) || 0);
  return base + extra * (quantidade - 1);
}
// =============== Carrinho ===============
// Guardado no navegador da pessoa (localStorage). Cada item:
// { obra: "id", tamanho: 0, moldura: false, quantidade: 1 }
const CHAVE_CARRINHO = "carloshnl-carrinho";
const QTD_MAXIMA_ITEM = 10;
const ITENS_MAXIMOS = 20;
const chaveItem = (i) => `${i.obra}|${i.tamanho}|${i.moldura ? 1 : 0}`;
function itemValido(i) {
  const obra = i && obraPorId(i.obra);
  return Boolean(
    obra && temPrint(obra) &&
    Number.isInteger(i.tamanho) && i.tamanho >= 0 && i.tamanho < PRINTS.tamanhos.length &&
    (!i.moldura || molduraAtiva()) &&
    Number.isInteger(i.quantidade) && i.quantidade >= 1
  );
}
const carrinho = {
  ler() {
    try {
      const v = JSON.parse(localStorage.getItem(CHAVE_CARRINHO) || "[]");
      return Array.isArray(v)
        ? v.filter(itemValido).map((i) => ({ ...i, moldura: Boolean(i.moldura), quantidade: Math.min(i.quantidade, QTD_MAXIMA_ITEM) }))
        : [];
    } catch {
      return [];
    }
  },
  salvar(itens) {
    try {
      localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(itens.slice(0, ITENS_MAXIMOS)));
    } catch { /* navegador sem armazenamento: o carrinho dura só nesta página */ }
    atualizarContadorCarrinho();
  },
  adicionar({ obra, tamanho = 0, moldura = false, quantidade = 1 }) {
    const novo = { obra, tamanho: Number(tamanho), moldura: Boolean(moldura), quantidade };
    if (!itemValido(novo)) return false;
    const itens = carrinho.ler();
    const existente = itens.find((i) => chaveItem(i) === chaveItem(novo));
    if (existente) existente.quantidade = Math.min(existente.quantidade + quantidade, QTD_MAXIMA_ITEM);
    else itens.push(novo);
    carrinho.salvar(itens);
    return true;
  },
  alterar(chave, delta) {
    const itens = carrinho.ler();
    const item = itens.find((i) => chaveItem(i) === chave);
    if (item) item.quantidade = Math.min(Math.max(item.quantidade + delta, 1), QTD_MAXIMA_ITEM);
    carrinho.salvar(itens);
  },
  remover(chave) {
    carrinho.salvar(carrinho.ler().filter((i) => chaveItem(i) !== chave));
  },
  limpar() {
    carrinho.salvar([]);
  },
  contar() {
    return carrinho.ler().reduce((s, i) => s + i.quantidade, 0);
  },
};
function atualizarContadorCarrinho() {
  const link = $(".carrinho-link");
  if (!link) return;
  const n = carrinho.contar();
  const contador = link.querySelector("span");
  contador.hidden = n === 0;
  contador.textContent = n;
  link.setAttribute("aria-label", `Carrinho, ${n} ${n === 1 ? "item" : "itens"}`);
}
// Frete do carrinho: um envio só. Vale a tabela do item mais caro de enviar,
// e cada peça a mais soma o "adicional" do seu tipo (hoje R$ 0).
// número = valor; null = combinar; undefined = falta o estado
function freteCarrinho(uf, itens) {
  if (!itens.length) return 0;
  if (typeof PRINTS.frete === "number") return PRINTS.frete;
  const regiao = regiaoDaUF(uf);
  if (!regiao) return undefined;
  const adicional = PRINTS.frete.adicional || {};
  let base = -1, baseTipo = null, extras = 0;
  for (const i of itens) {
    const valor = tabelaFrete(i.moldura, i.tamanho)[regiao];
    if (valor === null || valor === undefined) return null;
    const tipo = i.moldura ? "comMoldura" : "semMoldura";
    extras += Number(adicional[tipo] || 0) * i.quantidade;
    if (valor > base) { base = valor; baseTipo = tipo; }
  }
  return base + extras - Number(adicional[baseTipo] || 0);
}
const subtotalCarrinho = (itens) => itens.reduce((s, i) => s + valorPrint(i.tamanho, i.moldura) * i.quantidade, 0);

// Valor único quando o frete dos prints simples é igual no Brasil todo
function freteFixo() {
  if (typeof PRINTS.frete === "number") return PRINTS.frete;
  const v = Object.values((PRINTS.frete || {}).semMoldura || {});
  const extra = Number(((PRINTS.frete || {}).adicional || {}).semMoldura || 0);
  return v.length && !extra && v.every((x) => x === v[0]) ? v[0] : null;
}
function freteMinimo() {
  const v = Object.values((PRINTS.frete || {}).semMoldura || {}).filter((x) => typeof x === "number");
  return v.length ? Math.min(...v) : null;
}
const freteTexto = () => {
  const fixo = freteFixo();
  if (fixo !== null) return fixo ? `Frete fixo: ${reais(fixo)} para qualquer tamanho.` : "Frete grátis.";
  return "Frete calculado pelo CEP.";
};

// Preço que aparece no catálogo: o valor único, ou "a partir de" o menor
function precoPrintInicial() {
  const valores = PRINTS.tamanhos.map((t) => t.valor).filter((v) => v > 0);
  if (!valores.length) return "Sob consulta";
  const menor = Math.min(...valores);
  return new Set(valores).size === 1 ? reais(menor) : `a partir de ${reais(menor)}`;
}

// =============== Partes comuns ===============

function montarTopo() {
  const links = [
    ["Obras", "./#obras", "inicio-obras"],
    ["À venda", "venda.html", "venda"],
    ["Livros", "livros.html", "livros"],
    ["Sobre", "sobre.html", "sobre"],
    ["Contato", ESTA_PAGINA === "sobre" ? "#contato" : "./#contato", "contato"],
  ];
  $(".topo").innerHTML = `
    <a class="marca" href="./" aria-label="${esc(SITE.nome)}, início">
      <img src="img/logo-192.png" alt="" width="44" height="44">
    </a>
    <a class="carrinho-link" href="pedido.html"${ESTA_PAGINA === "pedido" ? ' aria-current="page"' : ""} aria-label="Carrinho">
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 3.5h2.6l2.4 11.2a1.6 1.6 0 0 0 1.6 1.3h8.6a1.6 1.6 0 0 0 1.6-1.2l1.7-7.3H6.2"/><circle cx="9.6" cy="19.8" r="1.3"/><circle cx="17.4" cy="19.8" r="1.3"/></svg>
      <span hidden>0</span>
    </a>
    <button class="menu-botao" aria-expanded="false" aria-controls="menu">Menu</button>
    <nav id="menu" class="menu">
      ${links
        .map(([nome, href, chave]) => {
          const atual = chave === ESTA_PAGINA || (chave === "livros" && ESTA_PAGINA === "livro");
          return `<a href="${href}"${atual ? ' aria-current="page"' : ""}>${nome}</a>`;
        })
        .join("")}
    </nav>`;

  const botao = $(".menu-botao");
  const menu = $("#menu");
  const fechar = () => {
    botao.setAttribute("aria-expanded", "false");
    menu.classList.remove("aberto");
  };
  botao.addEventListener("click", () => {
    const aberto = botao.getAttribute("aria-expanded") === "true";
    botao.setAttribute("aria-expanded", String(!aberto));
    menu.classList.toggle("aberto", !aberto);
  });
  $$("a", menu).forEach((a) => a.addEventListener("click", fechar));
  document.addEventListener("keydown", (e) => e.key === "Escape" && fechar());
  atualizarContadorCarrinho();
  // Outra aba mudou o carrinho
  window.addEventListener("storage", (e) => e.key === CHAVE_CARRINHO && atualizarContadorCarrinho());
}

function montarRodape() {
  $(".rodape").innerHTML = `
    <span>© ${new Date().getFullYear()} ${esc(SITE.nome)}. Todas as obras protegidas por direitos autorais.</span>
    <span class="rodape-contato">
      <a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a>
      ${SITE.instagram ? `<a href="https://instagram.com/${esc(SITE.instagram)}" target="_blank" rel="noopener">${icone("instagram")}@${esc(SITE.instagram)}</a>` : ""}
      <a href="privacidade.html">Privacidade</a>
    </span>
    <a href="#conteudo">Voltar ao topo ↑</a>`;
}

function preencherContatos() {
  $$("[data-nome]").forEach((el) => (el.textContent = SITE.nome));
  $$("[data-descricao]").forEach((el) => (el.textContent = SITE.descricao || ""));

  $$("[data-email]").forEach((el) => {
    el.href = `mailto:${SITE.email}`;
    el.textContent = SITE.email;
  });

  const redes = [];
  if (SITE.instagram) redes.push([`${icone("instagram")}@${esc(SITE.instagram)}`, `https://instagram.com/${SITE.instagram}`, "Instagram"]);
  $$("[data-redes]").forEach((ul) => {
    ul.innerHTML = redes
      .map(([nome, url, rede]) => `<li><a href="${url}" target="_blank" rel="noopener" aria-label="${rede}: ${esc(nome.replace(/<[^>]+>/g, ""))}">${nome}</a></li>`)
      .join("");
  });

  $$("[data-papel]").forEach((el) => (el.textContent = PRINTS.papel.toLowerCase()));
  $$("[data-observacao]").forEach((el) => (el.textContent = PRINTS.observacao.toLowerCase()));
  $$("[data-frete]").forEach((el) => (el.textContent = freteTexto()));
}

// Elementos com a classe .revelar aparecem suavemente ao entrar na tela
function iniciarRevelar() {
  const elementos = $$(".revelar");
  if (!("IntersectionObserver" in window)) return elementos.forEach((el) => el.classList.add("visivel"));
  const observador = new IntersectionObserver(
    (entradas) =>
      entradas.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("visivel");
          observador.unobserve(e.target);
        }
      }),
    { rootMargin: "0px 0px -8% 0px" }
  );
  elementos.forEach((el) => observador.observe(el));
}

// Visualizador em tela cheia
function iniciarZoom() {
  const zoom = $("#zoom");
  if (!zoom) return () => {};
  const img = $("img", zoom);
  const legenda = $(".zoom-legenda", zoom);
  const setaAnterior = $(".zoom-anterior", zoom);
  const setaProxima = $(".zoom-proxima", zoom);
  let origem = null;
  let lista = null;
  let indice = 0;

  const mostrar = (item) => {
    img.src = caminhoImagem(item.id, 1600);
    img.alt = item.alt || "";
    legenda.innerHTML = item.legenda || "";
  };
  const navegar = (passo) => {
    if (!lista || lista.length < 2) return;
    indice = (indice + passo + lista.length) % lista.length;
    mostrar(lista[indice]);
  };
  const fechar = () => {
    zoom.hidden = true;
    document.body.style.overflow = "";
    if (origem) origem.focus();
  };

  zoom.addEventListener("click", (e) => {
    if (e.target.closest(".zoom-seta")) return;
    if (e.target.tagName !== "A") fechar();
  });
  if (setaAnterior) setaAnterior.addEventListener("click", () => navegar(-1));
  if (setaProxima) setaProxima.addEventListener("click", () => navegar(1));
  document.addEventListener("keydown", (e) => {
    if (zoom.hidden) return;
    if (e.key === "Escape") fechar();
    if (e.key === "ArrowLeft") navegar(-1);
    if (e.key === "ArrowRight") navegar(1);
  });

  // abrir(id, alt, legenda, botão de origem)  ou  abrir(lista, índice, botão de origem)
  return function abrir(a, b, c, d) {
    if (Array.isArray(a)) {
      lista = a;
      indice = b || 0;
      origem = c || null;
    } else {
      lista = null;
      origem = d || null;
    }
    mostrar(lista ? lista[indice] : { id: a, alt: b, legenda: c });
    const temSetas = Boolean(lista && lista.length > 1);
    if (setaAnterior) setaAnterior.hidden = !temSetas;
    if (setaProxima) setaProxima.hidden = !temSetas;
    zoom.hidden = false;
    document.body.style.overflow = "hidden";
    $(".zoom-fechar", zoom).focus();
  };
}

function iniciarFiltros(container, itens, atributo, aoFiltrar = () => {}) {
  const botoes = $$(".filtro", container);
  botoes.forEach((botao) =>
    botao.addEventListener("click", () => {
      const filtro = botao.dataset.filtro;
      botoes.forEach((b) => {
        b.classList.toggle("ativo", b === botao);
        b.setAttribute("aria-pressed", String(b === botao));
      });
      itens().forEach((item) => {
        const valores = item.dataset[atributo].split(" ");
        item.hidden = !["todas", "todos"].includes(filtro) && !valores.includes(filtro);
        if (!item.hidden) item.classList.add("visivel");
      });
      aoFiltrar();
    })
  );
}

// =============== Página inicial ===============

function paginaInicio() {
  const destaque = OBRAS.find((o) => o.destaque) || OBRAS[0];
  const hero = $("#hero-obra");
  if (destaque) {
    hero.href = linkObra(destaque);
    hero.innerHTML = `${imgHTML(destaque.id, destaque.alt || destaque.titulo, { sizes: "(max-width: 800px) 90vw, 40vw", lazy: false })}
      <span class="legenda">${esc(destaque.titulo)}</span>`;
  }

  // Filtros: Todas, Desenhos (obras sem série nem categoria), uma por categoria e uma por série
  const series = [...new Set(OBRAS.map((o) => o.serie).filter(Boolean))];
  const categorias = [...new Set(OBRAS.map((o) => o.categoria).filter(Boolean))];
  const temDesenhos = OBRAS.some((o) => !o.serie && !o.categoria);
  const filtros = [["todas", "Todas"]];
  if (temDesenhos && (series.length || categorias.length)) filtros.push(["desenhos", "Desenhos"]);
  categorias.forEach((c) => filtros.push([c, CATEGORIAS[c] || c]));
  series.forEach((s) => filtros.push([s, `Série ${SERIES[s] ? SERIES[s].nome : s}`]));
  const grupos = (o) => [o.serie, o.categoria, !o.serie && !o.categoria && "desenhos"].filter(Boolean).join(" ");
  $("#filtros").innerHTML = filtros.length > 1
    ? filtros
        .map(([valor, nome], i) => `<button class="filtro${i ? "" : " ativo"}" data-filtro="${valor}" aria-pressed="${!i}">${esc(nome)}</button>`)
        .join("")
    : "";

  // Ordem da galeria: por afinidade visual (ORDEM_GALERIA, em obras.js) e,
  // dentro de cada grupo, a ordem da lista OBRAS (curadoria)
  const ordem = typeof ORDEM_GALERIA !== "undefined" ? ORDEM_GALERIA : [];
  const grupoDe = (o) => {
    const chaves = [o.serie, o.categoria, !o.serie && !o.categoria && "desenhos"].filter(Boolean);
    const pos = chaves.map((c) => ordem.indexOf(c)).filter((p) => p >= 0);
    return pos.length ? Math.min(...pos) : ordem.length;
  };
  const porAno = OBRAS.map((o, i) => [o, i])
    .sort(([a, ia], [b, ib]) => grupoDe(a) - grupoDe(b) || ia - ib)
    .map(([o]) => o);

  $("#galeria").innerHTML = porAno.map(
    (obra) => `
    <a class="cartao revelar" href="${linkObra(obra)}" data-grupos="${grupos(obra)}">
      <div class="moldura">
        ${imgHTML(obra.id, obra.alt || obra.titulo)}
        ${originalAVenda(obra) ? `<span class="selo">${statusOriginal(obra) === "reservado" ? "Reservado" : "À venda"}</span>` : ""}
      </div>
      <div class="cartao-legenda">
        <span class="cartao-titulo">${esc(obra.titulo)}</span>
        <span class="cartao-serie">${esc(nomeSerie(obra) || (obra.categoria && CATEGORIAS[obra.categoria] ? CATEGORIAS[obra.categoria].replace(/s$/, "") : "") || obra.ano)}</span>
      </div>
    </a>`
  ).join("");

  // Distribui os cartões em colunas na ordem de leitura (linha a linha),
  // para as primeiras obras da lista ficarem no topo de cada coluna.
  const galeria = $("#galeria");
  const cartoes = $$("#galeria .cartao");
  let colunasAtuais = 0;
  const arrumarGaleria = (forcar = false) => {
    const largura = galeria.clientWidth;
    const n = Math.max(1, Math.min(3, Math.floor((largura + 32) / (280 + 32))));
    if (n === colunasAtuais && !forcar) return;
    colunasAtuais = n;
    const colunas = Array.from({ length: n }, () => {
      const c = document.createElement("div");
      c.className = "galeria-coluna";
      return c;
    });
    const alturas = new Array(n).fill(0);
    cartoes.forEach((cartao) => {
      if (cartao.hidden) {
        colunas[n - 1].appendChild(cartao);
        return;
      }
      const img = cartao.querySelector("img");
      const proporcao = img ? Number(img.getAttribute("height")) / Number(img.getAttribute("width")) || 1 : 1;
      const i = alturas.indexOf(Math.min(...alturas));
      colunas[i].appendChild(cartao);
      alturas[i] += proporcao + 0.25; // 0,25 = legenda e espaçamento
    });
    galeria.replaceChildren(...colunas);
  };
  arrumarGaleria(true);
  let espera;
  window.addEventListener("resize", () => {
    clearTimeout(espera);
    espera = setTimeout(() => arrumarGaleria(), 150);
  });

  iniciarFiltros($("#filtros"), () => cartoes, "grupos", () => arrumarGaleria(true));

  // Livros (só aparece quando houver algum cadastrado)
  if (typeof LIVROS !== "undefined" && LIVROS.length) {
    $("#livros-inicio").hidden = false;
    $("#tira-livros").innerHTML = LIVROS.slice(0, 4)
      .map((l) => `<a class="tira-item" href="${linkLivro(l)}">${imgHTML(capaLivro(l), `Capa de ${l.titulo}`, { sizes: "(max-width: 700px) 45vw, 22vw" })}<span>${esc(l.titulo)}</span></a>`)
      .join("");
  }

  // Resumo do "Sobre"
  $("#sobre-titulo").textContent = SOBRE.titulo;
  $("#sobre-resumo").textContent = SOBRE.bio[0] || "";
  const [l, a] = medidas(SOBRE.foto);
  Object.assign($("#sobre-foto"), { src: caminhoImagem(SOBRE.foto), width: l, height: a });
}

// =============== Página de uma obra ===============

function blocoVenda(obra) {
  const partes = [];
  const status = statusOriginal(obra);

  if (status) {
    const orig = original(obra);
    let acao;
    if (status === "disponivel") {
      const preco = original(obra).preco ? ` (${original(obra).preco})` : "";
      const msg = `Olá! Tenho interesse no original de "${obra.titulo}"${preco}. Pode me passar mais detalhes e o valor do frete?`;
      acao = botoesPedido(`Original: ${obra.titulo}`, msg);
    } else if (status === "reservado") {
      const msg = `Olá! Vi que o original de "${obra.titulo}" está reservado. Pode me avisar se ele voltar a ficar disponível?`;
      acao = `<p class="nota">Quer ser avisado se ele voltar a ficar disponível?</p>${botoesPedido(`Original: ${obra.titulo}`, msg, { secundario: true })}`;
    } else {
      acao = `<p class="nota">Esta peça já encontrou um lar.${temPrint(obra) ? " Os prints continuam disponíveis." : ""}</p>`;
    }
    partes.push(`
      <div class="compra">
        <div class="compra-cabeca">
          <h2 class="bloco-titulo">Original</h2>
          <span class="status status-${status}">${STATUS[status]}</span>
        </div>
        ${status !== "vendido" ? `<p class="preco">${esc(precoOriginal(obra))}</p>` : ""}
        ${orig.observacao ? `<p class="nota">${esc(orig.observacao)}</p>` : ""}
        ${acao}
      </div>`);
  }

  if (temPrint(obra) && PRINTS.tamanhos.length) {
    partes.push(`
      <div class="compra" id="print">
        <div class="compra-cabeca">
          <h2 class="bloco-titulo">Print</h2>
          <span class="status status-disponivel">Sob demanda</span>
        </div>
        <p class="nota">${esc(PRINTS.papel)}. ${esc(PRINTS.observacao)}</p>
        <fieldset class="tamanhos tamanhos-print">
          <legend class="visualmente-oculto">Tamanho do print</legend>
          ${opcoesPrintHTML()}
        </fieldset>
        <p class="nota nota-frete">+ ${esc(freteTexto())}</p>
        <div class="calcular-frete">
          <label for="cep-frete">Calcular frete</label>
          <div class="calcular-frete-campo">
            <input id="cep-frete" inputmode="numeric" autocomplete="postal-code" placeholder="Seu CEP" maxlength="9">
          </div>
          <p class="calcular-frete-resultado" id="frete-resultado" aria-live="polite"></p>
        </div>
        <div id="pedir-print"></div>
      </div>`);
  }

  return partes.length ? partes.join("") : `<p class="nota">Esta obra não está à venda no momento.</p>`;
}

function paginaObra() {
  const id = new URLSearchParams(location.search).get("id");
  const indice = OBRAS.findIndex((o) => o.id === id);

  if (indice === -1) {
    $$(".pagina-obra > :not(#nao-encontrada)").forEach((el) => (el.hidden = true));
    $("#nao-encontrada").hidden = false;
    document.title = `Obra não encontrada | ${SITE.nome}`;
    return;
  }

  const obra = OBRAS[indice];
  const serie = nomeSerie(obra);
  document.title = `${obra.titulo} | ${SITE.nome}`;
  $('meta[property="og:title"]').content = document.title;
  $('meta[name="description"]').content = obra.descricao || obra.alt || obra.titulo;

  // Veio da página "À venda"? O link de voltar leva para lá.
  if (document.referrer.includes("venda.html")) {
    $("#voltar").href = "venda.html";
    $("#voltar").textContent = "← Voltar para À venda";
  }

  // Imagem
  const botaoImagem = $("#obra-imagem");
  botaoImagem.innerHTML = imgHTML(obra.id, obra.alt || obra.titulo, { sizes: "(max-width: 900px) 92vw, 60vw", lazy: false });
  const [l, a] = medidas(obra.id);
  botaoImagem.classList.toggle("horizontal", l > a);

  // Texto
  if (serie) {
    $("#obra-serie").hidden = false;
    $("#obra-serie").textContent = `Série ${serie}`;
  }
  $("#obra-titulo").textContent = obra.titulo;
  if (obra.descricao) $("#obra-descricao").textContent = obra.descricao;
  else $("#obra-descricao").remove();

  // Ficha técnica: sempre mostra técnica, dimensões e ano ("—" se ainda não preenchido)
  const status = statusOriginal(obra);
  const ficha = [
    ["Técnica", obra.tecnica || "—"],
    ["Dimensões", obra.dimensoes || "—"],
    ["Ano", obra.ano || "—"],
    ["Série", serie],
    ["Original", status ? STATUS[status] : "Indisponível"],
  ].filter(([, v]) => v);
  $("#obra-ficha").innerHTML = ficha.map(([r, v]) => `<div><dt>${r}</dt><dd>${esc(v)}</dd></div>`).join("");

  // Compra
  $("#obra-venda").innerHTML = blocoVenda(obra);
  const pedirPrint = $("#pedir-print");
  if (pedirPrint) {
    const campoCEP = $("#cep-frete");
    let cepEscolhido = "";
    const resultado = $("#frete-resultado");
    const atualizar = () => {
      const { tamanho: i, moldura } = lerOpcao($('input[name="opcao"]:checked').value);
      const cep = campoCEP.value.replace(/\D/g, "");
      const uf = ufDoCEP(cep);
      const precoSel = valorPrint(i, moldura);
      if (cep.length < 8) resultado.innerHTML = "";
      else if (!uf) resultado.innerHTML = `<span class="erro-frete">CEP não encontrado. Confira os números.</span>`;
      else {
        const f = freteCalculado({ uf, tamanho: i, moldura });
        resultado.innerHTML =
          f === null
            ? `Frete para ${uf}: a combinar por mensagem.`
            : `Frete para ${uf}: <strong>${f ? reais(f) : "grátis"}</strong>${precoSel ? ` · Total <strong>${reais(precoSel + f)}</strong>` : ""}`;
      }
      const t = PRINTS.tamanhos[i];
      const preco = valorPrint(i, moldura);
      const freteMsg = uf ? freteCalculado({ uf, tamanho: i, moldura }) : undefined;
      const valor = preco
        ? ` por ${reais(preco)}${typeof freteMsg === "number" ? ` + ${reais(freteMsg)} de frete para ${uf} (total ${reais(preco + freteMsg)})` : ""}`
        : "";
      const msg = `Olá! Quero o print de "${obra.titulo}" no tamanho ${t.nome} (${t.medida})${moldura ? ", com moldura," : ""}${valor}. Como faço o pagamento?`;
      if (uf) cepEscolhido = cep;
      pedirPrint.innerHTML = pedidosAtivos()
        ? `<div class="pedido-botoes">
            <button class="botao" type="button" id="adicionar-carrinho">Adicionar ao carrinho</button>
            <a class="botao botao-linha" href="${linkEmail(`Print: ${obra.titulo}`, msg)}">Dúvidas? Fale comigo</a>
          </div>
          <p class="carrinho-aviso" id="carrinho-aviso" role="status" hidden></p>`
        : botoesPedido(`Print: ${obra.titulo} (${t.nome})`, msg);
      const adicionar = $("#adicionar-carrinho");
      if (adicionar) {
        adicionar.addEventListener("click", () => {
          if (!carrinho.adicionar({ obra: obra.id, tamanho: i, moldura })) return;
          const aviso = $("#carrinho-aviso");
          const n = carrinho.contar();
          aviso.innerHTML = `${esc(rotuloPrint(i, moldura))} adicionado ✓ · <a href="pedido.html${cepEscolhido ? `?cep=${cepEscolhido}` : ""}">Ver carrinho (${n})</a>`;
          aviso.hidden = false;
        });
      }
    };
    // O campo de CEP já atualiza ao digitar; o "change" dele (ao sair do campo) redesenharia
    // os botões no meio do clique e o clique se perderia
    $("#print").addEventListener("change", (e) => e.target !== campoCEP && atualizar());
    campoCEP.addEventListener("input", () => {
      campoCEP.value = mascaraCEP(campoCEP.value);
      atualizar();
    });
    atualizar();
  }

  // Compartilhar
  const compartilhar = $("#compartilhar");
  compartilhar.addEventListener("click", async () => {
    if (navigator.share) {
      try { await navigator.share({ title: document.title, url: location.href }); } catch { /* cancelado */ }
    } else {
      await navigator.clipboard.writeText(location.href);
      compartilhar.textContent = "Link copiado ✓";
      setTimeout(() => (compartilhar.textContent = "Compartilhar"), 2000);
    }
  });

  // Anterior / próxima
  const anterior = OBRAS[(indice - 1 + OBRAS.length) % OBRAS.length];
  const proxima = OBRAS[(indice + 1) % OBRAS.length];
  $("#obra-anterior").href = linkObra(anterior);
  $("#obra-anterior").innerHTML = `<span>← Anterior</span><strong>${esc(anterior.titulo)}</strong>`;
  $("#obra-proxima").href = linkObra(proxima);
  $("#obra-proxima").innerHTML = `<span>Próxima →</span><strong>${esc(proxima.titulo)}</strong>`;

  // Zoom
  // Zoom: imagem principal + fotos extras, navegável com setas
  const fotos = obra.fotos || [];
  const sequencia = [
    { id: obra.id, alt: obra.alt || obra.titulo, legenda: `<strong>${esc(obra.titulo)}</strong>` },
    ...fotos.map((f, i) => ({
      id: f.id,
      alt: f.alt || f.legenda || `${obra.titulo}, foto ${i + 2}`,
      legenda: `<strong>${esc(obra.titulo)}</strong><br>${esc(f.legenda || "")} · ${i + 2} de ${fotos.length + 1}`,
    })),
  ];
  const abrirZoom = iniciarZoom();
  botaoImagem.addEventListener("click", () => abrirZoom(sequencia, 0, botaoImagem));

  if (fotos.length) {
    const tira = document.createElement("div");
    tira.className = "obra-fotos";
    tira.innerHTML = sequencia
      .map((f, i) => `<button class="obra-foto${i === 0 ? " ativa" : ""}" data-indice="${i}" aria-label="Ver foto ${i + 1}">
          <img src="${caminhoImagem(f.id)}" alt="" loading="lazy" decoding="async"></button>`)
      .join("");
    // agrupa imagem + fotos numa coluna, para não quebrar o layout em duas colunas
    const coluna = document.createElement("div");
    coluna.className = "obra-imagem-coluna";
    botaoImagem.before(coluna);
    coluna.append(botaoImagem, tira);
    $$(".obra-foto", tira).forEach((b) => b.addEventListener("click", () => abrirZoom(sequencia, Number(b.dataset.indice), b)));
  }

  // Mais obras: primeiro as da mesma série
  const mesmaSerie = (o) => (obra.serie && o.serie === obra.serie ? 1 : 0);
  $("#mais-obras").innerHTML = OBRAS.filter((o) => o.id !== obra.id)
    .sort((x, y) => mesmaSerie(y) - mesmaSerie(x))
    .slice(0, 4)
    .map((o) => `<a class="tira-item" href="${linkObra(o)}">${imgHTML(o.id, o.alt || o.titulo, { sizes: "(max-width: 700px) 45vw, 22vw" })}<span>${esc(o.titulo)}</span></a>`)
    .join("");

  // Teclado e deslize para trocar de obra
  document.addEventListener("keydown", (e) => {
    if (!$("#zoom").hidden || e.target.matches("input")) return;
    if (e.key === "ArrowLeft") location.href = linkObra(anterior);
    if (e.key === "ArrowRight") location.href = linkObra(proxima);
  });
  let inicioX = null;
  botaoImagem.addEventListener("touchstart", (e) => (inicioX = e.touches[0].clientX), { passive: true });
  botaoImagem.addEventListener("touchend", (e) => {
    if (inicioX === null) return;
    const dx = e.changedTouches[0].clientX - inicioX;
    if (Math.abs(dx) > 60) location.href = linkObra(dx > 0 ? anterior : proxima);
    inicioX = null;
  });
}

// =============== À venda ===============

function paginaVenda() {
  const itens = OBRAS.filter((o) => originalAVenda(o) || temPrint(o));

  const livros = (typeof LIVROS !== "undefined" ? LIVROS : []).filter(livroAVenda);
  if (!livros.length) $('[data-filtro="livro"]').remove();

  const cartoesLivros = livros.map((livro) => {
    const detalhes = [livro.trabalho, livro.autor && `texto de ${livro.autor}`].filter(Boolean).join(" · ");
    return `
      <a class="item-venda revelar" href="${linkLivro(livro)}" data-tipos="livro">
        <div class="moldura">${imgHTML(capaLivro(livro), `Capa de ${livro.titulo}`, { sizes: "(max-width: 700px) 90vw, 30vw" })}</div>
        <div class="item-corpo">
          <h3>${esc(livro.titulo)}</h3>
          ${detalhes ? `<p class="item-detalhes">${esc(detalhes)}</p>` : ""}
          <ul class="precos"><li><span>Livro</span><strong>${esc(precoLivro(livro))}</strong></li></ul>
          <span class="item-link">Ver o livro e comprar →</span>
        </div>
      </a>`;
  });

  $("#catalogo").innerHTML = cartoesLivros.join("") + itens
    .map((obra) => {
      const tipos = [originalAVenda(obra) && "original", temPrint(obra) && "print"].filter(Boolean);
      const detalhes = [obra.tecnica, obra.dimensoes].filter(Boolean).join(" · ");
      const linhas = [];
      if (originalAVenda(obra)) {
        const status = statusOriginal(obra);
        linhas.push(`<li><span>Original</span><strong>${status === "reservado" ? "Reservado" : esc(precoOriginal(obra))}</strong></li>`);
      }
      if (temPrint(obra)) {
        linhas.push(`<li><span>Print</span><strong>${esc(precoPrintInicial())}</strong></li>`);
        if (molduraAtiva()) {
          const m = PRINTS.moldura.valores.filter((v) => v > 0);
          if (m.length) linhas.push(`<li><span>Com moldura</span><strong>${m.length > 1 ? "a partir de " : ""}${reais(Math.min(...m))}</strong></li>`);
        }
        const fixo = freteFixo();
        linhas.push(fixo !== null
          ? `<li class="linha-frete"><span>Frete</span><span>${fixo ? `+ ${reais(fixo)}` : "Grátis"}</span></li>`
          : `<li class="linha-frete"><span>Frete</span><span>pelo CEP</span></li>`);
      }

      return `
      <a class="item-venda revelar" href="${linkObra(obra)}" data-tipos="${tipos.join(" ")}">
        <div class="moldura">${imgHTML(obra.id, obra.alt || obra.titulo, { sizes: "(max-width: 700px) 90vw, 30vw" })}</div>
        <div class="item-corpo">
          <h3>${esc(obra.titulo)}</h3>
          ${detalhes ? `<p class="item-detalhes">${esc(detalhes)}</p>` : ""}
          <ul class="precos">${linhas.join("")}</ul>
          <span class="item-link">Ver ficha e comprar →</span>
        </div>
      </a>`;
    })
    .join("");

  const atualizarContagem = () => {
    const visiveis = $$("#catalogo .item-venda").filter((i) => !i.hidden).length;
    $("#contagem").textContent = `${visiveis} ${visiveis === 1 ? "item" : "itens"}`;
    $("#vazio").hidden = visiveis > 0;
  };
  iniciarFiltros($(".filtros"), () => $$("#catalogo .item-venda"), "tipos", atualizarContagem);
  atualizarContagem();

  $("#botao-encomenda").innerHTML = botoesPedido(
    "Desenho sob encomenda",
    "Olá! Gostaria de um orçamento para um desenho sob encomenda. A ideia é: "
  );
}

// =============== Sobre ===============

function paginaSobre() {
  const [l, a] = medidas(SOBRE.foto);
  Object.assign($("#sobre-foto"), { src: caminhoImagem(SOBRE.foto, 1600), width: l, height: a });
  $("#sobre-titulo").textContent = SOBRE.titulo;
  $("#sobre-bio").innerHTML = SOBRE.bio.map((p) => `<p>${esc(p)}</p>`).join("");
  if (SOBRE.local) $("#sobre-local").textContent = SOBRE.local;
  else $("#sobre-local").remove();

  const listas = [
    ["Exposições", SOBRE.exposicoes],
    ["Formação", SOBRE.formacao],
    ["Publicações", SOBRE.publicacoes],
  ].filter(([, itens]) => itens && itens.length);
  if (listas.length) {
    $("#curriculo").hidden = false;
    $("#curriculo-colunas").innerHTML = listas
      .map(
        ([titulo, itens]) => `
        <div>
          <h3>${titulo}</h3>
          <ul>${itens.map((i) => `<li><span>${esc(i.ano)}</span>${esc(i.texto)}</li>`).join("")}</ul>
        </div>`
      )
      .join("");
  }

  if (SOBRE.faq.length) {
    $("#faq-lista").innerHTML = SOBRE.faq
      .map((f) => `<details><summary>${esc(f.pergunta)}</summary><p>${esc(f.resposta)}</p></details>`)
      .join("");
  } else {
    $("#faq").remove();
  }
}

// =============== Livros ===============

function botoesOrcamentoLivro(livro) {
  const ref = livro ? ` (vi o livro "${livro.titulo}")` : "";
  return botoesPedido(
    "Orçamento: ilustração de livro",
    `Olá! Vi seu portfólio de livros${ref} e gostaria de um orçamento para ilustração. O projeto é: `
  );
}

function paginaLivros() {
  $("#botao-orcamento").innerHTML = botoesOrcamentoLivro();
  if (!LIVROS.length) {
    $("#vazio").hidden = false;
    return;
  }
  $("#livros").innerHTML = LIVROS.map((livro) => {
    const detalhes = [livro.trabalho, livro.ano].filter(Boolean).join(" · ");
    const n = (livro.ilustracoes || []).length;
    return `
    <a class="livro-cartao revelar" href="${linkLivro(livro)}">
      <div class="moldura livro-moldura">
        ${imgHTML(capaLivro(livro), `Capa de ${livro.titulo}`, { sizes: "(max-width: 700px) 90vw, 30vw" })}
        ${livroAVenda(livro) ? '<span class="selo">À venda</span>' : ""}
      </div>
      <div class="item-corpo">
        <p class="rotulo">${esc(livro.tipo || "Livro")}</p>
        <h3>${esc(livro.titulo)}</h3>
        ${detalhes ? `<p class="item-detalhes">${esc(detalhes)}</p>` : ""}
        <span class="item-link">${n ? `Ver ${n} ${n === 1 ? "ilustração" : "ilustrações"} →` : "Ver o livro →"}</span>
      </div>
    </a>`;
  }).join("");
}

function blocoVendaLivro(livro) {
  const v = vendaLivro(livro);
  if (!v.status) return "";
  if (v.status === "esgotado") {
    return `<div class="compra"><div class="compra-cabeca"><h2 class="bloco-titulo">Comprar</h2>
      <span class="status status-vendido">Esgotado</span></div>
      <p class="nota">Este livro está esgotado no momento.</p></div>`;
  }
  const acao = v.link
    ? `<div class="pedido-botoes"><a class="botao" href="${esc(v.link)}" target="_blank" rel="noopener">Comprar na loja ↗</a></div>`
    : botoesPedido(
        `Livro: ${livro.titulo}`,
        `Olá! Quero comprar o livro "${livro.titulo}"${v.preco ? ` (${v.preco})` : ""}. Como faço o pagamento e qual o frete?`
      );
  return `
    <div class="compra">
      <div class="compra-cabeca">
        <h2 class="bloco-titulo">Comprar</h2>
        <span class="status status-disponivel">Disponível</span>
      </div>
      <p class="preco">${esc(precoLivro(livro))}</p>
      ${v.observacao ? `<p class="nota">${esc(v.observacao)}</p>` : ""}
      ${acao}
    </div>`;
}

// Carrossel: uma imagem por vez, setas, contador, miniaturas e deslize no celular
function montarCarrossel(container, itens, livro, aoClicar) {
  const alt = (il, i) => il.alt || il.legenda || `Ilustração ${i + 1} de ${livro.titulo}`;
  container.className = "carrossel";
  container.innerHTML = `
    <div class="carrossel-palco">
      <div class="carrossel-trilha" tabindex="0" aria-label="Ilustrações de ${esc(livro.titulo)}" aria-roledescription="carrossel">
        ${itens.map((il, i) => `
          <figure class="carrossel-slide" aria-label="${i + 1} de ${itens.length}">
            <button class="carrossel-imagem" data-indice="${i}" aria-label="Ver em tela cheia">
              ${imgHTML(il.id, alt(il, i), { sizes: "(max-width: 900px) 92vw, 1100px", lazy: i > 1 })}
            </button>
            ${il.legenda ? `<figcaption>${esc(il.legenda)}</figcaption>` : ""}
          </figure>`).join("")}
      </div>
      <button class="carrossel-seta carrossel-anterior" aria-label="Ilustração anterior">‹</button>
      <button class="carrossel-seta carrossel-proxima" aria-label="Próxima ilustração">›</button>
    </div>
    <div class="carrossel-rodape">
      <span class="carrossel-contador" aria-live="polite"></span>
      <div class="carrossel-miniaturas">
        ${itens.map((il, i) => `
          <button class="carrossel-mini" data-indice="${i}" aria-label="Ir para a ilustração ${i + 1}">
            <img src="${caminhoImagem(il.id)}" alt="" loading="lazy" decoding="async">
          </button>`).join("")}
      </div>
    </div>`;

  const trilha = $(".carrossel-trilha", container);
  const minis = $$(".carrossel-mini", container);
  const contador = $(".carrossel-contador", container);
  let atual = 0;

  const marcar = (i) => {
    atual = i;
    contador.textContent = `${i + 1} de ${itens.length}`;
    minis.forEach((m, k) => m.classList.toggle("ativa", k === i));
    const mini = minis[i];
    const faixa = mini.parentElement;
    faixa.scrollTo({ left: mini.offsetLeft - faixa.clientWidth / 2 + mini.clientWidth / 2, behavior: "smooth" });
  };
  let navegando;
  const irPara = (i) => {
    const n = (i + itens.length) % itens.length;
    clearTimeout(navegando);
    navegando = setTimeout(() => (navegando = null), 900);
    trilha.scrollTo({ left: n * trilha.clientWidth, behavior: "smooth" });
    marcar(n);
  };

  $(".carrossel-anterior", container).addEventListener("click", () => irPara(atual - 1));
  $(".carrossel-proxima", container).addEventListener("click", () => irPara(atual + 1));
  minis.forEach((m) => m.addEventListener("click", () => irPara(Number(m.dataset.indice))));
  $$(".carrossel-imagem", container).forEach((b) =>
    b.addEventListener("click", () => aoClicar(Number(b.dataset.indice), b))
  );

  // Atualiza o contador quando a pessoa arrasta com o dedo
  let espera;
  trilha.addEventListener("scroll", () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      if (navegando) return; // ainda indo para o destino de uma seta
      const i = Math.round(trilha.scrollLeft / trilha.clientWidth);
      if (i !== atual) marcar(i);
    }, 80);
  });

  // Setas do teclado trocam a ilustração (quando o zoom está fechado)
  document.addEventListener("keydown", (e) => {
    const zoom = $("#zoom");
    if ((zoom && !zoom.hidden) || e.target.matches("input, textarea")) return;
    if (e.key === "ArrowLeft") irPara(atual - 1);
    if (e.key === "ArrowRight") irPara(atual + 1);
  });

  // Mantém a posição certa se a janela mudar de tamanho
  window.addEventListener("resize", () => (trilha.scrollLeft = atual * trilha.clientWidth));

  marcar(0);
}

function paginaLivro() {
  const id = new URLSearchParams(location.search).get("id");
  const livro = LIVROS.find((l) => l.id === id);
  $("#botao-orcamento").innerHTML = botoesOrcamentoLivro(livro);

  if (!livro) {
    $$(".pagina-obra > :not(#nao-encontrada)").forEach((el) => (el.hidden = true));
    $("#nao-encontrada").hidden = false;
    document.title = `Livro não encontrado | ${SITE.nome}`;
    return;
  }

  document.title = `${livro.titulo} | ${SITE.nome}`;
  $('meta[property="og:title"]').content = document.title;
  $('meta[name="description"]').content = livro.descricao || `${livro.trabalho || "Ilustrações"} de ${SITE.nome} para ${livro.titulo}.`;

  const capa = capaLivro(livro);
  const botaoCapa = $("#livro-capa");
  botaoCapa.innerHTML = capa ? imgHTML(capa, `Capa de ${livro.titulo}`, { sizes: "(max-width: 900px) 92vw, 45vw", lazy: false }) : "";

  $("#livro-tipo").textContent = livro.tipo || "Livro";
  $("#livro-titulo").textContent = livro.titulo;
  if (livro.descricao) $("#livro-descricao").textContent = livro.descricao;
  else $("#livro-descricao").remove();

  const ficha = [
    ["Trabalho", livro.trabalho],
    ["Autor(a)", livro.autor],
    ["Editora", livro.editora],
    ["Ano", livro.ano],
    ["Páginas", livro.paginas],
  ].filter(([, v]) => v);
  $("#livro-ficha").innerHTML = ficha.map(([r, v]) => `<div><dt>${r}</dt><dd>${esc(v)}</dd></div>`).join("");
  $("#livro-venda").innerHTML = blocoVendaLivro(livro);

  // Galeria: capa + ilustrações, navegável no zoom
  const ilustracoes = livro.ilustracoes || [];
  const sequencia = [
    ...(capa ? [{ id: capa, alt: `Capa de ${livro.titulo}`, legenda: `<strong>${esc(livro.titulo)}</strong><br>Capa` }] : []),
    ...ilustracoes.map((il, i) => ({
      id: il.id,
      alt: il.alt || il.legenda || `Ilustração ${i + 1} de ${livro.titulo}`,
      legenda: `<strong>${esc(livro.titulo)}</strong><br>${esc(il.legenda || `Ilustração ${i + 1}`)} · ${i + 1} de ${ilustracoes.length}`,
    })),
  ];
  const abrirZoom = iniciarZoom();
  if (capa) botaoCapa.addEventListener("click", () => abrirZoom(sequencia, 0, botaoCapa));

  if (ilustracoes.length) {
    $("#galeria-livro").hidden = false;
    $("#contagem-ilustracoes").textContent = `${ilustracoes.length} ${ilustracoes.length === 1 ? "ilustração" : "ilustrações"}`;
    montarCarrossel($("#ilustracoes"), ilustracoes, livro, (i, origem) => abrirZoom(sequencia, i + (capa ? 1 : 0), origem));
  }


  const compartilhar = $("#compartilhar");
  compartilhar.addEventListener("click", async () => {
    if (navigator.share) {
      try { await navigator.share({ title: document.title, url: location.href }); } catch { /* cancelado */ }
    } else {
      await navigator.clipboard.writeText(location.href);
      compartilhar.textContent = "Link copiado ✓";
      setTimeout(() => (compartilhar.textContent = "Compartilhar"), 2000);
    }
  });
}

// =============== Proteção leve das imagens ===============
// Esconde o menu de "salvar imagem" (botão direito e toque longo) e impede
// arrastar as imagens. Não impede print de tela; os arquivos em alta
// resolução nunca ficam no site.
function protegerImagens() {
  document.addEventListener("contextmenu", (e) => {
    if (e.target instanceof HTMLImageElement) e.preventDefault();
  });
  document.addEventListener("dragstart", (e) => {
    if (e.target instanceof HTMLImageElement) e.preventDefault();
  });
}

// =============== Retorno do pagamento online (pedido-status.html) ===============
// O Mercado Pago devolve a pessoa com ?status=approved|pending|in_process|rejected&external_reference=HNL...
// A confirmação de verdade vem pelo aviso do Mercado Pago ao servidor; aqui é só a mensagem.
function paginaStatus() {
  const p = new URLSearchParams(location.search);
  const traduzir = { aprovado: "approved", pendente: "pending", recusado: "rejected" };
  const status = p.get("status") || p.get("collection_status") || traduzir[p.get("resultado")] || "";
  const numero = (p.get("external_reference") || "").replace(/[^A-Z0-9]/gi, "").slice(0, 20);
  const aprovado = status === "approved";
  const pendente = ["pending", "in_process", "pendente"].includes(status);
  if (aprovado || pendente) carrinho.limpar();
  const msgAjuda = `Olá! Sobre o meu pedido ${numero || "pelo site"}:`;
  const conteudo = aprovado
    ? { rotulo: "Pagamento aprovado", titulo: "Obrigado pela compra!", texto: "O pagamento foi aprovado. Você recebe a confirmação por e-mail, e eu aviso por e-mail quando o pedido for enviado, com o código de rastreio." }
    : pendente
    ? { rotulo: "Pagamento em análise", titulo: "Quase lá.", texto: "O pagamento ainda está sendo processado. Se você escolheu Pix ou boleto, conclua o pagamento pelo seu banco. Assim que for confirmado, você recebe um e-mail." }
    : { rotulo: "Pagamento não concluído", titulo: "O pagamento não foi concluído.", texto: "Nenhum valor foi cobrado. Seu carrinho continua salvo: você pode tentar de novo com outro cartão ou escolher o Pix." };
  $("#status").innerHTML = `
    <p class="rotulo">${esc(conteudo.rotulo)}${numero ? ` · Pedido ${esc(numero)}` : ""}</p>
    <h1>${esc(conteudo.titulo)}</h1>
    <p class="pedido-intro">${esc(conteudo.texto)}</p>
    ${aprovado || pendente
      ? `<a class="botao" href="./">Voltar ao site</a>`
      : `<a class="botao" href="pedido.html">Voltar ao carrinho</a>`}
    <p class="nota">Dúvidas? Fale comigo ${contatoLinks(`Pedido ${numero}`, msgAjuda)}.</p>`;
}

// =============== Início ===============

protegerImagens();
montarTopo();
montarRodape();
preencherContatos();

({
  inicio: paginaInicio,
  obra: paginaObra,
  venda: paginaVenda,
  livros: paginaLivros,
  pedido: typeof paginaPedido === "function" ? paginaPedido : () => {},
  livro: paginaLivro,
  sobre: paginaSobre,
  status: paginaStatus,
}[ESTA_PAGINA] || (() => {}))();

iniciarRevelar();
