// Empaquetador MP4 mínimo (un solo flujo de video H.264) para los fragmentos que entrega VideoEncoder (formato avc).
// samples: [{ data: Uint8Array, key: bool }] a velocidad constante; avcC: descripción del códec (decoderConfig.description).
const enc = new TextEncoder();
const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const u16 = (n) => [(n >>> 8) & 255, n & 255];
const cat = (...a) => { let n = 0; a.forEach((x) => { n += x.length; }); const o = new Uint8Array(n); let p = 0; a.forEach((x) => { o.set(x, p); p += x.length; }); return o; };
const box = (type, ...payload) => { const body = cat(...payload.map((x) => (x instanceof Uint8Array ? x : Uint8Array.from(x)))); return cat(Uint8Array.from(u32(8 + body.length)), enc.encode(type), body); };
const fullbox = (type, ver, flags, ...payload) => box(type, [ver, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255], ...payload);

// audio (opcional): { codec: 'aac' | 'opus', sampleRate, channels, asc (AudioSpecificConfig del AAC), samples: [{ data, dur }] (dur en muestras de audio) }
export function muxMp4({ width, height, fps, samples, avcC, audio }) {
  const TS = fps * 1000, DUR = 1000, N = samples.length, dur = N * DUR;
  const mat = [...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x40000000)];
  const ftyp = box('ftyp', enc.encode('isom'), u32(512), enc.encode('isomiso2avc1mp41'));
  const mvhd = fullbox('mvhd', 0, 0, u32(0), u32(0), u32(TS), u32(dur), u32(0x10000), u16(0x100), [0, 0], u32(0), u32(0), mat, new Uint8Array(24), u32(audio ? 3 : 2));
  const tkhd = (id, d, vol, w, h) => fullbox('tkhd', 0, 3, u32(0), u32(0), u32(id), u32(0), u32(d), u32(0), u32(0), u16(0), u16(0), u16(vol), u16(0), mat, u32(w << 16), u32(h << 16));
  const mdhd = (ts, d) => fullbox('mdhd', 0, 0, u32(0), u32(0), u32(ts), u32(d), u16(0x55c4), u16(0));
  const hdlr = (t, n) => fullbox('hdlr', 0, 0, u32(0), enc.encode(t), u32(0), u32(0), u32(0), enc.encode(n + '\0'));
  const dinf = box('dinf', fullbox('dref', 0, 0, u32(1), fullbox('url ', 0, 1)));
  const vmhd = fullbox('vmhd', 0, 1, u16(0), u16(0), u16(0), u16(0));
  const avc1 = box('avc1', new Uint8Array(6), u16(1), new Uint8Array(16), u16(width), u16(height), u32(0x480000), u32(0x480000), u32(0), u16(1), new Uint8Array(32), u16(0x18), u16(0xffff), box('avcC', avcC));
  const keys = []; samples.forEach((s2, i) => { if (s2.key) keys.push(i + 1); });
  const vstbl = (off) => box('stbl', fullbox('stsd', 0, 0, u32(1), avc1), fullbox('stts', 0, 0, u32(1), u32(N), u32(DUR)), fullbox('stss', 0, 0, u32(keys.length), ...keys.map((k) => u32(k))), fullbox('stsc', 0, 0, u32(1), u32(1), u32(N), u32(1)), fullbox('stsz', 0, 0, u32(0), u32(N), ...samples.map((s2) => u32(s2.data.length))), fullbox('stco', 0, 0, u32(1), u32(off)));
  const vtrak = (off) => box('trak', tkhd(1, dur, 0, width, height), box('mdia', mdhd(TS, dur), hdlr('vide', 'Video'), box('minf', vmhd, dinf, vstbl(off))));
  let atrak = () => new Uint8Array(0), aBytes = 0;
  if (audio && audio.samples.length) {
    const A = audio.samples, AN = A.length; let adur = 0; A.forEach((x) => { adur += x.dur; }); aBytes = A.reduce((n, x) => n + x.data.length, 0);
    const sr = audio.sampleRate, ch = audio.channels;
    const des = (tag, body) => cat([tag, body.length], body);
    const esds = fullbox('esds', 0, 0, des(3, cat(u16(2), [0], des(4, cat([0x40, 0x15], [0, 0, 0], u32(0), u32(0), des(5, audio.asc || new Uint8Array(0)))), des(6, Uint8Array.from([2])))));
    const dOps = box('dOps', [0], [ch], u16(312), u32(sr), u16(0), [0]);
    const ent = audio.codec === 'opus' ? box('Opus', new Uint8Array(6), u16(1), new Uint8Array(8), u16(ch), u16(16), u16(0), u16(0), u32(sr << 16), dOps) : box('mp4a', new Uint8Array(6), u16(1), new Uint8Array(8), u16(ch), u16(16), u16(0), u16(0), u32(sr << 16), esds);
    const runs = []; A.forEach((x) => { const l = runs[runs.length - 1]; if (l && l[1] === x.dur) l[0]++; else runs.push([1, x.dur]); });
    const adurMovie = Math.round((adur / sr) * TS);
    atrak = (off) => box('trak', tkhd(2, adurMovie, 0x100, 0, 0), box('mdia', mdhd(sr, adur), hdlr('soun', 'Sound'), box('minf', fullbox('smhd', 0, 0, u16(0), u16(0)), dinf, box('stbl', fullbox('stsd', 0, 0, u32(1), ent), fullbox('stts', 0, 0, u32(runs.length), ...runs.map((r) => cat(u32(r[0]), u32(r[1])))), fullbox('stsc', 0, 0, u32(1), u32(1), u32(AN), u32(1)), fullbox('stsz', 0, 0, u32(0), u32(AN), ...A.map((x) => u32(x.data.length))), fullbox('stco', 0, 0, u32(1), u32(off))))));
  }
  const mk = (off, offA) => box('moov', mvhd, vtrak(off), atrak(offA));
  const moovLen = mk(0, 0).length; const off = ftyp.length + moovLen + 8;
  let total = 0; samples.forEach((s2) => { total += s2.data.length; });
  const hdr = cat(Uint8Array.from(u32(8 + total + aBytes)), enc.encode('mdat'));
  return cat(ftyp, mk(off, off + total), hdr, ...samples.map((s2) => s2.data), ...(audio ? audio.samples.map((x) => x.data) : []));
}
