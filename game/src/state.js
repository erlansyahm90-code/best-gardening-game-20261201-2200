// state.js — Logika musim: hari, air, benih, panen, pesanan, pilihan moral, akhir.
// Satu-satunya tempat aturan main tinggal; world.js hanya menampilkan,
// hud.js hanya membaca. Semua angka dari config.js.
import { CFG, CROPS, CROP_IDS, ORDERS, waterQuota } from './config.js';

export function freshState() {
  const seeds = {};
  const harvest = {};
  for (const id of CROP_IDS) { seeds[id] = CROPS[id].seedStart; harvest[id] = 0; }
  return {
    screen: 'title',        // title | play | choice | over
    day: 1,
    water: waterQuota(1),
    waterMax: waterQuota(1),
    coins: CFG.startCoins,
    seeds, harvest,
    orders: ORDERS.map(o => ({ ...o, got: 0, done: false })),
    selectedCrop: 'kangkung',
    selectedBed: -1,
    brickChoice: null,      // 'terima' | 'tolak' | null
    brickAsked: false,
    ending: null,           // 'lestari' | 'cukup' | 'kering'
    message: 'Selamat pagi, Sari. Teras menunggu tanganmu.',
    totalHarvested: 0,
    totalWatered: 0,
  };
}

// Tahap tumbuh bedeng dari umur (hari) — 4 tahap, matang TEPAT di hari ke-days:
// umur 0 = kecambah, lalu tahap 1, tahap 2, matang saat umur == days.
export function stageFor(cropId, age) {
  const days = CROPS[cropId].days;
  if (age <= 0) return 0;
  if (age >= days) return 3;
  return 1 + Math.floor(((age - 1) / (days - 1)) * 2);
}

export class Game {
  constructor(world, hud, audio) {
    this.world = world; this.hud = hud; this.audio = audio;
    this.state = freshState();
    this.onBed = null; // callback saat bedeng dipilih (untuk kamera/HUD)
  }

  bed(i) { return this.world.beds[i]; }

  selectBed(i) {
    this.state.selectedBed = i;
    this.world.selectBed(i >= 0 ? this.bed(i) : null);
    const b = i >= 0 ? this.bed(i) : null;
    if (!b) { this.hud.setMessage('Pilih bedeng untuk ditanam atau disiram.'); return; }
    if (b.crop) {
      this.hud.setMessage(b.stage >= 3
        ? `${CROPS[b.crop].name} sudah MATANG — tekan H / tombol Panen.`
        : `${CROPS[b.crop].name} tahap ${b.stage + 1}/4, umur ${b.age} hari, tanah ${b.moisture >= 0.5 ? 'lembap' : 'kering'}.`);
    } else {
      this.hud.setMessage(`Bedeng kosong (teras ${b.tier + 1}). Pilih benih, lalu Tanam.`);
    }
    this.hud.sync(this.state, this.world.beds);
  }

  selectCrop(id) {
    this.state.selectedCrop = id;
    this.hud.setMessage(`Benih ${CROPS[id].name} dipilih — ${CROPS[id].desc}. Klik bedeng kosong untuk menanam.`);
    this.hud.sync(this.state, this.world.beds);
  }

  plant() {
    const s = this.state; const i = s.selectedBed;
    if (i < 0) { this.hud.setMessage('Pilih dulu bedeng yang mau ditanam.'); return false; }
    const b = this.bed(i);
    if (b.crop) { this.hud.setMessage('Bedeng ini sudah ditanami.'); return false; }
    const crop = s.selectedCrop;
    if (s.seeds[crop] <= 0) { this.hud.setMessage(`Benih ${CROPS[crop].name} habis! Panen dulu untuk koin, lalu beli benih di pasar (otomatis tiap pagi).`); return false; }
    s.seeds[crop]--;
    this.world.plantBed(b, crop);
    this.audio.blip('plant');
    this.hud.setMessage(`${CROPS[crop].name} ditanam di teras ${b.tier + 1} — panen ${CROPS[crop].days} hari lagi bila rajin disiram.`);
    this.hud.sync(s, this.world.beds);
    return true;
  }

  water() {
    const s = this.state; const i = s.selectedBed;
    if (i < 0) { this.hud.setMessage('Pilih dulu bedeng yang mau disiram.'); return false; }
    const b = this.bed(i);
    if (!b.crop) { this.hud.setMessage('Bedeng kosong — tanam dulu, baru disiram.'); return false; }
    if (s.water < CFG.waterPerBed) { this.hud.setMessage('Jatah air hari ini HABIS. Tidur dan ambil air lagi besok pagi.'); return false; }
    if (b.moisture >= 0.99) { this.hud.setMessage('Tanah bedeng ini sudah basah kuyup.'); return false; }
    s.water -= CFG.waterPerBed; s.totalWatered++;
    this.world.waterBed(b);
    this.audio.blip('water');
    this.hud.setMessage(`Disiram! Tanah ${CROPS[b.crop].name} lembap sampai besok. Air tersisa ${s.water}/${s.waterMax}.`);
    this.hud.sync(s, this.world.beds);
    return true;
  }

