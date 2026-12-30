# ⚡ Kỹ sư điện bất đắc dĩ

Game giải đố mạch điện logic chạy trên trình duyệt. Mỗi màn là mặt cắt một công trình (nhà ở, tiệm tạp hóa, văn phòng, bệnh viện, nhà máy…). Người chơi kéo dây từ **nguồn** qua các **cổng logic “đời thường hóa”** (Khóa an toàn = AND, Nối song song = OR, Rơ-le đảo = NOT, Công tắc đảo chiều = XOR, NAND, NOR, Rơ-le trễ = DELAY) tới **thiết bị**, rồi bấm **Nghiệm thu**. Sai một tình huống là… *tai nạn nghề nghiệp*.

- 20 màn / 5 chương: 14 màn theo kịch bản gốc + 6 màn thưởng siêu khó (chỉ dùng NAND, tự chế XOR, phao bơm có hysteresis, bộ đếm 2 bit, trạm sạc ưu tiên 3 cấp, lò hơi trùm cuối).
- Mạch tổ hợp (kiểm tra cả bảng chân lý) và mạch tuần tự (kiểm tra theo kịch bản nhiều nhịp, có hồi tiếp/latch).
- Giới hạn linh kiện, chấm ⭐ theo số linh kiện dùng.
- Đăng nhập Google, đổi tên (mặc định ngẫu nhiên kiểu “Cò kỹ sư”, “Gấu kỹ sư”), bảng xếp hạng theo **số màn đã qua** (bằng nhau thì ai đạt mốc trước đứng trên).
- Chơi được không cần đăng nhập (tiến độ lưu trong trình duyệt; đăng nhập sẽ gộp tiến độ lên tài khoản).
- Hỗ trợ chuột và cảm ứng (điện thoại: chạm chấm thứ nhất rồi chạm chấm thứ hai để nối dây).

## Cấu trúc

```
index.html            Trang game
css/style.css         Giao diện
js/config.js          Cấu hình Firebase + tên collection
js/levels.js          Định nghĩa linh kiện và 20 màn chơi
js/sim.js             Bộ mô phỏng mạch (hỗ trợ hồi tiếp, rơ-le trễ)
js/board.js           Bảng mạch SVG kéo-thả
js/firebase.js        Đăng nhập Google + Firestore
js/main.js            Luồng game, giao diện, bảng xếp hạng
v2/                   Version 2 — “Kỹ sư điện có lương” (xem mục bên dưới)
firestore.rules       Rules cho collection người chơi (V1 + V2)
.github/workflows/pages.yml   Tự deploy lên GitHub Pages
```

Không có bước build: toàn bộ là HTML/CSS/JS thuần (ES modules), Firebase SDK tải từ CDN.

## Chạy thử trên máy

ES modules không chạy qua `file://`, cần một web server tĩnh bất kỳ:

```bash
cd test            # thư mục chứa index.html
python3 -m http.server 8080
# mở http://localhost:8080
```

`localhost` mặc định đã được Firebase cho phép đăng nhập.

## Cấu hình Firebase (làm 1 lần)

Project đang dùng: `duy-a7924` (xem `js/config.js`).

1. **Bật đăng nhập Google**: Firebase Console → *Authentication* → *Sign-in method* → *Google* → Enable.
2. **Cho phép tên miền deploy**: *Authentication* → *Settings* → *Authorized domains* → *Add domain* → thêm `<tên-github>.github.io` (hoặc tên miền riêng của bạn).
3. **Firestore Rules**: *Firestore Database* → *Rules*. Copy 2 khối `match /kysudien_players/{uid} { ... }` (V1) và `match /kysudien2_players/{uid} { ... }` (V2) trong file `firestore.rules` **vào bên trong** rules hiện có, rồi *Publish*.
   > ⚠️ Project này còn app khác dùng Firestore. Đừng dán đè cả file, nếu không app kia sẽ mất quyền truy cập.

   Chưa làm bước này thì game vẫn chơi được nhưng bảng xếp hạng báo `permission-denied`.

Dữ liệu được lưu ở collection `kysudien_players/{uid}`:
`{ name, cleared, stars, reachedAt, score = cleared*10^13 + (10^13 - reachedAt), progress: {L1: 3, ...}, createdAt, updatedAt }`.
Bảng xếp hạng sắp theo `score` giảm dần, nên không cần tạo composite index.

Version 2 lưu ở `kysudien2_players/{uid}`:
`{ name, cleared, stars, money, progress: {L1: 3, ...}, profits: {L1: 48000, ...}, createdAt, updatedAt }`.
Bảng “Đại gia” sắp theo `money` (tổng tiền lời tốt nhất của các màn, có thể âm).

## Deploy lên GitHub Pages

GitHub Pages chỉ phục vụ từ **gốc repo** (hoặc `/docs`), nên cách đơn giản nhất là cho game một repo riêng:

```bash
cd test
git init -b main
git add .
git commit -m "Kỹ sư điện bất đắc dĩ"
git remote add origin https://github.com/<tên-github>/<tên-repo>.git
git push -u origin main
```

