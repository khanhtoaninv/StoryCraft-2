# Kế hoạch code: header Task, cỡ chữ khi dạy, cỡ chữ card, phóng to Block (bản 1, 21/11/2026)

Nguồn: ý kiến người dùng sau khi đóng phiên 38 (hai ảnh màn soạn Task, ba lượt trao đổi). **Đã code cả 5 đợt trong `0.10.22`** (một lệnh code; tự quyết đã duyệt; xem `LICH-SU.md` "Đợt 0.10.22"). Mục nào
"chưa chốt" thì đợt tương ứng chỉ code sau khi người dùng trả lời; phương án ghi kèm là đề xuất của Claude.

## 1. Vấn đề người dùng nêu

| # | Vấn đề | Ý người dùng |
|---|---|---|
| V1 | Cỡ chữ mặc định | Mọi theme: cỡ gốc 32, Mật độ Gọn |
| V2 | Nút cỡ chữ khi dạy | Thay nút Focus của Task bằng nút cỡ; rê vào hiện viên thuốc các cỡ gốc; chỉ khi trình chiếu, mất tác dụng khi đổi Task / slide; tác động theo công thức tới mọi chữ và khối chứa chữ trong Task |
| V3 | Phóng to Block | Block cấp 1, cấp 2 (có cả hai thì chỉ xét cấp 2) có nút mở khung nổi bằng khung bài học, hiện nội dung đúng như đang trình bày; mở bằng nút trên Block hoặc điều hướng bằng menu Task |
| V4 | Header Task | Mỗi Task một thanh header chứa menu Task, số và tên Task; gạch ngang hoặc bóng nhẹ; Block gốc bắt đầu dưới header |
| V5 | Header Lesson plan, Take note | Chuẩn hóa giao diện và kích thước theo header Task |
| V6 | Cỡ chữ Content Card, Quiz Card (ngoài Task) | Kéo to card thì chữ to theo, mất cân; cho chọn cỡ chữ riêng từng card, mặc định theo theme, chữ và khối chứa chữ tự điều chỉnh |
| V7 | Icon trong card | Icon các loại đưa vào card mặc định cỡ S |

## 2. Hiện trạng đã kiểm trong mã

- **Thang chữ:** `size = max(min, base × k × mật độ^a) × u`; `DEFAULT_BASE = 32` (`src/core/typeScale.ts`), nên V1 phần "cỡ gốc 32" đã đúng. Mật độ tự động (`src/lecture/density.ts`) thử Thoáng → Chặt, lấy mức lớn nhất vừa khung, nên Task ít chữ thì chữ to, Task nhiều chữ thì chữ nhỏ: cỡ chữ nhảy giữa các Task.
- **Gọn (0,85) ở cỡ gốc 32:** thân 27,2; Nhấn mạnh 27,2; Lệnh 25 (chạm sàn); Nhãn 24 và Phụ 24 (chạm sàn); H3 35; H2 43; H1 54. Ba vai trò nhỏ chênh nhau 0–1 px.
- **Menu Task** (`LessonView.tsx`, `lt-lesson__taskmenu`): chỉ vẽ khi dạy; nút tròn `CONTROL_PX = 56`, cách mép `LESSON_MENU_INSET = 20`. Khi soạn chỉ có vùng tô mờ (SPEC §6.11 "Vùng menu Task tô mờ khi soạn"); ô xám trống trong ảnh là vùng này, **không phải lỗi** (đính chính nhận xét trước).
- **Đặc tả hiện ghi "Không hiện tên Task"** (§6.11). Task có `layer.name` và `task.mark` (số tự đánh / số tay / icon, bản 2.5).
- **Take note** có thanh soạn `lt-noteed__bar`: cao `(20 + 56/2) × 2 = 96` đơn vị, gạch dưới 1 px màu `line`, nút cao 0,73 thanh (70), menu Task nằm giữa chiều cao thanh; khung hẹp thì xuống dòng (`flex-wrap`). Chữ thanh lấy `docSizes`.
- **Lesson plan** (`LessonInfoPanel`): không có thanh; nội dung `lt-doc` bắt đầu từ mép trên, chỉ có đệm; menu Task nổi ở góc.
- **Thanh Task chung** (`SharedView.tsx`, `lt-shared__bar`): viên thuốc nổi gồm 3 nút chế độ (Khung nổi / Ghim cạnh / Thay khung), A− / A+ (course mới: dịch mật độ ±3; course cũ: zoom 0,7–2), nhảy đoạn A–H, Nghe, Tô từ khóa, ✕.
- **Card:** kéo góc = co đều cả card, đổi `card.scale` (`Stage.tsx`, CARD-QUIZ §1); kéo cạnh = đổi tỉ lệ khung. `DEFAULT_SCALE = 1,5` cho chữ thân card bằng chữ thân theme; `scale` 2,4 (một số mẫu Info) thì chữ to gấp 1,6. Panel có hàng "Hệ số" (`ScaleRow`). Đáp án Quiz và mặt Flashcard tính cỡ theo ô (`useBox2`), nên to theo card.
- **Icon / Audio:** chèn mới 64 × 64 (= S) (`courseOps.ts`); cỡ sẵn XS 48 / S 64 / M 96 / L 128 là px logic cố định, không theo thang chữ.
- **Khung nổi trong Task** (§6.11): cỡ bằng khung nội dung, đóng bằng ✕ menu dọc / vùng tối / Esc, có toàn màn hình, tự đóng khi đổi Task. Dùng lại được cho V3.

