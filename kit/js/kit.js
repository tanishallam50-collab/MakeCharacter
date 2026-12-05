/* Game Kit mode for the editors. This file only exists in the downloaded kit (the website never loads it),
   so the editors check for window.KitBridge to show "Save to project" and project assets.
   It talks to server.js: assets live in assets/<type>/<name>.json. */
(function () {
  async function api(method, url, body) {
    const r = await fetch(url, { method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : {}, body: body !== undefined ? JSON.stringify(body) : undefined, cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `The kit server answered ${r.status}. Is "npm start" running?`);
    return j;
  }
  const slug = s => (String(s || 'untitled').normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase().slice(0, 50)) || 'untitled';
  const bridge = {
    on: true,
    slug,
    list: () => api('GET', '/api/assets'),
    load: (type, name) => api('GET', `/api/assets/${type}/${encodeURIComponent(name)}`),
    save: (type, name, data) => api('PUT', `/api/assets/${type}/${encodeURIComponent(slug(name))}`, data),
    remove: (type, name) => api('DELETE', `/api/assets/${type}/${encodeURIComponent(name)}`),
    importLink: link => api('POST', '/api/import', { link }),
    /* project characters, loaded once so character pickers can list them straight away */
    characters: [],
    ready: null,
  };
  bridge.ready = bridge.list().then(async all => {
    const out = [];
    for (const a of all.characters || []) { try { out.push({ name: a.name, character: await bridge.load('characters', a.name) }); } catch (e) {} }
    bridge.characters = out; return bridge;
  }).catch(e => { console.warn('Game Kit server not reachable:', e.message); return bridge; });
  window.KitBridge = bridge;

  /* website-only things are hidden in the kit */
  const css = document.createElement('style');
  css.textContent = '#pub,#pubNow,[data-gamekit],[data-gamekit-section],[data-site-only],a[href="community.html"],a[href="cutscene.html"]{display:none!important}';
  document.head.appendChild(css);
  document.addEventListener('DOMContentLoaded', () => {
    const bar = document.querySelector('.top,.bar,.nav');
    if (bar && !bar.querySelector('[data-kit-home]')) { const a = document.createElement('a'); a.href = 'index.html'; a.textContent = 'Kit home'; a.dataset.kitHome = '1'; a.style.fontWeight = '600'; bar.prepend(a); }
  });
})();
