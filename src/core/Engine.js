import * as THREE from 'three';
import { CAMERA_CONFIG, RENDER_CONFIG } from '../config/gameConfig.js';

export class Engine {
  constructor(container) {
    this.container =
      container ||
      document.getElementById('canvas-container') ||
      document.getElementById('game-container');

    if (!this.container) {
      this.container = document.createElement('div');
      this.container.id = 'canvas-container';
      document.body.prepend(this.container);
    }

    Object.assign(this.container.style, {
      position: 'fixed',
      top: '0',
      left: '0',
      width: '100vw',
      height: '100vh',
      zIndex: '0',
      pointerEvents: 'auto',
      overflow: 'hidden'
    });

    const width = window.innerWidth || 1280;
    const height = window.innerHeight || 720;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87b5c9);
    this.scene.fog = new THREE.FogExp2(0x87b5c9, 0.009);

    this.camera = new THREE.PerspectiveCamera(
      CAMERA_CONFIG?.fov || 65,
      width / height,
      CAMERA_CONFIG?.near || 0.1,
      CAMERA_CONFIG?.far || 240
    );
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({
      antialias: RENDER_CONFIG?.antialias !== false,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    Object.assign(this.renderer.domElement.style, {
      display: 'block',
      width: '100%',
      height: '100%'
    });

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.clock = new THREE.Clock();
    this.updateCallbacks = new Set();
    this.isRunning = false;
    this.animationFrameId = null;

    this.onResize = this.handleResize.bind(this);
    window.addEventListener('resize', this.onResize);
  }

  handleResize() {
    if (!this.renderer || !this.camera) return;
    const width = window.innerWidth || 1280;
    const height = window.innerHeight || 720;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  onUpdate(callback) {
    if (typeof callback === 'function') {
      this.updateCallbacks.add(callback);
    }
    return () => this.updateCallbacks.delete(callback);
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.clock.start();

    const animate = () => {
      if (!this.isRunning) return;
      this.animationFrameId = window.requestAnimationFrame(animate);

      const delta = this.clock.getDelta();
      const elapsed = this.clock.getElapsedTime();

      this.updateCallbacks.forEach((cb) => cb(delta, elapsed));
      this.renderer.render(this.scene, this.camera);
    };

    animate();
  }

  stop() {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      window.cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  dispose() {
    this.stop();
    window.removeEventListener('resize', this.onResize);
    this.renderer?.dispose();
  }
}

export default Engine;