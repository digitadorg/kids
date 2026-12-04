"""Som do motor 3D v2 (cena2): ambiente contínuo por lugar + efeito em cada corte + efeitos por ação + trilha.
Uso: python -I motor3d/som2.py videos/<slug>  ->  videos/<slug>/_som.wav
Meta (medida nos Shorts de série): som que nunca some (~1% de silêncio) e ~9 sons a cada 10 s; voz ~8 dB acima do fundo.
"""
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
from scipy.signal import lfilter

SR = 44100
LIB = Path.home() / "Fabrica-de-Criativos/acervo/sons/03-sons-livres"
E = LIB / "efeitos"
FOLEY = Path.home() / "Fabrica-de-Criativos/acervo/sons/01-efeitos-hardcopy"  # Adobe: uso dentro dos vídeos, não redistribuir
ACERVO_SONS = Path(__file__).resolve().parent.parent / "acervo" / "sons"     # sons de objeto gerados 1x e reaproveitados
_cache = {}


def fx(nome):
    """Som de objeto real: 'f:foley/arquivo.wav' (biblioteca Adobe) ou 'a:nome' (acervo/sons/nome.mp3)."""
    if nome not in _cache:
        arq = FOLEY / nome[2:] if nome.startswith("f:") else ACERVO_SONS / f"{nome[2:]}.mp3"
        _cache[nome] = carrega(arq) if arq.exists() else np.zeros(10, np.float32)
    return _cache[nome]
rng = np.random.default_rng(11)


def carrega(arq):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", str(arq), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True)
    return np.frombuffer(p.stdout, np.float32).copy()


db = lambda x: 10 ** (x / 20)


def pb(x, f):  # passa-baixa
    a = np.exp(-2 * np.pi * f / SR)
    return lfilter([1 - a], [1, -a], x).astype(np.float32)


def pa(x, f):
    return (x - pb(x, f)).astype(np.float32)


def env(n, at=0.005, sol=0.1):
    e = np.ones(n, np.float32); a, s = int(at * SR), int(sol * SR)
    if a: e[:a] = np.linspace(0, 1, a)
    if s and s < n: e[-s:] *= np.linspace(1, 0, s)
    return e


def ruido(n): return rng.standard_normal(n).astype(np.float32)


# ---------- ambientes
def amb_casa(d):
    n = int(d * SR); t = np.arange(n) / SR
    cidade = pb(ruido(n), 300) * 0.5 + pb(ruido(n), 1200) * 0.08
    geladeira = (np.sin(2 * np.pi * 60 * t) * 0.05 + np.sin(2 * np.pi * 120 * t) * 0.02).astype(np.float32)
    s = cidade + geladeira
    for i in rng.integers(0, max(1, n - 9000), int(d * 0.8)):  # passarinhos de fim de tarde
        k = np.arange(int(rng.uniform(0.05, 0.12) * SR)); f = rng.uniform(2600, 4200)
        s[i:i + len(k)] += np.sin(2 * np.pi * (f + 500 * np.sin(2 * np.pi * 16 * k / SR)) * k / SR) * env(len(k), 0.01, 0.03) * 0.08
    return s


def amb_corredor(d):
    n = int(d * SR); t = np.arange(n) / SR
    s = pb(ruido(n), 250) * 0.25
    grilo = np.sin(2 * np.pi * 4300 * t) * ((np.sin(2 * np.pi * 28 * t) > 0.3) * (np.sin(2 * np.pi * 0.7 * t) > -0.2)).astype(np.float32) * 0.012
    tique = np.zeros(n, np.float32)
    for k0 in range(0, n - 400, SR):
        k = np.arange(400); tique[k0:k0 + 400] += np.sin(2 * np.pi * 2200 * k / SR) * np.exp(-k / 60) * 0.06
    return (s + grilo + tique).astype(np.float32)


def amb_farinha(d):
    """Casa de farinha no sertão: fogo de lenha estalando + vento seco + cigarras ao longe."""
    n = int(d * SR); t = np.arange(n) / SR
    fogo = fx("a:foley-fogo-lenha"); fogo = np.tile(fogo, n // max(1, len(fogo)) + 2)[:n] * 0.5 if len(fogo) > 100 else np.zeros(n, np.float32)
    vento = pb(ruido(n), 400) * 0.18
    cigarra = (np.sin(2 * np.pi * 5200 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 38 * t)) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.25 * t))).astype(np.float32) * 0.01
    return (fogo + vento + cigarra).astype(np.float32)


def amb_belem(d):
    """Belém logo depois da chuva: gotas caindo das mangueiras, cidade ao longe, passarinhos."""
    n = int(d * SR)
    s = pb(ruido(n), 350) * 0.35
    gotas = fx("f:liquidos/liquidos-065-liquid-water-drips-ambience-01.wav")
    if len(gotas) > 100: s += np.tile(gotas, n // len(gotas) + 2)[:n] * 0.9
    for i in rng.integers(0, max(1, n - 9000), int(d * 1.2)):
        k = np.arange(int(rng.uniform(0.06, 0.14) * SR)); f = rng.uniform(2400, 3800)
        s[i:i + len(k)] += np.sin(2 * np.pi * (f + 600 * np.sin(2 * np.pi * 12 * k / SR)) * k / SR) * env(len(k), 0.01, 0.03) * 0.07
    return s.astype(np.float32)


def amb_cerrado(d):
    """Cerrado de madrugada: grilos, vento no capim seco, passarinho começando a cantar."""
    n = int(d * SR); t = np.arange(n) / SR
    grilo = np.sin(2 * np.pi * 4600 * t) * ((np.sin(2 * np.pi * 30 * t) > 0.2) * (np.sin(2 * np.pi * 0.9 * t) > -0.3)).astype(np.float32) * 0.02
    vento = pb(ruido(n), 600) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.2 * t)) * 0.22
    s = (grilo + vento).astype(np.float32)
    for i in rng.integers(0, max(1, n - 9000), int(d * 0.5)):
        k = np.arange(int(rng.uniform(0.08, 0.16) * SR)); f = rng.uniform(2600, 3800)
        s[i:i + len(k)] += np.sin(2 * np.pi * (f + 500 * np.sin(2 * np.pi * 14 * k / SR)) * k / SR) * env(len(k), 0.01, 0.03) * 0.06
    return s


def amb_cabine(d):
    """Cabine de avião a hélice: ronco grave constante + chiado de ar."""
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 92 * t) * 0.12 + np.sin(2 * np.pi * 184 * t) * 0.04 + pb(ruido(n), 500) * 0.35).astype(np.float32)


def amb_vento(d):
    """Vento forte lá no alto (tempestade/queda)."""
    n = int(d * SR); t = np.arange(n) / SR
    return (pb(ruido(n), 700) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.3 * t)) * 0.8).astype(np.float32)


