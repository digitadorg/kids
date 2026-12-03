# Ajustes da casa — rodada 2 (QA do Claude em `_fotos/casa-folha.jpg`)

Ficou bom: quarto do Lucas, quarto da mãe, cozinha com escada, relógio, celular. Corrija SÓ em `casa_real.js` (e `fotos.js` se precisar). Não mude a assinatura de `montaCasaReal` / `animaCasaReal` / `CAMS_CASA` / `LUGARES_CASA` (o Claude está ligando no motor agora).

1. **Estouros de branco:** `cs_close_xicara`, `cs_close_pao`, `cs_close_fresta` e `cs_cozinha_cima` saem quase brancos (luz prática perto demais da câmera/objeto ou emissivo alto). Nos closes, a luz forte fica fora do quadro e longe; a fresta deve ser uma linha de luz quente no chão escuro, não uma parede de luz.
2. **Corredor:** `cs_corredor_baixo`, `cs_corredor_perfil`, `cs_corredor_cima`, `cs_ombro_mae_porta`, `cs_pov_lucas_mae` estão colados na porta (a porta enche a tela). Afaste, mostre o corredor com profundidade, a porta no fundo com a fresta e a mãe sentada no chão encostada na parede (LUGARES_CASA).
3. **`cs_pov_lucas_teto`** (Lucas deitado olhando o teto): hoje é só branco. Mostre o teto com a sombra das luzinhas, um pôster ou a ponta da janela com luar, e algo se mexendo (sombra da cortina com vento).
4. **Fotos com cada hora:** `fotos.js --set casa` deve fotografar cada câmera com o estado certo do cômodo (quarto e corredor em `hora: "madrugada"` ou `"noite"`, cozinha em `"manha"`), para a folha mostrar a luz de verdade.
5. Sombra de cinema: 45–55% da imagem escura; cozinha de manhã com feixe dourado e o resto em meia-luz.

Resposta final: até 6 linhas, a primeira OK ou ERRO.
