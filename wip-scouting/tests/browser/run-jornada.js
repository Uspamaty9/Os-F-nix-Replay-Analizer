const { chromium } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:8765/index.html'); await page.waitForSelector('.sc-root');
  await page.evaluate(async () => { const db = window.__db; await db.putMany('teams', [{ id: 't_f', name: 'Os Fênix', color: '#C89A3D', own: true, createdAt: 1 }]); await db.put('competitions', { id: 'c1', name: 'Microhax', type: 'liga', seasonId: null, teamIds: ['t_f'], createdAt: 1 }); });
  await page.waitForTimeout(400); await page.click('.sc-tabs button:has-text("Equipo")'); await page.waitForTimeout(300);
  await page.click('button:has-text("Jornadas")'); await page.waitForTimeout(300); await page.click('button:has-text("Programar")'); await page.waitForTimeout(300);
  await page.selectOption('.sc-sheet select >> nth=0', 'c1');
  await page.fill('.sc-sheet input[placeholder="Escribe el nombre del equipo"] >> nth=1', 'Los Titanes'); await page.screenshot({ path: 'shots/jornada.png' });
  await page.click('.sc-sheet button:has-text("Guardar")'); await page.waitForTimeout(400);
  const st = await page.evaluate(async () => ({ teams: (await window.__db.all('teams')).map((t) => t.name), comp: (await window.__db.all('competitions'))[0].teamIds.length, fx: (await window.__db.all('fixtures')).length }));
  console.log(JSON.stringify(st)); assert.deepStrictEqual(st.teams.sort(), ['Los Titanes', 'Os Fênix']); assert.strictEqual(st.comp, 2); assert.strictEqual(st.fx, 1);
  console.log('OK jornada con equipo escrito', JSON.stringify(errors)); await b.close();
})();
