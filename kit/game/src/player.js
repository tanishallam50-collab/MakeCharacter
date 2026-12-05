/* The player: movement, aiming pose, health (slowly regenerates after a few seconds),
   pickups, touch effects from the Map Builder (kill, bounce, speed, checkpoint, win),
   talking (E), getting in and out of cars (E), and being knocked out. */
import * as C from '../../vendor/cannon-es.js';
import { CONFIG } from './config.js';
import { Mover, firstHit, partOf } from './mover.js';
import * as audio from './audio.js';
const T = window.THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

export class Player {
  constructor(game, character) {
    this.game = game;
    const ck = window.CharacterKit.create(T);
    this.figure = ck.build({ ...character, held: 'None', pose: 'Stand' });
    this.holder = new T.Group(); this.holder.add(this.figure.fig); game.scene.add(this.holder);
    const hb = new T.Mesh(new T.BoxGeometry(.7, 1.8, .6), new T.MeshBasicMaterial()); hb.position.y = .9; hb.visible = false; hb.userData.hitbox = true; hb.userData.player = true;
    this.holder.add(hb); this.hitbox = hb; game.hitboxes.push(hb);
    this.mover = new Mover(game, game.world.spawn, hb);
    this.body = new C.Body({ type: C.Body.KINEMATIC, shape: new C.Box(new C.Vec3(.35, .9, .35)), collisionFilterGroup: 2, collisionFilterMask: 1 });
    game.world.physics.addBody(this.body);
    this.hp = CONFIG.player.maxHealth; this.sinceHurt = 99; this.ko = 0; this.check = null; this.boost = 0; this.face = 0; this.anim = 0; this.car = null; this.moving = false;
    this.coins = 0; this.keys = 0;
  }
  get weapon() { return this.game.weapons.current; }
  get position() { return this.car ? V(this.car.body.position.x, this.car.body.position.y, this.car.body.position.z) : this.mover.pos; }
  hurt(d, from) {
    if (this.hp <= 0 || this.game.finished || this.game.cutscene) return;
    if (this.car) d *= .5;
    this.hp = Math.max(0, this.hp - d); this.sinceHurt = 0;
    this.game.hud.damage(from); this.game.hud.update();
    if (this.hp <= 0) this.knockOut();
  }
  knockOut() { this.ko = 2.4; if (this.car) this.leaveCar(); this.game.hud.showKo(true); for (const n of this.game.npcs.list) if (n.state === 'combat') { n.state = 'return'; } }
  respawn() {
    this.mover.pos.copy(this.check || this.game.world.spawn); this.mover.vy = 0; this.mover.stand = null; this.hp = CONFIG.player.maxHealth;
    this.game.hud.showKo(false); this.game.hud.update();
  }
  interactTarget() {
    const g = this.game; if (this.car) return { kind: 'exit' };
    let best = null, bd = 3.2;
    for (const n of g.npcs.list) if (n.alive && n.role !== 'Enemy') { const d = n.mover.pos.distanceTo(this.mover.pos); if (d < bd) { bd = d; best = { kind: 'talk', n }; } }
    const c = g.vehicles.near(this.mover.pos); if (c && !best) best = { kind: 'car', c };
    return best;
  }
  interact() {
    const g = this.game, t = this.interactTarget(); if (!t) return;
    if (t.kind === 'exit') this.leaveCar();
    else if (t.kind === 'car') this.enterCar(t.c);
    else if (t.kind === 'talk') {
      const n = t.n; n.yaw = Math.atan2(this.mover.pos.x - n.mover.pos.x, this.mover.pos.z - n.mover.pos.z);
      const lines = n.p.lines.length ? n.p.lines : ['Hi!'];
      g.dialogue.say(lines.map(text => ({ who: n.p.name, text })), () => g.emit('talk', n.id));
    }
  }
  enterCar(c) {
    const g = this.game; this.car = c; this.holder.visible = false; g.world.physics.removeBody(this.body); g.hitboxes.splice(g.hitboxes.indexOf(this.hitbox), 1);
    if (g.weapons.mesh) g.weapons.mesh.visible = false;
    g.camCtl.yaw = c.o.rotation.y + Math.PI; g.emit('drive', c.id); g.hud.update(); audio.blip(200, 260, .2, .1);
  }
  leaveCar() {
    const g = this.game, c = this.car; if (!c) return; this.car = null; g.vehicles.park(c);
    const q = new T.Quaternion(c.body.quaternion.x, c.body.quaternion.y, c.body.quaternion.z, c.body.quaternion.w), side = V(1, 0, 0).applyQuaternion(q).setY(0).normalize();
    const at = V(c.body.position.x, c.body.position.y, c.body.position.z).addScaledVector(side, c.p.size[0] / 2 + .8);
    if (firstHit(V(c.body.position.x, c.body.position.y + 1, c.body.position.z), side, c.p.size[0] / 2 + 1.2, g.solids)) at.addScaledVector(side, -(c.p.size[0] + 1.6));
    this.mover.pos.copy(at).add(V(0, .6, 0)); this.mover.vy = 0; this.holder.visible = true; g.world.physics.addBody(this.body); g.hitboxes.push(this.hitbox);
    if (g.weapons.mesh) g.weapons.mesh.visible = true; g.hud.update();
  }
  update(dt, t, input) {
    const g = this.game, P = CONFIG.player, cam = g.camCtl;
    if (this.ko > 0) { this.ko -= dt; if (this.ko <= 0) this.respawn(); return; }
    this.sinceHurt += dt; if (this.sinceHurt > P.regenDelay && this.hp < P.maxHealth && this.hp > 0) { this.hp = Math.min(P.maxHealth, this.hp + P.regenPerSecond * dt); g.hud.update(); }
    if (this.car) { g.hud.speed(g.vehicles.drive(this.car, input, dt)); return; }
    const locked = g.dialogue.open;
    const aiming = !!this.weapon && !locked && input.down('aim');
    const fw = V(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)), rt = V(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw));
    const wish = locked ? V() : fw.multiplyScalar(input.move.y).add(rt.multiplyScalar(input.move.x));
    const speed = (input.down('run') && !aiming ? P.run : P.walk) * (t < this.boost ? 1.7 : 1) * (aiming ? P.aimSpeed : this.weapon ? .9 : 1);
    if (wish.lengthSq() > 0) wish.multiplyScalar(speed);
    const old = this.mover.pos.clone(), res = this.mover.move(wish, dt, { jump: !locked && input.pressed('jump') });
    if (res.jumped) audio.blip(300, 420, .08, .05);
    const gp = res.ground;
    if (gp) {
      if (gp.effect === 'Kill') this.hurt(999);
      if (gp.effect === 'Bounce') this.mover.vy = 16;
      if (gp.effect === 'Speed') { if (t > this.boost - 3.8) g.hud.toast('Speed boost!'); this.boost = t + 4; }
      if (gp.effect === 'Checkpoint') { const c = this.mover.groundHit.point.clone().add(V(0, .1, 0)); if (!this.check || this.check.distanceTo(c) > 3) { this.check = c; g.hud.toast('Checkpoint'); g.saveProgress(); } }
      if (gp.effect === 'Win') g.finish(g.map.story.end || 'You reached the finish!', 'You made it!');
    }
    if (res.wall) { const wp = partOf(res.wall.object); if (wp && wp.effect === 'Kill') this.hurt(999); }
    if (this.mover.pos.y < g.world.lowest) this.hurt(999);
    this.moving = wish.lengthSq() > .1;
    if (this.weapon) this.face = cam.yaw + Math.PI; else if (this.moving) this.face = Math.atan2(wish.x, wish.z);
    let d = this.face - this.holder.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    this.holder.rotation.y += d * Math.min(1, dt * 14); this.holder.position.copy(this.mover.pos);
    this.body.position.set(this.mover.pos.x, this.mover.pos.y + .9, this.mover.pos.z);
    this.body.velocity.set((this.mover.pos.x - old.x) / dt, (this.mover.pos.y - old.y) / dt, (this.mover.pos.z - old.z) / dt);
    if (this.moving) this.anim += dt * wish.length() / 2.6;
    this.figure.pose(this.moving ? this.anim : t, this.mover.air ? 'Cheer' : this.moving ? 'Walk' : 'Stand');
    if (this.weapon) { const r = this.figure.rig; r.rA.piv.rotation.set(-1.45 - cam.pitch * .8, 0, .08); r.rE.piv.rotation.set(-.05, 0, 0); r.head.rotation.x = cam.pitch * .5; }
    /* pickups */
    for (const k of g.world.pickups) {
      if (k.taken) continue; const item = k.o.userData.item; item.rotation.y += dt * 2; item.position.y = .6 + Math.sin(t * 2.5) * .08;
      if (k.o.position.distanceTo(this.mover.pos) > 1.3) continue;
      const p = k.p; if (p.kind === 'Health' && this.hp >= P.maxHealth) continue;
      this.take(k);
    }
    g.weapons.update(dt, { held: !locked && input.down('fire'), pressed: !locked && input.pressed('fire') }, aiming);
  }
  take(k, silent) {
    const g = this.game, p = k.p; k.taken = true; k.o.visible = false; g.emit('collect', p.id); if (!silent) audio.blip(700, 1200);
    if (CONFIG.weapons[p.kind]) g.weapons.give(p.kind, silent);
    else if (p.kind === 'Health') { this.hp = Math.min(CONFIG.player.maxHealth, this.hp + CONFIG.pickups.health); if (!silent) g.hud.toast(`+${CONFIG.pickups.health} health`); }
    else if (p.kind === 'Ammo') { g.weapons.addAmmo(CONFIG.pickups.ammoMags); if (!silent) g.hud.toast(g.weapons.order.length ? 'More ammo' : 'Ammo (find a weapon to use it)'); }
    else if (p.kind === 'Coin') this.coins++;
    else if (p.kind === 'Key') { this.keys++; if (!silent) g.hud.toast('Got a key'); }
    g.hud.update();
  }
}
