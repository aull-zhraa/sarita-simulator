import * as THREE from 'three';

/**
 * Area 1: Halaman Tongkonan
 * - Halaman rumput dan tanah alami Toraja
 * - Jalur batu menuju tangga Rumah Tongkonan dan keempat ruangan workshop
 * - Bebatuan alam, pepohonan cemara/bambu Toraja, lumbung Alang, dan pagar batas
 */
export class OutdoorEnvironment {
  constructor(scene, decorations, collisionSystem) {
    this.scene = scene;
    this.decorations = decorations;
    this.collision = collisionSystem;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.buildSkyAndMountains();
    this.buildGroundAndStonePaths();
    this.buildRocksAndTrees();
    this.buildPerimeterFence();
  }

  buildSkyAndMountains() {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#497eb3');
    grad.addColorStop(0.55, '#9bc4e2');
    grad.addColorStop(1, '#eae0cc');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 256);

    const skyTex = new THREE.CanvasTexture(canvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;

    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(160, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    this.group.add(sky);

    // Perbukitan pegunungan Toraja di cakrawala
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x3b5430, roughness: 0.95 });
    [
      { x: -45, z: -65, r: 30, h: 22 },
      { x: 0, z: -78, r: 38, h: 28 },
      { x: 48, z: -66, r: 32, h: 24 },
      { x: -65, z: -15, r: 28, h: 18 },
      { x: 66, z: -15, r: 28, h: 19 }
    ].forEach((m) => {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(m.r, m.h, 16), hillMat);
      hill.position.set(m.x, m.h * 0.44, m.z);
      this.group.add(hill);
    });
  }

  buildGroundAndStonePaths() {
    // Hamparan tanah berumput
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      new THREE.MeshStandardMaterial({ color: 0x4b6334, roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.group.add(ground);

    // Pelataran tengah halaman Tongkonan
    const centerYard = new THREE.Mesh(
      new THREE.BoxGeometry(14, 0.06, 18),
      this.decorations.materials.stoneMaterial
    );
    centerYard.position.set(0, 0.03, 4);
    centerYard.receiveShadow = true;
    this.group.add(centerYard);

    // Jalur batu penghubung ke Sayap Workshop Kiri (Ruang Persiapan & Motif)
    const leftPath = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 0.06, 11),
      this.decorations.materials.stoneMaterial
    );
    leftPath.position.set(-7.5, 0.03, 1.8);
    leftPath.receiveShadow = true;
    this.group.add(leftPath);

    // Jalur batu penghubung ke Sayap Workshop Kanan (Ruang Pewarnaan & Galeri)
    const rightPath = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 0.06, 11),
      this.decorations.materials.stoneMaterial
    );
    rightPath.position.set(7.5, 0.03, 1.8);
    rightPath.receiveShadow = true;
    this.group.add(rightPath);
  }

  buildRocksAndTrees() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3e2a1b, roughness: 0.9 });
    const leafDark = new THREE.MeshStandardMaterial({ color: 0x2e4e26, roughness: 0.85 });
    const leafLight = new THREE.MeshStandardMaterial({ color: 0x476d35, roughness: 0.82 });

    // Pepohonan di sekeliling luar jalur berjalan
    const trees = [
      { x: -18, z: -14, s: 1.3 },
      { x: -19, z: 12, s: 1.15 },
      { x: -10, z: 16, s: 1.0 },
      { x: 18, z: -14, s: 1.35 },
      { x: 19, z: 12, s: 1.2 },
      { x: 10, z: 16, s: 1.05 },
      { x: -8, z: -16, s: 1.25 },
      { x: 8, z: -16, s: 1.25 }
    ];

    trees.forEach((t, idx) => {
      const tree = new THREE.Group();
      tree.position.set(t.x, 0, t.z);
      tree.scale.setScalar(t.s);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 3.2, 10), trunkMat);
      trunk.position.y = 1.6;
      trunk.castShadow = true;

      const mat = idx % 2 === 0 ? leafDark : leafLight;
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.7, 2.8, 10), mat);
      c1.position.y = 3.8;
      c1.castShadow = true;

      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.2, 10), mat);
      c2.position.y = 5.1;
      c2.castShadow = true;

      tree.add(trunk, c1, c2);
      this.group.add(tree);

      this.collision.addBoxCollider(
        t.x - 0.5, 0, t.z - 0.5,
        t.x + 0.5, 3.0, t.z + 0.5,
        'tree'
      );
    });

    // Bebatuan hias alami di tepi taman
    const rockGeo = new THREE.DodecahedronGeometry(0.55, 0);
    const rocks = [
      { x: -5.8, z: 11.5, sx: 1.3, sy: 0.7, sz: 1.0 },
      { x: 5.8, z: 11.5, sx: 1.2, sy: 0.8, sz: 1.1 },
      { x: -6.2, z: -5.5, sx: 1.4, sy: 0.75, sz: 1.2 },
      { x: 6.2, z: -5.5, sx: 1.3, sy: 0.7, sz: 1.1 }
    ];

    rocks.forEach((r) => {
      const rock = new THREE.Mesh(rockGeo, this.decorations.materials.stoneMaterial);
      rock.position.set(r.x, 0.25, r.z);
      rock.scale.set(r.sx, r.sy, r.sz);
      rock.castShadow = true;
      rock.receiveShadow = true;
      this.group.add(rock);

      this.collision.addBoxCollider(
        r.x - 0.65, 0, r.z - 0.65,
        r.x + 0.65, 1.2, r.z + 0.65,
        'rock'
      );
    });
  }

  buildPerimeterFence() {
    // Pagar bambu/kayu rendah sebagai batas visual halaman
    const postGeo = new THREE.CylinderGeometry(0.08, 0.09, 1.1, 8);
    const railMat = this.decorations.materials.darkTimber;

    for (let x = -22; x <= 22; x += 4) {
      const backPost = new THREE.Mesh(postGeo, railMat);
      backPost.position.set(x, 0.55, -19.5);
      const frontPost = new THREE.Mesh(postGeo, railMat);
      frontPost.position.set(x, 0.55, 21.5);
      this.group.add(backPost, frontPost);
    }
  }
}