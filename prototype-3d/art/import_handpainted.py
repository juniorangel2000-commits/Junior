"""Converte as peças usadas do Handpainted 3D Farm Starter Kit para GLB.

Blender: blender -b --python art/import_handpainted.py -- /caminho/FarmKit1_Free
"""

from pathlib import Path
import sys

import bpy


MODELS = (
    "Fence_Long",
    "PlantingSpot_2",
    "PlantingSpot_2_Wet",
    "Carrot_Growing1",
    "Carrot_Crop1",
    "Pumpkin_small_leafy",
    "Handcart",
    "WateringCan",
    "Basket_full",
    "Pot1",
)


def main():
    source = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
    output = Path(__file__).resolve().parents[1] / "packs" / "handpainted"
    output.mkdir(parents=True, exist_ok=True)
    for name in MODELS:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.fbx(filepath=str(source / "FBX" / f"{name}.fbx"))
        for image in bpy.data.images:
            if image.source == "FILE":
                image.filepath = str(source / "Textures" / Path(image.filepath).name)
                image.reload()
                if image.size[0] == 0:
                    raise ValueError(f"Textura ausente: {image.filepath}")
        bpy.ops.export_scene.gltf(
            filepath=str(output / f"{name}.glb"),
            export_format="GLB",
            export_animations=False,
        )


if __name__ == "__main__":
    main()
