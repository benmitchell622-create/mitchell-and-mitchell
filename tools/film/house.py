"""The homepage film: a Sussex house going from bare brick to finished render.
Needs Blender as a Python module (pip install bpy). Everything is generated, no downloads.
  python house.py OUTDIR --frames 0-71 --total 72 --res 1280x720 --samples 32
"""
import bpy, math, sys, argparse, numpy as np
from mathutils import Vector, Matrix
ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('--frames', default='0'); ap.add_argument('--total', type=int, default=72)
ap.add_argument('--res', default='1280x720'); ap.add_argument('--samples', type=int, default=32); ap.add_argument('--tall', action='store_true'); ap.add_argument('--step', type=int, default=1); ap.add_argument('--finish'); ap.add_argument('--mask', action='store_true')
A = ap.parse_args(sys.argv[1:]); rng = np.random.default_rng(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
W, D, EH, RH = 4.6, 3.2, 5.1, 7.9      # half width, half depth, eaves, ridge

# ---------- node helper
class N:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear()
        s.out = s.t.nodes.new('ShaderNodeOutputMaterial')
    def n(s, typ, props={}, **inp):
        x = s.t.nodes.new('ShaderNode' + typ)
        for k, v in props.items(): setattr(x, k, v)
        for k, v in inp.items():
            k = int(k[1:]) if k[0] == '_' and k[1:].isdigit() else k.replace('_', ' ')
            s.set(x.inputs[k], v)
        return x
    def set(s, sock, v):
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, sock)
        elif isinstance(v, bpy.types.Node): s.t.links.new(v.outputs[0], sock)
        else: sock.default_value = v
    def math(s, op, a, b=0., c=0., clamp=False):
        x = s.t.nodes.new('ShaderNodeMath'); x.operation = op; x.use_clamp = clamp
        for i, v in enumerate((a, b, c)): s.set(x.inputs[i], v)
        return x.outputs[0]
    def mix(s, f, a, b):
        x = s.t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; s.set(x.inputs[0], f); s.set(x.inputs[6], a); s.set(x.inputs[7], b); return x.outputs[2]
    def bsdf(s, col, rough=.8, normal=None, **k):
        b = s.n('BsdfPrincipled', Base_Color=col, Roughness=rough, **k)
        if normal is not None: s.set(b.inputs['Normal'], normal)
        s.set(s.out.inputs[0], b); return b
def rgb(h): return tuple(((int(h[i:i+2], 16) / 255) ** 2.2) for i in (0, 2, 4)) + (1,)
def simple(name, col, rough=.6, bump=0, scale=30, **k):
    m = N(name); nrm = None
    if bump: nrm = m.n('Bump', Strength=bump, Distance=.01, Height=m.n('TexNoise', Scale=scale, Detail=6.)).outputs[0]
    m.bsdf(rgb(col), rough, nrm, **k); return m.m

# close-up stills of each finish: two colours, grain size, grain depth, trowel movement
FIN = {None: ('e9dcbf', 'dfd0b0', 240., .0018, .003), 'monocouche': ('d9bd8c', 'cdae7c', 150., .0055, .002), 'silicone': ('a9b7ab', 'a1b0a3', 210., .0032, .001),
       'sand-cement': ('a39c8e', '8f897c', 260., .0022, .009), 'lime': ('f0e6d0', 'd8cbb0', 70., .0035, .013), 'plain': ('f4f2ec', 'eeece5', 240., .0018, .003), 'roughcast': ('e6dfcd', 'd9d1bd', 42., .022, .004)}[A.finish]