## 3. Đã chốt

1. Header cao **96** đơn vị (giữ nút 56), một hằng số chung.
2. **Gộp thanh Task chung** vào cùng chuẩn header.
3. Lesson plan và Take note dùng **cùng header với Task** (V5).
4. **Q8 – Tên trên header:** `[Task x]` + tên Task. `[Task x]` là chữ tự sinh (x = số Task theo bộ đếm `task.mark`), đặt trong hộp chữ nhật bo tròn; tên lấy `layer.name`.
5. **Q9 – Chỉ course mới có header;** course cũ giữ nguyên mọi thứ (Task, Task chung, Lesson plan, Take note như hiện nay).
6. **Q10 – Focus không phủ header.**
7. **Q1 – Mật độ mặc định Gọn** cho mọi theme (cỡ gốc 32 giữ nguyên).
8. **Q2 – Nút cỡ chữ thêm cạnh Focus**, không thay Focus.
9. **Q3 – Mở viên thuốc bằng cả rê chuột và bấm.**
10. **Q4 – Cỡ chọn khi dạy mất khi đổi Task**, theo cơ chế "Khi mở lại" của Task.
11. **Q5 – Các bậc ghi A1–A4**, ứng cỡ gốc 32 / 40 / 48 / 56.
12. **Q6 – Nút phóng to Block** theo luật cấp 1 / cấp 2 (có cả hai cấp thì chỉ xét cấp 2), dạng **nút mờ** (trong suốt, lại gần thì hiện rõ). Khung phóng to vẫn có header của Task nhưng **không có nút menu Task**; đóng bằng **✕ của menu phải** (không thêm ✕ riêng) hoặc bấm vùng tối. **Mỗi lúc chỉ một khung nổi** (ảnh, video, Block…).
13. **Q7 – Không điều hướng Block bằng menu Task;** trong khung phóng to có ‹ › đi qua các Block có nút của cùng Task.
14. **Q11 – Người dùng giao Claude chọn phương án** (xem đợt 21).
15. **Q12 – "Card" ở V7 là Block trong Task;** Icon / Audio / Video / Icon Note trong đó tính cỡ theo chữ.

## 4. Chưa chốt

Không còn câu hỏi mở. Các mục "Tự quyết (hỏi lại)" trong từng đợt hỏi lại khi duyệt.

## 5. Các đợt

Mỗi đợt một lần "code", tăng `0.10.<n>` (hiện `0.10.21`). Tệp kiểm trình duyệt viết trong đợt, chỉ chạy khi có
"chạy test".

### Đợt 20 · `0.10.22` · Header chung (V4, V5, gộp Task chung) — đã chốt đủ
- Hằng `LESSON_HEADER = (LESSON_MENU_INSET + CONTROL_PX / 2) × 2` (= 96) dùng cho mọi header; gạch dưới 1 px `line`, nền bằng nền khung, không bóng. Không co giãn theo mật độ / nút cỡ chữ.
- Bố cục ba vùng: trái nhận diện, giữa công cụ riêng, phải menu. **Focus luôn ở mép phải**; nút khác xếp sang trái.
  - Task: hộp `[Task x]` (chữ tự sinh, vai trò Nhãn, hộp chữ nhật bo tròn, viền / nền theo token `lesson.*` của theme) + `layer.name` (vai trò H3).
  - Task chung: như Task; Task chung không mang số thì hộp ghi icon sách (luật bản 2.5).
  - Lesson plan: hộp `[Lesson plan]`; Take note: hộp `[Take note]`; không có phần tên.
  - Tự quyết (hỏi lại khi duyệt): Task đặt ký hiệu icon thì hộp hiện icon thay `Task x`; `layer.name` trùng chữ trong hộp (tên mặc định "Task 2") thì không hiện phần tên, tránh "Task 2  Task 2".
