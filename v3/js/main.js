// =====================================================================
//  Kỹ sư điện bất đắc dĩ 3 — Cắm điện: giao diện & luồng game
// =====================================================================
import { LEVELS, CHAPTERS } from "./levels.js?v=__V__";
import * as E from "./engine.js?v=__V__";
import * as ART from "./art.js?v=__V__";
import { Board } from "./board.js?v=__V__";
import * as FB from "./cloud.js?v=__V__";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const clone = (o) => JSON.parse(JSON.stringify(o));
const store = {
  get(k, d = null) {
    try {
      const v = localStorage.getItem(k);
      return v == null ? d : JSON.parse(v);
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  },
};

const ANIMALS = ["Cò", "Gấu", "Mèo", "Hổ", "Báo", "Voi", "Khỉ", "Cáo", "Sóc", "Thỏ", "Rùa", "Vịt", "Gà", "Ngựa", "Trâu", "Dê", "Cừu", "Nai", "Cú mèo", "Cá heo", "Gấu trúc", "Hà mã", "Nhím", "Vẹt", "Rái cá", "Chim cánh cụt"];
const randomName = () => `${ANIMALS[Math.floor(Math.random() * ANIMALS.length)]} kỹ sư`;
const NAME_MAX = 24;
const cleanName = (s) => String(s || "").normalize("NFC").replace(/\s+/g, " ").trim();
const tsMs = (t) => (t && typeof t.toMillis === "function" ? t.toMillis() : null);

// ───────────────────────── Trạng thái ─────────────────────────
const S = {
  user: null,
  fbState: "loading",
  name: store.get("kysu_name") || randomName(),
  progress: store.get("kysu3_progress", {}), // {L1:{stars, moves}}
  idx: -1,
  L: null,
  st: null,
  won: false,
  cloud: null,
  syncErr: null,
  muted: !!store.get("kysu3_muted"),
};
store.set("kysu_name", S.name);

const cleared = () => LEVELS.filter((l) => S.progress[l.id]?.stars > 0).length;
const totalStars = () => LEVELS.reduce((s, l) => s + (S.progress[l.id]?.stars || 0), 0);
const unlocked = (i) => i === 0 || !!S.progress[LEVELS[i - 1]?.id]?.stars || (i >= 2 && !!S.progress[LEVELS[i - 2]?.id]?.stars);

let board = null;

// ───────────────────────── Âm thanh nhỏ (WebAudio) ─────────────────────────
let AC = null;
function sound(kind) {
  if (S.muted) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime;
    const tone = (f, d, type = "sine", v = 0.12, at = 0, f2 = null) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t + at);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + at + d);
      g.gain.setValueAtTime(v, t + at);
      g.gain.exponentialRampToValueAtTime(0.001, t + at + d);
      o.connect(g).connect(AC.destination);
      o.start(t + at);
      o.stop(t + at + d + 0.02);
    };
    if (kind === "in") (tone(1400, 0.04, "square", 0.08), tone(520, 0.08, "triangle", 0.1, 0.03));
    else if (kind === "out") tone(700, 0.06, "triangle", 0.07, 0, 380);
    else if (kind === "on") tone(880, 0.07, "sine", 0.08);
    else if (kind === "off") tone(440, 0.07, "sine", 0.06);
    else if (kind === "power") (tone(220, 0.25, "sawtooth", 0.04, 0, 440), tone(660, 0.12, "sine", 0.06, 0.12));
    else if (kind === "trip") (tone(90, 0.22, "sawtooth", 0.12), tone(1800, 0.05, "square", 0.05, 0.02));
    else if (kind === "win") [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, "triangle", 0.11, i * 0.11));
  } catch (e) {}
}

