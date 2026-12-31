"""Costa Rica en relieve 3D para el banner del pie, con la moto que la recorre.

    python3 scripts/mapa/mapa.py [--ancho 1500] [--muestras 48] [dia] [noche] [moto] [sueltos] [rutas]

El contorno es el real (Natural Earth, dominio público). El relieve y los
caminos siguen los de verdad, pero exagerados y simplificados: es una
maqueta, no un mapa para orientarse.

Deja en public/mapa el país de día y de noche y la moto en 32 direcciones, y
en src/datos/mapa.json dónde quedó cada pueblo y cada camino en la imagen.
"""
import json, os, sys, time
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', 'videos'))
from taller import *
from mathutils import Vector
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from PIL import Image, ImageDraw
import lugares as L
from lugares import poner

ESC = 3.0
LON0, LAT0 = -84.25, 9.65
INCL = math.radians(50)  # cuánto se levanta la cámara sobre el horizonte
DIRECCIONES = 32


def xy(lat, lon):
    return ((lon - LON0) * math.cos(math.radians(10)) * ESC, (lat - LAT0) * ESC)


contornos = [[xy(la, lo) for lo, la in c][:-1] for c in json.load(open(f'{AQUI}/costa-rica.json'))['contornos'][:2]]  # sin la isla del Caño: a esta escala es un punto

PUEBLOS = {
    'san-jose': (9.93, -84.08), 'limon': (9.985, -83.07), 'fortuna': (10.44, -84.62), 'puntarenas': (9.985, -84.76),
    'liberia': (10.63, -85.44), 'tamarindo': (10.30, -85.78), 'perez-zeledon': (9.373, -83.703), 'golfito': (8.69, -83.13),
}
S = PUEBLOS
CAMINOS = {
    'limon': ['san-jose', (9.975, -83.93), (10.1, -83.87), (10.21, -83.74), (10.10, -83.5), (10.07, -83.28), 'limon'],
    'fortuna': ['san-jose', (9.985, -84.22), (10.11, -84.39), (10.31, -84.43), (10.42, -84.5), 'fortuna'],
    'puntarenas': ['san-jose', (9.95, -84.27), (9.89, -84.45), (9.91, -84.62), 'puntarenas'],
    'liberia': ['puntarenas', (10.08, -84.9), (10.24, -85.02), (10.43, -85.1), (10.52, -85.27), 'liberia'],
    'tamarindo': ['liberia', (10.54, -85.57), (10.40, -85.6), (10.28, -85.6), 'tamarindo'],
    'perez-zeledon': ['san-jose', (9.88, -83.93), (9.77, -83.85), (9.57, -83.76), 'perez-zeledon'],
    'golfito': ['perez-zeledon', (9.22, -83.55), (9.05, -83.38), (8.93, -83.42), (8.80, -83.27), 'golfito'],
}


def curva(pts, n=80):
    from scipy.interpolate import CubicSpline
    q = np.array([xy(*(S[p] if isinstance(p, str) else p)) for p in pts])
    t = np.r_[0, np.cumsum(np.sqrt(np.linalg.norm(np.diff(q, axis=0), axis=1)))]
    c = CubicSpline(t, q, bc_type='natural')(np.linspace(0, t[-1], 400))
    # pasos iguales, para que la velocidad sea pareja
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]
    k = np.linspace(0, s[-1], n)
    return np.c_[np.interp(k, s, c[:, 0]), np.interp(k, s, c[:, 1])]


rutas = {k: curva(v) for k, v in CAMINOS.items()}

# ── Relieve ─────────────────────────────────────────────────────────────
PASO = 0.011
X0, Y0, X1, Y1 = -5.4, -5.1, 5.4, 5.0
NX, NY = int((X1 - X0) / PASO), int((Y1 - Y0) / PASO)
mascara = Image.new('L', (NX * 2, NY * 2), 0)
for c in contornos:
    ImageDraw.Draw(mascara).polygon([((x - X0) / PASO * 2, (y - Y0) / PASO * 2) for x, y in c], fill=255)
tierra = np.asarray(mascara.resize((NX, NY), Image.BOX)).astype(float) / 255 > 0.5
D = gaussian_filter((distance_transform_edt(tierra) - distance_transform_edt(~tierra)) * PASO, 1.0)
gx, gy = np.meshgrid(X0 + (np.arange(NX) + 0.5) * PASO, Y0 + (np.arange(NY) + 0.5) * PASO)


def cordillera(pts, alto, ancho):
    """Montaña alrededor de una línea quebrada."""
    q = [xy(*p) for p in pts]
    d = np.full(gx.shape, 9.0)
    for (ax, ay), (bx, by) in zip(q, q[1:]):
        vx, vy = bx - ax, by - ay
        t = np.clip(((gx - ax) * vx + (gy - ay) * vy) / (vx * vx + vy * vy + 1e-9), 0, 1)
        d = np.minimum(d, np.hypot(gx - ax - t * vx, gy - ay - t * vy))
    return alto * np.exp(-(d / ancho) ** 2)


