// Highlights: selecciona las mejores jugadas de un partido y las graba en un video desde los datos guardados (sin la repetición).
// Reglas tomadas de la guía pública de Spike: todos los goles + hasta 14 jugadas extra (paradas > bloqueos > tiros), con margen antes y después.
// Entran jugadas de AMBOS equipos: goles, ocasiones claras (xG estimado alto), paradas, bloqueos y tiros.

import { partXg } from './xg.js';
const PRE_POST = { goal: [5, 4], save: [5, 3], chance: [5, 3], counter: [5, 3], attack: [5.5, 3], combo: [4, 2.5], block: [3.5, 3], shot: [3.5, 3] };
const PRIO = { goal: 5, save: 4, chance: 3, counter: 2.8, attack: 2.5, combo: 2.2, block: 2, shot: 1 };
const LABEL = { goal: 'GOL', save: 'Tapada', chance: 'Ocasión clara', counter: 'Contraataque', attack: 'Ataque peligroso', combo: 'Pared', block: 'Bloqueo', shot: 'Tiro a puerta' };
export const HL_TYPES = [['goal', 'Goles'], ['chance', 'Ocasiones'], ['counter', 'Contraataques'], ['attack', 'Ataques'], ['combo', 'Paredes'], ['save', 'Tapadas'], ['block', 'Bloqueos'], ['shot', 'Tiros']];
const CHANCE_XG = 0.3; // desde este xG estimado un tiro se considera ocasión clara
const sideOf = (t) => (t === 'B' ? 'B' : 'R');
// Racha de toques seguidos del mismo equipo que termina en el toque ki (sin cortes y con menos de 2,5 s entre toques)
function chainAt(K, P, brk, ki, side) {
  let j = ki; while (j > 0 && !brk.has(j - 1) && K[j - 1] && K[j] && K[j - 1][3] != null && K[j][3] != null && K[j][3] - K[j - 1][3] <= 150 && P[K[j - 1][0]] && sideOf(P[K[j - 1][0]].team) === side) j--;
  return ki - j + 1;
}

