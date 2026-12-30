"""Turns rendered PNGs into the small WebP files the site uses. python pack.py RENDERDIR"""
import sys, glob
from pathlib import Path
from PIL import Image
S = Path(sys.argv[1]); O = Path(__file__).resolve().parents[2] / 'static'; (O / 'img').mkdir(exist_ok=True)
def put(src, dst, size=None, q=66):
    im = Image.open(src).convert('RGB')
    if size: im = im.resize(size, Image.LANCZOS)
    im.save(dst, quality=q, method=6)
for d, k, q in (('wide', 'w', 58), ('tall', 't', 54)):
    F = sorted(glob.glob(str(S / d / '*.png'))); (O / 'film' / k).mkdir(parents=True, exist_ok=True)
    for f in F: put(f, O / 'film' / k / (Path(f).stem + '.webp'), q=q)
    if d == 'wide' and len(F) == 64:
        Image.open(F[62]).convert('RGB').crop((0, 24, 1280, 696)).resize((1200, 630), Image.LANCZOS).save(O / 'img/og-base.jpg', quality=90)
