// =====================================================================
//  Kỹ sư điện bất đắc dĩ — giao diện & luồng game
// =====================================================================
import { LEVELS, CHAPTERS, GATES } from "./levels.js?v=__V__";
import { Sim, buildTests, runTests, explain, starsFor, freeInputs } from "./sim.js?v=__V__";
import { Board } from "./board.js?v=__V__";
import * as FB from "./firebase.js?v=__V__";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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

// ───────────────────────── Tên ngẫu nhiên ─────────────────────────
const ANIMALS = [
  "Cò", "Gấu", "Mèo", "Chó", "Hổ", "Báo", "Voi", "Khỉ", "Cáo", "Sóc", "Thỏ", "Rùa", "Vịt", "Gà", "Ngựa", "Trâu", "Bò",
  "Dê", "Cừu", "Heo", "Nai", "Hươu", "Chim sẻ", "Cú mèo", "Đại bàng", "Cá heo", "Cá mập", "Bạch tuộc", "Gấu trúc",
  "Hà mã", "Tê giác", "Lạc đà", "Chuột", "Ếch", "Cua", "Tôm hùm", "Ốc sên", "Ong", "Bướm", "Chuồn chuồn", "Sư tử",
  "Chim cánh cụt", "Hải cẩu", "Rái cá", "Nhím", "Sáo", "Vẹt", "Công", "Thiên nga", "Kỳ nhông", "Tắc kè", "Cá chép",
];
const randomName = () => `${ANIMALS[Math.floor(Math.random() * ANIMALS.length)]} kỹ sư`;
// Chuẩn hóa về Unicode dựng sẵn (NFC): bộ gõ "Unicode tổ hợp" (Unikey/EVKey, một số bàn phím điện thoại)
// tách chữ có dấu thành nhiều ký tự → tên dài gấp rưỡi và bị Firestore Rules từ chối
const NAME_MAX = 24;
const cleanName = (s) => String(s || "").normalize("NFC").replace(/\s+/g, " ").trim();
const nameLen = (s) => [...s].length;

// ───────────────────────── Trạng thái ─────────────────────────
const S = {
  user: null,
  cloud: null, // {cleared, reachedAt, score} như đang lưu trên máy chủ
  syncErr: null, // lỗi lần lưu gần nhất (nếu có)
  fbState: "loading", // loading | ok | off
  name: store.get("kysu_name") || randomName(),
  progress: store.get("kysu_progress", {}), // {L1:{stars,gates}}
  idx: -1,
  level: null,
  tests: [],
  manual: false,
  sim: null,
  ins: {},
  running: false,
  runToken: 0,
  failRow: null,
};
store.set("kysu_name", S.name);

const cleared = () => LEVELS.filter((l) => S.progress[l.id]?.stars > 0).length;
const totalStars = () => LEVELS.reduce((s, l) => s + (S.progress[l.id]?.stars || 0), 0);
const unlocked = (i) => i === 0 || !!S.progress[LEVELS[i - 1]?.id] || (i >= 2 && !!S.progress[LEVELS[i - 2]?.id]);
const tableVisible = (L) => L.showTable !== false && S.tests.length <= 40;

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
  const root = $("modal-root");
  const wrap = document.createElement("div");
  wrap.className = "modal-backdrop";
  wrap.innerHTML = `<div class="modal ${cls}" role="dialog" aria-modal="true">${dismissable ? '<button class="modal-x" data-close aria-label="Đóng">✕</button>' : ""}${html}</div>`;
  const close = () => {
    wrap.classList.add("out");
    setTimeout(() => wrap.remove(), 160);
    document.removeEventListener("keydown", onKey);
    onClose && onClose();
  };
  const onKey = (e) => {
    if (e.key === "Escape" && dismissable) close();
  };
  let downOnBackdrop = false;
  wrap.addEventListener("pointerdown", (e) => (downOnBackdrop = e.target === wrap));
  wrap.addEventListener("click", (e) => {
    if ((e.target === wrap && downOnBackdrop && dismissable) || e.target.closest("[data-close]")) close();
  });
  document.addEventListener("keydown", onKey);
  root.appendChild(wrap);
  return { el: wrap.querySelector(".modal"), close };
}

// ───────────────────────── Người dùng ─────────────────────────
function renderUser() {
  const box = $("user-box");
  const avatar = S.user?.photoURL
    ? `<img src="${esc(S.user.photoURL)}" alt="" referrerpolicy="no-referrer">`
    : `<span class="ava-fallback">${esc(S.name.slice(0, 1))}</span>`;
  let action = "";
  if (S.user) action = `<button class="btn ghost sm" id="btn-logout" title="Đăng xuất">⎋</button>`;
  else if (S.fbState === "ok") action = `<button class="btn google sm" id="btn-login"><span class="g">G</span> Đăng nhập Google</button>`;
  else if (S.fbState === "loading") action = `<span class="muted sm">đang kết nối…</span>`;
  else action = `<span class="muted sm" title="Không kết nối được Firebase">offline</span>`;
  box.innerHTML = `
    <button class="user-chip" id="btn-profile" title="Đổi tên">
      ${avatar}
      <span class="uname">${esc(S.name)}</span>
      <span class="pen">✏️</span>
    </button>
    ${action}`;
  $("btn-profile").onclick = openProfile;
  $("btn-login") && ($("btn-login").onclick = doLogin);
  $("btn-logout") && ($("btn-logout").onclick = doLogout);
}

async function doLogin() {
  try {
    await FB.loginGoogle();
  } catch (e) {
    const code = e?.code || e?.message || "";
    if (code.includes("popup-closed") || code.includes("cancelled-popup")) return;
    if (code.includes("unauthorized-domain"))
      toast("Tên miền này chưa được cho phép trong Firebase Auth → Settings → Authorized domains.", 6000);
    else if (code.includes("operation-not-allowed")) toast("Chưa bật đăng nhập Google trong Firebase Console.", 6000);
    else toast("Đăng nhập thất bại: " + code, 5000);
  }
}

