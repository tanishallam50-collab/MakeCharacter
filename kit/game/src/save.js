/* Progress for each map, kept in the browser: story step, checkpoint, health, weapons and ammo,
   coins and keys, which pickups were taken and which enemies were defeated. */
const key = mapTitle => 'kitSave:' + mapTitle;

export function hasSave(map) { try { return !!localStorage.getItem(key(map.title)); } catch (e) { return false; } }
export function clearSave(map) { try { localStorage.removeItem(key(map.title)); } catch (e) {} }

export function save(game) {
  const p = game.player, pos = p.check || p.mover.pos;
  const data = { step: Math.max(0, game.story.i), pos: [pos.x, pos.y, pos.z], hp: p.hp, coins: p.coins, keys: p.keys,
    inv: game.weapons.inv, order: game.weapons.order, current: game.weapons.current,
    taken: game.world.pickups.filter(k => k.taken).map(k => k.p.id), defeated: game.npcs.list.filter(n => !n.alive).map(n => n.id), time: game.elapsed };
  try { localStorage.setItem(key(game.map.title), JSON.stringify(data)); } catch (e) {}
}

export function load(game) {
  let d; try { d = JSON.parse(localStorage.getItem(key(game.map.title)) || 'null'); } catch (e) {} if (!d) return 0;
  const p = game.player, T = window.THREE;
  if (Array.isArray(d.pos)) { p.mover.pos.set(...d.pos); p.check = p.mover.pos.clone(); }
  p.hp = d.hp || 100; p.coins = d.coins || 0; p.keys = d.keys || 0;
  for (const k of game.world.pickups) if ((d.taken || []).includes(k.p.id)) { k.taken = true; k.o.visible = false; game.emit('collect', k.p.id); }
  for (const n of game.npcs.list) if ((d.defeated || []).includes(n.id)) { n.alive = false; n.down = 10; game.scene.remove(n.o); game.hitboxes.splice(game.hitboxes.indexOf(n.hb), 1); game.world.physics.removeBody(n.body); game.emit('defeat', n.id); }
  for (const w of d.order || []) if (d.inv && d.inv[w]) { game.weapons.inv[w] = d.inv[w]; game.weapons.order.push(w); }
  if (d.current) game.weapons.equip(d.current);
  game.elapsed = d.time || 0;
  return d.step || 0;
}
