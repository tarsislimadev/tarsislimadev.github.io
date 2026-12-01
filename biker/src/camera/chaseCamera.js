import * as THREE from 'three';
import { CONFIG } from '../../config.js';

export class ChaseCamera {
  constructor(camera) {
    this.camera = camera;
    this.targetPosition = new THREE.Vector3();
    this.targetLookAt = new THREE.Vector3();
    this.currentPosition = new THREE.Vector3();
    this.currentLookAt = new THREE.Vector3();
    this.baseFov = CONFIG.camera.baseFov;
    this.camera.fov = this.baseFov;
  }

  update(bike, dt) {
    const { camera } = CONFIG;
    const pos = bike.getChassisPosition();
    const forward = bike.getForwardVector();
    const up = bike.getUpVector();
    const right = bike.getRightVector();

    const speedRatio = Math.min(1, bike.currentSpeed / 120);

    const desiredDistance = camera.followDistance + speedRatio * 2;
    const desiredHeight = camera.followHeight + speedRatio * 1.5;
    const lookAhead = camera.lookAheadDistance + speedRatio * 10;

    this.targetPosition
      .copy(pos)
      .addScaledVector(forward, -desiredDistance)
      .addScaledVector(up, desiredHeight);

    this.targetLookAt
      .copy(pos)
      .addScaledVector(forward, lookAhead)
      .addScaledVector(up, 0.5);

    const tilt = right.clone().multiplyScalar(bike.balanceController.currentLean * camera.tiltFactor);
    this.targetPosition.add(tilt);
    this.targetLookAt.add(tilt);

    const posDamp = 1 - Math.exp(-camera.positionDamping * dt);
    const rotDamp = 1 - Math.exp(-camera.rotationDamping * dt);

    this.currentPosition.lerp(this.targetPosition, posDamp);
    this.currentLookAt.lerp(this.targetLookAt, rotDamp);

    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);

    const targetFov = THREE.MathUtils.lerp(camera.baseFov, camera.maxFov, speedRatio * camera.fovSpeed * 60);
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 1 - Math.exp(-8 * dt));
    this.camera.updateProjectionMatrix();
  }

  reset(position, lookAt) {
    this.currentPosition.copy(position);
    this.currentLookAt.copy(lookAt);
    this.targetPosition.copy(position);
    this.targetLookAt.copy(lookAt);
    this.camera.position.copy(position);
    this.camera.lookAt(lookAt);
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
  }
}