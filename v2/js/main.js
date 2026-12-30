// =====================================================================
//  Kỹ sư điện bất đắc dĩ 2 — Lập nghiệp: giao diện & luồng game
// =====================================================================
import { LEVELS, CHAPTERS, MECH } from "./levels.js?v=__V__";
import { PARTS, WIRE_PRICE, JOINT_PRICE, BOOM_FINE, Sim, analyze, buildTests, runTests, explain, spendOf, starsFor, sanitize, vnd, wireLen, jointsOf } from "./engine.js?v=__V__";
import { Grid } from "./grid.js?v=__V__";
import * as FB from "./cloud.js?v=__V__";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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

// ───────────────────────── Trạng thái ─────────────────────────
const S = {
  user: null,
  fbState: "loading",
  name: store.get("kysu_name") || randomName(),
  progress: store.get("kysu2_progress", {}), // {L1:{stars, profit, spend}}
  idx: -1,
  level: null,
  board: null,
  fines: 0,
  tests: [],
  manual: false,
  sim: null,
  ins: {},
  running: false,
  syncErr: null,
};
store.set("kysu_name", S.name);

const cleared = () => LEVELS.filter((l) => S.progress[l.id]?.stars > 0).length;
const totalStars = () => LEVELS.reduce((s, l) => s + (S.progress[l.id]?.stars || 0), 0);
const wallet = () => LEVELS.reduce((s, l) => s + (S.progress[l.id]?.stars ? S.progress[l.id].profit || 0 : 0), 0);
const unlocked = (i) => i === 0 || !!S.progress[LEVELS[i - 1]?.id]?.stars || (i >= 2 && !!S.progress[LEVELS[i - 2]?.id]?.stars);

let grid = null;

// ───────────────────────── Toast & Modal ─────────────────────────
let toastTimer = 0;
function toast(msg, ms = 2800) {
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
  $("wallet").innerHTML = `💰 <b>${vnd(wallet())}</b>`;
  $("wallet").classList.toggle("neg", wallet() < 0);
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
  const m = modal(`<h2>Đăng xuất?</h2><p>Tiền và tiến độ đã lưu trên tài khoản. Máy này sẽ về chế độ khách với túi tiền trống.</p>
    <div class="row-btns"><button class="btn ghost" data-close>Ở lại</button><button class="btn danger" id="lo-ok">Đăng xuất</button></div>`);
  m.el.querySelector("#lo-ok").onclick = async () => {
    m.close();
    await FB.logout();
    S.progress = {};
    store.set("kysu2_progress", {});
    for (const L of LEVELS) ["kysu2_board_", "kysu2_win_", "kysu2_fines_"].forEach((k) => store.del(k + L.id));
    S.name = randomName();
    store.set("kysu_name", S.name);
    renderUser();
    showHome();
  };
}

const compactProgress = () => {
  const p = {}, m = {};
  for (const L of LEVELS) if (S.progress[L.id]?.stars) (p[L.id] = S.progress[L.id].stars), (m[L.id] = S.progress[L.id].profit || 0);
  return { progress: p, profits: m };
};
async function pushCloud(isNew = false) {
  if (!S.user || !FB.ready()) return null;
  try {
    await FB.savePlayer(S.user.uid, { name: S.name, cleared: cleared(), stars: totalStars(), money: Math.round(wallet()), ...compactProgress() }, isNew);
    S.syncErr = null;
    return null;
  } catch (e) {
    console.warn(e);
    S.syncErr = e.code || e.message;
    toast("Không lưu được lên bảng xếp hạng (" + S.syncErr + ")", 5000);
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
        const cur = S.progress[id] || {};
        const profit = d.profits?.[id] ?? 0;
        if (!cur.stars) S.progress[id] = { stars, profit };
        else S.progress[id] = { ...cur, stars: Math.max(cur.stars, stars), profit: Math.max(cur.profit ?? -1e12, profit) };
      }
    } else {
      const n1 = await FB.loadV1Name(u.uid);
      if (n1) S.name = cleanName(n1);
    }
    store.set("kysu_name", S.name);
    store.set("kysu2_progress", S.progress);
    const need = !d || d.cleared !== cleared() || d.stars !== totalStars() || d.money !== Math.round(wallet()) || d.name !== S.name;
    if (need) await pushCloud(!d);
    toast(`Chào ông chủ ${S.name}! 💼`);
  } catch (e) {
    console.warn(e);
    toast("Không đồng bộ được (" + (e.code || e.message) + ")", 5000);
  }
  renderUser();
  if (S.idx < 0) showHome();
}

