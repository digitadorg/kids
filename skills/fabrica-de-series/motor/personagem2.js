// Personagens 2D (estilo série animada: cabeça grande, olhos brancos com brilho, bochecha rosada, sombra macia, contorno grosso).
// desenha(ctx, quem, o) desenha no canvas 600x1000 (plano de 0,87 m x 1,45 m; crianças usam plano menor).
export const CW = 600, CH = 1000;
const L = "#1d1518";

export const ELENCO = {
  mae: { pele: "#b9805c", peleS: "#9a6447", cabelo: "#2a1a14", cabeloL: "#4a2e22", estilo: "coque", roupa: "#4f8a86", roupaS: "#3c6d6a", calca: "#5b6274", calcaS: "#474d5d", sapato: "#e9e2d6", cilios: true },
  mae_jovem: { pele: "#bd855f", peleS: "#9d6849", cabelo: "#2a1a14", cabeloL: "#4a2e22", estilo: "solto", roupa: "#c9a03f", roupaS: "#a5822f", calca: "#3e5a8a", calcaS: "#30466c", sapato: "#e9e2d6", cilios: true },
  marido: { pele: "#8c5b3f", peleS: "#714630", cabelo: "#17110e", cabeloL: "#2d221c", estilo: "curto", barba: true, roupa: "#c08a2e", roupaS: "#9c6f22", calca: "#34466a", calcaS: "#283753", sapato: "#3a2c24" },
  marido_jovem: { pele: "#916042", peleS: "#754a33", cabelo: "#17110e", cabeloL: "#2d221c", estilo: "curto", roupa: "#7a4a6e", roupaS: "#5e3855", calca: "#34466a", calcaS: "#283753", sapato: "#3a2c24" },
  filho_crianca: { pele: "#a46d4c", peleS: "#86553a", cabelo: "#1f1612", cabeloL: "#3a2a22", estilo: "cacho_curto", roupa: "#f1ece2", roupaS: "#d2cabb", gola: "#b3342c", calca: "#f1ece2", calcaS: "#d2cabb", sapato: "#2a2220", crianca: true },
  crianca2: { pele: "#e0b48f", peleS: "#c4936d", cabelo: "#6b3f1f", cabeloL: "#8c5a32", estilo: "maria", roupa: "#f1ece2", roupaS: "#d2cabb", gola: "#b3342c", calca: "#f1ece2", calcaS: "#d2cabb", sapato: "#2a2220", crianca: true, cilios: true },
  crianca3: { pele: "#7a4c33", peleS: "#603a27", cabelo: "#120d0b", cabeloL: "#2a1f1a", estilo: "curto", roupa: "#f1ece2", roupaS: "#d2cabb", gola: "#b3342c", calca: "#f1ece2", calcaS: "#d2cabb", sapato: "#2a2220", crianca: true },
};

const lerp = (a, b, k) => a + (b - a) * k;
function traco(ctx, lw = 7) { ctx.lineWidth = lw; ctx.strokeStyle = L; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(); }
function oval(ctx, x, y, rx, ry, cor, lw = 7, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fillStyle = cor; ctx.fill(); if (lw) traco(ctx, lw); }
// forma com sombra de um lado (luz vem da esquerda)
function sombreia(ctx, caminho, cor, corS, x0, x1, corte = 0.6, lw = 7) {
  caminho(); const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, cor); g.addColorStop(corte, cor); g.addColorStop(Math.min(1, corte + 0.08), corS); g.addColorStop(1, corS);
  ctx.fillStyle = g; ctx.fill(); if (lw) traco(ctx, lw);
}
function membro(ctx, pts, larg, cor, lw = 7) {
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.strokeStyle = L; ctx.lineWidth = larg + lw * 2; ctx.stroke(); ctx.strokeStyle = cor; ctx.lineWidth = larg; ctx.stroke();
}
export function mao(ctx, x, y, r, p, rot = 0, dedos = true) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath(); ctx.roundRect(-r, -r * 0.9, r * 2, r * 1.9, r * 0.75); ctx.fillStyle = p.pele; ctx.fill(); traco(ctx, 6);
  if (dedos) { ctx.strokeStyle = p.peleS; ctx.lineWidth = 3.5; for (const dx of [-0.4, 0.05, 0.5]) { ctx.beginPath(); ctx.moveTo(r * dx, -r * 0.85); ctx.lineTo(r * dx, -r * 0.25); ctx.stroke(); } }
  ctx.beginPath(); ctx.ellipse(-r * 0.95, r * 0.05, r * 0.38, r * 0.55, -0.5, 0, Math.PI * 2); ctx.fillStyle = p.pele; ctx.fill(); traco(ctx, 5);
  ctx.restore();
}

