// =====================================================================
//  Bộ mô phỏng mạch logic
//  - Hỗ trợ vòng hồi tiếp (latch) bằng cách lặp tới khi ổn định
//  - DELAY: đầu ra = đầu vào đã ổn định ở nhịp trước
// =====================================================================
import { GATES } from "./levels.js?v=__V__";

const MAX_PASSES = 64;

/** Board: { gates:[{id,type,x,y}], wires:[{from, to, port}] }
 *  from: "in:<id>" | gateId ;  to: gateId | "out:<id>" ; port: chỉ số chân vào */
export function compile(level, board) {
  const gmap = new Map(board.gates.map((g) => [g.id, g]));
  const inIds = new Set(level.inputs.map((i) => "in:" + i.id));
  const outIds = new Set(level.outputs.map((o) => "out:" + o.id));
  const src = {};
  for (const w of board.wires) {
    const okFrom = inIds.has(w.from) || gmap.has(w.from);
    const okTo = outIds.has(w.to) || gmap.has(w.to);
    if (okFrom && okTo) src[w.to + "#" + w.port] = w.from;
  }

  // Thứ tự tính: topo (Kahn); khi kẹt do vòng lặp thì "bẻ" nút có ít phụ thuộc nhất
  const comb = board.gates.filter((g) => !GATES[g.type].delay);
  const delays = board.gates.filter((g) => GATES[g.type].delay);
  const indeg = new Map(comb.map((g) => [g.id, 0]));
  const adj = new Map(comb.map((g) => [g.id, []]));
  for (const g of comb) {
    for (let p = 0; p < GATES[g.type].ins; p++) {
      const s = src[g.id + "#" + p];
      if (s && indeg.has(s)) {
        indeg.set(g.id, indeg.get(g.id) + 1);
        adj.get(s).push(g.id);
      }
    }
  }
  // Khoảng cách ngắn nhất từ nguồn (đầu vào / rơ-le trễ): dùng để chọn chỗ "bẻ" vòng hồi tiếp
  // → linh kiện nhận tín hiệu hồi tiếp gần nguồn nhất được tính trước (giống ý đồ người thiết kế)
  const dist = new Map();
  const consumers = new Map(); // nguồn -> các gate dùng nó
  for (const g of comb)
    for (let p = 0; p < GATES[g.type].ins; p++) {
      const s = src[g.id + "#" + p];
      if (!s) continue;
      if (!consumers.has(s)) consumers.set(s, []);
      consumers.get(s).push(g.id);
    }
  const bfs = [...inIds, ...delays.map((d) => d.id)];
  bfs.forEach((s) => dist.set(s, 0));
  for (let k = 0; k < bfs.length; k++) {
    const s = bfs[k];
    for (const c of consumers.get(s) || [])
      if (!dist.has(c)) {
        dist.set(c, dist.get(s) + 1);
        bfs.push(c);
      }
  }
  const dOf = (id) => (dist.has(id) ? dist.get(id) : 1e9);

  const order = [];
  const done = new Set();
  const queue = comb.filter((g) => indeg.get(g.id) === 0).map((g) => g.id);
  while (order.length < comb.length) {
    if (!queue.length) {
      let best = null;
      for (const g of comb) {
        if (done.has(g.id)) continue;
        if (!best || dOf(g.id) < dOf(best.id) || (dOf(g.id) === dOf(best.id) && (g.x < best.x || (g.x === best.x && g.y < best.y)))) best = g;
      }
      queue.push(best.id);
      indeg.set(best.id, 0);
    }
    const id = queue.shift();
    if (done.has(id)) continue;
    done.add(id);
    order.push(gmap.get(id));
    for (const nx of adj.get(id)) {
      if (done.has(nx)) continue;
      indeg.set(nx, indeg.get(nx) - 1);
      if (indeg.get(nx) === 0) queue.push(nx);
    }
  }
  return { src, order, delays };
}