def musica_abafada(d):
    n = int(d * SR); t = np.arange(n) / SR; s = np.zeros(n, np.float32)
    bpm = 96; beat = 60 / bpm
    for i, tb in enumerate(np.arange(0, d, beat)):
        a = int(tb * SR); k = np.arange(min(int(0.25 * SR), n - a))
        s[a:a + len(k)] += np.sin(2 * np.pi * (55 + 60 * np.exp(-k / 400)) * k / SR) * np.exp(-k / 3000) * 0.6
        if i % 2: s[a:a + len(k)] += pb(ruido(len(k)), 2500) * np.exp(-k / 900) * 0.15
    baixo = np.sin(2 * np.pi * np.where((t // (beat * 4)) % 2 == 0, 49, 44) * t) * 0.15
    return pb(s + baixo.astype(np.float32), 500)


def amb_igreja(d):
    n = int(d * SR); t = np.arange(n) / SR
    pad = sum(np.sin(2 * np.pi * f * t * (1 + 0.002 * np.sin(2 * np.pi * 5 * t))) for f in (261.6, 329.6, 392.0, 523.2)) * 0.05
    return (pb(pad.astype(np.float32), 1800) + pb(ruido(n), 200) * 0.1).astype(np.float32)


def vibra(d):
    n = int(d * SR); tt = np.arange(n) / SR
    pulsos = ((tt % 0.9) < 0.45).astype(np.float32)
    z = np.sign(np.sin(2 * np.pi * 165 * tt)) * 0.5 + np.sin(2 * np.pi * 330 * tt) * 0.3
    return (pb(z.astype(np.float32), 1500) * pulsos * 0.6).astype(np.float32)


def drone(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 55 * t) * 0.2 + np.sin(2 * np.pi * 82.4 * t) * 0.12 + pb(ruido(n), 150) * 0.2).astype(np.float32)


# ---------- efeitos sintetizados
def pingo():
    k = np.arange(int(0.12 * SR)); f = 1400 * (1 + k / 3000)
    return (np.sin(2 * np.pi * f * k / SR) * np.exp(-k / 700) * 0.5).astype(np.float32)


def chaves():
    s = np.zeros(int(1.2 * SR), np.float32)
    for tt in (0.0, 0.07, 0.15, 0.22, 0.33):
        a = int(tt * SR); k = np.arange(3000); s[a:a + 3000] += np.sin(2 * np.pi * rng.uniform(3000, 5200) * k / SR) * np.exp(-k / 500) * 0.25
    a = int(0.75 * SR); k = np.arange(5000); s[a:a + 5000] += (pb(ruido(5000), 1500) * np.exp(-k / 600) * 0.9 + np.sin(2 * np.pi * 180 * k / SR) * np.exp(-k / 800) * 0.5)
    return s


def rangido(d=1.0):
    n = int(d * SR); t = np.arange(n) / SR
    f = 300 + 250 * np.sin(np.pi * t / d)
    s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * t))
    return (pb(s.astype(np.float32), 1800) * np.sin(np.pi * t / d) * 0.18).astype(np.float32)


AH = Path.home() / "Fabrica-de-Criativos/acervo/sons/05-avatarhype/17-avatarhype-sfx"
EPI = Path.home() / "Fabrica-de-Criativos/acervo/sons/04-sfx-epidemic"


def fa(arq):
    """Som de arquivo com cache (qualquer caminho)."""
    k = "p:" + str(arq)
    if k not in _cache: _cache[k] = carrega(arq) if Path(arq).exists() else np.zeros(10, np.float32)
    return _cache[k]


def rajada(d=1.2, cad=9.5):
    """Metralhadora antiga (Lewis, ~570 tiros/min): estalo + baque grave em cada tiro."""
    n = int(d * SR); s_ = np.zeros(n, np.float32); k = np.arange(int(0.12 * SR))
    for j in range(int(d * cad)):
        i0 = int(j / cad * SR + rng.uniform(-0.004, 0.004) * SR)
        if i0 < 0 or i0 + len(k) > n: continue
        nz = ruido(len(k)) * np.exp(-k / (0.018 * SR)).astype(np.float32)
        tiro = pa(nz, 1200) * 0.8 + pb(nz, 400) * 1.5 + (np.sin(2 * np.pi * 70 * k / SR) * np.exp(-k / (0.03 * SR))).astype(np.float32) * 0.9
        s_[i0:i0 + len(k)] += tiro * rng.uniform(0.8, 1.0)
    return (np.tanh(s_ * 1.2) * 0.8).astype(np.float32)


def trava_arma():
    """Metralhadora travando: clique-clique… clique-clique (seco, metálico)."""
    out = np.zeros(int(1.3 * SR), np.float32)
    for t0, f in ((0.0, 2400), (0.08, 1700), (0.6, 2300), (0.68, 1600)):
        k = np.arange(int(0.05 * SR)); c_ = (np.sin(2 * np.pi * f * k / SR) + 0.5 * ruido(len(k))) * np.exp(-k / (0.006 * SR))
        i = int(t0 * SR); out[i:i + len(k)] += c_.astype(np.float32) * 0.7
    return out


def tropel(d=2.0, dens=22):
    """Bando correndo: muitos baques de pé no chão + ronco grave."""
    n = int(d * SR); s_ = np.zeros(n, np.float32); k = np.arange(int(0.09 * SR))
    for _ in range(int(d * dens)):
        i = int(rng.integers(0, max(1, n - len(k)))); f = rng.uniform(60, 140)
        s_[i:i + len(k)] += ((np.sin(2 * np.pi * f * k / SR) * 0.7 + pb(ruido(len(k)), 900) * 0.6) * np.exp(-k / (0.02 * SR)) * rng.uniform(0.4, 1)).astype(np.float32)
    s_ += pb(ruido(n), 200) * 0.25
    return (s_ * env(n, 0.15, 0.4)).astype(np.float32)


def motor_velho(d=2.5):
    """Caminhão dos anos 30: ronco grave que pulsa + lata chacoalhando."""
    n = int(d * SR); t = np.arange(n) / SR; f0 = 32 + 4 * np.sin(2 * np.pi * 0.7 * t)
    saw = ((np.cumsum(f0) / SR) % 1) * 2 - 1
    s_ = pb(saw.astype(np.float32), 500) * 0.7 + pb(ruido(n), 300) * 0.3
    s_ *= (0.65 + 0.35 * np.sin(2 * np.pi * 15 * t)).astype(np.float32)
    lata = pa(ruido(n), 2500) * (np.sin(2 * np.pi * 9 * t + np.sin(2 * np.pi * 1.3 * t)) > 0.7) * 0.12
    return ((s_ + lata) * env(n, 0.2, 0.4)).astype(np.float32)


