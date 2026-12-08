// Persistencia: analizar 2 repeticiones, elegir jugadores, asignar a Os Fênix, salir y volver a entrar.
const { chromium } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:8765/index.html'); await page.waitForSelector('.sc-root');
  await page.evaluate(async () => { const n1 = ['Kevin', 'Dan', 'Santi', 'Mati'], n2 = ['Rojas', 'Lopez', 'Nico', 'Axel']; await window.__ingest.ingestStats('r1', [window.__gen(1, n1, n2, 200)]); await window.__ingest.ingestStats('r2', [window.__gen(2, n1, n2, 220)]); });
  await page.reload(); await page.waitForSelector('.sc-root'); await page.waitForSelector('.sc-sheet, .sc-list li');
  await page.waitForTimeout(500);
  // marcar 3 y crear equipo
  for (const n of ['Kevin', 'Dan', 'Santi']) await page.click('.sc-list li:has-text("' + n + '")');
  await page.fill('input[placeholder^="Nombre del equipo"]', 'Os Fênix'); await page.click('button:has-text("Guardar (3)")'); await page.waitForTimeout(600);
  const state = () => page.evaluate(async () => ({ players: (await window.__db.all('players')).filter((p) => !p.ignored).map((p) => [p.nick, p.teamId]), teams: (await window.__db.all('teams')).map((t) => [t.id, t.name, !!t.own]), pend: await window.__db.getKv('pendingNewPlayers', []) }));
  const s1 = await state(); console.log('tras guardar', JSON.stringify(s1));
  assert.strictEqual(s1.players.length, 3); assert.ok(s1.players.every((p) => p[1] === s1.teams[0][0]) && s1.teams[0][2], 'asignados al equipo principal');
  // salir y volver a entrar (recarga total)
  await page.reload(); await page.waitForSelector('.sc-root'); await page.waitForTimeout(700);
  const s2 = await state(); assert.deepStrictEqual(s2.players.sort(), s1.players.sort()); assert.ok(!(await page.locator('text=Jugadores nuevos').count()), 'la hoja no vuelve a salir');
  await page.screenshot({ path: 'shots/persist-2.png', fullPage: true });
  // gestionar desde Jugadores
  await page.click('.sc-tabs >> text=Jugadores'); await page.waitForTimeout(300);
  await page.click('button:has-text("Elegir / añadir / quitar jugadores")'); await page.waitForTimeout(300); await page.click('.sc-list li:has-text("Mati")'); await page.click('button:has-text("Guardar (4)")'); await page.waitForTimeout(500);
  const s3 = await state(); assert.strictEqual(s3.players.length, 4);
  console.log('OK persistencia + gestión desde el panel', JSON.stringify(errors)); await b.close();
})();
