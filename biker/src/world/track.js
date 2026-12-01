import * as THREE from 'three';
import { CONFIG } from '../../config.js';

export class Track {
  constructor(terrain) {
    this.terrain = terrain;
    this.checkpoints = CONFIG.track.checkpoints.map((cp, i) => ({
      position: new THREE.Vector3(cp.x, terrain.getHeightAt(cp.x, cp.z) + 1, cp.z),
      radius: CONFIG.track.checkpointRadius,
      index: i,
      passed: false,
    }));
    this.currentCheckpoint = 0;
    this.laps = 0;
    this.gates = [];
  }

  createVisuals(scene) {
    const gateGeometry = new THREE.TorusGeometry(CONFIG.track.checkpointRadius, 0.3, 8, 24, Math.PI);
    const gateMaterial = new THREE.MeshStandardMaterial({
      color: 0x00ff88,
      emissive: 0x00ff88,
      emissiveIntensity: 0.6,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
    });

    this.checkpoints.forEach((cp, i) => {
      const gate = new THREE.Mesh(gateGeometry, gateMaterial.clone());
      gate.position.copy(cp.position);
      gate.rotation.x = -Math.PI / 2;
      gate.userData.checkpointIndex = i;
      scene.add(gate);
      this.gates.push(gate);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.15, cp.radius * 2, 8),
        new THREE.MeshBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.4, depthWrite: false })
      );
      beam.position.copy(cp.position);
      beam.rotation.z = Math.PI / 2;
      scene.add(beam);
    });

    const startGate = this.gates[0];
    if (startGate) {
      startGate.material.emissive.setHex(0xffff00);
      startGate.material.color.setHex(0xffff00);
    }
  }

  update(bikePosition) {
    if (this.currentCheckpoint >= this.checkpoints.length) return false;

    const cp = this.checkpoints[this.currentCheckpoint];
    const dx = bikePosition.x - cp.position.x;
    const dz = bikePosition.z - cp.position.z;
    const dist = Math.sqrt(dx * dx + dz * dz);

    if (dist < cp.radius && !cp.passed) {
      cp.passed = true;
      this.currentCheckpoint++;

      if (this.gates[this.currentCheckpoint - 1]) {
        this.gates[this.currentCheckpoint - 1].material.emissive.setHex(0x00ff88);
        this.gates[this.currentCheckpoint - 1].material.color.setHex(0x00ff88);
      }

      if (this.currentCheckpoint < this.checkpoints.length && this.gates[this.currentCheckpoint]) {
        this.gates[this.currentCheckpoint].material.emissive.setHex(0xffff00);
        this.gates[this.currentCheckpoint].material.color.setHex(0xffff00);
      }

      if (this.currentCheckpoint === this.checkpoints.length) {
        this.laps++;
        this.currentCheckpoint = 0;
        this.checkpoints.forEach(cp => cp.passed = false);
        if (this.gates[0]) {
          this.gates[0].material.emissive.setHex(0xffff00);
          this.gates[0].material.color.setHex(0xffff00);
        }
        return 'lap';
      }
      return 'checkpoint';
    }
    return false;
  }

  getCurrentCheckpointIndex() {
    return this.currentCheckpoint;
  }

  getTotalCheckpoints() {
    return this.checkpoints.length;
  }

  getLaps() {
    return this.laps;
  }

  reset() {
    this.currentCheckpoint = 0;
    this.laps = 0;
    this.checkpoints.forEach(cp => cp.passed = false);
    this.gates.forEach((gate, i) => {
      gate.material.emissive.setHex(i === 0 ? 0xffff00 : 0x00ff88);
      gate.material.color.setHex(i === 0 ? 0xffff00 : 0x00ff88);
    });
  }

  getStartPosition() {
    const start = this.checkpoints[0];
    return new THREE.Vector3(start.position.x, start.position.y + 2, start.position.z);
  }
}