def emu_tum():
    """O 'tum-tum-tum' grave do emu (eles fazem um som de tambor com o pescoço)."""
    out = np.zeros(int(1.0 * SR), np.float32); k = np.arange(int(0.2 * SR))
    for t0 in (0.0, 0.26, 0.52):
        b = np.sin(2 * np.pi * (90 - 20 * k / len(k)) * k / SR) * np.sin(np.pi * k / len(k)) ** 0.7
        i = int(t0 * SR); out[i:i + len(k)] += b.astype(np.float32) * 0.9
    return out


def amb_trigal(d):
    """Fazenda de trigo à tarde: vento no trigo, insetos, passarinhos."""
    n = int(d * SR); t = np.arange(n) / SR
    s_ = (pb(ruido(n), 700) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.17 * t)) * 0.3).astype(np.float32)
    s_ += (np.sin(2 * np.pi * 5600 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 42 * t)) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.21 * t)) * 0.006).astype(np.float32)
    for i in rng.integers(0, max(1, n - 9000), int(d * 0.7)):
        k = np.arange(int(rng.uniform(0.06, 0.13) * SR)); f = rng.uniform(2500, 4000)
        s_[i:i + len(k)] += np.sin(2 * np.pi * (f + 500 * np.sin(2 * np.pi * 15 * k / SR)) * k / SR) * env(len(k), 0.01, 0.03) * 0.06
    return s_


def amb_acude(d):
    """Açude de madrugada: água batendo de leve, sapos, passarinho acordando."""
    n = int(d * SR); t = np.arange(n) / SR
    s_ = (pb(ruido(n), 450) * 0.2).astype(np.float32)
    ag = fx("f:liquidos/liquidos-065-liquid-water-drips-ambience-01.wav")
    if len(ag) > 100: s_ += np.tile(ag, n // len(ag) + 2)[:n] * 0.5
    sapo = (np.sin(2 * np.pi * 420 * t) * (np.sin(2 * np.pi * 7 * t) > 0.4) * (np.sin(2 * np.pi * 0.35 * t) > 0.6)).astype(np.float32) * 0.02
    return (s_ + sapo).astype(np.float32)


def amb_estrada(d):
    """Estrada de terra ao meio-dia: vento quente e cigarras fortes."""
    n = int(d * SR); t = np.arange(n) / SR
    v = pb(ruido(n), 800) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * t)) * 0.3
    cig = np.sin(2 * np.pi * 4900 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 47 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.3 * t)) * 0.014
    return (v + cig).astype(np.float32)


def amb_parlamento(d):
    """Plenário: burburinho de gente conversando num salão de madeira."""
    n = int(d * SR); t = np.arange(n) / SR
    s_ = np.zeros(n, np.float32)
    for f, m in ((300, 3.1), (520, 4.3), (750, 2.7), (1100, 5.2)):
        s_ += (pa(pb(ruido(n), f * 1.6), f * 0.6) * (0.5 + 0.5 * np.sin(2 * np.pi * m * t + f))).astype(np.float32) * 0.18
    return (s_ + pb(ruido(n), 200) * 0.15).astype(np.float32)


def tique_relogio():
    k = np.arange(500); return (np.sin(2 * np.pi * 3000 * k / SR) * np.exp(-k / 80) * 0.25).astype(np.float32)


