# Fábrica de Séries — MODELO VALIDADO (aprovado pelo autor em 02/12/2026)

> **Fábrica de Criativos** = anúncio pago (oferta).  **Fábrica de Séries** = conteúdo ORGÂNICO em série que vende (Reels/Shorts/TikTok).
> Para outro nicho, muda o elenco, o cenário e a história. O motor, os letreiros, o som, a régua e as regras ficam iguais.

## 1. Os vídeos que definem o padrão (assistir antes de fazer outro)
| vídeo | pasta | por que é referência |
|---|---|---|
| Domingo · Parte 1 (1:05) | `videos/s3-b-domingo-v3` | elenco ilustrado no 3D, teatro de sombra (pés atrás da porta), batida/passos/maçaneta |
| Domingo · Parte 2 (46 s) | `videos/s3-b-domingo-p2` | **o melhor**: quarto pintado pelo Codex, corte a cada 2,01 s, painel VOCÊ ESCOLHEU, silêncio com relógio, abraço |
| Domingo · Parte 3 (1:32) | `videos/s3-b-domingo-p3` | escolha 2, líder também riu, mãe passa o celular, coral de 2014 (plantar e pagar), 47 planos |
| A pia · Parte 1 (1:06) | `videos/s3-a-pia-v3` | 28 planos, marido entrando andando, POV, versículo narrado inteiro |
| Cearense em Belém · Parte 1 (1:16) | `videos/s4-tucupi-p1` | **padrão atual (seção 9)**: estilo P2/P3 + boca/piscar/troca de expressão + câmera vindo de longe, de cima, de baixo, 1ª/2ª/3ª pessoa |
Comparar tudo lado a lado: `videos/comparar.html` (servidor "comparar-videos" do `.claude/launch.json`).
Referências externas medidas quadro a quadro: Day 23 (`TITI-AI/referencias/day23-ig-*`) e "Your Trainer Arc" (`referencias/yt-*`).

## 2. Como um episódio é feito (ordem)
1. **História** (Claude): seguir `maquina/SERIE-ROTEIRO.md` + regras abaixo. Pesquisa de nicho: Codex com `--search` (`referencias/pesquisa-nicho/`).
2. **Arte** (Codex desenha, Claude confere):
   - elenco: `python -I motor3d/elenco/gerar_elenco.py <quem>` (base + poses editando a base = mesma pessoa; fundo verde sai sozinho)
   - mãos em 1ª pessoa: `motor3d/elenco/gerar_maos.py` (celular com tela verde = buraco da tela de verdade; punho)
   - cenário pintado + objetos: `python -I motor3d/elenco/gerar_cenario.py <set>` (paredes/chão/colcha de frente; móveis; relógio sem ponteiros)
3. **Voz** (ElevenLabs, voz Jessica `cgSgspJ2msm6clMCkdW9`): `python maquina/maquina.py videos/<slug> voz`.
   - trocar 1 frase sem regravar: `python -I motor3d/emenda_voz.py videos/<slug> <n_cena> "<texto antigo>"`
   - silêncio dramático: `"pausas"` no roteiro + `python -I motor3d/pausa_voz.py videos/<slug>`
4. **Prévia** (só os quadros que importam): `node motor3d/render.js videos/<slug> --pagina cena2.html --previa --tempos 1,4.5,9`
5. **Render**: `node motor3d/render.js videos/<slug> --pagina cena2.html --trab 4` (≈ 5 min por minuto de vídeo)
6. **Som**: `python -I motor3d/som2.py videos/<slug>` e juntar:
   `ffmpeg -i _partes/mudo.mp4 -i _som.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -af loudnorm=I=-14:TP=-1.5:LRA=11 -shortest video-9x16.mp4` (+ versão celular crf 22)
7. **QA**: `python -I ferramentas/medir_quadros.py video-9x16.mp4 _medida` e comparar com a referência; ver TODOS os planos (checklist em `motor3d/PADRAO-QUALIDADE.md`).

