# Vận hành máy chủ StoryCraft

> Mốc 11 (bản `0.11.9`). Mục 1–5: **máy cá nhân**, không cần tài khoản Cloudflare. Mục 6: môi trường Thử / Chạy thật trên Cloudflare (tùy chọn). Mục 7: sao lưu, khôi phục (chạy được cả trên máy).

## 1. Chạy trên máy sau khi clone
Cần Node 22 trở lên. Không cần tài khoản Cloudflare, khóa API hay mạng ngoài (KIEN-TRUC 9.4).

1. `npm ci`
2. `npm run dev:server`: máy chủ ở `http://127.0.0.1:8787`. D1 `sys`, kho SQLite của từng trường (Durable Object `SchoolDb`) và R2 chạy giả lập; dữ liệu lưu ở `.wrangler/state` (xóa thư mục này là về trắng).
3. `npm run seed:server`: nạp dữ liệu thử, in ra màn hình:
   - quản trị hệ thống `admin@thu.local`;
   - Trường Thử A, B: `qt-a@thu.local` (quản trị trường), `gv-a@thu.local` (giáo viên); tương tự `-b`;
   - mật khẩu chung `matkhau123`;
   - lớp 3A, mã lớp `311111` (A) / `322222` (B), 5 học sinh, PIN `1234`, `2345`, `3456`, `4567`, `5678`.
4. `npm run dev`: mở app, bấm "Đăng nhập". App gọi `/api`, Vite chuyển sang máy chủ ở bước 2.

Chạy lại `npm run seed:server` không tạo trùng.

**Máy khác cùng mạng (Wi-Fi) dùng bản trên máy:** ở bước 4 chạy `npm run dev:lan` thay cho `npm run dev`. Vite nghe mọi địa chỉ mạng, dùng HTTPS chứng chỉ tự ký (`@vitejs/plugin-basic-ssl`) và in địa chỉ `Network: https://<IP>:5173/`; máy khác mở địa chỉ đó, lần đầu bấm "Nâng cao → Tiếp tục" qua cảnh báo chứng chỉ. Cần HTTPS vì camera (quét QR), sao chép, `crypto.subtle` (tải tệp lên) chỉ chạy ở địa chỉ an toàn. Máy chủ API vẫn chỉ nghe `127.0.0.1` (Vite chuyển `/api`, cả WebSocket). Windows hỏi tường lửa thì cho Node.js trên mạng Private.

Dữ liệu demo theo tình huống (5 bước, xem `docs/DEMO.md`): `npm run demo -- buoc N` hoặc `npm run demo -- tong`; hoặc nút ở màn đăng nhập.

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
- **Đưa dữ liệu trên máy lên (đợt 8):** chọn "Nơi lưu" là trường, mở "Tài khoản" → "Đưa dữ liệu trên máy lên tài khoản" (`#/dua-len`). Chọn course (có thể gồm Thùng rác), Take note, Mẫu của tôi → "Đưa lên"; mỗi mục báo Đạt / Đã có / Lỗi. Bài đã có trên máy chủ (cùng mã) thì bỏ qua. Dữ liệu trên máy giữ nguyên.
- **Đồng ý (đợt 8, SPEC §20):** quản trị trường ghi ở trang lớp (mục "Đồng ý của phụ huynh"): chọn học sinh, loại (ghi nhận tương tác / ghi âm / chụp ảnh), đồng ý hay rút lại, bằng chứng (bắt buộc). Giáo viên xem có / không ở "Lớp của tôi" → "Đồng ý". Học sinh chưa có đồng ý ghi nhận tương tác vẫn làm bài, nhưng máy chủ gắn sự kiện với `anon`. Ghi âm / chụp ảnh chỉ bật được khi cả lớp có đồng ý (dùng ở mốc 14).
- **Nhật ký truy cập (đợt 8):** ghi đồng ý, in thẻ / đặt lại PIN, các thao tác xóa, khôi phục trường đều ghi một dòng. Xem ở "Tài khoản" → "Nhật ký truy cập" (quản trị trường: cả trường; giáo viên: phần của mình).

## 5. Kiểm
- `npm run test:server`: kiểm máy chủ (mỗi tệp tự chạy một máy chủ riêng ở cổng 879x / 880x). `m11-sao-luu.test.ts` diễn tập sao lưu → làm hỏng → khôi phục trên Miniflare.
- `npm run test:e2e`: kiểm trình duyệt; Playwright tự chạy app (cổng 4173) và máy chủ (8787, dữ liệu ở `.wrangler/e2e`).

## 6. Cloudflare thật (tùy chọn, đợt 9)
Hai môi trường trong `server/wrangler.toml`: `thu` (Thử, tên có hậu tố `-thu`) và `that` (Chạy thật). Mỗi môi trường có D1, R2, Durable Object riêng. Không có `DEV_TOOLS`.

