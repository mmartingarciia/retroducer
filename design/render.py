"""Dibuja vistas isométricas a escala de los modelos de design/out."""
import json
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
SCALE, SS = 7.0, 2                     # píxeles por mm, y suavizado
BG = (255, 246, 220)
LIGHT = np.array([-0.35, -0.5, 0.8]) / np.linalg.norm([-0.35, -0.5, 0.8])


def camera(left=False):
    az, el = np.radians(-135 if left else -60), np.radians(35.264)
    d = np.array([np.cos(el) * np.cos(az), np.cos(el) * np.sin(az), np.sin(el)])
    right = np.cross([0, 0, 1.0], d)
    right /= np.linalg.norm(right)
    return np.array([right, np.cross(d, right), d])


def draw(meshes, offsets, view, scale=SCALE):
    k = scale * SS
    scene = []
    for name, m in meshes.items():
        if name not in offsets:
            continue
        o = np.array([0, 0, offsets[name]])
        scene.append(((np.array(m["v"]) + o) @ view.T, np.array(m["t"]),
                      [(np.array(e) + o) @ view.T for e in m["e"]], np.array(m["c"], float)))
    lo = np.min([s[0].min(0) for s in scene], 0)
    hi = np.max([s[0].max(0) for s in scene], 0)
    w, h = (int(np.ceil((hi[i] - lo[i]) * k)) + 8 for i in (0, 1))
    img = np.full((h, w, 3), BG, float)
    depth = np.full((h, w), -1e9)

    def px(p):
        return (p[..., 0] - lo[0]) * k + 4, (hi[1] - p[..., 1]) * k + 4

    for v, tris, _, color in scene:
        X, Y = px(v)
        Z = v[:, 2]
        n = np.cross(v[tris[:, 1]] - v[tris[:, 0]], v[tris[:, 2]] - v[tris[:, 0]])
        size = np.linalg.norm(n, axis=1)
        ok = size > 1e-9
        tris, n = tris[ok], n[ok] / size[ok, None]
        n[n[:, 2] < 0] *= -1
        shade = 0.72 + 0.5 * np.clip(n @ (view @ LIGHT), 0, 1)
        for t, s in zip(tris, shade):
            x, y, z = X[t], Y[t], Z[t]
            x0, x1 = int(x.min()), min(int(x.max()) + 1, w - 1)
            y0, y1 = int(y.min()), min(int(y.max()) + 1, h - 1)
            det = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
            if abs(det) < 1e-9:
                continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
            a = ((y[1] - y[2]) * (gx - x[2]) + (x[2] - x[1]) * (gy - y[2])) / det
            b = ((y[2] - y[0]) * (gx - x[2]) + (x[0] - x[2]) * (gy - y[2])) / det
            zz = a * z[0] + b * z[1] + (1 - a - b) * z[2]
            area = depth[y0:y1 + 1, x0:x1 + 1]
            hit = (a >= -1e-6) & (b >= -1e-6) & (a + b <= 1 + 1e-6) & (zz > area)
            area[hit] = zz[hit]
            img[y0:y1 + 1, x0:x1 + 1][hit] = np.minimum(color * s, 255)
    for _, _, edges, color in scene:
        for e in edges:
            for p, q in zip(e[:-1], e[1:]):
                n = max(2, int(np.linalg.norm((q - p)[:2]) * k) + 1)
                pts = p + (q - p) * np.linspace(0, 1, n)[:, None]
                x, y = (c.astype(int) for c in px(pts))
                seen = pts[:, 2] > depth[y, x] - 0.12
                img[y[seen], x[seen]] = color * 0.45
    im = Image.fromarray(img.astype("uint8"))
    return im.resize((w // SS, h // SS), Image.LANCZOS)


def font(size):
    for f in ("/usr/share/fonts/TTF/DejaVuSans.ttf", "/usr/share/fonts/noto/NotoSans-Regular.ttf"):
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default(size)


def row(images, title, gap=50):
    w = max(sum(i.width for i in images) + gap * (len(images) + 1), 700)
    h = max(i.height for i in images) + 110
    sheet = Image.new("RGB", (w, h), BG)
    ImageDraw.Draw(sheet).text((gap, 24), title, fill=(107, 29, 20), font=font(28))
    x = gap
    for i in images:
        sheet.paste(i, (x, 80 + (h - 110 - i.height) // 2))
        x += i.width + gap
    return sheet


data = json.load(open(os.path.join(OUT, "reproductor.json")))
m, size = data["meshes"], data["size"]
title = f'{size["largo"]:.1f} x {size["alto"]:.1f} x {size["grosor"]:.1f} mm'.replace(".", ",")

whole = {p: 0 for p in m}
row([draw(m, whole, camera()), draw(m, whole, camera(left=True))], title).save(os.path.join(OUT, "vista-cerrado.png"))

lift = dict(tapa=-14, bateria=0, lector_sd=0, encoder=24, placa=24, carcasa=52, tuerca=68, perilla=78)
row([draw(m, lift, camera())], title).save(os.path.join(OUT, "vista-desarmado.png"))

# Dadas vuelta, para ver los soportes de adentro del frente y los tornillos de la tapa
from_back = camera() * np.array([1, -1, -1])
row([draw(m, {p: 0}, from_back) for p in ("carcasa", "tapa")], "Frente por dentro y tapa por fuera").save(
    os.path.join(OUT, "vista-dorso.png"))
