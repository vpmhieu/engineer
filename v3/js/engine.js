// =====================================================================
//  Cắm điện bất đắc dĩ (V3) — luật chơi thuần (chạy được cả trên Node)
//  Bàn chơi 400 × 720. Mỗi món có toạ độ tâm (x, y).
// =====================================================================
export const BW = 400;
export const BH = 720;

// Phích cắm 2 chấu nhìn thẳng. Toạ độ tương đối so với "tâm chấu" q
// (đã cắm: q = tâm lỗ cắm). body = thân [x, y, w, h], cord = chỗ dây đi vào
// (trên đỉnh phích), cover = lỗ bên cạnh bị thân phích che (-1 trái, +1 phải).
export const PLUGS = {
  std: { name: "Phích thường", body: [-13, -16, 26, 29], cord: [0, -23], cover: [] },
  wide: { name: "Cục sạc to (che lỗ bên phải)", body: [-15, -14, 71, 27], cord: [42, -21], cover: [1] },
  wideL: { name: "Cục sạc to (che lỗ bên trái)", body: [-56, -14, 71, 27], cord: [-42, -21], cover: [-1] },
  fat: { name: "Cục nguồn bự (che cả 2 bên)", body: [-50, -16, 100, 30], cord: [0, -23], cover: [-1, 1] },
};
export const PRONG = { y0: 12, y1: 23 }; // chấu thò ra dưới thân khi phích nằm rời
export const SNAP = 30; // bán kính hút vào lỗ cắm

// Loại món. img = ảnh Gemini (đổi màu), svg = hình vẽ vector trong art.js
export const TYPES = {
  fan: { name: "Quạt", img: "fan", w: 92, h: 121, anchor: [0.497, 0.99], watt: 60, dev: true },
  cooker: { name: "Nồi cơm điện", img: "cooker", w: 96, h: 91, anchor: [0.498, 0.985], watt: 700, dev: true },
  lamp: { name: "Đèn bàn", svg: "lamp", w: 80, h: 96, anchor: [0.5, 0.97], watt: 40, dev: true },
  tv: { name: "Tivi", svg: "tv", w: 98, h: 92, anchor: [0.5, 0.86], watt: 120, dev: true },
  kettle: { name: "Ấm siêu tốc", svg: "kettle", w: 76, h: 86, anchor: [0.47, 0.97], watt: 1500, dev: true },
  speaker: { name: "Loa", svg: "speaker", w: 72, h: 94, anchor: [0.5, 0.96], watt: 200, dev: true },
  phone: { name: "Điện thoại", svg: "phone", w: 54, h: 90, anchor: [0.5, 0.97], watt: 20, dev: true, plug: "wide" },
  strip1: { name: "Ổ 1 lỗ", img: "strip1", w: 62, h: 67, anchor: [0.496, 0.975], sockets: [[0.499, 0.308]], led: [0.497, 0.624], strip: true, cap: 1000 },
  strip2: { name: "Ổ 2 lỗ", img: "strip2", w: 104, h: 76, anchor: [0.487, 0.975], sockets: [[0.3, 0.272], [0.695, 0.273]], led: [0.345, 0.549], sw: [0.5, 0.56], strip: true, cap: 1000 },
  strip3: { name: "Ổ 3 lỗ", img: "strip3", w: 134, h: 79, anchor: [0.49, 0.975], sockets: [[0.248, 0.267], [0.498, 0.277], [0.755, 0.276]], led: [0.352, 0.552], sw: [0.498, 0.56], strip: true, cap: 2000 },
  wall: { name: "Ổ âm tường", svg: "wall", w: 104, h: 70, sockets: [[0.29, 0.42], [0.71, 0.42]], src: true, cap: 4000 },
  battery: { name: "Trạm pin", svg: "battery", w: 104, h: 84, sockets: [[0.27, 0.62], [0.58, 0.66]], src: true, cap: 300 },
};

export const typeOf = (it) => TYPES[it.kind];
export const hasCord = (it) => !!(typeOf(it).dev || typeOf(it).strip);
export const isDev = (it) => !!typeOf(it).dev;
export const wattOf = (it) => it.watt ?? typeOf(it).watt ?? 0;
export const capOf = (it) => it.cap ?? typeOf(it).cap ?? Infinity;
export const switchOn = (it, state) => (typeOf(it).sw && it.sw === false ? !!state.sw?.[it.id] : true);