function cabelo(ctx, p, cx, cy, r, costas, fase) {
  const cachos = (lista, extra, cor) => { ctx.fillStyle = cor; lista.forEach(([x, y, rr]) => { ctx.beginPath(); ctx.arc(x, y, rr + extra, 0, Math.PI * 2); ctx.fill(); }); };
  let pts = [];
  const e = p.estilo;
  if (e === "coque" || e === "solto" || e === "cacho_curto" || e === "maria") {
    const raio = e === "cacho_curto" ? 1.0 : 1.08;
    for (let a = -Math.PI * 1.08; a <= 0.08; a += 0.21) pts.push([cx + Math.cos(a) * r * raio, cy + Math.sin(a) * r * raio * 0.98, r * (e === "cacho_curto" ? 0.24 : 0.3)]);
    if (e === "coque") pts.push([cx + Math.sin(fase) * 2, cy - r * 1.22, r * 0.42], [cx - r * 0.28, cy - r * 1.3, r * 0.28], [cx + r * 0.3, cy - r * 1.28, r * 0.28], [cx, cy - r * 1.5, r * 0.26]);
    if (e === "solto") for (let k = 0; k < 7; k++) { pts.push([cx - r * 1.05 + Math.sin(k) * 6, cy + k * r * 0.17, r * 0.27]); pts.push([cx + r * 1.05 - Math.sin(k) * 6, cy + k * r * 0.17, r * 0.27]); }
    if (e === "maria") pts.push([cx - r * 1.15, cy + r * 0.1, r * 0.3], [cx + r * 1.15, cy + r * 0.1, r * 0.3]);
    if (costas) pts.push([cx, cy, r * 0.95]);
    cachos(pts, 7, L); cachos(pts, 0, p.cabelo);
    ctx.fillStyle = p.cabeloL; pts.slice(0, Math.floor(pts.length / 3)).forEach(([x, y, rr]) => { ctx.beginPath(); ctx.arc(x - rr * 0.25, y - rr * 0.3, rr * 0.35, 0, Math.PI * 2); ctx.fill(); });
  } else { // curto
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.18, r * 1.04, r * 0.92, 0, Math.PI, 0); ctx.lineTo(cx + r * 1.0, cy - r * 0.05); ctx.lineTo(cx - r * 1.0, cy - r * 0.05); ctx.closePath();
    if (costas) { ctx.beginPath(); ctx.arc(cx, cy, r * 1.02, 0, Math.PI * 2); }
    ctx.fillStyle = p.cabelo; ctx.fill(); traco(ctx, 7);
    ctx.fillStyle = p.cabeloL; ctx.beginPath(); ctx.ellipse(cx - r * 0.35, cy - r * 0.7, r * 0.3, r * 0.12, -0.4, 0, Math.PI * 2); ctx.fill();
  }
}

