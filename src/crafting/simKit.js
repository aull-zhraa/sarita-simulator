import * as THREE from 'three';

/**
 * simKit.js — utilitas bersama simulasi produksi Sarita (V1.12).
 *
 * Isi:
 *  - Sequencer      : antrean tween berbasis delta-time (tanpa setTimeout).
 *  - Tween helper   : lerp, easing.
 *  - createFoldedBlacu() : kain blacu terlipat prosedural (pengganti kain_blacu.glb).
 *  - ClothSheet     : kain simulasi yang dapat berubah bentuk & warna (CanvasTexture).
 *  - buildTungku()  : tungku tiga batu + kayu bakar + api + cahaya.
 *  - makeToolPivot(): membuat pivot alat panjang (sendok, bambu, pensil) dengan ujung di origin.
 */

export const ease = (t) => t * t * (3 - 2 * t);
export const easeOut = (t) => 1 - (1 - t) * (1 - t);
export const clamp01 = (t) => Math.max(0, Math.min(1, t));
export const lerp = (a, b, t) => a + (b - a) * t;

/* ------------------------------------------------------------------ */
/* SEQUENCER                                                           */
/* ------------------------------------------------------------------ */

/**
 * Antrean langkah animasi. Setiap langkah: { duration, update(t), start(), end() }.
 * - Berjalan dengan delta time dari Engine (konsisten di semua FPS).
 * - flush() menyelesaikan seluruh langkah secara instan (dipakai ketika pemain
 *   keluar dari simulasi) sehingga state logika TIDAK pernah tertinggal setengah jalan.
 */
export class Sequencer {
  constructor() {
    this.queue = [];
    this.current = null;
    this.elapsed = 0;
  }

  get busy() {
    return Boolean(this.current) || this.queue.length > 0;
  }

  /** steps: array langkah atau fungsi. Mengembalikan this agar dapat dirangkai. */
  run(steps) {
    for (const s of steps) {
      if (!s) continue;
      this.queue.push(typeof s === 'function' ? { duration: 0, end: s } : s);
    }
    return this;
  }

  _begin() {
    this.current = this.queue.shift() || null;
    this.elapsed = 0;
    if (this.current) this.current.start?.();
  }

  update(dt) {
    let guard = 0;
    if (!this.current) this._begin();
    while (this.current && guard++ < 64) {
      const step = this.current;
      const dur = Math.max(0, step.duration || 0);
      this.elapsed += dt;
      dt = 0;
      const t = dur === 0 ? 1 : clamp01(this.elapsed / dur);
      step.update?.(t);
      if (t < 1) break;
      step.end?.();
      this._begin();
    }
  }

  flush() {
    let guard = 0;
    if (!this.current) this._begin();
    while (this.current && guard++ < 512) {
      this.current.update?.(1);
      this.current.end?.();
      this._begin();
    }
    this.queue.length = 0;
    this.current = null;
  }

  clear() {
    this.queue.length = 0;
    this.current = null;
  }
}

/** Tween posisi/rotasi objek dari keadaan saat langkah dimulai menuju target. */
export function moveTo(object, { pos, rot, scale } = {}, duration = 0.5, easing = ease) {
  let p0, r0, s0;
  return {
    duration,
    start() {
      p0 = object.position.clone();
      r0 = object.rotation.clone();
      s0 = object.scale.clone();
    },
    update(t) {
      const e = easing(t);
      if (pos) object.position.lerpVectors(p0, pos, e);
      if (rot) {
        object.rotation.set(
          lerp(r0.x, rot.x ?? r0.x, e),
          lerp(r0.y, rot.y ?? r0.y, e),
          lerp(r0.z, rot.z ?? r0.z, e)
        );
      }
      if (scale) {
        const sv = typeof scale === 'number' ? new THREE.Vector3(scale, scale, scale) : scale;
        object.scale.lerpVectors(s0, sv, e);
      }
    }
  };
}

export function wait(duration, update) {
  return { duration, update };
}

/* ------------------------------------------------------------------ */
/* TEKSTUR KATUN / BLACU                                               */
/* ------------------------------------------------------------------ */

let _cottonCanvas = null;

/** Kanvas tenunan katun halus (dipakai ulang). */
export function getCottonCanvas() {
  if (_cottonCanvas) return _cottonCanvas;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f1e6cf';
  g.fillRect(0, 0, 256, 256);
  // serat lusi & pakan
  for (let y = 0; y < 256; y += 2) {
    g.fillStyle = `rgba(120,96,60,${0.035 + ((y * 7) % 5) * 0.006})`;
    g.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 2) {
    g.fillStyle = `rgba(255,250,236,${0.05 + ((x * 3) % 4) * 0.01})`;
    g.fillRect(x, 0, 1, 256);
  }
  // bintik serat kapas alami (blacu tidak diputihkan)
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 520; i++) {
    g.fillStyle = `rgba(${110 + rnd() * 40},${85 + rnd() * 30},${50 + rnd() * 20},${0.12 + rnd() * 0.2})`;
    g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1);
  }
  _cottonCanvas = c;
  return c;
}

export function createCottonTexture(repeat = 2) {
  const tex = new THREE.CanvasTexture(getCottonCanvas());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 4;
  return tex;
}

/* ------------------------------------------------------------------ */
/* KAIN BLACU TERLIPAT (pengganti kain_blacu.glb)                       */
/* ------------------------------------------------------------------ */

/**
 * Membuat kain blacu terlipat prosedural (satuan meter, dasar di y = 0).
 * Terdiri dari beberapa lapisan lembaran tipis dengan kerutan, tepi lipatan
 * melengkung (bukan balok), dan ujung kain yang sedikit terbuka.
 */