  harvest() {
    const s = this.state; const i = s.selectedBed;
    if (i < 0) { this.hud.setMessage('Pilih dulu bedeng yang mau dipanen.'); return false; }
    const b = this.bed(i);
    if (!b.crop) { this.hud.setMessage('Bedeng ini kosong — tidak ada yang dipanen.'); return false; }
    if (b.stage < 3) { this.hud.setMessage(`${CROPS[b.crop].name} belum matang (tahap ${b.stage + 1}/4). Siram dan tunggu.`); return false; }
    const crop = b.crop;
    s.harvest[crop]++; s.totalHarvested++;
    s.coins += CROPS[crop].price;
    // Pesanan terpenuhi otomatis dari hasil panen.
    let orderNote = '';
    for (const o of s.orders) {
      if (o.crop === crop && !o.done) {
        o.got++;
        if (o.got >= o.need) { o.done = true; s.coins += 10; orderNote = ` Pesanan ${o.name} LENGKAP! Bonus +10 koin.`; }
        break;
      }
    }
    this.world.clearBed(b);
    this.audio.blip('harvest');
    this.hud.setMessage(`Panen ${CROPS[crop].name}! +${CROPS[crop].price} koin.${orderNote}`);
    this.hud.sync(s, this.world.beds);
    return true;
  }

  // Tidur: kelembapan terbawa ke besok, tanaman tumbuh bila tanah lembap,
  // kalender maju, jatah air baru (menyusut), benih pasar datang tiap pagi.
  sleep() {
    const s = this.state;
    if (s.screen !== 'play') return;
    // Pertumbuhan semalam.
    let grew = 0;
    for (const b of this.world.beds) {
      if (!b.crop) { b.moisture = Math.max(0, b.moisture - CFG.moistureDecay); this.world.setSoilColor(b); continue; }
      if (b.moisture >= CFG.moistureNeeded && b.stage < 3) {
        b.age++;
        const ns = stageFor(b.crop, b.age);
        if (ns !== b.stage) { this.world.growBed(b, ns); grew++; }
      }
      b.moisture = Math.max(0, b.moisture - CFG.moistureDecay);
      this.world.setSoilColor(b);
    }
    if (s.day >= CFG.totalDays) { this.finish(); return; }
    s.day++;
    s.waterMax = waterQuota(s.day);
    s.water = s.waterMax;
    // Pasar pagi: 1 benih tiap jenis datang (tetangga menitipkan).
    for (const id of CROP_IDS) s.seeds[id] += 1;
    s.selectedBed = -1; this.world.selectBed(null);
    this.audio.blip('sleep');
    this.hud.setMessage(grew > 0
      ? `Hari ${s.day}. ${grew} tanaman tumbuh semalam. Air pagi ini ${s.water} — mata air makin surut.`
      : `Hari ${s.day}. Tak ada yang tumbuh — tanah kemarin kering. Air pagi ini ${s.water}.`);
    // Pilihan moral tengah musim.
    if (s.day === CFG.brickOfferDay && !s.brickAsked) {
      s.brickAsked = true; s.screen = 'choice';
      this.hud.showChoice();
    }
    this.hud.sync(s, this.world.beds);
  }

  // Pilihan moral: pembuat bata membeli air kita.
  brickAnswer(accept) {
    const s = this.state;
    s.brickChoice = accept ? 'terima' : 'tolak';
    if (accept) {
      s.coins += CFG.brickOfferCoins;
      s.water = Math.max(0, s.water - CFG.brickOfferWater);
      this.hud.setMessage(`Pak Rojak membayar ${CFG.brickOfferCoins} koin — tapi air hari ini tinggal ${s.water}. Teras yang haus, atau kantong yang penuh?`);
    } else {
      this.hud.setMessage('Sari menolak. Air ini untuk teras — dan untuk enam keluarga yang menunggu panen.');
    }
    s.screen = 'play';
    this.hud.hideChoice();
    this.hud.sync(s, this.world.beds);
  }

  finish() {
    const s = this.state;
    const done = s.orders.filter(o => o.done).length;
    s.ending = done >= 6 ? 'lestari' : done >= 3 ? 'cukup' : 'kering';
    s.screen = 'over';
    this.audio.blip('ending');
    this.hud.showEnding(s);
  }

  start() {
    this.state.screen = 'play';
    this.hud.showPlay();
    this.hud.sync(this.state, this.world.beds);
    this.hud.setMessage('Hari 1 — Teras Subuh. Tanam kangkung cepat atau cabai pusaka? Mata air surut tiap hari.');
  }

  restart() {
    this.state = freshState();
    for (const b of this.world.beds) { this.world.clearBed(b); b.moisture = 0.4; this.world.setSoilColor(b); }
    this.world.selectBed(null);
    this.hud.showTitle();
    this.hud.sync(this.state, this.world.beds);
  }
}
