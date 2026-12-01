// world.js — Dunia 3D: terasering 3 tingkat di lereng vulkanik, mata air,
// gunung, dan Sari dengan gembor di tangan. Bedeng adalah pahlawan frame.
import { THREE } from './three-shim.js';
import { CFG, PALETTE } from './config.js';
import { buildPlant } from './plants.js';

function mat(color) {
  return new THREE.MeshLambertMaterial({ color });
}
function box(w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z); return m;
}

export class World {
  constructor(scene) {
    this.scene = scene;
    this.beds = [];          // {group, soil, plantGroup, tier, index, x, z, selected}
    this.waterDrops = [];    // partikel siram sesaat
    this.sari = null;
    this.can = null;
    this.buildSky();
    this.buildGround();
    this.buildTerraces();
    this.buildSpring();
    this.buildVolcano();
    this.buildSari();
  }

  buildSky() {
    this.scene.background = new THREE.Color(PALETTE.sky);
    this.scene.fog = new THREE.Fog(PALETTE.sky, 38, 70);
    const sun = new THREE.DirectionalLight(0xfff2c0, 1.15);
    sun.position.set(12, 20, 10); this.scene.add(sun);
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    // Matahari pagi.
    const sunBall = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 10),
      new THREE.MeshBasicMaterial({ color: PALETTE.sun }));
    sunBall.position.set(-18, 16, -30); this.scene.add(sunBall);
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
    // Cincin pilih (kuning) — hanya menyala saat bedeng dipilih.
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.07, 6, 24),
      new THREE.MeshBasicMaterial({ color: PALETTE.gold }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.5; ring.visible = false;
    group.add(ring);
    this.scene.add(group);
    const bed = { group, soil, plantGroup, ring, tier, index, x, z, y,
      crop: null, stage: -1, moisture: 0.4, age: 0, selected: false };
    this.beds.push(bed);
    return bed;
  }

  // Tanam benih di bedeng: tiga kecambah muncul seketika.
  plantBed(bed, cropId) {
    bed.crop = cropId; bed.stage = 0; bed.age = 0;
    for (const spot of bed.plantGroup.children) {
      while (spot.children.length) spot.remove(spot.children[0]);
      spot.add(buildPlant(cropId, 0));
    }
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
  }

  // Panen: tanaman hilang, tanah kembali kosong.
  clearBed(bed) {
    bed.crop = null; bed.stage = -1; bed.age = 0;
    for (const spot of bed.plantGroup.children) {
      while (spot.children.length) spot.remove(spot.children[0]);
    }
  }

  // Naikkan tahap tumbuh satu tingkat (bangun ulang 3 titik tanam).
  growBed(bed, stage) {
    bed.stage = stage;
    for (const spot of bed.plantGroup.children) {
      while (spot.children.length) spot.remove(spot.children[0]);
      spot.add(buildPlant(bed.crop, stage));
    }
  }

  setSoilColor(bed) {
    const c = new THREE.Color(PALETTE.soilDry).lerp(new THREE.Color(PALETTE.soilWet), bed.moisture);
    bed.soil.material.color.copy(c);
  }

  selectBed(bed) {
    for (const b of this.beds) { b.selected = false; b.ring.visible = false; }
    if (bed) { bed.selected = true; bed.ring.visible = true; }
  }

  buildSpring() {
    // Mata air di kiri teras: kolam biru + aliran ke bedeng + papan "MATA AIR".
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.3, 18),
      new THREE.MeshLambertMaterial({ color: PALETTE.spring }));
    pool.position.set(-10.5, 0.1, 2.5); this.scene.add(pool);
    const stream = box(3.2, 0.12, 0.9, PALETTE.spring, -8.2, 0.05, 2.5);
    this.scene.add(stream);
    // Batu-batu di sekitar mata air.
    for (const [x, z, s] of [[-12.2, 1.2, 0.7], [-11.8, 4.2, 0.55], [-9, 4.4, 0.6], [-12.4, 3.4, 0.45]]) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), mat(PALETTE.stone));
      rock.position.set(x, 0.2, z); rock.rotation.set(Math.random(), Math.random(), 0);
      this.scene.add(rock);
    }
    // Papan kayu mata air.
    const sign = new THREE.Group();
    sign.add(box(0.18, 1.4, 0.18, 0x6b4423, 0, 0.7, 0));
    sign.add(box(2.4, 0.8, 0.1, 0x8a5a33, 0, 1.6, 0));
    sign.position.set(-10.5, 0, 4.6); this.scene.add(sign);
    this.springSign = sign;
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

  // Per-frame: jatuhkan percikan air, goyangkan tanaman matang pelan.
  tick(dt, time) {
    for (let i = this.waterDrops.length - 1; i >= 0; i--) {
      const d = this.waterDrops[i];
      d.position.y += d.userData.vy * dt;
      if (d.position.y < 0.2) { this.scene.remove(d); this.waterDrops.splice(i, 1); }
    }
    if (this.can) this.can.rotation.z = 0.25 + Math.sin(time * 2) * 0.04;
  }
}
