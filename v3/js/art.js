// =====================================================================
//  Cắm điện bất đắc dĩ — hình vẽ vector (cùng phong cách ảnh Gemini:
//  viền đậm, màu phẳng, vệt bóng) cho các món chưa có ảnh.
//  Mỗi hàm trả về chuỗi SVG vẽ trong hộp (0,0)–(w,h) của món đó.
// =====================================================================
const OL = "#1d2636"; // màu viền
const sw = (w) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

// Bảng màu: [chính, đậm, sáng]
export const PAL = {
  blue: ["#3b9fe3", "#2477b8", "#8fd0ff"],
  orange: ["#f4822a", "#c75f12", "#ffc08a"],
  green: ["#4cc25a", "#2f8f3b", "#a6ecae"],
  pink: ["#ec4f9e", "#b92f74", "#ffb0d6"],
  purple: ["#9157e6", "#6a36b8", "#cfb2ff"],
  yellow: ["#f6c63c", "#c99610", "#fff0a8"],
  red: ["#ea4335", "#b3261b", "#ffaaa2"],
  teal: ["#2fc3b4", "#1b8f84", "#a2f1e8"],
  white: ["#e9eef5", "#aab6c6", "#ffffff"],
  gray: ["#8a94a6", "#5d6677", "#c9d1dd"],
};

// Lỗ cắm (giống ảnh ổ điện): tâm (x,y), cạnh s
export function socketSVG(x, y, s) {
  const r = s * 0.16;
  return `<g>
    <rect x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" rx="${s * 0.16}" fill="#4d93cf" ${sw(s * 0.07)}/>
    <rect x="${x - s / 2 + s * 0.1}" y="${y - s / 2 + s * 0.1}" width="${s * 0.8}" height="${s * 0.8}" rx="${s * 0.12}" fill="#3a7fbd"/>
    <path d="M${x - s * 0.06} ${y - s * 0.24} a${s * 0.22} ${s * 0.24} 0 0 0 0 ${s * 0.48} Z" fill="#14233a"/>
    <path d="M${x + s * 0.06} ${y - s * 0.24} a${s * 0.22} ${s * 0.24} 0 0 1 0 ${s * 0.48} Z" fill="#14233a"/>
    <rect x="${x - s / 2 + s * 0.14}" y="${y - s / 2 + s * 0.1}" width="${s * 0.5}" height="${s * 0.08}" rx="${s * 0.04}" fill="#9cc9ee" opacity=".7"/>
  </g>`.replace(/\n\s+/g, "");
  void r;
}

// ───────── Nguồn điện ─────────
// Ổ âm tường 2 lỗ (w 104 × h 70)
export function wall(w, h) {
  return `
  <rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="12" fill="#f4efe3" ${sw(3.2)}/>
  <rect x="3" y="${h - 18}" width="${w - 6}" height="15" rx="8" fill="#d9d1bf"/>
  <rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="12" fill="none" ${sw(3.2)}/>
  <rect x="11" y="8" width="${w * 0.42}" height="5" rx="2.5" fill="#fff" opacity=".8"/>
  <circle cx="12" cy="${h - 11}" r="3.2" fill="#b9b2a2" ${sw(1.4)}/><path d="M10.4 ${h - 11} h3.2" ${sw(1.2)}/>
  <circle cx="${w - 12}" cy="${h - 11}" r="3.2" fill="#b9b2a2" ${sw(1.4)}/><path d="M${w - 13.6} ${h - 11} h3.2" ${sw(1.2)}/>
  <text x="${w / 2}" y="${h - 8}" font-size="6.5" font-weight="800" fill="#7b7262" text-anchor="middle" font-family="system-ui">ĐIỆN LƯỚI</text>`;
}
export const WALL_SOCKETS = [[0.29, 0.42], [0.71, 0.42]];

