"""Step 4 of the card art: compresses the rendered layers into src/lib/assets/tcg.

  python3 tools/cards/pack-assets.py <work-dir>
"""
import glob
import json
import os
import sys

from PIL import Image

work = sys.argv[1]
out = 'src/lib/assets/tcg'
for folder in ('flat', 'frame', 'rules', 'figure', 'height', 'field', 'pack'):
    os.makedirs(f'{out}/{folder}', exist_ok=True)


def save(src, dst, size, quality=82, mode='RGBA'):
    im = Image.open(src).convert(mode)
    im.thumbnail(size, Image.LANCZOS)
    im.save(f'{out}/{dst}.webp', quality=quality, method=6, alpha_quality=90)


faces = f'{work}/faces'
layout = json.load(open(f'{faces}/layout.json'))
for name, card in layout.items():
    save(f'{faces}/{name}.flat.png', f'flat/{name}', (720, 1008))
    save(f'{faces}/{name}.frame.png', f'frame/{name}', (900, 1260), 84)
    save(f'{faces}/{name}.rules.png', f'rules/{name}', (900, 1260), 80)
    save(f"{work}/{card['art']}.png", f'figure/{name}', (640, 640))
    save(f"{work}/{card['art']}.height.png", f'height/{name}', (192, 400), 90, 'L')
for path in glob.glob(f'{faces}/field-*.png'):
    save(path, 'field/' + os.path.basename(path)[6:-4], (600, 840), 80, 'RGB')
save(f'{work}/seal.png', 'seal', (512, 512), 86)
save(f'{faces}/back.png', 'back', (600, 840), 82)
for path in glob.glob(f'{faces}/pack-*.png'):
    save(path, 'pack/' + os.path.basename(path)[5:-4], (720, 1152), 82, 'RGB')
json.dump({k: {'theme': v['theme'], 'figure': v['figure'], 'split': v['split']} for k, v in sorted(layout.items())}, open(f'{out}/layout.json', 'w'), indent='\t')
