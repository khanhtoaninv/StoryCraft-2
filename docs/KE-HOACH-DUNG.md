# Kế hoạch dựng app theo mốc

Làm **lần lượt từng mốc**. Mỗi mốc phải **chạy được** và **qua kiểm tự động** (tiêu chí bên dưới) trước khi sang mốc sau. Sau mỗi mốc, dừng và chờ chủ sản phẩm duyệt. Mục tham chiếu (§) là mục của `SPEC.md`.

Nguyên tắc cho mọi mốc:
- Mọi thay đổi dữ liệu đi qua một hàm chỉnh sửa trung tâm (§1.4); hoàn tác / làm lại hoạt động từ mốc 1.
- UI của app theo hệ thiết kế riêng (§9), không dùng token theme bài giảng.
- Có bộ kiểm tự động chạy trình duyệt thật (ví dụ Playwright) cho từng tiêu chí; dữ liệu kiểm thử là `vi-du/course-mau.json` và các course dựng trong test.
- Mỗi mốc viết ngắn gọn vào `docs/NHAT-KY.md`: đã làm gì, chưa làm gì, chỗ tự quyết.

---

## Mốc 0 · Khởi tạo
**Làm:** repo React + TypeScript; công cụ build và kiểm; CI chạy kiểm; cấu trúc thư mục; bộ token UI (§9.3) sáng / tối; khung ứng dụng rỗng (thanh trên, thanh bên, màn thao tác, Panel) đúng bố cục `WIREFRAME.md` §1.
**Nghiệm thu:** build sạch; kiểm tự động chạy được; khung hiện đúng ở 1280 × 720 và 1920 × 1080; đổi sáng / tối được.

## Mốc 1 · Dữ liệu, lưu trữ, hoàn tác
**Làm:** kiểu dữ liệu theo `schema/course.schema.json`; kiểm hợp lệ khi nạp; hàm chỉnh sửa trung tâm; hoàn tác / làm lại (≥ 100 bước, gộp thao tác liên tiếp 1,5 s); lưu IndexedDB qua giao diện thay được (§11.1); danh sách course (tạo, mở, nhân bản, đổi tên, xóa có hỏi); xuất / nhập course JSON (§11.2).
**Nghiệm thu:** nạp `course-mau.json` hợp lệ; sửa → hoàn tác → làm lại đúng; tải lại trang giữ nguyên dữ liệu; xuất rồi nhập lại giống hệt (so sâu); nhập tệp sai cấu trúc thì báo lỗi và không làm hỏng course đang mở.

## Mốc 2 · Thanh bên và màn thao tác cơ bản
**Làm:** thanh bên Scene / Slide / Layer (§8.2: thu gọn, đổi tên tại chỗ, kéo đổi thứ tự, mắt, khóa); thêm / xóa / nhân đôi scene, slide, layer (xóa luôn hỏi, §8.8); Trash; màn thao tác (§8.4): chọn, kéo, đổi cỡ, xoay, bắt dính, chọn nhiều, khung chọn; phím tắt (§8.6); các đối tượng cơ bản **Text, Hình, Nút, Line, Nền, Hotspot, Icon** (§3) với Panel của từng loại (§8.5). **Thanh công cụ** (§8.3) với đủ các nhóm nút; nút thuộc mốc sau thì hiện nhưng khóa; nút căn, chia đều (từ 3 đối tượng), thứ tự; đối tượng **Audio, Video** và nút Media (phần phát media ở mốc 5). *(Bổ sung 12/11/2026, người dùng duyệt.)*
**Nghiệm thu:** tạo một slide có đủ 7 loại đối tượng; kéo, đổi cỡ, xoay, bắt dính đúng; Ctrl C / X / V / D / G / A, Delete, mũi tên chạy đúng; xóa hỏi đúng quy tắc §8.8, "Không nhắc lại" hoạt động; Trash khôi phục đúng.

