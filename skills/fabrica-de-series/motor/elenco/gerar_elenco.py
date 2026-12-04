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


# Estilo VETOR (03/12/2026): desenho vetorial de animação em camadas, estilo "explainer" dos Shorts de série (ref. Your Trainer Arc)
ESTILO_VETOR = ("Clean 2D VECTOR cartoon character for a modern animated YouTube Shorts story series, explainer-animation style: "
                "a very large almost perfectly ROUND head, small simple body with straight simple limbs, puppet-like cut-out pose, "
                "tiny solid black dot eyes each with one small white highlight, short thick straight eyebrows, a tiny simple mouth, small oval pink blush on the cheeks, "
                "simple mitten-like hands with four thick fingers, THICK UNIFORM BLACK OUTLINES on every shape, flat colors with only ONE soft gradient shade on the shadow side, "
                "very few details, no texture, no painterly brushwork, no anime, no chibi sparkles, slightly desaturated natural palette, crisp clean vector finish. "
                "Full body visible from head to feet, centered, the character fills about 80% of the image height. "
                "Solid flat pure green background #00FF00 everywhere, no floor, no cast shadow, no text, no border.")

CABECA = "a HUGE perfectly ROUND head (a near-perfect circle about 38% of his total height, much wider than his shoulders) on a small short body"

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
    # ---------------- Série "Cearense em Belém" (03/12/2026) — Parte 1 "O caldo amarelo"
    # "fundo": "magenta" nas poses com coisa verde (jambu, folhas); "rostos" = variações da MESMA imagem (boca a/o/e, pisca, careta)
    "cearense": {
        "desc": ("a 24-year-old Brazilian young man from Ceará, warm light-brown skin, short wavy black hair, thick dark eyebrows, "
                 "a friendly face with a light stubble, wearing a plain coral-red t-shirt, beige bermuda shorts and blue flip-flops"),
        "base": "standing relaxed facing the viewer, both hands in his pockets, a slightly awkward shy smile, two small sweat drops on his temple from the heat",
        "poses": {
            "costas": "Same character seen exactly FROM BEHIND (back view): we see the back of his head, his back and his heels. Arms relaxed down.",
            "confuso": "Same character facing the viewer, scratching the back of his head with one hand, one eyebrow raised and the other down, mouth twisted to the side, confused, mouth closed.",
            "garrafa-boca": "Same character facing the viewer, holding with both hands an open transparent plastic soda bottle (PET, no label, no text) full of bright yellow liquid, the bottle lifted right in front of his open mouth about to drink, eyes wide open FROZEN in alarm, a blue sweat drop.",
            "cheira": "Same character facing the viewer, holding the open transparent PET bottle of bright yellow liquid just under his nose with both hands, sniffing it carefully, eyes half closed, curious, mouth closed.",
            "lembra": "Same character facing the viewer, holding the closed transparent PET bottle of bright yellow liquid against his chest, eyes wide open staring into the distance, a sudden memory, eyebrows up, mouth slightly open.",
            "pia": "Same character seen FROM BEHIND at three-quarter (back view, his face turned a little to the left so we see his cheek), standing and holding the open PET bottle of bright yellow liquid upside down with one hand, about to pour it out downwards.",
            "careta": "Same character facing the viewer, holding the PET bottle of bright yellow liquid upright again, a guilty grimace showing clenched teeth, eyebrows up, shoulders up, a blue sweat drop (caught doing something wrong).",
            "tenso": "Same character facing the viewer, leaning slightly forward, holding his breath with puffed cheeks, eyes wide, a blue sweat drop, both fists tight near his chest, very tense.",
            "alivio": "Same character facing the viewer, eyes closed, exhaling with relief, one hand on his chest, a small relieved smile.",
            "sorri": "Same character facing the viewer, laughing warmly with a big open smile, eyes happy, one hand behind his head, proud and a little shy.",
            "cuia": {"fundo": "magenta", "prompt": "Same character facing the viewer, holding with both hands at chest height a round brown gourd bowl (cuia) with steaming bright yellow broth and a few green leaves, looking down at it, eyebrows up, a blue sweat drop, nervous, mouth closed."},
        },
        "rostos": {"base": ["pisca"], "confuso": ["pisca"], "cheira": {"franze": "SAME image, same pose, same framing, pixel-aligned. Only change the FACE: nose wrinkled hard, eyes squeezed almost shut, mouth pulled down in disgust (a sour smell). Everything else identical."},
                   "lembra": ["pisca"], "sorri": ["pisca"], "cuia": ["pisca"], "careta": ["pisca"]},
    },
    "avo": {
        "desc": ("a 70-year-old Brazilian grandmother from Belém do Pará, short and plump, warm golden-brown skin, short curly silver-grey hair, "
                 "small round glasses, small gold earrings, a bright yellow dress with a big orange and red flower print, a white apron, brown sandals, "
                 "a very warm and lively face"),
        "base": "standing facing the viewer, hands on her hips, a warm confident smile, mouth closed",
        "poses": {
            "costas": "Same character seen exactly FROM BEHIND (back view): the back of her silver curly hair, the apron bow on her back, her heels. Arms down.",
            "sacola": "Same character facing the viewer, a woven straw market bag hanging on her left arm, adjusting its handle with the right hand, ready to go out, cheerful, mouth closed.",
            "sai": "Same character walking away to the RIGHT, seen from behind at three-quarter, the straw market bag on her arm, turning her head back over her shoulder toward the viewer, index finger raised, talking with her mouth open.",
            "ordem": "Same character facing the viewer, the straw market bag on her arm, index finger raised high giving an order, eyebrows up, a firm smile with the mouth closed.",
            "volta": {"fundo": "magenta", "prompt": "Same character facing the viewer, the straw market bag on one arm and a bunch of fresh green jambu herbs (small round leaves with tiny yellow flower buds) in the other hand, just arrived from the market, smiling, mouth closed."},
            "cheira": {"fundo": "magenta", "prompt": "Same character facing the viewer, holding the bunch of green jambu herbs, eyes closed, nose up sniffing the air with pleasure, mouth closed."},
            "surpresa": "Same character facing the viewer, eyes wide open and shining behind her glasses, eyebrows high, both open hands raised near her cheeks, delighted surprise, mouth closed in a small smile.",
            "entrega": {"fundo": "magenta", "prompt": "Same character facing the viewer, stretching both arms forward offering a round brown gourd bowl (cuia) with steaming bright yellow broth and green leaves, a kind proud smile, mouth closed."},
            "desconfia": "Same character facing the viewer, arms crossed, one eyebrow raised high, lips pressed, head slightly tilted, waiting for an answer (she could be offended).",
        },
        "rostos": {"ordem": ["a", "o", "e", "pisca"], "surpresa": ["a", "o", "e", "pisca"], "desconfia": ["pisca"], "sacola": ["pisca"]},
    },
    "avo_ce": {
        "desc": ("a 65-year-old Brazilian grandfather from the backlands of Ceará, thin and wiry, deeply sun-tanned brown skin, short white stubble beard, "
                 "kind wrinkled eyes, a worn straw hat, a faded light-blue short-sleeve button shirt open over a white undershirt, rolled-up brown trousers, "
                 "leather sandals"),
        "base": "standing facing the viewer, wiping sweat from his forehead with his forearm, tired but kind smile",
        "poses": {
            "rodo": "Same character in SIDE VIEW facing LEFT, stirring with a long wooden paddle held with both hands, the paddle going down to the left (the oven is NOT drawn), concentrated, mouth closed.",
            "grita": "Same character seen from a LOW ANGLE as if by a small child looking up at him, leaning down toward the viewer, pointing his index finger at the viewer, eyebrows down, serious warning face, mouth closed firmly.",
        },
        "rostos": {"grita": ["a", "o", "e", "pisca"]},
    },
    "bode": {
        "desc": ("a cute cartoon goat from the Brazilian backlands, white fur with big brown patches, small curved horns, a little beard, "
                 "big expressive eyes with white highlights"),
        "base": "standing in SIDE VIEW facing LEFT, all four legs visible, head turned to look at the viewer, curious",
        "poses": {
            "cheira": "Same goat in SIDE VIEW facing LEFT, head lowered all the way down sniffing curiously at something on the ground (the ground is NOT drawn), tail up.",
        },
        "rostos": {},
    },
    # ---------------- Série "264 horas acordado" (03/12/2026) — traços ICÔNICOS (silhueta que se reconhece de longe)
    "voce17": {
        "desc": ("an invented 17-year-old teenage boy in 1964 with an ICONIC look: hair standing straight up in wild spikes as if electrified, "
                 "huge round bloodshot eyes with enormous dark PURPLE bags under them, pale skin with freckles, a bright yellow-and-black horizontally "
                 "striped sweater, rolled-up blue jeans, red sneakers, one sock fallen down; thin and gangly"),
        "base": "standing facing the viewer, shoulders slumped, a tired wobbly smile, mouth closed, swaying slightly",
        "poses": {
            "costas": "Same character seen exactly FROM BEHIND (back view): the spiky hair, the striped sweater on his back, his heels. Arms down.",
            "tenso": "Same character facing the viewer, fists clenched near his chest, eyes forced wide open, teeth gritted, a blue sweat drop, fighting to stay awake, mouth closed.",
            "cochila": "Same character facing the viewer, head drooping to one side, eyelids HALF closed and heavy, arms hanging limp, about to fall asleep standing, mouth slightly open.",
            "susto": "Same character facing the viewer jolting awake in shock: eyes popping wide open, hair even more spiked, arms flung out, small shock lines around his head, mouth open in a gasp.",
            "vazio": "Same character facing the viewer with a totally blank empty stare: eyes wide open but unfocused and glassy, tiny pupils, mouth hanging slightly open, arms limp.",
            "conta": "Same character facing the viewer, holding up one hand counting on his fingers, concentrating hard, eyebrows tense, mouth closed.",
            "olha-tras": "Same character seen from behind at three-quarter, turning his head back over his shoulder toward the viewer with terrified wide eyes, mouth open.",
            "jogador": "Same character in an imaginary American football pose: holding a brown football high in one hand, the other fist raised, chest out, a crazy proud triumphant grin, eyes shining (a delusion of being a famous player).",
        },
        "rostos": {"base": ["pisca"], "tenso": ["pisca"], "conta": ["a", "o", "e", "pisca"],
                   "cochila": {"fecha": "SAME image, same pose, same framing, pixel-aligned. Only change the eyes: now FULLY CLOSED, asleep. Everything else identical."}},
    },
    "cientista": {
        "desc": ("an invented 1960s sleep scientist with an ICONIC look: very tall and thin, a huge oversized white lab coat, giant perfectly round "
                 "glasses that shine with white reflections, a tall swoosh of grey hair, a bow tie, a big silver stopwatch hanging from his neck, "
                 "holding a wooden clipboard"),
        "base": "standing facing the viewer, holding the clipboard against his chest, serious calm face, mouth closed",
        "poses": {
            "fala": "Same character facing the viewer, pointing a pencil at the viewer, eyebrows up, giving an instruction, mouth closed.",
            "anota": "Same character facing the viewer, looking down writing on the clipboard with a pencil, concentrated, worried eyebrows, mouth closed.",
            "costas": "Same character seen exactly FROM BEHIND (back view): the tall grey hair, the back of the big white lab coat. Arms down.",
        },
        "rostos": {"fala": ["a", "o", "e", "pisca"], "anota": ["pisca"]},
    },
    "homem_placa": {
        "desc": ("an ICONIC creepy-cute street sign creature: a bright yellow diamond-shaped pedestrian-crossing street sign (with a black walking "
                 "person pictogram, NO letters, NO text) on a tall thin grey metal pole"),
        "base": "just the street sign standing still on its pole, a normal object, no face, no arms",
        "poses": {
            "anda-1": "The SAME street sign but ALIVE: the black pictogram turned into a face with two big glowing white eyes and a thin smile, two long thin grey metal arms, the pole split into two long thin legs, walking to the LEFT, left leg forward, creepy and funny.",
            "anda-2": "The SAME living street sign creature (glowing white eyes, thin smile, long thin metal arms and legs) walking to the LEFT, legs passing each other (contact pose).",
        },
        "rostos": {"base": {"vivo": "SAME image, same framing, pixel-aligned. Now the sign is ALIVE: two big glowing white eyes and a thin creepy smile appear on the yellow sign, and two long thin grey metal arms come out of the sides waving. Everything else identical."}},
    },
    # ---------------- Documentário "Caiu do céu e viveu" (03/12/2026) — caso real de 1971, desenho NÃO é retrato da pessoa real
    "juliane": {
        "desc": ("a 17-year-old teenage girl in 1971 with an ICONIC look: shoulder-length light-brown hair held back by a bright white headband, "
                 "big round glasses, a short sleeveless sky-blue party minidress with a small white collar, one white sandal on her left foot "
                 "and the right foot bare, slim, determined brave face"),
        "base": "standing facing the viewer, calm gentle face, arms relaxed, mouth closed",
        "poses": {
            "aviao": "Same character sitting in a 1970s airplane window seat with a seat belt (the blue airplane seat IS drawn), smiling, holding a small wrapped Christmas present on her lap, looking to the side at the window.",
            "medo": "Same character sitting in the same blue airplane seat with the seat belt, gripping the armrests, eyes wide in terror, hair flying, a blue sweat drop, mouth open.",
            "caindo": "Same character still strapped into a ROW OF THREE blue airplane seats (all three seats drawn), falling through the sky, seen from slightly below, the seats tilted and spinning, her hair and dress blown upward by the wind, eyes closed, unconscious, a few torn cloth straps fluttering. Dramatic.",
            "acorda": "Same character sitting on the ground, dazed, glasses GONE, a hand holding her broken left shoulder, a small cut on her forehead, the dress dirty and torn, squinting, confused, mouth slightly open.",
            "chama": "Same character WITHOUT glasses, dirty torn dress, standing, both hands cupped around her mouth, calling out loudly, worried eyebrows, mouth closed.",
            "anda-1": "Same character WITHOUT glasses, dirty torn dress, walking to the LEFT in SIDE VIEW, holding her hurt left arm against her body, left leg forward, mid-stride, exhausted but determined.",
            "anda-2": "Same character WITHOUT glasses, dirty torn dress, walking to the LEFT in SIDE VIEW, holding her hurt left arm, legs passing each other (contact pose), exhausted but determined.",
            "balas": "Same character WITHOUT glasses, dirty torn dress, sitting on a rock, looking sadly at a tiny paper bag of colorful candies in her hands.",
            "braco": "Same character WITHOUT glasses, dirty torn dress, standing, looking at a swollen wound on her right upper arm with pain and disgust, wincing.",
            "ceu": "Same character WITHOUT glasses, dirty torn dress, standing, looking UP at the sky, one arm raised high waving desperately, mouth open shouting.",
            "cansada": "Same character WITHOUT glasses, dirty torn dress, sitting on the ground leaning against a wooden post, exhausted, eyes half closed, breathing, but a tiny hopeful smile.",
        },
        "rostos": {"base": ["pisca"], "chama": ["a", "o", "e"], "acorda": ["pisca"], "cansada": ["pisca"], "braco": ["pisca"]},
    },
    "juliane_adulta": {
        "desc": ("the same girl grown up: a woman in her 40s, the same shoulder-length light-brown hair with a white headband, big round glasses, "
                 "a khaki field biologist shirt with many pockets, cargo trousers, boots, binoculars around her neck, a warm wise smile"),
        "base": "standing facing the viewer holding a small notebook, calm and proud, mouth closed",
        "poses": {},
        "rostos": {"base": ["pisca"]},
    },
    "mae_jul": {
        "desc": ("a German-Peruvian ornithologist mother in her 40s in 1971: short wavy dark-blond hair, kind eyes, a mustard yellow blouse, "
                 "a small bird-shaped brooch"),
        "base": "sitting in a blue 1970s airplane aisle seat with a seat belt (the seat IS drawn), smiling, turned slightly toward her right, mouth closed",
        "poses": {"medo": "Same character sitting in the same blue airplane seat, holding the armrest tight, scared, looking up, mouth open."},
        "rostos": {},
    },
    "pai_jul": {
        "desc": ("a German biologist father in his 40s in 1971: tall, a short beard, a safari hat, a khaki shirt with rolled sleeves, kind serious eyes"),
        "base": "kneeling, pointing with one finger at something on the ground beside him (a stream, NOT drawn), looking at the viewer, teaching, mouth closed",
        "poses": {},
        "rostos": {"base": ["a", "o", "e", "pisca"]},
    },
    "madeireiros": {
        "desc": ("three Peruvian lumberjacks in 1971 standing together: straw hats, simple shirts with rolled sleeves, rubber boots, one holding an axe on his shoulder, "
                 "surprised and kind faces"),
        "base": "the three men standing side by side facing the viewer, surprised, one pointing forward, all in one group",
        "poses": {},
        "rostos": {},
    },
    # ---------------- "O Laço" (teste de 20 s no estilo VETOR) — personagens nossos
    "voce_laco": {
        "estilo": "vetor",
        "desc": ("an invented 15-year-old Brazilian teenage boy with a HUGE perfectly ROUND head (a near-perfect circle about 38% of his total height, much wider than his shoulders) on a small short body: warm brown skin, short dark curly hair drawn as one simple rounded block with a few bumps, "
                 "a mustard-yellow hoodie with two white drawstrings, dark olive cargo pants, worn white sneakers with grey soles, a small dark green backpack strap on one shoulder"),
        "base": "standing facing the viewer, determined serious face, eyebrows slightly down, mouth closed, arms down",
        "poses": {
            "costas": "Same character seen exactly FROM BEHIND (back view): the back of the round head with curly hair, the hoodie back, the heels. Arms down.",
            "agacha": "Same character crouching down low facing the viewer at three-quarter, one hand reaching forward toward the ground, focused worried face, a blue sweat drop.",
            "medo": "Same character facing the viewer, frozen in alarm: eyes became big WHITE circles with tiny black pupils, eyebrows raised, mouth a small open circle, a blue sweat drop, hands up near the chest.",
            "tira-casaco": "Same character now wearing only a plain WHITE t-shirt (the mustard-yellow hoodie is off), facing the viewer, holding the mustard-yellow hoodie open in both hands in front of him, about to throw it over something, focused face.",
            "camiseta": "Same character wearing only a plain WHITE t-shirt (no hoodie), olive cargo pants, white sneakers, standing facing the viewer, determined face, mouth closed.",
            "corta": "Same character wearing only a plain WHITE t-shirt, crouching low at three-quarter view, cutting a thin brown rope on the ground with a small old folding pocket knife with a wooden handle, very focused, tongue slightly out, a blue sweat drop.",
            "luz": "Same character wearing only a plain WHITE t-shirt, facing the viewer, squinting hard, one forearm raised in front of his eyes blocking a very bright light coming from the viewer, scared, a blue sweat drop.",
        },
        "rostos": {"base": ["pisca"], "medo": ["pisca"], "camiseta": ["pisca"]},
    },
    "cacador": {
        "estilo": "vetor",
        "desc": ("an invented tall hunter at dawn: a wide-brim dark hat, his face hidden in dark shadow (only two small glints for eyes), a stubbly jaw, "
                 "an olive canvas jacket, a rope coil on one shoulder, dark trousers, muddy boots, two lean brown hunting dogs on leashes at his feet"),
        "base": "standing facing the viewer, holding a flashlight pointed straight at the viewer with a bright white glare at the lens, the two dogs barking at his sides, menacing",
        "poses": {},
        "rostos": {},
    },
    "lobinho": {
        "estilo": "vetor",
        "desc": ("an invented cute maned wolf PUP (lobo-guará filhote) from the Brazilian cerrado: reddish-orange fur, long black legs like socks, "
                 "very big pointed ears with white insides, a black stripe of mane on the back of the neck, a white tip on the bushy tail, a black muzzle tip, "
                 "the same round simple vector style with black dot eyes"),
        "base": "lying on the ground in three-quarter view facing the viewer, scared, a thin rope snare tightened around one back leg (the rope goes off to the side), ears down, eyes big and watery with a tear, mouth closed",
        "poses": {
            "rosna": "Same pup lying in the same place with the rope snare on the back leg, now GROWLING at the viewer: ears flat back, nose wrinkled, mouth open showing small sharp white teeth, angry eyebrows.",
            "coberto": "Same pup lying in the same place with the rope snare on the back leg, but its whole HEAD is now covered by a draped mustard-yellow hoodie (only the tip of the black snout peeks out), its body is relaxed and calm, tail still.",
            "anda-1": "Same pup, FREE (no rope), RUNNING fast to the LEFT in side view, long black legs stretched, ears back, tail flying, happy relieved face.",
            "anda-2": "Same pup, FREE (no rope), RUNNING to the LEFT in side view, legs gathered under the body (mid-gallop), ears back, tail flying.",
        },
        "rostos": {"base": ["pisca"]},
    },
    # ---------------- "A Guerra dos Emus" (documentário, 03/12/2026) — estilo vetor
    "emu": {
        "estilo": "vetor",
        "desc": ("an invented cartoon EMU (Australian flightless bird) as the cheeky star of the story: a tall round fluffy body of shaggy brown feathers, "
                 "a long thin blue-grey neck, a small round head with big black dot eyes each with one white highlight, a short dark beak, "
                 "long strong grey legs with big three-toed feet, a mischievous personality, the same simple round vector style"),
        "base": "standing in three-quarter view facing the viewer, head tilted curiously to one side, beak closed",
        "poses": {
            "deboche": "Same emu facing the viewer with a smug MOCKING face: eyelids half closed, one eyebrow raised, the beak turned up in a cheeky smirk, chest puffed out.",
            "come": "Same emu in side view facing LEFT, bending its long neck down to peck golden wheat stalks on the ground, a few wheat grains flying.",
            "bebe": "Same emu in side view facing LEFT, bending its long neck down to drink, the beak touching a small blue water puddle with ripples.",
            "susto": "Same emu facing the viewer, startled: eyes became big WHITE circles with tiny black pupils, all feathers puffed up, neck stretched up straight.",
            "anda-1": "Same emu RUNNING fast to the LEFT in exact side view, long legs stretched wide in a big stride, neck forward, feathers flying, a confident face.",
            "anda-2": "Same emu RUNNING to the LEFT in exact side view, legs gathered under the body mid-stride, neck forward, feathers flying.",
        },
        "rostos": {"base": ["pisca"], "deboche": ["pisca"]},
    },
    "emu2": {
        "estilo": "vetor",
        "desc": ("a second invented cartoon EMU, a bit smaller and skinnier than usual, with DARKER brown-black shaggy feathers and a lighter blue-grey neck, "
                 "big black dot eyes with a white highlight, short dark beak, long grey legs, the same simple round vector style"),
        "base": "standing in three-quarter view facing the viewer, neutral calm face, beak closed",
        "poses": {
            "come": "Same emu in side view facing LEFT, bending its neck down to peck golden wheat stalks on the ground.",
            "bebe": "Same emu in side view facing LEFT, bending its neck down to drink, the beak touching a small blue water puddle with ripples.",
            "anda-1": "Same emu RUNNING fast to the LEFT in exact side view, long legs stretched wide in a big stride, neck forward, feathers flying.",
            "anda-2": "Same emu RUNNING to the LEFT in exact side view, legs gathered under the body mid-stride, neck forward.",
        },
        "rostos": {},
    },
    "meredith": {
        "estilo": "vetor",
        "desc": ("an invented light cartoon version of a 1930s Australian army artillery MAJOR, " + CABECA + ": "
                 "light skin, a thick bushy brown mustache, a khaki peaked officer cap with a small brass badge, a khaki 1930s army uniform jacket with brass buttons, "
                 "a brown leather belt with a strap across the chest, khaki trousers, tall brown leather boots, chest proudly puffed out"),
        "base": "standing facing the viewer, chest out, hands behind his back, a confident proud smile, mouth closed",
        "poses": {
            "continencia": "Same character facing the viewer SALUTING with the right hand at the cap brim, proud serious face, mouth closed.",
            "aponta": "Same character at three-quarter view, one arm stretched pointing forward to the left, SHOUTING an order with the mouth wide open, eyebrows down, intense.",
            "raiva": "Same character facing the viewer, FURIOUS: face red, little puffs of steam coming out of his ears, angry eyebrows, mustache bristling, fists clenched.",
            "serio": "Same character facing the viewer, grave and serious, a little tired, eyebrows lowered, mouth closed, a small blue sweat drop.",
        },
        "rostos": {"base": ["pisca"], "serio": ["a", "o", "e", "pisca"], "raiva": ["pisca"]},
    },
    "soldado": {
        "estilo": "vetor",
        "desc": ("an invented young 1930s Australian army gunner, " + CABECA + ": light skin with freckles, a round flat steel 'brodie' helmet, "
                 "a khaki uniform with rolled sleeves, khaki puttees and boots, and an OLD 1930s Lewis machine gun (a long gun with a fat round flat drum magazine on top "
                 "and a thick cylindrical cooling jacket around the barrel, on a small two-leg bipod)"),
        "base": "standing facing the viewer holding the old Lewis machine gun across his chest with both arms, a proud but nervous smile",
        "poses": {
            "atira-chao": "Same character lying on his belly on the ground behind the old Lewis machine gun on its bipod, seen in three-quarter side view, the gun pointing to the LEFT, firing: a small yellow flash at the muzzle and little puffs of dust, determined face. No target visible.",
            "trava": "Same character kneeling behind the old Lewis machine gun on its bipod, the gun is JAMMED with a puff of grey smoke from the drum, he panics: eyes became big WHITE circles with tiny pupils, a blue sweat drop, both hands up.",
            "costas-chao": "Same character seen exactly FROM BEHIND, lying on his belly behind the old Lewis machine gun on its bipod, aiming forward AWAY from the viewer: we see the back of the round helmet, his back and the soles of his boots.",
        },
        "rostos": {"base": ["pisca"]},
    },
    "fazendeiro": {
        "estilo": "vetor",
        "desc": ("an invented 1930s Australian wheat farmer who is a First World War veteran, " + CABECA + ": sunburnt skin, a short reddish beard, "
                 "a wide-brim brown slouch hat, a faded blue work shirt with rolled sleeves, brown overalls with suspenders, one bronze war medal pinned on the chest, dusty boots"),
        "base": "standing facing the viewer, worried tired face, arms down, mouth closed",
        "poses": {
            "pede": "Same character facing the viewer, SHOUTING a demand: one fist raised high in the air, mouth wide open, angry eyebrows.",
            "choque": "Same character facing the viewer, SHOCKED: eyes became big WHITE circles with tiny pupils, both hands on his cheeks, mouth an open oval, a blue sweat drop.",
        },
        "rostos": {"base": ["pisca"]},
    },
    "ministro": {
        "estilo": "vetor",
        "desc": ("an invented 1930s Australian government minister, " + CABECA + ": light skin, bald on top with grey hair on the sides, small round glasses, "
                 "a thin grey mustache, a dark three-piece suit with a pocket watch chain, a red tie"),
        "base": "standing facing the viewer, confident, both hands holding his jacket lapels, a proud smile",
        "poses": {
            "carimba": "Same character sitting behind a wooden desk facing the viewer, slamming a big wooden rubber stamp down on a paper document on the desk, proud smile. The paper has no text.",
            "envergonhado": "Same character facing the viewer, EMBARRASSED: face very red, a big blue sweat drop, eyes looking to the side, a shy forced smile, one hand rubbing the back of his head.",
        },
        "rostos": {},
    },
    "caminhao": {
        "estilo": "vetor",
        "desc": ("an invented old 1930s army flatbed truck painted dusty KHAKI-BROWN (no green), seen in exact SIDE VIEW facing LEFT: round headlights, a boxy cab, "
                 "big spoked wheels, and in the open flatbed a young soldier in a round flat steel helmet and khaki uniform holding an old machine gun with a round drum magazine"),
        "base": "the truck standing still, the soldier standing in the flatbed",
        "poses": {
            "anda-1": "Same truck driving fast to the LEFT and BOUNCING on a bumpy road: the front wheels lifted off the ground, the soldier in the back bounced up in the air in panic with eyes wide, clouds of dust behind the wheels.",
            "anda-2": "Same truck driving to the LEFT, all wheels down, the body squashed down on its springs, the soldier crouching and holding on, clouds of dust behind the wheels.",
        },
        "rostos": {},
    },
}

