"""El fondo de cada tema para la parte de "Elegidos para la temporada".

    python3 scripts/escenarios/escenarios.py [--ancho 2400] [--muestras 64] anio-nuevo

Es una franja ancha con el cielo transparente: el cielo lo pone la página y
delante de él se mueven los personajes del tema. Usa los mismos lugares del
mapa (scripts/mapa/lugares.py).
"""
import json, os, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'mapa'))
import lugares as L
from mathutils import Vector
from lugares import *
from PIL import Image
from futbol import futbol, ola


def sierra(y, alto, base, m, semilla, picos=()):
    """Silueta de montañas al fondo, con los volcanes donde se pida."""
    g = np.random.RandomState(semilla)
    x = np.linspace(-9, 9, 260)
    z = sum(a * np.sin(x * f + g.uniform(0, 6)) for a, f in ((0.5, 0.55), (0.3, 1.2), (0.13, 2.7), (0.05, 6.1)))
    z = base + alto * (z - z.min()) / (z.max() - z.min())
    for px, pz, an in picos:
        z = np.maximum(z, pz - np.abs(np.abs(x - px) - 0.12).clip(0) * pz / an)
    n = len(x)
    malla([(a, y, b) for a, b in zip(x, z)] + [(a, y, -0.2) for a in x], [(i, i + 1, i + 1 + n, i + n) for i in range(n - 1)], m, suave=False)


def bosque(y, n, m, semilla, t=(0.1, 0.2), z=0.0):
    g = random.Random(semilla)
    base = esfera(1, m, 12, 1.1)
    base.hide_render = True
    for _ in range(n):
        k = g.uniform(*t)
        o = copia(base, (g.uniform(-7.5, 7.5), y + g.uniform(-0.12, 0.12), z + k * 0.6), (0, 0, 0), k)
        o.hide_render = False


def anio_nuevo():
    """San José de noche, reflejado en el agua, esperando las doce."""
    L.NOCHE['es'] = True
    plano_ = lambda c, e, f: mat('m' + c, c, 1, emi=e, fuerza=f)
    sierra(9, 0.9, 0.75, plano_('#101a44', '#1c2c6e', 0.5), 3, [(-1.0, 2.5, 2.9), (4.6, 2.2, 2.6)])
    sierra(7, 0.6, 0.4, plano_('#0c1436', '#142256', 0.42), 8)
    g = random.Random(21)
    cs = ['#5a688f', '#6a6f9c', '#7a6a8a', '#4c6286', '#8a7a8c']
    luces = ['#ffce7a', '#ffe2a8', '#ffb95a', '#bfe0ff']
    # Tres filas: atrás las torres, adelante lo bajo. La mano izquierda y la derecha altas, el centro abierto
    for fila, (y, n, alto, w0) in enumerate(((4.6, 42, 1.5, 0.42), (3.2, 40, 1.0, 0.4), (2.0, 34, 0.66, 0.38))):
        x = -7.2
        while x < 7.2:
            w = w0 * g.uniform(0.75, 1.3)
            sube = 0.55 + 0.45 * abs(math.cos(x * 0.52 + 0.4))
            e = 2.6
            h = alto * sube * g.uniform(0.55, 1.2) / e
            poner(L.edificio, (x + w / 2, y + g.uniform(-0.2, 0.2), 0), 0, e, w / e, 0.14, h, g.choice(cs), g.choice(luces), g.choice([0, 1, 1, 2, 3]) if fila < 2 else 0)
            x += w + g.uniform(0.02, 0.12)
    malla([(-9, -0.4, -0.01), (9, -0.4, -0.01), (9, 9, -0.01), (-9, 9, -0.01)], [(0, 1, 2, 3)], mat('piso', '#1a2650', 0.9), suave=False)
    hoja_ = mat('arb', '#10263a', 0.9)
    bosque(1.35, 90, hoja_, 5, (0.1, 0.2))
    # Lo emblemático, al frente
    poner(L.estadio, (-3.3, 0.55, 0.0), 0.0, 2.7)
    poner(L.teatro, (2.55, 0.35, 0.0), -0.1, 2.5)
    poner(L.basilica, (5.0, 0.5, 0.0), -0.16, 2.3)
    poner(L.iglesia, (-6.0, 0.45, 0.0), 0.15, 2.1)
    for i in range(16):
        x = -7 + i * 0.93
        if abs(x + 3.3) < 1.6 or abs(x - 2.55) < 0.7 or abs(x - 5) < 0.6 or abs(x + 6) < 0.5:
            continue
        poner(L.casa, (x, 0.35, 0), g.uniform(-0.2, 0.2), 2.2)
    bosque(-0.05, 60, hoja_, 9, (0.05, 0.1))
    # Malecón con faroles y el agua que refleja todo
    caja((16, 0.3, 0.07), mat('mur', '#2a3560', 0.8), 0.01, pos=(0, -0.35, -0.02))
    for i in range(27):
        x = -7 + i * 0.54
        tubo([(x, -0.42, 0), (x, -0.42, 0.28)], 0.012, mat('pos', '#0a1024', 0.5), 6)
        esfera(0.034, mat('farola', '#ffe0a0', 0.2, emi='#ffc860', fuerza=24), 10, pos=(x, -0.42, 0.3))
    agua = mat('agua', '#0a1540', 0.12, relieve=0.16, escala=3.2, capa=0.6)
    malla([(-9, -7, -0.03), (9, -7, -0.03), (9, -0.4, -0.03), (-9, -0.4, -0.03)], [(0, 1, 2, 3)], agua, suave=False)
    luz('SUN', (-6, -7, 9), 0.55, '#8fa8ff', 0.2, mira=(0, 0, 0))
    luz('AREA', (-3.3, 0.5, 1.9), 60, '#eaf4ff', 0.8, mira=(-3.3, 0.5, 0))
    luz('AREA', (2.5, -2.4, 1.0), 40, '#ffc070', 0.6, mira=(2.55, 0.3, 0.4))
    luz('AREA', (5.0, -2.2, 1.0), 34, '#cfe0ff', 0.6, mira=(5.0, 0.4, 0.4))
    luz('AREA', (0, 7, 7), 260, '#6a7cff', 5, mira=(0, 2, 0))
    mundo('#26357e', '#0c1338', 0.5)
    return dict(ancho=13.2, prop=3.45, centro=(0, 0.92), incl=0.16)