- Focus không phủ header: vùng sáng của Focus gồm header + nội dung Task hiện hành (đổi §6.11 "thanh Task, nút Focus… đều bị phủ").
- Task: Block gốc bắt đầu dưới header + `space.sm`; mật độ tự động đo trên phần còn lại. Khi soạn, vùng header tô mờ (thay vùng menu Task tô mờ), không thả đối tượng vào.
- Take note: công cụ soạn ở vùng giữa, **một hàng**, phần thừa gom vào "…"; trạng thái lưu cạnh Focus. Bỏ `flex-wrap`.
- Lesson plan: nội dung dưới header.
- Task chung: header ở đầu khung của nó (Khung nổi: đầu khung nổi; Ghim cạnh: nửa trái; Thay khung: cả khung); vùng giữa: chế độ, A− / A+, A–H, Nghe, Tô từ khóa; ✕ của Task chung ở mép phải; thừa thì gom "…".
- Nhận biết course mới: layer bài học có `lesson.header: true`. App ghi trường này khi **tạo layer bài học mới trong course có thang chữ** (theme có `tokens.type`); course cũ không có trường nên không đổi, kể cả sau "Chuẩn hóa chữ". Không có công tắc ở Panel (tự quyết, hỏi lại). Schema + `khoa-schema.json`; `formatVersion` giữ 10.
- Course cũ: giữ nguyên menu Task nổi, thanh Task chung nổi, thanh Take note và Lesson plan như hiện nay.
- Kiểm: cao header 96 ở cả bốn loại; hộp `[Task x]` đúng số và đổi theo bộ đếm; Focus bật thì header vẫn sáng và bấm được; Focus cùng tọa độ khi đổi Task ↔ Lesson plan ↔ Take note; Block gốc không chồng header; course cũ (cả Lesson plan, Take note, Task chung) không đổi bố cục; Take note khung hẹp vẫn một hàng.

### Đợt 21 · `0.10.23` · Cỡ chữ card (V6) + icon theo chữ (V7) — đã chốt đủ
- **Phương án Claude chọn cho Q11 (và lý do).** Đã kiểm: card lưu hai thứ riêng là khung (`w`, `h`) và hệ số `scale` (chữ, đệm, bo, khoảng). Kéo cạnh đã đổi khung mà giữ `scale`, bố cục card (kể cả điểm gãy dọc ↔ ngang) đã chạy ổn với khung khác cỡ thiết kế. Vậy "kéo góc chỉ đổi khung" chỉ là cho kéo góc làm như kéo cạnh theo cả hai chiều, giữ tỉ lệ: rủi ro thấp. Giữ thêm cách cũ làm một lựa chọn để không mất kiểu phóng đều đang đẹp.
- Panel › **Cỡ chữ** của Content Card và Quiz Card, ba lựa chọn:
  - **Theo slide** (mặc định card mới): chữ thân card = chữ thân của layer chứa (cỡ gốc theme + mật độ layer, mặc định Gọn), tức `scale` = 1,5. Kéo góc chỉ đổi khung.
  - **A1–A4**: cỡ gốc 32 / 40 / 48 / 56 (cùng bộ bậc với nút cỡ khi dạy), tức `scale` = 1,5 × bậc / cỡ gốc theme. Kéo góc chỉ đổi khung.
  - **Theo khung**: cách hiện nay, kéo góc co đều cả card (đổi `scale`); hàng "Hệ số" chỉ hiện ở lựa chọn này.