function rosto(ctx, p, cx, cy, r, o) {
  const e = o.expr || "normal";
  // orelhas
  for (const s of [-1, 1]) { oval(ctx, cx + s * r * 0.98, cy + r * 0.12, r * 0.16, r * 0.22, s < 0 ? p.pele : p.peleS, 6); }
  // cabeça com sombra macia
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.2, cx, cy, r * 1.05);
  g.addColorStop(0, p.pele); g.addColorStop(0.72, p.pele); g.addColorStop(1, p.peleS);
  ctx.fillStyle = g; ctx.fill(); traco(ctx, 8);
  // franja
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r - 3, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = p.cabelo;
  if (p.estilo === "curto") { ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.78, r * 1.1, r * 0.45, 0, 0, Math.PI * 2); ctx.fill(); }
  else for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.arc(cx + i * r * 0.27, cy - r * 0.95 + Math.abs(i) * 3, r * 0.25, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  // bochechas
  ctx.globalAlpha = e === "triste" ? 0.18 : 0.33; oval(ctx, cx - r * 0.55, cy + r * 0.38, r * 0.17, r * 0.1, "#e8736b", 0); oval(ctx, cx + r * 0.55, cy + r * 0.38, r * 0.17, r * 0.1, "#e8736b", 0); ctx.globalAlpha = 1;
  // olhos
  const ex = r * 0.36, ey = cy + r * 0.07;
  const olhar = o.olhar || [0, 0];
  const fechado = ["olhos_fechados", "dormindo"].includes(e) || o.piscar;
  for (const s of [-1, 1]) {
    const x = cx + s * ex;
    if (e === "ri" || e === "alivio" || e === "canta") {
      ctx.beginPath(); ctx.arc(x, ey + r * 0.04, r * 0.13, Math.PI * 1.15, Math.PI * 1.85); ctx.lineWidth = 8; ctx.strokeStyle = L; ctx.stroke();
    } else if (fechado) {
      ctx.beginPath(); ctx.arc(x, ey - r * 0.03, r * 0.13, Math.PI * 0.12, Math.PI * 0.88); ctx.lineWidth = 8; ctx.strokeStyle = L; ctx.stroke();
      if (p.cilios) { ctx.beginPath(); ctx.moveTo(x + s * r * 0.13, ey); ctx.lineTo(x + s * r * 0.2, ey - r * 0.04); ctx.lineWidth = 5; ctx.stroke(); }
    } else {
      const grande = ["assustada", "surpresa"].includes(e);
      const ry = r * (grande ? 0.24 : 0.2), rx = r * (grande ? 0.2 : 0.17);
      oval(ctx, x, ey, rx, ry, "#fbf7f0", 6);
      const pr = r * (grande ? 0.07 : 0.1);
      const px = x + olhar[0] * rx * 0.45, py = ey + olhar[1] * ry * 0.45 + (grande ? 0 : r * 0.02);
      oval(ctx, px, py, pr, pr * 1.12, "#2b1d18", 0);
      oval(ctx, px - pr * 0.35, py - pr * 0.4, pr * 0.38, pr * 0.38, "#ffffff", 0);
      // pálpebra (cansado/brava/tensa)
      const pal = { cansado: 0.45, brava: 0.3, tensa: 0.18, triste: 0.28, decidida: 0.22, lembra: 0.15 }[e] || 0;
      if (pal) { ctx.save(); ctx.beginPath(); ctx.ellipse(x, ey, rx, ry, 0, 0, Math.PI * 2); ctx.clip(); ctx.fillStyle = p.pele;
        ctx.fillRect(x - rx - 2, ey - ry - 2, rx * 2 + 4, ry * 2 * pal + 2); ctx.restore();
        ctx.beginPath(); ctx.moveTo(x - rx, ey - ry + ry * 2 * pal); ctx.lineTo(x + rx, ey - ry + ry * 2 * pal); ctx.lineWidth = 6; ctx.strokeStyle = L; ctx.stroke(); }
      if (p.cilios) { ctx.beginPath(); ctx.moveTo(x + s * rx * 0.8, ey - ry * 0.6); ctx.lineTo(x + s * rx * 1.25, ey - ry * 0.95); ctx.lineWidth = 5; ctx.strokeStyle = L; ctx.stroke(); }
    }
    // sobrancelha
    const ang = { brava: -0.42, decidida: -0.25, tensa: 0.28, assustada: 0.38, triste: 0.4, cansado: 0.15, lembra: 0.2, surpresa: 0.1 }[e] || 0;
    const sobe = ["assustada", "surpresa"].includes(e) ? r * 0.08 : 0;
    ctx.save(); ctx.translate(x, ey - r * 0.34 - sobe); ctx.rotate(s * ang);
    ctx.beginPath(); ctx.moveTo(-r * 0.15, 0); ctx.lineTo(r * 0.15, 0); ctx.lineWidth = 10; ctx.strokeStyle = p.cabelo === "#6b3f1f" ? "#4a2a14" : L; ctx.stroke(); ctx.restore();
  }
  // nariz
  ctx.beginPath(); ctx.arc(cx + r * 0.02, cy + r * 0.3, r * 0.06, Math.PI * 0.15, Math.PI * 0.85); ctx.lineWidth = 5; ctx.strokeStyle = p.peleS; ctx.stroke();
  // barba
  if (p.barba) { ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r - 4, 0.1 * Math.PI, 0.9 * Math.PI); ctx.lineTo(cx - r * 0.6, cy + r * 0.45); ctx.quadraticCurveTo(cx, cy + r * 0.3, cx + r * 0.6, cy + r * 0.45); ctx.closePath(); ctx.fillStyle = "rgba(25,18,14,.55)"; ctx.fill(); ctx.restore(); }
  // boca
  const my = cy + r * 0.56; ctx.strokeStyle = L; ctx.lineWidth = 7;
  if (o.boca > 0.05 || e === "canta") {
    const b = e === "canta" ? 0.55 + 0.35 * Math.abs(Math.sin(o.t * 6)) : o.boca;
    oval(ctx, cx, my, r * (0.1 + b * 0.05), r * (0.05 + b * 0.12), "#6a2a24", 6);
  } else if (e === "ri") {
    ctx.beginPath(); ctx.moveTo(cx - r * 0.2, my - r * 0.05); ctx.quadraticCurveTo(cx, my + r * 0.3, cx + r * 0.2, my - r * 0.05); ctx.closePath(); ctx.fillStyle = "#6a2a24"; ctx.fill(); traco(ctx, 6);
  } else if (e === "assustada") {
    ctx.beginPath(); ctx.roundRect(cx - r * 0.16, my - r * 0.06, r * 0.32, r * 0.14, 6); ctx.fillStyle = "#fbf7f0"; ctx.fill(); traco(ctx, 5);
    ctx.beginPath(); ctx.moveTo(cx - r * 0.16, my + r * 0.01); ctx.lineTo(cx + r * 0.16, my + r * 0.01); ctx.lineWidth = 3; ctx.stroke();
  } else if (e === "surpresa") { oval(ctx, cx, my, r * 0.08, r * 0.1, "#6a2a24", 6); }
  else if (e === "alivio") { ctx.beginPath(); ctx.arc(cx, my - r * 0.12, r * 0.17, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke(); }
  else if (e === "triste" || e === "brava" || e === "cansado") { ctx.beginPath(); ctx.arc(cx, my + r * 0.1, r * 0.13, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); }
  else if (e === "tensa" || e === "lembra") { ctx.beginPath(); ctx.moveTo(cx - r * 0.11, my + r * 0.02); ctx.quadraticCurveTo(cx, my - r * 0.03, cx + r * 0.11, my + r * 0.03); ctx.stroke(); }
  else { ctx.beginPath(); ctx.moveTo(cx - r * 0.1, my); ctx.lineTo(cx + r * 0.1, my); ctx.stroke(); }
  // gota de suor
  if (o.suor) { ctx.beginPath(); const sx = cx + r * 0.82, sy = cy - r * 0.42 + (o.t * 18) % 20;
    ctx.moveTo(sx, sy - r * 0.16); ctx.quadraticCurveTo(sx + r * 0.12, sy + r * 0.02, sx, sy + r * 0.08); ctx.quadraticCurveTo(sx - r * 0.12, sy + r * 0.02, sx, sy - r * 0.16);
    ctx.fillStyle = "#8fd0ff"; ctx.fill(); traco(ctx, 4); }
}

