// Análisis de datos de partido. Funciones puras (sin React ni IndexedDB) para que sean verificables.
// Regla de oro: solo se calcula lo que los datos del motor permiten. Nada se inventa.
//
// ORIGEN DE CADA DATO (se muestra en la interfaz con una etiqueta):
//   auto   = extraído tal cual por el motor del analizador (goles, asistencias, toques, tiros a puerta, posesión, tercios, marcador)
//   calc   = calculado a partir de datos extraídos (secuencia de toques, porcentajes, ratios, valoraciones automáticas)
//   manual = introducido por el usuario (calificaciones, notas, posiciones, fechas, equipos asignados)

export const PROV = {
  goals: 'auto', assists: 'auto', ownGoals: 'auto', kicks: 'auto', shotsOT: 'auto', score: 'auto', possession: 'auto', thirds: 'auto', ticks: 'auto',
  passesCompleted: 'calc', passesReceived: 'calc', passesFailed: 'calc', turnovers: 'calc', recoveries: 'calc', interceptions: 'calc', blocks: 'calc',
  keyPasses: 'calc', goalInvolvements: 'calc', offParticipation: 'calc', defParticipation: 'calc', kickShare: 'calc', passAccuracy: 'calc', conversion: 'calc', savesImplied: 'calc',
};
export const PROV_LABEL = { auto: 'Extraído', calc: 'Calculado', manual: 'Manual' };

export const DEFINITIONS = [
  ['Goles / Asistencias / Toques / Tiros a puerta', 'auto', 'Los registra el motor al reproducir la repetición. «Tiros a puerta» son solo los disparos cuya trayectoria entra en la portería (el motor no registra tiros fuera).'],
  ['Pases completados', 'calc', 'Toque de un jugador seguido del toque de un compañero distinto. Se reconstruye de la secuencia de toques con la misma regla del motor y se verifica contra su contador.'],
  ['Pases fallidos', 'calc', 'Toque que no es tiro a puerta y tras el cual el siguiente toque es de un rival (sin gol de por medio).'],
  ['Pérdidas', 'calc', 'Pases fallidos + tiros a puerta tras los cuales el siguiente toque es de un rival (balón perdido).'],
  ['Recuperaciones', 'calc', 'Primer toque tras un toque rival (no tiro) cuando el balón recorrió poca distancia: balón suelto o duelo ganado.'],
  ['Intercepciones', 'calc', 'Como una recuperación, pero con el balón en vuelo (distancia entre toques ≥ ' + 10 + ' % del ancho de juego observado). Es una heurística: el motor no guarda la posición de los rivales.'],
  ['Bloqueos', 'calc', 'Primer toque de un jugador tras un tiro a puerta rival que no fue gol (despeje o parada).'],
  ['Pases clave', 'calc', 'Pase completado cuyo receptor hace a continuación un tiro a puerta o marca. Incluye las asistencias.'],
  ['Participación en goles', 'calc', 'Goles + asistencias del jugador entre los goles de su equipo.'],
  ['Participación ofensiva', 'calc', '(Goles + asistencias + tiros a puerta + pases clave) del jugador sobre el total de su equipo.'],
  ['Participación defensiva', 'calc', '(Recuperaciones + intercepciones + bloqueos) del jugador sobre el total de su equipo.'],
  ['Posesión', 'auto', 'Reparto de ticks en que el último toque fue de cada equipo (dato del motor).'],
  ['Conversión', 'calc', 'Goles / tiros a puerta. Puede superar 100 % si hubo goles sin trayectoria registrada como tiro.'],
  ['Puesto en el partido', 'calc', 'Se deduce de dónde toca el balón cada jugador, relativo a su equipo: el más atrasado y bien separado del resto (con ≥ 3 jugadores) es el portero; si todo el equipo sube se descuenta el 70 % del desplazamiento. La dirección de ataque sale de los tiros, del jugador más extremo del equipo y de la media de toques.  El puesto siempre es automático: no se asigna a mano. Umbrales: portero si está ≥ 0,45 de profundidad más atrás que el siguiente (o muy pegado a su portería) y tocó ≥ 2 veces; defensa si su profundidad relativa es < −0,12, delantero si es > 0,22, medio en medio. Con muy pocos toques también se le da puesto (nunca portero). Si no hay portero y hay ≥ 3 jugadores de campo, el más atrasado es defensa. Ejemplo: si el equipo entero ataca en contraataque, el defensa queda como defensa porque se compara con sus compañeros, no con la cancha.'],
  ['Rotaciones y cambios de portero', 'calc', 'El partido se parte en 2–3 bloques de toques y se detecta el puesto en cada uno. Hay 3 bloques si hay ≥ 60 toques, 2 si hay ≥ 30 y 1 si hay menos. Un jugador puede tener varios puestos (se guardan los que superan el 25 %); su nota general es la media de su nota en cada puesto según el peso de cada uno. A cada portero se le cargan solo los goles y las paradas de sus bloques en la portería.'],
  ['Minutos jugados', 'calc', 'Salen de las entradas y salidas de cada jugador. Confianza = minutos / 60 % del partido (mín. 15 %); la nota se acerca al 5: nota = 5 + (nota − 5) × confianza. Cada gol, asistencia o autogol suma +0,2 de confianza, y con muy pocos toques el tope es 0,5. Las medias pesan cada partido por esa confianza.'],
  ['Criterios del portero', 'calc', 'Pesos: paradas 2,2 · goles encajados 2,2 · colocación 1,4 · despejes, distribución y seguridad 1. Paradas (las que tocó él tras un disparo a puerta; los bloqueos de defensas no cuentan), Goles encajados (10 − 2,2 × goles + 0,6 × paradas; sin nada que juzgar no hay nota), Colocación (zona ideal pegado a su portería), Despejes (5 + 1,2 × (intercepciones + recuperaciones)), Distribución (precisión de pases) y Seguridad (pérdidas por toque).'],
  ['Criterios del defensa', 'calc', 'Pesos: cortes 1,8 · solidez 1,6 · colocación 1,3 · recuperaciones 1,2 · salida y seguridad 1. Cortes (curva suave según bloqueos + intercepciones; −1,5 por autogol), Solidez defensiva (10 − 1,8 × goles encajados + 0,5 × cortes), Colocación (zona ideal entre su portería y el centro), Recuperaciones, Salida de balón (precisión de pases) y Seguridad con el balón.'],
  ['Criterios del medio', 'calc', 'Pesos: pases, creación, visión y control 1,2 · el resto 1. Precisión de pases, Creación (4 + 2,2 × asistencias + pases clave), Visión (mitad creación, mitad pases), Control del juego (60 % su parte de toques, 40 % posesión del equipo), Trabajo sin balón, Colocación (zona del centro, sin puntos por posesión) y Decisiones (pérdidas por toque).'],
  ['Criterios del delantero', 'calc', 'Pesos: definición 2 · remate 1,4 · peligro 1,4 · juego asociado 1 · ubicación 1,1 · decisiones 1 · presión 0,5. Definición y Remate (solo con tiros a puerta: el motor no registra los fallados), Peligro en ataque (participación ofensiva), Juego asociado, Ubicación (zona de remate, sin puntos por posesión), Presión (solo suma: entra únicamente si mejora la nota) y Decisiones.'],
  ['Nota de rendimiento', 'calc', '75 % la media ponderada de los criterios del puesto + 25 % el resultado del partido. No depende de otros partidos guardados: no cambia al añadir más. Límites: los puestos se deducen de los toques (no se conocen), los bloques son por cantidad de toques y no por minutos, y los tiros fallados no se ven.'],
  ['Posiciones reales', 'calc', 'El motor guarda la posición de cada jugador una vez por segundo y las x de las dos porterías. El puesto sale de dónde está el jugador (no de dónde toca el balón): el más atrás y separado del resto es el portero, como hace Spike. Si una repetición vieja no tiene esas posiciones, se usa la deducción por toques.'],
  ['Nota rápida', 'calc', 'Nota 3–10 estilo Spike: base 6; gol +0,5, asistencia +0,35, autogol −0,6; tiros a puerta +0,3 (tope 1,2); pases clave +0,25 (tope 0,75); bloqueos +0,12 (tope 0,5); victoria +0,3 / derrota −0,2. Además suma o resta por precisión de pases, recuperaciones por minuto y participación frente a los demás del partido (hasta ±0,5, ±0,4 y ±0,3: esa escala la estimé yo, Spike no la publica), y esos términos entran poco a poco en los 3 primeros minutos jugados. Es independiente de la nota de rendimiento.'],
  ['Highlights', 'calc', 'Jugadas del partido de los dos equipos (o de uno solo): goles, ocasiones claras (tiro con xG estimado alto), contraataques (recuperan el balón en su campo o en el medio y llegan al tiro en menos de 5 s habiendo avanzado más de media cancha), ataques (3 o más toques seguidos del mismo equipo, con menos de 2,5 s entre toques, que acaban en tiro; o 4 o más que llegan al último tercio rival aunque no haya tiro), paredes (A→B→A en menos de 2,5 s en campo rival), tapadas de los porteros, bloqueos y tiros, con unos segundos antes y después de cada una (gol: 5 s antes y 4 después). Se pueden ver al instante en la app, sacar en video con la repetición real avanzada cuadro a cuadro por el codificador del dispositivo (más rápido que el tiempo real; si el dispositivo no lo permite se graba en tiempo real) o en video con cancha dibujada (instantáneo). Solo está disponible para repeticiones analizadas con esta versión o una posterior.'],
  ['Mapa de pases en el campo', 'calc', 'Cada línea une dónde un jugador tocó el balón con dónde lo tocó el compañero que lo recibió (pase completado), solo de tu equipo y siempre atacando hacia la derecha. Se puede ver de un jugador o de todos, de un partido o de varios.'],
  ['Mapa de calor del equipo', 'calc', 'Suma las posiciones (una por segundo) de tus jugadores durante el partido. Más rojo = más tiempo en esa zona. Se ve de todo el equipo o de un jugador; solo con repeticiones analizadas con posiciones.'],
  ['Tiempo de reacción', 'calc', 'Milisegundos que tarda un jugador que estaba quieto en empezar a moverse (aplicar teclas) desde que se patea el balón, separado entre balones pateados por un rival o por un compañero. «No reaccionó» = no se movió en 1 s; «Ya en movimiento» = ya se movía al patear y no cuenta para el tiempo. Se deduce de cómo cambia su velocidad respecto al rozamiento, así que es una estimación; hacen falta al menos 5 balones.'],
  ['MVP del partido', 'calc', 'El jugador con la nota rápida más alta del partido (en empate, más goles + asistencias). Solo se da si es de tu equipo: si el mejor fue un rival, nadie recibe el MVP.'],
  ['G+A por partido', 'calc', '(Goles + asistencias) / partidos jugados. Ordena mejor que el total cuando se han jugado distinto número de partidos.'],
  ['Valla invicta', 'calc', 'Partido de al menos 1 minuto en el que el equipo no recibió goles, para el portero que más tiempo estuvo en la portería.'],
  ['Calificaciones', 'calc', 'Se calculan solas con el resultado del partido, los goles, tiros, pases, toques y recuperaciones del jugador, según el puesto que jugó y los minutos que estuvo en cancha. No dependen de otros partidos guardados. Las notas escritas son del usuario.'],
];

