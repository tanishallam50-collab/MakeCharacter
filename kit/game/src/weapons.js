/* The player's weapons: inventory, firing, reloading, aim-down-sights, spread bloom,
   headshots, damage falloff and pushing loose objects. Numbers live in CONFIG.weapons. */
import { CONFIG } from './config.js';
import { toC } from './world.js';
import * as audio from './audio.js';
const T = window.THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const ray = new T.Raycaster();
export const GUN_NAMES = ['Pistol', 'Rifle', 'Shotgun'];

export class Weapons {
  constructor(game) { this.game = game; this.inv = {}; this.order = []; this.current = null; this.cool = 0; this.reloading = 0; this.bloom = 0; this.mesh = null; this.shots = 0; this.hits = 0; }
  give(name, silent) {
    const W = CONFIG.weapons[name]; if (!W) return;
    if (!this.inv[name]) { this.inv[name] = { mag: W.mag, res: W.give }; this.order.push(name); } else this.inv[name].res += W.give;
    this.equip(name); if (!silent) this.game.hud.toast(`Picked up a ${name.toLowerCase()}`);
  }
  equip(name) {
    const fig = this.game.player.figure;
    if (this.mesh) { this.mesh.parent && this.mesh.parent.remove(this.mesh); this.mesh = null; }
    this.current = name && this.inv[name] ? name : null; this.reloading = 0;
    if (this.current) { this.mesh = this.game.world.kit.gun(this.current); this.mesh.rotation.x = Math.PI / 2; this.mesh.position.set(0, -.05, .02); fig.rig.rE.end.add(this.mesh); }
    this.game.hud.update();
  }
  cycle(dir = 1) { if (!this.order.length) return; const i = this.order.indexOf(this.current); this.equip(this.order[(i + dir + this.order.length) % this.order.length]); }
  reload() {
    const a = this.inv[this.current], W = CONFIG.weapons[this.current]; if (!a || this.reloading > 0 || a.mag >= W.mag || a.res <= 0) return;
    this.reloading = W.reload; audio.blip(300, 500, .1, .08); this.game.hud.update();
  }
  addAmmo(mags) { for (const w of this.order) this.inv[w].res += CONFIG.weapons[w].mag * mags; this.game.hud.update(); }
  update(dt, firing, aiming) {
    this.cool = Math.max(0, this.cool - dt); this.bloom = Math.max(0, this.bloom - dt * CONFIG.weapons.bloomRecovery * .05);
    if (this.reloading > 0) { this.reloading -= dt; if (this.reloading <= 0) { const a = this.inv[this.current], W = CONFIG.weapons[this.current], n = Math.min(W.mag - a.mag, a.res); a.mag += n; a.res -= n; } this.game.hud.update(); }
    if (!this.current || !firing.held) return;
    const W = CONFIG.weapons[this.current]; if (W.auto || firing.pressed) this.fire(aiming);
  }
  fire(aiming) {
    const g = this.game, W = CONFIG.weapons[this.current], a = this.inv[this.current];
    if (this.cool > 0 || this.reloading > 0) return;
    if (a.mag <= 0) { if (a.res > 0) this.reload(); else { g.hud.toast('Out of ammo'); this.cool = .4; } return; }
    a.mag--; this.cool = 1 / W.rate; this.shots++;
    const cam = g.camera, muzzle = this.mesh ? this.mesh.localToWorld(V(0, 0, this.mesh.userData.muzzle)) : cam.position.clone();
    g.effects.muzzle(muzzle); audio.shot(this.current); g.camCtl.kick(W.recoil * (aiming ? .5 : 1));
    g.npcs.hearShot(g.player.mover.pos, true);
    const spread = (W.spread + this.bloom) * (aiming ? CONFIG.weapons.aimSpreadScale : 1);
    this.bloom = Math.min(.06, this.bloom + W.bloom);
    const targets = g.solids.concat(g.vehMeshes, g.hitboxes.filter(h => !h.userData.player));
    const skipDist = cam.position.distanceTo(g.player.mover.pos.clone().add(V(0, 1.5, 0))) - .3;
    let hitEnemy = false, head = false;
    for (let k = 0; k < W.pellets; k++) {
      const dir = V(0, 0, -1).applyQuaternion(cam.quaternion);
      dir.x += (Math.random() - .5) * spread * 2; dir.y += (Math.random() - .5) * spread * 2; dir.z += (Math.random() - .5) * spread * 2; dir.normalize();
      ray.set(cam.position, dir); ray.far = W.range + 6;
      const h = ray.intersectObjects(targets, false).find(x => x.distance > skipDist);
      g.effects.tracer(muzzle, h ? h.point : cam.position.clone().addScaledVector(dir, W.range));
      if (!h) continue;
      const falloff = Math.max(.35, 1 - Math.max(0, h.distance - W.range * .5) / W.range);
      const o = h.object;
      if (o.userData.npc) {
        const n = o.userData.npc, isHead = h.point.y > n.mover.pos.y + 1.45;
        const dealt = W.damage * falloff * (isHead ? CONFIG.weapons.headshot : 1);
        if (g.npcs.hurt(n, dealt, dir)) { hitEnemy = true; head = head || isHead; }
        g.effects.spark(h.point, 0xffffff, 3);
      } else {
        g.effects.spark(h.point);
        let b = o; while (b && !b.userData.body && !b.userData.veh) b = b.parent;
        const body = b && (b.userData.veh ? b.userData.veh.body : b.userData.body);
        if (body && body.mass > 0) { body.wakeUp(); body.applyImpulse(toC(dir.clone().multiplyScalar(W.damage * (body.mass > 500 ? 3 : .9))), toC(h.point.clone().sub(V(body.position.x, body.position.y, body.position.z)))); }
      }
    }
    if (hitEnemy) { this.hits++; g.hud.hitMarker(head); audio.blip(head ? 1800 : 1400, head ? 2000 : 1600, .05, .06); }
    g.hud.update();
  }
}