function doLogout() {
  const m = modal(`
    <h2>Đăng xuất?</h2>
    <p>Tiến độ đã được lưu trên tài khoản Google của bạn. Sau khi đăng xuất, máy này sẽ quay về chế độ khách với tiến độ trống.</p>
    <div class="row-btns"><button class="btn ghost" data-close>Ở lại</button><button class="btn danger" id="lo-ok">Đăng xuất</button></div>`);
  m.el.querySelector("#lo-ok").onclick = async () => {
    m.close();
    await FB.logout();
    S.cloud = null;
    S.progress = {};
    S.name = randomName();
    store.set("kysu_progress", S.progress);
    store.set("kysu_name", S.name);
    renderUser();
    if (S.idx < 0) renderHome();
    else goHome();
  };
}

function compactProgress() {
  const p = {};
  for (const l of LEVELS) if (S.progress[l.id]?.stars) p[l.id] = S.progress[l.id].stars;
  return p;
}

// Xếp hạng: nhiều màn hơn đứng trên; bằng số màn thì ai đạt mốc đó TRƯỚC đứng trên.
// Gộp cả hai vào một số duy nhất để Firestore sắp xếp được mà không cần chỉ mục ghép.
const SCORE_K = 1e13; // > mọi mốc thời gian ms (năm 2286)
const scoreOf = (c, t) => c * SCORE_K + (SCORE_K - t);
const tsMs = (v) => (v && typeof v.toMillis === "function" ? Math.floor(v.toMillis()) : null);

async function pushCloud(isNew = false, { silent = false } = {}) {
  if (!S.user || !FB.ready()) return null;
  const c = cleared(),
    st = totalStars();
  // Giữ nguyên thời điểm đạt mốc nếu số màn không đổi (đổi tên, thêm sao không làm tụt hạng)
  const kept = S.cloud && S.cloud.cleared === c && S.cloud.reachedAt ? S.cloud.reachedAt : null;
  const save = (t) => FB.savePlayer(S.user.uid, { name: S.name, cleared: c, stars: st, reachedAt: t, score: scoreOf(c, t), progress: compactProgress() }, isNew);
  try {
    let t = kept ?? Date.now();
    try {
      await save(t);
    } catch (e) {
      if (kept == null || e.code !== "permission-denied") throw e;
      t = Date.now(); // mốc cũ không được máy chủ chấp nhận → ghi mốc mới
      await save(t);
    }
    S.cloud = { cleared: c, reachedAt: t, score: scoreOf(c, t) };
    S.syncErr = null;
    return null;
  } catch (e) {
    console.warn(e);
    S.syncErr = e.code || e.message || String(e);
    if (!silent) toast("Không lưu được lên bảng xếp hạng (" + (e.code || e.message) + ")", 5000);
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
    }
    store.set("kysu_name", S.name);
    store.set("kysu_progress", S.progress);
    // Mốc thời gian trên máy chủ; hồ sơ cũ (chưa có reachedAt) lấy lần lưu gần nhất
    S.cloud = d ? { cleared: d.cleared || 0, reachedAt: d.reachedAt ?? tsMs(d.updatedAt), score: d.score } : null;
    const needPush = !d || d.cleared !== cleared() || d.stars !== totalStars() || d.name !== S.name || d.reachedAt == null;
    if (needPush) await pushCloud(!d);
    toast(`Chào mừng ${S.name}! 👷`);
  } catch (e) {
    console.warn(e);
    toast("Không đồng bộ được tiến độ (" + (e.code || e.message) + ")", 5000);
  }
  renderUser();
  if (S.idx < 0) renderHome();
}

function openProfile() {
  const m = modal(`
    <h2>👷 Hồ sơ kỹ sư</h2>
    <p class="muted">Tên này sẽ hiển thị trên bảng xếp hạng.</p>
    <label class="field"><span>Tên hiển thị</span>
      <div class="name-row">
        <input id="pf-name" value="${esc(S.name)}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done">
        <button class="btn ghost" id="pf-rand" title="Tên ngẫu nhiên">🎲</button>
      </div>
      <div class="name-meta"><span id="pf-err" class="name-err"></span><span id="pf-count" class="muted"></span></div>
    </label>
    <div class="pf-stats"><div><b>${cleared()}</b><span>màn đã qua</span></div><div><b>${totalStars()}</b><span>sao</span></div><div><b>${LEVELS.length}</b><span>tổng số màn</span></div></div>
    ${S.user ? `<p class="muted sm">Đăng nhập: ${esc(S.user.email || S.user.displayName || "Google")}</p>` : `<p class="muted sm">Bạn đang chơi chế độ khách. Đăng nhập Google để lưu tiến độ và có tên trên bảng xếp hạng.</p>`}
    <div class="row-btns"><button class="btn ghost" data-close>Hủy</button><button class="btn primary" id="pf-save">Lưu tên</button></div>`);
  const inp = m.el.querySelector("#pf-name");
  const btn = m.el.querySelector("#pf-save");
  const err = m.el.querySelector("#pf-err");
  const cnt = m.el.querySelector("#pf-count");
  const refresh = () => {
    const n = nameLen(cleanName(inp.value));
    cnt.textContent = `${n}/${NAME_MAX}`;
    cnt.classList.toggle("over", n > NAME_MAX);
    err.textContent = "";
  };
  inp.focus();
  inp.select();
  refresh();
  inp.addEventListener("input", refresh);
  m.el.querySelector("#pf-rand").onclick = () => {
    inp.value = randomName();
    refresh();
  };
  const save = async () => {
    const v = cleanName(inp.value);
    const n = nameLen(v);
    if (n < 2) return (err.textContent = "Tên phải có ít nhất 2 ký tự.");
    if (n > NAME_MAX) return (err.textContent = `Tên tối đa ${NAME_MAX} ký tự (hiện có ${n}).`);
    const old = S.name;
    S.name = v;
    btn.disabled = true;
    btn.textContent = "Đang lưu…";
    const e = await pushCloud(false, { silent: true });
    if (e) {
      S.name = old; // máy chủ không nhận → giữ tên cũ để không bị "đổi rồi lại mất"
      btn.disabled = false;
      btn.textContent = "Lưu tên";
      err.textContent = `Không lưu được lên máy chủ (${e.code || e.message}). Thử lại sau nhé.`;
      return;
    }
    store.set("kysu_name", v);
    renderUser();
    m.close();
    toast("Đã đổi tên thành “" + v + "”");
  };
  btn.onclick = save;
  inp.onkeydown = (e) => {
    // bỏ qua Enter khi bộ gõ tiếng Việt đang ghép chữ (IME composition)
    if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) save();
  };
}

