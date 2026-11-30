---
name: segurar-cliente
description: Reduz cancelamento, reembolso e pagamento perdido — fluxo de cancelamento com pesquisa de saída e oferta para ficar, sinais de risco antes de o cliente sair, nota de saúde do cliente, recuperação de cartão recusado/boleto/Pix não pago e carrinho abandonado (régua de mensagens por WhatsApp e e-mail), métricas de churn por safra. Use quando o autor falar em "muito reembolso", "cliente cancelando", "assinatura caindo", "recuperar venda perdida", "Pix gerado e não pago", "cartão recusado", "carrinho abandonado", "como segurar o cliente", "pós-venda". Para upsell use copy-upsell-writer; para o webhook da Cakto, cakto-webhook.
metadata:
  origem: "coreyhaines31/marketingskills (skill churn-prevention, licença MIT) — adaptada ao autor em 30/11/2026"
---

# Segurar cliente

O guia completo (em inglês, pensado para assinatura SaaS com Stripe) está em `references/guia-original.md`. Adapte para o nosso mundo: venda única low ticket na Cakto, entrega pelo WhatsApp, eventual assinatura. Responda ao autor em português simples.

## Antes de começar

Junte (perguntando só o que faltar):
- Tipo: venda única (o "churn" aqui é **reembolso** e **venda não paga**) ou assinatura (cancelamento mensal).
- Números: taxa de reembolso, Pix/boletos gerados vs pagos, cartões recusados, motivos de reclamação.
- Ferramentas: Cakto (eventos de webhook — consulte pelo MCP da Cakto e pela skill `cakto-webhook`), WhatsApp, e-mail (`email-template-builder`).

## Três frentes

**1. Venda que não foi paga (involuntário)** — normalmente o maior ganho rápido.
- Pix/boleto gerado e não pago: lembrete curto pelo WhatsApp em ~15 min, 2 h e 24 h, com o link do pagamento e a prévia/benefício.
- Cartão recusado: sugerir Pix na hora.
- Carrinho abandonado: uma mensagem útil, não insistente.
- Meça: % recuperado de cada etapa.

**2. Reembolso / cancelamento (voluntário)**
- Pergunte o motivo antes (pesquisa de saída de 1 pergunta).
- Oferta para ficar ligada ao motivo: refazer a homenagem, trocar foto, ajuste grátis, pausar em vez de cancelar (assinatura).
- **Nunca** dificulte o reembolso nem esconda o botão — é ilegal (CDC, direito de arrependimento de 7 dias) e queima a reputação e a conta de anúncios.

**3. Prevenção (antes de querer sair)**
- Sinais de risco: não abriu a entrega, reclamou no suporte, demora na entrega, expectativa errada criada pelo anúncio.
- Ação: entrega rápida, mensagem de boas-vindas, conferir se recebeu, alinhar promessa do criativo com o que é entregue.

## Regras do autor

- Mensagens de WhatsApp só para quem deu o número no checkout, com opção de parar.
- Dados do cliente nunca em URL ou planilha pública.
- Toda régua nova vira teste: uma mudança por vez, medida pela safra (clientes do mesmo período).

## Referências (em inglês)

| Arquivo | Quando ler |
|---|---|
| `references/cancel-flow-patterns.md` | Fluxo de cancelamento e ofertas para ficar |
| `references/dunning-playbook.md` | Recuperação de pagamento recusado/não pago |

## Saída

Diagnóstico das 3 frentes com números → a frente com mais dinheiro parado → régua/mensagens prontas em português → métrica e prazo para medir.
