# Igreja hiper-realista

Coordenadas locais em metros. Nave 14 × 26 × 7. Palco de z −13 a −8, piso y 0,60. Escada central em z ≈ −7,4 a −8. Lucas (−0,60; 0,60; −9,2) e Diego (+0,60; 0,60; −9,2). Microfones nos mesmos x, z −9, cápsulas y ≈ 1,85.

Bateria (+3; 0,60; −11,5), teclado (−3; 0,60; −10,5), caixas (±5,73; 0,60; −8,48), púlpito (−5,30; 0,60; −11,67). Telão (0; 4,20; −12,779), 5 × 2,8125. Entrada em z +13, dobradiças em x ±1,245, rua visível pela abertura. Janelas em x ±7, centro y 4,30 e z −8,4 / 0 / +8,4. Treliça em torno de y 6,2, z −9,74.

Os bancos têm centros em x ±2,5 e 12 fileiras, da frente para o fundo. `ASSENTOS` exporta 144 posições `{x, z, fileira, lado}`, seis por banco. `lado` vale `"esquerda"` ou `"direita"` para quem olha o palco. Para o figurante sentado use y = 0 com o desenho ancorado no chão (o assento físico fica em y ≈ 0,50). `LUGAR_MAE` fica em x −1,6, z −5,3. `LUGAR_BIA` fica na fileira 11 e `LUGAR_CAIO` e `LUGAR_GUI` na 12.

## Integração

- `montaIgrejaReal(THREE, g, { ...util, renderer })` retorna `d`. O renderer do motor gera `d.envTarget` e `d.envMap` via PMREM. Se o renderer for passado depois, use `d.preparaAmbiente(renderer)`. Aplique o mapa em `scene.environment` enquanto o set estiver ativo e libere o alvo com `d.envTarget?.dispose()` ao desmontar.
- `d.portaE/D` são os pivôs. `d.mics` guarda os pedestais (0 = Lucas, 1 = Diego). Registre os toques com `d.tocaMic(i,t0)` em segundos absolutos. `d.toques` guarda os eventos sem duplicação e serve para limpar a lista entre episódios.
- `d.telaoCtx` e `d.telaoTx` são o canvas 1024 × 576 e sua textura. Ao entrar em `telao: "letra"`, o módulo repinta o fundo uma vez. Desenhe a letra depois de `animaIgrejaReal` e marque `needsUpdate`. `telaMat` controla o brilho e `modoTela` guarda o modo.
- `ambiente` preenche as sombras, `sol` entra pelas janelas e `feixesDia` e `poeira` mostram a luz no ar. `diaPorta` e `feixePorta` acompanham a abertura em `ctx.tc`. `recortes` e `luzFria` iluminam o palco, `luzTela` espalha o azul do telão, e `heads` guarda os refletores móveis. `fog` aplica a névoa exponencial aos materiais do set. `nevoa`, `bases` e `apontaFeixe` dão suporte à animação.
- `luz_culto` alterna entre sol dominante na entrada, recortes quentes e telão no louvor, um spot frio no silêncio e feixes móveis coloridos na festa. As superfícies usam fotos com mapas de normal e rugosidade extraídos por Sobel, com substituição procedural quando falta um arquivo.

## Câmeras

| Tipo | Nomes (todos com prefixo `ig_`) |
|---|---|
| Cima | alto_palco, zenital_bancos |
| Baixo | baixo_lucas, baixo_diego |
| Plano médio | dois_palco |
| Rostos | lucas_close, diego_close, mae_close |
| Perfil | perfil_palco, perfil_primeira |
| Panorâmica | geral_nave, grua, travelling |
| Olhos do Lucas | pov_lucas_plateia, pov_lucas_porta |
| Olhos da mãe | pov_mae_lucas, pov_mae_diego |
| Por trás | ombro_lucas, tras_mae |
| Detalhes e corrida | close_mic, close_bateria, close_porta, close_telao, corredor |

`node motor3d/mundo/fotos.js` abre o Chrome, salva a folha e as 24 fotos 1080 × 1920 em `_fotos` e mede a média de render com captura. A página de teste mostra o cenário vazio; os atores entram pelo motor principal. `--software` seleciona SwiftShader. `--test` verifica a lógica do capturador sem Chrome. `CHROME_PATH` permite indicar outro executável.

# Casa hiper-realista

As coordenadas locais são em metros, na ordem `[x,y,z]`. No andar de cima, o quarto do Lucas ocupa x −3,6 a 0 e z −1,4 a 1,8. Sua porta fica em x 0 e z 0,9. O corredor vai de x 0 a 1,2 e z −2 a 4, com a porta da mãe em x 1,2 e z 2,35. O quarto da mãe vai até x 5. A escada liga z 4 a 8 em 16 degraus de 17 cm. A cozinha tem 4 × 4 m, piso em y −2,72 e mesa centrada em x 0,55 e z 10,13.

- `LUGARES_CASA` exporta âncoras para a cama e a beira da cama do Lucas, o corredor e a cama da mãe, o topo e o pé da escada e os dois lados da mesa. As âncoras nas camas usam a altura do colchão. Some o deslocamento do set apenas ao converter para coordenadas do mundo.
- Importe `montaCasaReal(THREE,g,{renderer})`, mescle `CAMS_CASA` com as câmeras do motor e chame `animaCasaReal(d,t,{cena,tc,u})` por quadro. Use `d.envMap` enquanto a casa estiver ativa, com intensidade de ambiente de referência 0,23. Se passar o renderer depois, chame `d.preparaAmbiente(renderer)`. Libere `d.envTarget` ao desmontar. As fotos são lidas de `motor3d/cenarios/casa_real/` e o módulo tem materiais e objetos procedurais para as ausentes.
- `hora` aceita `noite`, `madrugada`, `manha` e `noite_fim`. `porta_lucas` move o pivô `d.portaLucas`. Com a porta fechada, `fresta: true` acende `d.sombraPes`; `pes: "anda"` faz as sombras avançarem, `"para"` fixa os pés e `false` deixa a luz livre.
- `cafe: true` mostra `d.vapor` sobre a xícara. `vibra: true` liga a tela e move `d.celular` na mesinha. `hud.hora` no formato `HH:MM` controla `d.horas` e `d.minutos`. De manhã, `d.sol`, `d.feixe` e `d.poeiraSol` mostram a luz dourada da janela.

| Cômodo | Câmeras (prefixo `cs_`) |
|---|---|
| Lucas | lucas_cima, lucas_baixo, lucas_perfil, lucas_geral, pov_lucas_teto, pov_mae_quarto, ombro_lucas_quarto, close_luminaria |
| Corredor | corredor_cima, corredor_baixo, corredor_perfil, corredor_geral, pov_lucas_corredor, pov_mae_fresta, ombro_mae_porta, close_fresta |
| Mãe | mae_cima, mae_baixo, mae_perfil, mae_geral, pov_lucas_mae, pov_mae_celular, ombro_mae_quarto, close_celular |
| Cozinha e escada | cozinha_cima, cozinha_baixo, cozinha_perfil, cozinha_geral, pov_lucas_mae_cozinha, pov_mae_escada, pov_mae_mesa, atras_lucas_escada, ombro_mae_mesa, close_xicara, close_pao, close_relogio |

`node motor3d/mundo/fotos.js --set casa` salva as imagens `cs_*.jpg` e `_fotos/casa-folha.jpg`. Acrescente `--test` para verificar rotas, câmeras e estados com Three.js sem abrir o Chrome.
