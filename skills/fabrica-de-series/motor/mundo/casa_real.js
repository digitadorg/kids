import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mola, ruido1D, suave } from "./anima.js";
import { fotosCasa, recorteCasa, superficieCasa } from "./casa_materiais.js";

const terreo = -2.72;
export const LUGARES_CASA = {
  lucas_deitado: [-2.85, .56, -.45], lucas_sentado: [-2.28, .56, -.48],
  lucas_porta: [-.45, 0, .9], mae_corredor: [.98, 0, 1.48],
  mae_deitada: [3.53, .58, 1.3], mae_quarto: [2.04, 0, 2.45],
  lucas_escada_topo: [.55, 0, 4], lucas_escada_pe: [.55, terreo, 8.16],
  lucas_mesa: [-.21, terreo, 10.1], mae_cozinha: [1.55, terreo, 10.1],
};

const cam = (de, para, alvo, fov = 53) => ({
  de, para, alvo, fov, pan: 0, tremor: .04, foco: Math.hypot(...de.map((v, i) => v - alvo[i]))
});
export const CAMS_CASA = {
  cs_lucas_cima: cam([-2.54,2.53,-.16],[-2.89,2.31,-.36],[-2.84,.66,-.56],65),
  cs_lucas_baixo: cam([-.55,.24,1.43],[-.92,.36,1.21],[-2.55,.96,-.44]),
  cs_lucas_perfil: cam([-.36,1.22,-.14],[-.76,1.26,-.42],[-2.3,1,-.48]),
  cs_lucas_geral: cam([-.15,2.34,1.66],[-.46,2.1,1.46],[-2.5,1,-.5],69),
  cs_pov_lucas_teto: cam([-2.85,.82,-.77],[-2.67,.87,-.80],[-3.55,2.24,-1.04],68),
  cs_pov_mae_quarto: cam([.31,1.46,1.03],[-.39,1.42,1.05],[-2.54,1,-.52],56),
  cs_ombro_lucas_quarto: cam([-3.31,1.45,.48],[-3.2,1.4,.05],[-.1,1.12,.88]),
  cs_close_luminaria: cam([-1.23,1.26,.12],[-1.41,1.18,-.23],[-1.61,1.05,-.94],44),
  cs_corredor_cima: cam([.60,2.40,3.85],[.73,2.30,3.51],[.43,.48,1.17],70),
  cs_corredor_baixo: cam([.49,.25,3.88],[.65,.35,3.48],[.43,.63,1.13],69),
  cs_corredor_perfil: cam([.20,1.00,3.45],[.36,.95,3.06],[.50,.63,1.13],71),
  cs_corredor_geral: cam([.61,1.74,3.85],[.46,1.52,3.17],[.35,.83,-1.57],57),
  cs_pov_lucas_corredor: cam([-.47,1.34,.98],[.11,1.37,1.04],[.91,.74,2.4]),
  cs_pov_mae_fresta: cam([.22,.79,.14],[.34,.63,.3],[.002,.085,.99],60),
  cs_ombro_mae_porta: cam([.92,1.13,2.99],[.82,1.05,2.72],[.33,.50,1.10],73),
  cs_close_fresta: cam([.61,.14,1.39],[.50,.11,1.22],[.00,.012,.96],66),
  cs_mae_cima: cam([3.43,2.54,1.63],[3.77,2.37,1.78],[3.63,.69,1.43],68),
  cs_mae_baixo: cam([2.11,.27,3.45],[2.3,.42,3.04],[3.52,.83,1.49],60),
  cs_mae_perfil: cam([1.65,1.05,1.4],[1.94,.99,1.28],[3.6,.78,1.22],62),
  cs_mae_geral: cam([1.43,2.37,3.77],[1.75,2.17,3.5],[3.62,.83,1.48],66),
  cs_pov_lucas_mae: cam([.37,1.29,-1.16],[.24,1.24,-.86],[.50,.57,1.35],66),
  cs_pov_mae_celular: cam([3.67,.81,1.03],[3.82,.85,.99],[4.7,.65,1.27],52),
  cs_ombro_mae_quarto: cam([3.89,1.2,.54],[3.66,1.11,.69],[1.21,1.02,2.35]),
  cs_close_celular: cam([4.37,.99,1.71],[4.5,.9,1.55],[4.7,.649,1.27],38),
  cs_cozinha_cima: cam([.08,-.25,9.61],[.31,-.39,9.75],[.64,-1.94,10.24],59),
  cs_cozinha_baixo: cam([1.92,-2.51,11.49],[1.72,-2.37,11.14],[.34,-1.73,10.07],60),
  cs_cozinha_perfil: cam([1.98,-1.59,9.41],[1.69,-1.54,9.57],[.44,-1.82,10.16]),
  cs_cozinha_geral: cam([2.09,-.33,11.79],[1.86,-.48,11.48],[.05,-1.46,9.45],69),
  cs_pov_lucas_mae_cozinha: cam([.51,-1.31,8.37],[.53,-1.4,8.78],[1.55,-1.41,10.1],55),
  cs_pov_mae_escada: cam([1.44,-1.24,9.26],[1.17,-1.25,8.93],[.55,-.72,7.19],57),
  cs_pov_mae_mesa: cam([1.58,-1.51,10.17],[1.37,-1.49,10.15],[-.21,-1.55,10.1]),
  cs_atras_lucas_escada: cam([.48,1.18,4.16],[.64,.79,4.85],[.55,-1.8,8.07],60),
  cs_ombro_mae_mesa: cam([1.98,-1.19,10.61],[1.8,-1.28,10.43],[-.21,-1.55,10.1]),
  cs_close_xicara: cam([.22,-1.56,9.74],[.32,-1.62,9.84],[.59,-1.82,10.10],42),
  cs_close_pao: cam([-.15,-1.62,10.53],[-.05,-1.68,10.46],[.29,-1.88,10.23],42),
  cs_close_relogio: cam([-1.21,-.72,10.45],[-1.44,-.66,10.62],[-1.792,-.53,10.96],41)
};

