// Highlights reales rápidos con un motor simulado (avanza por cuadros) → MP4 válido.
const { chromium } = require('playwright'); const fs = require('fs'); const { execSync } = require('child_process'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext()).newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('http://localhost:8765/fr.html');
  const r = await page.evaluate(async () => {
    const cv = document.getElementById('gc'); const g = cv.getContext('2d');
    const me = { Qb: 1000, pl: 1, Fd: -1 }; let frames = 0;
    const draw = () => { g.fillStyle = '#2d5a3a'; g.fillRect(0, 0, 800, 400); g.fillStyle = '#fff'; g.beginPath(); g.arc(40 + (me.Qb / 20) % 700, 200, 14, 0, 7); g.fill(); g.fillStyle = '#000'; g.font = '30px sans-serif'; g.fillText(String(Math.round(me.Qb)), 20, 40); };
    window.__fenixFrame = (dt) => { me.Qb += dt; frames++; draw(); }; draw();
    window.__fenixRep = { me, get t() { return me.Qb; }, len: 60000, seek(t) { me.Qb = t; me.Fd = -1; } };
    window.__fenixSig = () => (me.Qb >= 6000 && me.Qb < 9000 ? 1 : me.Qb); // pausa simulada de 3 s dentro del clip del gol
    const ac = new AudioContext(); const mkb = (sec, f) => { const b = ac.createBuffer(1, Math.round(48000 * sec), 48000); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / 48000); return b; };
    window.__fenixAudio = { bp: mkb(0.1, (t) => Math.sin(t * 2 * Math.PI * 900) * Math.exp(-t * 40)), Io: mkb(1.5, (t) => Math.sin(t * 2 * Math.PI * 440) * Math.exp(-t * 2)), ho: mkb(3, (t) => (Math.random() - 0.5) * 0.3) };
    window.__fenixCurrentId = 'r1'; window.__installHl();
    window.__fenixHL = { auto: true, done: 0, parts: 1, name: 'test', names: { R: 'Os Fênix', B: 'Rival' }, opts: { fmt: 'h', quality: 'sd', frame: 'mid', container: 'mp4', slow: true, order: 'tv' }, queue: [{ replayId: 'r1', part: 0, base: [0, 0], sounds: { kicks: [5500, 6200, 7000, 8000, 20500, 21500], goals: [7000], shots: [22000] }, goals: [{ ms: 7000, team: 'R' }], clips: [{ id: 'a', t0: 5000, t1: 11000, label: 'Gol', type: 'goal', score: 9, goals: [7000], main: { type: 'goal', clock: '0:05', who: 'Kevin', ms: 7000, tick: 300 } }, { id: 'b', t0: 20000, t1: 24000, label: 'Tapada', type: 'save', score: 5, goals: [], main: { type: 'save', clock: '0:20', who: 'GK', ms: 22000, tick: 1300 } }] }] };
    const t0 = performance.now(); for (let i = 0; i < 900 && window.__fenixHL; i++) await new Promise((r) => setTimeout(r, 200));
    window.__rep = window.__fenixHLReport; const s = (window.__saved || [])[0]; return { frames, ms: Math.round(performance.now() - t0), saved: s ? { name: s.name, mime: s.mime, b64: s.b64 } : null, left: !!window.__fenixHL, pl: me.pl, rep: window.__rep };
  });
  assert.ok(r.saved, 'no se guardó video: ' + JSON.stringify({ ...r, saved: null })); console.log(JSON.stringify(r.rep)); assert.strictEqual(r.rep.length, 2); assert.ok(r.rep.every((x) => x.ok), 'clips completos'); assert.strictEqual(r.pl, 1, 'se restaura la velocidad');
  fs.writeFileSync('/tmp/fr.mp4', Buffer.from(r.saved.b64, 'base64')); console.log('cuadros del motor', r.frames, 'en', r.ms, 'ms →', r.saved.name);
  console.log(execSync('ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration -of default=nw=1 /tmp/fr.mp4').toString());
  execSync('ffmpeg -v error -y -i /tmp/fr.mp4 -f null - 2>&1'); const pr = execSync('ffprobe -v error -show_entries stream=codec_type,codec_name,duration -of csv=p=0 /tmp/fr.mp4').toString(); console.log(pr); assert.ok(/audio/.test(pr), 'el MP4 lleva pista de audio'); execSync('ffmpeg -v error -y -i /tmp/fr.mp4 -vn -af volumedetect -f null - 2> /tmp/vol.txt'); console.log(require('fs').readFileSync('/tmp/vol.txt','utf8').split('\n').filter((l) => /mean_volume|max_volume/.test(l)).join(' | '));
  execSync('ffmpeg -v error -y -ss 1 -i /tmp/fr.mp4 -frames:v 1 /tmp/fr.png');
  console.log('OK real rápido', JSON.stringify(errs)); await b.close();
})();
