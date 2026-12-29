/**
 * Dibuja la etiqueta de cada producto con HTML y Chrome (buena tipografía y
 * degradados) y la guarda como PNG para envolver el modelo 3D.
 *   node scripts/productos/etiquetas.mjs [id…]
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { catalogo } from './catalogo.mjs';

export const SALIDA = '/tmp/productos';
mkdirSync(`${SALIDA}/etiquetas`, { recursive: true });

/** Ancho entre alto de la etiqueta en cada envase. envases.py usa el mismo número. */
export const proporcion = {
  licor: 1.2,
  pacha: 1.05,
  alta: 0.95,
  cuadrada: 0.86,
  redonda: 1.45,
  cerveza: 1.15,
  lata: 0.82,
  latafina: 0.6,
  vino: 1.0,
  espumante: 1.15,
  jarra: 1.2,
  bolsa: 0.74,
  pet: 1.75,
  petchico: 1.15,
  salsa: 0.95,
  aceite: 0.95,
  frasco: 1.7,
  carton: 0.52,
  molde: 2.0,
  saco: 0.72,
  doy: 0.76,
  queso: 1.5,
  huevos: 2.6,
  atun: 2.5,
  pasta: 0.36,
  papel: 1.9,
  tarro: 2.1,
  servilletas: 1.35,
  baterias: 0.62,
  barra: 0.5,
};

/**
 * En un cilindro el texto se pierde de vista hacia los lados: cuánto del
 * ancho de la etiqueta se alcanza a leer de frente.
 */
const alFrente = {
  licor: 0.74,
  alta: 0.67,
  cerveza: 0.7,
  vino: 0.78,
  espumante: 0.9,
  jarra: 0.82,
  salsa: 0.7,
  aceite: 0.88,
  frasco: 0.95,
  pacha: 0.95,
  lata: 0.64,
  latafina: 0.64,
  pet: 0.64,
  petchico: 0.64,
  tarro: 0.7,
  atun: 0.66,
  baterias: 0.66,
};

const C = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const giros = (n, s, d = 0) =>
  Array.from(
    { length: n },
    (_, i) => `<g transform="rotate(${(360 / n) * i + d} 50 50)">${s}</g>`,
  ).join('');
