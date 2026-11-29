// twophase.js — entry solver M2: two-phase dulu, fallback solver M1 bila kehabisan
// budget node pada satu kubus (supaya kubus tetap terjawab dengan solusi valid).
// Trik invers: cari juga dari kubus invers (dekomposisi fase-1/2 berbeda),
// lalu balik urutannya; ambil yang terpendek dari keduanya.
'use strict';
import { parseCube, toCubie, isSolved } from './cube.js';
import { inverseCubie, invertMoveIndices } from './cubie.js';
import { twoPhase, movesToString } from './search.js';
import { solve as solveM1, simplify } from './solver.js';

export const NODE_BUDGET = 6000000; // node per kubus per arah (deterministik)
export const MAX_P1_SOLUTIONS = 5000; // endpoint fase-1 per kedalaman d1
export const P2_NODE_CAP = 100000; // node maks fase-2 per endpoint

export function solve(cubeString) {
  const start = parseCube(cubeString);
  if (isSolved(start)) return '';
  const cubie = toCubie(start);
  const opts = { maxP1Solutions: MAX_P1_SOLUTIONS, p2NodeCap: P2_NODE_CAP };
  let best = null;
  try {
    best = twoPhase(cubie, NODE_BUDGET, opts);
  } catch {
    best = null;
  }
  try {
    const inv = twoPhase(inverseCubie(cubie), NODE_BUDGET, opts);
    if (inv && (!best || inv.length < best.length)) best = invertMoveIndices(inv);
  } catch {
    // abaikan: pakai hasil arah maju bila ada
  }
  if (best) return simplify(movesToString(best));
  return solveM1(cubeString); // fallback M1 (valid, ~140 langkah)
}