export function createFoldedBlacu({ width = 0.34, depth = 0.25, layers = 6, color = 0xefe3c8 } = {}) {
  const group = new THREE.Group();
  group.name = 'Kain_Blacu_Terlipat';
  const tex = createCottonTexture(1.5);
  const mat = new THREE.MeshStandardMaterial({ color, map: tex, roughness: 0.97, metalness: 0, side: THREE.DoubleSide });
  const edgeMat = mat.clone();
  edgeMat.color = new THREE.Color(color).multiplyScalar(0.9);

  // Lipatan akordeon: lapisan kain ditumpuk, setiap pasang lapisan disambung
  // tepi lipatan melengkung bergantian di depan dan belakang.
  const gap = 0.0085;
  const wr = (x, z, k) =>
    Math.sin(x * 31 + k * 1.7) * 0.003 + Math.sin(z * 23 + x * 9 + k) * 0.0024 + Math.sin((x + z) * 57 + k * 3) * 0.0012;
  const ys = [];
  for (let i = 0; i < layers; i++) {
    const y = gap * (i + 0.5) + Math.sin(i * 1.3) * 0.0006;
    ys.push(y);
    const w = width * (1 - (i % 3) * 0.006);
    const geo = new THREE.PlaneGeometry(w, depth, 24, 16);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const x = pos.getX(v);
      const z = pos.getZ(v);
      // sedikit menggembung di tengah, tepi samping melengkung turun (kain lunak)
      const ex = Math.abs(x) / (w / 2);
      const bulge = (1 - ex * ex) * 0.0025 * (i / layers);
      const droop = ex > 0.9 ? -(ex - 0.9) * 0.025 : 0;
      // garis lipatan tengah pada lapisan teratas
      const crease = i === layers - 1 ? -0.0035 * Math.exp(-((x / 0.012) ** 2)) : 0;
      pos.setY(v, wr(x, z, i) + bulge + droop + crease);
    }
    geo.computeVertexNormals();
    const sheet = new THREE.Mesh(geo, mat);
    sheet.position.set(Math.sin(i * 2.1) * 0.004, y, Math.cos(i * 1.7) * 0.003);
    sheet.castShadow = true;
    sheet.receiveShadow = true;
    group.add(sheet);
  }
  // tepi lipatan antar-lapisan (setengah tabung)
  for (let i = 0; i < layers - 1; i++) {
    const r = (ys[i + 1] - ys[i]) / 2;
    const geo = new THREE.CylinderGeometry(r, r, width * 0.99, 12, 8, true, 0, Math.PI);
    const p = geo.attributes.position;
    for (let v = 0; v < p.count; v++) p.setX(v, p.getX(v) + Math.sin(p.getY(v) * 37 + i) * 0.0009);
    geo.rotateY(-Math.PI / 2); // sisi lengkung menghadap +Z
    geo.rotateZ(Math.PI / 2);  // sumbu sepanjang X
    geo.computeVertexNormals();
    const fold = new THREE.Mesh(geo, edgeMat);
    const front = i % 2 === 0;
    fold.position.set(0, (ys[i] + ys[i + 1]) / 2, front ? depth / 2 : -depth / 2);
    if (!front) fold.rotation.y = Math.PI;
    fold.castShadow = true;
    group.add(fold);
  }
  // sudut kain teratas sedikit terangkat agar terlihat lembut
  const flapGeo = new THREE.PlaneGeometry(width * 0.28, depth * 0.22, 6, 4);
  flapGeo.rotateX(-Math.PI / 2);
  const flp = flapGeo.attributes.position;
  for (let v = 0; v < flp.count; v++) flp.setY(v, Math.max(0, flp.getX(v) + width * 0.14) * 0.07);
  flapGeo.computeVertexNormals();
  const flap = new THREE.Mesh(flapGeo, mat);
  flap.position.set(width * 0.34, ys[layers - 1] + 0.002, -depth * 0.37);
  flap.rotation.y = 0.5;
  group.add(flap);

  group.userData.isProceduralBlacu = true;
  return group;
}

/* ------------------------------------------------------------------ */
/* KAIN SIMULASI (berubah bentuk & warna)                              */
/* ------------------------------------------------------------------ */

const IVORY = new THREE.Color('#efe3c8');

/**
 * ClothSheet: lembaran kain dengan grid vertex yang dibentuk ulang setiap frame
 * dari campuran beberapa "bentuk" (flat, hang, gather, drape). Permukaan memakai
 * CanvasTexture sehingga warna celupan, garis pola pensil, dan sapuan pewarna
 * benar-benar muncul pada bidang kain (mengikuti UV).
 */
export class ClothSheet {
  constructor({ width = 1.62, height = 0.9, segX = 40, segY = 22, texW = 1024, texH = 568 } = {}) {
    this.width = width;
    this.height = height;
    this.baseWidth = width;
    this.segX = segX;
    this.segY = segY;
    this.time = 0;
    this.wrinkle = 1;
    this.barRadius = 0.05;
    this.gatherWidth = 0.45;
    this.wetness = 0;

    this.geometry = new THREE.PlaneGeometry(1, 1, segX, segY);
    this.uvs = [];
    const uv = this.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) this.uvs.push([uv.getX(i), uv.getY(i)]);

    this.canvas = document.createElement('canvas');
    this.canvas.width = texW;
    this.canvas.height = texH;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;

