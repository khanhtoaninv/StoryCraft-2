# Đề xuất kế hoạch triển khai mốc 12 · Tổ chức và vận hành

> Bản 2 (phiên 43, 23/11/2026): thêm bảng đối chiếu 9 việc của `KE-HOACH-DUNG.md` mốc 12 (mục 7a), tầng "Của lớp" (đợt 2), bảng khung cho mốc 13–16 (đợt 5). **Đã duyệt 24/11/2026** (C3, C5, P1–P8, T1–T4, B1–B7). Căn cứ: `SPEC.md` bản 3.0 §11.3–11.6, §15, §16.0; `KE-HOACH-DUNG.md` mốc 12; `KIEN-TRUC.md` mục 12 (đã duyệt 24/11/2026). Chưa code.

## 0. Điều kiện bắt đầu (cổng sang mốc 12)

| # | Điều kiện | Trạng thái | Ai làm |
|---|---|---|---|
| C1 | Bộ test chạy trên `0.11.10` xanh (đơn vị, máy chủ, trình duyệt) | **Xong (23/11/2026):** `0.11.11` xanh 766/766, 71/71, 662/662 | — |
| C2 | Kiểm tay phần nền mốc 11 (`KIEM-TAY-MOC-11.md` mục A, E, G, H, I, J, L) | **Đã chốt (người dùng): kiểm cùng mốc 12**, ở đợt 8 (`KIEM-TAY-MOC-12.md` gồm các mục nền còn đúng) | — |
| C3 | Duyệt / xếp lại các tự quyết mốc 11 (mục 6 dưới đây) | **Đã duyệt 24/11/2026** (bảng mục 6 giữ nguyên) | — |
| C4 | Cloudflare thật (Q8): dời, không chặn mốc 12 (theo T8 mốc 11 và SPEC §15) | **Đã chốt (người dùng giao Claude tự quyết): dời.** Mốc 12 nghiệm thu trên máy (Miniflare). Triển khai Thử, diễn tập khôi phục, kiểm giá làm khi có tài khoản; chưa chặn mốc nào trước mốc 14 | — |
| C5 | Duyệt kế hoạch này và các bổ sung `KIEN-TRUC.md` mục 12 (mục 3) | **Đã duyệt 24/11/2026** | — |

**Cổng đã mở (24/11/2026):** C1–C5 xong; chờ lệnh "code" cho đợt `0.12.1`. Rủi ro của C2: lỗi ở phần nền có thể phát hiện muộn ở đợt 8; giảm bằng hồi quy tự động mỗi đợt.

## 1. Hiện trạng: giữ, làm lại, thêm mới

**Giữ nguyên (nền mốc 11):** Worker `/api/v1`, D1 `sys` + Durable Object `SchoolDb` mỗi trường, `schoolDb()`, trình chạy di chuyển; đăng nhập người lớn, phiên, link mời; đồng bộ bài (gói `seq`, `CourseLock`, outbox, bản nháp K2); tài nguyên R2 theo băm; sao lưu / khôi phục; Đồng ý, `access_log`; nhập `.xlsx` / `.csv` (`rosterImport.ts`, `rosterRules.ts`); in thẻ; quét QR; ma trận cách ly sinh từ `ROUTES`.

**Làm lại:**
| Phần | Hiện tại (mốc 11) | Bản 3.0 |
|---|---|---|
| Vai trò | `sys_admin`, `school_admin`, `author`, `teacher`, `student` (`can.ts`) | Admin, Học vụ (cờ `is_academic`), Điều hành (`ops` theo trường), Giáo viên, Học sinh |
| Bài, giáo trình, mẫu trường, Storyline | Kho từng trường (`courses`, `curricula`, `templates scope=school`, `storylines`) | Thư viện chung + "Của tôi" ở `sys` |
| Lớp | `class_teachers` nhiều giáo viên; `students.class_id` | 1 chủ nhiệm `homeroom_id`; `student_classes`; nhánh `class_curricula`; lưu trữ |
| Vào lớp | Mã lớp cố định (`join_codes` theo lớp), PIN theo lớp | Mã của buổi, chỉ khi `live`; PIN chung toàn trường |
| Buổi | "Mở buổi" tối giản | Buổi tự sinh từ lịch + lộ trình; `planned → live → done` |
| Trang đầu giáo viên | Danh sách course / "Lớp của tôi" | Màn hình Hôm nay + lịch tuần |

