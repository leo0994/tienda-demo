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
    c = np.maximum(img - umbral, 0)
    # Se limita la intensidad sin tocar el tono: el halo de una vela es naranja
    c = c * np.minimum(1, 8 / np.maximum(c.max(-1, keepdims=True), 1e-3))
    c = cv2.resize(c, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    g = sum(cv2.GaussianBlur(c, (0, 0), s) * p for s, p in ((3, 0.5), (10, 0.3), (32, 0.2)))
    return img + fuerza * cv2.resize(g, (W, H), interpolation=cv2.INTER_LINEAR) * 4


_dither = None


def pelicula(x, expo=1.0, contraste=1.0, sat=1.05):
    """Curva de película (aprox. ACES) y salida sRGB de 8 bits."""
    global _dither
    x = np.maximum(x * expo, 0)
    # Lo muy brillante tira a blanco, como en una cámara (si no, las llamas salen verdosas)
    x = x + np.maximum(x - 1.2, 0).mean(-1, keepdims=True) * 0.22
    gris = x @ np.float32([0.2126, 0.7152, 0.0722])
    x = np.maximum(gris[..., None] + (x - gris[..., None]) * sat, 0)
    y = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)
    y = np.clip(y, 0, 1) ** (contraste / 2.2)
    if _dither is None:
        _dither = np.random.default_rng(0).uniform(-0.6, 0.6, (H, W, 1)).astype(np.float32)
    return np.clip(y * 255 + _dither + 0.5, 0, 255).astype(np.uint8)


VINETA = (1 - 0.32 * np.clip(((U - 0.62) / 0.75) ** 2 + ((V - 0.5) / 0.85) ** 2, 0, 1.4))[..., None]


FOCAL = 50 / 36 * W  # distancia focal en píxeles


def proyectar(x, y, z, cam=(0, -6, 1.3), mira=(0, 0, 0.8)):
    """Dónde cae en la imagen un punto de la escena 3D, y a qué distancia."""
    c, m = np.array(cam, float), np.array(mira, float)
    fr = (m - c) / np.linalg.norm(m - c)
    de = np.cross(fr, [0, 0, 1.0])
    de /= np.linalg.norm(de)
    ar = np.cross(de, fr)
    d = np.array([x, y, z]) - c
    p = d @ fr
    return W / 2 + FOCAL * (d @ de) / p, H / 2 - FOCAL * (d @ ar) / p, p


