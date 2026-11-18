# Đề xuất kế hoạch triển khai mốc 8 · Nền hệ thống (kiến trúc)

**Trạng thái:** bản 2, **đã duyệt** (18/11/2026, phiên 23). Tệp này là kế hoạch chi tiết từng đợt, dùng khi code.
- Bản 1 viết cùng ngày.
- Bản 2 thêm ba thứ theo yêu cầu: đánh giá lại mục tiêu, mục tiêu riêng của từng đợt, và thước đo đạt / không đạt. Bản 2 cũng áp câu trả lời Q1–Q4.

**Căn cứ:**
- `KE-HOACH-DUNG.md`, khối "Mốc 8".
- `SPEC.md` bản 2.1, các mục 11.1, 15–17, 20.
- `DE-XUAT-LO-TRINH-HE-THONG.md`, mục A và D.
- Mã hiện tại: `core/store.ts`, `core/storage.ts`, `core/types.ts`, `player/runtime.ts`.

**Nền hồi quy:** bản `0.7.34` xanh ngày 18/11/2026: đơn vị 449/449, trình duyệt 473/473, typecheck sạch.

---

## 1. Câu trả lời đã chốt (Q1–Q4)

| # | Chốt | Ghi chú |
|---|---|---|
| Q1 | **D1** cho dữ liệu quan hệ và số liệu tổng hợp theo buổi. **R2** cho nhật ký sự kiện thô, mỗi buổi một tệp nén, chỉ ghi thêm. Không dùng Postgres. | Bạn ước khoảng **12 GB / năm**. Con số này đã vượt giới hạn dung lượng của một cơ sở dữ liệu D1 (10 GB theo hiểu biết hiện có; sẽ kiểm lại khi viết `KIEN-TRUC.md`). Nếu dồn nhật ký thô vào D1 thì phải chia nhiều cơ sở dữ liệu theo trường và theo năm, làm truy vấn phức tạp. Tách nhật ký thô sang R2 thì D1 chỉ giữ phần nhỏ (ước dưới 1 GB / trường / năm). Báo cáo ở mốc 13 đọc số liệu tổng hợp trong D1, khi cần chi tiết thì mới đọc R2. Ghi vào "Tự quyết" kèm lý do này. |
| Q2 | Học sinh vào bằng **mã lớp + PIN 4 số**. Không có ảnh đại diện. | Màn học sinh: nhập mã lớp → chọn tên trong danh sách lớp → nhập PIN. |
| Q3 | Bản thử chỉ chạy trên máy (`wrangler dev` / Miniflare), không đưa lên Cloudflare. | Chưa cần tài khoản. |
| Q4 | Khóa bài: người mở trước được sửa, người sau chỉ xem. Khóa tự hết sau 2 phút mất tín hiệu. | |

## 2. Đánh giá lại mục tiêu mốc 8

### 2.1 Mục tiêu chung (theo `KE-HOACH-DUNG.md`)
> Chốt kiến trúc cho hệ thống nhiều trường, nhiều người dùng, có thời gian thực, và chứng minh nó chạy bằng một bản thử nhỏ. Mốc này **không** làm xong máy chủ; nó quyết các điều mà nếu để muộn thì mốc 9–10 phải làm lại.

Tách thành 4 mục tiêu con. Mỗi đợt phải phục vụ ít nhất một mục tiêu con:

