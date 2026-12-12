# Servidor de pagamento (Cloudflare Worker)

Publicado automaticamente pela Cloudflare (Workers Builds) a cada mudança nesta pasta,
com o comando `cd servidor && npx wrangler deploy`.

- Código: `src/index.js`
- Preços e obras: `src/catalogo.js` (gerado de `assets/obras.js` por `node tools/gerar_catalogo.mjs`)
- Testes locais: `node teste.mjs`
- Segredos (painel da Cloudflare > Settings > Variables and Secrets):
  - `MP_ACCESS_TOKEN`: Access Token do Mercado Pago
  - `MP_WEBHOOK_SECRET`: assinatura secreta dos Webhooks (opcional)
  - `RESEND_API_KEY`: chave do Resend, para o e-mail "pedido pago" (opcional)
- Variável `EMAIL_AVISO` (em `wrangler.jsonc`): para onde vai o e-mail "pedido pago"
