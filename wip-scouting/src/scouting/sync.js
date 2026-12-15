// Equipo en la nube con GitHub: varias personas ven los mismos datos sin servidor propio.
// Todo va a un repositorio PRIVADO de GitHub (API REST con fetch; sin librerías). Formato en el repositorio:
//   data/<almacén>/<id>.json   equipos, jugadores, temporadas, competiciones, calendarios, partidos y valoraciones (un archivo por registro)
//   replays/<id>.hbr2 + .json  repeticiones originales y su ficha (se suben una sola vez)
// Resolución: por registro. Si solo cambió uno de los lados, gana ese; si cambiaron los dos, gana el más reciente (updatedAt/ingestedAt/createdAt).
// El estado de lo ya sincronizado vive en localStorage (no se toca el motor ni las bases de datos existentes).
import * as db from './db';

export const SYNC_STORES = ['teams', 'players', 'seasons', 'competitions', 'fixtures', 'matches', 'ratings'];
const CFG_KEY = 'fx.sync.cfg', META_KEY = 'fx.sync.meta', RDB = 'os-fenix-replays';

export function getCfg() { try { return Object.assign({ repo: '', token: '', branch: '', up: true, down: true, auto: true, api: 'https://api.github.com', last: 0, lastMsg: '' }, JSON.parse(localStorage.getItem(CFG_KEY) || '{}')); } catch (e) { return { repo: '', token: '', branch: '', up: true, down: true, auto: true, api: 'https://api.github.com', last: 0, lastMsg: '' }; } }
export function setCfg(patch) { const c = Object.assign(getCfg(), patch); try { localStorage.setItem(CFG_KEY, JSON.stringify(c)); } catch (e) { /* sin almacenamiento */ } return c; }
function loadMeta() { try { return JSON.parse(localStorage.getItem(META_KEY) || '{}'); } catch (e) { return {}; } }
function saveMeta(m) { try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (e) { /* sin almacenamiento */ } }
export const isConfigured = () => { const c = getCfg(); return !!(c.repo && c.token); };
export function disconnect() { try { localStorage.removeItem(CFG_KEY); localStorage.removeItem(META_KEY); } catch (e) { /* nada */ } }