## 3. Regras do roteiro (o que deixou "magnético")
- Narradora em **"você"**; frases de **2 a 4 palavras**; **1 frase = 1 plano** (meta: corte a cada ~2 s). Cortes extras sem gastar voz: `"sub"`.
- Gancho com hora + perigo + prazo. HUD: dia, hora, lugar, contagem.
- **"Seu primeiro instinto: X. ERRADO."** + carimbo; lista ✓/✗ que a pessoa salva.
- **Regra nº N** por episódio (acumula no HUD nas partes seguintes).
- **Versículo SEMPRE narrado inteiro** e ≥ 4 s na tela (NVI, sem prometer milagre).
- Lembrança no meio em roxo (`luz: lembranca`), nunca abrindo o vídeo.
- **Plantar e pagar** (ex.: "desafinado" do coral volta no grupo dos jovens).
- Silêncio na hora mais tensa (pausa + só o som do objeto).
- Fim: problema novo com prazo + **voto 1/2 com o custo de cada opção** + "comenta 2027" + PARTE N.
- Parte N+1 abre com `"escolha"` (VOCÊ ESCOLHEU). Nunca dizer "a maioria votou" sem voto real.

## 4. Câmera e imagem
- Muitos ângulos: de baixo, de cima, de costas, por cima do ombro, perfil, close, POV, insert de objeto. Personagem é desenho plano: **cada ângulo = um desenho do Codex** (costas, perfil, sentado…).
- Vídeo vertical: plano a dois → câmera fora do cômodo (parede some) ou desenho dos dois juntos (abraço) ou POV.
- Cinema: ~50% da tela em sombra, luz prática quente, luar frio, poeira, desfoque, tremor de mão, anda de lado + afasta.
- Luz forte perto de desenho estoura o close: luz do celular fraca.

## 5. Som (o "toque" que o autor pediu)
Ambiente que nunca para + 1 efeito por corte + **som de cada objeto** no tempo da ação: batida na porta, passos, maçaneta, chave, sacola, pingo, rangido, vibração, relógio. Biblioteca Adobe (`~/Fabrica-de-Criativos/acervo/sons/01-efeitos-hardcopy`, não redistribuir) + `acervo/sons/foley-*` (gerados 1x). Voz ~7 dB acima do fundo, −14 LUFS. Som que falta: `python -I ferramentas/buscar_som.py <nome> "<busca em inglês>"` baixa do **Freesound** (só CC0, uso comercial livre) direto como `acervo/sons/foley-<nome>.mp3` e o som2.py usa com `fx("a:foley-<nome>")`; outras opções ficam em `acervo/sons/_candidatos/` e o crédito em `creditos-freesound.json`. Chave em `%USERPROFILE%\.freesound-chave.txt` (nunca no GitHub).

## 6. Trocar de nicho (o que muda × o que fica)
| muda | onde |
|---|---|
| personagens (descrição e poses) | `motor3d/elenco/gerar_elenco.py` → `ELENCO` |
| cenário pintado e objetos | `motor3d/elenco/gerar_cenario.py` → `SETS` |
| cômodo 3D (paredes, móveis, luzes, câmeras) | `motor3d/cena2.js` (novo bloco `novoSet` + câmeras) — Claude escreve |
| história, versículo/lição, CTA, produto | `videos/<slug>/roteiro.json` + `motor3d/capa-livro.jpg` |
| **fica igual** | motor, letreiros (HUD, ERRADO, regra, lista, voto, PARTE N), som, régua, QA |

## 7. Custos medidos (02/12/2026, plano Pro)
- Episódio reaproveitando cenário e elenco: ~8% da janela de 5 h e ~1–2% da semana. Com cenário novo + peças novas: ~25% / ~3%.
- Conversa muito longa encarece: **1 conversa nova por episódio ou lote**.
- Voz: ~500–800 caracteres por episódio (precisa do plano pago para uso comercial).
- Codex (assinatura ChatGPT): ~16–20 imagens por personagem novo, ~10 por cenário novo; reaproveitar sempre.

