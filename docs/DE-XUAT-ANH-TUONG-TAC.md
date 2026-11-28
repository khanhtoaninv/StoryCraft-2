# Đề xuất: Ảnh tương tác

Thảo luận 28–29/11/2026. **Đã chốt ý tưởng, chưa code, chưa đưa vào `SPEC.md`.**
Tham quan 3D là loại tài nguyên riêng: [DE-XUAT-MAP-TOUR.md](DE-XUAT-MAP-TOUR.md).
Bản phác: [ban-phac/anh-tuong-tac/](ban-phac/anh-tuong-tac/README.md); chạy `ban-phac/mo-tuong-tac.cmd` để mở (cần Python, cần mạng cho bản đồ).
Bàn giao sang code: [BAN-GIAO-ANH-TUONG-TAC.md](BAN-GIAO-ANH-TUONG-TAC.md).

## 1. Ý tưởng

Một ảnh đóng vai một bài học. Trên ảnh gắn các icon; ảnh và vị trí icon thu phóng cùng nhau.
Theo cơ chế chung của tài nguyên tương tác (`SPEC.md` §11.7).

## 2. Đã chốt

### Ảnh và icon
- Một ảnh mỗi mục, tối đa 30 icon.
- Vị trí lưu theo % của ảnh; khi phóng, icon đi theo ảnh và giữ nguyên cỡ.
- Ba loại khác hình, đánh số; đã xem / đã làm có dấu ✓; bật / tắt tên icon.
- Thu phóng: cuộn chuột, chụm hai ngón, nút + / −, kéo ảnh, Đặt lại.

### Icon Thông tin
- Một ảnh hoặc video (tệp tải lên hoặc link YouTube), tiêu đề, nội dung có định dạng.
- Chỉ media: phủ khung. Chỉ chữ: toàn chữ. Có cả hai: media trên, chữ dưới.
- Ảnh và video xem toàn màn hình được.
- Một âm mỗi icon, đọc tiêu đề và nội dung; chỉ tạo khi bấm Gen. Sửa chữ thì báo âm không còn khớp.

### Icon Quiz (như Quiz trên video)
- Mỗi icon giữ một hoặc nhiều câu, mỗi câu 4 đáp án.
- Chọn một / Chọn nhiều áp cho cả ảnh; tối đa 50 câu mỗi ảnh.
- Khung nổi trên nền đen 60 %, chấm bằng Quiz Card; đóng bằng ✕, Esc, bấm vùng tối; làm xong hiện ✓.
- AI gợi ý câu từ chữ của các icon Thông tin; câu sinh ra là Nháp. AI đọc ảnh: để sau.

### Icon Map (chỉ để định vị)
- Bản đồ **phẳng**: không 3D, không điểm tham quan, không giọng đọc.
- Dữ liệu OpenStreetMap, bản đồ vector: thư viện MapLibre GL JS đóng gói trong app, nguồn OpenFreeMap; Admin đổi được địa chỉ nguồn. Phải ghi nguồn.
- Chữ tiếng Việt (`name:vi`); trong vùng hai quần đảo ẩn chữ lấy từ dữ liệu, app tự ghi **"Quần đảo Hoàng Sa (Việt Nam)"**, **"Quần đảo Trường Sa (Việt Nam)"**.
- **Màn "Chọn vị trí và tầm nhìn"** (bắt buộc khi khai báo): bản đồ xem trước cùng tỉ lệ 16:10 với khung khi dạy; thấy gì thì khi dạy hiện đúng vùng đó. Kéo, thu phóng nấc nhỏ, bấm để đặt ghim; dán tọa độ hoặc link Google Maps có tọa độ để đi tới. Hiện bề ngang tầm nhìn (km) và tọa độ ghim.
- Lưu **khung nhìn** (bắc, nam, tây, đông), không lưu mức phóng: màn to hay nhỏ vẫn thấy đủ vùng đã chọn. Ví dụ: chọn khung thấy cả Việt Nam trong khu vực.
- Ghim tách khỏi khung nhìn, không bắt buộc.
- Màn to hay nhỏ thấy đủ cùng một vùng; màn lớn hiện thêm tên địa danh, chữ luôn nét.
- Khi dạy: khung bản đồ trên ảnh, kéo / thu phóng, "Về khung đã lưu"; toàn màn hình giữ chỗ đang xem (đủ vùng đã chọn, hai bên rộng thêm); mở lại thì về khung đã lưu; mất mạng thì báo.

### Menu khi dạy
Ẩn / hiện từng loại icon, tên icon, Hiện đáp án, Làm lại, Đặt lại thu phóng, cỡ chữ.

### Màn sửa
Chọn loại rồi bấm lên ảnh để thêm; kéo để dời; danh sách icon; Hoàn tác; xóa phải hỏi (§8.8);
một nút Lưu; "Xem khi dạy". Đổi ảnh: hỏi giữ hay bỏ các icon.

### Thứ tự làm
1. Ảnh thu phóng và icon Thông tin. 2. Icon Quiz. 3. Icon Map. Xong Ảnh tương tác mới tới Map tour.

## 3. Cấu trúc dữ liệu gợi ý

```text
{ v: 1,
  image,
  pins: [ { id, type: info | quiz | map, x, y, label,
            info: { media, title, body, audio },
            map:  { view: { n, s, w, e }, pin: { lat, lng } | null } } ],
  qtype,
  quiz: [ { id, pin, q, options[4], answer } ] }
```

Phải mở rộng: kiểm loại mục ở máy chủ (`libItems.ts`, `audio.ts`, `library.ts`), khung nổi hiện chỉ chứa Quiz Card.

## 4. Còn phải kiểm trước khi code Map
- Mạng lớp học có tải được `tiles.openfreemap.org` không (nguồn miễn phí, không cam kết luôn hoạt động).
- Máy chiếu của lớp chạy được bản đồ vector không (cần WebGL); không được thì báo rõ.
- Rà tên ở nhiều mức phóng; chỉnh vùng ẩn chữ (bản phác khoanh ước lượng). Phóng gần hai quần đảo gần như chỉ thấy mặt biển.
- Vì sao không dùng ảnh bản đồ chuẩn: ngày 28/11/2026 vùng Hoàng Sa ghi "西沙区", Trường Sa ghi "南沙区".

## 5. Để sau
Câu "bấm đúng chỗ trên ảnh", kéo nhãn; Google Maps; tìm địa điểm theo tên; nhiều ảnh một mục.
