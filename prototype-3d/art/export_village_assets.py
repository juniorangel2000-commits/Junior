"""Exporta peças do FANTASTIC Village dentro de uma cópia local do projeto.

blender -b --disable-autoexec fantastic_village_pack_blend.blend \
    --python-exit-code 1 --python art/export_village_assets.py -- /copia/packs/fantastic-local
"""

from pathlib import Path
import sys

import bpy
import numpy as np


PIECES = {
    "house": "SM_BLD_body_v02_01",
    "foundation": "SM_BLD_base_v01_01",
    "door": "SM_BLD_door_v04_01",
    "window": "SM_BLD_window_v07_01",
    "chimney": "SM_BLD_chimney_v01_01",
    "shelter": "SM_PROP_market_v03_01",
    "market": "SM_PROP_market_v02_01",
    "outpost": "SM_BLD_body_v03_01",
    "well": "SM_PROP_well",
    "fence": "SM_PROP_fence_v03_02",
    "gate": "SM_PROP_fence_door",
    "bench": "SM_PROP_bench_01",
    "barrel": "SM_PROP_barrel_01",
    "lantern": "SM_PROP_lantern_01",
    "streetlamp": "SM_PROP_streetlamp_v02_01",
    "planter": "SM_PROP_PLANT_pot_v2_03",
    "hay": "SM_PROP_hay_02",
    "dock": "SM_PROP_walkway_wood",
    "tree": "SM_ENV_TREE_village_LOD0",
    "tree-edge": "SM_ENV_TREE_village_LOD1",
    "grass": "SM_ENV_PLANT_grass_village",
    "leaves": "SM_ENV_PLANT_leaf_village",
    "stone": "SM_PROP_stone_02",
    "pebble": "SM_PROP_stone_03",
    "firewood": "SM_PROP_firepit_woodpile",
}

ALPHA_MATERIALS = {"M_ENV_grass_village", "M_ENV_plants_village", "M_PROP_potplants"}


def prepare_materials():
    processed = set()
    for name in PIECES.values():
        obj = bpy.data.objects.get(name)
        if obj is None or obj.type != "MESH":
            raise ValueError(f"Malha ausente no pacote Blender: {name}")
        for mat in obj.data.materials:
            if not mat or not mat.use_nodes:
                continue
            nodes = mat.node_tree.nodes
            shader = next((node for node in nodes if node.type == "BSDF_PRINCIPLED"), None)
            for node in nodes:
                if node.type != "TEX_IMAGE" or node.image is None or node.image in processed:
                    continue
                image = node.image
                processed.add(image)
                width, height = image.size
                if max(width, height) > 1024:
                    scale = 1024 / max(width, height)
                    image.scale(round(width * scale), round(height * scale))
                    image.pack()
            if mat.name in ALPHA_MATERIALS and shader is not None:
                linked = shader.inputs["Base Color"].links
                if linked and linked[0].from_node.type == "TEX_IMAGE":
                    mat.node_tree.links.new(linked[0].from_node.outputs["Alpha"], shader.inputs["Alpha"])
                    mat.use_backface_culling = False
                    mat.surface_render_method = "DITHERED"


def configure_exported_materials(path):
    import json
    import struct

    raw = path.read_bytes()
    size = struct.unpack_from("<I", raw, 12)[0]
    doc = json.loads(raw[20:20 + size])
    changed = False
    for material in doc.get("materials", []):
        if material.get("name") in ALPHA_MATERIALS:
            material.update(alphaMode="MASK", alphaCutoff=0.44, doubleSided=True)
            changed = True
        emission = material.get("extensions", {}).get("KHR_materials_emissive_strength")
        if emission and material.get("name") == "M_CLR_yellow_E":
            emission["emissiveStrength"] = 0.28 if path.stem == "window" else 1.1
            changed = True
    if changed:
        data = json.dumps(doc, separators=(",", ":")).encode()
        data += b" " * (-len(data) % 4)
        binary = raw[20 + size:]
        header = struct.pack("<4sIIII", b"glTF", 2, 20 + len(data) + len(binary), len(data), 0x4E4F534A)
        path.write_bytes(header + data + binary)


def golden_roof(geometry):
    for index, original in enumerate(geometry.materials):
        if not original or "rooftiles" not in original.name:
            continue
        material = original.copy()
        material.name = "Telhas douradas da propriedade"
        geometry.materials[index] = material
        for node in material.node_tree.nodes:
            if node.type != "TEX_IMAGE" or not node.image or "rooftiles" not in node.image.name:
                continue
            source = node.image
            width, height = source.size
            rgba = np.empty(width * height * 4, dtype=np.float32)
            source.pixels.foreach_get(rgba)
            pixels = rgba.reshape((-1, 4))
            light = np.clip(pixels[:, :3] @ np.array([0.29, 0.58, 0.13]), 0.0, 1.0)
            pixels[:, :3] = np.clip(light[:, None] * [0.96, 0.74, 0.46] + [0.15, 0.09, 0.038], 0, 1)
            tint = bpy.data.images.new("Telhas douradas", width=width, height=height, alpha=True)
            tint.pixels.foreach_set(rgba)
            tint.update()
            tint.pack()
            node.image = tint


def main():
    output = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
    if output.name != "fantastic-local":
        raise ValueError("Use a pasta local packs/fantastic-local")
    output.mkdir(parents=True, exist_ok=True)
    prepare_materials()
    bpy.ops.object.select_all(action="DESELECT")
    for alias, name in PIECES.items():
        original = bpy.data.objects[name]
        # Aplicar a orientação de catálogo à malha e deixar o pivô na origem.
        geometry = original.data.copy()
        geometry.transform(original.matrix_world.to_3x3().to_4x4())
        if alias == "house":
            golden_roof(geometry)
        obj = bpy.data.objects.new(alias, geometry)
        bpy.context.scene.collection.objects.link(obj)
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        path = output / f"{alias}.glb"
        bpy.ops.export_scene.gltf(
            filepath=str(path), export_format="GLB",
            use_selection=True, export_animations=False,
        )
        configure_exported_materials(path)
        bpy.data.objects.remove(obj, do_unlink=True)


if __name__ == "__main__":
    main()