class Mecer:
    """Dobla una zona de la imagen como si la moviera el aire: fija abajo
    (v1) y suelta arriba (v0). Sirve para llamas, flores y hojas."""

    def __init__(self, x0, x1, y0, y1, amplitud, vueltas=(2, 5), fase=0.0, estira=0.0, potencia=1.6):
        self.c = (max(0, int(x0)), min(W, int(x1)), max(0, int(y0)), min(H, int(y1)))
        self.a, self.k, self.f, self.e = amplitud, vueltas, fase, estira
        x0, x1, y0, y1 = self.c
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        self.xx, self.yy = xx - x0, yy - y0
        q = np.clip((y1 - yy) / (y1 - y0), 0, 1)
        u = (xx - x0) / (x1 - x0)
        borde = np.clip(np.minimum(u, 1 - u) / 0.18, 0, 1) * np.clip((yy - y0) / (0.1 * (y1 - y0) + 1), 0, 1)
        self.h, self.w = q ** potencia, borde * borde * (3 - 2 * borde)
        self.q = q

    def __call__(self, img, f):
        x0, x1, y0, y1 = self.c
        s = 0
        for i, k in enumerate(self.k):
            s = s + np.sin(TAU * (k * f + self.f * (i + 1) - self.q * 0.35)) / (1 + 0.8 * i)
        dx = (self.a * s * self.h * self.w).astype(np.float32)
        dy = (self.e * onda(f, self.k[-1], self.f) * self.h * self.w).astype(np.float32)
        z = img[y0:y1, x0:x1].copy()
        r = cv2.remap(z, self.xx - dx, self.yy + dy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        img[y0:y1, x0:x1] = r


def llama(x, y, z, fase=0.0, tam=1.0, **cam):
    """Una llama que baila en la punta de una vela (z: alto de la cera)."""
    px, py, p = proyectar(x, y, z, **cam)
    e = FOCAL / p * tam
    return Mecer(px - 0.075 * e, px + 0.075 * e, py - 0.22 * e, py + 0.0 * e, 0.024 * e, (3, 7, 13), fase, 0.012 * e, 1.1)


class Pieza:
    """Una capa o secuencia del render que se mueve sola.

    mov(f) devuelve dx, dy (en unidades de la escena), giro en grados y
    tamaño. ancla es el punto 3D alrededor del que gira; prof, su distancia:
    lo que esté más cerca en la escena la tapa.
    """

    def __init__(self, nombre, ancla, mov=lambda f: (0, 0, 0, 1), indice=None, sombra=None, antes=None, tapada=True, cam=None, mezcla=False, luz_=None, reflejo=0.0, alfa=None):
        self.reflejo, self.alfa = reflejo, alfa
        self.n, self.mov, self.ind, self.sombra, self.antes, self.tapada, self.mezcla, self.luz = nombre, mov, indice, sombra, antes, tapada, mezcla, luz_
        self.p = proyectar(*ancla, **(cam or {}))

    def dibujar(self, e, img, f, mover, zf):
        img_ = e.piezas[self.n]
        if img_.ndim == 4:
            k = self.ind(f) * len(img_)
            a, q = int(k) % len(img_), k - int(k)
            s = img_[a] if not self.mezcla or q < 0.02 else img_[a] * (1 - q) + img_[(a + 1) % len(img_)] * q
        else:
            s = img_
        s = np.ascontiguousarray(s, np.float32)
        if self.antes:
            s = s.copy()
            self.antes(s, f, e.pos[self.n])
        dx, dy, g, t = self.mov(f)
        px, py, pr = self.p
        u = FOCAL / pr
        M = cv2.getRotationMatrix2D((float(px), float(py)), g, t)
        M[0, 2] += dx * u
        M[1, 2] -= dy * u
        x0, y0 = e.pos[self.n]
        T = np.vstack([M, [0, 0, 1]]) @ np.array([[1, 0, x0], [0, 1, y0], [0, 0, 1.0]])
        T = mover(pr) @ T
        if self.reflejo:  # la mesa pulida lo devuelve de cabeza, borroso
            M2 = cv2.getRotationMatrix2D((float(px), float(py)), g, t)
            M2[0, 2] += dx * u
            M2[1, 2] -= dy * u
            R = mover(pr) @ np.array([[1, 0, 0], [0, -1, 2 * py], [0, 0, 1.0]]) @ np.vstack([M2, [0, 0, 1]]) @ np.array([[1, 0, x0], [0, 1, y0], [0, 0, 1.0]])
            q = cv2.GaussianBlur(cv2.warpAffine(s, R[:2], (W, H), flags=cv2.INTER_LINEAR), (0, 0), 4)
            q *= self.reflejo * np.clip(1 - (V - py / H) / 0.22, 0, 1)[..., None]
            img[:] = q[..., :3] + img * (1 - np.clip(q[..., 3:], 0, 1))
        r = cv2.warpAffine(s, T[:2], (W, H), flags=cv2.INTER_LINEAR)
        if self.luz:
            r[..., :3] *= self.luz(f)
        if self.alfa:
            r = r * self.alfa(f)
        m = r[..., 3:]
        if self.tapada and zf is not None:
            v = np.clip((zf - pr) / 0.12 + 0.5, 0, 1).astype(np.float32)
            v = cv2.GaussianBlur(cv2.medianBlur(v, 5), (0, 0), 1.3)[..., None]
            r, m = r * v, m * v
        if self.sombra:
            self.sombra(img, f, mover(pr))
        img[:] = r[..., :3] + img * (1 - np.clip(m, 0, 1))


# Detrás del texto (izquierda) no se mueve nada; de ahí a la derecha entra
# el movimiento de a poco, sin que se note una división
_paso = lambda a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((U - a) / (b - a), 0, 1))
VIVO = _paso(0.33, 0.42)  # dónde aparece lo que se mueve
RIEL = _paso(0.41, 0.62)  # dónde empieza a notarse la cámara


