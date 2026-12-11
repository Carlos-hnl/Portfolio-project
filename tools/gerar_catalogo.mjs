// Gera servidor/src/catalogo.js a partir de assets/obras.js, para o servidor
// usar exatamente os mesmos preços, obras e tabela de frete do site.
// Rode: node tools/gerar_catalogo.mjs  (o tools/versao.py já roda sozinho)
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const codigo = readFileSync(path.join(raiz, "assets/obras.js"), "utf8");
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${codigo}\n;globalThis.__d = { PRINTS, OBRAS, SITE };`, ctx);
const { PRINTS, OBRAS, SITE } = ctx.__d;

const catalogo = {
  site: SITE.url || "https://carloshnl.com.br",
  tamanhos: PRINTS.tamanhos.map((t) => ({ nome: t.nome, medida: t.medida, valor: t.valor })),
  moldura: { ativo: Boolean(PRINTS.moldura && PRINTS.moldura.ativo), valores: (PRINTS.moldura && PRINTS.moldura.valores) || [] },
  frete: PRINTS.frete,
  obras: Object.fromEntries(
    OBRAS.filter((o) => o.venda && o.venda.prints).map((o) => [o.id, { titulo: o.titulo }])
  ),
};

const saida = `// Arquivo gerado por tools/gerar_catalogo.mjs a partir de assets/obras.js. Não edite à mão.
export const CATALOGO = ${JSON.stringify(catalogo, null, 2)};
`;
writeFileSync(path.join(raiz, "servidor/src/catalogo.js"), saida);
console.log(`catálogo: ${Object.keys(catalogo.obras).length} obras com print`);
