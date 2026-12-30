// =====================================================================
//  Kỹ sư điện bất đắc dĩ 2 — lõi: bản đồ, đi dây, phân tích & mô phỏng
//  (không đụng DOM → chạy được cả trong trình duyệt lẫn Node để kiểm thử)
// =====================================================================

export const CS = 40; // kích thước 1 ô (đơn vị SVG)
export const WIRE_PRICE = 1000; // 1k / ô dây
export const JOINT_PRICE = 2000; // 2k / tiếp điểm (chỗ rẽ)
export const BOOM_FINE = 20000; // nổ 1 lần đền 20k
export const SRC_FAN = 2; // công tắc / cảm biến chia tối đa 2 nhánh
export const OUT_INS = 1; // thiết bị chỉ nhận 1 dây vào
export const HOLD_TICKS = 2; // tụ điện xả thêm 2 nhịp
export const COUPLE_MIN = 4; // song song sát nhau từ 4 ô (quá 3 ô) → nhiễu
export const CAT_R = 2; // mèo canh bán kính 2 ô

export const PARTS = {
  AND: { name: "Khóa an toàn", icon: "🔒", price: 20000, ins: 2, fan: 2, color: "#60a5fa", desc: "Ra điện khi CẢ HAI dây vào đều có điện." },
  OR: { name: "Nối song song", icon: "🔀", price: 20000, ins: 2, fan: 2, color: "#34d399", desc: "Ra điện khi ÍT NHẤT MỘT dây vào có điện." },
  NOT: { name: "Rơ-le đảo", icon: "🔄", price: 10000, ins: 1, fan: 2, color: "#f59e0b", desc: "Đảo ngược: vào có điện thì ra mất điện, và ngược lại." },
  XOR: { name: "Công tắc đảo chiều", icon: "🔁", price: 35000, ins: 2, fan: 2, color: "#a78bfa", desc: "Ra điện khi HAI dây vào KHÁC nhau." },
  NAND: { name: "Cầu dao chống quên", icon: "🛡️", price: 15000, ins: 2, fan: 2, color: "#f87171", desc: "Chỉ mất điện khi cả hai dây vào đều có điện." },
  NOR: { name: "Cảm biến vắng", icon: "🚫", price: 15000, ins: 2, fan: 2, color: "#2dd4bf", desc: "Chỉ ra điện khi cả hai dây vào đều KHÔNG có điện." },
  REP: { name: "Bộ khuếch đại", icon: "📶", price: 30000, ins: 1, fan: 4, color: "#facc15", desc: "Làm khỏe lại tín hiệu (hết sụt áp) và chia được tới 4 nhánh." },
  CAP: { name: "Tụ điện", icon: "🔋", price: 25000, ins: 1, fan: 2, color: "#fb923c", desc: "Tích điện: dây vào mất điện thì vẫn xả thêm 2 nhịp nữa." },
  DELAY: { name: "Rơ-le trễ", icon: "⏳", price: 40000, ins: 1, fan: 2, color: "#c084fc", desc: "Ra điện bằng giá trị dây vào của NHỊP TRƯỚC." },
  CAT: { name: "Mèo bảo vệ", icon: "🐈", price: 50000, ins: 0, fan: 0, color: "#fbbf24", desc: "Ngồi canh: chuột không dám cắn dây trong bán kính 2 ô." },
};

// ───────────────────────── Tiền ─────────────────────────
export function vnd(n, { sign = false } = {}) {
  const neg = n < 0;
  const a = Math.abs(Math.round(n));
  let s;
  if (a >= 1e6) s = (a / 1e6).toFixed(a % 1e6 === 0 ? 0 : a % 1e5 === 0 ? 1 : 2).replace(".", ",") + "tr";
  else s = Math.round(a / 1000) + "k";
  return (neg ? "−" : sign && a > 0 ? "+" : "") + s;
}

// ───────────────────────── Bản đồ ─────────────────────────
// Ký hiệu: "." sàn · "#" tường · "x" vật cản · "~" nước dột · "r" ổ chuột
//          chữ HOA = nguồn (trùng id input) · chữ số 1-9 = thiết bị thứ n
export const K = (c, r) => c + "," + r;
const BLOCK = new Set(["#", "x"]);