// Devuelve los eventos candidatos del partido (con tick), ya filtrados por equipo propio y modo.
export function pickClips(part, an, opts) {
  const o = Object.assign({ ownSide: null, team: null, both: false, types: null, mode: 'all', nick: '', extras: 20 }, opts || {}); // team = 'R'|'B' fuerza un equipo; both = ambos equipos aunque haya equipo propio
  const fside = o.team || (o.both ? null : o.ownSide); const brk = new Set(part.breaks || []);
  const hl = part && part.hl; if (!hl || !hl.t || !hl.t.length) return [];
  const P = part.players || [], K = part.kicks || [];
  const roleOf = (nick) => { const r = (an && an.players || []).find((p) => p.nick === nick); return r ? (r.roleMix && r.roleMix.some((q) => q.role === 'GK') ? 'GK' : r.role) : null; };
  const gxs = hl.gx || [-370, 370]; const half = Math.max(Math.abs(gxs[0]), Math.abs(gxs[1])) || 370; const dRed = Math.sign(gxs[1] - gxs[0]) || 1;
  const nx = (k, side) => (K[k][1] * (side === 'R' ? dRed : -dRed)) / half; // −1 = su propia portería, +1 = la portería rival
  // Contraataque: el equipo recupera el balón en su campo (o en el medio) y llega al tiro en menos de 5 s habiendo avanzado más de media cancha
  const counterAt = (ki, side, chain) => { const j = ki - chain + 1; if (j < 1 || !K[j - 1] || !P[K[j - 1][0]] || sideOf(P[K[j - 1][0]].team) === side || K[j][3] == null || K[ki][3] == null) return false; return K[ki][3] - K[j][3] <= 300 && nx(j, side) <= 0.15 && nx(ki, side) - nx(j, side) >= 0.5; };
  const ev = []; const goalKi = new Set(); const xgBy = new Map(); try { const x = partXg(part); if (x) x.shots.forEach((s) => xgBy.set(s.ki, s.xg)); } catch (e) { /* sin posiciones */ }
  (part.goals || []).forEach((g) => {
    if (g.ki < 0 || !K[g.ki] || K[g.ki][3] == null) return; goalKi.add(g.ki);
    ev.push({ type: 'goal', chain: chainAt(K, P, brk, g.ki, g.f), counter: counterAt(g.ki, g.f === 'B' ? 'B' : 'R', chainAt(K, P, brk, g.ki, g.f)), own: !!g.own, t: K[g.ki][3], side: g.f, who: P[g.s] && P[g.s].nick, assist: g.a >= 0 && P[g.a] ? P[g.a].nick : '', sc: g.sc, actors: [P[g.s] && P[g.s].nick, g.a >= 0 && P[g.a] ? P[g.a].nick : null] });
  });
  (part.shots || []).forEach((sh) => {
    const ki = sh[1]; if (ki < 0 || goalKi.has(ki) || !K[ki] || K[ki][3] == null) return;
    const shooter = P[sh[0]]; if (!shooter) return; const side = sideOf(shooter.team); const k2 = K[ki + 1]; const p2 = k2 ? P[k2[0]] : null;
    let type = 'shot', stopper = null, stopSide = null;
    if (p2 && (p2.team === 'R' || p2.team === 'B') && sideOf(p2.team) !== side) { type = roleOf(p2.nick) === 'GK' ? 'save' : 'block'; stopper = p2.nick; stopSide = sideOf(p2.team); }
    const xg = xgBy.get(ki) || 0; const chain = chainAt(K, P, brk, ki, side); const counter = counterAt(ki, side, chain); if (type === 'shot' && counter) type = 'counter'; else if (type === 'shot' && xg >= CHANCE_XG) type = 'chance'; else if (type === 'shot' && chain >= 3) type = 'attack';
    ev.push({ type, chain, counter, t: K[ki][3], side, who: shooter.nick, stopper, stopSide, x: K[ki][1], xg, actors: [shooter.nick, stopper] });
  });
  // Jugadas ofensivas SIN tiro: rachas de 4 o más toques seguidos que acaban en el último tercio rival (ataque elaborado) y paredes (A→B→A en 2,5 s en campo rival)
  const shotKis = new Set((part.shots || []).map((x) => x[1])); (part.goals || []).forEach((g) => shotKis.add(g.ki));
  for (let i = 0; i < K.length;) {
    const pi = P[K[i][0]]; if (!pi || (pi.team !== 'R' && pi.team !== 'B') || K[i][3] == null) { i++; continue; }
    const side = sideOf(pi.team); let e = i; while (e + 1 < K.length && !brk.has(e) && K[e + 1][3] != null && K[e + 1][3] - K[e][3] <= 150 && P[K[e + 1][0]] && sideOf(P[K[e + 1][0]].team) === side && (P[K[e + 1][0]].team === 'R' || P[K[e + 1][0]].team === 'B')) e++;
    const len = e - i + 1; let shot = false; for (let k = i; k <= e + 1 && !shot; k++) if (shotKis.has(k)) shot = true;
    if (!shot && len >= 4 && K[e][3] - K[i][3] <= 720 && nx(e, side) >= 0.35) ev.push({ type: 'attack', chain: len, t: K[e][3], side, who: P[K[e][0]].nick, x: K[e][1], actors: [P[K[e][0]].nick] });
    else if (!shot && len >= 3) { for (let k = i; k + 2 <= e; k++) { if (K[k][0] === K[k + 2][0] && K[k][0] !== K[k + 1][0] && K[k + 2][3] - K[k][3] <= 150 && nx(k + 2, side) >= 0.1) { ev.push({ type: 'combo', chain: 3, t: K[k + 2][3], side, who: P[K[k][0]].nick + ' + ' + P[K[k + 1][0]].nick, x: K[k + 2][1], actors: [P[K[k][0]].nick, P[K[k + 1][0]].nick] }); break; } } }
    i = e + 1;
  }
  let list = ev.filter((e) => {
    if (o.types && !o.types.includes(e.type)) return false;
    if (fside && !(e.side === fside || e.stopSide === fside)) return false; // solo jugadas del equipo elegido
    if (fside && e.type === 'goal' && e.side !== fside) return false;
    if (o.mode === 'goals') return e.type === 'goal';
    if (o.mode === 'player') return e.actors.includes(o.nick);
    return true;
  });
  // goles siempre; extras por prioridad (y por cercanía a la portería)
  const goals = list.filter((e) => e.type === 'goal');
  const rank = (a, b) => (PRIO[b.type] - PRIO[a.type]) || ((b.xg || 0) - (a.xg || 0)) || (Math.abs(b.x || 0) - Math.abs(a.x || 0));
  const rest = list.filter((e) => e.type !== 'goal').sort(rank);
  const cap = o.mode === 'player' ? 30 : o.extras;
  let extras = [];
  if (o.mode !== 'goals') { if (o.mode === 'player' || fside) extras = rest.slice(0, cap); else { const half = Math.ceil(cap / 2); const by = { R: [], B: [] }; rest.forEach((e) => { const s = e.type === 'save' || e.type === 'block' ? e.stopSide || e.side : e.side; if (by[s] && by[s].length < half) by[s].push(e); }); extras = by.R.concat(by.B); } }
  const chosen = goals.concat(extras).sort((a, b) => a.t - b.t);
  // ventanas, fusionando las que se pisan
  const clips = [];
  chosen.forEach((e) => {
    const [pre, post] = PRE_POST[e.type]; const t0 = e.t - pre * 60, t1 = e.t + post * 60; const last = clips[clips.length - 1];
    if (last && t0 <= last.t1) { last.t1 = Math.max(last.t1, t1); if (PRIO[e.type] > PRIO[last.type]) { last.type = e.type; last.main = e; } last.events.push(e); } else clips.push({ t0, t1, type: e.type, main: e, events: [e] });
  });
  // solo clips con datos suficientes (partidos analizados antes de esta versión no los tienen)
  return clips.filter((c) => { let n = 0; for (let i = 0; i < hl.t.length; i++) if (hl.t[i] >= c.t0 && hl.t[i] <= c.t1) n++; return n >= 8; }).map((c) => Object.assign(c, { team: c.main.type === 'save' ? c.main.stopSide : c.main.side, label: LABEL[c.type] + (c.type === 'goal' && c.main.own ? ' (autogol)' : '') + ([...(c.main.chain >= 3 && ['goal', 'attack', 'chance', 'save'].includes(c.type) ? [c.main.chain + ' toques'] : []), ...(c.main.counter && c.type !== 'counter' ? ['contraataque'] : [])].map((x) => ' · ' + x).join('')), seconds: (c.t1 - c.t0) / 60 }));
}

