
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WALK_CONFIG } from '../config/modelConfig.js';

/**
 * Utilitas integrasi model GLB buatan Blender:
 * pemasangan di tanah, pembacaan collider bawaan GLB, permukaan lantai/tangga,
 * penggabungan mesh statis (mengurangi draw call) dan laporan pemeriksaan.
 */

export function findNode(root, name) {
  return root ? root.getObjectByName(name) || null : null;
}

/** Telusuri pohon objek; fn mengembalikan false untuk tidak menelusuri anak-anaknya. */
export function walkTree(obj, fn) {
  for (const child of obj.children.slice()) {
    if (fn(child) === false) continue;
    walkTree(child, fn);
  }
}

export function findNodesByPattern(root, pattern) {
  const re = new RegExp(pattern);
  const found = [];
  walkTree(root, (o) => {
    if (re.test(o.name)) {
      found.push(o);
      return false;
    }
    return true;
  });
  return found;
}

export function worldBox(obj) {
  return new THREE.Box3().setFromObject(obj);
}

/** Terapkan skala/rotasi/posisi lalu ratakan dasar node pondasi ke tanah. */
export function placeModel(model, placement, groundNodeName = null) {
  model.scale.setScalar(placement.scale ?? 1);
  model.rotation.set(0, THREE.MathUtils.degToRad(placement.rotationYDeg ?? 0), 0);
  model.position.set(
    placement.position?.x ?? 0,
    placement.position?.y ?? 0,
    placement.position?.z ?? 0
  );
  model.updateMatrixWorld(true);

  const targetGround =
    (placement.position?.y ?? 0) + (placement.yOffset ?? 0);

  const ground = groundNodeName ? findNode(model, groundNodeName) : null;

  if (ground) {
    const box = worldBox(ground);

    if (!box.isEmpty()) {
      model.position.y += targetGround - box.min.y;
      model.updateMatrixWorld(true);
    }
  } else if (groundNodeName) {
    console.warn(
      `[Model] Node pondasi "${groundNodeName}" tidak ditemukan; model dipasang di Y asal.`
    );
  }
}

export function hideNodes(model, names = []) {
  names.forEach((name) => {
    const node = findNode(model, name);

    if (node) {
      node.removeFromParent();
    } else {
      console.warn(
        `[Model] Node "${name}" yang akan disembunyikan tidak ditemukan.`
      );
    }
  });
}

/**
 * Membaca collider dan permukaan lantai dari model GLB.
 *
 * PERBAIKAN:
 * Collider dapat berupa Mesh, Line, atau LineSegments.
 * Sebelumnya hanya Mesh yang didaftarkan sehingga collider dinding
 * berbentuk garis pada GLB dapat terlewat.
 */
