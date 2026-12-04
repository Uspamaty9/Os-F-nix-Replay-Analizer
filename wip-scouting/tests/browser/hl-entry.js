import React from 'react'; import { createRoot } from 'react-dom/client';
import HighlightsCard from '../../src/scouting/HighlightsCard';
const P = [{ nick: 'A1', team: 'R' }, { nick: 'A2', team: 'R' }, { nick: 'B1', team: 'B' }, { nick: 'GKB', team: 'B' }, { nick: 'GKA', team: 'R' }];
const K = [[0, 100, 0, 600], [1, 160, 10, 660], [0, 220, 0, 720], [3, 330, 0, 780], [2, -100, 0, 2000], [3, -200, 0, 2050], [2, -300, 0, 2100], [4, -330, 0, 2150], [0, 100, 0, 4000], [1, 130, 0, 4040], [0, 160, 0, 4080], [1, 200, 0, 4120]];
const t = []; for (let i = 0; i < 800; i++) t.push(i * 6);
const hl = { gx: [-370, 370], t, b: t.flatMap((x) => [x / 10 - 100, 0]), p: { 0: t.flatMap((x) => [x / 8 - 200, 20]), 1: t.flatMap(() => [-50, -30]), 2: t.flatMap(() => [200, 10]), 3: t.flatMap(() => [340, 0]), 4: t.flatMap(() => [-340, 0]) } };
const part = { players: P, kicks: K, shots: [[0, 2], [2, 6], [0, 11]], goals: [], breaks: [], hl };
const m = { rec: { parts: [part], partIdx: 0, replayId: 'x' }, an: { stadium: 'Big', players: P.map((p) => ({ nick: p.nick, team: p.team })) } };
createRoot(document.getElementById('r')).render(<div className="sc-root" style={{ width: 390 }}><HighlightsCard model={{}} m={m} rn="Os Fênix" bn="Rival" openReplay={() => {}} /></div>);
