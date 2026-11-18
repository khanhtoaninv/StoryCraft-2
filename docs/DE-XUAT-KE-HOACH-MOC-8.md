# Đề xuất kế hoạch triển khai mốc 8 · Nền hệ thống (kiến trúc)

**Trạng thái:** đề xuất, **chờ duyệt** (viết 18/11/2026, phiên 23). Chưa code.
**Căn cứ:** `KE-HOACH-DUNG.md` khối "Mốc 8"; `SPEC.md` bản 2.1 mục 11.1, 15–17, 20; `DE-XUAT-LO-TRINH-HE-THONG.md` mục A, D; mã hiện tại (`core/store.ts`, `core/storage.ts`, `player/runtime.ts`) đọc ngày 18/11/2026.

---

## 1. Điều kiện bắt đầu
1. Mốc 7 đã duyệt đóng (18/11/2026).
2. **Nền hồi quy:** bản xanh gần nhất là `0.7.32` (đơn vị 445/445, trình duyệt 473/473). Đề nghị chạy lại bộ kiểm ở `0.7.34` trước đợt 1, để lỗi mới của mốc 8 không lẫn với lỗi cũ.
3. Theo `CLAUDE.md`: khi bắt đầu mốc mới thì đọc toàn bộ `SPEC.md` và `KE-HOACH-DUNG.md`.
4. Bạn trả lời 4 câu hỏi ở mục 3 (hoặc chấp nhận phương án đề xuất).

## 2. Nguyên tắc triển khai
- Mốc 8 có **2 phần**:
  - **Phần A, tài liệu:** `KIEN-TRUC.md` và `SU-KIEN-HOC-TAP.md`. Đây là thảo luận, không phải lệnh "code", nên không tăng phiên bản. Bạn duyệt xong thì mới sang phần B.
  - **Phần B, code:** 5 đợt. Mỗi đợt ứng với một lệnh "code" (`0.8.1` … `0.8.5`). Code xong đợt nào thì chạy typecheck, lint, prettier rồi dừng và báo "đã code, chưa chạy test".
- **App vẫn chạy cục bộ** như cũ: không đăng nhập, dữ liệu ở IndexedDB. Giáo viên dùng thử không thấy thay đổi nào trên màn soạn và màn dạy.
- **Máy chủ chỉ chạy trên máy** (`wrangler dev` / Miniflare). Mốc 8 không đưa gì lên Cloudflare thật, nên chưa cần tài khoản. Đưa lên thật để sang mốc 11 (xem câu hỏi Q3).
- Lớp sự kiện và lớp đồng bộ là **giao diện thay được**, giống `CourseStorage`: bản cục bộ ở mốc 8, bản máy chủ ở mốc 11–12. Phần còn lại không phải sửa.
- **Dữ liệu cá nhân:** mốc 8 chỉ dùng tên giả trong bản chạy thử. Nhật ký sự kiện cục bộ không có tên học sinh. Mục 9 nêu rõ thu gì, ai xem, lưu bao lâu.

## 3. Câu hỏi cần chốt trước phần B

| # | Câu hỏi | Đề xuất | Lý do |
|---|---|---|---|
| Q1 | D1 hay Postgres (mục D) | **D1** giữ dữ liệu quan hệ và số liệu tổng hợp theo buổi; **nhật ký sự kiện thô** để trong **R2**, mỗi buổi một tệp (NDJSON nén) | Ước sơ bộ cho một trường 40 lớp: 30 học sinh × khoảng 150 sự kiện / buổi × 2 buổi / ngày ≈ 360 nghìn sự kiện / ngày, tức khoảng 140 MB / ngày và khoảng 25 GB / năm học. Con số này vượt giới hạn dung lượng của một cơ sở dữ liệu D1 (cần kiểm lại số liệu hiện hành khi viết `KIEN-TRUC.md`). Tệp R2 vốn chỉ ghi thêm, hợp với luật "không sửa, không xóa"; báo cáo ở mốc 13 đọc số liệu tổng hợp trong D1. Không cần Hyperdrive và không cần máy chủ Postgres riêng |
| Q2 | Học sinh vào lớp bằng gì | Mã lớp + ảnh đại diện + **PIN 4 số** | Dữ liệu ghi đúng người khi máy dùng chung (đề xuất cũ ở mục D) |
| Q3 | Bản thử có đưa lên Cloudflare thật không | **Không**. Chỉ chạy trên máy và trong kiểm tự động | Tiêu chí đo trong kiểm tự động. Đưa lên thật cần tài khoản và khóa, nên để mốc 11 |
| Q4 | Hai người cùng sửa một bài | **Khóa bài**: người mở trước được sửa, người sau chỉ xem và thấy "X đang sửa". Khóa tự hết sau 2 phút mất tín hiệu | Đúng "mức tối thiểu" trong kế hoạch; gộp sửa đồng thời để sau |

