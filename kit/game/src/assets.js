/* Loading project assets from ../assets/<type>/<name>.json.
   With `npm start` the list comes from the server; with any other static server it comes from assets/index.json. */
export async function listAssets() {
  for (const url of ['/api/assets', '../assets/index.json']) {
    try { const r = await fetch(url, { cache: 'no-store' }); if (r.ok) return await r.json(); } catch (e) { /* try the next one */ }
  }
  return { characters: [], maps: [], animations: [], movies: [] };
}
export async function loadAsset(type, name) {
  const r = await fetch(`../assets/${type}/${encodeURIComponent(name)}.json`, { cache: 'no-store' });
  if (!r.ok) throw new Error(`Could not load assets/${type}/${name}.json`);
  return r.json();
}
