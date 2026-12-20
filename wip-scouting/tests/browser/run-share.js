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
  await page.evaluate(async () => { await window.__db.del('kv', 'mig.boca1'); });
  await page.reload(); await page.waitForSelector('.sc-root'); await page.waitForTimeout(1200);
  await page.click('.sc-tabs button:nth-child(4)'); await page.waitForTimeout(300);
  await page.click('.sc-list li:first-child'); await page.waitForTimeout(400);
  const grab = async (n) => { await page.waitForFunction((k) => (window.__saved || []).length >= k, n, { timeout: 15000 }); return page.evaluate((k) => window.__saved[k - 1], n); };
  page.on('console', (m) => console.log('LOG', m.text())); await page.click('button:has-text("Compartir imagen")'); await page.waitForTimeout(2500); console.log('TOAST', await page.evaluate(() => [...document.querySelectorAll('.sc-toast,[class*=toast]')].map((e) => e.innerText).join('|'))); let f = await grab(1); require('fs').writeFileSync('shots/card.png', Buffer.from(f.b64, 'base64')); console.log('card', f.name, f.mime);
  await page.click('button:has-text("Informe PDF")'); await page.waitForTimeout(300); await page.click('.sc-sheet-foot button:not(.ghost)'); f = await grab(2); require('fs').writeFileSync('shots/informe.pdf', Buffer.from(f.b64, 'base64')); console.log('pdf', f.name, f.mime);
  console.log('OK share', JSON.stringify(errors)); assert.deepStrictEqual(errors, []); await b.close();
})();