escenas = {'anio-nuevo': anio_nuevo, 'futbol': futbol, 'futbol-ola': ola}


def exportar(guia, camara, ruta):
    """Pasa puntos 3D a la imagen: [x, y, tamaño, y del suelo], en milésimas del ancho y del alto."""
    from bpy_extras.object_utils import world_to_camera_view as ver
    bpy.context.view_layer.update()
    s = bpy.context.scene

    def punto(p):
        q = ver(s, camara, Vector(p))
        suelo = ver(s, camara, Vector((p[0], p[1], 0)))
        lado = ver(s, camara, Vector(p) + camara.matrix_world.to_3x3() @ Vector((1, 0, 0)))
        return [round(q.x * 1000, 1), round((1 - q.y) * 1000, 1), round((lado.x - q.x) * 1000, 2), round((1 - suelo.y) * 1000, 1)]
    datos = {k: [x if np.isscalar(x) else punto(x) for x in v] for k, v in guia.items()}
    with open(ruta, 'w') as f:
        json.dump(datos, f)


def render(id_, ancho, muestras):
    limpiar(3)
    v = escenas[id_]()
    cam = bpy.data.cameras.new('c')
    cam.clip_end = 300
    co = bpy.data.objects.new('c', cam)
    s = bpy.context.scene
    s.collection.objects.link(co)
    if 'camara' in v:
        # Con perspectiva: desde dónde, hacia dónde y con qué lente
        desde, hacia, cam.lens = v['camara']
        co.location = desde
        co.rotation_euler = (Vector(hacia) - Vector(desde)).to_track_quat('-Z', 'Y').to_euler()
    else:
        cam.type, cam.ortho_scale = 'ORTHO', v['ancho']
        a = v['incl']
        co.location = (v['centro'][0], -40 * math.cos(a), v['centro'][1] + 40 * math.sin(a))
        co.rotation_euler = (math.pi / 2 - a, 0, 0)
    s.camera = co
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = muestras
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.03
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 5
    s.render.film_transparent = True
    s.render.resolution_x, s.render.resolution_y = ancho, round(ancho / v['prop'])
    s.view_settings.view_transform = 'Standard'
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    if 'guia' in v:
        exportar(v['guia'], co, f'src/lib/ambiente/{id_}.json')
    ruta = f'/tmp/escenarios/{id_}.png'
    s.render.filepath = ruta
    bpy.ops.render.render(write_still=True)
    im = Image.open(ruta)
    im.save(f'public/escenarios/{id_}.webp', quality=84, method=4)
    # En el celular se ve un recorte más angosto
    w, h = im.size
    a, b = v.get('recorte', (0.08, 0.56))
    c = im.crop((round(w * a), 0, round(w * b), h))
    c.resize((900, round(900 * h / c.size[0])), Image.LANCZOS).save(f'public/escenarios/{id_}-mini.webp', quality=82, method=4)


if __name__ == '__main__':
    args = sys.argv[1:]

    def opcion(n, d):
        if n in args:
            i = args.index(n)
            v = int(args[i + 1])
            del args[i:i + 2]
            return v
        return d
    ancho, muestras = opcion('--ancho', 2400), opcion('--muestras', 64)
    os.makedirs('/tmp/escenarios', exist_ok=True)
    os.makedirs('public/escenarios', exist_ok=True)
    for i in args or escenas:
        t = time.time()
        render(i, ancho, muestras)
        print('LISTO', i, round(time.time() - t), flush=True)