// ───────────────────────── Bảng xếp hạng ─────────────────────────
async function openRank() {
  const m = modal(`<h2>🏆 Bảng xếp hạng kỹ sư</h2><p class="muted">Xếp theo số màn đã vượt qua. Bằng số màn thì ai đạt mốc đó trước xếp trên.</p><div id="rk-body" class="rk-body"><div class="spinner"></div></div>`, { cls: "wide" });
  const body = m.el.querySelector("#rk-body");
  if (!FB.ready()) {
    body.innerHTML = `<p class="muted">Không kết nối được máy chủ bảng xếp hạng. Kiểm tra mạng hoặc cấu hình Firebase.</p>`;
    return;
  }
  try {
    const tOf = (p) => p.reachedAt ?? tsMs(p.updatedAt) ?? Infinity;
    const list = (await FB.topPlayers(100))
      .sort((a, b) => (b.cleared || 0) - (a.cleared || 0) || tOf(a) - tOf(b))
      .slice(0, 50);
    const when = (p) => {
      const t = tOf(p);
      if (!p.cleared || !isFinite(t)) return "";
      const s = new Date(t).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });
      return `<div class="rk-t">đạt ${p.cleared} màn lúc ${s}</div>`;
    };
    if (!list.length) {
      body.innerHTML = `<p class="muted">Chưa có ai trên bảng. Hãy là kỹ sư đầu tiên!</p>`;
      return;
    }
    const medal = (k) => (k === 0 ? "🥇" : k === 1 ? "🥈" : k === 2 ? "🥉" : k + 1);
    const meIn = S.user && list.some((p) => p.uid === S.user.uid);
    let html = `<table class="rk"><thead><tr><th>#</th><th>Kỹ sư</th><th>Màn</th><th>⭐</th></tr></thead><tbody>`;
    list.forEach((p, k) => {
      const me = S.user && p.uid === S.user.uid;
      html += `<tr class="${me ? "me" : ""}"><td class="rk-n">${medal(k)}</td><td>${esc(p.name || "Kỹ sư vô danh")}${me ? ' <span class="you">bạn</span>' : ""}${when(p)}</td><td><b>${p.cleared || 0}</b>/${LEVELS.length}</td><td>${p.stars || 0}</td></tr>`;
    });
    html += `</tbody></table>`;
    // Tiến độ trên máy này chưa khớp với máy chủ → báo rõ lỗi + cho thử lưu lại
    const mine = S.user && list.find((p) => p.uid === S.user.uid);
    const outOfSync = S.user && (S.syncErr || !mine || mine.cleared !== cleared() || mine.stars !== totalStars());
    if (outOfSync) {
      const why = S.syncErr === "permission-denied" ? "máy chủ từ chối (permission-denied) — kiểm tra Firestore Rules đã publish bản mới chưa" : S.syncErr ? esc(S.syncErr) : "chưa đồng bộ";
      html += `<div class="rk-me rk-warn">⚠️ Máy này: <b>${cleared()}</b> màn · <b>${totalStars()}</b>⭐ nhưng máy chủ chưa cập nhật (${why}). <button class="btn ghost sm" id="rk-sync">🔄 Lưu lại</button></div>`;
    }
    if (S.user && !meIn) {
      const above = S.cloud?.score != null ? await FB.countAbove(S.cloud.score) : null;
      html += `<div class="rk-me">Hạng của bạn: <b>${above == null ? "?" : "#" + (above + 1)}</b> · ${esc(S.name)} · ${cleared()}/${LEVELS.length} màn · ${totalStars()}⭐</div>`;
    } else if (!S.user) {
      html += `<div class="rk-me">Bạn chưa đăng nhập — <button class="btn google sm" id="rk-login"><span class="g">G</span> Đăng nhập để lên bảng</button></div>`;
    }
    body.innerHTML = html;
    const sy = body.querySelector("#rk-sync");
    if (sy)
      sy.onclick = async () => {
        sy.disabled = true;
        sy.textContent = "Đang lưu…";
        await pushCloud(false, { silent: true });
        m.close();
        openRank();
      };
    const b = body.querySelector("#rk-login");
    if (b)
      b.onclick = () => {
        m.close();
        doLogin();
      };
  } catch (e) {
    console.warn(e);
    body.innerHTML = `<p class="muted">Lỗi tải bảng xếp hạng: ${esc(e.code || e.message)}.<br>Nếu là <code>permission-denied</code>, hãy thêm Firestore Rules trong README.</p>`;
  }
}

