// solver-layers.js — lapis 1 (corner D, tool sexy-move per slot) + lapis 2 (edge tengah).
// Semua tool terverifikasi empiris (probe.mjs/probe3.mjs): tool corner menjaga cross
// + corner D lain; algoritma lapis 2 menjaga seluruh lapis D.
import { applySeq, applyMove, toCubie, isSolved } from './cube.js';
import { crossSolved } from './solver-cross.js';

// Tool corner per slot D: menukar corner di atas slot dgn slot itu (cross aman).
const CORNER_TOOL = {
  4: "R U R' U'",   // DFR
  5: "L' U' L U",   // DLF
  6: "L U L' U'",   // DBL
  7: "R' U' R U",   // DRB
};
const ABOVE = { 4: 0, 5: 1, 6: 2, 7: 3 }; // slot D -> slot U di atasnya
const U_ROT = ['', 'U', 'U2', "U'"];

export function dLayerSolved(state) {
  const c = toCubie(state);
  for (let s = 4; s < 8; s++) if (c.cp[s] !== s || c.co[s] !== 0) return false;
  return crossSolved(state);
}

export function solveCorners(state) {
  let st = state;
  const moves = [];
  const apply = (seq) => { st = applySeq(st, seq); moves.push(seq); };
  for (let iter = 0; iter < 100; iter++) {
    const c = toCubie(st);
    const bad = [4, 5, 6, 7].find((s) => c.cp[s] !== s || c.co[s] !== 0);
    if (bad === undefined) return { state: st, moves: moves.join(' ') };
    const where = c.cp.indexOf(bad); // slot tempat corner piece 'bad' berada
    if (where >= 0 && where <= 3) {
      // putar U sampai di atas slotnya, lalu ulang tool sampai solved (maks 6)
      const need = (ABOVE[bad] - where + 4) % 4;
      if (U_ROT[need]) apply(U_ROT[need]);
      let done = false;
      for (let k = 0; k < 6; k++) {
        apply(CORNER_TOOL[bad]);
        const c2 = toCubie(st);
        if (c2.cp[bad] === bad && c2.co[bad] === 0) { done = true; break; }
      }
      if (!done) throw new Error('corner slot ' + bad + ' tidak selesai dgn tool');
    } else {
      // corner ada di lapis D (slot salah / twist): keluarkan dgn tool slot itu
      apply(CORNER_TOOL[where]);
    }
  }
  throw new Error('solveCorners: iterasi habis');
}

// --- lapis 2: edge tengah (slot 8=FR, 9=FL, 10=BL, 11=BR) ---
const RIGHT = "U R U' R' U' F' U F";   // UF -> FR
const LEFT = "U' L' U L U F U' F'";    // UF -> FL
const ROT_Y = [
  { U: 'U', D: 'D', F: 'F', R: 'R', B: 'B', L: 'L' },
  { U: 'U', D: 'D', F: 'L', L: 'B', B: 'R', R: 'F' },
  { U: 'U', D: 'D', F: 'B', B: 'F', R: 'L', L: 'R' },
  { U: 'U', D: 'D', F: 'R', R: 'B', B: 'L', L: 'F' },
];
function relabel(seq, map) {
  return seq.split(' ').map((m) => map[m[0]] + m.slice(1)).join(' ');
}
export const MIDDLE_VARIANTS = [];
for (let k = 0; k < 4; k++) {
  MIDDLE_VARIANTS.push(relabel(RIGHT, ROT_Y[k]));
  MIDDLE_VARIANTS.push(relabel(LEFT, ROT_Y[k]));
}

function middleEdgeCorrect(state, slot) {
  const c = toCubie(state);
  return c.ep[slot] === slot && c.eo[slot] === 0;
}
function placedSlots(state) {
  const c = toCubie(state);
  const out = [];
  for (let s = 8; s < 12; s++) if (c.ep[s] === s && c.eo[s] === 0) out.push(s);
  return out;
}
// Apakah semua slot tengah yang sudah benar di `before` tetap benar di `after`?
function preservesPlaced(before, after, exceptSlot = -1) {
  for (const s of placedSlots(before)) {
    if (s === exceptSlot) continue;
    if (!middleEdgeCorrect(after, s)) return false;
  }
  return true;
}

export function solveSecondLayer(state) {
  let st = state;
  const moves = [];
  for (const slot of [8, 9, 10, 11]) {
    if (middleEdgeCorrect(st, slot)) continue;
    const c = toCubie(st);
    const where = c.ep.indexOf(slot);
    if (where >= 8 && where <= 11) {
      // edge ada di slot tengah lain / slot sendiri tapi flip: keluarkan ke U
      let popped = false;
      for (const v of MIDDLE_VARIANTS) {
        const trial = applySeq(st, v);
        const c2 = toCubie(trial);
        if (c2.ep.indexOf(slot) <= 3 && dLayerSolved(trial) && preservesPlaced(st, trial, where)) {
          st = trial; moves.push(v); popped = true; break;
        }
      }
      if (!popped) throw new Error('gagal mengeluarkan edge slot ' + slot);
    }
    // edge sekarang di lapis U: coba 4 rotasi U x 8 varian, ambil yang menempatkan
    let placed = false;
    outer:
    for (const u of U_ROT) {
      for (const v of MIDDLE_VARIANTS) {
        const seq = (u ? u + ' ' : '') + v;
        const trial = applySeq(st, seq);
        if (middleEdgeCorrect(trial, slot) && dLayerSolved(trial) && preservesPlaced(st, trial, slot)) {
          st = trial; moves.push(seq); placed = true; break outer;
        }
      }
    }
    if (!placed) throw new Error('gagal menempatkan edge slot ' + slot);
  }
  return { state: st, moves: moves.join(' ') };
}
