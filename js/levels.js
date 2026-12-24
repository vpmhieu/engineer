// =====================================================================
//  Dữ liệu linh kiện + 20 màn chơi "Kỹ sư điện bất đắc dĩ"
//  - kind "comb": mạch tổ hợp, kiểm tra toàn bộ bảng chân lý từ logic(i)
//  - kind "seq" : mạch tuần tự (có nhịp / trạng thái), kiểm tra theo kịch bản
// =====================================================================

export const GATES = {
  AND: {
    label: "Khóa an toàn",
    icon: "🔒",
    ins: 2,
    color: "#3b82f6",
    fn: (a, b) => a & b,
    desc: "AND — chỉ có điện ra khi CẢ HAI đầu vào cùng có điện.",
  },
  OR: {
    label: "Nối song song",
    icon: "🔀",
    ins: 2,
    color: "#22c55e",
    fn: (a, b) => a | b,
    desc: "OR — có điện ra khi ÍT NHẤT MỘT đầu vào có điện.",
  },
  NOT: {
    label: "Rơ-le đảo",
    icon: "🔄",
    ins: 1,
    color: "#f97316",
    fn: (a) => a ^ 1,
    desc: "NOT — đảo ngược: vào có điện thì ra mất điện, và ngược lại.",
  },
  XOR: {
    label: "Công tắc đảo chiều",
    icon: "🔁",
    ins: 2,
    color: "#a855f7",
    fn: (a, b) => a ^ b,
    desc: "XOR — có điện khi ĐÚNG MỘT trong hai đầu vào có điện (hai đầu khác nhau).",
  },
  NAND: {
    label: "Cầu dao chống quên",
    icon: "🛡️",
    ins: 2,
    color: "#ef4444",
    fn: (a, b) => (a & b) ^ 1,
    desc: "NAND — ngược của AND: chỉ mất điện khi cả hai đầu vào cùng có điện.",
  },
  NOR: {
    label: "Cảm biến vắng",
    icon: "🚫",
    ins: 2,
    color: "#14b8a6",
    fn: (a, b) => (a | b) ^ 1,
    desc: "NOR — chỉ có điện khi CẢ HAI đầu vào đều mất điện.",
  },
  DELAY: {
    label: "Rơ-le trễ",
    icon: "⏱️",
    ins: 1,
    color: "#eab308",
    delay: true,
    fn: (a) => a,
    desc: "DELAY — đầu ra = giá trị đầu vào ở NHỊP TRƯỚC (nhớ 1 nhịp).",
  },
};

export const CHAPTERS = [
  { n: 1, name: "Nhà ở & Dây điện cơ bản", desc: "Làm quen trạng thái & đảo chiều" },
  { n: 2, name: "Khu dịch vụ & An toàn cá nhân", desc: "Bắt đầu có “tính mạng” & xung đột" },
  { n: 3, name: "Công trình thương mại", desc: "Đa tầng, ưu tiên tải & khóa liên động" },
  { n: 4, name: "Ác mộng kỹ sư", desc: "Hồi tiếp, đa kịch bản & giới hạn linh kiện" },
  { n: 5, name: "Địa ngục kỹ sư", desc: "Màn thưởng siêu khó: hết hàng, đếm nhịp, lò hơi" },
];

const inp = (id, name, icon, on = "Bật", off = "Tắt", extra = {}) => ({ id, name, icon, on, off, ...extra });
const out = (id, name, icon, on, off, wrongOn, wrongOff) => ({ id, name, icon, on, off, wrongOn, wrongOff });
const PWR = inp("PWR", "Điện lưới (luôn có)", "🔌", "Có", "Mất", { const: 1 });
const ALL = ["AND", "OR", "NOT", "XOR", "NAND", "NOR"];

