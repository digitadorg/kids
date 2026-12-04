// Documentário 3D "tudo em código" (Voo 508): avião Lockheed Electra, bonecos 3D, aeroporto de Lima, cabine, cockpit,
// céu com tempestade e queda, mapa do Peru em relevo e selva amazônica. Nada de desenho 2D: tudo é geometria + textura gerada.
// Contrato com o cena2.js: SETS (nomes), monta(nome, g, ctx) -> d, anima(nome, d, t, info), CAMS.
export const SETS = ["lima", "cabine", "cockpit", "ceu3d", "mapa", "selva3d"];
let T, C;   // THREE e ajudantes do cena2 (M, caixa, cil, plano, malha, textura, luzPonto, poeira, animaPoeira, hash, ruido, clamp, lerp, ease)

// ============================================================ utilidades
const corM = (cor, o = {}) => new T.MeshStandardMaterial({ color: cor, roughness: 0.7, metalness: 0, ...o });
function mesh(geo, mat, pai, x = 0, y = 0, z = 0) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; pai.add(m); return m; }
function grupo(pai, x = 0, y = 0, z = 0) { const g = new T.Group(); g.position.set(x, y, z); pai.add(g); return g; }
function canvasTx(w, h, desenha, rep = [1, 1]) { const tx = C.textura(w, h, desenha); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(rep[0], rep[1]); return tx; }
function ceuDomo(pai, cores, raio = 900) {
  const tx = C.textura(16, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); cores.forEach(([p, cor]) => g.addColorStop(p, cor)); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const m = new T.Mesh(new T.SphereGeometry(raio, 32, 16), new T.MeshBasicMaterial({ map: tx, side: T.BackSide, fog: false, depthWrite: false }));
  pai.add(m); return m;
}
function rotulo(pai, texto, x, y, z, esc = 1, cor = "#fff", fundo = "rgba(10,10,16,.78)") {
  const tx = C.textura(512, 128, (c, w, h) => { c.fillStyle = fundo; c.beginPath(); c.roundRect(4, 14, w - 8, h - 28, 40); c.fill(); c.fillStyle = cor; c.font = "700 64px Oswald"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(texto, w / 2, h / 2 + 2); });
  const s = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: false, fog: false })); s.scale.set(4 * esc, 1 * esc, 1); s.position.set(x, y, z); s.renderOrder = 10; pai.add(s); return s;
}
function nuvem(pai, x, y, z, esc, cor = 0xffffff, n = 9) {
  const g = grupo(pai, x, y, z); const mat = new T.MeshStandardMaterial({ color: cor, roughness: 1, transparent: true, opacity: 0.96 });
  for (let i = 0; i < n; i++) { const r = esc * (0.45 + C.hash(i + x) * 0.55); const m = new T.Mesh(new T.SphereGeometry(r, 14, 10), mat); m.position.set((C.hash(i * 3 + z) - 0.5) * esc * 2.4, (C.hash(i * 5 + y) - 0.3) * esc * 0.7, (C.hash(i * 7) - 0.5) * esc * 1.6); g.add(m); }
  return g;
}

// ============================================================ AVIÃO Lockheed L-188 Electra (escala real em metros, nariz para +x)
function trapezio(raiz, ponta, env, flecha = 0) { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(raiz, 0); s.lineTo(flecha + ponta, env); s.lineTo(flecha, env); s.closePath(); return s; }
function criaAviao(pai) {
  const A = grupo(pai); const d = { g: A, helices: [], partes: [] };
  // fuselagem com pintura (branco em cima, faixa azul com janelas, barriga cinza, LANSA)
  const pint = C.textura(1024, 512, (c, w, h) => {
    c.fillStyle = "#f4f4f2"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#b9bec4"; c.fillRect(w * 0.42, 0, w * 0.16, h);            // barriga
    for (const u of [0.22, 0.78]) {                                        // faixas azuis dos dois lados
      c.fillStyle = "#1c4e9c"; c.fillRect(w * (u - 0.045), 0, w * 0.09, h);
      c.fillStyle = "#d8262c"; c.fillRect(w * (u - 0.06), 0, w * 0.012, h);
      c.fillStyle = "#1a2230"; for (let k = 0; k < 26; k++) { c.beginPath(); c.ellipse(w * u, h * (0.12 + k * 0.03), 9, 6, 0, 0, 7); c.fill(); }
    }
    c.save(); c.translate(w * 0.92, h * 0.5); c.rotate(-Math.PI / 2); c.fillStyle = "#1c4e9c"; c.font = "900 90px Oswald"; c.textAlign = "center"; c.fillText("LANSA", 0, 30); c.restore();
    c.save(); c.translate(w * 0.08, h * 0.5); c.rotate(Math.PI / 2); c.fillStyle = "#1c4e9c"; c.font = "900 90px Oswald"; c.textAlign = "center"; c.fillText("LANSA", 0, 30); c.restore();
  });
  const fus = mesh(new T.CylinderGeometry(1.7, 1.7, 22, 32, 1, false), new T.MeshStandardMaterial({ map: pint, roughness: 0.55, metalness: 0.1 }), A);
  fus.rotation.z = Math.PI / 2; fus.rotation.y = Math.PI / 2;
  const brancoM = corM(0xe8e8e4, { roughness: 0.55, metalness: 0.1 });
  const nariz = mesh(new T.SphereGeometry(1.7, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), brancoM, A, 11, 0, 0); nariz.rotation.z = -Math.PI / 2; nariz.scale.set(1, 2.1, 1);
  mesh(new T.BoxGeometry(0.9, 0.35, 1.9), corM(0x101820, { roughness: 0.1, metalness: 0.4 }), A, 13.3, 0.75, 0).rotation.z = -0.5;   // para-brisa
  const cauda = mesh(new T.ConeGeometry(1.7, 7, 32, 1, true), brancoM, A, -14.5, 0.35, 0); cauda.rotation.z = Math.PI / 2; cauda.scale.set(1, 1, 1);
  // asas (baixas), com flecha leve
  const asaM = corM(0xd9dcdf, { roughness: 0.4, metalness: 0.35 });
  for (const lado of [1, -1]) {
    const asa = grupo(A, 2.6, -1.1, lado * 1.4);
    const geo = new T.ExtrudeGeometry(trapezio(4.6, 2.0, 13.5, 1.0), { depth: 0.32, bevelEnabled: false });
    const m = mesh(geo, asaM, asa); m.rotation.x = lado > 0 ? Math.PI / 2 : -Math.PI / 2; m.scale.set(-1, 1, 1); m.position.y = lado > 0 ? 0.16 : -0.16;
    asa.rotation.x = lado * 0.05;
    // motores (2 por asa) com hélice de 4 pás
    for (const zz of [3.6, 8.2]) {
      const nac = mesh(new T.CylinderGeometry(0.55, 0.65, 4.6, 16), brancoM, asa, 0.4, 0.15, lado * zz); nac.rotation.z = Math.PI / 2;
      const hel = grupo(asa, 2.9, 0.15, lado * zz);
      mesh(new T.ConeGeometry(0.42, 0.9, 16), corM(0xc8ccd0, { metalness: 0.6, roughness: 0.3 }), hel, 0.3, 0, 0).rotation.z = -Math.PI / 2;
      const disco = mesh(new T.CircleGeometry(2.1, 32), new T.MeshBasicMaterial({ color: 0x223040, transparent: true, opacity: 0.12, side: T.DoubleSide, depthWrite: false }), hel, 0.05, 0, 0); disco.rotation.y = Math.PI / 2;
      for (let k = 0; k < 4; k++) { const pa = grupo(hel); pa.rotation.x = k * Math.PI / 2; mesh(new T.BoxGeometry(0.06, 2.0, 0.28), corM(0x1a1a1a, { roughness: 0.5 }), pa, 0, 1.0, 0); }
      d.helices.push(hel);
    }
    if (lado > 0) d.asaD = asa; else d.asaE = asa;
  }
  // cauda: deriva e profundores
  const der = mesh(new T.ExtrudeGeometry(trapezio(4.2, 1.8, 5.2, 2.6), { depth: 0.25, bevelEnabled: false }), brancoM, A, -17.6, 1.2, -0.12);
  const faixa = mesh(new T.BoxGeometry(2.2, 1.2, 0.3), corM(0x1c4e9c), A, -16.4, 4.0, 0); faixa.rotation.z = 0.25;
  for (const lado of [1, -1]) { const p = mesh(new T.ExtrudeGeometry(trapezio(2.8, 1.3, 6.0, 1.3), { depth: 0.18, bevelEnabled: false }), brancoM, A, -17.3, 0.9, lado * 0.6); p.rotation.x = lado > 0 ? Math.PI / 2 : -Math.PI / 2; p.scale.set(1, 1, 1); }
  der.rotation.z = 0;
  // trem de pouso
  d.trem = grupo(A);
  const pneu = new T.CylinderGeometry(0.55, 0.55, 0.4, 18), pM = corM(0x151515, { roughness: 0.9 });
  for (const [x, z] of [[1.2, 3.6], [1.2, -3.6]]) { mesh(new T.CylinderGeometry(0.12, 0.12, 2.0), corM(0x888888, { metalness: 0.7 }), d.trem, x, -2.3, z); const r = mesh(pneu, pM, d.trem, x, -3.35, z); r.rotation.x = Math.PI / 2; }
  mesh(new T.CylinderGeometry(0.1, 0.1, 1.8), corM(0x888888, { metalness: 0.7 }), d.trem, 9.5, -2.2, 0); const rn = mesh(new T.CylinderGeometry(0.42, 0.42, 0.3, 16), pM, d.trem, 9.5, -3.1, 0); rn.rotation.x = Math.PI / 2;
  // luzes de navegação
  d.luzVerm = mesh(new T.SphereGeometry(0.18, 8, 6), new T.MeshBasicMaterial({ color: 0xff2020 }), d.asaE, 2.3, 0.2, -14.9);
  d.luzVerd = mesh(new T.SphereGeometry(0.18, 8, 6), new T.MeshBasicMaterial({ color: 0x20ff40 }), d.asaD, 2.3, 0.2, 14.9);
  // fogo e fumaça na raiz da asa direita
  d.fogo = new T.Group(); d.asaD.add(d.fogo); d.fogo.position.set(1.5, 0.4, 3.0); d.fogo.visible = false;
  const fogoM = new T.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false });
  const fumM = new T.MeshStandardMaterial({ color: 0x2a2a2a, transparent: true, opacity: 0.55, depthWrite: false });
  d.chamas = []; for (let i = 0; i < 26; i++) { const f = new T.Mesh(new T.SphereGeometry(0.5 + C.hash(i) * 0.6, 8, 6), i % 3 ? fogoM : fumM); f.userData.ph = C.hash(i * 3); d.fogo.add(f); d.chamas.push(f); }
  d.luzFogo = C.luzPonto(d.asaD, 0xff7a2a, 0, 30, 1.5, 1.0, 3.0);
  // pedaços (para o desmanche)
  d.pedacos = []; for (let i = 0; i < 18; i++) { const p = mesh(new T.BoxGeometry(0.3 + C.hash(i) * 1.6, 0.08, 0.3 + C.hash(i + 2) * 1.2), asaM, A, 2, -1, 6); p.visible = false; p.userData.v = [(C.hash(i + 4) - 0.5) * 18, (C.hash(i + 5) - 0.2) * 10, 6 + C.hash(i + 6) * 14]; d.pedacos.push(p); }
  return d;
}
function animaAviao(d, t, est) {
  const giro = est.motor === false ? 0 : t * 7;
  d.helices.forEach((h, i) => { h.rotation.x = giro + i; });
  d.trem.visible = est.trem !== false;
  d.luzVerm.visible = d.luzVerd.visible = Math.floor(t * 1.3) % 2 === 0;
  const q = est.quebra;   // 0..1 desde o raio
  d.fogo.visible = q !== undefined && q > 0;
  if (q !== undefined && q > 0) {
    d.chamas.forEach((f, i) => { const k = (t * 1.6 + f.userData.ph) % 1; f.position.set(-k * 9, k * 2.5 + Math.sin(t * 9 + i) * 0.3, (C.hash(i) - 0.5) * 2); f.scale.setScalar(0.6 + k * 1.8); f.material.opacity = i % 3 ? 0.9 * (1 - k) : 0.5 * (1 - k); });
    d.luzFogo.intensity = 300 + 150 * Math.sin(t * 23);
    const s = C.clamp((q - 0.35) / 0.65);   // a asa se solta
    d.asaD.position.set(2.6 - s * 6, -1.1 - s * 9 - s * s * 14, 1.4 + s * 10); d.asaD.rotation.set(0.05 + s * 2.5, s * 1.2, s * 1.8);
    d.pedacos.forEach((p, i) => { p.visible = s > 0.02; const k = s * 2; p.position.set(2 + p.userData.v[0] * k, -1 + p.userData.v[1] * k - k * k * 4, 3 + p.userData.v[2] * k); p.rotation.set(t * 3 + i, t * 2, i); });
  } else { d.luzFogo.intensity = 0; d.asaD.position.set(2.6, -1.1, 1.4); d.asaD.rotation.set(0.05, 0, 0); d.pedacos.forEach((p) => (p.visible = false)); }
}

