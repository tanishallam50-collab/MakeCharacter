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
  const SHAPE_NAMES = { Block: 'Block', Wedge: 'Ramp', Corner: 'Corner ramp', Cylinder: 'Cylinder', Ball: 'Ball', Cone: 'Cone', Ring: 'Ring', Sign: 'Sign', Light: 'Light', Spawn: 'Spawn point', Group: 'Model', Asset: 'Imported model' };
  const SHAPE_SIZE = { Block: [4, 1, 2], Wedge: [4, 2, 4], Corner: [4, 2, 4], Cylinder: [2, 2, 2], Ball: [2, 2, 2], Cone: [2, 3, 2], Ring: [3, 3, .6], Sign: [4, 2, .3], Light: [.5, .5, .5], Spawn: [4, .4, 4], Asset: [2, 2, 2] };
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
  const LIMIT = 55000;
  /* game pieces */
  const GAME_SHAPES = ['NPC', 'Vehicle', 'Pickup', 'Zone'];
  Object.assign(SHAPE_NAMES, { NPC: 'Character', Vehicle: 'Car', Pickup: 'Pickup', Zone: 'Zone' });
  Object.assign(SHAPE_SIZE, { NPC: [.8, 1.8, .8], Vehicle: [2.2, 1.5, 4.4], Pickup: [.8, .8, .8], Zone: [6, 4, 6] });
  /* joints a character can be posed by, as in the Animator (lA, lE, lL, lK are the character's own right side) */
  const NPC_JOINTS = ['waist', 'head', 'lA', 'lE', 'rA', 'rE', 'lL', 'lK', 'rL', 'rK'];
  const ROLES = ['Friendly', 'Enemy'], WEAPONS = ['None', 'Pistol', 'Rifle', 'Shotgun'], SKILLS = ['Easy', 'Normal', 'Hard'];
  const PICKUPS = ['Pistol', 'Rifle', 'Shotgun', 'Health', 'Ammo', 'Coin', 'Key'];
  const VEHICLES = { Car: { size: [2.2, 1.5, 4.4], top: 28 }, Truck: { size: [2.7, 2.5, 6.2], top: 22 }, Kart: { size: [1.5, .9, 2.4], top: 24 } };
  const STEP_DONE = ['None', 'Zone', 'Talk', 'Defeat', 'Drive', 'Collect', 'Wait'];
  const STEP_HELP = { None: 'Goes straight on to the next step after the dialogue.', Zone: 'The player walks or drives into a zone.', Talk: 'The player talks to a character (E).', Defeat: 'The player defeats an enemy, or all enemies.', Drive: 'The player gets into a car.', Collect: 'The player picks up a pickup.', Wait: 'A number of seconds goes by.' };
  const NOT_MOVABLE = ['Light', 'Spawn', 'Zone', 'NPC', 'Vehicle', 'Pickup', 'Ring', 'Asset'];
  function cleanStory(o) {
    const s = o && typeof o === 'object' ? o : {};
    const steps = (Array.isArray(s.steps) ? s.steps : []).slice(0, 40).map(t => {
      t = t && typeof t === 'object' ? t : {};
      const cut = str(t.cutscene, 24).replace(/[^\w-]/g, '');
      return { ...(cut ? { cutscene: cut } : {}), goal: str(t.goal, 90).trim(), done: STEP_DONE.includes(t.done) ? t.done : 'None', target: str(t.target, 24).replace(/[^\w-]/g, ''), secs: +num(t.secs, 1, 300, 5).toFixed(1),
        say: (Array.isArray(t.say) ? t.say : []).slice(0, 12).map(l => ({ who: str(l && l.who, 30).trim(), text: str(l && l.text, 180).trim() })).filter(l => l.text) };
    });
    return { steps, end: str(s.end, 160).trim() };
  }

  /* ---------- imported models (.glb) ----------
     A part {shape:'Asset', asset:'<id>', size} shows the model with that id, stretched to fill size.
     map.assets = [{id, name, data}] carries the files (data is a data: URL of the .glb), so a map file is
     complete on its own. Editors keep the files in this browser (IndexedDB) and save maps without data. */
  const ASSET_ID = /^[a-f0-9]{16}$/, ASSET_DATA = /^data:model\/gltf-binary;base64,[A-Za-z0-9+/=]+$/;
  const ASSET_MAX = 20 * 1024 * 1024, ASSETS_PER_MAP = 30;
  const assetMem = {};
  const assetIds = parts => { const out = new Set(); (function walk(l) { for (const p of l) { if (p.shape === 'Asset') out.add(p.asset); if (p.children) walk(p.children); } })(parts); return out; };
  function cleanAssets(list, parts) {
    const used = assetIds(parts), out = [], seen = new Set();
    for (const a of Array.isArray(list) ? list : []) {
      if (!a || !ASSET_ID.test(a.id) || seen.has(a.id) || !used.has(a.id) || out.length >= ASSETS_PER_MAP) continue;
      seen.add(a.id);
      const x = { id: a.id, name: str(a.name, 60).trim() || 'Model' };
      if (typeof a.data === 'string' && a.data.length <= ASSET_MAX * 1.37 && ASSET_DATA.test(a.data)) { x.data = a.data; if (!assetMem[a.id]) assetMem[a.id] = { name: x.name, data: a.data }; }
      out.push(x);
    }
    for (const id of used) if (!seen.has(id)) out.push({ id, name: 'Model' });
    return out;
  }
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((res, rej) => { if (typeof indexedDB === 'undefined') return rej(new Error('No storage')); const r = indexedDB.open('makecharacter-models', 1); r.onupgradeneeded = () => r.result.createObjectStore('models'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const dbDo = (mode, fn) => db().then(d => new Promise((res, rej) => { const q = fn(d.transaction('models', mode).objectStore('models')); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }));
  /* a map without the fields that are at their defaults (MapKit.clean puts them back), for smaller saves */
  function compact(map) {
    const strip = p => { const q = { ...p }; if (q.transp === 0) delete q.transp; if (q.effect === 'None') delete q.effect; if (q.motion === 'None') delete q.motion; if (q.speed === 1) delete q.speed;
      if (q.mat === 'Plastic') delete q.mat; if (Array.isArray(q.rot) && q.rot.every(v => v === 0)) delete q.rot; if (q.children) q.children = q.children.map(strip); return q; };
    return { ...map, parts: (map.parts || []).map(strip) };
  }
  /* larger saves than localStorage allows, in the same browser database as the models */
  const Store = { put: (k, v) => dbDo('readwrite', s => s.put(v, 'store:' + k)), get: k => dbDo('readonly', s => s.get('store:' + k)).catch(() => null), remove: k => dbDo('readwrite', s => s.delete('store:' + k)).catch(() => null) };
  const Assets = {
    ID: ASSET_ID, MAX: ASSET_MAX,
    /* keep a model in memory and in this browser */
    async add(id, name, data) { if (!ASSET_ID.test(id) || !ASSET_DATA.test(data)) throw new Error("That isn't a .glb model."); assetMem[id] = { name, data }; try { await dbDo('readwrite', s => s.put({ name, data }, id)); } catch (e) { } },
    async get(id) { if (assetMem[id]) return assetMem[id]; try { const r = await dbDo('readonly', s => s.get(id)); if (r) assetMem[id] = r; return r || null; } catch (e) { return null; } },
    data: id => assetMem[id] ? assetMem[id].data : null,
    /* store every model a (checked) map carries, so maps saved without data still open here */
    async keep(map) { for (const a of map.assets || []) if (a.data) await Assets.add(a.id, a.name, a.data); },
    /* the map with the .glb data put back in, for downloads and publishing; missing models are left out */
    async inline(map) { const m = JSON.parse(JSON.stringify(map)); const list = []; for (const a of m.assets || []) { const r = await Assets.get(a.id); if (r) list.push({ id: a.id, name: a.name, data: r.data }); } if (list.length) m.assets = list; else delete m.assets; return m; },
    /* the map without data, for saving in the browser */
    strip(map) { const m = { ...map }; if (m.assets) m.assets = m.assets.map(a => ({ id: a.id, name: a.name })); return m; },
    async idOf(bytes) { const h = await crypto.subtle.digest('SHA-256', bytes); return [...new Uint8Array(h)].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join(''); }
  };

  /* ---------- checking ---------- */
  let n = 0; const uid = () => 'p' + Date.now().toString(36) + (n++).toString(36);
  const num = (v, lo, hi, d) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
  const v3 = (v, lo, hi, d) => Array.isArray(v) && v.length === 3 ? v.map((x, i) => +num(x, lo, hi, d[i]).toFixed(3)) : [...d];
  const str = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩]/g, ' ').slice(0, max) : '';
  const hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null;
  function cleanPart(o, depth, count) {
    if (!o || typeof o !== 'object' || count.n >= LIMIT) return null;
    const shape = o.shape === 'Group' ? 'Group' : SHAPES.includes(o.shape) || GAME_SHAPES.includes(o.shape) || o.shape === 'Asset' && ASSET_ID.test(o.asset) ? o.shape : null;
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
      /* a custom standing pose: joint rotations in radians */
      if (o.pose && typeof o.pose === 'object') { const ps = {}; for (const j of NPC_JOINTS) if (Array.isArray(o.pose[j])) ps[j] = v3(o.pose[j], -3.2, 3.2, [0, 0, 0]); if (Object.keys(ps).length) p.pose = ps; }
    }
    if (shape === 'Vehicle') { p.kind = VEHICLES[o.kind] ? o.kind : 'Car'; p.size = [...VEHICLES[p.kind].size]; p.top = Math.round(num(o.top, 8, 60, VEHICLES[p.kind].top)); }
    if (shape === 'Pickup') { p.kind = PICKUPS.includes(o.kind) ? o.kind : 'Health'; p.size = [...SHAPE_SIZE.Pickup]; }
    if (shape === 'Zone') { p.collide = false; }
    if (shape === 'Asset') p.asset = o.asset;
    return p;
  }
  /* animations made in the Animator for this map; the Animator checks them fully when it opens one */
  function cleanAnimations(list) {
    return (Array.isArray(list) ? list : []).slice(0, 30).map(a => {
      if (!a || typeof a !== 'object' || !a.project || typeof a.project !== 'object' || !Array.isArray(a.project.cast)) return null;
      const pj = { ...a.project }; delete pj.map; pj.set = 'Custom';
      let js; try { js = JSON.stringify(pj); } catch (e) { return null; }
      if (js.length > 250000) return null;
      return { id: str(a.id, 24).replace(/[^\w-]/g, '') || uid(), title: str(a.title, 60).trim() || 'Animation', project: JSON.parse(js) };
    }).filter(Boolean);
  }
  function clean(o) {
    if (!o || typeof o !== 'object' || !Array.isArray(o.parts)) throw new Error('This is not a map file.');
    const count = { n: 0 }, w = o.world && typeof o.world === 'object' ? o.world : {};
    const map = { v: 1, title: str(o.title, 60).trim() || 'My map',
      world: { sky: SKIES[w.sky] ? w.sky : 'Day', time: +num(w.time, 0, 24, 14).toFixed(2), fog: +num(w.fog, 0, 1, .15).toFixed(2), shadows: w.shadows !== false, bright: +num(w.bright, .2, 2, 1).toFixed(2) },
      parts: o.parts.map(p => cleanPart(p, 0, count)).filter(Boolean), story: cleanStory(o.story), animations: cleanAnimations(o.animations) };
    const assets = cleanAssets(o.assets, map.parts); if (assets.length) map.assets = assets;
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
    /* faces +z. Each door is a group whose centre is its hinge, so rotating the group swings the door open */
    'Police car': () => {
      const K = '#1d1f22', W = '#f2f2f2', NC = { collide: false };
      const door = (name, side, hz, len, sign) => G(name, [
        P('Block', [0, .85, -len / 2], [.08, .6, len], W, 'Smooth', { name: 'Panel' }),
        P('Block', [0, 1.38, -len / 2], [.05, .45, len * .92], '#9fb4c2', 'Glass', { name: 'Window', collide: false }),
        P('Block', [side * .05, 1.02, -len + .18], [.04, .05, .18], K, 'Metal', { name: 'Handle', collide: false }),
        ...(sign ? [P('Sign', [side * .045, .85, -len / 2], [.95, .26, .02], W, 'Smooth', { name: 'Police sign', text: 'POLICE', rot: [0, side * Math.PI / 2, 0], collide: false })] : [])
      ], [side * .99, 0, hz]);
      return [
        P('Block', [0, .55, 0], [2, .4, 4.6], K, 'Smooth', { name: 'Chassis' }),
        P('Block', [0, .9, 1.65], [2, .4, 1.3], K, 'Smooth', { name: 'Hood' }),
        P('Block', [0, .9, -1.75], [2, .4, 1.1], K, 'Smooth', { name: 'Trunk' }),
        P('Block', [0, .77, -.1], [1.9, .06, 2.4], '#3a3c40', 'Fabric', { name: 'Floor' }),
        P('Block', [0, 1.38, 1.13], [1.88, .55, .05], '#9fb4c2', 'Glass', { name: 'Windscreen', rot: [-.55, 0, 0], collide: false }),
        P('Block', [0, 1.38, -1.33], [1.88, .55, .05], '#9fb4c2', 'Glass', { name: 'Rear window', rot: [.55, 0, 0], collide: false }),
        P('Block', [0, 1.64, -.1], [1.92, .08, 2.2], W, 'Smooth', { name: 'Roof' }),
        ...[[1, -1], [1, 1], [-1, -1], [-1, 1]].map(([zz, x]) => P('Block', [x * .97, 1.38, zz > 0 ? .98 : -1.18], [.07, .5, .08], K, 'Smooth', { name: 'Pillar' })),
        P('Block', [.97, 1.38, -.09], [.07, .5, .08], K, 'Smooth', { name: 'Pillar' }), P('Block', [-.97, 1.38, -.09], [.07, .5, .08], K, 'Smooth', { name: 'Pillar' }),
        P('Block', [0, 1.73, -.1], [1.4, .1, .32], '#2a2b30', 'Metal', { name: 'Light bar' }),
        P('Block', [.37, 1.81, -.1], [.62, .1, .28], '#ff2a2a', 'Neon', { name: 'Red light', collide: false }),
        P('Block', [-.37, 1.81, -.1], [.62, .1, .28], '#2a6bff', 'Neon', { name: 'Blue light', collide: false }),
        door('Driver door', 1, 1.0, 1.08, true), door('Passenger door', -1, 1.0, 1.08, true),
        door('Rear left door', 1, -.12, 1.05, false), door('Rear right door', -1, -.12, 1.05, false),
        ...[[1, 1.5], [-1, 1.5], [1, -1.5], [-1, -1.5]].flatMap(([x, z]) => [P('Cylinder', [x * .93, .38, z], [.76, .28, .76], '#161616', 'Plastic', { name: 'Wheel', rot: [0, 0, Math.PI / 2] }), P('Cylinder', [x * 1.02, .38, z], [.42, .12, .42], '#b8bcc2', 'Metal', { name: 'Hubcap', rot: [0, 0, Math.PI / 2], collide: false })]),
        P('Block', [-.62, .85, 2.31], [.42, .16, .04], '#fff6d0', 'Neon', { name: 'Headlight', collide: false }), P('Block', [.62, .85, 2.31], [.42, .16, .04], '#fff6d0', 'Neon', { name: 'Headlight', collide: false }),
        P('Block', [-.66, .88, -2.31], [.36, .14, .04], '#d61f1f', 'Neon', { name: 'Tail light', collide: false }), P('Block', [.66, .88, -2.31], [.36, .14, .04], '#d61f1f', 'Neon', { name: 'Tail light', collide: false }),
        P('Block', [0, .58, 2.42], [1.4, .32, .1], K, 'Metal', { name: 'Push bar' }),
        G('Interior', [
          ...[.45, -.45].flatMap(x => [P('Block', [x, .95, .3], [.58, .16, .6], '#2a2b30', 'Fabric', { name: 'Seat', ...NC }), P('Block', [x, 1.27, -.02], [.58, .6, .12], '#2a2b30', 'Fabric', { name: 'Seat back', rot: [-.15, 0, 0], ...NC })]),
          P('Block', [0, .95, -.78], [1.6, .16, .55], '#2a2b30', 'Fabric', { name: 'Back seat', ...NC }),
          P('Block', [0, 1.25, -1.08], [1.6, .58, .12], '#2a2b30', 'Fabric', { name: 'Back seat back', rot: [-.12, 0, 0], ...NC }),
          P('Block', [0, 1.1, .86], [1.84, .22, .36], '#26282c', 'Plastic', { name: 'Dashboard', ...NC }),
          P('Ring', [.45, 1.25, .64], [.36, .36, .05], '#161616', 'Plastic', { name: 'Steering wheel', rot: [-.45, 0, 0], ...NC }),
          P('Block', [0, .95, .3], [.2, .2, .62], '#26282c', 'Plastic', { name: 'Console', ...NC }),
          P('Block', [0, 1.3, -.32], [1.7, .55, .03], '#8c9196', 'Glass', { name: 'Partition', ...NC })
        ])
      ];
    },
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
  /* ---------- interior furniture (front faces +z, origin on the floor) ---------- */
  const WOOD = '#a0703c', DARKWOOD = '#6b4528', CREAM = '#e9e3d6', WHITE = '#f2f2f2';
  const legs4 = (w, d, h, c = DARKWOOD, t = .06) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => P('Block', [x * (w / 2 - t), h / 2, z * (d / 2 - t)], [t, h, t], c, 'Wood', { name: 'Leg' }));
  Object.assign(MODELS, {
    Sofa: () => [P('Block', [0, .3, .05], [2.2, .4, .85], '#4a6cff', 'Fabric', { name: 'Seat' }), P('Block', [0, .72, -.34], [2.2, .65, .22], '#4a6cff', 'Fabric', { name: 'Back' }),
      P('Block', [-1.0, .48, .05], [.22, .55, .85], '#4a6cff', 'Fabric', { name: 'Arm' }), P('Block', [1.0, .48, .05], [.22, .55, .85], '#4a6cff', 'Fabric', { name: 'Arm' }),
      P('Block', [-.45, .56, .08], [.85, .12, .62], '#6b86ff', 'Fabric', { name: 'Cushion' }), P('Block', [.45, .56, .08], [.85, .12, .62], '#6b86ff', 'Fabric', { name: 'Cushion' })],
    Armchair: () => [P('Block', [0, .3, .05], [.95, .4, .85], '#d9737a', 'Fabric', { name: 'Seat' }), P('Block', [0, .72, -.34], [.95, .65, .22], '#d9737a', 'Fabric', { name: 'Back' }),
      P('Block', [-.42, .48, .05], [.16, .5, .85], '#d9737a', 'Fabric', { name: 'Arm' }), P('Block', [.42, .48, .05], [.16, .5, .85], '#d9737a', 'Fabric', { name: 'Arm' })],
    'Coffee table': () => [P('Block', [0, .42, 0], [1.2, .06, .6], WOOD, 'Wood', { name: 'Top' }), ...legs4(1.2, .6, .4)],
    Rug: () => [P('Cylinder', [0, .012, 0], [2.6, .02, 1.8], '#d9737a', 'Fabric', { name: 'Rug', collide: false })],
    'Floor lamp': () => [P('Cylinder', [0, .02, 0], [.35, .04, .35], '#2a2d38', 'Metal', { name: 'Base' }), P('Cylinder', [0, .82, 0], [.04, 1.6, .04], '#2a2d38', 'Metal', { name: 'Pole' }),
      P('Cone', [0, 1.78, 0], [.55, .4, .55], '#fff2c4', 'Neon', { name: 'Shade', collide: false }), P('Light', [0, 1.55, 0], [.5, .5, .5], '#ffd9a0', 'Neon', { bright: 1.2, range: 8 })],
    TV: () => [P('Block', [0, .25, 0], [1.6, .5, .45], DARKWOOD, 'Wood', { name: 'Stand' }), P('Block', [0, .98, -.05], [1.4, .8, .06], '#141414', 'Smooth', { name: 'TV' }), P('Block', [0, .98, -.015], [1.3, .7, .01], '#25303d', 'Glass', { name: 'Screen', collide: false })],
    Bookshelf: () => { const out = [P('Block', [0, .9, -.15], [1, 1.8, .02], DARKWOOD, 'Wood', { name: 'Back' }), P('Block', [-.48, .9, 0], [.04, 1.8, .32], WOOD, 'Wood', { name: 'Side' }), P('Block', [.48, .9, 0], [.04, 1.8, .32], WOOD, 'Wood', { name: 'Side' })];
      [.02, .6, 1.2, 1.78].forEach(y => out.push(P('Block', [0, y, 0], [1, .04, .32], WOOD, 'Wood', { name: 'Shelf' })));
      const cols = ['#c4281c', '#4a90d9', '#f2c230', '#34c759', '#6b3fa0', '#e9dcc6'];
      [.04, .62, 1.22].forEach((y, r) => { let x = -.42; for (let i = 0; i < 7; i++) { const w = .06 + ((i * 7 + r * 3) % 4) * .015, h = .3 + ((i * 5 + r) % 3) * .06; out.push(P('Block', [x + w / 2, y + .02 + h / 2, .02], [w, h, .22], cols[(i + r * 2) % 6], 'Plastic', { name: 'Book' })); x += w + .02; if (x > .38) break; } });
      return out; },
    'Potted plant': () => [P('Cylinder', [0, .22, 0], [.45, .44, .45], '#c0643c', 'Plastic', { name: 'Pot' }), P('Ball', [0, .8, 0], [.85, .85, .85], '#4f9e47', 'Grass', { name: 'Leaves' }), P('Ball', [.12, 1.15, .05], [.55, .55, .55], '#5cb352', 'Grass', { name: 'Leaves' })],
    Painting: () => [P('Block', [0, 0, 0], [1.2, .8, .05], DARKWOOD, 'Wood', { name: 'Frame', collide: false }), P('Block', [0, 0, .028], [1.05, .65, .01], '#2f7d5b', 'Smooth', { name: 'Picture', collide: false }), P('Ball', [.2, .08, .036], [.3, .3, .01], '#f2c230', 'Smooth', { name: 'Sun', collide: false })],
    'Kitchen counter': () => [P('Block', [0, .43, 0], [2, .86, .6], CREAM, 'Smooth', { name: 'Cabinet' }), P('Block', [0, .89, .01], [2.02, .06, .64], '#e6e2da', 'Marble', { name: 'Worktop' }),
      ...[-.5, .5].map(x => P('Block', [x, .7, .305], [.2, .03, .02], '#8a8f96', 'Metal', { name: 'Handle', collide: false }))],
    'Wall cabinet': () => [P('Block', [0, 0, 0], [2, .7, .35], CREAM, 'Smooth', { name: 'Cabinet' }), ...[-.5, .5].map(x => P('Block', [x, -.25, .18], [.2, .03, .02], '#8a8f96', 'Metal', { name: 'Handle', collide: false }))],
    Stove: () => [P('Block', [0, .43, 0], [.7, .86, .6], '#d8d8d8', 'Metal', { name: 'Stove' }), P('Block', [0, .88, 0], [.7, .04, .6], '#1d1d1d', 'Smooth', { name: 'Hob' }),
      ...[[-.17, -.13], [.17, -.13], [-.17, .15], [.17, .15]].map(([x, z]) => P('Cylinder', [x, .905, z], [.18, .01, .18], '#3a3a3a', 'Metal', { name: 'Burner', collide: false })),
      P('Block', [0, .45, .301], [.5, .3, .01], '#25303d', 'Glass', { name: 'Oven door', collide: false })],
    'Kitchen sink': () => [P('Block', [0, .43, 0], [1.2, .86, .6], CREAM, 'Smooth', { name: 'Cabinet' }), P('Block', [0, .89, .01], [1.22, .06, .64], '#e6e2da', 'Marble', { name: 'Worktop' }),
      P('Block', [0, .905, .02], [.55, .02, .38], '#b8bcc2', 'Metal', { name: 'Basin', collide: false }), P('Cylinder', [0, 1.05, -.22], [.04, .3, .04], '#b8bcc2', 'Metal', { name: 'Tap' }), P('Block', [0, 1.19, -.14], [.04, .04, .18], '#b8bcc2', 'Metal', { name: 'Spout' })],
    Fridge: () => [P('Block', [0, .95, 0], [.8, 1.9, .7], WHITE, 'Smooth', { name: 'Fridge' }), P('Block', [0, 1.25, .352], [.8, .02, .01], '#c8c8c8', 'Plastic', { name: 'Door line', collide: false }),
      P('Block', [.32, 1.55, .37], [.03, .4, .04], '#8a8f96', 'Metal', { name: 'Handle' }), P('Block', [.32, .9, .37], [.03, .3, .04], '#8a8f96', 'Metal', { name: 'Handle' })],
    'Dining table': () => [P('Block', [0, .76, 0], [1.6, .06, .9], WOOD, 'Wood', { name: 'Top' }), ...legs4(1.6, .9, .74)],
    Bed: () => [P('Block', [0, .18, 0], [1.7, .35, 2.2], WOOD, 'Wood', { name: 'Frame' }), P('Block', [0, .47, .02], [1.6, .24, 2.1], WHITE, 'Fabric', { name: 'Mattress' }),
      P('Block', [0, .6, .32], [1.64, .06, 1.42], '#4a90d9', 'Fabric', { name: 'Blanket' }), P('Block', [-.4, .66, -.75], [.6, .15, .4], WHITE, 'Fabric', { name: 'Pillow' }), P('Block', [.4, .66, -.75], [.6, .15, .4], WHITE, 'Fabric', { name: 'Pillow' }),
      P('Block', [0, .6, -1.08], [1.7, 1.2, .08], DARKWOOD, 'Wood', { name: 'Headboard' })],
    Nightstand: () => [P('Block', [0, .28, 0], [.5, .55, .42], WOOD, 'Wood', { name: 'Nightstand' }), P('Block', [0, .4, .215], [.12, .03, .02], '#8a8f96', 'Metal', { name: 'Handle', collide: false }),
      P('Cylinder', [0, .6, 0], [.14, .1, .14], '#2a2d38', 'Metal', { name: 'Lamp base' }), P('Cone', [0, .78, 0], [.3, .24, .3], '#fff2c4', 'Neon', { name: 'Lamp shade', collide: false })],
    Wardrobe: () => [P('Block', [0, 1.05, 0], [1.2, 2.1, .6], WOOD, 'Wood', { name: 'Wardrobe' }), P('Block', [0, 1.05, .302], [.02, 2, .01], DARKWOOD, 'Wood', { name: 'Door gap', collide: false }),
      P('Block', [-.08, 1.1, .32], [.03, .3, .03], '#8a8f96', 'Metal', { name: 'Handle' }), P('Block', [.08, 1.1, .32], [.03, .3, .03], '#8a8f96', 'Metal', { name: 'Handle' })],
    Bathtub: () => [P('Block', [0, .28, 0], [1.7, .55, .8], WHITE, 'Smooth', { name: 'Bathtub' }), P('Block', [0, .54, 0], [1.5, .02, .6], '#7fc8ef', 'Water', { name: 'Water', collide: false }),
      P('Cylinder', [-.75, .7, 0], [.04, .3, .04], '#b8bcc2', 'Metal', { name: 'Tap' })],
    Toilet: () => [P('Cylinder', [0, .2, .05], [.38, .4, .48], WHITE, 'Smooth', { name: 'Base' }), P('Cylinder', [0, .42, .05], [.42, .05, .5], WHITE, 'Smooth', { name: 'Seat' }), P('Block', [0, .62, -.22], [.45, .45, .2], WHITE, 'Smooth', { name: 'Tank' })],
    'Bathroom sink': () => [P('Block', [0, .4, 0], [.8, .8, .45], WHITE, 'Smooth', { name: 'Cabinet' }), P('Block', [0, .83, .01], [.82, .06, .47], '#e6e2da', 'Marble', { name: 'Top' }),
      P('Cylinder', [0, .92, -.15], [.04, .14, .04], '#b8bcc2', 'Metal', { name: 'Tap' }), P('Block', [0, 1.6, -.2], [.7, .9, .03], '#d7e6ee', 'Metal', { name: 'Mirror', collide: false })],
    'Open door': () => [P('Block', [.43, 1.1, .45], [.06, 2.2, .9], '#8a5a34', 'Planks', { name: 'Door' }), P('Ball', [.48, 1.05, .82], [.07, .07, .07], '#c9c9c9', 'Metal', { name: 'Knob', collide: false })],
  });
  /* walls with door and window openings: along x at a fixed z, or along z at a fixed x; floor top y0, height h */
  function wall(axis, fixed, a0, a1, openings, color, mat, y0 = .2, h = 3, t = .2, name = 'Wall') {
    const out = [], seg = (s0, s1, b, top, nm = name, extra = {}) => {
      const len = s1 - s0; if (len <= .01 || top - b <= .01) return; const c = (s0 + s1) / 2, y = (b + top) / 2;
      out.push(axis === 'x' ? P('Block', [c, y, fixed], [len, top - b, t], color, mat, { name: nm, ...extra }) : P('Block', [fixed, y, c], [t, top - b, len], color, mat, { name: nm, ...extra }));
    };
    let cur = a0; const top = y0 + h;
    for (const o of [...openings].sort((x, y) => x.c - y.c)) {
      seg(cur, o.c - o.w / 2, y0, top);
      if (o.b > y0) seg(o.c - o.w / 2, o.c + o.w / 2, y0, o.b);
      seg(o.c - o.w / 2, o.c + o.w / 2, o.t, top);
      if (o.glass) { const g = axis === 'x' ? P('Block', [o.c, (o.b + o.t) / 2, fixed], [o.w, o.t - o.b, .04], '#bfe3f2', 'Glass', { name: 'Window' }) : P('Block', [fixed, (o.b + o.t) / 2, o.c], [.04, o.t - o.b, o.w], '#bfe3f2', 'Glass', { name: 'Window' }); out.push(g);
        out.push(axis === 'x' ? P('Block', [o.c, o.b - .03, fixed], [o.w + .1, .06, t + .1], WHITE, 'Smooth', { name: 'Sill' }) : P('Block', [fixed, o.b - .03, o.c], [t + .1, .06, o.w + .1], WHITE, 'Smooth', { name: 'Sill' })); }
      cur = o.c + o.w / 2;
    }
    seg(cur, a1, y0, top);
    return out;
  }
  const win = (c, w = 2, b = 1.1, t = 2.5) => ({ c, w, b: b, t, glass: true }), door = (c, w = 1.1) => ({ c, w, b: .2, t: 2.45 });
  MODELS['Furnished house'] = () => {
    const F = .2, EXT = '#efe4d3', INT = '#f3e3d3';
    const floors = G('Floors', [
      P('Block', [0, .1, 0], [16.4, .2, 12.4], '#9e9e9e', 'Concrete', { name: 'Foundation' }),
      P('Block', [-2.5, .205, 3], [11, .01, 6], '#b07c4f', 'Planks', { name: 'Living room floor', collide: false }),
      P('Block', [5.5, .205, 0], [5, .01, 12], '#d8d8d8', 'Tiles', { name: 'Kitchen floor', collide: false }),
      P('Block', [-4.5, .205, -3], [7, .01, 6], '#b07c4f', 'Planks', { name: 'Bedroom floor', collide: false }),
      P('Block', [1, .205, -3], [4, .01, 6], '#cfe3ee', 'Tiles', { name: 'Bathroom floor', collide: false }),
      P('Block', [-3, .1, 6.8], [2.2, .2, 1.2], '#9e9e9e', 'Concrete', { name: 'Front step' })]);
    const walls = G('Walls', [
      ...wall('x', 6.1, -8.2, 8.2, [win(-6.2), door(-3, 1.3), win(.5), win(5.5, 1.6)], EXT, 'Brick', F, 3, .2, 'Front wall'),
      ...wall('x', -6.1, -8.2, 8.2, [win(-4.5), win(1, 1, 1.6, 2.4), win(5.5, 1.6)], EXT, 'Brick', F, 3, .2, 'Back wall'),
      ...wall('z', -8.1, -6, 6, [win(4.8, 1.6), win(-3, 1.6)], EXT, 'Brick', F, 3, .2, 'Left wall'),
      ...wall('z', 8.1, -6, 6, [win(0)], EXT, 'Brick', F, 3, .2, 'Right wall'),
      ...wall('x', 0, -8, 3, [door(-4.5), door(1, 1)], INT, 'Plastic', F, 3, .15, 'Inside wall'),
      ...wall('z', -1, -6, 0, [], INT, 'Plastic', F, 3, .15, 'Inside wall'),
      ...wall('z', 3, -6, 6, [{ c: 3, w: 4, b: F, t: 2.6 }], INT, 'Plastic', F, 3, .15, 'Inside wall')]);
    const roof = G('Roof', [
      P('Wedge', [0, 4.5, -3.2], [17, 2.6, 6.6], '#6b4a3a', 'Shingles', { name: 'Roof', rot: [0, Math.PI, 0] }),
      P('Wedge', [0, 4.5, 3.2], [17, 2.6, 6.6], '#6b4a3a', 'Shingles', { name: 'Roof' }),
      P('Block', [0, 3.22, 0], [16.4, .04, 12.4], INT, 'Plastic', { name: 'Ceiling' })]);
    const m = (n, pos, ry = 0) => model(n, pos, [0, ry, 0]), PI = Math.PI;
    const living = G('Living room', [
      m('TV', [-7.55, F, 2.4], PI / 2), m('Rug', [-5.9, F, 2.4], PI / 2), m('Coffee table', [-5.9, F, 2.4], PI / 2), m('Sofa', [-4.2, F, 2.4], -PI / 2),
      m('Armchair', [-5.9, F, .95]), m('Floor lamp', [-7.5, F, .6]), m('Bookshelf', [2.75, F, .6], -PI / 2),
      m('Potted plant', [-1.5, F, 5.5]), m('Potted plant', [2.4, F, 5.5]), m('Painting', [-2, 1.9, .1]), m('Open door', [-3, F, 6.02], PI)]);
    const kitchen = G('Kitchen', [
      m('Kitchen counter', [5.2, F, -5.65]), m('Stove', [6.6, F, -5.65]), m('Kitchen sink', [7.65, F, -3.9], -PI / 2), m('Kitchen counter', [7.65, F, -1.9], -PI / 2),
      m('Fridge', [3.6, F, -5.6]), m('Wall cabinet', [5.4, 2.45, -5.78]), m('Dining table', [5.4, F, 3]),
      m('Chair', [4.6, F, 2.2]), m('Chair', [6.2, F, 2.2]), m('Chair', [4.6, F, 3.8], PI), m('Chair', [6.2, F, 3.8], PI),
      P('Light', [5.4, 2.9, 0], [.5, .5, .5], '#ffe7c4', 'Neon', { bright: 1.3, range: 10 })]);
    const bedroom = G('Bedroom', [
      m('Bed', [-4.5, F, -4.7]), m('Nightstand', [-5.75, F, -5.6]), m('Nightstand', [-3.25, F, -5.6]), m('Wardrobe', [-7.6, F, -1.5], PI / 2),
      m('Rug', [-4.5, F, -2.6]), m('Potted plant', [-1.6, F, -5.4]), P('Light', [-4.5, 2.9, -3], [.5, .5, .5], '#ffe7c4', 'Neon', { bright: 1.1, range: 8 })]);
    const bathroom = G('Bathroom', [
      m('Bathtub', [1, F, -5.5]), m('Toilet', [-.5, F, -1.2], PI / 2), m('Bathroom sink', [2.65, F, -2.2], -PI / 2), P('Light', [1, 2.9, -3], [.5, .5, .5], '#f4f7ff', 'Neon', { bright: 1, range: 6 })]);
    return [floors, walls, living, kitchen, bedroom, bathroom, roof, P('Light', [-4.5, 2.9, 3], [.5, .5, .5], '#ffe7c4', 'Neon', { bright: 1.2, range: 10 })];
  };
  /* ---------- city: roads, street items and buildings. Everything faces +z; roads run along z ---------- */
  {
    const PI = Math.PI, ASPH = '#3b3d42', WALK = '#bdbab3', CURB = '#9b9890', POLE = '#2b2c2f', NC = { collide: false };
    const line = (x, z, w, l, c = '#f2f2f2', y = .105) => P('Block', [x, y, z], [w, .01, l], c, 'Plastic', { name: 'Line', ...NC });
    const dashes = (x, z0, z1, c = '#f2c230') => { const o = []; for (let z = z0 + 1.5; z <= z1 - 1.5; z += 5) o.push(line(x, z, .18, 3, c)); return o; };
    /* a simple seat facing +z (rotate the group to turn it) */
    const seat = (pos, ry = 0, c = '#3a2a1e', name = 'Chair') => G(name, [P('Block', [0, .45, 0], [.55, .08, .55], c, 'Wood', { name: 'Seat' }), P('Block', [0, .8, -.25], [.55, .65, .07], c, 'Wood', { name: 'Back' }),
      ...[[-.24, -.24], [.24, -.24], [-.24, .24], [.24, .24]].map(([x, z]) => P('Block', [x, .21, z], [.05, .42, .05], c, 'Wood', { name: 'Leg' }))], pos, [0, ry, 0]);
    const windows = (o, axis, fixed, from, to, floors, y0, fh, w = 1.4, h = 1.5, c = '#9fb4c2', out = 1) => {
      const list = [], n = Math.max(1, Math.floor((to - from) / (w + 1.4)));
      for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
        const a = from + (to - from) * (i + .5) / n, y = y0 + f * fh + fh * .55;
        list.push(axis === 'x' ? P('Block', [a, y, fixed + out * .03], [w, h, .06], c, 'Glass', { name: 'Window', ...NC }) : P('Block', [fixed + out * .03, y, a], [.06, h, w], c, 'Glass', { name: 'Window', ...NC }));
      }
      return list;
    };
    Object.assign(MODELS, {
      /* roads: 10 m of road (two lanes) with a 3 m sidewalk each side = 16 m wide, 20 m long */
      Street: () => [P('Block', [0, .05, 0], [10, .1, 20], ASPH, 'Concrete', { name: 'Road' }), ...dashes(0, -10, 10),
        line(-4.6, 0, .15, 20), line(4.6, 0, .15, 20),
        P('Block', [-6.5, .15, 0], [3, .3, 20], WALK, 'Concrete', { name: 'Sidewalk' }), P('Block', [6.5, .15, 0], [3, .3, 20], WALK, 'Concrete', { name: 'Sidewalk' }),
        P('Block', [-5.05, .16, 0], [.1, .32, 20], CURB, 'Concrete', { name: 'Curb' }), P('Block', [5.05, .16, 0], [.1, .32, 20], CURB, 'Concrete', { name: 'Curb' })],
      'Road only': () => [P('Block', [0, .05, 0], [10, .1, 20], ASPH, 'Concrete', { name: 'Road' }), ...dashes(0, -10, 10), line(-4.6, 0, .15, 20), line(4.6, 0, .15, 20)],
      Sidewalk: () => [P('Block', [0, .15, 0], [3, .3, 20], WALK, 'Concrete', { name: 'Sidewalk' }), P('Block', [1.45, .16, 0], [.1, .32, 20], CURB, 'Concrete', { name: 'Curb' })],
      Intersection: () => {
        const o = [P('Block', [0, .05, 0], [16, .1, 16], ASPH, 'Concrete', { name: 'Road' })];
        for (const [x, z] of [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5], [6.5, 6.5]]) o.push(P('Block', [x, .15, z], [3, .3, 3], WALK, 'Concrete', { name: 'Sidewalk corner' }));
        for (const s of [-1, 1]) {
          for (let i = -4; i <= 4; i += 1) { if (i === 0) continue; o.push(line(i * .95, s * 6.3, .5, 2.2, '#f2f2f2'), line(s * 6.3, i * .95, 2.2, .5, '#f2f2f2')); }
          o.push(line(s * 2.5, s * 4.9, 5, .3), line(-s * 4.9, s * 2.5, .3, 5));
        }
        return o;
      },
      Crosswalk: () => { const o = []; for (let i = -4; i <= 4; i++) o.push(line(i * 1.05, 0, .55, 3, '#f2f2f2')); return o; },
      'Parking lot': () => { const o = [P('Block', [0, .05, 0], [20, .1, 14], ASPH, 'Concrete', { name: 'Parking lot' })];
        for (const s of [-1, 1]) for (let i = 0; i <= 7; i++) o.push(line(-9 + i * 2.6, s * 4.5, .12, 5));
        o.push(P('Block', [0, .1, 0], [19, .2, .3], CURB, 'Concrete', { name: 'Divider' })); return o; },
      'Traffic light': () => [P('Cylinder', [0, 2.6, 0], [.2, 5.2, .2], POLE, 'Metal', { name: 'Pole' }), P('Block', [2, 5.05, 0], [4, .14, .14], POLE, 'Metal', { name: 'Arm' }),
        P('Block', [3.6, 4.4, 0], [.5, 1.35, .45], '#1d1f22', 'Metal', { name: 'Signal box' }),
        P('Cylinder', [3.6, 4.82, .24], [.3, .04, .3], '#ff2a2a', 'Neon', { name: 'Red light', rot: [PI / 2, 0, 0], ...NC }),
        P('Cylinder', [3.6, 4.4, .24], [.3, .04, .3], '#5a4a1a', 'Plastic', { name: 'Yellow light', rot: [PI / 2, 0, 0], ...NC }),
        P('Cylinder', [3.6, 3.98, .24], [.3, .04, .3], '#1f3d28', 'Plastic', { name: 'Green light', rot: [PI / 2, 0, 0], ...NC }),
        P('Block', [0, 2.6, .14], [.28, .45, .14], '#1d1f22', 'Metal', { name: 'Walk signal' }), P('Block', [0, 2.6, .215], [.2, .3, .01], '#ff7a1a', 'Neon', { name: 'Walk light', ...NC }),
        P('Block', [0, 1.1, .12], [.12, .18, .1], '#f2c230', 'Plastic', { name: 'Button box' })],
      'Street light': () => [P('Cylinder', [0, 3.5, 0], [.18, 7, .18], POLE, 'Metal', { name: 'Pole' }), P('Block', [0, 6.95, .9], [.12, .12, 1.8], POLE, 'Metal', { name: 'Arm' }),
        P('Block', [0, 6.85, 1.85], [.45, .15, .8], POLE, 'Metal', { name: 'Lamp' }), P('Block', [0, 6.76, 1.85], [.36, .03, .65], '#fff3c4', 'Neon', { name: 'Bulb', ...NC }),
        P('Light', [0, 6.5, 1.85], [.5, .5, .5], '#ffe7b8', 'Neon', { bright: 1.6, range: 18 })],
      'Stop sign': () => [P('Cylinder', [0, 1.2, 0], [.07, 2.4, .07], '#b8bcc2', 'Metal', { name: 'Pole' }), P('Sign', [0, 2.55, .06], [.8, .8, .04], '#c4281c', 'Smooth', { name: 'Stop sign', text: 'STOP', ...NC })],
      'Street sign': () => [P('Cylinder', [0, 1.5, 0], [.07, 3, .07], '#b8bcc2', 'Metal', { name: 'Pole' }), P('Sign', [0, 3.05, 0], [1.6, .3, .04], '#2e7d4f', 'Smooth', { name: 'Street name', text: 'Main St', ...NC }),
        P('Sign', [0, 2.7, 0], [1.6, .3, .04], '#2e7d4f', 'Smooth', { name: 'Street name', text: '1st Ave', rot: [0, PI / 2, 0], ...NC })],
      'Fire hydrant': () => [P('Cylinder', [0, .35, 0], [.3, .7, .3], '#c4281c', 'Metal', { name: 'Hydrant' }), P('Ball', [0, .72, 0], [.32, .22, .32], '#c4281c', 'Metal', { name: 'Cap' }),
        P('Cylinder', [.2, .45, 0], [.12, .14, .12], '#c4281c', 'Metal', { name: 'Nozzle', rot: [0, 0, PI / 2] }), P('Cylinder', [-.2, .45, 0], [.12, .14, .12], '#c4281c', 'Metal', { name: 'Nozzle', rot: [0, 0, PI / 2] })],
      'Trash can': () => [P('Cylinder', [0, .5, 0], [.6, 1, .6], '#2e5e3e', 'Metal', { name: 'Can' }), P('Cylinder', [0, 1.03, 0], [.66, .06, .66], '#24482f', 'Metal', { name: 'Lid' })],
      Mailbox: () => [P('Block', [0, .5, 0], [.08, 1, .08], '#2b2c2f', 'Metal', { name: 'Post' }), P('Block', [0, 1.2, 0], [.55, .5, .7], '#2b5fa8', 'Metal', { name: 'Mailbox' }),
        P('Block', [0, 1.3, .36], [.3, .04, .02], '#1d1f22', 'Metal', { name: 'Slot', ...NC })],
      'Parking meter': () => [P('Cylinder', [0, .6, 0], [.08, 1.2, .08], '#7d8288', 'Metal', { name: 'Post' }), P('Block', [0, 1.35, 0], [.25, .4, .18], '#7d8288', 'Metal', { name: 'Meter' }),
        P('Block', [0, 1.42, .095], [.16, .12, .01], '#bfe3f2', 'Glass', { name: 'Display', ...NC })],
      'Bus stop': () => [P('Block', [0, 2.6, 0], [4, .12, 1.8], '#d8d8d8', 'Metal', { name: 'Roof' }), P('Block', [0, 1.35, -.85], [4, 2.5, .05], '#bfe3f2', 'Glass', { name: 'Back glass' }),
        P('Block', [-1.98, 1.35, 0], [.05, 2.5, 1.7], '#bfe3f2', 'Glass', { name: 'Side glass' }), ...[-1.95, 1.95].map(x => P('Block', [x, 1.3, -.85], [.1, 2.6, .1], '#7d8288', 'Metal', { name: 'Post' })),
        P('Block', [0, .45, -.55], [3, .08, .45], '#7d8288', 'Metal', { name: 'Bench' }), P('Cylinder', [2.4, 1.4, .3], [.08, 2.8, .08], '#7d8288', 'Metal', { name: 'Sign pole' }),
        P('Sign', [2.4, 2.75, .3], [.6, .6, .04], '#1f5fbf', 'Smooth', { name: 'Bus sign', text: 'BUS', ...NC })],
      Planter: () => [P('Block', [0, .3, 0], [1.6, .6, 1.6], '#9b9890', 'Concrete', { name: 'Planter' }), P('Ball', [0, .95, 0], [1.4, 1, 1.4], '#3f8a3c', 'Grass', { name: 'Bush' })],
      'Apartment building': () => {
        const W = 14, D = 12, F = 5, FH = 3.2, H = F * FH, o = [P('Block', [0, H / 2, 0], [W, H, D], '#a65a43', 'Brick', { name: 'Building' }),
          P('Block', [0, H + .4, 0], [W + .3, .8, D + .3], '#8c8478', 'Concrete', { name: 'Parapet' }), P('Block', [3, H + 1.1, -2], [2, 1.4, 1.5], '#b8bcc2', 'Metal', { name: 'AC unit' }),
          P('Block', [0, 1.4, D / 2 + .03], [2, 2.6, .06], '#4a3426', 'Wood', { name: 'Front door', ...NC }), P('Block', [0, 2.9, D / 2 + .8], [3.2, .15, 1.6], '#2e4a62', 'Metal', { name: 'Awning' }),
          P('Block', [0, .1, D / 2 + .8], [3.2, .2, 1.6], '#9b9890', 'Concrete', { name: 'Step' })];
        o.push(...windows(o, 'x', D / 2, -W / 2 + .5, -1.8, F, 0, FH), ...windows(o, 'x', D / 2, 1.8, W / 2 - .5, F, 0, FH), ...windows(o, 'x', D / 2, -1.3, 1.3, F - 1, FH, FH),
          ...windows(o, 'x', -D / 2, -W / 2 + .5, W / 2 - .5, F, 0, FH, 1.4, 1.5, '#9fb4c2', -1), ...windows(o, 'z', W / 2, -D / 2 + .5, D / 2 - .5, F, 0, FH), ...windows(o, 'z', -W / 2, -D / 2 + .5, D / 2 - .5, F, 0, FH, 1.4, 1.5, '#9fb4c2', -1));
        return o;
      },
      'Office tower': () => {
        const W = 16, H = 40, o = [P('Block', [0, H / 2, 0], [W, H, W], '#5f7f99', 'Smooth', { name: 'Tower' })];
        for (let y = 4; y < H; y += 4) o.push(P('Block', [0, y, 0], [W + .2, .35, W + .2], '#d8dde3', 'Concrete', { name: 'Floor band', ...NC }));
        o.push(P('Block', [0, H + .6, 0], [W - 4, 1.2, W - 4], '#8c8f94', 'Metal', { name: 'Roof machinery' }), P('Block', [0, 1.8, W / 2 + .05], [6, 3.4, .1], '#bfe3f2', 'Glass', { name: 'Lobby glass', ...NC }),
          P('Block', [0, 3.75, W / 2 + 1], [7, .2, 2], '#d8dde3', 'Concrete', { name: 'Canopy' }), P('Sign', [0, 4.6, W / 2 + .1], [5, .7, .1], '#1d1f22', 'Smooth', { name: 'Sign', text: 'OFFICES', ...NC }));
        return o;
      },
      Shop: () => {
        const F = .2, o = [P('Block', [0, .1, 0], [10.4, .2, 8.4], '#9b9890', 'Concrete', { name: 'Floor' }),
          ...wall('x', 4.1, -5.2, 5.2, [{ c: -2.6, w: 3.6, b: .7, t: 3, glass: true }, { c: 1.2, w: 1.4, b: F, t: 2.6 }, { c: 3.6, w: 1.8, b: .7, t: 3, glass: true }], '#d9cfc0', 'Brick', F, 4.2, .2, 'Front wall'),
          ...wall('x', -4.1, -5.2, 5.2, [], '#d9cfc0', 'Brick', F, 4.2, .2, 'Back wall'), ...wall('z', -5.1, -4, 4, [], '#d9cfc0', 'Brick', F, 4.2, .2, 'Side wall'), ...wall('z', 5.1, -4, 4, [], '#d9cfc0', 'Brick', F, 4.2, .2, 'Side wall'),
          P('Block', [0, 4.5, 0], [10.6, .2, 8.6], '#6b6f75', 'Concrete', { name: 'Roof' }), P('Block', [0, 3.5, 5], [10.4, .12, 1.6], '#c4281c', 'Fabric', { name: 'Awning', rot: [.25, 0, 0] }),
          P('Sign', [0, 4, 4.25], [5, .8, .1], '#f2f2f2', 'Smooth', { name: 'Shop sign', text: 'SHOP', ...NC }),
          P('Block', [-2.5, .7, -1], [3, 1, .8], '#6b4528', 'Wood', { name: 'Counter' }), P('Block', [-2.9, 1.3, -1], [.5, .2, .4], '#1d1f22', 'Plastic', { name: 'Register' }),
          ...[-1.5, 1.5].map(x => P('Block', [x + 1.5, 1.1, -3.5], [2.2, 1.8, .6], '#d8d8d8', 'Metal', { name: 'Shelf' })), P('Block', [3.6, 1, 1], [.6, 1.6, 2.4], '#d8d8d8', 'Metal', { name: 'Shelf' }),
          P('Light', [0, 3.8, 0], [.5, .5, .5], '#f4f7ff', 'Neon', { bright: 1.2, range: 10 })];
        return o;
      },
      'Gas station': () => [P('Block', [0, .05, 0], [18, .1, 14], '#5b5d61', 'Concrete', { name: 'Forecourt' }),
        ...[[-5, -3], [5, -3], [-5, 3], [5, 3]].map(([x, z]) => P('Block', [x, 2.6, z], [.4, 5.2, .4], '#d8d8d8', 'Metal', { name: 'Pillar' })),
        P('Block', [0, 5.4, 0], [14, .6, 10], '#f2f2f2', 'Smooth', { name: 'Canopy' }), P('Block', [0, 5.4, 5.02], [14, .4, .05], '#c4281c', 'Neon', { name: 'Canopy stripe', ...NC }),
        ...[-2.5, 2.5].flatMap(x => [P('Block', [x, .15, 0], [1.2, .3, 3], '#9b9890', 'Concrete', { name: 'Island' }), P('Block', [x, 1.05, 0], [.8, 1.5, .5], '#d8d8d8', 'Metal', { name: 'Pump' }), P('Block', [x, 1.4, .26], [.5, .35, .02], '#1d1f22', 'Glass', { name: 'Pump screen', ...NC })]),
        P('Block', [0, 1.8, -6], [8, 3.6, 3.5], '#e6dfd2', 'Brick', { name: 'Kiosk' }), P('Block', [0, 1.6, -4.24], [3, 2, .04], '#bfe3f2', 'Glass', { name: 'Kiosk window', ...NC }),
        P('Sign', [0, 3.2, -4.2], [3, .5, .08], '#c4281c', 'Smooth', { name: 'Sign', text: 'GAS', ...NC }),
        P('Cylinder', [8, 3, 6], [.25, 6, .25], '#7d8288', 'Metal', { name: 'Price pole' }), P('Sign', [8, 6.2, 6], [1.8, 1.2, .2], '#1d1f22', 'Smooth', { name: 'Price sign', text: '3.99', ...NC })],
      'Police station': () => {
        const W = 18, D = 12, H = 7.5, o = [P('Block', [0, H / 2, 0], [W, H, D], '#c9cdd2', 'Concrete', { name: 'Building' }), P('Block', [0, H + .3, 0], [W + .3, .6, D + .3], '#4a5a6e', 'Concrete', { name: 'Roof edge' }),
          P('Block', [0, 1.5, D / 2 + .05], [3.2, 2.8, .1], '#bfe3f2', 'Glass', { name: 'Glass doors', ...NC }), P('Block', [0, 3.2, D / 2 + 1.2], [5, .2, 2.4], '#4a5a6e', 'Metal', { name: 'Entrance roof' }),
          P('Sign', [0, 5.6, D / 2 + .1], [7, 1, .1], '#1f3a6e', 'Smooth', { name: 'Sign', text: 'POLICE', ...NC }), P('Block', [3, 3.6, D / 2 + .3], [.5, .5, .5], '#2a6bff', 'Neon', { name: 'Blue lamp', ...NC }),
          P('Block', [0, .15, D / 2 + 1.2], [5, .3, 2.4], '#9b9890', 'Concrete', { name: 'Step' }), P('Cylinder', [-7, 5, D / 2 + 2], [.12, 10, .12], '#b8bcc2', 'Metal', { name: 'Flag pole' }),
          P('Block', [-6.2, 9.2, D / 2 + 2], [1.6, 1, .04], '#2e5ea8', 'Fabric', { name: 'Flag', ...NC })];
        o.push(...windows(o, 'x', D / 2, -W / 2 + .5, -2.2, 2, 0, 3.4, 1.6, 1.4, '#7e98ad'), ...windows(o, 'x', D / 2, 2.2, W / 2 - .5, 2, 0, 3.4, 1.6, 1.4, '#7e98ad'));
        return o;
      },
      'Fire station': () => {
        const W = 16, D = 14, H = 8, o = [P('Block', [0, H / 2, 0], [W, H, D], '#a63c30', 'Brick', { name: 'Building' }), P('Block', [0, H + .3, 0], [W + .3, .6, D + .3], '#e6dfd2', 'Concrete', { name: 'Roof edge' }),
          ...[-3.6, 3.6].map(x => P('Block', [x, 2.3, D / 2 + .05], [5.2, 4.4, .1], '#d8d8d8', 'Metal', { name: 'Garage door', ...NC })),
          P('Sign', [0, 6, D / 2 + .1], [8, 1, .1], '#f2f2f2', 'Smooth', { name: 'Sign', text: 'FIRE STATION', ...NC }), P('Block', [0, .05, D / 2 + 4], [W, .1, 8], '#5b5d61', 'Concrete', { name: 'Driveway' })];
        return o;
      },
      Hospital: () => {
        const W = 24, D = 16, H = 13, o = [P('Block', [0, H / 2, 0], [W, H, D], '#eef0f2', 'Smooth', { name: 'Building' }), P('Block', [0, H + .3, 0], [W + .3, .6, D + .3], '#b8c4cc', 'Concrete', { name: 'Roof edge' }),
          P('Block', [0, 1.6, D / 2 + .05], [4, 3, .1], '#bfe3f2', 'Glass', { name: 'Glass doors', ...NC }), P('Block', [0, 3.6, D / 2 + 2.5], [8, .3, 5], '#b8c4cc', 'Concrete', { name: 'Entrance canopy' }),
          ...[-3.6, 3.6].map(x => P('Block', [x, 1.8, D / 2 + 4.8], [.3, 3.6, .3], '#b8c4cc', 'Concrete', { name: 'Post' })),
          P('Sign', [0, 10.5, D / 2 + .1], [9, 1.3, .1], '#c4281c', 'Smooth', { name: 'Sign', text: 'HOSPITAL', ...NC }),
          P('Block', [8, 10.5, D / 2 + .1], [1.8, .6, .08], '#c4281c', 'Neon', { name: 'Red cross', ...NC }), P('Block', [8, 10.5, D / 2 + .12], [.6, 1.8, .08], '#c4281c', 'Neon', { name: 'Red cross', ...NC })];
        o.push(...windows(o, 'x', D / 2, -W / 2 + .5, -4.5, 3, 0, 4, 1.8, 1.6, '#8fb3c9'), ...windows(o, 'x', D / 2, 4.5, W / 2 - .5, 3, 0, 4, 1.8, 1.6, '#8fb3c9'));
        return o;
      },
      Townhouse: () => [P('Block', [0, 3.5, 0], [6, 7, 10], '#c98f6b', 'Brick', { name: 'House' }), P('Wedge', [0, 8, -2.5], [6.3, 2, 5.2], '#4a4f57', 'Slate', { name: 'Roof', rot: [0, PI, 0] }),
        P('Wedge', [0, 8, 2.5], [6.3, 2, 5.2], '#4a4f57', 'Slate', { name: 'Roof' }), P('Block', [-1.5, 1.3, 5.03], [1.1, 2.4, .06], '#2e4a62', 'Wood', { name: 'Front door', ...NC }),
        P('Block', [-1.5, .15, 5.6], [1.6, .3, 1.2], '#9b9890', 'Concrete', { name: 'Step' }), P('Block', [1.3, 1.6, 5.03], [1.6, 1.4, .06], '#9fb4c2', 'Glass', { name: 'Window', ...NC }),
        P('Block', [-1.3, 5, 5.03], [1.4, 1.4, .06], '#9fb4c2', 'Glass', { name: 'Window', ...NC }), P('Block', [1.3, 5, 5.03], [1.4, 1.4, .06], '#9fb4c2', 'Glass', { name: 'Window', ...NC })]
    });
  }
  /* Courthouse: 36 x 40 m on a raised base, columns and steps in front, a lobby and a big courtroom (36 x 32 m, 8 m high).
     Groups: Base, Portico, Walls, Lobby, Courtroom (Judge's bench, Witness stand, Jury box, Counsel tables, The bar, Gallery) and Roof (hide it to work inside). */
  MODELS.Courthouse = () => {
    const PI = Math.PI, F = .6, H = 8, STONE = '#d9d4c7', WALLC = '#e8e2d4', WOODC = '#6b4228', DARK = '#4a2c1a', NC = { collide: false };
    const seat = (pos, ry = 0, c = '#3a2a1e', name = 'Chair') => G(name, [P('Block', [0, .45, 0], [.55, .08, .55], c, 'Wood', { name: 'Seat' }), P('Block', [0, .8, -.25], [.55, .65, .07], c, 'Wood', { name: 'Back' }),
      ...[[-.24, -.24], [.24, -.24], [-.24, .24], [.24, .24]].map(([x, z]) => P('Block', [x, .21, z], [.05, .42, .05], c, 'Wood', { name: 'Leg' }))], [pos[0], pos[1], pos[2]], [0, ry, 0]);
    const at = (pos, list) => list.map(p => ({ ...p, pos: [p.pos[0] + pos[0], p.pos[1] + pos[1], p.pos[2] + pos[2]] }));
    const door = (c, w = 2.4) => ({ c, w, b: F, t: F + 3.4 }), tall = (c, w = 2.4) => ({ c, w, b: F + 1.6, t: F + 6.2, glass: true });
    const base = G('Base', [
      P('Block', [0, F / 2, .25], [37, F, 45.5], STONE, 'Marble', { name: 'Plinth' }),
      P('Block', [0, .2, 23.55], [22, .4, 1.1], STONE, 'Marble', { name: 'Step' }), P('Block', [0, .1, 24.65], [22, .2, 1.1], STONE, 'Marble', { name: 'Step' }),
      P('Block', [0, F + .005, 14], [35.4, .01, 7.4], '#efe9dc', 'Marble', { name: 'Lobby floor', ...NC }),
      P('Block', [0, F + .005, -6], [35.4, .01, 31.4], '#7a2e2e', 'Fabric', { name: 'Courtroom carpet', ...NC })]);
    const portico = G('Portico', [
      ...[-12.5, -7.5, -2.5, 2.5, 7.5, 12.5].map(x => P('Cylinder', [x, F + H / 2, 20.8], [1.2, H, 1.2], STONE, 'Marble', { name: 'Column' })),
      P('Block', [0, F + H + .6, 20.4], [28, 1.2, 4.4], STONE, 'Marble', { name: 'Beam' }),
      P('Sign', [0, F + H + .6, 22.65], [16, 1, .1], STONE, 'Marble', { name: 'Name', text: 'COURTHOUSE', ...NC }),
      P('Block', [0, F + H + 1.6, 20.2], [24, .8, 4], STONE, 'Marble', { name: 'Pediment' }), P('Block', [0, F + H + 2.4, 20], [15, .8, 3.6], STONE, 'Marble', { name: 'Pediment' }),
      P('Block', [0, F + H + 3.2, 19.8], [6, .8, 3.2], STONE, 'Marble', { name: 'Pediment' })]);
    const walls = G('Walls', [
      ...wall('x', 18, -18.3, 18.3, [tall(-13), tall(-7), door(0, 3.2), tall(7), tall(13)], WALLC, 'Marble', F, H, .3, 'Front wall'),
      ...wall('x', -22, -18.3, 18.3, [tall(-12), tall(12)], WALLC, 'Marble', F, H, .3, 'Back wall'),
      ...wall('z', -18.15, -21.85, 17.85, [tall(-16), tall(-9), tall(-2), tall(5), tall(14)], WALLC, 'Marble', F, H, .3, 'Left wall'),
      ...wall('z', 18.15, -21.85, 17.85, [tall(-16), tall(-9), tall(-2), tall(5), tall(14)], WALLC, 'Marble', F, H, .3, 'Right wall'),
      ...wall('x', 10, -18, 18, [door(-5), door(5)], '#d8cdb8', 'Wood', F, H, .3, 'Courtroom wall'),
      P('Sign', [0, F + 4.6, 10.17], [5, .7, .05], '#3a2a1e', 'Wood', { name: 'Courtroom sign', text: 'COURTROOM 1', ...NC })]);
    const lobby = G('Lobby', [
      P('Block', [-9, F + .55, 15.5], [4, 1.1, 1], WOODC, 'Wood', { name: 'Security desk' }), seat([-9, F, 14.7], PI, '#1d1f22', 'Guard chair'),
      ...at([5, F, 15.6], [P('Block', [-.8, 1.1, 0], [.15, 2.2, .5], '#7d8288', 'Metal', { name: 'Scanner side' }), P('Block', [.8, 1.1, 0], [.15, 2.2, .5], '#7d8288', 'Metal', { name: 'Scanner side' }), P('Block', [0, 2.25, 0], [1.75, .15, .5], '#7d8288', 'Metal', { name: 'Scanner top' })]).map(p => ({ ...p, name: p.name })),
      ...[-15, -12, 12, 15].map(x => P('Block', [x, F + .45, 11], [2.4, .12, .6], WOODC, 'Wood', { name: 'Bench', collide: true })),
      ...[-16.5, 16.5].map(x => model('Potted plant', [x, F, 16.8])),
      P('Light', [-8, F + 7, 14], [.5, .5, .5], '#fff1d6', 'Neon', { bright: 1.4, range: 16 }), P('Light', [8, F + 7, 14], [.5, .5, .5], '#fff1d6', 'Neon', { bright: 1.4, range: 16 })]);
    const judge = G("Judge's bench", [
      P('Block', [0, F + .5, -18.6], [11, 1, 5], DARK, 'Wood', { name: 'Platform' }),
      P('Block', [0, F + 1.65, -16.6], [9, 1.3, .8], WOODC, 'Wood', { name: 'Bench front' }), P('Block', [0, F + 2.34, -17], [9.4, .08, 1.6], DARK, 'Wood', { name: 'Bench top' }),
      P('Block', [0, F + 1.6, -19.2], [.9, .14, .9], '#3a1e14', 'Fabric', { name: "Judge's seat" }), P('Block', [0, F + 2.6, -19.65], [.9, 1.9, .16], '#3a1e14', 'Fabric', { name: "Judge's chair back" }),
      P('Block', [-.6, F + 2.42, -17.1], [.35, .08, .25], '#2b1810', 'Wood', { name: 'Gavel block' }), P('Cylinder', [-.6, F + 2.5, -17.1], [.08, .3, .08], '#5b3a24', 'Wood', { name: 'Gavel', rot: [0, 0, PI / 2] }),
      P('Block', [6.2, F + .25, -17.6], [1.4, .5, 1.6], DARK, 'Wood', { name: 'Step' }),
      P('Cylinder', [0, F + 5.4, -21.8], [3.4, .1, 3.4], '#c9a54a', 'Metal', { name: 'Court seal', rot: [PI / 2, 0, 0], ...NC }),
      P('Sign', [0, F + 7.2, -21.8], [9, .7, .05], DARK, 'Wood', { name: 'Motto', text: 'EQUAL JUSTICE UNDER LAW', ...NC }),
      ...[-6.5, 6.5].flatMap((x, i) => [P('Cylinder', [x, F + 1.8, -21], [.08, 3.6, .08], '#c9a54a', 'Metal', { name: 'Flag pole' }),
        P('Block', [x + .55, F + 3, -21], [1, 1.3, .04], i ? '#2e5ea8' : '#b8352b', 'Fabric', { name: 'Flag', ...NC })])]);
    const staff = G('Clerk and reporter', [
      P('Block', [-7, F + .55, -15.2], [3.4, 1.1, 1], WOODC, 'Wood', { name: 'Clerk desk' }), seat([-7, F, -16.2], 0, '#3a2a1e', "Clerk's chair"),
      P('Block', [-7.6, F + 1.25, -15.3], [.5, .3, .35], '#1d1f22', 'Plastic', { name: 'Computer' }),
      P('Block', [-3.4, F + .4, -13.6], [1.2, .8, .7], WOODC, 'Wood', { name: "Reporter's desk" }), seat([-3.4, F, -14.4], 0, '#3a2a1e', "Reporter's chair")]);
    const witness = G('Witness stand', [
      P('Block', [6.6, F + .3, -14.4], [2.6, .6, 2.6], DARK, 'Wood', { name: 'Platform' }),
      P('Block', [6.6, F + 1.05, -13.15], [2.6, .9, .12], WOODC, 'Wood', { name: 'Front rail' }), P('Block', [5.35, F + 1.05, -14.4], [.12, .9, 2.6], WOODC, 'Wood', { name: 'Side rail' }),
      seat([6.6, F + .6, -14.8], 0, '#3a2a1e', "Witness chair"), P('Cylinder', [6.2, F + 1.65, -13.2], [.04, .5, .04], '#1d1f22', 'Metal', { name: 'Microphone', rot: [.4, 0, 0], ...NC })]);
    const jury = [];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) jury.push(seat([11.6 + r * 1.9, F + .25 + r * .45, -13.6 + i * 1.55], -PI / 2, '#5a3a24', `Juror ${r * 6 + i + 1}`));
    const juryBox = G('Jury box', [P('Block', [12.6, F + .12, -9.7], [4.4, .25, 10.4], DARK, 'Wood', { name: 'Lower tier' }), P('Block', [13.6, F + .35, -9.7], [2.4, .7, 10.4], DARK, 'Wood', { name: 'Upper tier' }),
      P('Block', [10.35, F + .6, -9.7], [.15, 1.2, 10.4], WOODC, 'Wood', { name: 'Jury rail' }), P('Block', [12.6, F + .6, -4.5], [4.4, 1.2, .15], WOODC, 'Wood', { name: 'Jury rail' }), ...jury]);
    const table = (x, name) => G(name, [P('Block', [0, .76, 0], [4.2, .08, 1.6], WOODC, 'Wood', { name: 'Table top' }), P('Block', [0, .37, -.7], [4, .74, .08], DARK, 'Wood', { name: 'Front panel' }),
      ...[-1.9, 1.9].map(sx => P('Block', [sx, .37, 0], [.1, .74, 1.4], DARK, 'Wood', { name: 'Leg' })), ...[-1.3, 0, 1.3].map(sx => seat([sx, 0, .85], PI, '#2b2b2b', 'Chair')),
      P('Block', [-.8, .82, -.1], [.6, .04, .45], '#f2f2f2', 'Plastic', { name: 'Papers', ...NC })], [x, F, -8]);
    const counsel = G('Counsel tables', [table(-6, 'Prosecution table'), table(3, 'Defense table'), P('Block', [-1.5, F + .6, -10.6], [.8, 1.2, .6], WOODC, 'Wood', { name: 'Lectern' })]);
    const bar = G('The bar', [P('Block', [-9.4, F + .55, -3.4], [17.2, 1.1, .15], WOODC, 'Wood', { name: 'Rail' }), P('Block', [9.4, F + .55, -3.4], [17.2, 1.1, .15], WOODC, 'Wood', { name: 'Rail' }),
      G('Bar gate', [P('Block', [.8, .5, 0], [1.6, 1, .1], WOODC, 'Wood', { name: 'Gate' })], [-.8, F, -3.4])]);
    const pews = [];
    for (let r = 0; r < 7; r++) for (const x of [-9.6, 9.6]) { const z = -1 + r * 1.55; pews.push(G(`Pew ${r + 1}`, [P('Block', [0, .45, 0], [14.6, .1, .55], WOODC, 'Wood', { name: 'Seat' }), P('Block', [0, .85, .3], [14.6, .8, .1], WOODC, 'Wood', { name: 'Back' }),
      P('Block', [-7.25, .45, 0], [.1, .9, .6], DARK, 'Wood', { name: 'End' }), P('Block', [7.25, .45, 0], [.1, .9, .6], DARK, 'Wood', { name: 'End' })], [x, F, z])); }
    const lights = [-15, -5, 5].flatMap(z => [-9, 9].map(x => G('Chandelier', [P('Cylinder', [0, F + 7.4, 0], [.06, 1.2, .06], '#2b2b2b', 'Metal', { name: 'Chain', ...NC }), P('Cylinder', [0, F + 6.7, 0], [1.2, .3, 1.2], '#c9a54a', 'Metal', { name: 'Lamp', ...NC }),
      P('Light', [0, F + 6.4, 0], [.5, .5, .5], '#fff1d6', 'Neon', { bright: 1.6, range: 20 })], [x, 0, z])));
    const courtroom = G('Courtroom', [judge, staff, witness, juryBox, counsel, bar, G('Gallery', pews), ...lights]);
    const roof = G('Roof', [P('Block', [0, F + H + .1, -2], [36.6, .2, 40.6], '#f3eee3', 'Plastic', { name: 'Ceiling' }), P('Block', [0, F + H + .5, -2], [37, .6, 41], '#8c8478', 'Concrete', { name: 'Roof' })]);
    return [base, portico, walls, lobby, courtroom, roof];
  };
  /* ---------- more city buildings: houses big and small, shops, a grocery store with an inside ---------- */
  {
    const PI = Math.PI, NC = { collide: false }, GLASS = '#9fb4c2';
    const glassAt = (x, y, z, w, h, side = 'z', name = 'Window') => side === 'z' ? P('Block', [x, y, z], [w, h, .06], GLASS, 'Glass', { name, ...NC }) : P('Block', [x, y, z], [.06, h, w], GLASS, 'Glass', { name, ...NC });
    /* a house: w wide, d deep, floors x 3 m, gable or flat roof, optional garage, porch and chimney. Walls are named "Walls", roof parts "Roof" */
    const house = o => {
      const { w, d, floors = 1, wall, mat = 'Smooth', roof = '#6b4a3a', roofMat = 'Shingles', door = '#5a3a24', flat = false, garage = false, porch = false, chimney = false, doors = [0], big = false } = o;
      const H = floors * 3, out = [P('Block', [0, H / 2, 0], [w, H, d], wall, mat, { name: 'Walls' })];
      if (flat) out.push(P('Block', [0, H + .2, 0], [w + .3, .4, d + .3], roof, 'Concrete', { name: 'Roof' }));
      else { const rh = Math.max(1.6, d * .32); out.push(P('Wedge', [0, H + rh / 2, -d / 4 - .05], [w + .4, rh, d / 2 + .3], roof, roofMat, { name: 'Roof', rot: [0, PI, 0] }), P('Wedge', [0, H + rh / 2, d / 4 + .05], [w + .4, rh, d / 2 + .3], roof, roofMat, { name: 'Roof' })); }
      if (chimney) out.push(P('Block', [w / 2 - 1.2, H + 1.6, -d / 4], [.8, 2.2, .8], '#8a4a3a', 'Brick', { name: 'Chimney' }));
      for (const dx of doors) out.push(P('Block', [dx, 1.15, d / 2 + .03], [1.1, 2.3, .06], door, 'Wood', { name: 'Front door', ...NC }), P('Block', [dx, .1, d / 2 + .5], [1.6, .2, 1], '#9b9890', 'Concrete', { name: 'Step' }));
      const n = Math.max(1, Math.floor((w - 1) / 2.6));
      for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
        const x = -w / 2 + (w / n) * (i + .5); if (f === 0 && doors.some(dx => Math.abs(dx - x) < 1.2)) continue;
        out.push(glassAt(x, f * 3 + 1.6, d / 2 + .03, big ? 2 : 1.2, big ? 1.9 : 1.3), glassAt(x, f * 3 + 1.6, -d / 2 - .03, 1.2, 1.3));
      }
      for (let f = 0; f < floors; f++) for (const s of [-1, 1]) out.push(glassAt(s * (w / 2 + .03), f * 3 + 1.6, 0, 1.2, 1.3, 'x'));
      if (porch) out.push(P('Block', [0, .15, d / 2 + 1.2], [Math.min(w - 1, 6), .3, 2.2], '#8b6a4a', 'Planks', { name: 'Porch' }),
        P('Block', [0, 2.9, d / 2 + 1.2], [Math.min(w - 1, 6) + .3, .15, 2.4], roof, roofMat, { name: 'Porch roof' }),
        ...[-1, 1].map(s => P('Block', [s * (Math.min(w - 1, 6) / 2 - .15), 1.55, d / 2 + 2.2], [.18, 2.5, .18], '#f2f2f2', 'Wood', { name: 'Porch post' })));
      if (garage) out.push(P('Block', [w / 2 + 2.3, 1.5, d / 2 - 3], [4.6, 3, 6], wall, mat, { name: 'Walls' }), P('Block', [w / 2 + 2.3, 3.1, d / 2 - 3], [4.8, .25, 6.2], roof, 'Concrete', { name: 'Roof' }),
        P('Block', [w / 2 + 2.3, 1.2, d / 2 + .03], [3.6, 2.4, .06], '#e8e8e8', 'Metal', { name: 'Garage door', ...NC }), P('Block', [w / 2 + 2.3, .05, d / 2 + 3], [3.8, .1, 6], '#6b6f75', 'Concrete', { name: 'Driveway' }));
      return out;
    };
    /* a small walk-in shop with a sign, an awning and a counter */
    const shop = (sign, awning, wallc = '#d9cfc0', mat = 'Brick', W = 10) => () => {
      const F = .2, h = W / 2;
      return [P('Block', [0, .1, 0], [W + .4, .2, 8.4], '#9b9890', 'Concrete', { name: 'Floor' }),
        ...wall('x', 4.1, -h - .2, h + .2, [{ c: -h / 2 - .1, w: h - 1.4, b: .7, t: 3, glass: true }, { c: 1.2, w: 1.4, b: F, t: 2.6 }, { c: h - 1.4, w: 1.8, b: .7, t: 3, glass: true }], wallc, mat, F, 4.2, .2, 'Front wall'),
        ...wall('x', -4.1, -h - .2, h + .2, [], wallc, mat, F, 4.2, .2, 'Back wall'), ...wall('z', -h - .1, -4, 4, [], wallc, mat, F, 4.2, .2, 'Side wall'), ...wall('z', h + .1, -4, 4, [], wallc, mat, F, 4.2, .2, 'Side wall'),
        P('Block', [0, 4.5, 0], [W + .6, .2, 8.6], '#6b6f75', 'Concrete', { name: 'Roof' }), P('Block', [0, 3.5, 5], [W + .4, .12, 1.6], awning, 'Fabric', { name: 'Awning', rot: [.25, 0, 0] }),
        P('Sign', [0, 4, 4.25], [Math.min(W - 2, 6), .8, .1], '#f2f2f2', 'Smooth', { name: 'Shop sign', text: sign, ...NC }),
        P('Block', [-h / 2, .7, -1], [3, 1, .8], '#6b4528', 'Wood', { name: 'Counter' }), P('Block', [-h / 2 - .4, 1.3, -1], [.5, .2, .4], '#1d1f22', 'Plastic', { name: 'Register' }),
        P('Block', [1.5, 1.1, -3.5], [4, 1.8, .6], '#d8d8d8', 'Metal', { name: 'Shelf' }), P('Block', [h - 1.4, 1, 1], [.6, 1.6, 2.4], '#d8d8d8', 'Metal', { name: 'Shelf' }),
        P('Light', [0, 3.8, 0], [.5, .5, .5], '#f4f7ff', 'Neon', { bright: 1.2, range: 10 })];
    };
    /* apartments: floors x 3.2 m, windows all round */
    const apartments = (floors, wallc, mat, W = 14, D = 12) => () => {
      const H = floors * 3.2, o = [P('Block', [0, H / 2, 0], [W, H, D], wallc, mat, { name: 'Building' }), P('Block', [0, H + .4, 0], [W + .3, .8, D + .3], '#8c8478', 'Concrete', { name: 'Roof' }),
        P('Block', [0, 1.4, D / 2 + .03], [2, 2.6, .06], '#4a3426', 'Wood', { name: 'Front door', ...NC }), P('Block', [0, 2.9, D / 2 + .8], [3.2, .15, 1.6], '#2e4a62', 'Metal', { name: 'Awning' })];
      const n = Math.floor((W - 1) / 2.8), m = Math.floor((D - 1) / 2.8);
      for (let f = 0; f < floors; f++) {
        for (let i = 0; i < n; i++) { const x = -W / 2 + (W / n) * (i + .5); if (!(f === 0 && Math.abs(x) < 1.6)) o.push(glassAt(x, f * 3.2 + 1.75, D / 2 + .03, 1.4, 1.5)); o.push(glassAt(x, f * 3.2 + 1.75, -D / 2 - .03, 1.4, 1.5)); }
        for (let i = 0; i < m; i++) { const z = -D / 2 + (D / m) * (i + .5); o.push(glassAt(W / 2 + .03, f * 3.2 + 1.75, z, 1.4, 1.5, 'x'), glassAt(-W / 2 - .03, f * 3.2 + 1.75, z, 1.4, 1.5, 'x')); }
      }
      return o;
    };
    const signed = (list, text, y, z, c = '#1d1f22', w = 6) => [...list, P('Sign', [0, y, z], [w, 1, .1], c, 'Smooth', { name: 'Sign', text, ...NC })];
    Object.assign(MODELS, {
      'Small house': () => house({ w: 8, d: 7, wall: '#e8d9b5', roof: '#7a3b2e' }),
      Cottage: () => house({ w: 7, d: 6, wall: '#f1ece0', roof: '#4f5b66', roofMat: 'Slate', door: '#2e6e4f', porch: true, chimney: true }),
      Bungalow: () => house({ w: 12, d: 8, wall: '#9fb7c9', roof: '#5a4636', porch: true }),
      Cabin: () => house({ w: 8, d: 7, wall: '#8b5a33', mat: 'Planks', roof: '#3d2b1f', chimney: true, porch: true }),
      'Two-storey house': () => house({ w: 10, d: 8, floors: 2, wall: '#d9c8a8', mat: 'Brick', roof: '#3f4652', roofMat: 'Slate', garage: true }),
      'Big house': () => house({ w: 14, d: 10, floors: 2, wall: '#f2f2f2', roof: '#2f3440', roofMat: 'Slate', door: '#1f3a6e', garage: true, porch: true, chimney: true }),
      'Modern house': () => house({ w: 12, d: 9, floors: 2, wall: '#fafafa', roof: '#3a3d42', flat: true, door: '#1d1f22', big: true, garage: true }),
      Duplex: () => house({ w: 14, d: 9, floors: 2, wall: '#c98f6b', mat: 'Brick', roof: '#4a4f57', doors: [-3.5, 3.5] }),
      Mansion: () => {
        const o = house({ w: 24, d: 14, floors: 3, wall: '#efe6d4', mat: 'Marble', roof: '#3b3f47', roofMat: 'Slate', door: '#3a2416', big: true, chimney: true, garage: true });
        o.push(...[-4.5, -1.5, 1.5, 4.5].map(x => P('Cylinder', [x, 3.1, 9.2], [.6, 6.2, .6], '#f2f2f2', 'Marble', { name: 'Column' })),
          P('Block', [0, 6.35, 8.6], [11, .3, 3.4], '#f2f2f2', 'Marble', { name: 'Portico roof' }), P('Block', [0, .15, 8.6], [11, .3, 3.4], '#d9d4c7', 'Marble', { name: 'Terrace' }),
          P('Cylinder', [0, .35, 15], [4, .7, 4], '#d9d4c7', 'Marble', { name: 'Fountain' }), P('Cylinder', [0, .72, 15], [3.4, .06, 3.4], '#2e86c1', 'Water', { name: 'Water', ...NC }), P('Cylinder', [0, 1.3, 15], [.4, 1.3, .4], '#d9d4c7', 'Marble', { name: 'Fountain top' }));
        return o;
      },
      'Corner store': shop('MARKET', '#2e7d4f', '#e6dccb'),
      Pharmacy: shop('PHARMACY', '#2e86c1', '#f2f2f2', 'Smooth', 12),
      Cafe: shop('CAFE', '#6b4528', '#e8d6bd'),
      Bakery: shop('BAKERY', '#d98c3a', '#f3e6cf'),
      'Small apartments': apartments(3, '#e3c26b', 'Brick'),
      'Tall apartments': apartments(10, '#cfc6b8', 'Concrete', 16, 14),
      Hotel: () => signed(apartments(8, '#b84a3a', 'Brick', 18, 14)(), 'HOTEL', 24.6, 7.1, '#f2c230', 7),
      Bank: () => [P('Block', [0, 3.5, 0], [14, 7, 12], '#d9d4c7', 'Marble', { name: 'Building' }), P('Block', [0, 7.3, 0], [14.6, .6, 12.6], '#c8c2b3', 'Marble', { name: 'Roof' }),
        ...[-4.5, -1.5, 1.5, 4.5].map(x => P('Cylinder', [x, 3.3, 6.9], [.7, 6.6, .7], '#efe9dc', 'Marble', { name: 'Column' })), P('Block', [0, 6.9, 6.9], [11, .5, 2], '#efe9dc', 'Marble', { name: 'Beam' }),
        P('Sign', [0, 6.9, 7.92], [5, .45, .05], '#c8c2b3', 'Marble', { name: 'Sign', text: 'BANK', ...NC }), P('Block', [0, 1.5, 6.03], [2.4, 2.8, .06], '#3a2416', 'Wood', { name: 'Front door', ...NC }),
        P('Block', [0, .15, 7.4], [12, .3, 3], '#c8c2b3', 'Marble', { name: 'Steps' })],
      Diner: () => [P('Block', [0, 2, 0], [16, 4, 8], '#d8dde3', 'Metal', { name: 'Building' }), P('Block', [0, 1.4, 4.03], [16, .3, .06], '#c4281c', 'Neon', { name: 'Stripe', ...NC }),
        ...[-6, -3, 3, 6].map(x => glassAt(x, 2.4, 4.04, 2.4, 1.3)), P('Block', [0, 1.3, 4.03], [1.4, 2.6, .06], '#bfe3f2', 'Glass', { name: 'Door', ...NC }),
        P('Block', [0, 4.15, 0], [16.4, .3, 8.4], '#8c8f94', 'Metal', { name: 'Roof' }), P('Sign', [0, 5, 0], [6, 1.4, .2], '#c4281c', 'Smooth', { name: 'Sign', text: 'DINER', ...NC })],
      School: () => signed([...apartments(2, '#b5553f', 'Brick', 30, 12)(), P('Cylinder', [-12, 5, 9], [.14, 10, .14], '#b8bcc2', 'Metal', { name: 'Flag pole' }), P('Block', [-11.2, 9.2, 9], [1.6, 1, .04], '#2e5ea8', 'Fabric', { name: 'Flag', ...NC })], 'SCHOOL', 5.4, 6.1, '#f2f2f2', 8),
      Warehouse: () => [P('Block', [0, 4, 0], [24, 8, 16], '#8c9aa6', 'Metal', { name: 'Building' }), P('Block', [0, 8.3, 0], [24.6, .6, 16.6], '#6b7680', 'Metal', { name: 'Roof' }),
        ...[-7, 0, 7].map(x => P('Block', [x, 2.2, 8.03], [4.4, 4.4, .06], '#d8d8d8', 'Metal', { name: 'Roll door', ...NC })), P('Block', [0, .5, 10], [24, 1, 4], '#9b9890', 'Concrete', { name: 'Loading dock' })],
      'Parking garage': () => { const o = []; for (let f = 0; f < 4; f++) { o.push(P('Block', [0, f * 3 + .15, 0], [20, .3, 30], '#9e9e9e', 'Concrete', { name: `Level ${f + 1}` }));
          if (f) for (const x of [-9.6, 9.6]) o.push(P('Block', [x, f * 3 + .65, 0], [.3, .7, 30], '#9e9e9e', 'Concrete', { name: 'Barrier' })); }
        for (const x of [-9.5, 0, 9.5]) for (const z of [-14, -7, 0, 7, 14]) o.push(P('Block', [x, 4.5, z], [.6, 9, .6], '#8c8c8c', 'Concrete', { name: 'Pillar' }));
        o.push(P('Sign', [0, 2.4, 15.2], [6, 1, .1], '#1f5fbf', 'Smooth', { name: 'Sign', text: 'PARKING', ...NC })); return o; },
      'Grocery store': () => {
        const F = .2, W = 32, D = 24, H = 6, o = [P('Block', [0, .1, 0], [W + .4, .2, D + .4], '#e6e6df', 'Tiles', { name: 'Floor' }),
          ...wall('x', D / 2, -W / 2 - .2, W / 2 + .2, [{ c: -9, w: 10, b: F + .3, t: F + 3.6, glass: true }, { c: 0, w: 3.2, b: F, t: F + 2.8 }, { c: 9, w: 10, b: F + .3, t: F + 3.6, glass: true }], '#e8e2d4', 'Brick', F, H, .3, 'Front wall'),
          ...wall('x', -D / 2, -W / 2 - .2, W / 2 + .2, [{ c: 12, w: 2, b: F, t: F + 2.6 }], '#e8e2d4', 'Brick', F, H, .3, 'Back wall'),
          ...wall('z', -W / 2 - .05, -D / 2, D / 2, [], '#e8e2d4', 'Brick', F, H, .3, 'Side wall'), ...wall('z', W / 2 + .05, -D / 2, D / 2, [], '#e8e2d4', 'Brick', F, H, .3, 'Side wall'),
          P('Block', [0, H + .4, 0], [W + .8, .4, D + .8], '#6b6f75', 'Concrete', { name: 'Roof' }), P('Block', [0, F + H - .3, 0], [W, .05, D], '#f4f4f0', 'Plastic', { name: 'Ceiling', ...NC }),
          P('Sign', [0, F + H - .9, D / 2 + .2], [12, 1.5, .1], '#2e7d4f', 'Smooth', { name: 'Store sign', text: 'GROCERY', ...NC }),
          P('Block', [0, F + 3.1, D / 2 + 1.5], [6, .2, 3], '#2e7d4f', 'Metal', { name: 'Entrance canopy' })];
        /* aisles: shelves with stock in many colours */
        const stock = ['#d9411e', '#f2c230', '#2e86c1', '#34c759', '#ff8a3d', '#b07cff', '#f2f2f2', '#7a5230', '#ff6b9a', '#1f5fbf'];
        let k = 0;
        [-10, -5, 0, 5, 10].forEach((x, a) => {
          const aisle = [P('Block', [0, 1.05, 0], [1.1, 2.1, 9], '#d8d8d8', 'Metal', { name: 'Shelf' })];
          for (const s of [-1, 1]) for (const y of [.45, 1.05, 1.65]) aisle.push(P('Block', [s * .66, y + .2, 0], [.25, .38, 8.6], stock[k++ % stock.length], 'Plastic', { name: 'Products', ...NC }));
          o.push(G(`Aisle ${a + 1}`, [...aisle, P('Sign', [0, 4.4, 4.8], [2.2, .55, .05], '#2e7d4f', 'Smooth', { name: 'Aisle sign', text: `AISLE ${a + 1}`, ...NC })], [x, F, -1.5]));
        });
        /* produce, fridges, checkouts, carts */
        const fruit = [['#d9411e', 'Apples'], ['#f2c230', 'Bananas'], ['#ff8a3d', 'Oranges'], ['#34c759', 'Limes']];
        o.push(G('Produce', fruit.flatMap(([c, n], i) => [P('Block', [0, .45, i * 2.3], [1.6, .9, 2], '#8b6a4a', 'Wood', { name: 'Crate' }),
          ...[-.4, .4].flatMap(x => [-.5, .5].map(z => P('Ball', [x, 1.05, i * 2.3 + z], [.5, .4, .5], c, 'Plastic', { name: n, ...NC })))]), [-14, F, -5]));
        o.push(G('Fridges', [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5].flatMap(x => [P('Block', [x, 1.1, 0], [4.6, 2.2, 1], '#f2f2f2', 'Smooth', { name: 'Fridge' }), P('Block', [x, 1.2, .52], [4.3, 1.9, .04], '#cfeaf6', 'Glass', { name: 'Fridge door', ...NC })]), [0, F, -D / 2 + .8]));
        o.push(G('Checkouts', [-11, -6.5, 6.5, 11].flatMap(x => [P('Block', [x, .5, 0], [1, 1, 3.4], '#4a4f57', 'Plastic', { name: 'Checkout' }), P('Block', [x, 1.02, -.2], [.8, .04, 2.8], '#1d1f22', 'Plastic', { name: 'Belt', ...NC }),
          P('Block', [x + .3, 1.2, 1.3], [.45, .35, .4], '#1d1f22', 'Plastic', { name: 'Register' }), P('Block', [x + .3, 1.6, 1.3], [.4, .3, .04], '#2e86c1', 'Neon', { name: 'Screen', ...NC })]), [0, F, 7]));
        o.push(G('Carts', [0, 1, 2].flatMap(i => [P('Block', [i * .7, .75, 0], [.6, .45, .9], '#b8bcc2', 'Metal', { name: 'Basket' }), P('Block', [i * .7, .3, 0], [.5, .05, .8], '#b8bcc2', 'Metal', { name: 'Base' }),
          P('Block', [i * .7, 1.05, .5], [.6, .05, .05], '#c4281c', 'Plastic', { name: 'Handle' })]), [-3.5, F, 10.3]));
        for (const [x, z] of [[-8, -4], [8, -4], [-8, 6], [8, 6]]) o.push(P('Light', [x, F + 5.2, z], [.5, .5, .5], '#f4f7ff', 'Neon', { bright: 1.3, range: 16 }));
        return o;
      }
    });
  }
  const MODEL_GROUPS = { Nature: ['Tree', 'Pine tree', 'Bush', 'Rock', 'Flowers'], Buildings: ['Furnished house', 'House', 'Tower', 'Stairs', 'Bridge', 'Fence', 'Road', 'Pool'], Furniture: ['Bench', 'Table', 'Chair', 'Lamp post', 'Car'], Vehicles: ['Police car'], Roads: ['Street', 'Intersection', 'Road only', 'Sidewalk', 'Crosswalk', 'Parking lot'], 'Street items': ['Traffic light', 'Street light', 'Stop sign', 'Street sign', 'Bus stop', 'Fire hydrant', 'Trash can', 'Mailbox', 'Parking meter', 'Planter'], 'City buildings': ['Courthouse', 'Police station', 'Fire station', 'Hospital', 'School', 'Bank', 'Hotel', 'Office tower', 'Apartment building', 'Small apartments', 'Tall apartments', 'Warehouse', 'Parking garage', 'Gas station'], Stores: ['Grocery store', 'Shop', 'Corner store', 'Pharmacy', 'Cafe', 'Bakery', 'Diner'], Houses: ['Small house', 'Cottage', 'Cabin', 'Bungalow', 'Townhouse', 'Two-storey house', 'Duplex', 'Modern house', 'Big house', 'Mansion'], Interior: ['Sofa', 'Armchair', 'Coffee table', 'Rug', 'Floor lamp', 'TV', 'Bookshelf', 'Potted plant', 'Painting', 'Kitchen counter', 'Wall cabinet', 'Stove', 'Kitchen sink', 'Fridge', 'Dining table', 'Bed', 'Nightstand', 'Wardrobe', 'Bathtub', 'Toilet', 'Bathroom sink', 'Open door'], Obby: ['Platform', 'Kill brick', 'Jump pad', 'Speed pad', 'Checkpoint', 'Finish', 'Spinner'] };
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
    'Furnished house': { d: 'A house with a living room, kitchen, bedroom and bathroom.', make: () => ({ title: 'Furnished house', world: { sky: 'Day', time: 15, fog: .1 }, parts: [
      base('Grass', '#5d9b46', 120), spawn([-3, .2, 10]), model('Furnished house', [0, 0, 0]),
      P('Block', [-3, .03, 9], [2, .06, 4], '#c8b89a', 'Cobblestone', { name: 'Path', collide: false }), model('Tree', [-12, 0, 8]), model('Tree', [11, 0, 9]), model('Bush', [2, 0, 8]), model('Bush', [-8, 0, 8]), model('Fence', [8, 0, 10]) ] }) },
    City: { d: 'Streets with traffic lights, a courthouse with a big courtroom, apartments, shops, a hospital, police and fire stations, houses and parked cars.', make: () => {
      const PI = Math.PI, K = root.CharacterKit, officer = K && (K.PRESETS.find(x => x.label === 'Officer') || {}).s;
      const ns = z => model('Street', [0, 0, z]), ew = x => model('Street', [x, 0, 0], [0, PI / 2, 0]);
      const car = (pos, ry, color, name = 'Car') => ({ ...P('Vehicle', pos, [2.2, 1.5, 4.4], color, 'Smooth', { name, rot: [0, ry, 0] }), kind: 'Car', top: 28 });
      const cop = (pos, ry) => ({ ...P('NPC', pos, [.8, 1.8, .8], '#a3a2a5', 'Plastic', { name: 'Cop', rot: [0, ry, 0] }), role: 'Friendly', health: 100, weapon: 'Pistol', skill: 'Normal', lines: ['Move along, citizen.'], char: officer || undefined });
      const parts = [base('Grass', '#5d9b46', 160), spawn([-12, .2, 32]),
        model('Intersection', [0, 0, 0]), ns(-18), ns(-38), ns(18), ns(38), ew(-18), ew(-38), ew(18), ew(38),
        model('Traffic light', [-6.5, .3, 6.5]), model('Traffic light', [6.5, .3, -6.5], [0, PI, 0]), model('Traffic light', [6.5, .3, 6.5], [0, PI / 2, 0]), model('Traffic light', [-6.5, .3, -6.5], [0, -PI / 2, 0]),
        ...[-22, -40, 22, 40].flatMap(v => [model('Street light', [7.6, .3, v], [0, -PI / 2, 0]), model('Street light', [v, .3, 7.6], [0, PI, 0])]),
        model('Courthouse', [31, 0, -34]), model('Apartment building', [-20, 0, -17]), model('Shop', [-37, 0, -13.2]), model('Office tower', [-31, 0, -42]),
        model('Police station', [-21, 0, 17], [0, PI, 0]), model('Gas station', [-40, 0, 18], [0, PI, 0]), model('Hospital', [25, 0, 19], [0, PI, 0]), model('Fire station', [40, 0, 42], [0, PI, 0]),
        ...[30, 37, 44].map(z => model('Townhouse', [15, 0, z], [0, -PI / 2, 0])), ...[-24, -32, -40].map(z => model('Townhouse', [-15, 0, z], [0, PI / 2, 0])),
        model('Bus stop', [-7.4, .3, 26], [0, PI / 2, 0]), model('Stop sign', [7.4, .3, 46], [0, -PI / 2, 0]), model('Street sign', [-7.6, .3, 7.6]),
        ...[[7.3, -13], [-7.3, 33], [-13, -7.3], [24, 7.3]].map(([x, z]) => model('Fire hydrant', [x, .3, z])),
        ...[[-7.5, -12], [7.5, 13], [-26, 7.5], [33, -7.5]].map(([x, z]) => model('Trash can', [x, .3, z])),
        model('Mailbox', [-7.5, .3, 16]), ...[-30, -36].map(x => model('Parking meter', [x, .3, -5.4])),
        ...[[-7.6, -30], [7.6, 30], [-30, -7.6], [30, 7.6], [-44, 7.6], [44, -7.6]].map(([x, z]) => model('Tree', [x, .3, z])),
        car([3, .1, 30], PI, '#d9411e'), car([-3, .1, -28], 0, '#2e86c1'), car([30, .1, 3], -PI / 2, '#f2c230'), car([-34, .1, -3], PI / 2, '#34c759'),
        model('Police car', [-24, .1, 2.6], [0, PI / 2, 0]), cop([-17, 0, 9.6], PI), cop([24, 0, -8.7], 0)];
      return { title: 'My city', world: { sky: 'Day', time: 15, fog: .08 }, parts };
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
    const jointOf = (rig, j) => j === 'head' ? rig.head : j === 'waist' ? rig.waist : rig[j].piv;
    function npc(p, opts) {
      const o = new T.Group(), K = root.CharacterKit;
      if (K && p.char) {
        ck = ck || K.create(T);
        const c = ck.build({ ...p.char, held: p.weapon !== 'None' ? 'None' : p.char.held, pose: 'Stand' });
        o.add(c.fig); o.userData.figure = c;
        /* a custom pose replaces standing still; walking, aiming and cutscenes still move the joints */
        if (p.pose) { const base = c.pose, ps = p.pose; c.pose = (t, name) => { base(t, name); if ((name || 'Stand') === 'Stand') for (const j in ps) jointOf(c.rig, j).rotation.set(...ps[j]); }; c.pose(0, 'Stand'); }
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
    /* GLTFLoader is loaded on first use, from next to three.js (the CDN, or vendor/ in the Game Kit) */
    let loaderP = null;
    function loader() {
      if (T.GLTFLoader) return Promise.resolve();
      return loaderP || (loaderP = new Promise((res, rej) => {
        const three = [...document.scripts].map(s => s.src).find(s => /three(\.min)?\.js(\?|$)/.test(s)) || 'https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js';
        const sc = document.createElement('script');
        sc.src = three.includes('/build/three') ? three.replace(/\/build\/three(\.min)?\.js.*$/, '/examples/js/loaders/GLTFLoader.js') : three.replace(/three(\.min)?\.js.*$/, 'GLTFLoader.js');
        sc.onload = () => T.GLTFLoader ? res() : rej(new Error('No loader')); sc.onerror = () => { loaderP = null; rej(new Error('The model loader could not be downloaded.')); };
        document.head.appendChild(sc);
      }));
    }
    const templates = {};
    function template(id) {
      return templates[id] || (templates[id] = (async () => {
        const r = await root.MapKit.Assets.get(id); if (!r) throw new Error('missing');
        await loader();
        const bin = atob(r.data.slice(r.data.indexOf(',') + 1)), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        const gltf = await new Promise((res, rej) => new T.GLTFLoader().parse(buf.buffer, '', res, rej));
        const scene = gltf.scene; scene.updateMatrixWorld(true);
        const box = new T.Box3().setFromObject(scene), size = box.getSize(new T.Vector3()), center = box.getCenter(new T.Vector3());
        scene.traverse(x => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; } });
        return { scene, size: [size.x, size.y, size.z].map(v => Math.max(v, 1e-4)), center };
      })().catch(e => { delete templates[id]; throw e; }));
    }
    const hideMat = new T.MeshBasicMaterial({ visible: false });
    /* an imported model: an invisible box the size of the part (so games collide with it and editors can click it) holding the model */
    function asset(p, opts) {
      const o = opts.plain ? new T.Group() : new T.Mesh(geometry('Block', p.size, 2), hideMat);
      const edge = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(...p.size)), new T.LineBasicMaterial({ color: 0x8a8a8a }));
      edge.userData.decor = true; o.add(edge);
      o.userData.loading = template(p.asset).then(tp => {
        o.remove(edge); edge.geometry.dispose(); edge.material.dispose();
        const m = tp.scene.clone(true); m.position.set(-tp.center.x, -tp.center.y, -tp.center.z);
        const fit = new T.Group(); fit.scale.set(p.size[0] / tp.size[0], p.size[1] / tp.size[1], p.size[2] / tp.size[2]); fit.add(m); o.add(fit);
        fit.userData.model = true;
      }, () => { edge.material.color.set(0xd9411e); o.userData.missing = true; });
      return o;
    }
    function buildPart(p, opts = {}) {
      let o;
      if (opts.skip && opts.skip.has(p.id)) { const g = new T.Group(); g.userData.skipped = p; return g; }
      if (p.shape === 'Group') { o = new T.Group(); for (const c of p.children) o.add(buildPart(c, opts)); }
      else if (p.shape === 'Asset') o = asset(p, opts);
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
      if (p.hidden && (opts.editor || opts.hideHidden)) o.visible = false;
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
    /* ---------- speed for big maps (used by the games) ----------
       mergeStatic(meshes): draws parts that never move as a few merged meshes, one per material per 64 m area.
         The original meshes stay in the scene for raycasting but are moved to layer 1, which cameras and
         shadows don't draw; their child decorations (sign text and so on) still draw.
       rayIndex(objects): one stand-in object for many parts that never move. Put it in a raycast list in their
         place, and a ray only tests the parts in the grid cells it passes through. */
    function mergeStatic(meshes, chunk = 64) {
      const groups = new Map();
      for (const o of meshes) {
        const m = o.material, g = o.geometry;
        if (!o.isMesh || !g || !g.attributes.position || Array.isArray(m) || !m || m.transparent || !m.visible || o.isSkinnedMesh || o.isInstancedMesh) continue;
        let vis = true; for (let x = o; x; x = x.parent) if (!x.visible) { vis = false; break; }
        if (!vis) continue;
        o.updateMatrixWorld(true);
        const e = o.matrixWorld.elements, key = m.uuid + (o.castShadow ? 's' : '') + (o.receiveShadow ? 'r' : '') + '|' + Math.floor(e[12] / chunk) + ',' + Math.floor(e[14] / chunk);
        let gr = groups.get(key); if (!gr) groups.set(key, gr = { m, cast: o.castShadow, recv: o.receiveShadow, list: [], n: 0 });
        gr.list.push(o); gr.n += g.index ? g.index.count : g.attributes.position.count;
      }
      const out = [], v = new T.Vector3(), nm = new T.Matrix3();
      for (const gr of groups.values()) {
        if (gr.list.length < 2) continue;
        const pos = new Float32Array(gr.n * 3), nor = new Float32Array(gr.n * 3), uv = new Float32Array(gr.n * 2); let k = 0;
        for (const o of gr.list) {
          const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, idx = g.index, cnt = idx ? idx.count : P.count;
          nm.getNormalMatrix(o.matrixWorld);
          for (let i = 0; i < cnt; i++, k++) {
            const j = idx ? idx.getX(i) : i;
            v.fromBufferAttribute(P, j).applyMatrix4(o.matrixWorld); pos[k * 3] = v.x; pos[k * 3 + 1] = v.y; pos[k * 3 + 2] = v.z;
            if (N) { v.fromBufferAttribute(N, j).applyMatrix3(nm).normalize(); nor[k * 3] = v.x; nor[k * 3 + 1] = v.y; nor[k * 3 + 2] = v.z; }
            if (U) { uv[k * 2] = U.getX(j); uv[k * 2 + 1] = U.getY(j); }
          }
          o.layers.set(1);
        }
        const bg = new T.BufferGeometry();
        bg.setAttribute('position', new T.BufferAttribute(pos, 3)); bg.setAttribute('normal', new T.BufferAttribute(nor, 3)); bg.setAttribute('uv', new T.BufferAttribute(uv, 2));
        bg.computeBoundingSphere(); bg.computeBoundingBox();
        const mesh = new T.Mesh(bg, gr.m); mesh.castShadow = gr.cast; mesh.receiveShadow = gr.recv; mesh.matrixAutoUpdate = false; mesh.userData.merged = true;
        mesh.raycast = () => {}; /* rays go to the original parts */
        out.push(mesh);
      }
      return out;
    }
    /* one BufferGeometry (position, normal, uv) holding many meshes in world space */
    /* the same shape with corners that share position, normal and uv stored once (cached per geometry) */
    const welded = new WeakMap();
    function weld(g, full) {
      const key = full ? 'f' : 'p', c = welded.get(g) || {}; if (c[key]) return c[key];
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, src = g.index, cnt = src ? src.count : P.count, map = new Map(), pos = [], nor = [], uv = [], index = [];
      const r = x => Math.round(x * 1e4);
      for (let i = 0; i < cnt; i++) {
        const j = src ? src.getX(i) : i;
        let k = r(P.getX(j)) + ',' + r(P.getY(j)) + ',' + r(P.getZ(j));
        if (full) k += ',' + (N ? r(N.getX(j)) + ',' + r(N.getY(j)) + ',' + r(N.getZ(j)) : '') + ',' + (U ? r(U.getX(j)) + ',' + r(U.getY(j)) : '');
        let n = map.get(k);
        if (n === undefined) { n = pos.length / 3; map.set(k, n); pos.push(P.getX(j), P.getY(j), P.getZ(j)); if (full) { if (N) nor.push(N.getX(j), N.getY(j), N.getZ(j)); else nor.push(0, 1, 0); if (U) uv.push(U.getX(j), U.getY(j)); else uv.push(0, 0); } }
        index.push(n);
      }
      const w = new T.BufferGeometry(); w.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); if (full) { w.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); w.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); } w.setIndex(index);
      c[key] = w; welded.set(g, c); return w;
    }
    function mergeGeometry(meshes, full = true) {
      /* indexed: each corner stored once. full=false keeps only positions (enough for collision) */
      meshes = meshes.map(o => ({ geometry: weld(o.geometry, full), matrixWorld: o.matrixWorld, updateMatrixWorld: () => o.updateMatrixWorld(true) }));
      let nv = 0, ni = 0; for (const o of meshes) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(nv * 3), nor = full ? new Float32Array(nv * 3) : null, uv = full ? new Float32Array(nv * 2) : null, ind = new Uint32Array(ni), v = new T.Vector3(), nm = new T.Matrix3();
      let k = 0, q = 0;
      for (const o of meshes) {
        const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, idx = g.index;
        o.updateMatrixWorld(true); nm.getNormalMatrix(o.matrixWorld);
        for (let j = 0; j < P.count; j++) {
          v.fromBufferAttribute(P, j).applyMatrix4(o.matrixWorld); pos[(k + j) * 3] = v.x; pos[(k + j) * 3 + 1] = v.y; pos[(k + j) * 3 + 2] = v.z;
          if (nor && N) { v.fromBufferAttribute(N, j).applyMatrix3(nm).normalize(); nor[(k + j) * 3] = v.x; nor[(k + j) * 3 + 1] = v.y; nor[(k + j) * 3 + 2] = v.z; }
          if (uv && U) { uv[(k + j) * 2] = U.getX(j); uv[(k + j) * 2 + 1] = U.getY(j); }
        }
        const cnt = idx ? idx.count : P.count;
        for (let i = 0; i < cnt; i++) ind[q++] = k + (idx ? idx.getX(i) : i);
        k += P.count;
      }
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(pos, 3)); if (nor) bg.setAttribute('normal', new T.BufferAttribute(nor, 3)); if (uv) bg.setAttribute('uv', new T.BufferAttribute(uv, 2));
      bg.setIndex(new T.BufferAttribute(ind, 1)); bg.computeBoundingSphere(); return bg;
    }
    function rayIndex(objects, cell = 8) {
      const grid = new Map(), big = [], box = new T.Box3(); let stamp = 0;
      for (const o of objects) {
        o.updateMatrixWorld(true); box.setFromObject(o); if (box.isEmpty()) continue;
        const x0 = Math.floor(box.min.x / cell), x1 = Math.floor(box.max.x / cell), z0 = Math.floor(box.min.z / cell), z1 = Math.floor(box.max.z / cell);
        if ((x1 - x0 + 1) * (z1 - z0 + 1) > 256) { big.push(o); continue; }
        for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x * 100003 + z; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(o); }
      }
      const proxy = new T.Object3D(); proxy.userData.rayIndex = true;
      const p = new T.Vector3();
      proxy.raycast = (rc, out) => {
        stamp++;
        const test = o => { if (o.userData.rayStamp === stamp) return; o.userData.rayStamp = stamp; o.raycast(rc, out); };
        for (const o of big) test(o);
        const r = rc.ray, far = Math.min(rc.far, 2000), step = cell * .5, n = Math.ceil(far / step);
        let lx = null, lz = null;
        for (let i = 0; i <= n; i++) {
          r.at(Math.min(far, i * step), p);
          const cx = Math.floor(p.x / cell), cz = Math.floor(p.z / cell); if (cx === lx && cz === lz) continue; lx = cx; lz = cz;
          for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const l = grid.get((cx + dx) * 100003 + cz + dz); if (l) for (const o of l) test(o); }
        }
      };
      return proxy;
    }
    /* resolves when every imported model inside obj has loaded (or failed) */
    const whenLoaded = obj => { const l = []; obj.traverse(o => { if (o.userData.loading) l.push(o.userData.loading); }); return Promise.all(l); };
    return { mergeGeometry, jointOf, mergeStatic, rayIndex, whenLoaded, template, gun, buildPart, buildMap, lighting, skyTexture, material, geometry, animate, dispose, lin, swatch };
  }

  root.MapKit = { NPC_JOINTS, Assets, Store, compact, GAME_SHAPES, ROLES, WEAPONS, SKILLS, PICKUPS, VEHICLES, STEP_DONE, STEP_HELP, NOT_MOVABLE, cleanStory, SHAPES, SHAPE_NAMES, SHAPE_SIZE, MATS, MAT_LIST, EFFECTS, EFFECT_HELP, MOTIONS, SKIES, MODELS, MODEL_GROUPS, TEMPLATES, LIMIT, clean, count, model, uid, create };
})(typeof window !== 'undefined' ? window : globalThis);
