# Đề xuất nâng chuẩn hóa chữ lên trên 9 / 10

> Bản 1 (phiên 40, 22/11/2026). Tài liệu thảo luận, **chưa duyệt, chưa code**. Nối tiếp đánh giá phiên 40: độ chuẩn 7,5, độ bao phủ 7,5. Các thay đổi chạm `SPEC.md` §7.5 ghi thành "Đề nghị sửa đặc tả" khi duyệt.

## 1. Vì sao chưa tới 9 (gốc rễ)
| # | Gốc rễ | Tiêu chí bị kéo xuống |
|---|---|---|
| G1 | Sàn 24–26 cộng hệ số mật độ làm các bậc dưới dồn: ở Gọn (mặc định) Nhãn = Phụ = 24; ở Rất gọn Thân 26, Lệnh 25, Nhãn 24, Phụ 24 | Co theo ngữ cảnh (7) |
| G2 | Khoảng dòng tiêu đề 1,1–1,15 thấp hơn Apple (1,24–1,26); chữ hoa tiếng Việt có dấu chồng (Ế, Ộ, Ẫ) dễ chạm dòng trên | Khoảng dòng (7) |
| G3 | Độ đậm Thân 400; tvOS dùng Medium cho màn xem xa | Độ đậm (7) |
| G4 | Khoảng cách chữ là hằng theo vai trò, không theo cỡ thật | Khoảng cách chữ (7) |
| G5 | `font-size-adjust` dùng 0,546 chung, chưa đo chiều cao chữ x thật của từng font | Cân font (7) |
| G6 | Chưa có kiểm trên máy chiếu; bản mới nhất chưa chạy test | Kiểm chứng (5) |
| G7 | Rất gọn mà vẫn tràn thì chỉ báo; khi dạy chữ bị cắt | Bao phủ |
| G8 | Note, Script chưa đo mật độ; ô Đúng / Sai lớn, nút loa chưa theo khối; khung Link px | Bao phủ |
| G9 | Màn nhỏ khi dạy (K12) chưa có luật | Bao phủ |
| G10 | Trang tự do: Text chưa vai trò không được hướng dẫn gì | Bao phủ |

## 2. Phương án cho độ chuẩn

### P1 · Khoảng bậc tối thiểu (giải G1)
Sau khi tính cỡ theo công thức hiện có, đi từ dưới lên: **mỗi vai trò ≥ vai trò ngay dưới × hệ số bậc**.

| Cặp | Phụ→Nhãn | Nhãn→Lệnh | Lệnh→Thân | Thân→H3 | H3→H2 | H2→H1 | H1→Lớn |
|---|---|---|---|---|---|---|---|
| Hệ số tối thiểu | 1,08 | 1,04 | 1,04 | 1,15 | 1,12 | 1,15 | 1,20 |

Kết quả (base 32, px ở khung 1080; mũi tên là trước → sau):

| Mật độ | Phụ | Nhãn | Lệnh | Thân | H3 | H2 | H1 | Lớn |
|---|---|---|---|---|---|---|---|---|
| Thoáng | 27,6 | 30,5 | 33,9 | 36,8 | 44,7 | 52,9 | 65,2 | 87,0 |
| Vừa | 24 | 26,6 | 29,4 | 32 | 40 | 48 | 60 | 80 |
| Gọn | 24 | 24 → **25,9** | 25 → **27** | 27,2 → **28** | 35,1 | 42,8 | 54,4 | 72,6 |
| Rất gọn | 24 | 24 → **25,9** | 25 → **27** | 26 → **28** | 30,8 → **32,2** | 38,1 | 49,3 | 65,7 |

- Thoáng và Vừa **không đổi**. Gọn / Rất gọn giữ thứ bậc, đổi lại Thân tăng 0,8–2 px. Rất gọn vì thế tràn sớm hơn một chút; P7 xử lý phần tràn.
- Lý do theo chuẩn: Apple giữ chênh ≥ 1 pt giữa các kiểu kề nhau (Body 17, Callout 16, Subhead 15, Footnote 13) và luôn tách bằng cỡ, không chỉ bằng độ đậm.
- Kiểm: mọi mật độ, mọi base 32–56: thang tăng ngặt, hệ số kề ≥ bảng trên.

### P2 · Khoảng dòng tiêu đề (giải G2)
| Vai trò | Lớn | H1 | H2 | H3 | Nhấn / Thân / Lệnh | Nhãn | Phụ |
|---|---|---|---|---|---|---|---|
| Hiện | 1,10 | 1,15 | 1,20 | 1,25 | 1,35–1,40 | 1,20 | 1,35 |
| Đề xuất | **1,20** | **1,22** | **1,25** | **1,28** | giữ | **1,25** | giữ |
- Gần tvOS (Title 1 76 / 96 = 1,26; Body 29 / 36 = 1,24); thân giữ 1,4 vì dấu tiếng Việt.
- Kiểm: vẽ chuỗi "ẾỀỂỄỆ ỐỒỔỖỘ ẪẤẦ" hai dòng ở mọi vai trò, đo hộp nét chữ (Range rects / canvas `actualBoundingBox`), dòng dưới không chồng dòng trên.