// Trạm pin dự phòng (w 104 × h 84)
export function battery(w, h) {
  const [c, d, l] = PAL.blue;
  return `
  <path d="M${w * 0.3} 14 v-6 a5 5 0 0 1 5 -5 h${w * 0.4 - 10} a5 5 0 0 1 5 5 v6" fill="none" ${sw(3.4)}/>
  <rect x="3" y="13" width="${w - 6}" height="${h - 16}" rx="12" fill="${c}" ${sw(3.2)}/>
  <rect x="3" y="${h - 20}" width="${w - 6}" height="17" rx="9" fill="${d}"/>
  <rect x="3" y="13" width="${w - 6}" height="${h - 16}" rx="12" fill="none" ${sw(3.2)}/>
  <rect x="10" y="18" width="${w * 0.5}" height="5" rx="2.5" fill="${l}" opacity=".75"/>
  <rect x="${w * 0.6}" y="24" width="${w * 0.3}" height="16" rx="4" fill="#15324d" ${sw(2)}/>
  <path d="M${w * 0.77} 26.5 l-5 7 h4 l-2 5 l6 -7.5 h-4 z" fill="#ffe14d"/>`;
}
export const BATTERY_SOCKETS = [[0.27, 0.62], [0.58, 0.66]];

// ───────── Thiết bị (vector) ─────────
// Đèn bàn (w 80 × h 96)
export function lamp(w, h, col, on) {
  const [c, d, l] = PAL[col] || PAL.yellow;
  return `
  ${on ? `<ellipse class="glow" cx="${w * 0.52}" cy="${h * 0.62}" rx="${w * 0.52}" ry="${h * 0.34}" fill="url(#lampGlow)"/>` : ""}
  <ellipse cx="${w * 0.5}" cy="${h - 9}" rx="${w * 0.32}" ry="7" fill="${d}" ${sw(3)}/>
  <ellipse cx="${w * 0.5}" cy="${h - 12}" rx="${w * 0.27}" ry="4.5" fill="${c}"/>
  <path d="M${w * 0.5} ${h - 14} L${w * 0.36} ${h * 0.52} L${w * 0.56} ${h * 0.3}" fill="none" ${sw(7)}/>
  <path d="M${w * 0.5} ${h - 14} L${w * 0.36} ${h * 0.52} L${w * 0.56} ${h * 0.3}" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="${w * 0.36}" cy="${h * 0.52}" r="4.2" fill="${l}" ${sw(2.2)}/>
  <path d="M${w * 0.42} ${h * 0.2} L${w * 0.9} ${h * 0.44} L${w * 0.62} ${h * 0.56} Z" fill="${on ? "#fff3b0" : "#d9d2b5"}" ${sw(2.6)}/>
  <path d="M${w * 0.28} ${h * 0.18} Q${w * 0.5} ${h * 0.02} ${w * 0.78} ${h * 0.18} L${w * 0.94} ${h * 0.42} Q${w * 0.62} ${h * 0.58} ${w * 0.38} ${h * 0.44} Z" fill="${c}" ${sw(3)}/>
  <path d="M${w * 0.38} ${h * 0.15} Q${w * 0.52} ${h * 0.07} ${w * 0.66} ${h * 0.13}" fill="none" stroke="${l}" stroke-width="3.5" stroke-linecap="round" opacity=".85"/>`;
}

