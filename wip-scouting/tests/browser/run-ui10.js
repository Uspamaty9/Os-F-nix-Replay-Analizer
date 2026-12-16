const { chromium } = require('playwright'); const assert = require('assert');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  await p.goto('http://localhost:8765/index.html?tab=more'); await p.waitForSelector('.sc-root'); await p.waitForTimeout(600);
  assert.strictEqual(await p.locator('.sc-tabs button').count(), 6); assert.ok(await p.locator('.sc-tabs button:has-text("Más")').count() === 0);
  assert.ok(await p.locator('text=Crea y lleva torneos').count() > 0); console.log('OK ui10'); await b.close(); })();
