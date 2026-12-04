"""Elenco inteiro de um episódio num LOTE só (mais rápido que um personagem por vez): 3 rodadas do Codex.
  1) bases que faltam (todos os personagens juntos)
  2) poses + mãos em 1ª pessoa (cada pose editando a base do personagem = mesma pessoa)
  3) ROSTOS: variações da MESMA imagem só mudando boca (a/o/e), olhos (pisca) ou expressão (careta, franze...)
     → o motor troca a textura no mesmo lugar: piscar, boca falando com a voz, troca de expressão sem corte.
Uso: python -I motor3d/elenco/gerar_lote.py cearense avo avo_ce bode   [--paralelo 5]
Saída: motor3d/elenco/<quem>/<pose>.png e <pose>-<rosto>.png (fundo transparente, recortado)
"""
import json
import shutil
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
from gerar_elenco import ELENCO, ESTILO, ESTILO_VETOR, MAOS, ROSTOS, pose_prompt, tira_verde  # noqa: E402
import subprocess  # noqa: E402

GERAR = Path.home() / ".claude/skills/codex-imagens/gerar.py"
FUNDO_VERDE = " Solid flat pure green background #00FF00 everywhere, no floor, no cast shadow, no text, no border."
ESTILO_SEM_FUNDO = ESTILO.replace(FUNDO_VERDE, "")
FUNDO = {"verde": FUNDO_VERDE.strip(), "magenta": "Solid flat pure MAGENTA background #FF00FF everywhere, no floor, no cast shadow, no text, no border."}
ESTILO_MAO = ("Polished 2D cartoon art for a premium animated YouTube Shorts story series: thick clean dark-brown outlines, smooth soft "
              "gradient cel shading with a darker shadow side and a subtle warm rim light, clean high-end vector-like finish. No text, no border.")
MANTER = " Keep EXACTLY the same character design, colors, outfit, proportions and drawing style as the attached reference."
ESTILO_VETOR_SEM_FUNDO = ESTILO_VETOR.replace(FUNDO_VERDE, "")
ESTILO_MAO_VETOR = ("Clean 2D VECTOR cartoon art, explainer-animation style: thick uniform black outlines, flat colors with one soft gradient shade, "
                    "very simple shapes, no texture, crisp clean vector finish. No text, no border.")
def est(q):
    """Estilo do personagem: 'vetor' (desenho vetorial em camadas) ou o padrão da série (chibi ilustrado)."""
    return ESTILO_VETOR_SEM_FUNDO if ELENCO.get(q, {}).get("estilo") == "vetor" else ESTILO_SEM_FUNDO


def roda(cenas, nome, paralelo, estilo):
    d = AQUI / "_codex" / nome
    d.mkdir(parents=True, exist_ok=True)
    (d / "pedido.json").write_text(json.dumps({"estilo": estilo, "formato": "9:16", "cenas": cenas}, ensure_ascii=False, indent=1), encoding="utf-8")
    subprocess.run([sys.executable, "-I", str(GERAR), str(d / "pedido.json"), "--saida", str(d), "--paralelo", str(paralelo)],
                   env={**__import__("os").environ, "PYTHONUTF8": "1"}, timeout=7200)
    return d