// TV đời cũ có ăng-ten (w 98 × h 92)
export function tv(w, h, col, on) {
  const [c, d, l] = PAL[col] || PAL.purple;
  return `
  <path d="M${w * 0.5} ${h * 0.22} L${w * 0.32} 4 M${w * 0.5} ${h * 0.22} L${w * 0.72} 6" ${sw(3)} fill="none"/>
  <circle cx="${w * 0.32}" cy="5" r="3.5" fill="${l}" ${sw(2)}/><circle cx="${w * 0.72}" cy="6" r="3.5" fill="${l}" ${sw(2)}/>
  <path d="M${w * 0.24} ${h - 4} l5 -10 M${w * 0.76} ${h - 4} l-5 -10" ${sw(4)}/>
  <rect x="4" y="${h * 0.2}" width="${w - 8}" height="${h * 0.68}" rx="12" fill="${c}" ${sw(3.2)}/>
  <rect x="4" y="${h * 0.76}" width="${w - 8}" height="${h * 0.12}" rx="7" fill="${d}"/>
  <rect x="4" y="${h * 0.2}" width="${w - 8}" height="${h * 0.68}" rx="12" fill="none" ${sw(3.2)}/>
  <rect x="11" y="${h * 0.27}" width="${w * 0.62}" height="${h * 0.46}" rx="8" fill="${on ? "url(#tvOn)" : "#2a3242"}" ${sw(2.6)}/>
  ${on ? `<g class="tv-show"><circle cx="${11 + w * 0.2}" cy="${h * 0.46}" r="4" fill="#fff"/><circle cx="${11 + w * 0.42}" cy="${h * 0.46}" r="4" fill="#fff"/><circle cx="${11 + w * 0.2}" cy="${h * 0.46}" r="2" fill="${OL}"/><circle cx="${11 + w * 0.42}" cy="${h * 0.46}" r="2" fill="${OL}"/><path d="M${11 + w * 0.2} ${h * 0.58} q${w * 0.11} 8 ${w * 0.22} 0" fill="none" ${sw(2.4)}/></g>` : `<path d="M16 ${h * 0.31} l${w * 0.16} 0" stroke="#4b5568" stroke-width="3" stroke-linecap="round"/>`}
  <circle cx="${w * 0.84}" cy="${h * 0.37}" r="4.6" fill="${l}" ${sw(2)}/>
  <circle cx="${w * 0.84}" cy="${h * 0.53}" r="4.6" fill="${l}" ${sw(2)}/>
  <rect x="${w * 0.78}" y="${h * 0.63}" width="${w * 0.12}" height="3" rx="1.5" fill="${OL}"/>`;
}

// Ấm siêu tốc (w 76 × h 86)
export function kettle(w, h, col, on) {
  const [c, d, l] = PAL[col] || PAL.red;
  return `
  ${on ? `<g class="steam"><path d="M${w * 0.34} 14 q-6 -6 0 -12" /><path d="M${w * 0.5} 12 q-6 -6 0 -12" /><path d="M${w * 0.42} 16 q-6 -6 0 -12"/></g>` : ""}
  <rect x="${w * 0.12}" y="${h - 14}" width="${w * 0.7}" height="11" rx="5" fill="#3a4252" ${sw(3)}/>
  <path d="M${w * 0.2} ${h - 14} L${w * 0.26} ${h * 0.24} Q${w * 0.46} ${h * 0.14} ${w * 0.66} ${h * 0.24} L${w * 0.74} ${h - 14} Z" fill="${c}" ${sw(3.2)}/>
  <path d="M${w * 0.2} ${h - 14} L${w * 0.22} ${h - 26} L${w * 0.72} ${h - 26} L${w * 0.74} ${h - 14} Z" fill="${d}"/>
  <path d="M${w * 0.2} ${h - 14} L${w * 0.26} ${h * 0.24} Q${w * 0.46} ${h * 0.14} ${w * 0.66} ${h * 0.24} L${w * 0.74} ${h - 14} Z" fill="none" ${sw(3.2)}/>
  <path d="M${w * 0.26} ${h * 0.3} L${w * 0.06} ${h * 0.22} L${w * 0.1} ${h * 0.34} Z" fill="${c}" ${sw(2.6)}/>
  <path d="M${w * 0.7} ${h * 0.3} Q${w * 0.98} ${h * 0.3} ${w * 0.94} ${h * 0.55} Q${w * 0.9} ${h * 0.72} ${w * 0.73} ${h * 0.74}" fill="none" ${sw(8)}/>
  <path d="M${w * 0.7} ${h * 0.3} Q${w * 0.98} ${h * 0.3} ${w * 0.94} ${h * 0.55} Q${w * 0.9} ${h * 0.72} ${w * 0.73} ${h * 0.74}" fill="none" stroke="#f1f4f8" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="${w * 0.46}" cy="${h * 0.2}" rx="${w * 0.12}" ry="4" fill="${l}" ${sw(2.4)}/>
  <rect x="${w * 0.32}" y="${h * 0.34}" width="5" height="${h * 0.3}" rx="2.5" fill="${l}" opacity=".8"/>
  <circle cx="${w * 0.47}" cy="${h - 20}" r="3.2" fill="${on ? "#ff5a4a" : "#7a2a24"}" ${sw(1.6)}/>`;
}

