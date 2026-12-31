"""
Malacañang Palace at night, in a storm. Builds the scene from scratch and renders
one plate for the title screen.

Run headless:
  Blender -b -P tools/blender/palace.py -- --mode night --out /tmp/night.png --width 2560 --samples 128

Modes:
  night  the storm plate (no searchlight: the browser sweeps it)
  flash  the same frame lit by lightning
  day    an overcast morning, for Day phases
  data   R = nearness, G = water, B = the red window. Used for parallax and effects.
  meta   prints screen positions of the boat lamp, red window and facade as JSON
  export the palace and its riverside wall only, as a .glb for the live three.js scene

Export:
  Blender -b -P tools/blender/palace.py -- --mode export --out src/lib/assets/models/malacanang.glb
"""

import bpy
import bmesh
import json
import math
import random
import sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
opts = {"mode": "night", "out": "/tmp/palace.png", "width": "1280", "samples": "64", "aspect": "16:9"}
for i in range(0, len(argv), 2):
    opts[argv[i].lstrip("-")] = argv[i + 1]
MODE = opts["mode"]
W = int(opts["width"])
aw, ah = (int(v) for v in opts["aspect"].split(":"))
H = round(W * ah / aw)
PORTRAIT = ah > aw

import time as _time
_T0 = _time.time()
random.seed(197)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

EXPORT = MODE == "export"
NIGHT = MODE in ("night", "flash", "meta", "data", "export")
DAY = MODE == "day"

# --------------------------------------------------------------------------- materials


def node_mat(name):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except AttributeError:
        pass
    return m, m.node_tree.nodes, m.node_tree.links


def principled(name, color, rough=0.6, metal=0.0, emit=None, strength=0.0, bump=0.0, bump_scale=4.0, grime=0.0, spec=0.5):
    m, n, l = node_mat(name)
    p = n["Principled BSDF"]
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    p.inputs["Specular IOR Level"].default_value = spec
    if EXPORT:
        p.inputs["Base Color"].default_value = (*color, 1)
        if emit is not None:
            p.inputs["Emission Color"].default_value = (*emit, 1)
            p.inputs["Emission Strength"].default_value = 1.0 if strength > 0 else 0.0
        return m
    base = n.new("ShaderNodeRGB")
    base.outputs[0].default_value = (*color, 1)
    col_out = base.outputs[0]
    if grime > 0:
        # Vertical rain stains: noise stretched along Z darkens the plaster in streaks.
        tc = n.new("ShaderNodeTexCoord")
        mp = n.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (0.9, 0.9, 0.3)
        nz = n.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = 2.5
        nz.inputs["Detail"].default_value = 6
        ramp = n.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.35
        ramp.color_ramp.elements[1].position = 0.7
        mix = n.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        l.new(tc.outputs["Object"], mp.inputs["Vector"])
        l.new(mp.outputs["Vector"], nz.inputs["Vector"])
        l.new(nz.outputs["Fac"], ramp.inputs["Fac"])
        dark = n.new("ShaderNodeMix")
        dark.data_type = "RGBA"
        dark.inputs["A"].default_value = (0.62, 0.62, 0.58, 1)
        dark.inputs["B"].default_value = (1, 1, 1, 1)
        l.new(ramp.outputs["Color"], dark.inputs["Factor"])
        mix.inputs["Factor"].default_value = grime
        l.new(base.outputs[0], mix.inputs["A"])
        l.new(dark.outputs["Result"], mix.inputs["B"])
        col_out = mix.outputs["Result"]
        # Wet patches are glossier.
        rr = n.new("ShaderNodeMapRange")
        rr.inputs["To Min"].default_value = rough * 0.55
        rr.inputs["To Max"].default_value = rough
        l.new(nz.outputs["Fac"], rr.inputs["Value"])
        l.new(rr.outputs["Result"], p.inputs["Roughness"])
    l.new(col_out, p.inputs["Base Color"])
    if bump > 0:
        tc2 = n.new("ShaderNodeTexCoord")
        nz2 = n.new("ShaderNodeTexNoise")
        nz2.inputs["Scale"].default_value = bump_scale
        nz2.inputs["Detail"].default_value = 8
        b = n.new("ShaderNodeBump")
        b.inputs["Strength"].default_value = bump
        l.new(tc2.outputs["Object"], nz2.inputs["Vector"])
        l.new(nz2.outputs["Fac"], b.inputs["Height"])
        l.new(b.outputs["Normal"], p.inputs["Normal"])
    if emit is not None:
        p.inputs["Emission Color"].default_value = (*emit, 1)
        p.inputs["Emission Strength"].default_value = strength
    return m


def emission(name, color, strength):
    if EXPORT:
        return principled(name, (0.02, 0.02, 0.02), rough=0.4, emit=color, strength=1)
    m, n, l = node_mat(name)
    n.remove(n["Principled BSDF"])
    e = n.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*color, 1)
    e.inputs["Strength"].default_value = strength
    l.new(e.outputs[0], n["Material Output"].inputs["Surface"])
    return m


