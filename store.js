// Tơ Hồng — lớp lưu trữ. Có Firebase config → Firestore; chưa có → chế độ thử (localStorage, chỉ trên máy này).
import { firebaseConfig } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.4.0';
export const demo = !firebaseConfig.apiKey;

const ms = (t) => (t && typeof t.toMillis === 'function' ? t.toMillis() : t || 0);
const norm = (id, d) => ({ ...d, id, createdAt: ms(d.createdAt), updatedAt: ms(d.updatedAt) });

let fb;
async function firebase() {
  if (!fb) fb = (async () => {
    const [app, fs, auth] = await Promise.all([
      import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-firestore.js`), import(`${SDK}/firebase-auth.js`),
    ]);
    const a = app.initializeApp(firebaseConfig);
    return { fs, auth, db: fs.getFirestore(a), au: auth.getAuth(a) };
  })();
  return fb;
}

// ---------- Chế độ thử ----------
const KEY = { profiles: 'tohong-demo-profiles', matches: 'tohong-demo-matches' };
const read = (k) => { try { return JSON.parse(localStorage.getItem(KEY[k])) || []; } catch { return []; } };
const listeners = { profiles: new Set(), matches: new Set() };
function write(k, list) {
  localStorage.setItem(KEY[k], JSON.stringify(list));
  listeners[k].forEach((cb) => cb(list));
}
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function demoWatch(k, cb) {
  const fire = () => cb(read(k));
  listeners[k].add(cb);
  const onStorage = (e) => e.key === KEY[k] && fire();
  addEventListener('storage', onStorage);
  setTimeout(fire);
  return () => { listeners[k].delete(cb); removeEventListener('storage', onStorage); };
}
function demoPatch(k, id, patch) {
  write(k, read(k).map((x) => (x.id === id ? { ...x, ...patch, updatedAt: Date.now() } : x)));
}

// ---------- API ----------
export async function submitProfile(data) {
  if (demo) {
    write('profiles', [...read('profiles'), { ...data, id: newId(), status: 'moi', createdAt: Date.now() }]);
    return;
  }
  const { fs, db } = await firebase();
  await fs.addDoc(fs.collection(db, 'profiles'), { ...data, status: 'moi', createdAt: fs.serverTimestamp() });
}

export async function onUser(cb) {
  if (demo) { setTimeout(() => cb({ email: 'chế độ thử' })); return; }
  const { auth, au } = await firebase();
  auth.onAuthStateChanged(au, cb);
}
export async function login(email, password) {
  const { auth, au } = await firebase();
  await auth.signInWithEmailAndPassword(au, email, password);
}
export async function logout() {
  if (demo) return;
  const { auth, au } = await firebase();
  await auth.signOut(au);
}

async function watch(k, cb, onError) {
  if (demo) return demoWatch(k, cb);
  const { fs, db } = await firebase();
  return fs.onSnapshot(fs.collection(db, k), (snap) => cb(snap.docs.map((d) => norm(d.id, d.data()))), onError);
}
export const watchProfiles = (cb, onError) => watch('profiles', cb, onError);
export const watchMatches = (cb, onError) => watch('matches', cb, onError);

async function patch(k, id, data) {
  if (demo) return demoPatch(k, id, data);
  const { fs, db } = await firebase();
  await fs.updateDoc(fs.doc(db, k, id), { ...data, updatedAt: fs.serverTimestamp() });
}
export const updateProfile = (id, data) => patch('profiles', id, data);
export const updateMatch = (id, data) => patch('matches', id, data);

export async function addMatch(m) {
  if (demo) { write('matches', [...read('matches'), { ...m, id: newId(), createdAt: Date.now() }]); return; }
  const { fs, db } = await firebase();
  await fs.addDoc(fs.collection(db, 'matches'), { ...m, createdAt: fs.serverTimestamp() });
}

export async function removeProfile(id) {
  if (demo) { write('profiles', read('profiles').filter((x) => x.id !== id)); return; }
  const { fs, db } = await firebase();
  await fs.deleteDoc(fs.doc(db, 'profiles', id));
}
export async function removeMatch(id) {
  if (demo) { write('matches', read('matches').filter((x) => x.id !== id)); return; }
  const { fs, db } = await firebase();
  await fs.deleteDoc(fs.doc(db, 'matches', id));
}
