# Portfólio — Hnl

Site de portfólio feito só com HTML, CSS e JavaScript. Não precisa de servidor nem de banco de dados.

Online: https://carloshnl.com.br/

## Páginas

| Arquivo | O que é |
|---|---|
| `index.html` | Início: destaque, galeria com filtros, resumo do Sobre e contato |
| `obra.html?id=...` | Página de cada obra: ficha técnica, compra do original e do print |
| `livros.html` | Livros ilustrados: lista e chamada para orçamentos de ilustração |
| `livro.html?id=...` | Página de cada livro: capa, ficha, galeria de ilustrações e compra |
| `venda.html` | À venda: originais, telas, prints e livros, com filtros |
| `sobre.html` | Biografia, trajetória (exposições, formação, publicações) e perguntas frequentes |

Todo o conteúdo fica em **`assets/obras.js`**. As páginas são montadas a partir dele.

---

## Adicionar uma obra nova

**1. Gere as imagens do site**

Os arquivos em alta resolução **não vão para o GitHub**: tudo o que está no repositório fica público, e quem baixasse a imagem grande poderia imprimir o próprio print. A pasta `img/originais` existe só no seu computador (o Git a ignora). Duas formas:

- **Pedindo ao Claude:** mande a foto da obra e peça para gerar as imagens do site.
- **No computador:** coloque a imagem em `img/originais`, rode `pip install pillow` (só da primeira vez) e `python tools/otimizar_imagens.py`. Depois envie para o GitHub só o que mudou em `img/obras` e `assets/imagens.js`.

O site usa no máximo 1600 px de largura, o que fica ótimo na tela e fraco para imprimir.

> O nome do arquivo vira o **id** da obra: em minúsculas, sem acentos e com hífens no lugar de espaços.
> Exemplo: `Noite Branca.jpg` → id `noite-branca`.

**2. Cadastre a obra**
- Abra `assets/obras.js` e clique no lápis (✏️ **Edit**).
- Dentro de `const OBRAS = [ ... ]`, copie um bloco `{ ... },` e cole logo abaixo.
- Troque os dados:

```js
{
  id: "noite-branca",
  titulo: "Noite Branca",
  serie: "",
  ano: "2025",
  tecnica: "Óleo sobre tela",
  dimensoes: "60 × 80 cm",
  descricao: "Texto curto sobre a obra.",
  alt: "O que aparece na imagem, para quem usa leitor de tela.",
  venda: {
    original: { status: "disponivel", preco: "R$ 2.400", observacao: "Acompanha moldura." },
    prints: true,
  },
},
```

- Clique em **Commit changes**. O site atualiza em um ou dois minutos.

A obra aparece na galeria, ganha uma página própria e, se estiver à venda, entra em **À venda**.

### Campos de venda

| Campo | Valores |
|---|---|
| `status` | `"disponivel"`, `"reservado"`, `"vendido"` ou `""` (não está à venda) |
| `preco` | Texto livre, como `"R$ 1.200"`. Vazio aparece como "Sob consulta" |
| `prints` | `true` vende reproduções nos tamanhos definidos em `PRINTS`; `false` não vende |

Quando uma obra for vendida, basta trocar `status: "disponivel"` por `status: "vendido"`. Ela continua no portfólio e sai dos originais à venda.

### Telas, fotografias e outras técnicas

Funcionam da mesma forma. O que muda é o texto em `tecnica`, como `"Óleo sobre tela"` ou `"Fotografia, impressão em fine art"`.

### Preços, moldura e frete dos prints

Ficam no bloco `PRINTS` no início de `assets/obras.js` e valem para todas as obras.

- **Tamanhos:** nome, medida e valor do print simples.
- **Moldura:** `valores` é o preço do print já emoldurado, na mesma ordem dos tamanhos. Com `ativo: false`, a opção não aparece no site.
- **Frete:** um valor por região, descoberta pelo estado do CEP (RJ, Sudeste, Sul, Centro-Oeste, Nordeste, Norte). `semMoldura` vale para A4 e A3; `comMoldura` tem uma tabela para cada tamanho. `null` faz o site pedir para combinar o frete por mensagem naquela região. `adicional` soma um valor por peça a mais no mesmo pedido.
- Para descobrir os valores, simule no Melhor Envio do seu CEP até uma capital de cada região, com as medidas e o peso da embalagem.

## Adicionar um livro

