import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MODEL_BASE_PATH } from '../config/modelConfig.js';

/**
 * Pemuat model GLB/GLTF yang dapat dipakai ulang.
 *  - Asinkron, dengan cache per URL (file yang sama tidak diunduh/diparse dua kali).
 *  - Pemakaian kedua untuk URL yang sama otomatis memakai salinan (SkeletonUtils.clone
 *    aman untuk model berkerangka/animasi).
 *  - Tidak pernah melempar error ke pemanggil: kegagalan dicatat di console dan mengembalikan null,
 *    sehingga game tetap berjalan memakai objek cadangan.
 */
export class ModelLoader {
  constructor(scene = null) {
    this.scene = scene;
    this.loader = new GLTFLoader();
    this.cache = new Map(); // url -> Promise<gltf>
    this.handedOut = new Set(); // url yang scene aslinya sudah diberikan
  }

  /** "namafile.glb" -> URL lengkap sesuai base Vite (mis. ./models/namafile.glb). */
  resolveUrl(path) {
    if (/^(https?:)?\/\//.test(path) || path.startsWith('blob:') || path.startsWith('data:')) return path;
    const base = (import.meta.env && import.meta.env.BASE_URL) || '/';
    const cleaned = String(path).replace(/^\/+/, '');
    const rel = cleaned.startsWith(MODEL_BASE_PATH) ? cleaned : `${MODEL_BASE_PATH}${cleaned}`;
    return `${base}${rel}`;
  }

  loadGLTF(path, onProgress = null) {
    const url = this.resolveUrl(path);
    if (!this.cache.has(url)) {
      const promise = this.loader.loadAsync(url, (evt) => {
        if (evt && evt.lengthComputable && typeof onProgress === 'function') {
          onProgress(evt.loaded / evt.total);
        }
      });
      this.cache.set(url, promise);
      // Jangan simpan promise yang gagal agar pemuatan ulang bisa dicoba lagi
      promise.catch(() => this.cache.delete(url));
    }
    return this.cache.get(url);
  }

  /**
   * loadModel(path, position, rotation, scale, options)
   *  - position : {x,y,z} (meter)
   *  - rotation : {x,y,z} dalam radian, atau angka tunggal = rotasi sumbu Y
   *  - scale    : angka (seragam) atau {x,y,z}
   *  - options  : { addToScene = true, onProgress, name }
   * Mengembalikan { scene, animations, gltf, url } atau null jika gagal.
   */
  async loadModel(path, position = null, rotation = null, scale = 1, options = {}) {
    const url = this.resolveUrl(path);
    try {
      const gltf = await this.loadGLTF(path, options.onProgress);
      let root;
      if (this.handedOut.has(url)) {
        root = cloneSkinned(gltf.scene);
      } else {
        root = gltf.scene;
        this.handedOut.add(url);
      }
      if (options.name) root.name = options.name;

      if (position) root.position.set(position.x ?? 0, position.y ?? 0, position.z ?? 0);
      if (typeof rotation === 'number') root.rotation.set(0, rotation, 0);
      else if (rotation) root.rotation.set(rotation.x ?? 0, rotation.y ?? 0, rotation.z ?? 0);
      if (typeof scale === 'number') root.scale.setScalar(scale);
      else if (scale) root.scale.set(scale.x ?? 1, scale.y ?? 1, scale.z ?? 1);
      root.updateMatrixWorld(true);

      if (options.addToScene !== false && this.scene) this.scene.add(root);

      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      console.info(
        `[ModelLoader] OK  ${path}  ukuran ${size.x.toFixed(2)} x ${size.y.toFixed(2)} x ${size.z.toFixed(2)} m, ` +
          `animasi: ${gltf.animations?.length || 0}`
      );
      return { scene: root, animations: gltf.animations || [], gltf, url };
    } catch (error) {
      console.error(
        `[ModelLoader] GAGAL memuat "${path}" (${url}).\n` +
          `Kemungkinan: file belum ada di folder public/models/, nama file berbeda, atau file bukan GLB yang valid.\n` +
          `Game tetap berjalan dengan objek cadangan.`,
        error
      );
      return null;
    }
  }
}

export default ModelLoader;