**Thêm mới:** lịch lớp, khớp lesson theo nhánh, dạy thay có hạn, hồ sơ học sinh, điểm danh tự động khi vào buổi, luồng Trình duyệt / Duyệt / Đề nghị sửa, cây giáo trình có mốc giữa / cuối kỳ.

## 2. Mục tiêu con
- **N1.** Năm vai trò đúng bảng `KIEN-TRUC.md` 12.4 (gồm hai vai một người, dạy thay đóng sau 3 ngày, đổi chủ nhiệm mất quyền ngay).
- **N2.** Một thư viện chung + "Của tôi" + luồng duyệt; bài dùng được ở mọi trường.
- **N3.** Cây giáo trình chung, lesson là tham chiếu, có mốc giữa / cuối kỳ.
- **N4.** Lớp, hồ sơ học sinh, lịch, lộ trình nhiều nhánh, buổi tự sinh, buổi nghỉ thì bài sau dời.
- **N5.** Học sinh vào buổi bằng mã / QR của buổi, PIN chung trường, điểm danh tự ghi.
- **N6.** Màn hình Hôm nay và lịch tuần cho giáo viên dạy nhiều trường.
- **N7.** Dữ liệu mốc 11 chuyển sang mô hình mới không mất; cách ly trường giữ (trừ thư viện chung, giáo trình).

## 3. Chỗ hở của `KIEN-TRUC.md` mục 12 (đề nghị bổ sung, cần duyệt cùng kế hoạch)
- **B1. Take note và Mẫu của tôi** đang ở kho trường theo tài khoản; giáo viên một tài khoản dạy nhiều trường → chuyển sang `sys` theo tài khoản (`notes`, `templates` có `owner_id`). Mẫu của trường (`scope = school`) bỏ: chuyển về "Mẫu của tôi" của chủ mẫu; mẫu chung cho mọi trường là mẫu công ty (`company_templates`, Học vụ quản).
- **B2. Đọc tài nguyên R2 chéo trường:** hiện đường đọc tài nguyên kiểm theo trường (`assets` của kho trường). Bài thư viện chung dùng ở mọi trường → thêm bảng `sys.library_assets(item_id, hash)`; ai đọc được bài thì đọc được tài nguyên của bài. Tài nguyên "Của lớp" vẫn kiểm theo trường.
- **B3. Bài Storyline** (`storylines` ở kho trường) thành `library_items.kind = 'storyline'`; đường chiếu cô lập (`/sl/...`, sandbox) giữ, đổi khóa từ trường sang mục thư viện.
- **B4. Gói đồng bộ và khóa sửa** theo mục thư viện (`origin_id`), không theo trường: `course_packs` chuyển sang `sys`; `CourseLock` đặt tên theo `origin_id`. Gói cũ hơn bản chụp R2 gần nhất được xóa để `sys` không phình.
- **B5. Lịch lớp:** thêm bảng kho trường `class_schedules(id, class_id, weekday, start, minutes, branch_ids, mode, from_date, to_date)`. 12.2 chưa có chỗ lưu lịch.
- **B6. Buổi nghỉ:** `sessions.status` thêm `cancelled` (giữ dòng để biết lịch đã nghỉ, không tính vào lộ trình).
- **B7. Quyền thêm** của mốc 11 (`consent.status`, `students.read`, `students.pin`, `curriculum.edit`, `template.share`) ánh xạ sang 12.4: `consent.status` → Điều hành T (kèm bằng chứng), Giáo viên L, B (có / không); `students.*` → Điều hành T, Giáo viên L, B; `curriculum.edit` → Học vụ H; `template.share` bỏ (B1).

