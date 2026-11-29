// solver-cross.js — cross D (4 edge D) via BFS atas state cross-edge.
// Tabel transisi edge dihitung dari model (cube.js): untuk tiap gerakan,
// perm[a] = slot tujuan edge di slot a, flip[a] = perubahan orientasi (0/1).
import { MOVE_NAMES, applyMove, SOLVED, toCubie, EDGE_FACELETS } from './cube.js';

// Hitung tabel transisi dari permutasi facelet tiap gerakan.
function buildEdgeTables() {
  // Butuh permutasi facelet 'to' tiap gerakan: turunkan dari applyMove pada
  // state berlabel (tiap facelet berisi huruf uniknya sendiri).
  const labeled = Array.from({ length: 54 }, (_, i) => String.fromCharCode(33 + i)).join('');
  const tables = {};
  for (const m of MOVE_NAMES) {
    const after = applyMove(labeled, m);
    // to[i] = posisi tujuan stiker di i  <=>  after[to[i]] = labeled[i]
    const to = new Array(54);
    for (let i = 0; i < 54; i++) to[i] = after.indexOf(labeled[i]);
    const perm = new Array(12);
    const flip = new Array(12);
    for (let a = 0; a < 12; a++) {
      const f0 = EDGE_FACELETS[a][0];
      const f1 = EDGE_FACELETS[a][1];
      const g0 = to[f0];
      const g1 = to[f1];
      let b = -1;
      for (let s = 0; s < 12; s++) {
        const [x, y] = EDGE_FACELETS[s];
        if ((x === g0 && y === g1) || (x === g1 && y === g0)) { b = s; break; }
      }
      perm[a] = b;
      flip[a] = g0 === EDGE_FACELETS[b][0] ? 0 : 1;
    }
    tables[m] = { perm, flip };
  }
  return tables;
}
export const EDGE_TABLES = buildEdgeTables();

// State cross: posisi + orientasi 4 edge D (piece 4=DR, 5=DF, 6=DL, 7=DB).
export function crossState(state) {
  const c = toCubie(state);
  const pos = new Array(4);
  const ori = new Array(4);
  for (let p = 0; p < 4; p++) {
    const piece = 4 + p;
    const slot = c.ep.indexOf(piece);
    pos[p] = slot;
    ori[p] = c.eo[slot];
  }
  return { pos, ori };
}
const keyOf = (pos, ori) => pos.join(',') + '|' + ori.join(',');
export function crossSolved(state) {
  const { pos, ori } = crossState(state);
  for (let p = 0; p < 4; p++) if (pos[p] !== 4 + p || ori[p] !== 0) return false;
  return true;
}

// BFS dari state cross sekarang ke cross solved; maks depth 9.
export function solveCross(state, maxDepth = 9) {
  const start = crossState(state);
  const startKey = keyOf(start.pos, start.ori);
  const goalKey = keyOf([4, 5, 6, 7], [0, 0, 0, 0]);
  if (startKey === goalKey) return [];
  const prev = new Map(); // key -> { key, move }
  prev.set(startKey, null);
  let frontier = [{ pos: start.pos, ori: start.ori, key: startKey, lastFace: '' }];
  for (let depth = 1; depth <= maxDepth; depth++) {
    const next = [];
    for (const node of frontier) {
      for (const m of MOVE_NAMES) {
        if (m[0] === node.lastFace) continue; // tanpa gerakan face sama berurutan
        const t = EDGE_TABLES[m];
        const pos2 = node.pos.map((s) => t.perm[s]);
        const ori2 = node.ori.map((o, p) => o ^ t.flip[node.pos[p]]);
        const k2 = keyOf(pos2, ori2);
        if (prev.has(k2)) continue;
        prev.set(k2, { key: node.key, move: m });
        if (k2 === goalKey) {
          const moves = [m];
          let k = node.key;
          while (prev.get(k)) { moves.push(prev.get(k).move); k = prev.get(k).key; }
          return moves.reverse();
        }
        next.push({ pos: pos2, ori: ori2, key: k2, lastFace: m[0] });
      }
    }
    frontier = next;
    if (frontier.length === 0) break;
  }
  throw new Error('cross tidak ketemu dalam depth ' + maxDepth);
}
