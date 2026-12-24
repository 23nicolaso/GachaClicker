#!/usr/bin/env python3
"""Cuts every card painting into one enormous stained-glass window.

The window is an 11 x 6 grid of panes laid out in window.json. The leading, the
gold rose tracery and the light are drawn in *window* coordinates, so a line
that leaves one card enters its neighbour at exactly the same place. Each realm
(row) pulls its paintings towards one palette, which is what makes art from
several different styles sit together.

    pip install opencv-python-headless numpy scipy
    python3 art/build_window.py            # everything
    python3 art/build_window.py grandma    # only some cards

Reads  src/assets/*           (the original paintings, never modified)
Writes src/art/full/<id>.webp  480 x 640, for the detail view
       src/art/thumb/<id>.webp 240 x 320, for decks and grids
       src/art/cookie.webp, src/art/mystic.webp, public/favicon.png
"""
import json
import sys
from multiprocessing import Pool
from pathlib import Path

import cv2
import numpy as np
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parent.parent
SPEC = json.loads((ROOT / "art/window.json").read_text())
W, H = 480, 640
ROWS, COLS = len(SPEC["rows"]), len(SPEC["rows"][0])
# The rose is centred on the Queen, the middle pane of the third row.
CX, CY = COLS * W / 2, 2.5 * H

# Shadow -> light ramps, one per realm.
PALETTES = {
    "heavens": ["0b1230", "23407e", "5a8fd0", "f3cf86", "fffbe8"],
    "mystic": ["0a0a24", "2a1a62", "6a35a8", "5cc6cf", "eafcf0"],
    "kingdom": ["120a18", "43153a", "99283f", "e0934a", "fff0cf"],
    "forge": ["0c1214", "153e45", "2b7a78", "d98f45", "ffeccb"],
    "hearth": ["17120c", "43351a", "94702c", "ecb24e", "fff0cc"],
    "underworld": ["0a0612", "2b0f33", "7a1838", "d8452f", "ffc27a"],
}


def ramp(stops):
    rgb = np.array([[int(s[i:i + 2], 16) for i in (4, 2, 0)] for s in stops], np.float32)
    xs = np.linspace(0, 255, len(stops))
    return np.stack([np.interp(np.arange(256), xs, rgb[:, c]) for c in range(3)], 1).astype(np.float32)


RAMPS = {k: ramp(v) for k, v in PALETTES.items()}


def make_shards(rng):
    """Seed points on jittered rings, so the glass cracks outward from the rose."""
    pts = []
    for i, r in enumerate(np.arange(120, 4200, 150)):
        n = max(8, int(2 * np.pi * r / 170))
        a = (np.arange(n) + .5 * (i % 2)) / n * 2 * np.pi + rng.normal(0, .12 / max(1, r / 400), n)
        rr = r + rng.normal(0, 34, n)
        pts.append(np.stack([CX + rr * np.cos(a), CY + rr * np.sin(a)], 1))
    return np.vstack(pts)


_rng = np.random.default_rng(7)
SHARDS = make_shards(_rng)
TREE = cKDTree(SHARDS)
SHADE = _rng.normal(0, 1, len(SHARDS)).astype(np.float32)
TINT = _rng.normal(0, 1, (len(SHARDS), 3)).astype(np.float32)
_n = np.pad(_rng.normal(0, 1, (H, W)).astype(np.float32), 24, mode="wrap")
_n = cv2.GaussianBlur(_n, (0, 0), 5)[24:-24, 24:-24]
GRAIN = _n / _n.std()

RINGS = (300, 960, 1620, 2280, 2940, 3600)
PETALS = ((300, 8), (960, 16), (1620, 24), (2280, 32), (2940, 40))


def tracery(rad, th):
    d = np.full(rad.shape, 1e9, np.float32)
    for r in RINGS:
        d = np.minimum(d, np.abs(rad - r))
    for r0, n in PETALS:
        d = np.minimum(d, np.abs(rad - (r0 + 300 * np.abs(np.sin(th * n / 2)))) * .8)
    return d


def crop(spec):
    im = cv2.imread(str(ROOT / "src/assets" / spec["src"]))
    h, w = im.shape[:2]
    s = min(w / 3, h / 4) / spec.get("zoom", 1)
    cw, ch = int(s * 3), int(s * 4)
    x, y = int((w - cw) * spec.get("cx", .5)), int((h - ch) * spec.get("cy", .4))
    return cv2.resize(im[y:y + ch, x:x + cw], (W, H), interpolation=cv2.INTER_AREA)


def over(img, color, alpha):
    a = alpha[..., None]
    return img * (1 - a) + np.asarray(color, np.float32) * a


def saturate(img, k):
    hsv = cv2.cvtColor(np.clip(img, 0, 255).astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[..., 1] = np.clip(hsv[..., 1] * k, 0, 255)
    return cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)