## 8. Campos do roteiro (motor cena2)
`set` (casa/corredor/igreja/quarto) · `cam` (ver CAMS no cena2.js) · `atores: [{q, spr, x, z, anda:{de,para}, fala}]` · `tela` (celular na mão) · `acao` (porta_abre, chave, vibra, quase_bate + `bate`, macaneta, musica_para) · `pes` · `sub` · `pausas` · `escolha` · `regras_anteriores` · `parte` · `capa` · `hud` · `timer` · `lista`/`lista_add` · `carimbo` · `regra` · `versiculo` · `enquete`/`enquete_fica` · `fim` · `produto` · `luz` · `porta_aberta` · `silencio` · `chave` (palavra colorida).
Novos no Cearense em Belém: ator `muda` (troca de expressão) · `mao` (mão em 1ª pessoa) · `chave_cor: "ver"` · `hud.alerta` (linha vermelha fixa no HUD) · cozinha: `geladeira: "aberta"`, `panela`, `cuia`, `fogo` (+`fogo_aos`), `ferve` (true/"forte"), `relogio: "16:20"` · farinha: `balde`, `poca` · `sons`: chuva_pinga, passos_chinelo, porta_bate, geladeira_abre, geladeira_zumbe, tampa_abre/fecha, fungada, rodo, fogo_lenha, pingos_balde, bode, torneira, derrama_chao, fervura, relogio, fosforo, fosforo_apaga, gas_acende, sacola, risada_homem, cuia.
Novos na Parte 3: `relogio_min` (minuto do relógio do quarto) · `lista_fica` (lista ✓/✗ continua depois da regra) · `ducking` (dB que o fundo desce quando a narradora fala; 9 na P3) · `pan_min` (câmera sempre anda de lado; 0.12) · `celular_anda` (celular na mão aproxima e desliza) · `brilho` no ator (tira estouro do bloom) · `pausas[].vez` (palavra repetida na fala).
Duração: ~11 letras/s de voz. Para 1:30–2:00, escrever ~1.050–1.300 letras (a P3 tem 1.070 letras = 1:32).
Lições acumuladas: `maquina/LICOES.md`. Técnica medida: `maquina/TECNICA-DAY23.md`.


## 9. PADRÃO ATUAL (autor, 03/12/2026): estilo P2/P3 + rosto que mexe + ângulos da P4
Depois da Domingo P4 o autor decidiu: **voltar ao estilo da P2/P3** (cenário pintado pelo Codex, personagem = desenho do Codex) e só somar
(1) **expressão no rosto** e (2) **variedade de ângulos/câmera**. Mundo hiper-realista e boneco articulado de corpo inteiro (seção 10) ficam de fora.
Primeiro episódio nesse padrão: **Cearense em Belém · Parte 1** (`videos/s4-tucupi-p1`, nicho curiosidade regional, sem versículo e sem produto).
- **Elenco inteiro num lote só:** `python -I motor3d/elenco/gerar_lote.py <quem1> <quem2> ...` (3 rodadas do Codex: bases → poses + mãos em 1ª pessoa → ROSTOS).
  Personagem novo = entrada em `ELENCO` (`gerar_elenco.py`) com `"rostos": {"<pose>": ["a","o","e","pisca"]}` e, se a pose tem coisa verde (folha, jambu), `{"fundo": "magenta", "prompt": ...}`. Mãos em `MAOS`.
