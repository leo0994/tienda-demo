"""Las 15 escenas. Cada tema tiene una función que modela (3D) y una que compone.

    python3 producir.py navidad --render --foto     # modela y saca una imagen
    python3 producir.py navidad --video public/temas
"""
from modelos import *


def _comunes():
    return dict(
        oro=mat('oro', '#d9a441', 0.18, metal=1), negro=mat('negro', '#0b0b0d', 0.22, capa=0.8), crema=mat('crema', '#e9dcc3', 0.55),
        loza=mat('loza', '#f3efe6', 0.16, capa=0.6), cafe=mat('cafe', '#1a0b04', 0.06, capa=0.6), cera=mat('cera', '#f3e4c8', 0.4, sss=0.6),
        verde=mat('verde', '#2c5a2a', 0.45, base2='#4b7f38', grano=1, escala=7), miga=mat('miga', '#e8c48a', 0.8),
        costra=mat('costra', '#8a4314', 0.5, base2='#d08a3c', grano=1.4, escala=6, relieve=0.5), metal=mat('metal', '#c9ccd0', 0.22, metal=1),
        lino=mat('lino', '#d8cbb4', 0.9, base2='#c6b698', grano=0.6, escala=60, relieve=0.4, brillo_tela=0.5))


def _mesa(base='#2e1a0e', base2='#6a4024', rug=0.32, capa=0.25, fondo=3.4, y=0.5):
    plano(14, fondo, mat('mesa', base, rug, base2=base2, grano=1.2, escala=9, veta=True, relieve=0.12, capa=capa), y=y)


def _pantalla(x, k, foco):
    torno([(0.03, 0.2), (0.05, 0.19), (0.24, 0.02), (0.25, 0), (0.235, 0.0), (0.04, 0.17)], k['negro'], 48, pos=(x, 0.9, 1.52))
    esfera(0.06, foco, 24, pos=(x, 0.9, 1.53))
    tubo([(x, 0.9, 1.7), (x, 0.9, 2.4)], 0.008, k['negro'], 8)