## 4. Phần A · Tài liệu (không tăng phiên bản)

### A1. `docs/KIEN-TRUC.md`
1. **Sơ đồ hạ tầng:**
   - Pages: một bản build, ba lối vào.
   - Workers: API.
   - D1: dữ liệu quan hệ.
   - R2: tài nguyên, bản ghi lớp, nhật ký sự kiện thô.
   - Durable Objects: lớp `LiveRoom`, mỗi buổi dạy là một phòng.
   - Luồng của một câu trả lời: máy học sinh → `LiveRoom` → màn giáo viên, rồi ghi vào R2 và D1.
2. **Ba ứng dụng, một mã nguồn:**
   - Trình soạn, màn dạy và màn học dùng chung `src/player` và `src/lecture`.
   - Ranh giới thư mục: `src/app` là trình soạn, `src/teach` là màn dạy (mốc 12), `src/learn` là màn học (mốc 12).
   - Dựng theo Vite nhiều lối vào hay theo đường dẫn: đề xuất dùng đường dẫn trong một bản build cho đơn giản.
3. **Mô hình dữ liệu máy chủ:** bảng và khóa cho từng thực thể, kèm khóa ngoài và chỉ mục chính:
   - Trường, Khối, Lớp.
   - Người dùng, Vai trò, Thành viên lớp.
   - Bài giảng (`rev`, trạng thái), Giáo trình.
   - Buổi dạy, Nét vẽ (theo buổi + slide / Task).
   - Tài nguyên (bài / giáo viên / kho công ty; tệp hoặc link).
   - Game, Nội dung game theo bài.
   - Take note, Đồng ý, Nhật ký truy cập.
   Riêng dữ liệu course vẫn là một khối JSON hợp với `course.schema.json`, lưu theo `courseId + rev`. Không tách course thành bảng.
4. **Đồng bộ bài giảng (Q4):**
   - Mỗi lần `store.edit` sinh một **gói thay đổi**: `{ courseId, seq, label, patches, inverse }` (dùng `produceWithPatches` của immer).
   - Gói gửi lên theo thứ tự `seq`. Máy chủ chỉ nhận khi `seq` nối tiếp đúng và người gửi đang giữ khóa.
   - Mất mạng thì gói xếp hàng trên máy rồi gửi lại. Khi lệch, tải bản đầy đủ về.
   - Khóa bài nằm trong một Durable Object theo `courseId`.
5. **Danh tính:**
   - Giáo viên, người soạn, quản trị: đăng nhập bằng email + mật khẩu hoặc Google (chốt ở mốc 11).
   - Học sinh (Q2): quét QR hoặc nhập mã lớp, chọn ảnh, nhập PIN. Phiên của học sinh chỉ sống trong buổi.
   - Máy dùng chung: có nút "Đổi người"; phiên tự hết khi buổi kết thúc.
6. **Bảo mật và dữ liệu cá nhân:**
   - Bảng phân quyền vai trò × hành động × phạm vi (trường / lớp / của mình).
   - Mã hóa: TLS khi truyền; khi lưu thì dùng mã hóa sẵn có của D1 / R2.
   - Thời hạn lưu theo loại dữ liệu; nhật ký ai đã xem.
   - Vị trí lưu và hồ sơ chuyển dữ liệu ra nước ngoài (§20).
7. **Môi trường:**
   - Phát triển, thử, chạy thật: mỗi môi trường có D1 / R2 / Worker riêng.
   - Sao lưu: D1 dùng khôi phục theo thời điểm; R2 có bản sao định kỳ. Có quy trình khôi phục.
