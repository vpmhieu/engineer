// =====================================================================
//  Cắm điện bất đắc dĩ (V3) — bàn chơi SVG: vẽ đồ, dây, phích; kéo thả
// =====================================================================
import * as E from "./engine.js?v=__V__";
import * as ART from "./art.js?v=__V__";

const OL = "#1d2636";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const f1 = (n) => Math.round(n * 10) / 10;
const colOf = (it) => (E.typeOf(it).strip ? "white" : it.color || "blue");
const imgOf = (it) => {
  const t = E.typeOf(it);
  if (t.img === "fan" || t.img === "cooker") return `img/${t.img}_${it.color || (t.img === "fan" ? "blue" : "orange")}.webp`;
  return `img/${t.img}.webp`;
};
const wTxt = (w) => (w >= 1000 ? (w / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + "kW" : w + "W");

export class Board {
  constructor(svg) {
    this.svg = svg;
    this.L = null;
    this.st = null;
    this.res = null;
    this.drag = null;
    this.locked = false;
    this.onChange = () => {};
    this.onToast = () => {};
    this.onSound = () => {};
    this.bind();
  }

  load(L, st) {
    this.L = L;
    this.st = st;
    this.drag = null;
    this.locked = false;
    this.items = E.itemMap(L);
    this.socks = E.allSockets(L);
    this.svg.setAttribute("viewBox", `0 0 ${E.BW} ${E.BH}`);
    this.render();
  }

  pt(e) {
    const p = this.svg.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    const q = p.matrixTransform(this.svg.getScreenCTM().inverse());
    return { x: q.x, y: q.y };
  }

  // ───────── Kéo thả phích ─────────
  bind() {
    const svg = this.svg;
    svg.addEventListener("pointerdown", (e) => {
      if (!this.L || this.locked || e.button > 0) return;
      const sw = e.target.closest("[data-sw]");
      if (sw) {
        const id = sw.dataset.sw;
        this.st.sw[id] = !this.st.sw[id];
        this.onSound(this.st.sw[id] ? "on" : "off");
        this.render();
        this.onChange("switch");
        e.preventDefault();
        return;
      }
      const pl = e.target.closest("[data-plug]");
      if (!pl) return;
      const id = pl.dataset.plug;
      const it = this.items.get(id);
      const p = this.pt(e);
      const cur = this.st.plugs[id];
      const q = E.plugQ(cur, this.socks);
      this.drag = { id, it, from: cur.s || null, off: { x: q.x - p.x, y: q.y - p.y }, moved: false, start: p, cand: null };
      svg.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    svg.addEventListener("pointermove", (e) => {
      if (!this.drag) return;
      const d = this.drag;
      const p = this.pt(e);
      if (!d.moved && Math.hypot(p.x - d.start.x, p.y - d.start.y) < 4) return;
      if (!d.moved) {
        d.moved = true;
        if (d.from) this.onSound("out");
      }
      // tâm chấu theo con trỏ; đỉnh phích (chỗ dây vào) bị giới hạn bởi độ dài dây
      const A = E.anchorOf(d.it);
      const q0 = { x: p.x + d.off.x * 0.3, y: p.y + d.off.y * 0.3 };
      let P = E.plugPoint(q0, this.socks, d.it);
      const dd = E.dist(A, P);
      d.taut = dd >= d.it.cord - 2;
      if (dd > d.it.cord) P = { x: A.x + ((P.x - A.x) * d.it.cord) / dd, y: A.y + ((P.y - A.y) * d.it.cord) / dd };
      const q = E.plugPosFromPoint(P, d.it);
      const b = E.plugGeo(d.it).body;
      q.x = Math.max(2 - b[0], Math.min(E.BW - 2 - b[0] - b[2], q.x));
      q.y = Math.max(8 - b[1], Math.min(E.BH - E.PRONG.y1, q.y));
      // lỗ cắm gần chấu phích nhất (chấu đi theo con trỏ nên kéo tới đâu hút tới đó)
      let best = null;
      for (const s of this.socks.values()) {
        const k = Math.min(Math.hypot(s.x - q0.x, s.y - q0.y), Math.hypot(s.x - p.x, s.y - p.y));
        if (k < E.SNAP && (!best || k < best.k)) best = { s, k };
      }
      d.cand = null;
      if (best) {
        const ck = E.canPlug(this.L, this.st, d.id, best.s.id);
        d.cand = { sid: best.s.id, ok: ck.ok, reason: ck.reason };
      }
      d.P = P;
      this.st.plugs[d.id] = q;
      this.render();
    });
    const end = (e, cancel = false) => {
      if (!this.drag) return;
      const d = this.drag;
      this.drag = null;
      if (!d.moved) {
        // chạm nhẹ: không làm gì (phích đang cắm thì vẫn cắm)
        this.render();
        return;
      }
      if (!cancel && d.cand?.ok) {
        this.st.plugs[d.id] = { s: d.cand.sid };
        this.justIn = d.id;
        clearTimeout(this.justT);
        this.justT = setTimeout(() => (this.justIn = null), 300);
        if (d.cand.sid !== d.from) this.st.moves++;
        this.onSound("in");
        this.render();
        this.onChange("plug", { id: d.id, sid: d.cand.sid });
        return;
      }
      if (!cancel && d.cand && !d.cand.ok) this.onToast(d.cand.reason);
      else if (d.taut) this.onToast("Dây căng hết cỡ rồi — không với tới đâu.");
      this.render();
      this.onChange(d.from ? "unplug" : "move", { id: d.id });
    };
    svg.addEventListener("pointerup", (e) => end(e));
    svg.addEventListener("pointercancel", (e) => end(e, true));
  }

  // ───────── Vẽ ─────────
  render() {
    if (!this.L) return;
    const L = this.L, st = this.st;
    const geo = E.cords(L, st);
    const res = E.evaluate(L, st, geo);
    this.res = res;
    const out = [];
    out.push(`<defs>${ART.DEFS}
      <pattern id="floor1" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#e7edf3"/><path d="M0 0h40v40" fill="none" stroke="#d6dee8" stroke-width="1.2"/></pattern>
      <pattern id="floor2" width="36" height="36" patternUnits="userSpaceOnUse"><rect width="36" height="36" fill="#eef3f0"/><rect x="1" y="1" width="34" height="34" rx="3" fill="#f7faf8" stroke="#d3ded8"/></pattern>
      <pattern id="floor3" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#efe6d3"/><circle cx="12" cy="18" r="1.6" fill="#d9ccb0"/><circle cx="44" cy="40" r="1.3" fill="#d9ccb0"/><circle cx="30" cy="8" r="1" fill="#d9ccb0"/></pattern>
      <pattern id="floor4" width="48" height="48" patternUnits="userSpaceOnUse"><rect width="48" height="48" fill="#f6e9e4"/><path d="M0 24h48M24 0v48" stroke="#ecd6cf" stroke-width="1.4"/></pattern>
      <radialGradient id="vign" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1d2636" stop-opacity=".16"/></radialGradient>
      <radialGradient id="waterG" cx=".45" cy=".4"><stop offset="0" stop-color="#bfe6ff"/><stop offset=".7" stop-color="#6fc0f2"/><stop offset="1" stop-color="#4ba3dd"/></radialGradient>
      <radialGradient id="coalG"><stop offset="0" stop-color="#ffdd55"/><stop offset=".45" stop-color="#ff7a1a"/><stop offset="1" stop-color="#9b2b10"/></radialGradient>
    </defs>`);
    out.push(`<rect width="${E.BW}" height="${E.BH}" fill="url(#floor${L.ch || 1})"/><rect width="${E.BW}" height="${E.BH}" fill="url(#vign)"/>`);

    // Vùng nguy hiểm
    for (const z of L.zones || []) {
      if (z.kind === "water") {
        out.push(`<g class="zone water"><path d="${blob(z.x, z.y, z.r)}" fill="url(#waterG)" stroke="#2f7fb8" stroke-width="2.5"/>
          <ellipse class="ripple" cx="${z.x}" cy="${z.y}" rx="${z.r * 0.45}" ry="${z.r * 0.28}" fill="none" stroke="#fff" stroke-width="2"/>
          <text x="${z.x + z.r * 0.35}" y="${z.y - z.r * 0.25}" font-size="14">💧</text></g>`);
      } else {
        out.push(`<g class="zone fire"><circle cx="${z.x}" cy="${z.y}" r="${z.r}" fill="#5a5f6b" stroke="${OL}" stroke-width="3"/>
          <circle cx="${z.x}" cy="${z.y}" r="${z.r * 0.72}" fill="url(#coalG)" stroke="${OL}" stroke-width="2"/>
          <g class="flames"><text x="${z.x}" y="${z.y + 7}" font-size="${z.r * 0.9}" text-anchor="middle">🔥</text></g></g>`);
      }
    }

    // Đồ vật (nhãn công suất / công tắc để riêng, vẽ trên cùng cho khỏi bị dây che)
    const tops = [];
    for (const it of L.items) {
      const r = this.itemSVG(it, res);
      out.push(r.body);
      tops.push(r.top);
    }

    // Dây (vẽ trên đồ vật, dưới phích)
    const dragId = this.drag?.moved ? this.drag.id : null;
    for (const it of L.items) {
      if (!E.hasCord(it)) continue;
      const g = geo.get(it.id);
      const c = ART.PAL[colOf(it)];
      const d = E.cordD(g.ctl);
      const burnt = res.burnt.has(it.id), wet = res.wet.has(it.id);
      const taut = dragId === it.id && this.drag.taut;
      out.push(`<g class="cord${burnt ? " burnt" : ""}${wet ? " wet" : ""}${taut ? " taut" : ""}" data-cord="${it.id}">
        <path d="${d}" fill="none" stroke="${OL}" stroke-width="9" stroke-linecap="round"/>
        <path d="${d}" fill="none" stroke="${burnt ? "#3a3a3a" : c[0]}" stroke-width="5.6" stroke-linecap="round"/>
        <path d="${d}" fill="none" stroke="${burnt ? "#777" : c[2]}" stroke-width="1.6" stroke-linecap="round" opacity=".6" transform="translate(-1.2 -1.2)"/>
      </g>`);
    }
    // Phích cắm
    // phích đang kéo vẽ sau cùng (nằm trên)
    for (const it of [...L.items].sort((u, v) => (u.id === dragId) - (v.id === dragId))) {
      if (!E.hasCord(it)) continue;
      const p = st.plugs[it.id];
      const col = colOf(it);
      const dragging = dragId === it.id;
      const q = E.plugQ(p, this.socks), g = E.plugGeo(it), ty = E.plugTypeOf(it);
      const [bx, by, bw, bh] = g.body;
      out.push(`<g class="plug ${p.s ? "head" : "loose"}${dragging ? " dragging" : ""}${p.s && this.justIn === it.id ? " pop" : ""} pt-${ty}" data-plug="${it.id}">
          <rect x="${f1(q.x + bx - 6)}" y="${f1(q.y + g.cord[1] - 4)}" width="${bw + 12}" height="${(p.s ? by + bh : E.PRONG.y1) - g.cord[1] + 10}" fill="transparent"/>
          ${ART.plugSVG(ty, g, q.x, q.y, col, !p.s)}
        </g>`);
    }
    out.push(tops.join(""));
    // Chỗ dây chéo
    for (const x of res.crosses) out.push(`<g class="xmark" transform="translate(${f1(x.x)} ${f1(x.y)})"><circle r="6.5"/><path d="M-3 -3 L3 3 M3 -3 L-3 3"/></g>`);
    // Sự cố: quá tải / chập / vòng
    for (const [id, why] of res.tripped) {
      const it = this.items.get(id), b = E.box(it);
      out.push(`<g class="alert ${why}" transform="translate(${f1(it.x)} ${f1(b.y0 - 6)})"><rect x="-44" y="-15" width="88" height="19" rx="9.5"/><text y="-1.5">${why === "wet" ? "💦 Chập điện!" : "⚡ Quá tải!"}</text></g>`);
      out.push(`<g class="sparks" transform="translate(${f1(it.x)} ${f1(it.y)})"><circle r="16" fill="url(#sparkG)"/><text y="5" font-size="16" text-anchor="middle">⚡</text></g>`);
    }
    for (const id of res.cycle) {
      const it = this.items.get(id), b = E.box(it);
      if (E.typeOf(it).strip) out.push(`<g class="alert cyc" transform="translate(${f1(it.x)} ${f1(b.y0 - 6)})"><rect x="-50" y="-15" width="100" height="19" rx="9.5"/><text y="-1.5">🔁 Cắm vòng tròn</text></g>`);
    }
    for (const id of res.burnt) {
      const g = geo.get(id), m = g.pts[Math.floor(g.pts.length / 2)];
      out.push(`<text class="smoke" x="${f1(m.x)}" y="${f1(m.y)}" font-size="16" text-anchor="middle">💨</text>`);
    }
    for (const id of res.wet) {
      const g = geo.get(id);
      for (const z of L.zones || []) if (z.kind === "water" && E.hitsZone(g.pts, z)) out.push(`<text class="zap" x="${z.x}" y="${z.y + 6}" font-size="18" text-anchor="middle">⚡</text>`);
    }
    // Đang kéo: vòng tầm với + lỗ cắm ứng viên
    if (this.drag?.moved) {
      const d = this.drag, A = E.anchorOf(d.it);
      out.push(`<circle class="reach${d.taut ? " taut" : ""}" cx="${f1(A.x)}" cy="${f1(A.y)}" r="${d.it.cord}"/>`);
      for (const s of this.socks.values()) {
        if (s.broken || s.owner === d.id) continue;
        if (E.canPlug(L, st, d.id, s.id).ok) out.push(`<circle class="can" cx="${f1(s.x)}" cy="${f1(s.y)}" r="15"/>`);
      }
      if (d.cand) {
        const s = this.socks.get(d.cand.sid);
        out.push(`<circle class="cand ${d.cand.ok ? "ok" : "bad"}" cx="${f1(s.x)}" cy="${f1(s.y)}" r="19"/>`);
      }
    }
    this.svg.innerHTML = out.join("");
    this.svg.classList.toggle("is-drag", !!this.drag?.moved);
    return res;
  }

  itemSVG(it, res) {
    const t = E.typeOf(it), b = E.box(it);
    const on = res.powered.has(it.id);
    const out = [], top = [];
    const tr = `translate(${f1(b.x0)} ${f1(b.y0)})`;
    const dev = !!t.dev;
    out.push(`<g class="it3 ${it.kind}${on ? " on" : ""}${dev ? " dev" : ""}" data-item="${it.id}">`);
    if (dev && on) out.push(`<ellipse class="halo" cx="${f1(it.x)}" cy="${f1(b.y0 + b.h - 4)}" rx="${b.w * 0.55}" ry="${b.h * 0.16}"/>`);
    if (t.img) {
      out.push(`<image href="${imgOf(it)}" x="${f1(b.x0)}" y="${f1(b.y0)}" width="${b.w}" height="${b.h}" filter="url(#soft)"/>`);
      if (it.kind === "fan" && on) {
        const cx = it.x, cy = b.y0 + b.w * 0.5, r = b.w * 0.49;
        out.push(`<clipPath id="fc-${it.id}"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r * 0.9)}"/></clipPath>
          <g clip-path="url(#fc-${it.id})"><image class="spin" href="${imgOf(it)}" x="${f1(b.x0)}" y="${f1(b.y0)}" width="${b.w}" height="${b.h}" style="transform-origin:${f1(cx)}px ${f1(cy)}px"/></g>
          <circle class="blur" cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r * 0.78)}"/>`);
      }
      if (it.kind === "cooker" && on) out.push(`<g class="steam big" transform="translate(${f1(it.x)} ${f1(b.y0 + 8)})"><circle cx="-8" cy="0" r="6"/><circle cx="4" cy="-3" r="7"/><circle cx="12" cy="1" r="5"/></g><rect class="disp" x="${f1(b.x0 + b.w * 0.43)}" y="${f1(b.y0 + b.h * 0.54)}" width="${f1(b.w * 0.15)}" height="${f1(b.h * 0.08)}" rx="1.5"/>`);
    } else {
      out.push(`<g transform="${tr}" filter="url(#soft)">${ART[t.svg](b.w, b.h, it.color, on)}</g>`);
    }
    // Lỗ cắm vẽ thêm (nguồn vector), dấu lỗ hỏng
    if (t.src) for (const s of E.socketsOf(it)) out.push(ART.socketSVG(s.x, s.y, t.kind === "battery" ? 20 : 24));
    for (const s of E.socketsOf(it))
      if (s.broken) out.push(`<g class="broken" transform="translate(${f1(s.x)} ${f1(s.y)})"><path d="M-12 -10 L12 10 M12 -10 L-12 10"/><text y="22">hỏng</text></g>`);
    // Đèn báo + công tắc trên ổ
    if (t.strip) {
      const tripped = res.tripped.has(it.id);
      const [u, v] = t.led;
      out.push(`<circle class="led ${tripped ? "trip" : on ? "lit" : ""}" cx="${f1(b.x0 + u * b.w)}" cy="${f1(b.y0 + v * b.h)}" r="3.4"/>`);
      if (it.sw === false && t.sw) {
        const swOn = !!this.st.sw[it.id];
        const sx = b.x0 + t.sw[0] * b.w, sy = b.y0 + t.sw[1] * b.h;
        top.push(`<g class="switch${swOn ? " on" : ""}" data-sw="${it.id}" transform="translate(${f1(sx)} ${f1(sy)})">
          <rect x="-16" y="-12" width="32" height="24" fill="transparent"/>
          <rect x="-11" y="-7" width="22" height="14" rx="4" fill="#2b3446" stroke="${OL}" stroke-width="2"/>
          <rect x="${swOn ? 0 : -10}" y="-6" width="10" height="12" rx="3" fill="${swOn ? "#34d399" : "#ef4444"}"/>
          <text y="-10" class="sw-lbl">${swOn ? "BẬT" : "TẮT"}</text></g>`);
      }
    }
    // Nhãn công suất
    if (dev) {
      top.push(`<g class="badge w" transform="translate(${f1(b.x0 + b.w - 6)} ${f1(b.y0 + 8)})"><rect x="-18" y="-8" width="36" height="15" rx="7.5"/><text y="3.2">${wTxt(E.wattOf(it))}</text></g>`);
    } else {
      const cap = E.capOf(it), load = res.load.get(it.id) || 0;
      const tripped = res.tripped.has(it.id);
      const lvl = tripped ? "trip" : load > cap * 0.85 ? "hi" : load > 0 ? "ok" : "";
      const txt = load > 0 || tripped ? `${wTxt(load)} / ${wTxt(cap)}` : `≤ ${wTxt(cap)}`;
      const y = t.src && b.y0 + b.h + 14 < E.BH ? b.y0 + b.h + 11 : b.y0 - 7;
      const wBadge = Math.max(50, txt.length * 5.6 + 10);
      top.push(`<g class="badge cap ${lvl}" transform="translate(${f1(it.x)} ${f1(y)})"><rect x="${-wBadge / 2}" y="-8" width="${wBadge}" height="15" rx="7.5"/><text y="3.2">${cap === Infinity ? "∞" : txt}</text></g>`);
    }
    out.push(`</g>`);
    return { body: out.join(""), top: top.join("") };
  }
}

// vũng nước hình giọt loang
function blob(x, y, r) {
  const n = 9, pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, k = r * (0.92 + 0.12 * Math.sin(i * 2.3 + x * 0.05));
    pts.push([x + Math.cos(a) * k * 1.08, y + Math.sin(a) * k * 0.92]);
  }
  let d = `M${f1((pts[0][0] + pts[n - 1][0]) / 2)} ${f1((pts[0][1] + pts[n - 1][1]) / 2)}`;
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    d += ` Q${f1(p[0])} ${f1(p[1])} ${f1((p[0] + q[0]) / 2)} ${f1((p[1] + q[1]) / 2)}`;
  }
  return d + "Z";
}
void esc;
