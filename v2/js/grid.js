// =====================================================================
//  Kỹ sư điện bất đắc dĩ 2 — bảng mạch dạng lưới (SVG) + thao tác
// =====================================================================
import { CS, PARTS, CAT_R, geo, tileAt, K, nodeCell, nodeMap, kindOf, partOf, normalizePts, checkPath, canPlace, connectCheck, analyze, planMove } from "./engine.js?v=__V__";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ctr = (c) => c * CS + CS / 2;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Grid {
  constructor(svg, scroller) {
    this.svg = svg;
    this.sc = scroller;
    this.zoom = 1;
    this.mode = { k: "idle" };
    this.sel = null;
    this.hover = null;
    this.drag = null;
    this.undoStack = [];
    this.locked = false;
    this.manual = false;
    this.vals = null;
    this.wireVals = null;
    this.bad = new Set();
    this.onChange = () => {};
    this.onBoom = () => {};
    this.onToast = () => {};
    this.onInput = () => {};
    this.onMode = () => {};
    this.bind();
  }

  // ───────── Nạp màn ─────────
  load(L, board) {
    this.L = L;
    this.board = board;
    this.g = geo(L);
    this.mode = { k: "idle" };
    this.sel = null;
    this.undoStack = [];
    this.vals = this.wireVals = null;
    this.bad = new Set();
    this.svg.setAttribute("viewBox", `0 0 ${this.g.cols * CS} ${this.g.rows * CS}`);
    this.fit();
    this.render();
    this.onMode(this.mode);
  }

  fit() {
    const w = (this.sc.clientWidth || 800) - 4;
    this.setZoom(Math.max(0.5, Math.min(1.3, w / (this.g.cols * CS))));
  }
  setZoom(z) {
    this.zoom = Math.max(0.45, Math.min(2.2, z));
    this.svg.style.width = this.g.cols * CS * this.zoom + "px";
    this.svg.style.height = this.g.rows * CS * this.zoom + "px";
  }

  // ───────── Trạng thái ─────────
  snapshot() {
    this.undoStack.push(JSON.stringify(this.board));
    if (this.undoStack.length > 80) this.undoStack.shift();
  }
  undo() {
    const s = this.undoStack.pop();
    if (!s) return false;
    const b = JSON.parse(s);
    this.board.parts = b.parts;
    this.board.wires = b.wires;
    this.cancel(false);
    this.render();
    this.onChange("undo");
    return true;
  }
  setMode(m) {
    this.mode = m;
    this.onMode(m);
    this.render();
  }
  cancel(render = true) {
    this.mode = { k: "idle" };
    this.onMode(this.mode);
    if (render) this.render();
  }
  setPlace(type) {
    if (this.mode.k === "place" && this.mode.type === type) return this.cancel();
    this.sel = null;
    this.setMode({ k: "place", type });
  }
  setManual(on) {
    this.manual = on;
    this.cancel(false);
    this.sel = null;
    if (!on) this.vals = this.wireVals = null;
    this.render();
  }
  setSignals(vals, wireVals) {
    this.vals = vals;
    this.wireVals = wireVals;
    this.render();
  }
  setBad(ids) {
    this.bad = new Set(ids || []);
    this.render();
  }

  nextId(prefix, list) {
    let n = 1;
    const ids = new Set(list.map((x) => x.id));
    while (ids.has(prefix + n)) n++;
    return prefix + n;
  }

  // ───────── Thao tác ─────────
  startWire(id) {
    const c = nodeCell(this.L, this.board, id);
    this.sel = kindOf(id) === "part" ? id : null;
    this.setMode({ k: "wire", from: id, pts: [c] });
  }
  snap(last, cell) {
    const dc = cell[0] - last[0], dr = cell[1] - last[1];
    if (!dc || !dr) return cell;
    return Math.abs(dc) >= Math.abs(dr) ? [cell[0], last[1]] : [last[0], cell[1]];
  }
  addBend(cell) {
    const pts = this.mode.pts;
    const last = pts[pts.length - 1];
    const p = this.snap(last, cell);
    if (p[0] === last[0] && p[1] === last[1]) {
      if (pts.length > 1) {
        pts.pop();
        this.renderDraft();
      }
      return;
    }
    const cand = normalizePts([...pts, p]);
    const ck = checkPath(this.L, this.board, cand, { openEnd: true });
    if (!ck.ok) {
      this.onToast(ck.reason);
      this.flash(ck.cell);
      return;
    }
    this.mode.pts = cand;
    this.renderDraft();
  }
  routeTo(to) {
    const pts = this.mode.pts;
    const last = pts[pts.length - 1];
    const tc = nodeCell(this.L, this.board, to);
    const cands = last[0] === tc[0] || last[1] === tc[1] ? [[...pts, tc]] : [[...pts, [tc[0], last[1]], tc], [...pts, [last[0], tc[1]], tc]];
    let first = null;
    for (const c of cands) {
      const n = normalizePts(c);
      const ck = checkPath(this.L, this.board, n);
      if (ck.ok) return { pts: n };
      first = first || ck;
    }
    return { err: first };
  }
  finishWire(to) {
    const from = this.mode.from;
    const cc = connectCheck(this.L, this.board, from, to);
    if (!cc.ok) return this.onToast(cc.reason);
    const r = this.routeTo(to);
    if (r.err) {
      this.onToast(r.err.reason + " Thử đặt tiếp điểm để đi vòng.");
      this.flash(r.err.cell);
      return;
    }
    this.snapshot();
    const w = { id: this.nextId("w", this.board.wires), from, to, pts: r.pts };
    this.mode = { k: "idle" };
    this.sel = null;
    this.onMode(this.mode);
    if (cc.boom) {
      this.board.wires.push(w);
      this.boom(cc.boom, [...cc.remove, w.id], cc.why);
      return;
    }
    this.board.wires.push(w);
    this.render();
    this.onChange("wire");
  }
  async boom(nodeId, wireIds, why) {
    this.locked = true;
    const cell = nodeCell(this.L, this.board, nodeId);
    this.render();
    for (const id of wireIds) this.svg.querySelector(`.w[data-w="${id}"]`)?.classList.add("doom");
    this.svg.querySelector(`[data-node="${CSS.escape(nodeId)}"]`)?.classList.add("overheat");
    await sleep(550);
    this.fx(
      `<g class="boom" transform="translate(${ctr(cell[0])},${ctr(cell[1])})">
        <circle class="b-ring" r="10"/><circle class="b-core" r="8"/>
        <text class="b-smoke s1" y="-4">💨</text><text class="b-smoke s2" y="-4">💨</text><text class="b-smoke s3" y="-4">🔥</text>
        <text class="b-txt" y="-26">BÓC!</text>
      </g>`
    );
    const n = wireIds.length;
    this.board.wires = this.board.wires.filter((w) => !wireIds.includes(w.id));
    this.locked = false;
    this.render();
    this.onBoom({ node: nodeId, lost: n, why });
    this.onChange("boom");
    setTimeout(() => this.fx(""), 1100);
  }
  placePart(type, cell) {
    const ck = canPlace(this.L, this.board, cell[0], cell[1]);
    if (!ck.ok) {
      this.onToast(ck.reason);
      this.flash(cell);
      return;
    }
    this.snapshot();
    const p = { id: this.nextId("p", this.board.parts), type, c: cell[0], r: cell[1] };
    this.board.parts.push(p);
    this.render();
    this.onChange("place");
  }
  movePart(id, cell, plan = null) {
    const p = partOf(this.board, id);
    if (!p || (p.c === cell[0] && p.r === cell[1])) return;
    plan = plan || planMove(this.L, this.board, id, cell);
    if (!plan.ok) {
      this.onToast(plan.reason);
      this.flash(cell);
      return;
    }
    this.snapshot();
    const lost = plan.wires.filter((x) => x.lost).map((x) => x.w.id);
    const moved = new Map(plan.wires.filter((x) => !x.lost).map((x) => [x.w.id, x.nw]));
    this.board.wires = this.board.wires.filter((w) => !lost.includes(w.id)).map((w) => moved.get(w.id) || w);
    p.c = cell[0];
    p.r = cell[1];
    if (lost.length) this.onToast(`Dây đi lại theo linh kiện, riêng ${lost.length} dây không tìm được đường nên đã gỡ — nối lại nhé.`);
    this.render();
    this.onChange("move");
  }
  planFor(cell) {
    const d = this.drag;
    const k = cell.join(",");
    if (d.planKey !== k) {
      d.planKey = k;
      const p = partOf(this.board, d.id);
      d.plan = p && (p.c !== cell[0] || p.r !== cell[1]) ? planMove(this.L, this.board, d.id, cell) : null;
    }
    return d.plan;
  }
  deletePart(id) {
    this.snapshot();
    this.board.parts = this.board.parts.filter((p) => p.id !== id);
    this.board.wires = this.board.wires.filter((w) => w.from !== id && w.to !== id);
    if (this.sel === id) this.sel = null;
    if (this.mode.k === "wire" && this.mode.from === id) this.mode = { k: "idle" };
    this.onMode(this.mode);
    this.render();
    this.onChange("delete");
  }
  deleteWire(id) {
    this.snapshot();
    this.board.wires = this.board.wires.filter((w) => w.id !== id);
    this.render();
    this.onChange("unwire");
  }
  deleteSelected() {
    if (this.sel) this.deletePart(this.sel);
  }

  // ───────── Sự kiện ─────────
  cellOf(e) {
    const pt = this.svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(this.svg.getScreenCTM().inverse());
    return [Math.floor(p.x / CS), Math.floor(p.y / CS)];
  }
  bind() {
    const svg = this.svg;
    // chuột giữa: chặn tự cuộn / mở tab của trình duyệt
    this.sc.addEventListener("mousedown", (e) => e.button === 1 && e.preventDefault());
    this.sc.addEventListener("auxclick", (e) => e.button === 1 && e.preventDefault());
    svg.addEventListener("pointerdown", (e) => {
      if (!this.L || this.locked || e.button > 1) return;
      const n = e.target.closest("[data-node]");
      const mid = e.button === 1;
      if (n && kindOf(n.dataset.node) === "part" && this.mode.k === "idle" && !this.manual && !e.target.closest("[data-del]")) {
        // kéo linh kiện (chuột trái hoặc giữa) — dây tự đi lại theo
        this.drag = { id: n.dataset.node, x: e.clientX, y: e.clientY, moved: false, cell: null, mid };
        svg.setPointerCapture(e.pointerId);
        e.preventDefault();
      } else if (mid) {
        // chuột giữa ở chỗ trống: cuộn bảng
        this.pan = { x: e.clientX, y: e.clientY, sl: this.sc.scrollLeft, st: this.sc.scrollTop };
        svg.setPointerCapture(e.pointerId);
        svg.classList.add("is-pan");
        e.preventDefault();
      }
    });
    svg.addEventListener("pointermove", (e) => {
      if (!this.L) return;
      if (this.pan) {
        this.sc.scrollLeft = this.pan.sl - (e.clientX - this.pan.x);
        this.sc.scrollTop = this.pan.st - (e.clientY - this.pan.y);
        return;
      }
      const cell = this.cellOf(e);
      if (this.drag) {
        if (Math.hypot(e.clientX - this.drag.x, e.clientY - this.drag.y) > 6) this.drag.moved = true;
        this.drag.cell = cell;
        if (this.drag.moved) this.renderDraft();
        return;
      }
      if (!this.hover || this.hover[0] !== cell[0] || this.hover[1] !== cell[1]) {
        this.hover = cell;
        if (this.mode.k !== "idle") this.renderDraft();
      }
    });
    svg.addEventListener("pointercancel", () => {
      this.pan = null;
      this.drag = null;
      svg.classList.remove("is-pan");
      this.renderDraft();
    });
    svg.addEventListener("pointerleave", () => {
      this.hover = null;
      if (this.mode.k !== "idle") this.renderDraft();
    });
    svg.addEventListener("pointerup", (e) => {
      if (this.pan) {
        this.pan = null;
        svg.classList.remove("is-pan");
        return;
      }
      if (!this.drag) return;
      const d = this.drag;
      this.drag = null;
      // chặn cú "click" ngay sau thao tác này (nếu trình duyệt còn phát), rồi tự gỡ cờ
      this.skipClick = true;
      setTimeout(() => (this.skipClick = false), 0);
      if (d.moved && d.cell) this.movePart(d.id, d.cell, d.planKey === d.cell.join(",") ? d.plan : null);
      else if (!d.mid) this.clickNode(d.id);
      this.renderDraft();
    });
    svg.addEventListener("click", (e) => {
      if (this.skipClick) {
        this.skipClick = false;
        return;
      }
      if (!this.L || this.locked) return;
      const n = e.target.closest("[data-node]");
      if (this.manual) {
        if (n && kindOf(n.dataset.node) === "in") this.onInput(n.dataset.node.slice(3));
        return;
      }
      const del = e.target.closest("[data-del]");
      if (del) return this.deletePart(del.dataset.del);
      if (n) return this.clickNode(n.dataset.node);
      const w = e.target.closest("[data-wire]");
      if (w && this.mode.k === "idle") return this.deleteWire(w.dataset.wire);
      this.clickCell(this.cellOf(e));
    });
    svg.addEventListener("contextmenu", (e) => {
      if (this.mode.k !== "idle") {
        e.preventDefault();
        this.cancel();
      }
    });
  }
  clickNode(id) {
    const kind = kindOf(id);
    if (this.mode.k === "place") return this.onToast("Ô này đã có đồ — chọn ô trống.");
    if (this.mode.k === "wire") {
      if (id === this.mode.from) return this.cancel();
      return this.finishWire(id);
    }
    if (kind === "out") return this.onToast("Thiết bị chỉ NHẬN điện. Hãy bắt đầu dây từ công tắc / cảm biến hoặc linh kiện.");
    if (kind === "part" && PARTS[partOf(this.board, id).type].fan === 0) {
      this.sel = this.sel === id ? null : id;
      return this.render();
    }
    this.startWire(id);
  }
  clickCell(cell) {
    if (this.mode.k === "place") return this.placePart(this.mode.type, cell);
    if (this.mode.k === "wire") return this.addBend(cell);
    if (this.sel) {
      this.sel = null;
      this.render();
    }
  }

  flash(cell) {
    if (!cell) return;
    const [c, r] = cell.map(Math.floor);
    this.fx(`<rect class="flash" x="${c * CS + 2}" y="${r * CS + 2}" width="${CS - 4}" height="${CS - 4}" rx="6"/>`);
    setTimeout(() => this.fx(""), 600);
  }
  fx(html) {
    const g = this.svg.querySelector("#g-fx");
    if (g) g.innerHTML = html;
  }

  // Chuột chạy ra cắn đứt dây
  async ratBite(wireId) {
    const w = this.board.wires.find((x) => x.id === wireId);
    const an = analyze(this.L, this.board).wires[wireId];
    const target = an.exposed[Math.floor(an.exposed.length / 2)] || an.exposed[0];
    const tx = ctr(target.c), ty = ctr(target.r);
    const sx = -CS, sy = ty;
    this.fx(`<text class="rat-run" x="0" y="0" style="transform:translate(${sx}px,${sy}px)">🐀</text>`);
    const el = this.svg.querySelector(".rat-run");
    await sleep(30);
    el.style.transition = "transform 1.1s cubic-bezier(.5,0,.3,1)";
    el.style.transform = `translate(${tx}px,${ty}px) scaleX(-1)`;
    await sleep(1150);
    this.svg.querySelector(`.w[data-w="${w.id}"]`)?.classList.add("doom");
    this.svg.querySelector("#g-fx").insertAdjacentHTML("beforeend", `<text class="b-txt bite" x="${tx}" y="${ty - 18}">RẮC!</text>`);
    await sleep(650);
    this.board.wires = this.board.wires.filter((x) => x.id !== wireId);
    this.render();
    this.fx("");
  }

  // ───────── Vẽ ─────────
  render() {
    if (!this.L) return;
    const L = this.L, g = this.g, B = this.board;
    const W = g.cols * CS, H = g.rows * CS;
    const an = analyze(L, B);
    const out = [];
    out.push(`<defs>
      <pattern id="gp" width="${CS}" height="${CS}" patternUnits="userSpaceOnUse"><path d="M ${CS} 0 L 0 0 0 ${CS}" fill="none" stroke="rgba(120,140,200,.10)" stroke-width="1"/></pattern>
      <filter id="glow2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>`);
    out.push(`<rect width="${W}" height="${H}" class="floor"/><rect width="${W}" height="${H}" fill="url(#gp)"/>`);
    // Ô bản đồ
    for (let r = 0; r < g.rows; r++)
      for (let c = 0; c < g.cols; c++) {
        const t = g.tiles[r][c], x = c * CS, y = r * CS;
        if (t === "#") out.push(`<rect class="wall" x="${x}" y="${y}" width="${CS}" height="${CS}"/>`);
        else if (t === "x") {
          const ic = L.deco?.[K(c, r)] || "📦";
          out.push(`<rect class="obst" x="${x + 2}" y="${y + 2}" width="${CS - 4}" height="${CS - 4}" rx="7"/><text class="emo" x="${x + CS / 2}" y="${y + CS / 2 + 6}" font-size="17">${ic}</text>`);
        } else if (t === "~") {
          out.push(`<rect class="water" x="${x}" y="${y}" width="${CS}" height="${CS}"/>`);
          if ((c + r) % 2 === 0) out.push(`<text class="emo dim" x="${x + CS / 2}" y="${y + CS / 2 + 5}" font-size="13">💧</text>`);
        } else if (t === "r") {
          out.push(`<rect class="ratz" x="${x}" y="${y}" width="${CS}" height="${CS}"/>`);
          if ((c * 7 + r * 3) % 5 === 0) out.push(`<text class="emo dim" x="${x + CS / 2}" y="${y + CS / 2 + 5}" font-size="13">🐀</text>`);
        }
      }
    for (const lb of L.labels || []) out.push(`<text class="room" x="${lb.c * CS + 4}" y="${(lb.r + (lb.dy || 0)) * CS + CS - 8}">${esc(lb.t)}</text>`);
    // Vùng mèo canh
    for (const p of B.parts)
      if (p.type === "CAT")
        out.push(`<rect class="guard" x="${(p.c - CAT_R) * CS + 3}" y="${(p.r - CAT_R) * CS + 3}" width="${(2 * CAT_R + 1) * CS - 6}" height="${(2 * CAT_R + 1) * CS - 6}" rx="12"/>`);
    // Dây
    const pathD = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${ctr(p[0])} ${ctr(p[1])}`).join(" ");
    for (const w of B.wires) {
      const a = an.wires[w.id];
      const lit = this.wireVals ? this.wireVals[w.id] : 0;
      const cls = ["w", w.owned ? "own" : "", a.weak ? "weak" : "", a.shorted ? "short" : "", lit ? "lit" : ""].join(" ");
      out.push(`<path class="${cls}" data-w="${w.id}" d="${pathD(w.pts)}"/>`);
      // chiều dòng điện: hạt sáng chạy dọc dây + mũi tên trên từng đoạn (từ nguồn → đích)
      out.push(`<path class="w-flow${lit ? " lit" : ""}" data-w="${w.id}" d="${pathD(w.pts)}"/>`);
      for (let i = 0; i < w.pts.length - 1; i++) {
        const [c0, r0] = w.pts[i], [c1, r1] = w.pts[i + 1];
        const dc = Math.sign(c1 - c0), dr = Math.sign(r1 - r0), n = Math.abs(c1 - c0) + Math.abs(r1 - r0);
        const ang = dc > 0 ? 0 : dc < 0 ? 180 : dr > 0 ? 90 : -90;
        const ks = n <= 3 ? [Math.floor((n - 1) / 2)] : Array.from({ length: Math.ceil((n - 1) / 3) }, (_, j) => 1 + j * 3).filter((k) => k < n);
        for (const k of ks) {
          const x = ctr(c0) + dc * (k + 0.5) * CS, y = ctr(r0) + dr * (k + 0.5) * CS;
          out.push(`<path class="w-arr${lit ? " lit" : ""}" data-w="${w.id}" d="M-3.5 -4.5 L2.5 0 L-3.5 4.5" transform="translate(${x} ${y}) rotate(${ang})"/>`);
        }
      }
      for (let i = 1; i < w.pts.length - 1; i++) out.push(`<circle class="jt${lit ? " lit" : ""}" cx="${ctr(w.pts[i][0])}" cy="${ctr(w.pts[i][1])}" r="4"/>`);
      if (!this.manual && !this.locked) out.push(`<path class="w-hit" data-wire="${w.id}" d="${pathD(w.pts)}"><title>Bấm để gỡ dây (${a.len} ô)</title></path>`);
    }
    // Cảnh báo
    for (const cp of an.couples) {
      const pts = cp.cells.map(([cx, cy]) => [ctr(cx), ctr(cy)]);
      const [x0, y0] = pts[0], [x1, y1] = pts[pts.length - 1];
      out.push(`<line class="emi" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"/><text class="emo warn-ic" x="${(x0 + x1) / 2}" y="${(y0 + y1) / 2 + 5}" font-size="14">⚡</text>`);
    }
    for (const w of B.wires) {
      const a = an.wires[w.id];
      if (a.weak) {
        const mid = w.pts[Math.floor(w.pts.length / 2)];
        out.push(`<g class="badge-weak"><rect x="${ctr(mid[0]) - 22}" y="${ctr(mid[1]) - 22}" width="44" height="15" rx="7"/><text x="${ctr(mid[0])}" y="${ctr(mid[1]) - 11}">📉 ${a.len}/${L.maxLen}</text></g>`);
      }
      for (const x of a.water) out.push(`<text class="emo spark" x="${ctr(x.c)}" y="${ctr(x.r) + 5}" font-size="14">⚡</text>`);
      if (a.exposed.length) {
        const x = a.exposed[0];
        out.push(`<circle class="rat-warn" cx="${ctr(x.c)}" cy="${ctr(x.r)}" r="13"/><text class="emo" x="${ctr(x.c)}" y="${ctr(x.r) + 5}" font-size="13">🐀</text>`);
      }
    }
    // Nguồn, thiết bị, linh kiện
    const v = (id) => (this.vals ? this.vals.get(id) | 0 : null);
    for (const inp of L.inputs) {
      const id = "in:" + inp.id, [c, r] = g.pos[id], on = v(id);
      out.push(`<g class="node in${on ? " on" : ""}${this.manual ? " clickable" : ""}${this.mode.k === "wire" && this.mode.from === id ? " src" : ""}" data-node="${id}">
        <title>${esc(inp.name)} (${inp.id})${this.manual ? " — bấm để bật/tắt" : " — bấm để kéo dây"}</title>
        <rect x="${c * CS + 2}" y="${r * CS + 2}" width="${CS - 4}" height="${CS - 4}" rx="8"/>
        <text class="emo" x="${ctr(c)}" y="${ctr(r) + 4}" font-size="18">${inp.icon}</text>
        <text class="nid" x="${c * CS + CS - 4}" y="${r * CS + CS - 4}">${inp.id}${on != null ? (on ? "●" : "○") : ""}</text></g>`);
    }
    for (const o of L.outputs) {
      const id = "out:" + o.id, [c, r] = g.pos[id], on = v(id);
      out.push(`<g class="node out${on ? " on" : ""}${this.bad.has(o.id) ? " bad" : ""}" data-node="${id}">
        <title>${esc(o.name)} (${o.id})</title>
        <rect x="${c * CS + 2}" y="${r * CS + 2}" width="${CS - 4}" height="${CS - 4}" rx="8"/>
        <text class="emo" x="${ctr(c)}" y="${ctr(r) + 5}" font-size="19" ${on ? 'filter="url(#glow2)"' : ""}>${o.icon}</text>
        <text class="nid" x="${c * CS + CS - 4}" y="${r * CS + CS - 4}">${o.id}</text></g>`);
    }
    for (const p of B.parts) {
      const P = PARTS[p.type], on = v(p.id), x = p.c * CS, y = p.r * CS;
      const sel = this.sel === p.id;
      out.push(`<g class="node part${sel ? " sel" : ""}${on ? " on" : ""}${p.owned ? " own" : ""}${this.mode.k === "wire" && this.mode.from === p.id ? " src" : ""}" data-node="${p.id}" style="--pc:${P.color}">
        <title>${esc(P.name)} (${p.type})${p.owned ? " — đồ cũ, không tính tiền" : ""}\n${esc(P.desc)}</title>
        <rect x="${x + 2}" y="${y + 2}" width="${CS - 4}" height="${CS - 4}" rx="8"/>
        <text class="emo" x="${x + CS / 2}" y="${y + CS / 2 + 2}" font-size="15">${P.icon}</text>
        <text class="ptype" x="${x + CS / 2}" y="${y + CS - 5}">${p.type === "DELAY" ? "TRỄ" : p.type === "CAT" ? "" : p.type}</text>
        ${p.owned ? `<text class="own-ic" x="${x + 5}" y="${y + 11}">♻</text>` : ""}
        ${sel && !this.manual ? `<g class="del" data-del="${p.id}"><circle cx="${x + CS - 4}" cy="${y + 4}" r="8"/><text x="${x + CS - 4}" y="${y + 8}">✕</text></g>` : ""}
      </g>`);
    }
    out.push(`<g id="g-draft"></g><g id="g-fx"></g>`);
    this.svg.innerHTML = out.join("");
    this.svg.classList.toggle("is-manual", this.manual);
    this.svg.classList.toggle("is-wire", this.mode.k === "wire");
    this.svg.classList.toggle("is-place", this.mode.k === "place");
    this.renderDraft();
  }

  renderDraft() {
    const gd = this.svg.querySelector("#g-draft");
    if (!gd) return;
    const parts = [];
    const cellRect = (c, r, cls) => `<rect class="${cls}" x="${c * CS + 2}" y="${r * CS + 2}" width="${CS - 4}" height="${CS - 4}" rx="7"/>`;
    const dragging = this.drag?.moved && this.drag.cell;
    const attached = dragging ? this.board.wires.filter((w) => w.from === this.drag.id || w.to === this.drag.id) : [];
    for (const el of this.svg.querySelectorAll(".moving")) el.classList.remove("moving");
    if (dragging) {
      const p = partOf(this.board, this.drag.id);
      const [c, r] = this.drag.cell;
      const plan = this.planFor(this.drag.cell);
      const ok = !plan || plan.ok;
      if (plan?.ok) {
        for (const w of attached) for (const el of this.svg.querySelectorAll(`[data-w="${w.id}"]`)) el.classList.add("moving");
        const d = (ps) => ps.map((q, i) => `${i ? "L" : "M"}${ctr(q[0])} ${ctr(q[1])}`).join(" ");
        for (const x of plan.wires) if (!x.lost) parts.push(`<path class="draft pre" d="${d(x.pts)}"/>`);
        const lost = plan.wires.filter((x) => x.lost).length;
        if (lost) parts.push(`<text class="drag-note" x="${ctr(c)}" y="${r * CS - 6}">✂ ${lost} dây sẽ bị gỡ</text>`);
      }
      parts.push(cellRect(c, r, ok ? "ghost" : "ghost bad") + `<text class="emo" x="${ctr(c)}" y="${ctr(r) + 5}" font-size="15" opacity=".7">${PARTS[p.type].icon}</text>`);
    } else if (this.mode.k === "place" && this.hover) {
      const [c, r] = this.hover;
      const ok = canPlace(this.L, this.board, c, r).ok;
      parts.push(cellRect(c, r, ok ? "ghost" : "ghost bad") + `<text class="emo" x="${ctr(c)}" y="${ctr(r) + 5}" font-size="15" opacity=".75">${PARTS[this.mode.type].icon}</text>`);
      if (this.mode.type === "CAT" && ok)
        parts.push(`<rect class="guard pre" x="${(c - CAT_R) * CS + 3}" y="${(r - CAT_R) * CS + 3}" width="${(2 * CAT_R + 1) * CS - 6}" height="${(2 * CAT_R + 1) * CS - 6}" rx="12"/>`);
    } else if (this.mode.k === "wire") {
      const pts = this.mode.pts;
      const d = (ps) => ps.map((p, i) => `${i ? "L" : "M"}${ctr(p[0])} ${ctr(p[1])}`).join(" ");
      if (pts.length > 1) parts.push(`<path class="draft" d="${d(pts)}"/>`);
      for (let i = 1; i < pts.length; i++) parts.push(`<circle class="jt draft-jt" cx="${ctr(pts[i][0])}" cy="${ctr(pts[i][1])}" r="5"/>`);
      if (this.hover) {
        const last = pts[pts.length - 1];
        const nid = nodeMap(this.L, this.board).get(K(this.hover[0], this.hover[1]));
        let prev = null, ok = false, bad = null;
        if (nid && nid !== this.mode.from) {
          const r = this.routeTo(nid);
          if (r.pts) {
            prev = r.pts.slice(pts.length - 1);
            ok = connectCheck(this.L, this.board, this.mode.from, nid).ok;
          } else {
            prev = [last, this.snap(last, this.hover)];
            bad = r.err?.cell;
          }
        } else if (!nid) {
          const p = this.snap(last, this.hover);
          if (p[0] !== last[0] || p[1] !== last[1]) {
            prev = [last, p];
            const ck = checkPath(this.L, this.board, normalizePts([...pts, p]), { openEnd: true });
            ok = ck.ok;
            bad = ck.cell;
          }
        }
        if (prev) parts.push(`<path class="draft pre${ok ? "" : " bad"}" d="${d(prev)}"/>`);
        if (bad) parts.push(cellRect(Math.floor(bad[0]), Math.floor(bad[1]), "ghost bad"));
      }
    }
    gd.innerHTML = parts.join("");
  }
}