## Mốc 3 · Block (dàn trang)
**Làm:** đối tượng Block (§2.9): flex / lưới, hướng, xuống dòng, khoảng, lề, căn; cỡ con cố định / lấp đầy / vừa nội dung; "Tự do trong Block"; lồng nhiều cấp; mẫu Block; kéo thả vào Block với vạch chỉ chỗ thả; tay nắm khoảng cách và lề; Alt khi thả; Ctrl Alt G gói vào Block; báo tràn; Panel Block và "Trong Block".
**Nghiệm thu:** dựng "3 hàng, mỗi hàng ảnh + nội dung" bằng Block lồng; nhân đôi hàng, đổi thứ tự hàng, thêm hàng → các hàng tự giãn; đối tượng "tự do" giữ đúng vị trí khi Block đổi cỡ; đổi tỉ lệ khung course thì Block dàn lại; lồng quá 6 cấp có cảnh báo.

## Mốc 4 · Theme
**Làm:** theme theo §7: nạp `theme-mac-dinh.json`; mọi đối tượng lấy giá trị mặc định từ token; trạng thái "theo theme / chỉnh riêng" hiện trên Panel, "về theme" từng ô và cả đối tượng; đổi theme của course; nhập / xuất theme có kiểm hợp lệ (§7.4); cảnh báo chữ nhỏ; hiệu ứng tôn trọng `prefers-reduced-motion`.
**Nghiệm thu:** tạo thêm một theme thứ hai (màu và font khác hẳn); đổi theme → mọi đối tượng đổi giao diện, đối tượng có ô chỉnh riêng giữ ô đó; UI của app không đổi một điểm ảnh; nhập theme thiếu khóa thì lấy mặc định và báo.

## Mốc 5 · Trigger, biến, trình dạy
**Làm:** Panel Trigger và Slide (§2.6, 2.7); trình dạy (§10): Xem trước, Dạy toàn màn hình; mọi sự kiện và hành động; điều kiện biến; layer phụ (hideOthers, blockBelow, ✕, pauseBase); layer Audio / Video / Gallery / Link; nút đóng quay về nơi mở (§2.3); `onRevisit`; chuyển slide, hiệu ứng chuyển; hiệu ứng bấm / vào / nhấn mạnh; trạng thái Normal / Click / Selected / Disabled; **báo trước media** (§10.2); một âm tại một thời điểm.
**Nghiệm thu:** course mẫu: bấm Start mở layer Bài học; mọi cặp sự kiện – hành động trong §2.6 có một kiểm; biến cộng lên rồi điều kiện `>=` chạy đúng; `reset` và `keep` đúng; đóng layer lồng nhiều cấp lùi từng cấp; đối tượng có âm / video luôn có biểu tượng báo trước.

## Mốc 6 · Content Card và Quiz Card
**Làm:** theo `CARD-QUIZ-CHI-TIET.md`: 5 dạng Content Card; 5 dạng Quiz Card với mọi kiểu câu; thư viện card (thanh công cụ, ảnh thu nhỏ vẽ theo theme); co đều, tràn, sửa tại chỗ, bấm một phần → Panel phần; Mẫu của tôi (§11.4); 5 loại Quiz đối tượng (§5.2); chấm, lượt thử, điểm, phản hồi, sự kiện `correct` / `wrong` / `complete`.
**Nghiệm thu:** mỗi dạng có một course test; mỗi kiểu câu có kiểm đúng / sai / hết lượt; đổi mẫu trong cùng dạng không mất nội dung; chấm điểm đúng theo bảng §3.4 của tài liệu card; điều khiển bằng bàn phím được; chữ phản hồi lấy từ token theme.

