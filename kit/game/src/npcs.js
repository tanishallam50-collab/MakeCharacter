/* Characters placed in the Map Builder.
   Friendly characters talk (E) and flinch when shot. Enemies use a small state machine:
     idle -> (see or hear the player) -> combat -> (lose sight) -> search -> back home
   In combat they keep their distance for their weapon, strafe, shoot with skill-based accuracy,
   retreat when badly hurt, and warn enemies nearby. Defeated enemies fall over and fade out. */
import * as C from '../../vendor/cannon-es.js';
import { CONFIG } from './config.js';
import { Mover, firstHit } from './mover.js';
import * as audio from './audio.js';
const T = window.THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

export class Npcs {
  constructor(game) {
    this.game = game; this.list = [];
    for (const o of game.world.npcParts) {
      const p = o.userData.part, hb = o.userData.hitbox;
      const n = { p, o, id: p.id, fig: o.userData.figure, gun: o.userData.gun || null, hb, role: p.role, hp: p.health, maxHp: p.health, alive: true,
        mover: new Mover(game, o.position, hb), yaw: o.rotation.y, home: o.position.clone(), homeYaw: o.rotation.y,
        state: 'idle', alertT: 0, seen: null, cool: 1 + Math.random(), react: 0, anim: 0, down: 0, strafe: Math.random() < .5 ? 1 : -1, strafeT: 0, wander: null, wanderT: 2 + Math.random() * 4, bub: null, shouted: false };
      hb.userData.npc = n; game.hitboxes.push(hb);
      n.body = new C.Body({ type: C.Body.KINEMATIC, shape: new C.Box(new C.Vec3(.35, .9, .35)), collisionFilterGroup: 8, collisionFilterMask: 1 | 4 });
      n.body.userData = { npc: n }; n.body.position.set(n.home.x, n.home.y + .9, n.home.z); game.world.physics.addBody(n.body);
      this.list.push(n);
    }
  }
  enemies() { return this.list.filter(n => n.role === 'Enemy'); }
  byId(id) { return this.list.find(n => n.id === id); }
  say(n, text, t = 2.6) { n.bub = { text, t }; }
  /* gunshots alert enemies who can hear them */
  hearShot(at, byPlayer) {
    if (!byPlayer) return;
    for (const n of this.list) {
      if (!n.alive) continue;
      const d = n.mover.pos.distanceTo(at);
      if (n.role === 'Enemy' && d < CONFIG.enemies.hearing && n.state !== 'combat') { n.state = 'search'; n.seen = at.clone(); n.alertT = CONFIG.enemies.forgetAfter; }
      if (n.role !== 'Enemy' && d < 12 && !n.cower) { n.cower = 3; if (Math.random() < .5) this.say(n, ['Whoa!', 'Careful!', 'What was that?'][Math.floor(Math.random() * 3)]); }
    }
  }
  /* returns true when the hit counts (enemies) */
  hurt(n, dmg, dir) {
    if (!n.alive) return false;
    const g = this.game;
    if (n.role !== 'Enemy') { this.say(n, ['Hey! Watch it!', 'Ow! What was that for?', 'Stop that!'][Math.floor(Math.random() * 3)]); n.cower = 2; return false; }
    n.hp -= dmg; n.flinch = .15; this.alert(n, g.player.mover.pos);
    if (n.hp <= 0) {
      n.alive = false; n.down = 0; n.fallYaw = dir ? Math.atan2(dir.x, dir.z) : n.yaw + Math.PI;
      g.hitboxes.splice(g.hitboxes.indexOf(n.hb), 1); g.world.physics.removeBody(n.body);
      g.stats.defeated++; g.emit('defeat', n.id); audio.blip(300, 120, .25, .12);
    }
    return true;
  }
  alert(n, at, spread = true) {
    if (!n.alive || n.role !== 'Enemy') return;
    const was = n.state; n.state = 'combat'; n.seen = at.clone(); n.alertT = CONFIG.enemies.forgetAfter;
    if (was !== 'combat') { n.react = CONFIG.enemies.reaction[n.p.skill] || .5; if (!n.shouted && n.p.lines.length) { this.say(n, n.p.lines[Math.floor(Math.random() * n.p.lines.length)]); n.shouted = true; } }
    if (spread) for (const m of this.list) if (m !== n && m.alive && m.role === 'Enemy' && m.state !== 'combat' && m.mover.pos.distanceTo(n.mover.pos) < CONFIG.enemies.shareAlert) this.alert(m, at, false);
  }
  canSee(n, target) {
    const eye = n.mover.pos.clone().add(V(0, 1.6, 0)), d = target.clone().sub(eye), len = d.length();
    if (len > CONFIG.enemies.sight) return false;
    /* enemies see in front of them (and always very close) */
    const fwd = V(Math.sin(n.yaw), 0, Math.cos(n.yaw)), flat = V(d.x, 0, d.z).normalize();
    if (len > 4 && n.state === 'idle' && fwd.dot(flat) < -.2) return false;
    return !firstHit(eye, d.normalize(), len - .5, this.game.solids);
  }
  update(dt, t) {
    const g = this.game, E = CONFIG.enemies, P = g.player;
    for (const n of this.list) {
      if (!n.o.parent) continue;
      if (!n.alive) { this.fall(n, dt); continue; }
      if (n.bub) { n.bub.t -= dt; if (n.bub.t <= 0) n.bub = null; }
      const tgt = P.car ? V(P.car.body.position.x, P.car.body.position.y + 1, P.car.body.position.z) : P.mover.pos.clone().add(V(0, 1.2, 0));
      const toP = V(tgt.x - n.mover.pos.x, 0, tgt.z - n.mover.pos.z), dist = toP.length();
      let wish = V(), aim = false;
      const frozen = g.cutscene || g.dialogue.open || P.ko > 0;
      if (n.role === 'Enemy' && !frozen) {
        const sees = dist < E.sight && this.canSee(n, tgt);
        if (sees) this.alert(n, tgt); else if (n.state === 'combat') { n.alertT -= dt; if (n.alertT < E.forgetAfter - 2) n.state = 'search'; }
        if (n.state === 'search') { n.alertT -= dt; const d = n.seen.clone().sub(n.mover.pos).setY(0); if (d.length() > 1.2) { wish = d.normalize().multiplyScalar(E.speed * .7); n.yaw = Math.atan2(wish.x, wish.z); } if (n.alertT <= 0) n.state = 'return'; }
        if (n.state === 'return') { const d = n.home.clone().sub(n.mover.pos).setY(0); if (d.length() > 1) { wish = d.normalize().multiplyScalar(2.2); n.yaw = Math.atan2(wish.x, wish.z); } else { n.state = 'idle'; n.shouted = false; } }
        if (n.state === 'idle') {
          /* wander a little around home */
          n.wanderT -= dt;
          if (n.wanderT <= 0) { n.wanderT = 3 + Math.random() * 5; n.wander = Math.random() < .5 ? null : n.home.clone().add(V((Math.random() - .5) * 2 * E.patrolRadius, 0, (Math.random() - .5) * 2 * E.patrolRadius)); }
          if (n.wander) { const d = n.wander.clone().sub(n.mover.pos).setY(0); if (d.length() > .8) { wish = d.normalize().multiplyScalar(1.4); n.yaw = Math.atan2(wish.x, wish.z); } else n.wander = null; }
          else { let d = n.homeYaw - n.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; n.yaw += d * Math.min(1, dt * 2); }
        }
        if (n.state === 'combat') {
          n.yaw = Math.atan2(toP.x, toP.z); aim = n.p.weapon !== 'None';
          const keep = E.keepDistance[n.p.weapon] || 1.1, hurt = n.hp / n.maxHp < E.retreatBelow;
          const toward = toP.clone().normalize(), side = V(toward.z, 0, -toward.x);
          if (hurt && dist < keep + 8) wish = toward.clone().multiplyScalar(-E.speed);
          else if (dist > keep + 2 || !sees) wish = (sees ? toward : n.seen.clone().sub(n.mover.pos).setY(0).normalize()).multiplyScalar(dist > keep + 8 ? E.speed : E.speed * .7);
          else if (aim) { n.strafeT -= dt; if (n.strafeT <= 0) { n.strafe *= -1; n.strafeT = 1 + Math.random() * 1.5; } wish = side.multiplyScalar(n.strafe * E.strafe); }
          n.react -= dt; n.cool -= dt;
          if (sees && n.react <= 0 && n.cool <= 0) this.attack(n, dist, tgt);
        }
      } else if (n.role !== 'Enemy') {
        if (n.cower > 0) { n.cower -= dt; const away = n.mover.pos.clone().sub(P.mover.pos).setY(0); if (away.length() < 8) wish = away.normalize().multiplyScalar(3.5); n.yaw = Math.atan2(wish.x || .001, wish.z || .001); }
        else if (dist < 4 && !P.car) { const want = Math.atan2(toP.x, toP.z); let d = want - n.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; n.yaw += d * Math.min(1, dt * 4); }
      }
      const old = n.mover.pos.clone(); n.mover.move(wish, dt);
      if (n.mover.pos.y < g.world.lowest) { n.mover.pos.copy(n.home); n.mover.vy = 0; }
      n.o.position.copy(n.mover.pos); n.o.rotation.set(0, n.yaw, 0);
      n.body.position.set(n.mover.pos.x, n.mover.pos.y + .9, n.mover.pos.z); n.body.velocity.set((n.mover.pos.x - old.x) / dt, (n.mover.pos.y - old.y) / dt, (n.mover.pos.z - old.z) / dt);
      const moving = wish.lengthSq() > .1; if (moving) n.anim += dt * wish.length() / 2.4;
      if (n.fig) {
        n.fig.pose(moving ? n.anim : t, moving ? 'Walk' : 'Stand'); const r = n.fig.rig;
        if (aim) { r.rA.piv.rotation.set(-1.45, 0, .08); r.rE.piv.rotation.set(-.05, 0, 0); }
        if (n.punch > 0) { n.punch -= dt; r.rA.piv.rotation.set(-1.5, 0, .1); r.rE.piv.rotation.set(0, 0, 0); }
        if (n.flinch > 0) { n.flinch -= dt; r.waist.rotation.x = -.25; }
      }
    }
  }
  attack(n, dist, tgt) {
    const g = this.game, E = CONFIG.enemies, W = CONFIG.weapons[n.p.weapon];
    if (!W) { if (dist < 1.5) { n.cool = .8; n.punch = .25; g.player.hurt(E.punch, n.mover.pos); } return; }
    n.cool = 1 / W.rate * (n.p.skill === 'Easy' ? 2.6 : n.p.skill === 'Hard' ? 1.4 : 1.9) + Math.random() * .4;
    const P = g.player, moving = P.car ? Math.min(1, P.car.body.velocity.length() / 15) : (P.moving ? .6 : 0);
    const chance = (E.accuracy[n.p.skill] || .38) * (1 - Math.min(.6, dist / 60)) * (1 - moving * .45) * (W.pellets > 1 && dist > 12 ? .5 : 1);
    const from = n.gun ? n.gun.localToWorld(V(0, 0, n.gun.userData.muzzle)) : n.mover.pos.clone().add(V(0, 1.4, 0));
    const hit = Math.random() < chance, end = hit ? tgt : tgt.clone().add(V((Math.random() - .5) * 3, (Math.random() - .2) * 2, (Math.random() - .5) * 3));
    g.effects.tracer(from, end, 0xffb0a0); audio.shot(n.p.weapon, dist);
    if (hit) g.player.hurt(W.damage * (W.pellets > 1 ? 2.2 : 1) * E.damageScale, n.mover.pos);
  }
  fall(n, dt) {
    n.down += dt; const k = Math.min(1, n.down / .45);
    n.o.rotation.set(0, n.yaw, 0); n.o.rotateX(-k * Math.PI / 2 * .96); n.o.position.copy(n.mover.pos).add(V(0, k * .15, 0));
    if (n.down > 4) { n.o.position.y -= (n.down - 4) * .6; if (n.down > 6) this.game.scene.remove(n.o); }
  }
  /* after a cutscene: characters it moved stay where it left them */
  place(id, pos, yaw) { const n = this.byId(id); if (!n || !n.alive) return; n.mover.pos.copy(pos); n.yaw = yaw; n.home.copy(pos); n.homeYaw = yaw; n.o.position.copy(pos); n.o.rotation.set(0, yaw, 0); }
}