// ───────────────────────── Toast & Modal ─────────────────────────
let toastTimer = 0;
function toast(msg, ms = 2600) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), ms);
}
function modal(html, { cls = "", onClose, dismissable = true } = {}) {
  const wrap = document.createElement("div");
  wrap.className = "modal-backdrop";
  wrap.innerHTML = `<div class="modal ${cls}" role="dialog" aria-modal="true">${dismissable ? '<button class="modal-x" data-close aria-label="Đóng">✕</button>' : ""}${html}</div>`;
  const close = () => {
    wrap.classList.add("out");
    setTimeout(() => wrap.remove(), 160);
    document.removeEventListener("keydown", onKey);
    onClose && onClose();
  };
  const onKey = (e) => e.key === "Escape" && dismissable && close();
  let downOnBackdrop = false;
  wrap.addEventListener("pointerdown", (e) => (downOnBackdrop = e.target === wrap));
  wrap.addEventListener("click", (e) => {
    if ((e.target === wrap && downOnBackdrop && dismissable) || e.target.closest("[data-close]")) close();
  });
  document.addEventListener("keydown", onKey);
  $("modal-root").appendChild(wrap);
  return { el: wrap.querySelector(".modal"), close };
}

// ───────────────────────── Người dùng & đám mây ─────────────────────────
function renderUser() {
  const box = $("user-box");
  const avatar = S.user?.photoURL ? `<img src="${esc(S.user.photoURL)}" alt="" referrerpolicy="no-referrer">` : `<span class="ava-fallback">${esc(S.name.slice(0, 1))}</span>`;
  let action = "";
  if (S.user) action = `<button class="btn ghost sm" id="btn-logout" title="Đăng xuất">⎋</button>`;
  else if (S.fbState === "ok") action = `<button class="btn google sm" id="btn-login"><span class="g">G</span> <span class="hide-sm">Đăng nhập</span></button>`;
  else if (S.fbState === "loading") action = `<span class="muted sm">đang kết nối…</span>`;
  else action = `<span class="muted sm">offline</span>`;
  box.innerHTML = `<button class="user-chip" id="btn-profile" title="Đổi tên">${avatar}<span class="uname">${esc(S.name)}</span><span class="pen">✏️</span></button>${action}`;
  $("btn-profile").onclick = openProfile;
  $("btn-login") && ($("btn-login").onclick = doLogin);
  $("btn-logout") && ($("btn-logout").onclick = doLogout);
  $("score-chip").innerHTML = `🔌 <b>${cleared()}</b>/${LEVELS.length} · ⭐ <b>${totalStars()}</b>`;
  $("btn-mute").textContent = S.muted ? "🔇" : "🔊";
}

async function doLogin() {
  try {
    await FB.loginGoogle();
  } catch (e) {
    const code = e?.code || e?.message || "";
    if (code.includes("popup-closed") || code.includes("cancelled-popup")) return;
    if (code.includes("unauthorized-domain")) toast("Tên miền này chưa được cho phép trong Firebase Auth → Authorized domains.", 6000);
    else if (code.includes("operation-not-allowed")) toast("Chưa bật đăng nhập Google trong Firebase Console.", 6000);
    else toast("Đăng nhập thất bại: " + code, 5000);
  }
}
function doLogout() {
  const m = modal(`<h2>Đăng xuất?</h2><p>Tiến độ đã lưu trên tài khoản. Máy này sẽ về chế độ khách.</p>
    <div class="row-btns"><button class="btn ghost" data-close>Ở lại</button><button class="btn danger" id="lo-ok">Đăng xuất</button></div>`);
  m.el.querySelector("#lo-ok").onclick = async () => {
    m.close();
    await FB.logout();
    S.progress = {};
    S.cloud = null;
    store.set("kysu3_progress", {});
    for (const L of LEVELS) store.del("kysu3_st2_" + L.id);
    S.name = randomName();
    store.set("kysu_name", S.name);
    renderUser();
    showHome();
  };
}