def clasico():
    mundo('#3a3026', '#1a120c', 0.5)
    k = _comunes()
    _mesa('#5a3418', '#9a6434', 0.35, 0.3, 1.5, 0.05)
    tabla = mat('tabla', '#4a2a14', 0.5, base2='#7d4d28', grano=1, escala=7, veta=True, relieve=0.15)
    caja((14, 0.06, 4), mat('pared', '#2f4a42', 0.8, base2='#35534a', grano=0.4, escala=5), 0, pos=(0, 2.35, -0.6))
    cols = ['#b3262a', '#e0a32e', '#2f6d4c', '#235a86', '#e8dcc4', '#7a2f52', '#d2622a']
    vid = [mat('vv', '#1f4a2a', 0.04, trans=0.85), mat('va', '#7a3a0e', 0.04, trans=0.85), mat('vc', '#e8f2f0', 0.03, trans=0.9)]
    ets = [mat(f'e{i}', c, 0.55) for i, c in enumerate(cols)]
    g = random.Random(4)
    for fila, z in enumerate((0.32, 0.98, 1.64)):
        caja((9, 0.5, 0.05), tabla, 0.008, pos=(1.2, 2.05, z))
        x = -1.6
        while x < 4.4:
            tipo = (fila + g.randrange(3)) % 3
            q = g.randrange(7)
            n = g.randrange(4, 7)
            for i in range(n):
                p = (x, 1.95, z + 0.05)
                if tipo == 0:
                    botella(p, 0.52, vid[q % 3], ets[q], ets[(q + 2) % 7], forma='vino' if q % 2 else 'x')
                    x += 0.17
                elif tipo == 1:
                    for h in range(2):
                        lata((p[0], p[1], p[2] + h * 0.235), 0.085, 0.23, ets[q], k['metal'])
                    x += 0.185
                else:
                    caja((0.2, 0.2, 0.4), ets[q], 0.008, pos=p)
                    caja((0.13, 0.01, 0.16), k['crema'], 0.002, pos=(p[0], p[1] - 0.101, p[2] + 0.15))
                    x += 0.215
            x += 0.09
    naranja = mat('naranja', '#e8730c', 0.38, relieve=0.25, escala=60, sss=0.1)
    lima = mat('lima', '#4f8a1c', 0.35, relieve=0.2, escala=50)
    for cx, fr, rr in ((0.62, naranja, 0.095), (1.42, lima, 0.075)):
        for dx in (-0.32, 0.32):
            caja((0.03, 0.44, 0.2), tabla, 0.004, pos=(cx + dx, -0.12, 0))
        for dy in (-0.21, 0.21):
            for h in (0, 0.105):
                caja((0.67, 0.025, 0.09), tabla, 0.004, pos=(cx, -0.12 + dy, h))
        for i in range(26):
            esfera(rr, fr, 24, pos=(cx + g.uniform(-0.23, 0.23), -0.12 + g.uniform(-0.13, 0.13), 0.08 + rr * (0.4 + 1.5 * (i // 9)) * 0.8), rot=(g.random(), g.random(), 0))
    pan((2.02, -0.2, 0), (0.62, 0.27, 0.25), k['costra'], k['miga'], 0.3)
    pan((2.0, 0.12, 0), (0.6, 0.26, 0.24), k['costra'], k['miga'], -0.1)
    taza((0.02, -0.3, 0), 0.125, k['loza'], k['cafe'])
    foco = brillante(mat('foco', '#ffd9a0', emi='#ffb868', fuerza=30), 'base')
    for i, x in enumerate((0.55, 1.75)):
        with capa(f'lampara{i}'):
            _pantalla(x, k, foco)
        luz('SPOT', (x, 0.9, 1.5), 60, '#ffc98a', 0.1, (x, 1.0, 0))
    luz('AREA', (2.8, -2.8, 3), 110, '#ffe2bd', 2)
    luz('AREA', (-2.6, 0.5, 2.4), 40, '#9ec4d8', 1.6)
    luz('AREA', (1.2, 0.8, 2.6), 60, '#ffd09a', 2.5, (1.2, 2.2, 0.8))
    camara((0, -6, 1.3), (0, 0, 0.78), (1.1, 0.2, 0.2), f=3.6)


def navidad():
    mundo('#1c2a3e', '#120a06', 0.35)
    _mesa()
    k = _comunes()
    oro = k['oro']
    rojo, blanco = mat('rojo', '#a80d1a', 0.14, metal=0.35, capa=1), mat('perla', '#efe6d8', 0.2, metal=0.2, capa=1)
    _, pt = pino((1.55, 0.75, -0.12), 2.5, mat('aguja', '#134a28', 0.5, base2='#3a8048', grano=1, escala=9), radio=0.78)
    r = random.Random(5)
    ls = [brillante(mat(f'luz{i}', '#ffd28a', emi=c, fuerza=30), f'luces{i}') for i, c in enumerate(('#ffb45c', '#ffc070', '#ffa850'))]
    r.shuffle(pt)
    fr = [p for p in pt if p[0][1] < 0.8]
    for i, (p, a, h) in enumerate(fr[:80]):
        esfera(0.014, ls[i % 3], 12, pos=tuple(p + np.array([0, -0.02, 0.01])))
    for i, (p, a, h) in enumerate([q for q in fr[80:] if q[2] < 0.8][:26]):
        bola_navidad(tuple(p - np.array([0, 0.02, 0.09])), r.uniform(0.055, 0.085), [rojo, oro, blanco][i % 3], oro)
    satin, satino = mat('satin', '#b01522', 0.32, brillo_tela=0.6, capa=0.2), mat('satino', '#d8ac52', 0.28, metal=0.6)
    regalo((0.72, 0.12, 0), (0.5, 0.46, 0.4), mat('papelr', '#8e0f1b', 0.36, capa=0.35), satino, 0.35)
    regalo((1.28, -0.32, 0), (0.42, 0.36, 0.28), mat('papelv', '#0b3b26', 0.38, capa=0.3), satino, -0.3)
    regalo((1.86, -0.1, 0), (0.46, 0.42, 0.5), k['crema'], satin, 0.2)
    bola_navidad((0.98, -0.62, 0.1), 0.1, rojo, oro)
    bola_navidad((0.5, -0.55, 0.075), 0.075, oro, oro)
    bola_navidad((1.72, -0.68, 0.08), 0.08, blanco, oro)
    for i, (x, z, rr, m) in enumerate(((0.62, 1.36, 0.1, rojo), (0.9, 1.2, 0.085, oro))):
        with capa(f'bola{i}'):
            bola_navidad((x, -0.5, z), rr, m, oro)
            tubo([(x, -0.5, z + rr * 1.35), (x, -0.5, 2.2)], 0.0035, oro, 6)
    for p, h in (((0.18, 0.12, 0), 0.36), ((0.36, 0.45, 0), 0.52), ((0.02, 0.5, 0), 0.24)):
        vela_(p, 0.085, h, k['cera'])
    luz('AREA', (3.4, -2.6, 3.2), 150, '#ffd9a8', 1.6)
    luz('AREA', (-3.2, 1.5, 2.4), 60, '#6a90d8', 2)
    luz('AREA', (0.2, -1.5, 3), 60, '#ffe6c8', 1.4, (1.5, 0.7, 1.2))
    camara((0, -6, 1.35), (0, 0, 0.80), (1.1, 0.0, 0.4), f=1.7)


def halloween():
    mundo('#1b2447', '#07060a', 0.5)
    k = _comunes()
    plano(14, 3.6, mat('piedra', '#17161c', 0.6, base2='#34303a', grano=1.4, escala=5, relieve=0.6, capa=0.15), y=0.6)
    piel = mat('piel', '#d9560a', 0.34, base2='#f07a16', grano=0.8, escala=6, relieve=0.12, sss=0.12, capa=0.25)
    tallo = mat('tallo', '#4d4a22', 0.8, relieve=0.6, escala=20)
    calabaza((1.2, 0.05, 0), 0.44, piel, tallo, rot=-0.12)
    calabaza((0.42, -0.2, 0), 0.25, piel, tallo, rot=0.25, fuerza=10)
    calabaza((1.94, -0.12, 0), 0.29, piel, tallo, rot=-0.35, fuerza=10)
    calabaza((1.68, 0.75, 0), 0.24, mat('blanca', '#cfc3a6', 0.45, relieve=0.1), tallo, False)
    calabaza((0.6, 0.7, 0), 0.2, piel, tallo, False)
    for p, h in (((0.08, 0.25, 0), 0.4), ((-0.12, 0.5, 0), 0.26), ((2.18, 0.45, 0), 0.62)):
        vela_(p, 0.07, h, mat('ceran', '#c9b896', 0.45, sss=0.5))
    g = random.Random(2)
    hs = [mat(f'h{i}', c, 0.7, relieve=0.3, escala=25) for i, c in enumerate(('#7a3410', '#8f5a1a', '#4d2412'))]
    for i in range(46):
        hoja((g.uniform(-0.6, 2.4), g.uniform(-0.95, 0.9), 0.012), g.uniform(0.1, 0.19), hs[i % 3], (g.uniform(-0.3, 0.3), g.uniform(-0.2, 0.2), g.uniform(0, 6.3)), 0.6, g.uniform(0.2, 1))
    luz('AREA', (-2.4, 3.2, 3.4), 170, '#7f9cff', 2)
    luz('AREA', (3.4, 2.2, 2.4), 90, '#8f7bff', 1.6)
    luz('AREA', (1.6, -3.6, 2.4), 26, '#ffb27a', 2)
    camara((0, -6, 1.15), (0, 0, 0.76), (1.1, -0.2, 0.4), f=1.8)


def patrias():
    mundo('#2a3a66', '#0a0a10', 0.45)
    k = _comunes()
    _mesa('#3a2213', '#7d4d2a')
    pint = {n: mat('p' + n, c, 0.3, capa=0.5) for n, c in dict(nar='#d9541a', am='#f0b928', az='#154aa8', rj='#c4141f', vd='#1c7a48', bl='#f4ead2').items()}

    def capa_(pts, m, y):
        n = len(pts)
        v = [(x, y, z) for x, z in pts] + [(x, y - 0.012, z) for x, z in pts]
        malla(v, [tuple(range(n, 2 * n)), tuple(reversed(range(n)))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], m, suave=False, pos=(1.62, 0.55, 0.62), rot=(-0.12, 0, 0.12))
    P = lambda r, a: (r * math.sin(a), r * math.cos(a))
    antes = set(bpy.data.objects.keys())
    R, S = 0.66, 16
    capa_([P(R, TAU * i / 72) for i in range(72)], mat('hierro', '#3a3d42', 0.35, metal=1), 0.06)
    capa_([P(R * 0.955, TAU * i / 72) for i in range(72)], pint['nar'], 0.045)
    q = TAU / S
    for i in range(S):
        a, par = i * q, i % 2 == 0
        capa_([(0, 0)] + [P(R * 0.82, a + t * q / 2) for t in (-1, -0.5, 0, 0.5, 1)], pint['bl' if par else 'am'], 0.033)
        capa_([P(R * 0.82, a + q / 2 - 0.08), P(R * 0.66, a + q / 2), P(R * 0.82, a + q / 2 + 0.08)], pint['vd' if par else 'az'], 0.021)
        capa_([P(R * 0.8, a), P(R * 0.45, a + q * 0.42), P(R * 0.3, a), P(R * 0.45, a - q * 0.42)], pint['rj' if par else 'az'], 0.02)
        capa_([P(R * 0.74, a), P(R * 0.47, a + q * 0.2), P(R * 0.38, a), P(R * 0.47, a - q * 0.2)], pint['am' if par else 'bl'], 0.009)
        x, z = P(R * 0.885, a + q / 2)
        capa_([(x + 0.022 * math.cos(t), z + 0.022 * math.sin(t)) for t in np.linspace(0, TAU, 13)[:-1]], pint['bl' if par else 'am'], 0.032)
    capa_([P(R * 0.33, TAU * i / 40) for i in range(40)], pint['nar'], 0.008)
    for i in range(S):
        a = i * q
        capa_([P(R * 0.31, a), P(R * 0.2, a + q * 0.4), P(R * 0.08, a), P(R * 0.2, a - q * 0.4)], pint['bl' if i % 2 else 'vd'], -0.003)
    capa_([P(R * 0.1, TAU * i / 24) for i in range(24)], k['negro'], -0.02)

    rueda = [o for o in bpy.data.objects if o.name not in antes]
    from mathutils import Euler
    eje = Euler((-0.12, 0, 0.12)).to_matrix() @ __import__('mathutils').Vector((0, 1, 0))
    # 16 rayos de dos colores: 45° la deja igual que al inicio
    secuencia('rueda', rueda, 60, lambda f: girar(rueda, (1.62, 0.55, 0.62), eje, f * math.pi / 4), 36)

    def farol(p, h, c1, c2, rot):
        papel = lambda n, c: brillante(mat('far' + n, c, 0.7, emi=c, fuerza=0.8), 'vela')
        a, w = papel(c1, c1), 0.3 * h
        caja((w, w, h * 0.55), a, 0.004, pos=p, rot=(0, 0, rot))
        for sx in (-1, 1):
            for sy in (-1, 1):
                dx, dy = sx * w / 2, sy * w / 2
                caja((0.022, 0.022, h * 0.56), tabla, 0.003, pos=(p[0] + dx * math.cos(rot) - dy * math.sin(rot), p[1] + dx * math.sin(rot) + dy * math.cos(rot), p[2]), rot=(0, 0, rot))
        z = h * 0.55
        malla([(-w * 0.62, -w * 0.62, 0), (w * 0.62, -w * 0.62, 0), (w * 0.62, w * 0.62, 0), (-w * 0.62, w * 0.62, 0), (0, 0, h * 0.24)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)], papel(c2, c2), suave=False, pos=(p[0], p[1], p[2] + z), rot=(0, 0, rot))
        caja((w * 0.36, 0.006, h * 0.28), papel('#ffe2a0', '#ffe2a0'), 0.001, pos=(p[0] + math.sin(rot) * w * 0.505, p[1] - math.cos(rot) * w * 0.505, p[2] + h * 0.02), rot=(0, 0, rot))
        luz('POINT', (p[0], p[1] - w * 0.9, p[2] + h * 0.35), 5, '#ffa24a', 0.12, grupo='vela')
    tabla = mat('varilla', '#5a3a1c', 0.6)
    farol((0.55, -0.15, 0), 0.78, '#f2efe6', '#c8202c', 0.35)
    farol((0.98, 0.3, 0), 0.62, '#3a68c8', '#f2efe6', -0.25)
    farol((0.12, 0.35, 0), 0.52, '#d8303a', '#f2efe6', 0.6)
    taza((1.32, -0.55, 0), 0.115, mat('barro', '#8a4526', 0.45, relieve=0.1), k['cafe'])
    pan((1.86, -0.5, 0), (0.5, 0.24, 0.2), k['costra'], k['miga'], -0.25, 3)
    luz('AREA', (3.2, -2.8, 3), 140, '#ffe0b8', 1.8)
    luz('AREA', (-2.8, 1.8, 2.6), 70, '#6f94ff', 2)
    camara((0, -6, 1.25), (0, 0, 0.78), (1.1, 0.1, 0.4), f=1.7)


def amor():
    mundo('#2a1020', '#0c0408', 0.4)
    k = _comunes()
    plano(14, 3.4, mat('laca', '#1c060c', 0.16, base2='#30101a', grano=0.6, escala=4, capa=0.6), y=0.5)
    pet = mat('petalo', '#8f0416', 0.45, sss=0.18, brillo_tela=0.7)
    rosad = mat('petalor', '#d8486a', 0.45, sss=0.2, brillo_tela=0.6)
    for i, (p, r, rt, m) in enumerate([((1.42, 0.05, 0.36), 0.2, (0.5, 0.1, 0), pet), ((1.8, 0.12, 0.42), 0.21, (0.45, 0.35, 1), pet), ((1.6, -0.2, 0.2), 0.19, (0.9, 0, 0.4), pet),
                                       ((2.06, -0.15, 0.22), 0.18, (0.8, 0.4, 0.2), pet), ((1.22, -0.18, 0.16), 0.17, (0.9, -0.35, 0.3), rosad), ((1.62, 0.42, 0.62), 0.19, (0.3, 0, 0), rosad)]):
        rosa(p, r, m, rt, semilla=i)
    g = random.Random(6)
    for i in range(16):
        hoja((g.uniform(1.1, 2.2), g.uniform(-0.2, 0.5), g.uniform(0.02, 0.4)), g.uniform(0.2, 0.34), k['verde'], (g.uniform(-0.6, 0.6), g.uniform(-0.6, 0.1), g.uniform(-1.2, 4.2)), 0.5)
    for i in range(26):
        petalo((g.uniform(-0.3, 2.2), g.uniform(-0.95, -0.2), 0.01), g.uniform(0.07, 0.12), pet if i % 4 else rosad, (g.uniform(-0.3, 0.3), g.uniform(-0.3, 0.3), g.uniform(0, 6)))
    esp = mat('espumoso', '#ffb98a', 0.0, trans=1, ior=1.2, emi='#ff6a30', fuerza=0.07)
    with capa('copa0'):
        copa((0.6, 0.15, 0), esp, 0.98)
    with capa('copa1'):
        copa((0.95, 0.1, 0), esp, 0.98)
    choco = [mat('ch1', '#2a0f06', 0.28, capa=0.4), mat('ch2', '#5a2a12', 0.3, capa=0.4), mat('ch3', '#ead9bd', 0.35, capa=0.3)]
    caja((0.62, 0.42, 0.06), mat('cajach', '#5a0a18', 0.4, brillo_tela=0.5), 0.01, pos=(0.62, -0.55, 0), rot=(0, 0, 0.18))
    for i in range(12):
        x, y = (i % 4 - 1.5) * 0.14, (i // 4 - 1) * 0.125
        c, s = math.cos(0.18), math.sin(0.18)
        p = (0.62 + x * c - y * s, -0.55 + x * s + y * c, 0.06)
        torno([(0.04, 0), (0.06, 0.035), (0.058, 0.035), (0.038, 0.003)], k['oro'], 24, gajos=16, hondo=0.08, pos=p)
        o = esfera(0.045, choco[i % 3], 28, 0.8, pos=(p[0], p[1], p[2] + 0.035)) if i % 2 else caja((0.075, 0.075, 0.05), choco[i % 3], 0.014, pos=(p[0], p[1], p[2] + 0.01), rot=(0, 0, 0.18))
        tubo([(-0.03 + 0.012 * j, 0.022 * (-1) ** j, 0) for j in range(6)], 0.0035, choco[(i + 2) % 3], 6, pos=(p[0], p[1], p[2] + (0.073 if i % 2 else 0.062)))
    for p, h in (((0.2, 0.4, 0), 0.5), ((0.0, 0.1, 0), 0.3), ((1.12, 0.75, 0), 0.7)):
        vela_(p, 0.075, h, k['cera'])
    luz('AREA', (3.2, -2.4, 3), 130, '#ffd2b8', 1.4)
    luz('AREA', (-2.8, 1.8, 2.4), 80, '#ff5a86', 1.8)
    luz('AREA', (1.6, 2.6, 2.6), 90, '#ff9a8a', 1.4)
    camara((0, -6, 1.35), (0, 0, 0.78), (1.3, -0.1, 0.3), f=1.8)


def madre():
    mundo('#dfe9f2', '#cbb79c', 0.55)
    k = _comunes()
    _mesa('#a9855c', '#d3b48a', 0.42, 0.15)
    rs, cr, ma = mat('t1', '#e58aa4', 0.45, sss=0.25), mat('t2', '#f6e3d6', 0.45, sss=0.25), mat('t3', '#b83a62', 0.45, sss=0.2)
    base = (1.62, 0.2, 0.3)
    torno([(0.001, 0), (0.15, 0), (0.19, 0.1), (0.2, 0.26), (0.13, 0.42), (0.12, 0.46), (0.145, 0.5), (0.135, 0.5), (0.11, 0.45), (0.001, 0.4)], mat('jarron', '#eef0ee', 0.12, capa=0.8), 64, pos=(1.62, 0.2, 0))
    g = random.Random(9)
    for i in range(17):
        a = i * 2.4
        r = 0.14 + 0.36 * math.sqrt(i / 17)
        tulipan((1.62 + r * math.cos(a), 0.2 + r * 0.55 * math.sin(a), 0.98 - r * 0.55 + g.uniform(-0.04, 0.05)), 0.105, [rs, cr, ma][i % 3], k['verde'], base, i)
    for i in range(12):
        a = i * TAU / 12
        hoja((1.62 + 0.08 * math.cos(a), 0.2 + 0.06 * math.sin(a), 0.46), g.uniform(0.42, 0.6), k['verde'], (0, -0.9 + g.uniform(-0.2, 0.3), a), 0.22, 0.9)
    regalo((2.08, -0.35, 0), (0.36, 0.32, 0.24), mat('pastel', '#e9c3c6', 0.5), mat('cintar', '#a9395c', 0.35, brillo_tela=0.6), -0.3)
    taza((0.46, -0.2, 0), 0.15, k['loza'], k['cafe'])
    x0, y0 = 1.02, -0.5
    torno([(0.001, 0), (0.2, 0), (0.33, 0.035), (0.33, 0.045), (0.2, 0.014), (0.001, 0.014)], k['loza'], 72, pos=(x0, y0, 0))
    hot = mat('panq', '#c57a2c', 0.6, base2='#e6b066', grano=1.2, escala=5, relieve=0.1)
    for i in range(5):
        torno([(0.001, 0), (0.17, 0), (0.186, 0.014), (0.186, 0.026), (0.17, 0.04), (0.001, 0.042)], hot, 48, pos=(x0 + g.uniform(-0.012, 0.012), y0 + g.uniform(-0.012, 0.012), 0.014 + i * 0.042))
    miel = mat('miel', '#c8700c', 0.03, trans=0.7, ior=1.45)
    esfera(0.12, miel, 40, 0.1, pos=(x0, y0, 0.232))
    for a in (3.6, 4.6, 5.5):
        tubo([(0.11 * math.cos(a), 0.11 * math.sin(a), 0.232), (0.18 * math.cos(a), 0.18 * math.sin(a), 0.225), (0.192 * math.cos(a), 0.192 * math.sin(a), 0.17), (0.192 * math.cos(a), 0.192 * math.sin(a), 0.1)], [0.02, 0.018, 0.015, 0.02], miel, 12, pos=(x0, y0, 0))
    mora, fresa = mat('mora', '#23264f', 0.4, capa=0.2), mat('fresa', '#c20f1c', 0.28, relieve=0.4, escala=60, capa=0.5)
    for i in range(9):
        esfera(0.028, mora, 20, pos=(x0 + g.uniform(-0.08, 0.08), y0 + g.uniform(-0.08, 0.05), 0.255 + 0.02 * (i % 2)))
    for a in (0.4, 2.6, 4.9):
        torno([(0.001, 0), (0.025, 0.012), (0.044, 0.05), (0.036, 0.085), (0.001, 0.092)], fresa, 28, pos=(x0 + 0.26 * math.cos(a), y0 + 0.24 * math.sin(a), 0.03), rot=(0.5, 0.4, a))
    c0 = (0.9, 0.0, 1.15)
    alas = []
    ma1, ma2 = mat('alam', '#f08a2a', 0.5, brillo_tela=0.5, sss=0.2), mat('alan', '#2a1410', 0.6)
    for sg in (-1, 1):
        borde = [(0, 0.0), (0.05, 0.085), (0.12, 0.125), (0.165, 0.1), (0.15, 0.04), (0.105, 0.0), (0.12, -0.055), (0.085, -0.105), (0.035, -0.08)]
        for esc, m, h in ((1.0, ma2, 0), (0.8, ma1, 0.0015), (0.8, ma1, -0.0015)):
            q = [(sg * (0.012 + x * esc), y * esc + 0.004, h) for x, y in borde]
            alas.append((sg, malla(q, [tuple(range(len(q)))], m, suave=False, pos=c0)))
    cu = tubo([(0, -0.07, 0), (0, 0, 0.004), (0, 0.07, 0)], [0.005, 0.011, 0.006], ma2, 10, pos=c0)

    def aletear(f):
        from mathutils import Euler, Matrix, Vector
        base = Matrix.Translation(Vector(c0)) @ Euler((0.9, 0.25, 0.5)).to_matrix().to_4x4()
        for sg, a in alas:
            a.matrix_world = base @ Matrix.Rotation(-sg * (0.35 + 0.85 * math.sin(TAU * f)), 4, 'Y')
        cu.matrix_world = base
    secuencia('mariposa', [a for _, a in alas] + [cu], 12, aletear, 40)
    luz('SUN', (-2.2, 2.6, 3.0), 3.4, '#ffdca8', 0.03, (1, 0, 0.3))
    luz('AREA', (-2.4, 1.6, 2.4), 60, '#fff0d8', 2)
    luz('AREA', (2.8, -3, 2.6), 60, '#ffe9dc', 2.4)
    camara((0, -6, 1.45), (0, 0, 0.78), (1.1, -0.1, 0.4), f=1.7)


def padre():
    mundo('#22364a', '#120c08', 0.5)
    k = _comunes()
    hierro = mat('hierroa', '#1a1b1e', 0.42, metal=0.9, relieve=0.2, escala=30)
    caja((2.5, 1.25, 0.3), hierro, 0.03, pos=(1.45, 0.05, 0))
    brasa = brillante(mat('brasa', '#1a0a06', 0.9, relieve=0.8, escala=9, emi='#ff4a10', fuerza=5), 'fuego')
    ceniza = mat('ceniza', '#2a2725', 0.95, relieve=0.9, escala=12)
    g = random.Random(3)
    for i in range(150):
        esfera(g.uniform(0.04, 0.075), brasa if g.random() < 0.6 else ceniza, 12, 0.8, pos=(1.45 + g.uniform(-1.15, 1.15), 0.05 + g.uniform(-0.53, 0.53), 0.29 + g.uniform(0, 0.05)), rot=(g.random() * 3, g.random() * 3, 0))
    for sy in (-0.62, 0.62):
        caja((2.5, 0.05, 0.2), hierro, 0.01, pos=(1.45, 0.05 + sy, 0.28))
    for sx in (-1.23, 1.23):
        caja((0.05, 1.25, 0.2), hierro, 0.01, pos=(1.45 + sx, 0.05, 0.28))
    acero = mat('acero', '#8a8c90', 0.28, metal=1)
    for i in range(27):
        x = 0.27 + i * 0.09
        tubo([(x, -0.56, 0.47), (x, 0.66, 0.47)], 0.011, acero, 8)
    carne = mat('carne', '#4a1a0c', 0.38, base2='#8a3c1c', grano=1.4, escala=9, relieve=0.7, capa=0.35)
    marca = mat('marcas', '#140805', 0.6)

    def corte(p, a, b, h, rot):
        def f(u, w):
            an = TAU * u
            q = 1 + 0.1 * math.sin(2 * an + 0.6) + 0.06 * math.sin(3 * an)
            s = math.sin(math.pi * w) ** 0.35
            return (a * q * s * math.cos(an), b * q * s * math.sin(an), h * (0.5 - 0.5 * math.cos(math.pi * w)))
        hoja_curva(f, 48, 16, carne, pos=p, rot=(0, 0, rot))
        for j in (-0.5, 0, 0.5):
            tubo([(a * j + t * a * 0.22, t * b * 0.66, h * 1.0) for t in np.linspace(-1, 1, 8)], 0.011, marca, 8, pos=p, rot=(0, 0, rot))
    corte((0.86, -0.18, 0.48), 0.3, 0.2, 0.085, 0.2)
    corte((1.62, -0.24, 0.48), 0.29, 0.2, 0.085, -0.25)
    corte((1.3, 0.3, 0.48), 0.27, 0.18, 0.08, 0.1)
    choz = mat('chorizo', '#7a2410', 0.3, base2='#a8421c', grano=1, escala=12, relieve=0.25, capa=0.6)
    for i in range(4):
        t = np.linspace(-1, 1, 14)
        tubo([(s * 0.19, 0.03 * s * s, 0) for s in t], [0.02] + [0.047] * 12 + [0.02], choz, 16, pos=(2.12, -0.38 + i * 0.13, 0.525), rot=(0, 0, 0.12 * (-1) ** i))
    grano = mat('elote', '#f0b428', 0.3, sss=0.15, capa=0.4)
    for e, (px, py, ro) in enumerate(((0.5, 0.28, 0.5), (0.42, 0.02, 0.35))):
        for i in range(16):
            for j in range(12):
                a = j * TAU / 12
                r = 0.05 * math.sin(math.pi * (0.12 + 0.8 * i / 15)) ** 0.3
                x = (i - 7.5) * 0.026
                y, z = r * math.cos(a), r * math.sin(a)
                if z > -0.02:
                    esfera(0.0145, grano, 8, pos=(px + x * math.cos(ro) - y * math.sin(ro), py + x * math.sin(ro) + y * math.cos(ro), 0.535 + z))
    luz('AREA', (1.45, 0.05, 0.36), 34, '#ff5a18', 1.6, (1.45, 0.05, 3), 'fuego')
    luz('AREA', (3.4, -2.2, 3), 120, '#ffd6a8', 1.6)
    luz('AREA', (-2.6, 2.2, 2.8), 90, '#8fb4e0', 1.8)
    luz('AREA', (1.4, 2.8, 2.6), 60, '#ffc48a', 1.6)
    camara((0, -5.7, 2.75), (0, 0, 0.84), (1.2, -0.2, 0.5), f=2.4)


def anioNuevo():
    mundo('#1a2036', '#08070a', 0.4)
    k = _comunes()
    plano(14, 3.4, mat('laca', '#0a0a10', 0.1, capa=0.8), y=0.5)
    esp = mat('champ', '#ffc860', 0.0, trans=1, ior=1.2, emi='#ff9a20', fuerza=0.09)
    with capa('copa0'):
        copa((1.05, -0.05, 0), esp, 1.08)
    with capa('copa1'):
        copa((1.46, -0.1, 0), esp, 1.08)
    copa((0.62, 0.45, 0), esp, 1.02)
    verde = mat('vbot', '#0c2a14', 0.05, trans=0.6, capa=0.8)
    torno([(0.001, 0), (0.17, 0), (0.18, 0.02), (0.18, 0.62), (0.14, 0.82), (0.065, 1.08), (0.055, 1.3)], verde, 64, pos=(1.98, 0.3, 0))
    torno([(0.182, 0.16), (0.182, 0.5)], mat('etq', '#efe3c4', 0.5), 64, pos=(1.98, 0.3, 0))
    torno([(0.184, 0.18), (0.184, 0.2)], k['oro'], 64, pos=(1.98, 0.3, 0))
    torno([(0.184, 0.46), (0.184, 0.48)], k['oro'], 64, pos=(1.98, 0.3, 0))
    torno([(0.12, 0.9), (0.07, 1.09), (0.062, 1.3), (0.075, 1.33), (0.075, 1.4), (0.001, 1.43)], k['oro'], 48, pos=(1.98, 0.3, 0))
    g = random.Random(8)
    metal = [k['oro'], mat('oro2', '#f0d9a0', 0.15, metal=1), mat('plata', '#dfe3ea', 0.12, metal=1)]
    for i in range(150):
        o = caja((0.035, 0.022, 0.0015), metal[i % 3], 0, pos=(g.uniform(-0.8, 2.6), g.uniform(-1.0, 1.4), 0.004 + 0.01 * g.random()), rot=(g.uniform(-0.5, 0.5), g.uniform(-0.5, 0.5), g.uniform(0, 6)))
    for i, (x, y) in enumerate(((0.55, -0.55), (1.8, -0.62), (0.15, 0.1))):
        ps = [(0.07 * math.cos(t * 1.0) + t * 0.022, 0.07 * math.sin(t), 0.02 + 0.075 * (1 + math.sin(t))) for t in np.linspace(0, 24, 160)]
        def f(u, w, ps=ps):
            j = min(158, int(u * 159))
            p = ps[j]
            return (p[0] + (w - 0.5) * 0.03, p[1], p[2])
        hoja_curva(f, 160, 3, metal[i % 2], 0.002, pos=(x, y, 0), rot=(0, 0, i * 1.2))
    for p, r, m in (((1.28, -0.55, 0.09), 0.09, metal[0]), ((0.86, -0.45, 0.06), 0.06, metal[2]), ((2.2, -0.35, 0.1), 0.1, metal[1])):
        esfera(r, m, pos=p)
    luz('AREA', (3.2, -2.4, 3), 120, '#ffe0b0', 1.4)
    luz('AREA', (-2.6, 2.2, 2.6), 90, '#8aa4ff', 1.8)
    luz('AREA', (1.2, 2.8, 2.2), 110, '#ffcf8a', 1.4, (1.2, 0, 0.8))
    luz('AREA', (0.6, 2.2, 3.4), 90, '#ffd9a0', 2.4, (1.2, 0, 0.8), 'fuegos')
    camara((0, -6, 1.3), (0, 0, 0.8), (1.2, 0, 0.7), f=1.8)


def semanaSanta():
    mundo('#f0b27a', '#4a3020', 0.5)
    k = _comunes()
    _mesa('#5a3a22', '#9a6c42', 0.55, 0.05)
    barro = mat('barro', '#9a4a26', 0.6, base2='#b8683c', grano=0.8, escala=5, relieve=0.2)
    torno([(0.001, 0), (0.16, 0), (0.27, 0.16), (0.3, 0.34), (0.22, 0.54), (0.12, 0.64), (0.11, 0.74), (0.16, 0.8), (0.145, 0.8), (0.095, 0.74), (0.001, 0.6)], barro, 72, pos=(1.92, 0.35, 0))
    tubo([(0.13 + 0.19 * math.sin(t), 0, 0.56 + 0.17 * math.cos(t)) for t in np.linspace(0.1, 3.0, 20)], 0.026, barro, 12, pos=(1.92, 0.35, 0))
    torno([(0.001, 0), (0.13, 0), (0.2, 0.05), (0.3, 0.17), (0.29, 0.175), (0.19, 0.07), (0.001, 0.045)], barro, 64, pos=(1.42, -0.42, 0))
    g = random.Random(5)
    mar = mat('maran', '#d8781c', 0.4, relieve=0.2, escala=50, base2='#e8a030', grano=0.8)
    for i in range(11):
        a = i * 2.4
        esfera(0.07, mar, 24, pos=(1.42 + 0.13 * math.sqrt(i / 11) * 1.3 * math.cos(a), -0.42 + 0.16 * math.sqrt(i / 11) * math.sin(a), 0.14 + 0.075 * (1 - i / 11)))
    pan((0.92, 0.05, 0.05), (0.66, 0.32, 0.27), k['costra'], k['miga'], 0.2)
    pan((0.62, -0.28, 0.05), (0.56, 0.27, 0.23), k['costra'], k['miga'], -0.25, 3)
    caja((1.05, 0.6, 0.05), mat('tablap', '#6e421f', 0.5, base2='#9a6637', grano=1, escala=8, veta=True), 0.012, pos=(0.8, -0.12, 0), rot=(0, 0, 0.05))
    mz = mat('miel2', '#c8700c', 0.03, trans=0.8, ior=1.45)
    torno([(0.001, 0.005), (0.085, 0.005), (0.09, 0.02), (0.09, 0.16), (0.07, 0.19), (0.001, 0.17)], mz, 48, pos=(1.12, -0.62, 0))
    torno([(0.076, 0.18), (0.08, 0.2), (0.08, 0.235), (0.001, 0.24)], k['lino'], 48, pos=(1.12, -0.62, 0))
    palma = mat('palma', '#5f7a2a', 0.5, base2='#8a9a44', grano=1, escala=8)
    for s, (px, py, pz, ro) in enumerate(((0.1, 0.2, 0.02, 0.35), (2.2, -0.3, 0.02, 2.5), (1.4, 0.8, 0.02, 0.1))):
        for i in range(26):
            u = i / 25
            for sg in (-1, 1):
                hoja((px + math.cos(ro) * u * 0.95, py + math.sin(ro) * u * 0.95, pz + 0.05 * math.sin(u * 3)), 0.32 * math.sin(math.pi * (0.15 + 0.8 * u)) + 0.05, palma, (0, -0.15, ro + sg * (0.9 - 0.35 * u)), 0.09, 0.3)
    for p, h in (((0.28, 0.5, 0), 0.42), ((0.08, 0.62, 0), 0.28)):
        vela_(p, 0.07, h, k['cera'])
    luz('SUN', (-1.5, 3, 1.4), 3.2, '#ff9f52', 0.04, (1.2, 0, 0.3))
    luz('AREA', (3, -2.6, 2.6), 90, '#ffe0bd', 2)
    camara((0, -6, 1.35), (0, 0, 0.8), (1.1, -0.1, 0.3), f=1.7)


def verano():
    opciones['vidrio_hueco'] = False
    mundo('#a9dcf0', '#e6cfa0', 0.75)
    k = _comunes()
    _mesa('#a88a66', '#d8bf9a', 0.55, 0.05)
    vid = mat('vidrio', '#ffffff', 0.0, trans=1, ior=1.47)
    lim, pl, bl = mat('casl', '#4f9a1c', 0.35), mat('pull', '#b7d84a', 0.12, trans=0.35, sss=0.2, capa=0.6), mat('blc', '#eef2d6', 0.5)
    nar, pn = mat('casn', '#f08412', 0.4), mat('puln', '#ff9a1e', 0.12, trans=0.3, sss=0.2, capa=0.6)
    g = random.Random(4)

    def vaso(p, liq, h=0.74, r=0.17):
        # La bebida toca la pared: así el líquido se ve lleno y sin reflejos negros
        top = h * 0.86
        torno([(0.001, 0.03), (r * 0.85, 0.03), (r * 0.985, top), (0.001, top)], liq, 64, pos=p)
        torno([(r * 0.988, top), (r, h), (r * 0.965, h), (r * 0.955, top)], vid, 64, pos=p)
        torno([(0.001, 0), (r * 0.86, 0), (r * 0.862, 0.028), (0.001, 0.028)], vid, 64, pos=p)
        for i in range(4):
            a = i * 1.6 + p[0]
            hielo((p[0] + 0.07 * math.cos(a), p[1] + 0.07 * math.sin(a), top - 0.05 + 0.02 * i), 0.1, (g.random(), g.random(), g.random() * 3))
    vaso((0.72, 0.0, 0), mat('mar', '#ff8a2a', 0.04, trans=0.35, ior=1.2, sss=0.3, capa=1, emi='#ff6a08', fuerza=0.22))
    vaso((1.2, -0.12, 0), mat('men', '#cfeaa0', 0.04, trans=0.35, ior=1.2, sss=0.3, capa=1, emi='#9ad048', fuerza=0.22))
    vaso((1.66, 0.14, 0), mat('fres', '#f0405a', 0.04, trans=0.35, ior=1.2, sss=0.3, capa=1, emi='#e81c3c', fuerza=0.22))
    rodaja((0.86, -0.06, 0.72), 0.12, nar, pn, bl, (1.4, 0.2, 0.3))
    rodaja((1.34, -0.2, 0.72), 0.105, lim, pl, bl, (1.4, 0.1, 0.2))
    for x, c in ((0.66, '#f4f0e4'), (1.14, '#2f9a8a'), (1.6, '#f4f0e4')):
        tubo([(x, 0.02, 0.1), (x - 0.12, 0.05, 1.02)], 0.014, mat('paj' + c, c, 0.4), 12)
    for i in range(7):
        hoja((1.2 + g.uniform(-0.06, 0.06), -0.12, 0.62), 0.14, mat('menta', '#2f8a34', 0.45, relieve=0.4, escala=30), (0, -0.7, i * 0.9), 0.7, 0.4)
    esfera(0.12, nar, 36, pos=(2.08, -0.28, 0.12))
    rodaja((1.86, -0.52, 0.02), 0.125, nar, pn, bl, (0.12, 0, 0.4))
    rodaja((0.44, -0.46, 0.02), 0.095, lim, pl, bl, (0.1, 0.05, 1))
    esfera(0.085, lim, 30, pos=(0.24, -0.25, 0.085))
    for i in range(9):
        hielo((g.uniform(0.7, 1.7), g.uniform(-0.85, -0.55), 0.01), g.uniform(0.07, 0.1), (0, 0, g.random() * 3))
    coco = mat('coco', '#4a2c16', 0.9, relieve=1, escala=26)
    o = esfera(0.2, coco, 48, pos=(2.12, 0.35, 0.19))
    luz('SUN', (-2.4, 1.2, 3.4), 4.2, '#fff0d0', 0.02, (1, 0, 0.2))
    luz('AREA', (2.8, -3, 2.4), 60, '#fff4e4', 2.4)
    camara((0, -6, 1.2), (0, 0, 0.8), (1.1, -0.05, 0.5), f=1.7)


def futbol():
    mundo('#223a5a', '#08140a', 0.5)
    k = _comunes()
    plano(16, 5, mat('tierra', '#0c1f0a', 0.9), y=1.2)
    g = np.random.default_rng(3)
    v, c = [], []
    for _ in range(90000):
        y = g.uniform(-1.6, 3.4)
        x = g.uniform(-3.4, 4.2)
        h = g.uniform(0.05, 0.12)
        a = g.uniform(0, TAU)
        dx, dy = math.cos(a) * 0.004, math.sin(a) * 0.004
        t = g.normal(size=2) * 0.028
        i = len(v)
        v += [(x - dx, y - dy, 0), (x + dx, y + dy, 0), (x + dx * 0.7 + t[0] * 0.4, y + dy * 0.7 + t[1] * 0.4, h * 0.6), (x - dx * 0.7 + t[0] * 0.4, y - dy * 0.7 + t[1] * 0.4, h * 0.6), (x + t[0], y + t[1], h)]
        c += [(i, i + 1, i + 2, i + 3), (i + 3, i + 2, i + 4)]
    malla(v, c, mat('cesped', '#1f6a1e', 0.5, base2='#4c9a2c', grano=1, escala=3, sss=0.1), suave=False)
    # Línea de cal
    for i in range(1500):
        pass
    fi = (1 + 5 ** 0.5) / 2
    ico = np.array([(0, s, t * fi) for s in (-1, 1) for t in (-1, 1)] + [(s, t * fi, 0) for s in (-1, 1) for t in (-1, 1)] + [(t * fi, 0, s) for s in (-1, 1) for t in (-1, 1)], float)
    ico /= np.linalg.norm(ico, axis=1)[:, None]
    dod = []
    for i in range(12):
        for j in range(i):
            for l in range(j):
                m = ico[i] + ico[j] + ico[l]
                if np.dot(ico[i], ico[j]) > 0.4 and np.dot(ico[i], ico[l]) > 0.4 and np.dot(ico[j], ico[l]) > 0.4:
                    dod.append(m / np.linalg.norm(m))
    cen = np.vstack([ico, dod])
    peso = np.array([0.0] * 12 + [0.055] * 20)
    U_, V_ = 420, 210
    vs, cs, tipo = [], [], []
    R = 0.4
    for i in range(V_ + 1):
        t = math.pi * i / V_
        for j in range(U_):
            a = TAU * j / U_
            d = np.array([math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t)])
            q = np.sort(np.arccos(np.clip(cen @ d, -1, 1)) - peso)
            sur = min(1, (q[1] - q[0]) / 0.045)
            vs.append(tuple(d * R * (0.972 + 0.028 * sur ** 0.5)))
    for i in range(V_):
        for j in range(U_):
            q = (j + 1) % U_
            cs.append((i * U_ + j, (i + 1) * U_ + j, (i + 1) * U_ + q, i * U_ + q))
            d = np.array(vs[i * U_ + j])
            d = d / np.linalg.norm(d)
            e = np.arccos(np.clip(cen @ d, -1, 1)) - peso
            tipo.append(1 if int(np.argmin(e)) < 12 else 0)
    o = malla(vs, cs, mat('cuero', '#f2f0ea', 0.3, relieve=0.12, escala=70, capa=0.35), pos=(1.3, 0, R + 0.03), rot=(0.35, 0.25, 0.6))
    o.data.materials.append(mat('cueron', '#101216', 0.3, relieve=0.12, escala=70, capa=0.35))
    o.data.polygons.foreach_set('material_index', tipo)
    secuencia('bola', [o], 80, lambda f: girar([o], (1.3, 0, R + 0.03), (0.94, 0.25, 0.22), -f * TAU), 30)
    luz('AREA', (-2.6, 3.4, 3.2), 260, '#dcebff', 1.2, (1.3, 0, 0.4))
    luz('AREA', (4.2, 3.0, 3.2), 260, '#dcebff', 1.2, (1.3, 0, 0.4))
    luz('AREA', (2.6, -3.4, 2.6), 110, '#fff2dc', 2)
    camara((0, -6, 0.62), (0, 0, 0.72), (1.3, -0.3, 0.4), f=1.5)


def blackFriday():
    mundo('#15130f', '#050505', 0.35)
    k = _comunes()
    plano(14, 3.4, mat('espejo', '#060607', 0.08, capa=1), y=0.5)
    np_, sat = mat('papeln', '#0a0a0c', 0.34, capa=0.5), mat('cintao', '#c9973a', 0.2, metal=0.9)
    regalo((0.78, 0.1, 0), (0.56, 0.5, 0.42), np_, sat, 0.35)
    regalo((1.34, -0.35, 0), (0.44, 0.38, 0.3), mat('papelo', '#b98a35', 0.28, metal=0.85), mat('cintan', '#0b0b0d', 0.3, capa=0.4), -0.3)
    regalo((0.42, -0.5, 0), (0.28, 0.26, 0.2), np_, sat, 0.6)

    def bolsa(p, w, d, h, m, cord, rot):
        v = [(sx * w / 2 * (1 if z == 0 else 1.02), sy * d / 2, z * h) for z in (0, 1) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        o = malla(v, [(0, 3, 2, 1), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, suave=False, pos=p, rot=(0, 0, rot))
        s = o.modifiers.new('g', 'SOLIDIFY')
        s.thickness = 0.008
        for sy in (-1, 1):
            tubo([(w * 0.2 * math.cos(t), sy * d / 2, h * 0.94 + h * 0.3 * math.sin(t)) for t in np.linspace(0, math.pi, 24)], 0.011, cord, 10, pos=p, rot=(0, 0, rot))
        caja((w * 0.34, 0.004, w * 0.34), cord, 0.001, pos=(p[0] + math.sin(rot) * d * 0.51, p[1] - math.cos(rot) * d * 0.51, p[2] + h * 0.33), rot=(0, 0, rot))
    bolsa((1.42, 0.45, 0), 0.62, 0.3, 0.86, np_, k['oro'], 0.12)
    bolsa((2.0, 0.15, 0), 0.5, 0.26, 0.68, mat('papelm', '#1a1712', 0.5), k['oro'], -0.25)
    c0 = (0.98, 0.3, 1.12)
    antes = set(bpy.data.objects.keys())
    oro2 = mat('oropulido', '#e0a840', 0.12, metal=1)
    tubo([(-0.17, 0, -0.24), (0.17, 0, 0.24)], 0.034, oro2, 24, pos=c0)
    for sx in (-1, 1):
        tubo([(sx * -0.14 + 0.088 * math.cos(t), 0, sx * 0.14 + 0.105 * math.sin(t)) for t in np.linspace(0, TAU, 41)], 0.032, oro2, 20, pos=c0)
    pct = [o for o in bpy.data.objects if o.name not in antes]
    secuencia('porciento', pct, 120, lambda f: girar(pct, c0, (0, 0, 1), f * TAU), 36)
    for p, r, m in (((1.86, -0.5, 0.11), 0.11, k['oro']), ((1.0, -0.66, 0.06), 0.06, k['oro']), ((2.14, -0.36, 0.07), 0.07, np_)):
        esfera(r, m, pos=p)
    luz('AREA', (3.2, -2.2, 3), 130, '#ffe2b0', 1.2)
    luz('AREA', (-2.2, 2.4, 2.4), 110, '#ffcf8a', 1.2)
    luz('AREA', (1.4, 2.8, 2.6), 120, '#ffd9a0', 1.6)
    luz('AREA', (-1.0, -2.6, 3.2), 200, '#fff0d8', 0.7, (1.2, 0, 0.4), 'barrido')
    camara((0, -6, 1.3), (0, 0, 0.8), (1.1, -0.1, 0.4), f=1.8)


def clases():
    mundo('#c9d8e0', '#8a6c4a', 0.5)
    k = _comunes()
    _mesa('#8a5e36', '#c08f5c', 0.4, 0.2)
    tela, tela2 = mat('lona', '#1f4e6b', 0.8, base2='#2a6486', grano=0.5, escala=90, relieve=0.5, brillo_tela=0.4), mat('lona2', '#d99a2b', 0.8, relieve=0.5, escala=90, brillo_tela=0.4)
    cuero = mat('cuerom', '#6a3c1c', 0.5, relieve=0.3, escala=30)
    x, y = 1.78, 0.35
    for dim, p, b, m in (((0.86, 0.46, 1.12), (x, y, 0), 0.2, tela), ((0.66, 0.2, 0.5), (x, y - 0.3, 0.08), 0.08, tela2), ((0.7, 0.14, 0.22), (x, y - 0.25, 0.68), 0.06, tela)):
        o = caja(dim, m, b, pos=p)
        o.modifiers['b'].segments = 8
    for q in (-0.17, 0.17):
        caja((0.05, 0.02, 0.3), cuero, 0.006, pos=(x + q, y - 0.41, 0.36))
        caja((0.075, 0.012, 0.05), k['oro'], 0.006, pos=(x + q, y - 0.42, 0.4))
    tubo([(x + 0.13 * math.cos(t), y, 1.08 + 0.15 * math.sin(t)) for t in np.linspace(0, math.pi, 20)], 0.025, cuero, 10)
    tubo([(x - 0.3 + 0.6 * t, y - 0.325, 0.72) for t in np.linspace(0, 1, 8)], 0.008, k['oro'], 8)
    libros = ['#a8322c', '#e6dcc6', '#2f6d5a', '#d8a13a']
    z = 0
    for i, c in enumerate(libros):
        w = 0.66 - 0.04 * i
        ro = (-0.1, 0.08, -0.04, 0.14)[i]
        caja((w, 0.46, 0.012), mat('tapa' + c, c, 0.5), 0.003, pos=(0.92, 0.05, z), rot=(0, 0, ro))
        caja((w - 0.03, 0.44, 0.055), mat('hojas', '#f4efe2', 0.9, relieve=0.4, escala=80), 0.002, pos=(0.925, 0.05, z + 0.012), rot=(0, 0, ro))
        caja((w, 0.46, 0.012), mat('tapa' + c, c, 0.5), 0.003, pos=(0.92, 0.05, z + 0.067), rot=(0, 0, ro))
        z += 0.079
    mz, r = mat('manzana', '#b0141a', 0.22, base2='#d8482a', grano=1, escala=4, capa=0.7), 0.13
    torno([(max(0.001, r * math.sin(math.pi * t) ** 0.8 * (1 + 0.08 * (t > 0.5))), z + r * (0.88 - 0.95 * math.cos(math.pi * t)) - (0.03 if t > 0.96 else 0)) for t in np.linspace(0, 1, 40)], mz, 56, pos=(0.9, 0.02, 0))
    tubo([(0, 0, z + 0.2), (0.01, 0, z + 0.26), (0.03, 0, z + 0.3)], 0.007, cuero, 8, pos=(0.9, 0.02, 0))
    hoja((0.92, 0.02, z + 0.27), 0.12, k['verde'], (0, -0.4, 0.3))
    torno([(0.001, 0), (0.115, 0), (0.12, 0.01), (0.12, 0.3), (0.108, 0.3), (0.108, 0.02), (0.001, 0.02)], mat('vasol', '#e9e4d6', 0.3, capa=0.5), 48, pos=(0.36, 0.2, 0))
    g = random.Random(3)
    cols = ['#d8352a', '#e8a21c', '#2f7d4a', '#1f5fa8', '#7a3f8a', '#e8e0cc', '#e06a2c']

    def lapiz(p0, d, c, l=0.52):
        d = np.array(d) / np.linalg.norm(d)
        p0 = np.array(p0)
        tubo([p0, p0 + d * l * 0.86], 0.017, mat('lp' + c, c, 0.3, capa=0.5), 6)
        tubo([p0 + d * l * 0.86, p0 + d * l * 0.97], [0.017, 0.005], mat('maderal', '#d9b07a', 0.7), 12)
        tubo([p0 + d * l * 0.965, p0 + d * l], [0.0055, 0.001], mat('mina' + c, c, 0.4), 8)
    for i in range(9):
        a = i * TAU / 9
        lapiz((0.36 - 0.05 * math.cos(a), 0.2 - 0.05 * math.sin(a), 0.03), (0.16 * math.cos(a), 0.12 * math.sin(a), 1), cols[i % 7], g.uniform(0.5, 0.6))
    for i in range(4):
        lapiz((0.5 + i * 0.07, -0.72 + 0.03 * i, 0.018), (1, 0.25 + 0.12 * i, 0), cols[(i * 2 + 1) % 7])
    caja((0.5, 0.36, 0.2), mat('lonch', '#e8e2d4', 0.35, capa=0.4), 0.05, pos=(1.36, -0.55, 0), rot=(0, 0, -0.2))
    caja((0.51, 0.37, 0.03), mat('loncht', '#2f8a7a', 0.35, capa=0.4), 0.014, pos=(1.36, -0.55, 0.13), rot=(0, 0, -0.2))
    nar = mat('naranja', '#e8730c', 0.38, relieve=0.25, escala=60)
    esfera(0.1, nar, 32, pos=(1.98, -0.5, 0.1))
    c0 = (0.9, 0.2, 1.2)
    av = malla([(0.26, 0, 0), (-0.2, 0.15, 0.035), (-0.2, 0.022, 0.012), (-0.2, 0, -0.075), (-0.2, -0.022, 0.012), (-0.2, -0.15, 0.035)], [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 5)], mat('papelav', '#f6f2e8', 0.6), pos=c0, suave=False)
    av.modifiers.new('g', 'SOLIDIFY').thickness = 0.003

    def vuelo(f):
        from mathutils import Euler, Matrix, Vector
        a = TAU * f
        av.matrix_world = Matrix.Translation(Vector(c0)) @ Euler((0.55 + 0.45 * math.sin(a), -0.16 + 0.24 * math.cos(a), 0.12 + 0.3 * math.sin(a + 0.6)), 'ZYX').to_matrix().to_4x4()
    secuencia('avion', [av], 48, vuelo, 28)
    luz('SUN', (-2.6, 1.0, 2.6), 3.0, '#ffe2b4', 0.03, (1, 0, 0.3))
    luz('AREA', (2.8, -3, 2.6), 80, '#fff0de', 2.2)
    luz('AREA', (-2.4, 1.8, 2.4), 60, '#dcecff', 2)
    camara((0, -6, 1.3), (0, 0, 0.8), (1.2, 0, 0.4), f=1.6)


def nino():
    mundo('#c8d8ee', '#b89ac0', 0.6)
    k = _comunes()
    plano(14, 3.4, mat('mesap', '#e6dccf', 0.35, capa=0.3), y=0.5)
    cols = ['#d9485a', '#f0b43c', '#2f9a9a', '#5a78c8', '#f2ece0', '#e88a5a']
    gl = [mat(f'gl{i}', c, 0.16, trans=0.12, sss=0.15, capa=1) for i, c in enumerate(cols)]
    hilo = mat('hilo', '#e8e4dc', 0.6)
    for n, (p, r, i) in enumerate((((1.2, 1.0, 1.4), 0.32, 0), ((1.72, 1.3, 1.55), 0.34, 2), ((2.2, 0.9, 1.25), 0.31, 1), ((0.72, 1.4, 1.35), 0.28, 3), ((1.5, 0.8, 0.95), 0.25, 4), ((2.0, 1.6, 0.95), 0.27, 5))):
        with capa(f'globo{n}'):
            globo(p, r, gl[i], hilo, 1.3)
    vid = mat('vidrio', '#ffffff', 0.0, trans=1, ior=1.47)
    g = random.Random(4)
    for (x, y, r, h, tip) in ((0.86, -0.02, 0.2, 0.46, 0), (1.36, -0.22, 0.17, 0.36, 1)):
        torno([(0.001, 0), (r, 0), (r * 1.02, 0.03), (r * 1.02, h * 0.85), (r * 0.82, h), (r * 0.78, h), (r * 0.97, h * 0.85), (r * 0.97, 0.03), (0.001, 0.025)], vid, 64, pos=(x, y, 0))
        torno([(r * 0.86, h - 0.01), (r * 0.9, h), (r * 0.9, h + 0.05), (r * 0.3, h + 0.09), (0.001, h + 0.09)], k['oro'], 48, pos=(x, y, 0))
        esfera(r * 0.16, k['oro'], 24, pos=(x, y, h + 0.11))
        n = 0
        zz = 0.06
        while zz < h * 0.78:
            for _ in range(11):
                a, q = g.random() * TAU, math.sqrt(g.random()) * r * 0.76
                cm = mat(f'dul{n % 6}', cols[n % 6], 0.18, capa=0.8, sss=0.1)
                pos = (x + q * math.cos(a), y + q * math.sin(a), zz + g.uniform(-0.01, 0.01))
                if tip:
                    caja((0.055, 0.055, 0.05), cm, 0.014, pos=pos, rot=(g.random() * 3, g.random() * 3, 0))
                else:
                    esfera(0.036, cm, 18, pos=pos)
                n += 1
            zz += 0.05
    def paleta(p, r, c1, c2, inc):
        tubo([(0, 0, -0.55), (0, 0, 0)], 0.012, k['loza'], 10, pos=p, rot=(0, inc, 0))
        for s, c in ((0, c1), (0.5, c2)):
            ps = []
            for t in np.linspace(0.02, 1, 90):
                a = TAU * (t * 2.6 + s)
                ps.append((r * 0.9 * t * math.cos(a), 0, r * 0.9 * t * math.sin(a)))
            tubo(ps, [r * 0.105] * 90, mat('pal' + c, c, 0.12, capa=1, sss=0.2), 14, pos=(p[0] + math.sin(inc) * r * 0.8, p[1], p[2] + r * 0.8), rot=(0, inc, 0))
    with capa('paleta1'):
        paleta((0.2, 0.3, 0.5), 0.14, '#2f9a9a', '#f6efe2', 0.1)
    with capa('paleta0'):
        paleta((0.42, 0.1, 0.55), 0.17, '#d9485a', '#f6efe2', -0.12)
    regalo((1.9, -0.15, 0), (0.44, 0.4, 0.34), mat('papa', '#2f7f8a', 0.4, capa=0.3), mat('cia', '#f0c060', 0.3, brillo_tela=0.5), -0.25)
    for i in range(70):
        caja((0.04, 0.022, 0.0015), mat(f'cf{i % 6}', cols[i % 6], 0.35, capa=0.4), 0, pos=(g.uniform(-0.8, 2.5), g.uniform(-0.95, 0.4), 0.004), rot=(g.uniform(-0.4, 0.4), g.uniform(-0.4, 0.4), g.random() * 6))
    luz('AREA', (-2.4, -1.5, 3.2), 150, '#fff0dc', 1.8)
    luz('AREA', (3, -2.6, 2.8), 90, '#ffe2e2', 2)
    luz('AREA', (1.4, 2.8, 2.8), 90, '#ffe9c8', 2)
    camara((0, -6, 1.3), (0, 0, 0.84), (1.1, -0.05, 0.4), f=1.7)


def lluvia():
    mundo('#6a8294', '#1a1512', 0.45)
    k = _comunes()
    _mesa('#3a2415', '#74482a', 0.35, 0.25)
    marco = mat('marco', '#2a1a10', 0.5, base2='#4a2f1c', grano=1, escala=8, veta=True)
    caja((9, 0.14, 0.1), marco, 0.01, pos=(0, 0.95, 0))
    caja((0.09, 0.1, 3), marco, 0.01, pos=(2.32, 0.98, 0))
    taza((1.12, -0.22, 0), 0.2, mat('ceram', '#d9cbb2', 0.3, base2='#b8a486', grano=0.7, escala=6, capa=0.5), k['cafe'])
    canasta = mat('mimbre', '#9a6a34', 0.7, base2='#6e4720', grano=1, escala=20)
    for h in range(7):
        r = 0.3 + 0.012 * h
        tubo([(1.78 + (r + 0.008 * math.sin(26 * t + h * math.pi)) * math.cos(t), 0.2 + (r * 0.8 + 0.008 * math.sin(26 * t + h * math.pi)) * math.sin(t), 0.02 + h * 0.031) for t in np.linspace(0, TAU, 160)], 0.017, canasta, 8)
    pan((1.72, 0.1, 0.15), (0.5, 0.23, 0.23), k['costra'], k['miga'], 0.5)
    pan((1.86, 0.3, 0.17), (0.5, 0.23, 0.23), k['costra'], k['miga'], 0.2)
    caja((0.72, 0.38, 0.035), mat('tablap', '#6e421f', 0.5, base2='#9a6637', grano=1, escala=8, veta=True), 0.012, pos=(1.82, -0.52, 0), rot=(0, 0, -0.1))
    for i in range(3):
        torno([(0.001, 0), (0.1, 0), (0.115, 0.02), (0.115, 0.04), (0.1, 0.055), (0.001, 0.055)], k['costra'], 40, pos=(1.62 + i * 0.1, -0.52 + 0.02 * i, 0.1), rot=(1.25, 0, 1.45))
    torno([(0.12, 0.0), (0.001, 0.0)], k['miga'], 40, pos=(2.02, -0.5, 0.04))
    vela_((0.58, 0.3, 0), 0.08, 0.3, k['cera'])
    vela_((0.36, 0.55, 0), 0.07, 0.2, k['cera'])
    g = random.Random(7)
    grano_ = mat('granoc', '#2a1208', 0.35, capa=0.3)
    for i in range(34):
        esfera(0.02, grano_, 12, 0.7, pos=(0.8 + g.gauss(0, 0.13), -0.62 + g.gauss(0, 0.07), 0.013), rot=(0, 0, g.random() * 6), esc=(1.4, 1, 1))
    luz('AREA', (-1.6, 3.0, 2.6), 170, '#a9c8dc', 2.4)
    luz('AREA', (3, -2.4, 2.8), 100, '#ffd0a0', 1.6)
    camara((0, -6, 1.3), (0, 0, 0.8), (1.2, -0.1, 0.3), f=1.7)


ESCENAS = dict(clasico=clasico, navidad=navidad, halloween=halloween, patrias=patrias, amor=amor, madre=madre, padre=padre,
               verano=verano, futbol=futbol, clases=clases,
               nino=nino, lluvia=lluvia, **{'anio-nuevo': anioNuevo, 'semana-santa': semanaSanta, 'black-friday': blackFriday})
