/* Builds a map (from the Map Builder) into a three.js scene and a cannon-es physics world.
   Afterwards: world.solids (meshes you can stand on / collide with), world.dyns (movable props),
   world.movers (spinning/bobbing parts), world.npcParts, world.vehicleParts, world.pickups, world.zones, world.byId. */
import * as C from '../../vendor/cannon-es.js';
import { CONFIG } from './config.js';
const T = window.THREE, MK = window.MapKit;

const A = [-.5, -.5, .5], B = [.5, -.5, .5], Cc = [.5, -.5, -.5], D = [-.5, -.5, -.5], E = [-.5, .5, -.5], F = [.5, .5, -.5];
const TRIS = { Wedge: [[A, B, Cc], [A, Cc, D], [D, Cc, F], [D, F, E], [A, D, E], [B, F, Cc], [A, E, F], [A, F, B]], Corner: [[A, B, Cc], [A, Cc, D], [D, Cc, E], [A, D, E], [Cc, B, E], [B, A, E]] };
function ellipsoidTris() {
  const out = [], pt = (i, j) => { const th = i / 6 * Math.PI, ph = j / 8 * 2 * Math.PI; return [Math.sin(th) * Math.cos(ph) * .5, Math.cos(th) * .5, Math.sin(th) * Math.sin(ph) * .5]; };
  for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) { const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1); if (i > 0) out.push([a, b, d]); if (i < 5) out.push([b, c, d]); }
  return out;
}
function convex(tris, s) {
  const verts = [], idx = {}, faces = [], cen = new C.Vec3(); let n = 0;
  for (const t of tris) for (const v of t) { cen.x += v[0] * s[0]; cen.y += v[1] * s[1]; cen.z += v[2] * s[2]; n++; }
  cen.scale(1 / n, cen);
  for (const t of tris) {
    const f = t.map(v => { const p = [v[0] * s[0], v[1] * s[1], v[2] * s[2]], k = p.map(x => x.toFixed(4)).join(); if (idx[k] === undefined) { idx[k] = verts.length; verts.push(new C.Vec3(...p)); } return idx[k]; });
    if (new Set(f).size < 3) continue;
    const [a, b, d] = f.map(i => verts[i]), nrm = b.vsub(a).cross(d.vsub(a)), mid = a.vadd(b).vadd(d).scale(1 / 3).vsub(cen);
    faces.push(nrm.dot(mid) < 0 ? [f[0], f[2], f[1]] : f);
  }
  return new C.ConvexPolyhedron({ vertices: verts, faces });
}
/* a physics shape that matches a part's look */
export function shapeFor(p) {
  const s = p.size;
  switch (p.shape) {
    case 'Block': case 'Sign': case 'Spawn': case 'Asset': return new C.Box(new C.Vec3(s[0] / 2, s[1] / 2, s[2] / 2));
    case 'Wedge': case 'Corner': return convex(TRIS[p.shape], s);
    case 'Cylinder': return new C.Cylinder((s[0] + s[2]) / 4, (s[0] + s[2]) / 4, s[1], 14);
    case 'Cone': return new C.Cylinder(.02, (s[0] + s[2]) / 4, s[1], 14);
    case 'Ball': { const mx = Math.max(...s), mn = Math.min(...s); return mx / mn < 1.2 ? new C.Sphere((s[0] + s[1] + s[2]) / 6) : convex(ellipsoidTris(), s); }
  }
  return null;
}
export const toC = v => new C.Vec3(v.x, v.y, v.z);

