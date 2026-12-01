import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { CONFIG } from '../../config.js';

export class BalanceController {
  constructor() {
    this.targetLean = 0;
    this.currentLean = 0;
    this.targetPitch = 0;
    this.currentPitch = 0;
  }

  update(bike, input, dt) {
    const { balance } = CONFIG.physics;
    const { chassisBody, isAirborne, getUpVector, getForwardVector, getRightVector } = bike;

    const up = getUpVector();
    const forward = getForwardVector();
    const right = getRightVector();

    const upDot = up.y;

    if (isAirborne) {
      this._updateAirborne(bike, input, dt, balance, up, forward, right);
    } else {
      this._updateGrounded(bike, input, dt, balance, up, forward, right, upDot);
    }
  }

  _updateGrounded(bike, input, dt, balance, up, forward, right, upDot) {
    const { chassisBody } = bike;

    this.targetLean = -input.steer * balance.leanTargetFactor;
    this.currentLean = THREE.MathUtils.lerp(this.currentLean, this.targetLean, 1 - Math.exp(-balance.leanRate * dt));

    const leanAxis = forward.clone();
    const currentLeanQuat = new THREE.Quaternion().setFromAxisAngle(leanAxis, this.currentLean);
    const uprightQuat = new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(0, 1, 0));
    const targetQuat = uprightQuat.multiply(currentLeanQuat);

    const currentQuat = new THREE.Quaternion(
      chassisBody.quaternion.x,
      chassisBody.quaternion.y,
      chassisBody.quaternion.z,
      chassisBody.quaternion.w
    );

    const deltaQuat = targetQuat.clone().multiply(currentQuat.invert());
    const axis = new THREE.Vector3();
    let angle = 0;
    deltaQuat.setFromAxisAngle(axis, angle);
    deltaQuat.toAxisAngle(axis, angle);

    if (angle > 0.01) {
      const torque = axis.clone().multiplyScalar(balance.uprightTorque * angle * Math.min(1, upDot * 3));
      chassisBody.torque.x += torque.x;
      chassisBody.torque.y += torque.y;
      chassisBody.torque.z += torque.z;
    }

    const angularVel = new THREE.Vector3(
      chassisBody.angularVelocity.x,
      chassisBody.angularVelocity.y,
      chassisBody.angularVelocity.z
    );
    const damping = angularVel.clone().multiplyScalar(-0.8 * dt);
    chassisBody.torque.x += damping.x;
    chassisBody.torque.y += damping.y;
    chassisBody.torque.z += damping.z;
  }

  _updateAirborne(bike, input, dt, balance, up, forward, right) {
    const { chassisBody } = bike;

    this.targetPitch = (input.leanBackward - input.leanForward) * 0.8;
    this.currentPitch = THREE.MathUtils.lerp(this.currentPitch, this.targetPitch, 1 - Math.exp(-balance.pitchRate * dt));

    const pitchAxis = right.clone();
    const pitchQuat = new THREE.Quaternion().setFromAxisAngle(pitchAxis, this.currentPitch);
    const leanAxis = forward.clone();
    const leanQuat = new THREE.Quaternion().setFromAxisAngle(leanAxis, this.currentLean);
    const targetQuat = pitchQuat.multiply(leanQuat);

    const currentQuat = new THREE.Quaternion(
      chassisBody.quaternion.x,
      chassisBody.quaternion.y,
      chassisBody.quaternion.z,
      chassisBody.quaternion.w
    );

    const deltaQuat = targetQuat.clone().multiply(currentQuat.invert());
    let axis = new THREE.Vector3();
    let angle = 0;
    deltaQuat.toAxisAngle(axis, angle);

    if (angle > 0.01) {
      const torque = axis.clone().multiplyScalar(balance.pitchControlTorque * angle);
      chassisBody.torque.x += torque.x;
      chassisBody.torque.y += torque.y;
      chassisBody.torque.z += torque.z;
    }

    const uprightAxis = new THREE.Vector3(0, 1, 0);
    const uprightAngle = Math.acos(Math.max(-1, Math.min(1, up.y)));
    if (uprightAngle > 0.05) {
      const cross = new THREE.Vector3().crossVectors(up, uprightAxis).normalize();
      const torque = cross.multiplyScalar(balance.airborneUprightTorque * uprightAngle);
      chassisBody.torque.x += torque.x;
      chassisBody.torque.y += torque.y;
      chassisBody.torque.z += torque.z;
    }
  }

  reset() {
    this.targetLean = 0;
    this.currentLean = 0;
    this.targetPitch = 0;
    this.currentPitch = 0;
  }
}