const r1 = (n) => Math.round(n * 10) / 10;
const INTERCEPT_RATIO = 0.10;

// ---------- 1. Compactar un tramo (match) del motor ----------
// Guarda lo mínimo para poder recalcular todo más adelante sin volver a abrir la repetición.
export function compactPart(m) {
  if (!m) return null;
  const red = (m.redTeam || []).map(String), blue = (m.blueTeam || []).map(String);
  const nat = {};
  (m.player || []).forEach((p) => { if (p && p.nick != null) nat[String(p.nick)] = p.nation || ''; });
  const names = [], idx = {};
  const pi = (n) => { n = String(n); if (!(n in idx)) { idx[n] = names.length; names.push(n); } return idx[n]; };
  red.forEach(pi); blue.forEach(pi);
  const kicks = (m.kicks || []).map((k) => (k.t != null ? (k.f != null ? [pi(k.player), r1(k.x), r1(k.y), k.t | 0, k.f | 0].concat(k.v != null ? [k.v | 0, k.vx | 0, k.vy | 0] : []) : [pi(k.player), r1(k.x), r1(k.y), k.t | 0]) : [pi(k.player), r1(k.x), r1(k.y)]));
  // tiros a puerta: se enlazan con su toque (mismo jugador y misma posición del balón)
  const shots = []; let ptr = 0;
  (m.shots || []).forEach((s) => {
    const p = pi(s.player); let ki = -1;
    for (let j = ptr; j < kicks.length; j++) {
      if (kicks[j][0] === p && kicks[j][1] === r1(s.from.x) && kicks[j][2] === r1(s.from.y)) { ki = j; ptr = j + 1; break; }
    }
    shots.push([p, ki]);
  });
  const rawKicks = m.kicks || [];
  const goals = (m.goals || []).map((g) => {
    const own = /\(own goal\)\s*$/.test(String(g.scorer));
    const sName = String(g.scorer).replace(/\s*\(own goal\)\s*$/, '');
    const as = g.assist; const aName = as ? (as.player || (typeof as === 'string' ? as : null)) : null;
    let ki = -1;
    if (g.shot) { ki = rawKicks.indexOf(g.shot); if (ki < 0) { for (let j = kicks.length - 1; j >= 0; j--) if (kicks[j][0] === pi(sName) && kicks[j][1] === r1(g.shot.x) && kicks[j][2] === r1(g.shot.y)) { ki = j; break; } } }
    return { ki, s: pi(sName), a: aName != null ? pi(aName) : -1, f: g.for === 'Red' ? 'R' : 'B', own, sc: g.currentScore ? [g.currentScore[0] | 0, g.currentScore[1] | 0] : null, ...(g.t != null && g.fr != null ? { gt: g.t | 0, gf: g.fr | 0 } : {}) }; // gt/gf: tick y fotograma EXACTOS del gol (los autogoles no tienen toque)
  });
  // Todo gol (no en propia) es un tiro a puerta: si el motor no lo detectó (mapas a medida), se infiere del toque del gol
  goals.forEach((g) => { if (!g.own && g.ki >= 0 && g.s >= 0 && !shots.some((sh) => sh[1] === g.ki)) shots.push([g.s, g.ki]); });
  // Minutos jugados: se deducen de los cambios de equipo con su hora ("m:ss"); sin cambios = todo el partido
  const totalSec = (m.gameTicks | 0) / 60; const tsec = (t) => { const q = String(t || '').split(':'); return q.length === 2 ? (+q[0]) * 60 + (+q[1]) : null; };
  const secOf = (n) => {
    if (!(totalSec > 0)) return null; const ev = (m.changes || []).filter((c) => c && String(c[0]) === n && tsec(c[2]) != null); if (!ev.length) return null;
    let on = ev[0][1] === 'Red' || ev[0][1] === 'Blue' ? false : true, last = 0, sum = 0;
    ev.forEach((c) => { const t = Math.min(totalSec, tsec(c[2])); const nowOn = c[1] === 'Red' || c[1] === 'Blue'; if (on && !nowOn) sum += t - last; if (on !== nowOn) { on = nowOn; last = t; } });
    if (on) sum += totalSec - last; return Math.max(0, Math.round(sum));
  };
  const players = names.map((n) => { const sc = secOf(n); return { nick: n, nation: nat[n] || '', ...(sc != null ? { sec: sc } : {}), team: red.includes(n) && blue.includes(n) ? 'RB' : red.includes(n) ? 'R' : blue.includes(n) ? 'B' : '' }; });
  // Posiciones muestreadas: pos (1/s, para puestos) y hl (10/s, solo alrededor de goles y tiros, para los highlights).
  // Formato: t = ticks, b = balón [x,y,…], p[jugador] = [x,y,x,y,…] (null = no estaba en cancha)
  const track = (S, keep) => {
    const tr = { gx: [m.gx[0], m.gx[1]], t: [], b: [], p: {} }; const sel = S.filter((q) => keep(q[0]));
    sel.forEach((q) => { tr.t.push(q[0]); tr.b.push(q[1], q[2]); if (q[4] != null) (tr.f = tr.f || []).push(q[4] | 0); });
    names.forEach((n, i) => { const arr = []; let any = false; sel.forEach((q) => { const v = q[3] && q[3][n]; if (v) { arr.push(v[0], v[1]); any = true; } else arr.push(null, null); }); if (any) tr.p[i] = arr; });
    return tr;
  };
  let pos = null, hl = null, trk = null;
  if (Array.isArray(m.samp) && m.samp.length >= 5 && Array.isArray(m.gx) && isFinite(m.gx[0]) && isFinite(m.gx[1]) && m.gx[0] !== m.gx[1]) {
    pos = track(m.samp, (t) => t % 60 === 0); trk = track(m.samp, () => true); // trk: pista completa del partido (10 por segundo) con fotograma de la repetición
    const W = []; const win = (ki, pre, post) => { const k = kicks[ki]; if (k && k.length > 3) W.push([k[3] - pre * 60, k[3] + post * 60]); };
    goals.forEach((g) => win(g.ki, 5, 4)); shots.forEach((sh) => win(sh[1], 5.5, 3));
    W.sort((a, b) => a[0] - b[0]); const U = []; W.forEach((w) => { const l = U[U.length - 1]; if (l && w[0] <= l[1]) l[1] = Math.max(l[1], w[1]); else U.push(w.slice()); });
    if (U.length) hl = track(m.samp, (t) => U.some((w) => t >= w[0] && t <= w[1]));
  }
  // Tiempo de reacción: por jugador y por tipo de balón pateado (m = por un compañero, r = por un rival):
  // [reaccionó, suma de ticks, no se movió en 1 s, ya estaba en movimiento, 10 tramos de 6 ticks]
  let react = null;
  if (Array.isArray(m.rxs) && m.rxs.length) {
    react = {}; const sideOfName = (n) => (red.includes(n) ? 'R' : blue.includes(n) ? 'B' : '');
    m.rxs.forEach((e) => { const ks = e.team === 'Red' ? 'R' : 'B'; Object.keys(e.r || {}).forEach((n) => { const ps = sideOfName(n); if (!ps) return; const i = pi(n); const o = react[i] || (react[i] = { m: new Array(14).fill(0), r: new Array(14).fill(0) }); const a = ps === ks ? o.m : o.r; const v = e.r[n];
      if (v === 0) a[3]++; else if (v < 0) a[2]++; else { a[0]++; a[1] += v; a[4 + Math.min(9, Math.floor((v - 1) / 6))]++; } }); });
    if (!Object.keys(react).length) react = null;
  }
  const ep = {}; // pases según el motor, por jugador (solo para verificar)
  (m.passes || []).forEach((p) => { const n = p && p.player != null ? p.player : p; if (typeof n === 'string') { const k = pi(n); ep[k] = (ep[k] || 0) + 1; } });
  return {
    v: 1, ticks: m.gameTicks | 0, pz: (m.pz || []).slice(0, 400).map((x) => [x[0] | 0, x[1] | 0]), spaceMode: !!m.spaceMode, stadium: m.stadium && m.stadium.name ? String(m.stadium.name).slice(0, 40) : '',
    scoreRed: m.scoreRed | 0, scoreBlue: m.scoreBlue | 0, possRed: m.possRed | 0, possBlue: m.possBlue | 0,
    thirds: (m.thirds || [0, 0, 0]).slice(0, 3), kicksRed: m.kicksRed | 0, kicksBlue: m.kicksBlue | 0, passesRed: m.passesRed | 0, passesBlue: m.passesBlue | 0,
    players: players.concat(names.slice(players.length).map((n) => ({ nick: n, nation: nat[n] || '', team: '' }))).slice(0, names.length),
    kicks, shots, goals, ep, ...(pos ? { pos } : {}), ...(hl ? { hl } : {}), ...(trk ? { trk } : {}), ...(react ? { react } : {}),
  };
}

