---
name: fabrica-de-series
description: Fábrica de Séries — produz episódios de SÉRIE ORGÂNICA que vende (Reels/Shorts/TikTok 9:16) no MODELO VALIDADO pelo autor em 02/12/2026 — personagens ilustrados pelo Codex dentro de um mundo 3D feito por código (motor3d/cena2), cenário pintado pelo Codex, corte a cada ~2 s, muitos ângulos, narradora em "você", "primeiro instinto… ERRADO", regra por episódio, versículo narrado, som de cada objeto, voto 1/2 com custo e PARTE N. Use quando o autor pedir "Fábrica de Séries", "faz um episódio", "parte 2/3 da Domingo", "parte 2 da A pia", "série orgânica", "conteúdo orgânico em série", "modelo validado", "mesma série pra outro nicho", "troca o personagem pra outro nicho". NÃO é anúncio pago (isso é a Fábrica de Criativos).
---

# Fábrica de Séries (conteúdo orgânico em série)

Fala com o autor em português do Brasil simples (ele não é programador). Projeto em `C:\Users\Thiago\Downloads\TITI-AI\acervo-2d`.

## Antes de qualquer coisa
1. Ler o manual: `acervo-2d/FABRICA-DE-SERIES.md` (modelo validado, ordem do episódio, regras, comandos, custos, troca de nicho).
2. Ler `acervo-2d/motor3d/PADRAO-QUALIDADE.md` (checklist) e as últimas seções de `acervo-2d/maquina/LICOES.md`.
3. Assistir (folha de quadros) a referência: `videos/s3-b-domingo-p2` — é o padrão a igualar ou superar.

## Fluxo de um episódio
1. **História** plano a plano (2–4 palavras por frase, 1 frase = 1 plano ≈ 2 s). Mostrar ao autor antes de gastar voz quando for história nova.
2. **Arte pelo Codex** (só o que falta; reaproveitar elenco e cenários): `gerar_elenco.py`, `gerar_maos.py`, `gerar_cenario.py` em `motor3d/elenco/`. Conferir cada desenho numa folha antes de usar.
3. **Motor**: cômodo novo = bloco `novoSet` + câmeras em `motor3d/cena2.js`. Prévia só nos quadros-chave (`--previa --tempos`).
4. **Voz** (Jessica). Ajustes sem regravar: `motor3d/emenda_voz.py`, `motor3d/pausa_voz.py`.
5. **Render + som + junção** (comandos no manual), versão celular.
6. **QA**: `ferramentas/medir_quadros.py` contra a referência + olhar todos os planos. Corrigir antes de mandar.
7. **Aprender**: 1 seção nova em `maquina/LICOES.md`; atualizar o manual se a regra mudou.

## Regras que não mudam
- Versículo sempre narrado inteiro (NVI) e sem prometer milagre/cura/dinheiro.
- Nunca dizer "a maioria votou" sem voto real; a parte seguinte abre com "VOCÊ ESCOLHEU".
- Som de cada objeto no tempo da ação. Voz ~7 dB acima do fundo, −14 LUFS.
- Uma conversa nova por episódio/lote (conversa longa gasta muito do plano).
- Codex é o executor de imagens (assinatura do ChatGPT); o Claude escreve história, motor e faz o QA.

## Cópia de segurança
A pasta `motor/` desta skill guarda uma cópia do código do motor (cena2, render, som, elenco, ferramentas). Se o PC perder `acervo-2d/motor3d`, restaurar dali (`npm i puppeteer-core@23 three@0.170.0` na pasta motor3d).