def capiz(name, glow, strength):
    """Sliding capiz shell windows: a grid of small translucent panes."""
    if EXPORT:
        return principled(name, (0.05, 0.05, 0.05), rough=0.25, emit=glow, strength=strength)
    m, n, l = node_mat(name)
    p = n["Principled BSDF"]
    tc = n.new("ShaderNodeTexCoord")
    br = n.new("ShaderNodeTexBrick")
    br.offset = 0.0
    br.inputs["Scale"].default_value = 9.0
    br.inputs["Mortar Size"].default_value = 0.06
    br.inputs["Brick Width"].default_value = 0.5
    br.inputs["Row Height"].default_value = 0.5
    br.inputs["Color1"].default_value = (*glow, 1)
    br.inputs["Color2"].default_value = (*[c * 0.8 for c in glow], 1)
    br.inputs["Mortar"].default_value = (0.02, 0.018, 0.015, 1)
    l.new(tc.outputs["Object"], br.inputs["Vector"])
    p.inputs["Base Color"].default_value = (0.05, 0.05, 0.05, 1)
    p.inputs["Roughness"].default_value = 0.25
    l.new(br.outputs["Color"], p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = strength
    return m


lit = 0.0 if DAY else 1.0
if EXPORT:
    lit = 1.0
M = {
    "plaster": principled("plaster", (0.62, 0.62, 0.58), rough=0.7, bump=0.12, bump_scale=6, grime=0.85),
    "trim": principled("trim", (0.74, 0.73, 0.68), rough=0.55, bump=0.05, grime=0.5),
    "roof": principled("roof", (0.26, 0.055, 0.045), rough=0.3, bump=0.25, bump_scale=14),
    "dark": principled("dark", (0.006, 0.006, 0.006), rough=1.0),
    "iron": principled("iron", (0.012, 0.012, 0.012), rough=0.45, metal=0.8),
    "stone": principled("stone", (0.22, 0.225, 0.22), rough=0.55, bump=0.3, bump_scale=3, grime=0.6),
    "grass": principled("grass", (0.018, 0.03, 0.02), rough=0.85),
    "path": principled("path", (0.12, 0.12, 0.12), rough=0.25),
    "trunk": principled("trunk", (0.06, 0.05, 0.045), rough=0.9, bump=0.4, bump_scale=20),
    "leaf": principled("leaf", (0.02, 0.04, 0.025), rough=0.6),
    "tree": principled("tree", (0.012, 0.022, 0.015), rough=0.9),
    "hull": principled("hull", (0.03, 0.035, 0.04), rough=0.4, metal=0.3),
    "capiz_off": capiz("capiz_off", (0.3, 0.28, 0.24), 0.0),
    "capiz_cool": capiz("capiz_cool", (0.75, 0.86, 0.8), 2.2 * lit),
    "capiz_warm": capiz("capiz_warm", (1.0, 0.72, 0.5), 1.6 * lit),
    "red": emission("red", (1.0, 0.04, 0.03), 26 * lit),
    "lamp": emission("lamp", (1.0, 0.86, 0.74), 30 * lit),
    "boatlamp": emission("boatlamp", (0.9, 0.95, 1.0), 400 * lit),
    "city": principled("city", (0.02, 0.02, 0.022), rough=0.9),
}

# --------------------------------------------------------------------------- geometry helpers

ALL = []


def mesh_obj(name, verts, faces, mat):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    if mat:
        ob.data.materials.append(mat)
    ob["cat"] = name.split(":")[0]
    ALL.append(ob)
    return ob


def box(name, x0, x1, y0, y1, z0, z1, mat):
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return mesh_obj(name, v, f, mat)


def bevel(ob, width=0.06, segs=2):
    md = ob.modifiers.new("bevel", "BEVEL")
    md.width = width
    md.segments = segs
    md.limit_method = "ANGLE"
    return ob


def hip_roof(name, x0, x1, y0, y1, z0, h, mat, overhang=1.0):
    x0, x1, y0, y1 = x0 - overhang, x1 + overhang, y0 - overhang, y1 + overhang
    d = (y1 - y0) / 2
    cy = (y0 + y1) / 2
    rx0, rx1 = x0 + d, x1 - d
    if rx1 < rx0:
        rx0 = rx1 = (x0 + x1) / 2
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (rx0, cy, z0 + h), (rx1, cy, z0 + h)]
    f = [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4), (0, 3, 2, 1)]
    ob = mesh_obj(name, v, f, mat)
    # Eave fascia so the roof has thickness at the edge.
    box("trim:fascia", x0, x1, y0, y0 + 0.25, z0 - 0.35, z0, M["trim"])
    return ob


def pyramid(name, cx, cy, half, z0, h, mat):
    v = [(cx - half, cy - half, z0), (cx + half, cy - half, z0), (cx + half, cy + half, z0), (cx - half, cy + half, z0), (cx, cy, z0 + h)]
    f = [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (0, 3, 2, 1)]
    return mesh_obj(name, v, f, mat)


def cyl(name, x, y, z0, z1, r, mat, verts=12):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r, depth=z1 - z0)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    ob.location = (x, y, (z0 + z1) / 2)
    scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    ob["cat"] = name.split(":")[0]
    ALL.append(ob)
    return ob


