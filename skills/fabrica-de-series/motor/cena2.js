// Motor 3D v2 — mundo mais trabalhado (casa, corredor, igreja), personagens 2D estilo série, desfoque de profundidade,
// brilho nas luzes, feixes de luz, poeira no ar, letreiros no estilo dos Shorts de série. Usado por motor3d/render.js --pagina cena2.html
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { desenha, mao as desenhaMao, ELENCO, CW, CH } from "/motor3d/personagem2.js";
import { criaBoneco } from "/motor3d/boneco.js";

const W = 1080, H = 1920;
const PASTA = "/" + new URLSearchParams(location.search).get("v");
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function ruido(t, s = 0) { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return lerp(hash(i + s * 97), hash(i + 1 + s * 97), u) * 2 - 1; }
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------- linha do tempo
const rot = await (await fetch(PASTA + "/roteiro.json")).json();
const pal = await (await fetch(PASTA + "/voz/palavras.json")).json();
let kk = 0;
const cenas = rot.cenas.map((c, i) => { const n = c.fala.trim().split(/\s+/).length; const ws = pal.slice(kk, kk + n); kk += n; return { ...c, i, ws }; });
cenas.forEach((c, i) => { c.ini = i === 0 ? 0 : c.ws[0].i - 0.07; });
cenas.forEach((c, i) => { c.t1 = i < cenas.length - 1 ? cenas[i + 1].ini : c.ws[c.ws.length - 1].f + 3.2; c.dur = c.t1 - c.ini; });
// sub-plano marcado pela PALAVRA da voz ("palavra") ou logo depois da fala ("apos_fala": s); cronômetro de cena que zera numa palavra
const _limpa = (x) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[.,:!?]/g, "");
const _palavra = (c, p) => c.ws.find((w) => _limpa(w.w).startsWith(_limpa(p)));
cenas.forEach((c) => {
  (c.sub || []).forEach((sb) => {
    if (sb.palavra) { const w = _palavra(c, sb.palavra); if (w) sb.aos = Math.max(0.05, w.i - c.ini - 0.06); }
    if (sb.apos_fala !== undefined) sb.aos = c.ws[c.ws.length - 1].f - c.ini + sb.apos_fala;
  });
  if (c.sub) c.sub.sort((a, b) => a.aos - b.aos);
  if (c.crono_cena && c.crono_cena.ate_palavra) { const w = _palavra(c, c.crono_cena.ate_palavra); if (w) c.crono_cena.taxa = c.crono_cena.de / Math.max(0.3, w.i - c.ini - (c.crono_cena.aos || 0)); }
  if (c.conta && c.conta.palavra) { const w = _palavra(c, c.conta.palavra); if (w) c.conta.aos = w.i - c.ini; }
});
const DURACAO = cenas[cenas.length - 1].t1;
const cenaEm = (t) => { for (let i = cenas.length - 1; i >= 0; i--) if (t >= cenas[i].ini) return cenas[i]; return cenas[0]; };
const acha = (f) => cenas.findIndex(f);
function estadoAte(t, campo) { let v = null; for (const c of cenas) { if (c.ini > t) break; if (c[campo] !== undefined) v = c[campo]; } return v; }

// ---------------- renderer + pós
const canvas = document.getElementById("gl");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.02, 200);
scene.add(camera);
const composer = new EffectComposer(renderer);
composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 2.0, aperture: 0.006, maxblur: 0.009 });
composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.5, 0.6, 0.9);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------------- ajudantes
const mats = {};
function M(cor, o = {}) { const k = cor + JSON.stringify(o); return mats[k] || (mats[k] = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, metalness: 0, ...o })); }
function malha(geo, mat, pai, x = 0, y = 0, z = 0, sombra = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; pai.add(m); return m; }
const caixa = (w, h, d, mat, pai, x, y, z, s = true) => malha(new THREE.BoxGeometry(w, h, d), mat, pai, x, y, z, s);
const cil = (rt, rb, h, mat, pai, x, y, z, seg = 14) => malha(new THREE.CylinderGeometry(rt, rb, h, seg), mat, pai, x, y, z);
function plano(w, h, mat, pai, x, y, z, ry = 0, rx = 0) { const m = malha(new THREE.PlaneGeometry(w, h), mat, pai, x, y, z, false); m.rotation.set(rx, ry, 0); return m; }
function textura(w, h, desenha) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const ctx = c.getContext("2d"); desenha(ctx, w, h);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; tx.userData = { ctx }; return tx;
}
const rep = (tx, a, b) => { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(a, b); return tx; };
function recorte(tx, w, h, pai, emissao = 0.28) {
  const mat = new THREE.MeshStandardMaterial({ map: tx, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: emissao });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.castShadow = true;
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tx, alphaTest: 0.5 });
  m.customDistanceMaterial = new THREE.MeshDistanceMaterial({ map: tx, alphaTest: 0.5 });
  pai.add(m); return m;
}
const gradTx = textura(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(255,255,255,0.9)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h); });
function feixe(pai, de, para, larg, cor, opac = 0.13) { // feixe de luz (janela → chão)
  const a = V(...de), b = V(...para), comp = a.distanceTo(b);
  const geo = new THREE.CylinderGeometry(larg * 0.6, larg, comp, 4, 1, true);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: cor, map: gradTx, transparent: true, opacity: opac, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.position.copy(a.clone().add(b).multiplyScalar(0.5)); m.lookAt(b); m.rotateX(Math.PI / 2); m.rotateY(Math.PI / 4);
  pai.add(m); return m;
}
const pontoTx = textura(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
function poeira(pai, centro, tam, n, cor) {
  const pos = new Float32Array(n * 3); const base = [];
  for (let i = 0; i < n; i++) base.push([centro[0] + (hash(i) - 0.5) * tam[0], centro[1] + (hash(i + 3) - 0.5) * tam[1], centro[2] + (hash(i + 7) - 0.5) * tam[2]]);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: cor, size: 0.012, map: pontoTx, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
  p.userData = { base, pos, g, n }; p.frustumCulled = false; pai.add(p); return p;
}
function animaPoeira(p, t) { const { base, pos, g, n } = p.userData; for (let i = 0; i < n; i++) { const b = base[i]; pos[i * 3] = b[0] + Math.sin(t * 0.3 + i) * 0.08; pos[i * 3 + 1] = b[1] + Math.sin(t * 0.21 + i * 1.7) * 0.1; pos[i * 3 + 2] = b[2] + Math.cos(t * 0.25 + i) * 0.08; } g.attributes.position.needsUpdate = true; }
function luzPonto(pai, cor, int, dist, x, y, z, sombra = false) { const l = new THREE.PointLight(cor, int, dist, 2); l.position.set(x, y, z); if (sombra) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.003; l.shadow.radius = 5; } pai.add(l); return l; }
function quadroParede(pai, x, y, z, ry, w, h, desenhar) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; pai.add(g);
  caixa(w + 0.06, h + 0.06, 0.03, M(0x3b2b20), g, 0, 0, 0);
  plano(w, h, new THREE.MeshStandardMaterial({ map: textura(256, Math.round(256 * h / w), desenhar), roughness: 0.6 }), g, 0, 0, 0.017);
  return g;
}
function planta(pai, x, z, esc = 1) {
  cil(0.12 * esc, 0.09 * esc, 0.22 * esc, M(0x8a4f36), pai, x, 0.11 * esc, z);
  for (let i = 0; i < 9; i++) { const f = malha(new THREE.ConeGeometry(0.06 * esc, 0.42 * esc, 4), M(i % 2 ? 0x4c6e42 : 0x5d8350), pai, x + Math.sin(i * 2.4) * 0.07 * esc, 0.42 * esc, z + Math.cos(i * 2.4) * 0.07 * esc); f.rotation.set(Math.sin(i) * 0.5, i, Math.cos(i * 1.3) * 0.5); }
}

// ---------------- texturas
const madeira = rep(textura(512, 512, (c, w, h) => { for (let i = 0; i < 8; i++) { const v = 82 + hash(i) * 20; c.fillStyle = `rgb(${v + 38},${v + 12},${v - 14})`; c.fillRect(0, i * 64, w, 64); c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(0, i * 64, w, 3); c.fillRect((hash(i + 9) * w) | 0, i * 64, 3, 64); }
  for (let k = 0; k < 500; k++) { c.fillStyle = `rgba(0,0,0,${hash(k) * 0.07})`; c.fillRect(hash(k + 1) * w, hash(k + 2) * h, 70 * hash(k + 3), 2); } }), 3, 3);
const ladrilho = rep(textura(256, 256, (c, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? "#b8ab93" : "#d8ccb2"; c.fillRect(i * 64, j * 64, 64, 64); c.strokeStyle = "rgba(90,70,50,.35)"; c.strokeRect(i * 64, j * 64, 64, 64);
  c.fillStyle = "rgba(160,90,60,.35)"; c.beginPath(); c.moveTo(i * 64 + 32, j * 64 + 8); c.lineTo(i * 64 + 56, j * 64 + 32); c.lineTo(i * 64 + 32, j * 64 + 56); c.lineTo(i * 64 + 8, j * 64 + 32); c.fill(); } }), 6, 6);
const parede = (cor, lista) => rep(textura(256, 256, (c, w, h) => { c.fillStyle = cor; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { c.fillStyle = lista; c.fillRect(x, 0, 10, h); } }), 5, 3);
const azulejo = rep(textura(256, 256, (c, w, h) => { c.fillStyle = "#cfd8d4"; c.fillRect(0, 0, w, h); c.strokeStyle = "#9eaaa6"; c.lineWidth = 3; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 32); c.lineTo(w, i * 32); c.stroke(); } }), 4, 2);
const tapete = textura(256, 256, (c, w, h) => { c.fillStyle = "#7d3f38"; c.fillRect(0, 0, w, h); c.strokeStyle = "#cfa064"; c.lineWidth = 8; c.strokeRect(14, 14, w - 28, h - 28); c.lineWidth = 3; c.strokeRect(34, 34, w - 68, h - 68); });

// =====================================================================================
//  SETS
// =====================================================================================
const SETS = {};
function novoSet(nome, ox) { const g = new THREE.Group(); g.position.set(ox, 0, 0); scene.add(g); SETS[nome] = { g, d: {} }; return SETS[nome]; }

// ---------- CASA (cozinha + entrada) — fim de tarde
{
  const { g, d } = novoSet("casa", 0);
  const piso = plano(6.4, 5.4, new THREE.MeshStandardMaterial({ map: ladrilho, roughness: 0.55 }), g, 0, 0, 0, 0, -Math.PI / 2); piso.receiveShadow = true;
  plano(6.4, 5.4, M(0xe6dccb), g, 0, 2.7, 0, 0, Math.PI / 2).receiveShadow = true;
  const mP = new THREE.MeshStandardMaterial({ map: parede("#c9b28f", "rgba(255,255,255,.05)"), roughness: 0.95 });
  // parede do fundo com janela (janela x -1.75..-0.65, y 1.15..2.05)
  const pf = (w, h, x, y) => caixa(w, h, 0.1, mP, g, x, y, -2.75);
  pf(1.45, 2.7, -2.48, 1.35); pf(3.85, 2.7, 1.28, 1.35); pf(1.1, 1.15, -1.2, 0.575); pf(1.1, 0.65, -1.2, 2.375);
  plano(5.4, 2.7, mP, g, -3.2, 1.35, 0, Math.PI / 2).receiveShadow = true;
  // parede direita com porta (porta z 0.35..1.25, y 0..2.05)
  const pd = (w, h, z, y) => caixa(0.1, h, w, mP, g, 3.2, y, z);
  pd(3.1, 2.7, -1.2, 1.35); pd(1.4, 2.7, 1.95, 1.35); pd(0.9, 0.65, 0.8, 2.375);
  plano(6.4, 2.7, mP, g, 0, 1.35, 2.7, Math.PI).receiveShadow = true;
  // rodapé
  caixa(6.4, 0.1, 0.02, M(0x6b4a35), g, 0, 0.05, -2.69); caixa(0.02, 0.1, 5.4, M(0x6b4a35), g, -3.14, 0.05, 0);
  // janela + céu do pôr do sol
  const ceu = textura(1024, 640, (c, w, h) => { const gg = c.createLinearGradient(0, 0, 0, h); gg.addColorStop(0, "#5b6f9e"); gg.addColorStop(0.5, "#e59a6b"); gg.addColorStop(0.75, "#f6c784"); gg.addColorStop(1, "#c2735a"); c.fillStyle = gg; c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(255,220,180,.5)"; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(120 + i * 170, 120 + (i % 2) * 40, 120, 26, 0, 0, 7); c.fill(); }
    c.fillStyle = "#ffe7b0"; c.beginPath(); c.arc(620, 420, 46, 0, 7); c.fill();
    for (let i = 0; i < 12; i++) { const x = i * 90, hh = 140 + hash(i) * 160; c.fillStyle = "#6b4a52"; c.fillRect(x, h - hh, 82, hh); c.fillStyle = "#4e3640"; c.beginPath(); c.moveTo(x - 6, h - hh); c.lineTo(x + 41, h - hh - 40); c.lineTo(x + 88, h - hh); c.fill();
      c.fillStyle = "#ffcf7a"; for (let j = 0; j < 3; j++) if (hash(i * 5 + j) > 0.55) c.fillRect(x + 14 + j * 22, h - hh + 30, 12, 16); } });
  plano(4.5, 2.8, new THREE.MeshBasicMaterial({ map: ceu }), g, -1.2, 1.7, -4.2);
  const mol = M(0xf1ebe0);
  caixa(1.16, 0.06, 0.12, mol, g, -1.2, 1.13, -2.72); caixa(1.16, 0.06, 0.12, mol, g, -1.2, 2.07, -2.72);
  caixa(0.06, 0.96, 0.12, mol, g, -1.77, 1.6, -2.72); caixa(0.06, 0.96, 0.12, mol, g, -0.63, 1.6, -2.72); caixa(0.04, 0.9, 0.06, mol, g, -1.2, 1.6, -2.72);
  // bancada + pia + armários
  const mArm = M(0x5e7f73), mTampo = M(0xd9d2c3, { roughness: 0.4 });
  caixa(3.3, 0.86, 0.6, mArm, g, -1.25, 0.43, -2.42); caixa(3.36, 0.06, 0.66, mTampo, g, -1.25, 0.89, -2.42);
  for (let i = 0; i < 5; i++) { caixa(0.02, 0.7, 0.01, M(0x3f5a50), g, -2.75 + i * 0.66, 0.45, -2.115); malha(new THREE.SphereGeometry(0.018, 6, 4), M(0xc9a24e), g, -2.5 + i * 0.66, 0.7, -2.1); }
  caixa(0.62, 0.05, 0.44, M(0xc3cbd0, { roughness: 0.25, metalness: 0.35 }), g, -1.2, 0.905, -2.42); // cuba
  luzPonto(g, 0xffd2a0, 1.8, 2.5, -1.2, 1.75, -2.2);
  caixa(0.56, 0.02, 0.38, M(0x9aa5ab, { roughness: 0.12, metalness: 0.3 }), g, -1.2, 0.92, -2.42);
  cil(0.018, 0.018, 0.32, M(0xb8bfc4, { metalness: 0.8, roughness: 0.2 }), g, -1.2, 1.07, -2.62);
  const bica = cil(0.015, 0.015, 0.2, M(0xb8bfc4, { metalness: 0.8, roughness: 0.2 }), g, -1.2, 1.22, -2.53); bica.rotation.x = Math.PI / 2;
  d.gota = malha(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, roughness: 0.05, transparent: true, opacity: 0.85, emissive: 0x4477aa, emissiveIntensity: 0.4 }), g, -1.2, 1.2, -2.44, false);
  const poca = plano(0.4, 0.22, new THREE.MeshStandardMaterial({ color: 0x9bb3c0, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.55 }), g, -0.75, 0.925, -2.3, 0, -Math.PI / 2);
  // armários de cima
  for (const x of [-2.4, 0.2]) { caixa(1.0, 0.7, 0.36, mArm, g, x, 1.95, -2.55); caixa(0.02, 0.6, 0.01, M(0x3f5a50), g, x, 1.95, -2.365); }
  // prateleira com potes e canecas
  caixa(0.9, 0.04, 0.22, M(0x6b4a35), g, -1.2, 2.25, -2.6);
  for (let i = 0; i < 5; i++) cil(0.045, 0.045, 0.12, M([0xc96f4a, 0xe3c46b, 0x6c8fa8, 0xd2d2c8, 0x8d6a9c][i]), g, -1.55 + i * 0.17, 2.33, -2.6, 10);
  d.escovas = new THREE.Group(); d.escovas.position.set(-0.72, 0.92, -2.55); g.add(d.escovas); d.escovas.visible = false;
  cil(0.04, 0.035, 0.11, M(0xf2efe8, { roughness: 0.3 }), d.escovas, 0, 0.055, 0, 16);
  for (const [cor, ang] of [[0xe86aa0, 0.22], [0x3d7fd9, -0.2]]) { const e = new THREE.Group(); e.position.set(0, 0.06, 0); e.rotation.z = ang; d.escovas.add(e);
    cil(0.007, 0.007, 0.19, M(cor, { roughness: 0.4 }), e, 0, 0.1, 0, 8); caixa(0.014, 0.035, 0.012, M(0xffffff), e, 0.0, 0.18, 0.009); }
  // escorredor com pratos, panela no fogão
  caixa(0.5, 0.04, 0.3, M(0xb8bfc4, { metalness: 0.6 }), g, -0.35, 0.94, -2.42);
  for (let i = 0; i < 5; i++) { const p = cil(0.12, 0.12, 0.012, M(0xf2efe8), g, -0.5 + i * 0.07, 1.05, -2.42, 18); p.rotation.z = Math.PI / 2 - 0.15; }
  caixa(0.62, 0.05, 0.5, M(0x2b2d31), g, -2.35, 0.925, -2.42);
  cil(0.15, 0.15, 0.16, M(0x3d3f45, { metalness: 0.5, roughness: 0.3 }), g, -2.45, 1.03, -2.45);
  // geladeira com bilhetes
  d.geladeira = caixa(0.78, 1.86, 0.72, M(0xe8e6df, { roughness: 0.35 }), g, 0.85, 0.93, -2.36);
  caixa(0.02, 0.5, 0.02, M(0xa0a0a0, { metalness: 0.7 }), g, 0.52, 1.35, -1.99);
  for (let i = 0; i < 5; i++) plano(0.1, 0.1, M([0xf7e27a, 0xf2a2a2, 0xa8d8a8, 0x9ecbf0, 0xffd1a0][i]), g, 0.7 + (i % 3) * 0.14, 1.5 + Math.floor(i / 3) * 0.16, -1.995, 0, 0).rotation.z = (hash(i) - 0.5) * 0.4;
  quadroParede(g, 1.0, 1.15, -1.99, 0, 0.14, 0.1, (c, w, h) => { c.fillStyle = "#e9d7b9"; c.fillRect(0, 0, w, h); c.fillStyle = "#8c5b3f"; c.beginPath(); c.arc(90, 90, 40, 0, 7); c.fill(); c.fillStyle = "#b9805c"; c.beginPath(); c.arc(170, 90, 40, 0, 7); c.fill(); });
  // toalha no chão (amassada)
  const gt = new THREE.PlaneGeometry(0.55, 0.4, 10, 8); const pt = gt.attributes.position;
  for (let i = 0; i < pt.count; i++) pt.setZ(i, 0.03 * Math.sin(pt.getX(i) * 18) * Math.cos(pt.getY(i) * 14) + 0.02);
  gt.computeVertexNormals();
  d.toalha = malha(gt, M(0xc0583e, { side: THREE.DoubleSide }), g, -0.85, 0.01, -1.75, true); d.toalha.rotation.set(-Math.PI / 2, 0, 0.5);
  // mesa redonda + cadeiras + luminária pendente
  cil(0.55, 0.55, 0.04, M(0x7a5236, { roughness: 0.5 }), g, 0.2, 0.76, -0.4, 28); cil(0.05, 0.1, 0.74, M(0x5a3d28), g, 0.2, 0.37, -0.4);
  for (const [x, z, r] of [[-0.45, -0.4, Math.PI / 2], [0.85, -0.4, -Math.PI / 2]]) { const cad = new THREE.Group(); cad.position.set(x, 0, z); cad.rotation.y = r; g.add(cad); caixa(0.42, 0.04, 0.42, M(0x8a5a3a), cad, 0, 0.46, 0); caixa(0.42, 0.5, 0.04, M(0x8a5a3a), cad, 0, 0.72, -0.2); for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) caixa(0.03, 0.46, 0.03, M(0x6a4428), cad, a, 0.23, b); }
  cil(0.004, 0.004, 0.75, M(0x222222), g, 0.2, 2.33, -0.4);
  d.cupula = malha(new THREE.ConeGeometry(0.22, 0.22, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xd99b3a, side: THREE.DoubleSide, emissive: 0xffb060, emissiveIntensity: 0.25 }), g, 0.2, 1.85, -0.4);
  malha(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff2c8 }), g, 0.2, 1.76, -0.4, false);
  d.pendente = luzPonto(g, 0xffb46a, 3.2, 6, 0.2, 1.72, -0.4, true);
  // fruteira e copos na mesa
  cil(0.12, 0.07, 0.06, M(0xd2d2c8), g, 0.25, 0.81, -0.35); for (let i = 0; i < 4; i++) malha(new THREE.SphereGeometry(0.04, 8, 6), M([0xd6452f, 0xe3b23c, 0x7bb04a, 0xd6452f][i]), g, 0.2 + Math.sin(i * 1.6) * 0.05, 0.86, -0.35 + Math.cos(i * 1.6) * 0.05);
  // sofá e entrada
  const sof = new THREE.Group(); sof.position.set(-2.55, 0, 1.0); sof.rotation.y = Math.PI / 2; g.add(sof);
  caixa(1.9, 0.42, 0.85, M(0x6d7f99), sof, 0, 0.21, 0); caixa(1.9, 0.55, 0.22, M(0x63748c), sof, 0, 0.62, -0.32); caixa(0.2, 0.62, 0.85, M(0x63748c), sof, -0.95, 0.4, 0); caixa(0.2, 0.62, 0.85, M(0x63748c), sof, 0.95, 0.4, 0);
  for (const x of [-0.5, 0.45]) { const a = caixa(0.36, 0.34, 0.1, M(x < 0 ? 0xd28d4a : 0xb8545e), sof, x, 0.62, -0.18); a.rotation.x = -0.2; }
  const tp = plano(1.8, 1.3, new THREE.MeshStandardMaterial({ map: tapete }), g, -1.6, 0.006, 1.0, 0, -Math.PI / 2); tp.receiveShadow = true;
  planta(g, -2.85, -0.3, 1.4); planta(g, 2.85, -2.2, 1.2);
  quadroParede(g, -3.14, 1.6, 1.0, Math.PI / 2, 0.8, 0.55, (c, w, h) => { const gg = c.createLinearGradient(0, 0, 0, h); gg.addColorStop(0, "#d8a46a"); gg.addColorStop(1, "#6f8faa"); c.fillStyle = gg; c.fillRect(0, 0, w, h); c.fillStyle = "#3f5440"; c.beginPath(); c.moveTo(0, 140); c.lineTo(80, 90); c.lineTo(150, 130); c.lineTo(256, 80); c.lineTo(256, 176); c.lineTo(0, 176); c.fill(); });
  quadroParede(g, 1.9, 1.55, 2.64, Math.PI, 0.5, 0.4, (c, w, h) => { c.fillStyle = "#f1e6d2"; c.fillRect(0, 0, w, h); c.fillStyle = "#3a2a22"; c.font = "bold 40px serif"; c.textAlign = "center"; c.fillText("Deus é fiel", 128, 120); });
  // porta de entrada (dobradiça em z=1.25)
  d.porta = new THREE.Group(); d.porta.position.set(3.15, 0, 1.25); g.add(d.porta);
  caixa(0.05, 2.03, 0.9, M(0x7b4a2c, { roughness: 0.6 }), d.porta, 0, 1.015, -0.45);
  for (const y of [0.55, 1.45]) caixa(0.06, 0.6, 0.66, M(0x6b3f25), d.porta, 0, y, -0.45);
  d.macaneta = new THREE.Group(); d.macaneta.position.set(-0.05, 1.0, -0.8); d.porta.add(d.macaneta);
  cil(0.03, 0.03, 0.03, M(0xc9a24e, { metalness: 0.35, roughness: 0.35 }), d.macaneta, 0, 0, 0).rotation.z = Math.PI / 2;
  caixa(0.02, 0.025, 0.12, M(0xc9a24e, { metalness: 0.35, roughness: 0.35 }), d.macaneta, -0.03, 0, 0.05);
  for (const z of [0.33, 1.27]) caixa(0.14, 2.1, 0.06, M(0xeee6d8), g, 3.14, 1.05, z); caixa(0.14, 0.08, 1.0, M(0xeee6d8), g, 3.14, 2.08, 0.8);
  plano(0.8, 0.5, M(0x5a4636), g, 2.85, 0.008, 0.8, 0, -Math.PI / 2);
  // luz do lado de fora da porta (corredor do prédio)
  luzPonto(g, 0xffc890, 3.0, 4, 2.4, 2.1, 1.0);
  d.fora = luzPonto(g, 0xffd7a0, 0, 5, 3.9, 1.9, 0.8); plano(1.6, 2.6, M(0xb8a58a), g, 4.4, 1.3, 0.8, -Math.PI / 2);
  caixa(0.3, 0.02, 0.2, M(0x6b4a35), g, 2.95, 1.1, 1.8); // aparador
  // luzes
  g.add(new THREE.HemisphereLight(0xffe2c4, 0x3b2a22, 1.1));
  d.sol = new THREE.DirectionalLight(0xffa96a, 3.4); d.sol.position.set(-1.0, 3.2, -6.0); d.sol.target.position.set(0.4, 0, 0.2); g.add(d.sol); g.add(d.sol.target);
  d.sol.castShadow = true; d.sol.shadow.mapSize.set(2048, 2048); Object.assign(d.sol.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 14 }); d.sol.shadow.bias = -0.0008; d.sol.shadow.radius = 3;
  feixe(g, [-1.2, 1.6, -2.7], [-0.3, 0.0, 0.2], 0.9, 0xffb36b, 0.11);
  d.poeira = poeira(g, [-0.8, 1.2, -1.2], [1.6, 1.6, 2.2], 260, 0xffd9a8);
  // livro (produto)
  const capa = new THREE.TextureLoader().load("/motor3d/capa-livro.jpg"); capa.colorSpace = THREE.SRGBColorSpace;
  d.livro = new THREE.Group(); d.livro.position.set(0.05, 0.795, -0.15); d.livro.rotation.y = 0.35; g.add(d.livro); d.livro.visible = false;
  const lv = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.29), [M(0xefe4cc), M(0xefe4cc), new THREE.MeshStandardMaterial({ map: capa, roughness: 0.75, color: 0xb8b8b8 }), M(0xefe4cc), M(0xe9dcc0), M(0xe9dcc0)]); lv.castShadow = true; d.livro.add(lv);
}

