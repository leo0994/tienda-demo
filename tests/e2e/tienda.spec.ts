import { expect, test, type Page } from '@playwright/test';

// Saltar la verificación de edad salvo en la prueba que la revisa
async function comoMayorDeEdad(page: Page) {
  await page.addInitScript(() => localStorage.setItem('mayorDeEdad', 'si'));
}

test('la portada abre el selector de apps', async ({ page }) => {
  await page.goto('/es/');
  await page.getByRole('button', { name: 'Ver demo' }).first().click();
  const modal = page.getByRole('dialog', { name: '¿Qué app querés probar?' });
  await expect(modal).toBeVisible();
  await expect(modal.getByRole('link')).toHaveCount(3);
});

test('en la portada, tocar un tema cambia la vista previa', async ({ page }) => {
  await page.goto('/es/');
  const tema = page.getByRole('button', { name: 'Fútbol' });
  await tema.click();
  await expect(tema).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-temporada', 'futbol');
  await expect(page.locator('.ventana').getByText('El partido se ve en casa')).toBeVisible();
});

test('pide confirmar la mayoría de edad al entrar a la tienda', async ({ page }) => {
  await page.goto('/es/tienda/');
  const dialogo = page.getByRole('dialog', { name: '¿Sos mayor de 18 años?' });
  await expect(dialogo).toBeVisible();
  await dialogo.getByRole('button', { name: 'Sí, soy mayor de 18' }).click();
  await expect(dialogo).toBeHidden();
  await page.reload();
  await expect(dialogo).toBeHidden();
});

test('agregar al carrito actualiza el contador y se mantiene entre páginas', async ({ page }) => {
  await comoMayorDeEdad(page);
  await page.goto('/es/tienda/producto/hielo-glaciar/');
  await page.getByRole('button', { name: 'Agregar uno' }).click();
  await page.getByRole('button', { name: 'Agregar al carrito' }).click();
  await expect(page.locator('.boton-carrito__cantidad')).toHaveText('2');
  await page.goto('/es/tienda/carrito/');
  await expect(page.getByRole('link', { name: 'Hielo Glaciar' }).first()).toBeVisible();
  await expect(page.locator('.boton-carrito__cantidad')).toHaveText('2');
});

test('el carrito avisa cuánto falta para el envío gratis', async ({ page }) => {
  await comoMayorDeEdad(page);
  await page.goto('/es/tienda/producto/hielo-glaciar/');
  await page.getByRole('button', { name: 'Agregar al carrito' }).click();
  await page.goto('/es/tienda/carrito/');
  await expect(page.getByText(/Te faltan .* para envío gratis/)).toBeVisible();
});

test('la búsqueda ignora las tildes', async ({ page }) => {
  await comoMayorDeEdad(page);
  await page.goto('/es/tienda/buscar/?q=tucan anejo');
  await expect(page.getByRole('link', { name: 'Ron Tucán Añejo 7 años' }).first()).toBeVisible();
});

test('los filtros de una sección reducen la lista', async ({ page }) => {
  await comoMayorDeEdad(page);
  await page.goto('/es/tienda/seccion/licores/');
  const contador = page.getByText(/^\d+ productos$/);
  const antes = Number((await contador.textContent())?.split(' ')[0]);
  await page.getByLabel('En oferta').check();
  await expect(contador).not.toHaveText(`${antes} productos`);
});

test('el idioma cambia y se recuerda en la raíz', async ({ page }) => {
  await page.goto('/es/');
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/open online/i);
  await page.goto('/');
  await expect(page).toHaveURL(/\/en\/$/);
});

test('el modo oscuro se guarda', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/es/');
  await page.getByRole('button', { name: 'Cambiar entre modo claro y oscuro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro');
});

test('en el celular, el menú muestra las secciones', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'El menú hamburguesa es solo del celular');
  await comoMayorDeEdad(page);
  await page.goto('/es/tienda/');
  await page.getByRole('button', { name: 'Abrir el menú' }).click();
  const menu = page.locator('[data-menu-movil]');
  await expect(menu.getByRole('link', { name: 'Ver todos los productos' })).toBeVisible();
  await menu.getByRole('link', { name: /Cervezas/ }).click();
  await expect(page).toHaveURL(/seccion\/cervezas/);
});