def pane(spec, realm, col, row):
    im = cv2.bilateralFilter(crop(spec), 7, 28, 7)
    grey = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    grey = cv2.createCLAHE(1.5, (4, 4)).apply(grey)
    toned = RAMPS[realm][grey]
    # Ink drawings have no colour of their own, so the realm supplies all of it.
    k = .92 if spec.get("mono") else spec.get("tone", .36)
    img = im.astype(np.float32) * (1 - k) + toned * k

    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    wx, wy = x + col * W, y + row * H
    rad, th = np.hypot(wx - CX, wy - CY), np.arctan2(wy - CY, wx - CX)
    dist, idx = TREE.query(np.stack([wx.ravel(), wy.ravel()], 1), k=2)
    gap = np.linalg.norm(SHARDS[idx[:, 0]] - SHARDS[idx[:, 1]], axis=1)
    edge = ((dist[:, 1] ** 2 - dist[:, 0] ** 2) / (2 * gap)).reshape(H, W).astype(np.float32)
    shard = idx[:, 0].reshape(H, W)

    # Leading fades where the painting is busy, and nearly vanishes over faces.
    gx, gy = cv2.Sobel(grey, cv2.CV_32F, 1, 0), cv2.Sobel(grey, cv2.CV_32F, 0, 1)
    busy = cv2.GaussianBlur(np.hypot(gx, gy), (0, 0), 14)
    quiet = 1 - np.clip(busy / np.percentile(busy, 85), 0, 1) * .7
    clear = np.ones((H, W), np.float32)
    for fx, fy, fr in spec.get("faces", []):
        d = np.hypot((x - fx * W), (y - fy * H) * .85) / (fr * W)
        clear = np.minimum(clear, np.clip((d - .85) / .45, 0, 1))
    # Never fade at the border: that is where neighbours have to meet.
    rim = np.minimum.reduce([x, y, W - 1 - x, H - 1 - y])
    clear = np.maximum(clear, np.clip(1 - rim / 36, 0, 1))
    quiet = quiet * clear

    img *= (1 + SHADE[shard] * .10 * quiet)[..., None] * (1 + TINT[shard] * .035)
    img += (np.clip(1 - np.abs(edge - 3.2) / 1.6, 0, 1) * quiet)[..., None] * 38
    img = over(img, (18, 9, 12), np.clip(1.9 - edge, 0, 1) * (.22 * clear + .68 * quiet))

    t, a = tracery(rad, th), (.5 + .5 * quiet) * clear
    img = over(img, (22, 10, 14), np.clip(6.5 - t, 0, 1) * a)
    gold = np.array([92, 176, 238], np.float32) * (1 + .22 * np.clip(GRAIN, -1.5, 1.5))[..., None]
    g = (np.clip(3.2 - t, 0, 1) * a)[..., None]
    img = img * (1 - g) + gold * g

    img *= (1 + .02 * GRAIN)[..., None]
    img += (np.exp(-(rad / 1900) ** 2) * 14)[..., None] * np.array([.6, .85, 1.], np.float32)
    return saturate(img, 1.16)


