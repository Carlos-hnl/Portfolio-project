// Testes locais do servidor, sem internet: o Mercado Pago é simulado.
// Rode: node teste.mjs
import assert from "node:assert/strict";
import worker, { freteCarrinho, validarItens, assinaturaValida, montarEmailPagamento, pagamentoAprovado } from "./src/index.js";

let enviado = null;
const emails = [];
let statusOrder = "processed";
globalThis.fetch = async (url, opts = {}) => {
  if (String(url) === "https://api.resend.com/emails") {
    assert.match(opts.headers.Authorization, /^Bearer re_teste/);
    emails.push({ corpo: JSON.parse(opts.body), chave: opts.headers["Idempotency-Key"] });
    return new Response(JSON.stringify({ id: "email1" }), { status: 200 });
  }
  if (String(url).endsWith("/v1/orders") && opts.method === "POST") {
    enviado = JSON.parse(opts.body);
    assert.match(opts.headers.Authorization, /^Bearer TESTE/);
    assert.ok(opts.headers["X-Idempotency-Key"]);
    return new Response(JSON.stringify({ id: "ORDTST1", checkout_url: "https://www.mercadopago.com.br/checkout/v1/redirect?x=1" }), { status: 201 });
  }
  if (String(url).includes("/v1/orders/ORDTST1")) {
    return new Response(JSON.stringify({
      id: "ORDTST1", external_reference: "HNLABC234", status: statusOrder, status_detail: statusOrder === "processed" ? "accredited" : "waiting_payment",
      total_amount: "90.00", total_paid_amount: "90.00", payer: { email: "maria@exemplo.com" },
      items: [{ title: "Print A3 com moldura · Rastro", unit_price: "80.00", quantity: 1 }, { title: "Frete (RJ)", unit_price: "10.00", quantity: 1 }],
      transactions: { payments: [{ id: "PAY1", status: "processed", payment_method: { id: "master", type: "credit_card", installments: 3 } }] },
    }));
  }
  throw new Error("fetch inesperado " + url);
};
const env = { MP_ACCESS_TOKEN: "TESTE-123", SITE_URL: "https://carloshnl.com.br" };
const pedir = (corpo, origem = "https://carloshnl.com.br") =>
  worker.fetch(new Request("https://w.dev/checkout", { method: "POST", headers: { "Content-Type": "application/json", Origin: origem }, body: JSON.stringify(corpo) }), env);

// frete: um envio só, vale o item mais caro de enviar
assert.equal(freteCarrinho("RJ", [{ tamanho: 0, moldura: false, quantidade: 2 }]), 10);
assert.equal(freteCarrinho("BA", [{ tamanho: 0, moldura: false, quantidade: 1 }, { tamanho: 1, moldura: true, quantidade: 1 }]), 40);
assert.equal(freteCarrinho("XX", [{ tamanho: 0, moldura: false, quantidade: 1 }]), undefined);

// itens: rejeita obra inexistente, tamanho fora, quantidade absurda; junta repetidos
assert.equal(validarItens([{ obra: "nao-existe", tamanho: 0, quantidade: 1 }]), null);
assert.equal(validarItens([{ obra: "boteco", tamanho: 5, quantidade: 1 }]), null);
assert.equal(validarItens([{ obra: "boteco", tamanho: 0, quantidade: 99 }]), null);
assert.equal(validarItens([{ obra: "ao-vento-musica", tamanho: 0, quantidade: 1 }]), null, "obra sem print");
assert.deepEqual(validarItens([{ obra: "boteco", tamanho: 0, quantidade: 1 }, { obra: "boteco", tamanho: 0, quantidade: 2 }]),
  [{ obra: "boteco", tamanho: 0, moldura: false, quantidade: 3 }]);

// checkout feliz: 2 × A4 Boteco (70) + 1 × A3 com moldura Rastro (80) + frete RJ A3 moldura (20) = 170
let r = await pedir({
  numero: "HNLABC234",
  itens: [{ obra: "boteco", tamanho: 0, moldura: false, quantidade: 2 }, { obra: "rastro", tamanho: 1, moldura: true, quantidade: 1 }],
  uf: "RJ",
  comprador: { nome: "Maria da Silva", email: "maria@exemplo.com" },
  totalEsperado: 170,
});
let j = await r.json();
assert.equal(r.status, 200, JSON.stringify(j));
assert.equal(j.total, 170);
assert.equal(r.headers.get("Access-Control-Allow-Origin"), "https://carloshnl.com.br");
assert.equal(enviado.total_amount, "170.00");
assert.equal(enviado.items.reduce((s, i) => s + Number(i.unit_price) * i.quantity, 0), 170);
assert.equal(enviado.external_reference, "HNLABC234");
assert.equal(enviado.payer.first_name, "Maria");
assert.equal(enviado.config.online.success_url, "https://carloshnl.com.br/pedido-status.html?resultado=aprovado");
console.log("order enviada:", JSON.stringify(enviado.items));

