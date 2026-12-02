"""Cenário PINTADO pelo Codex no mesmo traço do elenco: texturas (paredes, chão, colcha) para o mundo 3D,
objetos recortados (móveis, relógio sem ponteiros — os ponteiros são do motor), a foto do Lucas cantando (vai na tela do celular)
e o abraço mãe+filho num desenho só.
Uso: python -I motor3d/elenco/gerar_cenario.py quarto_filho
Saída: motor3d/cenarios/<set>/<nome>.png
"""
import shutil
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
from gerar_elenco import ESTILO, roda, tira_verde  # noqa: E402

PINTURA = ("Polished 2D cartoon background painting for a premium animated YouTube Shorts story series, the same style as the attached "
           "character reference: clean dark-brown outlines, smooth soft gradient shading, warm and cool cinematic night lighting, rich "
           "but slightly muted colors, clean high-end vector-like finish, charming detail. No people, no text, no letters, no numbers.")
SETS = {
    "quarto_filho": {
        "texturas": [
            {"id": "parede-fundo", "formato": "16:9", "prompt": "Flat straight-on FRONTAL view (orthographic, no perspective) of the back wall of a 16-year-old Brazilian boy's small bedroom at night: dark navy blue painted wall, two music posters with abstract shapes (no readable text), a skateboard hanging on the wall, a small wooden shelf with sneakers and a small golden trophy, warm fairy string lights draped across, a small framed photo of a little boy in a white church choir robe. The wall fills the ENTIRE image edge to edge: no floor, no ceiling, no furniture in front."},
            {"id": "parede-janela", "formato": "16:9", "prompt": "Flat straight-on FRONTAL view (orthographic, no perspective) of a bedroom side wall at night: dark navy blue wall with a window in the center showing the moon and the warm lights of a Brazilian city at night, light grey curtains half open. The wall fills the ENTIRE image edge to edge: no floor, no ceiling, no furniture."},
            {"id": "chao", "formato": "1:1", "prompt": "TOP-DOWN orthographic view of the wooden floor of a teenager's bedroom: warm wood planks, a round dark grey rug, a pair of sneakers, a grey hoodie dropped on the floor, a backpack. Flat texture, fills the entire image, no walls."},
            {"id": "colcha", "formato": "1:1", "prompt": "TOP-DOWN flat texture of a slightly messy navy blue bed comforter with a small white stars pattern and soft folds, fills the entire image."},
        ],
        "objetos": [
            {"id": "escrivaninha", "prompt": "A small wooden desk seen from the front, with a warm glowing desk lamp, a closed laptop, a stack of school books, a can of soda and a small potted cactus. Object only."},
            {"id": "violao", "prompt": "An acoustic guitar with a few stickers leaning upright, seen from the front. Object only."},
            {"id": "relogio", "prompt": "A round retro twin-bell alarm clock, red, seen from the front, with a clean white face showing the numbers 1 to 12 but with NO clock hands at all. Object only."},
        ],
    },
}


def main():
    nome = sys.argv[1]
    cfg = SETS[nome]
    dest = AQUI.parent / "cenarios" / nome
    dest.mkdir(parents=True, exist_ok=True)
    ref_estilo = str(AQUI / "_codex" / "mae-base" / "base.png")
    for fmt in ("16:9", "1:1"):
        lista = [{"id": c["id"], "prompt": c["prompt"]} for c in cfg["texturas"] if c["formato"] == fmt and not (dest / f"{c['id']}.png").exists()]
        if lista:
            d = roda({"estilo": PINTURA, "formato": fmt, "referencias": [ref_estilo], "cenas": lista}, f"{nome}-tex-{fmt.replace(':', 'x')}")
            for c in lista:
                if (d / f"{c['id']}.png").exists():
                    shutil.copy(d / f"{c['id']}.png", dest / f"{c['id']}.png"); print("ok", c["id"], flush=True)
                else:
                    print("FALHOU", c["id"], flush=True)
    obj = [c for c in cfg["objetos"] if not (dest / f"{c['id']}.png").exists()]
    if obj:
        est = ESTILO.replace("Full body visible from head to feet, centered, the character fills about 80% of the image height.",
                             "The object is centered and fills about 80% of the image.")
        d = roda({"estilo": est, "formato": "1:1", "referencias": [ref_estilo], "cenas": obj}, f"{nome}-obj")
        for c in obj:
            if (d / f"{c['id']}.png").exists():
                tira_verde(d / f"{c['id']}.png", dest / f"{c['id']}.png"); print("ok", c["id"], flush=True)
            else:
                print("FALHOU", c["id"], flush=True)
    # foto do Lucas cantando (vai dentro da tela do celular) e o abraço (dois personagens num desenho)
    foto = dest / "foto-lucas-cantando.png"
    abraco = AQUI / "mae" / "abraco.png"
    lista = []
    if not foto.exists():
        lista.append({"id": "foto-lucas-cantando", "referencias": [str(AQUI / "_codex" / "lucas16-base" / "base.png")],
                      "prompt": "A candid phone photo in the same cartoon style: the teenage boy from the reference (same face, same hair, now in a white t-shirt) singing passionately into a microphone with eyes closed on a small church youth stage, purple and blue stage lights, a few blurry heads of the audience in the foreground. Square photo, fills the image."})
    if not abraco.exists():
        lista.append({"id": "abraco", "referencias": [str(AQUI / "_codex" / "mae-base" / "base.png"), str(AQUI / "_codex" / "lucas16-base" / "base.png")],
                      "prompt": ESTILO + " The woman from the first reference and the teenage boy from the second reference (keep EXACTLY their faces, hair, clothes and style) sitting side by side on the edge of a bed (the bed is NOT drawn) and hugging: the boy cries with his face on his mother's shoulder, she holds the back of his head with one hand, her eyes closed, a tear on her cheek, tender. Both full body, facing the viewer."})
    if lista:
        d = roda({"estilo": "", "formato": "1:1" if not abraco.exists() and foto.exists() else "1:1", "cenas": lista}, f"{nome}-especiais")
        if (d / "foto-lucas-cantando.png").exists():
            shutil.copy(d / "foto-lucas-cantando.png", foto); print("ok foto", flush=True)
        if (d / "abraco.png").exists():
            tira_verde(d / "abraco.png", abraco); print("ok abraco", flush=True)


if __name__ == "__main__":
    main()
