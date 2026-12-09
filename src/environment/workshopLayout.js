import * as THREE from 'three';

/**
 * Tata letak meja kerja di rumah produksi dalam KOORDINAT DUNIA.
 * PreparationSystem & FinishingSystem memakai objek ini, jadi posisi meja bisa dipindah
 * (atau rumah diputar) tanpa mengubah kode gameplay.
 *
 * Offset (dx, dz) memakai arah sumbu MEJA seperti rancangan awal (panjang meja sepanjang Z);
 * yaw memutar offset itu sesuai orientasi meja di dunia.
 */
function makeTable(center, yaw) {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  return {
    center: center.clone(),
    yaw,
    point(dx = 0, dz = 0) {
      // rotasi sumbu Y gaya three.js: x' = x cos + z sin ; z' = -x sin + z cos
      return new THREE.Vector3(
        center.x + dx * cos + dz * sin,
        center.y,
        center.z - dx * sin + dz * cos
      );
    }
  };
}

export function createWorkshopLayout({ prepCenter, prepYaw = 0, storageCenter, storageYaw = 0, toolCenter = storageCenter, toolYaw = storageYaw }) {
  const prep = makeTable(prepCenter, prepYaw);
  const storage = makeTable(storageCenter, storageYaw);
  const tools = makeTable(toolCenter, toolYaw);
  return {
    prep,
    storage,
    tools,
    prepPoint: (dx, dz) => prep.point(dx, dz),
    storagePoint: (dx, dz) => storage.point(dx, dz),
    toolPoint: (dx, dz) => tools.point(dx, dz),
    /** Titik kain jadi diletakkan di Meja Persiapan */
    clothPoint: () => prep.point(0, 0).add(new THREE.Vector3(0, 0.006, 0))
  };
}

/** Tata letak bawaan lama (ruang tenun prosedural di X = -13.65). Dipakai bila model GLB gagal dimuat. */
export function createLegacyWorkshopLayout() {
  return createWorkshopLayout({
    prepCenter: new THREE.Vector3(-13.5, 0.88, 3.5),
    storageCenter: new THREE.Vector3(-14.7, 0.88, 0.2),
    toolCenter: new THREE.Vector3(-12.6, 0.88, 0.2)
  });
}
