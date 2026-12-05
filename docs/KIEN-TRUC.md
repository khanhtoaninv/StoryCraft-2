# Kiến trúc hệ thống StoryCraft · bản 2

**Bản 3.0 (23/11/2026; mục 12 đã duyệt ngày 24/11/2026, phiên 43):** thêm mục 12 (mô hình dữ liệu, danh tính, phân quyền theo mô hình vận hành mới, làm ở mốc 12). Các mục 4, 6, 7.1 dưới đây vẫn là bản 2 đã duyệt và đang chạy; mục 12 ghi đè phần nào khi làm ở mốc 12. Số mốc trong tệp đã đổi theo `KE-HOACH-DUNG.md` bản 3.0.

**Trạng thái:** bản 2, **đã duyệt** (22/11/2026, phiên 41; phần A của mốc 11). Bản 1 đã duyệt 18/11/2026 (mốc 8). Bản 2 chỉ thay: K1 → **K1′** (mục 2, 4.2), thêm bảng `templates`, `auth_sessions`, `invites` (4.1, 4.2), mục 6.3 (tạo tài khoản đầu), mục 9.4 (chạy trên PC), K9–K10 (mục 11). Phần còn lại giữ nguyên bản 1. Mục 10 (dung lượng, chi phí) là **số nháp**; đợt 5 thay bằng số đo thật.
**Căn cứ:**
- `KE-HOACH-DUNG.md` mốc 8.
- `DE-XUAT-KE-HOACH-MOC-8.md` bản 2 (đã duyệt; Q1–Q4 đã chốt).
- `SPEC.md` bản 2.1 §11, §15–§20.
- `SU-KIEN-HOC-TAP.md` (chuẩn sự kiện, đi cùng tệp này).
**Giá và giới hạn Cloudflare:** lấy từ tài liệu chính thức ngày 18/11/2026 (nguồn ở cuối tệp). Phải kiểm lại trước khi đưa lên chạy thật (mốc 11).

---

## 1. Mục tiêu và phạm vi
- Hệ thống cho **nhiều trường, nhiều người dùng, có thời gian thực**: soạn bài, dạy trên màn chiếu, học sinh làm bài trên máy riêng trong buổi.
- Tệp này chốt những điều mà nếu để muộn thì mốc 9–10 phải làm lại:
  - mô hình dữ liệu
  - định danh
  - khuôn sự kiện
  - cách đồng bộ bài
  - ranh giới mã nguồn
- Không thuộc tệp này:
  - giao diện (theo `SPEC.md`)
  - chi tiết báo cáo (mốc 15), ghi lớp (mốc 19), AI (mốc 18)

## 2. Hạ tầng

```
            ┌──────────────────────── Cloudflare ────────────────────────┐
 Trình duyệt│                                                            │
 (soạn/dạy/ │  Pages ── tệp tĩnh của app (một bản build)                │
  học)  ────┼─▶ Worker "api" ── HTTP: đăng nhập, bài, lớp, tài nguyên   │
            │     │      ├──▶ D1 "sys" (hệ thống, dùng chung)           │
            │     │      ├──▶ DO SchoolDb (SQLite, mỗi trường)         │
            │     │      └──▶ R2 (tài nguyên, bài theo rev, nhật ký thô) │
            │     ├──▶ DO LiveRoom   (mỗi buổi dạy một phòng, WebSocket) │
            │     └──▶ DO CourseLock (mỗi bài một khóa, khi soạn)        │
            └────────────────────────────────────────────────────────────┘
```

| Thành phần | Dùng cho | Vì sao |
|---|---|---|
| **Pages** | Tệp tĩnh của app | Không tính phí băng thông; gần người dùng |
| **Worker `api`** | Mọi yêu cầu HTTP; nâng lên WebSocket cho phòng | Một cửa duy nhất cho xác thực và phân quyền |
| **D1 `sys`** | Trường, người dùng, thành viên, kho công ty, game, nội dung game | Dữ liệu dùng chung giữa các trường, nhỏ |
| **DO `SchoolDb` (SQLite, mỗi trường một)**, tên cũ "D1 `sch_<trường>`" | Mọi dữ liệu của một trường (lớp, học sinh, bài, buổi, kết quả tổng hợp, note, đồng ý, nhật ký truy cập) | Mỗi trường một cơ sở dữ liệu nên không chạm giới hạn 10 GB / cơ sở dữ liệu. Tách quyền theo trường tự nhiên. Xóa / xuất dữ liệu một trường dễ. Tối đa 100.000 cơ sở dữ liệu là đủ |
| **R2** | Tài nguyên (ảnh, âm, video), bài theo `rev`, nhật ký sự kiện thô, bản ghi lớp (mốc 19) | Rẻ, không tính phí tải ra, tệp lớn |
| **DO `LiveRoom`** | Một buổi dạy trực tiếp | Một nơi duy nhất giữ trạng thái buổi; WebSocket ngủ đông khi rảnh nên không tốn tiền |
| **DO `CourseLock`** | Khóa bài khi đang có người sửa (Q4) | Khóa cần một nơi duy nhất, nhất quán |

**Tự quyết K1′ (thay K1, bản 2):** dùng **một Durable Object có SQLite cho mỗi trường** (`SchoolDb`, khóa = id trường) cộng một D1 hệ thống `sys`. Bản 1 chọn một D1 cho mỗi trường (K1); không còn hiệu lực.
- **Lý do:**
  - Binding D1 phải khai báo trước trong `wrangler.toml`, nên thêm trường từ màn quản trị có thể buộc triển khai lại. Durable Object tạo theo tên lúc chạy, không phải khai báo từng trường.
  - Vẫn giữ mục đích của K1: mỗi trường một cơ sở dữ liệu riêng (không chạm giới hạn dung lượng một cơ sở dữ liệu khi có nhiều trường, cách ly quyền tự nhiên, xuất / xóa dữ liệu một trường dễ).
  - Durable Object đã có trong bản thử (`LiveRoom`) và chạy trên Miniflare nên **clone về PC chạy được, không cần tài khoản Cloudflare** (mục 9.4).
  - Dùng chung câu lệnh SQL và tệp di chuyển với D1; mọi truy cập đi qua `schoolDb(schoolId)`, nên nếu sau này đổi sang D1 thì không sửa chỗ khác.
- **Đổi lại:** truy vấn chéo trường (mốc 20) phải gọi từng Durable Object rồi gộp. Giới hạn dung lượng một Durable Object SQLite phải kiểm lại trước khi chạy thật (số nháp ở mục 10 giữ nguyên; D1 `sch_<trường>` ở các mục sau nay đọc là "kho SQLite của trường").
- Giữ lại hậu quả của K1: khi nhiều trường lớn, kiểm lại ước 2–3 GB / trường / năm với giới hạn của kho SQLite.

## 3. Ba ứng dụng, một mã nguồn
- **Một bản build** trên Pages, ba lối vào theo đường dẫn:
  - `/soan`: trình soạn
  - `/day`: màn dạy của giáo viên
  - `/hoc`: màn học của học sinh
  
  Mỗi lối vào tải mã của mình theo kiểu tách gói (`import()` động). Màn học sinh **không** tải mã trình soạn.
- **Ranh giới thư mục:**

| Thư mục | Thuộc | Được import |
|---|---|---|
| `src/core` | Dữ liệu, lưu, sự kiện, đồng bộ | Không import `app`, `teach`, `learn` |
| `src/lecture` | Vẽ bài giảng (theme) | `core` |
| `src/player` | Chạy bài (runtime) | `core`, `lecture` |
| `src/ui` | Thành phần UI của app | — |
| `src/app` | Trình soạn | Tất cả trừ `teach`, `learn` |
| `src/teach` (mốc 13, 14) | Màn dạy | `core`, `lecture`, `player`, `ui` |
| `src/learn` (mốc 14) | Màn học | `core`, `lecture`, `player`, `ui` |
| `server/` (mốc 8) | Worker, Durable Object | `src/core` (kiểm khuôn, áp gói thay đổi), không import giao diện |