- **Rosto no motor (sozinho, sem campo novo):** `<pose>-pisca` = pisca a cada ~3,6 s; `<pose>-a/-o/-e` + `"fala": true` = a boca segue a vogal de cada palavra da narradora (fecha entre palavras); `"muda": [{"aos": 0.75, "spr": "cheira-franze"}]` (ou `"palavra": "x"`) = troca de expressão SEM corte, com um "assentar".
- **Cenários de vários lugares juntos:** `python -I motor3d/elenco/gerar_cenario.py <set1> <set2> ... --paralelo 3` (cada set tem `"luz"` própria; objeto com verde usa `"fundo": "magenta"`).
- **Ângulos:** de longe vindo e aparecendo (set exterior com fundo pintado + árvores recortadas em camadas; câmera com `alvoDe`, `ordem: true`, `sem_afasta: true`, `curva: "sai"`), de cima (`objCima`: panela/cuia/balde deitados, só aparecem no plano de cima), de baixo, 1ª pessoa (`"mao": {"spr": "cearense/mao-garrafa", "mov": "bebe"|"segura"|"fosforo"}`), 2ª pessoa (de frente pro "você"), 3ª pessoa (por cima do ombro: desenho `costas` na frente).
- **Voz mais apertada sem regravar:** `python -I motor3d/aperta_voz.py videos/<slug> --max 0.28 --tempo 1.04` (encurta os respiros de ~0,5 s da ElevenLabs) e DEPOIS `pausa_voz.py`.

## 10. Nível 2 (03/12/2026): boneco articulado + mundo hiper-realista (teste em `videos/_teste-igreja`) — NÃO é o padrão
- **Boneco articulado:** `python -I motor3d/elenco/gerar_rig.py <quem>` (Codex: pose A + boca a/o/e + pisca + sorri + tenso + costas) → `python -I motor3d/elenco/rig_prep.py <quem> --ver` (juntas + partes; conferir `rig/_juntas.jpg`). No roteiro: `{"q":"lucas16","rig":true,"acao":"canta","canta":true,"expr":"sorri","fala":true,"y":0.6}`. Ações em `motor3d/boneco.js` (ACOES). Já prontos: lucas16, diego.
- **Igreja hiper-realista:** set `igreja_real` (módulo do Codex em `motor3d/mundo/`), câmeras `ig_*` (cima, baixo, lado, panorâmica/grua, 1ª pessoa = olhos do Lucas, 2ª = olhos da mãe, 3ª = por cima do ombro, closes), `luz_culto` (entrada/louvor/silencio/festa), `telao: "letra"` + `"letra": [...]`, `"plateia": {"ocupacao": 0.72}`, `plateia_ri`. Fotos das câmeras: `node motor3d/mundo/fotos.js`.
- **Cortes naturais:** `"transicao": "chicote"` | `"escuro"`; `"jcut": true` no som.
- **Novo cenário hiper-realista:** pedir ao Codex um módulo igual (`motor3d/mundo/<set>_real.js`) com o mesmo contrato (montaX/animaX/CAMS_X) — ver `motor3d/mundo/PEDIDO-IGREJA.md` como modelo.

## 11. ESTILO VETOR 2.5D + PAINEL (autor aprovou 03/12/2026 — "O Laço · Parte 1") — 2º padrão oficial
Quando o autor pedir "aquele estilo vetorial", "estilo do O Laço", "estilo do painel" ou um vídeo de história/curiosidade/guerra "nesse estilo", é este.
Referência de estilo (só o estilo, nunca os personagens): `TITI-AI/referencias/yt-uHDDqMn3_wA` e `yt-ZtN7Vpp41gI` (`ANALISE-ESTILO.md`).
Episódio-modelo: `videos/s8-lobo-guara-p1` (60 s, 27 planos; régua: corte 2,24 s · câmera 81% · sons 9,3/10 s · −14 LUFS).
- **Traço (Codex):** desenho VETORIAL de animação explicativa — cabeça ENORME e redonda (~38% da altura), corpo pequeno, olho de bolinha preta com 1 brilho
  (no medo: olho branco grande com pupila pequena), sobrancelha grossa, bochecha rosada, contorno PRETO grosso e igual, cor chapada com UMA sombra suave, sem textura.
  No `ELENCO`: `"estilo": "vetor"` (usa `ESTILO_VETOR`); nas `MAOS`: `"estilo": "vetor"`; no cenário: `"estilo": "vetor"` (usa `PINTURA_VETOR`/`OBJ_VETOR`).