def sphere(name, x, y, z, r, mat, sub=2):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    ob.location = (x, y, z)
    scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    ob["cat"] = name.split(":")[0]
    ALL.append(ob)
    return ob


def arch_panel(name, cx, y, z0, w, h, mat, thick=0.08):
    """A flat window pane with a round top: a rectangle plus a semicircle."""
    r = w / 2
    zs = z0 + h - r
    pts = [(cx - r, z0), (cx + r, z0)]
    for i in range(13):
        a = math.pi * i / 12
        pts.append((cx + r * math.cos(a), zs + r * math.sin(a)))
    verts = [(x, y, z) for x, z in pts] + [(x, y + thick, z) for x, z in pts]
    n = len(pts)
    # The outline runs counter-clockwise seen from the front, so the front face
    # points at the river and the prism is closed with outward normals.
    faces = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((n + i, n + j, j, i))
    return mesh_obj(name, verts, faces, mat)


def arch_cutter(cx, y0, y1, z0, w, h):
    return [arch_panel("cut", cx, y0, z0, w, h, None, thick=y1 - y0)]


def subtract(target, cutters):
    bpy.ops.object.select_all(action="DESELECT")
    for c in cutters:
        c.select_set(True)
    bpy.context.view_layer.objects.active = cutters[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    md = target.modifiers.new("cut", "BOOLEAN")
    md.operation = "DIFFERENCE"
    md.object = joined
    md.solver = "EXACT"
    md.use_self = True
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.modifier_apply(modifier="cut")
    ALL.remove(joined) if joined in ALL else None
    for c in cutters:
        if c in ALL:
            ALL.remove(c)
    bpy.data.objects.remove(joined, do_unlink=True)


# --------------------------------------------------------------------------- the palace

FRONT = -9.0  # facade plane of the main block (faces -Y, toward the river)
L0, L1 = -46.0, 46.0
G_TOP = 5.4  # ground floor top
U_TOP = 12.2  # upper floor top

red_window = Vector((0, 0, 0))


def facade_bay(x0, x1, front, z_ground, z_mid, z_top, bay, lit_bias, center=False):
    """One run of facade: rusticated ground floor with square windows, arched upper floor."""
    global red_window
    wall = box("wall:g", x0, x1, front, front + 0.8, z_ground, z_mid, M["plaster"])
    upper = box("wall:u", x0, x1, front, front + 0.8, z_mid + 0.45, z_top, M["plaster"])
    box("body:core", x0 + 0.2, x1 - 0.2, front + 0.8, front + 17, z_ground, z_top, M["dark"])
    n = max(1, int((x1 - x0) // bay))
    pad = ((x1 - x0) - n * bay) / 2
    gcut, ucut, panes = [], [], []
    for i in range(n):
        cx = x0 + pad + bay * (i + 0.5)
        # ground floor windows
        gw, gh, gz = 1.5, 2.6, z_ground + 1.3
        gcut.append(box("cut", cx - gw / 2, cx + gw / 2, front - 0.2, front + 1.0, gz, gz + gh, None))
        roll = random.random()
        gm = M["capiz_cool"] if roll < 0.12 * lit_bias else (M["capiz_warm"] if roll < 0.2 * lit_bias else M["dark"])
        box("glass:g", cx - gw / 2, cx + gw / 2, front + 0.55, front + 0.62, gz, gz + gh, gm)
        box("trim:gsill", cx - gw / 2 - 0.2, cx + gw / 2 + 0.2, front - 0.18, front + 0.1, gz - 0.25, gz, M["trim"])
        box("trim:ghead", cx - gw / 2 - 0.15, cx + gw / 2 + 0.15, front - 0.12, front + 0.1, gz + gh, gz + gh + 0.3, M["trim"])
        for k in range(4):  # iron grille
            gx = cx - gw / 2 + gw * (k + 1) / 5
            cyl("iron:bar", gx, front + 0.3, gz, gz + gh, 0.025, M["iron"], 6)
        # upper arches
        uw, uh, uz = 2.3, 4.6, z_mid + 0.9
        ucut += arch_cutter(cx, front - 0.2, front + 1.0, uz, uw, uh)
        is_red = center and i == n // 2
        roll = random.random()
        if is_red:
            um = M["red"]
            red_window = Vector((cx, front + 0.5, uz + uh / 2))
        elif roll < 0.16 * lit_bias:
            um = M["capiz_cool"]
        elif roll < 0.28 * lit_bias:
            um = M["capiz_warm"]
        else:
            um = M["capiz_off"]
        panes.append(arch_panel("glass:u", cx, front + 0.6, uz, uw, uh, um))
        if is_red:
            # Someone stands in the red window, watching the river.
            box("dark:figure", cx - 0.28, cx + 0.28, front + 0.45, front + 0.55, uz, uz + 1.75, M["dark"])
            sphere("dark:head", cx, front + 0.5, uz + 1.98, 0.2, M["dark"])
            pl = bpy.data.lights.new("redlight", "POINT")
            pl.energy = 900 * lit
            pl.color = (1.0, 0.08, 0.05)
            pl.shadow_soft_size = 0.6
            lo = bpy.data.objects.new("redlight", pl)
            lo.location = (cx, front + 2.5, uz + 2.2)
            scene.collection.objects.link(lo)
        # balcony railing in each arch
        box("iron:rail", cx - uw / 2, cx + uw / 2, front - 0.1, front + 0.0, uz + 1.05, uz + 1.12, M["iron"])
        for k in range(9):
            rx = cx - uw / 2 + uw * (k + 0.5) / 9
            cyl("iron:baluster", rx, front - 0.05, uz, uz + 1.05, 0.03, M["iron"], 6)
        # keystone and pilasters
        box("trim:key", cx - 0.25, cx + 0.25, front - 0.15, front, uz + uh - 0.15, uz + uh + 0.45, M["trim"])
        px = cx + bay / 2
        if i < n - 1:
            box("trim:pilaster", px - 0.3, px + 0.3, front - 0.22, front, z_mid + 0.45, z_top, M["trim"])
    subtract(wall, gcut)
    subtract(upper, ucut)
    bevel(wall, 0.04)
    # belt course between floors and cornice on top, with dentils
    box("trim:belt", x0 - 0.1, x1 + 0.1, front - 0.35, front + 0.8, z_mid, z_mid + 0.45, M["trim"])
    box("trim:cornice", x0 - 0.3, x1 + 0.3, front - 0.6, front + 0.8, z_top, z_top + 0.35, M["trim"])
    box("trim:cornice2", x0 - 0.15, x1 + 0.15, front - 0.4, front + 0.8, z_top - 0.3, z_top, M["trim"])
    d = x0 + 0.2
    while d < x1 - 0.2:
        box("trim:dentil", d, d + 0.18, front - 0.32, front, z_top - 0.55, z_top - 0.3, M["trim"])
        d += 0.45
    box("stone:plinth", x0 - 0.1, x1 + 0.1, front - 0.25, front + 0.8, z_ground - 0.2, z_ground + 0.7, M["stone"])


def finial(x, y, z, s=1.0):
    cyl("trim:finpost", x, y, z, z + 0.9 * s, 0.12 * s, M["trim"], 10)
    sphere("trim:finball", x, y, z + 1.1 * s, 0.28 * s, M["trim"])
    cyl("trim:finspike", x, y, z + 1.3 * s, z + 1.9 * s, 0.05 * s, M["iron"], 6)


# Main wings, left and right of the central pavilion.
facade_bay(L0 + 9, -8.5, FRONT, 0, G_TOP, U_TOP, 4.4, 1.0)
facade_bay(8.5, L1 - 9, FRONT, 0, G_TOP, U_TOP, 4.4, 1.2)
hip_roof("roof:main", L0 + 6, L1 - 6, FRONT + 0.2, FRONT + 17, U_TOP + 0.35, 5.2, M["roof"], overhang=1.4)

# Corner pavilions: a little taller and stepped forward, with pyramid roofs.
for side in (-1, 1):
    cx = side * (L1 - 4.5)
    x0, x1 = cx - 4.5, cx + 4.5
    facade_bay(x0, x1, FRONT - 1.6, 0, G_TOP, U_TOP + 1.4, 4.4, 1.4)
    box("wall:side", x0, x1, FRONT - 1.6, FRONT + 17, 0, U_TOP + 1.4, M["plaster"])
    pyramid("roof:corner", cx, FRONT + 5.5, 6.2, U_TOP + 1.75, 6.5, M["roof"])
    box("trim:fasciac", x0 - 1.5, x1 + 1.5, FRONT - 3.2, FRONT - 2.95, U_TOP + 1.4, U_TOP + 1.75, M["trim"])
    for fx in (x0, x1):
        finial(fx, FRONT - 2.0, U_TOP + 1.75, 0.9)

# Central pavilion: the entrance, the red window, a pediment and the crest.
CF = FRONT - 3.2
facade_bay(-8.5, 8.5, CF, 0, G_TOP, U_TOP + 2.2, 5.6, 1.6, center=True)
box("wall:cside", -8.5, 8.5, CF + 0.8, FRONT + 0.5, 0, U_TOP + 2.2, M["plaster"])
pz = U_TOP + 2.55
ped = mesh_obj(
    "trim:pediment",
    [(-8.9, CF - 0.6, pz), (8.9, CF - 0.6, pz), (0, CF - 0.6, pz + 4.2), (-8.9, CF + 6, pz), (8.9, CF + 6, pz), (0, CF + 6, pz + 4.2)],
    [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)],
    M["trim"],
)
inner = mesh_obj(
    "plaster:tympanum",
    [(-7.2, CF - 0.7, pz + 0.5), (7.2, CF - 0.7, pz + 0.5), (0, CF - 0.7, pz + 3.3)],
    [(0, 1, 2)],
    M["plaster"],
)
hip_roof("roof:center", -8.5, 8.5, CF + 6, FRONT + 14, pz, 4.2, M["roof"], overhang=0.6)
# The seal on the pediment: a ring with a dark centre.
seal = bpy.data.meshes.new("trim:seal")
bm = bmesh.new()
bmesh.ops.create_circle(bm, cap_ends=True, segments=32, radius=0.95)
bm.to_mesh(seal)
bm.free()
so = bpy.data.objects.new("trim:seal", seal)
so.location = (0, CF - 0.75, pz + 1.55)
so.rotation_euler = (math.pi / 2, 0, 0)
so.data.materials.append(M["trim"])
scene.collection.objects.link(so)
ALL.append(so)
tor = bpy.data.meshes.new("trim:ring")
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=False, segments=32, radius1=1.15, radius2=1.15, depth=0.25)
bm.to_mesh(tor)
bm.free()
to = bpy.data.objects.new("trim:ring", tor)
to.location = (0, CF - 0.8, pz + 1.55)
to.rotation_euler = (math.pi / 2, 0, 0)
to.data.materials.append(M["trim"])
scene.collection.objects.link(to)
ALL.append(to)
finial(0, CF + 0.5, pz + 4.2, 1.3)
for fx in (-8.9, 8.9):
    finial(fx, CF - 0.3, pz, 1.1)
# Flagpole on the roof ridge, no flag: it is struck at night.
cyl("iron:flagpole", 0, FRONT + 6, U_TOP + 5, U_TOP + 16, 0.09, M["iron"], 8)
sphere("trim:flagball", 0, FRONT + 6, U_TOP + 16.2, 0.2, M["trim"])

# Porte-cochère: a covered entrance with a lit doorway.
box("trim:porch", -5, 5, CF - 6, CF, G_TOP - 0.6, G_TOP, M["trim"])
for px in (-4.6, -1.6, 1.6, 4.6):
    cyl("trim:column", px, CF - 5.6, 0, G_TOP - 0.6, 0.32, M["trim"], 16)
box("iron:porchrail", -5, 5, CF - 6.05, CF, G_TOP, G_TOP + 0.9, M["iron"])
box("glass:door", -1.4, 1.4, CF + 0.5, CF + 0.6, 0.2, 3.6, M["capiz_warm"])
dl = bpy.data.lights.new("doorlight", "AREA")
dl.energy = 800 * lit
dl.size = 3
dl.color = (1.0, 0.8, 0.62)
do = bpy.data.objects.new("doorlight", dl)
do.location = (0, CF - 2.5, G_TOP - 0.8)
scene.collection.objects.link(do)

# --------------------------------------------------------------------------- export


def export_glb():
    """Riverside wall with lamps, then everything joined per material and written as glTF."""
    box("stone:seawall", -80, 80, -15.2, -14, -3, 0.5, M["stone"])
    box("trim:cap", -80, 80, -15.4, -13.9, 0.5, 0.75, M["trim"])
    bx = -79.0
    while bx < 79:
        box("trim:baluster", bx, bx + 0.22, -15.1, -14.9, 0.75, 1.55, M["trim"])
        bx += 0.7
    box("trim:rail", -80, 80, -15.2, -14.8, 1.55, 1.75, M["trim"])
    for lx in range(-70, 80, 14):
        cyl("iron:lamppost", lx, -14.6, 0.5, 4.6, 0.08, M["iron"], 8)
        sphere("lamp:globe", lx, -14.6, 4.85, 0.3, M["lamp"], 1)

    # Lights and cutters are not part of the model.
    for ob in list(scene.objects):
        if ob.type == "LIGHT":
            bpy.data.objects.remove(ob, do_unlink=True)

    # Bake modifiers, then one mesh per material keeps draw calls low.
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = [o for o in scene.objects if o.type == "MESH"][0]
    bpy.ops.object.convert(target="MESH")
    by_mat = {}
    for ob in scene.objects:
        if ob.type == "MESH" and ob.data.materials:
            by_mat.setdefault(ob.data.materials[0].name, []).append(ob)
    for name, objs in by_mat.items():
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        if len(objs) > 1:
            bpy.ops.object.join()
        joined = bpy.context.view_layer.objects.active
        joined.name = name
        joined.data.name = name

    # Where the red window is, so the scene can put its light and flicker there.
    marker = bpy.data.objects.new("RedWindow", None)
    marker.location = red_window
    scene.collection.objects.link(marker)

    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=opts["out"],
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_yup=True,
        export_lights=False,
        export_cameras=False,
    )
    print("EXPORTED", opts["out"])
    sys.exit(0)


