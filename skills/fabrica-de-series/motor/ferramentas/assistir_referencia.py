"""Assiste uma referência INTEIRA: baixa, tira 2 quadros por segundo em folhas, acha os cortes e transcreve.

Uso:  python -I ferramentas/assistir_referencia.py <link ou arquivo.mp4> <pasta-de-saida> [--fps 2]
Saída na pasta: video.mp4, folhas/f-NN.jpg (24 quadros = 12 s cada, com o tempo carimbado),
cortes.txt (segundo de cada troca de cena), transcricao.txt ([seg] frase), FONTE.md.
Depois: o Claude LÊ TODAS as folhas (não só algumas) e escreve a análise.
Segue a skill assistir-video-de-referencia (Fábrica de Criativos), com quadros mais densos.
"""
import shutil
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


def rodar(cmd, limite=600):
    return subprocess.run(cmd, capture_output=True, text=True, timeout=limite, encoding="utf-8", errors="replace")


def main():
    fonte, pasta = sys.argv[1], Path(sys.argv[2])
    fps = float(sys.argv[sys.argv.index("--fps") + 1]) if "--fps" in sys.argv else 2.0
    pasta.mkdir(parents=True, exist_ok=True)
    video = pasta / "video.mp4"
    if Path(fonte).exists():
        if Path(fonte).resolve() != video.resolve():
            shutil.copy(fonte, video)
    elif not video.exists():
        r = rodar(["yt-dlp", "-q", "--no-warnings", "-f", "b", "-o", str(pasta / "video.%(ext)s"),
                   "--write-info-json", fonte])
        if not video.exists():
            sys.exit("ERRO no download: " + r.stderr[-400:])
    dur = float(rodar(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                       str(video)]).stdout.strip())
    (pasta / "FONTE.md").write_text(f"fonte: {fonte}\nduração: {dur:.1f} s\nquadros por segundo analisados: {fps}\n",
                                    encoding="utf-8")
    # quadros
    q = pasta / "_quadros"
    shutil.rmtree(q, ignore_errors=True)
    q.mkdir()
    rodar(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-vf", f"fps={fps},scale=240:-1",
           str(q / "q-%05d.jpg")], 900)
    arqs = sorted(q.glob("q-*.jpg"))
    folhas = pasta / "folhas"
    shutil.rmtree(folhas, ignore_errors=True)
    folhas.mkdir()
    por_folha, cols = 24, 8
    for n in range(0, len(arqs), por_folha):
        grupo = arqs[n:n + por_folha]
        w, h = Image.open(grupo[0]).size
        folha = Image.new("RGB", (cols * w, 3 * h))
        for i, a in enumerate(grupo):
            im = Image.open(a).convert("RGB")
            t = (n + i) / fps
            ImageDraw.Draw(im).text((4, h - 16), f"{int(t // 60)}:{t % 60:04.1f}", fill=(255, 255, 0))
            folha.paste(im, ((i % cols) * w, (i // cols) * h))
        folha.save(folhas / f"f-{n // por_folha + 1:02d}.jpg", quality=86)
    shutil.rmtree(q, ignore_errors=True)
    # cortes de cena
    r = rodar(["ffmpeg", "-i", str(video), "-vf", "select='gt(scene,0.25)',showinfo", "-f", "null", "-"], 600)
    cortes = [float(p.split("pts_time:")[1].split()[0]) for p in r.stderr.splitlines() if "pts_time:" in p]
    (pasta / "cortes.txt").write_text(" ".join(f"{c:.1f}" for c in cortes), encoding="utf-8")
    # fala
    wav = pasta / "_voz16k.wav"
    rodar(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", str(wav)])
    linhas = []
    try:
        from faster_whisper import WhisperModel
        w = wave.open(str(wav))
        a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        w.close()
        segs, info = WhisperModel("small", compute_type="int8").transcribe(a)
        linhas = [f"[{s.start:05.1f}] {s.text.strip()}" for s in segs]
    except Exception as e:  # sem áudio ou sem whisper: segue só com a imagem
        linhas = [f"(sem transcrição: {e})"]
    (pasta / "transcricao.txt").write_text("\n".join(linhas), encoding="utf-8")
    wav.unlink(missing_ok=True)
    print(f"OK {dur:.0f} s · {len(arqs)} quadros em {len(list(folhas.glob('*.jpg')))} folhas · "
          f"{len(cortes)} cortes · {len(linhas)} falas -> {pasta}")


if __name__ == "__main__":
    main()