export class Sim {
  constructor(level, board) {
    this.level = level;
    this.board = board;
    this.c = compile(level, board);
    this.reset();
  }
  reset() {
    this.vals = {};
    for (const g of this.board.gates) this.vals[g.id] = 0;
    for (const o of this.level.outputs) this.vals["out:" + o.id] = 0;
    for (const i of this.level.inputs) this.vals["in:" + i.id] = i.const != null ? i.const : 0;
    this.mem = {};
  }
  get(id) {
    return id ? this.vals[id] | 0 : 0;
  }
  /** Chạy 1 nhịp với giá trị đầu vào ins: {id: 0|1} */
  step(ins) {
    const { src, order, delays } = this.c;
    for (const d of delays) this.vals[d.id] = this.mem[d.id] | 0;
    for (const i of this.level.inputs) this.vals["in:" + i.id] = i.const != null ? i.const : ins[i.id] | 0;
    let stable = false;
    for (let pass = 0; pass < MAX_PASSES; pass++) {
      let changed = false;
      for (const g of order) {
        const def = GATES[g.type];
        const a = this.get(src[g.id + "#0"]);
        const b = def.ins > 1 ? this.get(src[g.id + "#1"]) : 0;
        const v = def.fn(a, b);
        if (v !== this.vals[g.id]) {
          this.vals[g.id] = v;
          changed = true;
        }
      }
      if (!changed) {
        stable = true;
        break;
      }
    }
    for (const d of delays) this.mem[d.id] = this.get(src[d.id + "#0"]);
    const outs = {};
    for (const o of this.level.outputs) {
      outs[o.id] = this.get(src["out:" + o.id + "#0"]);
      this.vals["out:" + o.id] = outs[o.id];
    }
    return { outs, osc: !stable };
  }
}

export const freeInputs = (level) => level.inputs.filter((i) => i.const == null);

function withConsts(level, ins) {
  const o = { ...ins };
  for (const i of level.inputs) if (i.const != null) o[i.id] = i.const;
  return o;
}

/** Sinh danh sách tình huống kiểm tra kèm kết quả mong đợi */
export function buildTests(level) {
  const vars = freeInputs(level);
  const rows = [];
  if (level.kind === "seq") {
    level.seqs.forEach((seq, si) => {
      const mem = {};
      seq.steps.forEach((arr, k) => {
        const ins = {};
        vars.forEach((v, j) => (ins[v.id] = arr[j] | 0));
        const full = withConsts(level, ins);
        rows.push({ seq: si, group: seq.name, step: k + 1, ins: full, exp: level.ref(full, mem) });
      });
    });
  } else {
    const n = vars.length;
    for (let mask = 0; mask < 1 << n; mask++) {
      const ins = {};
      vars.forEach((v, j) => (ins[v.id] = (mask >> (n - 1 - j)) & 1));
      const full = withConsts(level, ins);
      rows.push({ seq: -1, group: level.group ? level.group(full) : "", step: mask + 1, ins: full, exp: level.logic(full) });
    }
    if (level.group) rows.sort((a, b) => (a.group < b.group ? -1 : a.group > b.group ? 1 : 0));
  }
  return rows;
}

/** Chạy toàn bộ bộ test trên bảng mạch */
export function runTests(level, board, tests = buildTests(level)) {
  const sim = new Sim(level, board);
  let lastSeq = null;
  return tests.map((t) => {
    if (level.kind !== "seq" || t.seq !== lastSeq) sim.reset();
    lastSeq = t.seq;
    const r = sim.step(t.ins);
    const pass = !r.osc && level.outputs.every((o) => (r.outs[o.id] | 0) === (t.exp[o.id] | 0));
    return { ...t, got: r.outs, osc: r.osc, pass, vals: { ...sim.vals } };
  });
}

/** Giải thích tai nạn cho 1 tình huống sai */
export function explain(level, row) {
  if (row.osc)
    return {
      icon: "🪩",
      msg: "Mạch dao động! Vòng hồi tiếp không bao giờ ổn định, đèn chớp tắt liên tục như sàn nhảy. Rơ-le kêu lạch cạch rồi cháy khét.",
    };
  for (const a of level.accidents || []) {
    try {
      if (a.when(row.ins, row.got)) return { icon: a.icon, msg: a.msg };
    } catch (e) {
      /* bỏ qua */
    }
  }
  for (const o of level.outputs) {
    const g = row.got[o.id] | 0,
      e = row.exp[o.id] | 0;
    if (g === e) continue;
    const m = g ? o.wrongOn : o.wrongOff;
    return {
      icon: g ? "🤦" : "😩",
      msg: m || `${o.name} đáng lẽ phải “${e ? o.on : o.off}” nhưng lại “${g ? o.on : o.off}”. Chủ nhà gọi điện mắng vốn!`,
    };
  }
  return { icon: "❓", msg: "Có gì đó sai sai…" };
}

export function starsFor(level, used) {
  if (used <= level.par) return 3;
  if (used <= level.par + 2) return 2;
  return 1;
}