// ---------- 1b. Unir tramos de varias repeticiones en un solo partido ----------
// parts = tramos compactos en orden; swaps[i] = true si en ese tramo los bandos están cambiados respecto al primero (p. ej. segundo tiempo).
export function mergeParts(parts, swaps) {
  const sw = (t) => (t === 'R' ? 'B' : t === 'B' ? 'R' : t);
  const out = { v: 1, ticks: 0, spaceMode: false, stadium: '', scoreRed: 0, scoreBlue: 0, possRed: 0, possBlue: 0, thirds: [0, 0, 0], kicksRed: 0, kicksBlue: 0, passesRed: 0, passesBlue: 0, players: [], kicks: [], shots: [], goals: [], ep: {}, breaks: [] };
  const idx = new Map(); let accR = 0, accB = 0;
  const pmap = (nick) => { if (!idx.has(nick)) { idx.set(nick, out.players.length); out.players.push({ nick, nation: '', team: '' }); } return idx.get(nick); };
  parts.forEach((pt, n) => {
    const flip = !!(swaps && swaps[n]); const T = (t) => (flip ? sw(t) : t);
    const map = pt.players.map((pl) => {
      const i = pmap(pl.nick); const o = out.players[i]; const t = T(pl.team);
      if (!o.nation) o.nation = pl.nation || '';
      o.sec = (o.sec || 0) + (pl.sec != null ? pl.sec : (pt.ticks | 0) / 60);
      o.team = !o.team ? t : (t && t !== o.team ? 'RB' : o.team); // si cambió de bando, queda en ambos
      return i;
    });
    const off = out.kicks.length;
    if (off) out.breaks.push(off - 1);
    const offT = out.ticks | 0;
    pt.kicks.forEach((k) => out.kicks.push(k.length > 3 ? (k.length > 4 ? [map[k[0]], k[1] * (flip ? -1 : 1), k[2] * (flip ? -1 : 1), k[3] + offT, k[4]].concat(k.length > 5 ? [k[5], k[6] * (flip ? -1 : 1), k[7]] : []) : [map[k[0]], k[1] * (flip ? -1 : 1), k[2] * (flip ? -1 : 1), k[3] + offT]) : [map[k[0]], k[1] * (flip ? -1 : 1), k[2] * (flip ? -1 : 1)]));
    if (pt.react) { out.react = out.react || {}; Object.keys(pt.react).forEach((k) => { const i = map[k]; const o = out.react[i] || (out.react[i] = { m: new Array(14).fill(0), r: new Array(14).fill(0) }); ['m', 'r'].forEach((c) => pt.react[k][c].forEach((v, q) => { o[c][q] += v; })); }); }
    ['pos', 'hl', 'trk'].forEach((key) => {
      const tr = pt[key]; if (!tr) return; const f = flip ? -1 : 1, n0 = out[key] ? out[key].t.length : 0;
      if (!out[key]) out[key] = { gx: tr.gx.slice(), t: [], b: [], p: {} };
      const o = out[key]; tr.t.forEach((t) => o.t.push(t + offT)); if (tr.f) o.f = (o.f || []).concat(tr.f);
      for (let q = 0; q < tr.b.length; q += 2) o.b.push(tr.b[q] * f, tr.b[q + 1]);
      Object.keys(tr.p).forEach((k) => { const i = map[k]; const dst = o.p[i] || (o.p[i] = []); while (dst.length < n0 * 2) dst.push(null); const src = tr.p[k]; for (let q = 0; q < src.length; q += 2) dst.push(src[q] == null ? null : src[q] * f, src[q + 1]); });
      Object.keys(o.p).forEach((i) => { while (o.p[i].length < o.t.length * 2) o.p[i].push(null); });
    });
    const scR = flip ? pt.scoreBlue : pt.scoreRed, scB = flip ? pt.scoreRed : pt.scoreBlue;
    pt.goals.forEach((g) => out.goals.push({ ki: g.ki >= 0 ? g.ki + off : -1, s: map[g.s], a: g.a >= 0 ? map[g.a] : -1, f: flip ? sw(g.f) : g.f, own: g.own, sc: g.sc ? (flip ? [accR + g.sc[1], accB + g.sc[0]] : [accR + g.sc[0], accB + g.sc[1]]) : null, ...(g.gt != null ? { gt: g.gt + offT, gf: g.gf } : {}) }));
    Object.keys(pt.ep || {}).forEach((k) => { const i = map[k]; out.ep[i] = (out.ep[i] || 0) + pt.ep[k]; });
    (out.offs = out.offs || []).push(offT);
    (pt.pz || []).forEach((x) => (out.pz = out.pz || []).push([n, x[0], x[1]])); // pausas: [repetición, fotograma inicial, fotograma final]
    out.ticks += pt.ticks | 0; out.spaceMode = out.spaceMode || !!pt.spaceMode; if (!out.stadium) out.stadium = pt.stadium;
    out.scoreRed += scR; out.scoreBlue += scB; accR += scR; accB += scB;
    out.possRed += flip ? pt.possBlue : pt.possRed; out.possBlue += flip ? pt.possRed : pt.possBlue;
    out.kicksRed += flip ? pt.kicksBlue : pt.kicksRed; out.kicksBlue += flip ? pt.kicksRed : pt.kicksBlue;
    out.passesRed += flip ? pt.passesBlue : pt.passesRed; out.passesBlue += flip ? pt.passesRed : pt.passesBlue;
    for (let i = 0; i < 3; i++) out.thirds[i] += (flip ? pt.thirds[2 - i] : pt.thirds[i]) | 0;
  });
  return out;
}

// Pausas del partido como intervalos en MILISEGUNDOS de la repetición: [{r, a, b}]. Un tramo suelto guarda [f0, f1]; uno unido guarda [r, f0, f1].
export function pauseRanges(part) {
  const z = (part && part.pz) || []; const merged = !!(part && part.offs);
  return z.map((x) => (merged ? { r: x[0], a: (x[1] * 1000) / 60, b: ((x[2] + 1) * 1000) / 60 } : { r: 0, a: (x[0] * 1000) / 60, b: ((x[1] + 1) * 1000) / 60 }));
}
export const pausedMs = (ranges, replay, t0, t1) => ranges.reduce((s, z) => s + (z.r === replay ? Math.max(0, Math.min(z.b, t1) - Math.max(z.a, t0)) : 0), 0);

// ---------- 2. Analizar un tramo compacto ----------
// Resumen del tiempo de reacción de un jugador: ms medios hasta moverse (solo si estaba quieto), % que no se movió en 1 s, % que ya estaba en movimiento.
export function reactSummary(a) {
  if (!a) return null; const n = a[0], none = a[2], mov = a[3], quiet = n + none, all = quiet + mov; if (!all) return null;
  return { n: quiet, avgMs: n ? Math.round(a[1] / n * 1000 / 60) : null, noneRate: quiet ? none / quiet : null, movingRate: mov / all, total: all, hist: a.slice(4) };
}
function blankPlayer(pi, p) {
  return { pi, nick: p.nick, nation: p.nation, team: p.team, goals: 0, assists: 0, ownGoals: 0, kicks: 0, shotsOT: 0, passesCompleted: 0, passesReceived: 0, passesFailed: 0, turnovers: 0, recoveries: 0, interceptions: 0, blocks: 0, keyPasses: 0, goalInvolvements: 0, consecutive: 0, sx: 0, sy: 0, blockKi: [] };
}

