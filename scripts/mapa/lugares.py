"""Lugares de Costa Rica en miniatura: se reconocen, pero son maquetas.

Cada función arma el lugar alrededor del origen, de pie sobre z = 0 y mirando
hacia -Y. poner() lo acomoda en el mapa o en un escenario. En las unidades del
mapa, una casa mide cerca de 0,2.
"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'videos'))
from taller import *

NOCHE = {'es': False}


def P(c, rug=0.55, **k):
    return mat('l' + c + str(rug) + ''.join(f'{a}{b}' for a, b in sorted(k.items())), c, rug, **k)


def ventana(c='#ffd98a'):
    return mat('luzv' + c, c, 0.3, emi=c, fuerza=7 if NOCHE['es'] else 0.12)


def poner(fn, pos, rot=0.0, esc=1.0, *a, **k):
    antes = set(bpy.data.objects)
    fn(*a, **k)
    eje = bpy.data.objects.new('lugar', None)
    bpy.context.scene.collection.objects.link(eje)
    for o in set(bpy.data.objects) - antes:
        if o is not eje and o.parent is None:
            o.parent = eje
    eje.location, eje.rotation_euler, eje.scale = pos, (0, 0, rot), (esc,) * 3
    return eje


def prisma(w, d, h, a, m, pos=(0, 0, 0), rot=(0, 0, 0)):
    """Techo a dos aguas con la cumbrera a lo largo de x."""
    return malla([(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0), (-w / 2, 0, a), (w / 2, 0, a)], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (3, 2, 1, 0)], m, suave=False, pos=pos, rot=rot)


def fachada(base, luz_, prendidas=0.62, piso=0.052, ancho=0.046):
    """Pared con ventanas en cuadrícula; de noche se encienden unas sí y otras no."""
    m = mat(f'fach{base}{luz_}{piso}', base, 0.5, capa=0.2)
    if m.get('lista'):
        return m
    m['lista'] = 1
    n, l = m.node_tree.nodes, m.node_tree.links
    p = next(q for q in n if q.type == 'BSDF_PRINCIPLED')
    tc, sep, suma, com = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeMath'), n.new('ShaderNodeCombineXYZ')
    b = n.new('ShaderNodeTexBrick')
    b.offset = 0
    b.inputs['Scale'].default_value = 1
    b.inputs['Brick Width'].default_value, b.inputs['Row Height'].default_value = ancho, piso
    b.inputs['Mortar Size'].default_value, b.inputs['Mortar Smooth'].default_value = 0.0115, 0
    b.inputs['Color1'].default_value = (0, 0, 0, 1)
    b.inputs['Color2'].default_value = (1, 1, 1, 1)
    l.new(tc.outputs['Object'], sep.inputs[0])
    l.new(sep.outputs['X'], suma.inputs[0])
    l.new(sep.outputs['Y'], suma.inputs[1])
    l.new(suma.outputs[0], com.inputs['X'])
    l.new(sep.outputs['Z'], com.inputs['Y'])
    l.new(com.outputs[0], b.inputs['Vector'])
    vid = n.new('ShaderNodeMix')
    vid.data_type = 'RGBA'
    vid.inputs[6].default_value, vid.inputs[7].default_value = color('#35566e' if not NOCHE['es'] else '#16202e'), color(base)
    l.new(b.outputs['Fac'], vid.inputs[0])
    l.new(vid.outputs[2], p.inputs['Base Color'])
    if NOCHE['es']:
        # Color del ladrillo = azar por ventana
        gt = n.new('ShaderNodeMath')
        gt.operation = 'LESS_THAN'
        gt.inputs[1].default_value = prendidas
        l.new(b.outputs['Color'], gt.inputs[0])
        inv = n.new('ShaderNodeMath')
        inv.operation = 'SUBTRACT'
        inv.inputs[0].default_value = 1
        l.new(b.outputs['Fac'], inv.inputs[1])
        mu = n.new('ShaderNodeMath')
        mu.operation = 'MULTIPLY'
        l.new(gt.outputs[0], mu.inputs[0])
        l.new(inv.outputs[0], mu.inputs[1])
        fu = n.new('ShaderNodeMath')
        fu.operation = 'MULTIPLY'
        fu.inputs[1].default_value = 3.2
        l.new(mu.outputs[0], fu.inputs[0])
        p.inputs['Emission Color'].default_value = color(luz_)
        l.new(fu.outputs[0], p.inputs['Emission Strength'])
    return m


# ── Edificios de ciudad ─────────────────────────────────────────────────
def edificio(w=0.16, d=0.14, h=0.4, c='#e8e2d4', luz_='#ffce7a', remate=0):
    caja((w, d, h), fachada(c, luz_), 0.004)
    caja((w * 1.05, d * 1.05, 0.014), P('#c9c2b4'), 0.003, pos=(0, 0, h))
    if remate == 1:
        caja((w * 0.5, d * 0.5, 0.05), P('#b9b2a5'), 0.004, pos=(0, 0, h + 0.012))
    elif remate == 2:
        tubo([(0, 0, h), (0, 0, h + 0.17)], 0.006, P('#d9dde2', 0.3, metal=0.8), 6)
        esfera(0.012, mat('bal', '#ff4030', 0.3, emi='#ff3020', fuerza=12 if NOCHE['es'] else 0.8), 8, pos=(0, 0, h + 0.175))
    elif remate == 3:
        malla([(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0), (-w / 2, d / 2, 0.09), (w / 2, d / 2, 0.09)], [(0, 1, 5, 4), (1, 2, 5), (3, 0, 4), (2, 3, 4, 5)], P('#7fb2c9', 0.15, capa=1), suave=False, pos=(0, 0, h + 0.01))


def casa(e=1.0, techo='#c8431a', pared='#fff4de'):
    w, d, h, a = 0.17 * e, 0.13 * e, 0.115 * e, 0.065 * e
    caja((w, d, h), P(pared, 0.7), 0.004)
    prisma(w * 1.16, d * 1.18, h, a, P(techo, 0.5, capa=0.2), pos=(0, 0, h * 0.97))
    for q in (-0.27, 0.27):
        caja((0.036 * e, 0.006, 0.042 * e), ventana(), 0.001, pos=(q * w, -d * 0.5, h * 0.35))


def estadio():
    """Estadio Nacional: gradería ovalada y dos cubiertas blancas que se curvan."""
    bl, gris = P('#f7f8fa', 0.35, capa=0.4), P('#c3c9d1', 0.5)
    A, B = 0.5, 0.4
    O = lambda k, t: (k * A * math.cos(t), k * B * math.sin(t))
    # cancha con franjas y líneas
    for i in range(8):
        caja((0.066, 0.31, 0.012), P('#2f9a45' if i % 2 else '#46b356', 0.9), 0.0, pos=(-0.231 + i * 0.066, 0, 0.0))
    li = P('#ffffff', 0.6)
    for (x, y, w, d) in ((0, 0.14, 0.5, 0.005), (0, -0.14, 0.5, 0.005), (0.25, 0, 0.005, 0.28), (-0.25, 0, 0.005, 0.28), (0, 0, 0.005, 0.28), (0.2, 0, 0.005, 0.14), (-0.2, 0, 0.005, 0.14)):
        caja((w, d, 0.003), li, 0, pos=(x, y, 0.012))
    tubo([(0.045 * math.cos(t), 0.045 * math.sin(t), 0.014) for t in np.linspace(0, TAU, 24)], 0.003, li, 6)
    # graderías por bandas de color
    for k0, k1, z0, z1, c in ((0.62, 0.76, 0.02, 0.085, '#d3202a'), (0.76, 0.8, 0.085, 0.09, '#f2f2f2'), (0.8, 0.97, 0.1, 0.225, '#1f4fae')):
        hoja_curva(lambda u, w: (*O(k0 + (k1 - k0) * w, u * TAU), z0 + (z1 - z0) * w), 80, 4, P(c, 0.7), 0.004)
    hoja_curva(lambda u, w: (*O(0.97 + 0.035 * math.sin(w * 2.2), u * TAU), 0.225 * w), 80, 8, bl, 0.006)
    for i in range(44):
        x, y = O(1.012, i * TAU / 44)
        tubo([(x, y, 0), (x * 1.025, y * 1.025, 0.13), (x * 0.99, y * 0.99, 0.235)], 0.006, gris, 6)
    # las cubiertas: más altas al centro, vuelan sobre la gradería
    for s in (-1, 1):
        def techo(u, w):
            t = (u - 0.5) * 2.25
            k = 1.1 - 0.46 * w * math.cos(t) ** 0.6
            x, y = O(1, t)
            return (B * 0 + s * y * 1.24 * (1.1 - 0.12 * w), s * -1 * x * (k / 1.0) * 0.86 * -1, 0.215 + 0.17 * math.cos(t) ** 1.2 * (0.55 + 0.45 * w) + 0.03 * w)
        hoja_curva(techo, 60, 14, bl, 0.012)
        tubo([tuple(np.array(techo(u, 0.72)) + np.array([0, 0, 0.012 + 0.05 * math.sin(math.pi * u)])) for u in np.linspace(0.02, 0.98, 40)], 0.011, P('#e4e8ee', 0.2, metal=0.5), 8)
        for u in np.linspace(0.12, 0.88, 14):
            q = techo(u, 0.98)
            esfera(0.009, mat('foco', '#ffffff', 0.2, emi='#f4f8ff', fuerza=22 if NOCHE['es'] else 0.6), 8, pos=(q[0], q[1], q[2] - 0.012))


def teatro():
    """Teatro Nacional: fachada neoclásica con columnas, tres estatuas y techo rojizo."""
    pi, os_ = P('#eee2c4', 0.6), P('#d9c69a', 0.6)
    caja((0.44, 0.3, 0.03), P('#cfc4a8', 0.8), 0.004, pos=(0, -0.02, 0))
    caja((0.4, 0.24, 0.24), pi, 0.004, pos=(0, 0.02, 0.02))
    caja((0.24, 0.32, 0.27), pi, 0.004, pos=(0, 0.0, 0.02))
    prisma(0.3, 0.26, 0, 0.1, P('#b5532e', 0.5), pos=(0, 0.06, 0.28), rot=(0, 0, math.pi / 2))
    for i in range(6):
        x = -0.1 + i * 0.04
        torno([(0.012, 0), (0.009, 0.01), (0.009, 0.115), (0.013, 0.122), (0.001, 0.125)], P('#fffaf0', 0.5), 12, pos=(x, -0.175, 0.13))
        if i < 5:
            caja((0.02, 0.006, 0.075), ventana(), 0.001, pos=(x + 0.02, -0.161, 0.15))
    for i in range(3):
        caja((0.034, 0.008, 0.075), ventana('#ffc56a'), 0.004, pos=(-0.065 + i * 0.065, -0.161, 0.03))
    caja((0.26, 0.05, 0.018), os_, 0.002, pos=(0, -0.168, 0.112))
    caja((0.27, 0.055, 0.02), os_, 0.002, pos=(0, -0.168, 0.252))
    malla([(-0.13, -0.19, 0), (0.13, -0.19, 0), (0, -0.19, 0.06), (-0.13, -0.15, 0), (0.13, -0.15, 0), (0, -0.15, 0.06)], [(0, 1, 2), (5, 4, 3), (0, 2, 5, 3), (1, 4, 5, 2)], pi, suave=False, pos=(0, 0, 0.27))
    or_ = P('#e0b040', 0.3, metal=0.7)
    for x, z in ((0, 0.33), (-0.12, 0.275), (0.12, 0.275)):
        torno([(0.013, 0), (0.008, 0.03), (0.011, 0.045), (0.004, 0.06), (0.008, 0.07), (0.001, 0.078)], or_, 10, pos=(x, -0.17, z))
    for s in (-1, 1):
        for i in range(2):
            caja((0.03, 0.006, 0.07), ventana(), 0.001, pos=(s * (0.143 + i * 0.038), -0.101, 0.14))


def basilica():
    """Basílica de los Ángeles, en Cartago: gris azulado con blanco, torres y cúpula."""
    g, b, ce = P('#a9b7c0', 0.6), P('#ffffff', 0.55), P('#5f8296', 0.35, capa=0.4)
    caja((0.3, 0.46, 0.2), g, 0.004, pos=(0, 0.1, 0))
    prisma(0.48, 0.32, 0, 0.09, ce, pos=(0, 0.1, 0.2), rot=(0, 0, math.pi / 2))
    caja((0.32, 0.06, 0.26), b, 0.004, pos=(0, -0.14, 0))
    malla([(-0.09, -0.17, 0), (0.09, -0.17, 0), (0, -0.17, 0.085), (-0.09, -0.11, 0), (0.09, -0.11, 0), (0, -0.11, 0.085)], [(0, 1, 2), (5, 4, 3), (0, 2, 5, 3), (1, 4, 5, 2)], b, suave=False, pos=(0, 0, 0.255))
    for i in range(3):
        x = -0.085 + i * 0.085
        hoja_curva(lambda u, w: (x + (w - 0.5) * 0.046 * (1 if u < 0.7 else math.sqrt(max(0, 1 - ((u - 0.7) / 0.3) ** 2))), -0.1725, 0.012 + 0.14 * u), 14, 3, ventana('#ffcf80') if i == 1 else P('#48606e', 0.4))
    for s in (-1, 1):
        caja((0.075, 0.075, 0.33), b, 0.004, pos=(s * 0.17, -0.13, 0))
        caja((0.03, 0.08, 0.055), P('#48606e', 0.4), 0.002, pos=(s * 0.17, -0.13, 0.25))
        caja((0.09, 0.09, 0.014), g, 0.002, pos=(s * 0.17, -0.13, 0.33))
        torno([(0.042, 0), (0.044, 0.02), (0.03, 0.055), (0.01, 0.075), (0.001, 0.1)], ce, 20, pos=(s * 0.17, -0.13, 0.344))
    torno([(0.1, 0), (0.1, 0.07), (0.108, 0.075), (0.1, 0.12), (0.066, 0.17), (0.02, 0.195), (0.02, 0.225), (0.001, 0.26)], ce, 28, pos=(0, 0.17, 0.23))
    or_ = P('#f0c040', 0.3, metal=0.8)
    caja((0.006, 0.006, 0.06), or_, 0, pos=(0, 0.17, 0.48))
    caja((0.034, 0.006, 0.006), or_, 0, pos=(0, 0.17, 0.515))


def iglesia(c='#fffdf6', techo='#b8431a', torre=0.3):
    """Iglesia blanca de pueblo, como la de Liberia."""
    b = P(c, 0.6)
    caja((0.2, 0.3, 0.17), b, 0.004, pos=(0, 0.08, 0))
    prisma(0.32, 0.23, 0, 0.08, P(techo, 0.5), pos=(0, 0.08, 0.17), rot=(0, 0, math.pi / 2))
    caja((0.085, 0.085, torre), b, 0.004, pos=(0, -0.09, 0))
    caja((0.034, 0.09, 0.05), P('#5a4636', 0.6), 0.002, pos=(0, -0.09, torre - 0.08))
    torno([(0.066, 0), (0.001, 0.11)], P(techo, 0.5), 4, pos=(0, -0.09, torre), rot=(0, 0, math.pi / 4))
    caja((0.04, 0.008, 0.07), ventana(), 0.002, pos=(0, -0.135, 0))
    caja((0.005, 0.005, 0.05), P('#e0b040', 0.3), 0, pos=(0, -0.09, torre + 0.1))
    caja((0.028, 0.005, 0.005), P('#e0b040', 0.3), 0, pos=(0, -0.09, torre + 0.128))


def faro():
    """El Faro de Puntarenas."""
    r, b = P('#d3202a', 0.4, capa=0.4), P('#ffffff', 0.4, capa=0.4)
    caja((0.17, 0.15, 0.07), b, 0.006, pos=(0.03, 0.02, 0))
    for i in range(5):
        a, c = 0.056 - i * 0.0055, 0.056 - (i + 1) * 0.0055
        torno([(a, i * 0.078), (c, (i + 1) * 0.078)], r if i % 2 == 0 else b, 24)
    torno([(0.044, 0.39), (0.046, 0.4), (0.001, 0.402)], P('#2a2f36', 0.4), 20)
    torno([(0.021, 0.4), (0.021, 0.445), (0.001, 0.446)], mat('faroluz', '#ffe9a0', 0.1, emi='#ffdf80', fuerza=26 if NOCHE['es'] else 1.2), 16)
    torno([(0.03, 0.445), (0.001, 0.485)], r, 20)


def puerto():
    """Limón: barco de contenedores y grúas azules. Va sobre el agua."""
    cs = ['#d3402a', '#2a6fc0', '#f0a92c', '#2f9a5a', '#e8e8e8']
    g = random.Random(8)
    malla([(-0.4, -0.075, 0.07), (0.33, -0.075, 0.07), (0.45, 0, 0.09), (0.33, 0.075, 0.07), (-0.4, 0.075, 0.07), (-0.37, -0.06, -0.02), (0.3, -0.06, -0.02), (0.38, 0, -0.02), (0.3, 0.06, -0.02), (-0.37, 0.06, -0.02)], [(0, 1, 2, 3, 4), (5, 6, 1, 0), (6, 7, 2, 1), (7, 8, 3, 2), (8, 9, 4, 3), (9, 5, 0, 4)], P('#1d3557', 0.4, capa=0.4), suave=False)
    for i in range(6):
        for j in range(3):
            for k in range(g.choice([1, 2, 3])):
                caja((0.088, 0.036, 0.034), P(g.choice(cs), 0.5), 0.002, pos=(-0.2 + i * 0.093, -0.04 + j * 0.04, 0.072 + k * 0.035))
    caja((0.07, 0.12, 0.16), P('#ffffff', 0.4), 0.004, pos=(-0.33, 0, 0.07))
    caja((0.074, 0.11, 0.022), ventana(), 0.001, pos=(-0.33, 0, 0.19))


def grua():
    az = P('#1f6fc4', 0.4, capa=0.4)
    for x in (-0.05, 0.05):
        for y in (-0.05, 0.05):
            caja((0.012, 0.012, 0.26), az, 0, pos=(x, y, 0))
    caja((0.13, 0.13, 0.016), az, 0, pos=(0, 0, 0.17))
    caja((0.02, 0.4, 0.02), az, 0, pos=(0, -0.1, 0.26))
    tubo([(0, 0.05, 0.28), (0, 0.0, 0.38), (0, -0.28, 0.28)], 0.005, az, 6)
    tubo([(0, 0.0, 0.38), (0, 0.09, 0.27)], 0.005, az, 6)


def guanacaste():
    """El árbol de Guanacaste: copa ancha y plana."""
    t, h = P('#7a5638', 0.85), [P(c, 0.85) for c in ('#3f9f45', '#4fae4c', '#2f8a3e')]
    tubo([(0, 0, 0), (0.01, 0, 0.1), (0, 0, 0.17)], [0.03, 0.02, 0.018], t, 10)
    g = random.Random(4)
    for i in range(7):
        a = i * TAU / 7
        tubo([(0, 0, 0.14), (0.1 * math.cos(a), 0.1 * math.sin(a), 0.215)], 0.008, t, 6)
    for i in range(34):
        a, k = i * 2.4, 0.2 * math.sqrt(i / 34)
        esfera(g.uniform(0.045, 0.062), h[i % 3], 12, 0.62, pos=(k * math.cos(a), k * math.sin(a), 0.24 + 0.035 * (1 - (k / 0.2) ** 2)))


def playa():
    """Tamarindo: sombrillas, tablas de surf y un ranchito."""
    for i, (x, y, c) in enumerate(((-0.12, -0.02, '#ff5a4a'), (0.02, -0.08, '#ffc12e'), (0.14, 0.0, '#1fb0c4'))):
        tubo([(x, y, 0), (x, y, 0.1)], 0.004, P('#ffffff'), 6)
        for k in range(8):
            a0, a1 = k * TAU / 8, (k + 1) * TAU / 8
            malla([(0, 0, 0.034), (0.062 * math.cos(a0), 0.062 * math.sin(a0), 0), (0.062 * math.cos(a1), 0.062 * math.sin(a1), 0)], [(0, 1, 2)], P(c if k % 2 else '#fffaf0', 0.6), suave=False, pos=(x, y, 0.085))
        caja((0.03, 0.075, 0.006), P(('#fffaf0', '#1fb0c4', '#ff8a4a')[i], 0.7), 0.002, pos=(x + 0.05, y - 0.03, 0.004), rot=(0, 0, 0.3))
    for i, c in enumerate(('#ffd23f', '#ff5a7a', '#3fc0a0')):
        esfera(1, P(c, 0.2, capa=0.8), 20, 1, pos=(0.23 + i * 0.035, 0.06, 0.06), rot=(0, 0.1 * (i - 1), 0)).scale = (0.014, 0.006, 0.064)


def volcan_cascada():
    """La catarata de La Fortuna: un farallón con su poza."""
    ro, ag = P('#6f6a5c', 0.9, relieve=0.8, escala=12), mat('agua', '#dff6ff', 0.15, capa=1, emi='#bfeaff', fuerza=0.25)
    ve = P('#3a9445', 0.85)
    g = random.Random(5)
    for i in range(16):
        x = -0.17 + i * 0.0226
        caja((0.05, g.uniform(0.08, 0.12), g.uniform(0.2, 0.27) if abs(x) > 0.03 else 0.2), ro, 0.01, pos=(x, 0.05, 0), rot=(0, 0, g.uniform(-0.3, 0.3)))
        esfera(g.uniform(0.03, 0.045), ve, 10, 0.8, pos=(x, 0.05, 0.25 if abs(x) > 0.03 else 0.215))
    hoja_curva(lambda u, w: ((w - 0.5) * (0.036 + 0.016 * u), -0.012 - 0.035 * math.sin(u * 1.6), 0.215 * (1 - u) + 0.008), 16, 6, ag, 0.006)
    torno([(0.09, 0.0), (0.085, 0.008), (0.001, 0.009)], mat('poza', '#35b8d0', 0.08, capa=1), 28, pos=(0, -0.08, 0.0))
    for i in range(12):
        a = i * TAU / 12
        esfera(g.uniform(0.012, 0.024), ro, 8, 0.7, pos=(0.092 * math.cos(a), -0.08 + 0.092 * math.sin(a), 0.006))
    for i in range(7):
        esfera(g.uniform(0.012, 0.02), P('#ffffff', 0.8), 8, pos=(g.uniform(-0.03, 0.03), -0.05, 0.012))


def esferas():
    """Las esferas de piedra del Diquís."""
    m = P('#a39a8c', 0.85, relieve=0.5, escala=16)
    for x, y, r in ((-0.1, 0.02, 0.075), (0.06, 0.05, 0.055), (0.03, -0.07, 0.04), (0.15, -0.03, 0.03)):
        esfera(r, m, 32, pos=(x, y, r * 0.85))


def puente():
    """Puente colgante rojo de Monteverde."""
    r = P('#d3301c', 0.4, capa=0.3)
    L = 0.3
    for s in (-1, 1):
        for y in (-0.025, 0.025):
            caja((0.012, 0.01, 0.13), r, 0, pos=(s * L, y, 0))
    for y in (-0.025, 0.025):
        tubo([(x, y, 0.125 - 0.07 * (1 - (x / L) ** 2)) for x in np.linspace(-L, L, 24)], 0.004, r, 6)
        for x in np.linspace(-L * 0.9, L * 0.9, 13):
            tubo([(x, y, 0.125 - 0.07 * (1 - (x / L) ** 2)), (x, y, 0.045 - 0.018 * (1 - (x / L) ** 2))], 0.002, r, 5)
    hoja_curva(lambda u, w: (-L + 2 * L * u, (w - 0.5) * 0.05, 0.045 - 0.018 * (1 - (2 * u - 1) ** 2)), 24, 3, P('#8a5f3a', 0.8), 0.006)


def tortuga():
    """Tortuguero."""
    c, p = P('#4a7a3a', 0.45, capa=0.5, base2='#2f5a2c', grano=0.6, escala=22), P('#8fb06a', 0.6)
    esfera(0.075, c, 28, 0.5, pos=(0, 0, 0.018))
    esfera(0.024, p, 16, pos=(0, -0.095, 0.022))
    for s in (-1, 1):
        for y, l, a in ((-0.045, 0.085, -0.5), (0.05, 0.05, 0.6)):
            o = esfera(1, p, 14, 1, pos=(s * 0.075, y, 0.01), rot=(0, 0, s * a))
            o.scale = (l * 0.6, 0.02, 0.008)


def crucero():
    """Muelle de Puntarenas y Golfito."""
    b = P('#ffffff', 0.3, capa=0.5)
    malla([(-0.34, -0.06, 0.07), (0.26, -0.06, 0.07), (0.38, 0, 0.085), (0.26, 0.06, 0.07), (-0.34, 0.06, 0.07), (-0.3, -0.05, -0.02), (0.24, -0.05, -0.02), (0.31, 0, -0.02), (0.24, 0.05, -0.02), (-0.3, 0.05, -0.02)], [(0, 1, 2, 3, 4), (5, 6, 1, 0), (6, 7, 2, 1), (7, 8, 3, 2), (8, 9, 4, 3), (9, 5, 0, 4)], b, suave=False)
    for i in range(3):
        caja((0.5 - i * 0.08, 0.1 - i * 0.012, 0.034), fachada('#fdfdfd', '#ffce7a', 0.8, 0.034, 0.024), 0.003, pos=(-0.05, 0, 0.07 + i * 0.035))
    torno([(0.022, 0), (0.018, 0.06), (0.001, 0.061)], P('#d3202a', 0.4), 16, pos=(-0.14, 0, 0.175))