def ruido(semilla, sigma):
    r = np.random.RandomState(semilla).randn(*gx.shape)
    r = gaussian_filter(r, sigma)
    return r / r.std()


def volcan(lat, lon, alto, ancho, crater=0.0):
    x, y = xy(lat, lon)
    d = np.hypot(gx - x, gy - y) / ancho
    cono = alto * np.maximum(0, 1 - d) ** 1.35
    return np.minimum(cono, alto * (1 - crater)) - crater * alto * 0.8 * np.exp(-(d / (crater + 0.02)) ** 2) * (crater > 0)


H = np.maximum.reduce([
    cordillera([(10.98, -85.5), (10.75, -85.33), (10.62, -85.15), (10.47, -84.95), (10.3, -84.75)], 0.5, 0.27),
    cordillera([(10.2, -84.35), (10.14, -84.1), (10.02, -83.86), (10.0, -83.76)], 0.62, 0.23),
    cordillera([(9.72, -83.95), (9.56, -83.7), (9.42, -83.45), (9.2, -83.2), (9.08, -82.98), (9.02, -82.9)], 0.8, 0.4),
    cordillera([(9.72, -84.32), (9.6, -84.12), (9.5, -84.0)], 0.32, 0.18),
    cordillera([(9.15, -83.72), (9.05, -83.58)], 0.26, 0.12),
    cordillera([(10.1, -85.35), (9.98, -85.28)], 0.28, 0.2),
    cordillera([(8.55, -83.55), (8.5, -83.45)], 0.24, 0.17),
])
arista = 1 - np.abs(ruido(3, 17)) * 0.8
H = H * (0.74 + 0.36 * arista + 0.05 * ruido(5, 7)) + 0.028 * np.clip(ruido(8, 14) + 0.6, 0, 3)
VOLCANES = ((10.5, -84.83, 1.0, 0.44, 0.07), (10.24, -84.2, 0.75, 0.36, 0.22), (9.99, -83.72, 0.95, 0.4, 0.2), (10.84, -85.33, 0.85, 0.42, 0.12), (10.66, -85.0, 0.62, 0.34, 0.12))

# Los caminos aplanan el terreno: la moto no atraviesa cerros
im = Image.new('L', (NX, NY), 0)
for r in rutas.values():
    ImageDraw.Draw(im).line([((x - X0) / PASO, (y - Y0) / PASO) for x, y in r], fill=255, width=5)
DC = distance_transform_edt(np.asarray(im) == 0) * PASO
suave = gaussian_filter(H, 26) * 0.75
k = np.clip((DC - 0.07) / 0.24, 0, 1)
k = k * k * (3 - 2 * k)
H = suave * (1 - k) + H * k
for la, lo in S.values():
    x, y = xy(la, lo)
    d = np.hypot(gx - x, gy - y)
    i, j = int((y - Y0) / PASO), int((x - X0) / PASO)
    r0 = 0.92 if (la, lo) == S['san-jose'] else 0.42
    q = np.clip((d - r0) / 0.26, 0, 1)
    H = H[i, j] * (1 - q) + H * q
for v in VOLCANES:
    H = np.maximum(H, volcan(*v) * np.clip((DC - 0.05) / 0.12, 0, 1))
costa = np.clip(D / 0.2, 0, 1)
H = H * costa ** 1.2 + 0.055 * np.clip(D / 0.05, 0, 1) ** 0.6


def altura(x, y):
    return map_coordinates(H, [[(y - Y0) / PASO - 0.5], [(x - X0) / PASO - 0.5]], order=1, mode='nearest')[0]


def adentro(x, y):
    return map_coordinates(D, [[(y - Y0) / PASO - 0.5], [(x - X0) / PASO - 0.5]], order=1, mode='nearest')[0]


def cerca_camino(x, y):
    return map_coordinates(DC, [[(y - Y0) / PASO - 0.5], [(x - X0) / PASO - 0.5]], order=1, mode='nearest')[0]


# ── Cámara: proyección que comparten el render y la página ──────────────
PROP = 1.5  # ancho entre alto
ANCHO_M = 11.7
CEN = (0.02, 0.06)  # centro del cuadro, ya proyectado


def proyectar(x, y, z=0.0):
    """Mundo → 0..1 en la imagen (y hacia abajo)."""
    u = x
    v = y * math.sin(INCL) + z * math.cos(INCL)
    return ((u - CEN[0]) / ANCHO_M + 0.5, 0.5 - (v - CEN[1]) / (ANCHO_M / PROP))


def camara(ancho_m, prop, cx=0.0, cv=0.0):
    cam = bpy.data.cameras.new('c')
    cam.type, cam.ortho_scale, cam.clip_end = 'ORTHO', ancho_m * max(1, 1 / prop), 100
    co = bpy.data.objects.new('c', cam)
    s = bpy.context.scene
    s.collection.objects.link(co)
    arriba = Vector((0, math.sin(INCL), math.cos(INCL)))
    atras = Vector((0, -math.cos(INCL), math.sin(INCL)))
    co.location = Vector((cx, 0, 0)) + arriba * cv + atras * 30
    co.rotation_euler = (math.pi / 2 - INCL, 0, 0)
    s.camera = co


