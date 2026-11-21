# Kế hoạch kiểm tay đợt 8, 9, 10 (bản `0.10.13`)

> Mục đích: người dùng tự kiểm những gì test tự động không thấy được (cảm giác, bố cục, âm thanh, máy chiếu). Ghi kết quả vào cột "Kết quả": Đạt / Lỗi (kèm mô tả) / Không rõ.
> Trạng thái test tự động: đơn vị đạt; trình duyệt 568 đạt, 2 đỏ (mục C5, C6 dưới đây). Hai mục đó nên kiểm tay trước để biết lỗi ở mã hay ở test.

## Kết quả kiểm tay đã đồng bộ (21/11/2026, doc Claude Docs `DHgMpUBsRiGBqKfzX3ACUX`, rev 34)
- Đạt (người dùng tick): Chuẩn bị, A1–A15, B1–B7. Không có mục nào ghi lỗi.
- Chưa tick (chưa kiểm): B8–B20, C1–C12, D1–D4. C5, C6 vẫn ưu tiên (Claude đã tự kiểm ảnh: không phải lỗi chức năng, đã sửa ở 0.10.14).
- Claude tự kiểm ảnh còn 3 lỗi giao diện: thanh công cụ đè dòng cuối bài đọc (Ghim cạnh), thẻ "False" bị cắt (Ghim cạnh, đã chừa rộng ở 0.10.14 nhưng course mẫu vẫn cắt), tô từ khóa trùng màu tô bằng chứng (đã đổi gạch chân ở 0.10.14).

## 0. Chuẩn bị
- Chạy app bản `0.10.13` (số bản hiện ở thanh trên, đối chiếu).
- Mở course mẫu (`docs/vi-du/course-mau.json`). Tạo một Bài học (Layer Bài học) mới tên "Reading thử".
- Bài đọc mẫu (dán vào Task chung ở phần B):
  `A Giant pandas live in the mountains of central China. The forests are cool.`
  `B Pandas eat bamboo for about twelve hours a day. They also sleep a lot.`
- Đề mẫu cho phần A: xem từng mục bên dưới.
- Máy: một cửa sổ rộng (16:9) và một khung dọc (9:16) để kiểm Ghim cạnh.

## A. Đợt 8: "+ Task từ nội dung…" (bộ nhận dạng)
Cách mở: Panel của Bài học, nút "+ Task từ nội dung…".

| # | Dán vào ô | Mong đợi | Kết quả |
|---|---|---|---|
| A1 | Ô trống, bấm gợi ý | Báo "chưa nhận ra", không tạo gì | |
| A2 | `Choose the correct answer.` / `1. What colour is the sky?` / `A. blue*` / `B. green` / `C. red` | Gợi ý đầu: Chọn một đáp án. Có 1–3 thẻ gợi ý, thẻ đầu điểm cao nhất | |
| A3 | Như A2 nhưng 2 đáp án có `*` | Gợi ý Chọn nhiều | |
| A4 | Đoạn đọc 3 câu + `1. Ben has a dog. T` / `2. Max is black. F` / `3. … NG` | True / False / Not Given; bài đọc tách vào ô Bài đọc | |
| A5 | `I ___ ten years old.` / `She ___ my friend.` | Điền chỗ trống | |
| A6 | `seven, brush, breakfast` + câu có `___` | Khung từ; mỗi chỗ trống lấy một từ | |
| A7 | `Match.` / `apple - quả táo` / `book - quyển sách` | Nối cặp | |
| A8 | Hai đoạn A, B + tiêu đề `i.` `ii.` | Nối tiêu đề với đoạn | |
| A9 | `Food: rice, bread` / `Drinks: milk, juice` | Phân loại | |
| A10 | `She go to school. → She goes to school.` | Tìm và sửa lỗi | |
| A11 | Một câu `I go to school by bike.` | Sắp từ | |
| A12 | `Listen and choose.` + câu hỏi A/B/C | Nghe và chọn | |
| A13 | Đề thật của bạn (lấy từ giáo trình đang dạy), ít nhất 5 đề khác dạng | Ghi: đề nào nhận sai / không nhận; ghi lại để chỉnh luật | |
| A14 | Chọn một thẻ gợi ý | Mở hộp "Điền nội dung" đã điền sẵn; bấm Tạo ra Task đúng dạng; Task có thẻ gợi ý và nhãn cấp (Tiểu học…/IELTS) | |
| A15 | Mở lại ô nội dung trong cùng phiên | Nội dung vừa dán còn nhớ (thẻ nhớ trong phiên) | |

## B. Đợt 9: Task chung và ký hiệu
### B1. Tạo Task chung
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| B1 | Trong Bài học, thêm Task, bật "Task chung", chọn vai trò Reading, dán bài đọc | Task chung hiện icon sách + nhãn vai trò trong danh sách | |
| B2 | Đặt chế độ Ghim cạnh, rồi Khung nổi, rồi Thay khung | Ba chế độ lưu được, Panel hiện đúng giá trị | |
| B3 | Thêm 3 Task thường (Chọn, Điền, Nối) | Số tự đánh 1, 2, 3; Task chung không chiếm số | |

