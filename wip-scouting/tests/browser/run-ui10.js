const { chromium } = require('playwright'); const assert = require('assert');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  await p.goto('http://localhost:8765/index.html?tab=more'); await p.waitForSelector('.sc-root'); await p.waitForTimeout(600);
  assert.strictEqual(await p.locator('.sc-tabs').count(), 0); assert.strictEqual((await p.locator('.sc-top h1').innerText()).toLowerCase(), 'más opciones'); await p.click('button:has-text("Papelera")'); await p.waitForTimeout(300); await p.click('.sc-x'); await p.waitForTimeout(300); assert.ok(await p.locator('button:has-text("Papelera")').count() > 0); assert.ok(await p.locator('.sc-tabs button:has-text("Más")').count() === 0);
  assert.ok(await p.locator('text=Papelera').count() > 0); console.log('OK ui10'); await b.close(); })();