// ============================================================ BONECO 3D estilizado (cabeça grande, olhos grandes, pisca, fala, poses)
const PELE = 0xf0c8a8;
const ELENCO3D = {
  juliane: { pele: 0xf2cdb0, cabelo: 0x9a5a2a, tipo: "chanel", roupa: "vestido", cor: 0x6fb2e8, gola: 0xffffff, faixa: 0xffffff, oculos: true, alt: 1.0 },
  juliane_sem: { pele: 0xf2cdb0, cabelo: 0x9a5a2a, tipo: "chanel", roupa: "vestido", cor: 0x5d93bf, gola: 0xdddddd, faixa: 0xeeeeee, oculos: false, sujo: true, alt: 1.0 },
  juliane_adulta: { pele: 0xefc6a6, cabelo: 0x8a5428, tipo: "chanel", roupa: "camisa", cor: 0xa89a6a, calca: 0x5c5a3a, faixa: 0xffffff, oculos: true, alt: 1.06 },
  mae: { pele: 0xf0c8a8, cabelo: 0xc8a050, tipo: "curto", roupa: "camisa", cor: 0xe3a41c, calca: 0x6a4a2a, alt: 1.04 },
  pai: { pele: 0xe8be9a, cabelo: 0x6a4a2a, tipo: "curto", roupa: "camisa", cor: 0xa8935a, calca: 0x6a5a3a, barba: 0x6a4a2a, chapeu: "safari", alt: 1.12 },
  piloto: { pele: 0xd8a882, cabelo: 0x1e1a18, tipo: "curto", roupa: "camisa", cor: 0xf2f2f0, calca: 0x1e2a44, chapeu: "piloto", gravata: true, alt: 1.1 },
  copiloto: { pele: 0xc89470, cabelo: 0x2a1e18, tipo: "curto", roupa: "camisa", cor: 0xf2f2f0, calca: 0x1e2a44, chapeu: "piloto", bigode: 0x2a1e18, alt: 1.08 },
  madeireiro1: { pele: 0xb07a50, cabelo: 0x1a1410, tipo: "curto", roupa: "camisa", cor: 0xb03a2a, calca: 0x4a3a2a, chapeu: "palha", bigode: 0x1a1410, alt: 1.08 },
  madeireiro2: { pele: 0xa06a44, cabelo: 0x1a1410, tipo: "curto", roupa: "camisa", cor: 0x5a7a4a, calca: 0x3a3a3a, chapeu: "palha", alt: 1.05 },
  madeireiro3: { pele: 0xb88458, cabelo: 0x1a1410, tipo: "curto", roupa: "camisa", cor: 0x4a6aa0, calca: 0x4a3a2a, chapeu: "palha", alt: 1.02 },
};
function criaBoneco3D(pai, nome, spec) {
  const s = spec || ELENCO3D[nome];
  const B = { g: grupo(pai), s, nome };
  const pele = corM(s.pele, { roughness: 0.6 }), cab = corM(s.cabelo, { roughness: 0.8 }), roupa = corM(s.cor, { roughness: 0.8 });
  const raiz = grupo(B.g); B.raiz = raiz; raiz.scale.setScalar(s.alt || 1);
  // corpo: quadril em y 0.72
  B.quadril = grupo(raiz, 0, 0.72, 0);
  B.tronco = grupo(B.quadril, 0, 0, 0);
  if (s.roupa === "vestido") { mesh(new T.CylinderGeometry(0.12, 0.27, 0.62, 18), roupa, B.tronco, 0, 0.12, 0); mesh(new T.CylinderGeometry(0.075, 0.08, 0.06, 12), corM(s.gola), B.tronco, 0, 0.45, 0); }
  else { mesh(new T.CylinderGeometry(0.13, 0.15, 0.48, 16), roupa, B.tronco, 0, 0.2, 0); mesh(new T.CylinderGeometry(0.15, 0.15, 0.12, 16), corM(s.calca), B.tronco, 0, -0.02, 0); if (s.gravata) mesh(new T.BoxGeometry(0.04, 0.22, 0.02), corM(0x1e2a44), B.tronco, 0, 0.3, 0.135); }
  // cabeça (grande, estilo boneco)
  B.cab = grupo(B.tronco, 0, 0.66, 0);
  mesh(new T.CylinderGeometry(0.045, 0.05, 0.1, 10), pele, B.tronco, 0, 0.47, 0);
  mesh(new T.SphereGeometry(0.2, 28, 20), pele, B.cab, 0, 0, 0).scale.set(1, 1.05, 0.95);
  // cabelo
  if (s.tipo === "chanel") { const h = mesh(new T.SphereGeometry(0.215, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), cab, B.cab, 0, 0.01, -0.012); h.scale.set(1.04, 1.06, 1.02);
    mesh(new T.CylinderGeometry(0.22, 0.235, 0.2, 24, 1, true, Math.PI * 0.62, Math.PI * 1.76), cab, B.cab, 0, -0.08, -0.01).material.side = T.DoubleSide; }
  else { const h = mesh(new T.SphereGeometry(0.208, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.45), cab, B.cab, 0, 0.02, -0.02); h.scale.set(1.02, 1.0, 1.04); }
  if (s.faixa) { const f = mesh(new T.TorusGeometry(0.205, 0.018, 8, 32, Math.PI), corM(s.faixa), B.cab, 0, 0.05, 0.0); f.rotation.set(0, Math.PI / 2, 0); f.rotation.z = 0; f.rotation.x = -0.35; }
  // olhos grandes (branco + íris + brilho), pálpebra = escala y
  B.olhos = [];
  for (const lado of [-1, 1]) {
    const o = grupo(B.cab, lado * 0.075, 0.0, 0.165);
    mesh(new T.SphereGeometry(0.048, 16, 12), corM(0xffffff, { roughness: 0.2 }), o).scale.set(1, 1.1, 0.5);
    mesh(new T.SphereGeometry(0.03, 14, 10), corM(0x3a2414, { roughness: 0.2 }), o, 0, -0.004, 0.018).scale.set(1, 1.1, 0.5);
    mesh(new T.SphereGeometry(0.009, 8, 6), corM(0xdddddd, { roughness: 0.3 }), o, 0.01, 0.012, 0.034);
    B.olhos.push(o);
  }
  B.sobr = [-1, 1].map((lado) => { const b = mesh(new T.BoxGeometry(0.06, 0.012, 0.01), cab, B.cab, lado * 0.075, 0.068, 0.19); return b; });
  mesh(new T.SphereGeometry(0.018, 8, 6), corM(s.pele, { roughness: 0.5 }), B.cab, 0, -0.045, 0.2);
  B.boca = mesh(new T.SphereGeometry(0.028, 12, 8), corM(0x7a2a2a), B.cab, 0, -0.1, 0.178); B.boca.scale.set(1.2, 0.25, 0.4);
  for (const lado of [-1, 1]) mesh(new T.CircleGeometry(0.03, 12), new T.MeshBasicMaterial({ color: 0xff8a8a, transparent: true, opacity: 0.35 }), B.cab, lado * 0.12, -0.05, 0.175);
  if (s.oculos) { B.oculos = grupo(B.cab, 0, 0.0, 0.2); for (const lado of [-1, 1]) mesh(new T.TorusGeometry(0.052, 0.007, 8, 24), corM(0x3a2a1a, { metalness: 0.3 }), B.oculos, lado * 0.075, 0, 0); mesh(new T.BoxGeometry(0.04, 0.008, 0.008), corM(0x3a2a1a), B.oculos, 0, 0.005, 0); }
  if (s.barba) mesh(new T.SphereGeometry(0.14, 16, 10, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), corM(s.barba), B.cab, 0, -0.03, 0.05).scale.set(1.15, 1.1, 1);
  if (s.bigode) mesh(new T.BoxGeometry(0.1, 0.022, 0.02), corM(s.bigode), B.cab, 0, -0.075, 0.19);
  if (s.chapeu === "palha" || s.chapeu === "safari") { const cm = corM(s.chapeu === "palha" ? 0xd8b868 : 0xb89a62, { roughness: 0.9 }); mesh(new T.CylinderGeometry(0.34, 0.34, 0.02, 24), cm, B.cab, 0, 0.13, 0); mesh(new T.CylinderGeometry(0.17, 0.2, 0.14, 20), cm, B.cab, 0, 0.2, 0); }
  if (s.chapeu === "piloto") { mesh(new T.CylinderGeometry(0.22, 0.2, 0.1, 22), corM(0x1e2a44), B.cab, 0, 0.18, 0); mesh(new T.CylinderGeometry(0.2, 0.2, 0.02, 20, 1, false, -0.9, 1.8), corM(0x111111), B.cab, 0, 0.13, 0.08); }
  // braços (ombro → mão), pernas (quadril → pé)
  const membro = (r, comp, mat) => { const g = new T.Group(); const m = new T.Mesh(new T.CapsuleGeometry(r, comp, 6, 12), mat); m.position.y = -comp / 2 - r; m.castShadow = true; g.add(m); return g; };
  const manga = s.roupa === "vestido" ? pele : roupa;
  B.bracos = [-1, 1].map((lado) => { const b = membro(0.042, 0.36, manga); b.position.set(lado * 0.17, 0.42, 0); B.tronco.add(b); mesh(new T.SphereGeometry(0.045, 10, 8), pele, b, 0, -0.45, 0); return b; });
  B.pernas = [-1, 1].map((lado) => { const p = membro(0.055, 0.5, s.roupa === "vestido" ? pele : corM(s.calca)); p.position.set(lado * 0.075, -0.12, 0); B.quadril.add(p);
    const pe = mesh(new T.BoxGeometry(0.09, 0.06, 0.16), corM(s.sujo && lado > 0 ? s.pele : 0x3a2a1e), p, 0, -0.66, 0.03); return p; });
  return B;
}
const POSES = {
  pe: { q: 0, t: 0, b: [0.12, -0.12], bx: [0, 0], p: [0, 0] },
  sentado: { q: 0, t: -0.05, b: [0.1, -0.1], bx: [-0.6, -0.6], p: [-1.5, -1.5], y: -0.3 },
  chama: { q: 0, t: 0.05, b: [0.5, -0.5], bx: [-2.4, -2.4], p: [0, 0] },
  aceno: { q: 0, t: 0, b: [0.2, -2.6], bx: [0, 0], p: [0, 0] },
  caindo: { q: 0, t: 0, b: [1.2, -1.2], bx: [-0.3, 0.2], p: [-0.4, 0.3] },
  encolhida: { q: 0, t: 0.5, b: [0.3, -0.3], bx: [-1.6, -1.6], p: [-2.2, -2.2], y: -0.52, deitado: true },
  dor: { q: 0, t: 0.15, b: [0.15, -0.6], bx: [0, -1.1], p: [0, 0] },
  rema: { q: 0, t: 0.15, b: [0.2, -0.2], bx: [-1.2, -1.0], p: [-1.5, -1.5], y: -0.3 },
  piloto: { q: 0, t: 0.05, b: [0.15, -0.15], bx: [-1.1, -1.1], p: [-1.5, -1.5], y: -0.3 },
  segura: { q: 0, t: 0, b: [0.1, -0.2], bx: [-0.5, -0.9], p: [-1.5, -1.5], y: -0.3 },
};
function animaBoneco(B, t, e) {
  const P = POSES[e.pose || "pe"] || POSES.pe;
  let pl = P.p.slice(), bx = P.bx.slice();
  if (e.pose === "anda") { const f = t * (e.vel || 5.5); pl = [Math.sin(f) * 0.5, -Math.sin(f) * 0.5]; bx = [-Math.sin(f) * 0.35, e.ferida ? -0.9 : Math.sin(f) * 0.35]; B.quadril.position.y = 0.72 + Math.abs(Math.cos(f)) * 0.03; }
  else B.quadril.position.y = 0.72 + (P.y || 0);
  if (e.pose === "rema") { const f = Math.sin(t * 2.6); bx = [-1.2 + f * 0.5, -1.0 + f * 0.5]; }
  if (e.pose === "aceno") bx[1] = Math.sin(t * 8) * 0.4;
  B.pernas.forEach((p, i) => { p.rotation.x = pl[i]; });
  B.bracos.forEach((b, i) => { b.rotation.z = P.b[i]; b.rotation.x = bx[i]; });
  const resp = Math.sin(t * 2.2) * 0.012;
  B.tronco.rotation.x = (P.t || 0) + resp;
  if (e.pose === "caindo") { B.g.rotation.z = Math.sin(t * 1.2) * 0.4; B.g.rotation.x = Math.cos(t * 1.0) * 0.3; }
  B.g.rotation.order = "YXZ";
  if (P.deitado) { B.raiz.rotation.z = Math.PI / 2 * 0.95; B.raiz.position.y = 0.2; } else { B.raiz.rotation.z = 0; B.raiz.position.y = 0; }
  B.cab.rotation.set(e.olhaCima ? -0.5 : Math.sin(t * 0.7) * 0.05, Math.sin(t * 0.5) * 0.12, 0);
  // olhos: piscar / fechados / medo (arregalado)
  const pis = ((t + B.nome.length) % 3.7) < 0.13;
  const ab = e.olhos === "fechados" ? 0.12 : pis ? 0.15 : e.expr === "medo" ? 1.2 : e.expr === "cansada" ? 0.55 : 1;
  B.olhos.forEach((o) => o.scale.set(1, ab, 1));
  // sobrancelhas por expressão
  const sb = { medo: [0.3, 0.035], dor: [-0.35, 0.0], triste: [0.35, 0.0], sorri: [0, 0.01], cansada: [0.2, -0.01] }[e.expr] || [0, 0];
  B.sobr.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * sb[0]; b.position.y = 0.068 + sb[1]; });
  // boca: fala (abre com as palavras), medo (O), sorri (larga)
  let by = 0.25, bxs = 1.2;
  if (e.falaAtiva) by = 0.35 + Math.abs(Math.sin(t * 17)) * 0.9;
  else if (e.expr === "medo") { by = 1.0; bxs = 0.8; } else if (e.expr === "sorri") { by = 0.35; bxs = 1.7; } else if (e.expr === "chora") { by = 0.6; bxs = 1.4; }
  B.boca.scale.set(bxs, by, 0.4);
}