export async function montaCasaReal(T, g, util = {}) {
  const fotos = await fotosCasa(["parede-quarto","parede-corredor","parede-cozinha","piso-madeira",
    "piso-cozinha","azulejo","teto","geladeira","pia","escrivaninha","violao","quadro-familia","fruteira"]);
  const d = {};
  const std = (color, roughness = .68, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
  const basic = (color, extra) => new T.MeshBasicMaterial({ color, ...extra });
  const madeira = superficieCasa(T, null, [119,79,51], 1, 1, 0, true);
  const nogueira = new T.MeshPhysicalMaterial({ color: 0x77513b, map: madeira.map, normalMap: madeira.normalMap,
    roughness: .42, clearcoat: .33, clearcoatRoughness: .45 });
  const branco = std(0xe4dbcb), escuro = std(0x292b2b), inox = std(0xa3a8a7,.34,.72);
  const jeans = std(0x485c70,.94), linho = std(0xa58a78,.94), dourado = std(0xa98748,.33,.64);
  const ceramica = new T.MeshPhysicalMaterial({ color: 0xece2cf, roughness: .3, clearcoat: .4 });
  const malha = (geo,m,x,y,z,pai=g) => {
    const obj = new T.Mesh(geo,m);
    obj.position.set(x,y,z);
    obj.castShadow = obj.receiveShadow = true;
    pai.add(obj);
    return obj;
  };
  const caixa = (w,h,p,m,x,y,z,r=0,pai=g) => malha(r ?
    new RoundedBoxGeometry(w,h,p,2,r) : new T.BoxGeometry(w,h,p),m,x,y,z,pai);
  const esfera = (a,b,c,m,x,y,z,pai=g) => {
    const o = malha(new T.SphereGeometry(1,20,12),m,x,y,z,pai);
    o.scale.set(a,b,c);
    return o;
  };
  const cil = (r1,r2,h,m,x,y,z,pai=g,aberto=false) =>
    malha(new T.CylinderGeometry(r1,r2,h,28,1,aberto),m,x,y,z,pai);
  const plano = (w,h,m,x,y,z,ry=0,rx=0,pai=g) => {
    const o = malha(new T.PlaneGeometry(w,h),m,x,y,z,pai);
    o.rotation.set(rx,ry,0);
    o.castShadow = false;
    return o;
  };
  const grupo = (x,y,z,pai=g) => {
    const a = new T.Group();
    a.position.set(x,y,z); pai.add(a); return a;
  };
  const imagem = (nome,h,x,y,z,ry) => {
    const m = recorteCasa(T,fotos[nome]);
    if (!m) return false;
    const { width, height } = m.map.image;
    plano(h * width / height,h,m,x,y,z,ry).castShadow = true;
    return true;
  };
  const paredes = (x0,x1,z0,z1,y,h,tema,piso,aberturas={}) => {
    const w = x1-x0, p = z1-z0;
    const lados = [[w,(x1+x0)/2,z0,0],[p,x1,(z1+z0)/2,-Math.PI/2],
      [w,(x1+x0)/2,z1,Math.PI],[p,x0,(z1+z0)/2,Math.PI/2]];
    for (const [i,[n,x,z,ry]] of lados.entries()) {
      const base = grupo(x,y,z); base.rotation.y = ry;
      const m = superficieCasa(T,fotos[tema],[190,178,163],n,h);
      m.shadowSide = T.DoubleSide;
      const trecho = (a,b,baixo,alto) => {
        if (b-a < .001 || alto-baixo < .001) return;
        const o = plano(b-a,alto-baixo,m,(a+b)/2,(alto+baixo)/2,0,0,0,base);
        o.castShadow = true;
        const uv = o.geometry.attributes.uv;
        for (let j=0;j<uv.count;j++) uv.setXY(j,(a+n/2+(b-a)*uv.getX(j))/n,(baixo+(alto-baixo)*uv.getY(j))/h);
        if (baixo === 0) caixa(b-a,.076,.024,madeira,(a+b)/2,.038,.015,.004,base);
      };
      const cortes = aberturas[i] ?? [];
      let a = -n/2;
      for (const [de,ate,baixo,alto] of cortes) {
        trecho(a,de,0,h); trecho(de,ate,0,baixo); trecho(de,ate,alto,h); a=ate;
      }
      trecho(a,n/2,0,h);
    }
    const m = superficieCasa(T,fotos[piso],piso === "piso-madeira" ? [144,105,77] : [171,156,134],w,p,1.15,piso === "piso-madeira");
    plano(w,p,m,(x0+x1)/2,y,(z0+z1)/2,0,-Math.PI/2);
    plano(w,p,superficieCasa(T,fotos.teto,[198,188,172],w,p,1.3),(x0+x1)/2,y+h,(z0+z1)/2,0,Math.PI/2);
  };
  paredes(-3.6,0,-1.4,1.8,0,2.6,"parede-quarto","piso-madeira",{
    0:[[-.06,1.35,1.16,2.24]], 1:[[.17,1.23,0,2.12]]
  });
  paredes(0,1.2,-2,4,0,2.6,"parede-corredor","piso-madeira",{
    1:[[.89,1.81,0,2.12]], 2:[[-.47,.57,0,2.45]], 3:[[-.43,.63,0,2.12]]
  });
  paredes(1.2,5,0,3.95,0,2.6,"parede-quarto","piso-madeira",{
    0:[[.02,1.20,1.12,2.31]], 3:[[-.835,.085,0,2.12]]
  });
  paredes(-1.8,2.2,8,12,terreo,2.6,"parede-cozinha","piso-cozinha",{
    0:[[-.67,.9,0,2.56]], 2:[[-1.40,.10,1.13,2.27]]
  });

  // Os pivôs e batentes são locais. A folha do Lucas abre para dentro do quarto.
  const batente = (x,y,z,w) => {
    for (const dz of [-w/2,w/2]) caixa(.17,2.16,.053,nogueira,x,y+1.08,z+dz,.008);
    caixa(.17,.055,w+.05,nogueira,x,y+2.12,z,.008);
  };
  batente(0,0,.9,1.06); batente(1.2,0,2.35,.92);
  d.portaLucas = grupo(-.054,0,1.40);
  caixa(.055,2.06,1.01,madeira,0,1.057,-.505,.014,d.portaLucas);
  caixa(.058,1.58,.75,nogueira,0,1.10,-.505,.014,d.portaLucas);
  for (const x of [-.052,.052]) esfera(.035,.035,.035,dourado,x,1.01,-.9,d.portaLucas);
  const portaMae = grupo(1.23,0,2.79);
  portaMae.rotation.y = -.47;
  caixa(.055,2.07,.875,madeira,0,1.06,-.4375,.012,portaMae);
  esfera(.04,.036,.036,dourado,-.033,.98,-.79,portaMae);

  const janela = (x,y,z,w,h,ry,cidade) => {
    const j = grupo(x,y,z); j.rotation.y = ry;
    const ceu = basic(cidade ? 0x18263f : 0xa6ac87);
    plano(w,h,ceu,0,0,-.19,0,0,j);
    if (cidade) {
      for (let i=0;i<12;i++) {
        const a = -w/2+.06+i*w/12, altura=.16+(1+ruido1D(i*1.8,8))*.11;
        plano(w/12+.012,altura,basic(i%2 ? 0x101521 : 0x1c2232),a,-h/2+altura/2,-.16,0,0,j);
        for (let k=0;k<3;k++) {
          plano(.016,.012,basic((i+k)%3 ? 0xb7884d : 0x83a3c0),a+(k%2)*.029,-h/2+.055+k*.042,-.151,0,0,j);
        }
      }
    } else {
      for (let i=0;i<8;i++) esfera(.21,.24,.05,basic(i%2 ? 0x63734b : 0x788359),-.66+i*.18,-.47+(1+ruido1D(i*1.67,4))*.16,-.13,j);
    }
    for (const a of [-w/2,0,w/2]) caixa(.038,h+.07,.083,branco,a,0,.018,.008,j);
    for (const b of [-h/2,0,h/2]) caixa(w+.07,.038,.083,branco,0,b,.018,.008,j);
    caixa(w+.16,.047,.2,branco,0,-h/2-.026,.05,.009,j);
    return ceu;
  };
  d.ceuLucas = janela(-1.155,1.7,-1.4,1.41,1.08,0,true);
  d.ceuCozinha = janela(.85,terreo+1.7,12,1.50,1.14,Math.PI,false);
  d.ceuMae = janela(3.71,1.715,0,1.18,1.19,0,true);
  const cortina = std(0xc6bca7,.99);
  d.cortinaLucas = [];
  for (const x of [-1.91,-.40,3.1,4.18]) {
    for (let i=0;i<9;i++) {
      const z=(x<0 ? -1.31 : .08)+Math.sin(i)*.025;
      const dobra=esfera(.035,.67,.061,cortina,x+i*.041,1.69,z);
      if (x<0) d.cortinaLucas.push({dobra,z});
    }
  }

  const cama = (x,z,w,tecido) => {
    caixa(w,.20,2.04,nogueira,x,.23,z,.045);
    caixa(w,.92,.075,nogueira,x,.47,z-1.014,.036);
    caixa(w*.98,.215,1.98,branco,x,.439,z,.085);
    caixa(w,.12,1.46,tecido,x,.54,z+.267,.049);
    for (let i=1;i<11;i++) caixa(w-.029,.008,.009,tecido,x,.602,z-.47+i*.123,.003);
    const n = w>1.2 ? 2 : 1;
    for (let i=0;i<n;i++) caixa(w/n*.72,.136,.45,branco,x+(i-(n-1)/2)*w/n,.59,z-.735,.064);
    for (const a of [-1,1]) for (const b of [-1,1]) caixa(.09,.15,.09,madeira,x+a*(w/2-.08),.075,z+b*.89,.012);
  };
  cama(-2.89,-.20,.97,jeans); cama(3.58,1.5,1.48,linho);
  const mesa = (x,y,z,w,p,h,m=madeira) => {
    caixa(w,.055,p,m,x,y+h,z,.021);
    for (const a of [-1,1]) for (const b of [-1,1]) caixa(.061,h,.061,m,x+a*(w/2-.074),y+h/2,z+b*(p/2-.063),.009);
  };
  mesa(-1.34,0,-1.04,1.55,.58,.76);
  imagem("escrivaninha",.8,-1.33,.40,-.74,0);
  mesa(4.7,0,1.18,.49,.55,.61);
  const lampada = (x,y,z,cor) => {
    const c = grupo(x,y,z);
    cil(.112,.12,.035,dourado,0,.019,0,c);
    cil(.016,.02,.247,inox,0,.14,0,c);
    const m = std(0xe3c59d,.88);
    m.side = T.DoubleSide; m.emissive.setHex(cor);
    cil(.085,.17,.196,m,0,.322,0,c,true);
    return m;
  };
  d.cupulaLucas = lampada(-1.61,.79,-.94,0xffb267);
  d.cupulaMae = lampada(4.75,.64,.99,0xffaf67);
  for (let i=0;i<5;i++) caixa(.15,.023,.21,std([0x91806b,0x6b7f7d,0x995a48,0xc1a28a,0x73645a][i]),-.92,.8+i*.023,-.97+i*.01,.004);
  if (!imagem("violao",1.06,-.54,.56,-.98,0)) {
    const v = grupo(-.54,.05,-.98); v.rotation.z = -.14;
    esfera(.183,.202,.059,madeira,0,.225,0,v);
    esfera(.144,.174,.055,madeira,0,.43,0,v);
    esfera(.061,.061,.009,escuro,0,.394,.057,v);
    caixa(.058,.464,.029,nogueira,0,.67,.022,.007,v);
    caixa(.084,.115,.039,madeira,0,.91,.026,.01,v);
    caixa(.15,.035,.014,escuro,0,.19,.057,.004,v);
    for (let i=0;i<6;i++) caixa(.001,.72,.001,inox,(i-2.5)*.006,.55,.069,0,v);
  }
  caixa(1.50,.057,.27,madeira,-2.71,1.62,-1.22,.015);
  for (const x of [-3.16,-2.92]) {
    caixa(.19,.046,.155,branco,x,1.67,-1.18,.02);
    esfera(.095,.074,.074,jeans,x,1.72,-1.2);
    for (let i=0;i<3;i++) caixa(.084,.008,.012,branco,x,1.761-i*.01,-1.15+i*.026,.003);
  }
  caixa(.16,.035,.14,nogueira,-2.24,1.67,-1.21,.012);
  cil(.022,.036,.14,dourado,-2.24,1.755,-1.21);
  cil(.078,.043,.103,dourado,-2.24,1.85,-1.21);
  for (const [i,z] of [-.65,.18].entries()) {
    const p = grupo(-3.57,1.77,z); p.rotation.y = Math.PI/2;
    caixa(.52,.71,.025,nogueira,0,0,0,.009,p);
    plano(.48,.67,basic(i ? 0xaf826b : 0x426373),0,0,.014,0,0,p);
    esfera(.12,.12,.004,basic(0xd0ac83),.05,.117,.02,p);
    const a = malha(new T.CircleGeometry(.25,3),basic(i ? 0x5f564c : 0x304851),-.03,-.14,.025,p);
    a.scale.y=.77;
  }
  const fio = [], luzinhas = basic(0xffc789);
  for (let i=0;i<=22;i++) {
    const z = -1.29+i*.133, y = 2.26-Math.sin(i*Math.PI/11)**2*.12;
    fio.push(new T.Vector3(-3.565,y,z));
    esfera(.009,.013,.009,luzinhas,-3.548,y-.011,z);
  }
  malha(new T.TubeGeometry(new T.CatmullRomCurve3(fio),26,.003,5,false),escuro,0,0,0);
  // Projeção suave do cordão e da cortina no teto, acima da cabeceira.
  const sombraTeto = basic(0x11182a,{transparent:true,depthWrite:false});
  const sombraCordao = fio.map(p => new T.Vector3(-3.49+(2.26-p.y)*.72,2.598,p.z+.16));
  malha(new T.TubeGeometry(new T.CatmullRomCurve3(sombraCordao),32,.006,6,false),sombraTeto,0,0,0).castShadow=false;
  for (const p of sombraCordao) {
    plano(.026,.018,sombraTeto,p.x+.014,2.597,p.z,0,Math.PI/2);
  }
  d.sombraCordao = sombraTeto;
  d.sombraCortina = grupo(-2.66,2.599,-.90);
  const penumbra = new T.ShaderMaterial({
    uniforms:{forca:{value:0}},
    vertexShader:"varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`
      varying vec2 vUv;
      uniform float forca;
      void main() {
        float dobra = .52 + .48 * sin(32. * vUv.x + 2. * vUv.y);
        vec2 borda = smoothstep(vec2(0.),vec2(.18,.40),vUv) *
          (1. - smoothstep(vec2(.82,.61),vec2(1.),vUv));
        gl_FragColor = vec4(.009,.015,.033,forca * dobra * borda.x * borda.y);
      }`,
    transparent:true,depthWrite:false
  });
  plano(1.18,.66,penumbra,0,0,0,0,Math.PI/2,d.sombraCortina);
  d.penumbraCortina = penumbra.uniforms.forca;

  const quadro = grupo(1.175,1.57,.09); quadro.rotation.y = -Math.PI/2;
  caixa(.52,.42,.036,nogueira,0,0,0,.012,quadro);
  caixa(.466,.37,.008,branco,0,0,.023,.004,quadro);
  if (!imagem("quadro-familia",.34,1.143,1.57,.09,-Math.PI/2)) {
    plano(.39,.297,basic(0x887f70),0,0,.031,0,0,quadro);
    for (const [x,y,c] of [[-.112,.022,0x60565c],[.103,.041,0x353c42],[.006,-.041,0xb78c65]]) {
      esfera(.049,.081,.004,basic(c),x,y-.053,.035,quadro);
      esfera(.028,.035,.004,basic(0xba9275),x,y+.024,.038,quadro);
    }
  }

  // Dezesseis espelhos de 17 cm, piso de 25 cm, corrimão inclinado.
  for (let i=0;i<16;i++) {
    const y=-(i+1)*.17, z=4.125+i*.25;
    caixa(1.055,.19,.255,nogueira,.55,y-.095,z,.012);
    caixa(1.09,.025,.267,madeira,.55,y-.0125,z+.007,.007);
    if (i<15) caixa(.29,.17,.025,madeira,.54,y+.085,z-.12,.006);
  }
  for (const x of [0,1.10]) {
    const a = new T.Vector3(x,.77,4), b = new T.Vector3(x,terreo+.77,8);
    const meio = a.clone().lerp(b,.5);
    const o = cil(.028,.028,a.distanceTo(b),nogueira,...meio);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());
    for (let i=0;i<=8;i++) cil(.012,.012,.76,inox,x,.38-i*.34,4+i*.5);
  }
  const escadaParede = superficieCasa(T,fotos["parede-corredor"],[170,158,146],4,4);
  plano(4,5.32,escadaParede,-.09,-.06,6,Math.PI/2);
  plano(4,5.32,escadaParede,1.16,-.06,6,-Math.PI/2);

  const y = terreo;
  caixa(.78,1.77,.70,branco,-1.37,y+.885,8.60,.067);
  caixa(.78,1.25,.12,inox,-1.37,y+.65,8.99,.035);
  caixa(.78,.49,.12,inox,-1.37,y+1.54,8.99,.035);
  for (const yy of [.82,1.50]) caixa(.027,.22,.053,escuro,-1.63,y+yy,9.07,.011);
  imagem("geladeira",1.77,-1.37,y+.886,9.075,0);
  const azulejo = superficieCasa(T,fotos.azulejo,[190,183,169],2.61,.6,.53);
  plano(2.61,.60,azulejo,-1.79,y+1.22,10.65,Math.PI/2);
  caixa(.583,.83,2.26,std(0x7a877e,.55),-1.47,y+.43,10.68,.022);
  caixa(.63,.052,2.29,std(0x363534,.39),-1.47,y+.87,10.68,.022);
  for (let i=0;i<4;i++) {
    const z=9.85+i*.55;
    caixa(.035,.69,.51,std(0x8d998b,.59),-1.16,y+.455,z,.016);
    caixa(.043,.023,.115,inox,-1.131,y+.7,z,.008);
  }
  caixa(.39,.021,.52,inox,-1.48,y+.904,10.64,.042);
  caixa(.32,.016,.44,std(0x575d60,.28,.48),-1.48,y+.916,10.64,.048);
  malha(new T.TubeGeometry(new T.CatmullRomCurve3([
    new T.Vector3(-1.67,y+.91,10.64),new T.Vector3(-1.67,y+1.19,10.64),
    new T.Vector3(-1.56,y+1.23,10.64),new T.Vector3(-1.46,y+1.15,10.64)]),20,.016,10,false),inox,0,0,0);
  imagem("pia",.94,-1.12,y+.47,10.68,Math.PI/2);

  mesa(.55,y,10.13,1.03,1.1,.765,nogueira);
  for (const lado of [-1,1]) {
    const x=.55+lado*.79;
    mesa(x,y,10.13,.41,.41,.435,nogueira);
    for (const b of [-1,1]) caixa(.044,.54,.041,nogueira,x+lado*.18,y+.70,10.13+b*.171,.008);
    caixa(.046,.13,.373,nogueira,x+lado*.18,y+.92,10.13,.016);
  }
  const tampo = y+.793;
  const termo = std(0x6e3f33,.41);
  cil(.066,.081,.224,termo,.78,tampo+.112,9.85);
  esfera(.071,.037,.071,termo,.78,tampo+.225,9.85);
  cil(.05,.049,.047,escuro,.78,tampo+.259,9.85);
  const alcaGarrafa = malha(new T.TorusGeometry(.062,.012,9,24),escuro,.853,tampo+.154,9.85);
  alcaGarrafa.scale.y=1.15;
  cil(.076,.055,.012,ceramica,.58,tampo+.008,10.10);
  cil(.052,.041,.074,ceramica,.58,tampo+.051,10.10,g,true).material.side = T.DoubleSide;
  cil(.048,.048,.003,std(0x39231b,.27),.58,tampo+.08,10.10);
  malha(new T.TorusGeometry(.026,.007,10,22),ceramica,.636,tampo+.047,10.1);
  cil(.127,.093,.018,ceramica,.29,tampo+.009,10.23);
  const pao = superficieCasa(T,null,[174,108,48],1,.75);
  esfera(.099,.047,.057,pao,.29,tampo+.052,10.23).rotation.y=.32;
  const cortePao = esfera(.068,.005,.009,std(0xb9844b,.94),.29,tampo+.097,10.23);
  cortePao.rotation.y=.32;
  if (!imagem("fruteira",.28,.79,tampo+.14,10.44,0)) {
    cil(.131,.064,.063,std(0x636e60,.35),.79,tampo+.033,10.44);
    for (const [x,z,r,c] of [[.72,10.45,.05,0xc07a39],[.82,10.43,.057,0xa4503e],[.78,10.5,.048,0xa0a454],[.85,10.48,.042,0xbd7841]]) {
      esfera(r,r*.94,r,std(c,.67),x,tampo+.088,z);
    }
  }
  const relogio = grupo(-1.772,-.53,10.96); relogio.rotation.y=Math.PI/2;
  const aro = cil(.172,.172,.042,nogueira,0,0,0,relogio); aro.rotation.x=Math.PI/2;
  malha(new T.CircleGeometry(.153,48),ceramica,0,0,.023,relogio);
  for (let i=0;i<60;i++) {
    const a=i*Math.PI/30, r=.136;
    caixa(i%5 ? .003 : .007,i%5 ? .009 : .018,.002,escuro,r*Math.sin(a),r*Math.cos(a),.025,0,relogio).rotation.z=-a;
  }
  const ponteiro = (r,w,z,m) => {
    const a=grupo(0,0,z,relogio);
    caixa(w,r,.003,m,0,r*.39,0,.001,a); return a;
  };
  d.horas = ponteiro(.082,.013,.034,escuro);
  d.minutos = ponteiro(.122,.008,.038,escuro);
  esfera(.01,.01,.007,dourado,0,0,.043,relogio);
  d.celular=grupo(4.7,.648,1.27); d.celular.rotation.y=.18;
  caixa(.082,.013,.157,escuro,0,0,0,.006,d.celular);
  d.telaCelular=basic(0x111c29);
  caixa(.073,.002,.143,d.telaCelular,0,.007,0,.001,d.celular);
  const tracinho = basic(0x587994);
  caixa(.049,.001,.013,tracinho,0,.0085,-.032,.001,d.celular);

  montaLuz(T,g,d,{grupo,plano,basic});
  if (util.poseMaeCorredor) {
    const mapa = await new T.TextureLoader().loadAsync(util.poseMaeCorredor);
    mapa.colorSpace = T.SRGBColorSpace;
    const altura = .90;
    const [x,y,z] = LUGARES_CASA.mae_corredor;
    const material = new T.MeshStandardMaterial({map:mapa,alphaTest:.4,side:T.DoubleSide,
      roughness:1,emissive:0x6b7c9e,emissiveMap:mapa,emissiveIntensity:.25});
    d.maeFoto = plano(altura*mapa.image.width/mapa.image.height,altura,material,x-.13,y+altura/2,z,-.65);
  }
  for (const foto of Object.values(fotos)) foto?.close();
  d.preparaAmbiente = renderer => {
    if (!d.envMap) {
      const pmrem = new T.PMREMGenerator(renderer), sala = new RoomEnvironment();
      try { d.envTarget = pmrem.fromScene(sala,.075); d.envMap = d.envTarget.texture; }
      finally { sala.dispose(); pmrem.dispose(); }
    }
    return d.envMap;
  };
  if (util.renderer) d.preparaAmbiente(util.renderer);
  animaCasaReal(d,0);
  return d;
}

function montaLuz(T,g,d,{grupo,plano,basic}) {
  const spot = (de,alvo,cor,alcance,angulo,sombra=false) => {
    const l = new T.SpotLight(cor,0,alcance,angulo,.60,2);
    l.position.set(...de); l.target.position.set(...alvo);
    l.castShadow = sombra;
    l.shadow.mapSize.set(768,768);
    l.shadow.camera.near=.05;
    l.shadow.normalBias=.021;
    l.shadow.bias=-.00025;
    g.add(l,l.target); return l;
  };
  d.ambiente = new T.HemisphereLight(0xb3c8f3,0x534033,.2);
  g.add(d.ambiente);
  d.luaLucas = spot([-1.44,2.17,-1.29],[-2.86,.52,.35],0x87b0ff,5,.65,true);
  d.luaMae = spot([3.56,2.17,.095],[3.65,.6,2.1],0x8baeff,5,.57,true);
  d.sol = spot([.83,-.58,12.40],[1.36,-2.61,9.48],0xffbd76,6,.30,true);
  d.praticaLucas = spot([-1.61,1.06,-.94],[-1.39,.64,-.29],0xffb371,3,1.03);
  d.praticaMae = spot([4.75,.99,.99],[4.16,.46,1.48],0xffae70,2.8,.93);
  d.corredor = spot([.60,2.40,3.28],[.94,.56,1.48],0xa6b5d1,3.7,.53);
  d.escada = spot([.65,.93,6.98],[.52,-2.18,7.69],0xffcc92,6,.63);
  d.vazamento = spot([.068,.16,.93],[.72,.055,1.34],0xffbf78,1.7,.95);
  d.tetoLucas = spot([-1.66,1.63,-1.09],[-3.45,2.57,-.77],0x91b5f6,3,.59);

  // A máscara do teatro também desenha a penumbra no piso.
  d.sombraPes = grupo(0,0,.9);
  const m = new T.ShaderMaterial({
    uniforms: { luz:{value:0}, passos:{value:0}, pes:{value:new T.Vector2()} },
    vertexShader: "varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `
      varying vec2 vUv;
      uniform float luz, passos;
      uniform vec2 pes;
      float sombra(float pe, float dist, float z) {
        return 1. - smoothstep(.035 + .075*dist, .063 + .18*dist, abs(z-pe));
      }
      void main() {
        float dist=vUv.x, z=vUv.y-.5;
        float borda=1.-smoothstep(.34+.13*dist,.40+.10*dist,abs(z));
        float bloqueio=max(sombra(pes.x,dist,z),sombra(pes.y,dist,z));
        float alfa=luz*borda*pow(1.-dist,2.)*(1.-bloqueio*.93*passos);
        gl_FragColor=vec4(1.,.49,.16,alfa);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent:true, depthWrite:false, blending:T.AdditiveBlending
  });
  plano(.27,1.04,m,.135,.005,0,0,-Math.PI/2,d.sombraPes);
  d.mascaraFresta = m.uniforms;

  const janela=new T.Vector3(.90,-.73,11.89), fim=new T.Vector3(1.35,-2.60,9.48);
  const eixo=fim.clone().sub(janela), meio=janela.clone().addScaledVector(eixo,.5);
  const geo=new T.CylinderGeometry(.23,.65,eixo.length(),32,1,true);
  d.feixe = new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:{intensidade:{value:0}},
    vertexShader:"varying vec2 vUv; varying vec3 n; varying vec3 v; void main(){vUv=uv; n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}",
    fragmentShader:`
      uniform float intensidade; varying vec2 vUv; varying vec3 n; varying vec3 v;
      void main() {
        float borda = pow(abs(dot(normalize(n),normalize(v))),1.6);
        float alfa=intensidade*borda*smoothstep(0.,.22,vUv.y)*(1.-smoothstep(.86,1.,vUv.y));
        gl_FragColor=vec4(1.,.69,.33,alfa);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side:T.DoubleSide, transparent:true, depthWrite:false, blending:T.AdditiveBlending
  }));
  d.feixe.position.copy(meio);
  d.feixe.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),eixo.clone().normalize().negate());
  g.add(d.feixe);
  const poeiraGeo = new T.BufferGeometry();
  const pos = new Float32Array(67*3);
  poeiraGeo.setAttribute("position",new T.BufferAttribute(pos,3));
  d.poeiraSol = new T.Points(poeiraGeo,new T.PointsMaterial({
    color:0xffddb1, size:.011, transparent:true, opacity:.0, depthWrite:false
  }));
  d.poeiraSol.frustumCulled=false;
  g.add(d.poeiraSol);

  const vaporGeo = new T.PlaneGeometry(.11,.18);
  d.vapor = Array.from({length:5},(_,i) => {
    const material = new T.ShaderMaterial({
      uniforms:{opacidade:{value:0}, fase:{value:i}},
      vertexShader:"varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:`
        varying vec2 vUv; uniform float opacidade, fase;
        void main(){
          float y=vUv.y;
          float x=(vUv.x-.5-.20*sin(9.*y+fase)) / (.08+.21*y);
          float bruma=exp(-x*x*2.)*sin(y*3.14159)*(.76+.24*cos(18.*y-fase));
          gl_FragColor=vec4(.91,.85,.76,opacidade*bruma);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      transparent:true,side:T.DoubleSide,depthWrite:false
    });
    const o = new T.Mesh(vaporGeo,material);
    g.add(o); return o;
  });
}

