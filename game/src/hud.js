// hud.js — HUD DOM: kalender musim 40 hari, papan pesanan 6 keluarga,
// inventaris benih + panen, meteran air, gembor di tangan, layar judul /
// pilihan moral / akhir. Semua teks Bahasa Indonesia, padat tapi rapi.
import { CFG, CROPS, CROP_IDS, waterQuota } from './config.js';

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
      'over-stats', 'hud-selected', 'hud-day-label']) {
      this.el[id] = document.getElementById(id);
    }
    this.buildCalendar();
  }

  buildCalendar() {
    // 40 sel musim — hari lewat terisi hijau, hari ini menyala emas.
    const cal = this.el['hud-calendar'];
    cal.innerHTML = '';
    for (let d = 1; d <= CFG.totalDays; d++) {
      const cell = document.createElement('span');
      cell.className = 'cal-cell'; cell.textContent = d;
      cell.id = `cal-${d}`;
      cal.appendChild(cell);
    }
  }

  sync(state, beds) {
    const s = state;
    this.el['hud-day'].textContent = `HARI ${s.day}/40`;
    this.el['hud-day-label'].textContent = s.day <= 10 ? 'Teras Subuh' : s.day <= 25 ? 'Kemarau & Tawaran' : s.day < 40 ? 'Menuju Panen Raya' : 'PANEN RAYA';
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
    // Bedeng terpilih.
    const b = s.selectedBed >= 0 ? beds[s.selectedBed] : null;
    this.el['hud-selected'].textContent = b
      ? (b.crop ? `Bedeng teras ${b.tier + 1}: ${CROPS[b.crop].name} — tahap ${b.stage + 1}/4${b.stage >= 3 ? ' (MATANG)' : ''}, tanah ${b.moisture >= 0.5 ? 'lembap' : 'kering'}` : `Bedeng kosong — teras ${b.tier + 1}`)
      : 'Klik bedeng di teras untuk memilih';
    this.el['hud-tool'].textContent = '🪣 Gembor di tangan Sari — klik bedeng: tanam / siram / panen';
  }

  setMessage(text) { this.el['hud-message'].textContent = text; }
  flash(text, cls) {
    const f = document.getElementById('hud-flash');
    f.textContent = text; f.className = `show ${cls || ''}`;
    setTimeout(() => { f.className = ''; }, 1400);
  }

  showTitle() {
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
