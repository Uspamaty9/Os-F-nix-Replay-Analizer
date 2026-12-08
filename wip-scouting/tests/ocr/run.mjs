import fs from 'fs'; import { parseSymbols, guessLayout, buildTable } from './ocrlib.mjs';
const [,, img, box, H] = process.argv;
const chars = fs.readFileSync(box,'utf8').split('\n').filter(Boolean).map((l)=>{const p=l.split(' ');const t=p[0];return {t,x0:+p[1],y0:+H-(+p[4]),x1:+p[3],y1:+H-(+p[2])};});
const r = parseSymbols(chars); console.log(img, 'keys', r.keys);
const L = guessLayout(r.rows, r.keys); console.log(L.label);
buildTable(r.rows, L).forEach((x)=>console.log(x.name.padEnd(18), JSON.stringify(x.v), x.ok?'':'!'));
