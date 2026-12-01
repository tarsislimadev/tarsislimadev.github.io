import * as THREE from 'three';
import { CONFIG } from '../../config.js';

export class ParticleSystem {
  constructor() {
    const { maxCount, size } = CONFIG.fx.particles;
    this.maxCount = maxCount;
    this.count = 0;
    this.particles = [];

    const geometry = new THREE.InstancedBufferGeometry();
    const baseGeo = new THREE.PlaneGeometry(size, size);
    geometry.index = baseGeo.index;
    geometry.attributes.position = baseGeo.attributes.position;
    geometry.attributes.uv = baseGeo.attributes.uv;

    const offsets = new Float32Array(maxCount * 3);
    const velocities = new Float32Array(maxCount * 3);
    const lifetimes = new Float32Array(maxCount);
    const ages = new Float32Array(maxCount);
    const scales = new Float32Array(maxCount);

    geometry.setAttribute('offset', new THREE.InstancedBufferAttribute(offsets, 3));
    geometry.setAttribute('velocity', new THREE.InstancedBufferAttribute(velocities, 3));
    geometry.setAttribute('lifetime', new THREE.InstancedBufferAttribute(lifetimes, 1));
    geometry.setAttribute('age', new THREE.InstancedBufferAttribute(ages, 1));
    geometry.setAttribute('scale', new THREE.InstancedBufferAttribute(scales, 1));

    const material = new THREE.MeshBasicMaterial({
      color: 0xcccccc,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
  }

  emit(position, velocity, count) {
    const { lifetime, size } = CONFIG.fx.particles;
    const offsets = this.mesh.geometry.attributes.offset.array;
    const velocities = this.mesh.geometry.attributes.velocity.array;
    const lifetimes = this.mesh.geometry.attributes.lifetime.array;
    const ages = this.mesh.geometry.attributes.age.array;
    const scales = this.mesh.geometry.attributes.scale.array;

    for (let i = 0; i < count && this.count < this.maxCount; i++) {
      const idx = this.count;
      offsets[idx * 3] = position.x + (Math.random() - 0.5) * 0.3;
      offsets[idx * 3 + 1] = position.y + 0.05;
      offsets[idx * 3 + 2] = position.z + (Math.random() - 0.5) * 0.3;

      velocities[idx * 3] = velocity.x + (Math.random() - 0.5) * 2;
      velocities[idx * 3 + 1] = velocity.y + Math.random() * 1.5;
      velocities[idx * 3 + 2] = velocity.z + (Math.random() - 0.5) * 2;

      lifetimes[idx] = lifetime * (0.7 + Math.random() * 0.6);
      ages[idx] = 0;
      scales[idx] = 0.5 + Math.random() * 0.5;

      this.count++;
    }

    this.mesh.geometry.attributes.offset.needsUpdate = true;
    this.mesh.geometry.attributes.velocity.needsUpdate = true;
    this.mesh.geometry.attributes.lifetime.needsUpdate = true;
    this.mesh.geometry.attributes.age.needsUpdate = true;
    this.mesh.geometry.attributes.scale.needsUpdate = true;
  }

  update(dt) {
    const offsets = this.mesh.geometry.attributes.offset.array;
    const velocities = this.mesh.geometry.attributes.velocity.array;
    const lifetimes = this.mesh.geometry.attributes.lifetime.array;
    const ages = this.mesh.geometry.attributes.age.array;
    const scales = this.mesh.geometry.attributes.scale.array;

    let alive = 0;
    for (let i = 0; i < this.count; i++) {
      ages[i] += dt;
      if (ages[i] < lifetimes[i]) {
        offsets[i * 3] += velocities[i * 3] * dt;
        offsets[i * 3 + 1] += velocities[i * 3 + 1] * dt;
        offsets[i * 3 + 2] += velocities[i * 3 + 2] * dt;

        velocities[i * 3 + 1] -= 4 * dt;

        const lifeRatio = ages[i] / lifetimes[i];
        scales[i] = (1 - lifeRatio) * (0.5 + Math.random() * 0.5);

        if (alive !== i) {
          offsets[alive * 3] = offsets[i * 3];
          offsets[alive * 3 + 1] = offsets[i * 3 + 1];
          offsets[alive * 3 + 2] = offsets[i * 3 + 2];
          velocities[alive * 3] = velocities[i * 3];
          velocities[alive * 3 + 1] = velocities[i * 3 + 1];
          velocities[alive * 3 + 2] = velocities[i * 3 + 2];
          lifetimes[alive] = lifetimes[i];
          ages[alive] = ages[i];
          scales[alive] = scales[i];
        }
        alive++;
      }
    }
    this.count = alive;

    this.mesh.geometry.attributes.offset.needsUpdate = true;
    this.mesh.geometry.attributes.velocity.needsUpdate = true;
    this.mesh.geometry.attributes.age.needsUpdate = true;
    this.mesh.geometry.attributes.scale.needsUpdate = true;
  }

  getMesh() {
    return this.mesh;
  }
}