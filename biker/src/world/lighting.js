import * as THREE from 'three';
import { CONFIG } from '../../config.js';

export function createLighting(scene) {
  const ambient = new THREE.AmbientLight(0xffffff, 0.45);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(0xfff5e6, 1.8);
  sun.position.set(120, 200, 80);
  sun.castShadow = true;
  sun.shadow.mapSize.width = CONFIG.rendering.shadowMapSize;
  sun.shadow.mapSize.height = CONFIG.rendering.shadowMapSize;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = CONFIG.rendering.shadowCameraFar;
  sun.shadow.camera.left = -CONFIG.rendering.shadowCameraSize;
  sun.shadow.camera.right = CONFIG.rendering.shadowCameraSize;
  sun.shadow.camera.top = CONFIG.rendering.shadowCameraSize;
  sun.shadow.camera.bottom = -CONFIG.rendering.shadowCameraSize;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const hemi = new THREE.HemisphereLight(0x88ccff, 0x443322, 0.35);
  scene.add(hemi);

  return { ambient, sun, hemi };
}