# ---------- the wall: brick -> base coat -> finish, driven by two wipes
def wall_material():
    m = N('wall'); geo = m.n('NewGeometry'); P = m.n('SeparateXYZ', _0=geo.outputs['Position']); Nn = m.n('SeparateXYZ', _0=geo.outputs['True Normal'])
    x, y, z = P.outputs
    side = m.math('MULTIPLY', m.math('GREATER_THAN', x, W - .19), m.math('GREATER_THAN', y, -D + .005))   # right gable, window reveals included
    u = m.math('ADD', m.math('MULTIPLY', x, m.math('SUBTRACT', 1., side)), m.math('MULTIPLY', y, side))
    uv = m.n('CombineXYZ', X=u, Y=z, Z=0.)
    wob = m.n('TexNoise', Vector=geo.outputs['Position'], Scale=9., Detail=2.)
    uvw = m.n('VectorMath', {'operation': 'ADD'}, _0=uv, _1=m.n('VectorMath', {'operation': 'SCALE'}, _0=wob.outputs['Color'], Scale=.006))
    br = m.n('TexBrick', {'offset': .5}, Vector=uvw, Scale=1., Brick_Width=.225, Row_Height=.075, Mortar_Size=.0055, Mortar_Smooth=.25, Bias=-.1,
             Color1=rgb('a8583c'), Color2=rgb('7a3527'), Mortar=rgb('b3a68c'))
    big = m.n('TexNoise', Vector=geo.outputs['Position'], Scale=1.1, Detail=5.); fine = m.n('TexNoise', Vector=geo.outputs['Position'], Scale=60., Detail=4.)
    cell = m.n('TexWhiteNoise', Vector=m.n('VectorMath', {'operation': 'FLOOR'}, _0=m.n('VectorMath', {'operation': 'MULTIPLY'}, _0=m.n('VectorMath', {'operation': 'ADD'}, _0=uv, _1=m.n('CombineXYZ', X=m.math('MULTIPLY', m.math('MODULO', m.math('FLOOR', m.math('DIVIDE', z, .075)), 2.), .1125))), _1=(1 / .225, 1 / .075, 0.))))
    vary = m.n('ValToRGB', Fac=cell.outputs[0]); q = vary.color_ramp.elements; q[0].color = rgb('5a2c26'); q[1].color = rgb('c08457')
    for p_, c_ in ((.18, '8a4230'), (.45, 'a3553a'), (.8, 'b0694a')): q.new(p_).color = rgb(c_)
    brick = m.mix(m.math('SUBTRACT', 1., br.outputs['Fac']), br.outputs['Color'], m.mix(.62, br.outputs['Color'], vary))
    brick = m.mix(m.math('MULTIPLY', m.math('SUBTRACT', big.outputs[0], .35, clamp=True), .9), brick, rgb('5c3a2c'))
    brick = m.mix(m.math('MULTIPLY', m.math('SUBTRACT', fine.outputs[0], .45, clamp=True), 1.4), brick, rgb('c98a68'))
    hb = m.math('ADD', m.math('MULTIPLY', m.math('SUBTRACT', 1., br.outputs['Fac']), .010), m.math('MULTIPLY', fine.outputs[0], .003))
    # distance travelled round the house: along the front, then up the right-hand gable
    s = m.math('ADD', m.math('MULTIPLY', m.math('ADD', x, W), m.math('SUBTRACT', 1., side)), m.math('MULTIPLY', m.math('ADD', y, 2 * W + D), side))
    edge = m.n('TexNoise', Vector=geo.outputs['Position'], Scale=.9, Detail=2.); rag = m.n('TexNoise', Vector=geo.outputs['Position'], Scale=9., Detail=5.)
    s2 = m.math('ADD', m.math('ADD', s, m.math('MULTIPLY', m.math('SUBTRACT', edge.outputs[0], .5), 2.6)), m.math('ADD', m.math('MULTIPLY', m.math('SUBTRACT', rag.outputs[0], .5), .30), m.math('MULTIPLY', z, -.22)))
    vals = []; masks = []; ds = []
    for nm in ('base', 'top'):
        v = m.t.nodes.new('ShaderNodeValue'); v.name = nm; vals.append(v)
        d = m.math('SUBTRACT', v.outputs[0], s2); ds.append(d); masks.append(m.math('MULTIPLY', d, 40., clamp=True))
    sweep = m.n('TexNoise', Vector=m.n('VectorMath', {'operation': 'MULTIPLY'}, _0=geo.outputs['Position'], _1=(1.2, 1.2, 4.)), Scale=1.6, Detail=5., Distortion=1.6)
    wet = m.math('SUBTRACT', 1., m.math('MULTIPLY', ds[0], .45, clamp=True), clamp=True); wet2 = m.math('SUBTRACT', 1., m.math('MULTIPLY', ds[1], .4, clamp=True), clamp=True)
    basec = m.mix(m.math('MULTIPLY', wet, .75), m.mix(sweep.outputs[0], rgb('9d978a'), rgb('b4ad9e')), rgb('6d685e'))
    topc = m.mix(m.math('MULTIPLY', wet2, .55), m.mix(sweep.outputs[0], rgb(FIN[0]), rgb(FIN[1])), m.mix(.35, rgb(FIN[1]), rgb('4a4336')))
    comb = m.n('TexWave', {'bands_direction': 'Y'}, Vector=uv, Scale=14., Distortion=2.5, Detail=2.)
    grain = m.n('TexNoise', Vector=geo.outputs['Position'], Scale=FIN[2], Detail=2.)
    hbase = m.math('ADD', .022, m.math('ADD', m.math('MULTIPLY', comb.outputs[1], .0022), m.math('MULTIPLY', sweep.outputs[0], .010)))
    htop = m.math('ADD', .036, m.math('ADD', m.math('MULTIPLY', grain.outputs[0], FIN[3]), m.math('MULTIPLY', sweep.outputs[0], FIN[4])))
    def lerp(f, a, b): return m.math('ADD', m.math('MULTIPLY', a, m.math('SUBTRACT', 1., f)), m.math('MULTIPLY', b, f))
    H = lerp(masks[1], lerp(masks[0], hb, hbase), htop); C = m.mix(masks[1], m.mix(masks[0], brick, basec), topc)
    R = m.math('SUBTRACT', .92, m.math('MULTIPLY', m.math('MULTIPLY', wet, masks[0]), .3))
    # rain splash and weathering near the ground
    C = m.mix(m.math('MULTIPLY', m.math('SUBTRACT', 1., m.math('MULTIPLY', z, 2.2, clamp=True), clamp=True), .28), C, rgb('6b6350'))
    m.bsdf(C, R, m.n('Bump', Strength=1., Distance=1., Height=H).outputs[0]); return m.m, vals
