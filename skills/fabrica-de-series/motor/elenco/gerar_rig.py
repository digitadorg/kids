"""Desenhos para o BONECO ARTICULADO (motor3d/boneco.js): 1 desenho em pose A (braços afastados do corpo, pernas separadas)
+ variações da MESMA imagem só mudando boca/olhos (as texturas trocam em cima da mesma malha, sem pulo).
Uso: python -I motor3d/elenco/gerar_rig.py lucas16|diego
Saída: motor3d/elenco/<quem>/rig-<nome>.png (fundo transparente, NÃO recortado: todas do mesmo tamanho, alinhadas)
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
from gerar_elenco import ESTILO, roda  # noqa: E402

POSE_A = ("standing in a relaxed A-POSE facing the viewer, full body: both arms held away from the body at about 30 degrees, "
          "elbows almost straight, hands open and relaxed with palms facing the legs, legs slightly apart with a clear gap between them, "
          "feet pointing forward. IMPORTANT: the arms do NOT touch the torso (pure green background is visible between each arm and the "
          "body) and the legs do NOT touch each other. Neutral calm face, mouth closed, eyes open looking at the viewer.")

RIG = {
    "lucas16": {
        "ref": AQUI / "_codex" / "lucas16-base" / "base.png",
        "desc": ("a 16-year-old Brazilian teenage boy, warm brown skin, short curly black hair, wearing a dark grey hoodie and black "
                 "sweatpants, white sneakers"),
    },
    "mae": {
        "ref": AQUI / "_codex" / "mae-base" / "base.png",
        "desc": ("a Brazilian woman in her late 30s, warm medium-brown skin, dark brown curly hair tied in a big messy bun with a few loose curls, "
                 "small gold hoop earrings, a teal long-sleeve cotton top, slate grey soft trousers, white sneakers"),
    },
    "bia": {
        "ref": None,
        "desc": ("a 16-year-old Brazilian teenage girl, light brown skin, long wavy dark hair with a pink scrunchie, small silver hoop earrings, "
                 "a lilac cropped sweatshirt over a white t-shirt, light jeans, white sneakers, friendly face"),
    },
    "caio": {
        "ref": None,
        "desc": ("a 17-year-old Brazilian teenage boy, light skin, short wavy blond-brown hair under a backwards black cap, a small smirk, "
                 "an oversized green flannel shirt open over a black t-shirt, cargo trousers, black sneakers"),
    },
    "gui": {
        "ref": None,
        "desc": ("a 16-year-old Brazilian teenage boy, dark brown skin, short black hair with a fade, thin, wearing round glasses and dental braces, "
                 "a navy blue zip hoodie, grey joggers, white sneakers, shy face"),
    },
    "diego": {
        "ref": AQUI / "_codex" / "lider6-base" / "base.png",
        "desc": ("the freckled boy from the reference now GROWN UP: a 19-year-old Brazilian young man, light tan skin, the SAME freckles "
                 "and round friendly face, straight light-brown hair in a modern short fringe, a small gap between his front teeth, "
                 "wearing a light-blue denim jacket over a white t-shirt, dark jeans, white sneakers"),
    },
}
EDITS = {
    "boca-a": "SAME image, same pose, same framing, pixel-aligned. Only change the MOUTH: wide open in an 'AH' singing/talking shape, showing the tongue and top teeth. Everything else identical.",
    "boca-o": "SAME image, same pose, same framing, pixel-aligned. Only change the MOUTH: a round open 'OH' shape. Everything else identical.",
    "boca-e": "SAME image, same pose, same framing, pixel-aligned. Only change the MOUTH: open sideways in an 'EH' shape showing the teeth. Everything else identical.",
    "pisca": "SAME image, same pose, same framing, pixel-aligned. Only CLOSE BOTH EYES (a blink, curved lids). Everything else identical.",
    "sorri": "SAME image, same pose, same framing, pixel-aligned. Only change the face: a big warm smile with the mouth open, happy eyes. Everything else identical.",
    "tenso": "SAME image, same pose, same framing, pixel-aligned. Only change the face: nervous and scared, eyebrows up, eyes wide, mouth tight, a small blue sweat drop on the temple. Everything else identical.",
    "maos-relaxadas": "SAME image, same pose, same framing, pixel-aligned. Only change BOTH HANDS: natural relaxed hands with the fingers softly curled and slightly together, thumb resting naturally, like a real person standing at ease (NOT spread, NOT flat). Everything else identical.",
    "maos-fechadas": "SAME image, same pose, same framing, pixel-aligned. Only change BOTH HANDS: closed in a gentle fist as if gripping a microphone handle, fingers wrapped, thumb over the fingers. Everything else identical.",
    "costas": "The SAME character seen exactly FROM BEHIND (back view), same A-pose mirrored (arms away from the body, legs apart), same size and same framing, the same clothes seen from the back (back of the head and hair, back of the jacket/hoodie, back of the trousers and heels). Keep exactly the same colors and drawing style.",
}


def sem_verde(arq, saida):
    im = np.array(Image.open(arq).convert("RGBA")).astype(np.int16)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    ex = g - np.maximum(r, b)
    im[..., 3] = np.clip((150 - ex) * (255 / 90), 0, 255)
    im[..., 1] = np.where(ex > 0, np.maximum(r, b) + ex * 0.15, g)
    Image.fromarray(im.clip(0, 255).astype(np.uint8)).save(saida)  # sem recortar: todas alinhadas


def main():
    quem = sys.argv[1]; cfg = RIG[quem]
    dest = AQUI / quem; dest.mkdir(exist_ok=True)
    estilo = ESTILO + " The character: " + cfg["desc"] + "."
    base = AQUI / "_codex" / f"{quem}-rig" / "rig-base.png"
    if not base.exists():
        ref = {"referencias": [str(cfg["ref"])]} if cfg.get("ref") else {}
        roda({"estilo": estilo, "formato": "9:16", **ref,
              "cenas": [{"id": "rig-base", "prompt": POSE_A + (" Keep EXACTLY the same face, hair, skin, colors and drawing style as the attached reference." if ref else "")}]}, f"{quem}-rig")
    if not base.exists():
        sys.exit("ERRO: o Codex não gerou a pose A")
    sem_verde(base, dest / "rig-base.png"); print("ok rig-base", flush=True)
    faltam = {k: v for k, v in EDITS.items() if not (dest / f"rig-{k}.png").exists()}
    if faltam:
        d = roda({"estilo": "", "formato": "9:16", "referencias": [str(base)],
                  "cenas": [{"id": f"rig-{k}", "prompt": v} for k, v in faltam.items()]}, f"{quem}-rig-edits")
        for k in faltam:
            f = d / f"rig-{k}.png"
            if f.exists():
                sem_verde(f, dest / f"rig-{k}.png"); print("ok", k, flush=True)
            else:
                print("FALHOU", k, flush=True)


if __name__ == "__main__":
    main()