export function box(it) {
  const t = typeOf(it);
  return { x0: it.x - t.w / 2, y0: it.y - t.h / 2, w: t.w, h: t.h };
}
export function anchorOf(it) {
  const t = typeOf(it), b = box(it);
  return { x: b.x0 + t.anchor[0] * b.w, y: b.y0 + t.anchor[1] * b.h };
}
export function socketsOf(it) {
  const t = typeOf(it), b = box(it);
  return (t.sockets || []).map(([u, v], i) => ({ id: `${it.id}:${i}`, owner: it.id, i, x: b.x0 + u * b.w, y: b.y0 + v * b.h, broken: (it.broken || []).includes(i) }));
}
export const itemMap = (L) => new Map(L.items.map((it) => [it.id, it]));
export function allSockets(L) {
  const m = new Map();
  for (const it of L.items) for (const s of socketsOf(it)) m.set(s.id, s);
  return m;
}

export const plugTypeOf = (it) => (it && (it.plug || typeOf(it).plug)) || "std";
export const plugGeo = (it) => PLUGS[plugTypeOf(it)];
// Tâm chấu của phích: đã cắm → tâm lỗ; rời → toạ độ lưu
export function plugQ(plug, sockets) {
  if (plug?.s) {
    const s = sockets.get(plug.s);
    return { x: s.x, y: s.y, plugged: true };
  }
  return { x: plug.x, y: plug.y, plugged: false };
}
// Điểm cuối dây (đỉnh phích, chỗ dây đi vào)
export function plugPoint(plug, sockets, it) {
  const q = plugQ(plug, sockets), g = plugGeo(it);
  return { x: q.x + g.cord[0], y: q.y + g.cord[1], plugged: q.plugged };
}
// Tâm chấu để đỉnh phích nằm ở điểm P
export function plugPosFromPoint(P, it) {
  const g = plugGeo(it);
  return { x: P.x - g.cord[0], y: P.y - g.cord[1] };
}
// Khung bao của phích (để kiểm tra chồng lấn)
export function plugBox(it, q, loose = true) {
  const g = plugGeo(it), [bx, by, bw, bh] = g.body;
  const y0 = Math.min(by, g.cord[1] - 2);
  return { x0: q.x + bx, y0: q.y + y0, w: bw, h: (loose ? PRONG.y1 : by + bh) - y0 };
}
// Các lỗ bị thân phích che khi cắm phích của món it vào lỗ sid
export function coveredBy(it, sid, sockets) {
  const s = sockets.get(sid);
  if (!s) return [];
  return plugGeo(it).cover.map((d) => `${s.owner}:${s.i + d}`).filter((k) => sockets.has(k));
}
// Lỗ nào đang có phích / bị che: sid → { by, cover }
export function occupancy(L, plugs, sockets = allSockets(L), skip = null) {
  const m = new Map();
  const items = itemMap(L);
  for (const [id, p] of Object.entries(plugs)) {
    if (id === skip || !p?.s || !sockets.has(p.s)) continue;
    m.set(p.s, { ...(m.get(p.s) || {}), by: id });
    for (const k of coveredBy(items.get(id), p.s, sockets)) m.set(k, { ...(m.get(k) || {}), cover: id });
  }
  return m;
}

