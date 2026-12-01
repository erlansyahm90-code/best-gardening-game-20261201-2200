// audio.js — Suara sintetis WebAudio (nol file, nol jaringan).
// Nada pendek: tanam (plok), siram (gemericik turun), panen (ding),
// tidur (nada malam), akhir (arpeggio).
export class Audio {
  constructor() { this.ctx = null; }
  ensure() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* tanpa suara */ } }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, dur, type = 'sine', vol = 0.08, when = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  blip(kind) {
    this.ensure(); if (!this.ctx) return;
    if (kind === 'plant') { this.tone(320, 0.12, 'triangle', 0.1); this.tone(180, 0.15, 'sine', 0.08, 0.05); }
    else if (kind === 'water') { for (let i = 0; i < 5; i++) this.tone(900 - i * 120, 0.08, 'sine', 0.05, i * 0.06); }
    else if (kind === 'harvest') { this.tone(660, 0.12, 'sine', 0.09); this.tone(880, 0.18, 'sine', 0.09, 0.09); }
    else if (kind === 'sleep') { this.tone(440, 0.3, 'sine', 0.06); this.tone(330, 0.4, 'sine', 0.06, 0.2); }
    else if (kind === 'ending') { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.08, i * 0.15)); }
  }
}
