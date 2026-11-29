// cube.js — model kubus 3x3 dari nol (representasi facelet Kociemba 54 huruf).
// Urutan facelet: U 0-8, R 9-17, F 18-26, D 27-35, L 36-44, B 45-53,
// baris-mayor dalam tiap face sesuai net Kociemba standar.
// Gerakan diturunkan dari rotasi 3D (bukan tabel hafalan): tiap facelet punya
// posisi (x,y,z) + normal; gerakan face = rotasi -90 derajat (searah jarum jam
// dilihat dari luar face) pada layer posisi.n == 1.
'use strict';

// Tiap face: normal n, arah "atas" (baris menurun) dan "kanan" (kolom menaik).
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
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Posisi + normal tiap facelet (index 0..53).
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

// Rotasi 90 derajat tentang sumbu ax (0=X,1=Y,2=Z); s=+1 searah kaidah tangan kanan.
function rot90(v, ax, s) {
  const [x, y, z] = v;
  if (ax === 0) return s === 1 ? [x, -z, y] : [x, z, -y];
  if (ax === 1) return s === 1 ? [z, y, -x] : [-z, y, x];
  return s === 1 ? [-y, x, z] : [y, -x, z];
}

// Permutasi gerakan searah jarum jam untuk satu face: to[i] = tujuan stiker di i.
function basePerm(face) {
  const ax = face.n.findIndex((v) => v !== 0);
  const s = -face.n[ax]; // searah jarum jam dari luar = -90 derajat tentang normal
  const to = new Array(54);
  for (let i = 0; i < 54; i++) {
    if (vdot(POS[i], face.n) !== 1) { to[i] = i; continue; }
    const p2 = rot90(POS[i], ax, s);
    const n2 = rot90(NRM[i], ax, s);
    to[i] = INDEX.get(keyOf(p2, n2));
  }
  return to;
}

function compose(a, b) { // terapkan a lalu b: to[i] = b[a[i]]
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[i] = b[a[i]];
  return out;
}
function invert(to) {
  const inv = new Array(54);
  for (let i = 0; i < 54; i++) inv[to[i]] = i;
  return inv;
}

// --- 18 gerakan + API state (lanjutan cube.js) ---
const MOVES = {}; // nama -> { to, inv }
for (const f of FACES) {
  const cw = basePerm(f);
  const ccw = invert(cw);
  const dbl = compose(cw, cw);
  MOVES[f.name] = { to: cw, inv: ccw };
  MOVES[f.name + "'"] = { to: ccw, inv: cw };
  MOVES[f.name + '2'] = { to: dbl, inv: dbl };
}
export const MOVE_NAMES = Object.keys(MOVES); // U U' U2 R R' R2 ...
const FACE_OF = {}; // nama gerakan -> face (untuk pruning gerakan berurutan)
for (const n of MOVE_NAMES) FACE_OF[n] = n[0];

export const SOLVED = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';
export const FACE_NAMES = ['U', 'R', 'F', 'D', 'L', 'B'];

export function parseCube(s) {
  const t = String(s).trim();
  if (t.length !== 54) throw new Error('cube.txt harus 54 huruf, dapat ' + t.length);
  if (!/^[URFDLB]{54}$/.test(t)) throw new Error('cube.txt berisi huruf di luar URFDLB');
  for (const ch of 'URFDLB') {
    if (t.split(ch).length - 1 !== 9) throw new Error('warna ' + ch + ' bukan 9 buah');
  }
  return t;
}

export function applyMove(state, name) {
  const { to } = MOVES[name];
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[to[i]] = state[i];
  return out.join('');
}

export function applySeq(state, seq) {
  let s = state;
  for (const m of String(seq).trim().split(/\s+/).filter(Boolean)) s = applyMove(s, m);
  return s;
}

export function inverseMove(name) {
  return name.endsWith('2') ? name : name.endsWith("'") ? name[0] : name + "'";
}

export function inverseSeq(seq) {
  return String(seq).trim().split(/\s+/).filter(Boolean)
    .reverse().map(inverseMove).join(' ');
}

export function isSolved(state) { return state === SOLVED; }

// Jumlah facelet yang tidak pada tempatnya (0 = solved).
export function misplaced(state) {
  let n = 0;
  for (let i = 0; i < 54; i++) if (state[i] !== SOLVED[i]) n++;
  return n;
}