- **Cenário em CAMADAS (parallax):** céu (plano pintado) → faixa do horizonte → árvores/prédios → mato/objetos → chão → coisa NA FRENTE da câmera balançando.
  Sprite chapado = emissão 0,78 no set (`emissiveIntensity`). Névoa sempre ligada (só muda a densidade).
- **Painel de tela:** `"hud_estilo": "painel"` no roteiro + em cada cena que muda: `"hud": {"dia", "hora", "lugar", "sol", "painel": {"titulo", "icones", "valor" (número = % com barra), "sub"}}`.
  `"crono": {"de": 25, "aos": 0, "taxa": 1}` = cronômetro digital vermelho + selo "PARTE N" (taxa ≠ 1 = tempo da HISTÓRIA, não do vídeo). `"falante": "NOME"` = etiqueta de quem fala acima da legenda.
- **Cor final:** no mudo, `eq=saturation=0.78:gamma=0.9:contrast=1.05` (mais escuro e menos saturado, como a referência).
- **Formatos que cabem nele:** série com voto 1/2 (O Laço) e DOCUMENTÁRIO curto (caso real contado do início ao fim + pergunta pro público no fim, sem voto).
  Em caso real: painel vira "placar" do fato (ex.: EMUS 20.000 · BALAS 10.000), `cartao {n, t, sub}` para data/lugar, fonte conferida citada no roteiro.
- Tudo o que vale para o padrão da seção 9 (rosto que mexe, ângulos, 1ª/2ª/3ª pessoa, som de cada objeto, régua de qualidade) vale aqui também.
- **Campos novos (Guerra dos Emus, 03/12):** sub-plano pela palavra da voz `{"palavra": "fogo", ...}` ou logo depois da fala `{"apos_fala": 0.1}` ·
  `"crono_cena": {"de": 5, "badge": "EMBOSCADA", "ate_palavra": "fogo"}` (contagem que zera na palavra, com tique) ·
  `"conta": {"p": "a"|"b", "de": 0, "ate": 10000, "palavra": "dez", "seg": 1}` (número do painel contando) ·
  `hud.painel_b {titulo, valor, lin, sub}` (painel da direita livre: BALAS, PLACAR…) e `hud.painel.barra` ·
  `"carimbo": "PERDEU"` (texto livre; num sub-plano cai na palavra) · `"binoculo": true` (1ª pessoa de binóculo) · `"bando": true` (bando ao longe correndo) · `"tremor": 3` (tiro).
  Ator: `"n": 1` (cópia do mesmo desenho = bando), `"espelho": true` (corre pro outro lado), `"esc"`, `"anda": {"de", "para", "linear": true, "hz": 7}`; `LARGURA` no motor mede pela largura (caminhão).
  Lugares em camadas prontos: `trigal`, `acude`, `estrada`, `parlamento` (função `setCamadas` no cena2.js — lugar novo = 10 linhas). Câmeras `gm_*` (assunto sempre em 0,0).
  Sons por palavra-chave em `"sons"` (cena ou sub-plano): tambor, fanfarra, wahwah, tanque, risadas, fiu, emu, metralhadora, trava, tropel, motor, agua, engatilha.
  Roteiro novo SEMPRE com `"sub_ate_corte": true` (câmera anda até o próximo corte) e `"clique_legenda": true` (tic em cada legenda); `"pan_min": 0.3`. Junção com `eq=saturation=0.88:gamma=0.9:contrast=1.05` quando é dia. Modelo: `videos/s9-guerra-emus`.
