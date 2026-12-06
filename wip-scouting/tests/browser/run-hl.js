// Panel de highlights: modos, clips seleccionables, opciones de video y confirmación (datos sintéticos).
const { chromium } = require('playwright'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
  await page.goto('http://localhost:8765/index.html'); await page.waitForSelector('.sc-root');
  await page.evaluate(async () => { await window.__ingest.ingestStats('r0', [window.__gen(100, ['Matheus', 'Kevin', 'Santi'], ['Rojas', 'Lopez', 'Nico'], 200)]); });
  await page.waitForTimeout(500);
  await page.click('.sc-tabs button:has-text("Partidos")'); await page.waitForTimeout(200); await page.click('.sc-list li'); await page.waitForTimeout(400);
  const card = page.locator('section.sc-card:has(h3:has-text("Highlights"))'); await card.scrollIntoViewIfNeeded();
  const txt = await card.innerText(); console.log(txt.slice(0,400)); assert.ok(/Análisis/.test(txt), 'estado del análisis'); assert.ok(/exacta/.test(txt), 'sincronía exacta');
  for (const m of ['Resumen', 'Completo (largo)', 'Solo goles', 'Personalizado']) assert.ok(await card.locator('button:has-text("' + m + '")').count(), 'modo ' + m);
  for (const m of ['Corto', 'Normal', 'Largo']) assert.ok(await card.locator('button:has-text("' + m + '")').count(), 'duración ' + m);
  const n0 = await card.locator('.sc-hl-list li').count(); assert.ok(n0 > 0, 'hay clips');
  await card.locator('button:has-text("Solo goles")').click(); const nG = await card.locator('.sc-hl-list li').count(); assert.ok(nG <= n0 && nG > 0, 'solo goles filtra');
  await card.locator('button:has-text("Personalizado")').click(); assert.ok(await card.locator('button:has-text("Segundos antes")').count() === 0 && await card.locator('text=Segundos antes').count() > 0, 'opciones personalizadas');
  await card.locator('.sc-field:has-text("Número de clips") button[aria-label="más"]').click();
  await card.locator('button:has-text("Paradas")').click();
  await card.locator('button:has-text("Completo")').click();
  const first = card.locator('.sc-hl-list li').first(); await first.locator('.sc-chk').click(); assert.ok(await first.evaluate((e) => e.classList.contains('off')), 'descartar clip');
  await card.locator('summary:has-text("Opciones de video")').click(); await card.locator('button:has-text("Vertical")').click();
  await page.screenshot({ path: 'shots/hl-panel.png', fullPage: false });
  await card.locator('button:has-text("Generar video")').click(); await page.waitForSelector('.sc-sheet'); assert.ok(/clips/.test(await page.locator('.sc-sheet').innerText())); await page.click('.sc-sheet-foot .sc-btn.ghost');
  assert.ok(await card.locator('button:has-text("Generar video")').isEnabled(), 'el botón no queda bloqueado');
  assert.deepStrictEqual(errors, []); console.log('OK panel de highlights'); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
