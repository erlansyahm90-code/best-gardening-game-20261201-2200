// hud.js — HUD DOM: kalender musim 40 hari + cuaca hari ini, papan pesanan
// 6 keluarga, inventaris benih + panen, papan harga pasar harian, meteran
// air, stok pupuk kompos, gembor di tangan, spanduk peristiwa besar, dan
// layar judul / pilihan moral / akhir. Semua teks Bahasa Indonesia.
import { CFG, CROPS, CROP_IDS, WEATHERS, priceFor } from './config.js';

const ENDINGS = {
  lestari: { title: 'TERAS LESTARI', text: 'Enam keluarga makan dari terasmu. Gerbang irigasi ditutup, tapi mata air Sari tak pernah kering — Panen Raya tahun ini milikmu.' },
  cukup: { title: 'PANEN CUKUP', text: 'Sebagian pesanan terpenuhi. Teras bertahan melewati kemarau — tahun depan, benih terakhir ini tumbuh lagi.' },
  kering: { title: 'TERAS KERING', text: 'Gerbang irigasi tertutup dan bedeng mengering. Sari menyimpan segenggam benih terakhir… untuk musim hujan berikutnya.' },
};

export class Hud {
  constructor() {
    this.el = {};
    for (const id of ['hud-day', 'hud-calendar', 'hud-water', 'hud-water-bar', 'hud-coins',
      'hud-orders', 'hud-seeds', 'hud-harvest', 'hud-message', 'hud-tool',
      'screen-title', 'screen-choice', 'screen-over', 'over-title', 'over-text',
      'over-stats', 'hud-selected', 'hud-day-label', 'hud-weather', 'hud-market', 'hud-compost']) {
      this.el[id] = document.getElementById(id);
    }
    this.buildCalendar();
    this.floaters = [];   // teks melayang di atas bedeng (panen, siram, pupuk)
    this.floatLayer = document.getElementById('hud-floaters');
  }

  // Teks melayang peristiwa di atas bedeng: "+17 KOIN", "✓ LENGKAP +10",
  // "💧 LEMBAP" — umpan balik angka yang terbaca dari gambar itu sendiri.
  // hold=true membuatnya menetap (adegan poster); selain itu ia naik dan
  // memudar dalam ±1,8 detik. Posisinya dihitung main.js tiap frame.
  floater(text, bedIndex, cls, hold) {
    if (!this.floatLayer) return;
    while (this.floaters.length >= 6) {
      const old = this.floaters.shift();
      old.el.remove();
    }
    const el = document.createElement('div');
    el.className = `floater ${cls || ''}`;
    el.textContent = text;
    this.floatLayer.appendChild(el);
    this.floaters.push({ el, bedIndex, born: performance.now(), hold: !!hold });
  }

  updateFloaters(now, project) {
    this.floaters = this.floaters.filter(f => {
      const age = now - f.born;
      if (!f.hold && age > 1800) { f.el.remove(); return false; }
      const pos = project(f.bedIndex);
      if (pos) {
        f.el.style.left = `${pos.x}%`;
        f.el.style.top = `${pos.y - (f.hold ? 0 : age * 0.004)}%`;
      }
      f.el.style.opacity = f.hold || age < 1400 ? '1' : String(1 - (age - 1400) / 400);
      return true;
    });
  }

  buildCalendar() {
    // 40 sel musim — hari lewat terisi hijau, hari ini menyala emas.
    const cal = this.el['hud-calendar'];
    cal.innerHTML = '';
    for (let d = 1; d <= CFG.totalDays; d++) {
      const cell = document.createElement('span');
      cell.className = 'cal-cell'; cell.textContent = d;
      cell.id = `cal-${d}`;
      // Penanda peristiwa DI strip kalender itu sendiri (pola lapangan:
      // FROST/FAIR terbaca dari stripnya) — hari 20 tawaran bata, hari 40
      // Panen Raya / gerbang irigasi ditutup.
      if (d === CFG.brickOfferDay) cell.title = 'Hari 20 — Tawaran Pak Rojak (pembuat bata)';
      if (d === CFG.totalDays) { cell.classList.add('raya'); cell.title = 'Hari 40 — PANEN RAYA: gerbang irigasi ditutup'; }
      cal.appendChild(cell);
    }
  }

