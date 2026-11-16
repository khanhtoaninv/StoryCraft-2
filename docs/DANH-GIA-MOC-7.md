# Đánh giá mốc 7 và đề xuất điều chỉnh thiết kế

Bản nháp ngày 16/11/2026, bản app `0.7.9`. Mỗi mục có: **hiện trạng**, **cách thử**, câu hỏi cần quyết, và ô để bạn ghi **Nhận xét / Đề xuất**. Mục nào đổi hành vi so với đặc tả thì ghi vào "Đề nghị sửa đặc tả" của nhật ký, chờ bạn duyệt, rồi mới code. Cột Ưu tiên (A cao, B vừa, C thấp) là gợi ý ban đầu, bạn sửa tùy ý.

## A. Hành vi đã "tạm đồng ý, sẽ tinh chỉnh khi vào thực tế"

### A1. "Khi mở lại" thuộc từng Task; mở lại bài học luôn vào Task 1 (Ưu tiên: B)
- **Hiện trạng:** mỗi Task có Đặt lại / Giữ nguyên. Đóng rồi mở lại bài học luôn về Task không ẩn đầu tiên, không nhớ Task đang dạy dở.
- **Thử:** mở bài học, sang Task 3, đóng ✕, mở lại.
- **Hỏi:** giáo viên có cần mở lại đúng Task đang dạy dở không?
- Nhận xét / Đề xuất:

### A2. Task không đánh giá hoàn thành (Ưu tiên: B)
- **Hiện trạng:** bỏ `grade.mode`. "Task Quiz" chỉ là cách gọi Task có Quiz Card tính điểm. Menu số Task không có dấu ✓. Task không tổng hợp điểm (§6.9).
- **Hỏi:** khi dạy có cần biết Task nào đã làm xong / điểm bao nhiêu không (đã để mốc sau)?
- Nhận xét / Đề xuất:

### A3. Khung nổi ngoài Task giữ §10.4; trong Task nằm trong khung bài học (Ưu tiên: B)
- **Hiện trạng:** video / ảnh / Note / Script mở từ đối tượng trong Task bị giới hạn trong khung nội dung (tối đa 80 %), toàn màn hình thu về khung nổi trước, ✕ / Esc lần nữa mới đóng.
- **Thử:** mở Video xem nhanh, Note, ảnh phóng to trong Task; thử toàn màn hình, ✕, Esc.
- **Hỏi:** cỡ 80 % và hai bước thoát có ổn không?
- Nhận xét / Đề xuất:

### A4. Layer phụ của Task là khung nổi (Ưu tiên: B)
- **Hiện trạng:** luôn có ✕ dù "Nút ✕" tắt; bỏ qua "Ẩn layer khác"; "Chặn bấm" tắt vẫn không bấm xuyên xuống Task.
- **Hỏi:** có chỗ nào giáo viên cần layer phụ không phải khung nổi?
- Nhận xét / Đề xuất:

## B. Khi dạy

### B1. Focus (Ưu tiên: B)
- **Hiện trạng:** phủ tối cả slide trừ khung nội dung và nút số Task; thanh Task, tên bài, menu trái, nút Focus, ✕ bị phủ. Tắt bằng bấm vùng phủ hoặc Esc. Bật sẵn theo "Focus bật sẵn" của Khung chung.
- **Hỏi:** dưới Focus có nên vẫn thấy thanh Task (Hiện đáp án, Làm lại) không?
- Nhận xét / Đề xuất:

### B2. Khung nội dung sát mép slide (Ưu tiên: A, hạn chế đã biết)
- **Hiện trạng:** tên bài, menu trái, thanh Task không còn chỗ, chưa xử lý (course mẫu có lề nên không thấy).
- **Thử:** kéo khung nội dung của layer bài học sát mép slide, rồi xem trước.
- **Hỏi:** khóa lề tối thiểu, hay tự co khung, hay đặt các nút chồng lên trong khung?
- Nhận xét / Đề xuất:

### B3. Lesson plan, Take note khi dạy (Ưu tiên: B)
- **Hiện trạng:** Lesson plan chỉ đọc, phủ kín khung, thanh Task tạm ẩn, Esc không rời (rời bằng bấm lại hoặc bấm số Task). Take note chỉ chữ, tự lưu 0,5 giây, lưu trên máy (IndexedDB), không vào tệp xuất, không hoàn tác bằng Ctrl Z của app.
- **Thử:** viết Take note, tải lại trang, nhân bản course, xuất / nhập lại.
- **Hỏi:** Take note chỉ chữ và Lesson plan chỉ đọc khi dạy đã đủ chưa?
- Nhận xét / Đề xuất:

### B4. Phím và điều hướng Task (Ưu tiên: C)
- **Hiện trạng:** Alt + ↑ / ↓ đổi Task, không quay vòng, không chạy khi khung đang toàn màn hình. Esc lùi từng tầng và không đóng bài học.
- **Hỏi:** có cần phím số / mũi tên khác để đổi Task không?
- Nhận xét / Đề xuất:

## C. Soạn trên màn thao tác

