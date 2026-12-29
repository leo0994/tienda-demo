"""Fotos de producto en 3D: envases, etiquetas, contenido y luz de estudio.

    python3 scripts/productos/envases.py [--muestras 64] [id…]

Lee /tmp/productos/lista.json (lo escribe etiquetas.mjs) y deja un PNG con
fondo transparente por producto. Todo se modela aquí: nada es de terceros.
Cada envase mide cerca de 1 de alto y mira hacia -Y.
"""
import json, os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'videos'))
from taller import *
import modelos as M
from mathutils import Vector

RAIZ = '/tmp/productos'
LADO = 600


# ── Materiales ──────────────────────────────────────────────────────────
def papel(id_, rug=0.42, metal=0.0, capa=0.25, relieve=0.0):
    """La etiqueta: la imagen con su transparencia."""
    m = mat('etiqueta', '#ffffff', rug, metal=metal, capa=capa)
    n, l = m.node_tree.nodes, m.node_tree.links
    p = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    t = n.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(f'{RAIZ}/etiquetas/{id_}.png')
    t.extension = 'EXTEND'
    l.new(t.outputs['Color'], p.inputs['Base Color'])
    l.new(t.outputs['Alpha'], p.inputs['Alpha'])
    if relieve:
        tc, r, b = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeTexNoise'), n.new('ShaderNodeBump')
        r.inputs['Scale'].default_value = 5
        r.inputs['Detail'].default_value = 3
        r.inputs['Distortion'].default_value = 1.2
        b.inputs['Strength'].default_value = relieve
        b.inputs['Distance'].default_value = 0.05
        l.new(tc.outputs['Object'], r.inputs['Vector'])
        l.new(r.outputs[0], b.inputs['Height'])
        l.new(b.outputs[0], p.inputs['Normal'])
    return m


def vidrio(hexa, opaco=False):
    if opaco:
        return mat('vidrio', hexa, 0.16, capa=0.7)
    return mat('vidrio', hexa, 0.02, trans=1, ior=1.42)


def metal_(hexa='#d9dde2', rug=0.24):
    return mat('m' + hexa, hexa, rug, metal=1)


def plastico(hexa, rug=0.35):
    return mat('p' + hexa, hexa, rug, capa=0.35)


# ── Formas con textura ──────────────────────────────────────────────────
def con_uv(o, uvs):
    capa = o.data.uv_layers.new(name='UV')
    for lazo in o.data.loops:
        capa.data[lazo.index].uv = uvs[lazo.vertex_index]
    return o


