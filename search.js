// search.js — pencarian IDA* dua fase Kociemba (ditulis dari nol).
// Fase 1: 18 gerakan -> grup G2 (flip=twist=0, slice solved).
// Fase 2: 10 gerakan G2 -> solved. Heuristik = max tabel pruning (admissible).
// Budget BERBASIS JUMLAH NODE (deterministik); tanpa jam dinding.
// Driver v2: kumpulkan endpoint fase-1 per level, urutkan menurut h2,
// jalankan fase-2 hanya pada endpoint yang menjanjikan, dengan cap node
// per panggilan (endpoint yang fase-2-nya dalam dilewati saja).
'use strict';
import {
  MOVES18, AXIS, ORDER, P2_MOVES, GOAL_SLICE,
  applyCubieSeq, coordsOf, isSolvedCoord,
} from './cubie.js';
import { coordMoveTables, pruningTables } from './tables.js';

export const BUDGET = Symbol('node-budget-habis');
export const CAP = Symbol('cap-node-per-endpoint');
let T = null, P = null;
export function setup() {
  if (!T) { T = coordMoveTables(); P = pruningTables(); }
}

export function h1Of(flip, twist, slice) {
  return Math.max(
    P.twistFlipPrun[twist * 2048 + flip],
    P.twistSlicePrun[twist * 495 + slice],
    P.flipSlicePrun[flip * 495 + slice],
    P.twistPrun[twist],
  );
}
export function h2Of(cp, ep, sp) {
  return Math.max(
    P.cpSlicePrun[cp * 24 + sp],
    P.epSlicePrun[ep * 24 + sp],
    P.epPrun[ep],
  );
}

// --- Fase 1: enumerasi solusi (DFS berbatas, pruning tabel). ---
// onSolution(path) dipanggil tiap solusi; kembalikan true untuk berhenti.
function dfs1(flip, twist, slice, depth, limit, prev, path, ctx, onSolution) {
  if (++ctx.nodes > ctx.budget) throw BUDGET;
  if (flip === 0 && twist === 0 && slice === GOAL_SLICE) {
    if (onSolution(path.slice())) return true;
  }
  if (depth === limit) return false;
  if (depth + h1Of(flip, twist, slice) > limit) return false;
  for (let mi = 0; mi < 18; mi++) {
    if (prev >= 0 && AXIS[mi] === AXIS[prev] && ORDER[mi] <= ORDER[prev]) continue;
    path.push(mi);
    if (dfs1(T.flipMove[flip][mi], T.twistMove[twist][mi], T.sliceMove[slice][mi],
      depth + 1, limit, mi, path, ctx, onSolution)) return true;
    path.pop();
  }
  return false;
}

// --- Fase 2: IDA* dari koordinat fase-2, batas maxLimit, cap node per panggilan ---
function dfs2(cp, ep, sp, depth, limit, prev, path, ctx) {
  if (++ctx.nodes > ctx.budget) throw BUDGET;
  if (++ctx.callNodes > ctx.callCap) throw CAP;
  if (cp === 0 && ep === 0 && sp === 0) return true;
  if (depth === limit) return false;
  if (depth + h2Of(cp, ep, sp) > limit) return false;
  for (let k = 0; k < 10; k++) {
    const mi = P2_MOVES[k];
    if (prev >= 0 && AXIS[mi] === AXIS[prev] && ORDER[mi] <= ORDER[prev]) continue;
    path.push(mi);
    if (dfs2(T.cpMove[cp][k], T.epMove[ep][k], T.spMove[sp][k],
      depth + 1, limit, mi, path, ctx)) return true;
    path.pop();
  }
  return false;
}

export function searchPhase2(k2, maxLimit, ctx, callCap = Infinity) {
  const h2 = h2Of(k2.cp, k2.ep, k2.sp);
  if (maxLimit < h2) return null;
  ctx.callNodes = 0;
  ctx.callCap = callCap;
  for (let limit = h2; limit <= maxLimit; limit++) {
    const path = [];
    if (dfs2(k2.cp, k2.ep, k2.sp, 0, limit, -1, path, ctx)) return path;
  }
  return null;
}

