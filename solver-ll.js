// solver-ll.js — lapis terakhir (2-look OLL + 2-look PLL) via pencarian makro.
// Makro hanya menggerakkan lapis U (terverifikasi di probe.mjs), jadi lapis 1-2
// tidak pernah rusak. Pencarian: tiap langkah = rotasi U (0..3) + satu makro.
import { applySeq, isSolved, toCubie } from './cube.js';

const SUNE = "R U R' U R U2 R'";
const ANTI_SUNE = "R U2 R' U' R U' R'";
const OLL_EDGE = "F R U R' U' F'";
const T_PERM = "R U R' U' R' F R2 U' R' U' R U R' F'";
const Y_PERM = "F R U' R' U' R U R' F' R U R' U' R' F R F'";
const UA_PERM = "R U' R U R U R U' R' U' R2";
const UB_PERM = "R2 U R U R' U' R' U' R' U R'";

const U_ROT = ['', 'U', 'U2', "U'"];

// DFS atas urutan makro; kembalikan string gerakan atau null.
function macroSearch(state, macros, goalFn, maxDepth) {
  const stack = [{ state, seq: '' }];
  // BFS per kedalaman (iterative deepening sederhana via antrean berlevel)
  let frontier = [{ state, seq: '' }];
  for (let depth = 1; depth <= maxDepth; depth++) {
    const next = [];
    for (const node of frontier) {
      for (const u of U_ROT) {
        for (const m of macros) {
          const seq = (u ? u + ' ' : '') + m;
          const s2 = applySeq(node.state, seq);
          const full = node.seq ? node.seq + ' ' + seq : seq;
          // Tujuan boleh tercapai "sampai rotasi U": rotasi akhir gratis.
          for (const r of U_ROT) {
            const s3 = r ? applySeq(s2, r) : s2;
            if (goalFn(s3)) return full + (r ? ' ' + r : '');
          }
          next.push({ state: s2, seq: full });
        }
      }
    }
    frontier = next;
  }
  return null;
}

const edgesOriented = (st) => { const c = toCubie(st); return [0, 1, 2, 3].every((s) => c.eo[s] === 0); };
const cornersOriented = (st) => { const c = toCubie(st); return [0, 1, 2, 3].every((s) => c.co[s] === 0); };
const cornersPermuted = (st) => { const c = toCubie(st); return [0, 1, 2, 3].every((s) => c.cp[s] === s && c.co[s] === 0); };
// Tiap goal mencakup capaian stage sebelumnya, supaya rotasi U di akhir satu
// stage tidak merusak stage sebelumnya (terutama: PLL edge tak boleh merusak
// permutasi corner yang sudah benar).
const cornersOrientedKeepEdges = (st) => cornersOriented(st) && edgesOriented(st);
const cornersPermutedKeepEdges = (st) => cornersPermuted(st) && edgesOriented(st);

export function solveLastLayer(state) {
  let st = state;
  const moves = [];
  const run = (macros, goalFn, maxDepth, label) => {
    if (goalFn(st)) return;
    const found = macroSearch(st, macros, goalFn, maxDepth);
    if (!found) throw new Error('gagal ' + label);
    st = applySeq(st, found);
    moves.push(found);
  };
  run([OLL_EDGE], edgesOriented, 3, 'OLL edge');       // orientasi edge U
  run([SUNE, ANTI_SUNE], cornersOrientedKeepEdges, 3, 'OLL corner'); // orientasi corner U
  run([T_PERM, Y_PERM], cornersPermutedKeepEdges, 4, 'PLL corner');   // permutasi corner U
  run([UA_PERM, UB_PERM], isSolved, 3, 'PLL edge');     // permutasi edge U (= solved)
  return { state: st, moves: moves.join(' ') };
}
