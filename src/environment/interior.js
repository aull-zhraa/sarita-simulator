import * as THREE from 'three';

/**
 * Area 2 (Interior): Ruang Dalam Rumah Tongkonan
 * Menyediakan perabot adat, panel ukiran dinding, tikar tenun, serta bingkai
 * kain pusaka yang dapat dijelajahi setelah pemain menaiki tangga Tongkonan.
 */
export class TongkonanInterior {
  constructor(scene, decorations, collisionSystem) {
    this.scene = scene;
    this.decorations = decorations;
    this.collision = collisionSystem;

    this.floorY = 1.35;
    this.group = new THREE.Group();
    this.group.position.set(0, this.floorY, -9.5);
    this.scene.add(this.group);

    this.buildInteriorFurnishings();
  }

  buildInteriorFurnishings() {
    // Tikar tenun tradisional di tengah ruang Tongkonan
    const matMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.03, 3.4),
      new THREE.MeshStandardMaterial({ color: 0xb89b6a, roughness: 0.9 })
    );
    matMesh.position.set(0, 0.09, -0.2);
    matMesh.receiveShadow = true;
    this.group.add(matMesh);

    // Meja rendah adat di sisi kiri interior
    const lowTable = this.decorations.createWorktable(1.4, 0.75, 0.45);
    lowTable.position.set(-1.7, 0.08, -1.2);
    this.group.add(lowTable);

    this.collision.addBoxCollider(
      -2.45, this.floorY, -11.1,
      -0.95, this.floorY + 0.8, -10.3,
      'tongkonan-low-table'
    );

    // Peti kayu penyimpanan kain pusaka di sudut kanan belakang
    const chest = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.65, 0.65),
      this.decorations.materials.terracottaWood
    );
    chest.position.set(1.75, 0.4, -2.35);
    chest.castShadow = true;
    this.group.add(chest);

    this.collision.addBoxCollider(
      1.05, this.floorY, -12.2,
      2.45, this.floorY + 0.9, -11.45,
      'tongkonan-chest'
    );

    // Bingkai kain Sarita pusaka di dinding belakang Tongkonan
    const heritageFrame = this.decorations.createDisplayFrame(1.8, 1.15, '#9e2a2b');
    heritageFrame.position.set(0, 1.45, -3.05);
    this.group.add(heritageFrame);
  }
}