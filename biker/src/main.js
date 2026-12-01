import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { CONFIG } from './config.js';
import { InputManager } from './input.js';
import { Terrain } from './world/terrain.js';
import { Track } from './world/track.js';
import { createLighting } from './world/lighting.js';
import { Bike } from './bike/bike.js';
import { ChaseCamera } from './camera/chaseCamera.js';
import { ParticleSystem } from './fx/particles.js';
import { EngineAudio } from './audio/engine.js';
import { HUD } from './ui/hud.js';
import { GameState, Timer } from './game/state.js';

let renderer, scene, camera, physicsWorld;
let terrain, track, bike, chaseCamera, particles, engineAudio, hud, gameState, timer, input;
let lastTime = 0;
let crashResetTimer = 0;
let lastCheckpointPos = null;
let lastCheckpointQuat = null;

function init() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = CONFIG.rendering.toneMappingExposure;
  document.getElementById('app').appendChild(renderer.domElement);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.Fog(0x87ceeb, 100, 400);

  camera = new THREE.PerspectiveCamera(CONFIG.camera.baseFov, window.innerWidth / window.innerHeight, 0.1, 1000);

  physicsWorld = new CANNON.World({
    gravity: new CANNON.Vec3(0, CONFIG.physics.gravity, 0),
  });
  physicsWorld.broadphase = new CANNON.NaiveBroadphase();
  physicsWorld.solver.iterations = 10;
  physicsWorld.allowSleep = true;

  createLighting(scene);

  terrain = new Terrain();
  terrain.generate();
  scene.add(terrain.createVisualMesh());
  terrain.createPhysicsBody(physicsWorld);

  track = new Track(terrain);
  track.createVisuals(scene);

  bike = new Bike(physicsWorld);
  scene.add(bike.mesh);

  const startPos = track.getStartPosition();
  bike.reset(
    new CANNON.Vec3(startPos.x, startPos.y, startPos.z),
    new CANNON.Quaternion(0, 0, 0, 1)
  );
  lastCheckpointPos = startPos.clone();
  lastCheckpointQuat = new THREE.Quaternion(0, 0, 0, 1);

  chaseCamera = new ChaseCamera(camera);
  chaseCamera.reset(
    new THREE.Vector3(startPos.x, startPos.y + 5, startPos.z + 10),
    new THREE.Vector3(startPos.x, startPos.y + 1, startPos.z - 10)
  );

  particles = new ParticleSystem();
  scene.add(particles.getMesh());

  engineAudio = new EngineAudio();

  hud = new HUD();

  gameState = new GameState();
  gameState.onStateChange = handleStateChange;

  timer = new Timer(gameState);

  input = new InputManager();
  input.init();

  window.addEventListener('resize', onResize);
  window.addEventListener('click', () => engineAudio.resume(), { once: true });
  window.addEventListener('keydown', e => { if (e.code === 'Space') engineAudio.resume(); }, { once: true });

  requestAnimationFrame(animate);
}

function handleStateChange(state) {
  switch (state) {
    case 'countdown':
      hud.showCountdown(gameState.getCountdown());
      break;
    case 'running':
      hud.hideMessage();
      break;
    case 'crashed':
      hud.showMessage('CRASHED', 'Resetting...', 1500);
      crashResetTimer = CONFIG.physics.crash.resetDelay;
      break;
    case 'finished':
      hud.showMessage('FINISHED!', `Time: ${formatTime(gameState.getTimer())}`, 0);
      break;
    case 'timeup':
      hud.showMessage('TIME UP', 'Press R to retry', 0);
      break;
    case 'ready':
      hud.showMessage('READY', 'Press ↑ or W to start', 0);
      break;
  }
}

