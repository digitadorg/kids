const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { performance } = require("node:perf_hooks");

const raiz = path.resolve(__dirname,"../..");
const rel = "motor3d/mundo";
const saida = path.join(__dirname,"_fotos");
const tipos = {".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",
  ".png":"image/png",".jpg":"image/jpeg"};
const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const indiceSet = process.argv.indexOf("--set");
const set = indiceSet === -1 ? "igreja" : process.argv[indiceSet + 1];
const paginas = new Map([["igreja","teste-igreja.html"],["casa","teste-casa.html"]]);
const poseMae = "motor3d/elenco/mae/sentada-perfil.png";
const planosCorredor = new Set([
  "cs_corredor_cima","cs_corredor_baixo","cs_corredor_perfil","cs_corredor_geral",
  "cs_ombro_mae_porta","cs_pov_lucas_mae","cs_pov_mae_fresta","cs_close_fresta"
]);
const planosPortaAberta = new Set([
  "cs_pov_mae_quarto","cs_pov_lucas_corredor","cs_ombro_lucas_quarto"
]);

function estadoFotoCasa(nome) {
  const corredor = planosCorredor.has(nome);
  const cozinha = /cozinha|escada|_mesa$|_(xicara|pao|relogio)$/.test(nome);
  const pes = nome.endsWith("_fresta");
  const madrugada = corredor || nome.startsWith("cs_mae_") ||
    nome.includes("celular") || nome.endsWith("_teto") || nome === "cs_ombro_mae_quarto";
  return {
    hora: cozinha ? "manha" : madrugada ? "madrugada" : "noite",
    cafe: cozinha,
    fresta: corredor,
    pes: pes ? "anda" : false,
    porta_lucas: planosPortaAberta.has(nome) ? "aberta" : "fechada",
    mae_corredor: corredor && !pes,
    vibra: nome.includes("celular")
  };
}

function resolveRota(url) {
  const rota = decodeURIComponent(url.split("?")[0]);
  const limpa = rota.startsWith("/_three/") ? "motor3d/node_modules/three/" + rota.slice(8) : rota.slice(1);
  const destino = path.resolve(raiz,limpa);
  const relativa = path.relative(raiz,destino).split(path.sep).join("/");
  const permitido = [rel+"/","motor3d/cenarios/igreja_real/","motor3d/cenarios/casa_real/","motor3d/node_modules/three/"];
  if (relativa !== poseMae && !permitido.some(p => relativa.startsWith(p))) return null;
  return destino;
}

async function servidor() {
  const srv = http.createServer(async (req,res) => {
    try {
      const arquivo = resolveRota(req.url);
      if (!arquivo) { res.writeHead(404).end(); return; }
      let conteudo = await fs.readFile(arquivo);
      if (arquivo === path.join(__dirname,paginas.get("casa"))) {
        conteudo = conteudo.toString("utf8").replace(
          "montaCasaReal(THREE,g,{renderer})",
          `montaCasaReal(THREE,g,{renderer,poseMaeCorredor:${JSON.stringify("/"+poseMae)}})`
        );
      }
      res.writeHead(200,{"Content-Type":tipos[path.extname(arquivo)] ?? "application/octet-stream"});
      res.end(conteudo);
    } catch (e) {
      res.writeHead(e.code==="ENOENT" || e.code==="EISDIR" ? 404 : 400).end();
    }
  });
  await new Promise((pronto,falha) => {
    srv.once("error",falha);
    srv.listen(0,"127.0.0.1",pronto);
  });
  return srv;
}

function grade(total) {
  const colunas = 5, w = 192, h = 342, rodape = 27, margem = 8, cel = h+rodape;
  return {colunas,w,h,rodape,margem,cel,largura:colunas*(w+margem)+margem,
    altura:Math.ceil(total/colunas)*(cel+margem)+margem};
}

async function testar() {
  const assert = require("node:assert/strict");
  assert.equal(resolveRota("/"+rel+"/teste-igreja.html"),path.join(__dirname,"teste-igreja.html"));
  assert.equal(resolveRota("/_three/build/three.module.js"),path.join(raiz,"motor3d/node_modules/three/build/three.module.js"));
  assert.equal(resolveRota("/"+rel+"/%2e%2e/%2e%2e/AGENTS.md"),null);
  const { registerHooks } = require("node:module");
  const { pathToFileURL } = require("node:url");
  const modulos = ["igreja_real.js","anima.js"].map(nome => pathToFileURL(path.join(__dirname,nome)).href);
  const hook = registerHooks({
    load(url, context, next) {
      return next(url,modulos.includes(url) ? {...context,format:"module"} : context);
    }
  });
  const { CAMS_IGREJA, ASSENTOS, LUGAR_MAE, LUGAR_BIA, LUGAR_CAIO, LUGAR_GUI } =
    await import("./igreja_real.js").finally(() => hook.deregister());
  const cams = Object.keys(CAMS_IGREJA);
  for (const nome of ["ig_dois_palco","ig_lucas_close","ig_diego_close","ig_mae_close"]) {
    assert.ok(cams.includes(nome), nome);
  }
  assert.equal(cams.length,24);
  assert.equal(grade(cams.length).altura,1893);
  assert.equal(ASSENTOS.length,144);
  assert.equal(new Set(ASSENTOS.map(({x,z}) => `${x},${z}`)).size,144);
  assert.deepEqual(LUGAR_MAE,{x:-1.6,z:-5.3,fileira:1,lado:"esquerda"});
  for (const lugar of [LUGAR_BIA,LUGAR_CAIO,LUGAR_GUI]) {
    assert.ok(ASSENTOS.includes(lugar) && lugar.fileira >= 11);
  }
  const srv = await servidor();
  try {
    const base = "http://127.0.0.1:"+srv.address().port;
    const pagina = await fetch(base+"/"+rel+"/"+paginas.get(set));
    assert.equal(pagina.status,200);
    const html = await pagina.text();
    assert.match(html,/window\.foto/);
    if (set === "casa") {
      assert.ok(html.includes(`poseMaeCorredor:"/${poseMae}"`));
      assert.equal((await fetch(base+"/"+poseMae)).status,200);
      for (const nome of planosCorredor) {
        assert.equal(estadoFotoCasa(nome).hora,"madrugada");
        assert.ok(estadoFotoCasa(nome).fresta);
      }
      for (const nome of ["cs_close_xicara","cs_close_pao","cs_cozinha_cima","cs_atras_lucas_escada"]) {
        assert.equal(estadoFotoCasa(nome).hora,"manha");
      }
      assert.equal(estadoFotoCasa("cs_lucas_geral").hora,"noite");
    }
    assert.equal((await fetch(base+"/_three/build/three.module.js")).status,200);
    assert.equal((await fetch(base+"/motor3d/cenarios/igreja_real/inexistente.png")).status,404);
    assert.equal((await fetch(base+"/motor3d/cenarios/casa_real/inexistente.png")).status,404);
  } finally { srv.close(); }
  console.log("Rotas, servidor, 24 câmeras, 144 assentos e dimensões da folha conferidos.");
}

