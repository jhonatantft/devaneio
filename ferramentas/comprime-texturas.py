"""Converte as texturas do Sal e Ferro (JPEG do Blender) para AVIF em dois tamanhos.
python3 ferramentas/comprime-texturas.py <pasta-com-os-jpg> <pasta-de-saida>      (precisa do Pillow com AVIF)
alta/ guarda o tamanho original (4K); leve/ guarda metade (2K), menos o relevo do chão. O jogo escolhe pela tela."""
import sys, os, glob
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
ENTRADA, SAIDA = sys.argv[1:3]
INTEIRAS = {'chao_nor', 'chao_orm'}   # guardam as rachaduras e a altura da água: em 2K elas somem
QUAL = {'cor': 66, 'luz': 66, 'nor': 72, 'orm': 68}

def um(f):
    nome = os.path.basename(f)[:-4]; q = QUAL[nome.rsplit('_', 1)[1]]; im = Image.open(f).convert('RGB'); r = [os.path.getsize(f)]
    for pasta, t in (('alta', im), ('leve', im.resize((max(256, im.width // 2), max(256, im.height // 2)), Image.LANCZOS) if im.width > 512 and nome not in INTEIRAS else im)):
        d = os.path.join(SAIDA, pasta, nome + '.avif'); t.save(d, quality=q, speed=5, subsampling='4:4:4'); r.append(os.path.getsize(d))
    return r

for p in ('alta', 'leve'): os.makedirs(os.path.join(SAIDA, p), exist_ok=True)
with ThreadPoolExecutor(3) as ex: T = list(ex.map(um, sorted(glob.glob(os.path.join(ENTRADA, '*.jpg')))))
print(len(T), 'texturas:', *('%s %.1f MB' % (n, sum(t[i] for t in T) / 1e6) for i, n in enumerate(('jpeg', 'alta', 'leve'))))
