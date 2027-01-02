"""El estadio por dentro, de noche y lleno.

Se renderiza dos veces con la misma cámara: con la gente sentada y con toda
la gente de pie. La página pasa de una a otra por franjas y así hace la ola.
Las camisas no son de ningún club.
"""
import lugares as L
from lugares import *

TELAS = {'rojo': '#d3202a', 'blanco': '#f3f1ea', 'azul': '#1f4fae', 'celeste': '#39a7d8', 'oro': '#f0b429', 'verde': '#2f9a55'}
# Bandera de Costa Rica, de arriba hacia abajo
FRANJAS = [(0, 1 / 6, 'azul'), (1 / 6, 2 / 6, 'blanco'), (2 / 6, 4 / 6, 'rojo'), (4 / 6, 5 / 6, 'blanco'), (5 / 6, 1, 'azul')]
PIELES = ['#f0c29a', '#d79a6b', '#a86a42', '#7a4a2e']
PELOS = ['#1c120c', '#3a2415', '#6b4423', '#c9963f']


def unir(piezas):
    bpy.ops.object.select_all(action='DESELECT')
    for o in piezas:
        o.select_set(True)
    bpy.context.view_layer.objects.active = piezas[0]
    bpy.ops.object.join()
    o = piezas[0]
    o.hide_render = True
    return o


def aficionado(tela, piel, pelo, gesto):
    """Mide 1 de alto. gesto: sentado, brazos, bufanda o bandera."""
    t, p = P(tela, 0.8), P(piel, 0.6)
    sube = 0 if gesto == 'sentado' else 0.26
    o = [torno([(0.001, 0), (0.2, 0.02), (0.235, 0.2), (0.2, 0.42), (0.09, 0.52), (0.001, 0.54)], t, 14, pos=(0, 0, sube)),
         esfera(0.17, p, 14, pos=(0, -0.02, sube + 0.68)),
         esfera(0.178, P(pelo, 0.8), 14, pos=(0, 0.035, sube + 0.72))]
    if sube:
        o.append(torno([(0.19, 0), (0.2, 0.3)], P('#26324a', 0.8), 12))
    for s in (-1, 1):
        if gesto == 'sentado':
            o.append(tubo([(s * 0.2, 0, 0.42), (s * 0.27, -0.12, 0.26), (s * 0.12, -0.27, 0.2)], 0.062, t, 7))
        else:
            o.append(tubo([(s * 0.18, 0, sube + 0.42), (s * 0.33, -0.05, sube + 0.68), (s * 0.3, -0.06, sube + 0.98)], 0.058, t, 7))
            o.append(esfera(0.075, p, 8, pos=(s * 0.3, -0.06, sube + 1.03)))
    if gesto == 'bufanda':
        for i, c in enumerate(('azul', 'blanco', 'rojo', 'blanco', 'azul')):
            o.append(caja((0.17, 0.03, 0.17), P(TELAS[c], 0.9), 0, pos=(-0.34 + i * 0.17, -0.1, sube + 1.0)))
    if gesto == 'bandera':
        o.append(tubo([(0.3, -0.06, sube + 0.7), (0.42, -0.1, sube + 2.3)], 0.03, P('#d8c49a', 0.6), 6))
        for a, b, c in FRANJAS:
            o.append(hoja_curva(lambda u, k: (0.42 - u * 1.5, -0.12 - 0.12 * math.sin(u * 7), sube + 2.28 - (a + (b - a) * k) * 0.95 - 0.1 * math.sin(u * 5)), 14, 2, P(TELAS[c], 0.85)))
    return unir(o)


