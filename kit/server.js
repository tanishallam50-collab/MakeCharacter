/* MakeCharacter Game Kit: local server.
   Run `npm start` (or `node server.js`), then open the address it prints.
   No packages needed. It only listens on this computer (127.0.0.1).

   It serves the kit's files and a small API the editors and the game use:
     GET    /api/kit                      the kit is running
     GET    /api/assets                   every asset, by type
     GET    /api/assets/<type>/<name>     one asset (JSON)
     PUT    /api/assets/<type>/<name>     save an asset (JSON body)
     DELETE /api/assets/<type>/<name>     delete an asset
     POST   /api/import  {"link": "..."}  copy a published work from the website into assets/
   Types: characters, maps, animations, movies. Files live in assets/<type>/<name>.json,
   and assets/index.json is kept up to date so the game also works from any plain static server. */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const ASSETS = path.join(ROOT, 'assets');
const TYPES = ['characters', 'maps', 'animations', 'movies'];
const PORT = +process.env.PORT || 5173;
const HOST = '127.0.0.1';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };

const config = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'kit.config.json'), 'utf8')); } catch (e) { return {}; } })();
for (const t of TYPES) fs.mkdirSync(path.join(ASSETS, t), { recursive: true });

const validName = n => typeof n === 'string' && /^[A-Za-z0-9][A-Za-z0-9 ._-]{0,79}$/.test(n) && !n.includes('..');
const slug = s => (String(s || 'untitled').normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase().slice(0, 50)) || 'untitled';
const titleOf = (type, d) => d && (type === 'characters' ? d.name : d.title) || '';

function listAssets() {
  const out = {};
  for (const t of TYPES) {
    out[t] = fs.readdirSync(path.join(ASSETS, t)).filter(f => f.endsWith('.json')).sort().map(f => {
      const file = path.join(ASSETS, t, f), st = fs.statSync(file);
      let title = ''; try { title = titleOf(t, JSON.parse(fs.readFileSync(file, 'utf8'))); } catch (e) {}
      return { name: f.slice(0, -5), title: String(title).slice(0, 80), updated: st.mtimeMs, size: st.size };
    });
  }
  return out;
}
function writeIndex() { try { fs.writeFileSync(path.join(ASSETS, 'index.json'), JSON.stringify(listAssets(), null, 1)); } catch (e) { console.warn('Could not write assets/index.json:', e.message); } }
function freeName(type, base) { let n = base, i = 2; while (fs.existsSync(path.join(ASSETS, type, n + '.json'))) n = `${base}-${i++}`; return n; }

