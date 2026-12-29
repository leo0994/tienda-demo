"""Taller 3D de los videos de temporada: modelos, materiales, luz y render.

Todo sale de aquí: no se usa ningún modelo, textura ni video de terceros.
La escena mide unas 4,3 unidades de ancho; la mitad izquierda (x < 0) se
deja despejada porque ahí va el texto del banner. Cada luz pertenece a un
grupo y se renderiza por separado: el compositor (compositor.py) las suma
con distinta fuerza en cada cuadro y así parpadean velas y bombillos sin
volver a renderizar.
"""
import math, os, random
import bpy
import numpy as np

ANCHO, ALTO = 1440, 608
# Con fondo claro el vidrio debe refractar el cielo del mundo, no volverse hueco
opciones = {'vidrio_hueco': True}
TAU = math.tau


def limpiar(semilla=7):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(semilla)
    np.random.seed(semilla)


def color(hexa):
    h = hexa.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1,)


_mats = {}


def mat(nombre, base='#888888', rug=0.5, metal=0, trans=0, ior=1.45, emi=None, fuerza=0, sss=0,
        capa=0, grano=0, escala=40, base2=None, relieve=0, veta=False, brillo_tela=0, alfa=1):
    """Material Principled. grano mezcla base con base2 usando ruido (o vetas de madera)."""
    clave = nombre
    if clave in bpy.data.materials:
        return bpy.data.materials[clave]
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    p = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    e = p.inputs
    e['Base Color'].default_value = color(base)
    e['Roughness'].default_value = rug
    e['Metallic'].default_value = metal
    e['Transmission Weight'].default_value = trans
    e['IOR'].default_value = ior
    e['Coat Weight'].default_value = capa
    e['Coat Roughness'].default_value = 0.08
    e['Sheen Weight'].default_value = brillo_tela
    e['Alpha'].default_value = alfa
    if sss:
        e['Subsurface Weight'].default_value = sss
        e['Subsurface Radius'].default_value = (0.08, 0.04, 0.02)
    if emi:
        e['Emission Color'].default_value = color(emi)
        e['Emission Strength'].default_value = fuerza
    if trans > 0.5:
        # El vidrio no debe hacer sombra negra: para los rayos de sombra se
        # comporta como un cristal transparente apenas teñido
        lp, tr, mx = n.new('ShaderNodeLightPath'), n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeMixShader')
        c = color(base)
        tr.inputs[0].default_value = tuple(0.35 + 0.65 * v for v in c[:3]) + (1,)
        sal = next(x for x in n if x.type == 'OUTPUT_MATERIAL')
        l.new(lp.outputs['Is Shadow Ray'], mx.inputs[0])
        l.new(p.outputs[0], mx.inputs[1])
        l.new(tr.outputs[0], mx.inputs[2])
        l.new(mx.outputs[0], sal.inputs[0])
    if grano or relieve:
        tc = n.new('ShaderNodeTexCoord')
        mp = n.new('ShaderNodeMapping')
        l.new(tc.outputs['Object'], mp.inputs['Vector'])
        if veta:
            mp.inputs['Scale'].default_value = (escala * 0.05, escala, escala)
        else:
            mp.inputs['Scale'].default_value = (escala,) * 3
        r = n.new('ShaderNodeTexNoise')
        r.inputs['Detail'].default_value = 6
        r.inputs['Scale'].default_value = 1
        l.new(mp.outputs['Vector'], r.inputs['Vector'])
        if grano:
            mix = n.new('ShaderNodeMix')
            mix.data_type = 'RGBA'
            rampa = n.new('ShaderNodeMapRange')
            rampa.inputs['From Min'].default_value = 0.5 - 0.35 / (1 + grano)
            rampa.inputs['From Max'].default_value = 0.5 + 0.35 / (1 + grano)
            l.new(r.outputs[0], rampa.inputs['Value'])
            l.new(rampa.outputs[0], mix.inputs[0])
            mix.inputs[6].default_value = color(base)
            mix.inputs[7].default_value = color(base2 or base)
            l.new(mix.outputs[2], e['Base Color'])
        if relieve:
            b = n.new('ShaderNodeBump')
            b.inputs['Strength'].default_value = relieve
            b.inputs['Distance'].default_value = 0.02
            l.new(r.outputs[0], b.inputs['Height'])
            l.new(b.outputs[0], e['Normal'])
    return m