export function geo(L) {
  if (L._geo) return L._geo;
  const rows = L.map.length;
  const cols = Math.max(...L.map.map((s) => s.length));
  const tiles = [];
  const pos = {};
  const nodeAt = new Map();
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      const ch = L.map[r][c] || ".";
      let t = ch;
      if (/[A-Z]/.test(ch)) {
        const inp = L.inputs.find((i) => i.id === ch);
        if (!inp) throw new Error(`${L.id}: ký hiệu nguồn ${ch} không có trong inputs`);
        pos["in:" + ch] = [c, r];
        nodeAt.set(K(c, r), "in:" + ch);
        t = ".";
      } else if (/[1-9]/.test(ch)) {
        const out = L.outputs[+ch - 1];
        if (!out) throw new Error(`${L.id}: thiết bị số ${ch} không tồn tại`);
        pos["out:" + out.id] = [c, r];
        nodeAt.set(K(c, r), "out:" + out.id);
        t = ".";
      } else if (!".#x~r".includes(ch)) throw new Error(`${L.id}: ký hiệu lạ "${ch}"`);
      row.push(t);
    }
    tiles.push(row);
  }
  for (const i of L.inputs) if (!pos["in:" + i.id]) throw new Error(`${L.id}: thiếu vị trí nguồn ${i.id}`);
  for (const o of L.outputs) if (!pos["out:" + o.id]) throw new Error(`${L.id}: thiếu vị trí thiết bị ${o.id}`);
  Object.defineProperty(L, "_geo", { value: { rows, cols, tiles, pos, nodeAt }, enumerable: false });
  return L._geo;
}

export const tileAt = (L, c, r) => {
  const g = geo(L);
  return c < 0 || r < 0 || c >= g.cols || r >= g.rows ? "#" : g.tiles[r][c];
};

export const partOf = (board, id) => board.parts.find((p) => p.id === id);
export const kindOf = (id) => (id.startsWith("in:") ? "in" : id.startsWith("out:") ? "out" : "part");

export function nodeCell(L, board, id) {
  if (kindOf(id) !== "part") return geo(L).pos[id];
  const p = partOf(board, id);
  return p ? [p.c, p.r] : null;
}

export function nodeMap(L, board) {
  const m = new Map(geo(L).nodeAt);
  for (const p of board.parts) m.set(K(p.c, p.r), p.id);
  return m;
}

// ───────────────────────── Đường dây ─────────────────────────
export function normalizePts(pts) {
  const out = [];
  for (const p of pts) {
    const last = out[out.length - 1];
    if (last && last[0] === p[0] && last[1] === p[1]) continue;
    out.push([p[0], p[1]]);
  }
  // bỏ điểm thẳng hàng ở giữa (không phải chỗ rẽ)
  for (let i = out.length - 2; i >= 1; i--) {
    const a = out[i - 1], b = out[i], c = out[i + 1];
    if ((a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1])) {
      // chỉ bỏ nếu không quay đầu
      const d1 = Math.sign(b[0] - a[0]) + Math.sign(b[1] - a[1]) * 2;
      const d2 = Math.sign(c[0] - b[0]) + Math.sign(c[1] - b[1]) * 2;
      if (d1 === d2) out.splice(i, 1);
    }
  }
  return out;
}

export const wireLen = (pts) => {
  let n = 0;
  for (let i = 1; i < pts.length; i++) n += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
  return n;
};
export const jointsOf = (pts) => Math.max(0, pts.length - 2);

// Các ô dây đi qua (không tính 2 đầu): o = "h" ngang, "v" dọc, "b" tiếp điểm
export function pathCells(pts, { openEnd = false } = {}) {
  const cells = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [c0, r0] = pts[i], [c1, r1] = pts[i + 1];
    const dc = Math.sign(c1 - c0), dr = Math.sign(r1 - r0);
    const o = dc ? "h" : "v";
    let c = c0 + dc, r = r0 + dr;
    while (c !== c1 || r !== r1) {
      cells.push({ c, r, o });
      c += dc;
      r += dr;
    }
    const isLast = i === pts.length - 2;
    if (!isLast || openEnd) cells.push({ c: c1, r: r1, o: "b" });
  }
  return cells;
}

export function occupancy(board, skipId = null) {
  const occ = new Map();
  for (const w of board.wires) {
    if (w.id === skipId) continue;
    for (const x of pathCells(w.pts)) {
      const k = K(x.c, x.r);
      const e = occ.get(k) || {};
      e[x.o] = w.id;
      occ.set(k, e);
    }
  }
  return occ;
}

