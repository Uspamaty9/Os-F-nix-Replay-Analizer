const { chromium } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5 })).newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:8765/index.html'); await page.waitForSelector('.sc-root'); await page.click('.sc-tabs button:has-text("Partidos")'); await page.waitForTimeout(300);
  assert.strictEqual(await page.locator('.sc-seg button:has-text("Equipos")').count(), 0, 'ya no hay pestaña Equipos'); await page.click('.sc-seg button:has-text("Integrantes")'); await page.waitForTimeout(300);
  await page.screenshot({ path: 'shots/roster-0.png' });
  await page.fill('input[maxlength="30"]', 'Os Fênix'); await page.click('button:has-text("Crear mi equipo")'); await page.waitForTimeout(500);
  await page.evaluate(async () => { const db = window.__db; const t = (await db.all('teams'))[0]; await db.putMany('players', ['Kevin', 'Dan', 'Santi'].map((n, i) => ({ id: 'p' + i, nick: n, aliases: [], teamId: t.id, position: i ? '' : 'Delantero', avatar: null, notes: '', source: 'manual', createdAt: 1 }))); await db.put('teams', { id: 'tr', name: 'Rival FC', color: '#3A78B5', own: false, createdAt: 1 }); await db.put('players', { id: 'q1', nick: 'Rojas', aliases: [], teamId: 'tr', position: '', avatar: null, notes: '', source: 'manual', createdAt: 1 }); });
  await page.waitForTimeout(600); await page.screenshot({ path: 'shots/roster-1.png' });
  const txt = await page.locator('.sc-view').innerText(); assert.ok(txt.includes('Kevin') && txt.includes('Santi') && !txt.includes('Rojas') && !txt.includes('Rival FC'), 'solo integrantes de mi equipo');
  console.log('OK integrantes', JSON.stringify(errors)); await b.close();
})();