// --- Konversi facelet -> cubie (untuk cek validitas state kubus) ---
// Tabel standar Kociemba: tiap corner/edge = daftar facelet (index) dalam urutan
// (U/D face dulu, lalu face lainnya). Orientasi diukur relatif terhadap U/D.
export const CORNER_FACELETS = [
  [8, 9, 20],   // URF: U9 R1 F3
  [6, 18, 38],  // UFL: U7 F1 L3
  [0, 36, 47],  // ULB: U1 L1 B3
  [2, 45, 11],  // UBR: U3 B1 R3
  [29, 26, 15], // DFR: D3 F9 R7
  [27, 44, 24], // DLF: D1 L9 F7
  [33, 53, 42], // DBL: D7 B9 L7
  [35, 17, 51], // DRB: D9 R9 B7
];
export const CORNER_COLORS = [
  ['U', 'R', 'F'], ['U', 'F', 'L'], ['U', 'L', 'B'], ['U', 'B', 'R'],
  ['D', 'F', 'R'], ['D', 'L', 'F'], ['D', 'B', 'L'], ['D', 'R', 'B'],
];
export const EDGE_FACELETS = [
  [5, 10], [7, 19], [3, 37], [1, 46], // UR UF UL UB
  [32, 16], [28, 25], [30, 43], [34, 52], // DR DF DL DB
  [23, 12], [21, 41], [50, 39], [48, 14], // FR FL BL BR
];
export const EDGE_COLORS = [
  ['U', 'R'], ['U', 'F'], ['U', 'L'], ['U', 'B'],
  ['D', 'R'], ['D', 'F'], ['D', 'L'], ['D', 'B'],
  ['F', 'R'], ['F', 'L'], ['B', 'L'], ['B', 'R'],
];

// Kembalikan { cp, co, ep, eo } atau lempar bila state bukan kubus valid.
// cp[i] = corner yang ada di slot i; co[i] = orientasi (0..2); ep/eo analog (0..1).
export function toCubie(state) {
  const cp = new Array(8).fill(-1);
  const co = new Array(8).fill(0);
  const ep = new Array(12).fill(-1);
  const eo = new Array(12).fill(0);
  for (let slot = 0; slot < 8; slot++) {
    const cols = CORNER_FACELETS[slot].map((ix) => state[ix]).sort().join('');
    let found = -1;
    for (let c = 0; c < 8; c++) {
      if ([...CORNER_COLORS[c]].sort().join('') === cols) { found = c; break; }
    }
    if (found < 0) throw new Error('corner tak dikenal di slot ' + slot);
    cp[slot] = found;
    // orientasi: posisi warna U/D dalam triplet facelet slot itu
    const ud = CORNER_COLORS[found][0]; // 'U' atau 'D'
    co[slot] = CORNER_FACELETS[slot].findIndex((ix) => state[ix] === ud);
    if (co[slot] < 0) throw new Error('orientasi corner gagal slot ' + slot);
  }
  for (let slot = 0; slot < 12; slot++) {
    const cols = EDGE_FACELETS[slot].map((ix) => state[ix]).sort().join('');
    let found = -1;
    for (let e = 0; e < 12; e++) {
      if ([...EDGE_COLORS[e]].sort().join('') === cols) { found = e; break; }
    }
    if (found < 0) throw new Error('edge tak dikenal di slot ' + slot);
    ep[slot] = found;
    const ud = EDGE_COLORS[found][0];
    eo[slot] = EDGE_FACELETS[slot].findIndex((ix) => state[ix] === ud);
    if (eo[slot] < 0) throw new Error('orientasi edge gagal slot ' + slot);
  }
  return { cp, co, ep, eo };
}

function parityOf(perm) {
  let inv = 0;
  for (let i = 0; i < perm.length; i++)
    for (let j = i + 1; j < perm.length; j++) if (perm[i] > perm[j]) inv++;
  return inv % 2;
}

// Cek hukum kubus: tiap cubie tepat sekali, jumlah orientasi corner %3==0,
// jumlah orientasi edge %2==0, paritas permutasi corner == paritas edge.
export function isValidCube(state) {
  let c;
  try { c = toCubie(state); } catch { return false; }
  if (new Set(c.cp).size !== 8 || new Set(c.ep).size !== 12) return false;
  if (c.co.reduce((a, b) => a + b, 0) % 3 !== 0) return false;
  if (c.eo.reduce((a, b) => a + b, 0) % 2 !== 0) return false;
  if (parityOf(c.cp) !== parityOf(c.ep)) return false;
  return true;
}
