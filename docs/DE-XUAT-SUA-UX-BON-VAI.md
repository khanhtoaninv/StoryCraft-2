# Đề xuất: kế hoạch sửa UI/UX theo bốn vai (bản 1, phiên 47, 24/11/2026)

Trạng thái: **chờ duyệt**. Gom từ bốn báo cáo đánh giá trên bản `0.12.16`, dữ liệu demo bước 5:
- Giáo viên 4.4/10: https://claude.ai/artifact/93bwyCShJJaAu7Kw5oFDit
- Điều hành 5.5/10: https://claude.ai/artifact/SYRpwq92LQygHzxe2sMeSw
- Học vụ 4.8/10: https://claude.ai/artifact/QwvaTRsTQtY9VTrpF6i8HY
- Admin 3.1/10: https://claude.ai/artifact/MgTeLfNr84pyGyxTY53rQx

## 1. Chẩn đoán chung
Lớp, buổi, bài giảng và thư viện chưa nối thành một chuỗi; mỗi vai chỉ thấy một khúc.
- Giáo viên: buổi chỉ chứa tên một bài; không chọn được bài cụ thể, không gắn tài nguyên; thư viện tách khỏi lớp.
- Điều hành: thấy "hết bài", "chưa chốt" nhưng không xử lý được tại chỗ; chỉ nhìn theo lớp, thiếu theo giáo viên và theo ngày.
- Học vụ: không biết giáo trình đang chạy ở lớp nào, lớp nào sắp hết bài; giáo trình không ghi số buổi.
- Lỗi lặp nhiều vai: "Mở" ở Thư viện vào trình soạn bài đã duyệt của người khác (sửa thẳng, không qua duyệt); địa chỉ gốc ra màn soạn bài trống với Điều hành, Học vụ, Admin.

## 2. Các đợt sửa (thứ tự đề nghị)

### Đợt S0 · Chặn lỗi và gọn luồng (trong mốc 12, không cần sửa đặc tả)
1. Thư viện: chỉ người soạn thấy "Mở" (trình soạn); người khác thấy "Xem" (chạy bài) và "Nhân bản về Của tôi". Sửa bài đã duyệt chỉ qua "Bản mới" và hàng chờ.
2. Địa chỉ gốc và nút về trang đầu đưa mỗi vai về trang đầu của vai (`homeOf`).
3. "Lớp của tôi": bỏ thẻ cũ (Mở buổi, Học sinh, Đồng ý, Của lớp, Buổi học), thay bằng thẻ lớp tóm tắt (buổi kế, tiến độ, học sinh cần chú ý) dẫn vào Trang lớp. Bỏ "Mở buổi" ngoài lịch.
4. Ghi sổ bù: buổi đã qua giờ mà chưa bắt đầu thì giáo viên "Ghi sổ buổi này" (điểm danh, bài về nhà, điểm) và chốt thẳng sang "Đã dạy".
5. Ô "Mốc sau" (13, 15, 16) gom xuống cuối trang hoặc ẩn, không chen giữa luồng.
6. Điều hành: "Xóa lớp" và đổi khối chuyển vào Cài đặt lớp; Nhật ký truy cập viết bằng lời, gộp lượt trùng, lọc theo người / ngày / học sinh.
7. Admin: menu đủ mục (Chờ duyệt, Thư viện, Giáo trình); hỏi lại khi gỡ vai; "Chuyển dữ liệu mốc 11" vào mục Công cụ.
8. Demo: giáo trình đủ bài cho số buổi của lịch (hết "hết bài" giả).

### Đợt S1 · Nối lớp, buổi, bài, thư viện (kéo một phần mốc 14.1 và 13.5 lên)
1. **Trang lớp thành Hành trình:** dòng thời gian theo tuần, cuộn về hôm nay; mỗi buổi là một thẻ: bài và tài nguyên, ghi chú chuẩn bị, kết quả (có mặt, bài về nhà, điểm, ghi chú); buổi đã qua hiện mặc định.
2. **Bộ chọn chung** (bài và tài nguyên) có tìm, lọc theo giáo trình / khối / loại, xem trước; dùng ở ngăn buổi (giáo viên) và giáo trình (Học vụ).
3. **Buổi chứa nhiều mục:** bài theo lộ trình điền sẵn; giáo viên thêm hoặc đổi bài, thêm tài nguyên (thư viện, Của tôi, Của lớp, link), viết ghi chú chuẩn bị (mốc 14 mục 1).
4. **Một lối dạy:** "Bắt đầu buổi" mở bài, mã + QR và thanh buổi (tài nguyên của buổi, kết thúc) cùng lúc; xong quay về ngăn buổi (phần nhẹ của mốc 13 mục 8; thanh công cụ vẽ vẫn ở mốc 13).
5. **Thư viện dạng thẻ:** ảnh bìa, khối, chủ đề, thời lượng, mô tả (Học vụ sửa); "Xem trước"; "Dùng cho buổi…"; "đang dùng ở N lớp" trước khi gỡ.
6. **Tệp:** "Tệp của lớp" gắn được vào buổi; giáo viên tải PDF / video / link vào Của tôi và gửi duyệt; Học vụ tải thẳng vào thư viện. Xem được ở mức mở tệp; chiếu trong khung là mốc 13.

