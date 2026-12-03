# Pedido ao Codex — IGREJA HIPER-REALISTA (Domingo · Parte 4, episódio final)

Você é o DONO deste módulo. Trabalhe SÓ dentro de `acervo-2d/motor3d/mundo/` (não edite `motor3d/cena2.js`, `cena2.html`, `boneco.js` nem nada fora desta pasta: o Claude está mexendo neles ao mesmo tempo). Responda em português.

## O que entregar
1. `motor3d/mundo/igreja_real.js` — módulo ES (Three.js 0.170, import de "three" e "three/addons/...", igual ao `motor3d/cena2.html`) com:
   - `export async function montaIgrejaReal(THREE, g, util)` → monta tudo dentro do grupo `g` (coordenadas LOCAIS do grupo) e devolve um objeto `d` com o que se anima (luzes, objetos, telão etc.).
   - `export function animaIgrejaReal(d, t, ctx)` → chamado a cada quadro; `t` = segundos do vídeo; `ctx` = `{ cena: {...campos do roteiro}, tc: segundos dentro do plano, u: 0..1 do plano }`. Tudo DETERMINÍSTICO a partir de `t` (render quadro a quadro, sem Date.now/random sem semente).
   - `export const CAMS_IGREJA = { nome: { de:[x,y,z], para:[x,y,z], alvo:[x,y,z], fov, pan, tremor, foco }, ... }` no mesmo formato do `CAMS` do `cena2.js` (câmera vai de `de` até `para` olhando `alvo`; coordenadas locais do set).
   - `util` que você recebe: `{ M, caixa, cil, plano, malha, textura, rep, luzPonto, feixe, poeira, animaPoeira }` (iguais às do `cena2.js`; leia lá como funcionam). Pode criar as suas.
2. `motor3d/mundo/teste-igreja.html` + `motor3d/mundo/fotos.js` — página de teste que monta só a igreja (1080×1920, ACES, sombras, BokehPass + UnrealBloom como o `cena2.html`) e um script Node (puppeteer-core já instalado em `motor3d/node_modules`; veja como `motor3d/render.js` sobe o servidor e acha o Chrome) que salva 1 foto JPG por câmera em `motor3d/mundo/_fotos/<cam>.jpg` + uma folha `motor3d/mundo/_fotos/folha.jpg` com todas.
3. `motor3d/mundo/LEIA.md` curto: medidas, onde fica cada coisa (x,y,z), nomes das câmeras e o que cada campo de `d` faz.

## Escala e lugares (1 unidade = 1 metro; personagens são desenhos chibi de 1,0–1,7 m em planos que olham pra câmera)
- Nave grande: ~14 m de largura (x −7..7), ~26 m de profundidade (z de +13 na entrada até −13 no fundo do palco), pé-direito ~7 m.
- PALCO no fundo: altura 0,6 m, de z −8 até −13, largura total, com 3 degraus no centro (escada do altar em z ≈ −7,4..−8). Microfones: 2 pedestais em x −0,45 e +0,45, z −9 (altura de boca ~1,25 m acima do palco). LUCAS fica em (−0,45, 0,6, −9,2), DIEGO em (+0,45, 0,6, −9,2).
- Bateria (x +3, z −11,5), teclado (x −3, z −10,5), 2 caixas de som nas pontas, púlpito de acrílico guardado no canto, plantas.
- TELÃO acima do palco (≈ 5×2,8 m, centro y 4,2, z −12,8): exponha `d.telaoTx` (CanvasTexture 1024×576) e `d.telaoCtx` pra eu desenhar a letra do louvor; comece com um fundo de culto bonito.
- BANCOS de madeira: 2 colunas (x −4,1..−0,9 e +0,9..+4,1) × 12 fileiras, de z −5,5 até +7, corredor central de 1,8 m com carpete vinho. A MÃE senta na 1ª fileira à esquerda em (−1,6, 0, −5,3). Os jovens (Bia, Caio, Gui) no fundo, fileiras de z +5,5..+7.
- PORTA de entrada dupla em z +13 (abre pra fora, com luz do dia lá fora): `d.portaE`, `d.portaD` (grupos com pivô na dobradiça).
- Janelas altas nas laterais com sol entrando (feixes + poeira), parede com textura.
- Treliça de luz (truss) sobre o palco com 4–6 "moving heads" (refletores) com feixe volumétrico (cone aditivo) + 2 luzes de recorte quentes no palco.