async function main() {
  const puppeteer = require("puppeteer-core");
  await fs.mkdir(saida,{recursive:true});
  const srv = await servidor();
  const perfil = await fs.mkdtemp(path.join(saida,"chrome-"));
  let navegador;
  try {
    navegador = await puppeteer.launch({
      executablePath:process.env.CHROME_PATH || chrome, userDataDir:perfil, headless:true, pipe:true, dumpio:process.argv.includes("--debug-chrome"),
      protocolTimeout:180000,
      args:[process.argv.includes("--software") ? "--use-angle=swiftshader" : "--use-angle=d3d11",
        "--enable-unsafe-swiftshader","--enable-gpu-rasterization","--ignore-gpu-blocklist",
        "--disable-background-timer-throttling","--disable-renderer-backgrounding"],
    });
    const pg = (await navegador.pages())[0] || await navegador.newPage();
    await pg.setViewport({width:1080,height:1920,deviceScaleFactor:1});
    pg.on("pageerror",erro=>console.error(erro.message));
    await pg.goto("http://127.0.0.1:"+srv.address().port+"/"+rel+"/"+paginas.get(set)+"?qa=1");
    await pg.waitForFunction("window.PRONTO || window.FALHA",{ timeout:120000,polling:250 });
    const falha = await pg.evaluate(()=>window.FALHA);
    if (falha) throw Error(falha);
    const cams = await pg.evaluate(()=>window.cameras);
    const fotografar = set === "casa"
      ? nome => pg.evaluate((cam,estado) => window.foto(cam,.42,estado),nome,estadoFotoCasa(nome))
      : nome => pg.evaluate(cam => window.foto(cam),nome);
    await fotografar(cams[0]);
    await fotografar(cams[0]);
    await pg.screenshot({type:"jpeg",quality:75});
    let total = 0;
    for (const cam of cams) {
      const inicio = performance.now();
      await fotografar(cam);
      await pg.screenshot({type:"jpeg",quality:90,path:path.join(saida,cam+".jpg")});
      const ms = performance.now()-inicio;
      total += ms;
      console.log(cam,ms.toFixed(0)+" ms");
    }
    const folha = await pg.evaluate(async (nomes,g) => {
      const canvas = document.createElement("canvas");
      canvas.width=g.largura; canvas.height=g.altura;
      const c=canvas.getContext("2d");
      c.fillStyle="#222027"; c.fillRect(0,0,canvas.width,canvas.height);
      c.font="13px monospace"; c.fillStyle="#f6ede4";
      await Promise.all(nomes.map(async (nome,i) => {
        const img=new Image(); img.src="_fotos/"+nome+".jpg"; await img.decode();
        const x=g.margem+(i%g.colunas)*(g.w+g.margem);
        const y=g.margem+Math.floor(i/g.colunas)*(g.cel+g.margem);
        c.drawImage(img,x,y,g.w,g.h);
        c.fillText(nome,x+3,y+g.h+17,g.w-6);
      }));
      return canvas.toDataURL("image/jpeg",0.94).split(",")[1];
    },cams,grade(cams.length));
    await fs.writeFile(path.join(saida,set === "casa" ? "casa-folha.jpg" : "folha.jpg"),Buffer.from(folha,"base64"));
    console.log(cams.length+" fotos. Média por quadro com captura: "+(total/cams.length).toFixed(0)+" ms.");
  } finally {
    try { await navegador?.close(); } finally {
      srv.close();
      await fs.rm(perfil,{recursive:true,force:true,maxRetries:3,retryDelay:150});
    }
  }
}

async function rodar() {
  if (!paginas.has(set)) throw Error("Use --set casa ou --set igreja.");
  if (process.argv.includes("--test")) {
    await testar();
    if (set === "casa") await import("./valida-casa.mjs");
  } else await main();
}
rodar().catch(e=>{ console.error(e); process.exitCode=1; });