function corpo(ctx, p, cx, ombroY, cintura, larg, costas) {
  const caminho = () => {
    ctx.beginPath(); ctx.moveTo(cx - larg * 0.5, ombroY + 26); ctx.quadraticCurveTo(cx - larg * 0.54, ombroY - 4, cx - larg * 0.3, ombroY - 10);
    ctx.lineTo(cx + larg * 0.3, ombroY - 10); ctx.quadraticCurveTo(cx + larg * 0.54, ombroY - 4, cx + larg * 0.5, ombroY + 26);
    ctx.lineTo(cx + larg * 0.55, cintura); ctx.quadraticCurveTo(cx, cintura + 18, cx - larg * 0.55, cintura); ctx.closePath();
  };
  sombreia(ctx, caminho, p.roupa, p.roupaS, cx - larg * 0.55, cx + larg * 0.55, 0.62, 8);
  if (!costas) {
    if (p.gola) { ctx.beginPath(); ctx.moveTo(cx - 44, ombroY - 8); ctx.lineTo(cx, ombroY + 40); ctx.lineTo(cx + 44, ombroY - 8); ctx.fillStyle = p.gola; ctx.fill(); traco(ctx, 5); }
    else { ctx.beginPath(); ctx.arc(cx, ombroY - 8, 32, 0.12 * Math.PI, 0.88 * Math.PI); ctx.lineWidth = 6; ctx.strokeStyle = L; ctx.stroke(); }
    ctx.strokeStyle = "rgba(0,0,0,.18)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - larg * 0.18, cintura - 40); ctx.quadraticCurveTo(cx - larg * 0.1, cintura - 70, cx - larg * 0.2, cintura - 100); ctx.stroke();
  }
}

