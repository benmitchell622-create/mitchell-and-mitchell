"""Generates every wall texture on the site (brick, plaster, render finishes).
Run: python3 tools/textures.py   (needs numpy + pillow). Output: static/img/"""
import numpy as np
from PIL import Image, ImageDraw
from pathlib import Path
OUT = Path(__file__).resolve().parent.parent / "static" / "img"
R = np.random.default_rng(1066)

def noise(h, w, beta, ax=1.0, ay=1.0, lo=0.0):
    """Power-law noise; ax/ay stretch it; lo cuts big blotches."""
    fy = np.fft.fftfreq(h)[:, None] * ay * 1000
    fx = np.fft.rfftfreq(w)[None, :] * ax * 1000
    f = np.sqrt(fx**2 + fy**2); f[0, 0] = 1
    amp = f ** (-beta / 2); amp[f < lo] = 0; amp[0, 0] = 0
    s = (R.normal(size=f.shape) + 1j * R.normal(size=f.shape)) * amp
    n = np.fft.irfft2(s, s=(h, w)); return (n - n.mean()) / n.std()

def light(H, k, lx=-.75, ly=-.6, lz=.75):
    gy, gx = np.gradient(H); gx, gy = gx * k, gy * k
    d = np.sqrt(gx**2 + gy**2 + 1); L = np.array([lx, ly, lz]); L /= np.linalg.norm(L)
    return (-gx * L[0] - gy * L[1] + L[2]) / d / L[2]

def tint(shade, rgb, var=0):
    c = np.array(rgb, float)[None, None] * (np.clip(shade, .25, 1.35) + var)[..., None]
    return np.clip(c, 0, 255)

def trowel_marks(h, w, n, amp=1.0):
    """Long shallow arcs left by a steel trowel."""
    im = Image.new("L", (w, h), 128); d = ImageDraw.Draw(im)
    for _ in range(n):
        r = R.integers(w // 4, w); x, y = R.integers(-w // 3, w), R.integers(-h // 3, h)
        a = R.integers(180, 300); g = int(128 + R.normal() * 26 * amp)
        d.arc([x, y, x + r, y + r * .7], a, a + R.integers(30, 80), fill=int(np.clip(g, 40, 216)), width=int(R.integers(1, 4)))
    from PIL import ImageFilter
    return np.asarray(im.filter(ImageFilter.GaussianBlur(1.3)), float) / 128 - 1

def plaster(h, w, rgb=(236, 231, 219)):
    H = noise(h, w, 4.6, 1, 1.8) * 16 + noise(h, w, 1.4, lo=60) * .07 + trowel_marks(h, w, 200) * 1.1
    return tint(light(H, .3), rgb, noise(h, w, 3.4) * .02)

def brick(h, w, bw=168, bh=54, m=9):
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    xx += noise(h, w, 2.6) * 1.8; yy += noise(h, w, 2.6) * 1.8
    row = np.floor(yy / bh).astype(int); half = bw / 2
    # Flemish-ish bond: stretcher + header repeating
    unit = bw + half; x = xx + (row % 2) * (unit / 2) + 900; u = np.floor(x / unit).astype(int); fx = x - u * unit
    head = fx > bw; lx = np.where(head, fx - bw, fx); wd = np.where(head, half, bw); ly = yy - row * bh
    e = np.minimum(np.minimum(lx, wd - lx), np.minimum(ly, bh - ly)) - m / 2
    mask = np.clip(e / 3.2, 0, 1)
    ident = ((u * 2 + head) * 7919 + row * 104729) % 997
    pal = np.array([[164, 82, 58], [148, 70, 50], [176, 97, 68], [130, 62, 48], [158, 88, 66], [112, 60, 52], [184, 110, 78]], float)
    base = pal[ident % 7] * (0.92 + (ident % 13) / 75)[..., None]
    g = noise(h, w, 1.5, lo=25); p = np.clip(noise(h, w, 2, lo=40) - 1.5, 0, 1)
    H = mask * 9 + g * .8 * mask - p * 5 + noise(h, w, 1.2, lo=70) * (1 - mask) * 1.0
    col = base * mask[..., None] + np.array([198, 186, 164.]) * (1 - mask[..., None])
    col *= (1 + noise(h, w, 2.4) * .05)[..., None]
    return np.clip(col * np.clip(light(H, .5), .3, 1.4)[..., None], 0, 255)

def save(a, name, q=74):
    im = Image.fromarray(a.astype("uint8")); im.save(OUT / f"{name}.webp", quality=q, method=6); return im

def compose(h, w, name, vertical):
    P, B = plaster(h, w), brick(h, w)
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    n = noise(h, w, 2.7, 1, 1) * 16 + noise(h, w, 1.8, lo=14) * 4
    if vertical: edge = h * .60 + np.sin(xx / w * 7) * 22 - yy
    else: edge = w * .555 + np.sin(yy / h * 9) * 34 + np.sin(yy / h * 3 + 1) * 40 - xx
    d = edge + n; m = np.clip(d / 2.5, 0, 1)
    sh = np.clip(1 - np.clip(-d, 0, 26) / 26, 0, 1) * .55 * (d < 2)     # plaster's cast shadow on brick
    lip = np.clip(1 - np.abs(d - 7) / 7, 0, 1) * .07                    # bright rounded lip
    out = B * (1 - sh)[..., None] * (1 - m[..., None]) + P * (1 + lip)[..., None] * m[..., None]
    if vertical:  # phones: smaller file, loads fast on mobile data
        Image.fromarray(np.clip(out, 0, 255).astype("uint8")).resize((720, 1040), Image.LANCZOS).save(OUT / f"{name}-wall.webp", quality=34, method=6)
    else: save(np.clip(out, 0, 255), f"{name}-wall", 58); save(P, f"{name}-plaster", 62)
    return out

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    w = compose(1000, 1800, "hero", False); compose(1300, 900, "hero-m", True)
    og = Image.fromarray(np.clip(w, 0, 255).astype("uint8")).crop((250, 60, 1750, 847)).resize((1200, 630)); og.save(OUT / "og-base.jpg", quality=88)
    save(brick(560, 560, 130, 44, 8), 'brick', 60)
    S = 720
    F = {
     "skim": lambda: plaster(S, S, (226, 205, 186)),
     "lime": lambda: tint(light(noise(S, S, 4.2) * 14 + noise(S, S, 1.6, lo=30) * .45 + trowel_marks(S, S, 90) * 2, .4), (233, 224, 200), noise(S, S, 3) * .03),
     "monocouche": lambda: tint(light(noise(S, S, 1.4, lo=45) * .8 - np.clip(noise(S, S, 1.6, lo=60) - 1.6, 0, 2) * 4, .5), (222, 200, 160)),
     "silicone": lambda: tint(light(noise(S, S, 2, lo=110) * .7, .5), (190, 200, 192)),
     "sand-cement": lambda: tint(light(noise(S, S, 1.2, lo=60) * .5 + noise(S, S, 4) * 9, .5), (166, 160, 148), noise(S, S, .2) * .03),
     "roughcast": lambda: tint(light(np.clip(noise(S, S, 3.4, lo=26), -.4, 3) * 5 + noise(S, S, 1.4, lo=90) * .3, .33), (232, 227, 214)),
    }
    for k, f in F.items(): save(np.asarray(Image.fromarray(np.clip(f(), 0, 255).astype("uint8")).resize((560, 560), Image.LANCZOS)), f"finish-{k}", 52)