| Mã | Mục tiêu con | Vì sao cần ngay ở mốc 8 |
|---|---|---|
| **M1** | Kiến trúc và chuẩn sự kiện **được duyệt thành văn bản** | Mốc 9–17 đều dựa vào mô hình dữ liệu, phân quyền và khuôn sự kiện. Đổi sau là đổi nhiều mốc. |
| **M2** | Mọi đối tượng tương tác **đã phát sự kiện đúng khuôn** | Mốc 9–10 thêm nhiều đối tượng và thao tác mới. Nếu khuôn chưa có thì mỗi đối tượng phải sửa lại khi có máy chủ. |
| **M3** | Dữ liệu bài giảng **sẵn sàng đồng bộ** mà không đổi cách soạn | Mốc 9 chuẩn hóa thao tác dựng bài. Nếu cách ghi thay đổi chưa chốt thì thao tác mới có thể không gửi được lên máy chủ. |
| **M4** | **Chứng minh thời gian thực** đạt chỉ tiêu (30 máy, dưới 1 giây, mất mạng không mất câu trả lời) | Đây là rủi ro kỹ thuật lớn nhất của mốc 12. Biết sớm thì còn đổi được thiết kế. |

### 2.2 Chỗ hở của kế hoạch gốc và bản 1 (đã bổ sung ở bản 2)

| # | Chỗ hở | Hậu quả nếu bỏ qua | Bổ sung |
|---|---|---|---|
| H1 | Chưa có tiêu chí rằng player **tách được khỏi trình soạn**. Ba ứng dụng (soạn, dạy, học) dùng chung player. | Mốc 12 dựng màn học sinh mà kéo theo cả trình soạn: tải chậm, dễ vỡ. | Đợt 2 thêm kiểm "`src/player`, `src/lecture` không import `src/app`" (hiện đang đúng; kiểm này giữ cho nó đúng mãi). Kiến trúc A1 ghi ranh giới thư mục. |
| H2 | Chưa nói **định danh tài nguyên** (ảnh, âm, video) khi lên máy chủ. Mốc 10 làm Thư viện tài nguyên. | Mốc 10 có thể phải đổi dữ liệu course. | Kiểm mã: đối tượng đã trỏ tài nguyên gián tiếp qua `asset:<id>` → `course.library`. Khi lên R2 chỉ đổi `src` trong `library`, không đổi đối tượng. A1 chốt cách đặt tên trên R2 (theo băm nội dung, dùng chung khi trùng). **Không cần code ở mốc 8.** |
| H3 | Chưa có số đo **cỡ sự kiện**. Ước tính dung lượng (Q1) và chi phí cần số này. | Bảng chi phí chỉ là đoán. | Đợt 2 đo cỡ trung bình một sự kiện và số sự kiện / buổi thật trên `course-mau.json`. Đợt 5 dùng số đó tính lại 12 GB / năm và chi phí. |
| H4 | Chưa có **thước đo hiệu năng** khi thêm phát sự kiện và gói thay đổi. Theo nguyên tắc chung, không được làm chậm app. | Player hoặc trình soạn chậm đi mà không ai biết. | Đợt 2 và 3 có ngưỡng thời gian cụ thể (mục 4). |
| H5 | Chưa nói **đồng hồ máy chủ** cho cột `t`. Chuẩn yêu cầu thời điểm theo máy chủ. | Báo cáo mốc 13 sắp sai thứ tự giữa các máy. | Sự kiện có cả `tc` (giờ máy) và `t` (giờ máy chủ, phòng `LiveRoom` gán khi nhận). Kiểm ở đợt 4. |
| H6 | **Luật "một chạm"** chưa áp cho bản thử. | Mốc 12 mới phát hiện thao tác của giáo viên quá dài. | Đợt 4 đếm số bấm khi giáo viên mở buổi: tối đa 2. |
| H7 | Bản 1 để đợt 3 (gói thay đổi) như việc phụ. | Mục tiêu M3 không có thước đo. | Đợt 3 có thước đo riêng: phát lại gói ra đúng course, và soạn không chậm hơn. |
| H8 | Chưa nói khi `LiveRoom` **khởi động lại** (Cloudflare có thể dừng phòng lúc rảnh). | Mất câu trả lời đã nhận. | Đợt 4: phòng ghi câu trả lời vào bộ nhớ bền của Durable Object trước khi trả `ack`. Kiểm bằng cách dựng lại phòng. |

