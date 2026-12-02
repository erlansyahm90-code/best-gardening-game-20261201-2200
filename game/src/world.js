// world.js — Dunia 3D: terasering 3 tingkat di lereng vulkanik, mata air
// yang menyusut, saluran irigasi, warung pasar dengan peti panen, dan Sari
// dengan gembor di tangan. Bedeng adalah pahlawan frame — tiap bedeng
// ber-tanaman memakai PLAKAT melayang yang menulis nama tanaman, pip tahap,
// sisa hari panen, dan meteran air tanah, supaya keadaan sistem terbaca
// dari gambarnya sendiri tanpa membuka panel.
import { THREE } from './three-shim.js';
import { CFG, CROPS, PALETTE } from './config.js';
import { buildPlant } from './plants.js';

function mat(color) {
  return new THREE.MeshLambertMaterial({ color });
}
function box(w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z); return m;
}
function hexCss(color) {
  return '#' + color.toString(16).padStart(6, '0');
}

// Papan nama bertekstur kanvas — sistem bernama ditulis DI DALAM adegan
// (pola juara: setiap sistem terbaca dari gambarnya sendiri, bukan panel).
// Mengembalikan {canvas, tex, draw} — draw(ctx2d, W, H) menggambar ulang.
function makeSign(w = 256, h = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const tex = new THREE.CanvasTexture(canvas);
  return { canvas, tex, draw(fn) { fn(canvas.getContext('2d'), w, h); tex.needsUpdate = true; } };
}
function signBoard(sign, w, h) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: sign.tex, transparent: true }));
  return m;
}

export class World {
  constructor(scene) {
    this.scene = scene;
    this.beds = [];          // {group, soil, plantGroup, plaque, tier, index, ...}
    this.waterDrops = [];    // partikel siram sesaat
    this.rainDrops = [];     // partikel hujan (cuaca hujan)
    this.sari = null;
    this.can = null;
    this.weather = 'cerah';
    this.buildSky();
    this.buildGround();
    this.buildTerraces();
    this.buildSpring();
    this.buildGate();
    this.buildChannel();
    this.buildStall();
    this.buildVolcano();
    this.buildSari();
    this.buildRain();
  }

