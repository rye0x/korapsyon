"""Step 2 of the card art: trims the lifted figures, mutes their yellow and finds a relief height.

  python3 tools/cards/figures.py <lifted-dir> <work-dir>

Each figure is written as RGBA, with a small grey height map beside it. The height
rises from the outline inwards, so the figure bulges like a pressed medal.
"""
import glob
import json
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from hsv import hsv_to_rgb, rgb_to_hsv  # noqa: E402



def mute_yellow(rgb):
    hsv = rgb_to_hsv(rgb)
    h, s = hsv[..., 0], hsv[..., 1]
    yellow = np.clip(1 - np.abs(h - 0.135) / 0.05, 0, 1) * np.clip((s - 0.25) / 0.2, 0, 1)
    hsv[..., 0] = h * (1 - yellow) + 0.1 * yellow
    hsv[..., 1] = s * (1 - yellow * 0.6)
    return hsv_to_rgb(hsv)


src, out = sys.argv[1:3]
os.makedirs(out, exist_ok=True)
sizes = {}
seal = np.asarray(Image.open('src/lib/assets/seal.webp').convert('RGBA')).astype(float) / 255
seal[..., :3] = mute_yellow(seal[..., :3])
Image.fromarray((seal * 255).round().astype('uint8'), 'RGBA').save(f'{out}/seal.png')
for path in sorted(glob.glob(f'{src}/*.png')):
    name = os.path.splitext(os.path.basename(path))[0]
    im = Image.open(path).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox())
    im.thumbnail((860, 860), Image.LANCZOS)
    px = np.asarray(im).astype(float) / 255
    rgb = mute_yellow(px[..., :3])
    # Tighten the edge by a pixel, which drops the fringe of the old background.
    alpha = np.clip((px[..., 3] - 0.35) / 0.5, 0, 1)
    figure = Image.fromarray((np.dstack([rgb, alpha]) * 255).round().astype('uint8'), 'RGBA')
    figure.save(f'{out}/{name}.png')

    solid = Image.fromarray((alpha * 255).astype('uint8'))
    pad = 160
    canvas = Image.new('L', (solid.width + 2 * pad, solid.height + 2 * pad))
    canvas.paste(solid, (pad, pad))
    if '_' not in name:  # busts are cut flat at the chest: carry them on so they do not curl under
        canvas.paste(solid.crop((0, solid.height - 2, solid.width, solid.height)).resize((solid.width, pad)), (pad, pad + solid.height))
    height = np.zeros((canvas.height, canvas.width))
    for radius, weight in ((10, 0.2), (30, 0.3), (75, 0.5)):
        blur = np.asarray(canvas.filter(ImageFilter.GaussianBlur(radius))).astype(float) / 255
        height += weight * np.clip((blur - 0.5) * 2, 0, 1)
    height = height[pad:-pad, pad:-pad]
    height /= max(height.max(), 1e-6)
    relief = Image.fromarray((height * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(4))
    relief.resize((192, round(192 * im.height / im.width)), Image.LANCZOS).save(f'{out}/{name}.height.png')
    sizes[name] = [im.width, im.height]
json.dump(sizes, open(f'{out}/sizes.json', 'w'), indent=1)
print(len(sizes), 'figures')