def jugador(camisa, short, piel, pelo, pose):
    """Mide 2,2. pose: corre, patea, celebra o arquero."""
    t, s_, p, m = P(camisa, 0.7), P(short, 0.7), P(piel, 0.55), P('#f4f4f4', 0.7)
    zapato = P('#15181d', 0.3)
    torno([(0.001, 0.85), (0.27, 0.87), (0.31, 1.15), (0.3, 1.42), (0.12, 1.56), (0.001, 1.57)], t, 20)
    torno([(0.001, 0.68), (0.3, 0.66), (0.29, 0.92), (0.001, 0.93)], s_, 20)
    esfera(0.25, p, 24, pos=(0, 0, 1.84))
    esfera(0.262, P(pelo, 0.8), 24, pos=(0, 0.05, 1.9))
    piernas = {
        'corre': (((-0.14, 0, 0.72), (-0.16, -0.34, 0.5), (-0.16, -0.3, 0.12)), ((0.14, 0, 0.72), (0.16, 0.1, 0.42), (0.16, 0.5, 0.36))),
        'patea': (((-0.14, 0, 0.72), (-0.18, 0.02, 0.4), (-0.2, 0.1, 0.05)), ((0.14, 0, 0.72), (0.18, -0.35, 0.56), (0.2, -0.72, 0.5))),
    }.get(pose, (((-0.14, 0, 0.72), (-0.22, -0.06, 0.4), (-0.28, 0, 0.05)), ((0.14, 0, 0.72), (0.22, -0.06, 0.4), (0.28, 0, 0.05))))
    for a, b, c in piernas:
        tubo([a, b], 0.1, p, 10)
        esfera(0.1, p, 10, pos=b)
        tubo([b, c], 0.095, m, 10)
        esfera(0.13, zapato, 12, 0.7, pos=(c[0], c[1] - 0.07, c[2]))
    brazos = {
        'arquero': (((-0.3, 0, 1.38), (-0.52, -0.16, 1.5), (-0.66, -0.3, 1.74)), ((0.3, 0, 1.38), (0.52, -0.16, 1.5), (0.66, -0.3, 1.74))),
        'celebra': (((-0.3, 0, 1.38), (-0.5, 0, 1.66), (-0.5, 0, 2.05)), ((0.3, 0, 1.38), (0.5, 0, 1.66), (0.5, 0, 2.05))),
    }.get(pose, (((-0.3, 0, 1.38), (-0.5, 0.14, 1.16), (-0.44, -0.2, 1.1)), ((0.3, 0, 1.38), (0.52, 0.05, 1.18), (0.48, 0.34, 1.06))))
    for a, b, c in brazos:
        tubo([a, b], 0.085, t, 10)
        esfera(0.085, t, 10, pos=b)
        tubo([b, c], 0.07, p, 10)
        esfera(0.13 if pose == 'arquero' else 0.085, P('#f0b429', 0.6) if pose == 'arquero' else p, 12, pos=c)


def marco():
    """Portería vista de lado: la boca mira hacia -x."""
    bl = mat('palo', '#ffffff', 0.3, emi='#ffffff', fuerza=0.35)
    red = mat('red', '#e9eef5', 0.7, emi='#ffffff', fuerza=0.12)
    a, h, f = 3.3, 2.9, 1.9
    tubo([(0, -a, 0), (0, -a, h)], 0.09, bl, 12)
    tubo([(0, a, 0), (0, a, h)], 0.09, bl, 12)
    tubo([(0, -a, h), (0, a, h)], 0.09, bl, 12)
    atras = lambda z: 0.7 + (f - 0.7) * (1 - z / h)
    for i in range(18):
        y = -a + 2 * a * i / 17
        tubo([(0, y, h), (0.7, y, h - 0.05), (f, y, 0)], 0.014, red, 5)
    for i in range(9):
        z = h * i / 8.3
        tubo([(atras(z), -a, z), (atras(z), a, z)], 0.014, red, 5)
        for y in (-a, a):
            tubo([(0, y, z), (atras(z), y, z)], 0.014, red, 5)