// ============================================================ MAPA do Peru (contorno aproximado, relevo dos Andes, selva)
const PERU = [[-81.3, -4.7], [-80.3, -3.4], [-79.2, -4.5], [-78.6, -3.9], [-77.8, -2.9], [-76.6, -2.6], [-75.6, -1.6], [-75.2, -0.1], [-74.0, -1.0], [-72.9, -2.4], [-71.6, -2.2], [-70.2, -2.6], [-70.7, -3.8], [-69.95, -4.2], [-72.0, -5.1], [-73.2, -6.6], [-73.9, -7.4], [-73.6, -8.6], [-72.9, -9.4], [-72.2, -10.0], [-70.6, -9.5], [-70.5, -11.0], [-69.6, -10.95], [-68.7, -12.6], [-69.0, -13.3], [-68.9, -14.3], [-69.4, -15.0], [-69.0, -15.7], [-69.5, -17.5], [-70.4, -18.35], [-71.4, -17.7], [-72.5, -16.7], [-74.0, -15.8], [-75.2, -15.3], [-76.0, -14.1], [-76.4, -13.2], [-77.0, -12.2], [-77.7, -11.0], [-78.2, -10.0], [-79.0, -8.4], [-79.9, -6.9], [-81.2, -6.0], [-81.0, -5.2]];
const ANDES = [[-80.2, -4.2], [-79.0, -6.5], [-78.0, -8.3], [-77.0, -9.8], [-76.0, -11.6], [-74.6, -13.2], [-72.6, -14.6], [-70.6, -15.8], [-69.8, -17.0]];
export const LUGARES = { lima: [-77.04, -12.05], pucallpa: [-74.55, -8.38], queda: [-74.95, -9.3], panguana: [-74.93, -9.61], cabana: [-74.72, -9.15], tournavista: [-74.7, -8.93] };
const mapXZ = (lon, lat) => [(lon + 75) * 1.0, -(lat + 9.5) * 1.0];
function dentro(px, pz, poly) { let ok = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > pz) !== (zj > pz) && px < (xj - xi) * (pz - zi) / (zj - zi) + xi) ok = !ok; } return ok; }
function distSeg(px, pz, a, b) { const vx = b[0] - a[0], vz = b[1] - a[1]; const k = C.clamp(((px - a[0]) * vx + (pz - a[1]) * vz) / (vx * vx + vz * vz)); const dx = a[0] + vx * k - px, dz = a[1] + vz * k - pz; return Math.hypot(dx, dz); }
function montaMapa(g) {
  const d = {}; const poly = PERU.map(([lo, la]) => mapXZ(lo, la)); const andes = ANDES.map(([lo, la]) => mapXZ(lo, la));
  const N = 220, X0 = -7.5, X1 = 7.5, Z0 = -10.5, Z1 = 10.5;
  const geo = new T.PlaneGeometry(X1 - X0, Z1 - Z0, N, N); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, cores = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let dm = 9; for (let k = 0; k < andes.length - 1; k++) dm = Math.min(dm, distSeg(x, z, andes[k], andes[k + 1]));
    const ruido = (Math.sin(x * 7.1) * Math.cos(z * 6.3) + Math.sin(x * 15 + z * 11) * 0.5) * 0.05;
    let h = Math.max(0, 1 - dm / 1.4); h = h * h * 0.9 + (h > 0 ? ruido * h * 3 : 0);
    const peru = dentro(x, z, poly), leste = (x - (andes.reduce((a, p) => Math.abs(p[1] - z) < Math.abs(a[1] - z) ? p : a)[0])) > 0;
    const y = peru ? 0.05 + h : -0.02 + h * 0.6;
    pos.setY(i, y);
    let c;
    if (!peru) c = [0.32, 0.36, 0.34];
    else if (h > 0.55) c = [0.92, 0.92, 0.95];
    else if (h > 0.18) c = [0.55, 0.42, 0.3];
    else if (leste) c = [0.16, 0.5, 0.22];
    else c = [0.85, 0.74, 0.5];
    if (peru && !leste && h < 0.06 && Math.abs(z) < 12) c = [0.88, 0.78, 0.55];
    cores.set(c, i * 3);
  }
  geo.setAttribute("color", new T.BufferAttribute(cores, 3)); geo.computeVertexNormals();
  d.terreno = mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: false }), g);
  const mar = mesh(new T.PlaneGeometry(60, 60), corM(0x1a4a7a, { roughness: 0.3, metalness: 0.1 }), g, -20, -0.01, 0); mar.rotation.x = -Math.PI / 2;
  // borda do Peru (linha clara)
  const pts = poly.map(([x, z]) => new T.Vector3(x, 0.09, z)); pts.push(pts[0].clone());
  g.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0xfff2c8 })));
  // pinos e nomes
  const pino = (nome, chave, cor, esc = 1) => { const [x, z] = mapXZ(...LUGARES[chave]); const p = grupo(g, x, 0.1, z); mesh(new T.ConeGeometry(0.08, 0.3, 12), corM(cor, { emissive: cor, emissiveIntensity: 0.6 }), p, 0, 0.15, 0).rotation.x = Math.PI; mesh(new T.SphereGeometry(0.09, 12, 8), corM(cor, { emissive: cor, emissiveIntensity: 0.6 }), p, 0, 0.32, 0); const r = rotulo(p, nome, 0, 0.75, 0, 0.32 * esc); return { p, r }; };
  d.pinos = { lima: pino("LIMA", "lima", 0xffd23f), pucallpa: pino("PUCALLPA", "pucallpa", 0xffd23f), queda: pino("ÁREA DA QUEDA", "queda", 0xff3b30, 1.1), panguana: pino("PANGUANA", "panguana", 0x4cd964, 0.9), cabana: pino("CABANA", "cabana", 0x4cd964, 0.9) };
  d.titulo = rotulo(g, "PERU", -3.2, 1.6, 4.5, 0.55, "#ffd23f");
  // rota Lima → Pucallpa (arco) e caminho dela (queda → cabana)
  const arco = (a, b, alt, n = 80) => { const [ax, az] = mapXZ(...LUGARES[a]), [bx, bz] = mapXZ(...LUGARES[b]); const P = []; for (let i = 0; i <= n; i++) { const k = i / n; P.push(new T.Vector3(C.lerp(ax, bx, k), 0.12 + Math.sin(Math.PI * k) * alt, C.lerp(az, bz, k))); } return P; };
  const linha = (P, cor, r) => { const geoT = new T.TubeGeometry(new T.CatmullRomCurve3(P), 200, r, 8, false); const m = mesh(geoT, new T.MeshBasicMaterial({ color: cor }), g); m.userData.total = geoT.index.count; geoT.setDrawRange(0, 0); return m; };
  d.rota = linha(arco("lima", "pucallpa", 1.4), 0xffd23f, 0.035);
  d.caminho = linha(arco("queda", "cabana", 0.05, 30), 0x4cd964, 0.03);
  d.aviaoIcone = grupo(g); mesh(new T.ConeGeometry(0.1, 0.4, 3), corM(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }), d.aviaoIcone).rotation.z = -Math.PI / 2;
  d.rotaPts = arco("lima", "pucallpa", 1.4);
  g.add(new T.HemisphereLight(0xdfe8ff, 0x302820, 1.4));
  const sol = new T.DirectionalLight(0xfff0d8, 2.2); sol.position.set(-6, 10, 4); g.add(sol);
  d.fundo = new T.Color(0x0a1220); d.far = 400; d.abertura = 0.0004;
  return d;
}
function animaMapa(d, t, c, tc) {
  const m = c.mapa || {};
  const prog = (obj, v) => obj.geometry.setDrawRange(0, Math.floor(obj.userData.total * C.clamp(v)));
  const pr = m.rota === undefined ? 0 : typeof m.rota === "number" ? m.rota : C.clamp(tc / Math.max(0.5, c.dur * 0.85)) * (m.rota_ate ?? 1) + (m.rota_de ?? 0) * (1 - C.clamp(tc / c.dur));
  prog(d.rota, pr); prog(d.caminho, m.caminho === true ? C.clamp(tc / (c.dur * 0.8)) : m.caminho || 0);
  const k = C.clamp(pr) * (d.rotaPts.length - 1), i = Math.floor(k), f = k - i;
  const a = d.rotaPts[Math.min(i, d.rotaPts.length - 1)], b = d.rotaPts[Math.min(i + 1, d.rotaPts.length - 1)];
  d.aviaoIcone.visible = pr > 0.01 && !m.sem_aviao; d.aviaoIcone.position.copy(a).lerp(b, f); d.aviaoIcone.position.y += 0.05; d.aviaoIcone.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x);
  for (const [n, p] of Object.entries(d.pinos)) { const on = (m.pinos || ["lima", "pucallpa"]).includes(n); p.p.visible = on; if (on) p.p.position.y = 0.1 + Math.abs(Math.sin(t * 3 + n.length)) * 0.06; }
}

