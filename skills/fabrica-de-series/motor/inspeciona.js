// Depuração: abre a cena num tempo e devolve medidas do DOM/câmera. Uso: node motor3d/inspeciona.js videos/<slug> <t> "<expressão js>"
const http = require("http"), fs = require("fs"), path = require("path");
const puppeteer = require("puppeteer-core");
const RAIZ = path.resolve(__dirname, "..");
const [pasta, t, expr] = process.argv.slice(2);
const srv = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]);
  let arq = path.join(RAIZ, u);
  if (u.startsWith("/_fontes/")) arq = path.join(RAIZ, "..", "fontes", u.slice(9));
  if (u.startsWith("/_three/")) arq = path.join(__dirname, "node_modules", "three", u.slice(8));
  fs.readFile(arq, (e, d) => { if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": { ".js": "text/javascript", ".html": "text/html", ".json": "application/json" }[path.extname(arq)] || "application/octet-stream" }); res.end(d); });
}).listen(0, "127.0.0.1", async () => {
  const nav = await puppeteer.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--use-angle=d3d11", "--window-size=1080,1920"] });
  const pg = (await nav.pages())[0];
  await pg.setViewport({ width: 1080, height: 1920 });
  pg.on("pageerror", (e) => console.log("[erro]", e.message));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/motor3d/${process.env.PAGINA || "cena.html"}?v=${encodeURIComponent(pasta)}`);
  await pg.waitForFunction("window.PRONTO === true", { timeout: 120000, polling: 250 });
  await pg.evaluate((x) => window.renderAt(x), +t);
  console.log(JSON.stringify(await pg.evaluate(expr), null, 1));
  await nav.close(); srv.close();
});
