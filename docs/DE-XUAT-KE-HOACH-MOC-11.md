# Đề xuất kế hoạch triển khai mốc 11 · Máy chủ, trường, tài khoản

> **Bản 3.0 (23/11/2026):** mốc 11 thu hẹp thành phần nền (máy chủ, kho theo trường, đăng nhập, đồng bộ, R2, sao lưu, đồng ý). Phần vai trò, quản trị trường, Kho bài và Giáo trình theo trường (đợt 3 và 7) làm lại ở mốc 12 theo `SPEC.md` bản 3.0; xem `KE-HOACH-DUNG.md`.

**Trạng thái:** bản 2, **đã duyệt** (22/11/2026, phiên 41). Chưa code; chờ lệnh "code" cho đợt `0.11.1`. Q4–Q10 đã tự quyết theo đề xuất (chủ sản phẩm: "hãy tự quyết đi"), kiểm lại khi duyệt. Bản 2 áp trả lời của chủ sản phẩm: **Q1 giao cho Claude chọn** (ràng buộc: thuận với cấu trúc app hiện tại và **clone về PC chạy được**), **Q2 đồng ý email + mật khẩu**, **Q3 giao cho Claude chọn**. Q4–Q10 còn chờ chốt trước đợt liên quan.

## 0. Ràng buộc mới: chạy được từ bản clone trên PC
Mọi đợt PHẢI chạy được trên máy người dùng sau `git clone`, **không cần tài khoản Cloudflare**:
- `npm ci`, rồi `npm run dev:server` (máy chủ giả lập Miniflare: D1 / R2 / Durable Object lưu ở `.wrangler/`), rồi `npm run dev` (app). Không bước nào cần khóa API hay mạng ngoài.
- Có lệnh tạo dữ liệu thử một dòng (`npm run seed:server`: 2 trường, đủ 4 vai trò, vài lớp / học sinh) để dùng ngay sau khi clone.
- Có lệnh tạo tài khoản quản trị hệ thống đầu tiên (xem Q3).
- `README` hoặc `docs/VAN-HANH.md` ghi đúng các bước trên; kiểm trình duyệt dựng cả hai máy chủ như `playwright.config.ts` hiện nay, chạy được trên PC (Windows / macOS / Linux, không phụ thuộc đường dẫn tuyệt đối hay công cụ riêng của Linux).
- Cloudflare thật (đợt 9) chỉ là bước **tùy chọn** thêm vào sau; nếu người dùng không triển khai thì mốc 11 vẫn nghiệm thu được trên máy.

**Căn cứ:**
- `KE-HOACH-DUNG.md`, khối "Mốc 11" (7 việc, 6 tiêu chí "Hoàn thành khi").
- `SPEC.md` bản 2.7: §11.1–11.6, §15, §16c, §20.
- `KIEN-TRUC.md` bản 1 (đã duyệt): mục 2, 4, 5, 6, 7, 9; tự quyết K1–K8.
- `DE-XUAT-KE-HOACH-MOC-8.md` (Q1–Q4 đã chốt), `DE-XUAT-KE-HOACH-MOC-10.md` (đề nghị bảng `templates`).
- Mã hiện tại đã dò: `src/core/storage.ts`, `src/core/sync.ts`, `src/core/store.ts`, `src/app/ctx.ts`, `src/core/assetHash.ts`, `server/src/*`, `playwright.config.ts`.

**Nền hồi quy:** bản `0.10.32` (kèm sửa 2 kiểm cũ) xanh ngày 22/11/2026: đơn vị 734/734, máy chủ 15/15, trình duyệt 626/626.

---

## 1. Rà soát hiện trạng

