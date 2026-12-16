// Temporadas + eliminación directa: generar ronda 1 y avanzar ganadores.
const { chromium } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 390, height: 900 } })).newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:8765/index.html'); await page.waitForSelector('.sc-root');
  await page.evaluate(async () => { const db = window.__db; const T = ['A', 'B', 'C', 'D'].map((n) => ({ id: 't' + n, name: 'Eq ' + n, color: '#888', own: n === 'A', createdAt: 1 })); await db.putMany('teams', T); await db.put('seasons', { id: 's1', name: 'Temporada 1', createdAt: 1 }); await db.put('competitions', { id: 'c1', name: 'Copa', type: 'copa', seasonId: 's1', teamIds: T.map((t) => t.id), createdAt: 1 , format: 'copa' }); });
  await page.click('.sc-tabs button:has-text("Equipo")'); await page.click('.sc-seg button:has-text("Temporadas")'); await page.waitForTimeout(300);
  assert.ok((await page.locator('.sc-view').innerText()).includes('Temporada 1'));
  await page.goto('http://localhost:8765/index.html?tab=more').then(() => page.waitForSelector('.sc-root')); await page.waitForTimeout(250); await page.click('button:has-text("Crea y lleva torneos")'); await page.waitForTimeout(400); await page.click('.sc-comps li:has-text("Copa")'); await page.click('button:has-text("Generar ronda 1")'); await page.waitForTimeout(500);
  let fx = await page.evaluate(() => window.__db.all('fixtures')); assert.strictEqual(fx.length, 2);
  await page.evaluate(async () => { const f = await window.__db.all('fixtures'); await window.__db.putMany('fixtures', f.map((x) => ({ ...x, homeGoals: '3', awayGoals: '1' }))); }); await page.waitForTimeout(500);
  await page.click('button:has-text("Avanzar ganadores")'); await page.waitForTimeout(500);
  fx = await page.evaluate(() => window.__db.all('fixtures')); assert.strictEqual(fx.length, 3); const r2 = fx.find((f) => f.round === '2'); assert.ok(r2 && ['tA', 'tC'].includes(r2.homeId) && ['tA', 'tC'].includes(r2.awayId));
  await page.screenshot({ path: 'shots/copa.png', fullPage: true });
  console.log('OK temporadas + avance de ronda', JSON.stringify(errors)); await b.close();
})();
