"""Gera o abrigo original do cercado, com palha e madeira do After Rain."""

from pathlib import Path
from random import Random
from math import cos, pi, sin

import bpy
from mathutils import Quaternion, Vector


ROOT = Path(__file__).resolve().parents[1]
RNG = Random(218)


def material(name, color, texture=None):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Roughness"].default_value = 0.94
    if texture:
        image = mat.node_tree.nodes.new("ShaderNodeTexImage")
        image.image = bpy.data.images.load(str(ROOT / "textures" / texture))
        mat.node_tree.links.new(image.outputs["Color"], shader.inputs["Base Color"])
    return mat


def mesh(name, vertices, faces, uv, mat, smooth=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    layer = data.uv_layers.new()
    for loop in data.loops:
        layer.data[loop.index].uv = uv[loop.vertex_index]
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    data.materials.append(mat)
    for face in data.polygons:
        face.use_smooth = smooth
    return obj


def timber(name, points, radii, mat):
    vertices, uv = [], []
    sides = 8
    for i, (point, radius) in enumerate(zip(points, radii)):
        before = Vector(points[max(0, i - 1)])
        after = Vector(points[min(len(points) - 1, i + 1)])
        direction = (after - before).normalized()
        basis = Quaternion(Vector((0, 0, 1)).rotation_difference(direction))
        for k in range(sides):
            angle = (k + 0.5) * 2 * pi / sides
            vertices.append(Vector(point) + basis @ Vector((radius * cos(angle), radius * sin(angle), 0)))
            uv.append((0.12 + 0.65 * k / sides, 0.16 + 0.7 * i / (len(points) - 1)))
    faces = [tuple(reversed(range(sides)))]
    for ring in range(len(points) - 1):
        for k in range(sides):
            a = ring * sides + k
            b = ring * sides + (k + 1) % sides
            faces.append((a, b, b+sides, a+sides))
    last = (len(points) - 1) * sides
    faces.append(tuple(range(last, last+sides)))
    return mesh(name, vertices, faces, uv, mat, True)


def roof_height(x, slope):
    return 2.73 - 0.72 * slope - 0.24 * slope**2 + 0.09 * (x / 1.8)**2 + 0.035 * sin(x * 2.1)


def thatch(mat):
    vertices, faces, uv = [], [], []
    for side in (-1, 1):
        for row in range(6):
            low = max(0, (row - 0.09) / 6)
            high = (row + 1) / 6
            div = [-1.85] + [
                -1.85 + i * 3.7 / 13 + (0.085 if row % 2 else 0) + RNG.uniform(-0.034, 0.034)
                for i in range(1, 13)
            ] + [1.85]
            for left, right in zip(div, div[1:]):
                start = len(vertices)
                u0 = RNG.uniform(0, 0.68)
                for j in range(3):
                    slope = low + (high - low) * j / 2.0
                    for k in range(4):
                        t = k / 3.0
                        x = left + (right - left) * t
                        edge = (0.028 * t * (1 - t) + RNG.uniform(-0.012, 0.012)) if j == 2 else 0
                        crown = 0.05 * sin(t * pi) * sin(j * pi / 2)
                        y = side * (1.37 * slope + edge)
                        z = roof_height(x, slope) + crown + 0.055 * (j / 2.0)**3
                        vertices.append((x, y, z))
                        uv.append((u0 + 0.29 * t, 0.93 - 0.88 * j / 2.0))
                for j in range(2):
                    for k in range(3):
                        a = start + j * 4 + k
                        face = (a, a + 1, a + 5, a + 4)
                        faces.append(face if side > 0 else face[::-1])
    mesh("Cursos de palha curvos", vertices, faces, uv, mat, True)
    timber("Cumeeira de palha", [(x, 0, roof_height(x, 0) + 0.018) for x in (-1.87, -0.9, 0, 0.9, 1.87)],
           [0.09, 0.11, 0.105, 0.11, 0.09], mat)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    wood = material("Madeira pintada do After Rain", (0.39, 0.24, 0.14), "wood.png")
    straw = material("Palha pintada do After Rain", (0.70, 0.48, 0.21), "straw.png")
    stone = material("Pedra das sapatas", (0.38, 0.37, 0.30), "cottage-stone.png")

    for x in (-1.40, 1.40):
        for y in (-0.91, 0.93):
            timber("Pilar talhado", [(x, y, 0.12), (x*1.02, y, 0.68), (x*0.99, y+0.03, 1.35), (x, y, 1.94)],
                   [0.115, 0.104, 0.087, 0.101], wood)
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1, location=(x,y,0.12))
            foot = bpy.context.object
            foot.name = "Sapata arredondada"
            foot.scale = (0.23, 0.19, 0.16)
            foot.data.materials.append(stone)
            # As pedras usam UVs esféricas para manter a pintura visível.
            for polygon in foot.data.polygons:
                polygon.use_smooth = True

    for y in (-0.91, 0.93):
        timber("Travessa arqueada", [(-1.50,y,1.86),(-0.85,y,2.03),(0,y,2.09),(0.85,y,2.03),(1.50,y,1.86)],
               [0.105,0.110,0.107,0.110,0.105], wood)
    for x in (-1.39, 1.39):
        timber("Viga lateral", [(x,-1.20,1.84),(x,-0.52,1.93),(x,0.58,1.93),(x,1.20,1.84)],
               [0.09,0.108,0.108,0.09], wood)
        for side in (-1, 1):
            timber("Mão-francesa", [(x,side*0.92,1.10),(x,side*0.78,1.46),(x,side*0.52,1.88)],
                   [0.058,0.061,0.073], wood)
    for level in range(5):
        z = 0.40 + level * 0.224
        timber("Revestimento traseiro", [(-1.42,0.97,z),(-0.5,0.99,z+0.023),(0.52,0.97,z-0.014),(1.42,0.98,z)],
               [0.104,0.116,0.111,0.108], wood)
        for x in (-1.40, 1.40):
            timber("Revestimento lateral", [(x,0.98,z),(x+0.015,0.52,z+0.014),(x,0.11,z-0.013)],
                   [0.106,0.111,0.104], wood)
    thatch(straw)
    bpy.ops.export_scene.gltf(filepath=str(ROOT / "art" / "paddock-shelter.glb"), export_format="GLB")


if __name__ == "__main__":
    main()