export function analyzePart(part) {
  if (!part) return null;
  const P = part.players.map((p, i) => { const b = blankPlayer(i, p); const tot = (part.ticks | 0) / 60; b.playedSec = p.sec != null ? p.sec : null; { const rc = part.react && part.react[i]; if (rc) b.react = { mate: reactSummary(rc.m), rival: reactSummary(rc.r) }; } b.played = p.sec != null && tot > 0 ? Math.max(0, Math.min(1, p.sec / tot)) : 1; return b; });
  const teamOf = (i) => { const t = part.players[i] && part.players[i].team; return t === 'R' || t === 'B' ? t : null; };
  const shotKi = new Set(part.shots.filter((s) => s[1] >= 0).map((s) => s[1]));
  const goalKi = new Set(part.goals.filter((g) => g.ki >= 0 && !g.own).map((g) => g.ki));
  const goalKiAll = new Set(part.goals.filter((g) => g.ki >= 0).map((g) => g.ki)); // tras estos toques hay saque inicial
  (part.breaks || []).forEach((k) => goalKiAll.add(k)); // empalmes de repeticiones unidas: tampoco hay pérdida ni recuperación entre el último toque de una y el primero de la siguiente
  const xs = part.kicks.map((k) => k[1]);
  const width = xs.length >= 10 ? Math.max.apply(null, xs) - Math.min.apply(null, xs) : 0;
  const dMin = width * INTERCEPT_RATIO;
  const pairs = {}, lost = {};
  let passesDerived = 0, unclassified = 0;

  part.goals.forEach((g) => {
    if (g.own) { if (P[g.s]) P[g.s].ownGoals++; return; }
    if (P[g.s]) { P[g.s].goals++; P[g.s].goalInvolvements++; }
    if (g.a >= 0 && P[g.a]) { P[g.a].assists++; P[g.a].goalInvolvements++; }
  });
  part.shots.forEach((s) => { if (P[s[0]]) P[s[0]].shotsOT++; });

  // Los shots sin enlace (ki = -1) no se pueden asociar a un toque: se cuentan como tiro pero no como "tiro previo"
  for (let i = 0; i < part.kicks.length; i++) {
    const c = part.kicks[i];
    if (P[c[0]]) { P[c[0]].kicks++; P[c[0]].sx += c[1]; P[c[0]].sy += c[2]; }
    if (i === 0) continue;
    const pr = part.kicks[i - 1];
    const a = pr[0], b = c[0];
    if (a === b) { if (P[a]) P[a].consecutive++; continue; }
    const ta = teamOf(a), tb = teamOf(b);
    if (!ta || !tb) { unclassified++; continue; }
    if (ta === tb) { // mismo equipo: pase completado (misma regla que el motor, incluso tras un gol)
      P[a].passesCompleted++; P[b].passesReceived++; passesDerived++;
      const k = a + '>' + b; pairs[k] = (pairs[k] || 0) + 1;
      // pase clave: el receptor, en su racha de toques consecutivos, dispara a puerta o marca
      let j = i; while (j + 1 < part.kicks.length && part.kicks[j + 1][0] === b) j++;
      for (let q = i; q <= j; q++) { if (shotKi.has(q) || goalKi.has(q)) { P[a].keyPasses++; break; } }
      continue;
    }
    if (goalKiAll.has(i - 1)) continue; // saque tras gol: no es pérdida ni recuperación
    const wasShot = shotKi.has(i - 1);
    P[a].turnovers++;
    if (!wasShot) P[a].passesFailed++;
    const lk = a + '>' + b; lost[lk] = (lost[lk] || 0) + 1;
    if (wasShot) { P[b].blocks++; P[b].blockKi.push(i); continue; }
    const dist = Math.hypot(c[1] - pr[1], c[2] - pr[2]);
    if (dMin > 0 && dist >= dMin) P[b].interceptions++; else P[b].recoveries++;
  }

  // Equipos
  const mkTeam = (code) => {
    const mem = P.filter((p) => p.team === code);
    const sum = (k) => mem.reduce((s, p) => s + p[k], 0);
    const red = code === 'R';
    const poss = red ? part.possRed : part.possBlue, possO = red ? part.possBlue : part.possRed;
    const t = {
      code, goals: red ? part.scoreRed : part.scoreBlue, goalsAgainst: red ? part.scoreBlue : part.scoreRed,
      shotsOT: sum('shotsOT'), kicks: sum('kicks'), passesCompleted: sum('passesCompleted'), passesFailed: sum('passesFailed'), turnovers: sum('turnovers'),
      recoveries: sum('recoveries'), interceptions: sum('interceptions'), blocks: sum('blocks'), keyPasses: sum('keyPasses'),
      assists: sum('assists'), possession: poss + possO > 0 ? poss / (poss + possO) : null, thirds: red ? part.thirds.slice() : part.thirds.slice().reverse(),
      players: mem.length,
    };
    return t;
  };
  const R = mkTeam('R'), B = mkTeam('B');
  R.shotsOTAgainst = B.shotsOT; B.shotsOTAgainst = R.shotsOT;
  [R, B].forEach((t) => {
    t.conversion = t.shotsOT > 0 ? t.goals / t.shotsOT : null;
    t.savesImplied = Math.max(0, t.shotsOTAgainst - t.goalsAgainst);
    const att = t.passesCompleted + t.passesFailed;
    t.passAccuracy = att > 0 ? t.passesCompleted / att : null;
  });
  const T = { R, B };
  P.forEach((p) => {
    const t = T[p.team]; if (!t) { p.offParticipation = null; p.defParticipation = null; p.kickShare = null; p.goalShare = null; p.passAccuracy = null; return; }
    const off = p.goals + p.assists + p.shotsOT + p.keyPasses;
    const goalsReal = P.filter((q) => q.team === p.team).reduce((s, q) => s + q.goals, 0);
    const offTeam = goalsReal + t.assists + t.shotsOT + t.keyPasses;
    const def = p.recoveries + p.interceptions + p.blocks, defTeam = t.recoveries + t.interceptions + t.blocks;
    p.offParticipation = offTeam > 0 ? off / offTeam : null;
    p.defParticipation = defTeam > 0 ? def / defTeam : null;
    p.kickShare = t.kicks > 0 ? p.kicks / t.kicks : null;
    p.goalShare = t.goals > 0 ? p.goalInvolvements / t.goals : null;
    const att = p.passesCompleted + p.passesFailed; p.passAccuracy = att > 0 ? p.passesCompleted / att : null;
    p.conversion = p.shotsOT > 0 ? p.goals / p.shotsOT : null;
  });
  const formations = detectRoles(part, P); R.formation = formations.R; B.formation = formations.B;
  const arr = (o) => Object.keys(o).map((k) => { const s = k.split('>'); return { a: +s[0], b: +s[1], n: o[k] }; });
  // Verificación cruzada contra los contadores del motor
  const engineGoalsR = part.goals.filter((g) => g.f === 'R').length, engineGoalsB = part.goals.filter((g) => g.f === 'B').length;
  const passesEngine = part.passesRed + part.passesBlue;
  const consistency = {
    scoreMatchesGoals: engineGoalsR === part.scoreRed && engineGoalsB === part.scoreBlue,
    passesMatch: part.spaceMode ? null : passesDerived === passesEngine,
    passesEngine, passesDerived, unclassifiedTransitions: unclassified,
    kicksMatch: part.kicks.length === part.kicksRed + part.kicksBlue,
  };
  return { players: P, teams: T, pairs: arr(pairs), lost: arr(lost), consistency, spaceMode: part.spaceMode, ticks: part.ticks, stadium: part.stadium, score: [part.scoreRed, part.scoreBlue], goalsList: part.goals, names: part.players.map((p) => p.nick) };
}