// hash rápido (cyrb53) de un texto
export function hashStr(s) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const ch = s.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
const stamp = (r) => (r && (r.updatedAt || r.ingestedAt || r.createdAt)) || 0;
function b64OfBytes(buf) { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
function b64OfText(t) { return b64OfBytes(new TextEncoder().encode(t)); }
const pathOf = (store, id) => 'data/' + store + '/' + encodeURIComponent(id) + '.json';

class GhError extends Error { constructor(msg, status) { super(msg); this.status = status; } }

function client(cfg) {
  const base = cfg.api.replace(/\/$/, '') + '/repos/' + cfg.repo;
  const H = (extra) => Object.assign({ Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, extra || {});
  async function call(url, opt, tries) {
    let res; try { res = await fetch(url, opt); } catch (e) { throw new GhError('Sin conexión con GitHub', 0); }
    if (res.status === 401) throw new GhError('El token no es válido o venció', 401);
    if (res.status === 403 || res.status === 429) { const rem = res.headers.get('x-ratelimit-remaining'); if (rem === '0') throw new GhError('GitHub pide esperar un rato (límite de peticiones)', 403); if (res.status === 403) throw new GhError('El token no tiene permiso de escritura en ese repositorio', 403); }
    if ((res.status === 409 || res.status >= 500) && (tries || 0) < 3) { await new Promise((r) => setTimeout(r, 600 * ((tries || 0) + 1))); return call(url, opt, (tries || 0) + 1); }
    return res;
  }
  return {
    async info() { const r = await call(base, { headers: H() }); if (r.status === 404) throw new GhError('No encuentro ese repositorio (¿nombre bien escrito y token con acceso a él?)', 404); if (!r.ok) throw new GhError('GitHub respondió ' + r.status, r.status); return r.json(); },
    async tree(branch) {
      const r = await call(base + '/git/trees/' + encodeURIComponent(branch) + '?recursive=1', { headers: H() });
      if (r.status === 404 || r.status === 409) return {}; // repositorio vacío o sin esa rama
      if (!r.ok) throw new GhError('GitHub respondió ' + r.status, r.status);
      const j = await r.json(); const m = {}; (j.tree || []).forEach((t) => { if (t.type === 'blob') m[t.path] = t.sha; }); return m;
    },
    async raw(path, branch, asBuf) { const r = await call(base + '/contents/' + path.split('/').map(encodeURIComponent).join('/') + '?ref=' + encodeURIComponent(branch), { headers: H({ Accept: 'application/vnd.github.raw+json' }) }); if (!r.ok) throw new GhError('No pude leer ' + path + ' (' + r.status + ')', r.status); return asBuf ? r.arrayBuffer() : r.text(); },
    async put(path, b64, sha, branch, msg) {
      const body = { message: msg || 'sync', content: b64, branch }; if (sha) body.sha = sha;
      const r = await call(base + '/contents/' + path.split('/').map(encodeURIComponent).join('/'), { method: 'PUT', headers: H({ 'Content-Type': 'application/json' }), body: JSON.stringify(body) });
      if (!r.ok) throw new GhError('No pude subir ' + path + ' (' + r.status + ')', r.status); const j = await r.json(); return j.content && j.content.sha;
    },
    async del(path, sha, branch) { const r = await call(base + '/contents/' + path.split('/').map(encodeURIComponent).join('/'), { method: 'DELETE', headers: H({ 'Content-Type': 'application/json' }), body: JSON.stringify({ message: 'borrar', sha, branch }) }); if (!r.ok && r.status !== 404) throw new GhError('No pude borrar ' + path + ' (' + r.status + ')', r.status); },
  };
}

// ---- repeticiones (base de datos propia del historial) ----
function rdb() { return new Promise((res, rej) => { const q = indexedDB.open(RDB, 1); q.onupgradeneeded = () => { const d = q.result; if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'id' }); if (!d.objectStoreNames.contains('data')) d.createObjectStore('data', { keyPath: 'id' }); }; q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
const rw = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function metaStoreName(d) { return d.objectStoreNames.contains('meta') ? 'meta' : Array.from(d.objectStoreNames)[0]; }
async function localReplays() { const d = await rdb(); try { const ms = await metaStoreName(d); return await rw(d.transaction(ms).objectStore(ms).getAll()); } finally { d.close(); } }
async function replayBytes(id) { const d = await rdb(); try { const r = await rw(d.transaction('data').objectStore('data').get(id)); return r ? r.data : null; } finally { d.close(); } }
async function saveReplay(meta, bytes) {
  const d = await rdb(); try { const ms = await metaStoreName(d); const tx = d.transaction([ms, 'data'], 'readwrite'); tx.objectStore(ms).put(meta); tx.objectStore('data').put({ id: meta.id, data: bytes }); await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }); } finally { d.close(); }
}

let running = null;
export const isSyncing = () => !!running;
const emit = (store) => { try { window.dispatchEvent(new CustomEvent(db.CHANGED, { detail: { store, fromSync: true } })); } catch (e) { /* nada */ } };

export function syncNow(onProgress) {
  if (running) return running;
  running = (async () => {
    const cfg = getCfg(); if (!cfg.repo || !cfg.token) throw new GhError('Falta el repositorio o el token', 0);
    const say = (t) => { try { onProgress && onProgress(t); } catch (e) { /* nada */ } };
    const gh = client(cfg); const out = { pushed: 0, pulled: 0, removed: 0, replaysUp: 0, replaysDown: 0, errors: [] };
    say('Conectando con GitHub…');
    const info = await gh.info(); const branch = cfg.branch || info.default_branch || 'main';
    if (info.permissions && info.permissions.push === false) throw new GhError('Tu token solo puede leer ese repositorio: necesita permiso de escritura (Contents: Read and write)', 403);
    say('Comparando…'); let remote = await gh.tree(branch); const meta = loadMeta(); const touched = new Set();
    const setMeta = (p, sha, h) => { meta[p] = { sha, h }; };

    for (const store of SYNC_STORES) {
      const local = await db.all(store); const seen = new Set();
      for (const rec of local) {
        const p = pathOf(store, rec.id); seen.add(p); const text = JSON.stringify(rec); const h = hashStr(text); const m = meta[p]; const r = remote[p];
        try {
          if (!r) { // no está en GitHub
            if (m && h === m.h) { await db.del(store, rec.id); delete meta[p]; out.removed++; touched.add(store); continue; } // lo borró el otro lado
            const sha = await gh.put(p, b64OfText(text), null, branch, 'añadir ' + store); setMeta(p, sha, h); remote[p] = sha; out.pushed++; continue;
          }
          if (m && r === m.sha && h === m.h) continue; // igual que la última vez
          if (m && r === m.sha) { const sha = await gh.put(p, b64OfText(text), r, branch, 'cambio ' + store); setMeta(p, sha, h); remote[p] = sha; out.pushed++; continue; } // solo cambié yo
          const rt = await gh.raw(p, branch); const rrec = JSON.parse(rt); const rh = hashStr(JSON.stringify(rrec));
          if (rh === h) { setMeta(p, r, h); continue; }
          const localChanged = !m || h !== m.h;
          if (!localChanged || stamp(rrec) > stamp(rec) || (stamp(rrec) === stamp(rec) && !!m === false && rt.length > text.length)) { await db.put(store, rrec, true); setMeta(p, r, rh); out.pulled++; touched.add(store); }
          else { // gana lo mío, pero «discord» lo controla el bot: se conserva siempre el valor remoto
            let t2 = text, h2 = h;
            if (store === 'players') { const mrg = { ...rec }; if (rrec.discord) mrg.discord = rrec.discord; else delete mrg.discord; t2 = JSON.stringify(mrg); h2 = hashStr(t2); if (h2 !== h) await db.put(store, mrg, true); }
            const sha = await gh.put(p, b64OfText(t2), r, branch, 'cambio ' + store); setMeta(p, sha, h2); remote[p] = sha; out.pushed++; }
        } catch (e) { if (e.status === 401 || e.status === 403 && /límite|permiso/.test(e.message)) throw e; out.errors.push(e.message); }
      }
      const prefix = 'data/' + store + '/';
      for (const p of Object.keys(remote).filter((x) => x.startsWith(prefix) && !seen.has(x))) {
        try {
          const m = meta[p];
          if (m && remote[p] === m.sha) { await gh.del(p, remote[p], branch); delete meta[p]; delete remote[p]; out.removed++; continue; } // lo borré yo aquí
          const rrec = JSON.parse(await gh.raw(p, branch)); await db.put(store, rrec, true); setMeta(p, remote[p], hashStr(JSON.stringify(rrec))); out.pulled++; touched.add(store);
        } catch (e) { if (e.status === 401) throw e; out.errors.push(e.message); }
      }
      say(store + ' ✓');
    }

    // repeticiones: se suben una vez y se bajan las que faltan
    try {
      const locals = await localReplays(); const lid = new Set(locals.map((m) => m.id)); const lsig = new Set(locals.map((m) => m.signature).filter(Boolean));
      if (cfg.up) for (const m of locals) {
        const pj = 'replays/' + encodeURIComponent(m.id) + '.json'; if (remote[pj]) continue;
        const bytes = await replayBytes(m.id); if (!bytes) continue; say('Subiendo ' + (m.name || m.id) + '…');
        await gh.put('replays/' + encodeURIComponent(m.id) + '.hbr2', b64OfBytes(bytes), null, branch, 'repetición'); remote['replays/' + encodeURIComponent(m.id) + '.hbr2'] = 1;
        await gh.put(pj, b64OfText(JSON.stringify({ id: m.id, name: m.name, fileName: m.fileName, size: m.size, signature: m.signature, addedAt: m.addedAt })), null, branch, 'ficha'); remote[pj] = 1; out.replaysUp++;
      }
      if (cfg.down) for (const pj of Object.keys(remote).filter((x) => /^replays\/[^/]+\.json$/.test(x))) {
        const id = decodeURIComponent(pj.slice(8, -5)); if (lid.has(id)) continue; const pb = 'replays/' + encodeURIComponent(id) + '.hbr2'; if (!remote[pb]) continue;
        const fm = JSON.parse(await gh.raw(pj, branch)); if (fm.signature && lsig.has(fm.signature)) continue; say('Bajando ' + (fm.name || id) + '…');
        const bytes = await gh.raw(pb, branch, true); await saveReplay(Object.assign({}, fm, { id, fromCloud: true }), bytes); out.replaysDown++;
      }
    } catch (e) { if (e.status === 401) throw e; out.errors.push('Repeticiones: ' + e.message); }

    saveMeta(meta); touched.forEach(emit); if (out.replaysDown) { try { window.dispatchEvent(new CustomEvent('fenix-replays-changed')); } catch (e) { /* nada */ } }
    const msg = (out.pushed + out.pulled + out.removed + out.replaysUp + out.replaysDown ? '↑' + out.pushed + ' ↓' + out.pulled + (out.removed ? ' ✕' + out.removed : '') + (out.replaysUp || out.replaysDown ? ' · repeticiones ↑' + out.replaysUp + ' ↓' + out.replaysDown : '') : 'Todo al día') + (out.errors.length ? ' · ' + out.errors.length + ' aviso(s)' : '');
    setCfg({ last: Date.now(), lastMsg: msg }); out.msg = msg; return out;
  })().finally(() => { running = null; });
  return running;
}

// Sincronización automática: al abrir, un rato después de cada cambio y cada 2 minutos.
let started = false, deb = null, timer = null;
export function startAuto() {
  if (started || typeof window === 'undefined') return; started = true;
  const go = () => { const c = getCfg(); if (!c.auto || !c.repo || !c.token || running || (navigator.onLine === false)) return; syncNow().catch((e) => setCfg({ lastMsg: '⚠ ' + e.message })); };
  window.addEventListener(db.CHANGED, (ev) => { if (ev && ev.detail && ev.detail.fromSync) return; clearTimeout(deb); deb = setTimeout(go, 12000); });
  window.addEventListener('online', go);
  timer = setInterval(go, 120000); setTimeout(go, 4000);
}
export function stopAuto() { clearInterval(timer); clearTimeout(deb); started = false; }