// Loa thùng (w 72 × h 94)
export function speaker(w, h, col, on) {
  const [c, d, l] = PAL[col] || PAL.gray;
  const cone = (cy, r) => `<circle cx="${w / 2}" cy="${cy}" r="${r}" fill="#2b3343" ${sw(2.6)}/><circle class="${on ? "cone" : ""}" cx="${w / 2}" cy="${cy}" r="${r * 0.62}" fill="${l}" ${sw(2)}/><circle cx="${w / 2}" cy="${cy}" r="${r * 0.22}" fill="${OL}"/>`;
  return `
  ${on ? `<g class="notes"><text x="${w * 0.82}" y="12" font-size="13">♪</text><text x="${w * 0.02}" y="20" font-size="11">♫</text></g>` : ""}
  <rect x="5" y="8" width="${w - 10}" height="${h - 12}" rx="10" fill="${c}" ${sw(3.2)}/>
  <rect x="5" y="${h - 18}" width="${w - 10}" height="14" rx="8" fill="${d}"/>
  <rect x="5" y="8" width="${w - 10}" height="${h - 12}" rx="10" fill="none" ${sw(3.2)}/>
  <rect x="11" y="12" width="${w * 0.4}" height="4" rx="2" fill="${l}" opacity=".7"/>
  ${cone(h * 0.33, w * 0.17)}
  ${cone(h * 0.66, w * 0.27)}`;
}

// Điện thoại đang sạc (w 54 × h 90)
export function phone(w, h, col, on) {
  const [c, d, l] = PAL[col] || PAL.green;
  return `
  <rect x="4" y="3" width="${w - 8}" height="${h - 6}" rx="10" fill="#2c3445" ${sw(3.2)}/>
  <rect x="9" y="12" width="${w - 18}" height="${h - 28}" rx="4" fill="${on ? "#dff7e4" : "#3c4659"}"/>
  <rect x="${w / 2 - 7}" y="7" width="14" height="2.6" rx="1.3" fill="#5a6478"/>
  <circle cx="${w / 2}" cy="${h - 9}" r="3" fill="#5a6478"/>
  <rect x="${w / 2 - 9}" y="${h * 0.34}" width="18" height="28" rx="3" fill="none" stroke="${on ? d : "#6b7488"}" stroke-width="2.6"/>
  <rect x="${w / 2 - 3.5}" y="${h * 0.34 - 4}" width="7" height="4" rx="1" fill="${on ? d : "#6b7488"}"/>
  <rect class="${on ? "charge" : ""}" x="${w / 2 - 6}" y="${h * 0.34 + 3}" width="12" height="22" rx="1.5" fill="${on ? c : "#4a5367"}"/>
  ${on ? `<path d="M${w / 2 + 1.5} ${h * 0.34 + 7} l-5 8 h4 l-2 6 l6 -8.5 h-4 z" fill="#fff"/>` : ""}`;
}

// defs dùng chung (gradient đèn, TV)
export const DEFS = `
  <radialGradient id="lampGlow"><stop offset="0" stop-color="#fff6b0" stop-opacity=".95"/><stop offset="1" stop-color="#fff6b0" stop-opacity="0"/></radialGradient>
  <linearGradient id="tvOn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7dd3fc"/><stop offset=".5" stop-color="#a7f3d0"/><stop offset="1" stop-color="#fde68a"/></linearGradient>
  <radialGradient id="sparkG"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#ffe14d"/><stop offset="1" stop-color="#ff7a00" stop-opacity="0"/></radialGradient>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="2.2" flood-color="#1d2636" flood-opacity=".28"/></filter>`;