WALL, (V_BASE, V_TOP) = wall_material()

# ---------- mesh helpers
def mesh(name, v, f, mat, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v], [], [tuple(int(i) for i in q) for q in f]); me.update()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(mat)
    if smooth: me.shade_smooth()
    return o
BF = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
def boxv(x0, x1, y0, y1, z0, z1): return [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
def boxes(name, L, mat, bevel=.008):
    v, f = [], []
    for b in L: k = len(v); v += boxv(*b); f += [tuple(i + k for i in q) for q in BF]
    o = mesh(name, v, f, mat)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2
    return o
def quads(name, P, R1, R2, mat):
    """Many loose quads at once: centres P, half-axes R1 and R2."""
    n = len(P); v = np.stack([P - R1 - R2, P + R1 - R2, P + R1 + R2, P - R1 + R2], 1).reshape(-1, 3); me = bpy.data.meshes.new(name)
    me.vertices.add(n * 4); me.vertices.foreach_set('co', v.ravel().astype('f')); me.loops.add(n * 4); me.loops.foreach_set('vertex_index', np.arange(n * 4, dtype='i'))
    me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * 4, 4, dtype='i')); me.update(calc_edges=True); me.materials.append(mat)
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o

white = simple('paint', 'ece9e0', .35); black = simple('iron', '1b1d1e', .4); stone = simple('stone', 'a59b88', .85, .4, 25); lead = simple('lead', '6d7275', .5)
green = simple('door', '2d4a42', .3); brass = simple('brass', 'b8924a', .25, Metallic=1.)
# glass and warm rooms behind it
g = N('glass'); g.bsdf(rgb('0c1214'), .04, None, Specular_IOR_Level=.9, Alpha=.42); GLASS = g.m
gl = N('room'); tc = gl.n('NewGeometry'); GLOW = gl.n('Emission', Color=gl.mix(gl.n('TexNoise', Vector=tc.outputs['Position'], Scale=1.5), (1, .36, .09, 1), (1, .62, .27, 1)), Strength=0.); gl.set(gl.out.inputs[0], gl.n('AddShader', _0=GLOW, _1=gl.n('BsdfDiffuse', Color=rgb('3a342c')))); ROOM = gl.m
curt = simple('curtain', 'd9cfba', .9)

