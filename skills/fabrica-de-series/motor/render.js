// Motor 3D da Máquina 2D: renderiza motor3d/cena.html quadro a quadro no Chrome e monta o mp4.
// Uso: node motor3d/render.js videos/<slug> [--de 0] [--ate 99] [--fps 30] [--trab 4] [--previa] [--saida nome.mp4]
//  --previa: só 2 quadros por segundo, grava _previa/q-0001.jpg... (para conferir antes do render)
const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const puppeteer = require("puppeteer-core");

const RAIZ = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const pasta = args[0];
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const FPS = +opt("--fps", 30);
const TRAB = +opt("--trab", 4);
const PREVIA = args.includes("--previa");
const W = 1080, H = 1920;

const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json",
  ".png": "image/png", ".jpg": "image/jpeg", ".ttf": "font/ttf", ".mp3": "audio/mpeg", ".wav": "audio/wav" };

function servidor() {
  return new Promise((ok) => {
    const s = http.createServer((req, res) => {
      const u = decodeURIComponent(req.url.split("?")[0]);
      let arq = path.join(RAIZ, u);
      if (u.startsWith("/_fontes/")) arq = path.join(RAIZ, "..", "fontes", u.slice(9));
      if (u.startsWith("/_three/")) arq = path.join(__dirname, "node_modules", "three", u.slice(8));
      fs.readFile(arq, (e, d) => {
        if (e) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { "Content-Type": TIPOS[path.extname(arq)] || "application/octet-stream" });
        res.end(d);
      });
    });
    s.listen(0, "127.0.0.1", () => ok(s));
  });
}

async function main() {
  const srv = await servidor();
  const porta = srv.address().port;
  const abreNavegador = () => puppeteer.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true, protocolTimeout: 600000,
    args: ["--use-angle=d3d11", "--enable-gpu-rasterization", "--ignore-gpu-blocklist", "--disable-web-security",
      "--autoplay-policy=no-user-gesture-required", "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows", `--window-size=${W},${H}`],
  });
  const navegadores = [await abreNavegador()];
  const navegador = navegadores[0];
  const url = `http://127.0.0.1:${porta}/motor3d/${opt("--pagina", "cena.html")}?v=${encodeURIComponent(pasta)}`;
  // descobre a duração
  const p0 = (await navegador.pages())[0] || (await navegador.newPage());
  await p0.setViewport({ width: W, height: H });
  p0.on("console", (m) => { if (m.type() === "error" || m.type() === "warn") console.log("[pagina]", m.text()); });
  p0.on("pageerror", (e) => console.log("[erro na pagina]", e.message));
  await p0.goto(url);
  await p0.waitForFunction("window.PRONTO === true", { timeout: 180000, polling: 250 });
  const dur = await p0.evaluate("window.DURACAO");
  const de = +opt("--de", 0), ate = Math.min(+opt("--ate", dur), dur);
  const passo = PREVIA ? FPS / 2 : 1;
  const quadros = [];
  for (let q = Math.round(de * FPS); q < Math.round(ate * FPS); q += passo) quadros.push(q);
  if (opt("--tempos", "")) { quadros.length = 0; opt("--tempos", "").split(",").forEach((x) => quadros.push(Math.round(+x * FPS))); }
  console.log(`duração ${dur.toFixed(1)} s · ${quadros.length} quadros · ${TRAB} trabalhadores`);
  const saidaDir = path.join(RAIZ, pasta, PREVIA ? "_previa" : "_partes");
  fs.rmSync(saidaDir, { recursive: true, force: true });
  fs.mkdirSync(saidaDir, { recursive: true });

  const pedacos = [];
  const tam = Math.ceil(quadros.length / TRAB);
  for (let k = 0; k < TRAB; k++) pedacos.push(quadros.slice(k * tam, (k + 1) * tam));
  const t0 = Date.now();
  let feitos = 0;
  await Promise.all(pedacos.map(async (lista, k) => {
    if (!lista.length) return;
    let pg = p0;
    if (k) {
      const nav = await abreNavegador(); navegadores.push(nav);
      pg = (await nav.pages())[0] || (await nav.newPage());
      await pg.setViewport({ width: W, height: H });
      pg.on("pageerror", (e) => console.log("[erro na pagina]", e.message));
      await pg.goto(url);
      await pg.waitForFunction("window.PRONTO === true", { timeout: 180000, polling: 250 });
    }
    let ff = null;
    if (!PREVIA) {
      ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
        "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", path.join(saidaDir, `parte-${k}.mp4`)]);
    }
    await pg.evaluate((t) => { window.renderAt(t); window.renderAt(t); }, lista[0] / FPS); // aquece (1º quadro saía em branco)
    await pg.screenshot({ type: "jpeg", quality: 50 });
    for (const q of lista) {
      await pg.evaluate((t) => window.renderAt(t), q / FPS);
      const img = await pg.screenshot({ type: "jpeg", quality: PREVIA ? 80 : 95, clip: { x: 0, y: 0, width: W, height: H } });
      if (PREVIA) fs.writeFileSync(path.join(saidaDir, `q-${String(q).padStart(5, "0")}.jpg`), img);
      else if (!ff.stdin.write(img)) await new Promise((r) => ff.stdin.once("drain", r));
      feitos++;
      if (feitos % 150 === 0) {
        const s = (Date.now() - t0) / 1000;
        console.log(`${feitos}/${quadros.length} quadros · ${(feitos / s).toFixed(1)} q/s · faltam ~${Math.round((quadros.length - feitos) / (feitos / s))} s`);
      }
    }
    if (ff) { ff.stdin.end(); await new Promise((r) => ff.on("close", r)); }
  }));
  await Promise.all(navegadores.map((n) => n.close()));
  srv.close();
  if (!PREVIA) {
    const lista = pedacos.map((l, k) => (l.length ? `file 'parte-${k}.mp4'` : null)).filter(Boolean).join("\n");
    fs.writeFileSync(path.join(saidaDir, "lista.txt"), lista);
    const mudo = path.join(saidaDir, "mudo.mp4");
    await new Promise((r) => spawn("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", path.join(saidaDir, "lista.txt"),
      "-c", "copy", mudo], { stdio: "inherit" }).on("close", r));
    console.log("vídeo mudo:", mudo);
  }
  console.log(`pronto em ${Math.round((Date.now() - t0) / 1000)} s`);
}
main().catch((e) => { console.error(e); process.exit(1); });