## 4. Việc **không** làm ở mốc 12
Khung trình chiếu, công cụ dạy (mốc 13); bảng điều khiển buổi trực tiếp, sửa điểm danh tay, chia nhóm (mốc 14); ghi chú học sinh có giao diện, nhận xét, báo cáo, cảnh báo sớm (mốc 15; mốc 12 chỉ tạo bảng); phụ đạo có giao diện (mốc 16; mốc 12 chỉ để `sessions.kind`, `session_students`); gửi email thật; đăng nhập Google; Cloudflare thật.

## 5. Câu hỏi cần chốt (đề xuất đứng đầu)
| # | Câu hỏi | Đề xuất | Cần trước |
|---|---|---|---|
| P1 | Ai được gắn cờ Học vụ khi chuyển dữ liệu | Không tự gắn; Admin gắn sau khi chuyển (màn Hệ thống). `school_admin` cũ → Điều hành trường đó | Đợt 1 |
| P2 | Dạng lịch lớp | Mẫu tuần lặp: thứ + giờ + số phút + nhánh mặc định + hình thức, từ ngày đến ngày; nhập tay hoặc Excel | Đợt 5 |
| P3 | Sinh buổi | Sinh hết khoảng ngày khi lưu lịch; đổi lịch thì sinh lại các buổi `planned` chưa có dữ liệu; buổi `done` / `live` không đụng | Đợt 5 |
| P4 | Bài "Của tôi" dùng cho lớp nào | Mọi buổi giáo viên đó được dạy (chủ nhiệm và dạy thay); giáo viên khác không thấy | Đợt 2 |
| P5 | Tài nguyên ngoài app (PDF, video, link, HTML) ở thư viện | Mốc 12 lưu mục (tệp R2 hoặc link) và mở bằng trình xem của trình duyệt; trình chiếu thống nhất 3 mức ở mốc 13 | Đợt 2 |
| P6 | QR trên thẻ học sinh | QR chứa trường + mã học sinh (không chứa PIN); vào buổi: nhập mã buổi hoặc quét QR trên màn giáo viên, rồi quét thẻ thay cho chọn tên | Đợt 6 |
| P7 | Bài đã Hoàn thành của mốc 11 | Thành `approved` trong thư viện chung (đã được trường dùng); bài nháp thành "Của tôi" của chủ bài | Đợt 8 |
| P8 | Chế độ "Dùng trên máy" | Giữ như mốc 11 (Q10); không có vai trò, không có thư viện chung | — |

## 6. Xếp lại tự quyết mốc 11 đang chờ duyệt (C3)
Đề nghị: **duyệt** các tự quyết thuộc phần nền; các tự quyết thuộc phần làm lại **không duyệt riêng, thay bằng mốc 12**.

| Đợt | Duyệt (nền) | Thay bằng mốc 12 |
|---|---|---|
| 0.11.1–0.11.4 (14) | 2, 3, 4, 5, 8, 9, 13, 14 | 1 (mã lớp → mã buổi, K13), 6 (quyền thêm → B7), 7 (in lại thẻ = PIN mới: xem lại vì PIN chung trường), 10 (buổi tối giản), 11 (quản trị trường → Điều hành), 12 (trùng tên theo lớp → theo trường) |
| 0.11.6 (10) | 1, 2, 4, 5, 6, 7, 8, 10 | 3 (quyền sửa bài theo trường → "Của tôi"), 9 (Mẫu, Take note → B1) |
| 0.11.8 (10) | 6, 7, 10 | 1, 2, 3, 4, 5, 8, 9 (Kho bài, giáo trình, mẫu, Storyline, note theo trường → thư viện chung, B1, B3) |
| 0.11.9 (14) | 1, 3, 4, 5, 6, 9, 10, 11, 12, 13, 14 | 2, 8 (giữ cách ghi; người xem đổi sang Điều hành), 7 (→ B7) |
| 0.11.10 (1) | dùng `:has()` cho màn học sinh | — |
| Q4–Q10, K1′ | Q5, Q7, Q8 (dời), Q9, Q10, K1′ | Q4, Q6 (thẻ in theo P6) |