# ---------- house body with real window openings
ov = [(-W, -D, 0), (W, -D, 0), (W, D, 0), (-W, D, 0), (-W, -D, EH), (W, -D, EH), (W, D, EH), (-W, D, EH), (-W, 0, RH), (W, 0, RH)]
body = mesh('body', ov, [(0, 3, 2, 1), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 9, 5), (3, 0, 4, 8, 7), (4, 5, 9, 8), (6, 7, 8, 9)], WALL)
F = [(-2.75, 1.0, 1.5, 1.55), (2.75, 1.0, 1.5, 1.55), (-2.75, 3.35, 1.25, 1.35), (0, 3.35, .95, 1.35), (2.75, 3.35, 1.25, 1.35)]   # x, sill z, width, height (front)
G = [(-1.35, 1.0, 1.1, 1.45), (-1.35, 3.35, 1.05, 1.3), (1.4, 3.35, 1.05, 1.3)]                                                 # y ... (right gable)
cut = [(x - w / 2, x + w / 2, -D - .1, -D + .17, z, z + h) for x, z, w, h in F] + [(W - .17, W + .1, y - w / 2, y + w / 2, z, z + h) for y, z, w, h in G] + [(-.56, .56, -D - .1, -D + .22, .17, 2.42)]
c = boxes('cut', cut, WALL, 0); c.hide_render = True; b = body.modifiers.new('cut', 'BOOLEAN'); b.object = c; b.solver = 'EXACT'
frames, bars, glass, rooms, sills, curts = [], [], [], [], [], []
def window(cx, z, w, h, front):
    def B(L, a0, a1, d0, d1, z0, z1): L.append((cx + a0, cx + a1, -D + d0, -D + d1, z0, z1) if front else (W - d1, W - d0, cx + a0, cx + a1, z0, z1))
    t = .065; hw = w / 2
    for a in ((-hw, -hw + t, z + t, z + h - t), (hw - t, hw, z + t, z + h - t), (-hw, hw, z, z + t), (-hw, hw, z + h - t, z + h)): B(frames, a[0], a[1], .09, .17, a[2], a[3])
    B(frames, -hw + t, hw - t, .10, .15, z + h / 2 - .025, z + h / 2 + .025)
    for i in range(1, 3 if w > 1.2 else 2): xx = -hw + w * i / (3 if w > 1.2 else 2); B(bars, xx - .011, xx + .011, .115, .145, z + t, z + h - t)
    B(glass, -hw + t, hw - t, .13, .134, z + t, z + h - t); B(rooms, -hw, hw, .1695, .1698, z, z + h); B(sills, -hw - .09, hw + .09, -.075, .1, z - .075, z)
    for sgn in (-1, 1): a = sorted((sgn * hw, sgn * hw * .62)); B(curts, a[0], a[1], .155, .165, z + t, z + h - t)
for q in F: window(*q, True)
for q in G: window(*q, False)
boxes('frames', frames, white, .006); boxes('bars', bars, white, .003); boxes('glass', glass, GLASS, 0); boxes('rooms', rooms, ROOM, 0); boxes('sills', sills, stone, .01); boxes('curtains', curts, curt, 0)
# door, canopy, step
boxes('door', [(-.48, .48, -D + .14, -D + .2, .19, 2.02)], green); P = []
for x0, x1 in ((-.38, -.05), (.05, .38)):
    for z0, z1 in ((.34, .92), (1.06, 1.86)): P.append((x0, x1, -D + .125, -D + .145, z0, z1))
boxes('panels', P, green, .018); boxes('dframe', [(-.56, -.48, -D + .08, -D + .2, .17, 2.36), (.48, .56, -D + .08, -D + .2, .17, 2.36), (-.48, .48, -D + .08, -D + .2, 2.02, 2.1), (-.56, .56, -D + .08, -D + .2, 2.36, 2.42)], white)
boxes('fan', [(-.48, .48, -D + .15, -D + .155, 2.1, 2.36)], GLASS, 0); boxes('fanr', [(-.48, .48, -D + .19, -D + .195, 2.1, 2.36)], ROOM, 0); boxes('knob', [(.36, .42, -D + .08, -D + .14, 1.02, 1.08)], brass, .02)
boxes('canopy', [(-.95, .95, -D - .72, -D, 2.62, 2.7)], lead, .02); boxes('canopy2', [(-.9, .9, -D - .67, -D, 2.5, 2.62), (-.85, -.77, -D - .55, -D, 2.3, 2.5), (.77, .85, -D - .55, -D, 2.3, 2.5)], white, .01)
boxes('step', [(-.85, .85, -D - .55, -D + .2, 0, .17)], stone, .015); boxes('lamp', [(-.86, -.74, -D - .13, -D - .02, 1.85, 2.08)], ROOM, .01)
# gutters and downpipe
gut = [(-W - .28, W + .28, -D - .34, -D - .22, EH - .13, EH - .03), (-W + .1, -W + .19, -D - .11, -D - .02, .1, EH - .12)]; boxes('gutter', gut, black, .025)
boxes('fascia', [(-W - .25, W + .25, -D - .22, -D - .19, EH - .2, EH + .02)], white); 

