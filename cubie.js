// cubie.js — representasi cubie (Kociemba) + koordinat, ditulis dari nol.
// Tabel gerakan diturunkan dari model facelet cube.js (rotasi 3D M1):
// tiap gerakan facelet diterapkan ke kubus solved lalu dibaca via toCubie.
// Tidak ada kode kit yang dibaca/disalin.
'use strict';
import { MOVE_NAMES, SOLVED, applyMove, toCubie } from './cube.js';

export const MOVES18 = MOVE_NAMES.slice(); // U U' U2 R R' R2 F F' F2 D D' D2 L L' L2 B B' B2
const FACE_OF = MOVES18.map((m) => m[0]);
// Sumbu: U/D=0, R/L=1, F/B=2. Urutan dalam pasangan lawan (untuk dedup
// gerakan komutatif: hanya U->D, R->L, F->B yang diizinkan, bukan sebaliknya).
export const AXIS = FACE_OF.map((f) => ({ U: 0, D: 0, R: 1, L: 1, F: 2, B: 2 })[f]);
export const ORDER = FACE_OF.map((f) => ({ U: 0, R: 0, F: 0, D: 1, L: 1, B: 1 })[f]);
// 10 gerakan fase 2 (indeks ke MOVES18): U U' U2 D D' D2 R2 L2 F2 B2.
export const P2_MOVES = [0, 1, 2, 9, 10, 11, 5, 14, 8, 17];

// Turunkan tabel gerakan cubie dari model facelet.
// CP[m][i] = slot tujuan corner di slot i; CO[m][i] = delta orientasi (mod 3).
// EP/EO analog untuk edge (mod 2).
export const CP = [], CO = [], EP = [], EO = [];
for (const name of MOVES18) {
  const after = toCubie(applyMove(SOLVED, name));
  const cp = new Array(8), co = new Array(8);
  const ep = new Array(12), eo = new Array(12);
  for (let j = 0; j < 8; j++) { cp[after.cp[j]] = j; co[after.cp[j]] = after.co[j]; }
  for (let j = 0; j < 12; j++) { ep[after.ep[j]] = j; eo[after.ep[j]] = after.eo[j]; }
  CP.push(cp); CO.push(co); EP.push(ep); EO.push(eo);
}

// Terapkan satu gerakan (indeks) ke cubie {cp,co,ep,eo}; kembalikan cubie baru.
export function applyCubie(c, mi) {
  const cp = new Array(8), co = new Array(8);
  const ep = new Array(12), eo = new Array(12);
  const p = CP[mi], d = CO[mi], q = EP[mi], e = EO[mi];
  for (let i = 0; i < 8; i++) { cp[p[i]] = c.cp[i]; co[p[i]] = (c.co[i] + d[i]) % 3; }
  for (let i = 0; i < 12; i++) { ep[q[i]] = c.ep[i]; eo[q[i]] = (c.eo[i] + e[i]) % 2; }
  return { cp, co, ep, eo };
}
export function applyCubieSeq(c, moves) {
  let s = c;
  for (const mi of moves) s = applyCubie(s, mi);
  return s;
}

// --- Binomial C(n,k), n<=12 (untuk koordinat slice) ---
const C = [];
for (let n = 0; n <= 12; n++) {
  C.push(new Array(13).fill(0));
  C[n][0] = 1;
  for (let k = 1; k <= n; k++) C[n][k] = C[n - 1][k - 1] + C[n - 1][k];
}
export const binom = (n, k) => (k < 0 || k > n || n < 0 ? 0 : C[n][k]);

// --- Faktorial (untuk koordinat permutasi) ---
export const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
export function permIndex(p) { // rank faktorial dari permutasi p (panjang n)
  const n = p.length;
  let idx = 0;
  for (let i = 0; i < n; i++) {
    let smaller = 0;
    for (let j = i + 1; j < n; j++) if (p[j] < p[i]) smaller++;
    idx += smaller * FACT[n - 1 - i];
  }
  return idx;
}
export function permFromIndex(idx, n) { // invers permIndex
  const avail = [];
  for (let i = 0; i < n; i++) avail.push(i);
  const p = new Array(n);
  for (let i = 0; i < n; i++) {
    const f = FACT[n - 1 - i];
    const q = Math.floor(idx / f);
    idx -= q * f;
    p[i] = avail.splice(q, 1)[0];
  }
  return p;
}

