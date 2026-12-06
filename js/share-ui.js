/* Publish dialog and "open from a link" for Character Studio, the storyboard editor and the animator.
   ShareUI.init({type, noun, button, getTitle, getData, getThumb, load})
     type      'character' | 'movie' | 'animation'
     noun      word used in messages ('character', 'movie', 'animation')
     button    the page's Publish button; its label follows what you're allowed to do
     getTitle  () => current title
     getData   () => the work as a plain object (already checked and without uploaded pictures)
     getThumb  () => Promise of a small JPEG data URL
     load      (data, meta) => true when the page could open it
   ShareUI.detach() forgets the opened work, e.g. after "New". */
(function () {
  const ACCESS = [
    ['private', 'Private', 'Only you can see it.'],
    ['view', 'Anyone can view', 'Anyone with the link or on the community page can look at it.'],
    ['remix', 'Anyone can remix', 'Others can open it and save their own copy. Yours stays as it is.'],
    ['edit', 'Anyone can edit', 'Anyone signed in can change it and save over it.']];
  const ACCESS_NAME = Object.fromEntries(ACCESS.map(a => [a[0], a[1]]));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const css = `
.sh-back{position:fixed;inset:0;background:rgba(0,0,0,.45);display:none;align-items:center;justify-content:center;z-index:50;padding:16px}
.sh-back.on{display:flex}
.sh{background:var(--bg,#fff);color:var(--ink,#111);border:1px solid var(--line,#ccc);border-radius:4px;width:min(480px,100%);max-height:min(90svh,720px);overflow-y:auto;padding:18px 20px;font:15px/1.45 var(--font,system-ui,sans-serif)}
.sh h2{font:600 18px/1.3 var(--font,system-ui,sans-serif);margin:0 0 12px}
.sh p{margin:0 0 12px}
.sh .sh-note{font-size:13px;color:var(--soft,#666)}
.sh label.sh-f{display:block;font-size:13px;color:var(--soft,#666);margin:0 0 4px}
.sh input[type=text]{width:100%;font:15px var(--font,system-ui,sans-serif);padding:8px 10px;border:1px solid var(--line,#ccc);border-radius:3px;background:var(--bg,#fff);color:var(--ink,#111);margin:0 0 12px}
.sh fieldset{border:0;margin:0 0 12px;padding:0}
.sh legend{font-size:13px;color:var(--soft,#666);padding:0;margin:0 0 4px}
.sh .sh-opt{display:grid;grid-template-columns:auto 1fr;gap:0 10px;align-items:start;padding:8px 10px;border:1px solid var(--line,#ccc);margin-top:-1px;cursor:pointer}
.sh .sh-opt:first-of-type{border-radius:3px 3px 0 0}.sh .sh-opt:last-of-type{border-radius:0 0 3px 3px}
.sh .sh-opt input{margin:3px 0 0;accent-color:var(--ink,#111)}
.sh .sh-opt b{font-weight:600}
.sh .sh-opt span{grid-column:2;font-size:13px;color:var(--soft,#666)}
.sh .sh-opt:has(input:checked){background:var(--chip,#f3f3f3);position:relative}
.sh .sh-opt:has(input:disabled){cursor:default;opacity:.6}
.sh .sh-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:4px}
.sh button,.sh a.sh-b{font:500 14px var(--font,system-ui,sans-serif);min-height:38px;padding:0 14px;border-radius:3px;border:1px solid var(--line,#ccc);background:var(--bg,#fff);color:var(--ink,#111);cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
.sh button.sh-main{background:var(--ink,#111);border-color:var(--ink,#111);color:var(--bg,#fff)}
.sh button:disabled{opacity:.5;cursor:default}
.sh .sh-link{display:flex;gap:6px;margin:0 0 12px}.sh .sh-link input{margin:0}
.sh .sh-foot{border-top:1px solid var(--line,#ccc);margin-top:16px;padding-top:10px;font-size:13px;color:var(--soft,#666);display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.sh .sh-foot button{min-height:30px;padding:0 10px;font-size:13px}
.sh .sh-err{color:#b3261e;font-size:13px;margin:8px 0 0}
.sh-x{float:right;margin:-6px -8px 0 0}
`;

  let o = null, cur = null, cloud, back, box, busy = false, lastLink = '';
  const state = () => {
    if (!cur) return 'new';
    if (cur.can === 'own') return 'own';
    return cur.access; // edit, remix or view
  };
  function label() {
    if (!o || !o.button) return;
    const s = state();
    o.button.textContent = s === 'own' || s === 'edit' ? 'Save to website' : s === 'remix' ? 'Save my copy' : s === 'view' ? 'View only' : 'Publish';
    o.button.title = cur ? `"${cur.title}" by ${cur.ownerName}: ${ACCESS_NAME[cur.access]}` : 'Publish to the website';
  }
  function toast(t) { const el = document.getElementById('toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 2600); }
  const link = id => location.origin + location.pathname + '?work=' + encodeURIComponent(id);
  const why = e => {
    const c = e && e.code || '';
    if (c === 'invalid') return e.message;
    if (c === 'auth/popup-blocked') return 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.';
    if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return '';
    if (c === 'auth/unauthorized-domain') return 'Sign-in is not allowed on this address yet. The site owner needs to add it in Firebase (see README).';
    if (c === 'permission-denied') return 'The website refused that change. You may not have permission any more.';
    if (c === 'resource-exhausted') return 'Too big to publish. Try a shorter animation or fewer characters.';
    if (c === 'unavailable') return 'You seem to be offline. Try again in a moment.';
    return 'Something went wrong. Try again.';
  };

  function render(msg = '') {
    if (cloud === null && window.Cloud) { cloud = window.Cloud; cloud.onUser(() => { if (back.classList.contains('on')) render(); }); }
    const head = `<button class="sh-x" data-sh="close" aria-label="Close">Close</button>`;
    if (cloud === undefined) { box.innerHTML = head + `<h2>Publish</h2><p class="sh-note">Connecting…</p>`; return; }
    if (cloud === null) {
      box.innerHTML = head + `<h2>Publish</h2>` + (window.FIREBASE_CONFIG
        ? `<p>Publishing could not connect. Check your connection and reload the page.</p>`
        : `<p>Publishing isn't switched on for this copy of the site.</p><p class="sh-note">It works on the website once its owner adds the Firebase settings (see the README). You can still download your ${esc(o.noun)} as a file.</p>`);
      return;
    }
    const u = cloud.user(), s = state();
    if (!u && s !== 'view') {
      box.innerHTML = head + `<h2>${s === 'edit' ? 'Sign in to save changes' : s === 'remix' ? 'Sign in to save your copy' : 'Publish your ' + esc(o.noun)}</h2>
        ${cur ? `<p>"${esc(cur.title)}" by ${esc(cur.ownerName)}. ${esc(ACCESS_NAME[cur.access])}.</p>` : ''}
        <p>Sign in with your Google account. Other people only see the creator name you choose, never your email.</p>
        <div class="sh-row"><button class="sh-main" data-sh="signin">Sign in with Google</button></div>${msg ? `<p class="sh-err">${esc(msg)}</p>` : ''}`;
      return;
    }
    const foot = u ? `<div class="sh-foot"><span>Signed in as ${esc(u.name)}</span><a class="sh-b" href="community.html#mine">My work</a><button data-sh="signout">Sign out</button></div>` : '';
    if (s === 'view') {
      box.innerHTML = head + `<h2>View only</h2><p>"${esc(cur.title)}" by ${esc(cur.ownerName)}.</p><p class="sh-note">Its creator lets people look at it but not copy or change it, so it can't be saved to the website from here.</p>
        <div class="sh-row"><a class="sh-b" href="community.html">Back to the community page</a></div>` + foot;
      return;
    }
    const title = cur ? cur.title : (o.getTitle() || '');
    const acc = s === 'own' ? cur.access : s === 'edit' ? 'edit' : (cur && s === 'remix' ? 'private' : 'view');
    const lockAcc = s === 'edit';
    box.innerHTML = head + `<h2>${s === 'own' ? 'Save to the website' : s === 'edit' ? 'Save changes' : s === 'remix' ? 'Save your own copy' : 'Publish your ' + esc(o.noun)}</h2>
      ${s === 'edit' ? `<p class="sh-note">"${esc(cur.title)}" belongs to ${esc(cur.ownerName)}, who lets anyone edit it. Your changes replace what's there for everyone.</p>` : ''}
      ${s === 'remix' ? `<p class="sh-note">A remix of "${esc(cur.title)}" by ${esc(cur.ownerName)}. Theirs stays as it is.</p>` : ''}
      ${lastLink ? `<label class="sh-f" for="shLink">Link</label><div class="sh-link"><input type="text" id="shLink" readonly value="${esc(lastLink)}"><button data-sh="copy">Copy</button></div>` : ''}
      <label class="sh-f" for="shTitle">Title</label><input type="text" id="shTitle" maxlength="60" value="${esc(title)}">
      ${s === 'edit' ? '' : `<label class="sh-f" for="shName">Creator name (shown to everyone)</label><input type="text" id="shName" maxlength="40" value="${esc(u.name)}"${s === 'own' ? ' disabled' : ''}>`}
      <fieldset><legend>Who can see it</legend>${ACCESS.map(([v, n, d]) => `<label class="sh-opt"><input type="radio" name="shAcc" value="${v}"${v === acc ? ' checked' : ''}${lockAcc ? ' disabled' : ''}><b>${n}</b><span>${d}</span></label>`).join('')}</fieldset>
      <div class="sh-row"><button class="sh-main" data-sh="save"${busy ? ' disabled' : ''}>${busy ? 'Saving…' : s === 'own' || s === 'edit' ? 'Save' : s === 'remix' ? 'Save my copy' : 'Publish'}</button>
        ${s === 'own' ? `<button data-sh="asnew"${busy ? ' disabled' : ''}>Publish as a new ${esc(o.noun)}</button>` : ''}
        ${s === 'own' ? `<button data-sh="unlink">Stop saving to this one</button>` : ''}</div>
      ${msg ? `<p class="sh-err">${esc(msg)}</p>` : ''}` + foot;
  }

  async function save(asNew) {
    const u = cloud.user(); if (!u || busy) return;
    const s = asNew ? 'new' : state();
    const title = (box.querySelector('#shTitle') || {}).value || o.getTitle() || 'Untitled';
    const nameEl = box.querySelector('#shName'); if (nameEl && !nameEl.disabled && nameEl.value.trim()) cloud.setCreatorName(nameEl.value);
    const accEl = box.querySelector('input[name=shAcc]:checked'), access = accEl ? accEl.value : 'view';
    busy = true; render();
    try {
      const data = await o.getData(), thumb = await o.getThumb().catch(() => '');
      if (s === 'own' || s === 'edit') {
        await cloud.save(cur.id, { title, thumb, data, access: s === 'own' ? access : undefined });
        cur = { ...cur, title, access: s === 'own' ? access : cur.access };
        lastLink = link(cur.id); toast('Saved to the website');
      } else {
        const id = await cloud.publish({ type: o.type, title, access, thumb, data, remixOf: s === 'remix' ? cur.id : '' });
        cur = { id, title, access, owner: u.uid, ownerName: cloud.creatorName(), can: 'own' };
        lastLink = link(id); history.replaceState(null, '', '?work=' + encodeURIComponent(id));
        toast(access === 'private' ? 'Saved privately' : 'Published');
      }
      busy = false; label(); render();
    } catch (e) { busy = false; render(why(e)); }
  }

  async function openFromLink() {
    const id = new URLSearchParams(location.search).get('work'); if (!id) return;
    if (!cloud) { toast('This link needs the published website to open.'); return; }
    try {
      const w = await cloud.open(id);
      if (w.type !== o.type) { toast(`That link is for a ${w.type}, not a ${o.noun}.`); return; }
      if (!w.data || !o.load(w.data, w)) { toast(`That ${o.noun} could not be opened.`); return; }
      cur = w; lastLink = link(w.id); label();
      toast(w.can === 'own' ? `Opened your ${o.noun} "${w.title}"` : `"${w.title}" by ${w.ownerName}. ${ACCESS_NAME[w.access]}.`);
    } catch (e) {
      toast(e.code === 'permission-denied' || e.code === 'not-found' ? 'That link is private or no longer exists.' : 'Could not open that link. Try again.');
    }
  }

  function open() { back.classList.add('on'); render(); const f = box.querySelector('#shTitle,[data-sh=signin],[data-sh=close]'); if (f) f.focus(); }
  function close() { back.classList.remove('on'); if (o.button) o.button.focus(); }

  window.ShareUI = {
    init(opts) {
      o = opts;
      const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      back = document.createElement('div'); back.className = 'sh-back';
      back.innerHTML = '<div class="sh" role="dialog" aria-modal="true" aria-label="Publish"></div>';
      document.body.appendChild(back); box = back.firstChild;
      back.addEventListener('click', async e => {
        if (e.target === back) return close();
        const b = e.target.closest('[data-sh]'); if (!b) return;
        const a = b.dataset.sh;
        if (a === 'close') close();
        if (a === 'signin') { try { await cloud.signIn(); render(); } catch (err) { render(why(err)); } }
        if (a === 'signout') { await cloud.signOut(); if (cur && cur.can === 'own') { cur = null; lastLink = ''; label(); } render(); }
        if (a === 'save') save(false);
        if (a === 'asnew') save(true);
        if (a === 'unlink') { ShareUI.detach(); render(); }
        if (a === 'copy') { const i = box.querySelector('#shLink'); i.select(); (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.reject()).then(() => toast('Link copied'), () => document.execCommand('copy')); }
      });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && back.classList.contains('on')) close(); });
      if (o.button) o.button.addEventListener('click', open);
      label();
      (window.cloudReady || Promise.resolve(null)).then(c => {
        cloud = c; if (c) c.onUser(u => { if (cur && u && u.uid === cur.owner && cur.can !== 'own') { cur = { ...cur, can: 'own' }; label(); } if (back.classList.contains('on')) render(); });
        if (back.classList.contains('on')) render();
        openFromLink();
      });
    },
    open,
    detach() { cur = null; lastLink = ''; label(); if (new URLSearchParams(location.search).get('work')) history.replaceState(null, '', location.pathname); },
    current() { return cur; },
    /* small JPEG from a canvas or image, letterboxed onto a plain background */
    thumb(src, w, h, bg = '#e4e4e4') {
      return new Promise((resolve, reject) => {
        const draw = img => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
          const iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight, k = Math.min(w / iw, h / ih); g.drawImage(img, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k);
          resolve(c.toDataURL('image/jpeg', .82)); };
        if (typeof src === 'string') { const im = new Image(); im.onload = () => draw(im); im.onerror = reject; im.src = src; } else draw(src);
      });
    },
    ACCESS, ACCESS_NAME,
  };
})();
