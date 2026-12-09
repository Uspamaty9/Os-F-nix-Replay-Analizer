// Dos "teléfonos" (dos contextos con bases separadas) sincronizan por un GitHub simulado en memoria.
const { chromium } = require('playwright'); const assert = require('assert');
const files = new Map(); let n = 0; const shaOf = () => 'sha' + (++n);
function mock(ctx) {
  return ctx.route('https://api.github.com/**', async (route) => {
    const req = route.request(); const u = new URL(req.url()); const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const p = u.pathname.replace('/repos/o/r', ''); const J = (o, st) => route.fulfill({ status: st || 200, headers: Object.assign({ 'content-type': 'application/json' }, cors), body: JSON.stringify(o) });
    if (p === '') return J({ default_branch: 'main', permissions: { push: true } });
    if (p.startsWith('/git/trees/')) return J({ tree: [...files.entries()].map(([path, f]) => ({ path, type: 'blob', sha: f.sha })) });
    const m = p.match(/^\/contents\/(.+)$/); if (!m) return J({}, 404); const path = decodeURIComponent(m[1]).split('/').map((x) => x).join('/');
    if (req.method() === 'GET') { const f = files.get(path); if (!f) return J({}, 404); return route.fulfill({ status: 200, headers: Object.assign({ 'content-type': 'application/octet-stream' }, cors), body: f.buf }); }
    if (req.method() === 'PUT') { const b = JSON.parse(req.postData()); const ex = files.get(path); if (ex && ex.sha !== b.sha) return J({ message: 'sha mismatch' }, 409 + 13); const sha = shaOf(); files.set(path, { sha, buf: Buffer.from(b.content, 'base64') }); return J({ content: { sha } }, ex ? 200 : 201); }
    if (req.method() === 'DELETE') { const b = JSON.parse(req.postData()); const ex = files.get(path); if (!ex || ex.sha !== b.sha) return J({}, 409 + 13); files.delete(path); return J({}); }
    return J({}, 404);
  });
}
(async () => {
  const br = await chromium.launch(); const errs = [];
  async function phone() { const ctx = await br.newContext(); await mock(ctx); const pg = await ctx.newPage(); pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto('http://localhost:8765/sync.html'); await pg.evaluate(() => { S.setCfg({ repo: 'o/r', token: 'tok', auto: false }); }); return pg; }
  const A = await phone(), B = await phone();
  const sync = (pg) => pg.evaluate(async () => { const r = await S.syncNow(); return { pushed: r.pushed, pulled: r.pulled, removed: r.removed, up: r.replaysUp, down: r.replaysDown, errors: r.errors, msg: r.msg }; });
  const getAll = (pg, st) => pg.evaluate((s) => D.all(s), st);
  // A crea datos y una repetición
  await A.evaluate(async () => {
    await D.put('teams', { id: 't1', name: 'Os Fênix', createdAt: 1 }); await D.put('players', { id: 'p1', nick: 'Kevin', teamId: 't1', createdAt: 1 }); await D.put('players', { id: 'p2', nick: 'Dt', createdAt: 1 });
    await D.put('matches', { id: 'm1', name: 'Partido 1', ingestedAt: 5, parts: [{ big: 'x'.repeat(50000) }] });
    await new Promise((res, rej) => { const q = indexedDB.open('os-fenix-replays', 1); q.onupgradeneeded = () => { q.result.createObjectStore('meta', { keyPath: 'id' }); q.result.createObjectStore('data', { keyPath: 'id' }); }; q.onsuccess = () => { const d = q.result; const tx = d.transaction(['meta', 'data'], 'readwrite'); tx.objectStore('meta').put({ id: 'r1', name: 'Rep 1', signature: 'sig1', addedAt: 1 }); tx.objectStore('data').put({ id: 'r1', data: new Uint8Array([1, 2, 3, 250, 251]).buffer }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = rej; }; });
  });
  let r = await sync(A); console.log('A1', JSON.stringify(r)); assert.strictEqual(r.pushed, 4); assert.strictEqual(r.up, 1); assert.deepStrictEqual(r.errors, []);
  r = await sync(B); console.log('B1', JSON.stringify(r)); assert.strictEqual(r.pulled, 4); assert.strictEqual(r.down, 1);
  assert.strictEqual((await getAll(B, 'players')).length, 2); assert.strictEqual((await getAll(B, 'matches'))[0].parts[0].big.length, 50000);
  const bytes = await B.evaluate(() => new Promise((res) => { const q = indexedDB.open('os-fenix-replays', 1); q.onsuccess = () => { const g = q.result.transaction('data').objectStore('data').get('r1'); g.onsuccess = () => res(Array.from(new Uint8Array(g.result.data))); }; })); assert.deepStrictEqual(bytes, [1, 2, 3, 250, 251]);
  r = await sync(A); assert.strictEqual(r.pushed + r.pulled + r.removed, 0, 'sin ping-pong: ' + JSON.stringify(r)); r = await sync(B); assert.strictEqual(r.pushed + r.pulled + r.removed, 0, 'B sin cambios: ' + JSON.stringify(r));
  // B edita → A lo recibe
  await B.evaluate(() => D.put('teams', { id: 't1', name: 'Os Fênix FC', createdAt: 1, updatedAt: 50 })); r = await sync(B); assert.strictEqual(r.pushed, 1); r = await sync(A); assert.strictEqual(r.pulled, 1); assert.strictEqual((await getAll(A, 'teams'))[0].name, 'Os Fênix FC');
  // A borra un jugador → B también
  await A.evaluate(() => D.del('players', 'p2')); r = await sync(A); assert.strictEqual(r.removed, 1); r = await sync(B); assert.strictEqual(r.removed, 1); assert.strictEqual((await getAll(B, 'players')).length, 1);
  // conflicto: cambian lo mismo; gana el más reciente
  await A.evaluate(() => D.put('players', { id: 'p1', nick: 'Kevin A', teamId: 't1', createdAt: 1, updatedAt: 100 })); await B.evaluate(() => D.put('players', { id: 'p1', nick: 'Kevin B', teamId: 't1', createdAt: 1, updatedAt: 200 }));
  await sync(A); r = await sync(B); assert.strictEqual(r.pushed, 1); r = await sync(A); assert.strictEqual(r.pulled, 1); assert.strictEqual((await getAll(A, 'players'))[0].nick, 'Kevin B');
  r = await sync(B); assert.strictEqual(r.pushed + r.pulled, 0, 'estable: ' + JSON.stringify(r));
  // token inválido
  await A.evaluate(() => S.setCfg({ repo: 'x' })); const bad = await A.evaluate(async () => { try { await S.syncNow(); return 'ok'; } catch (e) { return e.message; } }); console.log('error simulado:', bad);
  assert.deepStrictEqual(errs, []); console.log('OK sincronización entre dos teléfonos'); await br.close();
})().catch((e) => { console.error('FALLÓ', e.message); process.exit(1); });
