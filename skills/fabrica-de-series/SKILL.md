---
name: fabrica-de-series
description: Fábrica de Séries — produz episódios de SÉRIE ORGÂNICA que vende (Reels/Shorts/TikTok 9:16) no MODELO VALIDADO pelo autor (02/12/2026, padrão atualizado 03/12) — personagens ilustrados pelo Codex dentro de um mundo 3D feito por código (motor3d/cena2), cenário pintado pelo Codex, rosto que mexe (boca com a voz, piscar, troca de expressão), muitos ângulos (de longe vindo, de cima, de baixo, 1ª/2ª/3ª pessoa), 2º padrão ESTILO VETOR 2.5D + PAINEL (O Laço: desenho vetorial em camadas, painéis no topo, cronômetro, documentário curto de caso real/guerra), corte a cada ~2 s, narradora em "você", "primeiro instinto… ERRADO", regra por episódio, som de cada objeto, voto 1/2 com custo e PARTE N. Use quando o autor pedir "Fábrica de Séries", "faz um episódio", "parte 2/3 da Domingo", "parte 2 do Cearense em Belém", "parte 2 da A pia", "série orgânica", "conteúdo orgânico em série", "modelo validado", "série de curiosidade", "mesma série pra outro nicho", "troca o personagem pra outro nicho", "estilo vetorial", "estilo do painel", "estilo do O Laço", "documentário nesse estilo", "conta uma guerra nesse estilo". NÃO é anúncio pago (isso é a Fábrica de Criativos).
---

# Fábrica de Séries (conteúdo orgânico em série)

Fala com o autor em português do Brasil simples (ele não é programador). Projeto em `C:\Users\Thiago\Downloads\TITI-AI\acervo-2d`.

## Antes de qualquer coisa
1. Ler o manual: `acervo-2d/FABRICA-DE-SERIES.md` (modelo validado, ordem do episódio, regras, comandos, custos, troca de nicho; **seção 9 = padrão atual**).
2. Ler `acervo-2d/motor3d/PADRAO-QUALIDADE.md` (checklist) e as últimas seções de `acervo-2d/maquina/LICOES.md`.
3. Assistir (folha de quadros) as referências: `videos/s3-b-domingo-p2`, `videos/s3-b-domingo-p3` e `videos/s4-tucupi-p1` — padrão a igualar ou superar.

## Padrão atual (autor, 03/12/2026)
Estilo da Domingo P2/P3 (cenário pintado pelo Codex no traço do elenco, personagem = desenho do Codex) **+ rosto que mexe + ângulos variados**.
NADA de mundo hiper-realista nem boneco articulado de corpo inteiro ("pilha demais").

## 2º padrão oficial: ESTILO VETOR 2.5D + PAINEL (aprovado 03/12/2026, "O Laço · Parte 1")
Pedido "aquele estilo vetorial / do painel / do O Laço" = este. Manual **seção 11**; análise da referência em `ESTILO-VETOR-REFERENCIA.md` (nesta skill).
- Desenho vetorial de animação explicativa (cabeça enorme e redonda, olho de bolinha, contorno preto grosso, cor chapada) em CAMADAS com parallax.
- `"estilo": "vetor"` no ELENCO, nas MAOS e no set do cenário. Sprite chapado = emissão 0,78.
- Tela: `"hud_estilo": "painel"` + `hud.painel {titulo, icones, valor, sub}` + `"crono"` (cronômetro vermelho + PARTE N) + `"falante"` (nome de quem fala).
- Cor final: `eq=saturation=0.78:gamma=0.9:contrast=1.05`. Modelo: `videos/s8-lobo-guara-p1`.
- Serve para série com voto e para DOCUMENTÁRIO curto (caso real completo + pergunta pro público no fim).
- Documentário-modelo: `videos/s9-guerra-emus` (A Guerra dos Emus, 59 s): painel vira PLACAR do fato (`conta`, `painel_b`), sub-plano pela palavra, `crono_cena`, binóculo, bando. Roteiro novo com `"sub_ate_corte": true`, `"clique_legenda": true`, `"pan_min": 0.3`.

## Fluxo de um episódio
1. **História** plano a plano (2–4 palavras por frase, 1 frase = 1 plano ≈ 2 s). Fato/lição conferido em fonte boa. Mostrar ao autor e ESPERAR aprovação antes de gastar voz ou desenho.
2. **Arte pelo Codex** (só o que falta; reaproveitar elenco e cenários). Abrir o Space (`videos/<slug>/space.html`, servidor "space-acervo-2d") ANTES de disparar.
   - Elenco inteiro num lote: `python -I motor3d/elenco/gerar_lote.py <quem1> <quem2> ...` (bases → poses + mãos 1ª pessoa → ROSTOS: boca a/o/e, pisca, careta). Personagem novo = `ELENCO`/`MAOS` em `gerar_elenco.py`; pose com coisa verde = `"fundo": "magenta"`.
   - Cenários: `python -I motor3d/elenco/gerar_cenario.py <set1> <set2> ... --paralelo 3`. Conferir tudo numa folha antes de usar.
3. **Motor**: lugar novo = bloco `novoSet` (só carrega se o roteiro usa) + câmeras em `motor3d/cena2.js`. Prévia só nos quadros-chave (`--previa --tempos`, 1 quadro por plano).
4. **Voz** (Jessica): `python maquina/maquina.py videos/<slug> voz` (sem -I). Depois `motor3d/aperta_voz.py` (encurta os respiros de ~0,5 s) e `motor3d/pausa_voz.py` (silêncios dramáticos). Trocar 1 frase: `motor3d/emenda_voz.py`.
5. **Render + som + junção** (comandos no manual), versão celular.
6. **QA**: `ferramentas/medir_quadros.py` contra a referência + olhar todos os planos. Nenhum número abaixo do episódio anterior. Corrigir antes de mandar.
7. **Aprender**: 1 seção nova em `maquina/LICOES.md`; atualizar o manual se a regra mudou; copiar a skill para `kids/skills` e fazer commit/push.

## Regras que não mudam
- Nicho evangélico: versículo sempre narrado inteiro (NVI) e sem prometer milagre/cura/dinheiro. Outro nicho (ex.: curiosidade regional): a lição é a REGRA Nº N, fato conferido, sem estereótipo ofensivo.
- Nunca dizer "a maioria votou" sem voto real; a parte seguinte abre com "VOCÊ ESCOLHEU".
- Som de cada objeto no tempo da ação. Voz ~7 dB acima do fundo, −14 LUFS. Faltou um som? `ferramentas/buscar_som.py` pega no Freesound (CC0).
- Uma conversa nova por episódio/lote (conversa longa gasta muito do plano).
- Codex é o executor de imagens (assinatura do ChatGPT); o Claude escreve história, motor e faz o QA.

## Cópia de segurança
A pasta `motor/` desta skill guarda uma cópia do código do motor (cena2, render, som, elenco, ferramentas). Se o PC perder `acervo-2d/motor3d`, restaurar dali (`npm i puppeteer-core@23 three@0.170.0` na pasta motor3d).