    this.material = new THREE.MeshStandardMaterial({
      map: this.texture,
      roughness: 0.95,
      metalness: 0,
      side: THREE.DoubleSide
    });
    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.name = 'Kain_Simulasi';
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;

    // Lapisan tekstur
    this.dyeColor = new THREE.Color('#b8894f');
    this.dyeLevel = 0;
    this.patternCanvas = null;   // garis pensil
    this.patternAlpha = 0;
    this.patternProgress = 1;
    this.revealCanvas = null;    // gambar akhir (tepi + motif)
    this.maskCanvas = document.createElement('canvas');
    this.maskCanvas.width = texW;
    this.maskCanvas.height = texH;
    this.maskCtx = this.maskCanvas.getContext('2d');
    this.tmpCanvas = document.createElement('canvas');
    this.tmpCanvas.width = texW;
    this.tmpCanvas.height = texH;
    this.tmpCtx = this.tmpCanvas.getContext('2d');

    // grid cakupan untuk validasi pewarnaan
    this.gridW = 96;
    this.gridH = 54;
    this.painted = new Uint8Array(this.gridW * this.gridH);
    this.zone = new Uint8Array(this.gridW * this.gridH); // 1 = tepi, 2 = motif, 0 = lain
    this.borderFrac = 0.1;
    this.buildZones();

    this.weights = { flat: 1, hang: 0, gather: 0, drape: 0 };
    this.fromWeights = { ...this.weights };
    this.toWeights = { ...this.weights };
    this.blendT = 1;
    this.blendDur = 0.0001;