export class World {
  constructor(map, scene) {
    this.map = map; this.scene = scene;
    this.kit = MK.create(T);
    this.physics = new C.World({ gravity: new C.Vec3(0, CONFIG.physics.gravity, 0) });
    this.physics.broadphase = new C.SAPBroadphase(this.physics); this.physics.allowSleep = true;
    this.physics.defaultContactMaterial.friction = .35; this.physics.defaultContactMaterial.restitution = .05;
    this.solids = []; this.dyns = []; this.movers = []; this.npcParts = []; this.vehicleParts = []; this.pickups = []; this.zones = []; this.byId = {};
    this.spawn = null; this.spawnYaw = 0; this.lowest = Infinity;
    this.buildLighting();
    this.root = new T.Group(); scene.add(this.root);
    this.kit.buildMap(map, this.root, {}); this.root.updateMatrixWorld(true);
    this.collect();
  }
  buildLighting() {
    const L = this.kit.lighting(this.map.world), s = this.scene;
    s.background = this.kit.skyTexture(...L.sky); s.fog = L.fog ? new T.Fog(this.kit.lin(L.fog[0]), L.fog[1], L.fog[2]) : null;
    this.hemi = new T.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2]);
    this.sun = new T.DirectionalLight(L.key[0], L.key[1]); this.sun.castShadow = L.shadows; this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 }); this.sun.shadow.bias = -.0005;
    this.fill = new T.DirectionalLight(L.fill[0], L.fill[1]); this.fill.position.set(-30, 20, -20);
    this.sunDir = new T.Vector3(...L.sun).normalize();
    s.add(this.hemi, this.sun, this.sun.target, this.fill);
  }
  /* keep shadows sharp around whatever the camera follows */
  followSun(center) { this.sun.target.position.copy(center); this.sun.position.copy(center).addScaledVector(this.sunDir, 90); }
  collect() {
    const parts = [], wp = new T.Vector3(), wq = new T.Quaternion(), ws = new T.Vector3();
    this.root.traverse(o => { if (o.userData.part) parts.push(o); });
    /* parts an animation moves (and everything inside them) keep their own body and mesh */
    const animIds = new Set(); for (const a of this.map.animations || []) for (const k of Object.keys((a.project && a.project.tracks) || {})) if (k.startsWith('obj:')) animIds.add(k.slice(4));
    const animated = o => { for (let x = o; x; x = x.parent) if (x.userData.part && animIds.has(x.userData.part.id)) return true; return false; };
    /* parts that never move share one physics body per 32 m area: thousands of separate bodies make every physics step slow */
    const chunks = new Map(), still = [], stillSolid = [];
    const staticShape = (sh, pos, q) => { const k = Math.floor(pos.x / 32) + ',' + Math.floor(pos.z / 32); let b = chunks.get(k); if (!b) chunks.set(k, b = new C.Body({ mass: 0, type: C.Body.STATIC })); b.addShape(sh, toC(pos), new C.Quaternion(q.x, q.y, q.z, q.w)); };
    for (const o of parts) {
      const p = o.userData.part; this.byId[p.id] = o; o.updateMatrixWorld(true);
      /* remember the original parent's transform: animation keyframes for objects are relative to it */
      o.userData.parent0 = o.parent.matrixWorld.clone();
      if (p.shape === 'NPC') { this.scene.attach(o); this.npcParts.push(o); continue; }
      if (p.shape === 'Vehicle') { this.scene.attach(o); this.vehicleParts.push(o); continue; }
      if (p.shape === 'Pickup') { this.scene.attach(o); this.pickups.push({ p, o, taken: false }); continue; }
      if (p.shape === 'Zone') { this.zones.push({ p, o }); continue; }
      if (!o.isMesh) continue;
      const bb = new T.Box3().setFromObject(o); this.lowest = Math.min(this.lowest, bb.min.y);
      if (p.shape === 'Spawn' && !this.spawn) { this.spawn = new T.Vector3(0, p.size[1] / 2 + .05, 0).applyMatrix4(o.matrixWorld); this.spawnYaw = new T.Euler().setFromQuaternion(o.getWorldQuaternion(new T.Quaternion()), 'YXZ').y; }
      const anim = animated(o), fixed = !anim && !p.movable && !(p.motion && p.motion !== 'None');
      if (fixed) still.push(o);
      if (p.collide === false) continue;
      const sh = shapeFor(p); o.matrixWorld.decompose(wp, wq, ws);
      if (p.movable && sh) {
        this.scene.attach(o); const vol = p.size[0] * p.size[1] * p.size[2];
        const body = new C.Body({ mass: Math.max(3, Math.min(400, vol * 60)), shape: sh, linearDamping: .05, angularDamping: .1 });
        body.position.copy(toC(wp)); body.quaternion.set(wq.x, wq.y, wq.z, wq.w); body.sleepSpeedLimit = .3;
        this.physics.addBody(body); o.userData.body = body; this.dyns.push({ o, body }); this.solids.push(o); continue;
      }
      const moving = p.motion && p.motion !== 'None';
      if (fixed) { if (sh) staticShape(sh, wp, wq); stillSolid.push(o); continue; }
      if (sh) {
        const body = new C.Body({ mass: 0, type: moving ? C.Body.KINEMATIC : C.Body.STATIC, shape: sh });
        body.position.copy(toC(wp)); body.quaternion.set(wq.x, wq.y, wq.z, wq.w); this.physics.addBody(body); o.userData.body = body;
        if (moving) this.movers.push({ o, body });
      } else if (moving) this.movers.push({ o, body: null });
      this.solids.push(o);
    }
    for (const b of chunks.values()) { b.updateBoundingRadius(); this.physics.addBody(b); }
    /* draw parts that never move as a few merged meshes, and let rays test only the parts near them */
    for (const m of this.kit.mergeStatic(still, 128)) this.scene.add(m);
    if (stillSolid.length > 64) this.solids.push(this.kit.rayIndex(stillSolid)); else this.solids.push(...stillSolid);
    this.spawn = this.spawn || new T.Vector3(0, 2, 0);
    this.lowest = (isFinite(this.lowest) ? this.lowest : 0) - 40;
  }
  /* moving parts (spin, bob, slide) and the physics step */
  update(dt, t) {
    const wp = new T.Vector3(), wq = new T.Quaternion(), ws = new T.Vector3();
    for (const m of this.movers) {
      this.kit.animate(m.o, t);
      if (m.body) { m.o.updateMatrixWorld(true); m.o.matrixWorld.decompose(wp, wq, ws); m.body.velocity.set((wp.x - m.body.position.x) / dt, (wp.y - m.body.position.y) / dt, (wp.z - m.body.position.z) / dt); m.body.position.copy(toC(wp)); m.body.quaternion.set(wq.x, wq.y, wq.z, wq.w); }
    }
    const step = CONFIG.physics.step; this.acc = Math.min((this.acc || 0) + dt, step * 3); /* a slow frame never piles up physics steps */
    while (this.acc >= step) { this.physics.step(step); this.acc -= step; }
    for (const d of this.dyns) { d.o.position.copy(d.body.position); d.o.quaternion.copy(d.body.quaternion); }
    this.root.updateMatrixWorld(true);
  }
  /* after a cutscene moved objects around, put their physics bodies where their meshes are */
  syncBodiesFromMeshes(objects) {
    const wp = new T.Vector3(), wq = new T.Quaternion(), ws = new T.Vector3();
    for (const o of objects) {
      o.traverse(x => { const b = x.userData.body; if (!b) return; x.updateMatrixWorld(true); x.matrixWorld.decompose(wp, wq, ws); b.position.copy(toC(wp)); b.quaternion.set(wq.x, wq.y, wq.z, wq.w); b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); b.wakeUp && b.wakeUp(); });
    }
  }
  zoneContains(id, point) { const z = this.zones.find(z => z.p.id === id); if (!z) return false; const l = z.o.worldToLocal(point.clone()), s = z.p.size; return Math.abs(l.x) <= s[0] / 2 && Math.abs(l.y) <= s[1] / 2 + 1 && Math.abs(l.z) <= s[2] / 2; }
}
