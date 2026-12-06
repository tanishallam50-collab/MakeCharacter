/* "Game Kit" download: builds a zip in the browser with the editors, the game engine (kit/) and the
   person's own assets (characters, maps, animations, and their published work when signed in).
   Any element with data-gamekit opens the dialog. Nothing is uploaded anywhere. */
(function () {
  const ROOT = 'makecharacter-game-kit/';
  const CDN = 'https://cdn.jsdelivr.net/npm/three@0.147.0/';
  const SITE = [['mapbuilder.html', 'mapbuilder.html'], ['animator.html', 'animator.html'], ['index.html', 'studio.html'],
    ['js/character.js'], ['js/mapkit.js'], ['js/sets.js'], ['js/mapsources.js'], ['js/share-ui.js'], ['js/cloud.js'], ['characters/gallery.json']];
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const slug = s => (String(s || 'untitled').normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase().slice(0, 50)) || 'untitled';

  /* ---------- zip (deflate when the browser supports it) ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  async function deflate(bytes) {
    if (typeof CompressionStream === 'undefined') return null;
    try { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { return null; }
  }
  async function zip(files) {
    const enc = new TextEncoder(), parts = [], central = []; let off = 0;
    const d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    for (const f of files) {
      const name = enc.encode(f.name), raw = f.bytes, crc = crc32(raw), z = await deflate(raw), useZ = z && z.length < raw.length, data = useZ ? z : raw;
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, useZ ? 8 : 0, true); h.setUint16(10, time, true); h.setUint16(12, date, true);
      h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, raw.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, useZ ? 8 : 0, true); c.setUint16(12, time, true); c.setUint16(14, date, true);
      c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, raw.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length;
    }
    const size = central.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...central, new Uint8Array(e.buffer)], { type: 'application/zip' });
  }

  /* editors from the website become kit pages: local three.js, the kit bridge, Studio at studio.html */
  function toKit(html) {
    let s = html;
    for (const [from, to] of [['build/three.min.js', 'vendor/three.min.js'], ['examples/js/controls/OrbitControls.js', 'vendor/OrbitControls.js'], ['examples/js/controls/TransformControls.js', 'vendor/TransformControls.js'], ['examples/js/exporters/GLTFExporter.js', 'vendor/GLTFExporter.js'], ['examples/js/loaders/GLTFLoader.js', 'vendor/GLTFLoader.js']]) s = s.split(CDN + from).join(to);
    s = s.replace('<script src="js/character.js"></script>', '<script src="js/character.js"></script>\n<script src="js/kit.js"></script>');
    s = s.replace(/<script src="js\/kitzip\.js"><\/script>\n?/g, '');
    s = s.split('href="index.html"').join('href="studio.html"');
    return s;
  }

  /* imported models are kept in this browser (IndexedDB) and maps only name them; put the files back in */
  const modelData = id => new Promise(res => { try { const r = indexedDB.open('makecharacter-models', 1); r.onupgradeneeded = () => r.result.createObjectStore('models');
    r.onsuccess = () => { try { const q = r.result.transaction('models').objectStore('models').get(id); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch (e) { res(null); } }; r.onerror = () => res(null); } catch (e) { res(null); } });
  async function withModels(map) {
    if (!map || !Array.isArray(map.assets) || !map.assets.length) return map;
    const assets = [];
    for (const a of map.assets) { if (a && a.data) { assets.push(a); continue; } const r = a && await modelData(a.id); if (r) assets.push({ id: a.id, name: a.name, data: r.data }); }
    return { ...map, assets };
  }

  /* ---------- the person's assets ---------- */
  async function gather(opts, status) {
    const out = [], used = new Set(), add = (type, title, data) => { let n = slug(title), i = 2; while (used.has(type + n)) n = `${slug(title)}-${i++}`; used.add(type + n); out.push({ type, name: n, data }); };
    const K = window.CharacterKit, okChar = c => !K || K.validate(c).ok;
    if (opts.characters) {
      const cur = read('charStudio2'); if (cur && cur.name && okChar(cur)) add('characters', cur.name, cur);
      for (const c of read('charStudioSaves') || []) if (c && c.name && okChar(c)) add('characters', c.name, c);
    }
    if (opts.maps) {
      const cur = read('mapBuilderMap'); if (cur && Array.isArray(cur.parts)) add('maps', cur.title || 'map', cur);
      for (const m of read('mapBuilderSaves') || []) if (m && Array.isArray(m.parts)) add('maps', m.title || 'map', m);
    }
    if (opts.animations) { const a = read('animatorProject'); if (a && Array.isArray(a.cast)) add('animations', a.title || 'animation', a); }
    if (opts.published && window.Cloud && window.Cloud.user()) {
      status('Fetching your published work…');
      const mine = await window.Cloud.listMine().catch(() => []);
      for (const w of mine) {
        const type = { character: 'characters', map: 'maps', animation: 'animations', movie: 'movies' }[w.type]; if (!type) continue;
        try { const full = await window.Cloud.open(w.id); if (full.data) add(type, w.title, full.data); } catch (e) {}
      }
    }
    for (const a of out) { if (a.type === 'maps') a.data = await withModels(a.data); if (a.type === 'animations' && a.data.map) a.data = { ...a.data, map: await withModels(a.data.map) }; }
    return out;
  }

  async function build(opts, status) {
    const enc = new TextEncoder(), files = [];
    const fetchBytes = async url => { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error(`Could not get ${url}`); return new Uint8Array(await r.arrayBuffer()); };
    status('Collecting the kit…');
    const manifest = await (await fetch('kit/manifest.json', { cache: 'no-cache' })).json();
    for (const f of manifest.files) files.push({ name: ROOT + f, bytes: await fetchBytes('kit/' + f) });
    for (const [from, to] of SITE) {
      let bytes = await fetchBytes(from);
      if (from.endsWith('.html')) bytes = enc.encode(toKit(new TextDecoder().decode(bytes)));
      files.push({ name: ROOT + (to || from), bytes });
    }
    const fb = window.FIREBASE_CONFIG || {};
    files.push({ name: ROOT + 'kit.config.json', bytes: enc.encode(JSON.stringify({ website: location.origin + location.pathname.replace(/[^/]*$/, ''), firebase: fb.projectId ? { projectId: fb.projectId, apiKey: fb.apiKey } : null }, null, 1)) });
    const assets = await gather(opts, status);
    for (const a of assets) files.push({ name: `${ROOT}assets/${a.type}/${a.name}.json`, bytes: enc.encode(JSON.stringify(a.data, null, 1)) });
    for (const t of ['characters', 'maps', 'animations', 'movies']) if (!assets.some(a => a.type === t)) files.push({ name: `${ROOT}assets/${t}/.keep`, bytes: new Uint8Array(0) });
    status('Packing the zip…');
    return { blob: await zip(files), count: assets.length };
  }

  async function saveBlob(name, blob) {
    const cap = window.claude && window.claude.use ? await window.claude.use('downloads').catch(() => null) : null;
    if (cap) { await cap.save({ filename: name, data: blob }); return; }
    const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  }

  /* ---------- dialog ---------- */
  const css = `.gk-back{position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:80;padding:16px}
.gk{background:var(--bg,#fff);color:var(--ink,#111);border:1px solid var(--line,#ccc);border-radius:4px;width:min(500px,100%);max-height:90svh;overflow-y:auto;padding:18px 20px;font:15px/1.45 var(--font,system-ui,sans-serif)}
.gk h2{font:600 18px/1.3 var(--font,system-ui,sans-serif);margin:0 0 8px}.gk p{margin:0 0 10px}.gk .soft{color:var(--soft,#666);font-size:13.5px}
.gk label{display:flex;gap:8px;align-items:center;margin:0 0 6px}.gk input{width:16px;height:16px;accent-color:var(--ink,#111)}
.gk .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.gk button{font:500 14px var(--font,system-ui,sans-serif);min-height:38px;padding:0 14px;border-radius:3px;border:1px solid var(--line,#ccc);background:var(--bg,#fff);color:var(--ink,#111);cursor:pointer}
.gk button.main{background:var(--ink,#111);color:var(--bg,#fff);border-color:var(--ink,#111)}.gk button:disabled{opacity:.5}.gk .st{min-height:1.4em;font-size:13.5px;color:var(--soft,#666)}`;
  function count() {
    const c = (read('charStudio2') ? 1 : 0) + (read('charStudioSaves') || []).length, m = (read('mapBuilderMap') ? 1 : 0) + (read('mapBuilderSaves') || []).length, a = read('animatorProject') ? 1 : 0;
    return { c, m, a };
  }
  function open() {
    if (!document.getElementById('gk-css')) { const s = document.createElement('style'); s.id = 'gk-css'; s.textContent = css; document.head.appendChild(s); }
    const n = count(), signed = window.Cloud && window.Cloud.user && window.Cloud.user();
    const back = document.createElement('div'); back.className = 'gk-back';
    back.innerHTML = `<div class="gk" role="dialog" aria-modal="true" aria-label="Download the Game Kit"><h2>Download the Game Kit</h2>
      <p>A folder for making your own game in VS Code: the Map Builder, Animator and Character Studio working offline, a game engine you can change, and your assets.</p>
      <p class="soft">Include from this browser:</p>
      <label><input type="checkbox" data-o="characters" checked> Your characters (${n.c})</label>
      <label><input type="checkbox" data-o="maps" checked> Your maps, with their stories and animations (${n.m})</label>
      <label><input type="checkbox" data-o="animations" checked> Your current Animator animation (${n.a})</label>
      <label><input type="checkbox" data-o="published" ${signed ? 'checked' : 'disabled'}> Everything you've published${signed ? '' : ' (sign in on the Community page first)'}</label>
      <p class="soft">After unzipping: open the folder in VS Code, run <b>npm start</b> in the terminal, and open the address it shows. README.md explains the rest.</p>
      <div class="st" role="status"></div>
      <div class="row"><button class="main" data-go>Download the zip</button><button data-x>Close</button></div></div>`;
    document.body.appendChild(back);
    const st = back.querySelector('.st'), go = back.querySelector('[data-go]'), close = () => back.remove();
    back.addEventListener('click', async e => {
      if (e.target === back || e.target.closest('[data-x]')) return close();
      if (!e.target.closest('[data-go]')) return;
      const opts = {}; back.querySelectorAll('[data-o]').forEach(i => opts[i.dataset.o] = i.checked && !i.disabled);
      go.disabled = true;
      try { const { blob, count } = await build(opts, t => st.textContent = t); st.textContent = 'Saving…'; await saveBlob('makecharacter-game-kit.zip', blob); st.textContent = `Done: ${(blob.size / 1048576).toFixed(1)} MB with ${count} asset${count === 1 ? '' : 's'}.`; }
      catch (err) { st.textContent = 'Could not build the kit: ' + (err.message || err); }
      go.disabled = false;
    });
    document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', k); } });
    go.focus();
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-gamekit]'); if (b) { e.preventDefault(); open(); } });
  window.GameKit = { open, build, toKit };
})();
