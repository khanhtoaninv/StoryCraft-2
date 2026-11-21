# Kế hoạch `0.10.24`: chỉnh header, nút phóng Block, ảnh trong card, nút Submit

Nguồn: các ý kiến của người dùng sau khi xem tay `0.10.23` (phiên 39, 21/11/2026), ghi ở `docs/nhat-ky/LICH-SU.md` mục "Thảo luận sau xem tay `0.10.23`". Chưa code; chờ lệnh "code". Một lệnh "code" = một bản `0.10.24`.

Phạm vi chỉ gồm sáu việc dưới đây. Việc nào không có trong danh sách thì không làm.

## 1. Header Task (hiện ở `LessonView.tsx`, `SharedView.tsx`, `LessonHeader.tsx`)

Yêu cầu của người dùng (kèm ảnh minh họa):
- Header **cùng màu nền với Task**, không khối nền riêng; **chỉ phân cách bằng một gạch ngang** (đã có `border-bottom` 1 px màu `line`).
- **Tiêu đề (tên) của Task đặt ở header.**
- Trả lời câu hỏi: **chỉ còn tên**, bỏ hộp `[Task x]`.
- Nếu để tên thì thanh công cụ bám lề trái, kiểu các icon trong menu Task (xem mục 2 cho Lesson plan / Take note; mục 1 giữ vị trí hiện tại của menu bên phải).

Việc làm:
1. Task: bỏ `HeaderTag` `Task x`; luôn hiện `HeaderName` (tên Task), kể cả tên trùng "Task 2" (bỏ luật `headName` ẩn tên trùng cho Task).
2. Nền header trong suốt (không dùng `menuBg` / `card` cho khối header; giữ gạch dưới `line`).
3. Task chung (`SharedView`): cùng cách (đã dùng chung `HeaderTag` / `HeaderName`): giữ nguyên hộp nhận diện của Task chung nếu không có yêu cầu khác; **chỉ đổi nền trong suốt** (cần người dùng xác nhận ở mục "Điểm cần xác nhận" nếu muốn đổi cả chữ nhận diện).
4. Kiểm: `lesson-head-tag` của Task không còn; `lesson-head-name` hiện tên; header không có nền.

## 2. Header Lesson plan và Take note

Yêu cầu: **bỏ chữ "Lesson plan" và "Take note" ở header.** Nếu header có tên thì thanh công cụ bám lề trái (như icon menu Task).

Việc làm:
1. Lesson plan: bỏ `HeaderTag` có chữ "Lesson plan" (`LessonView.tsx` dòng ~789).
2. Take note: bỏ `HeaderTag` "Take note" (`TakeNote.tsx` dòng ~181); thanh công cụ soạn (`DocEditor` `barStart`) bám lề trái của header.
3. Vị trí Focus và menu bên phải không đổi (đã có kiểm "Focus cùng chỗ khi đổi Task ↔ Lesson plan ↔ Take note").
4. Kiểm: không còn chữ "Lesson plan" / "Take note" trong header; thanh công cụ Take note bắt đầu ở lề trái.

## 3. Nút phóng Block

Yêu cầu:
- **Mọi Block cấp 2** (con trực tiếp của Block gốc, tức Block trái và Block phải trong ảnh) đều có nút phóng. Không xét Block gốc (cấp 1), không có nút ở Block cấp 3 trở xuống.
- Phóng lên **toàn khung bài học** (che cả header).
- Đóng bằng **✕** hoặc **bấm nền ngoài khung bài học**.

Việc làm:
1. `zoomBlocksOf`: trả mọi Block là con trực tiếp của Block gốc (bỏ luật "nhánh có hai cấp thì chỉ cấp 2, không thì cấp 1"). `config.zoom === false` vẫn tắt được.
2. `BlockZoom`: khung phóng phủ **toàn khung bài học** (lấy hộp khung bài học, che header); Block vẽ ở cỡ đo được rồi phóng đều, căn giữa trong khung đó. Giữ ‹ › chuyển giữa các Block cấp 2 và Esc đóng.
3. Header riêng của khung phóng (tag + tên Task) bỏ đi vì khung đã che header (nút ✕ nằm trong khung; vị trí đặt theo `LESSON_HEADER`).
4. Đóng: nút ✕ của khung, bấm **nền ngoài khung bài học** (đã có dim click; bảo đảm bấm ngoài là đóng, không chạm trigger bên dưới), Esc, đổi Task.
5. Panel Block: công tắc "Cho phóng to" chỉ hiện ở Block cấp 2.
6. Kiểm cũ cần đổi: `e2e/m10-header-co-chu.spec.ts` ca nút phóng (mong đợi hai nút `o_t1l`, `o_t1r`; khung phủ khung bài học; đóng bằng bấm nền); `src/core/headerCoChu.test.ts` ca `zoomBlocksOf`.

