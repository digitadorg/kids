"""Elenco desenhado pelo Codex em nível de ilustração (estilo série de Shorts) para usar DENTRO do mundo 3D.
Rodada 1: a pose base. Rodada 2: as outras poses editando a base (mesma personagem, mesmo traço).
Depois: tira o verde e grava motor3d/elenco/<quem>/<pose>.png (fundo transparente, recortado).
Uso: python -I motor3d/elenco/gerar_elenco.py mae
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image

AQUI = Path(__file__).resolve().parent
GERAR = Path.home() / ".claude/skills/codex-imagens/gerar.py"

ESTILO = ("Polished 2D cartoon character art for a premium animated YouTube Shorts story series: chibi proportions (the head is about "
          "40% of the body height), big round head, small body, thick clean dark-brown outlines, smooth soft gradient cel shading with a "
          "clearly darker shadow side and a subtle warm rim light, visible cloth folds and seams, big expressive eyes with white sclera, "
          "dark brown pupils and two small white highlights, small rosy cheeks, tiny simple nose, clean high-end vector-like finish. "
          "Full body visible from head to feet, centered, the character fills about 80% of the image height. Solid flat pure green "
          "background #00FF00 everywhere, no floor, no cast shadow, no text, no border.")

ELENCO = {
    "mae": {
        "desc": ("a Brazilian woman in her late 30s, warm medium-brown skin, dark brown curly hair tied in a big messy bun with a few loose "
                 "curls, small gold hoop earrings, a teal long-sleeve cotton top, slate grey soft trousers, white sneakers"),
        "base": "standing relaxed facing the viewer, arms down, calm slightly worried face",
        "poses": {
            "fala": "SAME image, same pose. Only change the mouth: open as if talking (mid-word), keep everything else identical.",
            "pisca": "SAME image, same pose. Only close both eyes (a blink), keep everything else identical.",
            "assustada": "Same character, facing the viewer, both hands on her cheeks, eyes wide open, eyebrows raised high, a blue sweat drop on her temple, mouth showing clenched teeth.",
            "celular": "Same character, facing the viewer, holding a smartphone with both hands at chest height, looking down at the screen, worried frown, the phone screen lights her face with a cold blue glow.",
            "brava": "Same character, facing the viewer, holding a smartphone in her right hand by her side, angry frown, eyebrows down, lips pressed, ready to send an angry message.",
            "ora": "Same character, facing the viewer, eyes closed, both hands together in prayer in front of her chest, head slightly bowed, peaceful.",
            "pensa": "Same character, three-quarter view, one hand on her chin, looking up to the side, remembering something, soft sad face.",
            "decidida": "Same character, facing the viewer, chin up, determined small frown, one fist lightly closed in front of her chest.",
            "alivio": "Same character, facing the viewer, eyes gently closed, soft relieved smile, one hand on her heart.",
            "bracos": "Same character, facing the viewer, arms crossed tightly, tense worried face, a blue sweat drop on her temple.",
            "costas": "Same character seen exactly FROM BEHIND (back view): we see the back of her head with the curly bun, her back and her heels. Arms down.",
            "sentada": "Same character sitting on the floor with her back against a wall, knees up, arms hugging her knees, facing the viewer, tense sad face. Full body.",
            "sentada-fala": "Same character sitting on the floor, knees up, arms hugging her knees, facing the viewer, mouth slightly open, eyes closed, praying quietly. Full body.",
            "anda-1": "Same character walking to the RIGHT, side view, left leg forward, right arm forward, mid-stride, worried face.",
            "anda-2": "Same character walking to the RIGHT, side view, legs passing each other (contact pose), arms close to the body, mid-stride, worried face.",
            "sentada-perfil": "Same character sitting (the seat is NOT drawn), SIDE VIEW facing RIGHT, hands resting on her knees, patient, worried, gentle face, profile.",
            "lagrima": "Same character facing the viewer, eyes full of tears, one tear running down her cheek, a hand on her chest, heartbroken but gentle.",
            # Parte 3
            "sentada-estende": "Same character sitting (the seat is NOT drawn), SIDE VIEW facing RIGHT, her right arm stretched forward offering a smartphone with the lit screen facing forward, calm, gentle, trusting face, profile.",
            "sentada-brava": "Same character sitting (the seat is NOT drawn), facing the viewer, gripping a smartphone in her right hand, angry frown, eyebrows down, jaw tight, ready to answer the call and fight.",
            "sentada-sorri": "Same character sitting (the seat is NOT drawn), facing the viewer, eyes wet with tears, a soft proud smile, both hands resting on her knees.",
        },
    },
    "lucas6": {
        "desc": ("a 6-year-old Brazilian boy, warm brown skin, short curly black hair, big joyful eyes, wearing a white church choir robe "
                 "with a red collar, small black shoes"),
        "base": "standing facing the viewer, singing joyfully and loudly with his mouth wide open, eyes squeezed happily, hands together in front of his chest",
        "poses": {"fala": "SAME image, same pose. Only change the mouth: half open, a different singing syllable, eyes open and happy. Keep everything else identical."},
    },
    "lider6": {
        "desc": ("a 7-year-old Brazilian boy, light tan skin, chubby round face with freckles, straight light-brown hair with a bowl cut, a big "
                 "gap between his front teeth, wearing a white church choir robe with a red collar, small black shoes"),
        "base": "standing facing the viewer, singing VERY loudly and off-key with total confidence: head tilted back, mouth wide open, eyes squeezed shut, arms spread wide",
        "poses": {"fala": "SAME image, same pose. Only change the mouth: a different loud singing syllable, mouth stretched sideways. Keep everything else identical."},
    },
    "coral_a": {
        "desc": ("a 6-year-old Brazilian girl, light tan skin, brown hair in two puffy pigtails, rosy cheeks, wearing a white church choir "
                 "robe with a red collar, small black shoes"),
        "base": "standing facing the viewer, singing sweetly with her mouth open in an O shape, eyes closed, hands together in front of her chest",
        "poses": {},
    },
    "coral_b": {
        "desc": ("a 7-year-old Brazilian boy, dark brown skin, very short black hair, wearing a white church choir robe with a red collar, "
                 "small black shoes"),
        "base": "standing facing the viewer, singing with his mouth open, eyes looking up, hands holding a small blue songbook",
        "poses": {},
    },
    "lucas16": {
        "desc": ("a 16-year-old Brazilian teenage boy, warm brown skin, short curly black hair, tired sad eyes, wearing a dark grey hoodie "
                 "and black sweatpants, barefoot"),
        "base": "standing facing the viewer, one hand holding the edge of a half-open door at his side (the door itself not drawn), shoulders down, sad tired face, eyes slightly red, looking at the viewer",
        "poses": {
            "sentado-costas": "Same character seen exactly FROM BEHIND, sitting on the edge of a bed (the bed is NOT drawn, he sits on nothing), hunched shoulders, head down looking at a smartphone in his hands, a cold blue glow from the phone around his head. Back view.",
            "sentado-frente": "Same character sitting (the seat is NOT drawn), facing the viewer, elbows on his knees, looking down at a smartphone in both hands, the cold blue screen light on his sad face.",
            "mostra-celular": "Same character sitting (the seat is NOT drawn), facing the viewer, holding a smartphone out toward the viewer with the dark screen facing the viewer, eyes red and full of tears about to fall, lips trembling.",
            "perfil": "Same character sitting (the seat is NOT drawn), SIDE VIEW facing LEFT, head down, holding a smartphone in his lap, sad, profile.",
            "chora": "Same character sitting (the seat is NOT drawn), facing the viewer, crying, tears running down, one hand covering his eyes, shoulders shaking.",
            # Parte 3
            "assustado": "Same character sitting (the seat is NOT drawn), facing the viewer, holding a smartphone in his lap, FROZEN in shock: eyes wide open, small pupils, mouth slightly open, a blue sweat drop on his temple, shoulders up.",
            "viva-voz": "Same character sitting (the seat is NOT drawn), facing the viewer, holding a smartphone flat in front of his mouth with both hands (speakerphone call, the screen faces up), nervous, eyebrows tense, listening carefully.",
            "sorriso": "Same character sitting (the seat is NOT drawn), facing the viewer, eyes still a little red, a small shy almost-smile, shoulders relaxed, holding a smartphone in his lap.",
            "olha-lado": "Same character sitting (the seat is NOT drawn), three-quarter view turned to the RIGHT, looking up to someone at his right, unsure, asking with his eyes, holding a smartphone against his chest.",
        },
    },
    "marido": {
        "desc": ("a Brazilian man in his early 40s, warm deep-brown skin, short black hair with a short fade, neat short black beard, "
                 "tired kind eyes, a mustard yellow long-sleeve work shirt with the sleeves rolled up, dark blue jeans, brown work boots"),
        "base": "standing facing the viewer, arms relaxed down, tired neutral face",
        "poses": {
            "pisca": "SAME image, same pose. Only close both eyes (a blink), keep everything else identical.",
            "sacola": "Same character, facing the viewer, holding a white plastic supermarket bag in his LEFT hand (a loaf of bread and a red box visible inside), a ring of keys in his RIGHT hand, tired face, shoulders slightly down.",
            "olha": "Same character, facing the viewer, holding the white plastic supermarket bag in his LEFT hand, looking straight at the viewer with sad, tired, hurt eyes, inner eyebrows raised, mouth closed.",
            "anda-1": "Same character walking to the LEFT, side view, holding the white plastic supermarket bag, right leg forward, mid-stride, tired face.",
            "anda-2": "Same character walking to the LEFT, side view, holding the white plastic supermarket bag, legs passing each other (contact pose), tired face.",
        },
    },
    "mae_jovem": {
        "desc": ("a Brazilian woman in her late 20s, warm medium-brown skin, long loose dark brown curly hair, small gold hoop earrings, "
                 "a mustard yellow t-shirt, light blue jeans, white sneakers"),
        "base": "standing facing the viewer, laughing happily with eyes squeezed shut, holding a pink toothbrush in her right hand near her face",
        "poses": {},
    },
    "marido_jovem": {
        "desc": ("a Brazilian man in his late 20s, warm deep-brown skin, short black curly hair, clean-shaven, a purple t-shirt, dark "
                 "jeans, white sneakers"),
        "base": "standing facing the viewer, laughing out loud, holding a blue toothbrush with white toothpaste foam around his mouth",
        "poses": {},
    },
}


def roda(pedido, nome):
    d = AQUI / "_codex" / nome
    d.mkdir(parents=True, exist_ok=True)
    (d / "pedido.json").write_text(json.dumps(pedido, ensure_ascii=False, indent=1), encoding="utf-8")
    subprocess.run([sys.executable, "-I", str(GERAR), str(d / "pedido.json"), "--saida", str(d)],
                   env={**__import__("os").environ, "PYTHONUTF8": "1"}, timeout=3600)
    return d


def tira_verde(arq, saida):
    im = np.array(Image.open(arq).convert("RGBA")).astype(np.int16)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    excesso = g - np.maximum(r, b)
    a = np.clip((150 - excesso) * (255 / 90), 0, 255)
    # tira o verde que vaza na borda (despill)
    g2 = np.where(excesso > 0, np.maximum(r, b) + excesso * 0.15, g)
    im[..., 1] = g2
    im[..., 3] = a
    out = Image.fromarray(im.clip(0, 255).astype(np.uint8))
    caixa = out.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()
    if caixa:
        x0, y0, x1, y1 = caixa
        out = out.crop((max(0, x0 - 8), max(0, y0 - 8), min(out.width, x1 + 8), min(out.height, y1 + 8)))
    out.save(saida)


def main():
    quem = sys.argv[1]
    cfg = ELENCO[quem]
    dest = AQUI / quem
    dest.mkdir(exist_ok=True)
    estilo = ESTILO + " The character: " + cfg["desc"] + "."
    base = AQUI / "_codex" / f"{quem}-base" / "base.png"
    if not base.exists():
        roda({"estilo": estilo, "formato": "9:16", "cenas": [{"id": "base", "prompt": cfg["base"]}]}, f"{quem}-base")
    if not base.exists():
        sys.exit("ERRO: o Codex não gerou a base")
    tira_verde(base, dest / "base.png")
    faltam = {k: v for k, v in cfg["poses"].items() if not (dest / f"{k}.png").exists()}
    if faltam:
        d = roda({"estilo": estilo, "formato": "9:16", "referencias": [str(base)],
                  "cenas": [{"id": k, "prompt": v + " Keep EXACTLY the same character design, colors, outfit, proportions and drawing style as the attached reference."}
                            for k, v in faltam.items()]}, f"{quem}-poses")
        for k in faltam:
            if (d / f"{k}.png").exists():
                tira_verde(d / f"{k}.png", dest / f"{k}.png")
                print("ok", k, flush=True)
            else:
                print("FALHOU", k, flush=True)


if __name__ == "__main__":
    main()
