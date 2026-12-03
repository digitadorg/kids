# Padrão de qualidade da série (02/12/2026) — "nível Your Trainer Arc / Day 23"
Referências medidas quadro a quadro: `TITI-AI/referencias/yt-cP_c-swfRIc` (Short "Someone Watched You Sleep", 2:40, 4.794 quadros),
`yt-gtaL6tqougE`, `day23-ig-*`. Ferramenta: `ferramentas/medir_quadros.py`.

## O que define o nível (e como a máquina faz)
| no Short | como fazemos |
|---|---|
| Boneco ILUSTRADO (sombreado, dobras, olhos com brilho), vários ângulos | Codex desenha o elenco: `python -I motor3d/elenco/gerar_elenco.py <quem>` (base + poses editando a base = mesma pessoa). Fundo verde → recorte automático. |
| Mãos e objetos em close desenhados no mesmo traço | `motor3d/elenco/gerar_maos.py` (mão com celular: a tela verde vira buraco e a tela real do motor aparece atrás; punho batendo). |
| Corte a cada ~2 s (5 planos/10 s); cada frase = 1 imagem | roteiro com frases de 2–6 palavras; 1 cena = 1 plano; inserts (celular, maçaneta, pés) entre os planos da personagem |
| Câmera na mão, anda de lado e afasta | `cena2.js`: pan lateral alternado + afastar + tremor lento e fino em todo plano |
| Escuro de cinema (~50% da tela em sombra), luz prática quente | luz por ambiente, vinheta, bloom só no que brilha, desfoque de profundidade |
| Teatro de sombra (pés atrás da porta, silhueta na parede) | fresta de luz desenhada com a sombra recortada; silhueta invisível que só projeta sombra |
| HUD: dia, hora, lugar, regra, contador; voto verde/vermelho; PARTE N | `cena2.html` |
| Som que nunca para + 1 efeito por corte + SOM DE CADA OBJETO | `som2.py`: ambiente por lugar + foley real (Adobe) + `acervo/sons/foley-*` (batida, passos, sacola) sincronizados com a ação |
| Versículo | SEMPRE narrado inteiro e ≥ 4 s na tela (`versiculo.narrado`) |
| Personagem não "pula" de pose | entrada com assentamento (antecipação), respiração, balanço, piscar, boca; poses intermediárias pedidas ao Codex quando o movimento aparece na tela |

## Checklist antes de entregar (QA)
1. Rodar `medir_quadros.py` e comparar com a referência. Régua mínima (nível Domingo P3, autor 03/12 — nenhum número abaixo): **câmera mexendo ≥ 83% dos planos**, **corte ≤ 2,0 s**, **pan ≥ 48%**, **sons ≥ 8/10 s**, **sombra (escuro) 30–55%**, **−14 LUFS**. Cearense em Belém P1: 87–91% · 1,65 s · 57% · 10,5 · 40% · −14,3. Em episódio novo usar `"mov_forte": true`, `"pan_min": 0.12`, `"celular_anda": true`.
2. Ver TODOS os planos (planos.jpg) e os quadros-chave em tamanho cheio: tela do celular legível? rosto cortado? algo tapando a câmera?
3. Continuidade: a pose bate com a história (se sentou, continua sentada).
4. Nada de plano vazio: toda cena tem algo se mexendo (pés, luz, poeira, ator, objeto).
5. Livro/produto sem estourar de brilho.

## Rosto e ângulos (padrão de 03/12)
- Todo personagem que fala na cena tem `<pose>-a/-o/-e` (boca com a voz) e os closes têm `<pose>-pisca`; troca de expressão sem corte com `"muda"`.
- Todo episódio usa pelo menos: 1 plano vindo de longe, 1 de cima, 1 de baixo, 1ª pessoa (mão), 2ª pessoa (de frente pro "você") e 3ª pessoa (por cima do ombro).

## Próximos degraus
- Cenários com textura pintada pelo Codex (paredes, chão, pôsteres, janelas) no mesmo traço do elenco.
- Ciclos completos (andar 4 quadros, correr, rastejar) pedidos ao Codex por personagem.
- Voz: plano pago da ElevenLabs (o grátis acaba e não permite uso comercial).