/** Emblemas sobre 100×100: usan currentColor y --e2 como segundo color. */
const E2 = 'fill="var(--e2)"';
const emblemas = {
  tucan: `<path d="M34 88c-10-24-6-52 14-60 14-5 26 2 28 14 0 22-10 38-24 46z"/><path ${E2} d="M62 30c16-12 34-6 34 14-10-6-20-4-30 0z"/><circle cx="60" cy="38" r="5" fill="#fff"/><path d="M30 84l-8 14h16z"/>`,
  ave: `<path d="M8 40c22 2 30 8 38 18 6-22 24-36 46-36-8 6-12 12-12 20 0 24-16 38-36 38-8 0-14-2-20 12-2-18 2-24 8-28C22 62 12 52 8 40z"/><circle cx="76" cy="34" r="3" ${E2}/>`,
  colibri: `<path d="M4 30l34 10c4-10 14-14 24-10C70 12 84 6 96 6c0 22-10 34-24 38 0 20-14 34-34 50 4-16 2-28-4-40-2-6 0-8 2-10z"/><path ${E2} d="M60 34C68 18 80 10 92 10c0 16-10 26-24 32z"/>`,
  garza: `<path d="M44 96V70C24 66 14 52 12 34c14 14 26 14 36 12 12-4 14-14 6-20-6-4-6-14 4-16 8-2 12 4 12 8l22 4-22 3c4 14 0 24-8 32-4 6-10 10-12 13v26z"/>`,
  sol: `${giros(12, '<path d="M44 20h12L50 0z"/>')}${C(50, 50, 26)}`,
  agave:
    giros(9, '<path d="M50 60C42 40 44 20 50 4c6 16 8 36 0 56z"/>', -80).replace(
      /rotate\((\S+)/g,
      (_, a) => `rotate(${Number(a) * 0.45 - 48}`,
    ) + `<path ${E2} d="M22 72h56l-6 14H28z"/>`,
  hoja: `<path d="M50 96C10 70 12 30 50 4c38 26 40 66 0 92z"/><path d="M50 90V20M50 44L34 32M50 44l16-12M50 64L32 50M50 64l18-14" stroke="var(--e2)" stroke-width="4" fill="none"/>`,
  montana: `<path d="M2 84L36 24l16 26 12-18 34 52z"/><path ${E2} d="M36 24L24 46l8 6 6-6 6 8 5-9zM64 32l-7 10 6 5 6-5 5 6z"/>`,
  estrella: '<path d="M50 4l13 31 33 3-25 22 8 33-29-18-29 18 8-33L4 38l33-3z"/>',
  rayo: '<path d="M60 2L18 56h26L34 98l48-60H54z"/>',
  copo: `<g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round">${giros(6, '<path d="M50 50V8M38 14l12 12 12-12"/>')}</g>`,
  flor: `${giros(6, '<path d="M50 48C34 38 38 8 50 4c12 4 16 34 0 44z"/>')}<g ${E2}>${C(50, 50, 10)}</g>`,
  gota: `<path d="M50 4c20 28 30 42 30 58a30 30 0 0 1-60 0C20 46 30 32 50 4z"/><path d="M34 62c0 10 6 18 16 20" stroke="var(--e2)" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  espiga:
    [14, 32, 50, 68]
      .map(
        (y) =>
          `<path d="M50 ${y + 14}C30 ${y + 12} 26 ${y} 28 ${y - 10}c14 2 22 10 22 24 0-14 8-22 22-24 2 10-2 22-22 24z"/>`,
      )
      .join('') + '<path d="M47 60h6v38h-6z"/>',
  corona: `<path d="M10 78L4 28l24 20L50 12l22 36 24-20-6 50z"/><path ${E2} d="M10 82h80v8H10z"/>`,
  naranja: `${C(50, 54, 40)}<g ${E2}>${giros(8, '<path d="M50 46L42 22c4-4 12-4 16 0z"/>').replace(/50 50/g, '50 54')}</g><path d="M50 14c4-12 16-14 26-10-4 10-16 14-26 10z" fill="#3c8f3a"/>`,
  limon: `<ellipse cx="50" cy="50" rx="46" ry="46"/><circle cx="50" cy="50" r="38" fill="#fbfde8"/><g fill="#a5cf3a">${giros(8, '<path d="M50 46L40 20c6-4 14-4 20 0z"/>')}</g>`,
  uva: C(30, 40, 11) + C(52, 40, 11) + C(41, 58, 11) + C(63, 58, 11) + C(52, 76, 11),
  burbujas: `${C(40, 62, 26)}${C(72, 34, 16)}${C(36, 18, 9)}<g ${E2}>${C(32, 54, 6)}${C(67, 29, 4)}</g>`,
  mapache: `<path d="M12 12l22 12c10-4 22-4 32 0l22-12-4 32c4 26-14 46-34 46S12 70 16 44z"/><path ${E2} d="M18 46c10-8 22-4 26 8-8 10-20 8-24 2zM82 46c-10-8-22-4-26 8 8 10 20 8 24 2z"/><circle cx="34" cy="53" r="4"/><circle cx="66" cy="53" r="4"/><path ${E2} d="M44 72h12l-6 8z"/>`,
  machete: `<path d="M8 70C34 60 62 40 84 10c10 8 12 20 4 32C70 62 46 74 24 80z"/><path ${E2} d="M4 72l18 10-6 14L2 86z"/>`,
  roble: `<path d="M46 60L24 62C4 58 6 36 22 34 20 14 44 6 52 16c14-10 34 2 30 20 16 6 12 26-4 26l-24-2 4 28 10 8H34l10-8z"/>`,
  palma: `<path d="M46 40c-14-16-30-14-38 0 14-4 24 0 32 6-14 0-24 10-22 24 8-12 18-18 30-18 14 0 26 6 32 18 4-14-8-24-22-24 8-6 18-10 32-6-8-14-26-16-38 0 0-14-8-22-18-24 4 8 8 16 12 24z"/><path ${E2} d="M46 50h8l6 48H44z"/>`,
  ola: `<path d="M2 62C14 30 40 14 62 22c18 6 20 26 6 32-10 4-18-4-14-12-14 2-16 24 0 30 14 5 28 0 44-10v30H2z"/>`,
  chile: `<path d="M20 26c30-2 60 24 72 66C54 84 16 62 14 36c0-6 2-10 6-10z"/><path d="M18 28C10 18 14 6 22 4c4 8 8 14 10 22z" fill="#2f7a34"/>`,
  fuego: `<path d="M52 2c4 24 32 34 32 62a34 34 0 0 1-68 0c0-16 10-22 14-36 8 4 12 10 12 16 8-10 12-24 10-42z"/><path ${E2} d="M50 50c4 12 16 14 16 28a16 16 0 0 1-32 0c0-12 12-16 16-28z"/>`,
  arcoiris: ['#fff', '#ffe04a', '#5fd0ff', '#ff7a4a']
    .map(
      (c, i) =>
        `<path d="M${6 + i * 10} 76a${44 - i * 10} ${44 - i * 10} 0 0 1 ${88 - i * 20} 0" fill="none" stroke="${c}" stroke-width="10"/>`,
    )
    .join(''),
  cacao: `<path d="M50 4c26 14 34 60 0 92C16 64 24 18 50 4z"/><path d="M50 8v84M38 18c-6 24-4 48 6 68M62 18c6 24 4 48-6 68" stroke="var(--e2)" stroke-width="4" fill="none"/>`,
  vaca: `<path d="M20 24C8 20 4 28 6 38c8 2 12 0 16-4 0 8 2 14 4 20-8 26 6 40 24 40s32-14 24-40c2-6 4-12 4-20 4 4 8 6 16 4 2-10-2-18-14-14-8-10-20-12-30-12s-22 2-30 12z"/><path ${E2} d="M30 64c4-12 36-12 40 0 4 14-6 24-20 24s-24-10-20-24z"/><circle cx="37" cy="42" r="5" fill="#fff"/><circle cx="63" cy="42" r="5" fill="#fff"/>`,
  gallina: `<path d="M10 46c10 0 16-2 20-12 4-14 26-16 30 2l12 4-12 8c2 6 10 4 16 0 14-10 22 4 18 16-6 18-20 26-38 26S12 74 10 46z"/><path d="M34 22c-2-12 8-14 10-6 4-8 14-6 10 6z" fill="#d3202a"/><circle cx="48" cy="34" r="4" fill="#fff"/>`,
  pez: `<path d="M4 50c18-30 52-34 72-8l20-16c-4 16-4 32 0 48L76 58C56 84 22 80 4 50z"/><circle cx="24" cy="46" r="5" ${E2}/>`,
  nube: '<path d="M24 80a20 20 0 0 1-2-40 26 26 0 0 1 50-6 22 22 0 0 1 4 46z"/>',
  cana: `<path d="M30 4h12v92H30zM54 14h12v82H54z"/><path ${E2} d="M28 30h16v5H28zM28 62h16v5H28zM52 42h16v5H52zM52 74h16v5H52z"/>`,
  tomate: `${C(50, 58, 38)}<path d="M50 34L30 22l14-2 6-14 6 14 14 2z" fill="#3c8f3a"/>`,
  // Ilustraciones de lo que trae la bolsa
  papas: [
    [30, 40, -20],
    [62, 34, 30],
    [48, 64, 8],
    [76, 66, -30],
    [20, 70, 40],
  ]
    .map(
      ([x, y, a]) =>
        `<g transform="rotate(${a} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="22" ry="16" fill="#f6cf62" stroke="#d99a24" stroke-width="2"/><path d="M${x - 12} ${y}q12-8 24 0" stroke="#e3ab3a" stroke-width="2" fill="none"/></g>`,
    )
    .join(''),
  platano: [
    [28, 36, -20],
    [64, 32, 20],
    [46, 62, -8],
    [76, 66, 36],
  ]
    .map(
      ([x, y, a]) =>
        `<g transform="rotate(${a} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="24" ry="13" fill="#f3d873" stroke="#c99a2c" stroke-width="2.5"/><path d="M${x - 14} ${y}h28" stroke="#d9b048" stroke-width="3" stroke-dasharray="4 5"/></g>`,
    )
    .join(''),
  mani: [
    [32, 40, -30],
    [64, 36, 24],
    [48, 68, 80],
  ]
    .map(
      ([x, y, a]) =>
        `<g transform="rotate(${a} ${x} ${y})"><path d="M${x - 22} ${y}c0-14 16-14 22-7 6-7 22-7 22 7s-16 14-22 7c-6 7-22 7-22-7z" fill="#d99b52" stroke="#a5692c" stroke-width="2"/></g>`,
    )
    .join(''),
  nacho: [
    [34, 40, 0],
    [66, 42, 60],
    [50, 70, 30],
  ]
    .map(
      ([x, y, a]) =>
        `<g transform="rotate(${a} ${x} ${y})"><path d="M${x} ${y - 24}L${x + 24} ${y + 16}H${x - 24}z" fill="#f7a823" stroke="#cf7414" stroke-width="2.5" stroke-linejoin="round"/>${C(x - 5, y + 4, 2)}${C(x + 7, y + 8, 2)}</g>`,
    )
    .join(''),
  palomita: [
    [30, 40],
    [60, 32],
    [46, 62],
    [76, 60],
    [22, 70],
  ]
    .map(
      ([x, y]) =>
        `<g fill="#fff6d8" stroke="#e8c867" stroke-width="1.5">${C(x - 8, y, 11)}${C(x + 8, y - 2, 11)}${C(x, y + 9, 11)}${C(x, y - 8, 10)}</g>`,
    )
    .join(''),
  galleta: [
    [34, 40, 26],
    [68, 62, 26],
  ]
    .map(
      ([x, y, r]) =>
        `<circle cx="${x}" cy="${y}" r="${r}" fill="#d9954a" stroke="#a8662a" stroke-width="2"/><g fill="#4a2412">${C(x - 9, y - 8, 4)}${C(x + 8, y - 4, 4)}${C(x - 2, y + 9, 4)}${C(x + 12, y + 12, 3)}${C(x - 14, y + 8, 3)}</g>`,
    )
    .join(''),
  soda: `<rect x="14" y="18" width="52" height="52" rx="5" fill="#f0c67c" stroke="#c08a3c" stroke-width="2"/><rect x="36" y="36" width="52" height="52" rx="5" fill="#f5d08c" stroke="#c08a3c" stroke-width="2"/><g fill="#b57f34">${[46, 62, 78].flatMap((x) => [46, 62, 78].map((y) => C(x, y, 2.2))).join('')}</g>`,
};

