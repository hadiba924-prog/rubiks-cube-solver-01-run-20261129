// orient.js — 24 rotasi kubus utuh + pemetaan sumbu untuk two-phase multi-sumbu.
// Ditulis dari nol. Geometri facelet memakai definisi yang sama dengan cube.js
// (milik sendiri, M1): tiap face punya normal, arah atas, arah kanan; rotasi 90
// derajat tentang sumbu X/Y/Z. Tidak ada kode kit yang dibaca/disalin.
//
// Ide: two-phase Kociemba memakai subgrup G2 yang terikat pada sumbu U/D.
// Memutar kubus utuh (relabel face) lalu menyelesaikannya dengan solver yang
// sama = menyelesaikan dengan G2 terhadap sumbu lain (R/L atau F/B). Solusi
// yang ditemukan diterjemahkan kembali lewat pemetaan face (konjugasi) dan
// panjangnya tetap — tapi kedalaman fase-1/2-nya berbeda, jadi bisa lebih
// pendek. Rotasi yang mempertahankan sumbu U/D tidak mengubah G2, jadi hanya
// ada 3 sumbu berbeda (UD, RL, FB) — satu wakil rotasi per sumbu sudah cukup.
'use strict';
import { SOLVED, toCubie, MOVE_NAMES } from './cube.js';

// --- Geometri facelet (definisi sama seperti cube.js) ---
const FACES = [
  { name: 'U', n: [0, 1, 0], up: [0, 0, -1], right: [1, 0, 0] },
  { name: 'R', n: [1, 0, 0], up: [0, 1, 0], right: [0, 0, -1] },
  { name: 'F', n: [0, 0, 1], up: [0, 1, 0], right: [1, 0, 0] },
  { name: 'D', n: [0, -1, 0], up: [0, 0, 1], right: [1, 0, 0] },
  { name: 'L', n: [-1, 0, 0], up: [0, 1, 0], right: [0, 0, 1] },
  { name: 'B', n: [0, 0, -1], up: [0, 1, 0], right: [-1, 0, 0] },
];
const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vscale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const POS = new Array(54);
const NRM = new Array(54);
{
  let i = 0;
  for (const f of FACES) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        POS[i] = vadd(vadd(f.n, vscale(f.up, 1 - r)), vscale(f.right, c - 1));
        NRM[i] = f.n.slice();
        i++;
      }
    }
  }
}
const keyOf = (p, n) => p.join(',') + '|' + n.join(',');
const INDEX = new Map();
for (let i = 0; i < 54; i++) INDEX.set(keyOf(POS[i], NRM[i]), i);

function rot90(v, ax, s) {
  const [x, y, z] = v;
  if (ax === 0) return s === 1 ? [x, -z, y] : [x, z, -y];
  if (ax === 1) return s === 1 ? [z, y, -x] : [-z, y, x];
  return s === 1 ? [-y, x, z] : [y, -x, z];
}

// Permutasi facelet untuk rotasi 90 derajat tentang sumbu ax; to[i] = tujuan
// stiker yang ada di i.
function faceletPerm(ax, s) {
  const to = new Array(54);
  for (let i = 0; i < 54; i++) {
    const p2 = rot90(POS[i], ax, s);
    const n2 = rot90(NRM[i], ax, s);
    to[i] = INDEX.get(keyOf(p2, n2));
  }
  return to;
}
function composePerm(a, b) { // terapkan a lalu b: to[i] = b[a[i]]
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[i] = b[a[i]];
  return out;
}
const permKey = (p) => p.join(',');

// --- Grup rotasi: BFS dari identitas dengan generator rotX90, rotY90 ---
const IDENTITY = Array.from({ length: 54 }, (_, i) => i);
const ROT_PERMS = [];
{
  const GEN = [faceletPerm(0, 1), faceletPerm(0, -1), faceletPerm(1, 1), faceletPerm(1, -1)];
  const seen = new Set([permKey(IDENTITY)]);
  const q = [IDENTITY];
  while (q.length) {
    const cur = q.shift();
    ROT_PERMS.push(cur);
    for (const g of GEN) {
      const nxt = composePerm(cur, g);
      const k = permKey(nxt);
      if (!seen.has(k)) { seen.add(k); q.push(nxt); }
    }
  }
}

const FACE_CENTERS = { U: 4, R: 13, F: 22, D: 31, L: 40, B: 49 };
const CENTER_FACE = {};
for (const [f, ix] of Object.entries(FACE_CENTERS)) CENTER_FACE[ix] = f;

