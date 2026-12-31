"""
The KORAPSYON title as solid 3D letters: bone faces, blood-red sides, the same
slant as the page titles. Exported 10 units wide, centred, standing on y = 0.

The font is Big Shoulders Black (SIL Open Font License, Google Fonts).

  Blender -b -P tools/blender/title.py -- --font BigShoulders-Black.ttf --out src/lib/assets/models/title.glb
"""

import math
import sys

import bpy
from mathutils import Matrix

argv = sys.argv[sys.argv.index("--") + 1 :]
opts = {argv[i].lstrip("-"): argv[i + 1] for i in range(0, len(argv), 2)}

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

curve = bpy.data.curves.new("title", "FONT")
curve.body = "KORAPSYON"
curve.font = bpy.data.fonts.load(opts["font"])
curve.space_character = 1.06
curve.resolution_u = 5
curve.extrude = 0.09
curve.bevel_depth = 0.008
curve.bevel_resolution = 1
text = bpy.data.objects.new("title", curve)
scene.collection.objects.link(text)
bpy.context.view_layer.objects.active = text
text.select_set(True)
bpy.ops.object.convert(target="MESH")
title = bpy.context.view_layer.objects.active
mesh = title.data

# Slant like the page titles, then stand the letters up so they face -Y (three's +Z).
slant = Matrix.Identity(4)
slant[0][1] = math.tan(math.radians(7))
mesh.transform(Matrix.Rotation(math.radians(90), 4, "X") @ slant)

xs = [v.co.x for v in mesh.vertices]
zs = [v.co.z for v in mesh.vertices]
scale = 10 / (max(xs) - min(xs))
mesh.transform(Matrix.Scale(scale, 4) @ Matrix.Translation((-(max(xs) + min(xs)) / 2, 0, -min(zs))))
mesh.update()


def material(name, color, roughness):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Roughness"].default_value = roughness
    return m


mesh.materials.clear()
mesh.materials.append(material("title_face", (0.81, 0.76, 0.65), 0.6))
mesh.materials.append(material("title_side", (0.58, 0.014, 0.023), 0.45))
for polygon in mesh.polygons:
    polygon.use_smooth = False
    polygon.material_index = 0 if abs(polygon.normal.y) > 0.9 else 1

bpy.ops.export_scene.gltf(filepath=opts["out"], export_format="GLB", export_yup=True)
print("EXPORTED height/width", round((max(zs) - min(zs)) * scale / 10, 3), "triangles", sum(len(p.vertices) - 2 for p in mesh.polygons))
