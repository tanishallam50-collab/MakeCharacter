# MakeCharacter Game Kit

Everything you need to make your own 3D game from the characters, maps and animations you built on the MakeCharacter website:

- **Map Builder**, **Animator** and **Character Studio**, working offline and saving straight into this project
- a **game engine** (`game/`): third-person movement, driving, weapons, enemies and friendly characters, story missions with cutscenes, and saved progress, split into small files you can change
- your **assets** in `assets/`, as plain JSON files

## Start

You need [Node.js](https://nodejs.org) 18 or newer. Nothing to install.

1. Open this folder in VS Code.
2. Open a terminal (**Terminal → New Terminal**) and run:

   ```
   npm start
   ```

3. Open the address it prints (usually http://127.0.0.1:5173).

The home page links to the game and the three editors, lists your assets, and imports from the website.

## Folders

| Folder or file | What's in it |
|---|---|
| `game/` | The game. `game/index.html` is the page, and `game/src/` holds the code. |
| `game/src/config.js` | Every number that decides how the game feels (speeds, jump height, damage, enemy aim, car handling). Start here. |
| `assets/characters/` | Characters from Character Studio (`*.json`) |
| `assets/maps/` | Maps from the Map Builder. Each includes its story and its animations. |
| `assets/animations/` | Animations saved from the Animator on its own |
| `assets/movies/` | Storyboard movies imported from the website (not used by the game yet) |
| `mapbuilder.html`, `animator.html`, `studio.html` | The editors |
| `js/` | Code shared by the editors and the game: `character.js` builds characters, `mapkit.js` builds maps |
| `vendor/` | three.js (3D) and cannon-es (physics), both MIT licensed |
| `server.js` | The small local server behind `npm start` |
| `kit.config.json` | Which website to import from |

## Workflow

1. **Make a character:** use Character Studio, then on the **Saved** tab press **Save … to the project**.
2. **Build a map:** use the Map Builder to place parts, models and game pieces (characters, enemies, cars, weapons, zones).
   - Write the mission in the **Story** tab.
   - Make cutscenes in the **Animate** tab.
   - Then **File → Save … to the project**.
3. **Play:** **Play** in the Map Builder plays the map you're building. The game's start screen lets you pick any map and character from `assets/`.
4. **Code:** change `game/src/` in VS Code and reload the game page to see it.

### Bringing in work from the website

There are two ways:

- **When you download the kit,** tick the boxes to include your characters, maps and animations, including your published work.
- **On the kit's home page,** paste the link of anything published on the website and press **Import**. You can also drop downloaded `.json` files onto that page.

## The game (`game/src`)

| File | Job |
|---|---|
| `main.js` | Start screen: choose a map and character, new game or continue |
| `game.js` | Creates every system and runs the frame loop. Systems talk through events: `game.emit('talk', id)`, `game.on('defeat', fn)` |
| `world.js` | Turns a map into 3D objects and physics bodies |
| `mover.js` | Walking: walls, slopes, steps, gravity, coyote time, jump buffer, moving platforms |
| `player.js` | The player: movement, health and regeneration, pickups, touch effects, talking, cars |
| `camera.js` | Third-person camera, aim-down-sights zoom, recoil, car chase camera |
| `weapons.js` | Pistol, rifle and shotgun: ammo, reload, spread, headshots, pushing objects |
| `npcs.js` | Characters: friendly talk, enemy AI (patrol, see or hear, fight, strafe, retreat, search, return) |
| `vehicles.js` | Cars, trucks and karts with suspension, a handbrake, flip-back and a horn |
| `story.js` | Story steps and dialogue |
| `cutscene.js` | Plays Animator animations in-game: characters, objects, camera and subtitles |
| `hud.js` | Health, ammo, goal marker, prompts, subtitles, hit markers, damage direction |
| `save.js` | Saves progress per map in the browser (step, checkpoint, weapons, pickups, defeated enemies) |
| `input.js` | Keyboard, mouse (pointer lock) and gamepad |
| `audio.js` | Sounds made in code (swap in real sound files if you like) |
| `effects.js` | Tracers, sparks and muzzle flash |

### Controls

| Action | Keys |
|---|---|
| Move | W A S D (Shift to run) |
| Look and aim | Mouse, or right button to aim down sights |
| Jump | Space |
| Talk, get in or out of a car | E |
| Shoot | Click |
| Reload | R |
| Switch weapons | 1 2 3, Q or the mouse wheel (X puts the weapon away) |
| Drive | W A S D, Space for the handbrake, R to flip back, H for the horn |
| Pause | Esc or P |
| Sound on or off | M |

Gamepads work too: left stick moves, right stick looks, A jumps, X talks, RT shoots and LT aims.

## Asset formats

All assets are JSON.

### Character (`assets/characters`)

The Character Studio format. `js/character.js` checks it with `CharacterKit.validate(data)`.

### Map (`assets/maps`)

```js
{
  title, world: { sky, time, fog, shadows, bright },
  parts: [ { id, name, shape, pos, rot, size, color, mat, ... } ],  // shape 'Group' has children
  story: { steps: [ { cutscene?, say: [{ who, text }], goal, done, target, secs } ], end },
  animations: [ { id, title, project } ]                           // made in the Animate tab
}
```

- **Positions** are in metres and are relative to the part's group. **Rotations** are in radians.
- **Game pieces** are parts with these shapes:
  - `NPC` (`role`, `health`, `weapon`, `skill`, `lines`, `char`)
  - `Vehicle` (`kind`, `top`)
  - `Pickup` (`kind`)
  - `Zone`
- **Movable parts** have `movable: true`.
- **Imported models** are parts with shape `Asset`, `asset: "<id>"` and a `size` the model is stretched to fill. The map's `assets: [{id, name, data}]` holds each `.glb` as a `data:` URL, and `MapKit.Assets` keeps them in the browser (IndexedDB).
- **Checking:** `MapKit.clean(data)` checks a map.

### Animation (`project`, or a file in `assets/animations`)

```js
{
  title, len, cast: [ { id, character, fromNpc? } ],
  tracks: {
    "<cast id>":     { pos, rot, waist, head, lA, lE, rA, rE, lL, lK, rL, rK, expr, say },
    "obj:<part id>": { pos, rot }
  },
  cam: [ { t, p: [x,y,z], l: [x,y,z], e } ]
}
```

- **Keyframes** look like `{ t, v, e }`: time in seconds, a value, and an easing (Smooth, Linear, Speed up, Slow down, Hold, Bounce, Elastic).
- **Joint values** are `[x, y, z]` rotations in radians.
- **Joint names:** `lA`, `lE`, `lL` and `lK` are the character's own **right** shoulder, elbow, hip and knee. The `r…` ones are the left side.
- **Playback:** `game/src/cutscene.js` shows how to play these.

## Putting your game online

The game is plain HTML and JavaScript, so any static host works (GitHub Pages, Vercel, Netlify, itch.io). Upload the whole folder (`server.js` isn't needed online). The game reads `assets/index.json` when the kit server isn't there, and the server keeps that file up to date.

## Credits

three.js and cannon-es are MIT licensed (see `vendor/`). Everything else is yours to change.
