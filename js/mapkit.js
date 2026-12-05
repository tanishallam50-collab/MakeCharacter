/* Map kit: shared by the Map Builder, the Animator and the Storyboard editor.
   A map is {v, title, world:{sky,time,fog,shadows,bright}, parts:[part]}.
   A part is {id, name, shape, pos:[x,y,z], rot:[x,y,z] (radians), ...}
     shape 'Group': children:[part]
     other shapes:  size:[x,y,z] metres, color '#rrggbb', mat (material name), transp 0..1,
                    collide (false = walk through), effect, motion, speed, text (Sign), bright/range (Light)
   MapKit.clean(o) checks a map from anywhere and returns a safe copy (throws when it isn't a map).
   MapKit.create(THREE) -> {buildPart, buildMap, lighting, skyTexture, thumbnail, dispose} */
(function (root) {
  const SHAPES = ['Block', 'Wedge', 'Corner', 'Cylinder', 'Ball', 'Cone', 'Ring', 'Sign', 'Light', 'Spawn'];
  const SHAPE_NAMES = { Block: 'Block', Wedge: 'Ramp', Corner: 'Corner ramp', Cylinder: 'Cylinder', Ball: 'Ball', Cone: 'Cone', Ring: 'Ring', Sign: 'Sign', Light: 'Light', Spawn: 'Spawn point', Group: 'Model' };
  const SHAPE_SIZE = { Block: [4, 1, 2], Wedge: [4, 2, 4], Corner: [4, 2, 4], Cylinder: [2, 2, 2], Ball: [2, 2, 2], Cone: [2, 3, 2], Ring: [3, 3, .6], Sign: [4, 2, .3], Light: [.5, .5, .5], Spawn: [4, .4, 4] };
  /* c default colour, r roughness, m metalness, o opacity, tile metres per texture repeat */
  const MATS = {
    Plastic: { c: '#a3a2a5', r: .55 }, Smooth: { c: '#e4e4e4', r: .18 },
    Wood: { c: '#a0703c', r: .75, tile: 2 }, Planks: { c: '#9c6b3e', r: .75, tile: 2 },
    Brick: { c: '#9a4a3a', r: .9, tile: 2 }, Concrete: { c: '#9e9e9e', r: .95, tile: 3 },
    Cobblestone: { c: '#8a8a8a', r: .9, tile: 2 }, Slate: { c: '#5a5f66', r: .85, tile: 3 },
    Marble: { c: '#e6e2da', r: .25, tile: 3 }, Granite: { c: '#8d8478', r: .6, tile: 2 },
    Grass: { c: '#5d9b46', r: .95, tile: 3 }, Sand: { c: '#d9c48f', r: .95, tile: 3 },
    Dirt: { c: '#7a5a3a', r: .95, tile: 3 }, Tiles: { c: '#d8d8d8', r: .35, tile: 2 },
    Shingles: { c: '#6b4a3a', r: .85, tile: 2 }, Fabric: { c: '#5a6ea8', r: .95, tile: 1 },
    Metal: { c: '#b8bcc2', r: .35, m: .75, tile: 2 }, 'Diamond plate': { c: '#a9adb3', r: .4, m: .7, tile: 1.5 },
    Glass: { c: '#bfe3f2', r: .05, o: .35 }, Ice: { c: '#cfeaf6', r: .1, o: .8, tile: 3 },
    Water: { c: '#2e86c1', r: .1, o: .7, tile: 4 }, Neon: { c: '#ff3b30', r: .5 },
    Grid: { c: '#8f8f8f', r: .8, tile: 4 },
  };
  const MAT_LIST = Object.keys(MATS);
  const EFFECTS = ['None', 'Kill', 'Bounce', 'Speed', 'Checkpoint', 'Win'];
  const EFFECT_HELP = { None: 'Nothing happens.', Kill: 'Touching it sends the player back to the last checkpoint.', Bounce: 'Launches the player into the air.', Speed: 'Makes the player run faster for a few seconds.', Checkpoint: 'The player comes back here after falling.', Win: 'Touching it finishes the level.' };
  const MOTIONS = ['None', 'Spin', 'Bob', 'Slide'];
  const SKIES = {
    Day: { top: '#5ea9e8', bottom: '#dcefff', fog: '#cfe6fa', hemi: [0xdfefff, 0x6a6250, .85], key: [0xfff3dc, 1.35], fill: [0xbfdcff, .45] },
    Sunset: { top: '#3d4f86', bottom: '#f6b27a', fog: '#e9b994', hemi: [0xffd2b0, 0x4a3a40, .7], key: [0xffb070, 1.3], fill: [0x8a9cff, .4] },
    Night: { top: '#05070f', bottom: '#1b2233', fog: '#141a28', hemi: [0x5a6a90, 0x101018, .35], key: [0xa8b8ff, .45], fill: [0x405070, .25] },
    Overcast: { top: '#9aa3ab', bottom: '#d6d9dc', fog: '#c4c8cc', hemi: [0xe6e9ec, 0x5a5a5a, .95], key: [0xffffff, .6], fill: [0xdde3ea, .35] },
    Space: { top: '#000000', bottom: '#0b0d16', fog: '#05060a', hemi: [0x8090c0, 0x101018, .45], key: [0xffffff, 1.5], fill: [0x6070a0, .3] },
    Studio: { top: '#e6e6e6', bottom: '#c8c8c8', fog: '#d4d4d4', hemi: [0xf2f2f2, 0x6a6a6a, .85], key: [0xfff4e8, 1.2], fill: [0xdde3ea, .5] },
  };
  const LIMIT = 2500;
  /* game pieces */
  const GAME_SHAPES = ['NPC', 'Vehicle', 'Pickup', 'Zone'];
  Object.assign(SHAPE_NAMES, { NPC: 'Character', Vehicle: 'Car', Pickup: 'Pickup', Zone: 'Zone' });
  Object.assign(SHAPE_SIZE, { NPC: [.8, 1.8, .8], Vehicle: [2.2, 1.5, 4.4], Pickup: [.8, .8, .8], Zone: [6, 4, 6] });
  const ROLES = ['Friendly', 'Enemy'], WEAPONS = ['None', 'Pistol', 'Rifle', 'Shotgun'], SKILLS = ['Easy', 'Normal', 'Hard'];
  const PICKUPS = ['Pistol', 'Rifle', 'Shotgun', 'Health', 'Ammo', 'Coin', 'Key'];
  const VEHICLES = { Car: { size: [2.2, 1.5, 4.4], top: 28 }, Truck: { size: [2.7, 2.5, 6.2], top: 22 }, Kart: { size: [1.5, .9, 2.4], top: 24 } };
  const STEP_DONE = ['None', 'Zone', 'Talk', 'Defeat', 'Drive', 'Collect', 'Wait'];
  const STEP_HELP = { None: 'Goes straight on to the next step after the dialogue.', Zone: 'The player walks or drives into a zone.', Talk: 'The player talks to a character (E).', Defeat: 'The player defeats an enemy, or all enemies.', Drive: 'The player gets into a car.', Collect: 'The player picks up a pickup.', Wait: 'A number of seconds goes by.' };
  const NOT_MOVABLE = ['Light', 'Spawn', 'Zone', 'NPC', 'Vehicle', 'Pickup', 'Ring'];
  function cleanStory(o) {
    const s = o && typeof o === 'object' ? o : {};
    const steps = (Array.isArray(s.steps) ? s.steps : []).slice(0, 40).map(t => {
      t = t && typeof t === 'object' ? t : {};
      return { goal: str(t.goal, 90).trim(), done: STEP_DONE.includes(t.done) ? t.done : 'None', target: str(t.target, 24).replace(/[^\w-]/g, ''), secs: +num(t.secs, 1, 300, 5).toFixed(1),
        say: (Array.isArray(t.say) ? t.say : []).slice(0, 12).map(l => ({ who: str(l && l.who, 30).trim(), text: str(l && l.text, 180).trim() })).filter(l => l.text) };
    });
    return { steps, end: str(s.end, 160).trim() };
  }

  /* ---------- checking ---------- */
  let n = 0; const uid = () => 'p' + Date.now().toString(36) + (n++).toString(36);
  const num = (v, lo, hi, d) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
  const v3 = (v, lo, hi, d) => Array.isArray(v) && v.length === 3 ? v.map((x, i) => +num(x, lo, hi, d[i]).toFixed(3)) : [...d];
  const str = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩]/g, ' ').slice(0, max) : '';
  const hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null;
  function cleanPart(o, depth, count) {
    if (!o || typeof o !== 'object' || count.n >= LIMIT) return null;
    const shape = o.shape === 'Group' ? 'Group' : SHAPES.includes(o.shape) || GAME_SHAPES.includes(o.shape) ? o.shape : null;
    if (!shape) return null;
    if (shape === 'NPC' && count.npc >= 80 || shape === 'Vehicle' && count.veh >= 30) return null;
    count.n++; if (shape === 'NPC') count.npc = (count.npc || 0) + 1; if (shape === 'Vehicle') count.veh = (count.veh || 0) + 1;
    const p = { id: str(o.id, 24).replace(/[^\w-]/g, '') || uid(), name: str(o.name, 40).trim() || SHAPE_NAMES[shape], shape,
      pos: v3(o.pos, -5000, 5000, [0, 0, 0]), rot: v3(o.rot, -7, 7, [0, 0, 0]) };
    if (o.hidden === true) p.hidden = true;
    if (o.locked === true) p.locked = true;
    if (shape === 'Group') {
      if (depth > 10) return null;
      p.children = (Array.isArray(o.children) ? o.children : []).map(c => cleanPart(c, depth + 1, count)).filter(Boolean);
      return p;
    }
    p.size = v3(o.size, .05, 2000, SHAPE_SIZE[shape]);
    p.color = hex(o.color) || '#a3a2a5';
    p.mat = MATS[o.mat] ? o.mat : 'Plastic';
    p.transp = +num(o.transp, 0, 1, 0).toFixed(2);
    if (o.collide === false) p.collide = false;
    p.effect = EFFECTS.includes(o.effect) ? o.effect : 'None';
    p.motion = MOTIONS.includes(o.motion) ? o.motion : 'None';
    p.speed = +num(o.speed, .1, 10, 1).toFixed(2);
    if (shape === 'Sign') p.text = str(o.text, 60);
    if (shape === 'Light') { p.bright = +num(o.bright, 0, 10, 2).toFixed(2); p.range = +num(o.range, 1, 80, 16).toFixed(1); }
    if (o.movable === true && !NOT_MOVABLE.includes(shape)) p.movable = true;
    if (shape === 'NPC') {
      p.size = [...SHAPE_SIZE.NPC];
      p.role = ROLES.includes(o.role) ? o.role : 'Friendly';
      p.health = Math.round(num(o.health, 10, 1000, 100));
      p.weapon = WEAPONS.includes(o.weapon) ? o.weapon : 'None';
      p.skill = SKILLS.includes(o.skill) ? o.skill : 'Normal';
      p.lines = (Array.isArray(o.lines) ? o.lines : []).slice(0, 8).map(l => str(l, 160).trim()).filter(Boolean);
      const K = root.CharacterKit, v = K && K.validate(o.char, { share: true });
      p.char = v && v.ok ? { ...v.character, pose: 'Stand' } : null;
    }
    if (shape === 'Vehicle') { p.kind = VEHICLES[o.kind] ? o.kind : 'Car'; p.size = [...VEHICLES[p.kind].size]; p.top = Math.round(num(o.top, 8, 60, VEHICLES[p.kind].top)); }
    if (shape === 'Pickup') { p.kind = PICKUPS.includes(o.kind) ? o.kind : 'Health'; p.size = [...SHAPE_SIZE.Pickup]; }
    if (shape === 'Zone') { p.collide = false; }
    return p;
  }
  function clean(o) {
    if (!o || typeof o !== 'object' || !Array.isArray(o.parts)) throw new Error('This is not a map file.');
    const count = { n: 0 }, w = o.world && typeof o.world === 'object' ? o.world : {};
    const map = { v: 1, title: str(o.title, 60).trim() || 'My map',
      world: { sky: SKIES[w.sky] ? w.sky : 'Day', time: +num(w.time, 0, 24, 14).toFixed(2), fog: +num(w.fog, 0, 1, .15).toFixed(2), shadows: w.shadows !== false, bright: +num(w.bright, .2, 2, 1).toFixed(2) },
      parts: o.parts.map(p => cleanPart(p, 0, count)).filter(Boolean), story: cleanStory(o.story) };
    const seen = new Set();
    (function walk(list) { for (const p of list) { while (seen.has(p.id)) p.id = uid(); seen.add(p.id); if (p.children) walk(p.children); } })(map.parts);
    return map;
  }
  const count = parts => parts.reduce((a, p) => a + 1 + (p.children ? count(p.children) : 0), 0);

  /* ---------- building blocks for models and templates ---------- */
  const P = (shape, pos, size, color, mat = 'Plastic', extra = {}) => ({ id: uid(), name: extra.name || SHAPE_NAMES[shape], shape, pos, rot: extra.rot || [0, 0, 0], size, color, mat, transp: 0, effect: 'None', motion: 'None', speed: 1, ...extra });
  const G = (name, children, pos = [0, 0, 0], rot = [0, 0, 0]) => ({ id: uid(), name, shape: 'Group', pos, rot, children });
  const MODELS = {
    Tree: () => [P('Cylinder', [0, 1.5, 0], [.5, 3, .5], '#7a5230', 'Wood', { name: 'Trunk' }), P('Ball', [0, 3.8, 0], [3, 2.8, 3], '#4f9e47', 'Grass', { name: 'Leaves' }), P('Ball', [.7, 4.6, .3], [1.8, 1.6, 1.8], '#5cb352', 'Grass', { name: 'Leaves' })],
    'Pine tree': () => [P('Cylinder', [0, 1, 0], [.45, 2, .45], '#6b4528', 'Wood', { name: 'Trunk' }), P('Cone', [0, 2.6, 0], [3, 2.4, 3], '#2f6b3a', 'Grass', { name: 'Needles' }), P('Cone', [0, 3.8, 0], [2.3, 2, 2.3], '#357a41', 'Grass', { name: 'Needles' }), P('Cone', [0, 4.8, 0], [1.5, 1.6, 1.5], '#3c8748', 'Grass', { name: 'Needles' })],
    Bush: () => [P('Ball', [0, .6, 0], [1.8, 1.3, 1.6], '#4b8f3f', 'Grass'), P('Ball', [.8, .5, .3], [1.2, 1, 1.2], '#56a048', 'Grass'), P('Ball', [-.7, .45, -.2], [1.1, .9, 1.1], '#468a3a', 'Grass')],
    Rock: () => [P('Ball', [0, .5, 0], [2.2, 1.4, 1.8], '#8d8478', 'Granite', { rot: [0, .6, .15] }), P('Ball', [1.1, .3, .6], [1, .7, .9], '#7f776c', 'Granite')],
    Flowers: () => [0, 1, 2, 3, 4].flatMap(i => { const a = i * 1.26, x = Math.cos(a) * .6, z = Math.sin(a) * .6; return [P('Cylinder', [x, .2, z], [.05, .4, .05], '#3f8a3c', 'Plastic', { collide: false, name: 'Stem' }), P('Ball', [x, .45, z], [.22, .22, .22], ['#ff6b9a', '#ffd23f', '#ffffff', '#b07cff', '#ff8a3d'][i], 'Plastic', { collide: false, name: 'Flower' })]; }),
    'Lamp post': () => [P('Cylinder', [0, 2, 0], [.18, 4, .18], '#2a2d38', 'Metal', { name: 'Post' }), P('Block', [0, 4.05, 0], [.5, .1, .5], '#2a2d38', 'Metal', { name: 'Cap' }), P('Ball', [0, 3.8, 0], [.42, .42, .42], '#fff2c4', 'Neon', { name: 'Bulb' }), P('Light', [0, 3.6, 0], [.5, .5, .5], '#ffd48a', 'Neon', { bright: 2, range: 14 })],
    Bench: () => [P('Block', [0, .5, 0], [2, .1, .6], '#9a6b3e', 'Planks', { name: 'Seat' }), P('Block', [0, .85, -.27], [2, .5, .08], '#9a6b3e', 'Planks', { name: 'Back' }), P('Block', [-.85, .25, 0], [.08, .5, .5], '#3a3d48', 'Metal', { name: 'Leg' }), P('Block', [.85, .25, 0], [.08, .5, .5], '#3a3d48', 'Metal', { name: 'Leg' })],
    Fence: () => [P('Block', [-1.9, .6, 0], [.15, 1.2, .15], '#c8b89a', 'Wood', { name: 'Post' }), P('Block', [0, .6, 0], [.15, 1.2, .15], '#c8b89a', 'Wood', { name: 'Post' }), P('Block', [1.9, .6, 0], [.15, 1.2, .15], '#c8b89a', 'Wood', { name: 'Post' }), P('Block', [0, .9, 0], [4, .12, .06], '#c8b89a', 'Wood', { name: 'Rail' }), P('Block', [0, .45, 0], [4, .12, .06], '#c8b89a', 'Wood', { name: 'Rail' })],
    Table: () => [P('Block', [0, .78, 0], [1.6, .08, .9], '#a0703c', 'Wood', { name: 'Top' }), ...[[-.7, -.35], [.7, -.35], [-.7, .35], [.7, .35]].map(([x, z]) => P('Block', [x, .37, z], [.08, .74, .08], '#7a5230', 'Wood', { name: 'Leg' }))],
    Chair: () => [P('Block', [0, .48, 0], [.5, .06, .5], '#a0703c', 'Wood', { name: 'Seat' }), P('Block', [0, .8, -.22], [.5, .6, .06], '#a0703c', 'Wood', { name: 'Back' }), ...[[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]].map(([x, z]) => P('Block', [x, .23, z], [.05, .46, .05], '#7a5230', 'Wood', { name: 'Leg' }))],
    House: () => [
      P('Block', [0, .1, 0], [8, .2, 6], '#b9a98f', 'Planks', { name: 'Floor' }),
      P('Block', [0, 1.7, -2.9], [8, 3, .2], '#e9dcc6', 'Brick', { name: 'Back wall' }),
      P('Block', [-3.9, 1.7, 0], [.2, 3, 6], '#e9dcc6', 'Brick', { name: 'Side wall' }),
      P('Block', [3.9, 1.7, 0], [.2, 3, 6], '#e9dcc6', 'Brick', { name: 'Side wall' }),
      P('Block', [-2.45, 1.7, 2.9], [3.1, 3, .2], '#e9dcc6', 'Brick', { name: 'Front wall' }),
      P('Block', [2.45, 1.7, 2.9], [3.1, 3, .2], '#e9dcc6', 'Brick', { name: 'Front wall' }),
      P('Block', [0, 2.85, 2.9], [1.8, .7, .2], '#e9dcc6', 'Brick', { name: 'Over door' }),
      P('Block', [-2.4, 1.9, 3.01], [1.4, 1, .05], '#bfe3f2', 'Glass', { name: 'Window', collide: false }),
      P('Block', [2.4, 1.9, 3.01], [1.4, 1, .05], '#bfe3f2', 'Glass', { name: 'Window', collide: false }),
      P('Wedge', [0, 4.4, -1.6], [8.6, 2.4, 3.4], '#6b4a3a', 'Shingles', { name: 'Roof', rot: [0, Math.PI, 0] }),
      P('Wedge', [0, 4.4, 1.6], [8.6, 2.4, 3.4], '#6b4a3a', 'Shingles', { name: 'Roof' }),
      P('Block', [0, 3.25, 0], [8, .1, 6], '#e9dcc6', 'Plastic', { name: 'Ceiling' })],
    Stairs: () => [0, 1, 2, 3, 4, 5].map(i => P('Block', [0, .25 + i * .5, i * .6], [3, .5, .6], '#9e9e9e', 'Concrete', { name: 'Step' })),
    Bridge: () => [P('Block', [0, .1, 0], [2.4, .2, 10], '#9c6b3e', 'Planks', { name: 'Deck' }), P('Block', [-1.15, .7, 0], [.1, .1, 10], '#7a5230', 'Wood', { name: 'Rail' }), P('Block', [1.15, .7, 0], [.1, .1, 10], '#7a5230', 'Wood', { name: 'Rail' }),
      ...[-4.5, -1.5, 1.5, 4.5].flatMap(z => [P('Block', [-1.15, .4, z], [.12, .6, .12], '#7a5230', 'Wood', { name: 'Post' }), P('Block', [1.15, .4, z], [.12, .6, .12], '#7a5230', 'Wood', { name: 'Post' })])],
    Tower: () => [P('Cylinder', [0, 4, 0], [4, 8, 4], '#8a8a8a', 'Cobblestone', { name: 'Tower' }), P('Cone', [0, 9.5, 0], [5, 3, 5], '#6b4a3a', 'Shingles', { name: 'Roof' }), P('Block', [0, 1.1, 1.95], [1.2, 2.2, .2], '#6b4528', 'Wood', { name: 'Door', collide: false })],
    Car: () => [P('Block', [0, .7, 0], [2, .6, 4], '#d9411e', 'Smooth', { name: 'Body' }), P('Block', [0, 1.25, -.2], [1.8, .6, 2], '#d9411e', 'Smooth', { name: 'Cabin' }),
      P('Block', [0, 1.25, .82], [1.7, .5, .05], '#bfe3f2', 'Glass', { name: 'Windscreen' }),
      ...[[-1, 1.3], [1, 1.3], [-1, -1.3], [1, -1.3]].map(([x, z]) => P('Cylinder', [x, .4, z], [.8, .3, .8], '#222222', 'Plastic', { name: 'Wheel', rot: [0, 0, Math.PI / 2] })),
      P('Block', [-.6, .75, 2.01], [.4, .2, .05], '#fff6d0', 'Neon', { name: 'Headlight' }), P('Block', [.6, .75, 2.01], [.4, .2, .05], '#fff6d0', 'Neon', { name: 'Headlight' })],
    Road: () => [P('Block', [0, .05, 0], [5, .1, 20], '#3b3d42', 'Concrete', { name: 'Road' }), ...[-7.5, -2.5, 2.5, 7.5].map(z => P('Block', [0, .11, z], [.2, .02, 2.5], '#f2f2f2', 'Plastic', { name: 'Line', collide: false }))],
    Pool: () => [P('Block', [0, .3, 0], [8, .6, 8], '#2e86c1', 'Water', { name: 'Water', collide: false }), P('Block', [0, .3, -4.25], [9, .6, .5], '#d8d8d8', 'Tiles', { name: 'Edge' }), P('Block', [0, .3, 4.25], [9, .6, .5], '#d8d8d8', 'Tiles', { name: 'Edge' }), P('Block', [-4.25, .3, 0], [.5, .6, 8], '#d8d8d8', 'Tiles', { name: 'Edge' }), P('Block', [4.25, .3, 0], [.5, .6, 8], '#d8d8d8', 'Tiles', { name: 'Edge' })],
    Platform: () => [P('Block', [0, .5, 0], [4, 1, 4], '#4a90d9', 'Plastic', { name: 'Platform' })],
    'Kill brick': () => [P('Block', [0, .25, 0], [4, .5, 4], '#ff3b30', 'Neon', { name: 'Kill brick', effect: 'Kill' })],
    'Jump pad': () => [P('Cylinder', [0, .15, 0], [2.5, .3, 2.5], '#34c759', 'Neon', { name: 'Jump pad', effect: 'Bounce' })],
    'Speed pad': () => [P('Block', [0, .1, 0], [3, .2, 3], '#ffcc00', 'Neon', { name: 'Speed pad', effect: 'Speed' })],
    Checkpoint: () => [P('Block', [0, .15, 0], [4, .3, 4], '#a3a2a5', 'Diamond plate', { name: 'Checkpoint', effect: 'Checkpoint' }), P('Cylinder', [1.7, 1.5, 1.7], [.12, 3, .12], '#e4e4e4', 'Metal', { name: 'Flag pole' }), P('Block', [1.7, 2.7, 1.25], [.04, .6, .9], '#34c759', 'Fabric', { name: 'Flag', collide: false })],
    Finish: () => [P('Block', [0, .25, 0], [5, .5, 5], '#f2c230', 'Neon', { name: 'Finish', effect: 'Win' }), P('Sign', [0, 2.2, -2.3], [4, 1.4, .2], '#141414', 'Smooth', { name: 'Sign', text: 'FINISH' })],
    Spinner: () => [P('Cylinder', [0, .5, 0], [.6, 1, .6], '#3a3d48', 'Metal', { name: 'Base' }), P('Block', [0, 1.1, 0], [9, .4, .4], '#ff3b30', 'Neon', { name: 'Spinning bar', effect: 'Kill', motion: 'Spin', speed: 1 })],
  };
  const MODEL_GROUPS = { Nature: ['Tree', 'Pine tree', 'Bush', 'Rock', 'Flowers'], Buildings: ['House', 'Tower', 'Stairs', 'Bridge', 'Fence', 'Road', 'Pool'], Furniture: ['Bench', 'Table', 'Chair', 'Lamp post', 'Car'], Obby: ['Platform', 'Kill brick', 'Jump pad', 'Speed pad', 'Checkpoint', 'Finish', 'Spinner'] };
  const model = (name, pos = [0, 0, 0], rot = [0, 0, 0]) => G(name, MODELS[name](), pos, rot);

  const base = (mat = 'Grid', color = '#8f8f8f', size = 200) => P('Block', [0, -.5, 0], [size, 1, size], color, mat, { name: 'Baseplate', locked: true });
  const spawn = (pos = [0, .2, 0]) => P('Spawn', pos, [4, .4, 4], '#a3a2a5', 'Plastic');
  const TEMPLATES = {
    Baseplate: { d: 'A flat grey floor and a spawn point.', make: () => ({ title: 'My map', world: { sky: 'Day', time: 14, fog: .1 }, parts: [base(), spawn()] }) },
    'Grass field': { d: 'Grass, trees, rocks and flowers.', make: () => {
      const t = []; let s = 7;
      const r = () => (s = s * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < 18; i++) { const a = r() * 6.28, d = 14 + r() * 30; t.push(model(r() < .5 ? 'Tree' : 'Pine tree', [+(Math.cos(a) * d).toFixed(1), 0, +(Math.sin(a) * d).toFixed(1)], [0, +(r() * 6).toFixed(2), 0])); }
      for (let i = 0; i < 6; i++) { const a = r() * 6.28, d = 8 + r() * 20; t.push(model(i % 2 ? 'Rock' : 'Flowers', [+(Math.cos(a) * d).toFixed(1), 0, +(Math.sin(a) * d).toFixed(1)])); }
      return { title: 'Grass field', world: { sky: 'Day', time: 15, fog: .2 }, parts: [base('Grass', '#5d9b46'), spawn(), ...t] }; } },
    Obby: { d: 'An obstacle course with jumps, a spinner and a finish.', make: () => ({ title: 'My obby', world: { sky: 'Sunset', time: 17, fog: .15 }, parts: [
      P('Block', [0, -6, 40], [80, 1, 120], '#ff5a1f', 'Neon', { name: 'Lava', effect: 'Kill', locked: true }),
      P('Block', [0, -.5, 0], [10, 1, 10], '#8f8f8f', 'Grid', { name: 'Start' }), spawn(),
      model('Platform', [0, -1, 9]), model('Platform', [0, 0, 16]), model('Platform', [4, 1, 22]),
      model('Kill brick', [4, 2, 22.1]), model('Platform', [0, 1.5, 29]),
      model('Checkpoint', [0, 2.5, 29]), P('Block', [0, 2, 38], [3, 1, 10], '#4a90d9', 'Plastic', { name: 'Walkway' }),
      model('Spinner', [0, 2.5, 38]), model('Platform', [0, 1, 47]), model('Jump pad', [0, 2, 47]),
      P('Block', [0, 8.5, 56], [6, 1, 6], '#4a90d9', 'Plastic', { name: 'High platform' }), model('Finish', [0, 9, 56])] }) },
    'Small town': { d: 'Roads, houses, lamps, trees and a car.', make: () => ({ title: 'Small town', world: { sky: 'Day', time: 11, fog: .2 }, parts: [
      base('Grass', '#5d9b46'), spawn([0, .2, 10]),
      model('Road', [0, 0, 0]), model('Road', [0, 0, 20]), model('Road', [0, 0, -20]),
      model('House', [-10, 0, -8], [0, Math.PI / 2, 0]), model('House', [-10, 0, 8], [0, Math.PI / 2, 0]), model('House', [10, 0, 0], [0, -Math.PI / 2, 0]),
      model('Lamp post', [-3.2, 0, -6]), model('Lamp post', [3.2, 0, 6]), model('Lamp post', [-3.2, 0, 18]),
      model('Tree', [16, 0, 12]), model('Tree', [-16, 0, 20]), model('Pine tree', [17, 0, -12]), model('Bench', [4.2, 0, -10], [0, -Math.PI / 2, 0]), model('Car', [1.2, 0, -14])] }) },
    Mission: { d: 'A short story: talk, grab a pistol, drive, clear the tower.', make: () => {
      const K = root.CharacterKit, pre = K ? K.PRESETS.map(x => x.s) : [];
      const ch = (i, extra = {}) => pre[i] ? { ...pre[i], pose: 'Stand', ...extra } : null;
      const N = (id, name, pos, ry, role, i, extra = {}, look = {}) => ({ ...P('NPC', pos, [.8, 1.8, .8], '#a3a2a5', 'Plastic', { name, rot: [0, ry, 0] }), id, role, health: role === 'Enemy' ? 60 : 100, weapon: 'None', skill: 'Normal', lines: [], char: ch(i, look), ...extra });
      const bandit = { name: 'Bandit', topColor: '#2a2b30', hat: 'Beanie', hatColor: '#1b1b1b', held: 'None' };
      return { title: 'The old tower', world: { sky: 'Sunset', time: 17.5, fog: .25 }, parts: [
        base('Grass', '#5d9b46', 260), spawn(),
        N('mara', 'Mara', [3, 0, 4], -2.4, 'Friendly', 0, { lines: ['Hey! Bandits took over the old tower.', 'Grab the pistol by the fence, then take my car down the road.'] }),
        { ...P('Pickup', [-5, 0, 5], [.8, .8, .8], '#a3a2a5'), id: 'pistol', name: 'Pistol', kind: 'Pistol' },
        model('Fence', [-5, 0, 7]),
        { ...P('Vehicle', [7, 0, -3], [2.2, 1.5, 4.4], '#d9411e'), id: 'car', name: 'Mara\'s car', kind: 'Car', top: 28 },
        model('Road', [0, 0, -14]), model('Road', [0, 0, -34]), model('Road', [0, 0, -54]),
        model('Tower', [12, 0, -66]),
        { ...P('Zone', [0, 2, -62], [36, 6, 26], '#34c759'), id: 'tower', name: 'Tower area' },
        N('b1', 'Bandit', [6, 0, -62], Math.PI, 'Enemy', 3, { weapon: 'Pistol', skill: 'Easy' }, bandit),
        N('b2', 'Bandit', [-6, 0, -66], Math.PI, 'Enemy', 1, { weapon: 'Pistol', skill: 'Easy' }, bandit),
        N('b3', 'Bandit boss', [14, 0, -60], Math.PI, 'Enemy', 3, { weapon: 'Rifle', skill: 'Normal', health: 120, lines: ['Who invited you?'] }, { ...bandit, name: 'Boss', topColor: '#7a1f1f' }),
        ...[[-3, -58], [-2, -59.2], [4, -57], [9, -63]].map(([x, z], i) => ({ ...P(i % 2 ? 'Cylinder' : 'Block', [x, i % 2 ? .55 : .5, z], i % 2 ? [.8, 1.1, .8] : [1, 1, 1], i % 2 ? '#c4281c' : '#a0703c', i % 2 ? 'Metal' : 'Planks', { name: i % 2 ? 'Barrel' : 'Crate' }), movable: true })),
        { ...P('Pickup', [-8, 0, -50], [.8, .8, .8], '#a3a2a5'), name: 'Health', kind: 'Health' },
        { ...P('Pickup', [8, 0, -50], [.8, .8, .8], '#a3a2a5'), name: 'Ammo', kind: 'Ammo' },
        model('Tree', [-14, 0, -30]), model('Pine tree', [15, 0, -22]), model('Rock', [-10, 0, -44])],
        story: { steps: [
          { goal: 'Talk to Mara (walk up and press E)', done: 'Talk', target: 'mara', say: [] },
          { goal: 'Pick up the pistol by the fence', done: 'Collect', target: 'pistol', say: [] },
          { goal: 'Get in Mara\'s car (press E next to it)', done: 'Drive', target: 'car', say: [{ who: 'Mara', text: 'Good. Now take the car. The tower is straight down the road.' }] },
          { goal: 'Drive to the old tower', done: 'Zone', target: 'tower', say: [] },
          { goal: 'Defeat the bandits', done: 'Defeat', target: 'all', say: [{ who: 'Bandit boss', text: 'Who invited you?' }] }],
          end: 'The tower is safe again. Nice work!' } };
    } },
    'Empty sky': { d: 'Nothing but a small platform. Build anywhere.', make: () => ({ title: 'Sky island', world: { sky: 'Day', time: 9, fog: 0 }, parts: [P('Block', [0, -.5, 0], [8, 1, 8], '#8f8f8f', 'Grid', { name: 'Platform' }), spawn()] }) },
  };

  /* ---------- 3D ---------- */
  function create(T) {
    const lin = c => new T.Color(c).convertSRGBToLinear();
    /* textures: grey patterns that the part colour tints; tileable */
    const texCache = {};
    function rng(seed) { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; }
    function canvas(draw, seed) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); draw(g, rng(seed)); return c; }
    const wrap = (fn, x, y, m = 40) => { for (const dx of [0, -256, 256]) for (const dy of [0, -256, 256]) if ((dx === 0 || Math.abs(x + dx - 128) < 128 + m) && (dy === 0 || Math.abs(y + dy - 128) < 128 + m)) fn(x + dx, y + dy); };
    const shade = v => `rgb(${v},${v},${v})`;
    const speckle = (g, r, n, lo, hi, size = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = shade(Math.round(lo + r() * (hi - lo))); g.fillRect(r() * 256, r() * 256, size, size); } };
    const DRAW = {
      Wood: (g, r) => { g.fillStyle = shade(222); g.fillRect(0, 0, 256, 256); for (let i = 0; i < 40; i++) { const y = r() * 256, a = 2 + r() * 6; g.strokeStyle = `rgba(80,60,40,${.08 + r() * .14})`; g.lineWidth = 1 + r() * 2; g.beginPath(); for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + Math.sin(x / 40 + i) * a); g.stroke(); } },
      Planks: (g, r) => { for (let i = 0; i < 4; i++) { g.fillStyle = shade(205 + Math.round(r() * 35)); g.fillRect(0, i * 64, 256, 64); for (let k = 0; k < 8; k++) { g.strokeStyle = `rgba(80,60,40,${.08 + r() * .1})`; g.beginPath(); const y = i * 64 + 6 + r() * 52; g.moveTo(0, y); g.bezierCurveTo(80, y + 3, 160, y - 3, 256, y); g.stroke(); } g.fillStyle = 'rgba(40,30,20,.45)'; g.fillRect(0, i * 64, 256, 3); g.fillRect(((i * 97) % 256), i * 64, 3, 64); } },
      Brick: (g, r) => { g.fillStyle = shade(238); g.fillRect(0, 0, 256, 256); for (let row = 0; row < 8; row++) for (let col = -1; col < 4; col++) { const x = col * 64 + (row % 2) * 32 + 3, y = row * 32 + 3; g.fillStyle = shade(170 + Math.round(r() * 50)); g.fillRect(x, y, 58, 26); } speckle(g, r, 900, 140, 230); },
      Concrete: (g, r) => { g.fillStyle = shade(220); g.fillRect(0, 0, 256, 256); speckle(g, r, 3500, 175, 250, 2); speckle(g, r, 200, 150, 190, 3); },
      Cobblestone: (g, r) => { g.fillStyle = shade(120); g.fillRect(0, 0, 256, 256); for (let i = 0; i < 46; i++) { const x = r() * 256, y = r() * 256, rx = 16 + r() * 14, ry = 12 + r() * 12, v = 175 + Math.round(r() * 60); wrap((X, Y) => { g.fillStyle = shade(v); g.beginPath(); g.ellipse(X, Y, rx, ry, r() * 3, 0, 7); g.fill(); }, x, y); } speckle(g, r, 600, 150, 230); },
      Slate: (g, r) => { for (let y = 0; y < 256; y += 4) { g.fillStyle = shade(190 + Math.round(r() * 50)); g.fillRect(0, y, 256, 4); } speckle(g, r, 900, 170, 240); },
      Marble: (g, r) => { g.fillStyle = shade(246); g.fillRect(0, 0, 256, 256); for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(110,110,110,${.12 + r() * .2})`; g.lineWidth = .6 + r() * 1.8; let x = r() * 256, y = 0; g.beginPath(); g.moveTo(x, y); while (y < 256) { x += (r() - .5) * 30; y += 10 + r() * 20; g.lineTo(x, y); } g.stroke(); } },
      Granite: (g, r) => { g.fillStyle = shade(215); g.fillRect(0, 0, 256, 256); speckle(g, r, 3000, 120, 255, 3); },
      Grass: (g, r) => { g.fillStyle = shade(212); g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const x = r() * 256, y = r() * 256; g.strokeStyle = shade(165 + Math.round(r() * 90)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 3, y - 3 - r() * 5); g.stroke(); } },
      Sand: (g, r) => { g.fillStyle = shade(228); g.fillRect(0, 0, 256, 256); speckle(g, r, 5000, 190, 255, 1.5); for (let i = 0; i < 8; i++) { g.strokeStyle = 'rgba(120,100,70,.08)'; g.lineWidth = 3; g.beginPath(); const y = i * 32 + r() * 10; for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + Math.sin(x / 20) * 3); g.stroke(); } },
      Dirt: (g, r) => { g.fillStyle = shade(205); g.fillRect(0, 0, 256, 256); for (let i = 0; i < 120; i++) { const x = r() * 256, y = r() * 256, s = 6 + r() * 18, v = 160 + Math.round(r() * 80); wrap((X, Y) => { g.fillStyle = `rgba(${v},${v},${v},.5)`; g.beginPath(); g.arc(X, Y, s, 0, 7); g.fill(); }, x, y); } speckle(g, r, 1500, 140, 240); },
      Tiles: (g, r) => { g.fillStyle = shade(170); g.fillRect(0, 0, 256, 256); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = shade(236 + Math.round(r() * 16)); g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); } },
      Shingles: (g, r) => { g.fillStyle = shade(120); g.fillRect(0, 0, 256, 256); for (let row = 0; row < 8; row++) for (let col = -1; col < 9; col++) { const x = col * 32 + (row % 2) * 16, y = row * 32; g.fillStyle = shade(180 + Math.round(r() * 60)); g.beginPath(); g.moveTo(x + 1, y); g.lineTo(x + 31, y); g.lineTo(x + 31, y + 26); g.quadraticCurveTo(x + 16, y + 34, x + 1, y + 26); g.fill(); } },
      Fabric: (g, r) => { g.fillStyle = shade(220); g.fillRect(0, 0, 256, 256); for (let i = 0; i < 256; i += 4) { g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(i, 0, 2, 256); g.fillRect(0, i, 256, 2); } speckle(g, r, 1200, 200, 250, 1); },
      Metal: (g, r) => { g.fillStyle = shade(225); g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .08})`; g.fillRect(0, y, 256, 1); } },
      'Diamond plate': (g, r) => { g.fillStyle = shade(205); g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const cx = x * 32 + (y % 2) * 16 + 8, cy = y * 32 + 16; g.save(); g.translate(cx, cy); g.rotate((x + y) % 2 ? .8 : -.8); g.fillStyle = shade(245); g.fillRect(-10, -2.5, 20, 5); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-10, 2.5, 20, 1.5); g.restore(); } },
      Ice: (g, r) => { g.fillStyle = shade(240); g.fillRect(0, 0, 256, 256); for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(255,255,255,${.4 + r() * .5})`; g.lineWidth = .8; let x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - .5) * 60; y += (r() - .5) * 60; g.lineTo(x, y); } g.stroke(); } },
      Water: (g, r) => { g.fillStyle = shade(215); g.fillRect(0, 0, 256, 256); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(255,255,255,${.15 + r() * .25})`; g.lineWidth = 1.5; const y = r() * 256, x0 = r() * 256; g.beginPath(); for (let x = 0; x < 70; x += 6) g.lineTo((x0 + x) % 256, y + Math.sin(x / 10) * 3); g.stroke(); } },
      Grid: (g) => { g.fillStyle = shade(232); g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(0,0,0,.16)'; for (let i = 0; i < 256; i += 64) { g.fillRect(i, 0, 2, 256); g.fillRect(0, i, 256, 2); } },
    };
    function tex(name) {
      if (texCache[name]) return texCache[name];
      const t = new T.CanvasTexture(canvas(DRAW[name], 9 + MAT_LIST.indexOf(name)));
      t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4;
      return texCache[name] = t;
    }
    /* one material per look, shared */
    const matCache = new Map();
    function material(mat, color, transp) {
      const key = mat + color + transp;
      if (matCache.has(key)) return matCache.get(key);
      const M = MATS[mat] || MATS.Plastic, opacity = (M.o ?? 1) * (1 - transp);
      const m = new T.MeshStandardMaterial({ color: lin(color), roughness: M.r, metalness: M.m || 0, map: DRAW[mat] ? tex(mat) : null, transparent: opacity < .999, opacity, depthWrite: opacity > .6 });
      if (mat === 'Neon') { m.emissive = lin(color); m.emissiveIntensity = 1.3; }
      if (opacity < .999) m.side = T.DoubleSide;
      matCache.set(key, m); return m;
    }
    /* shapes are 1x1x1 at the centre; flat-shaded prisms are built from triangles */
    function fromTris(tris) {
      const pos = []; const c = new T.Vector3(); let k = 0;
      for (const t of tris) for (const v of t) { c.add(new T.Vector3(...v)); k++; }
      c.divideScalar(k);
      const a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), nrm = new T.Vector3(), mid = new T.Vector3();
      for (const t of tris) {
        a.set(...t[0]); b.set(...t[1]); d.set(...t[2]);
        nrm.subVectors(b, a).cross(new T.Vector3().subVectors(d, a));
        mid.copy(a).add(b).add(d).divideScalar(3).sub(c);
        const tt = nrm.dot(mid) < 0 ? [t[0], t[2], t[1]] : t;
        for (const v of tt) pos.push(...v);
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
    }
    const A = [-.5, -.5, .5], B = [.5, -.5, .5], C = [.5, -.5, -.5], D = [-.5, -.5, -.5], E = [-.5, .5, -.5], F = [.5, .5, -.5];
    const unit = {};
    function unitGeo(shape) {
      if (unit[shape]) return unit[shape];
      let g;
      switch (shape) {
        case 'Wedge': g = fromTris([[A, B, C], [A, C, D], [D, C, F], [D, F, E], [A, D, E], [B, F, C], [A, E, F], [A, F, B]]); break;
        case 'Corner': g = fromTris([[A, B, C], [A, C, D], [D, C, E], [A, D, E], [C, B, E], [B, A, E]]); break;
        case 'Cylinder': g = new T.CylinderGeometry(.5, .5, 1, 28); break;
        case 'Ball': g = new T.SphereGeometry(.5, 28, 18); break;
        case 'Cone': g = new T.ConeGeometry(.5, 1, 28); break;
        case 'Ring': g = new T.TorusGeometry(.4, .1, 12, 36); break;
        case 'Light': g = new T.SphereGeometry(.5, 16, 12); break;
        default: g = new T.BoxGeometry(1, 1, 1);
      }
      return unit[shape] = g.index ? g.toNonIndexed() : g;
    }
    /* box-projected texture coordinates in metres, so textures keep their size on any part */
    function boxUV(g, tile) {
      const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), nm = new T.Vector3();
      for (let i = 0; i < p.count; i += 3) {
        a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
        nm.subVectors(b, a).cross(c.clone().sub(a)); const ax = Math.abs(nm.x), ay = Math.abs(nm.y), az = Math.abs(nm.z);
        for (let k = 0; k < 3; k++) { const v = k === 0 ? a : k === 1 ? b : c; let u, w;
          if (ax >= ay && ax >= az) { u = v.z; w = v.y; } else if (ay >= az) { u = v.x; w = v.z; } else { u = v.x; w = v.y; }
          uv[(i + k) * 2] = u / tile; uv[(i + k) * 2 + 1] = w / tile; }
      }
      g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    }
    const geoCache = new Map();
    function geometry(shape, size, tile) {
      const key = shape + '|' + size.join(',') + '|' + tile;
      if (geoCache.has(key)) return geoCache.get(key);
      if (geoCache.size > 3000) { for (const g of geoCache.values()) g.dispose(); geoCache.clear(); }
      const g = unitGeo(shape).clone(); g.scale(size[0], size[1], size[2]); boxUV(g, tile); g.computeBoundingSphere(); g.computeBoundingBox();
      geoCache.set(key, g); return g;
    }
    function labelTex(text, bg, fg, w = 512, h = 256) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      let fs = 150; g.font = `700 ${fs}px system-ui, sans-serif`;
      while (g.measureText(text).width > w * .9 && fs > 20) { fs -= 6; g.font = `700 ${fs}px system-ui, sans-serif`; }
      g.fillText(text, w / 2, h / 2 + 4);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
    }
    const lum = hexc => { const v = parseInt(hexc.slice(1), 16); return ((v >> 16) * .299 + ((v >> 8) & 255) * .587 + (v & 255) * .114) / 255; };
    let spawnTex = null;
    /* game piece visuals */
    let ck = null;
    const box = (w, h, d, color, mat = 'Smooth', x = 0, y = 0, z = 0) => { const m = new T.Mesh(geometry('Block', [w, h, d], 2), material(mat, color, 0)); m.position.set(x, y, z); m.castShadow = true; return m; };
    function gun(kind) {
      const g = new T.Group(), dark = '#2a2b30';
      if (kind === 'Rifle') { g.add(box(.07, .1, .62, dark, 'Metal', 0, 0, .18), box(.06, .16, .07, dark, 'Plastic', 0, -.1, .02), box(.07, .09, .2, '#6b4528', 'Wood', 0, -.02, -.18)); }
      else if (kind === 'Shotgun') { g.add(box(.08, .09, .6, dark, 'Metal', 0, 0, .18), box(.07, .07, .3, '#6b4528', 'Wood', 0, -.05, .2), box(.07, .1, .22, '#6b4528', 'Wood', 0, -.03, -.16)); }
      else { g.add(box(.06, .08, .26, dark, 'Metal', 0, 0, .08), box(.05, .14, .06, dark, 'Plastic', 0, -.08, -.02)); }
      g.userData.muzzle = kind === 'Pistol' ? .22 : .5; return g;
    }
    function npc(p, opts) {
      const o = new T.Group(), K = root.CharacterKit;
      if (K && p.char) {
        ck = ck || K.create(T);
        const c = ck.build({ ...p.char, held: p.weapon !== 'None' ? 'None' : p.char.held, pose: 'Stand' });
        o.add(c.fig); o.userData.figure = c;
        if (p.weapon !== 'None') { const g = gun(p.weapon); g.rotation.x = Math.PI / 2; g.position.set(0, -.05, .02); c.rig.rE.end.add(g); o.userData.gun = g; }
      } else { const b = box(.6, 1.7, .4, '#a3a2a5', 'Plastic', 0, .85, 0); o.add(b); }
      const hit = new T.Mesh(geometry('Block', [.7, 1.8, .6], 2), new T.MeshBasicMaterial()); hit.position.y = .9; hit.visible = false; hit.userData.hitbox = true; o.add(hit); o.userData.hitbox = hit;
      if (opts.editor) { const ring = new T.Mesh(new T.RingGeometry(.45, .55, 32), new T.MeshBasicMaterial({ color: p.role === 'Enemy' ? 0xd9411e : 0x1f7ae0, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = .02; ring.userData.decor = true; o.add(ring); }
      return o;
    }
    function vehicle(p) {
      const o = new T.Group(), [w, h, l] = p.size, col = p.color, truck = p.kind === 'Truck', kart = p.kind === 'Kart';
      const wr = kart ? .25 : truck ? .55 : .4, wy = wr;
      const body = box(w, h * (kart ? .35 : .4), l, col, 'Smooth', 0, wy + h * .22, 0); o.add(body);
      if (kart) { o.add(box(w * .5, .4, .5, '#222222', 'Fabric', 0, wy + .45, -.3)); o.add(box(w * .7, .08, .08, '#333333', 'Metal', 0, wy + .55, .35)); }
      else if (truck) { o.add(box(w, h * .5, l * .32, col, 'Smooth', 0, wy + h * .62, l * .3)); o.add(box(w * .96, h * .3, .05, '#bfe3f2', 'Glass', 0, wy + h * .68, l * .46 + .01)); o.add(box(w, h * .3, l * .6, '#6b6b6b', 'Diamond plate', 0, wy + h * .45, -l * .18)); }
      else { o.add(box(w * .9, h * .4, l * .5, col, 'Smooth', 0, wy + h * .6, -l * .05)); o.add(box(w * .85, h * .32, .05, '#bfe3f2', 'Glass', 0, wy + h * .6, l * .2 + .01)); }
      if (!kart) for (const x of [-w * .3, w * .3]) o.add(box(.35, .15, .05, '#fff6d0', 'Neon', x, wy + h * .25, l / 2 + .01));
      const wheels = [];
      for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
        const wh = new T.Group(); wh.position.set(x * (w / 2 - (kart ? .05 : .1)), wy, z * l * .33);
        const tyre = new T.Mesh(geometry('Cylinder', [wr * 2, wr * .9, wr * 2], 1), material('Plastic', '#1d1d1d', 0)); tyre.rotation.z = Math.PI / 2; tyre.castShadow = true; wh.add(tyre);
        o.add(wh); wheels.push(wh);
      }
      o.userData.wheels = wheels; o.userData.wheelR = wr;
      return o;
    }
    function pickup(p) {
      const o = new T.Group(), item = new T.Group(); o.add(item);
      if (['Pistol', 'Rifle', 'Shotgun'].includes(p.kind)) { const g = gun(p.kind); g.scale.setScalar(1.6); g.rotation.y = Math.PI / 2; item.add(g); }
      else if (p.kind === 'Health') { item.add(box(.5, .5, .5, '#f2f2f2', 'Smooth')); item.add(box(.52, .14, .3, '#ff3b30', 'Neon'), box(.3, .14, .52, '#ff3b30', 'Neon')); item.children.slice(1).forEach(m => m.position.y = .26); item.add(box(.14, .3, .52, '#ff3b30', 'Neon', .26, 0, 0)); }
      else if (p.kind === 'Ammo') { item.add(box(.55, .35, .35, '#56613a', 'Metal')); item.add(box(.4, .05, .2, '#f2c230', 'Plastic', 0, .2, 0)); }
      else if (p.kind === 'Coin') { const c = new T.Mesh(geometry('Cylinder', [.5, .08, .5], 1), material('Metal', '#f2c230', 0)); c.rotation.x = Math.PI / 2; item.add(c); }
      else { const r = new T.Mesh(geometry('Ring', [.35, .35, .1], 1), material('Metal', '#f2c230', 0)); r.position.y = .15; item.add(r, box(.06, .4, .06, '#f2c230', 'Metal', 0, -.15, 0), box(.14, .06, .06, '#f2c230', 'Metal', .07, -.3, 0)); }
      item.position.y = .6; o.userData.item = item;
      const glow = new T.Mesh(new T.RingGeometry(.3, .42, 32), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, side: T.DoubleSide, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = .03; o.add(glow);
      return o;
    }
    function buildPart(p, opts = {}) {
      let o;
      if (p.shape === 'Group') { o = new T.Group(); for (const c of p.children) o.add(buildPart(c, opts)); }
      else if (p.shape === 'NPC') o = npc(p, opts);
      else if (p.shape === 'Vehicle') o = vehicle(p);
      else if (p.shape === 'Pickup') o = pickup(p);
      else if (p.shape === 'Zone') {
        o = new T.Mesh(geometry('Block', p.size, 2), new T.MeshBasicMaterial({ color: 0x34c759, transparent: true, opacity: .18, depthWrite: false }));
        const edge = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(...p.size)), new T.LineBasicMaterial({ color: 0x1e8e3e }));
        edge.userData.decor = true; o.add(edge); o.visible = !!opts.editor;
      }
      else if (p.shape === 'Light') {
        o = new T.Group();
        const bulb = new T.Mesh(geometry('Light', [.4, .4, .4], 1), new T.MeshBasicMaterial({ color: lin(p.color) }));
        bulb.visible = !!opts.editor; o.add(bulb);
        if (!opts.noLights) { const l = new T.PointLight(lin(p.color), p.bright, p.range, 1.6); o.add(l); }
      } else {
        const M = MATS[p.mat] || MATS.Plastic;
        o = new T.Mesh(geometry(p.shape, p.size, M.tile || 2), material(p.mat, p.color, p.transp));
        const solid = (M.o ?? 1) * (1 - p.transp) > .6;
        o.castShadow = solid; o.receiveShadow = true;
        if (p.shape === 'Sign') {
          const dark = lum(p.color) < .5, face = new T.Mesh(new T.PlaneGeometry(p.size[0] * .94, p.size[1] * .86), new T.MeshBasicMaterial({ map: labelTex(p.text || ' ', null, dark ? '#ffffff' : '#141414'), transparent: true }));
          face.position.z = p.size[2] / 2 + .005; face.userData.decor = true; o.add(face);
        }
        if (p.shape === 'Spawn') {
          spawnTex = spawnTex || labelTex('SPAWN', null, '#ffffff', 512, 512);
          const top = new T.Mesh(new T.PlaneGeometry(p.size[0] * .8, p.size[2] * .8), new T.MeshBasicMaterial({ map: spawnTex, transparent: true, opacity: .85 }));
          top.rotation.x = -Math.PI / 2; top.position.y = p.size[1] / 2 + .005; top.userData.decor = true; o.add(top);
        }
      }
      o.position.set(...p.pos); o.rotation.set(...p.rot);
      o.userData.part = p;
      if (p.hidden && opts.editor) o.visible = false;
      return o;
    }
    function lighting(world) {
      const S = SKIES[world.sky] || SKIES.Day, a = (world.time - 6) / 12 * Math.PI, up = Math.sin(a);
      const sun = [Math.cos(a) * 30, Math.max(.25, up) * 40 + 6, 18];
      const k = world.sky === 'Night' || world.sky === 'Space' ? 1 : .45 + .55 * Math.max(0, up);
      const far = 420 - 380 * world.fog;
      return { sky: [S.top, S.bottom], fog: world.fog > 0 ? [S.fog, far * .2, far] : null, hemi: [S.hemi[0], S.hemi[1], S.hemi[2] * world.bright], key: [S.key[0], S.key[1] * k * world.bright], fill: [S.fill[0], S.fill[1] * world.bright], sun, shadows: world.shadows };
    }
    function skyTexture(a, b) {
      const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
    }
    /* fill a group with a map; returns lighting in the same form as SceneSets builders */
    function buildMap(map, group, opts = {}) {
      let lights = 0;
      const o2 = { ...opts, get noLights() { return opts.noLights || lights++ >= 12; } };
      for (const p of map.parts) group.add(buildPart(p, o2));
      return lighting(map.world);
    }
    function dispose(group) { group.traverse(o => { if (o.userData.decor && o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); o.geometry.dispose(); } }); }
    /* motion for play mode: call with the object and seconds since play started */
    function animate(o, t) {
      const p = o.userData.part; if (!p || !p.motion || p.motion === 'None') return;
      const b = o.userData.base || (o.userData.base = { pos: o.position.clone(), rot: o.rotation.clone() }), s = p.speed || 1;
      if (p.motion === 'Spin') o.rotation.y = b.rot.y + t * s * 1.6;
      if (p.motion === 'Bob') o.position.y = b.pos.y + Math.sin(t * s * 1.6) * 1.5;
      if (p.motion === 'Slide') { const d = Math.sin(t * s * 1.2) * 4; o.position.set(b.pos.x + Math.cos(b.rot.y) * d, b.pos.y, b.pos.z - Math.sin(b.rot.y) * d); }
    }
    const swatches = {};
    const swatch = m => DRAW[m] ? (swatches[m] = swatches[m] || tex(m).image.toDataURL('image/png')) : '';
    return { gun, buildPart, buildMap, lighting, skyTexture, material, geometry, animate, dispose, lin, swatch };
  }

  root.MapKit = { GAME_SHAPES, ROLES, WEAPONS, SKILLS, PICKUPS, VEHICLES, STEP_DONE, STEP_HELP, NOT_MOVABLE, cleanStory, SHAPES, SHAPE_NAMES, SHAPE_SIZE, MATS, MAT_LIST, EFFECTS, EFFECT_HELP, MOTIONS, SKIES, MODELS, MODEL_GROUPS, TEMPLATES, LIMIT, clean, count, model, uid, create };
})(typeof window !== 'undefined' ? window : globalThis);