// ---------- CORREDOR (noite) com o quarto do filho no fim
{
  const { g, d } = novoSet("corredor", 100);
  const piso = plano(1.8, 8, new THREE.MeshStandardMaterial({ map: rep(madeira.clone(), 1, 5), roughness: 0.6 }), g, 0, 0, -1.6, 0, -Math.PI / 2); piso.receiveShadow = true;
  plano(1.8, 8, M(0xd8d2c8), g, 0, 2.6, -1.6, 0, Math.PI / 2);
  const mP = new THREE.MeshStandardMaterial({ map: parede("#7d8aa6", "rgba(255,255,255,.06)"), roughness: 0.95 });
  // parede esquerda com janela (z -0.6..0.4)
  const pe = (w, h, z, y) => caixa(0.1, h, w, mP, g, -0.95, y, z);
  pe(5.0, 2.6, -3.1, 1.3); pe(1.6, 2.6, 1.2, 1.3); pe(1.0, 0.95, -0.1, 0.475); pe(1.0, 0.75, -0.1, 2.225);
  plano(4, 3, new THREE.MeshBasicMaterial({ map: textura(512, 384, (c, w, h) => { const gg = c.createLinearGradient(0, 0, 0, h); gg.addColorStop(0, "#0e1530"); gg.addColorStop(1, "#24305a"); c.fillStyle = gg; c.fillRect(0, 0, w, h); c.fillStyle = "#f6f2d8"; c.beginPath(); c.arc(360, 90, 30, 0, 7); c.fill(); for (let i = 0; i < 60; i++) { c.fillStyle = "rgba(255,255,255,.7)"; c.fillRect(hash(i) * w, hash(i + 2) * h * 0.6, 2, 2); } for (let i = 0; i < 8; i++) { c.fillStyle = "#121a33"; c.fillRect(i * 66, h - 90 - hash(i) * 80, 60, 200); } }) }), g, -2.4, 1.6, -0.1, Math.PI / 2);
  caixa(0.12, 0.05, 1.05, M(0xeee6d8), g, -0.92, 0.94, -0.1); caixa(0.12, 0.05, 1.05, M(0xeee6d8), g, -0.92, 1.86, -0.1); caixa(0.06, 0.9, 0.04, M(0xeee6d8), g, -0.92, 1.4, -0.1);
  const pdir = caixa(0.1, 2.6, 8, mP, g, 0.95, 1.3, -1.6);
  // parede do fundo com a porta do filho (porta x -0.42..0.42)
  caixa(0.53, 2.6, 0.1, mP, g, -0.685, 1.3, -5.55); caixa(0.53, 2.6, 0.1, mP, g, 0.685, 1.3, -5.55); caixa(0.84, 0.55, 0.1, mP, g, 0, 2.325, -5.55);
  plano(1.8, 2.6, mP, g, 0, 1.3, 2.4, Math.PI);
  for (const x of [-0.45, 0.45]) caixa(0.06, 2.1, 0.12, M(0xeee6d8), g, x, 1.05, -5.5); caixa(0.96, 0.07, 0.12, M(0xeee6d8), g, 0, 2.08, -5.5);
  d.porta = new THREE.Group(); d.porta.position.set(-0.42, 0, -5.52); g.add(d.porta);
  caixa(0.84, 2.03, 0.05, M(0xe9e1d2, { roughness: 0.6 }), d.porta, 0.42, 1.015, 0);
  caixa(0.5, 0.7, 0.01, M(0x2b2b33), d.porta, 0.42, 1.45, 0.03); // pôster
  plano(0.46, 0.66, new THREE.MeshStandardMaterial({ map: textura(128, 184, (c, w, h) => { c.fillStyle = "#1c1c26"; c.fillRect(0, 0, w, h); c.fillStyle = "#e0312b"; c.fillRect(10, 20, w - 20, 50); c.fillStyle = "#fff"; c.font = "bold 22px sans-serif"; c.fillText("SKATE", 30, 54); c.strokeStyle = "#ffd23f"; c.lineWidth = 6; c.beginPath(); c.arc(64, 125, 32, 0, 7); c.stroke(); }) }), d.porta, 0.42, 1.45, 0.037);
  d.mac = new THREE.Group(); d.mac.position.set(0.75, 1.0, 0.05); d.porta.add(d.mac);
  cil(0.025, 0.025, 0.04, M(0xc9a24e, { metalness: 0.35, roughness: 0.35 }), d.mac, 0, 0, 0).rotation.x = Math.PI / 2;
  caixa(0.13, 0.022, 0.025, M(0xc9a24e, { metalness: 0.35, roughness: 0.35 }), d.mac, -0.055, 0, 0.02);
  // fresta de luz embaixo da porta + sombra dos pés dele
  plano(0.8, 0.018, new THREE.MeshBasicMaterial({ color: 0xffc27e, toneMapped: false }), g, 0, 0.012, -5.49);
  d.pes = [0, 1].map(() => { const m = plano(0.11, 0.42, new THREE.MeshBasicMaterial({ color: 0x000000, map: gradTx, transparent: true, opacity: 0.0, depthWrite: false }), g, 0, 0.007, -5.27, 0, -Math.PI / 2); m.rotation.z = Math.PI; return m; });
  // luz do quarto dele (vaza por baixo da porta)
  d.luzQuarto = luzPonto(g, 0xffb978, 6, 1.3, 0, 1.2, -6.6);
  d.luzPorta = new THREE.SpotLight(0xffb978, 0, 7, 0.55, 0.6, 1.2); d.luzPorta.position.set(0.1, 1.3, -6.1); d.luzPorta.target.position.set(0.2, 0, -3.0); g.add(d.luzPorta); g.add(d.luzPorta.target);
  luzPonto(g, 0xffcf9a, 1.3, 3.5, 0.4, 2.3, -4.5);
  d.frestaTx = textura(256, 192, () => {});
  d.fresta = plano(0.9, 0.7, new THREE.MeshBasicMaterial({ color: 0xffc07a, map: d.frestaTx, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), g, 0, 0.004, -5.15, Math.PI, -Math.PI / 2);
  caixa(1.8, 2.6, 0.1, M(0x8a6a4a), g, 0, 1.3, -7.2); // fundo do quarto
  plano(1.4, 1.0, M(0x3a4a6a), g, 0, 0.9, -7.1); // cama/edredom
  d.feixeQuarto = feixe(g, [0, 1.2, -5.6], [0.4, 0.0, -3.0], 0.6, 0xffc88a, 0);
  // quadros de família na parede direita
  quadroParede(g, 0.9, 1.55, -2.1, -Math.PI / 2, 0.42, 0.55, (c, w, h) => { c.fillStyle = "#d8b98a"; c.fillRect(0, 0, w, h); c.fillStyle = "#f1ece2"; c.fillRect(80, 150, 96, 150); c.fillStyle = "#a46d4c"; c.beginPath(); c.arc(128, 120, 45, 0, 7); c.fill(); c.fillStyle = "#1f1612"; c.beginPath(); c.arc(128, 95, 46, Math.PI, 0); c.fill(); c.fillStyle = "#b3342c"; c.beginPath(); c.moveTo(100, 150); c.lineTo(128, 185); c.lineTo(156, 150); c.fill(); });
  quadroParede(g, 0.9, 1.75, -3.0, -Math.PI / 2, 0.36, 0.28, (c, w, h) => { c.fillStyle = "#9bb5c9"; c.fillRect(0, 0, w, h); c.fillStyle = "#b9805c"; c.beginPath(); c.arc(90, 110, 36, 0, 7); c.fill(); c.fillStyle = "#a46d4c"; c.beginPath(); c.arc(170, 125, 28, 0, 7); c.fill(); });
  quadroParede(g, 0.9, 1.35, -3.6, -Math.PI / 2, 0.3, 0.38, (c, w, h) => { c.fillStyle = "#e9d7b9"; c.fillRect(0, 0, w, h); c.fillStyle = "#3a2a22"; c.fillRect(120, 40, 16, 240); c.fillRect(70, 100, 116, 16); });
  // aparador com abajur e planta
  caixa(0.3, 0.8, 0.7, M(0x6b4a35), g, 0.75, 0.4, -1.0); caixa(0.32, 0.04, 0.72, M(0x7a5638), g, 0.75, 0.82, -1.0);
  cil(0.06, 0.08, 0.04, M(0x3d3027), g, 0.75, 0.86, -1.2); cil(0.012, 0.012, 0.24, M(0x3d3027), g, 0.75, 0.98, -1.2);
  d.cupula = malha(new THREE.CylinderGeometry(0.08, 0.13, 0.17, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xe9dcbc, side: THREE.DoubleSide, emissive: 0xffb060, emissiveIntensity: 0.9 }), g, 0.75, 1.14, -1.2);
  luzPonto(g, 0xffa458, 1.6, 4, 0.7, 1.1, -1.2, true);
  planta(g, 0.75, -0.75, 0.8);
  const tc = plano(0.9, 5.2, new THREE.MeshStandardMaterial({ map: rep(tapete.clone(), 1, 4) }), g, 0, 0.006, -2.2, 0, -Math.PI / 2); tc.receiveShadow = true;
  // luar pela janela
  g.add(new THREE.HemisphereLight(0x8396c8, 0x2a2430, 1.1));
  d.lua = new THREE.SpotLight(0x9fb4ff, 40, 12, 0.5, 0.6, 1.2); d.lua.position.set(-3.2, 2.6, -0.1); d.lua.target.position.set(0.5, 0, -0.6); g.add(d.lua); g.add(d.lua.target);
  d.lua.castShadow = true; d.lua.shadow.mapSize.set(1024, 1024); d.lua.shadow.bias = -0.001;
  feixe(g, [-0.9, 1.5, -0.1], [0.5, 0.0, -0.9], 0.8, 0x9fb4ff, 0.08);
  d.poeira = poeira(g, [0, 1.1, -1.5], [1.5, 1.6, 3], 200, 0xc8d6ff);
  const capa = new THREE.TextureLoader().load("/motor3d/capa-livro.jpg"); capa.colorSpace = THREE.SRGBColorSpace;
  d.livro = new THREE.Group(); d.livro.position.set(0.75, 0.86, -0.85); d.livro.rotation.y = -0.3; g.add(d.livro); d.livro.visible = false;
  const lv = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.03, 0.25), [M(0xefe4cc), M(0xefe4cc), new THREE.MeshStandardMaterial({ map: capa, roughness: 0.75, color: 0xb8b8b8 }), M(0xefe4cc), M(0xe9dcc0), M(0xe9dcc0)]); lv.castShadow = true; d.livro.add(lv);
}

// ---------- IGREJA (lembrança)
{
  const { g, d } = novoSet("igreja", 200);
  const piso = plano(7, 12, new THREE.MeshStandardMaterial({ map: rep(madeira.clone(), 2, 5), roughness: 0.6 }), g, 0, 0, 0, 0, -Math.PI / 2); piso.receiveShadow = true;
  const mP = M(0xe9dfcf);
  plano(12, 6, mP, g, -3.5, 3, 0, Math.PI / 2).receiveShadow = true; plano(12, 6, mP, g, 3.5, 3, 0, -Math.PI / 2).receiveShadow = true;
  plano(7, 6, M(0xd9cdb8), g, 0, 3, -6, 0).receiveShadow = true; plano(7, 6, mP, g, 0, 3, 6, Math.PI);
  const teto = plano(7, 12, M(0x8a6a4a), g, 0, 5.2, 0, 0, Math.PI / 2);
  for (let z = -5; z <= 5; z += 1.25) caixa(7, 0.12, 0.16, M(0x5a3d28), g, 0, 5.1, z);
  // altar: degraus, púlpito, cruz
  caixa(5, 0.18, 1.6, M(0x7a5236), g, 0, 0.09, -4.9); caixa(4, 0.18, 1.2, M(0x84593b), g, 0, 0.27, -5.1);
  caixa(0.12, 2.0, 0.1, M(0x6a4428), g, 0, 3.2, -5.9); caixa(1.0, 0.12, 0.1, M(0x6a4428), g, 0, 3.7, -5.9);
  luzPonto(g, 0xffe0a8, 4, 5, 0, 3.4, -5.4);
  caixa(0.7, 1.1, 0.5, M(0x6a4428), g, 1.6, 0.9, -5.2);
  // bancos
  for (let z = -3.0; z <= 4.5; z += 1.05) for (const x of [-1.85, 1.85]) { caixa(2.4, 0.06, 0.42, M(0x7a5236), g, x, 0.45, z); caixa(2.4, 0.5, 0.06, M(0x6a4428), g, x, 0.72, z + 0.2); caixa(0.06, 0.45, 0.4, M(0x5a3d28), g, x - 1.17, 0.22, z); caixa(0.06, 0.45, 0.4, M(0x5a3d28), g, x + 1.17, 0.22, z); }
  // vitrais
  const vitral = textura(128, 320, (c, w, h) => { const cores = ["#e0312b", "#2f6fdf", "#ffd23f", "#4cb36a", "#9b59b6"]; for (let i = 0; i < 40; i++) { c.fillStyle = cores[i % 5]; c.fillRect((i % 4) * 32, Math.floor(i / 4) * 32, 32, 32); } c.strokeStyle = "#111"; c.lineWidth = 4; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32, h); c.stroke(); } for (let j = 0; j <= 10; j++) { c.beginPath(); c.moveTo(0, j * 32); c.lineTo(w, j * 32); c.stroke(); } });
  for (const z of [-3, 0, 3]) for (const s of [-1, 1]) {
    const v = plano(0.8, 2.0, new THREE.MeshBasicMaterial({ map: vitral }), g, s * 3.48, 3.0, z, -s * Math.PI / 2);
    feixe(g, [s * 3.4, 3.2, z], [s * 1.2, 0.0, z + 0.8], 0.8, [0xffd27a, 0xa6c8ff, 0xffb0a0][(z + 3) / 3], 0.09);
  }
  g.add(new THREE.HemisphereLight(0xfff0d8, 0x4a3a2a, 1.3));
  d.sol = new THREE.DirectionalLight(0xffe2b0, 2.6); d.sol.position.set(-6, 6, 2); d.sol.target.position.set(0, 0, -3); g.add(d.sol); g.add(d.sol.target);
  d.sol.castShadow = true; d.sol.shadow.mapSize.set(2048, 2048); Object.assign(d.sol.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 20 });
  d.poeira = poeira(g, [0, 1.8, -2.5], [4, 2.5, 5], 350, 0xfff0c8);
}

// ---------- QUARTO DO LUCAS (Parte 2) — texturas pintadas pelo Codex no mesmo traço do elenco
{
  const { g, d } = novoSet("quarto", 300);
  const ld = new THREE.TextureLoader();
  const T = async (n, rx = 1, ox = 0) => { try { const t = await ld.loadAsync(`/motor3d/cenarios/quarto_filho/${n}.png`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(rx, 1); t.offset.set(ox, 0); return t; } catch (e) { return null; } };
  const pintado = (tx, emis = 0.3, cor = 0xffffff) => tx ? new THREE.MeshStandardMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: emis, roughness: 0.95, color: cor }) : M(0x1c2850);
  const [tFundo, tJanela, tChao, tColcha] = await Promise.all([T("parede-fundo", 0.778, 0.111), T("parede-janela", 0.692, 0.154), T("chao"), T("colcha")]);
  plano(3.6, 3.2, pintado(tChao, 0.12), g, 0, 0, 0, 0, -Math.PI / 2).receiveShadow = true;
  plano(3.6, 3.2, M(0x121a30), g, 0, 2.6, 0, 0, Math.PI / 2);
  plano(3.6, 2.6, pintado(tFundo, 0.32), g, 0, 1.3, -1.6).receiveShadow = true;
  plano(3.2, 2.6, pintado(tJanela, 0.3), g, 1.8, 1.3, 0, -Math.PI / 2).receiveShadow = true;
  plano(3.2, 2.6, M(0x1c2850), g, -1.8, 1.3, 0, Math.PI / 2).receiveShadow = true;
  // parede da frente (com a porta em x 0.6..1.4); planos virados pra dentro: de fora a câmera enxerga através
  const pf = (w, h, x, y) => plano(w, h, M(0x1c2850), g, x, y, 1.6, Math.PI);
  pf(2.4, 2.6, -0.6, 1.3); pf(0.4, 2.6, 1.6, 1.3); pf(0.8, 0.55, 1.0, 2.325);
  d.porta = new THREE.Group(); d.porta.position.set(1.4, 0, 1.6); g.add(d.porta);
  caixa(0.8, 2.03, 0.05, M(0xe9e1d2, { roughness: 0.6 }), d.porta, -0.4, 1.015, 0);
  for (const x of [0.57, 1.43]) caixa(0.06, 2.1, 0.1, M(0xeee6d8), g, x, 1.05, 1.6); caixa(0.92, 0.07, 0.1, M(0xeee6d8), g, 1.0, 2.08, 1.6);
  // corredor lá fora: luz quente que entra quando a porta abre (faz a sombra comprida dela no chão)
  plano(1.6, 2.6, new THREE.MeshBasicMaterial({ color: 0xffc890 }), g, 1.0, 1.3, 3.2, Math.PI);
  d.luzCorr = new THREE.SpotLight(0xffc48a, 0, 9, 0.6, 0.5, 1.1); d.luzCorr.position.set(1.0, 1.7, 3.0); d.luzCorr.target.position.set(-0.2, 0, -0.6); g.add(d.luzCorr); g.add(d.luzCorr.target);
  d.luzCorr.castShadow = true; d.luzCorr.shadow.mapSize.set(1024, 1024); d.luzCorr.shadow.bias = -0.002;
  // cama (cabeceira na parede esquerda) com a colcha pintada
  caixa(1.75, 0.3, 1.05, M(0x5a3d2c), g, -0.93, 0.15, -1.07);
  caixa(0.08, 0.95, 1.1, M(0x4a3122), g, -1.78, 0.48, -1.07);
  const colcha = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.18, 1.08), [M(0x1e2d5c), M(0x1e2d5c), pintado(tColcha, 0.08), M(0x1e2d5c), M(0x1e2d5c), M(0x1e2d5c)]);
  colcha.position.set(-0.9, 0.39, -1.07); colcha.castShadow = true; colcha.receiveShadow = true; g.add(colcha);
  for (const z of [-1.35, -0.8]) { const tr = malha(new THREE.BoxGeometry(0.34, 0.12, 0.46, 2, 1, 2), M(0xdcd6cc), g, -1.52, 0.53, z); tr.rotation.y = 0.1; }
  // criado-mudo + relógio (desenho do Codex; os ponteiros são do motor)
  caixa(0.42, 0.55, 0.38, M(0x5a3d2c), g, 0.25, 0.275, -1.38);
  d.relogio = new THREE.Group(); d.relogio.position.set(0.25, 0.55, -1.3); g.add(d.relogio);
  const tRel = await T("relogio");
  if (tRel) { const h = 0.24, w = h * tRel.image.width / tRel.image.height; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tRel, transparent: true, alphaTest: 0.05, emissive: 0xffffff, emissiveMap: tRel, emissiveIntensity: 0.05, color: 0xa0a0a0 })); m.position.y = h / 2; d.relogio.add(m); d.relW = w; d.relH = h; d.relCx = (0.5016 - 0.5) * w; d.relCy = h * (1 - 0.595); }
  d.ponteiros = [0.036, 0.054, 0.06].map((comp, k) => { const pg = new THREE.Group(); d.relogio.add(pg); const b = caixa(k === 2 ? 0.003 : 0.008, comp, 0.002, M(k === 2 ? 0xd62b2b : 0x1b1b1b), pg, 0, comp / 2 - 0.008, 0, false); return pg; });
  // móveis desenhados pelo Codex (recortados), encostados nas paredes
  for (const [n, h, x, z, ry] of [["escrivaninha", 1.15, 1.05, -1.45, 0], ["violao", 1.0, 1.62, -0.75, -0.9]]) {
    const t = await T(n); if (!t) continue;
    const w = h * t.image.width / t.image.height;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.05, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.4, side: THREE.DoubleSide }));
    m.position.set(x, h / 2, z); m.rotation.y = ry; m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5 }); g.add(m);
  }
  // celular dela em cima da cama (tela própria)
  d.telaCamaTx = textura(360, 740, () => {});
  d.cel = new THREE.Group(); d.cel.position.set(-1.25, 0.49, -0.78); d.cel.rotation.y = 0.4; g.add(d.cel);
  caixa(0.075, 0.009, 0.155, M(0x1d2027, { roughness: 0.35 }), d.cel, 0, 0, 0);
  plano(0.069, 0.147, new THREE.MeshBasicMaterial({ map: d.telaCamaTx, toneMapped: false, color: 0xd8d8d8 }), d.cel, 0, 0.0047, 0, 0, -Math.PI / 2);
  d.luzCelCama = luzPonto(g, 0x9cc4ff, 0, 1.2, -1.25, 0.65, -0.78);
  // livro (produto) na cama
  const capaQ = new THREE.TextureLoader().load("/motor3d/capa-livro.jpg"); capaQ.colorSpace = THREE.SRGBColorSpace;
  d.livro = new THREE.Group(); d.livro.position.set(-0.72, 0.49, -0.88); d.livro.rotation.y = 0.5; g.add(d.livro); d.livro.visible = false;
  const lvq = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.29), [M(0xefe4cc), M(0xefe4cc), new THREE.MeshStandardMaterial({ map: capaQ, roughness: 0.75, color: 0xb8b8b8 }), M(0xefe4cc), M(0xe9dcc0), M(0xe9dcc0)]); lvq.castShadow = true; d.livro.add(lvq);
  // luzes: noite azul, luzinhas quentes, luar pela janela, abajur da mesa, brilho do celular dele
  g.add(new THREE.HemisphereLight(0x5a6aa8, 0x2a2030, 1.0));
  luzPonto(g, 0xffb46a, 1.6, 4.5, 0, 2.25, -1.35);
  luzPonto(g, 0xffc27a, 1.5, 3, 1.05, 1.05, -1.25);
  d.lua = new THREE.SpotLight(0x9fb4ff, 18, 10, 0.55, 0.6, 1.2); d.lua.position.set(2.7, 2.1, -0.1); d.lua.target.position.set(-0.6, 0, -0.5); g.add(d.lua); g.add(d.lua.target);
  d.lua.castShadow = true; d.lua.shadow.mapSize.set(1024, 1024); d.lua.shadow.bias = -0.0015;
  feixe(g, [1.75, 1.6, -0.05], [-0.2, 0.0, -0.5], 0.9, 0x9fb4ff, 0.07);
  d.luzCelLucas = luzPonto(g, 0x8fc0ff, 0, 0.9, -0.32, 0.72, 0.08);
  d.poeira = poeira(g, [0.2, 1.2, -0.3], [2.4, 1.6, 2.2], 220, 0xc8d6ff);
}

// ---------- ajudantes dos cenários PINTADOS pelo Codex (motor3d/cenarios/<set>/<nome>.png)
const ldP = new THREE.TextureLoader();
async function texP(set, n, rx = 1, ox = 0) { try { const t = await ldP.loadAsync(`/motor3d/cenarios/${set}/${n}.png`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(rx, 1); t.offset.set(ox, 0); return t; } catch (e) { return null; } }
const matP = (tx, emis = 0.3, corFalta = 0x333333) => tx ? new THREE.MeshStandardMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: emis, roughness: 0.95 }) : M(corFalta);
// parede 16:9 numa parede de outra proporção: recorta (não estica)
const recorteRx = (w, h, asp = 16 / 9) => { const rx = Math.min(1, (w / h) / asp); return [rx, (1 - rx) / 2]; };
// objeto recortado (móvel, árvore, fachada) em pé; retorna a malha com .userData {w,h}
function objP(pai, tx, h, x, z, ry = 0, emis = 0.4, y = 0) {
  if (!tx) return null; const w = h * tx.image.width / tx.image.height;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, transparent: true, alphaTest: 0.05, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: emis, side: THREE.DoubleSide, roughness: 1 }));
  m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.castShadow = true;
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tx, alphaTest: 0.5 }); pai.add(m); m.userData = { w, h }; return m;
}
// objeto visto DE CIMA (panela, cuia, balde): plano deitado; só aparece nos planos de cima
function objCima(pai, tx, larg, x, y, z, emis = 0.45) {
  if (!tx) return null; const prof = larg * tx.image.height / tx.image.width;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(larg, prof), new THREE.MeshStandardMaterial({ map: tx, transparent: true, alphaTest: 0.05, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: emis, roughness: 1 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); pai.add(m); m.visible = false; return m;
}
// vapor que sobe (panela fervendo)
function vapor(pai, x, y, z, n = 90) {
  const pos = new Float32Array(n * 3); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff1dc, size: 0.07, map: pontoTx, transparent: true, opacity: 0.14, depthWrite: false }));
  p.userData = { x, y, z, n, pos, g }; p.frustumCulled = false; pai.add(p); return p;
}
function animaVapor(p, t, forca = 1) {
  const { x, y, z, n, pos, g } = p.userData;
  for (let i = 0; i < n; i++) { const fase = (t * 0.32 + hash(i)) % 1; pos[i * 3] = x + (hash(i + 3) - 0.5) * 0.22 + Math.sin(t * 1.3 + i) * 0.05 * fase; pos[i * 3 + 1] = y + fase * 0.75 * forca; pos[i * 3 + 2] = z + (hash(i + 9) - 0.5) * 0.18 + Math.cos(t + i) * 0.04 * fase; }
  g.attributes.position.needsUpdate = true; p.material.opacity = 0.12 * forca;
}
// chama azul do fogão (anel de cones que tremem)
function chamaAzul(pai, x, y, z, r = 0.075) {
  const gr = new THREE.Group(); gr.position.set(x, y, z); pai.add(gr);
  const mat = new THREE.MeshBasicMaterial({ color: 0x2f6fe0, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
  const matN = new THREE.MeshBasicMaterial({ color: 0x4a90ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const c = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.05, 6), i % 2 ? mat : matN); c.position.set(Math.cos(a) * r, 0.025, Math.sin(a) * r); c.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); gr.add(c); }
  gr.userData.luz = luzPonto(gr, 0x6aa8ff, 0, 0.9, 0, 0.05, 0); gr.visible = false; return gr;
}
function animaChama(gr, t, on) { gr.visible = on; gr.userData.luz.intensity = on ? 0.18 + 0.06 * ruido(t * 9, 2) : 0; if (on) gr.children.forEach((c, i) => { if (c.isMesh) c.scale.y = 0.75 + 0.45 * Math.abs(ruido(t * 14 + i, i)); }); }
// gotas caindo (prensa pingando a manipueira)
function gotas(pai, x, y0, y1, z, cor = 0xf2c93a) {
  const gr = new THREE.Group(); pai.add(gr);
  const mat = new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 0.12, roughness: 0.3, transparent: true, opacity: 0.9 });
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), mat); m.scale.y = 1.6; gr.add(m); }
  gr.userData = { x, y0, y1, z }; return gr;
}
function animaGotas(gr, t) { const { x, y0, y1, z } = gr.userData; gr.children.forEach((m, i) => { const f = (t * 0.9 + i / 4) % 1; m.position.set(x + (i % 2 ? 0.01 : -0.01), y0 - (y0 - y1) * f * f, z); m.visible = f < 0.97; }); }