- Kiểm ranh giới: đợt 2 thêm kiểm "`src/player`, `src/lecture` không import `src/app`". Mốc 12 mở rộng cho `teach`, `learn`.

## 4. Mô hình dữ liệu máy chủ

### 4.1 D1 `sys` (hệ thống)

| Thực thể | Bảng (cột chính) | Khóa / chỉ mục | Ai xem |
|---|---|---|---|
| Trường | `schools(id, name, db_name, created_at, status)` | PK `id` | Quản trị hệ thống: tất cả. Quản trị trường: trường mình |
| Người dùng (người lớn) | `users(id, email, name, auth_kind, pass_hash, created_at, status)` | PK `id`; UNIQUE `email` | Bản thân; quản trị trường của trường người đó |
| Vai trò, thành viên | `memberships(user_id, school_id, role)`; `role` ∈ `school_admin`, `author`, `teacher`. Cờ `users.sys_admin` cho quản trị hệ thống | PK (`user_id`, `school_id`, `role`); chỉ mục `school_id` | Quản trị trường: trường mình |
| Tài nguyên kho công ty | `company_assets(hash, name, kind, size, mime, tags, created_by, created_at)` | PK `hash` | Mọi người dùng đã đăng nhập |
| Phiên đăng nhập | `auth_sessions(id, user_id, created_at, expires_at, shared_device)`; `id` là mã ngẫu nhiên, chỉ lưu băm | PK `id`; chỉ mục `user_id` | Hệ thống (không ai xem) |
| Lời mời | `invites(token_hash, school_id, role, email, created_by, expires_at, used_at)`; hết hạn 7 ngày, dùng một lần | PK `token_hash` | Người mời (quản trị trường, quản trị hệ thống) |
| Mã lớp (bản 2, mốc 11) | `join_codes(code, school_id, class_id)`: học sinh chỉ nhập mã, máy chủ tìm ra trường và lớp; giữ mã 6 số duy nhất trên mọi trường | PK `code` | Hệ thống (không ai xem) |
| Mẫu của công ty (bản 2) | `company_templates(id, kind, name, tags, version, data, updated_at)` | PK `id` | Mọi người dùng đã đăng nhập |
| Game | `games(id, name, version, content_schema, runs_on)` | PK `id` | Mọi người dùng đã đăng nhập |
| Nội dung game theo bài | `game_contents(id, game_id, course_origin, data, updated_by, updated_at)` | PK `id`; chỉ mục (`course_origin`, `game_id`) | Mọi người dùng đã đăng nhập; sửa: quản trị hệ thống + người được giao |
| Trường đang dùng mục (bản đệm, `sys/0016`) | `school_refs(school_id, gen, refs, at)`: mỗi trường đang trỏ tới mục, giáo trình nào; chỉ chứa mã; hạn 24 giờ, xóa được rồi đọc lại | PK `school_id` | Hệ thống (không ai xem) |

### 4.2 Kho SQLite của trường (DO `SchoolDb`; tên cũ D1 `sch_<trường>`)

| Thực thể | Bảng (cột chính) | Khóa / chỉ mục | Ai xem |
|---|---|---|---|
| Khối | `grades(id, name, sort)` | PK `id` | Mọi thành viên trường |
| Lớp | `classes(id, grade_id, name, school_year, join_code)`; `join_code` là mã lớp 6 số, cố định theo năm học | PK `id`; UNIQUE `join_code` | Mọi thành viên trường |
| Học sinh | `students(id, class_id, display_name, pin_hash, pin_fail, pin_locked_until, status)`; `pin_hash` = `pbkdf2$<vòng>$<muối>$<băm>` | PK `id`; chỉ mục `class_id` | Giáo viên dạy lớp đó; quản trị trường |
| Vào buổi (bản 2, mốc 11) | `joins(token_hash, session_id, student_id, at)`: mã vào buổi của học sinh, chỉ lưu băm | PK `token_hash`; chỉ mục `session_id` | Hệ thống (không ai xem) |
| Giáo viên ↔ lớp | `class_teachers(class_id, user_id)` | PK cả hai cột | Quản trị trường; giáo viên đó |
| Bài giảng | `courses(id, origin_id, rev, title, status, owner_id, r2_key, last_seq, updated_at, from_id)`. Nội dung JSON nằm ở R2 `courses/<id>/<rev>.json` | PK `id`; chỉ mục `origin_id`, `status` | Người soạn, giáo viên của trường. Nháp: chủ bài + người được chia sẻ |
| Gói thay đổi | `course_packs(course_id, seq, label, patches, by, at)` | PK (`course_id`, `seq`) | Chủ bài (dùng để đồng bộ, không phải để xem) |
| Giáo trình | `curricula(id, name, data, updated_at)`; `data` = `{ units: [{ id, name, lessons: [courseId] }] }` theo §11.5 | PK `id` | Mọi thành viên trường |
| Buổi dạy | `sessions(id, class_id, teacher_id, course_id, rev, started_at, ended_at, end_reason, r2_events)` | PK `id`; chỉ mục (`class_id`, `started_at`), (`teacher_id`, `started_at`) | Giáo viên của buổi; quản trị trường |
| Nét vẽ | `session_strokes(session_id, slide_id, layer_id, data)` | PK (`session_id`, `slide_id`, `layer_id`) | Giáo viên của buổi |
| Điểm, khen thưởng | `session_points(session_id, student_id, points, updated_at)` | PK (`session_id`, `student_id`) | Giáo viên của buổi; quản trị trường |
| Kết quả tổng hợp | `session_results(session_id, student_id, obj, q, attempts, ok, score, max, ms, last_resp)` | PK (`session_id`, `student_id`, `obj`, `q`); chỉ mục `student_id` | Giáo viên của lớp; quản trị trường theo quyền |
| Tài nguyên | `assets(hash, name, kind, size, mime, scope, owner_id, course_origin, created_at)`; `scope` ∈ `course`, `teacher`, `school` | PK (`hash`, `scope`, `owner_id`) | Theo `scope`: bài → người xem bài; giáo viên → giáo viên đó; trường → mọi thành viên |
| Tài nguyên của buổi | `session_resources(session_id, asset_hash, url, added_by)` | chỉ mục `session_id` | Giáo viên của buổi |
| Mẫu | `templates(id, scope, owner_id, kind, name, tags, version, data, updated_at)`; `scope` ∈ `teacher`, `school`, `company` (mẫu `company` nằm ở `sys`) | PK `id`; chỉ mục (`scope`, `owner_id`) | Theo `scope`: giáo viên → người đó; trường → mọi thành viên |
| Take note | `notes(user_id, course_origin, data, updated_at)` | PK (`user_id`, `course_origin`) | Chỉ chủ note |
| Đồng ý | `consents(id, subject_kind, subject_id, kind, granted, at, recorded_by, evidence)`; `kind` ∈ `interaction`, `audio`, `photo` | PK `id`; chỉ mục (`subject_kind`, `subject_id`, `kind`) | Quản trị trường; giáo viên xem trạng thái (có / không) của lớp mình |
| Nhật ký truy cập | `access_log(id, at, user_id, action, target_kind, target_id, note)`; chỉ ghi thêm | PK `id`; chỉ mục (`target_kind`, `target_id`), `at` | Quản trị trường; người trong bản ghi xem phần nói về mình (§19) |

### 4.3 R2 (đặt tên tệp)

| Loại | Đường dẫn | Ghi chú |
|---|---|---|
| Tài nguyên | `assets/<sha256>` | Đặt tên theo băm nội dung nên dùng chung khi trùng. Không đổi, không ghi đè |
| Bài theo `rev` | `courses/<trường>/<courseId>/<rev>.json` | Bản chụp đầy đủ. `rev` đã "Hoàn thành" thì không đổi nữa |
| Nhật ký thô | `events/<trường>/<năm học>/<sessionId>.ndjson.gz` | Một tệp mỗi buổi, ghi khi buổi kết thúc. Chỉ ghi thêm |
| Bản ghi lớp (mốc 19) | `rec/<trường>/<sessionId>/…` | Thiết kế ở mốc 19 |
| Sao lưu (mốc 11 đợt 9) | `backup/<lúc>/sch/<trường>.json`, `backup/<lúc>/sys.json` | Mỗi lần sao lưu một bộ; `sys.json` bỏ bảng `auth_sessions`. Chỉ ghi thêm |

