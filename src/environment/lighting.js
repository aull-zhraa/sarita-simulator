import * as THREE from 'three';

/**
 * Mengatur pencahayaan environment (matahari, langit, dan lampu pengisi interior)
 * agar ukiran Passura, kayu gelap Tongkonan, dan ruangan dalam terlihat jelas & natural.
 */
export function setupEnvironmentLighting(scene) {
  const lightingGroup = new THREE.Group();
  lightingGroup.name = 'Environment_Lighting';

  // 1. Hemisphere Light (Langit cerah Toraja & pantulan tanah hangat)
  const hemiLight = new THREE.HemisphereLight(0xdbeeff, 0x5c4734, 0.85);
  hemiLight.position.set(0, 25, 0);
  lightingGroup.add(hemiLight);

  // 2. Directional Light Utama (Matahari) dengan area shadow mencakup atap Tongkonan setinggi ~9.6m
  const sunLight = new THREE.DirectionalLight(0xfff4e0, 1.85);
  sunLight.position.set(16, 24, 14);
  sunLight.castShadow = true;

  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 75;

  const frustumSize = 22;
  sunLight.shadow.camera.left = -frustumSize;
  sunLight.shadow.camera.right = frustumSize;
  sunLight.shadow.camera.top = frustumSize;
  sunLight.shadow.camera.bottom = -frustumSize;

  // Bias halus untuk mencegah shadow acne pada ukiran Passura & atap bambu
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.02;
  lightingGroup.add(sunLight);

  // 3. Fill Light lembut dari arah depan-samping agar ukiran dinding & tanduk kerbau tidak terlalu gelap
  const fillLight = new THREE.DirectionalLight(0xcfe2ff, 0.45);
  fillLight.position.set(-14, 10, 16);
  fillLight.castShadow = false;
  lightingGroup.add(fillLight);

  // 4. Lampu Interior Hangat di dalam Banua (Y = 3.45m, di bawah plafon 3.89m)
  // Agar ruangan interior tetap terlihat jelas saat pemain masuk ke dalam Tongkonan
  const interiorLight = new THREE.PointLight(0xffd6a5, 1.15, 7.5, 1.5);
  interiorLight.position.set(0, 3.45, 0);
  interiorLight.castShadow = false; // Nonaktifkan shadow pada point light demi performa FPS tinggi
  lightingGroup.add(interiorLight);

  scene.add(lightingGroup);

  return {
    group: lightingGroup,
    sunLight,
    hemiLight,
    fillLight,
    interiorLight,
    setInteriorLightPosition(tongkonanPos) {
      interiorLight.position.set(
        tongkonanPos.x,
        tongkonanPos.y + 3.45,
        tongkonanPos.z
      );
    },
    dispose() {
      scene.remove(lightingGroup);
    },
  };
}