const claro = (hex) => {
  const n = parseInt(hex.slice(1, 7), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150;
};
const emb = (n, estilo, e2) =>
  `<svg viewBox="0 0 100 100" fill="currentColor" style="${estilo};--e2:${e2}">${emblemas[n] ?? ''}</svg>`;

/** Cada estilo devuelve el interior de una etiqueta de 100cqw de ancho. */
const estilos = {
  clasica: ([
    ,
    ,
    m,
    va,
    d,
    f,
    t,
    a,
    e,
  ]) => `<div class="marco col" style="background:${f};color:${t};--a:${a}">
    ${emb(e, `width:19cqw;color:${a}`, t)}<b class="m pf" data-w="84">${m}</b><i class="regla"></i><span class="v bc" data-w="76">${va}</span><small class="bc">${d}</small></div>`,
  noche: ([
    ,
    ,
    m,
    va,
    d,
    f,
    t,
    a,
    e,
  ]) => `<div class="col" style="background:radial-gradient(circle at 50% 30%, color-mix(in srgb,${f} 80%,#fff), ${f} 70%);color:${t};--a:${a};border-block:1.6cqw solid ${a}">
    ${emb(e, `width:24cqw;color:${a}`, f)}<b class="m ci" data-w="86">${m}</b><span class="v bc" style="color:${a}" data-w="78">${va}</span><small class="bc">${d}</small></div>`,
  fina: ([
    ,
    ,
    m,
    va,
    d,
    ,
    t,
    a,
    e,
  ]) => `<div class="col" style="color:${t};--a:${a};justify-content:flex-start;padding-top:4cqw">
    ${emb(e, `width:36cqw;color:${a}`, t)}<b class="m ci" data-w="92">${m}</b><span class="v bc" data-w="80">${va}</span><small class="bc" style="font-weight:700">${d}</small></div>`,
  fuerte: ([
    ,
    ,
    m,
    va,
    d,
    f,
    t,
    a,
    e,
  ]) => `<div class="col" style="background:linear-gradient(160deg,color-mix(in srgb,${f} 86%,#fff),${f} 45%,color-mix(in srgb,${f} 82%,#000));color:${t}">
    <div class="rayos" style="color:${a}">${giros(24, '<path d="M49 50L46 -30h8z"/>')}</div>
    ${emb(e, `width:28cqw;color:${a}`, t === '#ffffff' ? '#ffffff' : f)}<b class="m of" data-w="90">${m}</b><span class="cinta bc" style="background:${a};color:${claro(a) ? '#2a1408' : '#fff'}" >${va}</span><small class="bc">${d}</small></div>`,
  cerveza: ([
    ,
    ,
    m,
    va,
    d,
    f,
    t,
    a,
    e,
  ]) => `<div class="col" style="background:linear-gradient(90deg,color-mix(in srgb,${f} 78%,#000),${f} 30%,color-mix(in srgb,${f} 88%,#fff) 50%,${f} 70%,color-mix(in srgb,${f} 78%,#000));color:${t};border-block:3cqw solid ${a}">
    <div class="sello" style="background:${t};color:${f};border-color:${a}">${emb(e, 'width:30cqw', a)}</div><b class="m pf" data-w="92" style="font-style:italic">${m}</b><span class="cinta bc" style="background:${a};color:${claro(a) ? '#2a1408' : '#fff'}">${va}</span><small class="bc">${d}</small></div>`,
  gaseosa: ([, , m, va, , f, t, a, e]) => `<div class="col" style="background:${f};color:${t}">
    <svg class="fondo" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 70C30 50 60 90 100 62V100H0z" fill="${a}" opacity=".9"/><path d="M0 64C30 44 60 84 100 56v5C60 89 30 49 0 69z" fill="${t}"/></svg>
    <b class="m of inclinada" data-w="94">${m}</b><span class="v bc" data-w="74">${va}</span>${emb(e, `width:24cqw;color:${t};margin-top:2cqw`, a)}</div>`,
  fresca: ([
    ,
    ,
    m,
    va,
    d,
    f,
    t,
    a,
    e,
  ]) => `<div class="col" style="background:linear-gradient(${f},color-mix(in srgb,${f} 60%,${a}));color:${t}">
    ${emb(e, `position:absolute;width:78cqw;color:${a};opacity:.32;right:-24cqw;bottom:-14cqw`, '#ffffff')}${emb(e, `width:26cqw;color:${a}`, '#ffffff')}<b class="m of" data-w="82">${m}</b><span class="v bc" data-w="80">${va}</span><small class="bc" style="font-weight:700">${d}</small></div>`,
  agua: ([
    ,
    ,
    m,
    va,
    d,
    f,
    t,
    a,
    e,
  ]) => `<div class="col" style="background:linear-gradient(${f},color-mix(in srgb,${f} 55%,${a}));color:${t};flex-direction:row;gap:4cqw">
    ${emb(e, `width:20cqw;color:${a}`, '#fff')}<div><b class="m of" data-w="62">${m}</b><span class="v bc" data-w="50">${va} · ${d}</span></div></div>`,
  snack: ([
    ,
    ,
    m,
    va,
    d,
    f,
    t,
    a,
    e,
  ]) => `<div class="col" style="background:radial-gradient(circle at 50% 38%,color-mix(in srgb,${f} 72%,#fff),${f} 52%,color-mix(in srgb,${f} 74%,#000));color:${t};justify-content:flex-start;padding-top:15cqw">
    <div class="rayos" style="color:#fff;opacity:.16">${giros(20, '<path d="M49 50L45 -40h10z"/>')}</div>
    <b class="m of inclinada grueso" data-w="88" style="--s:color-mix(in srgb,${f} 45%,#000)">${m}</b><span class="cinta bc" style="background:${a};color:${claro(a) ? '#3a1408' : '#fff'};transform:rotate(-4deg);font-size:10cqw">${va}</span>
    ${emb(e, `width:74cqw;color:${a};margin-top:3cqw;filter:drop-shadow(0 2cqw 1.5cqw #0005)`, '#fff')}<small class="bc" style="margin-top:auto;margin-bottom:12cqw;font-weight:700">${d}</small></div>`,
  hielo: ([
    ,
    ,
    m,
    va,
    ,
    f,
    t,
    a,
    e,
  ]) => `<div class="col" style="background:linear-gradient(170deg,#6cc8f2,${f} 55%,#0b5a96);color:${t}">
    ${emb(e, `position:absolute;width:120cqw;color:#fff;opacity:.16;top:-20cqw`, '#fff')}${emb(e, `width:40cqw;color:${a}`, '#fff')}<b class="m of inclinada grueso" data-w="86" style="--s:#0a4a80">${m}</b><b class="m of" data-w="70" style="color:#eafaff">${va}</b><small class="bc">Agua purificada · 2 kg</small></div>`,
  caja: ([
    ,
    ,
    m,
    va,
    d,
    f,
    t,
    a,
    e,
  ]) => `<div class="col" style="background:linear-gradient(${f} 58%,color-mix(in srgb,${f} 70%,${a}));color:${t}">
    <svg class="fondo" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 72Q50 56 100 72V100H0z" fill="${a}"/></svg>
    ${emb(e, `width:44cqw;color:${t}`, a)}<b class="m of" data-w="84">${m}</b><span class="v bc" data-w="80">${va}</span><small class="bc" style="margin-top:12cqw;font-weight:800;color:${claro(a) ? '#3a1408' : '#fff'}">${d}</small></div>`,
  cajasnack: ([
    ,
    ,
    m,
    va,
    d,
    f,
    t,
    a,
    e,
  ]) => `<div class="col" style="background:radial-gradient(circle at 70% 60%,color-mix(in srgb,${f} 66%,#fff),${f} 60%);color:${t};flex-direction:row;gap:2cqw;padding:4cqw">
    <div style="flex:1"><b class="m of inclinada grueso" data-w="46" style="--s:color-mix(in srgb,${f} 45%,#000)">${m}</b><span class="cinta bc" style="background:${a};color:${claro(a) ? '#3a1408' : '#fff'};font-size:6cqw">${va}</span><small class="bc" style="display:block;margin-top:2cqw;font-weight:700">${d}</small></div>${emb(e, `width:42cqw;color:#5a2a10;filter:drop-shadow(0 1cqw 1cqw #0005)`, '#fff')}</div>`,
  chocolate: ([
    ,
    ,
    m,
    va,
    d,
    f,
    t,
    a,
    e,
  ]) => `<div class="col" style="background:linear-gradient(135deg,color-mix(in srgb,${f} 84%,#fff),${f} 60%);color:${t}">
    <div style="position:absolute;inset:4cqw;border:1cqw solid ${a}"></div>${emb(e, `width:36cqw;color:${a}`, f)}<b class="m pf" data-w="78">${m}</b><i class="regla" style="--a:${a}"></i><span class="v bc" data-w="70">${va}</span><small class="bc">${d}</small></div>`,
  pan: ([
    ,
    ,
    m,
    va,
    ,
    f,
    t,
    a,
    e,
  ]) => `<div class="col" style="flex-direction:row;gap:3cqw;color:${t}"><div style="position:absolute;inset:16% 10%;background:${f};border-radius:50%;border:1.2cqw solid ${a}"></div>
    ${emb(e, `width:11cqw;color:${t};position:relative`, a)}<div style="position:relative"><b class="m pf" data-w="44">${m}</b><span class="v bc" data-w="40">${va}</span></div></div>`,
  grano: ([
    ,
    ,
    m,
    va,
    d,
    f,
    t,
    a,
    e,
  ]) => `<div class="col" style="background:linear-gradient(170deg,color-mix(in srgb,${f} 88%,#fff),${f} 40%,color-mix(in srgb,${f} 84%,#000));color:${t};justify-content:flex-start;padding-top:13cqw">
    ${emb(e, `width:32cqw;color:${a}`, t)}<b class="m of" data-w="86">${m}</b><span class="cinta bc" style="background:${a};color:${claro(a) ? '#3a1408' : '#fff'};font-size:11cqw">${va}</span><small class="bc" style="font-weight:700">${d}</small>
    <svg class="fondo" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 84Q50 74 100 84V100H0z" fill="${a}"/></svg></div>`,
  cafe: ([
    ,
    ,
    m,
    va,
    d,
    f,
    t,
    a,
    e,
  ]) => `<div class="col" style="background:${f};color:${t};padding-top:8cqw">
    <div style="position:absolute;inset:24cqw 9cqw 14cqw;background:#f6e7c8"></div><div class="col" style="position:relative;color:#4a180e;height:auto">${emb(e, `width:42cqw;color:${f}`, a)}<b class="m ci" data-w="70">${m}</b><i class="regla" style="--a:${a}"></i><span class="v bc" data-w="62">${va}</span><small class="bc">${d}</small></div></div>`,
  etiq: ([
    ,
    ,
    m,
    va,
    d,
    f,
    t,
    a,
    e,
  ]) => `<div class="col" style="background:${f};color:${t};border-block:3cqw solid ${a}">
    ${emb(e, 'width:22cqw', f)}<b class="m of" data-w="88">${m}</b><span class="v bc" data-w="80">${va}</span><small class="bc">${d}</small></div>`,
  atun: ([, , m, va, , f, t, a, e]) =>
    `<div class="col" style="background:linear-gradient(${f},color-mix(in srgb,${f} 70%,#4ac0f0));color:${t};flex-direction:row;gap:4cqw">${emb(e, `width:24cqw;color:${a}`, f)}<div><b class="m of" data-w="54">${m}</b><span class="v bc" data-w="46">${va}</span></div></div>`,
  pila: ([, , m, va, , f, t, a, e]) =>
    `<div class="col" style="background:linear-gradient(${a} 26%,${f} 26%);color:${t};justify-content:flex-end;padding-bottom:16cqw">${emb(e, 'width:40cqw', f)}<b class="m of" data-w="80">${m}</b><b class="m of" data-w="46" style="color:#fff">${va}</b></div>`,
};

const fuente = (paquete, archivo, familia, peso) => {
  const b = readFileSync(`node_modules/@fontsource/${paquete}/files/${archivo}`).toString('base64');
  return `@font-face{font-family:${familia};font-weight:${peso};src:url(data:font/woff2;base64,${b})}`;
};
const css = `
${fuente('barlow-condensed', 'barlow-condensed-latin-600-normal.woff2', 'BC', 600)}
${fuente('barlow-condensed', 'barlow-condensed-latin-700-normal.woff2', 'BC', 800)}
${fuente('playfair-display', 'playfair-display-latin-900-normal.woff2', 'PF', 900)}
${fuente('cinzel', 'cinzel-latin-700-normal.woff2', 'CI', 700)}
${fuente('outfit', 'outfit-latin-800-normal.woff2', 'OF', 800)}
*{box-sizing:border-box;margin:0}body{background:transparent}
#e{container-type:size;position:relative;overflow:hidden}
.col{position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:1.2cqw;overflow:hidden}
.col>*{position:relative;flex-shrink:0}.fondo{position:absolute!important;inset:0;width:100%;height:100%;z-index:0}.col>:not(.fondo){z-index:1}
.marco::after{content:'';position:absolute;inset:2.6cqw;border:.7cqw solid var(--a);outline:.35cqw solid var(--a);outline-offset:-2cqw;pointer-events:none}
.m{display:block;line-height:.98;white-space:nowrap}.v{display:block;line-height:1;white-space:nowrap;font-weight:800;text-transform:uppercase;letter-spacing:.04em}
.pf{font-family:PF;font-weight:900}.ci{font-family:CI;font-weight:700}.of{font-family:OF;font-weight:800;letter-spacing:-.02em}.bc{font-family:BC;font-weight:600}
small{font-size:6cqw;line-height:1.05;letter-spacing:.03em}.regla{display:block;width:30cqw;height:.8cqw;background:var(--a);margin:1cqw}
.cinta{display:inline-block;padding:1.2cqw 4.5cqw;border-radius:2cqw;font-weight:800;font-size:9.5cqw;line-height:1.05;text-transform:uppercase;white-space:nowrap}
.inclinada{transform:rotate(-5deg)}.grueso{-webkit-text-stroke:2.2cqw var(--s);paint-order:stroke fill;filter:drop-shadow(0 1cqw 0 var(--s))}
.rayos{position:absolute!important;inset:0;opacity:.2;z-index:0!important}.sello{display:grid;place-items:center;width:46cqw;height:46cqw;border-radius:50%;border:1.8cqw solid}`.replace(
  /(\.\d*?[1-9])0+(?=\D)/g,
  '$1',
);

const solo = process.argv.slice(2);
const navegador = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
const p = await navegador.newPage();
const lista = [];
for (const [id, datos] of Object.entries(catalogo)) {
  const [forma, estilo, , , , f, t, a, , extra = {}] = datos;
  const prop = extra.dim ? extra.dim[0] / extra.dim[2] : proporcion[forma];
  const dibujo = estilos[estilo];
  lista.push({ id, forma, prop, fondo: f, tinta: t, acento: a, conEtiqueta: !!dibujo, ...extra });
  if (!dibujo || (solo.length && !solo.includes(id))) continue;
  const w = prop > 1 ? 1000 : Math.round(1000 * Math.max(prop, 0.55));
  const h = Math.round(w / prop);
  await p.setViewportSize({ width: w, height: h });
  let html = dibujo(datos).replace(/(\.\d*?[1-9])0+(?=\D)/g, '$1');
  if (html.includes('class="rayos"'))
    html = html.replace(
      /(<div class="rayos"[^>]*>)([\s\S]*?)(<\/div>)/,
      '$1<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" fill="currentColor" style="width:100%;height:100%;overflow:visible">$2</svg>$3',
    );
  await p.setContent(
    `<style>${css}</style><div id="e" style="width:${w}px;height:${h}px">${html}</div>`,
  );
  await p.evaluate(
    async ([h, frente]) => {
      await document.fonts.ready;
      const W = innerWidth;
      for (const e of document.querySelectorAll('[data-w]')) {
        e.style.display = 'table';
        e.style.fontSize = '100px';
        const k = ((Number(e.dataset.w) / 100) * W * frente) / e.offsetWidth;
        const tope = e.classList.contains('v') ? 0.115 : 0.3;
        e.style.fontSize = `${Math.min(100 * k, h * (e.classList.contains('v') ? 0.16 : 0.3), W * tope)}px`;
      }
      if (W / h > 1.6) document.querySelectorAll('small').forEach((x) => x.remove());
      // Si no cabe de alto, se achica todo junto
      const col = document.querySelector('.col');
      const alto = [...col.children]
        .filter((x) => getComputedStyle(x).position !== 'absolute')
        .reduce(
          (n, x) =>
            n +
            (getComputedStyle(col).flexDirection === 'row'
              ? 0
              : x.getBoundingClientRect().height + W * 0.012),
          0,
        );
      const cabe = h * 0.88 - parseFloat(getComputedStyle(col).paddingTop) * 0.8;
      if (alto > cabe)
        for (const x of col.children)
          if (getComputedStyle(x).position !== 'absolute') x.style.zoom = cabe / alto;
    },
    [h, alFrente[forma] ?? 1],
  );
  await p.screenshot({ path: `${SALIDA}/etiquetas/${id}.png`, omitBackground: true });
}
writeFileSync(`${SALIDA}/lista.json`, JSON.stringify(lista, null, 1));
await navegador.close();
console.log(lista.length, 'productos');
