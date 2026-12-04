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
           "character reference: clean dark-brown outlines, smooth soft gradient shading, {luz}, rich "
           "but slightly muted colors, clean high-end vector-like finish, charming detail. No people, no text, no letters, no numbers.")
LUZ_NOITE = "warm and cool cinematic night lighting"
PINTURA_VETOR = ("Clean 2D VECTOR background illustration for a modern animated YouTube Shorts story series, explainer-animation style: "
                 "simple flat shapes with thick dark outlines, flat colors with one soft gradient shade, cartoon clouds, {luz}, "
                 "slightly desaturated natural palette, crisp clean vector finish, no texture, no painterly brushwork. No people, no animals, no text, no letters, no numbers.")
OBJ_VETOR = ("Clean 2D VECTOR cartoon object for a modern animated YouTube Shorts story series, explainer-animation style: thick uniform black outlines, "
             "flat colors with one soft gradient shade, very simple shapes, no texture, crisp clean vector finish. The object is centered and fills about 80% of the image. "
             "Solid flat pure green background #00FF00 everywhere, no floor, no cast shadow, no text, no border.")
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
    # ---------------- Série "Cearense em Belém" (03/12/2026)
    "cozinha_avo": {
        "luz": "warm golden late-afternoon light coming through the window after a tropical rain, soft cool shadows",
        "texturas": [
            {"id": "parede-fundo", "formato": "16:9", "prompt": "Flat straight-on FRONTAL view (orthographic, no perspective) of the back wall of a simple, cozy grandma's kitchen in Belém do Pará, Brazil: wall painted pale warm yellow, a band of blue-and-white Portuguese-style tiles at counter height behind a white ceramic sink with a metal faucet in the center, a window above the sink with old wooden shutters open showing a big mango tree and the wet golden afternoon outside, a wooden shelf on the left with brown gourd bowls (cuias) and a clay water filter, a bunch of bananas hanging on the right. The wall fills the ENTIRE image edge to edge: no floor, no ceiling, no furniture in front."},
            {"id": "parede-lado", "formato": "16:9", "prompt": "Flat straight-on FRONTAL view (orthographic, no perspective) of the side wall of the same cozy grandma's kitchen in Belém do Pará: pale warm yellow wall, a band of blue-and-white Portuguese-style tiles, a closed wooden door to the backyard with a colorful beaded curtain, hooks with hanging dented aluminum pots and a string of garlic, a small framed embroidered picture of flowers. The wall fills the ENTIRE image edge to edge: no floor, no ceiling, no furniture in front."},
            {"id": "chao", "formato": "1:1", "prompt": "TOP-DOWN orthographic view of a red polished cement floor of a simple Brazilian kitchen, slightly worn and shiny, a small woven straw doormat, two fallen mango leaves. Flat texture, fills the entire image, no walls."},
        ],
        "objetos": [
            {"id": "geladeira", "prompt": "An old rounded white refrigerator from the 1980s, slightly yellowed, a chrome handle, a few colorful fruit-shaped magnets, seen from the front, door closed. Object only."},
            {"id": "geladeira-aberta", "prompt": "The same kind of old rounded white refrigerator seen from the front with its door wide open to the RIGHT, cold blue-white light inside, glass shelves with eggs, a plate of fish wrapped in plastic film and a pot of beans, and on the inner door shelf TWO identical transparent plastic soda bottles (PET, no labels, no text) filled with bright yellow liquid, side by side. Object only."},
            {"id": "fogao", "prompt": "An old white four-burner gas stove seen from the front at a slight high angle, a big dented aluminum pot with the lid off on the back left burner, oven door with a small dark window, black knobs. Object only."},
            {"id": "mesa", "prompt": "A small square wooden kitchen table covered with a red-and-white checkered oilcloth, two straw-seat wooden chairs, a bowl of white tapioca starch and a plate of dried pink shrimp on it, seen from the front at a slight high angle. Object only."},
            {"id": "relogio", "prompt": "A round white kitchen wall clock with a red frame, seen exactly from the front, with the numbers 1 to 12 but with NO clock hands at all. Object only."},
            {"id": "cuia-cima", "fundo": "magenta", "prompt": "TOP-DOWN view of a round brown gourd bowl (cuia) of tacacá: hot bright yellow broth, translucent sticky white tapioca starch, dried pink shrimps, fresh green jambu leaves with tiny yellow flower buds, wisps of steam. Object only."},
            {"id": "panela-cima", "fundo": "magenta", "prompt": "TOP-DOWN view of a big dented aluminum pot full of bubbling bright yellow broth with a few garlic cloves and green herb leaves floating, bubbles and steam. Object only."},
        ],
    },
    "casa_farinha": {
        "luz": "warm dusty daylight with strong sunbeams through gaps in the roof, hot and dry",
        "texturas": [
            {"id": "parede-fundo", "formato": "16:9", "prompt": "Flat straight-on FRONTAL view (orthographic, no perspective) of the inside wall of a rustic cassava flour house (casa de farinha) in the backlands of Ceará, Brazil: wattle-and-daub clay wall with exposed rough wooden posts, sunbeams entering through gaps, burlap sacks of manioc flour stacked, a round wooden sieve and a straw basket hanging, floating flour dust. The wall fills the ENTIRE image edge to edge: no floor, no ceiling."},
            {"id": "chao", "formato": "1:1", "prompt": "TOP-DOWN orthographic view of a beaten red-brown earth floor with scattered manioc peels, white flour dust and a few dry leaves. Flat texture, fills the entire image."},
        ],
        "objetos": [
            {"id": "forno", "prompt": "A large round shallow metal pan for toasting manioc flour, sitting on a low brick-and-clay base with a fire burning in the opening below, white toasted flour in the pan, a little smoke, front three-quarter view. Object only."},
            {"id": "prensa", "prompt": "A rustic wooden cassava press: a big wooden screw press made of thick logs squeezing woven sacks of grated manioc, yellowish liquid dripping from its bottom into a metal bucket, front view. Object only."},
            {"id": "balde-cima", "prompt": "TOP-DOWN view of a round metal bucket: a thick layer of white tapioca starch settled at the bottom, seen through a yellowish translucent liquid on top. Object only."},
        ],
    },
    "belem": {
        "luz": "golden late-afternoon sunlight breaking through dark clouds right after a tropical rain, wet reflections",
        "texturas": [
            {"id": "ceu-cidade", "formato": "16:9", "prompt": "Wide panoramic painting of the city of Belém do Pará, Brazil, in the late afternoon right after a tropical rain: dramatic sky with breaking dark rain clouds and golden sun rays, huge round green mango trees lining the streets, colorful old colonial houses with terracotta roofs and Portuguese tiles, a few modern apartment towers in the distance, the wide brown river bay shining on the horizon, wet streets reflecting the light. No people, no text."},
        ],
        "objetos": [
            {"id": "casa", "fundo": "magenta", "prompt": "The front of a small single-storey old house in Belém do Pará: walls painted pale pink, white window frames, a band of blue-and-white Portuguese tiles at the bottom, a dark wooden front door, a window with open wooden shutters and warm yellow light inside, a terracotta roof edge, a wet sidewalk strip at the bottom with a small puddle. Front view. Object only."},
            {"id": "mangueira", "fundo": "magenta", "prompt": "A huge old mango tree with a dense round dark-green crown full of leaves and a few hanging green-and-red mangoes, a thick twisted trunk, wet leaves shining. Object only."},
        ],
    },
    # ---------------- Série "264 horas acordado" (03/12/2026)
    "lab_1964": {
        "luz": "night, cold blue moonlight from the window mixed with warm yellow desk-lamp light and colorful glow from a pinball machine",
        "texturas": [
            {"id": "parede-fundo", "formato": "16:9", "prompt": "Flat straight-on FRONTAL view (orthographic, no perspective) of the back wall of a small improvised 1964 sleep-experiment room in a family house at night: pale green-grey painted wall, a big blackboard with chalk drawings of wavy brain-wave lines and a crescent moon doodle (no letters, no numbers), a pegboard with cables and an old reel-to-reel tape recorder on a shelf, a few retro science posters with abstract atom drawings (no text), a calendar grid with many days crossed out in red (no numbers). The wall fills the ENTIRE image edge to edge: no floor, no ceiling."},
            {"id": "parede-lado", "formato": "16:9", "prompt": "Flat straight-on FRONTAL view (orthographic, no perspective) of the side wall of the same 1964 room at night: pale green-grey wall with a window in the center showing a dark blue night sky, palm tree silhouettes and the distant lights of a small 1960s American coastal city, half-open venetian blinds, a dusty radio on a small shelf. The wall fills the ENTIRE image edge to edge: no floor, no ceiling."},
            {"id": "chao", "formato": "1:1", "prompt": "TOP-DOWN orthographic view of a 1960s black-and-white checkered linoleum floor, slightly worn, a few crumpled paper balls and a fallen pencil. Flat texture, fills the entire image."},
        ],
        "objetos": [
            {"id": "fliperama", "fundo": "magenta", "prompt": "A 1960s pinball machine seen from the front three-quarter view, glowing colorful lights on the backglass with abstract stars and rockets (no text, no numbers), chrome legs. Object only."},
            {"id": "relogio", "prompt": "A round 1960s school wall clock with a black frame, seen exactly from the front, the numbers 1 to 12 on a white face, NO clock hands at all. Object only."},
            {"id": "mesa", "fundo": "magenta", "prompt": "A metal 1960s desk seen from the front, with a glowing green-shaded desk lamp, a pile of papers, three empty coffee mugs, an old telephone and a box of electronic equipment with knobs and dials. Object only."},
        ],
    },
    "rua_1964": {
        "luz": "deep blue night at 3 a.m., foggy, a single warm street lamp, mysterious and a little creepy",
        "texturas": [
            {"id": "ceu-cidade", "formato": "16:9", "prompt": "Wide panoramic painting of an empty street in a small 1960s Southern California coastal city at 3 a.m.: tall palm trees, small houses with dark windows, a closed diner with an unlit sign shape (no letters), two rounded 1960s cars parked, wet asphalt, low fog, a starry dark blue sky with a thin moon, the dark ocean far away. No people, no text."},
        ],
        "objetos": [
            {"id": "casa", "fundo": "magenta", "prompt": "The front of a small 1960s California suburban house at night: pastel walls, a flat roof, a big front window with warm yellow light inside and the silhouette of a lamp, a small lawn strip and a mailbox at the bottom. Front view. Object only."},
            {"id": "poste", "prompt": "A tall old-fashioned street lamp post with a glowing warm yellow lamp at the top and a pool of light shape, thin and elegant. Object only."},
            {"id": "palmeira", "fundo": "magenta", "prompt": "A tall thin palm tree with a curved trunk and a crown of leaves, seen at night with dark blue shading. Object only."},
        ],
    },
    # ---------------- Documentário "Caiu do céu e viveu" (03/12/2026)
    "aviao_1971": {
        "luz": "dim stormy light inside an airplane cabin, cold blue flashes of lightning through the windows, warm reading lights",
        "texturas": [
            {"id": "parede-fundo", "formato": "16:9", "prompt": "Flat straight-on FRONTAL view (orthographic, no perspective) of the side wall of a 1971 propeller airliner cabin seen from the aisle: a row of oval windows showing a dark stormy sky with lightning, beige plastic wall panels, overhead luggage bins with small reading lights, a curtain at the end. The wall fills the ENTIRE image edge to edge: no floor, no seats."},
            {"id": "chao", "formato": "1:1", "prompt": "TOP-DOWN orthographic view of a 1970s airplane cabin aisle carpet with an orange and brown geometric pattern. Flat texture, fills the entire image."},
        ],
        "objetos": [
            {"id": "poltronas", "prompt": "A row of three empty blue 1970s airplane seats seen from the front, with seat belts, headrest covers. Object only."},
        ],
    },
    "ceu_tempestade": {
        "luz": "dark stormy night sky with dramatic purple and blue clouds and bright lightning",
        "texturas": [
            {"id": "ceu", "formato": "16:9", "prompt": "Wide dramatic painting of a huge thunderstorm above the Amazon rainforest at dusk: towering dark purple and blue clouds, bright branching lightning bolts, heavy rain curtains, far below a tiny green carpet of jungle and a winding river. No aircraft, no text."},
        ],
        "objetos": [
            {"id": "aviao", "prompt": "A 1970s four-propeller white and blue airliner flying, side view, a bright lightning bolt striking its right wing, a burst of fire and the wing starting to break off, debris. Object only."},
            {"id": "nuvem", "prompt": "A big fluffy dark grey-purple storm cloud with soft lighter edges. Object only."},
        ],
    },
    "selva": {
        "luz": "humid green rainforest light, soft sunbeams through the canopy, mist",
        "texturas": [
            {"id": "parede-fundo", "formato": "16:9", "prompt": "Flat straight-on FRONTAL view of a dense Amazon rainforest wall: giant tree trunks with buttress roots, lianas, huge leaves, ferns, mist and soft sunbeams, a few colorful birds far away. Fills the ENTIRE image edge to edge, no sky at the bottom."},
            {"id": "chao", "formato": "1:1", "prompt": "TOP-DOWN orthographic view of the Amazon rainforest floor: wet brown fallen leaves, roots, small ferns, mud. Flat texture, fills the entire image."},
            {"id": "agua", "formato": "1:1", "prompt": "TOP-DOWN orthographic view of a shallow brown-green jungle stream water surface with small ripples, a few floating leaves, light reflections. Seamless flat texture, fills the entire image."},
        ],
        "objetos": [
            {"id": "arvore", "fundo": "magenta", "prompt": "A tall Amazon rainforest tree with a thick trunk, buttress roots, lianas hanging and a dense green crown. Object only."},
            {"id": "cabana", "fundo": "magenta", "prompt": "A small rustic wooden lumberjack hut on stilts with a palm-leaf roof at a jungle riverbank, a wooden boat tied in front of it, a red gasoline can on the steps. Front view. Object only."},
            {"id": "canoa", "fundo": "magenta", "prompt": "A long wooden river canoe seen from the side with three lumberjacks in straw hats rowing, and a girl lying wrapped in a blanket in the middle. Object only."},
            {"id": "balas", "fundo": "magenta", "prompt": "TOP-DOWN view of a tiny open paper bag of colorful round hard candies on a big green leaf. Object only."},
        ],
    },
    # ---------------- "O Laço" — cerrado ao amanhecer, em CAMADAS (2.5D)
    "cerrado": {
        "estilo": "vetor",
        "luz": "dawn at 5:50 a.m.: deep blue sky at the top fading to warm orange near the horizon, a few last stars",
        "texturas": [
            {"id": "ceu", "formato": "16:9", "prompt": "A wide dawn SKY only: deep navy blue at the top fading to orange and pale yellow at the bottom, a few small white stars at the top, two or three flat cartoon clouds lit orange from below. Nothing else, no ground, no trees."},
            {"id": "chao", "formato": "1:1", "prompt": "TOP-DOWN flat texture of dry reddish cerrado earth with small tufts of golden grass and a few small stones, simple vector shapes. Fills the entire image."},
        ],
        "objetos": [
            {"id": "horizonte", "fundo": "magenta", "prompt": "A long horizontal strip of distant Brazilian cerrado landscape seen from far: low flat-topped hills and small twisted cerrado trees as dark blue-green silhouettes against nothing (transparent background), wide panorama, the strip fills the image width."},
            {"id": "arvore", "fundo": "magenta", "prompt": "One twisted Brazilian cerrado tree (pequizeiro style): thick crooked dark trunk with rough bark drawn simply, sparse round clusters of dark green leaves, vector style."},
            {"id": "mato", "fundo": "magenta", "prompt": "A wide clump of tall dry golden cerrado grass and a couple of low green bushes, seen from the side, wide horizontal shape."},
            {"id": "estaca", "fundo": "magenta", "prompt": "A small wooden stake driven into the ground with a thin brown rope snare tied to it, the rope loop lying on the ground to the side."},
            {"id": "lanterna", "fundo": "magenta", "prompt": "A distant small dark silhouette of a man in a hat walking, holding a flashlight that throws a bright yellow cone of light forward, seen from far away, simple vector silhouette."},
        ],
    },
    # ---------------- "A Guerra dos Emus" (03/12/2026) — Austrália 1932, em CAMADAS (estilo vetor)
    "trigal": {
        "estilo": "vetor",
        "luz": "bright late-afternoon Australian sun, clear pale blue sky, warm golden light, long soft shadows",
        "texturas": [
            {"id": "ceu", "formato": "16:9", "prompt": "A wide clear SKY only: pale blue at the top fading to warm cream near the bottom, two or three flat cartoon clouds. Nothing else, no ground, no trees."},
            {"id": "chao", "formato": "1:1", "prompt": "TOP-DOWN flat texture of a golden wheat field seen from above: rows of golden wheat with a few trampled patches of reddish earth. Fills the entire image."},
        ],
        "objetos": [
            {"id": "horizonte", "fundo": "magenta", "prompt": "A long horizontal strip of distant flat Western Australian farmland seen from far: low red-brown hills and a few grey-green eucalyptus tree silhouettes, wide panorama, the strip fills the image width."},
            {"id": "trigo", "prompt": "A wide clump of tall golden ripe wheat stalks seen from the side, wide horizontal shape."},
            {"id": "cerca", "prompt": "A section of an old wooden farm fence with three wire strands, seen from the side, one post leaning, wide horizontal shape."},
            {"id": "casa", "prompt": "A small old 1930s Australian farmhouse: corrugated iron roof, cream weatherboard walls, a round water tank on a wooden stand and a tall farm windmill beside it."},
            {"id": "bando", "prompt": "A big flock of about forty brown emus seen from far away as a wide horizontal strip, all running to the left, small simple shapes, little dust clouds behind them."},
            {"id": "eucalipto", "fundo": "magenta", "prompt": "One tall Australian eucalyptus tree with a pale smooth white-grey trunk and sparse grey-green leaf clusters."},
        ],
    },
    "acude": {
        "estilo": "vetor",
        "luz": "early dawn: soft lilac and pink sky with warm orange near the horizon, cool blue shadows",
        "texturas": [
            {"id": "ceu", "formato": "16:9", "prompt": "A wide dawn SKY only: soft lilac at the top fading to pink and warm orange near the bottom, a few flat cartoon clouds lit orange from below. Nothing else."},
            {"id": "chao", "formato": "1:1", "prompt": "TOP-DOWN flat texture of dry reddish-brown earth with patches of dry yellow grass and small stones. Fills the entire image."},
            {"id": "agua", "formato": "1:1", "prompt": "TOP-DOWN flat texture of calm muddy blue water with simple curved ripple lines and soft pink reflections of the sky. Fills the entire image."},
        ],
        "objetos": [
            {"id": "horizonte", "fundo": "magenta", "prompt": "A long horizontal strip of distant Australian bush at dawn: low hills and eucalyptus trees as soft purple-blue silhouettes, wide panorama, the strip fills the image width."},
            {"id": "eucalipto", "fundo": "magenta", "prompt": "One tall Australian eucalyptus tree with a pale smooth white-grey trunk and sparse grey-green leaf clusters, lit by pink dawn light."},
            {"id": "bando-agua", "prompt": "A large group of about thirty brown emus standing in a line at the edge of a muddy water hole, many with their long necks bent down drinking, seen from the side at a distance, wide horizontal strip."},
            {"id": "margem", "fundo": "magenta", "prompt": "A wide clump of reeds and dry grass at the edge of a pond, seen from the side, wide horizontal shape."},
        ],
    },
    "estrada": {
        "estilo": "vetor",
        "luz": "harsh midday outback sun, very bright, short shadows, hot hazy air",
        "texturas": [
            {"id": "ceu", "formato": "16:9", "prompt": "A wide hot hazy SKY only: light blue at the top fading to pale yellow-white near the bottom, one thin flat cloud. Nothing else."},
            {"id": "chao", "formato": "1:1", "prompt": "TOP-DOWN flat texture of a red dirt outback road with deep wheel ruts, potholes and loose pebbles. Fills the entire image."},
        ],
        "objetos": [
            {"id": "horizonte", "fundo": "magenta", "prompt": "A long horizontal strip of distant flat red Australian outback: a straight horizon with low dry scrub bushes and a few dead trees as silhouettes, a little heat haze, the strip fills the image width."},
            {"id": "arvore", "prompt": "One dead grey twisted tree with no leaves, bare crooked branches."},
            {"id": "cerca", "prompt": "A long section of an old wire fence with crooked wooden posts, seen from the side, wide horizontal shape."},
            {"id": "moita", "fundo": "magenta", "prompt": "A low round clump of dry spiky grey-green spinifex grass, wide horizontal shape."},
        ],
    },
    "parlamento": {
        "estilo": "vetor",
        "luz": "warm interior light from tall windows, golden afternoon glow",
        "texturas": [
            {"id": "parede", "formato": "16:9", "prompt": "Flat straight-on FRONTAL view (orthographic, no perspective) of the back wall of an old 1930s parliament chamber: dark polished wood paneling, three tall arched windows with golden light, a simple coat of arms shape with no text. The wall fills the ENTIRE image edge to edge: no floor, no ceiling, no furniture."},
            {"id": "chao", "formato": "1:1", "prompt": "TOP-DOWN flat texture of a dark green carpet with a subtle simple pattern. Fills the entire image."},
        ],
        "objetos": [
            {"id": "bancada", "fundo": "magenta", "prompt": "A row of old green leather parliament benches seen from the front with five invented cartoon politicians in 1930s suits sitting on them LAUGHING out loud, pointing and holding their bellies, round heads, black dot eyes, same simple vector style."},
            {"id": "mesa", "prompt": "An old dark wooden parliament table seen from the front with a few papers and an inkwell on top, no text."},
        ],
    },
}



