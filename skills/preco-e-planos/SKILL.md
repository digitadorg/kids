---
name: preco-e-planos
description: Decide QUANTO cobrar e COMO organizar preço — preço inicial para aprender, preço por valor (não por custo nem por concorrente), degraus bom/melhor/top, âncora e chamariz, R$ 67,90 vs R$ 70, quando e como subir preço sem perder cliente, pesquisa de disposição a pagar e auditoria da página de preço. Use quando o autor perguntar "quanto cobro?", "subo o preço?", "monto planos?", "pacote básico e premium", "preço quebrado ou redondo", "o preço está barato demais?", "como aumentar o ticket", "testar preço". Para montar a oferta em si (bônus, garantia), ver oferta-irresistivel; escada de preço em dólar do funil LATAM, funil-upsell-downsell-dolar.
metadata:
  origem: "coreyhaines31/marketingskills (skill pricing v2.1.7, licença MIT) — adaptada ao autor em 30/11/2026"
---

# Preço e planos

O guia completo (em inglês, pensado para SaaS gringo) está em `references/guia-original.md`. Use a parte que serve para low ticket, serviço e micro-SaaS brasileiro. Responda ao autor em português simples, sempre com conta em R$.

## Antes de começar

Leia o que já existe: `memorias-vivas-context`, memória "Memórias Vivas histórico" (preços já testados e ROAS), e os números atuais (régua `metricas-80-10-10`). Se for perguntar a taxa da Cakto, consulte a conta pelo MCP da Cakto (`fees_retrieve`), nunca chute.

## Princípios

- **Preço por valor**: fica entre a melhor alternativa do cliente (piso) e o valor que ele percebe (teto). Custo é só o chão, nunca a base. Preço do concorrente é dado, não alvo.
- **Primeiro preço é para aprender**, não para acertar. Escolha, rode, leia o resultado.
- **Cuidado com o preço baixo demais**: atrai quem nunca pagaria preço real, dá falsa tração e é difícil subir depois.
- **Psicologia**: âncora (mostrar o caro primeiro), chamariz (o do meio parece o melhor negócio), preço quebrado (R$ 67,90 passa "oferta") vs redondo (R$ 70 passa "premium").

## Conta que sempre acompanha a resposta

Para cada preço proposto, mostre em tabela:
- preço → menos taxa da Cakto → menos custo de produção/geração (ex.: ~R$ 4 por homenagem no Grok) → **lucro por venda**;
- **CPA máximo** que ainda empata (lucro por venda) e o ROAS de empate (preço ÷ lucro por venda);
- quantas vendas a mais o preço menor precisaria para dar o mesmo lucro.

## Degraus (bom / melhor / top)

Bom = o essencial; Melhor = o recomendado (destacado); Top = tudo, 2–3× o Melhor. No low ticket brasileiro isso vira normalmente: produto de entrada + order bump + upsell. Para o funil pós-compra use `copy-upsell-writer` e `oto-funnel-builder`.

## Subir preço sem susto

1. Teste primeiro só em **cliente novo** (outro lote, outro link de checkout, outra campanha).
2. Não congele preço antigo para sempre; use período de transição.
3. Suba aos poucos e acompanhe conversão e reembolso.
4. Explique o porquê (mais valor) e dê uma opção generosa a quem já é cliente.

Aceite perder alguns: quem sai por aumento justo costuma ser o cliente que menos dá lucro.

## Testar preço com honestidade

Um preço por vez, mesma campanha e mesmo criativo, volume mínimo antes de decidir (combine com `fop-tracking` para o evento de compra estar certo). Nada de mostrar preço diferente para a mesma pessoa no mesmo dia.

## Referências (em inglês)

| Arquivo | Quando ler |
|---|---|
| `references/pricing-models.md` | Formas de cobrar (fixo, por uso, crédito, assinatura…) |
| `references/tier-structure.md` | Montar degraus/planos |
| `references/research-methods.md` | Pesquisa de disposição a pagar (Van Westendorp, MaxDiff) |
| `references/pricing-page-teardown.md` | Auditar página de preço (clareza + leitura por IA) |

## Saída

Preço recomendado, a conta de lucro/CPA de empate, o que testar primeiro e como medir. Se a resposta mudar a oferta, passe para `oferta-irresistivel`.
