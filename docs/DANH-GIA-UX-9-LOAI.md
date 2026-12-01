# Đánh giá UI/UX 9 loại tài nguyên (bản 0.12.116, 01/12/2026)

> Chấm mới, không dùng điểm cũ. Một người đánh giá (Claude). Chưa thử với giáo viên.

## 1. Cách làm
- App build chạy ở cổng riêng 5273 / 8987, một giáo viên mới, mỗi loại một tài nguyên mẫu nhỏ.
- Chụp thư viện, tạo, xem, chi tiết, sửa, dạy ở 1366 × 768 và 1024 × 768. Đo vùng bấm, đè nhau, tương phản, viền tiêu điểm bằng mã.
- Thử thao tác: tạo cả 9 loại; để trống tên; Ctrl+S; lưu khi mất mạng; rời màn khi chưa lưu; hai thẻ cùng sửa (Audio, Link, Map tour, Bài app); thoát màn dạy.

## 2. Cách chấm
Mỗi tiêu chí bắt đầu từ 10, trừ theo lỗi: **nặng −3** (mất dữ liệu, chặn việc), **vừa −1,5**, **nhẹ −0,5**. Điểm loại = trung bình 5 tiêu chí đo được.

| Mã | Tiêu chí | Đo được |
|---|---|---|
| A | An toàn dữ liệu | Có |
| B | Ít tốn công | Có |
| C | Soát lỗi: nhất quán, rõ ràng | Có |
| D | Tiếp cận | Một phần (chưa thử trình đọc màn hình, cảm ứng) |
| E | Phản hồi, trạng thái, tốc độ | Một phần (tốc độ chỉ đo trên máy) |
| – | Từ 90% giáo viên tự làm được | **Chưa đo** (cần người dùng thật) |
| – | SUS từ 80 | **Chưa đo** (cần người dùng thật) |

## 3. Bảng điểm
| Loại | A | B | C | D | E | Điểm |
|---|---|---|---|---|---|---|
| Bài app | 10 | 9,5 | 7 | 7,5 | 10 | **8,8** |
| Link | 7 | 10 | 8 | 9 | 9,5 | **8,7** |
| Hình ảnh | 7 | 9,5 | 6 | 9 | 9,5 | **8,2** |
| Map tour | 7 | 9 | 6 | 9 | 10 | **8,2** |
| HTML | 7 | 8,5 | 5,5 | 9 | 9,5 | **7,9** |
| Audio | 7 | 7,5 | 6 | 8,5 | 9,5 | **7,7** |
| Video | 7 | 7,5 | 6 | 8 | 9,5 | **7,6** |
| Reading | 7 | 7,5 | 4,5 | 8,5 | 10 | **7,5** |
| PDF | 2,5 | 8 | 4 | 7,5 | 9,5 | **6,3** |
| **Trung bình** | 6,8 | 8,6 | 5,9 | 8,4 | 9,7 | **7,9** |

## 4. Lỗi chung và điểm trừ
| Lỗi | Tiêu chí | Trừ | Loại bị |
|---|---|---|---|
| Hai thẻ cùng sửa: bản lưu sau đè bản trước, không báo | A | 3 | Mọi loại trừ Bài app (thử Audio, Link, Map tour; loại khác suy từ mã) |
| Hộp "Xem" không có "Dạy", "Sửa" | C | 0,5 | Cả 9 |
| "Xem trước toàn màn hình" thực chất là "Dạy" | C | 0,5 | Mọi loại trừ Link |
| Để trống tên: nút Lưu mờ hoặc không lưu, không nói lý do | C | 0,5 | Mọi loại trừ Bài app (chưa thử Bài app) |
| Ctrl+S không lưu | C | 0,5 | Audio, Video, Hình ảnh, Reading, Map tour, Link, HTML |
| Mất mạng: thông báo cho giáo viên có chữ `npm run dev:server` | C | 0,5 | Mọi loại trừ Bài app |
| Ô chọn trên thẻ 13 × 13 px, chồng vùng "Xem" | D | 0,5 | Cả 9 |
| Chữ tương phản thấp: nhãn "Riêng tư" 3,2:1, nhãn loại 4,3:1 (chuẩn 4,5:1) | D | 0,5 | Cả 9 |
| Từ thẻ tới màn dạy cần 2 lần bấm (⋯, Dạy) | B | 0,5 | Bài app, PDF, Audio, Video, Hình ảnh, Reading |
| "Xem khi dạy" khóa cho tới khi Lưu | B | 1,5 | Audio, Video, Reading |
| Hộp "Xem" không giống khi dạy (tệp gốc hoặc biểu tượng) | C | 1,5 | Audio, Video, Hình ảnh, Reading, Map tour |
| Chỉ báo "đã lưu / chưa lưu" bằng trạng thái nút | E | 0,5 | Audio, Video, Hình ảnh, Link, HTML |

