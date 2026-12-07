/*
  Página de pedido de print (pedido.html?obra=ID&tamanho=0).
  1. A pessoa preenche os dados.
  2. Os dados vão para o e-mail do artista pelo Web3Forms (a pessoa não vê o e-mail).
  3. Aparece o Pix com o valor exato (QR code e Copia e Cola).
  Configuração: SITE.formulario e SITE.pix, em assets/obras.js.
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

function paginaPedido() {
  const params = new URLSearchParams(location.search);
  const obra = obraPorId(params.get("obra"));

  if (!obra || !temPrint(obra) || !PRINTS.tamanhos.length) {
    $$(".pedido > :not(#nao-encontrada)").forEach((el) => (el.hidden = true));
    $("#nao-encontrada").hidden = false;
    return;
  }

  $("#voltar").href = linkObra(obra);
  $("#voltar").textContent = `← Voltar para ${obra.titulo}`;
  document.title = `Pedido: ${obra.titulo} | ${SITE.nome}`;

  // Sem configuração: mantém o contato por WhatsApp/e-mail
  if (!pedidosAtivos()) {
    $("#passo-dados").innerHTML = `
      <div class="pedido-form">
        <h1>Pedido de print</h1>
        <p class="pedido-intro">Fale comigo para fazer o pedido de <strong>${esc(obra.titulo)}</strong>.</p>
        ${botoesPedido(`Print: ${obra.titulo}`, `Olá! Quero o print de "${obra.titulo}". Como faço o pedido?`)}
      </div>`;
    return;
  }

  const estado = {
    tamanho: Math.min(Math.max(Number(params.get("tamanho")) || 0, 0), PRINTS.tamanhos.length - 1),
    quantidade: 1,
    moldura: molduraAtiva() && params.get("moldura") === "1",
    uf: "",
  };
  // frete: número = valor; null = combinar por mensagem; undefined = falta o CEP
  const total = () => {
    const t = PRINTS.tamanhos[estado.tamanho];
    const subtotal = valorPrint(estado.tamanho, estado.moldura) * estado.quantidade;
    const frete = freteCalculado({ uf: estado.uf, tamanho: estado.tamanho, moldura: estado.moldura, quantidade: estado.quantidade });
    const ok = typeof frete === "number";
    return { t, rotulo: rotuloPrint(estado.tamanho, estado.moldura), subtotal, frete, total: ok ? subtotal + frete : null };
  };
  const textoFrete = (f) =>
    f === undefined ? "Informe o CEP" : f === null ? "A combinar" : f ? reais(f) : "Grátis";

  // Resumo (lado direito)
  const resumo = $("#resumo");
  const desenharResumo = () => {
    const c = total();
    resumo.innerHTML = `
      <div class="resumo-obra">
        ${imgHTML(obra.id, obra.alt || obra.titulo, { sizes: "120px" })}
        <div>
          <p class="rotulo">Print</p>
          <h2>${esc(obra.titulo)}</h2>
          <p class="nota">${esc(PRINTS.papel)}. ${esc(PRINTS.observacao)}</p>
        </div>
      </div>
      ${molduraAtiva() ? `
      <fieldset class="tamanhos">
        <legend class="bloco-titulo">Acabamento</legend>
        <label>
          <input type="radio" name="acabamento" value="0" ${estado.moldura ? "" : "checked"}>
          <span><strong>Só o print</strong></span>
        </label>
        <label>
          <input type="radio" name="acabamento" value="1" ${estado.moldura ? "checked" : ""}>
          <span><strong>Com moldura</strong> ${esc(PRINTS.moldura.descricao || "")}</span>
        </label>
      </fieldset>` : ""}
      <fieldset class="tamanhos">
        <legend class="bloco-titulo">Tamanho</legend>
        ${PRINTS.tamanhos.map((t, i) => `
          <label>
            <input type="radio" name="tamanho" value="${i}" ${i === estado.tamanho ? "checked" : ""}>
            <span><strong>${esc(t.nome)}</strong> ${esc(t.medida)}</span>
            <em>${reais(valorPrint(i, estado.moldura))}</em>
          </label>`).join("")}
      </fieldset>
      <div class="quantidade">
        <span class="bloco-titulo">Quantidade</span>
        <div class="quantidade-controle">
          <button type="button" data-qtd="-1" aria-label="Diminuir quantidade" ${estado.quantidade <= 1 ? "disabled" : ""}>−</button>
          <output aria-live="polite">${estado.quantidade}</output>
          <button type="button" data-qtd="1" aria-label="Aumentar quantidade" ${estado.quantidade >= QTD_MAXIMA ? "disabled" : ""}>+</button>
        </div>
      </div>
      <dl class="totais">
        <div><dt>${estado.quantidade} × ${esc(c.rotulo)}</dt><dd>${reais(c.subtotal)}</dd></div>
        <div><dt>Frete${estado.uf ? ` (${esc(estado.uf)})` : ""}</dt><dd>${textoFrete(c.frete)}</dd></div>
        <div class="total"><dt>Total</dt><dd>${c.total === null ? "—" : reais(c.total)}</dd></div>
      </dl>
      <p class="nota">${c.frete === undefined ? "O frete é calculado pelo CEP de entrega. " : ""}${c.frete === null ? "O frete deste pedido para o seu estado é combinado por mensagem. " : ""}Pagamento por Pix. O código aparece depois que você preencher os dados.</p>`;
  };
  resumo.addEventListener("change", (e) => {
    if (e.target.name === "tamanho") {
      estado.tamanho = Number(e.target.value);
      desenharResumo();
    }
    if (e.target.name === "acabamento") {
      estado.moldura = e.target.value === "1";
      desenharResumo();
    }
  });
  resumo.addEventListener("click", (e) => {
    const b = e.target.closest("[data-qtd]");
    if (!b) return;
    estado.quantidade = Math.min(Math.max(estado.quantidade + Number(b.dataset.qtd), 1), QTD_MAXIMA);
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

  form.uf.addEventListener("change", () => {
    estado.uf = form.uf.value;
    desenharResumo();
  });

  // CEP -> endereço (ViaCEP, serviço público e gratuito)
  form.cep.addEventListener("input", async () => {
    const cep = soDigitos(form.cep.value);
    if (cep.length !== 8) return;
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
    const vazio = obrigatorios.find((n) => !form[n].value.trim());
    if (vazio) return mostrarErro("Preencha todos os campos obrigatórios.", form[vazio]);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.value.trim())) return mostrarErro("Confira o e-mail.", form.email);
    if (![10, 11].includes(soDigitos(form.telefone.value).length)) return mostrarErro("Confira o WhatsApp, com DDD.", form.telefone);
    if (!cpfValido(form.cpf.value)) return mostrarErro("Esse CPF não é válido. Confira os números.", form.cpf);
    if (soDigitos(form.cep.value).length !== 8) return mostrarErro("Confira o CEP.", form.cep);
    if ($("#quer-dedicatoria").checked && !form.dedicatoria.value.trim()) return mostrarErro("Escreva para quem é a dedicatória.", form.dedicatoria);
    if (!form.consentimento.checked) return mostrarErro("Marque a autorização de uso dos dados para continuar.", form.consentimento);
    if (form.botcheck.checked) return; // robô

    const c = total();
    if (c.frete === undefined) return mostrarErro("Escolha o estado (UF) para calcular o frete.", form.uf);
    if (c.frete === null) {
      const msg = `Olá! Quero o print de "${obra.titulo}" (${c.rotulo}) × ${estado.quantidade}, para entrega em ${form.cidade.value.trim()}/${form.uf.value}. Qual fica o frete?`;
      erro.innerHTML = `O frete desse pedido para ${esc(form.uf.value)} é combinado por mensagem. Fale comigo:
        <a href="${linkWhatsApp(msg)}" target="_blank" rel="noopener">WhatsApp</a> ·
        <a href="${linkEmail(`Pedido: ${obra.titulo}`, msg)}">e-mail</a>`;
      erro.hidden = false;
      return;
    }
    const numero = novoNumeroPedido();
    const endereco = `${form.rua.value.trim()}, ${form.numero.value.trim()}${form.complemento.value.trim() ? ` – ${form.complemento.value.trim()}` : ""} – ${form.bairro.value.trim()} – ${form.cidade.value.trim()}/${form.uf.value} – CEP ${form.cep.value}`;

    const dados = {
      access_key: SITE.formulario,
      subject: `Novo pedido ${numero}: ${obra.titulo} (${c.rotulo}) × ${estado.quantidade} — ${reais(c.total)}`,
      from_name: `Site ${SITE.nome}`,
      replyto: form.email.value.trim(),
      "Pedido": numero,
      "Obra": obra.titulo,
      "Tamanho": `${c.t.nome} (${c.t.medida})`,
      "Acabamento": estado.moldura ? "Com moldura" : "Só o print",
      "Quantidade": String(estado.quantidade),
      "Subtotal": reais(c.subtotal),
      "Frete": reais(c.frete),
      "Total": reais(c.total),
      "Pagamento": "Pix (aguardando confirmação)",
      "Nome": form.nome.value.trim(),
      "E-mail": form.email.value.trim(),
      "WhatsApp": form.telefone.value,
      "CPF": form.cpf.value,
      "Endereço": endereco,
      "Dedicatória": $("#quer-dedicatoria").checked ? form.dedicatoria.value.trim() : "Não",
      "Observações": form.observacoes.value.trim() || "—",
      botcheck: false,
    };

    const botao = $("#enviar");
    botao.disabled = true;
    botao.textContent = "Enviando…";
    try {
      const resposta = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(dados),
      });
      const json = await resposta.json().catch(() => ({}));
      if (!resposta.ok || json.success === false) throw new Error(json.message || "Falha no envio");
      mostrarPagamento({ obra, c, quantidade: estado.quantidade, numero, email: dados["E-mail"] });
    } catch {
      botao.disabled = false;
      botao.textContent = "Continuar para o pagamento";
      const msg = `Olá! Tentei fazer o pedido ${numero} pelo site e deu erro: print de "${obra.titulo}", ${c.rotulo}, quantidade ${estado.quantidade}, total ${reais(c.total)}.`;
      erro.innerHTML = `Não foi possível enviar o pedido agora. Tente de novo em instantes ou fale comigo:
        <a href="${linkWhatsApp(msg)}" target="_blank" rel="noopener">WhatsApp</a> ·
        <a href="${linkEmail(`Pedido ${numero}`, msg)}">e-mail</a>`;
      erro.hidden = false;
    }
  });
}

// ---------- Passo 2: Pix ----------

function mostrarPagamento({ obra, c, quantidade, numero, email }) {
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

  const comprovante = `Olá! Paguei o pedido ${numero} (print de "${obra.titulo}", ${c.rotulo} × ${quantidade}, ${reais(c.total)}). Segue o comprovante.`;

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
          <div><dt>${quantidade} × ${esc(obra.titulo)} (${esc(c.rotulo)})</dt><dd>${reais(c.subtotal)}</dd></div>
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
