const { chromium } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:8765/index.html'); await page.waitForSelector('.sc-root'); await page.waitForTimeout(800);
  await page.evaluate(async () => { const db = window.__db; await db.put('competitions', { id: 'cl', name: 'Liga Externa', type: 'liga', teamIds: [], createdAt: 1, updatedAt: 1 }); await db.put('competitions', { id: 'ct', name: 'Copa Fénix', type: 'copa', format: 'custom', phases: [{ id: 'p1', name: 'Ronda', kind: 'manual', generated: true, teamIds: [] }], teamIds: [], createdAt: 1, updatedAt: 1 }); });
  await page.reload(); await page.waitForSelector('.sc-root'); await page.waitForTimeout(900);
  await page.click('.sc-tabs button:has-text("Ligas")'); await page.waitForTimeout(400); const lg = await page.locator('.sc-view').first().innerText();
  assert.ok(lg.includes('Liga Externa') && !lg.includes('Copa Fénix'), 'Ligas solo ligas'); await page.screenshot({ path: 'shots/ligas.png' });
  await page.goto('http://localhost:8765/index.html?tab=more').then(() => page.waitForSelector('.sc-root')); await page.waitForTimeout(250); await page.click('button:has-text("Crea y lleva torneos")'); await page.waitForTimeout(400); const tr = await page.locator('.sc-comps').innerText();
  assert.ok(tr.includes('Copa Fénix') && !tr.includes('Liga Externa'), 'Torneos solo torneos');
  // crear una liga nueva desde Ligas
  await page.click('.sc-tabs button:has-text("Ligas")'); await page.waitForTimeout(300); await page.click('button:has-text("+ Nueva liga")'); await page.fill('.sc-sheet input >> nth=0', 'Liga Nueva'); await page.click('.sc-sheet button:has-text("Guardar")'); await page.waitForTimeout(400);
  const c = await page.evaluate(async () => (await window.__db.all('competitions')).map((x) => x.name + ':' + (x.format || '-')).sort()); console.log(c.join(' | ')); assert.ok(c.includes('Liga Nueva:-'));
  console.log('OK ui7', JSON.stringify(errors)); assert.deepStrictEqual(errors, []); await b.close();
})();
