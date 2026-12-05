/* Start screen: pick a map and a character, then start a new game or continue a saved one.
   Maps come from assets/maps (or ?map=<name>, or ?from=builder for the Map Builder's current map).
   Characters come from assets/characters, plus the four samples. */
import { CONFIG, loadSettings, saveSettings } from './config.js';
import { listAssets, loadAsset } from './assets.js';
import { Game } from './game.js';
import { hasSave } from './save.js';
const K = window.CharacterKit, MK = window.MapKit, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
loadSettings();

const q = new URLSearchParams(location.search);
const all = await listAssets();
const maps = [], chars = [];
if (q.get('from') === 'builder') { try { const m = JSON.parse(localStorage.getItem('mapBuilderMap')); if (m) maps.push({ key: 'builder', title: (m.title || 'Map') + ' (open in the Map Builder)', map: MK.clean(m) }); } catch (e) {} }
for (const m of all.maps || []) maps.push({ key: 'asset:' + m.name, title: m.title || m.name, name: m.name });
if (!maps.length) maps.push({ key: 'sample', title: 'The old tower (sample)', map: MK.clean(MK.TEMPLATES.Mission.make()) });
for (const c of all.characters || []) chars.push({ key: 'asset:' + c.name, title: c.title || c.name, name: c.name });
K.PRESETS.forEach((p, i) => chars.push({ key: 'sample:' + i, title: p.s.name + ' (sample)', character: p.s }));

const pick = (list, want) => list.find(x => x.key === want) || list[0];
let mapChoice = pick(maps, q.get('map') ? 'asset:' + q.get('map') : localStorage.getItem('kitMap'));
let charChoice = pick(chars, localStorage.getItem('kitPlayAs'));

async function resolveMap(m) { return m.map || MK.clean(await loadAsset('maps', m.name)); }
async function resolveChar(c) { if (c.character) return c.character; const v = K.validate(await loadAsset('characters', c.name)); if (!v.ok) throw new Error(`${c.name}.json is not a valid character: ${v.errors[0]}`); return v.character; }

async function renderMenu() {
  const map = await resolveMap(mapChoice).catch(e => { $('mErr').textContent = e.message; return null; });
  $('mTitle').textContent = map ? map.title : 'Choose a map';
  $('mIntro').textContent = map ? (map.story.steps.length ? `A story in ${map.story.steps.length} step${map.story.steps.length > 1 ? 's' : ''}.` : 'Free roam: explore, drive and fight.') + (map.animations && map.animations.length ? ` ${map.animations.length} cutscene${map.animations.length > 1 ? 's' : ''}.` : '') : '';
  $('mMap').innerHTML = maps.map(m => `<option value="${esc(m.key)}" ${m === mapChoice ? 'selected' : ''}>${esc(m.title)}</option>`).join('');
  $('mChar').innerHTML = chars.map(c => `<option value="${esc(c.key)}" ${c === charChoice ? 'selected' : ''}>${esc(c.title)}</option>`).join('');
  $('mContinue').hidden = !(map && hasSave(map));
  return map;
}
let currentMap = await renderMenu();
$('mMap').onchange = async e => { mapChoice = pick(maps, e.target.value); localStorage.setItem('kitMap', mapChoice.key); currentMap = await renderMenu(); };
$('mChar').onchange = e => { charChoice = pick(chars, e.target.value); localStorage.setItem('kitPlayAs', charChoice.key); };
$('load').remove(); $('menu').classList.add('on'); $('mPlay').focus();

async function begin(resume) {
  try {
    const map = currentMap || await resolveMap(mapChoice), character = await resolveChar(charChoice);
    $('menu').classList.remove('on');
    const game = new Game({ map, character, container: $('view') });
    window.__game = game;
    game.start(resume);
    $('hp').hidden = false; $('wpn').hidden = false;
  } catch (e) { $('mErr').textContent = e.message; console.error(e); }
}
$('mPlay').onclick = () => begin(false);
$('mContinue').onclick = () => begin(true);

/* pause menu */
$('resume').onclick = () => window.__game && window.__game.pause(false);
$('restart').onclick = () => location.reload();
$('again').onclick = () => location.reload();
$('sSens').value = CONFIG.camera.sensitivity * 1000; $('sFov').value = CONFIG.camera.fov; $('sVol').value = CONFIG.audio.volume; $('sInv').checked = CONFIG.camera.invertY;
$('sSens').oninput = e => { CONFIG.camera.sensitivity = +e.target.value / 1000; saveSettings(); };
$('sFov').oninput = e => { CONFIG.camera.fov = +e.target.value; saveSettings(); };
$('sVol').oninput = e => { CONFIG.audio.volume = +e.target.value; saveSettings(); };
$('sInv').onchange = e => { CONFIG.camera.invertY = e.target.checked; saveSettings(); };
