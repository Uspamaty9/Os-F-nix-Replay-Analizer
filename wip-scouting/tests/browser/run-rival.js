// Los rivales no salen en «Analizando» ni se pueden elegir como equipo analizado.
const { chromium } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 390, height: 900 } })).newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:8765/index.html'); await page.waitForSelector('.sc-root');
  await page.evaluate(async () => { await window.__db.putMany('teams', [{ id: 'tA', name: 'Os Fênix', color: '#C89A3D', own: true, createdAt: 1 }, { id: 'tB', name: 'Boca de cali', color: '#3A78B5', own: false, createdAt: 2 }]); localStorage.setItem('sc.focus', 'tB'); });
  await page.reload(); await page.waitForSelector('.sc-focus'); await page.waitForTimeout(600);
  const chips = await page.locator('.sc-focus .sc-chip').allInnerTexts(); console.log('chips', JSON.stringify(chips));
  assert.ok(chips.some((c) => c.includes('Os Fênix')) && !chips.some((c) => c.includes('Boca')), 'solo equipos propios');
  assert.ok(!(await page.locator('.sc-chip.on:has-text("Boca")').count()), 'el foco no queda en un rival');
  console.log('OK rivales fuera de Analizando', JSON.stringify(errors)); await b.close();
})();
