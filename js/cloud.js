/* Publishing: Google sign-in and the shared works database (Firebase).
   Settles window.cloudReady with the API below, or with null when publishing is off or can't load. */
const V = '13.4.0', base = `https://www.gstatic.com/firebasejs/${V}/`;
const done = window.__cloudDone || (() => {});
const cfg = window.FIREBASE_CONFIG;

async function start() {
  if (!cfg || !cfg.apiKey || !cfg.projectId) return null;
  const [{ initializeApp }, A, F] = await Promise.all([
    import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
  const app = initializeApp(cfg), auth = A.getAuth(app), db = F.getFirestore(app);
  if (window.FIREBASE_EMULATOR) { A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(db, '127.0.0.1', 8080); }
  await auth.authStateReady();

  const works = F.collection(db, 'works');
  const PUBLIC = ['view', 'remix', 'edit'];
  const listeners = new Set();
  A.onAuthStateChanged(auth, () => { for (const f of listeners) f(api.user()); });

  const clean = (s, max) => String(s || '').replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩]/g, ' ').trim().slice(0, max);
  const meta = d => { const x = d.data(); return { id: d.id, type: x.type, title: x.title, owner: x.owner, ownerName: x.ownerName, access: x.access, thumb: x.thumb, remixOf: x.remixOf,
    updatedAt: x.updatedAt && x.updatedAt.toMillis ? x.updatedAt.toMillis() : 0, updatedByName: x.updatedByName }; };
  const me = () => { const u = auth.currentUser; if (!u) { const e = new Error('Sign in first.'); e.code = 'signed-out'; throw e; } return u; };
  const stamp = u => ({ updatedAt: F.serverTimestamp(), updatedBy: u.uid, updatedByName: api.creatorName() });

  const api = {
    user() { const u = auth.currentUser; return u ? { uid: u.uid, name: api.creatorName() } : null; },
    onUser(f) { listeners.add(f); f(api.user()); return () => listeners.delete(f); },
    async signIn() { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); return api.user(); },
    signOut() { return A.signOut(auth); },
    /* the name shown on published work: chosen by the creator, never the email */
    creatorName() {
      let n = ''; try { n = localStorage.getItem('creatorName') || ''; } catch (e) {}
      const u = auth.currentUser;
      return clean(n || (u && u.displayName ? u.displayName.split(' ')[0] : '') || 'Creator', 40) || 'Creator';
    },
    setCreatorName(n) { try { localStorage.setItem('creatorName', clean(n, 40)); } catch (e) {} },
    async publish({ type, title, access, thumb, data, remixOf = '' }) {
      const u = me(), ref = F.doc(works), b = F.writeBatch(db);
      b.set(ref, { type, title: clean(title, 60) || 'Untitled', owner: u.uid, ownerName: api.creatorName(), access, thumb: thumb || '', remixOf,
        createdAt: F.serverTimestamp(), ...stamp(u) });
      b.set(F.doc(db, 'works', ref.id, 'content', 'main'), { data: JSON.stringify(data) });
      await b.commit(); return ref.id;
    },
    /* save over an existing work: its creator, or anyone when it is set to "edit" */
    async save(id, { title, thumb, data, access }) {
      const u = me(), b = F.writeBatch(db), fields = { title: clean(title, 60) || 'Untitled', thumb: thumb || '', ...stamp(u) };
      if (access) fields.access = access;
      b.update(F.doc(db, 'works', id), fields);
      b.set(F.doc(db, 'works', id, 'content', 'main'), { data: JSON.stringify(data) });
      await b.commit();
    },
    async setAccess(id, access) { const u = me(); await F.updateDoc(F.doc(db, 'works', id), { access, ...stamp(u) }); },
    async remove(id) {
      me(); const b = F.writeBatch(db);
      b.delete(F.doc(db, 'works', id, 'content', 'main')); b.delete(F.doc(db, 'works', id)); await b.commit();
    },
    async open(id) {
      const m = await F.getDoc(F.doc(db, 'works', id));
      if (!m.exists()) { const e = new Error('not found'); e.code = 'not-found'; throw e; }
      const c = await F.getDoc(F.doc(db, 'works', id, 'content', 'main'));
      let data = null; try { data = JSON.parse(c.exists() ? c.data().data : 'null'); } catch (e) {}
      const w = meta(m), u = auth.currentUser;
      w.can = u && u.uid === w.owner ? 'own' : w.access;
      return { ...w, data };
    },
    async listPublic(type, n = 60) {
      try {
        const q = F.query(works, F.where('type', '==', type), F.where('access', 'in', PUBLIC), F.orderBy('updatedAt', 'desc'), F.limit(n));
        return (await F.getDocs(q)).docs.map(meta);
      } catch (e) {
        if (e.code !== 'failed-precondition') throw e;
        /* the index from firestore.indexes.json isn't built yet: fetch without ordering and sort here */
        const q = F.query(works, F.where('type', '==', type), F.where('access', 'in', PUBLIC), F.limit(200));
        return (await F.getDocs(q)).docs.map(meta).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, n);
      }
    },
    async listMine() {
      const u = me();
      return (await F.getDocs(F.query(works, F.where('owner', '==', u.uid)))).docs.map(meta).sort((a, b) => b.updatedAt - a.updatedAt);
    },
  };
  if (window.FIREBASE_EMULATOR) api._testSignIn = (sub, name) => A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub, email: sub + '@example.com', name, email_verified: true })));
  return api;
}

start().then(api => { window.Cloud = api; done(api); if (api) dispatchEvent(new Event('cloud-ready')); }, e => { console.warn('Publishing could not start:', e); done(null); });