// preço diferente do que a pessoa viu: recusa
r = await pedir({ numero: "HNLABC234", itens: [{ obra: "boteco", tamanho: 0, quantidade: 1 }], uf: "RJ", comprador: { email: "a@b.co" }, totalEsperado: 1 });
assert.equal(r.status, 409);
// número inválido, e-mail inválido
assert.equal((await pedir({ numero: "X", itens: [{ obra: "boteco", tamanho: 0, quantidade: 1 }], uf: "RJ", comprador: { email: "a@b.co" } })).status, 400);
assert.equal((await pedir({ numero: "HNLABC234", itens: [{ obra: "boteco", tamanho: 0, quantidade: 1 }], uf: "RJ", comprador: { email: "x" } })).status, 400);
// sem token configurado
r = await worker.fetch(new Request("https://w.dev/checkout", { method: "POST", body: "{}" }), {});
assert.equal(r.status, 503);
// CORS de origem estranha não é ecoado
r = await pedir({ numero: "HNLABC234", itens: [{ obra: "boteco", tamanho: 0, quantidade: 1 }], uf: "RJ", comprador: { email: "a@b.co" } }, "https://malicioso.com");
assert.equal(r.headers.get("Access-Control-Allow-Origin"), "https://carloshnl.com.br");

// assinatura do webhook
const segredo = "segredo-teste";
const ts = "1700000000";
const manifesto = `id:ordtst1;request-id:req-1;ts:${ts};`;
const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
const v1 = [...new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(manifesto)))].map((b) => b.toString(16).padStart(2, "0")).join("");
assert.equal(await assinaturaValida({ assinatura: `ts=${ts},v1=${v1}`, requestId: "req-1", dataId: "ORDTST1", segredo }), true);
assert.equal(await assinaturaValida({ assinatura: `ts=${ts},v1=${"0".repeat(64)}`, requestId: "req-1", dataId: "ORDTST1", segredo }), false);
r = await worker.fetch(new Request("https://w.dev/webhook?data.id=ORDTST1&type=order", {
  method: "POST", headers: { "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": "req-1" },
  body: JSON.stringify({ type: "order", action: "order.processed", data: { id: "ORDTST1" } }),
}), { ...env, MP_WEBHOOK_SECRET: segredo });
assert.equal(r.status, 200);
r = await worker.fetch(new Request("https://w.dev/webhook?data.id=ORDTST1&type=order", {
  method: "POST", headers: { "x-signature": `ts=${ts},v1=${"0".repeat(64)}`, "x-request-id": "req-1" }, body: "{}",
}), { ...env, MP_WEBHOOK_SECRET: segredo });
assert.equal(r.status, 401);

// e-mail "pedido pago"
const envEmail = { ...env, MP_WEBHOOK_SECRET: segredo, RESEND_API_KEY: "re_teste", EMAIL_AVISO: "carloshnl.art@gmail.com" };
const aviso = (acao) => worker.fetch(new Request("https://w.dev/webhook?data.id=ORDTST1&type=order", {
  method: "POST", headers: { "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": "req-1" },
  body: JSON.stringify({ type: "order", action: acao, data: { id: "ORDTST1" } }),
}), envEmail);
assert.equal((await aviso("order.processed")).status, 200);
assert.equal(emails.length, 1);
assert.equal(emails[0].corpo.to[0], "carloshnl.art@gmail.com");
assert.equal(emails[0].corpo.subject, "Pedido HNLABC234 pago ✓ — R$ 90,00");
assert.equal(emails[0].chave, "pago-ORDTST1");
assert.match(emails[0].corpo.text, /1 × Print A3 com moldura · Rastro — R\$ 80,00/);
assert.match(emails[0].corpo.text, /cartão de crédito em 3x/);
console.log(emails[0].corpo.text);
// outro tipo de aviso da mesma order: não manda de novo
await aviso("order.updated");
assert.equal(emails.length, 1);
// pendente (Pix aguardando): não manda
statusOrder = "action_required";
await aviso("order.processed");
assert.equal(emails.length, 1);
// sem chave do Resend: não quebra
statusOrder = "processed";
r = await worker.fetch(new Request("https://w.dev/webhook?data.id=ORDTST1&type=order", {
  method: "POST", headers: { "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": "req-1" },
  body: JSON.stringify({ type: "order", action: "order.processed", data: { id: "ORDTST1" } }),
}), { ...env, MP_WEBHOOK_SECRET: segredo });
assert.equal(r.status, 200);
assert.equal(pagamentoAprovado({ status: "processed", status_detail: "accredited" }), true);
assert.equal(pagamentoAprovado({ status: "processed", status_detail: "partially_refunded" }), false);
assert.match(montarEmailPagamento({ external_reference: "<x>", items: [] }).html, /&lt;x&gt;/);

console.log("todos os testes passaram");