// ---------- COZINHA DA AVÓ (Belém, fim de tarde depois da chuva) — "Cearense em Belém"
if (rot.cenas.some((c) => c.set === "cozinha")) {
  const { g, d } = novoSet("cozinha", 600);
  const S = "cozinha_avo";
  const [tFundo, tLado, tChao] = await Promise.all([texP(S, "parede-fundo", ...recorteRx(4.0, 2.7)), texP(S, "parede-lado", ...recorteRx(3.6, 2.7)), texP(S, "chao")]);
  plano(4.0, 3.6, matP(tChao, 0.1, 0x8a3a2a), g, 0, 0, 0, 0, -Math.PI / 2).receiveShadow = true;
  plano(4.0, 3.6, M(0x3a2c22), g, 0, 2.7, 0, 0, Math.PI / 2);
  // parede do fundo pintada: a pia do desenho fica perto da borda de baixo → sobe 0,55 m (pia na altura certa) e um armário azul embaixo
  plano(4.0, 2.7, matP(tFundo, 0.34, 0xd9b866), g, 0, 1.35 + 0.55, -1.8).receiveShadow = true;
  caixa(4.0, 0.56, 0.1, M(0x5f8fbf, { roughness: 0.7 }), g, 0, 0.28, -1.76);
  for (let i = 0; i < 6; i++) caixa(0.012, 0.42, 0.012, M(0x2f4f70), g, -1.67 + i * 0.667, 0.28, -1.705);
  caixa(4.0, 0.035, 0.16, M(0xeee6d8), g, 0, 0.565, -1.74);
  plano(3.6, 2.7, matP(tLado, 0.3, 0xd9b866), g, -2.0, 1.35, 0, Math.PI / 2).receiveShadow = true;
  plano(3.6, 2.7, M(0xc9a35a), g, 2.0, 1.35, 0, -Math.PI / 2).receiveShadow = true;
  caixa(0.02, 0.55, 3.6, M(0x5d8fb8), g, 1.99, 1.0, 0); // faixa de azulejo azul na parede da geladeira
  plano(4.0, 2.7, M(0xc9a35a), g, 0, 1.35, 1.8, Math.PI); // parede da frente: virada pra dentro (de fora a câmera enxerga através)
  const [tGel, tGelA, tFog, tMesa, tRel, tPan, tCuia] = await Promise.all(["geladeira", "geladeira-aberta", "fogao", "mesa", "relogio", "panela-cima", "cuia-cima"].map((n) => texP(S, n)));
  // geladeira aberta: a porta abre pra direita e não pode atravessar a parede (x = 2); a fechada fica no lugar do corpo da aberta
  // geladeira encostada na parede da DIREITA, virada pro meio da cozinha; a porta aberta vai pra frente (+z) sem atravessar parede
  d.gelA = objP(g, tGelA, 1.72, 1.93, 0, -Math.PI / 2, 0.34);
  const wA = d.gelA ? d.gelA.userData.w : 2.0; if (d.gelA) { d.gelA.position.z = -1.72 + wA / 2; d.gelA.visible = false; }
  d.gelZ = -1.72 + 0.295 * wA;                               // centro do corpo (desenho: corpo ocupa ~59% da largura)
  d.gel = objP(g, tGel, 1.72, 1.93, d.gelZ, -Math.PI / 2, 0.34);
  d.fogao = objP(g, tFog, 1.05, -1.22, -1.38, 0, 0.36);
  d.mesa = objP(g, tMesa, 0.98, -1.74, 1.15, Math.PI / 2, 0.34);   // encostada na parede da esquerda: longe das câmeras (a câmera de baixo atravessava a mesa = clarão)
  // relógio de parede (desenho do Codex sem ponteiros; os ponteiros são do motor)
  d.relogio = new THREE.Group(); d.relogio.position.set(1.985, 1.95, 0.95); d.relogio.rotation.y = -Math.PI / 2; g.add(d.relogio);
  if (tRel) { const h = 0.34, w = h * tRel.image.width / tRel.image.height; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tRel, transparent: true, alphaTest: 0.05, emissive: 0xffffff, emissiveMap: tRel, emissiveIntensity: 0.25 })); d.relogio.add(m); d.relR = h * 0.36; }
  d.ponteiros = [0.075, 0.11, 0.12].map((comp, k) => { const pg = new THREE.Group(); pg.position.z = 0.006 + k * 0.002; d.relogio.add(pg); caixa(k === 2 ? 0.004 : 0.012, comp, 0.002, M(k === 2 ? 0xd62b2b : 0x1b1b1b), pg, 0, comp / 2 - 0.012, 0, false); return pg; });
  // inserts de cima: tampo do fogão com a panela; mesa com a cuia (toalha xadrez)
  const fx_ = d.fogao ? d.fogao.position.x : -1.22;
  d.tampo = plano(0.9, 0.75, M(0xe9e6df, { roughness: 0.35 }), g, fx_, 0.9, -0.95, 0, -Math.PI / 2); d.tampo.visible = false;   // insert de cima: na frente do desenho do fogão
  d.panela = objCima(g, tPan, 0.5, fx_, 0.905, -0.95);
  const xadrez = textura(256, 256, (c, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? "#c8352d" : "#f4ede2"; c.fillRect(i * 32, j * 32, 32, 32); } });
  d.toalha = plano(1.0, 1.0, new THREE.MeshStandardMaterial({ map: xadrez, roughness: 0.7 }), g, 0.2, 0.78, 0.9, 0, -Math.PI / 2); d.toalha.visible = false;
  d.cuia = objCima(g, tCuia, 0.34, 0.2, 0.785, 0.9);
  // chama azul e vapor na boca de trás do fogão (posição ajustada pelo desenho)
  d.chama = chamaAzul(g, fx_ - 0.17, 0.74, -1.34);      // boca de trás à esquerda (onde está a panela no desenho)
  d.vapor = vapor(g, fx_ - 0.17, 1.02, -1.36);
  // luzes: sol dourado pela janela + luz de dentro da geladeira + lâmpada
  g.add(new THREE.HemisphereLight(0xffe3b8, 0x3a2a22, 1.05));
  d.sol = new THREE.DirectionalLight(0xffb468, 2.6); d.sol.position.set(0.2, 2.4, -4.6); d.sol.target.position.set(0.3, 0, 0.8); g.add(d.sol); g.add(d.sol.target);
  d.sol.castShadow = true; d.sol.shadow.mapSize.set(2048, 2048); Object.assign(d.sol.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 12 }); d.sol.shadow.bias = -0.0008;
  feixe(g, [0, 2.0, -1.78], [0.15, 0.0, -0.85], 0.42, 0xffc27a, 0.06);
  luzPonto(g, 0xffcf96, 1.1, 4, 0, 2.45, 0.1);
  d.luzGel = luzPonto(g, 0xa8d4ff, 0, 1.2, 1.55, 1.1, -0.9);
  d.luzFosforo = luzPonto(g, 0xff9a3a, 0, 1.2, 0, 0, 0);
  d.poeira = poeira(g, [0.2, 1.2, -0.6], [2.4, 1.6, 2.2], 200, 0xffe0b0);
}

// ---------- CASA DE FARINHA (sertão do Ceará, lembrança) — "Cearense em Belém"
if (rot.cenas.some((c) => c.set === "farinha")) {
  const { g, d } = novoSet("farinha", 700);
  const S = "casa_farinha";
  const [tFundo, tChao, tForno, tPrensa, tBalde] = await Promise.all([texP(S, "parede-fundo", ...recorteRx(4.4, 3.0)), texP(S, "chao"), texP(S, "forno"), texP(S, "prensa"), texP(S, "balde-cima")]);
  plano(4.4, 4.0, matP(tChao, 0.12, 0x7a4a2a), g, 0, 0, 0, 0, -Math.PI / 2).receiveShadow = true;
  plano(4.4, 3.0, matP(tFundo, 0.34, 0x9a6a45), g, 0, 1.5, -2.0).receiveShadow = true;
  for (const s of [-1, 1]) plano(4.0, 3.0, M(0x6e4a30), g, s * 2.2, 1.5, 0, -s * Math.PI / 2).receiveShadow = true;
  plano(4.4, 4.0, M(0x2a1c14), g, 0, 3.0, 0, 0, Math.PI / 2);
  plano(4.4, 3.0, M(0x6e4a30), g, 0, 1.5, 2.0, Math.PI);
  d.forno = objP(g, tForno, 1.0, -1.05, -1.2, 0.25, 0.28);
  d.prensa = objP(g, tPrensa, 1.6, 1.1, -1.45, -0.15, 0.36);
  d.balde = objCima(g, tBalde, 0.42, 0.95, 0.34, -0.75, 0.12);
  d.fundoBalde = plano(0.9, 0.9, M(0x6b4528), g, 0.95, 0.33, -0.75, 0, -Math.PI / 2); d.fundoBalde.visible = false;
  // gotas da prensa (posição pelo desenho: bica embaixo da prensa)
  d.gotas = gotas(g, 1.1, 0.42, 0.2, -1.3);
  // poça amarela crescendo no chão ("no sertão, vai pro chão")
  d.poca = malha(new THREE.CircleGeometry(0.42, 40), new THREE.MeshStandardMaterial({ color: 0xf0b416, roughness: 0.15, metalness: 0.0, transparent: true, opacity: 0.92, emissive: 0xb07a08, emissiveIntensity: 0.45 }), g, 0.25, 0.006, 0.25, false);
  d.poca.rotation.x = -Math.PI / 2; d.poca.scale.set(1, 0.6, 1); d.poca.visible = false;
  // luz: sol seco entrando pelas frestas do telhado + brasa do forno
  g.add(new THREE.HemisphereLight(0xffe2b0, 0x4a2a18, 0.8));
  d.sol = new THREE.DirectionalLight(0xffd08a, 2.0); d.sol.position.set(-2.5, 6, 1.2); d.sol.target.position.set(0.3, 0, -0.5); g.add(d.sol); g.add(d.sol.target);
  d.sol.castShadow = true; d.sol.shadow.mapSize.set(2048, 2048); Object.assign(d.sol.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 14 }); d.sol.shadow.bias = -0.0008;
  for (const [x, z] of [[-0.9, -0.6], [0.4, -1.0], [1.2, 0.4]]) feixe(g, [x - 0.6, 3.0, z - 0.2], [x, 0, z], 0.35, 0xffe0a0, 0.045);
  d.brasa = luzPonto(g, 0xff7a2a, 0.9, 1.6, -1.05, 0.3, -0.9);
  d.poeira = poeira(g, [0, 1.3, -0.6], [3.6, 2.4, 2.8], 160, 0xfff0d0);
}

// ---------- BELÉM vista de longe (a câmera vem da cidade até a janela da casa da avó)
if (rot.cenas.some((c) => c.set === "belem")) {
  const { g, d } = novoSet("belem", 800);
  const S = "belem";
  const [tCeu, tCasa, tMang] = await Promise.all([texP(S, "ceu-cidade"), texP(S, "casa"), texP(S, "mangueira")]);
  if (tCeu) plano(150, 84, new THREE.MeshBasicMaterial({ map: tCeu, toneMapped: true }), g, 0, 18, -46);
  const chao = plano(150, 80, M(0x3d3f47, { roughness: 0.25, metalness: 0.2 }), g, 0, 0, -6, 0, -Math.PI / 2); chao.receiveShadow = true;
  plano(14, 1.8, M(0x8a8478, { roughness: 0.7 }), g, 0, 0.003, 1.2, 0, -Math.PI / 2).receiveShadow = true; // calçada
  d.casa = objP(g, tCasa, 3.4, 0, 0, 0, 0.42);
  for (const [x, z, h] of [[-3.6, -1.2, 6.5], [4.4, -2.5, 7.5], [-8, -9, 9], [9, -12, 10], [-14, -18, 11], [6.5, 9, 8], [-6.5, 12, 8]]) objP(g, tMang, h, x, z, 0, 0.36);
  g.add(new THREE.HemisphereLight(0xbcd0ff, 0x3a3030, 1.0));
  d.sol = new THREE.DirectionalLight(0xffb468, 2.8); d.sol.position.set(-12, 9, -20); d.sol.target.position.set(0, 0, 0); g.add(d.sol); g.add(d.sol.target);
  d.sol.castShadow = true; d.sol.shadow.mapSize.set(2048, 2048); Object.assign(d.sol.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 });
  d.poeira = poeira(g, [0.5, 2.5, 6], [8, 5, 12], 160, 0xcfe0ff); // gotinhas no ar depois da chuva
}

// ---------- relógio de parede genérico (desenho do Codex sem ponteiros; os ponteiros são do motor)
function relogioParede(pai, tx, x, y, z, ry, h = 0.34) {
  const gr = new THREE.Group(); gr.position.set(x, y, z); gr.rotation.y = ry; pai.add(gr);
  if (tx) { const w = h * tx.image.width / tx.image.height; gr.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, transparent: true, alphaTest: 0.05, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.25 }))); }
  const pont = [0.22, 0.32, 0.35].map((f, k) => { const comp = h * f, pg = new THREE.Group(); pg.position.z = 0.006 + k * 0.002; gr.add(pg); caixa(k === 2 ? 0.004 : 0.012, comp, 0.002, M(k === 2 ? 0xd62b2b : 0x1b1b1b), pg, 0, comp / 2 - 0.012, 0, false); return pg; });
  return pont;
}
function animaRelogio(pont, hora, t, anda = 0) {
  const hh = hora.split(":").map(Number), min = hh[1] + anda;
  pont[0].rotation.z = -(((hh[0] % 12) + min / 60) / 12) * Math.PI * 2; pont[1].rotation.z = -(min / 60) * Math.PI * 2; pont[2].rotation.z = -((Math.floor(t) % 60) / 60) * Math.PI * 2;
}

// ---------- LABORATÓRIO 1964 (quarto do experimento, madrugada) — "264 horas acordado"
if (rot.cenas.some((c) => c.set === "lab")) {
  const { g, d } = novoSet("lab", 900);
  const S = "lab_1964";
  const [tFundo, tLado, tChao, tFlip, tRel, tMesa] = await Promise.all([texP(S, "parede-fundo", ...recorteRx(4.0, 2.7)), texP(S, "parede-lado", ...recorteRx(3.6, 2.7)), texP(S, "chao"), texP(S, "fliperama"), texP(S, "relogio"), texP(S, "mesa")]);
  plano(4.0, 3.6, matP(tChao, 0.08, 0x333333), g, 0, 0, 0, 0, -Math.PI / 2).receiveShadow = true;
  plano(4.0, 3.6, M(0x151820), g, 0, 2.7, 0, 0, Math.PI / 2);
  plano(4.0, 2.7, matP(tFundo, 0.22, 0x5a6a62), g, 0, 1.35, -1.8).receiveShadow = true;
  plano(3.6, 2.7, matP(tLado, 0.22, 0x5a6a62), g, -2.0, 1.35, 0, Math.PI / 2).receiveShadow = true;
  plano(3.6, 2.7, M(0x4a5852), g, 2.0, 1.35, 0, -Math.PI / 2).receiveShadow = true;
  plano(4.0, 2.7, M(0x4a5852), g, 0, 1.35, 1.8, Math.PI);
  d.flip = objP(g, tFlip, 1.55, 1.3, -1.3, -0.45, 0.3);
  d.mesa = objP(g, tMesa, 1.15, -1.25, -1.4, 0.2, 0.26);
  d.pont = relogioParede(g, tRel, 1.985, 1.95, 0.5, -Math.PI / 2, 0.36);
  g.add(new THREE.HemisphereLight(0x5a6ab8, 0x1a1420, 0.95));
  d.lua = new THREE.SpotLight(0x9fb4ff, 14, 9, 0.6, 0.6, 1.2); d.lua.position.set(-2.6, 2.1, 0.0); d.lua.target.position.set(0.6, 0, -0.2); g.add(d.lua); g.add(d.lua.target);
  d.lua.castShadow = true; d.lua.shadow.mapSize.set(1024, 1024); d.lua.shadow.bias = -0.0015;
  feixe(g, [-1.95, 1.7, 0.0], [0.4, 0.0, -0.3], 0.55, 0x9fb4ff, 0.05);
  luzPonto(g, 0xffc27a, 1.6, 3.2, -1.2, 1.35, -1.05);
  d.flipLuz = luzPonto(g, 0xff5fd2, 1.0, 2.2, 1.2, 1.2, -0.9);
  d.poeira = poeira(g, [0, 1.3, -0.3], [3, 1.8, 2.4], 180, 0xc8d6ff);
}

// ---------- RUA de San Diego 1964 de madrugada (vindo de longe + lembrança da placa)
if (rot.cenas.some((c) => c.set === "rua")) {
  const { g, d } = novoSet("rua", 1000);
  const S = "rua_1964";
  const [tCeu, tCasa, tPoste, tPalm] = await Promise.all([texP(S, "ceu-cidade"), texP(S, "casa"), texP(S, "poste"), texP(S, "palmeira")]);
  if (tCeu) plano(150, 84, new THREE.MeshBasicMaterial({ map: tCeu, toneMapped: true, fog: false }), g, 0, 18, -46);
  plano(150, 80, M(0x23262e, { roughness: 0.3, metalness: 0.2 }), g, 0, 0, -6, 0, -Math.PI / 2).receiveShadow = true;
  plano(14, 2.2, M(0x5a5850, { roughness: 0.8 }), g, 0, 0.003, 1.4, 0, -Math.PI / 2).receiveShadow = true;
  d.casa = objP(g, tCasa, 3.2, 0, 0, 0, 0.36);
  for (const [x, z, h] of [[-2.4, 1.0, 4.0], [3.4, -3.0, 4.2]]) objP(g, tPoste, h, x, z, 0, 0.5);
  for (const [x, z, h] of [[-4.6, -2.0, 8], [4.9, -4.5, 9], [-10, -12, 10], [9, -14, 11], [7, 10, 9], [-7, 12, 9]]) objP(g, tPalm, h, x, z, 0, 0.3);
  g.add(new THREE.HemisphereLight(0x4a5aa8, 0x101018, 0.8));
  d.lua = new THREE.DirectionalLight(0x9fb4ff, 1.4); d.lua.position.set(-8, 12, 6); g.add(d.lua);
  luzPonto(g, 0xffc27a, 3.0, 6, -2.4, 3.6, 1.2); luzPonto(g, 0xffc27a, 2.2, 6, 3.4, 3.8, -2.8);
  d.poeira = poeira(g, [0.5, 1.8, 2.5], [8, 3, 8], 200, 0xb8c8ff);
  d.nevoa = new THREE.FogExp2(0x1a2240, 0.035);
}

// ---------- AVIÃO 1971 por dentro (documentário "Caiu do céu e viveu")
if (rot.cenas.some((c) => c.set === "aviao")) {
  const { g, d } = novoSet("aviao", 1100);
  const S = "aviao_1971";
  const [tParede, tChao, tPolt] = await Promise.all([texP(S, "parede-fundo", ...recorteRx(4.0, 2.2)), texP(S, "chao"), texP(S, "poltronas")]);
  plano(4.0, 4.0, matP(tChao, 0.12, 0x6a4a30), g, 0, 0, 0.6, 0, -Math.PI / 2).receiveShadow = true;
  plano(4.0, 2.2, matP(tParede, 0.3, 0xcfc6b0), g, 0, 1.1, -0.9).receiveShadow = true;
  plano(4.0, 4.0, M(0xb8ad96), g, 0, 2.2, 0.6, 0, Math.PI / 2);
  for (const [x, z] of [[-1.55, -0.32], [1.2, -0.32]]) objP(g, tPolt, 1.15, x, z, 0, 0.3);
  g.add(new THREE.HemisphereLight(0xd8d0c0, 0x2a2430, 0.9));
  luzPonto(g, 0xffd9a0, 1.2, 3, -0.3, 1.9, 0.0); luzPonto(g, 0xffd9a0, 1.0, 3, 0.4, 1.9, 0.0);
  d.relampago = luzPonto(g, 0xbfd4ff, 0, 6, -0.4, 1.3, -0.6);
  d.poeira = poeira(g, [0, 1.2, 0], [3, 1.4, 2], 90, 0xfff0d0);
}

// ---------- CÉU com tempestade (o avião se parte; a queda presa na poltrona)
if (rot.cenas.some((c) => c.set === "ceu")) {
  const { g, d } = novoSet("ceu", 1200);
  const S = "ceu_tempestade";
  const [tCeu, tAviao, tNuvem] = await Promise.all([texP(S, "ceu"), texP(S, "aviao"), texP(S, "nuvem")]);
  if (tCeu) plano(160, 90, new THREE.MeshBasicMaterial({ map: tCeu, fog: false }), g, 0, 8, -44);
  d.fundo = new THREE.Color(0x1a1230);
  d.aviao = objP(g, tAviao, 3.2, 0, -14, 0, 0.45, 0);
  d.nuvens = [];
  for (let i = 0; i < 26; i++) { const lado = hash(i + 1) < 0.5 ? -1 : 1; const m = objP(g, tNuvem, 2.5 + hash(i) * 3, lado * (2.2 + hash(i + 5) * 5), -7 + hash(i + 2) * 6, 0, 0.5, 0); if (m) { m.userData.y0 = (hash(i + 3) - 0.5) * 24; m.material.transparent = true; m.material.opacity = 0.9; d.nuvens.push(m); } }
  g.add(new THREE.HemisphereLight(0x8a7ad8, 0x10101a, 1.0));
  d.relampago = luzPonto(g, 0xd8e4ff, 0, 40, 3, 6, -8);
  d.poeira = poeira(g, [0, 0.5, 0], [8, 6, 8], 260, 0xb8c8ff);
}

// ---------- SELVA amazônica (riacho, cabana, canoa, poltronas caídas)
if (rot.cenas.some((c) => c.set === "selva")) {
  const { g, d } = novoSet("selva", 1300);
  const S = "selva";
  const [tFundo, tChao, tAgua, tArv, tCab, tCanoa, tBalas, tPolt] = await Promise.all([texP(S, "parede-fundo"), texP(S, "chao"), texP(S, "agua"), texP(S, "arvore"), texP(S, "cabana"), texP(S, "canoa"), texP(S, "balas"), texP("aviao_1971", "poltronas")]);
  if (tChao) { tChao.wrapS = tChao.wrapT = THREE.RepeatWrapping; tChao.repeat.set(4, 4); }
  plano(14, 14, matP(tChao, 0.1, 0x3a2a18), g, 0, 0, 0, 0, -Math.PI / 2).receiveShadow = true;
  plano(14, 6.5, matP(tFundo, 0.3, 0x204020), g, 0, 3.0, -3.2);
  plano(14, 6.5, matP(tFundo, 0.25, 0x204020), g, -4.5, 3.0, 0, Math.PI / 2);
  plano(14, 6.5, matP(tFundo, 0.25, 0x204020), g, 4.5, 3.0, 0, -Math.PI / 2);
  plano(14, 6.5, matP(tFundo, 0.25, 0x204020), g, 0, 3.0, 5.5, Math.PI);
  if (tAgua) { tAgua.wrapS = tAgua.wrapT = THREE.RepeatWrapping; tAgua.repeat.set(6, 1); }
  d.agua = plano(12, 1.3, new THREE.MeshStandardMaterial({ map: tAgua, emissive: 0xffffff, emissiveMap: tAgua, emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.05 }), g, 0, 0.03, 1.0, 0, -Math.PI / 2);
  for (const [x, z, h] of [[-2.6, -2.2, 6], [2.9, -2.4, 6.5], [-3.6, 2.6, 6], [4.2, 1.0, 6], [-1.6, -2.9, 5.5], [-2.8, 4.6, 5.5], [-3.9, -0.4, 6.2]]) objP(g, tArv, h, x, z, 0, 0.32);
  d.cabana = objP(g, tCab, 2.4, 1.6, -1.8, -0.2, 0.32); if (d.cabana) d.cabana.visible = false;
  d.canoa = objP(g, tCanoa, 0.9, 2.5, 1.05, 0, 0.36); if (d.canoa) d.canoa.visible = false;
  d.balas = objCima(g, tBalas, 0.34, 0.35, 0.02, -0.3, 0.4);
  d.poltronas = objP(g, tPolt, 1.1, 0.3, -0.6, 0.3, 0.26); if (d.poltronas) { d.poltronas.rotation.z = 0.25; d.poltronas.visible = false; }
  g.add(new THREE.HemisphereLight(0xcfe8b0, 0x1a2a14, 1.0));
  d.sol = new THREE.DirectionalLight(0xfff0c0, 2.0); d.sol.position.set(-2, 7, 1); d.sol.target.position.set(0.3, 0, 0); g.add(d.sol); g.add(d.sol.target);
  d.sol.castShadow = true; d.sol.shadow.mapSize.set(2048, 2048); Object.assign(d.sol.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 20 });
  d.poeira = poeira(g, [0, 1.4, 0], [6, 2.5, 5], 260, 0xf0ffd0);
  d.nevoa = new THREE.FogExp2(0x2a4030, 0.06);
  d.fundo = new THREE.Color(0x1c3a22);
  if (tFundo) plano(14, 14, matP(tFundo, 0.22, 0x204020), g, 0, 6.2, 0, 0, Math.PI / 2);   // copa por cima (olhando pra cima não fica preto)
}

// ---------- DOCUMENTÁRIO 3D (tudo em código: avião, bonecos, mapa, selva) — motor3d/codigo/doc3d.js
let DOC = null;
{ const nomesDoc = ["lima", "cabine", "cockpit", "ceu3d", "mapa", "selva3d"];
  if (rot.cenas.some((c) => nomesDoc.includes(c.set) || (c.sub || []).some((sb) => nomesDoc.includes(sb.set)))) {
    DOC = await import("/motor3d/codigo/doc3d.js");
    const ctxDoc = { THREE, M, caixa, cil, plano, malha, textura, rep, luzPonto, feixe, poeira, animaPoeira, renderer, hash, ruido, clamp, lerp, ease };
    let k = 0; for (const nome of DOC.SETS) { const { g } = novoSet(nome, 5000 + k * 20000); k++; SETS[nome].d = await DOC.monta(nome, g, ctxDoc); }
  } }