# ---------- clay tile roof, one real tile at a time
t = N('tiles'); gi = t.n('NewGeometry'); ramp = t.n('ValToRGB', Fac=gi.outputs['Random Per Island']); e = ramp.color_ramp.elements; e[0].color = rgb('5a2e22'); e[1].color = rgb('a35c40'); k = ramp.color_ramp.elements.new(.6); k.color = rgb('84452f')
mo = t.n('TexNoise', Vector=gi.outputs['Position'], Scale=2.2, Detail=6.); col = t.mix(t.math('MULTIPLY', t.math('SUBTRACT', mo.outputs[0], .52, clamp=True), 3., clamp=True), ramp, rgb('6c6a48')); t.bsdf(col, .85, t.n('Bump', Strength=.4, Distance=.01, Height=t.n('TexNoise', Scale=60.)).outputs[0])
sl = math.hypot(D + .32, (RH - EH) * (D + .32) / D); ang = math.atan2(RH - EH, D); v, f = [], []
for sgn in (-1, 1):
    for r in range(int(sl / .105) + 1):
        off = .083 * (r % 2)
        for cx in np.arange(-W - .22 + off, W + .22, .166):
            up = r * .105; y0 = D + .32 - up * math.cos(ang); z0 = RH - (D + .32) * math.tan(ang) + up * math.sin(ang) + .05
            lift = .022 + rng.random() * .008; L = .19; sk = rng.normal() * .003; k = len(v)
            ca, sa = math.cos(ang), math.sin(ang)
            for a, b2, h in ((-.081, 0, lift), (.081, 0, lift), (.081, L, .006), (-.081, L, .006), (-.081, 0, lift - .014), (.081, 0, lift - .014), (.081, L, -.004), (-.081, L, -.004)):
                yy = y0 - b2 * ca + h * sa; zz = z0 + b2 * sa + h * ca + sk; v.append((cx + a, sgn * yy, zz))
            f += [tuple(i + k for i in q) for q in BF]
mesh('roof', v, f, t.m); boxes('under', [(-W - .2, W + .2, -.02, .02, RH, RH + .05)], t.m, 0)
sof = [(-W - .18, -D - .3, EH - .2), (W + .18, -D - .3, EH - .2), (W + .18, 0, RH), (-W - .18, 0, RH), (W + .18, D + .3, EH - .2), (-W - .18, D + .3, EH - .2)]; mesh('soffit', sof, [(0, 1, 2, 3), (3, 2, 4, 5)], black)
for sg in (-1, 1):   # barge boards
    x0 = sg * (W + .2); v = [];
    for yy, zz in ((-D - .33, EH - .24), (0, RH + .02), (D + .33, EH - .24)): v += [(x0, yy, zz), (x0, yy, zz - .2), (x0 + sg * .03, yy, zz), (x0 + sg * .03, yy, zz - .2)]
    mesh('barge', v, [(0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3), (4, 8, 9, 5), (6, 7, 11, 10), (4, 6, 10, 8), (5, 9, 11, 7)], white)
n = int(2 * W / .3) + 2
for i in range(n):
    bpy.ops.mesh.primitive_cylinder_add(radius=.11, depth=.31, vertices=16, location=(-W - .1 + i * .3, 0, RH + .06), rotation=(0, math.pi / 2, 0)); bpy.context.object.data.materials.append(t.m)
# chimney (stays brick)
bk = N('chim'); gp = bk.n('NewGeometry'); pp = bk.n('SeparateXYZ', _0=gp.outputs['Position']); br = bk.n('TexBrick', Vector=bk.n('CombineXYZ', X=bk.math('ADD', pp.outputs[0], pp.outputs[1]), Y=pp.outputs[2]), Scale=1., Brick_Width=.225, Row_Height=.075, Mortar_Size=.006, Color1=rgb('9b5039'), Color2=rgb('6e3024'), Mortar=rgb('a3967e'))
bk.bsdf(br.outputs['Color'], .9, bk.n('Bump', Strength=1., Distance=.008, Height=bk.math('SUBTRACT', 1., br.outputs['Fac'])).outputs[0])
boxes('chimney', [(-3.6, -2.75, -.35, .35, 6.8, 9.0), (-3.66, -2.69, -.41, .41, 8.78, 8.93)], bk.m, .004)
for xx in (-3.4, -2.95):
    bpy.ops.mesh.primitive_cone_add(radius1=.13, radius2=.1, depth=.42, location=(xx, 0, 9.2)); bpy.context.object.data.materials.append(t.m)