  sync(state, beds) {
    const s = state;
    this.el['hud-day'].textContent = `HARI ${s.day}/40`;
    this.el['hud-day-label'].textContent = s.day <= 10 ? 'Teras Subuh' : s.day <= 25 ? 'Kemarau & Tawaran' : s.day < 40 ? 'Menuju Panen Raya' : 'PANEN RAYA';
    const w = WEATHERS[s.weather];
    this.el['hud-weather'].textContent = `${w.icon} ${w.name} — ${w.note}`;
    this.el['hud-weather'].className = `weather ${s.weather}`;
    for (let d = 1; d <= CFG.totalDays; d++) {
      const cell = document.getElementById(`cal-${d}`);
      if (!cell) continue;
      cell.classList.toggle('past', d < s.day);
      cell.classList.toggle('today', d === s.day);
      cell.classList.toggle('offer', d === CFG.brickOfferDay);
    }
    this.el['hud-water'].textContent = `AIR ${s.water}/${s.waterMax}`;
    this.el['hud-water-bar'].style.width = `${Math.round((s.water / Math.max(1, s.waterMax)) * 100)}%`;
    this.el['hud-coins'].textContent = `🪙 ${s.coins}`;
    // Papan pesanan 6 keluarga.
    this.el['hud-orders'].innerHTML = s.orders.map(o =>
      `<div class="order${o.done ? ' done' : ''}"><span class="order-name">${o.name}</span>` +
      `<span class="order-need">${o.got}/${o.need} ${CROPS[o.crop].name}</span>` +
      `<span class="order-bar"><i style="width:${Math.round((o.got / o.need) * 100)}%"></i></span>` +
      `<span class="order-note">${o.done ? '✓ LENGKAP' : o.note}</span></div>`).join('');
    // Inventaris benih (klik = pilih) + hasil panen.
    this.el['hud-seeds'].innerHTML = CROP_IDS.map(id =>
      `<button class="seed${s.selectedCrop === id ? ' sel' : ''}" data-crop="${id}" title="${CROPS[id].desc}">` +
      `<b>${CROPS[id].name}</b><span>×${s.seeds[id]}</span><em>${CROPS[id].days} hari</em></button>`).join('');
    this.el['hud-harvest'].innerHTML = CROP_IDS.map(id =>
      `<span class="harv"><b>${CROPS[id].name}</b> ×${s.harvest[id]}</span>`).join('') +
      `<span class="harv total">Total panen: ${s.totalHarvested}</span>`;
    // Papan harga pasar hari ini — panen dibayar harga ini, panah = lawan kemarin.
    this.el['hud-market'].innerHTML = CROP_IDS.map(id => {
      const now = priceFor(id, s.day);
      const prev = priceFor(id, Math.max(1, s.day - 1));
      const arrow = now > prev ? '<b class="up">▲</b>' : now < prev ? '<b class="down">▼</b>' : '<b class="flat">▬</b>';
      return `<div class="mrow"><span>${CROPS[id].name}</span><span class="mprice">${arrow} ${now} koin</span></div>`;
    }).join('');
    // Stok pupuk kompos.
    this.el['hud-compost'].innerHTML =
      `<span class="harv"><b>Kompos</b> ×${s.compost}</span><span class="harv">panen +1 • F = tebar ke bedeng</span>`;
    // Bedeng terpilih.
    const b = s.selectedBed >= 0 ? beds[s.selectedBed] : null;
    this.el['hud-selected'].textContent = b
      ? (b.crop ? `Bedeng teras ${b.tier + 1}: ${CROPS[b.crop].name} — tahap ${b.stage + 1}/4${b.stage >= 3 ? ' (MATANG)' : ''}, tanah ${b.moisture >= 0.5 ? 'lembap' : 'kering'}${b.fertilized ? ', ber-pupuk kompos' : ''}` : `Bedeng kosong — teras ${b.tier + 1}`)
      : 'Klik bedeng di teras untuk memilih';
    this.el['hud-tool'].textContent = '🪣 Gembor di tangan Sari — plakat bedeng: tahap • sisa hari • air tanah';
  }

  setMessage(text) { this.el['hud-message'].textContent = text; }
  flash(text, cls) {
    const f = document.getElementById('hud-flash');
    f.textContent = text; f.className = `show ${cls || ''}`;
    setTimeout(() => { f.className = ''; }, 1400);
  }
  // Spanduk peristiwa yang MENETAP (untuk adegan poster / momen besar).
  showBanner(text) {
    const f = document.getElementById('hud-flash');
    f.textContent = text; f.className = 'show hold';
  }
  clearBanner() {
    const f = document.getElementById('hud-flash');
    f.className = ''; f.textContent = '';
  }

  showTitle() {
    this.clearBanner();
    this.el['screen-title'].style.display = 'flex';
    this.el['screen-choice'].style.display = 'none';
    this.el['screen-over'].style.display = 'none';
  }
  showPlay() {
    this.el['screen-title'].style.display = 'none';
    this.el['screen-choice'].style.display = 'none';
    this.el['screen-over'].style.display = 'none';
  }
  showChoice() {
    this.el['screen-choice'].style.display = 'flex';
  }
  hideChoice() {
    this.el['screen-choice'].style.display = 'none';
  }
  showEnding(state) {
    const e = ENDINGS[state.ending];
    const done = state.orders.filter(o => o.done).length;
    this.el['over-title'].textContent = e.title;
    this.el['over-text'].textContent = e.text;
    this.el['over-stats'].innerHTML =
      `Pesanan terpenuhi: <b>${done}/6 keluarga</b> &nbsp;•&nbsp; Total panen: <b>${state.totalHarvested}</b>` +
      ` &nbsp;•&nbsp; Koin: <b>${state.coins}</b> &nbsp;•&nbsp; Air disiram: <b>${state.totalWatered} bedeng</b>` +
      ` &nbsp;•&nbsp; Tawaran bata: <b>${state.brickChoice === 'terima' ? 'diterima' : state.brickChoice === 'tolak' ? 'ditolak' : '—'}</b>`;
    this.el['screen-over'].style.display = 'flex';
  }
}
