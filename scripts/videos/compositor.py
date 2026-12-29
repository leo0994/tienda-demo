"""Compositor: convierte los renders de taller.py en un video en bucle.

Cada cuadro es función de f = t / DURACION en [0, 1): todo da vueltas
enteras, así que el último cuadro empalma con el primero. Trabaja en luz
lineal, como una cámara, y al final aplica resplandor y curva de película.
"""
import math, os, subprocess
import cv2
import numpy as np

W, H = 1440, 608
FPS, DURACION = 24, 10
N = FPS * DURACION
TAU = math.tau
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
U, V = XX / W, YY / H


def lin(hexa):
    h = hexa.lstrip('#')
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)


def onda(f, vueltas=1, fase=0.0):
    return math.sin(TAU * (vueltas * f + fase))


def vela(f, fase=0.0, fuerza=0.12):
    """Parpadeo de llama: suma de senos enteros, nunca se corta en el bucle."""
    s = sum(math.sin(TAU * (k * f + fase * k * 1.7)) / (1 + i * 0.4) for i, k in enumerate((3, 7, 11, 17, 23)))
    return 1 + fuerza * s / 2.2


def degradado(paradas, u0=0.7, v0=0.3, radial=False, sx=0.5, sy=0.6):
    """Degradado vertical, o radial alrededor de (u0, v0). paradas: [(pos, hex, fuerza)]."""
    d = np.sqrt(((U - u0) / sx) ** 2 + ((V - v0) / sy) ** 2) if radial else V
    xs = [p[0] for p in paradas]
    cs = np.array([lin(p[1]) * (p[2] if len(p) > 2 else 1) for p in paradas])
    return np.stack([np.interp(d, xs, cs[:, k]) for k in range(3)], -1).astype(np.float32)


def disco(r, borde=0.12, aro=0.35):
    """Mancha de desenfoque como la de un lente real: borde un poco más claro."""
    n = int(r * 2 + 6)
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) - (n - 1) / 2
    d = np.sqrt(x * x + y * y) / r
    a = np.clip((1 - d) / borde, 0, 1)
    return (a * (1 - aro + aro * np.clip(d, 0, 1) ** 3)).astype(np.float32)


def punto(r):
    n = int(r * 6) | 1
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) - n // 2
    return np.exp(-(x * x + y * y) / (2 * r * r)).astype(np.float32)


def sumar(img, s, x, y, c, a=1.0):
    """Suma (luz) el sprite s centrado en (x, y), con precisión de subpíxel."""
    h, w = s.shape[:2]
    x -= w / 2
    y -= h / 2
    xi, yi = math.floor(x), math.floor(y)
    if xi + w + 1 <= 0 or yi + h + 1 <= 0 or xi >= img.shape[1] or yi >= img.shape[0]:
        return
    s = cv2.warpAffine(s, np.float32([[1, 0, x - xi], [0, 1, y - yi]]), (w + 1, h + 1))
    x0, y0, x1, y1 = max(0, xi), max(0, yi), min(img.shape[1], xi + w + 1), min(img.shape[0], yi + h + 1)
    p = s[y0 - yi:y1 - yi, x0 - xi:x1 - xi, None]
    img[y0:y1, x0:x1] += p * (np.asarray(c, np.float32) * a)


def pegar(img, s, alfa, x, y):
    """Pinta un sprite opaco (rgb lineal ya multiplicado por su alfa)."""
    h, w = alfa.shape
    xi, yi = int(round(x - w / 2)), int(round(y - h / 2))
    x0, y0, x1, y1 = max(0, xi), max(0, yi), min(img.shape[1], xi + w), min(img.shape[0], yi + h)
    if x0 >= x1 or y0 >= y1:
        return
    a = alfa[y0 - yi:y1 - yi, x0 - xi:x1 - xi, None]
    img[y0:y1, x0:x1] = img[y0:y1, x0:x1] * (1 - a) + s[y0 - yi:y1 - yi, x0 - xi:x1 - xi]


class Bokeh:
    """Luces desenfocadas del fondo que titilan y flotan apenas."""

    def __init__(self, n, colores, zona=(0, 0, 1, 1), radio=(8, 34), fuerza=(0.2, 1.2), semilla=1, deriva=10, titila=0.45):
        r = np.random.default_rng(semilla)
        self.p = [dict(x=r.uniform(zona[0], zona[2]) * W, y=r.uniform(zona[1], zona[3]) * H, s=disco(r.uniform(*radio)),
                       c=lin(colores[r.integers(len(colores))]) * r.uniform(*fuerza), f=r.random(), k=int(r.integers(1, 4)),
                       d=r.uniform(-deriva, deriva, 2)) for _ in range(n)]
        self.t = titila

    def __call__(self, img, f):
        for p in self.p:
            a = 1 - self.t * (0.5 + 0.5 * onda(f, p['k'], p['f']))
            sumar(img, p['s'], p['x'] + p['d'][0] * onda(f, 1, p['f']), p['y'] + p['d'][1] * onda(f, 1, p['f'] + 0.25), p['c'], a)


