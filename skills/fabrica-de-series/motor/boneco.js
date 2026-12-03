// =====================================================================================
//  BONECO ARTICULADO — desenho do Codex em pose A, cortado em partes (rig_prep.py) e deformado por esqueleto 2D
//  (pele estica nas juntas: sem emenda). Boca sincronizada com as palavras, piscar, expressão, IK de mão,
//  respiração/peso/cabeça viva e transição com mola entre ações. Tudo função de t (render quadro a quadro).
// =====================================================================================
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const rad = (g) => (g * Math.PI) / 180;
function ruido(t, s = 0) { const i = Math.floor(t), f = t - i, h = (n) => { const x = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); }; const k = f * f * (3 - 2 * f); return lerp(h(i), h(i + 1), k) * 2 - 1; }
// mola amortecida analítica: resposta a um degrau que começou há dt segundos (0→1 com leve passada)
const mola = (dt, freq = 2.2, amort = 0.55) => { if (dt <= 0) return 0; const w = 2 * Math.PI * freq, z = amort, wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * dt) * (Math.cos(wd * dt) + (z * w / wd) * Math.sin(wd * dt)); };

// ---- matrizes 2D afins [a,b,c,d,e,f]: (x,y) -> (a x + c y + e, b x + d y + f)
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const giraEm = (p, ang, sx = 1, sy = 1, tx = 0, ty = 0) => { const c = Math.cos(ang), s = Math.sin(ang); // T(p+t) R S T(-p)
  const a = c * sx, b = s * sx, cc = -s * sy, d = c * sy; return [a, b, cc, d, p[0] + tx - (a * p[0] + cc * p[1]), p[1] + ty - (b * p[0] + d * p[1])]; };
const aplica = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

// ---- ações: ângulos em graus (+ = levanta/dobra pra dentro nos dois lados) ou alvo de mão (IK) relativo ao corpo
const ACOES = {
  parado: { ombroE: 5, ombroD: 5, cotE: 6, cotD: 6 },
  fala: { ombroE: 5, ombroD: 12, cotE: 6, cotD: 30, gesto: 1 },
  microfone: { ombroE: 6, cotE: 10, maoD: "boca", formaD: "fechada" },           // microfone na mão direita, junto da boca
  microfone_E: { ombroD: 6, cotD: 10, maoE: "boca", formaE: "fechada" },
  canta: { ombroE: 6, cotE: 10, maoD: "boca", balanca: 1, formaD: "fechada" },
  canta_alto: { ombroE: 78, ombroD: 78, cotE: -6, cotD: -6, cabeca: -9, balanca: 1.4, formaE: "aberta", formaD: "aberta" },  // braços abertos (o menino de 2014)
  canta_mic_aberto: { ombroE: 70, cotE: -4, maoD: "boca", cabeca: -6, balanca: 1.3, formaE: "aberta", formaD: "fechada" },
  tenso: { ombroE: -2, ombroD: -2, cotE: 28, cotD: 28, encolhe: 1, treme: 1, cabeca: 5 },
  trava_mic: { ombroE: 0, cotE: 24, maoD: "queixo", encolhe: 1, treme: 1, cabeca: 4, formaD: "fechada", formaE: "fechada" },
  ri: { ombroE: 8, ombroD: 8, cotE: 20, cotD: 20, ri: 1, cabeca: -7 },
  maos_peito: { maoE: "peito", maoD: "peito" },
  estende_mao: { ombroE: 5, cotE: 6, ombroD: 48, cotD: 8, formaD: "aberta" },
  abraco: { ombroE: 62, ombroD: 62, cotE: 95, cotD: 95 },
  aceno: { ombroE: 5, cotE: 6, ombroD: 120, cotD: 40, aceno: 1, formaD: "aberta" },
  anda: { ombroE: 5, ombroD: 5, cotE: 12, cotD: 12, anda: 1 },
  sim: { ombroE: 5, ombroD: 5, cotE: 8, cotD: 8, sim: 1, cabeca: 3 },                         // faz que sim com a cabeça
  canta_livre: { ombroE: 14, ombroD: 14, cotE: 34, cotD: 34, balanca: 1.1, cabeca: -5 },       // canta sem microfone (plateia)
};