## Hiper-realismo (é o mais importante)
- Texturas FOTOGRÁFICAS em `motor3d/cenarios/igreja_real/` (o Codex desenhista está gerando agora; podem chegar em até ~15 min): `parede-lateral.png`, `parede-palco.png`, `parede-entrada.png` (16:9, frontais), `chao-carpete.png`, `piso.png`, `madeira.png`, `palco-piso.png`, `teto.png` (1:1, repetíveis) e recortes com fundo verde: `bateria.png`, `teclado.png`, `caixa-som.png`, `pulpito.png`, `planta.png` (tire o verde você mesmo, ou use os .png sem verde se já existirem). Carregue com fallback: se não existir, use material PBR procedural bom (nunca quebre a página).
- PBR de verdade: `MeshStandardMaterial/MeshPhysicalMaterial` com roughness/metalness certos; ambiente de reflexo com `RoomEnvironment` + PMREM em `d.envMap` (eu aplico em `scene.environment` só quando este set estiver na tela); verniz nos bancos (clearcoat), metal escovado nos pedestais, carpete fosco, piso com leve reflexo.
- Geometria com volume (bancos com encosto, pés, espessura; degraus com espelho; rodapé; molduras; vigas), nada de caixa crua visível em close.
- Luz de cinema: luz do dia fria pelas janelas + luz quente no palco; ~40–50% da imagem em sombra; névoa leve no palco (fog ou planos de névoa); poeira nos feixes; no máximo 3 luzes com sombra (desempenho: precisa renderizar ~10 quadros/s em 1080×1920 com 4 trabalhadores).

## Animação natural (nada robótico)
- Tudo com mola/amortecimento, easing e pequenas variações (ruído suave com semente), nunca velocidade constante: refletores varrendo devagar e parando com leve balanço; porta abrindo com desaceleração e pequeno rebote; pedestal do microfone balança com mola quando alguém encosta (`d.tocaMic(i, t0)`); poeira e névoa flutuando; feixes "respirando".
- Estados por campo do roteiro (lidos em `ctx.cena`): `luz_culto: "entrada" | "louvor" | "silencio" | "festa"` (silêncio = refletores param e baixam, só uma luz fria no palco; festa = refletores coloridos varrendo mais rápido), `porta_aberta: true`, `telao: "letra" | "logo"`.
- Crie `motor3d/mundo/anima.js` com utilidades reaproveitáveis: mola amortecida analítica (função de t, determinística), easing com overshoot, ruído suave 1D/2D com semente, "segue com atraso" (follow-through).

## Câmeras — TODOS estes tipos, cada um com 2–3 variações (nomes começando com `ig_`)
- **de cima** (plongée/zenital: palco visto do alto, plateia de cima);
- **de baixo** (contra-plongée: Lucas/Diego no palco vistos da altura do degrau);
- **de lado** (perfil do palco, perfil da 1ª fileira);
- **panorâmica** (plano geral da nave inteira, grua descendo da entrada até o palco, travelling lateral);
- **1ª pessoa** = olhos do LUCAS no palco olhando a plateia (y ≈ 0,6+1,3), e olhando pra porta de entrada lá no fundo;
- **2ª pessoa** = olhos da MÃE na 1ª fileira olhando o palco (é o "você" da narração);
- **3ª pessoa** = por cima do ombro / atrás do Lucas no palco mostrando a plateia; atrás da mãe mostrando o palco;
- closes: microfones (insert), bateria, porta, telão; corredor central com câmera correndo do fundo até o palco.
Toda câmera precisa MEXER (de ≠ para, ≥ 8% de aproximação/afastamento ou andar de lado) — é regra do nosso checklist.

## Como conferir antes de responder
Rode o `fotos.js`, olhe a folha e corrija: nada atravessando parede, nada preto sem querer, palco legível, plateia com profundidade, sem estouro branco. Resposta final em até 10 linhas: primeira linha OK ou ERRO, depois os arquivos e o tempo médio por quadro.
