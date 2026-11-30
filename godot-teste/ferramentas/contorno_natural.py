#!/usr/bin/env python3
"""Contorno natural das manchas de vegetação da Propriedade (pedido do Junior: "sem naturalidade").

Lê dados/propriedade-v51.json (mapa original) e grava dados/propriedade.json com o mesmo mapa,
mudando só a PINTURA do chão entre grama, campo e chão de mata: as bordas retas das manchas
(retângulos de dezenas de blocos) viram curvas, com recortes e ilhas, por um campo de distância
com ruído suave. Água, areia, caminhos, terra de plantio e todos os objetos ficam iguais; a
colisão não depende dessa pintura.
  python3 -I godot-teste/ferramentas/contorno_natural.py
Depois: godot --headless --path godot-teste --script res://ferramentas/montar_propriedade.gd
"""
import json
from pathlib import Path

import numpy as np
from scipy import ndimage as nd

BASE = Path(__file__).resolve().parent.parent
SRC = BASE / "dados" / "propriedade-v51.json"
DST = BASE / "dados" / "propriedade.json"
PLANTS = ("grass", "meadow", "forest")


def main() -> None:
    data = json.loads(SRC.read_text())
    tiles = np.array(data["tiles"])
    h, w = tiles.shape
    soft = np.isin(tiles, PLANTS)
    rng = np.random.default_rng(51)
    noise = nd.gaussian_filter(rng.standard_normal((h, w)), 3.2)
    noise /= np.abs(noise).max()
    noise_fine = nd.gaussian_filter(rng.standard_normal((h, w)), 1.2)
    noise_fine /= np.abs(noise_fine).max()
    out = tiles.copy()
    for mat in ("forest", "meadow"):
        inside = tiles == mat
        if not inside.any():
            continue
        # Distância com sinal à borda da mancha (positivo dentro), em blocos.
        d = nd.distance_transform_edt(inside) - nd.distance_transform_edt(~inside)
        field = d + noise * 6.5 + noise_fine * 1.4
        grow = (field > 0.5) & soft & (tiles != mat)
        shrink = (field <= 0.5) & inside
        # O que sai da mancha vira o vegetal vizinho mais comum (grama, na prática).
        out[grow] = mat
        if shrink.any():
            other = soft & ~inside
            idx = nd.distance_transform_edt(~other, return_distances=False, return_indices=True)
            out[shrink] = tiles[idx[0][shrink], idx[1][shrink]]
    changed = int((out != tiles).sum())
    data["tiles"] = out.tolist()
    DST.write_text(json.dumps(data, ensure_ascii=False))
    print(f"blocos repintados: {changed}")


if __name__ == "__main__":
    main()
