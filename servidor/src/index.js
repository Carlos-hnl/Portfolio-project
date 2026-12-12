/*
  Servidor de pagamento do site (Cloudflare Worker).

  POST /checkout  recebe o carrinho, recalcula preço e frete com o catálogo
                  (gerado de assets/obras.js), cria uma order no Mercado Pago
                  (Checkout Pro, API de Orders) e devolve { checkout_url }.
  POST /webhook   recebe o aviso do Mercado Pago, confere a assinatura e
                  consulta a order para registrar o status (ver em Observability).
  GET  /          responde "ok" (teste rápido).

  Segredos (Cloudflare > Worker > Settings > Variables and Secrets):
    MP_ACCESS_TOKEN     Access Token do Mercado Pago (de teste ou de produção)
    MP_WEBHOOK_SECRET   "Assinatura secreta" dos Webhooks no painel do Mercado Pago (opcional)
    RESEND_API_KEY      chave do Resend, para o e-mail "pedido pago" (opcional)
  Variável (wrangler.jsonc): EMAIL_AVISO, para onde vai o e-mail "pedido pago"
  (precisa ser o e-mail da conta do Resend enquanto não houver domínio verificado).
*/
import { CATALOGO } from "./catalogo.js";

const API_MP = "https://api.mercadopago.com";
const ORIGENS = ["https://carloshnl.com.br", "https://www.carloshnl.com.br", "https://carlos-hnl.github.io"];
const QTD_MAXIMA_ITEM = 10;
const ITENS_MAXIMOS = 20;

const REGIOES = {
  RJ: ["RJ"],
  Sudeste: ["SP", "MG", "ES"],
  Sul: ["PR", "SC", "RS"],
  "Centro-Oeste": ["DF", "GO", "MT", "MS"],
  Nordeste: ["AL", "BA", "CE", "MA", "PB", "PE", "PI", "RN", "SE"],
  Norte: ["AC", "AM", "AP", "PA", "RO", "RR", "TO"],
};
const regiaoDaUF = (uf) => Object.keys(REGIOES).find((r) => REGIOES[r].includes(uf));

// ---------- Preços (mesma regra do site, em assets/main.js) ----------

export function valorPrint(tamanho, moldura) {
  return moldura ? Number(CATALOGO.moldura.valores[tamanho]) || 0 : CATALOGO.tamanhos[tamanho].valor;
}
const rotulo = (tamanho, moldura) => `${CATALOGO.tamanhos[tamanho].nome}${moldura ? " com moldura" : ""}`;

function tabelaFrete(moldura, tamanho) {
  const f = CATALOGO.frete;
  return moldura ? (f.comMoldura || {})[CATALOGO.tamanhos[tamanho].nome] || {} : f.semMoldura || {};
}
// número = valor; null = combinar; undefined = estado inválido
export function freteCarrinho(uf, itens) {
  if (typeof CATALOGO.frete === "number") return CATALOGO.frete;
  const regiao = regiaoDaUF(uf);
  if (!regiao) return undefined;
  const adicional = CATALOGO.frete.adicional || {};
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

// Confere e normaliza os itens que vieram do navegador. Nunca confia em preço vindo de fora.
export function validarItens(itens) {
  if (!Array.isArray(itens) || !itens.length || itens.length > ITENS_MAXIMOS) return null;
  const vistos = new Map();
  for (const i of itens) {
    const tamanho = Number(i && i.tamanho);
    const moldura = Boolean(i && i.moldura);
    const quantidade = Number(i && i.quantidade);
    if (!i || typeof i.obra !== "string" || !CATALOGO.obras[i.obra]) return null;
    if (!Number.isInteger(tamanho) || tamanho < 0 || tamanho >= CATALOGO.tamanhos.length) return null;
    if (moldura && !CATALOGO.moldura.ativo) return null;
    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > QTD_MAXIMA_ITEM) return null;
    if (!valorPrint(tamanho, moldura)) return null;
    const chave = `${i.obra}|${tamanho}|${moldura}`;
    const ja = vistos.get(chave);
    if (ja) ja.quantidade = Math.min(ja.quantidade + quantidade, QTD_MAXIMA_ITEM);
    else vistos.set(chave, { obra: i.obra, tamanho, moldura, quantidade });
  }
  return [...vistos.values()];
}

const dinheiro = (n) => n.toFixed(2);