// ---------- Roles y formación por partido ----------
// A partir de DÓNDE tocó el balón cada jugador (posición del balón en sus toques) se deduce de qué jugó en ese partido:
// 'GK' portero, 'DEF' defensa, 'MID' medio, 'FWD' delantero. Así un 9 que se puso de portero se juzga como portero.
export const ROLE_LABEL = { GK: 'Portero', DEF: 'Defensa', MID: 'Medio', FWD: 'Delantero' };
export function detectRoles(part, P) {
  // Con posiciones reales (1 por segundo) y las x de las porterías que da el motor, el puesto sale de DÓNDE ESTÁ cada jugador, no de dónde toca el balón.
  const pos = part.pos && part.pos.t && part.pos.t.length >= 10 && part.pos.gx ? part.pos : null;
  const xsAll = part.kicks.map((k) => Math.abs(k[1])); let half = xsAll.length >= 6 ? Math.max(200, Math.max.apply(null, xsAll)) : 0;
  if (pos) half = Math.max(Math.abs(pos.gx[0]), Math.abs(pos.gx[1]), 50);
  // ---- Dirección de ataque de cada bando (+1 = hacia x positiva). Varias pistas, de más a menos fiable:
  //  3) tiros/goles claramente lejos del centro; 2) el jugador más extremo del equipo suele ser su portero (su portería queda atrás);
  //  1) tiros/goles cerca del centro (débil); 0) media de toques. Si ambos bandos coinciden, manda el de más confianza; el otro se invierte.
  const dirOf = (code) => {
    const xs = [];
    part.shots.forEach((sh) => { if (P[sh[0]] && P[sh[0]].team === code && sh[1] >= 0 && part.kicks[sh[1]]) xs.push(part.kicks[sh[1]][1]); });
    part.goals.forEach((g) => { if (g.f === code && !g.own && g.ki >= 0 && part.kicks[g.ki]) xs.push(part.kicks[g.ki][1]); });
    const m = xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
    if (half && xs.length && Math.abs(m) >= 0.3 * half) return { d: Math.sign(m), c: 3 };
    const mem = P.filter((p) => p.team === code && p.kicks >= 3);
    if (half && mem.length >= 3) { let best = 0; mem.forEach((p) => { const mx = p.sx / p.kicks; if (Math.abs(mx) > Math.abs(best)) best = mx; }); if (Math.abs(best) >= 0.25 * half) return { d: -Math.sign(best), c: 2 }; }
    if (xs.length && Math.abs(m) > 20) return { d: Math.sign(m), c: 1 };
    let n = 0, sx = 0; P.forEach((p) => { if (p.team === code) { n += p.kicks; sx += p.sx; } });
    return { d: n && Math.abs(sx / n) > 20 ? Math.sign(sx / n) : 0, c: 0 };
  };
  const dir = {}; { const R = dirOf('R'), B = dirOf('B'); let dr = R.d, db = B.d;
    if (dr && db && dr === db) { if (R.c >= B.c) db = -dr; else dr = -db; }
    if (!dr && db) dr = -db; if (!db && dr) db = -dr; dir.R = dr; dir.B = db; }
  if (pos) { const d0 = Math.sign(pos.gx[1] - pos.gx[0]); dir.R = d0; dir.B = -d0; } // el rojo ataca hacia la portería azul (dato exacto del motor)
  const form = {};
  const cl = (v) => Math.max(-1, Math.min(1, v));
  // Reparte puestos entre los jugadores de un bando a partir de su profundidad (-1 su portería … +1 la rival).
  // Relativa al equipo: si todo el equipo está adelantado se le quita el 70 % de ese desplazamiento.
  // Portero: el más atrasado, bien separado del segundo, y solo con ≥ 3 jugadores (en 2 contra 2 no hay portero).
  // Si no se detecta portero y hay ≥ 3 jugadores, el más atrasado es al menos defensa (nunca se le exige crear ni marcar).
  const classify = (arr) => { // arr: [{k, depth}] -> mapa k -> {role, depth}
    const out = new Map(); if (!arr.length) return out;
    const L = arr.slice().sort((x, y) => x.depth - y.depth);
    const second = L[1] ? L[1].depth : null, gap0 = second != null ? second - L[0].depth : 1;
    const isGK = L.length >= 3 && (L[0].n == null || L[0].n >= 2) && ((L[0].depth <= -0.45 && (gap0 >= 0.12 || L[0].depth <= -0.7)) || (L[0].depth < 0 && gap0 >= 0.45));
    const field = isGK ? L.slice(1) : L; const c = field.length ? field.reduce((a, x) => a + x.depth, 0) / field.length : 0; const shift = 0.7 * c;
    if (isGK) out.set(L[0].k, { role: 'GK', depth: L[0].depth });
    field.forEach((x) => { const d = cl(x.depth - shift); out.set(x.k, { role: d < -0.12 ? 'DEF' : d > 0.22 ? 'FWD' : 'MID', depth: d }); });
    if (!isGK && field.length >= 3 && !field.some((x) => out.get(x.k).role === 'DEF')) out.get(field[0].k).role = 'DEF';
    return out;
  };
  // Por tramos: el partido se parte en bloques de toques consecutivos y se detecta el puesto en cada bloque (rotaciones, cambios de portero).
  const nb = part.kicks.length >= 60 ? 3 : part.kicks.length >= 30 ? 2 : 1;
  const nK = part.kicks.length, lo = (bi) => Math.floor(nK * bi / nb);
  const Tend = pos ? pos.t[pos.t.length - 1] + 60 : 0, tlo = (bi) => Tend * bi / nb;
  const blockOf = (ki) => { if (pos && part.kicks[ki] && part.kicks[ki][3] != null) return Math.min(nb - 1, Math.floor(part.kicks[ki][3] / (Tend / nb))); for (let bi = nb - 1; bi >= 0; bi--) if (ki >= lo(bi)) return bi; return 0; };
  const pdep = (p, a, b, code) => { const arr = pos.p[p.pi]; if (!arr) return null; let n = 0, sx = 0; for (let i = 0; i < pos.t.length; i++) { if (pos.t[i] < a || pos.t[i] >= b) continue; const x = arr[2 * i]; if (x == null) continue; n++; sx += x; } return n ? { n, d: cl(dir[code] * (sx / n) / half) } : null; };
  ['R', 'B'].forEach((code) => {
    const mem = P.filter((p) => p.team === code); mem.forEach((p) => { p.depth = null; p.role = null; p.roleMix = null; p.gaResp = null; p.saves = null; });
    if (!dir[code] || !half) { form[code] = null; return; }
    const rated = pos ? mem.filter((p) => { const q = pdep(p, 0, Infinity, code); return q && q.n >= 3; }) : mem.filter((p) => p.kicks >= 1); // con un solo toque ya se le deduce un puesto (no puede ser portero)
    const full = classify(rated.map((p) => { if (pos) { const q = pdep(p, 0, Infinity, code); return { k: p, depth: q.d, n: q.n }; } return { k: p, depth: cl(dir[code] * (p.sx / p.kicks) / half), n: p.kicks }; }));
    rated.forEach((p) => { const r = full.get(p); p.depth = r.depth; p.role = r.role; });
    const gkBlocks = new Map(); // jugador -> bloques en los que fue portero
    if (nb > 1 && rated.length >= 2) {
      const acc = new Map(); rated.forEach((p) => acc.set(p, {}));
      for (let bi = 0; bi < nb; bi++) {
        const st = new Map(); if (!pos) for (let i = lo(bi); i < lo(bi + 1); i++) { const k = part.kicks[i], p = P[k[0]]; if (!p || !acc.has(p)) continue; const q = st.get(p) || { n: 0, sx: 0 }; q.n++; q.sx += k[1]; st.set(p, q); }
        const arr = []; if (pos) rated.forEach((p) => { const q = pdep(p, tlo(bi), tlo(bi + 1), code); if (q && q.n >= 3) arr.push({ k: p, depth: q.d, n: q.n }); }); else st.forEach((q, p) => { if (q.n >= 2) arr.push({ k: p, depth: cl(dir[code] * (q.sx / q.n) / half), n: q.n }); });
        if (arr.length < 2) continue;
        const res = classify(arr); arr.forEach((x) => { const r = res.get(x.k); const a = acc.get(x.k); const e = a[r.role] || (a[r.role] = { n: 0, d: 0 }); e.n += x.n; e.d += r.depth * x.n; if (r.role === 'GK') gkBlocks.set(x.k, (gkBlocks.get(x.k) || []).concat(bi)); });
      }
      rated.forEach((p) => {
        const a = acc.get(p), tot = Object.keys(a).reduce((s, k) => s + a[k].n, 0); if (!tot) return;
        const mix = Object.keys(a).map((k) => ({ role: k, share: a[k].n / tot, depth: a[k].d / a[k].n })).filter((m) => m.share >= 0.25);
        if (!mix.length) return; const whole = p.role;
        mix.sort((x, y) => (y.share - x.share) || ((y.role === whole) - (x.role === whole)));
        const sum = mix.reduce((s, m) => s + m.share, 0);
        p.role = mix[0].role; p.depth = mix[0].depth;
        if (mix.length > 1) p.roleMix = mix.map((m) => ({ role: m.role, share: m.share / sum, depth: m.depth }));
      });
    } else rated.forEach((p) => { if (p.role === 'GK') gkBlocks.set(p, [0]); });
    // goles encajados mientras el jugador fue portero (para no cargarle los de otro portero ni los de antes de entrar)
    gkBlocks.forEach((bl, p) => {
      let n = 0; const unk = [];
      part.goals.forEach((g) => { if (g.f === code) return; if (g.ki >= 0) { if (bl.includes(blockOf(g.ki))) n++; } else unk.push(g); });
      p.gaResp = n + unk.length * (bl.length / nb);
      p.saves = (p.blockKi || []).filter((ki) => bl.includes(blockOf(ki))).length; // solo las paradas de cuando estuvo de portero
    });
    const c = { GK: 0, DEF: 0, MID: 0, FWD: 0 }; rated.forEach((p) => { c[p.role]++; });
    form[code] = { GK: c.GK, DEF: c.DEF, MID: c.MID, FWD: c.FWD, text: (c.GK ? 'Portero + ' : '') + [c.DEF, c.MID, c.FWD].join('-'), dir: dir[code] };
  });
  return form;
}