function formatTime(t) {
  const mins = Math.floor(t / 60);
  const secs = (t % 60).toFixed(3).padStart(6, '0');
  return `${mins}:${secs}`;
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate(time) {
  const dt = Math.min(1 / 30, (time - lastTime) / 1000);
  lastTime = time;

  input.update();

  const inputState = input.getState();

  if (gameState.isReady() && (inputState.accelerate > 0 || inputState.brake > 0)) {
    gameState.startCountdown();
  }

  if (gameState.isCountdown()) {
    const count = timer.update(dt);
    if (count > 0) {
      hud.showCountdown(count);
    } else {
      gameState.startRace();
    }
  } else if (gameState.isRunning()) {
    const remaining = timer.update(dt);
    hud.updateTimer(remaining);
    hud.updateSpeed(bike.currentSpeed);
    hud.updateCheckpoint(track.getCurrentCheckpointIndex() + 1, track.getTotalCheckpoints());

    bike.update(inputState, dt);
    updatePhysics(dt);
    syncVisuals();
    chaseCamera.update(bike, dt);

    const cpResult = track.update(bike.getChassisPosition());
    if (cpResult === 'checkpoint') {
      lastCheckpointPos = bike.getChassisPosition().clone();
      lastCheckpointQuat = bike.getChassisQuaternion().clone();
    }

    checkCrash();

    const slip = bike.getSlipAmount();
    if (slip > CONFIG.fx.particles.emitThreshold) {
      const rearWheelPos = bike.wheelMeshes[1].getWorldPosition(new THREE.Vector3());
      const rearVel = bike.getForwardVector().clone().multiplyScalar(-bike.currentSpeed / 3.6 * 0.3);
      particles.emit(rearWheelPos, rearVel, Math.floor(CONFIG.fx.particles.emitRate * dt * slip));
    }

    engineAudio.update(bike.rearWheelSpeed, bike.currentSpeed);
  } else if (gameState.isCrashed()) {
    crashResetTimer -= dt;
    if (crashResetTimer <= 0) {
      resetToCheckpoint();
    }
  } else if (gameState.isFinished() || gameState.getState() === 'timeup') {
    if (inputState.reset) {
      fullReset();
    }
  }

  particles.update(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

function updatePhysics(dt) {
  physicsWorld.step(CONFIG.physics.timeStep, dt, CONFIG.physics.maxSubSteps);
}

function syncVisuals() {
  const pos = bike.getChassisPosition();
  const quat = bike.getChassisQuaternion();
  bike.mesh.position.copy(pos);
  bike.mesh.quaternion.copy(quat);
}

function checkCrash() {
  const up = bike.getUpVector();
  if (up.y < CONFIG.physics.crash.upDotThreshold) {
    gameState.crash();
    return;
  }

  const forward = bike.getForwardVector();
  const vel = bike.chassisBody.velocity;
  const speed = Math.sqrt(vel.x * vel.x + vel.z * vel.z);
  if (speed > 15) {
    const right = bike.getRightVector();
    const sideVel = Math.abs(vel.x * right.x + vel.z * right.z);
    if (sideVel > CONFIG.physics.crash.sideImpactThreshold * speed) {
      gameState.crash();
    }
  }
}

function resetToCheckpoint() {
  bike.reset(
    new CANNON.Vec3(lastCheckpointPos.x, lastCheckpointPos.y + 1, lastCheckpointPos.z),
    new CANNON.Quaternion(lastCheckpointQuat.x, lastCheckpointQuat.y, lastCheckpointQuat.z, lastCheckpointQuat.w)
  );
  bike.balanceController.reset();
  gameState.startRace();
}

function fullReset() {
  const startPos = track.getStartPosition();
  bike.reset(
    new CANNON.Vec3(startPos.x, startPos.y, startPos.z),
    new CANNON.Quaternion(0, 0, 0, 1)
  );
  bike.balanceController.reset();
  track.reset();
  lastCheckpointPos = startPos.clone();
  lastCheckpointQuat = new THREE.Quaternion(0, 0, 0, 1);
  gameState.reset();
}

init();