### 1.1 Đã có (dùng lại, không làm lại)
| Thứ | Ở đâu | Dùng cho mốc 11 thế nào |
|---|---|---|
| Kiến trúc, mô hình dữ liệu máy chủ, bảng phân quyền, thời hạn lưu | `KIEN-TRUC.md` 4, 6, 7 | Bảng D1 và luật quyền lấy nguyên văn |
| Giao diện lưu thay được: `CourseStorage`, `NoteStorage`, `TemplateStorage`, `EventStore` | `src/core/storage.ts`, `events.ts` | Viết bản máy chủ cho từng giao diện; phần còn lại của app không đổi |
| Gói thay đổi `CoursePack` + giao diện `CourseSync` (`push`, `lock`, `unlock`), `replayPacks` | `src/core/sync.ts`; `store.ts` đã sinh gói | Viết `ServerCourseSync`; máy chủ dùng `replayPacks` để áp gói |
| Băm SHA-256 tài nguyên, gộp trùng | `src/core/assetHash.ts`, `Asset.hash` (bản 10) | Tên tệp R2 `assets/<sha256>` khớp sẵn |
| Bản thử máy chủ: Worker, `LiveRoom`, lớp / học sinh / PIN / buổi | `server/src/*` (727 dòng), đường `/api/thu/*`, màn `#/thu/*` | Giữ nguyên tới mốc 12; mã PIN, khóa sai 5 lần, `LiveRoom` chuyển sang bản thật |
| Kiểm trình duyệt chạy cả app lẫn `wrangler dev` | `playwright.config.ts` (2 `webServer`) | Kiểm mốc 11 chạy trên Miniflare, không cần Cloudflare |

### 1.2 Còn thiếu (mốc 11 phải làm)
- Không có `server/migrations/`; bản thử tự tạo bảng trong `db.ts` (không đúng KIEN-TRUC 9.1).
- Không có đăng nhập người lớn, phiên, vai trò, kiểm quyền theo trường.
- `IndexedDbStorage` là bản lưu duy nhất; `ctx.ts` cố định `LocalCourseSync` (khóa luôn được cấp, `seq` trong bộ nhớ).
- Chưa có kho `outbox` (gửi lại khi có mạng), chưa có màn "chỉ xem, <tên> đang sửa".
- Tài nguyên nhúng `data:` trong `course.library`; chưa có đường tải lên R2.
- Kho bài, Giáo trình là KHUNG cục bộ; chưa có bài Storyline.
- Chưa có nhập Excel, in thẻ, quét QR, ghi nhận đồng ý.

## 2. Mục tiêu con (mỗi đợt phục vụ ít nhất một)

| Mã | Mục tiêu con | Tiêu chí "Hoàn thành khi" tương ứng |
|---|---|---|
| **M1** | Máy chủ thật theo `KIEN-TRUC.md`, **cách ly trường** | "Người dùng trường A không thấy dữ liệu trường B (kiểm tự động theo từng vai trò)" |
| **M2** | Danh tính người lớn và học sinh | "Học sinh vào lớp bằng mã + PIN dưới 30 giây" |
| **M3** | Quản trị trường làm được việc thật | (việc 2 của mốc) |
| **M4** | Bài giảng lưu và đồng bộ trên máy chủ | "Sửa bài trên máy này, mở ở máy khác thấy ngay"; "mất mạng khi soạn thì giữ thay đổi và gửi khi có mạng lại" |
| **M5** | Đưa dữ liệu cục bộ lên, không mất | "Course cục bộ cũ đưa lên không mất dữ liệu" |
| **M6** | Vận hành an toàn | "Sao lưu và khôi phục thử thành công"; đồng ý chặn đúng tính năng |

## 3. Chỗ hở của kế hoạch gốc (bổ sung ở bản này)

