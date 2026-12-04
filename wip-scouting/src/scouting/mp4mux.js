// Empaquetador MP4 mínimo (un solo flujo de video H.264) para los fragmentos que entrega VideoEncoder (formato avc).
// samples: [{ data: Uint8Array, key: bool }] a velocidad constante; avcC: descripción del códec (decoderConfig.description).
const enc = new TextEncoder();
const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const u16 = (n) => [(n >>> 8) & 255, n & 255];
const cat = (...a) => { let n = 0; a.forEach((x) => { n += x.length; }); const o = new Uint8Array(n); let p = 0; a.forEach((x) => { o.set(x, p); p += x.length; }); return o; };
const box = (type, ...payload) => { const body = cat(...payload.map((x) => (x instanceof Uint8Array ? x : Uint8Array.from(x)))); return cat(Uint8Array.from(u32(8 + body.length)), enc.encode(type), body); };
const fullbox = (type, ver, flags, ...payload) => box(type, [ver, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255], ...payload);

export function muxMp4({ width, height, fps, samples, avcC }) {
  const TS = fps * 1000, DUR = 1000, N = samples.length, dur = N * DUR;
  const mat = [...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x40000000)];
  const ftyp = box('ftyp', enc.encode('isom'), u32(512), enc.encode('isomiso2avc1mp41'));
  const mvhd = fullbox('mvhd', 0, 0, u32(0), u32(0), u32(TS), u32(dur), u32(0x10000), u16(0x100), [0, 0], u32(0), u32(0), mat, new Uint8Array(24), u32(2));
  const tkhd = fullbox('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(dur), u32(0), u32(0), u16(0), u16(0), u16(0), u16(0), mat, u32(width << 16), u32(height << 16));
  const mdhd = fullbox('mdhd', 0, 0, u32(0), u32(0), u32(TS), u32(dur), u16(0x55c4), u16(0));
  const hdlr = fullbox('hdlr', 0, 0, u32(0), enc.encode('vide'), u32(0), u32(0), u32(0), enc.encode('Video\0'));
  const vmhd = fullbox('vmhd', 0, 1, u16(0), u16(0), u16(0), u16(0));
  const dinf = box('dinf', fullbox('dref', 0, 0, u32(1), fullbox('url ', 0, 1)));
  const avc1 = box('avc1', new Uint8Array(6), u16(1), new Uint8Array(16), u16(width), u16(height), u32(0x480000), u32(0x480000), u32(0), u16(1), new Uint8Array(32), u16(0x18), u16(0xffff), box('avcC', avcC));
  const stsd = fullbox('stsd', 0, 0, u32(1), avc1);
  const stts = fullbox('stts', 0, 0, u32(1), u32(N), u32(DUR));
  const keys = []; samples.forEach((s, i) => { if (s.key) keys.push(i + 1); });
  const stss = fullbox('stss', 0, 0, u32(keys.length), ...keys.map((k) => u32(k)));
  const stsc = fullbox('stsc', 0, 0, u32(1), u32(1), u32(N), u32(1));
  const stsz = fullbox('stsz', 0, 0, u32(0), u32(N), ...samples.map((s) => u32(s.data.length)));
  const mk = (off) => box('moov', mvhd, box('trak', tkhd, box('mdia', mdhd, hdlr, box('minf', vmhd, dinf, box('stbl', stsd, stts, stss, stsc, stsz, fullbox('stco', 0, 0, u32(1), u32(off)))))));
  const moovLen = mk(0).length; const off = ftyp.length + moovLen + 8;
  let total = 0; samples.forEach((s) => { total += s.data.length; });
  const hdr = cat(Uint8Array.from(u32(8 + total)), enc.encode('mdat'));
  return cat(ftyp, mk(off), hdr, ...samples.map((s) => s.data));
}
