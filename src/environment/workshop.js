import * as THREE from 'three';

/**
 * Membangun kompleks Sanggar Sarita yang mencakup 4 ruangan terpisah namun saling terhubung:
 * - Area 3: Ruang Persiapan (Sayap Kiri Depan: x = -12.5, z = 5.5)
 * - Area 4: Ruang Pembuatan Motif (Sayap Kiri Belakang: x = -12.5, z = -2.0)
 * - Area 5: Ruang Pewarnaan (Sayap Kanan Belakang: x = +12.5, z = -2.0)
 * - Area 6: Galeri Sarita (Sayap Kanan Depan: x = +12.5, z = 5.5)
 */
export class SaritaWorkshop {
  constructor(scene, decorations, collisionSystem) {
    this.scene = scene;
    this.decorations = decorations;
    this.collision = collisionSystem;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.buildLeftWingStructure();
    this.buildRightWingStructure();
    this.populatePreparationRoom();
    this.populateMotifCreationRoom();
    this.populateColoringRoom();
    this.populateGalleryRoom();
  }

  /**
   * Sayap Kiri (x: -16.5 s/d -8.5, z: -5.8 s/d +9.2)
   * Terbagi menjadi Ruang Persiapan (depan) dan Ruang Pembuatan Motif (belakang).
   */
  buildLeftWingStructure() {
    const wallH = 3.2;
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(8.0, 0.12, 15.0),
      this.decorations.materials.woodPlank
    );
    floor.position.set(-12.5, 0.06, 1.7);
    floor.receiveShadow = true;

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.25, 15.6),
      this.decorations.materials.mossRoof
    );
    roof.position.set(-12.5, wallH + 0.12, 1.7);
    roof.castShadow = true;

    // Dinding luar kiri (x = -16.4)
    const outerWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, wallH, 15.0),
      this.decorations.materials.woodPlank
    );
    outerWall.position.set(-16.4, wallH / 2, 1.7);

    // Dinding belakang (z = -5.7) & dinding depan (z = 9.1)
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(8.0, wallH, 0.2),
      this.decorations.materials.woodPlank
    );
    backWall.position.set(-12.5, wallH / 2, -5.7);

    const frontWall = new THREE.Mesh(
      new THREE.BoxGeometry(8.0, wallH, 0.2),
      this.decorations.materials.woodPlank
    );
    frontWall.position.set(-12.5, wallH / 2, 9.1);

    // Dinding dalam menghadap halaman (x = -8.6) dengan 2 PINTU LEBAR (2.2m)
    // Pintu 1 (Ruang Pembuatan Motif) di z = -2.0; Pintu 2 (Ruang Persiapan) di z = 5.5
    const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, wallH, 2.7), this.decorations.materials.terracottaWood);
    seg1.position.set(-8.6, wallH / 2, -4.45);

    const seg2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, wallH, 5.3), this.decorations.materials.terracottaWood);
    seg2.position.set(-8.6, wallH / 2, 1.75);

    const seg3 = new THREE.Mesh(new THREE.BoxGeometry(0.2, wallH, 2.6), this.decorations.materials.terracottaWood);
    seg3.position.set(-8.6, wallH / 2, 7.9);

    // Sekat tengah antar Ruang Persiapan dan Ruang Pembuatan Motif (z = 1.75) dengan pintu penghubung lebar 2.2m
    const divLeft = new THREE.Mesh(new THREE.BoxGeometry(2.9, wallH, 0.2), this.decorations.materials.woodPlank);
    divLeft.position.set(-14.95, wallH / 2, 1.75);

    const divRight = new THREE.Mesh(new THREE.BoxGeometry(2.9, wallH, 0.2), this.decorations.materials.woodPlank);
    divRight.position.set(-10.05, wallH / 2, 1.75);

    this.group.add(floor, roof, outerWall, backWall, frontWall, seg1, seg2, seg3, divLeft, divRight);

    // Collision dinding Sayap Kiri
    this.collision.addBoxCollider(-16.6, 0, -5.8, -16.25, wallH, 9.2, 'left-wing-outer');
    this.collision.addBoxCollider(-16.5, 0, -5.85, -8.5, wallH, -5.55, 'left-wing-back');
    this.collision.addBoxCollider(-16.5, 0, 8.95, -8.5, wallH, 9.25, 'left-wing-front');

    this.collision.addBoxCollider(-8.75, 0, -5.8, -8.45, wallH, -3.1, 'left-wing-inner-1');
    this.collision.addBoxCollider(-8.75, 0, -0.9, -8.45, wallH, 4.4, 'left-wing-inner-2');
    this.collision.addBoxCollider(-8.75, 0, 6.6, -8.45, wallH, 9.2, 'left-wing-inner-3');

    this.collision.addBoxCollider(-16.4, 0, 1.6, -13.5, wallH, 1.9, 'left-divider-w');
    this.collision.addBoxCollider(-11.5, 0, 1.6, -8.6, wallH, 1.9, 'left-divider-e');
  }

  /**
   * Sayap Kanan (x: +8.5 s/d +16.5, z: -5.8 s/d +9.2)
   * Terbagi menjadi Ruang Pewarnaan (belakang) dan Galeri Sarita (depan).
   */
  buildRightWingStructure() {
    const wallH = 3.2;
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(8.0, 0.12, 15.0),
      this.decorations.materials.woodPlank
    );
    floor.position.set(12.5, 0.06, 1.7);
    floor.receiveShadow = true;

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.25, 15.6),
      this.decorations.materials.mossRoof
    );
    roof.position.set(12.5, wallH + 0.12, 1.7);
    roof.castShadow = true;

    const outerWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, wallH, 15.0),
      this.decorations.materials.woodPlank
    );
    outerWall.position.set(16.4, wallH / 2, 1.7);

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(8.0, wallH, 0.2),
      this.decorations.materials.woodPlank
    );
    backWall.position.set(12.5, wallH / 2, -5.7);

    const frontWall = new THREE.Mesh(
      new THREE.BoxGeometry(8.0, wallH, 0.2),
      this.decorations.materials.woodPlank
    );
    frontWall.position.set(12.5, wallH / 2, 9.1);

    // Dinding menghadap halaman (x = +8.6) dengan 2 PINTU LEBAR (2.2m)
    const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, wallH, 2.7), this.decorations.materials.terracottaWood);
    seg1.position.set(8.6, wallH / 2, -4.45);

    const seg2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, wallH, 5.3), this.decorations.materials.terracottaWood);
    seg2.position.set(8.6, wallH / 2, 1.75);

    const seg3 = new THREE.Mesh(new THREE.BoxGeometry(0.2, wallH, 2.6), this.decorations.materials.terracottaWood);
    seg3.position.set(8.6, wallH / 2, 7.9);

    // Sekat pemisah Ruang Pewarnaan dan Galeri (z = 1.75) dengan pintu penghubung lebar 2.2m
    const divLeft = new THREE.Mesh(new THREE.BoxGeometry(2.9, wallH, 0.2), this.decorations.materials.woodPlank);
    divLeft.position.set(10.05, wallH / 2, 1.75);

    const divRight = new THREE.Mesh(new THREE.BoxGeometry(2.9, wallH, 0.2), this.decorations.materials.woodPlank);
    divRight.position.set(14.95, wallH / 2, 1.75);

    this.group.add(floor, roof, outerWall, backWall, frontWall, seg1, seg2, seg3, divLeft, divRight);

    // Collision dinding Sayap Kanan
    this.collision.addBoxCollider(16.25, 0, -5.8, 16.6, wallH, 9.2, 'right-wing-outer');
    this.collision.addBoxCollider(8.5, 0, -5.85, 16.5, wallH, -5.55, 'right-wing-back');
    this.collision.addBoxCollider(8.5, 0, 8.95, 16.5, wallH, 9.25, 'right-wing-front');

    this.collision.addBoxCollider(8.45, 0, -5.8, 8.75, wallH, -3.1, 'right-wing-inner-1');
    this.collision.addBoxCollider(8.45, 0, -0.9, 8.75, wallH, 4.4, 'right-wing-inner-2');
    this.collision.addBoxCollider(8.45, 0, 6.6, 8.75, wallH, 9.2, 'right-wing-inner-3');

    this.collision.addBoxCollider(8.6, 0, 1.6, 11.5, wallH, 1.9, 'right-divider-w');
    this.collision.addBoxCollider(13.5, 0, 1.6, 16.4, wallH, 1.9, 'right-divider-e');
  }

  /**
   * AREA 3: Ruang Persiapan (x: -16.2 s/d -8.8, z: 1.9 s/d 8.9)
   */
  populatePreparationRoom() {
    // Meja kerja persiapan bahan & peralatan
    const prepTable = this.decorations.createWorktable(2.2, 1.0, 0.86);
    prepTable.position.set(-13.8, 0.1, 5.6);
    this.group.add(prepTable);

    // Gulungan kain mentah & wadah bahan di atas meja persiapan
    const rawCloth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.85, 16),
      this.decorations.materials.creamPlaster
    );
    rawCloth.rotation.z = Math.PI / 2;
    rawCloth.position.set(-14.2, 1.12, 5.6);

    const toolTray = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.08, 0.4),
      this.decorations.materials.darkTimber
    );
    toolTray.position.set(-13.2, 1.02, 5.6);
    this.group.add(rawCloth, toolTray);

    this.collision.addBoxCollider(-14.95, 0, 5.05, -12.65, 1.3, 6.15, 'prep-table');

    // Rak penyimpanan bahan di dinding selatan (z = 8.4)
    const shelf = this.decorations.createWoodenShelf(2.2, 1.85, 0.5);
    shelf.position.set(-13.6, 0.1, 8.55);
    this.group.add(shelf);

    this.collision.addBoxCollider(-14.75, 0, 8.25, -12.45, 2.0, 8.85, 'prep-shelf');
  }

  /**
   * AREA 4: Ruang Pembuatan Motif (x: -16.2 s/d -8.8, z: -5.5 s/d 1.6)
   */
  populateMotifCreationRoom() {
    // Meja kerja utama pembuatan motif (ruang luas di sekeliling untuk Bagian 6)
    const motifBench = this.decorations.createWorktable(2.4, 1.15, 0.86);
    motifBench.position.set(-13.4, 0.1, -2.2);
    this.group.add(motifBench);

    // Bentangan kain pola dasar di atas meja
    const clothSheet = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 0.85),
      this.decorations.materials.creamPlaster
    );
    clothSheet.rotation.x = -Math.PI / 2;
    clothSheet.position.set(-13.4, 1.01, -2.2);
    this.group.add(clothSheet);

    this.collision.addBoxCollider(-14.65, 0, -2.8, -12.15, 1.3, -1.6, 'motif-table');

    // Rak penyimpanan gulungan kain & panel contoh motif di dinding utara (z = -5.2)
    const motifShelf = this.decorations.createWoodenShelf(2.0, 1.85, 0.48);
    motifShelf.position.set(-14.5, 0.1, -5.25);
    this.group.add(motifShelf);
    this.collision.addBoxCollider(-15.55, 0, -5.55, -13.45, 2.0, -4.95, 'motif-shelf');

    const motifBoard = this.decorations.createDisplayFrame(1.6, 1.0, '#3b2619');
    motifBoard.position.set(-11.4, 1.65, -5.55);
    this.group.add(motifBoard);
  }

  /**
   * AREA 5: Ruang Pewarnaan (x: 8.8 s/d 16.2, z: -5.5 s/d 1.6)
   */
  populateColoringRoom() {
    // Meja pewarnaan kain Sarita
    const dyeTable = this.decorations.createWorktable(2.4, 1.1, 0.86);
    dyeTable.position.set(13.4, 0.1, -2.2);
    this.group.add(dyeTable);
    this.collision.addBoxCollider(12.15, 0, -2.8, 14.65, 1.3, -1.6, 'coloring-table');

    // Wadah-wadah pigmen warna alami (Merah Rarang, Kuning Mariri, Hitam Lotong)
    const dyeColors = [0x9e2a2b, 0xd99b26, 0x1c1917];
    dyeColors.forEach((hex, idx) => {
      const vat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.19, 0.36, 16),
        new THREE.MeshStandardMaterial({ color: hex, roughness: 0.6 })
      );
      vat.position.set(12.6 + idx * 0.8, 1.18, -2.2);
      vat.castShadow = true;
      this.group.add(vat);
    });

    // Rak peralatan celup & kuas di dinding utara (z = -5.25)
    const dyeShelf = this.decorations.createWoodenShelf(2.2, 1.85, 0.48);
    dyeShelf.position.set(13.6, 0.1, -5.25);
    this.group.add(dyeShelf);
    this.collision.addBoxCollider(12.45, 0, -5.55, 14.75, 2.0, -4.95, 'coloring-shelf');
  }

  /**
   * AREA 6: Galeri Sarita (x: 8.8 s/d 16.2, z: 1.9 s/d 8.9)
   */
  populateGalleryRoom() {
    // Panel pajangan dinding timur (x = 16.22) menampilkan seri kain Sarita
    const galleryColors = ['#9e2a2b', '#c88a36', '#231710'];
    galleryColors.forEach((hex, idx) => {
      const frame = this.decorations.createDisplayFrame(1.45, 1.05, hex);
      frame.rotation.y = -Math.PI / 2;
      frame.position.set(16.22, 1.65, 3.3 + idx * 2.1);
      this.group.add(frame);
    });

    // Pedestal utama di tengah ruang Galeri untuk menampilkan hasil akhir karya pemain
    const pedestal = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.9, 1.0),
      this.decorations.materials.darkTimber
    );
    pedestal.position.set(13.2, 0.55, 5.5);
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;

    const showcaseBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.06, 0.85),
      this.decorations.materials.creamPlaster
    );
    showcaseBoard.position.set(13.2, 1.03, 5.5);
    showcaseBoard.rotation.x = 0.18;

    this.group.add(pedestal, showcaseBoard);
    this.collision.addBoxCollider(12.35, 0, 4.95, 14.05, 1.3, 6.05, 'gallery-pedestal');
  }
}