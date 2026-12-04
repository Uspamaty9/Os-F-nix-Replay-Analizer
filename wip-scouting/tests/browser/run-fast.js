// Video rápido: WebCodecs + MP4 propio; se valida con ffprobe/ffmpeg.
const { chromium } = require('playwright'); const fs = require('fs'); const { execSync } = require('child_process'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext()).newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('http://localhost:8765/fast.html');
  const r = await page.evaluate(async () => {
    const P = [{ nick: 'A1', team: 'R' }, { nick: 'A2', team: 'R' }, { nick: 'B1', team: 'B' }, { nick: 'GKB', team: 'B' }];
    const K = [[0, 100, 0, 600], [1, 160, 10, 660], [0, 220, 0, 720], [3, 330, 0, 780]];
    const t = []; for (let i = 0; i < 400; i++) t.push(i * 6);
    const hl = { gx: [-370, 370], t, b: t.flatMap((x) => [x / 10 - 100, 0]), p: { 0: t.flatMap((x) => [x / 8 - 200, 20]), 1: t.flatMap((x) => [x / 9 - 150, -30]), 2: t.flatMap(() => [200, 10]), 3: t.flatMap(() => [340, 0]) } };
    const part = { players: P, kicks: K, shots: [[0, 2]], goals: [], breaks: [], hl };
    const clips = window.__fast.pickClips(part, { players: [] }, { both: true, mode: 'all' });
    const t0 = performance.now(); const out = await window.__fast.exportFast(clips, { part, geo: null, names: { R: 'Os Fênix', B: 'Rival' } }, null, null);
    if (!out) return { none: true, codec: await window.__fast.pickCodec() };
    let s = ''; for (let i = 0; i < out.bytes.length; i += 32768) s += String.fromCharCode.apply(null, out.bytes.subarray(i, i + 32768));
    return { b64: btoa(s), ms: Math.round(performance.now() - t0), seconds: out.seconds, clips: clips.length };
  });
  assert.ok(!r.none, 'sin codificador: ' + JSON.stringify(r)); fs.writeFileSync('/tmp/fast.mp4', Buffer.from(r.b64, 'base64'));
  console.log('codificado en', r.ms, 'ms; video de', r.seconds.toFixed(1), 's; bytes', fs.statSync('/tmp/fast.mp4').size);
  console.log(execSync('ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration -of default=nw=1 /tmp/fast.mp4').toString());
  execSync('ffmpeg -v error -y -i /tmp/fast.mp4 -f null - 2>&1'); execSync('ffmpeg -v error -y -ss 2 -i /tmp/fast.mp4 -frames:v 1 /tmp/fast.png');
  console.log('OK video rápido', JSON.stringify(errs)); await b.close();
})();
