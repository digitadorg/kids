import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { limita, suave, mola, overshoot, ruido1D, ruido2D, segueComAtraso } from "./anima.js";

const pasta = new URL("../cenarios/igreja_real/", import.meta.url);
const cam = (de, para, alvo, fov, foco = Math.hypot(...de.map((v, i) => v - alvo[i]))) =>
  ({ de, para, alvo, fov, pan: 0.04, tremor: 0.08, foco });

const zFileira = i => -5.5 + i * 12.5 / 11;
export const ASSENTOS = Array.from({length:144}, (_, i) => {
  const fileira = Math.floor(i / 12) + 1;
  const lado = i % 12 < 6 ? "esquerda" : "direita";
  const centro = lado === "esquerda" ? -2.5 : 2.5;
  return {x:centro + (i % 6 - 2.5) * 0.6, z:zFileira(fileira - 1) + 0.2, fileira, lado};
});
export const LUGAR_MAE = ASSENTOS[4];
export const LUGAR_BIA = ASSENTOS[125];
export const LUGAR_CAIO = ASSENTOS[136];
export const LUGAR_GUI = ASSENTOS[137];

export const CAMS_IGREJA = {
  ig_alto_palco: cam([0, 6.25, -6.2], [0.9, 6.05, -7.0], [0, 0.8, -9.65], 68),
  ig_zenital_bancos: cam([0.05, 6.5, 0.6], [-0.8, 6.3, -0.5], [0, 0, -0.3], 84),
  ig_baixo_lucas: cam([-0.86, 0.43, -6.75], [-0.56, 0.61, -7.2], [-0.6, 1.7, -9.2], 46),
  ig_baixo_diego: cam([0.86, 0.55, -6.85], [0.56, 0.71, -7.35], [0.6, 1.7, -9.2], 46),
  ig_dois_palco: cam([-0.24, 1.18, -6.35], [0.17, 1.31, -6.67], [0, 1.52, -9.2], 64),
  ig_lucas_close: cam([-0.98, 1.95, -7.89], [-0.76, 1.9, -8.02], [-0.6, 1.96, -9.2], 44),
  ig_diego_close: cam([0.98, 1.95, -7.89], [0.76, 1.9, -8.02], [0.6, 1.96, -9.2], 44),
  ig_mae_close: cam([-1.91, 1.1, -6.63], [-1.69, 1.03, -6.48], [LUGAR_MAE.x, 0.99, LUGAR_MAE.z], 44),
  ig_perfil_palco: cam([4.8, 1.77, -8.7], [4.0, 1.9, -8.05], [0, 1.52, -9.17], 50),
  ig_perfil_primeira: cam([-5.1, 1.43, -5.97], [-4.55, 1.38, -6.25], [-1.6, 1.18, -5.3], 54),
  ig_geral_nave: cam([0.15, 4.3, 12.35], [-0.55, 3.85, 10.0], [0, 2.2, -8.65], 70),
  ig_grua: cam([-0.2, 6.22, 11.3], [0.35, 1.7, -6.6], [0, 2.2, -9.2], 70),
  ig_travelling: cam([-5.4, 2.05, -6.65], [5.4, 2.16, -6.65], [0, 1.65, -9.6], 65),
  ig_pov_lucas_plateia: cam([-0.6, 1.9, -9.2], [-0.33, 1.87, -9.1], [0, 1.45, 2], 64),
  ig_pov_lucas_porta: cam([-0.6, 1.9, -9.2], [-0.82, 1.96, -9.02], [0, 1.96, 13], 39),
  ig_pov_mae_lucas: cam([-1.6, 1.18, -5.44], [-1.31, 1.24, -5.67], [-0.6, 1.79, -9.2], 48),
  ig_pov_mae_diego: cam([-1.62, 1.2, -5.4], [-1.86, 1.16, -5.66], [0.6, 1.78, -9.2], 45),
  ig_ombro_lucas: cam([-0.91, 2.07, -10.5], [-0.71, 2.18, -10.05], [-0.34, 1.65, 3.4], 64),
  ig_tras_mae: cam([-2.03, 1.54, -4.5], [-2.32, 1.64, -4.92], [-0.27, 1.78, -9.2], 55),
  ig_close_mic: cam([-1.05, 1.98, -8.25], [-0.87, 1.91, -8.56], [-0.6, 1.81, -9.04], 35),
  ig_close_bateria: cam([4.55, 1.8, -9.72], [4.2, 1.68, -10], [3, 1.23, -11.5], 51),
  ig_close_porta: cam([0.78, 1.53, 10.17], [0.43, 1.62, 10.94], [0.08, 1.38, 12.95], 50),
  ig_close_telao: cam([0.9, 3.3, -6.18], [0.2, 3.72, -6.83], [0, 4.2, -12.75], 71),
  ig_corredor: cam([0, 1.35, 10.8], [0.06, 1.45, -6.55], [0, 1.9, -9.4], 60),
};

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d", { willReadFrequently: true });
}

function texturaCanvas(THREE, ctx) {
  const tx = new THREE.CanvasTexture(ctx.canvas);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 8;
  return tx;
}

function neblinaLocal(material, fog) {
  material.onBeforeCompile = shader => {
    shader.uniforms.igrejaFog = {value:fog.color};
    shader.uniforms.igrejaDensidade = {value:fog.density};
    shader.vertexShader = "varying float igrejaDistancia;\n" + shader.vertexShader.replace(
      "#include <project_vertex>", "#include <project_vertex>\nigrejaDistancia = -mvPosition.z;");
    shader.fragmentShader =
      "varying float igrejaDistancia;\nuniform vec3 igrejaFog;\nuniform float igrejaDensidade;\n" +
      shader.fragmentShader.replace("#include <tonemapping_fragment>", `
        float d = igrejaDistancia * igrejaDensidade;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, igrejaFog, 1.0 - exp(-d*d));
        #include <tonemapping_fragment>`);
  };
}