// Kiểm tra 1 đường dây (pts tính từ ô nguồn). openEnd = đang vẽ dở, điểm cuối sẽ là tiếp điểm.
export function checkPath(L, board, pts, { openEnd = false, skipId = null } = {}) {
  if (pts.length < 2) return { ok: false, reason: "Dây quá ngắn." };
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (a[0] !== b[0] && a[1] !== b[1]) return { ok: false, reason: "Dây chỉ đi thẳng — cần tiếp điểm để rẽ.", cell: b };
    if (a[0] === b[0] && a[1] === b[1]) return { ok: false, reason: "Hai điểm trùng nhau.", cell: b };
  }
  const nodes = nodeMap(L, board);
  const occ = occupancy(board, skipId);
  const self = new Map();
  for (const x of pathCells(pts, { openEnd })) {
    const k = K(x.c, x.r);
    const t = tileAt(L, x.c, x.r);
    if (BLOCK.has(t)) return { ok: false, reason: t === "#" ? "Vướng tường." : "Vướng vật cản.", cell: [x.c, x.r] };
    if (nodes.has(k)) return { ok: false, reason: "Không được đi dây xuyên qua thiết bị / linh kiện.", cell: [x.c, x.r] };
    const e = occ.get(k) || {};
    const s = self.get(k) || {};
    if (x.o === "b") {
      if (e.h || e.v || e.b || s.h || s.v || s.b) return { ok: false, reason: "Tiếp điểm phải đặt ở ô chưa có dây.", cell: [x.c, x.r] };
    } else if (e[x.o] || e.b || s[x.o] || s.b) return { ok: false, reason: "Trùng với dây khác (chỉ được cắt ngang vuông góc).", cell: [x.c, x.r] };
    s[x.o] = 1;
    self.set(k, s);
  }
  return { ok: true };
}

export function checkWire(L, board, w, { skipId } = {}) {
  const a = nodeCell(L, board, w.from), b = nodeCell(L, board, w.to);
  if (!a || !b) return { ok: false, reason: "Mất đầu nối." };
  const p0 = w.pts[0], p1 = w.pts[w.pts.length - 1];
  if (p0[0] !== a[0] || p0[1] !== a[1] || p1[0] !== b[0] || p1[1] !== b[1]) return { ok: false, reason: "Đầu dây lệch." };
  return checkPath(L, board, w.pts, { skipId: skipId ?? w.id });
}

// Ô đặt linh kiện hợp lệ?
export function canPlace(L, board, c, r, ignoreId = null) {
  const t = tileAt(L, c, r);
  if (BLOCK.has(t)) return { ok: false, reason: "Không đặt lên tường / vật cản." };
  if (t === "~") return { ok: false, reason: "Đặt linh kiện vào vũng nước? Chập ngay!" };
  const n = nodeMap(L, board).get(K(c, r));
  if (n && n !== ignoreId) return { ok: false, reason: "Ô này đã có đồ." };
  if (occupancy(board).has(K(c, r))) return { ok: false, reason: "Ô này đang có dây chạy qua." };
  return { ok: true };
}

// Nối from → to: hợp lệ, hay nổ?
export function connectCheck(L, board, from, to) {
  if (from === to) return { ok: false, reason: "Không nối một linh kiện vào chính nó." };
  if (kindOf(to) === "in") return { ok: false, reason: "Công tắc / cảm biến chỉ phát điện, không nhận." };
  if (kindOf(from) === "out") return { ok: false, reason: "Thiết bị chỉ nhận điện, không phát." };
  const tp = kindOf(to) === "part" ? partOf(board, to) : null;
  if (tp && PARTS[tp.type].ins === 0) return { ok: false, reason: `${PARTS[tp.type].name} không cắm điện được.` };
  const incoming = board.wires.filter((w) => w.to === to);
  const cap = tp ? PARTS[tp.type].ins : OUT_INS;
  if (incoming.length >= cap)
    return { ok: true, boom: to, remove: incoming.map((w) => w.id), why: tp ? `${PARTS[tp.type].name} chỉ có ${cap} chân vào` : "Thiết bị chỉ chịu 1 dây vào" };
  const fp = kindOf(from) === "part" ? partOf(board, from) : null;
  if (fp && PARTS[fp.type].fan === 0) return { ok: false, reason: `${PARTS[fp.type].name} không phát điện.` };
  const outgoing = board.wires.filter((w) => w.from === from);
  const fan = fp ? PARTS[fp.type].fan : SRC_FAN;
  if (outgoing.length >= fan)
    return { ok: true, boom: from, remove: outgoing.map((w) => w.id), why: `${fp ? PARTS[fp.type].name : "Nguồn"} chỉ chia được ${fan} nhánh` };
  return { ok: true };
}