function openProfile() {
  const m = modal(`<h2>✏️ Đổi tên kỹ sư</h2>
    <label class="field"><span>Tên hiển thị trên bảng đại gia</span><input id="pf-name" value="${esc(S.name)}" autocomplete="off" spellcheck="false"></label>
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
  const m = modal(`<h2>💰 Bảng xếp hạng đại gia ngành điện</h2><p class="muted">Tài sản = tổng tiền lời (lương trừ chi phí) tốt nhất của mỗi màn đã qua. Làm ẩu lỗ vốn thì… âm tiền.</p><div id="rk-body" class="rk-body"><div class="spinner"></div></div>`, { cls: "wide" });
  const body = m.el.querySelector("#rk-body");
  if (!FB.ready()) return (body.innerHTML = `<p class="muted">Không kết nối được máy chủ.</p>`);
  try {
    const list = await FB.topPlayers(50);
    if (!list.length) return (body.innerHTML = `<p class="muted">Chưa có đại gia nào. Hãy là người đầu tiên!</p>`);
    const medal = (k) => (k === 0 ? "🥇" : k === 1 ? "🥈" : k === 2 ? "🥉" : k + 1);
    let html = `<table class="rk"><thead><tr><th>#</th><th>Kỹ sư</th><th>Tài sản</th><th>Màn</th><th>⭐</th></tr></thead><tbody>`;
    list.forEach((p, k) => {
      const me = S.user && p.uid === S.user.uid;
      html += `<tr class="${me ? "me" : ""}"><td class="rk-n">${medal(k)}</td><td>${esc(p.name || "Kỹ sư vô danh")}${me ? ' <span class="you">bạn</span>' : ""}</td><td class="${(p.money || 0) < 0 ? "neg" : "pos"}"><b>${vnd(p.money || 0)}</b></td><td>${p.cleared || 0}/${LEVELS.length}</td><td>${p.stars || 0}</td></tr>`;
    });
    html += `</tbody></table>`;
    const mine = S.user && list.find((p) => p.uid === S.user.uid);
    if (S.user && !mine) {
      const above = await FB.countAbove(Math.round(wallet()));
      html += `<div class="rk-me">Hạng của bạn: <b>${above == null ? "?" : "#" + (above + 1)}</b> · ${esc(S.name)} · ${vnd(wallet())}</div>`;
    } else if (!S.user) html += `<div class="rk-me">Bạn chưa đăng nhập — <button class="btn google sm" id="rk-login"><span class="g">G</span> Đăng nhập để lên bảng</button></div>`;
    if (S.user && (S.syncErr || (mine && mine.money !== Math.round(wallet())))) html += `<div class="rk-me rk-warn">⚠️ Máy chủ chưa cập nhật tiền của bạn${S.syncErr ? " (" + esc(S.syncErr) + ")" : ""}. <button class="btn ghost sm" id="rk-sync">🔄 Lưu lại</button></div>`;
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
  const chips = Object.entries(MECH)
    .map(([, m]) => `<li><b>${m.icon} ${m.name}:</b> ${esc(m.desc)}</li>`)
    .join("");
  const parts = Object.entries(PARTS)
    .map(([k, p]) => `<li><span class="gchip" style="--gc:${p.color}">${p.icon} ${k}</span> <b>${vnd(p.price)}</b> — ${esc(p.desc)}</li>`)
    .join("");
  modal(
    `<h2>📘 Sổ tay ông chủ tiệm điện</h2>
    <div class="help">
      <p><b>Cách đi dây:</b> bấm vào <b>công tắc / cảm biến</b> hoặc <b>linh kiện</b> để bắt đầu dây → bấm các <b>ô trống</b> để đặt <b>tiếp điểm</b> (chỗ rẽ) → bấm <b>thiết bị / linh kiện đích</b> để nối. Nếu chỉ cần rẽ một lần, bấm thẳng vào đích, game tự đặt tiếp điểm. Esc hoặc chuột phải để hủy. Bấm vào dây để gỡ.</p>
      <p><b>Linh kiện:</b> bấm một món trong Hộp đồ nghề rồi bấm ô trống để lắp (bấm lại món đó để thôi). Kéo linh kiện (chuột trái hoặc nhấn giữ <b>chuột giữa</b>) để dời chỗ — dây nối với nó tự đi lại theo; dây nào không còn đường thì bị gỡ. Nhấn giữ chuột giữa ở chỗ trống để kéo cuộn bản đồ. Các hạt sáng và mũi tên ▸ trên dây chỉ chiều dòng điện từ nguồn tới thiết bị. Không giới hạn số lượng — chỉ tốn tiền.</p>
      <p><b>Tiền:</b> dây ${vnd(WIRE_PRICE)}/ô, tiếp điểm ${vnd(JOINT_PRICE)}, linh kiện theo giá bên dưới, mỗi lần nổ đền ${vnd(BOOM_FINE)}. Qua màn được lĩnh lương; lời hay lỗ là do bạn. ⭐ = qua màn, ⭐⭐ / ⭐⭐⭐ = chi phí dưới ngưỡng ghi ở mỗi màn.</p>
      <h3>Cơ chế</h3><ul class="glossary">${chips}</ul>
      <h3>Bảng giá</h3><ul class="glossary">${parts}</ul>
    </div>
    <div class="row-btns"><button class="btn primary" data-close>Vào việc!</button></div>`,
    { cls: "wide" }
  );
}

// ───────────────────────── Sảnh ─────────────────────────
function showHome() {
  S.idx = -1;
  stopManual();
  $("screen-play").hidden = true;
  $("screen-home").hidden = false;
  renderHome();
  window.scrollTo({ top: 0 });
}
function renderHome() {
  const next = LEVELS.findIndex((l, i) => unlocked(i) && !S.progress[l.id]?.stars);
  let html = `<div class="hero v2-hero">
    <div class="hero-text">
      <div class="kicker">⚡ PHẦN 2 · LẬP NGHIỆP</div>
      <h1>Kỹ sư điện <em>bất đắc dĩ</em> 2</h1>
      <p>Phá đảo phần 1, bạn ra riêng mở tiệm <b>“Điện Bất Đắc Dĩ & Co.”</b>. Giờ không còn ai phát linh kiện miễn phí: mua bao nhiêu tùy thích, nhưng <b>lương trừ chi phí</b> mới là tiền của bạn. Đi dây trên mặt bằng thật, né tường, né chuột, né nước dột — và đừng nối quá tay kẻo nghe cái <b>BÓC!</b></p>
      <div class="hero-stats"><div><b class="${wallet() < 0 ? "neg" : ""}">${vnd(wallet())}</b><span>tài sản</span></div><div><b>${cleared()}</b><span>/ ${LEVELS.length} hợp đồng</span></div><div><b>${totalStars()}</b><span>sao</span></div></div>
      <div class="row-btns left"><button class="btn primary lg" id="h-play">${next < 0 ? "🏆 Chơi lại" : cleared() ? "▶ Làm tiếp" : "▶ Nhận hợp đồng đầu"}</button><button class="btn ghost" id="h-rank">💰 Bảng đại gia</button><a class="btn ghost" href="../">← Về phần 1</a></div>
    </div>
    <div class="hero-art" aria-hidden="true"><div class="shop">🧰</div><div class="sign">ĐIỆN BẤT ĐẮC DĨ & CO.</div><div class="coins">💰💸🔌💡🐀</div></div>
  </div>`;
  for (const ch of CHAPTERS) {
    const lv = LEVELS.map((l, i) => [l, i]).filter(([l]) => l.chapter === ch.n);
    const done = lv.filter(([l]) => S.progress[l.id]?.stars).length;
    html += `<section class="chapter"><div class="ch-head"><div><div class="ch-num">Chương ${ch.n}</div><h2>${esc(ch.title)}</h2><p>${esc(ch.sub)}</p></div><div class="ch-prog">${done}/${lv.length}</div></div><div class="lv-grid">`;
    for (const [L, i] of lv) {
      const pr = S.progress[L.id], open = unlocked(i);
      html += `<button class="lv-card v2${pr?.stars ? " done" : ""}${open ? "" : " locked"}" data-idx="${i}" ${open ? "" : "disabled"}>
        <div class="lv-top"><span class="lv-n">${i + 1}</span><span class="mech-ic">${L.mech.map((k) => MECH[k]?.icon || "").join("")}</span></div>
        <div class="lv-title">${esc(L.title)}</div>
        <div class="muted sm">${esc(L.place)}</div>
        <div class="lv-foot">${open ? (pr?.stars ? `<span class="stars">${"⭐".repeat(pr.stars)}${"☆".repeat(3 - pr.stars)}</span><span class="${pr.profit < 0 ? "neg" : "pos"}">${vnd(pr.profit, { sign: true })}</span>` : `<span class="muted">Lương ${vnd(L.salary)}</span>`) : "🔒 Qua màn trước để mở"}</div>
      </button>`;
    }
    html += `</div></section>`;
  }
  $("screen-home").innerHTML = html;
  $("h-play").onclick = () => openLevel(next < 0 ? 0 : next);
  $("h-rank").onclick = openRank;
  $("screen-home").querySelectorAll(".lv-card:not(.locked)").forEach((b) => (b.onclick = () => openLevel(+b.dataset.idx)));
}

// ───────────────────────── Màn chơi ─────────────────────────
function initialBoard(L) {
  let b = { parts: [], wires: [] };
  let note = "";
  if (L.carry) {
    const win = store.get("kysu2_win_" + L.carry);
    b = clone(win || L.fallback || b);
    if (!win) note = "Bạn chưa có mạch của màn trước — dùng tạm mạch mẫu của tiệm.";
  } else if (L.handover) b = clone(L.handover.board);
  b.parts.forEach((p) => (p.owned = true));
  b.wires.forEach((w) => (w.owned = true));
  const s = sanitize(L, b);
  if (s.dropped) note += (note ? " " : "") + `Mặt bằng mới: ${s.dropped} món cũ không còn hợp lệ nên đã gỡ.`;
  return { board: s.board, note };
}

function openLevel(i) {
  if (!unlocked(i)) return;
  stopManual();
  S.idx = i;
  const L = (S.level = LEVELS[i]);
  const saved = store.get("kysu2_board_" + L.id);
  let note = "";
  if (saved) S.board = sanitize(L, saved).board;
  else ({ board: S.board, note } = initialBoard(L));
  S.fines = store.get("kysu2_fines_" + L.id, 0);
  S.tests = buildTests(L);
  $("screen-home").hidden = true;
  $("screen-play").hidden = false;
  window.scrollTo({ top: 0 });
  renderInfo();
  renderPalette();
  renderTable();
  grid.load(L, S.board);
  updateHud();
  setStatus();
  $("btn-prev").disabled = i === 0;
  $("btn-next").disabled = i >= LEVELS.length - 1 || !unlocked(i + 1);
  if (note) toast(note, 5000);
  const first = !store.get("kysu2_seen_" + L.id);
  if (first && (L.boss || L.handover)) setTimeout(() => (L.boss ? showBoss() : showNote()), 300);
  store.set("kysu2_seen_" + L.id, 1);
}

function saveBoard() {
  if (!S.level) return;
  store.set("kysu2_board_" + S.level.id, S.board);
  store.set("kysu2_fines_" + S.level.id, S.fines);
}

function renderInfo() {
  const L = S.level, ch = CHAPTERS.find((c) => c.n === L.chapter), pr = S.progress[L.id];
  $("lv-info").innerHTML = `
    <div class="lv-meta">Chương ${L.chapter} · ${esc(ch.title)}</div>
    <h2 class="lv-h">${S.idx + 1}. ${esc(L.title)}</h2>
    <div class="client">🏠 ${esc(L.place)}<br>🤝 ${esc(L.client)}</div>
    <div class="tags">${L.mech.map((k) => `<span class="tag-m" title="${esc(MECH[k].desc)}">${MECH[k].icon} ${MECH[k].name}</span>`).join("")}${L.maxLen ? `<span class="tag-m warn">📏 dây ≤ ${L.maxLen} ô</span>` : ""}</div>
    ${L.boss ? `<button class="call-card" id="i-boss"><span class="av">${L.boss.avatar}</span><span><b>📞 ${esc(L.boss.who)}</b><br><span class="muted sm">gọi điện đổi yêu cầu — bấm để nghe lại</span></span></button>` : ""}
    ${L.handover ? `<button class="note-card" id="i-note">📜 Ghi chú bàn giao của <b>${esc(L.handover.author)}</b><br><span class="sm">bấm để đọc lại</span></button>` : ""}
    <p class="story">${esc(L.story)}</p>
    <h3>📋 Yêu cầu nghiệm thu</h3>
    <ul class="rules">${L.rules.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
    <div class="pay-box">
      <div class="pay-row"><span>💼 Tiền công</span><b>${vnd(L.salary)}</b></div>
      <div class="pay-row"><span>⭐</span><span>Qua màn</span></div>
      <div class="pay-row"><span>⭐⭐</span><span>Chi ≤ <b>${vnd(L.budget[2])}</b></span></div>
      <div class="pay-row"><span>⭐⭐⭐</span><span>Chi ≤ <b>${vnd(L.budget[3])}</b></span></div>
      ${pr?.stars ? `<div class="pay-row best"><span>🏅 Kỷ lục</span><span>${"⭐".repeat(pr.stars)} · lời <b class="${pr.profit < 0 ? "neg" : "pos"}">${vnd(pr.profit, { sign: true })}</b></span></div>` : ""}
    </div>`;
  $("i-boss") && ($("i-boss").onclick = showBoss);
  $("i-note") && ($("i-note").onclick = showNote);
}

function showBoss() {
  const b = S.level.boss;
  modal(`<div class="call"><div class="call-av">${b.avatar}</div><div class="call-who">📞 ${esc(b.who)} đang gọi…</div><div class="bubble">${esc(b.msg)}</div></div>
    <div class="row-btns"><button class="btn primary" data-close>Dạ, em sửa liền!</button></div>`, { cls: "boss" });
}
function showNote() {
  const h = S.level.handover;
  modal(`<div class="sticky"><div class="pin">📌</div><div class="hand">${esc(h.note).replace(/\n/g, "<br>")}</div></div>
    <p class="muted sm">Đồ anh Tư để lại có dấu ♻ — không tính tiền. Gỡ đi cũng không được hoàn tiền.</p>
    <div class="row-btns"><button class="btn primary" data-close>…Để em xem lại</button></div>`, { cls: "note" });
}

function renderPalette() {
  const L = S.level;
  $("palette").innerHTML =
    L.tools
      .map((t) => {
        const p = PARTS[t];
        return `<button class="tool2" data-type="${t}" style="--gc:${p.color}" title="${esc(p.desc)}"><span class="ti">${p.icon}</span><span class="tn"><b>${t === "DELAY" ? "TRỄ" : t === "CAT" ? "MÈO" : t}</b><small>${esc(p.name)}</small></span><span class="tp">${vnd(p.price)}</span></button>`;
      })
      .join("") + `<div class="tool-note">🔌 Dây ${vnd(WIRE_PRICE)}/ô · tiếp điểm ${vnd(JOINT_PRICE)}</div>`;
  $("palette").querySelectorAll(".tool2").forEach((b) => (b.onclick = () => (stopManual(), grid.setPlace(b.dataset.type))));
}

function updateHud() {
  const L = S.level, B = S.board;
  const sp = spendOf(B);
  const total = sp.total + S.fines;
  const profit = L.salary - total;
  const st = starsFor(L, total);
  const an = analyze(L, B);
  const W = Object.values(an.wires);
  const weak = W.filter((w) => w.weak).length, sh = W.filter((w) => w.shorted).length, rat = W.filter((w) => w.exposed.length).length;
  $("hud").innerHTML = `
    <div class="hud-money">
      <span title="Tiền công">💼 ${vnd(L.salary)}</span><span class="op">−</span>
      <span title="Linh kiện mới">🧩 ${vnd(sp.parts)}</span><span class="op">−</span>
      <span title="Dây & tiếp điểm mới">🔌 ${vnd(sp.wires)}</span>
      ${S.fines ? `<span class="op">−</span><span class="fine" title="Tiền đền do nổ">💥 ${vnd(S.fines)}</span>` : ""}
      <span class="op">=</span><span class="profit ${profit < 0 ? "neg" : "pos"}" title="Lời dự kiến nếu nghiệm thu đạt">💰 ${vnd(profit, { sign: true })}</span>
      <span class="hud-stars" title="Số sao nếu nghiệm thu đạt ngay bây giờ">${"⭐".repeat(st)}${"☆".repeat(3 - st)}</span>
    </div>
    <div class="hud-warn">${weak ? `<span class="hw">📉 ${weak} dây sụt áp</span>` : ""}${an.couples.length ? `<span class="hw">⚡ ${an.couples.length} cặp nhiễu</span>` : ""}${sh ? `<span class="hw">💧 ${sh} dây chập</span>` : ""}${rat ? `<span class="hw">🐀 ${rat} dây hở cho chuột</span>` : ""}${!weak && !an.couples.length && !sh && !rat ? `<span class="muted sm">Chưa thấy sự cố nào trên bản vẽ.</span>` : ""}</div>`;
}

function setStatus(html, kind = "") {
  const el = $("status");
  if (!html) {
    const m = grid?.mode || { k: "idle" };
    if (S.manual) html = `🖐 <b>Thử tay:</b> bấm vào công tắc / cảm biến trên bản đồ để bật tắt.${S.level.kind === "seq" ? " Bấm <b>⏭ Nhịp tiếp</b> để chạy nhịp sau." : ""}`;
    else if (m.k === "wire") html = `🔌 <b>Đang đi dây:</b> bấm ô trống để đặt tiếp điểm (rẽ), bấm thiết bị / linh kiện đích để nối. <span class="muted">Esc / chuột phải để hủy.</span>`;
    else if (m.k === "place") html = `🧩 <b>Đang lắp ${esc(PARTS[m.type].name)}</b> (${vnd(PARTS[m.type].price)}): bấm ô trống. <span class="muted">Bấm lại món đó hoặc Esc để thôi.</span>`;
    else html = `Bấm <b>công tắc / linh kiện</b> trên bản đồ để kéo dây · chọn đồ trong <b>Hộp đồ nghề</b> để lắp · kéo linh kiện (chuột trái / giữa) để dời, dây tự đi theo.`;
  }
  el.className = "status " + kind;
  el.innerHTML = html;
}

function renderTable() {
  const L = S.level, ins = L.inputs, outs = L.outputs;
  let html = `<table class="tt"><thead><tr>${L.kind === "seq" ? "<th>#</th>" : ""}${ins.map((i) => `<th title="${esc(i.name)}">${i.icon}<br>${i.id}</th>`).join("")}<th class="sep"></th>${outs.map((o) => `<th title="${esc(o.name)}">${o.icon}<br>${o.id}</th>`).join("")}<th></th></tr></thead><tbody>`;
  let lastSeq = -1;
  S.tests.forEach((t, k) => {
    if (L.kind === "seq" && t.seq !== lastSeq) {
      html += `<tr class="grp"><td colspan="${ins.length + outs.length + 3}">▸ ${esc(t.group)}</td></tr>`;
      lastSeq = t.seq;
    }
    html += `<tr data-row="${k}">${L.kind === "seq" ? `<td class="muted">${t.step}</td>` : ""}${ins.map((i) => `<td class="${t.ins[i.id] ? "v1" : "v0"}">${t.ins[i.id] ? 1 : 0}</td>`).join("")}<td class="sep"></td>${outs.map((o) => `<td class="${t.exp[o.id] ? "v1" : "v0"}">${t.exp[o.id] ? 1 : 0}</td>`).join("")}<td class="res"></td></tr>`;
  });
  html += `</tbody></table><div class="legend muted sm">1 = ${esc(ins[0].on)}/${esc(outs[0].on)} · 0 = tắt/không. Mỗi dòng là một tình huống nghiệm thu.</div>`;
  $("tests").innerHTML = html;
}
function markRow(k, ok) {
  const tr = $("tests").querySelector(`tr[data-row="${k}"]`);
  if (!tr) return;
  tr.classList.remove("pass", "fail");
  tr.classList.add(ok ? "pass" : "fail");
  tr.querySelector(".res").textContent = ok ? "✓" : "✗";
  if (!ok) tr.scrollIntoView({ block: "nearest" });
}
function clearRows() {
  $("tests").querySelectorAll("tr[data-row]").forEach((tr) => {
    tr.classList.remove("pass", "fail");
    tr.querySelector(".res").textContent = "";
  });
}

// ───────── Thử tay ─────────
function startManual() {
  grid.cancel();
  S.manual = true;
  S.ins = Object.fromEntries(S.level.inputs.map((i) => [i.id, 0]));
  S.sim = new Sim(S.level, S.board);
  grid.setManual(true);
  manualStep("fresh");
  $("btn-manual").classList.add("active");
  $("btn-step").hidden = S.level.kind !== "seq";
  $("btn-reset").hidden = S.level.kind !== "seq";
  setStatus();
}
function stopManual() {
  if (!S.manual) return;
  S.manual = false;
  grid?.setManual(false);
  grid?.setBad([]);
  $("btn-manual").classList.remove("active");
  $("btn-step").hidden = $("btn-reset").hidden = true;
  setStatus();
}
// Mạch theo nhịp: bật/tắt công tắc chỉ đổi đầu vào của NHỊP HIỆN TẠI; "Nhịp tiếp" mới sang nhịp mới
function manualStep(mode = "same") {
  if (S.level.kind !== "seq" || mode === "fresh") {
    S.sim.reset();
    S.base = S.sim.save();
  } else if (mode === "next") S.base = S.sim.save();
  S.sim.load(S.base);
  const r = S.sim.step(S.ins);
  grid.setSignals(r.vals, r.wireVals);
  if (r.osc) setStatus("🪩 Mạch đang tự bật tắt liên tục — kiểm tra vòng hồi tiếp!", "fail");
}

// ───────── Nghiệm thu ─────────
function replayRow(k) {
  const L = S.level, sim = new Sim(L, S.board);
  const t = S.tests[k];
  let start = k;
  if (L.kind === "seq") while (start > 0 && S.tests[start - 1].seq === t.seq) start--;
  let r = null;
  for (let j = start; j <= k; j++) r = sim.step(S.tests[j].ins);
  return r;
}

async function runAll() {
  if (S.running) return;
  stopManual();
  grid.cancel();
  const L = S.level;
  if (!S.board.wires.length) return toast("Chưa có sợi dây nào! Bấm vào công tắc để bắt đầu đi dây.");
  S.running = true;
  document.body.classList.add("running");
  grid.locked = true;
  clearRows();
  grid.setBad([]);
  let ratNote = "";
  const an = analyze(L, S.board);
  const exposed = S.board.wires.filter((w) => an.wires[w.id].exposed.length);
  if (exposed.length) {
    const victim = exposed[Math.floor(Math.random() * exposed.length)];
    setStatus("🐀 Có tiếng sột soạt trong ổ chuột…", "warn");
    await grid.ratBite(victim.id);
    ratNote = `🐀 Chuột cắn đứt một sợi dây chạy qua ổ của nó (${exposed.length > 1 ? `và còn ${exposed.length - 1} dây hở khác` : "dây duy nhất bị hở"}). Đi vòng hoặc mua mèo canh!`;
    saveBoard();
    updateHud();
  }
  const res = runTests(L, S.board, S.tests);
  setStatus("⏳ Đang nghiệm thu…");
  const delay = Math.max(25, Math.min(110, 2200 / res.rows.length));
  for (let k = 0; k < res.rows.length; k++) {
    const row = res.rows[k];
    const r = replayRow(k);
    grid.setSignals(r.vals, r.wireVals);
    markRow(k, row.ok);
    if (!row.ok) break;
    await sleep(delay);
  }
  grid.locked = false;
  S.running = false;
  document.body.classList.remove("running");
  if (res.pass) onWin(ratNote);
  else onFail(res.rows[res.firstFail], res.an, ratNote);
}

function describeIns(row) {
  return S.level.inputs.map((i) => `${i.icon} ${esc(i.name)}: <b>${row.ins[i.id] ? esc(i.on) : esc(i.off)}</b>`).join(" · ");
}
function onFail(row, an, ratNote) {
  const L = S.level;
  const ex = explain(L, row, an, S.board);
  grid.setBad(L.outputs.filter((o) => (row.got[o.id] | 0) !== row.exp[o.id]).map((o) => o.id));
  setStatus(`💥 <b>Tai nạn nghề nghiệp</b> ở ${L.kind === "seq" ? `kịch bản “${esc(row.group)}”, nhịp ${row.step}` : `tình huống #${row.step}`}. Thiết bị viền đỏ là chỗ sai.`, "fail");
  const diffs = L.outputs
    .filter((o) => (row.got[o.id] | 0) !== row.exp[o.id])
    .map((o) => `<li>${o.icon} <b>${esc(o.name)}</b>: cần <span class="ok">${esc(row.exp[o.id] ? o.on : o.off)}</span>, thực tế <span class="bad">${esc(row.got[o.id] ? o.on : o.off)}</span></li>`)
    .join("");
  const notes = [ratNote, ...ex.notes].filter(Boolean);
  modal(
    `<div class="acc-icon">${ex.icon}</div><div class="acc-kicker">TAI NẠN NGHỀ NGHIỆP</div><p class="acc-msg">${esc(ex.msg)}</p>
    <div class="acc-case"><div class="muted sm">${L.kind === "seq" ? `Kịch bản “${esc(row.group)}” — nhịp ${row.step}` : `Tình huống #${row.step}`}</div><div class="sm">${describeIns(row)}</div>${row.osc ? "" : `<ul class="diffs">${diffs}</ul>`}</div>
    ${notes.length ? `<div class="acc-notes"><b>🔎 Biên bản hiện trường</b><ul>${notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul></div>` : ""}
    <div class="row-btns"><button class="btn primary" data-close>🔧 Sửa mạch</button></div>`,
    { cls: "accident", onClose: () => grid.setSignals(null, null) }
  );
}

function onWin(ratNote) {
  const L = S.level;
  const sp = spendOf(S.board);
  const total = sp.total + S.fines;
  const stars = starsFor(L, total);
  const profit = L.salary - total;
  const prev = S.progress[L.id];
  const firstTime = !prev?.stars;
  const better = !prev?.stars || profit > (prev.profit ?? -1e12) || stars > prev.stars;
  if (better) {
    S.progress[L.id] = { stars: Math.max(stars, prev?.stars || 0), profit: Math.max(profit, prev?.stars ? prev.profit : -1e12), spend: total };
    store.set("kysu2_progress", S.progress);
    pushCloud();
  }
  store.set("kysu2_win_" + L.id, S.board);
  renderUser();
  renderInfo();
  setStatus(`✅ <b>Nghiệm thu đạt!</b> Khách ký biên bản, chuyển khoản liền.`, "win");
  try {
    window.confetti && window.confetti({ particleCount: 150, spread: 85, origin: { y: 0.6 }, colors: ["#ffd23f", "#34d399", "#60a5fa", "#f472b6"] });
  } catch (e) {}
  const last = S.idx >= LEVELS.length - 1;
  const pr = S.progress[L.id];
  const m = modal(
    `<div class="slip">
      <div class="slip-h">🧾 PHIẾU LƯƠNG</div>
      <div class="slip-sub">${esc(L.place)} · ${esc(L.client)}</div>
      <div class="slip-row"><span>Tiền công</span><b class="pos">+${vnd(L.salary)}</b></div>
      <div class="slip-row"><span>Linh kiện mới</span><b class="neg">−${vnd(sp.parts)}</b></div>
      <div class="slip-row"><span>Dây & tiếp điểm</span><b class="neg">−${vnd(sp.wires)}</b></div>
      ${S.fines ? `<div class="slip-row"><span>Tiền đền (nổ ${S.fines / BOOM_FINE} lần)</span><b class="neg">−${vnd(S.fines)}</b></div>` : ""}
      <div class="slip-row total"><span>${profit >= 0 ? "Lời" : "Lỗ"}</span><b class="${profit < 0 ? "neg" : "pos"}">${vnd(profit, { sign: true })}</b></div>
      <div class="slip-stamp ${profit < 0 ? "loss" : ""}">${profit < 0 ? "LỖ VỐN" : "ĐÃ THANH TOÁN"}</div>
    </div>
    <div class="win-stars">${"⭐".repeat(stars)}${"☆".repeat(3 - stars)}</div>
    <p class="muted sm center">${stars < 3 ? `Chi ${vnd(total)} — muốn ⭐⭐⭐ phải chi ≤ ${vnd(L.budget[3])}.` : "Chi tiêu khéo như bà nội trợ! 👏"}${better && !firstTime ? " 🏅 Kỷ lục mới!" : ""} Tài sản: <b>${vnd(wallet())}</b>.</p>
    ${ratNote ? `<p class="sm center">🐀 Chuột có cắn một sợi, may mà mạch vẫn chạy.</p>` : ""}
    ${!S.user && FB.ready() ? `<p class="sm center login-nudge">🔐 <a href="#" id="win-login">Đăng nhập Google</a> để lên bảng đại gia.</p>` : ""}
    ${last && firstTime ? `<p class="sm center">🎓 Bạn đã thành ông chủ tiệm điện thực thụ. Ông Bảy mời về làm giám đốc kỹ thuật tập đoàn ABC!</p>` : ""}
    <div class="row-btns"><button class="btn ghost" data-close>Ở lại tối ưu</button>${last ? `<button class="btn primary" id="win-home">🏠 Về sảnh</button>` : `<button class="btn primary" id="win-next">Hợp đồng tiếp ▶</button>`}</div>`,
    { cls: "win" }
  );
  const nx = m.el.querySelector("#win-next");
  if (nx) nx.onclick = () => (m.close(), openLevel(S.idx + 1));
  const hm = m.el.querySelector("#win-home");
  if (hm) hm.onclick = () => (m.close(), showHome());
  const wl = m.el.querySelector("#win-login");
  if (wl) wl.onclick = (e) => (e.preventDefault(), m.close(), doLogin());
  $("btn-next").disabled = last;
}

function resetLevel() {
  const L = S.level;
  const what = L.carry || L.handover ? "mạch về đúng như lúc nhận bàn giao" : "bảng mạch trống trơn";
  const m = modal(`<h2>Làm lại từ đầu?</h2><p>Đưa ${what}, xóa tiền đền của màn này. (Vẫn hoàn tác được bằng ↶)</p>
    <div class="row-btns"><button class="btn ghost" data-close>Thôi</button><button class="btn danger" id="rs-ok">Làm lại</button></div>`);
  m.el.querySelector("#rs-ok").onclick = () => {
    m.close();
    grid.snapshot();
    const { board } = initialBoard(L);
    S.board.parts = board.parts;
    S.board.wires = board.wires;
    S.fines = 0;
    saveBoard();
    grid.cancel();
    updateHud();
    clearRows();
  };
}

// ───────────────────────── Khởi động ─────────────────────────
function initPlayUI() {
  grid = new Grid($("board"), $("board-scroll"));
  grid.onChange = () => {
    saveBoard();
    updateHud();
    clearRows();
    grid.setBad([]);
  };
  grid.onToast = (m) => toast(m);
  grid.onMode = () => {
    setStatus();
    $("palette")
      ?.querySelectorAll(".tool2")
      .forEach((b) => b.classList.toggle("active", grid.mode.k === "place" && grid.mode.type === b.dataset.type));
  };
  grid.onBoom = ({ lost, why }) => {
    S.fines += BOOM_FINE;
    saveBoard();
    updateHud();
    toast(`💥 BÓC! ${why} — cháy mất ${lost} dây, đền ${vnd(BOOM_FINE)}.`, 4200);
  };
  grid.onInput = (id) => {
    S.ins[id] = S.ins[id] ? 0 : 1;
    manualStep();
  };
  $("btn-home").onclick = showHome;
  $("btn-prev").onclick = () => S.idx > 0 && openLevel(S.idx - 1);
  $("btn-next").onclick = () => S.idx < LEVELS.length - 1 && openLevel(S.idx + 1);
  $("btn-run").onclick = runAll;
  $("btn-manual").onclick = () => (S.manual ? stopManual() : startManual());
  $("btn-step").onclick = () => S.manual && manualStep("next");
  $("btn-reset").onclick = () => S.manual && ((S.ins = Object.fromEntries(S.level.inputs.map((i) => [i.id, 0]))), manualStep("fresh"));
  $("btn-undo").onclick = () => !S.running && (stopManual(), grid.undo() || toast("Không còn gì để hoàn tác."));
  $("btn-clear").onclick = () => !S.running && resetLevel();
  $("zoom-in").onclick = () => grid.setZoom(grid.zoom * 1.2);
  $("zoom-out").onclick = () => grid.setZoom(grid.zoom / 1.2);
  $("zoom-fit").onclick = () => grid.fit();
  $("brand").onclick = showHome;
  $("btn-rank").onclick = openRank;
  $("btn-help").onclick = openHelp;
  document.addEventListener("keydown", (e) => {
    if ($("screen-play").hidden || document.querySelector(".modal-backdrop") || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    if (e.key === "Escape") (stopManual(), grid.cancel());
    else if ((e.key === "Delete" || e.key === "Backspace") && grid.sel) (e.preventDefault(), grid.deleteSelected());
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") (e.preventDefault(), $("btn-undo").click());
  });
  let rt = 0;
  window.addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(() => S.level && !$("screen-play").hidden && grid.fit(), 200);
  });
}

async function boot() {
  initPlayUI();
  renderUser();
  showHome();
  if (!store.get("kysu2_seen_help")) {
    store.set("kysu2_seen_help", 1);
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