### 2.3 Việc **không** làm ở mốc 8 (giữ đúng phạm vi)
- Đăng nhập thật, quản lý trường / lớp / tài khoản: chỉ thiết kế, làm ở mốc 11.
- Lưu bài lên máy chủ: chỉ có giao diện và bản cục bộ, máy chủ làm ở mốc 11.
- Màn dạy / màn học hoàn chỉnh: chỉ có màn thử ẩn, bản thật ở mốc 12.
- Báo cáo, xem nhật ký: mốc 13.
- Đưa lên Cloudflare thật: theo Q3.

## 3. Nguyên tắc triển khai và thước đo chung
- **Hai phần:**
  - **Phần A:** tài liệu, không tăng phiên bản.
  - **Phần B:** 5 đợt code, `0.8.1` … `0.8.5`. Mỗi đợt ứng với một lệnh "code". Code xong thì dừng, báo "đã code, chưa chạy test".
- **Thước đo chung, áp cho mọi đợt.** Đợt nào trượt một dòng dưới đây là **không đạt**:
  1. Typecheck, lint, prettier sạch.
  2. Hồi quy xanh 100%: đơn vị ≥ 449 và trình duyệt ≥ 473 kiểm cũ (số kiểm cũ không giảm, không bỏ qua kiểm nào), cộng kiểm mới của đợt.
  3. Số phiên bản hiện đúng trên thanh trên. `process.test.ts` xanh.
  4. Giáo viên dùng thử không thấy thay đổi trên màn soạn / dạy, trừ chỗ đợt đó ghi rõ. Kiểm bằng hồi quy.
  5. Có ghi "Tự quyết" và "Dữ liệu cá nhân" (thu gì / ai xem / lưu bao lâu) cho phần mới trong `LICH-SU.md`.
- **Mốc đạt** khi cả 5 đợt đạt và 4 tiêu chí "Hoàn thành khi" của `KE-HOACH-DUNG.md` đạt (bảng ở mục 6).

## 4. Phần A · Tài liệu (phục vụ M1)

### A1. `docs/KIEN-TRUC.md`
Nội dung:
1. **Hạ tầng:**
   - Pages, Workers.
   - D1: quan hệ + tổng hợp.
   - R2: tài nguyên, bản ghi lớp, nhật ký thô.
   - Durable Objects: `LiveRoom` theo buổi, `CourseLock` theo bài.
   - Sơ đồ luồng của một câu trả lời.
2. **Ba ứng dụng, một mã nguồn:**
   - Một bản build, lối vào theo đường dẫn.
   - Ranh giới thư mục `src/app` | `src/teach` | `src/learn`, dùng chung `src/player` và `src/lecture` (H1).
3. **Mô hình dữ liệu máy chủ:**
   - Bảng, khóa, chỉ mục cho từng thực thể của mục 2 kế hoạch gốc.
   - Course là một khối JSON theo `courseId + rev`.
   - Tài nguyên trên R2 theo băm nội dung (H2).
4. **Đồng bộ bài giảng:**
   - Gói thay đổi `{ courseId, seq, label, patches }`.
   - Thứ tự, gửi lại, tải bản đầy đủ khi lệch.
   - Khóa bài (Q4).
5. **Danh tính:**
   - Người lớn: đăng nhập, cách cụ thể chốt ở mốc 11.
   - Học sinh: mã lớp + chọn tên + PIN 4 số (Q2). Sai PIN 5 lần thì khóa 1 phút. Phiên chỉ sống trong buổi.
   - Máy dùng chung có nút "Đổi người".
6. **Bảo mật và dữ liệu cá nhân:**
   - Bảng phân quyền vai trò × hành động × phạm vi.
   - Mã hóa khi truyền và khi lưu.
   - Thời hạn lưu **từng loại** dữ liệu.
   - Nhật ký truy cập.
   - Vị trí lưu (§20).
7. **Môi trường và sao lưu:**
   - Ba môi trường: phát triển, thử, chạy thật.
   - D1 khôi phục theo thời điểm; R2 sao định kỳ.
   - Quy trình khôi phục từng bước.
