"""Qué se mueve en cada tema: fondo, luces y partículas sobre los renders."""
from compositor import *


class Vapor:
    """Vapor o humo que sube desde (u, v): ruido que se corre un mosaico por vuelta."""

    def __init__(self, u, v, alto=0.45, ancho=0.03, c='#ffffff', a=0.35, semilla=1, vueltas=1, prof=6.0):
        self.prof = prof
        n = ruido(H, W, semilla, base=5).T  # empalma en vertical
        self.n = np.concatenate([n, n], 0)
        y = np.clip((v - V) / alto, 0, 1)
        an = ancho * (0.6 + 2.4 * y)
        self.y, self.u, self.an = y, u, an
        self.m = (V < v) * np.clip(y / 0.08, 0, 1) * (1 - y) ** 1.3
        self.c, self.a, self.k = lin(c), a, vueltas

    def __call__(self, img, f, M=None):
        d = ((f * self.k) % 1) * H
        e, q = int(d), d - int(d)
        n = (1 - q) * self.n[e:e + H] + q * self.n[e + 1:e + 1 + H]
        cx = self.u + self.y * 0.05 * np.sin(TAU * (f - self.y * 0.9)) + (n - 0.5) * 0.05 * self.y
        g = np.exp(-((U - cx) / self.an) ** 2) * self.m * np.clip(n * 1.9 - 0.45, 0, 1)
        a = np.clip(g * self.a, 0, 1).astype(np.float32)
        a = (a if M is None else cv2.warpAffine(a, M[:2], (W, H)))[..., None]
        img[:] = img * (1 - a) + self.c * a


class Fuego:
    """Llamas: ruido que sube deformado, con rampa de color de cuerpo negro."""

    def __init__(self, u0, u1, v, alto=0.4, semilla=4, fuerza=1.0, vueltas=4, base=9, prof=6.0):
        self.prof = prof
        n = ruido(H, W, semilla, base=base, octavas=4).T
        n = (n - n.mean()) / n.std()
        self.n = np.concatenate([n, n], 0)
        self.y = np.clip((v - V) / alto, -0.2, 1.4)
        lado = np.clip((U - u0) / 0.05, 0, 1) * np.clip((u1 - U) / 0.05, 0, 1)
        self.lado, self.fu, self.k = lado, fuerza, vueltas

    def __call__(self, img, f, M=None):
        s = 0
        for k, p in ((self.k, 0.62), (self.k + 3, 0.38)):
            d = ((f * k) % 1) * H
            e, q = int(d), d - int(d)
            s = s + p * ((1 - q) * self.n[e:e + H] + q * self.n[e + 1:e + 1 + H])
        x = np.clip(0.95 + 0.62 * s - 2.1 * self.y, 0, 2) * self.lado * np.clip((self.y + 0.03) / 0.05, 0, 1)
        r = np.stack([x * 2.6, x ** 2 * 1.05, x ** 4 * 0.22], -1) * self.fu
        r = cv2.GaussianBlur(r, (0, 0), 1.6).astype(np.float32)
        img += r if M is None else cv2.warpAffine(r, M[:2], (W, H))