# variações da MESMA imagem só mudando o rosto (a textura troca no mesmo lugar, sem pulo) — "expressão no rosto"
ROSTOS = {
    "a": "SAME image, same pose, same framing, pixel-aligned. Only change the MOUTH: wide open in an 'AH' talking shape, showing the tongue and the top teeth. Everything else identical.",
    "o": "SAME image, same pose, same framing, pixel-aligned. Only change the MOUTH: a round open 'OH' shape. Everything else identical.",
    "e": "SAME image, same pose, same framing, pixel-aligned. Only change the MOUTH: open sideways in an 'EH' shape showing the teeth. Everything else identical.",
    "pisca": "SAME image, same pose, same framing, pixel-aligned. Only CLOSE BOTH EYES (a blink, curved closed lids). Everything else identical.",
}

# mãos em 1ª pessoa (olhos do personagem), no mesmo traço — geradas junto com o elenco pelo gerar_lote.py
MAOS = {
    "voce_laco": {
        "estilo": "vetor",
        "pele": "warm brown skin, a mustard-yellow hoodie sleeve",
        "itens": {
            "mao-estende": "First-person point of view: the viewer's own RIGHT hand and forearm in a mustard-yellow hoodie sleeve coming from the bottom right corner, reaching forward and slightly down with open fingers, as if about to touch something on the ground ahead. Simple mitten-like hand with four thick fingers.",
            "mao-canivete": "First-person point of view: the viewer's own RIGHT hand with bare brown forearm (short white t-shirt sleeve) coming from the bottom right, holding up a small OLD folding pocket knife with a worn wooden handle and the blade just opened, shown close to the viewer, a little shine on the blade.",
            "mao-corta": "First-person point of view: the viewer's own two hands with bare brown forearms coming from the bottom, cutting a thin brown rope with a small wooden-handled pocket knife; the rope is tied around a reddish-orange furry leg with a black sock (a maned wolf pup leg) at the center, two strands of the rope already cut.",
        },
        "rostos": {},
    },
    "cearense": {
        "pele": "warm light-brown skin, a short coral-red t-shirt sleeve",
        "itens": {
            "mao-garrafa": "First-person point of view: the viewer's own RIGHT hand and bare forearm coming from the bottom right corner, holding an open transparent plastic soda bottle (PET, no label, no text) full of bright yellow liquid, the open top of the bottle pointing up toward the top center of the image, as if about to drink from it. The bottle fills about 60% of the image height.",
            "mao-fosforo": "First-person point of view: the viewer's own two hands at the bottom of the image: the left hand holds a small red matchbox, the right hand holds a wooden match just struck on its side, a small bright orange flame burning at the match tip, in the center of the image.",
        },
        "rostos": {"mao-fosforo": {"apagado": "SAME image, same hands, same framing, pixel-aligned. Only change the match: the flame just went OUT, the tip is blackened and a thin curl of grey smoke rises from it. Everything else identical."}},
    },
}


