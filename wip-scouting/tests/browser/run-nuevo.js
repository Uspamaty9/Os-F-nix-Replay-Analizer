// Capturas de lo nuevo (datos SINTÉTICOS con posiciones): Evaluar, perfil, detalle del partido con highlights.
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2] || 'shots'; const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 1700 }, deviceScaleFactor: 1.5 }); const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  await page.goto('http://localhost:8765/index.html'); await page.waitForSelector('.sc-root');
  await page.evaluate(async () => {
    const db = window.__db, ing = window.__ingest;
    await db.putMany('teams', [{ id: 't_f', name: 'Os Fênix', color: '#C89A3D', own: true, createdAt: 1 }, { id: 't_r', name: 'Rival FC', color: '#3A78B5', own: false, createdAt: 1 }]);
    const n1 = ['Matheus', 'Kevin', 'Santi', 'Dan'], n2 = ['Rojas', 'Lopez', 'Nico', 'Axel'];
    await db.putMany('players', n1.map((n, i) => ({ id: 'p' + i, nick: n, aliases: [], teamId: 't_f', position: '', avatar: null, notes: '', source: 'manual', createdAt: 1 })).concat(n2.map((n, i) => ({ id: 'q' + i, nick: n, aliases: [], teamId: 't_r', position: '', avatar: null, notes: '', source: 'manual', createdAt: 1 }))));
    const addPos = (m, red, blue) => {
      m.gx = [-370, 370]; m.kicks.forEach((k, i) => { k.t = i * 90 + 30; }); m.samp = [];
      const base = [-330, -150, 20, 180];
      for (let t = 0; t <= m.gameTicks; t += 6) { const o = {}; const ph = t / 300; red.forEach((n, i) => { o[n] = [Math.round(base[i] + 30 * Math.sin(ph + i)), Math.round(60 * Math.cos(ph * 0.7 + i))]; }); blue.forEach((n, i) => { o[n] = [Math.round(-base[i] + 30 * Math.sin(ph + i)), Math.round(60 * Math.cos(ph * 0.7 + i + 2))]; }); const kk = m.kicks[Math.min(m.kicks.length - 1, Math.floor(t / 90))]; m.samp.push([t, kk.x, kk.y, o]); }
      return m;
    };
    window.__lm = {};
    for (let i = 0; i < 4; i++) { const id = 'r' + i; window.__lm[id] = new Date(2026, 9, 1 + i * 3, 20, 30).getTime(); await ing.ingestStats(id, [addPos(window.__gen(100 + i * 7, n1, n2, 200 + i * 20), n1, n2)]); }
  });
  await page.waitForTimeout(600);
  const shot = async (name) => { await page.waitForTimeout(400); await page.screenshot({ path: out + '/' + name + '.png', fullPage: true }); };
  await page.click('.sc-tabs button:has-text("Scouting")'); await shot('nuevo-1-evaluar');
  await page.click('.sc-tabs button:has-text("Jugadores")'); await page.waitForTimeout(300); await page.click('.sc-list li:has-text("Kevin")'); await shot('nuevo-2-perfil');
  await page.click('.sc-tabs button:has-text("Partidos")'); await page.waitForTimeout(300); await page.click('.sc-list li:first-child'); await shot('nuevo-3-partido');
  console.log('ERRORS', JSON.stringify(errors)); await b.close();
})();
