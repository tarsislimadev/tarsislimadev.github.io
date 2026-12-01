import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { CONFIG } from '../../config.js';
import { BalanceController } from './balance.js';

export class Bike {
  constructor(world) {
    this.world = world;
    this.vehicle = null;
    this.chassisBody = null;
    this.mesh = null;
    this.wheelMeshes = [];
    this.wheelBodies = [];
    this.balanceController = new BalanceController();
    this.isAirborne = false;
    this.wheelContact = { front: false, rear: false };
    this.rearWheelSpeed = 0;
    this.currentSpeed = 0;
    this.maxSpeed = 0;
    this._createPhysics();
    this._createVisuals();
  }

  _createPhysics() {
    const { chassis, wheel, wheelPositions, engine } = CONFIG.physics;

    this.chassisBody = new CANNON.Body({
      mass: chassis.mass,
      shape: new CANNON.Box(new CANNON.Vec3(chassis.width / 2, chassis.height / 2, chassis.depth / 2)),
      material: new CANNON.Material('chassis'),
    });
    this.chassisBody.centerOfMass.set(
      chassis.centerOfMassOffset.x,
      chassis.centerOfMassOffset.y,
      chassis.centerOfMassOffset.z
    );
    this.chassisBody.angularDamping = 0.15;

    this.vehicle = new CANNON.RaycastVehicle({
      chassisBody: this.chassisBody,
      indexRightAxis: 0,
      indexUpAxis: 1,
      indexForwardAxis: 2,
    });

    const wheelOptions = {
      radius: wheel.radius,
      directionLocal: new CANNON.Vec3(0, -1, 0),
      suspensionStiffness: wheel.suspensionStiffness,
      suspensionRestLength: wheel.suspensionRestLength,
      maxSuspensionForce: 100000,
      maxSuspensionTravel: wheel.maxSuspensionTravel,
      frictionSlip: wheel.frictionSlip,
      rollInfluence: wheel.rollInfluence,
      dampingRelaxation: wheel.dampingRelaxation,
      dampingCompression: wheel.dampingCompression,
      chassisConnectionPointLocal: new CANNON.Vec3(),
      axleLocal: new CANNON.Vec3(-1, 0, 0),
    };

    wheelOptions.chassisConnectionPointLocal.set(
      wheelPositions.front.x,
      wheelPositions.front.y,
      wheelPositions.front.z
    );
    this.vehicle.addWheel(wheelOptions);

    wheelOptions.chassisConnectionPointLocal.set(
      wheelPositions.rear.x,
      wheelPositions.rear.y,
      wheelPositions.rear.z
    );
    this.vehicle.addWheel(wheelOptions);

    this.vehicle.wheelInfos.forEach((wi, i) => {
      wi.sideImpulse = 0;
      const wb = new CANNON.Body({ mass: 0 });
      wb.collisionResponse = false;
      this.wheelBodies.push(wb);
    });

    this.world.addBody(this.chassisBody);
    this.vehicle.addToWorld(this.world);
  }

