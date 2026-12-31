"""Los personajes de cada tema en 3D: lo que cuelga, vuela, se asoma, salta y brota.

    python3 scripts/objetos/objetos.py [--muestras 28] [nombre…]

Deja una tira por objeto en public/objetos: cuadros cuadrados, uno al lado
del otro (vueltas y aleteos completos, para que el bucle no tenga costura).
Cada objeto se modela alrededor del origen, mirando hacia -Y.
"""
import os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'videos'))
from taller import *
import modelos as M
from mathutils import Matrix, Vector

_tubo = tubo
LADO = 200
objetos = {}


def obj(cuadros=1, inclina=0.12, ref=(0,)):
    """ref: en qué momentos medir el tamaño para el encuadre."""
    def deco(fn):
        objetos[fn.__name__] = (fn, cuadros, inclina, ref)
        return fn
    return deco


def P(nombre, c, rug=0.3, **k):
    k.setdefault('capa', 0.5)
    return mat(nombre, c, rug, **k)


def todos():
    return [o for o in bpy.data.objects if o.type == 'MESH']


def giro(eje=(0, 0, 1), vueltas=1, grupo=None):
    os_ = grupo or todos()
    return lambda f: girar(os_, (0, 0, 0), eje, f * TAU * vueltas)


def suave(perfil, n=50):
    from scipy.interpolate import PchipInterpolator
    r, z = zip(*perfil)
    s = np.r_[0, np.cumsum(np.hypot(np.diff(r), np.diff(z)))]
    t = np.linspace(0, s[-1], n)
    return [(max(0.0005, float(a)), float(b)) for a, b in zip(PchipInterpolator(s, r)(t), PchipInterpolator(s, z)(t))]


def extruir(pts, grosor, m, bisel=0.03, hueco=None, **k):
    """Contorno (x, z) con cuerpo hacia y, bordes redondeados."""
    n = len(pts)
    a = sum(pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1] for i in range(n))
    if a < 0:
        pts = pts[::-1]
    y = grosor / 2
    v = [(x, -y, z) for x, z in pts] + [(x, y, z) for x, z in pts]
    o = malla(v, [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], m, suave=False, **k)
    if bisel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments, b.limit_method, b.angle_limit = bisel, 4, 'ANGLE', 0.6
        o.data.shade_smooth()
        o.modifiers.new('w', 'WEIGHTED_NORMAL')
    return o