export function registerModelCollision(model, cfg, collision, prefix) {
  model.updateMatrixWorld(true);

  const stats = {
    blockers: 0,
    walkSurfaces: 0,
    missing: [],
  };

  const box = new THREE.Box3();

  const addBlock = (obj, id, minY, maxY) => {
    obj.updateWorldMatrix(true, true);

    box.setFromObject(obj, true);

    if (box.isEmpty()) {
      console.warn(`[Collision] Bounding box kosong: ${id}`);
      return;
    }

    const size = new THREE.Vector3();
    box.getSize(size);

    // Abaikan objek yang tidak memiliki ukuran pada bidang XZ.
    if (size.x <= 0.001 || size.z <= 0.001) {
      console.warn(`[Collision] Collider tidak valid: ${id}`, {
        sizeX: size.x,
        sizeY: size.y,
        sizeZ: size.z,
      });
      return;
    }

    collision.addBox(
      box.min.x,
      box.min.z,
      box.max.x,
      box.max.z,
      id,
      minY ?? box.min.y,
      maxY ?? box.max.y
    );

    stats.blockers++;

    console.info(`[Collision] Terdaftar: ${id}`, {
      minX: box.min.x,
      maxX: box.max.x,
      minY: minY ?? box.min.y,
      maxY: maxY ?? box.max.y,
      minZ: box.min.z,
      maxZ: box.max.z,
    });
  };

  // 1. Collider bawaan GLB.
  const colRoot = cfg.collisionRoot
    ? findNode(model, cfg.collisionRoot)
    : null;

  if (colRoot) {
    (cfg.blockingGroups || []).forEach((groupName) => {
      const group = findNode(colRoot, groupName);

      if (!group) {
        stats.missing.push(groupName);
        return;
      }

      group.traverse((obj) => {
        // Mendukung Mesh, Line, dan LineSegments.
        if (obj.isMesh || obj.isLine) {
          addBlock(
            obj,
            `${prefix}:${groupName}:${obj.name}`
          );
        }
      });
    });

    // Hapus grup visual collider dari scene setelah bounding box dibaca.
    colRoot.removeFromParent();
  } else if (cfg.collisionRoot) {
    stats.missing.push(cfg.collisionRoot);
  }

  // 2. Collider tambahan berdasarkan pola nama objek.
  (cfg.extraBlockers || []).forEach((rule) => {
    const nodes = findNodesByPattern(model, rule.match);

    if (nodes.length === 0) {
      stats.missing.push(rule.match);
    }

    nodes.forEach((node) => {
      addBlock(
        node,
        `${prefix}:extra:${node.name}`,
        rule.minY,
        rule.maxY
      );
    });
  });

  // 3. Permukaan lantai dan tangga.
  const margin = WALK_CONFIG.margin;

  (cfg.walkMeshPatterns || []).forEach((pattern) => {
    const nodes = findNodesByPattern(model, pattern);

    if (nodes.length === 0) {
      stats.missing.push(pattern);
    }

    nodes.forEach((node) => {
      box.setFromObject(node, true);

      if (box.isEmpty()) return;

      collision.addWalkSurface(
        box.min.x - margin,
        box.min.z - margin,
        box.max.x + margin,
        box.max.z + margin,
        box.max.y,
        `${prefix}:walk:${node.name}`
      );

      stats.walkSurfaces++;
    });
  });

  if (stats.missing.length > 0) {
    console.warn(
      `[Model:${prefix}] Node/pola tidak ditemukan di GLB: ${stats.missing.join(', ')}`
    );
  }

  console.info(`[Collision] Ringkasan ${prefix}:`, {
    blockers: stats.blockers,
    walkSurfaces: stats.walkSurfaces,
    missing: stats.missing,
  });

  return stats;
}

/**
 * Gabungkan mesh statis ber-material sama menjadi satu mesh.
 */
export function mergeStaticMeshes(
  model,
  { keepNodes = [], occluderGroups = [] } = {}
) {
  model.updateMatrixWorld(true);

  const keepRes = keepNodes.map((pattern) => new RegExp(pattern));

  const isKept = (obj) => {
    for (let node = obj; node && node !== model; node = node.parent) {
      if (keepRes.some((regex) => regex.test(node.name))) {
        return true;
      }
    }

    return false;
  };

  const groupOf = (obj) => {
    for (
      let node = obj.parent;
      node && node !== model;
      node = node.parent
    ) {
      if (occluderGroups.includes(node.name)) {
        return node.name;
      }
    }

    return 'static';
  };

  const inv = new THREE.Matrix4()
    .copy(model.matrixWorld)
    .invert();

  const buckets = new Map();
  const meshes = [];

  model.traverse((obj) => {
    if (
      obj.isMesh &&
      !obj.isSkinnedMesh &&
      !obj.isInstancedMesh
    ) {
      meshes.push(obj);
    }
  });

  const before = meshes.length;

  for (const mesh of meshes) {
    const material = mesh.material;
    const geometry = mesh.geometry;

    if (
      !material ||
      Array.isArray(material) ||
      !geometry ||
      !geometry.attributes?.position
    ) {
      continue;
    }

    if (
      material.transparent ||
      (material.transmission ?? 0) > 0 ||
      material.opacity < 1
    ) {
      continue;
    }

    if (isKept(mesh)) continue;

    if (geometry.groups && geometry.groups.length > 1) {
      continue;
    }

    if (
      geometry.morphAttributes &&
      Object.keys(geometry.morphAttributes).length
    ) {
      continue;
    }

    const relativeMatrix = new THREE.Matrix4().multiplyMatrices(
      inv,
      mesh.matrixWorld
    );

    if (relativeMatrix.determinant() < 0) continue;

    const signature =
      Object.keys(geometry.attributes).sort().join(',') +
      (geometry.index ? '|i' : '|n');

    const group = groupOf(mesh);
    const key = `${group}|${material.uuid}|${signature}`;

    if (!buckets.has(key)) {
      buckets.set(key, {
        group,
        material,
        items: [],
      });
    }

    buckets.get(key).items.push({
      mesh,
      rel: relativeMatrix,
    });
  }

  let created = 0;
  let removed = 0;

  const occluders = [];

  for (const bucket of buckets.values()) {
    if (bucket.items.length < 2) continue;

    const geometries = bucket.items.map(({ mesh, rel }) => {
      const geometry = mesh.geometry.clone();
      geometry.applyMatrix4(rel);
      return geometry;
    });

    const merged = mergeGeometries(geometries, false);

    geometries.forEach((geometry) => geometry.dispose());

    if (!merged) continue;

    const output = new THREE.Mesh(
      merged,
      bucket.material
    );

    output.name =
      `Merged_${bucket.group}_${bucket.material.name || 'material'}`;

    output.castShadow = true;
    output.receiveShadow = true;

    model.add(output);

    bucket.items.forEach(({ mesh }) => {
      mesh.removeFromParent();
      removed++;
    });

    created++;

    if (bucket.group !== 'static') {
      occluders.push(output);
    }
  }

  // Mesh dinding yang tidak ikut digabung tetap menjadi penghalang bidikan.
  if (occluderGroups.length) {
    occluderGroups.forEach((groupName) => {
      const node = findNode(model, groupName);

      if (!node) return;

      node.traverse((obj) => {
        if (
          obj.isMesh &&
          !obj.material?.transparent &&
          !occluders.includes(obj)
        ) {
          occluders.push(obj);
        }
      });
    });
  }

  return {
    occluders,
    before,
    removed,
    created,
  };
}

