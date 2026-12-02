// config.js — Semua angka penyeimbang + data dunia BENIH TERAKHIR.
// Satu-satunya tempat angka game tinggal: tanaman, pesanan, air, koin,
// cuaca harian, harga pasar, dan pupuk kompos.
export const CFG = {
  totalDays: 40,
  bedsPerTier: 4,
  tiers: 3,
  // Jatah air harian menyusut tiap hari: hari 1 = 12, hari 40 = 2.
  waterStart: 12,
  waterEnd: 2,
  waterPerBed: 1,
  moisturePerWater: 1.0,      // siram penuh = tanah basah
  moistureDecay: 0.5,         // kelembapan hilang tiap malam
  moistureNeeded: 0.5,        // di bawah ini tanaman tidak tumbuh semalam
  startCoins: 10,
  brickOfferDay: 20,          // hari tawaran pembuat bata (pilihan moral)
  brickOfferCoins: 30,
  brickOfferWater: 4,
  // Pupuk kompos: tiap panen menghasilkan 1 kompos; bedeng ber-kompos
  // menua +1 hari ekstra tiap malam (tumbuh dua kali lebih cepat).
  compostStart: 1,
  compostPerHarvest: 1,
  // Cuaca: kemarau memangkas jatah air dan mempercepat tanah mengering;
  // hujan membasahi semua bedeng gratis di malam hari.
  droughtQuotaCut: 2,
  droughtDecayMul: 1.5,
  rainMoisture: 0.6,
};

// Tanaman: panen pada jadwal berbeda — cepat vs pusaka lambat.
// stageDays = hari tumbuh per tahap (4 tahap: kecambah, muda, tumbuh, matang).
export const CROPS = {
  kangkung: { name: 'Kangkung', days: 3,  price: 3,  seedStart: 8, color: 0x2fae4e, fruit: 0x7be495, key: '1', desc: 'Cepat — 3 hari' },
  lobak:    { name: 'Lobak',    days: 5,  price: 5,  seedStart: 6, color: 0x8fce5e, fruit: 0xf2ead8, key: '2', desc: 'Cepat — 5 hari' },
  jagung:   { name: 'Jagung Manis', days: 10, price: 9, seedStart: 5, color: 0xf2c230, fruit: 0xffd94d, key: '3', desc: 'Tengah — 10 hari' },
  cabai:    { name: 'Cabai Rawit', days: 14, price: 12, seedStart: 4, color: 0xd92b1f, fruit: 0xff4a3d, key: '4', desc: 'Pusaka — 14 hari' },
  labu:     { name: 'Labu',     days: 18, price: 18, seedStart: 3, color: 0xe07b1f, fruit: 0xff9a2e, key: '5', desc: 'Pusaka — 18 hari' },
};
export const CROP_IDS = ['kangkung', 'lobak', 'jagung', 'cabai', 'labu'];

// Pesanan 6 keluarga bernama — papan pesanan Panen Raya.
export const ORDERS = [
  { id: 'lastri', name: 'Bu Lastri',  crop: 'cabai',   need: 12, note: 'sambal hajatan' },
  { id: 'darto',  name: 'Pak Darto',  crop: 'jagung',  need: 10, note: 'bakaran malam raya' },
  { id: 'suro',   name: 'Mbah Suro',  crop: 'labu',    need: 8,  note: 'kolak Panen Raya' },
  { id: 'ratna',  name: 'Bu Ratna',   crop: 'kangkung', need: 15, note: 'tumis warung' },
  { id: 'ujang',  name: 'Kang Ujang', crop: 'lobak',   need: 12, note: 'acar keluarga' },
  { id: 'wulan',  name: 'Neng Wulan', crop: 'cabai',   need: 6,  note: 'sambal dagang' },
];

// Jatah air hari ke-d (menyusut linear dari waterStart ke waterEnd).
export function waterQuota(day) {
  const t = (day - 1) / (CFG.totalDays - 1);
  return Math.max(CFG.waterEnd, Math.round(CFG.waterStart + (CFG.waterEnd - CFG.waterStart) * t));
}

// Cuaca hari ke-d — deterministik dari nomor hari (tanpa acak):
// pola 9 hari berulang: 2 hari hujan, 2 hari kemarau, 5 hari cerah.
// Hari 1+8 hujan (awal basah, tanah gratis lembap), hari 20 cerah
// (tawaran bata tidak tercampur cuaca), hari 24 cerah, hari 40 cerah.
export function weatherFor(day) {
  const h = (day * 13 + 5) % 9;
  if (h <= 1) return 'hujan';
  if (h >= 7) return 'kemarau';
  return 'cerah';
}

export const WEATHERS = {
  cerah:   { name: 'Cerah',   icon: '☀️', note: 'hari biasa di teras' },
  hujan:   { name: 'Hujan',   icon: '🌧️', note: 'tanah basah gratis semalam' },
  kemarau: { name: 'Kemarau', icon: '🔥', note: 'air −2, tanah cepat kering' },
};

// Jatah air efektif hari ke-d sesudah potongan kemarau.
export function waterQuotaFor(day) {
  const q = waterQuota(day);
  return weatherFor(day) === 'kemarau' ? Math.max(1, q - CFG.droughtQuotaCut) : q;
}

// Harga pasar tanaman hari ke-d — gelombang deterministik per tanaman:
// panen di hari harga naik membayar lebih dari harga dasar config.
export function priceFor(cropId, day) {
  const idx = CROP_IDS.indexOf(cropId);
  const wave = 1 + 0.45 * Math.sin(day * 0.9 + idx * 1.7);
  return Math.max(1, Math.round(CROPS[cropId].price * wave));
}

// Palet: hijau tropis + terakota + batu vulkanik (bukan pastel generik).
export const PALETTE = {
  leafDeep: 0x1d6b2f, leaf: 0x2fae4e, leafLight: 0x7be495,
  soilDry: 0x8a5a33, soilWet: 0x4a2c14, soilBed: 0x6b4423,
  terracotta: 0xc65a2e, terracottaDark: 0x9c3f1c,
  stone: 0x5a5a60, stoneDark: 0x3a3a40, lava: 0x3d2b26,
  spring: 0x2fa8c9, sky: 0x9fd8e8, sun: 0xffe9a8,
  gold: 0xffd23d, coin: 0xffc93d,
};
