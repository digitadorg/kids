# Pedido ao Codex — CASA HIPER-REALISTA (Domingo · Parte 4)

Mesmo contrato e mesmas regras da igreja (leia `motor3d/mundo/PEDIDO-IGREJA.md`, `AJUSTES-1.md` e o seu `igreja_real.js`, que já está aprovado e ligado no motor). Trabalhe SÓ em arquivos NOVOS dentro de `motor3d/mundo/` (não mexa em `igreja_real.js`, `anima.js` só pode ganhar funções novas). Responda em português.

## Entregar
- `motor3d/mundo/casa_real.js`: `export async function montaCasaReal(THREE, g, util)`, `export function animaCasaReal(d, t, ctx)`, `export const CAMS_CASA = {...}` (prefixo `cs_`), `export const LUGARES_CASA = {...}` (pontos onde ficam as pessoas).
- `fotos.js` passa a aceitar `--set casa` e fotografa as câmeras `cs_` (folha em `_fotos/casa-folha.jpg`). O sandbox não abre o Chrome: deixe pronto, o Claude roda.
- Atualizar `LEIA.md` com a seção da casa.

## A casa (uma casa só, cômodos ligados; 1 unidade = 1 m; personagens chibi de 1,55–1,7 m)
Sobrado simples de família brasileira de classe média:
1. **Quarto do Lucas** (≈3,6 × 3,2 m, pé-direito 2,6): cama de solteiro encostada na parede, escrivaninha com luminária, violão, prateleira com tênis e troféu, pôsteres sem texto, cordão de luzinhas quentes, janela com luar e luzes da cidade, porta para o corredor. Lucas DEITADO na cama (vista de cima), Lucas sentado na beira da cama.
2. **Corredor** (≈1,2 × 6 m): porta do quarto do Lucas no fim (com FRESTA de luz embaixo e a sombra dos pés dele andando atrás da porta — teatro de sombra; exponha `d.sombraPes` que obedece `ctx.cena.pes: "anda" | "para" | false`), porta do quarto da mãe, piso de madeira, quadro de família, luz do quarto vazando. A mãe SENTADA NO CHÃO encostada na parede ao lado da porta.
3. **Quarto da mãe** (cama de casal, abajur, celular na mesinha): a mãe DEITADA acordada no escuro.
4. **Cozinha** no térreo (≈4 × 4 m) com o pé da ESCADA aparecendo (Lucas desce): mesa de madeira com 2 cadeiras, café passado na garrafa, xícara com VAPOR animado, pão no prato, fruteira, geladeira, pia, janela com a luz dourada da manhã (feixe com poeira), relógio de parede (ponteiros pelo código, hora vinda de `ctx.cena.hud.hora`).

Estados por campo do roteiro: `hora: "noite" | "madrugada" | "manha" | "noite_fim"` (luz muda o cômodo inteiro), `porta_lucas: "fechada" | "aberta"`, `fresta: true` (luz debaixo da porta do quarto), `cafe: true` (vapor), `vibra: true` (celular vibrando na mesinha ou na cama).
Textura fotográfica: o Claude está gerando agora em `motor3d/cenarios/casa_real/` (podem chegar em até 15 min): `parede-quarto.png`, `parede-corredor.png`, `parede-cozinha.png` (16:9 frontais), `piso-madeira.png`, `piso-cozinha.png`, `azulejo.png`, `teto.png` (1:1 repetíveis) e recortes com fundo verde `geladeira.png`, `pia.png`, `escrivaninha.png`, `violao.png`, `quadro-familia.png`, `fruteira.png`. Use com fallback procedural.

## Câmeras `cs_` (todas MEXENDO, ≥ 8% de aproximação ou andar de lado) — todos os tipos, em cada cômodo
de cima (Lucas deitado na cama, mesa do café), de baixo, de lado/perfil, panorâmica (corredor inteiro, cozinha inteira), **1ª pessoa** (olhos do Lucas: teto do quarto deitado; a mãe na cozinha), **2ª pessoa** (olhos da MÃE: a porta do quarto com a fresta; o Lucas descendo a escada; o Lucas na mesa), **3ª pessoa** (por cima do ombro da mãe sentada no corredor olhando a porta; atrás do Lucas na escada), closes/inserts (xícara fumegando, pão intocado, fresta com sombra dos pés, celular vibrando, relógio).

Luz de cinema: ~45–55% de sombra; noite = luar frio + luz prática quente; manhã = sol dourado baixo; madrugada = quase escuro, só fresta e luar.

Resposta final: até 8 linhas, a primeira OK ou ERRO.
