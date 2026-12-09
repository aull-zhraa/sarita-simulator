import * as THREE from 'three';

/**
 * Menghasilkan tekstur prosedural (papan kayu berserat alami, ukiran Passura',
 * dan atap bambu berlumut) menggunakan HTML5 Canvas tanpa aset eksternal,
 * serta menyediakan helper pembuatan elemen dekoratif Toraja.
 */
export class TorajaDecorations {
  constructor() {
    this.textures = {};
    this.materials = {};
    this.initProceduralTextures();
    this.initMaterials();
  }

  initProceduralTextures() {
    // 1. Tekstur Papan Kayu Berserat Alami (terinspirasi referensi papan kayu horizontal)
    const woodCanvas = document.createElement('canvas');
    woodCanvas.width = 512;
    woodCanvas.height = 512;
    const wCtx = woodCanvas.getContext('2d');

    wCtx.fillStyle = '#8b5a2b';
    wCtx.fillRect(0, 0, 512, 512);

    const plankCount = 4;
    const plankH = 512 / plankCount;
    for (let p = 0; p < plankCount; p++) {
      const y0 = p * plankH;
      const grad = wCtx.createLinearGradient(0, y0, 0, y0 + plankH);
      grad.addColorStop(0, '#6e421d');
      grad.addColorStop(0.2, '#9a6532');
      grad.addColorStop(0.5, '#a8723b');
      grad.addColorStop(0.85, '#855326');
      grad.addColorStop(1, '#4f2c12');
      wCtx.fillStyle = grad;
      wCtx.fillRect(0, y0, 512, plankH);

      // Garis serat kayu organik
      wCtx.strokeStyle = 'rgba(54, 29, 10, 0.32)';
      wCtx.lineWidth = 1.6;
      for (let i = 0; i < 16; i++) {
        wCtx.beginPath();
        const baseY = y0 + 8 + i * (plankH / 17);
        wCtx.moveTo(0, baseY);
        for (let x = 0; x <= 512; x += 32) {
          const wave = Math.sin(x * 0.025 + p * 2.1 + i * 0.7) * 4.5;
          wCtx.lineTo(x, baseY + wave);
        }
        wCtx.stroke();
      }

      // Sambungan antar papan
      wCtx.fillStyle = '#331b0a';
      wCtx.fillRect(0, y0 + plankH - 3, 512, 3);
    }

    const woodTex = new THREE.CanvasTexture(woodCanvas);
    woodTex.colorSpace = THREE.SRGBColorSpace;
    woodTex.wrapS = THREE.RepeatWrapping;
    woodTex.wrapT = THREE.RepeatWrapping;
    this.textures.woodPlank = woodTex;

    // 2. Tekstur Atap Bambu & Lumut Hijau Alami (terinspirasi referensi Tongkonan)
    const roofCanvas = document.createElement('canvas');
    roofCanvas.width = 512;
    roofCanvas.height = 512;
    const rCtx = roofCanvas.getContext('2d');

    rCtx.fillStyle = '#4a4640';
    rCtx.fillRect(0, 0, 512, 512);

    for (let x = 0; x < 512; x += 8) {
      rCtx.fillStyle = x % 16 === 0 ? '#3b3732' : '#57524b';
      rCtx.fillRect(x, 0, 6, 512);
    }

    // Bercak lumut alami di permukaan atap
    for (let m = 0; m < 190; m++) {
      const mx = (Math.sin(m * 12.9898) * 43758.5453) % 1;
      const my = (Math.sin(m * 78.233) * 43758.5453) % 1;
      const px = Math.abs(mx) * 512;
      const py = Math.abs(my) * 512;
      const rad = 10 + (m % 22);
      rCtx.fillStyle = m % 2 === 0 ? 'rgba(84, 122, 54, 0.34)' : 'rgba(104, 145, 64, 0.26)';
      rCtx.beginPath();
      rCtx.arc(px, py, rad, 0, Math.PI * 2);
      rCtx.fill();
    }

    const roofTex = new THREE.CanvasTexture(roofCanvas);
    roofTex.colorSpace = THREE.SRGBColorSpace;
    roofTex.wrapS = THREE.RepeatWrapping;
    roofTex.wrapT = THREE.RepeatWrapping;
    roofTex.repeat.set(3, 3);
    this.textures.mossRoof = roofTex;

    // 3. Tekstur Panel Ukiran Toraja (Merah Terakota, Hitam, Emas, Krem)
    const carveCanvas = document.createElement('canvas');
    carveCanvas.width = 512;
    carveCanvas.height = 128;
    const cCtx = carveCanvas.getContext('2d');

    cCtx.fillStyle = '#231710';
    cCtx.fillRect(0, 0, 512, 128);
    cCtx.strokeStyle = '#9e2a2b';
    cCtx.lineWidth = 8;
    cCtx.strokeRect(6, 6, 500, 116);

    for (let x = 32; x < 512; x += 64) {
      cCtx.strokeStyle = '#e09f3e';
      cCtx.lineWidth = 4;
      cCtx.beginPath();
      cCtx.arc(x, 64, 22, 0, Math.PI * 2);
      cCtx.stroke();

      cCtx.strokeStyle = '#f5efe6';
      cCtx.lineWidth = 2;
      cCtx.strokeRect(x - 14, 50, 28, 28);
    }

    const carveTex = new THREE.CanvasTexture(carveCanvas);
    carveTex.colorSpace = THREE.SRGBColorSpace;
    carveTex.wrapS = THREE.RepeatWrapping;
    carveTex.wrapT = THREE.ClampToEdgeWrapping;
    this.textures.carvingPanel = carveTex;
  }

