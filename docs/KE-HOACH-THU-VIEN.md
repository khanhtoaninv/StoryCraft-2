# Kế hoạch: Thư viện (chia sẻ bằng khóa, tag, set)

> **27/11/2026:** đề nghị sửa đặc tả ở mục 6 đã áp vào `SPEC.md` bản 3.3 (theo bản mới nhất; chỗ đợt sau đổi thì `SPEC.md` thắng).

Tổng hợp ý kiến người dùng ngày 26/11/2026. **Đã duyệt 26/11/2026 (cả 5 đề xuất ở mục 8). Đã code cả 3 đợt ở `0.12.51`, chưa chạy test.** Cùng ngày người dùng đổi quy tắc set (mục 1, 5). Bản phác bấm thử được (dữ liệu giả, chưa chạy thử): `https://claude.ai/artifact/ANJQSi4yxivibeBtPxqDu3`. Khi bản phác khác tài liệu này thì tài liệu này đúng.

## 1. Bố cục trang Thư viện
- Hàng 1: **Hệ thống | Của tôi** · ô tìm (tên hoặc tag) · **+ Tạo mới**.
- Hàng 2: **Tất cả · Bài app · Storyline · Audio · Hình ảnh · Video · PDF · Link · HTML** · sắp xếp (Mới nhất, Tên, Theo loại) · xem lưới / hàng (nhớ theo máy).
- Mục cha và mục con đều hiện trong toàn thư viện; **không có chip "Set" riêng**, mục cha có con mang ký hiệu set.
- Bỏ hàng lọc chế độ hiển thị, bỏ chip và nút "Giáo trình" trong Thư viện (Học vụ vẫn vào Kho giáo trình bằng menu).
- Giữ "Xem thêm" sau 24 thẻ.
- Thẻ: ảnh đại diện theo loại, tên, người tạo · ngày, tag (tối đa 3, thêm "+N"), icon khóa, "Dùng cho buổi", "Xem", "⋯". Dấu "⋯" phải thấy rõ (hiện quá mờ).
- "Xem" mở ngăn: ô xem thử, tag, set, "Dùng cho buổi", "Chi tiết" (trang chi tiết hiện có).

## 2. "Của tôi" và course trên máy
- "Của tôi" là tab trong Thư viện (menu bên trỏ thẳng tới tab): bài app và mọi tệp / link của mình.
- "⋯": Sửa bài / Đổi tên, Gắn tag, Thêm mục con, Thêm vào set, Nhân bản, Xuất (bài app), Xóa. Cuối trang có **Thùng rác** (30 ngày; thêm cho cả tệp / link, hiện xóa là mất hẳn).
- **+ Tạo mới:** Bài app (hỏi tên, tỉ lệ, theme rồi mở trình soạn; kèm "Nhập từ tệp JSON"), Storyline, Audio, Hình ảnh, Video, PDF, Link, HTML. Mục mới nằm ở "Của tôi", đang khóa.
- **Hình ảnh** là loại mới của thư viện.
- Thanh trên: nút **☰** giữa tên tài khoản và "Đăng xuất" › "Course trên máy" (trang course cũ, chỉ còn bài trên máy; bỏ ô "Nơi lưu").
- Chưa đăng nhập: trang đầu giữ như cũ.

## 3. Khóa và chia sẻ (thay luồng duyệt)
- Khóa đóng (đậm) = Riêng tư; khóa mở (mờ) = đã chia sẻ. Chỉ chủ mục bấm được; Học vụ khóa được mọi mục.
- Mở khóa: hỏi một lần, nhắc không chia sẻ tệp có ảnh hoặc tên học sinh.
- Bài app đã chia sẻ thì **khóa nội dung**, sửa bằng "Bản mới" (như bài đã duyệt hiện nay). Tag và set đi theo mọi bản.
- Khóa lại mục lớp khác đang dùng: hỏi kèm số lớp; **buổi đã thêm vẫn mở được**.
- Mục đang nằm trong giáo trình: chủ bài khóa thì chỉ ẩn khỏi thư viện, lớp dùng giáo trình vẫn thấy (icon quyển sách, chỉ Học vụ đổi).
- Xóa mục: hỏi kèm số buổi, số set đang dùng; vào Thùng rác.
- **Tạm bỏ duyệt:** ẩn "Trình duyệt", menu "Chờ duyệt" và mục "bài đề nghị sửa" ở Việc tồn; giữ mã để bật lại. Mục đang chờ duyệt / đề nghị sửa chuyển về Riêng tư. Mục đã công khai giữ nguyên.
- Học vụ tải lên thư viện: chia sẻ ngay như hiện nay.

## 4. Tag
- Chủ mục (và Học vụ) đặt; gợi ý tag đã có; không phân biệt hoa thường; tối đa 10 tag, mỗi tag 30 ký tự.
- Bấm tag ở thẻ hoặc ngăn xem là lọc; nhiều tag là lọc đồng thời; có dòng "Đang lọc" và "Bỏ lọc".
- **Để sau:** ô đặt tag ngay lúc tải nội dung lên. Trước mắt đặt bằng "Gắn tag".
- Không có tag tự suy từ giáo trình. Ô khối, chủ đề, thời lượng giữ ở trang chi tiết, chưa đổi thành tag.

