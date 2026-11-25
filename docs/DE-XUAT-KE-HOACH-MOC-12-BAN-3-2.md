# Đề xuất kế hoạch mốc 12 · giai đoạn bản 3.2 (các đợt `0.12.22` trở đi)

> Bản 2 (phiên 48, 25/11/2026). **Đã duyệt kế hoạch và Q1–Q11; bản 2 bổ sung sau khi đối chiếu từng mục của `DE-NGHI-SUA-DAC-TA-3-2.md` (mục 11), các phần thêm đã duyệt.** Chưa code. Căn cứ: `SPEC.md` bản 3.2, `KE-HOACH-DUNG.md` mốc 12–14 (đã sửa 25/11/2026), `DE-NGHI-SUA-DAC-TA-3-2.md`, bản phác 23 màn (https://claude.ai/artifact/MG5ubEnTPUc9AwXk7ekwQP). Tiếp nối `DE-XUAT-KE-HOACH-MOC-12.md` (8 đợt `0.12.1`–`0.12.8`) và `DE-XUAT-SUA-UX-BON-VAI.md` (S0–S5, tới `0.12.21`).

**Bối cảnh:** mốc 12 đã code tới `0.12.21` theo mô hình 3.0/3.1 nhưng chưa duyệt. Mô hình 3.2 đổi nhiều chỗ đã code, nên làm tiếp bằng **9 đợt sửa** (`0.12.22`–`0.12.30`), rồi kiểm tay một lần cho cả mốc (quyết định của người dùng 25/11/2026). Kế hoạch này chỉ mô tả phần **khác** so với mã hiện có.

**Điều chưa kiểm:** tôi đối chiếu qua tên bảng, tên tệp và `KIEN-TRUC.md` mục 12, chưa đọc từng hàm. Đầu mỗi đợt, bước 0 là đọc mã liên quan và sửa mục "Hiện trạng" của đợt nếu lệch.

## 0. Điều kiện bắt đầu
| # | Điều kiện | Trạng thái |
|---|---|---|
| C1 | Duyệt kế hoạch này | Đã duyệt 25/11/2026 (bản 2) |
| C2 | Bộ test `0.12.21` xanh làm mốc so (đơn vị 794, máy chủ 120, e2e 701) | Đã xanh ở phiên 47 |
| C3 | Duyệt đề nghị bổ sung `KIEN-TRUC.md` mục 12 (mục 3 dưới) | Đã duyệt, đã ghi `KIEN-TRUC.md` 12.8 |
| C4 | Duyệt các câu hỏi mục 5 | Đã duyệt Q1–Q11 theo đề xuất |

## 1. Hiện trạng và khác biệt (đối chiếu với 3.2)
| Chủ đề | Đã có (3.0/3.1, `0.12.21`) | Cần đổi theo 3.2 | Đợt |
|---|---|---|---|
| Tên vai, quyền Vận hành | "Điều hành" trong giao diện, thông báo, test; Vận hành chỉ **mời** giáo viên (`people.manage`); hộp chọn trường; chưa có "Cũng là giáo viên" | "Vận hành" (khóa `ops` giữ); Vận hành tạo, sửa, ngừng, xóa giáo viên (đã có buổi thì chỉ ngừng); ô "Cũng là giáo viên"; ẩn chọn trường | 1 |
| Chế độ hiển thị | Bài `draft / pending / approved / needs_fix`; chưa có 3 chế độ | Riêng tư / Theo giáo trình / Công khai; 3 quyết định duyệt; "Đang dùng ở" | 2 |
| Giáo trình | giáo trình → unit → lesson (`sys/0004_curricula`), lesson một mục, số buổi mỗi lesson | thêm tầng Level, set tài nguyên là con trỏ, mã lesson, định mức buổi theo Unit, bỏ số buổi lesson | 3 |
| Xếp lớp | `student_classes` có; gán ở cả Học sinh và Lớp | chỉ ở mục Học sinh; bảng + ngăn phải + bảng phụ; ngày hiệu lực; trạng thái từng lớp; đăng ký chuyển lớp; không xóa | 4 |
| Lộ trình | khớp lesson kế tiếp theo nhánh, buổi nghỉ thì dời | tiến độ theo lesson xong / dạy dở; lịch theo giai đoạn; trang lớp "Cần biết trước khi dạy" | 5 |
| Chuẩn bị buổi | `session_items`, `session_prep`, `student_works` (S1); nhóm cũ | 3 nhóm, Thu / Mở, 3 hộp chọn, nhiều sản phẩm mỗi em, tài nguyên theo buổi, chế độ buổi | 6 |
| Sau buổi, vào buổi | điểm danh có phép / không phép; mã buổi + PIN; mã cấp khi bắt đầu; PIN học sinh tạo / đặt lại, in thẻ đăng nhập (`PrintCards`, `OpsSchool`, `SchoolPeople`, `StudentProfile`, `LearnApp`) | 3 biểu tượng, bỏ có phép; báo cáo 3 nhóm; mã chỉ cấp khi chọn Live; **bỏ PIN khắp nơi** (cả thẻ đăng nhập) | 7 |
| Dữ liệu | di chuyển `sch/0008`, `sys/0007` | di chuyển lên 3.2 (đợt 8); dựng lại demo, kiểm tay, nghiệm thu (đợt 9) | 8, 9 |

## 2. Mục tiêu con
- **R1.** Vai Vận hành đúng tên khắp app; Vận hành quản tài khoản giáo viên; ô "Cũng là giáo viên"; ẩn chọn trường.
- **R2.** Ba chế độ hiển thị và luồng duyệt 3 quyết định.
- **R3.** Kho giáo trình riêng: Level, set con trỏ, mã lesson, định mức Unit.
- **R4.** Xếp lớp chỉ ở mục Học sinh, nhiều lớp, ngày hiệu lực, không xóa.
- **R5.** Lịch theo giai đoạn, tiến độ theo lesson, trang lớp.
- **R6.** Chuẩn bị buổi 3 nhóm với đủ hộp chọn.
- **R7.** Sau buổi 3 biểu tượng; mã vào buổi chỉ khi Live; bỏ PIN.
- **R8.** Dữ liệu cũ chuyển sang 3.2 không mất.
- **R9.** Bộ dữ liệu demo dựng lại theo 3.2; viết lại tệp kiểm tay; nghiệm thu mốc.

## 3. Bổ sung `KIEN-TRUC.md` mục 12 (đã duyệt, ghi ở 12.8)
- **D1. Chế độ hiển thị:** `library_items.visibility` ∈ `private`, `curriculum`, `public`; `library_items.pending_public` (đang chờ Học vụ). Bỏ cách suy ra từ `status`; `status` chỉ còn `draft / approved / needs_fix` của luồng duyệt.
- **D2. Giáo trình:** `curricula.levels`; lesson có `code` (OW-1-1-3), `set` = danh sách `{ref_item_id | own_asset_id, kind: 'pointer' | 'own'}`; bỏ `lesson.sessions`; `units.quota` (4–8, tham khảo).
- **D3. Xếp lớp:** `student_classes(student_id, class_id, status, from_date, to_date, note)`, `status` ∈ `active`, `paused`, `stopped`; bảng `class_transfers(id, student_id, from_class, to_class, effective_date, requested_by, approved_by, status)`; `students.status` ∈ `active`, `stopped`; **không có đường xóa học sinh** (ghi vào bảng quyền: `student.delete` không tồn tại).
- **D4. Danh sách học sinh của buổi:** hàm thuần `rosterAt(classId, date)` dùng chung điểm danh, báo cáo, Hôm nay; không đọc `students.class_id`.
- **D5. Lịch theo giai đoạn:** `class_schedules.phase` (thứ tự giai đoạn) cùng `from_date`, `to_date`; đổi mẫu chỉ sinh lại buổi `planned` chưa có dữ liệu.
- **D6. Tiến độ:** `session_lessons(session_id, lesson_ref, role: 'main' | 'extra' | 'reopen', done)`; lesson `dạy dở` = có buổi `done` mà `done = false`; hệ thống gợi ý theo bảng này.
- **D7. Nội dung buổi:** `session_items.group` ∈ `curriculum`, `library`, `student`; `student_works` nhiều dòng mỗi em mỗi buổi; tài nguyên tự thêm gắn `session_id`.
- **D8. Chế độ buổi:** `sessions.live_mode` (tách khỏi `sessions.mode` đã dùng cho hình thức tại lớp / từ xa) ∈ `present`, `live_course`, `live_quiz` (mặc định `present`); `join_codes` chỉ cấp khi `live_mode ≠ present`.
- **D10. Quyền Vận hành với giáo viên:** `people.manage` đổi nhãn thành "Tạo, sửa, ngừng, xóa giáo viên; quản hồ sơ học sinh"; đường `POST/PATCH /schools/:sid/teachers`, `POST …/teachers/:id/stop`, `DELETE …/teachers/:id` (từ chối khi đã có buổi dạy); `memberships` cho phép một người vừa `ops` / `academic` vừa `teacher` ("Cũng là giáo viên").
- **D11. Bỏ PIN học sinh:** ngừng cấp, đặt lại, kiểm PIN; xóa giá trị `pin_hash` khi chuyển dữ liệu (cột giữ tới khi dọn bảng); bỏ trang "In thẻ đăng nhập"; vào buổi Live chỉ bằng mã buổi + chọn tên.
- **D9. Điểm danh:** `attendance.state` ∈ `present`, `late`, `absent`; bỏ `excused`, `unexcused`; ghi `note` chữ khi cần.

## 4. Việc không làm trong giai đoạn này
Màn đang dạy, thêm nhanh khi đang dạy, gamification, danh sách công cụ trình chiếu (mốc 13); Live Course, Live Quiz, phòng chờ, màn học sinh (mốc 14); báo cáo theo mẫu, cảnh báo sớm (mốc 15); phụ đạo có giao diện (mốc 16; chỉ sửa nhãn ba nhóm khi tới mốc đó).

## 5. Câu hỏi cần chốt (đề xuất đứng đầu)
| # | Câu hỏi | Đề xuất | Cần trước |
|---|---|---|---|
| Q1 | Khóa nội bộ `ops` có đổi thành `vanhanh` không | Không; chỉ đổi nhãn (tránh di chuyển và vỡ test) | Đợt 1 |
| Q2 | Bài `approved` của 3.0 sang chế độ nào | `curriculum` nếu đang nằm trong một lesson của giáo trình, còn lại `public` (vì đã được Học vụ duyệt vào thư viện chung) | Đợt 2 |
| Q3 | Bài "Của tôi" 3.0 đã chờ duyệt | thành `private` với `pending_public = true` | Đợt 2 |
| Q4 | Lesson cũ có số buổi > 1 | Gộp thành định mức của Unit (tổng), bỏ số buổi lesson | Đợt 3 |
| Q5 | Lesson cũ một mục | Thành set một con trỏ, lesson có bài chính | Đợt 3 |
| Q6 | `students.class_id` còn dùng ở đâu | Mã còn đọc thì đổi sang `rosterAt`; kiểm bằng `grep` đầu đợt 4 | Đợt 4 |
| Q7 | Ai duyệt chuyển lớp | Vận hành khác người đăng ký; cùng người thì hiệu lực ngay (đã chốt 25/11) | Đợt 4 |
| Q8 | Đồng bộ "xong lesson" cho buổi cũ | Buổi `done` cũ coi lesson chính là `done = true` | Đợt 5 |
| Q9 | Buổi đang `live` lúc chuyển dữ liệu | Giữ nguyên, chế độ `live_course` | Đợt 8 |
| Q10 | Bộ demo 3.2 có giữ 6 bước cộng dồn như cũ không | Giữ 6 bước (số bước, nút, lệnh `npm run demo` không đổi), làm giàu nội dung từng bước theo bảng đợt 9 | Đợt 9 |
| Q11 | Demo có giữ tài khoản và mật khẩu cũ không | Giữ mật khẩu `matkhau123`; đổi `dieuhanh@` thành `vanhanh@`; bỏ cột PIN học sinh | Đợt 9 |

## 6. Các đợt
Mỗi đợt một lệnh "code", phiên bản `0.12.<n>`. **Thước đo chung:** hồi quy đơn vị + máy chủ + trình duyệt xanh (kiểm cũ sửa theo mô hình 3.2, ghi rõ ca nào đổi và vì sao); `tsc -b`, `eslint`, `prettier` sạch; chế độ "Dùng trên máy" vẫn chạy; mỗi đợt có tệp di chuyển riêng (`sys/0008_*`, `sch/0009_*`, …) và phần chuyển dữ liệu; **không chạy test trước lệnh "chạy test"**, và **không kiểm tay riêng từng đợt** (kiểm tay một lần ở đợt 8).

### Đợt 1 · `0.12.22` · Tên vai và quyền Vận hành (R1)
- Vận hành **tạo, sửa, ngừng, xóa** tài khoản giáo viên ở màn Giáo viên (D10): bảng có cột lớp chủ nhiệm, dạy thay, trạng thái ("Chờ nhận lời mời" khi chưa nhận); xóa luôn hỏi xác nhận; giáo viên đã có buổi dạy thì chỉ có "Ngừng". Admin vẫn tạo được.
- Tài khoản Quản lý có ô **"Cũng là giáo viên"** (Admin bật): có thêm màn Hôm nay và lớp chủ nhiệm. Một Quản lý giữ được Học vụ, Vận hành hoặc cả hai (đã có, kiểm lại).
- **Ẩn chọn trường** khi tài khoản chỉ thuộc một trường; giữ cấu trúc nhiều trường trong dữ liệu.
- Đổi chữ "Điều hành" thành "Vận hành" ở giao diện, thông báo, nhật ký truy cập, thẻ demo, chữ trong test; giữ khóa `ops` (Q1). Cập nhật `accessLogText`, `RehearsalGuide`, `DemoPanel`.
- **Hiện trạng cần xác nhận:** các tệp `src/app/*Ops*`, `dieuhanh.ts` (tên tệp `dieuhanh` giữ, ghi chú Q1).

**Thước đo đạt:** `grep -rn "Điều hành" src server e2e` chỉ còn trong chú thích lịch sử; mọi ca kiểm theo nhãn đã đổi vẫn xanh; kiểm quyền: Vận hành tạo / sửa / ngừng / xóa giáo viên chưa có buổi, xóa giáo viên đã có buổi bị từ chối, giáo viên và Học vụ gọi các đường này bị 403; Quản lý bật "Cũng là giáo viên" thấy Hôm nay; tài khoản một trường không thấy chọn trường.

### Đợt 2 · `0.12.23` · Chế độ hiển thị và duyệt (R2)
- `sys/0008`: `visibility`, `pending_public` (D1); chuyển dữ liệu theo Q2, Q3.
- Màn Thư viện: hai tab Hệ thống / Của tôi; nhãn chế độ và "Chờ duyệt" trên thẻ; lọc theo loại; số lesson đang dùng.
- Màn chi tiết tài nguyên: chọn 1 trong 3 chế độ; nút "Trình duyệt công khai"; "Đang dùng ở" (lesson, buổi) là con trỏ; khung riêng của Học vụ.
- Màn Duyệt bài: ba quyết định (Duyệt hiện Công khai; Duyệt chỉ Theo giáo trình; Đề nghị sửa, ghi chú bắt buộc); hàng chờ chung; bản sửa của bài Công khai vào hàng chờ.
- Quyền thấy theo chế độ: `private` chỉ chủ bài (và lớp họ dạy), `curriculum` lớp được gán giáo trình chứa bài, `public` mọi giáo viên. Học vụ đổi chế độ bất kỳ bài nào.
- Thư viện chứa mọi loại tài nguyên (bài giảng, PDF, audio, video, link); **hiện trạng cần xác nhận** loại nào đã có, loại thiếu thì thêm mục kiểu tệp / link.
- Bản sửa của bài đã duyệt được duyệt thì mọi nơi trỏ tới dùng bản mới nhất; báo cáo cũ giữ bản đã dùng. Admin duyệt thay được.
- Đưa bài `private` của giáo viên vào lesson (Học vụ) thì thành `curriculum`, chủ bài vẫn là giáo viên, bản trong giáo trình chỉ Học vụ sửa.

**Thước đo đạt:** kiểm máy chủ ma trận (chế độ × vai trò × có/không gán giáo trình) 100% ô đúng; kiểm trình duyệt: bài `private` → Trình duyệt → Học vụ chọn từng quyết định (3 ca) → giáo viên trường B thấy / không thấy đúng; lớp không được gán giáo trình không thấy bài `curriculum`; "Đang dùng ở" liệt kê đúng 2 lesson khi một bài nằm ở 2 lesson.

### Đợt 3 · `0.12.24` · Kho giáo trình riêng (R3)
- `sys/0009`: D2; chuyển dữ liệu theo Q4, Q5.
- Màn Kho giáo trình (Học vụ): cây Giáo trình › Level › Unit › Lesson; lesson có mã; set với mục "Trỏ tới thư viện" / "Riêng của giáo trình"; thêm vào set bằng từ thư viện, tải lên, gắn link; định mức buổi của Unit (4–8); danh sách lớp đang dùng giáo trình kèm unit và buổi hiện tại.
- Bài giảng chính của lesson đứng đầu set và mở đầu tiên khi dạy; set không chia sẵn "Phần 1 / Phần 2"; giữ mốc giữa kỳ, cuối kỳ đã có.
- Vận hành gán một hoặc nhiều giáo trình cho lớp (đã có `class_curricula`, kiểm lại); mặc định chỉ lớp được gán mới thấy giáo trình.
- Học vụ "Đưa ra thư viện" một tài nguyên của giáo trình: chỉ thêm con trỏ.
- Sửa một tài nguyên trỏ ở 2 set thì cả hai dùng bản mới.

**Thước đo đạt:** kiểm: cây 4 tầng tạo / kéo xếp / gỡ; một tài nguyên ở 2 set chỉ một dòng lưu; giáo viên và Vận hành gọi đường sửa giáo trình bị 403; gỡ bài khỏi thư viện thì set báo mục thiếu, không lỗi; mã lesson duy nhất trong giáo trình; không còn trường `lesson.sessions` trong dữ liệu mới.

### Đợt 4 · `0.12.25` · Xếp lớp ở mục Học sinh (R4)
- `sch/0009`: D3; chuyển `student_classes` cũ: mọi dòng `active`, `from_date` = ngày gán; không xóa dòng nào.
- Màn Học sinh: bảng (tên, các lớp dạng chip, trạng thái, 4 nút ở mỗi hàng), tick nhiều em, thanh thao tác hàng loạt, bộ lọc "Chưa có lớp"; bấm tên mở ngăn chi tiết bên phải (phụ huynh, các lớp kèm Chuyển / Bảo lưu riêng, yêu cầu chờ duyệt, lịch sử xếp lớp, ghi chú giáo viên chỉ xem, portfolio).
- **Gán lớp** và **Chuyển lớp** mở bảng phụ hai bảng (trái học sinh cần gán, phải danh sách lớp đích, em mới tự thêm kèm nhãn "+ Mới"); ô chọn lớp và ngày hiệu lực; **Bảo lưu** và **Ngừng học** chọn một lớp hoặc tất cả, ngày, lý do (Ngừng học có xác nhận; Bảo lưu để trống ngày quay lại được); bảng phụ Chuyển lớp: bên lớp cũ em bị gạch kèm nhãn "Chuyển đi", bên lớp mới nhãn "+ Mới từ <ngày>"; gán thêm lớp không làm mất lớp khác; ngăn chi tiết có nút "Nhập từ file", "Sửa hồ sơ", "Ngừng học tất cả các lớp".
- Chuyển lớp tạo `class_transfers`; duyệt theo Q7; hiệu lực theo ngày.
- Trang Lớp: danh sách học sinh chỉ xem (có bảo lưu và em chờ chuyển vào), nút "+ Thêm học sinh" mở danh sách tick (ghi qua cùng đường với màn Học sinh). Gỡ mọi đường gán / chuyển cũ ở trang Lớp.
- `rosterAt(classId, date)` (D4) thay mọi chỗ đọc `students.class_id` (Q6).
- Bỏ đường xóa học sinh ở API và giao diện; "Ngừng học tất cả" đặt `students.status = stopped`.

**Thước đo đạt:** kiểm trình duyệt: gán 2 em vào lớp qua bảng phụ, em hiện ngay bên phải; một em gán 2 lớp; chuyển lớp hiệu lực 20/05: buổi 19/05 vẫn có em ở lớp cũ, buổi 21/05 có ở lớp mới (đồng hồ giả); bảo lưu lớp A không ảnh hưởng lớp B; không còn đường xóa học sinh (gọi API trả 404 / 405, giao diện không có nút); `grep` không còn đọc `students.class_id`; kiểm số bấm: gán 1 em vào 1 lớp ≤ 4 bấm, gán 8 em ≤ 6 bấm.

### Đợt 5 · `0.12.26` · Lịch giai đoạn, tiến độ theo lesson, trang lớp (R5)
- `sch/0010`: D5, D6; chuyển dữ liệu theo Q8.
- Lập lớp: lịch nhiều giai đoạn (mỗi giai đoạn một mẫu tuần, nhánh mặc định cho từng buổi); thêm giai đoạn; đổi mẫu giữa khóa không đụng buổi đã dạy; ghi đếm "Unit 1 · buổi 3/6" theo định mức (vượt thì đổi màu, không chặn).
- Tiến độ theo lesson: gợi ý lesson kế tiếp chưa xong theo nhánh; ghi tài nguyên đã chiếu; ô "Đã dạy xong lesson chính" (đợt 6 hiện trên màn chuẩn bị, đợt 7 ở màn Sau buổi); không tick thì "dạy dở", buổi sau gợi ý tiếp và phần chưa chiếu xếp đầu; buổi nghỉ không tạo buổi, bài không dời; hết lesson của Unit thì gợi ý "Sang Unit tiếp" để giáo viên xác nhận; lớp nhanh thêm lesson kế tiếp vào cùng buổi; buổi ôn tập mở lại lesson cũ.
- Lịch lớp có nút **Dời buổi** và **Phân công dạy thay**; mỗi giai đoạn ghi buổi thuộc giáo trình (nhánh) nào.
- Trang lớp: khung "Cần biết trước khi dạy" (2–3 buổi gần nhất; thẻ "Còn dang dở"; chỉ tóm điều cần hành động; "Xem thêm"); danh sách buổi (mặc định buổi gần nhất chưa dạy, nút "Chuẩn bị buổi này").
- Hàm thuần `nextLessons(classId, branch)` trong `src/core/` có kiểm đơn vị đủ ca.

**Thước đo đạt:** kiểm đơn vị: lớp 2 nhánh, 2 giai đoạn (1 rồi 2 buổi/tuần) sinh đúng buổi theo ngày; đổi mẫu không mất buổi `done`; hai buổi liên tiếp, buổi 1 không tick xong thì buổi 2 gợi ý lại đúng lesson và đưa phần chưa chiếu lên đầu; buổi hủy không dời bài; vượt định mức đổi màu nhưng vẫn tạo được buổi; kiểm trình duyệt: trang lớp hiện đúng thẻ và cảnh báo "vắng 2 buổi liên tiếp" với dữ liệu mẫu.

### Đợt 6 · `0.12.27` · Chuẩn bị buổi ba nhóm (R6)
- `sch/0011`: D7, D8; chuyển `session_items` cũ sang nhóm theo nguồn (Q: lesson chính → `curriculum`, thư viện → `library`, sản phẩm → `student`).
- Màn buổi: **Phần 1** (ngày giờ, hình thức, giáo viên, chế độ buổi lưu lựa chọn, dải nhắc từ buổi trước) và **Phần 2** (ba nhóm, mỗi nhóm "+ Nội dung" cùng hàng tiêu đề, trừ Sản phẩm học sinh chỉ có "+ Thêm" ở từng hàng); lesson có set có Thu gọn / Mở rộng với mục con tụt vào; lesson đứng một mình không có nút; kéo ⋮⋮ đổi thứ tự trong nhóm; cột phải: tiến độ Unit, ô "Đã dạy xong lesson chính", ghi chú chuẩn bị.
- Ba hộp chọn: **Giáo trình** (chọn giáo trình đã gán cho lớp, lesson, tick từng mục trong set, nhãn chưa chiếu / đã chiếu ở buổi X; không tải lên); **Thư viện** (tab Hệ thống / Của tôi, tìm, lọc loại, tải lên và dán link lưu vào Của tôi Riêng tư rồi thêm vào buổi); **Sản phẩm học sinh** (chọn em, tab Dán link / Tải lên, tên hiển thị, nhiều sản phẩm mỗi em).
- Nhãn "Lesson chính" / "Mở lại" chỉ còn là nhãn trên lesson; hộp Giáo trình có thêm nhãn "để buổi sau"; ghi chú chuẩn bị chỉ giáo viên thấy, buổi sau và người dạy thay đọc được; thứ tự kéo thả là thứ tự chiếu (mốc 13 dùng).
- Thêm vào buổi chỉ thêm con trỏ; tài nguyên tự thêm gắn theo buổi.

**Thước đo đạt:** kiểm trình duyệt: thêm từ cả 3 nhóm vào một buổi; tải lên ở hộp Thư viện thành tài nguyên Của tôi Riêng tư và có trong buổi; lesson có set Thu / Mở, lesson một mục không có nút; thứ tự kéo thả giữ sau tải lại; một em có 2 sản phẩm; phần set chưa tick vẫn còn cho buổi sau; không thể tải lên ở nhóm Giáo trình; chọn chế độ Live Quiz thì lưu vào buổi (chưa chạy Live).

### Đợt 7 · `0.12.28` · Sau buổi, điểm danh, mã vào buổi (R7)
- `sch/0012`: D9; chuyển `excused` / `unexcused` thành `absent` kèm `note` giữ lý do cũ.
- Màn Sau buổi: điểm danh ba biểu tượng (Có mặt xanh #1F6B44, Muộn cam #F29A1F, Vắng vòng rỗng viền xám gạch chéo đỏ), chú giải; bài về nhà; nhận xét; "Bài đã dạy" theo 3 nhóm (số mục đã chiếu, số bài đã chữa) và Hoạt động; ô "Đã dạy xong lesson chính"; nhận xét chung của buổi; Lưu nháp và Chốt buổi; sao chép từng em hoặc chia sẻ ảnh gửi phụ huynh. Portfolio ở hồ sơ học sinh hiện sản phẩm theo buổi, nhận xét, điểm (sao thêm ở mốc 13).
- Mã vào buổi chỉ cấp khi `live_mode ≠ present` (D8); buổi `present` không phát sinh mã, "Bắt đầu buổi" không hiện QR; **bỏ PIN** ở lối vào buổi hiện có (chọn tên trong danh sách lớp); Live Quiz trên máy dùng chung không tự tick (giữ hành vi cũ chỉ cho Live Course tự tick). Cơ chế vào buổi hiện có giữ làm Live đơn giản tới mốc 14.
- **Bỏ PIN khắp nơi** (D11): bỏ tạo / đặt lại PIN ở màn Học sinh và hồ sơ, bỏ trang "In thẻ đăng nhập", bỏ đăng nhập học sinh bằng PIN ngoài buổi Live; chuyển dữ liệu xóa `pin_hash`. **Hiện trạng cần xác nhận** ở bước 0: mọi chỗ dùng PIN (`PrintCards`, `OpsSchool`, `SchoolPeople`, `StudentProfile`, `LearnApp`, `server/src/v1/api.ts`, `rosterRules`).
- Màn Hôm nay: cập nhật nhãn và gợi ý lesson theo `nextLessons`.

**Thước đo đạt:** kiểm trình duyệt: bấm từng biểu tượng ghi đúng và sửa lại được; buổi `present` bắt đầu không có mã, không có QR; buổi `live_course` có mã, học sinh vào bằng mã + chọn tên, không hỏi PIN, tự có mặt; `live_quiz` vào không tự tick; không còn `excused` / `unexcused` trong dữ liệu và giao diện; báo cáo hiện đúng 3 nhóm; `grep -rn "PIN" src server/src` chỉ còn chú thích lịch sử, không còn trang in thẻ.

### Đợt 8 · `0.12.29` · Chuyển dữ liệu (R8)
- Lệnh chuyển gom từ `0.12.21` lên 3.2 (D1–D9), chạy lại được, có cờ đã chuyển, báo cáo đối chiếu số dòng trước / sau; sao lưu trước khi chuyển.
- Chuyển dữ liệu mẫu và dữ liệu demo cũ làm bài thử; mọi bảng mới có dữ liệu hợp lệ.

**Thước đo đạt:** chuyển dữ liệu mẫu `0.12.21` → 3.2 khớp số dòng; chạy lần hai không đổi gì; khôi phục bản sao lưu trước chuyển vẫn được; bộ kiểm đầy đủ xanh.

### Đợt 9 · `0.12.30` · Bộ dữ liệu demo 3.2, kiểm tay, nghiệm thu (R9)
Dựng lại toàn bộ bộ demo (`server/src/v1/demo.ts`, `src/app/DemoPanel.tsx`, `server/test/m12-demo.test.ts`, `docs/DEMO.md`, thẻ "Hướng dẫn diễn tập" `RehearsalGuide`) để mỗi tình huống của 3.2 có sẵn dữ liệu cho người dùng kiểm tay. Giữ 6 bước cộng dồn, nút "Nạp dữ liệu Demo tổng", lệnh `npm run demo`, mật khẩu chung `matkhau123` (Q10, Q11). Mỗi lần nạp vẫn xóa demo cũ (tài khoản `@demo.local`, trường `demo-hoasen`) rồi dựng lại, không đụng dữ liệu `seed:server`.

| Bước | Nội dung demo 3.2 | Tình huống kiểm |
|---|---|---|
| 1. Tổ chức mới lập | Chỉ Admin | như cũ |
| 2. Có trường và người | Trường Hoa Sen; Học vụ (`hocvu@`), **Vận hành** (`vanhanh@`, thay `dieuhanh@`), **Quản lý kiêm hai vai** (`quanly@`, Học vụ + Vận hành, bật "Cũng là giáo viên"), 4 giáo viên (`gv.lan@`, `gv.minh@`, `gv.hoa@`, `gv.nam@`), 1 giáo viên **chờ nhận lời mời** | nhãn "Vận hành"; Vận hành tạo / ngừng giáo viên, không chấm bài, không đụng giáo trình; một người hai vai; không có chọn trường |
| 3. Có khối, lớp, học sinh | Khối 3, Khối 4; lớp 3A (cô Lan), 3B (thầy Minh), 4A (cô Hoa), **CLB Nói** (cô Hoa, lớp phụ); 24 học sinh ở 3A, 3B, 4A **không PIN**; nhóm tình huống: 1 em học **hai lớp** (3A và CLB Nói); 1 em **chuyển 3B → 3A có ngày hiệu lực ở tương lai** (đã duyệt); 1 em chuyển lớp **chờ duyệt** (người đăng ký khác người duyệt); 1 em **bảo lưu** ở một lớp, 1 em **ngừng học** (còn hồ sơ, không xóa) | mục Học sinh: bảng, ngăn phải, bảng phụ hai bảng; `rosterAt` theo ngày; không có nút xóa học sinh |
| 4. Bài giảng, giáo trình, lịch | **Kho giáo trình riêng:** 2 giáo trình (Starters, Movers) dạng Level › Unit › Lesson, mã lesson kiểu `OW-1-1-3`; Unit có **định mức buổi** (4, 5, 6, 8); lesson có **bài chính + set con trỏ** (một tài nguyên dùng chung hai set để thử "sửa một chỗ, nơi nào cũng đổi"), một lesson đứng riêng; **Thư viện:** đủ ba chế độ (Riêng tư của thầy Minh; Theo giáo trình; Công khai), 1 bài **chờ duyệt Công khai**, 1 bài bị **trả sửa**; **Lịch theo giai đoạn** cho 3A (hai giai đoạn, đổi thứ trong tuần) và 4A (có tuần nghỉ) | duyệt Công khai 3 quyết định; tab Hệ thống / Của tôi; trang lớp "Cần biết trước khi dạy" |
| 5. Đã dạy, có kết quả | 3A: 5 buổi, trong đó 1 lesson **dạy dở** (chưa tick "Đã dạy xong lesson chính") nên buổi kế gợi ý tiếp tục; 3B: 4 buổi, đủ **ba trạng thái điểm danh** (có mặt, muộn, vắng); 4A: 3 buổi, 1 buổi **chế độ `live_course`** và 1 buổi **`live_quiz`**, còn lại `present`; **Sản phẩm học sinh**: vài em có nhiều sản phẩm trong một buổi; **tài nguyên thêm theo buổi** và một mục **thêm nhanh khi đang dạy**; ghi chú chuẩn bị | Chuẩn bị buổi ba nhóm; Sau buổi ba biểu tượng; báo cáo ba nhóm; mã vào buổi chỉ có ở buổi Live, vào bằng mã + chọn tên |
| 6. Diễn tập | như cũ: người và bài chờ duyệt, thêm 1 đề nghị chuyển lớp chờ Vận hành và 1 bài chờ Công khai | thẻ Hướng dẫn diễn tập |

- Tên, số liệu cụ thể (số buổi, tên em) tự chọn khi code, ghi trong `DEMO.md`; không dùng dữ liệu thật của học sinh.
- Viết lại `server/test/m12-demo.test.ts` kiểm: số liệu từng bước, đủ tình huống ở bảng trên (hai lớp, chuyển hẹn ngày, bảo lưu, ngừng học, ba chế độ, set dùng chung, ba trạng thái điểm danh, ba chế độ buổi), nạp lại hai lần cho cùng kết quả, không đụng dữ liệu ngoài `demo-hoasen`.
- Viết lại `docs/KIEM-TAY-MOC-12.md` theo 3.2 (giữ các mục nền còn đúng), trỏ từng mục kiểm tới bước demo dùng.
- Cập nhật `SPEC.md` mục 13 (tiêu chí nghiệm thu tóm tắt) nếu lệch.

**Thước đo đạt:** nạp từng bước 1–6 và "Demo tổng" chạy được, hai lần liên tiếp cho cùng kết quả; test demo xanh; mọi tình huống ở bảng có dữ liệu và hiện đúng trên giao diện (ảnh chụp kiểm); bộ kiểm đầy đủ (đơn vị, máy chủ, trình duyệt, hồi quy) xanh; đủ tiêu chí (a)–(h) của mốc 12 trong `KE-HOACH-DUNG.md`. Sau đó người dùng kiểm tay mốc 12 một lần.

## 7. Ma trận tiêu chí ↔ đợt
| Tiêu chí bản 3.2 (`KE-HOACH-DUNG.md` mốc 12) | Đợt | Kiểm |
|---|---|---|
| (a) Riêng tư → Trình duyệt → 3 quyết định; Theo giáo trình cho lớp được gán | 2 | Máy chủ + trình duyệt |
| (b) Sửa tài nguyên trỏ ở 2 set | 3 | Máy chủ |
| (c) Nhiều lớp, chuyển lớp có hiệu lực, bảo lưu từng lớp, không xóa | 4 | Đơn vị + trình duyệt |
| (d) Lịch hai giai đoạn, không mất buổi đã dạy | 5 | Đơn vị |
| (e) Xong / dạy dở và gợi ý | 5 | Đơn vị + trình duyệt |
| (f) Chuẩn bị buổi ba nhóm | 6 | Trình duyệt |
| (g) Điểm danh ba biểu tượng | 7 | Trình duyệt |
| (h) Nhãn "Vận hành" nhất quán | 1 | Grep + hồi quy |
| Vận hành quản giáo viên, "Cũng là giáo viên", ẩn chọn trường (mục 1 mốc 12 của `KE-HOACH-DUNG.md`) | 1 | Máy chủ + trình duyệt |
| Bỏ PIN, mã chỉ khi Live | 7 | Máy chủ + trình duyệt |
| Bộ demo 3.2 và tệp kiểm tay | 9 | Máy chủ + ảnh chụp |

## 8. Rủi ro
| Rủi ro | Giảm thiểu |
|---|---|
| Đổi mô hình xếp lớp làm vỡ nhiều ca e2e và demo | Đợt 4 sửa kiểm cùng lúc, ghi danh sách ca đổi; `rosterAt` một nguồn. Từ đợt 1 tới 8, mỗi đợt chỉ sửa **tối thiểu** `demo.ts` cho nạp được và test demo xanh; dựng lại đầy đủ ở đợt 9 |
| Bỏ `students.class_id` còn sót chỗ đọc | `grep` cuối đợt 4 và kiểm di chuyển hai chiều |
| Chuyển dữ liệu giáo trình (set, Level) mất liên kết | Chạy thử trên bản sao dữ liệu demo, báo cáo đối chiếu ở đợt 3 và 8 |
| Mã vào buổi chỉ khi Live làm vỡ luồng vào buổi hiện có | Giữ cơ chế cũ, chỉ đổi điều kiện cấp mã; đợt 7 kiểm cả hai nhánh |
| Giai đoạn dài (9 đợt) | Mỗi đợt có thước đo riêng; có thể dừng sau đợt 6 |

## 9. Dữ liệu cá nhân
Không thu thêm loại dữ liệu mới. Đổi: học sinh không bị xóa mà chuyển `stopped` (lưu như hồ sơ, tới khi rời trường + 1 năm, giữ như `DE-XUAT-KE-HOACH-MOC-12.md` mục 10); lịch sử xếp lớp và yêu cầu chuyển lớp thuộc hồ sơ, Vận hành xem được, giáo viên L, B xem lớp mình.

## 10. Tự quyết đề nghị
- **T1.** Giữ khóa nội bộ `ops`, chỉ đổi nhãn (Q1). Lý do: tránh di chuyển dữ liệu và vỡ test không cần thiết.
- **T2.** Cơ chế vào buổi hiện có (mã + chọn tên) giữ làm Live đơn giản tới mốc 14; chỉ đổi điều kiện cấp mã và bỏ PIN. Lý do: chưa cần dựng Live Course thật ở mốc 12.
- **T3.** Không kiểm tay từng đợt; một lần ở đợt 9 (quyết định của người dùng).

## 11. Đối chiếu với bản tổng hợp 3.2 (`DE-NGHI-SUA-DAC-TA-3-2.md`)
Mỗi mục đã thảo luận nằm ở đợt nào. "Mốc 13 / 14 / 16" là phần kế hoạch dựng đã xếp ra ngoài mốc 12.

| Mục tổng hợp | Nội dung | Ở đâu |
|---|---|---|
| 1 Vai trò | Tên Vận hành; Vận hành tạo / sửa / ngừng / xóa giáo viên; "Cũng là giáo viên"; một người hai vai; ẩn chọn trường; học sinh không đăng nhập | Đợt 1; đợt 7 (bỏ PIN) |
| 2.1, 2.3 Giáo trình | Level › Unit › Lesson, mã lesson, set con trỏ, lesson đứng riêng, định mức Unit 4–8 (vượt đổi màu), set không chia phần, kho riêng, gán nhiều giáo trình, danh sách lớp đang dùng | Đợt 3; đợt 5 (đếm buổi) |
| 2.2 Tiến độ | Theo lesson xong / dạy dở, ghi đã chiếu, lớp nhanh, ôn tập, buổi nghỉ không dời, sang Unit | Đợt 5 |
| 3 Thư viện | Mọi loại tài nguyên, 2 tab, 3 chế độ, Trình duyệt, 3 quyết định, hàng chờ chung, "Đang dùng ở", nhãn trên thẻ, Riêng tư vào lesson thành Theo giáo trình | Đợt 2 |
| 4 Trang lớp | "Cần biết trước khi dạy", "Còn dang dở", Xem thêm, danh sách buổi, "Chuẩn bị buổi này" | Đợt 5 |
| 5 Chuẩn bị buổi | 2 phần, 3 nhóm, Thu / Mở, kéo thả, ghi chú, 3 hộp chọn, không "+ Nội dung" ở Sản phẩm học sinh, tài nguyên theo buổi | Đợt 6 |
| 5.2 câu 10 | Lấy từ Thư viện khi đang dạy ("+ Thêm nhanh") | Mốc 13 |
| 6 Màn đang dạy | 2 bộ công cụ, Quản lớp 4 tab, gamification, đội theo buổi | Mốc 13 |
| 7 Điểm danh | 3 biểu tượng, màu, bỏ có phép, chung dữ liệu màn 15 và 17b | Đợt 7 (màn 15); 17b ở mốc 13 |
| 7 Tự tick | Live Course tự tick, Live Quiz không | Đợt 7 (cơ chế hiện có); đầy đủ ở mốc 14 |
| 8 Live | 3 chế độ, một mã, phòng chờ, chọn tên, bỏ PIN, bản thử | Đợt 6 (lưu chế độ), đợt 7 (mã chỉ khi Live, bỏ PIN); còn lại mốc 14 |
| 9 Sau buổi | Báo cáo tự điền, Lưu nháp / Chốt, bảng học sinh, Bài đã dạy 3 nhóm, xong lesson, nhận xét chung, gửi phụ huynh, portfolio trong hồ sơ | Đợt 7; đợt 4 (ngăn hồ sơ) |
| 10 Học sinh | Chỉ ở mục Học sinh, nhiều lớp, bảng + ngăn + 4 nút, hàng loạt, bảng phụ, ngày hiệu lực, trạng thái từng lớp, duyệt chuyển lớp khi khác người, không xóa, trang Lớp chỉ xem | Đợt 4 |
| 11.1 Lập lớp | Lịch giai đoạn, nhiều giáo trình, đổi mẫu không mất buổi, Dời buổi, dạy thay, 1 chủ nhiệm | Đợt 5, đợt 3 |
| 11.2 Giáo viên | Bảng giáo viên, vai với lớp, ngừng / xóa | Đợt 1 (tài khoản); vai với lớp đã có |
| 11.3 Phụ đạo | Vận hành chốt nội dung 3 nhóm | Mốc 16 |
| 11.4 Hôm nay | Buổi hôm nay, việc tồn, lịch tuần | Đợt 7 (gợi ý lesson); phần còn lại đã có |
| 12 Câu 1–15 | 15 quyết định | Câu 1, 15: đợt 1; 2: đợt 2; 3, 14: đợt 4; 4, 13: mốc 13; 5, 6, 7, 8: đợt 7; 9, 10: đợt 6 (thêm nhanh ở mốc 13); 11: đợt 3, 5; 12: đợt 4, 7 |
