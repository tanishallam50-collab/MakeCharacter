/* "Your maps" list for the Animator and the Storyboard editor.
   MapSources.render(element, onPick) fills the element with maps from the Map Builder (this browser),
   your published maps, and community maps that allow remixing or editing; onPick(map) gets a checked map. */
(function () {
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safe = m => { try { return MapKit.clean(m); } catch (e) { return null; } };
  let cache = null, cachedAt = 0;
  async function list() {
    if (cache && Date.now() - cachedAt < 60000) return cache;
    const out = [];
    const cur = safe(read('mapBuilderMap'));
    if (cur) out.push({ group: 'In the Map Builder now', title: cur.title, note: MapKit.count(cur.parts) + ' parts', map: cur });
    for (const m of (Array.isArray(read('mapBuilderSaves')) ? read('mapBuilderSaves') : [])) { const c = safe(m); if (c) out.push({ group: 'Saved in this browser', title: c.title, note: MapKit.count(c.parts) + ' parts', map: c }); }
    if (window.KitBridge) { const all = await KitBridge.list().catch(() => ({})); for (const m of all.maps || []) out.push({ group: 'Project maps (assets/maps)', title: m.title || m.name, note: m.name + '.json', kit: m.name }); }
    const cloud = await (window.cloudReady || Promise.resolve(null)).catch(() => null);
    if (cloud) {
      const me = cloud.user();
      const mine = me ? (await cloud.listMine().catch(() => [])).filter(w => w.type === 'map') : [];
      for (const w of mine) out.push({ group: 'Published by you', title: w.title, note: '', work: w });
      const pub = (await cloud.listPublic('map', 30).catch(() => [])).filter(w => (w.access === 'remix' || w.access === 'edit') && !(me && w.owner === me.uid));
      for (const w of pub) out.push({ group: 'Community maps', title: w.title, note: 'by ' + w.ownerName, work: w });
    }
    cache = out; cachedAt = Date.now(); return out;
  }
  async function load(item) {
    if (item.map) return item.map;
    if (item.kit) return MapKit.clean(await KitBridge.load('maps', item.kit));
    const w = await window.Cloud.open(item.work.id);
    return MapKit.clean(w.data);
  }
  function render(el, onPick) {
    if (!el) return;
    el.innerHTML = '<p class="note">Loading your maps…</p>';
    list().then(items => {
      if (!document.body.contains(el)) return;
      if (!items.length) { el.innerHTML = '<p class="note">No maps yet. Build one in the <a href="mapbuilder.html">Map Builder</a> and it shows up here.</p>'; return; }
      let h = '', g = '';
      items.forEach((it, i) => {
        if (it.group !== g) { if (g) h += '</ul>'; g = it.group; h += `<p class="note" style="margin:10px 0 4px">${esc(g)}</p><ul style="list-style:none;margin:0;padding:0;display:grid;gap:4px">`; }
        h += `<li style="display:flex;gap:8px;align-items:center;border:1px solid var(--line);border-radius:3px;padding:4px 6px 4px 10px"><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.title)}${it.note ? ` <small style="color:var(--soft)">${esc(it.note)}</small>` : ''}</span><button class="b" type="button" data-mi="${i}">Use</button></li>`;
      });
      el.innerHTML = h + '</ul><p class="note">Characters stand around the middle of the map, where the spawn point usually is.</p>';
      el.onclick = async e => {
        const b = e.target.closest('[data-mi]'); if (!b) return;
        b.disabled = true; b.textContent = 'Loading…';
        try { onPick(await load(items[+b.dataset.mi])); } catch (err) { b.disabled = false; b.textContent = 'Use'; const t = document.getElementById('toast'); if (t) { t.textContent = 'Could not load that map. Try again.'; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 2600); } }
      };
    });
  }
  window.MapSources = { list, render, refresh() { cache = null; } };
})();