## 5. Set (mục cha, mục con)
- Mục cha giữ danh sách **trỏ tới** mục con, có thứ tự; không chép tệp.
- **Một cha có nhiều con, một con chỉ có một cha.** Một cấp: mục đang là con không làm cha, mục đang là cha không làm con. Tối đa 30 mục con.
- Chỉ chủ mục cha sửa set. **Cha và con cùng một chủ** (đã duyệt): để không ai giữ mất "chỗ cha" duy nhất của mục người khác; bỏ "Thêm vào set của tôi…" cho mục người khác. Mục con đổi được mục cha hoặc "Bỏ khỏi set".
- Thẻ cha: bìa xếp chồng, nhãn **Set N**. Thẻ con: "Trong set: …" (bấm mở mục cha).
- Ngăn xem của mục cha: danh sách mục con, tay kéo 6 chấm (bàn phím dùng mũi tên), bỏ khỏi set, "+ Thêm mục con".
- **Set do Học vụ bật công khai / khóa:** mọi mục con công khai / riêng tư theo mục cha, một lần bấm (có hỏi kèm số mục con); mục thêm vào sau cũng theo cha. Sau đó chủ set là giáo viên không tự đổi được (đã duyệt); mục bỏ khỏi set giữ trạng thái đang có.
- Set của giáo viên (Học vụ chưa đụng): chia sẻ mục cha mà còn mục con đang khóa thì chọn "Mở khóa cả set" hoặc "Chỉ mục cha"; người khác không thấy mục con đang khóa (ghi số mục ẩn).
- Xóa mục cha: mục con còn nguyên. Xóa mục con: bỏ khỏi các set.
- "Dùng cho buổi" ở mục cha: thêm cả set vào buổi (xem mục 8.4). Chọn mục cha ở bộ chọn của Trang buổi cũng thêm cả set.
- **Kho giáo trình giữ nguyên.** Học vụ chọn bài chính cho lesson thì app điền set của bài (các mục đang chia sẻ) làm set ban đầu; sau đó hai bên sửa riêng. Gộp hai loại set: để sau.

## 6. Dữ liệu và khác đặc tả
- Di chuyển mới `sys/0012`: bảng tag, quan hệ cha con (theo mã dòng bài `origin_id`, mỗi con một cha; đánh dấu set do Học vụ đặt); chuyển mục chờ duyệt / đề nghị sửa.
- Máy chủ: loại `image`; chia sẻ / khóa của chủ mục; thùng rác cho tệp; mục đã gắn vào buổi vẫn đọc được với người dạy buổi đó.
- Dữ liệu mẫu: mỗi loại vài mục có tên, tag và vài set.
- Đề nghị sửa đặc tả (chưa sửa `SPEC.md`): §11.3 (tạm bỏ duyệt, chủ mục tự chia sẻ); §11.6 (bố cục, Hình ảnh, tag, set, Thùng rác cho tệp); §11.5 (set ban đầu của lesson).

## 7. Chia đợt (mỗi đợt một lệnh "code", hoặc một lệnh cho cả ba)
- **A:** bố cục Thư viện, "Của tôi", "+ Tạo mới", loại Hình ảnh, ☰ course trên máy, "⋯" rõ.
- **B:** khóa và chia sẻ, bỏ duyệt, Thùng rác cho tệp (đổi dữ liệu).
- **C:** tag, set, "Dùng cho buổi" cả set, Kho giáo trình lấy set, dữ liệu mẫu.

Test cũ phải sửa theo: `e2e/m12-thu-vien*`, `m12-ui-thu-vien`, `m12-ui-quan-ly`, `m12-s0`, `m12-hom-nay`, `m11-bai-may-chu`, `m11-dang-nhap`, `m11-mat-mang` và các ca khác đi qua Thư viện, "Của tôi"; `opsNav`, `accountRoutes`; bộ kiểm máy chủ phần thư viện.

## 8. Đề xuất đã duyệt
1. **Bài app cũng chia sẻ không cần duyệt**, như tệp / link (bản phác đang vẽ vậy).
2. **"Đồng nghiệp" là mọi giáo viên, mọi trường** (như thư viện chung hiện nay); Học vụ khóa được mục không phù hợp.
3. **Khóa lại không làm hỏng buổi đã thêm**; chỉ xóa mới làm buổi mất mục (có hỏi kèm số buổi).
4. **"Dùng cho buổi" thêm đủ set, không tick chọn**, khớp Trang buổi đã duyệt ở `0.12.50`; không cần mục nào thì bỏ trong buổi.
5. **Thẻ không ghi "Dùng ở N lớp"**: đếm phải hỏi mọi trường cho từng thẻ, trang sẽ chậm. Số này hiện ở ngăn xem và hộp hỏi khi khóa / xóa.
