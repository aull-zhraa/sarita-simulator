import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WORLD_BOUNDS } from '../config/gameConfig.js';

/**
 * villageNature.js (V1.14) — Lingkungan alam desa Toraja bergaya low-poly.
 *
 *  - Medan: area desa datar (y = 0, tempat pemain berjalan) dikelilingi perbukitan
 *    bergelombang, termasuk sawah bertingkat khas dataran tinggi Toraja.
 *  - Vegetasi beragam (pohon berdaun lebar, pinus, bambu, palem/pinang, semak,
 *    rumput, bunga) memakai InstancedMesh -> sedikit draw call.
 *  - Daun & rumput bergoyang tertiup angin lewat shader (tanpa biaya CPU per objek).
 *  - Langit gradasi + matahari + awan low-poly yang bergerak perlahan, kabut halus.
 *  - Pagar kayu di tepi desa menandai batas area jelajah.
 *
 * Semua penempatan memakai RNG ber-seed sehingga dunia selalu sama setiap dibuka.
 */

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* Noise sederhana untuk perbukitan                                    */
/* ------------------------------------------------------------------ */
function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function valueNoise(x, z) {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi);
  const b = hash2(xi + 1, zi);
  const c = hash2(xi, zi + 1);
  const d = hash2(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z) {
  let f = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    f += valueNoise(x * freq, z * freq) * amp;
    freq *= 2.03;
    amp *= 0.5;
  }
  return f;
}

const smooth = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** Jarak (meter) dari titik ke luar batas area datar desa. */
function outsideDistance(x, z, flat) {
  const dx = Math.max(flat.minX - x, 0, x - flat.maxX);
  const dz = Math.max(flat.minZ - z, 0, z - flat.maxZ);
  return Math.hypot(dx, dz);
}

/* ------------------------------------------------------------------ */
/* Material: angin pada daun / rumput                                  */
/* ------------------------------------------------------------------ */
const WIND = { time: { value: 0 } };