def curva_corazon(e=1.0, n=90):
    return [(e * 0.062 * 16 * math.sin(t) ** 3, e * 0.062 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in np.linspace(0, TAU, n + 1)[:-1]]


def corazon_(m, e=1.0, pos=(0, 0, 0), gordo=0.42):
    """Corazón inflado: anillos que se cierran hacia el frente y la espalda."""
    c = curva_corazon(e)
    n, v, f = len(c), [], []
    K = 12
    for k in range(-K, K + 1):
        q = k / K * math.pi / 2
        s, y = math.cos(q) ** 0.75, math.sin(q) * gordo * e
        v += [(x * max(s, 0.001), y, (z - 0.05 * e) * max(s, 0.001) + 0.05 * e) for x, z in c]
    for k in range(2 * K):
        f += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
    return malla(v, f, m, pos=pos)


def tubo(puntos, r, m, seg=10, **k):
    """Como el del taller, pero sin torcerse en aros y asas de frente."""
    Q = np.array(puntos, float)
    if np.ptp(Q[:, 1]) > 1e-6:
        return _tubo(puntos, r, m, seg, **k)
    N = len(Q)
    R = np.full(N, r) if np.isscalar(r) else np.array(r)
    T = np.gradient(Q, axis=0)
    if np.allclose(Q[0], Q[-1]):
        T[0] = T[-1] = Q[1] - Q[-2]
    T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
    v, c = [], []
    for i in range(N):
        a = np.cross(T[i], (0, 1, 0))
        for s in range(seg):
            t = TAU * s / seg
            v.append(Q[i] + R[i] * (math.cos(t) * a + math.sin(t) * np.array([0, 1, 0])))
    for i in range(N - 1):
        c += [(i * seg + s, i * seg + (s + 1) % seg, (i + 1) * seg + (s + 1) % seg, (i + 1) * seg + s) for s in range(seg)]
    if not np.allclose(Q[0], Q[-1]):
        c += [tuple(range(seg)), tuple(reversed(range((N - 1) * seg, N * seg)))]
    return malla(v, c, m, **k)


def curva(ps, n=40):
    """Pasa una curva suave por los puntos."""
    from scipy.interpolate import CubicSpline
    q = np.array(ps, float)
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    return [tuple(v) for v in CubicSpline(t, q)(np.linspace(0, t[-1], n))]


def tela(fn, m, nu=40, nv=24, **k):
    return hoja_curva(fn, nu, nv, m, 0.012, **k)


def pompa(r, c):
    """Burbuja: casi invisible de frente y con color en la orilla."""
    m = mat('pompa', c, 0.05, capa=1, emi=c, fuerza=0.25)
    n, l = m.node_tree.nodes, m.node_tree.links
    p = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    w = n.new('ShaderNodeLayerWeight')
    w.inputs['Blend'].default_value = 0.35
    g = n.new('ShaderNodeMapRange')
    g.inputs['To Min'].default_value, g.inputs['To Max'].default_value = 0.16, 0.95
    l.new(w.outputs['Facing'], g.inputs['Value'])
    l.new(g.outputs[0], p.inputs['Alpha'])
    return esfera(r, m, 64)


# ── Clásico ─────────────────────────────────────────────────────────────
@obj()
def farolito():
    luz_ = mat('bulbo', '#ffb52e', 0.2, emi='#ff9d1e', fuerza=1.5, capa=0.6)
    torno(suave([(0.001, -0.95), (0.3, -0.86), (0.52, -0.5), (0.5, -0.1), (0.26, 0.28), (0.22, 0.42), (0.001, 0.42)]), luz_, 64)
    torno([(0.25, 0.28), (0.27, 0.3), (0.27, 0.72), (0.16, 0.8), (0.001, 0.8)], mat('casq', '#3a2c24', 0.35, metal=0.6), 48)
    tubo([(0.1 * math.sin(t), 0, 0.86 + 0.1 * math.cos(t)) for t in np.linspace(0, TAU, 20)], 0.025, mat('casq', '#3a2c24'), 8)


@obj()
def burbuja():
    pompa(0.8, '#ffb52e')
    esfera(0.2, mat('blanco', '#ffffff', 0.2, emi='#ffffff', fuerza=0.6), 24, pos=(-0.3, -0.6, 0.36))


def chapa_(c, a):
    m = mat('chapa', c, 0.26, metal=0.55, capa=0.6)
    torno(suave([(0.001, 0.16), (0.62, 0.15), (0.74, 0.08), (0.86, -0.16)], 24), m, 126, gajos=21, hondo=0.09, rot=(math.pi / 2, 0, 0))
    extruir([((0.52 if i % 2 == 0 else 0.22) * math.sin(i * TAU / 10), (0.52 if i % 2 == 0 else 0.22) * math.cos(i * TAU / 10)) for i in range(10)], 0.05, P('estr', a), 0.012, pos=(0, -0.16, 0))


@obj(12, 0.05)
def chapa():
    chapa_('#d2461c', '#ffe2a8')
    return giro((0.3, 0, 1))


@obj()
def botella():
    v = mat('vid', '#a4480e', 0.03, trans=1, ior=1.42)
    torno(suave([(0.001, -1), (0.36, -1), (0.4, -0.96), (0.4, 0.12), (0.34, 0.32), (0.15, 0.52), (0.13, 0.62), (0.13, 0.9), (0.001, 0.92)], 80), v, 80)
    torno([(0.41, -0.75), (0.41, -0.08)], P('et', '#fbeccb', 0.5), 64)
    torno([(0.413, -0.52), (0.413, -0.3)], P('fr', '#b8431a', 0.4), 64)
    torno([(0.17, 0.78), (0.17, 1.0), (0.001, 1.02)], P('tp', '#e0a32e', 0.3, metal=0.5), 48)


@obj(1, 0.0)
def limon():
    M.rodaja((0, 0, 0), 0.85, P('cas', '#5aa52a', 0.4), mat('pul', '#c4e24a', 0.2, capa=0.7, trans=0.3), P('bl', '#fbfde0', 0.6), rot=(1.35, 0.25, 0.2))


# ── Navidad ─────────────────────────────────────────────────────────────
@obj(4)
def bombillo():
    cs = ['#e8232c', '#ffb71e', '#1fa04c', '#2a7be0']
    m = mat('bom', cs[0], 0.12, emi=cs[0], fuerza=0.9, capa=0.8)
    p = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    torno(suave([(0.001, -1.0), (0.12, -0.8), (0.4, -0.35), (0.46, 0.0), (0.3, 0.3), (0.2, 0.4), (0.001, 0.4)]), m, 64)
    torno([(0.23, 0.3), (0.25, 0.32), (0.25, 0.75), (0.16, 0.8), (0.001, 0.8)], P('casq', '#1c5a38', 0.35), 48)
    tubo([(0.1 * math.sin(t), 0, 0.87 + 0.1 * math.cos(t)) for t in np.linspace(0, TAU, 20)], 0.025, mat('casq', '#1c5a38'), 8)

    def mover(f):
        c = color(cs[int(round(f * 4)) % 4])
        p.inputs['Base Color'].default_value = p.inputs['Emission Color'].default_value = c
    return mover


@obj(12, 0.05)
def copo():
    m = mat('hie', '#a8dcff', 0.12, trans=0.35, ior=1.3, capa=1, emi='#7cc4ff', fuerza=0.25)
    for i in range(6):
        a = i * TAU / 6
        d = np.array([math.sin(a), 0, math.cos(a)])
        tubo([d * 0.02, d * 0.95], 0.055, m, 10)
        for k, l in ((0.45, 0.24), (0.68, 0.3)):
            for s in (-1, 1):
                b = a + s * 0.95
                tubo([d * k, d * k + np.array([math.sin(b), 0, math.cos(b)]) * l], 0.045, m, 10)
        esfera(0.075, m, 16, pos=tuple(d * 0.95))
    esfera(0.15, m, 24)
    return giro((0, 0, 1), 0.5)


@obj(1, 0.2)
def regalo():
    M.regalo((0, 0, -0.95), (1.3, 1.3, 1.3), P('pap', '#c81e26', 0.35), P('cin', '#f3c04a', 0.25, metal=0.4), 0.4)


@obj(12, 0.05)
def estrella():
    m = mat('oro', '#ffc531', 0.22, metal=0.75, capa=0.5)
    v = [(0, -0.26, 0), (0, 0.26, 0)] + [((0.98 if i % 2 == 0 else 0.42) * math.sin(i * TAU / 10), 0, (0.98 if i % 2 == 0 else 0.42) * math.cos(i * TAU / 10)) for i in range(10)]
    o = malla(v, [(0, 2 + i, 2 + (i + 1) % 10) for i in range(10)] + [(1, 2 + (i + 1) % 10, 2 + i) for i in range(10)], m, suave=False)
    b = o.modifiers.new('b', 'BEVEL')
    b.width, b.segments = 0.035, 3
    return giro()


@obj()
def baston():
    pts = [(-0.28, 0, z) for z in np.linspace(-1, 0.35, 26)] + [(-0.28 + 0.34 - 0.34 * math.cos(t), 0, 0.35 + 0.42 * math.sin(t)) for t in np.linspace(0.12, math.pi * 1.05, 26)]
    r, b = P('roj', '#d8202a', 0.15), P('bla', '#fffaf2', 0.15)
    tubo(pts, 0.15, b, 24)
    n = len(pts)
    for i in range(1, n - 3, 6):
        # franja inclinada: anillos corridos
        q = [np.array(pts[min(n - 1, i + k)]) for k in range(4)]
        tubo(q, 0.158, r, 24)


# ── Año Nuevo ───────────────────────────────────────────────────────────
@obj()
def serpentina():
    for x, c, fa in ((-0.2, '#2f63e0', 0), (0.22, '#f0b429', 2.2)):
        m = P('ser' + c, c, 0.25, metal=0.3)
        tela(lambda u, w: (x + 0.26 * math.cos(u * 17 + fa), 0.26 * math.sin(u * 17 + fa), 0.95 - 1.9 * u + (w - 0.5) * 0.17), m, 140, 5)


def _papel(c1, c2):
    tela(lambda u, w: ((u - 0.5) * 1.5, -0.02 + 0.12 * math.sin(u * 4), (w - 0.5) * 0.95), P('pa', c1, 0.22, metal=0.45), 24, 10)
    tela(lambda u, w: ((u - 0.5) * 1.5, 0.02 + 0.12 * math.sin(u * 4), (w - 0.5) * 0.95), P('pb', c2, 0.22, metal=0.45), 24, 10)
    return giro((1, 0, 0.25))


@obj(12, 0.0)
def confeti():
    return _papel('#ffcf4a', '#3a6af0')


@obj(1, 0.08)
def copa():
    M.copa((0, 0, -1.0), mat('champ', '#f7c64a', 0.03, trans=0.85, ior=1.33, emi='#f0a820', fuerza=0.12), 1.72, nivel=0.8)
    g = random.Random(2)
    for _ in range(26):
        a, k = g.uniform(0, TAU), g.uniform(0, 0.11)
        esfera(0.016, mat('bb', '#fffbe6', 0.1, emi='#fff2c0', fuerza=0.7), 10, pos=(k * math.cos(a), -0.15, g.uniform(-0.05, 0.75)))


@obj()
def gota():
    pompa(0.8, '#ffd23a')
    esfera(0.16, mat('blanco', '#ffffff', 0.2, emi='#ffffff', fuerza=0.6), 24, pos=(-0.3, -0.62, 0.36))


def _digito(d):
    """Globo metálico con forma de número: un trazo gordo con las puntas redondas."""
    A = lambda cx, cz, rx, rz, a0, a1, n=30: [(cx + rx * math.cos(t), cz + rz * math.sin(t)) for t in np.linspace(math.radians(a0), math.radians(a1), n)]
    trazos = {
        '0': [A(0, 0, 0.42, 0.72, 90, 450, 60)],
        '1': [[(-0.3, 0.45), (0.05, 0.75)], [(0.05, 0.75), (0.05, -0.75)]],
        '2': [A(0, 0.35, 0.4, 0.4, 165, -25) + [(0.2, -0.05), (-0.4, -0.74)], [(-0.4, -0.75), (0.44, -0.75)]],
        '3': [A(-0.02, 0.38, 0.38, 0.36, 150, -80), A(-0.02, -0.35, 0.44, 0.4, 85, -150)],
        '4': [[(0.2, 0.75), (-0.44, -0.25)], [(-0.44, -0.27), (0.5, -0.27)], [(0.22, 0.75), (0.22, -0.75)]],
        '5': [[(0.4, 0.75), (-0.32, 0.75)], [(-0.32, 0.75), (-0.38, 0.1)], A(-0.02, -0.28, 0.44, 0.46, 140, -150)],
        '6': [[(0.25, 0.78), (-0.1, 0.45), (-0.36, 0.0)] + A(0, -0.32, 0.42, 0.42, 165, 520, 50)],
        '7': [[(-0.42, 0.75), (0.42, 0.75)], [(0.42, 0.75), (-0.08, -0.75)]],
        '8': [A(0, 0.39, 0.33, 0.35, 270, 630, 50), A(0, -0.36, 0.42, 0.4, 90, 450, 50)],
        '9': [[(-0.25, -0.78), (0.1, -0.45), (0.36, 0.0)] + A(0, 0.32, 0.42, 0.42, -15, 340, 50)],
    }[d]
    m = mat('foil', '#ffc83c', 0.2, metal=0.9, capa=1, relieve=0.05, escala=2, emi='#ff9d00', fuerza=0.1)
    for tr in trazos:
        cerrado = math.dist(tr[0], tr[-1]) < 0.01
        ps = [(x, 0, z) for x, z in tr]
        if len(ps) == 2:
            ps = [tuple(np.array(ps[0]) * (1 - q) + np.array(ps[1]) * q) for q in np.linspace(0, 1, 8)]
        elif not cerrado:
            ps = curva(ps, 70)
        tubo(ps, 0.205, m, 36)
        for q in ([] if cerrado else (ps[0], ps[-1])):
            esfera(0.205, m, 36, pos=q)


for _d in '0123456789':
    objetos[f'globo{_d}'] = (lambda d=_d: _digito(d), 1, 0.05, (0,))


# ── Amor ────────────────────────────────────────────────────────────────
@obj()
def corazon():
    corazon_(P('cor', '#e3194f', 0.14, capa=1), 0.92)
    tubo([(0.08 * math.sin(t), 0, 0.62 + 0.13 * math.cos(t)) for t in np.linspace(0, TAU, 20)], 0.028, mat('oro', '#f0c04a', 0.25, metal=1), 8)


@obj(12, 0.0)
def globo():
    m = P('glo', '#f2356b', 0.12, metal=0.35, capa=1)
    corazon_(m, 0.72, (0, 0, 0.32), 0.5)
    torno([(0.02, -0.34), (0.07, -0.42), (0.001, -0.42)], m, 20)
    tubo([(0.06 * math.sin(z * 9), 0, -0.4 - z) for z in np.linspace(0, 0.6, 20)], 0.012, P('hil', '#ffd9e4', 0.6), 6)
    return lambda f: girar(todos(), (0, 0, 0), (0, 0, 1), 0.6 * math.sin(f * TAU))


@obj(1, 0.1)
def carta():
    s = P('sob', '#fff1e8', 0.6, capa=0.1)
    caja((1.9, 0.12, 1.3), s, 0.03, pos=(0, 0, -0.65))
    extruir([(-0.95, 0.64), (0.95, 0.64), (0, -0.16)], 0.05, P('sol', '#ffdccf', 0.6, capa=0.1), 0.02, pos=(0, -0.085, 0))
    corazon_(P('sello', '#d8174a', 0.2, capa=1), 0.3, (0, -0.15, -0.08), 0.3)


def _petalo(c):
    M.petalo((0, 0, 0), 1.3, mat('pet', c, 0.45, sss=0.3, brillo_tela=0.4), (0.9, 0, 0))
    return giro((0.5, 0.2, 1))


@obj(12, 0.1)
def petaloRosa():
    return _petalo('#ff7f9f')


@obj(1, 0.42)
def rosa():
    M.rosa((0, 0, 0.1), 0.62, mat('ros', '#c8143e', 0.4, sss=0.12, brillo_tela=0.5), (0.35, 0, 0))
    v = mat('ver', '#2f7a3c', 0.45, sss=0.1)
    tubo([(0, 0.05, 0.1), (0.03, 0.1, -0.5), (0.0, 0.1, -1.1)], 0.05, v, 10)
    M.hoja((0.02, 0.05, -0.5), 0.55, v, (0, -0.5, -0.2), 0.5)
    M.hoja((0.0, 0.05, -0.65), 0.5, v, (0, -0.5, math.pi + 0.2), 0.5)


# ── Semana Santa ────────────────────────────────────────────────────────
@obj()
def palma():
    m = mat('palm', '#6f9a34', 0.42, base2='#a3bf55', grano=0.8, escala=6, sss=0.1, capa=0.2)
    eje = [(0.12 * math.sin(u * 3), 0, 1.0 - 2.0 * u) for u in np.linspace(0, 1, 24)]
    tubo(eje, [0.05 - 0.035 * i / 23 for i in range(24)], m, 8)
    for i in range(1, 22):
        u = i / 22
        x, _, z = eje[i]
        l = 0.85 * math.sin(math.pi * (0.12 + 0.8 * u)) ** 0.8
        for s in (-1, 1):
            hoja_curva(lambda a, w: (x + s * l * a * 0.86, -0.12 * math.sin(a * 2.5) + 0.02 * abs(w - 0.5), z - l * a * (0.35 + 0.45 * a) + (w - 0.5) * 0.085 * math.sin(math.pi * min(1, a * 0.95 + 0.05))), 14, 4, m, 0.008)


def _alas(m, contorno, y0=0.0, pivote=0.1, amp=0.95, base=0.25, extra=None):
    """Dos alas simétricas que suben y bajan alrededor del cuerpo."""
    alas = []
    for s in (-1, 1):
        o = contorno(s)
        alas += [(s, q) for q in (o if isinstance(o, list) else [o])]

    def mover(f):
        a = base + amp * math.sin(f * TAU)
        for s, o in alas:
            girar([o], (s * pivote, 0, 0), (0, 1, 0), -s * a)
    return mover


@obj(10, 0.1, (0, 0.25, 0.75))
def paloma():
    b = mat('plu', '#ffffff', 0.6, sss=0.2, brillo_tela=0.5)
    # Vuela hacia la derecha, vista de lado
    n = 40
    def cuerpo(u, w):
        t = u * math.pi
        r = 0.27 * math.sin(t) ** 0.75 * (1 + 0.25 * math.sin(t * 1.4))
        return (-0.75 + 1.35 * u, r * math.cos(w * TAU), 0.12 * math.sin(u * 2.6) + r * math.sin(w * TAU))
    hoja_curva(cuerpo, n, 28, b)
    esfera(0.18, b, 32, pos=(0.62, 0, 0.2))
    torno([(0.055, 0), (0.001, 0.17)], P('pic', '#f09a3c', 0.4), 16, pos=(0.77, 0, 0.18), rot=(0, 1.75, 0))
    esfera(0.026, P('ojo', '#20181c', 0.1), 12, pos=(0.68, -0.165, 0.24))
    for k in range(-2, 3):
        hoja_curva(lambda u, w: (-0.6 - 0.55 * u, (w - 0.5) * 0.17, 0.02 + k * 0.1 * u), 10, 5, b, 0.015)
    alas = []
    for s in (-1, 1):
        for i in range(8):
            q = i / 7
            alas.append((s, hoja_curva(lambda u, w: (0.22 - 0.62 * q * u - 0.1 + (w - 0.5) * 0.24 * math.sin(math.pi * min(1, u * 0.8 + 0.18)), s * (0.12 + (1.12 - 0.5 * q) * u), 0.16 + 0.05 * math.sin(u * 3) + i * 0.004), 14, 6, b, 0.014)))

    def mover(f):
        a = 0.45 + 0.75 * math.sin(f * TAU)
        for s, o in alas:
            girar([o], (0, s * 0.12, 0.14), (1, 0, 0), s * a)
    return mover


@obj(1, 0.35)
def empanada():
    m = mat('masa', '#e09a3c', 0.45, base2='#b0641c', grano=0.5, escala=2.4, sss=0.12, capa=0.2, relieve=0.1)

    def f(u, w):
        a = math.pi * u
        alto = 0.45 * (1 - w ** 3) * math.sin(a) ** 0.45
        onda = 0.045 * math.sin(a * 24) if w > 0.93 else 0
        return (-math.cos(a) * 1.0 * w, -(alto + 0.05), math.sin(a) * 0.86 * w + onda - 0.4)
    hoja_curva(f, 170, 32, m)
    for i in range(15):
        a = math.pi * (i + 0.5) / 15
        tubo([(-math.cos(a) * k, -0.13, math.sin(a) * 0.86 * k - 0.4) for k in (0.86, 0.93, 1.0)], 0.032, m, 8)
    az = mat('azu', '#fff8ea', 0.6)
    g = random.Random(1)
    for _ in range(70):
        u, w = g.uniform(0.12, 0.88), math.sqrt(g.random()) * 0.8
        x, y, z = f(u, w)
        esfera(0.014, az, 8, pos=(x, y - 0.01, z))


@obj()
def espiga():
    m = mat('trig', '#eeb93e', 0.4, base2='#cf8f1e', grano=0.4, escala=6, capa=0.3)
    tubo([(0, 0, -1), (0.02, 0, 0.2), (0, 0, 0.85)], 0.032, m, 8)
    for i in range(7):
        z = -0.15 + i * 0.15
        for s in (-1, 1):
            esfera(0.13, m, 20, 1.9, pos=(s * 0.14, -0.05, z), rot=(0, s * 0.5, 0))
            tubo([(s * 0.2, -0.05, z + 0.18), (s * 0.4, -0.06, z + 0.55)], 0.008, m, 5)
        esfera(0.12, m, 20, 1.9, pos=(0, -0.16, z + 0.07))
    esfera(0.12, m, 20, 2, pos=(0, 0, 0.92))


def _flor(n, largo, ancho, m, y=0.0, a0=0.0, copa=0.25, pos=(0, 0, 0)):
    for i in range(n):
        a = a0 + i * TAU / n

        def f(u, w):
            l = largo * u
            q = ancho * math.sin(math.pi * min(1, u * 0.86 + 0.08)) ** 0.8 * (w - 0.5)
            return (l * math.sin(a) + q * math.cos(a), y - copa * math.sin(u * 2.3) + 0.3 * q * q, l * math.cos(a) - q * math.sin(a))
        hoja_curva(f, 16, 9, m, 0.012, pos=pos)


@obj(1, 0.0)
def guaria():
    a = mat('gua', '#a24ac8', 0.42, sss=0.25, brillo_tela=0.4)
    b = mat('gub', '#c063d8', 0.42, sss=0.25, brillo_tela=0.4)
    _flor(3, 0.98, 0.4, a, 0.05)
    _flor(2, 0.92, 0.85, b, 0.0, math.pi / 2, 0.15)
    l = mat('lab', '#7a1fa0', 0.38, sss=0.2)
    hoja_curva(lambda u, w: ((w - 0.5) * (0.35 + 0.65 * u) * 1.1, -0.18 - 0.35 * math.sin(u * 2.2) * (1 - 1.6 * (w - 0.5) ** 2), 0.05 - 0.62 * u + 0.05 * math.sin(w * 20) * u), 18, 24, l, 0.014)
    esfera(0.13, P('cen', '#ffd84a', 0.4), 20, pos=(0, -0.36, -0.06))


# ── Verano ──────────────────────────────────────────────────────────────
@obj(3)
def banderin():
    cs = ['#ff6a4a', '#ffc12e', '#12b0c4']
    m = mat('ban', cs[0], 0.6, brillo_tela=0.5)
    p = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    hoja_curva(lambda u, w: ((w - 0.5) * 1.6 * (1 - u) + 0.0, 0.07 * math.sin(u * 5 + w * 3), 0.9 - 1.85 * u), 30, 24, m, 0.02)
    tubo([(-0.85, 0, 0.9), (0.85, 0, 0.9)], 0.045, P('rib', '#ffffff', 0.5), 10)

    def mover(f):
        p.inputs['Base Color'].default_value = color(cs[int(round(f * 3)) % 3])
    return mover


@obj(10, 0.1, (0, 0.25, 0.75))
def gaviota():
    b, g_ = mat('bla', '#ffffff', 0.6, sss=0.2), mat('gri', '#8fa3b4', 0.6)

    def cuerpo(u, w):
        r = 0.2 * math.sin(u * math.pi) ** 0.7
        return (-0.7 + 1.35 * u, r * math.cos(w * TAU), 0.05 * math.sin(u * 3) + r * math.sin(w * TAU))
    hoja_curva(cuerpo, 40, 26, b)
    esfera(0.14, b, 28, pos=(0.62, 0, 0.1))
    torno([(0.045, 0), (0.001, 0.2)], P('pic', '#ffb020', 0.3), 16, pos=(0.73, 0, 0.09), rot=(0, 1.7, 0))
    esfera(0.022, P('ojo', '#14161a', 0.1), 12, pos=(0.67, -0.13, 0.14))
    hoja_curva(lambda u, w: (-0.55 - 0.42 * u, (w - 0.5) * (0.2 + 0.3 * u), 0.02), 10, 8, b, 0.02)
    alas = []
    for s in (-1, 1):
        for m, a, z in ((g_, 0.0, 0.015), (b, 0.72, 0.0)):
            alas.append((s, hoja_curva(lambda u, w: ((lambda q: 0.18 - 0.35 * q ** 2 + (w - 0.5) * 0.4 * (1 - q) ** 0.45)(a + (1 - a) * u if a else u * 0.99), s * (0.08 + 1.3 * (a + (1 - a) * u if a else u * 0.99)), 0.1 + z + 0.16 * math.sin((a + (1 - a) * u if a else u) * 2.6)), 22, 7, m if not a else P('pta', '#22262c', 0.5), 0.02)))

    def mover(f):
        t = 0.15 + 0.6 * math.sin(f * TAU)
        for s, o in alas:
            girar([o], (0, s * 0.08, 0.08), (1, 0, 0), s * t)
    return mover


@obj(1, 0.0)
def sol():
    a = mat('sola', '#ffc21a', 0.3, emi='#ffae00', fuerza=0.22, capa=0.5)
    esfera(0.62, a, 64)
    r = mat('solr', '#ff9a1e', 0.35, emi='#ff8a00', fuerza=0.18, capa=0.4)
    for i in range(12):
        t = i * TAU / 12
        torno(suave([(0.12, 0), (0.1, 0.1), (0.001, 0.28 if i % 2 else 0.36)], 14), r, 20, pos=(0.68 * math.sin(t), 0, 0.68 * math.cos(t)), rot=(0, t, 0))
    n = P('len', '#17181c', 0.05, capa=1)
    for s in (-1, 1):
        extruir([(0.21 * math.copysign(abs(math.cos(t)) ** 0.7, math.cos(t)), 0.15 * math.copysign(abs(math.sin(t)) ** 0.7, math.sin(t))) for t in np.linspace(0, TAU, 40)[:-1]], 0.06, n, 0.02, pos=(s * 0.25, -0.62, 0.13), rot=(0, 0, s * 0.3))
    tubo([(-0.08, -0.66, 0.17), (0.08, -0.66, 0.17)], 0.025, n, 8)
    tubo([(0.26 * math.sin(t), -0.6 - 0.02 * math.cos(t), -0.1 - 0.18 * math.cos(t)) for t in np.linspace(-1.1, 1.1, 20)], 0.03, P('boc', '#a8500a', 0.4), 8)


@obj(1, 0.2)
def hielo():
    caja((1.25, 1.2, 1.2), mat('hiel', '#d4f0ff', 0.05, trans=0.92, ior=1.25, relieve=0.2, escala=2, capa=0.6), 0.16, pos=(0, 0, -0.6), rot=(0.25, 0.2, 0.5))


@obj(1, 0.35)
def coco():
    c = mat('cas', '#6a4224', 0.85, base2='#3f2412', grano=1, escala=12, relieve=0.8)
    torno(suave([(0.001, -0.8), (0.5, -0.66), (0.8, -0.2), (0.82, 0.1), (0.78, 0.12)], 40), c, 64)
    torno(suave([(0.78, 0.12), (0.7, 0.14), (0.66, 0.05), (0.001, 0.02)], 24), P('pulp', '#fffaf0', 0.4), 64)
    torno([(0.66, 0.06), (0.001, 0.06)], mat('beb', '#fff0c8', 0.1, capa=1), 48)
    tubo(curva([(0.15, 0.1, 0), (0.34, 0.15, 0.7), (0.62, 0.15, 0.95)]), 0.05, P('paj', '#ff5a5a', 0.3), 14)
    for x, y, r in ((-0.42, -0.15, 0.0), (-0.38, -0.2, 0)):
        pass
    _flor(5, 0.34, 0.26, mat('fl', '#ff7fa8', 0.45, sss=0.2), copa=0.1, pos=(-0.45, -0.45, 0.22))
    esfera(0.06, P('fc', '#ffd84a', 0.4), 14, pos=(-0.45, -0.52, 0.22))
    M.rodaja((0.62, -0.2, 0.2), 0.3, P('lc', '#ff9a1c', 0.4), mat('lp', '#ffb52e', 0.2, capa=0.6), P('lb', '#fff0c8', 0.6), rot=(1.4, 0, 0.3))


# ── Día del Padre ───────────────────────────────────────────────────────
@obj()
def chorizo():
    m = mat('cho', '#9c2f16', 0.24, base2='#5f1a0c', grano=0.7, escala=6, capa=0.7, sss=0.05)
    ps = [(0.24 * math.cos(t) - 0.12, 0, 0.72 * math.sin(t)) for t in np.linspace(-1.35, 1.35, 40)]
    tubo(ps, [0.03 + 0.24 * min(1, (math.sin(math.pi * i / 39)) ** 0.35) for i in range(40)], m, 28)
    n = P('parr', '#2a0d06', 0.5)
    for k in range(4):
        t = -0.75 + k * 0.5
        x, z = 0.24 * math.cos(t) - 0.12, 0.72 * math.sin(t)
        tubo([(x - 0.2 + 0.4 * q, -0.275 * math.cos((q - 0.5) * 2.2) - 0.0, z + 0.12 - 0.24 * q) for q in np.linspace(0, 1, 12)], 0.022, n, 6)
    c = P('cord', '#d9b68a', 0.8)
    tubo([(-0.07, 0, 0.7), (0, 0, 1.0)], 0.03, c, 8)


@obj(1, 0.15)
def jarra():
    v = mat('vj', '#e4eff6', 0.04, capa=1, alfa=0.8)
    torno(suave([(0.001, -0.95), (0.6, -0.95), (0.64, -0.9), (0.62, -0.78), (0.001, -0.78)], 30), v, 64)
    torno(suave([(0.001, -0.8), (0.6, -0.8), (0.62, -0.76), (0.59, 0.42), (0.001, 0.44)], 50), mat('birra', '#f7a11a', 0.06, emi='#e88400', fuerza=0.18, capa=1), 80, gajos=12, hondo=0.05)
    tubo(curva([(0.58, 0, 0.25), (0.86, 0, 0.2), (1.0, 0, -0.18), (0.86, 0, -0.56), (0.58, 0, -0.62)]), 0.085, v, 20)
    e = mat('esp', '#fffaf0', 0.7, sss=0.4)
    g = random.Random(3)
    for i in range(46):
        a, k = i * 2.4, 0.52 * math.sqrt(i / 46)
        esfera(g.uniform(0.13, 0.2), e, 18, pos=(k * math.cos(a), k * math.sin(a), 0.5 + g.uniform(-0.03, 0.12) + 0.14 * (1 - k)))
    esfera(0.12, e, 18, 1.5, pos=(-0.34, -0.5, 0.33))


@obj(10, 0.0)
def llama():
    capas_ = []
    for e, c, k, dy in ((1.0, '#ff4a0a', 1.6, 0.1), (0.7, '#ff9a12', 2.6, -0.12), (0.4, '#ffe27a', 4.0, -0.3)):
        m = mat('ll' + c, c, 0.5, emi=c, fuerza=k * 0.6)
        o = torno(suave([(0.001, -0.9), (0.42, -0.8), (0.62, -0.35), (0.42, 0.2), (0.14, 0.65), (0.001, 1.0)], 40), m, 40, gajos=5, hondo=0.12, pos=(0, dy, -0.9 + 0.9 * e), esc=e)
        o['z'] = [v.co.x for v in o.data.vertices]
        capas_.append((o, dy))

    def mover(f):
        for q, (o, dy) in enumerate(capas_):
            x0 = o['z']
            for i, v in enumerate(o.data.vertices):
                h = max(0, v.co.z + 0.7)
                v.co.x = x0[i] + 0.13 * h * math.sin(f * TAU - h * 2.4 + q)
            o.data.update()
    return mover


# ── Día de la Madre ─────────────────────────────────────────────────────
@obj(1, 0.0)
def margarita():
    b = mat('mar', '#ffffff', 0.5, sss=0.25)
    _flor(13, 0.95, 0.3, b, 0.04, 0, 0.12)
    _flor(13, 0.85, 0.28, b, -0.03, 0.24, 0.16)
    torno(suave([(0.001, 0.16), (0.2, 0.12), (0.28, 0), (0.001, -0.02)], 20), mat('cen', '#ffbe1e', 0.7, relieve=1.0, escala=26, base2='#e08a0c', grano=0.8), 40, rot=(math.pi / 2, 0, 0), pos=(0, -0.1, 0))


@obj(10, 0.3, (0, 0.5))
def mariposa():
    a, b = mat('ma', '#e8488c', 0.35, sss=0.2, capa=0.3), mat('mb', '#ff9cc4', 0.35, sss=0.2, capa=0.3)
    n = P('mn', '#4a1c38', 0.5)
    alas = []

    def ala(s, cx, cz, rx, rz, inc, m, y):
        pts = []
        for t in np.linspace(0, TAU, 41)[:-1]:
            x, z = rx * math.cos(t) * (1 + 0.14 * math.cos(2 * t - 0.6)), rz * math.sin(t)
            pts.append((s * (cx + x * math.cos(inc) - z * math.sin(inc)), cz + x * math.sin(inc) + z * math.cos(inc)))
        return extruir(pts, 0.03, m, 0, pos=(0, y, 0))
    for s in (-1, 1):
        alas += [(s, o) for o in (ala(s, 0.52, 0.4, 0.52, 0.4, 0.6, n, 0.0), ala(s, 0.51, 0.39, 0.45, 0.33, 0.6, a, -0.02), ala(s, 0.4, -0.38, 0.4, 0.32, -0.6, n, 0.01), ala(s, 0.39, -0.37, 0.34, 0.26, -0.6, b, -0.012))]
        for x, z, r in ((0.72, 0.55, 0.09), (0.45, -0.42, 0.08), (0.55, 0.32, 0.06)):
            alas.append((s, extruir([(s * (x + r * math.cos(t)), z + r * math.sin(t)) for t in np.linspace(0, TAU, 21)[:-1]], 0.02, P('mw', '#fff3d8', 0.4), 0, pos=(0, -0.035, 0))))
    tubo([(0, -0.03, z) for z in np.linspace(-0.55, 0.5, 20)], [0.02 + 0.06 * math.sin(math.pi * i / 19) ** 0.6 for i in range(20)], n, 12)
    esfera(0.09, n, 16, pos=(0, -0.03, 0.55))
    for s in (-1, 1):
        tubo([(0, -0.03, 0.6), (s * 0.12, -0.05, 0.82), (s * 0.26, -0.05, 0.95)], 0.014, n, 6)

    def mover(f):
        t = 0.65 - 0.65 * math.cos(f * TAU)
        for s, o in alas:
            girar([o], (0, 0, 0), (0, 0, 1), -s * t)
    return mover


@obj(1, 0.3)
def taza():
    M.taza((0, 0, -0.75), 0.72, P('por', '#f8a9c4', 0.14, capa=1), mat('cafe', '#4a2412', 0.1, capa=1), plato=True)
    corazon_(P('coz', '#e0245e', 0.2, capa=1), 0.3, (-0.05, -0.68, -0.28), 0.2)


@obj(12, 0.1)
def petalo():
    return _petalo('#ffd0e0')


@obj(1, 0.1)
def tulipan():
    v = mat('ver', '#3f8f48', 0.45, sss=0.1)
    M.tulipan((0, 0, -0.05), 0.62, mat('tul', '#f0408a', 0.4, sss=0.2, brillo_tela=0.3), v, (0, 0, -1.2))
    for s in (-1, 1):
        hoja_curva(lambda u, w: (s * (0.05 + 0.5 * u ** 1.4), -0.1 * math.sin(u * 3) + 0.1 * (w - 0.5) ** 2, -1.15 + 0.95 * u - 0.2 * u ** 3 + (w - 0.5) * 0.03), 4, 3, v, 0.01)
        M.hoja((s * 0.02, 0, -1.1), 1.0, v, (0, -1.05, 0 if s > 0 else math.pi), 0.24, 0.6)


# ── Patrias ─────────────────────────────────────────────────────────────
@obj(10, 0.0)
def bandera():
    fr = [('#0a2f8c', 0, 1 / 6), ('#ffffff', 1 / 6, 2 / 6), ('#d41424', 2 / 6, 4 / 6), ('#ffffff', 4 / 6, 5 / 6), ('#0a2f8c', 5 / 6, 1)]
    os_ = []
    for i, (c, a, b) in enumerate(fr):
        o = hoja_curva(lambda u, w: ((u - 0.5) * 1.9, 0, 0.6 - 1.2 * (a + (b - a) * w)), 40, 6, mat('fr' + c, c, 0.6, brillo_tela=0.4), 0.02)
        os_.append((o, [tuple(v.co) for v in o.data.vertices]))

    def mover(f):
        for o, b in os_:
            for v, (x, y, z) in zip(o.data.vertices, b):
                k = 1 - (z + 0.6) / 1.2  # colgada de arriba
                v.co = (x, 0.2 * k * math.sin(x * 4.2 - f * TAU), z + 0.05 * k * math.cos(x * 4.2 - f * TAU))
            o.data.update()
    return mover


@obj(1, 0.15)
def farol():
    p = lambda n, c, f=0.5: mat('fa' + n, c, 0.7, emi=c, fuerza=f)
    t = P('var', '#5a3415', 0.6)
    w, h = 0.95, 1.05
    caja((w, w, h), p('r', '#e01c2a', 0.25), 0.01, pos=(0, 0, -0.95), rot=(0, 0, 0.5))
    malla([(-w * 0.62, -w * 0.62, 0), (w * 0.62, -w * 0.62, 0), (w * 0.62, w * 0.62, 0), (-w * 0.62, w * 0.62, 0), (0, 0, 0.6)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)], p('a', '#1746b8', 0.35), suave=False, pos=(0, 0, 0.1), rot=(0, 0, 0.5))
    c, s = math.cos(0.5), math.sin(0.5)
    for (nx, ny) in ((s, -c), (-c, -s)):
        for dx in (-0.21, 0.21):
            for z in (-0.38, -0.78):
                tx, ty = -ny, nx
                caja((0.3, 0.02, 0.3), p('v', '#ffd873', 2.2), 0.004, pos=(nx * w * 0.505 + tx * dx, ny * w * 0.505 + ty * dx, z), rot=(0, 0, math.atan2(ty, tx)))
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * w / 2, sy * w / 2
            caja((0.07, 0.07, h + 0.02), P('bl', '#ffffff', 0.5), 0.01, pos=(x * c - y * s, x * s + y * c, -0.95), rot=(0, 0, 0.5))