/** Atur bayangan dan bekukan matriks objek statis. */
export function finalizeStaticModel(
  model,
  { freeze = true } = {}
) {
  model.traverse((obj) => {
    if (obj.isMesh) {
      const transparent =
        obj.material &&
        (
          obj.material.transparent ||
          (obj.material.transmission ?? 0) > 0
        );

      obj.castShadow = !transparent;
      obj.receiveShadow = true;

      const materials = Array.isArray(obj.material)
        ? obj.material
        : [obj.material];

      materials.forEach((material) => {
        if (material && material.map) {
          material.map.anisotropy = Math.max(
            material.map.anisotropy || 1,
            4
          );
        }
      });
    }
  });

  model.updateMatrixWorld(true);

  if (freeze) {
    model.traverse((obj) => {
      obj.matrixAutoUpdate = false;
    });
  }
}

/** Laporan ringkas di console. */
export function reportModel(label, model, extra = {}) {
  const box = worldBox(model);
  const size = box.getSize(new THREE.Vector3());

  let meshes = 0;

  model.traverse((obj) => {
    if (obj.isMesh) meshes++;
  });

  console.info(
    `[Model] ${label}: dasar Y=${box.min.y.toFixed(2)} | ` +
    `ukuran ${size.x.toFixed(2)}x${size.y.toFixed(2)}x${size.z.toFixed(2)} m | ` +
    `X ${box.min.x.toFixed(1)}..${box.max.x.toFixed(1)}, ` +
    `Z ${box.min.z.toFixed(1)}..${box.max.z.toFixed(1)} | ` +
    `draw call (mesh): ${meshes}`,
    extra
  );

  return {
    box,
    size,
    meshes,
  };
}

/** Visualisasi collider merah dan permukaan lantai hijau. */
export function createCollisionDebugGroup(collision) {
  const group = new THREE.Group();
  group.name = 'Debug_Colliders';

  for (const collider of collision.colliders.values()) {
    const helper = new THREE.Box3Helper(
      collider.box,
      0xff3030
    );

    group.add(helper);
  }

  for (const surface of collision.walkSurfaces) {
    const box = new THREE.Box3(
      new THREE.Vector3(
        surface.minX,
        surface.top - 0.02,
        surface.minZ
      ),
      new THREE.Vector3(
        surface.maxX,
        surface.top,
        surface.maxZ
      )
    );

    group.add(
      new THREE.Box3Helper(box, 0x30ff60)
    );
  }

  return group;
}