| # | Chỗ hở | Hậu quả nếu bỏ qua | Đề xuất |
|---|---|---|---|
| H1 | **K1 (mỗi trường một D1)**: theo hiểu biết hiện có, binding D1 khai báo tĩnh trong `wrangler.toml`; thêm trường mới có thể phải sửa cấu hình và triển khai lại, hoặc gọi D1 qua API REST (chậm hơn, cần khóa API). Chưa kiểm lại tài liệu Cloudflare. | Tạo trường không làm được từ màn quản trị | **Đã xử lý bằng Q1 (a):** Durable Object SQLite theo trường; đợt 1 mở đầu bằng kiểm tạo trường lúc chạy mà không đổi cấu hình |
| H2 | `SPEC.md` §15 và `KE-HOACH-DUNG.md` ghi học sinh vào bằng "mã lớp + **ảnh đại diện** + PIN"; mốc 8 Q2 đã chốt **không có ảnh đại diện** | Thẻ đăng nhập và màn học sinh lệch đặc tả | Q4; ghi "Đề nghị sửa đặc tả" §15 |
| H3 | Học sinh "chỉ vào được khi lớp đang có buổi" (KIEN-TRUC 6.2), nhưng đăng ký buổi là mốc 12 | Không có cách đo "vào lớp dưới 30 giây" | Mốc 11 dùng buổi tối giản sẵn có của bản thử (giáo viên bấm "Mở buổi" với bài bất kỳ); mốc 12 thay bằng đăng ký buổi |
| H4 | Tài nguyên đổi từ `data:` sang `r2:<sha256>`: phải xem `course.schema.json` có chặn dạng `src` không, và tệp xuất course (§11.2 "tự đủ, kèm tài nguyên") phải nhúng lại | Xuất course từ máy chủ ra tệp thiếu ảnh | Đợt 6: xuất thì tải R2 nhúng lại `data:`; đổi schema (nếu cần) thì tăng `formatVersion` 10 → 11 kèm hàm chuyển |
| H5 | Bảng `templates` đã đề nghị ở mốc 10 nhưng chưa áp vào `KIEN-TRUC.md` 4.2 | Mẫu của tôi không có chỗ trên máy chủ | Áp ở phần A (tài liệu) trước đợt 7 |
| H6 | Khóa OpenAI của Card Đọc / giọng đọc nằm ở trình duyệt | Lên tài khoản trường thì mỗi giáo viên tự nhập khóa | Q9: giữ như cũ ở mốc 11, chuyển qua máy chủ ở mốc 15 (đề xuất) |
| H7 | App phải **vẫn chạy cục bộ** cho giáo viên dùng thử trong suốt mốc 11 | Đợt giữa mốc làm hỏng bản dùng thử | Chế độ "Dùng trên máy (không đăng nhập)" giữ tới khi mốc 11 duyệt; mọi đợt chạy lại hồi quy cục bộ |
| H8 | Môi trường "Thử" trên Cloudflare cần tài khoản công ty, khóa triển khai; phiên cloud của Claude không có | Không kiểm được trên Cloudflare thật | Q8: đợt 1–8 kiểm trên Miniflare; đợt 9 người dùng triển khai theo hướng dẫn, hoặc cấp khóa |

## 4. Việc **không** làm ở mốc 11
- Đăng ký buổi dạy, thanh công cụ giảng bài, bảng lớp, game (mốc 12, 16).
- Báo cáo, xem nhật ký học tập (mốc 13); ghi âm, chụp ảnh lớp (mốc 14, chỉ chuẩn bị bảng đồng ý).
- Sửa chung thời gian thực nhiều người cùng lúc: giữ khóa bài (Q4 mốc 8).
- Gỡ màn thử `#/thu/*`: để mốc 12.

## 5. Câu hỏi cần chốt (đề xuất đứng đầu)

