/* Drivable cars, trucks and karts using cannon-es's RaycastVehicle (suspension on four wheels).
   Steering gets gentler at speed, Space is a handbrake that lets the back slide, R flips the car back,
   H honks. Running into enemies hurts them. Handling numbers live in CONFIG.vehicles. */
import * as C from '../../vendor/cannon-es.js';
import { CONFIG } from './config.js';
import { toC } from './world.js';
import * as audio from './audio.js';
const T = window.THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

export class Vehicles {
  constructor(game) {
    this.game = game; this.list = [];
    for (const o of game.world.vehicleParts) {
      const p = o.userData.part, H = CONFIG.vehicles[p.kind] || CONFIG.vehicles.Car, [w, h, l] = p.size, wr = o.userData.wheelR;
      const body = new C.Body({ mass: H.mass, angularDamping: .3, linearDamping: .02, collisionFilterGroup: 4, collisionFilterMask: 1 | 4 | 8 });
      body.addShape(new C.Box(new C.Vec3(w / 2, h * .25, l / 2)), new C.Vec3(0, wr + h * .25, 0));
      body.position.copy(toC(o.position)); body.quaternion.setFromEuler(0, o.rotation.y, 0); game.world.physics.addBody(body);
      const v = new C.RaycastVehicle({ chassisBody: body, indexRightAxis: 0, indexUpAxis: 1, indexForwardAxis: 2 });
      for (const wh of o.userData.wheels) v.addWheel({ radius: wr, directionLocal: new C.Vec3(0, -1, 0), axleLocal: new C.Vec3(-1, 0, 0), suspensionStiffness: H.stiffness, suspensionRestLength: .3, frictionSlip: H.grip, dampingRelaxation: 2.3, dampingCompression: 4.4, maxSuspensionForce: 1e6, rollInfluence: .01, maxSuspensionTravel: .3, customSlidingRotationalSpeed: -30, useCustomSlidingRotationalSpeed: true, chassisConnectionPointLocal: new C.Vec3(wh.position.x, wr + .2, wh.position.z) });
      v.addToWorld(game.world.physics); for (let i = 0; i < 4; i++) v.setBrake(H.mass * .6, i);
      const car = { p, o, body, v, id: p.id, H, force: H.mass * H.force, top: p.top, flip: 0, steer: 0, wheels: o.userData.wheels };
      o.traverse(m => { if (m.isMesh) { m.userData.veh = car; game.vehMeshes.push(m); } });
      body.addEventListener('collide', e => { const n = e.body.userData && e.body.userData.npc, sp = body.velocity.length(); if (n && n.alive && sp > 6 && game.player.car === car) game.npcs.hurt(n, sp * CONFIG.vehicles.ramDamage, body.velocity); });
      this.list.push(car);
    }
  }
  near(pos) {
    let best = null, bd = 1e9;
    for (const c of this.list) { const d = V(c.body.position.x, c.body.position.y, c.body.position.z).distanceTo(pos); if (d < Math.max(3.2, c.p.size[2] / 2 + 1) && d < bd) { bd = d; best = c; } }
    return best;
  }
  drive(car, input, dt) {
    const b = car.body, q = new T.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w), fwd = V(0, 0, 1).applyQuaternion(q);
    const sp = b.velocity.x * fwd.x + b.velocity.y * fwd.y + b.velocity.z * fwd.z, H = car.H;
    let f = 0, br = 0; const up = input.move.y > .2, dn = input.move.y < -.2, hand = input.down('jump');
    if (up) f = Math.abs(sp) < car.top ? -car.force * input.move.y : 0;
    if (dn) { if (sp > 1) br = b.mass * H.brake; else f = sp > -car.top * .4 ? car.force * .7 * -input.move.y : 0; }
    if (!up && !dn && !hand) br = b.mass * .06;
    for (const i of [2, 3]) car.v.applyEngineForce(f, i);
    for (let i = 0; i < 4; i++) car.v.setBrake(hand && i >= 2 ? b.mass * 1.2 : br, i);
    /* handbrake loosens the back tyres so the car can slide */
    for (const i of [2, 3]) car.v.wheelInfos[i].frictionSlip = hand ? CONFIG.vehicles.handbrakeGrip : H.grip;
    const steerMax = Math.max(.12, H.steer - Math.abs(sp) / 90);
    car.steer += (-input.move.x * steerMax - car.steer) * Math.min(1, dt * 8);
    car.v.setSteeringValue(car.steer, 0); car.v.setSteeringValue(car.steer, 1);
    const upv = V(0, 1, 0).applyQuaternion(q); if (upv.y < .3 && Math.abs(sp) < 2) car.flip += dt; else car.flip = 0;
    if (car.flip > 2 || input.pressed('reload')) this.righten(car);
    if (input.pressed('horn')) audio.horn();
    audio.engineSound(true, Math.min(1.5, Math.abs(sp) / car.top + (up ? .3 : 0)));
    return Math.abs(sp);
  }
  park(car) { for (const i of [2, 3]) car.v.applyEngineForce(0, i); for (let i = 0; i < 4; i++) car.v.setBrake(car.body.mass * .6, i); audio.engineSound(false, 0); }
  righten(car) {
    const b = car.body, e = new T.Euler().setFromQuaternion(new T.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w), 'YXZ');
    b.quaternion.setFromEuler(0, e.y, 0); b.position.y += 1.2; b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); car.flip = 0;
  }
  /* copy physics to the meshes, spin and steer the wheels */
  sync() {
    for (const c of this.list) {
      const b = c.body; c.o.position.copy(b.position); c.o.quaternion.copy(b.quaternion); c.o.updateMatrixWorld(true);
      c.v.wheelInfos.forEach((wi, i) => { c.v.updateWheelTransform(i); const tr = wi.worldTransform, wh = c.wheels[i]; wh.position.copy(c.o.worldToLocal(V(tr.position.x, tr.position.y, tr.position.z))); wh.rotation.set(0, wi.steering, 0); wh.children[0].rotation.set(wi.rotation, 0, Math.PI / 2); });
    }
  }
}
