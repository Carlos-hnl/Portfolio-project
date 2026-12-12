/*
  Carrinho e pedido de prints (pedido.html).
  1. A pessoa confere o carrinho e preenche os dados.
  2. Os dados vão para o e-mail do artista pelo Web3Forms (a pessoa não vê o e-mail).
  3. Pagamento:
     - Pix direto: aparece o Pix com o valor exato (QR code e Copia e Cola);
     - Mercado Pago (cartão ou Pix): o servidor (pasta servidor/) cria a cobrança
       e a pessoa vai para a página de pagamento do Mercado Pago.
  Configuração: SITE.formulario, SITE.pix e SITE.pagamentoOnline, em assets/obras.js.
*/

const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];
const QTD_MAXIMA = 10;

// ---------- Validações ----------

const soDigitos = (t) => String(t || "").replace(/\D/g, "");

function cpfValido(cpf) {
  const d = soDigitos(cpf);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digito = (n) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return digito(9) === Number(d[9]) && digito(10) === Number(d[10]);
}

// Máscaras simples enquanto a pessoa digita
const mascaras = {
  cpf: (v) => soDigitos(v).slice(0, 11).replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2"),
  cep: (v) => soDigitos(v).slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2"),
  telefone: (v) => {
    const d = soDigitos(v).slice(0, 11);
    if (d.length <= 2) return d;
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  },
};

function novoNumeroPedido() {
  const letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let codigo = "";
  for (let i = 0; i < 6; i++) codigo += letras[Math.floor(Math.random() * letras.length)];
  return `HNL${codigo}`;
}

// ---------- Página ----------

// Pagamento online (Mercado Pago, pelo servidor em servidor/). Aparece quando
// SITE.pagamentoOnline.ativo for true, ou em teste com ?testar-pagamento na URL.
// O modo de teste fica lembrado na aba (sessionStorage) até ela ser fechada.
function pagamentoOnlineDisponivel(params) {
  const p = SITE.pagamentoOnline;
  if (!p || !p.url) return false;
  if (p.ativo) return true;
  let teste = params.has("testar-pagamento");
  try {
    if (teste) sessionStorage.setItem("testar-pagamento", "1");
    else teste = sessionStorage.getItem("testar-pagamento") === "1";
  } catch { /* sem armazenamento: só com o parâmetro na URL */ }
  return teste;
}