| # | Câu hỏi | Đề xuất | Cần trước |
|---|---|---|---|
| Q1 | Tách dữ liệu trường (H1) | **ĐÃ CHỌN (a):** mỗi trường một **Durable Object có SQLite** (tạo theo tên, không phải khai báo trước trong `wrangler.toml`, nên thêm trường từ màn quản trị không cần triển khai lại) + D1 `sys` dùng chung. Lý do: (1) giữ nguyên tinh thần K1 (mỗi trường một cơ sở dữ liệu riêng, cách ly tự nhiên, xóa / xuất một trường dễ); (2) Durable Object đã có trong bản thử nên cấu trúc `wrangler` hiện tại không đổi; (3) chạy được trên Miniflare ở PC, không cần tài khoản; (4) cùng câu lệnh SQL và cùng tệp di chuyển như D1. Ghi vào `KIEN-TRUC.md` bản 2 là **K1′** (thay K1). Lớp `schoolDb(schoolId)` che cách lưu: nếu sau này đổi sang D1 thì không sửa chỗ khác. | Đợt 1 |
| Q2 | Đăng nhập người lớn | **ĐÃ CHỐT:** email + mật khẩu (PBKDF2-SHA256); Google để sau | Đợt 2 |
| Q3 | Tài khoản đầu tiên | **ĐÃ CHỌN:** lệnh `npm run tao-quan-tri -- <email>` (hỏi mật khẩu trên dòng lệnh, ghi vào D1 `sys`, chạy được trên PC và trên môi trường thật); quản trị hệ thống tạo trường rồi sinh link mời (hết hạn 7 ngày) cho quản trị trường; người này mời tiếp người soạn / giáo viên. Không có tài khoản mặc định, không có mật khẩu ghi trong mã | Đợt 2 |
| Q4 | Ảnh đại diện học sinh (H2) | **ĐÃ CHỌN theo đề xuất (chủ sản phẩm giao tự quyết):** Không có (giữ Q2 mốc 8); thẻ in tên + mã lớp + PIN + QR | Đợt 3 |
| Q5 | Nhập danh sách | **ĐÃ CHỌN theo đề xuất (chủ sản phẩm giao tự quyết):** Đọc `.xlsx` và `.csv` trong trình duyệt (thêm một thư viện đọc Excel); có tệp mẫu tải về; báo dòng lỗi trước khi lưu | Đợt 3 |
| Q6 | QR trên thẻ chứa gì | **ĐÃ CHỌN theo đề xuất (chủ sản phẩm giao tự quyết):** Link `…/hoc#c=<mã lớp>&s=<id học sinh>`; không chứa PIN | Đợt 3 |
| Q7 | Giải nén Storyline | **ĐÃ CHỌN theo đề xuất (chủ sản phẩm giao tự quyết):** Giải nén ở trình duyệt rồi tải từng tệp lên R2 (Worker không phải xử lý zip lớn) | Đợt 7 |
| Q8 | Cloudflare thật (H8) | **ĐÃ CHỌN theo đề xuất (chủ sản phẩm giao tự quyết):** Người dùng tạo tài khoản và triển khai theo hướng dẫn ở đợt 9; Claude viết sẵn lệnh và kiểm trên Miniflare | Đợt 9 |
| Q9 | Khóa OpenAI (H6) | **ĐÃ CHỌN theo đề xuất (chủ sản phẩm giao tự quyết):** Giữ ở trình duyệt tới mốc 15 | — |
| Q10 | Chế độ cục bộ sau mốc 11 | **ĐÃ CHỌN theo đề xuất (chủ sản phẩm giao tự quyết):** Giữ lối "Dùng trên máy" (ẩn sau link nhỏ) để mở tệp `.json` cũ; dữ liệu không tự lên máy chủ | Đợt 8 |

## 6. Các đợt

Mỗi đợt một lệnh "code", phiên bản `0.11.<n>`. Thước đo chung mọi đợt: hồi quy đơn vị + máy chủ + trình duyệt xanh; `tsc -b`, `eslint`, `prettier` sạch; chế độ cục bộ vẫn chạy như `0.10.32`.

**Phần A · Tài liệu (trước đợt 1, không tính là code):** áp Q1 vào `KIEN-TRUC.md` (bản 2); thêm bảng `templates`; chốt bảng phiên `auth_sessions`, `invites`; đề nghị sửa `SPEC.md` §15 (ảnh đại diện), §11.1 (chế độ cục bộ). **Kết quả:** chủ sản phẩm duyệt `KIEN-TRUC.md` bản 2.

### Đợt 1 · `0.11.1` · Nền máy chủ thật (M1)
**Nội dung:**
- Worker `api` dưới `/api/v1/*` (bản thử `/api/thu/*` giữ nguyên).
- Tệp di chuyển có đánh số: `server/migrations/sys/0001_*.sql` (D1 `sys`), `server/migrations/sch/0001_*.sql` (mỗi Durable Object trường, theo Q1) theo `KIEN-TRUC.md` 4.1, 4.2; trình chạy di chuyển tự chạy khi một trường được tạo hoặc khi Durable Object khởi động ở bản mới hơn.
- Lệnh cho PC: `npm run seed:server` (dữ liệu thử 2 trường); kiểm "tạo trường thứ 3 lúc chạy mà không đổi `wrangler.toml`".
- Lớp truy cập dữ liệu trường: mọi truy vấn đi qua `schoolDb(schoolId)`; không có đường nào truy vấn không qua trường.
- Lớp kiểm quyền: một hàm `can(user, action, target)` dịch đúng bảng 7.1; mọi đường dẫn gọi nó trước khi đọc / ghi.
- Bộ dữ liệu giả 2 trường × 5 vai trò để kiểm.

**Kết quả:** máy chủ khởi động trên Miniflare, tạo được 2 trường, chạy di chuyển cho cả hai.
**Thước đo đạt:** kiểm máy chủ: với **mỗi vai trò × mỗi đường dẫn đọc**, người trường A gọi tài nguyên trường B đều nhận 403 / 404 (ma trận đầy đủ, không bỏ ô); chạy di chuyển lần hai không đổi gì; kiểm "bảng 7.1 ↔ `can()`" so từng ô.