    this.dirty = true;
    this.redrawTexture();
    this.updateGeometry(0);
  }

  /* ---------- bentuk ---------- */

  setShape(name, duration = 0.6) {
    this.fromWeights = { ...this.currentWeights() };
    this.toWeights = { flat: 0, hang: 0, gather: 0, drape: 0, [name]: 1 };
    this.blendT = 0;
    this.blendDur = Math.max(0.0001, duration);
    this.shapeName = name;
  }

  currentWeights() {
    const e = ease(clamp01(this.blendT));
    const w = {};
    for (const k of Object.keys(this.toWeights)) w[k] = lerp(this.fromWeights[k] || 0, this.toWeights[k] || 0, e);
    return w;
  }

  wrinkleAt(u, v) {
    const t = this.time;
    return (
      Math.sin(u * 19.0 + v * 3.1) * 0.006 +
      Math.sin(v * 13.0 + u * 7.0 + 1.3) * 0.005 +
      Math.sin((u - v) * 41.0) * 0.002
    ) * this.wrinkle + Math.sin(t * 1.3 + u * 6) * 0.0006;
  }

  shapeFlat(u, v, out) {
    const W = this.width;
    const H = this.height;
    out.set((u - 0.5) * W, this.wrinkleAt(u, v) + 0.004, -(v - 0.5) * H);
  }

  shapeHang(u, v, out) {
    const W = this.width * 0.94;
    const H = this.height;
    const d = 1 - v; // 0 di tepi atas (dipegang)
    const sway = Math.sin(this.time * 1.6 + d * 2.2) * 0.02 * d;
    const pleat = Math.sin(u * Math.PI * 6) * 0.028 * (0.35 + d * 0.65);
    out.set((u - 0.5) * W * (1 - d * 0.06), -d * H, pleat + sway + this.wrinkleAt(u, v) * 0.6);
  }

  shapeGather(u, v, out) {
    // Kain dikumpulkan (dicelup ke ember): lebar mengecil, lipatan zig-zag dalam.
    const W = this.gatherWidth;
    const H = this.height * 0.62;
    const d = 1 - v;
    const a = u * Math.PI * 9;
    out.set((u - 0.5) * W, -d * H, Math.sin(a) * W * 0.22 * (0.4 + d * 0.6) + Math.cos(d * 7 + u * 3) * 0.015);
  }

  shapeDrape(u, v, out) {
    // Kain dijemur melintang pada batang rak (batang sepanjang sumbu X di origin).
    const W = this.width;
    const H = this.height;
    const r = this.barRadius;
    const dist = (v - 0.5) * H;
    const arc = (Math.PI / 2) * r;
    let y;
    let z;
    if (Math.abs(dist) <= arc) {
      const th = dist / r;
      z = Math.sin(th) * r;
      y = Math.cos(th) * r;
    } else {
      const s = Math.sign(dist);
      z = s * r;
      y = -(Math.abs(dist) - arc);
    }
    const hangDepth = Math.max(0, -y);
    const sway = Math.sin(this.time * 1.2 + u * 2.4) * 0.012 * hangDepth;
    out.set((u - 0.5) * W, y + this.wrinkleAt(u, v) * 0.4, z + Math.sign(z || 1) * (sway + Math.sin(u * 23) * 0.006 * hangDepth));
  }

  updateGeometry(dt) {
    this.time += dt;
    if (this.blendT < 1) this.blendT = Math.min(1, this.blendT + dt / this.blendDur);
    const w = this.currentWeights();
    const pos = this.geometry.attributes.position;
    const tmp = new THREE.Vector3();
    const acc = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const [u, v] = this.uvs[i];
      acc.set(0, 0, 0);
      if (w.flat > 1e-4) { this.shapeFlat(u, v, tmp); acc.addScaledVector(tmp, w.flat); }
      if (w.hang > 1e-4) { this.shapeHang(u, v, tmp); acc.addScaledVector(tmp, w.hang); }
      if (w.gather > 1e-4) { this.shapeGather(u, v, tmp); acc.addScaledVector(tmp, w.gather); }
      if (w.drape > 1e-4) { this.shapeDrape(u, v, tmp); acc.addScaledVector(tmp, w.drape); }
      pos.setXYZ(i, acc.x, acc.y, acc.z);
    }
    pos.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.geometry.computeBoundingSphere();
    this.geometry.computeBoundingBox();
    // kilap basah setelah dicelup
    this.material.roughness = 0.95 - this.wetness * 0.45;
    if (this.dirty) {
      this.redrawTexture();
      this.dirty = false;
    }
  }

  /* ---------- tekstur ---------- */

  currentBaseColor() {
    const c = IVORY.clone().lerp(this.dyeColor, this.dyeLevel);
    // kain basah terlihat lebih gelap
    c.multiplyScalar(1 - this.wetness * 0.18);
    return c;
  }

  redrawTexture() {
    const g = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.fillStyle = `#${this.currentBaseColor().getHexString()}`;
    g.fillRect(0, 0, W, H);
    // tenunan katun
    g.globalAlpha = 0.55;
    g.globalCompositeOperation = 'multiply';
    const cotton = getCottonCanvas();
    for (let x = 0; x < W; x += 256) for (let y = 0; y < H; y += 256) g.drawImage(cotton, x, y);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    // garis pola pensil
    if (this.patternCanvas && this.patternAlpha > 0 && this.patternProgress > 0) {
      g.save();
      g.beginPath();
      g.rect(0, 0, W * clamp01(this.patternProgress), H);
      g.clip();
      g.globalAlpha = this.patternAlpha;
      g.drawImage(this.patternCanvas, 0, 0, W, H);
      g.restore();
      g.globalAlpha = 1;
    }
    // warna/motif yang sudah dioleskan
    if (this.revealCanvas) {
      this.tmpCtx.globalCompositeOperation = 'source-over';
      this.tmpCtx.clearRect(0, 0, W, H);
      this.tmpCtx.drawImage(this.revealCanvas, 0, 0, W, H);
      this.tmpCtx.globalCompositeOperation = 'destination-in';
      this.tmpCtx.drawImage(this.maskCanvas, 0, 0);
      this.tmpCtx.globalCompositeOperation = 'source-over';
      g.globalAlpha = 0.97;
      g.drawImage(this.tmpCanvas, 0, 0);
      g.globalAlpha = 1;
    }
    this.texture.needsUpdate = true;
  }

  markDirty() {
    this.dirty = true;
  }

  /** Zona: tepi (pinggiran) dan bidang motif, dalam koordinat UV. */
  zoneRects() {
    const b = this.borderFrac;
    const bu = b * (this.height / this.baseWidth);
    const m = 0.03;
    return {
      border: { bu, bv: b },
      motif: { u0: bu + m, u1: 1 - bu - m, v0: b + m * 1.6, v1: 1 - b - m * 1.6 }
    };
  }

  buildZones() {
    const { border, motif } = this.zoneRects();
    for (let gy = 0; gy < this.gridH; gy++) {
      for (let gx = 0; gx < this.gridW; gx++) {
        const u = (gx + 0.5) / this.gridW;
        const v = (gy + 0.5) / this.gridH;
        let z = 0;
        if (u < border.bu || u > 1 - border.bu || v < border.bv || v > 1 - border.bv) z = 1;
        else if (u > motif.u0 && u < motif.u1 && v > motif.v0 && v < motif.v1) z = 2;
        this.zone[gy * this.gridW + gx] = z;
      }
    }
  }

  coverage(zoneId) {
    let total = 0;
    let done = 0;
    for (let i = 0; i < this.zone.length; i++) {
      if (this.zone[i] !== zoneId) continue;
      total++;
      if (this.painted[i]) done++;
    }
    return total ? done / total : 0;
  }

  /**
   * Oles pewarna pada titik UV. Hanya zona yang diizinkan yang terwarnai
   * (tepi dulu, kemudian motif). Mengembalikan jumlah sel baru yang terwarnai.
   */
  paintAt(u, v, radiusUV, zoneId) {
    const W = this.canvas.width;
    const H = this.canvas.height;
    const { border, motif } = this.zoneRects();
    const px = u * W;
    const py = (1 - v) * H;
    const r = radiusUV * H;
    const g = this.maskCtx;
    g.save();
    g.beginPath();
    if (zoneId === 1) {
      // klip: bidang luar dikurangi bidang dalam
      g.rect(0, 0, W, H);
      g.rect(border.bu * W, border.bv * H, (1 - 2 * border.bu) * W, (1 - 2 * border.bv) * H);
      g.clip('evenodd');
    } else {
      g.rect(motif.u0 * W, (1 - motif.v1) * H, (motif.u1 - motif.u0) * W, (motif.v1 - motif.v0) * H);
      g.clip();
    }
    const grad = g.createRadialGradient(px, py, r * 0.15, px, py, r);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.7, 'rgba(255,255,255,0.85)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(px, py, r, 0, Math.PI * 2);
    g.fill();
    g.restore();

    let added = 0;
    const rgx = Math.ceil(radiusUV * (H / W) * this.gridW) + 1;
    const rgy = Math.ceil(radiusUV * this.gridH) + 1;
    const cx = Math.floor(u * this.gridW);
    const cy = Math.floor(v * this.gridH);
    for (let gy = cy - rgy; gy <= cy + rgy; gy++) {
      for (let gx = cx - rgx; gx <= cx + rgx; gx++) {
        if (gx < 0 || gy < 0 || gx >= this.gridW || gy >= this.gridH) continue;
        const idx = gy * this.gridW + gx;
        if (this.zone[idx] !== zoneId || this.painted[idx]) continue;
        const du = ((gx + 0.5) / this.gridW - u) * (W / H);
        const dv = (gy + 0.5) / this.gridH - v;
        if (du * du + dv * dv <= radiusUV * radiusUV * 0.8) {
          this.painted[idx] = 1;
          added++;
        }
      }
    }
    this.dirty = true;
    return added;
  }

  /** Isi seluruh zona (dipakai saat memulihkan progres tersimpan). */
  fillZone(zoneId, fraction = 1) {
    const { border, motif } = this.zoneRects();
    const W = this.canvas.width;
    const H = this.canvas.height;
    const g = this.maskCtx;
    g.fillStyle = '#fff';
    if (zoneId === 1) {
      g.save();
      g.beginPath();
      g.rect(0, 0, W, H);
      g.rect(border.bu * W, border.bv * H, (1 - 2 * border.bu) * W, (1 - 2 * border.bv) * H);
      g.clip('evenodd');
      g.fillRect(0, 0, W, H);
      g.restore();
    } else {
      g.fillRect(motif.u0 * W, (1 - motif.v1) * H, (motif.u1 - motif.u0) * W * fraction, (motif.v1 - motif.v0) * H);
    }
    for (let i = 0; i < this.zone.length; i++) if (this.zone[i] === zoneId) this.painted[i] = 1;
    this.dirty = true;
  }

  resetPaint() {
    this.maskCtx.clearRect(0, 0, this.maskCanvas.width, this.maskCanvas.height);
    this.painted.fill(0);
    this.dirty = true;
  }

  /**
   * Siapkan motif: gambar akhir (tepi merah + motif) dan garis pola pensil
   * yang diturunkan dari tepi-tepi gambar motif. image = HTMLImageElement motif.
   */
  setMotifImage(image, { borderColor = '#7a2620', stripe = '#d9a443' } = {}) {
    const W = this.canvas.width;
    const H = this.canvas.height;
    const { border, motif } = this.zoneRects();

    // --- gambar akhir ---
    const reveal = document.createElement('canvas');
    reveal.width = W;
    reveal.height = H;
    const r = reveal.getContext('2d');
    r.fillStyle = borderColor;
    r.fillRect(0, 0, W, H);
    // garis emas tipis di bagian dalam tepi
    r.strokeStyle = stripe;
    r.lineWidth = Math.max(3, H * 0.012);
    const inset = border.bv * H * 0.55;
    r.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
    // pinggiran pola gigi (khas tepi kain)
    r.fillStyle = stripe;
    const step = H * 0.045;
    for (let x = step; x < W - step; x += step * 1.6) {
      r.fillRect(x, border.bv * H * 0.2, step * 0.45, step * 0.45);
      r.fillRect(x, H - border.bv * H * 0.2 - step * 0.45, step * 0.45, step * 0.45);
    }
    const mx = motif.u0 * W;
    const my = (1 - motif.v1) * H;
    const mw = (motif.u1 - motif.u0) * W;
    const mh = (motif.v1 - motif.v0) * H;
    if (image && image.width) {
      // gambar motif berorientasi potret -> diputar agar mengikuti panjang kain
      r.save();
      r.beginPath();
      r.rect(mx, my, mw, mh);
      r.clip();
      r.translate(mx + mw / 2, my + mh / 2);
      r.rotate(-Math.PI / 2);
      const scale = Math.max(mh / image.width, mw / image.height);
      r.drawImage(image, (-image.width * scale) / 2, (-image.height * scale) / 2, image.width * scale, image.height * scale);
      r.restore();
    } else {
      r.fillStyle = '#9e3028';
      r.fillRect(mx, my, mw, mh);
    }
    this.revealCanvas = reveal;

    // --- garis pola (deteksi tepi sederhana pada resolusi rendah) ---
    const lw = 256;
    const lh = Math.round((lw * H) / W);
    const low = document.createElement('canvas');
    low.width = lw;
    low.height = lh;
    const l = low.getContext('2d');
    l.drawImage(reveal, 0, 0, lw, lh);
    const src = l.getImageData(0, 0, lw, lh);
    const out = l.createImageData(lw, lh);
    const lum = (i) => src.data[i] * 0.3 + src.data[i + 1] * 0.59 + src.data[i + 2] * 0.11;
    for (let y = 1; y < lh - 1; y++) {
      for (let x = 1; x < lw - 1; x++) {
        const i = (y * lw + x) * 4;
        const gx = lum(i + 4) - lum(i - 4);
        const gy = lum(i + lw * 4) - lum(i - lw * 4);
        const m = Math.hypot(gx, gy);
        const a = m > 70 ? Math.min(255, (m - 70) * 3) : 0;
        out.data[i] = 70;
        out.data[i + 1] = 62;
        out.data[i + 2] = 58;
        out.data[i + 3] = a;
      }
    }
    l.putImageData(out, 0, 0);
    const pattern = document.createElement('canvas');
    pattern.width = W;
    pattern.height = H;
    const p = pattern.getContext('2d');
    p.imageSmoothingEnabled = true;
    p.drawImage(low, 0, 0, W, H);
    this.patternCanvas = pattern;
    this.dirty = true;
  }

  /** Hasil akhir (untuk galeri) dalam orientasi potret. */
  exportPortraitDataUrl(w = 256, h = 512) {
    this.redrawTexture();
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.translate(w / 2, h / 2);
    g.rotate(Math.PI / 2);
    g.drawImage(this.canvas, -h / 2, -w / 2, h, w);
    // JPEG agar data kain di galeri hemat localStorage (±20–40 kB per kain)
    return c.toDataURL('image/jpeg', 0.88);
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.texture.dispose();
  }
}