class Escena:
    """camara: cuánto se desliza de lado, en unidades de la escena. Con la
    profundidad del render, lo cercano se corre más que lo lejano: es el
    mismo efecto de una cámara sobre un riel."""

    def __init__(self, nombre, luces, fondo, detras=(), delante=(), expo=1.0, sat=1.05, contraste=1.0, brillo=0.16,
                 camara=0.17, extra=None, mecer=(), piezas=(), lejos=13.0, foco=6.0, rigida=None, carpeta='/tmp/cine'):
        z = np.load(f'{carpeta}/{nombre}.npz') if os.path.exists(f'{carpeta}/{nombre}.npz') else None
        self.n, self.quieta = nombre, None
        self.pases, self.piezas, self.pos, self.z = {}, {}, {}, None
        for k in z.files if z is not None else ():
            if k == 'z':
                self.z = z[k].astype(np.float32)
            elif k.startswith('pos:'):
                self.pos[k[4:]] = z[k]
            elif ':' in k:
                self.piezas[k.split(':')[1]] = z[k] if k.startswith('sec') else z[k].astype(np.float32)
            else:
                self.pases[k] = z[k].astype(np.float32)
        self.luces, self.fondo, self.detras, self.delante = luces, fondo, detras, delante
        self.expo, self.sat, self.con, self.brillo, self.extra = expo, sat, contraste, brillo, extra
        self.cam, self.mecer, self.orden, self.lejos, self.foco = camara, mecer, piezas, lejos, foco
        if self.z is not None:
            a = self.pases['base'][..., 3]
            inv = np.where(a > 0.5, 1 / np.clip(np.nan_to_num(self.z, posinf=1e4), 1, 1e4), 0).astype(np.float32)
            # El borde desenfocado de un objeto se mueve con el objeto
            for _ in range(4):
                g = cv2.dilate(inv, np.ones((9, 9), np.uint8))
                inv = np.where((a > 0.004) & (inv == 0), g, inv)
            inv = np.maximum(inv, 0)
            inv = np.where(inv > 0, inv, 1 / lejos).astype(np.float32)
            self.cerca = cv2.GaussianBlur(inv, (0, 0), 0.8)
            # Para deslizar la cámara, cada objeto arrastra un poco de lo que
            # lo rodea: el fondo se estira en vez de duplicar los bordes
            e = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (57, 57))
            self.inv = cv2.GaussianBlur(cv2.dilate(inv, e), (0, 0), 11)
            if rigida:  # vidrio: su profundidad no es confiable, se mueve en bloque
                self.inv = np.full((H, W), 1 / rigida, np.float32)

    def cuadro(self, f):
        if self.quieta is None:
            self.quieta = self.luz(0, True)
        img = self.luz(f)
        img = self.quieta + (img - self.quieta) * VIVO[..., None]
        return pelicula(img, self.expo, self.con, self.sat)

    def luz(self, f, sola=False):
        """Un cuadro en luz lineal. sola: sin nada que vuele o caiga."""
        vuela = lambda d: sola and type(d).__name__ in ('Particulas', 'Confeti', 'Murcielagos', 'Palomas', 'Estrella', 'Destellos')
        # Riel: va y viene en una elipse suave, con un acercamiento leve
        tx, ty = self.cam * onda(f), self.cam * 0.2 * onda(f, 1, 0.25)
        zoom = 1.05 + 0.022 * onda(f, 1, 0.2)
        cx, cy = W * 0.66, H * 0.58

        def mover(prof):
            q = FOCAL * (1 / prof - 1 / self.foco)
            return np.array([[zoom, 0, (1 - zoom) * cx + tx * q], [0, zoom, (1 - zoom) * cy + ty * q], [0, 0, 1.0]])
        bg = self.fondo(f) if callable(self.fondo) else self.fondo.copy()
        for d in self.detras:
            if not vuela(d):
                d(bg, f)
        # Coordenadas de origen: a la izquierda la cámara está quieta
        z0 = 1.05 + 0.022 * onda(0, 1, 0.2)
        zz = z0 + (zoom - z0) * RIEL
        sx, sy = (XX - (1 - zz) * cx) / zz, (YY - (1 - zz) * cy) / zz
        px, py = tx * RIEL / zz, ty * RIEL / zz
        q0 = FOCAL * (1 / self.lejos - 1 / self.foco)
        bg = cv2.remap(bg, (sx - px * q0).astype(np.float32), (sy - py * q0).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        img = bg
        if self.pases:
            fg = sum(p[..., :3] * self.luces.get(k, lambda _: 1.0)(f) for k, p in self.pases.items())
            a = np.clip(self.pases['base'][..., 3:], 0, 1)
            fa = np.dstack([fg, a]).astype(np.float32)
            for m in self.mecer:
                m(fa, f)
            q = FOCAL * (self.inv - 1 / self.foco)
            mx, my = sx.astype(np.float32), sy.astype(np.float32)
            for _ in range(4):  # punto fijo: qué píxel del render cae aquí
                qq = cv2.remap(q, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
                mx, my = (sx - px * qq).astype(np.float32), (sy - py * qq).astype(np.float32)
            fa = cv2.remap(fa, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
            fg, a = np.maximum(fa[..., :3], 0), np.clip(fa[..., 3:], 0, 1)
            img = fg + bg * (1 - a)
            if self.orden:
                zf = 1 / np.maximum(cv2.remap(self.cerca, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE), 1e-4)
                for p in self.orden:
                    p.dibujar(self, img, f, mover, zf)
            if self.extra:
                self.extra(img, f, mover)
        for d in self.delante:
            if vuela(d):
                continue
            if hasattr(d, 'prof'):  # vapor y fuego salen de un objeto: lo siguen
                d(img, f, mover(d.prof))
            else:
                d(img, f)
        return resplandor(img, self.brillo) * VINETA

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
                mini = cv2.resize(im[:, int(W * 0.36):], (288, 190), interpolation=cv2.INTER_AREA)
                cv2.imwrite(f'{salida}/{self.n}-mini.webp', mini[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 76])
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