1. Gere as imagens da capa e das ilustrações como no caso das obras, com nomes que comecem pelo livro, por exemplo `menino-voa-capa.jpg`, `menino-voa-01.jpg`, `menino-voa-02.jpg`...
2. Em `assets/obras.js`, dentro de `const LIVROS = [ ]`, copie o modelo que está logo acima da lista e preencha:
   - `capa`: o id da imagem da capa (`"menino-voa-capa"`);
   - `ilustracoes`: uma linha por imagem, `{ id: "menino-voa-01", legenda: "" }`, na ordem em que devem aparecer;
   - `venda`: `status: "disponivel"` com `preco`; se o livro for vendido numa loja (editora, Amazon), coloque o endereço em `link` e o botão vira "Comprar na loja". Sem `link`, o pedido chega por WhatsApp ou e-mail.

O livro aparece em **Livros**, ganha página própria (`livro.html?id=menino-voa`) e, se estiver à venda, entra em **À venda** no filtro Livros. A página do livro é um bom link para mandar a editoras e autores como portfólio.

## Editar a página Sobre

No bloco `SOBRE` de `assets/obras.js` ficam a biografia, a cidade, as listas de exposições, formação e publicações e as perguntas frequentes. Listas vazias não aparecem no site.

## Pedido online de prints (formulário + Pix)

O botão **Comprar print · Pix** abre `pedido.html`, onde a pessoa escolhe tamanho e quantidade e preenche nome, e-mail, WhatsApp, CPF, endereço (o CEP preenche o resto) e dedicatória. Ao enviar:

1. os dados chegam no seu e-mail pelo **Web3Forms**, com assunto `Novo pedido HNLXXXXXX: Obra (A3) × 2 — R$ 110`. A pessoa não vê para onde foi;
2. aparece o **Pix com o valor exato** (QR code e Copia e Cola), com o número do pedido no código.

Para ligar, preencha em `SITE` (em `assets/obras.js`):
- `formulario`: a chave de acesso do Web3Forms (crie em web3forms.com com o seu e-mail);
- `pix.chave`, `pix.nome` e `pix.cidade`: sua chave Pix e o nome/cidade como aparecem no banco.

Enquanto algum estiver vazio, os prints continuam com os botões de WhatsApp e e-mail. Confira sempre no app do banco se o Pix entrou antes de enviar.

## Contato

Em `SITE`, no início de `assets/obras.js`: `email`, `instagram` e `whatsapp`. Com o WhatsApp preenchido, todos os botões de compra abrem uma conversa com a mensagem pronta. Sem ele, abrem um e-mail.

---

## Dicas

- **Errou alguma vírgula ou aspa?** Se a galeria sumir depois de uma edição, quase sempre é isso. Abra o commit no GitHub para ver o que mudou, ou desfaça a edição.
- **Proteção das imagens:** nunca envie arquivos em alta resolução para o GitHub. Guarde-os no computador ou num drive particular.
- **Rodar no computador:** abra o `index.html` no navegador. Para gerar as imagens localmente: `pip install pillow` e `python tools/otimizar_imagens.py`.

## Atualizar o cache dos navegadores

Depois de mudar arquivos em `assets/` (CSS ou JS), rode `python3 tools/versao.py` antes do commit. Ele troca o `?v=` nas páginas e os visitantes recebem a versão nova na hora.

## Carrinho e pagamento online

- **Carrinho:** fica no navegador do cliente (`localStorage`). Código em `assets/main.js` (seção "Carrinho") e `assets/pedido.js`.
- **Pix direto:** continua funcionando sem servidor (QR code gerado na página).
- **Mercado Pago (cartão e Pix):** feito pelo servidor em `servidor/` (Cloudflare Worker `carloshnl-pagamentos`).
  - `servidor/src/index.js`: rotas `/checkout` (cria a order) e `/webhook` (avisos do Mercado Pago).
  - `servidor/src/catalogo.js`: preços e obras, **gerado** de `assets/obras.js` por `node tools/gerar_catalogo.mjs` (o `tools/versao.py` já roda).
  - Testes locais: `cd servidor && node teste.mjs`.
  - Segredos no painel da Cloudflare (Settings > Variables and Secrets): `MP_ACCESS_TOKEN` e, opcional, `MP_WEBHOOK_SECRET`.
  - Liga e desliga em `assets/obras.js`, `SITE.pagamentoOnline.ativo`. Com `false`, a opção só aparece em `pedido.html?testar-pagamento`.
- Retorno do pagamento: `pedido-status.html`.