8. **Dung lượng và chi phí** cho trường 40 lớp:
   - Bản nháp ở phần A.
   - Bản cuối ở đợt 5, dùng số đo thật (H3).

### A2. `docs/SU-KIEN-HOC-TAP.md`
1. **Khuôn sự kiện:**
   - `v`, `id`
   - `tc` (giờ máy), `t` (giờ máy chủ; H5)
   - `actor`, `role`
   - `school`, `class`, `session`
   - `course`, `rev`
   - `slide`, `layer` / `task`
   - `obj` / `q`
   - `verb`
   - `result` { `ok`, `score`, `resp` }
   - `attempt`, `ms`
   - `seq`
2. **14 `verb`:**
   - `slide.enter`, `slide.leave`
   - `task.open`, `task.close`
   - `answer`, `submit`, `retry`, `reveal`
   - `media.play`, `media.stop`
   - `net.connect`, `net.disconnect`
   - `session.start` / `session.end`: thêm để biết ranh giới buổi; ghi Tự quyết.

   Mỗi `verb` có: khi nào phát, trường bắt buộc, một ví dụ JSON.
3. **Cách tính `ms` và `attempt`** cho từng loại: Quiz Card, Quiz đối tượng, FreeQuiz (Chọn một, Chọn nhiều, Thứ tự, Nối), Quiz vùng bấm, Task.
4. **Luật nhật ký:**
   - Chỉ ghi thêm.
   - Sửa sai bằng sự kiện mới.
   - Đổi khuôn thì tăng `v`.
5. **Không ghi:** chữ gõ tự do của Take note, tọa độ chuột, tên học sinh trong nhật ký cục bộ.

### Thước đo phần A (đạt khi đủ cả 5)
1. Mọi thực thể trong mục 2 kế hoạch gốc (14 nhóm) đều có bảng, khóa và người được xem.
2. Mọi `verb` có ví dụ JSON hợp với khuôn. Đợt 1 dùng chính các ví dụ này làm dữ liệu kiểm.
3. Mọi loại dữ liệu cá nhân có đủ ba dòng: thu gì, ai xem, lưu bao lâu.
4. Bảng chi phí có đủ bốn cột: lưu trữ, băng thông, số yêu cầu, Durable Object. Mỗi cột ghi rõ nguồn số.
5. **Bạn duyệt cả hai tệp.** Đây là tiêu chí "Hoàn thành khi" số 1.

## 5. Phần B · Code

### Đợt 1 · `0.8.1` · Lớp sự kiện cục bộ (phục vụ M2)
**Mục tiêu đợt:** có chỗ ghi sự kiện đúng khuôn A2, bền, chỉ ghi thêm, thay được bằng máy chủ sau này.
**Làm:**
- `core/events.ts` (mới):
  - Kiểu `LearnEvent`.
  - Hàm kiểm khuôn `checkEvent`.
  - Giao diện `EventSink { emit, flush }`.
  - Hàm `makeEvent(ctx, verb, …)`.
- `core/storage.ts`:
  - Kho `events`, nâng `DB_VERSION` 2 → 3.
  - `IdbEventSink` ghi theo lô (mỗi 1 giây hoặc mỗi 50 sự kiện).
  - `MemoryEventSink` cho kiểm thử.
  - Tự xóa sự kiện quá 90 ngày khi mở app.
- Không đổi dữ liệu course, schema hay `formatVersion`.