def rejilla(fn, nu, nv, m, uv=None, **k):
    """Superficie fn(u, v) → (x, y, z) con u, v de 0 a 1 y su textura."""
    v, uvs = [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            a, b = i / nu, j / nv
            v.append(fn(a, b))
            uvs.append(uv(a, b) if uv else (a, b))
    c = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
    return con_uv(malla(v, c, m, **k), uvs)


def suave(perfil, n=70):
    """Une los puntos del perfil sin quiebres (interpolación monótona)."""
    from scipy.interpolate import PchipInterpolator
    r, z = zip(*perfil)
    s = np.r_[0, np.cumsum(np.hypot(np.diff(r), np.diff(z)))]
    t = np.linspace(0, s[-1], n)
    return [(max(0.0005, float(a)), float(b)) for a, b in zip(PchipInterpolator(s, r)(t), PchipInterpolator(s, z)(t))]


def etiqueta(r, z0, z1, m, prop, sep=0.003):
    """Se pega al frente: el ancho sale de la proporción del dibujo. r puede ser función de z."""
    f = r if callable(r) else (lambda z: r)
    ang = min(TAU * 0.98, prop * (z1 - z0) / f((z0 + z1) / 2))
    rejilla(lambda u, w: (math.sin((u - 0.5) * ang) * (f(z0 + w * (z1 - z0)) + sep), -math.cos((u - 0.5) * ang) * (f(z0 + w * (z1 - z0)) + sep), z0 + w * (z1 - z0)), 48, 24, m)


def envuelta(perfil, m, veces=2):
    """Lata o botella impresa: el dibujo se repite para que siempre haya uno al frente."""
    zs = [z for _, z in perfil]
    a, b = min(zs), max(zs)
    n = len(perfil) - 1

    def f(u, w):
        i = min(n, int(round(w * n)))
        t = (u - 0.5) * TAU
        return (math.sin(t) * perfil[i][0], -math.cos(t) * perfil[i][0], perfil[i][1])
    o = rejilla(f, 96, n, m, uv=lambda u, w: (((u * veces) - (veces - 1) / 2 if veces % 2 else u * veces - 0.5), (perfil[min(n, int(round(w * n)))][1] - a) / (b - a)))
    m.node_tree.nodes[[x.name for x in m.node_tree.nodes if x.type == 'TEX_IMAGE'][0]].extension = 'REPEAT'
    return o


def tapa(r, z0, z1, m, estrias=0, **k):
    b = (z1 - z0) * 0.12
    torno([(0.001, z0), (r, z0), (r, z1 - b), (r - b, z1), (0.001, z1)], m, 96, gajos=estrias, hondo=0.05 if estrias else 0, **k)


def gotas_(r, z0, z1, n=90):
    """Condensación: gotitas al frente de lo que está bien frío."""
    m = mat('gota', '#ffffff', 0.0, trans=1, ior=1.33)
    base = esfera(1, m, 12, 0.55)
    base.hide_render = True
    for _ in range(n):
        a, z = random.uniform(-1.4, 1.4), random.uniform(z0, z1)
        t = random.choice([0.004, 0.005, 0.007, 0.0095])
        g = copia(base, (math.sin(a) * r, -math.cos(a) * r, z), (math.pi / 2, 0, a), t)
        g.scale = (t, t * 1.2, t)
        g.hide_render = False


# ── Botellas y latas ────────────────────────────────────────────────────
def botella(p, perfil, r_et, z0, z1, cuello, tapa_h=0.1, lacre=None, seg=96, estrias=0):
    v = vidrio(p['vidrio'], p.get('opaco'))
    torno(suave(perfil), v, seg)
    if p['conEtiqueta']:
        etiqueta(r_et, z0, z1, papel(p['id']), p['prop'])
    if lacre:
        torno(lacre, mat('lacre', p['tapa'], 0.3, metal=0.65, capa=0.3), 64)
    else:
        rc, zc = cuello
        tapa(rc * 1.22, zc - tapa_h * 0.72, zc + tapa_h * 0.28, mat('tapa', p['tapa'], 0.32, metal=0.3, capa=0.4), estrias)


def f_licor(p):
    botella(p, [(0.001, 0), (0.15, 0), (0.168, 0.012), (0.17, 0.05), (0.17, 0.55), (0.16, 0.63), (0.09, 0.72), (0.058, 0.78), (0.054, 0.95), (0.064, 0.955), (0.064, 0.975), (0.05, 0.98), (0.001, 0.98)], 0.17, 0.12, 0.5, (0.055, 0.96))


def f_pacha(p):
    botella(p, [(0.001, 0), (0.17, 0), (0.186, 0.012), (0.188, 0.04), (0.188, 0.46), (0.17, 0.54), (0.08, 0.6), (0.058, 0.64), (0.056, 0.75), (0.066, 0.755), (0.05, 0.775), (0.001, 0.775)], 0.188, 0.08, 0.44, (0.058, 0.76))


def f_alta(p):
    botella(p, [(0.001, 0), (0.12, 0), (0.138, 0.012), (0.14, 0.05), (0.14, 0.68), (0.13, 0.74), (0.066, 0.8), (0.052, 0.84), (0.05, 0.98), (0.06, 0.985), (0.05, 1.005), (0.001, 1.005)], 0.14, 0.16, 0.6, (0.052, 0.98), 0.13)


def f_redonda(p):
    botella(p, [(0.001, 0), (0.17, 0), (0.215, 0.03), (0.235, 0.14), (0.225, 0.3), (0.17, 0.42), (0.085, 0.5), (0.06, 0.55), (0.057, 0.68), (0.07, 0.685), (0.05, 0.71), (0.001, 0.71)], lambda z: float(np.interp(z, [0.03, 0.14, 0.3], [0.217, 0.236, 0.2265])), 0.08, 0.29, (0.06, 0.7), 0.13)


def f_cuadrada(p):
    v = vidrio(p['vidrio'])
    caja((0.34, 0.2, 0.56), v, 0.045)
    torno(suave([(0.001, 0.5), (0.1, 0.545), (0.085, 0.58), (0.056, 0.62), (0.053, 0.74), (0.064, 0.745), (0.05, 0.765), (0.001, 0.765)]), v, 64)
    a = 0.4
    w = a * p['prop']
    rejilla(lambda u, k: ((u - 0.5) * w, -0.1035, 0.07 + k * a), 2, 2, papel(p['id']))
    tapa(0.075, 0.68, 0.8, mat('tapa', p['tapa'], 0.35, metal=0.3, capa=0.4))
    girar_todo(-0.2)


def f_cerveza(p):
    v = vidrio(p['vidrio'])
    torno(suave([(0.001, 0), (0.11, 0), (0.128, 0.012), (0.13, 0.05), (0.13, 0.46), (0.12, 0.54), (0.07, 0.66), (0.048, 0.74), (0.043, 0.88), (0.05, 0.885), (0.05, 0.905), (0.04, 0.91), (0.001, 0.91)]), v, 96)
    etiqueta(0.13, 0.12, 0.44, papel(p['id']), p['prop'])
    m = mat('chapa', p['tapa'], 0.3, metal=0.75, capa=0.3)
    torno([(0.06, 0.885), (0.062, 0.89), (0.052, 0.925), (0.001, 0.932)], m, 84, gajos=21, hondo=0.07)
    gotas_(0.13, 0.015, 0.11, 34)
    gotas_(0.13, 0.45, 0.5, 12)


def f_vino(p):
    botella(p, [(0.001, 0), (0.115, 0), (0.138, 0.012), (0.14, 0.04), (0.14, 0.6), (0.128, 0.67), (0.066, 0.75), (0.05, 0.8), (0.048, 0.985), (0.056, 0.99), (0.05, 1.01), (0.001, 1.01)], 0.14, 0.14, 0.5, (0.05, 1), lacre=[(0.0535, 0.8), (0.0525, 0.985), (0.06, 0.99), (0.06, 1.005), (0.052, 1.017), (0.001, 1.018)])


def f_espumante(p):
    botella(p, [(0.001, 0), (0.13, 0), (0.158, 0.014), (0.16, 0.05), (0.16, 0.48), (0.148, 0.57), (0.082, 0.7), (0.056, 0.78), (0.05, 0.93), (0.058, 0.935), (0.058, 0.955), (0.001, 0.96)], 0.16, 0.12, 0.42, (0.05, 1),
            lacre=suave([(0.088, 0.695), (0.062, 0.78), (0.056, 0.9), (0.066, 0.93), (0.07, 0.975), (0.056, 1.005), (0.001, 1.012)], 40))


def f_jarra(p):
    botella(p, [(0.001, 0), (0.15, 0), (0.175, 0.012), (0.178, 0.05), (0.178, 0.5), (0.16, 0.6), (0.07, 0.72), (0.052, 0.77), (0.05, 0.92), (0.06, 0.925), (0.05, 0.945), (0.001, 0.945)], 0.178, 0.1, 0.46, (0.052, 0.93))


def _lata(p, r, h):
    m = papel(p['id'], 0.26, metal=0.45, capa=0.5)
    al = metal_()
    torno([(0.001, 0.012), (r * 0.66, 0.012), (r * 0.74, 0), (r * 0.82, 0.006), (r * 0.99, h * 0.06)], al, 96)
    envuelta(suave([(r * 0.985, h * 0.055), (r, h * 0.075), (r, h * 0.885), (r * 0.985, h * 0.9), (r * 0.86, h * 0.968)], 40), m)
    torno([(r * 0.86, h * 0.967), (r * 0.885, h * 0.972), (r * 0.885, h * 0.992), (r * 0.85, h), (r * 0.82, h * 0.99), (r * 0.8, h * 0.955), (0.001, h * 0.955)], al, 96)
    caja((r * 0.3, r * 0.62, 0.008), al, 0.003, pos=(0, -r * 0.16, h * 0.958))
    if p.get('gotas'):
        gotas_(r * 1.002, h * 0.09, h * 0.86, 110)


def f_lata(p):
    _lata(p, 0.19, 0.72)


def f_latafina(p):
    _lata(p, 0.15, 0.84)


def f_pet(p):
    r = 0.155
    liq = mat('liquido', p['liquido'], 0.03, trans=0.86, ior=1.36)
    cuerpo = [(0.001, 0.02), (0.06, 0.012), (0.1, 0), (0.135, 0.012), (r, 0.05), (r, 0.14), (r * 0.93, 0.17), (r * 0.93, 0.2), (r, 0.23), (r, 0.42)]
    torno(suave(cuerpo + [(r, 0.62), (r * 0.94, 0.7), (0.09, 0.81), (0.05, 0.86), (0.046, 0.89), (0.001, 0.89)], 110), liq, 100, gajos=0)
    ALTO_E = 0.27
    m = papel(p['id'], 0.3, capa=0.5)
    envuelta([(r * 1.012, 0.345 + ALTO_E * i / 8) for i in range(9)], m)
    tapa(0.062, 0.885, 0.96, plastico(p['tapa']), 28)
    torno([(0.06, 0.868), (0.066, 0.87), (0.066, 0.884), (0.05, 0.885)], plastico(p['tapa']), 64)


def f_petchico(p):
    r = 0.15
    torno(suave([(0.001, 0), (0.12, 0), (r, 0.02), (r, 0.5), (0.13, 0.6), (0.075, 0.68), (0.066, 0.72), (0.001, 0.72)], 90), plastico(p['liquido'], 0.2), 96)
    envuelta([(r * 1.01, 0.1 + 0.41 * i / 8) for i in range(9)], papel(p['id'], 0.3, capa=0.5))
    tapa(0.082, 0.7, 0.8, plastico(p['tapa']), 30)


def f_salsa(p):
    v = mat('liquido', p['liquido'], 0.05, trans=0.55, ior=1.4)
    torno(suave([(0.001, 0), (0.1, 0), (0.118, 0.012), (0.12, 0.05), (0.12, 0.5), (0.105, 0.58), (0.05, 0.7), (0.04, 0.76), (0.038, 0.85), (0.001, 0.85)]), v, 80)
    etiqueta(0.12, 0.09, 0.45, papel(p['id']), p['prop'])
    tapa(0.052, 0.8, 0.92, plastico(p['tapa']), 24)


def f_aceite(p):
    v = mat('liquido', p['liquido'], 0.03, trans=0.9, ior=1.38)
    torno(suave([(0.001, 0), (0.13, 0), (0.158, 0.02), (0.16, 0.06), (0.16, 0.5), (0.15, 0.58), (0.12, 0.66), (0.115, 0.7), (0.075, 0.8), (0.055, 0.84), (0.001, 0.86)], 90), v, 80)
    etiqueta(0.16, 0.1, 0.48, papel(p['id']), p['prop'])
    tapa(0.066, 0.83, 0.93, plastico(p['tapa']), 28)


def f_frasco(p):
    r = 0.2
    torno(suave([(0.001, 0), (0.17, 0), (r, 0.03), (r, 0.46), (0.17, 0.53), (0.165, 0.55), (0.001, 0.55)], 60), mat('vidrio', '#f2faf0', 0.0, trans=1, ior=1.2), 80)
    torno(suave([(0.001, 0.015), (0.17, 0.015), (r * 0.95, 0.04), (r * 0.95, 0.47), (0.001, 0.48)], 40), mat('caldo', '#f4e6a8', 0.1, trans=0.8, ior=1.33), 64)
    cs = ['#e8671c', '#d8241c', '#5f9e2c', '#f4f0dc', '#e8671c', '#f2c81c']
    for i in range(130):
        a, z = random.uniform(-2, 2), random.uniform(0.05, 0.45)
        q = r * 0.9
        caja((random.uniform(0.03, 0.06), 0.016, random.uniform(0.03, 0.06)), mat('verd' + cs[i % 6], cs[i % 6], 0.3, capa=0.5), 0.006, pos=(math.sin(a) * q, -math.cos(a) * q, z), rot=(random.uniform(-0.6, 0.6), random.random() * 3, a))
    etiqueta(r, 0.12, 0.36, papel(p['id']), p['prop'])
    tapa(0.19, 0.52, 0.62, mat('tapa', p['tapa'], 0.28, metal=0.5, capa=0.4))


def f_tarro(p):
    r = 0.27
    torno(suave([(0.001, 0), (r * 0.88, 0), (r * 0.94, 0.02), (r, 0.36), (0.001, 0.37)], 40), plastico('#f7fbf4'), 80)
    m = papel(p['id'], 0.35)
    envuelta([(r * (0.955 + 0.045 * i / 8) * 1.01, 0.04 + 0.3 * i / 8) for i in range(9)], m)
    tapa(r * 1.06, 0.35, 0.43, plastico(p['tapa']), 0)


def f_atun(p):
    al = metal_('#e2e5e8', 0.2)
    for i, (x, z) in enumerate([(0, 0), (0.05, 0.215)]):
        r = 0.3
        n = len(bpy.data.objects)
        torno([(0.001, 0), (r, 0), (r * 1.02, 0.008), (r, 0.018), (r, 0.192), (r * 1.02, 0.202), (r, 0.21), (r * 0.94, 0.2), (0.001, 0.198)], al, 96, pos=(x, 0, z))
        o = envuelta([(r * 1.004, 0.022 + 0.168 * k / 4) for k in range(5)], papel(p['id'], 0.25, metal=0.3, capa=0.5))
        o.location = (x, 0, z)
    bpy.data.objects[-1]


# ── Bolsas ──────────────────────────────────────────────────────────────
def f_bolsa(p, w=0.72, h=0.96, grueso=0.15, rug=0.24, metal=0.35):
    """Bolsa inflada: panza al centro, sellos arriba y abajo y arrugas que salen de ellos."""
    m = papel(p['id'], rug, metal=metal, capa=0.35, relieve=0.16)
    g = random.Random(p['id'])
    fases = [g.uniform(0, TAU) for _ in range(6)]

    def panza(a, b, lado):
        x, z = 2 * a - 1, 2 * b - 1
        s = 0.9  # donde empieza el sello
        zz = min(1, abs(z) / s)
        infla = (1 - abs(x) ** 3.2) ** 0.55 * (1 - zz ** 3.4) ** 0.6
        cerca = zz ** 5 * (1 - abs(x) ** 6)
        arruga = 0.016 * cerca * (math.sin(x * 17 + fases[0]) + 0.6 * math.sin(x * 31 + fases[1 if z > 0 else 2]))
        orilla = 0.012 * abs(x) ** 5 * math.sin(z * 15 + fases[3 if x > 0 else 4])
        ancho = w / 2 * (1 - 0.055 * (1 - zz ** 2) + 0.012 * math.sin(z * 9 + fases[5]) * abs(x))
        diente = 0.008 * (1 if int(a * 60) % 2 else -1) if abs(z) > 0.999 else 0
        return (x * ancho, lado * (grueso * infla + 0.004) + arruga + orilla, (b + diente) * h)
    rejilla(lambda a, b: panza(a, b, -1), 120, 140, m)
    rejilla(lambda a, b: panza(a, b, 1), 60, 70, m)


def f_saco(p, w=0.62, h=0.9, d=0.3):
    """Bolsa con fondo: de pie, con la boca doblada y sellada."""
    m = papel(p['id'], 0.36, metal=0.1, capa=0.3, relieve=0.2)
    g = random.Random(p['id'])
    f0, f1 = g.uniform(0, 6), g.uniform(0, 6)

    def f(a, b):
        t = (a - 0.5) * TAU
        c = 1 - max(0, (b - 0.55) / 0.45) ** 1.7
        n = 0.34 if b < 0.9 else 0.5
        sx, sy = math.sin(t), -math.cos(t)
        x = math.copysign(abs(sx) ** n, sx) * w / 2 * (1 + 0.035 * math.sin(math.pi * min(1, b * 1.3)))
        y = math.copysign(abs(sy) ** n, sy) * (d / 2 * c * (0.96 + 0.16 * math.sin(math.pi * min(1, b * 1.4))) + 0.006)
        y += 0.012 * math.sin(b * 23 + x * 9 + f0) * (1 - c * 0.75) + 0.006 * math.sin(x * 22 + b * 8 + f1)
        return (x, y, b * h)
    rejilla(f, 200, 110, m, uv=lambda a, b: (min(1, max(0, f(a, b)[0] / w + 0.5)), b))
    plano_ = [(-w / 2, 0.002), (w / 2, 0.002)]
    girar_todo(-0.12)


def f_doy(p):
    f_saco(p, 0.62, 0.82, 0.24)


def _suelto(tipo, x=0.0):
    """Lo que trae la bolsa, servido al frente."""
    g = random.Random(tipo)

    def monton(n, ancho, fondo, alto, hacer, y0=-0.27):
        for i in range(n):
            t = i / n
            q = (1 - t) ** 0.5
            hacer((g.uniform(-ancho, ancho) * q + x, y0 + g.uniform(-fondo, fondo) * q, alto * t + 0.012), i)

    if tipo in ('papa', 'platano'):
        oro = mat('papa', '#fbd873' if tipo == 'papa' else '#f3db7c', 0.5, sss=0.1, grano=0.3, base2='#eeb040' if tipo == 'papa' else '#c99a34', escala=16)

        def una(pos, i):
            r, a = g.uniform(0.075, 0.1), g.uniform(0, 6)
            e = 0.78 if tipo == 'papa' else 0.55
            hoja_curva(lambda u, w: (r * math.sqrt(u) * math.cos(w * TAU), e * r * math.sqrt(u) * math.sin(w * TAU), 0.3 * r * u * math.cos(2 * w * TAU + a) + 0.0015 * math.sin(w * TAU * 7)), 9, 40, oro, 0.006, pos=(pos[0], pos[1], pos[2] + 0.022), rot=(g.uniform(-0.45, 0.45), g.uniform(-0.45, 0.45), a))
        monton(17, 0.42, 0.1, 0.1, una)
    elif tipo == 'nacho':
        oro = mat('nacho', '#f0a028', 0.5, grano=0.8, base2='#d8661a', escala=30, relieve=0.3)

        def una(pos, i):
            r, a = g.uniform(0.085, 0.105), g.uniform(0, 6)
            v = [(r * math.cos(k * TAU / 3), r * math.sin(k * TAU / 3)) for k in range(3)]
            hoja_curva(lambda u, w: (v[0][0] * (1 - u) + u * (v[1][0] * (1 - w) + v[2][0] * w), v[0][1] * (1 - u) + u * (v[1][1] * (1 - w) + v[2][1] * w), 0.02 * math.sin(u * 3)), 10, 10, oro, 0.009, pos=(pos[0], pos[1], pos[2] + 0.02), rot=(g.uniform(-0.5, 0.5), g.uniform(-0.5, 0.5), a))
        monton(15, 0.42, 0.1, 0.1, una)
    elif tipo in ('mani', 'japones', 'mezcla'):
        ms = {'mani': [mat('mani', '#dca35c', 0.4, grano=0.4, base2='#b9762f', escala=20)], 'japones': [mat('japones', '#d08c48', 0.3, capa=0.5, grano=0.4, base2='#a35c22', escala=14)]}
        mm = ms.get(tipo) or [mat('mani', '#dca35c', 0.4), mat('soda', '#efc678', 0.5), mat('pretzel', '#8a4a1c', 0.25, capa=0.6)]

        def una(pos, i):
            q = mm[i % len(mm)]
            if tipo == 'mezcla' and i % 3 == 2:
                tubo([(0.045 * math.cos(t) * (1 + 0.3 * math.cos(t)), 0.045 * math.sin(t), 0) for t in np.linspace(0, TAU, 20)], 0.01, q, 8, pos=(pos[0], pos[1], pos[2] + 0.012), rot=(g.uniform(-0.5, 0.5), g.uniform(-0.5, 0.5), g.uniform(0, 6)))
            elif tipo == 'mezcla' and i % 3 == 1:
                caja((0.08, 0.08, 0.014), q, 0.006, pos=pos, rot=(g.uniform(-0.4, 0.4), g.uniform(-0.4, 0.4), g.uniform(0, 6)))
            else:
                esfera(0.033, q, 20, 0.72 if tipo != 'japones' else 0.95, pos=(pos[0], pos[1], pos[2] + 0.012), rot=(math.pi / 2, g.uniform(0, 3), g.uniform(0, 6)))
        monton(46 if tipo != 'mezcla' else 34, 0.4, 0.1, 0.08, una)
    elif tipo == 'chicharron':
        q = mat('chich', '#e8a85a', 0.45, grano=0.7, base2='#b9692a', escala=18, relieve=0.8)
        monton(15, 0.42, 0.09, 0.08, lambda pos, i: tubo([(0.06 * math.cos(t), 0.045 * math.sin(t), 0.02 * math.sin(3 * t)) for t in np.linspace(0, g.uniform(3.6, 5.2), 14)], [0.012] + [g.uniform(0.018, 0.028) for _ in range(12)] + [0.012], q, 10, pos=(pos[0], pos[1], pos[2] + 0.03), rot=(g.uniform(-0.5, 0.5), g.uniform(-0.5, 0.5), g.uniform(0, 6))))
    elif tipo == 'palomita':
        q = mat('palom', '#fff3cf', 0.6, sss=0.3, grano=0.5, base2='#f5d27a', escala=22)

        def una(pos, i):
            for _ in range(6):
                esfera(g.uniform(0.022, 0.032), q, 14, 0.9, pos=(pos[0] + g.uniform(-0.03, 0.03), pos[1] + g.uniform(-0.03, 0.03), pos[2] + g.uniform(0.012, 0.05)))
        monton(26, 0.44, 0.1, 0.08, una)
    elif tipo == 'gomita':
        cs = ['#e8203a', '#ff9a1c', '#ffe03a', '#3fb54a', '#8a3ac8']

        def una(pos, i):
            c = cs[i % 5]
            torno(suave([(0.001, 0), (0.034, 0), (0.038, 0.01), (0.026, 0.045), (0.001, 0.055)], 16), mat('gom' + c, c, 0.25, trans=0.55, ior=1.3, sss=0), 24, pos=pos, rot=(g.uniform(-0.9, 0.9), g.uniform(-0.9, 0.9), 0))
        monton(34, 0.42, 0.1, 0.07, una)
    elif tipo == 'hielo':
        monton(17, 0.44, 0.1, 0.13, lambda pos, i: M.hielo(pos, g.uniform(0.085, 0.11), (g.uniform(-0.3, 0.3), g.uniform(-0.3, 0.3), g.uniform(0, 3))))
    elif tipo == 'galleta':
        for px, py, rx in ((-0.33, -0.24, 0.0), (-0.2, -0.33, 0.0), (0.3, -0.26, 0.0)):
            galleta((px, py, 0.0), 0.12, '#d3924a', '#3a1c0e')
        galleta((-0.27, -0.27, 0.04), 0.12, '#d3924a', '#3a1c0e')
    elif tipo == 'soda':
        q = mat('soda', '#efc678', 0.55, grano=0.4, base2='#d79a44', escala=12)
        for k in range(5):
            caja((0.2, 0.2, 0.018), q, 0.008, pos=(-0.27 + k * 0.006, -0.3, k * 0.021), rot=(0, 0, 0.3 + g.uniform(-0.2, 0.2)))
        caja((0.2, 0.2, 0.018), q, 0.008, pos=(0.2, -0.32, 0), rot=(0, 0, -0.4))
    elif tipo == 'naranja':
        naranja((0.33, -0.12, 0), 0.13)
        M.rodaja((0.17, -0.27, 0.12), 0.12, mat('casc', '#f28a14', 0.4), mat('pulpa', '#ff9c1c', 0.2, capa=0.6), mat('blanco', '#fff0d0', 0.6), rot=(1.35, 0, 0.3))
    elif tipo == 'tomate':
        for px, py, r in ((-0.3, -0.2, 0.1), (0.31, -0.22, 0.115)):
            torno(suave([(0.001, 0.08 * r), (r * 0.6, 0), (r, r * 0.75), (r * 0.75, r * 1.5), (0.001, r * 1.4)], 40), mat('tomate', '#d8221a', 0.16, capa=0.7), 80, gajos=5, hondo=0.03, pos=(px, py, 0))
            for k in range(5):
                M.hoja((px, py, r * 1.44), r * 0.7, mat('verde', '#3c8a34', 0.5), rot=(0, 0.25, k * TAU / 5), ancho=0.28, doble=0.1)
    elif tipo in ('arroz', 'azucar', 'frijol', 'grano', 'carbon'):
        col, tam, n = {'arroz': ('#fbf6e6', 0.011, 420), 'azucar': ('#ffffff', 0.009, 520), 'frijol': ('#1e1418', 0.022, 150), 'grano': ('#4a2614', 0.025, 120), 'carbon': ('#1c1a1a', 0.06, 26)}[tipo]
        q = mat('suelto', col, 0.35, capa=0.3) if tipo != 'carbon' else mat('suelto', col, 0.85, relieve=1.0, escala=20)
        base = esfera(1, q, 14, 0.62) if tipo != 'carbon' else caja((1.5, 1.2, 1.1), q, 0.3)
        base.hide_render = True
        if tipo != 'carbon':
            torno(suave([(0.001, 0.088), (0.08, 0.07), (0.2, 0.012), (0.23, 0)], 20), q, 48, pos=(-0.17, -0.29, 0)).scale = (1, 0.56, 1)
        for i in range(n):
            a, k = g.uniform(0, TAU), g.random() ** 0.6
            alto = (1 - k) * (0.1 if tipo != 'carbon' else 0.12)
            o = copia(base, (-0.17 + k * 0.23 * math.cos(a), -0.29 + k * 0.13 * math.sin(a), alto + tam * 0.4), (g.uniform(-0.4, 0.4), g.uniform(-0.4, 0.4), g.uniform(0, 6)), tam)
            o.scale = (tam * (1.9 if tipo == 'arroz' else 1.35 if tipo in ('frijol', 'grano') else 1), tam * 0.9, tam)
            o.hide_render = False


def naranja(pos, r):
    esfera(r, mat('naranja', '#f58a16', 0.38, relieve=0.35, escala=60, capa=0.3), 60, 0.96, pos=(pos[0], pos[1], pos[2] + r * 0.96))
    M.hoja((pos[0], pos[1], pos[2] + r * 1.86), r * 0.9, mat('verde', '#3c8a34', 0.45), rot=(0, -0.3, 0.5))


def galleta(pos, r, masa, chispa):
    g = random.Random(str(pos))
    torno(suave([(0.001, 0), (r * 0.9, 0), (r, r * 0.12), (r * 0.8, r * 0.28), (0.001, r * 0.34)], 24), mat('masa' + masa, masa, 0.7, grano=0.6, base2='#a8662a', escala=18, relieve=0.5), 60, gajos=7, hondo=0.03, pos=pos)
    for _ in range(13):
        a, k = g.uniform(0, TAU), math.sqrt(g.random()) * 0.8
        esfera(r * 0.1, mat('ch' + chispa, chispa, 0.35), 12, 0.7, pos=(pos[0] + math.cos(a) * r * k, pos[1] + math.sin(a) * r * k, pos[2] + r * (0.34 - 0.12 * k * k)))


# ── Cajas ───────────────────────────────────────────────────────────────
def girar_todo(ang):
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o.parent is None:
            c, s = math.cos(ang), math.sin(ang)
            x, y, z = o.location
            o.location = (x * c - y * s, x * s + y * c, z)
            o.rotation_mode = 'XYZ'
            m = o.rotation_euler.to_matrix()
            from mathutils import Matrix
            o.rotation_euler = (Matrix.Rotation(ang, 3, 'Z') @ m).to_euler()


def f_caja(p, giro=-0.36):
    x, y, z = p['dim']
    caja((x, y, z), mat('carton', p['fondo'], 0.4, capa=0.25), 0.006)
    rejilla(lambda u, w: ((u - 0.5) * x * 0.985, -y / 2 - 0.0015, 0.008 + w * z * 0.984), 2, 2, papel(p['id'], 0.38))
    girar_todo(giro)


def f_carton(p):
    x, y, z = 0.36, 0.3, 0.7
    blanco = mat('carton', p['fondo'], 0.4, capa=0.3)
    caja((x, y, z), blanco, 0.008)
    m = papel(p['id'], 0.36)
    rejilla(lambda u, w: ((u - 0.5) * x * 0.975, -y / 2 - 0.0015, 0.006 + w * (z - 0.01)), 2, 2, m)
    a = 0.13
    malla([(-x / 2, -y / 2, z), (x / 2, -y / 2, z), (x / 2, y / 2, z), (-x / 2, y / 2, z), (-x / 2, 0, z + a), (x / 2, 0, z + a)], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], blanco, suave=False)
    caja((x, 0.012, 0.075), blanco, 0.003, pos=(0, 0, z + a - 0.01))
    tapa(0.055, 0, 0.05, plastico(p['acento']), 24, pos=(0, -y * 0.27, z + a * 0.5), rot=(math.atan2(a, y / 2), 0, 0))
    girar_todo(-0.4)