// ───────────────────────── Hướng dẫn ─────────────────────────
function openHelp() {
  const gl = Object.entries(GATES)
    .map(([k, g]) => `<li><span class="gchip" style="--gc:${g.color}">${g.icon} ${k}</span> <b>${g.label}</b> — ${esc(g.desc.replace(/^\w+ — /, ""))}</li>`)
    .join("");
  modal(
    `<h2>📘 Sổ tay kỹ sư bất đắc dĩ</h2>
    <ol class="help">
      <li><b>Đọc yêu cầu</b> của chủ nhà ở cột trái. Bảng kiểm tra cho biết với mỗi tình huống, thiết bị nào phải bật.</li>
      <li><b>Kéo linh kiện</b> từ hộp đồ nghề lên bảng mạch (hoặc bấm vào linh kiện để thả nhanh).</li>
      <li><b>Nối dây:</b> kéo từ chấm tròn bên phải (đầu ra) sang chấm tròn bên trái (đầu vào). Trên điện thoại: chạm chấm thứ nhất rồi chạm chấm thứ hai.</li>
      <li><b>Xóa:</b> bấm vào dây để xóa dây. Chọn linh kiện rồi bấm ✕ hoặc phím Delete để xóa linh kiện. Ctrl+Z để hoàn tác.</li>
      <li><b>🖐 Thử tay</b>: bấm vào các nguồn bên trái để bật/tắt và xem điện chạy. Ở màn có “nhịp”, mỗi lần bấm là sang nhịp mới, hoặc bấm ⏭.</li>
      <li><b>▶ Nghiệm thu</b>: chạy toàn bộ tình huống. Sai một cái là… tai nạn nghề nghiệp!</li>
      <li><b>⭐ Sao</b>: dùng ít linh kiện ≤ mức tối ưu được 3 sao, hơn tối đa 2 cái được 2 sao.</li>
      <li>Một nguồn có thể nối thẳng vào thiết bị, và một đầu ra có thể chia cho nhiều nơi. Đầu ra của linh kiện cũng có thể nối <b>ngược</b> về phía trước (mạch hồi tiếp).</li>
    </ol>
    <h3>Linh kiện</h3>
    <ul class="glossary">${gl}</ul>`,
    { cls: "wide" }
  );
}

// ───────────────────────── Sảnh chính ─────────────────────────
function renderHome() {
  S.idx = -1;
  $("screen-play").hidden = true;
  $("screen-home").hidden = false;
  const c = cleared(),
    st = totalStars();
  let html = `
  <div class="hero">
    <div class="hero-text">
      <div class="kicker">⚡ Trò chơi giải đố mạch điện</div>
      <h1>Kỹ sư điện <span>bất đắc dĩ</span></h1>
      <p>Bạn vừa được nhận vào làm thợ điện… dù chưa học ngày nào. Kéo dây từ nguồn qua công tắc, rơ-le đến thiết bị sao cho cả tòa nhà dùng được — mà <b>không ai bị giật, kẹt thang máy hay cháy cầu chì</b>.</p>
      <div class="hero-stats">
        <div><b>${c}</b>/${LEVELS.length}<span>màn đã qua</span></div>
        <div><b>${st}</b>/${LEVELS.length * 3}<span>sao</span></div>
      </div>
      <div class="row-btns left">
        <button class="btn primary lg" id="btn-continue">${c ? "▶ Chơi tiếp" : "▶ Bắt đầu ca làm"}</button>
        <button class="btn ghost lg" id="btn-rank2">🏆 Bảng xếp hạng</button>
      </div>
    </div>
    <div class="hero-art" aria-hidden="true">${heroArt()}</div>
  </div>`;
  for (const ch of CHAPTERS) {
    const lv = LEVELS.map((l, i) => ({ l, i })).filter((x) => x.l.chapter === ch.n);
    const done = lv.filter((x) => S.progress[x.l.id]).length;
    html += `<section class="chapter ${ch.n === 5 ? "bonus" : ""}">
      <div class="ch-head"><div><div class="ch-num">Chương ${ch.n}</div><h2>${esc(ch.name)}</h2><p>${esc(ch.desc)}</p></div><div class="ch-prog">${done}/${lv.length}</div></div>
      <div class="lv-grid">`;
    for (const { l, i } of lv) {
      const p = S.progress[l.id];
      const open = unlocked(i);
      html += `<button class="lv-card ${p ? "done" : ""} ${open ? "" : "locked"}" data-idx="${i}" ${open ? "" : "disabled"}>
        <div class="lv-top"><span class="lv-n">${i + 1}</span><span class="lv-concept">${esc(l.concept)}</span></div>
        <div class="lv-title">${esc(l.title)}</div>
        <div class="lv-foot">${open ? starStr(p?.stars || 0) : "🔒 Qua màn trước để mở"}</div>
      </button>`;
    }
    html += `</div></section>`;
  }
  html += `<footer class="foot">Mẹo: được phép bỏ qua 1 màn khó — màn kế tiếp vẫn mở. · <a href="#" id="lnk-help">Sổ tay kỹ sư</a></footer>`;
  $("screen-home").innerHTML = html;
  $("screen-home").querySelectorAll(".lv-card").forEach((b) => (b.onclick = () => openLevel(+b.dataset.idx)));
  $("btn-continue").onclick = () => {
    let k = LEVELS.findIndex((l, i) => unlocked(i) && !S.progress[l.id]);
    if (k < 0) k = LEVELS.length - 1;
    openLevel(k);
  };
  $("btn-rank2").onclick = openRank;
  $("lnk-help").onclick = (e) => {
    e.preventDefault();
    openHelp();
  };
  window.scrollTo(0, 0);
}

const starStr = (n) => `<span class="stars">${"★".repeat(n)}<span class="off">${"★".repeat(3 - n)}</span></span>`;

function heroArt() {
  return `<svg viewBox="0 0 320 240" class="hero-svg">
    <defs><filter id="hg"><feGaussianBlur stdDeviation="4"/></filter></defs>
    <polygon points="40,90 160,20 280,90" fill="#1c2747" stroke="#3b4a75" stroke-width="3"/>
    <rect x="55" y="90" width="210" height="130" fill="#131b33" stroke="#3b4a75" stroke-width="3"/>
    <line x1="55" y1="155" x2="265" y2="155" stroke="#3b4a75" stroke-width="3"/>
    <line x1="160" y1="90" x2="160" y2="220" stroke="#3b4a75" stroke-width="3"/>
    <path class="hw" d="M80 200 C 110 200, 110 120, 140 120 S 190 185, 225 185"/>
    <path class="hw d2" d="M80 130 C 120 130, 130 175, 200 125"/>
    <circle cx="225" cy="185" r="14" fill="#ffd23f" filter="url(#hg)" class="bulb"/>
    <text x="225" y="191" font-size="18" text-anchor="middle">💡</text>
    <text x="200" y="131" font-size="16" text-anchor="middle">❄️</text>
    <text x="78" y="206" font-size="16" text-anchor="middle">🎚️</text>
    <text x="78" y="136" font-size="16" text-anchor="middle">🔌</text>
    <text x="110" y="78" font-size="22" text-anchor="middle">👷</text>
    <rect x="40" y="220" width="240" height="6" fill="#3b4a75"/>
  </svg>`;
}