**Đo lường (đạt khi đủ cả 6):**
| # | Thước đo | Ngưỡng đạt | Cách đo |
|---|---|---|---|
| 1 | Mọi ví dụ JSON của A2 qua `checkEvent`; sự kiện thiếu trường bắt buộc bị từ chối | 13/14 `verb` qua, mỗi `verb` có ≥ 1 ca từ chối | Kiểm đơn vị |
| 2 | Kho chỉ ghi thêm | Không có hàm sửa / xóa lẻ trong giao diện; chỉ có xóa theo hạn | Kiểm đơn vị (kiểm danh sách hàm) |
| 3 | Nâng DB 2 → 3 không mất dữ liệu | Course và note trước nâng = sau nâng (so từng byte JSON) | Kiểm trình duyệt |
| 4 | Ghi bền | Ghi 1000 sự kiện, tải lại trang, đọc đủ 1000, đúng thứ tự `seq` | Kiểm trình duyệt |
| 5 | Ghi nhanh | 1000 sự kiện ghi xong dưới 1 giây | Kiểm trình duyệt, ghi số đo |
| 6 | Hạn lưu | Sự kiện 91 ngày tuổi bị xóa khi mở app; 89 ngày còn | Kiểm đơn vị (đồng hồ giả) |

### Đợt 2 · `0.8.2` · Player phát sự kiện (phục vụ M2; xử lý H1, H3, H4)
**Mục tiêu đợt:** mọi đối tượng tương tác hiện có phát đủ và đúng sự kiện khi dạy, mà không làm chậm player.
**Làm:**
- `player/runtime.ts`:
  - Gắn phát sự kiện tại `enter` (slide), `showLayer` / `closeLayer` / `stepTask` (Task), `quizAct` (trả lời, nộp, làm lại), `setReveal` (mở đáp án), `resetTask`, và phát media.
  - Sink truyền qua `Host`; mặc định không làm gì, nên trình soạn không đổi.
- `player/Teach.tsx`: mỗi lần mở Dạy phát `session.start`, đóng thì phát `session.end`. Ghi vào `IdbEventSink`.
- Không thêm giao diện.

**Đo lường (đạt khi đủ cả 7):**
| # | Thước đo | Ngưỡng đạt | Cách đo |
|---|---|---|---|
| 1 | Đủ loại tương tác | 8 loại có kiểm riêng: Quiz Card, Quiz đối tượng, FreeQuiz (Chọn một, Chọn nhiều, Thứ tự, Nối), Quiz vùng bấm, Task | Kiểm đơn vị (tiêu chí "Hoàn thành khi" số 3) |
| 2 | Đúng nội dung | Mỗi loại kiểm đủ: `verb` đúng thứ tự, `result.ok` đúng với đáp án, `attempt` tăng khi làm lại, `ms` sai số ≤ 50 ms (đồng hồ giả) | Kiểm đơn vị |
| 3 | Không thừa, không thiếu | Một kịch bản dạy cố định trên `course-mau.json` ra **đúng** chuỗi sự kiện kỳ vọng (so cả chuỗi) | Kiểm trình duyệt |
| 4 | Trình soạn không phát sự kiện | 0 sự kiện khi soạn và khi bấm thử trong màn soạn | Kiểm trình duyệt |
| 5 | Player tách được (H1) | 0 import từ `src/app` trong `src/player`, `src/lecture` | Kiểm đơn vị đọc mã nguồn |
| 6 | Không chậm (H4) | Chuyển slide và bấm đáp án chậm thêm không quá 5 ms trung bình so với 0.7.34 (đo 100 lần) | Kiểm trình duyệt đo, ghi số |
| 7 | Có số đo cho Q1 (H3) | Ghi cỡ trung bình một sự kiện (byte) và số sự kiện / slide của kịch bản mẫu vào `LICH-SU.md` | Kiểm in số |

### Đợt 3 · `0.8.3` · Gói thay đổi bài giảng (phục vụ M3; xử lý H7)
**Mục tiêu đợt:** mọi lần sửa bài qua hàm chỉnh sửa trung tâm sinh được gói gửi lên máy chủ được, và phát lại gói ra đúng bài. Cách soạn không đổi.
**Làm:**
- `core/store.ts`:
  - `edit` dùng `produceWithPatches`, sinh `{ courseId, seq, label, patches }`.
  - Hoàn tác / làm lại sinh gói tương ứng.
  - Lịch sử hoàn tác giữ như cũ (theo bản chụp).