// ---------- Nota rápida (estilo Spike), MVP y valla invicta ----------
// Base 6; goles +0,5 (tope 1,5), asistencias +0,35 (tope 0,8), autogol −0,6 (los goles pesan poco: la nota premia el juego completo); tiros a puerta +0,3 (tope 1,2); pases clave +0,25 (tope 0,75); bloqueos +0,12 (tope 0,5);
// victoria +0,3 / derrota −0,2. Términos por volumen RELATIVOS a los demás del partido (precisión de pases, recuperaciones por minuto y
// participación en los toques del equipo), que entran gradualmente durante los 3 primeros minutos. Spike no publica la escala exacta de esos
// tres términos: aquí se acotan a ±0,5, ±0,4 y ±0,3. Resultado 3–10.
export function quickRatings(players, score, ticks) {
  const out = new Map(); const list = (players || []).filter((p) => p && (p.team === 'R' || p.team === 'B'));
  if (!list.length) return out;
  const mins = (p) => Math.max(0.05, p.playedSec != null ? p.playedSec / 60 : (ticks || 0) / 3600);
  const acc = (p) => { const n = (p.passesCompleted || 0) + (p.passesFailed || 0); return n >= 4 ? p.passesCompleted / n : null; };
  const accs = list.map(acc).filter((x) => x != null), avgAcc = accs.length ? accs.reduce((a, b) => a + b, 0) / accs.length : null;
  const rpm = (p) => (p.recoveries || 0) / Math.max(1, mins(p)), avgRpm = list.reduce((s, p) => s + rpm(p), 0) / list.length;
  const teamKicks = { R: 0, B: 0 }, teamN = { R: 0, B: 0 }; list.forEach((p) => { teamKicks[p.team] += p.kicks || 0; teamN[p.team]++; });
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  list.forEach((p) => {
    const gf = score ? score[p.team === 'R' ? 0 : 1] : null, ga = score ? score[p.team === 'R' ? 1 : 0] : null;
    let v = 6 + Math.min(1.5, (p.goals || 0) * 0.5) + Math.min(0.8, (p.assists || 0) * 0.35) - Math.min(1, (p.ownGoals || 0) * 0.6) + Math.min(1.2, 0.3 * (p.shotsOT || 0)) + Math.min(0.75, 0.25 * (p.keyPasses || 0)) + Math.min(0.5, 0.12 * (p.blocks || 0)) + (gf == null ? 0 : gf > ga ? 0.3 : gf < ga ? -0.2 : 0);
    const phase = Math.min(1, mins(p) / 3); let vol = 0;
    const a = acc(p); if (a != null && avgAcc != null) vol += cl((a - avgAcc) * 2, -0.5, 0.5);
    vol += cl((rpm(p) - avgRpm) * 1.5, -0.4, 0.4);
    if (teamKicks[p.team] > 0 && teamN[p.team] > 0) vol += cl(((p.kicks || 0) / teamKicks[p.team] * teamN[p.team] - 1) * 0.3, -0.3, 0.3);
    out.set(p.nick, Math.round(cl(v + phase * vol, 3, 10) * 10) / 10);
  });
  return out;
}
// MVP del partido: la nota rápida más alta; en empate, más goles + asistencias. Devuelve el jugador (de cualquier bando) o null.
export function mvpOf(players, quick) {
  let best = null;
  (players || []).forEach((p) => { const q = quick.get(p.nick); if (q == null) return; const ga = (p.goals || 0) + (p.assists || 0); if (!best || q > best.q || (q === best.q && ga > best.ga)) best = { p, q, ga }; });
  return best ? { nick: best.p.nick, team: best.p.team, rating: best.q } : null;
}

// Tramo principal de una repetición (el de más duración, igual que el historial de la app)
export function mainPartIndex(parts) {
  let best = 0; (parts || []).forEach((p, i) => { if (p.ticks > parts[best].ticks) best = i; }); return best;
}