### Đợt 2 · `0.11.2` · Đăng nhập người lớn (M2)
**Nội dung:**
- Đăng nhập email + mật khẩu (PBKDF2-SHA256, muối riêng), đổi mật khẩu hủy mọi phiên, giới hạn số lần sai.
- Phiên cookie `HttpOnly`, `Secure`, `SameSite=Lax`, 30 ngày; ô "Máy dùng chung": hết khi đóng trình duyệt hoặc sau 8 giờ; nút "Đăng xuất" luôn hiện ở thanh trên.
- Tài khoản đầu tiên theo Q3 (`npm run tao-quan-tri -- <email>`); link mời (hết hạn 7 ngày) để quản trị trường, người soạn, giáo viên tự đặt mật khẩu. Trên PC không gửi email thật: link mời hiện trên màn của người mời để sao chép (gửi email là việc về sau, ghi tự quyết).
- Màn đăng nhập trong app (theo `storycraft-soft-mono`), chọn trường khi một người thuộc nhiều trường; lối "Dùng trên máy" (Q10).

**Kết quả:** người lớn đăng nhập, thấy tên và vai trò ở thanh trên; chế độ cục bộ vẫn mở được.
**Thước đo đạt:** kiểm trình duyệt: đăng nhập / đăng xuất / máy dùng chung hết phiên khi đóng ngữ cảnh trình duyệt; mật khẩu không bao giờ xuất hiện trong D1 dạng rõ (kiểm truy vấn); sai mật khẩu nhiều lần bị chặn; phiên hết hạn trả 401.

### Đợt 3 · `0.11.3` · Quản trị trường (M3)
**Nội dung:**
- Màn "Trường": khối, lớp (mã lớp 6 số, cố định theo năm học, K5), giáo viên, học sinh; gán giáo viên vào lớp; khóa / mở tài khoản. Xóa đều hỏi (§8.8).
- Nhập danh sách giáo viên, học sinh từ `.xlsx` / `.csv` (Q5): xem trước, báo dòng lỗi (thiếu tên, trùng), lưu một lần.
- PIN học sinh: tạo ngẫu nhiên khi nhập, băm có muối; **đặt lại PIN trong 2 lần bấm** (K3).
- In thẻ đăng nhập: trang in A4 nhiều thẻ / trang (tên, lớp, mã lớp, PIN, QR theo Q6).

**Kết quả:** quản trị trường dựng xong một trường từ tệp Excel mẫu và in được thẻ.
**Thước đo đạt:** kiểm trình duyệt: nhập tệp mẫu 40 học sinh → đủ 40 dòng, PIN 4 số; tệp lỗi → báo đúng dòng, không ghi gì; đặt lại PIN ≤ 2 lần bấm (đếm bằng kiểm); trang in chứa đủ thẻ và QR đọc ra đúng link; giáo viên không vào được màn "Trường".

### Đợt 4 · `0.11.4` · Học sinh vào lớp (M2)
**Nội dung:**
- Màn học sinh `/hoc`: mã lớp → chọn tên → PIN 4 số; hoặc quét QR bằng webcam (điền sẵn lớp và tên, chỉ còn PIN).
- Chuyển mã PIN, khóa sai 5 lần / 1 phút từ bản thử sang dữ liệu trường.
- Buổi tối giản (H3): giáo viên bấm "Mở buổi" cho lớp mình; hết buổi thì phiên học sinh hết; nút "Đổi người".

**Kết quả:** học sinh vào đúng buổi của lớp mình; ngoài giờ mã lớp không mở được gì.
**Thước đo đạt:** kiểm trình duyệt đo thời gian từ mở trang tới vào buổi **< 30 giây** (gồm thời gian gõ giả lập theo tốc độ người); QR giả lập vào được; sai 5 lần bị khóa 1 phút; học sinh lớp khác / trường khác không vào được buổi.