export const LEVELS = [
  // ───────────────────────────── CHƯƠNG 1 ─────────────────────────────
  {
    id: "L1",
    chapter: 1,
    title: "Cầu thang 2 lầu",
    concept: "XOR",
    place: "house",
    story:
      "Nhà ống 2 lầu, đèn cầu thang có 2 công tắc: một ở Lầu 1, một ở Lầu 2. Bấm ở đâu thì đèn cũng phải ĐỔI trạng thái — đang tắt thì bật, đang bật thì tắt.",
    rules: [
      "Cả 2 công tắc cùng tắt → đèn tắt.",
      "Gạt 1 công tắc bất kỳ → đèn đổi trạng thái.",
      "Lầu 1 bật rồi, lên Lầu 2 gạt tiếp → đèn phải TẮT.",
    ],
    hint: "Đèn sáng khi 2 công tắc ở trạng thái KHÁC nhau. Đó chính là “công tắc đảo chiều” (XOR). Kéo dây từ chấm tròn bên phải nguồn vào chấm bên trái linh kiện.",
    inputs: [inp("A", "Công tắc Lầu 1", "🎚️"), inp("B", "Công tắc Lầu 2", "🎚️")],
    outputs: [
      out(
        "Y",
        "Đèn cầu thang",
        "💡",
        "Sáng",
        "Tắt",
        "Lầu 1 bật, lên Lầu 2 bấm tắt mà đèn vẫn sáng trưng! Cả nhà thức trắng vì chói mắt.",
        "Đèn tắt ngúm, người đi xuống cầu thang vấp ngã lăn quay."
      ),
    ],
    tools: ["AND", "OR", "NOT", "XOR"],
    maxGates: 4,
    par: 1,
    kind: "comb",
    logic: (i) => ({ Y: i.A ^ i.B }),
    scene: { floors: [[{ name: "Lầu 2", items: ["B"] }], [{ name: "Cầu thang", items: ["Y"] }], [{ name: "Lầu 1", items: ["A"] }]] },
  },
  {
    id: "L2",
    chapter: 1,
    title: "Phòng ngủ & Ban công",
    concept: "AND + NOT",
    place: "house",
    story:
      "Chủ nhà hay quên đóng cửa ban công khi bật máy lạnh. Máy lạnh chỉ được chạy khi có lệnh từ remote VÀ cửa ban công đang ĐÓNG.",
    rules: ["Remote bật + cửa đóng → máy lạnh chạy.", "Cửa ban công mở → máy lạnh phải dừng, dù remote đang bật.", "Remote tắt → máy lạnh dừng."],
    hint: "Cảm biến cửa báo 1 khi cửa MỞ. Bạn cần “đảo” tín hiệu cửa trước khi đưa vào khóa an toàn (AND).",
    inputs: [inp("P", "Remote máy lạnh", "📱"), inp("D", "Cảm biến cửa ban công", "🚪", "Mở", "Đóng")],
    outputs: [
      out(
        "AC",
        "Máy lạnh",
        "❄️",
        "Chạy",
        "Dừng",
        "Máy lạnh tự chạy khi không ai bật, tốn điện như ăn cướp.",
        "Chủ nhà bấm remote mà máy lạnh im re. Nóng 38 độ, chủ nhà gọi thợ khác."
      ),
    ],
    tools: ["AND", "OR", "NOT", "NAND", "NOR"],
    maxGates: 3,
    par: 2,
    kind: "comb",
    logic: (i) => ({ AC: i.P & (i.D ^ 1) }),
    accidents: [
      {
        when: (i, o) => o.AC && i.D,
        icon: "🤧",
        msg: "Cửa ban công mở toang mà máy lạnh vẫn chạy: hơi lạnh bay hết ra ngoài, hóa đơn điện đỏ rực, chủ nhà hắt hơi liên tục!",
      },
    ],
    scene: { roof: true, floors: [[{ name: "Phòng ngủ", items: ["P", "AC"] }, { name: "Ban công", items: ["D"] }]] },
  },
  {
    id: "L3",
    chapter: 1,
    title: "Bếp nhỏ & Máy hút mùi",
    concept: "OR + Trễ",
    place: "house",
    kind: "seq",
    story:
      "Bếp từ bật thì máy hút mùi phải tự chạy theo. Tắt bếp xong vẫn còn khói, nên máy hút mùi phải chạy THÊM 1 nhịp nữa mới nghỉ. Đèn bếp sáng khi bật công tắc hoặc khi đang nấu.",
    rules: [
      "Máy hút mùi chạy khi bếp từ đang bật.",
      "Tắt bếp → máy hút mùi chạy nốt 1 nhịp rồi mới dừng.",
      "Đèn bếp sáng khi bật công tắc đèn HOẶC khi bếp đang nấu.",
    ],
    hint: "Rơ-le trễ (DELAY) cho bạn biết “nhịp trước bếp có bật không”. Máy hút mùi = bếp bây giờ HOẶC bếp nhịp trước.",
    inputs: [inp("S", "Bếp từ", "🍳"), inp("L", "Công tắc đèn bếp", "🎚️")],
    outputs: [
      out(
        "F",
        "Máy hút mùi",
        "🌀",
        "Chạy",
        "Dừng",
        "Máy hút mùi gầm rú cả đêm dù không nấu, hàng xóm tưởng có máy bay hạ cánh.",
        "Quên nối nhánh phụ: khói phủ kín bếp, chuông báo cháy kêu inh ỏi!"
      ),
      out("K", "Đèn bếp", "💡", "Sáng", "Tắt", "Đèn bếp sáng cả đêm, muỗi kéo đến họp lớp.", "Nấu ăn trong bóng tối, cho nhầm đường thành muối."),
    ],
    tools: ["AND", "OR", "NOT", "DELAY"],
    maxGates: 4,
    par: 3,
    seqs: [
      { name: "Nấu canh chiều", steps: [[0, 0], [1, 0], [1, 0], [0, 0], [0, 0]] },
      { name: "Nấu mì đêm khuya", steps: [[0, 1], [1, 1], [0, 1], [0, 0], [1, 0], [0, 0], [0, 1]] },
    ],
    ref: (i, m) => {
      const d = m.d | 0;
      m.d = i.S;
      return { F: i.S | d, K: i.L | i.S };
    },
    scene: { roof: true, floors: [[{ name: "Bếp", items: ["S", "F"] }, { name: "Cửa bếp", items: ["L", "K"] }]] },
  },

  // ───────────────────────────── CHƯƠNG 2 ─────────────────────────────
  {
    id: "L4",
    chapter: 2,
    title: "Nhà tắm “tử thần”",
    concept: "Khóa chéo",
    place: "house",
    story:
      "Bình nóng lạnh và máy sấy tóc dùng chung 1 ổ điện yếu. Thêm nữa, theo kinh nghiệm “sống còn”: đang tắm thì phải NGẮT điện bình nóng lạnh và không được dùng máy sấy.",
    rules: [
      "Bình nóng lạnh chạy khi bật công tắc VÀ không có người dưới vòi sen.",
      "Máy sấy chạy khi bật, KHÔNG có người đang tắm, VÀ bình nóng lạnh không bật (ổ yếu, bình được ưu tiên).",
      "Đèn cảnh báo quá tải sáng khi cả 2 công tắc cùng được bật.",
    ],
    hint: "Có 3 đầu ra độc lập. “Cảm biến vắng” (NOR) rất hợp cho máy sấy: chỉ cho chạy khi bình KHÔNG bật VÀ không có người tắm.",
    inputs: [
      inp("W", "Công tắc bình nóng lạnh", "🎚️"),
      inp("H", "Công tắc máy sấy tóc", "🎚️"),
      inp("P", "Có người dưới vòi sen", "🚿", "Có", "Không"),
    ],
    outputs: [
      out("WH", "Bình nóng lạnh", "♨️", "Chạy", "Ngắt", "Bình nóng lạnh tự bật, nước sôi sùng sục trong bình.", "Tắm nước lạnh giữa mùa đông Hà Nội. Run cầm cập!"),
      out("HD", "Máy sấy tóc", "💨", "Chạy", "Ngắt", "Máy sấy tự chạy khi không ai cầm, cháy xém cái khăn tắm.", "Tóc ướt đi làm, sếp hỏi: “Mới đi bơi à?”"),
      out("WARN", "Đèn cảnh báo quá tải", "🚨", "Nháy", "Tắt", "Đèn cảnh báo nhấp nháy vô cớ, cả nhà tưởng nhà bị ma ám.", "Không có đèn cảnh báo, cả nhà không hiểu vì sao máy sấy “chết”."),
    ],
    tools: ALL,
    maxGates: 7,
    par: 5,
    kind: "comb",
    logic: (i) => ({ WH: i.W & (i.P ^ 1), HD: i.H & (i.W ^ 1) & (i.P ^ 1), WARN: i.W & i.H }),
    accidents: [
      { when: (i, o) => o.WH && i.P, icon: "⚡", msg: "Bình nóng lạnh vẫn cắm điện khi đang tắm: rò điện, người tắm bị giật tê tái! Nhớ: ngắt bình trước khi tắm." },
      { when: (i, o) => o.HD && i.P, icon: "💦", msg: "Máy sấy tóc chạy khi người còn đang tắm ướt sũng… suýt nữa thì lên bản tin thời sự!" },
      { when: (i, o) => o.WH && o.HD, icon: "🔥", msg: "Bình nóng lạnh + máy sấy cùng chạy trên 1 ổ yếu: sập cầu dao, ổ điện cháy đen!" },
    ],
    scene: { roof: true, floors: [[{ name: "Nhà tắm", items: ["P", "W", "WH"] }, { name: "Bàn trang điểm", items: ["H", "HD", "WARN"] }]] },
  },
  {
    id: "L5",
    chapter: 2,
    title: "Phòng vệ sinh công cộng",
    concept: "OR + Giữ 2 nhịp",
    place: "service",
    kind: "seq",
    story:
      "Quạt thông gió phải chạy khi có người trong phòng HOẶC đèn đang bật. Người ra rồi, quạt phải chạy thêm 2 nhịp để xử lý “mùi kỷ niệm”.",
    rules: [
      "Đèn sáng khi có người HOẶC bật công tắc.",
      "Biển “Có người” sáng đúng lúc có người bên trong.",
      "Quạt chạy khi có người, khi đèn bật, và thêm 2 nhịp sau khi người ra.",
    ],
    hint: "Nối 2 rơ-le trễ nối tiếp nhau: cái thứ nhất nhớ “1 nhịp trước”, cái thứ hai nhớ “2 nhịp trước”.",
    inputs: [inp("M", "Cảm biến người", "🚶", "Có", "Không"), inp("L", "Công tắc đèn", "🎚️")],
    outputs: [
      out("LT", "Đèn phòng", "💡", "Sáng", "Tắt", "Đèn sáng cả đêm trong phòng trống, ban quản lý xót tiền điện.", "Khách đang ngồi thì đèn tắt phụt. Hoảng loạn trong bóng tối!"),
      out("FAN", "Quạt thông gió", "🌀", "Chạy", "Dừng", "Quạt chạy không ngừng nghỉ, cuốn bay cả cuộn giấy vệ sinh.", "Quạt tắt quá sớm, khách bước ra để lại “mùi kỷ niệm” cho người sau."),
      out("BUSY", "Biển “Có người”", "🚻", "Sáng", "Tắt", "Biển báo “Có người” sáng mãi, khách nhịn đến tím mặt.", "Biển báo tắt, khách sau xông vào phòng đang có người. Ngượng chín mặt!"),
    ],
    tools: ["AND", "OR", "NOT", "DELAY"],
    maxGates: 6,
    par: 5,
    seqs: [
      { name: "Khách vội", steps: [[0, 0], [1, 0], [1, 0], [0, 0], [0, 0], [0, 0], [0, 0]] },
      { name: "Bật đèn rồi quên", steps: [[1, 0], [0, 1], [0, 0], [0, 0], [1, 1], [0, 0], [1, 0], [0, 0], [0, 0], [0, 0]] },
    ],
    ref: (i, m) => {
      const d1 = m.d1 | 0,
        d2 = m.d2 | 0;
      m.d2 = d1;
      m.d1 = i.M;
      return { LT: i.L | i.M, FAN: i.M | i.L | d1 | d2, BUSY: i.M };
    },
    scene: { floors: [[{ name: "Buồng vệ sinh", items: ["M", "FAN"] }, { name: "Cửa ra vào", items: ["L", "LT", "BUSY"] }]] },
  },
  {
    id: "L6",
    chapter: 2,
    title: "Cửa tiệm tạp hóa",
    concept: "Hai nguồn điện",
    place: "shop",
    story:
      "Tiệm tạp hóa có 2 nguồn riêng: điện lưới và máy phát mini. Tủ mát lúc nào cũng phải có điện từ ĐÚNG MỘT nguồn. Ban đêm bật bảng hiệu, ban đêm mà cửa mở thì reo chuông.",
    rules: [
      "Có điện lưới → đóng cầu dao lưới. Mất điện lưới → đóng cầu dao máy phát.",
      "KHÔNG BAO GIỜ đóng cả 2 cầu dao cùng lúc (chập nguồn), cũng không được ngắt cả 2.",
      "Bảng hiệu sáng khi trời tối VÀ có điện lưới (máy phát mini không gánh nổi).",
      "Chuông reo khi trời tối VÀ cửa mở.",
    ],
    hint: "Một nguồn có thể nối thẳng vào thiết bị mà không cần linh kiện. Cầu dao máy phát là “ngược” của điện lưới.",
    inputs: [inp("N", "Trời tối", "🌙", "Đêm", "Ngày"), inp("D", "Cảm biến cửa", "🚪", "Mở", "Đóng"), inp("G", "Điện lưới", "🔌", "Có", "Mất")],
    outputs: [
      out("K1", "Cầu dao điện lưới", "🔛", "Đóng", "Ngắt", "Đóng cầu dao lưới khi lưới mất điện: hàng xóm sửa điện bị giật!", "Có điện lưới mà không dùng, máy phát chạy hao xăng."),
      out("K2", "Cầu dao máy phát", "⛽", "Đóng", "Ngắt", "Chạy máy phát khi có điện lưới, khói mù mịt cả tiệm.", "Mất điện mà máy phát không chạy, tủ mát tắt ngấm."),
      out("SIGN", "Bảng hiệu", "🪧", "Sáng", "Tắt", "Bảng hiệu sáng choang giữa trưa nắng, tiền điện đội lên.", "Tối om, khách tưởng tiệm đóng cửa, đi mua chỗ khác."),
      out("BELL", "Chuông cửa", "🔔", "Reo", "Im", "Chuông reo inh ỏi cả ngày, bà chủ muốn đập chuông.", "Trộm lẻn vào lúc nửa đêm mà chuông không kêu."),
    ],
    tools: ["AND", "OR", "NOT", "XOR", "NOR"],
    maxGates: 4,
    par: 3,
    kind: "comb",
    logic: (i) => ({ K1: i.G, K2: i.G ^ 1, SIGN: i.N & i.G, BELL: i.N & i.D }),
    accidents: [
      { when: (i, o) => o.K1 && o.K2, icon: "💥", msg: "Đóng cả 2 cầu dao: chập điện lưới với máy phát! Máy phát nổ đùng, cả xóm mất điện." },
      { when: (i, o) => !o.K1 && !o.K2, icon: "🍦", msg: "Cả 2 cầu dao đều ngắt: tủ mát tắt ngấm, kem chảy thành nước, bà chủ khóc ròng." },
      { when: (i, o) => o.SIGN && !i.G, icon: "🔋", msg: "Bật bảng hiệu bằng máy phát mini: máy phát quá tải, tủ mát tắt theo." },
    ],
    scene: { roof: true, floors: [[{ name: "Mặt tiền", items: ["N", "SIGN", "D", "BELL"] }, { name: "Kho sau", items: ["G", "K1", "K2"] }]] },
  },

  // ───────────────────────────── CHƯƠNG 3 ─────────────────────────────
  {
    id: "L7",
    chapter: 3,
    title: "Văn phòng 3 tầng",
    concept: "Cắt tải ưu tiên",
    place: "office",
    story:
      "Tổng công suất chỉ đủ cho 2 trong 3 khu: Server, Máy lạnh, Máy pha cà phê. Server phải luôn sống. Máy lạnh và máy pha cà phê phải nhường nhau.",
    rules: [
      "Server LUÔN có điện.",
      "Máy lạnh và cà phê KHÔNG được chạy cùng lúc.",
      "Chỉ một bên yêu cầu → cho bên đó chạy.",
      "Cả hai cùng yêu cầu: giờ cao điểm ưu tiên máy lạnh, ngoài giờ ưu tiên cà phê.",
    ],
    hint: "Máy pha cà phê bị chặn chỉ khi “máy lạnh yêu cầu VÀ đang cao điểm” — đó là một NAND. Máy lạnh bị chặn khi “cà phê yêu cầu VÀ KHÔNG cao điểm”.",
    inputs: [PWR, inp("A", "Yêu cầu máy lạnh", "🥵", "Có", "Không"), inp("C", "Yêu cầu cà phê", "😴", "Có", "Không"), inp("P", "Giờ cao điểm", "⏰", "Có", "Không")],
    outputs: [
      out("SRV", "Server", "🖥️", "Chạy", "Sập", "", "Server mất điện! Sếp gọi lúc 3 giờ sáng hỏi “sao web sập?”"),
      out("AC", "Máy lạnh", "❄️", "Chạy", "Dừng", "Máy lạnh tự bật lạnh buốt, kế toán phải đắp chăn.", "Văn phòng nóng như lò bánh mì, nhân viên làm việc cởi áo."),
      out("CF", "Máy pha cà phê", "☕", "Chạy", "Dừng", "Máy pha cà phê tự chạy, cà phê tràn lênh láng ra sàn.", "Thiếu cà phê, cả phòng ngủ gục lúc 10 giờ sáng."),
    ],
    tools: ALL,
    maxGates: 7,
    par: 5,
    kind: "comb",
    logic: (i) => ({ SRV: 1, AC: i.A & ((i.C ^ 1) | i.P), CF: i.C & ((i.A ^ 1) | (i.P ^ 1)) }),
    accidents: [
      { when: (i, o) => !o.SRV, icon: "☎️", msg: "Server mất điện! Sếp gọi lúc 3 giờ sáng hỏi “sao web sập?”. Cả team trực đêm." },
      { when: (i, o) => o.AC && o.CF, icon: "🔥", msg: "Cả 3 khu cùng chạy: quá tải, cầu chì cháy, server sập, công ty mất file báo cáo quý!" },
    ],
    scene: {
      floors: [
        [{ name: "Tầng 3 – Phòng server", items: ["PWR", "SRV"] }],
        [{ name: "Tầng 2 – Văn phòng", items: ["A", "AC", "P"] }],
        [{ name: "Tầng 1 – Pantry", items: ["C", "CF"] }],
      ],
    },
  },
  {
    id: "L8",
    chapter: 3,
    title: "Phòng thí nghiệm 2 lớp cửa",
    concept: "XOR + Khẩn cấp",
    place: "lab",
    story:
      "Phòng sạch có cửa ngoài và cửa trong. Chỉ được mở 1 trong 2 cửa tại một thời điểm. Nếu cả hai cùng bấm → không mở cửa nào. Nút “Khóa khẩn cấp” ghi đè mọi thứ.",
    rules: [
      "Chỉ một nút mở được bấm → mở đúng cửa đó.",
      "Cả hai nút cùng bấm → cả hai cửa đều đóng.",
      "Khóa khẩn cấp bật → mọi cửa đóng, còi báo động hú.",
      "Đèn “Đang mở cửa” sáng khi có bất kỳ cửa nào đang mở.",
    ],
    hint: "Tín hiệu “được phép mở” = (đúng 1 nút được bấm) VÀ (không khẩn cấp). Sau đó mỗi cửa = “được phép” VÀ nút của nó.",
    inputs: [inp("O", "Nút mở cửa ngoài", "🔘", "Bấm", "Nhả"), inp("I", "Nút mở cửa trong", "🔘", "Bấm", "Nhả"), inp("E", "Khóa khẩn cấp", "🛑", "Bật", "Tắt")],
    outputs: [
      out("DO", "Cửa ngoài", "🚪", "Mở", "Đóng", "Cửa ngoài tự mở khi không ai bấm, bụi bay vào phòng sạch.", "Nhà khoa học bị nhốt ngoài hành lang, mẫu thí nghiệm hỏng hết."),
      out("DI", "Cửa trong", "🚪", "Mở", "Đóng", "Cửa trong tự mở toang, vi khuẩn tràn sang phòng đệm.", "Nhà khoa học bị nhốt trong kho lạnh, thành kem que."),
      out("LAMP", "Đèn “Đang mở cửa”", "🟡", "Sáng", "Tắt", "Đèn báo sáng khi mọi cửa đang đóng, bảo vệ chạy tới chạy lui.", "Cửa đang mở mà đèn báo tắt, bảo vệ không biết gì."),
      out("SIREN", "Còi báo động", "📢", "Hú", "Im", "Còi hú vô cớ, cả viện sơ tán ra đường.", "Có sự cố mà còi im lặng như tờ."),
    ],
    tools: ALL,
    maxGates: 6,
    par: 5,
    kind: "comb",
    logic: (i) => {
      const ok = (i.O ^ i.I) & (i.E ^ 1);
      return { DO: ok & i.O, DI: ok & i.I, LAMP: ok, SIREN: i.E };
    },
    accidents: [
      { when: (i, o) => o.DO && o.DI, icon: "☣️", msg: "Mở cả 2 lớp cửa cùng lúc: mất áp suất, khí độc tràn ra hành lang!" },
      { when: (i, o) => (o.DO || o.DI) && i.E, icon: "🧟", msg: "Đã bấm khóa khẩn cấp mà cửa vẫn mở: mẫu virus zombie thoát ra ngoài!" },
    ],
    scene: { floors: [[{ name: "Hành lang", items: ["O", "DO"] }, { name: "Phòng đệm", items: ["E", "SIREN", "LAMP"] }, { name: "Phòng sạch", items: ["I", "DI"] }]] },
  },
  {
    id: "L9",
    chapter: 3,
    title: "Rạp chiếu phim mini",
    concept: "3 kênh ánh sáng",
    place: "cinema",
    story:
      "Khi máy chiếu chạy: đèn trần phải tắt, đèn lối đi sáng mờ. Đèn thoát hiểm luôn sáng bất kể cúp điện — dùng điện lưới khi có, chuyển sang pin khi mất. Không bao giờ nối pin song song với lưới.",
    rules: [
      "Đèn trần sáng khi bật công tắc, có điện lưới, VÀ máy chiếu đang tắt.",
      "Đèn lối đi sáng khi máy chiếu chạy HOẶC khi cúp điện (chạy pin dẫn khách ra).",
      "Đèn thoát hiểm: có lưới → dùng nhánh lưới; mất lưới → dùng nhánh pin. Luôn đúng 1 nhánh.",
    ],
    hint: "Đèn trần cần “có lưới VÀ máy chiếu tắt”. Thử NOR giữa “máy chiếu” và “mất lưới” xem sao.",
    inputs: [inp("G", "Điện lưới", "🔌", "Có", "Mất"), inp("P", "Máy chiếu", "📽️", "Chạy", "Tắt"), inp("L", "Công tắc đèn trần", "🎚️")],
    outputs: [
      out("CEIL", "Đèn trần", "💡", "Sáng", "Tắt", "Đèn trần tự sáng khi không ai bật, phá hỏng không khí buổi chiếu.", "Bật công tắc mà đèn trần không sáng, nhân viên dọn rạp trong bóng tối."),
      out("AISLE", "Đèn lối đi", "🕯️", "Sáng mờ", "Tắt", "Đèn lối đi sáng khi chưa chiếu phim, lãng phí pin dự phòng.", "Khách đi vệ sinh giữa phim, vấp ngã đổ cả ly nước ngọt."),
      out("EXG", "Đèn thoát hiểm (nhánh lưới)", "🟩", "Sáng", "Tắt", "", ""),
      out("EXB", "Đèn thoát hiểm (nhánh pin)", "🔋", "Sáng", "Tắt", "", ""),
    ],
    tools: ALL,
    maxGates: 6,
    par: 4,
    kind: "comb",
    logic: (i) => ({ CEIL: i.G & i.L & (i.P ^ 1), AISLE: i.P | (i.G ^ 1), EXG: i.G, EXB: i.G ^ 1 }),
    accidents: [
      { when: (i, o) => o.EXG && o.EXB, icon: "🔋", msg: "Nối pin dự phòng song song với điện lưới: pin phồng rồi nổ “bụp”!" },
      { when: (i, o) => !o.EXG && !o.EXB, icon: "😱", msg: "Đèn thoát hiểm tắt ngúm: khán giả mò mẫm trong bóng tối, giẫm lên nhau tìm lối ra." },
      { when: (i, o) => o.EXG && !i.G, icon: "🌑", msg: "Đèn thoát hiểm vẫn bám nhánh lưới khi cúp điện → tắt ngấm. Khán giả hoảng loạn!" },
      { when: (i, o) => o.CEIL && i.P, icon: "🍿", msg: "Đèn trần bật sáng giữa cảnh hay nhất, khán giả ném bỏng ngô lên màn hình!" },
    ],
    scene: { floors: [[{ name: "Phòng máy", items: ["G", "P", "EXG", "EXB"] }, { name: "Khán phòng", items: ["L", "CEIL", "AISLE"] }]] },
  },
  {
    id: "L10",
    chapter: 3,
    title: "Bãi giữ xe tầng hầm",
    concept: "Thông gió CO + Barrier",
    place: "garage",
    story:
      "Cảm biến khói/CO vượt ngưỡng → quạt hút chạy tối đa và cấm barrier mở cho xe mới vào. Riêng xe cứu hỏa thì luôn được vào.",
    rules: [
      "Có khói → quạt chạy chế độ TỐI ĐA; không khói → chế độ THƯỜNG. Luôn đúng 1 chế độ.",
      "Barrier mở khi: có xe đến VÀ hầm chưa đầy VÀ không có khói.",
      "Xe cứu hỏa đến → barrier luôn mở.",
      "Đèn đỏ “Không vào” sáng khi hầm đầy HOẶC có khói.",
    ],
    hint: "“Hầm chưa đầy VÀ không có khói” chính là NOR của hai cảm biến đó.",
    inputs: [
      inp("S", "Cảm biến khói/CO", "💨", "Vượt ngưỡng", "Bình thường"),
      inp("C", "Xe đến cổng", "🚗", "Có", "Không"),
      inp("F", "Hầm đã đầy", "🅿️", "Đầy", "Còn chỗ"),
      inp("K", "Xe cứu hỏa", "🚒", "Đến", "Không"),
    ],
    outputs: [
      out("FMAX", "Quạt hút tối đa", "🌪️", "Chạy", "Dừng", "", ""),
      out("FLOW", "Quạt chế độ thường", "🌀", "Chạy", "Dừng", "", ""),
      out("GATE", "Barrier vào", "🚧", "Mở", "Đóng", "Hầm không cho vào mà barrier vẫn mở, xe chạy vòng vòng như mê cung.", "Xe đứng chờ mãi trước barrier, còi inh ỏi cả phố."),
      out("RED", "Đèn đỏ “Không vào”", "🔴", "Sáng", "Tắt", "Đèn đỏ sáng vô cớ, khách bỏ đi gửi xe chỗ khác.", "Không có đèn đỏ, tài xế cứ lao vào hầm đầy."),
    ],
    tools: ALL,
    maxGates: 6,
    par: 5,
    kind: "comb",
    logic: (i) => ({
      FMAX: i.S,
      FLOW: i.S ^ 1,
      GATE: (i.C & (i.F ^ 1) & (i.S ^ 1)) | i.K,
      RED: i.F | i.S,
    }),
    accidents: [
      { when: (i, o) => o.FMAX && o.FLOW, icon: "🔥", msg: "Bật cả 2 chế độ quạt cùng lúc: động cơ quạt cháy khét lẹt!" },
      { when: (i, o) => !o.FMAX && i.S, icon: "😵", msg: "Có khói mà quạt hút không chạy hết công suất: cả hầm mù mịt, tài xế ho sặc sụa." },
      { when: (i, o) => !o.FMAX && !o.FLOW, icon: "🥵", msg: "Cả 2 chế độ quạt đều tắt: hầm ngột ngạt, khí CO tích tụ dần…" },
      { when: (i, o) => o.GATE && i.S && !i.K, icon: "🚗", msg: "Hầm đang ngạt khói mà barrier vẫn mở cho xe mới vào: kẹt xe dưới hầm đầy khói!" },
      { when: (i, o) => !o.GATE && i.K, icon: "🚒", msg: "Xe cứu hỏa bị barrier chặn ngoài cổng, lính cứu hỏa phải trèo rào vào dập lửa!" },
    ],
    scene: { floors: [[{ name: "Cổng vào", items: ["C", "K", "GATE", "RED"] }], [{ name: "Tầng hầm B1", items: ["S", "F", "FMAX", "FLOW"] }]] },
  },

  // ───────────────────────────── CHƯƠNG 4 ─────────────────────────────
  {
    id: "L11",
    chapter: 4,
    title: "Thang máy chung cư khi có cháy",
    concept: "Ưu tiên tuyệt đối",
    place: "tower",
    story:
      "Hệ thống thang máy được test qua 3 kịch bản liên tiếp: (1) Bình thường, (2) Mất điện lưới, (3) Báo cháy. Nối sai một nhánh NOT/AND là cư dân bị kẹt ở tầng 12.",
    rules: [
      "UPS bật khi mất điện lưới.",
      "Thang chạy theo lệnh gọi chỉ khi: có lệnh gọi, có điện lưới, và KHÔNG báo cháy.",
      "Báo cháy: thang ngừng nhận lệnh, chạy về tầng 1 (nếu chưa ở tầng 1).",
      "Cửa: khi báo cháy chỉ tự mở khi đã ở tầng 1 (bỏ qua nút mở cửa). Không báo cháy → cửa mở theo nút mở cửa.",
    ],
    hint: "Cửa thang là một “bộ chọn”: nếu cháy thì lấy tín hiệu “ở tầng 1”, nếu không thì lấy tín hiệu “nút mở cửa”. Có cách làm bằng 3 linh kiện: XOR – AND – XOR.",
    inputs: [
      inp("G", "Điện lưới", "🔌", "Có", "Mất"),
      inp("F", "Báo cháy", "🔥", "Có", "Không"),
      inp("R", "Có lệnh gọi tầng", "🛎️", "Có", "Không"),
      inp("T1", "Thang đang ở tầng 1", "1️⃣", "Đúng", "Sai"),
      inp("O", "Nút mở cửa trong cabin", "↔️", "Bấm", "Nhả"),
    ],
    outputs: [
      out("UPS", "Bộ lưu điện UPS", "🔋", "Bật", "Tắt", "UPS bật khi đang có điện lưới, ắc quy chai sạch.", ""),
      out("RUN", "Chạy theo lệnh gọi", "🛗", "Chạy", "Dừng", "Thang tự chạy khi không ai gọi, cư dân tưởng thang có ma.", "Bấm gọi mãi mà thang không tới, cư dân leo bộ 12 tầng."),
      out("HOME", "Chạy về tầng 1", "⏬", "Chạy", "Dừng", "Thang tự lao về tầng 1 khi không có cháy, cư dân lỡ hết việc.", "Báo cháy mà thang không về tầng 1: cư dân bị kẹt ở tầng 12 suốt 3 tiếng!"),
      out("OPEN", "Mở cửa thang", "🚪", "Mở", "Đóng", "Cửa thang tự mở khi đang chạy, ai nấy hồn vía lên mây.", "Bấm mở cửa mà cửa trơ trơ, bà cụ lỡ chuyến chợ sáng."),
    ],
    tools: ALL,
    maxGates: 10,
    par: 8,
    kind: "comb",
    group: (i) => (i.F ? "③ Báo cháy" : i.G ? "① Bình thường" : "② Mất điện lưới"),
    logic: (i) => ({
      UPS: i.G ^ 1,
      RUN: i.R & i.G & (i.F ^ 1),
      HOME: i.F & (i.T1 ^ 1),
      OPEN: i.F ? i.T1 : i.O,
    }),
    accidents: [
      { when: (i, o) => !o.UPS && !i.G, icon: "🌑", msg: "Mất điện mà UPS không bật: cabin tối om, cư dân kẹt cứng giữa 2 tầng." },
      { when: (i, o) => o.RUN && i.F, icon: "🔥", msg: "Đang báo cháy mà thang vẫn nhận lệnh gọi: chở cư dân lên thẳng tầng đang cháy!" },
      { when: (i, o) => o.RUN && !i.G, icon: "🪫", msg: "Mất điện lưới mà thang vẫn chạy chở khách bằng UPS: UPS cạn giữa chừng, kẹt giữa 2 tầng." },
      { when: (i, o) => o.OPEN && i.F && !i.T1, icon: "😵‍💫", msg: "Cửa thang mở ra hành lang tầng 12 đầy khói đặc!" },
      { when: (i, o) => !o.OPEN && i.F && i.T1, icon: "🚪", msg: "Báo cháy, thang đã về tầng 1 mà cửa không mở: cư dân đập cửa kêu cứu!" },
    ],
    scene: {
      floors: [
        [{ name: "Tầng 12", items: ["R", "O"] }],
        [{ name: "Giếng thang", items: ["RUN", "HOME", "OPEN"] }],
        [{ name: "Tầng 1 – Phòng kỹ thuật", items: ["G", "F", "T1", "UPS"] }],
      ],
    },
  },
  {
    id: "L12",
    chapter: 4,
    title: "Tòa nhà bị… hack công tắc",
    concept: "Mạch tự giữ (Latch)",
    place: "tower",
    kind: "seq",
    story:
      "Hacker đã thay công tắc gạt ở sảnh bằng NÚT NHẤN NHẢ: chỉ có xung điện thoáng qua rồi mất. Bạn phải chế mạch hồi tiếp (rơ-le tự giữ) để đèn hành lang vẫn sáng sau khi người đã nhả nút. Không có rơ-le trễ!",
    rules: [
      "Nhấn nút BẬT (dù chỉ 1 nhịp) → đèn sáng và GIỮ sáng.",
      "Nhấn nút TẮT → đèn tắt và giữ tắt.",
      "Nhấn cả hai cùng lúc → nút TẮT thắng.",
      "Quạt hành lang chạy khi đèn đang sáng VÀ trời nóng.",
    ],
    hint: "Đầu ra của một linh kiện có thể nối NGƯỢC về đầu vào của linh kiện phía trước. Đèn = (nút BẬT HOẶC chính đèn) VÀ KHÔNG nút TẮT.",
    inputs: [inp("S", "Nút nhấn BẬT", "🔘", "Nhấn", "Nhả"), inp("R", "Nút nhấn TẮT", "⏹️", "Nhấn", "Nhả"), inp("T", "Trời nóng", "🌡️", "Nóng", "Mát")],
    outputs: [
      out("LT", "Đèn hành lang", "💡", "Sáng", "Tắt", "Bấm nút tắt mà đèn vẫn sáng: hacker đang chiếm quyền tòa nhà!", "Người vừa nhả nút là đèn tắt phụt, khách va vào chậu cây trong bóng tối."),
      out("FAN", "Quạt hành lang", "🌀", "Chạy", "Dừng", "Quạt chạy giữa trời mát, bảo vệ run cầm cập.", "Hành lang nóng hầm hập, cư dân than phiền ầm ĩ trên group Zalo."),
    ],
    tools: ["AND", "OR", "NOT", "NAND", "NOR"],
    maxGates: 5,
    par: 4,
    seqs: [
      { name: "Một người đi ngang qua", steps: [[0, 0, 0], [1, 0, 0], [0, 0, 0], [0, 0, 0], [0, 1, 0], [0, 0, 0]] },
      { name: "Trưa hè oi ả", steps: [[0, 0, 1], [1, 0, 1], [0, 0, 1], [0, 0, 0], [0, 0, 1], [1, 1, 1], [0, 0, 1], [1, 0, 1], [1, 0, 1], [0, 1, 0], [0, 0, 1]] },
    ],
    ref: (i, m) => {
      if (i.R) m.q = 0;
      else if (i.S) m.q = 1;
      const q = m.q | 0;
      return { LT: q, FAN: q & i.T };
    },
    scene: { floors: [[{ name: "Hành lang tầng 5", items: ["LT", "FAN", "T"] }], [{ name: "Sảnh", items: ["S", "R"] }]] },
  },
  {
    id: "L13",
    chapter: 4,
    title: "Bệnh viện mini",
    concept: "Chọn nguồn + ngân sách",
    place: "hospital",
    story:
      "Máy thở được cấp điện qua 3 nhánh: Pha A, Pha B và UPS. Hai pha lệch nhau nên TUYỆT ĐỐI không được đấu thông 2 nhánh cùng lúc. Ngân sách linh kiện rất chặt.",
    rules: [
      "Máy thở lấy nguồn theo ưu tiên: Pha A → Pha B → UPS. Luôn đúng 1 nhánh (nếu còn nguồn nào đó).",
      "Đèn mổ sáng khi đang mổ VÀ có điện lưới (pha A hoặc B) — UPS không gánh nổi đèn mổ.",
      "Đèn đội đầu khẩn cấp sáng khi đang mổ mà mất cả 2 pha.",
      "Còi báo động hú khi mất SẠCH nguồn (A, B, UPS đều không có).",
    ],
    hint: "Tính “có lưới = A HOẶC B” một lần rồi dùng lại nhiều nơi. Mẹo 3 sao: nhánh Pha B = (A HOẶC B) XOR A.",
    inputs: [
      inp("A", "Điện lưới pha A", "🅰️", "Có", "Mất"),
      inp("B", "Điện lưới pha B", "🅱️", "Có", "Mất"),
      inp("U", "UPS sẵn sàng", "🔋", "Sẵn sàng", "Hết pin"),
      inp("S", "Đang mổ", "🩺", "Đang mổ", "Không"),
    ],
    outputs: [
      out("VA", "Máy thở ← Pha A", "🫁", "Nối", "Ngắt", "Kéo điện từ pha A đang mất hoặc không cần thiết.", ""),
      out("VB", "Máy thở ← Pha B", "🫁", "Nối", "Ngắt", "Nối pha B khi không cần thiết.", ""),
      out("VU", "Máy thở ← UPS", "🫁", "Nối", "Ngắt", "Kéo điện UPS không đúng lúc: UPS kêu bíp bíp rồi tắt.", ""),
      out("OL", "Đèn mổ", "🔦", "Sáng", "Tắt", "Đèn mổ sáng trong phòng trống, phí điện bệnh viện.", "Bác sĩ đang mổ thì đèn mổ tắt, phải soi bằng đèn điện thoại!"),
      out("HL", "Đèn đội đầu khẩn cấp", "⛑️", "Sáng", "Tắt", "Đèn đội đầu sáng chói mắt bác sĩ khi không cần.", "Mất điện lưới giữa ca mổ mà đèn đội đầu không sáng: tối như hũ nút!"),
      out("AL", "Còi mất nguồn", "🚨", "Hú", "Im", "Còi hú vô cớ, cả khoa hoảng loạn chạy tán loạn.", "Mất sạch nguồn mà còi im re, không ai biết để bóp bóng tay cho bệnh nhân!"),
    ],
    tools: ALL,
    maxGates: 8,
    par: 7,
    kind: "comb",
    logic: (i) => {
      const grid = i.A | i.B;
      return {
        VA: i.A,
        VB: (i.A ^ 1) & i.B,
        VU: (grid ^ 1) & i.U,
        OL: i.S & grid,
        HL: i.S & (grid ^ 1),
        AL: (grid | i.U) ^ 1,
      };
    },
    accidents: [
      { when: (i, o) => o.VA + o.VB + o.VU >= 2, icon: "💥", msg: "Đấu thông 2 nguồn lệch pha vào máy thở: bốc khói khét lẹt, bác sĩ phải bóp bóng tay cả đêm!" },
      { when: (i, o) => (o.VA && !i.A) || (o.VB && !i.B) || (o.VU && !i.U), icon: "🪫", msg: "Máy thở được nối vào một nguồn đang MẤT điện: máy tắt ngấm!" },
      { when: (i, o) => !o.VA && !o.VB && !o.VU && (i.A || i.B || i.U), icon: "⚰️", msg: "Máy thở mất điện trong khi vẫn còn nguồn dự phòng! (May mà y tá phát hiện kịp.)" },
      { when: (i, o) => o.OL && !(i.A | i.B), icon: "🔋", msg: "Chạy đèn mổ bằng UPS: UPS quá tải, sập luôn cả máy thở!" },
    ],
    scene: {
      floors: [
        [{ name: "Phòng mổ", items: ["S", "OL", "HL"] }, { name: "Phòng hồi sức", items: ["VA", "VB", "VU"] }],
        [{ name: "Phòng điện", items: ["A", "B", "U", "AL"] }],
      ],
    },
  },
  {
    id: "L14",
    chapter: 4,
    title: "Chung cư 10 tầng giờ cao điểm",
    concept: "BOSS chương 4",
    place: "tower",
    story:
      "Boss màn chơi! 2 thang máy, cầu thang 3 chiếu nghỉ, bơm nước, sự cố chập điện tầng 7. Mọi thứ cùng lúc, ngân sách linh kiện vừa khít. Bộ test có tới 256 tình huống tự động — không có bảng đáp án, chỉ có quy tắc.",
    rules: [
      "CB tổng luôn đóng — không được làm sập cả tòa nhà.",
      "Thang 1 chạy khi được gọi.",
      "Thang 2 chạy khi được gọi, TRỪ khi thang 1 cũng đang được gọi trong giờ cao điểm quá tải.",
      "Đèn cầu thang có 3 công tắc ở 3 chiếu nghỉ: gạt BẤT KỲ công tắc nào cũng đổi trạng thái đèn (tất cả tắt → đèn tắt).",
      "Bơm nước chạy khi bể chưa đầy VÀ không quá tải giờ cao điểm.",
      "CB tầng 7 ngắt khi tầng 7 chập điện, ngược lại thì đóng.",
    ],
    hint: "Đèn cầu thang 3 công tắc = XOR nối tiếp XOR. Thang 2 bị chặn bởi một NAND. Ngân sách chỉ cho phép đúng số linh kiện tối thiểu cộng 1.",
    inputs: [
      PWR,
      inp("C1", "Gọi thang 1", "🛗", "Có", "Không"),
      inp("C2", "Gọi thang 2", "🛗", "Có", "Không"),
      inp("OV", "Cao điểm quá tải", "📈", "Có", "Không"),
      inp("S1", "Công tắc chiếu nghỉ 1", "🎚️"),
      inp("S2", "Công tắc chiếu nghỉ 2", "🎚️"),
      inp("S3", "Công tắc chiếu nghỉ 3", "🎚️"),
      inp("FULL", "Bể nước đầy", "💧", "Đầy", "Chưa"),
      inp("SH", "Tầng 7 chập điện", "⚠️", "Chập", "Ổn"),
    ],
    outputs: [
      out("MAIN", "CB tổng", "🏢", "Đóng", "Ngắt", "", "Sập CB tổng: cả 10 tầng tối om, cư dân xuống sảnh biểu tình."),
      out("E1", "Thang máy 1", "🛗", "Chạy", "Dừng", "Thang 1 tự chạy khi không ai gọi.", "Gọi thang 1 mãi không tới, cư dân leo bộ."),
      out("E2", "Thang máy 2", "🛗", "Chạy", "Dừng", "Thang 2 tự chạy khi không ai gọi.", "Gọi thang 2 mà nó đứng im, hàng người xếp dài ngoài sảnh."),
      out("STAIR", "Đèn cầu thang", "💡", "Sáng", "Tắt", "Gạt công tắc tắt đèn mà đèn vẫn sáng, cầu thang sáng cả đêm.", "Gạt công tắc mà đèn không đổi, người đi cầu thang vấp ngã."),
      out("PUMP", "Bơm nước", "🚰", "Chạy", "Dừng", "Bơm chạy sai lúc!", "Bơm không chạy, cả tòa nhà mất nước, cư dân xách xô xuống tầng trệt."),
      out("CB7", "CB tầng 7", "7️⃣", "Đóng", "Ngắt", "", "Tầng 7 không chập mà vẫn bị cắt điện, cư dân tầng 7 nổi giận."),
    ],
    tools: ALL,
    maxGates: 7,
    par: 6,
    kind: "comb",
    showTable: false,
    logic: (i) => ({
      MAIN: 1,
      E1: i.C1,
      E2: i.C2 & ((i.C1 & i.OV) ^ 1),
      STAIR: i.S1 ^ i.S2 ^ i.S3,
      PUMP: (i.FULL | i.OV) ^ 1,
      CB7: i.SH ^ 1,
    }),
    accidents: [
      { when: (i, o) => !o.MAIN, icon: "🏚️", msg: "Sập CB tổng: cả 10 tầng tối om, cư dân xuống sảnh biểu tình!" },
      { when: (i, o) => o.CB7 && i.SH, icon: "🔥", msg: "Tầng 7 chập mà vẫn đóng cầu dao: dây điện bốc cháy âm tường!" },
      { when: (i, o) => o.E1 && o.E2 && i.OV, icon: "🛗", msg: "Giờ cao điểm mà cho 2 thang cùng chạy: quá tải, cả 2 thang khựng lại giữa tầng!" },
      { when: (i, o) => o.PUMP && i.FULL, icon: "🌊", msg: "Bể đầy mà bơm vẫn chạy: nước tràn sân thượng, chảy như thác xuống tầng 10!" },
      { when: (i, o) => o.PUMP && i.OV, icon: "⚡", msg: "Bơm nước chạy đúng giờ cao điểm quá tải: nhảy aptomat, thang máy kẹt người!" },
    ],
    scene: {
      floors: [
        [{ name: "Sân thượng", items: ["FULL", "PUMP"] }],
        [{ name: "Tầng 7", items: ["SH", "CB7"] }],
        [{ name: "Cầu thang bộ", items: ["S1", "S2", "S3", "STAIR"] }],
        [{ name: "Sảnh thang máy", items: ["C1", "C2", "OV", "E1", "E2"] }],
        [{ name: "Phòng điện", items: ["PWR", "MAIN"] }],
      ],
    },
  },

  // ───────────────────────────── CHƯƠNG 5 (BONUS) ─────────────────────────────
  {
    id: "L15",
    chapter: 5,
    title: "Kho hàng chỉ còn NAND",
    concept: "Chỉ NAND",
    place: "warehouse",
    story:
      "Đợt này công ty chỉ nhập được MỘT loại rơ-le: NAND. Bạn phải dựng toàn bộ hệ thống kho bằng NAND. Gợi ý: nối cùng 1 tín hiệu vào cả 2 chân NAND sẽ thành rơ-le đảo.",
    rules: [
      "Đèn kho có 2 công tắc ở 2 đầu kho (kiểu cầu thang 2 chiều).",
      "Cửa cuốn mở khi quẹt thẻ VÀ không ở chế độ khóa đêm.",
      "Còi hú khi có kẻ phá cửa, HOẶC khi có người quẹt thẻ trong lúc khóa đêm.",
    ],
    hint: "XOR bằng NAND cần 4 cái. Tín hiệu NAND(thẻ, khóa đêm) dùng được cho CẢ cửa cuốn lẫn còi — chia sẻ nó để đạt 3 sao.",
    inputs: [
      inp("A", "Công tắc đầu kho", "🎚️"),
      inp("B", "Công tắc cuối kho", "🎚️"),
      inp("K", "Quẹt thẻ nhân viên", "💳", "Quẹt", "Không"),
      inp("M", "Chế độ khóa đêm", "🌙", "Bật", "Tắt"),
      inp("F", "Cảm biến phá cửa", "🔨", "Có", "Không"),
    ],
    outputs: [
      out("LT", "Đèn kho", "💡", "Sáng", "Tắt", "Gạt tắt mà đèn kho vẫn sáng, chuột kéo đến tiệc tùng.", "Đèn kho không sáng, thủ kho đâm sầm vào kệ hàng."),
      out("DOOR", "Cửa cuốn", "🏭", "Mở", "Đóng", "Cửa cuốn tự mở khi không ai quẹt thẻ.", "Nhân viên quẹt thẻ mà cửa không mở, xe hàng xếp hàng dài ngoài đường."),
      out("SIREN", "Còi hú", "🚨", "Hú", "Im", "Còi hú vô cớ lúc nửa đêm, hàng xóm gọi công an.", "Có chuyện bất thường mà còi im re."),
    ],
    tools: ["NAND"],
    maxGates: 11,
    par: 9,
    kind: "comb",
    logic: (i) => ({ LT: i.A ^ i.B, DOOR: i.K & (i.M ^ 1), SIREN: i.F | (i.K & i.M) }),
    accidents: [
      { when: (i, o) => o.DOOR && i.M, icon: "🥷", msg: "Đang khóa đêm mà cửa cuốn vẫn mở cho người quẹt thẻ: trộm dùng thẻ nhặt được khuân sạch kho!" },
      { when: (i, o) => !o.SIREN && i.F, icon: "🚨", msg: "Có kẻ phá cửa mà còi im re. Sáng ra kho trống trơn!" },
    ],
    scene: { floors: [[{ name: "Đầu kho", items: ["A", "K", "DOOR"] }, { name: "Cuối kho", items: ["B", "LT"] }], [{ name: "Phòng bảo vệ", items: ["M", "F", "SIREN"] }]] },
  },
  {
    id: "L16",
    chapter: 5,
    title: "Cầu thang 4 tầng – hết hàng XOR",
    concept: "XOR tự chế",
    place: "tower",
    story:
      "Nhà 4 tầng, mỗi tầng 1 công tắc đèn cầu thang. Gạt bất kỳ công tắc nào cũng phải đổi trạng thái đèn. Xui là cửa hàng hết sạch công tắc đảo chiều (XOR)!",
    rules: [
      "Đèn cầu thang sáng khi có SỐ LẺ công tắc đang bật.",
      "Đèn báo “Cả 4 tầng đều bật” sáng khi cả 4 công tắc cùng bật.",
      "Không có XOR — phải tự chế.",
    ],
    hint: "XOR(a,b) = (a OR b) AND NAND(a,b) → 3 linh kiện. Mẹo 3 sao: 2 cái NAND bạn đã có sẵn giúp làm đèn “cả 4 đều bật” chỉ với 1 linh kiện nữa.",
    inputs: [inp("S1", "Công tắc tầng 1", "1️⃣"), inp("S2", "Công tắc tầng 2", "2️⃣"), inp("S3", "Công tắc tầng 3", "3️⃣"), inp("S4", "Công tắc tầng 4", "4️⃣")],
    outputs: [
      out("LT", "Đèn cầu thang", "💡", "Sáng", "Tắt", "Gạt tắt mà đèn vẫn sáng, cầu thang sáng như sân vận động cả đêm.", "Gạt công tắc mà đèn không sáng, người đi xuống vấp ngã lăn 4 tầng."),
      out("ALL", "Đèn “Cả 4 tầng đều bật”", "🟢", "Sáng", "Tắt", "Đèn báo sai, chủ nhà leo 4 tầng để kiểm tra, mệt bở hơi tai.", "Cả nhà bật hết mà đèn báo không sáng."),
    ],
    tools: ["AND", "OR", "NOT", "NAND", "NOR"],
    maxGates: 12,
    par: 10,
    kind: "comb",
    logic: (i) => ({ LT: i.S1 ^ i.S2 ^ i.S3 ^ i.S4, ALL: i.S1 & i.S2 & i.S3 & i.S4 }),
    scene: {
      floors: [
        [{ name: "Tầng 4", items: ["S4", "ALL"] }],
        [{ name: "Tầng 3", items: ["S3"] }],
        [{ name: "Tầng 2", items: ["S2", "LT"] }],
        [{ name: "Tầng 1", items: ["S1"] }],
      ],
    },
  },
  {
    id: "L17",
    chapter: 5,
    title: "Máy bơm 2 phao",
    concept: "Trễ kiểu phao (Hysteresis)",
    place: "tower",
    kind: "seq",
    story:
      "Bể nước có 2 phao: phao thấp (nước xuống dưới mức thấp) và phao cao (nước chạm mức cao). Bơm phải bật khi cạn, và CHẠY TIẾP cho tới khi đầy — không được bật tắt liên tục khi mực nước lưng chừng.",
    rules: [
      "Phao thấp báo cạn → bơm bật.",
      "Mực nước lưng chừng → bơm GIỮ NGUYÊN trạng thái trước đó.",
      "Phao cao báo đầy → bơm tắt.",
      "Mất nước cấp → bơm tắt ngay (chống chạy khô), và còi kêu nếu bể đang cạn.",
    ],
    hint: "Lại là mạch tự giữ: bơm = (cạn HOẶC chính bơm) VÀ KHÔNG (đầy HOẶC mất nước). “KHÔNG (x HOẶC y)” là một NOR.",
    inputs: [inp("LO", "Phao thấp (cạn)", "⬇️", "Cạn", "Không"), inp("HI", "Phao cao (đầy)", "⬆️", "Đầy", "Không"), inp("NW", "Mất nước cấp", "🚱", "Mất", "Có")],
    outputs: [
      out("PUMP", "Máy bơm", "🚰", "Chạy", "Dừng", "Bơm bật khi chưa cần: bật tắt liên tục, rơ-le kêu tạch tạch rồi chết.", "Bơm không chạy, cả tòa nhà mất nước, cư dân xách xô xuống tầng trệt."),
      out("ALARM", "Còi chạy khô", "📢", "Kêu", "Im", "Còi kêu vô cớ, bảo vệ chạy lên sân thượng 5 lần một đêm.", "Bể cạn, mất nước cấp mà còi im, cả tòa nhà không ai hay."),
    ],
    tools: ["AND", "OR", "NOT", "NAND", "NOR"],
    maxGates: 6,
    par: 4,
    seqs: [
      { name: "Khởi động máy", steps: [[0, 0, 0], [0, 1, 0], [1, 0, 0], [0, 0, 0]] },
      { name: "Một chu kỳ bơm", steps: [[1, 0, 0], [0, 0, 0], [0, 0, 0], [0, 1, 0], [0, 0, 0], [0, 0, 0], [1, 0, 0], [0, 0, 0]] },
      { name: "Mất nước cấp", steps: [[1, 0, 0], [1, 0, 1], [1, 0, 1], [1, 0, 0], [0, 0, 0], [0, 0, 1], [0, 0, 0]] },
    ],
    ref: (i, m) => {
      if (i.HI || i.NW) m.q = 0;
      else if (i.LO) m.q = 1;
      const q = m.q | 0;
      return { PUMP: q, ALARM: i.NW & i.LO };
    },
    accidents: [
      { when: (i, o) => o.PUMP && i.NW, icon: "🔥", msg: "Bơm chạy khô khi mất nước cấp: mô-tơ nóng đỏ rồi cháy khét!" },
      { when: (i, o) => o.PUMP && i.HI, icon: "🌊", msg: "Bể đầy mà bơm vẫn chạy: nước tràn ngập sân thượng!" },
    ],
    scene: { floors: [[{ name: "Bể nước mái", items: ["LO", "HI", "PUMP"] }], [{ name: "Trạm bơm", items: ["NW", "ALARM"] }]] },
  },
  {
    id: "L18",
    chapter: 5,
    title: "Băng chuyền đếm thùng",
    concept: "Bộ đếm 2 bit",
    place: "factory",
    kind: "seq",
    story:
      "Mỗi khi có thùng hàng đi qua cảm biến, bộ đếm tăng 1 (hiển thị bằng 2 đèn nhị phân). Đủ 4 thùng → máy đóng thùng chạy và bộ đếm quay về 0. Có nút reset đưa bộ đếm về 0 ngay lập tức.",
    rules: [
      "Bộ đếm hiển thị nhị phân: Đèn bit 1 (giá trị 1) và Đèn bit 2 (giá trị 2). 0 → 1 → 2 → 3 → 0…",
      "Mỗi nhịp có thùng đi qua → đếm +1 (ngay trong nhịp đó).",
      "Thùng thứ 4 đi qua → máy đóng thùng chạy ĐÚNG nhịp đó, bộ đếm về 0.",
      "Nút reset được nhấn → bộ đếm = 0 và máy đóng thùng không chạy (reset thắng tất cả).",
    ],
    hint: "Dùng rơ-le trễ để nhớ giá trị đếm nhịp trước. Bit 1 mới = bit 1 cũ XOR có thùng. Bit 2 đổi khi có thùng VÀ bit 1 cũ đang sáng.",
    inputs: [inp("P", "Có thùng đi qua", "📦", "Có", "Không"), inp("R", "Nút reset", "🔁", "Nhấn", "Nhả")],
    outputs: [
      out("Q0", "Đèn bit 1", "🔵", "Sáng", "Tắt", "Đèn đếm sai, quản đốc đếm tay đến hoa mắt.", "Đèn đếm sai, quản đốc đếm tay đến hoa mắt."),
      out("Q1", "Đèn bit 2", "🟣", "Sáng", "Tắt", "Đèn đếm sai, hàng bị dồn lộn xộn.", "Đèn đếm sai, hàng bị dồn lộn xộn."),
      out("PACK", "Máy đóng thùng", "🤖", "Chạy", "Dừng", "Máy đóng thùng khi chưa đủ hàng: gửi khách hộp rỗng, bị đánh giá 1 sao.", "Đủ 4 thùng mà máy không đóng, hàng rơi lổn nhổn khỏi băng chuyền."),
    ],
    tools: ["AND", "OR", "NOT", "XOR", "NAND", "NOR", "DELAY"],
    maxGates: 12,
    par: 10,
    seqs: [
      { name: "Đếm 5 thùng liên tiếp", steps: [[1, 0], [1, 0], [1, 0], [1, 0], [1, 0]] },
      { name: "Thùng thưa thớt", steps: [[1, 0], [0, 0], [1, 0], [0, 0], [0, 0], [1, 0], [1, 0], [0, 0]] },
      { name: "Reset giữa chừng", steps: [[1, 0], [1, 0], [0, 1], [1, 0], [1, 0], [1, 0], [1, 1], [1, 0], [0, 0]] },
    ],
    ref: (i, m) => {
      let c = m.c | 0,
        pack = 0;
      if (i.R) c = 0;
      else if (i.P) {
        c++;
        if (c === 4) {
          pack = 1;
          c = 0;
        }
      }
      m.c = c;
      return { Q0: c & 1, Q1: (c >> 1) & 1, PACK: pack };
    },
    scene: { floors: [[{ name: "Băng chuyền", items: ["P", "Q0", "Q1"] }, { name: "Trạm đóng gói", items: ["R", "PACK"] }]] },
  },
  {
    id: "L19",
    chapter: 5,
    title: "Trạm sạc xe điện chung cư",
    concept: "Ưu tiên 3 cấp",
    place: "garage",
    story:
      "Hầm chung cư có 3 trụ sạc xe điện. Bình thường chỉ đủ điện cho 2 xe; giờ cao điểm chỉ đủ cho 1 xe. Ưu tiên theo thứ tự trụ 1 > trụ 2 > trụ 3.",
    rules: [
      "Trụ 1 có xe → luôn được sạc.",
      "Trụ 2 được sạc nếu có xe, trừ khi đang cao điểm mà trụ 1 cũng có xe.",
      "Trụ 3 được sạc nếu có xe và chưa hết suất: bị chặn khi trụ 1 VÀ 2 đều có xe, hoặc khi cao điểm mà trụ 1 HOẶC 2 có xe.",
      "Đèn “Có xe chờ” sáng khi có xe cắm vào nhưng không được sạc.",
    ],
    hint: "Điều kiện chặn trụ 3 chính là “ít nhất 2 trong 3 (xe 1, xe 2, cao điểm)” — hàm Đa số. Mẹo: sạc = xe XOR (xe VÀ bị chặn), còn (xe VÀ bị chặn) chính là “xe đang chờ”.",
    inputs: [
      inp("C1", "Xe cắm trụ 1", "🚙", "Có", "Không"),
      inp("C2", "Xe cắm trụ 2", "🚗", "Có", "Không"),
      inp("C3", "Xe cắm trụ 3", "🚕", "Có", "Không"),
      inp("P", "Giờ cao điểm", "⏰", "Có", "Không"),
    ],
    outputs: [
      out("S1", "Sạc trụ 1", "⚡", "Sạc", "Ngắt", "Trụ 1 sạc không khí, đồng hồ điện quay vù vù.", "Xe trụ 1 (của trưởng ban quản trị) không được sạc. Bạn bị mời lên “uống trà”."),
      out("S2", "Sạc trụ 2", "⚡", "Sạc", "Ngắt", "Trụ 2 sạc khi không có xe hoặc vượt suất.", "Xe trụ 2 đủ suất mà không được sạc, chủ xe đi làm trễ."),
      out("S3", "Sạc trụ 3", "⚡", "Sạc", "Ngắt", "Trụ 3 sạc khi không có xe hoặc vượt suất.", "Xe trụ 3 đủ suất mà không được sạc, chủ xe khiếu nại lên group cư dân."),
      out("Q", "Đèn “Có xe chờ”", "⏳", "Sáng", "Tắt", "Đèn báo chờ sáng trong khi không ai phải chờ.", "Có xe đang chờ mà đèn không báo, chủ xe đứng đợi mòn mỏi."),
    ],
    tools: ALL,
    maxGates: 12,
    par: 10,
    kind: "comb",
    logic: (i) => {
      const s1 = i.C1;
      const s2 = i.C2 & ((i.P & i.C1) ^ 1);
      const maj = (i.C1 & i.C2) | (i.P & (i.C1 | i.C2));
      const s3 = i.C3 & (maj ^ 1);
      return { S1: s1, S2: s2, S3: s3, Q: (i.C2 & (s2 ^ 1)) | (i.C3 & (s3 ^ 1)) };
    },
    accidents: [
      { when: (i, o) => o.S1 + o.S2 + o.S3 > (i.P ? 1 : 2), icon: "🔥", msg: "Quá tải trạm sạc: cầu dao tổng nhảy, cả hầm tối om, xe điện “đói pin” xếp hàng dài!" },
      { when: (i, o) => (o.S1 && !i.C1) || (o.S2 && !i.C2) || (o.S3 && !i.C3), icon: "🔌", msg: "Cấp điện cho trụ không có xe: dây sạc nằm dưới sàn có điện, bảo vệ dẫm phải giật bắn người!" },
    ],
    scene: { floors: [[{ name: "Trụ 1", items: ["C1", "S1"] }, { name: "Trụ 2", items: ["C2", "S2"] }, { name: "Trụ 3", items: ["C3", "S3"] }], [{ name: "Tủ điện hầm", items: ["P", "Q"] }]] },
  },
  {
    id: "L20",
    chapter: 5,
    title: "Lò hơi nhà máy – Trùm cuối",
    concept: "TRÙM CUỐI",
    place: "factory",
    kind: "seq",
    story:
      "Trùm cuối! Lò hơi có nút Start/Stop dạng nhấn nhả, cảm biến áp suất và cảm biến nước cấp. Sai một ly là mái nhà xưởng bay sang xã bên.",
    rules: [
      "Nhấn Start → đầu đốt chạy và tự giữ. Đầu đốt tắt (và giữ tắt) khi: nhấn Stop, HOẶC áp suất cao, HOẶC thiếu nước cấp. Các điều kiện tắt thắng Start.",
      "Van xả áp mở khi áp suất cao.",
      "Bơm cấp nước chạy khi thiếu nước.",
      "Còi hú khi áp suất cao kéo dài 2 nhịp liên tiếp trở lên.",
      "Đèn “Sẵn sàng” sáng khi đủ nước, áp suất bình thường VÀ đầu đốt đang tắt.",
    ],
    hint: "Gom các điều kiện tắt lại. Tín hiệu (áp cao HOẶC thiếu nước) dùng chung được cho đầu đốt lẫn đèn Sẵn sàng. Còi cần nhớ áp suất nhịp trước.",
    inputs: [
      inp("ST", "Nút Start", "🟢", "Nhấn", "Nhả"),
      inp("SP", "Nút Stop", "🔴", "Nhấn", "Nhả"),
      inp("HP", "Áp suất cao", "📈", "Cao", "Bình thường"),
      inp("W", "Đủ nước cấp", "💧", "Đủ", "Thiếu"),
    ],
    outputs: [
      out("BURN", "Đầu đốt", "🔥", "Đốt", "Tắt", "Đầu đốt chạy sai lúc!", "Nhấn Start mà lò không lên, cả ca sản xuất ngồi chơi."),
      out("VALVE", "Van xả áp", "🎈", "Mở", "Đóng", "Van xả áp mở khi áp bình thường, hơi nóng phụt vào mặt công nhân.", "Áp suất cao mà van xả không mở: lò phình to như quả bóng bay…"),
      out("PUMP", "Bơm cấp nước", "🚰", "Chạy", "Dừng", "Bơm chạy khi đủ nước, nước tràn ra sàn xưởng.", "Thiếu nước mà bơm không chạy, ống lò khô khốc."),
      out("HORN", "Còi hú", "📢", "Hú", "Im", "Còi hú khi mới chớm áp cao, cả xưởng sơ tán oan.", "Áp suất cao kéo dài mà còi im re!"),
      out("READY", "Đèn “Sẵn sàng”", "✅", "Sáng", "Tắt", "Đèn “Sẵn sàng” sáng sai, công nhân bấm Start vào lúc nguy hiểm.", "Lò sẵn sàng mà đèn không sáng, quản đốc tưởng lò hỏng."),
    ],
    tools: ["AND", "OR", "NOT", "XOR", "NAND", "NOR", "DELAY"],
    maxGates: 10,
    par: 8,
    seqs: [
      { name: "Ca sáng bình thường", steps: [[0, 0, 0, 1], [1, 0, 0, 1], [0, 0, 0, 1], [0, 0, 0, 1], [0, 1, 0, 1], [0, 0, 0, 1]] },
      { name: "Áp suất tăng vọt", steps: [[1, 0, 0, 1], [0, 0, 0, 1], [0, 0, 1, 1], [0, 0, 1, 1], [0, 0, 1, 1], [0, 0, 0, 1], [0, 0, 1, 1], [0, 0, 0, 1], [1, 0, 0, 1]] },
      { name: "Cạn nước cấp", steps: [[1, 0, 0, 1], [0, 0, 0, 0], [1, 0, 0, 0], [0, 0, 0, 1], [1, 1, 0, 1], [0, 0, 0, 1], [1, 0, 1, 1]] },
    ],
    ref: (i, m) => {
      const prevHP = m.h | 0;
      m.h = i.HP;
      if (i.SP || i.HP || !i.W) m.q = 0;
      else if (i.ST) m.q = 1;
      const q = m.q | 0;
      return { BURN: q, VALVE: i.HP, PUMP: i.W ^ 1, HORN: i.HP & prevHP, READY: i.W & (i.HP ^ 1) & (q ^ 1) };
    },
    accidents: [
      { when: (i, o) => o.BURN && i.HP, icon: "💥", msg: "Áp suất cao mà đầu đốt vẫn chạy: lò hơi nổ tung, mái nhà xưởng bay sang xã bên!" },
      { when: (i, o) => o.BURN && !i.W, icon: "🔥", msg: "Đốt lò khi thiếu nước: ống lò đỏ rực rồi thủng một lỗ to tướng!" },
      { when: (i, o) => o.BURN && o.READY, icon: "🤯", msg: "Đầu đốt đang cháy mà đèn báo “Sẵn sàng”: công nhân mở nắp lò kiểm tra… bỏng hết lông mày!" },
    ],
    scene: { floors: [[{ name: "Phòng điều khiển", items: ["ST", "SP", "READY", "HORN"] }], [{ name: "Lò hơi", items: ["HP", "W", "BURN", "VALVE", "PUMP"] }]] },
  },
];
