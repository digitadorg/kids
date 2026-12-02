"""Mede um vídeo QUADRO A QUADRO (todos os quadros, no fps nativo): câmera, animação, cortes, luz, sombra e som.

Uso:  python -I ferramentas/medir_quadros.py <video.mp4> <pasta-de-saida>
Saída: quadros.csv (1 linha por quadro), planos.csv (1 linha por plano/corte), resumo.json,
       planos.jpg (1º, meio e último quadro de CADA plano, com o tipo de câmera escrito) e grafico.png.
Para comparar referência x nosso vídeo: rode nos dois e compare os resumo.json.

O que cada medida quer dizer:
- cam_x/cam_y: quanto a câmera andou de lado/de cima pra baixo neste quadro (em % da largura)
- cam_zoom: quanto a câmera aproximou (+) ou afastou (-) neste quadro (em %)
- anima: movimento DENTRO da cena que não é da câmera (personagem mexendo, sombra andando, luz piscando)
- luz/contraste/escuro/claro/saturacao/quente: como a imagem está iluminada
- som_db / batida: volume do áudio e se começou um som novo (efeito, batida) neste quadro
"""
import csv
import json
import math
import subprocess
import sys
import wave
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

LW, LH = 144, 256  # tamanho de análise (9:16)


def ler_quadros(video, w, h):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(video), "-vf", f"scale={w}:{h}",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    n = w * h * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        yield np.frombuffer(b, np.uint8).reshape(h, w, 3)
    p.wait()


def camera(flow):
    """Ajusta câmera (anda x, anda y, zoom, giro) ao fluxo e devolve também o resto (animação)."""
    h, w = flow.shape[:2]
    ys, xs = np.mgrid[0:h:4, 0:w:4]
    u = flow[ys, xs, 0].ravel()
    v = flow[ys, xs, 1].ravel()
    x = (xs.ravel() - w / 2) / w
    y = (ys.ravel() - h / 2) / w
    # u = tx + s*x - r*y ; v = ty + s*y + r*x
    A = np.zeros((2 * len(u), 4))
    A[0::2, 0] = 1
    A[0::2, 2] = x
    A[0::2, 3] = -y
    A[1::2, 1] = 1
    A[1::2, 2] = y
    A[1::2, 3] = x
    bb = np.empty(2 * len(u))
    bb[0::2] = u
    bb[1::2] = v
    sol, *_ = np.linalg.lstsq(A, bb, rcond=None)
    res = bb - A @ sol
    resto = np.sqrt(res[0::2] ** 2 + res[1::2] ** 2)
    anima = float(np.percentile(resto, 90))  # o que mexe de verdade na cena (10% mais fortes)
    tx, ty, s, r = sol
    return tx / w * 100, ty / w * 100, s / w * 100, anima / w * 100


def audio(video, fps, n):
    wav = Path(str(video) + ".22k.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-ac", "1", "-ar", "22050", str(wav)])
    try:
        w = wave.open(str(wav))
        a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        w.close()
    except Exception:
        return [-90.0] * n, [0] * n
    finally:
        wav.unlink(missing_ok=True)
    hop = int(22050 / fps)
    db, fluxo, ant = [], [], None
    for i in range(n):
        seg = a[i * hop:(i + 1) * hop]
        if len(seg) < 32:
            db.append(-90.0)
            fluxo.append(0.0)
            continue
        db.append(float(20 * math.log10(np.sqrt(np.mean(seg ** 2)) + 1e-6)))
        esp = np.abs(np.fft.rfft(seg * np.hanning(len(seg))))
        esp = np.log1p(esp[:300])
        if ant is not None and len(ant) == len(esp):
            fluxo.append(float(np.maximum(esp - ant, 0).sum()))
        else:
            fluxo.append(0.0)
        ant = esp
    f = np.array(fluxo)
    lim = np.median(f) + 3 * np.std(f)
    batida = [0] * n
    ultimo = -99
    for i in range(1, n - 1):
        if f[i] > lim and f[i] >= f[i - 1] and f[i] >= f[i + 1] and i - ultimo > fps * 0.15:
            batida[i] = 1
            ultimo = i
    return db, batida


def tipo_plano(p):
    x, y, z, tremor = p["anda_x"], p["anda_y"], p["zoom"], p["tremor"]
    partes = []
    if z > 4:
        partes.append(f"zoom-in {z:.0f}%")
    elif z < -4:
        partes.append(f"zoom-out {-z:.0f}%")
    if abs(x) > 4:
        partes.append(("pan→" if x < 0 else "pan←") + f" {abs(x):.0f}%")
    if abs(y) > 4:
        partes.append(("sobe" if y > 0 else "desce") + f" {abs(y):.0f}%")
    if tremor > .25:
        partes.append("tremor")
    return " + ".join(partes) or "parado"


