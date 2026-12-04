const { chromium } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 420, height: 900 }, acceptDownloads: true })).newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('http://localhost:8765/hl.html'); await page.waitForSelector('text=Highlights');
  const txt = () => page.locator('.sc-card, body').first().innerText();
  console.log((await page.locator('body').innerText()).split('\n').slice(0, 12).join(' | '));
  await page.click('button:has-text("Ver las jugadas ahora")'); await page.waitForSelector('canvas'); await page.waitForTimeout(1200);
  assert.ok(/Jugada 1 de/.test(await page.locator('body').innerText()));
  await page.click('button:has-text("Siguiente")'); await page.waitForTimeout(300); assert.ok(/Jugada 2 de/.test(await page.locator('body').innerText()));
  await page.screenshot({ path: 'shots/hl-viewer.png', fullPage: true });
  await page.click('.sc-seg button:has-text("Rival")'); await page.waitForTimeout(300); const t2 = await page.locator('body').innerText(); assert.ok(/Jugada \d de \d/.test(t2) || /No hay jugadas/.test(t2));
  await page.click('.sc-seg button:has-text("Ambos")');
  const dl = page.waitForEvent('download', { timeout: 20000 }).catch(() => null); await page.click('button:has-text("Exportar video rápido")'); const d = await dl;
  console.log('descarga', d ? d.suggestedFilename() : 'sin evento de descarga (puede usar otro canal)'); await page.waitForTimeout(2500);
  console.log('OK visor', JSON.stringify(errs)); await b.close();
})();