def main():
    pasta = Path(sys.argv[1])
    rot = json.loads((pasta / "roteiro.json").read_text(encoding="utf-8"))
    pal = json.loads((pasta / "voz/palavras.json").read_text(encoding="utf-8"))
    cenas, k = [], 0
    for c in rot["cenas"]:
        n = len(c["fala"].split()); c = dict(c); c["ws"] = pal[k:k + n]; k += n; cenas.append(c)
    for i, c in enumerate(cenas): c["ini"] = 0 if i == 0 else c["ws"][0]["i"] - 0.07
    for i, c in enumerate(cenas): c["t1"] = cenas[i + 1]["ini"] if i < len(cenas) - 1 else c["ws"][-1]["f"] + 3.2
    import unicodedata
    def _limpa(x): return "".join(ch for ch in unicodedata.normalize("NFD", x.lower()) if unicodedata.category(ch) != "Mn").strip(".,:!?")
    def _palavra(c, pw): return next((w for w in c["ws"] if _limpa(w["w"]).startswith(_limpa(pw))), None)
    for c in cenas:
        for sb in c.get("sub", []):
            if sb.get("palavra"):
                w = _palavra(c, sb["palavra"])
                if w: sb["aos"] = max(0.05, w["i"] - c["ini"] - 0.06)
            if sb.get("apos_fala") is not None: sb["aos"] = c["ws"][-1]["f"] - c["ini"] + sb["apos_fala"]
        if c.get("sub"): c["sub"] = sorted(c["sub"], key=lambda sb: sb.get("aos", 0))
        cc = c.get("crono_cena")
        if cc and cc.get("ate_palavra"):
            w = _palavra(c, cc["ate_palavra"]); cc = dict(cc)
            if w: cc["taxa"] = cc["de"] / max(0.3, w["i"] - c["ini"] - cc.get("aos", 0))
            c["crono_cena"] = cc
        ct = c.get("conta")
        if ct and ct.get("palavra"):
            w = _palavra(c, ct["palavra"]); ct = dict(ct)
            if w: ct["aos"] = w["i"] - c["ini"]
            c["conta"] = ct
    DUR = cenas[-1]["t1"]; N = int(DUR * SR) + SR
    mix = np.zeros(N, np.float32)

    def poe(som, t, vol=0.0):
        i = int(t * SR)
        if i < 0: som, i = som[-i:], 0
        if i >= N: return
        m = min(len(som), N - i)
        if m > 0: mix[i:i + m] += som[:m] * db(vol)

    woo = [carrega(E / "whoosh" / f) for f in ("whoosh-rapido-curto-01.wav", "whoosh-woosh-suave-01.wav", "whoosh-ar-01.wav", "whoosh-cinematico-rapido-01.wav")]
    # 1) ambiente por cena (contínuo)
    AMB = {"casa": amb_casa, "corredor": amb_corredor, "igreja": amb_igreja, "igreja_real": amb_igreja, "quarto": amb_corredor, "casa_real": amb_corredor,
           "cozinha": amb_casa, "farinha": amb_farinha, "belem": amb_belem, "lab": amb_corredor, "rua": amb_corredor, "selva": amb_belem, "aviao": amb_cabine, "ceu": amb_vento, "lima": amb_casa, "cabine": amb_cabine, "cockpit": amb_cabine, "ceu3d": amb_vento, "mapa": amb_igreja, "selva3d": amb_belem, "cerrado": amb_cerrado, "trigal": amb_trigal, "acude": amb_acude, "estrada": amb_estrada, "parlamento": amb_parlamento}
    cache = {k: f(DUR + 1) for k, f in AMB.items()}
    iPara = next((i for i, c in enumerate(cenas) if c.get("acao") == "musica_para"), len(cenas))
    musica = musica_abafada(DUR + 1)
    for i, c in enumerate(cenas):
        # J-cut: quando o lugar muda, o ambiente do lugar novo entra 0,35 s ANTES do corte (cruzando com o anterior)
        jc = 0.35 if rot.get("jcut", False) and i > 0 and cenas[i - 1]["set"] != c["set"] else 0.0
        a, b = int(max(0, c["ini"] - jc) * SR), int(c["t1"] * SR)
        amb = (cache["casa"] if c.get("hora") == "manha" else cache.get(c["set"], cache["igreja"]))[a:b]
        poe(amb * env(len(amb), max(0.02, jc), 0.02), c["ini"] - jc, -8 if c["set"] not in ("igreja", "igreja_real", "belem", "farinha") else -4)
        if c["set"] == "corredor" and i < iPara and not c.get("tela"):
            m = musica[a:b]; poe(m * env(len(m), 0.02, 0.02), c["ini"], -6 if c.get("cam", "").startswith("porta") else -12)
        if c.get("luz") in ("lembranca", "vira_lembranca"):
            dr = drone(c["t1"] - c["ini"]); poe(dr * env(len(dr), 0.3, 0.3), c["ini"], -14)
    # 2) trilha (tensão), corta no silêncio
    tr = carrega(LIB / "trilhas/tensao/tensao-fright-night.mp3")
    trilha = np.tile(tr, int(DUR * SR / len(tr)) + 2)[:N] * db(-21)
    for c in cenas:
        if c.get("silencio") or c.get("luz") == "lembranca":
            a, b = int(c["ini"] * SR), int(c["t1"] * SR); trilha[a:b] *= 0.15
    trilha *= env(N, 1.0, 2.5)
    mix += trilha
    # 3) respiro em cada corte
    for i, c in enumerate(cenas[1:], 1):
        if not c.get("silencio"): poe(woo[i % 4], c["ini"] - 0.05, -18)
    # 4) efeitos
    for i, c in enumerate(cenas):
        ini, t1 = c["ini"], c["t1"]
        s = set(c.get("sons", []))
        if "pingo" in s or c.get("cam") in ("pia_close", "pingo"):
            n0 = int(np.ceil((ini - 1.235) / 1.3))
            for n_ in range(n0, n0 + 6):
                tt = n_ * 1.3 + 1.235
                if ini <= tt < t1: poe(fx("f:liquidos/liquidos-064-liquid-water-dripping-single-01.wav"), tt - 0.03, 0 if c.get("cam") == "pingo" else -6)
        if "chave" in s or c.get("acao") == "chave":
            k = fx("f:foley/foley-068-coat-reach-in-pocket-jingle-change-01.wav"); poe(k[: int(1.1 * SR)] * env(int(1.1 * SR), 0.01, 0.3), ini, -4)
            poe(fx("f:foley/foley-178-lock-metal-lock-movement-short-01.wav"), ini + 0.75, 0)
        if "porta" in s or c.get("acao") == "porta_abre":
            poe(fx("f:foley/foley-158-hand-grab-and-slide-wood-doorframe-01.wav"), ini + 0.1, -2); poe(rangido(1.1), ini + 0.25, -6)
        tela = c.get("tela", "")
        if tela: poe(carrega(E / "notificacao/notificacao-mensagem-pop-01.wav"), ini + 0.1, -10)
        if tela in ("filho_digita", "filho_pergunta"): dg = carrega(E / "digitacao/digitacao-smartphone-01.wav"); poe(np.tile(dg, 4)[: int((t1 - ini) * SR)], ini + 0.15, -10)
        if tela == "grupo_apaga": poe(carrega(E / "swoosh/swoosh-varredura-curta-01.wav"), ini + 0.2, -8)
        if tela == "grupo_plateia":
            for j in range(6): poe(carrega(E / "pop/pop-bolha-ui-01.wav"), ini + 0.25 * j + 0.1, -12)
        if tela == "filho_visto": poe(carrega(E / "ding/ding-confirmacao-tech-01.wav"), ini + (t1 - ini) * 0.35, -12)
        if c.get("carimbo"): poe(carrega(E / "impacto/impacto-cinematico-grande-01.wav"), ini, -3)
        if c.get("regra"): poe(carrega(E / "hit-cta/hit-cinematico-metais-01.wav"), ini + 0.1, -7); poe(carrega(E / "swoosh/swoosh-transicao-rapida-01.wav"), ini + 2.4, -12)
        if c.get("versiculo"): poe(carrega(E / "ding/ding-sinos-positivo-01.wav"), ini + 0.3, -14)
        if c.get("lista_add"): poe(carrega(E / "pop/pop-bolha-ui-01.wav"), ini + 0.35, -10)
        if c.get("timer") and c["timer"].get("seg"):
            poe(carrega(E / "riser/riser-sintetico-curto-01.wav"), ini, -12)
            for j in range(int(t1 - ini) + 1): poe(tique_relogio(), ini + j + 0.3, -6)
        if c.get("luz") == "vira_lembranca": poe(carrega(E / "glitch/glitch-rewind-transicao-01.wav"), t1 - 0.5, -10)
        if c.get("acao") == "quase_bate":
            poe(carrega(E / "drone-suspense/drone-swell-suspense-01.wav")[: int((t1 - ini) * SR)], ini, -14)
            wb = next((w for w in c["ws"] if c.get("bate") and w["w"].lower().startswith(c["bate"])), None)
            if wb: poe(fx("a:foley-batida-porta"), wb["i"], 2)
        if c.get("enquete"):
            for pw in c["enquete"]["palavras"]:
                w = next((x for x in c["ws"] if x["w"] == pw), None)
                if w: poe(carrega(E / "pop/pop-whoosh-explainer-01.wav"), w["i"] - 0.05, -8)
        if c.get("fim"): poe(carrega(E / "hit-cta/hit-sub-drop-01.wav"), c["ws"][-1]["f"] + 0.3, -4)
        for a in c.get("atores", []):
            if a.get("anda") and a.get("q") not in ("emu", "emu2", "caminhao"):
                ps = fx("a:foley-passos-sapato"); poe(ps, ini - 0.1, 0)
                if a.get("q") == "marido": poe(fx("a:foley-sacola"), ini + 0.3, -4)
        if c.get("cam") == "sacola": poe(fx("a:foley-sacola"), ini + 0.1, -2)
        if c.get("cam") == "toalha_chao": poe(fx("f:foley/foley-055-cloth-hit-and-short-rustle-cloth-05.wav")[: int(1.2 * SR)], ini + 0.15, -8)
        if c.get("escovas"): poe(fx("f:foley/foley-139-glass-bottle-wood-place-bottle-03.wav"), ini + 0.2, -10)
        if c.get("acao") == "macaneta":
            poe(fx("f:foley/foley-178-lock-metal-lock-movement-short-01.wav"), ini + 0.3, 0); poe(fx("f:foley/foley-200-metal-latch-lock-rattle-01.wav"), ini + 0.65, -4)
        if c.get("pes") == "para":
            ps = pb(fx("a:foley-passos-madeira"), 1400); poe(ps[: int(1.4 * SR)] * env(int(1.4 * SR), 0.01, 0.3), ini, -4)
            poe(fx("f:foley/foley-501-wood-creak-floor-06.wav"), ini + 1.5, -2)
        if c.get("pes") == "anda":  # passos abafados atrás da porta (Parte 4)
            ps = pb(fx("a:foley-passos-madeira"), 900); dur_ = min(len(ps), int((t1 - ini) * SR)); poe(ps[:dur_] * env(dur_, 0.05, 0.3), ini, -12)
        if c.get("vibra") is True: poe(vibra(t1 - ini), ini, -4)
        sn = set(c.get("sons", []))
        if "canto_abafado" in sn: x = pb(fx("a:foley-canto-abafado"), 1100); n_ = min(len(x), int((t1 - ini + 0.3) * SR)); poe(x[:n_] * env(n_, 0.1, 0.25), ini, -6)
        if "nota_torta" in sn: poe(fx("a:foley-nota-torta"), ini + 0.25, -3)
        if "nota_torta_alta" in sn: poe(fx("a:foley-nota-torta-alta"), ini + 0.15, -2)
        if "risadinha" in sn: poe(fx("a:foley-risadinha"), ini + 0.2, -2)
        if "risada_igreja" in sn: poe(fx("a:foley-risada-igreja"), ini + 0.1, -4)
        if c.get("cam") == "ig_close_porta": poe(rangido(1.2), ini + 0.1, -6)
        if c.get("pes") is True:
            ps = pb(fx("a:foley-passos-madeira"), 1400); dur_ = min(len(ps), int((t1 - ini) * SR)); poe(ps[:dur_] * env(dur_, 0.05, 0.3), ini, -5)
        if i == 0: poe(carrega(E / "swoosh/swoosh-vento-cinematico-01.wav"), 0.0, -12)
        if i == 0 and rot.get("escolha"): poe(carrega(E / "hit-cta/hit-cinematico-metais-01.wav"), 0.15, -6); poe(carrega(E / "ding/ding-resposta-certa-01.wav"), 0.5, -8)
        if c.get("acao") == "vibra": poe(vibra(t1 - ini), ini, -4)
        if tela == "jovens_risada":
            for j in range(5): poe(carrega(E / "pop/pop-bolha-ui-01.wav"), ini + j * 0.28, -8)
        if "abraco" in [a.get("spr") for a in c.get("atores", [])] and c.get("regra"): poe(fx("f:foley/foley-055-cloth-hit-and-short-rustle-cloth-05.wav")[: int(1.5 * SR)], ini + 0.1, -6)
        for sb in c.get("sub", []):
            if sb.get("cam") == "q_relogio":
                for j in range(3): poe(tique_relogio(), ini + sb["aos"] + j * 1.0 + 0.1, 0)
        # Parte 3: atender, viva-voz, vídeo do coral, mensagem digitando, braço estendendo o celular
        if c.get("acao") == "atende": poe(fx("a:foley-celular-atende"), ini + 0.15, -2)
        if tela == "chamada_viva":
            ch = pb(pa(ruido(int((t1 - ini) * SR)), 900), 3200) * 0.05; poe(ch * env(len(ch), 0.05, 0.2), ini, -14)
        if tela == "video_coral": poe(carrega(LIB / "biblioteca-interna/efeitos/ui-clicks/06-click-button-tap.mp3"), ini + 0.35, -6)
        if tela == "msg_lider":
            dg = carrega(E / "digitacao/digitacao-smartphone-01.wav"); poe(np.tile(dg, 4)[: int((t1 - ini) * 0.45 * SR)], ini + 0.1, -12)
            poe(carrega(E / "pop/pop-bolha-ui-01.wav"), ini + (t1 - ini) * 0.45, -6)
        if c.get("cam") == "q_porta_fora" and "sentada-estende" in [a.get("spr") for a in c.get("atores", [])]:
            poe(fx("f:foley/foley-055-cloth-hit-and-short-rustle-cloth-05.wav")[: int(1.0 * SR)], ini + 0.1, -10)
    # ---- Cearense em Belém: som de cada objeto no tempo da ação
    def corta(x, seg): n_ = min(len(x), int(seg * SR)); return x[:n_] * env(n_, 0.005, min(0.15, seg / 3))
    for c in cenas:
        ini, t1 = c["ini"], c["t1"]; dur = t1 - ini; sn = set(c.get("sons", []))
        if "chuva_pinga" in sn:
            for j in range(int(dur / 0.45)): poe(fx("f:liquidos/liquidos-064-liquid-water-dripping-single-01.wav"), ini + 0.2 + j * 0.45 + rng.uniform(0, 0.15), -10)
        if "passos_chinelo" in sn: poe(fx("a:foley-chinelo"), ini + 0.05, -3)
        if "porta_bate" in sn: poe(fx("f:foley/foley-128-door-small-bedroom-door-closing-mic-in-hallway.wav"), ini + dur * 0.7, -6)
        if "geladeira_abre" in sn: poe(fx("a:foley-geladeira-abre"), ini + 0.05, 0)
        if "geladeira_zumbe" in sn:
            tt = np.arange(int(dur * SR)) / SR; h = (np.sin(2 * np.pi * 60 * tt) * 0.12 + np.sin(2 * np.pi * 120 * tt) * 0.05).astype(np.float32); poe(h * env(len(h), 0.05, 0.1), ini, -6)
            poe(fx("f:foley/foley-026-bottles-rattle-glass-empty-01.wav"), ini + 0.15, -14)
        if "tampa_abre" in sn: poe(fx("f:foley/foley-025-bottle-plastic-unscrew-open-01.wav"), ini + 0.2, -2)
        if "tampa_fecha" in sn: poe(corta(fx("f:foley/foley-019-bottle-cap-screwing-on-glass-bottle-01.wav"), 1.2), ini + 0.25, -4)
        if "fungada" in sn: poe(fx("a:foley-fungada"), ini + 0.1, 0)
        if "rodo" in sn: poe(corta(fx("f:foley/foley-273-movement-wood-drag-through-dirt-01.wav"), dur), ini + 0.1, -8)
        if "fogo_lenha" in sn: poe(corta(fx("a:foley-fogo-lenha"), dur), ini, -4)
        if "pingos_balde" in sn:
            for j in range(int(dur / 0.55) + 1): poe(fx("f:liquidos/liquidos-058-liquid-water-dripping-into-water-in-plastic-bu.wav")[: int(0.5 * SR)], ini + 0.15 + j * 0.55, -4)
        if "bode" in sn:
            wb = next((w for w in c["ws"] if w["w"].lower().startswith("bode")), None); poe(fx("a:foley-bode"), (wb["f"] + 0.05) if wb else ini + 1.5, -4)
        if "torneira" in sn: poe(corta(fx("f:liquidos/liquidos-015-liquid-water-bottle-glass-liquid-soda-ice-pour.wav"), 0.9), ini + dur * 0.55, -4)
        if "derrama_chao" in sn: poe(fx("f:liquidos/liquidos-078-liquid-water-liquid-splash-on-floor-01.wav"), ini + 0.1, -2)
        if "fervura" in sn: poe(corta(fx("f:liquidos/liquidos-033-liquid-water-bubbling-in-metal-bowl-fast-long.wav"), dur), ini, -3)
        if "relogio" in sn:
            for j in range(int(dur) + 1): poe(tique_relogio(), ini + 0.25 + j, -2)
        if "fosforo" in sn: poe(fx("a:foley-fosforo"), ini + (0.05 if "gas_acende" in sn else dur * 0.55), 0)
        if "fosforo_apaga" in sn:
            k_ = int(0.35 * SR); pf = pb(pa(ruido(k_), 300), 2500) * np.exp(-np.arange(k_) / (0.08 * SR)) * 0.4; poe(pf.astype(np.float32), ini + 0.12, -2)
        if "gas_acende" in sn: poe(fx("a:foley-gas-acende"), ini + 0.25, 0)
        if "sacola" in sn: poe(fx("f:foley/foley-174-hay-straw-movement-pushed-01.wav"), ini + 1.2, -6)
        if "risada_homem" in sn: poe(fx("a:foley-risada-homem"), ini + 0.2, -4)
        if "cuia" in sn: poe(corta(fx("f:liquidos/liquidos-016-liquid-water-bottle-liquid-shake-01.wav"), 0.7), ini + 0.3, -8)
        # ---- 264 horas acordado
        if "lapis" in sn: poe(corta(fx("f:aleatorios/aleatorios-042-lapis.mp3"), dur), ini + 0.2, -6)
        if "microssono" in sn: poe(corta(carrega(E / "drone-suspense/drone-swell-suspense-01.wav"), dur), ini, -6)
        if "placa_viva" in sn:
            wv = next((w for w in c["ws"] if w["w"].lower().startswith("virou")), None); poe(fx("f:foley/foley-233-metal-scrape-on-wood-squeak-01.wav"), (wv["i"] if wv else ini + 0.8), -2)
        if "passos_metal" in sn:
            for j in range(int(dur / 0.42) + 1): poe(fx("f:foley/foley-210-metal-pieces-plastic-tub-metal-rattles-single.wav")[: int(0.4 * SR)], ini + 0.1 + j * 0.42, -4)
        # ---- Caiu do céu
        if "trovao" in sn or "raio" in sn: poe(carrega(E / "impacto/impacto-cinematico-grande-01.wav"), ini + (0.05 if "raio" in sn else 0.4), -4 if "raio" in sn else -8); poe(pb(ruido(int(2.2 * SR)), 180) * env(int(2.2 * SR), 0.05, 1.5) * 1.6, ini + 0.1, -4)
        if "explosao" in sn: poe(carrega(E / "impacto/impacto-cinematico-grande-01.wav"), ini + 0.9, 0); poe(pb(ruido(int(1.5 * SR)), 900) * env(int(1.5 * SR), 0.01, 1.2) * 1.2, ini + 0.9, -2)
        if "vento_queda" in sn or "vento_alto" in sn: w = carrega(E / "swoosh/swoosh-vento-cinematico-01.wav"); poe(corta(np.tile(w, 6), dur), ini, -4 if "vento_queda" in sn else -10)
        if "agua_passos" in sn:
            for j in range(int(dur / 0.5) + 1): poe(fx("f:liquidos/liquidos-077-liquid-water-hands-splashing-in-water-01.wav")[: int(0.4 * SR)], ini + 0.1 + j * 0.5, -8)
        if "moscas" in sn:
            tt = np.arange(int(dur * SR)) / SR; z = np.sign(np.sin(2 * np.pi * (210 + 20 * np.sin(2 * np.pi * 7 * tt)) * tt)) * 0.05; poe(pb(z.astype(np.float32), 2500) * env(len(z), 0.2, 0.3), ini, -6)
        if "aviao_longe" in sn:
            tt = np.arange(int(dur * SR)) / SR; z = (np.sin(2 * np.pi * 70 * tt) * 0.2 + pb(ruido(len(tt)), 300) * 0.5) * np.sin(np.pi * tt / dur); poe(z.astype(np.float32), ini, -6)
        if "rio" in sn: poe(corta(fx("f:liquidos/liquidos-073-liquid-water-flowing-through-pipe-04.wav"), dur), ini, -10)
        if "vozes" in sn: poe(corta(fx("f:aleatorios/aleatorios-056-pessoas-falando-no-fundo.mp3"), dur * 0.6), ini + dur * 0.4, -14)
        if "remo" in sn:
            for j in range(int(dur / 0.9) + 1): poe(fx("f:liquidos/liquidos-071-liquid-water-dunk-01.wav")[: int(0.5 * SR)], ini + 0.2 + j * 0.9, -8)
        # ---- Voo 508 (documentário 3D)
        if "multidao" in sn or "conversa" in sn: poe(corta(fx("f:aleatorios/aleatorios-055-pessoas-falando-no-fundo-02.mp3"), dur), ini, -10 if "multidao" in sn else -16)
        if "motores_ligam" in sn or "decolagem" in sn or "motores" in sn:
            tt = np.arange(int(dur * SR)) / SR; sobe = np.clip(tt / max(0.5, dur * 0.6), 0, 1) if "decolagem" in sn else np.ones_like(tt)
            z = (np.sin(2 * np.pi * (70 + 40 * sobe) * tt) * 0.25 + np.sin(2 * np.pi * (140 + 80 * sobe) * tt) * 0.1 + pb(ruido(len(tt)), 900) * 0.6) * (0.4 + 0.6 * sobe)
            poe(z.astype(np.float32) * env(len(z), 0.3, 0.4), ini, -6 if "decolagem" in sn else -12)
        if "chuva_vidro" in sn or "chuva" in sn: poe(pa(ruido(int(dur * SR)), 2500) * 0.25 * env(int(dur * SR), 0.2, 0.3), ini, -8)
        if "gritos" in sn: poe(corta(fx("f:aleatorios/aleatorios-040-gritos-ginasio.mp3"), dur), ini + 0.2, -14)
        if "alarme" in sn:
            tt = np.arange(int(dur * SR)) / SR; z = np.sign(np.sin(2 * np.pi * 880 * tt)) * (np.sin(2 * np.pi * 2.5 * tt) > 0) * 0.08; poe(pb(z.astype(np.float32), 3000), ini, -10)
        if "galhos" in sn: poe(fx("f:foley/foley-368-sticks-dropping-on-leaves-05.wav"), ini + 0.6, 0); poe(carrega(E / "impacto/impacto-cinematico-grande-01.wav"), ini + 0.9, -6)
        if "selva" in sn:
            for j in range(int(dur / 0.8)):
                k = np.arange(int(rng.uniform(0.1, 0.25) * SR)); f = rng.uniform(1800, 3600); poe((np.sin(2 * np.pi * (f + 400 * np.sin(2 * np.pi * 9 * k / SR)) * k / SR) * env(len(k), 0.01, 0.05) * 0.15).astype(np.float32), ini + j * 0.8 + rng.uniform(0, 0.5), -10)
        if "sapos" in sn:
            for j in range(int(dur / 0.6)):
                k = np.arange(int(0.12 * SR)); poe((np.sign(np.sin(2 * np.pi * 300 * k / SR)) * np.exp(-k / 1500) * 0.15).astype(np.float32), ini + j * 0.6 + rng.uniform(0, 0.3), -10)
        if "eco" in sn: pass
        if "plastico" in sn: poe(fx("f:foley/foley-321-plastic-package-movement-crumble-01.wav")[: int(1.2 * SR)], ini + 0.3, -8)
        if "urubus" in sn: poe(corta(fx("f:foley/foley-174-hay-straw-movement-pushed-01.wav"), 1.0), ini + 0.5, -12)
        if "gasolina" in sn: poe(fx("f:liquidos/liquidos-006-liquid-pouring-in-glass-02.wav")[: int(1.5 * SR)], ini + 0.4, -6)
        if c.get("radio"):
            r = carrega(pasta / "radio" / f"{c['radio']}.mp3")
            if len(r) > 100:
                r = pb(pa(r, 400), 3200) * 1.8; r = np.tanh(r * 2.0) * 0.6; chi = pb(pa(ruido(len(r) + SR // 3), 1500), 5000) * 0.03
                t0 = c["ws"][-1]["f"] + 0.25; poe(chi.astype(np.float32), t0 - 0.15, 0); poe(r.astype(np.float32), t0, 2)
        # ---- O Laço
        if "passos_mato" in sn: poe(corta(fx("f:foley/foley-269-movement-shoes-dragged-and-scraped-through-lea.wav"), dur), ini + 0.2, -10)
        if "tecido" in sn: poe(fx("f:foley/foley-055-cloth-hit-and-short-rustle-cloth-05.wav")[: int(1.2 * SR)], ini + 0.2, -4)
        if "canivete" in sn: poe(fx("f:foley/foley-178-lock-metal-lock-movement-short-01.wav"), ini + dur * 0.5, -2)
        if "corda" in sn:
            for kk, w in enumerate([w for w in c["ws"] if w["w"].lower().startswith(("corta", "fio", "dois"))]): poe(fx("f:foley/foley-366-stick-bamboo-stick-skinny-whipping-01.wav"), w["i"], -4)
        if "corda_solta" in sn: poe(fx("f:foley/foley-367-stick-plastic-stick-whipping-01.wav"), ini + 0.15, 0)
        if "capim" in sn: poe(corta(fx("f:foley/foley-271-movement-stick-dragged-through-leaves-debris-0.wav"), dur), ini + 0.1, -6)
        if "lanterna_click" in sn: poe(fx("f:foley/foley-040-case-close-plastic-small-01.wav"), ini + 0.1, -2)
        if "latidos" in sn: poe(fx("a:foley-latidos"), ini + 0.3, -4)
        if "rosnado" in sn:
            wm = next((w for w in c["ws"] if w["w"].lower().startswith("morde")), None); poe(fx("a:foley-rosnado-filhote"), (wm["i"] if wm else ini + 0.5), 0)
        if "torcida" in sn: x = pb(fx("f:aleatorios/aleatorios-039-gritos-estadio.mp3"), 1800); poe(corta(x, dur), ini + 0.1, -6)
        for sb in c.get("sub", []):
            if sb.get("cam") == "cz_relogio" or sb.get("cuia"): poe(fx("f:liquidos/liquidos-016-liquid-water-bottle-liquid-shake-01.wav")[: int(0.6 * SR)], ini + sb["aos"] + 0.1, -10)
        if c.get("fogo") or c.get("ferve"):  # fervura baixinha sempre que a panela está no fogo
            if "fervura" not in sn: poe(corta(fx("f:liquidos/liquidos-033-liquid-water-bubbling-in-metal-bowl-fast-long.wav"), dur), ini, -12)
    acentos = []   # toques curtos que NÃO abaixam quando a narradora fala (legenda, palavra-chave, corte, painel)
    # ---- Guerra dos Emus: sons por cena E por sub-plano (no quadro do corte)
    for i, c in enumerate(cenas):
        ini, t1 = c["ini"], c["t1"]
        cortes = [(0.0, c)] + [(sb["aos"], sb) for sb in c.get("sub", []) if "aos" in sb]
        for j, (aos, pl) in enumerate(cortes):
            t0 = ini + aos; fim_ = ini + cortes[j + 1][0] if j + 1 < len(cortes) else t1; dur = max(0.3, fim_ - t0)
            for tok in pl.get("sons", []):
                if tok == "tambor": poe(fa(AH / "Redoble_e_impacto_de_tr_iler__AvatarHype.mp3"), t0, -12)
                elif tok == "fanfarra": poe(fa(AH / "Tach_n_(fanfarria_alegre)__AvatarHype.mp3"), t0 + 0.05, -9)
                elif tok == "wahwah": poe(fa(AH / "Tromb_n_burl_n_descendente_(wah_wah)__AvatarHype.mp3"), t0 + 0.15, -6)
                elif tok == "tanque": poe(fa(AH / "Boom_grave__AvatarHype.mp3"), t0, -9)
                elif tok == "risadas": x = fa(AH / "Risas_de_p_blico_en_club_de_comedia__AvatarHype.mp3"); n_ = min(len(x), int((t1 - t0 + 0.4) * SR)); poe(x[:n_] * env(n_, 0.05, 0.4), t0, -5)
                elif tok == "fiu": x = fa(AH / "Swish_r_pido_de_vara__AvatarHype.mp3")[: int(0.7 * SR)]; poe(x * env(len(x), 0.005, 0.15), t0 + dur * 0.45, -6)
                elif tok == "emu": poe(emu_tum(), t0 + 0.1, -4)
                elif tok == "metralhadora": poe(rajada(min(dur, 2.2)), t0 + 0.05, -11)
                elif tok == "trava": poe(trava_arma(), c["ws"][-1]["f"] - 0.05, -6)
                elif tok == "tropel": poe(tropel(dur + 0.3), t0, -7)
                elif tok == "motor": poe(motor_velho(dur + 0.3), t0, -9)
                elif tok == "agua": poe(fx("f:liquidos/liquidos-016-liquid-water-bottle-liquid-shake-01.wav")[: int(0.8 * SR)], t0 + 0.2, -14)
                elif tok == "engatilha": poe(fx("f:foley/foley-178-lock-metal-lock-movement-short-01.wav"), t0 + 0.05, -8)
            if j > 0 and pl.get("carimbo"):
                poe(carrega(E / "impacto/impacto-cinematico-grande-01.wav"), t0, -8); poe(carrega(E / "hit-cta/hit-madeira-seco-01.wav"), t0, -9)
            if j > 0: acentos.append((woo[(i + j) % 4], t0 - 0.04, -20))   # respiro em cada sub-corte
        if c.get("carimbo"): poe(carrega(E / "hit-cta/hit-madeira-seco-01.wav"), ini, -6)
        if rot.get("hud_estilo") == "painel":
            if c.get("hud"): acentos.append((carrega(E / "pop/pop-bolha-ui-01.wav"), ini + 0.12, -20))        # painel muda
            wch = next((w for w in c["ws"] if c.get("chave") and _limpa(w["w"]) == _limpa(c["chave"])), None)
            if wch: acentos.append((carrega(E / "pop/pop-whoosh-explainer-01.wav"), wch["i"] - 0.04, -19))   # palavra-chave colorida
            if rot.get("clique_legenda"):   # cada bloco de legenda que entra dá um "tic" curto (como nos Shorts de série)
                gp, ini_g = 0, None
                for w in c["ws"]:
                    if gp == 0: ini_g = w["i"]
                    gp += 1
                    if w["w"][-1] in ".?!:" or gp >= 4 or (w["w"].endswith(",") and gp >= 2):
                        if ini_g is not None and abs(ini_g - (wch["i"] if wch else -9)) > 0.2: acentos.append((carrega(E / "clique/clique-interface-01.wav"), ini_g - 0.03, -21))
                        gp = 0
        cc = c.get("crono_cena")
        if cc:
            tx_ = cc.get("taxa", 1.0)
            for k_ in range(int(cc["de"])): poe(tique_relogio(), ini + cc.get("aos", 0) + k_ / tx_, -8)
        ct = c.get("conta")
        if ct:
            tk = fa(EPI / "tech/ticker-tick.wav"); seg = ct.get("seg", max(0.4, (t1 - ini) * 0.8)); t0 = ini + ct.get("aos", 0)
            for k_ in range(int(seg / 0.07)): poe(tk[: int(0.05 * SR)], t0 + k_ * 0.07, -18)
    # cronômetro na tela (painel): tique a cada segundo, mais alto nos últimos 10
    if rot.get("crono"):
        tx_ = rot["crono"].get("taxa", 1.0)
        for j in range(1, int(rot["crono"]["de"]) + 1):
            resta = rot["crono"]["de"] - j; tt_ = rot["crono"].get("aos", 0) + j / tx_
            if tt_ < DUR: poe(tique_relogio(), tt_, -6 if resta > 10 else -1)
    # banda do louvor: toca nos planos de louvor/festa da igreja (some no silêncio e na lembrança), com entrada e saída suaves
    if any(c.get("luz_culto") in ("louvor", "festa") for c in cenas):
        mus = fx("a:foley-louvor-banda"); mus = np.tile(mus, N // max(1, len(mus)) + 2)[:N]
        mask = np.zeros(N, np.float32)
        for c in cenas:
            if c.get("luz_culto") in ("louvor", "festa") and not c.get("silencio") and c["set"] == "igreja_real":
                mask[int(c["ini"] * SR):int(c["t1"] * SR)] = 1.0 if c.get("luz_culto") == "festa" else 0.75
        k = int(0.35 * SR); ker = np.ones(k, np.float32) / k; mask = np.convolve(mask, ker, mode="same")
        mix += mus * mask * db(-11)
    # coral das crianças na lembrança da Parte 4 (campo "sons": ["coral"])
    cor_ = [c for c in cenas if "coral" in c.get("sons", [])]
    if cor_:
        t0, t1_ = cor_[0]["ini"], cor_[-1]["t1"]; cr = fx("a:foley-coral-criancas"); n_ = int((t1_ - t0) * SR)
        cr = np.tile(cr, n_ // max(1, len(cr)) + 2)[:n_]; poe(cr * env(n_, 0.2, 0.4), t0, -5)
    # coral de crianças: começa no vídeo do celular (som de alto-falante) e enche a igreja na lembrança
    iv = next((i for i, c in enumerate(cenas) if c.get("tela") == "video_coral"), None)
    if iv is not None:
        lemb = [i for i, c in enumerate(cenas) if i > iv and c.get("luz") == "lembranca"]
        t0, tA = cenas[iv]["ini"] + 0.5, cenas[iv]["t1"]
        tB = cenas[lemb[-1]]["t1"] if lemb else tA
        cor = fx("a:foley-coral-criancas"); n = int((tB - t0 + 0.4) * SR)
        cor = np.tile(cor, n // len(cor) + 2)[:n]
        k = int((tA - t0) * SR); cel_ = pb(pa(cor[:k], 700), 3500); sala = cor[k:]
        poe(cel_ * env(len(cel_), 0.05, 0.05), t0, -9)
        poe(sala * env(len(sala), 0.08, 0.5), tA, -5)
    # 5) voz por cima
    mix *= db(-5)
    # ducking: enquanto a narradora fala o fundo desce ~7 dB (regra: voz ~7 dB acima do fundo); nas pausas o fundo volta
    vz = carrega(pasta / "voz/fala.mp3")
    if rot.get("ducking", 7):
        h = int(0.05 * SR); nb = len(vz) // h
        rms = np.sqrt(np.mean(vz[: nb * h].reshape(nb, h) ** 2, 1))
        ativo = (rms > 10 ** (-42 / 20)).astype(np.float32)
        g = np.ones(nb, np.float32); alvo = db(-rot.get("ducking", 7)); cur = 1.0
        for j in range(nb):  # desce rápido (0,1 s), sobe devagar (0,4 s)
            want = alvo if ativo[max(0, j - 1): j + 3].any() else 1.0
            cur += (want - cur) * (0.6 if want < cur else 0.12); g[j] = cur
        ganho = np.ones(N, np.float32); ganho[: nb * h] = np.repeat(g, h)
        mix *= ganho
    for som_, t_, v_ in acentos: poe(som_, t_, v_)
    poe(vz, 0, 0)
    mix = np.tanh(mix * 1.1) / 1.1
    est = (np.clip(np.stack([mix, mix], 1), -1, 1) * 32767).astype(np.int16)
    with wave.open(str(pasta / "_som.wav"), "w") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(est.tobytes())
    print(f"som: {DUR:.1f} s -> {pasta / '_som.wav'}")


if __name__ == "__main__":
    main()