export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Dây: cong Bézier bậc 3 — ra khỏi thiết bị hướng xuống, vào đầu phích từ phía trên
export function cordCtl(A, P, len) {
  const d = dist(A, P);
  const slack = Math.max(0, len - d);
  let k = Math.min(120, 12 + slack * 0.5 + d * 0.1);
  if (!P.plugged) k = Math.min(k, 8 + d * 0.45); // phích rời: dây thả lỏng, không vòng ngược
  const c1 = { x: A.x, y: A.y + k };
  const c2 = { x: P.x, y: P.y - k }; // dây luôn đi vào đỉnh phích
  return [A, c1, c2, P];
}
export function cordD(ctl) {
  const [a, b, c, d] = ctl;
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} C${b.x.toFixed(1)} ${b.y.toFixed(1)} ${c.x.toFixed(1)} ${c.y.toFixed(1)} ${d.x.toFixed(1)} ${d.y.toFixed(1)}`;
}
export function sampleCtl(ctl, n = 20) {
  const [a, b, c, d] = ctl;
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push({
      x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x,
      y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y,
    });
  }
  return out;
}

function segX(p1, p2, p3, p4) {
  const d = (p2.x - p1.x) * (p4.y - p3.y) - (p2.y - p1.y) * (p4.x - p3.x);
  if (Math.abs(d) < 1e-9) return null;
  const t = ((p3.x - p1.x) * (p4.y - p3.y) - (p3.y - p1.y) * (p4.x - p3.x)) / d;
  const u = ((p3.x - p1.x) * (p2.y - p1.y) - (p3.y - p1.y) * (p2.x - p1.x)) / d;
  return t > 0 && t < 1 && u > 0 && u < 1 ? { x: p1.x + t * (p2.x - p1.x), y: p1.y + t * (p2.y - p1.y) } : null;
}
// Các điểm hai dây cắt nhau
export function crossPts(pa, pb) {
  const out = [];
  for (let i = 0; i < pa.length - 1; i++)
    for (let j = 0; j < pb.length - 1; j++) {
      const x = segX(pa[i], pa[i + 1], pb[j], pb[j + 1]);
      if (x) out.push(x);
    }
  return out;
}
function segCircle(p, q, c, r) {
  const dx = q.x - p.x, dy = q.y - p.y;
  const t = Math.max(0, Math.min(1, ((c.x - p.x) * dx + (c.y - p.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x + t * dx - c.x, p.y + t * dy - c.y) < r;
}
export function hitsZone(pts, z) {
  for (let i = 0; i < pts.length - 1; i++) if (segCircle(pts[i], pts[i + 1], z, z.r)) return true;
  return false;
}

// Hình học tất cả dây ở trạng thái hiện tại
export function cords(L, state) {
  const socks = allSockets(L);
  const out = new Map();
  for (const it of L.items) {
    if (!hasCord(it)) continue;
    const A = anchorOf(it);
    const P = plugPoint(state.plugs[it.id], socks, it);
    const ctl = cordCtl(A, P, it.cord);
    out.set(it.id, { A, P, ctl, pts: sampleCtl(ctl) });
  }
  return out;
}

// Kiểm tra cắm phích id vào lỗ sid được không (chưa xét điện)
export function canPlug(L, state, id, sid) {
  const socks = allSockets(L);
  const s = socks.get(sid);
  if (!s) return { ok: false, reason: "Không có lỗ cắm này." };
  if (s.broken) return { ok: false, reason: "Lỗ này hỏng rồi — dán băng keo đỏ đó." };
  if (s.owner === id) return { ok: false, reason: "Tự cắm ổ vào chính nó? Điện đâu ra mà chạy!" };
  const occ = occupancy(L, state.plugs, socks, id);
  const o = occ.get(sid);
  if (o?.by) return { ok: false, reason: "Lỗ này có phích khác rồi." };
  if (o?.cover) return { ok: false, reason: "Lỗ này bị cục sạc bên cạnh che mất rồi." };
  const it = itemMap(L).get(id);
  for (const k of coveredBy(it, sid, socks)) {
    const n = occ.get(k);
    if (n?.by) return { ok: false, reason: "Cục sạc to quá — lỗ bên cạnh đang có phích, không lọt." };
    if (n?.cover) return { ok: false, reason: "Cục sạc to quá — đụng cục sạc bên cạnh rồi." };
  }
  const A = anchorOf(it);
  const P = plugPoint({ s: sid }, socks, it);
  if (dist(A, P) > it.cord + 0.5) return { ok: false, reason: "Dây không đủ dài tới đó." };
  return { ok: true };
}

// ───────── Tính điện ─────────
export function evaluate(L, state, geo = null) {
  const items = itemMap(L);
  const socks = allSockets(L);
  const G = geo || cords(L, state);
  const zones = L.zones || [];
  const burnt = new Set(), wet = new Set();
  for (const [id, c] of G)
    for (const z of zones)
      if (hitsZone(c.pts, z)) (z.kind === "fire" ? burnt : wet).add(id);
  const parent = new Map();
  const kids = new Map();
  for (const it of L.items) {
    const p = state.plugs[it.id];
    if (!p?.s || !socks.has(p.s)) continue;
    const owner = socks.get(p.s).owner;
    parent.set(it.id, owner);
    if (!kids.has(owner)) kids.set(owner, []);
    kids.get(owner).push(it.id);
  }
  // cắm vòng tròn
  const cycle = new Set();
  for (const it of L.items) {
    const seen = new Set([it.id]);
    let cur = parent.get(it.id);
    while (cur) {
      if (cur === it.id) {
        cycle.add(it.id);
        break;
      }
      if (seen.has(cur)) break;
      seen.add(cur);
      cur = parent.get(cur);
    }
  }
  // tải (W) dồn lên từ dưới; ổ quá tải hoặc có dây chập nước → nhảy cầu dao
  const load = new Map(), tripped = new Map();
  const visiting = new Set();
  const loadOf = (id) => {
    if (load.has(id)) return load.get(id);
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const it = items.get(id);
    let sum = 0, wetKid = null;
    for (const k of kids.get(id) || []) {
      const kit = items.get(k);
      if (burnt.has(k)) continue;
      if (wet.has(k)) {
        wetKid = k;
        continue;
      }
      if (isDev(kit)) sum += wattOf(kit);
      else if (typeOf(kit).strip && switchOn(kit, state) && !cycle.has(k)) {
        const l = loadOf(k);
        if (!tripped.has(k)) sum += l;
      }
    }
    visiting.delete(id);
    load.set(id, sum);
    if (wetKid) tripped.set(id, "wet");
    else if (sum > capOf(it)) tripped.set(id, "over");
    return sum;
  };
  for (const it of L.items) if (!isDev(it)) loadOf(it.id);
  // có điện: đi từ nguồn xuống
  const powered = new Set();
  const walk = (id) => {
    powered.add(id);
    for (const k of kids.get(id) || []) {
      const kit = items.get(k);
      if (burnt.has(k) || wet.has(k) || cycle.has(k)) continue;
      if (isDev(kit)) powered.add(k);
      else if (switchOn(kit, state) && !tripped.has(k)) walk(k);
    }
  };
  for (const it of L.items) if (typeOf(it).src && !tripped.has(it.id)) walk(it.id);
  const devs = L.items.filter(isDev);
  const working = devs.filter((d) => powered.has(d.id)).map((d) => d.id);
  // dây chéo nhau
  const ids = [...G.keys()];
  const crosses = [];
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++) {
      const x = crossPts(G.get(ids[i]).pts, G.get(ids[j]).pts);
      for (const p of x) crosses.push({ a: ids[i], b: ids[j], ...p });
    }
  return { powered, working, win: working.length === devs.length, load, tripped, burnt, wet, cycle, parent, crosses, devCount: devs.length };
}

// Trạng thái ban đầu: phích rời nằm dưới thiết bị, hoặc cắm sẵn theo L.init
export function initState(L) {
  const socks = allSockets(L);
  const plugs = {};
  for (const it of L.items) {
    if (!hasCord(it)) continue;
    if (L.init?.[it.id]) {
      plugs[it.id] = { s: L.init[it.id] };
      continue;
    }
    // rest = vị trí tâm chấu so với điểm ra dây của món
    const A = anchorOf(it);
    const off = it.rest || [0, 40];
    const b = plugGeo(it).body;
    plugs[it.id] = { x: Math.max(4 - b[0], Math.min(BW - 4 - b[0] - b[2], A.x + off[0])), y: Math.max(40, Math.min(BH - PRONG.y1 - 2, A.y + off[1])) };
  }
  void socks;
  return { plugs, sw: {}, moves: 0 };
}

// Số sao
export function starsFor(L, res, moves) {
  if (!res.win) return 0;
  if (moves <= L.par && res.crosses.length <= (L.minCross || 0)) return 3;
  if (moves <= L.par + 2) return 2;
  return 1;
}
