// MOTOR DE EVENTOS de los highlights. Solo detecta lo que los datos guardados permiten verificar y dice con qué confianza.
// Datos de entrada (parte compactada): kicks [jugador,x,y,tick,fotograma], shots, goals, hl (balón/jugadores 10 por segundo cerca de goles y tiros).
// Cada evento: { id, type, f (fotograma de la repetición), ms (milisegundos de repetición), team, players, importance 1-5, confidence 0-1, label, detail, x, replay, exact }.
// Regates: solo con la pista completa (trk). NO se detectan: jugadas individuales sin tiro ni regate, asistencias que el motor no marcó.
import { partXg } from '../xg.js';

export const TYPES = {
  goal: { label: 'Gol', short: 'Goles', imp: 5, color: '#C89A3D' },
  save: { label: 'Parada', short: 'Paradas', imp: 4, color: '#4CAF7A' },
  chance: { label: 'Ocasión clara', short: 'Ocasiones claras', imp: 3, color: '#E0803A' },
  counter: { label: 'Contraataque', short: 'Contraataques', imp: 3, color: '#B06BD6' },
  attack: { label: 'Ataque peligroso', short: 'Ataques', imp: 2, color: '#F29E4C' },
  dribble: { label: 'Regate', short: 'Regates', imp: 3, color: '#EC5F9A' },
  combo: { label: 'Pared', short: 'Paredes', imp: 2, color: '#26A69A' },
  block: { label: 'Bloqueo defensivo', short: 'Defensa', imp: 3, color: '#5B8DEF' },
  shot: { label: 'Tiro a puerta', short: 'Tiros', imp: 2, color: '#9aa0a6' },
};
export const NOT_DETECTABLE = 'Los regates se detectan solo con la pista completa de posiciones (análisis nuevos); otras jugadas individuales sin tiro no se detectan.';
const TPS = 60; // ticks por segundo del motor
const side = (t) => (t === 'B' ? 'B' : 'R');
const clockOf = (tick) => { const s = Math.max(0, Math.floor(tick / TPS)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// Fotograma de la repetición de un toque: dato exacto del motor (k[4]) o, en análisis viejos, aproximación por ticks.
function frameOfKick(k, offs) {
  if (k[4] != null) return { f: k[4], replay: replayIdx(k[3], offs), exact: true };
  const r = replayIdx(k[3], offs); const o = offs && offs[r] != null ? offs[r] : 0; return { f: k[3] - o, replay: r, exact: false };
}
function replayIdx(tick, offs) { let r = 0; if (offs) offs.forEach((o, i) => { if (o <= tick) r = i; }); return r; }

// Momento en que el balón cruza la línea de gol. Se usa la pista completa (10 muestras/s). OJO: el motor recoloca el balón en el centro casi al instante de marcar,
// así que muchas veces NINGUNA muestra lo ve pasada la línea: entonces el gol es el hueco entre la última muestra pegada a la línea y la siguiente (ya en el centro).
function crossing(part, k) {
  const T = part.trk || part.hl; const dflt = 50; if (!T || !T.t || !T.gx) return { dt: dflt, found: false };
  const line = Math.min(Math.abs(T.gx[0]), Math.abs(T.gx[1]));
  let prev = null;
  for (let i = 0; i < T.t.length; i++) {
    if (T.t[i] < k[3] - 6) continue; if (T.t[i] > k[3] + 900) break;
    const x = T.b[2 * i]; if (x == null) continue;
    if (Math.abs(x) >= line) { // el balón ya está pasada la línea: se afina con la velocidad entre la muestra anterior y esta
      let dt = T.t[i] - k[3];
      if (prev && Math.abs(prev.x) < line && Math.abs(x) > Math.abs(prev.x)) { const v = (Math.abs(x) - Math.abs(prev.x)) / (T.t[i] - prev.t); if (v > 0) dt = prev.t + Math.min(T.t[i] - prev.t, (line - Math.abs(prev.x)) / v) - k[3]; }
      return { dt: Math.max(0, dt), found: true };
    }
    // salto de vuelta al centro (reinicio tras el gol) desde pegado a la línea: el cruce fue en ese hueco
    if (prev && Math.abs(prev.x) > line * 0.8 && Math.abs(prev.x) - Math.abs(x) > 250) {
      const v = Math.max(0.5, Math.abs(prev.x) - (prev.px != null ? Math.abs(prev.px) : Math.abs(prev.x) - 3 * (T.t[i] - prev.t))) / Math.max(1, prev.t - (prev.pt != null ? prev.pt : prev.t - (T.t[i] - prev.t)));
      const need = Math.max(0, line - Math.abs(prev.x)) / v; return { dt: Math.max(0, prev.t + Math.min(T.t[i] - prev.t - 1, need) - k[3]), found: true, estimated: true };
    }
    prev = { x, t: T.t[i], px: prev ? prev.x : null, pt: prev ? prev.t : null };
  }
  if (prev && prev.px != null && Math.abs(prev.x) > line * 0.9 && Math.abs(prev.x) > Math.abs(prev.px)) { // la repetición acaba justo al marcar: se extrapola desde la última muestra
    const v = (Math.abs(prev.x) - Math.abs(prev.px)) / Math.max(1, prev.t - prev.pt); if (v > 0.5) return { dt: Math.max(0, prev.t + Math.min(6, Math.max(0, line - Math.abs(prev.x)) / v) - k[3]), found: true, estimated: true };
  }
  return { dt: dflt, found: false };
}

export function detectEvents(part, an) {
  const out = { events: [], counts: {}, exact: true, notes: [NOT_DETECTABLE] };
  if (!part || !part.kicks || !part.kicks.length) return out;
  const P = part.players || [], K = part.kicks, offs = part.offs || null;
  const roleOf = (nick) => { const r = (an && an.players || []).find((p) => p.nick === nick); return r ? (r.roleMix && r.roleMix.some((q) => q.role === 'GK') ? 'GK' : r.role) : null; };
  const xgBy = new Map(); try { const x = partXg(part); if (x) x.shots.forEach((s) => xgBy.set(s.ki, s.xg)); } catch (e) { /* sin posiciones */ }
  const half = part.hl && part.hl.gx ? Math.abs(part.hl.gx[1] - part.hl.gx[0]) / 2 : Math.max(1, ...K.map((k) => Math.abs(k[1])));
  const push = (e) => { out.events.push(e); out.counts[e.type] = (out.counts[e.type] || 0) + 1; if (!e.exact) out.exact = false; };
  const spd = (k) => (k && k[5] != null ? Math.round(k[5]) / 100 : null); // velocidad del balón tras el toque (unidades por tick), medida por el motor
  const goalKi = new Set(); const brk = new Set(part.breaks || []);
  // Fotograma en que la jugada «muere»: sigue la racha de toques (menos de 2,5 s entre uno y otro, hasta 14) y suma 1 s; así el clip no se corta con el balón aún vivo.
  const endFrame = (ki) => { let j = ki, n = 0; while (j + 1 < K.length && !brk.has(j) && K[j + 1][3] != null && K[j][3] != null && K[j + 1][3] - K[j][3] <= 150 && n < 14) { j++; n++; } return frameOfKick(K[j], offs).f + 60; };
  const nGoals = (part.goals || []).length; let lead = 0; // diferencia de goles (rojo - azul) para marcar goles decisivos
  (part.goals || []).forEach((g, gi) => {
    const k = g.ki >= 0 ? K[g.ki] : null; if (k && k[3] == null) return; // sin toque (autogol o gol sin toque registrado) el instante sale del propio gol
    let fr, cr, f;
    if (g.gf != null && g.gt != null) { fr = { f: k ? frameOfKick(k, offs).f : g.gf - 60, replay: replayIdx(g.gt, offs), exact: true }; cr = { dt: g.gt - (k ? k[3] : g.gt - 60), found: true }; f = g.gf; } // dato exacto del motor
    else if (k) { fr = frameOfKick(k, offs); cr = crossing(part, k); f = fr.f + cr.dt; }
    else { out.notes.push('Un gol sin toque ni instante registrado (análisis antiguo): no se puede ubicar en la repetición; vuelve a importar la repetición.'); return; }
    if (k) goalKi.add(g.ki);
    const scorer = P[g.s] && P[g.s].nick; const assist = g.a >= 0 && P[g.a] ? P[g.a].nick : '';
    const before = lead; lead += g.f === 'R' ? 1 : -1; const mine = g.f === 'R' ? 1 : -1;
    let tag = ''; if (!g.own) { if (before === 0 && Math.abs(lead) === 1) tag = 'Gol que abre el marcador'; else if (lead === 0) tag = 'Gol del empate'; else if (before * mine < 0 && lead * mine > 0) tag = 'Gol de la remontada'; else if (gi === nGoals - 1 && Math.abs(lead) === 1) tag = 'Gol de la victoria'; }
    push({ id: 'g' + gi + '-' + f, type: 'goal', f, ms: (f * 1000) / TPS, tick: g.gt != null ? g.gt : k[3] + cr.dt, team: side(g.f), players: [scorer, assist].filter(Boolean), who: scorer || '', assist, own: !!g.own, sc: g.sc, tag, importance: g.own ? 4 : 5, confidence: 1, exact: fr.exact, replay: fr.replay, label: g.own ? 'Autogol' : 'Gol', detail: (scorer || '') + (assist ? ' · asistencia de ' + assist : ''), x: k ? k[1] : null, kickF: fr.f, crossed: cr.found, ki: g.ki, speed: spd(k), fEnd: f + 150 });
  });
  const shots = part.shots || [];
  shots.forEach((sh, si) => {
    const ki = sh[1]; if (ki < 0 || goalKi.has(ki) || !K[ki] || K[ki][3] == null) return;
    const shooter = P[sh[0]]; if (!shooter || (shooter.team !== 'R' && shooter.team !== 'B')) return; const sd = side(shooter.team); const fr = frameOfKick(K[ki], offs);
    const nx = K[ki + 1]; const p2 = nx ? P[nx[0]] : null; let type = 'shot', stopper = '', conf = 0.9;
    if (p2 && (p2.team === 'R' || p2.team === 'B') && side(p2.team) !== sd && nx[3] - K[ki][3] <= 240) { type = roleOf(p2.nick) === 'GK' ? 'save' : 'block'; stopper = p2.nick; conf = type === 'save' ? 0.85 : 0.75; }
    const xg = xgBy.get(ki) || 0; if (type === 'shot' && xg >= 0.3) { type = 'chance'; conf = 0.65; }
    const T = TYPES[type]; const dtE = type === 'save' || type === 'block' ? Math.max(15, Math.min(150, nx[3] - K[ki][3])) : 20;
    push({ id: type[0] + si + '-' + fr.f, type, f: fr.f + dtE, ms: ((fr.f + dtE) * 1000) / TPS, tick: K[ki][3] + dtE, team: type === 'save' || type === 'block' ? side(p2.team) : sd, players: [type === 'save' || type === 'block' ? stopper : shooter.nick, shooter.nick].filter(Boolean), who: type === 'save' || type === 'block' ? stopper : shooter.nick, shooter: shooter.nick, stopper, importance: T.imp + (xg >= 0.5 && type !== 'shot' ? 1 : 0), confidence: conf, exact: fr.exact, replay: fr.replay, label: T.label, detail: type === 'save' ? 'Parada de ' + stopper + ' a ' + shooter.nick : type === 'block' ? stopper + ' bloquea el tiro de ' + shooter.nick : shooter.nick, x: K[ki][1], xg, kickF: fr.f, speed: spd(K[ki]), ki, fEnd: Math.max(fr.f + dtE, endFrame(ki)) });
  });
  // Contraataque: posesión recuperada en el campo propio que acaba en tiro del mismo equipo, en menos de 8 s y cruzando el medio campo.
  const seenC = new Set();
  const shotKis = shots.map((s) => s[1]).concat((part.goals || []).filter((g) => !g.own).map((g) => g.ki));
  shotKis.forEach((ki) => {
    const k = K[ki]; if (!k || k[3] == null || !P[k[0]]) return; const tm = P[k[0]].team; if (tm !== 'R' && tm !== 'B') return;
    let a = ki; while (a > 0 && !brk.has(a - 1) && P[K[a - 1][0]] && P[K[a - 1][0]].team === tm && K[a][3] - K[a - 1][3] <= 150) a--;
    const prev = K[a - 1]; if (!prev || !P[prev[0]] || (P[prev[0]].team !== 'R' && P[prev[0]].team !== 'B') || P[prev[0]].team === tm) return; // venía de un toque rival
    const own = (part.hl && part.hl.gx ? (tm === 'R' ? part.hl.gx[0] : part.hl.gx[1]) : (tm === 'R' ? -half : half)); const dir = own < 0 ? 1 : -1;
    const depth = (K[a][1] - own) * dir / (2 * half); const adv = (k[1] - own) * dir / (2 * half); // 0 = su portería, 1 = la rival
    if (depth > 0.3 || adv < 0.55 || k[3] - K[a][3] > 480 || k[3] - K[a][3] < 60) return;
    if (seenC.has(a)) return; seenC.add(a);
    const fr = frameOfKick(K[a], offs); const fe = frameOfKick(k, offs);
    push({ id: 'c' + a + '-' + fr.f, type: 'counter', f: fe.f, ms: (fe.f * 1000) / TPS, tick: k[3], f0: fr.f, team: side(tm), players: [P[K[a][0]].nick, P[k[0]].nick].filter((x, i, l) => l.indexOf(x) === i), who: P[k[0]].nick, importance: 3, confidence: 0.6, exact: fr.exact && fe.exact, replay: fe.replay, label: 'Contraataque', detail: 'Recuperación en campo propio y tiro en ' + Math.round((k[3] - K[a][3]) / TPS) + ' s', x: k[1], ki, fEnd: Math.max(fe.f, endFrame(ki)) });
  });
  // Jugadas ofensivas SIN tiro (según los toques guardados): ataque elaborado (racha de 4+ toques seguidos que acaba en campo rival) y pared (A→B→A en menos de 2,5 s).
  const dRed = part.hl && part.hl.gx ? (Math.sign(part.hl.gx[1] - part.hl.gx[0]) || 1) : 1; const nxk = (k, sd) => (K[k][1] * (sd === 'R' ? dRed : -dRed)) / half;
  const shotSet = new Set(shotKis);
  for (let i = 0; i < K.length;) {
    const pi = P[K[i][0]]; if (!pi || (pi.team !== 'R' && pi.team !== 'B') || K[i][3] == null) { i++; continue; }
    const sd = side(pi.team); let e = i;
    while (e + 1 < K.length && !brk.has(e) && K[e + 1][3] != null && K[e + 1][3] - K[e][3] <= 150 && P[K[e + 1][0]] && (P[K[e + 1][0]].team === 'R' || P[K[e + 1][0]].team === 'B') && side(P[K[e + 1][0]].team) === sd) e++;
    const len = e - i + 1; let shot = false; for (let k = i; k <= e + 1 && !shot; k++) if (shotSet.has(k)) shot = true;
    const mkA = (type, ki, k0, who, players, detail) => { const fe = frameOfKick(K[ki], offs); const f0 = frameOfKick(K[k0], offs); push({ id: type[0] + type[1] + ki + '-' + fe.f, type, f: fe.f, ms: (fe.f * 1000) / TPS, tick: K[ki][3], f0: f0.f, team: sd, players, who, importance: TYPES[type].imp, confidence: 0.5, exact: fe.exact && f0.exact, replay: fe.replay, label: TYPES[type].label, detail, x: K[ki][1], ki, fEnd: Math.max(fe.f, endFrame(ki)) }); };
    if (!shot && len >= 4 && K[e][3] - K[i][3] <= 720 && nxk(e, sd) >= 0.35) mkA('attack', e, i, P[K[e][0]].nick, [...new Set(K.slice(i, e + 1).map((k) => P[k[0]].nick))], len + ' toques seguidos hasta campo rival');
    else if (!shot && len >= 3) { for (let k = i; k + 2 <= e; k++) { if (K[k][0] === K[k + 2][0] && K[k][0] !== K[k + 1][0] && K[k + 2][3] - K[k][3] <= 150 && nxk(k + 2, sd) >= 0.1) { mkA('combo', k + 2, k, P[K[k][0]].nick + ' + ' + P[K[k + 1][0]].nick, [P[K[k][0]].nick, P[K[k + 1][0]].nick], 'Pared entre ' + P[K[k][0]].nick + ' y ' + P[K[k + 1][0]].nick); break; } }  }
    i = e + 1;
  }
  // REGATE / DESBORDE (con la pista completa de posiciones, 10 por segundo): un jugador lleva el balón pegado (≥ 0,8 s) y deja atrás a un rival que estaba a su alcance.
  const T = part.trk; if (T && T.t && T.f && T.p && T.t.length > 20) {
    const NS = T.t.length, gxA = T.gx[0] <= T.gx[1] ? 1 : -1; const pk = Object.keys(T.p).map(Number); const teamOf = (i) => (P[i] && (P[i].team === 'R' || P[i].team === 'B') ? P[i].team : null);
    const at = (i, s2) => { const a2 = T.p[i]; const x = a2 && a2[2 * s2]; return x == null ? null : [x, a2[2 * s2 + 1]]; };
    const dist = (a2, b2) => Math.hypot(a2[0] - b2[0], a2[1] - b2[1]);
    let run = null; const done = new Set(); const flush = (endS) => {
      if (!run || endS - run.s0 < 7) { run = null; return; }
      const c = run.i, tm = teamOf(c); const dir = tm === 'R' ? gxA : -gxA; let passed = null;
      pk.forEach((o) => { if (passed || teamOf(o) === tm || !teamOf(o)) return; let near = -1, behind = -1; for (let q = run.s0; q <= endS; q++) { const pc = at(c, q), po = at(o, q); if (!pc || !po) continue; const d = dist(pc, po); if (d <= 48 && (po[0] - pc[0]) * dir > 0 && near < 0) near = q; if (near >= 0 && (po[0] - pc[0]) * dir < -10 && d <= 90) { behind = q; break; } } if (near >= 0 && behind > near && behind - near <= 14) passed = { o, q: behind }; });
      if (passed && !done.has(run.s0)) { done.add(run.s0); const f = T.f[passed.q]; const fe = T.f[Math.min(NS - 1, passed.q + 25)];
        push({ id: 'd' + c + '-' + f, type: 'dribble', f, ms: (f * 1000) / TPS, tick: T.t[passed.q], f0: T.f[run.s0], team: side(tm), players: [P[c].nick, P[passed.o].nick], who: P[c].nick, importance: 3, confidence: 0.55, exact: true, replay: replayIdx(T.t[passed.q], offs), label: 'Regate', detail: P[c].nick + ' deja atrás a ' + P[passed.o].nick, x: 0, fEnd: fe }); }
      run = null; };
    for (let s2 = 0; s2 < NS; s2++) {
      const b2 = [T.b[2 * s2], T.b[2 * s2 + 1]]; let best = -1, bd = 1e9; pk.forEach((i) => { const p2 = at(i, s2); if (p2 && teamOf(i)) { const d = dist(p2, b2); if (d < bd) { bd = d; best = i; } } });
      const have = best >= 0 && bd <= 30; if (T.f[s2] != null && s2 && T.t[s2] - T.t[s2 - 1] > 12) { flush(s2 - 1); }
      if (have && run && run.i === best) run.miss = 0; else if (have) { flush(s2 - 1); run = { i: best, s0: s2, miss: 0 }; } else if (run) { run.miss++; if (run.miss > 1) flush(s2 - 2); }
    }
    flush(NS - 1);
  }
  out.events.forEach((e) => { e.clock = clockOf(e.tick); });
  out.events.sort((a, b) => (a.replay - b.replay) || (a.f - b.f));
  return out;
}
export { clockOf };