/* ------------------------------------------------------------------ */
/* TUNGKU TIGA BATU + API                                              */
/* ------------------------------------------------------------------ */

/**
 * Tungku tradisional (tiga batu penyangga) dengan kayu bakar, api, bara, dan
 * cahaya. Satuan lokal simulasi. Mengembalikan { group, potSeatY, fire }.
 */
export function buildTungku({ radius = 0.5, stoneH = 0.4 } = {}) {
  const group = new THREE.Group();
  group.name = 'Tungku_Tiga_Batu';
  const clay = new THREE.MeshStandardMaterial({ color: 0x6b3d26, roughness: 0.95 });
  const ash = new THREE.MeshStandardMaterial({ color: 0x3a332e, roughness: 1 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5d5853, roughness: 0.92 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1b, roughness: 0.95 });

  // alas tanah liat
  const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.12, radius * 1.18, 0.07, 28), clay);
  base.position.y = 0.035;
  base.receiveShadow = true;
  group.add(base);
  const ashDisc = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.7, radius * 0.72, 0.012, 24), ash);
  ashDisc.position.y = 0.075;
  group.add(ashDisc);

  // tiga batu: dua di belakang, satu di depan-kiri sehingga api terlihat dari depan
  const angles = [Math.PI * 0.95, Math.PI * 1.55, Math.PI * 0.25];
  angles.forEach((a, i) => {
    const g = new THREE.DodecahedronGeometry(1, 1);
    const p = g.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const k = 1 + Math.sin(p.getX(v) * 5 + i) * 0.08 + Math.cos(p.getZ(v) * 4 + i) * 0.06;
      p.setXYZ(v, p.getX(v) * k, p.getY(v), p.getZ(v) * k);
    }
    g.computeVertexNormals();
    const s = new THREE.Mesh(g, stoneMat);
    s.scale.set(radius * 0.26, stoneH / 2, radius * 0.24);
    s.position.set(Math.cos(a) * radius * 0.72, 0.07 + stoneH / 2, -Math.sin(a) * radius * 0.72);
    s.rotation.y = a;
    s.castShadow = true;
    s.receiveShadow = true;
    group.add(s);
  });

  // kayu bakar menyilang, ujungnya menjulur ke depan
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, radius * 1.7, 8), woodMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = -0.5 + i * 0.33;
    log.position.set(0, 0.11 + (i % 2) * 0.03, 0.08);
    log.castShadow = true;
    group.add(log);
  }

  // bara
  const emberMat = new THREE.MeshStandardMaterial({ color: 0x2a0d05, emissive: 0xff4a10, emissiveIntensity: 0.0, roughness: 0.8 });
  const embers = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.38, radius * 0.42, 0.03, 18), emberMat);
  embers.position.y = 0.1;
  group.add(embers);

  // api: beberapa kerucut additive dengan flicker
  const fireGroup = new THREE.Group();
  fireGroup.position.y = 0.12;
  const flames = [];
  const flameColors = [0xff5a14, 0xff8a24, 0xffc04a];
  for (let i = 0; i < 9; i++) {
    const layer = i % 3;
    const geo = new THREE.ConeGeometry(0.07 - layer * 0.015, 0.3 - layer * 0.06, 10, 1, true);
    geo.translate(0, (0.3 - layer * 0.06) / 2, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: flameColors[layer],
      transparent: true,
      opacity: 0.75 - layer * 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const f = new THREE.Mesh(geo, mat);
    const a = (i / 9) * Math.PI * 2;
    const rr = layer === 2 ? 0.02 : 0.09;
    f.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
    f.userData.phase = i * 1.7;
    f.userData.baseScale = 0.85 + (i % 4) * 0.08;
    fireGroup.add(f);
    flames.push(f);
  }
  // lidah api di depan (terlihat di antara batu, di bawah wadah)
  for (let i = 0; i < 4; i++) {
    const geo = new THREE.ConeGeometry(0.05, 0.22, 8, 1, true);
    geo.translate(0, 0.11, 0);
    const mat = new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffa030 : 0xff6a1a, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const f = new THREE.Mesh(geo, mat);
    f.position.set((i - 1.5) * 0.08, 0, radius * 0.42 + (i % 2) * 0.05);
    f.rotation.x = 0.35;
    f.userData.phase = 10 + i * 2.3;
    f.userData.baseScale = 0.9;
    fireGroup.add(f);
    flames.push(f);
  }
  group.add(fireGroup);

  const light = new THREE.PointLight(0xff8a3a, 0, 3.2, 1.6);
  light.position.set(0, 0.3, 0.1);
  group.add(light);

  const potSeatY = 0.07 + stoneH * 0.96;
  let level = 0;
  let target = 0;
  let time = 0;

  const fire = {
    group: fireGroup,
    setOn(on) { target = on ? 1 : 0; },
    setLevel(v) { target = clamp01(v); },
    get level() { return level; },
    snap() { level = target; },
    update(dt) {
      time += dt;
      level += (target - level) * Math.min(1, dt * 3);
      fireGroup.visible = level > 0.02;
      emberMat.emissiveIntensity = 0.3 + level * 1.6;
      light.intensity = level * (3.2 + Math.sin(time * 17) * 0.5 + Math.sin(time * 7.3) * 0.4);
      flames.forEach((f) => {
        const ph = f.userData.phase;
        const s = f.userData.baseScale * level;
        f.scale.set(
          s * (0.9 + Math.sin(time * 11 + ph) * 0.1),
          s * (0.8 + Math.sin(time * 14 + ph * 1.3) * 0.22 + Math.sin(time * 5 + ph) * 0.1),
          s * (0.9 + Math.cos(time * 9 + ph) * 0.1)
        );
        f.rotation.y = time * 0.8 + ph;
        f.material.opacity = (0.55 + Math.sin(time * 13 + ph) * 0.15) * level;
      });
    }
  };

  return { group, potSeatY, fire, light };
}

