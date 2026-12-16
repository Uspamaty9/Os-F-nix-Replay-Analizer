const { chromium } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:8765/index.html'); await page.waitForSelector('.sc-root'); await page.waitForTimeout(800);
  const fxs = () => page.evaluate(async () => (await window.__db.all('fixtures')).map((f) => ({ r: f.round, g: f.group || '', ph: f.phase || '' })));
  async function crear(nombre, formato, equipos, extra) {
    await page.goto('http://localhost:8765/index.html?tab=more').then(() => page.waitForSelector('.sc-root')); await page.waitForTimeout(250); await page.click('button:has-text("Crea y lleva torneos")'); await page.waitForTimeout(300);
    await page.click('button:has-text("+ Crear torneo")'); await page.waitForTimeout(200); await page.fill('.sc-builder input >> nth=0', nombre);
    await page.fill('.sc-builder textarea', equipos.split(',').join('\n')); await page.click('.sc-builder button:has-text("+ Añadir equipos")'); await page.waitForTimeout(300);
    await page.click('.sc-builder .sc-chip:has-text("' + formato + '")'); if (extra) await extra(); await page.waitForTimeout(200);
    await page.screenshot({ path: 'shots/pag-' + nombre.replace(/\W/g, '') + '.png', fullPage: true }); await page.click('.sc-stickybar button:has-text("Crear torneo")'); await page.waitForTimeout(600);
  }
  await crear('Liga A', 'Liga', 'A, B, C, D, E'); let f = await fxs(); console.log('liga', f.length); assert.strictEqual(f.length, 10);
  await page.screenshot({ path: 'shots/tor-liga.png' }); await page.click('button:has-text("‹ Torneos")');
  await crear('Copa B', 'Copa', 'F, G, H, I, J, K'); f = await fxs(); const copa = f.slice(10); console.log('copa r1', copa.length); assert.strictEqual(copa.length, 2);
  await page.screenshot({ path: 'shots/tor-copa.png' }); await page.click('button:has-text("‹ Torneos")');
  await crear('Grupos C', 'Grupos + final', 'L, M, N, O, P, Q, R', async () => { await page.fill('.sc-builder input[type=number] >> nth=1', '3'); }); f = await fxs(); const gr = f.slice(12); console.log('grupos', gr.length, [...new Set(gr.map((x) => x.g))]); assert.strictEqual(gr.length, 5);
  assert.strictEqual(await page.locator('.sc-tabla').count(), 3); await page.screenshot({ path: 'shots/tor-grupos.png' });
  console.log('OK ui5', JSON.stringify(errors)); assert.deepStrictEqual(errors, []); await b.close();
})();
