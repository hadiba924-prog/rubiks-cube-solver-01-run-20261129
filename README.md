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
   (deterministik, tanpa jam dinding). Endpoint fase-1 dikumpulkan per
   kedalaman, diurutkan menurut heuristik fase-2, dan fase-2 dibatasi
   100.000 node per endpoint. Opsi M3: `targetLen` (improvement-only),
   `maxP1At12` (batas endpoint khusus d1=12), `d1Min`/`d1Max`.
4. **Trik invers + multi-sumbu** (`twophase3.js`, `orient.js`): pencarian
   juga dijalankan pada kubus invers, dan pada konjugat kubus oleh rotasi
   yang memindahkan sumbu G2 (UD → RL / FB). Konjugat dibangun dari
   geometri facelet sendiri (rotate + recolor, center tetap standar);
   solusi diterjemahkan kembali lewat pemetaan face. Ambil yang terpendek
   dari 3 sumbu × maju/invers. Sumbu ekstra hanya mencari solusi yang
   lebih pendek dari incumbent (`targetLen`).
5. **Fallback M1** (`solver.js` + modul metode pemula): bila two-phase
   kehabisan budget tanpa solusi, kubus tetap terjawab (valid, ~140 langkah).

## File

| File | Isi |
|---|---|
| `cube.js` | Model kubus + gerakan + validasi state |
| `cubie.js` | Representasi cubie, koordinat, invers |
| `tables.js` | Tabel transisi koordinat + tabel pruning BFS |
| `search.js` | IDA* dua fase + driver (budget node) |
| `twophase3.js` | Entry solver M3: multi-sumbu + invers + fallback M1 |
| `orient.js` | 24 rotasi kubus utuh + konjugasi (rotate + recolor) |
| `solver.js`, `solver-cross.js`, `solver-layers.js`, `solver-ll.js` | Solver M1 (fallback) |
| `main.ts` | Entry: baca `/input/<id>/cube.txt`, tulis `/output/<id>/solution.txt` |
| `test-orient.mjs` | Verifikasi 24 rotasi + konjugasi + translasi solusi |
| `test-general3.mjs` | Generalisasi solve3 (scramble acak) |
| `attrib.mjs` | Atribusi sumbu/arahan pemenang per kubus |
| `experiment3.mjs` | Sapu parameter solve3 pada practice set |
| `verify-model.mjs` | Verifikasi model (91 tes) |
| `test-tables.mjs` | Verifikasi tabel transisi + pruning |
| `test-inverse.mjs` | Verifikasi inverseCubie |
| `test-twophase.mjs` | Uji end-to-end practice set (solver M2) |
| `test-solver.mjs` | Uji end-to-end solver M1 |
| `debug-one.mjs`, `debug-inv.mjs`, `experiment2.mjs` | Debug + sapu parameter |
| `BUILD-REPORT-M1.md`, `BUILD-REPORT-M2.md` | Laporan milestone 1 dan 2 |

## Uji lokal

```sh
node verify-model.mjs    # 91 tes model
node test-tables.mjs     # tabel transisi + pruning
node test-twophase.mjs   # 10/10 practice solved
MAKEFUN_INPUT_DIR=/tmp/rubiks-test/input MAKEFUN_OUTPUT_DIR=/tmp/rubiks-test/output node main.ts
```

## Status milestone 3 (final)

- 10/10 kubus practice solved, rata-rata 18,4 gerakan, **skor practice
  resmi (grade-local) 721.246 dari 1.000.000 — di atas baseline ~608.000
  dan di atas skor ronde 1 yang sudah disubmit (671.393)**.
- Per kubus (gerakan / par / poin): i001 16/14/812,5 · i002 18/15/755,6 ·
  i003 18/14/684,0 · i004 20/14/592,0 · i005 17/16/908,7 · i006 19/14/634,3 ·
  i007 20/14/592,0 · i008 19/15/698,6 · i009 20/16/712,0 · i010 17/15/822,8.
- 10/10 scramble acak 16–18 langkah solved (rata-rata 18,3 gerakan,
  terpanjang 20). Kubus solved → jawaban kosong.
- Waktu: ~18 detik per set 10 kubus (budget 60 detik); kasus terburuk
  teoretis (semua budget node habis) ~29 detik di mesin ini. Deterministik
  (dua run `main.ts` byte-identik; grade-local: "L1 regrade reproduced
  byte for byte"). Solusi 44–55 B per file.
- Repo submit (13 file): 55.684 B, jauh di bawah batas 1 MiB.
- Konfigurasi: sumbu UD budget 9 jt node/arahan, maxP1 5.000, maxP1At12
  20.000; sumbu RL/FB budget 2 jt node/arahan, maxP1 2.500; p2cap 100 rb.
  Detail dan atribusi ada di `BUILD-REPORT-M3.md`.
