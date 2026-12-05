/* Plays animations made in the Animator (saved in the map's "animations") as in-game cutscenes:
   characters with every joint keyframe and feeling, map objects that move, the movie camera,
   and speech as subtitles. Characters that came from the map ("fromNpc") take over that character
   and stay where the cutscene leaves them; moved objects stay moved. Space or Enter skips. */
import { CONFIG } from './config.js';
const T = window.THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

const JOINTS = ['waist', 'head', 'lA', 'lE', 'rA', 'rE', 'lL', 'lK', 'rL', 'rK'];
const bounce = k => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + .75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + .9375; return n * (k -= 2.625 / d) * k + .984375; };
const EASE = { Smooth: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, Linear: k => k, 'Speed up': k => k * k * k, 'Slow down': k => 1 - Math.pow(1 - k, 3), Hold: () => 0, Bounce: bounce,
  Elastic: k => k <= 0 || k >= 1 ? k : Math.pow(2, -10 * k) * Math.sin((k * 10 - .75) * 2 * Math.PI / 3) + 1 };
const qa = new T.Quaternion(), qb = new T.Quaternion(), eu = new T.Euler();
function around(list, t) {
  if (!list || !list.length) return null; let i = 0; while (i < list.length && list[i].t <= t) i++;
  if (i === 0) return { a: list[0], b: null }; if (i === list.length) return { a: list[i - 1], b: null };
  const a = list[i - 1], b = list[i]; return { a, b, k: (EASE[a.e] || EASE.Smooth)((t - a.t) / (b.t - a.t)) };
}
const quatOf = (v, q) => q.setFromEuler(eu.set(v[0], v[1], v[2]));
export function rotAt(list, t, def, out) { const s = around(list, t); if (!s) return quatOf(def, out); if (!s.b) return quatOf(s.a.v, out); quatOf(s.a.v, qa); quatOf(s.b.v, qb); return out.copy(qa).slerp(qb, s.k); }
export function vecAt(list, t, def, f = 'v') { const s = around(list, t); if (!s) return [...def]; if (!s.b) return [...s.a[f]]; return s.a[f].map((x, i) => x + (s.b[f][i] - x) * s.k); }
export function stepAt(list, t, def) { if (!list || !list.length) return def; let v = def; for (const k of list) { if (k.t <= t + 1e-6) v = k.v; else break; } return v; }

