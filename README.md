# MakeCharacter

Browser tools that share the same characters:

- **Character Studio** (`index.html`): design a 3D character.
- **Map Builder** (`mapbuilder.html`): build 3D maps from parts and models, and write a story for them.
- **Game** (`game.html`): play a map with driving, weapons, characters and the story.
- **Community** (`community.html`): browse what people have published.
- **Game Kit** (download button on the Community page, the Map Builder's File dialog, the Studio's Saved tab and the Animator's File tab): a zip for making your own game in VS Code. See [Game Kit](#game-kit).
- **Animator** (`animator.html`): a keyframe animation editor. Pose each joint, keyframe it on a timeline, and the characters move smoothly from keyframe to keyframe.
- **Storyboard editor** (`cutscene.html`): the simple way to make a movie from ready-made shots.

They are plain HTML files built with [three.js](https://threejs.org/), with no build step. Open `index.html`, or serve the folder (for example `python3 -m http.server`) so the community gallery can load.

## Hosting

The site is hosted on **Vercel**, which rebuilds it on every push to `main`. That includes the commits the gallery robot makes, so there is no build step to run yourself.

## Publishing (characters, maps, movies and animations)

Anyone can publish what they make to the website and choose who can see it:

| Setting | Who can see it | What others can do |
|---|---|---|
| Private | Only the creator | Nothing |
| Anyone can view | Everyone | Look at it |
| Anyone can remix | Everyone | Open it and save their own copy; the original doesn't change |
| Anyone can edit | Everyone | Anyone signed in can save changes over it |

- Each editor has a **Publish** button. People sign in with Google. Others only see the creator name they type in, never their email.
- Each published work gets a link that opens it in its editor.
- `community.html` lists everything public. Its **My work** tab lets creators change a work's setting or delete it.
- The creator of a work can always change its setting or delete it. Someone with "edit" access can change the work itself, but not its setting or its creator.

This needs a small database, because a static site can't keep things private or decide who may edit. It uses **Firebase** (Google's free hosted database with Google sign-in). Vercel stays as the host. The permission rules are in `firestore.rules`, and they are what actually enforces the settings. Until Firebase is set up, the Publish button explains that publishing is off, and everything else works as before.

### Turning on publishing (one-time, about 10 minutes)

1. Go to [console.firebase.google.com](https://console.firebase.google.com), press **Create a project**, and name it (for example `makecharacter`). Google Analytics isn't needed.
2. **Build → Authentication → Get started → Sign-in method → Google**. Turn it on, pick your support email and save.
3. Still in Authentication, open **Settings → Authorized domains → Add domain**. Add your Vercel domain, for example `makecharacter.vercel.app`, and any custom domain you use. Use the domain only, without `https://`. Sign-in works only on domains in this list, so Vercel preview links won't allow sign-in unless you add them too.
4. **Build → Firestore Database → Create database**. Choose a location near you and **production mode**.
5. In Firestore, open the **Rules** tab. Replace everything with the contents of `firestore.rules` from this repository, then press **Publish**.
6. In Firestore, open **Indexes → Composite → Create index**:
   - Collection: `works`
   - Fields: `type` Ascending, `access` Ascending, `updatedAt` Descending

   The site works before this index is built, but the lists may come back in a different order.
7. Open **Project settings** (the gear icon) **→ General → Your apps**, press the web icon `</>` and register an app (no hosting needed). Copy the `firebaseConfig` values into `js/firebase-config.js`, replacing `null`:

   ```js
   window.FIREBASE_CONFIG = {
     apiKey: "…",
     authDomain: "….firebaseapp.com",
     projectId: "…",
     storageBucket: "….appspot.com",
     messagingSenderId: "…",
     appId: "…"
   };
   ```

   These values are meant to be public, because every visitor's browser needs them. The rules protect the data.
8. Commit and push. Vercel redeploys, and **Publish** works.

If you use the Firebase CLI, steps 5 and 6 are `firebase deploy --only firestore` (it uses `firebase.json`).

**Running it:**
- **Cost:** the free plan allows 50,000 reads and 20,000 writes a day, which is plenty for a small community.
- **Removing something:** delete it in the Firestore console (**Data → works**).
- **Uploaded pictures:** shirt pictures people upload are never published.

**When the rules change:** paste `firestore.rules` into Firestore's **Rules** tab and press **Publish** again. For example, maps needed a rules update before they could be published.

### Older GitHub gallery

Characters shared through the earlier GitHub-issue gallery (`characters/gallery.json`) still show up in the Studio's Saved tab and in the editors' character pickers. The workflow in `.github/workflows/gallery.yml` still accepts them. You can delete that workflow and its script now that publishing exists.

## Map Builder

A simple building tool in the style of Roblox Studio:

- **Parts:** block, ramp, corner ramp, cylinder, ball, cone, ring, sign (with text), light and spawn point.
- **Materials:** 23 drawn textures: plastic, smooth, wood, planks, brick, concrete, cobblestone, slate, marble, granite, grass, sand, dirt, tiles, roof shingles, fabric, metal, diamond plate, glass, ice, water, neon and grid. Any part can have any colour, and can be made see-through.
- **Models:** trees, pine trees, bushes, rocks, flowers, a house, a tower, stairs, a bridge, a fence, a road, a pool, a bench, a table, a chair, a lamp post and a car. Obby pieces too: platform, kill brick, jump pad, speed pad, checkpoint, finish and spinner.
- **Size:** a map can have up to 55,000 parts. It saves itself in the browser without default values to save space. A map too big for that storage (roughly 40,000 parts or more, or less with other saves) is kept in the browser database instead. Play, the Animator and the Game Kit need the smaller storage, so download very big maps (File → Download map file).
- **City Maker** (`mapbuilder.html?city`, linked on every page): the Map Builder with city pieces first, starting from the **City** template (or offering it under File if you already have a map).
  - **Roads:** Street (two lanes with sidewalks, 16 x 20 m), Intersection, Road only, Sidewalk, Crosswalk, Parking lot. Streets and intersections line up on a 16 m grid; rotate a street 90° for cross streets.
  - **Street items:** traffic light, street light, stop sign, street sign, bus stop, fire hydrant, trash can, mailbox, parking meter, planter.
  - **City buildings:** Courthouse, apartment building, office tower, shop (walk-in, with a counter and shelves), townhouse, police station, fire station, hospital, gas station.
  - **Stores:** Grocery store (32 x 24 m with an inside: five aisles of stock, produce, fridges, four checkouts and carts), shop, corner store, pharmacy, cafe, bakery, diner.
  - **Houses:** small house, cottage, cabin, bungalow, townhouse, two-storey house, duplex, modern house, big house (with garage and porch) and mansion (with columns and a fountain).
  - **More buildings:** school, bank, hotel, small and tall apartments, warehouse, parking garage.
  - **Colours:** select a building and use **Wall colour** and **Roof colour** in the right panel; doors, windows and signs keep theirs.
  - **Courthouse:** 36 x 46 m with columns and steps, a lobby with a security desk and scanner, and a 36 x 32 m, 8 m high courtroom: judge's bench with seal and flags, clerk and reporter desks, witness stand, a 12-seat jury box, prosecution and defense tables, a lectern, the bar with a gate, 14 pews and chandeliers. Hide its **Roof** group to work inside.
- **Ground:** with nothing selected, the right panel's **Ground** section grows (or shrinks) the baseplate 20 m at a time on one side, and **Select the ground** lets you drag its edges with Resize or change its colour and material.
- **Resize** grows the side you drag; the opposite side stays where it is. Hold **Ctrl** while dragging to grow both sides evenly.
- **Your own models:** Insert → My models → **Import model (.glb)**.
  - The model goes into the map and into **My models**, a list kept in this browser for all your maps. Move, rotate and resize it like any part; it keeps its own colours and textures and is solid in games.
  - Map files, the Game Kit and the Godot export include the model. Publishing on the website only works while the whole map stays under about 0.9 MB, so keep models small (low-poly, small textures).
  - Animated or compressed (Draco, meshopt) models aren't supported.
- **Posing characters:** select a character (any NPC, like the Cop) and use **Pose** in the right panel. Start from a pose button, then pick a joint (or click a limb on the character) and bend it with the sliders. Characters hold the pose while standing in games; walking, aiming and cutscenes still move them.
- **Police car** (Insert → Vehicles): each door is its own group hinged at its front edge, so rotating a door swings it open (the Animator can keyframe it). The interior is simple seats, a dashboard and a steering wheel.
- **Cop** (Insert → Game): a character in a tactical vest with an "H2O" patch, holding a pistol. Character Studio has the same look as the **Officer** sample, with Vest, Gloves, Duty belt and Flag patches under Accessories and the patch text under Extras.
- **Templates:** Baseplate, Grass field, Obby, Small town, Furnished house, Mission and Empty sky.
- **Furnished house:** a model with a living room, kitchen, bedroom and bathroom.
  - Its walls have real doorways and glass windows, and each room has its own lights.
  - Every room is its own group in the Explorer, with the floors, walls and roof as separate groups. Hide the **Roof** to work inside.
  - **Every piece is editable.** Click once to pick the whole house. Click the same spot again to go one level deeper: the room, then the piece of furniture, then a single part (like one sofa cushion). Alt-click picks the single part straight away, and the Explorer shows every level. Each level can be moved, turned, resized, recoloured, re-materialled, duplicated, ungrouped or deleted.
  - All the furniture is also in Insert → **Interior**: sofa, armchair, coffee table, rug, floor lamp, TV, bookshelf, plant, painting, kitchen counter, wall cabinet, stove, kitchen sink, fridge, dining table, bed, nightstand, wardrobe, bathtub, toilet, bathroom sink and an open door.
- **Animate tab:** opens the Animator on top of the builder, with your map as the set.
  - **Add the map's characters** brings in the characters you placed, starting where they stand.
  - Anything you hid in the builder (like the roof) stays hidden while animating, unless you untick that.
  - **Save to map** keeps the animation inside the map, so a downloaded map file includes its animations under `animations`. Each entry's `project` has the cast, keyframe tracks and camera keyframes. A cast member that came from the map has `fromNpc` set to that character's part id.
  - **Animating objects:** in the Animator, click any object on your map (click again to pick a piece inside it, like the door of a house), then keyframe its position and rotation with **Move** and **Turn**. It glides between keyframes like a character, with the same easing. Object keyframes are saved in `tracks` under `obj:<part id>`, with `pos` (relative to the object's group) and `rot` (radians). This works on any map you built, not on the built-in sets.
- **Tools:**
  - Select, Move, Resize and Rotate handles, with grid snap (0.25 to 2 m), turn snap (15°, 45° or 90°) and local or world directions
  - drag parts along surfaces
  - duplicate, copy and paste, group and ungroup, turn 90° and tip over, undo and redo
- **Explorer:** every part and model in a tree, where you can select, hide and lock them. **Properties:** name, position, rotation, size, colour, material, see-through, solid, touch effect (kill, bounce, speed, checkpoint, win) and movement (spin, bob, slide).
- **World:** sky (day, sunset, night, overcast, space, studio), time of day, fog, brightness and shadows.
- **Camera:** like Roblox Studio. Right-drag to look, W A S D to fly, Q and E to go down and up, scroll to zoom, F to focus.
- **Play:** opens the map as a full game (see below).
- **Saving:** maps save themselves in the browser. You can also save several maps, download or open map files, or publish them like everything else.
- **Using maps elsewhere:** maps can be the set in the Animator (Scene tab) and the Storyboard editor (Set tab), under **Your maps**.

## Playing maps as games (`game.html`)

Press **Play** in the Map Builder, or **Play** on a map on the community page, and the map runs as a game. It uses the [cannon-es](https://github.com/pmndrs/cannon-es) physics engine, loaded in the browser.

- **On foot:** W A S D to move, Shift to run, Space to jump, and the mouse to look and aim (click the game to capture the mouse, Esc to pause).
- **Driving:** walk up to a car and press E. W A S D drives, Space brakes, R flips the car back over, and E gets out. Cars have real suspension and steering, and they can knock loose crates and barrels around.
- **Weapons:** pistol, rifle and shotgun pickups. Click to shoot, R to reload, 1 2 3 to switch and X to put the weapon away. Shots push loose objects.
- **Characters:**
  - **Friendly characters** talk when you press E.
  - **Enemies** spot you, shout, chase you and shoot back. How accurate they are depends on their skill: easy, normal or hard. Defeated enemies fall over and fade away; it's cartoon-style, with no blood.
  - **Health:** you have health, and health packs heal you. If you're knocked out, you go back to the last checkpoint.
- **Pickups:** weapons, health, ammo, coins and keys.
- **Old map effects still work:** kill bricks, jump pads, speed pads, checkpoints and finish lines.
- **Story:** the Map Builder's **Story** tab holds steps that play in order. Each step can start with dialogue and then shows a goal, with a marker pointing the way. A goal can be:
  - reach a zone
  - talk to someone
  - defeat one enemy or all of them
  - get in a car
  - pick something up
  - wait a number of seconds

  When the last step is done, the game shows your ending message, your time and your accuracy.
- **In the Map Builder:** Insert has a **Game** section with friendly characters, enemies, cars, trucks, karts, weapons, health, ammo, coins, keys, zones, crates and barrels. Any part can also be made **Movable**, so it falls and can be pushed. The **Mission** template is a complete short story to try or copy.

## Game Kit

The **Game Kit** download is a folder for building your own game in VS Code. It's built in the browser from the files in `kit/`, the current editors and your own assets.

**What's in it:**
- the Map Builder, Animator and Character Studio, working offline and saving into the project's `assets/` folder
- a modular game engine (`game/src`): third-person movement, cars, weapons, enemy AI, story steps that can play Animator cutscenes, saved progress, gamepad support, and all tuning in `config.js`
- a local server with no dependencies (`npm start`), which also imports published work from this website by link
- `README.md` and `CLAUDE.md`, so Claude Code understands the project

**Your assets in the zip:** the download can include your characters, maps and animations from the browser, plus everything you've published if you're signed in.

**Maintaining it:**
- The kit's own files live in `kit/`. After adding or removing files there, run `node tools/kit-manifest.js` to update `kit/manifest.json`.
- `js/kitzip.js` builds the zip. While building, it switches the editors to the kit's offline copies of three.js and turns on kit mode (`kit/js/kit.js`).



- **Free 3D view of the whole map.** Drag to look around, right-drag to slide, scroll to zoom, or press Focus. Switch to **Camera view** to see exactly what the movie camera sees.
- **Pose joints directly.** Click a body part (or its dot) and drag the rotate rings. You can pose the head, waist, shoulders, elbows, hips and knees. Pick **Whole body** to move or turn the whole character. Degree sliders are there for exact values.
- **Keyframes.** Every change is keyframed at the red playhead. Move the playhead and pose again. When the animation plays, each joint blends smoothly from one keyframe to the next.
- **Timeline.** It has a row for the movie camera, one per character, and one per joint for the selected character. Click or drag to scrub. Drag keyframes ◆ to change their timing, Shift-click to select several, double-click to add one, and press Delete to remove.
- **Easing per keyframe:** smooth, linear, speed up, slow down, hold (a sudden jump, good for camera cuts), bounce and elastic.
- **Helpers:**
  - a pose library: stand, wave, point, hero, cheer, think, shrug, dance, run, sit, bow and T-pose
  - copy, paste and mirror pose
  - **Add walk steps**, which swings the legs and arms between two body-move keyframes
  - feelings (facial expressions) and speech bubbles on their own tracks
- **Movie camera keyframes,** taken from your current view.
- Undo and redo, keyboard shortcuts, save and open animation files, record a video (WebM), and an example to start from. Work also saves itself in the browser.

## Using maps in Godot

In the Map Builder, open **File** and click **Download for Godot (.glb)**. Copy the `.glb` into your Godot project folder, and Godot imports it as a scene you can drag into a level or open with **New Inherited Scene**.

- **Big maps:** keep **Merge parts for speed** ticked (it is on by default above 1,500 parts). Parts that never move become one mesh per material per 64 m area, and collision becomes one simple mesh per area, so Godot gets a few hundred nodes instead of thousands. Doors (models named door, gate, hatch or lid), game pieces, imported models, Movable and moving parts and parts with an effect stay separate. Edit the map in the Map Builder and export again with the same file name; Godot re-imports it and keeps your own nodes.
- **Only the selected parts** exports just what you've selected, for example one police car to animate its doors in Godot.
- **Names:** each part keeps its name. Game pieces start with their kind: `NPC Mara`, `Vehicle Car`, `Pickup Health`, `Zone Finish`, `Spawn`.
- **Collision:** parts end with Godot's import hints. Solid parts end in `-col` (a static body), hidden walls in `-colonly` (collision only), and Movable parts in `-rigid` (a physics body). Walk-through parts have no hint and no collision.
- **Settings:** a game piece's settings (role, health, weapon, lines, vehicle top speed, zone size and so on) are in the node's glTF extras as `mc_*` values.
- **Not included:** the sky, fog and time of day, so add a WorldEnvironment yourself. Enemy behaviour, driving and the story aren't included either; write those in Godot, using the named nodes as markers.

## Storyboard editor

- **Cast:** up to 5 characters, from your own saved characters, the samples, the community gallery, or a character file.
- **Set:** Studio, Park, City night, Beach, Living room or Space.
- **Shots:** a storyboard of cards. For each shot, choose its length, camera (wide, medium, close-up, low angle, zoom in, orbit, pan), a caption, and a fade-in. For each character, choose where they stand, which way they face, their pose, their feeling, and what they say in a speech bubble.
- Characters walk to their new spot by themselves when you move them between shots, and walk in from the side when they join a scene.
- Play the whole movie or one shot, scrub through it, and undo changes.
- Record it as a video (WebM), and save or open movie files. Movies also save themselves in the browser.

## Character Studio

A 3D character creator that runs in the browser. It's one HTML file built with [three.js](https://threejs.org/), with no build step.

Open `index.html` in a browser, or serve the folder (for example `python3 -m http.server`) and visit it.

## What you can customise

- **Body:** height, build, chubbiness, muscle, shoulders, hips, leg length, arm length, head size, neck length, skin tone (any colour), freckles, blush, beauty mark, scar, face paint, arm tattoo
- **Face:** 11 expressions (neutral, smile, grin, laugh, surprised, sad, angry, wink, smirk, sleepy, silly), eye colour and size, eyelashes (none, short, long, dramatic), eyebrow thickness, nose size, ears (small, normal, big, elf), lip colour, and facial hair (stubble, moustache, goatee, full beard, wizard beard)
- **Hair:** 15 styles (short, side swoop, long, bob, ponytail, pigtails, braids, bun, space buns, curly, afro, mohawk, spiky, buzz, bald), a length and volume slider, any colour, and two-tone dye (dyed lengths or a single streak)
- **Clothes:** 8 tops (tee, long sleeve, tank, crop top, hoodie, jacket, sweater, dress), 9 shirt patterns plus **your own uploaded picture as the shirt texture**, custom chest print text, 4 bottoms with their own patterns (including denim), and 5 shoe styles
- **Extras:** 8 hats (cap, beanie, top hat, cowboy, wizard, crown, beret, party), 22 accessories you can combine (glasses, sunglasses, eye patch, face mask, earrings, nose ring, necklace, scarf, bow tie, tie, headphones, headband, flower, cat ears, horns, halo, backpack, cape, wings, watch, bracelets, belt), a metal colour, and a held item (sword, wand, coffee, balloon, shield, book, phone, ice cream)
- **Scene:** 9 poses (several animated), 7 backdrops and 4 lighting setups

You can download your character as a picture (PNG), a 3D model (GLB, in a .zip), a character file (JSON), or all three together. The 3D model opens in Blender, Windows 3D Viewer and game engines.

You can also randomise, undo, reset, take a snapshot, start from one of 4 sample characters, save characters in the browser, and copy, paste or open a character as JSON.