1. Tạo tài khoản Cloudflare, cài đặt đăng nhập: `npx wrangler login`.
2. Tạo D1 và R2 cho môi trường (ví dụ Thử), đặt vị trí gợi ý châu Á – Thái Bình Dương (KIEN-TRUC 7.5):
   - `npx wrangler d1 create storycraft-sys-thu --location apac` và `npx wrangler d1 create storycraft-thu-mau8 --location apac`; chép `database_id` in ra vào khối `[env.thu]` (thay `DIEN-SAU-KHI-TAO`).
   - `npx wrangler r2 bucket create storycraft-thu` và `npx wrangler r2 bucket create storycraft-du-phong-thu`.
3. Đặt mã tạo quản trị đầu tiên (bí mật, không ghi vào tệp): `npx wrangler secret put BOOTSTRAP_TOKEN --config server/wrangler.toml --env thu`.
4. Triển khai: `npm run build` (app), rồi `npm run deploy:thu` (Worker). Chạy thật: thay `thu` bằng `that` ở mọi bước, lệnh `npm run deploy:that`. Luôn triển khai Thử trước (KIEN-TRUC 9.1).
5. Tệp di chuyển (`server/migrations/`) **chạy tự động**: D1 `sys` lúc Worker nhận yêu cầu đầu tiên, kho mỗi trường lúc mở kho trường đó. Không có bước chạy tay.
6. Tạo quản trị hệ thống: `npm run tao-quan-tri -- <email> --url https://<địa chỉ Worker> --token <mã ở bước 3>`.
7. App (thư mục `dist/`) do chính Worker phục vụ (khóa `assets` trong khối `[env.*]`, `run_worker_first = ["/api/*"]`): app và `/api` cùng một địa chỉ `https://<tên Worker>.<tài khoản>.workers.dev`, không cần Pages. Vì vậy phải `npm run build` trước mỗi lần triển khai. Tên miền riêng (tùy chọn): trang quản lý Cloudflare → Workers → Settings → Domains & Routes. Gói Workers Free giới hạn 10 ms CPU mỗi yêu cầu, băm mật khẩu PBKDF2 100.000 vòng lúc đăng nhập có thể vượt; nên dùng Workers Paid.

Ghi lần triển khai Thử và lần diễn tập khôi phục vào `docs/KIEM-THU-TAY.md`.

## 7. Sao lưu, khôi phục (đợt 9; KIEN-TRUC 9.2, 9.3)
- **Tự động:** môi trường `thu` / `that` sao lưu hằng tuần (18:13 UTC thứ Bảy, tức 01:13 sáng Chủ nhật giờ Việt Nam; `triggers.crons` trong `wrangler.toml`). Mỗi lần: `backup/<lúc>/sch/<trường>.json` (mọi bảng của kho trường) và `backup/<lúc>/sys.json` (D1 `sys`, bỏ phiên đăng nhập) trên R2; rồi chép mọi tệp R2 mới sang bucket dự phòng (`R2_BACKUP`).
- **Bằng tay** (máy chủ đang chạy; đăng nhập bằng quản trị hệ thống, hỏi email / mật khẩu hoặc đặt `SC_EMAIL`, `SC_PASSWORD`; thêm `--url <địa chỉ>` cho môi trường khác):
  - `npm run van-hanh -- sao-luu`: sao lưu ngay.
  - `npm run van-hanh -- ds-sao-luu <mã trường>`: các bản sao lưu của trường (mới trước).
  - `npm run van-hanh -- khoa <mã trường> bat` / `tat`: chặn / mở ghi (bảo trì). Đang chặn thì mọi ghi của trường trả lỗi 503 "Trường đang được khôi phục dữ liệu", học sinh không vào được; đọc vẫn được.
  - `npm run van-hanh -- khoi-phuc <mã trường> [tệp]`: hỏi lại, rồi khôi phục (mặc định bản mới nhất).
- **Khôi phục làm gì:** chặn ghi → thay toàn bộ dữ liệu kho trường bằng bản sao lưu (cấu trúc bảng giữ theo bản hiện tại; nhật ký truy cập giữ dòng hiện có, chỉ thêm dòng thiếu) → khớp lại mã lớp ở `sys` → kiểm chéo mọi `courses.r2_key`, `sessions.r2_events` có tệp R2 (thiếu mà bucket dự phòng còn thì chép về; không còn thì báo) → mở lại ghi → ghi `access_log`. Trường khác không bị chạm. Tài khoản, vai trò (ở `sys`) không đổi.
- **Diễn tập:** mỗi học kỳ trên môi trường Thử: `sao-luu` → đổi vài dữ liệu → `khoi-phuc` → xem lại dữ liệu và nhật ký.
- Khôi phục theo thời điểm (từng phút) của Durable Object SQLite: Cloudflare có cơ chế riêng; chưa kiểm cách dùng và cửa sổ thời gian (cần tài khoản thật). Tới lúc đó dùng bản sao lưu hằng tuần ở trên.
