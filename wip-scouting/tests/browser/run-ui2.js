const { chromium } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:8765/index.html'); await page.waitForSelector('.sc-root');
  await page.evaluate(async () => {
    const db = window.__db, ing = window.__ingest;
    await db.putMany('teams', [{ id: 't_f', name: 'Os Fênix', color: '#C89A3D', own: true, createdAt: 1 }, { id: 't_r', name: 'Boca de cali', color: '#3A78B5', own: false, createdAt: 1 }]);
    const n1 = ['Matheus', 'Kevin', 'Santi'], n2 = ['Rojas', 'Lopez', 'Nico'];
    await db.putMany('players', n1.map((n, i) => ({ id: 'p' + i, nick: n, aliases: [], teamId: 't_f', position: '', avatar: null, notes: '', source: 'manual', createdAt: 1 })).concat(n2.map((n, i) => ({ id: 'q' + i, nick: n, aliases: [], teamId: 't_r', position: '', avatar: null, notes: '', source: 'manual', createdAt: 1 }))));
    await db.put('competitions', { id: 'c1', name: 'Liga Fênix', type: 'liga', seasonId: null, teamIds: ['t_f', 't_r'], createdAt: 1 });
    window.__lm = {}; for (let i = 0; i < 4; i++) { const id = 'r' + i; window.__lm[id] = new Date(2026, 9, 1 + i * 3, 20, 30).getTime(); const flip = i % 2 === 1; await ing.ingestStats(id, [window.__gen(100 + i * 7, flip ? n2 : n1, flip ? n1 : n2, 160 + i * 20)]); }
  });
  await page.evaluate(async () => { await window.__db.del('kv', 'mig.boca1'); await window.__db.put('fixtures', { id: 'fx1', competitionId: 'c1', round: '1', homeId: 't_r', awayId: 't_f', createdAt: 1 }); });
  await page.reload(); await page.waitForSelector('.sc-root'); await page.waitForTimeout(1200);
  const st = await page.evaluate(async () => ({ teams: (await window.__db.all('teams')).map((t) => t.name), fx: (await window.__db.all('fixtures')).length, comp: (await window.__db.all('competitions'))[0].teamIds, ms: (await window.__db.all('matches')).length, trash: (await window.__db.all('trash')).length }));
  console.log(JSON.stringify(st)); assert.deepStrictEqual(st.teams, ['Os Fênix']); assert.strictEqual(st.fx, 0); assert.deepStrictEqual(st.comp, ['t_f']); assert.strictEqual(st.ms, 4); assert.strictEqual(st.trash, 1);
  await page.click('.sc-tabs button:nth-child(4)'); await page.waitForTimeout(300);
  assert.ok(!(await page.locator('button:has-text("Seleccionar")').count()), 'sin boton Seleccionar suelto');
  await page.click('.sc-dots'); await page.screenshot({ path: 'shots/menu.png' }); await page.click('.sc-menu button:has-text("Seleccionar")'); await page.screenshot({ path: 'shots/selbar.png' }); assert.ok(await page.locator('.sc-selbar button:has-text("Listo")').count()); await page.click('.sc-selbar button:has-text("Listo")');
  await page.click('.sc-list li:first-child'); await page.waitForTimeout(300); await page.click('.sc-pencil'); await page.fill('.sc-sheet input >> nth=1', 'Los Titanes'); await page.screenshot({ path: 'shots/ren.png' }); await page.click('.sc-sheet button:has-text("Guardar")'); await page.waitForTimeout(400);
  const bn = await page.$eval('.sc-bigscore', (e) => e.innerText); console.log(bn.replace(/\n/g, ' ')); assert.ok(bn.includes('Los Titanes'));
  await page.click('.sc-link.back'); await page.waitForTimeout(200); await page.click('.sc-tabs button:nth-child(4)'); await page.click('button:has-text("Integrantes")'); await page.waitForTimeout(300); await page.screenshot({ path: 'shots/roster.png' });
  console.log('OK ui2', JSON.stringify(errors)); assert.deepStrictEqual(errors, []); await b.close();
})();