test('ninguna página de la tienda llama a Firebase sin entrar a la demo', async ({ page }) => {
  await comoMayorDeEdad(page);
  const llamadas: string[] = [];
  page.on('request', (r) => {
    if (/googleapis\.com|firebaseio|cloudfunctions/.test(r.url())) llamadas.push(r.url());
  });
  for (const ruta of [
    '/es/tienda/',
    '/es/tienda/seccion/licores/',
    '/es/tienda/producto/ron-tucan-anejo/',
  ]) {
    await page.goto(ruta);
  }
  expect(llamadas).toEqual([]);
});

test('el banner carga solo el video del tema activo y corre siempre', async ({ page }) => {
  await comoMayorDeEdad(page);
  await page.addInitScript(() => localStorage.setItem('temaDemo', 'navidad'));
  const videos = new Set<string>();
  page.on('request', (r) => {
    if (/\/temas\/.*\.(webm|mp4)/.test(r.url())) videos.add(new URL(r.url()).pathname);
  });
  await page.goto('/es/tienda/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Brindá esta Navidad');
  const video = page.locator('.fondo-video video');
  await expect(video).toHaveCount(1);
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true);
  expect([...videos].every((v) => v.startsWith('/temas/navidad'))).toBe(true);
  expect(await video.evaluate((v: HTMLVideoElement) => [v.muted, v.loop, v.controls])).toEqual([
    true,
    true,
    false,
  ]);
});

test('con "reducir movimiento" queda la imagen y no se baja el video', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await comoMayorDeEdad(page);
  await page.goto('/es/tienda/');
  await expect(page.locator('.fondo-video video')).toHaveCount(0);
  for (const lienzo of await page.locator('[data-ambiente]').all())
    await expect(lienzo).toBeHidden();
});

test('a medianoche del 1 de enero la cuenta regresiva saluda', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-01T05:59:58Z') });
  await page.goto('/es/tienda/');
  const saludo = page.locator('[data-solo-temporada="anio-nuevo"] [data-llegada]');
  await expect(saludo).toBeHidden();
  await page.clock.runFor(4000);
  await expect(saludo).toHaveText('¡Feliz 2027!');
  // El 2 de enero sigue el saludo: no empieza a contar los 364 días que faltan
  await page.clock.setFixedTime(new Date('2027-01-02T18:00:00Z'));
  await page.reload();
  await expect(saludo).toHaveText('¡Feliz 2027!');
});

test('dentro de muchos años, cada fecha trae su tema sin volver a publicar', async ({ page }) => {
  await page.clock.install({ time: new Date('2045-12-20T18:00:00Z') });
  for (const [fecha, tema] of [
    ['2045-12-20', 'navidad'],
    ['2045-12-31', 'anio-nuevo'],
    ['2048-02-10', 'amor'],
    ['2060-04-16', 'semana-santa'], // Pascua: 18 de abril de 2060
    ['2060-10-31', 'halloween'],
  ]) {
    await page.clock.setFixedTime(new Date(`${fecha}T18:00:00Z`));
    await page.goto('/es/tienda/');
    await expect(page.locator('html')).toHaveAttribute('data-temporada', tema!);
  }
  await expect(page.locator('[data-anio]').first()).toHaveText('2060');
});

test('cambiar de tema cambia título, colección y video sin recargar', async ({ page }) => {
  await comoMayorDeEdad(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem('temaDemo')) localStorage.setItem('temaDemo', 'verano');
  });
  await page.goto('/es/tienda/');
  await page.locator('[data-selector-temporada]').selectOption('amor');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Brindá con quien querés');
  await expect(page.locator('[data-fondo-video="amor"] video')).toHaveCount(1);
  await expect(page.locator('.fondo-video video')).toHaveCount(1);
  await expect(page.locator('#destacados')).toContainText('Vino Garza Blanca');
});
