"""Troca a fala de UMA cena sem regravar o vídeo todo (economiza crédito de voz).
Uso: python -I motor3d/emenda_voz.py videos/<slug> <n_cena> "<texto antigo da cena>"
O roteiro.json já deve ter o TEXTO NOVO nessa cena. O script acha as palavras antigas no palavras.json, gera só a fala nova
(mesma voz e configuração), corta o áudio antigo dessa cena, cola o novo no lugar e empurra os tempos das palavras seguintes.
"""
import base64
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parent / "maquina"))
import maquina as m  # noqa: E402

SR = 44100


def le(arq):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", str(arq), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True)
    return np.frombuffer(p.stdout, np.float32).copy()


def main():
    pasta, n, antigo = Path(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
    rot = json.loads((pasta / "roteiro.json").read_text(encoding="utf-8"))
    pal = json.loads((pasta / "voz/palavras.json").read_text(encoding="utf-8"))
    antes = sum(len(c["fala"].split()) for c in rot["cenas"][:n])
    k0, k1 = antes, antes + len(antigo.split())
    assert [w["w"] for w in pal[k0:k1]] == antigo.split(), ([w["w"] for w in pal[k0:k1]], antigo.split())
    novo = rot["cenas"][n]["fala"]
    d = m.pedir_voz(novo, rot.get("voz", "cgSgspJ2msm6clMCkdW9"), rot.get("velocidade_voz", 1.0))
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp) / "c.mp3").write_bytes(base64.b64decode(d["audio_base64"]))
        clip = le(Path(tmp) / "c.mp3")
    novas = m.palavras_do_alinhamento(d["alignment"])
    voz = le(pasta / "voz/fala.mp3")
    ta = max(0.0, pal[k0]["i"] - 0.04)
    tb = pal[k1]["i"] - 0.04 if k1 < len(pal) else len(voz) / SR
    pausa = 0.22
    a, b = int(ta * SR), int(tb * SR)
    resto = voz[b:]
    junto = np.concatenate([voz[:a], clip, np.zeros(int(pausa * SR), np.float32), resto])
    desl = ta + len(clip) / SR + pausa - tb
    nov_pal = pal[:k0] + [{"w": w["w"], "i": round(w["i"] + ta, 3), "f": round(w["f"] + ta, 3)} for w in novas] + \
        [{"w": w["w"], "i": round(w["i"] + desl, 3), "f": round(w["f"] + desl, 3)} for w in pal[k1:]]
    pcm = (np.clip(junto, -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-q:a", "2",
                    str(pasta / "voz/fala.mp3")], input=pcm, check=True)
    (pasta / "voz/palavras.json").write_text(json.dumps(nov_pal, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"emenda ok: cena {n}, {len(novo)} caracteres, {len(nov_pal)} palavras, voz {len(junto) / SR:.1f} s (antes {len(voz) / SR:.1f} s)")


if __name__ == "__main__":
    main()