const compactProgress = () => {
  const p = {};
  for (const L of LEVELS) if (S.progress[L.id]?.stars) p[L.id] = S.progress[L.id].stars;
  return p;
};
async function pushCloud(isNew = false, { silent = false } = {}) {
  if (!S.user || !FB.ready()) return null;
  const c = cleared(), st = totalStars();
  // giữ mốc thời gian nếu số màn không đổi (đổi tên, thêm sao không làm tụt hạng)
  const kept = S.cloud && S.cloud.cleared === c && S.cloud.reachedAt ? S.cloud.reachedAt : null;
  const save = (t) => FB.savePlayer(S.user.uid, { name: S.name, cleared: c, stars: st, reachedAt: t, score: FB.scoreOf(c, t), progress: compactProgress() }, isNew);
  try {
    let t = kept ?? Date.now();
    try {
      await save(t);
    } catch (e) {
      if (kept == null || e.code !== "permission-denied") throw e;
      t = Date.now();
      await save(t);
    }
    S.cloud = { cleared: c, reachedAt: t };
    S.syncErr = null;
    return null;
  } catch (e) {
    console.warn(e);
    S.syncErr = e.code || e.message || String(e);
    if (!silent) toast("Không lưu được lên bảng xếp hạng (" + S.syncErr + ")", 5000);
    return e;
  }
}
async function onUser(u) {
  S.user = u || null;
  renderUser();
  if (!u) return;
  try {
    const d = await FB.loadPlayer(u.uid);
    if (d) {
      if (d.name) S.name = cleanName(d.name);
      for (const [id, stars] of Object.entries(d.progress || {})) {
        const cur = S.progress[id];
        if (!cur || (cur.stars || 0) < stars) S.progress[id] = { ...(cur || {}), stars };
      }
    } else {
      const n1 = await FB.loadV1Name(u.uid);
      if (n1) S.name = cleanName(n1);
    }
    S.cloud = d ? { cleared: d.cleared || 0, reachedAt: d.reachedAt ?? tsMs(d.updatedAt) } : null;
    store.set("kysu_name", S.name);
    store.set("kysu3_progress", S.progress);
    if (!d || d.cleared !== cleared() || d.stars !== totalStars() || d.name !== S.name) await pushCloud(!d);
    toast(`Chào ${S.name}! 🔌`);
  } catch (e) {
    console.warn(e);
    toast("Không đồng bộ được (" + (e.code || e.message) + ")", 5000);
  }
  renderUser();
  if (S.idx < 0) showHome();
}

function openProfile() {
  const m = modal(`<h2>✏️ Đổi tên kỹ sư</h2>
    <label class="field"><span>Tên hiển thị trên bảng xếp hạng</span><input id="pf-name" value="${esc(S.name)}" autocomplete="off" spellcheck="false"></label>
    <div class="name-meta"><span id="pf-err" class="name-err"></span><span id="pf-count"></span></div>
    <div class="row-btns"><button class="btn ghost" id="pf-rand">🎲 Ngẫu nhiên</button><button class="btn primary" id="pf-ok">Lưu tên</button></div>
    ${S.user ? "" : `<p class="muted sm">Chưa đăng nhập: tên chỉ lưu trên máy này.</p>`}`);
  const inp = m.el.querySelector("#pf-name"), cnt = m.el.querySelector("#pf-count"), err = m.el.querySelector("#pf-err");
  const upd = () => {
    const n = [...cleanName(inp.value)].length;
    cnt.textContent = `${n}/${NAME_MAX}`;
    cnt.classList.toggle("over", n > NAME_MAX);
  };
  inp.oninput = upd;
  upd();
  m.el.querySelector("#pf-rand").onclick = () => ((inp.value = randomName()), upd());
  const save = async () => {
    const v = cleanName(inp.value), n = [...v].length;
    if (n < 2 || n > NAME_MAX) return (err.textContent = `Tên cần 2–${NAME_MAX} ký tự.`);
    const old = S.name;
    S.name = v;
    store.set("kysu_name", v);
    const e = await pushCloud();
    if (e) {
      S.name = old;
      store.set("kysu_name", old);
      return (err.textContent = "Không lưu được: " + (e.code || e.message));
    }
    m.close();
    renderUser();
  };
  m.el.querySelector("#pf-ok").onclick = save;
  inp.onkeydown = (e) => e.key === "Enter" && !e.isComposing && e.keyCode !== 229 && save();
  setTimeout(() => inp.select(), 50);
}

