// =====================================================================
//  Kỹ sư điện bất đắc dĩ 2 — "Lập nghiệp": chương, màn, cốt truyện
//  Bản đồ: "." sàn · "#" tường · "x" vật cản · "~" nước dột · "r" ổ chuột
//          chữ HOA = nguồn (id trong inputs) · 1-9 = thiết bị thứ n trong outputs
// =====================================================================

const ALL = ["AND", "OR", "NOT", "XOR", "NAND", "NOR"];

export const CHAPTERS = [
  { n: 1, title: "Mở tiệm “Điện Bất Đắc Dĩ & Co.”", sub: "Đi dây trên mặt bằng, tiếp điểm, quá tải — và tiền!" },
  { n: 2, title: "Xưởng may ABC", sub: "Dây dài sụt áp, dây sát nhau nhiễu điện, kho thì có chuột." },
  { n: 3, title: "Bàn giao & mạch nhịp", sub: "Nhận mạch của người khác, tụ điện, mạch tự giữ, mưa dột." },
  { n: 4, title: "Trùm cuối", sub: "Khách sạn của sếp tổng — mọi cơn ác mộng cùng lúc." },
];

export const LEVELS = [
  // ───────────────────────── CHƯƠNG 1 ─────────────────────────
  {
    id: "L1",
    chapter: 1,
    title: "Hợp đồng đầu tay",
    place: "Nhà cô Năm",
    client: "Cô Năm (hàng xóm)",
    mech: ["route"],
    story:
      "Phá đảo phần 1 xong, bạn quyết định ra riêng, mở tiệm “Điện Bất Đắc Dĩ & Co.”. Khách đầu tiên là cô Năm hàng xóm: chỉ một cái công tắc ở cửa mà phải bật được cả đèn phòng khách lẫn đèn hiên. Nhà có tường, dây không xuyên tường được — muốn rẽ thì đặt tiếp điểm.",
    rules: ["Bật công tắc cửa → cả 2 đèn cùng sáng.", "Tắt công tắc → cả 2 đèn cùng tắt."],
    tools: ["AND", "OR", "NOT"],
    map: [
      "################",
      "#A.....#.......#",
      "#......#...1...#",
      "#..x...#.......#",
      "#......###.#####",
      "#..............#",
      "#.....x........#",
      "#........#..2..#",
      "################",
    ],
    deco: { "3,3": "🛋️", "6,6": "🪴" },
    labels: [
      { c: 1, r: 1, t: "Phòng khách", dy: -1 },
      { c: 8, r: 1, t: "Phòng ngủ", dy: -1 },
      { c: 10, r: 7, t: "Hiên", dy: -1 },
    ],
    inputs: [{ id: "A", name: "Công tắc cửa", icon: "🎚️", on: "Bật", off: "Tắt" }],
    outputs: [
      { id: "Y", name: "Đèn phòng ngủ", icon: "💡", on: "Sáng", off: "Tắt" },
      { id: "Z", name: "Đèn hiên", icon: "🏮", on: "Sáng", off: "Tắt" },
    ],
    kind: "comb",
    logic: (i) => ({ Y: i.A, Z: i.A }),
    salary: 100000,
    budget: { 2: 90000, 3: 60000 },
  },
  {
    id: "L2",
    chapter: 1,
    title: "Hai công tắc, một bóng đèn",
    place: "Cầu thang nhà chú Tư",
    client: "Chú Tư (ông bạn của cô Năm)",
    mech: ["route", "boom"],
    story:
      "Cô Năm khoe khắp xóm. Chú Tư gọi ngay: cầu thang nhà chú cần đèn bật/tắt được ở cả tầng trên lẫn tầng dưới. ⚠️ Mỗi bóng đèn chỉ chịu được 1 dây vào — ai nối 2 dây thẳng vào bóng là nghe cái BÓC, mất dây, còn phải đền tiền bóng.",
    rules: ["Gạt công tắc nào (trên hay dưới) cũng đổi trạng thái đèn.", "Hai công tắc cùng vị trí → đèn tắt."],
    tools: ALL,
    map: [
      "################",
      "#B.....#.......#",
      "#......#...1...#",
      "#......#.......#",
      "###.######.#####",
      "#..............#",
      "#..x......x....#",
      "#A.............#",
      "################",
    ],
    deco: { "3,6": "🪴", "10,6": "🛵" },
    labels: [
      { c: 1, r: 1, t: "Tầng 2", dy: -1 },
      { c: 8, r: 1, t: "Chiếu nghỉ", dy: -1 },
      { c: 1, r: 5, t: "Tầng 1", dy: -1 },
    ],
    inputs: [
      { id: "A", name: "Công tắc tầng 1", icon: "🎚️", on: "Bật", off: "Tắt" },
      { id: "B", name: "Công tắc tầng 2", icon: "🎚️", on: "Bật", off: "Tắt" },
    ],
    outputs: [{ id: "Y", name: "Đèn cầu thang", icon: "💡", on: "Sáng", off: "Tắt" }],
    kind: "comb",
    logic: (i) => ({ Y: i.A ^ i.B }),
    salary: 150000,
    budget: { 2: 110000, 3: 75000 },
  },
  {
    id: "L3",
    chapter: 1,
    title: "Tiệm cà phê ABC",
    place: "Quán cà phê ABC của chú Ba",
    client: "Chú Ba (chủ quán)",
    mech: ["route", "boom", "fan"],
    story:
      "Chú Ba mở quán cà phê ABC, đặt bạn làm trọn gói điện. Cầu dao tổng phải bật thì mọi thứ mới chạy. ⚠️ Mỗi công tắc / linh kiện chỉ chia được tối đa 2 nhánh — chia nhánh thứ 3 là bốc khói. Cần nhiều hơn thì dùng Bộ khuếch đại (chia 4) hoặc… nghĩ khéo.",
    rules: [
      "Bảng hiệu sáng khi: cầu dao tổng BẬT và đang chế độ ĐÊM.",
      "Máy pha chạy khi: cầu dao tổng BẬT và có khách GỌI MÓN.",
      "Đèn quầy sáng khi: cầu dao tổng BẬT và KHÔNG phải chế độ đêm.",
      "Cầu dao tổng tắt → tất cả tắt.",
    ],
    tools: [...ALL, "REP"],
    map: [
      "####################",
      "#.M...#............#",
      "#...............1..#",
      "#.N...#............#",
      "#.....#............#",
      "#.....#..xxxxxx....#",
      "#........2...3...K.#",
      "#..................#",
      "#................x.#",
      "####################",
    ],
    deco: { "9,5": "🥐", "10,5": "🧁", "11,5": "🍰", "12,5": "🥤", "13,5": "🧋", "14,5": "🍵", "17,8": "📦" },
    labels: [
      { c: 1, r: 1, t: "Phòng điện", dy: -1 },
      { c: 7, r: 1, t: "Mặt tiền", dy: -1 },
      { c: 1, r: 7, t: "Khu ngồi", dy: -1 },
    ],
    inputs: [
      { id: "M", name: "Cầu dao tổng", icon: "🔌", on: "Bật", off: "Tắt" },
      { id: "N", name: "Chế độ đêm", icon: "🌙", on: "Đêm", off: "Ngày" },
      { id: "K", name: "Nút gọi món", icon: "🛎️", on: "Có khách gọi", off: "Không" },
    ],
    outputs: [
      { id: "S", name: "Bảng hiệu", icon: "🪧", on: "Sáng", off: "Tắt" },
      { id: "P", name: "Máy pha", icon: "☕", on: "Chạy", off: "Nghỉ" },
      { id: "Q", name: "Đèn quầy", icon: "💡", on: "Sáng", off: "Tắt" },
    ],
    kind: "comb",
    logic: (i) => ({ S: i.M & i.N, P: i.M & i.K, Q: i.M & !i.N }),
    accidents: [{ when: (i, o) => !i.M && (o.S || o.P || o.Q), icon: "⚡", msg: "Cầu dao tổng đã tắt mà quán vẫn sáng trưng — chú Ba sợ điện giật, gọi bạn lúc 2 giờ sáng!" }],
    salary: 300000,
    budget: { 2: 230000, 3: 160000 },
  },
  {
    id: "L4",
    chapter: 1,
    title: "Bà chủ xem hóa đơn",
    place: "Quán cà phê ABC (tháng sau)",
    client: "Cô Ba (vợ chú Ba, người giữ tiền)",
    mech: ["carry", "fan"],
    carry: "L3",
    boss: {
      who: "Cô Ba",
      avatar: "👩‍💼",
      msg: "Chú Ba nhà tui làm gì cũng hỏi ý tui sau. Hóa đơn tiền điện tháng rồi 3 triệu! Từ nay: ban đêm quán chỉ bán bia, KHÔNG pha cà phê nữa. Gắn thêm cái loa ở góc: có khách gọi món hoặc tới tối thì mở nhạc cho vui. Mạch cũ của em giữ lại xài tiếp, đồ cũ khỏi tính tiền, đồ mới thì em tự bỏ ra nha!",
    },
    story: "Một tháng sau, quán ABC ăn nên làm ra, nhưng cô Ba cầm hóa đơn tiền điện lên tiệm của bạn. Mạch quán giữ nguyên như bạn đã lắp ở màn trước — giờ phải sửa theo yêu cầu mới.",
    rules: [
      "Bảng hiệu: cầu dao BẬT và ban ĐÊM (như cũ).",
      "Máy pha: cầu dao BẬT, có khách gọi món, và KHÔNG phải ban đêm.",
      "Đèn quầy: cầu dao BẬT và KHÔNG phải ban đêm (như cũ).",
      "Loa nhạc (mới): cầu dao BẬT và (có khách gọi món HOẶC ban đêm).",
    ],
    tools: [...ALL, "REP"],
    map: [
      "####################",
      "#.M...#............#",
      "#...............1..#",
      "#.N...#............#",
      "#.....#............#",
      "#.....#..xxxxxx....#",
      "#........2...3...K.#",
      "#..................#",
      "#................4.#",
      "####################",
    ],
    deco: { "9,5": "🥐", "10,5": "🧁", "11,5": "🍰", "12,5": "🥤", "13,5": "🧋", "14,5": "🍵" },
    labels: [
      { c: 1, r: 1, t: "Phòng điện", dy: -1 },
      { c: 7, r: 1, t: "Mặt tiền", dy: -1 },
      { c: 1, r: 7, t: "Khu ngồi", dy: -1 },
    ],
    inputs: [
      { id: "M", name: "Cầu dao tổng", icon: "🔌", on: "Bật", off: "Tắt" },
      { id: "N", name: "Chế độ đêm", icon: "🌙", on: "Đêm", off: "Ngày" },
      { id: "K", name: "Nút gọi món", icon: "🛎️", on: "Có khách gọi", off: "Không" },
    ],
    outputs: [
      { id: "S", name: "Bảng hiệu", icon: "🪧", on: "Sáng", off: "Tắt" },
      { id: "P", name: "Máy pha", icon: "☕", on: "Chạy", off: "Nghỉ" },
      { id: "Q", name: "Đèn quầy", icon: "💡", on: "Sáng", off: "Tắt" },
      { id: "L", name: "Loa nhạc", icon: "🔊", on: "Mở nhạc", off: "Im" },
    ],
    kind: "comb",
    logic: (i) => ({ S: i.M & i.N, P: i.M & i.K & !i.N, Q: i.M & !i.N, L: i.M & (i.K | i.N) }),
    accidents: [
      { when: (i, o) => i.N && o.P, icon: "👩‍💼", msg: "Nửa đêm máy pha vẫn chạy rì rì. Cô Ba: “Tui nói ban đêm bán bia mà!” — trừ tiền công." },
      { when: (i, o) => !i.M && o.L, icon: "🔊", msg: "Cầu dao tắt rồi mà loa vẫn hát “Hai Phút Hơn”. Hàng xóm báo công an phường." },
    ],
    salary: 250000,
    budget: { 2: 240000, 3: 160000 },
  },

  // ───────────────────────── CHƯƠNG 2 ─────────────────────────
  {
    id: "L5",
    chapter: 2,
    title: "Xưởng may xa tít tắp",
    place: "Xưởng may ABC",
    client: "Anh Hùng (quản đốc xưởng ABC)",
    mech: ["drop", "fan"],
    maxLen: 8,
    story:
      "Chú Ba giới thiệu bạn cho thằng cháu là anh Hùng — quản đốc xưởng may ABC. Xưởng rộng thênh thang, phòng điều khiển ở tận góc trái. ⚠️ Dây dài quá 8 ô là sụt áp: đầu kia coi như không có điện. Linh kiện nào cũng tự làm khỏe lại tín hiệu, Bộ khuếch đại thì chuyên trị chuyện này.",
    rules: [
      "Máy may chạy khi: đang CA LÀM và CỬA AN TOÀN đóng.",
      "Đèn xưởng và quạt: bật theo CA LÀM.",
      "Mọi dây dài tối đa 8 ô (dài hơn là sụt áp).",
    ],
    tools: [...ALL, "REP"],
    map: [
      "####################",
      "#C..#..............#",
      "#...#..x.x.x.x..1..#",
      "#D.................#",
      "#.......x.x.x.x..2.#",
      "#...#..............#",
      "#####..x.x.x.x..3..#",
      "#..................#",
      "#..................#",
      "####################",
    ],
    deco: { "7,2": "🧵", "9,2": "🧵", "11,2": "🧵", "13,2": "🧵", "8,4": "👕", "10,4": "👕", "12,4": "👕", "14,4": "👕", "7,6": "🧶", "9,6": "🧶", "11,6": "🧶", "13,6": "🧶" },
    labels: [
      { c: 1, r: 1, t: "Điều khiển", dy: -1 },
      { c: 6, r: 1, t: "Xưởng may", dy: -1 },
    ],
    inputs: [
      { id: "C", name: "Công tắc ca làm", icon: "🕗", on: "Vào ca", off: "Hết ca" },
      { id: "D", name: "Cửa an toàn", icon: "🚪", on: "Đã đóng", off: "Đang mở" },
    ],
    outputs: [
      { id: "M", name: "Máy may", icon: "🪡", on: "Chạy", off: "Dừng" },
      { id: "L", name: "Đèn xưởng", icon: "💡", on: "Sáng", off: "Tắt" },
      { id: "F", name: "Quạt công nghiệp", icon: "🌀", on: "Quay", off: "Đứng" },
    ],
    kind: "comb",
    logic: (i) => ({ M: i.C & i.D, L: i.C, F: i.C }),
    accidents: [{ when: (i, o) => o.M && !i.D, icon: "🩹", msg: "Cửa an toàn đang mở mà máy may vẫn chạy — chị công nhân suýt may luôn tay áo vào vải!" }],
    salary: 400000,
    budget: { 2: 280000, 3: 195000 },
  },
  {
    id: "L6",
    chapter: 2,
    title: "Hành lang nhiễu điện",
    place: "Kho thành phẩm xưởng ABC",
    client: "Anh Hùng (quản đốc)",
    mech: ["emi"],
    story:
      "Kho thành phẩm nối với phòng điều khiển bằng một hành lang hẹp. ⚠️ Hai dây chở hai tín hiệu khác nhau mà chạy song song sát nhau quá 3 ô là điện rò sang nhau (nhiễu điện từ): dây này có điện thì dây kia cũng “ké”. Đi dây gọn gàng thôi chưa đủ — phải cách nhau ra!",
    rules: [
      "Băng chuyền chạy khi: CÓ HÀNG và kho CHƯA ĐẦY.",
      "Đèn báo đầy sáng khi: kho ĐẦY.",
      "Hai dây khác tín hiệu không được chạy sát nhau quá 3 ô.",
    ],
    tools: ALL,
    map: [
      "####################",
      "#A....#######......#",
      "#.....#######...1..#",
      "#..................#",
      "#..................#",
      "#..................#",
      "#B....#######...2..#",
      "#.....#######......#",
      "####################",
    ],
    labels: [
      { c: 1, r: 1, t: "Điều khiển", dy: -1 },
      { c: 13, r: 1, t: "Kho", dy: -1 },
      { c: 7, r: 3, t: "Hành lang", dy: -1 },
    ],
    inputs: [
      { id: "A", name: "Cảm biến có hàng", icon: "📦", on: "Có hàng", off: "Trống" },
      { id: "B", name: "Cảm biến kho đầy", icon: "📈", on: "Đầy", off: "Còn chỗ" },
    ],
    outputs: [
      { id: "C", name: "Băng chuyền", icon: "🛤️", on: "Chạy", off: "Dừng" },
      { id: "F", name: "Đèn báo đầy", icon: "🚨", on: "Sáng", off: "Tắt" },
    ],
    kind: "comb",
    logic: (i) => ({ C: i.A & !i.B, F: i.B }),
    accidents: [{ when: (i, o) => o.C && i.B, icon: "📦", msg: "Kho đầy ứ mà băng chuyền vẫn đổ hàng vào. Thùng áo rơi như mưa, đè trúng ông bảo vệ!" }],
    salary: 300000,
    budget: { 2: 130000, 3: 85000 },
  },
  {
    id: "L7",
    chapter: 2,
    title: "Sếp tổng xuống thăm",
    place: "Kho thành phẩm xưởng ABC (tuần sau)",
    client: "Ông Bảy (sếp tổng tập đoàn ABC)",
    mech: ["carry", "emi", "rat"],
    carry: "L6",
    boss: {
      who: "Ông Bảy — sếp tổng ABC",
      avatar: "🧔",
      msg: "Tôi đứng trong kho bấm thử, chẳng có nút dừng khẩn cấp nào cả! Gắn ngay một nút DỪNG KHẨN ở kho: bấm là băng chuyền dừng, và còi ở phòng điều khiển phải hú. Hành lang thì chật rồi đấy, tự lo. À, đường hầm kỹ thuật dưới sàn hình như có chuột…",
    },
    story:
      "Tuần sau, sếp tổng tập đoàn ABC xuống thăm kho. Mạch kho bạn lắp tuần trước vẫn giữ nguyên. Lần này có thêm đường hầm kỹ thuật bên dưới — nhưng 🐀 chuột sẽ cắn đứt dây nào chạy qua ổ của nó khi nghiệm thu. Mua một bé 🐈 mèo canh là yên tâm.",
    rules: [
      "Băng chuyền chạy khi: CÓ HÀNG, kho CHƯA ĐẦY và KHÔNG bấm dừng khẩn.",
      "Đèn báo đầy: kho ĐẦY (như cũ).",
      "Còi khẩn ở phòng điều khiển hú khi: bấm DỪNG KHẨN.",
    ],
    tools: [...ALL, "CAT"],
    map: [
      "####################",
      "#A....#######......#",
      "#.....#######...1..#",
      "#..................#",
      "#..................#",
      "#..................#",
      "#B....#######...2..#",
      "#3....#######....E.#",
      "##.##############.##",
      "#......rrrrr.......#",
      "#......rrrrr.......#",
      "####################",
    ],
    labels: [
      { c: 1, r: 1, t: "Điều khiển", dy: -1 },
      { c: 13, r: 1, t: "Kho", dy: -1 },
      { c: 7, r: 3, t: "Hành lang", dy: -1 },
      { c: 1, r: 9, t: "Hầm kỹ thuật", dy: -1 },
    ],
    inputs: [
      { id: "A", name: "Cảm biến có hàng", icon: "📦", on: "Có hàng", off: "Trống" },
      { id: "B", name: "Cảm biến kho đầy", icon: "📈", on: "Đầy", off: "Còn chỗ" },
      { id: "E", name: "Nút dừng khẩn", icon: "🛑", on: "Đang bấm", off: "Bình thường" },
    ],
    outputs: [
      { id: "C", name: "Băng chuyền", icon: "🛤️", on: "Chạy", off: "Dừng" },
      { id: "F", name: "Đèn báo đầy", icon: "🚨", on: "Sáng", off: "Tắt" },
      { id: "H", name: "Còi khẩn", icon: "📢", on: "Hú", off: "Im" },
    ],
    kind: "comb",
    logic: (i) => ({ C: i.A & !i.B & !i.E, F: i.B, H: i.E }),
    accidents: [
      { when: (i, o) => i.E && o.C, icon: "🧔", msg: "Sếp tổng đập nút dừng khẩn mà băng chuyền vẫn chạy. Ông nhìn bạn, im lặng. Im lặng đáng sợ." },
      { when: (i, o) => !i.E && o.H, icon: "📢", msg: "Còi khẩn hú inh ỏi dù chẳng ai bấm gì — cả xưởng chạy ra sân tập trung." },
    ],
    salary: 350000,
    budget: { 2: 210000, 3: 140000 },
  },
  {
    id: "L8",
    chapter: 2,
    title: "Kho bột mì chuột làm chủ",
    place: "Kho nguyên liệu của bếp ăn xưởng ABC",
    client: "Dì Tám (bếp trưởng)",
    mech: ["rat", "fan"],
    story:
      "Bếp ăn của xưởng có kho bột mì mà chuột coi như nhà. Dì Tám cần đèn kho sáng khi mở cửa trước hoặc cửa sau, ban đêm thì còi hú luôn để đuổi trộm. 🐀 Dây nào đi qua ổ chuột mà không có 🐈 canh sẽ bị cắn đứt lúc nghiệm thu. Đi vòng tốn dây, mua mèo tốn tiền — tự cân nhắc!",
    rules: [
      "Đèn kho sáng khi: mở CỬA TRƯỚC hoặc CỬA SAU.",
      "Còi chống trộm hú khi: đang CHẾ ĐỘ ĐÊM và có cửa mở.",
    ],
    tools: [...ALL, "REP", "CAT"],
    map: [
      "####################",
      "#A.................#",
      "#..rrrrrrrrrrrrrr..#",
      "#..rrrrrrrrrrrrrr..#",
      "#T.rrrrr1rrrrrrrr.B#",
      "#..rrrrrrrrrrrrrr..#",
      "#..rrrrrrrrrrrrrr..#",
      "#.......2..........#",
      "####################",
    ],
    labels: [{ c: 3, r: 1, t: "Kho bột mì", dy: -1 }],
    inputs: [
      { id: "A", name: "Cửa trước", icon: "🚪", on: "Mở", off: "Đóng" },
      { id: "B", name: "Cửa sau", icon: "🚪", on: "Mở", off: "Đóng" },
      { id: "T", name: "Chế độ đêm", icon: "🌙", on: "Đêm", off: "Ngày" },
    ],
    outputs: [
      { id: "L", name: "Đèn kho", icon: "💡", on: "Sáng", off: "Tắt" },
      { id: "H", name: "Còi chống trộm", icon: "🚨", on: "Hú", off: "Im" },
    ],
    kind: "comb",
    logic: (i) => ({ L: i.A | i.B, H: i.T & (i.A | i.B) }),
    accidents: [{ when: (i, o) => o.H && !i.T, icon: "🚨", msg: "Giữa trưa còi chống trộm hú, dì Tám giật mình làm đổ nguyên nồi canh chua." }],
    salary: 400000,
    budget: { 2: 230000, 3: 160000 },
  },

  // ───────────────────────── CHƯƠNG 3 ─────────────────────────
  {
    id: "L9",
    chapter: 3,
    title: "Nhận bàn giao của anh Tư Lười",
    place: "Garage nhà anh Phát",
    client: "Anh Phát (khách VIP)",
    mech: ["handover", "drop", "emi"],
    maxLen: 9,
    handover: {
      author: "Tư Lười",
      note:
        "Gửi người đến sau,\nMạch này anh làm xong 99%, 1% còn lại là do trời. Dây anh cho chạy song song cho thẳng hàng thẳng lối, đẹp như bàn cờ, ĐỪNG tách ra mất thẩm mỹ. Dây dài thì kệ, điện nó tự chạy tới. Cái cổng chỗ cửa cuốn anh hết hàng nên gắn đỡ cái khác, chắc cũng giống giống.\nAnh nghỉ việc về quê nuôi gà. Tiền thừa anh mua trà sữa rồi.\n— Tư 🐔",
    },
    story:
      "Anh Phát thuê tiệm khác làm garage, thợ bỏ ngang giữa chừng. Bạn nhận lại mạch đang chạy dở cùng một tờ giấy note. Đồ người trước để lại khỏi tính tiền — sửa sao cho tốn ít nhất!",
    rules: [
      "Cửa cuốn mở khi: bấm REMOTE và KHÔNG có vật cản.",
      "Đèn garage sáng khi: bấm REMOTE hoặc có CHUYỂN ĐỘNG.",
      "Còi cảnh báo kêu khi: bấm REMOTE mà CÓ vật cản.",
      "Dây dài tối đa 9 ô.",
    ],
    tools: [...ALL, "REP"],
    map: [
      "##################",
      "#R...#...........#",
      "#....#.......1...#",
      "#....#...........#",
      "#.........xxx.O..#",
      "#....#...........#",
      "#....#.....2...3.#",
      "#....#.........M.#",
      "##################",
    ],
    deco: { "10,4": "🚗", "11,4": "🚗", "12,4": "🚗" },
    labels: [
      { c: 1, r: 1, t: "Nhà", dy: -1 },
      { c: 6, r: 1, t: "Garage", dy: -1 },
    ],
    inputs: [
      { id: "R", name: "Remote cửa", icon: "📟", on: "Bấm", off: "Không" },
      { id: "O", name: "Cảm biến vật cản", icon: "🧱", on: "Có vật cản", off: "Trống" },
      { id: "M", name: "Cảm biến chuyển động", icon: "🏃", on: "Có người", off: "Không" },
    ],
    outputs: [
      { id: "D", name: "Cửa cuốn", icon: "🚪", on: "Mở", off: "Đóng" },
      { id: "L", name: "Đèn garage", icon: "💡", on: "Sáng", off: "Tắt" },
      { id: "H", name: "Còi cảnh báo", icon: "📢", on: "Kêu", off: "Im" },
    ],
    kind: "comb",
    logic: (i) => ({ D: i.R & !i.O, L: i.R | i.M, H: i.R & i.O }),
    accidents: [{ when: (i, o) => o.D && i.O, icon: "🚗", msg: "Cửa cuốn sập xuống ngay nóc chiếc xe mới của anh Phát. Anh Phát khóc, bạn cũng khóc." }],
    salary: 250000,
    budget: { 2: 80000, 3: 50000 },
  },
  {
    id: "L10",
    chapter: 3,
    title: "Hành lang chung cư — tụ điện",
    place: "Chung cư mini của bà Hai",
    client: "Bà Hai (chủ chung cư mini)",
    mech: ["cap", "drop", "seq"],
    maxLen: 8,
    story:
      "Bà Hai muốn đèn hành lang tự sáng khi có người đi qua, và sáng thêm một lúc sau khi người ta đi khỏi (chứ tắt phụt là té cầu thang). 🔋 Tụ điện tích điện rồi xả thêm 2 nhịp — đúng thứ bạn cần. Hành lang dài, nhớ chuyện sụt áp.",
    rules: [
      "Đèn hành lang sáng khi có CHUYỂN ĐỘNG, và sáng thêm 2 nhịp sau khi hết chuyển động.",
      "Quạt thông gió chạy cùng lúc với đèn hành lang, NHƯNG tắt khi MẤT ĐIỆN LƯỚI (chạy ắc quy thì tiết kiệm).",
      "Dây dài tối đa 8 ô.",
    ],
    tools: [...ALL, "REP", "CAP", "DELAY"],
    map: [
      "####################",
      "#M...#......#...1..#",
      "#.......2..........#",
      "#P.................#",
      "#....#......#......#",
      "####################",
    ],
    labels: [
      { c: 1, r: 1, t: "Phòng máy", dy: -1 },
      { c: 6, r: 1, t: "Sảnh", dy: -1 },
      { c: 13, r: 1, t: "Hành lang", dy: -1 },
    ],
    inputs: [
      { id: "M", name: "Cảm biến chuyển động", icon: "🚶", on: "Có người", off: "Vắng" },
      { id: "P", name: "Mất điện lưới", icon: "🔋", on: "Mất điện", off: "Có điện" },
    ],
    outputs: [
      { id: "L", name: "Đèn hành lang", icon: "💡", on: "Sáng", off: "Tắt" },
      { id: "F", name: "Quạt thông gió", icon: "🌀", on: "Chạy", off: "Tắt" },
    ],
    kind: "seq",
    seqs: [
      { name: "Có người đi ngang", steps: [{ M: 1, P: 0 }, { M: 0, P: 0 }, { M: 0, P: 0 }, { M: 0, P: 0 }, { M: 0, P: 0 }] },
      { name: "Người đi rồi quay lại", steps: [{ M: 1, P: 0 }, { M: 0, P: 0 }, { M: 1, P: 0 }, { M: 0, P: 0 }, { M: 0, P: 0 }, { M: 0, P: 0 }] },
      { name: "Cúp điện giữa chừng", steps: [{ M: 1, P: 0 }, { M: 1, P: 1 }, { M: 0, P: 1 }, { M: 0, P: 0 }, { M: 0, P: 0 }] },
      { name: "Đêm vắng", steps: [{ M: 0, P: 0 }, { M: 0, P: 1 }, { M: 0, P: 0 }] },
    ],
    ref: (i, m) => {
      const L = i.M || (m.h || 0) > 0 ? 1 : 0;
      m.h = i.M ? 2 : Math.max(0, (m.h || 0) - 1);
      return { L, F: L && !i.P ? 1 : 0 };
    },
    accidents: [{ when: (i, o) => o.F && i.P, icon: "🪫", msg: "Cúp điện mà quạt vẫn quay vù vù, ắc quy cạn sạch trong 10 phút. Bà Hai ngồi quạt tay cả đêm." }],
    salary: 450000,
    budget: { 2: 200000, 3: 135000 },
  },
  {
    id: "L11",
    chapter: 3,
    title: "Mưa dột ở xưởng in",
    place: "Xưởng in của ông Sáu",
    client: "Ông Sáu (chủ xưởng in)",
    mech: ["water", "latch", "seq", "fan"],
    story:
      "Xưởng in cần còi báo khói: có khói là hú, và hú MÃI cho tới khi bấm nút Reset (khói tan rồi cũng phải hú). Mái xưởng dột tứ tung — 💧 dây nào chạy qua vũng nước là chập, lúc nào cũng có điện. Chỉ còn đúng một lối khô.",
    rules: [
      "Còi báo cháy hú khi có KHÓI, và GIỮ tiếng hú cho tới khi bấm RESET.",
      "Đèn xanh “an toàn” sáng khi còi KHÔNG hú.",
      "Tránh các vũng nước 💧.",
    ],
    tools: [...ALL, "REP", "DELAY"],
    map: [
      "##################",
      "#S.....~~~.......#",
      "#......~~~...1...#",
      "#R.....~~~.......#",
      "#..............2.#",
      "#......~~~.......#",
      "#......~~~.......#",
      "##################",
    ],
    labels: [
      { c: 1, r: 1, t: "Văn phòng", dy: -1 },
      { c: 11, r: 1, t: "Xưởng in", dy: -1 },
    ],
    inputs: [
      { id: "S", name: "Cảm biến khói", icon: "💨", on: "Có khói", off: "Sạch" },
      { id: "R", name: "Nút Reset", icon: "🔘", on: "Bấm", off: "Thả" },
    ],
    outputs: [
      { id: "H", name: "Còi báo cháy", icon: "🚨", on: "Hú", off: "Im" },
      { id: "G", name: "Đèn xanh an toàn", icon: "🟢", on: "Sáng", off: "Tắt" },
    ],
    kind: "seq",
    seqs: [
      { name: "Khói thoáng qua", steps: [{ S: 0, R: 0 }, { S: 1, R: 0 }, { S: 0, R: 0 }, { S: 0, R: 0 }] },
      { name: "Bấm reset", steps: [{ S: 1, R: 0 }, { S: 0, R: 0 }, { S: 0, R: 1 }, { S: 0, R: 0 }] },
      { name: "Reset khi vẫn còn khói", steps: [{ S: 1, R: 0 }, { S: 1, R: 1 }, { S: 0, R: 1 }, { S: 0, R: 0 }] },
    ],
    ref: (i, m) => {
      m.y = i.S || (m.y && !i.R) ? 1 : 0;
      return { H: m.y, G: m.y ? 0 : 1 };
    },
    accidents: [{ when: (i, o) => o.H && o.G, icon: "🤡", msg: "Còi hú inh ỏi mà đèn “an toàn” vẫn xanh lè. Công nhân không biết nên chạy hay nên ngồi." }],
    salary: 500000,
    budget: { 2: 160000, 3: 110000 },
  },

  // ───────────────────────── CHƯƠNG 4 ─────────────────────────
  {
    id: "L12",
    chapter: 4,
    title: "Khách sạn của sếp tổng",
    place: "Khách sạn ABC Riverside",
    client: "Ông Bảy (sếp tổng ABC)",
    mech: ["drop", "emi", "rat", "water", "fan"],
    maxLen: 9,
    story:
      "Ông Bảy nhớ mặt bạn từ vụ nút dừng khẩn. Ông giao luôn phòng tổng thống của khách sạn ABC Riverside: thẻ phòng, cửa sổ, báo cháy — và cái sảnh ở tận đầu kia. Hầm kỹ thuật có chuột, trần thì dột, hành lang thì hẹp. Làm đẹp thì lương cao, làm ẩu thì… tự trả tiền linh kiện.",
    rules: [
      "Máy lạnh chạy khi: CẮM THẺ phòng, cửa sổ ĐÓNG và KHÔNG có cháy.",
      "Đèn phòng sáng khi: CẮM THẺ hoặc CÓ CHÁY (để khách thấy đường chạy).",
      "Loa ở sảnh và đèn thoát hiểm bật khi: CÓ CHÁY.",
      "Dây dài tối đa 9 ô.",
    ],
    tools: [...ALL, "REP", "CAT"],
    map: [
      "######################",
      "#K....#..............#",
      "#.....#....~~~...4...#",
      "#W..1.#....~~~.......#",
      "#..........~~~.......#",
      "#.....##########.#####",
      "#F....#..............#",
      "#.....#.rr3rrr.......#",
      "#2....#.rrrrrr.......#",
      "#.....#..............#",
      "######################",
    ],
    labels: [
      { c: 1, r: 1, t: "Phòng tổng thống", dy: -1 },
      { c: 7, r: 1, t: "Hành lang tầng", dy: -1 },
      { c: 7, r: 6, t: "Sảnh", dy: -1 },
    ],
    inputs: [
      { id: "K", name: "Ổ cắm thẻ phòng", icon: "💳", on: "Có thẻ", off: "Rút thẻ" },
      { id: "W", name: "Cảm biến cửa sổ", icon: "🪟", on: "Mở", off: "Đóng" },
      { id: "F", name: "Đầu báo cháy", icon: "🔥", on: "Có cháy", off: "Bình thường" },
    ],
    outputs: [
      { id: "A", name: "Máy lạnh", icon: "❄️", on: "Chạy", off: "Tắt" },
      { id: "L", name: "Đèn phòng", icon: "💡", on: "Sáng", off: "Tắt" },
      { id: "S", name: "Loa sảnh", icon: "📢", on: "Phát báo động", off: "Nhạc nhẹ" },
      { id: "E", name: "Đèn thoát hiểm", icon: "🟩", on: "Sáng", off: "Tắt" },
    ],
    kind: "comb",
    logic: (i) => ({ A: i.K & !i.W & !i.F, L: i.K | i.F, S: i.F, E: i.F }),
    accidents: [
      { when: (i, o) => i.F && !o.S, icon: "🔥", msg: "Cháy tới nơi mà loa sảnh vẫn phát nhạc Trịnh. Khách tưởng là hiệu ứng sân khấu." },
      { when: (i, o) => o.A && i.W, icon: "🥵", msg: "Cửa sổ mở toang mà máy lạnh vẫn chạy hết công suất — làm mát cả bờ sông. Ông Bảy xem hóa đơn và nhớ tới bạn." },
    ],
    salary: 1200000,
    budget: { 2: 490000, 3: 340000 },
  },
];