/* ------------------------------------------------------------------ */
/* PIVOT ALAT PANJANG                                                  */
/* ------------------------------------------------------------------ */

/**
 * Membungkus visual alat panjang (sendok, bambu, pensil) ke pivot sehingga:
 *   - ujung kerja (mangkuk sendok / ujung bambu / ujung pensil) berada di origin,
 *   - badan alat menjulur ke +Y.
 * tipPattern: regex nama node ujung. Jika tidak ada, dipakai ujung yang lebih lebar.
 * Mengembalikan { pivot, length, thickness }.
 */
export function makeToolPivot(visual, tipPattern = null) {
  visual.updateMatrixWorld(true);
  const parentInv = new THREE.Matrix4().copy(visual.matrixWorld).invert();
  const box = new THREE.Box3();
  const tmp = new THREE.Box3();
  // bounding box dalam ruang lokal visual (tanpa transform grup induk)
  visual.traverse((n) => {
    if (!n.isMesh || !n.geometry) return;
    n.geometry.computeBoundingBox();
    tmp.copy(n.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(parentInv, n.matrixWorld));
    box.union(tmp);
  });
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const axis = size.x >= size.y && size.x >= size.z ? 'x' : size.y >= size.z ? 'y' : 'z';
  const length = size[axis];
  const others = ['x', 'y', 'z'].filter((a) => a !== axis).map((a) => size[a]);
  const thickness = Math.max(...others);

  // tentukan sisi ujung
  let tipSign = -1;
  let tipCenter = null;
  if (tipPattern) {
    const tb = new THREE.Box3();
    visual.traverse((n) => {
      if (!n.isMesh || !tipPattern.test(n.name || '')) return;
      n.geometry.computeBoundingBox();
      tmp.copy(n.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(parentInv, n.matrixWorld));
      tb.union(tmp);
    });
    if (!tb.isEmpty()) tipCenter = tb.getCenter(new THREE.Vector3());
  }
  if (tipCenter) tipSign = Math.sign(tipCenter[axis] - center[axis]) || -1;

  const inner = new THREE.Group();
  inner.add(visual);
  // reset transform visual relatif inner (skala tetap dipertahankan)
  const keepScale = visual.scale.clone();
  visual.position.set(0, 0, 0);
  visual.rotation.set(0, 0, 0);
  visual.scale.copy(keepScale);
  const sc = keepScale.x;

  // titik ujung dalam ruang visual
  const tipPoint = center.clone();
  tipPoint[axis] = tipSign > 0 ? box.max[axis] : box.min[axis];
  tipPoint.multiplyScalar(sc);

  // rotasi agar sumbu panjang -> +Y dengan ujung di bawah
  const dirToHandle = new THREE.Vector3();
  dirToHandle[axis] = -tipSign;
  const q = new THREE.Quaternion().setFromUnitVectors(dirToHandle, new THREE.Vector3(0, 1, 0));
  inner.quaternion.copy(q);
  inner.position.copy(tipPoint.applyQuaternion(q)).multiplyScalar(-1);

  const pivot = new THREE.Group();
  pivot.add(inner);
  return { pivot, length: length * sc, thickness: thickness * sc };
}

