import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const TONGKONAN_MODEL_PATH = '/models/environment/tongkonan.glb';

// Cache instance utama agar tidak memuat ulang file GLB berkali-kali
let cachedTongkonanTemplate = null;

/**
 * Memuat model 3D Rumah Tongkonan (.glb) secara asynchronous
 * dengan mempertahankan material PBR dan tekstur asli dari Blender.
 *
 * @param {Object} options
 * @param {THREE.Vector3} [options.position] - Posisi rumah di world space
 * @param {number} [options.rotationY] - Rotasi sumbu Y dalam radian
 * @param {number} [options.scale] - Skala seragam (default 1.0 karena model sudah 1:1 meter)
 * @param {Function} [options.onProgress] - Callback progress loading (0 - 100)
 * @returns {Promise<{ group: THREE.Group, metadata: Object, dispose: Function }>}
 */
export async function createTongkonan(options = {}) {
  const {
    position = new THREE.Vector3(0, 0, 0),
    rotationY = 0,
    scale = 1.0,
    onProgress = null,
  } = options;

  try {
    if (!cachedTongkonanTemplate) {
      cachedTongkonanTemplate = await loadGLBModel(TONGKONAN_MODEL_PATH, onProgress);
    }

    // Gunakan clone jika perlu instance baru tanpa memuat ulang asset dari jaringan
    const modelInstance = cachedTongkonanTemplate.clone(true);

    const tongkonanGroup = new THREE.Group();
    tongkonanGroup.name = 'Tongkonan_Main_Building';
    tongkonanGroup.add(modelInstance);

    // Terapkan skala, rotasi, dan posisi
    tongkonanGroup.scale.setScalar(scale);
    tongkonanGroup.rotation.y = rotationY;
    tongkonanGroup.position.copy(position);

    // Pastikan matriks ter-update sebelum menghitung Bounding Box
    tongkonanGroup.updateMatrixWorld(true);

    // Konfigurasi shadow dan pastikan material asli Blender tetap terjaga
    const partNodes = {};
    modelInstance.traverse((child) => {
      if (child.name) {
        partNodes[child.name] = child;
      }

      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;

        // Pastikan normal valid untuk pencahayaan yang akurat
        if (child.geometry && !child.geometry.attributes.normal) {
          child.geometry.computeVertexNormals();
        }

        // Pertahankan material PBR asli dari Blender, hanya pastikan colorSpace & kebutuhan interior
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((mat) => {
          if (!mat) return;

          if (mat.map) {
            mat.map.colorSpace = THREE.SRGBColorSpace;
            mat.map.anisotropy = 4;
          }

          // Pastikan dinding & lantai interior tidak tembus pandang dari sisi dalam
          if (
            mat.name === 'Mat_DindingInterior' ||
            mat.name === 'Mat_LantaiInterior' ||
            mat.name === 'Mat_UkiranPassura'
          ) {
            mat.side = THREE.DoubleSide;
          }

          mat.needsUpdate = true;
        });
      }
    });

    // Hitung Bounding Box aktual setelah transformasi
    const boundingBox = new THREE.Box3().setFromObject(tongkonanGroup);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    boundingBox.getSize(size);
    boundingBox.getCenter(center);

    // Koreksi otomatis jika dasar umpak sedikit melayang/tenggelam akibat skala
    const groundOffsetY = position.y - boundingBox.min.y;
    if (Math.abs(groundOffsetY) > 0.001) {
      tongkonanGroup.position.y += groundOffsetY;
      tongkonanGroup.updateMatrixWorld(true);
      boundingBox.setFromObject(tongkonanGroup);
    }

    const metadata = {
      boundingBox,
      size,
      center,
      hasInterior: Boolean(partNodes['Lantai_Interior'] && partNodes['Dinding_Interior']),
      entranceLocalZ: 2.85 * scale,
      floorLocalY: 2.165 * scale,
      partNodes,
    };

    const dispose = () => {
      tongkonanGroup.traverse((obj) => {
        if (obj.isMesh) {
          if (obj.geometry) obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (!m) return;
            if (m.map) m.map.dispose();
            if (m.bumpMap) m.bumpMap.dispose();
            if (m.roughnessMap) m.roughnessMap.dispose();
            if (m.normalMap) m.normalMap.dispose();
            m.dispose();
          });
        }
      });
    };

    return {
      group: tongkonanGroup,
      metadata,
      dispose,
    };
  } catch (error) {
    console.error('[Tongkonan] Gagal memuat model GLB:', error);
    throw error;
  }
}

/**
 * Helper internal untuk membungkus GLTFLoader ke dalam Promise.
 */
function loadGLBModel(url, onProgress) {
  const loader = new GLTFLoader();

  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        if (!gltf || !gltf.scene) {
          reject(new Error(`Scene kosong pada file GLB: ${url}`));
          return;
        }
        resolve(gltf.scene);
      },
      (xhr) => {
        if (onProgress && xhr.lengthComputable) {
          const percent = Math.round((xhr.loaded / xhr.total) * 100);
          onProgress(percent);
        }
      },
      (err) => {
        reject(new Error(`Error memuat ${url}: ${err?.message || err}`));
      }
    );
  });
}

/**
 * Membersihkan template cache dari memori jika scene di-reset penuh.
 */
export function clearTongkonanCache() {
  if (!cachedTongkonanTemplate) return;
  cachedTongkonanTemplate.traverse((obj) => {
    if (obj.isMesh) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => m?.dispose());
    }
  });
  cachedTongkonanTemplate = null;
}