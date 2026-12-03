"""Desenhos extras da Domingo P4 (o que o boneco articulado não cobre). Uso: python -I motor3d/elenco/gerar_p4_extras.py [grupo]
Grupos: deitados | jovens | especiais
"""
import shutil
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
from gerar_elenco import ESTILO, roda, tira_verde  # noqa: E402

RIG = lambda q: str(AQUI / "_codex" / f"{q}-rig" / "rig-base.png")
MANTEM = " Keep EXACTLY the same character design, face, hair, colors, outfit, proportions and drawing style as the attached reference."
DEITADOS = [
    ("lucas16", "deitado-acordado", "Same character lying on his back in bed seen from DIRECTLY ABOVE (top-down view), head on a white pillow, a navy blanket with small white stars up to his chest, arms on top of the blanket, eyes WIDE OPEN staring at the ceiling, tense, the cold blue glow of a phone on his face. The bed and pillow ARE drawn. Full figure."),
    ("lucas16", "dormindo", "Same character asleep on his back in bed seen from DIRECTLY ABOVE (top-down view), head on a white pillow, navy blanket with small white stars, eyes closed, peaceful small smile, one hand resting on a smartphone on his chest. The bed and pillow ARE drawn. Full figure."),
    ("mae", "deitada-acordada", "Same character lying on her side in a double bed seen from DIRECTLY ABOVE (top-down view), hair loose on a white pillow, a light grey blanket, eyes OPEN in the dark, listening, worried. The bed and pillow ARE drawn. Full figure."),
]
MAE = [
    ("mae", "sentada-tensa", "Same character SITTING on a church pew (the pew is NOT drawn), facing the viewer, about to stand up: hands gripping the edge of the seat, body leaning forward, worried tense face looking ahead. Full body."),
    ("mae", "sentada-chora", "Same character SITTING (the seat is NOT drawn), facing the viewer, moved to tears in a good way: one hand over her mouth, tears running, eyes shining, looking up ahead. Full body."),
]
JOVENS = [
    ("bia", "sentado-frente", "Same character SITTING on a church pew (the pew is NOT drawn, sitting on nothing), facing the viewer, hands on her lap, curious face. Full body."),
    ("bia", "sentado-costas", "Same character sitting (the seat is NOT drawn), seen exactly FROM BEHIND (back view): back of the head with the scrunchie and long wavy hair, shoulders. Full body."),
    ("caio", "sentado-ri", "Same character SITTING (the seat is NOT drawn), facing the viewer, giggling mockingly with one hand covering his mouth, eyes squinting, shoulders up. Full body."),
    ("caio", "sentado-serio", "Same character SITTING (the seat is NOT drawn), facing the viewer, suddenly serious and a bit ashamed, hands on his knees, eyebrows down. Full body."),
    ("caio", "sentado-costas", "Same character sitting (the seat is NOT drawn), seen exactly FROM BEHIND (back view): backwards cap, back of the flannel shirt. Full body."),
    ("gui", "sentado-frente", "Same character SITTING ALONE (the seat is NOT drawn), facing the viewer, head down, ashamed, holding a smartphone in both hands on his lap. Full body."),
    ("gui", "sentado-costas", "Same character sitting (the seat is NOT drawn), seen exactly FROM BEHIND (back view), head slightly down. Full body."),
    ("gui", "arrependido", "Same character STANDING facing the viewer, head down, eyes up with regret, holding a smartphone in one hand by his chest, apologizing. Full body."),
]


def lote(itens, nome):
    porq = {}
    for q, pose, prompt in itens: porq.setdefault(q, []).append((pose, prompt))
    for q, ps in porq.items():
        faltam = [(p, pr) for p, pr in ps if not (AQUI / q / f"{p}.png").exists()]
        if not faltam: continue
        d = roda({"estilo": ESTILO, "formato": "9:16", "referencias": [RIG(q)], "cenas": [{"id": p, "prompt": pr + MANTEM} for p, pr in faltam]}, f"p4-{nome}-{q}")
        for p, _ in faltam:
            if (d / f"{p}.png").exists(): tira_verde(d / f"{p}.png", AQUI / q / f"{p}.png"); print("ok", q, p, flush=True)
            else: print("FALHOU", q, p, flush=True)


def especiais():
    dest = AQUI.parent / "cenarios" / "quarto_filho"
    itens = [
        {"id": "abraco-lucas-gui", "referencias": [RIG("lucas16"), RIG("gui")],
         "prompt": ESTILO + " The curly-haired teenage boy in the dark grey hoodie from the first reference and the boy with round glasses and braces in the navy hoodie from the second reference (keep EXACTLY their faces, hair, clothes and style) hugging each other, standing, side by side facing the viewer, the boy with glasses crying with relief, the curly boy with a small forgiving smile, one hand patting the other's back. Both full body."},
        {"id": "foto-culto", "referencias": [RIG("lucas16"), RIG("diego")],
         "prompt": "A candid phone video frame in the SAME cartoon style as the references: on a church stage with warm and blue stage lights, the curly-haired teenage boy from the first reference and the freckled young man with the denim jacket from the second reference singing together loudly and happily into microphones on stands, the young man with arms wide open, a few blurry heads of the audience in the foreground with raised hands. Square, fills the image, no text."},
    ]
    falta = [c for c in itens if not (dest / f"{c['id']}.png").exists()]
    if not falta: return
    d = roda({"estilo": "", "formato": "1:1", "cenas": falta}, "p4-especiais")
    for c in falta:
        f = d / f"{c['id']}.png"
        if not f.exists(): print("FALHOU", c["id"], flush=True); continue
        if c["id"].startswith("abraco"): tira_verde(f, AQUI / "lucas16" / "abraco-gui.png")
        else: shutil.copy(f, dest / f"{c['id']}.png")
        print("ok", c["id"], flush=True)


if __name__ == "__main__":
    g = sys.argv[1] if len(sys.argv) > 1 else "tudo"
    if g in ("deitados", "tudo"): lote(DEITADOS, "deitados")
    if g in ("jovens", "tudo"): lote(JOVENS, "jovens")
    if g in ("especiais", "tudo"): especiais()
    if g in ("mae", "tudo"): lote(MAE, "mae")
