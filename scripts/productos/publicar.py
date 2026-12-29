"""Pasa los renders a WebP con transparencia: 640 px para la ficha y 320 para las tarjetas."""
import glob, os, sys
import numpy as np
from PIL import Image

os.makedirs('public/productos', exist_ok=True)
total = 0
ORIGEN = sys.argv[1] if len(sys.argv) > 1 else '/tmp/productos/fotos'
for f in sorted(glob.glob(f'{ORIGEN}/*.png')):
    a = np.asarray(Image.open(f).convert('RGBA')).astype(float)
    n = a.shape[0]
    # La sombra se disuelve antes del borde: un corte recto delataría el recuadro
    y, x = np.mgrid[0:n, 0:n] / (n - 1)
    orilla = np.clip(np.minimum(np.minimum(x, 1 - x), np.minimum(y * 9, 1 - y)) / 0.09, 0, 1)
    orilla = orilla * orilla * (3 - 2 * orilla)
    es_sombra = np.clip(1 - a[..., :3].max(-1) / 40, 0, 1) * (a[..., 3] < 200)
    a[..., 3] *= 1 - es_sombra * (1 - orilla)
    im = Image.fromarray(a.clip(0, 255).astype('uint8'))
    nombre = os.path.basename(f)[:-4]
    for lado, extra, q in ((640, '', 84), (320, '-mini', 82)):
        ruta = f'public/productos/{nombre}{extra}.webp'
        im.resize((lado, lado), Image.LANCZOS).save(ruta, quality=q, method=4)
        total += os.path.getsize(ruta)
print(len(glob.glob('public/productos/*.webp')), 'archivos,', round(total / 1e6, 1), 'MB')
