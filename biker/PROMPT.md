# Biker

## Game Concept & Mechanics

The game will be a third-person physics-based motorcycle game (e.g., a motocross obstacle course or a neon-city delivery rider).

* Core Loop: Navigate from point A to B before time runs out, balancing speed with physical stability to avoid crashing.
* Controls: Acceleration, braking, steering, and weight shifting (leaning forward/backward to control pitch during jumps).
* Camera: A dynamic chase camera that smoothly interpolates behind the bike, widening its field of view (FOV) at high speeds to emphasize momentum.

## Technical Stack & Libraries

While Three.js handles the WebGL rendering, a bike game requires a robust physics engine to handle two-wheeled balancing, suspension, and tire friction.

* Rendering: Three.js (Core), `@react-three/fiber` (optional, if you prefer React for state management).
* Physics Engine: `cannon-es` (recommended for its `RaycastVehicle` class) or `@dimforge/rapier3d` (highly performant WebAssembly physics).
* Asset Loading: `GLTFLoader` for importing compressed `.glb` 3D models of the bike and rider.
* Bundler: Vite (for fast hot-module replacement during development).

## Three.js Architecture & Implementation

1. The Bike Physics Rig
Two-wheeled vehicles are notoriously tricky in game physics. You will use a Raycast Vehicle setup:

* Chassis: A rectangular rigid body representing the bike frame.
* Wheels: Two raycasts shooting down from the chassis to detect the ground. These apply upward suspension forces and calculate forward/lateral friction.
* Balancing: Because bikes fall over in standard physics, apply a hidden gyroscopic force (an angular velocity dampener) or lock the Z-axis rotation slightly to keep the bike upright while allowing it to lean smoothly into turns.

2. World & Environment Generation

* Terrain: Use Three.js `PlaneGeometry` with a displacement map, or generate a custom terrain mesh using Simplex Noise. Sync this visual mesh with a physics heightfield in `cannon-es` for accurate collisions.
* Lighting & Shadows: A `DirectionalLight` (acting as the sun) casting dynamic shadows on the track, paired with an `AmbientLight` for base visibility. Ensure `castShadow` and `receiveShadow` are enabled on your meshes.

3. Animation & VFX

* Rider Animation: Export the rider model from Blender with skeletal animations (Idle, Accelerate, Brake, Crash). Use `THREE.AnimationMixer` to blend these based on user input.
* Particle Systems: Create dust or tire smoke using `THREE.InstancedMesh` or points when the rear wheel slips (calculating the difference between wheel rotation speed and actual ground speed).

## Development Milestones

1. Setup Scene: Initialize Vite, Three.js, lighting, and a simple flat ground plane.
2. Physics Integration: Implement the physics engine, drop a basic box (chassis) and two cylinders (wheels), and tune the suspension and friction.
3. Controls & Camera: Map keyboard/gamepad inputs to motor force and steering. Implement a damped `MathUtils.lerp` function to make the camera smoothly follow the chassis.
4. Art Integration: Swap primitive shapes for your exported `.glb` bike and rider models.
5. Level Design & Polish: Build the track, add physics obstacles, and integrate UI (speedometer, timer) and audio (engine pitch scaled to wheel RPM).

Are you aiming for an arcade-style game with exaggerated jumps and flips, or a realistic physics simulator?