**Tài nguyên trong dữ liệu course** (chỗ hở H2 của kế hoạch):
- Đối tượng đã trỏ tài nguyên gián tiếp qua `asset:<id>` → `course.library[id]`.
- Khi đưa bài lên máy chủ (mốc 11), chỉ đổi `library[id].src` từ dạng nhúng sang `r2:<sha256>`. Đối tượng giữ nguyên.
- Mốc 8 không đổi dữ liệu course, không đổi `formatVersion`.

### 4.4 Durable Objects

| DO | Khóa | Giữ gì | Hết khi |
|---|---|---|---|
| `LiveRoom` | `sessionId` | Danh sách học sinh đang vào; sự kiện đã nhận (bộ nhớ bền SQLite của DO); bảng câu trả lời mới nhất | Buổi kết thúc, đã chép sang R2 + D1, thêm 7 ngày dự phòng (hẹn giờ tự xóa) |
| `CourseLock` | `courseId` | Ai đang giữ khóa, nhịp tín hiệu cuối | Không ai giữ khóa |

## 5. Đồng bộ bài giảng (Q4)

### 5.1 Gói thay đổi
- Mỗi lần `store.edit` thành công sinh một gói: `{ courseId, seq, label, patches }`.
  - `patches` là danh sách thay đổi kiểu JSON Patch của immer (`produceWithPatches`).
  - `seq` tăng 1 mỗi gói, tính theo bài.
- Hoàn tác và làm lại cũng là gói (bản vá ngược / xuôi). Máy chủ không cần biết đó là hoàn tác.
- Bài "Hoàn thành" bị khóa: không sinh gói (giống `store.edit` hiện nay).

### 5.2 Gửi lên
```
mở bài ──▶ CourseLock.lock(user) ──┬─ được ──▶ soạn; mỗi 30 giây gửi tín hiệu; gói gửi theo thứ tự seq
                                   └─ không ──▶ chỉ xem, hiện "<tên> đang sửa"
gửi gói seq = n ──▶ máy chủ: đúng người giữ khóa và n = last_seq + 1?
        ├─ đúng ──▶ áp gói → kiểm schema → lưu course_packs, last_seq = n → trả ok
        └─ sai  ──▶ trả "lệch" → máy tải bản đầy đủ mới nhất, rồi áp lại các gói chưa gửi
mỗi 50 gói hoặc khi đóng bài ──▶ máy chủ ghi bản chụp R2, xóa gói cũ hơn bản chụp
```
- Khóa tự hết sau **2 phút** không có tín hiệu (Q4).
- **Mất mạng khi soạn:**
  - Gói xếp hàng trong IndexedDB (kho `outbox`) và gửi khi có mạng lại.
  - Nếu trong lúc đó khóa đã hết và người khác đã sửa: lưu phần của mình thành **một bản nháp mới** ("<tên bài> (bản của <tên>)") và báo người dùng. Không ghi đè lên bài của người khác.
  - **Tự quyết K2.** Lý do: không mất công sức của ai, và không phải gộp tự động.

### 5.3 Ở mốc 8
Chỉ làm giao diện `CourseSync` và bản cục bộ (đợt 3). Máy chủ đồng bộ làm ở mốc 11.

## 6. Danh tính

### 6.1 Người lớn (quản trị, người soạn, giáo viên)
- Đăng nhập bằng email + mật khẩu, hoặc tài khoản Google. Đã chốt (22/11/2026): email + mật khẩu; Google để sau.
- Mật khẩu băm bằng PBKDF2-SHA256 (Web Crypto có sẵn trong Worker), có muối riêng.
- Phiên là cookie `HttpOnly`, `Secure`, `SameSite=Lax`, hạn 30 ngày; đổi mật khẩu thì hủy mọi phiên.
- **Máy dùng chung** (máy chiếu của lớp): có lựa chọn "Máy dùng chung" khi đăng nhập. Phiên hết khi đóng trình duyệt hoặc sau 8 giờ. Có nút "Đăng xuất" luôn hiện.

### 6.2 Học sinh (Q2)
- Vào bằng **mã lớp 6 số** (in kèm QR dán ở lớp) → chọn tên trong danh sách lớp → **PIN 4 số**.
- Chỉ vào được khi lớp **đang có buổi**. Ngoài giờ, mã lớp không mở được gì.
- PIN băm có muối.
  - Sai 5 lần thì khóa 1 phút (tự quyết K3, đã ghi trong kế hoạch).
  - Giáo viên đặt lại PIN cho học sinh trong 2 lần bấm.
- Phiên học sinh **chỉ sống trong buổi**. Buổi kết thúc là phiên hết. Máy dùng chung có nút "Đổi người".
- **Vì sao đủ an toàn:**
  - Đoán PIN phải qua cả mã lớp, đúng tên và đúng giờ có buổi, với tốc độ 5 lần / phút.
  - Dữ liệu một học sinh xem được chỉ là bài của buổi đó, không có báo cáo.

### 6.3 Tạo tài khoản đầu tiên (bản 2, mốc 11)
- Không có tài khoản mặc định và không có mật khẩu trong mã.
- Quản trị hệ thống đầu tiên tạo bằng lệnh `npm run tao-quan-tri -- <email>` (hỏi mật khẩu trên dòng lệnh, chạy được trên PC và trên môi trường thật).
- Quản trị hệ thống tạo trường, rồi sinh link mời (`invites`) cho quản trị trường; người này mời người soạn / giáo viên. Người được mời tự đặt mật khẩu. Chưa gửi email: link hiện trên màn người mời để sao chép.

## 7. Phân quyền, bảo mật, dữ liệu cá nhân

### 7.1 Bảng phân quyền
Phạm vi: **T** = cả trường, **L** = lớp mình dạy, **M** = của mình, **—** = không.

| Hành động | Quản trị hệ thống | Quản trị trường | Người soạn | Giáo viên | Học sinh |
|---|---|---|---|---|---|
| Tạo trường, cấp quản trị trường | Có | — | — | — | — |
| Quản lý khối, lớp, học sinh, tài khoản | — | T | — | — | — |
| Soạn bài, tạo nháp | — | T | T | M | — |
| Hoàn thành / mở khóa / bản mới | — | T | M | M | — |
| Dạy (mở buổi) | — | — | — | L | — |
| Vào buổi, làm bài | — | — | — | — | Buổi của lớp mình, khi đang diễn ra |
| Xem kết quả từng học sinh | — | T (ghi nhật ký) | — | L | — |
| Xem báo cáo tổng hợp | Chỉ số ẩn danh nhiều trường | T | — | L | — |
| Ghi nhận đồng ý | — | T | — | — | — |
| Xem trạng thái đồng ý (`consent.status`) | — | T (kèm bằng chứng) | — | L (chỉ có / không) | — |
| Mở bản ghi lớp (mốc 19) | — | T, theo quy trình trường, ghi nhật ký | — | M | — |
| Xem nhật ký truy cập | — | T | — | Phần nói về mình | — |
| Kho công ty, nội dung game | Có | Xem | Xem | Xem | — |
| Take note | — | — | M | M | — |

- **Quản trị hệ thống** (người của công ty) **không** xem được dữ liệu học sinh của trường. Tự quyết K4. Lý do: dữ liệu học sinh thuộc trường; công ty chỉ cần chỉ số ẩn danh.
- Kiểm quyền làm ở **Worker** cho mọi yêu cầu. Giao diện chỉ ẩn nút, không thay kiểm quyền.

### 7.2 Mã hóa
- **Khi truyền:** HTTPS / WSS (TLS) cho mọi kết nối; không có đường không mã hóa.
- **Khi lưu:** D1, R2, Durable Objects được Cloudflare mã hóa sẵn. Mật khẩu và PIN chỉ lưu dạng băm.
- **Khóa bí mật** (ký phiên, khóa nhà cung cấp đăng nhập) để trong mục bí mật của Worker, không nằm trong mã.

