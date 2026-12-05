/* Walking for the player and characters: rays against the map instead of a physics body,
   which keeps movement crisp. Handles walls, slopes, stepping up ledges, gravity,
   coyote time (jump just after leaving a ledge), jump buffering and riding moving platforms. */
import { CONFIG } from './config.js';
const T = window.THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const ray = new T.Raycaster(), nrm = new T.Vector3();

export function partOf(o) { while (o && !o.userData.part) o = o.parent; return o && o.userData.part; }
export function firstHit(origin, dir, far, list, skip) {
  ray.set(origin, dir); ray.far = far;
  for (const h of ray.intersectObjects(list, false)) if (h.object !== skip) return h;
  return null;
}

export class Mover {
  constructor(game, pos, skip) {
    this.game = game; this.pos = pos.clone(); this.vy = 0; this.ground = null; this.groundHit = null; this.stand = null;
    this.skip = skip; this.sinceGround = 0; this.jumpQueued = 0; this.air = false;
  }
  /* wish: horizontal velocity (m/s). opts.jump: jump pressed this frame. Returns what was hit. */
  move(wish, dt, opts = {}) {
    const P = CONFIG.player, g = this.game, res = { wall: null, ground: null, landed: false, jumped: false };
    if (this.stand) this.pos.copy(this.stand.obj.localToWorld(this.stand.local.clone()));
    const walls = g.solids.concat(g.vehMeshes, g.hitboxes), floors = g.solids.concat(g.vehMeshes);
    if (this.air) wish.multiplyScalar(P.airControl);
    if (wish.lengthSq() > 0) {
      const dir = wish.clone().normalize(), sp = wish.length();
      for (const h of [.25, .95, 1.55]) {
        const hit = firstHit(this.pos.clone().add(V(0, h, 0)), dir, P.radius + sp * dt + .05, walls, this.skip); if (!hit) continue;
        /* low obstacles are stepped onto */
        if (h < .5 && !hit.object.userData.hitbox && !firstHit(this.pos.clone().add(V(0, P.stepHeight + .05, 0)), dir, P.radius + sp * dt + .1, walls, this.skip)) continue;
        nrm.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
        if (nrm.y > P.maxSlope && !hit.object.userData.hitbox) continue;
        res.wall = hit; const nh = V(nrm.x, 0, nrm.z); if (nh.lengthSq() < 1e-6) continue; nh.normalize();
        const d = wish.dot(nh); if (d < 0) wish.addScaledVector(nh, -d);
        if (hit.distance < P.radius) this.pos.addScaledVector(nh, P.radius - hit.distance);
      }
    }
    this.pos.x += wish.x * dt; this.pos.z += wish.z * dt;
    if (opts.jump) this.jumpQueued = P.jumpBuffer;
    this.jumpQueued = Math.max(0, this.jumpQueued - dt);
    this.vy -= (opts.gravity ?? P.gravity) * dt;
    const gh = firstHit(this.pos.clone().add(V(0, P.stepHeight, 0)), V(0, -1, 0), P.stepHeight + Math.max(0, -this.vy * dt) + .06, floors, this.skip);
    this.stand = null;
    const steep = gh && (nrm.copy(gh.face.normal).transformDirection(gh.object.matrixWorld).y < P.maxSlope - .15);
    if (gh && this.vy <= 0 && !steep) {
      res.landed = this.air; this.pos.y = gh.point.y; this.vy = 0; this.air = false; this.sinceGround = 0;
      this.ground = partOf(gh.object); this.groundHit = gh; res.ground = this.ground;
      let o = gh.object; while (o && !(o.userData.part && o.userData.part.motion && o.userData.part.motion !== 'None')) o = o.parent === g.world.root || o.parent === g.scene ? null : o.parent;
      if (o) this.stand = { obj: o, local: o.worldToLocal(this.pos.clone()) };
    } else {
      this.sinceGround += dt; this.ground = null; this.groundHit = null; this.air = true;
      if (this.vy > 0 && firstHit(this.pos.clone().add(V(0, 1.6, 0)), V(0, 1, 0), this.vy * dt + .1, g.solids, this.skip)) this.vy = 0;
    }
    if (this.jumpQueued > 0 && (this.sinceGround < P.coyoteTime) && this.vy <= 0) { this.vy = opts.jumpSpeed ?? P.jump; this.jumpQueued = 0; this.sinceGround = 1; this.air = true; res.jumped = true; }
    this.pos.y += this.vy * dt;
    if (this.stand) this.stand.local = this.stand.obj.worldToLocal(this.pos.clone());
    return res;
  }
}
