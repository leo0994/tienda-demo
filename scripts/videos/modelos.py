"""Objetos que se repiten entre temas: árbol, regalos, velas, copas, flores…"""
from taller import *


def pino(pos, alto, m, niveles=30, radio=0.62, semilla=1):
    r = np.random.default_rng(semilla)
    v, c = [], []

    def aguja(p, d, l, g):
        d = d / np.linalg.norm(d)
        a = np.cross(d, r.normal(size=3))
        a = a / np.linalg.norm(a) * g
        i = len(v)
        v.extend([p - a, p + a, p + d * l])
        c.append((i, i + 1, i + 2))

    puntas = []
    for k in range(niveles):
        h = k / (niveles - 1)
        z = alto * (0.08 + 0.9 * h)
        R = radio * alto / 1.9 * (1 - h) ** 0.9 + 0.03
        for b in range(int(15 - 7 * h)):
            a = TAU * r.random()
            l = R * r.uniform(0.78, 1.08)
            dir_ = np.array([math.cos(a), math.sin(a), 0])
            caida = r.uniform(0.18, 0.34)
            for s in np.linspace(0.12, 1, int(10 + 26 * l / 0.6)):
                p = np.array([0, 0, z]) + dir_ * l * s + np.array([0, 0, -caida * l * s ** 1.6 + 0.05 * s])
                for _ in range(9):
                    d = dir_ * 0.75 + r.normal(size=3) * 0.62 + np.array([0, 0, 0.12])
                    aguja(p, d, r.uniform(0.045, 0.085), 0.0032)
            puntas.append((np.array([0, 0, z]) + dir_ * l * 0.97 + np.array([0, 0, -caida * l + 0.03]), a, h))
    o = malla(v, c, m, pos=pos, suave=False, nombre='pino')
    tubo([(0, 0, 0), (0, 0, alto * 0.95)], [0.05, 0.01], mat('tronco', '#3a2415', 0.8), pos=pos)
    return o, [(p + np.array(pos), a, h) for p, a, h in puntas]


def lazo(pos, tam, m, rot=0):
    """Moño: dos lazadas y dos puntas de cinta."""
    for s in (1, -1):
        def f(u, w, s=s):
            t = u * math.pi
            r = math.sin(t) ** 0.8
            return (s * tam * 0.62 * math.sin(t / 2 * 1.0) * (1.1 - 0.5 * u) * (1 if u < 0.98 else 0.5), (w - 0.5) * tam * (0.22 + 0.3 * r), tam * 0.42 * math.sin(t * 0.999) * (1 if u < 0.5 else 0.75) + 0.004)
        o = hoja_curva(f, 28, 6, m, 0.006, pos=pos, rot=(0, 0, rot))
        def g(u, w, s=s):
            return (s * tam * 0.75 * u, (w - 0.5) * tam * 0.24 - tam * 0.35 * u, tam * 0.08 * math.sin(u * 5) + 0.006)
        hoja_curva(g, 18, 4, m, 0.005, pos=pos, rot=(0, 0, rot))
    esfera(tam * 0.14, m, 20, 0.8, pos=(pos[0], pos[1], pos[2] + tam * 0.1))


def regalo(pos, dim, papel, cinta, rot=0, mono=True):
    x, y, z = dim
    caja((x, y, z * 0.8), papel, 0.012, pos=pos, rot=(0, 0, rot))
    t = z * 0.24
    caja((x * 1.06, y * 1.06, t), papel, 0.014, pos=(pos[0], pos[1], pos[2] + z * 0.78), rot=(0, 0, rot))
    a = min(x, y) * 0.17
    for dx, dy in ((a, y * 1.006), (x * 1.006, a)):
        caja((dx, dy, z * 0.8), cinta, 0.003, pos=pos, rot=(0, 0, rot))
    for dx, dy in ((a, y * 1.068), (x * 1.068, a)):
        caja((dx, dy, t + 0.006), cinta, 0.003, pos=(pos[0], pos[1], pos[2] + z * 0.779), rot=(0, 0, rot))
    if mono:
        lazo((pos[0], pos[1], pos[2] + z * 1.03), min(x, y) * 0.62, cinta, rot + 0.5)