// ───────────────────────── Màn chơi ─────────────────────────
let board = null;

function boardKey(L) {
  return "kysu_board_" + L.id;
}

function openLevel(idx) {
  if (!unlocked(idx)) return;
  S.runToken++;
  S.running = false;
  $("app").classList.remove("running");
  S.idx = idx;
  S.level = LEVELS[idx];
  S.tests = buildTests(S.level);
  S.manual = false;
  S.failRow = null;
  $("screen-home").hidden = true;
  $("screen-play").hidden = false;
  const saved = store.get(boardKey(S.level));
  const valid = saved && Array.isArray(saved.gates) && saved.gates.every((g) => GATES[g.type] && S.level.tools.includes(g.type));
  board.load(S.level, valid ? saved : { gates: [], wires: [] });
  board.locked = false;
  board.manual = false;
  board.badOutputs = new Set();
  renderInfo();
  renderPalette();
  renderTable();
  renderScene(null);
  updateControls();
  setStatus(defaultStatus());
  window.scrollTo(0, 0);
  if (idx === 0 && !store.get("kysu_seen_help")) {
    store.set("kysu_seen_help", 1);
    setTimeout(openHelp, 300);
  }
}

function defaultStatus() {
  return S.level.kind === "seq"
    ? "Màn có <b>nhịp</b>: kết quả phụ thuộc cả quá khứ. Bấm <b>🖐 Thử tay</b> để thử từng nhịp."
    : "Kéo linh kiện lên bảng, nối dây, rồi bấm <b>▶ Nghiệm thu</b>.";
}

function goHome() {
  S.runToken++;
  S.running = false;
  $("app").classList.remove("running");
  renderHome();
  renderUser();
}

function renderInfo() {
  const L = S.level;
  const ch = CHAPTERS.find((c) => c.n === L.chapter);
  const p = S.progress[L.id];
  $("lv-info").innerHTML = `
    <div class="lv-meta"><span>Màn ${S.idx + 1}/${LEVELS.length}</span><span>Chương ${ch.n} · ${esc(ch.name)}</span></div>
    <h2 class="lv-h">${esc(L.title)}</h2>
    <div class="tags"><span class="tag-c">${esc(L.concept)}</span>${L.kind === "seq" ? '<span class="tag-s">⏱ Có nhịp</span>' : ""}${p ? `<span class="tag-d">Đã qua ${starStr(p.stars)}</span>` : ""}</div>
    <p class="story">${esc(L.story)}</p>
    <h3>📋 Yêu cầu nghiệm thu</h3>
    <ul class="rules">${L.rules.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
    <div class="budget-box">
      <div>🧰 Tối đa <b>${L.maxGates}</b> linh kiện</div>
      <div>⭐⭐⭐ khi dùng ≤ <b>${L.par}</b></div>
    </div>`;
}

function renderPalette() {
  const L = S.level;
  const used = board.data.gates.length;
  const full = used >= L.maxGates;
  $("palette").innerHTML =
    L.tools
      .map((t) => {
        const g = GATES[t];
        return `<button class="tool ${full ? "disabled" : ""}" data-type="${t}" style="--gc:${g.color}" title="${esc(g.desc)}">
        <span class="ti">${g.icon}</span><span class="tt"><b>${t}</b><small>${esc(g.label)}</small></span></button>`;
      })
      .join("") + `<div class="budget ${full ? "full" : ""}"><span>Linh kiện</span><b>${used}/${L.maxGates}</b></div>`;
  $("palette")
    .querySelectorAll(".tool")
    .forEach((el) => el.addEventListener("pointerdown", (e) => paletteDown(e, el.dataset.type)));
}

function paletteDown(e, type) {
  if (S.running) return;
  if (board.data.gates.length >= S.level.maxGates) {
    toast("Hết ngân sách linh kiện! Xóa bớt hoặc tối ưu lại mạch.");
    return;
  }
  e.preventDefault();
  const sx = e.clientX,
    sy = e.clientY;
  let ghost = null;
  const mv = (ev) => {
    if (!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) {
      const g = GATES[type];
      ghost = document.createElement("div");
      ghost.className = "ghost-gate";
      ghost.style.setProperty("--gc", g.color);
      ghost.innerHTML = `${g.icon} <b>${type}</b>`;
      document.body.appendChild(ghost);
    }
    if (ghost) {
      ghost.style.left = ev.clientX + "px";
      ghost.style.top = ev.clientY + "px";
    }
  };
  const upf = (ev) => {
    window.removeEventListener("pointermove", mv);
    window.removeEventListener("pointerup", upf);
    window.removeEventListener("pointercancel", upf);
    if (ghost) {
      ghost.remove();
      const r = $("board").getBoundingClientRect();
      if (ev.type !== "pointercancel" && ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) {
        const p = board.pt(ev);
        board.addGate(type, p.x, p.y);
      }
    } else if (ev.type !== "pointercancel") board.addGate(type);
  };
  window.addEventListener("pointermove", mv);
  window.addEventListener("pointerup", upf);
  window.addEventListener("pointercancel", upf);
}

function onBoardChange() {
  store.set(boardKey(S.level), board.data);
  S.failRow = null;
  board.badOutputs = new Set();
  renderPalette();
  clearTableMarks();
  if (S.manual) {
    S.sim = new Sim(S.level, board.data);
    manualStep(false);
  } else if (board.vals) {
    board.vals = null;
    board.render();
    renderScene(null);
  }
}

// ───────── Bảng kiểm tra ─────────
const bit = (v) => (v ? '<i class="b1">1</i>' : '<i class="b0">0</i>');

