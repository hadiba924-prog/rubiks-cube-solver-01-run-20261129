// solver.js — orkestrasi: cross -> corner D -> edge tengah -> lapis terakhir.
// Mengembalikan string gerakan (disederhanakan: gabungkan gerakan face sama).
import { applySeq, isSolved, parseCube } from './cube.js';
import { solveCross, crossSolved } from './solver-cross.js';
import { solveCorners, solveSecondLayer, dLayerSolved } from './solver-layers.js';
import { solveLastLayer } from './solver-ll.js';

// Gabungkan gerakan berurutan pada face yang sama (U U -> U2, U U' -> hilang).
export function simplify(seq) {
  const q = { '': 1, '2': 2, "'": 3 };
  const out = []; // [face, quarterTurns]
  for (const m of seq.trim().split(/\s+/).filter(Boolean)) {
    const f = m[0];
    const t = q[m.slice(1)];
    const last = out[out.length - 1];
    if (last && last[0] === f) {
      last[1] = (last[1] + t) % 4;
      if (last[1] === 0) out.pop();
    } else out.push([f, t]);
  }
  return out.map(([f, t]) => f + (t === 1 ? '' : t === 2 ? '2' : "'")).join(' ');
}

export function solve(cubeString) {
  const start = parseCube(cubeString);
  if (isSolved(start)) return '';
  let state = start;
  const parts = [];
  const cross = solveCross(state);
  state = applySeq(state, cross.join(' '));
  parts.push(cross.join(' '));
  if (!crossSolved(state)) throw new Error('cross gagal');
  const corners = solveCorners(state);
  state = corners.state;
  parts.push(corners.moves);
  if (!dLayerSolved(state)) throw new Error('lapis D gagal');
  const second = solveSecondLayer(state);
  state = second.state;
  parts.push(second.moves);
  const ll = solveLastLayer(state);
  state = ll.state;
  parts.push(ll.moves);
  if (!isSolved(state)) throw new Error('lapis terakhir gagal');
  return simplify(parts.join(' '));
}