## 7. Các đợt
Mỗi đợt một lệnh "code", phiên bản `0.12.<n>`. Thước đo chung: hồi quy đơn vị + máy chủ + trình duyệt xanh (gồm toàn bộ kiểm mốc 11 còn đúng với mô hình mới; kiểm mốc 11 về phần làm lại được **sửa theo mô hình mới**, ghi rõ ca nào đổi và vì sao); `tsc -b`, `eslint`, `prettier` sạch; chế độ "Dùng trên máy" vẫn chạy. Mỗi đợt có tệp di chuyển riêng (`sys/0002_*`, `sch/0004_*`, …) và phần chuyển dữ liệu của nó; đợt 8 diễn tập toàn bộ.

### Đợt 1 · `0.12.1` · Vai trò và bảng quyền bản 3.0 (N1)
- `can.ts`: vai trò `admin`, `academic` (cờ), `ops`, `teacher`, `student`; phạm vi H, T, L, B, M; bảng `PERMS` chép đúng 12.4 (gồm B7); bỏ `EXTRA` nếu không còn cần.
- `sys`: `users.is_academic`; `memberships.role` ∈ `ops`, `teacher`; chuyển `school_admin` → `ops`, `author` → `teacher`.
- Màn Hệ thống (Admin): tạo trường, gán Điều hành cho trường, bật / tắt Học vụ; một người giữ cả hai vai.
- Mọi đường `/api/v1` gọi `can()` theo bảng mới; đường chưa có trong bảng thì kiểm đỏ.

**Thước đo đạt:** kiểm máy chủ "bảng 12.4 ↔ `can()`" so từng ô; một người Học vụ + Điều hành có đủ quyền cả hai, không hơn; ma trận cách ly trường A/B theo 5 vai trò vẫn xanh; tài khoản `school_admin` cũ đăng nhập lại thành Điều hành.

### Đợt 2 · `0.12.2` · Thư viện chung, "Của tôi", luồng duyệt (N2)
- `sys`: `library_items`, `library_assets` (B2); `course_packs` chuyển sang `sys`, `CourseLock` theo `origin_id` (B4); `notes`, `templates` theo tài khoản ở `sys` (B1); Storyline là `kind` (B3).
- `ServerCourseStorage` đọc / ghi "Của tôi" ở `sys`; luồng **Trình duyệt → Duyệt / Đề nghị sửa (kèm ghi chú)**; Admin duyệt thay; bài `needs_fix` lớp vẫn dùng; duyệt bản sửa thì `rev` mới là bản dùng, buổi cũ giữ `rev`.
- Màn "Của tôi" (thay danh sách course khi đăng nhập), màn "Thư viện chung" (tìm theo tên / loại), hàng chờ duyệt của Học vụ.
- Mục ngoài app (PDF, video, audio, link, HTML) thêm được vào "Của tôi" (P5).
- **Tầng "Của lớp"** (SPEC §11.6): tải tệp riêng cho lớp (`assets scope = class`, kho trường), gắn vào buổi của lớp; chỉ giáo viên của lớp thấy; sản phẩm học sinh để mốc 14 trở đi.

**Thước đo đạt:** kiểm trình duyệt: giáo viên trường A soạn → Trình duyệt → Học vụ Đề nghị sửa → giáo viên sửa → Duyệt → giáo viên trường B thấy và mở được bài cùng tài nguyên (ảnh qua B2); bài `needs_fix` vẫn mở được bởi chủ bài; giáo viên khác không thấy "Của tôi" của người khác; Học vụ / Admin không đọc được dữ liệu học sinh (K4); Take note và Mẫu của tôi đi theo tài khoản khi đổi trường.

### Đợt 3 · `0.12.3` · Cây giáo trình chung (N3)
- `sys.curricula` theo 12.2; giáo trình → unit → lesson (`ref = origin_id`), kéo xếp, gỡ; đánh dấu mốc giữa kỳ / cuối kỳ sau một unit.
- Màn Giáo trình (Học vụ sửa; giáo viên, Điều hành xem); chỉ gắn được bài `approved`.