  buildSky() {
    this.scene.background = new THREE.Color(PALETTE.sky);
    this.scene.fog = new THREE.Fog(PALETTE.sky, 38, 70);
    this.sunLight = new THREE.DirectionalLight(0xfff2c0, 1.15);
    this.sunLight.position.set(12, 20, 10); this.scene.add(this.sunLight);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    // Matahari pagi.
    const sunBall = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 10),
      new THREE.MeshBasicMaterial({ color: PALETTE.sun }));
    sunBall.position.set(-18, 16, -30); this.scene.add(sunBall);
    this.sunBall = sunBall;
    // Awan gembung.
    for (const [x, y, z, s] of [[-10, 14, -28, 2.2], [6, 16, -32, 2.8], [14, 13, -26, 1.8]]) {
      const cloud = new THREE.Group();
      for (const [dx, dy, dz, r] of [[0, 0, 0, 1], [1.1, 0.1, 0, 0.75], [-1.1, 0.05, 0.1, 0.7]]) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6),
          new THREE.MeshLambertMaterial({ color: 0xffffff }));
        puff.position.set(dx, dy, dz); puff.scale.y = 0.55; cloud.add(puff);
      }
      cloud.position.set(x, y, z); cloud.scale.setScalar(s); this.scene.add(cloud);
    }
  }

  buildGround() {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 70),
      mat(0x4c8a3f));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.55, -6);
    this.scene.add(ground);
    // Jalan tanah di depan teras.
    const path = box(16, 0.08, 3.4, 0x9a7a4a, 0, -0.5, 6.4);
    this.scene.add(path);
  }

  buildTerraces() {
    // 3 tingkat teras: depan (z=2.5), tengah (z=-1.5), belakang (z=-5.5),
    // tiap tingkat naik 1.1 dan mundur — bedeng 4 per tingkat.
    const tierZ = [2.5, -1.5, -5.5];
    const tierY = [0, 1.1, 2.2];
    for (let t = 0; t < CFG.tiers; t++) {
      const z = tierZ[t], y = tierY[t];
      // Dinding batu vulkanik + lantai teras terakota.
      this.scene.add(box(15.5, 1.1, 0.5, PALETTE.stoneDark, 0, y - 0.05, z + 1.9));
      const floor = box(15.5, 0.35, 3.6, PALETTE.terracotta, 0, y - 0.18, z);
      this.scene.add(floor);
      const floorTop = box(15.5, 0.1, 3.6, 0xb56a35, 0, y + 0.02, z);
      this.scene.add(floorTop);
      for (let i = 0; i < CFG.bedsPerTier; i++) {
        const x = -5.4 + i * 3.6;
        this.addBed(x, y + 0.1, z, t, i);
      }
    }
  }

  addBed(x, y, z, tier, index) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    // Bingkai batu bedeng.
    group.add(box(2.9, 0.28, 2.1, PALETTE.stone, 0, 0.14, 0));
    // Tanah bedeng — warnanya berubah menurut kelembapan (kering terang, basah gelap).
    const soil = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 1.8),
      mat(PALETTE.soilDry));
    soil.position.y = 0.32; group.add(soil);
    // Alur tanam.
    for (const dz of [-0.45, 0, 0.45]) {
      const furrow = box(2.5, 0.04, 0.14, 0x5a3a1e, 0, 0.44, dz);
      group.add(furrow);
    }
    // 3 titik tanam per bedeng.
    const plantGroup = new THREE.Group();
    plantGroup.position.y = 0.44;
    for (const dx of [-0.8, 0, 0.8]) {
      const spot = new THREE.Group(); spot.position.set(dx, 0, 0);
      plantGroup.add(spot);
    }
    group.add(plantGroup);
    // Gundukan kompos — muncul saat bedeng dipupuk.
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6),
      mat(0x3a2410));
    mound.position.set(-1.05, 0.42, -0.6); mound.scale.y = 0.45; mound.visible = false;
    group.add(mound);
    // Cincin pilih (kuning) — hanya menyala saat bedeng dipilih.
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.07, 6, 24),
      new THREE.MeshBasicMaterial({ color: PALETTE.gold }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.5; ring.visible = false;
    group.add(ring);
    // PLAKAT bedeng: sprite kanvas melayang di atas bedeng ber-tanaman.
    const plaqueCanvas = document.createElement('canvas');
    plaqueCanvas.width = 256; plaqueCanvas.height = 128;
    const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
    const plaque = new THREE.Sprite(new THREE.SpriteMaterial({ map: plaqueTex, transparent: true }));
    plaque.scale.set(2.7, 1.35, 1);
    plaque.position.set(0, 2.5, 0);
    plaque.visible = false;
    group.add(plaque);
    this.scene.add(group);
    const bed = { group, soil, plantGroup, ring, plaque, plaqueCanvas, plaqueTex, mound,
      tier, index, x, z, y, crop: null, stage: -1, moisture: 0.4, age: 0,
      fertilized: false, selected: false };
    this.beds.push(bed);
    return bed;
  }

  // Menggambar ulang plakat bedeng dari keadaan terkininya: titik warna +
  // nama tanaman, pip tahap 1–4, sisa hari / MATANG, meteran air tanah,
  // dan tanda PUPUK untuk bedeng ber-kompos.
  updatePlaque(bed) {
    if (!bed.crop) { bed.plaque.visible = false; return; }
    const crop = CROPS[bed.crop];
    const x = bed.plaqueCanvas.getContext('2d');
    const W = 256, H = 128;
    x.clearRect(0, 0, W, H);
    const mature = bed.stage >= 3;
    // Latar papan kayu gelap + bingkai (emas bila matang).
    x.fillStyle = 'rgba(14,36,12,0.90)';
    x.strokeStyle = bed.selected ? '#ffd23d' : mature ? '#ffb62e' : 'rgba(255,255,255,0.7)';
    x.lineWidth = bed.selected ? 9 : 6;
    x.beginPath();
    if (x.roundRect) x.roundRect(4, 4, W - 8, H - 8, 14); else x.rect(4, 4, W - 8, H - 8);
    x.fill(); x.stroke();
    // Titik warna tanaman + nama.
    x.fillStyle = hexCss(crop.color);
    x.beginPath(); x.arc(30, 34, 13, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#ffffff';
    x.font = '900 31px Arial';
    x.textAlign = 'left';
    x.fillText(crop.name.split(' ')[0].toUpperCase(), 52, 46);
    // Tanda pupuk kompos.
    if (bed.fertilized) {
      x.fillStyle = '#ffb066'; x.font = '900 17px Arial'; x.textAlign = 'right';
      x.fillText('PUPUK', 246, 26);
    }
    // Pip tahap tumbuh.
    for (let i = 0; i < 4; i++) {
      x.fillStyle = i <= bed.stage ? '#7be495' : 'rgba(255,255,255,0.25)';
      x.beginPath(); x.arc(30 + i * 30, 80, 9, 0, Math.PI * 2); x.fill();
    }
    // Sisa hari menuju panen, atau MATANG.
    x.font = '900 25px Arial'; x.textAlign = 'right';
    if (mature) { x.fillStyle = '#ffd23d'; x.fillText('MATANG!', 246, 88); }
    else { x.fillStyle = '#ffe9a8'; x.fillText(`-${crop.days - bed.age} hari`, 246, 88); }
    // Meteran air tanah.
    x.fillStyle = 'rgba(255,255,255,0.25)';
    x.fillRect(22, 102, 212, 13);
    x.fillStyle = bed.moisture >= 0.5 ? '#39b6e8' : '#e2572b';
    x.fillRect(22, 102, Math.max(4, 212 * bed.moisture), 13);
    bed.plaqueTex.needsUpdate = true;
    bed.plaque.visible = true;
  }

  refreshPlaques() {
    for (const b of this.beds) this.updatePlaque(b);
  }

  // Tanam benih di bedeng: tiga kecambah muncul seketika (skala besar
  // supaya tahap tumbuh terbaca dari jauh).
  plantBed(bed, cropId) {
    bed.crop = cropId; bed.stage = 0; bed.age = 0;
    for (const spot of bed.plantGroup.children) {
      while (spot.children.length) spot.remove(spot.children[0]);
      const p = buildPlant(cropId, 0); p.scale.setScalar(1.35);
      spot.add(p);
    }
    this.updatePlaque(bed);
  }

  // Siram: tanah menggelap + percikan air sesaat di atas bedeng.
  waterBed(bed) {
    bed.moisture = 1;
    this.setSoilColor(bed);
    for (let i = 0; i < 10; i++) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5),
        new THREE.MeshBasicMaterial({ color: 0x7fd4ff }));
      drop.position.set(bed.x + (Math.random() - 0.5) * 2.2, bed.y + 1.6 + Math.random() * 0.5, bed.z + (Math.random() - 0.5) * 1.4);
      drop.userData.vy = -3 - Math.random() * 2;
      this.scene.add(drop); this.waterDrops.push(drop);
    }
    this.updatePlaque(bed);
  }

  // Panen: tanaman hilang, tanah kembali kosong, kompos ikut terangkat.
  clearBed(bed) {
    bed.crop = null; bed.stage = -1; bed.age = 0; bed.fertilized = false;
    bed.mound.visible = false;
    bed.plantGroup.rotation.z = 0;
    for (const spot of bed.plantGroup.children) {
      while (spot.children.length) spot.remove(spot.children[0]);
    }
    this.updatePlaque(bed);
  }

  // Naikkan tahap tumbuh satu tingkat (bangun ulang 3 titik tanam).
  growBed(bed, stage) {
    bed.stage = stage;
    for (const spot of bed.plantGroup.children) {
      while (spot.children.length) spot.remove(spot.children[0]);
      const p = buildPlant(bed.crop, stage); p.scale.setScalar(1.35);
      spot.add(p);
    }
    this.updatePlaque(bed);
  }

  // Tebar kompos: gundukan cokelat muncul di sudut bedeng.
  fertilizeBed(bed) {
    bed.fertilized = true;
    bed.mound.visible = true;
    this.updatePlaque(bed);
  }

  setSoilColor(bed) {
    const c = new THREE.Color(PALETTE.soilDry).lerp(new THREE.Color(PALETTE.soilWet), bed.moisture);
    bed.soil.material.color.copy(c);
    // Tanaman di tanah kering kerontang miring layu — terbaca sekilas.
    bed.plantGroup.rotation.z = bed.crop && bed.moisture < 0.25 ? 0.13 : 0;
    if (bed.crop) this.updatePlaque(bed);
  }

  selectBed(bed) {
    for (const b of this.beds) {
      const was = b.selected;
      b.selected = false; b.ring.visible = false;
      if (was && b.crop) this.updatePlaque(b);
    }
    if (bed) { bed.selected = true; bed.ring.visible = true; if (bed.crop) this.updatePlaque(bed); }
  }

  buildSpring() {
    // Mata air di kiri teras: kolam biru + aliran ke bedeng + papan "MATA AIR".
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.3, 18),
      new THREE.MeshLambertMaterial({ color: PALETTE.spring }));
    pool.position.set(-10.5, 0.1, 2.5); this.scene.add(pool);
    this.springPool = pool;
    const stream = box(3.2, 0.12, 0.9, PALETTE.spring, -8.2, 0.05, 2.5);
    this.scene.add(stream);
    this.springStream = stream;
    // Batu-batu di sekitar mata air.
    for (const [x, z, s] of [[-12.2, 1.2, 0.7], [-11.8, 4.2, 0.55], [-9, 4.4, 0.6], [-12.4, 3.4, 0.45]]) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), mat(PALETTE.stone));
      rock.position.set(x, 0.2, z); rock.rotation.set(Math.random(), Math.random(), 0);
      this.scene.add(rock);
    }
    // Papan kayu mata air — sekarang BERTULIS: nama + DEBIT % + meteran,
    // digambar ulang tiap hari dari faktor susut yang sama dengan kolamnya,
    // supaya ketegangan musim terbaca dari papan di dalam adegan.
    const sign = new THREE.Group();
    sign.add(box(0.18, 1.4, 0.18, 0x6b4423, 0, 0.7, 0));
    sign.add(box(3.2, 1.02, 0.1, 0x8a5a33, 0, 1.6, 0));
    this.springSignTex = makeSign(256, 128);
    const board = signBoard(this.springSignTex, 3.1, 0.95);
    board.position.set(0, 1.6, 0.06); sign.add(board);
    sign.position.set(-10.5, 0, 4.6); this.scene.add(sign);
    this.springSign = sign;
    this.updateSpringSign(1);
  }

  // Gambar ulang papan mata air untuk hari ini: debit = faktor susut kolam.
  updateSpringSign(day) {
    if (!this.springSignTex) return;
    const shrink = 1 - 0.45 * ((day - 1) / (CFG.totalDays - 1));
    const pct = Math.round(shrink * 100);
    this.springSignTex.draw((x, W, H) => {
      x.clearRect(0, 0, W, H);
      x.fillStyle = 'rgba(14,36,12,0.92)';
      x.strokeStyle = '#ffd23d'; x.lineWidth = 6;
      x.beginPath();
      if (x.roundRect) x.roundRect(4, 4, W - 8, H - 8, 14); else x.rect(4, 4, W - 8, H - 8);
      x.fill(); x.stroke();
      x.fillStyle = '#9fdcff'; x.font = '900 30px Arial'; x.textAlign = 'center';
      x.fillText('MATA AIR SARI', W / 2, 42);
      x.fillStyle = pct <= 65 ? '#ff9a5c' : '#ffffff';
      x.font = '900 27px Arial';
      x.fillText(`DEBIT ${pct}%`, W / 2, 78);
      x.fillStyle = 'rgba(255,255,255,0.25)';
      x.fillRect(28, 94, W - 56, 14);
      x.fillStyle = pct <= 65 ? '#e2572b' : '#39b6e8';
      x.fillRect(28, 94, Math.max(6, (W - 56) * shrink), 14);
    });
  }

  buildGate() {
    // GERBANG IRIGASI di saluran depan teras: dua tiang batu +
    // papan pintu air kayu + papan nama. Inilah benda tenggat cerita —
    // gerbang yang ditutup di hari ke-40 — dibuat terlihat di frame.
    const g = new THREE.Group();
    g.add(box(0.55, 1.7, 0.55, PALETTE.stoneDark, 0, 0.45, -0.85));
    g.add(box(0.55, 1.7, 0.55, PALETTE.stoneDark, 0, 0.45, 0.85));
    g.add(box(0.3, 1.15, 1.7, 0x8a5a33, 0, 0.35, 0));       // pintu air kayu
    g.add(box(0.4, 0.3, 2.3, PALETTE.stone, 0, 1.42, 0));    // balok lintang
    const signTex = makeSign(256, 128);
    signTex.draw((x, W, H) => {
      x.clearRect(0, 0, W, H);
      x.fillStyle = 'rgba(14,36,12,0.92)';
      x.strokeStyle = '#ff9a2e'; x.lineWidth = 6;
      x.beginPath();
      if (x.roundRect) x.roundRect(4, 4, W - 8, H - 8, 14); else x.rect(4, 4, W - 8, H - 8);
      x.fill(); x.stroke();
      x.fillStyle = '#ffd23d'; x.font = '900 27px Arial'; x.textAlign = 'center';
      x.fillText('GERBANG IRIGASI', W / 2, 52);
      x.fillStyle = '#ffffff'; x.font = '900 25px Arial';
      x.fillText('DITUTUP HARI 40', W / 2, 92);
    });
    const board = signBoard(signTex, 2.9, 1.35);
    board.position.set(-0.25, 2.3, 0); g.add(board);
    g.position.set(-4.2, -0.35, 4.55);
    this.scene.add(g);
    this.gate = g;
  }

  buildChannel() {
    // Saluran irigasi batu dari mata air menyusuri depan teras sampai
    // warung pasar — airnya mengalir (garis terang bergerak) dan ikut
    // menyusut bersama mata air.
    const g = new THREE.Group();
    g.add(box(19.5, 0.22, 0.8, PALETTE.stoneDark, 0.8, -0.42, 4.55));
    const water = box(19.5, 0.08, 0.5, PALETTE.spring, 0.8, -0.28, 4.55);
    g.add(water);
    this.channelWater = water;
    // Pengumpan naik ke tiap tingkat teras di sisi kiri.
    for (let t = 0; t < CFG.tiers; t++) {
      const z = [2.5, -1.5, -5.5][t], y = [0, 1.1, 2.2][t];
      g.add(box(0.7, 0.14, 1.4, PALETTE.spring, -7.6, y + 0.12, z + 1.2));
    }
    this.scene.add(g);
  }

  buildStall() {
    // Warung pasar di kanan jalan: tiang kayu, atap terakota, meja, dan
    // tiga peti yang TERISI hasil panen seiring musim berjalan — bukti
    // fisik akumulasi panen di dalam frame.
    const stall = new THREE.Group();
    for (const [dx, dz] of [[-1.4, -0.8], [1.4, -0.8], [-1.4, 0.8], [1.4, 0.8]]) {
      stall.add(box(0.16, 2.0, 0.16, 0x6b4423, dx, 1.0, dz));
    }
    const roof = box(3.6, 0.14, 2.4, PALETTE.terracotta, 0, 2.15, 0);
    roof.rotation.z = 0.06; stall.add(roof);
    stall.add(box(3.0, 0.5, 1.4, 0x8a5a33, 0, 0.75, 0));
    // Papan nama warung — mengikat warung di adegan ke panel PASAR HARI INI.
    const stallSignTex = makeSign(256, 128);
    stallSignTex.draw((x, W, H) => {
      x.clearRect(0, 0, W, H);
      x.fillStyle = 'rgba(14,36,12,0.92)';
      x.strokeStyle = '#ffd23d'; x.lineWidth = 6;
      x.beginPath();
      if (x.roundRect) x.roundRect(4, 4, W - 8, H - 8, 14); else x.rect(4, 4, W - 8, H - 8);
      x.fill(); x.stroke();
      x.fillStyle = '#ffd23d'; x.font = '900 29px Arial'; x.textAlign = 'center';
      x.fillText('WARUNG PASAR', W / 2, 52);
      x.fillStyle = '#ffffff'; x.font = '900 23px Arial';
      x.fillText('PANEN DIBAYAR HARGA HARI INI', W / 2, 90);
    });
    const stallSign = signBoard(stallSignTex, 2.5, 1.05);
    stallSign.position.set(0, 1.62, 0.78); stall.add(stallSign);
    stall.position.set(10.6, -0.45, 5.4);
    stall.rotation.y = -0.3;
    this.scene.add(stall);
    this.crateGroup = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const crate = box(0.9, 0.45, 0.9, 0x9a7a4a, 8.7 + i * 1.05, -0.2, 7.0);
      this.scene.add(crate);
    }
    this.scene.add(this.crateGroup);
    this.setCrates(0);
  }

  // Isi peti pasar dengan bola hasil panen (warna buah tiap tanaman).
  setCrates(n) {
    while (this.crateGroup.children.length) this.crateGroup.remove(this.crateGroup.children[0]);
    const fruits = [0xff4a3d, 0xffd94d, 0xff9a2e, 0xf2ead8, 0x7be495];
    for (let i = 0; i < Math.min(12, n); i++) {
      const crate = i % 3, layer = Math.floor(i / 3);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.21, 8, 6),
        mat(fruits[i % fruits.length]));
      ball.position.set(8.7 + crate * 1.05 + (layer % 2 ? 0.18 : -0.12), 0.18 + Math.floor(layer / 2) * 0.3, 7.0 + (i % 2 ? 0.15 : -0.15));
      this.crateGroup.add(ball);
    }
  }

  buildVolcano() {
    // Gunung vulkanik di latar: kerucut batu gelap + lereng hijau + asap.
    // Sengaja kecil & jauh supaya teras tetap jadi pahlawan frame.
    const cone = new THREE.Mesh(new THREE.ConeGeometry(10, 10, 8),
      mat(PALETTE.lava));
    cone.position.set(6, 3.5, -34); this.scene.add(cone);
    const snow = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.6, 8),
      mat(0xe8e2d2));
    snow.position.set(6, 6.6, -34); this.scene.add(snow);
    const hillL = new THREE.Mesh(new THREE.ConeGeometry(9, 6, 8), mat(0x3d7a33));
    hillL.position.set(-14, 1.5, -30); this.scene.add(hillL);
    const hillR = new THREE.Mesh(new THREE.ConeGeometry(8, 5, 8), mat(0x2f6b2a));
    hillR.position.set(20, 1, -28); this.scene.add(hillR);
    // Asap tipis dari kawah.
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(1.1 - i * 0.2, 8, 6),
        new THREE.MeshLambertMaterial({ color: 0xf2ede2, transparent: true, opacity: 0.75 }));
      puff.position.set(6 + i * 0.5, 8.5 + i * 1.4, -34); this.scene.add(puff);
    }
  }

  buildSari() {
    // Sari, cucu penjaga teras benih — berdiri di jalan depan teras tengah,
    // gembor terakota di tangan kanan, menghadap bedeng. Gembor WAJIB terbaca.
    const sari = new THREE.Group();
    // Kaki + kebaya hijau + kain terakota + kepala + sanggul.
    const legs = box(0.34, 0.5, 0.22, 0x4a2c14, 0, 0.25, 0); sari.add(legs);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.55, 8), mat(PALETTE.terracotta));
    skirt.position.y = 0.75; sari.add(skirt);
    const torso = box(0.4, 0.55, 0.24, PALETTE.leafDeep, 0, 1.28, 0); sari.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat(0xe8b88a));
    head.position.y = 1.85; sari.add(head);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat(0x2a1a10));
    bun.position.set(0, 2.05, -0.08); sari.add(bun);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), mat(0x2a1a10));
    hair.position.set(0, 1.9, -0.05); hair.scale.set(1, 0.9, 0.9); sari.add(hair);
    // Lengan kanan memegang gembor.
    const arm = box(0.12, 0.5, 0.12, 0xe8b88a, 0.28, 1.3, 0.08);
    arm.rotation.z = -0.5; sari.add(arm);
    // GEMBOR — badan terakota terang + moncong + gagang, di tangan kanan.
    const can = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.34, 10), mat(0xe05a1f));
    body.position.y = 0; can.add(body);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.07, 0.42, 6), mat(0xc65a2e));
    spout.position.set(0.24, 0.08, 0.05); spout.rotation.z = -1.1; can.add(spout);
    const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 8), mat(0x9c3f1c));
    rose.position.set(0.42, 0.22, 0.05); rose.rotation.z = -1.1; can.add(rose);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 12, Math.PI), mat(0x9c3f1c));
    handle.position.set(-0.16, 0.05, 0); handle.rotation.z = Math.PI / 2; can.add(handle);
    can.position.set(0.45, 0.98, 0.18); can.rotation.z = 0.25; can.scale.setScalar(1.45);
    sari.add(can);
    this.can = can;
    // Lengan kiri di pinggang.
    const armL = box(0.12, 0.45, 0.12, 0xe8b88a, -0.28, 1.25, 0.05);
    armL.rotation.z = 0.6; sari.add(armL);
    sari.position.set(2.2, -0.45, 5.6);
    sari.rotation.y = -0.35;
    sari.scale.setScalar(1.35);
    this.scene.add(sari);
    this.sari = sari;
  }

  buildRain() {
    // Hujan: 140 garis tipis jatuh berulang di atas teras (cuaca hujan).
    this.rainGroup = new THREE.Group();
    for (let i = 0; i < 140; i++) {
      const drop = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.55, 0.025),
        new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.65 }));
      drop.position.set(-9 + Math.random() * 18, Math.random() * 12, -7 + Math.random() * 13);
      drop.userData.vy = -13 - Math.random() * 5;
      this.rainGroup.add(drop); this.rainDrops.push(drop);
    }
    this.rainGroup.visible = false;
    this.scene.add(this.rainGroup);
  }

  // Terapkan hari + cuaca ke dunia: mata air menyusut seiring musim,
  // langit berubah menurut cuaca, hujan menyala hanya di hari hujan.
  setDay(day, weather) {
    this.weather = weather;
    const shrink = 1 - 0.45 * ((day - 1) / (CFG.totalDays - 1));
    this.updateSpringSign(day);
    if (this.springPool) this.springPool.scale.set(shrink, 1, shrink);
    if (this.springStream) this.springStream.scale.x = shrink;
    if (this.channelWater) this.channelWater.scale.x = 0.4 + 0.6 * shrink;
    const sky = weather === 'hujan' ? 0x7fa8b8 : weather === 'kemarau' ? 0xe3cf9e : PALETTE.sky;
    this.scene.background = new THREE.Color(sky);
    this.scene.fog.color.set(sky);
    if (this.sunLight) this.sunLight.intensity = weather === 'hujan' ? 0.75 : weather === 'kemarau' ? 1.3 : 1.15;
    if (this.rainGroup) this.rainGroup.visible = weather === 'hujan';
  }

  // Per-frame: jatuhkan percikan air + hujan, goyangkan gembor pelan.
  tick(dt, time) {
    for (let i = this.waterDrops.length - 1; i >= 0; i--) {
      const d = this.waterDrops[i];
      d.position.y += d.userData.vy * dt;
      if (d.position.y < 0.2) { this.scene.remove(d); this.waterDrops.splice(i, 1); }
    }
    if (this.rainGroup && this.rainGroup.visible) {
      for (const d of this.rainDrops) {
        d.position.y += d.userData.vy * dt;
        if (d.position.y < 0) { d.position.y = 11 + Math.random() * 2; }
      }
    }
    if (this.can) this.can.rotation.z = 0.25 + Math.sin(time * 2) * 0.04;
  }
}