- `core/sync.ts` (mới):
  - Giao diện `CourseSync { push, lock, unlock }`.
  - Bản cục bộ: chỉ đếm và giữ gói trong bộ nhớ; khóa luôn được cấp.

**Đo lường (đạt khi đủ cả 5):**
| # | Thước đo | Ngưỡng đạt | Cách đo |
|---|---|---|---|
| 1 | Phát lại đúng | Ghi gói của mọi bài kiểm trình duyệt soạn hiện có; phát lại lên bản đầu → **giống hệt** bản cuối (so JSON), 100% kiểm | Móc vào hồi quy trình duyệt |
| 2 | Hoàn tác / làm lại / sửa gộp | Chuỗi 200 thao tác ngẫu nhiên có hoàn tác, làm lại, sửa gộp: phát lại ra đúng | Kiểm đơn vị (hạt ngẫu nhiên cố định) |
| 3 | Gói hợp lệ | Course sau mỗi gói hợp với `course.schema.json` | Kiểm đơn vị |
| 4 | Soạn không chậm | Thời gian một lần `edit` trên `course-mau.json` tăng không quá 20% và dưới 16 ms (một khung hình) | Kiểm đơn vị đo 500 lần, ghi số |
| 5 | Cỡ gói | Cỡ trung bình một gói ≤ 2 KB với thao tác thường (kéo, gõ chữ, đổi màu) | Kiểm in số; dùng cho chi phí |

### Đợt 4 · `0.8.4` · Bản chạy thử máy chủ (phục vụ M4; xử lý H5, H6, H8)
**Mục tiêu đợt:** một buổi dạy thật chạy được trên máy: giáo viên mở buổi, học sinh vào bằng mã lớp + PIN, làm một câu FreeQuiz Chọn một, giáo viên thấy câu trả lời, sự kiện vào cơ sở dữ liệu.
**Làm:**
- `server/` (mới): Worker và `LiveRoom` (Durable Object); D1 và R2 giả lập; `wrangler.toml`; lược đồ D1 tối thiểu (buổi, học sinh, sự kiện tổng hợp).
- Giao thức WebSocket gồm các tin `hello`, `event`, `ack`, `answers`:
  - Phòng gán `t` theo giờ máy chủ.
  - Phòng ghi vào bộ nhớ bền **trước khi** trả `ack`.
  - Phòng bỏ trùng theo `actor + seq`.
- `core/liveSink.ts`: hàng đợi sự kiện chưa có `ack`, giữ cả trong IndexedDB. Tự nối lại sau 1, 2, 4… tối đa 10 giây.
- Màn thử ẩn (Tự quyết; gỡ ở mốc 12):
  - `#/thu/gv`: mở buổi → hiện mã lớp 6 số (cố định theo lớp, `KIEN-TRUC.md` K5) → bảng câu trả lời.
  - `#/thu/hs`: nhập mã lớp → chọn tên → nhập PIN → làm câu bằng Player thật.
- Danh sách lớp giả: 30 tên giả, mỗi em một PIN.

**Đo lường (đạt khi đủ cả 7):**
| # | Thước đo | Ngưỡng đạt | Cách đo |
|---|---|---|---|
| 1 | Kịch bản trọn vẹn | 1 giáo viên + 3 học sinh: cả 3 câu trả lời hiện trên màn giáo viên, đúng tên, đúng lựa chọn | Kiểm trình duyệt (4 trang) |
| 2 | Vào D1 | Bảng sự kiện có đủ sự kiện của 3 học sinh, `t` theo giờ máy chủ (H5) | Kiểm máy chủ |
| 3 | Một chạm (H6) | Giáo viên mở buổi ≤ 2 lần bấm, không gõ phím | Kiểm trình duyệt đếm bấm |
| 4 | PIN | Sai PIN bị từ chối; sai 5 lần thì khóa 1 phút; mã lớp sai báo rõ | Kiểm máy chủ |
| 5 | Không trùng | Gửi cùng một sự kiện 3 lần → ghi 1 lần | Kiểm máy chủ |
| 6 | Phòng khởi động lại (H8) | Dựng lại `LiveRoom` giữa buổi → câu trả lời đã `ack` vẫn còn, giáo viên nối lại thấy đủ | Kiểm máy chủ |
| 7 | Dữ liệu cá nhân | Không có tên thật; tên học sinh chỉ ở máy chủ thử, không vào nhật ký cục bộ | Kiểm đơn vị đọc nhật ký |

