// shots.js — Adegan screenshot deterministik (?shot=cover|judul|hujan|kemarau|raya).
// BUKAN komposit: tiap adegan menata dunia nyata game (bedeng, plakat, HUD,
// cuaca, pasar, peti warung yang sama dengan yang dimainkan) lalu
// membekukannya untuk ditangkap headless. Tiap adegan adalah POSTER:
// satu momen peristiwa besar + keadaan sistem terbaca di seluruh frame.
import { CROPS, waterQuotaFor, weatherFor } from './config.js';

function plantAt(ctx, bedIndex, cropId, stage, moisture) {
  const bed = ctx.world.beds[bedIndex];
  ctx.world.plantBed(bed, cropId);
  bed.age = stage === 3 ? CROPS[cropId].days : Math.max(1, Math.round((stage / 3) * CROPS[cropId].days));
  if (stage > 0) ctx.world.growBed(bed, stage);
  bed.moisture = moisture; ctx.world.setSoilColor(bed);
  ctx.world.updatePlaque(bed);
}

function fertAt(ctx, bedIndex) {
  ctx.world.fertilizeBed(ctx.world.beds[bedIndex]);
}

function clearAll(ctx) {
  for (const b of ctx.world.beds) { ctx.world.clearBed(b); b.moisture = 0.4; ctx.world.setSoilColor(b); }
  ctx.world.selectBed(null);
  ctx.world.setCrates(0);
  ctx.game.state.selectedBed = -1;
}

function baseState(ctx, day, water, coins) {
  const s = ctx.game.state;
  s.screen = 'play'; s.day = day; s.weather = weatherFor(day);
  s.water = water; s.waterMax = waterQuotaFor(day); s.coins = coins;
  ctx.world.setDay(day, s.weather);
  ctx.hud.showPlay();
}