// ============================================================ SETS
export async function monta(nome, g, ctx) {
  T = ctx.THREE; C = ctx; const d = { bonecos: {} };
  if (nome === "lima") {
    ceuDomo(g, [[0, "#6fa8dc"], [0.45, "#bcd8ee"], [0.5, "#e8dcc0"], [1, "#c8b48a"]]);
    d.fundo = new T.Color(0xbcd8ee); d.far = 2500; d.abertura = 0.0006;
    const chao = mesh(new T.PlaneGeometry(4000, 4000), corM(0xc8b080, { roughness: 1 }), g); chao.rotation.x = -Math.PI / 2;
    const pistaTx = canvasTx(256, 1024, (c, w, h) => { c.fillStyle = "#3a3c40"; c.fillRect(0, 0, w, h); for (let i = 0; i < 2000; i++) { c.fillStyle = `rgba(255,255,255,${C.hash(i) * 0.05})`; c.fillRect(C.hash(i + 1) * w, C.hash(i + 2) * h, 2, 2); } c.fillStyle = "#f2f2f0"; for (let y = 0; y < h; y += 128) c.fillRect(w / 2 - 4, y, 8, 70); c.fillRect(8, 0, 6, h); c.fillRect(w - 14, 0, 6, h); }, [1, 30]);
    const pista = mesh(new T.PlaneGeometry(45, 3000), new T.MeshStandardMaterial({ map: pistaTx, roughness: 0.85 }), g, 0, 0.02, 0); pista.rotation.x = -Math.PI / 2; pista.rotation.z = Math.PI / 2;
    const patio = mesh(new T.PlaneGeometry(260, 120), corM(0x8a8c90, { roughness: 0.9 }), g, -60, 0.015, -110); patio.rotation.x = -Math.PI / 2;
    // terminal + torre
    const jan = canvasTx(512, 128, (c, w, h) => { c.fillStyle = "#e8e0cc"; c.fillRect(0, 0, w, h); c.fillStyle = "#2a3a4a"; for (let x = 10; x < w; x += 28) c.fillRect(x, 30, 18, 60); }, [4, 1]);
    mesh(new T.BoxGeometry(200, 16, 40), new T.MeshStandardMaterial({ map: jan, roughness: 0.8 }), g, -80, 8, -190);
    mesh(new T.BoxGeometry(200, 1.5, 46), corM(0xd8d0bc), g, -80, 16.7, -190);
    mesh(new T.CylinderGeometry(4, 5, 40, 16), corM(0xe8e0cc), g, 40, 20, -200); mesh(new T.CylinderGeometry(8, 7, 7, 16), corM(0x2a4a5a, { roughness: 0.1, metalness: 0.5 }), g, 40, 43, -200);
    rotulo(g, "LIMA · AEROPUERTO", -80, 24, -168, 6, "#1c4e9c", "rgba(255,255,255,.9)");
    for (let i = 0; i < 9; i++) mesh(new T.ConeGeometry(120 + C.hash(i) * 120, 70 + C.hash(i + 3) * 110, 7), corM(0xb89a6a, { roughness: 1, flatShading: true }), g, -800 + i * 220, 40, -1200 - C.hash(i + 9) * 300);
    const mar = mesh(new T.PlaneGeometry(4000, 1400), corM(0x3a7aa8, { roughness: 0.25, metalness: 0.2 }), g, 0, 0.1, 1600); mar.rotation.x = -Math.PI / 2;
    // escada de embarque + gente
    d.escada = grupo(g, -55, 0, -95); for (let k = 0; k < 10; k++) mesh(new T.BoxGeometry(1.4, 0.15, 0.4), corM(0xdddddd), d.escada, 0, 0.3 + k * 0.3, -k * 0.35);
    d.gente = []; for (let i = 0; i < 26; i++) { const p = grupo(g); const cor = [0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60, 0x8e44ad, 0xe67e22, 0x34495e][i % 7];
      mesh(new T.CylinderGeometry(0.22, 0.28, 1.2, 10), corM(cor), p, 0, 0.75, 0); mesh(new T.SphereGeometry(0.2, 12, 8), corM([0xf0c8a8, 0xc89470, 0x8a5a3a][i % 3]), p, 0, 1.55, 0); mesh(new T.BoxGeometry(0.5, 0.35, 0.2), corM(0x6a3a2a), p, 0.35, 0.6, 0);
      p.userData = { x0: -80 + (C.hash(i) - 0.5) * 30, z0: -150 + C.hash(i + 1) * 20, ph: C.hash(i + 2) }; d.gente.push(p); }
    d.aviao = criaAviao(g); d.aviao.g.position.set(-50, 3.45, -95); d.aviao.g.rotation.y = 0;
    g.add(new T.HemisphereLight(0xdfeeff, 0x8a7050, 0.75));
    const sol = new T.DirectionalLight(0xfff2d8, 1.9); sol.position.set(-200, 400, 150); sol.target.position.set(0, 0, -60); g.add(sol); g.add(sol.target);
    sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120, near: 10, far: 1200 });
    d.nevoa = new T.FogExp2(0xd8dcd8, 0.0006);
  }
  if (nome === "cabine" || nome === "cockpit") {
    d.fundo = new T.Color(0x101014); d.far = 60; d.abertura = 0.003;
    if (nome === "cabine") {
      const tubo = mesh(new T.CylinderGeometry(1.65, 1.65, 26, 40, 1, true), corM(0xe6e0d2, { side: T.BackSide, roughness: 0.9 }), g); tubo.rotation.z = Math.PI / 2;
      const piso = mesh(new T.PlaneGeometry(26, 2.6), new T.MeshStandardMaterial({ map: canvasTx(256, 256, (c, w, h) => { c.fillStyle = "#7a3a1e"; c.fillRect(0, 0, w, h); c.strokeStyle = "#c86a2a"; c.lineWidth = 10; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(w / 2, h / 2, 30 + i * 28, 50 + i * 28, 0, 0, 7); c.stroke(); } }, [20, 2]), roughness: 1 }), g, 0, -1.0, 0); piso.rotation.x = -Math.PI / 2;
      const assentoM = corM(0x2a5aa8, { roughness: 0.85 }), capaM = corM(0xf2ece0);
      d.janelas = []; d.passageiros = [];
      for (let r = 0; r < 24; r++) {
        const x = 10 - r * 0.86;
        for (const [z, lado] of [[0.55, 1], [0.95, 1], [1.33, 1], [-0.55, -1], [-0.95, -1], [-1.33, -1]]) {
          const s = grupo(g, x, -1.0, z); mesh(new T.BoxGeometry(0.45, 0.12, 0.42), assentoM, s, 0, 0.45, 0); mesh(new T.BoxGeometry(0.12, 0.75, 0.42), assentoM, s, -0.22, 0.82, 0); mesh(new T.BoxGeometry(0.06, 0.18, 0.36), capaM, s, -0.2, 1.1, 0);
          if (!(r === 5 && lado > 0 && z > 0.9) && !(r === 4 && lado > 0) && C.hash(r * 7 + z * 3) > 0.15) { const p = grupo(s, -0.05, 0, 0); const cor = [0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60, 0x8e44ad, 0xe67e22, 0x34495e][(r + Math.round(z * 3)) % 7];
            mesh(new T.CylinderGeometry(0.15, 0.17, 0.5, 10), corM(cor), p, 0, 0.75, 0); mesh(new T.SphereGeometry(0.15, 14, 10), corM([0xf0c8a8, 0xc89470, 0x8a5a3a][(r + lado + 3) % 3]), p, 0, 1.15, 0); mesh(new T.SphereGeometry(0.155, 12, 8, 0, 7, 0, 1.4), corM([0x1a1410, 0x6a4a2a, 0xc8a050][r % 3]), p, -0.02, 1.18, 0); d.passageiros.push(p); }
        }
        for (const lado of [1, -1]) { const j = mesh(new T.PlaneGeometry(0.28, 0.36), new T.MeshBasicMaterial({ color: 0xbfe0ff }), g, x + 0.1, 0.1, lado * 1.55); j.rotation.y = lado > 0 ? Math.PI : 0; d.janelas.push(j); }
        for (const lado of [1, -1]) mesh(new T.BoxGeometry(0.84, 0.32, 0.5), corM(0xd8d0c0), g, x, 0.95, lado * 1.15);
      }
      d.luzes = [0, 1, 2, 3].map((k) => C.luzPonto(g, 0xfff0d0, 3, 6, 8 - k * 5, 1.1, 0));
      g.add(new T.HemisphereLight(0xfff4e0, 0x403030, 0.8));
      d.relampago = C.luzPonto(g, 0xcfe0ff, 0, 12, 4, 0.2, 2.4);
      d.poltronaX = 10 - 5 * 0.86;   // fileira 19 (a 6ª da câmera): F janela z 1.33, E z 0.95
    } else {
      mesh(new T.BoxGeometry(3, 2.2, 3), corM(0x2a2e34, { side: T.BackSide, roughness: 0.9 }), g, 0, 0.6, 0);
      const painelTx = C.textura(1024, 256, (c, w, h) => { c.fillStyle = "#1a1d22"; c.fillRect(0, 0, w, h); for (let i = 0; i < 18; i++) { const x = 50 + (i % 9) * 110, y = 70 + Math.floor(i / 9) * 110; c.fillStyle = "#0c0e10"; c.beginPath(); c.arc(x, y, 42, 0, 7); c.fill(); c.strokeStyle = "#d8d8d0"; c.lineWidth = 3; c.stroke(); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28; c.beginPath(); c.moveTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34); c.lineTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40); c.stroke(); } c.strokeStyle = "#ffcc33"; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(i) * 30, y + Math.sin(i) * 30); c.stroke(); } });
      d.painel = mesh(new T.BoxGeometry(2.6, 0.7, 0.3), new T.MeshStandardMaterial({ map: painelTx, emissive: 0xffffff, emissiveMap: painelTx, emissiveIntensity: 0.35, roughness: 0.6 }), g, 0, 0.35, -1.1); d.painel.rotation.x = -0.35;
      d.chuvaTx = C.textura(512, 256, () => {});
      d.parabrisa = mesh(new T.PlaneGeometry(2.6, 0.9), new T.MeshBasicMaterial({ map: d.chuvaTx }), g, 0, 1.15, -1.35); d.parabrisa.rotation.x = 0.35;
      for (const x of [-0.55, 0.55]) { mesh(new T.BoxGeometry(0.5, 0.08, 0.5), corM(0x3a3a40), g, x, -0.15, 0.3); mesh(new T.BoxGeometry(0.5, 0.8, 0.1), corM(0x3a3a40), g, x, 0.25, 0.55); mesh(new T.TorusGeometry(0.13, 0.02, 8, 20, Math.PI), corM(0x222222), g, x, 0.25, -0.55); }
      g.add(new T.HemisphereLight(0xb0c0d8, 0x201810, 0.9)); C.luzPonto(g, 0xffd8a0, 1.5, 4, 0, 1.2, 0.3);
      d.relampago = C.luzPonto(g, 0xcfe0ff, 0, 10, 0, 1.3, -2.5);
    }
  }
  if (nome === "ceu3d") {
    d.ceuDia = ceuDomo(g, [[0, "#3e7cc8"], [0.48, "#a8cdea"], [0.5, "#d8e8f0"], [1, "#6a8a5a"]], 4000);
    d.ceuNoite = ceuDomo(g, [[0, "#140c24"], [0.45, "#3a2a5a"], [0.5, "#4a3a5a"], [1, "#0c1a10"]], 3990); d.ceuNoite.visible = false;
    d.fundo = new T.Color(0x6fa0d0); d.far = 9000; d.abertura = 0.0002;
    // chão: selva vista do alto + Andes ao longe
    const selvaTx = canvasTx(512, 512, (c, w, h) => { c.fillStyle = "#1e5a2a"; c.fillRect(0, 0, w, h); for (let i = 0; i < 2200; i++) { c.fillStyle = ["#2a7a34", "#185024", "#3a8a3a", "#0e3a18"][i % 4]; c.beginPath(); c.arc(C.hash(i) * w, C.hash(i + 1) * h, 4 + C.hash(i + 2) * 9, 0, 7); c.fill(); } c.strokeStyle = "#5a7a8a"; c.lineWidth = 6; c.beginPath(); c.moveTo(0, h * 0.3); c.bezierCurveTo(w * 0.3, h * 0.6, w * 0.6, h * 0.1, w, h * 0.5); c.stroke(); }, [40, 40]);
    d.chao = mesh(new T.PlaneGeometry(30000, 30000), new T.MeshStandardMaterial({ map: selvaTx, roughness: 1 }), g, 0, -3000, 0); d.chao.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 12; i++) mesh(new T.ConeGeometry(900 + C.hash(i) * 700, 2000 + C.hash(i + 1) * 1800, 6), corM(i % 3 ? 0x6a5a4a : 0xe8e8f0, { flatShading: true, roughness: 1 }), g, -9000 + i * 1500, -3000 + 900, -7000 - C.hash(i + 2) * 2000);
    // nuvens: brancas (dia) e muralha escura (tempestade)
    d.nuvensG = grupo(g); d.nuvensDia = []; for (let i = 0; i < 40; i++) d.nuvensDia.push(nuvem(d.nuvensG, (C.hash(i) - 0.5) * 3000, -400 + C.hash(i + 1) * 500, (C.hash(i + 2) - 0.5) * 3000, 60 + C.hash(i + 3) * 80));
    d.tempestade = grupo(g); for (let i = 0; i < 30; i++) nuvem(d.tempestade, 350 + C.hash(i + 52) * 1600, -500 + C.hash(i + 51) * 1300, (C.hash(i + 50) - 0.5) * 1800, 160 + C.hash(i + 53) * 240, 0x3a3450, 11); d.tempestade.visible = false;
    // queda: nuvens que passam e a fileira de 3 poltronas com a Juliane
    d.nuvensQueda = []; for (let i = 0; i < 30; i++) { const n = nuvem(g, 0, 0, 0, 6 + C.hash(i) * 10, 0x8a84a8, 7); n.userData = { x: (C.hash(i + 1) < 0.5 ? -1 : 1) * (16 + C.hash(i + 2) * 34), z: (C.hash(i + 3) - 0.6) * 50, y0: C.hash(i + 4) * 200 }; n.visible = false; d.nuvensQueda.push(n); }
    d.fileira = grupo(g, 0, 0, 0); const aM = corM(0x2a5aa8, { roughness: 0.85 });
    for (let k = -1; k <= 1; k++) { mesh(new T.BoxGeometry(0.45, 0.12, 0.45), aM, d.fileira, 0, 0.45, k * 0.48); mesh(new T.BoxGeometry(0.12, 0.75, 0.45), aM, d.fileira, -0.22, 0.82, k * 0.48); mesh(new T.CylinderGeometry(0.03, 0.03, 0.45), corM(0x999999, { metalness: 0.7 }), d.fileira, 0, 0.2, k * 0.48); }
    d.fileira.visible = false;
    // chuva e raio
    const n = 1400, pos = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = (C.hash(i) - 0.5) * 120, y = C.hash(i + 1) * 120 - 60, z = (C.hash(i + 2) - 0.5) * 120; pos.set([x, y, z, x - 0.5, y - 3, z], i * 6); }
    const cg = new T.BufferGeometry(); cg.setAttribute("position", new T.BufferAttribute(pos, 3));
    d.chuva = new T.LineSegments(cg, new T.LineBasicMaterial({ color: 0x9fb0d0, transparent: true, opacity: 0.35 })); g.add(d.chuva); d.chuva.visible = false;
    d.raio = grupo(g); const pts = []; let p = new T.Vector3(0, 0, 0); for (let i = 0; i < 14; i++) { pts.push(p.clone()); p = p.add(new T.Vector3((C.hash(i) - 0.5) * 8, -9, (C.hash(i + 7) - 0.5) * 6)); }
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, 0.35, 6), new T.MeshBasicMaterial({ color: 0xe8f0ff, toneMapped: false }), d.raio); d.raio.visible = false;
    d.aviao = criaAviao(g);
    d.hemi = new T.HemisphereLight(0xdfeeff, 0x3a5a3a, 1.5); g.add(d.hemi);
    d.sol = new T.DirectionalLight(0xfff2d8, 2.8); d.sol.position.set(-500, 800, 300); g.add(d.sol);
    d.relampago = C.luzPonto(g, 0xe0e8ff, 0, 400, 30, 40, 0);
    d.nevoa = new T.FogExp2(0xa8c0d8, 0.00012);
  }
  if (nome === "mapa") Object.assign(d, montaMapa(g));
  if (nome === "selva3d") {
    d.fundo = new T.Color(0x1a3020); d.far = 160; d.abertura = 0.002;
    const chaoTx = canvasTx(512, 512, (c, w, h) => { c.fillStyle = "#3a2a18"; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { c.fillStyle = ["#5a3a1e", "#6a4a22", "#2a3a14", "#4a5a22", "#7a5a2a"][i % 5]; c.save(); c.translate(C.hash(i) * w, C.hash(i + 1) * h); c.rotate(C.hash(i + 2) * 6); c.beginPath(); c.ellipse(0, 0, 8 + C.hash(i + 3) * 10, 4, 0, 0, 7); c.fill(); c.restore(); } }, [24, 24]);
    const chao = mesh(new T.PlaneGeometry(200, 200), new T.MeshStandardMaterial({ map: chaoTx, roughness: 1 }), g); chao.rotation.x = -Math.PI / 2;
    // rio sinuoso (faixa) ao longo de x, em z ≈ curva
    const rioPts = []; for (let i = 0; i <= 60; i++) { const x = -60 + i * 2; rioPts.push(new T.Vector3(x, 0.05, 4 + Math.sin(x * 0.08) * 6)); }
    d.rioCurva = new T.CatmullRomCurve3(rioPts);
    const aguaTx = canvasTx(256, 256, (c, w, h) => { c.fillStyle = "#3a5a48"; c.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { c.strokeStyle = `rgba(200,230,220,${0.08 + C.hash(i) * 0.15})`; c.lineWidth = 2; c.beginPath(); const x = C.hash(i + 1) * w, y = C.hash(i + 2) * h; c.moveTo(x, y); c.quadraticCurveTo(x + 10, y + 4, x + 24, y); c.stroke(); } }, [30, 2]);
    const rioG = new T.BufferGeometry(), N = 240, rp = [], ru = [], ri = [];
    for (let i = 0; i <= N; i++) { const k = i / N, p = d.rioCurva.getPointAt(k), tg = d.rioCurva.getTangentAt(k), nrm = new T.Vector3(-tg.z, 0, tg.x).normalize(); const lg = 3.2 + Math.sin(k * 20) * 0.6;
      rp.push(p.x + nrm.x * lg, 0.06, p.z + nrm.z * lg, p.x - nrm.x * lg, 0.06, p.z - nrm.z * lg); ru.push(k, 0, k, 1); if (i < N) { const a = i * 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    rioG.setAttribute("position", new T.Float32BufferAttribute(rp, 3)); rioG.setAttribute("uv", new T.Float32BufferAttribute(ru, 2)); rioG.setIndex(ri); rioG.computeVertexNormals();
    d.agua = mesh(rioG, new T.MeshStandardMaterial({ map: aguaTx, roughness: 0.15, metalness: 0.25, color: 0xa8c8b8, side: T.DoubleSide }), g); d.aguaTx = aguaTx;
    // árvores (instanciadas): troncos, copas, palmeiras pequenas, samambaias
    const nArv = 420, tronco = new T.InstancedMesh(new T.CylinderGeometry(0.35, 0.6, 1, 8), corM(0x5a4030, { roughness: 1 }), nArv), copa = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), corM(0xffffff, { roughness: 0.9, flatShading: true }), nArv * 3);
    const mtx = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sc = new T.Vector3(), po = new T.Vector3(); let ic = 0;
    const longeDoRio = (x, z) => { let dm = 99; for (let i = 0; i <= 60; i += 1) { const p = rioPts[i]; dm = Math.min(dm, Math.hypot(p.x - x, p.z - z)); } return dm; };
    let it = 0;
    for (let i = 0; it < nArv && i < nArv * 4; i++) {
      const x = (C.hash(i * 1.3) - 0.5) * 140, z = (C.hash(i * 2.7) - 0.5) * 140; if (longeDoRio(x, z) < 5 || (Math.abs(x) < 3 && Math.abs(z + 1) < 3)) continue;
      const h = 14 + C.hash(i + 5) * 16, r = 0.6 + C.hash(i + 6) * 0.7;
      mtx.compose(po.set(x, h / 2, z), q.identity(), sc.set(r, h, r)); tronco.setMatrixAt(it, mtx);
      for (let k = 0; k < 3; k++) { const cr = 3 + C.hash(i * 3 + k) * 4; mtx.compose(po.set(x + (C.hash(i + k) - 0.5) * 4, h + (k - 1) * 1.5, z + (C.hash(i + k + 9) - 0.5) * 4), q.setFromEuler(e.set(0, C.hash(i + k) * 6, 0)), sc.set(cr, cr * 0.7, cr)); copa.setMatrixAt(ic, mtx);
        const col = new T.Color().setHSL(0.27 + C.hash(i + k) * 0.08, 0.55, 0.18 + C.hash(i * 5 + k) * 0.14); copa.setColorAt(ic, col); ic++; }
      it++;
    }
    tronco.count = it; copa.count = ic; tronco.castShadow = copa.castShadow = true; g.add(tronco); g.add(copa);
    const nSam = 900, sam = new T.InstancedMesh(new T.ConeGeometry(0.5, 1.2, 5), corM(0xffffff, { roughness: 1, flatShading: true }), nSam);
    for (let i = 0; i < nSam; i++) { const x = (C.hash(i * 4.1) - 0.5) * 120, z = (C.hash(i * 5.3) - 0.5) * 120; const perto = [[0.5, -0.5], [-12, 8], [30, 4.5], [-18.5, -11.8], [1, 6.6]].some(([a, b]) => Math.hypot(x - a, z - b) < 4.5); if (longeDoRio(x, z) < 3.4 || perto) { mtx.makeScale(0, 0, 0); sam.setMatrixAt(i, mtx); continue; } const s = 0.35 + C.hash(i) * 0.7; mtx.compose(po.set(x, s * 0.5, z), q.setFromEuler(e.set((C.hash(i) - 0.5) * 0.5, C.hash(i + 1) * 6, (C.hash(i + 2) - 0.5) * 0.5)), sc.set(s, s, s)); sam.setMatrixAt(i, mtx); sam.setColorAt(i, new T.Color().setHSL(0.3, 0.6, 0.15 + C.hash(i + 3) * 0.15)); }
    g.add(sam);
    // cipós
    for (let i = 0; i < 60; i++) { const x = (C.hash(i * 9) - 0.5) * 60, z = (C.hash(i * 11) - 0.5) * 60; const P = [new T.Vector3(x, 22, z), new T.Vector3(x + 1, 12, z + 1), new T.Vector3(x - 0.5, 3 + C.hash(i) * 4, z)]; mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P), 20, 0.05, 5), corM(0x3a4a1a), g); }
    // poltronas caídas (dia 1 e dia 4)
    const aM = corM(0x2a5aa8, { roughness: 0.9 });
    const fileira = (x, z, ry, rz) => { const f = grupo(g, x, 0, z); f.rotation.set(0, ry, rz); for (let k = -1; k <= 1; k++) { mesh(new T.BoxGeometry(0.45, 0.12, 0.45), aM, f, 0, 0.45, k * 0.48); mesh(new T.BoxGeometry(0.12, 0.75, 0.45), aM, f, -0.22, 0.82, k * 0.48); } f.visible = false; return f; };
    d.poltrona1 = fileira(0, -1, 0.4, 0.15); d.poltrona4 = fileira(-14, 6, -0.6, 0.8); d.poltrona4.position.y = -0.3;
    d.balas = grupo(g, 0.8, 0.02, -0.4); mesh(new T.BoxGeometry(0.16, 0.04, 0.12), corM(0xd8b878), d.balas); for (let i = 0; i < 7; i++) mesh(new T.SphereGeometry(0.03, 8, 6), corM([0xe74c3c, 0x3498db, 0xf1c40f, 0x2ecc71, 0x9b59b6][i % 5], { roughness: 0.2 }), d.balas, (C.hash(i) - 0.5) * 0.12, 0.05, (C.hash(i + 1) - 0.5) * 0.1); d.balas.visible = false;
    // cabana na beira do rio + canoa + lata de gasolina
    d.cabana = grupo(g, 30, 0, 2.0); const mad = corM(0x7a5530, { roughness: 1 });
    for (const [x, z] of [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]]) mesh(new T.CylinderGeometry(0.12, 0.12, 1.6), mad, d.cabana, x, 0.8, z);
    mesh(new T.BoxGeometry(4.4, 0.15, 3.4), mad, d.cabana, 0, 1.6, 0); mesh(new T.BoxGeometry(4.2, 1.6, 0.1), mad, d.cabana, 0, 2.4, -1.6); mesh(new T.BoxGeometry(0.1, 1.6, 3.2), mad, d.cabana, -2.1, 2.4, 0); mesh(new T.BoxGeometry(0.1, 1.6, 3.2), mad, d.cabana, 2.1, 2.4, 0);
    const teto = corM(0x9a8a4a, { roughness: 1, flatShading: true }); for (const s of [1, -1]) { const t = mesh(new T.BoxGeometry(4.8, 0.12, 2.4), teto, d.cabana, 0, 3.7, s * 0.95); t.rotation.x = s * 0.5; }
    for (let k = 0; k < 5; k++) mesh(new T.BoxGeometry(1, 0.08, 0.3), mad, d.cabana, 0, 0.3 * k + 0.1, 2.2 + (4 - k) * 0.3);
    mesh(new T.BoxGeometry(0.25, 0.35, 0.15), corM(0xc0392b, { roughness: 0.4 }), d.cabana, 0.9, 1.85, 1.0);
    const casco = new T.BoxGeometry(5.5, 0.5, 1.0, 20, 1, 4); const cp = casco.attributes.position; for (let i = 0; i < cp.count; i++) { const x = cp.getX(i) / 2.75; cp.setZ(i, cp.getZ(i) * (1 - x * x * 0.85)); if (cp.getY(i) < 0) cp.setZ(i, cp.getZ(i) * 0.6); } casco.computeVertexNormals();
    d.canoa = grupo(g, 28, 0.2, 7.2); mesh(casco, corM(0x6a4426, { roughness: 0.9 }), d.canoa);
    d.canoa2 = grupo(g, 0, 0.2, 0); mesh(casco, corM(0x6a4426, { roughness: 0.9 }), d.canoa2); d.canoa2.visible = false;
    // avião de busca (passa lá em cima) e estação Panguana (final)
    d.busca = criaAviao(g); d.busca.g.scale.setScalar(0.35); d.busca.g.position.set(-200, 80, 0); d.busca.trem.visible = false;
    d.estacao = grupo(g, -20, 0, -14); mesh(new T.BoxGeometry(6, 3, 4), mad, d.estacao, 0, 1.5, 0); const tt = mesh(new T.ConeGeometry(4.6, 2, 4), teto, d.estacao, 0, 4, 0); tt.rotation.y = Math.PI / 4;
    rotulo(d.estacao, "PANGUANA", 0, 6, 0, 1.2, "#4cd964"); d.estacao.visible = false;
    // luz: sol filtrado + neblina + feixes
    d.hemi = new T.HemisphereLight(0xcfe8b0, 0x2a2414, 1.1); g.add(d.hemi);
    d.sol = new T.DirectionalLight(0xfff0c0, 2.4); d.sol.position.set(-20, 60, 10); d.sol.target.position.set(0, 0, 0); g.add(d.sol); g.add(d.sol.target);
    d.sol.castShadow = true; d.sol.shadow.mapSize.set(2048, 2048); Object.assign(d.sol.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 120 });
    d.feixes = [];
    d.lua = new T.DirectionalLight(0x8aa8d8, 0); d.lua.position.set(10, 40, 20); g.add(d.lua);
    d.luzNoite = C.luzPonto(g, 0x9ab8e8, 0, 9, 2.5, 3.0, 8.5);
    d.poeira = C.poeira(g, [0, 3, 0], [30, 6, 30], 400, 0xf0ffd0);
    const n = 1500, pos = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = (C.hash(i) - 0.5) * 40, y = C.hash(i + 1) * 20, z = (C.hash(i + 2) - 0.5) * 40; pos.set([x, y, z, x - 0.05, y - 0.6, z], i * 6); }
    const cg = new T.BufferGeometry(); cg.setAttribute("position", new T.BufferAttribute(pos, 3)); d.chuva = new T.LineSegments(cg, new T.LineBasicMaterial({ color: 0xa0b8c8, transparent: true, opacity: 0.4 })); g.add(d.chuva); d.chuva.visible = false;
    d.nevoa = new T.FogExp2(0x2a4030, 0.028);
  }
  d.exposicao = { lima: 1.15, cabine: 1.35, cockpit: 1.45, ceu3d: 1.25, mapa: 1.25, selva3d: 1.5 }[nome];
  return d;
}