### Đợt 5 · `0.11.5` · Bài giảng trên máy chủ (M4)
**Nội dung:**
- `ServerCourseStorage` (thực thi `CourseStorage`): danh sách, mở, lưu, nhân bản, đổi tên, Thùng rác 30 ngày, theo trường và theo quyền.
- `ServerCourseSync` + DO `CourseLock`: xin khóa khi mở bài, tín hiệu 30 giây, hết sau 2 phút; gửi gói theo `seq` (lấy `last_seq` từ máy chủ); máy chủ áp gói → kiểm schema → ghi `course_packs`; mỗi 50 gói hoặc khi đóng bài ghi bản chụp R2 (K8).
- Màn "chỉ xem, <tên> đang sửa" khi không được khóa; báo "Đã lưu / Đang lưu / Lỗi lưu" theo máy chủ.
- `ctx.ts` chọn bản lưu theo chế độ (đăng nhập / cục bộ); phần còn lại của app không đổi.

**Kết quả:** người soạn sửa bài trên máy A, mở ở máy B thấy đúng bản mới.
**Thước đo đạt:** kiểm trình duyệt hai ngữ cảnh: A sửa, B mở thấy thay đổi (sau khi A lưu, ≤ 2 giây); B mở khi A đang sửa thì chỉ xem và thấy tên A; A đóng / mất tín hiệu 2 phút (đồng hồ giả) thì B được sửa; gói lệch `seq` → máy tải lại bản mới và áp lại gói chưa gửi; bản chụp R2 phát lại khớp `replayPacks`.

### Đợt 6 · `0.11.6` · Mất mạng và tài nguyên trên R2 (M4)
**Nội dung:**
- Kho `outbox` trong IndexedDB (`DB_VERSION` 4 → 5, chỉ thêm kho): gói chờ gửi; có mạng lại thì gửi theo thứ tự.
- Mất khóa khi mất mạng và người khác đã sửa: lưu phần của mình thành bản nháp mới "<tên bài> (bản của <tên>)" và báo (K2).
- Tải tài nguyên lên R2 `assets/<sha256>` (trùng băm thì không tải lại); `library[id].src = "r2:<sha256>"`; trình vẽ đọc qua đường tài nguyên của Worker (kiểm quyền).
- Xuất course ra tệp: tải R2 nhúng lại `data:` để tệp vẫn tự đủ (H4). Đổi schema nếu cần thì `formatVersion` 10 → 11 + hàm chuyển.
- Tải trước bài khi chuẩn bị dạy (bài + mọi tài nguyên vào bộ nhớ đệm).

**Kết quả:** soạn khi mất mạng không mất gì; bài trên máy chủ không còn ảnh nhúng.
**Thước đo đạt:** kiểm trình duyệt: cắt mạng, sửa 20 lần, tải lại trang, nối mạng → máy chủ có đủ 20 gói đúng thứ tự; ca mất khóa ra bản nháp mới, bài gốc không bị ghi đè; cùng ảnh tải 2 lần chỉ 1 tệp R2; xuất rồi nhập lại vào chế độ cục bộ khớp nội dung; JSON bài trên máy chủ không chứa `data:`.

### Đợt 7 · `0.11.7` · Kho bài, Giáo trình, Mẫu, Take note, Storyline theo trường (M4)
**Nội dung:**
- Kho bài (§11.3) trên máy chủ: Nháp → Hoàn thành (khóa) → Mở khóa / Bản mới; bài của trường dùng chung cho giáo viên được phép.
- Giáo trình (§11.5) theo trường: tạo, đổi tên, kéo xếp, gỡ bài.
- Mẫu: bảng `templates` (`scope` ∈ `teacher`, `school`, `company`); Mẫu của tôi theo tài khoản; mẫu của trường do người soạn chia sẻ.
- Take note theo tài khoản (`notes`), chỉ chủ note xem (bảng 7.1).
- Bài Storyline: tải zip → giải nén ở trình duyệt (Q7) → tải lên R2 → tìm `story.html` / `index_lms.html` / `index.html`, không thấy thì báo rõ; là loại bài trong Kho bài / Giáo trình.

**Kết quả:** mọi thứ đang lưu cục bộ ở app đều có chỗ trên máy chủ theo trường.
**Thước đo đạt:** kiểm trình duyệt: bài Hoàn thành không sửa được (cả qua API); giáo viên trường B không thấy Kho bài trường A; Take note của giáo viên X không đọc được bằng tài khoản Y (kể cả quản trị trường); zip Storyline mẫu mở đúng tệp khởi chạy; zip thiếu tệp báo lỗi rõ.