export const MECH = {
  route: { icon: "🧭", name: "Đi dây", desc: "Dây chỉ đi thẳng; bấm vào ô trống để đặt tiếp điểm (2k) rồi rẽ." },
  boom: { icon: "💥", name: "Quá tải", desc: "Thiết bị chỉ chịu 1 dây vào; nối thêm là nổ, mất dây và đền 20k." },
  fan: { icon: "🔥", name: "Chia nhánh", desc: "Nguồn & linh kiện chia tối đa 2 nhánh (Bộ khuếch đại: 4). Quá là nổ." },
  drop: { icon: "📉", name: "Sụt áp", desc: "Dây dài quá giới hạn thì đầu kia không nhận được điện." },
  emi: { icon: "⚡", name: "Nhiễu", desc: "Hai dây khác tín hiệu chạy sát nhau quá 3 ô sẽ rò điện sang nhau." },
  rat: { icon: "🐀", name: "Chuột", desc: "Dây đi qua ổ chuột sẽ bị cắn đứt khi nghiệm thu — trừ khi có mèo canh." },
  water: { icon: "💧", name: "Dột", desc: "Dây chạy qua vũng nước bị chập: lúc nào cũng có điện." },
  carry: { icon: "🔗", name: "Nối tiếp", desc: "Nhận lại mạch màn trước; đồ cũ không tính tiền." },
  handover: { icon: "📜", name: "Bàn giao", desc: "Nhận mạch của người khác, kèm ghi chú… đáng ngờ." },
  cap: { icon: "🔋", name: "Tụ điện", desc: "Giữ điện thêm 2 nhịp sau khi dây vào mất điện." },
  seq: { icon: "⏱️", name: "Theo nhịp", desc: "Nghiệm thu theo kịch bản nhiều nhịp liên tiếp." },
  latch: { icon: "🔐", name: "Tự giữ", desc: "Mạch phải nhớ trạng thái (vòng hồi tiếp)." },
};

