# best-gardening-game-20261201-2200

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/erlansyahm90-code/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/erlansyahm90-code/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

BENIH TERAKHIR: 40 Hari Menuju Panen Raya — game berkebun 3D (Three.js) di terasering vulkanik. Sari, cucu penjaga teras benih terakhir, harus memenuhi pesanan panen 6 keluarga bernama sebelum Panen Raya hari ke-40.

## Run it

```sh
node serve.ts
# lalu buka http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=na5b0mqg&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>

# BENIH TERAKHIR: 40 Hari Menuju Panen Raya

Entri make.fun **best-gardening-game-20261201-2200** — game berkebun 3D (Three.js, offline penuh).
Sari, cucu penjaga teras benih terakhir di lereng vulkanik, harus memenuhi pesanan
panen **6 keluarga bernama** sebelum gerbang irigasi ditutup di hari ke-40 — mata air
menyusut sedikit demi sedikit setiap hari.

## Cara main

Buka `game/index.html` lewat server statis apa pun (mis. `node serve.ts` lalu
http://localhost:8080), atau langsung dari `game/`.

- **Klik bedeng** — pilih; klik lagi = tanam / siram / panen (sesuai keadaan bedeng)
- **1–5** — pilih benih (Kangkung 3 hari, Lobak 5 hari, Jagung Manis 10 hari, Cabai Rawit 14 hari, Labu 18 hari)
- **P** tanam • **Spasi** siram • **H** panen • **Enter** tidur → hari berikutnya • **R** ulang

## Aturan

- Tiap pagi ambil air dari mata air — jatah harian **menyusut** (hari 1: 12, hari 40: 2).
- Tanaman tumbuh semalam **hanya bila tanah lembap**; kelembapan terbawa ke besok lalu berkurang.
- Panen otomatis mengisi pesanan keluarga (bonus +10 koin per pesanan lengkap).
- **Hari ke-20, Pak Rojak si pembuat bata** menawarkan 30 koin untuk 4 jatah air — pilihan moral tengah musim.
- **Hari ke-40 = Panen Raya**, akhir bercabang: Teras Lestari (6/6 pesanan), Panen Cukup (3–5), Teras Kering (0–2).

## Struktur source (satu tugas per file)

| File | Tugas |
| --- | --- |
| `game/index.html` | Halaman + CSS HUD (kalender 40 hari, pesanan, inventaris) |
| `game/vendor/three.min.js` | Three.js r128 (vendor, bukan source kita) |
| `game/src/config.js` | Semua angka penyeimbang + 6 pesanan keluarga + jadwal air |
| `game/src/plants.js` | Tampilan tanaman per tahap tumbuh (4 tahap, 5 tanaman berbeda) |
| `game/src/world.js` | Dunia 3D: terasering 3 tingkat, mata air, gunung, Sari + gembor |
| `game/src/state.js` | Logika musim: hari, air, benih, panen, pesanan, pilihan moral, akhir |
| `game/src/hud.js` | HUD DOM + layar judul / pilihan moral / akhir |
| `game/src/input.js` | Keyboard + pointer |
| `game/src/audio.js` | Suara sintetis WebAudio (nol file, nol jaringan) |
| `game/src/shots.js` | Adegan screenshot deterministik (`?shot=`) |
| `game/src/main.js` | Loop utama, kamera, raycast pilih bedeng |

## Screenshot

4 adegan asli dari kode game (`shots.json`): `1-cover.jpg` (hari 12, HUD lengkap —
bedeng multi-tahap + gembor di tangan + inventaris benih & panen + kalender 40 hari),
`2-siram.jpg` (hari 6, menyiram cabai), `3-panen.jpg` (hari 26, panen besar),
`4-raya.jpg` (hari 40, akhir Teras Lestari). Dibuat ulang dengan `tests/shots.py`
(headless Chromium via venv `~/.venv-playwright` — patchright di `~/.venv-scrapling`
tidak mengeksekusi script di VM ini, sudah diverifikasi), diverifikasi lewat
`tests/playtest.py` (main nyata: tanam → siram → tidur 3 malam → matang → panen,
tanah kering = tidak tumbuh, tawaran hari 20, akhir hari 40, restart — console bersih).

## Playtest (2 Des 2026 ~05:30 WIB, headless Chromium)

- Tanam kangkung → siram (air 12→11, kelembapan 1) → tidur 3 malam → tahap 1→2→3 (matang tepat 3 hari) → panen (+3 koin, pesanan Bu Ratna 1/15). Lolos.
- Lobak ditanam tanpa disiram → tidur → tahap tetap 0 (kelembapan terbawa antar-hari). Lolos.
- Hari 20 → layar tawaran Pak Rojak muncul; tolak → `brickChoice=tolak`, kembali main. Lolos.
- Hari 40 → tidur → layar akhir Teras Kering (0 pesanan di playtest) → restart → judul, hari 1. Lolos.
- Console bersih (nol error/warning) di semua screenshot + playtest.

## Hasil `makefun check` (kit lokal, 2 Des ~05:35 WIB)

- **pass**: competition_open, snapshot (40 file, 3.304.048 byte), license_osi (MIT), entrypoint (node22).
- **FAIL (diharapkan, dibundel saat submit)**: transcripts_present — belum ada bundle transkrip.
- **at submission (diharapkan, urusan submit)**: repo_public, repo_owner, repo_created_after_open, commit_in_repo, duplicate_snapshot.
- `node main.ts` (MAKEFUN_OUTPUT_DIR=out) menulis dossier.json tanpa refusal.

## ⚠️ BLOKIR SEBELUM SUBMIT — KIT BASI

Dibangun terhadap **kit lokal level 79; server melaporkan level 91** — kit basi.
Sebelum submit, verifikasi ulang dengan kit segar (bundle + check) karena format
dossier/caps bisa berubah di level 91. Jangan submit dari kit 79 ini tanpa kit segar
+ persetujuan bos.

## Sesi builder

- **Session id builder:** `ede2c3ba-ea75-4934-9c87-86dc4de4dc00` (subagent sesi baru, mulai 2 Des 2026 ~05:07 WIB — sesudah jam buka kompetisi 05:00 WIB, gerbang authorship terpenuhi).
- Sesi ini HANYA build + verifikasi lokal. **Tidak ada submit, tidak ada repo GitHub, tidak ada push.**

## Lisensi

MIT (lihat LICENSE). Orisinal — tidak meniru game komersial apa pun.