### C1. Block gốc không phải một cấp chọn (Ưu tiên: B)
- **Hiện trạng:** bấm đối tượng trong Task chọn thẳng đối tượng; bấm chỗ trống thì bỏ chọn (Panel hiện Task). Block gốc chỉ chọn qua cây hoặc nút "Chọn Block gốc".
- **Hỏi:** có lúc nào cần chọn Block gốc nhanh hơn không?
- Nhận xét / Đề xuất:

### C2. Mẫu bố cục Block gốc và mẫu Task (Ưu tiên: B)
- **Hiện trạng:** 8 mẫu bố cục (1 màn; 2 màn 30/70, 40/60, 50/50, 60/40, 70/30; 3 hàng; lưới 2×2); 7 mẫu Task hệ thống. Đổi số màn thì hỏi; áp mẫu Task luôn hỏi. Mẫu Listening dùng nút Audio chưa có tệp, nên chưa có script.
- **Hỏi:** thiếu mẫu / bố cục nào? Mẫu nào nên đổi nội dung mặc định?
- Nhận xét / Đề xuất:

### C3. Cây thanh bên lồng Task (Ưu tiên: B)
- **Hiện trạng:** layer bài học › Lesson plan, Take note › Task › Block / đối tượng; layer phụ của Task ngay dưới Task đó. Nút thao tác của dòng Task chỉ hiện khi rê chuột. Chuyển đối tượng sang Task khác chỉ qua Panel ("Chuyển sang Task…"), chưa kéo trong cây.
- **Hỏi:** có cần kéo đối tượng giữa các Task trong cây không?
- Nhận xét / Đề xuất:

### C4. Chèn đối tượng vào Task (Ưu tiên: B)
- **Hiện trạng:** chèn từ thanh công cụ vào luồng của Block đang chọn (không chọn thì vào màn cuối); công tắc "Chèn dạng tự do" nhớ theo máy.
- **Hỏi:** mặc định "vào luồng" có đúng thói quen soạn không?
- Nhận xét / Đề xuất:

### C5. Giữ ngữ cảnh khi đổi Task (Ưu tiên: C)
- **Hiện trạng:** đối tượng cùng loại, cùng tên ở Task mới được chọn tiếp; không có thì chọn cả Task và báo ngắn.
- Nhận xét / Đề xuất:

## D. Panel card theo cấp (đợt 7.7)

### D1. Độ dài Panel Quiz Card (Ưu tiên: A, chờ quyết)
- **Hiện trạng:** cấp card dài 2,5–3,0 màn (mục tiêu ≤ 2; trước đó 5,4). Content Card đạt 2,0.
- **Đề xuất sẵn:** gập sẵn thêm mục (Phần, Chấm), hoặc đưa "Chấm" xuống cấp riêng.
- **Hỏi:** chọn hướng nào, hay chấp nhận 2,5–3,0?
- Nhận xét / Đề xuất:

### D2. Ba cấp Card › Câu › Đáp án và Esc (Ưu tiên: B)
- **Thử:** bấm đáp án trên màn thao tác, bấm ‹ › đổi câu, nhấn Esc, bấm đường dẫn.
- **Hỏi:** có cấp nào thừa / thiếu không? Có thao tác nào phải đi vòng không?
- Nhận xét / Đề xuất:

### D3. Các thay đổi nhỏ đã tự quyết ở 0.7.9 (Ưu tiên: C)
- Gộp "Gợi ý, giải thích, điểm"; Flashcard giữ "Riêng của dạng"; Panel Số câu / Điểm / Tiến độ chỉ có công tắc; cấp con không hiện dòng đầu đối tượng.
- Nhận xét / Đề xuất:

### D4. Chưa áp mô hình theo cấp cho Quiz đối tượng và đối tượng cơ bản (Ưu tiên: B)
- **Hiện trạng:** Panel Quiz đối tượng, Hình, Text… vẫn dài một cột.
- **Hỏi:** có làm ở mốc 7 không, hay để mốc sau?
- Nhận xét / Đề xuất:

## E. Dữ liệu và độ ổn định

### E1. Course cũ bản 3 sang bản 4 (Ưu tiên: B)
- **Hiện trạng:** Task Quiz bản 3 thành Task thường có Nút mở layer chứa Quiz Card; đối tượng chung của layer bài học bản 3 được giữ nhưng không vẽ, không cho thêm.
- **Hỏi:** có course thật cần nhập từ bản 3 không? Cách chuyển có làm mất ý đồ không?
- Nhận xét / Đề xuất:

### E2. Kiểm không ổn định (Ưu tiên: C)
- `m2-editor` "Ctrl C / V / D / X" đỏ một lần ở lượt đầy đủ `0.7.8`, chạy lại thì xanh. Chưa rõ nguyên nhân; theo dõi.

### E3. Xóa course không xóa Take note (Ưu tiên: C)
- Hết 30 ngày xóa hẳn thì Take note mồ côi nằm lại trong kho. Nhập lại tệp có cùng id course thì ghi chú cũ hiện lại.
- Nhận xét / Đề xuất:

## F. Việc nhìn thấy khi dùng thật (bạn thêm)
Viết ở đây mọi điều thấy vướng khi dùng thật mà các mục trên chưa có. Mỗi điểm: ở đâu, thấy gì, mong muốn thế nào.

1.
2.
3.