// ---------- CERRADO em CAMADAS 2.5D (estilo vetor, "O Laço"): céu → horizonte → árvores → mato → chão → mato da frente
if (rot.cenas.some((c) => c.set === "cerrado")) {
  const { g, d } = novoSet("cerrado", 7000);
  const S = "cerrado";
  const [tCeu, tChao, tHor, tArv, tMato, tEst, tLant] = await Promise.all(["ceu", "chao", "horizonte", "arvore", "mato", "estaca", "lanterna"].map((n) => texP(S, n)));
  if (tCeu) plano(110, 62, new THREE.MeshBasicMaterial({ map: tCeu, fog: false }), g, 0, 22, -48);
  if (tChao) { tChao.wrapS = tChao.wrapT = THREE.RepeatWrapping; tChao.repeat.set(8, 8); }
  plano(80, 80, matP(tChao, 0.5, 0x6a3a22), g, 0, 0, -20, 0, -Math.PI / 2).receiveShadow = true;
  for (let i = -3; i <= 3; i++) objP(g, tHor, 9, i * 26, -34, 0, 0.75);
  for (const [x, z, h] of [[-7, -14, 6.5], [6.5, -12, 7], [-3.5, -9, 5], [11, -18, 8], [-12, -20, 8.5], [3, -20, 7]]) objP(g, tArv, h, x, z, 0, 0.8);
  for (const [x, z, h] of [[-2.6, -2.2, 1.3], [2.8, -2.6, 1.4], [0.2, -3.4, 1.2], [-5, -4, 1.5], [5.5, -4.5, 1.6]]) objP(g, tMato, h, x, z, 0, 0.8);
  d.frente = [[-1.6, 2.6, 1.1], [1.9, 2.9, 1.2]].map(([x, z, h]) => objP(g, tMato, h, x, z, 0, 0.7));
  d.estaca = objP(g, tEst, 0.55, -0.55, -0.1, 0, 0.8);
  d.lant = objP(g, tLant, 2.0, -7, -11, 0, 0.45); if (d.lant) d.lant.visible = false;
  d.luzLant = luzPonto(g, 0xfff0a0, 0, 10, -6.5, 1.4, -10.5);
  g.add(new THREE.HemisphereLight(0xffd8b0, 0x2a3040, 1.1));
  d.sol = new THREE.DirectionalLight(0xffb070, 1.4); d.sol.position.set(8, 6, -20); d.sol.target.position.set(0, 0, 0); g.add(d.sol); g.add(d.sol.target);
  d.poeira = poeira(g, [0, 1.2, 0], [6, 2.2, 5], 220, 0xffe0a0);
  d.nevoa = new THREE.FogExp2(0x9a7a8a, 0.018);
  d.exposicao = 1.15;
}

// ---------- A GUERRA DOS EMUS (03/12/2026): lugares em CAMADAS 2.5D (estilo vetor) — céu → horizonte → árvores → objetos → chão → coisa na frente
async function setCamadas(nome, ox, cfg) {
  const { g, d } = novoSet(nome, ox);
  const nomes = ["ceu", "chao", "horizonte", ...cfg.extra];
  const T = Object.fromEntries(await Promise.all(nomes.map(async (n) => [n, await texP(nome, n)])));
  if (T.ceu) plano(110, 62, new THREE.MeshBasicMaterial({ map: T.ceu, fog: false }), g, 0, 22, -48);
  if (T.chao) { T.chao.wrapS = T.chao.wrapT = THREE.RepeatWrapping; T.chao.repeat.set(cfg.rep || 8, cfg.rep || 8); }
  plano(80, 80, matP(T.chao, 0.5, 0x8a6a40), g, 0, 0, -20, 0, -Math.PI / 2).receiveShadow = true;
  if (T.horizonte) { const w = 8 * T.horizonte.image.width / T.horizonte.image.height; for (let i = -4; i <= 4; i++) objP(g, T.horizonte, 8, i * w * 0.97, -34, 0, 0.75); }
  g.add(new THREE.HemisphereLight(cfg.ceuCor, cfg.chaoCor, cfg.hemi || 1.1));
  d.sol = new THREE.DirectionalLight(cfg.solCor, cfg.sol || 1.3); d.sol.position.set(8, 9, 6); d.sol.target.position.set(0, 0, 0); g.add(d.sol); g.add(d.sol.target);
  d.nevoa = new THREE.FogExp2(cfg.nevoaCor, cfg.nevoa || 0.014);
  d.exposicao = cfg.exposicao || 1.0;
  if (cfg.fundo) d.fundo = new THREE.Color(cfg.fundo);
  return { g, d, T };
}
// fila de recortes lado a lado (cerca, bancada, bando ao longe)
function fila(g, tx, h, x0, x1, z, emis = 0.75) { if (!tx) return []; const w = h * tx.image.width / tx.image.height, out = []; for (let x = x0; x <= x1; x += w * 0.96) out.push(objP(g, tx, h, x, z, 0, emis)); return out; }
if (rot.cenas.some((c) => c.set === "trigal")) {
  const { g, d, T } = await setCamadas("trigal", 8000, { extra: ["trigo", "cerca", "casa", "bando", "eucalipto"], ceuCor: 0xfff4dc, chaoCor: 0x7a5a30, hemi: 1.25, solCor: 0xffe2a8, sol: 1.5, nevoaCor: 0xd8e0e4, nevoa: 0.012, exposicao: 1.0, rep: 10, fundo: 0x98d0fa });
  objP(g, T.casa, 5, -8.5, -16, 0, 0.75);
  for (const [x, z, h] of [[7.5, -13, 8], [-15, -19, 9], [14, -21, 8], [2.5, -24, 7]]) objP(g, T.eucalipto, h, x, z, 0, 0.75);
  fila(g, T.cerca, 1.1, -14, 14, -5.5);
  d.trigo = [[-2.4, -1.8, 1.1], [2.6, -2.2, 1.2], [0.3, -3.2, 1.0], [-4.8, -3.6, 1.3], [5.2, -4.0, 1.3], [-1.2, -4.5, 1.1], [3.6, -6.5, 1.2], [-6.5, -7, 1.3], [7.5, -2.5, 1.3], [-8, -2, 1.3]].map(([x, z, h]) => objP(g, T.trigo, h, x, z, 0, 0.75));
  d.frente = [[-1.7, 2.6, 1.15], [2.0, 2.9, 1.25]].map(([x, z, h]) => objP(g, T.trigo, h, x, z, 0, 0.7));
  d.bando = new THREE.Group(); g.add(d.bando); fila(d.bando, T.bando, 1.7, -14, 24, -10); d.bando.visible = false;
  d.poeira = poeira(g, [0, 1.2, 0], [6, 2.2, 5], 160, 0xfff0c0);
}
if (rot.cenas.some((c) => c.set === "acude")) {
  const { g, d, T } = await setCamadas("acude", 9000, { extra: ["agua", "eucalipto", "bando-agua", "margem"], ceuCor: 0xffd0d8, chaoCor: 0x5a4050, hemi: 1.15, solCor: 0xffb48a, sol: 1.3, nevoaCor: 0xc8a0b0, nevoa: 0.016, exposicao: 1.05, fundo: 0xc699dc });
  if (T.agua) { T.agua.wrapS = T.agua.wrapT = THREE.RepeatWrapping; T.agua.repeat.set(3, 1.2); }
  plano(26, 9, matP(T.agua, 0.55, 0x4a6a8a), g, 0, 0.015, -9.5, 0, -Math.PI / 2);
  for (const [x, z, h] of [[-9, -15, 8], [10, -17, 9], [-16, -21, 9], [4, -22, 7]]) objP(g, T.eucalipto, h, x, z, 0, 0.75);
  fila(g, T["bando-agua"], 1.6, -12, 12, -5.6);
  fila(g, T.margem, 0.7, -13, 13, -4.9, 0.7);
  d.frente = [[-1.8, 2.5, 0.9], [2.1, 2.8, 1.0]].map(([x, z, h]) => objP(g, T.margem, h, x, z, 0, 0.7));
  d.poeira = poeira(g, [0, 1.0, -2], [6, 2, 5], 120, 0xffe0e8);
}
if (rot.cenas.some((c) => c.set === "estrada")) {
  const { g, d, T } = await setCamadas("estrada", 10000, { extra: ["arvore", "cerca", "moita"], ceuCor: 0xfff8e8, chaoCor: 0x8a4a2a, hemi: 1.3, solCor: 0xfff0c8, sol: 1.6, nevoaCor: 0xf0e4c8, nevoa: 0.013, exposicao: 1.0, rep: 7, fundo: 0x88cefd });
  for (const [x, z, h] of [[-6, -10, 4.5], [9, -14, 5.5], [-13, -18, 6], [3, -20, 5]]) objP(g, T.arvore, h, x, z, 0, 0.75);
  fila(g, T.cerca, 1.2, -16, 16, -4.6);
  for (const [x, z, h] of [[-3.5, -3, 0.6], [4, -3.4, 0.7], [-7, -6, 0.8], [7.5, -6.5, 0.8], [0.5, -7.5, 0.7]]) objP(g, T.moita, h, x, z, 0, 0.75);
  d.frente = [[-1.9, 2.7, 0.7], [2.2, 3.0, 0.8]].map(([x, z, h]) => objP(g, T.moita, h, x, z, 0, 0.7));
  d.poeira = poeira(g, [0, 0.8, -1], [8, 1.5, 4], 200, 0xf0c090);
}
if (rot.cenas.some((c) => c.set === "parlamento")) {
  const { g, d } = novoSet("parlamento", 11000); const S = "parlamento";
  const [tPar, tChao, tBan, tMesa] = await Promise.all(["parede", "chao", "bancada", "mesa"].map((n) => texP(S, n)));
  plano(18, 10.1, matP(tPar, 0.6, 0x4a2e1e), g, 0, 5.05, -6.5);
  plano(16, 10.1, matP(tPar, 0.5, 0x4a2e1e), g, -7, 5.05, -1, Math.PI / 2);
  plano(16, 10.1, matP(tPar, 0.5, 0x4a2e1e), g, 7, 5.05, -1, -Math.PI / 2);
  if (tChao) { tChao.wrapS = tChao.wrapT = THREE.RepeatWrapping; tChao.repeat.set(6, 6); }
  plano(20, 20, matP(tChao, 0.45, 0x2a4a30), g, 0, 0, -2, 0, -Math.PI / 2).receiveShadow = true;
  d.bancadas = [...fila(g, tBan, 2.3, -6, 6, -4.4, 0.75), ...fila(g, tBan, 2.3, -5.2, 6, -3.0, 0.75)];
  objP(g, tMesa, 1.0, -2.3, 1.2, 0, 0.75);
  g.add(new THREE.HemisphereLight(0xfff0d0, 0x3a2a20, 1.2));
  const l = new THREE.DirectionalLight(0xffd8a0, 1.2); l.position.set(-4, 7, 4); g.add(l);
  d.nevoa = new THREE.FogExp2(0x3a2a1a, 0.01); d.exposicao = 1.05; d.fundo = new THREE.Color(0x2a1a10);
}

// ---------- IGREJA HIPER-REALISTA (módulo do Codex em motor3d/mundo/) — só carrega se o roteiro usar
let IGR = null;
if (rot.cenas.some((c) => c.set === "igreja_real")) {
  IGR = await import("/motor3d/mundo/igreja_real.js");
  const { g } = novoSet("igreja_real", 400);
  SETS.igreja_real.d = await IGR.montaIgrejaReal(THREE, g, { M, caixa, cil, plano, malha, textura, rep, luzPonto, feixe, poeira, animaPoeira, renderer });
}
let CASA = null;  // casa hiper-realista (quarto do Lucas, corredor, quarto da mãe, cozinha) — módulo do Codex
if (rot.cenas.some((c) => c.set === "casa_real")) {
  CASA = await import("/motor3d/mundo/casa_real.js");
  const { g } = novoSet("casa_real", 500);
  SETS.casa_real.d = await CASA.montaCasaReal(THREE, g, { M, caixa, cil, plano, malha, textura, rep, luzPonto, feixe, poeira, animaPoeira, renderer });
  { const capa = new THREE.TextureLoader().load("/motor3d/capa-livro.jpg"); capa.colorSpace = THREE.SRGBColorSpace; const L0 = CASA.LUGARES_CASA.lucas_sentado;
    const lv = new THREE.Group(); lv.position.set(L0[0] + 0.25, L0[1] + 0.02, L0[2] - 0.05); lv.rotation.y = 0.45; g.add(lv); lv.visible = false;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.29), [M(0xefe4cc), M(0xefe4cc), new THREE.MeshStandardMaterial({ map: capa, roughness: 0.75, color: 0xb8b8b8 }), M(0xefe4cc), M(0xe9dcc0), M(0xe9dcc0)]);
    mesh.castShadow = true; lv.add(mesh); SETS.casa_real.d.livroP4 = lv; }
}

// =====================================================================================
//  PERSONAGENS (planos que sempre olham pra câmera)
// =====================================================================================
const atores = {};
function ator(q) {
  if (atores[q]) return atores[q];
  const tx = textura(CW, CH, () => {});
  const crianca = ELENCO[q].crianca;
  const w = crianca ? 0.62 : 0.87, h = crianca ? 1.03 : 1.45;
  const m = recorte(tx, w, h, scene, 0.3);
  m.visible = false;
  return (atores[q] = { m, tx, w, h });
}

// ---------- elenco ilustrado pelo Codex (motor3d/elenco/<quem>/<pose>.png, fundo transparente)
const ALTURA = { mae: 1.55, lucas16: 1.62, lucas6: 1.02, coral_a: 0.98, coral_b: 1.06, marido: 1.7, mae_jovem: 1.55, marido_jovem: 1.66, lider6: 1.06, bia: 1.55, caio: 1.66, gui: 1.6, cearense: 1.7, avo: 1.45, avo_ce: 1.62, bode: 0.85, voce17: 1.72, cientista: 1.95, homem_placa: 2.6, juliane: 1.6, juliane_adulta: 1.65, mae_jul: 1.3, pai_jul: 1.3, madeireiros: 1.75, voce_laco: 1.65, lobinho: 0.62, cacador: 1.95, emu: 1.75, emu2: 1.55, meredith: 1.7, soldado: 1.65, fazendeiro: 1.7, ministro: 1.65, caminhao: 2.5 };
const LARGURA = { caminhao: 3.6 };
const VETOR = new Set(["cerrado", "trigal", "acude", "estrada", "parlamento"]);   // desenho chapado (estilo vetor): emissão alta no sprite
const ALT_POSE = { come: 1.35, bebe: 1.25, "atira-chao": 0.85, "costas-chao": 0.8, trava: 1.25, carimba: 1.5, agacha: 1.15, corta: 1.1, aviao: 1.3, medo: 1.3, caindo: 1.7, acorda: 0.95, balas: 1.0, cansada: 0.95, sentada: 0.98, "sentada-fala": 0.98, "sentado-costas": 1.2, "sentado-frente": 1.2, "mostra-celular": 1.2, perfil: 1.22, chora: 1.2, "sentada-perfil": 1.16, abraco: 1.25, assustado: 1.2, "viva-voz": 1.2, sorriso: 1.2, "olha-lado": 1.2, "olha-mae": 1.2, "sentada-estende": 1.16, "sentada-brava": 1.16, "sentada-sorri": 1.16, "sentado-ri": 1.12, "sentado-serio": 1.12, "sentada-tensa": 1.16, "sentada-chora": 1.16, "deitado-acordado": 1.95, dormindo: 1.95, "deitada-acordada": 2.05, "abraco-gui": 1.62 };
const sprTex = {};
const carregador = new THREE.TextureLoader();
async function carregaSpr(q, spr) {
  const k = q + "/" + spr; if (k in sprTex) return sprTex[k];
  try { const tx = await carregador.loadAsync(`/motor3d/elenco/${k}.png`); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; sprTex[k] = tx; }
  catch (e) { sprTex[k] = null; }
  return sprTex[k];
}
const sprMalha = {};
function malhaSpr(q, spr, n = 0) {   // n = cópia (bando: o mesmo desenho em vários lugares ao mesmo tempo)
  const k = q + "/" + spr + (n ? "#" + n : ""); if (sprMalha[k]) return sprMalha[k];
  const tx = sprTex[q + "/" + spr]; if (!tx) return null;
  // LARGURA: medido pela largura (caminhão: o soldado pula e o desenho fica mais alto — pela altura o caminhão encolheria a cada quadro)
  const LG = LARGURA[q], h = LG ? LG * tx.image.height / tx.image.width : (ALT_POSE[spr] || ALTURA[q] || 1.5), w = LG || h * tx.image.width / tx.image.height;
  const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
  const mat = new THREE.MeshStandardMaterial({ map: tx, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, roughness: 1, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.5, depthWrite: true });
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = false;
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tx, alphaTest: 0.5 });
  m.customDistanceMaterial = new THREE.MeshDistanceMaterial({ map: tx, alphaTest: 0.5 });
  m.visible = false; scene.add(m);
  return (sprMalha[k] = m);
}
const precisa = new Set();
const todosAtores = (c) => [...(c.atores || []), ...(c.sub || []).flatMap((sb) => sb.atores || [])];
for (const c of rot.cenas) for (const a of todosAtores(c)) if (a.anda) { precisa.add(a.q + "|anda-1"); precisa.add(a.q + "|anda-2"); }
const ROSTO = ["pisca", "a", "o", "e"];  // variações da MESMA imagem: <pose>-pisca, <pose>-a/-o/-e (boca)
for (const c of rot.cenas) for (const a of todosAtores(c)) if (a.spr) {
  precisa.add(a.q + "|" + a.spr); precisa.add(a.q + "|pisca"); precisa.add(a.q + "|fala"); precisa.add(a.q + "|sentada-fala");
  for (const sp of [a.spr, ...(a.muda || []).map((m) => m.spr)]) { precisa.add(a.q + "|" + sp); for (const v of ROSTO) precisa.add(a.q + "|" + sp + "-" + v); }
}
const maosDe = (c) => [c.mao, ...(c.sub || []).map((sb) => sb.mao)].filter(Boolean);
for (const c of rot.cenas) for (const mo of maosDe(c)) for (const sp of [mo.spr, ...(mo.muda || []).map((m) => m.spr)]) precisa.add(sp.replace("/", "|"));
await Promise.all([...precisa].map((x) => carregaSpr(...x.split("|"))));
// ---------- bonecos articulados (a.rig): carregar e montar a linha do tempo de ações de cada um
const ALT_RIG = { lucas16: 1.62, diego: 1.7 };
const bonecos = {}, linhaRig = {};
for (const c of rot.cenas) for (const a of todosAtores(c)) if (a.rig && !bonecos[a.q]) bonecos[a.q] = await criaBoneco(THREE, a.q, a.altura || ALT_RIG[a.q] || 1.6, scene);
{ const poe = (q, t0, acao) => { const L = (linhaRig[q] ||= []); if (!L.length || L[L.length - 1].acao !== acao) L.push({ t0, acao }); };
  for (const c of cenas) {
    const marca = (lista, t0) => { for (const a of lista || []) if (a.rig) { poe(a.q, t0, a.acao || "parado"); for (const x of a.acoes || []) poe(a.q, t0 + x.aos, x.acao); } };
    marca(c.atores, c.ini); for (const sb of c.sub || []) marca(sb.atores, c.ini + sb.aos);
  } }
// ---------- plateia (figurantes sentados nos ASSENTOS da igreja real): de frente ou de costas conforme a câmera
const plateia = [];
if (IGR && rot.plateia) {
  const ALT_FIG = { fig_1: 1.1, fig_2: 1.2, fig_3: 1.16, fig_4: 1.05, fig_5: 1.16, fig_6: 1.2, fig_7: 1.16, fig_8: 0.92 };
  const figs = Object.keys(ALT_FIG); const geo = {};
  for (const f of figs) for (const v of ["sentado-frente", "sentado-costas"]) await carregaSpr(f, v);
  const mk = (f, v) => { const tx = sprTex[f + "/" + v]; if (!tx) return null; const h = ALT_FIG[f], w = h * tx.image.width / tx.image.height, k = f + v;
    geo[k] ||= (() => { const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0); return g; })();
    const m = new THREE.Mesh(geo[k], new THREE.MeshStandardMaterial({ map: tx, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, roughness: 1, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.15 }));
    m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tx, alphaTest: 0.5 }); m.visible = false; scene.add(m); return m; };
  const reserv = new Set([IGR.LUGAR_MAE, IGR.LUGAR_BIA, IGR.LUGAR_CAIO, IGR.LUGAR_GUI]);
  const ocup = rot.plateia.ocupacao ?? 0.7, ox = SETS.igreja_real.g.position.x;
  const livres = new Set(rot.plateia.livres || []);
  IGR.ASSENTOS.forEach((a, i) => { if (reserv.has(a) || livres.has(i) || hash(i * 7.13 + 2) > ocup) return; const f = figs[Math.floor(hash(i * 3.31 + 5) * figs.length)];
    const mF = mk(f, "sentado-frente"), mC = mk(f, "sentado-costas"); if (mF && mC) plateia.push({ mF, mC, x: ox + a.x + (hash(i) - 0.5) * 0.12, z: a.z + 0.06, ph: hash(i * 1.7) * 6.28 }); });
}
function animaPlateia(t, c, ativo) {
  for (const p of plateia) {
    if (!ativo) { p.mF.visible = p.mC.visible = false; continue; }
    const frente = camera.position.z < p.z;                  // câmera mais perto do palco que o lugar: vê o rosto
    const m = frente ? p.mF : p.mC; p.mF.visible = frente; p.mC.visible = !frente;
    const ri = c.plateia_ri ? Math.abs(Math.sin(t * 2 * Math.PI * 2.4 + p.ph)) * 0.035 : 0;
    const vx = camera.position.x - p.x, vz = camera.position.z - p.z, el = Math.atan2(camera.position.y - 0.6, Math.hypot(vx, vz));
    m.rotation.order = "YXZ"; m.position.set(p.x, ri, p.z); m.rotation.set(-Math.max(0, el - 0.45) * 0.9, Math.atan2(vx, vz), Math.sin(t * 0.7 + p.ph) * 0.012);
  }
}
function estadoRig(q, t) { const L = linhaRig[q] || []; let k = 0; for (let i = 0; i < L.length; i++) if (L[i].t0 <= t) k = i; return { acao: L[k]?.acao || "parado", acaoAnt: k > 0 ? L[k - 1].acao : L[k]?.acao, t0: L[k]?.t0 ?? 0 }; }

// celular na mão (fica preso na câmera)
const telaTx = textura(360, 740, () => {});
const cel = new THREE.Group(); camera.add(cel);
caixa(0.074, 0.152, 0.009, M(0x1d2027, { roughness: 0.35 }), cel, 0, 0, 0);
plano(0.068, 0.144, new THREE.MeshBasicMaterial({ map: telaTx, toneMapped: false, color: 0xd8d8d8 }), cel, 0, 0, 0.0047);
const maoTx = textura(400, 400, (c) => {
  const p = ELENCO.mae;
  c.lineJoin = "round"; c.lineCap = "round";
  // manga
  c.beginPath(); c.moveTo(240, 400); c.lineTo(300, 250); c.lineTo(400, 270); c.lineTo(400, 400); c.closePath(); c.fillStyle = p.roupa; c.fill(); c.lineWidth = 8; c.strokeStyle = "#1d1518"; c.stroke();
  // palma por trás do celular + dedos na lateral esquerda + polegar
  c.beginPath(); c.roundRect(150, 170, 170, 130, 50); c.fillStyle = p.pele; c.fill(); c.stroke();
  for (let i = 0; i < 4; i++) { c.beginPath(); c.roundRect(40, 60 + i * 52, 80, 46, 23); c.fillStyle = p.pele; c.fill(); c.lineWidth = 7; c.stroke(); c.strokeStyle = p.peleS; c.lineWidth = 4; c.beginPath(); c.moveTo(70, 66 + i * 52); c.lineTo(70, 100 + i * 52); c.stroke(); c.strokeStyle = "#1d1518"; }
  c.beginPath(); c.roundRect(300, 60, 52, 150, 26); c.fillStyle = p.pele; c.fill(); c.lineWidth = 7; c.stroke();
});
const maoCel = recorte(maoTx, 0.17, 0.17, cel, 0.35); maoCel.position.set(0.012, -0.045, 0.012); maoCel.castShadow = false;
cel.visible = false;
// mão ilustrada pelo Codex segurando o celular; a tela verde vira buraco e a tela de verdade fica atrás
let maoInfo = null; try { maoInfo = await (await fetch("/motor3d/elenco/mae/mao-celular.json")).json(); } catch (e) {}
const maoCelTx = maoInfo ? await carregaSpr("mae", "mao-celular") : null;
if (maoCelTx && maoInfo) {
  cel.children.forEach((o) => (o.visible = false));
  const Hm = 0.25, Wm = Hm * maoInfo.w / maoInfo.h;
  const img = new THREE.Mesh(new THREE.PlaneGeometry(Wm, Hm), new THREE.MeshStandardMaterial({ map: maoCelTx, transparent: true, alphaTest: 0.04, roughness: 1, emissive: 0xffffff, emissiveMap: maoCelTx, emissiveIntensity: 0.6 }));
  img.position.set(0, -0.035, 0.001); cel.add(img);
  const sw = (maoInfo.x1 - maoInfo.x0) * Wm, sh = (maoInfo.y1 - maoInfo.y0) * Hm;
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(sw * 1.02, sh * 1.02), new THREE.MeshBasicMaterial({ map: telaTx, toneMapped: false, color: 0xd8d8d8 }));
  tela.position.set(((maoInfo.x0 + maoInfo.x1) / 2 - 0.5) * Wm, -0.035 + (0.5 - (maoInfo.y0 + maoInfo.y1) / 2) * Hm, -0.0005); cel.add(tela);
}
const punhoTx2 = await carregaSpr("mae", "punho");
let punho2 = null;
if (punhoTx2) {
  const Hp = 0.26, Wp = Hp * punhoTx2.image.width / punhoTx2.image.height;
  punho2 = new THREE.Mesh(new THREE.PlaneGeometry(Wp, Hp), new THREE.MeshStandardMaterial({ map: punhoTx2, transparent: true, alphaTest: 0.04, roughness: 1, emissive: 0xffffff, emissiveMap: punhoTx2, emissiveIntensity: 0.55 }));
  punho2.visible = false; camera.add(punho2);
}
// mão em 1ª pessoa desenhada pelo Codex (c.mao = {spr: "cearense/mao-garrafa", mov: "bebe"|"segura"|"fosforo", muda: [{aos, spr}]})
const maoPOV = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ transparent: true, alphaTest: 0.04, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.4 }));
maoPOV.visible = false; camera.add(maoPOV);
const luzMao = new THREE.PointLight(0xff9a3a, 0, 1.2, 2); camera.add(luzMao);
// luz de preenchimento junto da câmera (leitura dos objetos em close)
const luzCam = new THREE.PointLight(0xffe6cc, 0.5, 2.5, 2); camera.add(luzCam);
// mão batendo na porta (corredor)
const punhoTx = textura(300, 300, (c) => { const p = ELENCO.mae; c.lineJoin = "round"; c.beginPath(); c.roundRect(60, 180, 180, 140, 30); c.fillStyle = p.roupa; c.fill(); c.lineWidth = 8; c.strokeStyle = "#1d1518"; c.stroke(); c.beginPath(); c.roundRect(50, 40, 200, 160, 70); c.fillStyle = p.pele; c.fill(); c.stroke(); c.strokeStyle = p.peleS; c.lineWidth = 5; for (const x of [100, 150, 200]) { c.beginPath(); c.moveTo(x, 50); c.lineTo(x, 110); c.stroke(); } });
const punho = recorte(punhoTx, 0.27, 0.27, SETS.corredor.g, 0.35); punho.visible = false;

