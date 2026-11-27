# Kế hoạch: Lịch dạy và Trang buổi (màn Giáo viên)

> **27/11/2026:** đề nghị sửa đặc tả ở mục 6 đã áp vào `SPEC.md` bản 3.3 (theo bản mới nhất; chỗ đợt sau đổi thì `SPEC.md` thắng).

Tổng hợp ý kiến người dùng ngày 26/11/2026. **Đã duyệt 26/11/2026 (cả 4 đề xuất ở mục 5); đã code cả 3 đợt ở `0.12.50`, chưa chạy test** (chỗ tự quyết: `nhat-ky/LICH-SU.md` "Đợt 0.12.50"). Hình minh họa (dữ liệu giả, bố cục chưa kiểm): `https://claude.ai/artifact/7SpQfVATPUcpd65QqZSpd1`. Khi hình khác tài liệu này thì tài liệu này đúng.

## 1. Menu bên
- "Hôm nay" đổi thành **"Lịch dạy"**.
- "Thư viện chung" đổi thành **"Thư viện"** (mọi vai); "Của tôi" thụt một cấp dưới Thư viện.

## 2. Trang Lịch dạy
- Thứ tự từ trên xuống: **Buổi tới** → **Việc tồn** → **lịch**. Bỏ cột phải (cả lối vào nhanh); lịch rộng hết chiều ngang.
- Lịch mặc định theo **tuần**, có nút chuyển **tháng**.
- Thẻ ca dạy **cao bằng nhau**, thẳng hàng.
- Bấm buổi mở Trang buổi. Chưa dạy, chưa chuẩn bị: nút **Chuẩn bị**. Đã chuẩn bị hoặc đã dạy: nút **Xem** (xem toàn bộ thông tin buổi).

## 3. Lớp của tôi
- Hành trình lớp và các danh sách theo thời gian: **mới nhất ở trên**, cũ dần xuống dưới.

## 4. Trang buổi (thay trang Chuẩn bị)
- Đầu trang: nút **Bắt đầu buổi** cùng hàng với dòng "Theo kế hoạch".
- Bốn tab: **Thông tin · Bài giảng · Hoạt động · Báo cáo**. Bỏ cột phải và khung Live riêng.

### 4a. Thông tin
- **Hình thức** và **Chế độ buổi**: hai danh sách thả, cùng một hàng. Mã vào buổi chỉ hiện khi chọn chế độ Live.
- Một hàng: **Thể loại** (Giáo trình / Tự do) · Giáo trình · Unit · **"Buổi n/m"**. Không thanh tiến độ. n do hệ thống đếm số buổi đã dạy của Unit trong lớp; m là định mức Unit, chưa khai thì 6.
- Giáo trình: gõ `@` chọn lesson, hiện **tên, mục tiêu, nội dung, hoạt động**; giáo viên viết thêm bên dưới.
- Tự do: tự viết, có thẻ điền nhanh (Thuyết trình, Vocab, Reading, Grammar, Writing).
- **Lesson Plan** (thay "Ghi chú chuẩn bị"): trình soạn có đậm, nghiêng, tiêu đề, danh sách, **bôi màu, link, ảnh, audio, video**, `@học sinh` (hiện avatar). Giáo viên và người dạy thay đọc được; không gửi phụ huynh. Ghi chú chuẩn bị đã nhập chuyển vào đây.
- **Buổi trước** (chỉ đọc, một khung): báo cáo buổi trước theo hai phần A, B ở 4d. Bỏ ba thẻ "Buổi trước / Cần lưu ý / Còn dang dở".
- Không có danh sách học sinh ở tab này.

### 4b. Bài giảng
- Ba mục ngang cấp: **Giáo trình · Thư viện · Học sinh** (đổi từ "Sản phẩm học sinh"); mỗi mục thu / thả được.
- Mặc định **trống**, kể cả buổi theo giáo trình; chỉ hiện nội dung đã thêm.
- Thêm set thì **hiện đủ**, không tích chọn.
- Tay kéo **6 chấm** như ở Thư viện; biểu tượng loại tài nguyên (link, video, audio…) đứng trước, trong khung cùng cỡ.

### 4c. Hoạt động
- Mỗi em một hàng: điểm danh, **điểm trên lớp**, **điểm bài về nhà** (thang 10, giáo viên tự đánh giá; bài về nhà là bài giao ở buổi trước), **nhận xét riêng** (không bắt buộc, chỉ vào báo cáo của em đó).
- Điểm danh giữ ba biểu tượng Có mặt / Muộn / Vắng (SPEC 16; hình minh họa vẽ danh sách thả là sai).

### 4d. Báo cáo
- **A. Gửi phụ huynh:** Nhận xét chung (`@học sinh` hiện avatar); Bài tập về nhà; nút sao chép thành văn bản để dán Zalo (ảnh / PDF làm sau).
- **B. Nội bộ:** Vấn đề và Kiến nghị.
- Ô "Đã dạy xong lesson"; số liệu điểm danh tự lấy từ tab Hoạt động.
- Chưa viết báo cáo thì hiện ở Việc tồn.

## 5. Đề xuất đã duyệt (phát hiện khi đối chiếu mã)
1. Lesson trong giáo trình hiện **chỉ có mã, bài chính, set**, chưa có mục tiêu / nội dung / hoạt động. Đề xuất: thêm ba ô vào lesson, Học vụ nhập; để trống thì chỉ hiện tên và danh sách tài nguyên.
2. Trang **"Sau buổi"** đang có điểm danh, bài về nhà, điểm kiểm tra, nhận xét, bài đã dạy, sản phẩm, gửi phụ huynh, Chốt buổi. Đề xuất: **gộp vào tab Hoạt động và Báo cáo**; giữ đã làm / chưa làm cạnh điểm bài về nhà, giữ cột điểm kiểm tra ở buổi kiểm tra, giữ sao chép / chia sẻ ảnh từng em; "Bài đã dạy" và **Chốt buổi** ở tab Báo cáo.
3. **Lesson plan trong bài giảng** (của người soạn course, SPEC 6.12): giữ nguyên; Lesson Plan của buổi là phần riêng.
4. Ô Nội dung theo giáo trình **điền sẵn `@lesson` theo kế hoạch** của buổi, giáo viên đổi được.
5. Giả định khác: Hình thức giữ ba lựa chọn (tại lớp / từ xa / kết hợp); "Buổi hôm nay", mã và QR khi đang dạy xem ở lịch và Trang buổi.

## 6. Khác đặc tả (đề nghị sửa SPEC; chưa sửa `SPEC.md`)
- §15, §16: "Hôm nay" thành "Lịch dạy", thêm lịch tháng, bỏ lối vào nhanh.
- §16.1: hai phần và cột phải thành bốn tab; ghi chú chuẩn bị thành Lesson Plan; bỏ tích chọn tài nguyên trong set; Bài giảng mặc định trống.
- §18: thêm điểm trên lớp, điểm bài về nhà thang 10, báo cáo buổi hai phần.

## 7. Chia đợt (mỗi đợt một lệnh "code")
- **A:** menu, trang Lịch dạy, thứ tự Hành trình lớp.
- **B:** Trang buổi bốn tab, Thông tin, Bài giảng (dữ liệu mới: thể loại, nội dung, Lesson Plan, ba ô của lesson).
- **C:** Hoạt động, Báo cáo, gộp Sau buổi (dữ liệu mới: điểm trên lớp, bài tập về nhà, Vấn đề và Kiến nghị).