const luzPorHora = {
  noite:     {amb:.24, lua:18, teto:2.6, sol:1.8, lucas:8, mae:2.5, corredor:2.6, escada:3, hora:"22:38"},
  madrugada: {amb:.10, lua:12, teto:1.9, sol:.12, lucas:0, mae:0, corredor:1.5, escada:0, hora:"03:17"},
  manha:     {amb:.24, lua:24, teto:3.3, sol:45, lucas:0, mae:0, corredor:5, escada:9, hora:"07:20"},
  noite_fim: {amb:.27, lua:17, teto:2.6, sol: .8, lucas:6, mae:12, corredor:4, escada:5, hora:"21:46"}
};

export function animaCasaReal(d,t,{cena={},tc=0}={}) {
  const estado = luzPorHora[cena.hora] ?? luzPorHora.noite;
  const manha = cena.hora === "manha";
  d.ambiente.intensity=estado.amb;
  for (const lua of [d.luaLucas,d.luaMae]) {
    lua.color.setHex(manha ? 0xffd6a0 : 0x89acff);
    lua.intensity=estado.lua;
  }
  d.sol.color.setHex(manha ? 0xffbd76 : 0x809bd5);
  d.sol.intensity=estado.sol;
  d.tetoLucas.intensity=estado.teto;
  const vento=ruido1D(t*.74,18);
  for (const [i,{dobra,z}] of d.cortinaLucas.entries()) {
    dobra.position.z=z+.035*ruido1D(t*.74+i*.19,18);
  }
  d.sombraCortina.position.x=-2.66+.11*vento;
  d.sombraCortina.rotation.y=.15*vento;
  d.sombraCordao.opacity=manha ? .2 : .33;
  d.penumbraCortina.value=manha ? .23 : .45;
  d.praticaLucas.intensity=estado.lucas;
  d.praticaMae.intensity=estado.mae;
  d.corredor.intensity=estado.corredor;
  d.escada.intensity=estado.escada;
  d.cupulaLucas.emissiveIntensity=estado.lucas*.038;
  d.cupulaMae.emissiveIntensity=estado.mae*.042;
  d.ceuLucas.color.setHex(manha ? 0x97adc4 : 0x17243c);
  d.ceuMae.color.copy(d.ceuLucas.color);
  d.ceuCozinha.color.setHex(manha ? 0xc7bf9c : 0x202c42);
  const aberta=cena.porta_lucas === "aberta";
  const abertura=aberta ? 1-mola(Math.max(0,tc),1,0,4.9,7.5) : 0;
  d.portaLucas.rotation.y=abertura*1.46;
  const fresta=Boolean(cena.fresta) && !aberta;
  if (d.maeFoto) d.maeFoto.visible=Boolean(cena.mae_corredor);
  d.sombraPes.visible=fresta;
  const caminha=cena.pes === "anda", parou=cena.pes === "para";
  const p=suave(Math.min(1,tc/1.32));
  const centro=caminha ? -.64+.89*p : .22;
  const balanço=caminha ? .13*Math.sin(tc*11.9) : 0;
  d.mascaraFresta.pes.value.set(centro-.081+balanço,centro+.081-balanço);
  d.mascaraFresta.passos.value=Number(caminha || parou);
  d.mascaraFresta.luz.value=fresta ? .23+ruido1D(t*.41,65)*.012 : 0;
  d.vazamento.intensity=aberta ? abertura*(manha ? 12 : 5) : 0;
  d.feixe.visible=manha;
  d.feixe.material.uniforms.intensidade.value=.079+ruido1D(t*.24,12)*.012;
  d.poeiraSol.visible=manha;
  d.poeiraSol.material.opacity=manha ? .46 : 0;
  const pontos=d.poeiraSol.geometry.attributes.position;
  for (let i=0;i<pontos.count;i++) {
    const f=(i*.61803399+t*.037)%1;
    pontos.setXYZ(i,.90+.45*f+ruido1D(t*.34+i*1.6,21)*(.18+.34*f),
      -.73-1.87*f+ruido1D(t*.3+i*2.8,42)*(.13+.29*f),11.89-2.41*f);
  }
  pontos.needsUpdate=true;
  for (const [i,o] of d.vapor.entries()) {
    const f=((t*.71+i/5)%1+1)%1;
    o.visible=Boolean(cena.cafe);
    o.position.set(.58+ruido1D(t*.69+i*1.7,11)*.045*f,-1.83+f*.25,10.1);
    o.rotation.set(.12*i,i*1.23+.18*Math.sin(t+i),.17*Math.sin(t*2+i));
    o.scale.setScalar(.65+f*.95);
    o.material.uniforms.opacidade.value=.29*Math.sin(Math.PI*f);
    o.material.uniforms.fase.value=t*2.2+i;
  }
  const vibra=cena.vibra ? Math.sin(tc*107)*(.52+.48*Math.sin(tc*9)**2) : 0;
  d.celular.position.set(4.7+.008*vibra,.648+.002*Math.abs(vibra),1.27+.003*vibra);
  d.celular.rotation.y=.18+.063*vibra;
  d.telaCelular.color.setHex(cena.vibra ? 0x5589b9 : 0x111c29);
  const hora=String(cena.hud?.hora ?? estado.hora).match(/^(\d{1,2}):([0-5]\d)$/);
  const [h,m]=(hora ? hora.slice(1) : estado.hora.split(":")).map(Number);
  d.horas.rotation.z=-Math.PI*(h+m/60)/6;
  d.minutos.rotation.z=-Math.PI*m/30;
}
