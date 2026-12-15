const { chromium } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:8765/index.html'); await page.waitForSelector('.sc-root'); await page.waitForTimeout(800);
  const fxs = () => page.evaluate(async () => (await window.__db.all('fixtures')).map((f) => ({ r: f.round, g: f.group || '', ph: f.phase || '' })));
  async function crear(nombre, formato, equipos, extra) {
    await page.click('.sc-tabs button:nth-child(4)'); await page.waitForTimeout(200); await page.click('button:has-text("Ligas/Torneos")'); await page.waitForTimeout(200);
    await page.click('button:has-text("+ Crear torneo")'); await page.fill('.sc-sheet input >> nth=0', nombre); await page.click('.sc-sheet button:has-text("Siguiente")');
    await page.click('.sc-fmtopt:has-text("' + formato + '")'); if (extra) await extra(); await page.click('.sc-sheet button:has-text("Siguiente")');
    await page.fill('.sc-sheet input[placeholder^="Ej. Los Titanes"]', equipos); await page.click('.sc-sheet button:has-text("+ Añadir")'); await page.waitForTimeout(300); await page.click('.sc-sheet button:has-text("Siguiente")'); await page.waitForTimeout(200);
    await page.screenshot({ path: 'shots/wiz-' + nombre.replace(/\W/g, '') + '.png' }); await page.click('.sc-sheet button:has-text("Crear torneo")'); await page.waitForTimeout(600);
  }
  await crear('Liga A', 'Liga', 'A, B, C, D'); let f = await fxs(); console.log('liga', f.length); assert.strictEqual(f.length, 6);
  await page.screenshot({ path: 'shots/tor-liga.png' }); await page.click('button:has-text("‹ Torneos")');
  await crear('Copa B', 'Eliminación directa', 'E, F, G, H, I, J'); f = await fxs(); const copa = f.slice(6); console.log('copa r1', copa.length); assert.strictEqual(copa.length, 2);
  await page.screenshot({ path: 'shots/tor-copa.png' }); await page.click('button:has-text("‹ Torneos")');
  await crear('Grupos C', 'Grupos + eliminatoria', 'K, L, M, N, O, P, Q, R', async () => {}); f = await fxs(); const gr = f.slice(8); console.log('grupos', gr.length, [...new Set(gr.map((x) => x.g))]); assert.strictEqual(gr.length, 12); assert.ok(gr.every((x) => x.ph === 'grupos'));
  await page.click('.sc-seg >> nth=1 >> button:has-text("Tabla")'); await page.waitForTimeout(200); assert.strictEqual(await page.locator('.sc-tabla').count(), 2); await page.screenshot({ path: 'shots/tor-grupos.png' });
  console.log('OK ui5', JSON.stringify(errors)); assert.deepStrictEqual(errors, []); await b.close();
})();