function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function readBody(req, limit = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > limit) { reject(Object.assign(new Error('Too big'), { code: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

/* ---------- importing from the website (Firestore's public REST API) ---------- */
function fromFirestore(v) {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFirestore);
  if ('mapValue' in v) { const o = {}; for (const [k, x] of Object.entries(v.mapValue.fields || {})) o[k] = fromFirestore(x); return o; }
  return null;
}
function workIdFrom(link) {
  const s = String(link || '').trim();
  try { const u = new URL(s); const id = u.searchParams.get('work'); if (id) return id; } catch (e) {}
  return /^[A-Za-z0-9_-]{6,40}$/.test(s) ? s : null;
}
async function importWork(link) {
  const fb = config.firebase || {};
  if (!fb.projectId) throw Object.assign(new Error('kit.config.json has no Firebase project, so the kit cannot read your website. Download the kit again from the website.'), { code: 400 });
  const id = workIdFrom(link);
  if (!id) throw Object.assign(new Error('That is not a link to a published work. Copy the link from the Publish window or a community card.'), { code: 400 });
  /* FIRESTORE_EMULATOR_HOST (e.g. 127.0.0.1:8080) points the importer at Firebase's local emulator for testing */
  const host = process.env.FIRESTORE_EMULATOR_HOST ? `http://${process.env.FIRESTORE_EMULATOR_HOST}` : 'https://firestore.googleapis.com';
  const base = `${host}/v1/projects/${encodeURIComponent(fb.projectId)}/databases/(default)/documents/works/${encodeURIComponent(id)}`;
  const key = fb.apiKey ? `?key=${encodeURIComponent(fb.apiKey)}` : '';
  const get = async url => { const r = await fetch(url); if (r.status === 403 || r.status === 404) throw Object.assign(new Error('That work is private or no longer exists.'), { code: 404 }); if (!r.ok) throw Object.assign(new Error(`The website answered ${r.status}.`), { code: 502 }); return r.json(); };
  const meta = fromFirestore({ mapValue: { fields: (await get(base + key)).fields } });
  const content = fromFirestore({ mapValue: { fields: (await get(base + '/content/main' + key)).fields } });
  let data; try { data = JSON.parse(content.data); } catch (e) { throw Object.assign(new Error('That work could not be read.'), { code: 502 }); }
  const type = { character: 'characters', map: 'maps', animation: 'animations', movie: 'movies' }[meta.type];
  if (!type) throw Object.assign(new Error('Unknown kind of work.'), { code: 400 });
  const name = freeName(type, slug(meta.title || titleOf(type, data)));
  fs.writeFileSync(path.join(ASSETS, type, name + '.json'), JSON.stringify(data, null, 1));
  writeIndex();
  return { ok: true, type, name, title: meta.title, by: meta.ownerName };
}

/* ---------- server ---------- */
async function handle(req, res) {
  const url = new URL(req.url, `http://${HOST}`);
  const p = decodeURIComponent(url.pathname);
  try {
    if (p === '/api/kit') return send(res, 200, { ok: true, name: 'MakeCharacter Game Kit', website: config.website || '' });
    if (p === '/api/assets' && req.method === 'GET') return send(res, 200, listAssets());
    if (p === '/api/import' && req.method === 'POST') {
      let body; try { body = JSON.parse(await readBody(req, 64 * 1024)); } catch (e) { return send(res, 400, { error: 'Send {"link": "..."}' }); }
      return send(res, 200, await importWork(body.link));
    }
    const m = p.match(/^\/api\/assets\/([a-z]+)\/(.+)$/);
    if (m) {
      const [, type, name] = m;
      if (!TYPES.includes(type) || !validName(name)) return send(res, 400, { error: 'Bad asset type or name' });
      const file = path.join(ASSETS, type, name + '.json');
      if (req.method === 'GET') return fs.existsSync(file) ? send(res, 200, fs.readFileSync(file)) : send(res, 404, { error: 'Not found' });
      if (req.method === 'PUT') {
        const text = await readBody(req);
        try { JSON.parse(text); } catch (e) { return send(res, 400, { error: 'That is not JSON' }); }
        fs.writeFileSync(file, text); writeIndex(); return send(res, 200, { ok: true, type, name });
      }
      if (req.method === 'DELETE') { if (fs.existsSync(file)) fs.unlinkSync(file); writeIndex(); return send(res, 200, { ok: true }); }
      return send(res, 405, { error: 'Method not allowed' });
    }
    if (p.startsWith('/api/')) return send(res, 404, { error: 'Unknown API' });
    /* static files */
    let file = path.normalize(path.join(ROOT, p));
    if (!file.startsWith(ROOT + path.sep) && file !== ROOT) return send(res, 403, 'Forbidden', 'text/plain');
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) return send(res, 404, 'Not found', 'text/plain');
    if (path.basename(file) === 'kit.config.json' || file.includes(`${path.sep}node_modules${path.sep}`)) return send(res, 403, 'Forbidden', 'text/plain');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    send(res, e.code >= 400 && e.code < 600 ? e.code : 500, { error: e.message || 'Something went wrong' });
  }
}

function start(port = PORT) {
  writeIndex();
  const server = http.createServer(handle);
  return new Promise(resolve => server.listen(port, HOST, () => {
    console.log(`\n  MakeCharacter Game Kit is running at  http://${HOST}:${server.address().port}/\n`);
    console.log('  Game:          /game/');
    console.log('  Map Builder:   /mapbuilder.html');
    console.log('  Animator:      /animator.html');
    console.log('  Studio:        /studio.html');
    console.log('\n  Press Ctrl+C to stop.\n');
    resolve(server);
  }));
}
if (require.main === module) start();
module.exports = { start, importWork, listAssets };
