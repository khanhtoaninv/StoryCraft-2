# Đề xuất: Map tour

Thảo luận 29–30/11/2026. **Đã chốt tách thành loại tài nguyên riêng; 7 điểm và bản phác đã duyệt 30/11/2026. Đã vào `SPEC.md` 3.17 §11.7 "Map tour" (thắng tài liệu này); kế hoạch: [KE-HOACH-MAP-TOUR.md](KE-HOACH-MAP-TOUR.md). Chưa code.**
Bản phác (cần mạng): [ban-phac/map-tour/](ban-phac/map-tour/README.md); chạy `ban-phac/mo-tuong-tac.cmd` rồi bấm "Thử bản đồ 3D" (`http://localhost:8899/map-tour/ban-do-3d.html`).

## 1. Ý tưởng
Tham quan một địa điểm trên **bản đồ 3D, tái hiện không gian**. Là một loại tài nguyên tương tác trong Thư viện (`SPEC.md` §11.7), tách khỏi [Ảnh tương tác](DE-XUAT-ANH-TUONG-TAC.md) (ở đó bản đồ chỉ để định vị).

## 2. Đã chốt
- **Một loại tài nguyên tương tác riêng**, ngang hàng Audio, Video, Reading, PDF, Ảnh tương tác; không thuộc Ảnh (30/11/2026). Bản đồ 3D.
- **Riêng:** loại trong Thư viện (tạo mới chọn "Map tour", không cần tải ảnh), dữ liệu, màn soạn, khung dạy, mục đặc tả, bản phác, nghiệm thu.
- **Chung phần nền** (30/11/2026): thư viện bản đồ vector (MapLibre GL JS, OpenFreeMap, OpenStreetMap, ghi nguồn), tên "Quần đảo Hoàng Sa / Trường Sa (Việt Nam)" do app ghi; chấm quiz; trình soạn chữ, tải ảnh / video, tạo giọng đọc, AI gợi ý câu hỏi. Nền thiếu gì (ví dụ chế độ 3D) thì bổ sung, không đổi cách Ảnh tương tác đang chạy.
- Làm sau Ảnh tương tác.

### 2.1 Bảy điểm đã duyệt (30/11/2026, "Duyệt cả 7 điểm")
1. **Soạn:** xoay bản đồ tới góc ưng ý, bấm "Thêm điểm"; danh sách bên phải kéo đổi thứ tự; nút "Cập nhật góc nhìn".
2. **Giới hạn:** tối đa 30 điểm; mỗi điểm một hoặc nhiều câu quiz.
3. **Máy yếu:** không làm bản đồ riêng, có nút tắt 3D; máy không chạy được bản đồ thì báo rõ.
4. **Góc nhìn:** lưu vị trí, hướng, độ nghiêng, mức phóng theo khung chuẩn 16:10; app tự bù theo cỡ màn.
5. **Thẻ nội dung** nằm bên trái, địa điểm vẫn thấy.
6. **Đợt đầu:** tự tham quan, quiz, ảnh / video thật; để sau ảnh 360°, mô hình 3D, địa hình nổi.
7. **AI gợi ý câu hỏi** từ chữ của các điểm; câu gợi ý lưu rồi mới dùng khi dạy.

## 3. Đã thử trong bản thử cũ (ban-do-3d.html; bản đã duyệt xem mục 6)
- Điểm đánh số trên bản đồ; điểm có quiz khác hình; đã xem / đã làm có ✓.
- Mỗi điểm một góc nhìn (mức phóng, nghiêng, xoay) và một thẻ: ảnh / video, chữ, nút Nghe, quiz.
- Tự tham quan: máy quay bay qua từng điểm; chuyển điểm bằng ◀ ▶, Page Up / Page Down; Toàn cảnh, Làm lại, 3D, Bay quanh, toàn màn hình.
- Tự quyết: thẻ nằm bên trái (thay khung nổi nền đen); tự tham quan dừng ở điểm có quiz chờ trả lời.
- Mẫu Văn Miếu: 8 điểm theo tọa độ OpenStreetMap; chữ, quiz là mẫu, chưa kiểm; chưa có ảnh; đọc bằng giọng của máy nếu có.

## 4. Giới hạn về "tái hiện không gian"
- Dữ liệu OpenStreetMap chỉ dựng khối nhà và bố cục, không có mái, kiến trúc. Bán kính 400 m (29/11/2026): Văn Miếu 309 nhà, 56 có chiều cao / số tầng, 0 có dạng mái; Đại Nội Huế 140 / 14 / 0; Big Ben 182 / 89 / 17.
- Phóng gần hai quần đảo gần như chỉ thấy mặt biển.

## 5. Cách tăng độ giống thật (đang thảo luận)
| Cách | Cần | Lưu ý |
|---|---|---|
| Ảnh, video thật ở từng điểm | tư liệu được phép dùng | rẻ nhất |
| Ảnh 360° | ảnh tự chụp hoặc được phép | cần thêm thư viện xem |
| Mô hình 3D (glTF) đặt lên bản đồ | mô hình từng công trình | tốn công; mô hình cung An Định (CyArk) cấm dùng thương mại; chưa thấy mô hình Văn Miếu miễn phí |
| Địa hình nổi | dữ liệu độ cao | hợp bài địa lý; kiểm giấy phép |

## 6. Bản phác và việc còn lại
- **Bản phác mới** (30/11/2026, màn soạn và khung dạy): [map-tour.html](ban-phac/map-tour/map-tour.html), tự quyết ghi ở README cạnh nó; **đã duyệt 30/11/2026** (gồm 7 tự quyết). Đã đưa vào đặc tả, ghi nghiệm thu, lập kế hoạch; code khi có lệnh.

## 7. Cấu trúc dữ liệu gợi ý
```text
{ v: 1,
  overview: { lat, lng, zoom, bearing, pitch },
  stops: [ { id, name, lat, lng,
             view: { zoom, bearing, pitch },
             info: { media, title, body, audio } } ],
  qtype,
  quiz: [ { id, stop, q, options[4], answer } ] }
```

## 8. Còn phải kiểm trước khi code
- Mạng và máy chiếu của lớp (WebGL, tải bản đồ 3D).
- Giọng đọc tiếng Việt: app tạo tệp âm như Audio, không dựa vào giọng của máy.