# ---------- ground, path, grass, hedges, trees, downs and sea
def gnd(x, y): return -.02 + .05 * np.sin(x * .3) * np.cos(y * .25) * np.clip((np.abs(y + 3) - 3) / 4, 0, 1)
soil = simple('soil', '43502b', .95, .6, 12)
n = 90; X, Y = np.meshgrid(np.linspace(-30, 30, n), np.linspace(-26, 22, n)); mesh('lawn', np.stack([X, Y, gnd(X, Y)], -1).reshape(-1, 3), [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(n - 1) for j in range(n - 1)], soil, True)
def leafmat(name, a, b, tr=.35):
    q = N(name); r = q.n('ValToRGB', Fac=q.n('NewGeometry').outputs['Random Per Island']); r.color_ramp.elements[0].color = rgb(a); r.color_ramp.elements[1].color = rgb(b)
    q.set(q.out.inputs[0], q.n('MixShader', _0=tr, _1=q.n('BsdfDiffuse', Color=r), _2=q.n('BsdfTranslucent', Color=r))); return q.m
grass, leaf, leaf2 = leafmat('grass', '47542a', '96935a'), leafmat('leaf', '2a3a20', '66753f'), leafmat('leaf2', '35451f', '7f8340')
n = 420000; gx, gy = rng.uniform(-13, 15, n), rng.uniform(-17, 6, n)
keep = ~((np.abs(gx) < W + .35) & (np.abs(gy) < D + .35)) & ~((np.abs(gx) < .95) & (gy < -D)); gx, gy = gx[keep], gy[keep]; n = len(gx); h = rng.uniform(.025, .075, n)
an = rng.uniform(0, 6.28, n); ln = rng.normal(0, .018, (n, 2)); quads('grass', np.stack([gx + ln[:, 0], gy + ln[:, 1], gnd(gx, gy) + h], 1), np.stack([np.cos(an) * .0035, np.sin(an) * .0035, an * 0], 1), np.stack([ln[:, 0], ln[:, 1], h], 1), grass)
pave = []
for yy in np.arange(-17, -D - .6, .46):
    k = (int(round((yy + 17) / .46)) % 2) * .3
    for x0 in np.arange(-.9 - k, .9, .6): a, b2 = max(-.9, x0) + .01, min(.9, x0 + .6) - .01; pave.append((a, b2, yy + .01, yy + .45, -.05, .035 + rng.random() * .008)) if b2 - a > .1 else 0