def render(ruta, ancho, prop, muestras):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = muestras
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.03
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 5
    s.render.film_transparent = True
    s.render.use_persistent_data = True
    s.render.resolution_x, s.render.resolution_y = ancho, round(ancho / prop)
    s.view_settings.view_transform = 'Standard'
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.render.filepath = ruta
    bpy.ops.render.render(write_still=True)


# ── El país ─────────────────────────────────────────────────────────────
def mezcla(d, a, b):
    q = np.clip((d - a) / (b - a), 0, 1)[..., None]
    return q * q * (3 - 2 * q)


def terreno(noche):
    rgb = lambda h: np.array(color(h)[:3])
    lisa = gaussian_filter(H, 3)
    n1, n2 = ruido(21, 5)[..., None], ruido(22, 22)[..., None]
    c = np.ones(gx.shape + (3,)) * rgb('#7cc04a')
    c = c * (1 - 0.6 * np.clip(n2 * 0.5 + 0.3, 0, 1)) + rgb('#a6cf58') * 0.6 * np.clip(n2 * 0.5 + 0.3, 0, 1)
    for a, b, h in ((0.12, 0.34, '#3f9a43'), (0.38, 0.66, '#2c7b47'), (0.72, 0.98, '#6f8a5c')):
        q = mezcla(lisa, a, b)
        c = c * (1 - q) + rgb(h) * q
    c *= 1 + 0.07 * n1
    arena = 1 - mezcla(D + 0.012 * n1[..., 0], 0.035, 0.085)
    c = c * (1 - arena) + rgb('#f6dfa4') * arena
    for la, lo, alto_, an, _ in VOLCANES:
        x, y = xy(la, lo)
        q = 1 - mezcla(np.hypot(gx - x, gy - y) + 0.01 * n1[..., 0], an * 0.2, an * 0.62)
        c = c * (1 - q) + rgb('#8a7364') * q
    borde = 1 - mezcla(DC, 0.036, 0.045)
    c = c * (1 - borde) + rgb('#4a4640') * borde
    # línea del centro, a trazos
    raya = np.zeros(gx.shape)
    for r in rutas.values():
        for i in range(0, len(r) - 1, 1):
            if i % 2 == 0:
                a, b = r[i], r[i] * 0.45 + r[i + 1] * 0.55
                t = np.linspace(0, 1, 8)
                jx = ((a[0] + (b[0] - a[0]) * t - X0) / PASO).astype(int)
                jy = ((a[1] + (b[1] - a[1]) * t - Y0) / PASO).astype(int)
                raya[jy, jx] = 1
    raya = np.clip(gaussian_filter(raya, 0.6) * 3, 0, 1)[..., None]
    c = c * (1 - raya) + rgb('#ffe9b0') * raya

    sel = D > -PASO * 1.6
    idx = np.full(gx.shape, -1)
    idx[sel] = np.arange(sel.sum())
    v = np.c_[gx[sel], gy[sel], H[sel]]
    a, b, d, e = idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]
    ok = (a >= 0) & (b >= 0) & (d >= 0) & (e >= 0)
    f = np.c_[a[ok], b[ok], d[ok], e[ok]]
    me = bpy.data.meshes.new('t')
    me.vertices.add(len(v))
    me.vertices.foreach_set('co', v.ravel())
    me.loops.add(f.size)
    me.loops.foreach_set('vertex_index', f.ravel())
    me.polygons.add(len(f))
    me.polygons.foreach_set('loop_start', np.arange(0, f.size, 4))
    me.polygons.foreach_set('loop_total', np.full(len(f), 4))
    me.update()
    me.validate()
    me.shade_smooth()
    at = me.attributes.new('tinte', 'FLOAT_COLOR', 'POINT')
    at.data.foreach_set('color', np.c_[np.clip(c[sel], 0, 1), np.ones(sel.sum())].ravel())
    dd = me.attributes.new('dentro', 'FLOAT', 'POINT')
    dd.data.foreach_set('value', D[sel])
    m = mat('suelo', '#ffffff', 0.85, relieve=0.25, escala=14)
    n, l = m.node_tree.nodes, m.node_tree.links
    p = next(q for q in n if q.type == 'BSDF_PRINCIPLED')
    t = n.new('ShaderNodeAttribute')
    t.attribute_name = 'tinte'
    l.new(t.outputs['Color'], p.inputs['Base Color'])
    # La orilla se recorta por distancia, así queda lisa y no en escalones
    q = n.new('ShaderNodeAttribute')
    q.attribute_name = 'dentro'
    g = n.new('ShaderNodeMath')
    g.operation = 'GREATER_THAN'
    g.inputs[1].default_value = 0
    l.new(q.outputs['Fac'], g.inputs[0])
    l.new(g.outputs[0], p.inputs['Alpha'])
    me.materials.append(m)
    o = bpy.data.objects.new('t', me)
    bpy.context.scene.collection.objects.link(o)

    # La base: el país es una pieza con canto, como de rompecabezas
    canto, abajo = mat('canto', '#d9a765', 0.8), mat('roca', '#8a5a38', 0.9)
    for c_ in contornos:
        k = len(c_)
        for z0, z1, ma in ((-0.13, 0.02, canto), (-0.42, -0.13, abajo)):
            malla([(x, y, z0) for x, y in c_] + [(x, y, z1) for x, y in c_], [(i, (i + 1) % k, (i + 1) % k + k, i + k) for i in range(k)] + [tuple(range(k, 2 * k))], ma, suave=False)


