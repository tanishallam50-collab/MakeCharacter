/* Keyboard, mouse (with pointer lock) and gamepad, turned into one set of actions.
   Read input.move (x right, y forward), input.look (dx, dy this frame), and input.down/pressed(action). */
import { CONFIG } from './config.js';

const KEYS = {
  forward: ['w', 'arrowup'], back: ['s', 'arrowdown'], left: ['a', 'arrowleft'], right: ['d', 'arrowright'],
  jump: [' '], run: ['shift'], interact: ['e'], reload: ['r'], holster: ['x'], next: ['q'], horn: ['h'], pause: ['escape', 'p'],
  w1: ['1'], w2: ['2'], w3: ['3'], skip: [' ', 'enter'], mute: ['m'],
};

export class Input {
  constructor(canvas) {
    this.canvas = canvas; this.keys = new Set(); this.prev = new Set(); this.now = new Set();
    this.mouse = { left: false, right: false }; this.look = { x: 0, y: 0 }; this.move = { x: 0, y: 0 };
    this.locked = false; this.lockFailed = false; this.drag = null; this.enabled = true; this.pad = null;
    addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) && !e.target.closest('input,select,textarea,button')) e.preventDefault();
      if (!e.repeat) this.keys.add(k);
    });
    addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => { this.keys.clear(); this.mouse.left = this.mouse.right = false; });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('mousedown', e => {
      /* the first click captures the mouse instead of shooting */
      if (this.autoLock && !this.locked && !this.lockFailed) { this.lock(); return; }
      if (e.button === 0) this.mouse.left = true; if (e.button === 2) this.mouse.right = true;
      if (!this.locked) this.drag = { x: e.clientX, y: e.clientY };
      this.keys.add(e.button === 0 ? 'mouse0' : e.button === 2 ? 'mouse2' : 'mouse1');
    });
    addEventListener('mouseup', e => { if (e.button === 0) this.mouse.left = false; if (e.button === 2) this.mouse.right = false; this.drag = null; this.keys.delete(e.button === 0 ? 'mouse0' : e.button === 2 ? 'mouse2' : 'mouse1'); });
    addEventListener('mousemove', e => {
      if (this.locked) { this.look.x += e.movementX; this.look.y += e.movementY; }
      else if (this.drag) { this.look.x += (e.clientX - this.drag.x) * 1.8; this.look.y += (e.clientY - this.drag.y) * 1.8; this.drag = { x: e.clientX, y: e.clientY }; }
    });
    this.wheel = 0; canvas.addEventListener('wheel', e => { e.preventDefault(); this.wheel += Math.sign(e.deltaY); }, { passive: false });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; if (this.onLockChange) this.onLockChange(this.locked); });
    document.addEventListener('pointerlockerror', () => { this.lockFailed = true; });
  }
  lock() { if (!this.canvas.requestPointerLock) { this.lockFailed = true; return; } if (this.lockFailed) return; try { const r = this.canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { this.lockFailed = true; }); } catch (e) { this.lockFailed = true; } }
  unlock() { if (document.exitPointerLock && this.locked) document.exitPointerLock(); }
  /* call once per frame before reading */
  update() {
    this.prev = this.now; this.now = new Set(this.keys);
    const has = a => KEYS[a].some(k => this.now.has(k));
    let mx = (has('right') ? 1 : 0) - (has('left') ? 1 : 0), my = (has('forward') ? 1 : 0) - (has('back') ? 1 : 0);
    const look = { x: this.look.x * CONFIG.camera.sensitivity, y: this.look.y * CONFIG.camera.sensitivity * (CONFIG.camera.invertY ? -1 : 1) };
    this.look.x = this.look.y = 0;
    /* gamepad: left stick moves, right stick looks, A jump, X interact, B reload, Y switch weapon, RT shoot, LT aim, Start pause */
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    const p = pads[0]; this.pad = p || null;
    if (p) {
      const dz = v => Math.abs(v) < 0.18 ? 0 : v;
      mx += dz(p.axes[0] || 0); my -= dz(p.axes[1] || 0);
      look.x += dz(p.axes[2] || 0) * 0.05; look.y += dz(p.axes[3] || 0) * 0.04 * (CONFIG.camera.invertY ? -1 : 1);
      const b = i => p.buttons[i] && p.buttons[i].pressed;
      if (b(0)) this.now.add('pad-jump'); if (b(2)) this.now.add('pad-interact'); if (b(1)) this.now.add('pad-reload'); if (b(3)) this.now.add('pad-next');
      if (b(7)) this.now.add('pad-fire'); if (b(6)) this.now.add('pad-aim'); if (b(9)) this.now.add('pad-pause'); if (b(10)) this.now.add('pad-run');
    }
    const len = Math.hypot(mx, my); this.move = len > 1 ? { x: mx / len, y: my / len } : { x: mx, y: my };
    this.lookNow = look;
    this.wheelNow = this.wheel; this.wheel = 0;
  }
  down(a) {
    if (!this.enabled) return false;
    const pad = { jump: 'pad-jump', interact: 'pad-interact', reload: 'pad-reload', next: 'pad-next', run: 'pad-run', pause: 'pad-pause' }[a];
    if (a === 'fire') return this.now.has('mouse0') || this.now.has('pad-fire');
    if (a === 'aim') return this.now.has('mouse2') || this.now.has('pad-aim');
    return (KEYS[a] || []).some(k => this.now.has(k)) || (pad && this.now.has(pad));
  }
  pressed(a) {
    if (!this.enabled) return false;
    const was = new Set(this.prev);
    const pad = { jump: 'pad-jump', interact: 'pad-interact', reload: 'pad-reload', next: 'pad-next', pause: 'pad-pause', skip: 'pad-jump' }[a];
    const list = a === 'fire' ? ['mouse0', 'pad-fire'] : [...(KEYS[a] || []), ...(pad ? [pad] : [])];
    return list.some(k => this.now.has(k) && !was.has(k));
  }
}