if EXPORT:
    export_glb()

# --------------------------------------------------------------------------- grounds

box("grass:lawn", -140, 140, -14, 90, -0.4, 0, M["grass"])
box("path:drive", -14, 14, -14, FRONT - 1, -0.38, 0.02, M["path"])
# Seawall with a balustrade along the Pasig.
box("stone:seawall", -160, 160, -15.2, -14, -3, 0.5, M["stone"])
box("stone:cap", -160, 160, -15.4, -13.9, 0.5, 0.75, M["trim"])
x = -150.0
while x < 150:
    box("stone:baluster", x, x + 0.22, -15.1, -14.9, 0.75, 1.55, M["trim"])
    x += 0.7
box("stone:rail", -160, 160, -15.2, -14.8, 1.55, 1.75, M["trim"])

LAMPS = []
for lx in range(-84, 96, 14):
    cyl("iron:lamppost", lx, -14.6, 0.5, 4.6, 0.08, M["iron"], 8)
    sphere("lamp:globe", lx, -14.6, 4.85, 0.3, M["lamp"])
    LAMPS.append((lx, -14.6, 4.85))
    if NIGHT:
        pl = bpy.data.lights.new("lamp", "POINT")
        pl.energy = 120
        pl.color = (1.0, 0.84, 0.72)
        pl.shadow_soft_size = 0.3
        lo = bpy.data.objects.new("lamp", pl)
        lo.location = (lx, -14.6, 4.85)
        scene.collection.objects.link(lo)