# Donde hay ciudad o un lugar no crecen árboles: (x, y, radio)
LIBRES = [(*xy(*q), 0.98 if k_ == 'san-jose' else 0.52) for k_, q in S.items()]
# Hitos fuera de los pueblos: (lugar, lat, lon, giro, escala, radio libre)
HITOS = [
    (L.basilica, 9.80, -83.79, 0.0, 1.15, 0.36),
    (L.volcan_cascada, 10.33, -84.66, 0.1, 1.35, 0.3),
    (L.esferas, 8.93, -83.56, 0.0, 1.25, 0.26),
    (L.puente, 10.27, -84.83, 0.15, 1.2, 0.34),
    (L.tortuga, 10.52, -83.56, 0.5, 1.7, 0.2),
    (L.guanacaste, 10.72, -85.6, 0.0, 1.25, 0.26),
    (L.guanacaste, 10.42, -85.35, 0.0, 1.0, 0.22),
]
LIBRES += [(*xy(la, lo), r) for _, la, lo, _, _, r in HITOS]


def arboles():
    g = random.Random(4)
    verdes = [mat('ar' + c, c, 0.8, sss=0.05) for c in ('#2f8a3e', '#3f9f45', '#5cb04a', '#237242')]
    bases = []
    for m in verdes:
        o = esfera(1, m, 9, 1.15)
        o.hide_render = True
        bases.append(o)
        o = torno([(0.8, -0.8), (0.5, 0.0), (0.62, 0.0), (0.001, 1.6)], m, 9)
        o.hide_render = True
        bases.append(o)
    puestos = 0
    while puestos < 2600:
        x, y = g.uniform(X0, X1), g.uniform(Y0, Y1)
        d = adentro(x, y)
        if d < 0.13 or cerca_camino(x, y) < 0.085 or any(math.hypot(x - a, y - b) < r for a, b, r in LIBRES):
            continue
        z = altura(x, y)
        if z > 0.6 or any(math.hypot(x - a, y - b) < an * 0.7 for a, b, an in ((*xy(v[0], v[1]), v[3]) for v in VOLCANES)) or g.random() > 0.32 + z * 1.3:
            continue
        t = g.uniform(0.032, 0.058)
        o = copia(bases[g.randrange(4) * 2 + (1 if z > 0.3 and g.random() < 0.7 else 0)], (x, y, z + t * 0.7), (0, 0, g.uniform(0, 6)), t)
        o.hide_render = False
        puestos += 1


def palmera(x, y, e=1.0, rot=0.0):
    tr, ho = mat('tronco', '#8a5f3a', 0.8), mat('palma', '#2f9a48', 0.6)
    z = altura(x, y)
    pts = [(x + 0.06 * e * q * q * math.cos(rot), y + 0.06 * e * q * q * math.sin(rot), z + 0.27 * e * q) for q in np.linspace(0, 1, 7)]
    tubo(pts, [0.017 * e - 0.006 * e * q for q in np.linspace(0, 1, 7)], tr, 7)
    px, py, pz = pts[-1]
    for i in range(8):
        a = rot + i * TAU / 8
        hoja_curva(lambda u, w: (px + e * (0.17 * u * math.cos(a) - (w - 0.5) * 0.055 * math.sin(math.pi * min(1, u * 0.9 + 0.1)) * math.sin(a)), py + e * (0.17 * u * math.sin(a) + (w - 0.5) * 0.055 * math.sin(math.pi * min(1, u * 0.9 + 0.1)) * math.cos(a)), pz + e * (0.05 * math.sin(u * 2.2) - 0.11 * u * u)), 8, 3, ho, 0.004)


def casita(x, y, rot, e, techo, noche, pared='#fff4de'):
    z = altura(x, y) - 0.01
    w, d, h, a = 0.17 * e, 0.13 * e, 0.12 * e, 0.065 * e
    caja((w, d, h), mat('pared' + pared, pared, 0.7), 0.004, pos=(x, y, z), rot=(0, 0, rot))
    m = mat('techo' + techo, techo, 0.55, capa=0.2)
    W, Q = w * 0.58, d * 0.58
    malla([(-W, -Q, 0), (W, -Q, 0), (W, Q, 0), (-W, Q, 0), (-W, 0, a), (W, 0, a)], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (3, 2, 1, 0)], m, suave=False, pos=(x, y, z + h * 0.97), rot=(0, 0, rot))
    v = mat('ventana', '#ffd46a', 0.3, emi='#ffb636', fuerza=9 if noche else 0.25)
    c, s = math.cos(rot), math.sin(rot)
    for q in (-0.27, 0.27):
        caja((0.036 * e, 0.006, 0.042 * e), v, 0.001, pos=(x + q * w * c + d * 0.5 * s, y + q * w * s - d * 0.5 * c, z + h * 0.35), rot=(0, 0, rot))


