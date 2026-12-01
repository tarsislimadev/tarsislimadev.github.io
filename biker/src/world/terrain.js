import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { createNoise2D } from 'simplex-noise';
import { CONFIG } from '../config.js';

export class Terrain {
  constructor() {
    this.noise2D = createNoise2D();
    this.size = CONFIG.terrain.size;
    this.segments = CONFIG.terrain.segments;
    this.segmentSize = this.size / this.segments;
    this.heightData = null;
    this.mesh = null;
    this.heightfield = null;
    this.body = null;
  }

  generate() {
    const { amplitude, frequency, octaves, persistence, trackWidth, trackDepth, startAreaRadius } = CONFIG.terrain;
    const halfSize = this.size / 2;
    const data = new Float32Array((this.segments + 1) * (this.segments + 1));

    for (let gz = 0; gz <= this.segments; gz++) {
      const z = gz * this.segmentSize - halfSize;
      for (let gx = 0; gx <= this.segments; gx++) {
        const x = gx * this.segmentSize - halfSize;
        let height = 0;
        let amp = amplitude;
        let freq = frequency;
        for (let o = 0; o < octaves; o++) {
          height += this.noise2D(x * freq, z * freq) * amp;
          amp *= persistence;
          freq *= 2;
        }

        const distFromCenter = Math.sqrt(x * x + z * z);
        if (distFromCenter < startAreaRadius) {
          const t = distFromCenter / startAreaRadius;
          height *= t * t * (3 - 2 * t);
        }

        const trackCenterZ = -this.size * 0.4;
        const trackDist = Math.abs(z - trackCenterZ);
        if (trackDist < trackWidth * 0.5) {
          const trackT = trackDist / (trackWidth * 0.5);
          const trackHeight = Math.max(0, (1 - trackT) * trackDepth);
          height = Math.min(height, trackHeight);
        }

        data[gz * (this.segments + 1) + gx] = height;
      }
    }

    this.heightData = data;
  }

  getHeightAt(x, z) {
    if (!this.heightData) return 0;
    const halfSize = this.size / 2;
    const gx = ((x + halfSize) / this.segmentSize);
    const gz = ((z + halfSize) / this.segmentSize);

    if (gx < 0 || gx >= this.segments || gz < 0 || gz >= this.segments) return 0;

    const x0 = Math.floor(gx);
    const z0 = Math.floor(gz);
    const x1 = x0 + 1;
    const z1 = z0 + 1;
    const fx = gx - x0;
    const fz = gz - z0;

    const stride = this.segments + 1;
    const h00 = this.heightData[z0 * stride + x0];
    const h10 = this.heightData[z0 * stride + x1];
    const h01 = this.heightData[z1 * stride + x0];
    const h11 = this.heightData[z1 * stride + x1];

    const h0 = THREE.MathUtils.lerp(h00, h10, fx);
    const h1 = THREE.MathUtils.lerp(h01, h11, fx);
    return THREE.MathUtils.lerp(h0, h1, fz);
  }

  createVisualMesh() {
    const geometry = new THREE.PlaneGeometry(this.size, this.size, this.segments, this.segments);
    geometry.rotateX(-Math.PI / 2);
    const positions = geometry.attributes.position;

    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getY(i);
      positions.setZ(i, this.getHeightAt(x, z));
    }

    geometry.computeVertexNormals();
    geometry.attributes.position.needsUpdate = true;

    const material = new THREE.MeshStandardMaterial({
      color: 0x3a3f2e,
      roughness: 0.9,
      metalness: 0.05,
      flatShading: true,
    });

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.receiveShadow = true;
    return this.mesh;
  }

  createPhysicsBody(world) {
    const data = new Float32Array(this.heightData);
    this.heightfield = new CANNON.Heightfield(data, {
      elementSize: this.segmentSize,
    });

    this.body = new CANNON.Body({ mass: 0, shape: this.heightfield });
    this.body.position.set(-this.size / 2, 0, -this.size / 2);
    this.body.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    world.addBody(this.body);
    return this.body;
  }

  getTrackCenterline() {
    const centerline = [];
    const { checkpoints } = CONFIG.track;
    for (const cp of checkpoints) {
      centerline.push(new THREE.Vector3(cp.x, this.getHeightAt(cp.x, cp.z) + 0.5, cp.z));
    }
    return centerline;
  }
}