#!/usr/bin/env python3
"""BUNKAAR: importa las ilustraciones de un personaje al juego.

Uso:
    python3 herramientas/importar_arte.py <id> <carpeta_con_las_imagenes>

La carpeta debe contener (png, jpg o webp):
    retrato.*      busto en 3/4 (se normaliza a 4:5, 840x1050)
    neutral.*  preocupada.*  enojada.*  cansada.*   (4:5, 420x525)
    figura.*       cuerpo entero; mejor con fondo transparente. Si no lo tiene,
                   se quita el fondo liso desde los bordes (debe ser un color plano).

Resultado: prototype/img/personajes/<id>/. No toca el manifiesto BK.ARTIMG
(js/art-images.js): el encuadre de la cara se ajusta a mano tras ver la imagen.
"""
import sys, os, collections
from PIL import Image

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'prototype', 'img', 'personajes')
EXPR = ['neutral', 'preocupada', 'enojada', 'cansada']


def buscar(carpeta, nombre):
    for ext in ('png', 'webp', 'jpg', 'jpeg'):
        p = os.path.join(carpeta, f'{nombre}.{ext}')
        if os.path.exists(p):
            return p
    return None


def cubrir(im, w, h):
    """Recorta al centro (ligeramente hacia arriba, donde está la cara) y escala a w x h."""
    im = im.convert('RGB')
    r = w / h
    W, H = im.size
    if W / H > r:
        nw = int(H * r); x = (W - nw) // 2; im = im.crop((x, 0, x + nw, H))
    else:
        nh = int(W / r); y = int((H - nh) * 0.35); im = im.crop((0, y, W, y + nh))
    return im.resize((w, h), Image.LANCZOS)


def quitar_fondo(im, tol=26):
    im = im.convert('RGBA')
    W, H = im.size
    px = im.load()
    esquinas = [px[0, 0], px[W - 1, 0], px[0, H - 1], px[W - 1, H - 1]]
    ref = tuple(sum(c[i] for c in esquinas) // 4 for i in range(3))
    dist = lambda c: max(abs(c[i] - ref[i]) for i in range(3))
    vis = bytearray(W * H)
    cola = collections.deque()
    for x in range(W):
        cola.append((x, 0)); cola.append((x, H - 1))
    for y in range(H):
        cola.append((0, y)); cola.append((W - 1, y))
    while cola:
        x, y = cola.popleft()
        i = y * W + x
        if vis[i]:
            continue
        vis[i] = 1
        if dist(px[x, y]) > tol:
            continue
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < W and 0 <= ny < H and not vis[ny * W + nx]:
                cola.append((nx, ny))
    return im


def main():
    if len(sys.argv) != 3:
        print(__doc__); sys.exit(1)
    pid, carpeta = sys.argv[1], sys.argv[2]
    dest = os.path.join(RAIZ, pid)
    os.makedirs(dest, exist_ok=True)
    avisos = []

    p = buscar(carpeta, 'retrato')
    if p:
        im = Image.open(p)
        if im.size[0] < 800:
            avisos.append(f'retrato: solo {im.size[0]} px de ancho (se recomiendan 840 o más)')
        cubrir(im, 840, 1050).save(os.path.join(dest, 'retrato.webp'), quality=90)
        print('retrato.webp')
    else:
        avisos.append('falta retrato')

    for e in EXPR:
        p = buscar(carpeta, e)
        if p:
            cubrir(Image.open(p), 420, 525).save(os.path.join(dest, f'{e}.webp'), quality=90)
            print(f'{e}.webp')
        else:
            avisos.append(f'falta expresión «{e}»')

    p = buscar(carpeta, 'figura')
    if p:
        im = Image.open(p)
        tiene_alfa = im.mode in ('RGBA', 'LA') and im.getextrema()[3][0] < 250
        if not tiene_alfa:
            avisos.append('figura sin transparencia: se quitó el fondo desde los bordes; revisar los contornos')
            im = quitar_fondo(im)
        im = im.convert('RGBA')
        caja = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
        im = im.crop(caja)
        alto = 480
        im = im.resize((max(1, round(im.size[0] * alto / im.size[1])), alto), Image.LANCZOS)
        im.save(os.path.join(dest, 'figura.png'))
        print(f'figura.png {im.size[0]}x{im.size[1]}')
    else:
        avisos.append('falta figura')

    for a in avisos:
        print('AVISO:', a)


if __name__ == '__main__':
    main()