function superficie(THREE, base, tipo, semente) {
  const n = 256;
  const c = canvas(n, n), pixels = c.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const fio = ruido2D(x / 2.8, y / 95, semente);
    const poro = ruido2D(x, y, semente + 1);
    const nuvem = ruido2D(x / 25, y / 25, semente + 2);
    const valor = tipo === "madeira" ? fio * 22 + nuvem * 7 + poro * 5
      : tipo === "tecido" ? poro * 22 + nuvem * 9 + ((x + y) % 3) * 2
      : poro * 9 + nuvem * 17;
    const i = (y * n + x) * 4;
    for (let k = 0; k < 3; k++) pixels.data[i + k] = base[k] + valor;
    pixels.data[i + 3] = 255;
  }
  c.putImageData(pixels, 0, 0);
  return texturaCanvas(THREE, c);
}

function relevo(THREE, foto, tipo) {
  const escala = Math.min(1, 768 / Math.max(foto.width, foto.height));
  const w = Math.round(foto.width * escala), h = Math.round(foto.height * escala);
  const leitura = canvas(w, h), normal = canvas(w, h), aspereza = canvas(w, h);
  leitura.drawImage(foto, 0, 0, w, h);
  const pixels = leitura.getImageData(0, 0, w, h).data;
  const lum = new Float32Array(w * h);
  for (let i = 0; i < lum.length; i++) {
    lum[i] = (0.2126 * pixels[4*i] + 0.7152 * pixels[4*i+1] + 0.0722 * pixels[4*i+2]) / 255;
  }
  const n = normal.createImageData(w, h), r = aspereza.createImageData(w, h);
  const amostra = (x, y) => lum[Math.min(h-1, Math.max(0,y))*w + Math.min(w-1, Math.max(0,x))];
  const base = {madeira:0.49, tecido:0.88, pedra:0.68}[tipo];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = amostra(x-1,y-1), b = amostra(x,y-1), c = amostra(x+1,y-1);
    const d = amostra(x-1,y), f = amostra(x+1,y);
    const g = amostra(x-1,y+1), j = amostra(x,y+1), k = amostra(x+1,y+1);
    const dx = (c + 2*f + k - a - 2*d - g) * 0.65;
    const dy = (g + 2*j + k - a - 2*b - c) * 0.65;
    const inv = 1 / Math.hypot(dx,dy,1);
    const i = (y*w+x)*4;
    n.data[i] = (1-dx*inv)*127.5;
    n.data[i+1] = (1+dy*inv)*127.5;
    n.data[i+2] = (1+inv)*127.5;
    r.data[i] = r.data[i+1] = r.data[i+2] =
      255 * limita(base + (0.5-lum[y*w+x])*0.22 + Math.hypot(dx,dy)*0.14);
    n.data[i+3] = r.data[i+3] = 255;
  }
  normal.putImageData(n,0,0);
  aspereza.putImageData(r,0,0);
  return {normalMap:new THREE.CanvasTexture(normal.canvas), roughnessMap:new THREE.CanvasTexture(aspereza.canvas)};
}

async function carregaImagem(nome) {
  const url = new URL(nome + ".png", pasta);
  try {
    const resposta = await fetch(url);
    if (resposta.ok) return await createImageBitmap(await resposta.blob());
  } catch { /* A geometria e os materiais locais também funcionam offline. */ }
  return null;
}

function mapaRecorte(THREE, img) {
  const ctx = canvas(img.width, img.height);
  ctx.drawImage(img, 0, 0);
  const dados = ctx.getImageData(0, 0, img.width, img.height);
  const p = dados.data;
  let xmin = img.width, ymin = img.height, xmax = -1, ymax = -1;
  for (let i = 0; i < p.length; i += 4) {
    const excesso = p[i + 1] - Math.max(p[i], p[i + 2]);
    if (p[i + 1] > 65 && excesso > 22) {
      p[i + 3] *= 1 - suave((excesso - 22) / 47);
      p[i + 1] = Math.max(p[i], p[i + 2]);
    }
    if (p[i + 3] < 115) continue;
    const x = (i / 4) % img.width, y = Math.floor(i / 4 / img.width);
    xmin = Math.min(xmin, x); xmax = Math.max(xmax, x);
    ymin = Math.min(ymin, y); ymax = Math.max(ymax, y);
  }
  if (xmax <= xmin || ymax <= ymin) return null;
  ctx.putImageData(dados, 0, 0);
  const cortado = canvas(xmax - xmin + 1, ymax - ymin + 1);
  cortado.drawImage(ctx.canvas, -xmin, -ymin);
  return texturaCanvas(THREE, cortado);
}

const coresFesta = [0xea69b9, 0x6a8aff, 0xffaa61, 0x6ef8d5];
const cultos = {
  entrada: { preenchimento: 0.29, dia: 2.35, quente: 20, movel: 0, frio: 0, tela: 9, ritmo: 0 },
  louvor: { preenchimento: 0.22, dia: 1.65, quente: 111, movel: 36, frio: 0, tela: 18, ritmo: 0.21 },
  silencio: { preenchimento: 0.085, dia: 0, quente: 0, movel: 0, frio: 114, tela: 0, ritmo: 0 },
  festa: { preenchimento: 0.16, dia: 0.74, quente: 47, movel: 150, frio: 0, tela: 21, ritmo: 0.72 },
};