// Mạch dự phòng khi người chơi chưa có mạch của màn trước (sinh tự động từ lời giải tham chiếu)
export const FALLBACK = {"L3":{"parts":[{"id":"nM","type":"NOT","c":6,"r":6},{"id":"a1","type":"AND","c":2,"r":2},{"id":"o1","type":"NOR","c":6,"r":7},{"id":"o2","type":"NOR","c":8,"r":6},{"id":"nK","type":"NOT","c":8,"r":4}],"wires":[{"id":"w1","from":"in:M","to":"a1","pts":[[2,1],[2,2]]},{"id":"w2","from":"in:N","to":"a1","pts":[[2,3],[2,2]]},{"id":"w3","from":"a1","to":"out:S","pts":[[2,2],[16,2]]},{"id":"w4","from":"in:M","to":"nM","pts":[[2,1],[3,1],[3,6],[6,6]]},{"id":"w5","from":"nM","to":"o1","pts":[[6,6],[6,7]]},{"id":"w6","from":"in:N","to":"o1","pts":[[2,3],[2,4],[5,4],[5,7],[6,7]]},{"id":"w7","from":"o1","to":"out:Q","pts":[[6,7],[13,7],[13,6]]},{"id":"w8","from":"in:K","to":"nK","pts":[[17,6],[17,4],[8,4]]},{"id":"w9","from":"nM","to":"o2","pts":[[6,6],[8,6]]},{"id":"w10","from":"nK","to":"o2","pts":[[8,4],[8,6]]},{"id":"w11","from":"o2","to":"out:P","pts":[[8,6],[9,6]]}]},"L6":{"parts":[{"id":"nB","type":"NOT","c":1,"r":5},{"id":"a","type":"AND","c":1,"r":3}],"wires":[{"id":"w1","from":"in:A","to":"a","pts":[[1,1],[1,3]]},{"id":"w2","from":"in:B","to":"nB","pts":[[1,6],[1,5]]},{"id":"w3","from":"nB","to":"a","pts":[[1,5],[1,3]]},{"id":"w4","from":"a","to":"out:C","pts":[[1,3],[16,3],[16,2]]},{"id":"w5","from":"in:B","to":"out:F","pts":[[1,6],[5,6],[5,5],[16,5],[16,6]]}]}};