def pulperia(x, y, noche):
    z, e = altura(x, y) - 0.01, 1.35
    P = lambda dx, dy, dz: (x + dx * e, y + dy * e, z + dz * e)
    caja((0.56 * e, 0.36 * e, 0.32 * e), mat('pp', '#fff0d2', 0.6), 0.01, pos=P(0, 0, 0))
    caja((0.62 * e, 0.42 * e, 0.045 * e), mat('pt', '#c8431a', 0.45, capa=0.3), 0.012, pos=P(0, 0, 0.32))
    caja((0.36 * e, 0.035 * e, 0.12 * e), mat('rot', '#0f6b6e', 0.4, capa=0.4), 0.01, pos=P(0, -0.17, 0.365))
    luz_ = mat('vp', '#ffe08a', 0.3, emi='#ffc04a', fuerza=7 if noche else 0.35)
    for i in range(5):
        esfera(0.014 * e, luz_, 10, pos=P(-0.13 + i * 0.065, -0.193, 0.425))
    caja((0.23 * e, 0.012, 0.12 * e), luz_, 0.002, pos=P(-0.11, -0.181, 0.08))
    caja((0.11 * e, 0.012, 0.2 * e), mat('pu', '#0d4a4d', 0.4), 0.002, pos=P(0.15, -0.181, 0))
    for i in range(5):
        caja((0.022 * e, 0.008, 0.06 * e), mat('bt%d' % (i % 3), ['#2f8a3e', '#b8431a', '#7a4422'][i % 3], 0.3), 0.003, pos=P(-0.19 + i * 0.04, -0.189, 0.082))
    n = 8
    for i in range(n):
        a = -0.29 + i * 0.58 / n
        m = mat('tl%d' % (i % 2), '#e2521f' if i % 2 == 0 else '#fffaf0', 0.55)
        hoja_curva(lambda u, w: P(a + w * 0.58 / n, -0.18 - 0.13 * u, 0.29 - 0.085 * u - 0.045 * max(0, u - 0.82) / 0.18 * (1 if u > 0.82 else 0)), 12, 4, m, 0.006)


def ciudad(k_, x, y, g):
    """Un centro con edificios y casas alrededor, según el tamaño del pueblo."""
    colores = ['#fff3dc', '#cfe4ee', '#ffd9a8', '#f7bfa6', '#b9d8dc', '#ffffff', '#f3cf7a']
    puestos = []

    def cabe(px, py, r):
        if adentro(px, py) < r * 0.7 or cerca_camino(px, py) < 0.05 + r * 0.8:
            return False
        if any(math.hypot(px - a, py - b) < r + q for a, b, q in puestos):
            return False
        puestos.append((px, py, r))
        return True

    capital = k_ == 'san-jose'
    if capital:
        for a, b, q in ((0, 0.27, 0.44), (-0.4, -0.52, 0.56), (0.36, -0.56, 0.27)):
            puestos.append((x + a, y + b, q))
        pulperia(x, y + 0.27, NOCHE_[0])
        z = altura(x - 0.4, y - 0.52)
        poner(L.estadio, (x - 0.4, y - 0.52, z), 0.12, 1.12)
        poner(L.teatro, (x + 0.36, y - 0.56, altura(x + 0.36, y - 0.56)), 0.0, 1.05)
    elif k_ in ('liberia', 'perez-zeledon', 'golfito'):
        puestos.append((x + 0.0, y + 0.3, 0.2))
        poner(L.iglesia, (x, y + 0.28, altura(x, y + 0.28)), 0.0, 1.15, torre=0.34 if k_ == 'liberia' else 0.28, techo={'liberia': '#b8431a', 'golfito': '#2a7a8c'}.get(k_, '#6a7a86'))
    elif k_ == 'puntarenas':
        puestos.append((x - 0.2, y - 0.02, 0.14))
        poner(L.faro, (x - 0.18, y - 0.06, altura(x - 0.18, y - 0.06)), 0, 1.15)
    elif k_ == 'tamarindo':
        puestos.append((x - 0.1, y - 0.2, 0.22))
        poner(L.playa, (x - 0.05, y - 0.2, altura(x - 0.05, y - 0.2)), 0.0, 1.35)

    n, radio, alto = {'san-jose': (48, 0.95, 0.88), 'limon': (9, 0.4, 0.3), 'liberia': (8, 0.42, 0.24)}.get(k_, (6, 0.4, 0.18))
    ok = 0
    for _ in range(2500):
        if ok >= n:
            break
        a, d = g.uniform(0, TAU), radio * math.sqrt(g.random())
        px, py = x + d * math.cos(a), y + d * math.sin(a) * 0.92
        w = g.uniform(0.13, 0.18)
        if not cabe(px, py, w * 0.62):
            continue
        # Más alto atrás, para que nada tape a lo emblemático
        fondo = (py - y) / radio
        h = alto * (0.35 + 0.65 * max(0, fondo)) * g.uniform(0.7, 1.25) if capital else alto * g.uniform(0.6, 1.1)
        if fondo < -0.15 and capital:
            h = min(h, 0.16)
        poner(L.edificio, (px, py, altura(px, py) - 0.01), g.uniform(-0.12, 0.12), 1.0, w, w * g.uniform(0.8, 1), h, g.choice(colores), g.choice(['#ffce7a', '#ffe2a8', '#ffb95a']), g.choice([0, 0, 1, 1, 2, 3]) if h > 0.26 else 0)
        ok += 1
    for _ in range(1500):
        if ok >= n + (22 if capital else 8):
            break
        a, d = g.uniform(0, TAU), (radio * 1.1) * math.sqrt(g.random())
        px, py = x + d * math.cos(a), y + d * math.sin(a)
        if not cabe(px, py, 0.085):
            continue
        poner(L.casa, (px, py, altura(px, py) - 0.01), g.uniform(-0.4, 0.4), g.uniform(0.9, 1.15), 1.0, g.choice(['#d2502a', '#c8431a', '#b8381c', '#e0702c']), g.choice(['#fff4de', '#fde6c0', '#e6f2ee']))
        ok += 1