# ── Formas ──────────────────────────────────────────────────────────────
def malla(verts, caras, m, pos=(0, 0, 0), rot=(0, 0, 0), esc=1, suave=True, nombre='o'):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(c) for c in caras])
    # Normales hacia afuera: el vidrio las usa para saber si la luz entra o sale
    import bmesh
    b = bmesh.new()
    b.from_mesh(me)
    if len(b.faces) < 60000:
        bmesh.ops.recalc_face_normals(b, faces=b.faces)
        b.to_mesh(me)
    b.free()
    me.update()
    if suave:
        me.shade_smooth()
    o = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler = pos, rot
    o.scale = (esc,) * 3 if np.isscalar(esc) else esc
    if m:
        me.materials.append(m)
    return o


def copia(o, pos, rot=(0, 0, 0), esc=1):
    c = bpy.data.objects.new(o.name, o.data)
    bpy.context.scene.collection.objects.link(c)
    c.location, c.rotation_euler = pos, rot
    c.scale = (esc,) * 3 if np.isscalar(esc) else esc
    for md in o.modifiers:
        n = c.modifiers.new(md.name, md.type)
        for a in ('width', 'segments', 'levels', 'render_levels', 'thickness', 'limit_method', 'angle_limit'):
            if hasattr(md, a):
                setattr(n, a, getattr(md, a))
    return c


def torno(perfil, m, seg=64, gajos=0, hondo=0.0, **k):
    """Gira un perfil [(radio, z)…] alrededor de z. gajos marca surcos (calabaza)."""
    v, c = [], []
    P = len(perfil)
    for i in range(seg):
        a = TAU * i / seg
        g = 1 - hondo * abs(math.cos(a * gajos / 2)) ** 6 if gajos else 1
        for r, z in perfil:
            v.append((r * g * math.cos(a), r * g * math.sin(a), z))
    for i in range(seg):
        j = (i + 1) % seg
        for p in range(P - 1):
            c.append((i * P + p, j * P + p, j * P + p + 1, i * P + p + 1))
    o = malla(v, c, m, **k)
    return o


def suavizar(o, niveles=2):
    s = o.modifiers.new('s', 'SUBSURF')
    s.levels = s.render_levels = niveles
    return o


