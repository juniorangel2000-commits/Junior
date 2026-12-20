"""Adapta as malhas CC0 da Quaternius ao acabamento da edição Vila.

Uso: blender -b --python-exit-code 1 --python art/refine_animals.py --
      /pasta/com/Cow.glb/e/Horse.glb /destino
"""

from math import exp, sin
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector


CLIPS = {"Idle", "Walk", "Eating"}
PALETTES = {
    "Cow": {"Main": "#eee0bc", "Main_Light": "#efe2c0", "Muzzle": "#d9928f",
            "Hooves": "#58433b", "Horns": "#d6c59c"},
    "Horse": {"Main": "#a25834", "Main_Light": "#c57c48", "Main_Dark": "#82402e",
              "Muzzle": "#694537", "Hair": "#3c2a25", "Hooves": "#4c3b35"},
}


def linear_color(hex_color):
    rgb = [int(hex_color[i:i+2], 16)/255.0 for i in (1, 3, 5)]
    return tuple(c/12.92 if c <= 0.04045 else ((c+0.055)/1.055)**2.4 for c in rgb)


def mix(a, b, factor):
    return tuple(x+(y-x)*factor for x, y in zip(a, b))


def smooth(a, b, v):
    t = max(0.0, min(1.0, (v-a)/(b-a)))
    return t*t*(3-2*t)


def reshape(mesh, animal):
    """Trabalha no espaço de repouso para preservar os pesos e as animações."""
    to_world = mesh.matrix_world.copy()
    to_local = to_world.inverted()
    cow = animal == "Cow"
    for vertex in mesh.data.vertices:
        x, y, z = to_world @ vertex.co
        belly = exp(-((y+0.12)/2.08)**4 - ((z-2.93)/1.12)**4)
        cheek = exp(-((y+(4.03 if cow else 2.54))/0.88)**4 - ((z-3.89)/0.66)**4)
        x *= 1.0 + (0.12 if cow else 0.10)*belly + (0.18 if cow else 0.10)*cheek
        z -= (0.18 if cow else 0.10)*belly
        vertex.co = to_local @ Vector((x, y, z))


def round_silhouette(obj):
    mesh = obj.data
    weld = bmesh.new()
    weld.from_mesh(mesh)
    bmesh.ops.remove_doubles(weld, verts=list(weld.verts), dist=0.0000005)
    weld.to_mesh(mesh)
    weld.free()

    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    if mesh.has_custom_normals:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.tris_convert_to_quads(face_threshold=0.66, shape_threshold=0.72, materials=True)
    bpy.ops.object.mode_set(mode="OBJECT")
    smooth_modifier = obj.modifiers.new("Silhueta modelada", "SUBSURF")
    smooth_modifier.levels = 1
    smooth_modifier.render_levels = 1
    bpy.ops.object.modifier_move_to_index(modifier=smooth_modifier.name, index=0)
    bpy.ops.object.modifier_apply(modifier=smooth_modifier.name)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True


def paint_coat(obj, animal):
    palette = {key: linear_color(color) for key, color in PALETTES[animal].items()}
    palette.update(Eye_Black=linear_color("#271a16"), Eye_White=linear_color("#fff1d8"))
    points = obj.data.color_attributes.new("Coat", "FLOAT_COLOR", "CORNER")
    obj.data.color_attributes.active_color = points
    # As manchas são pintadas no espaço da malha e acompanham o rig.
    spots = [
        (-0.94, -1.34, 3.45, 0.63, 0.87, 0.57),
        (0.85, -0.88, 3.66, 0.66, 0.75, 0.65),
        (-0.76, 0.72, 3.30, 0.67, 0.92, 0.65),
        (0.86, 1.40, 3.20, 0.65, 0.72, 0.71),
        (-0.25, 2.20, 3.90, 0.73, 0.54, 0.53),
        (0.45, -3.43, 3.92, 0.55, 0.61, 0.58),
    ]
    russet = linear_color("#875038")
    cream = linear_color("#f7e7c5")
    for polygon in obj.data.polygons:
        original = obj.data.materials[polygon.material_index].name.split(".")[0]
        base = palette.get(original, cream)
        for index in polygon.loop_indices:
            vertex = obj.data.vertices[obj.data.loops[index].vertex_index]
            x, y, z = obj.matrix_world @ vertex.co
            value = base
            if animal == "Cow" and original in {"Main", "Main_Light"}:
                mottled = 0.13*sin(y*6+z*7) + 0.09*sin(x*12-y*9)
                distance = min(((x-a)/r)**2 + ((y-b)/s)**2 + ((z-c)/t)**2
                               for a,b,c,r,s,t in spots)
                value = mix(base, russet, 1.0-smooth(0.80, 1.06, distance+mottled))
            elif animal == "Horse" and original in {"Main", "Main_Light", "Main_Dark"}:
                blaze = (1-smooth(0.07,0.21,abs(x-0.026*sin(z*6))))*smooth(2.66,2.98,-y)*smooth(3.71,4.02,z)
                value = mix(base, cream, blaze)
            if original not in {"Eye_Black", "Eye_White"}:
                tint = 0.91 + 0.13*smooth(0.4,4.55,z)
                value = tuple(min(1.0, c*tint) for c in value)
            points.data[index].color = (*value, 1.0)

    # Um material fosco com pintura por vértice reduz as superfícies animadas.
    material = bpy.data.materials.new(f"Pelagem pintada — {animal}")
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Metallic"].default_value = 0.0
    shader.inputs["Roughness"].default_value = 0.79
    paint = material.node_tree.nodes.new("ShaderNodeVertexColor")
    paint.layer_name = points.name
    material.node_tree.links.new(paint.outputs["Color"], shader.inputs["Base Color"])
    obj.data.materials.clear()
    obj.data.materials.append(material)
    for polygon in obj.data.polygons:
        polygon.material_index = 0


def adapt(source, output):
    animal = source.stem
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(source), merge_vertices=True)
    armature = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
    mesh = next(o for o in bpy.context.scene.objects if o.type == "MESH" and
                any(m.type == "ARMATURE" for m in o.modifiers))
    bpy.ops.object.select_all(action="DESELECT")
    for track in list(armature.animation_data.nla_tracks):
        clip = track.strips[0].action.name.split("|")[-1].removesuffix("_AnimalArmature")
        if clip in CLIPS:
            track.name = clip
        else:
            armature.animation_data.nla_tracks.remove(track)
    assert {track.name for track in armature.animation_data.nla_tracks} == CLIPS
    reshape(mesh, animal)
    round_silhouette(mesh)
    paint_coat(mesh, animal)
    armature.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(output), export_format="GLB", use_selection=True,
        export_animation_mode="NLA_TRACKS", export_force_sampling=True,
        export_vertex_color="ACTIVE",
    )
    print(f"ANIMAL {animal}: {len(mesh.data.vertices)} vértices e {len(mesh.data.polygons)} faces")


def main():
    source, output = (Path(arg).resolve() for arg in sys.argv[sys.argv.index("--") + 1:])
    if source == output:
        raise ValueError("Preserve os GLB de origem em outra pasta")
    output.mkdir(parents=True, exist_ok=True)
    for animal in PALETTES:
        adapt(source / f"{animal}.glb", output / f"{animal}Rounded.glb")


if __name__ == "__main__":
    main()