**Thước đo đạt:** kiểm: một bài nằm ở 2 lesson của 2 giáo trình mà chỉ một dòng `library_items`; giáo viên / Điều hành gọi đường sửa giáo trình bị 403; gỡ bài khỏi thư viện thì giáo trình báo lesson thiếu bài, không lỗi.

### Đợt 4 · `0.12.4` · Lớp và hồ sơ học sinh (N4)
- Kho trường: `students` bỏ `class_id`, thêm `parent_contact`, `profile`; `student_classes`; `classes.homeroom_id`, `status`; `class_curricula` (nhánh, mặc định); bỏ `class_teachers`.
- Màn Điều hành: hồ sơ học sinh (cơ bản, liên hệ phụ huynh, các lớp); nhập học sinh / giáo viên từ Excel (giữ `rosterImport`, bỏ cột lớp bắt buộc, trùng tên kiểm theo trường); PIN chung trường, đặt lại ≤ 2 bấm; lập lớp (chủ nhiệm, giáo trình, học sinh); đổi chủ nhiệm (mất quyền ngay); chuyển lớp; lưu trữ lớp (chỉ xem).
- In thẻ theo P6.

**Thước đo đạt:** kiểm trình duyệt: nhập 40 học sinh → 40 hồ sơ, PIN 4 số; một học sinh ở 2 lớp dùng một PIN; đổi chủ nhiệm → giáo viên cũ gọi API lớp bị 403 ngay; chuyển lớp giữ hồ sơ, dữ liệu buổi lớp cũ không đổi; lớp lưu trữ mọi ghi trả 403 / 409.

### Đợt 5 · `0.12.5` · Lịch, lộ trình, buổi tự sinh, dạy thay (N4, N1)
- `class_schedules` (B5); lưu lịch thì sinh buổi `planned` (P2, P3); mỗi buổi nhận nhánh mặc định; khớp lesson kế tiếp chưa dạy của từng nhánh; buổi `cancelled` (B6) thì bài sau dời; chủ nhiệm chỉnh lesson của buổi (ôn tập, kiểm tra, tự do).
- Nhập lịch lớp từ Excel (cột: lớp, thứ, giờ, số phút, nhánh, hình thức, từ ngày, đến ngày).
- Phân công dạy thay theo buổi (`substitute_id`); quyền B mở từ lúc phân công, đóng 3 ngày sau buổi dạy thay cuối (`edit_until`); chủ nhiệm sửa buổi đã dạy khi lớp còn mở.
- Buổi lưu `mode`, `meet_link`.
- **Khung bảng cho mốc 13–16** (chỉ tạo bảng và kiểm di chuyển, chưa có giao diện): `attendance` (đợt 6 dùng), `student_notes`, `homework_results`, `exam_scores`, `reports`, `remedial_nominations`, `remedial_results`; `sys.report_templates`, `comment_snippets`; `sessions.kind`, `is_exam`, `session_students`.

**Thước đo đạt:** các bảng khung đủ cột theo 12.2, di chuyển chạy lần hai không đổi; kiểm đơn vị + máy chủ: lớp 2 nhánh, lịch 2 buổi / tuần → 20 buổi đúng ngày, lesson đúng thứ tự mỗi nhánh; hủy buổi 3 → bài của buổi 3 dời sang buổi 4, các buổi sau dời theo, buổi `done` không đổi; dạy thay: quyền mở khi phân công, còn ở ngày +3, mất ở ngày +4 (đồng hồ giả); giáo viên không được phân không thấy buổi.

