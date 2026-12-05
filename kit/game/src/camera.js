/* Third-person camera: free look, over the shoulder when armed, zoom when aiming,
   recoil kick, smoothing, wall collision, and a chase camera for cars. */
import { CONFIG } from './config.js';
import { firstHit } from './mover.js';
const T = window.THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

export class GameCamera {
  constructor(cam, game) {
    this.cam = cam; this.game = game; this.yaw = Math.PI; this.pitch = .15; this.dist = CONFIG.camera.distance;
    this.aim = 0; this.recoil = 0; this.lastLook = 0; this.pos = V(); this.ready = false;
  }
  look(dx, dy) { if (dx || dy) this.lastLook = performance.now(); this.yaw -= dx; this.pitch = Math.max(-.9, Math.min(1.1, this.pitch + dy)); }
  kick(a) { this.recoil += a; }
  forward() { return V(-Math.sin(this.yaw) * Math.cos(this.pitch), -Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }
  update(dt, aiming) {
    const g = this.game, C = CONFIG.camera, cam = this.cam;
    this.aim += ((aiming ? 1 : 0) - this.aim) * Math.min(1, dt * 12);
    /* recoil tips the view up for a moment, then settles */
    if (this.recoil > 0) this.recoil = Math.max(0, this.recoil - (dt * .6 + this.recoil * dt * 10));
    const fov = C.fov + (C.aimFov - C.fov) * this.aim; if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    let pivot, want;
    const car = g.player.car;
    if (car) {
      const b = car.body, q = new T.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w), f = V(0, 0, 1).applyQuaternion(q);
      if (performance.now() - this.lastLook > 1500 && b.velocity.length() > 2) { let d = Math.atan2(f.x, f.z) + Math.PI - this.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; this.yaw += d * Math.min(1, dt * 2.5); this.pitch += (.18 - this.pitch) * Math.min(1, dt * 2); }
      pivot = V(b.position.x, b.position.y + 1.6, b.position.z);
      const d = C.car[car.p.kind] || 9;
      want = pivot.clone().add(V(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch) + .15, Math.cos(this.yaw) * Math.cos(this.pitch)).multiplyScalar(d));
    } else {
      const p = g.player, armed = !!p.weapon, right = V(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      pivot = p.mover.pos.clone().add(V(0, C.height, 0)).addScaledVector(right, armed ? C.shoulder : 0);
      const d = armed ? C.aimDistance + (C.distance - C.aimDistance) * (1 - this.aim) * .35 : this.dist;
      want = pivot.clone().add(V(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)).multiplyScalar(d * (1 - this.aim * .25)));
    }
    /* don't go through walls */
    const dir = want.clone().sub(pivot), len = dir.length(); dir.normalize();
    const h = firstHit(pivot, dir, len, g.solids);
    const target = h ? pivot.clone().addScaledVector(dir, Math.max(.4, h.distance - .25)) : want;
    if (!this.ready) { this.pos.copy(target); this.ready = true; }
    this.pos.lerp(target, Math.min(1, dt * C.smoothing));
    if (h) this.pos.copy(target);
    cam.position.copy(this.pos);
    cam.rotation.order = 'YXZ';
    if (car) cam.lookAt(pivot); else cam.rotation.set(-this.pitch + this.recoil, this.yaw, 0);
  }
}