### P3 · Độ đậm cho màn xem xa (giải G3)
- Thân, Lệnh, Phụ: 400 → **500**; Nhấn 600 → **700** (giữ chênh 200 với Thân); Nhãn 600 giữ; tiêu đề giữ.
- Điều kiện: font của theme có bậc 500 / 700 (Inter, Nunito, Lexend đều có). Font không có 500 thì trình duyệt tự làm tròn, không tự in đậm giả (`font-synthesis-weight: none`).
- Lý do: tvOS mặc định Medium; nét 400 ở máy chiếu độ sáng thấp dễ nhòe.
- Có lựa chọn ở cài đặt cỡ gốc: "Màn gần" (giữ 400) / "Chiếu xa" (500, mặc định).

### P4 · Khoảng cách chữ theo cỡ thật (giải G4)
- Thay hằng `track` bằng hàm của cỡ (px ở khung 1080), theo mô hình "Dynamic Metrics" của Inter: track(em) = a + b·e^(c·cỡ), a = −0,0223, b = 0,185, c = −0,1745 (**cần đối chiếu số với trang gốc rsms.me/inter/dynmetrics trước khi code**).
- Kẹp trong [−0,022; +0,01] em. Font khác Inter dùng cùng hàm nhân 0,5 (an toàn).
- Chữ hoa toàn bộ (nhãn, `upper`): +0,04 em.

### P5 · Cân chiều cao chữ x đo thật (giải G5)
- Khi tải font của theme: đo `measureText('x').actualBoundingBoxAscent / cỡ` trên canvas → `xh` của font; đặt `font-size-adjust: xh_Inter` (0,546) chỉ khi trình duyệt hỗ trợ; không hỗ trợ thì nhân cỡ với 0,546 / xh.
- Lưu kết quả đo trong bộ nhớ phiên, không lưu vào course.
- Kiểm: ba theme, cùng vai trò: chiều cao chữ x lệch ≤ 3 %.

### P6 · Kiểm chứng (giải G6)
1. Chạy test `0.10.25`–`0.10.26`, sửa đỏ.
2. **Bộ ảnh chuẩn** (kiểm trình duyệt): mỗi kịch bản K1–K28 chụp một ảnh và đo 7 điều kiểm của §15 (sàn, thứ bậc, không tràn, không ngắt giữa từ, anh em cùng cỡ, tương phản, chiều cao chữ x) + 2 điều mới (khoảng bậc P1, dấu không chồng P2).
3. **Kiểm trên máy chiếu** (người dùng, một lần): 1080p, phòng thật, khoảng cách người xa nhất theo DISCAS; phiếu 10 câu (đọc được Phụ / Nhãn ở hàng cuối? phân biệt Thân / Lệnh? dấu tiếng Việt rõ?). Ghi vào `KIEM-THU-TAY.md`.

## 3. Phương án cho độ bao phủ

### P7 · Tràn ở Rất gọn (giải G7)
- **Khi soạn:** báo tràn kèm hai nút: "Tách Task tại đây" (chuyển phần dưới sang Task mới ngay sau) và "Cho cuộn khi dạy".
- **Khi dạy:** khung tràn thì **cuộn dọc** trong Block gốc (thanh cuộn mảnh, chỉ hiện khi tràn); **không bao giờ cắt mất chữ**. Card / Quiz Card đang tràn riêng thì cuộn trong card.
- Lý do: Apple không cắt chữ, nội dung dài thì cuộn; thứ bậc (P1) không phải hy sinh.

### P8 · Phủ nốt các khối còn thiếu (giải G8)
- Note, Script: dùng `useDensity` như Task (đo ở khung 3:4 và toàn màn); A− / A+ là chỉnh tay mật độ.
- Ô Đúng / Sai lớn, nút loa, nhãn Audio / Video: chế độ 2 (`useBox2`), anh em cùng cỡ.
- Khung Link, menu liên kết: đổi px sang `u` × vai trò Nhãn / Phụ (bỏ tự quyết 0.10.21 "giữ px").

### P9 · Màn nhỏ khi dạy (giải G9; luật nay, code ở mốc 12)
- Đo cỡ thật trên màn: Thân hiển thị = roleSize × u × tỉ lệ khung trên màn (px CSS).
- Thân hiển thị < **16 px CSS** (Apple iOS Body 17 pt) thì chuyển **chế độ đọc**: Block gốc xếp một cột (màn 2 / 3 / lưới xếp dọc theo thứ tự), bỏ ép khung 16:9, cuộn dọc; chữ theo thang ở base 16 px CSS.
- Đặc tả ghi luật ngay để thang không phải đổi lại ở mốc 12.