### 7.3 Thời hạn lưu theo loại dữ liệu
Giá trị mặc định; trường đặt lại được (trong giới hạn pháp luật). Quá hạn thì tự xóa, và mỗi lần xóa ghi `access_log`.

**Thao tác ghi `access_log` (mốc 11 đợt 8):** ghi đồng ý, in thẻ cả lớp / đặt lại PIN (coi là xuất vì lộ PIN mới), các đường xóa (tài khoản, khối, lớp, học sinh, bài, giáo trình, mẫu, Storyline), khôi phục trường. Ghi sau khi thao tác thành công; bảng `access_log` chỉ ghi thêm. "Xem kết quả từng học sinh" ghi khi có đường (mốc 15).

| Loại | Thu gì | Ai xem | Lưu mặc định |
|---|---|---|---|
| Tài khoản người lớn | Tên, email, vai trò | Bản thân, quản trị trường | Tới khi rời trường + 1 năm |
| Học sinh | Tên hiển thị, lớp, PIN (băm) | Giáo viên lớp, quản trị trường | Tới khi rời trường + 1 năm |
| Nhật ký sự kiện thô (R2) | Mục 8 `SU-KIEN-HOC-TAP.md` | Giáo viên lớp, quản trị trường | 2 năm học |
| Kết quả tổng hợp (D1) | Đúng / sai, điểm, số lần, thời gian theo câu | Giáo viên lớp, quản trị trường | Suốt thời gian học sinh học ở trường + 1 năm |
| Nét vẽ, điểm khen thưởng của buổi | Nét vẽ, điểm | Giáo viên của buổi | 1 năm học |
| Take note | Ghi chú của giáo viên | Chỉ chủ note | Tới khi chủ note xóa, hoặc tài khoản bị xóa |
| Đồng ý | Ai, loại gì, khi nào, ai ghi | Quản trị trường | Hết hiệu lực + 5 năm (để chứng minh khi cần) |
| Nhật ký truy cập | Ai xem / xuất / xóa gì, khi nào | Quản trị trường; người liên quan | 5 năm |
| Bản ghi âm, ảnh lớp (mốc 19) | Âm, ảnh | §19 | Trường đặt (mục D) |
| Nhật ký cục bộ trên máy (trước mốc 11) | Như sự kiện thô, `actor = local` | Chỉ máy đó | 90 ngày |

### 7.4 Đồng ý
- Thiếu đồng ý loại `interaction` cho một học sinh thì máy học sinh vẫn chạy bài, nhưng sự kiện gửi lên mang `actor = "anon"`, không gắn với học sinh.
- Thiếu `audio` / `photo` thì không bật được ghi lớp (mốc 19).

### 7.5 Vị trí lưu
- Cloudflare không cam kết lưu dữ liệu tại Việt Nam.
- Đặt gợi ý vị trí châu Á – Thái Bình Dương cho D1 và Durable Objects khi tạo.
- Trường cần làm hồ sơ chuyển dữ liệu cá nhân ra nước ngoài theo pháp luật về bảo vệ dữ liệu cá nhân. Thủ tục do **trường** lo (§20). App cung cấp: danh sách loại dữ liệu, nơi lưu và thời hạn (bảng 7.3) để trường đưa vào hồ sơ.

## 8. Phòng buổi dạy (`LiveRoom`)

### 8.1 Giao thức (WebSocket, JSON)

| Chiều | Tin | Nội dung |
|---|---|---|
| Máy → phòng | `hello` | `{ role, token, lastAck }`: vào hoặc nối lại |
| Phòng → máy | `welcome` | `{ serverTime, sessionId, course, rev }` |
| Máy → phòng | `event` | Một sự kiện theo `SU-KIEN-HOC-TAP.md` (chưa có `t`) |
| Phòng → máy | `ack` | `{ seq }`, gửi **sau** khi đã ghi vào bộ nhớ bền |
| Phòng → giáo viên | `answer` | `{ student, obj, q, resp, ok, t }`, gửi ngay khi nhận `answer` / `submit` |
| Phòng → giáo viên | `roster` | Ai đang vào, ai mất kết nối |

### 8.2 Luật
1. Phòng gán `t` = giờ phòng nhận. Phòng bỏ trùng theo `actor + session + seq`, nhưng vẫn trả `ack`.
2. Ghi bền rồi mới `ack`. Phòng khởi động lại thì đọc lại từ bộ nhớ bền, nên không mất gì đã `ack`.
3. Dùng **WebSocket ngủ đông** (Hibernation API) để không tốn tiền thời gian chạy khi lớp im lặng.
4. Máy giữ hàng đợi sự kiện chưa có `ack`, tự nối lại sau 1, 2, 4… tối đa 10 giây, rồi gửi lại theo thứ tự `seq` **trước** khi gửi `hello` (để phòng biết máy đã tự báo mất kết nối chưa).
5. Phòng tự ghi `net.disconnect` thay cho học sinh khi kết nối đóng mà máy không báo (lúc em vào lại hoặc lúc kết thúc buổi; `seq` dải riêng của phòng, xem `SU-KIEN-HOC-TAP.md` 2.1).
6. Kết thúc buổi:
   - ghi `session.end`
   - chép nhật ký thô sang R2
   - tính `session_results` ghi D1
   - cập nhật `sessions.ended_at`
   - đặt hẹn giờ xóa sau 7 ngày

## 9. Môi trường, sao lưu, khôi phục

### 9.1 Môi trường

| Môi trường | Ở đâu | Dữ liệu | Dùng khi |
|---|---|---|---|
| Phát triển | Trên máy (`wrangler dev`, Miniflare: D1 / R2 / DO giả lập) | Dữ liệu giả | Code, kiểm tự động (mốc 8–10) |
| Thử | Cloudflare, tài khoản công ty; D1 / R2 / DO riêng, tên có hậu tố `-thu` | Dữ liệu giả + một trường thử | Kiểm trước khi phát hành (từ mốc 11) |
| Chạy thật | Cloudflare; D1 / R2 / DO riêng | Dữ liệu thật | Trường dùng (từ mốc 11) |

- Thay đổi cấu trúc D1 bằng tệp di chuyển có đánh số (`server/migrations/NNNN_*.sql`).
- Chạy ở "Thử" trước rồi mới chạy ở "Chạy thật". Mỗi D1 trường chạy cùng bộ di chuyển.

### 9.2 Sao lưu

| Dữ liệu | Cách | Khôi phục được tới |
|---|---|---|
| D1 (`sys`, `sch_*`) | Khôi phục theo thời điểm (Time Travel) của D1; thêm bản xuất hằng tuần vào R2 `backup/` (**JSON theo bảng** `{ format, kind, school, at, tables: { <bảng>: { columns, rows } } }`, không phải SQL: nạp lại không phải tách câu lệnh, dễ kiểm trùng khớp, dùng chung cho D1 và kho trường) | Từng phút trong cửa sổ Time Travel (30 ngày với gói trả phí; kiểm lại lúc lên chạy thật); xa hơn: theo tuần |
| R2 tài nguyên, bài, nhật ký | Tệp không bao giờ ghi đè (đặt tên theo băm / `rev` / buổi). Hằng tuần sao sang một bucket dự phòng | Theo tuần |
| Durable Objects | Không sao lưu riêng: dữ liệu của phòng là tạm, đã chép sang R2 + D1 khi buổi kết thúc | — |

### 9.3 Quy trình khôi phục (một trường)
1. Báo đang khôi phục, chặn ghi cho trường đó (cờ `schools.status = "maintenance"`).
2. Khôi phục kho SQLite của trường. **Hiện dùng bản sao lưu hằng tuần** (JSON theo bảng) cho tới khi kiểm được khôi phục theo thời điểm của Durable Object (cần tài khoản Cloudflare thật; **còn phải kiểm cách làm và cửa sổ thời gian**). Khi nạp: cấu trúc bảng giữ theo bản hiện tại; **giữ `access_log`** (giữ dòng hiện có, chỉ thêm dòng thiếu); **khớp lại `join_codes`** ở `sys` theo lớp vừa nạp (mã đã có trường khác dùng thì giữ cho trường kia).
3. Kiểm chéo: mọi `courses.r2_key` và `sessions.r2_events` trỏ tới tệp R2 có thật; thiếu mà bucket dự phòng còn thì **lấy lại tệp từ bucket dự phòng**, không còn thì báo.
4. Mở lại ghi. Ghi `access_log` lần khôi phục.
5. Diễn tập khôi phục trên môi trường "Thử" mỗi học kỳ.