export const clipsSeconds = (clips) => clips.reduce((s, c) => s + c.seconds + 0.35, 0);

// ---- Dibujo ----
const COL = { R: '#E56B6F', B: '#5B8DEF' };
function sampleAt(hl, tick) {
  const T = hl.t; let lo = 0, hi = T.length - 1; if (tick <= T[0]) lo = 0; else if (tick >= T[hi]) lo = hi; else { while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= tick) lo = m; else hi = m; } }
  const a = lo, b = Math.min(T.length - 1, lo + 1); const gap = T[b] - T[a]; const f = gap > 0 && gap <= 12 ? Math.max(0, Math.min(1, (tick - T[a]) / gap)) : 0;
  const mix = (arr, i) => { const x0 = arr[2 * a + i], x1 = arr[2 * b + i]; return x0 == null ? (f >= 0.5 ? x1 : null) : x1 == null ? x0 : x0 + (x1 - x0) * f; };
  const ball = [mix(hl.b, 0), mix(hl.b, 1)]; const pl = {};
  Object.keys(hl.p).forEach((k) => { const x = mix(hl.p[k], 0), y = mix(hl.p[k], 1); if (x != null && y != null) pl[k] = [x, y]; });
  return { ball, pl };
}
function scoreAt(part, tick) { let r = 0, b = 0; (part.goals || []).forEach((g) => { const k = part.kicks[g.ki]; if (g.ki >= 0 && k && k[3] != null && k[3] + 90 < tick) { if (g.f === 'R') r++; else b++; } }); return [r, b]; }