export class Cutscenes {
  constructor(game) {
    this.game = game; this.list = game.map.animations || []; this.ck = window.CharacterKit.create(T);
    this.REST = { waist: [0, 0, 0], head: [0, 0, 0], lL: [0, 0, 0], rL: [0, 0, 0], lK: [0, 0, 0], rK: [0, 0, 0], ...this.ck.P.Stand };
    this.state = null;
  }
  has(id) { return this.list.some(a => a.id === id); }
  play(id, done) {
    const g = this.game, a = this.list.find(x => x.id === id); if (!a) { if (done) done(); return; }
    const P = a.project, K = window.CharacterKit, cast = [];
    for (const c of P.cast || []) {
      const v = K.validate(c.character); if (!v.ok) continue;
      const holder = new T.Group(); g.scene.add(holder);
      const npc = c.fromNpc ? g.npcs.byId(c.fromNpc) : null; if (npc) npc.o.visible = false;
      cast.push({ c, char: v.character, holder, vars: {}, tracks: (P.tracks || {})[c.id] || {}, npc });
    }
    const objects = [];
    for (const key of Object.keys(P.tracks || {})) if (key.startsWith('obj:')) { const o = g.world.byId[key.slice(4)]; if (o) objects.push({ o, tr: P.tracks[key], base: { pos: o.userData.part.pos, rot: o.userData.part.rot } }); }
    this.state = { a, P, t: 0, len: P.len || 8, cast, objects, done, fov: g.camera.fov };
    g.cutscene = this.state; g.camera.fov = CONFIG.camera.cutsceneFov; g.camera.updateProjectionMatrix(); g.hud.letterbox(true);
    this.apply(0);
  }
  variant(m, expr) { if (!m.vars[expr]) { const v = this.ck.build({ ...m.char, expr, pose: 'Stand' }); v.fig.visible = false; m.holder.add(v.fig); m.vars[expr] = v; } return m.vars[expr]; }
  apply(t) {
    const s = this.state, g = this.game;
    let sub = null;
    for (const m of s.cast) {
      const tr = m.tracks, v = this.variant(m, stepAt(tr.expr, t, m.char.expr));
      for (const x of Object.values(m.vars)) x.fig.visible = x === v;
      m.holder.position.fromArray(vecAt(tr.pos, t, [0, 0, 0])); rotAt(tr.rot, t, [0, 0, 0], m.holder.quaternion);
      const jo = j => j === 'head' ? v.rig.head : j === 'waist' ? v.rig.waist : v.rig[j].piv;
      for (const j of JOINTS) rotAt(tr[j], t, this.REST[j], jo(j).quaternion);
      v.pose(t, 'Custom'); m.cur = v;
      const say = stepAt(tr.say, t, ''); if (say) sub = { who: m.char.name.split(' ')[0], text: say };
    }
    /* objects: their keyframes are relative to the group they were built in */
    const lm = new T.Matrix4(), wm = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), sc = new T.Vector3(1, 1, 1);
    for (const ob of s.objects) {
      p.fromArray(vecAt(ob.tr.pos, t, ob.base.pos)); rotAt(ob.tr.rot, t, ob.base.rot, q);
      lm.compose(p, q, sc); wm.copy(ob.o.userData.parent0).multiply(lm);
      ob.o.parent.updateMatrixWorld(true); lm.copy(ob.o.parent.matrixWorld).invert().multiply(wm); lm.decompose(ob.o.position, ob.o.quaternion, ob.o.scale);
    }
    /* movie camera; without camera keyframes, look at the first character */
    const cam = g.camera;
    if (s.P.cam && s.P.cam.length) { cam.position.fromArray(vecAt(s.P.cam, t, [0, 2.3, 10.5], 'p')); cam.lookAt(V(...vecAt(s.P.cam, t, [0, 1.1, 0], 'l'))); }
    else if (s.cast[0]) { const c = s.cast[0].holder.position; cam.position.copy(c).add(V(0, 1.8, 5)); cam.lookAt(c.clone().add(V(0, 1.3, 0))); }
    g.hud.subtitle(sub);
  }
  update(dt, input) {
    const s = this.state; if (!s) return;
    s.t += dt; if (input.pressed('skip') || input.pressed('pause')) s.t = s.len;
    this.apply(Math.min(s.t, s.len));
    if (s.t >= s.len) this.end();
  }
  end() {
    const s = this.state, g = this.game; if (!s) return;
    for (const m of s.cast) {
      if (m.npc) { const e = new T.Euler().setFromQuaternion(m.holder.quaternion, 'YXZ'); g.npcs.place(m.npc.id, m.holder.position.clone(), e.y); m.npc.o.visible = true; }
      g.scene.remove(m.holder); for (const v of Object.values(m.vars)) v.dispose();
    }
    g.world.syncBodiesFromMeshes(s.objects.map(o => o.o));
    for (const ob of s.objects) { const car = g.vehicles.list.find(c => c.o === ob.o); if (car) { car.body.position.set(ob.o.position.x, ob.o.position.y, ob.o.position.z); car.body.quaternion.set(ob.o.quaternion.x, ob.o.quaternion.y, ob.o.quaternion.z, ob.o.quaternion.w); car.body.velocity.set(0, 0, 0); car.body.angularVelocity.set(0, 0, 0); } }
    g.camera.fov = s.fov; g.camera.updateProjectionMatrix(); g.hud.letterbox(false); g.hud.subtitle(null);
    g.camCtl.ready = false; this.state = null; g.cutscene = null;
    if (s.done) s.done();
  }
}
