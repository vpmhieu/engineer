// =====================================================================
//  Firebase cho phần 2: dùng chung project & đăng nhập với phần 1,
//  hồ sơ riêng ở collection "kysudien2_players" (xếp hạng theo tiền)
// =====================================================================
import { FIREBASE_CONFIG, FIREBASE_VERSION, PLAYERS_COLLECTION } from "../../js/config.js?v=__V__";

export const COL = "kysudien2_players";
let A = null, F = null, auth = null, db = null;

export const ready = () => !!db;

export async function init(onUser) {
  const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
  const [appMod, authMod, fsMod] = await Promise.all([import(`${base}/firebase-app.js`), import(`${base}/firebase-auth.js`), import(`${base}/firebase-firestore.js`)]);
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
    if (e && (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment")) return A.signInWithRedirect(auth, provider);
    throw e;
  }
}

export const logout = () => auth && A.signOut(auth);

export async function loadPlayer(uid) {
  const s = await F.getDoc(F.doc(db, COL, uid));
  return s.exists() ? s.data() : null;
}

// Tên đã đặt ở phần 1 (nếu có) để dùng lại
export async function loadV1Name(uid) {
  try {
    const s = await F.getDoc(F.doc(db, PLAYERS_COLLECTION, uid));
    return s.exists() ? s.data().name || null : null;
  } catch (e) {
    return null;
  }
}

export async function savePlayer(uid, data, isNew = false) {
  const payload = { ...data, updatedAt: F.serverTimestamp() };
  if (isNew) payload.createdAt = F.serverTimestamp();
  await F.setDoc(F.doc(db, COL, uid), payload, { merge: true });
}

export async function topPlayers(n = 50) {
  const q = F.query(F.collection(db, COL), F.orderBy("money", "desc"), F.limit(n));
  const snap = await F.getDocs(q);
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
}

export async function countAbove(money) {
  try {
    const q = F.query(F.collection(db, COL), F.where("money", ">", money));
    return (await F.getCountFromServer(q)).data().count;
  } catch (e) {
    return null;
  }
}
