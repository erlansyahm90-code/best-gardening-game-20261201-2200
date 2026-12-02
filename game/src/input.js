// input.js — Keyboard + pointer. Klik bedeng = pilih; klik lagi dengan
// benih terpilih = tanam (kosong) / siram (tumbuh) / panen (matang).
// Tombol: 1–5 benih, Spasi siram, H panen, Enter tidur/mulai, R ulang.
export class Input {
  constructor(game, canvas, pickBed) {
    this.game = game; this.canvas = canvas; this.pickBed = pickBed;
    window.addEventListener('keydown', (e) => this.onKey(e));
    canvas.addEventListener('pointerdown', (e) => this.onPointer(e));
    document.getElementById('btn-plant').addEventListener('click', () => game.plant());
    document.getElementById('btn-water').addEventListener('click', () => game.water());
    document.getElementById('btn-harvest').addEventListener('click', () => game.harvest());
    document.getElementById('btn-compost').addEventListener('click', () => game.applyCompost());
    document.getElementById('btn-sleep').addEventListener('click', () => game.sleep());
    document.getElementById('btn-start').addEventListener('click', () => game.start());
    document.getElementById('btn-restart').addEventListener('click', () => game.restart());
    document.getElementById('hud-seeds').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-crop]');
      if (chip) game.selectCrop(chip.dataset.crop);
    });
  }

  onKey(e) {
    const g = this.game; const s = g.state;
    if (e.key === 'Enter') {
      if (s.screen === 'title') { g.start(); return; }
      if (s.screen === 'over') { g.restart(); return; }
      if (s.screen === 'play') { g.sleep(); return; }
    }
    if (s.screen !== 'play') return;
    if (e.key >= '1' && e.key <= '5') {
      const ids = ['kangkung', 'lobak', 'jagung', 'cabai', 'labu'];
      g.selectCrop(ids[Number(e.key) - 1]); return;
    }
    if (e.key === ' ') { e.preventDefault(); g.water(); return; }
    if (e.key === 'h' || e.key === 'H') { g.harvest(); return; }
    if (e.key === 'f' || e.key === 'F') { g.applyCompost(); return; }
    if (e.key === 'p' || e.key === 'P') { g.plant(); return; }
    if (e.key === 'r' || e.key === 'R') { g.restart(); return; }
  }

  onPointer(e) {
    const g = this.game;
    if (g.state.screen !== 'play') return;
    const bedIndex = this.pickBed(e.clientX, e.clientY);
    if (bedIndex < 0) return;
    const b = g.bed(bedIndex);
    // Klik bedeng yang sudah dipilih = aksi langsung; klik baru = pilih dulu.
    if (g.state.selectedBed === bedIndex) {
      if (!b.crop) g.plant();
      else if (b.stage >= 3) g.harvest();
      else g.water();
    } else {
      g.selectBed(bedIndex);
    }
  }
}