function paginaPedido() {
  const params = new URLSearchParams(location.search);

  // Link antigo ou direto de uma obra (pedido.html?obra=ID&tamanho=0&moldura=1): entra no carrinho
  if (params.get("obra")) {
    const obra = obraPorId(params.get("obra"));
    if (obra) {
      carrinho.adicionar({
        obra: obra.id,
        tamanho: Math.min(Math.max(Number(params.get("tamanho")) || 0, 0), PRINTS.tamanhos.length - 1),
        moldura: molduraAtiva() && params.get("moldura") === "1",
      });
    }
    ["obra", "tamanho", "moldura"].forEach((k) => params.delete(k));
    history.replaceState(null, "", `pedido.html${params.toString() ? `?${params}` : ""}`);
  }
  document.title = `Carrinho | ${SITE.nome}`;

  const vazio = () => {
    $("#passo-dados").hidden = true;
    $("#carrinho-vazio").hidden = false;
  };
  if (!carrinho.ler().length) return vazio();

  // Sem configuração: mantém o contato por WhatsApp/e-mail
  if (!pedidosAtivos()) {
    const lista = carrinho.ler().map((i) => `${i.quantidade} × ${obraPorId(i.obra).titulo} (${rotuloPrint(i.tamanho, i.moldura)})`).join(", ");
    $("#passo-dados").innerHTML = `
      <div class="pedido-form">
        <h1>Pedido de print</h1>
        <p class="pedido-intro">Fale comigo para fazer o pedido.</p>
        ${botoesPedido("Pedido de prints", `Olá! Quero estes prints: ${lista}. Como faço o pedido?`)}
      </div>`;
    return;
  }

  const online = pagamentoOnlineDisponivel(params);
  const estado = { uf: "" };
  // frete: número = valor; null = combinar por mensagem; undefined = falta o CEP
  const total = () => {
    const itens = carrinho.ler();
    const subtotal = subtotalCarrinho(itens);
    const frete = freteCarrinho(estado.uf, itens);
    const ok = typeof frete === "number";
    return { itens, subtotal, frete, total: ok ? subtotal + frete : null, pecas: itens.reduce((n, i) => n + i.quantidade, 0) };
  };
  const textoFrete = (f) =>
    f === undefined ? "Informe o CEP" : f === null ? "A combinar" : f ? reais(f) : "Grátis";

  // Resumo do carrinho (lado direito)
  const resumo = $("#resumo");
  const desenharResumo = () => {
    const c = total();
    if (!c.itens.length) return vazio();
    resumo.innerHTML = `
      <p class="rotulo">Seu carrinho</p>
      <ul class="carrinho-itens">
        ${c.itens
          .map((i) => {
            const obra = obraPorId(i.obra);
            const k = chaveItem(i);
            return `
          <li class="carrinho-item">
            <a href="${linkObra(obra)}">${imgHTML(obra.id, obra.alt || obra.titulo, { sizes: "72px" })}</a>
            <div class="carrinho-item-info">
              <a href="${linkObra(obra)}"><strong>${esc(obra.titulo)}</strong></a>
              <span>Print ${esc(rotuloPrint(i.tamanho, i.moldura))} · ${reais(valorPrint(i.tamanho, i.moldura))}</span>
              <div class="carrinho-item-acoes">
                <div class="quantidade-controle">
                  <button type="button" data-qtd="-1" data-item="${esc(k)}" aria-label="Diminuir quantidade de ${esc(obra.titulo)}" ${i.quantidade <= 1 ? "disabled" : ""}>−</button>
                  <output aria-live="polite">${i.quantidade}</output>
                  <button type="button" data-qtd="1" data-item="${esc(k)}" aria-label="Aumentar quantidade de ${esc(obra.titulo)}" ${i.quantidade >= QTD_MAXIMA_ITEM ? "disabled" : ""}>+</button>
                </div>
                <button type="button" class="carrinho-remover" data-remover="${esc(k)}">Remover</button>
              </div>
            </div>
            <span class="carrinho-item-total">${reais(valorPrint(i.tamanho, i.moldura) * i.quantidade)}</span>
          </li>`;
          })
          .join("")}
      </ul>
      <p class="nota"><a href="venda.html">+ Adicionar outras obras</a></p>
      <dl class="totais">
        <div><dt>Subtotal (${c.pecas} ${c.pecas === 1 ? "peça" : "peças"})</dt><dd>${reais(c.subtotal)}</dd></div>
        <div><dt>Frete${estado.uf ? ` (${esc(estado.uf)})` : ""}</dt><dd>${textoFrete(c.frete)}</dd></div>
        <div class="total"><dt>Total</dt><dd>${c.total === null ? "—" : reais(c.total)}</dd></div>
      </dl>
      <p class="nota">${c.frete === undefined ? "O frete é calculado pelo CEP de entrega, um valor só para o pedido todo. " : ""}${c.frete === null ? "O frete deste pedido para o seu estado é combinado por mensagem. " : ""}${esc(PRINTS.papel)}. ${esc(PRINTS.observacao)}</p>`;
  };
  resumo.addEventListener("click", (e) => {
    const qtd = e.target.closest("[data-qtd]");
    const rem = e.target.closest("[data-remover]");
    if (qtd) carrinho.alterar(qtd.dataset.item, Number(qtd.dataset.qtd));
    else if (rem) carrinho.remover(rem.dataset.remover);
    else return;
    desenharResumo();
  });
  desenharResumo();

  // Formulário
  const form = $("#form-pedido");
  form.uf.innerHTML += UFS.map((uf) => `<option>${uf}</option>`).join("");
  ["cpf", "cep", "telefone"].forEach((nome) =>
    form[nome].addEventListener("input", (e) => (e.target.value = mascaras[nome](e.target.value)))
  );
  $("#quer-dedicatoria").addEventListener("change", (e) => {
    $("#campo-dedicatoria").hidden = !e.target.checked;
    if (e.target.checked) form.dedicatoria.focus();
  });

  // Forma de pagamento
  const blocoPagamento = $("#bloco-pagamento");
  const soOnline = online && !SITE.pagamentoOnline.pixDireto;
  if (soOnline) {
    blocoPagamento.hidden = false;
    $(".formas-pagamento", blocoPagamento).innerHTML = `
      <p class="pagamento-unico">Pagamento seguro pelo <strong>Mercado Pago</strong>: cartão de crédito (com parcelamento) ou Pix. Na próxima tela você escolhe a forma.</p>`;
    $("#enviar").textContent = "Continuar para o pagamento";
  } else if (online) {
    blocoPagamento.hidden = false;
    const botaoTexto = () =>
      (form.metodo.value === "online" ? "Continuar para o pagamento" : "Gerar o Pix");
    form.addEventListener("change", (e) => {
      if (e.target.name === "metodo") $("#enviar").textContent = botaoTexto();
    });
    $("#enviar").textContent = botaoTexto();
  }
  const metodo = () => (soOnline || (online && form.metodo.value === "online") ? "online" : "pix");

  form.uf.addEventListener("change", () => {
    estado.uf = form.uf.value;
    desenharResumo();
  });

  // CEP -> endereço (ViaCEP, serviço público e gratuito)
  form.cep.addEventListener("input", async () => {
    const cep = soDigitos(form.cep.value);
    if (cep.length !== 8) return;
    // Estado pela faixa do CEP já calcula o frete, mesmo antes da busca do endereço
    const ufFaixa = ufDoCEP(cep);
    if (ufFaixa) {
      form.uf.value = ufFaixa;
      estado.uf = ufFaixa;
      desenharResumo();
    }
    const status = $("#cep-status");
    status.textContent = "Buscando endereço…";
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const dados = await r.json();
      if (dados.erro) throw new Error("CEP não encontrado");
      form.rua.value = dados.logradouro || form.rua.value;
      form.bairro.value = dados.bairro || form.bairro.value;
      form.cidade.value = dados.localidade || form.cidade.value;
      form.uf.value = dados.uf || form.uf.value;
      estado.uf = form.uf.value;
      desenharResumo();
      status.textContent = "Endereço encontrado. Confira e preencha o número.";
      form.numero.focus();
    } catch {
      status.textContent = "Não encontrei esse CEP. Preencha o endereço à mão.";
    }
  });

  // CEP já digitado na página da obra
  const cepInicial = soDigitos(params.get("cep") || "");
  if (cepInicial.length === 8) {
    form.cep.value = mascaras.cep(cepInicial);
    form.cep.dispatchEvent(new Event("input"));
  }

  const erro = $("#erro-form");
  const mostrarErro = (msg, campo) => {
    erro.textContent = msg;
    erro.hidden = false;
    if (campo) {
      campo.setAttribute("aria-invalid", "true");
      campo.focus();
    }
  };
  form.addEventListener("input", (e) => e.target.removeAttribute("aria-invalid"));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    erro.hidden = true;

    const obrigatorios = ["nome", "email", "telefone", "cpf", "cep", "rua", "numero", "bairro", "cidade", "uf"];
    const vazioCampo = obrigatorios.find((n) => !form[n].value.trim());
    if (vazioCampo) return mostrarErro("Preencha todos os campos obrigatórios.", form[vazioCampo]);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.value.trim())) return mostrarErro("Confira o e-mail.", form.email);
    if (![10, 11].includes(soDigitos(form.telefone.value).length)) return mostrarErro("Confira o WhatsApp, com DDD.", form.telefone);
    if (!cpfValido(form.cpf.value)) return mostrarErro("Esse CPF não é válido. Confira os números.", form.cpf);
    if (soDigitos(form.cep.value).length !== 8) return mostrarErro("Confira o CEP.", form.cep);
    if ($("#quer-dedicatoria").checked && !form.dedicatoria.value.trim()) return mostrarErro("Escreva para quem é a dedicatória.", form.dedicatoria);
    if (!form.consentimento.checked) return mostrarErro("Marque a autorização de uso dos dados para continuar.", form.consentimento);
    if (form.botcheck.checked) return; // robô

    const c = total();
    if (!c.itens.length) return vazio();
    const lista = c.itens.map((i) => `${i.quantidade} × ${obraPorId(i.obra).titulo} (${rotuloPrint(i.tamanho, i.moldura)})`);
    if (c.frete === undefined) return mostrarErro("Informe o CEP ou o estado (UF) para calcular o frete.", form.uf);
    if (c.frete === null) {
      const msg = `Olá! Quero estes prints: ${lista.join(", ")}, para entrega em ${form.cidade.value.trim()}/${form.uf.value}. Qual fica o frete?`;
      erro.innerHTML = `O frete desse pedido para ${esc(form.uf.value)} é combinado por mensagem. Fale comigo:
        <a href="${linkWhatsApp(msg)}" target="_blank" rel="noopener">WhatsApp</a> ·
        <a href="${linkEmail("Pedido de prints", msg)}">e-mail</a>`;
      erro.hidden = false;
      return;
    }
    const numero = novoNumeroPedido();
    const endereco = `${form.rua.value.trim()}, ${form.numero.value.trim()}${form.complemento.value.trim() ? ` – ${form.complemento.value.trim()}` : ""} – ${form.bairro.value.trim()} – ${form.cidade.value.trim()}/${form.uf.value} – CEP ${form.cep.value}`;
    const forma = metodo();

    const botao = $("#enviar");
    const textoOriginal = botao.textContent;
    botao.disabled = true;
    botao.textContent = forma === "online" ? "Abrindo o pagamento…" : "Enviando…";
    const falhou = (detalhe) => {
      botao.disabled = false;
      botao.textContent = textoOriginal;
      const msg = `Olá! Tentei fazer o pedido ${numero} pelo site e deu erro: ${lista.join(", ")}, total ${reais(c.total)}.`;
      erro.innerHTML = `${esc(detalhe || "Não foi possível enviar o pedido agora.")} Tente de novo em instantes ou fale comigo:
        <a href="${linkWhatsApp(msg)}" target="_blank" rel="noopener">WhatsApp</a> ·
        <a href="${linkEmail(`Pedido ${numero}`, msg)}">e-mail</a>`;
      erro.hidden = false;
    };

    // Pagamento online: o servidor recalcula tudo e cria a cobrança no Mercado Pago
    let checkoutUrl = "";
    if (forma === "online") {
      try {
        const r = await fetch(`${SITE.pagamentoOnline.url.replace(/\/$/, "")}/checkout`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            numero,
            itens: c.itens.map(({ obra, tamanho, moldura, quantidade }) => ({ obra, tamanho, moldura, quantidade })),
            uf: form.uf.value,
            comprador: { nome: form.nome.value.trim(), email: form.email.value.trim() },
            totalEsperado: c.total,
          }),
        });
        const json = await r.json().catch(() => ({}));
        if (!r.ok || !json.checkout_url) throw new Error(json.erro || "");
        checkoutUrl = json.checkout_url;
      } catch (err) {
        return falhou(err.message || "Não foi possível abrir o pagamento agora.");
      }
    }

    const dados = {
      access_key: SITE.formulario,
      subject: `Novo pedido ${numero}: ${c.pecas} ${c.pecas === 1 ? "print" : "prints"} — ${reais(c.total)}${forma === "online" ? " (Mercado Pago)" : ""}`,
      from_name: `Site ${SITE.nome}`,
      replyto: form.email.value.trim(),
      "Pedido": numero,
      "Itens": lista.join("\n"),
      "Subtotal": reais(c.subtotal),
      "Frete": reais(c.frete),
      "Total": reais(c.total),
      "Pagamento": forma === "online" ? "Mercado Pago (aguardando confirmação)" : "Pix direto (aguardando confirmação)",
      "Nome": form.nome.value.trim(),
      "E-mail": form.email.value.trim(),
      "WhatsApp": form.telefone.value,
      "CPF": form.cpf.value,
      "Endereço": endereco,
      "Dedicatória": $("#quer-dedicatoria").checked ? form.dedicatoria.value.trim() : "Não",
      "Observações": form.observacoes.value.trim() || "—",
      botcheck: false,
    };

    try {
      const resposta = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(dados),
      });
      const json = await resposta.json().catch(() => ({}));
      if (!resposta.ok || json.success === false) throw new Error(json.message || "Falha no envio");
    } catch {
      return falhou();
    }

    if (forma === "online") {
      location.href = checkoutUrl; // o carrinho é limpo na volta, em pedido-status.html
      return;
    }
    carrinho.limpar();
    mostrarPagamento({ c, lista, numero, email: dados["E-mail"] });
  });
}