// o = { pose, expr, t, piscar, boca, suor }
export function desenha(ctx, quem, o) {
  const p = ELENCO[quem];
  ctx.clearRect(0, 0, CW, CH);
  const t = o.t || 0, pose = o.pose || "em_pe";
  const resp = Math.sin(t * Math.PI * 2 / 3.6);
  const balanca = pose === "canta" ? Math.sin(t * 2.4) * 0.05 : Math.sin(t * 0.9) * 0.012;
  ctx.save(); ctx.translate(CW / 2, CH); ctx.rotate(balanca); ctx.translate(-CW / 2, -CH);
  const cx = 300, chao = 985, r = 150;
  const costas = pose === "de_costas";
  if (pose === "sentada_chao") {
    // sentada no chão abraçando os joelhos (de frente)
    const hy = 520 - resp * 3;
    cabelo(ctx, p, cx, hy, r, false, t);
    // pés e canelas
    for (const s of [-1, 1]) { oval(ctx, cx + s * 70, chao - 22, 58, 24, p.sapato, 6); }
    const caminhoPernas = () => { ctx.beginPath(); ctx.roundRect(cx - 150, 700, 300, 270, 90); };
    sombreia(ctx, caminhoPernas, p.calca, p.calcaS, cx - 150, cx + 150, 0.6, 8);
    corpo(ctx, p, cx, 690, 900, 250, false);
    // joelhos na frente
    for (const s of [-1, 1]) oval(ctx, cx + s * 62, 770, 70, 62, s < 0 ? p.calca : p.calcaS, 7);
    // braços abraçando
    membro(ctx, [[cx - 125, 715], [cx - 140, 820], [cx - 30, 830]], 52, p.roupa);
    membro(ctx, [[cx + 125, 715], [cx + 140, 820], [cx + 30, 830]], 52, p.roupaS);
    mao(ctx, cx - 26, 828, 26, p, 0.2); mao(ctx, cx + 26, 828, 26, p, -0.2);
    rosto(ctx, p, cx, hy + 60, r, { ...o, t });
    ctx.restore(); return;
  }
  const ombroY = 470 - resp * 3, cintura = 700, hy = 255 - resp * 4 + (pose === "celular" ? 8 : 0);
  // pernas
  const passo = pose === "anda" ? Math.sin(t * 7) : 0;
  for (const s of [-1, 1]) {
    const dx = s * 52 + (s * passo * 20);
    membro(ctx, [[cx + s * 50, cintura], [cx + dx, chao - 30]], 82, s < 0 ? p.calca : p.calcaS);
    oval(ctx, cx + dx + s * 10, chao - 16, 58, 24, p.sapato, 6);
  }
  if (!costas) cabelo(ctx, p, cx, hy, r, false, t);
  corpo(ctx, p, cx, ombroY, cintura, 250, costas);
  const oE = [cx - 118, ombroY + 30], oD = [cx + 118, ombroY + 30];
  const ladoE = p.roupa, ladoD = p.roupaS;
  if (pose === "celular") {
    membro(ctx, [oE, [cx - 130, ombroY + 170], [cx - 42, ombroY + 150]], 54, ladoE);
    membro(ctx, [oD, [cx + 130, ombroY + 170], [cx + 42, ombroY + 150]], 54, ladoD);
    const g = ctx.createRadialGradient(cx, ombroY + 110, 4, cx, ombroY + 110, 150); g.addColorStop(0, "rgba(170,215,255,.5)"); g.addColorStop(1, "rgba(170,215,255,0)");
    ctx.fillStyle = g; ctx.fillRect(cx - 150, ombroY - 40, 300, 300);
    ctx.beginPath(); ctx.roundRect(cx - 48, ombroY + 40, 96, 170, 16); ctx.fillStyle = "#23262e"; ctx.fill(); traco(ctx, 6);
    mao(ctx, cx - 44, ombroY + 150, 28, p, 0.3); mao(ctx, cx + 44, ombroY + 150, 28, p, -0.3);
  } else if (pose === "respira") {
    membro(ctx, [oE, [cx - 132, ombroY + 150], [cx - 40, ombroY + 70]], 54, ladoE); mao(ctx, cx - 40, ombroY + 68, 30, p, 0.4);
    membro(ctx, [oD, [cx + 140, ombroY + 150], [cx + 120, cintura + 10]], 54, ladoD); mao(ctx, cx + 120, cintura + 14, 30, p);
  } else if (pose === "pensa") {
    membro(ctx, [oE, [cx - 140, ombroY + 150], [cx - 120, cintura + 10]], 54, ladoE); mao(ctx, cx - 120, cintura + 14, 30, p);
    membro(ctx, [oD, [cx + 120, ombroY + 130], [cx + 50, hy + r * 0.85]], 54, ladoD); mao(ctx, cx + 50, hy + r * 0.85, 30, p, -0.4);
  } else if (pose === "bracos") {
    membro(ctx, [oE, [cx - 120, ombroY + 130], [cx + 70, ombroY + 120]], 56, ladoE);
    membro(ctx, [oD, [cx + 120, ombroY + 130], [cx - 70, ombroY + 150]], 56, ladoD);
    mao(ctx, cx + 74, ombroY + 118, 26, p); mao(ctx, cx - 74, ombroY + 150, 26, p);
  } else if (pose === "ri") {
    membro(ctx, [oE, [cx - 140, ombroY + 140], [cx - 60, cintura - 40]], 54, ladoE); mao(ctx, cx - 60, cintura - 40, 28, p);
    membro(ctx, [oD, [cx + 140, ombroY + 140], [cx + 60, cintura - 40]], 54, ladoD); mao(ctx, cx + 60, cintura - 40, 28, p);
  } else if (pose === "sacola") {
    membro(ctx, [oE, [cx - 145, ombroY + 150], [cx - 135, cintura + 20]], 54, ladoE); mao(ctx, cx - 135, cintura + 24, 30, p);
    // sacola de mercado
    ctx.beginPath(); ctx.moveTo(cx - 195, cintura + 30); ctx.lineTo(cx - 75, cintura + 30); ctx.lineTo(cx - 85, cintura + 190); ctx.lineTo(cx - 185, cintura + 190); ctx.closePath();
    ctx.fillStyle = "#efe9de"; ctx.fill(); traco(ctx, 6);
    ctx.fillStyle = "#c0392b"; ctx.fillRect(cx - 150, cintura + 80, 40, 30);
    membro(ctx, [oD, [cx + 140, ombroY + 150], [cx + 125, cintura + 10]], 54, ladoD); mao(ctx, cx + 125, cintura + 14, 30, p);
  } else if (pose === "canta") {
    membro(ctx, [oE, [cx - 120, ombroY + 140], [cx - 22, ombroY + 120]], 54, ladoE);
    membro(ctx, [oD, [cx + 120, ombroY + 140], [cx + 22, ombroY + 120]], 54, ladoD);
    ctx.beginPath(); ctx.roundRect(cx - 30, ombroY + 70, 60, 90, 26); ctx.fillStyle = p.pele; ctx.fill(); traco(ctx, 6);
  } else if (costas) {
    membro(ctx, [oE, [cx - 140, ombroY + 150], [cx - 128, cintura + 10]], 54, ladoD);
    membro(ctx, [oD, [cx + 140, ombroY + 150], [cx + 128, cintura + 10]], 54, ladoD);
    mao(ctx, cx - 128, cintura + 14, 28, p, 0, false); mao(ctx, cx + 128, cintura + 14, 28, p, 0, false);
  } else {
    membro(ctx, [oE, [cx - 140, ombroY + 150], [cx - 128, cintura + 10]], 54, ladoE); mao(ctx, cx - 128, cintura + 14, 30, p);
    membro(ctx, [oD, [cx + 140, ombroY + 150], [cx + 128, cintura + 10]], 54, ladoD); mao(ctx, cx + 128, cintura + 14, 30, p);
  }
  if (costas) {
    for (const s of [-1, 1]) oval(ctx, cx + s * r * 0.98, hy + r * 0.12, r * 0.16, r * 0.22, p.peleS, 6);
    ctx.beginPath(); ctx.arc(cx, hy, r, 0, Math.PI * 2); ctx.fillStyle = p.peleS; ctx.fill(); traco(ctx, 8);
    cabelo(ctx, p, cx, hy, r, true, t);
  } else rosto(ctx, p, cx, hy, r, { ...o, t, olhar: pose === "celular" ? [0, 1] : o.olhar });
  ctx.restore();
}