8. **Ước tính chi phí** cho một trường 40 lớp: lưu trữ, băng thông, số yêu cầu, thời gian chạy Durable Object. Ghi bảng tính, giá lấy theo bảng giá Cloudflare ở ngày viết.

### A2. `docs/SU-KIEN-HOC-TAP.md`
1. **Khuôn sự kiện** (khóa ngắn, JSON):
   - `id`
   - `t`: giờ máy chủ, kèm giờ máy và độ lệch
   - `actor` + `role`
   - `school`, `class`, `session`
   - `course` + `rev`
   - `slide`, `layer` / `task`
   - `obj` / `q`: đối tượng / câu
   - `verb`: hành động
   - `result` (`ok`, `score`, `resp`)
   - `attempt`
   - `ms`: thời gian làm
   - `seq`: số thứ tự trên máy, dùng để chống trùng khi gửi lại
2. **Danh sách `verb`:**
   - `slide.enter`, `slide.leave`
   - `task.open`, `task.close`
   - `answer`, `submit`, `retry`, `reveal`
   - `media.play`, `media.stop`
   - `net.connect`, `net.disconnect`
   Mỗi `verb` nêu: khi nào phát, trường nào bắt buộc, ví dụ.
3. **Cách tính `ms` và `attempt`** cho từng loại tương tác:
   - Quiz Card, Quiz đối tượng, FreeQuiz (4 dạng), Quiz vùng bấm: tính từ lần đầu câu hiện ra tới lúc nộp.
   - Task: tính từ `task.open` tới `task.close`.
4. **Luật nhật ký:**
   - Chỉ ghi thêm. Không sửa, không xóa, trừ khi hết hạn lưu.
   - Khi sửa sai, ghi một sự kiện mới, không sửa sự kiện cũ.
   - Có số phiên bản của khuôn (`v: 1`).
5. **Ngoài phạm vi:** không ghi nội dung gõ tự do của Take note; không ghi tọa độ chuột.

**Duyệt phần A:** bạn đọc hai tệp và duyệt (tiêu chí "Hoàn thành khi" thứ nhất). Có góp ý thì sửa tài liệu trước khi code.

## 5. Phần B · Code (5 đợt)

### Đợt 1 · `0.8.1` · Lớp sự kiện cục bộ
- `core/events.ts` (mới):
  - Kiểu `LearnEvent` theo A2.
  - Giao diện `EventSink { emit(e), flush() }`.
  - Hàm `makeEvent(ctx, verb, …)` tự điền ngữ cảnh. Trước mốc 11, ngữ cảnh là `actor = "local"`, `role = "teacher"`, `session` = id buổi tạo lúc bấm Dạy.
- `core/storage.ts`:
  - Thêm kho `events` vào cơ sở dữ liệu trên máy. Nâng `DB_VERSION` 2 → 3; kho `courses` và `notes` giữ nguyên.
  - `IdbEventSink` (chỉ ghi thêm, ghi theo lô) và `MemoryEventSink` cho kiểm thử.
- Không đổi dữ liệu course, không đổi `formatVersion`, không đổi schema.
- **Kiểm đơn vị:**
  - Khuôn sự kiện hợp lệ với A2.
  - Kho chỉ ghi thêm (không có hàm sửa / xóa ngoài hết hạn).
  - Nâng DB 2 → 3 không mất course và note.

### Đợt 2 · `0.8.2` · Player phát sự kiện theo chuẩn
Gắn vào `player/runtime.ts`. Sink truyền qua `Host`, mặc định là không làm gì, nên trình soạn không bị ảnh hưởng.

| Hành động | Điểm gắn trong mã |
|---|---|
| `slide.enter` / `slide.leave` | `enter()` |
| `task.open` / `task.close` | `showLayer` / `closeLayer`, `stepTask`, chuyển Task |
| `answer` / `submit` / `retry` / `reveal` | `quizAct` (theo `QuizAction` và sự kiện `correct` / `wrong`), `setReveal`, `resetTask` |
| `media.play` / `media.stop` | `host.playAudio` / `stopAudio`, video trong `player/media.ts` |
| Thời gian làm | Runtime ghi mốc lúc câu / Task hiện ra |