Sau đó trên GitHub: *Settings* → *Pages* → *Build and deployment* → **Source: GitHub Actions**. Workflow `.github/workflows/pages.yml` sẽ tự deploy mỗi lần push lên `main`. Trang sẽ nằm ở `https://<tên-github>.github.io/<tên-repo>/`.

(Không muốn dùng Actions: chọn *Source: Deploy from a branch* → `main` / `(root)`. File `.nojekyll` đã có sẵn.)

Nhớ thêm `<tên-github>.github.io` vào *Authorized domains* (bước 2 ở trên), nếu không nút đăng nhập Google sẽ báo `auth/unauthorized-domain`.

## Thêm / sửa màn chơi

Mỗi màn là một object trong `LEVELS` (`js/levels.js`):

- `inputs` / `outputs`: nguồn và thiết bị (`id`, tên, icon, nhãn trạng thái bật/tắt, câu “tai nạn” khi bật sai / tắt sai).
- `tools`: các linh kiện được phép dùng. `maxGates`: ngân sách. `par`: số linh kiện để được 3 sao.
- Mạch tổ hợp: `kind: "comb"` + `logic(i) => ({OUT: 0|1})`, bộ test tự sinh toàn bộ bảng chân lý.
- Mạch tuần tự: `kind: "seq"` + `seqs` (các kịch bản, mỗi bước là mảng giá trị đầu vào) + `ref(i, mem)` là mô hình tham chiếu có bộ nhớ.
- `accidents`: các tai nạn đặc biệt `{ when(i, o), icon, msg }`. Điều kiện `when` chỉ được đúng khi kết quả sai.
- `scene`: bố cục phòng/tầng của mặt cắt công trình.

## Version 2 — Kỹ sư điện có lương (`v2/`)

Nối tiếp câu chuyện V1: anh kỹ sư giờ nhận thầu, **tự bỏ tiền mua linh kiện**, qua màn thì lĩnh lương. Mở từ nút **🚀 Version 2** cạnh nút Xếp hạng của V1 (hoặc đi thẳng `/v2/`).

- **Tiền:** linh kiện không giới hạn nhưng có giá (NOT 10k, NAND/NOR 15k, AND/OR 20k, XOR 35k, Lặp tín hiệu 30k, Tụ 25k, Rơ-le trễ 40k, Mèo 50k), dây 1k/ô, mỗi điểm rẽ 2k, cháy nổ đền 20k. **Lời = lương − chi phí**, có thể âm. Mỗi màn giữ lần lời cao nhất; tổng lại thành ví tiền và xếp hạng “💰 Đại gia”.
- **Sao:** 1⭐ = nghiệm thu đạt; 2⭐ / 3⭐ khi tổng chi tiêu ≤ ngân sách ghi rõ ở từng màn.
- **Bản đồ 2D có tường:** dây chỉ đi thẳng theo ô, muốn rẽ phải đặt điểm nối; 2 dây chỉ được cắt vuông góc, không được chồng nhau.
- **Quá tải:** mỗi đầu ra chỉ chia tối đa 2 dây (Lặp tín hiệu chia 4), mỗi thiết bị nhận 1 dây, cổng nhận đúng số chân. Nối quá là **BÓC!**, cháy mất các dây dính vào.
- **Sụt áp:** dây dài hơn giới hạn của màn thì tới nơi chỉ còn 0; đặt **Lặp tín hiệu** giữa đường để nạp lại.
- **Nhiễu EMI:** 2 dây khác nguồn chạy song song sát nhau từ 4 ô trở lên thì lây tín hiệu (thành OR của nhau).
- **Nước** làm chập dây (luôn ra 1); **ổ chuột** cắn ngẫu nhiên dây đi qua khi nghiệm thu, trừ khi có **Mèo** canh trong bán kính 2 ô.
- **Tụ** giữ tín hiệu thêm 2 nhịp, **Rơ-le trễ** ra tín hiệu của nhịp trước.
- **Cốt truyện liên tục:** có màn mang nguyên mạch của màn trước sang và sếp gọi điện đổi yêu cầu (linh kiện cũ có dấu ♻, không tính tiền); màn 9 là **bàn giao** mạch dở dang của “Tư Lười” kèm giấy nhắn.
- 12 màn / 4 chương, có thử tay theo nhịp, biên bản tai nạn, phiếu lương.

Cấu trúc: `v2/js/engine.js` (luật chơi, mô phỏng, tính tiền), `v2/js/levels.js` (bản đồ và kịch bản), `v2/js/grid.js` (bản đồ SVG, vẽ dây), `v2/js/cloud.js` (Firebase), `v2/js/main.js` (giao diện). V2 dùng chung tên người chơi và cấu hình Firebase với V1.

Ký tự bản đồ trong `levels.js`: `.` sàn, `#` tường, `x` vật cản, `~` nước, `r` ổ chuột, chữ in hoa = nguồn, chữ số n = thiết bị thứ n.
