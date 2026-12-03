"""Aperta o ritmo da voz SEM regravar: encurta os respiros longos entre frases (a ElevenLabs deixa ~0,5 s) e, se pedir,
acelera um pouco mantendo o tom. Os tempos das palavras são corrigidos junto. Rodar ANTES do pausa_voz.py.
Uso: python -I motor3d/aperta_voz.py videos/<slug> [--max 0.28] [--tempo 1.0]
Guarda o original em voz/fala-original.mp3 + voz/palavras-original.json (roda 1 vez; marca voz/_apertada).
"""
import json
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 44100


def le(arq):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(arq), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                                        capture_output=True).stdout, np.float32).copy()


def main():
    pasta = Path(sys.argv[1]); v = pasta / "voz"
    arg = lambda n, d: float(sys.argv[sys.argv.index(n) + 1]) if n in sys.argv else d
    maximo, tempo = arg("--max", 0.28), arg("--tempo", 1.0)
    if (v / "_apertada").exists():
        print("voz já apertada"); return
    if (v / "_pausas_ok").exists():
        sys.exit("rode o aperta_voz ANTES do pausa_voz")
    shutil.copy(v / "fala.mp3", v / "fala-original.mp3"); shutil.copy(v / "palavras.json", v / "palavras-original.json")
    pal = json.loads((v / "palavras.json").read_text(encoding="utf-8"))
    voz = le(v / "fala.mp3")
    # 1) respiros longos → maximo (corta o MEIO do silêncio, de trás pra frente)
    tirado = 0.0
    for k in range(len(pal) - 2, -1, -1):
        gap = pal[k + 1]["i"] - pal[k]["f"]
        if gap <= maximo:
            continue
        corta = gap - maximo; meio = (pal[k]["f"] + pal[k + 1]["i"]) / 2
        a, b = int((meio - corta / 2) * SR), int((meio + corta / 2) * SR)
        f = int(0.01 * SR)  # emenda suave
        voz = np.concatenate([voz[:a], voz[a:a + f] * np.linspace(1, 0, f) + voz[b:b + f] * np.linspace(0, 1, f), voz[b + f:]])
        for w in pal[k + 1:]:
            w["i"] -= corta; w["f"] -= corta
        tirado += corta
    fim_voz = pal[-1]["f"] + 0.4
    voz = voz[: int(fim_voz * SR)]
    # 2) acelera um pouco (atempo mantém o tom)
    pcm = (np.clip(voz, -1, 1) * 32767).astype(np.int16).tobytes()
    filtro = ["-af", f"atempo={tempo}"] if abs(tempo - 1) > 1e-3 else []
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", *filtro, "-c:a", "libmp3lame", "-q:a", "2",
                    str(v / "fala.mp3")], input=pcm, check=True)
    for w in pal:
        w["i"] = round(w["i"] / tempo, 3); w["f"] = round(w["f"] / tempo, 3)
    (v / "palavras.json").write_text(json.dumps(pal, ensure_ascii=False, indent=1), encoding="utf-8")
    (v / "_apertada").write_text(f"max {maximo} tempo {tempo}")
    print(f"tirei {tirado:.1f} s de respiro; voz agora {fim_voz / tempo:.1f} s")


if __name__ == "__main__":
    main()
