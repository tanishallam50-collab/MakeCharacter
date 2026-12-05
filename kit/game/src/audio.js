/* Sounds made in the browser (no files). Swap these for real audio files later if you like:
   load them with new Audio('../assets/sounds/x.mp3') or the Web Audio API. */
import { CONFIG } from './config.js';

let ac = null, muted = false, engine = null;
try { muted = JSON.parse(localStorage.getItem('gameMuted') || 'false') === true; } catch (e) {}
export function unlockAudio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === 'suspended') ac.resume(); return ac; }
export function toggleMute() { muted = !muted; try { localStorage.setItem('gameMuted', JSON.stringify(muted)); } catch (e) {} if (engine) engine.g.gain.value = 0; return muted; }
const vol = () => muted ? 0 : CONFIG.audio.volume;

export function shot(kind = 'Pistol', distance = 0) {
  const a = ac; if (!a || !vol()) return;
  const len = kind === 'Rifle' ? 0.12 : kind === 'Shotgun' ? 0.28 : 0.2, freq = kind === 'Shotgun' ? 1100 : 2000;
  const n = a.createBuffer(1, Math.floor(a.sampleRate * len), a.sampleRate), d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  f.type = 'lowpass'; f.frequency.value = freq * Math.max(0.3, 1 - distance / 80); g.gain.value = (kind === 'Shotgun' ? 0.7 : 0.45) * vol() * Math.max(0.08, 1 - distance / 60);
  s.buffer = n; s.connect(f).connect(g).connect(a.destination); s.start();
}
export function blip(f1 = 660, f2 = 990, len = 0.12, v = 0.15) {
  const a = ac; if (!a || !vol()) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.frequency.setValueAtTime(f1, t); o.frequency.linearRampToValueAtTime(f2, t + len);
  g.gain.setValueAtTime(v * vol(), t); g.gain.linearRampToValueAtTime(0, t + len);
  o.connect(g).connect(a.destination); o.start(); o.stop(t + len);
}
export function horn() { blip(392, 392, 0.35, 0.2); setTimeout(() => blip(330, 330, 0.25, 0.2), 120); }
export function engineSound(on, rpm) {
  const a = ac; if (!a) return;
  if (!engine) { const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 520; g.gain.value = 0; o.connect(f).connect(g).connect(a.destination); o.start(); engine = { o, g }; }
  engine.g.gain.value = on ? 0.05 * vol() : 0; engine.o.frequency.value = 45 + rpm * 75;
}