// ───────────────────────── Phân tích: sụt áp, nhiễu, chập, chuột ─────────────────────────
export function analyze(L, board) {
  const cats = board.parts.filter((p) => p.type === "CAT");
  const guarded = (c, r) => cats.some((p) => Math.max(Math.abs(p.c - c), Math.abs(p.r - r)) <= CAT_R);
  const wires = {};
  const hCells = new Map(), vCells = new Map();
  for (const w of board.wires) {
    const cells = pathCells(w.pts);
    const len = wireLen(w.pts);
    const water = cells.filter((x) => tileAt(L, x.c, x.r) === "~");
    const rat = cells.filter((x) => tileAt(L, x.c, x.r) === "r");
    const exposed = rat.filter((x) => !guarded(x.c, x.r));
    wires[w.id] = {
      len,
      joints: jointsOf(w.pts),
      weak: !!L.maxLen && len > L.maxLen,
      shorted: water.length > 0,
      water,
      exposed,
      coupled: new Set(),
    };
    for (const x of cells) {
      if (x.o === "h") hCells.set(K(x.c, x.r), [...(hCells.get(K(x.c, x.r)) || []), w.id]);
      if (x.o === "v") vCells.set(K(x.c, x.r), [...(vCells.get(K(x.c, x.r)) || []), w.id]);
    }
  }
  // Nhiễu: 2 dây cùng chiều nằm ở 2 hàng (cột) kề nhau, liên tục ≥ COUPLE_MIN ô
  const byId = Object.fromEntries(board.wires.map((w) => [w.id, w]));
  const runs = new Map(); // "a|b|dir|lane" -> [pos...]
  const scan = (cellsMap, dir) => {
    for (const [k, ids] of cellsMap) {
      const [c, r] = k.split(",").map(Number);
      const nk = dir === "h" ? K(c, r + 1) : K(c + 1, r);
      const nids = cellsMap.get(nk);
      if (!nids) continue;
      for (const a of ids)
        for (const b of nids) {
          if (a === b || byId[a].from === byId[b].from) continue; // cùng tín hiệu thì nhiễu vô hại
          const [x, y] = a < b ? [a, b] : [b, a];
          const key = `${x}|${y}|${dir}|${dir === "h" ? r : c}`;
          if (!runs.has(key)) runs.set(key, []);
          runs.get(key).push(dir === "h" ? c : r);
        }
    }
  };
  scan(hCells, "h");
  scan(vCells, "v");
  const couples = [];
  for (const [key, list] of runs) {
    const [a, b, dir, lane] = key.split("|");
    const s = [...new Set(list)].sort((m, n) => m - n);
    let best = [], cur = [];
    for (const v of s) {
      if (cur.length && v === cur[cur.length - 1] + 1) cur.push(v);
      else cur = [v];
      if (cur.length > best.length) best = cur.slice();
    }
    if (best.length >= COUPLE_MIN) {
      const ln = +lane;
      const cells = best.map((v) => (dir === "h" ? [v, ln + 0.5] : [ln + 0.5, v]));
      couples.push({ a, b, dir, len: best.length, cells });
      wires[a].coupled.add(b);
      wires[b].coupled.add(a);
    }
  }
  return { wires, couples };
}

// ───────────────────────── Mô phỏng ─────────────────────────
function gateOut(type, x, y, st) {
  switch (type) {
    case "AND": return x & y;
    case "OR": return x | y;
    case "NOT": return x ^ 1;
    case "XOR": return x ^ y;
    case "NAND": return (x & y) ^ 1;
    case "NOR": return (x | y) ^ 1;
    case "REP": return x;
    case "CAP": return x | (st.hold > 0 ? 1 : 0);
    case "DELAY": return st.prev | 0;
  }
  return 0;
}

