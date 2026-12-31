"""Builds the main-menu panel art from the ivory cards: grey figures on white.

The menu multiplies this art over each panel's colour, so white keeps the colour
and the figures print over it in shadow, like ink on a coloured poster.
Run from src/lib/assets:  python3 ../../../tools/menu-art.py
"""
import numpy as np
from PIL import Image, ImageFilter

PANELS = {
    'join': ('cards-ivory/characters/good-politician.webp', (0.2, 0.07, 0.93, 0.565)),
    'create': ('cards-ivory/characters/president.webp', (0.2, 0.07, 0.93, 0.565)),
    'spectate': ('cards-ivory/characters/ombudsperson.webp', (0.2, 0.07, 0.93, 0.565)),
    'rejoin': ('cards-ivory/characters/citizen.webp', (0.2, 0.07, 0.93, 0.565)),
    'characters': ('cards-ivory/characters/bad-politician.webp', (0.2, 0.07, 0.93, 0.565)),
    'projects': ('cards-ivory/projects/health__large__public-hospital-expansion.webp', (0.12, 0.18, 0.92, 0.65)),
    'rules': ('cards-ivory/characters/lawyer.webp', (0.2, 0.07, 0.93, 0.565)),
}

for name, (path, (l, t, r, b)) in PANELS.items():
    im = Image.open(path).convert('RGB')
    w, h = im.size
    im = im.crop((int(l * w), int(t * h), int(r * w), int(b * h)))
    side = min(im.size)
    x0, y0 = (im.width - side) // 2, (im.height - side) // 2
    im = im.crop((x0, y0, x0 + side, y0 + side)).resize((720, 720), Image.LANCZOS)
    lum = np.asarray(im.convert('L')).astype(float) / 255
    # Paper and woven background go to white; figures keep their shading.
    lum = np.clip((lum - 0.08) / 0.62, 0, 1) ** 1.35
    Image.fromarray((lum * 255).astype(np.uint8)).save(f'tiles/{name}.webp', quality=80)
    print(name)