  initMaterials() {
    this.materials.woodPlank = new THREE.MeshStandardMaterial({
      map: this.textures.woodPlank,
      roughness: 0.72,
      metalness: 0.04
    });

    this.materials.darkTimber = new THREE.MeshStandardMaterial({
      color: 0x2d1c12,
      roughness: 0.82
    });

    this.materials.terracottaWood = new THREE.MeshStandardMaterial({
      color: 0x7e281f,
      roughness: 0.74
    });

    this.materials.creamPlaster = new THREE.MeshStandardMaterial({
      color: 0xe8dfd1,
      roughness: 0.85
    });

    this.materials.mossRoof = new THREE.MeshStandardMaterial({
      map: this.textures.mossRoof,
      roughness: 0.9
    });

    this.materials.carvingBand = new THREE.MeshStandardMaterial({
      map: this.textures.carvingPanel,
      roughness: 0.68
    });

    this.materials.hornMaterial = new THREE.MeshStandardMaterial({
      color: 0x24201e,
      roughness: 0.45,
      metalness: 0.1
    });

    this.materials.stoneMaterial = new THREE.MeshStandardMaterial({
      color: 0x7b7368,
      roughness: 0.9
    });
  }

  /**
   * Membuat deretan tanduk kerbau (Kabongo') bertingkat pada tiang depan Tongkonan (Tulak Somba).
   */
  createBuffaloHornStack(count = 10) {
    const stack = new THREE.Group();
    const hornGeo = new THREE.TorusGeometry(0.36, 0.042, 8, 20, Math.PI * 1.05);

    for (let i = 0; i < count; i++) {
      const horn = new THREE.Mesh(hornGeo, this.materials.hornMaterial);
      const scale = 1.12 - i * 0.04;
      horn.scale.set(scale, scale * 0.85, scale);
      horn.rotation.z = Math.PI;
      horn.rotation.x = -0.22;
      horn.position.set(0, i * 0.28, 0.18);
      horn.castShadow = true;
      stack.add(horn);
    }
    return stack;
  }

  /**
   * Membuat rak kayu 3 tingkat dengan opsi benda dekoratif di atasnya.
   */
  createWoodenShelf(width = 1.6, height = 1.8, depth = 0.45) {
    const shelfGroup = new THREE.Group();

    const postGeo = new THREE.BoxGeometry(0.07, height, 0.07);
    const hw = width / 2 - 0.04;
    const hd = depth / 2 - 0.04;

    [
      [-hw, height / 2, -hd],
      [hw, height / 2, -hd],
      [-hw, height / 2, hd],
      [hw, height / 2, hd]
    ].forEach(([x, y, z]) => {
      const post = new THREE.Mesh(postGeo, this.materials.darkTimber);
      post.position.set(x, y, z);
      post.castShadow = true;
      shelfGroup.add(post);
    });

    const plankGeo = new THREE.BoxGeometry(width, 0.05, depth);
    [0.25, 0.95, 1.65].forEach((py) => {
      const plank = new THREE.Mesh(plankGeo, this.materials.woodPlank);
      plank.position.set(0, py, 0);
      plank.castShadow = true;
      plank.receiveShadow = true;
      shelfGroup.add(plank);
    });

    return shelfGroup;
  }

  /**
   * Membuat meja kerja kayu kokoh dengan tekstur serat papan.
   */
  createWorktable(width = 2.0, depth = 1.0, height = 0.86) {
    const table = new THREE.Group();

    const top = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.08, depth),
      this.materials.woodPlank
    );
    top.position.y = height;
    top.castShadow = true;
    top.receiveShadow = true;
    table.add(top);

    const legGeo = new THREE.BoxGeometry(0.09, height - 0.04, 0.09);
    const lx = width / 2 - 0.12;
    const lz = depth / 2 - 0.12;
    [
      [-lx, (height - 0.04) / 2, -lz],
      [lx, (height - 0.04) / 2, -lz],
      [-lx, (height - 0.04) / 2, lz],
      [lx, (height - 0.04) / 2, lz]
    ].forEach(([x, y, z]) => {
      const leg = new THREE.Mesh(legGeo, this.materials.darkTimber);
      leg.position.set(x, y, z);
      leg.castShadow = true;
      table.add(leg);
    });

    return table;
  }

  /**
   * Membuat bingkai pajangan kain Sarita untuk dinding maupun berdiri.
   */
  createDisplayFrame(width = 1.5, height = 1.1, clothColorHex = '#9e2a2b') {
    const frameGroup = new THREE.Group();

    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.14, height + 0.14, 0.08),
      this.materials.darkTimber
    );
    backing.castShadow = true;

    const canvasCloth = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshStandardMaterial({
        color: clothColorHex,
        roughness: 0.85
      })
    );
    canvasCloth.position.z = 0.045;

    const trim = new THREE.Mesh(
      new THREE.PlaneGeometry(width * 0.82, height * 0.78),
      this.materials.carvingBand
    );
    trim.position.z = 0.048;

    frameGroup.add(backing, canvasCloth, trim);
    return frameGroup;
  }

  dispose() {
    Object.values(this.textures).forEach((tex) => tex.dispose());
    Object.values(this.materials).forEach((mat) => mat.dispose());
  }
}