boxes('path', pave, stone, .012); boxes('plinth', [(-W - .5, W + .5, -D - .35, -D, -.05, .03), (W, W + .4, -D - .35, D, -.05, .03)], stone, .01)
def blob(cs, rs, dens, mat, size=.045, name='leaves'):
    Ps = []
    for c0, r0 in zip(cs, rs):
        m0 = int(dens * r0[0] * r0[2]); d = rng.normal(size=(m0, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; Ps.append(np.array(c0) + d * np.array(r0) * rng.uniform(.8, 1.05, (m0, 1)))
    P0 = np.concatenate(Ps); P0 = P0[P0[:, 2] > 0]; a = rng.normal(size=P0.shape); a /= np.linalg.norm(a, axis=1)[:, None]; b3 = np.cross(a, rng.normal(size=P0.shape)); b3 /= np.linalg.norm(b3, axis=1)[:, None]
    s0 = rng.uniform(.6, 1.2, (len(P0), 1)) * size; quads(name, P0, a * s0, b3 * s0 * .6, mat)
sh = [(x, -D - .85 + rng.normal() * .08, .3) for x in (-4.1, -3.4, -2.7, -2.0, -1.45, 1.5, 2.1, 2.8, 3.5, 4.2)]; blob([(x + rng.normal() * .22, y + rng.normal() * .13, min(.42, abs(rng.normal() * .2) + .12)) for x, y, z in sh for _ in range(7)], [(k, k, k * 1.1) for k in rng.uniform(.14, .32, 70)], 22000, leaf, .026, 'shrubs')
fl = leafmat('flower', 'e9e3f2', '8d7ab8', .3); blob([(x, y - .05, z + .15) for x, y, z in sh[::2]], [(.4, .36, .45)] * 5, 2600, fl, .02, 'flowers')
hd = [(x, 7.2, .8) for x in np.arange(-15, 18, 1.1)] + [(-9.5, y, .7) for y in np.arange(-15, 7, 1.1)] + [(12.5, y, .7) for y in np.arange(-6, 7, 1.1)]; blob(hd, [(.95, .8, 1.05)] * len(hd), 3600, leaf, .06, 'hedge')
boxes('hedgecore', [(-15, 18, 6.8, 7.6, 0, 1.4), (-9.9, -9.1, -15, 7, 0, 1.3), (12.1, 12.9, -6, 7, 0, 1.3)], soil, .1)
bark = simple('bark', '4a3b2c', .95, .8, 14)
for (tx, ty, th) in ((-13.5, 11, 8.5), (11.5, 14, 7.5), (17.5, 5, 6.5), (-17, 2, 7)):
    bpy.ops.mesh.primitive_cone_add(radius1=.32, radius2=.12, depth=th * .75, location=(tx, ty, th * .37)); bpy.context.object.data.materials.append(bark)
    q = rng.normal(size=(110, 3)); q /= np.linalg.norm(q, axis=1)[:, None]; q *= rng.uniform(.35, 1, (110, 1)) ** .5
    cs = [(tx + a * th * .34, ty + b_ * th * .34, th * .68 + c_ * th * .30) for a, b_, c_ in q]; blob(cs, [(th * k, th * k, th * k * .7) for k in rng.uniform(.045, .10, 110)], 2400, leaf2, .075, 'tree')
far = N('downs'); ff = far.n('TexNoise', Scale=.05, Detail=6.); far.bsdf(far.mix(ff, rgb('6f8450'), rgb('a7a565')), 1.)
n = 70; X, Y = np.meshgrid(np.linspace(-420, 420, n), np.linspace(24, 520, n)); Z = 26 * np.exp(-((X + 190) / 150) ** 2 - ((Y - 330) / 130) ** 2) * 1.5 + 17 * np.exp(-((X - 60) / 110) ** 2 - ((Y - 380) / 120) ** 2) + 2 * np.sin(X / 40) * np.sin(Y / 50) - 1.2
mesh('downs', np.stack([X, Y, Z], -1).reshape(-1, 3), [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(n - 1) for j in range(n - 1)], far.m, True)

# ---------- light, camera, render
wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; nt = wd.node_tree; sky = nt.nodes.new('ShaderNodeTexSky'); sky.sky_type = 'MULTIPLE_SCATTERING'; sky.sun_disc = False; BG = nt.nodes['Background'] if 'Background' in nt.nodes else nt.nodes.new('ShaderNodeBackground'); nt.links.new(sky.outputs[0], BG.inputs[0])
sun = bpy.data.lights.new('sun', 'SUN'); sun.angle = .012; SO = bpy.data.objects.new('sun', sun); sc.collection.objects.link(SO)
cam = bpy.data.cameras.new('c'); CO = bpy.data.objects.new('c', cam); sc.collection.objects.link(CO); sc.camera = CO
rw, rh = map(int, A.res.split('x')); r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = rw, rh; cy = sc.cycles; cy.samples = A.samples; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 5; cy.transparent_max_bounces = 6; cy.use_adaptive_sampling = True; r.use_persistent_data = True
r.image_settings.file_format = 'PNG'; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
def key(t, K):
    """Smooth interpolation through (time, value...) rows."""
    ts = [k[0] for k in K]; t = min(max(t, ts[0]), ts[-1]); i = max(0, min(len(K) - 2, int(np.searchsorted(ts, t, 'right')) - 1)); u = (t - ts[i]) / (ts[i + 1] - ts[i]); u = u * u * (3 - 2 * u); a, b = np.array(K[i][1:], float), np.array(K[i + 1][1:], float); return a + (b - a) * u
if A.tall: CAM = [(0, 10.5, -19.5, 2.3, .6, -1, 5.4, 34), (.30, 6.6, -10.2, 1.7, .4, -2.8, 3.9, 30), (.55, 9.5, -8.8, 2.1, 3.0, -2.6, 3.6, 28), (.76, 12.5, -11, 2.6, 2.6, -1.6, 4.4, 29), (1, 8.5, -20.5, 2.0, .5, -1, 5.6, 34)]
else: CAM = [(0, 8.4, -16.6, 1.75, -2.2, -1, 3.9, 31), (.30, 4.9, -8.8, 1.6, -.9, -2.8, 3.0, 28), (.55, 9.2, -8.2, 2.0, 1.2, -2.6, 3.2, 25), (.76, 12.2, -10.4, 2.5, .2, -1.2, 3.8, 27), (1, 6.6, -17.6, 1.7, -2.3, -1, 4.0, 31)]
#            t   camera x y z            look-at x y z      lens
def setup(t):
    c = key(t, CAM); CO.location = c[:3]; CO.rotation_euler = (Vector(c[3:6]) - Vector(c[:3])).to_track_quat('-Z', 'Y').to_euler(); cam.lens = c[6]; cam.sensor_width = 36; cam.shift_x = 0 if A.tall else float(key(t, [(0, -.10), (.3, -.13), (.76, -.12), (1, -.10)])[0]); cam.sensor_fit = 'HORIZONTAL' if not A.tall else 'VERTICAL'
    V_BASE.outputs[0].default_value = float(key(t, [(0, -3.), (.07, -3.), (.47, 19.), (1, 19.)])[0]); V_TOP.outputs[0].default_value = float(key(t, [(0, -3.), (.42, -3.), (.80, 19.), (1, 19.)])[0])
    el, az, sg, ex, gw, sk = key(t, [(0, 24, 38, 3.3, .05, 0, 1), (.5, 30, 28, 3.2, 0, 0, 1), (.78, 17, 34, 2.9, .05, 0, 1), (.90, 5, 40, 1.4, .8, 2.2, .85), (1, 1.6, 44, .25, 1.75, 2.6, .75)])
    # az: degrees round from straight-on towards the right gable
    a = math.radians(az); e = math.radians(el); d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))); SO.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    warm = max(0, min(1, (28 - el) / 28)); sun.energy = sg; sun.color = (1, .93 - .25 * warm, .84 - .45 * warm); sky.sun_elevation = e; sky.sun_rotation = math.pi - a; BG.inputs[1].default_value = sk * .11; GLOW.inputs['Strength'].default_value = gw; sc.view_settings.exposure = ex