## 4. Ảnh trong card: trigger phóng ảnh (Content Card và Quiz Card)

Kết quả rà soát (đã đọc mã): đối tượng Hình có trigger "Phóng to ảnh" (`zoomObj`, `PanelInteract.tsx`); ảnh trong Content Card / Quiz Card **chưa có** trigger phóng nào.

Yêu cầu: **bổ sung trigger cho các ảnh thuộc card (cả content lẫn quiz)**; **mặc định với ảnh phong cách card là phóng to ảnh** (bấm ảnh thì phóng).

Việc làm:
1. Ảnh của card (khung ảnh `kit.tsx` `<img>`, ảnh đáp án Quiz) có hành vi bấm = mở khung phóng ảnh (cùng khung xem ảnh của Hình khi dạy), mặc định bật.
2. Panel card / Quiz Card: công tắc "Bấm ảnh để phóng" (mặc định bật) trong mục "Tương tác" của card.
3. Không phá chức năng chọn đáp án ảnh của Quiz: trong Quiz, ảnh đáp án có nút phóng riêng nhỏ (hoặc bấm giữ), còn bấm ảnh vẫn chọn đáp án (**cần xác nhận**, xem mục "Điểm cần xác nhận").
4. Dữ liệu: khóa tùy chọn ở `card` / `quiz` (ví dụ `zoomImage?: boolean`, thiếu = bật); schema thêm khóa, `formatVersion` giữ 10, cập nhật `khoa-schema.json`.

## 5. Nút Submit của Quiz Card (soạn so với chiếu)

Đo từ hai ảnh người dùng gửi: card rộng 463 (soạn) và 600 (chiếu), tỉ lệ 1,30; nhãn "Quiz" 57 × 27 và 76 × 35 (1,33 / 1,30, khớp card); nút Submit 104 × 38 và 158 × 59 (1,52 / 1,55). Nút chiếu to hơn khoảng 17–20 % so với card, chữ "Submit" chiếu mỏng hơn.

Nghi nguyên nhân (chưa kiểm bằng chạy): `.lq-btn` dùng `font-size: var(--ts-label, 1em)` nên khi dạy lấy cỡ vai trò Nhãn cố định, còn khi soạn theo cỡ card.

Việc làm:
1. Dựng đo thật bằng trình duyệt: cùng card, đo nút Submit khi soạn và khi chiếu, xác định nguyên nhân (cỡ chữ, `padding`, `font-weight`).
2. Sửa để nút Submit cùng tỉ lệ với card ở hai chế độ, và cùng độ đậm chữ.
3. Rà các nút khác trong Quiz Card (Làm lại, bóng đèn, ‹ ›) có cùng lệch không; sửa chung nếu cùng nguyên nhân.
4. Kiểm: đo tỉ lệ nút / card ở soạn và chiếu, sai số dưới 3 %.

## 6. Tài liệu, phiên bản, kiểm

1. `package.json` `0.10.24`; `LICH-SU.md` thêm "Đợt 0.10.24"; `TRANG-THAI.md` "Phiên bản app"; `LUAT-THIET-KE.md` cập nhật bảng header / phóng Block.
2. Đề nghị sửa đặc tả (không tự sửa `SPEC.md`): §6.11 header (nền trùng Task, tên Task ở header, bỏ chữ Lesson plan / Take note); khung phóng Block phủ khung bài học, nút ở mọi Block cấp 2; mục card: trigger phóng ảnh mặc định.
3. Viết kiểm mới / sửa kiểm cũ như trên; chỉ chạy khi có lệnh "chạy test".
4. Commit cục bộ (dòng cuối `0.10.24`, rồi `Test:`); không đẩy cho đến lệnh "đẩy git" / "đóng phiên".

## Điểm cần xác nhận trước khi code

1. **Task chung** (`SharedView`): có đổi giống Task (bỏ hộp nhận diện, chỉ còn tên) hay chỉ đổi nền header trong suốt?
2. **Quiz Card, ảnh đáp án:** bấm ảnh vẫn là chọn đáp án; phóng ảnh qua nút nhỏ ở góc ảnh. Đồng ý không, hay muốn cách khác?
3. **Ảnh đầu câu hỏi của Quiz** (ảnh lớn phía trên) và ảnh của Content Card: bấm là phóng (mặc định) cho cả hai?
4. Hai ảnh minh họa header tôi **chưa xem được** (chỉ thấy ảnh Quiz). Nếu có chi tiết ngoài mô tả bằng lời (vị trí tên, khoảng cách), gửi lại ảnh header.