### Đợt 8 · `0.11.8` · Đưa dữ liệu cũ lên và Đồng ý (M5, M6)
**Nội dung:**
- Màn "Đưa dữ liệu trên máy lên tài khoản": chọn course (gồm Thùng rác hay không), Take note, Mẫu của tôi; tải tài nguyên lên R2; báo từng mục đạt / lỗi; dữ liệu trên máy giữ nguyên (không tự xóa).
- Đồng ý (§20, KIEN-TRUC 7.4): quản trị trường ghi nhận theo người / lớp, loại `interaction`, `audio`, `photo`, kèm bằng chứng; giáo viên xem trạng thái lớp mình; thiếu `interaction` thì sự kiện gửi `actor = "anon"`; thiếu `audio` / `photo` thì cờ "không bật được" sẵn cho mốc 14.
- Nhật ký truy cập (`access_log`) cho các thao tác: xem kết quả từng học sinh, xuất, xóa, ghi đồng ý.

**Kết quả:** giáo viên dùng thử đưa toàn bộ bài cũ lên tài khoản.
**Thước đo đạt:** kiểm: đưa `course-mau.json`, `course-mau-ban-3.json`, `course-thu-nghiem.json` lên rồi tải về → JSON chuẩn hóa **trùng khớp** với bản gốc (sau hàm chuyển, bỏ khác biệt `src` tài nguyên đã đổi sang R2 và so theo băm); Take note và Mẫu của tôi đủ số lượng; học sinh thiếu đồng ý gửi sự kiện ẩn danh; mỗi lần ghi đồng ý có một dòng `access_log`.

### Đợt 9 · `0.11.9` · Môi trường, sao lưu, khôi phục (M6)
**Nội dung:**
- Cấu hình môi trường Thử / Chạy thật (`wrangler.toml` theo môi trường, tên có hậu tố `-thu`); lệnh triển khai và chạy di chuyển; hướng dẫn `docs/VAN-HANH.md`.
- Sao lưu: xuất SQL hằng tuần vào R2 `backup/`, sao R2 sang bucket dự phòng (lệnh hẹn giờ của Worker).
- Khôi phục một trường theo KIEN-TRUC 9.3 (cờ `maintenance`, nạp bản xuất, kiểm chéo `r2_key`, ghi `access_log`).
- Kiểm lại giá và giới hạn Cloudflare, cập nhật `KIEN-TRUC.md` mục 10.

**Kết quả:** có quy trình sao lưu / khôi phục chạy được và đã diễn tập.
**Thước đo đạt:** kiểm máy chủ trên Miniflare: tạo dữ liệu → sao lưu → làm hỏng → khôi phục → dữ liệu trùng khớp, trường khác không bị chạm; trong lúc `maintenance` mọi ghi trả lỗi rõ. Trên Cloudflare thật (theo Q8): một lần triển khai Thử và một lần diễn tập khôi phục, ghi vào `KIEM-THU-TAY.md`.

## 7. Ma trận mục tiêu ↔ đợt ↔ tiêu chí

| Tiêu chí "Hoàn thành khi" | Đợt | Kiểm |
|---|---|---|
| Trường A không thấy dữ liệu trường B, theo từng vai trò | 1 (nền), 3, 5, 7 (mở rộng ma trận) | Máy chủ + trình duyệt |
| Học sinh vào lớp bằng mã + PIN < 30 giây | 4 | Trình duyệt, có đo giờ |
| Sửa máy này, máy khác thấy ngay | 5 | Trình duyệt hai ngữ cảnh |
| Mất mạng khi soạn giữ thay đổi, gửi lại | 6 | Trình duyệt cắt mạng |
| Course cục bộ cũ đưa lên không mất dữ liệu | 8 | Đơn vị + trình duyệt, so JSON |
| Sao lưu và khôi phục thử thành công | 9 | Máy chủ (Miniflare) + tay (Cloudflare) |