@obj(1, 0.0)
def carreta():
    R = 0.98
    pint = {n: P('p' + n, c, 0.25, capa=0.8) for n, c in dict(nar='#e2551a', am='#ffc02a', az='#1450b8', rj='#d0141f', vd='#15854c', bl='#fff6e2').items()}
    Q = lambda r, a: (r * math.sin(a), r * math.cos(a))

    def capa_(pts, m, y):
        extruir(pts, 0.03, m, 0, pos=(0, y, 0))
    capa_([Q(R, TAU * i / 72) for i in range(72)], mat('hie', '#3a3d42', 0.35, metal=1), 0.06)
    capa_([Q(R * 0.955, TAU * i / 72) for i in range(72)], pint['nar'], 0.04)
    q = TAU / 16
    for i in range(16):
        a, par = i * q, i % 2 == 0
        capa_([(0, 0)] + [Q(R * 0.82, a + t * q / 2) for t in (-1, -0.5, 0, 0.5, 1)], pint['bl' if par else 'am'], 0.024)
        capa_([Q(R * 0.8, a), Q(R * 0.45, a + q * 0.42), Q(R * 0.3, a), Q(R * 0.45, a - q * 0.42)], pint['rj' if par else 'az'], 0.01)
        capa_([Q(R * 0.72, a), Q(R * 0.47, a + q * 0.2), Q(R * 0.38, a), Q(R * 0.47, a - q * 0.2)], pint['am' if par else 'bl'], -0.002)
        x, z = Q(R * 0.885, a + q / 2)
        capa_([(x + 0.035 * math.cos(t), z + 0.035 * math.sin(t)) for t in np.linspace(0, TAU, 13)[:-1]], pint['bl' if par else 'am'], 0.024)
    capa_([Q(R * 0.33, TAU * i / 40) for i in range(40)], pint['nar'], -0.01)
    for i in range(8):
        a = i * TAU / 8
        capa_([Q(R * 0.3, a), Q(R * 0.18, a + 0.3), Q(R * 0.08, a), Q(R * 0.18, a - 0.3)], pint['bl' if i % 2 else 'vd'], -0.022)
    torno([(0.13, 0), (0.12, 0.12), (0.001, 0.14)], P('eje', '#2a2320', 0.4), 24, rot=(math.pi / 2, 0, 0))


