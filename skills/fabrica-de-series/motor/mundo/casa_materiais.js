import { ruido2D, suave } from "./anima.js";

export async function fotosCasa(nomes) {
  const entradas = await Promise.all(nomes.map(async nome => {
    const url = new URL("../cenarios/casa_real/" + nome + ".png", import.meta.url);
    try {
      const resposta = await fetch(url);
      if (resposta.ok) return [nome, await createImageBitmap(await resposta.blob())];
    } catch { /* A casa também funciona sem as fotos. */ }
    return [nome, null];
  }));
  return Object.fromEntries(entradas);
}

function lona(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d", { willReadFrequently: true });
}

export function superficieCasa(T, foto, rgb, w, h, repeticao = 0, madeira = false) {
  const c = lona(256, Math.max(32, Math.round(256 * (repeticao ? 1 : h / w))));
  const { width, height } = c.canvas;
  if (foto) {
    const escala = Math.max(width / foto.width, height / foto.height);
    const fw = foto.width * escala, fh = foto.height * escala;
    c.drawImage(foto, (width - fw) / 2, (height - fh) / 2, fw, fh);
  } else {
    const p = c.createImageData(width, height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const grao = madeira ? ruido2D(x / 3, y / 67, 12) * 20 : ruido2D(x, y, 9) * 8;
      const junta = repeticao && (x % (madeira ? 64 : 128) < 2 ||
        (y + (Math.floor(x / 64) % 2) * 87) % (madeira ? 256 : 128) < 2);
      const i = (y * width + x) * 4;
      const v = ruido2D(x / 37, y / 37, 17) * 12 + grao - (junta ? 26 : 0);
      for (let k = 0; k < 3; k++) p.data[i + k] = rgb[k] + v;
      p.data[i + 3] = 255;
    }
    c.putImageData(p, 0, 0);
  }
  const pixels = c.getImageData(0, 0, width, height).data;
  const relevo = lona(width, height), aspereza = lona(width, height);
  const n = relevo.createImageData(width, height), r = aspereza.createImageData(width, height);
  const l = (x, y) => {
    const i = 4 * ((y + height) % height * width + (x + width) % width);
    return (pixels[i] * .2126 + pixels[i + 1] * .7152 + pixels[i + 2] * .0722) / 255;
  };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const dx = l(x + 1, y) - l(x - 1, y), dy = l(x, y + 1) - l(x, y - 1);
    const i = (y * width + x) * 4;
    const inv = 1 / Math.hypot(dx, dy, 1);
    n.data.set([(1 - dx * inv) * 127.5, (1 + dy * inv) * 127.5, (1 + inv) * 127.5, 255], i);
    const a = 255 * ((madeira ? .48 : .74) + (.5 - l(x, y)) * .25);
    r.data.set([a, a, a, 255], i);
  }
  relevo.putImageData(n, 0, 0);
  aspereza.putImageData(r, 0, 0);
  const mapas = [c, relevo, aspereza].map(ctx => {
    const tx = new T.CanvasTexture(ctx.canvas);
    tx.anisotropy = 4;
    if (repeticao) {
      tx.wrapS = tx.wrapT = T.RepeatWrapping;
      tx.repeat.set(w / repeticao, h / repeticao);
    }
    return tx;
  });
  mapas[0].colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({
    map: mapas[0], normalMap: mapas[1], roughnessMap: mapas[2], roughness: 1
  });
}

export function recorteCasa(T, foto) {
  if (!foto) return null;
  const escala = Math.min(1, 1024 / Math.max(foto.width, foto.height));
  const c = lona(Math.round(foto.width * escala), Math.round(foto.height * escala));
  const { width, height } = c.canvas;
  c.drawImage(foto, 0, 0, width, height);
  const p = c.getImageData(0, 0, width, height);
  let x0 = width, x1 = -1, y0 = height, y1 = -1;
  for (let i = 0; i < p.data.length; i += 4) {
    const limite = Math.max(p.data[i], p.data[i + 2]);
    const verde = p.data[i + 1] - limite;
    if (verde > 18) {
      p.data[i + 3] *= 1 - suave((verde - 18) / 50);
      p.data[i + 1] = limite;
    }
    if (p.data[i + 3] < 120) continue;
    const x = i / 4 % width, y = Math.floor(i / 4 / width);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  if (x1 <= x0 || y1 <= y0) return null;
  c.putImageData(p, 0, 0);
  const corte = lona(x1 - x0 + 1, y1 - y0 + 1);
  corte.drawImage(c.canvas, -x0, -y0);
  const tx = new T.CanvasTexture(corte.canvas);
  tx.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map: tx, alphaTest: .47, roughness: .73, side: T.DoubleSide });
}
