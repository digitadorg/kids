"""Mãos em primeira pessoa desenhadas pelo Codex (mesmo traço do elenco): segurando o celular (tela verde = buraco
onde o motor mostra a tela de verdade) e o punho batendo na porta.
Grava motor3d/elenco/mae/mao-celular.png (+ mao-celular.json com a posição da tela) e motor3d/elenco/mae/punho.png
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
from gerar_elenco import roda, tira_verde  # noqa: E402

ESTILO = ("Polished 2D cartoon art for a premium animated YouTube Shorts story series: thick clean dark-brown outlines, smooth soft "
          "gradient cel shading with a darker shadow side and a subtle warm rim light, clean high-end vector-like finish. Skin: warm "
          "medium-brown. Sleeve: teal long-sleeve cotton top. A small gold ring on the ring finger. Solid flat pure green background "
          "#00FF00, no text, no border.")
CENAS = [
    {"id": "mao-celular", "prompt": ("First-person point of view: the viewer's own LEFT hand coming from the bottom of the image holding a black "
                                       "modern smartphone upright (portrait) facing the viewer, centered, the phone fills about 70% of the image "
                                       "height. Four fingers wrap around the LEFT edge of the phone, the thumb rests on the RIGHT edge near the "
                                       "bottom, the palm is behind the phone. The phone screen is a perfectly flat, solid, pure green #00FF00 "
                                       "rectangle with rounded corners and NOTHING on it, the same green as the background. Thin black bezel.")},
    {"id": "punho", "prompt": ("First-person point of view: the viewer's own RIGHT hand raised as a closed fist about to knock on a door, "
                                 "seen from behind, the knuckles facing away from the viewer, the fist in the upper middle of the image, the "
                                 "teal sleeve and forearm coming from the bottom right corner. Tense grip.")},
]


def main():
    d = roda({"estilo": ESTILO, "formato": "9:16", "cenas": CENAS}, "mae-maos")
    dest = AQUI / "mae"
    for c in CENAS:
        arq = d / f"{c['id']}.png"
        if not arq.exists():
            print("FALHOU", c["id"]); continue
        tira_verde(arq, dest / f"{c['id']}.png")
        print("ok", c["id"])
    # acha o buraco da tela (transparente e sem tocar a borda)
    im = np.array(Image.open(dest / "mao-celular.png"))
    vazio = im[..., 3] < 60
    rot, n = ndimage.label(vazio)
    borda = set(np.unique(np.concatenate([rot[0], rot[-1], rot[:, 0], rot[:, -1]])))
    melhor = max((k for k in range(1, n + 1) if k not in borda), key=lambda k: (rot == k).sum(), default=None)
    if melhor is None:
        sys.exit("ERRO: não achei a tela verde dentro do celular")
    ys, xs = np.where(rot == melhor)
    H, W = vazio.shape
    info = {"x0": xs.min() / W, "x1": (xs.max() + 1) / W, "y0": ys.min() / H, "y1": (ys.max() + 1) / H, "w": W, "h": H}
    (dest / "mao-celular.json").write_text(json.dumps(info), encoding="utf-8")
    print("tela", info)


if __name__ == "__main__":
    main()