## Mốc 7 · Layer Bài học và Task (kiến trúc H)
**Làm:** theo `SPEC.md` §6 (bản 1.5): sổ đăng ký kiểu layer; Layer Bài học là kiểu layer đặc biệt, mỗi slide tối đa 1; Task là layer con (`parent`), thân là Block gốc khóa phủ khung bài học; menu trái (Lesson plan, Take note), menu phải (nút số Task), Focus, ✕; luật `slot` của runtime, hành động `openTask`, sự kiện `enterTask` / `leaveTask`; "Khi mở lại" của Task (mặc định Đặt lại); khung nổi trong Task giới hạn trong khung bài học (video, ảnh, Note, Script, layer phụ tự dựng); mẫu Task ghép từ card sẵn có và "Mẫu của tôi"; cây lồng trên thanh bên, nhân đôi / xóa / kéo đổi thứ tự Task; giữ ngữ cảnh Panel khi đổi Task; Take note theo tài khoản; `formatVersion` 4 và hàm chuyển 3 → 4. Task không đánh giá hoàn thành.
**Điều kiện bắt đầu:** mốc 6 đã xanh ở bản 0.6.27 (đơn vị 255/255, trình duyệt 337/337); đó là nền hồi quy cho mốc 7.
**Đợt (chi tiết ở `DE-XUAT-KE-HOACH-MOC-7.md`, đã duyệt 15/11/2026):** 7.1 nền dữ liệu (`0.7.1`); 7.2 runtime (`0.7.2`); 7.3 trình soạn (`0.7.3`, có thể tách 3a / 3b); 7.4 trình dạy (`0.7.4`); 7.5 Lesson plan và Take note (`0.7.5`); 7.6 hồi quy và nghiệm thu (`0.7.6`). Mỗi đợt một lệnh "code", code xong dừng chờ "chạy test". **Đợt 7.7 (thêm 16/11/2026, trước khi đóng mốc):** Panel của Content Card và Quiz Card theo cấp (`SPEC.md` §8.5.1, bản 1.8): Card › Phần; Quiz Card › Phần hoặc Quiz Card › Câu › Đáp án; mỗi cấp một Panel, breadcrumb và Esc lùi từng cấp (`0.7.9`, gộp 7.7a và 7.7b trong một lệnh "code").
**Nghiệm thu:** theo `vi-du/course-mau.json` bản 4 (2 bài học, mỗi bài 3 Task trở lên) và các kịch bản ở §13 mục 6, 6b, 7: chỉ Task đang chọn hiện; đổi Task không chồng; mở Task 3 từ layer nền khi bài học đóng; khung nổi trong khung bài học, đóng khi đổi Task, không tự mở lại; Đặt lại / Giữ nguyên đúng; xóa / nhân đôi Task và bài học đúng hậu quả, hoàn tác một bước; nhân đôi slide giữ `parent`; Take note không lẫn giữa tài khoản và không vào tệp xuất.

## Mốc 8 · Thư viện, giọng đọc, Kho bài, Giáo trình, nhập / xuất Task
**Làm:** Thư viện tài nguyên (§11.6); giọng máy đọc và "Âm thanh các câu" (§12.1); liên kết hai chiều màn thao tác ↔ Panel (§12.2); sửa Task bằng code (§12.3); Kho bài: Hoàn thành / Mở khóa / Bản mới (§11.3); Giáo trình (§11.5, KHUNG); xuất / nhập Task, Mẫu của tôi; ô lệnh nhanh Ctrl K (§8.9).
**Nghiệm thu:** Hoàn thành khóa mọi sửa và hoàn tác; Bản mới tăng `rev`; xuất rồi nhập một Task vào layer khác đúng; bấm đối tượng → Panel cuộn tới ô; CSS vi phạm luật (`url()`, `!important`…) bị từ chối; tài nguyên không dùng thì gợi ý xóa, xóa có hỏi.

## Mốc 9 · Hoàn thiện
**Làm:** trợ năng (bàn phím cho mọi thao tác chính, tương phản AA, vòng tiêu điểm, nhãn ẩn cho nút chỉ có icon); hiệu năng (slide 200 đối tượng kéo mượt ≥ 50 fps; course 100 slide mở dưới 2 giây); lỗi và trạng thái rỗng; hộp thoại lỗi rõ ràng; bộ kiểm tổng; tài liệu người dùng ngắn.
**Nghiệm thu:** 10 nhóm tiêu chí ở `SPEC.md` §13 đều đạt; quét trợ năng tự động không có lỗi mức nghiêm trọng; bộ kiểm toàn bộ xanh.

---

## Thứ tự phụ thuộc
0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9. Mốc 4 (theme) có thể làm song song với mốc 3 nếu có hai người; các mốc còn lại làm tuần tự.

## Khi gặp điều đặc tả chưa nói
Chọn phương án đơn giản nhất nhất quán với §1 (nguyên tắc), ghi vào `docs/NHAT-KY.md` mục "Tự quyết" kèm lý do, và hỏi lại chủ sản phẩm ở lần duyệt mốc. Không tự thêm tính năng ngoài đặc tả.