def f_barra(p):
    w, h, d = 0.46, 0.92, 0.05
    ch = mat('choco', p['choco'], 0.3, capa=0.45)
    # La tableta asoma del empaque
    for i in range(3):
        for j in range(2):
            caja((w / 3 * 0.96, d, 0.105), ch, 0.014, pos=((i - 1) * w / 3 * 0.96, 0, h * 0.8 + j * 0.108))
    al = metal_('#e6c98a', 0.3)
    g = random.Random(3)
    rejilla(lambda u, k: ((u - 0.5) * (w + 0.03), -d / 2 - 0.012 - 0.03 * k + 0.008 * math.sin(u * 40), h * 0.79 + k * 0.045 + 0.02 * math.sin(u * 23) * k), 60, 6, al)
    rejilla(lambda u, k: ((u - 0.5) * (w + 0.02), -d / 2 - 0.006, k * h * 0.82), 2, 2, papel(p['id'], 0.34, capa=0.4))
    caja((w + 0.015, d + 0.006, h * 0.81), mat('envoltura', p['fondo'], 0.35, capa=0.3), 0.012)
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        pass
    girar_todo(-0.22)
    for k in range(3):
        caja((0.13, 0.1, 0.05), ch, 0.014, pos=(0.27 + k * 0.045, -0.2 - k * 0.09, 0.0), rot=(0, 0, 0.5 + k))


