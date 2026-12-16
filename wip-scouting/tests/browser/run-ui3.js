const { chromium } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:8765/index.html'); await page.waitForSelector('.sc-root');
  await page.evaluate(async () => {
    const db = window.__db, ing = window.__ingest;
    await db.putMany('teams', [{ id: 't_f', name: 'Os Fênix', color: '#C89A3D', own: true, createdAt: 1 }, { id: 't_r', name: 'Rival FC', color: '#3A78B5', own: false, createdAt: 1 }]);
    const n1 = ['Matheus', 'Kevin', 'Santi'], n2 = ['Rojas', 'Lopez', 'Nico'];
    await db.putMany('players', n1.map((n, i) => ({ id: 'p' + i, nick: n, aliases: [], teamId: 't_f', position: '', avatar: null, notes: '', source: 'manual', createdAt: 1 })).concat(n2.map((n, i) => ({ id: 'q' + i, nick: n, aliases: [], teamId: 't_r', position: '', avatar: null, notes: '', source: 'manual', createdAt: 1 }))));
    await db.put('competitions', { id: 'c1', name: 'Liga Fênix', type: 'liga', seasonId: null, teamIds: ['t_f', 't_r'], createdAt: 1 });
    window.__lm = {}; for (let i = 0; i < 4; i++) { const id = 'r' + i; window.__lm[id] = new Date(2026, 9, 1 + i * 3, 20, 30).getTime(); const flip = i % 2 === 1; await ing.ingestStats(id, [window.__gen(100 + i * 7, flip ? n2 : n1, flip ? n1 : n2, 160 + i * 20)]); }
  });
  await page.evaluate(async () => { for (const m of await window.__db.all('matches')) await window.__db.put('matches', { ...m, competitionId: 'c1' }); for (const c of await window.__db.all('competitions')) await window.__db.put('competitions', { ...c, format: 'liga' }); });
  await page.reload(); await page.waitForSelector('.sc-root'); await page.waitForTimeout(1000);
  await page.goto('http://localhost:8765/index.html?tab=more').then(() => page.waitForSelector('.sc-root')); await page.waitForTimeout(250); await page.click('button:has-text("Crea y lleva torneos")'); await page.waitForTimeout(300);
  const lst = await page.$eval('.sc-comps', (e) => e.innerText); console.log(lst.replace(/\n/g, ' | ')); assert.ok(!/equipos/.test(lst));
  await page.click('.sc-comps li'); await page.waitForTimeout(300); await page.screenshot({ path: 'shots/tor-tabla.png' });
  assert.ok(await page.locator('.sc-tabla').count(), 'tabla');
  console.log((await page.$eval('.sc-tabla', (e) => e.innerText)).replace(/\s+/g, ' '));
  await page.click('.sc-seg >> nth=0 >> button:has-text("Goleadores")'); await page.waitForTimeout(200); await page.screenshot({ path: 'shots/tor-gol.png' });
  await page.click('.sc-seg >> nth=0 >> button:has-text("Partidos")'); await page.waitForTimeout(200); await page.click('button:has-text("Generar calendario")'); await page.waitForTimeout(200); await page.screenshot({ path: 'shots/tor-gen.png' });
  await page.click('.sc-sheet button:has-text("Generar")'); await page.waitForTimeout(500);
  const nfx = await page.evaluate(async () => (await window.__db.all('fixtures')).length); console.log('fixtures', nfx); assert.ok(nfx >= 1);
  await page.click('.sc-seg >> nth=0 >> button:has-text("Datos")'); await page.waitForTimeout(200); await page.screenshot({ path: 'shots/tor-datos.png' });
  await page.click('button:has-text("‹ Torneos")');
  await page.click('.sc-tabs button:nth-child(4)'); await page.waitForTimeout(300); await page.click('button:has-text("Jornadas")'); await page.waitForTimeout(300); await page.screenshot({ path: 'shots/jornadas.png' });
  const loose = await page.locator('.sc-loose li').count(); console.log('loose', loose);
  if (loose) { await page.click('.sc-loose li:first-child .mid'); await page.waitForTimeout(500); await page.screenshot({ path: 'shots/abre.png' }); assert.ok(await page.locator('.sc-bigscore').count(), 'abre el partido'); }
  await page.click('.sc-tabs button:nth-child(5)'); await page.waitForTimeout(600);
  const nodes = page.locator('svg.sc-net g[style*="pointer"]'); const cnt = await nodes.count(); console.log('nodos', cnt);
  if (cnt) { await nodes.first().click(); await page.waitForTimeout(200); const t1 = await page.$eval('.sc-tapnote', (e) => e.innerText); await nodes.first().click(); await page.waitForTimeout(200); const t2 = await page.$eval('.sc-tapnote', (e) => e.innerText); await page.screenshot({ path: 'shots/red2.png' }); await nodes.first().click(); await page.waitForTimeout(200); const t3 = await page.locator('.sc-tapnote').count(); console.log(t1, '|', t2, '|', t3); assert.ok(/da /.test(t1) && /recibe/.test(t2) && t3 === 0); }
  console.log('OK ui3', JSON.stringify(errors)); assert.deepStrictEqual(errors, []); await b.close();
})();