### Đợt S2 · Vận hành theo người và ngày (Điều hành, Học vụ)
1. Tổng quan trường có khối "Hôm nay" (đang dạy, quá giờ chưa bắt đầu, dạy thay); cảnh báo gom theo loại, mỗi loại có việc xử lý: "Nhắc giáo viên chốt", "Báo Học vụ", "Đổi các buổi sang Ôn tập".
2. Trang một giáo viên: lịch tuần, số buổi, chủ nhiệm, dạy thay, buổi chưa chốt; **xếp dạy thay cho một khoảng ngày** (Điều hành chọn, có gợi ý người không trùng giờ).
3. Lịch tuần trường có giáo viên trong ô, lọc theo giáo viên, đánh dấu nghỉ / dạy thay / trùng giờ.
4. Thao tác hàng loạt: chọn nhiều ô ở lưới Lịch và giao bài; chọn nhiều em ở danh sách học sinh (chuyển lớp, in thẻ, xuất).
5. Giáo trình ghi số buổi mỗi lesson (mặc định 1); báo khi gán giáo trình ngắn hơn lịch; trang đầu Học vụ có "Giáo trình đang chạy" (số lớp dùng, lớp gần hết bài).

### Đợt S3 · Sản phẩm của học sinh (cần quyết định đặc tả)
Theo ý người dùng: giáo viên đưa nhanh link học sinh gửi lên vào lớp. Đặc tả hiện ghi ngoài phạm vi "giao bài, thu bài, chấm bài về nhà" (SPEC §2 phần ngoài phạm vi, §18). Đề nghị hẹp: **mỗi buổi có ô "Sản phẩm học sinh"**: giáo viên dán một hoặc nhiều link (tự khớp theo tên em), hiện ở thẻ buổi và hồ sơ học sinh; không giao bài, không chấm trong app. Học sinh tự gửi link qua màn vào buổi: tùy chọn, quyết sau.

### Đợt S4 · Admin chi tiết (ưu tiên thấp)
Trang Trường (số lớp, giáo viên, học sinh, Điều hành; đổi tên, khóa, lưu trữ; tạo trường kèm mời Điều hành); tìm tài khoản bất kỳ theo email (trường, vai, lần đăng nhập cuối; đặt lại mật khẩu, khóa); nhật ký hệ thống (cấp / gỡ quyền).

## 3. Quan hệ với các mốc
- S0, S2 (trừ mục cần đặc tả): làm tiếp trong mốc 12.
- S1: kéo mốc 14 mục 1 (chuẩn bị buổi, thêm tài nguyên) và một phần mốc 13 mục 5, 8 lên trước. Mốc 13 còn: thanh công cụ trình chiếu, chiếu PDF / Storyline / link trong khung, bộ công cụ lớp học. Mốc 14 còn: phần thời gian thực (máy học sinh, bảng lớp, hỏi nhanh, bảng điểm).
- S3: cần sửa đặc tả trước khi làm.
- S4: SPEC đang để "Admin chi tiết để sau"; làm khi người dùng chọn.

## 4. Đề nghị sửa đặc tả (chờ duyệt)
1. Trang lớp là "Hành trình" (thẻ buổi gồm bài, tài nguyên, kết quả, sản phẩm học sinh) — SPEC §16.
2. Thứ tự mốc: kéo "Chuẩn bị buổi" (14.1) lên ngay sau mốc 12 — KE-HOACH-DUNG.
3. Ghi sổ bù: buổi chuyển thẳng "chưa dạy → đã dạy" khi giáo viên ghi sổ mà không bấm bắt đầu — SPEC §16.0.
4. Điều hành xếp dạy thay theo khoảng ngày; trang một giáo viên; Hôm nay của Điều hành — SPEC §11.4 (báo nghỉ của giáo viên vẫn làm ngoài app).
5. Lesson có số buổi; cảnh báo giáo trình ngắn hơn lịch — SPEC §11.5.
6. "Sản phẩm học sinh" dạng link theo buổi (không thu, không chấm) — sửa câu ngoài phạm vi ở SPEC §2 và §18.
7. Thư viện có thông tin mô tả (khối, chủ đề, thời lượng, mô tả) và "đang dùng ở N lớp" — SPEC §11.5.

## 5. Ước lượng
| Đợt | Lượt "code" | Điểm dự kiến sau đợt (GV / ĐH / HV / Admin) |
|---|---|---|
| S0 | 1 | 5.2 / 6.0 / 5.3 / 4.0 |
| S1 | 3–4 | 7.0 / 6.3 / 6.3 / 4.0 |
| S2 | 2–3 | 7.2 / 7.8 / 7.3 / 4.0 |
| S3 | 1 | 7.8 / 7.8 / 7.3 / 4.0 |
| S4 | 1 | 7.8 / 7.8 / 7.3 / 7.0 |
Điểm dự kiến là ước đoán để so sánh, chấm lại thật sau mỗi đợt bằng cùng cách đi thử.