// Monta o corpo da order (Checkout Pro, API de Orders)
export function montarOrder({ numero, itens, uf, comprador, siteUrl }) {
  const frete = freteCarrinho(uf, itens);
  if (typeof frete !== "number") return { erro: frete === null ? "O frete para esse estado é combinado por mensagem." : "Estado (UF) inválido." };

  const linhas = itens.map((i) => ({
    title: `Print ${rotulo(i.tamanho, i.moldura)} · ${CATALOGO.obras[i.obra].titulo}`,
    unit_price: dinheiro(valorPrint(i.tamanho, i.moldura)),
    quantity: i.quantidade,
  }));
  if (frete > 0) linhas.push({ title: `Frete (${uf})`, unit_price: dinheiro(frete), quantity: 1 });
  const total = linhas.reduce((s, l) => s + Number(l.unit_price) * l.quantity, 0);

  const volta = `${siteUrl.replace(/\/$/, "")}/pedido-status.html`;
  const [primeiro, ...resto] = String(comprador.nome || "").trim().split(/\s+/);
  return {
    total,
    order: {
      type: "online",
      processing_mode: "manual",
      total_amount: dinheiro(total),
      external_reference: numero,
      description: `Pedido ${numero} · ${CATALOGO.site.replace(/^https?:\/\//, "")}`,
      expiration_time: "P3D",
      payer: { email: comprador.email, ...(primeiro ? { first_name: primeiro } : {}), ...(resto.length ? { last_name: resto.join(" ") } : {}) },
      items: linhas,
      config: {
        online: {
          success_url: `${volta}?resultado=aprovado`,
          pending_url: `${volta}?resultado=pendente`,
          failure_url: `${volta}?resultado=recusado`,
          auto_return: "approved",
        },
      },
    },
  };
}

// ---------- HTTP ----------

function cabecalhosCors(request) {
  const origem = request.headers.get("Origin") || "";
  const permitida = ORIGENS.includes(origem) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origem);
  return {
    "Access-Control-Allow-Origin": permitida ? origem : ORIGENS[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}
const json = (dados, status, extra = {}) =>
  new Response(JSON.stringify(dados), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...extra } });

