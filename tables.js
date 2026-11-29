// tables.js — tabel transisi koordinat + tabel pruning (BFS dari solved).
// Semua dihitung saat runtime dari tabel gerakan cubie.js; tidak ada file besar.
'use strict';
import {
  CP, CO, EP, EO, P2_MOVES, GOAL_SLICE, binom,
  decodeFlip, decodeTwist, decodeSlice, permFromIndex, permIndex, cpIndex,
  flipOf, twistOf,
} from './cubie.js';

// Terapkan gerakan mi ke array orientasi/posisi (helper bangun tabel).
function moveOrient(arr, perm, delta, mod) {
  const out = new Array(arr.length);
  for (let i = 0; i < arr.length; i++) out[perm[i]] = (arr[i] + delta[i]) % mod;
  return out;
}
function movePerm(arr, perm) {
  const out = new Array(arr.length);
  for (let i = 0; i < arr.length; i++) out[perm[i]] = arr[i];
  return out;
}

// Tabel transisi koordinat: T[coord][mi] = coord baru. Dibangun sekali.
let T = null;
export function coordMoveTables() {
  if (T) return T;
  const flipMove = [], twistMove = [], sliceMove = [];
  for (let f = 0; f < 2048; f++) {
    const eo = decodeFlip(f);
    const row = new Int32Array(18);
    for (let mi = 0; mi < 18; mi++) row[mi] = flipOf(moveOrient(eo, EP[mi], EO[mi], 2));
    flipMove.push(row);
  }
  for (let t = 0; t < 2187; t++) {
    const co = decodeTwist(t);
    const row = new Int32Array(18);
    for (let mi = 0; mi < 18; mi++) row[mi] = twistOf(moveOrient(co, CP[mi], CO[mi], 3));
    twistMove.push(row);
  }
  for (let s = 0; s < 495; s++) {
    const is = decodeSlice(s);
    const row = new Int32Array(18);
    for (let mi = 0; mi < 18; mi++) {
      const pos = [];
      for (let i = 0; i < 12; i++) if (is[i]) pos.push(EP[mi][i]);
      pos.sort((a, b) => a - b);
      row[mi] = binom(pos[0], 1) + binom(pos[1], 2) + binom(pos[2], 3) + binom(pos[3], 4);
    }
    sliceMove.push(row);
  }
  // Fase 2: hanya 10 gerakan P2_MOVES; tabel diindeks [coord][k], k=0..9.
  const cpMove = [], epMove = [], spMove = [];
  for (let c = 0; c < 40320; c++) {
    const cp = permFromIndex(c, 8);
    const row = new Int32Array(10);
    for (let k = 0; k < 10; k++) row[k] = cpIndex(movePerm(cp, CP[P2_MOVES[k]]));
    cpMove.push(row);
  }
  for (let e = 0; e < 40320; e++) {
    const ep = permFromIndex(e, 8);
    const row = new Int32Array(10);
    for (let k = 0; k < 10; k++) {
      const p = EP[P2_MOVES[k]];
      const out = new Array(8);
      for (let i = 0; i < 8; i++) out[p[i]] = ep[i];
      row[k] = permIndex(out);
    }
    epMove.push(row);
  }
  for (let s = 0; s < 24; s++) {
    const sp = permFromIndex(s, 4).map((x) => x + 8);
    const row = new Int32Array(10);
    for (let k = 0; k < 10; k++) {
      const p = EP[P2_MOVES[k]];
      const out = new Array(4);
      for (let i = 0; i < 4; i++) out[p[8 + i] - 8] = sp[i];
      row[k] = permIndex(out);
    }
    spMove.push(row);
  }
  T = { flipMove, twistMove, sliceMove, cpMove, epMove, spMove };
  return T;
}