### Đợt 6 · `0.12.6` · Học sinh vào buổi (N5)
- `join_codes` theo buổi (mã 6 số + QR trên màn giáo viên), chỉ dùng khi `live`, hết khi `done`; bỏ mã lớp.
- `#/hoc`: mã buổi → chọn tên trong danh sách buổi (học sinh lớp hoặc `session_students`) hoặc quét thẻ (P6) → PIN chung trường; khóa sai 5 lần / 1 phút giữ.
- Giáo viên bắt đầu / kết thúc buổi một chạm từ Hôm nay (bảng điều khiển đầy đủ ở mốc 14).
- Vào buổi thì ghi `attendance` = `present`, `mode` theo hình thức buổi.

**Thước đo đạt:** kiểm trình duyệt: vào buổi < 30 giây (giữ chỉ tiêu mốc 11); mã buổi `planned` / `done` không vào được; học sinh không có tên trong buổi không vào được; học sinh trường khác không vào được; vào xong có dòng điểm danh; luật một chạm: bắt đầu / kết thúc ≤ 2 bấm.

### Đợt 7 · `0.12.7` · Màn hình Hôm nay và lịch tuần (N6)
- Trang đầu giáo viên khi đăng nhập: buổi hôm nay ở mọi trường, mọi lớp (chủ nhiệm, dạy thay), sắp theo giờ; buổi gần nhất ở đầu; lesson gợi ý; nút bắt đầu / mở buổi.
- Việc tồn bản đầu: bài bị Đề nghị sửa, buổi đã dạy chưa chốt (báo cáo, cảnh báo sớm thêm ở mốc 15).
- Lịch tuần; lối vào lớp chủ nhiệm, "Của tôi", Thư viện chung.
- Điều hành: trang đầu là lớp và lịch của trường mình; Học vụ: hàng chờ duyệt.

**Thước đo đạt:** kiểm trình duyệt: giáo viên dạy 2 trường thấy đủ buổi của cả hai trong một màn, kể cả buổi dạy thay; buổi dạy thay hết hạn không hiện; mỗi vai trò vào đúng trang đầu của mình.

### Đợt 8 · `0.12.8` · Chuyển dữ liệu mốc 11 và nghiệm thu (N7)
- Lệnh chuyển một lần, chạy lại được (12.6 + B1–B6): bài, giáo trình, mẫu, note, Storyline lên `sys`; vai trò; `class_teachers` → `homeroom_id` + dạy thay; `students.class_id` → `student_classes`; `sessions` cũ → `done`; mã lớp thôi dùng.
- Báo cáo đối chiếu số dòng trước / sau theo bảng; sao lưu trước khi chuyển.
- Cập nhật ma trận cách ly: ngoại lệ chỉ cho thư viện chung, giáo trình (và tài nguyên của chúng).
- Kiểm tay mốc 12 (`docs/KIEM-TAY-MOC-12.md`).

**Thước đo đạt:** chạy `npm run seed:server` (dữ liệu mốc 11) → chuyển → mọi số dòng khớp, mở lại 3 course mẫu trùng JSON chuẩn hóa; chạy lần hai không đổi gì; khôi phục bản sao lưu trước chuyển vẫn được; đủ các tiêu chí "Hoàn thành khi" của mốc 12.

### 7a. Đối chiếu 9 việc "Làm" của `KE-HOACH-DUNG.md` mốc 12
| # | Việc trong kế hoạch tổng | Đợt |
|---|---|---|
| 1 | Vai trò mới, bảng quyền, một người hai vai, một tài khoản nhiều trường | 1 |
| 2 | Thư viện chung, luồng Trình duyệt → Duyệt / Đề nghị sửa, bài lỗi vẫn dùng, bản sửa mọi lớp dùng, báo cáo cũ giữ bản | 2 |
| 3 | Ba tầng tài nguyên (chung, Của tôi, Của lớp), tham chiếu không chép | 2 (tầng), 3 (tham chiếu trong giáo trình) |
| 4 | Cây giáo trình do Học vụ quản, mốc giữa / cuối kỳ | 3 |
| 5 | Điều hành: hồ sơ học sinh, Excel, thẻ, lập lớp, dạy thay, đổi chủ nhiệm, lưu trữ lớp | 4 (hồ sơ, lớp, chủ nhiệm, lưu trữ, Excel), 5 (dạy thay, lịch Excel) |
| 6 | Lộ trình nhiều nhánh, buổi theo kế hoạch, buổi nghỉ thì dời, ba trạng thái | 5 |
| 7 | Vào buổi bằng mã / QR, PIN chung trường, chuyển lớp mang hồ sơ | 6 (vào buổi), 4 (PIN, chuyển lớp) |
| 8 | Màn hình Hôm nay, lịch tuần, việc tồn, lối vào | 7 |
| 9 | Khung dữ liệu và hàm chuyển từ lớp / giáo trình / buổi hiện có | 5 (bảng khung), 8 (chuyển dữ liệu) |