export class Sim {
  constructor(L, board, an = analyze(L, board)) {
    this.L = L;
    this.board = board;
    this.an = an;
    this.parts = board.parts.filter((p) => PARTS[p.type].fan > 0);
    this.inc = new Map();
    for (const w of board.wires) {
      if (!this.inc.has(w.to)) this.inc.set(w.to, []);
      this.inc.get(w.to).push(w);
    }
    this.byId = Object.fromEntries(board.wires.map((w) => [w.id, w]));
    // thứ tự tính: theo khoảng cách từ nguồn (ổn định với mạch có vòng hồi tiếp)
    const dist = new Map();
    const q = [];
    for (const i of L.inputs) (dist.set("in:" + i.id, 0), q.push("in:" + i.id));
    for (const p of this.parts) if (p.type === "DELAY") (dist.set(p.id, 0), q.push(p.id));
    while (q.length) {
      const n = q.shift();
      for (const w of board.wires)
        if (w.from === n && !dist.has(w.to)) {
          dist.set(w.to, dist.get(n) + 1);
          q.push(w.to);
        }
    }
    this.order = this.parts
      .slice()
      .sort((a, b) => (dist.get(a.id) ?? 999) - (dist.get(b.id) ?? 999) || a.c - b.c || a.r - b.r || (a.id < b.id ? -1 : 1));
    this.reset();
  }
  reset() {
    this.vals = new Map();
    this.st = new Map(this.parts.map((p) => [p.id, { prev: 0, hold: 0 }]));
  }
  save() {
    return { vals: new Map(this.vals), st: new Map([...this.st].map(([k, v]) => [k, { ...v }])) };
  }
  load(s) {
    this.vals = new Map(s.vals);
    this.st = new Map([...s.st].map(([k, v]) => [k, { ...v }]));
  }
  base(w) {
    const a = this.an.wires[w.id];
    if (a.shorted) return 1;
    if (a.weak) return 0;
    return this.vals.get(w.from) | 0;
  }
  eff(w) {
    let v = this.base(w);
    if (!v) for (const o of this.an.wires[w.id].coupled) if (this.base(this.byId[o])) return 1;
    return v;
  }
  inVals(id) {
    const ws = this.inc.get(id) || [];
    return [ws[0] ? this.eff(ws[0]) : 0, ws[1] ? this.eff(ws[1]) : 0];
  }
  step(ins) {
    for (const i of this.L.inputs) this.vals.set("in:" + i.id, ins[i.id] ? 1 : 0);
    for (const p of this.order) if (p.type === "DELAY") this.vals.set(p.id, this.st.get(p.id).prev | 0);
    let changed = true, n = 0;
    while (changed && n < 60) {
      changed = false;
      for (const p of this.order) {
        if (p.type === "DELAY") continue;
        const [x, y] = this.inVals(p.id);
        const v = gateOut(p.type, x, y, this.st.get(p.id));
        if (v !== (this.vals.get(p.id) | 0)) {
          this.vals.set(p.id, v);
          changed = true;
        }
      }
      n++;
    }
    const outs = {};
    for (const o of this.L.outputs) {
      const ws = this.inc.get("out:" + o.id) || [];
      outs[o.id] = ws[0] ? this.eff(ws[0]) : 0;
      this.vals.set("out:" + o.id, outs[o.id]);
    }
    const wireVals = {};
    for (const w of this.board.wires) wireVals[w.id] = this.eff(w);
    // chốt trạng thái cho nhịp sau
    for (const p of this.order) {
      const st = this.st.get(p.id);
      const [x] = this.inVals(p.id);
      if (p.type === "DELAY") st.prev = x;
      if (p.type === "CAP") st.hold = x ? HOLD_TICKS : Math.max(0, st.hold - 1);
    }
    return { outs, osc: changed, vals: new Map(this.vals), wireVals };
  }
}

// ───────────────────────── Nghiệm thu ─────────────────────────
export function buildTests(L) {
  const rows = [];
  if (L.kind === "seq") {
    L.seqs.forEach((sq, si) => {
      const mem = {};
      sq.steps.forEach((ins, k) => rows.push({ seq: si, group: sq.name, step: k + 1, ins, exp: L.ref(ins, mem) }));
    });
  } else {
    const n = L.inputs.length;
    for (let m = 0; m < 1 << n; m++) {
      const ins = {};
      L.inputs.forEach((inp, k) => (ins[inp.id] = (m >> (n - 1 - k)) & 1));
      rows.push({ step: m + 1, ins, exp: L.logic(ins) });
    }
  }
  for (const r of rows) for (const o of L.outputs) r.exp[o.id] = r.exp[o.id] ? 1 : 0;
  return rows;
}

