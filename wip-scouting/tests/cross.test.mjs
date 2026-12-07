// Cruce de línea con muestras REALES de una repetición (CI): el motor recoloca el balón en el centro casi al marcar, y la muestra 10/s suele no verlo pasada la línea.
import { detectEvents } from '../src/scouting/hl/events.js';
import assert from 'assert';
const FX = [{"kick": 461, "t": [-29, -23, -17, -11, -5, 1, 7, 13, 19, 25, 31, 37, 43, 49, 55, 61, 67, 73, 79, 85, 91, 97, 103, 109, 115, 121, 127, 133, 139, 145, 151, 157, 163, 169, 175, 181, 187, 193, 199, 205, 211, 217, 223, 229, 235, 241, 247, 253, 259, 265, 271, 277, 283, 289, 295, 301, 307, 313, 319, 325, 331, 337, 343, 349, 355, 361, 367, 373, 379, 385, 391, 397, 403, 409, 415], "x": [848, 849, 849, 849, 849, 856, 888, 17, 26, 35, 45, 54, 64, 74, 85, 95, 105, 114, 122, 125, 127, 130, 132, 134, 136, 138, 132, 118, 106, 94, 83, 72, 62, 53, 44, 36, 28, 21, 14, 8, 2, -4, -9, -15, -19, -24, -28, -32, -27, -20, -11, -2, 9, 20, 32, 45, 58, 72, 85, 98, 110, 121, 132, 142, 151, 160, 168, 176, 183, 190, 200, 197, 158, 122, 88]}, {"kick": 2725, "t": [-25, -19, -13, -7, -1, 5, 11, 17, 23, 29, 35, 41, 47, 53, 59, 65, 71, 77, 83, 89, 95, 101, 107, 113, 119, 125, 131, 137, 143, 149, 155, 161, 167, 173, 179, 185, 191, 197, 203, 209, 215, 221, 227, 233, 239, 245, 251, 257, 263, 269, 275, 281, 287, 293, 299, 305, 311, 317, 323, 329, 335, 341, 347, 353, 359, 365, 371, 377, 383, 389, 395, 401, 407, 413, 419], "x": [-740, -753, -766, -779, -790, -832, -877, 13, 18, 24, 31, 36, 40, 40, 40, 40, 40, 40, 40, 39, 39, 39, 43, 50, 57, 63, 68, 74, 79, 84, 88, 95, 95, 67, 41, 17, -6, -28, -48, -67, -85, -102, -118, -134, -148, -161, -174, -186, -197, -207, -217, -226, -235, -243, -251, -259, -265, -272, -278, -242, -202, -164, -129, -96, -65, -35, -7, 19, 43, 67, 88, 109, 128, 146, 164]}, {"kick": 8956, "t": [-28, -22, -16, -10, -4, 2, 8, 14, 20, 26, 32, 38, 44, 50, 56, 62, 68, 74, 80, 86, 92, 98, 104, 110, 116, 122, 128, 134, 140, 146, 152, 158, 164, 170, 176, 182, 188, 194, 200, 206, 212, 218, 224, 230, 236, 242, 248, 254, 260, 266, 272, 278, 284, 290, 296, 302, 308, 314, 320, 326, 332, 338, 344, 350, 356, 362, 368, 374, 380, 386, 392, 398, 404, 410, 416], "x": [-656, -666, -675, -684, -692, -709, -742, -773, -802, -829, -855, -879, -3, -17, -29, -41, -53, -63, -73, -83, -92, -100, -108, -115, -122, -129, -135, -141, -146, -152, -156, -161, -175, -223, -267, -309, -349, -386, -421, -454, -485, -514, -542, -567, -592, -611, -624, -635, -645, -652, -658, -662, -664, -666, -667, -669, -670, -671, -672, -673, -674, -675, -676, -677, -678, -678, -679, -680, -680, -682, -684, -687, -689, -691, -695]}, {"kick": 11025, "t": [-27, -21, -15, -9, -3, 3, 9, 15, 21, 27, 33, 39, 45, 51, 57, 63], "x": [-613, -607, -601, -596, -590, -606, -641, -674, -705, -734, -762, -788, -812, -835, -856, -877]}];
const want = [[1, 7], [11, 17], [38, 44], [63, 69]]; // el cruce debe quedar en este hueco (ticks tras el último toque)
FX.forEach((g, i) => {
  const b = []; g.x.forEach((x) => b.push(x, 0));
  const part = { v: 1, ticks: 9999, kicks: [[0, 0, 0, g.kick, g.kick]], players: [{ nick: 'a', team: 'R' }], goals: [{ ki: 0, s: 0, a: -1, f: 'R', own: false }], shots: [], trk: { gx: [-885, 885], t: g.t.map((t) => t + g.kick), b, p: {} } };
  const ev = detectEvents(part, null).events.find((e) => e.type === 'goal');
  assert(ev, 'gol ' + i); const dt = ev.tick - g.kick;
  assert(ev.crossed, 'gol ' + i + ' debe encontrar el cruce'); assert(dt >= want[i][0] - 0.01 && dt <= want[i][1] + 0.01, 'gol ' + i + ' dt=' + dt + ' fuera de ' + want[i]);
});
console.log('OK cruce de línea con datos reales');

// Autogol (el motor no guarda toque: ki = -1): debe seguir saliendo, con el instante exacto del propio gol.
import { selectClips, optionsFor } from '../src/scouting/hl/select.js';
{
  const part = { v: 1, ticks: 9999, kicks: [[0, 0, 0, 100, 100]], players: [{ nick: 'a', team: 'R' }, { nick: 'b', team: 'B' }], goals: [{ ki: -1, s: 1, a: -1, f: 'R', own: true, gt: 1000, gf: 1200 }], shots: [] };
  const evs = detectEvents(part, null).events.filter((e) => e.type === 'goal');
  assert.strictEqual(evs.length, 1, 'el autogol no puede perderse'); assert.strictEqual(evs[0].f, 1200); assert.strictEqual(evs[0].ms, 20000); assert(evs[0].own);
  // todos los modos incluyen el gol con margen antes y después (no se corta el gol)
  const ev = [{ id: 'g', type: 'goal', f: 1200, ms: 20000, tick: 1000, team: 'R', players: ['b'], who: 'b', own: true, importance: 4, confidence: 1, exact: true, replay: 0, label: 'Autogol', fEnd: 1350 }];
  ['best', 'spike', 'goals', 'full'].forEach((m) => ['short', 'normal', 'long'].forEach((len) => {
    const cl = selectClips(ev, Object.assign(optionsFor(m), { length: len, matchSec: 300, slow: true }), null);
    assert(cl.length === 1, m + '/' + len + ': falta el clip del gol'); assert(cl[0].t0 <= 20000 - 3000 && cl[0].t1 >= 20000 + 1500, m + '/' + len + ' recorta el gol: ' + cl[0].t0 + '-' + cl[0].t1);
  }));
}
console.log('OK autogol y márgenes del gol en todos los modos');