// =====================================================================================
//  TELAS DO CELULAR
// =====================================================================================
const F = (p, w = 700) => `${w} ${p}px Oswald, "Segoe UI Emoji", sans-serif`;
function bolha(c, x, y, w, h, cor, dir) { c.fillStyle = cor === "#fff" ? "#202c33" : cor === "#d9fdd3" ? "#005c4b" : cor; c.beginPath(); c.roundRect(x, y, w, h, 16); c.fill(); }
function topoChat(c, nome, sub, cor = "#1f2c34") { c.fillStyle = "#0b141a"; c.fillRect(0, 0, 360, 740); c.fillStyle = cor; c.fillRect(0, 0, 360, 96); c.fillStyle = "#fff"; c.font = F(28); c.textAlign = "left"; c.fillText(nome, 86, 52); c.font = F(16, 400); c.fillText(sub, 86, 76); c.fillStyle = "#c9b393"; c.beginPath(); c.arc(46, 52, 24, 0, 7); c.fill(); }
let fotoLucas = null;
try { fotoLucas = await new Promise((ok, err) => { const im = new Image(); im.onload = () => ok(im); im.onerror = err; im.src = "/motor3d/cenarios/quarto_filho/foto-lucas-cantando.png"; }); } catch (e) {}
function telaJovens(c, modo, tc, dur) {
  topoChat(c, "JOVENS IBF 🔥", "Pr. Diego, Bia, Caio, Gui +38", "#2a2340");
  const msg = (y, nome, cor, txt, larg = 250) => { bolha(c, 14, y, larg, 64, "#fff"); c.fillStyle = cor; c.font = F(17); c.fillText(nome, 28, y + 24); c.fillStyle = "#e9edef"; c.font = F(23, 500); c.fillText(txt, 28, y + 52); };
  if (modo === "jovens_grupo") {
    msg(112, "Bia", "#f78fb3", "culto top hj 🙌"); msg(186, "Caio", "#7ed6df", "alguém tem foto do louvor?", 300);
    if (tc > dur * 0.45) { bolha(c, 14, 260, 200, 150, "#fff"); c.fillStyle = "#9b8cf2"; c.font = F(17); c.fillText("Gui", 28, 284); if (fotoLucas) c.drawImage(fotoLucas, 28, 294, 170, 104); }
  } else if (modo === "jovens_foto") {
    bolha(c, 14, 108, 332, 360, "#fff"); c.fillStyle = "#9b8cf2"; c.font = F(18); c.fillText("Gui", 28, 132);
    const z = 1 + Math.min(tc, 2) * 0.03; if (fotoLucas) { c.save(); c.beginPath(); c.rect(26, 142, 308, 300); c.clip(); c.drawImage(fotoLucas, 180 - 154 * z, 292 - 150 * z, 308 * z, 300 * z); c.restore(); }
    c.fillStyle = "#e9edef"; c.font = F(22, 600); c.fillText("o cantor 🎤", 28, 460);
  } else {
    bolha(c, 14, 100, 200, 132, "#fff"); if (fotoLucas) c.drawImage(fotoLucas, 24, 108, 180, 116);
    const reac = [["Bia", "#f78fb3", "KKKKKKKKKK"], ["Caio", "#7ed6df", "desafinado 🤣🤣"], ["Gui", "#9b8cf2", "o coralzinho voltou kkk"], ["Mari", "#feca57", "😂😂😂😂"], ["Caio", "#7ed6df", "manda o áudio pfv kkkk"]];
    const n = Math.min(reac.length, 1 + Math.floor(tc / 0.28));
    for (let i = 0; i < n; i++) { const [nome, cor, txt] = reac[i]; const y = 246 + i * 74; bolha(c, 14, y, 300, 64, "#fff"); c.fillStyle = cor; c.font = F(17); c.fillText(nome, 28, y + 24); c.fillStyle = txt.startsWith("desafinado") ? "#ff6b6b" : "#e9edef"; c.font = F(24, 600); c.fillText(txt, 28, y + 52); }
  }
}
function telaLider(c, t) {
  const gg = c.createLinearGradient(0, 0, 0, 740); gg.addColorStop(0, "#1d2b3a"); gg.addColorStop(1, "#0d141c"); c.fillStyle = gg; c.fillRect(0, 0, 360, 740);
  c.textAlign = "center"; c.fillStyle = "#aebac1"; c.font = F(22, 500); c.fillText("chamada de voz", 180, 110);
  const pul = 1 + 0.06 * Math.sin(t * 6); c.fillStyle = "#3b4a54"; c.beginPath(); c.arc(180, 250, 70 * pul, 0, 7); c.fill(); c.fillStyle = "#c9b393"; c.beginPath(); c.arc(180, 250, 62, 0, 7); c.fill();
  c.fillStyle = "#5a3d2c"; c.font = F(60); c.fillText("D", 180, 272);
  c.fillStyle = "#ffffff"; c.font = F(38); c.fillText("Pr. Diego", 180, 380); c.fillStyle = "#feca57"; c.font = F(24, 600); c.fillText("Líder dos Jovens", 180, 416);
  c.fillStyle = "#e53935"; c.beginPath(); c.arc(95, 620, 40, 0, 7); c.fill(); c.fillStyle = "#43a047"; c.beginPath(); c.arc(265, 620, 40 * pul, 0, 7); c.fill();
  c.fillStyle = "#fff"; c.font = F(36); c.fillText("✕", 95, 633); c.fillText("✆", 265, 633); c.textAlign = "left";
}
// ---- Parte 3: chamada em viva-voz, vídeo antigo do coral, mensagem do líder
let fotoCoral = null;
try { fotoCoral = await new Promise((ok, err) => { const im = new Image(); im.onload = () => ok(im); im.onerror = err; im.src = "/motor3d/cenarios/quarto_filho/video-coral.png"; }); } catch (e) {}
let fotoCulto = null;
try { fotoCulto = await new Promise((ok, err) => { const im = new Image(); im.onload = () => ok(im); im.onerror = err; im.src = "/motor3d/cenarios/quarto_filho/foto-culto.png"; }); } catch (e) {}
function telaP4(c, modo, t, dur) {
  if (["p4_digita", "p4_enviado", "p4_visto"].includes(modo)) {
    topoChat(c, "Pr. Diego", modo === "p4_visto" && t > dur * 0.5 ? "online" : "online", "#1f2c34");
    bolha(c, 14, 112, 270, 70, "#fff"); c.fillStyle = "#ffffff"; c.font = F(28); c.fillText("Canta comigo às 9?", 28, 158);
    if (modo === "p4_digita") { const txt = "Eu vou.", n = Math.floor(clamp(t / (dur * 0.8)) * txt.length);
      c.fillStyle = "#2a3942"; c.beginPath(); c.roundRect(14, 470, 332, 56, 28); c.fill(); c.fillStyle = "#e9edef"; c.font = F(26, 500); c.fillText(txt.slice(0, n) + (Math.floor(t * 3) % 2 ? "|" : ""), 32, 507);
      c.fillStyle = "#1b2329"; c.fillRect(0, 540, 360, 200); for (let r = 0; r < 3; r++) for (let k = 0; k < 10 - r; k++) { c.fillStyle = "#3b4a54"; c.beginPath(); c.roundRect(8 + k * 34.5 + r * 14, 556 + r * 60, 30, 50, 6); c.fill(); } }
    else { const k = modo === "p4_enviado" ? easeOut(clamp(t / 0.3)) : 1; c.globalAlpha = k; bolha(c, 190, 200, 156, 64, "#d9fdd3"); c.fillStyle = "#fff"; c.font = F(30); c.fillText("Eu vou.", 206, 244); c.globalAlpha = 1;
      c.fillStyle = modo === "p4_visto" && t > dur * 0.3 ? "#34b7f1" : "#999"; c.font = F(18); c.fillText(modo === "p4_enviado" ? "✓" : "✓✓", 310, 284); }
  } else if (modo === "p4_grupo" || modo === "p4_video" || modo === "p4_coracoes") {
    topoChat(c, "JOVENS IBF 🔥", "Pr. Diego, Bia, Caio, Gui +38", "#2a2340");
    bolha(c, 14, 108, 332, 300, "#fff"); c.fillStyle = "#feca57"; c.font = F(18); c.fillText("Pr. Diego", 28, 132);
    if (fotoCulto) { c.save(); c.beginPath(); c.roundRect(24, 142, 312, 230, 10); c.clip(); const z = modo === "p4_video" ? 1 + clamp(t / 2) * 0.05 : 1; c.drawImage(fotoCulto, 180 - 156 * z, 257 - 156 * z, 312 * z, 312 * z); c.restore(); }
    if (modo === "p4_video") { const k = clamp(t / 0.4); c.fillStyle = `rgba(255,255,255,${0.85 * (1 - k * 0.7)})`; c.beginPath(); c.arc(180, 257, 30, 0, 7); c.fill(); }
    c.fillStyle = "#e9edef"; c.font = F(21, 600); c.fillText("os desafinados de 2014 🎤🎤", 28, 396);
    if (modo === "p4_coracoes") { const reac = [["Bia", "#f78fb3", "❤️❤️❤️ que lindo"], ["Caio", "#7ed6df", "foi mal, Lucas. ❤️"], ["Gui", "#9b8cf2", "❤️"], ["Mari", "#feca57", "❤️❤️❤️❤️"], ["Pr. Diego", "#feca57", "canta de novo domingo que vem 🙌"]];
      const n = Math.min(reac.length, 1 + Math.floor(t / 0.32)); for (let i = 0; i < n; i++) { const [nome, cor, txt] = reac[i], y = 424 + i * 62; bolha(c, 14, y, 320, 54, "#fff"); c.fillStyle = cor; c.font = F(15); c.fillText(nome, 28, y + 20); c.fillStyle = "#e9edef"; c.font = F(21, 600); c.fillText(txt, 28, y + 44); } }
  } else if (modo === "p4_obrigado") {
    topoChat(c, "Lucas", "online", "#2b3a55"); const k = easeOut(clamp(t / 0.35)); c.globalAlpha = k;
    bolha(c, 14, 140, 320, 110, "#fff"); c.fillStyle = "#fff"; c.font = F(30); c.fillText("Obrigado por sentar", 28, 186); c.fillText("na frente, mãe. ❤️", 28, 226); c.globalAlpha = 1;
  }
}
function telaChamada(c, t) {
  const gg = c.createLinearGradient(0, 0, 0, 740); gg.addColorStop(0, "#14303a"); gg.addColorStop(1, "#0b141a"); c.fillStyle = gg; c.fillRect(0, 0, 360, 740);
  c.textAlign = "center"; c.fillStyle = "#c9b393"; c.beginPath(); c.arc(180, 200, 62, 0, 7); c.fill(); c.fillStyle = "#5a3d2c"; c.font = F(60); c.fillText("D", 180, 222);
  c.fillStyle = "#fff"; c.font = F(36); c.fillText("Pr. Diego", 180, 330);
  const s = 4 + Math.floor(t); c.fillStyle = "#25d366"; c.font = F(26, 500); c.fillText(`0:${String(s).padStart(2, "0")}`, 180, 370);
  for (let i = 0; i < 14; i++) { const hh = 4 + 26 * Math.abs(Math.sin(i * 1.3 + t * 5)) * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.7))); c.fillStyle = "#4b6a73"; c.fillRect(82 + i * 14, 440 - hh / 2, 7, hh); }
  const bt = [["🔊", "#f2f2f2", "#111"], ["🎤", "#2a3942", "#fff"], ["✕", "#e53935", "#fff"]];
  bt.forEach(([ic, bg, fg], i) => { const x = 80 + i * 100; c.fillStyle = bg; c.beginPath(); c.arc(x, 620, 36, 0, 7); c.fill(); c.fillStyle = fg; c.font = F(30); c.fillText(ic, x, 632); });
  c.fillStyle = "#aebac1"; c.font = F(16, 500); c.fillText("viva-voz", 80, 680); c.textAlign = "left";
}
function telaVideoCoral(c, t, dur) {
  topoChat(c, "Pr. Diego", "online", "#1f2c34");
  bolha(c, 14, 120, 320, 420, "#fff");
  c.save(); c.beginPath(); c.roundRect(24, 130, 300, 360, 12); c.clip();
  if (fotoCoral) { const z = 1 + clamp(t / 3) * 0.06; c.drawImage(fotoCoral, 174 - 150 * z, 310 - 180 * z, 300 * z, 360 * z); }
  else { c.fillStyle = "#3a2f4a"; c.fillRect(24, 130, 300, 360); }
  c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(24, 130, 300, 360);
  const k = clamp(t / 0.5); c.fillStyle = `rgba(255,255,255,${0.9 * (1 - k * 0.6)})`; c.beginPath(); c.arc(174, 310, 34, 0, 7); c.fill(); c.fillStyle = "#111"; c.beginPath(); c.moveTo(164, 292); c.lineTo(164, 328); c.lineTo(192, 310); c.closePath(); c.fill();
  c.restore();
  c.fillStyle = "#fff"; c.font = F(18, 500); c.fillText("🎥 0:41", 34, 476);
  c.fillStyle = "#e9edef"; c.font = F(22, 600); c.fillText("coral_2014.mp4", 28, 524);
}
function telaMsgLider(c, modo, t, dur) {
  topoChat(c, "Pr. Diego", modo === "msg_lider" && t < dur * 0.45 ? "digitando..." : "online", "#1f2c34");
  bolha(c, 14, 112, 200, 150, "#fff"); if (fotoCoral) { c.save(); c.beginPath(); c.roundRect(22, 120, 184, 134, 10); c.clip(); c.drawImage(fotoCoral, 22, 100, 184, 184 * fotoCoral.height / fotoCoral.width); c.restore(); }
  const z = modo === "msg_lider_zoom" ? 1.25 : 1; const on = modo === "msg_lider_zoom" || t > dur * 0.45;
  if (on) { const k = modo === "msg_lider_zoom" ? 1 : easeOut(clamp((t - dur * 0.45) / 0.25)); c.save(); c.globalAlpha = k; c.translate(14, 290); c.scale(z, z);
    bolha(c, 0, 0, 250, 70, "#fff"); c.fillStyle = "#ffffff"; c.font = F(28); c.fillText("Canta comigo às 9?", 14, 46); c.restore(); }
  else { bolha(c, 14, 290, 90, 44, "#fff"); for (let i = 0; i < 3; i++) { c.fillStyle = "#aebac1"; c.beginPath(); c.arc(38 + i * 20, 312 + Math.sin(t * 8 + i) * 3, 6, 0, 7); c.fill(); } }
}
function telaCama(tx, modo, t) {
  const c = tx.userData.ctx; c.fillStyle = "#0c0e14"; c.fillRect(0, 0, 360, 740);
  if (modo === "lider") telaLider(c, t);
  tx.needsUpdate = true;
}
function tela(modo, tc, dur) {
  const c = telaTx.userData.ctx; c.clearRect(0, 0, 360, 740); c.textAlign = "left";
  if (modo === "grupo_audio" || modo === "grupo_plateia" || modo === "grupo_apaga") {
    topoChat(c, "Família 🙏", "Tia Cida, Sogra, Lu, +11");
    bolha(c, 14, 120, 230, 60, "#fff"); c.fillStyle = "#b5476a"; c.font = F(16); c.fillText("Sogra", 26, 142); c.fillStyle = "#e9edef"; c.font = F(20, 400); c.fillText("Janta às 7 hein 🍲", 26, 168);
    bolha(c, 14, 196, 210, 60, "#fff"); c.fillStyle = "#3a7bd5"; c.font = F(16); c.fillText("Tia Cida", 26, 218); c.fillStyle = "#e9edef"; c.font = F(20, 400); c.fillText("Levo o pudim!!", 26, 244);
    if (modo === "grupo_audio") {
      c.fillStyle = "#1b2329"; c.fillRect(0, 640, 360, 100);
      c.fillStyle = "#e0312b"; c.beginPath(); c.arc(40, 690, 8 + 3 * Math.sin(tc * 8), 0, 7); c.fill();
      c.fillStyle = "#e9edef"; c.font = F(24, 500); c.fillText("1:47", 58, 699);
      for (let i = 0; i < 18; i++) { const hh = 6 + 22 * Math.abs(Math.sin(i * 1.7 + tc * 3)); c.fillStyle = "#666"; c.fillRect(120 + i * 8, 690 - hh / 2, 4, hh); }
      const k = clamp(tc / Math.max(0.8, dur * 0.9)); c.fillStyle = "#25d366"; c.beginPath(); c.arc(320, 690, 30 + 4 * k, 0, 7); c.fill(); c.fillStyle = "#fff"; c.font = F(28); c.fillText("➤", 306, 700);
    } else if (modo === "grupo_plateia") {
      bolha(c, 120, 280, 226, 70, "#d9fdd3"); c.fillStyle = "#cfd8dc"; c.font = F(18, 500); c.fillText("🎤 ▶ ━━━━━━━  1:47", 132, 322);
      const reac = ["😂 Tia Cida", "😮 Lu", "👀 Primo Zé", "😬 Sogra", "😂 Dani", "🙄 Cunhada"]; const n = Math.min(reac.length, Math.floor(tc * 4));
      for (let i = 0; i < n; i++) { bolha(c, 14, 370 + i * 54, 200, 44, "#fff"); c.fillStyle = "#e9edef"; c.font = F(20, 500); c.fillText(reac[i], 28, 400 + i * 54); }
      c.fillStyle = "#e0312b"; c.font = F(20); c.fillText("👁 visto por 14", 220, 360);
    } else {
      c.fillStyle = "#1b2329"; c.fillRect(0, 640, 360, 100); const k = clamp(tc / 0.6);
      c.fillStyle = "#e0312b"; c.font = F(36); c.fillText("🗑", 30 + (1 - k) * 160, 702); c.fillStyle = "#aebac1"; c.font = F(22, 500); c.fillText(k >= 1 ? "Áudio apagado" : "deslize pra cancelar", 110, 700);
    }
  } else if (modo.startsWith("jovens_")) { telaJovens(c, modo, tc, dur);
  } else if (modo === "lider_chamando") { telaLider(c, tc);
  } else if (modo.startsWith("p4_")) { telaP4(c, modo, tc, dur);
  } else if (modo === "chamada_viva") { telaChamada(c, tc);
  } else if (modo === "video_coral") { telaVideoCoral(c, tc, dur);
  } else if (modo.startsWith("msg_lider")) { telaMsgLider(c, modo, tc, dur);
  } else if (modo === "filho_chega") {
    const gg = c.createLinearGradient(0, 0, 0, 740); gg.addColorStop(0, "#1c2440"); gg.addColorStop(1, "#3b2a3f"); c.fillStyle = gg; c.fillRect(0, 0, 360, 740);
    c.fillStyle = "#fff"; c.textAlign = "center"; c.font = F(96, 500); c.fillText("23:58", 180, 170);
    const k = clamp(tc / 0.4); c.globalAlpha = k; c.fillStyle = "rgba(32,44,51,.95)"; c.beginPath(); c.roundRect(18, 260, 324, 120, 22); c.fill();
    c.textAlign = "left"; c.fillStyle = "#aebac1"; c.font = F(18, 600); c.fillText("💬 Lucas  ·  agora", 38, 296); c.fillStyle = "#ffffff"; c.font = F(28); c.fillText("Mãe, preciso te falar", 38, 334); c.font = F(24, 400); c.fillText("uma coisa", 38, 364); c.globalAlpha = 1;
  } else if (modo.startsWith("filho_")) {
    topoChat(c, "Lucas", modo === "filho_visto" && tc > dur * 0.5 ? "digitando..." : "online", "#2b3a55");
    bolha(c, 14, 130, 250, 62, "#fff"); c.fillStyle = "#e9edef"; c.font = F(24, 500); c.fillText("Mãe, preciso te falar", 28, 168);
    if (modo !== "filho_msg" || tc > 0.2) { bolha(c, 14, 206, 290, 96, "#fff"); c.fillStyle = "#ffffff"; c.font = F(30); c.fillText("Domingo eu não volto", 28, 244); c.fillText("pra igreja.", 28, 282); }
    if (modo === "filho_digita" || modo === "filho_pergunta") {
      const txt = "O que aconteceu, filho?"; const n = modo === "filho_digita" ? Math.floor(clamp(tc / (dur * 0.9)) * 12) : Math.floor(clamp(tc / (dur * 0.8)) * txt.length);
      c.fillStyle = "#2a3942"; c.beginPath(); c.roundRect(14, 470, 332, 56, 28); c.fill(); c.fillStyle = "#e9edef"; c.font = F(24, 500); c.fillText(txt.slice(0, n) + (Math.floor(tc * 3) % 2 ? "|" : ""), 32, 506);
      c.fillStyle = "#1b2329"; c.fillRect(0, 540, 360, 200); for (let r = 0; r < 3; r++) for (let k = 0; k < 10 - r; k++) { c.fillStyle = "#3b4a54"; c.beginPath(); c.roundRect(8 + k * 34.5 + r * 14, 556 + r * 60, 30, 50, 6); c.fill(); }
    }
    if (modo === "filho_visto") {
      bolha(c, 96, 330, 250, 60, "#d9fdd3"); c.fillStyle = "#ffffff"; c.font = F(23, 600); c.fillText("O que aconteceu, filho?", 110, 367);
      c.fillStyle = tc > dur * 0.35 ? "#34b7f1" : "#999"; c.font = F(18); c.fillText("✓✓", 310, 386);
      if (tc > dur * 0.55) { bolha(c, 14, 410, 90, 44, "#fff"); for (let i = 0; i < 3; i++) { c.fillStyle = "#aebac1"; c.beginPath(); c.arc(38 + i * 20, 432 + Math.sin(tc * 8 + i) * 3, 6, 0, 7); c.fill(); } }
    }
  }
  telaTx.needsUpdate = true;
}