// Mạch anh Tư Lười để lại (màn 9)
export const HANDOVER_L9 = {"parts":[{"id":"rp","type":"REP","c":6,"r":4},{"id":"d","type":"OR","c":6,"r":2},{"id":"l","type":"OR","c":11,"r":7},{"id":"h","type":"AND","c":14,"r":5}],"wires":[{"id":"t1","from":"in:R","to":"rp","pts":[[1,1],[1,4],[6,4]]},{"id":"t2","from":"rp","to":"d","pts":[[6,4],[6,2]]},{"id":"t3","from":"d","to":"out:D","pts":[[6,2],[13,2]]},{"id":"t4","from":"in:O","to":"d","pts":[[14,4],[14,3],[16,3],[16,1],[6,1],[6,2]]},{"id":"t5","from":"rp","to":"l","pts":[[6,4],[6,7],[11,7]]},{"id":"t6","from":"in:M","to":"l","pts":[[15,7],[11,7]]},{"id":"t7","from":"l","to":"out:L","pts":[[11,7],[11,6]]},{"id":"t8","from":"rp","to":"h","pts":[[6,4],[9,4],[9,5],[14,5]]},{"id":"t9","from":"in:O","to":"h","pts":[[14,4],[14,5]]},{"id":"t10","from":"h","to":"out:H","pts":[[14,5],[14,6],[15,6]]}]};

// Gắn dữ liệu sinh tự động vào màn tương ứng
for (const L of LEVELS) {
  if (L.carry && FALLBACK[L.carry]) L.fallback = FALLBACK[L.carry];
  if (L.id === "L9") L.handover.board = HANDOVER_L9;
}
