// main.ts — entry program (Node 22, erasable-syntax saja, stdlib only).
// Membaca /input/<id>/cube.txt (atau MAKEFUN_INPUT_DIR), menulis
// /output/<id>/solution.txt (atau MAKEFUN_OUTPUT_DIR). Deterministik,
// tanpa jam dinding / env / file di luar /bot, /input, /output, /tmp.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { solve } from './twophase3.js';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

for (const id of readdirSync(I).sort()) {
  const cube = readFileSync(join(I, id, 'cube.txt'), 'utf8');
  const solution = solve(cube);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), solution + '\n', 'utf8');
}
