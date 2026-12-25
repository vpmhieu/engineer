// =====================================================================
//  Bảng mạch SVG: kéo thả linh kiện, nối dây, hiển thị dòng điện
// =====================================================================
import { GATES } from "./levels.js?v=__V__";

export const W = 1000;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function wrap(text, max) {
  const words = String(text).split(" ");
  const lines = [""];
  for (const w of words) {
    const cur = lines[lines.length - 1];
    if ((cur + " " + w).trim().length > max && cur) lines.push(w);
    else lines[lines.length - 1] = (cur + " " + w).trim();
  }
  if (lines.length > 2) {
    lines[1] = lines.slice(1).join(" ");
    lines.length = 2;
    if (lines[1].length > max) lines[1] = lines[1].slice(0, max - 1) + "…";
  }
  return lines;
}

export class Board {
  constructor(svg, { onChange, onToggleInput, onSelect }) {
    this.svg = svg;
    this.onChange = onChange || (() => {});
    this.onToggleInput = onToggleInput || (() => {});
    this.onSelect = onSelect || (() => {});
    this.level = null;
    this.data = { gates: [], wires: [] };
    this.vals = null;
    this.manual = false;
    this.locked = false;
    this.selected = null;
    this.pending = null;
    this.drag = null;
    this.hoverWire = -1;
    this.undoStack = [];
    this.badOutputs = new Set();
    this.setCompact(false);
    svg.addEventListener("pointerdown", (e) => this.down(e));
    svg.addEventListener("pointermove", (e) => this.move(e));
    svg.addEventListener("pointerup", (e) => this.up(e));
    svg.addEventListener("pointercancel", () => {
      this.drag = null;
      this.render();
    });
    // Ctrl/⌘ + lăn chuột (hoặc pinch trên trackpad) để zoom theo vị trí con trỏ
    svg.addEventListener(
      "wheel",
      (e) => {
        if (!(e.ctrlKey || e.metaKey)) return;
        e.preventDefault();
        this.setZoom(this.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1), { x: e.clientX, y: e.clientY });
      },
      { passive: false }
    );
    svg.addEventListener("pointerleave", () => {
      if (this.hoverWire !== -1 && !this.drag) {
        this.hoverWire = -1;
        this.render();
      }
    });
  }

  /** compact: màn hình hẹp (điện thoại) → linh kiện to hơn, chỉ hiện icon + mã */
  setCompact(c) {
    this.compact = !!c;
    this.svg.classList.toggle("compact", this.compact);
    Object.assign(this, c ? { CW: 132, CH: 92, GW: 132, GH: 92, PR: 12, HR: 34, PO: 16 } : { CW: 184, CH: 56, GW: 108, GH: 64, PR: 7, HR: 16, PO: 9 });
    if (this.level) {
      this.layout();
      this.data.gates.forEach((g) => this.clampGate(g));
      this.render();
    }
    this.setZoom(this.zoom || 1);
  }

  /** Thu phóng bảng mạch.
   *  - zoom < 100%: khung giữ nguyên, nguồn/thiết bị vẫn ở sát 2 mép, khoảng cách giãn ra
   *    (linh kiện trông nhỏ lại, giữa các khối rộng hơn để dễ nhìn dây)
   *  - zoom > 100%: phóng to cả bảng, cuộn/kéo để di chuyển
   *  anchor: điểm (clientX/Y) giữ cố định khi phóng to */
  setZoom(z, anchor) {
    const sc = this.svg.parentElement;
    z = Math.max(0.5, Math.min(2.5, Math.round(z * 100) / 100));
    const oldMag = Math.max(this.zoom || 1, 1);
    const mag = Math.max(z, 1);
    const r = sc.getBoundingClientRect();
    const ax = anchor ? anchor.x - r.left : sc.clientWidth / 2;
    const ay = anchor ? anchor.y - r.top : sc.clientHeight / 2;
    const cx = (sc.scrollLeft + ax) / oldMag;
    const cy = (sc.scrollTop + ay) / oldMag;
    this.zoom = z;
    const S = 1 / Math.min(z, 1);
    if (S !== this.S) {
      this.S = S;
      if (this.level) {
        this.layout();
        this.data.gates.forEach((g) => this.clampGate(g)); // phóng to lại → không đè lên cột nguồn
        this.render();
      }
    }
    this.svg.style.width = mag * 100 + "%";
    this.svg.style.minWidth = this.compact ? "0" : 760 * z + "px";
    sc.scrollLeft = cx * mag - ax;
    sc.scrollTop = cy * mag - ay;
    sc.classList.toggle("pannable", z > 1);
    if (this.onZoom) this.onZoom(z);
  }

  load(level, data) {
    this.level = level;
    this.data = data;
    this.vals = null;
    this.selected = null;
    this.pending = null;
    this.undoStack = [];
    this.layout();
    this.data.gates.forEach((g) => this.clampGate(g));
    this.render();
  }

  layout() {
    const L = this.level;
    const n = Math.max(L.inputs.length, L.outputs.length);
    this.S = this.S || 1;
    this.H0 = this.compact ? Math.max(1000, 60 + n * (this.CH + 28)) : Math.max(540, 60 + n * 76);
    this.H = this.H0 * this.S;
    this.Wc = W * this.S;
    this.svg.setAttribute("viewBox", `0 0 ${this.Wc} ${this.H}`);
    const place = (arr) => {
      const gap = (this.H - 40) / arr.length;
      return arr.map((_, k) => 20 + gap * (k + 0.5));
    };
    this.inY = place(L.inputs);
    this.outY = place(L.outputs);
  }

  // ───────── Tọa độ ─────────
  portPos(node, dir, port) {
    if (node.startsWith("in:")) {
      const k = this.level.inputs.findIndex((i) => "in:" + i.id === node);
      return { x: 12 + this.CW + this.PO, y: this.inY[k] };
    }
    if (node.startsWith("out:")) {
      const k = this.level.outputs.findIndex((o) => "out:" + o.id === node);
      return { x: this.Wc - 12 - this.CW - this.PO, y: this.outY[k] };
    }
    const g = this.gate(node);
    if (!g) return { x: 0, y: 0 };
    if (dir === "out") return { x: g.x * this.S + this.GW + this.PO, y: g.y * this.S + this.GH / 2 };
    const ins = GATES[g.type].ins;
    const off = Math.round(this.GH * 0.29);
    return { x: g.x * this.S - this.PO, y: ins === 1 ? g.y * this.S + this.GH / 2 : g.y * this.S + (port === 0 ? off : this.GH - off) };
  }
  gate(id) {
    return this.data.gates.find((g) => g.id === id);
  }
  pt(e) {
    const p = this.svg.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    return p.matrixTransform(this.svg.getScreenCTM().inverse());
  }
  // Giới hạn tính theo vị trí THỰC trên bảng (đã nhân S): khi thu nhỏ, khoảng trống
  // cạnh cột nguồn/thiết bị giữ nguyên vài px chứ không giãn ra theo bảng.
  clampGate(g) {
    const S = this.S || 1,
      r = (v) => Math.round(v * 10) / 10;
    g.x = r(Math.max((this.CW + 40) / S, Math.min(W - (this.CW + 40 + this.GW) / S, g.x)));
    g.y = r(Math.max(8 / S, Math.min(this.H0 - (this.GH + 8) / S, g.y)));
  }

  // ───────── Thay đổi dữ liệu ─────────
  snapshot() {
    this.undoStack.push(JSON.stringify(this.data));
    if (this.undoStack.length > 80) this.undoStack.shift();
  }
  undo() {
    const s = this.undoStack.pop();
    if (!s) return false;
    const d = JSON.parse(s);
    this.data.gates = d.gates;
    this.data.wires = d.wires;
    this.selected = null;
    this.render();
    this.onChange();
    return true;
  }
  nextId() {
    let k = 1;
    const ids = new Set(this.data.gates.map((g) => g.id));
    while (ids.has("g" + k)) k++;
    return "g" + k;
  }
  addGate(type, x, y) {
    this.snapshot();
    const g = { id: this.nextId(), type, x: (x - this.GW / 2) / this.S, y: (y - this.GH / 2) / this.S };
    if (x == null) {
      const spot = this.freeSpot();
      g.x = spot.x;
      g.y = spot.y;
    }
    this.clampGate(g);
    this.data.gates.push(g);
    this.selected = g.id;
    this.render();
    this.onChange();
    return g;
  }
  freeSpot() {
    const x0 = (this.CW + 70) / this.S,
      x1 = W - (this.CW + 70 + this.GW) / this.S;
    for (let x = x0; x <= x1; x += this.GW + 36)
      for (let y = 20; y <= this.H0 - this.GH - 20; y += this.GH + 26) {
        const hit = this.data.gates.some((g) => Math.abs(g.x - x) < this.GW + 10 && Math.abs(g.y - y) < this.GH + 10);
        if (!hit) return { x, y };
      }
    return { x: W / 2 - this.GW / 2 + Math.random() * 60, y: this.H0 / 2 - this.GH / 2 + Math.random() * 60 };
  }
  removeGate(id) {
    this.snapshot();
    this.data.gates = this.data.gates.filter((g) => g.id !== id);
    this.data.wires = this.data.wires.filter((w) => w.from !== id && w.to !== id);
    if (this.selected === id) this.selected = null;
    this.render();
    this.onChange();
  }
  removeWire(idx) {
    this.snapshot();
    this.data.wires.splice(idx, 1);
    this.hoverWire = -1;
    this.render();
    this.onChange();
  }
  clear() {
    if (!this.data.gates.length && !this.data.wires.length) return;
    this.snapshot();
    this.data.gates = [];
    this.data.wires = [];
    this.selected = null;
    this.render();
    this.onChange();
  }
  connect(a, b) {
    // a, b: {node, dir, port}
    if (a.dir === b.dir) return false;
    const src = a.dir === "out" ? a : b;
    const dst = a.dir === "out" ? b : a;
    this.snapshot();
    this.data.wires = this.data.wires.filter((w) => !(w.to === dst.node && w.port === dst.port));
    this.data.wires.push({ from: src.node, to: dst.node, port: dst.port });
    this.render();
    this.onChange();
    return true;
  }

  // ───────── Sự kiện ─────────
  down(e) {
    if (e.button > 0) return;
    const t = e.target.closest("[data-kind]");
    const p = this.pt(e);
    this.downPt = p;
    this.moved = false;
    this.drag = null;
    if (!t) {
      if (this.selected || this.pending) {
        this.selected = null;
        this.pending = null;
        this.render();
      }
      // kéo vùng trống để di chuyển khi bảng lớn hơn khung nhìn
      const sc = this.svg.parentElement;
      if (sc.scrollWidth > sc.clientWidth + 1 || sc.scrollHeight > sc.clientHeight + 1) {
        this.drag = { type: "pan", sx: e.clientX, sy: e.clientY, sl: sc.scrollLeft, st: sc.scrollTop };
        try {
          this.svg.setPointerCapture(e.pointerId);
        } catch (_) {}
        e.preventDefault();
      }
      return;
    }
    const k = t.dataset.kind;
    if (k === "input" && this.manual && !this.locked) {
      this.onToggleInput(t.dataset.id);
      return;
    }
    if (this.locked) return;
    if (k === "port") {
      this.drag = { type: "wire", port: { node: t.dataset.node, dir: t.dataset.dir, port: +t.dataset.port } };
      this.tempTo = p;
    } else if (k === "gate") {
      const g = this.gate(t.dataset.node);
      if (!g) return;
      this.drag = { type: "move", g, ox: p.x - g.x * this.S, oy: p.y - g.y * this.S, before: JSON.stringify(this.data) };
      this.selected = g.id;
      this.onSelect(g);
      this.render();
    } else if (k === "del") {
      this.removeGate(t.dataset.node);
      return;
    } else if (k === "wire") {
      this.drag = { type: "wire-click", idx: +t.dataset.idx };
    }
    if (this.drag) {
      try {
        this.svg.setPointerCapture(e.pointerId);
      } catch (_) {}
      e.preventDefault();
    }
  }
  move(e) {
    if (this.drag && this.drag.type === "pan") {
      const sc = this.svg.parentElement;
      sc.scrollLeft = this.drag.sl - (e.clientX - this.drag.sx);
      sc.scrollTop = this.drag.st - (e.clientY - this.drag.sy);
      return;
    }
    const p = this.pt(e);
    if (!this.drag) {
      const t = e.target.closest && e.target.closest('[data-kind="wire"]');
      const hw = t && !this.locked ? +t.dataset.idx : -1;
      if (hw !== this.hoverWire) {
        this.hoverWire = hw;
        this.render();
      }
      return;
    }
    if (Math.hypot(p.x - this.downPt.x, p.y - this.downPt.y) > 5) this.moved = true;
    if (this.drag.type === "move") {
      const g = this.drag.g;
      g.x = (p.x - this.drag.ox) / this.S;
      g.y = (p.y - this.drag.oy) / this.S;
      this.clampGate(g);
      this.render();
    } else if (this.drag.type === "wire") {
      this.tempTo = p;
      this.renderTemp();
    }
  }
  up(e) {
    const d = this.drag;
    this.drag = null;
    if (!d) return;
    if (d.type === "wire") {
      if (this.moved) {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const t = el && el.closest('[data-kind="port"]');
        if (t) this.connect(d.port, { node: t.dataset.node, dir: t.dataset.dir, port: +t.dataset.port });
        this.pending = null;
      } else {
        // chạm-chạm: chọn cổng thứ nhất rồi chạm cổng thứ hai
        const pd = this.pending;
        if (pd && pd.dir !== d.port.dir) {
          this.connect(pd, d.port);
          this.pending = null;
        } else if (pd && pd.node === d.port.node && pd.port === d.port.port && pd.dir === d.port.dir) this.pending = null;
        else this.pending = d.port;
      }
      this.render();
    } else if (d.type === "move") {
      if (this.moved) {
        this.undoStack.push(d.before);
        this.onChange();
      }
    } else if (d.type === "wire-click") {
      if (!this.moved) this.removeWire(d.idx);
    }
  }

  // ───────── Vẽ ─────────
  live(id) {
    return this.vals ? this.vals[id] | 0 : null;
  }
  wirePath(a, b) {
    const dx = Math.max(50, Math.abs(b.x - a.x) * 0.5);
    if (b.x < a.x + 20) {
      // dây hồi tiếp: vòng ra ngoài
      const dy = (a.y + b.y) / 2;
      const lift = Math.max(60, Math.abs(b.y - a.y) * 0.3);
      const my = dy < this.H / 2 ? Math.min(a.y, b.y) - lift : Math.max(a.y, b.y) + lift;
      return `M${a.x},${a.y} C${a.x + 90},${a.y} ${a.x + 90},${my} ${(a.x + b.x) / 2},${my} S${b.x - 90},${b.y} ${b.x},${b.y}`;
    }
    return `M${a.x},${a.y} C${a.x + dx},${a.y} ${b.x - dx},${b.y} ${b.x},${b.y}`;
  }
  renderTemp() {
    const el = this.svg.querySelector("#temp-wire");
    if (!el || !this.drag || this.drag.type !== "wire") return;
    const pp = this.drag.port;
    const a = this.portPos(pp.node, pp.dir, pp.port);
    const b = this.tempTo;
    el.setAttribute("d", pp.dir === "out" ? this.wirePath(a, b) : this.wirePath(b, a));
    el.style.display = "";
  }

  render() {
    if (!this.level) return;
    const L = this.level;
    const parts = [];
    parts.push(`<defs>
      <pattern id="grid-s" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="rgba(120,170,255,.07)" stroke-width="1"/></pattern>
      <pattern id="grid-l" width="100" height="100" patternUnits="userSpaceOnUse"><rect width="100" height="100" fill="url(#grid-s)"/><path d="M100 0H0V100" fill="none" stroke="rgba(120,170,255,.14)" stroke-width="1"/></pattern>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>`);
    parts.push(`<rect x="0" y="0" width="${this.Wc}" height="${this.H}" fill="url(#grid-l)"/>`);
    parts.push(`<rect x="${this.CW + 30}" y="4" width="${this.Wc - 2 * this.CW - 60}" height="${this.H - 8}" rx="14" fill="none" stroke="rgba(255,210,63,.10)" stroke-dasharray="6 8"/>`);

    // Dây
    parts.push(`<g class="wires">`);
    this.data.wires.forEach((w, idx) => {
      const a = this.portPos(w.from, "out", 0);
      const b = this.portPos(w.to, "in", w.port);
      const d = this.wirePath(a, b);
      const lv = this.live(w.from);
      const cls = `wire ${lv === 1 ? "on" : lv === 0 ? "off" : ""} ${this.hoverWire === idx ? "hover" : ""}`;
      parts.push(`<path class="${cls}" d="${d}"/>`);
      if (lv === 1) parts.push(`<path class="wire-flow" d="${d}"/>`);
      parts.push(`<path class="wire-hit" data-kind="wire" data-idx="${idx}" d="${d}"><title>Bấm để xóa dây</title></path>`);
    });
    parts.push(`</g>`);
    parts.push(`<path id="temp-wire" class="wire temp" d="" style="display:none"/>`);

    // Đầu vào
    L.inputs.forEach((inp, k) => {
      const y = this.inY[k];
      const id = "in:" + inp.id;
      const lv = this.live(id);
      const on = lv === 1;
      const lines = wrap(inp.name, 19);
      const clickable = this.manual && inp.const == null;
      const top = y - this.CH / 2;
      const body = this.compact
        ? `<text x="${12 + this.CW / 2}" y="${y - 2}" class="emoji big" text-anchor="middle">${inp.icon}</text>
        <text x="${12 + this.CW / 2}" y="${y + 34}" class="idb big" text-anchor="middle">${inp.id}${lv != null ? (on ? " ●" : " ○") : ""}</text>`
        : `<text x="34" y="${y + 7}" class="emoji" text-anchor="middle">${inp.icon}</text>
        <text x="58" y="${y - (lines.length > 1 ? 9 : 2)}" class="nm">${esc(lines[0])}</text>
        ${lines[1] ? `<text x="58" y="${y + 5}" class="nm">${esc(lines[1])}</text>` : ""}
        <text x="58" y="${y + (lines.length > 1 ? 20 : 15)}" class="tag"><tspan class="idb">${inp.id}</tspan>${lv != null ? ` · ${esc(on ? inp.on : inp.off)}` : inp.const != null ? " · luôn có" : ""}</text>
        ${clickable ? `<text x="${12 + this.CW - 12}" y="${top + 15}" class="tap" text-anchor="end">bấm</text>` : ""}`;
      parts.push(`<g class="io in ${on ? "on" : ""} ${clickable ? "clickable" : ""}" ${clickable ? `data-kind="input" data-id="${inp.id}"` : ""}>
        <rect x="12" y="${top}" width="${this.CW}" height="${this.CH}" rx="12" class="card"/>
        <title>${esc(inp.name)}</title>${body}
      </g>`);
      parts.push(this.portSvg(id, "out", 0, on ? 1 : lv));
    });

    // Đầu ra
    L.outputs.forEach((o, k) => {
      const y = this.outY[k];
      const id = "out:" + o.id;
      const lv = this.live(id);
      const on = lv === 1;
      const x0 = this.Wc - 12 - this.CW;
      const lines = wrap(o.name, 19);
      const bad = this.badOutputs && this.badOutputs.has(o.id);
      const body = this.compact
        ? `<text x="${x0 + this.CW / 2}" y="${y - 2}" class="emoji big ${on ? "lit" : "dim"}" text-anchor="middle" ${on ? 'filter="url(#glow)"' : ""}>${o.icon}</text>
        <text x="${x0 + this.CW / 2}" y="${y + 34}" class="idb big" text-anchor="middle">${o.id}</text>`
        : `<text x="${x0 + 26}" y="${y + 7}" class="emoji ${on ? "lit" : "dim"}" text-anchor="middle" ${on ? 'filter="url(#glow)"' : ""}>${o.icon}</text>
        <text x="${x0 + 50}" y="${y - (lines.length > 1 ? 9 : 2)}" class="nm">${esc(lines[0])}</text>
        ${lines[1] ? `<text x="${x0 + 50}" y="${y + 5}" class="nm">${esc(lines[1])}</text>` : ""}
        <text x="${x0 + 50}" y="${y + (lines.length > 1 ? 20 : 15)}" class="tag"><tspan class="idb">${o.id}</tspan>${lv != null ? ` · ${esc(on ? o.on : o.off)}` : ""}</text>`;
      parts.push(`<g class="io out ${on ? "on" : ""} ${bad ? "bad" : ""}">
        <rect x="${x0}" y="${y - this.CH / 2}" width="${this.CW}" height="${this.CH}" rx="12" class="card"/>
        <title>${esc(o.name)}</title>${body}
      </g>`);
      parts.push(this.portSvg(id, "in", 0, lv));
    });

    // Linh kiện
    for (const g of this.data.gates) {
      const def = GATES[g.type];
      const gx = g.x * this.S,
        gy = g.y * this.S;
      const lv = this.live(g.id);
      const sel = this.selected === g.id;
      const inner = this.compact
        ? `<text x="${gx + this.GW / 2 + 3}" y="${gy + 40}" class="emoji big" text-anchor="middle">${def.icon}</text>
        <text x="${gx + this.GW / 2 + 3}" y="${gy + 76}" class="gt big" text-anchor="middle">${g.type}</text>`
        : `<text x="${gx + 26}" y="${gy + 28}" class="emoji sm" text-anchor="middle">${def.icon}</text>
        <text x="${gx + 44}" y="${gy + 27}" class="gt">${g.type}</text>
        <text x="${gx + this.GW / 2 + 2}" y="${gy + 49}" class="gl" text-anchor="middle">${esc(def.label)}</text>`;
      parts.push(`<g class="gate ${sel ? "sel" : ""} ${lv === 1 ? "on" : ""}" data-kind="gate" data-node="${g.id}">
        <rect x="${gx}" y="${gy}" width="${this.GW}" height="${this.GH}" rx="12" class="gbody" style="--gc:${def.color}"/>
        <rect x="${gx}" y="${gy}" width="${this.compact ? 10 : 6}" height="${this.GH}" rx="3" fill="${def.color}"/>
        ${inner}
      </g>`);
      for (let p = 0; p < def.ins; p++) {
        const s = this.data.wires.find((w) => w.to === g.id && w.port === p);
        parts.push(this.portSvg(g.id, "in", p, s ? this.live(s.from) : this.vals ? 0 : null));
      }
      parts.push(this.portSvg(g.id, "out", 0, lv));
      if (sel && !this.locked)
        parts.push(`<g class="del ${this.compact ? "big" : ""}" data-kind="del" data-node="${g.id}"><circle cx="${gx + this.GW}" cy="${gy}" r="${this.compact ? 26 : 11}"/><text x="${gx + this.GW}" y="${gy + (this.compact ? 10 : 4.5)}" text-anchor="middle">✕</text></g>`);
    }
    this.svg.innerHTML = parts.join("");
    if (this.drag && this.drag.type === "wire") this.renderTemp();
  }

  portSvg(node, dir, port, lv) {
    const p = this.portPos(node, dir, port);
    const pend = this.pending && this.pending.node === node && this.pending.dir === dir && this.pending.port === port;
    const canTarget = this.pending && this.pending.dir !== dir;
    return `<g class="port ${dir} ${lv === 1 ? "on" : ""} ${pend ? "pending" : ""} ${canTarget ? "target" : ""}" data-kind="port" data-node="${node}" data-dir="${dir}" data-port="${port}">
      <circle cx="${p.x}" cy="${p.y}" r="${this.HR}" class="hit"/>
      <circle cx="${p.x}" cy="${p.y}" r="${this.PR}" class="dot"/>
    </g>`;
  }
}