### 9.4 Chạy trên máy cá nhân (bản 2, ràng buộc mốc 11)
- Sau `git clone`: `npm ci`, `npm run dev:server` (Miniflare: D1, R2, Durable Object lưu ở `.wrangler/`), `npm run seed:server` (2 trường thử), `npm run dev`. Không cần tài khoản Cloudflare, khóa API hay mạng ngoài.
- Môi trường "Thử" và "Chạy thật" trên Cloudflare là bước tùy chọn thêm vào; mã không được phụ thuộc vào chúng.

## 10. Dung lượng và chi phí (số nháp đã đối chiếu với số đo đợt 2, 3, 5; xem 10.5)

### 10.1 Giả định cho một trường 40 lớp

| Đại lượng | Giá trị | Ghi chú |
|---|---|---|
| Học sinh | 40 lớp × 30 = 1.200 | |
| Buổi có máy học sinh | 2 buổi / lớp / ngày × 22 ngày = **1.760 buổi / tháng** | |
| Sự kiện / buổi | 30 học sinh × 150 + giáo viên 100 ≈ **4.600** | Đợt 2 đo: 5 sự kiện / slide, tức 150 sự kiện ứng với bài khoảng 30 slide. Giữ nguyên |
| Sự kiện / tháng | ≈ **8,1 triệu** | |
| Cỡ một sự kiện | ≈ 400 byte JSON; nén còn khoảng 80–150 byte | Đo: 285 byte ở máy (đợt 2), 350 byte khi phòng lưu (có `t`); nén 16 byte trên số đo (xem 10.5). Giữ 80–150 byte làm trần |
| Nhật ký thô / năm (R2) | 9 tháng × 8,1 triệu × 400 byte ≈ 29 GB chưa nén, **6–12 GB đã nén** | Khớp con số 12 GB / năm bạn ước |
| Tổng hợp / năm (D1) | 1.760 × 30 × 20 câu × 9 tháng ≈ 9,5 triệu dòng × khoảng 250 byte (cả chỉ mục) ≈ **2,5 GB** | Dưới 10 GB / D1 trong 3 năm; xóa theo hạn lưu nên không vượt |
| Tài nguyên bài giảng (R2) | khoảng 200 bài × 20 MB ≈ **4 GB** | Dùng chung theo băm |
| Tải bài về máy | 1.200 học sinh × 2 buổi × 22 ngày × khoảng 10 MB ≈ **530 GB / tháng** | Cloudflare không tính phí tải ra; nhưng đây là tải lên mạng của trường (xem 10.4) |

### 10.2 Bảng chi phí: một trường 40 lớp, mỗi tháng

| Dịch vụ | Lưu trữ | Băng thông | Số yêu cầu | Durable Object | Phải trả |
|---|---|---|---|---|---|
| Workers + Pages | — | 530 GB tải ra: **$0** (không tính phí tải ra) | khoảng 2,1 triệu yêu cầu + khoảng 10 triệu ms CPU; đã kèm 10 triệu yêu cầu và 30 triệu ms: **$0** | — | $0 |
| Durable Objects | SQLite tạm của phòng < 1 GB (kèm 5 GB): **$0**; khoảng 8 triệu dòng ghi (kèm 50 triệu): **$0** | Tin gửi đi không tính phí | — | Tin nhận vào 8,1 triệu ÷ 20 + 55 nghìn kết nối ≈ 0,46 triệu (kèm 1 triệu): **$0**. Thời gian chạy khoảng 10–50 nghìn GB-s nhờ ngủ đông (kèm 400 nghìn): **$0** | $0 |
| D1 | Năm đầu trung bình khoảng 1,3 GB (kèm 5 GB cả tài khoản): **$0**. Năm thứ hai khoảng 5–6 GB: **khoảng $0,75** | Không tính phí tải ra | khoảng 1,2 triệu dòng ghi × 2 (chỉ mục) ≈ 2,4 triệu (kèm 50 triệu): **$0**. Dòng đọc kèm 25 tỉ: **$0** | — | $0 → khoảng $0,75 |
| R2 | Năm đầu: 4 GB tài nguyên + tối đa 12 GB nhật ký ≈ 16 GB (kèm 10 GB): **khoảng $0,09**. Năm thứ hai, giữ 2 năm học: khoảng 28 GB: **khoảng $0,27** | Không tính phí tải ra | Ghi (hạng A): khoảng 1.760 tệp nhật ký + tải lên tài nguyên (kèm 1 triệu): **$0**. Đọc (hạng B; kèm 10 triệu): **$0** | — | khoảng $0,09 → $0,27 |
| Gói Workers trả phí (tối thiểu) | | | | | **$5** |
| **Tổng** | | | | | **khoảng $5,1 / tháng (năm đầu), khoảng $6 / tháng (năm thứ hai)** |

### 10.3 Khi có nhiều trường (ước, tháng, năm đầu)

| Số trường | Phần vượt mức kèm theo | Tổng ước |
|---|---|---|
| 1 | Không đáng kể | khoảng $5 |
| 10 | DO khoảng 3,6 triệu yêu cầu vượt × $0,15 = $0,5. Workers khoảng 11 triệu yêu cầu vượt × $0,30 = $3,3; CPU khoảng 75 triệu ms × $0,02 / triệu = $1,5. D1 khoảng 13 GB lưu × $0,75 = $9,8. R2 khoảng 150 GB × $0,015 = $2,3 | **khoảng $22** |
| 50 | Tăng gần tuyến tính; D1 lưu trữ là phần lớn nhất | **khoảng $110** |

**Kết luận nháp:**
- Chi phí hạ tầng **không phải rủi ro**: khoảng $5–6 / trường / tháng ở quy mô nhỏ, giảm dần trên mỗi trường khi đông lên.
- Phần đắt nhất về lâu dài là **D1 lưu trữ**. Giữ đúng hạn lưu (7.3) là cách giữ chi phí.
- **Ghi lớp ở mốc 19** chưa tính ở trên. Ước tham khảo: âm 45 phút ở 24 kbps ≈ 8 MB / buổi → khoảng 14 GB / tháng / trường → R2 thêm khoảng $0,2 / tháng, tăng dần theo hạn lưu.

### 10.4 Điều ngoài Cloudflare cần lưu ý
- **Mạng của trường:** 30 máy cùng tải bài khoảng 10 MB đầu giờ ≈ 300 MB trong vài phút. Bản 3.0 bỏ tải trước (không dạy khi mất mạng, mục 12.5), nên mốc 14 phải đo thời gian vào bài đầu giờ trên mạng trường thật.
- Đợt 5 đã đo cỡ sự kiện, số sự kiện / slide, cỡ gói thay đổi (10.5). Kết quả: không có số nào lệch **xấu** quá 2 lần; số nén lệch tốt hơn quá 2 lần nên đã ghi rõ ở 10.5, Q1 / K1 giữ nguyên.

### 10.5 Số đo thật (mốc 8, 18/11/2026)

Đo trên máy kiểm (`wrangler dev`, Miniflare). Chứng minh **thiết kế**, chưa phải số trên mạng trường: mốc 14 đo lại sau khi đưa lên Cloudflare.