Map tour cũng cần 2 lần bấm tới màn dạy (trừ 0,5 ở B).

## 5. Lỗi riêng từng loại
- **Bài app:** trang Chi tiết không có "Dạy" (C −1,5); thoát màn dạy về Thư viện, loại khác về trang Chi tiết (C −0,5); nút trong trình soạn nhỏ, ví dụ 14 × 13 px (D −1,5). Mất mạng báo "đã giữ trên máy", thẻ thứ hai chỉ xem: tốt.
- **HTML:** không có "Dạy" ở thẻ và trang Chi tiết (C −1,5); ghi chú gọi là "Storyline" trong khi loại tên "HTML" (C −0,5); đổi gói của mục thường phải tải thành mục mới (B −1,5).
- **PDF:** màn đặt ô mất mạng kẹt "Đang lưu…", có mạng lại vẫn không tự lưu (A −3); không kiểm phiên bản, suy từ mã, chưa thử (A −3); màn thông tin mất mạng vẫn ghi "Tự lưu" (A −1,5); tạo xong ở lại danh sách, thêm 3 lần bấm mới tới màn đặt ô (B −1,5); hai màn sửa nối nhau (C −1,5); "Xóa ô trống" đè công cụ ở 1366 và 1024 (C −1,5); khung "Thử nhanh" trong sản phẩm (C −0,5); thanh dạy xuống hai hàng (C −0,5); nút ✕ 16 px, ô tích màn dạy cao 19 px, chữ đáp án tương phản 3,5:1 (D −1,5); khi đã lưu không có chữ báo (E −0,5).
- **Audio:** trang sửa một cột dài khoảng 1600 px (B −0,5); thanh thời gian cao 9–11 px (D −0,5).
- **Video:** trang sửa dài khoảng 1550 px (B −0,5); thanh thời gian và mốc 16–20 px (D −1).
- **Reading:** mở "Tạo mới" là sinh mục "Reading mới", bỏ dở vẫn còn (B −0,5); nút Lưu khác kiểu, khác chỗ (C −0,5); nút ← về "Của tôi" thay vì trang Chi tiết (C −0,5, theo mã); thanh đầu xuống hai hàng ở 1024 (C −0,5); ô tên không có viền tiêu điểm (D −0,5).
- **Map tour:** sinh mục "Map tour mới" ngay khi chọn (B −0,5).

## 6. Giới hạn
- Chưa có khóa AI: chức năng tạo script, quiz, ảnh, chấm bài không đánh giá.
- Bản đồ dùng nền trơn giả, không đánh giá hình ảnh bản đồ.
- Chưa thử: màn dạy trong buổi học, cảm ứng, máy chiếu, mạng lớp, trình đọc màn hình, giao diện tối, Core Web Vitals.
- Khung xem PDF trống trong trình duyệt chụp tự động: không tính là lỗi.
- Dữ liệu mẫu nhỏ; bài dài có thể lộ thêm lỗi.
- Theo mã, chưa thử: trong buổi, "Xem" PDF và Ảnh mở tệp gốc ở thẻ mới (không tính điểm).
