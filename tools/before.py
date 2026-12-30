"""Makes the two 'before' pictures: real photos of a finished room and house, with real photos of
damaged walls laid over the plaster only. python before.py PHOTODIR OUTDIR"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
S, O = sys.argv[1:3]; W = 1600
def load(i): m = Image.open(f'{S}/{i}.jpg').convert('RGB'); return m.resize((W, m.height * W // m.width), Image.LANCZOS)
def arr(m): return np.asarray(m, np.float32) / 255
def warp(tex, quad, size):
    """Lay a texture onto a four-cornered wall (top left, top right, bottom right, bottom left)."""
    w, h = tex.size; src = [(0, 0), (w, 0), (w, h), (0, h)]; A, B = [], []
    for (x, y), (u, v) in zip(quad, src): A += [[x, y, 1, 0, 0, 0, -u*x, -u*y], [0, 0, 0, x, y, 1, -v*x, -v*y]]; B += [u, v]
    return tex.transform(size, Image.PERSPECTIVE, np.linalg.solve(np.array(A, float), np.array(B, float)).tolist(), Image.BICUBIC)
def mask(size, add, cut=(), k=W / 1400, soft=1.2):
    m = Image.new('L', size); d = ImageDraw.Draw(m)
    for p in add: d.polygon([(x * k, y * k) for x, y in p], fill=255)
    for p in cut: d.polygon([(x * k, y * k) for x, y in p], fill=0)
    return arr(m.filter(ImageFilter.GaussianBlur(soft)))[..., None]
def age(base, tex, m, strength=1., white=.86):
    lum = base.mean(-1, keepdims=True); t = tex / np.percentile(tex[tex.sum(-1) > .05], 88)
    worn = np.clip(lum / white, 0, 1.15) * t; return base * (1 - m * strength) + worn * m * strength
k = W / 1400; box = lambda a, b, c, d: [(a, b), (c, b), (c, d), (a, d)]
# room
im = load(7031616); sz = im.size; r = arr(im)
L = [(-0, -312), (452, 183), (458, 575), (0, 787)]; R = [(924, 183), (1400, -350), (1400, 806), (918, 575)]; B = [(452, 183), (924, 183), (918, 575), (458, 575)]; C = [(0, -312), (1400, -350), (924, 183), (452, 183)]
win = box(536, 195, 848, 558)
for quad, t, cut in ((L, 14990894, ()), (R, 18841688, ()), (B, 14990899, (win,)), (C, 14990899, ())):
    tx = Image.open(f'{S}/{t}.jpg').convert('RGB')
    if t == 18841688: tx = Image.blend(tx, Image.new('RGB', tx.size, (196, 176, 150)), .22)
    r = age(r, arr(warp(tx, [(x * k, y * k) for x, y in quad], sz)), mask(sz, [quad], cut), 1 if quad is not C else .85)
fl = mask(sz, [[(458, 588), (918, 588), (1400, 850), (1400, 934), (0, 934), (0, 822)]]); rng = np.random.default_rng(4)
n = sum(np.asarray(Image.fromarray((rng.random((s, s * 2)) * 255).astype('uint8')).resize(sz, Image.BICUBIC), np.float32) / 255 * a for s, a in ((5, .55), (14, .25), (300, .2)))[..., None]
dust = np.clip((n - .3) * 1.3, 0, .5); r = r * (1 - fl * dust) + fl * dust * np.array([.62, .57, .50]) * (.75 + .5 * n)
r = r * np.array([.93, .89, .82])
Image.fromarray((np.clip(r, 0, 1) * 255).astype('uint8')).save(f'{O}/room-before.png'); im.save(f'{O}/room-after.png')
# house
im = load(145661); sz = im.size; h = arr(im)
wall = [(160, 262), (420, 76), (556, 0), (902, 0), (1042, 78), (1276, 237), (1282, 290), (1310, 790), (322, 790), (334, 460), (158, 460)]
cut = [[(439, 117), (636, 0), (812, 0), (1007, 117), (1020, 360), (427, 360)], box(400, 361, 1050, 413), [(426, 412), (1020, 412), (1034, 771), (413, 771)], [(125, 215), (190, 215), (190, 238), (166, 262), (166, 290), (118, 290)]]
m = mask(sz, [wall], cut, soft=.8)
a = Image.open(f'{S}/14990894.jpg').convert('RGB').resize(sz, Image.LANCZOS); b = Image.open(f'{S}/18321395.jpg').convert('RGB')
t = arr(a) * .55 + arr(a).mean(-1, keepdims=True) * .45
hb = age(h, t, m, .95, .84); Image.fromarray((np.clip(hb * np.array([.93, .92, .90]), 0, 1) * 255).astype('uint8')).save(f'{O}/house-before.png'); im.save(f'{O}/house-after.png')
al = Image.new('RGBA', sz, (0, 0, 0, 255)); al.putalpha(Image.fromarray((m[..., 0] * 255).astype('uint8'))); al.save(f'{O}/house-mask.png')
