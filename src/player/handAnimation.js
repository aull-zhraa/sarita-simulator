export class HandAnimationController {
  constructor(playerHands) {
    this.hands = playerHands;
    this.actionPulse = 0;
  }

  triggerActionPulse() {
    this.actionPulse = 1.0;
  }

  update(delta, elapsed, isMoving = false) {
    if (!this.hands) return;

    const dt = Math.min(delta || 0.016, 0.1);
    if (this.actionPulse > 0) {
      this.actionPulse = Math.max(0, this.actionPulse - dt * 4.2);
    }

    const bobSpeed = isMoving ? 9.5 : 2.1;
    const bobAmpY = isMoving ? 0.014 : 0.0035;
    const bobAmpX = isMoving ? 0.011 : 0.002;

    const waveY = Math.sin(elapsed * bobSpeed) * bobAmpY;
    const waveX = Math.cos(elapsed * bobSpeed * 0.5) * bobAmpX;
    const reachZ = -Math.sin(this.actionPulse * Math.PI) * 0.09;
    const reachY = Math.sin(this.actionPulse * Math.PI) * 0.04;

    this.hands.leftHand.position.set(
      this.hands.leftBasePos.x + waveX,
      this.hands.leftBasePos.y + waveY,
      this.hands.leftBasePos.z
    );

    this.hands.rightHand.position.set(
      this.hands.rightBasePos.x + waveX,
      this.hands.rightBasePos.y - waveY + reachY,
      this.hands.rightBasePos.z + reachZ
    );
  }
}

export default HandAnimationController;