// Enumerasi endpoint fase-1 pada kedalaman <= d1 (maks maxSolutions, unik).
export function phase1Solutions(cubie, d1, maxSolutions, ctx) {
  setup();
  const start = coordsOf(cubie);
  const ends = [];
  const seen = new Set();
  dfs1(start.flip, start.twist, start.slice, 0, d1, -1, [], ctx, (p1) => {
    const k2 = coordsOf(applyCubieSeq(cubie, p1));
    const key = (k2.cp * 40320 + k2.ep) * 24 + k2.sp;
    if (seen.has(key)) return false;
    seen.add(key);
    ends.push({ p1, k2, h2: h2Of(k2.cp, k2.ep, k2.sp) });
    return ends.length >= maxSolutions;
  });
  return ends;
}

// --- Driver: cari total terpendek; kembalikan array indeks gerakan / null ---
// debug (opsional): objek yang diisi .log dan .h1.
// opts tambahan (M3): targetLen — hanya terima solusi yang LEBIH PENDEK dari
//   targetLen (pencarian improvement-only; bestLen awal = targetLen);
//   maxP1At12 — batas endpoint khusus untuk d1=12 (bila tidak diisi, pakai
//   maxP1Solutions); d1Min/d1Max — batasi level d1 yang dijelajahi.
export function twoPhase(cubie, nodeBudget, opts = {}) {
  const {
    maxP1Solutions = 300,
    p2NodeCap = 50000,
    debug = null,
    targetLen = Infinity,
    maxP1At12 = null,
    d1Min = null,
    d1Max = 12,
  } = opts;
  setup();
  const start = coordsOf(cubie);
  if (isSolvedCoord(start)) return [];
  const h1 = h1Of(start.flip, start.twist, start.slice);
  if (debug) { debug.log = []; debug.h1 = h1; }
  let best = null, bestLen = targetLen;
  const seen = new Set();
  const ctx = { nodes: 0, budget: nodeBudget, callNodes: 0, callCap: Infinity };
  try {
    const lo = Math.max(h1, d1Min ?? h1);
    const hi = Math.min(12, d1Max);
    for (let d1 = lo; d1 <= hi && d1 < bestLen; d1++) {
      const n0 = ctx.nodes;
      const ends = [];
      const cap = (d1 === 12 && maxP1At12 != null) ? maxP1At12 : maxP1Solutions;
      dfs1(start.flip, start.twist, start.slice, 0, d1, -1, [], ctx, (p1) => {
        const k2 = coordsOf(applyCubieSeq(cubie, p1));
        const key = (k2.cp * 40320 + k2.ep) * 24 + k2.sp;
        if (seen.has(key)) return false;
        seen.add(key);
        ends.push({ p1, k2, h2: h2Of(k2.cp, k2.ep, k2.sp) });
        return ends.length >= cap;
      });
      ends.sort((a, b) => a.h2 - b.h2);
      let tried = 0, capped = 0;
      for (const e of ends) {
        if (d1 + e.h2 >= bestLen) break; // terurut: sisanya tidak bisa menang
        const l2max = Math.min(18, bestLen - d1 - 1);
        if (l2max < e.h2) continue;
        tried++;
        let p2 = null;
        try {
          p2 = searchPhase2(e.k2, l2max, ctx, p2NodeCap);
        } catch (err) {
          if (err === CAP) { capped++; continue; }
          throw err;
        }
        if (p2) { best = e.p1.concat(p2); bestLen = best.length; }
      }
      if (debug) debug.log.push({ d1, ends: ends.length, enumNodes: ctx.nodes - n0, tried, capped, bestLen: bestLen === Infinity ? null : bestLen, nodes: ctx.nodes });
    }
  } catch (e) {
    if (e !== BUDGET) throw e; // budget habis: kembalikan terbaik sejauh ini (bisa null)
  }
  twoPhase.lastNodes = ctx.nodes;
  return best;
}
export function movesToString(moves) { return moves.map((mi) => MOVES18[mi]).join(' '); }