def bola_navidad(pos, r, m, oro):
    esfera(r, m, pos=pos)
    torno([(0.001, r * 1.18), (r * 0.24, r * 1.18), (r * 0.26, r * 0.95)], oro, 20, pos=pos)
    tubo([(r * 0.12 * math.cos(t), 0, r * 1.25 + r * 0.14 * math.sin(t)) for t in np.linspace(0, TAU, 16)], r * 0.03, oro, 6, pos=pos)


def vela_(pos, r, h, cera, grupo='vela', llama=True):
    torno([(0.001, 0), (r, 0), (r, h * 0.97), (r * 0.94, h), (r * 0.75, h * 0.965), (0.001, h * 0.95)], cera, 48, pos=pos)
    tubo([(0, 0, h * 0.94), (0.003, 0, h + 0.03)], 0.004, mat('pabilo', '#1a1008', 0.9), 6, pos=pos)
    if llama:
        ll = brillante(mat('llama', '#ffb050', emi='#ffa040', fuerza=26), grupo) if 'llama' not in bpy.data.materials else bpy.data.materials['llama']
        k = r * 0.55
        torno([(0.0005, 0), (k * 0.34, k * 0.3), (k * 0.42, k * 0.8), (k * 0.22, k * 1.8), (0.0005, k * 2.9)], ll, 20, pos=(pos[0], pos[1], pos[2] + h + 0.02))
        luz('POINT', (pos[0], pos[1] - 0.02, pos[2] + h + 0.09), 2.2, '#ff9a3c', 0.03, grupo=grupo)


def copa(pos, liquido, esc=1, rot=(0, 0, 0), nivel=0.7, tipo='flauta'):
    vid = mat('vidrio', '#ffffff', 0.0, trans=1, ior=1.47)
    # Tallo y pie dorados: el vidrio claro desaparece contra fondos oscuros
    pie = mat('orotallo', '#e2b45c', 0.3, metal=0.7, emi='#d99a3c', fuerza=0.16)
    if tipo == 'flauta':
        torno([(0.001, 0.004), (0.172, 0.003), (0.172, 0.011), (0.032, 0.033), (0.0165, 0.08), (0.0165, 0.42), (0.033, 0.472), (0.001, 0.474)], pie, 48, pos=pos, rot=rot, esc=esc)
        ext = [(0.001, 0), (0.17, 0.0), (0.17, 0.008), (0.03, 0.03), (0.014, 0.08), (0.014, 0.42), (0.03, 0.47), (0.085, 0.58), (0.108, 0.78), (0.1, 1.05), (0.092, 1.16)]
        interior = [(0.086, 1.16), (0.094, 1.05), (0.102, 0.78), (0.079, 0.585), (0.024, 0.49), (0.001, 0.48)]
    else:
        ext = [(0.001, 0), (0.17, 0), (0.17, 0.008), (0.03, 0.03), (0.014, 0.08), (0.014, 0.38), (0.05, 0.43), (0.15, 0.55), (0.185, 0.7), (0.17, 0.88), (0.145, 1.0)]
        interior = [(0.139, 1.0), (0.164, 0.88), (0.179, 0.7), (0.144, 0.555), (0.045, 0.445), (0.001, 0.435)]
    torno(ext + interior, vid, 64, pos=pos, rot=rot, esc=esc)
    if liquido:
        top = interior[0][1] - (interior[0][1] - interior[-1][1]) * (1 - nivel)
        pts = [(r * 0.985, z) for r, z in reversed(interior) if z < top]
        zs, rs = zip(*[(z, r) for r, z in reversed(interior)])
        torno([(0.001, pts[0][1])] + pts[1:] + [(float(np.interp(top, zs, rs)) * 0.985, top), (0.001, top)], liquido, 64, pos=pos, rot=rot, esc=esc)