function renderTable() {
  const L = S.level;
  const vars = freeInputs(L);
  const box = $("tests");
  if (!tableVisible(L)) {
    box.innerHTML = `<div class="hidden-tests"><div class="big">🧪 ${S.tests.length}</div><div>tình huống kiểm tra tự động.<br><span class="muted">Màn này không có bảng đáp án — hãy bám sát yêu cầu nghiệm thu!</span></div>
      <div class="pbar"><div id="pbar-fill"></div></div><div id="pbar-txt" class="muted sm"></div></div>`;
    return;
  }
  let h = `<table class="tt"><thead><tr>`;
  h += `<th class="c-n">${L.kind === "seq" ? "Nhịp" : "#"}</th>`;
  vars.forEach((v) => (h += `<th title="${esc(v.name)}">${v.icon}<br>${esc(v.id)}</th>`));
  h += `<th class="sep"></th>`;
  L.outputs.forEach((o) => (h += `<th class="o" title="${esc(o.name)}">${o.icon}<br>${esc(o.id)}</th>`));
  h += `<th class="c-r"></th></tr></thead><tbody>`;
  let lastG = null;
  const ncol = vars.length + L.outputs.length + 3;
  S.tests.forEach((t, k) => {
    if (t.group && t.group !== lastG) {
      h += `<tr class="grp"><td colspan="${ncol}">${L.kind === "seq" ? "▶ Kịch bản: " : ""}${esc(t.group)}</td></tr>`;
      lastG = t.group;
    }
    h += `<tr id="tr-${k}"><td class="c-n">${L.kind === "seq" ? t.step : k + 1}</td>`;
    vars.forEach((v) => (h += `<td>${bit(t.ins[v.id])}</td>`));
    h += `<td class="sep">→</td>`;
    L.outputs.forEach((o) => (h += `<td class="o" data-o="${o.id}">${bit(t.exp[o.id])}</td>`));
    h += `<td class="c-r"></td></tr>`;
  });
  h += `</tbody></table>`;
  box.innerHTML = h;
}

function clearTableMarks() {
  $("tests")
    .querySelectorAll("tr.pass,tr.fail,tr.cur")
    .forEach((tr) => {
      tr.classList.remove("pass", "fail", "cur");
      tr.querySelector(".c-r").textContent = "";
      tr.querySelectorAll("td.wrong").forEach((td) => {
        td.classList.remove("wrong");
        td.removeAttribute("title");
      });
    });
  const f = $("pbar-fill");
  if (f) {
    f.style.width = "0";
    f.className = "";
    $("pbar-txt").textContent = "";
  }
}

function markRow(k, row) {
  const tr = $("tr-" + k);
  if (!tr) return;
  $("tests")
    .querySelectorAll("tr.cur")
    .forEach((x) => x.classList.remove("cur"));
  tr.classList.add(row.pass ? "pass" : "fail", "cur");
  tr.querySelector(".c-r").textContent = row.pass ? "✓" : "✗";
  if (!row.pass)
    S.level.outputs.forEach((o) => {
      if ((row.got[o.id] | 0) !== (row.exp[o.id] | 0)) {
        const td = tr.querySelector(`td[data-o="${o.id}"]`);
        td.classList.add("wrong");
        td.title = `Thực tế: ${row.got[o.id] ? o.on : o.off}`;
      }
    });
  const box = $("tests");
  const top = tr.offsetTop - box.clientHeight / 2;
  box.scrollTo({ top, behavior: "smooth" });
}

// ───────── Cảnh mặt cắt tòa nhà ─────────
function renderScene(vals, accident) {
  const L = S.level;
  const sc = L.scene || { floors: [[{ name: "", items: [...L.inputs.map((i) => i.id), ...L.outputs.map((o) => o.id)] }]] };
  const find = (id) => {
    const i = L.inputs.find((x) => x.id === id);
    if (i) return { kind: "in", d: i, v: vals ? vals["in:" + id] : null };
    const o = L.outputs.find((x) => x.id === id);
    if (o) return { kind: "out", d: o, v: vals ? vals["out:" + id] : null };
    return null;
  };
  let h = `<div class="building place-${L.place} ${accident ? "shake" : ""}">`;
  if (sc.roof || L.place === "house" || L.place === "shop") h += `<div class="roof"></div>`;
  else h += `<div class="flat-roof"></div>`;
  for (const fl of sc.floors) {
    h += `<div class="floor">`;
    for (const room of fl) {
      h += `<div class="room"><div class="room-name">${esc(room.name)}</div><div class="items">`;
      for (const id of room.items) {
        const it = find(id);
        if (!it) continue;
        const on = it.v === 1;
        const st = it.v == null ? "" : on ? it.d.on : it.d.off;
        const bad = accident && board.badOutputs.has(id);
        h += `<div class="item ${it.kind} ${on ? "on" : it.v === 0 ? "off" : ""} ${bad ? "bad" : ""}" title="${esc(it.d.name)}">
          <span class="ie">${it.d.icon}</span><span class="iid">${esc(id)}</span><span class="in">${esc(it.d.name)}</span>${st ? `<span class="is">${esc(st)}</span>` : ""}</div>`;
      }
      h += `</div></div>`;
    }
    h += `</div>`;
  }
  h += `<div class="ground"></div>`;
  if (accident) h += `<div class="boom">${accident.icon}</div>`;
  h += `</div>`;
  $("scene").innerHTML = h;
}

function setStatus(html, cls = "") {
  const el = $("status");
  el.innerHTML = html;
  el.className = "status " + cls;
}

function describeIns(row) {
  return freeInputs(S.level)
    .map((v) => `${v.icon} ${esc(v.name)}: <b>${esc(row.ins[v.id] ? v.on : v.off)}</b>`)
    .join(" · ");
}

// ───────── Thử tay ─────────
function updateControls() {
  const L = S.level;
  $("btn-manual").classList.toggle("active", S.manual);
  $("btn-manual").innerHTML = S.manual ? "✋ Dừng thử" : "🖐 Thử tay";
  $("btn-step").hidden = !(S.manual && L.kind === "seq");
  $("btn-reset").hidden = !S.manual;
  for (const id of ["btn-run", "btn-manual", "btn-undo", "btn-clear"]) $(id).disabled = S.running;
  $("btn-prev").disabled = S.idx <= 0;
  $("btn-next").disabled = S.idx >= LEVELS.length - 1 || !unlocked(S.idx + 1);
}