// ============================================================ BONECOS por cena (campo b3d: [{q, pose, x, y, z, ry, expr, olhos, fala}])
function bonecosDaCena(nome, d, g, t, c) {
  for (const b of Object.values(d.bonecos)) b.g.visible = false;
  for (const a of c.b3d || []) {
    const chave = a.q + (a.id || "");
    const B = d.bonecos[chave] || (d.bonecos[chave] = criaBoneco3D(g, a.q));
    B.g.visible = true;
    let x = a.x || 0, z = a.z || 0, y = a.y || 0;
    if (a.anda) { const k = C.clamp((t - c.ini) / (c.dur * 0.95)); x = C.lerp(a.anda.de[0], a.anda.para[0], k); z = C.lerp(a.anda.de[1], a.anda.para[1], k); }
    B.g.position.set(x, y, z); B.g.rotation.set(0, a.ry || 0, 0);
    let falaAtiva = false;
    if (a.fala) { const k = c.ws.findIndex((w) => /:$/.test(w.w)); const fs = k >= 0 ? c.ws.slice(k + 1) : c.ws; falaAtiva = fs.some((w) => t >= w.i && t < w.f); }
    animaBoneco(B, t + (a.x || 0), { ...a, pose: a.anda ? "anda" : a.pose, falaAtiva });
  }
}

