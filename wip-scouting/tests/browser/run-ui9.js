const { chromium } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  await page.goto('http://localhost:8765/index.html'); await page.waitForSelector('.sc-root'); await page.waitForTimeout(800);
  await page.goto('http://localhost:8765/index.html?tab=more').then(() => page.waitForSelector('.sc-root')); await page.waitForTimeout(250); await page.click('button:has-text("Crea y lleva torneos")'); await page.waitForTimeout(300); await page.click('button:has-text("+ Crear torneo")'); await page.waitForTimeout(300);
  for (const y of [0, 400, 100000]) {
    await page.evaluate((yy) => { document.querySelector('.sc-main').scrollTop = yy; }, y); await page.waitForTimeout(150); await page.screenshot({ path: 'shots/sticky' + y + '.png' });
    const r = await page.evaluate(() => { const m = document.querySelector('.sc-main').getBoundingClientRect(), s = document.querySelector('.sc-stickybar').getBoundingClientRect(); return { dBottom: Math.round(m.bottom - s.bottom), dLeft: Math.round(s.left - m.left), dRight: Math.round(m.right - s.right) }; });
    console.log(y, JSON.stringify(r)); assert.strictEqual(r.dBottom, 0);
    await page.screenshot({ path: 'shots/sticky' + y + '.png' });
  }
  await b.close(); console.log('OK ui9');
})();