def main():
    nomes = [a for a in sys.argv[1:] if not a.startswith("--") and not a.isdigit()]
    P = int(sys.argv[sys.argv.index("--paralelo") + 1]) if "--paralelo" in sys.argv else 5
    ref_estilo = str(AQUI / "_codex" / "mae-base" / "base.png")   # traço da Domingo P2/P3
    if all(SETS[n].get("estilo") == "vetor" for n in nomes if n in SETS) and (AQUI / "_codex" / "voce_laco-base" / "base.png").exists():
        ref_estilo = str(AQUI / "_codex" / "voce_laco-base" / "base.png")   # traço vetorial (O Laço)
    est_obj = ESTILO.replace("Full body visible from head to feet, centered, the character fills about 80% of the image height.",
                             "The object is centered and fills about 80% of the image.")
    tag = "-".join(nomes)
    for fmt in ("16:9", "1:1"):
        lista = []
        for nome in nomes:
            cfg = SETS[nome]; dest = AQUI.parent / "cenarios" / nome; dest.mkdir(parents=True, exist_ok=True)
            pint = (PINTURA_VETOR if cfg.get("estilo") == "vetor" else PINTURA).format(luz=cfg.get("luz", LUZ_NOITE))
            lista += [{"id": f"{nome}__{c['id']}", "prompt": pint + " " + c["prompt"]} for c in cfg["texturas"]
                      if c["formato"] == fmt and not (dest / f"{c['id']}.png").exists()]
        if lista:
            d = roda({"estilo": "", "formato": fmt, "referencias": [ref_estilo], "cenas": lista}, f"{tag}-tex-{fmt.replace(':', 'x')}", P)
            for c in lista:
                nome, cid = c["id"].split("__")
                if (d / f"{c['id']}.png").exists():
                    shutil.copy(d / f"{c['id']}.png", AQUI.parent / "cenarios" / nome / f"{cid}.png"); print("ok", nome, cid, flush=True)
                else:
                    print("FALHOU", nome, cid, flush=True)
    obj, fundos = [], {}
    for nome in nomes:
        dest = AQUI.parent / "cenarios" / nome
        for c in SETS[nome]["objetos"]:
            if (dest / f"{c['id']}.png").exists():
                continue
            f = c.get("fundo", "verde")
            e0 = OBJ_VETOR if SETS[nome].get("estilo") == "vetor" else est_obj
            e = e0 if f == "verde" else e0.replace("Solid flat pure green background #00FF00", "Solid flat pure MAGENTA background #FF00FF")
            obj.append({"id": f"{nome}__{c['id']}", "prompt": e + " " + c["prompt"]}); fundos[f"{nome}__{c['id']}"] = f
    if obj:
        d = roda({"estilo": "", "formato": "1:1", "referencias": [ref_estilo], "cenas": obj}, f"{tag}-obj", P)
        for c in obj:
            nome, cid = c["id"].split("__")
            if (d / f"{c['id']}.png").exists():
                tira_verde(d / f"{c['id']}.png", AQUI.parent / "cenarios" / nome / f"{cid}.png", fundos[c["id"]]); print("ok", nome, cid, flush=True)
            else:
                print("FALHOU", nome, cid, flush=True)
    if "quarto_filho" in nomes:
        especiais_quarto()
    print("FIM CENARIOS", flush=True)


def especiais_quarto():
    dest = AQUI.parent / "cenarios" / "quarto_filho"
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
        d = roda({"estilo": "", "formato": "1:1" if not abraco.exists() and foto.exists() else "1:1", "cenas": lista}, "quarto_filho-especiais")
        if (d / "foto-lucas-cantando.png").exists():
            shutil.copy(d / "foto-lucas-cantando.png", foto); print("ok foto", flush=True)
        if (d / "abraco.png").exists():
            tira_verde(d / "abraco.png", abraco); print("ok abraco", flush=True)


if __name__ == "__main__":
    main()