@obj(12, 0.0)
def tricolor():
    for c, a, b in (('#2a5ae8', 0.32, 0.95), ('#ffffff', -0.32, 0.32), ('#ff2a3a', -0.95, -0.32)):
        hoja_curva(lambda u, w: ((u - 0.5) * 1.6, 0.1 * math.sin(u * 4), (a + (b - a) * w) * 0.6), 20, 5, P('tr' + c, c, 0.25, metal=0.2), 0.02)
    return giro((1, 0, 0.25))


@obj(8, 0.2)
def trompo():
    pf = suave([(0.001, 0.62), (0.3, 0.62), (0.68, 0.5), (0.82, 0.25), (0.6, -0.25), (0.2, -0.72), (0.08, -0.82), (0.001, -0.84)], 60)
    cs = ['#d4141f', '#ffffff', '#1450b8', '#ffc02a']
    m = len(pf) - 1
    for k in range(6):
        i0, i1 = m * k // 6, m * (k + 1) // 6
        torno(pf[i0:i1 + 1], P('t' + cs[k % 4], cs[k % 4], 0.18, capa=1), 64)
    torno([(0.09, 0.6), (0.09, 0.92), (0.05, 0.97), (0.001, 0.97)], P('cab', '#8a5a2c', 0.5), 24)
    torno([(0.05, -0.8), (0.03, -0.98), (0.001, -1.0)], mat('pun', '#c8ccd2', 0.2, metal=1), 16)
    for i in range(4):
        a = i * TAU / 4
        esfera(0.07, P('pt', '#ffffff', 0.3), 16, 0.6, pos=(0.79 * math.cos(a), 0.79 * math.sin(a), 0.18), rot=(0, math.pi / 2, a))
    return giro((0, 0, 1), 0.25)