### B2. Ký hiệu số / icon
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| B4 | Đặt Task thứ 2 thành icon "Warm up" | Số còn lại không lệch: Task thường tiếp theo vẫn đếm liên tục | |
| B5 | Thử đủ 8 icon | Mỗi icon hiện đúng ở menu bên phải khi dạy, nhận ra được | |
| B6 | Đặt số tay cho một Task (ví dụ 5) | Các Task sau đếm tiếp từ 6 | |
| B7 | Task cũ (course cũ, chưa có ký hiệu) | Vẫn đánh 1, 2, 3 như trước | |

### B3. Dạy bằng Task chung (chế độ Dạy / Trình chiếu)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| B8 | Mở Bài học | Vào Task thường đầu tiên, không vào Task chung | |
| B9 | Bấm icon Task chung ở menu phải (một chạm) | Task chung hiện; bấm lần nữa thì đóng | |
| B10 | Ghim cạnh, đổi sang Task khác | Task chung vẫn ở lại bên trái, bài đọc không nhảy | |
| B11 | Khung nổi / Thay khung, đổi Task | Task chung đóng theo | |
| B12 | Giáo viên đổi nhanh chế độ ngay khi dạy (thanh công cụ Task chung) | Đổi được 3 chế độ, không vỡ bố cục | |
| B13 | Khung dọc 9:16 + Ghim cạnh | Tự thành Khung nổi | |
| B14 | A− / A+ | Chữ to nhỏ trong 0,7–2 lần; giữ cỡ khi đổi Task | |
| B15 | Nút Nhảy đoạn | Cuộn tới đoạn A / B đúng | |
| B16 | Task chung có audio, đang phát, ghim cạnh rồi đổi Task | Âm không bị cắt | |
| B17 | Esc / nút ✕ | Đóng Task chung trước, bấm tiếp mới đóng thứ khác | |
| B18 | Đóng Bài học | Task chung đóng theo, âm dừng | |
| B19 | Alt ↑ / ↓ | Bỏ qua Task chung | |
| B20 | Máy chiếu thật, ngồi xa 3–4 m | Chữ đọc được; icon, thanh công cụ không quá nhỏ | |

## C. Đợt 10: Liên kết Task ↔ Task chung
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| C1 | Task Chọn một: đặt vai trò Reading (ô "Vai trò" trong Panel) | Task tự gắn vào Task chung Reading, kể cả khi sang bài khác có Task chung cùng vai trò | |
| C2 | Task có bằng chứng, khi dạy bấm "Xem bằng chứng" (menu Task…) | Mở Task chung và tô đúng câu bằng chứng; bấm lại thì bỏ tô | |
| C3 | Bấm "Hiện đáp án" | Cũng tô bằng chứng; đổi Task thì bỏ tô | |
| C4 | Task không có bằng chứng | Menu không có lệnh "Xem bằng chứng" | |
| C5 | **Panel, mục Bằng chứng:** chọn một câu hỏi, bấm gán | Phải hiện danh sách các câu (đoạn bài đọc tách câu); bấm một câu gán làm bằng chứng. *(test e2e đang đỏ: danh sách 0 câu — ghi rõ có hiện hay không)* | |
| C6 | **Panel, Task có vai trò "Listening" nhưng bài chưa có Task chung Listening** | Phải thấy ô chọn vai trò, cảnh báo "chưa có", nút "Tạo Task chung trống". *(test e2e đang đỏ: không thấy ô vai trò — ghi rõ)* | |
| C7 | Bật "Tô từ khóa", nhập vài từ khóa | Từ khóa trong bài đọc được tô; tắt thì hết | |
| C8 | Nút "Nghe từng câu" trên Task chung có audio + Script | Phát từng câu, câu đang đọc được tô; Không có Script thì dùng đọc máy (TTS) | |
| C9 | Câu Ghép có bật "Tô đoạn đích": kéo thẻ vào đoạn B | Đoạn B được tô trong Task chung | |
| C10 | Panel: rê chuột lên một đối tượng | Viền sáng trên Sân khấu (§12.2 ý 3), rời chuột thì tắt | |
| C11 | Tô bằng chứng khi theme tối và theme sáng | Màu tô thấy rõ, không chói, chữ đọc được | |
| C12 | Trình duyệt khác Chrome (Safari / Firefox, nếu dùng) | Tô vẫn hoạt động (CSS Highlight API); nếu không hỗ trợ thì ghi lại | |

## D. Dùng thử thật (khoảng 20 phút)
1. Dựng một bài Reading thật từ giáo trình: dán đề vào "+ Task từ nội dung…", tạo 4 Task, một Task chung ghim cạnh.
2. Gán bằng chứng cho 2 câu hỏi.
3. Dạy thử cả bài trên máy chiếu hoặc màn hình lớn; ghi: chỗ vướng, thao tác thừa, chỗ muốn có phím tắt.
4. Ghi các điều muốn đổi để bàn ở "Thảo luận chưa chốt" (ví dụ: gợi ý từng câu mở Task chung và tô chỗ đó, hiện mới có tô cả Task).

## E. Ghi kết quả
- Mục Lỗi: ghi mã mục (ví dụ C5), thao tác, kết quả thấy, kết quả mong đợi, có ảnh chụp càng tốt.
- Sau khi kiểm, báo lại để vào phiên mở "code" sửa; 2 mục C5, C6 ưu tiên cao nhất.