def rosa(pos, r, m, rot=(0, 0, 0), abierta=1.0, semilla=0):
    g = random.Random(semilla)
    n = 30
    for i in range(n):
        t = i / (n - 1)
        fi = (0.05 + 1.12 * t ** 1.25) * abierta
        giro = i * 2.39996
        alto = r * (0.95 + 0.25 * t) * g.uniform(0.94, 1.06)
        medio = 1.5 - 0.72 * t
        r0 = r * (0.05 + 0.2 * t)
        rizo = r * 0.2 * t * g.uniform(0.6, 1.3)

        def f(u, w, fi=fi, giro=giro, alto=alto, medio=medio, r0=r0, rizo=rizo, t=t):
            a = giro + (u - 0.5) * 2 * medio * (0.55 + 0.45 * math.sin(math.pi * min(1, w * 0.9 + 0.12)))
            borde = 1 - 0.1 * abs(2 * u - 1) ** 3
            rad = r0 * (0.4 + 0.6 * w ** 0.5) + alto * w * math.sin(fi) * 0.75 + rizo * w ** 5
            z = alto * w * borde * math.cos(fi * 0.82) - rizo * 0.75 * w ** 6
            return (rad * math.cos(a), rad * math.sin(a), z)
        hoja_curva(f, 14, 11, m, r * 0.012, pos=pos, rot=rot)


def hoja(pos, largo, m, rot=(0, 0, 0), ancho=0.4, doble=0.5):
    def f(u, w):
        a = largo * ancho * math.sin(math.pi * u ** 0.8) * (w - 0.5)
        return (largo * u, a, abs(w - 0.5) * largo * 0.14 + doble * largo * 0.25 * math.sin(u * 2.4))
    hoja_curva(f, 18, 7, m, 0.004, pos=pos, rot=rot)


def petalo(pos, r, m, rot):
    hoja_curva(lambda u, w: (r * (u - 0.5) * 1.3, r * math.sin(math.pi * min(1, u * 0.93 + 0.05)) ** 0.6 * (w - 0.5), r * 0.5 * ((u - 0.5) ** 2 + (w - 0.5) ** 2)), 12, 9, m, r * 0.012, pos=pos, rot=rot)


def tulipan(pos, r, m, verde, base, semilla=0):
    g = random.Random(semilla)
    p1 = np.array(pos)
    p0 = np.array(base)
    med = (p0 + p1) / 2 + np.array([(p1[0] - p0[0]) * -0.15, 0, 0.05])
    ts = np.linspace(0, 1, 16)
    tubo([(1 - t) ** 2 * p0 + 2 * t * (1 - t) * med + t * t * p1 for t in ts], r * 0.11, verde, 8)
    inc = (p1[0] - p0[0]) * 0.7
    for i in range(6):
        c = 0 if i % 2 else 1

        def f(u, w, c=c, a0=i * TAU / 6 + g.uniform(-0.1, 0.1)):
            a = a0 + (u - 0.5) * 1.5 * math.sin(math.pi * min(0.97, w * 0.8 + 0.16))
            rad = r * (0.5 + 0.06 * c) * math.sin(math.pi * (0.1 + 0.62 * w)) + 0.05 * r * w ** 4
            return (rad * math.cos(a), rad * math.sin(a), r * 1.5 * w * (1 - 0.12 * abs(2 * u - 1) ** 2))
        hoja_curva(f, 10, 12, m, r * 0.02, pos=pos, rot=(0, inc, 0))