def main():
    args = sys.argv[1:]
    paralelo = int(args[args.index("--paralelo") + 1]) if "--paralelo" in args else 5
    quem = [a for a in args if not a.startswith("--") and not a.isdigit()]
    tag = "-".join(quem)
    for q in quem:
        (AQUI / q).mkdir(exist_ok=True)
    # 1) bases
    cenas = []
    for q in quem:
        raw = AQUI / "_codex" / f"{q}-base" / "base.png"
        if not raw.exists():
            cenas.append({"id": q, "prompt": f"{est(q)} The character: {ELENCO[q]['desc']}. {ELENCO[q]['base']}. {FUNDO['verde']}"})
    if cenas:
        d = roda(cenas, f"lote-{tag}-bases", paralelo, "")
        for c in cenas:
            if (d / f"{c['id']}.png").exists():
                (AQUI / "_codex" / f"{c['id']}-base").mkdir(parents=True, exist_ok=True)
                shutil.copy(d / f"{c['id']}.png", AQUI / "_codex" / f"{c['id']}-base" / "base.png")
    for q in quem:
        raw = AQUI / "_codex" / f"{q}-base" / "base.png"
        if raw.exists() and not (AQUI / q / "base.png").exists():
            tira_verde(raw, AQUI / q / "base.png"); print("ok base", q, flush=True)
    # 2) poses + mãos
    cenas, fundos, refs_raw = [], {}, {}
    for q in quem:
        raw = AQUI / "_codex" / f"{q}-base" / "base.png"
        if not raw.exists():
            print("SEM BASE", q, flush=True); continue
        for k, v in ELENCO[q]["poses"].items():
            if (AQUI / q / f"{k}.png").exists():
                continue
            p, f = pose_prompt(v)
            cenas.append({"id": f"{q}__{k}", "referencias": [str(raw)], "prompt": f"{est(q)} The character: {ELENCO[q]['desc']}. {p}{MANTER} {FUNDO[f]}"})
            fundos[f"{q}__{k}"] = f
        for k, p in MAOS.get(q, {}).get("itens", {}).items():
            if (AQUI / q / f"{k}.png").exists():
                continue
            cenas.append({"id": f"{q}__{k}", "referencias": [str(raw)], "prompt": f"{ESTILO_MAO_VETOR if MAOS[q].get('estilo') == 'vetor' else ESTILO_MAO} Skin and sleeve like the character in the reference: {MAOS[q]['pele']}. {p} {FUNDO['verde']}"})
            fundos[f"{q}__{k}"] = "verde"
    if cenas:
        d = roda(cenas, f"lote-{tag}-poses", paralelo, "")
        for c in cenas:
            q, k = c["id"].split("__")
            if (d / f"{c['id']}.png").exists():
                tira_verde(d / f"{c['id']}.png", AQUI / q / f"{k}.png", fundos[c["id"]]); print("ok", q, k, flush=True)
            else:
                print("FALHOU", q, k, flush=True)
    # 3) rostos (editando a imagem CRUA da pose)
    def cru(q, k):
        if k == "base":
            return AQUI / "_codex" / f"{q}-base" / "base.png"
        for pasta in sorted((AQUI / "_codex").glob(f"lote-*{q}*-poses")):
            if (pasta / f"{q}__{k}.png").exists():
                return pasta / f"{q}__{k}.png"
        return None
    cenas, fundos = [], {}
    for q in quem:
        todos = {**ELENCO[q].get("rostos", {}), **MAOS.get(q, {}).get("rostos", {})}
        for k, vars_ in todos.items():
            r = cru(q, k)
            if not r:
                print("SEM POSE CRUA", q, k, flush=True); continue
            itens = {v: ROSTOS[v] for v in vars_} if isinstance(vars_, list) else vars_
            pose = ELENCO[q]["poses"].get(k)
            f = pose_prompt(pose)[1] if pose is not None else "verde"
            for v, p in itens.items():
                if (AQUI / q / f"{k}-{v}.png").exists():
                    continue
                cenas.append({"id": f"{q}__{k}-{v}", "referencias": [str(r)], "prompt": f"Edit the attached image. {p} Keep the same solid flat background color as the attached image."})
                fundos[f"{q}__{k}-{v}"] = f
    if cenas:
        d = roda(cenas, f"lote-{tag}-rostos", paralelo, "")
        for c in cenas:
            q, k = c["id"].split("__")
            if (d / f"{c['id']}.png").exists():
                tira_verde(d / f"{c['id']}.png", AQUI / q / f"{k}.png", fundos[c["id"]]); print("ok", q, k, flush=True)
            else:
                print("FALHOU", q, k, flush=True)
    print("FIM LOTE", flush=True)


if __name__ == "__main__":
    main()