NOCHE_ = [False]


def pais(noche):
    limpiar(3)
    NOCHE_[0] = L.NOCHE['es'] = noche
    terreno(noche)
    arboles()
    g = random.Random(12)
    for k_, q in S.items():
        ciudad(k_, *xy(*q), g)
    for fn, la, lo, giro_, esc, _ in HITOS:
        x, y = xy(la, lo)
        poner(fn, (x, y, altura(x, y) - 0.005), giro_, esc)
    # Los barcos y las grúas van en la costa
    x, y = xy(10.03, -82.9)
    poner(L.puerto, (x, y, -0.24), -0.15, 1.1)
    x, y = xy(9.985, -83.045)
    for d in (-0.02, 0.13):
        poner(L.grua, (x - 0.02 + d * 0.8, y + 0.12 - d * 0.6, altura(x, y)), math.pi / 2 + 0.5, 0.75)
    x, y = xy(9.33, -84.72)
    poner(L.crucero, (x, y, -0.24), -0.5, 1.15)
    # Palmeras en la orilla
    n = 0
    for _ in range(9000):
        x, y = g.uniform(X0, X1), g.uniform(Y0, Y1)
        if 0.05 < adentro(x, y) < 0.09 and cerca_camino(x, y) > 0.12:
            palmera(x, y, g.uniform(0.8, 1.15), g.uniform(0, 6))
            n += 1
            if n >= 46:
                break
    if noche:
        luz('SUN', (-6, -4, 12), 0.75, '#8fb0ff', 0.12, mira=(0, 0, 0))
        mundo('#3a5a9a', '#1a2a4a', 0.55)
        for k_, q in S.items():
            x, y = xy(*q)
            if k_ == 'san-jose':
                luz('POINT', (x - 0.4, y - 0.52, altura(x - 0.4, y - 0.52) + 0.2), 6, '#eaf6ff', 0.1)
            luz('POINT', (x, y - 0.2, altura(x, y) + 0.5), 7 if k_ != 'san-jose' else 26, '#ffb45a', 0.2)
    else:
        luz('SUN', (-7, -5, 11), 3.3, '#fff0d6', 0.09, mira=(0, 0, 0))
        mundo('#cfe6ff', '#ffffff', 0.62)