def futbol(celebra=False):
    L.NOCHE['es'] = True
    g = random.Random(12)
    A, B, Y0 = 23.5, 18.0, -8.0
    fl = lambda v, e: math.copysign(abs(v) ** e, v)

    def borde(u, d):
        """Curva de la gradería; d es cuánto se aleja de la cancha."""
        x, y = -(A + d) * fl(math.cos(u), 0.5), Y0 + (B + d) * fl(math.sin(u), 0.5)
        return x, y
    # Puntos a la misma distancia uno de otro, para repartir focos y cerchas parejo
    fino = np.linspace(0, math.pi, 4000)
    pf = np.array([borde(u, 6) for u in fino])
    lf = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pf, axis=0), axis=1))])
    parejo = lambda k: float(np.interp(k * lf[-1], lf, fino))
    US = [parejo(k) for k in np.linspace(0, 1, 400)]

    def anillo(perfil, m, **k):
        """Extruye un perfil [(alejamiento, z)…] a lo largo de la gradería."""
        n = len(perfil)
        v = [(*borde(u, d), z) for u in US for d, z in perfil]
        c = [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(len(US) - 1) for j in range(n - 1)]
        return malla(v, c, m, suave=False, **k)

    # Cancha con franjas de corte y líneas
    caja((90, 60, 0.1), mat('pista', '#27703a', 0.95), 0, pos=(0, -14, -0.16))
    for i in range(16):
        caja((3.0, 34, 0.1), mat(f'cesped{i % 2}', '#2f9a3c' if i % 2 else '#46b84c', 0.95, grano=0.25, base2='#237a30', escala=9), 0, pos=(-22.5 + i * 3.0, -8, -0.1))
    li = mat('cal', '#ffffff', 0.7, emi='#ffffff', fuerza=0.25)
    raya = lambda x, y, w, d: caja((w, d, 0.012), li, 0, pos=(x, y, 0))
    raya(0, 7.6, 41, 0.14)
    raya(0, -8, 0.14, 31.4)
    raya(20.4, -8, 0.14, 31.4)
    raya(-20.4, -8, 0.14, 31.4)
    for s in (-1, 1):
        for w, d in ((6.4, 15.5), (2.5, 8.6)):
            raya(s * (20.4 - w), -3.4, 0.14, d)
            raya(s * (20.4 - w / 2), -3.4 + d / 2, w, 0.14)
            raya(s * (20.4 - w / 2), -3.4 - d / 2, w, 0.14)
        tubo([(s * (14.0 - 2.1 * math.sin(t)), -3.4 + 2.9 * math.cos(t), 0.012) for t in np.linspace(0, math.pi, 20)], 0.06, li, 5)
    tubo([(3.6 * math.cos(t), -3.4 + 3.6 * math.sin(t), 0.012) for t in np.linspace(0, TAU, 60)], 0.06, li, 5)

    # Vallas iluminadas al borde de la cancha
    cols = ['#1f4fae', '#f3f1ea', '#d3202a', '#d3202a', '#f3f1ea', '#1f4fae']
    largo, ult = 0.0, None
    for u in US:
        q = borde(u, -1.9)
        if ult and math.dist(q, ult) > 2.7:
            an = math.atan2(q[1] - ult[1], q[0] - ult[0])
            c = cols[int(largo) % 6]
            caja((2.62, 0.16, 0.72), mat('valla' + c, c, 0.4, emi=c, fuerza=1.1), 0.03, pos=((q[0] + ult[0]) / 2, (q[1] + ult[1]) / 2, 0), rot=(0, 0, an))
            largo += 1
            ult = q
        ult = ult or q

    # Dos pisos de gradería
    conc, conc2 = P('#56617d', 0.9), P('#39425c', 0.9)
    FILAS1, FILAS2 = 6, 7
    alto1 = [(r * 0.9, 0.9 + r * 0.46) for r in range(FILAS1)]
    alto2 = [(5.6 + r * 0.9, 4.5 + r * 0.6) for r in range(FILAS2)]
    for filas, base in ((alto1, 0), (alto2, 3.9)):
        perfil = [(filas[0][0] - 0.55, base), (filas[0][0] - 0.55, filas[0][1])]
        for d, z in filas:
            perfil += [(d - 0.45, z), (d + 0.5, z)]
        anillo(perfil, conc)
    anillo([(4.9, 1), (4.9, 4.4)], mat('pasillo', '#ffcf8a', 0.7, emi='#ffb860', fuerza=0.55))
    anillo([(4.95, 3.75), (4.95, 4.4), (5.05, 4.4)], mat('cinta', '#2f6fe0', 0.3, emi='#2f6fe0', fuerza=2.2))
    anillo([(11.8, 4), (11.8, 9.9)], conc2)
    tubo([(*borde(u, 5.0), 4.75) for u in US[::2]], 0.05, P('#dfe5ee', 0.3, metal=0.6), 6)

    g2 = random.Random(4)  # los gestos van aparte: así es la misma gente en las dos versiones

    # La gente: bloques de color que forman la bandera
    gestos = ['brazos'] * 9 + ['bufanda'] * 6 + ['bandera'] if celebra else ['sentado']
    moldes = {}

    def molde(tela):
        k = (tela, g.randrange(4), g.randrange(4), g2.choice(gestos))
        if k not in moldes:
            moldes[k] = aficionado(TELAS[tela], PIELES[k[1]], PELOS[k[2]], k[3])
        return moldes[k]
    for filas in (alto1, alto2):
        for r, (d, z) in enumerate(filas):
            pts = [borde(u, d) for u in US]
            s = np.concatenate([[0], np.cumsum([math.dist(a, b) for a, b in zip(pts, pts[1:])])])
            n = int(s[-1] / 0.72)
            for i in range(n):
                q = (i + 0.5 + 0.25 * (r % 2)) * s[-1] / (n + 0.5)
                # escaleras
                if abs((q / s[-1] * 14) % 1 - 0.5) < 0.035:
                    continue
                j = min(len(pts) - 2, max(0, int(np.searchsorted(s, q)) - 1))
                a, b = pts[j], pts[j + 1]
                k = (q - s[j]) / (s[j + 1] - s[j] + 1e-9)
                x, y = a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k
                an = math.atan2(b[1] - a[1], b[0] - a[0])
                franja = ['azul', 'blanco', 'rojo', 'rojo', 'blanco', 'azul'][min(5, int(r / len(filas) * 6))] if filas is alto2 else g.choice(['rojo', 'rojo', 'blanco', 'azul'])
                tela = franja if g.random() < 0.86 else g.choice(list(TELAS))
                sitio = g.random(), g.random(), g.random(), g.random()
                if sitio[3] < 0.03:
                    continue
                o = copia(molde(tela), (x + (sitio[0] - 0.5) * 0.1, y, z), (0, 0, an + (sitio[1] - 0.5) * 0.5), 1.14 + sitio[2] * 0.18)
                o.hide_render = False

    # Cubierta blanca curva, con cerchas y focos en el borde
    bl = P('#eef1f6', 0.4, capa=0.3)
    arco = lambda u: 9.7 + 1.5 * math.sin(max(0, min(math.pi, u))) ** 2
    techo = lambda u, k: (*borde(u, 13.0 - 7.2 * k), arco(u) + 0.9 * math.sin(k * 2.0) - 0.35)
    hoja_curva(lambda u, k: techo(parejo(u), k), 160, 10, bl, 0.14)
    for z, r_ in ((0.25, 0.13), (1.0, 0.09)):
        tubo([(*borde(u, 6.6), arco(u) + 0.5 + z * max(0, math.sin(u)) ** 0.5) for u in US], r_, P('#cdd5e0', 0.25, metal=0.5), 8)
    for i in range(70):
        u, u2 = parejo((i + 0.2) / 70.5), parejo((i + 0.9) / 70.5)
        q, q2 = borde(u, 6.6), borde(u2, 6.6)
        zz = arco(u) + 0.5
        tubo([(*q, zz + 0.25 * math.sin(u) ** 0.5), (*q2, zz + math.sin(u) ** 0.5)], 0.045, P('#cdd5e0', 0.25, metal=0.5), 5)
    foco = mat('reflector', '#ffffff', 0.2, emi='#f2f7ff', fuerza=16)
    for i in range(1, 14):
        for k in range(5):
            u = parejo(i / 14 + (k - 2) * 0.0075)
            x, y = borde(u, 5.7)
            esfera(0.24, foco, 12, pos=(x, y, arco(u) + 0.3))

    # El partido: el 9 le pega, el arquero vuela y los demás acompañan
    poner(marco, (20.4, -3.4, 0), 0, 1.0)
    tq, na = '#12a5a0', '#f08a2b'
    J = [((9.2, -4.9, 0), 0.5 if celebra else 1.35, tq, '#f4f4f4', 1, 0, 'celebra' if celebra else 'patea'), ((6.0, 1.5, 0), 1.2, tq, '#f4f4f4', 3, 0, 'corre'),
         ((1.0, -6.4, 0), 1.5, tq, '#f4f4f4', 0, 2, 'corre'), ((13.2, -0.4, 0), -1.3, na, '#1c2436', 2, 0, 'corre'),
         ((11.8, -8.2, 0), -1.9, na, '#1c2436', 0, 1, 'corre'), ((19.1, -3.6, 0), -1.57, '#d8e03a', '#1c2436', 2, 1, 'arquero'),
         ((-6.5, -2.0, 0), 1.4, na, '#1c2436', 1, 3, 'corre'), ((-9.5, -6.0, 0), 1.6, tq, '#f4f4f4', 2, 0, 'corre'), ((-14.5, 1.2, 0), 1.4, na, '#1c2436', 0, 2, 'corre')]
    for pos, rot, ca, sh, pi, pe, po in J:
        poner(jugador, pos, rot, 1.12, ca, sh, PIELES[pi], PELOS[pe], po)

    luz('SUN', (-10, -22, 26), 1.5, '#e6eeff', 0.12, mira=(0, 0, 0))
    luz('SUN', (16, -16, 20), 1.0, '#fff2dc', 0.2, mira=(0, 0, 0))
    luz('AREA', (0, 2, 16), 2600, '#dfeaff', 12, mira=(0, 9, 3))
    mundo('#2a3a6a', '#16203c', 0.55)

    # Para la página: por dónde pasa la bola y dónde están los focos
    def tramo(a, b, alto, dura, n=14):
        return [dura / n] + [tuple(a[i] + (b[i] - a[i]) * k / n + (alto * 4 * k / n * (1 - k / n) if i == 2 else 0) for i in range(3)) for k in range(n + 1)]
    r_ = 0.3
    pie = [(-9.0, -6.9, r_), (1.6, -7.2, r_), (9.7, -5.9, r_), (21.5, -2.6, 2.0), (21.3, -2.7, r_)]
    jugada = dict(pase=tramo(pie[0], pie[1], 0.0, 1.5), centro=tramo(pie[1], pie[2], 1.6, 1.3), tiro=tramo(pie[2], pie[3], 1.0, 0.75), cae=tramo(pie[3], pie[4], 0.0, 0.4, 6))
    focos = [(*borde(parejo(i / 14), 5.7), arco(parejo(i / 14)) + 0.3) for i in range(1, 14)]
    return dict(prop=3.45, guia=dict(focos=focos, **jugada), camara=((0, -38, 9.5), (0, 6.0, 4.3), 25), recorte=(0.5, 0.98))


def ola():
    v = futbol(True)
    del v['guia']
    return v
