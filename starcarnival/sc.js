/* Lapisan data: Firebase Firestore (mod ONLINE) atau localStorage + BroadcastChannel (mod UJI) */
(function () {
  const C = window.SC_CONFIG;
  const hasFb = !!(C.firebaseConfig && C.firebaseConfig.apiKey);
  const SC = { mode: hasFb ? 'online' : 'uji' };
  let db = null;

  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => rej(new Error('Gagal memuatkan ' + src));
      document.head.appendChild(s);
    });
  }

  SC.ready = (async () => {
    if (!hasFb) return;
    const v = '10.12.2';
    await loadScript(`https://www.gstatic.com/firebasejs/${v}/firebase-app-compat.js`);
    await loadScript(`https://www.gstatic.com/firebasejs/${v}/firebase-firestore-compat.js`);
    const app = firebase.apps.find(a => a.name === 'starcarnival') || firebase.initializeApp(C.firebaseConfig, 'starcarnival');
    db = app.firestore();
  })();

  /* ---------- mod UJI ---------- */
  const LS_SIG = 'sc_sigs', LS_STATE = 'sc_state';
  const bc = ('BroadcastChannel' in window) ? new BroadcastChannel('starcarnival') : null;
  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const localHandlers = { sig: [], clear: [], state: [] };
  if (bc) bc.onmessage = (e) => dispatchLocal(e.data);
  function dispatchLocal(m) {
    if (!m) return;
    if (m.type === 'sig') localHandlers.sig.forEach(f => f(m.sig));
    if (m.type === 'clear') localHandlers.clear.forEach(f => f());
    if (m.type === 'state') localHandlers.state.forEach(f => f(m.state));
  }

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  SC.addSignature = async ({ name, img }) => {
    await SC.ready;
    const ts = Date.now();
    if (db) {
      await db.collection(C.collection).add({ name: name || '', img, ts });
      return;
    }
    const sig = { id: uid(), name: name || '', img, ts };
    const list = lsGet(LS_SIG, []); list.push(sig);
    if (!lsSet(LS_SIG, list)) throw new Error('Storan penuh (mod uji). Tekan Reset di skrin paparan.');
    bc && bc.postMessage({ type: 'sig', sig });
  };

  // onAdd(sig) dipanggil untuk setiap tandatangan (sedia ada + baharu). onClear() bila semua dipadam.
  SC.onSignatures = async (onAdd, onClear) => {
    await SC.ready;
    if (db) {
      let had = false;
      db.collection(C.collection).orderBy('ts').onSnapshot(snap => {
        if (snap.empty && had) { had = false; onClear && onClear(); return; }
        snap.docChanges().forEach(ch => {
          if (ch.type === 'added') { had = true; onAdd({ id: ch.doc.id, ...ch.doc.data() }); }
        });
      }, err => SC.onError && SC.onError(err));
      return;
    }
    lsGet(LS_SIG, []).forEach(onAdd);
    localHandlers.sig.push(onAdd);
    onClear && localHandlers.clear.push(onClear);
  };

  SC.setState = async (state) => {
    await SC.ready;
    const st = { ...state, ts: Date.now() };
    if (db) { await db.doc(C.stateDoc).set(st); return; }
    lsSet(LS_STATE, st);
    bc && bc.postMessage({ type: 'state', state: st });
    // tab yang sama juga perlu tahu
    localHandlers.state.forEach(f => f(st));
  };

  SC.onState = async (cb) => {
    await SC.ready;
    if (db) {
      db.doc(C.stateDoc).onSnapshot(d => cb(d.exists ? d.data() : { phase: 'idle' }), err => SC.onError && SC.onError(err));
      return;
    }
    cb(lsGet(LS_STATE, { phase: 'idle' }));
    localHandlers.state.push(cb);
  };

  SC.clearAll = async () => {
    await SC.ready;
    if (db) {
      const col = db.collection(C.collection);
      while (true) {
        const snap = await col.limit(400).get();
        if (snap.empty) break;
        const b = db.batch(); snap.docs.forEach(d => b.delete(d.ref)); await b.commit();
      }
    } else {
      lsSet(LS_SIG, []);
      bc && bc.postMessage({ type: 'clear' });
      localHandlers.clear.forEach(f => f());
    }
    await SC.setState({ phase: 'idle' });
  };

  window.SC = SC;
})();