def calabaza(pos, r, m, tallo, tallada=True, grupo='vela', rot=0.0, fuerza=9):
    perfil = [(max(0.001, r * 1.08 * math.sin(math.pi * t) ** 0.72), r * (0.8 - 0.78 * math.cos(math.pi * t)) + (0.0 if 0.08 < t < 0.92 else (-r * 0.1 if t >= 0.92 else r * 0.07))) for t in np.linspace(0, 1, 40)]
    o = torno(perfil, m, 160, gajos=11, hondo=0.085, pos=pos, rot=(0, 0, rot))
    tubo([(0, 0, r * 1.42), (0.02 * r, 0, r * 1.62), (0.12 * r, 0, r * 1.82), (0.3 * r, 0.02, r * 1.95)], [r * 0.17, r * 0.1, r * 0.085, r * 0.11], tallo, 9, pos=pos, rot=(0, 0, rot))
    if not tallada:
        return
    s = o.modifiers.new('g', 'SOLIDIFY')
    s.thickness = r * 0.1
    s.offset = -1
    formas = [[(-0.62, 0.92), (-0.2, 0.86), (-0.34, 1.22)], [(0.62, 0.92), (0.2, 0.86), (0.34, 1.22)], [(-0.09, 0.72), (0.09, 0.72), (0, 0.88)],
              [(-0.68, 0.62), (-0.42, 0.5), (-0.36, 0.58), (-0.24, 0.45), (-0.1, 0.42), (-0.05, 0.52), (0.08, 0.42), (0.24, 0.45), (0.32, 0.57), (0.44, 0.5), (0.68, 0.62),
               (0.4, 0.3), (0.2, 0.22), (0.12, 0.3), (0.0, 0.19), (-0.2, 0.22), (-0.4, 0.3)]]
    for k, q in enumerate(formas):
        n = len(q)
        v = [(x * r, -1.4 * r, z * r) for x, z in q] + [(x * r, -0.3 * r, z * r) for x, z in q]
        c = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
        cor = malla(v, c, None, suave=False, pos=pos, rot=(0, 0, rot))
        cor.hide_render = True
        bpy.context.view_layer.objects.active = cor
        import bmesh
        b = bmesh.new()
        b.from_mesh(cor.data)
        bmesh.ops.recalc_face_normals(b, faces=b.faces)
        b.to_mesh(cor.data)
        b.free()
        d = o.modifiers.new(f'c{k}', 'BOOLEAN')
        d.object, d.operation, d.solver = cor, 'DIFFERENCE', 'EXACT'
    luz('POINT', (pos[0], pos[1], pos[2] + r * 0.55), fuerza * r * r * 26, '#ff8a22', r * 0.16, grupo=grupo)


def taza(pos, r, m, liquido, plato=True, rot=0.0):
    x = r
    torno([(0.001, 0.02), (x * 0.55, 0.02), (x * 0.62, 0.03), (x * 0.92, x * 0.5), (x, x * 1.25), (x * 0.96, x * 1.27), (x * 0.88, x * 0.55), (x * 0.5, x * 0.12), (0.001, x * 0.1)], m, 64, pos=pos)
    torno([(0.001, x * 1.05), (x * 0.95, x * 1.05)], liquido, 48, pos=pos)
    tubo([(x * 0.93 + x * 0.42 * math.sin(t), 0, x * 0.72 + x * 0.36 * math.cos(t)) for t in np.linspace(0.05, math.pi - 0.05, 18)], x * 0.085, m, 12, pos=pos, rot=(0, 0, rot))
    if plato:
        torno([(0.001, 0), (x * 0.7, 0), (x * 1.6, x * 0.16), (x * 1.6, x * 0.19), (x * 0.7, x * 0.05), (0.001, x * 0.05)], m, 64, pos=pos)


