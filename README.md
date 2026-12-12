# Lentera Labirin: Kunci Emas

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/c/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/kikaymalla93-bot/lentera-labirin/rank.svg)](https://make.fun/c/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/kikaymalla93-bot/lentera-labirin/reward.svg)](https://make.fun/c/best-maze-game-20261212-1200)

Game labirin browser statis: penjelajah kecil membawa lentera menyusuri
labirin taman batu kuno di malam hari, mengumpulkan kunci emas dan
permata, membuka gerbang keluar yang bercahaya, dan menghindari roh
bayangan yang berpatroli.

A static browser maze game: a little explorer carries her lantern
through ancient stone labyrinths at night, fills in her map as she
walks, takes the golden key and the gems, dodges patrolling shadow
ghosts, and escapes through the glowing exit gate against the clock.

## Cara main / How to play

- Jelajahi labirin; **Peta Lentera** di kanan terisi seiring jalan
  (fog-of-war). Ambil **Kunci Emas**, lalu lari ke **Gerbang Keluar
  (EXIT)** yang terbuka. Permata memberi skor, roh bayangan mengurangi
  hati dan mengembalikanmu ke titik mulai.
- Tiga labirin: **Taman Fajar**, **Kuil Batu**, **Labirin Bulan** -
  makin besar, makin banyak rohnya. Setelah level 3, labirin tumbuh
  lagi. Tiga kesulitan: Mudah / Normal / Sulit.
- Run terwaktu dan terhitung: timer, langkah, skor, permata, kunci,
  hati, dan bintang 1-3 di akhir level.
- Kontrol: **WASD / tombol panah** jalan, **Shift** lari, **klik sel**
  untuk jalan otomatis (pathfinding), **P** jeda, **M** suara,
  **R** ulang level, **Enter** mulai / lanjut.
- Suara WebAudio orisinal (langkah, permata, kunci, gerbang, roh,
  menang), tanpa file eksternal, bisa dimute.

## Menjalankan / Running

```sh
node serve.ts
# buka http://localhost:8080
```

Game-nya file statis murni di `game/` (tanpa network request sama
sekali) dan bisa dibuka dari server statis mana pun.

Hand-in program (Node 22):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

It copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library.

Screenshot staging: `?shot=start|play|level2|end&seed=1` shows a
deterministic moment of the game (see `shots.json`).

## Struktur / Layout

- `game/index.html` - halaman game
- `game/src/main.js` - state, input, loop utama
- `game/src/render.js` - papan labirin, HUD, minimap, layar-layar
- `game/src/art.js` - art canvas orisinal (penjelajah, roh, gerbang)
- `game/src/maze.js` - generator labirin prosedural + pathfinding
- `game/src/levels.js` - tiga labirin dan kesulitan
- `game/src/audio.js` - efek suara WebAudio
- `game/src/rng.js` - RNG ber-seed deterministik
- `main.ts` - program penyerahan; `serve.ts` - server lokal
- `vendor/makefun-game.ts` - library make.fun dari kit, utuh

Lisensi: MIT (lihat `LICENSE`).
