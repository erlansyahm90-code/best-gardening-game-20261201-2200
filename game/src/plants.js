// plants.js — Tampilan tanaman per tahap tumbuh (4 tahap, dikenali di tiap tahap).
// Tiap tanaman punya siluet + warna buah sendiri supaya juri membedakan
// kangkung / lobak / jagung / cabai / labu sekilas di screenshot.
import { THREE } from './three-shim.js';
import { CROPS, PALETTE } from './config.js';

function mat(color) {
  return new THREE.MeshLambertMaterial({ color });
}
function leafBall(x, y, z, r, color) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat(color));
  m.position.set(x, y, z); m.scale.y = 0.6; return m;
}
function stem(h, r = 0.05) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.4, h, 6), mat(0x2a7a33));
  m.position.y = h / 2; return m;
}

// Membangun satu tanaman (cropId, stage 0..3). Stage 0 = kecambah, 3 = matang/panen.
export function buildPlant(cropId, stage) {
  const crop = CROPS[cropId];
  const g = new THREE.Group();
  g.userData.crop = cropId; g.userData.stage = stage;
  if (stage === 0) {
    // Kecambah: dua daun kecil menjulang dari tanah.
    g.add(leafBall(-0.09, 0.12, 0, 0.11, PALETTE.leafLight));
    g.add(leafBall(0.09, 0.12, 0, 0.11, PALETTE.leafLight));
    g.add(stem(0.12, 0.03));
    return g;
  }
  if (stage === 1) {
    // Muda: rumpun kecil.
    g.add(stem(0.25));
    g.add(leafBall(0, 0.3, 0, 0.22, crop.color));
    g.add(leafBall(-0.16, 0.22, 0.08, 0.14, PALETTE.leafLight));
    g.add(leafBall(0.16, 0.22, -0.06, 0.14, PALETTE.leafLight));
    return g;
  }
  if (stage === 2) {
    // Tumbuh: bentuk khas tanaman mulai terbaca, belum berbuah.
    if (cropId === 'jagung') {
      g.add(stem(0.9, 0.06));
      for (let i = 0; i < 4; i++) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.7, 4), mat(PALETTE.leaf));
        leaf.position.set((i % 2 ? 0.22 : -0.22), 0.55 + i * 0.1, (i < 2 ? 0.1 : -0.1));
        leaf.rotation.z = (i % 2 ? -0.9 : 0.9); g.add(leaf);
      }
    } else if (cropId === 'labu') {
      g.add(stem(0.3));
      g.add(leafBall(0, 0.32, 0, 0.34, PALETTE.leaf));
      g.add(leafBall(-0.3, 0.24, 0.14, 0.2, PALETTE.leafLight));
      g.add(leafBall(0.3, 0.24, -0.12, 0.2, PALETTE.leafLight));
      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mat(crop.fruit));
      bud.position.set(0.32, 0.12, 0.2); bud.scale.y = 0.8; g.add(bud);
    } else {
      g.add(stem(0.45));
      g.add(leafBall(0, 0.5, 0, 0.3, crop.color));
      g.add(leafBall(-0.24, 0.38, 0.1, 0.18, PALETTE.leafLight));
      g.add(leafBall(0.24, 0.38, -0.1, 0.18, PALETTE.leafLight));
      g.add(leafBall(0, 0.34, 0.22, 0.16, PALETTE.leaf));
    }
    return g;
  }
  // Stage 3 — MATANG, siap panen: buah/panen terlihat jelas + kilau emas kecil.
  if (cropId === 'jagung') {
    g.add(stem(1.15, 0.07));
    for (let i = 0; i < 4; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.8, 4), mat(PALETTE.leaf));
      leaf.position.set((i % 2 ? 0.24 : -0.24), 0.7 + i * 0.12, (i < 2 ? 0.1 : -0.1));
      leaf.rotation.z = (i % 2 ? -0.9 : 0.9); g.add(leaf);
    }
    const cob = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.6, 8), mat(crop.fruit));
    cob.position.set(0.14, 0.75, 0.1); cob.rotation.z = 0.25; g.add(cob);
    const cob2 = cob.clone(); cob2.position.set(-0.16, 0.6, -0.08); cob2.rotation.z = -0.3; g.add(cob2);
    const cob3 = cob.clone(); cob3.scale.setScalar(0.8); cob3.position.set(0.02, 0.95, -0.14); cob3.rotation.z = 0.1; g.add(cob3);
  } else if (cropId === 'labu') {
    g.add(stem(0.35));
    g.add(leafBall(0, 0.36, 0, 0.4, PALETTE.leaf));
    g.add(leafBall(-0.36, 0.28, 0.16, 0.22, PALETTE.leafLight));
    g.add(leafBall(0.36, 0.28, -0.14, 0.22, PALETTE.leafLight));
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), mat(crop.fruit));
    fruit.position.set(0.42, 0.2, 0.26); fruit.scale.set(1, 0.75, 1); g.add(fruit);
    const fruit2 = fruit.clone(); fruit2.scale.setScalar(0.75); fruit2.position.set(-0.4, 0.16, -0.2); g.add(fruit2);
    const fruit3 = fruit.clone(); fruit3.scale.setScalar(0.55); fruit3.position.set(0.05, 0.14, -0.34); g.add(fruit3);
  } else if (cropId === 'lobak') {
    g.add(stem(0.3));
    g.add(leafBall(0, 0.42, 0, 0.3, crop.color));
    g.add(leafBall(-0.22, 0.32, 0.08, 0.16, PALETTE.leafLight));
    g.add(leafBall(0.22, 0.32, -0.08, 0.16, PALETTE.leafLight));
    const root = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), mat(crop.fruit));
    root.position.set(0, 0.12, 0.18); root.scale.y = 1.25; g.add(root);
  } else if (cropId === 'cabai') {
    g.add(stem(0.5));
    g.add(leafBall(0, 0.55, 0, 0.34, PALETTE.leafDeep));
    g.add(leafBall(-0.26, 0.42, 0.1, 0.2, PALETTE.leaf));
    g.add(leafBall(0.26, 0.42, -0.1, 0.2, PALETTE.leaf));
    for (let i = 0; i < 7; i++) {
      const chili = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.32, 6), mat(crop.fruit));
      const a = (i / 7) * Math.PI * 2;
      chili.position.set(Math.cos(a) * 0.28, 0.5, Math.sin(a) * 0.28);
      chili.rotation.set(Math.sin(a) * 0.7, 0, Math.cos(a) * 0.7 + 0.4);
      g.add(chili);
    }
  } else { // kangkung
    g.add(stem(0.4));
    g.add(leafBall(0, 0.5, 0, 0.32, crop.color));
    g.add(leafBall(-0.26, 0.4, 0.12, 0.2, PALETTE.leafLight));
    g.add(leafBall(0.26, 0.4, -0.12, 0.2, PALETTE.leafLight));
    g.add(leafBall(0, 0.44, 0.26, 0.18, PALETTE.leafLight));
  }
  // Penanda matang: cincin emas kecil di pangkal — panen terbaca sekilas.
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 6, 20),
    new THREE.MeshBasicMaterial({ color: PALETTE.gold }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.03; g.add(ring);
  return g;
}

// Ganti tahap tanaman di tempat (bangun ulang isi grup).
export function restagePlant(group, cropId, stage) {
  while (group.children.length) group.remove(group.children[0]);
  const fresh = buildPlant(cropId, stage);
  for (const child of fresh.children) group.add(child);
  group.userData.stage = stage;
}