def pan(pos, dim, m, harina, rot=0.0, cortes=4):
    x, y, z = dim

    def f(u, w):
        a, b = math.pi * u, TAU * w
        s = math.sin(a) ** 0.55
        bulto = 1 + 0.03 * math.sin(7 * u + 3) + 0.02 * math.sin(b * 3)
        zz = math.sin(b) * z / 2 * s
        return (-math.cos(a) * x / 2, math.cos(b) * y / 2 * s * bulto, max(-z * 0.22, zz) + z * 0.22)
    hoja_curva(f, 60, 40, m, pos=pos, rot=(0, 0, rot))
    for k in range(cortes):
        q = (k + 0.5) / cortes - 0.5
        ps = [(q * x * 0.8 + s * x * 0.07, s * y * 0.3, z * 0.72 * math.sqrt(max(0.05, 1 - (q * 1.5) ** 2 - (s * 0.62) ** 2)) + z * 0.0) for s in np.linspace(-1, 1, 12)]
        tubo(ps, [0.002] + [y * 0.045] * 10 + [0.002], harina, 8, pos=pos, rot=(0, 0, rot))


def botella(pos, h, vidrio, etiqueta, tapa, liquido=None, forma='vino', rot=0.0):
    r = h * (0.135 if forma == 'vino' else 0.15)
    c = 0.62 if forma == 'vino' else 0.55
    perf = [(0.001, 0), (r * 0.92, 0), (r, 0.015), (r, h * c), (r * 0.86, h * (c + 0.08)), (r * 0.42, h * (c + 0.17)), (r * 0.36, h * 0.93), (r * 0.43, h * 0.935), (r * 0.43, h * 0.97), (r * 0.36, h * 0.975)]
    torno(perf, vidrio, 48, pos=pos)
    torno([(r * 1.006, h * 0.14), (r * 1.006, h * (c - 0.1))], etiqueta, 48, pos=pos)
    torno([(r * 0.46, h * 0.86), (r * 0.46, h), (0.001, h)], tapa, 32, pos=pos)


def lata(pos, r, h, m, metal):
    torno([(0.001, 0), (r * 0.82, 0), (r, h * 0.06), (r, h * 0.92), (r * 0.86, h * 0.985)], m, 48, pos=pos)
    torno([(r * 0.86, h * 0.985), (r * 0.88, h), (r * 0.8, h), (r * 0.78, h * 0.97), (0.001, h * 0.97)], metal, 48, pos=pos)


def rodaja(pos, r, cascara, pulpa, blanco, rot=(0, 0, 0)):
    torno([(0.001, 0), (r, 0), (r, r * 0.16), (r * 0.93, r * 0.165)], cascara, 48, pos=pos, rot=rot)
    torno([(r * 0.93, r * 0.165), (0.001, r * 0.16)], blanco, 48, pos=pos, rot=rot)
    for k in range(9):
        a0, a1 = TAU * k / 9 + 0.05, TAU * (k + 1) / 9 - 0.05
        am = (a0 + a1) / 2
        pts = [(r * 0.09 * math.cos(am), r * 0.09 * math.sin(am))] + [(r * 0.85 * math.cos(a), r * 0.85 * math.sin(a)) for a in np.linspace(a0, a1, 7)]
        n = len(pts)
        v = [(x, y, r * 0.16) for x, y in pts] + [(x * 0.99, y * 0.99, r * 0.19) for x, y in pts]
        c = [tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
        malla(v, c, pulpa, suave=False, pos=pos, rot=rot)


def hielo(pos, t, rot):
    caja((t, t * 0.95, t * 0.9), mat('hielo', '#eaf6ff', 0.06, trans=1, ior=1.31, relieve=0.25, escala=9), t * 0.14, pos=pos, rot=rot)


def globo(pos, r, m, hilo, largo=1.4):
    torno([(max(0.001, r * math.sin(math.pi * t) * (1 - 0.16 * (1 - t) ** 2)), r * 1.18 * -math.cos(math.pi * t)) for t in np.linspace(0, 1, 40)] , m, 56, pos=pos)
    torno([(0.001, -r * 1.16), (r * 0.09, -r * 1.27), (0.001, -r * 1.26)], m, 16, pos=pos)
    tubo([(0.03 * math.sin(k * 0.6), 0, -r * 1.26 - largo * k / 14) for k in range(15)], 0.004, hilo, 6, pos=pos)
