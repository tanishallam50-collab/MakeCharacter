/* The game: creates every system and runs the frame loop.
   Systems talk through small events: game.emit('talk' | 'collect' | 'defeat' | 'drive', id), game.on(name, fn). */
import { CONFIG, saveSettings } from './config.js';
import { World } from './world.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import { Effects } from './effects.js';
import { Player } from './player.js';
import { Npcs } from './npcs.js';
import { Vehicles } from './vehicles.js';
import { Weapons } from './weapons.js';
import { GameCamera } from './camera.js';
import { Story, Dialogue } from './story.js';
import { Cutscenes } from './cutscene.js';
import * as Save from './save.js';
import * as audio from './audio.js';
const T = window.THREE;
const $ = id => document.getElementById(id);

export class Game {
  constructor({ map, character, container }) {
    this.map = map; this.config = CONFIG; this.listeners = {}; this.stats = { defeated: 0 };
    this.elapsed = 0; this.paused = false; this.finished = false; this.cutscene = null; this.started = false;
    this.renderer = new T.WebGLRenderer({ antialias: true }); const r = this.renderer;
    r.setPixelRatio(Math.min(devicePixelRatio, 1.5)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.outputEncoding = T.sRGBEncoding;
    container.appendChild(r.domElement);
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(CONFIG.camera.fov, 1, .1, 1500);
    this.vehMeshes = []; this.hitboxes = [];
    this.world = new World(map, this.scene); this.solids = this.world.solids;
    this.hud = new Hud(this); this.dialogue = new Dialogue(this.hud); this.effects = new Effects(this.scene);
    this.input = new Input(r.domElement);
    this.npcs = new Npcs(this); this.vehicles = new Vehicles(this);
    this.player = new Player(this, character); this.weapons = new Weapons(this);
    this.camCtl = new GameCamera(this.camera, this); this.story = new Story(this); this.cutscenes = new Cutscenes(this);
    this.camCtl.yaw = this.world.spawnYaw + Math.PI; this.player.face = this.world.spawnYaw; this.player.holder.rotation.y = this.world.spawnYaw;
    this.input.onLockChange = locked => { if (!locked && this.started && !this.finished && !this.paused && this.player.ko <= 0) this.pause(true); };
    const fit = () => { r.setSize(innerWidth, innerHeight, false); this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix(); };
    addEventListener('resize', fit); fit();
    $('dlg').addEventListener('click', () => this.dialogue.open && this.dialogue.next());
  }
  on(name, fn) { (this.listeners[name] = this.listeners[name] || []).push(fn); }
  emit(name, ...args) { for (const fn of this.listeners[name] || []) fn(...args); }

  start(resume) {
    this.started = true; audio.unlockAudio();
    const step = resume ? Save.load(this) : 0;
    if (!resume) Save.clearSave(this.map);
    this.hud.update(); this.input.autoLock = true; this.input.lock();
    this.story.go(step);
    let last = performance.now();
    this.renderer.setAnimationLoop(now => { const dt = Math.min(.05, (now - last) / 1000); last = now; this.frame(dt); });
  }
  saveProgress() { if (!this.finished && this.started) Save.save(this); }
  pause(on) {
    this.paused = on; this.pausedAt = performance.now(); $('pause').classList.toggle('on', on); audio.engineSound(false, 0);
    if (on) { $('pGoal').textContent = $('goal').style.display === 'block' ? 'Goal: ' + $('goalT').textContent : ''; this.input.unlock(); }
    else { saveSettings(); this.input.lock(); }
  }
  finish(text, title = 'Mission complete') {
    if (this.finished) return; this.finished = true; Save.clearSave(this.map);
    $('dTitle').textContent = title; $('dText').textContent = text;
    const s = this.elapsed, w = this.weapons;
    $('dStats').textContent = `Time ${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')} · Enemies defeated ${this.stats.defeated}${w.shots ? ` · Accuracy ${Math.round(w.hits / w.shots * 100)}%` : ''}${this.player.coins ? ` · Coins ${this.player.coins}` : ''}`;
    this.hud.goal(null); this.input.unlock(); $('done').classList.add('on'); audio.blip(523, 1046, .4, .15); audio.engineSound(false, 0);
  }
  frame(dt) {
    const inp = this.input, p = this.player; inp.update();
    if (inp.pressed('mute')) this.hud.toast(audio.toggleMute() ? 'Sound off' : 'Sound on');
    /* Esc releases the mouse (which pauses through onLockChange); P or Start toggles pause */
    if (this.started && !this.finished && !this.cutscene && inp.pressed('pause') && performance.now() - (this.pausedAt || 0) > 350) this.pause(!this.paused);
    const t = performance.now() / 1000;
    if (!this.paused && !this.finished) {
      if (this.cutscene) this.cutscenes.update(dt, inp);
      else {
        this.elapsed += dt;
        this.camCtl.look(inp.lookNow.x, inp.lookNow.y);
        if (this.dialogue.open) { if (inp.pressed('interact') || inp.pressed('jump') || inp.pressed('fire')) this.dialogue.next(); }
        else if (inp.pressed('interact') && p.ko <= 0) p.interact();
        if (!p.car && !this.dialogue.open) {
          if (inp.pressed('reload')) this.weapons.reload();
          if (inp.pressed('holster')) this.weapons.equip(null);
          if (inp.pressed('next') || inp.wheelNow) this.weapons.cycle(inp.wheelNow < 0 ? -1 : 1);
          ['w1', 'w2', 'w3'].forEach((k, i) => { if (inp.pressed(k) && this.weapons.order[i]) this.weapons.equip(this.weapons.order[i]); });
        }
        this.world.update(dt, t);
        this.vehicles.sync();
        p.update(dt, t, inp);
        this.npcs.update(dt, t);
        this.story.update(dt);
        this.camCtl.update(dt, !!p.weapon && !p.car && !this.dialogue.open && inp.down('aim'));
      }
    }
    this.effects.update(dt);
    this.world.followSun(p.position);
    this.renderer.render(this.scene, this.camera);
    if (this.started) this.hud.frame(dt);
  }
}
