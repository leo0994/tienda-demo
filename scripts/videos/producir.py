"""Produce los videos de los temas. Ver docs/guias/videos-de-temas.md.

    pip install bpy numpy opencv-python-headless OpenEXR   # y ffmpeg
    python3 producir.py navidad halloween --render --foto --video ../../public/temas
"""
import argparse, sys, time

a = argparse.ArgumentParser()
a.add_argument('temas', nargs='+')
a.add_argument('--render', action='store_true')
a.add_argument('--muestras', type=int, default=48)
a.add_argument('--escala', type=float, default=1)
a.add_argument('--foto', action='store_true')
a.add_argument('--video')
o = a.parse_args()
for t in o.temas:
    t0 = time.time()
    if o.render:
        import taller
        from escenas import ESCENAS
        taller.grupos.clear()
        taller.capas.clear()
        taller.secuencias.clear()
        taller.opciones['vidrio_hueco'] = True
        taller.limpiar(3)
        ESCENAS[t]()
        taller.renderizar(t, muestras=o.muestras, escala=o.escala)
    if o.foto or o.video:
        from composiciones import COMPOSICIONES
        e = COMPOSICIONES[t]()
        if o.foto:
            e.foto()
        if o.video:
            e.video(o.video)
    print(t, round(time.time() - t0), 's', flush=True)