// ---------- 3. Agregación de actuaciones ----------
export const SUM_KEYS = ['goals', 'assists', 'ownGoals', 'kicks', 'shotsOT', 'passesCompleted', 'passesReceived', 'passesFailed', 'turnovers', 'recoveries', 'interceptions', 'blocks', 'keyPasses', 'goalInvolvements'];
export function aggregateRows(rows) {
  const t = { matches: rows.length };
  SUM_KEYS.forEach((k) => { t[k] = rows.reduce((s, r) => s + (r[k] || 0), 0); });
  const avg = (k) => { const v = rows.map((r) => r[k]).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  t.offParticipation = avg('offParticipation'); t.defParticipation = avg('defParticipation'); t.kickShare = avg('kickShare'); t.goalShare = avg('goalShare');
  const att = t.passesCompleted + t.passesFailed; t.passAccuracy = att > 0 ? t.passesCompleted / att : null;
  t.conversion = t.shotsOT > 0 ? t.goals / t.shotsOT : null;
  t.perMatch = {}; SUM_KEYS.forEach((k) => { t.perMatch[k] = rows.length ? t[k] / rows.length : 0; });
  return t;
}

// ---------- 4. Calificaciones ----------
export const CRITERIA = [
  { id: 'positioning', label: 'Posicionamiento', auto: true },
  { id: 'vision', label: 'Visión de juego', auto: true },
  { id: 'passing', label: 'Precisión de pases', auto: true },
  { id: 'finishing', label: 'Definición', auto: true },
  { id: 'defense', label: 'Defensa', auto: true },
  { id: 'recoveries', label: 'Recuperaciones', auto: true },
  { id: 'involvement', label: 'Participación', auto: true },
  { id: 'creation', label: 'Creación de oportunidades', auto: true },
  { id: 'decisions', label: 'Decisiones', auto: true },
];
// Criterios propios del portero (se usan cuando en ese partido jugó de portero)
export const GK_CRITERIA = [
  { id: 'saves', label: 'Paradas', auto: true },
  { id: 'concede', label: 'Goles encajados', auto: true },
  { id: 'gkPosition', label: 'Colocación', auto: true },
  { id: 'clearances', label: 'Despejes y salidas', auto: true },
  { id: 'distribution', label: 'Distribución', auto: true },
  { id: 'security', label: 'Seguridad con el balón', auto: true },
];
export const GK_WEIGHTS = { saves: 2.2, concede: 2.2, gkPosition: 1.4, clearances: 1, distribution: 1, security: 1 };
// Criterios propios de cada puesto de campo
export const DEF_CRITERIA = [
  { id: 'cuts', label: 'Cortes', auto: true }, { id: 'solidity', label: 'Solidez defensiva', auto: true }, { id: 'defPosition', label: 'Colocación defensiva', auto: true },
  { id: 'recoveries', label: 'Recuperaciones', auto: true }, { id: 'buildUp', label: 'Salida de balón', auto: true }, { id: 'security', label: 'Seguridad con el balón', auto: true },
];
export const MID_CRITERIA = [
  { id: 'passing', label: 'Precisión de pases', auto: true }, { id: 'creation', label: 'Creación', auto: true }, { id: 'vision', label: 'Visión de juego', auto: true },
  { id: 'control', label: 'Control del juego', auto: true }, { id: 'work', label: 'Trabajo sin balón', auto: true }, { id: 'midPosition', label: 'Colocación', auto: true }, { id: 'decisions', label: 'Decisiones', auto: true },
];
export const FWD_CRITERIA = [
  { id: 'finishing', label: 'Definición', auto: true }, { id: 'shooting', label: 'Remate', auto: true }, { id: 'threat', label: 'Peligro en ataque', auto: true },
  { id: 'linkup', label: 'Juego asociado', auto: true }, { id: 'fwdPosition', label: 'Desmarque y ubicación', auto: true }, { id: 'pressing', label: 'Presión', auto: true }, { id: 'decisions', label: 'Decisiones', auto: true },
];
export const DEF_WEIGHTS = { cuts: 1.8, solidity: 1.6, defPosition: 1.3, recoveries: 1.2, buildUp: 1, security: 1 };
export const MID_WEIGHTS = { passing: 1.2, creation: 1.2, vision: 1.2, control: 1.2, work: 1, midPosition: 1, decisions: 1 };
export const FWD_WEIGHTS = { finishing: 2, shooting: 1.4, threat: 1.4, linkup: 1, fwdPosition: 1.1, pressing: 0.5, decisions: 1 };
export const ROLE_SETS = { GK: GK_CRITERIA, DEF: DEF_CRITERIA, MID: MID_CRITERIA, FWD: FWD_CRITERIA };
export const criteriaFor = (role) => ROLE_SETS[role] || CRITERIA;
export const MIN_POP_ROWS = 8, MIN_POP_MATCHES = 2, MIN_PLAYER_KICKS = 3;

function pctRank(v, pop) {
  if (v == null || !pop.length) return null;
  let lt = 0, eq = 0; pop.forEach((x) => { if (x < v) lt++; else if (x === v) eq++; });
  return (lt + 0.5 * eq) / pop.length;
}
const mean = (a) => { const v = a.filter((x) => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
const clamp10 = (x) => Math.max(0, Math.min(10, x));

// Nota del resultado del partido para el equipo del jugador (0–10): victoria 7–10 según la diferencia, empate 5, derrota 0–3.
export function resultScore(gf, ga) {
  if (gf == null || ga == null) return null;
  const d = gf - ga;
  return d > 0 ? Math.min(10, 7 + 0.75 * d) : d < 0 ? Math.max(0, 3 + 0.75 * d) : 5;
}

// TODAS las calificaciones salen del motor: del partido (resultado, goles, tiros, pases, toques, recuperaciones…) y, si hay suficientes datos,
// se mezclan con el percentil del jugador frente a otras actuaciones EN EL MISMO ROL. No hay nada manual.
// Se juzga según lo que jugó en ESE partido (row.role: GK/DEF/MID/FWD): a un portero no se le exige marcar ni crear, a un delantero no se le
// castiga por no defender. Los criterios que no aplican al rol quedan sin valor (null) y no entran en la media.
// row.ctx = contexto del equipo en ese partido { gf, ga, poss, size, shotsOTAgainst }.
export const ROLE_WEIGHTS = {
  GK: { defense: 2.5, positioning: 1.5, passing: 1, decisions: 1, recoveries: 0.7, vision: 0.5 },
  DEF: { defense: 1.6, recoveries: 1.2, positioning: 1.2, passing: 1, decisions: 1, involvement: 0.8, vision: 0.8, creation: 0.6, finishing: 0.6 },
  MID: { passing: 1.2, vision: 1.2, creation: 1.2, recoveries: 1, involvement: 1.2, positioning: 1, decisions: 1, defense: 0.8, finishing: 0.8 },
  FWD: { finishing: 1.8, creation: 1.2, involvement: 1, positioning: 1, passing: 0.8, decisions: 1, vision: 0.8, recoveries: 0.5, defense: 0.4 },
};
export function autoRatings(row, population) {
  const out = autoRatings0(row, population);
  if (row.roleMix && row.roleMix.length > 1) { // jugó varios puestos: la nota general es la media de la nota en cada puesto, según el peso de cada uno
    out.mix = row.roleMix.map((m) => { const o = m.role === row.role ? out : autoRatings0({ ...row, role: m.role, depth: m.depth }, population); o.played = row.played != null ? row.played : 1; o.decisive = row.goals + row.assists + row.ownGoals; const f = finalRatings(null, o); return { role: m.role, share: m.share, overall: f.values.overall, values: f.values, criteria: o.criteria }; });
  }
  // acciones decisivas: goles, asistencias y autogoles cuentan aunque haya jugado poco
  out.decisive = row.goals + row.assists + row.ownGoals; out.played = row.played != null ? row.played : 1; out.playedSec = row.playedSec != null ? row.playedSec : null; out.quick = row.quick != null ? row.quick : null; return out;
}
function autoRatings0(row, population) {
  const ctx = row.ctx || {};
  const role = row.role || null;
  const pop = role ? population.filter((r) => r.role === role) : population;
  // La nota NO se mezcla con el percentil frente a otras actuaciones: así no cambia al añadir partidos (antes sí cambiaba).
  const popOk = false; void pop;
  const col = (f) => pop.map(f);
  const att = row.passesCompleted + row.passesFailed;
  const acc = att >= 3 ? row.passesCompleted / att : null;
  const accOf = (r) => { const a = r.passesCompleted + r.passesFailed; return a >= 3 ? r.passesCompleted / a : null; };
  const blend = (abs, pct) => (abs == null ? null : popOk && pct != null ? 0.5 * abs + 0.5 * (pct * 10) : abs);
  const lowData = row.kicks < MIN_PLAYER_KICKS;
  const size = ctx.size > 0 ? ctx.size : 3;
  const share = row.kickShare != null ? row.kickShare : null;
  const gk = role === 'GK', def = role === 'DEF', fwd = role === 'FWD';
  const fieldRole = role === 'DEF' || role === 'MID' || role === 'FWD';
  if (fieldRole) { // ---- criterios propios del puesto de campo (0–10; null = no aplica / sin datos)
    const gaC = ctx.ga != null ? ctx.ga : null, dom = ctx.poss != null ? ctx.poss - 0.5 : 0;
    const defN = row.blocks + row.interceptions, work = defN + row.recoveries;
    const cutBase = ctx.shotsOTAgainst != null && ctx.shotsOTAgainst <= 1 ? 5 : 3.5; // si casi no hubo tiros en contra, no hubo qué cortar: base neutra
    const accScore = acc != null ? blend(clamp10((acc - 0.4) / 0.55 * 10), pctRank(acc, col(accOf).filter((x) => x != null))) : null;
    const sec = row.kicks > 0 ? 1 - row.turnovers / row.kicks : null;
    const secScore = sec != null ? clamp10((sec - 0.45) / 0.5 * 10) : null;
    const zoneOf = (ideal) => (row.depth != null ? clamp10(10 - 7 * Math.abs(row.depth - ideal)) : 5);
    const creS = blend(clamp10(4 + 2.2 * row.assists + 1.0 * row.keyPasses), mean([pctRank(row.assists, col((r) => r.assists)), pctRank(row.keyPasses, col((r) => r.keyPasses))]));
    const shotsN = row.shotsOT + row.goals;
    const finS = blend(clamp10(4 + 1.8 * row.goals + 0.6 * Math.max(0, row.shotsOT - row.goals) - 1.5 * row.ownGoals), mean([pctRank(row.goals, col((r) => r.goals)), pctRank(row.shotsOT, col((r) => r.shotsOT))]));
    let values;
    if (def) values = {
      cuts: clamp10(cutBase + (10 - cutBase) * (1 - Math.exp(-0.55 * defN)) - 1.5 * row.ownGoals),
      solidity: gaC != null ? clamp10(10 - 1.8 * gaC + 0.5 * Math.min(3, defN)) : null,
      defPosition: zoneOf(-0.35),
      recoveries: blend(clamp10(4 + 1.0 * row.recoveries + 0.4 * row.interceptions), pctRank(row.recoveries, col((r) => r.recoveries))),
      buildUp: accScore, security: secScore,
    };
    else if (role === 'MID') values = {
      passing: accScore != null ? accScore : 5, creation: creS,
      vision: clamp10(0.5 * creS + 0.5 * (accScore != null ? accScore : 5)),
      control: clamp10(0.6 * (share != null ? clamp10(5 * share * size) : 5) + 0.4 * clamp10(5 + 10 * dom)),
      work: blend(clamp10(4 + 0.9 * work), pctRank(work, col((r) => r.blocks + r.interceptions + r.recoveries))),
      midPosition: clamp10(zoneOf(0)), decisions: secScore != null ? clamp10(shotsN > 0 ? 0.85 * secScore + 0.15 * finS : secScore) : 5,
    };
    else values = {
      finishing: shotsN === 0 && row.ownGoals === 0 ? null : finS,
      shooting: shotsN === 0 ? null : clamp10(3 + 1.4 * row.shotsOT + (row.shotsOT > 0 ? 3 * row.goals / row.shotsOT : 0)),
      threat: row.offParticipation != null ? clamp10(2 + 10 * row.offParticipation * size / 2) : 4,
      linkup: clamp10(0.6 * clamp10(4 + 2.2 * row.assists + 1.0 * row.keyPasses) + 0.4 * (accScore != null ? accScore : 5)),
      fwdPosition: clamp10(zoneOf(0.4)),
      pressing: work === 0 ? null : clamp10(3.5 + 1.0 * work),
      decisions: secScore != null ? clamp10(shotsN > 0 ? 0.85 * secScore + 0.15 * finS : secScore) : 5,
    };
    Object.keys(values).forEach((k) => { values[k] = values[k] == null ? null : r1(clamp10(values[k])); });
    return { values, enough: true, lowData, role, criteria: role, weights: role === 'DEF' ? DEF_WEIGHTS : role === 'MID' ? MID_WEIGHTS : FWD_WEIGHTS, result: resultScore(ctx.gf, ctx.ga), popOk, reason: lowData ? 'Pocos toques en este partido (' + row.kicks + '): la nota se apoya sobre todo en el resultado y el resto del equipo.' : '' };
  }
  if (gk) { // ---- criterios de portero (0–10; null = sin datos para valorarlo en este partido)
    // Paradas = tiros que él tocó tras un disparo a puerta (no se le acreditan los que bloquea un defensa); goles = los de su etapa en la portería.
    const ga = row.gaResp != null ? row.gaResp : ctx.ga != null ? ctx.ga : null, saved = row.saves != null ? row.saves : row.blocks, faced = ga != null ? saved + ga : null;
    const saves = faced != null && faced > 0 ? clamp10(10 * (saved / faced) * 0.9 + Math.min(1.5, 0.5 * saved)) : null;
    // sin ningún tiro que juzgar (ni parada ni gol) no hay nota de "goles encajados": que el equipo domine no es mérito del portero
    const concede = ga != null && !(ga === 0 && saved === 0) ? clamp10(10 - 2.2 * ga - 1.5 * row.ownGoals + 0.6 * Math.min(saved, 3)) : null;
    const zone = row.depth != null ? clamp10(10 - 7 * Math.abs(row.depth + 0.8)) : null;
    const gkPosition = zone != null ? zone : 5;
    const act = row.interceptions + row.recoveries; // los bloqueos de tiros ya cuentan como paradas: no se cuentan dos veces
    const clearances = clamp10(5 + 1.2 * act - 0.4 * (row.turnovers > 2 ? row.turnovers - 2 : 0));
    const distribution = acc != null ? blend(clamp10((acc - 0.4) / 0.55 * 10), pctRank(acc, col(accOf).filter((x) => x != null))) : null;
    const sec = row.kicks > 0 ? 1 - row.turnovers / row.kicks : null;
    const security = sec != null ? clamp10((sec - 0.45) / 0.5 * 10) : null;
    const values = { saves, concede, gkPosition, clearances, distribution, security };
    Object.keys(values).forEach((k) => { values[k] = values[k] == null ? null : r1(clamp10(values[k])); });
    const res = resultScore(ctx.gf, ctx.ga);
    return { values, enough: true, lowData, role, criteria: 'GK', weights: GK_WEIGHTS, result: res, popOk, faced, saved, reason: faced === 0 ? 'Su portería no recibió tiros a puerta: las paradas no se puntúan y la nota se apoya en lo demás.' : (lowData ? 'Pocos toques en este partido (' + row.kicks + '): la nota se apoya sobre todo en las paradas, los goles encajados y el resultado.' : '') };
  }

  // ---- criterios (valor 0–10, o null si no aplica a su rol en este partido)
  const passing = acc != null ? blend(clamp10((acc - 0.4) / 0.55 * 10), pctRank(acc, col(accOf).filter((x) => x != null))) : 5;
  const shots = row.shotsOT + row.goals;
  const finAbs = clamp10((fwd ? 4 : 5) + 1.8 * row.goals + 0.6 * Math.max(0, row.shotsOT - row.goals) - 1.5 * row.ownGoals);
  const finishing = (gk || def || role === 'MID') && shots === 0 && row.ownGoals === 0 ? null : blend(finAbs, mean([pctRank(row.goals, col((r) => r.goals)), pctRank(row.shotsOT, col((r) => r.shotsOT))]));
  const defCount = row.blocks + row.interceptions;
  const concededPenalty = ctx.ga != null ? Math.min(2.5, 0.6 * ctx.ga) : 0, cleanBonus = ctx.ga === 0 ? 1 : 0;
  let defense;
  if (gk) { // portero: paradas (tiros a puerta que le llegaron y no fueron gol), goles encajados y portería a cero
    const faced = ctx.shotsOTAgainst != null ? ctx.shotsOTAgainst : null, saves = faced != null && ctx.ga != null ? Math.max(0, faced - ctx.ga) : 0;
    defense = clamp10(5 + 1.0 * saves + 0.4 * defCount - 1.4 * (ctx.ga || 0) + (ctx.ga === 0 ? 1.5 : 0) - 1.5 * row.ownGoals);
  } else if (fwd && defCount === 0 && row.ownGoals === 0) defense = null;
  else defense = blend(clamp10(5 + 1.1 * defCount + (row.defParticipation != null ? 1.5 * (row.defParticipation - 1 / size) * size / 2 : 0) - (fwd ? 0 : concededPenalty) + (fwd ? 0 : cleanBonus) - 1.5 * row.ownGoals), pctRank(defCount, col((r) => r.blocks + r.interceptions)));
  const recAbs = clamp10((gk ? 5 : 4) + (gk ? 0.8 : 1.0) * row.recoveries + 0.4 * row.interceptions);
  const recoveries = fwd && row.recoveries === 0 && row.interceptions === 0 ? null : blend(recAbs, pctRank(row.recoveries, col((r) => r.recoveries)));
  const invAbs = share != null ? clamp10(5 * (share * size)) : 5;
  const involvement = gk ? null : blend(invAbs, share != null ? pctRank(share, col((r) => r.kickShare).filter((x) => x != null)) : null);
  const creAbs = clamp10(4 + 2.2 * row.assists + 1.0 * row.keyPasses);
  const creation = (gk || def) && row.assists === 0 && row.keyPasses === 0 ? null : blend(creAbs, mean([pctRank(row.assists, col((r) => r.assists)), pctRank(row.keyPasses, col((r) => r.keyPasses))]));
  // Posicionamiento: qué tan bien ocupó la zona que le toca a su rol (portero atrás, defensa atrás-medio, medio centro, delantero arriba) y si su equipo dominó.
  const ideal = gk ? -0.8 : def ? -0.35 : fwd ? 0.4 : 0;
  const dom = ctx.poss != null ? ctx.poss - 0.5 : 0;
  const zone = row.depth != null ? clamp10(10 - 7 * Math.abs(row.depth - ideal)) : null;
  const bal = row.offParticipation != null && row.defParticipation != null ? 1 - Math.min(1, Math.abs(row.offParticipation - row.defParticipation) * size) : 0.5;
  const positioning = zone != null ? clamp10(zone) : clamp10(4 + 3 * bal + 6 * dom + (share != null ? 2 * Math.min(1, share * size / 2) : 0));
  // Visión: pases clave y asistencias con pases de calidad (portero y defensa: solo la calidad del pase)
  const vision = gk || def ? (creation != null ? 0.5 * creation + 0.5 * passing : passing) : clamp10(0.45 * creation + 0.35 * passing + 0.2 * (involvement != null ? involvement : 5));
  // Decisiones: cuidar el balón (pérdidas por toque) y elegir bien los tiros.
  const sec = row.kicks > 0 ? 1 - row.turnovers / row.kicks : null;
  const decAbs = sec != null ? clamp10((sec - 0.45) / 0.5 * 10) : 5;
  const decisions = clamp10(shots > 0 ? 0.8 * decAbs + 0.2 * finAbs : decAbs);
  const values = { positioning, vision, passing, finishing, defense, recoveries, involvement, creation, decisions };
  Object.keys(values).forEach((k) => { values[k] = values[k] == null ? null : r1(clamp10(values[k])); });
  const res = resultScore(ctx.gf, ctx.ga);
  return { values, enough: true, lowData, role, weights: ROLE_WEIGHTS[role] || null, result: res, popOk, reason: lowData ? 'Pocos toques en este partido (' + row.kicks + '): la nota se apoya sobre todo en el resultado y el resto del equipo.' : '' };
}

// Valor final por criterio: manual > automático. La nota general sale de la media de criterios disponibles (≥ 3) salvo que haya una manual.
export function finalRatings(manual, auto) {
  // La calificación es 100 % calculada (el parámetro manual se conserva solo por compatibilidad con copias antiguas y se ignora).
  const list = criteriaFor(auto && auto.criteria);
  const out = {}, src = {};
  // Minutos jugados: quien entró tarde o jugó muy poco no puede brillar ni hundirse; su nota se acerca al 5 neutro (confianza = minutos / 60 % del partido)
  const pf = auto && auto.played != null ? auto.played : 1;
  // Confianza por minutos; las acciones decisivas (goles, asistencias, autogoles) la elevan: un suplente que mete 2 goles no queda en 5. Con muy pocos toques, tope 0.5.
  let conf = pf >= 0.6 ? 1 : Math.max(0.15, pf / 0.6); conf = Math.min(1, conf + 0.2 * ((auto && auto.decisive) || 0)); if (auto && auto.lowData) conf = Math.min(conf, 0.5);
  const shrink = (v) => (v == null || conf >= 1 ? v : r1(5 + (v - 5) * conf));
  list.forEach((c) => { const a = auto && auto.values ? shrink(auto.values[c.id]) : null; out[c.id] = a != null ? a : null; src[c.id] = a != null ? 'calc' : null; });
  // Criterios "solo suman" (presión del delantero): entran en la media únicamente si mejoran la nota; hacer poco nunca puede restar frente a no hacer nada.
  const BONUS = { FWD: ['pressing'] }[auto && auto.criteria] || [];
  if (BONUS.length) { const rest = list.filter((c) => !BONUS.includes(c.id) && out[c.id] != null); if (rest.length) { const w0 = (auto && auto.weights) || {}; let a = 0, b = 0; rest.forEach((c) => { const k = w0[c.id] != null ? w0[c.id] : 1; a += k; b += k * out[c.id]; }); const mu = b / a; BONUS.forEach((id) => { if (out[id] != null && out[id] < mu) { out[id] = null; src[id] = null; } }); } }
  const vals = list.map((c) => out[c.id]).filter((x) => x != null);
  if (vals.length >= 3) {
    const w = (auto && auto.weights) || {}; let sw = 0, sv = 0; list.forEach((c) => { if (out[c.id] != null) { const k = w[c.id] != null ? w[c.id] : 1; sw += k; sv += k * out[c.id]; } });
    const base = sw > 0 ? sv / sw : mean(vals), res = auto && auto.result != null ? shrink(auto.result) : null;
    out.overall = r1(clamp10(res != null ? 0.75 * base + 0.25 * res : base)); src.overall = 'calc';
    if (auto && auto.mix && auto.mix.every((m) => m.overall != null)) out.overall = r1(auto.mix.reduce((s, m) => s + m.share * m.overall, 0));
  } else { out.overall = null; src.overall = null; }
  // La nota principal del partido es la nota estilo Spike (la media de criterios por puesto queda como detalle).
  if (auto && auto.quick != null) { out.overallCriteria = out.overall; out.overall = auto.quick; src.overall = 'calc'; }
  return { values: out, sources: src, criteria: (auto && auto.criteria) || 'STD', mix: auto && auto.mix ? auto.mix.map((m) => ({ role: m.role, share: m.share, values: m.values, criteria: m.criteria })) : null, weight: conf, played: pf, playedSec: auto && auto.playedSec != null ? auto.playedSec : null };
}