- Đáp án Quiz, mặt Flashcard (chế độ theo ô): ở Theo slide / A1–A4 thì chặn trần bằng cỡ vai trò của bậc, để ô to không làm chữ to vượt chữ xung quanh.
- Tràn: dùng dấu tràn sẵn có của card (`data-over`) + ghi chú Panel. Không làm "Vừa khung" tự đo và lệnh "Đồng bộ cỡ chữ" (bỏ so với bản trước, cho gọn; "Theo slide" đã làm các card đồng bộ).
- Course cũ: card không có trường mới = **Theo khung**, không đổi gì. "Chuẩn hóa chữ" chọn "Đưa tất cả về chuẩn" thì chuyển card về Theo slide; "Giữ chỉnh tay" thì giữ.
- Card mới chèn trong course có thang chữ: Theo slide. Course cũ: Theo khung như nay.
- Icon / Audio / Video / Icon Note trong Block của Task: S / M / L tính theo chữ thân (S = 2 × thân, M = 3 ×, L = 4 ×), sàn 48; đối tượng tự do trên canvas giữ px.
- Dữ liệu: `card.textSize` / `quiz.textSize` (tùy chọn: `slide` | 1–4; vắng = Theo khung). Schema + khóa; `formatVersion` giữ 10.
- Kiểm: Theo slide kéo góc thì chữ thân không đổi và bằng chữ thân layer; A1–A4 đúng công thức; Theo khung kéo góc co đều như cũ; card cũ không đổi; Chuẩn hóa chữ chuyển đúng; ô đáp án to không vượt trần; icon trong Block đổi cùng mật độ và nút A1–A4, không nhỏ hơn 48.

### Đợt 22 · `0.10.24` · Mật độ mặc định Gọn (V1) + nút cỡ chữ khi dạy (V2) — đã chốt đủ
- Mật độ: mặc định **Gọn** cho Task và layer tài liệu ở mọi theme (`DEFAULT_TYPE` và ba theme có sẵn). Mật độ tự động bắt đầu từ Gọn, chỉ hạ xuống Chặt khi tràn, không tự nâng lên Thường / Thoáng; chọn tay vẫn được cả bốn mức.
  - Hệ quả đã báo người dùng: chữ thân 27,2; Lệnh 25, Nhãn 24, Phụ 24 chạm sàn nên gần bằng nhau.
  - Tự quyết (hỏi lại): course mới đã có `layer.density` chọn tay thì giữ; course cũ (không có thang chữ) không đổi.
- Nút "Aa" trong header, ngay bên trái Focus: **rê chuột hoặc bấm** đều mở viên thuốc A1–A4 (rê ra ngoài hoặc bấm ra ngoài thì đóng; trên màn chạm chỉ có bấm). Bậc đang dùng được tô. Bậc tràn ở mật độ hiện tại thì mờ, không bấm được. A1–A4 đổi cỡ gốc trong công thức thành 32 / 40 / 48 / 56; mặc định là cỡ gốc của theme. Áp cho mọi chữ theo vai trò trong Task và khối trong luồng (cao theo chữ); ảnh, đối tượng tự do, khối theo ô giữ nguyên.
- Trạng thái lúc chạy, không lưu vào course. **Đổi Task thì Task mới hiện ở cỡ mặc định.** Quay về Task cũ: Task "Đặt lại" (mặc định) về cỡ mặc định; Task "Giữ nguyên" giữ bậc đã chọn (tự quyết theo câu "theo cơ chế Đặt lại", hỏi lại). Đổi slide, đóng bài học cũng bỏ.
- Thay A− / A+ của Task chung bằng cùng nút này. Tự quyết (hỏi lại): Task chung vẫn giữ bậc khi đổi Task, vì nó mở xuyên các Task (luật bản 2.5 "giữ khi đổi Task"); đóng Task chung thì bỏ.
- Kiểm: mật độ mặc định Gọn ở Task mới; rê và bấm đều mở viên thuốc; A1–A4 đúng công thức; bậc mờ khi tràn; đổi Task về mặc định; Task "Giữ nguyên" giữ bậc khi quay lại; Task chung và Task thường dùng cùng nút.