export async function criaBoneco(THREE, quem, altura, pai) {
  const base = `/motor3d/elenco/${quem}/rig/`;
  const rig = await (await fetch(base + "rig.json")).json();
  const J = rig.juntas, H = rig.y1 - rig.y0, s = altura / H;
  const ld = new THREE.TextureLoader();
  const tex = async (n) => { const t = await ld.loadAsync(base + n); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const grupo = new THREE.Group(); pai.add(grupo); grupo.visible = false;
  const toM = (x, y) => [(x - rig.cx) * s, (rig.y1 - y) * s];
  // ossos: 0 quadril, 1 tronco, 2 cabeça, 3 braçoE sup, 4 braçoE inf, 5 braçoD sup, 6 braçoD inf, 7 coxaE, 8 canelaE, 9 coxaD, 10 canelaD
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const proj = (p, a, b) => ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (len(a, b) ** 2);
  const pesos = {
    cabeca: () => [[2, 1]],
    tronco: () => [[1, 1]],
    bracoE: (p) => braco(p, "E", 3, 4, 11), bracoD: (p) => braco(p, "D", 5, 6, 12),
    pernaE: (p) => perna(p, "E", 7, 8), pernaD: (p) => perna(p, "D", 9, 10),
  };
  function braco(p, l, up, lo, mao) {
    const S = J["shoulder" + l], T = J["tip" + l], sE = len(S, J["elbow" + l]) / len(S, T), sW = len(S, J["wrist" + l]) / len(S, T), k = proj(p, S, T);
    const wl = smooth(sE - 0.07, sE + 0.07, k), sp = 1 - smooth(-0.04, 0.1, k), wm = smooth(sW - 0.06, sW + 0.03, k);  // mão = osso próprio no punho
    return [[mao, wl * wm], [lo, wl * (1 - wm)], [up, (1 - wl) * (1 - sp)], [1, (1 - wl) * sp]];
  }
  function perna(p, l, th, sh) {
    const Hp = J["hip" + l], A = [J["ankle" + l][0], rig.y1], k = proj(p, Hp, A);
    const wl = smooth(0.44, 0.56, k), rt = 1 - smooth(-0.02, 0.09, k);
    return [[sh, wl], [th, (1 - wl) * (1 - rt)], [0, (1 - wl) * rt]];
  }
  const ORDEM = { pernaE: 0, pernaD: 0, tronco: 1, bracoE: 2, bracoD: 2, cabeca: 3 };
  const partes = {};
  for (const [nome, info] of Object.entries(rig.partes)) {
    const [x0, y0, x1, y1] = info.bbox, bw = x1 - x0, bh = y1 - y0;
    const nx = Math.max(2, Math.ceil(bw / 22)), ny = Math.max(2, Math.ceil(bh / 22));
    const rest = [], pos = [], uv = [], idx = [], ws = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const px = x0 + (bw * i) / nx, py = y0 + (bh * j) / ny; rest.push([px, py]);
      const [mx, my] = toM(px, py); pos.push(mx, my, ORDEM[nome] * 0.004); uv.push(i / nx, 1 - j / ny);
      ws.push(pesos[nome]([px, py]).filter((w) => w[1] > 0.001));
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(new Array(rest.length).fill([0, 0, 1]).flat(), 3)); // sem normal a luz vira NaN e o bloom apaga a tela
    const variacoes = {};
    if (nome === "cabeca") for (const v of info.variacoes) variacoes[v] = await tex(`cabeca-${v}.png`);
    const t0 = nome === "cabeca" ? variacoes.base : await tex(`${nome}.png`);
    if (nome.startsWith("braco")) { variacoes.aberta = t0; for (const v of info.maos || []) variacoes[v === "maos-relaxadas" ? "relaxada" : "fechada"] = await tex(`${nome}-${v}.png`); }
    const mat = new THREE.MeshStandardMaterial({ map: t0, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, roughness: 1, emissive: 0xffffff, emissiveMap: t0, emissiveIntensity: 0.32, depthWrite: true });
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.renderOrder = ORDEM[nome];
    m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t0, alphaTest: 0.5 });
    m.frustumCulled = false; grupo.add(m);
    partes[nome] = { m, geo, rest, ws, variacoes, z: ORDEM[nome] * 0.004 };
  }
  // desenho de costas (câmera atrás do personagem): plano inteiro, mesmo enquadramento da pose A
  let costas = null;
  try { const tc = await ld.loadAsync(`/motor3d/elenco/${quem}/rig-costas.png`); tc.colorSpace = THREE.SRGBColorSpace; tc.anisotropy = 8;
    const iw = tc.image.width, ih = tc.image.height, g2 = new THREE.PlaneGeometry(iw * s, ih * s); const [ccx, ccy] = toM(iw / 2, ih / 2); g2.translate(ccx, ccy, 0.006);
    costas = new THREE.Mesh(g2, new THREE.MeshStandardMaterial({ map: tc, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, roughness: 1, emissive: 0xffffff, emissiveMap: tc, emissiveIntensity: 0.32 }));
    costas.castShadow = true; costas.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tc, alphaTest: 0.5 }); costas.visible = false; grupo.add(costas); } catch (e) {}
  // microfone de mão (aparece nas ações com microfone)
  const mic = new THREE.Group(); grupo.add(mic); mic.visible = false;
  { const preto = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.35, metalness: 0.6 });
    const grade = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 0.4, metalness: 0.9 });
    const cabo = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.011, 0.17, 14), preto); cabo.position.y = 0.085; mic.add(cabo);
    const bola = new THREE.Mesh(new THREE.SphereGeometry(0.026, 16, 12), grade); bola.position.y = 0.19; mic.add(bola); mic.traverse((o) => (o.castShadow = true)); }

  // pontos do corpo para IK (pixels, espaço de repouso)
  const cabH = J.neck[1] - rig.y0;
  const ALVO = { boca: [J.neck[0], J.neck[1] - cabH * 0.2], queixo: [J.neck[0], J.neck[1] - cabH * 0.05], peito: [J.neck[0], J.neck[1] + (J.pelvis[1] - J.neck[1]) * 0.32],
    micE: [J.neck[0] - cabH * 0.17, J.neck[1] + cabH * 0.07], micD: [J.neck[0] + cabH * 0.17, J.neck[1] + cabH * 0.07] };  // segurando o microfone do pedestal, do lado do queixo
  const angRest = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  function ik(l, alvo) { // devolve [ombro, cotovelo] em graus no padrão (+ = levanta/dobra pra dentro)
    const S = J["shoulder" + l], E = J["elbow" + l], W = J["wrist" + l], L1 = len(S, E), L2 = len(E, W);
    const lado = l === "E" ? -1 : 1, T = [alvo[0] + lado * 38, alvo[1] + 26];
    const d = clamp(len(S, T), Math.abs(L1 - L2) + 2, L1 + L2 - 2), base = Math.atan2(T[1] - S[1], T[0] - S[0]);
    const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const up = base + (l === "E" ? a : -a);                      // cotovelo pra fora
    const Ex = [S[0] + Math.cos(up) * L1, S[1] + Math.sin(up) * L1];
    const lo = Math.atan2(T[1] - Ex[1], T[0] - Ex[0]);
    const sg = l === "E" ? 1 : -1, wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
    const ombro = wrap(up - angRest(S, E)), cot = wrap(lo - angRest(E, W) - ombro);
    return [(ombro * 180) / Math.PI * sg, (cot * 180) / Math.PI * sg];
  }
  function alvoPose(nome, pedestal = false) {
    const A = { ombroE: 5, ombroD: 5, cotE: 6, cotD: 6, cabeca: 0, encolhe: 0, treme: 0, balanca: 0, ri: 0, gesto: 0, anda: 0, aceno: 0, sim: 0, formaE: "relaxada", formaD: "relaxada", ...(ACOES[nome] || ACOES.parado) };
    for (const l of ["E", "D"]) if (A["mao" + l]) { const alvo = pedestal && /boca|queixo/.test(A["mao" + l]) ? ALVO["mic" + l] : ALVO[A["mao" + l]]; const [o, c] = ik(l, alvo); A["ombro" + l] = o; A["cot" + l] = c; A["mic" + l] = A["mao" + l] === "boca" || A["mao" + l] === "queixo"; }
    return A;
  }
  const CHAVES = ["ombroE", "ombroD", "cotE", "cotD", "cabeca", "encolhe", "treme", "balanca", "ri", "gesto", "anda", "aceno", "sim"];

  // ---- boca: palavra -> sequência de formas (a/o/e/fechada), no tempo da palavra
  const forma = (ch) => /[aáâã]/i.test(ch) ? "boca-a" : /[oóôõuú]/i.test(ch) ? "boca-o" : /[eéêiíy]/i.test(ch) ? "boca-e" : /[mbpfv]/i.test(ch) ? "base" : null;
  function boca(t, falas) {
    for (const w of falas || []) {
      if (t < w.i - 0.03 || t > w.f + 0.04) continue;
      const letras = w.w.replace(/[^a-záâãéêíóôõúç]/gi, ""); if (!letras) return "base";
      const k = clamp((t - w.i) / Math.max(0.06, w.f - w.i)); const ch = letras[Math.min(letras.length - 1, Math.floor(k * letras.length))];
      let f = forma(ch); if (!f) { for (let j = Math.floor(k * letras.length); j >= 0 && !f; j--) f = forma(letras[j]); }
      return f || "boca-e";
    }
    return null;
  }
  function bocaCanta(t, seed) { // sílabas no ritmo (~3 por s), notas longas às vezes, fecha entre frases
    const b = t * 3.1 + seed, i = Math.floor(b), f = b - i;
    if (ruido(i * 0.37, seed) > 0.55 && f > 0.75) return "base";
    const r = (Math.sin(i * 12.9898 + seed * 78.233) * 43758.5) % 1; const rr = r < 0 ? r + 1 : r;
    return rr < 0.45 ? "boca-a" : rr < 0.75 ? "boca-o" : "boca-e";
  }

  function bracosEm(tt, est) {  // só os braços num tempo qualquer (velocidade do punho)
    const ped = est.micMao === false, seed = est.seed || 0, P = alvoPose(est.acao, ped), P0 = alvoPose(est.acaoAnt || est.acao, ped), k = clamp(mola(tt - (est.t0 ?? 0), 1.9, 0.62), 0, 1.12);
    const L = (c) => lerp(P0[c], P[c], k);
    return { oE: L("ombroE") + ruido(tt * 0.6, seed + 4) * 2 - ruido((tt - 0.18) * 0.22, seed + 1) * 2.5, oD: L("ombroD") + ruido(tt * 0.55, seed + 5) * 2 + ruido((tt - 0.18) * 0.22, seed + 1) * 2.5,
      cE: L("cotE") + ruido(tt * 0.7, seed + 6) * 3, cD: L("cotD") + ruido(tt * 0.65, seed + 7) * 3 + (P.aceno ? Math.sin(tt * 2 * Math.PI * 2.2) * 22 * P.aceno : 0) };
  }
  const texMao = {};
  let texAtual = null;
  function atualiza(t, est) {
    // est: { acao, acaoAnt, t0 (início da ação), expr, falas:[{w,i,f}], canta, seed, brilho, olha }
    const seed = est.seed || 0, dt = t - (est.t0 ?? 0);
    const ped = est.micMao === false;
    const P = alvoPose(est.acao, ped), P0 = alvoPose(est.acaoAnt || est.acao, ped);
    const k = clamp(mola(dt, 1.9, 0.62), 0, 1.12);                // transição com mola (passa um pouco e volta)
    const p = {}; for (const c of CHAVES) p[c] = lerp(P0[c], P[c], c.startsWith("ombro") || c.startsWith("cot") ? k : clamp(k));
    // camadas de vida
    const resp = Math.sin(t * 2 * Math.PI / 3.6 + seed);
    const peso = ruido(t * 0.22, seed + 1);                          // troca de peso entre as pernas, bem devagar
    let raiz = { x: peso * 6, y: 0, r: peso * 0.6 }, lean = ruido(t * 0.3, seed + 2) * 1.2, cab = p.cabeca + ruido(t * 0.45, seed + 3) * 3.2;
    let encolhe = p.encolhe * 14, ombroE = p.ombroE + ruido(t * 0.6, seed + 4) * 2, ombroD = p.ombroD + ruido(t * 0.55, seed + 5) * 2;
    let cotE = p.cotE + ruido(t * 0.7, seed + 6) * 3, cotD = p.cotD + ruido(t * 0.65, seed + 7) * 3;
    // atraso dos braços em relação ao corpo (follow-through)
    ombroE += -ruido((t - 0.18) * 0.22, seed + 1) * 2.5; ombroD += ruido((t - 0.18) * 0.22, seed + 1) * 2.5;
    if (p.balanca) { const bt = t * 2 * Math.PI * (72 / 60) / 2; raiz.r += Math.sin(bt) * 2.4 * p.balanca; raiz.x += Math.sin(bt) * 7 * p.balanca; cab += Math.sin(bt + 0.6) * 4 * p.balanca; raiz.y += Math.abs(Math.sin(bt)) * 4 * p.balanca; }
    if (p.treme) { const tr = p.treme * (0.6 + 0.4 * ruido(t, seed + 9)); raiz.x += Math.sin(t * 41) * 1.6 * tr; cab += Math.sin(t * 37) * 0.8 * tr; }
    if (p.ri) { const b = Math.abs(Math.sin(t * 2 * Math.PI * 2.6)) * p.ri; raiz.y += b * 7; cab -= b * 4; encolhe += b * 6; }
    if (p.anda) { const fase = t * 2 * Math.PI * 0.9; raiz.y += Math.abs(Math.sin(fase)) * 9 * p.anda; raiz.r += Math.sin(fase) * 1.5; }
    if (p.aceno) cotD += Math.sin(t * 2 * Math.PI * 2.2) * 22 * p.aceno;
    if (p.sim) { const ds = clamp(dt / 1.4); cab += Math.sin(ds * Math.PI * 4) * 9 * (1 - ds) * p.sim; }   // dois "sim" que vão diminuindo
    // gesto enquanto fala: a mão sobe um pouco no começo de cada palavra forte
    let nod = 0;
    for (const w of est.falas || []) { const d = t - w.i; if (d > 0 && d < 0.5 && w.w.length > 3) { const imp = Math.sin(clamp(d / 0.5) * Math.PI); nod += imp * 3.5; if (p.gesto) { ombroD += imp * 9 * p.gesto; cotD += imp * 14 * p.gesto; } } }
    cab += nod;
    // ossos
    const W = [];
    W[0] = giraEm(J.pelvis, rad(raiz.r), 1, 1, raiz.x, -raiz.y);
    W[1] = mul(W[0], giraEm(J.pelvis, rad(lean), 1 + resp * 0.006, 1 + resp * 0.012));
    W[2] = mul(W[1], giraEm(J.neck, rad(cab), 1, 1, 0, -encolhe * 0.4 + nod * 0.6));
    W[3] = mul(W[1], giraEm(J.shoulderE, rad(ombroE), 1, 1, 0, -encolhe)); W[4] = mul(W[3], giraEm(J.elbowE, rad(cotE)));
    W[5] = mul(W[1], giraEm(J.shoulderD, rad(-ombroD), 1, 1, 0, -encolhe)); W[6] = mul(W[5], giraEm(J.elbowD, rad(-cotD)));
    // punho: a mão atrasa atrás do braço (inércia), dobra sozinha bem devagar e acomoda conforme a forma
    { const a1 = bracosEm(t, est), a0 = bracosEm(t - 0.09, est);
      const vE = (a1.oE + a1.cE) - (a0.oE + a0.cE), vD = (a1.oD + a1.cD) - (a0.oD + a0.cD);
      const fE = P.formaE === "fechada" ? -8 : P.formaE === "aberta" ? 4 : -3, fD = P.formaD === "fechada" ? -8 : P.formaD === "aberta" ? 4 : -3;
      const pE = clamp(-vE * 1.3, -32, 32) + ruido(t * 0.45, seed + 11) * 6 + fE, pD = clamp(-vD * 1.3, -32, 32) + ruido(t * 0.42, seed + 12) * 6 + fD;
      W[11] = mul(W[4], giraEm(J.wristE, rad(pE))); W[12] = mul(W[6], giraEm(J.wristD, rad(-pD))); }
    let pE = 0, pD = 0, lE = 0, lD = 0;
    if (p.anda) { const fase = t * 2 * Math.PI * 0.9; pE = Math.sin(fase) * 4 * p.anda; pD = -pE; lE = Math.max(0, Math.sin(fase)) * 22 * p.anda; lD = Math.max(0, -Math.sin(fase)) * 22 * p.anda; }
    W[7] = mul(W[0], giraEm(J.hipE, rad(pE - peso * 1.2))); W[8] = mul(W[7], giraEm(J.kneeE, 0, 1, 1 - lE / 600, 0, -lE));
    W[9] = mul(W[0], giraEm(J.hipD, rad(pD - peso * 1.2))); W[10] = mul(W[9], giraEm(J.kneeD, 0, 1, 1 - lD / 600, 0, -lD));
    for (const pt of Object.values(partes)) {
      const arr = pt.geo.attributes.position.array;
      for (let v = 0; v < pt.rest.length; v++) { const [rx, ry] = pt.rest[v]; let x = 0, y = 0, sw = 0;
        for (const [b, w] of pt.ws[v]) { const q = aplica(W[b], rx, ry); x += q[0] * w; y += q[1] * w; sw += w; }
        const [mx, my] = toM(x / sw, y / sw); arr[v * 3] = mx; arr[v * 3 + 1] = my; }
      pt.geo.attributes.position.needsUpdate = true; pt.geo.computeBoundingSphere();
      pt.m.material.emissiveIntensity = est.brilho ?? 0.32;
    }
    const deCostas = !!(est.costas && costas);
    for (const pt of Object.values(partes)) pt.m.visible = !deCostas;
    if (costas) { costas.visible = deCostas; if (deCostas) { costas.scale.set(1 + resp * 0.004, 1 + resp * 0.009 + (p.balanca ? Math.abs(Math.sin(t * 2 * Math.PI * 0.6)) * 0.01 : 0), 1); costas.position.x = raiz.x * s * 0.6; costas.rotation.z = rad(-raiz.r) * 0.6; costas.material.emissiveIntensity = est.brilho ?? 0.32; } }
    for (const [l, nomeB] of [["E", "bracoE"], ["D", "bracoD"]]) {  // forma da mão troca no meio da transição
      const pt = partes[nomeB]; if (!pt) continue;
      pt.m.position.z = (k > 0.3 ? P : P0)["mic" + l] ? 0.01 : 0;   // mão no microfone passa NA FRENTE do rosto
      const forma = (k > 0.5 ? P : P0)["forma" + l]; const tx = pt.variacoes[forma] || pt.variacoes.relaxada || pt.variacoes.aberta;
      if (tx && texMao[l] !== tx) { pt.m.material.map = tx; pt.m.material.emissiveMap = tx; pt.m.customDepthMaterial.map = tx; pt.m.material.needsUpdate = true; texMao[l] = tx; }
    }
    // rosto: fala/canto > piscar > expressão
    const cabeca = partes.cabeca; let v = est.expr && cabeca.variacoes[est.expr] ? est.expr : "base";
    const bf = est.canta ? bocaCanta(t, seed) : boca(t, est.falas);
    if (bf) v = (bf === "base" && v !== "base") ? v : bf;
    else { const fase = (t + seed * 1.7) % 3.7; if (fase < 0.13 && cabeca.variacoes.pisca) v = "pisca"; }
    const tx = cabeca.variacoes[v] || cabeca.variacoes.base;
    if (tx !== texAtual) { cabeca.m.material.map = tx; cabeca.m.material.emissiveMap = tx; cabeca.m.customDepthMaterial.map = tx; cabeca.m.material.needsUpdate = true; texAtual = tx; }
    // microfone na mão
    const lm = P.micE ? "E" : P.micD ? "D" : null;
    mic.visible = !!lm && k > 0.25 && est.micMao !== false && !deCostas;
    if (mic.visible) {
      const wb = lm === "E" ? 11 : 12, Wr = J["wrist" + lm], Tp = J["tip" + lm];
      const b = aplica(W[wb], Wr[0] * 0.45 + Tp[0] * 0.55, Wr[1] * 0.45 + Tp[1] * 0.55);  // meio da mão
      const bc = aplica(W[2], ALVO.boca[0], ALVO.boca[1]);                                 // boca (segue a cabeça)
      const [bx, by] = toM(b[0], b[1]), [cx2, cy2] = toM(bc[0], bc[1]);
      const ang = Math.atan2(cy2 - by, cx2 - bx) - Math.PI / 2;                               // eixo +y do microfone aponta pra boca
      mic.position.set(bx, by - 0.05 * Math.cos(ang), 0.022); mic.rotation.set(0, 0, ang);
    }
  }
  return { grupo, atualiza, altura, rig };
}