| Đại lượng | Số đo | Nguồn | So với bảng nháp |
|---|---|---|---|
| Cỡ sự kiện ở máy học sinh | 285 byte | Đợt 2 (`course-mau.json`, 15 sự kiện) | Thấp hơn 400 |
| Cỡ sự kiện khi phòng lưu | 350 byte | Đợt 5, 330 sự kiện / buổi, 3 lần | Thấp hơn 400 (−12%) |
| Cỡ sau nén gzip (nhật ký một buổi) | 16 byte / sự kiện (nén 21 lần) | Đợt 5, 3 lần: 16,0–16,4 | **Tốt hơn 5 lần** so với 80–150. Nhưng buổi thử toàn một loại câu, một lớp, id lặp: dữ liệu thật đa dạng hơn, nén kém hơn. Không dùng số này để giảm kế hoạch |
| Sự kiện / slide | 5 | Đợt 2 | Khớp (150 sự kiện / học sinh ≈ 30 slide) |
| Gói thay đổi bài giảng | 198 byte trung bình, lớn nhất 238 | Đợt 3, 67 gói | Thấp xa ngưỡng 2 KB |
| Độ trễ câu trả lời tới giáo viên | p50 78–102 ms, p95 108–137 ms, lớn nhất 116–148 ms | Đợt 5, 30 học sinh × 5 câu cùng gửi, 3 lần | Đạt ngưỡng dưới 1 giây (trên máy, chưa có mạng thật) |
| Nối lại sau khi mất mạng 30 giây | khoảng 5,1 giây từ lúc có mạng lại tới khi đủ dữ liệu | Đợt 5, 2 lần | Chủ yếu là chờ tới lần thử kế tiếp (sau 30 giây mất mạng, nhịp thử là 10 giây, luật 8.2.4) |

**Tính lại dung lượng nhật ký thô trên R2 mỗi năm** (9 tháng × 8,1 triệu sự kiện = 73 triệu sự kiện):

| Cách tính | Chưa nén | Đã nén |
|---|---|---|
| Bảng nháp | 29 GB | 6–12 GB |
| Số đo (350 byte; nén 16 byte) | 25,5 GB | khoảng 1,2 GB |
| **Dùng để lập kế hoạch** (350 byte; nén theo trần 80–150 byte) | 25,5 GB | **khoảng 6–11 GB** |

Kết luận: số 12 GB / năm vẫn là **trần an toàn**. Số đo cho thấy có thể thấp hơn nhiều, nhưng chưa tin vì dữ liệu thử quá đồng đều. Tiền R2 thay đổi không đáng kể: mỗi GB-tháng $0,015, nên 12 GB tính khoảng $0,18 / tháng và 1,2 GB khoảng $0,02 / tháng. Chi phí tổng ở 10.2 vẫn khoảng $5–6 / tháng (phần lớn là gói Workers trả phí tối thiểu $5). Q1 giữ nguyên.

**Lưu ý D1:** bản thử ghi từng sự kiện vào D1 (350 byte × 330 dòng / buổi) để kiểm. Bản thật chỉ ghi tổng hợp cuối buổi (8.2 luật 6), nên số dòng ghi D1 ở bảng 10.2 không đổi.

**Bảng giá** ở 10.2 là bảng tra ngày 18/11/2026 (mục "Nguồn giá và giới hạn"); chưa đổi.

## 11. Tự quyết của tệp này (ghi `LICH-SU.md`, hỏi khi duyệt)
- **K1′.** Mỗi trường một Durable Object SQLite, cộng D1 hệ thống (thay K1 "mỗi trường một D1"). Lý do ở mục 2.
- **K2.** Mất khóa khi đang mất mạng thì lưu phần của mình thành bản nháp mới, không gộp tự động. Lý do ở mục 5.2.
- **K3.** Sai PIN 5 lần thì khóa 1 phút. Giáo viên đặt lại PIN trong 2 lần bấm.
- **K4.** Quản trị hệ thống (công ty) không xem dữ liệu học sinh của trường, chỉ xem chỉ số ẩn danh.
- **K5.** Mã lớp 6 số cố định theo năm học, in kèm QR; chỉ dùng được khi lớp đang có buổi. Lý do: học sinh nhớ một mã, giáo viên không phải đọc mã mới mỗi buổi (luật "một chạm").
- **K6.** Thời hạn lưu mặc định ở bảng 7.3; trường đặt lại được.
- **K7.** Thiếu đồng ý "tương tác" thì gửi sự kiện ẩn danh (`actor = "anon"`), bài vẫn chạy.
- **K8.** Nội dung bài lưu ở R2 theo `rev`; D1 chỉ giữ thông tin bài và gói thay đổi chưa gộp. Lý do: bài có thể lớn, R2 rẻ và giữ được mọi `rev`.

- **K9 (bản 2).** Quản trị hệ thống đầu tiên tạo bằng lệnh; người khác vào bằng link mời hết hạn 7 ngày, chưa gửi email. Lý do: chạy được trên PC không cần dịch vụ thư.
- **K10 (bản 2).** Đăng nhập người lớn: email + mật khẩu (chủ sản phẩm chốt 22/11/2026); Google để sau.

## Nguồn giá và giới hạn (tra ngày 18/11/2026)
- D1, giá: https://developers.cloudflare.com/d1/platform/pricing/
- D1, giới hạn: https://developers.cloudflare.com/d1/platform/limits/
- Durable Objects, giá: https://developers.cloudflare.com/durable-objects/platform/pricing/
- Durable Objects, WebSocket: https://developers.cloudflare.com/durable-objects/best-practices/websockets/
- R2, giá: https://developers.cloudflare.com/r2/pricing/
- Workers, giá: https://developers.cloudflare.com/workers/platform/pricing/

## 12. Bản 3.0: mô hình vận hành (đã duyệt 24/11/2026; làm ở mốc 12)
Căn cứ: `SPEC.md` bản 3.0 §11.3–11.6, §15, §16.0, §18, §21. Mục 12 chỉ nêu **phần khác** bản 2; phần không nêu giữ nguyên (đồng bộ bài, R2, `LiveRoom`, sao lưu, đồng ý).

### 12.1 Đổi vị trí lưu
Bản 2 lưu bài, giáo trình, mẫu trong kho từng trường. Mô hình mới có **một thư viện chung cho mọi trường** và giáo viên dạy nhiều trường bằng một tài khoản, nên:

| Dữ liệu | Bản 2 | Bản 3.0 |
|---|---|---|
| Thư viện chung (bài đã duyệt, tài nguyên chung) | `courses` trong kho trường | D1 `sys`; nội dung ở R2 `library/<origin>/<rev>.json` |
| "Của tôi" (bài đang soạn, chờ duyệt) | `courses` trong kho trường | D1 `sys`, theo tài khoản (đi theo giáo viên qua các trường) |
| Giáo trình (cây giáo trình → unit → lesson) | `curricula` trong kho trường | D1 `sys`, Học vụ quản; lesson là **tham chiếu** (`origin_id`), không chép |
| Mẫu báo cáo, câu mẫu nhận xét | chưa có | D1 `sys`, Học vụ quản |
| Take note, "Mẫu của tôi" (B1) | kho trường, theo tài khoản | D1 `sys`, theo tài khoản (đi theo giáo viên qua các trường); bỏ mẫu của trường (`scope = school`), mẫu chung là `company_templates` do Học vụ quản |
| Bài Storyline (B3) | `storylines` kho trường | `library_items.kind = 'storyline'`; đường chiếu cô lập `/sl/...` giữ, khóa theo mục thư viện |
| Gói đồng bộ, khóa sửa (B4) | `course_packs`, `CourseLock` theo trường | `course_packs` ở `sys`, `CourseLock` đặt tên theo `origin_id`; gói cũ hơn bản chụp R2 gần nhất được xóa |
| Lớp, học sinh, buổi, điểm danh, ghi chú, báo cáo, phụ đạo | kho trường | kho trường (giữ) |
| "Của lớp" (tệp riêng lớp, sản phẩm học sinh) | `assets scope=teacher/school` | kho trường, `scope = class` |

Buổi trỏ tới bài bằng (`origin_id`, `rev`); duyệt bản sửa thì lớp dùng `rev` mới nhất, buổi đã dạy giữ `rev` đã dùng.

