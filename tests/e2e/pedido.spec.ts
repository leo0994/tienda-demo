import { expect, test, type Page } from '@playwright/test';

/**
 * El recorrido completo de la demo sin servidor (ADR-0010): se bloquea
 * Firebase, así que nunca se tocan datos reales, y se usan tres pestañas
 * del mismo navegador: tienda, panel y moto.
 */
test('un pedido va de la tienda al panel y a la moto sin servidor', async ({ context }) => {
  await context.route(
    /googleapis\.com|cloudfunctions\.net|run\.app|tile\.openstreetmap\.org/,
    (r) => r.abort(),
  );
  await context.addInitScript(() => localStorage.setItem('mayorDeEdad', 'si'));
  const errores: string[] = [];
  const abrir = async (ruta: string): Promise<Page> => {
    const p = await context.newPage();
    p.on('pageerror', (e) => {
      // Aviso del navegador cuando una pestaña de fondo cancela su transición
      if (!/transition/i.test(e.message)) errores.push(e.message);
    });
    await p.goto(ruta);
    return p;
  };

  const cliente = await abrir('/es/tienda/producto/ron-tucan-anejo/');
  await cliente.getByRole('button', { name: 'Agregar al carrito' }).click();
  await expect(cliente.locator('.boton-carrito__cantidad')).toHaveText('1');
  await cliente.goto('/es/tienda/checkout/');
  await cliente.getByLabel('Nombre').fill('Ana Prueba');
  await cliente.getByLabel(/Teléfono/).fill('8888-8888');
  await cliente.locator('.leaflet-container').click();
  await expect(cliente.locator('.resumen')).toContainText(' km');
  await expect(cliente.getByText('Algo salió mal')).toHaveCount(0);
  await cliente.getByRole('button', { name: /ejemplo/ }).click();
  await cliente.locator('.resumen button[type=submit]').click();
  await expect(cliente).toHaveURL(/pedido\/\?id=local-1001/);
  await expect(cliente.locator('main')).toContainText('1001');

  const panel = await abrir('/es/admin/');
  await expect(panel.locator('main')).toContainText('Ana Prueba');
  const id = new URL(cliente.url()).searchParams.get('id');
  await panel.goto(`/es/admin/pedido/?id=${id}`);
  await panel.getByRole('button', { name: /Confirmar/ }).click();
  await panel.getByRole('button', { name: 'Empezar a preparar' }).click();
  // La otra pestaña se entera sola
  await expect(cliente.locator('main')).toContainText('Preparando');

  const moto = await abrir('/es/repartidor/');
  await expect(moto.locator('main')).toContainText('Ana Prueba');
  await moto.getByRole('button', { name: 'Salir a entregar' }).click();
  // Lleva licor: sin revisar la cédula no se puede entregar
  const entregar = moto.getByRole('button', { name: 'Marcar entregado' });
  await expect(entregar).toBeDisabled();
  await moto.getByRole('checkbox', { name: /cédula/ }).check();
  await entregar.click();
  await expect(cliente.locator('.estado-pedido')).toHaveText('Entregado');
  expect(errores).toEqual([]);
});