- `player/Teach.tsx`: mỗi lần mở Dạy là một "buổi cục bộ"; sự kiện ghi vào `IdbEventSink`.
- Không thêm giao diện mới. Đặc tả chưa có màn xem nhật ký; màn này để mốc 13.
- **Kiểm đơn vị** (tiêu chí thứ ba) cho từng loại:
  - Quiz Card, Quiz đối tượng, FreeQuiz (Chọn một / nhiều, Thứ tự, Nối), Quiz vùng bấm, Task.
  - Mỗi loại kiểm đủ `verb`, `result`, `attempt` và `ms` đúng.
- **Kiểm trình duyệt:** dạy `course-mau.json` qua 3 slide, trả lời một câu; nhật ký trong IndexedDB có đúng chuỗi sự kiện.

### Đợt 3 · `0.8.3` · Gói thay đổi bài giảng (chuẩn bị đồng bộ)
- `core/store.ts`:
  - `edit()` chuyển sang `produceWithPatches`, sinh gói thay đổi (A1 mục 4).
  - Hoàn tác / làm lại sinh gói ngược.
  - Hành vi soạn **không đổi**.
- `core/sync.ts` (mới):
  - Giao diện `CourseSync { push(pack), lock(courseId), unlock(courseId) }`.
  - Bản cục bộ không làm gì (khóa luôn được cấp).
- **Kiểm đơn vị:**
  - Áp lần lượt mọi gói lên course ban đầu ra đúng course cuối, kể cả sau hoàn tác / làm lại và sửa có gộp.
  - Mọi gói hợp lệ với schema.
- **Hồi quy:** toàn bộ kiểm trình duyệt của trình soạn phải xanh, vì đây là chỗ chạm vào hàm chỉnh sửa trung tâm.

### Đợt 4 · `0.8.4` · Bản chạy thử máy chủ
- Thư mục `server/` (mới), gồm Worker và Durable Object `LiveRoom`, chạy bằng `wrangler dev`. D1 và R2 dùng bản giả lập trên máy. Thêm `wrangler` vào devDependencies và `server/wrangler.toml`.
  - `POST /live`: giáo viên mở buổi, nhận mã lớp 6 số.
  - `GET /live/:ma` (WebSocket): học sinh vào bằng mã lớp + ảnh + PIN (danh sách giả 30 em); giáo viên vào bằng khóa của buổi.
  - Tin nhắn gồm `hello`, `event`, `ack`, `answers`. Phòng giữ trạng thái câu trả lời, gửi ngay cho giáo viên, rồi ghi sự kiện theo lô vào D1. Tệp R2 ghi khi kết thúc buổi.
  - **Chống mất:** mỗi sự kiện có `seq`. Phòng bỏ trùng theo `actor + seq` và trả `ack`. Máy học sinh giữ sự kiện chưa có `ack` (trong bộ nhớ và IndexedDB) rồi gửi lại khi nối lại.
- `core/liveSink.ts`: `EventSink` gửi qua WebSocket, có hàng đợi và tự nối lại (đợi 1, 2, 4… tối đa 10 giây).
- **Màn thử tối thiểu** (chỉ dùng cho bản thử, không thuộc giao diện chính):
  - `#/thu/gv`: mở buổi, hiện mã, bảng "ai đã trả lời, chọn gì".
  - `#/thu/hs`: nhập mã, chọn ảnh, nhập PIN, làm **một câu FreeQuiz Chọn một** của course mẫu bằng Player thật.
  - Ghi Tự quyết: hai đường dẫn này ẩn, không có lối vào từ menu, và bị gỡ / thay ở mốc 12.

### Đợt 5 · `0.8.5` · Đo tải, nối lại, chi phí
- **Kiểm tự động** (tiêu chí thứ hai), chạy `wrangler dev` trong kiểm:
  - 30 học sinh giả lập (WebSocket trong Node) cùng vào một buổi. Đo thời gian từ lúc gửi tới lúc màn giáo viên nhận; yêu cầu **mọi** câu trả lời dưới 1 giây, có ghi p50 / p95.
  - Một học sinh mất kết nối 30 giây, trả lời trong lúc mất, rồi nối lại: giáo viên nhận đủ câu trả lời, không trùng, và D1 có đủ sự kiện.
  - `net.connect` / `net.disconnect` được ghi.