### Đợt 5 · `0.8.5` · Đo tải, nối lại, chốt chi phí (phục vụ M4, M1)
**Mục tiêu đợt:** chứng minh bằng số rằng thiết kế đạt chỉ tiêu, và chốt dung lượng / chi phí bằng số đo thật.
**Làm:**
- Kiểm tải chạy `wrangler dev`: 30 học sinh giả lập (WebSocket trong Node) cùng vào một buổi và cùng trả lời.
- Kiểm mất mạng: cắt kết nối 30 giây, trả lời trong lúc mất, rồi nối lại.
- Cập nhật `KIEN-TRUC.md` (dung lượng, chi phí) bằng số của đợt 2, 3, 5.

**Đo lường (đạt khi đủ cả 6):**
| # | Thước đo | Ngưỡng đạt | Cách đo |
|---|---|---|---|
| 1 | Độ trễ | 30 học sinh, mỗi em 5 câu (150 câu trả lời): **mọi** câu tới màn giáo viên dưới 1 giây; ghi p50, p95, lớn nhất. Chạy 3 lần đều đạt | Kiểm tải (tiêu chí "Hoàn thành khi" số 2) |
| 2 | Mất mạng 30 giây | 3 học sinh mất mạng 30 giây, mỗi em trả lời 2 câu lúc mất: giáo viên nhận **đủ 6/6**, **0 trùng**, D1 đủ sự kiện | Kiểm tải |
| 3 | Sự kiện mạng | Mỗi lần mất / có lại mạng ghi đúng một `net.disconnect` / `net.connect` | Kiểm tải |
| 4 | Ổn định | Kiểm tải chạy 3 lần liên tiếp không lần nào đỏ (không chập chờn) | Chạy lặp |
| 5 | Dung lượng | Tính lại 12 GB / năm từ số đo thật. Nếu lệch quá 2 lần thì báo và xem lại Q1 | Bảng trong `KIEN-TRUC.md` |
| 6 | Chi phí | Bảng chi phí trường 40 lớp đủ 4 cột, số lấy từ đo thật + bảng giá ghi ngày | `KIEN-TRUC.md` (tiêu chí "Hoàn thành khi" số 4) |

Ghi chú: số đo trên máy kiểm chứng minh **thiết kế**, chưa phải số thật trên mạng trường. Số thật đo lại ở mốc 12 sau khi đưa lên Cloudflare.

## 6. Ma trận: mục tiêu ↔ đợt ↔ tiêu chí "Hoàn thành khi"

| Tiêu chí của `KE-HOACH-DUNG.md` | Mục tiêu con | Đợt | Thước đo quyết định |
|---|---|---|---|
| 1. Duyệt `KIEN-TRUC.md`, `SU-KIEN-HOC-TAP.md` | M1 | A (+5 chốt số) | A-5 |
| 2. 30 máy dưới 1 giây; mất 30 giây không mất câu trả lời | M4 | 4, 5 | Đợt 5 #1, #2 |
| 3. Player phát đủ hành động, kiểm đơn vị từng loại | M2 | 1, 2 | Đợt 2 #1, #2 |
| 4. Ước tính chi phí 40 lớp | M1 | A, 5 | Đợt 5 #6 |
| (thêm) Bài giảng sẵn sàng đồng bộ | M3 | 3 | Đợt 3 #1, #2 |

Mọi mục "Làm" 1–8 của kế hoạch gốc đều có chỗ:

