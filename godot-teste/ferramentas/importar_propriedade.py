#!/usr/bin/env python3
"""Propriedade igual à do jogo publicado (pedido do Junior: "melhor imitar a fazenda do jogo original").

Lê a Propriedade exportada por ferramentas/extrair_cenarios/extrair.cjs (área "property", com o
jogo rodando no navegador) e grava:
- cenarios/property/chao-*.webp: o chão desenhado pelo jogo (grama, mata, rio, lagoas, trilha);
- arte/cultivos/canteiros.png: os canteiros da V51 (16 formatos × 4 variações, seco e molhado);
- arte/objetos/*.png: a arte de cada objeto;
- dados/propriedade-v51.json e dados/propriedade.json: objetos (mesma posição, tamanho e
  profundidade do jogo) e o material de cada bloco, usado pelas regras (água, onde a enxada
  pode cavar). Os canteiros iniciais NÃO viram objeto: quem desenha é a horta do jogo.

  python3 -I godot-teste/ferramentas/importar_propriedade.py <pasta-exportada>/property
Depois: godot --headless --path godot-teste --script res://ferramentas/montar_propriedade.gd
"""
import json
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image

BASE = Path(__file__).resolve().parent.parent
T = 32


def main() -> None:
    src = Path(sys.argv[1])
    data = json.loads((src / "cenario.json").read_text())
    w, h = data["width"], data["height"]
    cols, rows = w // T, h // T

    # Chão desenhado pelo jogo, em blocos WebP.
    out_ground = BASE / "cenarios" / "property"
    if out_ground.exists():
        shutil.rmtree(out_ground)
    out_ground.mkdir(parents=True)
    ground = Image.new("RGB", (w, h))
    for t in data["ground"]:
        ground.paste(Image.open(src / t["file"]).convert("RGB"), (t["x"], t["y"]))
    chunks = []
    for t in data["ground"]:
        name = Path(t["file"]).with_suffix(".webp").name
        ground.crop((t["x"], t["y"], min(w, t["x"] + 1024), min(h, t["y"] + 1024))).save(out_ground / name, "WEBP", quality=90, method=6)
        chunks.append({"x": t["x"], "y": t["y"], "file": name})
    (out_ground / "chao.json").write_text(json.dumps({"width": w, "height": h, "ground": chunks, "grid": data["grid"]}, separators=(",", ":")))
    shutil.copy(src / "canteiros.png", BASE / "arte" / "cultivos" / "canteiros.png")

    # Material de cada bloco (regras): água pela grade do jogo; areia e trilha pela cor do chão;
    # mata (chão escuro) e grama pelo brilho.
    g = data["grid"]
    water = np.array([int(c) for c in g["water"]]).reshape(g["rows"], g["cols"])
    a = np.asarray(ground).astype(np.float32)
    tiles = []
    for ty in range(rows):
        row = []
        for tx in range(cols):
            wcell = water[ty * 2:(ty + 1) * 2, tx * 2:(tx + 1) * 2]
            block = a[ty * T + 4:(ty + 1) * T - 4, tx * T + 4:(tx + 1) * T - 4].reshape(-1, 3).mean(0)
            r, gg, b = block
            if (wcell > 0).sum() >= 2:
                row.append("water")
            elif r > gg * 0.92 and r > b * 1.25:
                row.append("sand" if r > 150 else "path-dry")
            elif gg < 95:
                row.append("forest")
            else:
                row.append("grass")
        tiles.append(row)

    # Objetos no formato do montador (posição = âncora; profundidade da V51).
    objs = []
    arts = set()
    for o in data["objs"]:
        if o["arte"].startswith("prepared-soil"):
            continue
        objs.append({"x": o["x"], "y": o["y"], "ox": o["ox"], "oy": o["oy"], "w": o["w"], "h": o["h"],
                     "flip": bool(o["flipX"]), "depth": o["depth"], "arte": o["arte"]})
        arts.add(o["arte"])
    for art in arts:
        shutil.copy(src / "arte" / art, BASE / "arte" / "objetos" / art)
    out = {"tiles": tiles, "objs": objs, "player": {"x": 816, "y": 592},
           "materiais": ["grass", "forest", "meadow", "path-dry", "path-wet", "soil", "sand", "moss", "water"]}
    for name in ("propriedade-v51.json", "propriedade.json"):
        (BASE / "dados" / name).write_text(json.dumps(out, ensure_ascii=False))
    from collections import Counter
    print("objetos:", len(objs), "artes:", len(arts), "materiais:", Counter(c for r in tiles for c in r))


if __name__ == "__main__":
    main()