# ── Panadería ───────────────────────────────────────────────────────────
MASA = dict(rug=0.5, sss=0.12, capa=0.12)


def masa(nombre='masa', a='#dc9340', b='#a4561c', esc=5):
    return mat(nombre, a, grano=0.5, base2=b, escala=esc, relieve=0.15, **MASA)


def f_molde(p):
    L, W, H = 0.98, 0.36, 0.42
    corteza = mat('corteza', p['masa'], 0.6, grano=0.4, base2='#8f4e1c', escala=6)
    miga = mat('miga', '#f8e6bd' if 'cuadrado' in p['id'] else '#c99858', 0.85, grano=0.5, base2='#ecd29c' if 'cuadrado' in p['id'] else '#9a6a34', escala=40, relieve=0.4)

    def rebanada(x, ancho, m):
        pts = [(math.copysign(abs(math.cos(t)) ** 0.5, math.cos(t)) * W / 2 * (1.06 if math.sin(t) > 0.35 else 1), H / 2 + math.copysign(abs(math.sin(t)) ** 0.62, math.sin(t)) * H / 2) for t in np.linspace(0, TAU, 49)[:-1]]
        n = len(pts)
        v = [(x, a, b) for a, b in pts] + [(x + ancho, a, b) for a, b in pts]
        o = malla(v, [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], m, suave=False)
        md = o.modifiers.new('b', 'BEVEL')
        md.width, md.segments, md.limit_method = 0.012, 3, 'ANGLE'
        return pts
    n = 15
    for i in range(n):
        pts = rebanada(-L / 2 + i * L / n, L / n * 0.93, corteza)
    k = 0.93
    v = [(-L / 2 - 0.002, a * k, (b - H / 2) * k + H / 2) for a, b in pts]
    malla(v, [tuple(range(len(v)))], miga, suave=False)
    pl = mat('bolsa', '#ffffff', 0.08, trans=1, ior=1.08)
    # La etiqueta va pegada al costado de la bolsa
    a = 0.3
    rejilla(lambda u, w: (0.05 + (u - 0.5) * a * p['prop'], -W / 2 * 1.075 - 0.01, 0.06 + w * a), 4, 4, papel(p['id'], 0.25, capa=0.6))
    girar_todo(0.5)