/* ------------------------------------------------------------------ */
/* WAJAN BESI CEKUNG (V1.14) — pengganti visual wajan.glb              */
/* ------------------------------------------------------------------ */

/** Registri material logam: env map pantulan dipasang sekali dari main.js. */
export const METAL_ENV = { texture: null, materials: new Set() };

export function registerMetalMaterial(material, intensity = 1) {
  material.userData.envIntensity = intensity;
  METAL_ENV.materials.add(material);
  if (METAL_ENV.texture) {
    material.envMap = METAL_ENV.texture;
    material.envMapIntensity = intensity;
    material.needsUpdate = true;
  }
  return material;
}

export function setMetalEnvironment(texture) {
  METAL_ENV.texture = texture;
  METAL_ENV.materials.forEach((m) => {
    m.envMap = texture;
    m.envMapIntensity = m.userData.envIntensity ?? 1;
    m.needsUpdate = true;
  });
}

let _ironTextures = null;
/** Tekstur besi tempa: map (warna & patina terbakar) + roughnessMap (goresan melingkar). */
function getIronTextures() {
  if (_ironTextures) return _ironTextures;
  const W = 512;
  const H = 256;
  const make = () => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    return c;
  };
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // Peta warna. U = keliling, V = sepanjang profil (0 = dasar luar ... 1 = dasar dalam)
  const col = make();
  const g = col.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#2b2724');   // dasar luar: jelaga
  grad.addColorStop(0.35, '#4a4541');
  grad.addColorStop(0.5, '#6d6760');  // bibir: logam lebih terang
  grad.addColorStop(0.62, '#48423d');
  grad.addColorStop(0.9, '#2f2a26');  // dasar dalam: patina gelap bekas pakai
  grad.addColorStop(1, '#231f1c');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) {
    const y = rnd() * H;
    g.fillStyle = `rgba(${rnd() > 0.5 ? '255,240,220' : '20,14,10'},${0.03 + rnd() * 0.06})`;
    g.fillRect(rnd() * W, y, 8 + rnd() * 60, 1);
  }
  for (let i = 0; i < 140; i++) {
    g.fillStyle = `rgba(110,58,30,${0.05 + rnd() * 0.08})`; // sedikit karat/noda
    g.beginPath();
    g.arc(rnd() * W, H * (0.2 + rnd() * 0.75), 2 + rnd() * 7, 0, Math.PI * 2);
    g.fill();
  }
  // Peta kekasaran: garis melingkar (sepanjang U) bervariasi
  const rough = make();
  const r = rough.getContext('2d');
  r.fillStyle = '#7a7a7a';
  r.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 1) {
    const v = 90 + Math.floor(rnd() * 70);
    r.fillStyle = `rgba(${v},${v},${v},0.55)`;
    r.fillRect(0, y, W, 1);
  }
  for (let i = 0; i < 900; i++) {
    const v = 40 + Math.floor(rnd() * 60);
    r.fillStyle = `rgba(${v},${v},${v},0.5)`;
    r.fillRect(rnd() * W, rnd() * H, 20 + rnd() * 90, 1);
  }
  const mk = (canvas, srgb) => {
    const t = new THREE.CanvasTexture(canvas);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  _ironTextures = { map: mk(col, true), roughnessMap: mk(rough, false) };
  return _ironTextures;
}

