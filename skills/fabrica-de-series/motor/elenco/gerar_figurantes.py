"""Figurantes da plateia (mesmo traço do elenco): cada um SENTADO de frente + SENTADO de costas (editando o de frente).
Uso: python -I motor3d/elenco/gerar_figurantes.py
Saída: motor3d/elenco/fig_<n>/sentado-frente.png e sentado-costas.png (recortados, fundo transparente)
"""
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
from gerar_elenco import ESTILO, roda, tira_verde  # noqa: E402

FIG = {
    "fig_1": "a Brazilian grandmother around 70, light brown skin, short curly white hair, round glasses, a lilac floral dress, a small Bible on her lap",
    "fig_2": "a Brazilian man around 45, dark brown skin, short black hair with grey temples, a light blue button shirt, dark trousers",
    "fig_3": "a Brazilian woman around 35, light skin, long straight brown hair, a mustard yellow blouse, jeans",
    "fig_4": "a Brazilian teenage girl around 14, medium brown skin, black braids, a white t-shirt with a small heart, jeans",
    "fig_5": "a Brazilian grandfather around 72, tan skin, bald with white beard, a beige polo shirt, brown trousers",
    "fig_6": "a Brazilian young man around 25, warm brown skin, short twisted hair, a black t-shirt, jeans",
    "fig_7": "a Brazilian woman around 50, dark skin, short natural hair, gold earrings, an emerald green dress",
    "fig_8": "a Brazilian boy around 9, light tan skin, messy brown hair, a red striped t-shirt, shorts",
}
FRENTE = ("sitting on a church pew (the pew is NOT drawn, sitting on nothing), facing the viewer, hands resting on the lap, attentive gentle "
          "expression looking slightly up toward a stage. Full body visible.")
COSTAS = ("Same character seen exactly FROM BEHIND (back view), still sitting (the seat is NOT drawn): we see the back of the head, shoulders and back, "
          "head slightly raised looking forward. Keep EXACTLY the same hair, clothes, colors and drawing style as the reference.")


def main():
    for quem, desc in FIG.items():
        if len(sys.argv) > 1 and quem not in sys.argv[1:]: continue
        dest = AQUI / quem; dest.mkdir(exist_ok=True)
        estilo = ESTILO + " The character: " + desc + "."
        base = AQUI / "_codex" / f"{quem}-base" / "sentado-frente.png"
        if not base.exists():
            roda({"estilo": estilo, "formato": "1:1", "cenas": [{"id": "sentado-frente", "prompt": FRENTE}]}, f"{quem}-base")
        if base.exists():
            tira_verde(base, dest / "sentado-frente.png")
            if not (dest / "sentado-costas.png").exists():
                d = roda({"estilo": estilo, "formato": "1:1", "referencias": [str(base)], "cenas": [{"id": "sentado-costas", "prompt": COSTAS}]}, f"{quem}-costas")
                if (d / "sentado-costas.png").exists(): tira_verde(d / "sentado-costas.png", dest / "sentado-costas.png")
        print(quem, "ok" if (dest / "sentado-costas.png").exists() else "FALTA", flush=True)


if __name__ == "__main__":
    main()
