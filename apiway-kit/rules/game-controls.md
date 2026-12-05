# Game controls — take the genre's ready scheme, never invent one

The owner (2026-11-13), more than once: «чувствительность и движение так себе». A game whose controls feel wrong is
thrown away in ten seconds, however good it looks. Controls are not written from zero: every genre has a scheme the
player's hands already know, ready code for it, and numbers that feel right. Take them.

## How

1. **Name the genre first** (from the brief and `DOSSIER.md` → «Controls»): first-person shooter, third-person action,
   racing, top-down / twin-stick, strategy / builder, platformer, runner, puzzle / casual, flight. Write it in
   `game/config.ts` (`genre`) and in your report.
2. **Take the ready controller of that genre** from the table — the kit's own module or a well-known library — and
   the default bindings and numbers. Then match the reference: its keys, its camera, its speeds from the dossier.
3. **Every game where the player turns a camera** has «Mouse sensitivity» and «Invert Y» in the pause menu, kept in
   the browser (the kit's `engine3d/hud.ts` already draws them when you pass the controls).
4. **Keys go by their place on the keyboard** (`event.code`: `KeyW`, not `"w"`) — a Russian layout must not break the
   game. Arrows work too where the genre allows.
5. **Before «done», play it for a minute** and check the list at the end. Something feels off → fix the numbers.

## The genres

| Genre | Ready code | Default bindings | Numbers that feel right |
| --- | --- | --- | --- |
| First-person shooter | the kit's `game/engine3d/controls.ts` (Pointer Lock with raw input — the same API as three.js `PointerLockControls`) + `game/genres/fps.ts` | WASD, mouse look, LMB fire, RMB aim, R reload, Shift sprint, Space jump, C crouch, 1-3 / wheel weapons, Esc pause | 0.0012 rad (≈0.07°) per mouse pixel at sensitivity 1; walk 4.6 m/s, sprint 7.2, aim ×0.55; reach full speed in ~0.1 s, stop in ~0.1 s; jump 5.2 m/s, gravity 16; FOV 75–80, aim 45–55; eyes 1.6 m |
| Third-person action | `controls.ts` for the mouse + a camera on a spring arm behind the shoulder (three.js: lerp the camera to a point behind the hero, raycast to walls so it never goes through them) | as the shooter; the hero turns to where he runs, or to the aim when aiming | camera 3–4 m behind, 0.5 m to the right, 1.6 m up; camera follow 8–12 /s; hero turn 10 /s |
| Racing | a physics vehicle: `@dimforge/rapier3d-compat` (`DynamicRayCastVehicleController`) or `cannon-es` (`RaycastVehicle`) — never a box moved by hand | W/↑ gas, S/↓ brake and reverse, A/D steer, Space handbrake, C camera; phone: tilt or left/right halves + auto gas | steering eases in over ~0.2 s and less at high speed; chase camera 6 m behind, 2 m up, follows with lag 5 /s and widens FOV with speed (+10°) |
| Top-down / twin-stick | Phaser Arcade physics (2D) or a three.js camera from above | WASD move, mouse aim, LMB fire; phone: left stick move, right stick aim and fire | move speed reaches max in ~0.1 s; the camera leads slightly toward the aim |
| Strategy / builder / city | the kit's `game/engine3d/rts-camera.ts` + the 3D strategy base `game/genres/rts.ts` (or three.js `MapControls`) | arrows / screen edges to pan (WASD only when letters are not commands), wheel to zoom toward the cursor, middle button rotate, LMB select, drag a box to select many (army over workers), RMB move / attack / mine, letters for commands (A attack-move, S stop, B build…), Tab whole army, Space home; phone: one finger pan, two fingers zoom | zoom limits so the map never disappears; pan speed scales with zoom; edge pan 20 px |
| Platformer | Phaser Arcade physics | ←/→ or A/D, Space / W / ↑ jump; phone: left/right buttons + jump | coyote time 0.1 s, jump buffer 0.1 s, shorter jump on early release, gravity higher on the fall (×1.5–2), max fall speed capped |
| Runner | the kit's `game/genres/runner.ts` | tap / Space jump, swipe lanes | speed grows smoothly; the first obstacle after ~3 s |
| Puzzle / casual | the kit's `game/genres/puzzle.ts` | tap / click, drag, swipe | every touch answers at once with a sound and a move |
| Flight / space ship | three.js with your own simple model: thrust, roll, pitch, drag | W/S thrust, mouse pitch and yaw, A/D roll, Shift boost | steering eases in; a little drag so the ship stops by itself; a chase camera with lag |

A physics library (Rapier or cannon-es) is allowed when the genre needs real physics (racing, ragdolls, stacking,
vehicles) — it is not a third game engine. Add it to `package.json` with an exact version.

## Balance — not twitchy, not sluggish

The owner, after a racing game and a shooter: «резко, неудобно играть». Most «bad controls» are one of these:

1. **Mouse too fast.** Start at ~0.07° per pixel (0.0012 rad), with the slider from ×0.1 to ×4. Raw input
   (`unadjustedMovement`) makes a high-DPI mouse faster still — that is why the default is low.
2. **Keys that snap.** A key is 0 or 1; a steering wheel, a camera turn by keys, a plane's roll must not jump to full
   at once. Ramp the input in over ~0.15–0.3 s and back to the centre over ~0.1–0.2 s:
   `steer += (target - steer) * (1 - Math.exp(-rate * dt))` with rate 5–8 in, 8–12 back.
3. **No speed sense.** A car steers less at speed: `maxSteer = base / (1 + speed / 15)`. A camera that turns by
   keys turns at 90–150°/s, never faster.
4. **Frame drops.** A stutter feels like twitchy controls. Every movement is multiplied by `dt`, smoothing uses
   `Math.exp(-k * dt)` (the same feel at 30 and 144 fps), `dt` is capped at 0.05, and the robot playtester's frame
   rate line is fixed first (no lights added at runtime, no objects created every frame).
5. **Too much smoothing.** Never smooth the mouse look itself (it lags behind the hand); smooth the body, the steering
   and the follow camera.

Tune by playing: the first minute must feel natural to someone who never saw the game. If you hesitate, go a little
slower and calmer, not faster.

## The check before «done»

- The camera follows the mouse at once, without lag and without jumps; turning 180° takes one comfortable move.
- Moving starts and stops crisply; nothing slides like ice unless the genre wants it (ice level, car drift).
- The default keys are the genre's usual ones; Esc / P pauses; the sensitivity slider works and is remembered.
- On a phone the controls are big, on the thumbs' sides, and nothing important is under the thumbs.
- It runs at 60 frames per second; an input lag or a slow frame is fixed before anything else.
