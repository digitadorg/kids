# Ajustes da igreja — rodada 2 (QA do Claude na folha `motor3d/mundo/_fotos/folha.jpg`)

A estrutura ficou boa (palco, telão, bateria, bancos, porta, todas as câmeras). O problema: **parece render de jogo, não hiper-realista.** Continue SÓ dentro de `motor3d/mundo/` (o Claude já ligou `igreja_real.js` no `cena2.js`: não mude a assinatura de `montaIgrejaReal`, `animaIgrejaReal` e `CAMS_IGREJA`).

1. **Luz de cinema (o mais importante).** Hoje está chapada e clara por igual. Quero: nave com ~45–55% da imagem em sombra; luz principal = sol frio entrando pelas janelas em feixes visíveis com poeira; palco com "poças" de luz quente (spots de recorte) e o resto do palco mais escuro; telão como fonte de luz (ilumina levemente o palco em azul); paredes do fundo e teto caindo para o escuro; contraste alto, preto rico mas não esmagado. Diminua a luz ambiente/hemisfério; aposte em luz direcional + spots com sombra suave; use `fog` exponencial leve (névoa) para profundidade. Estados `luz_culto` (entrada/louvor/silencio/festa) precisam ser BEM diferentes entre si.
2. **Fotos de verdade nas superfícies.** As texturas já estão em `motor3d/cenarios/igreja_real/*.png`. Use as fotos nas paredes laterais (com as janelas), parede do palco (ripas + cruz), parede da entrada (porta), teto, piso, carpete, palco e madeira dos bancos. Gere **normal map e roughness map a partir da luminância da foto** (no canvas, filtro Sobel) para ter relevo no reboco, na madeira e no carpete. Os recortes (bateria, teclado, caixa de som, púlpito, planta) já estão com fundo verde nos .png: use-os.
3. **Câmeras.**
   - `ig_baixo_lucas`/`ig_baixo_diego`: enquadrar a pessoa de pé no palco (alvo y ≈ 0,6 + 1,1; pessoa entre x ±0,6), de baixo, com o telão atrás.
   - `ig_close_porta`: não pode estourar em branco; o lado de fora fica claro, mas com detalhe (rua, céu).
   - Os personagens agora ficam em **LUCAS (−0,6, 0,6, −9,2)** e **DIEGO (+0,6, 0,6, −9,2)**; os microfones também vão para x ±0,6.
   - Crie mais 4 câmeras: `ig_dois_palco` (plano médio dos dois no palco, um pouco de baixo), `ig_lucas_close` e `ig_diego_close` (rosto a ~1,3 m) e `ig_mae_close` (rosto da mãe sentada na 1ª fileira, olhando para o palco: a câmera fica entre o palco e ela).
4. **Plateia.** Exporte `export const ASSENTOS = [{x, z, fileira, lado}]` com o centro de cada lugar sentado (uns 6 por banco), para o Claude pôr os figurantes. Marque também `LUGAR_MAE`, `LUGAR_BIA`, `LUGAR_CAIO`, `LUGAR_GUI` (fundo, fileiras de trás).
5. Atualize `LEIA.md`. Não precisa tirar fotos (o sandbox bloqueia o Chrome; o Claude roda `node motor3d/mundo/fotos.js`). Garanta que `fotos.js` também fotografa as câmeras novas.

Resposta final: até 8 linhas, a primeira OK ou ERRO.