def _pan(x, y, z, L, W, H, m, cortes=0, rot=0.0):
    M.pan((x, y, z), (L, W, H), m, mat('harina', '#f6dfae', 0.8), rot=rot, cortes=cortes)


def f_baguette(p):
    m = masa(esc=4)
    for i, (y, z, r) in enumerate(((0.1, 0, 0.42), (-0.06, 0, 0.5), (0.0, 0.13, 0.36))):
        _pan(0, y, z, 1.12, 0.19, 0.17, m, 6, r)


def f_bollos(p):
    m = masa(a='#d9852c', b='#a04c14', esc=3)
    az = mat('azucar', '#fff6e4', 0.7, sss=0.2)
    for x, y, z in ((-0.27, 0.05, 0), (0.05, 0.12, 0), (0.33, -0.02, 0), (-0.1, -0.2, 0), (0.2, -0.26, 0), (0.02, -0.03, 0.17)):
        torno(suave([(0.001, 0), (0.13, 0), (0.17, 0.05), (0.15, 0.13), (0.08, 0.175), (0.001, 0.185)], 40), m, 60, pos=(x, y, z))
        for k in range(5):
            tubo([(0.15 * math.sin(q) * 0.99, 0, 0.018 + 0.172 * math.cos(q * 0.92)) for q in np.linspace(-1.1, 1.1, 14)] if k == 0 else [(0.13 * math.sin(q), (k - 2.5) * 0.045, 0.012 + 0.165 * math.cos(q * 0.95)) for q in np.linspace(-0.85, 0.85, 12)], [0.003] + [0.011] * (12 if k == 0 else 10) + [0.003], az, 8, pos=(x, y, z), rot=(0, 0, 0.6))