// =====================================================================================
//  CÂMERAS
// =====================================================================================
const CAMS = {
  // casa (fim de tarde)
  casa_abre: { de: [2.6, 2.35, 2.4], para: [1.2, 1.75, 2.35], alvo: [-1.0, 0.95, -1.6], fov: 48 },
  pia_close: { de: [-0.55, 1.5, -1.15], para: [-0.82, 1.38, -1.5], alvo: [-1.2, 1.02, -2.45], fov: 44 },
  toalha_chao: { de: [-0.4, 1.3, -1.0], para: [-0.65, 0.95, -1.35], alvo: [-0.85, 0.02, -1.75], fov: 42 },
  porta_frente: { de: [1.4, 1.35, 2.2], para: [1.95, 1.25, 1.75], alvo: [3.1, 1.05, 0.8], fov: 44 },
  celular_casa: { de: [-0.2, 1.35, 0.6], para: [-0.35, 1.3, 0.4], alvo: [-1.2, 1.0, -2.0], fov: 40 },
  mae_rosto: { de: [-0.75, 1.32, -0.05], para: [-0.88, 1.28, -0.3], alvo: [-1.2, 1.22, -1.4], fov: 40 },
  mae_rosto_soco: { de: [-0.92, 1.28, -0.35], para: [-0.97, 1.27, -0.45], alvo: [-1.2, 1.23, -1.4], fov: 40, tremor: 2, pan: 0.03 },
  mae_medio: { de: [-0.3, 1.38, 0.65], para: [-0.6, 1.28, 0.3], alvo: [-1.2, 1.0, -1.4], fov: 42 },
  mae_medio_lado: { de: [-2.5, 1.32, 0.0], para: [-2.15, 1.27, -0.3], alvo: [-1.2, 1.08, -1.4], fov: 42 },
  mae_empurra: { de: [-0.75, 1.3, 1.6], para: [-0.95, 1.27, 0.05], alvo: [-1.2, 1.16, -1.4], fov: 40 },
  casa_afasta: { de: [-1.0, 1.3, -0.45], para: [0.6, 1.9, 1.9], alvo: [-1.2, 1.0, -1.5], fov: 44 },
  jovens_pia: { de: [-0.95, 1.5, 1.25], para: [-1.2, 1.44, 0.95], alvo: [-1.2, 1.05, -1.47], fov: 44, pan: 0.12 },
  macaneta: { de: [2.7, 1.12, 0.85], para: [2.83, 1.05, 0.68], alvo: [3.1, 1.0, 0.45], fov: 36, foco: 0.45 },
  marido_entra: { de: [0.55, 1.42, 2.05], para: [0.95, 1.37, 1.85], alvo: [2.45, 1.1, 0.8], fov: 46 },
  dois_plano: { de: [-0.6, 1.75, 2.5], para: [0.2, 1.65, 2.5], alvo: [0.5, 0.95, -0.4], fov: 54 },
  marido_rosto: { de: [1.4, 1.42, 1.48], para: [1.52, 1.4, 1.3], alvo: [2.2, 1.36, 0.7], fov: 40, tremor: 0.2 },
  mae_voto: { de: [-0.6, 1.48, 0.8], para: [-0.8, 1.42, 0.5], alvo: [-1.2, 0.98, -1.4], fov: 48 },
  pingo: { de: [-1.06, 1.2, -2.02], para: [-1.11, 1.13, -2.14], alvo: [-1.2, 1.06, -2.44], fov: 36, pan: 0.03, foco: 0.42 },
  escovas: { de: [-0.55, 1.18, -2.12], para: [-0.63, 1.1, -2.27], alvo: [-0.72, 1.0, -2.55], fov: 38, pan: 0.05 },
  marido_close: { de: [1.42, 1.45, 1.45], para: [1.55, 1.41, 1.28], alvo: [2.2, 1.36, 0.7], fov: 40 },
  sacola: { de: [1.35, 0.62, 1.8], para: [1.5, 0.64, 1.58], alvo: [2.2, 0.55, 0.7], fov: 48, pan: 0.06 },
  mae_empurra_lento: { de: [-0.82, 1.3, 0.35], para: [-0.95, 1.27, -0.2], alvo: [-1.2, 1.2, -1.4], fov: 40, pan: 0.1 },
  pov_marido: { de: [2.1, 1.6, 0.75], para: [1.55, 1.55, 0.3], alvo: [-1.2, 1.05, -2.2], fov: 46, pan: 0.04 },
  q_porta_baixo: { de: [0.15, 0.3, -0.75], para: [0.32, 0.42, -0.35], alvo: [1.0, 1.3, 1.9], fov: 52, pan: 0.1 },
  q_alto: { de: [1.5, 2.45, 1.45], para: [1.3, 2.35, 1.15], alvo: [-0.45, 0.5, -0.5], fov: 52 },
  q_costas_close: { de: [-0.22, 1.2, 0.72], para: [-0.29, 1.1, 0.42], alvo: [-0.35, 0.82, -0.3], fov: 42, pan: 0.1 },
  q_pov_porta: { de: [1.0, 1.55, 1.55], para: [0.85, 1.5, 1.15], alvo: [-0.35, 0.65, -0.3], fov: 44 },
  q_mae_rosto: { de: [0.58, 1.3, 0.05], para: [0.64, 1.28, 0.25], alvo: [0.75, 1.22, 0.95], fov: 40, pan: 0.08 },
  q_mae_rosto_soco: { de: [0.68, 1.27, 0.3], para: [0.69, 1.26, 0.35], alvo: [0.75, 1.23, 0.95], fov: 40, tremor: 2, pan: 0.02 },
  q_lucas_baixo: { de: [-0.22, 0.42, 0.75], para: [-0.28, 0.5, 0.5], alvo: [-0.35, 0.95, -0.3], fov: 46, pan: 0.08 },
  q_dois_perfil: { de: [-0.78, 1.12, 2.95], para: [-0.72, 1.05, 2.6], alvo: [-0.75, 0.68, -0.3], fov: 48, pan: 0.12 },
  q_alto_tras: { de: [-0.75, 2.35, 1.45], para: [-0.75, 2.25, 1.15], alvo: [-0.75, 0.6, -0.4], fov: 50, pan: 0.1 },
  q_relogio: { de: [0.3, 0.74, -0.88], para: [0.28, 0.7, -0.98], alvo: [0.25, 0.67, -1.3], fov: 34, pan: 0.02 },
  q_lucas_perfil_close: { de: [-0.2, 1.05, 0.42], para: [-0.26, 1.02, 0.26], alvo: [-0.35, 0.98, -0.3], fov: 38, pan: 0.04 },
  q_lucas_frente: { de: [-0.3, 1.0, 0.78], para: [-0.33, 0.98, 0.45], alvo: [-0.35, 0.83, -0.3], fov: 42, pan: 0.06 },
  q_lucas_close: { de: [-0.3, 1.04, 0.42], para: [-0.33, 1.02, 0.3], alvo: [-0.35, 0.98, -0.3], fov: 38, pan: 0.04 },
  q_mae_sentada_close: { de: [-1.0, 1.3, 0.8], para: [-1.06, 1.28, 0.62], alvo: [-1.15, 1.24, -0.32], fov: 40, pan: 0.06 },
  q_abraco: { de: [-0.7, 1.05, 2.6], para: [-0.72, 1.0, 2.2], alvo: [-0.75, 0.66, -0.3], fov: 46, pan: 0.12 },
  q_abraco_close: { de: [-0.72, 1.05, 0.95], para: [-0.74, 1.02, 0.72], alvo: [-0.75, 0.94, -0.3], fov: 40, pan: 0.06 },
  q_janela: { de: [0.55, 1.45, 0.65], para: [0.95, 1.52, 0.3], alvo: [1.8, 1.55, 0.0], fov: 44 },
  q_cel_cama: { de: [-1.1, 1.0, -0.42], para: [-1.2, 0.86, -0.55], alvo: [-1.25, 0.5, -0.78], fov: 40, pan: 0.05 },
  q_voto: { de: [-0.7, 1.2, 2.6], para: [-0.72, 1.15, 2.3], alvo: [-0.75, 0.48, -0.3], fov: 50, pan: 0.1 },
  q_produto: { de: [-0.58, 0.95, -0.3], para: [-0.66, 0.82, -0.48], alvo: [-0.72, 0.52, -0.88], fov: 40, pan: 0.06 },
  celular_quarto: { de: [0.45, 1.3, 0.95], para: [0.4, 1.28, 0.8], alvo: [-0.35, 0.9, -0.3], fov: 40 },
  produto_casa: { de: [0.65, 1.15, 0.45], para: [0.45, 1.0, 0.2], alvo: [0.05, 0.8, -0.15], fov: 40 },
  // corredor (noite)
  corredor_longo: { de: [0.4, 1.6, 1.6], para: [0.12, 1.42, 0.3], alvo: [0, 1.0, -5.5], fov: 48 },
  celular_corredor: { de: [0.2, 1.35, -1.0], para: [0.1, 1.3, -1.4], alvo: [0, 0.9, -5.5], fov: 40 },
  porta_filho: { de: [0.35, 0.45, -3.2], para: [0.2, 0.38, -3.7], alvo: [0, 0.45, -5.5], fov: 48 },
  porta_filho_perto: { de: [-0.2, 1.0, -3.6], para: [-0.08, 0.95, -4.0], alvo: [0.05, 0.9, -5.5], fov: 46, tremor: 0.2 },
  porta_mao: { de: [0.55, 1.42, -3.15], para: [0.38, 1.36, -3.45], alvo: [0.1, 1.25, -5.5], fov: 50 },
  mae_rosto_corr: { de: [0.3, 1.32, -1.45], para: [0.14, 1.28, -1.75], alvo: [0, 1.2, -2.6], fov: 40 },
  mae_senta: { de: [0.55, 1.45, -1.75], para: [0.22, 1.05, -2.3], alvo: [-0.5, 0.55, -3.4], fov: 46 },
  mae_sentada_rosto: { de: [-0.18, 0.86, -2.3], para: [-0.32, 0.8, -2.65], alvo: [-0.5, 0.68, -3.4], fov: 40, pan: 0.08 },
  mae_senta_empurra: { de: [0.1, 0.95, -1.6], para: [-0.25, 0.8, -2.55], alvo: [-0.5, 0.66, -3.4], fov: 40 },
  porta_abre: { de: [0.38, 0.8, -2.7], para: [0.34, 0.95, -3.4], alvo: [0.3, 1.18, -5.7], fov: 44, pan: 0.05 },
  mae_voto_corr: { de: [0.5, 1.25, -1.7], para: [0.35, 1.2, -2.0], alvo: [-0.42, 1.05, -3.6], fov: 50 },
  mae_rosto_soco_corr: { de: [0.08, 1.27, -1.85], para: [0.05, 1.26, -1.95], alvo: [0, 1.22, -2.6], fov: 40, tremor: 2, pan: 0.02 },
  ombro_porta: { de: [-0.5, 1.45, -1.25], para: [-0.38, 1.4, -1.6], alvo: [0.05, 0.95, -5.5], fov: 46 },
  fresta_pes: { de: [0.22, 0.15, -4.5], para: [0.1, 0.1, -4.9], alvo: [0, 0.03, -5.5], fov: 42, pan: 0.06 },
  macaneta_filho: { de: [0.62, 1.2, -4.5], para: [0.5, 1.1, -4.78], alvo: [0.3, 0.95, -5.47], fov: 42, pan: 0.06 },
  produto_corr: { de: [0.2, 1.25, -0.35], para: [0.35, 1.1, -0.55], alvo: [0.75, 0.88, -0.85], fov: 40 },
  // igreja
  igreja_corredor: { de: [0.3, 1.35, -1.0], para: [0.05, 1.0, -2.55], alvo: [0, 0.7, -4.25], fov: 46 },
  coral_close: { de: [0.18, 0.86, -3.3], para: [0.05, 0.82, -3.48], alvo: [0, 0.8, -4.2], fov: 40, pan: 0.08 },
  // teste do boneco articulado (igreja antiga)
  teste_dois: { de: [0.0, 1.25, -1.6], para: [0.0, 1.2, -2.2], alvo: [0, 0.95, -4.0], fov: 44, pan: 0.15 },
  teste_baixo: { de: [0.25, 0.45, -2.6], para: [0.1, 0.5, -2.95], alvo: [0, 1.2, -4.0], fov: 48, pan: 0.1 },
  teste_lucas: { de: [-0.55, 1.35, -2.75], para: [-0.5, 1.33, -3.05], alvo: [-0.45, 1.25, -4.0], fov: 40, pan: 0.08 },
  teste_diego: { de: [0.55, 1.38, -2.75], para: [0.5, 1.36, -3.05], alvo: [0.45, 1.28, -4.0], fov: 40, pan: 0.08 },
  // Parte 3
  coral_dois: { de: [0.05, 0.86, -2.6], para: [0.0, 0.82, -2.9], alvo: [0.0, 0.68, -4.2], fov: 48, pan: 0.1 },
  coral_lucas: { de: [-0.18, 0.86, -3.35], para: [-0.24, 0.82, -3.5], alvo: [-0.3, 0.8, -4.2], fov: 40, pan: 0.06 },
  coral_lider: { de: [0.48, 0.85, -3.12], para: [0.4, 0.83, -3.28], alvo: [0.32, 0.76, -4.2], fov: 42, pan: 0.06 },
  q_mae_s_close: { de: [-0.95, 1.1, 0.82], para: [-1.07, 1.05, 0.55], alvo: [-1.15, 0.98, -0.32], fov: 40, pan: 0.06 },
  q_mae_s_soco: { de: [-1.12, 1.03, 0.42], para: [-1.13, 1.02, 0.36], alvo: [-1.15, 0.99, -0.32], fov: 40, tremor: 2, pan: 0.02 },
  q_porta_fora: { de: [-0.45, 1.4, 2.95], para: [-0.55, 1.34, 2.55], alvo: [-0.75, 0.72, -0.4], fov: 46, pan: 0.08 },
  q_lucas_close2: { de: [-0.24, 1.05, 0.74], para: [-0.33, 1.0, 0.5], alvo: [-0.35, 0.94, -0.3], fov: 40, pan: 0.05 },
  q_lucas_perfil2: { de: [-0.02, 1.07, 0.74], para: [-0.19, 1.02, 0.48], alvo: [-0.35, 0.94, -0.3], fov: 40, pan: 0.05 },
  q_mae_s_perfil: { de: [-0.86, 1.08, 1.06], para: [-1.02, 1.03, 0.76], alvo: [-1.15, 0.92, -0.32], fov: 42, pan: 0.06 },
  // ---- Cearense em Belém: BELÉM (vindo de longe: cidade → rua → janela da avó)
  bl_chega: { de: [0.2, 15, 34], para: [0.85, 1.8, 3.4], alvoDe: [16, 13, -46], alvo: [0.8, 1.7, 0], fov: 50, ordem: true, sem_afasta: true, pan: 0, curva: "sai" },
  // ---- COZINHA da avó (cearense em x 0.55 z -0.15; avó em x -1.25 z -0.2; geladeira x 1.32; fogão x -1.22; relógio na parede direita)
  cz_voce_frente: { de: [0.62, 1.38, 1.05], para: [0.58, 1.36, 0.8], alvo: [0.55, 1.3, -0.15], fov: 40, pan: 0.08 },          // 2ª pessoa: olhando "você"
  cz_voce_close: { de: [0.47, 1.36, 0.98], para: [0.52, 1.35, 0.82], alvo: [0.55, 1.32, -0.15], fov: 38, pan: 0.05 },
  cz_voce_soco: { de: [0.56, 1.35, 0.74], para: [0.56, 1.35, 0.7], alvo: [0.55, 1.34, -0.15], fov: 40, tremor: 2, pan: 0.02 },
  cz_voce_lento: { de: [0.72, 1.42, 1.2], para: [0.6, 1.38, 0.78], alvo: [0.55, 1.36, -0.15], fov: 38, pan: 0.05, ordem: true },
  cz_ombro_avo: { de: [1.3, 1.6, 0.9], para: [1.15, 1.55, 0.65], alvo: [-0.9, 1.0, -0.75], fov: 46, pan: 0.1 },           // 3ª pessoa: por cima do ombro
  cz_avo_baixo: { de: [-0.85, 0.35, 1.05], para: [-0.95, 0.45, 0.85], alvo: [-1.25, 1.15, -0.2], fov: 50, pan: 0.1 },       // de baixo
  cz_avo_close: { de: [-1.1, 1.15, 0.98], para: [-1.17, 1.13, 0.78], alvo: [-1.25, 1.08, -0.2], fov: 40, pan: 0.05 },
  cz_avo_close2: { de: [-0.55, 1.13, 0.38], para: [-0.62, 1.12, 0.18], alvo: [-0.7, 1.05, -0.85], fov: 40, pan: 0.05 },
  cz_ombro_geladeira: { de: [0.25, 1.62, 0.8], para: [0.42, 1.58, 0.55], alvo: [1.93, 1.0, -0.75], fov: 46, pan: 0.08 },
  cz_garrafas: { de: [0.75, 0.95, -0.25], para: [0.95, 0.9, -0.27], alvo: [1.93, 0.85, -0.29], fov: 40, pan: 0.05 },
  cz_pov: { de: [0.72, 1.46, 0.58], para: [1.0, 1.42, 0.3], alvo: [1.93, 1.15, -0.6], fov: 50, pan: 0.1 },               // 1ª pessoa: olhos dele
  cz_pia: { de: [0.45, 1.65, 0.12], para: [0.35, 1.6, -0.12], alvo: [0.0, 1.05, -1.8], fov: 46, pan: 0.08 },
  cz_panela_cima: { de: [-1.22, 1.85, -0.82], para: [-1.22, 1.5, -0.88], alvo: [-1.22, 0.9, -0.95], fov: 44, pan: 0.05 },   // de cima
  cz_fogao: { de: [-1.0, 1.25, -0.2], para: [-1.1, 1.15, -0.45], alvo: [-1.22, 0.85, -1.38], fov: 44, pan: 0.08 },
  cz_relogio: { de: [1.2, 1.9, 0.85], para: [1.45, 1.93, 0.9], alvo: [1.985, 1.95, 0.95], fov: 36, pan: 0.04 },
  cz_pov_fosforo: { de: [-0.95, 1.56, -0.22], para: [-1.1, 1.45, -0.55], alvo: [-1.22, 0.9, -1.38], fov: 48, pan: 0.08 },
  cz_chama: { de: [-1.0, 0.96, -0.72], para: [-1.08, 0.93, -0.88], alvo: [-1.34, 0.86, -1.3], fov: 40, pan: 0.04 },
  cz_avo_porta: { de: [-0.82, 0.4, 1.1], para: [-0.92, 0.48, 0.9], alvo: [-1.25, 1.1, -0.2], fov: 50, pan: 0.1 },
  cz_avo_entrega: { de: [-0.95, 1.15, 1.25], para: [-1.05, 1.1, 1.0], alvo: [-1.25, 0.95, -0.2], fov: 44, pan: 0.06 },
  cz_cuia: { de: [0.2, 1.5, 1.08], para: [0.2, 1.22, 0.99], alvo: [0.2, 0.78, 0.9], fov: 40, pan: 0.04 },
  cz_voto: { de: [1.55, 1.72, 1.25], para: [1.0, 1.52, 0.78], alvo: [-0.7, 1.0, -0.85], fov: 48, pan: 0.14 },
  cz_voce_medio: { de: [0.62, 1.3, 1.18], para: [0.58, 1.28, 0.98], alvo: [0.55, 1.15, -0.15], fov: 40, pan: 0.06 },
  cz_voto2: { de: [1.4, 2.0, 1.3], para: [1.3, 1.9, 1.1], alvo: [-0.4, 0.9, -0.6], fov: 52, pan: 0.1 },
  // ---- CASA DE FARINHA (lembrança; avô no forno x -0.45; prensa x 1.1; bode)
  cf_longe: { de: [1.3, 1.95, 1.35], para: [0.95, 1.75, 0.95], alvo: [-0.5, 1.0, -0.95], fov: 50, pan: 0.12 },
  cf_prensa: { de: [1.45, 1.0, -0.2], para: [1.3, 0.85, -0.5], alvo: [1.1, 0.5, -1.4], fov: 42, pan: 0.05 },
  cf_balde: { de: [0.95, 1.4, -0.6], para: [0.95, 1.05, -0.66], alvo: [0.95, 0.34, -0.75], fov: 42, pan: 0.04 },
  cf_avo_baixo: { de: [0.25, 0.75, 0.75], para: [0.2, 0.8, 0.5], alvo: [0.1, 1.35, -0.3], fov: 52, pan: 0.06 },          // 1ª pessoa do menino, de baixo
  cf_bode: { de: [0.62, 0.78, 0.95], para: [0.56, 0.66, 0.7], alvo: [0.48, 0.33, -0.55], fov: 48, pan: 0.05 },
  cf_chao: { de: [-0.25, 1.15, 1.4], para: [-0.1, 0.95, 1.15], alvo: [0.4, 0.12, 0.05], fov: 46, pan: 0.08 },
  // ---- 264 HORAS: LAB (você em x 0.3 z -0.2; cientista em x -0.8 z -0.6; fliperama x 1.3; relógio parede direita z 0.5)
  lb_voce_frente: { de: [0.38, 1.36, 1.35], para: [0.34, 1.34, 1.1], alvo: [0.3, 1.28, -0.2], fov: 40, pan: 0.08 },
  lb_voce_close: { de: [0.22, 1.36, 1.15], para: [0.27, 1.35, 0.98], alvo: [0.3, 1.3, -0.2], fov: 38, pan: 0.05 },
  lb_voce_soco: { de: [0.3, 1.34, 0.9], para: [0.3, 1.34, 0.86], alvo: [0.3, 1.32, -0.2], fov: 40, tremor: 2, pan: 0.02 },
  lb_voce_lento: { de: [0.62, 1.42, 1.5], para: [0.3, 1.36, 0.95], alvo: [0.3, 1.32, -0.2], fov: 38, pan: 0.18, ordem: true },
  lb_voce_cima: { de: [0.6, 2.5, 0.85], para: [0.48, 2.3, 0.6], alvo: [0.3, 1.0, -0.2], fov: 46, pan: 0.08 },
  lb_ombro_cientista: { de: [-0.95, 2.05, 1.75], para: [-0.82, 1.98, 1.5], alvo: [0.3, 1.1, -0.2], fov: 46, pan: 0.1 },
  lb_cientista_baixo: { de: [-0.55, 0.45, 0.6], para: [-0.62, 0.55, 0.4], alvo: [-0.8, 1.5, -0.6], fov: 50, pan: 0.1 },
  lb_cientista_close: { de: [-0.62, 1.56, 0.75], para: [-0.69, 1.55, 0.55], alvo: [-0.8, 1.48, -0.6], fov: 40, pan: 0.05 },
  lb_relogio: { de: [0.85, 1.82, 0.28], para: [1.5, 1.93, 0.47], alvo: [1.985, 1.95, 0.5], fov: 36, pan: 0.06, ordem: true },
  lb_pov: { de: [0.05, 1.52, 0.45], para: [0.42, 1.42, -0.1], alvo: [1.3, 1.0, -1.3], fov: 50, pan: 0.16 },
  lb_fliperama: { de: [0.65, 1.3, -0.2], para: [0.85, 1.2, -0.5], alvo: [1.3, 1.05, -1.3], fov: 42, pan: 0.08 },
  lb_voto: { de: [1.35, 1.9, 1.4], para: [0.72, 1.58, 0.6], alvo: [-0.8, 1.25, -0.6], fov: 48, pan: 0.18 },
  lb_voto2: { de: [1.35, 2.15, 1.45], para: [1.2, 2.0, 1.2], alvo: [-0.2, 1.0, -0.5], fov: 52, pan: 0.1 },
  // ---- RUA 1964 (casa em z 0; placa em x 1.2 z 0.8; você em x 0.2 z 2.4)
  ru_chega: { de: [0.2, 14, 34], para: [0.8, 1.85, 3.6], alvoDe: [10, 12, -46], alvo: [0.77, 1.75, 0], fov: 50, ordem: true, sem_afasta: true, pan: 0, curva: "sai" },
  ru_longe: { de: [-3.2, 2.7, 6.2], para: [0.4, 2.2, 5.4], alvo: [1.2, 1.6, 0.8], fov: 50, pan: 0.16, ordem: true },
  ru_placa: { de: [0.45, 1.95, 3.1], para: [0.62, 1.9, 2.65], alvo: [1.2, 1.85, 0.8], fov: 42, pan: 0.06 },
  ru_baixo: { de: [-0.65, 0.5, 4.5], para: [-0.5, 0.6, 4.1], alvo: [1.2, 1.6, 1.0], fov: 52, pan: 0.1 },
  ru_jogador: { de: [0.5, 0.5, 3.7], para: [0.42, 0.6, 3.4], alvo: [0.2, 1.35, 2.4], fov: 48, pan: 0.08 },
  // ---- CAIU DO CÉU: AVIÃO (Juliane x -0.3 z -0.3; mãe x 0.32), CÉU (avião em z -14; queda em 0,0,0), SELVA (Juliane em 0,0)
  av_corredor: { de: [1.6, 1.6, 2.2], para: [1.1, 1.5, 1.6], alvo: [-0.3, 0.8, -0.5], fov: 50, pan: 0.16 },
  av_juliane: { de: [-0.22, 1.0, 1.05], para: [-0.27, 0.98, 0.8], alvo: [-0.3, 0.85, -0.3], fov: 40, pan: 0.08, tremor: 1.5 },
  av_dois: { de: [0.1, 1.08, 1.75], para: [0.03, 1.02, 1.4], alvo: [0.0, 0.8, -0.3], fov: 44, pan: 0.12 },
  av_janela: { de: [-0.55, 1.78, 0.25], para: [-0.62, 1.72, 0.0], alvo: [-0.7, 1.45, -0.9], fov: 42, pan: 0.1 },
  av_mae: { de: [0.38, 1.0, 1.05], para: [0.34, 0.98, 0.8], alvo: [0.32, 0.85, -0.3], fov: 40, pan: 0.08 },
  ce_chega: { de: [0, 26, 40], para: [0, 6, 8], alvoDe: [0, 0, -44], alvo: [0, 1.4, -14], fov: 50, ordem: true, sem_afasta: true, pan: 0, curva: "sai" },
  ce_aviao_longe: { de: [-7, 3, 6], para: [-3.5, 2.2, 1.5], alvo: [0, 1.4, -14], fov: 46, pan: 0.16 },
  ce_aviao: { de: [2.4, 2.4, -4.5], para: [1.2, 2.0, -7], alvo: [0, 1.4, -14], fov: 44, tremor: 2, pan: 0.16 },
  ce_aviao_perto: { de: [-1.8, 1.9, -8.5], para: [-0.9, 1.7, -10], alvo: [0, 1.4, -14], fov: 44, tremor: 3, pan: 0.16 },
  ce_queda: { de: [0.7, -2.4, 1.7], para: [0.4, -1.6, 1.3], alvo: [0, 0.7, 0], fov: 56, tremor: 2.5, pan: 0.16 },
  ce_queda_cima: { de: [0.6, 3.0, 1.3], para: [0.3, 2.4, 1.0], alvo: [0, 0.7, 0], fov: 52, tremor: 2, pan: 0.16 },
  ce_queda_longe: { de: [3.5, 1.6, 6.5], para: [2.2, 1.2, 4.5], alvo: [0, 0.7, 0], fov: 48, pan: 0.16 },
  sl_acorda_cima: { de: [0.6, 2.4, 1.3], para: [0.35, 2.0, 0.85], alvo: [0, 0.4, 0], fov: 46, pan: 0.12 },
  sl_longe: { de: [2.6, 3.6, 6.2], para: [1.6, 2.8, 4.6], alvo: [0, 0.6, 0], fov: 50, pan: 0.16, ordem: true },
  sl_close: { de: [0.22, 1.0, 1.45], para: [0.1, 0.95, 1.2], alvo: [0, 0.72, 0], fov: 40, pan: 0.1 },
  sl_rosto_sent: { de: [0.15, 0.85, 1.05], para: [0.08, 0.84, 0.9], alvo: [0, 0.78, 0], fov: 38, pan: 0.08 },
  sl_chama: { de: [0.22, 1.3, 1.55], para: [0.1, 1.28, 1.25], alvo: [0, 1.2, 0], fov: 40, pan: 0.1 },
  sl_rosto: { de: [0.18, 1.3, 1.3], para: [0.1, 1.28, 1.1], alvo: [0, 1.24, 0], fov: 38, pan: 0.08 },
  sl_pes: { de: [0.45, 0.28, 1.0], para: [0.3, 0.22, 0.75], alvo: [0, 0.1, 0], fov: 44, pan: 0.1 },
  sl_pai: { de: [1.0, 1.05, 0.95], para: [0.85, 0.98, 0.65], alvo: [0.6, 0.8, -0.6], fov: 44, pan: 0.1 },
  sl_pai_close: { de: [0.78, 1.0, 0.6], para: [0.72, 0.98, 0.42], alvo: [0.6, 0.95, -0.6], fov: 40, pan: 0.06 },
  sl_agua_cima: { de: [0.15, 1.7, 1.35], para: [0.05, 1.25, 1.12], alvo: [0, 0.03, 1.0], fov: 44, pan: 0.1, foco: 1.3 },
  sl_riacho: { de: [1.0, 1.15, 3.2], para: [-0.7, 1.0, 2.7], alvo: [-0.2, 0.7, 1.0], fov: 48, pan: 0.16, ordem: true },
  sl_balas_cima: { de: [0.42, 1.05, -0.05], para: [0.38, 0.75, -0.19], alvo: [0.35, 0.02, -0.3], fov: 42, pan: 0.06, foco: 0.72 },
  sl_copa: { de: [0.35, 0.4, 1.3], para: [0.22, 0.5, 1.05], alvo: [0, 2.6, -0.6], fov: 60, pan: 0.16 },
  sl_close_baixo: { de: [0.28, 0.7, 1.3], para: [0.2, 0.8, 1.05], alvo: [0, 1.4, 0], fov: 46, pan: 0.12 },
  sl_cabana: { de: [-0.6, 1.7, 2.8], para: [0.1, 1.5, 2.0], alvo: [1.6, 1.1, -1.8], fov: 48, pan: 0.16 },
  sl_cansada: { de: [0.55, 0.95, 0.3], para: [0.68, 0.92, 0.05], alvo: [1.0, 0.7, -1.2], fov: 42, pan: 0.1 },
  sl_madeireiros: { de: [-0.25, 0.45, 1.35], para: [-0.32, 0.55, 1.1], alvo: [-0.6, 1.2, -0.4], fov: 50, pan: 0.12 },
  sl_canoa: { de: [1.6, 1.4, 3.4], para: [0.4, 1.3, 3.1], alvo: [0, 0.4, 1.0], fov: 48, pan: 0.16 },
  sl_heroi: { de: [0.75, 0.32, 1.8], para: [0.2, 0.55, 1.05], alvo: [0, 1.25, 0], fov: 48, pan: 0.2, ordem: true },
  sl_poltronas: { de: [1.0, 1.25, 1.4], para: [0.75, 1.0, 0.95], alvo: [0.3, 0.5, -0.6], fov: 46, pan: 0.14 },
  // ---- O LAÇO: CERRADO em camadas (filhote em 0,0 deitado; menino em x 0.95 z 0.9)
  cr_close_lobo: { de: [0.35, 0.55, 1.6], para: [0.25, 0.5, 1.3], alvo: [0, 0.3, 0], fov: 40, pan: 0.08 },
  cr_lobo_baixo: { de: [0.7, 0.16, 1.0], para: [0.55, 0.18, 0.8], alvo: [0, 0.3, 0], fov: 44, pan: 0.1 },
  cr_ombro: { de: [1.55, 1.5, 2.6], para: [1.4, 1.42, 2.25], alvo: [0, 0.3, 0], fov: 44, pan: 0.12 },
  cr_largo: { de: [3.2, 2.0, 6.5], para: [2.0, 1.5, 4.6], alvo: [0.3, 0.6, -1], fov: 46, pan: 0.2, ordem: true },
  cr_estaca: { de: [0.1, 0.5, 1.2], para: [-0.1, 0.42, 0.95], alvo: [-0.45, 0.15, -0.05], fov: 40, pan: 0.06 },
  cr_lanterna: { de: [0.9, 0.9, 1.8], para: [0.7, 0.85, 1.5], alvo: [-6.5, 1.1, -11], fov: 38, pan: 0.1 },
  cr_pov: { de: [0.85, 1.35, 1.25], para: [0.7, 1.2, 1.05], alvo: [0, 0.2, 0], fov: 50, pan: 0.06 },
  cr_voce: { de: [1.05, 1.32, 2.5], para: [1.0, 1.3, 2.15], alvo: [0.95, 1.2, 0.9], fov: 40, pan: 0.08 },
  cr_soco: { de: [0.97, 1.3, 2.4], para: [0.96, 1.3, 2.32], alvo: [0.95, 1.15, 0.9], fov: 40, tremor: 2, pan: 0.02 },
  cr_cacador: { de: [-1.2, 0.55, 0.2], para: [-1.35, 0.7, -0.3], alvo: [-1.8, 1.35, -2.6], fov: 46, pan: 0.1 },
  cr_voto: { de: [2.0, 1.75, 3.4], para: [1.7, 1.6, 2.9], alvo: [-1.0, 1.0, -2.0], fov: 46, pan: 0.16 },
  cr_voto2: { de: [2.6, 2.2, 4.4], para: [2.2, 2.0, 3.9], alvo: [-0.6, 0.9, -1.6], fov: 50, pan: 0.14 },
  // ---- A GUERRA DOS EMUS: o assunto do plano fica em (0,0); bando/caminhão andam no z -1,5
  gm_close: { de: [0.35, 1.42, 2.9], para: [0.22, 1.38, 2.35], alvo: [0, 1.2, 0], fov: 40, pan: 0.08 },
  gm_medio: { de: [1.1, 1.25, 5.0], para: [0.8, 1.2, 4.2], alvo: [0, 0.95, 0], fov: 42, pan: 0.14 },
  gm_baixo: { de: [0.75, 0.22, 2.6], para: [0.5, 0.26, 2.0], alvo: [0, 1.35, 0], fov: 50, pan: 0.1 },
  gm_largo: { de: [3.8, 2.4, 9.0], para: [2.6, 1.9, 6.6], alvo: [0, 1.0, -3], fov: 46, pan: 0.25, ordem: true },
  gm_cima: { de: [0.5, 7.6, 3.4], para: [0.3, 6.6, 2.6], alvo: [0, 0, -0.5], fov: 52, pan: 0.1 },
  gm_lado: { de: [1.2, 1.6, 11.5], para: [-0.6, 1.5, 10.4], alvo: [0, 1.2, -1.5], fov: 40, pan: 0.1, ordem: true, sem_afasta: true },
  gm_binoculo: { de: [0.0, 1.6, 7.0], para: [0.0, 1.6, 6.6], alvo: [0, 1.35, -10], fov: 14, pan: 0.05, tremor: 1.6, ordem: true },
  gm_ombro: { de: [0.55, 0.95, 2.6], para: [0.45, 0.85, 2.1], alvo: [0, 0.4, -7], fov: 46, pan: 0.06 },
  gm_duo: { de: [0.2, 1.3, 6.4], para: [0.1, 1.25, 5.6], alvo: [0, 1.0, 0], fov: 42, pan: 0.1 },
  gm_tanque: { de: [0.15, 0.08, 1.9], para: [0.1, 0.1, 1.5], alvo: [0, 1.5, 0], fov: 56, pan: 0.05, tremor: 2.5 },
  gm_bancada: { de: [0.6, 1.9, 6.0], para: [0.4, 1.7, 4.8], alvo: [0, 1.3, -2.5], fov: 44, pan: 0.15 },
};
if (IGR) Object.assign(CAMS, IGR.CAMS_IGREJA, {
  ig_jovens: { de: [-0.4, 1.55, 4.3], para: [-0.65, 1.48, 4.75], alvo: [-1.9, 0.9, 7.2], fov: 46, pan: 0.1 },
  ig_caio_close: { de: [-1.45, 1.3, 5.75], para: [-1.5, 1.24, 6.08], alvo: [-1.6, 0.92, 7.2], fov: 40, pan: 0.06 },
  ig_gui_close: { de: [-3.25, 1.3, 5.75], para: [-3.3, 1.24, 6.08], alvo: [-3.4, 0.92, 7.2], fov: 40, pan: 0.06 },
  ig_pov_lucas_fundo: { de: [-1.0, 2.05, -8.95], para: [-1.05, 2.0, -8.55], alvo: [-1.7, 0.95, 6.8], fov: 40, pan: 0.05 },
  ig_celular: { de: [0.9, 1.42, -4.5], para: [0.8, 1.4, -4.75], alvo: [0, 1.0, -6.5], fov: 44 },
  ig_bia_pe: { de: [-0.7, 1.62, 5.45], para: [-0.8, 1.56, 5.8], alvo: [-1.0, 1.42, 7.2], fov: 42, pan: 0.06 },
  ig_abraco: { de: [0.55, 1.36, -5.15], para: [0.38, 1.3, -5.5], alvo: [0.05, 1.0, -6.5], fov: 44, pan: 0.06 },
  ig_pov_lucas_mae: { de: [-0.72, 1.98, -8.95], para: [-0.8, 1.92, -8.45], alvo: [-1.6, 0.92, -5.3], fov: 40, pan: 0.05 },
  ig_frente_palco: { de: [1.6, 1.3, -3.6], para: [1.2, 1.25, -4.05], alvo: [0, 0.95, -6.5], fov: 46, pan: 0.08 },
  ig_gui_pe_close: { de: [0.78, 1.42, -5.3], para: [0.62, 1.38, -5.6], alvo: [0.45, 1.3, -6.4], fov: 40, pan: 0.06 },
  ig_lucas_pe_close: { de: [-0.58, 1.42, -5.4], para: [-0.46, 1.38, -5.7], alvo: [-0.3, 1.3, -6.6], fov: 40, pan: 0.06 },
});
if (DOC) Object.assign(CAMS, DOC.CAMS);
if (CASA) Object.assign(CAMS, CASA.CAMS_CASA, { cs_celular: { de: [-1.0, 1.32, 0.62], para: [-1.1, 1.3, 0.5], alvo: [-2.6, 0.95, -0.6], fov: 44 } });
const APELIDOS = { casa_real: { celular_mao: "cs_celular" }, igreja_real: { celular_mao: "ig_celular" }, quarto: { celular_mao: "celular_quarto" }, casa: { celular_mao: "celular_casa", mae_voto: "mae_voto", produto: "produto_casa", mae_rosto: "mae_rosto" }, corredor: { celular_mao: "celular_corredor", mae_rosto: "mae_rosto_corr", mae_rosto_soco: "mae_rosto_soco_corr", mae_voto: "mae_voto_corr", produto: "produto_corr" } };