function toggleManual(force) {
  if (S.running) return;
  S.manual = force != null ? force : !S.manual;
  board.manual = S.manual;
  board.badOutputs = new Set();
  clearTableMarks();
  if (S.manual) {
    S.sim = new Sim(S.level, board.data);
    S.ins = {};
    freeInputs(S.level).forEach((v) => (S.ins[v.id] = 0));
    manualStep(false);
  } else {
    board.vals = null;
    board.render();
    renderScene(null);
    setStatus(defaultStatus());
  }
  updateControls();
}

function manualStep(fromToggle) {
  const r = S.sim.step(S.ins);
  board.vals = { ...S.sim.vals };
  board.render();
  renderScene(board.vals);
  const osc = r.osc ? ' <span class="warn">⚠️ Mạch đang dao động!</span>' : "";
  setStatus(
    `🖐 Thử tay: bấm vào <b>nguồn bên trái</b> để bật/tắt.${S.level.kind === "seq" ? " Mỗi lần bấm = 1 nhịp mới, ⏭ để qua nhịp giữ nguyên đầu vào." : ""}${osc}`,
    "manual"
  );
}

function manualToggle(id) {
  if (!S.manual) return;
  S.ins[id] ^= 1;
  manualStep(true);
}

// ───────── Nghiệm thu ─────────
async function runAll() {
  if (S.running) return;
  if (S.manual) toggleManual(false);
  const L = S.level;
  if (!board.data.wires.length) {
    toast("Bảng mạch chưa có dây nào cả! Kéo dây từ nguồn tới thiết bị trước đã.");
    return;
  }
  const token = ++S.runToken;
  const res = runTests(L, board.data, S.tests);
  S.running = true;
  board.locked = true;
  board.selected = null;
  board.pending = null;
  updateControls();
  clearTableMarks();
  $("app").classList.add("running");
  const n = res.length;
  let fail = null;
  const show = (row) => {
    board.vals = row.vals;
    board.badOutputs = new Set(row.pass ? [] : L.outputs.filter((o) => (row.got[o.id] | 0) !== (row.exp[o.id] | 0)).map((o) => o.id));
    board.render();
    renderScene(row.vals);
    setStatus(`${L.kind === "seq" ? `🎬 ${esc(row.group)} · nhịp ${row.step}` : `🧪 Tình huống ${row.group ? esc(row.group) + " · " : ""}#${row.step}`}<br><span class="sm">${describeIns(row)}</span>`, "testing");
  };
  if (tableVisible(L)) {
    const delay = Math.max(110, Math.min(480, 3200 / n));
    let lastSeq = null;
    for (let k = 0; k < n; k++) {
      if (token !== S.runToken) return;
      const row = res[k];
      show(row);
      markRow(k, row);
      await sleep(L.kind === "seq" && row.seq !== lastSeq ? delay + 250 : delay);
      lastSeq = row.seq;
      if (!row.pass) {
        fail = row;
        break;
      }
    }
  } else {
    const fi = res.findIndex((r) => !r.pass);
    const end = fi < 0 ? n : fi + 1;
    const stepN = Math.max(1, Math.ceil(n / 70));
    for (let k = 0; k < end; k += stepN) {
      if (token !== S.runToken) return;
      show(res[k]);
      $("pbar-fill").style.width = ((k + 1) / n) * 100 + "%";
      $("pbar-txt").textContent = `Đã kiểm tra ${k + 1}/${n}`;
      await sleep(22);
    }
    if (fi >= 0) {
      fail = res[fi];
      show(fail);
      $("pbar-fill").style.width = ((fi + 1) / n) * 100 + "%";
      $("pbar-fill").className = "bad";
      $("pbar-txt").textContent = `Hỏng ở tình huống ${fi + 1}/${n}`;
    } else {
      $("pbar-fill").style.width = "100%";
      $("pbar-fill").className = "good";
      $("pbar-txt").textContent = `Đạt ${n}/${n} tình huống`;
    }
  }
  if (token !== S.runToken) return;
  S.running = false;
  board.locked = false;
  $("app").classList.remove("running");
  updateControls();
  if (fail) onFail(fail);
  else onWin();
}

function onFail(row) {
  const L = S.level;
  const ex = explain(L, row);
  S.failRow = row;
  renderScene(row.vals, ex);
  setStatus(`💥 <b>Tai nạn</b> ở ${L.kind === "seq" ? `kịch bản “${esc(row.group)}”, nhịp ${row.step}` : `tình huống #${row.step}`}. Thiết bị viền đỏ là chỗ sai.`, "fail");
  const diffs = L.outputs
    .filter((o) => (row.got[o.id] | 0) !== (row.exp[o.id] | 0))
    .map((o) => `<li>${o.icon} <b>${esc(o.name)}</b>: cần <span class="ok">${esc(row.exp[o.id] ? o.on : o.off)}</span>, thực tế <span class="bad">${esc(row.got[o.id] ? o.on : o.off)}</span></li>`)
    .join("");
  modal(
    `<div class="acc-icon">${ex.icon}</div>
    <div class="acc-kicker">TAI NẠN NGHỀ NGHIỆP!</div>
    <p class="acc-msg">${esc(ex.msg)}</p>
    <div class="acc-case">
      <div class="muted sm">${L.kind === "seq" ? `Kịch bản “${esc(row.group)}” — nhịp ${row.step}` : `Tình huống #${row.step}${row.group ? " — " + esc(row.group) : ""}`}</div>
      <div class="sm">${describeIns(row)}</div>
      ${row.osc ? "" : `<ul class="diffs">${diffs}</ul>`}
    </div>
    <div class="row-btns"><button class="btn primary" data-close>🔧 Sửa mạch</button></div>`,
    { cls: "accident" }
  );
}

function onWin() {
  const L = S.level;
  const used = board.data.gates.length;
  const stars = starsFor(L, used);
  const prev = S.progress[L.id];
  const firstTime = !prev;
  const improved = !prev || stars > (prev.stars || 0) || used < (prev.gates ?? 1e9);
  if (improved) {
    S.progress[L.id] = { stars: Math.max(stars, prev?.stars || 0), gates: Math.min(used, prev?.gates ?? 1e9) };
    store.set("kysu_progress", S.progress);
  }
  // Lưu lên máy chủ khi có tiến bộ, hoặc khi lần lưu trước bị lỗi / máy chủ đang lệch với máy này
  if (improved || S.syncErr || (S.cloud && S.cloud.cleared !== cleared())) pushCloud();
  renderInfo();
  updateControls();
  setStatus(`✅ <b>Nghiệm thu đạt!</b> Mọi người trong tòa nhà đều hài lòng.`, "win");
  try {
    window.confetti && window.confetti({ particleCount: 140, spread: 80, origin: { y: 0.6 }, colors: ["#ffd23f", "#34d399", "#60a5fa", "#f472b6"] });
  } catch (e) {}
  const last = S.idx >= LEVELS.length - 1;
  const tip =
    stars < 3 ? `<p class="muted sm">Dùng ${used} linh kiện. Kỹ sư giỏi chỉ cần <b>${L.par}</b> để được 3 sao — thử tối ưu xem!</p>` : `<p class="muted sm">Dùng ${used} linh kiện — tối ưu tuyệt đối! 👏</p>`;
  const m = modal(
    `<div class="win-icon">🏆</div>
    <div class="win-kicker">NGHIỆM THU ĐẠT!</div>
    <h2>${esc(L.title)}</h2>
    <div class="win-stars">${starStr(stars)}</div>
    ${tip}
    ${!S.user && FB.ready() ? `<p class="sm login-nudge">🔐 <a href="#" id="win-login">Đăng nhập Google</a> để lưu tiến độ lên bảng xếp hạng.</p>` : ""}
    ${last && firstTime ? `<p class="sm">🎓 Bạn đã phá đảo “Kỹ sư điện bất đắc dĩ”. Từ nay là kỹ sư… có đắc dĩ!</p>` : ""}
    <div class="row-btns">
      <button class="btn ghost" data-close>Ở lại tối ưu</button>
      ${last ? `<button class="btn primary" id="win-home">🏠 Về sảnh</button>` : `<button class="btn primary" id="win-next">Màn tiếp ▶</button>`}
    </div>`,
    { cls: "win" }
  );
  const nx = m.el.querySelector("#win-next");
  if (nx)
    nx.onclick = () => {
      m.close();
      openLevel(S.idx + 1);
    };
  const hm = m.el.querySelector("#win-home");
  if (hm)
    hm.onclick = () => {
      m.close();
      goHome();
    };
  const lg = m.el.querySelector("#win-login");
  if (lg)
    lg.onclick = (e) => {
      e.preventDefault();
      m.close();
      doLogin();
    };
}

// ───────────────────────── Khởi động ─────────────────────────
function initPlayUI() {
  board = new Board($("board"), { onChange: onBoardChange, onToggleInput: manualToggle });
  const fit = () => {
    const c = window.innerWidth < 700;
    if (c !== board.compact) board.setCompact(c);
  };
  fit();
  window.addEventListener("resize", fit);
  board.onZoom = (z) => {
    $("zoom-reset").textContent = Math.round(z * 100) + "%";
    $("zoom-out").disabled = z <= 0.5;
    $("zoom-in").disabled = z >= 2.5;
    store.set("kysu_zoom", z);
  };
  board.setZoom(store.get("kysu_zoom", 1));
  $("zoom-in").onclick = () => board.setZoom(board.zoom + 0.25);
  $("zoom-out").onclick = () => board.setZoom(board.zoom - 0.25);
  $("zoom-reset").onclick = () => board.setZoom(1);
  $("btn-run").onclick = runAll;
  $("btn-manual").onclick = () => toggleManual();
  $("btn-step").onclick = () => S.manual && manualStep(false);
  $("btn-reset").onclick = () => S.manual && toggleManual(true);
  $("btn-undo").onclick = () => !S.running && (board.undo() || toast("Không còn gì để hoàn tác"));
  $("btn-clear").onclick = () => {
    if (S.running) return;
    if (!board.data.gates.length) return board.clear();
    const m = modal(`<h2>Gỡ hết dây & linh kiện?</h2><p>Bảng mạch của màn này sẽ trống trơn (vẫn có thể Ctrl+Z).</p><div class="row-btns"><button class="btn ghost" data-close>Thôi</button><button class="btn danger" id="clr-ok">Gỡ hết</button></div>`);
    m.el.querySelector("#clr-ok").onclick = () => {
      m.close();
      board.clear();
    };
  };
  $("btn-home").onclick = goHome;
  $("btn-prev").onclick = () => S.idx > 0 && openLevel(S.idx - 1);
  $("btn-next").onclick = () => S.idx < LEVELS.length - 1 && unlocked(S.idx + 1) && openLevel(S.idx + 1);
  document.addEventListener("keydown", (e) => {
    if (S.idx < 0 || S.running || document.querySelector(".modal-backdrop")) return;
    if (e.target.closest("input,textarea")) return;
    if ((e.key === "Delete" || e.key === "Backspace") && board.selected) {
      e.preventDefault();
      board.removeGate(board.selected);
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      board.undo();
    } else if (!e.ctrlKey && !e.metaKey && (e.key === "+" || e.key === "=")) {
      board.setZoom(board.zoom + 0.25);
    } else if (!e.ctrlKey && !e.metaKey && e.key === "-") {
      board.setZoom(board.zoom - 0.25);
    } else if (e.key === "Escape") {
      board.selected = null;
      board.pending = null;
      board.render();
    }
  });
}

function boot() {
  $("brand").onclick = goHome;
  $("btn-rank").onclick = openRank;
  $("btn-help").onclick = openHelp;
  initPlayUI();
  renderUser();
  renderHome();
  const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 12000));
  Promise.race([FB.init(onUser), timeout])
    .then(() => {
      S.fbState = "ok";
      renderUser();
    })
    .catch((e) => {
      console.warn("Firebase không khả dụng:", e);
      S.fbState = "off";
      renderUser();
    });
}

boot();