// ============================================================ ANIMAÇÃO por quadro
export function anima(nome, d, g, t, info) {
  const { cena: c, tc, u } = info;
  bonecosDaCena(nome, d, g, t, c);
  let rel = 0; if (c.raio) { const f = (tc + 0.3) % 2.6; rel = Math.exp(-Math.pow((f - 0.4) / 0.25, 2)) * 0.6; if (c.raio === "forte") rel = Math.max(rel, Math.exp(-Math.pow((tc - 0.2) / 0.3, 2))); }
  if (d.relampago) d.relampago.intensity = rel * (nome === "ceu3d" ? 5000 : 30);
  info.flash(rel * 0.06);
  if (nome === "lima") {
    const av = c.aviao || {};
    animaAviao(d.aviao, t, { trem: true, motor: av.motor !== false });
    if (av.decola) { const k = C.clamp(tc / c.dur); const x = -50 + k * k * 900, y = 3.45 + Math.max(0, k - 0.55) ** 2 * 420; d.aviao.g.position.set(x, y, -60 + k * 0); d.aviao.g.position.z = -95 + Math.min(1, k * 4) * 95; d.aviao.g.rotation.z = Math.max(0, k - 0.5) * 0.35; d.aviao.trem.visible = k < 0.8; }
    else { d.aviao.g.position.set(-50, 3.45, -95); d.aviao.g.rotation.z = 0; }
    d.gente.forEach((p, i) => { const f = (t * 0.05 + p.userData.ph) % 1; p.position.set(p.userData.x0 + f * 25, 0, p.userData.z0 + f * 40); p.rotation.y = 0.6; p.position.y = Math.abs(Math.sin(t * 6 + i)) * 0.05; });
  }
  if (nome === "cabine") {
    const tormenta = c.ceu === "tempestade", tur = c.turbulencia ? 1 : 0;
    d.janelas.forEach((j) => j.material.color.setRGB(tormenta ? 0.23 + rel * 0.6 : 0.75, tormenta ? 0.23 + rel * 0.6 : 0.88, tormenta ? 0.33 + rel * 0.6 : 1.0));
    d.luzes.forEach((l, i) => { l.intensity = c.turbulencia ? 2.2 + Math.sin(t * 5 + i) * 0.6 : 3; });
    g.position.y = tur * (Math.sin(t * 11) * 0.03 + C.ruido(t * 7, 2) * 0.05); g.rotation.x = tur * C.ruido(t * 3, 4) * 0.04;
    d.passageiros.forEach((p, i) => { p.position.y = tur * Math.abs(Math.sin(t * 9 + i)) * 0.06; });
  }
  if (nome === "cockpit") {
    const tormenta = c.ceu === "tempestade";
    const cx = d.chuvaTx.userData.ctx; cx.fillStyle = tormenta ? (rel > 0.2 ? "#d8e0ff" : "#1a1c2a") : "#9cc4ea"; cx.fillRect(0, 0, 512, 256);
    if (!tormenta) { cx.fillStyle = "rgba(255,255,255,.8)"; for (let i = 0; i < 6; i++) { cx.beginPath(); cx.ellipse((i * 120 + t * 40) % 600 - 40, 150 + (i % 2) * 40, 70, 20, 0, 0, 7); cx.fill(); } }
    else { cx.strokeStyle = "rgba(200,210,240,.6)"; cx.lineWidth = 2; for (let i = 0; i < 90; i++) { const x = C.hash(i) * 512, y = ((C.hash(i + 1) * 256 + t * 600) % 300) - 30; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + 6, y + 24); cx.stroke(); } }
    d.chuvaTx.needsUpdate = true;
    g.position.y = c.turbulencia ? Math.sin(t * 12) * 0.03 + C.ruido(t * 6, 3) * 0.05 : 0;
  }
  if (nome === "ceu3d") {
    const tormenta = c.ceu === "tempestade" || c.queda;
    d.ceuDia.visible = !tormenta; d.ceuNoite.visible = tormenta; d.nuvensDia.forEach((n) => (n.visible = !tormenta && !c.queda)); d.tempestade.visible = tormenta && !c.queda;
    d.hemi.intensity = tormenta ? 0.7 : 1.5; d.sol.intensity = tormenta ? 0.4 : 2.8;
    info.nevoa(tormenta ? 0x2a2440 : 0xa8c0d8, tormenta ? 0.0009 : 0.00012);
    info.fundo(tormenta ? 0x1a1430 : 0x6fa0d0);
    d.chuva.visible = tormenta; if (tormenta) { d.chuva.position.copy(info.camLocal); d.chuva.position.y -= ((t * 60) % 30); }
    const av = c.aviao || {};
    d.aviao.g.visible = !c.queda;
    if (!c.queda) {
      const k = C.clamp(tc / c.dur), vel = 160;
      d.aviao.g.position.set(k * 10, (av.sobe ? -20 + k * 30 : 0) + (c.turbulencia ? C.ruido(t * 3, 1) * 2 : 0), 0);
      d.nuvensG.position.x = -((t * vel) % 1800) + 600; d.chao.material.map.offset.x = t * 0.004;
      d.aviao.g.rotation.set(c.turbulencia ? C.ruido(t * 4, 2) * 0.15 : 0, 0, (av.sobe ? 0.12 : 0) + (c.turbulencia ? C.ruido(t * 3.3, 5) * 0.1 : 0));
      animaAviao(d.aviao, t, { trem: false, quebra: av.quebra ? C.clamp((tc - (av.quebra_aos || 0)) / (c.dur * 0.9)) : undefined });
    }
    d.raio.visible = !!c.raio && rel > 0.2; if (d.raio.visible) { d.raio.position.copy(d.aviao.g.position).add(new T.Vector3(6, 120, 14)); d.relampago.position.copy(d.raio.position); }
    // queda: a fileira de poltronas gira e as nuvens sobem
    d.fileira.visible = !!c.queda; d.nuvensQueda.forEach((n) => (n.visible = !!c.queda));
    if (c.queda) {
      d.fileira.position.set(0, 0, 0); d.fileira.rotation.set(Math.sin(t * 0.9) * 0.4, t * 0.8, Math.cos(t * 0.7) * 0.3);
      const B = d.bonecos.juliane; if (B) { B.g.position.copy(d.fileira.position); B.g.rotation.copy(d.fileira.rotation); }
      d.nuvensQueda.forEach((n) => { n.position.set(n.userData.x, ((n.userData.y0 + t * 16) % 200) - 100, n.userData.z); });
      d.chao.position.y = -3000 + Math.min(2950, (c.queda_desce || 0) * C.clamp(tc / c.dur));
    } else d.chao.position.y = -3000;
  }
  if (nome === "mapa") animaMapa(d, t, c, tc);
  if (nome === "selva3d") {
    const noite = !!c.noite;
    d.hemi.intensity = noite ? 1.0 : 1.7; d.sol.intensity = noite ? 0 : 2.8; d.lua.intensity = noite ? 2.6 : 0; d.luzNoite.intensity = noite ? 14 : 0; d.feixes.forEach((f) => (f.visible = !noite)); d.chuva.visible = noite || !!c.chuva;
    if (d.chuva.visible) { d.chuva.position.copy(info.camLocal); d.chuva.position.y = -((t * 18) % 10); }
    info.nevoa(noite ? 0x1c2c3a : 0x3a5a40, noite ? 0.035 : 0.022); info.fundo(noite ? 0x05080a : 0x1a3020);
    d.aguaTx.offset.x = -t * 0.04;
    d.poltrona1.visible = !!c.poltrona1; d.poltrona4.visible = !!c.poltrona4; d.balas.visible = !!c.balas; d.estacao.visible = !!c.estacao;
    d.cabana.visible = !!c.cabana; d.canoa.visible = !!c.cabana;
    d.canoa2.visible = !!c.canoa; if (c.canoa) { const k = C.clamp(tc / c.dur); const p = d.rioCurva.getPointAt(0.55 + k * 0.25), tg = d.rioCurva.getTangentAt(0.55 + k * 0.25); d.canoa2.position.set(p.x, 0.25 + Math.sin(t * 2) * 0.03, p.z); d.canoa2.rotation.y = Math.atan2(-tg.z, tg.x); }
    d.busca.g.visible = !!c.busca; if (c.busca) { const k = C.clamp(tc / c.dur); d.busca.g.position.set(-90 + k * 180, 45, -10 + k * 15); animaAviao(d.busca, t, { trem: false }); }
    C.animaPoeira(d.poeira, t);
  }
}

