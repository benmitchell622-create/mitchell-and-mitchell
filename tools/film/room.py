"""Interior still: a room half way through a skim. python room.py OUT.png [WxH] [ceiling|boards]"""
import bpy, math, sys, numpy as np
from mathutils import Vector
out = sys.argv[1]; W_, H_ = map(int, (sys.argv[2] if len(sys.argv) > 2 else '1280x800').split('x')); CEIL = 'ceiling' in sys.argv; BOARDS = 'boards' in sys.argv; rng = np.random.default_rng(3)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def rgb(h): return tuple(((int(h[i:i+2], 16) / 255) ** 2.2) for i in (0, 2, 4)) + (1,)
def mat(name, col, rough=.7, metal=0., noise=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = rgb(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if noise: n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = noise[0]; n.inputs['Detail'].default_value = 6; u = t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = 1; u.inputs['Distance'].default_value = noise[1]; t.links.new(n.outputs[0], u.inputs['Height']); t.links.new(u.outputs[0], b.inputs['Normal'])
    return m
def box(x0, x1, y0, y1, z0, z1, m, bev=.004):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0+x1)/2, (y0+y1)/2, (z0+z1)/2)); o = bpy.context.object; o.scale = (x1-x0, y1-y0, z1-z0); bpy.ops.object.transform_apply(location=False, rotation=False); o.data.materials.append(m)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 2
    return o
def skim(axis, pos, textured=False):
    """Old patched surface giving way to fresh pink plaster, with a wet leading edge."""
    m = bpy.data.materials.new('skim'); m.use_nodes = True; t = m.node_tree; L = t.links.new; b = t.nodes['Principled BSDF']; g = t.nodes.new('ShaderNodeNewGeometry')
    def n(k, **i):
        x = t.nodes.new('ShaderNode' + k)
        for a, v in i.items():
            a = int(a[1:]) if a[0] == '_' else a
            if hasattr(v, 'links'): L(v, x.inputs[a])
            else: x.inputs[a].default_value = v
        return x
    def ma(op, a, c=0., cl=False):
        x = t.nodes.new('ShaderNodeMath'); x.operation = op; x.use_clamp = cl
        for i, v in enumerate((a, c)):
            if hasattr(v, 'links'): L(v, x.inputs[i])
            else: x.inputs[i].default_value = v
        return x.outputs[0]
    def mix(f, a, c):
        x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'
        for i, v in ((0, f), (6, a), (7, c)):
            if hasattr(v, 'links'): L(v, x.inputs[i])
            else: x.inputs[i].default_value = v
        return x.outputs[2]
    P = g.outputs['Position']; s = n('SeparateXYZ', _0=P).outputs[axis]; e = n('TexNoise', Vector=P, Scale=1.0, Detail=2.).outputs[0]; rg = n('TexNoise', Vector=P, Scale=14., Detail=5.).outputs[0]
    d = ma('SUBTRACT', pos, ma('ADD', s, ma('ADD', ma('MULTIPLY', ma('SUBTRACT', e, .5), 1.5), ma('MULTIPLY', ma('SUBTRACT', rg, .5), .16)))); mk = ma('MULTIPLY', d, 60., True)
    big = n('TexNoise', Vector=P, Scale=1.3, Detail=5., Distortion=1.2).outputs[0]; pat = n('TexNoise', Vector=P, Scale=2.1, Detail=3.).outputs[0]
    old = mix(ma('MULTIPLY', ma('SUBTRACT', pat, .5, True), 14., True), rgb('b9b7a4'), rgb('8b8579')); old = mix(ma('MULTIPLY', ma('SUBTRACT', big, .56, True), 12., True), old, rgb('cfc8b8'))
    if BOARDS and not textured:   # fresh grey plasterboard with pale jointing tape every 1.2m, screws between
        xz = n('SeparateXYZ', _0=P).outputs; near = lambda v, step, w: ma('LESS_THAN', ma('ABSOLUTE', ma('SUBTRACT', ma('FRACT', ma('DIVIDE', v, step)), .5)), w / step)
        old = mix(ma('MULTIPLY', pat, .5), rgb('a3a7a6'), rgb('b0b3b0')); old = mix(near(xz[0], 1.2, .027), old, rgb('dcd8cb')); old = mix(ma('MULTIPLY', near(xz[0], .4, .006), near(xz[2], .3, .006)), old, rgb('55595a'))
    if textured: old = mix(big, rgb('e4dfd2'), rgb('cfc8b8'))   # old white Artex
    wet = ma('SUBTRACT', 1., ma('MULTIPLY', d, .42, True), True); pink = mix(big, rgb('ddb9a0'), rgb('e6c8b2')); new = mix(ma('MULTIPLY', wet, .8), pink, rgb('a5745b'))
    L(mix(mk, old, new), b.inputs['Base Color'])
    rr = ma('SUBTRACT', .75, ma('MULTIPLY', ma('MULTIPLY', wet, mk), .42)); L(rr, b.inputs['Roughness'])
    tex = n('TexNoise', Vector=P, Scale=34. if textured else 8., Detail=4., Distortion=2.5 if textured else 0.).outputs[0]
    h = ma('ADD', ma('MULTIPLY', ma('SUBTRACT', 1., mk), ma('MULTIPLY', tex, .06 if textured else .008)), ma('MULTIPLY', mk, ma('ADD', .012 if not textured else .03, ma('MULTIPLY', big, .004))))
    u = n('Bump', Strength=1., Distance=1., Height=h); L(u.outputs[0], b.inputs['Normal']); return m
