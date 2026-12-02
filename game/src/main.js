// main.js — Loop utama: renderer Three.js, kamera teras, raycast pilih bedeng,
// adegan screenshot (?shot=), dan status untuk playtest headless.
import { THREE } from './three-shim.js';
import { World } from './world.js';
import { Game } from './state.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
// Kamera tetap: dari depan-atas, ketiga tingkat teras + Sari + gunung masuk frame.
camera.position.set(0, 13.5, 17.5);
camera.lookAt(0, 0.8, -2.5);

const world = new World(scene);
const hud = new Hud();
const audio = new Audio();
const game = new Game(world, hud, audio);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function pickBed(clientX, clientY) {
  pointer.x = (clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(world.beds.map(b => b.group), true);
  if (!hits.length) return -1;
  let obj = hits[0].object;
  while (obj && !world.beds.some(b => b.group === obj)) obj = obj.parent;
  return world.beds.findIndex(b => b.group === obj);
}

new Input(game, canvas, pickBed);

// Tombol pilihan moral (pembuat bata, hari ke-20).
document.getElementById('choice-yes').addEventListener('click', () => game.brickAnswer(true));
document.getElementById('choice-no').addEventListener('click', () => game.brickAnswer(false));

function resize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);

hud.showTitle();
hud.sync(game.state, world.beds);

// Adegan screenshot deterministik: ?shot=cover|siram|panen|raya&seed=1
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
if (shotName) {
  stageShot(shotName, Number(params.get('seed') || 1), { game, hud, world });
  document.getElementById('status').textContent =
    `BENIH TERAKHIR — shot ${shotName}, hari ${game.state.day}/40, layar ${game.state.screen}`;
} else {
  document.getElementById('status').textContent =
    'BENIH TERAKHIR: 40 Hari Menuju Panen Raya — Sari menjaga teras benih terakhir.';
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  world.tick(dt, now / 1000);
  // Teks melayang mengikuti bedengnya di layar (proyeksi dunia → persen).
  hud.updateFloaters(now, (bedIndex) => {
    const b = world.beds[bedIndex];
    if (!b) return null;
    const v = new THREE.Vector3(b.group.position.x, b.group.position.y + 3.7, b.group.position.z).project(camera);
    return { x: (v.x * 0.5 + 0.5) * 100, y: (-v.y * 0.5 + 0.5) * 100 };
  });
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Untuk playtest headless + shots.py (state dibaca lewat getter supaya
// restart() yang mengganti objek state tetap terbaca benar).
window.__benih = { game, world, hud, get state() { return game.state; } };
