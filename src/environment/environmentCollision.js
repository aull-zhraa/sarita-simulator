
import * as THREE from 'three';

/**
 * ENVIRONMENT COLLISION SYSTEM
 * SARITA SIMULATOR
 *
 * Sistem collision berbasis AABB pada bidang XZ.
 *
 * Fitur:
 * 1. Collision dinding dan objek bangunan.
 * 2. Collision berdasarkan tinggi tubuh pemain.
 * 3. Swept movement menggunakan sub-step.
 * 4. Sliding ketika pemain mengenai dinding.
 * 5. Anti-stuck untuk pemain yang berada di dalam collider.
 * 6. Walkable surfaces untuk lantai dan tangga.
 */

export class EnvironmentCollision {
  constructor() {
    this.colliders = new Map();

    // Rentang tubuh pemain relatif terhadap posisi kaki.
    this.minY = 0.25;
    this.maxY = 1.85;

    // Permukaan yang bisa diinjak.
    this.walkSurfaces = [];

    this.stepUp = 0.55;

    // Maksimum jarak perpindahan setiap sub-step.
    this.maxSubStep = 0.12;

    // Jarak aman dari permukaan collider.
    this.collisionEpsilon = 0.002;
  }

  /**
   * Mendaftarkan permukaan lantai atau tangga.
   */
  addWalkSurface(minX, minZ, maxX, maxZ, topY, id = null) {
    const key = id || `walk-${this.walkSurfaces.length + 1}`;

    this.walkSurfaces.push({
      id: key,
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      top: topY
    });
  }

  /**
   * Menghitung tinggi permukaan yang dapat diinjak pemain.
   */
  getGroundHeight(x, z, footY = 0) {
    let best = 0;
    const limit = footY + this.stepUp;

    for (const surface of this.walkSurfaces) {
      if (
        x < surface.minX ||
        x > surface.maxX ||
        z < surface.minZ ||
        z > surface.maxZ
      ) {
        continue;
      }

      if (surface.top <= limit && surface.top > best) {
        best = surface.top;
      }
    }

    return best;
  }

  /**
   * Mendaftarkan objek 3D sebagai collider.
   */
  addStaticObjectCollider(object3D, id = null) {
    if (!object3D || object3D.userData?.noCollide) {
      return null;
    }

    const key = id || object3D.uuid || `col-${this.colliders.size + 1}`;

    // Perbarui matriks seluruh hierarki.
    let root = object3D;

    while (root.parent) {
      root = root.parent;
    }

    root.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(object3D);

    if (box.isEmpty()) {
      console.warn(`[Collision] Collider kosong: ${key}`);
      return null;
    }

    this.colliders.set(key, {
      id: key,
      object: object3D,
      box: box.clone()
    });

    return box;
  }

  /**
   * Mendaftarkan collider berbentuk kotak berdasarkan
   * koordinat dunia.
   */
  addBox(
    minX,
    minZ,
    maxX,
    maxZ,
    id = null,
    minY = 0,
    maxY = 3
  ) {
    const key = id || `box-${this.colliders.size + 1}`;

    const box = new THREE.Box3(
      new THREE.Vector3(
        Math.min(minX, maxX),
        Math.min(minY, maxY),
        Math.min(minZ, maxZ)
      ),
      new THREE.Vector3(
        Math.max(minX, maxX),
        Math.max(minY, maxY),
        Math.max(minZ, maxZ)
      )
    );

    this.colliders.set(key, {
      id: key,
      object: null,
      box
    });

    return box;
  }

  /**
   * Menerima Box3 atau Object3D.
   */
  addBoxCollider(objectOrBox, id = null) {
    if (objectOrBox?.isBox3) {
      const key = id || `box-${this.colliders.size + 1}`;

      this.colliders.set(key, {
        id: key,
        object: null,
        box: objectOrBox.clone()
      });

      return objectOrBox;
    }

    return this.addStaticObjectCollider(objectOrBox, id);
  }

  /**
   * Menghapus satu collider.
   */
  removeCollider(id) {
    this.colliders.delete(id);
  }

  /**
   * Menghapus seluruh collider dan permukaan lantai.
   */
  clear() {
    this.colliders.clear();
    this.walkSurfaces = [];
  }