## 8. Ma trận tiêu chí ↔ đợt
| Tiêu chí "Hoàn thành khi" (`KE-HOACH-DUNG.md` mốc 12) | Đợt | Kiểm |
|---|---|---|
| Năm vai trò đúng bảng quyền, hai vai một người, dạy thay 3 ngày, đổi chủ nhiệm mất quyền ngay | 1, 4, 5 | Máy chủ (ma trận) |
| Trường A không thấy trường B, trừ thư viện chung và giáo trình | 1, 2, 8 | Máy chủ |
| Lập lớp, lịch, 20 buổi tự sinh theo 2 nhánh, buổi nghỉ thì dời đúng | 4, 5 | Đơn vị + máy chủ + trình duyệt |
| Bài đi hết Trình duyệt → Duyệt vào thư viện chung và gắn giáo trình | 2, 3 | Trình duyệt |
| Hôm nay đúng cho giáo viên 2 trường và buổi dạy thay | 7 | Trình duyệt |
| Dữ liệu mốc 11 chuyển sang không mất | 8 | Máy chủ + trình duyệt |

## 9. Rủi ro
| Rủi ro | Giảm thiểu |
|---|---|
| Chuyển bài sang `sys` làm D1 phình (gói đồng bộ) | B4: xóa gói cũ hơn bản chụp R2; nội dung bài ở R2 |
| Sửa vai trò làm vỡ nhiều kiểm mốc 11 | Đợt 1 sửa kiểm cùng lúc, ghi danh sách ca đổi; ma trận sinh từ `ROUTES` |
| Khớp lesson / dời buổi sai | Luật thuần trong `src/core/` có kiểm đơn vị đủ ca (nghỉ, thêm buổi, đổi lịch, bài tự do) |
| Mở ngoại lệ thư viện chung làm hở cách ly | Ngoại lệ chỉ ở đường thư viện / giáo trình, kiểm đối chứng mọi đường khác |
| Mốc dài (8 đợt) | Mỗi đợt có thước đo riêng; có thể dừng sau đợt 6 để thử nghiệm sớm |

## 10. Dữ liệu cá nhân
| Thu gì | Ai xem | Lưu bao lâu |
|---|---|---|
| Hồ sơ học sinh (tên, liên hệ phụ huynh, lớp) | Điều hành trường; giáo viên L, B | Tới khi rời trường + 1 năm |
| Điểm danh | Điều hành; giáo viên L, B | Như hồ sơ |
| Bài "Của tôi" | Chủ bài; Học vụ khi trình duyệt | Tới khi chủ bài xóa |
| Lịch, phân công | Điều hành; giáo viên liên quan | Tới khi lớp lưu trữ + 1 năm |

## 11. Tự quyết đề nghị
- **T1.** Kiểm mốc 11 về phần làm lại được sửa theo mô hình mới, không giữ song song hai mô hình. Lý do: một nguồn sự thật.
- **T2.** Không có màn "Kho bài theo trường" sau mốc 12; "Kho bài" = Thư viện chung + "Của tôi".
- **T3.** Đợt 6 chỉ có bắt đầu / kết thúc buổi; học sinh vào rồi vẫn thấy "Em đã vào buổi" tới mốc 13–14.
- **T4.** Lệnh chuyển dữ liệu chạy tự động khi `SchoolDb` / `sys` khởi động ở bản mới (như trình chạy di chuyển), có cờ đã chuyển.
