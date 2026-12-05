# Games — how to build one that feels good on the first version

Read this when the app is a game (the `game` kit, or any app with a play screen). The kit's own order of work is in
`SETUP.md`; this file is what makes the result fun rather than merely working.

**Decode the request first:** the reference game gives the mechanics, the feel and the art style; the person's words
give the world («like Call of Duty, but in space» = CoD's mechanics and photoreal look on a sci-fi space station).
Every model, texture, sound and mechanic passes the world check «would this exist in THIS world?» — a WWII rifle on
a space station fails, however realistic. SETUP.md, step 1b.

**First of all: take ready-made elements.** Before any game code, go and find ready models, textures, materials,
sprites and sounds that look good and fit the style of the game (the reference's style: realistic or cartoon), and
download them into the app. Take only what fits THIS game: the same setting, art style, palette and level of
detail as the reference — check each candidate's preview against the reference frames and reject what looks foreign.
All assets in one style. Draw in code only what no free pack has. Look at every candidate's preview, score it against the moodboard and take
the best (SETUP.md, step 2). What no free bank has is generated: a 3D model from words or from the person's photo
(«Game Assets generate …», a few credits), pictures with `generate_image` — and tell the person in your first report
that Apiway can do this right in the chat. The person's own model file (a .glb from the chat) goes in with
«Game Assets upload my model as <name> to <app slug>» — a link they drop it on; never ask them for a public link.
A first version drawn from boxes and circles is
not a first version.

## 1. Start from what exists

1. Read `DOSSIER.md` whole and look at every picture in `references/screens/` (or its links) before writing code. Its
   «Why it hooks» list is what must survive; «What players hate» is what you do better.
2. Any genre is allowed, 2D or 3D. Start from the ready base in `game/genres/` that is closest, or write your own game
   on the engine that fits: Phaser for 2D, Three.js for 3D (`game/genres/fps.ts`, `game/engine3d/`). A 2D game never
   writes the menu, pause, game-over, leaderboard, sound or scaling again — they are in `game/engine/`; a 3D game
   reuses `game/engine3d/hud.ts`, the scores and the sounds.
3. Ready models and sprites first (SETUP.md, step 2): for every object of the reference find the closest free model
   or sprite (Kenney, Quaternius, Poly Pizza, Poly Haven, Sketchfab CC0/CC-BY) before writing the play scene. A first
   version made of boxes and circles is not a first version.
4. Change the preview early: the first edit within your first few tool calls (the settings in `game/config.ts`), then
   one visible step per update. Never spend a whole turn only reading.

## 2. Keep the build light

1. The builder has limited memory. Do not run `next build` again and again: `npm run typecheck` after each step,
   one `npm run build` before you report done. Both engines are already in (Phaser, Three.js) — never add a third or another big library.
2. Files you edit from a chat (`edit_app_files`) stay small: one scene per file, under ~400 lines. A huge file in
   one edit is slow and fails more often.
3. Pictures go into `public/game/` as files, never as base64 inside the code.
4. A 3D game never adds or removes a light during play (an explosion flash, a lamp on a drone): Three.js then
   recompiles every shader and the game freezes for a moment. Keep a small fixed pool of lights and move them;
   a glow on an object is an emissive material, not a light. Never create a geometry or a material every frame or
   every shot — reuse them.

## 3. The core loop first

1. Controls come from the genre's ready scheme — `game-controls.md` (ready controller, default keys, numbers, the check).
   In this order: the controls feel right → the goal and the fail state → the score → the pacing → the looks.
2. A player understands the goal in 5 seconds without reading. The first loss of a new player comes no sooner than
   about 20 seconds: the first obstacles are slow and far apart, with a one-line hint («Swipe to shoot»).
3. Every action answers at once with a sound (`sfx`) and a visible effect (`juice`): a tap, a hit, a goal, a miss.
4. Difficulty grows smoothly with time; multiply speeds and spawn rates by `this.tuning` (the owner's knobs).
5. After a loss, «Play again» is one tap and the next run starts in under a second.

## 4. Copy the reference closely — but not its name or characters

1. Same mechanics, same screens in the same places, same pacing and feel, same kind of camera and palette.
2. Your own: the title, the logo, every character (own name, own look in the same style), team names and badges.
   No real clubs, brands or people. Pictures and sounds are generated or CC0, never cut out of the original.
3. What the first version does not have (online players, shops, real money, loot boxes, ads, accounts) is replaced
   by its offline form: a bot instead of a live opponent, coins earned by playing and spent on looks.

## 5. The platform of the brief

1. A phone game: portrait; nothing under the notch or the home bar; buttons at least 88 px in the 720×1280 frame;
   swipes and taps only — no hover, no right click, no keyboard needed. Check it at 375 px wide before you report.
2. A computer game: landscape, keyboard and mouse like the reference (a shooter captures the mouse on the first click).
   A 3D game on a phone gets a stick on the left, look by dragging on the right and big buttons (as in `fps.ts`).
3. A 3D game keeps to 60 frames per second: few lights with shadows, models under ~5 MB each, textures at most 2K.

## 6. Before done — play it, fix it, twice

The robot playtester (`?playtest=1`, `game/playtest.ts`) and the look sheet (`?inspect=1`, 3D) find what a player
would hit. Play → list the bugs → fix → play again; at least two rounds, until a round finds nothing (SETUP.md).
A genre played against someone ships with AI bots — enemies, rivals or teammates — never a lonely game.


1. `draft: false` in `game/config.ts` — only when the game of the brief is really built.
2. Play it in the preview: start, lose, play again, open the leaderboard. Fix what feels slow or unfair.
3. Name in your report what from the reference is in this version and what is not yet.