export function runTests(L, board, tests) {
  const an = analyze(L, board);
  const sim = new Sim(L, board, an);
  let lastSeq = -1, firstFail = -1;
  const rows = tests.map((t, k) => {
    if (L.kind !== "seq" || t.seq !== lastSeq) sim.reset();
    lastSeq = t.seq;
    const r = sim.step(t.ins);
    const ok = !r.osc && L.outputs.every((o) => (r.outs[o.id] | 0) === t.exp[o.id]);
    if (!ok && firstFail < 0) firstFail = k;
    return { ...t, got: r.outs, osc: r.osc, ok };
  });
  return { rows, pass: firstFail < 0, firstFail, an };
}

export function explain(L, row, an, board) {
  const notes = [];
  const W = Object.values(an.wires);
  const weak = W.filter((w) => w.weak).length;
  const sh = W.filter((w) => w.shorted).length;
  if (weak) notes.push(`📉 ${weak} dây dài quá ${L.maxLen} ô bị sụt áp — đầu kia chẳng nhận được gì.`);
  if (an.couples.length) notes.push(`⚡ ${an.couples.length} cặp dây chạy song song sát nhau quá 3 ô — điện rò sang nhau.`);
  if (sh) notes.push(`💧 ${sh} dây đi qua chỗ nước dột — chập, lúc nào cũng có điện.`);
  if (row.osc) return { icon: "🪩", msg: "Mạch tự bật tắt liên tục như vũ trường. Có vòng hồi tiếp bị đảo chiều!", notes };
  for (const a of L.accidents || []) if (a.when(row.ins, row.got)) return { icon: a.icon, msg: a.msg, notes };
  const bad = L.outputs.filter((o) => (row.got[o.id] | 0) !== row.exp[o.id]);
  const o = bad[0];
  const msg = o
    ? row.exp[o.id]
      ? o.wrongOff || `${o.icon} ${o.name} lẽ ra phải ${o.on}, mà nó cứ ${o.off}. Khách gọi điện mắng vốn!`
      : o.wrongOn || `${o.icon} ${o.name} tự ${o.on} lúc không ai cần. Hóa đơn tiền điện tăng vọt!`
    : "Có gì đó sai sai…";
  return { icon: "💥", msg, notes };
}

// ───────────────────────── Chi phí & sao ─────────────────────────
export function spendOf(board) {
  let parts = 0, wires = 0;
  for (const p of board.parts) if (!p.owned) parts += PARTS[p.type].price;
  for (const w of board.wires) if (!w.owned) wires += wireLen(w.pts) * WIRE_PRICE + jointsOf(w.pts) * JOINT_PRICE;
  return { parts, wires, total: parts + wires };
}

export const starsFor = (L, spend) => (spend <= L.budget[3] ? 3 : spend <= L.budget[2] ? 2 : 1);

// Bỏ các món không còn hợp lệ trên bản đồ (khi nhận mạch từ màn trước sang mặt bằng mới)
export function sanitize(L, board) {
  const keepParts = [];
  const tmp = { parts: [], wires: [] };
  let dropped = 0;
  for (const p of board.parts || []) {
    if (!PARTS[p.type] || !(L.tools || []).includes(p.type)) {
      dropped++;
      continue;
    }
    if (canPlace(L, tmp, p.c, p.r).ok) {
      keepParts.push(p);
      tmp.parts.push(p);
    } else dropped++;
  }
  const ids = new Set(keepParts.map((p) => p.id));
  for (const w of board.wires || []) {
    const ends = [w.from, w.to].every((n) => (kindOf(n) === "part" ? ids.has(n) : !!geo(L).pos[n]));
    if (!ends || !Array.isArray(w.pts)) {
      dropped++;
      continue;
    }
    const cand = { ...w, pts: normalizePts(w.pts) };
    const cc = connectCheck(L, tmp, w.from, w.to);
    if (cc.ok && !cc.boom && checkWire(L, tmp, cand).ok) tmp.wires.push(cand);
    else dropped++;
  }
  return { board: tmp, dropped };
}
