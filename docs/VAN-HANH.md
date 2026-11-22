# Vận hành máy chủ StoryCraft

> Mốc 11. Bản này viết cho **máy cá nhân** (đợt 1–4). Môi trường Thử / Chạy thật trên Cloudflare, sao lưu và khôi phục bổ sung ở đợt 9 (`DE-XUAT-KE-HOACH-MOC-11.md`).

## 1. Chạy trên máy sau khi clone
Cần Node 22 trở lên. Không cần tài khoản Cloudflare, khóa API hay mạng ngoài (KIEN-TRUC 9.4).

1. `npm ci`
2. `npm run dev:server`: máy chủ ở `http://127.0.0.1:8787`. D1 `sys`, kho SQLite của từng trường (Durable Object `SchoolDb`) và R2 chạy giả lập; dữ liệu lưu ở `.wrangler/state` (xóa thư mục này là về trắng).
3. `npm run seed:server`: nạp dữ liệu thử, in ra màn hình:
   - quản trị hệ thống `admin@thu.local`;
   - Trường Thử A, B: `qt-a@thu.local` (quản trị trường), `soan-a@thu.local` (người soạn), `gv-a@thu.local` (giáo viên); tương tự `-b`;
   - mật khẩu chung `matkhau123`;
   - lớp 3A, mã lớp `311111` (A) / `322222` (B), 5 học sinh, PIN `1234`, `2345`, `3456`, `4567`, `5678`.
4. `npm run dev`: mở app, bấm "Đăng nhập". App gọi `/api`, Vite chuyển sang máy chủ ở bước 2.

Chạy lại `npm run seed:server` không tạo trùng.

## 2. Tài khoản quản trị hệ thống đầu tiên
`npm run tao-quan-tri -- <email>`: hỏi họ tên và mật khẩu (ít nhất 8 ký tự), gọi máy chủ đang chạy.
- Trên máy dùng mã `dev-local` (biến `BOOTSTRAP_TOKEN` trong `server/wrangler.toml`).
- Môi trường thật: đặt `BOOTSTRAP_TOKEN` là bí mật của Worker, chạy `npm run tao-quan-tri -- <email> --url <địa chỉ> --token <mã>`.
- Email đã có thì được cấp quyền quản trị hệ thống và đặt lại mật khẩu (mọi phiên cũ bị hủy).

## 3. Từ quản trị hệ thống tới học sinh
1. Quản trị hệ thống (`#/he-thong`): tạo trường, "Mời quản trị trường" → link mời (hết hạn 7 ngày, dùng một lần; app chưa gửi email, sao chép link gửi tay).
2. Quản trị trường (`#/truong/<id>`): thêm khối, lớp (mã lớp 6 số tự sinh); mời giáo viên / người soạn (từng người hoặc nhập tệp `.xlsx` / `.csv` có cột Họ tên, Email, Vai trò); trang lớp: gán giáo viên, nhập học sinh từ tệp (cột Họ tên), in thẻ đăng nhập.
3. Giáo viên (`#/lop`): "Mở buổi" (một chạm), đặt lại PIN cho học sinh lớp mình.
4. Học sinh (`#/hoc`): mã lớp → chọn tên → PIN, hoặc quét QR trên thẻ. Chỉ vào được khi lớp đang có buổi.

## 4. Những điều cần biết
- **PIN chỉ hiện một lần** (lúc thêm học sinh hoặc đặt lại). Máy chủ chỉ giữ băm, nên "In lại thẻ cả lớp" là đặt PIN mới cho cả lớp.
- Sai mật khẩu hoặc PIN 5 lần: khóa 1 phút. Giáo viên đặt lại PIN thì mở khóa luôn.
- "Máy dùng chung" khi đăng nhập: phiên hết khi đóng trình duyệt, tối đa 8 giờ. Máy riêng: 30 ngày. Đổi mật khẩu thì các máy khác bị đăng xuất.
- Quản trị hệ thống không xem được dữ liệu học sinh của trường (K4).
- **Bài giảng trên máy chủ (đợt 5, 6):** đã đăng nhập thì trang chủ có ô "Nơi lưu": một trường (bài lưu trên máy chủ) hoặc "Trên máy này" (IndexedDB như trước). Không đăng nhập vẫn dùng app như cũ.
- Mở bài trên máy chủ là xin quyền sửa: người khác đang sửa thì chỉ xem, thanh trên ghi "<tên> đang sửa" và nút "Thử sửa lại". Người kia đóng bài, hoặc mất tín hiệu 2 phút, thì sửa được.
- Mất mạng khi soạn: thanh trên ghi "Mất mạng · đã giữ trên máy"; thay đổi nằm trong IndexedDB (kho `outbox`), tải lại trang vẫn còn, có mạng thì tự gửi. Nếu trong lúc đó người khác đã sửa bài, phần của mình được lưu thành bài mới "<tên bài> (bản của <tên>)".
- Ảnh / âm / video nhúng được máy chủ tách ra R2 (`assets/<sha256>`, trùng thì dùng chung). "Xuất" tải về nhúng lại nên tệp vẫn tự đủ.
- Đổi `docs/schema/course.schema.json` thì chạy `npm run gen:server` (máy chủ dùng bộ kiểm schema sinh sẵn `server/src/gen/courseCheck.js`, vì Worker không cho Ajv tạo mã lúc chạy).
- Đường `/api/v1/dev/*` (nạp dữ liệu thử, kiểm) chỉ có khi `DEV_TOOLS = "1"`, không được bật ở môi trường thật.

## 5. Kiểm
- `npm run test:server`: kiểm máy chủ (mỗi tệp tự chạy một máy chủ riêng ở cổng 879x / 880x).
- `npm run test:e2e`: kiểm trình duyệt; Playwright tự chạy app (cổng 4173) và máy chủ (8787, dữ liệu ở `.wrangler/e2e`).