// ───────── Phích cắm 2 chấu (nhìn thẳng, dây đi vào từ đỉnh) ─────────
// g = hình học trong engine.PLUGS, (x, y) = tâm chấu, loose = đang nằm rời (thấy chấu)
export function plugSVG(type, g, x, y, col, loose) {
  const c = PAL[col] || PAL.gray;
  const [bx, by, bw, bh] = g.body;
  const X = x + bx, Y = y + by;
  const rx = type === "fat" ? 12 : type === "std" ? 7 : 8;
  const o = [];
  if (!loose) o.push(`<rect x="${X + 2}" y="${Y + 4}" width="${bw}" height="${bh}" rx="${rx}" fill="#000" opacity=".22"/>`);
  if (loose)
    for (const dx of [-6.5, 3.5])
      o.push(`<rect x="${x + dx}" y="${y + 8}" width="3" height="15" rx="1" fill="#dfe4ea" ${sw(1.5)}/><circle cx="${x + dx + 1.5}" cy="${y + 18.5}" r=".9" fill="${OL}"/>`);
  // cổ dây (chống gập)
  const nx = x + g.cord[0], ny = y + g.cord[1];
  o.push(`<rect x="${nx - 5.5}" y="${ny - 1}" width="11" height="${Y - ny + 5}" rx="3.5" fill="${c[1]}" ${sw(2.2)}/>`);
  o.push(`<path d="M${nx - 5.5} ${ny + 4} h11" stroke="${OL}" stroke-width="1.4" opacity=".5"/>`);
  // thân
  o.push(`<rect x="${X}" y="${Y}" width="${bw}" height="${bh}" rx="${rx}" fill="${c[0]}"/>`);
  o.push(`<path d="M${X} ${Y + bh - 9} h${bw} v${9 - rx} a${rx} ${rx} 0 0 1 -${rx} ${rx} h-${bw - 2 * rx} a${rx} ${rx} 0 0 1 -${rx} -${rx} Z" fill="${c[1]}"/>`);
  o.push(`<rect x="${X}" y="${Y}" width="${bw}" height="${bh}" rx="${rx}" fill="none" ${sw(2.6)}/>`);
  o.push(`<rect x="${X + 4}" y="${Y + 3.5}" width="${Math.min(bw - 10, type === "std" ? 12 : 26)}" height="3.4" rx="1.7" fill="${c[2]}" opacity=".9"/>`);
  if (type === "std") {
    o.push(`<path d="M${x - 6} ${y - 2} h12 M${x - 6} ${y + 2} h12" stroke="${c[1]}" stroke-width="1.6" stroke-linecap="round"/>`);
  } else if (type === "fat") {
    for (let i = 0; i < 5; i++) o.push(`<path d="M${X + 14 + i * 7} ${Y + 10} v9" stroke="${c[1]}" stroke-width="2" stroke-linecap="round"/>`);
    o.push(`<path d="M${x + 14} ${y - 7} l-5 8 h5 l-3 7 l8 -10 h-5 l3 -5 Z" fill="${c[2]}" ${sw(1.2)}/>`);
    o.push(`<circle cx="${X + bw - 11}" cy="${Y + 9}" r="2.6" fill="#5cff8a" ${sw(1)}/>`);
  } else {
    // cục sạc: tia sét + đèn báo + khía tản nhiệt
    const d = type === "wide" ? 1 : -1;
    const mx = x + d * 22;
    o.push(`<path d="M${mx + 1} ${y - 8} l-5 8 h5 l-3 7 l8 -10 h-5 l3 -5 Z" fill="${c[2]}" ${sw(1.2)}/>`);
    for (let i = 0; i < 3; i++) o.push(`<path d="M${x + d * (36 + i * 6)} ${y - 4} v8" stroke="${c[1]}" stroke-width="1.8" stroke-linecap="round"/>`);
    o.push(`<circle cx="${x + d * 2}" cy="${y - 6}" r="2.2" fill="#5cff8a" ${sw(1)}/>`);
  }
  return o.join("");
}
