"""Step 1 of the card art: cuts the illustration out of each original card scan.

  python3 tools/cards/crop.py <work-dir>
"""
import glob
import os
import sys

from PIL import Image

out = f'{sys.argv[1]}/crop'
os.makedirs(out, exist_ok=True)
# Shares of the card that hold the picture: left, top, right, bottom.
BOXES = {
    'character': (0.095, 0.06, 0.905, 0.565),
    'bigproject': (0.07, 0.15, 0.93, 0.665),
    'smallproject': (0.07, 0.15, 0.93, 0.665),
}
for folder, (left, top, right, bottom) in BOXES.items():
    for path in sorted(glob.glob(f'src/lib/assets/{folder}/*.png')):
        im = Image.open(path).convert('RGB')
        w, h = im.size
        name = os.path.basename(path).replace(' ', '_')
        im.crop((int(left * w), int(top * h), int(right * w), int(bottom * h))).save(f'{out}/{name}')