export function stageShot(name, seed, ctx) {
  const { game, hud, world } = ctx;
  const s = game.state;
  clearAll(ctx);
  hud.clearBanner();
  // Reset inventaris ke angka dasar adegan.
  for (const id of Object.keys(s.seeds)) { s.seeds[id] = 0; s.harvest[id] = 0; }
  for (const o of s.orders) { o.got = 0; o.done = false; }
  s.totalHarvested = 0; s.totalWatered = 0; s.brickChoice = null; s.compost = 0;

  if (name === 'cover') {
    // Hari 24, cerah — PANEN BESAR: 12 bedeng di semua tahap, 3/6 pesanan
    // tuntas, satu bedeng sedang disiram, cabai matang dipilih.
    baseState(ctx, 24, 4, 186);
    s.seeds = { kangkung: 5, lobak: 3, jagung: 2, cabai: 1, labu: 1 };
    s.harvest = { kangkung: 15, lobak: 12, jagung: 8, cabai: 16, labu: 4 };
    s.totalHarvested = 55; s.totalWatered = 74; s.compost = 3;
    s.orders[0].got = 10; s.orders[1].got = 8; s.orders[2].got = 4;
    s.orders[3].got = 15; s.orders[3].done = true;
    s.orders[4].got = 12; s.orders[4].done = true;
    s.orders[5].got = 6; s.orders[5].done = true;
    plantAt(ctx, 0, 'jagung', 3, 0.8);
    plantAt(ctx, 1, 'cabai', 3, 0.9); fertAt(ctx, 1);
    plantAt(ctx, 2, 'labu', 2, 0.7);
    plantAt(ctx, 3, 'kangkung', 3, 1.0);
    plantAt(ctx, 4, 'lobak', 3, 0.9);
    plantAt(ctx, 5, 'cabai', 2, 0.6); fertAt(ctx, 5);
    plantAt(ctx, 6, 'jagung', 1, 0.8);
    plantAt(ctx, 7, 'kangkung', 0, 0.7);
    plantAt(ctx, 8, 'labu', 3, 0.8);
    plantAt(ctx, 9, 'cabai', 1, 0.5);
    plantAt(ctx, 10, 'lobak', 2, 0.9);
    plantAt(ctx, 11, 'jagung', 2, 0.6);
    world.waterBed(world.beds[5]);         // percikan air membeku di udara
    world.setCrates(12);
    game.selectBed(1);
    hud.floater('+17 KOIN 🪙', 1, 'coin', true);
    hud.floater('✓ LENGKAP +10', 4, 'order', true);
    hud.showBanner('🧺 PANEN BESAR — 3/6 PESANAN TUNTAS!');
    hud.setMessage('Cabai rawit MATANG — Bu Lastri 10/12, Kang Ujang + Bu Ratna + Neng Wulan sudah LENGKAP. Panen sekarang!');
  } else if (name === 'hujan') {
    // Hari 8 — HUJAN: garis hujan menyala, semua plakat menunjukkan
    // meteran air penuh, tanah basah gratis.
    baseState(ctx, 8, 9, 24);
    s.seeds = { kangkung: 7, lobak: 5, jagung: 4, cabai: 3, labu: 3 };
    s.harvest = { kangkung: 3, lobak: 0, jagung: 0, cabai: 0, labu: 0 };
    s.totalHarvested = 3; s.totalWatered = 6; s.compost = 2;
    s.orders[3].got = 3;
    plantAt(ctx, 0, 'kangkung', 2, 1.0);
    plantAt(ctx, 1, 'kangkung', 3, 1.0);
    plantAt(ctx, 2, 'lobak', 1, 1.0);
    plantAt(ctx, 3, 'cabai', 1, 1.0);
    plantAt(ctx, 4, 'jagung', 1, 0.9);
    plantAt(ctx, 5, 'labu', 0, 1.0);
    plantAt(ctx, 6, 'cabai', 0, 1.0);
    plantAt(ctx, 7, 'lobak', 2, 1.0);
    plantAt(ctx, 8, 'kangkung', 1, 1.0);
    plantAt(ctx, 9, 'jagung', 0, 0.9);
    plantAt(ctx, 10, 'labu', 1, 1.0);
    plantAt(ctx, 11, 'cabai', 2, 1.0);
    world.setCrates(3);
    game.selectBed(3);
    hud.floater('💧 TANAH BASAH +60%', 3, '', true);
    hud.showBanner('🌧️ HUJAN — TANAH BASAH GRATIS!');
    hud.setMessage('Hujan semalam membasahi semua bedeng — hemat airmu hari ini untuk cabai pusaka.');
  } else if (name === 'kemarau') {
    // Hari 32 — KEMARAU: tanah pucat retak, tanaman layu miring, mata air
    // menyusut, jatah air terpangkas. Tegangan musim di satu frame.
    baseState(ctx, 32, 2, 240);
    s.seeds = { kangkung: 4, lobak: 2, jagung: 1, cabai: 1, labu: 0 };
    s.harvest = { kangkung: 15, lobak: 12, jagung: 9, cabai: 16, labu: 6 };
    s.totalHarvested = 58; s.totalWatered = 88; s.compost = 1;
    s.orders[0].got = 10; s.orders[1].got = 9; s.orders[2].got = 6;
    s.orders[3].got = 15; s.orders[3].done = true;
    s.orders[4].got = 12; s.orders[4].done = true;
    s.orders[5].got = 5;
    plantAt(ctx, 0, 'jagung', 3, 0.15);
    plantAt(ctx, 1, 'cabai', 2, 0.1); fertAt(ctx, 1);
    plantAt(ctx, 2, 'labu', 3, 0.2);
    plantAt(ctx, 3, 'kangkung', 2, 0.0);
    plantAt(ctx, 4, 'jagung', 2, 0.1);
    plantAt(ctx, 5, 'cabai', 3, 0.25);
    plantAt(ctx, 6, 'lobak', 1, 0.0);
    plantAt(ctx, 7, 'labu', 2, 0.15);
    plantAt(ctx, 8, 'kangkung', 3, 0.3);
    plantAt(ctx, 9, 'cabai', 1, 0.05);
    plantAt(ctx, 10, 'jagung', 3, 0.2);
    plantAt(ctx, 11, 'lobak', 2, 0.1);
    world.setCrates(12);
    game.selectBed(1);
    hud.floater('🥀 LAYU — AIR 0%', 3, '', true);
    hud.showBanner('🔥 KEMARAU — AIR TINGGAL 2!');
    hud.setMessage('Mata air menyusut dan tanah retak. Siram cabai pusaka dulu — Bu Lastri kurang 2 lagi.');
  } else if (name === 'judul') {
    // JUDUL — kartu judul di atas teras yang hidup (pola juara: satu frame
    // membuktikan ruang lingkup game dalam strip angka besar 6/5/12/40/3/3,
    // sementara bedeng + plakat + mata air tetap terlihat di belakangnya).
    baseState(ctx, 24, 4, 186);
    s.seeds = { kangkung: 5, lobak: 3, jagung: 2, cabai: 1, labu: 1 };
    s.harvest = { kangkung: 15, lobak: 12, jagung: 8, cabai: 16, labu: 4 };
    s.totalHarvested = 55; s.totalWatered = 74; s.compost = 3;
    s.orders[0].got = 10; s.orders[1].got = 8; s.orders[2].got = 4;
    s.orders[3].got = 15; s.orders[3].done = true;
    s.orders[4].got = 12; s.orders[4].done = true;
    s.orders[5].got = 6; s.orders[5].done = true;
    plantAt(ctx, 0, 'jagung', 3, 0.8);
    plantAt(ctx, 1, 'cabai', 3, 0.9); fertAt(ctx, 1);
    plantAt(ctx, 2, 'labu', 2, 0.7);
    plantAt(ctx, 3, 'kangkung', 3, 1.0);
    plantAt(ctx, 4, 'lobak', 3, 0.9);
    plantAt(ctx, 5, 'cabai', 2, 0.6);
    plantAt(ctx, 6, 'jagung', 1, 0.8);
    plantAt(ctx, 7, 'kangkung', 0, 0.7);
    plantAt(ctx, 8, 'labu', 3, 0.8);
    plantAt(ctx, 9, 'cabai', 1, 0.5);
    plantAt(ctx, 10, 'lobak', 2, 0.9);
    plantAt(ctx, 11, 'jagung', 2, 0.6);
    world.setCrates(12);
    s.screen = 'title';
    hud.showTitle();
    hud.setMessage('Sari, cucu penjaga teras benih terakhir — 40 hari menuju Panen Raya.');
  } else {
    // 'raya' (dan apa pun): Hari 40 — PANEN RAYA, akhir TERAS LESTARI.
    baseState(ctx, 40, 2, 214);
    s.seeds = { kangkung: 4, lobak: 2, jagung: 1, cabai: 0, labu: 0 };
    s.harvest = { kangkung: 15, lobak: 12, jagung: 10, cabai: 18, labu: 8 };
    s.totalHarvested = 63; s.totalWatered = 96; s.brickChoice = 'tolak'; s.compost = 2;
    for (const o of s.orders) { o.got = o.need; o.done = true; }
    plantAt(ctx, 0, 'jagung', 3, 0.6);
    plantAt(ctx, 1, 'cabai', 3, 0.7);
    plantAt(ctx, 2, 'labu', 3, 0.6);
    plantAt(ctx, 3, 'kangkung', 3, 0.8);
    plantAt(ctx, 4, 'jagung', 3, 0.6);
    plantAt(ctx, 5, 'cabai', 3, 0.7);
    plantAt(ctx, 6, 'lobak', 3, 0.8);
    plantAt(ctx, 7, 'labu', 3, 0.6);
    plantAt(ctx, 8, 'kangkung', 2, 0.5);
    plantAt(ctx, 9, 'cabai', 2, 0.6);
    plantAt(ctx, 10, 'jagung', 2, 0.5);
    plantAt(ctx, 11, 'labu', 2, 0.5);
    world.setCrates(12);
    s.ending = 'lestari'; s.screen = 'over';
    hud.showEnding(s);
    hud.setMessage('PANEN RAYA — enam keluarga makan dari terasmu.');
  }
  hud.sync(s, world.beds);
  world.refreshPlaques();
  return { screen: s.screen };
}