# ── Halloween ───────────────────────────────────────────────────────────
@obj(8, 0.15, (0, 0.5))
def arana():
    n = mat('ara', '#3a2358', 0.55, relieve=0.5, escala=24, brillo_tela=1, capa=0.2)
    esfera(0.5, n, 48, 0.92, pos=(0, 0.12, 0.12))
    esfera(0.34, n, 40, pos=(0, -0.25, -0.35))
    b, o_ = P('bla', '#ffffff', 0.1, capa=1), P('neg', '#140c1c', 0.05, capa=1)
    for s in (-1, 1):
        esfera(0.13, b, 24, pos=(s * 0.14, -0.53, -0.3))
        esfera(0.062, o_, 16, pos=(s * 0.13, -0.645, -0.31))
        torno([(0.035, 0), (0.001, -0.12)], b, 12, pos=(s * 0.07, -0.56, -0.5))
    tubo([(0.13 * math.sin(t), -0.58, -0.45 - 0.05 * math.cos(t)) for t in np.linspace(-1.2, 1.2, 12)], 0.012, o_, 6)
    M_ = P('fran', '#f08a24', 0.5)
    for k in (0.0, 0.22):
        torno([(0.505 * math.cos(k + 0.1), 0.505 * math.sin(k + 0.1) * 0.92), (0.51 * math.cos(k + 0.02), 0.51 * math.sin(k + 0.02) * 0.92)], M_, 48, pos=(0, 0.12, 0.12))
    patas = []
    for s in (-1, 1):
        for i in range(4):
            a = -0.75 + i * 0.5
            patas.append((s, i, tubo([(s * 0.3 * math.cos(a), 0.05 - 0.1 * i * 0.3, 0.02 + 0.2 * math.sin(a)), (s * 0.72, -0.05, 0.34 + 0.3 * math.sin(a)), (s * 0.98, -0.1, -0.1 + 0.42 * math.sin(a)), (s * 1.02, -0.12, -0.45 + 0.5 * math.sin(a))], [0.055, 0.05, 0.04, 0.02], n, 10)))

    def mover(f):
        for s, i, o in patas:
            girar([o], (s * 0.3, 0, 0), (0, 1, 0), s * 0.16 * math.sin(f * TAU + i * 1.6 + (0 if s > 0 else 2)))
    return mover


