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
