"""Recolours the card art from yellow to ivory, and the PRESIDENT lettering to red.

Run from the repo root; pass part of a file name to redo only those cards:
  python3 tools/recolor-cards.py [name]
"""
import glob
import os
import sys

import numpy as np
from PIL import Image

from hsv import hsv_to_rgb, rgb_to_hsv

SRC = 'src/lib/assets/cards'
DST = 'src/lib/assets/cards-ivory'

for f in sorted(glob.glob(f'{SRC}/**/*.webp', recursive=True)):
    if len(sys.argv) > 1 and sys.argv[1] not in f: continue
    im = Image.open(f).convert('RGB'); a = np.asarray(im).astype(float) / 255
    hsv = rgb_to_hsv(a); h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    w = np.clip(1 - np.abs(h - 0.135) / 0.045, 0, 1) * np.clip((s - 0.25) / 0.2, 0, 1)
    # Yellow becomes aged case-file ivory, a touch darker so the art keeps its depth.
    nh = h * (1 - w) + 0.1 * w; ns = s * (1 - w) + s * 0.2 * w; nv = v * (1 - w) + np.clip(v * 0.97, 0, 1) * w
    if f.endswith('president.webp'):
        # The PRESIDENT title is yellow lettering: make it blood red so it still reads on ivory.
        H = a.shape[0]; rows = np.zeros(a.shape[:2]); rows[int(H * 0.585):int(H * 0.66), :] = 1
        wr = np.clip(1 - np.abs(h - 0.15) / 0.06, 0, 1) * rows * np.clip((s - 0.5) / 0.15, 0, 1) * np.clip((v - 0.7) / 0.12, 0, 1)
        nh = nh * (1 - wr) + 0.004 * wr; ns = ns * (1 - wr) + 0.9 * wr; nv = nv * (1 - wr) + 0.62 * wr
    out = hsv_to_rgb(np.stack([nh, ns, nv], -1))
    d = f.replace(SRC, DST); os.makedirs(os.path.dirname(d), exist_ok=True)
    Image.fromarray((out * 255).clip(0, 255).astype('uint8')).save(d, quality=86, method=6)
    print(d)