async function openRank() {
  const m = modal(`<h2>🏆 Bảng xếp hạng thợ cắm điện</h2><p class="muted">Xếp theo số màn đã qua; bằng nhau thì ai đạt mốc trước đứng trên.</p><div id="rk-body" class="rk-body"><div class="spinner"></div></div>`, { cls: "wide" });
  const body = m.el.querySelector("#rk-body");
  if (!FB.ready()) return (body.innerHTML = `<p class="muted">Không kết nối được máy chủ.</p>`);
  try {
    const list = await FB.topPlayers(100);
    if (!list.length) return (body.innerHTML = `<p class="muted">Chưa có ai. Hãy là người đầu tiên!</p>`);
    const tOf = (p) => p.reachedAt ?? tsMs(p.updatedAt) ?? Infinity;
    list.sort((a, b) => (b.cleared || 0) - (a.cleared || 0) || tOf(a) - tOf(b));
    const medal = (k) => (k === 0 ? "🥇" : k === 1 ? "🥈" : k === 2 ? "🥉" : k + 1);
    const when = (t) => (Number.isFinite(t) ? new Date(t).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" }) : "");
    let html = `<table class="rk"><thead><tr><th>#</th><th>Kỹ sư</th><th>Màn</th><th>⭐</th></tr></thead><tbody>`;
    list.forEach((p, k) => {
      const me = S.user && p.uid === S.user.uid;
      html += `<tr class="${me ? "me" : ""}"><td class="rk-n">${medal(k)}</td><td>${esc(p.name || "Kỹ sư vô danh")}${me ? ' <span class="you">bạn</span>' : ""}<div class="rk-t">đạt ${p.cleared || 0} màn lúc ${when(tOf(p))}</div></td><td><b>${p.cleared || 0}</b>/${LEVELS.length}</td><td>${p.stars || 0}</td></tr>`;
    });
    html += `</tbody></table>`;
    const mine = S.user && list.find((p) => p.uid === S.user.uid);
    if (!S.user) html += `<div class="rk-me">Bạn chưa đăng nhập — <button class="btn google sm" id="rk-login"><span class="g">G</span> Đăng nhập để lên bảng</button></div>`;
    if (S.user && (S.syncErr || (mine && (mine.cleared !== cleared() || mine.stars !== totalStars()))))
      html += `<div class="rk-me rk-warn">⚠️ Máy chủ chưa cập nhật tiến độ của bạn${S.syncErr ? " (" + esc(S.syncErr) + ")" : ""}. <button class="btn ghost sm" id="rk-sync">🔄 Lưu lại</button></div>`;
    body.innerHTML = html;
    const b = body.querySelector("#rk-login");
    if (b) b.onclick = () => (m.close(), doLogin());
    const sy = body.querySelector("#rk-sync");
    if (sy) sy.onclick = async () => (await pushCloud(), m.close(), openRank());
  } catch (e) {
    body.innerHTML = `<p class="muted">Không tải được bảng (${esc(e.code || e.message)}).</p>`;
  }
}

function openHelp() {
  modal(
    `<h2>📘 Cách chơi</h2>
    <div class="help">
      <p>🎯 <b>Mục tiêu:</b> làm cho <b>tất cả thiết bị</b> cùng chạy.</p>
      <p>🔌 <b>Kéo phích cắm</b> (đầu dây) thả vào một <b>lỗ cắm</b>. Kéo phích đang cắm ra để rút. Dây có độ dài cố định — vòng nét đứt khi kéo là tầm với của dây; các lỗ sáng xanh là lỗ với tới được.</p>
      <p>🔋 <b>Phích to:</b> cục sạc điện thoại, cục nguồn tivi… thân to bè nên cắm vào là <b>che luôn lỗ bên cạnh</b> (có loại che bên phải, bên trái, hoặc cả hai bên). Mẹo: cắm nó ở lỗ ngoài cùng cho thân thò ra ngoài ổ.</p>
      <p>🧩 <b>Ổ điện</b> cũng có dây và phích: phải cắm ổ vào <b>nguồn</b> (ổ âm tường, trạm pin) hoặc vào một ổ khác đang có điện thì nó mới có điện.</p>
      <p>⚡ <b>Công suất:</b> mỗi thiết bị ghi số W, mỗi ổ / nguồn có giới hạn. Tổng W cắm vào vượt giới hạn là ổ <b>nhảy cầu dao</b> — mọi thứ cắm vào nó tắt.</p>
      <p>💧 <b>Vũng nước:</b> dây đi qua là chập, ổ đang cấp cho nó bị ngắt. 🔥 <b>Bếp lửa:</b> dây đi qua là cháy, món đó mất điện.</p>
      <p>🔘 <b>Công tắc</b> trên ổ: bấm để bật/tắt. ✕ đỏ = <b>lỗ hỏng</b>. 🔁 Cắm ổ vòng tròn vào nhau thì chẳng có điện đâu.</p>
      <h3>⭐ Tính sao</h3>
      <ul class="glossary"><li>⭐ Tất cả thiết bị chạy.</li><li>⭐⭐ Số lần cắm ≤ mức chuẩn + 2.</li><li>⭐⭐⭐ Số lần cắm ≤ mức chuẩn <b>và</b> dây chéo nhau không quá mức tối thiểu (dấu ✕ đỏ trên dây).</li></ul>
      <p class="muted sm">Chỉ tính lần <b>cắm vào</b>; rút ra không tính. Bấm “Làm lại” để đếm lại từ đầu.</p>
    </div>
    <div class="row-btns"><button class="btn primary" data-close>Bắt đầu cắm!</button></div>`,
    { cls: "wide" }
  );
}

// ───────────────────────── Sảnh ─────────────────────────
function showHome() {
  S.idx = -1;
  $("screen-play").hidden = true;
  $("screen-home").hidden = false;
  renderHome();
  window.scrollTo({ top: 0 });
}
function renderHome() {
  const next = LEVELS.findIndex((l, i) => unlocked(i) && !S.progress[l.id]?.stars);
  let html = `<div class="hero v3-hero">
    <div class="hero-text">
      <div class="kicker">🔌 PHẦN 3 · CẮM ĐIỆN</div>
      <h1>Kỹ sư điện <em>bất đắc dĩ</em> 3</h1>
      <p>Ra nghề rồi mà về nhà vẫn bị sai vặt: <b>cắm điện</b>. Quạt thì nhiều, ổ thì ít, dây thì ngắn, nồi cơm thì hút điện như hút trà sữa. Kéo phích, cắm ổ, nối ổ vào ổ — sao cho <b>tất cả cùng chạy</b> mà không nhảy cầu dao.</p>
      <div class="hero-stats"><div><b>${cleared()}</b><span>/ ${LEVELS.length} màn</span></div><div><b>${totalStars()}</b><span>sao</span></div></div>
      <div class="row-btns left"><button class="btn primary lg" id="h-play">${next < 0 ? "🏆 Chơi lại" : cleared() ? "▶ Chơi tiếp" : "▶ Bắt đầu cắm"}</button><button class="btn ghost" id="h-rank">🏆 Xếp hạng</button><button class="btn ghost" id="h-help">📘 Cách chơi</button></div>
      <div class="row-btns left other"><a class="btn ghost sm" href="../">← Phần 1</a><a class="btn ghost sm" href="../v2/">Phần 2</a></div>
    </div>
    <div class="hero-art" aria-hidden="true">
      <img class="ha fan1" src="img/fan_orange.webp" alt=""><img class="ha fan2" src="img/fan_blue.webp" alt=""><img class="ha cook" src="img/cooker_red.webp" alt="">
      <img class="ha strip" src="img/strip3.webp" alt=""><svg class="ha plug1" viewBox="-17 -29 34 55">${ART.plugSVG("std", E.PLUGS.std, 0, 0, "pink", true)}</svg><svg class="ha plug2" viewBox="-19 -27 79 53">${ART.plugSVG("wide", E.PLUGS.wide, 0, 0, "green", true)}</svg>
    </div>
  </div>`;
  for (const ch of CHAPTERS) {
    const lv = LEVELS.map((l, i) => [l, i]).filter(([l]) => l.ch === ch.n);
    const done = lv.filter(([l]) => S.progress[l.id]?.stars).length;
    html += `<section class="chapter"><div class="ch-head"><div><div class="ch-num">${ch.icon} Chương ${ch.n}</div><h2>${esc(ch.title)}</h2><p>${esc(ch.desc)}</p></div><div class="ch-prog">${done}/${lv.length}</div></div><div class="lv-grid">`;
    for (const [L, i] of lv) {
      const pr = S.progress[L.id], open = unlocked(i);
      const devs = L.items.filter((it) => E.typeOf(it).dev);
      const icons = [...new Set(devs.map((d) => ({ fan: "🌀", cooker: "🍚", lamp: "💡", tv: "📺", kettle: "🫖", speaker: "🔊", phone: "📱" })[d.kind]))].join("");
      const extra = `${(L.zones || []).some((z) => z.kind === "water") ? "💧" : ""}${(L.zones || []).some((z) => z.kind === "fire") ? "🔥" : ""}${L.items.some((it) => it.kind === "battery") ? "🔋" : ""}${L.init ? "🔀" : ""}`;
      html += `<button class="lv-card v3${pr?.stars ? " done" : ""}${open ? "" : " locked"}" data-idx="${i}" ${open ? "" : "disabled"}>
        <div class="lv-top"><span class="lv-n">${i + 1}</span><span class="mech-ic">${extra}</span></div>
        <div class="lv-title">${esc(L.title)}</div>
        <div class="lv-dev">${icons} <span class="muted sm">× ${devs.length}</span></div>
        <div class="lv-foot">${open ? (pr?.stars ? `<span class="stars">${"⭐".repeat(pr.stars)}${"☆".repeat(3 - pr.stars)}</span><span class="muted sm">${pr.moves} lần cắm</span>` : `<span class="muted sm">Chuẩn: ${L.par} lần cắm</span>`) : "🔒 Qua màn trước để mở"}</div>
      </button>`;
    }
    html += `</div></section>`;
  }
  $("screen-home").innerHTML = html;
  $("h-play").onclick = () => openLevel(next < 0 ? 0 : next);
  $("h-rank").onclick = openRank;
  $("h-help").onclick = openHelp;
  $("screen-home").querySelectorAll(".lv-card:not(.locked)").forEach((b) => (b.onclick = () => openLevel(+b.dataset.idx)));
}

// ───────────────────────── Màn chơi ─────────────────────────
function freshState(L) {
  const st = E.initState(L);
  for (const it of L.items) if (it.sw === false) st.sw[it.id] = false;
  return st;
}
function openLevel(i) {
  if (!unlocked(i)) return;
  S.idx = i;
  S.L = LEVELS[i];
  const saved = store.get("kysu3_st2_" + S.L.id);
  S.st = saved && saved.plugs && Object.keys(saved.plugs).length === S.L.items.filter(E.hasCord).length ? saved : freshState(S.L);
  S.won = false;
  $("screen-home").hidden = true;
  $("screen-play").hidden = false;
  renderInfo();
  board.load(S.L, S.st);
  S.prevWorking = new Set(board.res.working);
  S.prevTrip = new Set(board.res.tripped.keys());
  updateStatus();
  window.scrollTo({ top: 0 });
  fitBoard();
  if (S.L.tip && !store.get("kysu3_tip_" + S.L.id)) {
    store.set("kysu3_tip_" + S.L.id, 1);
    setTimeout(() => toast("💡 " + S.L.tip, 5200), 350);
  }
}
function renderInfo() {
  const L = S.L, ch = CHAPTERS.find((c) => c.n === L.ch);
  const devs = L.items.filter((it) => E.typeOf(it).dev);
  const total = devs.reduce((s, d) => s + E.wattOf(d), 0);
  $("lv-info").innerHTML = `
    <div class="ch-num">${ch.icon} Chương ${ch.n} · ${esc(ch.title)}</div>
    <h2><span class="lv-badge">${S.idx + 1}</span> ${esc(L.title)}</h2>
    <p class="story">${esc(L.story)}</p>
    ${L.tip ? `<div class="tip">💡 ${esc(L.tip)}</div>` : ""}
    <div class="goal"><b>🎯 Mục tiêu:</b> bật đủ <b>${devs.length}</b> thiết bị (tổng ${total >= 1000 ? (total / 1000).toLocaleString("vi-VN") + "kW" : total + "W"}).</div>
    <div class="crit">
      <div>⭐ Tất cả cùng chạy</div>
      <div>⭐⭐ ≤ <b>${L.par + 2}</b> lần cắm</div>
      <div>⭐⭐⭐ ≤ <b>${L.par}</b> lần cắm${L.minCross ? ` và ≤ <b>${L.minCross}</b> chỗ dây chéo` : " và <b>không</b> dây nào chéo nhau"}</div>
    </div>
    ${S.progress[L.id]?.stars ? `<div class="best">🏅 Kỷ lục: ${"⭐".repeat(S.progress[L.id].stars)} · ${S.progress[L.id].moves} lần cắm</div>` : ""}`;
  $("lv-prev").disabled = S.idx <= 0;
  $("lv-next").disabled = S.idx >= LEVELS.length - 1 || !unlocked(S.idx + 1);
}
function updateStatus() {
  const r = board.res, L = S.L;
  const n = r.working.length, tot = r.devCount;
  const stars = E.starsFor(L, r.win ? r : { ...r, win: true }, S.st.moves);
  const notes = [];
  for (const [id, why] of r.tripped) {
    const it = L.items.find((x) => x.id === id);
    notes.push(why === "wet" ? `💦 ${E.typeOf(it).name} bị chập nước` : `⚡ ${E.typeOf(it).name} quá tải (${r.load.get(id)}W > ${E.capOf(it)}W)`);
  }
  if (r.burnt.size) notes.push(`🔥 ${r.burnt.size} dây bị cháy`);
  if ([...r.cycle].some((id) => E.typeOf(L.items.find((x) => x.id === id)).strip)) notes.push("🔁 Có ổ cắm vòng tròn vào nhau");
  $("status").innerHTML = `
    <div class="st-devs ${n === tot ? "all" : ""}"><b>${n}<small>/${tot}</small></b><span>thiết bị đang chạy</span><div class="st-bar"><i style="width:${(100 * n) / tot}%"></i></div></div>
    <div class="st-rows">
      <div><span>🔌 Lần cắm</span><b class="${S.st.moves > L.par ? "warn" : ""}">${S.st.moves}<small> / chuẩn ${L.par}</small></b></div>
      <div><span>✕ Dây chéo</span><b class="${r.crosses.length > (L.minCross || 0) ? "warn" : ""}">${r.crosses.length}<small> / tối thiểu ${L.minCross || 0}</small></b></div>
      <div><span>${r.win ? "Đạt" : "Nếu xong lúc này"}</span><b class="st-stars">${"⭐".repeat(stars)}${"☆".repeat(3 - stars)}</b></div>
    </div>
    ${notes.length ? `<div class="st-notes">${notes.map((x) => `<div>${esc(x)}</div>`).join("")}</div>` : ""}`;
  renderUser();
}
function onBoardChange(kind) {
  const r = board.res;
  // âm thanh: có thêm thiết bị chạy / có ổ mới nhảy
  const newOn = r.working.filter((id) => !S.prevWorking.has(id)).length;
  const newTrip = [...r.tripped.keys()].some((id) => !S.prevTrip.has(id));
  if (newTrip) sound("trip");
  else if (newOn) sound("power");
  S.prevWorking = new Set(r.working);
  S.prevTrip = new Set(r.tripped.keys());
  store.set("kysu3_st2_" + S.L.id, S.st);
  updateStatus();
  if (r.win && !S.won) onWin();
  void kind;
}
function onWin() {
  S.won = true;
  board.locked = true;
  const L = S.L, r = board.res;
  const stars = E.starsFor(L, r, S.st.moves);
  const prev = S.progress[L.id];
  const firstClear = !prev?.stars;
  const better = !prev || stars > (prev.stars || 0) || (stars === prev.stars && S.st.moves < (prev.moves ?? 99));
  if (better) S.progress[L.id] = { stars: Math.max(stars, prev?.stars || 0), moves: Math.min(S.st.moves, prev?.moves ?? 99) };
  store.set("kysu3_progress", S.progress);
  store.del("kysu3_st2_" + L.id);
  if (better) pushCloud(false, { silent: !firstClear });
  setTimeout(() => {
    sound("win");
    if (window.confetti) window.confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
    const last = S.idx >= LEVELS.length - 1;
    const m = modal(
      `<div class="win3">
        <div class="win-stars">${[1, 2, 3].map((k) => `<span class="${k <= stars ? "on" : ""}" style="animation-delay:${k * 0.15}s">⭐</span>`).join("")}</div>
        <h2>${stars === 3 ? "Gọn gàng như thợ chính hiệu!" : stars === 2 ? "Chạy hết rồi!" : "Chạy được là được!"}</h2>
        <p class="muted">${esc(L.title)}</p>
        <div class="win-rows">
          <div><span>🔌 Lần cắm</span><b class="${S.st.moves <= L.par ? "ok" : ""}">${S.st.moves} <small>/ chuẩn ${L.par}</small></b></div>
          <div><span>✕ Dây chéo</span><b class="${r.crosses.length <= (L.minCross || 0) ? "ok" : ""}">${r.crosses.length} <small>/ tối thiểu ${L.minCross || 0}</small></b></div>
        </div>
        ${stars < 3 ? `<p class="muted sm">${S.st.moves > L.par ? `Thử giải với ${L.par} lần cắm để lấy ⭐⭐⭐.` : `Cắm lại sao cho dây đỡ chéo nhau để lấy ⭐⭐⭐.`}</p>` : ""}
        <div class="row-btns"><button class="btn ghost" id="w-retry">↻ Chơi lại</button>${last ? `<button class="btn primary" id="w-home">🏠 Về sảnh</button>` : `<button class="btn primary" id="w-next">Màn tiếp ▶</button>`}</div>
      </div>`,
      { cls: "win-modal" }
    );
    m.el.querySelector("#w-retry").onclick = () => (m.close(), resetLevel());
    m.el.querySelector("#w-next") && (m.el.querySelector("#w-next").onclick = () => (m.close(), openLevel(S.idx + 1)));
    m.el.querySelector("#w-home") && (m.el.querySelector("#w-home").onclick = () => (m.close(), showHome()));
  }, 900);
}
function resetLevel() {
  store.del("kysu3_st2_" + S.L.id);
  S.st = freshState(S.L);
  S.won = false;
  board.load(S.L, S.st);
  S.prevWorking = new Set(board.res.working);
  S.prevTrip = new Set(board.res.tripped.keys());
  updateStatus();
}
function fitBoard() {
  const wrap = $("board-wrap");
  if (!wrap || $("screen-play").hidden) return;
  const top = wrap.getBoundingClientRect().top + window.scrollY;
  const availH = window.innerHeight - Math.min(top, 120) - 16;
  const availW = wrap.clientWidth;
  const phone = window.innerWidth <= 760;
  const k = Math.max(0.42, Math.min(availW / E.BW, phone ? 9 : Math.max(480, availH) / E.BH, 1.3));
  const svg = $("board");
  svg.style.width = Math.round(E.BW * k) + "px";
  svg.style.height = Math.round(E.BH * k) + "px";
}

function initPlayUI() {
  board = new Board($("board"));
  board.onChange = onBoardChange;
  board.onToast = (m) => toast(m);
  board.onSound = sound;
  $("btn-reset").onclick = () => {
    if (S.st.moves === 0) return resetLevel();
    const m = modal(`<h2>Làm lại từ đầu?</h2><p>Rút hết phích và đếm lại số lần cắm.</p><div class="row-btns"><button class="btn ghost" data-close>Thôi</button><button class="btn primary" id="rs-ok">Làm lại</button></div>`);
    m.el.querySelector("#rs-ok").onclick = () => (m.close(), resetLevel());
  };
  $("btn-home").onclick = showHome;
  $("brand").onclick = showHome;
  $("lv-prev").onclick = () => S.idx > 0 && openLevel(S.idx - 1);
  $("lv-next").onclick = () => S.idx < LEVELS.length - 1 && unlocked(S.idx + 1) && openLevel(S.idx + 1);
  $("btn-rank").onclick = openRank;
  $("btn-help").onclick = openHelp;
  $("btn-mute").onclick = () => {
    S.muted = !S.muted;
    store.set("kysu3_muted", S.muted);
    renderUser();
    if (!S.muted) sound("on");
  };
  document.addEventListener("keydown", (e) => {
    if ($("screen-play").hidden || document.querySelector(".modal-backdrop")) return;
    if (e.key === "r" || e.key === "R") $("btn-reset").click();
  });
  let rt = 0;
  window.addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(fitBoard, 120);
  });
}

async function boot() {
  initPlayUI();
  renderUser();
  showHome();
  if (!store.get("kysu3_seen_help")) {
    store.set("kysu3_seen_help", 1);
    setTimeout(openHelp, 400);
  }
  try {
    await Promise.race([FB.init(onUser), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 12000))]);
    S.fbState = "ok";
  } catch (e) {
    console.warn("Firebase:", e);
    S.fbState = "off";
  }
  renderUser();
}
boot();
