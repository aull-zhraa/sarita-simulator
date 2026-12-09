import * as THREE from 'three';

/**
 * DroneCamera (V1.14) — kamera udara perlahan untuk latar menu utama.
 * Mengitari pelataran Tongkonan dari arah selatan dengan gerak bolak-balik
 * yang sangat pelan sehingga tidak mengganggu keterbacaan menu.
 */
export class DroneCamera {
  constructor(camera) {
    this.camera = camera;
    this.center = new THREE.Vector3(2, 3, -12);
    this.radius = 56;
    this.height = 33;
    this.time = 0;
    this.heading = 0;
    this.active = false;
    this.savedFov = camera.fov;
  }

  update(dt) {
    this.time += dt;
    if (!this.active) {
      this.active = true;
      this.savedFov = this.camera.fov;
      this.camera.fov = 52;
      this.camera.updateProjectionMatrix();
    }
    // sudut berayun pelan di sisi selatan-timur (±25°) — satu siklus ±2 menit
    const a = 0.62 + Math.sin(this.time * 0.05) * 0.42;
    const bob = Math.sin(this.time * 0.21) * 0.6;
    this.camera.position.set(
      this.center.x + Math.sin(a) * this.radius,
      this.height + bob,
      this.center.z + Math.cos(a) * this.radius
    );
    // titik pandang digeser sedikit ke kiri agar panel menu tidak menutupi Tongkonan
    const look = this.center.clone().add(new THREE.Vector3(-Math.cos(a) * 7, 0, Math.sin(a) * 7));
    this.camera.lookAt(look);
    this.camera.updateMatrixWorld();
    // arah hadap (derajat, 0 = utara) untuk kompas
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    this.heading = (Math.atan2(dir.x, -dir.z) * 180) / Math.PI;
  }

  reset() {
    if (!this.active) return;
    this.active = false;
    this.camera.fov = this.savedFov;
    this.camera.updateProjectionMatrix();
  }
}

export default DroneCamera;