// ---------- Passo 2: Pix ----------

function mostrarPagamento({ c, lista, numero, email }) {
  const codigo = pixCopiaECola({
    chave: SITE.pix.chave,
    nome: SITE.pix.nome,
    cidade: SITE.pix.cidade,
    valor: c.total,
    txid: numero,
  });

  let qrSvg = "";
  try {
    const qr = qrcode(0, "M");
    qr.addData(codigo);
    qr.make();
    qrSvg = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  } catch { /* sem QR, o Copia e Cola continua funcionando */ }

  const comprovante = `Olá! Paguei o pedido ${numero} (${lista.join(", ")}, ${reais(c.total)}). Segue o comprovante.`;

  $("#passo-dados").hidden = true;
  $("#voltar").hidden = true;
  const passo = $("#passo-pagamento");
  passo.hidden = false;
  passo.innerHTML = `
    <p class="rotulo">Pedido ${esc(numero)}</p>
    <h1>Falta só o pagamento.</h1>
    <p class="pedido-intro">Seu pedido foi registrado. Pague com Pix para confirmar. O valor já está no código.</p>

    <div class="pix">
      <div class="pix-qr" aria-label="QR code do Pix">${qrSvg}</div>
      <div class="pix-info">
        <dl class="totais">
          ${lista.map((l) => `<div><dt>${esc(l)}</dt><dd></dd></div>`).join("")}
          <div><dt>Subtotal</dt><dd>${reais(c.subtotal)}</dd></div>
          <div><dt>Frete</dt><dd>${c.frete ? reais(c.frete) : "Grátis"}</dd></div>
          <div class="total"><dt>Total a pagar</dt><dd>${reais(c.total)}</dd></div>
        </dl>
        <label class="campo campo-cheio">Pix Copia e Cola
          <textarea id="pix-codigo" rows="3" readonly>${esc(codigo)}</textarea>
        </label>
        <button class="botao botao-grande" id="copiar-pix" type="button">Copiar código Pix</button>
        <ol class="pix-passos">
          <li>No app do seu banco, escolha <strong>Pix</strong> e depois <strong>Ler QR code</strong> ou <strong>Pix Copia e Cola</strong>.</li>
          <li>Confira o valor de <strong>${reais(c.total)}</strong> e o nome do recebedor, <strong>${esc(SITE.pix.nome)}</strong>.</li>
          <li>Depois de pagar, você recebe a confirmação no e-mail <strong>${esc(email)}</strong> e no WhatsApp informado.</li>
        </ol>
        <p class="nota">Quer agilizar? <a href="${linkWhatsApp(comprovante)}" target="_blank" rel="noopener">Mande o comprovante pelo WhatsApp</a> ou <a href="${linkEmail(`Comprovante do pedido ${numero}`, comprovante)}">por e-mail</a>.</p>
      </div>
    </div>`;

  $("#copiar-pix").addEventListener("click", async (e) => {
    const campo = $("#pix-codigo");
    try {
      await navigator.clipboard.writeText(codigo);
    } catch {
      campo.select();
      document.execCommand("copy");
    }
    e.target.textContent = "Código copiado ✓";
    setTimeout(() => (e.target.textContent = "Copiar código Pix"), 2500);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}