// --- Tabel pruning (BFS dari solved; 255 = belum tercapai, tidak terjadi) ---
// flipSlice: (flip, slice) -> jarak fase-1 minimal, 2048*495 entri.
// twist: twist -> jarak, 2187 entri.
// cpSlice: (cp, slicePerm) fase 2 -> jarak, 40320*24 entri.
// ep: permutasi 8 edge U/D fase 2 -> jarak, 40320 entri.
let P = null;
export function pruningTables() {
  if (P) return P;
  const t = coordMoveTables();
  const twistPrun = new Uint8Array(2187).fill(255);
  {
    const q = [0];
    twistPrun[0] = 0;
    for (let h = 0; h < q.length; h++) {
      const s = q[h], d = twistPrun[s];
      for (let mi = 0; mi < 18; mi++) {
        const s2 = t.twistMove[s][mi];
        if (twistPrun[s2] === 255) { twistPrun[s2] = d + 1; q.push(s2); }
      }
    }
  }
  const flipSlicePrun = new Uint8Array(2048 * 495).fill(255);
  {
    // antrean terpacking: (flip<<9)|slice (slice<512).
    const q = new Int32Array(2048 * 495);
    let head = 0, tail = 0;
    const start = 0 * 495 + GOAL_SLICE;
    flipSlicePrun[start] = 0;
    q[tail++] = (0 << 9) | GOAL_SLICE;
    while (head < tail) {
      const packed = q[head++];
      const f = packed >> 9, s = packed & 511;
      const d = flipSlicePrun[f * 495 + s];
      for (let mi = 0; mi < 18; mi++) {
        const f2 = t.flipMove[f][mi], s2 = t.sliceMove[s][mi];
        const idx = f2 * 495 + s2;
        if (flipSlicePrun[idx] === 255) { flipSlicePrun[idx] = d + 1; q[tail++] = (f2 << 9) | s2; }
      }
    }
  }
  const epPrun = new Uint8Array(40320).fill(255);
  {
    const q = [0];
    epPrun[0] = 0;
    for (let h = 0; h < q.length; h++) {
      const s = q[h], d = epPrun[s];
      for (let k = 0; k < 10; k++) {
        const s2 = t.epMove[s][k];
        if (epPrun[s2] === 255) { epPrun[s2] = d + 1; q.push(s2); }
      }
    }
  }
  const cpSlicePrun = new Uint8Array(40320 * 24).fill(255);
  {
    // antrean terpacking: (cp<<5)|sp (sp<32).
    const q = new Int32Array(40320 * 24);
    let head = 0, tail = 0;
    cpSlicePrun[0] = 0;
    q[tail++] = 0;
    while (head < tail) {
      const packed = q[head++];
      const c = packed >> 5, s = packed & 31;
      const d = cpSlicePrun[c * 24 + s];
      for (let k = 0; k < 10; k++) {
        const c2 = t.cpMove[c][k], s2 = t.spMove[s][k];
        const idx = c2 * 24 + s2;
        if (cpSlicePrun[idx] === 255) { cpSlicePrun[idx] = d + 1; q[tail++] = (c2 << 5) | s2; }
      }
    }
  }
  // Tabel gabungan fase-1 yang lebih kuat (diameter lebih besar -> heuristik
  // lebih ketat): (twist, flip) 2187*2048 dan (twist, slice) 2187*495.
  const twistFlipPrun = new Uint8Array(2187 * 2048).fill(255);
  {
    const q = new Int32Array(2187 * 2048);
    let head = 0, tail = 0;
    twistFlipPrun[0] = 0;
    q[tail++] = 0;
    while (head < tail) {
      const packed = q[head++];
      const tw = packed >> 11, fl = packed & 2047;
      const d = twistFlipPrun[tw * 2048 + fl];
      for (let mi = 0; mi < 18; mi++) {
        const tw2 = t.twistMove[tw][mi], fl2 = t.flipMove[fl][mi];
        const idx = tw2 * 2048 + fl2;
        if (twistFlipPrun[idx] === 255) { twistFlipPrun[idx] = d + 1; q[tail++] = (tw2 << 11) | fl2; }
      }
    }
  }
  const twistSlicePrun = new Uint8Array(2187 * 495).fill(255);
  {
    const q = new Int32Array(2187 * 495);
    let head = 0, tail = 0;
    const start = 0 * 495 + GOAL_SLICE;
    twistSlicePrun[start] = 0;
    q[tail++] = (0 << 9) | GOAL_SLICE;
    while (head < tail) {
      const packed = q[head++];
      const tw = packed >> 9, s = packed & 511;
      const d = twistSlicePrun[tw * 495 + s];
      for (let mi = 0; mi < 18; mi++) {
        const tw2 = t.twistMove[tw][mi], s2 = t.sliceMove[s][mi];
        const idx = tw2 * 495 + s2;
        if (twistSlicePrun[idx] === 255) { twistSlicePrun[idx] = d + 1; q[tail++] = (tw2 << 9) | s2; }
      }
    }
  }
  // Tabel gabungan fase-2 ketiga: (ep, slicePerm) 40320*24 — mempertajam h2.
  const epSlicePrun = new Uint8Array(40320 * 24).fill(255);
  {
    const q = new Int32Array(40320 * 24);
    let head = 0, tail = 0;
    epSlicePrun[0] = 0;
    q[tail++] = 0;
    while (head < tail) {
      const packed = q[head++];
      const e = packed >> 5, s = packed & 31;
      const d = epSlicePrun[e * 24 + s];
      for (let k = 0; k < 10; k++) {
        const e2 = t.epMove[e][k], s2 = t.spMove[s][k];
        const idx = e2 * 24 + s2;
        if (epSlicePrun[idx] === 255) { epSlicePrun[idx] = d + 1; q[tail++] = (e2 << 5) | s2; }
      }
    }
  }
  P = { flipSlicePrun, twistPrun, cpSlicePrun, epPrun, twistFlipPrun, twistSlicePrun, epSlicePrun };
  return P;
}