def f_cangrejos(p):
    m = masa(a='#dd8d30', b='#9c4a12', esc=6)
    m.node_tree.nodes[[n.name for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0]].inputs['Coat Weight'].default_value = 0.5

    def uno(pos, rot, e=1.0):
        def f(u, w):
            t = (u - 0.5) * 3.7
            cx, cy = 0.22 * math.sin(t), 0.2 * (1 - math.cos(t)) * 0.95
            pasos = u * 7
            d = pasos - math.floor(pasos)
            k = 1 - abs(2 * u - 1) ** 1.7
            r = 0.028 + 0.105 * k * (0.86 + 0.2 * (d if u > 0.5 else 1 - d))
            b = w * TAU
            return (cx + r * math.cos(b) * math.sin(t), cy - r * math.cos(b) * math.cos(t), max(0, r * math.sin(b) * 0.95 + r * 0.8))
        rejilla(f, 200, 36, m, pos=pos, rot=(0, 0, rot), esc=e)
    uno((-0.25, 0.08, 0), 0.3)
    uno((0.27, 0.06, 0), -0.35)
    uno((0.0, -0.22, 0.0), 0.0, 1.1)
    uno((0.02, 0.0, 0.15), 0.15, 0.95)


def f_empanadas(p):
    m = masa(a='#e2a044', b='#b0641c', esc=5)

    def una(pos, rot):
        def f(u, w):
            a = math.pi * u
            R = 0.3
            k = w
            r = R * k
            alto = 0.13 * (1 - k ** 3) * math.sin(a) ** 0.45
            onda = 0.014 * math.sin(a * 26) if k > 0.93 else 0
            return (-math.cos(a) * r, -math.sin(a) * r * 0.82 - onda, alto + (0.02 if k > 0.88 else 0.008) + onda * 0.5)
        rejilla(f, 160, 30, m, pos=pos, rot=rot)
        rejilla(lambda u, w: (f(u, w)[0], f(u, w)[1], 0), 40, 6, m, pos=pos, rot=rot)
        for i in range(16):
            a = math.pi * (i + 0.5) / 16
            tubo([(-math.cos(a) * 0.3 * k, -math.sin(a) * 0.3 * 0.82 * k, 0.03) for k in (0.88, 0.94, 1.0)], 0.009, m, 6, pos=pos, rot=rot)
    una((-0.14, 0.16, 0.0), (0.12, 0, 0.25))
    una((0.2, 0.05, 0.07), (0.3, 0, -0.35))
    una((-0.08, -0.1, 0.13), (0.42, 0, 0.12))


def f_tortillas(p):
    m = mat('tort', p['fondo'], 0.75, sss=0.1, grano=1.2, base2='#c98f3c' if p['fondo'] == '#f3cf74' else '#dcb476', escala=9, relieve=0.2)
    g = random.Random(5)
    for i in range(11):
        r = 0.36 * g.uniform(0.97, 1.02)
        fa = g.uniform(0, 6)
        hoja_curva(lambda u, w: (r * u * math.cos(w * TAU), r * u * math.sin(w * TAU), 0.012 * u ** 3 * math.sin(w * TAU * 2 + fa)), 14, 64, m, 0.017, pos=(g.uniform(-0.015, 0.015), g.uniform(-0.015, 0.015), 0.01 + i * 0.024))
    hoja_curva(lambda u, w: (0.36 * u * math.cos(w * math.pi), 0.36 * u * math.sin(w * math.pi), 0.05 * u + 0.05 * math.sin(math.pi * w)), 14, 40, m, 0.017, pos=(0.0, -0.2, 0.3), rot=(0.45, 0, 0.35))
    pano = mat('pano', '#c8302c', 0.9, brillo_tela=0.6)
    hoja_curva(lambda u, w: ((u - 0.5) * 1.05, (w - 0.5) * 0.85, 0.004 + 0.012 * abs(math.sin(u * 9 + w * 4))), 40, 40, pano, 0.004, rot=(0, 0, 0.5))