### Đợt 23 · `0.10.25` · Phóng to Block (V3) — đã chốt đủ
- Block có nút: Block cấp 1 và cấp 2 của Block gốc Task; nhánh có cả hai cấp thì chỉ cấp 2 có nút. Panel Block có công tắc "Cho phóng to" (`block.zoom`, tùy chọn; vắng = bật theo luật) để tắt từng Block (tự quyết, hỏi lại).
- **Nút mờ:** góc trên phải Block, khi dạy; độ trong suốt cao lúc thường, hiện rõ khi con trỏ lại gần Block (rê vào vùng Block) hoặc khi chạm vào Block trên màn chạm. Màu, viền theo token nút bài giảng; cỡ theo icon S.
- **Khung phóng to** = khung nổi §6.11, cỡ khung nội dung bài học:
  - Trên cùng là **header của Task** (hộp `[Task x]` + tên), **không có nút menu Task** (Focus, Aa, Làm lại, Hiện đáp án); ‹ › nằm ở vùng phải header (tự quyết vị trí, hỏi lại).
  - Dưới header là Block **phóng đều**, giữ bố cục, căn giữa; cùng một trạng thái với Block gốc (ẩn Block gốc khi mở, không dựng bản sao rời) để câu trả lời giữ khi đóng. Cỡ chữ theo bậc A1–A4 Task đang dùng.
  - Đóng: **✕ của menu phải** (thẳng hàng menu phải, không thêm ✕ riêng), bấm vùng tối, Esc. Không có nút toàn màn hình (khung đã bằng khung bài học; tự quyết, hỏi lại). Đổi Task thì đóng.
- **Mỗi lúc chỉ một khung nổi** (ảnh phóng to, video, Note, Script, layer phụ, Block): mở khung mới thì khung đang mở đóng trước. Mở ảnh / video từ trong Block đang phóng to thì khung Block đóng, ✕ của khung mới về thẳng Task (tự quyết, hỏi lại).
- Kiểm: nút chỉ ở đúng Block theo luật; nút mờ rồi rõ khi rê; khung có header không có menu Task; ‹ › đi đúng thứ tự; trả lời trong khung giữ sau khi đóng; ✕ menu phải / vùng tối / Esc đóng; mở khung khác thì khung trước đóng; đổi Task đóng.

### Đợt 24 · `0.10.26` · Kiểm toàn diện, tài liệu
- Kiểm hồi quy mốc 10 đợt 14–19 (thang chữ, mật độ, chuẩn hóa) với header bật / tắt.
- Cập nhật `LUAT-THIET-KE.md`, `LICH-SU.md` (Tự quyết, Đề nghị sửa đặc tả).

## 6. Đề nghị sửa đặc tả (chờ duyệt, không tự sửa `SPEC.md`)
- §6.11 Menu Task: thành header Task cao 96, có hộp `[Task x]` + tên Task (bỏ "Không hiện tên Task"); Focus ở mép phải header và không phủ header; chỉ course mới (`lesson.header`).
- §6.11 Task chung: thanh nổi thành header của khung Task chung; A− / A+ thay bằng nút cỡ A1–A4.
- §6.12 Lesson plan, Take note: header chung; công cụ Take note một hàng.
- §7.5 Mật độ: mặc định Gọn, tự động chỉ hạ.
- §6.11 Menu Task: thêm nút cỡ chữ A1–A4 khi dạy (rê / bấm), mất khi đổi Task.
- §3 Icon / Audio / Video trong Block: cỡ theo chữ.
- §6.11 Khung nổi: thêm loại "phóng to Block" (nút mờ, header không có menu Task, ‹ ›); mỗi lúc chỉ một khung nổi.
- Card: thêm Cỡ chữ (Theo slide / A1–A4 / Theo khung); chỉ Theo khung kéo góc co đều.

## 7. Rủi ro
- Header lấy 9 % chiều cao mỗi Task: Task nhiều chữ hạ mật độ một nấc (từ Gọn xuống Chặt).
- Mật độ Gọn mặc định: vai trò Lệnh / Nhãn / Phụ gần bằng nhau; chữ thân 27 khi chiếu cần kiểm tay ở hàng ghế cuối.
- Card Theo slide kéo rất to thì chữ nhỏ so với khung, nhiều khoảng trắng; người soạn chọn A1–A4 hoặc Theo khung.
- Nút mờ phóng to Block trên màn chạm: không có rê, nên lúc thường phải đủ rõ để thấy (kiểm tay độ trong suốt).
- Phóng to Block dùng chung trạng thái: phải kiểm kỹ Quiz, ô điền, kéo thả trong khung nổi.
- Nút cỡ khi dạy và mật độ tự động cùng đổi cỡ: phải mờ bậc tràn, nếu không bấm "to hơn" mà không thấy đổi.

## 8. Ghi nhận thêm (ngoài phạm vi, chưa đưa vào đợt)
- Khi soạn, thanh công cụ Block ("Bố cục, Đổi bên…") đè lên dòng chữ đầu của Block.
- Ảnh 1: đoạn đọc 3 dòng trong cột 50 %, trống khoảng 70 % cột; tiêu đề nằm cột phải. Thuộc mẫu bố cục, không do cỡ chữ.