class Bandera:
    """Tela ondeando: se deforma la imagen y se ilumina según la pendiente."""

    def __init__(self, x, y, w, h, franjas, desenfoque=2.0):
        self.d = (x, y, w, h)
        tex = np.zeros((h, w, 3), np.float32)
        y0 = 0
        for frac, c in franjas:
            y1 = y0 + frac * h
            tex[int(round(y0)):int(round(y1))] = lin(c)
            y0 = y1
        g = np.random.default_rng(1).normal(1, 0.03, (h, w, 1)).astype(np.float32)
        self.tex = tex * cv2.GaussianBlur(g, (0, 0), 0.7)[..., None]
        self.b = desenfoque

    def __call__(self, img, f):
        x0, y0, w, h = self.d
        m = 70
        X, Y = np.meshgrid(np.arange(w + m, dtype=np.float32), np.arange(h + 2 * m, dtype=np.float32) - m)
        u, v = X / w, Y / h
        A = np.clip(u, 0, 1) ** 0.7
        ond = lambda u, v: (np.sin(TAU * (1.35 * u + 0.18 * v - 3 * f)) * 0.55 + np.sin(TAU * (2.3 * u - 0.35 * v - 5 * f + 0.2)) * 0.26 + np.sin(TAU * (3.9 * u + 0.6 * v - 7 * f)) * 0.1)
        z = ond(u, v) * A
        dx = (ond(u + 0.004, v) - ond(u - 0.004, v)) / 0.008 * A
        dy = (ond(u, v + 0.004) - ond(u, v - 0.004)) / 0.008 * A
        mx = X * (1 + 0.035 * A) + z * 7
        my = Y - z * 20 + 14 * A * math.sin(TAU * f) * 0.5
        r = cv2.remap(np.dstack([self.tex, np.ones((h, w), np.float32)]), mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
        luz_ = np.clip(0.5 - 0.062 * dx - 0.025 * dy, 0.12, 1.5)
        brillo = np.clip(-0.05 * dx - 0.12, 0, 1) ** 2 * 1.2
        rgb = r[..., :3] * luz_[..., None] * 1.35 + (brillo * r[..., 3])[..., None] * 0.5
        s = cv2.GaussianBlur(np.dstack([rgb, r[..., 3]]), (0, 0), self.b)
        pegar(img, s[..., :3], s[..., 3], x0 + (w + m) / 2, y0 + h / 2)


class Artificios:
    """Fuegos artificiales: estallidos con estelas, cada uno se repite una vez por vuelta."""

    def __init__(self, n, colores, zona=(0.3, 0.02, 1.0, 0.5), semilla=2, radio=(90, 190), fuerza=1.0, puntos=110):
        r = np.random.default_rng(semilla)
        self.e = []
        for i in range(n):
            k = int(puntos * r.uniform(0.7, 1.2))
            a = r.uniform(0, TAU, k)
            c = r.uniform(-1, 1, k)
            q = np.sqrt(1 - c * c)
            self.e.append(dict(t=(i + r.uniform(0, 0.6)) / n, x=r.uniform(zona[0], zona[2]) * W, y=r.uniform(zona[1], zona[3]) * H,
                               d=np.stack([q * np.cos(a), q * np.sin(a)], 1) * r.uniform(0.86, 1.04, (k, 1)), r=r.uniform(*radio),
                               c=lin(colores[r.integers(len(colores))]), c2=lin(colores[r.integers(len(colores))]), f=r.random(k)))
        self.fu = fuerza

    def brillo(self, f):
        s = 0
        for e in self.e:
            t = ((f - e['t']) % 1) * DURACION
            if t < 1.6:
                s += math.exp(-t * 2.6) * min(1, t / 0.04)
        return s

    def __call__(self, img, f):
        cap = np.zeros((H, W, 3), np.float32)
        for e in self.e:
            t = ((f - e['t']) % 1) * DURACION
            if -0.0 <= t < 3.0:
                for j in range(9):
                    tj = t - j * 0.035
                    if tj <= 0:
                        continue
                    av = (1 - math.exp(-2.3 * tj)) * e['r']
                    p = np.array([e['x'], e['y']]) + e['d'] * av + np.array([0, 16 * tj * tj])
                    vida = max(0, 1 - tj / 2.9) ** 1.6 * (0.86 ** j)
                    chis = 1 if tj < 1.3 else 0
                    cen = np.where(np.sin(e['f'] * 90 + tj * 34) > 0, 1.0, 0.25) if not chis else np.ones(len(p))
                    mez = min(1, tj / 1.2)
                    col = (e['c'] * (1 - mez) + e['c2'] * mez) + 1.2 * math.exp(-tj * 7)
                    ok = (p[:, 0] > 1) & (p[:, 0] < W - 2) & (p[:, 1] > 1) & (p[:, 1] < H - 2)
                    xi, yi = p[ok].astype(int).T
                    np.add.at(cap, (yi, xi), col[None] * (vida * cen[ok])[:, None] * 5.5)
            sub = ((f - e['t'] + 0.09) % 1) * DURACION
            if sub < 0.88:  # el cohete que sube antes de estallar
                q = sub / 0.9
                for j in range(12):
                    qq = q - j * 0.012
                    if qq > 0:
                        yy, xx = int(H * 0.62 + (e['y'] - H * 0.62) * (1 - (1 - qq) ** 1.7)), int(e['x'] + math.sin(qq * 9) * 2)
                        if 0 <= yy < H and 0 <= xx < W:
                            cap[yy, xx] += lin('#ffcf8a') * 2.2 * 0.8 ** j
        cap = cv2.GaussianBlur(cap, (0, 0), 1.05) * 2.2 + cv2.GaussianBlur(cap, (0, 0), 5) * 2.4
        img += cap * self.fu


class Confeti:
    """Papelitos (o pétalos) que caen girando; los cercanos van desenfocados."""

    def __init__(self, n, colores, tam=(5, 11), zona=(0.3, 1), vueltas=(1, 2), semilla=3, metal=False, forma='papel', desenfoque=(0, 5), alfa=1.0, luz_=1.0):
        r = np.random.default_rng(semilla)
        self.p = [dict(x=r.uniform(*zona) * W, o=r.random(), v=int(r.integers(vueltas[0], vueltas[1] + 1)), t=r.uniform(*tam), c=lin(colores[r.integers(len(colores))]),
                       g=int(r.integers(1, 4)) * (1 if r.random() < 0.5 else -1), k=int(r.integers(3, 8)), f=r.random(), w=r.uniform(10, 46),
                       b=r.uniform(*desenfoque) if r.random() < 0.35 else 0.6) for _ in range(n)]
        self.metal, self.forma, self.a, self.l = metal, forma, alfa, luz_

    def __call__(self, img, f):
        for p in self.p:
            q = (p['o'] + p['v'] * f) % 1
            x, y = p['x'] + p['w'] * onda(f, 2, p['f']), (-0.08 + 1.16 * q) * H
            t = p['t'] * (1 + p['b'] * 0.32)
            vol = math.cos(TAU * (p['k'] * f + p['f']))
            giro = TAU * (p['g'] * f + p['f'])
            n = int(t * 3 + p['b'] * 8) | 1
            lado = np.array([[-1, -0.6], [1, -0.6], [1, 0.6], [-1, 0.6]]) if self.forma == 'papel' else np.array(
                [[math.cos(a) * (1 + 0.25 * math.cos(a)), 0.72 * math.sin(a)] for a in np.linspace(0, TAU, 18)[:-1]])
            pts = lado * t / 2 * [1, max(0.12, abs(vol))]
            R = np.array([[math.cos(giro), -math.sin(giro)], [math.sin(giro), math.cos(giro)]])
            pts = pts @ R.T + n / 2
            a = np.zeros((n, n), np.float32)
            cv2.fillPoly(a, [np.int32(pts * 16)], 1.0, cv2.LINE_AA, 4)
            if p['b'] > 0:
                a = cv2.GaussianBlur(a, (0, 0), p['b'])
            a *= self.a * (0.8 if p['b'] > 1.5 else 1)
            br = (0.35 + 0.65 * abs(vol)) * self.l
            if self.metal:
                br = (0.22 + 0.5 * abs(vol) + 5.5 * max(0, vol) ** 26) * self.l
            pegar(img, p['c'] * br * a[..., None], a, x, y)


class Murcielagos:
    def __init__(self, n, semilla=1, c='#05040a', zona=(0.35, 1.0)):
        r = np.random.default_rng(semilla)
        self.p = [dict(o=r.random(), y=r.uniform(0.08, 0.42), t=r.uniform(12, 34), k=int(r.integers(18, 30)), f=r.random(), a=r.uniform(0.03, 0.1), s=1 if r.random() < 0.7 else -1) for _ in range(n)]
        self.c, self.z = lin(c), zona

    def __call__(self, img, f):
        for p in self.p:
            q = (p['o'] + p['s'] * f) % 1
            x = (self.z[0] + (self.z[1] - self.z[0] + 0.1) * q) * W
            y = (p['y'] + p['a'] * onda(q, 2, p['f'])) * H
            t = p['t']
            al = onda(f, p['k'], p['f'])
            ala = [(0.0, 0.05), (0.22, -0.2 - 0.25 * al), (0.55, -0.35 - 0.6 * al), (1.0, -0.05 - 0.75 * al), (0.82, 0.08 - 0.35 * al), (0.66, 0.02 - 0.2 * al), (0.5, 0.22 - 0.15 * al), (0.32, 0.12), (0.14, 0.3)]
            pts = [(-a, b) for a, b in reversed(ala)] + ala
            n = int(t * 3) | 1
            m = np.zeros((n, n), np.float32)
            P = np.array(pts) * t + n / 2
            cv2.fillPoly(m, [np.int32(P * 16)], 1.0, cv2.LINE_AA, 4)
            for dx in (-0.07, 0.07):
                cv2.fillPoly(m, [np.int32((np.array([(dx - 0.06, 0), (dx, -0.24), (dx + 0.06, 0)]) * t + n / 2) * 16)], 1.0, cv2.LINE_AA, 4)
            m = cv2.GaussianBlur(m, (0, 0), 0.8) * min(1, q / 0.05, (1 - q) / 0.05)
            pegar(img, self.c * m[..., None], m, x, y)


def poli(img, pts, c, desenf=2.0, a=1.0):
    m = np.zeros((H, W), np.float32)
    for p in pts:
        cv2.fillPoly(m, [np.int32(np.array(p) * [W, H] * 16)], 1.0, cv2.LINE_AA, 4)
    m = (cv2.GaussianBlur(m, (0, 0), desenf) * a)[..., None]
    img[:] = img * (1 - m) + np.asarray(c, np.float32) * m


def cresta(base, amp, semilla, oct=4):
    r = np.random.default_rng(semilla)
    x = np.arange(W) / W
    y = np.zeros(W)
    for o in range(oct):
        for _ in range(2):
            y += amp * 0.55 ** o * np.sin(TAU * x * r.uniform(0.7, 1.4) * 2 ** o + r.uniform(0, TAU))
    return np.clip(base + y, 0, 1)


def monte(img, y, c, desenf=1.5):
    m = np.clip((V - y[None]) * H / (1 + desenf) + 0.5, 0, 1).astype(np.float32)[..., None]
    img[:] = img * (1 - m) + (lin(c) if isinstance(c, str) else c) * m


def pulso(f, centro, ancho):
    """Sube y baja suave una vez por vuelta, con máximo en `centro`."""
    d = abs((f - centro + 0.5) % 1 - 0.5) / ancho
    return 0.5 + 0.5 * math.cos(math.pi * d) if d < 1 else 0.0


class Destellos:
    """Estrellas de luz de cuatro puntas que aparecen y se apagan."""

    def __init__(self, puntos, c='#fff2d0', largo=60, fuerza=2.4, dur=0.05):
        self.p, self.c, self.f, self.d = puntos, lin(c), fuerza, dur
        n = largo * 2 + 1
        y, x = np.mgrid[0:n, 0:n].astype(np.float32) - largo
        d = np.abs(x) + np.abs(y)
        cruz = (np.exp(-np.abs(x) / 1.3) + np.exp(-np.abs(y) / 1.3)) * np.clip(1 - d / largo, 0, 1) ** 2.2
        self.s = (cruz + 1.6 * np.exp(-(x * x + y * y) / 20)).astype(np.float32)

    def __call__(self, img, f):
        for x, y, t in self.p:
            a = pulso(f, t, self.d)
            if a > 0.01:
                sumar(img, self.s, x * W, y * H, self.c, a * self.f)


class Burbujas:
    """Hileras de burbujas dentro de un vaso, en coordenadas de la escena."""

    def __init__(self, vasos, n=16, c='#fff4dc', fuerza=0.9, semilla=3, cam=None):
        r = np.random.default_rng(semilla)
        self.c, self.f, self.p = lin(c), fuerza, []
        for x, y, z0, z1, rad in vasos:
            for _ in range(n):
                self.p.append((proyectar(x + r.uniform(-rad, rad), y - rad * 0.5, z0, **(cam or {})), (z1 - z0), r.random(), int(r.integers(2, 5)), r.random(), r.uniform(0.8, 1.7)))
        self.s = punto(1.0)

    def __call__(self, img, f, mover):
        for (px, py, pr), alto, o, v, fa, tam in self.p:
            q = (o + v * f) % 1
            m = mover(pr)
            x, y = px + 2.5 * onda(q, 3, fa), py - alto * q * FOCAL / pr
            x, y, _ = m @ [x, y, 1]
            sumar(img, self.s, x, y, self.c, self.f * tam * min(1, q / 0.1, (1 - q) / 0.06))


class Estrella:
    """Estrella fugaz: una sola pasada por vuelta."""

    def __init__(self, x0, y0, x1, y1, t, dur=0.09, c='#e8f0ff', fuerza=5):
        self.a = (x0 * W, y0 * H, x1 * W, y1 * H, t, dur, lin(c), fuerza)

    def __call__(self, img, f):
        x0, y0, x1, y1, t, dur, c, fu = self.a
        q = ((f - t) % 1) / dur
        if q < 1.35:
            for j in range(46):
                k = q - j * 0.0075
                if 0 <= k <= 1:
                    sumar(img, punto(1.5), x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, c, fu * (1 - j / 46) ** 2 * math.sin(math.pi * k) * 0.5)


# ── Temas ───────────────────────────────────────────────────────────────
def clasico():
    f = np.zeros((H, W, 3), np.float32) + lin('#1a120c')
    cam = dict(cam=(0, -6, 1.3), mira=(0, 0, 0.78))
    lam = [Pieza(f'lampara{i}', (x, 0.9, 2.4), lambda f, i=i: (0, 0, 2.6 * onda(f, 2, i * 0.18) + 0.7 * onda(f, 5, i * 0.3), 1), cam=cam) for i, x in enumerate((0.55, 1.75))]
    return Escena('clasico', {}, f, piezas=lam, camara=0.15, delante=[Vapor(0.512, 0.855, 0.46, 0.016, '#fff2e0', 0.6), Particulas(46, ['#ffd9a0', '#fff0d8'], (0.7, 1.5), True, (1, 1), (0.15, 0.6), (0.3, 1), semilla=5, enfoque=(7, 15))], expo=1.12, brillo=0.2)


def navidad():
    fondo = degradado([(0, '#4a2c16', 1.1), (0.5, '#21140d'), (1, '#0b0808')], 0.42, 0.62, True, 0.6, 0.9)
    cam = dict(cam=(0, -6, 1.35), mira=(0, 0, 0.80))
    bolas = [Pieza(f'bola{i}', (x, -0.5, 2.2), lambda f, i=i: (0, 0, (3.0 - i * 0.6) * onda(f, 2 + i, i * 0.35) + 0.8 * onda(f, 5, i * 0.2), 1), cam=cam) for i, x in enumerate((0.62, 0.9))]
    llamas = [llama(x, y, h, i * 0.37, **cam) for i, (x, y, h) in enumerate(((0.18, 0.12, 0.36), (0.36, 0.45, 0.52), (0.02, 0.5, 0.24)))]
    return Escena('navidad', {'vela': lambda f: vela(f, 0.2, 0.16), **{f'luces{i}': (lambda f, i=i: 0.62 + 0.55 * onda(f, 4, i / 3)) for i in range(3)}}, fondo, mecer=llamas, piezas=bolas, camara=0.2,
                  detras=[Fuego(0.36, 0.53, 0.76, 0.3, fuerza=0.5, base=7), Bokeh(20, ['#ff8a2a', '#ffb04a', '#ff6a1c'], (0.36, 0.5, 0.53, 0.74), (16, 44), (0.15, 0.5), 4, 14, 0.7),
                          Bokeh(38, ['#ffcf8a', '#ffb35c', '#ffe2b0', '#ff9a50'], (0.3, 0.02, 1, 0.6), (8, 26), (0.12, 0.6), 3)],
                  delante=[Particulas(120, ['#fff0d0', '#ffffff'], (0.8, 2.1), False, (1, 3), (0.3, 1.2), (0.25, 1), semilla=8, enfoque=(8, 18))], expo=1.12)


def halloween():
    b = degradado([(0, '#141c40'), (0.45, '#26305e'), (0.75, '#3c3a5e'), (1, '#16121e')])
    lu, lv, lr = 0.63, 0.27, 0.2
    d = np.sqrt(((U - lu) * W / H) ** 2 + (V - lv) ** 2)
    b += (np.exp(-(d / 0.42) ** 2) * 0.16)[..., None] * lin('#ffd9a0') + (np.exp(-(d / 0.24) ** 2) * 0.16)[..., None] * lin('#ffe6bf')
    n = ruido(W, H, 11, base=9)
    mares = np.clip((ruido(W, H, 17, base=6) - 0.42) * 3, 0, 1)
    m = np.clip((lr - d) * H / 1.6 + 0.5, 0, 1)[..., None]
    esf = np.sqrt(np.clip(1 - (d / lr) ** 2, 0, 1))
    luna = (0.55 + 0.45 * esf) * (0.86 + 0.28 * n) * (1 - 0.34 * mares)
    b = b * (1 - m) + (lin('#ffe3b4') * luna[..., None] * 0.62) * m
    monte(b, cresta(0.66, 0.02, 4), '#10101f', 3)
    s = '#07070f'
    C = lambda pts: [[(0.655 + x * 0.105, 0.68 - y * 0.38) for x, y in p] for p in pts]
    casa = [[(-.9, 0), (-.9, .5), (.55, .5), (.55, 0)], [(-1.05, .48), (-.2, .98), (.68, .48)], [(.42, 0), (.42, .92), (.95, .92), (.95, 0)], [(.32, .9), (.68, 1.52), (1.05, .9)], [(-1.35, 0), (-1.35, .34), (-.85, .34), (-.85, 0)], [(-1.45, .32), (-1.1, .62), (-.78, .32)],
            [(-.62, .6), (-.62, 1.02), (-.48, 1.02), (-.48, .6)], [(.665, 1.45), (.68, 1.75), (.695, 1.45)]]
    poli(b, C(casa), lin(s), 1.6)
    monte(b, cresta(0.685, 0.012, 9), s, 2.5)
    r = np.random.default_rng(3)
    ramas = []

    def rama(x, y, a, l, g):
        x2, y2 = x + math.cos(a) * l * H / W, y - math.sin(a) * l
        nx, ny = math.sin(a) * g * H / W, math.cos(a) * g
        ramas.append([(x - nx, y - ny), (x + nx, y + ny), (x2 + nx * 0.6, y2 + ny * 0.6), (x2 - nx * 0.6, y2 - ny * 0.6)])
        if l > 0.022:
            for _ in range(2 if l > 0.05 else 3):
                rama(x2, y2, a + r.uniform(-0.75, 0.75), l * r.uniform(0.6, 0.8), g * 0.6)
    rama(0.455, 0.72, 1.45, 0.17, 0.011)
    rama(0.96, 0.74, 1.75, 0.2, 0.013)
    poli(b, ramas, lin('#06060d'), 1.3)
    vent = C([[(-.62, .14), (-.62, .34), (-.42, .34), (-.42, .14)], [(-.12, .14), (-.12, .34), (.08, .34), (.08, .14)], [(.59, .5), (.59, .74), (.77, .74), (.77, .5)], [(-.29, .6), (-.29, .76), (-.12, .76), (-.12, .6)]])

    def ventanas(img, f):
        c = lin('#ff9a30') * 2.6
        for i, q in enumerate(vent):
            poli(img, [q], c * max(0.15, vela(f, i * 0.31, 0.5)), 1.2)
    cam = dict(cam=(0, -6, 1.15), mira=(0, 0, 0.76))
    llamas = [llama(x, y, h, i * 0.29, **cam) for i, (x, y, h) in enumerate(((0.08, 0.25, 0.4), (-0.12, 0.5, 0.26), (2.18, 0.45, 0.62)))]
    return Escena('halloween', {'vela': lambda f: np.float32([0.31, 0.5, 0.34]) * vela(f, 0.4, 0.34)}, b, mecer=llamas, camara=0.24,
                  detras=[ventanas, Niebla('#39406a', 0.42, 0.66, 0.12, 5), Murcielagos(20, 3)],
                  delante=[Confeti(16, ['#a8480e', '#c47a1c', '#6a2c0e'], (14, 26), (0.3, 1), (1, 2), 12, forma='petalo', desenfoque=(1.5, 5), luz_=0.5), Niebla('#5a5f8c', 0.26, 0.98, 0.16, 9), Particulas(24, ['#ffa040', '#ff7a20'], (0.8, 1.6), True, (1, 2), (0.4, 1.4), (0.4, 1), semilla=4)], expo=1.2, sat=1.0)


def patrias():
    b = degradado([(0, '#0d1d4c'), (0.5, '#1d3c7c'), (0.72, '#4a4a78'), (1, '#0c0f22')])
    monte(b, cresta(0.62, 0.035, 12), '#101c40', 5)
    franjas = [(1 / 6, '#0b3a94'), (1 / 6, '#f2f1ec'), (1 / 3, '#c8142a'), (1 / 6, '#f2f1ec'), (1 / 6, '#0b3a94')]
    asta = [[(0.417, 0.0), (0.417, 0.9), (0.4225, 0.9), (0.4225, 0.0)]]
    rueda = Pieza('rueda', (1.62, 0.55, 0.62), indice=lambda f: f * 4, mezcla=True, cam=dict(cam=(0, -6, 1.25), mira=(0, 0, 0.78)))
    return Escena('patrias', {'vela': lambda f: 0.5 * vela(f, 0.1, 0.24)}, b, piezas=[rueda], rigida=5.3, camara=0.2,
                  detras=[Artificios(6, ['#ffd98a', '#ff5a5a', '#8ab4ff', '#ffffff'], (0.45, 0.05, 0.98, 0.35), 5, (70, 130), 0.7, 90),
                          Bokeh(26, ['#ffcf8a', '#ffb060', '#fff0d0'], (0.35, 0.56, 1, 0.68), (5, 13), (0.15, 0.6), 6, 3),
                          lambda i, f: poli(i, asta, lin('#b0a080') * 0.5, 1.5), Bandera(int(W * 0.421), int(H * 0.05), 560, 300, franjas, 1.6)],
                  delante=[Particulas(40, ['#ffd9a0', '#ffc070'], (0.7, 1.5), True, (1, 1), (0.2, 0.8), (0.35, 1), semilla=7, enfoque=(8, 16))], expo=1.18, sat=0.92)


def amor():
    b = degradado([(0, '#4a1224', 0.9), (0.55, '#260812'), (1, '#0e0408')], 0.7, 0.35, True, 0.7, 1)
    def brindis(lado, dx, giro, alto):
        def m(f):
            q = pulso(f, 0.5, 0.26)
            rebote = 0.35 * giro * math.exp(-((f - 0.5) % 1) * 26) * math.sin(((f - 0.5) % 1) * 170) if 0.5 <= f < 0.72 else 0
            return lado * dx * q, alto * q, -lado * (giro * q ** 1.6 - rebote), 1
        return m
    cam = dict(cam=(0, -6, 1.35), mira=(0, 0, 0.78))
    copas = [Pieza('copa1', (0.95, 0.1, 0), brindis(-1, 0, 4.1, 0.1), cam=cam, reflejo=0.3), Pieza('copa0', (0.6, 0.15, 0), brindis(1, 0, 4.1, 0.1), cam=cam, reflejo=0.3)]
    bx, by, _ = proyectar(0.775, 0.12, 1.22, **cam)
    llamas = [llama(x, y, h, i * 0.31, **cam) for i, (x, y, h) in enumerate(((0.2, 0.4, 0.5), (0.0, 0.1, 0.3), (1.12, 0.75, 0.7)))]
    return Escena('amor', {'vela': lambda f: vela(f, 0.3, 0.2)}, b, mecer=llamas, piezas=copas,
                  detras=[Bokeh(52, ['#ff8a6a', '#ffb48a', '#ff5a78', '#ffd0a0', '#e83a5a'], (0.28, 0.02, 1, 0.72), (8, 36), (0.08, 0.45), 9)],
                  delante=[Destellos([(bx / W, by / H, 0.51)], '#ffe2c0', 70, 3, 0.045), Confeti(30, ['#b00a22', '#8e0618', '#d8486a'], (15, 27), (0.3, 1), (1, 1), 5, forma='petalo', desenfoque=(1.5, 5), luz_=0.75),
                           Particulas(40, ['#ffd0a8', '#ff9a8a'], (0.7, 1.4), True, (1, 1), (0.2, 0.8), (0.3, 1), semilla=3)], expo=1.22)


def madre():
    b = degradado([(0, '#fff0d0', 1.15), (0.35, '#d8d4a8', 0.8), (0.75, '#8fa07a', 0.55), (1, '#6f7f62', 0.45)], 0.42, 0.05, True, 0.9, 1.1)
    hojas = Bokeh(46, ['#a8c08a', '#c8d8a0', '#e8e0b0', '#8aa878'], (0.28, 0.0, 1, 0.55), (20, 58), (0.08, 0.34), 4, 14)
    marco = [[(0.505, 0), (0.505, 0.62), (0.519, 0.62), (0.519, 0)], [(0.0, 0.245), (0.0, 0.265), (1, 0.265), (1, 0.245)], [(0.93, 0), (0.93, 0.62), (0.945, 0.62), (0.945, 0)]]
    rayos = np.clip(np.sin((U * 1.5 + V * 0.9) * 13) * 0.5 + 0.5, 0, 1) ** 3 * np.clip(1 - V * 1.05, 0, 1)

    def sol(img, f):
        img += (rayos * (0.085 + 0.03 * onda(f)))[..., None] * lin('#ffe2b0')
    cam = dict(cam=(0, -6, 1.45), mira=(0, 0, 0.78))
    rx, _, _ = proyectar(1.62, 0.2, 0.5, **cam)
    ry0, ry1 = proyectar(1.62, 0.2, 1.4, **cam)[1], proyectar(1.62, 0.2, 0.5, **cam)[1]
    ramo = Mecer(rx - 240, rx + 240, ry0, ry1, 13, (1, 3), 0.2, 2, 1.4)

    def vuelo(f):
        a = TAU * f
        return 0.5 * math.sin(a) + 0.1 * math.sin(3 * a), 0.1 * math.sin(2 * a + 0.6) + 0.05 * math.sin(5 * a), 16 * math.cos(a) - 6, 1 + 0.16 * math.cos(a)
    mariposa = Pieza('mariposa', (0.9, 0.0, 1.15), vuelo, lambda f: f * 20, tapada=False, cam=cam)
    return Escena('madre', {}, b, mecer=[ramo], piezas=[mariposa], detras=[hojas, lambda i, f: poli(i, marco, lin('#fffaf0') * 0.8, 5)],
                  delante=[sol, Vapor(0.604, 0.825, 0.5, 0.018, '#ffffff', 0.5, vueltas=1), Confeti(16, ['#e58aa4', '#f2b8c6'], (14, 22), (0.35, 1), (1, 1), 8, forma='petalo', desenfoque=(1, 4)),
                           Particulas(60, ['#fff6e0'], (0.7, 1.6), True, (1, 1), (0.2, 0.7), (0.2, 1), semilla=6, enfoque=(8, 18))], expo=0.86, sat=1.12, brillo=0.1)


def padre():
    b = degradado([(0, '#16283a'), (0.35, '#2f4a50'), (0.5, '#4a5a48'), (1, '#0c100e')])
    monte(b, cresta(0.4, 0.05, 5), '#15241c', 14)
    luces = Bokeh(30, ['#ffd28a', '#ffc070', '#ffe2b0'], (0.25, 0.05, 1, 0.2), (13, 22), (0.5, 1.3), 8, 5, 0.25)
    for i, p in enumerate(luces.p):
        p['x'] = (0.24 + 0.79 * i / 29) * W
        p['y'] = (0.06 + 0.12 * (1 - (2 * ((i / 29 * 2) % 1) - 1) ** 2)) * H
    # Las llamas salen por delante del carbón y por detrás de la carne se intuyen
    return Escena('padre', {'fuego': lambda f: np.float32([0.62, 0.86, 0.6]) * vela(f, 0.2, 0.32)}, b, camara=0.2, detras=[Bokeh(30, ['#6a8a4a', '#8aa05a', '#c8b060'], (0.25, 0.2, 1, 0.5), (14, 40), (0.04, 0.16), 3), luces],
                  delante=[Fuego(0.56, 1.02, 0.785, 0.27, 6, 0.3, 4, 13), Vapor(0.66, 0.6, 0.62, 0.05, '#d8d4cc', 0.3, 3), Vapor(0.84, 0.62, 0.62, 0.06, '#d8d4cc', 0.28, 8),
                           Particulas(130, ['#ff9a30', '#ff6a14', '#ffc060'], (0.7, 1.7), True, (1, 3), (0.8, 3), (0.42, 1), semilla=9, vaiven=46, vy=(-0.05, 0.85))], expo=1.2, sat=1.0)


def anio_nuevo():
    b = degradado([(0, '#070b20'), (0.5, '#101a3c'), (0.72, '#2a2440'), (1, '#07070c')])
    r = np.random.default_rng(4)
    ed = []
    x = 0.0
    while x < 1:
        w = r.uniform(0.02, 0.05)
        ed.append([(x, 0.7), (x, 0.7 - r.uniform(0.05, 0.2)), (x + w, 0.7 - r.uniform(0.05, 0.2)), (x + w, 0.7)])
        ed[-1][2] = (x + w, ed[-1][1][1])
        x += w
    poli(b, ed, lin('#070a18'), 4)
    art = Artificios(13, ['#ffcf70', '#ffe6b0', '#ffb040', '#ff7a90', '#9ac0ff'], (0.32, 0.06, 1.0, 0.46), 11, (100, 200), 1.0, 130)
    def brindis(lado, dx, giro, alto):
        def m(f):
            q = pulso(f, 0.5, 0.26)
            rebote = 0.35 * giro * math.exp(-((f - 0.5) % 1) * 26) * math.sin(((f - 0.5) % 1) * 170) if 0.5 <= f < 0.72 else 0
            return lado * dx * q, alto * q, -lado * (giro * q ** 1.6 - rebote), 1
        return m
    copas = [Pieza('copa1', (1.46, -0.1, 0), brindis(-1, 0.04, 3.1, 0.12), reflejo=0.35), Pieza('copa0', (1.05, -0.05, 0), brindis(1, 0.04, 3.1, 0.12), reflejo=0.35)]
    bx, by, _ = proyectar(1.255, -0.08, 1.32)
    return Escena('anio-nuevo', {'fuegos': lambda f: 0.25 + 1.5 * min(1.6, art.brillo(f))}, b, piezas=copas, camara=0.14,
                  detras=[Bokeh(70, ['#ffcf8a', '#ffb060', '#fff0d0', '#9ab4ff'], (0.2, 0.52, 1, 0.7), (4, 12), (0.2, 0.8), 6, 2), art],
                  delante=[Destellos([(bx / W, by / H, 0.51)], '#fff0c8', 90, 4, 0.05), Confeti(90, ['#e8b04a', '#f6dc9a', '#c98a2a'], (5, 11), (0.25, 1), (1, 2), 6, True, desenfoque=(1.5, 6)),
                           Particulas(60, ['#ffe0a0', '#ffc870'], (0.7, 1.6), False, (1, 1), (0.4, 1.6), (0.2, 1), semilla=8, enfoque=(8, 20))], expo=1.2, brillo=0.2)


def semana_santa():
    b = degradado([(0, '#6a86a8'), (0.28, '#d8a47c', 1.1), (0.5, '#ffb866', 1.5), (0.7, '#e0884a')])
    d = np.sqrt(((U - 0.56) * W / H) ** 2 + (V - 0.44) ** 2)
    b += (np.exp(-(d / 0.3) ** 2) * 1.1 + np.exp(-(d / 0.09) ** 2) * 2.2)[..., None] * lin('#ffc070')
    for y, a, c, s, bl in ((0.47, 0.04, '#b0806a', 3, 4), (0.53, 0.045, '#7c6250', 8, 5), (0.59, 0.035, '#4c4a34', 14, 6), (0.65, 0.02, '#2c3420', 21, 8)):
        monte(b, cresta(y, a, s), c, bl)
    nub = Niebla('#ffe0b8', 0.3, 0.2, 0.12, 15, 2, 2.2)
    cam = dict(cam=(0, -6, 1.35), mira=(0, 0, 0.8))
    llamas = [llama(x, y, h, i * 0.31, **cam) for i, (x, y, h) in enumerate(((0.28, 0.5, 0.42), (0.08, 0.62, 0.28)))]

    class Palomas:
        """Bandada lejana, a contraluz, que cruza el cielo planeando."""
        def __init__(s):
            r = np.random.default_rng(6)
            s.p = [(r.uniform(-0.12, 0.12), r.uniform(-0.07, 0.07), r.uniform(9, 16), r.random(), int(r.integers(14, 19))) for _ in range(11)]

        def __call__(s, img, f):
            for dx, dy, t, fa, k in s.p:
                q = (f + 0.35 + dx) % 1
                x, y = (0.44 + 0.62 * q) * W, (0.25 + dy - 0.1 * math.sin(math.pi * q) + 0.012 * onda(f, 3, fa)) * H
                al = onda(f, k, fa) * (0.35 + 0.65 * (0.5 + 0.5 * onda(f, 3, fa)))
                ala = [(0.08, -0.1), (0.5, -0.28 - 0.5 * al), (1.0, -0.12 - 0.85 * al), (0.55, -0.02 - 0.42 * al), (0.1, 0.12)]
                n = int(t * 3) | 1
                m = np.zeros((n, n), np.float32)
                cv2.fillPoly(m, [np.int32((np.array([(-a, b) for a, b in reversed(ala)] + ala) * t + n / 2) * 16)], 1.0, cv2.LINE_AA, 4)
                m = cv2.GaussianBlur(m, (0, 0), 0.8) * min(1, q / 0.08, (1 - q) / 0.08) * 0.8
                pegar(img, lin('#4a3230') * m[..., None], m, x, y)
    return Escena('semana-santa', {'vela': lambda f: vela(f, 0.5, 0.2)}, b, mecer=llamas, camara=0.24, detras=[Palomas(), nub, Niebla('#ffcf98', 0.34, 0.56, 0.06, 25)],
                  delante=[Particulas(50, ['#ffe6b8', '#ffd090'], (0.7, 1.6), True, (1, 1), (0.3, 1), (0.25, 1), semilla=6, enfoque=(9, 20))], expo=0.92, sat=1.1, brillo=0.12)


def verano():
    b = degradado([(0, '#3f9fd8'), (0.4, '#a8dcec', 1.1), (0.41, '#1f8fae'), (0.56, '#3fc0c4'), (0.62, '#9ae0d4'), (0.64, '#ecd9b0'), (1, '#e0c492')])
    n1, n2 = ruido(W, H, 7, base=26, octavas=3), ruido(W, H, 8, base=40, octavas=2)
    prof = np.clip((V - 0.41) / 0.21, 0, 1)
    zona = ((V > 0.41) & (V < 0.63)).astype(np.float32)
    nube = np.clip(ruido(W, H, 31, base=4, octavas=6) - 0.52, 0, 1) * 2.4 * np.exp(-((V - 0.24) / 0.12) ** 2)
    b = b * (1 - nube[..., None]) + lin('#ffffff') * 1.15 * nube[..., None]
    YYs = (np.clip(V - 0.41, 0, 1) * H * 6).astype(np.float32)

    def mar(img, f):
        a = cv2.remap(n1, ((XX * 0.35 + f * W) % W).astype(np.float32), YYs % H, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
        c = cv2.remap(n2, ((XX * 0.35 - f * W) % W).astype(np.float32), YYs % H, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
        g = np.clip((a * c - 0.3) * 9, 0, 1) * zona * (1 - 0.5 * prof)
        img += g[..., None] * lin('#ffffff') * 0.85
        orilla = 0.612 + 0.014 * onda(f, 2) + 0.006 * np.sin(U * 21 + 3)
        esp = np.exp(-((V - orilla) / 0.007) ** 2)
        img[:] = img * (1 - esp[..., None] * 0.8) + esp[..., None] * 0.8 * lin('#ffffff')
        img[:] = cv2.GaussianBlur(img, (0, 0), 5.5)

    def palma(img, f):
        for k, (a0, l) in enumerate(((2.5, .42), (2.95, .5), (3.4, .46), (3.9, .36), (2.05, .3))):
            a = a0 + 0.1 * onda(f, 2, k * 0.17) + 0.025 * onda(f, 5, k * 0.3)
            pts = []
            for s in np.linspace(0, 1, 15):
                x, y = 1.02 + math.cos(a) * l * s * 0.62, -0.03 - math.sin(a) * l * s * 0.55 + 0.42 * s * s * l
                for sg in (-1, 1):
                    q = a + sg * 1.0 - math.pi * 0
                    L = 0.17 * math.sin(math.pi * (0.12 + 0.85 * s))
                    pts.append([(x, y), (x + math.cos(q) * L * 0.42 - 0.004, y - math.sin(q) * L * 0.6 + L * 0.55), (x + 0.009, y + 0.012)])
            poli(img, pts, lin('#1f5a2a'), 5)
    cam = dict(cam=(0, -6, 1.2), mira=(0, 0, 0.8))
    burb = Burbujas([(0.72, 0.0, 0.06, 0.6, 0.12), (1.2, -0.12, 0.06, 0.6, 0.12), (1.66, 0.14, 0.06, 0.6, 0.12)], 26, '#ffffff', 0.42, cam=cam)
    mx, my, _ = proyectar(1.2, -0.12, 0.62, **cam)
    menta = Mecer(mx - 70, mx + 70, my - 90, my, 6, (2, 5), 0.1)
    return Escena('verano', {}, b, extra=burb, mecer=[menta], camara=0.26, rigida=5.2, detras=[mar, palma], delante=[Destellos([(0.7, 0.36, 0.15), (0.86, 0.34, 0.45), (0.965, 0.36, 0.78), (0.78, 0.8, 0.6)], '#ffffff', 40, 1.3, 0.05), Particulas(26, ['#ffffff'], (0.8, 1.6), True, (1, 1), (0.3, 0.9), (0.3, 1), semilla=2, enfoque=(9, 20))], expo=0.86, sat=1.14, brillo=0.09)


def futbol():
    b = degradado([(0, '#060d1a'), (0.4, '#0f2238'), (0.6, '#1a3444'), (0.72, '#143018'), (1, '#0a1c0a')])
    r = np.random.default_rng(5)
    g = np.zeros((H, W, 3), np.float32)
    for _ in range(9000):
        x, y = r.uniform(0, 1), r.uniform(0.3, 0.63)
        g[int(y * H), int(x * W)] += np.array(r.choice([[.9, .8, .7], [.3, .4, .9], [.9, .25, .2], [.9, .9, .9], [.8, .7, .2]])) * r.uniform(0.3, 1.6)
    b += cv2.GaussianBlur(g, (0, 0), 3.4) * 2.6
    monte(b, np.full(W, 0.63), '#0c2436', 3)
    monte(b, np.full(W, 0.665), '#1c4a1c', 5)
    focos = [(0.36, 0.13), (0.62, 0.08), (0.93, 0.12)]
    haz = np.zeros((H, W), np.float32)
    for x, y in focos:
        an = np.arctan2((V - y) * H, (U - x) * W)
        d = np.sqrt(((U - x) * W) ** 2 + ((V - y) * H) ** 2)
        for a0 in (0.9, 1.35, 1.8, 2.25):
            haz += np.exp(-((an - a0) / 0.13) ** 2) * np.exp(-d / 420)
    D = disco(15)

    def luces(img, f):
        for i, (x, y) in enumerate(focos):
            for j in range(12):
                sumar(img, D, x * W + (j % 6 - 2.5) * 21, y * H + (j // 6 - 0.5) * 24, lin('#eaf4ff'), 2.6 * (1 + 0.05 * onda(f, 3 + i, j * 0.1)))
        img += (haz * (0.16 + 0.03 * onda(f, 1)))[..., None] * lin('#cfe4ff')

    class Flashes:
        def __init__(s):
            q = np.random.default_rng(8)
            s.p = [(q.uniform(0.25, 1), q.uniform(0.32, 0.6), q.random()) for _ in range(46)]

        def __call__(s, img, f):
            for x, y, t in s.p:
                d = ((f - t) % 1) * DURACION
                if d < 0.25:
                    sumar(img, punto(7), x * W, y * H, lin('#ffffff'), 3.5 * (1 - d / 0.25))
    cam = dict(cam=(0, -6, 0.62), mira=(0, 0, 0.72))

    def salto(f):
        q = (6 * f) % 1  # seis botes, cada uno una parábola
        return 4 * q * (1 - q)

    def bote(f):
        z = salto(f)
        ap = max(0, 1 - z / 0.12)
        return 0, 0.55 * z - 0.02 * ap, 0, 1

    def sombra(img, f, M):
        z = salto(f)
        x, y, _ = M @ [*proyectar(1.3, -0.12, 0.05, **cam)[:2], 1]
        rx, ry = 150 * (1 + 0.55 * z), 24 * (1 + 0.5 * z)
        s = np.exp(-(((XX - x) / rx) ** 2 + ((YY - y) / ry) ** 2)) * 0.82 * (1 - 0.62 * z)
        img *= (1 - s)[..., None]

    class Cesped:
        """Briznas y gotas que saltan en cada bote."""
        def __init__(s):
            r = np.random.default_rng(12)
            s.p = [(r.uniform(-1, 1), r.uniform(0.4, 1.3), r.uniform(1, 2.2), r.random()) for _ in range(70)]
            s.x, s.y, _ = proyectar(1.3, -0.3, 0.04, **cam)

        def __call__(s, img, f):
            t = ((6 * f) % 1) * DURACION / 6
            if t < 0.95:
                for vx, vy, rad, c in s.p:
                    sumar(img, punto(rad), s.x + 60 * vx + 230 * vx * t, s.y - 330 * vy * t + 430 * t * t, lin('#6ab83a' if c < 0.6 else '#dcecff'), 0.8 * (1 - t / 0.95) * min(1, t / 0.08))
    bola = Pieza('bola', (1.3, 0, 0.43), bote, lambda f: f * 3, sombra=sombra, cam=cam, tapada=False)
    return Escena('futbol', {}, b, piezas=[bola], camara=0.22, detras=[luces, Flashes(), Niebla('#9ab8d0', 0.16, 0.6, 0.14, 7)],
                  delante=[Cesped(), Particulas(60, ['#e0f0ff', '#ffffff'], (0.7, 1.5), False, (1, 2), (0.2, 0.8), (0.2, 1), semilla=6, enfoque=(8, 18)), Niebla('#a8c4d8', 0.07, 0.72, 0.2, 12)], expo=1.12, brillo=0.2)


def black_friday():
    b = degradado([(0, '#3a2a10', 0.8), (0.5, '#120d06'), (1, '#040403')], 0.72, 0.42, True, 0.62, 0.9)

    def haz(img, f):
        for k, (x0, a) in enumerate(((0.52, 0.32), (0.98, -0.3))):
            an = a + 0.16 * onda(f, 1, k * 0.5)
            dx = (U - x0) * W - V * H * math.tan(an)
            img += (np.exp(-(dx / (26 + V * 90)) ** 2) * (1 - V * 0.75) * 0.17)[..., None] * lin('#ffd28a')
    pct = Pieza('porciento', (0.98, 0.3, 1.12), lambda f: (0, 0.045 * onda(f, 2), 0, 1), lambda f: f * 2)
    return Escena('black-friday', {'barrido': lambda f: 0.5 + 0.7 * onda(f, 1)}, b, piezas=[pct], detras=[haz, Bokeh(44, ['#ffc860', '#e8a030', '#ffe6a8'], (0.3, 0.02, 1, 0.66), (6, 28), (0.08, 0.5), 5)],
                  delante=[Destellos([(0.62, 0.72, 0.1), (0.905, 0.52, 0.3), (0.76, 0.62, 0.55), (0.98, 0.6, 0.72), (0.55, 0.75, 0.88)], '#ffe2a0', 55, 2.2, 0.05), Confeti(70, ['#e8b04a', '#f6dc9a', '#b87a20'], (4, 9), (0.25, 1), (1, 1), 6, True, desenfoque=(1.5, 5)),
                           Particulas(110, ['#ffd890', '#ffb840', '#fff0c8'], (0.6, 1.6), True, (1, 1), (0.4, 1.8), (0.2, 1), semilla=8, enfoque=(8, 20))], expo=1.3, brillo=0.2)


def clases():
    b = degradado([(0, '#f2e2c0', 1.1), (0.5, '#6f8a7a', 0.7), (1, '#3c5248', 0.6)], 0.3, 0.05, True, 0.9, 1.2)
    piz = np.clip((U - 0.44) * 60, 0, 1) * np.clip((0.56 - V) * 60, 0, 1)
    b = b * (1 - piz[..., None] * 0.86) + lin('#24443a') * 0.9 * piz[..., None] * 0.86
    b *= (0.93 + 0.14 * ruido(W, H, 9, base=5))[..., None]
    poli(b, [[(0.43, 0.545), (0.43, 0.575), (1, 0.575), (1, 0.545)], [(0.43, 0), (0.43, 0.575), (0.442, 0.575), (0.442, 0)]], lin('#8a6038') * 0.9, 4)
    ray = np.clip(np.sin((U * 1.4 + V * 1.0) * 11 + 1) * 0.5 + 0.5, 0, 1) ** 3 * np.clip(1.1 - V, 0, 1) * np.clip(1.15 - U, 0, 1)

    def sol(img, f):
        img += (ray * (0.12 + 0.035 * onda(f)))[..., None] * lin('#ffe2b0')
    # Dos pasadas por vuelta: nace chico al fondo, viene hacia la cámara y sale
    def vuelo(f):
        q = (2 * f) % 1
        return -0.42 + 2.15 * q ** 1.35, -0.16 + 0.3 * math.sin(math.pi * q * 1.1) + 0.03 * math.sin(TAU * 3 * q), 9 * math.cos(math.pi * q * 1.1), 0.28 + 1.05 * q ** 1.2
    avion = Pieza('avion', (0.9, 0.2, 1.2), vuelo, lambda f: 2 * f, mezcla=True, tapada=False, alfa=lambda f: min(1, ((2 * f) % 1) / 0.12))
    return Escena('clases', {}, b, piezas=[avion], camara=0.24, detras=[Bokeh(18, ['#fff0d0', '#ffe0b0', '#d8e8d0'], (0.0, 0, 0.42, 0.5), (24, 60), (0.08, 0.3), 5)],
                  delante=[sol, Particulas(90, ['#fff4dc'], (0.7, 1.7), True, (1, 1), (0.3, 1), (0.1, 1), semilla=7, enfoque=(8, 20))], expo=0.92, sat=1.06, brillo=0.09)


def nino():
    b = degradado([(0, '#f6ead8', 1.0), (0.5, '#c8d8ea', 0.9), (1, '#b0a8c8', 0.8)], 0.7, 0.2, True, 0.9, 1)
    cam = dict(cam=(0, -6, 1.3), mira=(0, 0, 0.84))
    gs = ((1.2, 1.0, 1.4), (1.72, 1.3, 1.55), (2.2, 0.9, 1.25), (0.72, 1.4, 1.35), (1.5, 0.8, 0.95), (2.0, 1.6, 0.95))
    globos = sorted([(p[1], Pieza(f'globo{i}', p, lambda f, i=i: (0.09 * onda(f, 1, i * 0.23), 0.085 * onda(f, 2, i * 0.31) + 0.03 * onda(f, 3, i * 0.17), 5.5 * onda(f, 1, i * 0.23 + 0.2), 1), cam=cam)) for i, p in enumerate(gs)], key=lambda t: -t[0])
    pals = [Pieza('paleta1', (0.2, 0.3, 0.0), lambda f: (0, 0, 5 * onda(f, 2, 0.3), 1), cam=cam), Pieza('paleta0', (0.42, 0.1, 0.0), lambda f: (0, 0, 6 * onda(f, 2), 1), cam=cam)]
    return Escena('nino', {}, b, piezas=[g for _, g in globos] + pals, camara=0.2, detras=[Bokeh(46, ['#ffe0b0', '#ffc8c8', '#c0e0f0', '#ffffff', '#e8d0f0'], (0.2, 0, 1, 0.66), (12, 44), (0.08, 0.32), 7)],
                  delante=[Confeti(58, ['#d9485a', '#f0b43c', '#2f9a9a', '#5a78c8', '#f2ece0', '#e8c060'], (6, 12), (0.2, 1), (1, 2), 4, desenfoque=(1.5, 5)),
                           Particulas(30, ['#ffffff'], (0.8, 1.6), True, (1, 1), (0.3, 0.8), (0.2, 1), semilla=5, enfoque=(9, 20))], expo=0.84, sat=1.14, brillo=0.08)


def lluvia():
    b = degradado([(0, '#6f8a98', 0.8), (0.45, '#5a7a78', 0.7), (0.7, '#2f4640', 0.7), (1, '#1a2422', 0.7)])
    for y, a, c, s, bl in ((0.4, 0.05, '#4c6a68', 5, 16), (0.52, 0.04, '#33504a', 9, 18)):
        monte(b, cresta(y, a, s), c, bl)
    Bokeh(34, ['#ffcf8a', '#ffb060', '#ff7a50', '#d8f0ff'], (0.2, 0.3, 1, 0.66), (14, 34), (0.15, 0.6), 12)(b, 0)
    r = np.random.default_rng(6)

    # Gotas quietas: cada una es una lente que muestra el fondo de cabeza
    def gota(alt, x, y, rad, est=1.0):
        n = int(rad * 2.6 * est) + 4
        x0, y0 = int(x) - n, int(y) - n
        if x0 >= W - 1 or y0 >= H - 1 or x0 + 2 * n <= 1 or y0 + 2 * n <= 1:
            return
        ys, xs = np.mgrid[max(0, y0):min(H, y0 + 2 * n), max(0, x0):min(W, x0 + 2 * n)]
        if ys.size == 0:
            return
        d2 = ((xs - x) / rad) ** 2 + ((ys - y) / (rad * est * np.where(ys < y, 1.25, 1))) ** 2
        h = np.sqrt(np.clip(1 - d2, 0, 1)) * rad
        zona = alt[ys[0, 0]:ys[-1, 0] + 1, xs[0, 0]:xs[0, -1] + 1]
        np.maximum(zona, h, out=zona)
    fijo = np.zeros((H, W), np.float32)
    for _ in range(1700):
        gota(fijo, r.uniform(0, W), r.uniform(0, H * 0.72), r.choice([1.2, 1.8, 2.6, 3.8, 5.4], p=[.34, .3, .2, .11, .05]), r.uniform(0.9, 1.25))
    corren = [dict(x=r.uniform(0.08, 1) * W, o=r.random(), v=int(r.integers(1, 3)), rad=r.uniform(4.2, 7.5), f=r.random()) for _ in range(30)]

    def vidrio(img, f):
        alt = fijo.copy()
        limpio = np.zeros((H, W), np.float32)
        for p in corren:
            q = (p['o'] + p['v'] * f) % 1
            # Baja a tirones: se detiene y vuelve a correr
            q = q + 0.028 * math.sin(TAU * 4 * q)
            y = (-0.06 + 0.84 * q) * H
            sx = lambda yy: p['x'] + 5 * math.sin(yy * 0.018 + p['f'] * 9) + 2.5 * math.sin(yy * 0.05 + p['f'] * 5)
            pts = np.array([[sx(yy), yy] for yy in np.arange(max(0, y - 230), y, 12)] + [[sx(y), y]])
            if len(pts) > 1:
                cv2.polylines(limpio, [np.int32(pts * 16)], False, 1.0, int(p['rad'] * 1.7), cv2.LINE_AA, 4)
            gota(alt, sx(y), y, p['rad'], 1.4)
            for j in range(1, 7):
                gota(alt, sx(y - j * 31 - 9), y - j * 31 - 9 - 6 * math.sin(j * 3 + p['f'] * 9), p['rad'] * (0.42 - 0.04 * j), 1.1)
        limpio = cv2.GaussianBlur(limpio, (0, 0), 2)
        alt = np.where(limpio > 0.3, np.where(alt > 3.2, alt, 0), alt)
        gx, gy = cv2.Sobel(alt, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(alt, cv2.CV_32F, 0, 1, ksize=3) / 8
        mg = np.clip(alt / 1.1, 0, 1)
        ref = cv2.remap(img, np.clip(XX - gx * 95, 0, W - 1), np.clip(YY - gy * 95, 0, H - 1), cv2.INTER_LINEAR)
        borde = np.clip(1.12 - 0.42 * np.sqrt(gx * gx + gy * gy), 0.35, 1.15)
        ref = ref * borde[..., None] * 1.12 + (np.clip(-gx * 0.5 - gy * 0.8 - 0.35, 0, 1) ** 2 * 1.4)[..., None]
        emp = 0.17 * (1 - limpio)[..., None]
        img[:] = img * (1 - emp) + lin('#a8bcc4') * 0.62 * emp
        img[:] = img * (1 - mg[..., None]) + ref * mg[..., None]
        img *= (V < 0.75)[..., None] * 1.0
    cam = dict(cam=(0, -6, 1.3), mira=(0, 0, 0.8))
    llamas = [llama(0.58, 0.3, 0.3, 0.1, **cam), llama(0.36, 0.55, 0.2, 0.5, **cam)]

    class Lluvia:
        """Hilos de lluvia detrás del vidrio, en tres distancias."""
        def __init__(s):
            q = np.random.default_rng(3)
            s.p = [(q.uniform(-0.05, 1.05), q.random(), int(q.integers(9, 18)), q.uniform(18, 60), q.uniform(0.05, 0.17)) for _ in range(230)]

        def __call__(s, img, f):
            m = np.zeros((H, W), np.float32)
            for x, o, v, l, a in s.p:
                y = ((o + v * f) % 1 * 1.2 - 0.1) * H
                cv2.line(m, (int((x * W - y * 0.09) * 16), int(y * 16)), (int((x * W - (y + l) * 0.09) * 16), int((y + l) * 16)), a, 1, cv2.LINE_AA, 4)
            img += cv2.GaussianBlur(m, (0, 0), 0.9)[..., None] * lin('#d8e8f0') * 1.3
    return Escena('lluvia', {'vela': lambda f: vela(f, 0.3, 0.2)}, b, mecer=llamas, detras=[Lluvia(), vidrio],
                  delante=[Vapor(0.768, 0.8, 0.56, 0.018, '#fff4e8', 0.62, vueltas=1), Particulas(18, ['#ffd9a8'], (0.7, 1.4), True, (1, 1), (0.2, 0.6), (0.4, 1), semilla=3)], expo=1.12, sat=1.08)


COMPOSICIONES = {'clasico': clasico, 'navidad': navidad, 'halloween': halloween, 'patrias': patrias, 'amor': amor, 'madre': madre, 'padre': padre,
                 'anio-nuevo': anio_nuevo, 'semana-santa': semana_santa, 'verano': verano, 'futbol': futbol, 'black-friday': black_friday, 'clases': clases,
                 'nino': nino, 'lluvia': lluvia}