  /**
   * Memeriksa apakah posisi pemain bertabrakan
   * dengan salah satu collider.
   */
  findCollision(position, radius = 0.35, footY = 0) {
    const bodyMinY = footY + this.minY;
    const bodyMaxY = footY + this.maxY;

    for (const entry of this.colliders.values()) {
      const box = entry.box;

      // Pemeriksaan vertikal.
      if (
        box.max.y < bodyMinY ||
        box.min.y > bodyMaxY
      ) {
        continue;
      }

      // Titik terdekat pada kotak collider.
      const closestX = Math.max(
        box.min.x,
        Math.min(position.x, box.max.x)
      );

      const closestZ = Math.max(
        box.min.z,
        Math.min(position.z, box.max.z)
      );

      const dx = position.x - closestX;
      const dz = position.z - closestZ;

      const distanceSquared = dx * dx + dz * dz;

      // Pemeriksaan radius tubuh pemain.
      if (distanceSquared < radius * radius) {
        return entry;
      }
    }

    return null;
  }

  /**
   * Memeriksa collision.
   */
  checkCollision(position, radius = 0.35, footY = 0) {
    return this.findCollision(position, radius, footY) !== null;
  }

  /**
   * Mengeluarkan pemain yang terlanjur berada
   * di dalam collider.
   */
  pushOut(position, radius = 0.35, footY = 0) {
    const result = position.clone();

    // Iterasi beberapa kali untuk menangani
    // kemungkinan pemain berada di antara collider.
    for (let i = 0; i < 8; i++) {
      const hit = this.findCollision(result, radius, footY);

      if (!hit) {
        break;
      }

      const box = hit.box;
      const epsilon = this.collisionEpsilon;

      const left = Math.abs(
        result.x - (box.min.x - radius)
      );

      const right = Math.abs(
        box.max.x + radius - result.x
      );

      const back = Math.abs(
        result.z - (box.min.z - radius)
      );

      const front = Math.abs(
        box.max.z + radius - result.z
      );

      const smallest = Math.min(
        left,
        right,
        back,
        front
      );

      if (smallest === left) {
        result.x = box.min.x - radius - epsilon;
      } else if (smallest === right) {
        result.x = box.max.x + radius + epsilon;
      } else if (smallest === back) {
        result.z = box.min.z - radius - epsilon;
      } else {
        result.z = box.max.z + radius + epsilon;
      }
    }

    return result;
  }

  /**
   * Memproses perpindahan pemain menggunakan
   * pemeriksaan bertahap (sub-step).
   *
   * Tujuannya mencegah pemain melewati collider
   * ketika bergerak cepat atau FPS menurun.
   */
  resolvePlayerMovement(
    currentPos,
    desiredPos,
    radius = 0.35,
    footY = 0
  ) {
    let resolved = currentPos.clone();

    // Pastikan pemain tidak memulai gerakan
    // dalam kondisi tertanam pada collider.
    if (this.checkCollision(resolved, radius, footY)) {
      resolved = this.pushOut(resolved, radius, footY);
    }

    const deltaX = desiredPos.x - resolved.x;
    const deltaZ = desiredPos.z - resolved.z;

    const distance = Math.sqrt(
      deltaX * deltaX + deltaZ * deltaZ
    );

    if (distance <= 0.000001) {
      return resolved;
    }

    // Banyaknya langkah ditentukan berdasarkan
    // jarak perpindahan dan ukuran collider.
    const steps = Math.max(
      1,
      Math.min(
        128,
        Math.ceil(distance / this.maxSubStep)
      )
    );

    const stepX = deltaX / steps;
    const stepZ = deltaZ / steps;

    for (let i = 0; i < steps; i++) {
      const nextX = resolved.x + stepX;
      const nextZ = resolved.z + stepZ;

      // Pemeriksaan sumbu X terlebih dahulu.
      const candidateX = new THREE.Vector3(
        nextX,
        desiredPos.y,
        resolved.z
      );

      if (!this.checkCollision(candidateX, radius, footY)) {
        resolved.x = nextX;
      }

      // Pemeriksaan sumbu Z setelah X.
      // Ini memungkinkan pemain bergerak menyusuri dinding.
      const candidateZ = new THREE.Vector3(
        resolved.x,
        desiredPos.y,
        nextZ
      );

      if (!this.checkCollision(candidateZ, radius, footY)) {
        resolved.z = nextZ;
      }
    }

    // Pemeriksaan akhir untuk menjaga pemain
    // tidak tertinggal di dalam collider.
    if (this.checkCollision(resolved, radius, footY)) {
      resolved = this.pushOut(resolved, radius, footY);
    }

    return resolved;
  }

  /**
   * Informasi jumlah collider yang terdaftar.
   * Berguna untuk debugging.
   */
  getColliderStats() {
    return {
      totalColliders: this.colliders.size,
      totalWalkSurfaces: this.walkSurfaces.length,
      colliderIds: Array.from(this.colliders.keys())
    };
  }
}

export default EnvironmentCollision;