@obj(10, 0.1, (0, 0.25, 0.75))
def murcielago():
    c, a = mat('mur', '#34204f', 0.6, brillo_tela=0.8, relieve=0.3, escala=18), mat('ala', '#5a3688', 0.5, sss=0.2, brillo_tela=0.4)
    esfera(0.27, c, 36, 1.25)
    for s in (-1, 1):
        torno([(0.1, 0), (0.06, 0.16), (0.001, 0.28)], c, 16, pos=(s * 0.13, 0, 0.24), rot=(0, s * 0.25, 0))
        esfera(0.065, P('ojm', '#ffd23a', 0.1, emi='#ffb000', fuerza=0.8), 16, pos=(s * 0.1, -0.24, 0.08))
        esfera(0.028, P('pup', '#140a18', 0.1), 12, pos=(s * 0.095, -0.3, 0.075))
        torno([(0.02, 0), (0.001, -0.08)], P('dien', '#ffffff', 0.2), 10, pos=(s * 0.05, -0.27, -0.06))
    alas = []
    for s in (-1, 1):
        def ala(u, w, s=s):
            x = 0.15 + 0.92 * u
            arriba = 0.12 + 0.3 * math.sin(u * 2.7)
            abajo = -0.3 + 0.2 * u - 0.0 + 0.16 * abs(math.sin(u * math.pi * 3)) - 0.12
            return (s * x, 0.05 * math.sin(u * 9) * w, arriba + (abajo - arriba) * w * (1 - 0.75 * u ** 4))
        alas.append((s, hoja_curva(ala, 60, 12, a, 0.018)))
        for k in range(4):
            u = k / 3
            p0 = (s * 0.17, -0.01, 0.12)
            p1 = ala(u, 0.0 if k == 3 else 0.02)
            p2 = ala(min(1, (k + 0.02) / 3), 0.98 if k < 3 else 0.9)
            alas.append((s, tubo([p1, tuple((np.array(p1) + np.array(p2)) / 2 + np.array([0, -0.03, 0])), p2], [0.026, 0.02, 0.012], c, 8)))
        alas.append((s, tubo([ala(q, 0) for q in np.linspace(0, 1, 16)], [0.045 - 0.028 * i / 15 for i in range(16)], c, 8)))

    def mover(f):
        t = 0.12 + 0.62 * math.sin(f * TAU)
        for s, o in alas:
            girar([o], (s * 0.15, 0, 0.05), (0, 1, 0), -s * t)
    return mover


