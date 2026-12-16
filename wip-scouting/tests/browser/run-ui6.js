const { chromium } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:8765/index.html'); await page.waitForSelector('.sc-root'); await page.waitForTimeout(800);
  await page.goto('http://localhost:8765/index.html?tab=more').then(() => page.waitForSelector('.sc-root')); await page.waitForTimeout(250); await page.click('button:has-text("Crea y lleva torneos")'); await page.waitForTimeout(300);
  await page.click('button:has-text("+ Crear torneo")'); await page.waitForTimeout(200); await page.fill('.sc-builder input >> nth=0', 'Mi formato');
  await page.fill('.sc-builder textarea', 'A\nB\nC\nD\nE'); await page.click('.sc-builder button:has-text("+ Añadir equipos")'); await page.waitForTimeout(300);
  await page.click('.sc-builder .sc-chip:has-text("Liga + playoffs")'); await page.click('.sc-builder button:has-text("+ Añadir fase")'); await page.waitForTimeout(300);
  const prev = await page.$eval('.sc-prev', (e) => e.innerText); assert.ok(/Semifinales|Final/.test(prev) && /10 partidos/.test(prev), 'vista previa');
  await page.screenshot({ path: 'shots/builder.png', fullPage: true }); await page.click('.sc-stickybar button:has-text("Crear torneo")'); await page.waitForTimeout(600);
  let f = await page.evaluate(async () => (await window.__db.all('fixtures')).length); console.log('fix', f); assert.strictEqual(f, 10);
  // resultados: gana el local 1-0
  await page.evaluate(async () => { for (const x of await window.__db.all('fixtures')) await window.__db.put('fixtures', { ...x, homeGoals: 1, awayGoals: 0 }); });
  await page.reload(); await page.waitForSelector('.sc-root'); await page.waitForTimeout(800);
  await page.goto('http://localhost:8765/index.html?tab=more').then(() => page.waitForSelector('.sc-root')); await page.waitForTimeout(250); await page.click('button:has-text("Crea y lleva torneos")'); await page.waitForTimeout(500); await page.click('.sc-comps li'); await page.waitForTimeout(300);
  await page.screenshot({ path: 'shots/fases1.png' });
  await page.click('.sc-seg >> nth=1 >> button:has-text("Playoffs")'); await page.waitForTimeout(200); await page.click('button:has-text("Generar «Playoffs»")'); await page.waitForTimeout(600);
  const po = await page.evaluate(async () => (await window.__db.all('fixtures')).filter((x) => x.phase === 'p2').map((x) => x.homeId + '|' + x.awayId)); console.log('playoffs', po.length); assert.strictEqual(po.length, 2);
  await page.screenshot({ path: 'shots/fases2.png' });
  const fase3 = await page.locator('.sc-seg >> nth=1 >> button').count(); console.log('fases', fase3);
  // eliminar el torneo con jornadas y partidos: se va todo menos las repeticiones
  await page.click('.sc-seg >> nth=0 >> button:has-text("Datos")'); await page.waitForTimeout(200); await page.click('button:has-text("Eliminar torneo")'); await page.waitForTimeout(200); await page.click('.sc-sheet button:has-text("Eliminar")'); await page.waitForTimeout(600);
  const left = await page.evaluate(async () => ({ c: (await window.__db.all('competitions')).length, f: (await window.__db.all('fixtures')).length })); console.log('tras borrar', JSON.stringify(left)); assert.deepStrictEqual(left, { c: 0, f: 0 });
  console.log('OK ui6', JSON.stringify(errors)); assert.deepStrictEqual(errors, []); await b.close();
})();