def f_queque(p):
    m = masa(a='#d08a34', b='#8a4614', esc=5)
    miga = mat('miga', '#fbe09a', 0.85, grano=0.5, base2='#efc56a', escala=36, relieve=0.4)
    perfil = suave([(0.09, 0.02), (0.14, 0), (0.3, 0), (0.36, 0.05), (0.37, 0.2), (0.32, 0.3), (0.22, 0.34), (0.12, 0.3), (0.085, 0.24), (0.09, 0.02)], 50)
    a0, a1 = -1.9, TAU - 2.55
    n = len(perfil) - 1

    def f(u, w):
        t = a0 + (a1 - a0) * u
        r, z = perfil[int(round(w * n))]
        r *= 1 + (0.045 * math.cos(t * 12) if r > 0.24 else 0)
        return (r * math.cos(t), r * math.sin(t), z)
    rejilla(f, 220, n, m)
    for t in (a0, a1):
        malla([(r * math.cos(t), r * math.sin(t), z) for r, z in perfil[:-1]], [tuple(range(n))], miga, suave=False)
    az = mat('glas', '#fffaf0', 0.3, capa=0.5, sss=0.2)
    rejilla(lambda u, w: ((lambda t, r, z: (r * math.cos(t), r * math.sin(t), z))(a0 + (a1 - a0) * u, 0.15 + 0.17 * w + 0.03 * math.sin(u * 60) * w, 0.352 - 0.35 * (w - 0.42) ** 2 - (0.05 * w ** 8))), 200, 14, az)


def f_avena(p):
    for i, (x, y, z) in enumerate(((-0.25, 0.1, 0), (0.12, 0.14, 0), (0.33, -0.12, 0), (-0.06, -0.16, 0), (-0.2, 0.06, 0.075), (0.14, 0.02, 0.08), (0.0, 0.02, 0.15))):
        galleta((x, y, z), 0.21, '#c08648', '#3c1a26')


# ── Abarrotes ───────────────────────────────────────────────────────────
def f_queso(p):
    q = mat('queso', '#f0eada', 0.45, sss=0.45, capa=0.2)
    caja((0.72, 0.46, 0.26), q, 0.02)
    rejilla(lambda u, w: ((u - 0.5) * 0.36, -0.2325, 0.01 + w * 0.24), 2, 2, papel(p['id'], 0.35))
    for y in (1, ):
        rejilla(lambda u, w: ((u - 0.5) * 0.36, -0.231 + w * 0.462, 0.262), 2, 2, mat('faja', p['fondo'], 0.35, capa=0.3))
    girar_todo(-0.42)
    for k in range(3):
        caja((0.2, 0.035, 0.17), q, 0.008, pos=(0.36 + k * 0.03, -0.33 - k * 0.05, 0.0), rot=(-0.9, 0, 0.5))


def f_huevos(p):
    c = mat('carton', '#b9ab98', 0.9, grano=0.4, base2='#9c8d79', escala=30, relieve=0.5)
    nx, ny, d = 5, 3, 0.185
    X, Y = nx * d, ny * d

    def bandeja(u, w):
        x, y = (u - 0.5) * X * 1.03, (w - 0.5) * Y * 1.05
        return (x, y, 0.08 + 0.045 * (math.cos((x / d + 0.5 * (nx % 2)) * TAU + math.pi) * -0.5 - 0.5 * math.cos((y / d + 0.5 * (ny % 2)) * TAU + math.pi)) * -1)
    rejilla(bandeja, 110, 70, c)
    for (x0, y0, w, f) in ((0, -Y * 0.525, X * 1.03, 0), (0, Y * 0.525, X * 1.03, 0)):
        caja((w, 0.008, 0.1), c, 0.003, pos=(x0, y0, 0))
    for x0 in (-X * 0.515, X * 0.515):
        caja((0.008, Y * 1.05, 0.1), c, 0.003, pos=(x0, 0, 0))
    g = random.Random(2)
    cs = ['#e6b084', '#dba074', '#efc39c', '#e2a87a']
    for i in range(nx):
        for j in range(ny):
            q = g.choice(cs)
            torno(suave([(0.001, 0), (0.048, 0.012), (0.078, 0.07), (0.068, 0.14), (0.036, 0.19), (0.001, 0.205)], 36), mat('h' + q, q, 0.42, sss=0.15, grano=0.15, base2='#c98a5c', escala=60), 40, pos=((i - (nx - 1) / 2) * d, (j - (ny - 1) / 2) * d, 0.055), rot=(g.uniform(-0.05, 0.05), g.uniform(-0.05, 0.05), 0))
    rejilla(lambda u, w: ((u - 0.5) * 0.095 * p['prop'] * 1.9, -Y * 0.525 - 0.008, 0.0 + w * 0.18), 2, 2, papel(p['id'], 0.45))
    girar_todo(-0.3)


def f_pasta(p):
    q = mat('pasta', '#f0c659', 0.4, sss=0.2)
    g = random.Random(4)
    for i in range(170):
        a, k = g.uniform(0, TAU), math.sqrt(g.random()) * 0.125
        tubo([(k * math.cos(a), k * math.sin(a) * 0.62, 0.02), (k * math.cos(a) * 1.02, k * math.sin(a) * 0.62, 0.97 + g.uniform(-0.012, 0.012))], 0.0065, q, 6)
    w = 0.3
    rejilla(lambda u, k: ((u - 0.5) * w, -0.085 - 0.05 * math.sin(math.pi * u) ** 0.6, 0.03 + 0.8 * k), 30, 4, papel(p['id'], 0.25, capa=0.6))
    esc = [o for o in bpy.data.objects if o.type == 'MESH']
    from mathutils import Matrix
    R = Matrix.Rotation(0.2, 4, 'Y')
    for o in esc:
        o.matrix_world = Matrix.Translation((-0.1, 0, 0)) @ R @ o.matrix_world
    for i in range(16):
        tubo([(0.12 + g.uniform(-0.04, 0.02), -0.28 + i * 0.012, 0.012), (0.48 + g.uniform(-0.04, 0.04), -0.2 + i * 0.012 + g.uniform(-0.05, 0.05), 0.012 + 0.01 * (i % 3))], 0.0065, q, 6)


def f_papel(p):
    b = mat('papel', '#ebe8e2', 0.95, sss=0.2, relieve=0.35, escala=50)
    tub = mat('tubo', '#c9a77c', 0.9)
    r, h = 0.19, 0.36
    for x, z in ((-0.197, 0), (0.197, 0), (-0.197, 0.37), (0.197, 0.37)):
        torno(suave([(0.07, 0), (r * 0.97, 0), (r, 0.012), (r, h - 0.012), (r * 0.97, h), (0.07, h)], 60), b, 64, pos=(x, 0, z))
        torno([(0.07, 0), (0.07, h), (0.064, h), (0.064, 0)], tub, 40, pos=(x, 0, z))
    a = 0.3
    rejilla(lambda u, w: ((u - 0.5) * 0.8, -r - 0.012, 0.215 + w * a), 4, 4, papel(p['id'], 0.25, capa=0.6))
    girar_todo(-0.25)


