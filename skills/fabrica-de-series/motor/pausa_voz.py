"""Coloca silêncios dramáticos na voz sem regravar (roteiro: "pausas": [{"depois_de": "espera.", "seg": 1.8}]).
Uso: python -I motor3d/pausa_voz.py videos/<slug>   (roda 1 vez; marca voz/_pausas_ok)
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 44100


def main():
    pasta = Path(sys.argv[1])
    if (pasta / "voz/_pausas_ok").exists():
        print("pausas já aplicadas"); return
    rot = json.loads((pasta / "roteiro.json").read_text(encoding="utf-8"))
    pal = json.loads((pasta / "voz/palavras.json").read_text(encoding="utf-8"))
    voz = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(pasta / "voz/fala.mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                                       capture_output=True).stdout, np.float32)
    def acha(p):  # "vez": 2 = a 2ª vez que a palavra aparece (palavra repetida na fala)
        return [i for i, w in enumerate(pal) if w["w"] == p["depois_de"]][p.get("vez", 1) - 1]
    for p in sorted(rot.get("pausas", []), key=lambda p: -acha(p)):
        k = acha(p)
        t = (pal[k]["f"] + pal[k + 1]["i"]) / 2 if k + 1 < len(pal) else pal[k]["f"] + 0.1
        a = int(t * SR)
        voz = np.concatenate([voz[:a], np.zeros(int(p["seg"] * SR), np.float32), voz[a:]])
        for w in pal[k + 1:]:
            w["i"] = round(w["i"] + p["seg"], 3); w["f"] = round(w["f"] + p["seg"], 3)
        print(f"pausa de {p['seg']} s depois de '{p['depois_de']}' ({t:.2f} s)")
    pcm = (np.clip(voz, -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-q:a", "2",
                    str(pasta / "voz/fala.mp3")], input=pcm, check=True)
    (pasta / "voz/palavras.json").write_text(json.dumps(pal, ensure_ascii=False, indent=1), encoding="utf-8")
    (pasta / "voz/_pausas_ok").write_text("ok")
    print(f"voz agora {len(voz) / SR:.1f} s")


if __name__ == "__main__":
    main()
