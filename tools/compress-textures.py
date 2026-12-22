"""Converts the Sal e Ferro textures (JPEG from Blender) to AVIF in two sizes.
python3 tools/compress-textures.py <folder-with-the-jpgs> <output-folder>      (needs Pillow with AVIF)
high/ keeps the original size (4K); low/ keeps half (2K), except the ground relief. The game chooses by screen."""
import sys, os, glob
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
INPUT, OUTLET = sys.argv[1:3]
WHOLE_ONES = {'ground_nor', 'ground_orm'}   # these hold the cracks and the water height: at 2K they vanish
WHICH = {'color': 66, 'light': 66, 'nor': 72, 'orm': 68}

def um(f):
    name = os.path.basename(f)[:-4]; q = WHICH[name.rsplit('_', 1)[1]]; im = Image.open(f).convert('RGB'); r = [os.path.getsize(f)]
    for folder, t in (('high', im), ('low', im.resize((max(256, im.width // 2), max(256, im.height // 2)), Image.LANCZOS) if im.width > 512 and name not in WHOLE_ONES else im)):
        d = os.path.join(OUTLET, folder, name + '.avif'); t.save(d, quality=q, speed=5, subsampling='4:4:4'); r.append(os.path.getsize(d))
    return r

for p in ('high', 'low'): os.makedirs(os.path.join(OUTLET, p), exist_ok=True)
with ThreadPoolExecutor(3) as ex: T = list(ex.map(um, sorted(glob.glob(os.path.join(INPUT, '*.jpg')))))
print(len(T), 'textures:', *('%s %.1f MB' % (n, sum(t[i] for t in T) / 1e6) for i, n in enumerate(('jpeg', 'high', 'low'))))