## 8. Bản đồ tệp (dự kiến)
- `server/src/api/*` (đường dẫn v1), `server/src/auth.ts`, `server/src/can.ts`, `server/src/schoolDb.ts`, `server/src/courseLock.ts`, `server/migrations/{sys,sch}/*.sql`.
- `src/core/serverStorage.ts`, `src/core/serverSync.ts`, `src/core/outbox.ts`, `src/core/apiClient.ts` (không import `app`).
- `src/app/Login.tsx`, `src/app/SchoolAdmin.tsx`, `src/app/ImportLocal.tsx`; `src/learn/` (màn học sinh tối giản, theo ranh giới KIEN-TRUC 3).
- Kiểm: `server/test/m11-*.test.ts`, `e2e/m11-*.spec.ts`.

## 9. Rủi ro
| Rủi ro | Giảm thiểu |
|---|---|
| Q1 chọn sai cách tách trường | Chốt ở phần A trước khi viết bảng; lớp `schoolDb()` che cách lưu |
| Lỗi đồng bộ làm mất bài | Dữ liệu cục bộ không tự xóa ở đợt 8; mọi gói kiểm schema trước khi ghi; bản chụp R2 không ghi đè |
| Kiểm cách ly trường bỏ sót đường dẫn | Ma trận sinh tự động từ danh sách đường dẫn; thêm đường mới mà chưa có ô kiểm thì kiểm đỏ |
| Bản dùng thử bị gián đoạn | Chế độ cục bộ giữ suốt mốc (H7); hồi quy cục bộ mỗi đợt |
| Thêm thư viện (đọc Excel, QR, zip) làm nặng app | Chỉ tải bằng `import()` động ở màn cần dùng; đo cỡ gói |

## 10. Dữ liệu cá nhân (theo nguyên tắc chung mốc 8–17)
| Thu gì | Ai xem | Lưu bao lâu |
|---|---|---|
| Tên, email, vai trò người lớn | Bản thân, quản trị trường | Tới khi rời trường + 1 năm |
| Tên hiển thị, lớp, PIN (băm) học sinh | Giáo viên lớp, quản trị trường | Tới khi rời trường + 1 năm |
| Phiên đăng nhập (mã ngẫu nhiên, giờ, loại máy dùng chung) | Hệ thống | Tới khi hết phiên |
| Take note | Chỉ chủ note | Tới khi chủ note xóa |
| Đồng ý | Quản trị trường; giáo viên xem có / không | Hết hiệu lực + 5 năm |
| Nhật ký truy cập | Quản trị trường; người liên quan | 5 năm |

## 11. Tự quyết đề nghị (ghi `LICH-SU.md` khi duyệt)
- **T1.** Đường API mới dưới `/api/v1/`; bản thử `/api/thu/` giữ tới mốc 12. Lý do: không làm vỡ màn thử và kiểm mốc 8.
- **T2.** Buổi tối giản ở đợt 4 (H3), thay ở mốc 12. Lý do: cần buổi để đo tiêu chí 30 giây.
- **T3.** Đưa dữ liệu lên không xóa dữ liệu trên máy. Lý do: "không được mất".
- **T4.** Thư viện ngoài chỉ tải động ở màn dùng tới. Lý do: không làm chậm chỉ tiêu hiệu năng đã đạt.
- **T5.** Kiểm cách ly trường chạy theo ma trận sinh từ danh sách đường dẫn. Lý do: không bỏ sót đường mới.
- **T6.** Q1 (a): mỗi trường một Durable Object SQLite, thay K1 (mỗi trường một D1). Lý do ở Q1.
- **T7.** Q3: tài khoản quản trị đầu tiên tạo bằng lệnh, link mời hiện trên màn (chưa gửi email). Lý do: chạy được trên PC không cần dịch vụ thư.
- **T8.** Mốc 11 nghiệm thu trên máy (Miniflare); Cloudflare thật là bước tùy chọn ở đợt 9. Lý do: ràng buộc "clone về PC chạy được".

## 12. Điều kiện bắt đầu
1. Mốc 10 được duyệt đóng (test đã xanh 22/11; còn kiểm tay, kiểm máy chiếu, các tự quyết chờ duyệt; "Chuẩn hóa thông số khối" chưa code: quyết làm nốt ở mốc 10 hay dời).
2. Q1–Q10 đã chốt (Q1–Q3 do chủ sản phẩm, Q4–Q10 tự quyết theo đề xuất, xem mục 5).
3. Duyệt phần A (`KIEN-TRUC.md` bản 2: K1′ thay K1; bảng `templates`; bảng `auth_sessions`, `invites`; thêm mục "chạy trên PC").
