// shots.js — Adegan screenshot deterministik (?shot=cover|siram|panen|raya).
// BUKAN komposit: tiap adegan menata dunia nyata game (bedeng, HUD, pesan
// yang sama dengan yang dimainkan) lalu membekukannya untuk ditangkap headless.
import { CROPS, waterQuota } from './config.js';

function plantAt(ctx, bedIndex, cropId, stage, moisture) {
  const bed = ctx.world.beds[bedIndex];
  ctx.world.plantBed(bed, cropId);
  bed.age = stage === 3 ? CROPS[cropId].days : Math.max(1, Math.round((stage / 3) * CROPS[cropId].days));
  if (stage > 0) ctx.world.growBed(bed, stage);
  bed.moisture = moisture; ctx.world.setSoilColor(bed);
}

function clearAll(ctx) {
  for (const b of ctx.world.beds) { ctx.world.clearBed(b); b.moisture = 0.4; ctx.world.setSoilColor(b); }
  ctx.world.selectBed(null);
  ctx.game.state.selectedBed = -1;
}

function baseState(ctx, day, water, coins) {
  const s = ctx.game.state;
  s.screen = 'play'; s.day = day; s.water = water; s.waterMax = waterQuota(day); s.coins = coins;
  ctx.hud.showPlay();
}

export function stageShot(name, seed, ctx) {
  const { game, hud, world } = ctx;
  const s = game.state;
  clearAll(ctx);
  // Reset inventaris ke angka dasar adegan.
  for (const id of Object.keys(s.seeds)) { s.seeds[id] = 0; s.harvest[id] = 0; }
  for (const o of s.orders) { o.got = 0; o.done = false; }
  s.totalHarvested = 0; s.totalWatered = 0; s.brickChoice = null;

  if (name === 'cover') {
    // Hari 12, teras hidup: semua tahap tumbuh terlihat sekaligus.
    baseState(ctx, 12, 7, 58);
    s.seeds = { kangkung: 6, lobak: 4, jagung: 3, cabai: 2, labu: 2 };
    s.harvest = { kangkung: 9, lobak: 4, jagung: 2, cabai: 0, labu: 0 };
    s.totalHarvested = 15;
    s.orders[0].got = 4; s.orders[1].got = 2; s.orders[3].got = 9; s.orders[4].got = 4;
    plantAt(ctx, 0, 'kangkung', 3, 0.9);   // matang — cincin emas
    plantAt(ctx, 1, 'kangkung', 1, 0.6);
    plantAt(ctx, 2, 'lobak', 2, 1.0);
    plantAt(ctx, 3, 'cabai', 1, 0.5);
    plantAt(ctx, 4, 'jagung', 2, 0.9);
    plantAt(ctx, 5, 'labu', 1, 0.4);
    plantAt(ctx, 6, 'cabai', 2, 0.8);
    plantAt(ctx, 7, 'lobak', 3, 1.0);     // matang
    plantAt(ctx, 8, 'kangkung', 0, 0.7);
    plantAt(ctx, 9, 'jagung', 1, 0.6);
    plantAt(ctx, 10, 'labu', 2, 0.9);
    plantAt(ctx, 11, 'cabai', 0, 0.5);
    game.selectBed(0);
    hud.setMessage('Kangkung MATANG — tekan H / tombol Panen. Sari memegang gembor, air 7/9.');
  } else if (name === 'siram') {
    // Hari 6, pagi: Sari menyiram bedeng cabai muda — tanah basah menggelap.
    baseState(ctx, 6, 9, 24);
    s.seeds = { kangkung: 7, lobak: 5, jagung: 4, cabai: 3, labu: 3 };
    s.harvest = { kangkung: 3, lobak: 0, jagung: 0, cabai: 0, labu: 0 };
    s.totalHarvested = 3; s.totalWatered = 8;
    s.orders[3].got = 3;
    plantAt(ctx, 0, 'kangkung', 2, 1.0);
    plantAt(ctx, 1, 'kangkung', 3, 1.0);
    plantAt(ctx, 2, 'lobak', 1, 0.9);
    plantAt(ctx, 3, 'cabai', 1, 1.0);
    plantAt(ctx, 4, 'jagung', 1, 0.7);
    plantAt(ctx, 5, 'labu', 0, 0.6);
    plantAt(ctx, 6, 'cabai', 0, 0.8);
    world.waterBed(world.beds[3]);         // percikan air di atas bedeng cabai
    game.selectBed(3);
    hud.setMessage('Disiram! Tanah cabai lembap sampai besok. Air tersisa 9/11.');
  } else if (name === 'panen') {
    // Hari 26, panen besar: jagung + cabai + labu matang serentak.
    baseState(ctx, 26, 4, 132);
    s.seeds = { kangkung: 5, lobak: 3, jagung: 2, cabai: 1, labu: 1 };
    s.harvest = { kangkung: 15, lobak: 12, jagung: 8, cabai: 10, labu: 4 };
    s.totalHarvested = 49; s.totalWatered = 61;
    s.orders[0].got = 10; s.orders[1].got = 8; s.orders[2].got = 4;
    s.orders[3].got = 15; s.orders[3].done = true;
    s.orders[4].got = 12; s.orders[4].done = true; s.orders[5].got = 6; s.orders[5].done = true;
    plantAt(ctx, 0, 'jagung', 3, 0.8);
    plantAt(ctx, 1, 'cabai', 3, 0.9);
    plantAt(ctx, 2, 'labu', 3, 0.7);
    plantAt(ctx, 3, 'kangkung', 2, 0.6);
    plantAt(ctx, 4, 'jagung', 3, 1.0);
    plantAt(ctx, 5, 'cabai', 2, 0.5);
    plantAt(ctx, 6, 'lobak', 3, 0.9);
    plantAt(ctx, 7, 'labu', 2, 0.4);
    plantAt(ctx, 8, 'kangkung', 3, 1.0);
    plantAt(ctx, 9, 'cabai', 3, 0.8);
    plantAt(ctx, 10, 'jagung', 2, 0.6);
    plantAt(ctx, 11, 'lobak', 1, 0.5);
    game.selectBed(1);
    hud.setMessage('Panen besar! Cabai rawit MATANG — pesanan Bu Lastri 10/12.');
  } else {
    // 'raya' (dan apa pun): Hari 40 — PANEN RAYA, akhir TERAS LESTARI.
    baseState(ctx, 40, 2, 214);
    s.seeds = { kangkung: 4, lobak: 2, jagung: 1, cabai: 0, labu: 0 };
    s.harvest = { kangkung: 15, lobak: 12, jagung: 10, cabai: 18, labu: 8 };
    s.totalHarvested = 63; s.totalWatered = 96; s.brickChoice = 'tolak';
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
    s.ending = 'lestari'; s.screen = 'over';
    hud.showEnding(s);
    hud.setMessage('PANEN RAYA — enam keluarga makan dari terasmu.');
  }
  hud.sync(s, world.beds);
  return { screen: s.screen };
}