  _createVisuals() {
    this.mesh = new THREE.Group();

    const chassisGeo = new THREE.BoxGeometry(
      CONFIG.physics.chassis.width,
      CONFIG.physics.chassis.height,
      CONFIG.physics.chassis.depth
    );
    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a2e,
      roughness: 0.3,
      metalness: 0.7,
    });
    const chassisMesh = new THREE.Mesh(chassisGeo, chassisMat);
    chassisMesh.castShadow = true;
    chassisMesh.receiveShadow = true;
    chassisMesh.position.y = CONFIG.physics.chassis.height / 2;
    this.mesh.add(chassisMesh);

    const wheelGeo = new THREE.CylinderGeometry(
      CONFIG.physics.wheel.radius,
      CONFIG.physics.wheel.radius,
      CONFIG.physics.wheel.width,
      16
    );
    const wheelMat = new THREE.MeshStandardMaterial({
      color: 0x0a0a0a,
      roughness: 0.8,
      metalness: 0.2,
    });

    for (let i = 0; i < 2; i++) {
      const wheelMesh = new THREE.Mesh(wheelGeo, wheelMat);
      wheelMesh.castShadow = true;
      wheelMesh.receiveShadow = true;
      wheelMesh.rotation.z = Math.PI / 2;
      this.mesh.add(wheelMesh);
      this.wheelMeshes.push(wheelMesh);
    }
  }

  update(input, dt) {
    const { engine, wheel } = CONFIG.physics;
    const { vehicle, chassisBody } = this;

    const maxForce = engine.maxForce * input.accelerate;
    const brakeForce = engine.maxBrakeForce * input.brake;
    const steerAngle = engine.maxSteerAngle * input.steer;

    vehicle.setWheelForce(maxForce, 1);
    vehicle.setWheelForce(0, 0);
    vehicle.setBrake(brakeForce, 1);
    vehicle.setBrake(brakeForce * 0.6, 0);
    vehicle.setSteeringValue(steerAngle, 0);
    vehicle.setSteeringValue(steerAngle * 0.3, 1);

    this._updateWheelTransforms();
    this._checkGroundContact();
    this.balanceController.update(this, input, dt);

    const vel = chassisBody.velocity;
    this.currentSpeed = Math.sqrt(vel.x * vel.x + vel.z * vel.z) * 3.6;
    this.maxSpeed = Math.max(this.maxSpeed, this.currentSpeed);

    const rearWheel = vehicle.wheelInfos[1];
    this.rearWheelSpeed = rearWheel.rotation * wheel.radius;
  }

  _updateWheelTransforms() {
    this.vehicle.wheelInfos.forEach((wi, i) => {
      this.vehicle.updateWheelTransform(i);
      const t = wi.worldTransform;
      const mesh = this.wheelMeshes[i];
      mesh.position.set(t.position.x, t.position.y, t.position.z);
      mesh.quaternion.set(t.quaternion.x, t.quaternion.y, t.quaternion.z, t.quaternion.w);
    });
  }

  _checkGroundContact() {
    let frontContact = false;
    let rearContact = false;

    this.vehicle.wheelInfos.forEach((wi, i) => {
      if (wi.isInContact) {
        if (i === 0) frontContact = true;
        else rearContact = true;
      }
    });

    this.wheelContact.front = frontContact;
    this.wheelContact.rear = rearContact;
    this.isAirborne = !frontContact && !rearContact;
  }

  getChassisPosition() {
    const p = this.chassisBody.position;
    return new THREE.Vector3(p.x, p.y, p.z);
  }

  getChassisQuaternion() {
    const q = this.chassisBody.quaternion;
    return new THREE.Quaternion(q.x, q.y, q.z, q.w);
  }

  getForwardVector() {
    const q = this.getChassisQuaternion();
    const forward = new THREE.Vector3(0, 0, -1);
    return forward.applyQuaternion(q);
  }

  getUpVector() {
    const q = this.getChassisQuaternion();
    const up = new THREE.Vector3(0, 1, 0);
    return up.applyQuaternion(q);
  }

  getRightVector() {
    const q = this.getChassisQuaternion();
    const right = new THREE.Vector3(1, 0, 0);
    return right.applyQuaternion(q);
  }

  applyImpulse(impulse, worldPoint) {
    this.chassisBody.applyImpulse(
      new CANNON.Vec3(impulse.x, impulse.y, impulse.z),
      new CANNON.Vec3(worldPoint.x, worldPoint.y, worldPoint.z)
    );
  }

  reset(position, quaternion) {
    this.chassisBody.position.set(position.x, position.y, position.z);
    this.chassisBody.quaternion.set(quaternion.x, quaternion.y, quaternion.z, quaternion.w);
    this.chassisBody.velocity.set(0, 0, 0);
    this.chassisBody.angularVelocity.set(0, 0, 0);
    this.vehicle.wheelInfos.forEach(wi => {
      wi.rotation = 0;
      wi.deltaRotation = 0;
    });
    this.currentSpeed = 0;
    this.maxSpeed = 0;
    this.isAirborne = false;
    this.wheelContact = { front: false, rear: false };
  }

  getSlipAmount() {
    if (!this.wheelContact.rear) return 0;
    const wheelSpeed = Math.abs(this.rearWheelSpeed);
    const groundSpeed = this.currentSpeed / 3.6;
    return Math.max(0, (wheelSpeed - groundSpeed) / Math.max(0.5, groundSpeed));
  }
}