# Bản phác Ảnh tương tác (đã sửa theo 19 điểm duyệt, 30/11/2026)

Đặc tả: `SPEC.md` 3.16 §11.7 "Ảnh tương tác" (**thắng khi lệch**). Còn khác đặc tả vì là bản phác: màu viết cứng thay token, icon menu là ký tự thay bộ icon app, khung dạy chưa theo thang chữ.

Tệp: [anh-tuong-tac.html](anh-tuong-tac.html), chạy được, dữ liệu mẫu trong bộ nhớ, tải lại trang là mất. Mở bằng `../mo-tuong-tac.cmd`
(cần Python; bản đồ cần mạng). Là mã bản phác: đọc để lấy bố cục, nhãn, hành vi; **không phải mã app, không chép mã màu**.
Quy tắc đã chốt: [DE-XUAT-ANH-TUONG-TAC.md](../../DE-XUAT-ANH-TUONG-TAC.md); bối cảnh: [BAN-GIAO-ANH-TUONG-TAC.md](../../BAN-GIAO-ANH-TUONG-TAC.md).

Hai tab ở góc phải: **Khi dạy**, **Tạo và sửa**. Đầu trang có link "Thử bản đồ 3D" (chỉ để chuyển bản phác).

## Tìm trong mã
| Phần | Tên trong tệp |
|---|---|
| Dữ liệu mẫu | `data` |
| Thu phóng ảnh, đặt và kéo icon | `Stage()` |
| Khung dạy, menu | `renderTeach`, `renderMenu` |
| Khung nổi ba loại | `openPin`, `renderPop` |
| Bản đồ vector, tên tiếng Việt | `ISLANDS`, `OWN`, `mapStyle`, `MapView` |
| Màn chọn vị trí | `openPicker`, `pickInfo`, `readPlace`, `pickerClick` |
| Màn sửa | `renderEdit`, `addPin`, `ask` |

## Thu phóng (cả hai tab)
- Mức 100 % là ảnh vừa khung; tối đa 600 %. Cuộn chuột phóng quanh con trỏ (×1,15), nút + / − (×1,3), chụm hai ngón, kéo để dời, **Đặt lại**; hiện số %.
- Ảnh phóng, icon đặt theo tọa độ màn hình nên giữ nguyên cỡ (52 px). Di chuyển dưới 6 px tính là bấm, hơn là kéo.

## Icon
- Thông tin: tròn, xanh dương, chữ `i`. Quiz: vuông bo góc, đỏ, `?`. Map: giọt nước, xanh lá, `⌖`.
- Số thứ tự ở góc trên phải; ✓ ở góc dưới phải khi đã xem (Thông tin, Map: ngay khi mở) hoặc đã Submit hết câu (Quiz).
- Tên icon dưới icon: khi dạy theo menu, khi sửa luôn hiện. Bàn phím: Tab tới icon, Enter / Space để mở.

## Khi dạy
- Header: tên bài, menu nút viên (tên hiện khi rê). Chân: − % + Đặt lại; bên phải "Đã xem a/b · Quiz c/d".
- Menu: Icon Thông tin, Icon Quiz, Icon Map, Tên icon (mặc định hiện ba loại, ẩn tên); Hiện đáp án; Làm lại; Đặt lại thu phóng; A− A A+ (70–200 %, bước 10, chỉ khung nổi).
- Khung nổi: nền tối, rộng nửa màn (tối thiểu 360), cao tối đa 88 %; đóng bằng ✕, Esc, bấm vùng tối; đóng xong tiêu điểm về icon.
  - **Thông tin:** tiêu đề; media trên (nút "Toàn màn hình" ở góc media), chữ dưới; nút "▶ Nghe" khi có âm; trống: "(Icon chưa có nội dung)".
  - **Quiz:** từng câu (Q1, Q2), nút ‹ ›; ô tròn / vuông quanh A–D; **Submit** từng câu, hiện "Đúng" / "Chưa đúng"; không có nút làm lại trong khung; câu Nháp không hiện; trống: "(Chưa có câu hỏi)".
  - **Map:** khung 16:10; nút "Về khung đã lưu", "Toàn màn hình" / "Thu nhỏ"; nút + / − trên bản đồ; không xoay, không nghiêng; chưa có vị trí: "Icon chưa chọn vị trí.".
- Esc lùi từng lớp: media toàn màn hình → bản đồ toàn màn hình → đóng khung.

