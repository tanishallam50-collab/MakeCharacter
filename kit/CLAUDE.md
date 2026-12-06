# CLAUDE.md

Guidance for Claude Code working in this project: a 3D browser game built on the MakeCharacter Game Kit.

## Run

- **Start:** `npm start` serves the project at http://127.0.0.1:5173. It uses Node 18 or newer and has no dependencies.
- **Pages:**
  - `game/` is the game.
  - `mapbuilder.html`, `animator.html` and `studio.html` are the editors.
  - `index.html` is the kit home: assets and importing.
- **No build step.** Plain ES modules and classic scripts; reload the page to see changes.
- **Server API** (`server.js`):
  - `GET/PUT/DELETE /api/assets/<type>/<name>` saves JSON into `assets/<type>/<name>.json`.
  - `POST /api/import {link}` copies a published work from the website, using `kit.config.json`.
  - It also keeps `assets/index.json` current.

## Architecture

**Globals from classic scripts.** These load before the game's modules:

- `THREE` (three.js r147, `vendor/three.min.js`)
- `CharacterKit` (`js/character.js`): builds and validates characters
- `MapKit` (`js/mapkit.js`): checks maps and builds them into three.js objects

**cannon-es** is imported as an ES module from `vendor/cannon-es.js`.

**The game** is `game/src/main.js`, which shows the start screen and creates `Game` (`game/src/game.js`). `Game` owns:

- the renderer, scene and camera
- `world`: the map built into meshes and physics, with `solids`, `dyns`, `movers`, `zones`, `pickups` and `byId`
- `player`, `npcs`, `vehicles`, `weapons`
- `camCtl` (the camera), `story`, `dialogue`, `cutscenes`, `hud`, `effects`, `input`

**Events:** `game.emit(name, id)` and `game.on(name, fn)`. Built-in events are `talk`, `collect`, `defeat` and `drive`; `story.js` listens to them.

**Movement** doesn't use physics bodies. `mover.js` raycasts against `game.solids`, `game.vehMeshes` and `game.hitboxes`, so the player and characters only have *kinematic* cannon bodies, which push loose props. Cars are cannon `RaycastVehicle`s.

**Tuning** lives in `game/src/config.js`. Prefer changing or adding values there over hard-coding numbers.

**Per-frame order** (`Game.frame`):

1. input
2. pause
3. cutscene, or the gameplay steps:
   1. camera look
   2. interact
   3. weapon keys
   4. `world.update` (moving parts and physics)
   5. `vehicles.sync`
   6. `player.update`
   7. `npcs.update`
   8. `story.update`
   9. `camCtl.update`
4. effects
5. render
6. `hud.frame`

## Assets

The data formats are described in `README.md` (Asset formats). Key points:

- **Maps:**
  - `parts` are a tree (shape `Group` has `children`), with `pos` and `rot` relative to the parent group.
  - Game pieces use the shapes `NPC`, `Vehicle`, `Pickup` and `Zone`.
  - Imported `.glb` models are shape `Asset`; the files are in `map.assets` and load asynchronously (`kit.whenLoaded(obj)`).
  - `story.steps[]` can name a `cutscene`, which is an `animations[].id` in the same map.
- **Animations:**
  - `tracks[castId][joint] = [{t, v, e}]`, plus `tracks["obj:<partId>"] = { pos, rot }` for map objects.
  - Rotations are euler `[x, y, z]` in radians, blended with quaternion slerp. `cutscene.js` has `rotAt`, `vecAt` and `stepAt`.
- **Joint names:** `lA`, `lE`, `lL` and `lK` are the character's own **right** side (they face +z).

## Conventions

- **Code style:** small modules, one class per system, short plain comments about *why*.
- **On-screen text:** plain language for players, and no emoji.
- **Editor files:** keep the editors (`mapbuilder.html`, `animator.html`, `studio.html`, `js/*`) working. They're shared with the website, so put game-only changes in `game/`.
- **Validation:** always run untrusted data through `MapKit.clean` and `CharacterKit.validate`, as `main.js` does.
- **Checking changes:** open the game page and watch the browser console for errors. There's no test runner yet; add one (for example Playwright) if the project grows.
