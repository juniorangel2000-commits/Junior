"""Adapta três movimentos do KayKit Adventurers 2.0 Free aos pivôs da fazendeira.

Uso: python adapt_kaykit_motion.py /caminho/para/Rig_Medium
Dependências da ferramenta: NumPy e SciPy. O jogo usa somente as curvas geradas.
"""

import argparse
import json
from pathlib import Path
import struct

import numpy as np
from scipy.spatial.transform import Rotation, Slerp


def read_glb(path):
    raw = path.read_bytes()
    length = struct.unpack_from("<I", raw, 12)[0]
    return json.loads(raw[20:20 + length]), raw[28 + length:]


def accessor_float(model, binary, index, components):
    accessor = model["accessors"][index]
    view = model["bufferViews"][accessor["bufferView"]]
    assert accessor["componentType"] == 5126
    offset = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    stride = view.get("byteStride", 4 * components)
    return np.ndarray((accessor["count"], components), dtype="<f4", buffer=binary,
                      offset=offset, strides=(stride, 4))


def adapt(path, clip):
    model, binary = read_glb(path)
    animation = next(a for a in model["animations"] if a["name"] == clip)
    nodes = model["nodes"]
    parents = {child: i for i, node in enumerate(nodes) for child in node.get("children", [])}
    named = {node["name"]: i for i, node in enumerate(nodes) if "name" in node}
    duration = max(float(accessor_float(model, binary, sample["input"], 1)[-1, 0])
                   for sample in animation["samplers"])
    count = max(2, round(duration * 20))
    times = np.linspace(0, duration, count + 1)
    rotations = {}
    translations = {}
    for channel in animation["channels"]:
        target = channel["target"]
        sample = animation["samplers"][channel["sampler"]]
        key_times = accessor_float(model, binary, sample["input"], 1)[:, 0]
        path_name = target["path"]
        if path_name == "rotation":
            values = accessor_float(model, binary, sample["output"], 4)
            rotation = Rotation.from_quat(values)
            if len(key_times) > 1:
                rotation = Slerp(key_times, rotation)(np.clip(times, key_times[0], key_times[-1]))
            rotations[target["node"]] = rotation.as_matrix()
        elif path_name == "translation":
            values = accessor_float(model, binary, sample["output"], 3)
            translations[target["node"]] = np.column_stack([
                np.interp(times, key_times, values[:, axis]) for axis in range(3)
            ])

    world = {}

    def transform(index):
        if index not in world:
            node = nodes[index]
            local = np.broadcast_to(np.eye(4), (len(times), 4, 4)).copy()
            local[:, :3, :3] = rotations.get(
                index, Rotation.from_quat(node.get("rotation", [0, 0, 0, 1])).as_matrix()
            ) * np.array(node.get("scale", [1, 1, 1]))
            local[:, :3, 3] = translations.get(index, node.get("translation", [0, 0, 0]))
            world[index] = transform(parents[index]) @ local if index in parents else local
        return world[index]

    def pitch(start, end):
        vec = transform(named[end])[:, :3, 3] - transform(named[start])[:, :3, 3]
        return np.arctan2(-vec[:, 2], -vec[:, 1])

    tracks = {}
    for side in ("L", "R"):
        source = side.lower()
        for upper, lower, tip, target_a, target_b in [
            ("upperleg", "lowerleg", "foot", "Leg", "Knee"),
            ("upperarm", "lowerarm", "hand", "Arm", "Elbow"),
        ]:
            upper_pitch = pitch(f"{upper}.{source}", f"{lower}.{source}")
            lower_pitch = pitch(f"{lower}.{source}", f"{tip}.{source}")
            hinge = (lower_pitch - upper_pitch + np.pi) % (2 * np.pi) - np.pi
            # O rig original tem pernas mais alongadas e braços relaxados.
            if clip == "Idle_A":
                upper_pitch *= 0.24
                hinge *= 0.24
            elif target_a == "Arm":
                upper_pitch = (np.unwrap(upper_pitch) - np.median(upper_pitch)) * 0.66
                hinge *= 0.43
            else:
                upper_pitch *= 0.68
                hinge *= 0.66
            tracks[f"{target_a}_{side}"] = np.round(np.clip(upper_pitch, -0.9, 0.9), 4).tolist()
            tracks[f"{target_b}_{side}"] = np.round(np.clip(hinge, -1.15, 1.15), 4).tolist()

    return {"duration": round(duration, 5), "tracks": tracks}


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("source", type=Path)
    folder = args.parse_args().source
    output = {
        "idle": adapt(folder / "Rig_Medium_General.glb", "Idle_A"),
        "walk": adapt(folder / "Rig_Medium_MovementBasic.glb", "Walking_A"),
        "run": adapt(folder / "Rig_Medium_MovementBasic.glb", "Running_A"),
    }
    lines = ["extends RefCounted", "", "# Gerado por adapt_kaykit_motion.py.", "const CLIPS := {"]
    for label, clip in output.items():
        lines.extend([
            f'\t"{label}": {{',
            f'\t\t"duration": {clip["duration"]},',
            '\t\t"tracks": {',
        ])
        for joint, samples in clip["tracks"].items():
            lines.append(f'\t\t\t"{joint}": {json.dumps(samples)},')
        lines.extend(["\t\t},", "\t},"])
    lines.extend(["}", ""])
    Path(__file__).with_name("farm_motion_curves.gd").write_text(
        "\n".join(lines), encoding="utf-8"
    )


if __name__ == "__main__":
    main()
