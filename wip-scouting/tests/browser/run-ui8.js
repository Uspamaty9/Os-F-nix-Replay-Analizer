const { chromium } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:8765/index.html'); await page.waitForSelector('.sc-root'); await page.waitForTimeout(800);
  await page.goto('http://localhost:8765/index.html?tab=more').then(() => page.waitForSelector('.sc-root')); await page.waitForTimeout(250); await page.click('button:has-text("Crea y lleva torneos")'); await page.waitForTimeout(300); await page.click('button:has-text("+ Crear torneo")'); await page.waitForTimeout(300);
  assert.ok(!(await page.locator('.sc-builder .sc-order li').count()), 'sin equipos preseleccionados');
  await page.fill('.sc-builder input >> nth=0', 'Impar'); await page.fill('.sc-builder textarea', 'T1\nT2\nT3\nT4\nT5\nT6\nT7\nT8\nT9\nT10\nT11'); await page.click('.sc-builder button:has-text("+ Añadir equipos")'); await page.waitForTimeout(300);
  await page.click('.sc-builder .sc-chip:has-text("Grupos + final")'); await page.fill('.sc-builder input[type=number] >> nth=1', '3'); await page.click('.sc-builder button:has-text("Yo los pongo")'); await page.waitForTimeout(200);
  await page.selectOption('.sc-assign label >> nth=0 >> select', '2'); await page.waitForTimeout(200);
  const txt = await page.$eval('.sc-prev', (e) => e.innerText); console.log(txt.replace(/\n+/g, ' | ').slice(0, 500));
  await page.screenshot({ path: 'shots/impar.png', fullPage: true });
  await page.click('.sc-stickybar button:has-text("Crear torneo")'); await page.waitForTimeout(600);
  const r = await page.evaluate(async () => { const c = (await window.__db.all('competitions'))[0]; const fx = await window.__db.all('fixtures'); return { sizes: c.phases[0].groups.map((g) => g.teamIds.length), n: fx.length }; }); console.log(JSON.stringify(r));
  assert.deepStrictEqual(r.sizes, [3, 4, 4]); // 11 equipos, T1 movido al grupo C: A=T4,T7,T10 B=T2,T5,T8,T11 C=T3,T6,T9,T1
  console.log('OK ui8', JSON.stringify(errors)); assert.deepStrictEqual(errors, []); await b.close();
})();