function windMaterial(params, strength = 0.07, minHeight = 0.6) {
  const m = new THREE.MeshStandardMaterial({ flatShading: true, vertexColors: true, roughness: 0.88, ...params });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = WIND.time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {
          vec4 wpos = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wpos = instanceMatrix * wpos;
          #endif
          wpos = modelMatrix * wpos;
          float h = max(0.0, position.y - ${minHeight.toFixed(2)});
          float sway = sin(uWindTime * 1.7 + wpos.x * 0.35 + wpos.z * 0.27) * 0.6
                     + sin(uWindTime * 3.1 + wpos.x * 0.9) * 0.25;
          transformed.x += sway * ${strength.toFixed(3)} * h;
          transformed.z += cos(uWindTime * 1.3 + wpos.z * 0.4) * ${(strength * 0.6).toFixed(3)} * h;
        }`
      );
  };
  m.customProgramCacheKey = () => `wind-${strength}-${minHeight}`;
  return m;
}

/* ------------------------------------------------------------------ */
/* Pembuat geometri low-poly (dengan warna per-vertex)                 */
/* ------------------------------------------------------------------ */

function colorize(geo, color, jitter = 0.08, rnd = Math.random) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count;
  const cols = new Float32Array(n * 3);
  const c = new THREE.Color(color);
  const tmp = new THREE.Color();
  // per-segitiga agar shading low-poly tampak "facet"
  for (let i = 0; i < n; i += 3) {
    const k = 1 + (rnd() - 0.5) * jitter * 2;
    tmp.copy(c).multiplyScalar(k);
    for (let j = 0; j < 3 && i + j < n; j++) {
      cols[(i + j) * 3] = tmp.r;
      cols[(i + j) * 3 + 1] = tmp.g;
      cols[(i + j) * 3 + 2] = tmp.b;
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

function jitterVerts(geo, amount, rnd) {
  const p = geo.attributes.position;
  const map = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!map.has(key)) map.set(key, [(rnd() - 0.5) * amount, (rnd() - 0.5) * amount, (rnd() - 0.5) * amount]);
    const d = map.get(key);
    p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
  }
  p.needsUpdate = true;
  return geo;
}

function blob(r, detail, pos, scale, color, rnd, jitter = 0.22) {
  const g = new THREE.IcosahedronGeometry(r, detail);
  jitterVerts(g, r * jitter, rnd);
  g.scale(scale[0], scale[1], scale[2]);
  g.translate(pos[0], pos[1], pos[2]);
  return colorize(g, color, 0.09, rnd);
}

function trunk(h, r0, r1, bend, color, rnd, seg = 6) {
  const g = new THREE.CylinderGeometry(r1, r0, h, seg, 3);
  g.translate(0, h / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / h;
    p.setX(i, p.getX(i) + bend[0] * y * y);
    p.setZ(i, p.getZ(i) + bend[1] * y * y);
  }
  return colorize(g, color, 0.06, rnd);
}

/** Pohon berdaun lebar tropis (beringin/kayu hutan). */
function makeBroadleaf(seed) {
  const rnd = mulberry32(seed);
  const h = 2.6 + rnd() * 1.4;
  const bend = [(rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.5];
  const bark = 0x5a3a24;
  const parts = [trunk(h, 0.26, 0.15, bend, bark, rnd, 7)];
  // dua cabang
  for (let i = 0; i < 2; i++) {
    const b = new THREE.CylinderGeometry(0.06, 0.1, 1.3, 5);
    b.translate(0, 0.65, 0);
    b.rotateZ((i ? 1 : -1) * (0.7 + rnd() * 0.3));
    b.rotateY(rnd() * Math.PI * 2);
    b.translate(bend[0] * 0.6, h * (0.65 + rnd() * 0.15), bend[1] * 0.6);
    parts.push(colorize(b, bark, 0.06, rnd));
  }
  const leaves = [];
  const greens = [0x3f7a2e, 0x4c8a34, 0x356b27, 0x5b9440];
  const n = 4 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd();
    const rr = i === 0 ? 0 : 0.7 + rnd() * 0.6;
    leaves.push(blob(0.95 + rnd() * 0.5, 1, [bend[0] + Math.cos(a) * rr, h + 0.4 + rnd() * 0.9, bend[1] + Math.sin(a) * rr], [1, 0.78, 1], greens[i % greens.length], rnd));
  }
  return { wood: mergeGeometries(parts), leaves: mergeGeometries(leaves), radius: 0.3, height: h + 2 };
}

/** Pinus (bagian dataran tinggi). */
function makePine(seed) {
  const rnd = mulberry32(seed);
  const h = 1.6 + rnd() * 0.6;
  const parts = [trunk(h + 2.5, 0.2, 0.08, [0, 0], 0x4a2f1c, rnd, 6)];
  const leaves = [];
  const tiers = 4 + Math.floor(rnd() * 2);
  for (let i = 0; i < tiers; i++) {
    const r = 1.6 - i * 0.3 + rnd() * 0.1;
    const c = new THREE.ConeGeometry(r, 1.6, 8, 1);
    jitterVerts(c, 0.18, rnd);
    c.translate(0, h + i * 0.95 + 0.6, 0);
    leaves.push(colorize(c, [0x24502a, 0x2d5f31, 0x1f4524][i % 3], 0.08, rnd));
  }
  return { wood: mergeGeometries(parts), leaves: mergeGeometries(leaves), radius: 0.25, height: h + tiers * 0.95 + 1 };
}

/** Rumpun bambu. */
function makeBamboo(seed) {
  const rnd = mulberry32(seed);
  const wood = [];
  const leaves = [];
  const culms = 7 + Math.floor(rnd() * 5);
  for (let i = 0; i < culms; i++) {
    const a = rnd() * Math.PI * 2;
    const r = rnd() * 0.45;
    const h = 5 + rnd() * 3.5;
    const lean = [Math.cos(a) * (0.6 + rnd() * 0.9), Math.sin(a) * (0.6 + rnd() * 0.9)];
    const c = trunk(h, 0.06, 0.045, lean, rnd() > 0.3 ? 0x8a9a3c : 0x6f7f2f, rnd, 5);
    c.translate(Math.cos(a) * r, 0, Math.sin(a) * r);
    wood.push(c);
    // ruas (cincin) sederhana
    for (let k = 1; k < 5; k++) {
      const y = (h * k) / 5;
      const t = (y / h) ** 2;
      const ring = new THREE.CylinderGeometry(0.07, 0.07, 0.05, 5);
      ring.translate(Math.cos(a) * r + lean[0] * t, y, Math.sin(a) * r + lean[1] * t);
      wood.push(colorize(ring, 0x5c6a26, 0.05, rnd));
    }
    // daun di bagian atas
    for (let k = 0; k < 5; k++) {
      const y = h * (0.55 + k * 0.1);
      const t = (y / h) ** 2;
      const leaf = new THREE.ConeGeometry(0.28, 0.9, 4, 1);
      leaf.scale(1, 1, 0.25);
      leaf.rotateZ(Math.PI / 2 + (rnd() - 0.5));
      leaf.rotateY(rnd() * Math.PI * 2);
      leaf.translate(Math.cos(a) * r + lean[0] * t, y, Math.sin(a) * r + lean[1] * t);
      leaves.push(colorize(leaf, rnd() > 0.5 ? 0x6e9a3a : 0x5a8a2f, 0.1, rnd));
    }
  }
  return { wood: mergeGeometries(wood), leaves: mergeGeometries(leaves), radius: 0.7, height: 8.5 };
}

/** Palem / pinang (tanaman tropis di pekarangan). */
function makePalm(seed) {
  const rnd = mulberry32(seed);
  const h = 4.5 + rnd() * 2.2;
  const bend = [(rnd() - 0.5) * 1.4, (rnd() - 0.5) * 1.4];
  const wood = [trunk(h, 0.17, 0.12, bend, 0x7b6a52, rnd, 6)];
  const leaves = [];
  const fronds = 8;
  for (let i = 0; i < fronds; i++) {
    const g = new THREE.PlaneGeometry(0.42, 2.4, 1, 6);
    g.translate(0, 1.2, 0);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k);
      p.setZ(k, -0.32 * y * y); // melengkung ke bawah
    }
    g.rotateX(-Math.PI / 2 + 0.55);
    g.rotateY((i / fronds) * Math.PI * 2 + rnd() * 0.3);
    g.translate(bend[0], h, bend[1]);
    leaves.push(colorize(g, rnd() > 0.5 ? 0x4f8a2e : 0x3f7a28, 0.1, rnd));
  }
  // buah pinang
  const fruit = blob(0.18, 0, [bend[0], h - 0.15, bend[1]], [1, 1, 1], 0xc77d2e, rnd, 0.1);
  wood.push(fruit);
  return { wood: mergeGeometries(wood), leaves: mergeGeometries(leaves), radius: 0.22, height: h + 1.5 };
}

function makeBush(seed) {
  const rnd = mulberry32(seed);
  const parts = [];
  const n = 2 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    parts.push(blob(0.45 + rnd() * 0.3, 1, [(rnd() - 0.5) * 0.8, 0.35 + rnd() * 0.15, (rnd() - 0.5) * 0.8], [1, 0.75, 1], [0x3e7a2b, 0x4f8c35, 0x5d9a3c][i % 3], rnd));
  }
  return mergeGeometries(parts);
}

function makeGrassTuft() {
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.BufferGeometry();
    const w = 0.07;
    const h = 0.38 + i * 0.07;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, 0.02, h, 0], 3));
    g.computeVertexNormals();
    g.rotateY((i / 3) * Math.PI);
    g.rotateZ((i - 1) * 0.18);
    parts.push(g);
  }
  const m = mergeGeometries(parts);
  const cols = new Float32Array(m.attributes.position.count * 3);
  for (let i = 0; i < m.attributes.position.count; i++) {
    const y = m.attributes.position.getY(i);
    const k = 0.55 + y * 1.4; // pangkal gelap, ujung terang
    cols[i * 3] = 0.32 * k;
    cols[i * 3 + 1] = 0.55 * k;
    cols[i * 3 + 2] = 0.2 * k;
  }
  m.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return m;
}

function makeFlower() {
  const stem = new THREE.CylinderGeometry(0.012, 0.012, 0.32, 3);
  stem.translate(0, 0.16, 0);
  const head = new THREE.IcosahedronGeometry(0.06, 0);
  head.translate(0, 0.34, 0);
  const s = colorize(stem, 0x3f7a2b, 0.05);
  const h = colorize(head, 0xffffff, 0.05);
  return mergeGeometries([s, h]);
}

function makeRock(seed) {
  const rnd = mulberry32(seed);
  const g = new THREE.DodecahedronGeometry(0.5, 0);
  jitterVerts(g, 0.22, rnd);
  g.scale(1, 0.62, 0.85);
  g.translate(0, 0.18, 0);
  return colorize(g, [0x7d7a72, 0x8b877d, 0x6c6962][seed % 3], 0.1, rnd);
}

/** Lumbung padi Toraja (alang) — atap perahu kecil di atas empat tiang. */
/** Gabungkan semua mesh statis sebuah objek menjadi satu mesh per material. */
function bakeStatic(root) {
  const buckets = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible) return;
    const mats = Array.isArray(o.material) ? null : o.material;
    if (!mats) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    const keep = ['position', 'normal', 'uv', 'color'];
    Object.keys(g.attributes).forEach((k) => { if (!keep.includes(k)) g.deleteAttribute(k); });
    g.morphAttributes = {};
    const sig = `${mats.uuid}|${Object.keys(g.attributes).sort().join(',')}`;
    if (!buckets.has(sig)) buckets.set(sig, { mat: mats, list: [] });
    buckets.get(sig).list.push(g);
  });
  const out = new THREE.Group();
  buckets.forEach(({ mat, list }) => {
    const merged = mergeGeometries(list, false);
    if (!merged) return;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    out.add(mesh);
  });
  return out;
}

function makeAlang() {
  const group = new THREE.Group();
  group.name = 'Alang_Lumbung';
  const dark = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.85 });
  const red = new THREE.MeshStandardMaterial({ color: 0x7e2a22, roughness: 0.8 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xc8963f, roughness: 0.6 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x5b4b3a, roughness: 0.95, side: THREE.DoubleSide });
  [[-0.9, -1.1], [0.9, -1.1], [-0.9, 1.1], [0.9, 1.1]].forEach(([x, z]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.8, 8), dark);
    post.position.set(x, 0.9, z);
    post.castShadow = true;
    group.add(post);
  });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 2.8), dark);
  deck.position.y = 1.9;
  group.add(deck);
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.2, 2.2), red);
  body.position.y = 2.6;
  body.castShadow = true;
  group.add(body);
  // pita ukiran (emas) di dinding
  [-0.35, 0.35].forEach((y) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.08, 2.22), gold);
    band.position.y = 2.6 + y;
    group.add(band);
  });
  // atap perahu: permukaan melengkung dengan ujung naik
  const roofGeo = new THREE.PlaneGeometry(3.0, 5.0, 8, 20);
  const p = roofGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getY(i);
    const sag = Math.pow(Math.abs(z) / 2.5, 2.2) * 1.4; // ujung tanduk naik
    const arch = -Math.pow(x / 1.5, 2) * 0.8;
    p.setXYZ(i, x, 3.6 + sag + arch, z);
  }
  roofGeo.computeVertexNormals();
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);
  return group;
}

/* ------------------------------------------------------------------ */
/* Pembangun utama                                                     */
/* ------------------------------------------------------------------ */

export function buildVillageNature({ scene, collision, exclusions = [], grassTexture = null, tongkonanModel = null }) {
  const group = new THREE.Group();
  group.name = 'Desa_Toraja_Alam';
  const rnd = mulberry32(20261208);
  const B = WORLD_BOUNDS;
  const flat = { minX: B.minX - 4, maxX: B.maxX + 4, minZ: B.minZ - 4, maxZ: B.maxZ + 4 };

  /* ---------- MEDAN ---------- */
  const SIZE = 340;
  const SEG = 170;
  const terrainGeo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  terrainGeo.rotateX(-Math.PI / 2);
  terrainGeo.translate(2, 0, -8);
  const tp = terrainGeo.attributes.position;
  const tcol = new Float32Array(tp.count * 3);
  const grassA = new THREE.Color(0x5c8a3a);
  const grassB = new THREE.Color(0x4a7a30);
  const field = new THREE.Color(0x8fa84a);
  const dirt = new THREE.Color(0x8a6a44);
  const heightAt = (x, z) => {
    const d = outsideDistance(x, z, flat);
    if (d <= 0) return 0;
    const ramp = smooth(0, 28, d);
    let h = (fbm(x * 0.018, z * 0.018) * 26 + fbm(x * 0.05 + 7, z * 0.05) * 6) * ramp + d * 0.05 * ramp;
    // sawah bertingkat di sisi timur & barat (kontur bertangga)
    const terrace = smooth(0.25, 0.55, valueNoise(x * 0.012 + 3, z * 0.012 - 2));
    if (terrace > 0 && d > 6) {
      const stepH = 1.1;
      const q = Math.floor(h / stepH) * stepH;
      h = h * (1 - terrace) + q * terrace;
    }
    return h;
  };
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i);
    const z = tp.getZ(i);
    const h = heightAt(x, z);
    tp.setY(i, h);
    const n = valueNoise(x * 0.15, z * 0.15);
    const c = grassA.clone().lerp(grassB, n);
    const terrace = smooth(0.25, 0.55, valueNoise(x * 0.012 + 3, z * 0.012 - 2));
    if (h > 1 && terrace > 0.5) c.lerp(field, 0.45 * terrace);
    if (outsideDistance(x, z, flat) <= 0 && valueNoise(x * 0.4, z * 0.4) > 0.82) c.lerp(dirt, 0.25);
    tcol[i * 3] = c.r;
    tcol[i * 3 + 1] = c.g;
    tcol[i * 3 + 2] = c.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(tcol, 3));
  terrainGeo.computeVertexNormals();
  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, map: grassTexture || null });
  if (grassTexture) {
    grassTexture.repeat.set(SIZE / 5.4, SIZE / 5.4);
    terrainMat.color = new THREE.Color(1.35, 1.35, 1.35); // tekstur rumput x warna vertex
  }
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.name = 'Medan_Desa_Toraja';
  terrain.receiveShadow = true;
  terrain.userData.noCollide = true;
  group.add(terrain);

  /* ---------- zona larangan (bangunan, jalan) ---------- */
  const blocked = (x, z, pad = 0) =>
    exclusions.some((e) => x > e.minX - pad && x < e.maxX + pad && z > e.minZ - pad && z < e.maxZ + pad);
  const insideVillage = (x, z, pad = 0) => x > B.minX + pad && x < B.maxX - pad && z > B.minZ + pad && z < B.maxZ - pad;

  /* ---------- POHON ---------- */
  const woodMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92 });
  const leafMat = windMaterial({}, 0.05, 1.2);
  const bambooLeafMat = windMaterial({ side: THREE.DoubleSide }, 0.09, 2.0);
  const palmLeafMat = windMaterial({ side: THREE.DoubleSide }, 0.06, 3.0);
  const kinds = [
    { make: makeBroadleaf, weight: 0.36, leafMat },
    { make: makePine, weight: 0.24, leafMat },
    { make: makeBamboo, weight: 0.24, leafMat: bambooLeafMat },
    { make: makePalm, weight: 0.16, leafMat: palmLeafMat }
  ];
  const variants = [];
  kinds.forEach((k, ki) => {
    for (let v = 0; v < 3; v++) variants.push({ kind: ki, geo: k.make(1000 + ki * 37 + v * 11), leafMat: k.leafMat, weight: k.weight / 3 });
  });
  const pickVariant = (r, allowed = null) => {
    let acc = 0;
    const list = allowed ? variants.filter((v) => allowed.includes(v.kind)) : variants;
    const total = list.reduce((s, v) => s + v.weight, 0);
    for (const v of list) {
      acc += v.weight / total;
      if (r <= acc) return v;
    }
    return list[list.length - 1];
  };
  const placements = variants.map(() => []);
  const addTree = (x, z, scale, allowed = null, collide = false) => {
    const v = pickVariant(rnd(), allowed);
    const idx = variants.indexOf(v);
    const y = heightAt(x, z) - 0.05;
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * Math.PI * 2),
      new THREE.Vector3(scale, scale * (0.9 + rnd() * 0.25), scale)
    );
    placements[idx].push(m);
    if (collide && collision?.addBox) {
      const r = v.geo.radius * scale + 0.12;
      collision.addBox(x - r, z - r, x + r, z + r, `nature_tree_${placements[idx].length}_${idx}`, 0, 4);
    }
  };

  // 1. pohon di dalam area desa (dengan collider), menjauhi bangunan & jalan
  let tries = 0;
  let placed = 0;
  while (placed < 30 && tries < 3000) {
    tries++;
    const x = B.minX + 1.5 + rnd() * (B.maxX - B.minX - 3);
    const z = B.minZ + 1.5 + rnd() * (B.maxZ - B.minZ - 3);
    if (blocked(x, z, 2.8)) continue;
    addTree(x, z, 0.85 + rnd() * 0.45, null, true);
    placed++;
  }
  // 2. hutan di perbukitan sekitar (tanpa collider; di luar area jelajah)
  for (let i = 0; i < 620; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 34 + Math.pow(rnd(), 0.8) * 120;
    const x = 2 + Math.cos(a) * r;
    const z = -8 + Math.sin(a) * r;
    if (outsideDistance(x, z, flat) < 2) continue;
    const terrace = smooth(0.25, 0.55, valueNoise(x * 0.012 + 3, z * 0.012 - 2));
    if (terrace > 0.6 && rnd() > 0.15) continue; // sawah dibiarkan terbuka
    const far = r > 90;
    addTree(x, z, (far ? 1.4 : 1.05) + rnd() * 0.6, far ? [0, 1] : null, false);
  }
  // 3. rumpun bambu di tepi desa (khas pekarangan Toraja)
  for (let i = 0; i < 14; i++) {
    const side = i % 4;
    const t = rnd();
    const x = side === 0 ? B.minX + 2 : side === 1 ? B.maxX - 2 : B.minX + 4 + t * (B.maxX - B.minX - 8);
    const z = side === 2 ? B.minZ + 2 : side === 3 ? B.maxZ - 2 : B.minZ + 4 + t * (B.maxZ - B.minZ - 8);
    if (blocked(x, z, 2.5)) continue;
    addTree(x, z, 0.9 + rnd() * 0.3, [2], true);
  }

  variants.forEach((v, i) => {
    const list = placements[i];
    if (!list.length) return;
    const wood = new THREE.InstancedMesh(v.geo.wood, woodMat, list.length);
    const leaves = new THREE.InstancedMesh(v.geo.leaves, v.leafMat, list.length);
    list.forEach((m, k) => {
      wood.setMatrixAt(k, m);
      leaves.setMatrixAt(k, m);
    });
    [wood, leaves].forEach((im) => {
      im.castShadow = true;
      im.receiveShadow = true;
      im.computeBoundingSphere();
      group.add(im);
    });
    wood.name = `Pohon_${i}_Batang`;
    leaves.name = `Pohon_${i}_Daun`;
  });

  /* ---------- SEMAK, RUMPUT, BUNGA, BATU ---------- */
  const scatter = (count, geo, mat, { pad = 0.8, inside = true, scale = [0.8, 1.3], ring = 0, color = null, shadow = false, name = '' }) => {
    const mats = [];
    const colors = [];
    let guard = 0;
    while (mats.length < count && guard++ < count * 12) {
      let x;
      let z;
      if (inside) {
        x = B.minX + rnd() * (B.maxX - B.minX);
        z = B.minZ + rnd() * (B.maxZ - B.minZ);
        if (blocked(x, z, pad)) continue;
      } else {
        const a = rnd() * Math.PI * 2;
        const r = 30 + rnd() * ring;
        x = 2 + Math.cos(a) * r;
        z = -8 + Math.sin(a) * r;
      }
      const s = scale[0] + rnd() * (scale[1] - scale[0]);
      mats.push(new THREE.Matrix4().compose(
        new THREE.Vector3(x, heightAt(x, z), z),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * Math.PI * 2),
        new THREE.Vector3(s, s, s)
      ));
      if (color) colors.push(color(rnd));
    }
    const im = new THREE.InstancedMesh(geo, mat, mats.length);
    mats.forEach((m, k) => im.setMatrixAt(k, m));
    if (color) colors.forEach((c, k) => im.setColorAt(k, c));
    im.castShadow = shadow;
    im.receiveShadow = true;
    im.computeBoundingSphere();
    im.name = name;
    group.add(im);
    return im;
  };
  const bushMat = windMaterial({}, 0.03, 0.4);
  [11, 23, 37].forEach((s, i) => scatter(55, makeBush(s), bushMat, { pad: 1.4, scale: [0.7, 1.3], shadow: true, name: `Semak_${i}` }));
  [41, 53].forEach((s, i) => scatter(60, makeBush(s), bushMat, { inside: false, ring: 60, scale: [1.0, 1.8], name: `Semak_Luar_${i}` }));
  const grassMat = windMaterial({ side: THREE.DoubleSide, flatShading: false }, 0.18, 0.05);
  scatter(4200, makeGrassTuft(), grassMat, { pad: 0.5, scale: [0.7, 1.4], name: 'Rumput' });
  scatter(1600, makeGrassTuft(), grassMat, { inside: false, ring: 26, scale: [0.9, 1.6], name: 'Rumput_Luar' });
  const flowerPalette = [0xf2c94c, 0xe96f5c, 0xffffff, 0xd98ad8, 0xf29b38];
  scatter(360, makeFlower(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), {
    pad: 0.7, scale: [0.8, 1.3], name: 'Bunga',
    color: (r) => new THREE.Color(flowerPalette[Math.floor(r() * flowerPalette.length)])
  });
  const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.93 });
  [3, 5, 9].forEach((s, i) => scatter(26, makeRock(s), rockMat, { pad: 1.0, scale: [0.5, 1.4], shadow: true, name: `Batu_${i}` }));
  [13, 17].forEach((s, i) => scatter(40, makeRock(s), rockMat, { inside: false, ring: 50, scale: [1.2, 3.2], name: `Batu_Luar_${i}` }));

  /* ---------- PAGAR KAYU di batas desa ---------- */
  const postGeo = colorize(new THREE.BoxGeometry(0.14, 1.05, 0.14).translate(0, 0.52, 0), 0x6b4527, 0.08, rnd);
  const railGeo = colorize(new THREE.BoxGeometry(2.0, 0.08, 0.06), 0x7a5232, 0.08, rnd);
  const posts = [];
  const rails = [];
  const fenceLine = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.floor(len / 2);
    const ang = Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i <= n; i++) {
      const t = i / Math.max(1, n);
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      if (blocked(x, z, 0.4)) continue;
      posts.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -ang + rnd() * 0.1), new THREE.Vector3(1, 0.9 + rnd() * 0.2, 1)));
      if (i < n) {
        const mx = x + ((x1 - x0) / n) * 0.5;
        const mz = z + ((z1 - z0) / n) * 0.5;
        if (blocked(mx, mz, 0.4)) continue;
        [0.42, 0.82].forEach((h) => {
          rails.push(new THREE.Matrix4().compose(new THREE.Vector3(mx, h, mz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -ang), new THREE.Vector3(1, 1, 1)));
        });
      }
    }
  };
  const fi = 0.6;
  fenceLine(B.minX + fi, B.maxZ - fi, B.maxX - fi, B.maxZ - fi);
  fenceLine(B.minX + fi, B.minZ + fi, B.minX + fi, B.maxZ - fi);
  fenceLine(B.maxX - fi, B.minZ + fi, B.maxX - fi, B.maxZ - fi);
  fenceLine(B.minX + fi, B.minZ + fi, B.maxX - fi, B.minZ + fi);
  const fenceMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 });
  [[postGeo, posts, 'Pagar_Tiang'], [railGeo, rails, 'Pagar_Palang']].forEach(([geo, list, name]) => {
    const im = new THREE.InstancedMesh(geo, fenceMat, list.length);
    list.forEach((m, k) => im.setMatrixAt(k, m));
    im.castShadow = true;
    im.receiveShadow = true;
    im.computeBoundingSphere();
    im.name = name;
    group.add(im);
  });

  /* ---------- DESA DI KEJAUHAN: Tongkonan & lumbung ---------- */
  const villageExtras = [];
  if (tongkonanModel) {
    // Salinan visual Tongkonan (tanpa lampu & interaksi) membentuk deretan rumah adat
    const spots = [
      { x: -15.5, z: -27, s: 0.62, ry: 0 },
      { x: 17.5, z: -27, s: 0.62, ry: 0 }
    ];
    spots.forEach((sp, i) => {
      const source = tongkonanModel.clone(true);
      const lights = [];
      source.traverse((o) => { if (o.isLight) lights.push(o); });
      lights.forEach((l) => l.removeFromParent());
      // gabungkan (static batching) per material agar 111 mesh menjadi beberapa draw call saja
      source.position.set(0, 0, 0);
      source.rotation.set(0, 0, 0);
      source.scale.set(1, 1, 1);
      source.matrixAutoUpdate = true;
      source.updateMatrixWorld(true);
      const clone = bakeStatic(source);
      clone.name = `Tongkonan_Desa_${i + 1}`;
      // pusatkan pada tapak rumah aslinya
      const b0 = new THREE.Box3().setFromObject(clone);
      const offX = (b0.min.x + b0.max.x) / 2;
      const offZ = (b0.min.z + b0.max.z) / 2;
      clone.children.forEach((m) => m.geometry.translate(-offX, 0, -offZ));
      clone.scale.setScalar(sp.s * (tongkonanModel.scale?.x || 1));
      clone.position.set(sp.x, 0, sp.z);
      clone.rotation.y = sp.ry;
      clone.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(clone);
      group.add(clone);
      villageExtras.push(clone);
      if (collision?.addBox) {
        // collider badan rumah (lebih sempit dari bounding box atap tanduk)
        const cx = (box.min.x + box.max.x) / 2;
        const cz = (box.min.z + box.max.z) / 2;
        const hw = (box.max.x - box.min.x) * 0.32;
        const hd = (box.max.z - box.min.z) * 0.3;
        collision.addBox(cx - hw, cz - hd, cx + hw, cz + hd, `tongkonan_desa_${i}`, 0, 8);
      }
    });
  }
  // lumbung padi (alang) berjajar menghadap rumah adat
  [[-11.5, -8.4, 0.2], [11.8, -8.8, -0.2], [-22.5, -14, 0.1], [25.5, -14, -0.15]].forEach(([x, z, ry], i) => {
    if (blocked(x, z, 0.5)) return;
    const a = makeAlang();
    a.position.set(x, 0, z);
    a.rotation.y = ry;
    a.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    group.add(a);
    collision?.addBox?.(x - 1.25, z - 1.45, x + 1.25, z + 1.45, `alang_${i}`, 0, 4);
  });

  /* ---------- LANGIT, MATAHARI, AWAN ---------- */
  const skyGeo = new THREE.SphereGeometry(205, 32, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x4f8fd0) },
      mid: { value: new THREE.Color(0x9fcbe6) },
      horizon: { value: new THREE.Color(0xc9dadd) },
      sunDir: { value: new THREE.Vector3(22, 34, 24).normalize() }
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sunDir; varying vec3 vDir;
      void main(){
        float h = clamp(vDir.y, -0.2, 1.0);
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.18, h));
        // di bawah cakrawala: perbukitan jauh berkabut (tidak lagi putih terang)
        col = mix(col, vec3(0.42, 0.53, 0.47), smoothstep(0.0, -0.06, vDir.y));
        col = mix(col, top, smoothstep(0.18, 0.75, h));
        float sun = max(dot(normalize(vDir), sunDir), 0.0);
        col += vec3(1.0, 0.88, 0.62) * (pow(sun, 600.0) * 1.6 + pow(sun, 12.0) * 0.18);
        gl_FragColor = vec4(col, 1.0);
      }`
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.name = 'Langit';
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  group.add(sky);

  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, transparent: true, opacity: 0.92, fog: false });
  const clouds = [];
  for (let i = 0; i < 14; i++) {
    const parts = [];
    const n = 4 + Math.floor(rnd() * 4);
    for (let k = 0; k < n; k++) {
      const g = new THREE.IcosahedronGeometry(3 + rnd() * 3, 0);
      g.scale(1.6, 0.75, 1.1);
      g.translate((k - n / 2) * 4 + rnd() * 2, rnd() * 1.5, (rnd() - 0.5) * 4);
      parts.push(g);
    }
    const c = new THREE.Mesh(mergeGeometries(parts.map((g) => g.index ? g.toNonIndexed() : g)), cloudMat);
    const a = rnd() * Math.PI * 2;
    const r = 40 + rnd() * 80;
    c.position.set(Math.cos(a) * r, 64 + rnd() * 20, Math.sin(a) * r);
    c.userData.speed = 0.6 + rnd() * 0.8;
    c.name = `Awan_${i}`;
    group.add(c);
    clouds.push(c);
  }

  scene.add(group);

  return {
    group,
    terrain,
    sky,
    heightAt,
    villageExtras,
    update(dt, elapsed) {
      WIND.time.value = elapsed;
      clouds.forEach((c) => {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 130) c.position.x = -130;
      });
    }
  };
}

export default buildVillageNature;
