# Biker — Development Plan

Plan for building the third-person physics-based motorcycle game described in
`./PROMPT.md`, delivered as a static app inside this Jekyll / GitHub Pages repo
(served from `/biker/`, alongside the existing `projects/pixel` vanilla-ESM app).

---

## 1. Goals & Scope

Core loop: get from point A to point B before the timer expires, balancing
speed against physical stability so you don't crash.

Must have (MVP):
- Third-person chase camera with speed-based FOV widening.
- Raycast-vehicle bike physics (chassis + 2 raycast wheels, suspension, friction).
- Upright stabilization (gyroscopic / angular damping) so the bike leans but doesn't fall.
- Keyboard controls: accelerate, brake, steer, lean forward/back (pitch in air).
- One hand-built track with a start line, a finish line, and a countdown timer.
- HUD: speedometer, timer, crash/reset feedback.
- Procedural terrain (simplex noise) synced to a physics heightfield.

Should have:
- Dust/tire-smoke particles on rear-wheel slip.
- Engine audio pitch scaled to wheel RPM.
- Gamepad support.
- Reset-to-last-checkpoint.

Won't have (out of scope for v1):
- Skeletal rider animation (placeholder capsule rider; revisit post-MVP).
- `.glb` asset pipeline (placeholder primitives; swap in later).
- Multiplayer / ghost replays.
- Mobile touch controls (nice-to-have, not v1).

Open decision (from PROMPT.md): arcade (exaggerated jumps/flips) vs.
realistic sim. Recommendation: arcade-leaning. It is far more forgiving to
tune, more fun with placeholder art, and matches the "exaggerated jumps" camera
feel. Physics constants will be exposed in a config block so the sim feel can be
dialed up later without refactoring.

---

## 2. Tech Stack (adapted to this repo)

The repo is a static Jekyll site with no bundler. Two viable paths:

Option A — No build step (recommended for v1).
- Three.js + cannon-es loaded via an import map pointing at a pinned CDN
  (e.g. `https://cdn.jsdelivr.net/npm/three@0.16x/build/three.module.js`).
- Plain ES modules under `biker/src/`, matching `projects/pixel` conventions.
- Pros: zero tooling, deploys instantly to GitHub Pages, easy to debug.
- Cons: CDN dependency (acceptable for a demo; can vendor later).

Option B — Vite build (per PROMPT.md).
- `biker/` becomes a Vite project; commit the `dist/` output (or a built
  `biker/app.js`) so Pages serves it.
- Pros: HMR, npm deps, minification.
- Cons: build step in a Jekyll repo, CI complexity.

Decision: Option A for MVP, with the module layout kept Vite-compatible so
Option B is a drop-in upgrade. Revisit if the app grows.

Libraries:
- Rendering: `three` (core).
- Physics: `cannon-es` (`RaycastVehicle` for the bike).
- Terrain: `simplex-noise` (or a tiny vendored simplex implementation).
- No React/`@react-three/fiber` — keep it framework-free like `projects/pixel`.

---

## 3. File Layout

```
biker/
  index.html            # entry, import map, <canvas>/#app mount
  PROMPT.md
  PLAN.md
  src/
    main.js             # bootstrap: renderer, scene, loop
    config.js           # all tunable physics/camera/game constants
    input.js            # keyboard + gamepad -> input state
    world/
      terrain.js        # simplex heightfield: visual mesh + cannon heightfield
      track.js          # start/finish gates, checkpoints, obstacles
      lighting.js       # directional sun + ambient, shadow config
    bike/
      bike.js           # RaycastVehicle rig, chassis body, wheels
      balance.js        # upright stabilization / lean control
    camera/
      chaseCamera.js    # damped follow + speed FOV
    fx/
      particles.js      # instanced dust/smoke on wheel slip
    audio/
      engine.js         # oscillator/looped sample, pitch by RPM
    ui/
      hud.js            # speedometer, timer, messages
    game/
      state.js          # game state machine (ready/running/crashed/finished)
      timer.js          # countdown + checkpoints
```

Keep `config.js` the single source of truth for tuning.

---

## 4. Architecture Notes

- Single `requestAnimationFrame` loop in `main.js`: read input → step
  physics (`world.step(1/60, dt, 3)`) → sync meshes → update camera/FX/audio/HUD
  → render.
- Physics/visual sync: each frame copy chassis body position/quaternion to
  the bike group; wheels are positioned by the `RaycastVehicle` wheel transforms.
- Terrain sync: build the visual `PlaneGeometry` from the same height
  function used to fill the cannon `Heightfield`; one source of truth so wheels
  never float or clip.
- Balance model: apply an angular-velocity dampener toward upright, but allow
  a target lean angle driven by steering input; reduce the upright torque while
  airborne so pitch (lean fwd/back) matters for landing.
- Crash detection: chassis up-vector dot world-up below threshold, or
  chassis-ground contact on the "head" side → crash state → auto reset to last
  checkpoint after a short delay.
- Camera: exponential damping (`1 - exp(-k*dt)`) for position and look-at
  target; `fov = lerp(baseFov, maxFov, speed/maxSpeed)` each frame.

---

## 5. Milestones

1. Scene scaffold — `index.html` + import map, renderer, scene, sun +
   ambient, flat ground, render loop, `config.js` skeleton. (Verify: spinning
   cube on lit ground.)
2. Physics integration — cannon-es world, `RaycastVehicle` with box chassis
   + 2 cylinder/raycast wheels, suspension & friction tuning, heightfield
   terrain. (Verify: bike settles on ground, drives over noise terrain.)
3. Controls & camera — input map (keys + gamepad) → motor force / steering /
   lean; damped chase camera with speed FOV. (Verify: drive, steer, jump, land.)
4. Game loop & UI — state machine, start/finish gates, countdown timer,
   checkpoints, HUD speedometer/timer, crash+reset. (Verify: full A→B run.)
5. Polish — dust particles on slip, engine audio by RPM, obstacle props,
   final tuning pass. (Verify: playtest, tune `config.js`.)
6. Art swap (post-MVP) — replace placeholder primitives with `.glb` bike +
   rider via `GLTFLoader`; optional `AnimationMixer` states.

Each milestone ends with a locally playable build committed under `biker/`.

---

## 6. Testing & Verification

- No test framework in repo; verify by running locally and manual playtests.
- Serve statically, e.g. `python3 -m http.server` from repo root, open
  `/biker/`. (Import maps + modules require HTTP, not `file://`.)
- Tune via `config.js`; keep a short "known good" preset for physics constants.

---

## 7. Risks & Mitigations

- Bike falls over constantly → stabilization torque + lean target; expose
  constants in `config.js`.
- Terrain visual/physics drift → generate both from one height function.
- CDN availability → pin versions; vendor libs locally if needed.
- Jekyll ignores files → confirm `biker/` isn't excluded; `.gitignore` /
  `_config.yml` may need an `include` entry for `biker/` if excluded.
- Scope creep (art/anim) → explicitly deferred to post-MVP.

---

## 8. Immediate Next Steps

1. Confirm arcade-vs-sim direction (recommend arcade).
2. Add `biker/src/config.js` + `biker/index.html` scaffold (Milestone 1).
3. Wire import map for `three` + `cannon-es` + `simplex-noise`.
4. Verify `biker/` is served correctly by the Jekyll build.