function fundoTela(c, modo) {
  const grad = c.createLinearGradient(0, 0, 1024, 576);
  grad.addColorStop(0, "#10182d");
  grad.addColorStop(0.62, "#283b55");
  grad.addColorStop(1, "#8d604e");
  c.fillStyle = grad;
  c.fillRect(0, 0, 1024, 576);
  c.lineWidth = 2;
  for (let i = 0; i < 11; i++) {
    c.strokeStyle = "rgba(229,184,142,0.13)";
    c.beginPath();
    c.ellipse(512, 810, 550 + i * 29, 360 + i * 21, -0.17, 0, Math.PI * 2);
    c.stroke();
  }
  if (modo === "letra") return;
  c.fillStyle = "#f6d6b1";
  c.fillRect(508, 120, 8, 64);
  c.fillRect(488, 139, 48, 8);
  c.textAlign = "center";
  c.font = "64px Georgia";
  c.fillText("Culto de domingo", 512, 305);
}

export async function montaIgrejaReal(THREE, g, util = {}) {
  const nomes = ["parede-lateral", "parede-palco", "parede-entrada", "chao-carpete",
    "piso", "madeira", "palco-piso", "teto", "bateria", "teclado", "caixa-som", "pulpito", "planta"];
  const imagens = Object.fromEntries(await Promise.all(nomes.map(async (n) => [n, await carregaImagem(n)])));
  const material = (color, opts) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...opts });
  const geos = new Map();
  function geo(chave, fabrica) {
    if (!geos.has(chave)) geos.set(chave, fabrica());
    return geos.get(chave);
  }
  function malha(geometria, mat, pai, x, y, z, sombra = true) {
    const m = new THREE.Mesh(geometria, mat);
    m.position.set(x, y, z);
    m.castShadow = sombra;
    m.receiveShadow = true;
    pai.add(m);
    return m;
  }
  const box = util.caixa ?? ((w,h,p,m,pai,x,y,z,s) => malha(
    geo("b:" + [w,h,p], () => new THREE.BoxGeometry(w,h,p)), m,pai,x,y,z,s));
  const arred = (w,h,p,r,m,pai,x,y,z,s = true) => malha(
    geo("a:" + [w,h,p,r], () => new RoundedBoxGeometry(w,h,p,2,r)), m,pai,x,y,z,s);
  const tubo = (a,b,h,m,pai,x,y,z,s = true) => malha(
    geo("t:" + [a,b,h], () => new THREE.CylinderGeometry(a,b,h,20)), m,pai,x,y,z,s);
  const plano = util.plano ?? ((w,h,m,pai,x,y,z,ry = 0,rx = 0) => {
    const p = malha(geo("p:" + [w,h], () => new THREE.PlaneGeometry(w,h)), m,pai,x,y,z,false);
    p.rotation.set(rx,ry,0);
    return p;
  });
  function grupo(pai,x,y,z) {
    const p = new THREE.Group(); p.position.set(x,y,z); pai.add(p); return p;
  }
  function haste(a,b,r,m,pai,s = true) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const delta = vb.clone().sub(va);
    const centro = va.addScaledVector(delta,0.5);
    const h = tubo(r,r,delta.length(),m,pai,...centro,s);
    h.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
    return h;
  }
  function mapa(nome, cor, tipo, repeticao = [1,1]) {
    const img = imagens[nome];
    let map;
    if (img) {
      const c = canvas(img.width,img.height);
      c.drawImage(img,0,0);
      map = texturaCanvas(THREE,c);
    } else {
      map = superficie(THREE,cor,tipo,nomes.indexOf(nome)+3);
    }
    const mapas = {map,...relevo(THREE,map.image,tipo)};
    for (const tx of Object.values(mapas)) {
      tx.anisotropy = 8;
      tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
      tx.repeat.set(...repeticao);
    }
    return mapas;
  }
  function recorta(mapas,u,v,w,h,rep = 1) {
    const resultado = {};
    for (const [nome, original] of Object.entries(mapas)) {
      let tx = original.clone();
      tx.offset.set(u,v);
      tx.repeat.set(w,h);
      if (rep > 1) {
        // Recorta a foto antes de repetir para não trazer regiões vizinhas no ladrilho.
        const imagem = original.image;
        const c = canvas(Math.round(imagem.width*w),Math.round(imagem.height*h));
        c.drawImage(imagem,imagem.width*u,imagem.height*(1-v-h),imagem.width*w,imagem.height*h,
          0,0,c.canvas.width,c.canvas.height);
        tx = new THREE.CanvasTexture(c.canvas);
        tx.colorSpace = original.colorSpace;
        tx.anisotropy = original.anisotropy;
        tx.wrapS = THREE.RepeatWrapping;
        tx.repeat.set(rep,1);
      }
      tx.needsUpdate = true;
      resultado[nome] = tx;
    }
    return resultado;
  }
  const madeira = mapa("madeira",[113,69,45],"madeira");
  const piso = mapa("piso",[130,122,113],"pedra",[7,13]);
  const carpete = mapa("chao-carpete",[91,23,41],"tecido",[1,10]);
  const palcoPiso = mapa("palco-piso",[78,64,56],"madeira",[7,3]);
  const teto = mapa("teto",[108,102,99],"pedra",[7,13]);
  const paredeL = mapa("parede-lateral",[163,148,129],"pedra");
  const paredeP = mapa("parede-palco",[79,75,75],"pedra");
  const paredeE = mapa("parede-entrada",[155,139,120],"pedra");
  const verniz = new THREE.MeshPhysicalMaterial({ ...madeira, roughness: 0.88,
    clearcoat: 0.55, clearcoatRoughness: 0.29, envMapIntensity: 0.2 });
  const tapete = material(0xffffff,{ ...carpete, roughness:1 });
  const pedra = material(0xffffff,{ ...piso, roughness:0.84 });
  const stage = material(0xffffff,{ ...palcoPiso, roughness:1 });
  const borda = material(0x39291f), metal = material(0x515862,{roughness:0.38,metalness:0.78});
  const preto = material(0x202127,{roughness:0.82}), latão = material(0xaf814c,{metalness:0.72,roughness:0.34});
  const moldura = material(0x52453e), gesso = material(0xb5a58e);
  const W = 14, H = 7, L = 26;
  const duasFaces = THREE.DoubleSide;
  plano(W,L,pedra,g,0,0,0,0,-Math.PI/2);
  plano(1.8,20.8,tapete,g,0,0.008,2.59,0,-Math.PI/2);
  plano(W,L,material(0x888284,{...teto,roughness:1}),g,0,H,0,0,Math.PI/2);
  plano(W,2.78,material(0xd8c9c0,{...paredeP,roughness:1}),g,0,1.39,-13);
  plano(W,H-2.78,material(0xa39b9c,{...recorta(paredeP,0,0,0.32,1,3),roughness:1}),
    g,0,(H+2.78)/2,-13);
  arred(13.98,0.6,5,0.028,stage,g,0,0.3,-10.5);
  arred(13.98,0.48,0.08,0.025,borda,g,0,0.265,-7.98);
  for (let i = 0; i < 3; i++) {
    const altura = 0.15 * (i+1);
    arred(2.5,altura,0.25,0.018,stage,g,0,altura/2,-7.43-i*0.23);
    arred(2.46,0.018,0.027,0.005,latão,g,0,altura,-7.319-i*0.23,false);
  }
  const sol = new THREE.DirectionalLight(0xb4d2ff,0);
  sol.position.set(-12,10,4);
  sol.target.position.set(0,0,0);
  sol.castShadow = true;
  Object.assign(sol.shadow.camera,{left:-16,right:16,top:13,bottom:-13,near:0.5,far:33});
  sol.shadow.mapSize.set(2048,2048);
  sol.shadow.normalBias = 0.04;
  g.add(sol,sol.target);
  const feixesDia = [];
  const janelasZ = [-8.4,0,8.4];
  const cos = Math.cos, sin = Math.sin;
  function spot(cor, x,y,z, alvo, angulo, alcance, sombra = false) {
    const l = new THREE.SpotLight(cor,0,alcance,angulo,0.65,2);
    l.position.set(x,y,z); l.target.position.set(...alvo);
    if (sombra) {
      l.castShadow = true;
      l.shadow.mapSize.set(1024,1024);
      l.shadow.bias = -0.00025;
      l.shadow.normalBias = 0.035;
      l.shadow.camera.near = 0.3;
      l.shadow.camera.far = alcance;
    }
    g.add(l,l.target);
    return l;
  }
  const grad = canvas(4,128);
  const degradê = grad.createLinearGradient(0,0,0,128);
  degradê.addColorStop(0,"rgba(255,255,255,0.75)");
  degradê.addColorStop(0.8,"rgba(255,255,255,0.20)");
  degradê.addColorStop(1,"rgba(255,255,255,0)");
  grad.fillStyle = degradê; grad.fillRect(0,0,4,128);
  const gradTx = texturaCanvas(THREE,grad);
  const eixoY = new THREE.Vector3(0,1,0);
  const vetor = new THREE.Vector3();
  function apontaFeixe(m, a, b) {
    vetor.subVectors(a,b);
    m.position.copy(a).addScaledVector(vetor,-0.5);
    m.scale.y = vetor.length();
    m.quaternion.setFromUnitVectors(eixoY,vetor.normalize());
  }
  function feixe(origem, destino, cor, raio, abertura = 0.03) {
    const mat = new THREE.MeshBasicMaterial({map:gradTx,color:cor,transparent:true,opacity:0.1,
      depthWrite:false,blending:THREE.AdditiveBlending,side:duasFaces});
    const m = malha(new THREE.CylinderGeometry(abertura,raio,1,14,1,true),mat,g,0,0,0,false);
    m.receiveShadow = false;
    apontaFeixe(m,new THREE.Vector3(...origem),new THREE.Vector3(...destino));
    return m;
  }
  function retalho(w,h,y,z, lado, tx) {
    const u = lado > 0 ? (z+L/2-w/2)/L : (L/2-z-w/2)/L;
    const mapas = recorta(tx,u,(y-h/2)/H,w/L,h/H);
    const mat = material(0xdcdbdf,{...mapas,roughness:1,shadowSide:duasFaces});
    const parede = plano(w,h,mat,g,lado*7,y,z,-lado*Math.PI/2);
    parede.castShadow = lado < 0;
  }
  for (const lado of [-1,1]) {
    const x = lado*7;
    const peitoril = 1.96, topo = 6.63;
    const h = topo-peitoril, y = (topo+peitoril)/2;
    retalho(L,peitoril,peitoril/2,0,lado,paredeL);
    retalho(L,H-topo,(H+topo)/2,0,lado,paredeL);
    let anterior = -13;
    for (const z of janelasZ) {
      const w = 4.1;
      const inicio = z-w/2;
      retalho(inicio-anterior,h,y,(anterior+inicio)/2,lado,paredeL);
      anterior = z+w/2;
      const u = lado > 0 ? (inicio+L/2)/L : (L/2-anterior)/L;
      const {map} = recorta({map:paredeL.map},u,peitoril/H,w/L,h/H);
      plano(w,h,new THREE.MeshBasicMaterial({map,color:lado < 0 ? 0xb2c4d6 : 0x6b7882}),
        g,x,y,z,-lado*Math.PI/2);
      for (const dy of [-h/2,-h/4,0,h/4,h/2]) {
        arred(0.15,0.065,w,0.015,moldura,g,x-lado*0.04,y+dy,z,lado < 0);
      }
      arred(0.36,0.10,w+0.14,0.023,gesso,g,x-lado*0.11,peitoril,z,lado < 0);
      if (lado < 0) {
        for (const dz of [-0.99,0.99]) {
          const a = [x+0.12,4.83,z+dz], b = [-1.15,0.06,z+dz-1.91];
          feixesDia.push(feixe(a,b,0x9cbffc,1.03,0.78));
        }
      }
    }
    retalho(13-anterior,h,y,(anterior+13)/2,lado,paredeL);
    arred(0.15,0.22,26,0.02,borda,g,x-lado*0.075,0.11,0,false);
  }
  for (const z of [-10.8,-5.4,0,5.4,10.8]) {
    arred(14,0.32,0.27,0.027,moldura,g,0,6.76,z);
    for (const x of [-5.1,5.1]) {
      tubo(0.17,0.19,0.11,preto,g,x,6.53,z,false);
      tubo(0.13,0.13,0.015,new THREE.MeshBasicMaterial({color:0xe3c29c}),g,x,6.47,z,false);
    }
  }
  for (const [x,u] of [[-4.16,0.75],[4.16,0]]) {
    plano(5.68,H,material(0xffffff,{...recorta(paredeE,u,0,0.25,1),roughness:1}),
      g,x,H/2,13,Math.PI);
  }
  plano(2.64,3.96,material(0xffffff,{...recorta(paredeE,0.01,0.61,0.075,0.36),roughness:1}),
    g,0,5.02,13,Math.PI);

  const horizonte = canvas(512,256);
  const céu = horizonte.createLinearGradient(0,0,0,256);
  céu.addColorStop(0,"#4a83b1");
  céu.addColorStop(0.67,"#91b5c9");
  céu.addColorStop(1,"#cad4cc");
  horizonte.fillStyle = céu;
  horizonte.fillRect(0,0,512,256);
  horizonte.save();
  horizonte.scale(1,0.23);
  for (const [x,y,raio] of [[136,230,100],[216,257,90],[365,410,115],[452,430,67]]) {
    const nuvem = horizonte.createRadialGradient(x,y,0,x,y,raio);
    nuvem.addColorStop(0,"rgba(242,236,221,0.6)");
    nuvem.addColorStop(1,"rgba(242,236,221,0)");
    horizonte.fillStyle = nuvem;
    horizonte.fillRect(x-raio,y-raio,raio*2,raio*2);
  }
  horizonte.restore();
  const exterior = (color,opts) => new THREE.MeshBasicMaterial({color,...opts});
  plano(60,22,exterior(0xffffff,{map:texturaCanvas(THREE,horizonte)}),g,0,9,35,Math.PI);
  box(42,0.15,4,exterior(0x9b9080,{map:piso.map}),g,0,-0.09,15,false);
  box(42,0.15,7,exterior(0x515660,{map:piso.map}),g,0,-0.17,20.5,false);
  box(42,0.15,2,exterior(0xa89d8c),g,0,-0.09,25,false);
  for (let x = -16; x <= 16; x += 4) {
    box(1.6,0.008,0.09,exterior(0xbdb49b),g,x,-0.09,20.5,false);
  }
  const telhado = exterior(0x625650), janelaRua = exterior(0x536d80);
  const perfilTelhado = new THREE.Shape();
  perfilTelhado.moveTo(-2.63,0);
  perfilTelhado.lineTo(2.63,0);
  perfilTelhado.lineTo(0,0.88);
  perfilTelhado.closePath();
  const geoTelhado = new THREE.ExtrudeGeometry(perfilTelhado,{depth:3.35,bevelEnabled:false});
  for (const [x,h,cor] of [[-8,2.4,0xb29576],[-2.3,2.65,0xbab0a0],[4,2.38,0x9a9f95],[9.6,3,0xa78f83]]) {
    box(4.9,h,3,exterior(cor),g,x,h/2-0.28,28.4,false);
    malha(geoTelhado,telhado,g,x,h-0.28,26.7,false);
    for (const dx of [-1.28,1.28]) {
      box(0.87,0.9,0.07,janelaRua,g,x+dx,1.22,26.86,false);
    }
  }
  arred(2.9,0.18,0.32,0.027,moldura,g,0,3.04,12.99);
  for (const x of [-1.33,1.33]) arred(0.17,3.05,0.31,0.023,moldura,g,x,1.52,12.99);
  const portas = [-1,1].map((lado) => {
    const p = grupo(g,1.245*lado,0,13);
    const x = -0.616*lado;
    arred(1.225,2.95,0.105,0.025,verniz,p,x,1.49,0);
    const folha = material(0xffffff,{...recorta(paredeE,lado > 0 ? 0.263 : 0.5,0.02,0.237,0.96),
      roughness:0.85});
    plano(1.205,2.925,folha,p,x,1.49,-0.055,Math.PI);
    arred(0.09,0.22,0.022,0.012,latão,p,-1.1*lado,1.31,-0.1);
    arred(0.17,0.031,0.06,0.013,latão,p,-1.03*lado,1.32,-0.13);
    return p;
  });
  const diaPorta = spot(0xc7ddff,0,2.66,13.15,[0,0.3,7.6],0.38,12);
  const feixePorta = feixe([0,2.45,12.96],[0,0.08,7],0xb6d4ff,1.32,0.78);
  // Peças com a mesma geometria e material são instanciadas nos 24 bancos.
  const banco = grupo(new THREE.Group(),0,0,0);
  arred(3.2,0.105,0.53,0.045,verniz,banco,0,0.45,0.01);
  arred(3.15,0.39,0.075,0.034,verniz,banco,0,0.78,0.29).rotation.x = 0.12;
  arred(3.24,0.077,0.12,0.035,verniz,banco,0,0.985,0.314);
  arred(3.04,0.125,0.082,0.026,borda,banco,0,0.36,0.17);
  for (const x of [-1.48,0,1.48]) arred(0.13,0.41,0.42,0.048,borda,banco,x,0.205,0.065);
  for (const x of [-1.52,1.52]) {
    arred(0.14,0.52,0.48,0.055,verniz,banco,x,0.62,0.09);
    arred(0.18,0.07,0.54,0.03,verniz,banco,x,0.87,0.068);
  }
  const matriz = new THREE.Matrix4();
  banco.updateMatrixWorld(true);
  for (const parte of banco.children) {
    const inst = new THREE.InstancedMesh(parte.geometry,parte.material,24);
    let i = 0;
    for (let fila = 0; fila < 12; fila++) for (const x of [-2.5,2.5]) {
      matriz.makeTranslation(x,0,zFileira(fila)).multiply(parte.matrix);
      inst.setMatrixAt(i++,matriz);
    }
    inst.castShadow = inst.receiveShadow = true;
    g.add(inst);
  }
  const mics = [-0.6,0.6].map(x => {
    const p = grupo(g,x,0.6,-9);
    tubo(0.17,0.19,0.032,preto,p,0,0.016,0);
    tubo(0.017,0.02,0.86,metal,p,0,0.44,0);
    tubo(0.011,0.011,0.34,metal,p,0,1.02,0);
    tubo(0.025,0.025,0.05,preto,p,0,0.85,0);
    haste([0,1.17,0.04],[0,1.24,-0.104],0.025,preto,p);
    const red = malha(geo("mic",()=>new THREE.SphereGeometry(0.038,16,12)),metal,p,0,1.246,-0.124);
    red.scale.set(0.87,0.89,1.15);
    return p;
  });
  function prop(nome,x,z,altura,rotação,modelo) {
    const p = grupo(g,x,0.6,z);
    p.rotation.y = rotação;
    const tx = imagens[nome] && mapaRecorte(THREE,imagens[nome]);
    if (!tx) { modelo(p); return; }
    const mat = material(0xffffff,{map:tx,alphaTest:0.48,side:duasFaces,roughness:0.77});
    const frente = plano(altura*tx.image.width/tx.image.height,altura,mat,p,0,altura/2,0);
    frente.castShadow = true;
    frente.customDepthMaterial = new THREE.MeshDepthMaterial({
      map:tx,alphaTest:0.48,depthPacking:THREE.RGBADepthPacking,side:duasFaces });
  }
  prop("bateria",3,-11.5,1.38,0.27,p => {
    const corpo = material(0x603135,{metalness:0.34,roughness:0.31});
    const pele = material(0xb3aaa0,{roughness:0.78});
    const bumbo = grupo(p,0,0.48,0.33);
    bumbo.rotation.x = Math.PI/2;
    function tambor(pai,x,y,z,r,h) {
      tubo(r,r,h,corpo,pai,x,y,z);
      for (const sinal of [-1,1]) {
        tubo(r+0.018,r+0.018,0.034,metal,pai,x,y+sinal*h/2,z);
        tubo(r-0.018,r-0.018,0.008,pele,pai,x,y+sinal*(h/2+0.02),z);
      }
      for (let i=0; i<8; i++) {
        const a = i*Math.PI/4;
        tubo(0.011,0.011,h*0.91,metal,pai,x+cos(a)*(r+0.008),y,z+sin(a)*(r+0.008));
      }
    }
    tambor(bumbo,0,0,0,0.43,0.49);
    tambor(p,-0.24,0.96,0.16,0.2,0.22);
    tambor(p,0.23,0.92,0.14,0.22,0.24);
    tambor(p,0.69,0.54,-0.18,0.26,0.38);
    tambor(p,-0.58,0.72,-0.18,0.21,0.13);
    for (const [x,y,z] of [[-0.86,1.26,0.34],[0.82,1.31,0.27],[-0.7,1.03,-0.26]]) {
      tubo(0.014,0.018,y,metal,p,x,y/2,z);
      const prato = grupo(p,x,y,z);
      prato.rotation.z = x>0 ? 0.13 : -0.13;
      tubo(0.29,0.31,0.018,latão,prato,0,0,0);
      tubo(0.054,0.079,0.025,latão,prato,0,0.017,0);
      for (let i=0;i<3;i++) haste([x,0.22,z],[x+cos(i*2.094)*0.24,0.018,z+sin(i*2.094)*0.24],0.011,metal,p);
    }
    tubo(0.18,0.18,0.07,preto,p,0,0.4,-0.65);
    tubo(0.025,0.032,0.39,metal,p,0,0.2,-0.65);
  });
  prop("teclado",-3,-10.5,1.03,-0.22,p => {
    arred(1.39,0.105,0.43,0.027,preto,p,0,0.93,0);
    const tecla = material(0xdbd5c4,{roughness:0.47});
    for (let i=0;i<36;i++) {
      const x=-0.6+i*0.034;
      box(0.031,0.016,0.215,tecla,p,x,0.984,0.06,false);
      if (![2,6].includes(i%7)) box(0.018,0.025,0.128,preto,p,x+0.016,0.997,0.014,false);
    }
    haste([-0.6,0.03,0],[0.58,0.91,0],0.028,metal,p);
    haste([0.6,0.03,0],[-0.58,0.91,0],0.028,metal,p);
  });
  for (const lado of [-1,1]) prop("caixa-som",lado*5.73,-8.48,1.16,-lado*0.16,p => {
    arred(0.62,1.14,0.53,0.064,preto,p,0,0.59,0);
    arred(0.55,1.04,0.035,0.029,metal,p,0,0.59,0.263);
    for (const [y,r] of [[0.43,0.21],[0.88,0.12]]) {
      tubo(r,r,0.025,preto,p,0,y,0.291).rotation.x = Math.PI/2;
      const cone = malha(geo("domo",()=>new THREE.SphereGeometry(1,16,10)),metal,p,0,y,0.304);
      cone.scale.set(r*0.52,r*0.52,0.021);
    }
  });
  const vidro = new THREE.MeshPhysicalMaterial({color:0xc7e4ed,transparent:true,opacity:0.34,
    depthWrite:false,roughness:0.13,clearcoat:1,side:duasFaces});
  prop("pulpito",-5.3,-11.67,1.2,-0.3,p => {
    arred(0.62,0.045,0.42,0.02,vidro,p,0,0.045,0,false);
    arred(0.048,1.08,0.26,0.02,vidro,p,-0.17,0.58,0,false);
    arred(0.048,1.08,0.26,0.02,vidro,p,0.17,0.58,0,false);
    arred(0.7,0.06,0.44,0.02,vidro,p,0,1.12,0,false).rotation.x = -0.16;
  });
  for (const [x,z] of [[6.21,-11.8],[-6.22,-9.67],[5.15,-9.43]]) prop("planta",x,z,1.32,0,p => {
    tubo(0.24,0.17,0.35,borda,p,0,0.175,0);
    tubo(0.222,0.22,0.014,preto,p,0,0.35,0);
    const folha = material(0x3a5d30,{roughness:0.6});
    for (let i=0;i<11;i++) {
      const a = i*2.4, h = 0.54+(i%4)*0.2;
      const v = [cos(a)*(1.43-h)*0.43,h,sin(a)*(1.43-h)*0.43];
      haste([0,0.35,0],v,0.008,folha,p,false);
      const m = malha(geo("folha",()=>new THREE.SphereGeometry(1,12,8)),folha,p,...v,false);
      m.scale.set(0.085,0.22,0.024);
      m.rotation.set(0.4,a,0.75);
    }
  });
  const telaoCtx = canvas(1024,576);
  fundoTela(telaoCtx,"logo");
  const telaoTx = texturaCanvas(THREE,telaoCtx);
  arred(5.16,2.96,0.13,0.045,preto,g,0,4.2,-12.85);
  const telaMat = new THREE.MeshBasicMaterial({map:telaoTx,color:0xf0e3d8});
  plano(5,2.8125,telaMat,g,0,4.2,-12.779);
  const luzTela = spot(0x5c96ff,0,3.72,-12.66,[0,0.67,-9.7],0.73,7);

  for (const z of [-9.95,-9.53]) for (const y of [6.05,6.42]) {
    haste([-6.1,y,z],[6.1,y,z],0.039,metal,g,false);
  }
  for (let i=0;i<20;i++) {
    const x=-6.1+i*0.61;
    for (const z of [-9.95,-9.53]) haste([x,6.05,z],[x+0.61,6.42,z],0.019,metal,g,false);
    haste([x,6.05,-9.95],[x,6.05,-9.53],0.019,metal,g,false);
  }
  const recortes = [-2.1,2.1].map((x,i) =>
    spot(i ? 0xffc99c : 0xffb675,x,5.25,-7.35,[i?0.68:-0.68,0.62,-9.65],0.28,8,true));
  const luzFria = spot(0xaacbff,-0.7,5.35,-7.8,[-0.2,0.62,-9.45],0.32,9);
  const heads = [-4.6,-1.6,1.6,4.6].map((x,i) => {
    arred(0.38,0.16,0.35,0.035,preto,g,x,5.98,-9.74);
    const p = grupo(g,x,5.73,-9.74);
    arred(0.29,0.29,0.32,0.05,preto,p,0,0,0,false);
    tubo(0.12,0.12,0.14,preto,p,0,-0.15,0,false);
    const lente = new THREE.MeshBasicMaterial({color:0xffcb95});
    tubo(0.098,0.098,0.019,lente,p,0,-0.224,0,false);
    const l = spot(0xffcb95,x,5.45,-9.74,[x*0.75,0.62,-8.9],0.2,12);
    return { p,l,lente,m:feixe([x,5.45,-9.74],[x,0.62,-8.6],0xffcb95,0.82),i };
  });
  const nevoa = [
    feixe([-5.5,3.8,-12.4],[4.7,2.7,-10.1],0xaaa0b4,1.23,0.93),
    feixe([5.9,2.1,-11],[-4.8,1.24,-9.6],0xe4bcb0,0.84,0.66),
  ];
  const pontosCtx = canvas(32,32);
  const pontoGrad = pontosCtx.createRadialGradient(16,16,0,16,16,16);
  pontoGrad.addColorStop(0,"#fff"); pontoGrad.addColorStop(1,"rgba(255,255,255,0)");
  pontosCtx.fillStyle = pontoGrad; pontosCtx.fillRect(0,0,32,32);
  const particulas = new Float32Array(480*3), bases = new Float32Array(particulas.length);
  for (let i=0;i<480;i++) {
    const j=i%6, z=janelasZ[Math.floor(j/2)] + (j%2 ? 0.99 : -0.99);
    const u=(ruido1D(i*1.83,77)+1)/2;
    bases[3*i]=-6.88+u*5.73;
    bases[3*i+1]=4.83-u*4.77+ruido1D(i*2.71,75)*0.39;
    bases[3*i+2]=z-u*1.91+ruido1D(i*1.17,70)*0.65;
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position",new THREE.BufferAttribute(particulas,3).setUsage(THREE.DynamicDrawUsage));
  const poeira = new THREE.Points(pg,new THREE.PointsMaterial({color:0xcddefa,size:0.033,
    map:texturaCanvas(THREE,pontosCtx),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  poeira.frustumCulled=false;
  g.add(poeira);
  const ambiente = new THREE.HemisphereLight(0xc6d8fb,0x7a615a,0);
  g.add(ambiente);
  const fog = new THREE.FogExp2(0x202533,0.020);
  const materiais = new Set();
  g.traverse(o => { if (o.material) materiais.add(o.material); });
  for (const mat of materiais) {
    // O motor compartilha a cena com outros sets. A névoa só afeta o material da igreja.
    if (!mat.transparent) neblinaLocal(mat,fog);
  }
  for (const img of Object.values(imagens)) img?.close();
  const toques = [new Set(),new Set()];
  const d = { portaE:portas[0],portaD:portas[1],telaoCtx,telaoTx,telaMat,mics,toques,
    ambiente,sol,feixesDia,diaPorta,feixePorta,recortes,luzFria,luzTela,heads,nevoa,poeira,bases,fog,
    apontaFeixe,envMap:null,envTarget:null,modoTela:"logo",
    tocaMic(i,t0) { if (Number.isFinite(t0)) toques[i]?.add(t0); },
    preparaAmbiente(renderer) {
      if (d.envTarget) return d.envMap;
      const sala = new RoomEnvironment();
      const pmrem = new THREE.PMREMGenerator(renderer);
      try {
        d.envTarget = pmrem.fromScene(sala,0.04);
        d.envMap = d.envTarget.texture;
        for (const mat of materiais) {
          if (!mat.isMeshStandardMaterial) continue;
          mat.envMap = d.envMap;
          mat.envMapIntensity = mat === verniz ? 0.20 : mat === metal ? 0.26 : 0.075;
          mat.needsUpdate = true;
        }
        return d.envMap;
      } finally { sala.dispose(); pmrem.dispose(); }
    },
  };
  if (util.renderer) d.preparaAmbiente(util.renderer);
  animaIgrejaReal(d,0,{cena:{},tc:0,u:0});
  return d;
}

export function animaIgrejaReal(d,t,{cena = {},tc = 0} = {}) {
  const estado = cultos[cena.luz_culto] ?? cultos.entrada;
  d.ambiente.intensity = estado.preenchimento;
  d.sol.intensity = estado.dia;
  d.sol.castShadow = estado.dia > 0;
  d.feixesDia.forEach((f,i) => {
    f.material.opacity = estado.dia*(0.036+ruido1D(t*0.27+i,5)*0.008);
    f.visible = f.material.opacity > 0;
  });
  for (const [i,l] of d.recortes.entries()) {
    l.intensity = estado.quente*(1+0.07*ruido1D(t*0.37+i,24));
    l.castShadow = l.intensity > 0;
  }
  d.luzFria.intensity = estado.frio;
  d.luzTela.intensity = estado.tela;
  const abre = cena.porta_aberta ? overshoot(tc/1.6,0.9) : 0;
  d.portaE.rotation.y = -abre*1.25;
  d.portaD.rotation.y = abre*1.2;
  d.diaPorta.intensity = 33*limita(abre)*estado.dia;
  d.feixePorta.material.opacity = 0.015*limita(abre)*estado.dia;
  d.feixePorta.visible = d.feixePorta.material.opacity > 0;
  d.mics.forEach((m,i) => {
    let balanço = 0;
    for (const início of d.toques[i]) {
      const dt = t-início;
      if (dt >= 0 && dt < 2.8) balanço += mola(dt,0,0.9,3.2,13);
    }
    m.rotation.set(0.51*balanço,0,balanço*(i?1:-1));
  });
  for (const {p,l,lente,m,i} of d.heads) {
    const fase = t/3.6;
    const índice = ((i+Math.floor(fase))%4+4)%4;
    l.color.setHex(cena.luz_culto === "festa" ? coresFesta[índice] : 0xffcb95);
    if (cena.luz_culto === "festa") {
      m.material.color.setHex(coresFesta[(índice+1)%4]);
      l.color.lerp(m.material.color,suave((fase-Math.floor(fase)-0.66)/0.34));
    }
    const varre = s => ruido1D(s*estado.ritmo+i*2.6,65);
    const oscilação = segueComAtraso(varre,t,0.21)+0.1*Math.sin(t*1.1+i);
    const x = l.position.x*0.64 + (estado.ritmo ? oscilação*2.3 : 0);
    const z = estado.ritmo ? -8.8+ruido1D(t*estado.ritmo+i,28)*1.9 : -9.75;
    l.target.position.set(x,0.62,z);
    d.apontaFeixe(m,l.position,l.target.position);
    p.quaternion.copy(m.quaternion);
    if (estado.movel) lente.color.copy(l.color); else lente.color.setHex(0x33343a);
    m.material.color.copy(l.color);
    l.intensity = estado.movel*(0.91+0.13*ruido1D(t*0.44+i,39));
    m.material.opacity = l.intensity*0.0009;
    m.visible = l.intensity > 0;
  }
  d.nevoa.forEach((m,i) => {
    m.position.y = (i?1.67:3.25)+0.16*ruido1D(t*0.24+i,91);
    m.material.opacity = (estado.movel || estado.frio ? 0.039 : 0.021)*(1+0.25*ruido1D(t*0.24+i,44));
  });
  const pos = d.poeira.geometry.attributes.position;
  for (let i=0;i<pos.count;i++) {
    pos.setXYZ(i,d.bases[i*3]+0.24*Math.sin(t*0.29+i*1.9),
      d.bases[i*3+1]+0.19*Math.sin(t*0.23+i*1.6),
      d.bases[i*3+2]+0.18*Math.cos(t*0.22+i*2.2));
  }
  pos.needsUpdate = true;
  d.poeira.material.opacity = estado.dia*0.24;
  d.poeira.visible = estado.dia > 0;
  const modo = cena.telao === "letra" ? "letra" : "logo";
  if (modo !== d.modoTela) {
    fundoTela(d.telaoCtx,modo);
    d.telaoTx.needsUpdate = true;
    d.modoTela = modo;
  }
  d.telaMat.color.setScalar(estado.frio ? 0.24 : 0.84);
}