def main():
    video, pasta = Path(sys.argv[1]), Path(sys.argv[2])
    pasta.mkdir(parents=True, exist_ok=True)
    fps = eval(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries",
                               "stream=r_frame_rate", "-of", "csv=p=0", str(video)],
                              capture_output=True, text=True).stdout.strip().split("\n")[0].strip().strip(",").split(",")[0])
    linhas, miniaturas = [], []
    ant_g, ant_h = None, None
    for i, q in enumerate(ler_quadros(video, LW, LH)):
        g = cv2.cvtColor(q, cv2.COLOR_RGB2GRAY)
        hsv = cv2.cvtColor(q, cv2.COLOR_RGB2HSV)
        hist = cv2.calcHist([hsv], [0, 1], None, [16, 8], [0, 180, 0, 256])
        cv2.normalize(hist, hist)
        corte = 0
        cx = cy = cz = an = dif = 0.0
        if ant_g is not None:
            dif = float(np.mean(cv2.absdiff(g, ant_g)))
            sim = cv2.compareHist(hist, ant_h, cv2.HISTCMP_CORREL)
            if dif > 28 or (sim < .55 and dif > 12):
                corte = 1
            else:
                flow = cv2.calcOpticalFlowFarneback(ant_g, g, None, .5, 3, 15, 3, 5, 1.2, 0)
                cx, cy, cz, an = camera(flow)
        ant_g, ant_h = g, hist
        r, gg, b = [q[..., k].astype(np.float32) for k in range(3)]
        linhas.append({
            "q": i, "t": round(i / fps, 3), "corte": corte, "dif": round(dif, 2),
            "cam_x": round(cx, 3), "cam_y": round(cy, 3), "cam_zoom": round(cz, 3), "anima": round(an, 3),
            "luz": round(float(g.mean()), 1), "contraste": round(float(g.std()), 1),
            "escuro": round(float((g < 40).mean() * 100), 1), "claro": round(float((g > 215).mean() * 100), 1),
            "saturacao": round(float(hsv[..., 1].mean()), 1), "quente": round(float((r - b).mean()), 1)})
        miniaturas.append(Image.fromarray(q).resize((96, 171)))
    n = len(linhas)
    db, batida = audio(video, fps, n)
    for L, d, bt in zip(linhas, db, batida):
        L["som_db"] = round(d, 1)
        L["batida"] = bt
    with open(pasta / "quadros.csv", "w", newline="", encoding="utf-8") as f:
        wr = csv.DictWriter(f, fieldnames=list(linhas[0].keys()))
        wr.writeheader()
        wr.writerows(linhas)

    # planos
    inicios = [0] + [L["q"] for L in linhas if L["corte"]] + [n]
    planos = []
    for a, b in zip(inicios, inicios[1:]):
        if b - a < 1:
            continue
        seg = linhas[a:b]
        cxs = np.array([L["cam_x"] for L in seg[1:]] or [0])
        cys = np.array([L["cam_y"] for L in seg[1:]] or [0])
        p = {"de": seg[0]["t"], "dur": round((b - a) / fps, 2),
             "anda_x": round(float(cxs.sum()), 1), "anda_y": round(float(cys.sum()), 1),
             "zoom": round(float((np.prod([1 + L["cam_zoom"] / 100 for L in seg[1:]] or [1]) - 1) * 100), 1),
             "tremor": round(float(np.std(np.diff(cxs)) + np.std(np.diff(cys))) if len(cxs) > 2 else 0, 2),
             "anima": round(float(np.mean([L["anima"] for L in seg])), 2),
             "luz": round(float(np.mean([L["luz"] for L in seg])), 0),
             "contraste": round(float(np.mean([L["contraste"] for L in seg])), 0),
             "escuro": round(float(np.mean([L["escuro"] for L in seg])), 0),
             "som_db": round(float(np.mean([L["som_db"] for L in seg])), 0),
             "batidas": int(sum(L["batida"] for L in seg)), "_q": (a, (a + b) // 2, b - 1)}
        p["camera"] = tipo_plano(p)
        planos.append(p)
    with open(pasta / "planos.csv", "w", newline="", encoding="utf-8") as f:
        campos = [k for k in planos[0] if not k.startswith("_")]
        wr = csv.DictWriter(f, fieldnames=campos, extrasaction="ignore")
        wr.writeheader()
        wr.writerows(planos)

    # folha de planos: 1º, meio e último quadro de cada plano
    cols = 6  # 6 planos por linha, 3 miniaturas cada
    linhas_f = math.ceil(len(planos) / cols)
    tw, th = 96, 171
    folha = Image.new("RGB", (cols * (3 * tw + 8), linhas_f * (th + 30)), (20, 20, 20))
    d = ImageDraw.Draw(folha)
    for k, p in enumerate(planos):
        ox, oy = (k % cols) * (3 * tw + 8), (k // cols) * (th + 30)
        for j, qi in enumerate(p["_q"]):
            folha.paste(miniaturas[qi], (ox + j * tw, oy))
        d.text((ox + 2, oy + th + 2), f"{k + 1} {p['de']:.1f}s {p['dur']:.1f}s", fill=(255, 255, 0))
        d.text((ox + 2, oy + th + 15), p["camera"][:44], fill=(120, 255, 160))
    folha.save(pasta / "planos.jpg", quality=84)

    # resumo
    durs = np.array([p["dur"] for p in planos])
    mov = [p for p in planos if p["camera"] != "parado"]
    an = np.array([L["anima"] for L in linhas])
    rs = {
        "video": str(video), "fps": fps, "quadros": n, "duracao_s": round(n / fps, 1),
        "planos": len(planos), "plano_medio_s": round(float(durs.mean()), 2),
        "plano_mediana_s": round(float(np.median(durs)), 2),
        "planos_por_10s": round(len(planos) / (n / fps) * 10, 1),
        "planos_com_camera_mexendo_%": round(len(mov) / len(planos) * 100),
        "planos_zoom_in_%": round(sum("zoom-in" in p["camera"] for p in planos) / len(planos) * 100),
        "planos_zoom_out_%": round(sum("zoom-out" in p["camera"] for p in planos) / len(planos) * 100),
        "planos_pan_%": round(sum("pan" in p["camera"] for p in planos) / len(planos) * 100),
        "planos_sobe_desce_%": round(sum(("sobe" in p["camera"] or "desce" in p["camera"]) for p in planos) / len(planos) * 100),
        "planos_tremor_%": round(sum("tremor" in p["camera"] for p in planos) / len(planos) * 100),
        "animacao_media": round(float(an.mean()), 3),
        "quadros_com_animacao_%": round(float((an > .35).mean() * 100)),
        "luz_media": round(float(np.mean([L["luz"] for L in linhas])), 0),
        "contraste_medio": round(float(np.mean([L["contraste"] for L in linhas])), 0),
        "escuro_medio_%": round(float(np.mean([L["escuro"] for L in linhas])), 0),
        "saturacao_media": round(float(np.mean([L["saturacao"] for L in linhas])), 0),
        "batidas_por_10s": round(sum(batida) / (n / fps) * 10, 1),
        "som_medio_db": round(float(np.mean(db)), 1),
        "trechos_quase_silencio_%": round(float((np.array(db) < np.median(db) - 15).mean() * 100)),
    }
    (pasta / "resumo.json").write_text(json.dumps(rs, ensure_ascii=False, indent=1), encoding="utf-8")

    # gráfico do tempo: animação (verde), câmera (azul), luz (amarelo), som (branco), cortes (vermelho)
    G = Image.new("RGB", (min(4000, n * 2), 300), (15, 15, 15))
    gd = ImageDraw.Draw(G)
    esc = G.width / n
    for L in linhas:
        x = L["q"] * esc
        if L["corte"]:
            gd.line([(x, 0), (x, 300)], fill=(160, 30, 30))
        gd.point((x, 70 - min(70, L["anima"] * 40)), fill=(80, 255, 120))
        cam = abs(L["cam_x"]) + abs(L["cam_y"]) + abs(L["cam_zoom"])
        gd.point((x, 145 - min(70, cam * 60)), fill=(80, 160, 255))
        gd.point((x, 220 - L["luz"] / 255 * 70), fill=(255, 220, 60))
        gd.point((x, 298 - max(0, L["som_db"] + 70)), fill=(230, 230, 230))
        if L["batida"]:
            gd.line([(x, 285), (x, 300)], fill=(255, 120, 0))
    G.save(pasta / "grafico.png")
    print(json.dumps(rs, ensure_ascii=False))


if __name__ == "__main__":
    main()
