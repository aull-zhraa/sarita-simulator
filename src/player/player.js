import * as THREE from 'three';
import { PLAYER_CONFIG, WORLD_BOUNDS } from '../config/gameConfig.js';

export class Player {
  constructor(camera, collisionSystem = null) {
    this.camera = camera;
    this.collisionSystem = collisionSystem;

    this.eyeHeight = PLAYER_CONFIG.eyeHeight || PLAYER_CONFIG.height || 1.65;
    this.radius = PLAYER_CONFIG.radius || 0.35;
    this.walkSpeed = PLAYER_CONFIG.walkSpeed || 4.6;
    this.sprintSpeed = PLAYER_CONFIG.sprintSpeed || 6.5;

    const spawn = PLAYER_CONFIG.spawnPosition || { x: 0, y: this.eyeHeight, z: 11.5 };
    this.position = new THREE.Vector3(spawn.x, spawn.y, spawn.z);

    this.yaw = 0;
    this.pitch = 0;
    this.moveForward = 0;
    this.moveRight = 0;
    this.isSprinting = false;
    this.isMoving = false;

    this.camera.rotation.order = 'YXZ';
    this.syncCamera();
  }

  setPosition(x, y = this.eyeHeight, z = 0) {
    this.position.set(x, y, z);
    this.applyGroundHeight(1);
    this.syncCamera();
  }

  setYaw(yawRadians = 0) {
    this.yaw = yawRadians;
    this.syncCamera();
  }

  rotate(deltaYaw, deltaPitch) {
    this.yaw += deltaYaw;
    this.pitch += deltaPitch;
    const maxPitch = Math.PI * 0.44;
    this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));
    this.syncCamera();
  }

  setMoveInput(forwardAxis, rightAxis, isSprinting = false) {
    this.moveForward = forwardAxis;
    this.moveRight = rightAxis;
    this.isSprinting = Boolean(isSprinting);
  }

  syncCamera() {
    if (!this.camera) return;
    this.camera.position.copy(this.position);
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }

  update(delta) {
    const dt = Math.min(delta || 0.016, 0.1);
    const hasInput = Math.abs(this.moveForward) > 0.001 || Math.abs(this.moveRight) > 0.001;
    this.isMoving = hasInput;

    if (!hasInput) {
      this.applyGroundHeight(dt);
      this.syncCamera();
      return;
    }

    const forwardVec = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const rightVec = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    const moveDir = new THREE.Vector3()
      .addScaledVector(forwardVec, this.moveForward)
      .addScaledVector(rightVec, this.moveRight);

    if (moveDir.lengthSq() > 0) {
      moveDir.normalize();
    }

    const speed = this.isSprinting ? this.sprintSpeed : this.walkSpeed;
    const step = moveDir.multiplyScalar(speed * dt);

    const nextPos = this.position.clone().add(step);
    nextPos.x = Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, nextPos.x));
    nextPos.z = Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, nextPos.z));
    // Tinggi kaki saat ini (0 di tanah; lebih tinggi saat di lantai rumah panggung / tangga)
    const footY = this.position.y - this.eyeHeight;
    nextPos.y = this.position.y;

    if (this.collisionSystem) {
      if (typeof this.collisionSystem.resolvePlayerMovement === 'function') {
        const resolved = this.collisionSystem.resolvePlayerMovement(
          this.position,
          nextPos,
          this.radius,
          footY
        );
        if (resolved) {
          this.position.x = resolved.x;
          this.position.z = resolved.z;
          this.applyGroundHeight(dt);
          this.syncCamera();
          return;
        }
      } else if (typeof this.collisionSystem.checkCollision === 'function') {
        const tryX = new THREE.Vector3(nextPos.x, this.position.y, this.position.z);
        if (!this.collisionSystem.checkCollision(tryX, this.radius, footY)) {
          this.position.x = nextPos.x;
        }
        const tryZ = new THREE.Vector3(this.position.x, this.position.y, nextPos.z);
        if (!this.collisionSystem.checkCollision(tryZ, this.radius, footY)) {
          this.position.z = nextPos.z;
        }
        this.applyGroundHeight(dt);
        this.syncCamera();
        return;
      }
    }

    this.position.x = nextPos.x;
    this.position.z = nextPos.z;
    this.applyGroundHeight(dt);
    this.syncCamera();
  }

  /**
   * Sesuaikan tinggi kamera dengan lantai/anak tangga di bawah pemain.
   * Perubahan tinggi dihaluskan agar naik tangga terasa mulus, bukan melompat.
   */
  applyGroundHeight(dt = 0.016) {
    const cs = this.collisionSystem;
    let targetY = this.eyeHeight;
    if (cs && typeof cs.getGroundHeight === 'function') {
      const footY = this.position.y - this.eyeHeight;
      targetY = cs.getGroundHeight(this.position.x, this.position.z, footY) + this.eyeHeight;
    }
    const diff = targetY - this.position.y;
    if (Math.abs(diff) < 0.002 || Math.abs(diff) > 4) {
      this.position.y = targetY;
    } else {
      this.position.y += diff * Math.min(1, dt * 14);
    }
  }
}

export default Player;