/* Every number that decides how the game feels. Change these first.
   Units: metres, seconds, metres per second. Angles in radians unless the name says degrees. */
export const CONFIG = {
  player: {
    walk: 6, run: 9.5, aimSpeed: 0.6, airControl: 0.6,
    jump: 9.5, gravity: 28, stepHeight: 0.55, radius: 0.35, maxSlope: 0.6,
    coyoteTime: 0.12, jumpBuffer: 0.12,
    maxHealth: 100, regenDelay: 6, regenPerSecond: 4,
  },
  camera: {
    fov: 65, aimFov: 42, cutsceneFov: 38,
    distance: 4.2, aimDistance: 2.3, shoulder: 0.55, height: 1.55,
    sensitivity: 0.0026, invertY: false, smoothing: 14,
    car: { Car: 9, Truck: 12, Kart: 6 },
  },
  weapons: {
    Pistol: { damage: 25, rate: 3.5, mag: 12, give: 36, spread: 0.012, bloom: 0.012, pellets: 1, auto: false, range: 130, reload: 1.1, recoil: 0.02 },
    Rifle: { damage: 16, rate: 9, mag: 30, give: 90, spread: 0.016, bloom: 0.006, pellets: 1, auto: true, range: 160, reload: 1.4, recoil: 0.012 },
    Shotgun: { damage: 11, rate: 1.15, mag: 6, give: 18, spread: 0.075, bloom: 0.02, pellets: 8, auto: false, range: 45, reload: 1.6, recoil: 0.06 },
    headshot: 2, aimSpreadScale: 0.45, bloomRecovery: 3,
  },
  enemies: {
    sight: 36, hearing: 45, shareAlert: 15, forgetAfter: 7,
    keepDistance: { None: 1.1, Pistol: 13, Rifle: 16, Shotgun: 7 },
    accuracy: { Easy: 0.22, Normal: 0.38, Hard: 0.55 },
    reaction: { Easy: 0.9, Normal: 0.55, Hard: 0.3 },
    damageScale: 0.55, punch: 8, speed: 3.6, strafe: 1.8, retreatBelow: 0.3, patrolRadius: 6,
  },
  vehicles: {
    Car: { mass: 800, force: 9, brake: 0.9, steer: 0.55, grip: 5.5, stiffness: 40 },
    Truck: { mass: 1400, force: 7, brake: 0.9, steer: 0.45, grip: 5, stiffness: 40 },
    Kart: { mass: 260, force: 9, brake: 1, steer: 0.6, grip: 7, stiffness: 60 },
    handbrakeGrip: 1.6, ramDamage: 4,
  },
  physics: { gravity: -20, step: 1 / 60 },
  pickups: { health: 40, ammoMags: 2 },
  audio: { volume: 0.8 },
};

/* settings the player changes in the pause menu are kept in the browser */
const KEY = 'kitGameSettings';
export function loadSettings() {
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); if (typeof s.sensitivity === 'number') CONFIG.camera.sensitivity = s.sensitivity; if (typeof s.invertY === 'boolean') CONFIG.camera.invertY = s.invertY; if (typeof s.volume === 'number') CONFIG.audio.volume = s.volume; if (typeof s.fov === 'number') CONFIG.camera.fov = s.fov; } catch (e) {}
}
export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify({ sensitivity: CONFIG.camera.sensitivity, invertY: CONFIG.camera.invertY, volume: CONFIG.audio.volume, fov: CONFIG.camera.fov })); } catch (e) {}
}