def pose_prompt(v):
    """Pose pode ser texto ou {"prompt":..., "fundo": "magenta"} → (prompt, fundo)."""
    return (v["prompt"], v.get("fundo", "verde")) if isinstance(v, dict) else (v, "verde")


def com_fundo(prompt, fundo):
    """Pede o fundo magenta (em vez do verde do ESTILO) quando o desenho tem coisa verde."""
    if fundo == "magenta":
        return prompt + " IMPORTANT: the background is solid flat pure MAGENTA #FF00FF everywhere (not green)."
    return prompt


def roda(pedido, nome, paralelo=5):
    d = AQUI / "_codex" / nome
    d.mkdir(parents=True, exist_ok=True)
    (d / "pedido.json").write_text(json.dumps(pedido, ensure_ascii=False, indent=1), encoding="utf-8")
    subprocess.run([sys.executable, "-I", str(GERAR), str(d / "pedido.json"), "--saida", str(d), "--paralelo", str(paralelo)],
                   env={**__import__("os").environ, "PYTHONUTF8": "1"}, timeout=3600)
    return d


def tira_verde(arq, saida, cor="verde"):
    """Recorta o fundo chapado. cor="magenta" para desenhos com coisa verde (folhas, jambu, árvore)."""
    im = np.array(Image.open(arq).convert("RGBA")).astype(np.int16)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    if cor == "magenta":
        excesso = np.minimum(r, b) - g
        a = np.clip((150 - excesso) * (255 / 90), 0, 255)
        tira = np.where(excesso > 0, excesso * 0.85, 0)
        im[..., 0] = r - tira
        im[..., 2] = b - tira
    else:
        excesso = g - np.maximum(r, b)
        a = np.clip((150 - excesso) * (255 / 90), 0, 255)
        # tira o verde que vaza na borda (despill)
        im[..., 1] = np.where(excesso > 0, np.maximum(r, b) + excesso * 0.15, g)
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
                  "cenas": [{"id": k, "prompt": com_fundo(pose_prompt(v)[0], pose_prompt(v)[1]) + " Keep EXACTLY the same character design, colors, outfit, proportions and drawing style as the attached reference."}
                            for k, v in faltam.items()]}, f"{quem}-poses")
        for k in faltam:
            if (d / f"{k}.png").exists():
                tira_verde(d / f"{k}.png", dest / f"{k}.png", pose_prompt(faltam[k])[1])
                print("ok", k, flush=True)
            else:
                print("FALHOU", k, flush=True)


if __name__ == "__main__":
    main()
