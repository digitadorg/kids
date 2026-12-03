"""Prepara o BONECO ARTICULADO a partir do desenho em pose A (gerar_rig.py).
Acha as juntas pela silhueta (pescoço, ombros, cotovelos, punhos, quadris, joelhos, tornozelos), corta o corpo em
6 partes que se SOBREPÕEM nas juntas (cabeça, tronco, braço E/D, perna E/D) e corta a cabeça de cada variação de rosto.
Uso: python -I motor3d/elenco/rig_prep.py lucas16 [--ver]
Saída: motor3d/elenco/<quem>/rig/rig.json + <parte>.png + cabeca-<variação>.png (+ _juntas.jpg com --ver)
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

AQUI = Path(__file__).resolve().parent
VARIACOES = ["base", "boca-a", "boca-o", "boca-e", "pisca", "sorri", "tenso"]


def segs(row):
    d = np.diff(np.r_[0, row.astype(np.int8), 0]); st = np.nonzero(d == 1)[0]; en = np.nonzero(d == -1)[0]
    return [(int(s), int(e)) for s, e in zip(st, en) if e - s > 3]


def juntas(a):
    ys, xs = np.nonzero(a); y0, y1 = int(ys.min()), int(ys.max()); H = y1 - y0; cx = float(xs.mean())
    larg = lambda y: (lambda s: (s[-1][1] - s[0][0]) if s else 0)(segs(a[y]))
    faixa = range(int(y0 + 0.22 * H), int(y0 + 0.42 * H))
    neck = min(faixa, key=larg)
    # axila: 1ª linha abaixo do pescoço com 3 pedaços (braço, tronco, braço)
    axila = next(y for y in range(neck + 20, y1) if len(segs(a[y])) >= 3)
    tronco = lambda y: max(segs(a[y]), key=lambda s: (s[1] - s[0]) - abs((s[0] + s[1]) / 2 - cx) * 2)
    tE, tD = tronco(axila)
    yS = int(neck + 0.55 * (axila - neck))
    sS = segs(a[yS]); oE, oD = sS[0][0], sS[-1][1]
    J = {"neck": [cx, float(neck)], "shoulderE": [(oE + tE) / 2, float(yS)], "shoulderD": [(oD + tD) / 2, float(yS)]}
    # braços: centro do pedaço de fora em cada linha, da axila até a ponta da mão
    for lado in ("E", "D"):
        pts = []
        for y in range(axila, y1):
            s = segs(a[y]); tr = tronco(y) if s else None
            fora = [g for g in s if (g[1] <= tr[0] if lado == "E" else g[0] >= tr[1])] if tr else []
            if not fora:
                if pts and y - pts[-1][1] > 6: break
                continue
            g = fora[0] if lado == "E" else fora[-1]; c = (g[0] + g[1]) / 2
            if pts and abs(c - pts[-1][0]) > 30: break  # pulou pra perna: o braço acabou
            pts.append((c, y))
        ponta = np.array(pts[-1], float); omb = np.array(J["shoulder" + lado])
        J["elbow" + lado] = list(omb + 0.47 * (ponta - omb)); J["wrist" + lado] = list(omb + 0.84 * (ponta - omb)); J["tip" + lado] = list(ponta)
    # virilha: 1ª linha abaixo da axila em que o miolo (entre os braços) vira 2 pernas
    def miolo(y):
        return [g for g in segs(a[y]) if g[1] > J["shoulderE"][0] + 20 and g[0] < J["shoulderD"][0] - 20]
    vir = next(y for y in range(axila + 60, y1) if len(miolo(y)) == 2 and min(g[1] - g[0] for g in miolo(y)) > 40)
    yH = vir - 0.035 * H
    yy = int(vir + 0.05 * H)
    while len(miolo(yy)) != 2 and yy < y1 - 5: yy += 3  # calça larga: as pernas se separam mais embaixo
    pE, pD = miolo(yy)
    J["hipE"] = [(pE[0] + pE[1]) / 2, yH]; J["hipD"] = [(pD[0] + pD[1]) / 2, yH]
    yA = y1 - 0.055 * H
    aE, aD = segs(a[int(yA)])[0], segs(a[int(yA)])[-1]
    J["ankleE"] = [(aE[0] + aE[1]) / 2, yA]; J["ankleD"] = [(aD[0] + aD[1]) / 2, yA]
    for l in "ED": J["knee" + l] = list((np.array(J["hip" + l]) + np.array(J["ankle" + l])) / 2)
    J["pelvis"] = [(J["hipE"][0] + J["hipD"][0]) / 2, yH]
    return J, {"y0": y0, "y1": y1, "cx": cx, "axila": axila, "virilha": vir}


def regioes(a, J, info):
    h, w = a.shape; Y, X = np.mgrid[0:h, 0:w]
    neck = J["neck"][1]; yS = J["shoulderE"][1]; ax = info["axila"]; yH = J["hipE"][1]
    lab = np.zeros((h, w), np.uint8)  # 0 fundo,1 cabeça,2 tronco,3 braçoE,4 braçoD,5 pernaE,6 pernaD
    lab[a] = 2
    lab[a & (Y < neck)] = 1
    # braços: abaixo do ombro, fora da linha que liga o ombro à borda do tronco na axila; abaixo da axila, os pedaços de fora
    rows_t = {}
    for y in range(int(yS), h):
        s = segs(a[y])
        if not s: continue
        tr = max(s, key=lambda g: (g[1] - g[0]) - abs((g[0] + g[1]) / 2 - info["cx"]) * 2)
        rows_t[y] = tr
    for y, tr in rows_t.items():
        if y < ax:
            k = (y - yS) / max(1, ax - yS)
            bE = J["shoulderE"][0] + k * (tr[0] - J["shoulderE"][0]) if y >= ax - 1 else J["shoulderE"][0] + k * (rows_t.get(ax, tr)[0] - J["shoulderE"][0])
            bD = J["shoulderD"][0] + k * (rows_t.get(ax, tr)[1] - J["shoulderD"][0])
            lab[y, :int(bE)][a[y, :int(bE)]] = 3; lab[y, int(bD):][a[y, int(bD):]] = 4
        elif y < yH + 0.02 * (info["y1"] - info["y0"]) or y < J["tipE"][1] + 2:
            for g in segs(a[y]):
                c = (g[0] + g[1]) / 2
                if g[1] <= tr[0] + 1 and g != tr and c < J["shoulderE"][0]: lab[y, g[0]:g[1]] = 3
                elif g[0] >= tr[1] - 1 and g != tr and c > J["shoulderD"][0]: lab[y, g[0]:g[1]] = 4
    # pernas: abaixo do quadril
    meio = J["pelvis"][0]
    pe = a & (Y > yH) & (lab != 3) & (lab != 4)
    lab[pe & (X < meio)] = 5; lab[pe & (X >= meio)] = 6
    return lab


def main():
    quem = sys.argv[1]; pasta = AQUI / quem; out = pasta / "rig"; out.mkdir(exist_ok=True)
    base = np.array(Image.open(pasta / "rig-base.png").convert("RGBA")); a = base[..., 3] > 128
    J, info = juntas(a); lab = regioes(a, J, info)
    H = info["y1"] - info["y0"]; ov = int(0.018 * H)  # sobreposição nas juntas
    nomes = {1: "cabeca", 2: "tronco", 3: "bracoE", 4: "bracoD", 5: "pernaE", 6: "pernaD"}
    partes = {}
    for k, nome in nomes.items():
        m = lab == k
        m = ndimage.binary_dilation(m, iterations=ov) & (base[..., 3] > 8)
        if k == 2: m &= ~ndimage.binary_dilation(lab == 1, iterations=2) | (lab == 2)
        ys, xs = np.nonzero(m); bb = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
        partes[nome] = {"bbox": bb}
        srcs = VARIACOES if nome == "cabeca" else (["base", "maos-relaxadas", "maos-fechadas"] if nome.startswith("braco") else ["base"])
        for v in srcs:
            f = pasta / f"rig-{v}.png"
            if not f.exists(): continue
            im = np.array(Image.open(f).convert("RGBA")); im[..., 3] = (im[..., 3] * m).astype(np.uint8)
            nomearq = f"cabeca-{v}.png" if nome == "cabeca" else (f"{nome}.png" if v == "base" else f"{nome}-{v}.png")
            Image.fromarray(im[bb[1]:bb[3], bb[0]:bb[2]]).save(out / nomearq)
        if nome == "cabeca": partes[nome]["variacoes"] = [v for v in VARIACOES if (pasta / f"rig-{v}.png").exists()]
        if nome.startswith("braco"): partes[nome]["maos"] = [v for v in ("maos-relaxadas", "maos-fechadas") if (pasta / f"rig-{v}.png").exists()]
    rig = {"quem": quem, "img": [int(a.shape[1]), int(a.shape[0])], "y0": info["y0"], "y1": info["y1"], "cx": info["cx"],
           "juntas": {k: [round(float(v[0]), 1), round(float(v[1]), 1)] for k, v in J.items()}, "partes": partes}
    (out / "rig.json").write_text(json.dumps(rig, indent=1), encoding="utf-8")
    print("ok", quem, {k: v for k, v in rig["juntas"].items()})
    if "--ver" in sys.argv:
        cores = [(0, 0, 0), (255, 80, 80), (80, 200, 80), (80, 120, 255), (255, 200, 40), (200, 80, 255), (40, 220, 220)]
        viz = Image.fromarray(np.array(cores, np.uint8)[lab]).convert("RGB")
        viz = Image.blend(Image.fromarray(base[..., :3]), viz, 0.45); d = ImageDraw.Draw(viz)
        for k, (x, y) in J.items(): d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=(255, 255, 255), outline=(0, 0, 0), width=3)
        viz.thumbnail((470, 836)); viz.save(out / "_juntas.jpg", quality=85)


if __name__ == "__main__":
    main()