### 12.2 Bảng mới hoặc đổi
**D1 `sys`:**
- `users`: thêm cờ `is_academic` (Học vụ); giữ `sys_admin` (Admin). `memberships.role` ∈ `ops` (Vận hành), `teacher`; bỏ `school_admin`, `author`. Một người có thể có `is_academic` và `ops`.
- `library_items(id, origin_id, kind, rev, title, status, owner_id, r2_key, review_note, reviewed_by, updated_at)`; `status` ∈ `my` (Của tôi), `pending` (chờ duyệt), `needs_fix`, `approved`. `kind` gồm bài app, PDF, video, audio, link, HTML (§10.3 mức A, B, C).
- `curricula(id, name, data, updated_at)`; `data` = `{ units: [{ id, name, lessons: [{ ref: origin_id }] }], milestones: [{ kind: 'mid'|'final', after: unitId }] }`.
- `report_templates(id, kind, name, data)`, `comment_snippets(id, label, text)`.
- `library_assets(item_id, hash)` (B2): ai đọc được mục thư viện thì đọc được tài nguyên R2 của mục đó, kể cả chéo trường; tài nguyên "Của lớp" vẫn kiểm theo trường.
- `join_codes`: đổi từ mã lớp sang **mã vào buổi** (`code, school_id, session_id`, hết hạn khi buổi kết thúc).

**Kho trường:**
- `students`: bỏ `class_id`; thêm `parent_contact`, `profile`. Thêm `student_classes(student_id, class_id, from_at, to_at)` (chuyển lớp: hồ sơ và ghi chú đi theo, dữ liệu buổi giữ nguyên). `pin_hash` giữ, dùng chung mọi lớp trong trường.
- `classes`: thêm `homeroom_id` (đúng 1 giáo viên chủ nhiệm), `status` ∈ `open`, `archived`. Bỏ `class_teachers`. Thêm `class_curricula(class_id, branch_id, curriculum_id, is_default)` (mỗi giáo trình là một nhánh lộ trình).
- `sessions`: thêm `kind` (`class` | `remedial`), `status` (`planned` | `live` | `done` | `cancelled`; `cancelled` giữ dòng, không tính vào lộ trình: B6), `scheduled_at`, `branch_ids`, `lesson_ref`, `mode` (`onsite` | `remote` | `hybrid`), `meet_link`, `substitute_id`, `edit_until` (hạn sửa 3 ngày), `is_exam`. `class_id` có thể trống với phiên phụ đạo.
- `class_schedules(id, class_id, weekday, start, minutes, branch_ids, mode, from_date, to_date)` (B5): mẫu tuần lặp; lưu lịch thì sinh buổi `planned`, đổi lịch thì sinh lại buổi `planned` chưa có dữ liệu.
- `session_students(session_id, student_id)` (phiên phụ đạo và buổi cần danh sách riêng).
- `attendance(session_id, student_id, state, mode, by, at)`; `state` ∈ `present`, `late`, `excused`, `absent`.
- `student_notes(id, student_id, by, at, text)`: chỉ thêm, không sửa, không xóa.
- `homework_results(session_id, student_id, state, score, note)`; `exam_scores(session_id, student_id, score, max)`.
- `reports(id, scope, class_id, student_id, template_id, status, data, reviewed_by, created_at)`.
- `remedial_nominations(id, student_id, goal, by, at, status)`; `remedial_results(session_id, student_id, outcome, note)`; mạch phụ đạo suy ra từ các `session_students` của phiên `remedial`.

### 12.3 Danh tính học sinh
> **Bản 3.2 thay đoạn dưới:** bỏ PIN; mã chỉ cấp cho buổi Live; xem 12.8 D8, D11.

Học sinh vào bằng **mã của buổi hoặc phiên** (6 số, kèm QR), chọn tên trong danh sách buổi, nhập PIN. Chỉ vào được khi buổi `live`. Mã hết hạn khi buổi kết thúc. Phiên phụ đạo dùng danh sách `session_students`, PIN chung toàn trường. Điểm danh ghi tự động khi vào, `mode` lấy từ hình thức buổi hoặc thiết bị.

### 12.4 Bảng phân quyền bản 3.0 (thay 7.1 khi được duyệt)
Phạm vi: **T** = cả trường (các trường được giao), **L** = lớp chủ nhiệm, **B** = buổi / phiên được phân, **M** = của mình, **H** = toàn hệ thống.

| Hành động | Admin | Học vụ | Vận hành | Giáo viên | Học sinh |
|---|---|---|---|---|---|
| Lập trường, gán vai Học vụ / Vận hành | H | — | — | — | — |
| Duyệt bài, quản thư viện chung, giáo trình, mẫu báo cáo | H (thay khi cần) | H | — | — | — |
| Soạn bài, tạo nháp, trình duyệt | M | M | — | M | — |
| Tạo, sửa, ngừng, xóa giáo viên; quản hồ sơ học sinh và liên hệ phụ huynh (không xóa học sinh) | T | — | T | — | — |
| Lập lớp, gán giáo trình, lập lịch, phân công chủ nhiệm / dạy thay | T | — | T | — | — |
| Lập, sửa, xóa phiên phụ đạo; quản sổ phụ đạo | T | — | T | — | — |
| Xem mọi lớp trong trường | T | — | T | — | — |
| Dạy, nhập, sửa buổi | T | — | — | L, B (dạy thay: tới 3 ngày sau buổi cuối) | — |
| Xem nhật ký giảng dạy, hồ sơ học sinh của lớp | T | — | T | L, B (hết hạn như trên) | — |
| Ghi chú học sinh (chỉ thêm) | T | — | — | L, B | — |
| Làm báo cáo, nhận xét, gửi phụ huynh | T | — | Xem trước báo cáo giữa / cuối kỳ | L, B | — |
| Đề cử phụ đạo | T | — | T | L | — |
| Xem mạch phụ đạo của em | T | — | T | L (em mình), B (em trong phiên) | — |
| Vào buổi, làm bài | — | — | — | — | Buổi / phiên có tên mình, khi `live` |
| Ghi nhận đồng ý; xem nhật ký truy cập; mở bản ghi lớp | T | — | T (như quản trị trường ở bản 2) | M (bản ghi của mình) | — |
| Xem dữ liệu học sinh | T (ghi nhật ký) | — | T (ghi nhật ký) | L, B | — |

**Bản 3.20 (`0.12.155`):** dòng "Soạn bài, tạo nháp, trình duyệt" của Admin và Học vụ gồm **mọi loại tài nguyên, kể cả Bài app và Bài HTML** (trước đây chỉ giáo viên soạn hai loại này); bài soạn ở "Của tôi" (M), duyệt như cũ. Máy chủ: `m11-bai-giang` kiểm theo quyền này.

**Bản 3.21 (`0.13.14`, đề nghị):** Admin làm được mọi việc của Vận hành và giáo viên ở mọi trường (cột Admin = T), kể cả xem dữ liệu học sinh (ghi nhật ký). Bỏ K4 cho Admin; Học vụ vẫn **không** xem dữ liệu học sinh. Mọi thao tác Admin làm trong trường mình không thuộc được ghi vào nhật ký hệ thống (`admin.act`).

### 12.5 Không có dạy ngoại tuyến
Bỏ khỏi thiết kế: tải trước tài nguyên buổi, chạy bài khi mất mạng. Giữ: hàng đợi gửi lại khi **soạn** mất mạng (mục 5.2), máy học sinh giữ câu trả lời và gửi lại khi mất kết nối ngắn (mục 8.2).

### 12.6 Di chuyển từ bản 2 (mốc 12)
Một lần, có thể chạy lại: (1) bài và giáo trình trong kho từng trường chuyển lên `sys`, bài đã Hoàn thành thành `approved`, bài nháp thành `my` của chủ bài; (2) `school_admin` thành `ops` (và `is_academic` cho tài khoản người dùng chỉ định); `author` thành `teacher`; (3) `class_teachers` thành `homeroom_id` (người đầu tiên) cộng buổi dạy thay; (4) `students.class_id` thành một dòng `student_classes`; (5) `sessions` cũ thành `status = done`, `kind = class`; (6) mã lớp cũ thôi dùng, thẻ đăng nhập in lại theo mã buổi. Dữ liệu cũ không mất; kiểm đối chiếu số dòng trước và sau.