// =====================================================================================
//  LETREIROS (DOM)
// =====================================================================================
const $ = (id) => document.getElementById(id);
const mostra = (id, sim) => $(id).classList.toggle("oculto", !sim);
const VERMELHAS = new Set(["vergonha", "molhada", "chão.", "enviar.", "plateia.", "pregar.", "parede.", "igreja.", "dois"]);
function legenda(t, c) {
  const el = $("legenda");
  if (c.enquete || c.enquete_fica || c.carimbo || (c.fim && t >= c.ws[c.ws.length - 1].f + 0.2) || t < (rot.capa?.ate || 0) || c.regra && t - c.ini < 2.4 || (c.versiculo && c.versiculo.so_texto && t > c.ws[c.ws.length - 1].f)) { el.innerHTML = ""; return; }
  const grupos = []; let gp = [];
  c.ws.forEach((w) => { gp.push(w); if (/[.?!:]$/.test(w.w) || gp.length >= 4 || (/,$/.test(w.w) && gp.length >= 2)) { grupos.push(gp); gp = []; } });
  if (gp.length) grupos.push(gp);
  let atual = grupos[0]; for (const gr of grupos) if (t >= gr[0].i - 0.05) atual = gr;
  const chave = (c.chave || "").toLowerCase().replace(/[.,:!?]/g, "");
  el.innerHTML = atual.filter((w) => t >= w.i - 0.04).map((w) => {
    const k = clamp((t - w.i + 0.04) / 0.12), esc = 1 + (1 - easeOut(k)) * 0.35;
    const limpo = w.w.toLowerCase().replace(/[.,:!?]/g, "");
    let cls = ""; if (chave && limpo === chave) cls = (c.chave_cor === "ver" || VERMELHAS.has(c.chave)) ? "ver" : "ama";
    return `<span class="${cls}" style="transform:scale(${esc.toFixed(3)})">${w.w}</span>`;
  }).join(" ");
}
function overlays(t, c) {
  const capa = rot.capa || {}, capaAte = capa.ate || 0;
  const es = rot.escolha; const esOn = es && t < es.ate;
  mostra("escolha", !!esOn);
  if (esOn) { const k = easeOut(clamp(t / 0.3)), sai = clamp((t - es.ate + 0.35) / 0.35); $("escolha").style.opacity = k * (1 - sai); $("escolha").style.transform = `scale(${0.85 + 0.15 * k})`;
    $("escolha").innerHTML = `<div class="t">VOCÊ ESCOLHEU</div><div class="op"><b>${es.n}</b>${es.texto}</div><div class="ok" style="transform:scale(${1 + 0.4 * (1 - easeOut(clamp((t - 0.45) / 0.25)))});opacity:${clamp((t - 0.45) / 0.1)}">✓</div>`; }
  $("parte").textContent = rot.parte || "PARTE 1";
  mostra("capa", t < capaAte);
  if (t < capaAte) { $("capa").querySelector(".s").textContent = capa.selo; $("capa").querySelector(".c1").textContent = capa.linha1; $("capa").querySelector(".c2").textContent = capa.linha2; $("capa").querySelector(".c3").textContent = capa.sub; }
  const fimOn = !!c.fim && t >= c.ws[c.ws.length - 1].f + 0.2;
  const hud = estadoAte(t, "hud");
  const ocupado = !!c.enquete || !!c.enquete_fica || fimOn;
  const PAINEL = rot.hud_estilo === "painel";
  mostra("hud", !PAINEL && t >= capaAte && hud && !fimOn);
  mostra("parte", !PAINEL && t >= capaAte && !fimOn);
  const cb = cenas[c.i], cc = cb.crono_cena;
  mostra("paineis", PAINEL && !!hud && !fimOn); mostra("crono", PAINEL && (!!rot.crono || !!cc) && !fimOn);
  if (PAINEL && hud) {
    const P = $("paineis"); const ia = hud.painel || {}; const ct = cb.conta;
    const mil = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    const contaV = (o) => mil(lerp(o.de, o.ate, ease(clamp((t - cb.ini - (o.aos || 0)) / (o.seg || Math.max(0.4, cb.dur * 0.8))))));
    P.querySelector(".ta").textContent = ia.titulo || ""; P.querySelector(".ic").textContent = ia.icones || "";
    const va = ia.barra ?? (typeof ia.valor === "number" ? ia.valor : 0);
    P.querySelector(".va").textContent = ct && (ct.p || "a") === "a" ? contaV(ct) : (ia.valor ?? "") + (typeof ia.valor === "number" ? "%" : ""); P.querySelector(".sa").textContent = ia.sub || "";
    P.querySelector(".barra i").style.width = Math.max(0, Math.min(100, va)) + "%";
    const pb = hud.painel_b;
    if (pb) { P.querySelector(".tb").textContent = pb.titulo || ""; P.querySelector(".vb").textContent = ct && ct.p === "b" ? contaV(ct) : (pb.valor ?? ""); P.querySelector(".lb").textContent = pb.lin || ""; P.querySelector(".sb").textContent = pb.sub || ""; }
    else { P.querySelector(".tb").textContent = "☀ " + hud.dia; P.querySelector(".vb").textContent = hud.hora; P.querySelector(".lb").textContent = "📍 " + hud.lugar; P.querySelector(".sb").textContent = hud.sol || ""; }
  }
  if (PAINEL && (rot.crono || cc)) { const cr = cc || rot.crono, t0 = cc ? cb.ini : 0;
    const resta = Math.max(0, cr.de - Math.max(0, t - t0 - (cr.aos || 0)) * (cr.taxa || 1)); const sT = cc ? Math.ceil(resta - 1e-6) : Math.floor(resta);
    $("crono").querySelector(".badge").textContent = cc ? (cc.badge || "") : (rot.parte || "PARTE 1"); $("crono").querySelector(".dig").textContent = `${Math.floor(sT / 60)}:${String(sT % 60).padStart(2, "0")}`; }
  mostra("binoculo", !!c.binoculo);
  const fal = c.falante && !fimOn && !c.carimbo; mostra("falante", !!fal); if (fal) $("falante").querySelector("span").textContent = c.falante;
  if (hud) {
    const [hh, mm] = hud.hora.split(":");
    $("hud").querySelector(".d span").textContent = hud.dia;
    $("hud").querySelector(".h").innerHTML = mm === undefined ? hh : `${hh}:${mm}`;
    $("hud").querySelector(".l").textContent = hud.lugar;
  }
  // cronômetro
  const iT = acha((x) => x.timer && x.timer.seg), iTf = acha((x) => x.timer === false);
  const timerOn = iT >= 0 && c.i >= iT && (iTf < 0 || c.i < iTf) && !fimOn;
  mostra("timer", timerOn && c.i === iT);
  $("hud").querySelector(".c").textContent = (hud && hud.alerta) || "";
  if (timerOn) { const ct = cenas[iT]; const resta = Math.max(0, ct.timer.seg - (t - ct.ini)); const m = Math.floor(resta / 60), s = Math.floor(resta % 60);
    $("timer").querySelector(".r").textContent = ct.timer.rotulo; $("timer").querySelector(".n").textContent = `${m}:${String(s).padStart(2, "0")}`; $("timer").style.top = "560px";
    if (c.i !== iT) $("hud").querySelector(".c").textContent = `${ct.timer.rotulo} ${m}:${String(s).padStart(2, "0")}`; }
  if (c.contador && hud) { const kc = clamp((t - c.ini) / Math.max(0.3, c.dur * 0.9)); const v = Math.round(lerp(c.contador.de, c.contador.ate, kc) / 10) * 10;
    $("hud").querySelector(".h").innerHTML = v.toLocaleString("pt-BR") + " M"; }
  // regra grande + regras no HUD
  const iR = acha((x) => x.regra); const cr = iR >= 0 ? cenas[iR] : null;
  const tr = cr ? t - cr.ini : -1;
  const grande = cr && tr >= 0.1 && tr < 2.8;
  mostra("regraG", grande);
  if (grande) { const k = easeOut(clamp((tr - 0.1) / 0.3)), voa = clamp((tr - 2.4) / 0.4);
    $("regraG").querySelector(".n").textContent = cr.regra.n; const pal = cr.regra.t.split(" "); $("regraG").querySelector(".t").innerHTML = pal.map((p, i) => i >= pal.length - 2 ? `<em>${p}</em>` : p).join(" ");
    $("regraG").querySelector(".u").textContent = cr.regra.sub; $("regraG").style.transform = `translateY(${-voa * 200}px) scale(${(0.7 + 0.3 * k) * (1 - voa * 0.5)})`; $("regraG").style.opacity = k * (1 - voa); }
  $("regraG").style.top = PAINEL ? "330px" : "";
  if (c.cartao && !grande && !c._sub) { const kc = ease(clamp((t - cenas[c.i].ini - 0.2) / 0.9)); mostra("regraG", true);
    $("regraG").querySelector(".n").textContent = c.cartao.n; const palc = c.cartao.t.split(" "); $("regraG").querySelector(".t").innerHTML = palc.map((p, i) => i >= palc.length - 2 ? `<em>${p}</em>` : p).join(" ");
    $("regraG").querySelector(".u").textContent = c.cartao.sub || ""; $("regraG").style.transform = `scale(${0.96 + 0.04 * kc})`; $("regraG").style.opacity = kc; }
  const lembr = c.luz === "lembranca";
  const regrasOn = cr && tr >= 2.8 && !lembr && !fimOn && t >= capaAte;
  const listaRegras = [...(rot.regras_anteriores || [])]; if (regrasOn) listaRegras.push({ n: cr.regra.n.replace("REGRA ", ""), t: cr.regra.t });
  $("regras").innerHTML = (!lembr && !fimOn && t >= capaAte) ? listaRegras.map((r) => `<div><b>${r.n}</b>${r.t}</div>`).join("") : "";
  const hudH = $("hud").offsetHeight || 170;
  $("regras").style.top = 58 + hudH + 8 + "px";
  // lista
  const iL = acha((x) => x.lista), iLF = acha((x) => x.lista_fim); const listaOn = iL >= 0 && (iLF < 0 || c.i < iLF) && t >= cenas[iL].ini + 0.25 && (iR < 0 || c.i < iR || iL > iR || rot.lista_fica) && !grande && !lembr && !c.versiculo && !c.enquete && !c.enquete_fica && !fimOn;
  mostra("lista", listaOn);
  if (listaOn) {
    const itens = cenas.filter((x) => x.lista_add && t >= x.ini + 0.35).map((x) => ({ ...x.lista_add, t0: x.ini + 0.35 }));
    $("lista").style.top = 58 + hudH + 12 + ($("regras").offsetHeight ? $("regras").offsetHeight + 10 : 0) + "px";
    $("lista").innerHTML = `<div class="tit">${cenas[iL].lista}</div>` + itens.map((it) => { const k = easeOut(clamp((t - it.t0) / 0.3));
      return `<div class="it ${it.ok ? "ok" : "no"}" style="opacity:${k};transform:translateX(${(1 - k) * -40}px)"><i>${it.ok ? "✓" : "✗"}</i><span>${it.t}${it.sub ? `<small>${it.sub}</small>` : ""}</span></div>`; }).join("");
  }
  // carimbo
  const ck = c.carimbo ? t - c.ini : -1; mostra("carimbo", ck >= 0);
  if (ck >= 0) { const txt = typeof c.carimbo === "string" ? c.carimbo : "ERRADO", sp = $("carimbo").querySelector("span");
    if (sp.textContent !== txt) sp.textContent = txt; sp.style.fontSize = Math.min(200, Math.round(800 / (txt.length * 0.5))) + "px";
    const k = easeOut(clamp(ck / 0.18)); $("carimbo").style.transform = `scale(${2.3 - 1.3 * k}) rotate(-8deg)`; $("carimbo").style.opacity = clamp(ck / 0.08); }
  // versículo
  mostra("vers", !!c.versiculo && t - c.ini > 0.3);
  if (c.versiculo) { $("vers").innerHTML = `“${c.versiculo.texto}”<small>${c.versiculo.ref}</small>`; $("vers").style.opacity = clamp((t - c.ini - 0.3) / 0.3); }
  // enquete
  const ce = c.enquete ? c : (c.enquete_fica ? cenas[c.i - 1] : null);
  mostra("enq", !!ce && !fimOn);
  if (ce && !fimOn) {
    const cores = ["#2fb35a", "#e0312b"]; const tempos = ce.enquete.palavras.map((p) => (ce.ws.find((w) => w.w === p) || ce.ws[0]).i);
    const k0 = easeOut(clamp((t - ce.ini) / 0.3));
    $("enq").innerHTML = `<div class="a" style="transform:scale(${0.8 + 0.2 * k0})">${ce.enquete.titulo1}</div><div class="b">${ce.enquete.titulo2}</div><div class="ops">` +
      ce.enquete.opcoes.map((o, i) => { const k = easeOut(clamp((t - tempos[i] + 0.05) / 0.25)); return `<div class="op" style="background:${cores[i]};opacity:${k};transform:scale(${0.8 + 0.2 * k})">${i + 1} · ${o.t}<small>${o.sub}</small></div>`; }).join("") +
      `</div><div class="rod" style="opacity:${c.enquete_fica ? 1 : 0}">COMENTA 1 OU 2 ↓</div>`;
  }
  // fim
  mostra("fim", fimOn);
  const esc = fimOn ? clamp((t - c.ws[c.ws.length - 1].f - 0.2) / 0.5) * 0.78 : 0;
  $("escuro").style.opacity = esc.toFixed(3);
  if (fimOn) { const k = easeOut(clamp((t - c.ws[c.ws.length - 1].f - 0.4) / 0.35)); $("fim").style.opacity = k; $("fim").style.transform = `scale(${0.8 + 0.2 * k})`;
    $("fim").querySelector(".t0").textContent = rot.titulo.split(" — ")[0].toUpperCase(); $("fim").querySelector(".f1").textContent = c.fim.texto; $("fim").querySelector(".f2").textContent = c.fim.sub; }
}

// grão
const grao = document.getElementById("grao").getContext("2d");
function desenhaGrao(f) { const img = grao.createImageData(540, 960); const d = img.data; let s = (f * 9301 + 49297) % 233280; for (let i = 0; i < d.length; i += 4) { s = (s * 9301 + 49297) % 233280; const v = (s / 233280) * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } grao.putImageData(img, 0, 0); }

