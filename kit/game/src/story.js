/* Story steps from the Map Builder's Story tab, played in order.
   Each step: optional cutscene (an animation saved in the map) -> optional dialogue -> a goal until it's done.
   Goals: Zone, Talk, Defeat, Drive, Collect, Wait, or None (go straight on). Events come from game.emit(). */
import * as audio from './audio.js';
const T = window.THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

export class Dialogue {
  constructor(hud) { this.hud = hud; this.queue = []; this.open = false; this.done = null; }
  say(lines, done) { this.queue = [...lines]; this.done = done || null; this.open = true; this.next(); }
  next() {
    const l = this.queue.shift();
    if (!l) { this.open = false; this.hud.dialogue(null); const d = this.done; this.done = null; if (d) d(); return; }
    this.hud.dialogue(l);
  }
}

export class Story {
  constructor(game) {
    this.game = game; this.steps = game.map.story.steps; this.i = -1; this.t = 0; this.collectBase = 0; this.waiting = false;
    this.ev = { talk: new Set(), collect: new Set(), defeat: new Set(), drive: new Set() };
    for (const k of Object.keys(this.ev)) game.on(k, id => this.ev[k].add(id));
  }
  get active() { return this.i >= 0 && this.i < this.steps.length; }
  go(i) {
    const g = this.game; this.i = i; this.t = 0; this.waiting = false; g.hud.goal(null);
    if (i >= this.steps.length) { if (this.steps.length) g.finish(g.map.story.end || 'You finished the story.'); return; }
    const st = this.steps[i];
    const afterCut = () => { if (st.say.length) g.dialogue.say(st.say, () => this.ready()); else this.ready(); };
    if (st.cutscene && g.cutscenes.has(st.cutscene)) g.cutscenes.play(st.cutscene, afterCut); else afterCut();
  }
  ready() {
    const g = this.game, st = this.steps[this.i]; if (!st) return;
    this.collectBase = this.ev.collect.size;
    if (st.done === 'None') return this.go(this.i + 1);
    this.waiting = true; g.hud.goal(st.goal || this.defaultGoal(st)); audio.blip(520, 780, .15, .1); g.saveProgress();
  }
  defaultGoal(st) {
    const nm = id => this.game.world.byId[id] ? this.game.world.byId[id].userData.part.name : '';
    return { Zone: `Go to ${nm(st.target) || 'the marked place'}`, Talk: `Talk to ${nm(st.target) || 'someone'}`, Defeat: st.target === 'all' ? 'Defeat the enemies' : `Defeat ${nm(st.target)}`, Drive: st.target === 'any' ? 'Get in a car' : `Get in ${nm(st.target)}`, Collect: st.target === 'any' ? 'Pick something up' : `Pick up ${nm(st.target)}`, Wait: 'Wait…' }[st.done] || '';
  }
  update(dt) {
    const g = this.game; if (!this.active || !this.waiting || g.dialogue.open || g.cutscene || g.finished) return;
    const st = this.steps[this.i], ev = this.ev; this.t += dt; let ok = false;
    if (st.done === 'Zone') ok = g.world.zoneContains(st.target, g.player.position);
    if (st.done === 'Talk') ok = ev.talk.has(st.target);
    if (st.done === 'Defeat') ok = st.target === 'all' ? g.npcs.enemies().every(n => !n.alive) : (ev.defeat.has(st.target) || !g.npcs.byId(st.target));
    if (st.done === 'Drive') ok = st.target === 'any' ? !!g.player.car : ev.drive.has(st.target);
    if (st.done === 'Collect') ok = st.target === 'any' ? ev.collect.size > this.collectBase : ev.collect.has(st.target);
    if (st.done === 'Wait') ok = this.t >= st.secs;
    if (ok) { g.hud.toast('Done!'); audio.blip(660, 990); this.go(this.i + 1); }
  }
  /* where the goal marker points */
  target() {
    const g = this.game; if (!this.active || !this.waiting || g.dialogue.open) return null; const st = this.steps[this.i];
    if (st.done === 'Defeat') { const list = st.target === 'all' ? g.npcs.enemies().filter(n => n.alive) : g.npcs.list.filter(n => n.id === st.target && n.alive); let best = null, bd = 1e9; for (const n of list) { const d = n.mover.pos.distanceTo(g.player.position); if (d < bd) { bd = d; best = n; } } return best ? best.mover.pos.clone().add(V(0, 2.3, 0)) : null; }
    if (st.target === 'any' || !g.world.byId[st.target]) return null;
    if (st.done === 'Talk') { const n = g.npcs.byId(st.target); return n ? n.mover.pos.clone().add(V(0, 2.3, 0)) : null; }
    if (st.done === 'Drive') { if (g.player.car) return null; const c = g.vehicles.list.find(c => c.id === st.target); return c ? V(c.body.position.x, c.body.position.y + 2.4, c.body.position.z) : null; }
    if (st.done === 'Collect') { const k = g.world.pickups.find(k => k.p.id === st.target && !k.taken); return k ? k.o.position.clone().add(V(0, 1.4, 0)) : null; }
    if (st.done === 'Zone') { const z = g.world.zones.find(z => z.p.id === st.target); return z ? z.o.getWorldPosition(V()).add(V(0, z.p.size[1] / 2 + 1, 0)) : null; }
    return null;
  }
}