@obj(8, 0.05)
def fantasma():
    m = mat('fan', '#ffffff', 0.6, sss=0.35, emi='#cfc4ff', fuerza=0.12, brillo_tela=0.4)
    base = {}

    def forma(f):
        v = []
        N, K = 72, 36
        for j in range(K + 1):
            h = j / K
            z = 0.98 - 1.95 * h
            r = 0.62 * (math.sin(min(1, h * 2.4) * math.pi / 2) ** 0.62) * (1 + 0.12 * max(0, h - 0.4))
            for i in range(N):
                a = TAU * i / N
                p = max(0, h - 0.42) / 0.58
                rr = r * (1 + 0.13 * p * math.sin(a * 7 + f * TAU))
                zz = z + (0.09 * p ** 3 * math.sin(a * 7 + 1 + f * TAU))
                v.append((rr * math.cos(a) + 0.07 * p * math.sin(f * TAU), rr * math.sin(a), zz))
        return v, N, K
    v, N, K = forma(0)
    o = malla(v, [(j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i) for j in range(K) for i in range(N)], m)
    n = P('neg', '#241636', 0.08, capa=1)
    for s in (-1, 1):
        esfera(0.1, n, 24, 1.35, pos=(s * 0.2, -0.53, 0.38))
        esfera(0.03, P('br', '#ffffff', 0.1, emi='#ffffff', fuerza=1), 10, pos=(s * 0.2 + 0.03, -0.625, 0.44))
        esfera(0.08, mat('cach', '#ff9fc0', 0.7), 16, 0.6, pos=(s * 0.37, -0.45, 0.2))
        esfera(0.15, m, 24, pos=(s * 0.66, -0.22, 0.05))
    esfera(0.09, n, 24, 1.3, pos=(0, -0.6, 0.12))

    def mover(f):
        for q, c in zip(o.data.vertices, forma(f)[0]):
            q.co = c
        o.data.update()
    return mover


@obj(1, 0.1)
def calabaza():
    M.calabaza((0, 0, -0.75), 0.86, mat('cala', '#f27a12', 0.34, base2='#d95a08', grano=0.4, escala=2, capa=0.5, sss=0.08), mat('tal', '#4f7a2a', 0.6, relieve=0.4), fuerza=16)


@obj(12, 0.0)
def ojos():
    b = P('esc', '#fffaf2', 0.08, capa=1)
    esfera(0.85, b, 64)
    v = P('ven', '#e0303a', 0.4)
    g = random.Random(2)
    for i in range(9):
        a = i * TAU / 9
        ps = []
        for k in range(8):
            t = 1.25 - k * 0.07
            q = a + g.uniform(-0.08, 0.08)
            ps.append((0.853 * math.sin(t) * math.cos(q), -0.853 * math.cos(t), 0.853 * math.sin(t) * math.sin(q)))
        tubo(ps, [0.018 - 0.0018 * k for k in range(8)], v, 6)
    for r, y, m in ((0.4, 0.755, P('iri', '#f28a14', 0.1, emi='#f07000', fuerza=0.3)), (0.2, 0.832, P('pu', '#120a16', 0.03, capa=1))):
        torno(suave([(r, 0), (r * 0.7, r * 0.16), (0.001, r * 0.22)], 14), m, 48, pos=(0, -y, 0), rot=(math.pi / 2, 0, 0))
    esfera(0.07, P('lu', '#ffffff', 0.1, emi='#ffffff', fuerza=1.2), 14, pos=(-0.13, -0.88, 0.16))

    def mover(f):
        t = f * TAU
        girar(todos(), (0, 0, 0), (math.sin(t), 0, math.cos(t)), 0.5)
    return mover


# ── Fútbol ──────────────────────────────────────────────────────────────
@obj()
def bufanda():
    for i in range(8):
        c = '#138a3c' if i % 2 == 0 else '#ffffff'
        hoja_curva(lambda u, w: ((w - 0.5) * 0.85, 0.07 * math.sin(i + u + w * 4), 0.95 - (i + u) * 0.205), 8, 20, mat('la' + c, c, 0.95, relieve=0.8, escala=26, brillo_tela=1), 0.09)
    for k in range(9):
        tubo([((k / 8 - 0.5) * 0.78, 0, -0.68), ((k / 8 - 0.5) * 0.84, 0.02, -0.98)], 0.03, mat('la#138a3c', '#138a3c'), 8)


@obj(16, 0.0)
def balon():
    fi = (1 + 5 ** 0.5) / 2
    ico = np.array([(0, s, t * fi) for s in (-1, 1) for t in (-1, 1)] + [(s, t * fi, 0) for s in (-1, 1) for t in (-1, 1)] + [(t * fi, 0, s) for s in (-1, 1) for t in (-1, 1)], float)
    ico /= np.linalg.norm(ico, axis=1)[:, None]
    dod = [m / np.linalg.norm(m) for i in range(12) for j in range(i) for l in range(j) for m in [ico[i] + ico[j] + ico[l]] if min(np.dot(ico[i], ico[j]), np.dot(ico[i], ico[l]), np.dot(ico[j], ico[l])) > 0.4]
    cen = np.vstack([ico, dod])
    peso = np.array([0.0] * 12 + [0.055] * 20)
    U, V, vs, cs, tipo = 220, 110, [], [], []
    for i in range(V + 1):
        t = math.pi * i / V
        for j in range(U):
            d = np.array([math.sin(t) * math.cos(TAU * j / U), math.sin(t) * math.sin(TAU * j / U), math.cos(t)])
            e = np.arccos(np.clip(cen @ d, -1, 1)) - peso
            q = np.sort(e)
            vs.append(tuple(d * 0.9 * (0.972 + 0.028 * min(1, (q[1] - q[0]) / 0.045) ** 0.5)))
            if i < V:
                tipo.append(1 if int(np.argmin(e)) < 12 else 0)
    for i in range(V):
        cs += [(i * U + j, (i + 1) * U + j, (i + 1) * U + (j + 1) % U, i * U + (j + 1) % U) for j in range(U)]
    o = malla(vs, cs, P('cue', '#fbfaf6', 0.28))
    o.data.materials.append(P('cun', '#14181c', 0.28))
    o.data.polygons.foreach_set('material_index', tipo)
    return giro((0.25, 0, 1))


@obj(1, 0.1)
def trofeo():
    m = mat('oro', '#ffbf2a', 0.16, metal=1, capa=0.6)
    torno(suave([(0.001, 0.0), (0.09, -0.02), (0.1, -0.3), (0.2, -0.42), (0.34, -0.5), (0.34, -0.56), (0.001, -0.56)], 40), m, 64)
    torno(suave([(0.08, -0.02), (0.3, 0.1), (0.5, 0.42), (0.56, 0.9), (0.6, 0.94), (0.54, 0.95), (0.48, 0.45), (0.001, 0.12)], 60), m, 72)
    for s in (-1, 1):
        tubo(curva([(s * 0.52, 0, 0.76), (s * 0.78, 0, 0.82), (s * 0.94, 0, 0.6), (s * 0.8, 0, 0.32), (s * 0.44, 0, 0.18)]), 0.05, m, 14)
    caja((0.8, 0.8, 0.36), P('mar', '#1a1c20', 0.2), 0.04, pos=(0, 0, -0.95))
    caja((0.42, 0.02, 0.16), m, 0.005, pos=(0, -0.41, -0.86))
    extruir([((0.2 if i % 2 == 0 else 0.085) * math.sin(i * TAU / 10), (0.2 if i % 2 == 0 else 0.085) * math.cos(i * TAU / 10)) for i in range(10)], 0.08, m, 0.01, pos=(0, -0.56, 0.55), rot=(0.18, 0, 0))


@obj(12, 0.0)
def papelCancha():
    return _papel('#ffffff', '#ffd83a')


@obj(12, 0.05)
def tarjeta():
    for y, c in ((-0.022, '#ffcf12'), (0.022, '#e0182a')):
        caja((1.15, 0.04, 1.7), P('tj' + c, c, 0.3), 0.012, pos=(0, y, -0.85))
    return giro()


# ── Black Friday ────────────────────────────────────────────────────────
def porciento_(m, e=1.0, pos=(0, 0, 0)):
    for s in (-1, 1):
        tubo([(pos[0] + e * (s * -0.42 + 0.24 * math.cos(t)), pos[1], pos[2] + e * (s * 0.42 + 0.27 * math.sin(t))) for t in np.linspace(0, TAU, 40)], 0.105 * e, m, 16)
    tubo([(pos[0] - 0.5 * e, pos[1], pos[2] - 0.82 * e), (pos[0] + 0.5 * e, pos[1], pos[2] + 0.82 * e)], 0.11 * e, m, 18)
    for s in (-1, 1):
        esfera(0.11 * e, m, 18, pos=(pos[0] + s * 0.5 * e, pos[1], pos[2] + s * 0.82 * e))