def palm(x, y, height, lean):
    cu = bpy.data.curves.new("palm", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 0.26
    cu.bevel_resolution = 3
    sp = cu.splines.new("POLY")
    pts = 8
    sp.points.add(pts - 1)
    top = Vector((x, y, 0))
    for i in range(pts):
        t = i / (pts - 1)
        p = Vector((x + lean[0] * t * t * height, y + lean[1] * t * t * height, t * height))
        sp.points[i].co = (*p, 1)
        sp.points[i].radius = 1.15 - 0.5 * t
        top = p
    ob = bpy.data.objects.new("trunk:palm", cu)
    ob.data.materials.append(M["trunk"])
    scene.collection.objects.link(ob)
    ALL.append(ob)
    verts, faces = [], []
    for k in range(15):
        yaw = 2 * math.pi * k / 15 + random.uniform(-0.2, 0.2)
        pitch = random.uniform(-0.15, 0.55)
        length = random.uniform(4.2, 5.8)
        dirv = Vector((math.cos(yaw) * math.cos(pitch), math.sin(yaw) * math.cos(pitch), math.sin(pitch)))
        side = Vector((-math.sin(yaw), math.cos(yaw), 0))
        spine = []
        N = 14
        for i in range(N + 1):
            t = i / N
            spine.append(top + dirv * length * t + Vector((0, 0, -length * 0.55 * t * t)))
        for i in range(1, N):
            t = i / N
            ll = 1.5 * math.sin(math.pi * min(1, t * 1.1)) + 0.2
            for s in (-1, 1):
                a = spine[i]
                b = spine[i + 1]
                tip = a + side * s * ll + Vector((0, 0, -0.55 * ll)) + dirv * 0.35
                base = len(verts)
                verts += [tuple(a), tuple(b), tuple(tip)]
                faces.append((base, base + 1, base + 2))
    mesh_obj("leaf:fronds", verts, faces, M["leaf"])


for px, py, h in [(-62, -11.5, 13), (-30, -11, 15), (-21, -12, 11.5), (22, -11.5, 14), (36, -12.2, 12), (60, -11.5, 15.5), (76, -11, 12.5)]:
    palm(px, py, h, (random.uniform(-0.08, 0.08), random.uniform(-0.12, -0.02)))

# A dark wall of acacia trees behind the palace and along the banks.
for i in range(70):
    tx = random.uniform(-150, 150)
    ty = random.uniform(14, 60) if abs(tx) < 60 else random.uniform(-6, 60)
    r = random.uniform(5, 10)
    s = sphere("tree:canopy", tx, ty, r * 0.9 + random.uniform(2, 6), r, M["tree"], 3)
    s.scale = (1.3, 1.0, 0.7)
    md = s.modifiers.new("lumpy", "DISPLACE")
    tex = bpy.data.textures.new("lumps", "CLOUDS")
    tex.noise_scale = 1.6
    md.texture = tex
    md.strength = 2.2

# Far skyline across the river: a few towers fading into the rain.
for i in range(18):
    bx = random.uniform(-420, 300)
    by = random.uniform(380, 520)
    bw = random.uniform(10, 26)
    bh = random.uniform(30, 95)
    box("city:tower", bx, bx + bw, by, by + bw, 0, bh, M["city"])

# The Pasig.
water_mat, wn, wl = node_mat("water")
wp = wn["Principled BSDF"]
wp.inputs["Base Color"].default_value = (0.004, 0.006, 0.008, 1)
wp.inputs["Roughness"].default_value = 0.04
wp.inputs["Specular IOR Level"].default_value = 0.6
wtc = wn.new("ShaderNodeTexCoord")
wmap = wn.new("ShaderNodeMapping")
wmap.inputs["Scale"].default_value = (0.35, 1.4, 1)
wnz = wn.new("ShaderNodeTexNoise")
wnz.inputs["Scale"].default_value = 1.2
wnz.inputs["Detail"].default_value = 10
wnz.inputs["Roughness"].default_value = 0.6
wbump = wn.new("ShaderNodeBump")
wbump.inputs["Strength"].default_value = 0.35
wbump.inputs["Distance"].default_value = 0.4
wl.new(wtc.outputs["Object"], wmap.inputs["Vector"])
wl.new(wmap.outputs["Vector"], wnz.inputs["Vector"])
wl.new(wnz.outputs["Fac"], wbump.inputs["Height"])
wl.new(wbump.outputs["Normal"], wp.inputs["Normal"])
water = box("water:pasig", -600, 600, -500, -15.2, -1.6, -0.8, water_mat)

# A patrol boat on the river, its searchlight trained on the palace.
BOAT = Vector((-40, -62, -0.8))
hull = box("hull:boat", -4, 4, -1.4, 1.4, 0, 1.3, M["hull"])
hull.location = BOAT
hull.rotation_euler = (0, 0, 0.35)
cab = box("hull:cabin", -1.6, 1.2, -1.0, 1.0, 1.3, 2.9, M["hull"])
cab.location = BOAT
cab.rotation_euler = (0, 0, 0.35)
BOAT_LAMP = BOAT + Vector((1.9, 0.9, 3.3))
lampob = sphere("boatlamp:lamp", *BOAT_LAMP, 0.32, M["boatlamp"])

# --------------------------------------------------------------------------- sky, fog and light

world = bpy.data.worlds.new("sky")
scene.world = world
try:
    world.use_nodes = True
except AttributeError:
    pass
n = world.node_tree.nodes
l = world.node_tree.links
bg = n["Background"]
tc = n.new("ShaderNodeTexCoord")
mp = n.new("ShaderNodeMapping")
mp.inputs["Scale"].default_value = (1.2, 1.2, 3.5)
nz = n.new("ShaderNodeTexNoise")
nz.inputs["Scale"].default_value = 2.2
nz.inputs["Detail"].default_value = 12
nz.inputs["Roughness"].default_value = 0.62
sep = n.new("ShaderNodeSeparateXYZ")
l.new(tc.outputs["Generated"], sep.inputs[0])
l.new(tc.outputs["Generated"], mp.inputs["Vector"])
l.new(mp.outputs["Vector"], nz.inputs["Vector"])
grad = n.new("ShaderNodeValToRGB")  # height: horizon haze to dark zenith
gr = grad.color_ramp
clouds = n.new("ShaderNodeValToRGB")
cr = clouds.color_ramp
if DAY:
    gr.elements[0].color = (0.42, 0.45, 0.47, 1)
    gr.elements[1].color = (0.2, 0.23, 0.26, 1)
    cr.elements[0].color = (0.55, 0.57, 0.58, 1)
    cr.elements[1].color = (0.85, 0.86, 0.85, 1)
    strength = 1.4
elif MODE == "flash":
    gr.elements[0].color = (0.32, 0.36, 0.45, 1)
    gr.elements[1].color = (0.12, 0.14, 0.2, 1)
    cr.elements[0].color = (0.2, 0.22, 0.3, 1)
    cr.elements[1].color = (0.85, 0.9, 1.0, 1)
    strength = 2.2
else:
    gr.elements[0].color = (0.035, 0.04, 0.045, 1)
    gr.elements[1].color = (0.002, 0.003, 0.004, 1)
    cr.elements[0].color = (0.002, 0.003, 0.004, 1)
    cr.elements[1].color = (0.09, 0.1, 0.12, 1)
    strength = 1.0
gr.elements[0].position = 0.5
gr.elements[1].position = 0.62
cr.elements[0].position = 0.45
cr.elements[1].position = 0.72
l.new(sep.outputs["Z"], grad.inputs["Fac"])
l.new(nz.outputs["Fac"], clouds.inputs["Fac"])
mix = n.new("ShaderNodeMix")
mix.data_type = "RGBA"
mix.blend_type = "SCREEN"
mix.inputs["Factor"].default_value = 1.0
l.new(grad.outputs["Color"], mix.inputs["A"])
l.new(clouds.outputs["Color"], mix.inputs["B"])
l.new(mix.outputs["Result"], bg.inputs["Color"])
bg.inputs["Strength"].default_value = strength

# Rain haze: a box of thin volume around everything.
if MODE != "data":
    vm, vn, vl = node_mat("fog")
    vn.remove(vn["Principled BSDF"])
    pv = vn.new("ShaderNodeVolumePrincipled")
    pv.inputs["Density"].default_value = 0.0025 if DAY else 0.0032
    pv.inputs["Anisotropy"].default_value = 0.45
    pv.inputs["Color"].default_value = (0.55, 0.6, 0.66, 1)
    vl.new(pv.outputs[0], vn["Material Output"].inputs["Volume"])
    fog = box("fog:volume", -320, 320, -140, 340, -1, 70, vm)
    fog.visible_shadow = False


def light(kind, name, loc, energy, color, size=1.0, rot=None, target=None, spot=None):
    ld = bpy.data.lights.new(name, kind)
    ld.energy = energy
    ld.color = color
    if kind == "AREA":
        ld.size = size
    elif kind in ("POINT", "SPOT"):
        ld.shadow_soft_size = size
    elif kind == "SUN":
        ld.angle = size
    if spot:
        ld.spot_size, ld.spot_blend = spot
    ob = bpy.data.objects.new(name, ld)
    ob.location = loc
    scene.collection.objects.link(ob)
    if target is not None:
        d = Vector(target) - Vector(loc)
        ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    elif rot:
        ob.rotation_euler = rot
    return ob


if NIGHT:
    # Moonlight from behind, rimming the roofs.
    light("SUN", "moon", (0, 0, 50), 0.12 if MODE != "flash" else 0.12, (0.62, 0.72, 0.9), 0.05, rot=(math.radians(62), 0, math.radians(200)))
    # Cool uplights grazing the facade from the lawn.
    for ux in range(-44, 46, 6):
        fy = (FRONT - 1.6 if abs(ux) > 37 else (CF if abs(ux) < 9 else FRONT)) - 1.4
        light("SPOT", "uplight", (ux, fy, 0.15), 700, (0.74, 0.86, 0.92), 0.15, target=(ux, fy + 1.15, 9), spot=(math.radians(50), 0.8))
    if MODE == "flash":
        light("AREA", "lightning", (40, 160, 110), 4.5e6, (0.78, 0.84, 1.0), 120, target=(0, 0, 0))
        light("SUN", "flashfill", (0, 0, 50), 1.6, (0.75, 0.82, 1.0), 0.4, rot=(math.radians(70), 0, math.radians(170)))
else:
    light("SUN", "overcast", (0, 0, 50), 1.1, (0.9, 0.93, 0.98), 0.6, rot=(math.radians(40), 0, math.radians(-30)))

# --------------------------------------------------------------------------- camera and render

cam_data = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
if PORTRAIT:
    cam.location = (-10, -98, 4.5)
    look = Vector((2, 0, 9))
    cam_data.lens = 26
else:
    cam.location = (62, -84, 3.2)
    look = Vector((-4, 0, 10.5))
    cam_data.lens = 30
    cam_data.shift_x = -0.16
if opts.get("cam") == "close":
    cam.location = (6, -42, 7)
    look = Vector((0, -12, 9))
    cam_data.shift_x = 0
cam.rotation_euler = (look - cam.location).to_track_quat("-Z", "Y").to_euler()
cam_data.clip_end = 2000

scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = "GPU"
except Exception as e:  # noqa: BLE001
    print("GPU unavailable:", e)
scene.cycles.samples = int(opts["samples"])
scene.cycles.use_denoising = MODE != "data"
scene.cycles.max_bounces = 6
scene.cycles.volume_bounces = 0
scene.cycles.volume_step_rate = 2.0
scene.render.film_transparent = False
scene.view_settings.view_transform = "AgX"
for look_name in ("AgX - Medium High Contrast", "Medium High Contrast"):
    try:
        scene.view_settings.look = look_name
        break
    except TypeError:
        continue
scene.view_settings.exposure = 0.9 if MODE == "night" else (0.2 if MODE == "flash" else 0.0)

if MODE == "data":
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0
    scene.cycles.samples = 8
    scene.cycles.max_bounces = 0
    bg.inputs["Strength"].default_value = 0
    for ob in list(scene.objects):
        if ob.type == "LIGHT":
            bpy.data.objects.remove(ob, do_unlink=True)

    def data_mat(name, g, b):
        m, n2, l2 = node_mat(name)
        n2.remove(n2["Principled BSDF"])
        cd = n2.new("ShaderNodeCameraData")
        rng = n2.new("ShaderNodeMapRange")
        rng.inputs["From Min"].default_value = 30
        rng.inputs["From Max"].default_value = 400
        rng.inputs["To Min"].default_value = 1
        rng.inputs["To Max"].default_value = 0
        l2.new(cd.outputs["View Z Depth"], rng.inputs["Value"])
        comb = n2.new("ShaderNodeCombineXYZ")
        l2.new(rng.outputs["Result"], comb.inputs["X"])
        comb.inputs["Y"].default_value = g
        comb.inputs["Z"].default_value = b
        e = n2.new("ShaderNodeEmission")
        l2.new(comb.outputs[0], e.inputs["Color"])
        l2.new(e.outputs[0], n2["Material Output"].inputs["Surface"])
        return m

    plain, wet, redm = data_mat("d_plain", 0, 0), data_mat("d_water", 1, 0), data_mat("d_red", 0, 1)
    for ob in scene.objects:
        if ob.type not in ("MESH", "CURVE"):
            continue
        cat = ob.get("cat", "")
        m = wet if cat == "water" else plain
        if ob.data.materials and ob.data.materials[0] == M["red"]:
            m = redm
        ob.data.materials.clear()
        ob.data.materials.append(m)

if MODE == "meta":
    bpy.context.view_layer.update()

    def screen(p):
        v = world_to_camera_view(scene, cam, Vector(p))
        return [round(v.x, 4), round(1 - v.y, 4)]

    left = (L0 + 10, FRONT, 9)
    right = (L1 - 10, FRONT, 9)
    print("META" + json.dumps({
        "boatLamp": screen(BOAT_LAMP),
        "redWindow": screen(red_window),
        "facadeLeft": screen(left),
        "facadeRight": screen(right),
        "lamps": [screen(p) for p in LAMPS],
        "aspect": W / H,
    }))
    sys.exit(0)

print("BUILD SECONDS", round(_time.time() - _T0, 1))
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_depth = "8"
scene.render.filepath = opts["out"]
import time
_t = time.time()
bpy.ops.render.render(write_still=True)
print("RENDER SECONDS", round(time.time() - _t, 1))
print("RENDERED", opts["out"])
