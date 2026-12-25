// =====================================================================
//  Firebase: đăng nhập Google + lưu tiến độ + bảng xếp hạng (Firestore)
//  SDK được tải động từ gstatic → không cần bước build, chạy thẳng trên GitHub Pages
// =====================================================================
import { FIREBASE_CONFIG, FIREBASE_VERSION, PLAYERS_COLLECTION } from "./config.js?v=__V__";

let A = null; // firebase-auth module
let F = null; // firebase-firestore module
let auth = null;
let db = null;

export const ready = () => !!db;

export async function init(onUser) {
  const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
  const [appMod, authMod, fsMod] = await Promise.all([
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-auth.js`),
    import(`${base}/firebase-firestore.js`),
  ]);
  A = authMod;
  F = fsMod;
  const app = appMod.initializeApp(FIREBASE_CONFIG);
  auth = A.getAuth(app);
  auth.languageCode = "vi";
  db = F.getFirestore(app);
  A.onAuthStateChanged(auth, (u) => onUser(u));
  A.getRedirectResult(auth).catch(() => {});
}

export async function loginGoogle() {
  if (!auth) throw new Error("Firebase chưa sẵn sàng");
  const provider = new A.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  try {
    await A.signInWithPopup(auth, provider);
  } catch (e) {
    if (e && (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment")) {
      await A.signInWithRedirect(auth, provider);
      return;
    }
    throw e;
  }
}

export const logout = () => auth && A.signOut(auth);

const ref = (uid) => F.doc(db, PLAYERS_COLLECTION, uid);

export async function loadPlayer(uid) {
  const s = await F.getDoc(ref(uid));
  return s.exists() ? s.data() : null;
}

export async function savePlayer(uid, data, isNew = false) {
  const payload = { ...data, updatedAt: F.serverTimestamp() };
  if (isNew) payload.createdAt = F.serverTimestamp();
  await F.setDoc(ref(uid), payload, { merge: true });
}

export async function topPlayers(n = 100) {
  const q = F.query(F.collection(db, PLAYERS_COLLECTION), F.orderBy("score", "desc"), F.limit(n));
  const snap = await F.getDocs(q);
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
}

export async function countAbove(score) {
  try {
    const q = F.query(F.collection(db, PLAYERS_COLLECTION), F.where("score", ">", score));
    const agg = await F.getCountFromServer(q);
    return agg.data().count;
  } catch (e) {
    return null;
  }
}