def caja(dim, m, bisel=0.02, **k):
    x, y, z = (d / 2 for d in dim)
    v = [(sx * x, sy * y, sz * z + z) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    c = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = malla(v, c, m, suave=False, **k)
    if bisel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments = bisel, 3
        o.data.shade_smooth()
        w = o.modifiers.new('w', 'WEIGHTED_NORMAL')
    return o


def esfera(r, m, seg=40, achatar=1, **k):
    p = [(max(1e-4, r * math.sin(math.pi * i / 24)), -r * achatar * math.cos(math.pi * i / 24)) for i in range(25)]
    return torno(p, m, seg, **k)


def tubo(puntos, r, m, seg=10, **k):
    """Tubo que sigue una lista de puntos; r puede ser una lista."""
    P = np.array(puntos, float)
    N = len(P)
    R = np.full(N, r) if np.isscalar(r) else np.array(r)
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
    ref = np.array([0, 0, 1.0]) if abs(T[0][2]) < 0.9 else np.array([1.0, 0, 0])
    v, c = [], []
    for i in range(N):
        a = np.cross(T[i], ref)
        a /= np.linalg.norm(a) + 1e-9
        b = np.cross(T[i], a)
        for s in range(seg):
            t = TAU * s / seg
            v.append(P[i] + R[i] * (math.cos(t) * a + math.sin(t) * b))
    for i in range(N - 1):
        for s in range(seg):
            q = (s + 1) % seg
            c.append((i * seg + s, i * seg + q, (i + 1) * seg + q, (i + 1) * seg + s))
    c.append(tuple(range(seg)))
    c.append(tuple(reversed(range((N - 1) * seg, N * seg))))
    return malla(v, c, m, **k)


def plano(ancho, fondo, m, y=0, z=0, alto_borde=0.12):
    return caja((ancho, fondo, alto_borde), m, bisel=0.02, pos=(0, y, z - alto_borde))


def hoja_curva(fn, nu, nv, m, grosor=0, **k):
    """Superficie paramétrica fn(u, v) con u, v en [0, 1]."""
    v = [fn(i / (nu - 1), j / (nv - 1)) for i in range(nu) for j in range(nv)]
    c = [(i * nv + j, (i + 1) * nv + j, (i + 1) * nv + j + 1, i * nv + j + 1) for i in range(nu - 1) for j in range(nv - 1)]
    o = malla(v, c, m, **k)
    if grosor:
        s = o.modifiers.new('g', 'SOLIDIFY')
        s.thickness = grosor
    return o


# ── Luz, cámara y render ────────────────────────────────────────────────
grupos = {}


def luz(tipo, pos, fuerza, col='#ffffff', tam=1, mira=(0.8, 0, 0.5), grupo='base'):
    d = bpy.data.lights.new('l', tipo)
    d.energy = fuerza
    d.color = color(col)[:3]
    if tipo == 'AREA':
        d.size = tam
    elif tipo in ('POINT', 'SPOT'):
        d.shadow_soft_size = tam
    else:
        d.angle = tam
    if tipo == 'SPOT':
        d.spot_size, d.spot_blend = 0.9, 0.8
    o = bpy.data.objects.new('l', d)
    bpy.context.scene.collection.objects.link(o)
    o.location = pos
    from mathutils import Vector
    o.rotation_euler = (Vector(mira) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    grupos.setdefault(grupo, []).append(o)
    return o


def brillante(material, grupo):
    """Registra un material emisivo en un grupo de luz."""
    grupos.setdefault(grupo, []).append(material)
    return material


def camara(pos=(0, -6, 1.25), mira=(0, 0, 0.78), foco=None, f=1.6, lente=50):
    from mathutils import Vector
    c = bpy.data.cameras.new('c')
    c.lens = lente
    o = bpy.data.objects.new('c', c)
    bpy.context.scene.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = (Vector(mira) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    c.dof.use_dof = True
    c.dof.focus_distance = (Vector(foco or (0.9, 0, 0.5)) - Vector(pos)).length
    # La escena está a escala grande: el diafragma se ajusta a ojo
    c.dof.aperture_fstop = f / 10
    bpy.context.scene.camera = o


def mundo(arriba='#1a2330', abajo='#0a0a0c', fuerza=1.0):
    w = bpy.data.worlds.new('w')
    bpy.context.scene.world = w
    w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    fondo = next(x for x in n if x.type == 'BACKGROUND')
    tc, sep, mix = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs[6].default_value, mix.inputs[7].default_value = color(abajo), color(arriba)
    l.new(tc.outputs['Generated'], sep.inputs[0])
    l.new(sep.outputs[2], mix.inputs[0])
    l.new(mix.outputs[2], fondo.inputs[0])
    fondo.inputs[1].default_value = fuerza
    grupos.setdefault('base', []).append(('mundo', fondo, fuerza))


def renderizar(nombre, carpeta='/tmp/cine', muestras=96, escala=1.0):
    import OpenEXR
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = muestras
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.03
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.max_bounces = 18
    s.cycles.transmission_bounces = 18
    s.cycles.transparent_max_bounces = 24
    s.cycles.sample_clamp_indirect = 4
    s.cycles.film_transparent_glass = opciones['vidrio_hueco']
    s.cycles.caustics_refractive = s.cycles.caustics_reflective = False
    s.render.film_transparent = True
    s.render.resolution_x, s.render.resolution_y = int(ANCHO * escala), int(ALTO * escala)
    s.render.resolution_percentage = 100
    s.view_layers[0].use_pass_z = True
    s.render.image_settings.media_type = 'MULTI_LAYER_IMAGE'
    s.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'
    orig = {}
    for g, cosas in grupos.items():
        for c in cosas:
            if isinstance(c, bpy.types.Material):
                p = next(x for x in c.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
                orig[c.name] = p.inputs['Emission Strength'].default_value
    salida = {}
    for g in grupos:
        for h, cosas in grupos.items():
            for c in cosas:
                if isinstance(c, tuple):
                    c[1].inputs[1].default_value = c[2] if h == g else 0
                elif isinstance(c, bpy.types.Material):
                    p = next(x for x in c.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
                    p.inputs['Emission Strength'].default_value = orig[c.name] if h == g else 0
                else:
                    c.hide_render = h != g
        ruta = f'{carpeta}/{nombre}-{g}.exr'
        s.render.filepath = ruta
        bpy.ops.render.render(write_still=True)
        with OpenEXR.File(ruta) as f:
            for parte in f.parts:
                for k, ch in parte.channels.items():
                    if 'Combined' in k or k in ('RGBA',):
                        im = np.asarray(ch.pixels, np.float32)
                        salida[g] = im
                    elif 'Depth' in k and 'z' not in salida:
                        z = np.asarray(ch.pixels, np.float32)
                        salida['z'] = z if z.ndim == 2 else z[..., 0]
                if g not in salida:
                    print(g, {k: np.asarray(c.pixels).shape for k, c in parte.channels.items()})
        os.remove(ruta)
    np.savez_compressed(f'{carpeta}/{nombre}.npz', **{k: v.astype(np.float16) for k, v in salida.items()})
    print('listo', nombre, list(salida))
