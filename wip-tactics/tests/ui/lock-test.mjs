// Bloqueo de elementos: no se arrastran ni se borran hasta desbloquear.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'node:child_process'; import assert from 'node:assert/strict';
const srv = spawn('python3', ['-m', 'http.server', '8773'], { cwd: process.argv[2], stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 600));
const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1280, height: 760 } })).newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
await pg.goto('http://localhost:8773/index.html'); await pg.waitForSelector('.tx-root[data-ready="1"]');
const r = await pg.evaluate(() => {
  const c = window.__ctl; c.addPlayer(-100, 0); c.addPlayer(100, 0); c.selectAll && c.selectAll();
  const ids = c.doc.players.map((p) => p.id); c.sel = { players: new Set(ids), shapes: new Set() };
  c.lockSelection(true); const locked = c.doc.players.every((p) => p.locked);
  c.sel = { players: new Set(ids), shapes: new Set() }; c.deleteSelection(); const afterDel = c.doc.players.length;
  c.sel = { players: new Set(ids), shapes: new Set() }; c.lockSelection(false); c.sel = { players: new Set(ids), shapes: new Set() }; c.deleteSelection();
  return { locked, afterDel, final: c.doc.players.length };
});
console.log(JSON.stringify(r)); assert.deepEqual(r, { locked: true, afterDel: 2, final: 0 });
console.log('OK bloqueo', JSON.stringify(errs)); await b.close(); srv.kill();