- **Kiểm trình duyệt:** 1 trang giáo viên và 3 trang học sinh (Playwright), làm đúng kịch bản của mục 8 trong kế hoạch.
- Điền số đo thật (cỡ sự kiện, số tin / buổi) vào **bảng chi phí** trong `KIEN-TRUC.md` (tiêu chí thứ tư).

## 6. Bản đồ tệp

| Khu | Tệp | Đợt |
|---|---|---|
| Tài liệu | `docs/KIEN-TRUC.md`, `docs/SU-KIEN-HOC-TAP.md` (mới) | A, 5 |
| Lõi | `core/events.ts` (mới), `core/storage.ts` (DB 3, kho `events`) | 1 |
| Trình dạy | `player/runtime.ts`, `player/Teach.tsx`, `player/media.ts` | 2 |
| Lõi | `core/store.ts` (gói thay đổi), `core/sync.ts` (mới) | 3 |
| Máy chủ | `server/` (Worker, `LiveRoom`, `wrangler.toml`, lược đồ D1) | 4 |
| App | `core/liveSink.ts`, màn thử `#/thu/gv`, `#/thu/hs` | 4 |
| Kiểm | `src/core/events.test.ts`, `runtime.test.ts` (thêm), `store.test` gói thay đổi, `server/*.test.ts`, `e2e/m8-*.spec.ts` | 1–5 |
| Gói | `package.json` (`wrangler`, kịch bản `dev:server`, `test:server`) | 4 |

## 7. Tiêu chí nghiệm thu ↔ đợt

| Tiêu chí ("Hoàn thành khi") | Đợt | Cách kiểm |
|---|---|---|
| Duyệt `KIEN-TRUC.md`, `SU-KIEN-HOC-TAP.md` | A | Bạn duyệt |
| 30 học sinh, dưới 1 giây; mất 30 giây không mất câu trả lời | 4, 5 | Kiểm tự động trên `wrangler dev` |
| Player phát đủ hành động, kiểm đơn vị từng loại tương tác | 1, 2 | Vitest |
| Ước tính chi phí 40 lớp | A, 5 | Bảng trong `KIEN-TRUC.md` |

## 8. Rủi ro
- **Đợt 3 chạm hàm chỉnh sửa trung tâm.** Đổi sang `produceWithPatches` có thể làm chậm hoặc lệch hoàn tác. Cách giảm: giữ nguyên lịch sử theo bản chụp như hiện nay, gói thay đổi chỉ sinh thêm; chạy hồi quy đủ.
- **`wrangler` nặng và cần mạng tải gói.** Nếu môi trường không tải được, đợt 4–5 dùng `miniflare` trực tiếp. Không cần tài khoản Cloudflare.
- **Đo dưới 1 giây trên máy kiểm** chỉ chứng minh thiết kế, chưa phải số thật trên mạng trường. Số thật đo lại ở mốc 12 khi đã đưa lên Cloudflare.
- **Nâng IndexedDB 2 → 3:** tab cũ đang mở sẽ chặn nâng cấp. Đã có `onversionchange`; kiểm thêm trường hợp này.

## 9. Dữ liệu cá nhân (theo nguyên tắc chung)
- **Thu gì:**
  - Nhật ký sự kiện cục bộ: ai (`local`), bài, slide, câu, câu trả lời, thời gian. Không có tên học sinh.
  - Bản chạy thử: tên giả.
- **Ai xem:** chỉ máy đang dùng (IndexedDB). Bản chạy thử chỉ chạy trên máy kiểm.
- **Lưu bao lâu:**
  - Cục bộ: đề xuất **90 ngày**; quá hạn tự xóa khi mở app (giống Thùng rác).
  - Máy chủ: chưa có; thời hạn theo loại dữ liệu quyết ở `KIEN-TRUC.md`, áp dụng từ mốc 11.

## 10. Tự quyết dự kiến (ghi `LICH-SU.md`, hỏi khi duyệt mốc)
1. Nhật ký thô ở R2, D1 giữ số liệu tổng hợp (Q1).
2. Bản thử chỉ chạy trên máy (Q3).
3. Màn thử `#/thu/*` ẩn, sống tạm tới mốc 12.
4. Nhật ký cục bộ giữ 90 ngày.
5. Một bản build, ba lối vào theo đường dẫn.
