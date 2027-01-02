# Temas de temporada

Cada tema es **un archivo** en `src/temas/`. De ahí salen el selector, el calendario, el panel, los colores, el banner y las colecciones.

## Agregar un tema

1. Copiá un archivo parecido, por ejemplo `src/temas/verano.ts`, y cambiale el `id`.
2. Agregalo a la lista de `src/temas/registro.ts`.
3. Poné su nombre en español e inglés en `src/i18n/ui.ts` (`temporada.mi-tema`).
4. Poné sus seis archivos en `public/temas/` (ver abajo).
5. Corré `npm test`: revisa contraste, productos, textos, nombres y que existan los archivos.

## Qué define cada archivo

| Campo         | Qué controla                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `calendario`  | Fechas fijas, móviles (Pascua, Día del Padre, Black Friday) o a mano                                                      |
| `prioridad`   | Quién gana si dos temas coinciden                                                                                         |
| `paleta`      | Colores claros y oscuros ([cómo elegirlos](paletas.md))                                                                   |
| `letra`       | Tipografía del título del banner                                                                                          |
| `forma`       | Qué tan redondas son las tarjetas y los botones                                                                           |
| `ambiente`    | El elenco: qué cuelga, vuela, se asoma, salta y brota. Los renders salen de `scripts/objetos` y no se repiten entre temas |
| `escenario`   | Opcional. El cielo de "Elegidos para la temporada"; el paisaje sale de `scripts/escenarios`                               |
| `mapaDeNoche` | Opcional. El mapa del pie va de noche también en modo claro                                                               |
| `icono`       | Ícono de la barra de promos y del banner                                                                                  |
| `contenido`   | Textos, sección especial, cuenta regresiva y colección de productos                                                       |

## Fútbol: días de partido

El tema Fútbol lee la lista de `src/datos/partidos.ts`. Entra el día antes de cada partido, se va al terminar el día y el banner dice cuál es ("Clásico nacional · mañana"). Para sumar un partido, agregá una línea con la fecha y el nombre en los dos idiomas y publicá.

Cargar partidos es opcional. En los años sin ninguno, el tema entra solo en cuatro domingos típicos (tercero de enero, cuarto de febrero, tercero de abril y cuarto de mayo) y el banner dice "Fútbol en casa", sin nombrar un partido. Si cargás aunque sea uno, para ese año mandan solo los tuyos.

Usá el nombre del evento, no el de los equipos: los nombres y escudos de los clubes son marcas y necesitan permiso para publicidad.

### El partido animado

En "Elegidos para la temporada" se juega un partido que se repite cada 17 segundos: pasa la ola, el equipo toca, tira y cae el gol. Son dos renders con la misma cámara, uno con la gente sentada y otro de pie; `src/lib/ambiente/estadio.ts` pinta franjas del segundo sobre el primero. Para cambiar la cámara o la jugada, editá `scripts/escenarios/futbol.py` y volvé a sacar los dos:

```bash
python3 scripts/escenarios/escenarios.py --muestras 48 futbol futbol-ola
```

El script también escribe `src/lib/ambiente/futbol.json`, con el recorrido de la bola y los focos, para que la animación calce con el render.

## Qué se repite solo cada año

Todo. El sitio es estático, así que el tema se elige en el navegador al abrir la página, con la fecha de Costa Rica:

- Las fechas fijas (Navidad, Halloween, 15 de setiembre…) van sin año y no vencen.
- Las que cambian (Semana Santa, Día del Padre, Black Friday y fútbol) van calculadas para los próximos 60 años, y cada publicación corre ese plazo.

El año del brindis, el del pie y las fechas del panel también se calculan al abrir.

## Archivos del banner

| Archivo                            | Uso                                            |
| ---------------------------------- | ---------------------------------------------- |
| `public/temas/<id>.webp`           | Imagen de respaldo: el primer cuadro del video |
| `public/temas/<id>-mini.webp`      | Miniatura para las listas de temas, 288 px     |
| `public/temas/<id>.webm` y `.mp4`  | Computadora y tablet, 1440 × 608               |
| `public/temas/<id>-movil.webm/mp4` | Celular, 720 px de ancho                       |

Lo importante va en la **mitad derecha**: la izquierda la ocupa el texto. Para usar un video filmado o hecho con IA, exportalo sin sonido, de 8 a 15 s, que empiece y termine igual, y reemplazá los archivos. Antes revisá que la licencia permita uso comercial.

## Volver a producir un video

```bash
cd scripts/videos
pip install bpy numpy opencv-python-headless OpenEXR   # y ffmpeg instalado
python3 producir.py navidad --render --foto            # modela y saca /tmp/cine/navidad.png
python3 producir.py navidad --video ../../public/temas # anima y exporta
```

Al terminar, subí `VERSION_VIDEOS` en `src/lib/temas.ts` (y el `?v=` de `temas.css`): el navegador guarda los videos 7 días y así baja los nuevos.

- `taller.py`: materiales, formas, luz y cámara.
- `modelos.py`: objetos que se repiten (regalos, velas, copas, flores).
- `escenas.py`: qué hay en cada escena.
- `composiciones.py`: qué se mueve en cada una.