async function checkout(request, env) {
  const cors = cabecalhosCors(request);
  if (!env.MP_ACCESS_TOKEN) return json({ erro: "Pagamento online ainda não configurado." }, 503, cors);

  let corpo;
  try {
    corpo = await request.json();
  } catch {
    return json({ erro: "Pedido inválido." }, 400, cors);
  }
  const numero = String(corpo.numero || "");
  const email = String((corpo.comprador && corpo.comprador.email) || "").trim();
  const nome = String((corpo.comprador && corpo.comprador.nome) || "").trim().slice(0, 120);
  const uf = String(corpo.uf || "").toUpperCase();
  const itens = validarItens(corpo.itens);

  if (!/^HNL[A-Z0-9]{6}$/.test(numero)) return json({ erro: "Número de pedido inválido." }, 400, cors);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return json({ erro: "Confira o e-mail." }, 400, cors);
  if (!itens) return json({ erro: "O carrinho tem itens inválidos. Atualize a página e tente de novo." }, 400, cors);

  const m = montarOrder({ numero, itens, uf, comprador: { nome, email }, siteUrl: env.SITE_URL || CATALOGO.site });
  if (m.erro) return json({ erro: m.erro }, 400, cors);
  // O total mostrado na página precisa bater com o do servidor (evita cobrar diferente do que a pessoa viu)
  if (typeof corpo.totalEsperado === "number" && Math.abs(corpo.totalEsperado - m.total) > 0.009) {
    return json({ erro: "Os preços mudaram. Atualize a página para ver os valores certos." }, 409, cors);
  }

  const r = await fetch(`${API_MP}/v1/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Idempotency-Key": crypto.randomUUID(),
    },
    body: JSON.stringify(m.order),
  });
  const resposta = await r.json().catch(() => ({}));
  if (!r.ok || !resposta.checkout_url) {
    console.error("Mercado Pago recusou a order", r.status, JSON.stringify(resposta).slice(0, 800));
    return json({ erro: "Não foi possível abrir o pagamento agora." }, 502, cors);
  }
  console.log("order criada", numero, resposta.id, m.order.total_amount);
  return json({ checkout_url: resposta.checkout_url, order_id: resposta.id, total: m.total }, 200, cors);
}

// Assinatura dos avisos: x-signature "ts=...,v1=..." = HMAC-SHA256 de
// "id:{data.id};request-id:{x-request-id};ts:{ts};" com a assinatura secreta.
export async function assinaturaValida({ assinatura, requestId, dataId, segredo }) {
  if (!assinatura || !segredo) return false;
  const partes = Object.fromEntries(assinatura.split(",").map((p) => p.trim().split("=")));
  if (!partes.ts || !partes.v1) return false;
  let manifesto = "";
  if (dataId) manifesto += `id:${/^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId};`;
  if (requestId) manifesto += `request-id:${requestId};`;
  manifesto += `ts:${partes.ts};`;
  const chave = await crypto.subtle.importKey("raw", new TextEncoder().encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(manifesto));
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hex.length !== partes.v1.length) return false;
  let dif = 0;
  for (let i = 0; i < hex.length; i++) dif |= hex.charCodeAt(i) ^ partes.v1.charCodeAt(i);
  return dif === 0;
}

async function webhook(request, env) {
  const url = new URL(request.url);
  const corpo = await request.json().catch(() => ({}));
  const dataId = url.searchParams.get("data.id") || (corpo.data && corpo.data.id) || "";
  if (env.MP_WEBHOOK_SECRET) {
    const ok = await assinaturaValida({
      assinatura: request.headers.get("x-signature"),
      requestId: request.headers.get("x-request-id"),
      dataId,
      segredo: env.MP_WEBHOOK_SECRET,
    });
    if (!ok) {
      console.warn("aviso com assinatura inválida ignorado", dataId);
      return new Response("assinatura inválida", { status: 401 });
    }
  }
  // A verdade é sempre a consulta à API, com o nosso token
  if (dataId && env.MP_ACCESS_TOKEN && (corpo.type === "order" || url.searchParams.get("type") === "order")) {
    const r = await fetch(`${API_MP}/v1/orders/${encodeURIComponent(dataId)}`, {
      headers: { Authorization: `Bearer ${env.MP_ACCESS_TOKEN}` },
    });
    const order = await r.json().catch(() => ({}));
    console.log("aviso de pagamento", JSON.stringify({
      pedido: order.external_reference,
      order: order.id,
      status: order.status,
      detalhe: order.status_detail,
      total: order.total_amount,
      pago: order.total_paid_amount,
    }));
    // Pagamento aprovado: e-mail para o artista. Só no aviso "order.processed",
    // para não mandar repetido quando o Mercado Pago avisa outras mudanças.
    const acao = corpo.action || "";
    if (pagamentoAprovado(order) && (!acao || acao === "order.processed")) {
      await avisarPagamento(order, env).catch((e) => console.error("e-mail de pagamento falhou", String(e)));
    }
  }
  return new Response("ok", { status: 200 });
}

export const pagamentoAprovado = (order) =>
  order && order.status === "processed" && (!order.status_detail || order.status_detail === "accredited");

const MEIOS = { pix: "Pix", credit_card: "cartão de crédito", debit_card: "cartão de débito", ticket: "boleto", account_money: "saldo Mercado Pago" };
const reais = (v) => `R$ ${Number(v || 0).toFixed(2).replace(".", ",")}`;
const escHTML = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function montarEmailPagamento(order) {
  const numero = order.external_reference || order.id;
  const pagamento = (((order.transactions || {}).payments) || [])[0] || {};
  const meio = pagamento.payment_method || {};
  const nomeMeio = MEIOS[meio.type] || MEIOS[meio.id] || meio.id || "—";
  const parcelas = Number(pagamento.installments || (meio.installments ?? 1));
  const linhas = (order.items || []).map((i) => `${i.quantity} × ${i.title} — ${reais(Number(i.unit_price) * i.quantity)}`);
  const total = order.total_paid_amount || order.total_amount;
  const assunto = `Pedido ${numero} pago ✓ — ${reais(total)}`;
  const texto = [
    `O pedido ${numero} foi pago pelo Mercado Pago.`,
    "",
    ...linhas,
    "",
    `Total pago: ${reais(total)}`,
    `Forma: ${nomeMeio}${parcelas > 1 ? ` em ${parcelas}x` : ""}`,
    `E-mail do comprador: ${(order.payer || {}).email || "—"}`,
    "",
    `O endereço de entrega está no e-mail "Novo pedido ${numero}", enviado pelo site.`,
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#111">
  <p><strong>O pedido ${escHTML(numero)} foi pago pelo Mercado Pago.</strong></p>
  <ul>${linhas.map((l) => `<li>${escHTML(l)}</li>`).join("")}</ul>
  <p>Total pago: <strong>${escHTML(reais(total))}</strong><br>
  Forma: ${escHTML(nomeMeio)}${parcelas > 1 ? ` em ${parcelas}x` : ""}<br>
  E-mail do comprador: ${escHTML((order.payer || {}).email || "—")}</p>
  <p style="color:#555">O endereço de entrega está no e-mail "Novo pedido ${escHTML(numero)}", enviado pelo site.</p>
</div>`;
  return { assunto, texto, html };
}

async function avisarPagamento(order, env) {
  if (!env.RESEND_API_KEY || !env.EMAIL_AVISO) {
    console.log("e-mail de pagamento não configurado (RESEND_API_KEY / EMAIL_AVISO)");
    return;
  }
  const { assunto, texto, html } = montarEmailPagamento(order);
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      // O mesmo aviso repetido pelo Mercado Pago não gera e-mail duplicado
      "Idempotency-Key": `pago-${order.id}`,
    },
    body: JSON.stringify({
      from: env.EMAIL_REMETENTE || "Site Carlos HNL <onboarding@resend.dev>",
      to: [env.EMAIL_AVISO],
      subject: assunto,
      text: texto,
      html,
    }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text()).slice(0, 300)}`);
  console.log("e-mail de pagamento enviado", order.external_reference);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cabecalhosCors(request) });
    if (url.pathname === "/checkout" && request.method === "POST") return checkout(request, env);
    if (url.pathname === "/webhook" && request.method === "POST") return webhook(request, env);
    if (url.pathname === "/" && request.method === "GET") return new Response("ok");
    return new Response("não encontrado", { status: 404 });
  },
};
