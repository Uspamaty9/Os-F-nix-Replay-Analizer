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
      let z = 7; const rr = () => { z = (z * 1103515245 + 12345) % 2147483648; return z / 2147483648; };
      m.rxs = m.kicks.map((k, i) => ({ k: i, team: red.includes(k.player) ? 'Red' : 'Blue', r: Object.fromEntries(red.concat(blue).filter((n) => n !== k.player).map((n, j) => { const u = rr(); return [n, u < 0.25 ? 0 : u < 0.35 ? -1 : Math.round(4 + rr() * 30 + j * 2)]; })) }));
      return m;
    };
    window.__lm = {};
    for (let i = 0; i < 4; i++) { const id = 'r' + i; window.__lm[id] = new Date(2026, 9, 1 + i * 3, 20, 30).getTime(); await ing.ingestStats(id, [addPos(window.__gen(100 + i * 7, n1, n2, 200 + i * 20), n1, n2)]); }
  });
  await page.waitForTimeout(600);
  const shot = async (name) => { await page.waitForTimeout(400); await page.screenshot({ path: out + '/' + name + '.png', fullPage: true }); };
  await page.click('.sc-tabs button:has-text("Red")'); await page.waitForTimeout(600); await page.evaluate(() => { document.querySelector('.sc-main').scrollTop = 99999; }); await shot('nuevo-4-red');
  
  
  console.log('ERRORS', JSON.stringify(errors)); await b.close();
})();