### 12.6b Ánh xạ quyền thêm của mốc 11 sang bảng 12.4 (B7)
`consent.status` → Vận hành T (kèm bằng chứng), Giáo viên L, B (chỉ có / không); `students.read`, `students.pin` → Vận hành T, Giáo viên L, B; `curriculum.edit` → Học vụ H; `template.share` bỏ (B1).

### 12.7 Tự quyết mới (ghi `LICH-SU.md`, hỏi khi duyệt)
- **K11.** Thư viện chung và "Của tôi" nằm ở `sys` (chéo trường), không ở kho trường; lý do: một thư viện chung và một tài khoản giáo viên dùng nhiều trường.
- **K12.** Học vụ là cờ trên `users`, không phải thành viên một trường; Vận hành là thành viên theo từng trường.
- **K13.** Mã vào là mã của buổi, không còn mã lớp cố định (đổi K5); chỉ dùng được khi buổi `live`.
- **K14.** `students` không gắn một lớp; quan hệ lớp qua `student_classes`, phụ đạo qua `session_students`.
- **K15.** Ghi chú học sinh là bảng chỉ thêm; hạn sửa buổi sau khi dạy thay là 3 ngày (`edit_until`).
- **K16.** Mạch phụ đạo suy ra từ các phiên, không lưu riêng; kết quả Đạt / Chưa đạt lưu theo (phiên, học sinh).

### 12.8 Bản 3.2: phần đổi (đã duyệt 25/11/2026; làm ở mốc 12, đợt `0.12.22`–`0.12.30`)
Căn cứ: `SPEC.md` bản 3.2, `docs/DE-XUAT-KE-HOACH-MOC-12-BAN-3-2.md` bản 2 mục 3. Phần nào ở đây trái với 12.1–12.7 thì mục này thắng. Tên cột là đề nghị; đầu mỗi đợt đọc mã và chỉnh tên cho khớp, ghi lại ở `LICH-SU.md`.

- **D1. Chế độ hiển thị** (đợt 2): `library_items.visibility` ∈ `private`, `curriculum`, `public`; `library_items.pending_public` (đang chờ Học vụ). `status` chỉ còn `draft`, `approved`, `needs_fix` của luồng duyệt (bỏ `my`, `pending`). Bài `private` được Học vụ đưa vào lesson thành `curriculum`, `owner_id` giữ là giáo viên, bản trong giáo trình chỉ Học vụ sửa. Chuyển dữ liệu: `approved` nằm trong lesson thành `curriculum`, còn lại `public`; `pending` thành `private` + `pending_public`.
- **D2. Giáo trình** (đợt 3): `curricula.data` = `{ levels: [{ id, code, name, units: [{ id, code, name, quota, lessons: [{ id, code, main, set: [{ ref, kind: 'pointer' | 'own' }] }] }] }], milestones }`; `code` lesson dạng `OW-1-1-3`, duy nhất trong giáo trình; `quota` 4–8, chỉ tham khảo; bỏ `lesson.sessions`. `kind: 'own'` trỏ tới mục thư viện ẩn của giáo trình (vẫn lưu một nơi).
- **D3. Xếp lớp** (đợt 4): `student_classes(student_id, class_id, status, from_date, to_date, note)`, `status` ∈ `active`, `paused`, `stopped`; `class_transfers(id, student_id, from_class, to_class, effective_date, requested_by, approved_by, status)`, cần duyệt chỉ khi `requested_by` khác người duyệt; `students.status` ∈ `active`, `stopped`. **Không có đường xóa học sinh** (không có hành động `student.delete`).
- **D4. Danh sách của buổi** (đợt 4): hàm thuần `rosterAt(classId, date)` dùng chung cho điểm danh, báo cáo, Hôm nay; không đọc `students.class_id`.
- **D5. Lịch theo giai đoạn** (đợt 5): `class_schedules.phase` cùng `from_date`, `to_date`, `branch_ids`; đổi mẫu chỉ sinh lại buổi `planned` chưa có dữ liệu.
- **D6. Tiến độ** (đợt 5): `session_lessons(session_id, lesson_ref, role: 'main' | 'extra' | 'reopen', done)`; lesson dạy dở = có buổi `done` với `done = false`; hàm thuần `nextLessons(classId, branch)` gợi ý; bỏ cách "buổi nghỉ thì bài dời". Buổi `done` cũ: lesson chính `done = true`.
- **D7. Nội dung buổi** (đợt 6): `session_items.group` ∈ `curriculum`, `library`, `student`, có `pos` (thứ tự chiếu); `student_works` nhiều dòng mỗi em mỗi buổi; tài nguyên tự thêm gắn `session_id`; chỉ lưu con trỏ.
- **D8. Chế độ buổi** (đợt 6, 7): `sessions.live_mode` ∈ `present`, `live_course`, `live_quiz` (mặc định `present`; tách khỏi `sessions.mode` là hình thức tại lớp / từ xa); `join_codes` chỉ cấp khi `live_mode ≠ present`. Buổi đang `live` lúc chuyển dữ liệu thành `live_course`.
- **D9. Điểm danh** (đợt 7): `attendance.state` ∈ `present`, `late`, `absent`; bỏ `excused`, chuyển thành `absent` kèm `note` giữ lý do.
- **D10. Quyền Vận hành với giáo viên** (đợt 1): `people.manage` gồm tạo, sửa, ngừng, xóa tài khoản giáo viên (xóa bị từ chối khi giáo viên đã có buổi dạy); `memberships` cho phép một người vừa `ops` / `is_academic` vừa `teacher` ("Cũng là giáo viên"). Giữ khóa `ops`, nhãn hiện "Vận hành". Tài khoản một trường không hiện chọn trường; cấu trúc nhiều trường giữ.
- **D11. Bỏ PIN học sinh** (đợt 7): ngừng cấp, đặt lại, kiểm PIN; chuyển dữ liệu xóa giá trị `pin_hash` (cột giữ tới khi dọn bảng); bỏ in thẻ đăng nhập; học sinh không đăng nhập, chỉ vào buổi Live bằng mã buổi + chọn tên trong `rosterAt` của ngày buổi. Hành động `students.pin` (12.6b) bỏ.
- **Di chuyển** (đợt 8): một lệnh gom từ `0.12.21` lên 3.2, chạy lại được, có cờ đã chuyển, sao lưu trước, báo cáo đối chiếu số dòng.

### 12.9 Bản 3.3: phần đổi (duyệt 27/11/2026; đã code `0.12.50`–`0.12.57`)
Căn cứ: `SPEC.md` bản 3.3, `docs/KE-HOACH-LICH-DAY.md`, `KE-HOACH-THU-VIEN.md`, `KE-HOACH-GIAO-TRINH-KIEM-DUYET.md` mục 4. Phần nào trái với 12.1–12.8 thì mục này thắng.
- **Dữ liệu:** `sys/0012` (tag, set cha con theo dòng bài), `sys/0013` (mục Hệ thống, trạng thái trình, từ chối, dấu nội dung đã chấp nhận); `sch/0014` (Trang buổi: Lesson Plan, nội dung, điểm của buổi), `sch/0015` (buổi theo lesson, `info_refs`).
- **Giáo trình:** `curricula.data` = `{ code, units: [{ id, code, name, quota, lessons: [{ id, code, name, info, items }] }], milestones }` (thay D2); `items` là mã dòng bài. Tài nguyên của buổi tính lúc đọc từ lesson.
- **Quyền (đổi bảng 12.4):** Học vụ đọc mọi tài nguyên giáo viên và sửa mục Hệ thống; tác giả mất quyền chủ khi mục thành Hệ thống; Vận hành tải tệp, link vào "Của tôi"; giáo viên chỉ nhận giáo trình của lớp mình (lọc ở máy chủ). Vô hiệu tính lúc đọc, chặn cả đọc tệp.
- **Thêm mục vào buổi:** `only: true` chỉ thêm đúng mục đã chọn; không có thì mục cha kéo theo cả set.