/**
 * Wajan besi tradisional (satuan meter, dasar di y = 0).
 * Bagian dalam CEKUNG berbentuk tudung bola (spherical cap) dengan ketebalan
 * dinding nyata, bibir logam bergulung, dan dua pegangan loop di sisi.
 * userData.bowl menyimpan dimensi mangkuk agar simulasi dapat menempatkan
 * cairan tepat di dalam cekungan.
 */
export function createWajan({ radius = 0.2, depth = 0.085, thickness = 0.0045 } = {}) {
  const group = new THREE.Group();
  group.name = 'Wajan_Besi';
  const R = radius;
  const D = depth;
  const t = thickness;
  const Rs = (R * R + D * D) / (2 * D);           // jari-jari bola cekungan dalam
  const yIn = (r) => t + (Rs - Math.sqrt(Math.max(0, Rs * Rs - r * r)));
  const RsO = Rs + t;                             // permukaan luar sejajar (offset)
  const yOut = (r) => RsO - Math.sqrt(Math.max(0, RsO * RsO - r * r));
  const tex = getIronTextures();
  const iron = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.map,
    roughnessMap: tex.roughnessMap,
    roughness: 0.55,
    metalness: 0.88,
    side: THREE.FrontSide
  });
  registerMetalMaterial(iron, 1.15);

  // Profil tertutup: dasar luar -> sisi luar -> bibir -> sisi dalam (cekung) -> dasar dalam.
  const pts = [];
  const N = 22;
  // tepi luar sampai sedikit di bawah bibir
  const rimR = R + t * 0.5;
  for (let i = 0; i <= N; i++) {
    const r = (rimR * i) / N;
    pts.push(new THREE.Vector2(Math.max(r, 0.0001), yOut(r)));
  }
  // bibir bergulung (setengah lingkaran keluar)
  const lipR = t * 1.6;
  const lipC = new THREE.Vector2(rimR + lipR * 0.2, yOut(rimR) + lipR * 0.6);
  for (let i = 1; i <= 8; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / 8;
    pts.push(new THREE.Vector2(lipC.x + Math.cos(a) * lipR, lipC.y + Math.sin(a) * lipR));
  }
  // sisi dalam kembali ke pusat (cekung ke bawah)
  for (let i = N; i >= 0; i--) {
    const r = (R * i) / N;
    pts.push(new THREE.Vector2(Math.max(r, 0.0001), yIn(r)));
  }
  const geo = new THREE.LatheGeometry(pts, 72);
  geo.computeVertexNormals();
  const bowl = new THREE.Mesh(geo, iron);
  bowl.name = 'Wajan_Mangkuk_Cekung';
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  group.add(bowl);

  // Pegangan loop (kuping wajan) + dudukan & paku keling
  const handleMat = iron.clone();
  handleMat.roughness = 0.6;
  registerMetalMaterial(handleMat, 1.0);
  const rimTop = yOut(rimR) + lipR;
  [-1, 1].forEach((side) => {
    const loopGeo = new THREE.TorusGeometry(0.032, 0.006, 10, 24, Math.PI);
    loopGeo.rotateX(Math.PI / 2);          // setengah cincin mendatar
    loopGeo.rotateY(side * Math.PI / 2);   // melengkung keluar dari bibir
    const loop = new THREE.Mesh(loopGeo, handleMat);
    loop.position.set(side * (rimR + 0.002), rimTop - 0.006, 0);
    loop.rotation.z = -side * 0.18;        // sedikit terangkat seperti kuping wajan
    loop.castShadow = true;
    group.add(loop);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.022, 0.07), handleMat);
    plate.position.set(side * (rimR - 0.002), rimTop - 0.016, 0);
    plate.rotation.z = side * 0.55;
    group.add(plate);
    [-0.024, 0.024].forEach((z) => {
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 6), handleMat);
      rivet.position.set(side * (rimR - 0.008), rimTop - 0.018, z);
      group.add(rivet);
    });
  });

  group.userData.bowl = { R, D, Rs, t, rimY: yIn(R) };
  group.userData.isProceduralWajan = true;
  return group;
}