| Mục "Làm" | Ở đâu |
|---|---|
| 1. Kiến trúc | A1 |
| 2. Mô hình dữ liệu | A1 mục 3 |
| 3. Chuẩn sự kiện | A2 |
| 4. Player phát sự kiện | Đợt 1, 2 |
| 5. Đồng bộ | A1 mục 4 + đợt 3 |
| 6. Danh tính | A1 mục 5 + đợt 4 (PIN) |
| 7. Bảo mật | A1 mục 6 |
| 8. Bản thử | Đợt 4, 5 |

## 7. Bản đồ tệp

| Khu | Tệp | Đợt |
|---|---|---|
| Tài liệu | `docs/KIEN-TRUC.md`, `docs/SU-KIEN-HOC-TAP.md` (mới) | A, 5 |
| Lõi | `core/events.ts` (mới), `core/storage.ts` (DB 3, kho `events`) | 1 |
| Trình dạy | `player/runtime.ts`, `player/Teach.tsx`, `player/media.ts` | 2 |
| Lõi | `core/store.ts` (gói thay đổi), `core/sync.ts` (mới) | 3 |
| Máy chủ | `server/` (Worker, `LiveRoom`, `wrangler.toml`, lược đồ D1) | 4 |
| App | `core/liveSink.ts`, màn thử `#/thu/gv`, `#/thu/hs` | 4 |
| Kiểm | `core/events.test.ts`, `runtime.test.ts` (thêm), kiểm gói thay đổi, `server/*.test.ts`, `e2e/m8-*.spec.ts`, kiểm tải | 1–5 |
| Gói | `package.json`: `wrangler`, `dev:server`, `test:server`, `test:load` | 4 |

## 8. Rủi ro
| Rủi ro | Cách giảm | Thước đo phát hiện |
|---|---|---|
| Đợt 3 chạm hàm chỉnh sửa trung tâm | Gói chỉ sinh thêm, lịch sử hoàn tác giữ như cũ | Đợt 3 #1, #4 và hồi quy |
| `wrangler` không tải được trong môi trường | Dùng `miniflare` trực tiếp | Đợt 4 không chạy được thì báo ngay |
| Nâng IndexedDB 2 → 3 bị tab cũ chặn | `onversionchange` sẵn có; thêm kiểm | Đợt 1 #3 |
| Số đo trên máy kiểm đẹp hơn thực tế | Ghi rõ giới hạn; đo lại ở mốc 12 | — |
| Ước 12 GB / năm lệch | Đo thật ở đợt 2, 3, 5 | Đợt 5 #5 |

## 9. Dữ liệu cá nhân
- **Thu gì:**
  - Nhật ký sự kiện cục bộ: `actor = local`, bài, slide, câu, câu trả lời, thời gian. Không có tên học sinh.
  - Bản thử: 30 tên giả.
- **Ai xem:**
  - Nhật ký cục bộ: chỉ máy đang dùng.
  - Bản thử: chỉ máy kiểm.
- **Lưu bao lâu:**
  - Nhật ký cục bộ: 90 ngày (đợt 1 #6).
  - Máy chủ: chốt theo loại trong `KIEN-TRUC.md`, áp dụng từ mốc 11.

## 10. Tự quyết (ghi `LICH-SU.md`, hỏi khi duyệt mốc)
1. Q1: D1 giữ dữ liệu quan hệ và tổng hợp, R2 giữ nhật ký thô (lý do ở mục 1).
2. Thêm `session.start` / `session.end` vào danh sách hành động.
3. Sai PIN 5 lần thì khóa 1 phút.
4. Màn thử `#/thu/*` ẩn, sống tạm tới mốc 12.
5. Nhật ký cục bộ giữ 90 ngày.
6. Một bản build, ba lối vào theo đường dẫn.
7. Tài nguyên trên R2 đặt tên theo băm nội dung; không đổi dữ liệu course ở mốc 8.
