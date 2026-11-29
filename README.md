# Rubik's Cube Solver — Two-Phase Kociemba (dari nol)

![rubiks-cube-solver-01-run-20261129](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)
![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/hadiba924-prog/rubiks-cube-solver-01-run-20261129/rank.svg)
![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/hadiba924-prog/rubiks-cube-solver-01-run-20261129/reward.svg)

Entry make.fun `rubiks-cube-solver-01-run-20261129` (@aldi-sopa).
Program `main.ts` (Node 22, stdlib only) menjawab 10 kubus per set dalam
satu budget dinding 60 detik, deterministik.

## Cara kerja solver (two-phase Kociemba, semua logika tulis sendiri)

1. **Representasi cubie** (`cubie.js`): orientasi + permutasi corner/edge.
   Tabel gerakan diturunkan dari model facelet `cube.js` (rotasi 3D),
   bukan dari kode kit mana pun.
2. **Koordinat + tabel pruning** (`tables.js`): dihitung saat runtime
   (bukan file besar) — fase 1: (twist, flip), (twist, slice),
   (flip, slice), twist; fase 2: (corner perm, slice perm),
   (edge perm, slice perm), edge perm. Semua BFS dari solved, admissible.
3. **Pencarian IDA* dua fase** (`search.js`): fase 1 (18 gerakan) ke grup
   G2, fase 2 (10 gerakan G2) ke solved. Budget BERBASIS JUMLAH NODE
   (deterministik, tanpa jam dinding): 6.000.000 node per kubus per arah.
   Endpoint fase-1 dikumpulkan per kedalaman, diurutkan menurut heuristik
   fase-2, dan fase-2 dibatasi 100.000 node per endpoint.
4. **Trik invers** (`twophase.js`): pencarian juga dijalankan pada kubus
   invers (dekomposisi berbeda), hasilnya dibalik; ambil yang terpendek.
5. **Fallback M1** (`solver.js` + modul metode pemula): bila two-phase
   kehabisan budget tanpa solusi, kubus tetap terjawab (valid, ~140 langkah).

## File

| File | Isi |
|---|---|
| `cube.js` | Model kubus + gerakan + validasi state |
| `cubie.js` | Representasi cubie, koordinat, invers |
| `tables.js` | Tabel transisi koordinat + tabel pruning BFS |
| `search.js` | IDA* dua fase + driver (budget node) |
| `twophase.js` | Entry solver: two-phase + invers + fallback M1 |
| `solver.js`, `solver-cross.js`, `solver-layers.js`, `solver-ll.js` | Solver M1 (fallback) |
| `main.ts` | Entry: baca `/input/<id>/cube.txt`, tulis `/output/<id>/solution.txt` |
| `verify-model.mjs` | Verifikasi model (91 tes) |
| `test-tables.mjs` | Verifikasi tabel transisi + pruning |
| `test-inverse.mjs` | Verifikasi inverseCubie |
| `test-twophase.mjs` | Uji end-to-end practice set |
| `test-solver.mjs` | Uji end-to-end solver M1 |
| `debug-one.mjs`, `experiment2.mjs` | Debug + sapu parameter |
| `BUILD-REPORT-M1.md`, `BUILD-REPORT-M2.md` | Laporan milestone 1 dan 2 |

## Uji lokal

```sh
node verify-model.mjs    # 91 tes model
node test-tables.mjs     # tabel transisi + pruning
node test-twophase.mjs   # 10/10 practice solved
MAKEFUN_INPUT_DIR=/tmp/rubiks-test/input MAKEFUN_OUTPUT_DIR=/tmp/rubiks-test/output node main.ts
```

## Status milestone 2

- 10/10 kubus practice solved, rata-rata 19,3 gerakan, **skor practice
  6.715 dari 10.000 (671.500 skala 1 juta) — di atas baseline ~608.000**.
- 10/10 scramble acak 16–18 langkah solved (rata-rata 19,0 gerakan,
  terpanjang 20). Kubus solved → jawaban kosong.
- Waktu: ~8,7 detik per set 10 kubus (budget 60 detik). Deterministik
  (dua run `main.ts` byte-identik). Solusi 44–58 B.
- Repo submit (12 file): 45.861 B, jauh di bawah batas 1 MiB.
- Yang masih kurang (milestone 3): rata-rata 19,3 masih ~1 langkah di atas
  perkiraan optimum two-phase (~18,5); kandidat: lebih banyak endpoint
  fase-1 pada d1=12, atau coba orientasi kubus lain selain invers.