X, Y, Z = 4.6, 5.2, 2.75
wall = mat('w', 'c9b8a2', .8); floor = mat('sheet', 'a79f8f', .9, 0, (3., .05)); white = mat('white', 'efece4', .4); wood = mat('wood', 'a87b4c', .6, 0, (20, .002)); steel = mat('steel', 'c5cacc', .18, 1.); blk = mat('bucket', '20262a', .45); mud = mat('mud', 'c99c82', .35, 0, (12, .02)); och = mat('ochre', 'd9a431', .5)
box(0, X, Y, Y + .1, 0, Z, skim(0, 9 if CEIL else 1.5 if BOARDS else 2.7), 0); box(-.3, X + .1, -1, Y + .1, Z, Z + .1, skim(0, 2.6, True) if CEIL else mat('c', 'ece7dc', .9), 0)
box(X, X + .1, -1, Y, 0, Z, wall, 0); box(-.3, X + .1, -1, Y + .1, -.1, 0, floor, 0)
# left wall with a tall sash window
for a in ((-1, 2.5, 0, Z), (4.0, Y, 0, Z), (2.5, 4.0, 0, .75), (2.5, 4.0, 2.4, Z)): box(-.3, 0, a[0], a[1], a[2], a[3], wall, 0)
for a in ((2.5, 2.57, .75, 2.4), (3.93, 4.0, .75, 2.4), (2.57, 3.93, .75, .82), (2.57, 3.93, 2.33, 2.4), (2.57, 3.93, 1.55, 1.6), (3.0, 3.02, .82, 2.33), (3.48, 3.5, .82, 2.33)): box(-.2, -.14, *a, white)
box(-.3, .1, 2.4, 4.1, .71, .75, white)
for a in ((0, X, Y - .02, Y, 0, .17), (X - .02, X, -1, Y, 0, .17)): box(*a, white)
# hop-up, buckets, hawk and trowel
box(2.55, 3.75, 4.0, 4.42, .5, .54, wood)
for x in (2.62, 3.62): box(x, x + .05, 4.02, 4.07, 0, .5, steel); box(x, x + .05, 4.35, 4.4, 0, .5, steel); box(x, x + .05, 4.02, 4.4, .2, .23, steel)
def cyl(x, y, z, r1, r2, h, m, v=48): bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r1, radius2=r2, depth=h, location=(x, y, z + h / 2)); o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth_by_angle(angle=.6); return o
cyl(1.75, 4.05, 0, .19, .235, .4, blk); cyl(1.75, 4.05, .345, .222, .226, .06, mud); cyl(1.2, 4.5, 0, .17, .2, .34, och); cyl(1.2, 4.5, .30, .185, .19, .045, mud)
box(2.8, 3.12, 4.06, 4.36, .60, .608, steel); cyl(2.96, 4.21, .54, .02, .02, .06, wood); bpy.ops.mesh.primitive_uv_sphere_add(radius=.1, location=(2.94, 4.22, .60), segments=40, ring_count=20); o = bpy.context.object; o.scale = (1.1, .95, .55); o.data.materials.append(mud); bpy.ops.object.shade_smooth()
q = box(3.32, 3.62, 4.12, 4.24, .55, .553, steel, .001); box(3.38, 3.56, 4.165, 4.195, .575, .605, wood, .012); box(3.4, 3.54, 4.172, 4.188, .553, .578, steel)
# light
wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; nt = wd.node_tree; BG = nt.nodes['Background']; sky = nt.nodes.new('ShaderNodeTexSky'); sky.sky_type = 'MULTIPLE_SCATTERING'; sky.sun_disc = False; sky.sun_elevation = .6; nt.links.new(sky.outputs[0], BG.inputs[0]); BG.inputs[1].default_value = .35
s = bpy.data.lights.new('s', 'SUN'); s.energy = 9; s.angle = .01; s.color = (1, .86, .68); S = bpy.data.objects.new('s', s); sc.collection.objects.link(S); S.rotation_euler = Vector((-1, -.42, .55)).to_track_quat('Z', 'Y').to_euler()
for loc, rot, sz, en, c in (((-.02, 3.25, 1.6), (0, -math.pi / 2, 0), 1.5, 60, (.8, .9, 1)), ((2.2, -.9, 2.2), (math.radians(68), 0, 0), 2.6, 38, (1, .95, .88))):
    l = bpy.data.lights.new('a', 'AREA'); l.size = sz; l.energy = en; l.color = c; O = bpy.data.objects.new('a', l); O.location = loc; O.rotation_euler = rot; sc.collection.objects.link(O); O.visible_camera = False
c = bpy.data.cameras.new('c'); C = bpy.data.objects.new('c', c); sc.collection.objects.link(C); sc.camera = C; C.location = (3.0, -.3, 1.35); C.rotation_euler = (Vector((1.95, 5.2, 2.15 if CEIL else 1.25)) - C.location).to_track_quat('-Z', 'Y').to_euler(); c.lens = 25 if not CEIL else 21
r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = W_, H_; sc.cycles.samples = 64; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 8; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = -.15
r.image_settings.file_format = 'PNG'; r.filepath = out; bpy.ops.render.render(write_still=True)
