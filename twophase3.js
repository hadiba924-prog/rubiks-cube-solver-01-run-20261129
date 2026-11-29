// twophase3.js — solver M3: two-phase multi-sumbu (3 sumbu G2 × maju/invers).
// Tiap sumbu: konjugat kubus (rotate + recolor, lihat orient.js) lalu cari
// dengan twoPhase; solusi diterjemahkan kembali lewat invFaceMap. Sumbu UD
// adalah perilaku M2; sumbu RL/FB adalah pencarian improvement-only dengan
// targetLen = incumbent (hanya solusi yang lebih pendek yang diterima).
// Bila semua arah gagal, fallback solver M1 (supaya kubus tetap terjawab).
'use strict';
import { parseCube, toCubie, isSolved } from './cube.js';
import { inverseCubie, invertMoveIndices } from './cubie.js';
import { twoPhase, movesToString } from './search.js';
import { AXES, AXIS_ROTATIONS, conjugateFacelet, translateMoves } from './orient.js';
import { solve as solveM1, simplify } from './solver.js';

export const BASE = { budget: 9000000, maxP1: 5000, maxP1At12: 20000, p2cap: 100000 };
export const EXTRA = { budget: 2000000, maxP1: 2500, maxP1At12: null, p2cap: 100000 };

export function solve3(cubeString, cfg = {}) {
  const base = { ...BASE, ...(cfg.base ?? {}) };
  const extra = { ...EXTRA, ...(cfg.extra ?? {}) };
  const axes = cfg.axes ?? AXES;
  const start = parseCube(cubeString);
  if (isSolved(start)) return '';
  const cubie = toCubie(start);
  let best = null; // array indeks gerakan (frame asal), terpendek sejauh ini
  let bestLen = Infinity;

  // Satu arah pencarian (sumbu + maju/invers). targetLen = bestLen saat ini
  // (Infinity bila belum ada incumbent): hanya solusi lebih pendek diterima.
  const tryDirection = (d, budget, maxP1, maxP1At12, p2cap, translate, invert) => {
    let res = null;
    try {
      res = twoPhase(d, budget, {
        maxP1Solutions: maxP1, maxP1At12, p2NodeCap: p2cap,
        targetLen: bestLen,
      });
    } catch {
      res = null;
    }
    if (!res) return;
    if (invert) res = invertMoveIndices(res);
    const moves = translate ? translateMoves(res, translate) : res;
    if (moves.length < bestLen) { best = moves; bestLen = moves.length; }
  };

  for (const axis of axes) {
    const rot = AXIS_ROTATIONS[axis];
    const isBase = axis === 'UD';
    const { budget, maxP1, maxP1At12, p2cap } = isBase ? base : extra;
    // Konjugat: X = recolor(rotate(S)) -> d = toCubie(X). Untuk UD, X = S.
    const d = toCubie(conjugateFacelet(start, rot));
    const tr = rot.invFaceMap;
    tryDirection(d, budget, maxP1, maxP1At12, p2cap, tr, false);
    tryDirection(inverseCubie(d), budget, maxP1, maxP1At12, p2cap, tr, true);
  }
  if (best) return simplify(movesToString(best));
  return solveM1(cubeString); // fallback M1 (valid, ~140 langkah)
}

// solve() default = solve3 dengan konfigurasi standar (dipakai main.ts M3).
export function solve(cubeString, cfg) {
  return solve3(cubeString, cfg);
}