def f_servilletas(p):
    b = mat('papel', '#ebe8e2', 0.95, sss=0.2)
    for i in range(26):
        caja((0.62, 0.62, 0.0125), b, 0.004, pos=(random.uniform(-0.004, 0.004), random.uniform(-0.004, 0.004), i * 0.0135))
    al = 26 * 0.0135
    f = mat('faja', p['fondo'], 0.3, capa=0.5)
    rejilla(lambda u, w: ((u - 0.5) * 0.46, -0.315, w * al), 2, 2, papel(p['id'], 0.3, capa=0.5))
    rejilla(lambda u, w: ((u - 0.5) * 0.46, -0.315 + w * 0.63, al + 0.002), 2, 2, f)
    girar_todo(-0.45)


def f_vasos(p):
    m = plastico(p['fondo'], 0.3)
    b = plastico('#ffffff', 0.35)

    def vaso(pos, rot=(0, 0, 0)):
        r0, r1, h = 0.13, 0.185, 0.46
        torno([(0.001, 0), (r0, 0), (r0 + 0.012, h * 0.25), (r0 + 0.02, h * 0.26), (r0 + 0.034, h * 0.6), (r0 + 0.042, h * 0.61), (r1, h), (r1 + 0.008, h + 0.006), (r1, h + 0.012), (r1 - 0.008, h)], m, 80, pos=pos, rot=rot)
        torno([(r1 - 0.008, h), (r0 + 0.02, h * 0.4), (r0 - 0.01, 0.01), (0.001, 0.01)], b, 80, pos=pos, rot=rot)
    for k in range(7):
        vaso((-0.16, 0.08, k * 0.062))
    vaso((0.2, -0.05, 0))
    vaso((0.1, -0.28, 0.185), (0, math.pi / 2 - 0.1, -0.35))


def f_baterias(p):
    al = metal_('#e8d9a8', 0.22)
    pos = [(-0.27, 0.0), (-0.02, 0.05), (0.23, 0.0)]
    r, h = 0.115, 0.74
    m = papel(p['id'], 0.25, metal=0.4, capa=0.6)

    def pila(x, y, z=0.0, rot=(0, 0, 0)):
        torno([(0.001, 0), (r * 0.9, 0), (r, 0.012), (r * 0.99, 0.02)], al, 60, pos=(x, y, z), rot=rot)
        o = envuelta([(r, 0.018 + (h - 0.03) * k / 6) for k in range(7)], m)
        o.location, o.rotation_euler = (x, y, z), rot
        torno([(r, h - 0.012), (r * 0.9, h), (r * 0.42, h), (r * 0.4, h + 0.03), (0.001, h + 0.032)], al, 60, pos=(x, y, z), rot=rot)
    for x, y in pos:
        pila(x, y)
    pila(-0.4, -0.28, r, (math.pi / 2, math.pi / 2, math.pi / 2 + 0.12))


formas = {k[2:]: v for k, v in list(globals().items()) if k.startswith('f_')}


# ── Estudio ─────────────────────────────────────────────────────────────
def estudio():
    """Una ventana grande a la izquierda, un filo a la derecha y relleno suave."""
    luz('AREA', (-2.2, -2.2, 2.6), 92, '#fff4e4', 1.7, mira=(0, 0, 0.45))
    luz('AREA', (2.6, -0.6, 1.5), 60, '#eaf2ff', 0.9, mira=(0, 0, 0.5))
    luz('AREA', (0.6, 2.6, 2.4), 70, '#ffffff', 1.4, mira=(0, 0, 0.6))
    luz('AREA', (0.4, -3.4, 0.8), 16, '#ffffff', 2.2, mira=(0, 0, 0.5))
    mundo('#ffffff', '#c9c3ba', 0.55)


def encuadrar(margen=0.9):
    """Acerca la cámara hasta que todo, sombra incluida, quepa en el cuadro."""
    from bpy_extras.object_utils import world_to_camera_view as ver
    bpy.context.view_layer.update()
    ps = [o.matrix_world @ Vector(c) for o in bpy.data.objects if o.type == 'MESH' and not o.hide_render for c in o.bound_box]
    x0, x1 = min(q.x for q in ps), max(q.x for q in ps)
    z1 = max(q.z for q in ps)
    cam = bpy.data.cameras.new('c')
    cam.lens = 95
    co = bpy.data.objects.new('c', cam)
    s = bpy.context.scene
    s.collection.objects.link(co)
    s.camera = co
    s.render.resolution_x = s.render.resolution_y = LADO
    ang = 0.17 if z1 > (x1 - x0) * 0.75 else 0.42
    centro, d = Vector(((x0 + x1) / 2, 0, z1 / 2)), 3.0
    for _ in range(8):
        co.location = centro + Vector((0, -math.cos(ang), math.sin(ang))) * d
        co.rotation_euler = (centro - co.location).to_track_quat('-Z', 'Y').to_euler()
        bpy.context.view_layer.update()
        q = [ver(s, co, v) for v in ps]
        a0, a1, b0, b1 = min(v.x for v in q), max(v.x for v in q), min(v.y for v in q), max(v.y for v in q)
        ancho = d * 36 / cam.lens
        # Un poco más de aire abajo, para la sombra
        centro += Vector((((a0 + a1) / 2 - 0.5) * ancho, 0, ((b0 + b1) / 2 - 0.515) * ancho))
        d *= max(a1 - a0, b1 - b0) / margen


def hacer(p, muestras):
    limpiar(11)
    formas[p['forma']](p)
    if p.get('suelto'):
        _suelto(p['suelto'])
    encuadrar()
    suelo = malla([(-5, -5, 0), (5, -5, 0), (5, 5, 0), (-5, 5, 0)], [(0, 1, 2, 3)], mat('suelo', '#ffffff', 1), suave=False)
    suelo.is_shadow_catcher = True
    estudio()
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = muestras
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.05
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 10
    s.cycles.transmission_bounces = 8
    s.cycles.caustics_refractive = s.cycles.caustics_reflective = False
    s.render.film_transparent = True
    s.render.resolution_x = s.render.resolution_y = LADO
    s.view_settings.view_transform = 'Standard'
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.render.filepath = f'{RAIZ}/fotos/{p["id"]}.png'
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    args = sys.argv[1:]
    muestras = 64
    if '--muestras' in args:
        i = args.index('--muestras')
        muestras = int(args[i + 1])
        del args[i:i + 2]
    if '--lado' in args:
        i = args.index('--lado')
        LADO = int(args[i + 1])
        del args[i:i + 2]
    falta = '--falta' in args
    args = [a for a in args if a != '--falta']
    os.makedirs(f'{RAIZ}/fotos', exist_ok=True)
    for p in json.load(open(f'{RAIZ}/lista.json')):
        if args and p['id'] not in args:
            continue
        if falta and os.path.exists(f'{RAIZ}/fotos/{p["id"]}.png'):
            continue
        t = time.time()
        try:
            hacer(p, muestras)
            print('LISTO', p['id'], round(time.time() - t, 1), flush=True)
        except Exception as e:
            import traceback
            traceback.print_exc()
            print('FALLO', p['id'], e, flush=True)