// Terapkan permutasi facelet R ke string facelet: stiker di i pindah ke R[i].
export function rotateFaceletString(state, R) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[R[i]] = state[i];
  return out.join('');
}

// Ganti tiap huruf warna f menjadi faceMap[f] (relabel warna).
export function recolorFaceletString(state, faceMap) {
  return [...state].map((ch) => faceMap[ch]).join('');
}

// Konjugat state: X = recolor(rotate(S, R), faceMap) adalah kubus valid
// ber-center standar; toCubie(X) = konjugat cubie S oleh rotasi R, yaitu
// state yang harus diselesaikan solver agar solusinya (diterjemahkan kembali
// lewat invFaceMap) menyelesaikan S dari sumbu rotasi tersebut.
export function conjugateFacelet(state, rot) {
  return recolorFaceletString(rotateFaceletString(state, rot.R), rot.faceMap);
}

// Terapkan rotasi (cubie {cp,co,ep,eo} hasil toCubie dari kubus solved yang
// dirotasi) ke sebuah state cubie — aturan yang sama seperti applyCubie.
export function applyRotation(c, rot) {
  const cp = new Array(8), co = new Array(8);
  const ep = new Array(12), eo = new Array(12);
  const p = rot.cp, d = rot.co, q = rot.ep, e = rot.eo;
  for (let i = 0; i < 8; i++) { cp[p[i]] = c.cp[i]; co[p[i]] = (c.co[i] + d[i]) % 3; }
  for (let i = 0; i < 12; i++) { ep[q[i]] = c.ep[i]; eo[q[i]] = (c.eo[i] + e[i]) % 2; }
  return { cp, co, ep, eo };
}

const FACE_IDX = { U: 0, R: 1, F: 2, D: 3, L: 4, B: 5 }; // urutan MOVES18
// Terjemahkan urutan gerakan (indeks MOVES18) dari frame terotasi ke frame
// asal: tiap gerakan face g menjadi gerakan face faceMap[g], jenis putaran
// (cw/ccw/double) tetap — konjugasi oleh rotasi mempertahankan arah putar.
export function translateMoves(moves, faceMap) {
  return moves.map((mi) => {
    const face = MOVE_NAMES[mi][0];
    return FACE_IDX[faceMap[face]] * 3 + (mi % 3);
  });
}

// Satu entri per rotasi: permutasi facelet, pemetaan face, cubie rotasi, sumbu.
export const ROTATIONS = ROT_PERMS.map((R) => {
  const faceMap = {}; // face asal -> face tujuan (stiker face asal pindah ke sana)
  for (const f of 'URFDLB') faceMap[f] = CENTER_FACE[R[FACE_CENTERS[f]]];
  const invFaceMap = {}; // face di frame terotasi -> face asal
  for (const f of 'URFDLB') invFaceMap[faceMap[f]] = f;
  // Tabel cubie rotasi: turunan yang sama seperti CP/CO/EP/EO di cubie.js —
  // cubie[piece] = slot tujuan piece itu, dan orientasi piece di slot tujuan.
  // (toCubie mentah memberi piece-di-slot, yaitu permutasi inversnya.)
  const after = toCubie(rotateFaceletString(SOLVED, R));
  const cp = new Array(8), co = new Array(8);
  const ep = new Array(12), eo = new Array(12);
  for (let j = 0; j < 8; j++) { cp[after.cp[j]] = j; co[after.cp[j]] = after.co[j]; }
  for (let j = 0; j < 12; j++) { ep[after.ep[j]] = j; eo[after.ep[j]] = after.eo[j]; }
  const cubie = { cp, co, ep, eo };
  // Sumbu G2 setelah rotasi: face asal mana yang mendarat di posisi U.
  const top = invFaceMap.U;
  const axis = (top === 'U' || top === 'D') ? 'UD' : (top === 'R' || top === 'L') ? 'RL' : 'FB';
  return { R, faceMap, invFaceMap, cubie, axis, top };
});

// Satu wakil rotasi per sumbu (deterministik: pertama dalam urutan BFS).
export const AXIS_ROTATIONS = {};
for (const r of ROTATIONS) {
  if (!AXIS_ROTATIONS[r.axis]) AXIS_ROTATIONS[r.axis] = r;
}
export const AXES = ['UD', 'RL', 'FB'];