// --- Koordinat ---
// twist: co[0..6] basis 3 (0..2186). flip: eo[0..10] basis 2 (0..2047).
// slice: rank kombinasi 4 posisi edge slice (edge 8..11) di 12 slot (0..494);
//   solved = posisi {8,9,10,11} -> rank 494.
export const GOAL_SLICE = 494;
export function twistOf(co) {
  let v = 0;
  for (let i = 6; i >= 0; i--) v = v * 3 + co[i];
  return v;
}
export function flipOf(eo) {
  let v = 0;
  for (let i = 10; i >= 0; i--) v = v * 2 + eo[i];
  return v;
}
export function sliceOf(ep) {
  const pos = [];
  for (let i = 0; i < 12; i++) if (ep[i] >= 8) pos.push(i);
  return binom(pos[0], 1) + binom(pos[1], 2) + binom(pos[2], 3) + binom(pos[3], 4);
}
export function decodeSlice(v) { // -> array boolean isSlice[12]
  const pos = [];
  let rem = v;
  for (let k = 4; k >= 1; k--) {
    let p = k - 1;
    while (binom(p + 1, k) <= rem) p++;
    pos.push(p);
    rem -= binom(p, k);
  }
  pos.sort((a, b) => a - b);
  const is = new Array(12).fill(false);
  for (const p of pos) is[p] = true;
  return is;
}
export function decodeTwist(v) {
  const co = new Array(8).fill(0);
  let sum = 0;
  for (let i = 0; i < 7; i++) { co[i] = v % 3; v = Math.floor(v / 3); sum += co[i]; }
  co[7] = (3 - (sum % 3)) % 3;
  return co;
}
export function decodeFlip(v) {
  const eo = new Array(12).fill(0);
  let sum = 0;
  for (let i = 0; i < 11; i++) { eo[i] = v % 2; v = Math.floor(v / 2); sum += eo[i]; }
  eo[11] = sum % 2;
  return eo;
}
// cp: permutasi corner (0..40319). ep: permutasi 8 edge U/D (0..40319).
// sp: permutasi 4 edge slice (0..23).
export function cpIndex(cp) { return permIndex(cp); }
export function ep8Index(ep) { return permIndex(ep.slice(0, 8)); }
export function slicePermIndex(ep) { return permIndex(ep.slice(8, 12).map((x) => x - 8)); }

// Semua koordinat dari satu cubie.
export function coordsOf(c) {
  return {
    flip: flipOf(c.eo), twist: twistOf(c.co), slice: sliceOf(c.ep),
    cp: cpIndex(c.cp), ep: ep8Index(c.ep), sp: slicePermIndex(c.ep),
  };
}
export function isPhase1Goal(k) { return k.flip === 0 && k.twist === 0 && k.slice === GOAL_SLICE; }
export function isSolvedCoord(k) { return isPhase1Goal(k) && k.cp === 0 && k.ep === 0 && k.sp === 0; }

// Invers cubie: cubie yang membatalkan state ini. Corner: permutasi dibalik,
// orientasi dinegasikan (mod 3); edge: permutasi dibalik, orientasi tetap.
export function inverseCubie(c) {
  const cp = new Array(8), co = new Array(8);
  const ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 8; i++) { cp[c.cp[i]] = i; co[c.cp[i]] = (3 - c.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { ep[c.ep[i]] = i; eo[c.ep[i]] = c.eo[i]; }
  return { cp, co, ep, eo };
}

// Invers urutan gerakan (indeks MOVES18): balik urutan, tiap gerakan diinvers.
// MOVES18 tersusun per face dalam tiga serangkai (X, X', X2).
export function invertMoveIndices(moves) {
  return moves.slice().reverse().map((mi) => (mi % 3 === 0 ? mi + 1 : mi % 3 === 1 ? mi - 1 : mi));
}