ORO = dict(metal=1, capa=0.6)


@obj()
def etiqueta():
    n = P('neg', '#191512', 0.3)
    o = mat('oro', '#f2b93c', 0.2, **ORO)
    extruir([(-0.58, -0.98), (0.58, -0.98), (0.58, 0.36), (0.24, 0.78), (-0.24, 0.78), (-0.58, 0.36)], 0.1, n, 0.03)
    porciento_(o, 0.42, (0, -0.08, -0.3))
    tubo([(0.12 * math.cos(t), -0.06, 0.5 + 0.12 * math.sin(t)) for t in np.linspace(0, TAU, 24)], 0.03, o, 10)
    tubo([(0, -0.08, 0.62), (0.05, 0, 0.8), (0, 0.02, 1.0)], 0.022, o, 8)


@obj(1, 0.2)
def bolsa():
    n = P('neg', '#1c1814', 0.28)
    o = mat('oro', '#f2b93c', 0.2, **ORO)
    caja((1.3, 0.62, 1.35), n, 0.015, pos=(0, 0, -0.95), rot=(0, 0, 0.35))
    c, s = math.cos(0.35), math.sin(0.35)
    for y in (-0.2, 0.2):
        tubo([(x * c - y * s, x * s + y * c, 0.38 + 0.5 * math.sin(math.acos(x / 0.33)) if abs(x) < 0.33 else 0.38) for x in np.linspace(-0.33, 0.33, 24)], 0.035, o, 10)
    antes = set(todos())
    porciento_(o, 0.5, (0, 0, 0))
    for q in set(todos()) - antes:
        q.location = (s * 0.335 , -c * 0.335, -0.28)
        q.rotation_euler = (0, 0, 0.35)


@obj(12, 0.0)
def porciento():
    porciento_(mat('oro', '#f2b93c', 0.18, **ORO))
    return giro()


@obj(12, 0.0)
def rayo():
    extruir([(0.18, 1.0), (-0.5, -0.1), (-0.08, -0.1), (-0.2, -1.0), (0.52, 0.22), (0.1, 0.22), (0.42, 1.0)], 0.3, mat('ray', '#ffc21e', 0.2, metal=0.6, capa=0.7, emi='#ff9a00', fuerza=0.15), 0.05)
    return giro()


# ── Secciones ───────────────────────────────────────────────────────────
@obj(1, 0.0)
def uvas():
    m = mat('uv', '#6a1240', 0.18, capa=0.7, sss=0.25, base2='#8f1f5a', grano=0.3, escala=2)
    g = random.Random(3)
    for f_, n in enumerate((4, 5, 4, 3, 2, 1)):
        for i in range(n):
            for y in (0, 0.2):
                esfera(0.215, m, 28, pos=((i - (n - 1) / 2) * 0.38 + g.uniform(-0.03, 0.03), y - 0.1 + g.uniform(-0.06, 0.06), 0.42 - f_ * 0.27))
    v = mat('ver', '#4f8a34', 0.45, sss=0.1)
    tubo([(0, 0, 0.55), (0.04, 0, 0.8), (0.16, 0, 0.98)], 0.045, P('tal', '#6a4a2a', 0.7), 10)
    M.hoja((0.02, -0.1, 0.62), 0.75, v, (0, -0.35, -0.3), 0.8)
    M.hoja((0.0, -0.1, 0.62), 0.6, v, (0, -0.4, math.pi + 0.3), 0.8)


@obj(12, 0.2)
def papita():
    m = mat('pap', '#ffd873', 0.45, sss=0.15, grano=0.4, base2='#eeae3c', escala=3, capa=0.2)
    hoja_curva(lambda u, w: (0.95 * math.sqrt(u) * math.cos(w * TAU), 0.72 * math.sqrt(u) * math.sin(w * TAU), 0.32 * u * math.cos(2 * w * TAU)), 14, 60, m, 0.03, rot=(0.9, 0.3, 0.2))
    return giro((0.4, 0.2, 1))


@obj(1, 0.25)
def pan():
    M.pan((0, 0, -0.35), (1.9, 0.95, 0.85), mat('cos', '#d88a34', 0.45, base2='#a4561a', grano=0.5, escala=2.4, sss=0.1, capa=0.2), mat('har', '#fbe6b8', 0.8), 0.25, 3)


@obj(12, 0.1)
def cafe():
    m = mat('gra', '#4a2411', 0.28, base2='#6e3a1c', grano=0.4, escala=4, capa=0.6)
    o = esfera(0.7, m, 64, 1)
    o.scale = (1.3, 0.8, 1)
    tubo([(x, -0.565 * math.sqrt(max(0.02, 1 - (x / 0.93) ** 2)), 0.09 * math.sin(x * 3.4)) for x in np.linspace(-0.84, 0.84, 30)], [0.02] + [0.055] * 28 + [0.02], P('ran', '#1e0c05', 0.7), 8)
    o['x'] = 1
    return giro((0.2, 0, 1))


# ── Render ──────────────────────────────────────────────────────────────
def hacer(nombre, muestras):
    fn, n, inclina, ref = objetos[nombre]
    limpiar(5)
    mover = fn()
    vl = bpy.context.view_layer
    vl.update()
    radio, cen = 0, None
    pts = []
    for f in ref if mover and len(ref) > 1 else (0,):
        if mover:
            mover(f)
        vl.update()
        for o in todos():
            for c in o.bound_box:
                pts.append(o.matrix_world @ Vector(c))
    x0, x1, z0, z1 = min(p.x for p in pts), max(p.x for p in pts), min(p.z for p in pts), max(p.z for p in pts)
    yy = max(abs(p.y) for p in pts)
    medio = Vector(((x0 + x1) / 2, 0, (z0 + z1) / 2))
    ancho = max(x1 - x0, (z1 - z0) + yy * 2 * math.sin(inclina))
    if mover and nombre not in ('bombillo', 'banderin') and len(ref) == 1:
        ancho = max(ancho, 2 * max(math.hypot(p.x, p.y) for p in pts))
        medio.x = 0
    cam = bpy.data.cameras.new('c')
    cam.type, cam.ortho_scale = 'ORTHO', ancho * 1.06
    co = bpy.data.objects.new('c', cam)
    s = bpy.context.scene
    s.collection.objects.link(co)
    co.location = medio + Vector((0, -math.cos(inclina), math.sin(inclina))) * 8
    co.rotation_euler = (medio - co.location).to_track_quat('-Z', 'Y').to_euler()
    s.camera = co
    luz('AREA', (-3, -3.4, 4), 420, '#fff6ea', 2.4, mira=(0, 0, 0))
    luz('AREA', (3.6, -1.2, 1.6), 190, '#eaf1ff', 1.4, mira=(0, 0, 0))
    luz('AREA', (0.5, 3.4, 3), 240, '#ffffff', 1.8, mira=(0, 0, 0))
    mundo('#ffffff', '#cfc8c0', 0.6)
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = muestras
    s.cycles.use_adaptive_sampling = True
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 8
    s.cycles.caustics_refractive = s.cycles.caustics_reflective = False
    s.render.film_transparent = True
    s.render.use_persistent_data = True
    s.render.resolution_x = s.render.resolution_y = LADO
    s.view_settings.view_transform = 'Standard'
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    from PIL import Image
    tira = Image.new('RGBA', (LADO * n, LADO))
    for i in range(n):
        if mover:
            mover(i / n)
        s.render.filepath = f'/tmp/objetos/{nombre}-{i}.png'
        bpy.ops.render.render(write_still=True)
        tira.paste(Image.open(s.render.filepath), (i * LADO, 0))
    tira.save(f'public/objetos/{nombre}.webp', quality=86, method=6)


if __name__ == '__main__':
    args = sys.argv[1:]
    muestras = 28
    if '--muestras' in args:
        i = args.index('--muestras')
        muestras = int(args[i + 1])
        del args[i:i + 2]
    un = '--un-cuadro' in args
    args = [a for a in args if a != '--un-cuadro']
    if un:
        objetos = {k: (f, 1 if n < 20 else n, i, r) for k, (f, n, i, r) in objetos.items()}
    os.makedirs('/tmp/objetos', exist_ok=True)
    os.makedirs('public/objetos', exist_ok=True)
    for n in args or objetos:
        t = time.time()
        try:
            hacer(n, muestras)
            print('LISTO', n, round(time.time() - t, 1), flush=True)
        except Exception:
            import traceback
            traceback.print_exc()
            print('FALLO', n, flush=True)