class Particulas:
    """Polvo, nieve o brasas: cruzan la pantalla un número entero de veces."""

    def __init__(self, n, colores, radio=(1, 3), sube=False, vueltas=(1, 2), fuerza=(0.3, 1), zona=(0, 1), vaiven=30,
                 semilla=2, titila=0.6, vy=(-0.05, 1.05), enfoque=None):
        r = np.random.default_rng(semilla)
        self.vy, self.t = vy, titila
        self.p = []
        for _ in range(n):
            rad = r.uniform(*radio) if r.random() > 0.12 or not enfoque else r.uniform(*enfoque)
            self.p.append(dict(x=r.uniform(*zona) * W, o=r.random(), v=int(r.integers(vueltas[0], vueltas[1] + 1)) * (-1 if sube else 1),
                               s=punto(rad) if rad < 5 else disco(rad), c=lin(colores[r.integers(len(colores))]) * r.uniform(*fuerza) * (1 if rad < 5 else 0.22),
                               f=r.random(), k=int(r.integers(2, 6)), w=r.uniform(0.3, 1) * vaiven, q=int(r.integers(1, 3))))

    def __call__(self, img, f):
        a0, a1 = self.vy
        for p in self.p:
            q = (p['o'] + p['v'] * f) % 1
            borde = min(1, q / 0.08, (1 - q) / 0.08)
            sumar(img, p['s'], p['x'] + p['w'] * onda(f, p['q'], p['f']), (a0 + q * (a1 - a0)) * H, p['c'],
                  borde * (1 - self.t * (0.5 + 0.5 * onda(f, p['k'], p['f'] * 3))))