function drawFrame(ctx, W, H, env, clip, tick, alpha) {
  const { part, geo, names, nicks } = env; const gx = Math.abs(part.hl.gx[0]);
  const halfH = (geo && geo.halfH) || Math.round(gx * 0.46), bw = (geo && geo.boundW) || gx + 60, bh = (geo && geo.boundH) || halfH + 40;
  const sc = Math.min((W - 40) / (2 * bw), (H - 150) / (2 * bh)); const cx = W / 2, cy = H / 2 + 10;
  const X = (x) => cx + x * sc, Y = (y) => cy + y * sc;
  ctx.fillStyle = '#14181d'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#2d5a3a'; ctx.fillRect(X(-bw), Y(-bh), 2 * bw * sc, 2 * bh * sc);
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.strokeRect(X(-gx), Y(-halfH), 2 * gx * sc, 2 * halfH * sc);
  ctx.beginPath(); ctx.moveTo(X(0), Y(-halfH)); ctx.lineTo(X(0), Y(halfH)); ctx.stroke(); ctx.beginPath(); ctx.arc(X(0), Y(0), ((geo && geo.kickOff) || 75) * sc, 0, 6.2832); ctx.stroke();
  ctx.lineWidth = 5; ctx.strokeStyle = '#E56B6F'; ctx.beginPath(); ctx.moveTo(X(part.hl.gx[0]), Y(-64)); ctx.lineTo(X(part.hl.gx[0]), Y(64)); ctx.stroke();
  ctx.strokeStyle = '#5B8DEF'; ctx.beginPath(); ctx.moveTo(X(part.hl.gx[1]), Y(-64)); ctx.lineTo(X(part.hl.gx[1]), Y(64)); ctx.stroke();
  const s = sampleAt(part.hl, tick);
  ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  Object.keys(s.pl).forEach((k) => {
    const t = sideOf(part.players[k] && part.players[k].team); ctx.fillStyle = COL[t]; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(X(s.pl[k][0]), Y(s.pl[k][1]), Math.max(7, 15 * sc), 0, 6.2832); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillText(String(nicks[k] || '').slice(0, 9), X(s.pl[k][0]), Y(s.pl[k][1]) - Math.max(11, 15 * sc + 5));
  });
  if (s.ball[0] != null) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(s.ball[0]), Y(s.ball[1]), Math.max(5, 10 * sc), 0, 6.2832); ctx.fill(); ctx.stroke(); }
  // marcador y reloj
  const [r, b] = scoreAt(part, tick); const sec = Math.max(0, Math.floor(tick / 60)); const clock = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(14, 12, W - 28, 46); ctx.textAlign = 'left'; ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = COL.R; ctx.fillText(names.R, 28, 43); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(r + ' – ' + b + '   ' + clock, W / 2, 43); ctx.textAlign = 'right'; ctx.fillStyle = COL.B; ctx.fillText(names.B, W - 28, 43);
  // etiqueta de la jugada y tarjeta de gol
  ctx.textAlign = 'left'; ctx.font = 'bold 24px sans-serif'; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(14, H - 62, 280, 44); ctx.fillStyle = '#C89A3D'; ctx.fillText(clip.label, 28, H - 31);
  if (clip.type === 'goal' && tick > clip.main.t + 70) {
    const e = clip.main; ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(W / 2 - 230, H - 118, 460, 72); ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 26px sans-serif';
    ctx.fillText('⚽ ' + (e.who || '') + (e.own ? ' (autogol)' : ''), W / 2, H - 82); ctx.font = '16px sans-serif'; ctx.fillStyle = '#ddd';
    ctx.fillText((e.assist ? 'Asistencia: ' + e.assist + ' · ' : '') + 'min ' + Math.floor(e.t / 3600 + 0.0001), W / 2, H - 56);
  }
  if (alpha < 1) { ctx.fillStyle = 'rgba(0,0,0,' + (1 - alpha) + ')'; ctx.fillRect(0, 0, W, H); }
}

const wait = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

// Graba los clips en un video (en tiempo real). env = { part, geo, names:{R,B} }. Devuelve { bytes, mime, ext }.
export async function recordHighlights(clips, env, onProgress, shouldCancel) {
  const W = 960, H = 540, FPS = 30; const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const ctx = canvas.getContext('2d');
  if (!canvas.captureStream || typeof MediaRecorder === 'undefined') throw new Error('Este dispositivo no permite grabar video desde la app.');
  const mimes = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const mime = mimes.find((m) => { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } }) || '';
  const rec = new MediaRecorder(canvas.captureStream(FPS), Object.assign({ videoBitsPerSecond: 2500000 }, mime ? { mimeType: mime } : {}));
  const chunks = []; rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  const done = new Promise((res) => { rec.onstop = res; });
  const nicks = (env.part.players || []).map((p) => p.nick); const e2 = { part: env.part, geo: env.geo, names: env.names, nicks };
  rec.start(500);
  for (let ci = 0; ci < clips.length; ci++) {
    if (shouldCancel && shouldCancel()) break;
    const c = clips[ci]; onProgress && onProgress(ci, clips.length); const n = Math.round(c.seconds * FPS); const t0 = performance.now();
    for (let f = 0; f < n; f++) {
      const tick = c.t0 + (f / FPS) * 60; const a = Math.min(1, f / 10, (n - f) / 10);
      drawFrame(ctx, W, H, e2, c, tick, a); await wait(t0 + (f + 1) * 1000 / FPS - performance.now());
    }
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); await wait(350);
  }
  rec.stop(); await done;
  const type = rec.mimeType || mime || 'video/webm'; const blob = new Blob(chunks, { type });
  return { bytes: new Uint8Array(await blob.arrayBuffer()), mime: type.split(';')[0], ext: /mp4/.test(type) ? 'mp4' : 'webm' };
}
export { drawFrame };