// =====================================================================================
//  QUADRO
// =====================================================================================
window.renderAt = function (t) {
  let c = cenaEm(t);
  if (c.sub) { let k = -1; c.sub.forEach((sb, j) => { if (t - c.ini >= sb.aos) k = j; });
    // cada plano anda a câmera INTEIRA até o PRÓXIMO corte (antes ia até o fim da cena e o plano curto parecia parado)
    const ate = (j) => (c.sub[j + 1] && c.sub[j + 1].aos !== undefined ? c.sub[j + 1].aos : c.dur);
    if (k >= 0) { const sb = c.sub[k]; c = { ...c, ...sb, ini: c.ini + sb.aos, dur: (rot.sub_ate_corte ? ate(k) : c.dur) - sb.aos, _sub: k + 1 }; if (sb.tela === null) delete c.tela; }
    else if (rot.sub_ate_corte && c.sub[0].aos !== undefined) c = { ...c, dur: c.sub[0].aos }; }
  const tc = t - c.ini, u = clamp(tc / c.dur);
  const setNome = c.set; const S = SETS[setNome];
  for (const [n, s] of Object.entries(SETS)) s.g.visible = n === setNome;
  scene.background = (S.d && S.d.fundo) || new THREE.Color(0x000000);
  if (!scene.fog) scene.fog = new THREE.FogExp2(0x1a2240, 0);   // neblina fica SEMPRE ligada (ligar/desligar troca o shader e piscava branco)
  scene.fog.density = (S.d && S.d.nevoa) ? S.d.nevoa.density : 0; if (S.d && S.d.nevoa) scene.fog.color.copy(S.d.nevoa.color);
  const off = S.g.position;
  // câmera
  const nomeCam = (APELIDOS[setNome] && APELIDOS[setNome][c.cam]) || c.cam;
  const cam = CAMS[nomeCam] || CAMS.casa_abre;
  const k = cam.curva === "sai" ? easeOut(u) : ease(u);
  // mov_forte: o "afasta" do motor não pode anular a aproximação da câmera (o plano parecia parado na régua):
  // nesses planos começa no enquadramento fechado (para) e abre até o aberto (de) + afasta
  let camDe = cam.de, camPara = cam.para;
  if (rot.mov_forte && !cam.ordem && c.i % 3 !== 1 && V(...cam.para).distanceTo(V(...cam.alvo)) < V(...cam.de).distanceTo(V(...cam.alvo))) { camDe = cam.para; camPara = cam.de; }
  const p = V(...camDe).lerp(V(...camPara), k);
  const alvo = cam.alvoDe ? V(...cam.alvoDe).lerp(V(...cam.alvo), k) : V(...cam.alvo);
  if (c.cam_dy) { p.y += c.cam_dy; alvo.y += c.cam_dy; }
  // movimento de série: anda de lado e afasta (alternando por cena), como no Day 23 / Shorts
  const dirV = alvo.clone().sub(p).normalize(); const lat = new THREE.Vector3().crossVectors(dirV, V(0, 1, 0)).normalize();
  const lado = (c.i + (c._sub || 0)) % 2 ? 1 : -1, km = ease(u) - 0.5;
  const pan = Math.max(cam.pan ?? 0.26, rot.pan_min || 0, (rot.pan_rel || 0) * p.distanceTo(alvo));  // plano aberto: deslize proporcional à distância
  p.addScaledVector(lat, lado * pan * km); alvo.addScaledVector(lat, lado * pan * 0.45 * km);
  if (c.i % 3 !== 1 && !cam.sem_afasta) p.addScaledVector(dirV, -(0.22 + (rot.afasta_rel || 0) * p.distanceTo(alvo)) * ease(u));
  // câmera na mão: tremor lento + vibração fina
  const tre = (c.tremor || cam.tremor || 0.6) * 0.006;
  p.x += (ruido(t * 1.6, 1) * 2.2 + ruido(t * 7, 5) * 0.6) * tre; p.y += (ruido(t * 1.8, 2) * 2.2 + ruido(t * 7.5, 6) * 0.6) * tre;
  alvo.x += (ruido(t * 1.2, 3) * 3 + ruido(t * 6.5, 7) * 0.8) * tre; alvo.y += (ruido(t * 1.4, 4) * 3 + ruido(t * 6, 8) * 0.8) * tre;
  let fov = cam.fov || 42;
  if (c.carimbo) { const kq = clamp(tc / 0.25); fov *= 1 - 0.16 * Math.sin(Math.PI * kq); p.x += Math.sin(t * 90) * 0.012 * (1 - kq); }
  camera.fov = fov; camera.near = (S.d && S.d.near) || 0.02; camera.far = (S.d && S.d.far) || 200; camera.updateProjectionMatrix();
  camera.position.copy(p.clone().add(off)); camera.up.set(0, 1, 0); camera.lookAt(alvo.clone().add(off));
  // cortes naturais: "chicote" (giro rápido com borrão na entrada desta cena e na saída da anterior)
  const cenaBase = cenas[c.i], prox = cenas[c.i + 1];
  let chic = 0;
  if (cenaBase.transicao === "chicote") { const k = clamp((t - cenaBase.ini) / 0.2); chic = (1 - easeOut(k)) * (c.i % 2 ? 1 : -1); }
  if (prox && prox.transicao === "chicote") { const k = clamp((t - (prox.ini - 0.16)) / 0.16); chic = -(k * k) * ((c.i + 1) % 2 ? 1 : -1); }
  if (chic) camera.rotateY(chic * 0.55);
  window._chicote = Math.abs(chic);
  // celular na mão (inserto)
  const ehCel = !!c.tela;
  cel.visible = ehCel;
  if (ehCel) {
    const vibM = c.acao === "vibra" && (tc % 0.9) < 0.5;
    const mv = rot.celular_anda ? 1 : 0, ku = ease(u);
    cel.position.set(0.02 + Math.sin(t * 1.3) * 0.002 + (vibM ? Math.sin(t * 150) * 0.003 : 0) + mv * lado * 0.014 * (ku - 0.5), -0.01 + Math.sin(t * 1.7) * 0.002, -0.37 - mv * 0.035 * (1 - 2 * ku));
    cel.rotation.set(0.12, -0.18, 0.06 + Math.sin(t * 0.9) * 0.01);
    tela(c.tela, tc, c.dur);
  }
  bokeh.uniforms.focus.value = ehCel ? 0.37 : (cam.foco || camera.position.distanceTo(alvo.clone().add(off)));
  bokeh.uniforms.aperture.value = ehCel ? 0.004 : ((S.d && S.d.abertura) ?? 0.0035);
  bokeh.uniforms.maxblur.value = ehCel ? 0.012 : 0.007;
  // atores
  for (const a of Object.values(atores)) a.m.visible = false;
  for (const b of Object.values(bonecos)) b.grupo.visible = false;
  for (const m of Object.values(sprMalha)) m.visible = false;
  const lista = ehCel ? [] : (c.atores || []);
  for (const a of lista) {
    if (a.rig && bonecos[a.q]) {
      const b = bonecos[a.q]; b.grupo.visible = true;
      if (a.anda && a.anda.de) { const ka = ease(clamp(tc / (c.dur * 0.92))), D = a.anda.de, Pp = a.anda.para;
        b.grupo.position.set(off.x + lerp(D[0], Pp[0], ka), lerp(D[1], Pp[1], ka), off.z + lerp(D[2], Pp[2], ka)); }
      else b.grupo.position.set(off.x + a.x, a.y || 0, off.z + a.z);
      b.grupo.rotation.order = "YXZ";
      const vx = camera.position.x - b.grupo.position.x, vz = camera.position.z - b.grupo.position.z, vy = camera.position.y - b.grupo.position.y - 1.0;
      const elev = Math.atan2(vy, Math.hypot(vx, vz));                     // câmera no alto: inclina o desenho pra ela (não vira boneco de papel deitado)
      b.grupo.rotation.set(-Math.max(0, elev - 0.45) * 0.9, Math.atan2(vx, vz), 0);
      const fr = a.frente ?? (setNome === "igreja_real" ? [0, 1] : null);   // pra onde o personagem está virado (palco olha pra plateia: +z)
      const deCostas = fr ? (vx * fr[0] + vz * fr[1]) < -0.15 * Math.hypot(vx, vz) : false;
      // quem fala: as palavras depois do ":" da fala (ou todas, se não tiver ":")
      let falas = null;
      if (a.fala) { const k = c.ws.findIndex((w) => /:$/.test(w.w)); falas = k >= 0 ? c.ws.slice(k + 1) : c.ws; }
      b.atualiza(t, { ...estadoRig(a.q, t), expr: a.expr, falas, canta: !!a.canta, seed: a.q.length * 1.37 + (a.x || 0), costas: deCostas, brilho: a.brilho ?? (setNome.endsWith("_real") ? 0.07 : undefined), micMao: a.mic_mao ?? (setNome !== "igreja_real") });
      continue;
    }
    if (!ELENCO[a.q] && !(a.spr && sprTex[a.q + "/" + a.spr]) && !a.anda) continue;
    if (a.anda && sprTex[a.q + "/anda-1"]) {
      const k = a.anda.linear ? clamp(tc / (a.anda.seg || c.dur)) : ease(clamp(tc / (c.dur * 0.9)));
      const x = lerp(a.anda.de[0], a.anda.para[0], k), z = lerp(a.anda.de[1], a.anda.para[1], k);
      const andando = k < 0.98, hz = a.anda.hz || 3.6, fz = (a.n || 0) * 0.37;
      const quadro = andando ? (Math.floor((tc + fz) * hz) % 2 ? "anda-2" : "anda-1") : "anda-2";
      const m = malhaSpr(a.q, quadro, a.n || 0); if (!m) continue;
      m.visible = true; if (VETOR.has(setNome)) m.material.emissiveIntensity = a.brilho ?? 0.78;
      const bob = andando ? Math.abs(Math.sin((tc + fz) * hz * Math.PI)) * 0.025 : 0, es = a.esc || 1;
      m.scale.set((a.espelho ? -1 : 1) * es, es * (1 - bob * 0.3), es);
      m.position.set(off.x + x, bob + (a.y || 0), off.z + z);
      m.rotation.set(0, Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z), 0);
      continue;
    }
    if (a.spr && sprTex[a.q + "/" + a.spr]) {
      // escolhe o desenho: piscar (só na pose base), boca (fala), cantar
      let spr = a.spr, tMuda = c.ini;
      for (const mu of a.muda || []) { const wq = mu.palavra ? c.ws.find((w) => w.w.toLowerCase().startsWith(mu.palavra.toLowerCase())) : null;
        const t0 = wq ? wq.i - 0.05 : c.ini + (mu.aos || 0); if (t >= t0 && sprTex[a.q + "/" + mu.spr]) { spr = mu.spr; tMuda = t0; } }
      const temV = (v) => !!sprTex[a.q + "/" + spr + "-" + v];
      let boca = null;
      if (a.fala && (temV("a") || temV("o") || temV("e"))) {   // boca segue a voz: vogal da sílaba atual; fecha entre palavras
        const k = c.ws.findIndex((w) => /:$/.test(w.w)); const fs = k >= 0 && k < c.ws.length - 1 ? c.ws.slice(k + 1) : c.ws;
        const w = fs.find((x) => t >= x.i && t < x.f);
        if (w) { const vog = (w.w.normalize("NFD").replace(/[^a-zA-Z]/g, "").toLowerCase().match(/[aeiou]/g) || ["a"]);
          const pos = (t - w.i) / Math.max(0.05, w.f - w.i) * vog.length, j = Math.min(vog.length - 1, Math.floor(pos)), fr = pos - Math.floor(pos);
          if (fr > 0.15 || vog.length === 1) { const v = vog[j]; boca = v === "a" ? "a" : (v === "o" || v === "u") ? "o" : "e"; if (!temV(boca)) boca = ["a", "e", "o"].find(temV); } }
      }
      const fase = (t + a.x * 2.3 + a.z) % 3.6;
      if (boca) spr = spr + "-" + boca;
      else if (fase < 0.13 && temV("pisca")) spr = spr + "-pisca";
      else if (spr === "base" && fase < 0.12 && sprTex[a.q + "/pisca"]) spr = "pisca";
      else if (a.fala && sprTex[a.q + "/fala"] && Math.floor(t * 3.2) % 2) spr = "fala";
      const m = malhaSpr(a.q, spr, a.n || 0); if (!m) continue;
      m.visible = true; m.material.emissiveIntensity = a.brilho ?? (setNome.endsWith("_real") ? 0.12 : setNome === "quarto" ? 0.3 : VETOR.has(setNome) ? 0.78 : 0.5);
      const resp = Math.sin((t + a.x) * Math.PI * 2 / 3.4);
      const balanco = Math.sin((t + a.z) * 0.9) * 0.012;
      // entrada: pequeno "assentar" no começo da cena (antecipação/overshoot)
      const ent = clamp(Math.min(tc, t - tMuda + (tMuda === c.ini ? 1e9 : 0)) / 0.35), pulo = Math.sin(ent * Math.PI) * (1 - ent) * 0.06;
      { const es = a.esc || 1; m.scale.set((a.espelho ? -1 : 1) * es * (1 - resp * 0.006 + pulo * 0.3), es * (1 + resp * 0.012 - pulo * 0.5), es); }
      m.position.set(off.x + a.x, a.y || 0, off.z + a.z);
      if (a.deitado) { m.rotation.order = "YXZ"; m.rotation.set(-Math.PI / 2, a.giro || 0, 0); m.scale.set(1 + resp * 0.004, 1 + resp * 0.008, 1);
        const hh = m.geometry.parameters.height / 2, gg = a.giro || 0; m.position.x += Math.sin(gg) * hh; m.position.z += Math.cos(gg) * hh; }  // centro do desenho no centro da cama
      else { const vx = camera.position.x - m.position.x, vz = camera.position.z - m.position.z, el = Math.atan2(camera.position.y - m.position.y - 1.0, Math.hypot(vx, vz));
        m.rotation.order = "YXZ"; m.rotation.set(-Math.max(0, el - 0.45) * 0.9, Math.atan2(vx, vz), balanco + (c.queda ? Math.sin(t * 1.6) * 0.3 : 0)); }
      continue;
    }
    const A = ator(a.q); A.m.visible = true;
    const piscar = (t + a.x * 3) % 3.4 < 0.11;
    desenha(A.tx.userData.ctx, a.q, { pose: a.pose, expr: a.expr || "normal", t: t + a.x, piscar, suor: a.suor });
    A.tx.needsUpdate = true;
    A.m.position.set(off.x + a.x, A.h / 2, off.z + a.z);
    A.m.rotation.set(0, Math.atan2(camera.position.x - A.m.position.x, camera.position.z - A.m.position.z), 0);
  }
  // mão em 1ª pessoa (olhos do personagem)
  const mo = ehCel ? null : c.mao;
  maoPOV.visible = !!mo; luzMao.intensity = 0;
  if (mo) {
    let sp = mo.spr; for (const mu of mo.muda || []) if (tc >= (mu.aos || 0)) sp = mu.spr;
    const tx = sprTex[sp]; if (tx) { maoPOV.material.map = tx; maoPOV.material.emissiveMap = tx; maoPOV.material.needsUpdate = maoPOV.userData.sp !== sp; maoPOV.userData.sp = sp;
      const Hm = mo.altura || 0.27; maoPOV.scale.set(Hm * tx.image.width / tx.image.height, Hm, 1); }
    const ku = ease(u), bal = Math.sin(t * 1.4) * 0.003;
    if (mo.mov === "bebe") { maoPOV.position.set(0.03 - ku * 0.02, -0.15 + ku * 0.11 + bal, -0.42 + ku * 0.1); maoPOV.rotation.set(ku * 0.45, 0, -0.08 + ku * 0.06); }
    else if (mo.mov === "estende") { maoPOV.position.set(0.04 - ku * 0.03, -0.13 + ku * 0.04 + bal, -0.42 + ku * 0.07); maoPOV.rotation.set(-0.15 * ku, 0, 0.05); }
    else if (mo.mov === "fosforo") { maoPOV.position.set(0.0 + bal, -0.07 + Math.sin(t * 2.1) * 0.004, -0.38 + ku * 0.04); maoPOV.rotation.set(0.05, 0, Math.sin(t * 1.7) * 0.02);
      const aceso = !/apagad/.test(sp); luzMao.position.set(0, 0.05, -0.25); luzMao.intensity = aceso ? 0.12 + 0.05 * ruido(t * 12, 4) : 0; }
    else { maoPOV.position.set(0.02 + bal + (rot.celular_anda ? lado * 0.014 * (ku - 0.5) : 0), -0.08 + Math.sin(t * 1.7) * 0.003, -0.4 + (rot.celular_anda ? 0.035 * ku : 0)); maoPOV.rotation.set(0.08, -0.06, 0.04 + Math.sin(t * 0.9) * 0.01); }
  }
  // por set
  const d = S.d;
  if (d.poeira && !setNome.endsWith("_real")) animaPoeira(d.poeira, t); // a igreja real anima a própria poeira
  if (setNome === "casa") {
    const ciclo = (t % 1.3) / 1.3; d.gota.position.y = 1.2 - Math.pow(ciclo, 2) * 0.28; d.gota.visible = ciclo < 0.95; d.gota.scale.setScalar(ciclo < 0.15 ? 0.4 + ciclo * 4 : 1);
    const iAbre = acha((x) => x.acao === "porta_abre");
    let ang = 0; if (c.acao === "porta_abre") ang = ease(clamp(tc / 0.8)) * 1.25; else if (c.porta_aberta || (iAbre >= 0 && c.i > iAbre)) ang = 1.25;
    if (c.acao === "chave") { d.porta.rotation.y = Math.sin(t * 40) * 0.004 * (tc > 0.6 ? 1 : 0); d.macaneta.rotation.x = -ease(clamp((tc - 0.5) / 0.5)) * 0.9; } else { d.porta.rotation.y = ang; d.macaneta.rotation.x = 0; }
    d.fora.intensity = ang > 0.01 ? 4 : 0;
    d.livro.visible = !!c.produto;
    d.escovas.visible = !!c.escovas || c.luz === "lembranca";
  }
  if (setNome === "corredor") {
    const iAbre = acha((x) => x.acao === "porta_abre"), iPara = acha((x) => x.acao === "musica_para");
    let ang = 0; if (c.acao === "porta_abre") ang = ease(clamp((tc - 0.2) / 1.2)) * 0.85; else if (c.porta_aberta) ang = 0.85;
    d.porta.rotation.y = -ang;
    const pulso = c.i < iPara ? 0.85 + 0.15 * Math.sin(t * 7.5) * Math.sin(t * 3.1) : 1; // luz do quarto pulsando com a música
    d.luzQuarto.intensity = 6 * pulso; d.luzPorta.intensity = ang * 40; d.fresta.material.opacity = 0.9 * pulso;
    d.feixeQuarto.material.opacity = ang * 0.35;
    // sombra dos pés: anda de um lado pro outro atrás da porta; para quando o roteiro diz "para"
    const pesOn = c.pes || (c.acao === "musica_para");
    const parado = c.pes === "para" || c.acao === "macaneta" || c.acao === "porta_abre";
    const px = parado ? 0.06 : Math.sin(t * 1.1) * 0.24;
    d.pes.forEach((m) => { m.material.opacity = 0; });
    { const fc = d.frestaTx.userData.ctx; fc.globalCompositeOperation = "source-over"; fc.clearRect(0, 0, 256, 192);
      const gr = fc.createLinearGradient(0, 0, 0, 192); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      fc.fillStyle = gr; fc.fillRect(0, 0, 256, 192);
      if (pesOn || parado) { fc.globalCompositeOperation = "destination-out"; fc.fillStyle = "rgba(0,0,0,.92)";
        for (const j of [-1, 1]) { const passo = parado ? 0 : Math.sin(t * 4.4 + (j > 0 ? Math.PI : 0)) * 0.03; const cx = 128 + (px + j * 0.075 + passo) / 0.9 * 256;
          fc.beginPath(); fc.moveTo(cx - 13, 0); fc.lineTo(cx + 13, 0); fc.lineTo(cx + 30, 192); fc.lineTo(cx - 30, 192); fc.closePath(); fc.fill(); }
        fc.globalCompositeOperation = "source-over"; }
      d.frestaTx.needsUpdate = true; }
    d.mac.rotation.z = c.acao === "macaneta" ? ease(clamp((tc - 0.3) / 0.6)) * 0.55 : (c.acao === "porta_abre" || c.porta_aberta ? 0.55 : 0);
    punho.visible = c.acao === "quase_bate" && !punho2;
    if (punho2) {
      punho2.visible = c.acao === "quase_bate";
      const wb = c.bate ? c.ws.find((w) => w.w.toLowerCase().startsWith(c.bate)) : null;
      const t0 = wb ? wb.i : c.ini + 0.4;
      let ida = clamp((t - (t0 - 0.35)) / 0.35), toque = 0;
      for (const kq of [0.1, 0.42, 0.74]) toque = Math.max(toque, Math.exp(-Math.pow((t - t0 - kq) / 0.05, 2)));
      punho2.position.set(0.035, -0.08 + ease(ida) * 0.04, -0.4 + ease(ida) * 0.05 - toque * 0.035);
      punho2.rotation.z = -0.1 + ease(ida) * 0.06 + toque * 0.05;
    }
    if (punho.visible) { const kb = Math.sin(clamp(tc / (c.dur * 0.8)) * Math.PI); punho.position.set(0.15, 1.38, -5.5 + 0.22 + (1 - kb) * 0.25); punho.rotation.set(0, Math.atan2(camera.position.x - off.x - 0.15, camera.position.z - off.z - punho.position.z), 0); }
    d.livro.visible = !!c.produto;
  }
  if (setNome === "quarto") {
    let ang = 0; if (c.acao === "porta_abre") ang = ease(clamp((tc - 0.1) / 1.1)) * 1.3; else if (c.porta_aberta) ang = 1.3;
    d.porta.rotation.y = -ang; d.luzCorr.intensity = ang / 1.3 * 38;
    const comCel = (c.atores || []).some((a) => /sentado|perfil|mostra|viva|sorriso|olha/.test(a.spr || ""));
    d.luzCelLucas.intensity = comCel ? 0.3 * (0.92 + 0.08 * ruido(t * 5, 3)) : 0;
    // relógio: 00:0X, ponteiro de segundos dando tique a cada segundo
    const seg = Math.floor(t) % 60;
    if (d.ponteiros) { d.ponteiros[0].rotation.z = -(0.03) * Math.PI * 2; d.ponteiros[1].rotation.z = -(((rot.relogio_min ?? 5) + t / 60) / 60) * Math.PI * 2; d.ponteiros[2].rotation.z = -(seg / 60) * Math.PI * 2;
      d.ponteiros.forEach((pg) => pg.position.set((d.relCx ?? 0), (d.relCy ?? 0.12), 0.004)); }
    // celular dela vibrando na cama
    const vib = c.acao === "vibra" && (tc % 0.9) < 0.5;
    d.cel.position.x = -1.25 + (vib ? Math.sin(t * 160) * 0.004 : 0);
    d.luzCelCama.intensity = c.acao === "vibra" ? 0.22 : 0;
    telaCama(d.telaCamaTx, c.acao === "vibra" ? "lider" : "off", t);
    d.livro.visible = !!c.produto;
  }
  if (setNome === "cozinha") {
    const aberta = c.geladeira === "aberta";
    if (d.gel) d.gel.visible = !aberta || !d.gelA; if (d.gelA) d.gelA.visible = aberta; d.luzGel.intensity = aberta ? 0.45 : 0;
    // relógio: hora da cena (c.relogio "16:20") ou do HUD
    const hh = (c.relogio || (estadoAte(t, "hud") || {}).hora || "16:00").split(":").map(Number);
    const min = hh[1] + (c.relogio_anda ? clamp(tc / c.dur) * c.relogio_anda : 0);
    d.ponteiros[0].rotation.z = -(((hh[0] % 12) + min / 60) / 12) * Math.PI * 2; d.ponteiros[1].rotation.z = -(min / 60) * Math.PI * 2; d.ponteiros[2].rotation.z = -((Math.floor(t) % 60) / 60) * Math.PI * 2;
    d.tampo.visible = !!c.panela; if (d.panela) { d.panela.visible = !!c.panela; d.panela.scale.setScalar(1 + 0.006 * Math.sin(t * 9)); }
    d.toalha.visible = !!c.cuia; if (d.cuia) d.cuia.visible = !!c.cuia;
    const fogoOn = !!c.fogo && (c.fogo_aos === undefined || tc >= c.fogo_aos);
    animaChama(d.chama, t, fogoOn);
    const ferve = c.ferve ?? (fogoOn || !!c.panela);
    d.vapor.visible = !!ferve; if (ferve) animaVapor(d.vapor, t, c.ferve === "forte" ? 1.3 : 1);
  }
  // relâmpago (c.raio: pisca de vez em quando; "forte": clarão grande no começo)
  let rel = 0;
  if (c.raio) { const f = (tc + 0.4) % 1.7; rel = f < 0.08 ? 1 : f > 0.16 && f < 0.22 ? 0.6 : 0; if (c.raio === "forte" && tc < 0.25) rel = 1; }
  if (d && d.relampago) d.relampago.intensity = rel * (setNome === "ceu" ? 22 : 3.5);
  window._raio = rel;
  if (setNome === "ceu") {
    const cai = !!c.queda; if (d.aviao) d.aviao.visible = !cai;
    if (d.aviao && !cai) { d.aviao.position.y = 1.4 + Math.sin(t * 1.3) * 0.05 + (c.raio === "forte" ? Math.sin(t * 40) * 0.04 : 0); d.aviao.rotation.z = c.raio === "forte" ? -0.08 * clamp(tc / c.dur) : 0; }
    for (const m of d.nuvens) { const y = cai ? ((m.userData.y0 + tc * 7 + 12) % 24) - 12 : m.userData.y0 * 0.3 + 2; m.position.y = y; m.visible = cai; }
  }
  if (setNome === "selva") {
    if (d.agua) d.agua.material.map.offset.x = -t * 0.06;
    if (d.cabana) d.cabana.visible = !!c.cabana; if (d.balas) d.balas.visible = !!c.balas; if (d.poltronas) d.poltronas.visible = !!c.poltronas;
    if (d.canoa) { d.canoa.visible = !!c.canoa; if (c.canoa) { d.canoa.position.x = 2.3 - 3.2 * clamp(tc / c.dur); d.canoa.position.y = 0.45 + Math.sin(t * 2.2) * 0.015; } }
  }
  if (DOC && DOC.SETS.includes(setNome)) {
    window._raio = 0;
    DOC.anima(setNome, S.d, S.g, t, { cena: c, tc, u, camLocal: camera.position.clone().sub(off),
      flash: (v) => { window._raio = Math.max(window._raio || 0, v * 16); },
      nevoa: (cor, dens) => { scene.fog.color.set(cor); scene.fog.density = dens; },
      fundo: (cor) => { scene.background = new THREE.Color(cor); } });
  }
  if (setNome === "trigal" || setNome === "acude" || setNome === "estrada") {
    const alta = camera.position.y > 3;   // câmera de cima: o mato/trigo da frente sai (tapava o bando)
    (d.frente || []).forEach((m, i) => { if (m) { m.rotation.z = Math.sin(t * 1.3 + i) * 0.03; m.visible = !alta; } });
    (d.trigo || []).forEach((m, i) => { if (m) { m.rotation.z = Math.sin(t * 1.1 + i * 0.7) * 0.025; m.visible = !alta; } });
  }
  if (d.bando) { const on = !!c.bando; d.bando.visible = on; if (on) d.bando.position.x = 3 - (t - cenas[c.i].ini) * 1.8; }
  if (setNome === "cerrado") {
    const on = !!c.lanterna; if (d.lant) { d.lant.visible = on; if (on) { const k = clamp(tc / c.dur); d.lant.position.x = -7 + k * 1.5; d.lant.position.y = 1.0 + Math.abs(Math.sin(t * 5)) * 0.06; } }
    d.luzLant.intensity = on ? 5 + 2 * Math.sin(t * 9) : 0;
    d.frente.forEach((m, i) => { if (m) m.rotation.z = Math.sin(t * 1.3 + i) * 0.03; });
  }
  if (setNome === "lab") {
    animaRelogio(d.pont, c.relogio || (estadoAte(t, "hud") || {}).hora || "03:00", t);
    d.flipLuz.color.setHSL((t * 0.15) % 1, 0.9, 0.6); d.flipLuz.intensity = 0.8 + 0.3 * Math.abs(Math.sin(t * 3.1));
  }
  if (setNome === "farinha") {
    animaGotas(d.gotas, t); d.gotas.visible = !c.balde;
    if (d.balde) d.balde.visible = !!c.balde; d.fundoBalde.visible = !!c.balde;
    d.poca.visible = !!c.poca; if (c.poca) { const k = 0.25 + 0.75 * easeOut(clamp(tc / (c.dur * 0.9))); d.poca.scale.set(k, k * 0.62, 1); }
    d.brasa.intensity = 0.8 + 0.25 * ruido(t * 6, 3);
  }
  if (setNome === "igreja_real" && IGR) IGR.animaIgrejaReal(S.d, t, { cena: c, tc, u });
  if (setNome === "casa_real" && CASA) { CASA.animaCasaReal(S.d, t, { cena: c, tc, u }); if (S.d.livroP4) S.d.livroP4.visible = !!c.produto; }
  if (setNome === "igreja_real" && S.d.telaoCtx && c.telao === "letra") { // letra original da série no telão
    const g2 = S.d.telaoCtx, L = rot.letra || ["Mesmo torto eu vou cantar", "Com alegria vou louvar"], k = Math.floor((t * 0.25) % L.length);
    const gr = g2.createLinearGradient(0, 0, 0, 576); gr.addColorStop(0, "#0d1a3a"); gr.addColorStop(1, "#24123a"); g2.fillStyle = gr; g2.fillRect(0, 0, 1024, 576);
    g2.fillStyle = "rgba(255,255,255,.95)"; g2.font = "600 64px Oswald"; g2.textAlign = "center"; g2.fillText(L[k], 512, 270); g2.globalAlpha = 0.55; g2.font = "500 46px Oswald"; g2.fillText(L[(k + 1) % L.length], 512, 350); g2.globalAlpha = 1;
    S.d.telaoTx.needsUpdate = true; }
  animaPlateia(t, c, setNome === "igreja_real");
  const REAL = setNome.endsWith("_real");
  scene.environment = REAL ? S.d.envMap || null : null;
  renderer.toneMappingExposure = REAL ? (c.exposicao || rot.exposicao || (setNome === "casa_real" ? 1.25 : 1.45)) : ((S.d && S.d.exposicao) || 1.1);  // sombra na régua 30–55%
  bloom.strength = REAL ? 0.2 : setNome === "cozinha" ? 0.36 : 0.5; bloom.threshold = REAL ? 0.96 : 0.9; // palco com refletor estourava os bonecos
  // lembrança roxa
  let roxo = c.luz === "lembranca" ? 1 : 0; if (c.luz === "vira_lembranca") roxo = clamp(u * 1.6 - 0.4);
  $("roxo").style.opacity = (roxo * 0.55).toFixed(3);
  canvas.style.filter = (roxo > 0 ? `saturate(${1 - roxo * 0.5}) contrast(1.05) ` : "") + (window._chicote > 0.02 ? `blur(${(window._chicote * 9).toFixed(1)}px)` : "");
  luzCam.intensity = setNome === "casa" ? 0.5 : setNome === "igreja" ? 0.3 : setNome.endsWith("_real") ? 0.06 : (setNome === "cozinha" || setNome === "farinha") ? 0.2 : 0.12;
  composer.render();
  overlays(t, c); legenda(t, c);
  if (c.microssono) { const f = ((t - c.ini) % 1.25) / 1.25, pis = f < 0.42 ? Math.sin(f / 0.42 * Math.PI) : 0;
    $("escuro").style.opacity = Math.max(+$("escuro").style.opacity || 0, 0.96 * Math.pow(pis, 0.6)).toFixed(3); }
  // "escuro": passagem de tempo (escurece no fim da cena anterior e clareia no começo desta)
  { const cb = cenas[c.i], px = cenas[c.i + 1]; let e = 0;
    if (cb.transicao === "escuro") e = Math.max(e, 1 - easeOut(clamp((t - cb.ini) / 0.45)));
    if (px && px.transicao === "escuro") e = Math.max(e, clamp((t - (px.ini - 0.35)) / 0.35));
    if (e > 0) $("escuro").style.opacity = Math.max(+$("escuro").style.opacity || 0, e).toFixed(3); } desenhaGrao(Math.floor(t * 30));
  $("flash").style.opacity = c.carimbo ? (0.22 * (1 - clamp(tc / 0.2))).toFixed(3) : c.luz_forte ? (0.32 * easeOut(clamp(tc / 0.4)) * (0.85 + 0.15 * Math.sin(t * 9))).toFixed(3) : ((window._raio || 0) * 0.05).toFixed(3);
  return true;
};

await document.fonts.load("700 40px Oswald"); await document.fonts.load("40px Anton"); await document.fonts.ready;
await new Promise((r) => setTimeout(r, 600));
window.DURACAO = DURACAO;
window.CENAS = cenas.map((c) => ({ i: c.i, ini: c.ini, fim: c.t1, cam: c.cam, fala: c.fala }));
window._dbg = { scene, camera, THREE };
window.renderAt(0);
window.PRONTO = true;
