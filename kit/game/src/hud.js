/* The heads-up display: plain DOM elements over the canvas (see game/index.html for the markup and styles). */
const T = window.THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export class Hud {
  constructor(game) { this.game = game; this.proj = new T.Vector3(); this.lastBubbles = ''; }
  toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(this.th); this.th = setTimeout(() => el.classList.remove('on'), 2200); }
  update() {
    const g = this.game, p = g.player, w = g.weapons; if (!p) return;
    $('hpN').textContent = Math.ceil(p.hp); $('hpBar').style.width = (p.hp / g.config.player.maxHealth * 100) + '%'; $('hp').classList.toggle('low', p.hp < 35);
    const a = w.current && w.inv[w.current];
    $('wpn').hidden = !!p.car; $('speed').style.display = p.car ? 'block' : 'none';
    $('wpnN').textContent = w.current ? (w.reloading > 0 ? 'Reloading…' : w.current) : w.order.length ? 'Weapon away (1 2 3)' : 'Unarmed';
    $('ammo').textContent = a ? `${a.mag} / ${a.res}` : '';
    const c = []; if (p.coins) c.push(`Coins ${p.coins}`); if (p.keys) c.push(`Keys ${p.keys}`); $('counts').textContent = c.join(' · '); $('counts').style.display = c.length ? 'block' : 'none';
  }
  goal(text) { $('goal').style.display = text ? 'block' : 'none'; $('goalT').textContent = text || ''; }
  dialogue(l) { const el = $('dlg'); if (!l) { el.style.display = 'none'; return; } $('dlgWho').textContent = l.who || ''; $('dlgText').textContent = l.text; el.style.display = 'block'; }
  subtitle(s) { const el = $('sub'); if (!s) { el.style.display = 'none'; return; } el.innerHTML = `<b>${esc(s.who)}</b> ${esc(s.text)}`; el.style.display = 'block'; }
  letterbox(on) { document.body.classList.toggle('cine', on); }
  hitMarker(head) { const c = $('cross'); c.classList.add(head ? 'head' : 'hit'); clearTimeout(this.hm); this.hm = setTimeout(() => c.classList.remove('hit', 'head'), 110); }
  speed(v) { $('kmh').textContent = Math.round(v * 3.6); }
  showKo(on) { $('ko').classList.toggle('on', on); }
  /* red flash plus an arrow pointing to where the damage came from */
  damage(from) {
    $('vign').style.boxShadow = 'inset 0 0 140px rgba(220,30,20,.55)'; clearTimeout(this.vt); this.vt = setTimeout(() => $('vign').style.boxShadow = 'inset 0 0 120px rgba(220,30,20,0)', 160);
    if (!from) return; const g = this.game, me = g.player.position, d = from.clone().sub(me);
    const ang = Math.atan2(d.x, d.z) - (g.camCtl.yaw + Math.PI), el = $('dmgDir');
    el.style.transform = `translate(-50%,-50%) rotate(${-ang}rad)`; el.style.opacity = 1; clearTimeout(this.dt); this.dt = setTimeout(() => el.style.opacity = 0, 600);
  }
  screenOf(p) { this.proj.copy(p).project(this.game.camera); return { x: (this.proj.x + 1) / 2 * innerWidth, y: (1 - this.proj.y) / 2 * innerHeight, behind: this.proj.z > 1 }; }
  frame(dt) {
    const g = this.game, p = g.player, cine = !!g.cutscene;
    /* goal marker */
    const t = cine ? null : g.story.target(), m = $('marker');
    if (!t) m.style.display = 'none';
    else { const s = this.screenOf(t); let x = s.x, y = s.y; if (s.behind) { x = innerWidth - x; y = innerHeight - 30; } x = Math.max(20, Math.min(innerWidth - 20, x)); y = Math.max(40, Math.min(innerHeight - 20, y)); m.style.display = 'block'; m.style.left = x + 'px'; m.style.top = y + 'px'; $('markerD').textContent = Math.round(t.distanceTo(p.position)) + ' m'; }
    /* speech bubbles above characters */
    const out = [];
    if (!cine) for (const n of g.npcs.list) { if (!n.bub || !n.alive) continue; const s = this.screenOf(n.mover.pos.clone().add(V(0, 2.25, 0))); if (s.behind || n.mover.pos.distanceTo(p.position) > 40) continue; out.push(`<div class="bub" style="left:${s.x}px;top:${s.y}px">${esc(n.bub.text)}</div>`); }
    const h = out.join(''); if (h !== this.lastBubbles) { this.lastBubbles = h; $('bubs').innerHTML = h; }
    /* interaction prompt */
    const it = cine || g.dialogue.open || p.ko > 0 ? null : p.interactTarget();
    $('prompt').style.display = it ? 'block' : 'none';
    if (it) $('prompt').innerHTML = `<kbd>E</kbd>${it.kind === 'exit' ? 'Get out' : it.kind === 'car' ? `Drive ${esc(it.c.p.name)}` : `Talk to ${esc(it.n.p.name)}`}`;
    $('cross').style.display = p.weapon && !p.car && !g.dialogue.open && !cine && !g.paused ? 'block' : 'none';
    $('cross').classList.toggle('aim', g.camCtl.aim > .5);
  }
}
