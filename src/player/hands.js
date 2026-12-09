import * as THREE from 'three';

export class PlayerHands {
  constructor(camera) {
    this.camera = camera;
    this.root = new THREE.Group();
    this.root.name = 'FirstPerson_PlayerHands';

    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xc8966e,
      roughness: 0.72,
      metalness: 0.04
    });

    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0x3b2314,
      roughness: 0.85
    });

    this.leftHand = this.createHandGroup(skinMat, sleeveMat, -1);
    this.rightHand = this.createHandGroup(skinMat, sleeveMat, 1);

    this.leftBasePos = new THREE.Vector3(-0.27, -0.25, -0.44);
    this.rightBasePos = new THREE.Vector3(0.27, -0.25, -0.44);

    this.leftHand.position.copy(this.leftBasePos);
    this.rightHand.position.copy(this.rightBasePos);

    this.holdAnchor = new THREE.Group();
    this.holdAnchor.name = 'RightHand_HoldAnchor';
    this.holdAnchor.position.set(-0.04, 0.06, -0.14);
    this.rightHand.add(this.holdAnchor);

    this.root.add(this.leftHand, this.rightHand);
    if (this.camera) {
      this.camera.add(this.root);
    }
  }

  createHandGroup(skinMat, sleeveMat, sideSign) {
    const handGroup = new THREE.Group();

    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.07, 0.24), sleeveMat);
    forearm.position.set(0, -0.02, 0.08);
    forearm.rotation.x = 0.25;

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.055, 0.095), skinMat);
    palm.position.set(0, 0.005, -0.05);

    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 0.05), skinMat);
    thumb.position.set(-sideSign * 0.036, 0.015, -0.045);
    thumb.rotation.y = sideSign * 0.45;

    handGroup.add(forearm, palm, thumb);
    return handGroup;
  }

  getHoldAnchor() {
    return this.holdAnchor;
  }

  setInspectMode(isInspecting) {
    this.root.visible = !isInspecting;
  }
}

export const InteractiveHands = PlayerHands;
export default PlayerHands;