// ============================================================ CÂMERAS (coordenadas de cada set)
export const CAMS = {
  // aeroporto de Lima (avião parado em x -50 z -95; pista em z 0)
  li_longe: { de: [300, 160, 420], para: [120, 60, 160], alvoDe: [0, 40, -300], alvo: [-50, 6, -95], fov: 50, ordem: true, sem_afasta: true, pan: 0, curva: "sai" },
  li_terminal: { de: [-40, 6, -120], para: [-60, 5, -128], alvo: [-80, 6, -170], fov: 46, pan: 0.3 },
  li_gente: { de: [-62, 1.8, -128], para: [-66, 1.7, -134], alvo: [-78, 1.4, -150], fov: 44, pan: 0.2 },
  li_aviao_volta: { de: [10, 8, -40], para: [-10, 10, -150], alvo: [-50, 3, -95], fov: 44, pan: 0.6 },
  li_aviao_frente: { de: [-10, 4, -82], para: [-16, 3.5, -86], alvo: [-50, 3.4, -95], fov: 42, pan: 0.3 },
  li_motor: { de: [-40, 3.5, -78], para: [-42, 3.2, -80], alvo: [-47, 2.5, -88], fov: 42, pan: 0.15 },
  li_decola: { de: [40, 7, 60], para: [330, 16, 80], alvoDe: [-45, 4, -60], alvo: [560, 55, 0], fov: 46, ordem: true, sem_afasta: true, pan: 0.2 },
  // cabine (fileira 19 em x ≈ 5.7; Juliane z 1.33, mãe z 0.95)
  cb_corredor: { de: [11.5, 0.6, 0], para: [10.5, 0.5, 0], alvo: [-6, 0.2, 0], fov: 55, pan: 0.15 },
  cb_juliane: { de: [7.3, 0.45, 0.45], para: [7.0, 0.4, 0.7], alvo: [5.75, 0.05, 1.25], fov: 42, pan: 0.1 },
  cb_mae: { de: [7.3, 0.45, 0.1], para: [7.0, 0.4, 0.35], alvo: [5.75, 0.05, 0.95], fov: 42, pan: 0.1 },
  cb_duas: { de: [7.8, 0.6, -0.1], para: [7.4, 0.52, 0.15], alvo: [5.75, 0.0, 1.15], fov: 46, pan: 0.14 },
  cb_janela: { de: [6.3, 0.38, 0.85], para: [6.15, 0.33, 1.0], alvo: [5.85, 0.2, 1.62], fov: 44, pan: 0.06 },
  cb_maos: { de: [6.35, 0.05, 0.75], para: [6.2, 0.0, 0.9], alvo: [5.85, -0.4, 1.12], fov: 40, pan: 0.08 },
  cb_tras: { de: [-6, 0.7, 0], para: [-4, 0.6, 0], alvo: [10, 0.2, 0], fov: 55, pan: 0.2 },
  // cockpit
  ck_pilotos: { de: [0, 0.95, 1.7], para: [0, 0.85, 1.3], alvo: [0, 0.7, -1.2], fov: 52, pan: 0.15 },
  ck_rosto: { de: [0.15, 0.85, -0.85], para: [0.3, 0.8, -0.72], alvo: [0.55, 0.45, 0.3], fov: 50, pan: 0.1 },
  sv_pai: { de: [-17.3, 1.3, -9.2], para: [-17.7, 1.25, -10.0], alvo: [-18.5, 1.1, -11.8], fov: 40, pan: 0.1 },
  ck_painel: { de: [0.4, 0.75, 0.2], para: [0.2, 0.7, -0.2], alvo: [0, 0.4, -1.1], fov: 44, pan: 0.1 },
  ck_parabrisa: { de: [0, 1.0, 0.6], para: [0, 1.05, 0.2], alvo: [0, 1.15, -1.4], fov: 50, pan: 0.1 },
  // céu (avião anda em +x a partir de x0)
  ce_sobe: { de: [-80, -20, 90], para: [-30, 10, 70], alvo: [20, 10, 0], fov: 46, pan: 0.4 },
  ce_lado: { de: [-20, 15, 80], para: [30, 12, 70], alvo: [5, 0, 0], fov: 40, pan: 0.4 },
  ce_cima: { de: [-40, 120, 40], para: [40, 110, 30], alvo: [5, 0, 0], fov: 46, pan: 0.3 },
  ce_frente_tempestade: { de: [-60, 15, 25], para: [-30, 12, 18], alvo: [700, 150, 0], fov: 55, pan: 0.3 },
  ce_asa: { de: [-6, 8, 30], para: [4, 6, 24], alvo: [10, -1, 8], fov: 44, tremor: 3, pan: 0.3 },
  ce_quebra: { de: [-40, 20, 60], para: [-10, 15, 50], alvo: [25, -5, 5], fov: 48, tremor: 3, pan: 0.4 },
  ce_queda: { de: [3, -6, 3], para: [2, -4, 2.2], alvo: [0, 0.6, 0], fov: 55, tremor: 2.5, pan: 0.3 },
  ce_queda_cima: { de: [2.5, 5, 2], para: [1.5, 3.8, 1.5], alvo: [0, 0.6, 0], fov: 52, tremor: 2, pan: 0.3 },
  ce_queda_longe: { de: [14, 2, 16], para: [9, 1, 11], alvo: [0, 0.5, 0], fov: 48, pan: 0.3 },
  // mapa (Lima ≈ x -2, z 2.5; Pucallpa ≈ x 0.45, z -1.1)
  mp_peru: { de: [-2, 22, 14], para: [-1, 16, 9], alvo: [-1, 0, 0], fov: 46, ordem: true, pan: 0.2 },
  mp_rota: { de: [-6.5, 7.5, 7.5], para: [-1.5, 4.0, 3.2], alvo: [-0.6, 0.3, 0.6], fov: 46, ordem: true, pan: 0.5 },
  mp_andes: { de: [-5.5, 2.0, 5.0], para: [-1.2, 2.8, 2.6], alvo: [0, 0.6, 0], fov: 46, ordem: true, pan: 0.5 },
  mp_queda: { de: [1.8, 3.6, 2.6], para: [0.9, 2.6, 1.6], alvo: [0.1, 0.2, -0.2], fov: 44, ordem: true, pan: 0.2 },
  mp_selva: { de: [3, 1.3, 2.5], para: [1.8, 1.0, 1.5], alvo: [0.2, 0.2, -0.3], fov: 44, pan: 0.3 },
  // selva (Juliane perto de 0,0; rio em z ≈ 4; cabana x 30)
  sv_alto: { de: [8, 26, 14], para: [3, 18, 8], alvo: [0, 0, 0], fov: 48, ordem: true, pan: 0.3 },
  sv_acorda: { de: [2.6, 1.4, 1.8], para: [2.1, 1.2, 1.2], alvo: [0.6, 0.5, -0.6], fov: 44, pan: 0.12 },
  sv_rosto: { de: [1.6, 1.0, 1.0], para: [1.45, 0.95, 0.75], alvo: [0.8, 0.75, -0.4], fov: 40, pan: 0.08 },
  sv_pe: { de: [1.8, 0.45, 0.8], para: [1.6, 0.4, 0.5], alvo: [0.8, 0.15, -0.3], fov: 44, pan: 0.1 },
  sv_chama: { de: [3, 2.2, 5], para: [2, 1.8, 3.6], alvo: [0, 1.2, 0], fov: 46, pan: 0.2 },
  sv_balas: { de: [1.2, 0.6, 0.3], para: [1.0, 0.45, 0.05], alvo: [0.8, 0.0, -0.4], fov: 40, pan: 0.06 },
  sv_rio: { de: [-6, 2.0, 0], para: [-2, 1.6, 0.5], alvo: [2, 0.4, 4], fov: 48, pan: 0.3 },
  sv_rio_anda: { de: [-4, 1.4, 8], para: [2, 1.3, 8.5], alvo: [2, 0.7, 5], fov: 46, pan: 0.3 },
  sv_rio_frente: { de: [9, 1.1, 6], para: [7, 1.0, 5.5], alvo: [0, 0.8, 4.5], fov: 44, pan: 0.2 },
  sv_copa: { de: [2, 1.0, 6.5], para: [1.6, 1.2, 6.2], alvo: [0, 30, 0], fov: 60, pan: 0.2 },
  sv_poltronas4: { de: [-10, 2.2, 10], para: [-11.5, 1.8, 8.5], alvo: [-14, 0.4, 6], fov: 46, pan: 0.2 },
  sv_noite: { de: [4.6, 2.3, 10.8], para: [3.7, 1.9, 9.8], alvo: [1.5, 0.4, 7.0], fov: 46, pan: 0.2 },
  sv_braco: { de: [0.9, 1.05, 8.3], para: [0.7, 1.0, 7.9], alvo: [0, 0.75, 7.0], fov: 40, pan: 0.08 },
  sv_cabana: { de: [18, 3, 12], para: [22, 2.6, 10], alvo: [30, 1.8, 2.5], fov: 46, ordem: true, pan: 0.3 },
  sv_cabana_perto: { de: [31.6, 1.2, 7.6], para: [31.3, 1.1, 7.1], alvo: [30, 0.7, 5.3], fov: 42, pan: 0.12 },
  sv_madeireiros: { de: [32.4, 1.7, 4.8], para: [32.0, 1.6, 5.3], alvo: [28.7, 1.0, 6.9], fov: 48, pan: 0.15 },
  sv_canoa: { de: [10, 6, 16], para: [16, 5, 14], alvo: [14, 0.3, 4], fov: 48, pan: 0.3 },
  sv_estacao: { de: [-8, 3.2, 0], para: [-13, 2.2, -5], alvo: [-20, 2, -14], fov: 46, ordem: true, pan: 0.4 },
  sv_adulta: { de: [-17.5, 1.3, -9.5], para: [-17.8, 1.25, -10.2], alvo: [-18.5, 1.15, -11.8], fov: 40, pan: 0.1 },
};