def ruido(ancho, alto, semilla=3, octavas=5, base=4):
    """Ruido que empalma en x (para correrlo en bucle)."""
    r = np.random.default_rng(semilla)
    out = np.zeros((alto, ancho), np.float32)
    amp = 1.0
    for o in range(octavas):
        nx, ny = base * 2 ** o, max(2, base * 2 ** o * alto // ancho + 1)
        g = r.random((ny + 3, nx)).astype(np.float32)
        g = np.concatenate([g[:, -2:], g, g[:, :3]], 1)
        cel = ancho / nx
        mapx = (np.arange(ancho, dtype=np.float32) / cel + 2)[None].repeat(alto, 0)
        mapy = (np.arange(alto, dtype=np.float32) / cel + 0.5)[:, None].repeat(ancho, 1)
        out += amp * cv2.remap(g, mapx, mapy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
        amp *= 0.5
    out -= out.min()
    return out / out.max()


class Niebla:
    """Neblina o humo: capas de ruido que se corren un mosaico entero por vuelta."""

    def __init__(self, c, fuerza=0.5, y=0.75, alto=0.3, semilla=5, capas=2, contraste=1.6):
        self.n = [ruido(W, H, semilla + i, base=3 + i * 2) ** contraste for i in range(capas)]
        self.m = np.exp(-((V - y) / alto) ** 2)[..., None]
        self.c, self.a = lin(c), fuerza

    def __call__(self, img, f):
        d = np.ones((H, W), np.float32)
        for i, n in enumerate(self.n):
            corr = (f * (1 if i % 2 == 0 else -1)) % 1 * W
            e = int(corr)
            q = corr - e
            d *= (1 - q) * np.roll(n, e, 1) + q * np.roll(n, e + 1, 1)
        a = np.clip(d[..., None] * self.m * self.a * 2.2, 0, 1)
        img[:] = img * (1 - a) + self.c * a


def resplandor(img, fuerza=0.16, umbral=0.8):
    c = np.clip(img - umbral, 0, 12)
    c = cv2.resize(c, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    g = sum(cv2.GaussianBlur(c, (0, 0), s) * p for s, p in ((3, 0.5), (10, 0.3), (32, 0.2)))
    return img + fuerza * cv2.resize(g, (W, H), interpolation=cv2.INTER_LINEAR) * 4


_dither = None


def pelicula(x, expo=1.0, contraste=1.0, sat=1.05):
    """Curva de película (aprox. ACES) y salida sRGB de 8 bits."""
    global _dither
    x = np.maximum(x * expo, 0)
    gris = x @ np.float32([0.2126, 0.7152, 0.0722])
    x = np.maximum(gris[..., None] + (x - gris[..., None]) * sat, 0)
    y = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)
    y = np.clip(y, 0, 1) ** (contraste / 2.2)
    if _dither is None:
        _dither = np.random.default_rng(0).uniform(-0.6, 0.6, (H, W, 1)).astype(np.float32)
    return np.clip(y * 255 + _dither + 0.5, 0, 255).astype(np.uint8)


VINETA = (1 - 0.32 * np.clip(((U - 0.62) / 0.75) ** 2 + ((V - 0.5) / 0.85) ** 2, 0, 1.4))[..., None]


class Escena:
    def __init__(self, nombre, luces, fondo, detras=(), delante=(), expo=1.0, sat=1.05, contraste=1.0, brillo=0.16,
                 paralaje=6, extra=None, carpeta='/tmp/cine'):
        z = np.load(f'{carpeta}/{nombre}.npz') if os.path.exists(f'{carpeta}/{nombre}.npz') else None
        self.n = nombre
        self.pases = {k: z[k].astype(np.float32) for k in z.files if k != 'z'} if z is not None else {}
        self.z = z['z'].astype(np.float32) if z is not None else None
        self.luces, self.fondo, self.detras, self.delante = luces, fondo, detras, delante
        self.expo, self.sat, self.con, self.brillo, self.par, self.extra = expo, sat, contraste, brillo, paralaje, extra

    def cuadro(self, f):
        bg = self.fondo(f) if callable(self.fondo) else self.fondo.copy()
        for d in self.detras:
            d(bg, f)
        img = bg
        if self.pases:
            fg = sum(p[..., :3] * self.luces.get(k, lambda _: 1.0)(f) for k, p in self.pases.items())
            a = np.clip(self.pases['base'][..., 3:], 0, 1)
            # Cámara que respira: el primer plano se corre más que el fondo
            z = 1.022 + 0.008 * onda(f, 1, 0.25)
            M = np.float32([[z, 0, (1 - z) * W * 0.68 + self.par * onda(f)], [0, z, (1 - z) * H * 0.6 + self.par * 0.25 * onda(f, 1, 0.25)]])
            fa = cv2.warpAffine(np.dstack([fg, a]), M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
            fg, a = np.maximum(fa[..., :3], 0), np.clip(fa[..., 3:], 0, 1)
            img = fg + bg * (1 - a)
            if self.extra:
                self.extra(img, f, a, M)
        for d in self.delante:
            d(img, f)
        return pelicula(resplandor(img, self.brillo) * VINETA, self.expo, self.con, self.sat)

    def foto(self, f=0.3, ruta=None):
        im = self.cuadro(f)
        cv2.imwrite(ruta or f'/tmp/cine/{self.n}.png', im[..., ::-1])
        return im

    def video(self, salida):
        """MP4 (H.264), WebM (VP9) y la imagen de respaldo en WebP."""
        os.makedirs(salida, exist_ok=True)
        crudo = f'/tmp/cine/{self.n}.mkv'
        p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
                              '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_range', 'tv', '-c:v', 'libx264', '-qp', '8', '-preset', 'veryfast', '-pix_fmt', 'yuv444p', crudo], stdin=subprocess.PIPE)
        for k in range(N):
            im = self.cuadro(k / N)
            if k == 0:
                cv2.imwrite(f'{salida}/{self.n}.webp', im[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 78])
            p.stdin.write(im.tobytes())
        p.stdin.close()
        p.wait()
        for tam, suf, crf4, crf9 in ((None, '', 21, 31), (720, '-movil', 23, 34)):
            # El crudo ya está en BT.709 (ver arriba): aquí solo cambia el tamaño
            vf = ['-vf', f'scale={tam or W}:-2:flags=lanczos']
            base = ['ffmpeg', '-y', '-loglevel', 'error', '-i', crudo, *vf, '-an', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709']
            # ipratio=1 y sin mbtree: el primer cuadro queda con la misma calidad
            # que el último. Si no, el bucle pestañea al volver a empezar.
            subprocess.run([*base, '-c:v', 'libx264', '-crf', str(crf4), '-preset', 'slow', '-x264-params', 'ipratio=1.0:pbratio=1.0:mbtree=0:keyint=240:aq-mode=3', '-maxrate', '2600k', '-bufsize', '5200k', '-movflags', '+faststart', f'{salida}/{self.n}{suf}.mp4'], check=True)
            subprocess.run([*base, '-c:v', 'libvpx-vp9', '-crf', str(crf9), '-b:v', '0', '-g', '240', '-aq-mode', '1', '-arnr-strength', '1', '-row-mt', '1', '-cpu-used', '3', f'{salida}/{self.n}{suf}.webm'], check=True)
        os.remove(crudo)