# ── La moto ─────────────────────────────────────────────────────────────
def moto():
    """Mira hacia +x. Mide cerca de 2 de largo; el piso está en z = 0."""
    ne, ro = mat('ne', '#17181b', 0.5), mat('ro', '#d8361a', 0.22, capa=0.9)
    am, bl = mat('am', '#ffc02a', 0.3, capa=0.6), mat('bl', '#ffffff', 0.25, capa=0.8)
    gr, az, pi = mat('gr', '#c9ced4', 0.25, metal=0.9), mat('az', '#1f4f8f', 0.7), mat('pi', '#c98a5c', 0.5, sss=0.1)
    for x in (-0.62, 0.66):
        torno([(0.17, -0.07), (0.29, -0.08), (0.32, -0.04), (0.32, 0.04), (0.29, 0.08), (0.17, 0.07)], ne, 40, pos=(x, 0, 0.32), rot=(math.pi / 2, 0, 0))
        torno([(0.001, -0.06), (0.18, -0.05), (0.18, 0.05), (0.001, 0.06)], gr, 24, pos=(x, 0, 0.32), rot=(math.pi / 2, 0, 0))
    # Chasis tipo scooter
    hoja_curva(lambda u, w: (-0.95 + 0.95 * u, 0.2 * math.sin(math.pi * min(1, u * 0.85 + 0.15)) ** 0.5 * math.cos(w * TAU), 0.58 + (0.2 * math.sin(math.pi * min(1, u * 0.8 + 0.2)) ** 0.5) * math.sin(w * TAU)), 24, 28, ro)
    caja((0.6, 0.34, 0.08), ro, 0.03, pos=(0.2, 0, 0.34))
    caja((0.09, 0.46, 0.62), ro, 0.04, pos=(0.44, 0, 0.36), rot=(0, -0.28, 0))
    tubo([(0.66, 0, 0.32), (0.5, 0, 0.75), (0.42, 0, 1.08)], 0.045, gr, 12)
    torno([(0.33, -0.1), (0.37, -0.1), (0.37, 0.1), (0.33, 0.1)], ro, 40, pos=(0.66, 0, 0.36), rot=(math.pi / 2, 0, 0), esc=(1, 1, 1))
    tubo([(0.4, -0.34, 1.08), (0.42, 0, 1.1), (0.4, 0.34, 1.08)], 0.035, ne, 10)
    esfera(0.1, mat('faro', '#fff6d0', 0.1, emi='#fff0b0', fuerza=2.5), 20, pos=(0.56, 0, 0.93))
    caja((0.62, 0.34, 0.1), ne, 0.045, pos=(-0.35, 0, 0.76))
    # Quien reparte
    torno([(0.001, 0), (0.2, 0.02), (0.23, 0.3), (0.2, 0.52), (0.001, 0.6)], az, 28, pos=(-0.2, 0, 0.82), rot=(0, 0.16, 0))
    for s in (-1, 1):
        tubo([(-0.16, s * 0.12, 0.9), (0.16, s * 0.17, 0.88), (0.24, s * 0.16, 0.44)], [0.11, 0.1, 0.08], mat('pan', '#2a3340', 0.8), 14)
        caja((0.24, 0.12, 0.09), bl, 0.03, pos=(0.28, s * 0.16, 0.38))
        tubo([(-0.1, s * 0.22, 1.3), (0.14, s * 0.32, 1.12), (0.38, s * 0.28, 1.1)], [0.08, 0.07, 0.055], az, 12)
        esfera(0.065, pi, 14, pos=(0.4, s * 0.28, 1.1))
    esfera(0.19, pi, 24, pos=(-0.06, 0, 1.56))
    torno([(0.24, -0.06), (0.255, 0.02), (0.22, 0.17), (0.12, 0.26), (0.001, 0.28)], bl, 40, pos=(-0.08, 0, 1.6), rot=(0, 0.08, 0))
    torno([(0.258, 0.03), (0.25, 0.09)], ro, 40, pos=(-0.08, 0, 1.6), rot=(0, 0.08, 0))
    # La caja de reparto
    caja((0.62, 0.62, 0.58), am, 0.05, pos=(-0.78, 0, 0.86))
    caja((0.64, 0.64, 0.07), mat('tapa', '#e0701c', 0.3, capa=0.5), 0.03, pos=(-0.78, 0, 1.4))
    for y in (-0.316, 0.316):
        caja((0.3, 0.01, 0.07), ne, 0.002, pos=(-0.78, y, 1.1))
        caja((0.07, 0.01, 0.3), ne, 0.002, pos=(-0.78, y, 0.985))
    caja((0.01, 0.3, 0.07), ne, 0.002, pos=(-1.095, 0, 1.1))
    caja((0.01, 0.07, 0.3), ne, 0.002, pos=(-1.095, 0, 0.985))


def hacer_moto(muestras, lado=128):
    limpiar(3)
    moto()
    os_ = [o for o in bpy.data.objects if o.type == 'MESH']
    eje = bpy.data.objects.new('eje', None)
    bpy.context.scene.collection.objects.link(eje)
    for o in os_:
        o.parent = eje
    v = 0.85 * math.cos(INCL)
    camara(2.75, 1, 0, v)
    luz('SUN', (-7, -5, 11), 3.0, '#fff0d6', 0.09, mira=(0, 0, 0))
    mundo('#cfe6ff', '#ffffff', 0.8)
    tira = Image.new('RGBA', (lado * DIRECCIONES, lado))
    for i in range(DIRECCIONES):
        eje.rotation_euler = (0, 0, i * TAU / DIRECCIONES)
        render('/tmp/mapa/m.png', lado, 1, muestras)
        tira.paste(Image.open('/tmp/mapa/m.png'), (i * lado, 0))
    tira.save('public/mapa/moto.webp', quality=88, method=4)


