"""Busca som de objeto no Freesound (só licença CC0 = uso comercial livre, sem crédito obrigatório)
e salva direto no acervo da Fábrica de Séries, pronto para o som2.py usar como fx("a:foley-<nome>").

Uso:
  python -I ferramentas/buscar_som.py <nome> "<busca em inglês>" [--opcoes 3] [--troca]
Exemplos:
  python -I ferramentas/buscar_som.py panela-tampa "pot lid"
  python -I ferramentas/buscar_som.py chuva-telhado "rain on roof" --opcoes 5

Salva:
  acervo/sons/foley-<nome>.mp3            -> o melhor resultado (não sobrescreve sem --troca)
  acervo/sons/_candidatos/<nome>-N.mp3    -> outras opções, para ouvir e trocar se quiser
  acervo/sons/creditos-freesound.json     -> de onde veio cada som (id, autor, licença)

Chave: arquivo %USERPROFILE%/.freesound-chave.txt (uma linha) ou variável FREESOUND_KEY.
Pegue a chave em https://freesound.org/apiv2/apply (precisa estar logado). NUNCA subir a chave pro GitHub.
"""
import argparse, json, os, pathlib, sys, time, urllib.parse, urllib.request

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SONS = RAIZ / "acervo" / "sons"
CAND = SONS / "_candidatos"
CRED = SONS / "creditos-freesound.json"
API = "https://freesound.org/apiv2/search/text/"


def chave():
    k = os.environ.get("FREESOUND_KEY", "").strip()
    arq = pathlib.Path.home() / ".freesound-chave.txt"
    if not k and arq.exists():
        k = arq.read_text(encoding="utf-8").strip()
    if not k:
        sys.exit("Sem chave do Freesound. Crie em https://freesound.org/apiv2/apply e salve em " + str(arq))
    return k


def pega(url, k):
    req = urllib.request.Request(url, headers={"Authorization": f"Token {k}", "User-Agent": "fabrica-de-series"})
    for t in range(3):
        try:
            return urllib.request.urlopen(req, timeout=60).read()
        except Exception as e:
            print("espera", e); time.sleep(5 * (t + 1))
    sys.exit("falhou " + url.split("?")[0])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("nome"); ap.add_argument("busca")
    ap.add_argument("--opcoes", type=int, default=3)
    ap.add_argument("--troca", action="store_true")
    ap.add_argument("--max-seg", type=float, default=12)
    a = ap.parse_args()
    k = chave()
    q = urllib.parse.urlencode({
        "query": a.busca,
        "filter": f'license:"Creative Commons 0" duration:[0.2 TO {a.max_seg}]',
        "sort": "rating_desc",
        "fields": "id,name,username,license,duration,previews,url",
        "page_size": max(a.opcoes, 1),
    })
    res = json.loads(pega(f"{API}?{q}", k)).get("results", [])
    if not res:
        sys.exit(f'Nada em CC0 para "{a.busca}". Tente outra palavra em inglês (ex.: "door knock", "footsteps wood").')
    CAND.mkdir(parents=True, exist_ok=True)
    cred = json.loads(CRED.read_text(encoding="utf-8")) if CRED.exists() else {}
    destino = SONS / f"foley-{a.nome}.mp3"
    for i, r in enumerate(res, 1):
        mp3 = pega(r["previews"]["preview-hq-mp3"], k)
        alvo = destino if (i == 1 and (a.troca or not destino.exists())) else CAND / f"{a.nome}-{i}.mp3"
        alvo.write_bytes(mp3)
        cred[alvo.name] = {"freesound_id": r["id"], "nome": r["name"], "autor": r["username"],
                           "licenca": r["license"], "link": r["url"], "busca": a.busca}
        print(f"{alvo.relative_to(RAIZ)}  ({r['duration']:.1f}s) {r['name']} — {r['username']}")
    CRED.write_text(json.dumps(cred, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f'\nNo som2.py use: fx("a:foley-{a.nome}")')


if __name__ == "__main__":
    main()