## Tạo và sửa
- Trái: hàng "+ Thông tin", "+ Quiz", "+ Map", "Đổi ảnh"; ảnh; thanh thu phóng và gợi ý ("Bấm lên ảnh để đặt icon …" / "Kéo icon để dời.").
- Chân màn: Hoàn tác, Làm lại (Ctrl+Z / Ctrl+Y), Xem khi dạy, Lưu. Phải: bảng Tên bài, Dạng câu quiz (cả ảnh), danh sách "Icon (n/30)", ô sửa icon đang chọn, "Xóa icon…" (hỏi).
- **Thông tin:** Tên icon; Ảnh / Video (Không có, Ảnh, Video tải lên, YouTube + ô link; gỡ thì hỏi); Title; Content (đậm, nghiêng, hai màu); Âm: chọn giọng, **Gen** (đã có âm thì hỏi), trạng thái "Chưa có âm" / "Đã có âm" / "Âm không còn khớp" (khi sửa Title, Content).
- **Quiz:** thẻ từng câu (câu hỏi, 4 đáp án, ô chọn đáp án đúng, "Tạo lại", "Xóa…" có hỏi, nhãn "Nháp" tới khi Lưu); "+ Câu hỏi"; số câu 3 / 5 / 8, độ khó, **AI Gen** theo icon (mờ khi chưa có chữ; đã có câu thì hỏi rồi thay); đổi về "Chọn một" thì hỏi; tối đa 50 câu cả ảnh.
- **Map:** xem trước nhỏ (không thao tác), tọa độ ghim hoặc "Không có ghim"; "Chọn vị trí" / "Sửa vị trí, tầm nhìn". Thêm icon Map mới thì mở ngay màn chọn.
- **Đổi ảnh:** chọn tệp PNG, JPG, WebP, GIF; hỏi "Hủy / Bỏ icon / Giữ icon".

## Khung Map khi dạy (duyệt thêm 30/11/2026, app `0.12.113`; tệp bản phác HTML chưa vẽ)
- Một hàng: **Map** · ô quốc gia (mặc định Việt Nam) · "Xem" · "Get Info" ······ "Khung ban đầu" · toàn màn hình · ✕.
- "Get Info": bản đồ tới nước đã chọn, khung bên phải (toàn màn hình rộng hơn): tên nước, ✕, Diện tích, Dân số, GDP, Đặc điểm nổi bật, dòng nguồn và năm.
- Chọn khi dạy không lưu; "Khung ban đầu" về bản đã soạn.

## Màn "Chọn vị trí và tầm nhìn"
- Ô dán "tọa độ hoặc link Google Maps" + "Đi tới" (Enter) + "Thế giới"; đọc `!3d…!4d…`, `@lat,lng,…z`, hoặc `lat, lng`; link có mức phóng thì dùng mức đó trừ 1; không đọc được: "Không đọc được tọa độ.".
- Dòng hướng dẫn: "Khung viền xanh là đúng những gì hiện khi dạy."
- Bản đồ 16:10; bấm để đặt ghim. Dưới: "Bề ngang tầm nhìn ≈ … km · Ghim: …"; "Bỏ ghim", "Hủy", "Dùng khung nhìn này" (mờ tới khi bản đồ tải xong).

## Giả lập
Ảnh công viên và ảnh con vịt vẽ sẵn; video, giọng đọc, hộp xác nhận lần đầu gửi dịch vụ (không vẽ), thẻ Cài đặt › Bản đồ (không vẽ), câu AI là mẫu; link YouTube chỉ có ô nhập; nút Lưu không lưu; chưa theo theme bài giảng.

## Đã kiểm, chưa kiểm
- 30/11/2026, sau khi sửa, trình duyệt không giao diện: menu cỡ chữ, quiz từng câu, đếm, AI Gen, Nháp, Ctrl+Z / Y, hỏi đổi dạng, "Thế giới", rộng 390 không cuộn ngang; không lỗi script.
- Đã kiểm trong trình duyệt của app (1280×800): quiz và chấm, phóng ảnh, thêm icon, các khung; bản đồ: khung Việt Nam, toàn màn hình, đặt ghim, lưu, xem trước nhỏ, về khung đã lưu, dán link Google Maps.
- **Chưa kiểm:** chụm hai ngón, cảm ứng, kéo bằng chuột trên bản đồ, kéo dời icon, Đổi ảnh, nút "Bỏ ghim", mất mạng, máy không có WebGL, màn điện thoại, mở thẳng tệp (`file://`).
- Ở ô xem trước nhỏ, chữ "Việt Nam" và nhãn Hoàng Sa còn sát nhau.