def velero():
    ma, ve = mat('ma', '#b8431a', 0.35, capa=0.6), mat('ve', '#fffaf0', 0.6, sss=0.2)

    def casco(u, w):
        a = 0.34 * math.sin(math.pi * min(1, u * 0.86 + 0.14)) ** 0.7
        t = w * math.pi
        return (-1 + 2.1 * u, a * math.cos(t), 0.34 + 0.12 * (2 * u - 1) ** 2 - 0.36 * math.sin(t) * (1 - 0.5 * u ** 3))
    hoja_curva(casco, 40, 20, ma, 0.03)
    malla([(-1 + 2.1 * u, k * 0.32 * math.sin(math.pi * min(1, u * 0.86 + 0.14)) ** 0.7, 0.3 + 0.12 * (2 * u - 1) ** 2) for k in (-1, 1) for u in np.linspace(0, 1, 20)], [(i_, i_ + 1, i_ + 21, i_ + 20) for i_ in range(19)], mat('cub', '#e8c48a', 0.6))
    tubo([(0.05, 0, 0.3), (0.05, 0, 2.3)], 0.035, mat('mas', '#8a5f3a', 0.6), 10)
    hoja_curva(lambda u, w: (0.0 - 0.95 * w * (1 - u), -0.22 * math.sin(math.pi * w) * (1 - u), 0.55 + 1.7 * u), 24, 16, ve, 0.012)
    hoja_curva(lambda u, w: (0.1 + 0.85 * w * (1 - u), -0.2 * math.sin(math.pi * w) * (1 - u), 0.5 + 1.45 * u), 24, 16, mat('foq', '#f2a93b', 0.6, sss=0.2), 0.012)


def ballena():
    m = mat('bal', '#2f5f86', 0.25, capa=0.8, base2='#24496a', grano=0.3, escala=4)
    tubo([(0, 0.5, -1.1), (0, 0.25, -0.4), (0, 0.08, 0.25), (0, 0, 0.7), (0, -0.03, 0.95)], [0.62, 0.46, 0.29, 0.18, 0.14], m, 24)
    for s_ in (-1, 1):
        def aleta(u, w):
            cuerda = 0.5 * (1 - u) ** 0.6 + 0.02
            return (s_ * (0.02 + 1.05 * u), -0.03 - 0.12 * math.sin(u * 2.4), 0.98 + 0.42 * math.sin(u * 1.9) - 0.1 * u * u + (w - 0.5) * cuerda * (1 if u else 1))
        hoja_curva(aleta, 24, 8, m, 0.07)


def hacer_suelto(nombre, hacer, ancho_m, alto_v, muestras):
    limpiar(3)
    hacer()
    camara(ancho_m, 1, 0, alto_v)
    luz('SUN', (-7, -5, 11), 3.0, '#fff0d6', 0.09, mira=(0, 0, 0))
    mundo('#cfe6ff', '#ffffff', 0.8)
    render('/tmp/mapa/s.png', 200, 1, muestras)
    Image.open('/tmp/mapa/s.png').save(f'public/mapa/{nombre}.webp', quality=88, method=4)


def exportar():
    """Dónde quedó todo en la imagen, en milésimas del ancho y del alto."""
    R = lambda p: [round(p[0] * 1000, 1), round(p[1] * 1000, 1)]
    datos = {
        'proporcion': PROP,
        'direcciones': DIRECCIONES,
        'pueblos': {k: R(proyectar(*xy(*q), altura(*xy(*q)))) for k, q in S.items()},
        'volcan': R(proyectar(*xy(*VOLCANES[0][:2]), VOLCANES[0][2])),
        'caminos': {},
        'costa': [],
    }
    for k_, r in rutas.items():
        ps = []
        for i, (x, y) in enumerate(r):
            a, b = r[max(0, i - 1)], r[min(len(r) - 1, i + 1)]
            rumbo = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])) % 360
            ps.append(R(proyectar(x, y, altura(x, y))) + [round(rumbo)])
        datos['caminos'][k_] = {'desde': CAMINOS[k_][0], 'hasta': CAMINOS[k_][-1], 'puntos': ps}
    datos['costa'] = 'M' + 'L'.join('%g %g' % tuple(R(proyectar(x, y, -0.2))) for x, y in contornos[0][::3]) + 'Z'
    json.dump(datos, open('src/datos/mapa.json', 'w'), separators=(',', ':'))


if __name__ == '__main__':
    args = sys.argv[1:]

    def opcion(n, d):
        if n in args:
            i = args.index(n)
            v = int(args[i + 1])
            del args[i:i + 2]
            return v
        return d
    ancho, muestras = opcion('--ancho', 1500), opcion('--muestras', 48)
    que = args or ['rutas', 'moto', 'sueltos', 'dia', 'noche']
    os.makedirs('/tmp/mapa', exist_ok=True)
    os.makedirs('public/mapa', exist_ok=True)
    if 'rutas' in que:
        exportar()
    if 'moto' in que:
        hacer_moto(max(16, muestras // 2))
    if 'sueltos' in que:
        hacer_suelto('velero', velero, 2.7, 0.72, muestras)
        hacer_suelto('ballena', ballena, 2.6, 0.42, muestras)
    for q in ('dia', 'noche'):
        if q in que:
            t = time.time()
            pais(q == 'noche')
            camara(ANCHO_M, PROP, *CEN)
            render(f'/tmp/mapa/{q}.png', ancho, PROP, muestras)
            im = Image.open(f'/tmp/mapa/{q}.png')
            im.save(f'public/mapa/{q}.webp', quality=86, method=4)
            im.resize((760, round(760 / PROP)), Image.LANCZOS).save(f'public/mapa/{q}-mini.webp', quality=84, method=4)
            print('LISTO', q, round(time.time() - t), flush=True)