if A.mask or A.finish == 'plain':   # the colour picker: a white house, and a white-on-black mask of its walls
    setup(.80); V_BASE.outputs[0].default_value = V_TOP.outputs[0].default_value = 99.
    if A.mask:
        for m in bpy.data.materials:
            nt2 = m.node_tree; e2 = nt2.nodes.new('ShaderNodeEmission'); e2.inputs[0].default_value = (1, 1, 1, 1) if m == WALL else (0, 0, 0, 1); nt2.links.new(e2.outputs[0], next(q for q in nt2.nodes if q.type == 'OUTPUT_MATERIAL').inputs[0])
        BG.inputs[1].default_value = 0; sun.energy = 0; sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0
    r.filepath = f"{A.out}/house-{'mask' if A.mask else 'plain'}.png"; bpy.ops.render.render(write_still=True); sys.exit()
if A.finish:   # one still, low sun raking across the wall beside a window
    setup(.8); V_BASE.outputs[0].default_value = V_TOP.outputs[0].default_value = 99.; CO.location = (3.9, -6.0, 1.75); CO.rotation_euler = (Vector((2.35, -3.2, 1.95)) - CO.location).to_track_quat('-Z', 'Y').to_euler(); cam.shift_x = 0; cam.lens = 38
    a, e = math.radians(66), math.radians(30); d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))); SO.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); sun.energy = 4.6; r.filepath = f'{A.out}/{A.finish}.png'; bpy.ops.render.render(write_still=True); sys.exit()
import os, time; os.makedirs(A.out, exist_ok=True)
a, _, b = A.frames.partition('-')
for i in range(int(a), int(b or a) + 1, A.step):
    p = f'{A.out}/{i:03d}.png'
    if os.path.exists(p): continue
    T = time.time(); setup(i / (A.total - 1)); r.filepath = p; bpy.ops.render.render(write_still=True); print('frame', i, round(time.time() - T, 1), 's', flush=True)