### P10 · Trang tự do (giải G10)
- Text chưa có vai trò trên trang tự do: Panel hiện **gợi ý vai trò gần nhất** theo cỡ đang dùng ("Gần Tiêu đề 1 · Áp") và cảnh báo dưới sàn 24. Không tự đổi (giữ chế độ 3).

### P11 · Hoàn tất danh sách kịch bản
Thêm vào bảng K:
- **K29** Bảng (DocBlock `table`) và danh sách lồng: ô bảng = Thân, tiêu đề cột = Nhãn; danh sách cấp 2 = Thân, thụt lề 1,2 em.
- **K30** Chữ số và ký hiệu toán (phân số, mũ): số `tabular-nums`, chỉ số trên / dưới 0,7 em.
- **K31** Nhiều ngôn ngữ trong một Task (Việt / Anh / chữ không Latin): font dự phòng cùng chiều cao chữ x (P5).
- **K32** Phóng to Block cấp 2, Quiz, ảnh card (đợt 0.10.23–24): chữ trong khung phóng tính mật độ theo khung phóng, không phóng hình học.

## 4. Điểm dự kiến sau khi làm
| Tiêu chí | Nay | Sau | Phương án |
|---|---|---|---|
| Thang, vai trò có tên | 9 | 9,5 | P1 |
| Độ đậm | 7 | 9 | P3 |
| Khoảng dòng | 7 | 9 | P2 |
| Khoảng cách chữ | 7 | 9 | P4 |
| Co theo ngữ cảnh | 7 | 9,5 | P1, P7 |
| Đọc được | 8 | 9 | P1, P3 |
| Cân chiều cao chữ x | 7 | 9 | P5 |
| Kiểm chứng thực tế | 5 | 9 | P6 (cần người dùng kiểm máy chiếu) |
| **Độ chuẩn** | **7,5** | **≈ 9,1** | |
| **Độ bao phủ** | **7,5** | **≈ 9,2** | P7–P11 (P9 mới là luật, code ở mốc 12) |

Không tới 9 nếu thiếu: kiểm máy chiếu thật (P6.3) và P7 (cuộn thay cắt).

## 5. Thứ tự làm đề xuất (mỗi dòng một lần "code")
1. P6.1 chạy test hiện có (không code).
2. P1 + P2 + P3: một đợt, chỉ đổi `typeScale.ts` và token `type` của 3 theme. Rủi ro thấp; course mới mới có token nên course cũ không đổi.
3. P7: cuộn khi dạy, nút "Tách Task tại đây".
4. P8: Note / Script mật độ, chế độ 2 cho phần còn thiếu, khung Link.
5. P4 + P5: khoảng cách chữ theo cỡ, đo chiều cao chữ x.
6. P10 + P11 + P6.2: gợi ý trang tự do, kịch bản K29–K32, bộ ảnh chuẩn.
7. P6.3 kiểm máy chiếu (người dùng). P9 ghi đặc tả, code ở mốc 12.

## 6. Đã chốt (người dùng, phiên 40)
1. **Độ đậm mặc định giữ 400** (Thân, Lệnh, Phụ). Tùy chọn "Chiếu xa" (500 / Nhấn 700) có nhưng **tắt sẵn**, người soạn bật ở cài đặt cỡ gốc. Sửa P3 theo đó.
2. **Cuộn khi dạy: chỉ khi người soạn bật** ("Cho cuộn khi dạy", mặc định tắt). **Ngoại lệ: khung Link trong app tự bật cuộn**. Tắt thì tràn vẫn chỉ báo khi soạn như hiện nay. Sửa P7 theo đó.
3. **Khung Link bỏ "giữ px" (tự quyết):** đổi sang đơn vị `u` × vai trò (Nhãn / Phụ), cùng thang với chữ bài giảng. Lý do: khung Link nằm trong bài giảng nên phải cùng thước đọc xa; px cứng làm chữ không đổi theo khung 16:9 / 9:16 / base.
4. **Ngưỡng 16 px CSS chuyển chế độ đọc: đồng ý** (P9; luật ghi đặc tả, code ở mốc 12).
5. **Mốc (tự quyết):** làm **trong mốc 10**, đợt 24–29, bản `0.10.27`…, đúng thứ tự mục 5 (P1+P2+P3 → P7 → P8 → P4+P5 → P10+P11+P6.2 → kiểm máy chiếu). Lý do: cùng hạ tầng thang chữ đợt 14–23, tách mốc riêng phải dựng lại kiểm hồi quy.