def build_pane(job):
    spec, realm, col, row = job
    out = pane(spec, realm, col, row)
    webp = [cv2.IMWRITE_WEBP_QUALITY, 82]
    cv2.imwrite(str(ROOT / f"src/art/full/{spec['id']}.webp"), out, webp)
    small = cv2.resize(out, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
    cv2.imwrite(str(ROOT / f"src/art/thumb/{spec['id']}.webp"), small, webp)
    return spec["id"]


def rose_cookie(size, dough, chips, seed):
    """The clickable cookie: a rose window glazed in dough and chocolate."""
    rng = np.random.default_rng(seed)
    S = size * 2
    y, x = np.mgrid[0:S, 0:S].astype(np.float32)
    x, y = (x - S / 2) / (S / 2), (y - S / 2) / (S / 2)
    r, th = np.hypot(x, y), np.arctan2(y, x)
    rim = .93 + .012 * np.sin(th * 12) + .006 * np.sin(th * 29 + 1)

    # Glass: 3 rings of petals between a centre boss and a braided outer band.
    lines = np.full(r.shape, 1e9, np.float32)
    cell = np.zeros(r.shape, np.int32)
    for i, (lo, hi, n) in enumerate(((.17, .44, 6), (.44, .72, 12), (.72, .86, 24))):
        inside = (r >= lo) & (r < hi)
        seg = np.floor((th / (2 * np.pi) + .5) * n + .5 * (i % 2)).astype(np.int32) % n
        frac = ((th / (2 * np.pi) + .5) * n + .5 * (i % 2)) % 1
        arch = lo + (hi - lo) * np.sqrt(np.clip(1 - (2 * frac - 1) ** 2, 0, 1)) * .96
        spoke = np.minimum(frac, 1 - frac) * 2 * np.pi * r / n
        lines = np.where(inside, np.minimum.reduce([lines, spoke, np.abs(r - arch) * .85]), lines)
        cell = np.where(inside, (i + 1) * 100 + seg * 2 + (r > arch), cell)
    for ring in (.17, .44, .72, .86):
        lines = np.minimum(lines, np.abs(r - ring))
    cell = np.where(r >= .86, 900, cell)

    tone = rng.normal(0, 1, 1000).astype(np.float32)[cell]
    light = np.clip(1.05 - np.hypot(x + .32, y + .36) * .55, 0, 1)
    v = np.clip(.34 + light * .44 + tone * .055 - np.clip(r - .7, 0, 1) * .55, 0, 1)
    img = ramp(dough)[(v * 255).astype(np.uint8)]

    n = cv2.GaussianBlur(rng.normal(0, 1, (S, S)).astype(np.float32), (0, 0), S / 130)
    n /= n.std()
    img *= (1 + .045 * n + .10 * cv2.Sobel(n, cv2.CV_32F, 1, 0) * 2)[..., None]

    img = over(img, (26, 14, 22), np.clip((.0125 - lines) * S / 3, 0, 1))
    img = over(img, (96, 186, 246), np.clip((.0055 - lines) * S / 3, 0, 1))

    # Chocolate: faceted jewels set in the petals, each with its own lead line.
    spots = [(0, 0, .125)] + [(.315, a * np.pi / 3 + .52, .072) for a in range(6)] \
        + [(.60, a * np.pi / 6 + (0 if a % 2 else .06), .058 if a % 2 else .078) for a in range(12)]
    choc = ramp(chips)
    for pr, pa, ps in spots:
        px, py = pr * np.cos(pa), pr * np.sin(pa)
        dx, dy, spin = x - px, y - py, rng.uniform(0, 6)
        a = np.arctan2(dy, dx) + spin
        k = 7
        poly = np.hypot(dx, dy) * np.cos((a % (2 * np.pi / k)) - np.pi / k) / np.cos(np.pi / k)
        d = poly / ps
        facet = np.floor(a / (2 * np.pi / k))
        lum = np.where(d < .5, .62, .34 + .26 * np.cos(facet * 2 * np.pi / k - spin + 2.3))
        body = choc[(np.clip(lum + .05 * n, 0, 1) * 255).astype(np.uint8)]
        img = over(img, (22, 10, 16), np.clip((1.22 - d) * ps * S / 3, 0, 1))
        m = np.clip((1 - d) * ps * S / 3, 0, 1)[..., None]
        img = img * (1 - m) + body * m
        img = over(img, (235, 235, 255), np.clip(1 - np.hypot(dx + ps * .25, dy + ps * .3) / (ps * .16), 0, 1) * .8)

    # Lit outer edge and a soft sheen, then the silhouette.
    img = over(img, (26, 14, 22), np.clip((r - rim + .03) * S / 4, 0, 1))
    img = over(img, (96, 186, 246), np.clip((.008 - np.abs(r - rim + .017)) * S / 4, 0, 1))
    img += (np.exp(-(((x + .3) / .42) ** 2 + ((y + .42) / .26) ** 2)) * 34)[..., None]
    alpha = np.clip((rim - r) * S / 4, 0, 1) * 255
    out = np.dstack([np.clip(img, 0, 255), alpha]).astype(np.uint8)
    return cv2.resize(out, (size, size), interpolation=cv2.INTER_AREA)


def main():
    only = set(sys.argv[1:])
    for d in ("src/art/full", "src/art/thumb", "public"):
        (ROOT / d).mkdir(parents=True, exist_ok=True)
    jobs = [(s, SPEC["realms"][r], c, r) for r, line in enumerate(SPEC["rows"]) for c, s in enumerate(line)
            if not only or s["id"] in only]
    with Pool() as pool:
        for done in pool.imap_unordered(build_pane, jobs):
            print(done, end=" ", flush=True)
    if not only or "cookie" in only:
        cookie = rose_cookie(640, ["2a1208", "8a4516", "d98a33", "ffcf78", "fff3cf"], ["120608", "3a1614", "7c3524", "c9764a"], 3)
        mystic = rose_cookie(160, ["150a3a", "4a2596", "9a5ce0", "6fe0e0", "f4ffff"], ["0a0820", "1c1a5c", "3f62c8", "a8f0ff"], 5)
        cv2.imwrite(str(ROOT / "src/art/cookie.webp"), cookie, [cv2.IMWRITE_WEBP_QUALITY, 88])
        cv2.imwrite(str(ROOT / "src/art/mystic.webp"), mystic, [cv2.IMWRITE_WEBP_QUALITY, 88])
        cv2.imwrite(str(ROOT / "public/favicon.png"), cv2.resize(cookie, (64, 64), interpolation=cv2.INTER_AREA))
    print()


if __name__ == "__main__":
    cv2.setNumThreads(1)
    main()
