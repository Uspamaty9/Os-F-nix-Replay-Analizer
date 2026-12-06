// Barra de eventos sobre la barra de tiempo de la repetición (motor simulado): marcas de goles, salto al tocar y momentum.
const { chromium } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  await page.goto('http://localhost:8765/index.html'); await page.waitForSelector('.sc-root');
  await page.evaluate(async () => { await window.__ingest.ingestStats('r0', [window.__gen(100, ['Matheus', 'Kevin', 'Santi'], ['Rojas', 'Lopez', 'Nico'], 200)]); });
  await page.waitForTimeout(500);
  const r = await page.evaluate(async () => {
    const ms = await window.__db.all('matches'); const id = ms[0].id;
    document.body.insertAdjacentHTML('beforeend', '<div class="replay-controls-view" style="position:fixed;z-index:9999;bottom:300px;left:0;right:0;display:flex"><div class="timebar" style="flex:1;height:36px;background:#333"><div class="barbg"></div></div></div>');
    window.__fenixCurrentId = id; window.__seeks = []; window.__fenixRep = { len: 420000, t: 0, seek: (t) => window.__seeks.push(t) };
    window.__fenixEventBar.install(); await new Promise((r) => setTimeout(r, 2500));
    const bs = Array.from(document.querySelectorAll('.fx-ev button')); bs[0] && bs[0].click();
    return { n: bs.length, titles: bs.map((x) => x.title).slice(0, 4), seeks: window.__seeks, canvas: !!document.querySelector('.fx-ev canvas') };
  });
  console.log(JSON.stringify(r)); assert.ok(r.canvas, 'momentum'); assert.ok(r.n > 0, 'hay marcas'); assert.strictEqual(r.seeks.length, 1, 'tocar salta');
  await page.locator('.replay-controls-view').screenshot({ path: '/tmp/evbar.png' });
  assert.deepStrictEqual(errors, []); console.log('OK barra de eventos'); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
