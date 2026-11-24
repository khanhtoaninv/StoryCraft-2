# Đề xuất bộ giao diện vận hành đầy đủ (phiên 47; đã code đợt A–F ở `0.12.15`)

> Thảo luận, chưa code. Căn cứ: rà soát app `0.12.14` chạy với dữ liệu demo bước 5, đối chiếu `MO-HINH-VAN-HANH.md`, `SPEC.md` §15–21 và bảng dữ liệu `server/migrations`.
> **Ảnh phác 10 màn đã duyệt (phiên 47):** `https://claude.ai/artifact/BiippwH6HgfgFtW8KTj6GC`. Người dùng đồng ý 6 điểm chốt; đã code đợt A–F (`0.12.15`, xem `LICH-SU.md` "Đợt 0.12.15"). Đợt G (Phụ đạo) theo mốc 16.

## 1. Chẩn đoán

**Gốc vấn đề:** dữ liệu và API đã đủ (điểm danh, ghi chú, bài về nhà, điểm kiểm tra, báo cáo, đề cử phụ đạo đều có bảng), nhưng giao diện chỉ là các thẻ xếp dọc có bảng trần, mỗi màn một việc, không có khung điều hướng, không có màn tổng quan, không có hồ sơ liên kết các dữ liệu với nhau.

| Màn hiện có | Thiếu so với app vận hành thật |
|---|---|
| Khung chung | Thanh trên chỉ có logo, tên, đăng xuất; không menu theo vai; không tìm kiếm; không thông báo; không "đang ở trường nào". |
| Điều hành: Khối và lớp | Form thêm lớp xếp dọc, không nhãn; bảng lớp thiếu sĩ số / giáo trình / lịch / tiến độ / cảnh báo; không trang riêng cho một lớp. |
| Hồ sơ học sinh | Chỉ 6 ô thông tin và danh sách lớp. Không ảnh, mã, trạng thái, chuyên cần, điểm, bài về nhà, ghi chú, đề cử phụ đạo, báo cáo. Danh sách trái chỉ là gạch đầu dòng. |
| Lớp của giáo viên | Một hàng 5 nút. Không tổng quan lớp (tiến độ lộ trình, chuyên cần, học sinh cần chú ý), không sổ điểm, không báo cáo. |
| Buổi học ("giao bài") | Bảng 20 dòng giống nhau; chọn lesson bằng ô chọn trần; không thấy tài nguyên của lesson, ghi chú chuẩn bị, trạng thái, điểm danh, kết quả. |
| Hôm nay | Có ba khối nhưng không có cảnh báo sớm, báo cáo đến hạn, số liệu nhanh; việc tồn chỉ là gạch đầu dòng. |
| Học vụ | Hàng chờ chỉ có tên bài; không xem trước ngay trong màn, không lịch sử duyệt, không thống kê bài đang dùng ở lớp nào. |
| Admin | Một trang dài; không số liệu hệ thống (số trường, người, lớp, dung lượng, sao lưu gần nhất). |

## 2. Khung chung (làm trước, mọi màn dùng)

1. **Thanh trên + thanh điều hướng theo vai.** Logo về trang chủ của vai; menu dọc hoặc ngang tùy khổ:
   - Giáo viên: Hôm nay · Lớp của tôi · Học sinh · Báo cáo · Thư viện · Của tôi.
   - Điều hành: Tổng quan trường · Lớp · Học sinh · Giáo viên · Lịch · Nhập Excel · Nhật ký truy cập.
   - Học vụ: Chờ duyệt · Thư viện chung · Giáo trình · Mẫu báo cáo.
   - Admin: Tổng quan hệ thống · Trường · Người quản · Chuyển dữ liệu · Sao lưu.
2. **Bộ chọn trường** (người nhiều trường), **ô tìm nhanh** (Ctrl K, dùng lại `CommandBox`), **chuông việc cần làm** (số việc tồn).
3. **Bộ thành phần dữ liệu dùng chung** (thay các bảng trần): bảng có sắp xếp, lọc, tìm, chọn nhiều dòng, phân trang; huy hiệu trạng thái (màu + chữ); ô thống kê (số + xu hướng); thanh tiến độ; tab; ngăn chi tiết bên phải (drawer); trạng thái rỗng có nút hành động; trường nhập có nhãn, lỗi ngay dưới ô, nhóm theo cột.
4. **Quy tắc:** mọi danh sách nhiều hơn 10 dòng có tìm và lọc; mọi trạng thái đều có màu và chữ; mọi lỗi quyền có nút về trang chủ; giữ Soft Mono và token, không mã màu cứng.

## 3. Màn theo vai

### 3.1 Giáo viên
- **Hôm nay:** thêm dải số (buổi hôm nay, chưa chốt, báo cáo đến hạn, học sinh cần chú ý); thẻ buổi hiện lesson, tài nguyên sẵn sàng, sĩ số dự kiến, nút Bắt đầu; "Việc tồn" thành danh sách có loại + hạn + nút xử lý; ô **Cảnh báo sớm** (vắng 2 buổi liền, bài về nhà, điểm giảm, lâu chưa nhận xét) kèm nút "Đề cử phụ đạo".
- **Trang một lớp** (trang riêng, tab): Tổng quan (tiến độ từng nhánh lộ trình, chuyên cần 4 tuần, học sinh cần chú ý, buổi kế) · Buổi học · Học sinh · Sổ điểm · Báo cáo · Tệp của lớp · Đồng ý.
- **Buổi học (thay bảng 20 dòng):** gom theo tuần, thẻ mỗi buổi có trạng thái, lesson, hình thức, người dạy; bấm vào mở **bảng điều khiển buổi** gồm ba giai đoạn:
  - *Trước:* lesson gợi ý + đổi lesson (có tìm), tài nguyên của lesson, thêm tài nguyên tự do, ghi chú chuẩn bị, nhật ký 3 buổi gần nhất.
  - *Trong:* mã/QR, danh sách điểm danh trực tiếp (có mặt/muộn/vắng/có phép, sửa tay), nút vào dạy.
  - *Sau:* báo cáo buổi tự điền, bài về nhà từng em, điểm kiểm tra (nếu buổi kiểm tra), nhận xét, nút Chốt buổi.
- **Hồ sơ học sinh (xem):** xem mục 3.2.
- **Báo cáo:** danh sách theo loại và hạn; trình sửa theo mẫu; **gửi lần lượt** từng em (sao chép / ảnh dán Zalo); áp câu mẫu hàng loạt.

### 3.2 Hồ sơ học sinh (dùng cho giáo viên và Điều hành)
Bố cục hai cột: trái là thông tin cơ bản + liên hệ phụ huynh + PIN/thẻ; phải là tab:
- **Tổng quan:** ô số (chuyên cần %, điểm trung bình, bài về nhà đã làm %, điểm thưởng), cảnh báo đang có.
- **Chuyên cần:** lịch kiểu bảng nhiệt theo buổi, tỉ lệ từng tháng.
- **Học tập:** điểm kiểm tra theo thời gian (biểu đồ nhỏ), kết quả bài về nhà, kết quả hoạt động.
- **Ghi chú:** dòng thời gian chỉ thêm (tên giáo viên, giờ), ô thêm ghi chú nhanh.
- **Phụ đạo:** đề cử (mục tiêu), mạch các phiên, kết quả Đạt/Chưa đạt.
- **Lớp và lịch sử:** các lớp đã/đang học, chuyển lớp.
- **Báo cáo:** các báo cáo đã làm cho em.
Danh sách học sinh thành bảng: ảnh chữ cái, tên, lớp, chuyên cần, cảnh báo, liên hệ; lọc theo lớp, khối, trạng thái; chọn nhiều để chuyển lớp / in thẻ / đề cử phụ đạo.

### 3.3 Điều hành
- **Tổng quan trường:** ô số (lớp, học sinh, giáo viên, buổi tuần này), cảnh báo vận hành (lớp chưa có chủ nhiệm, buổi chưa gán giáo viên dạy thay, trùng lịch, học sinh chưa có PIN, học sinh chưa vào lớp nào), lịch tuần toàn trường.
- **Lớp:** bảng lớp có sĩ số, chủ nhiệm, giáo trình, tiến độ, chuyên cần, trạng thái; nút Lập lớp mở **trình lập lớp 4 bước** (thông tin → giáo trình/nhánh → lịch → học sinh) thay form dọc. Trang chi tiết một lớp: đổi chủ nhiệm, giáo trình, lịch, dạy thay, lưu trữ.
- **Giao bài / lộ trình:** lưới lớp × tuần, kéo thả hoặc chọn lesson cho từng buổi, cảnh báo buổi hết bài, nút "dời lộ trình" khi nghỉ.
- **Giáo viên:** bảng giáo viên (lớp chủ nhiệm, giờ dạy tuần, trường), phân công dạy thay có kiểm trùng giờ.
- **Phụ đạo (mốc 16):** danh sách đề cử, trình xếp phiên (kéo học sinh vào phiên, cảnh báo trùng giờ).
- **Nhập Excel:** giữ, thêm bước xem trước có phân loại lỗi và tải tệp mẫu.

### 3.4 Học vụ
- **Chờ duyệt:** hai cột (danh sách + xem trước ngay trong màn), lọc loại, người soạn, ngày; lịch sử duyệt; mục "đã đề nghị sửa" theo dõi phản hồi.
- **Thư viện chung:** thẻ hoặc bảng có ảnh bìa, loại, bản, số lớp đang dùng; bản cũ/mới; gỡ có kiểm tra lớp đang dùng.
- **Giáo trình:** cây giáo trình → unit → lesson kéo thả, đánh dấu giữa kỳ / cuối kỳ, xem lớp đang dùng.
- **Mẫu báo cáo / câu nhận xét mẫu:** màn quản mẫu (bảng `report_templates`, `comment_snippets` đã có).

### 3.5 Admin
- **Tổng quan hệ thống:** số trường / người / lớp / dung lượng, sao lưu gần nhất, phiên bản dữ liệu, cảnh báo.
- **Trường:** bảng trường (điều hành, số lớp, số học sinh), tạo / sửa trường.
- **Người quản:** giữ bảng công tắc Học vụ, đổi nút "Sửa trường" thành "Gán trường" và mở ngăn bên.
- **Chuyển dữ liệu, sao lưu, nhật ký:** gom thành mục "Bảo trì".

## 4. Thứ tự đề xuất (mỗi đợt một bản `0.12.x` hoặc `0.13.x`, chờ lệnh code)
| Đợt | Nội dung | Vì sao trước |
|---|---|---|
| A | Khung chung: điều hướng theo vai, bộ chọn trường, bộ thành phần dữ liệu (bảng, huy hiệu, ô số, ngăn bên, tab, nhãn form) | Mọi màn sau dùng lại; sửa một lần |
| B | Hồ sơ học sinh + danh sách học sinh | Người dùng nêu rõ; dữ liệu có sẵn |
| C | Trang một lớp + bảng điều khiển buổi (trước/trong/sau) + điểm danh sửa tay | Vòng vận hành cốt lõi của giáo viên |
| D | Lập lớp 4 bước + lưới giao bài/lộ trình + tổng quan trường | Điều hành |
| E | Hôm nay nâng cấp + cảnh báo sớm + báo cáo tự điền + gửi lần lượt | Cần dữ liệu từ B, C |
| F | Học vụ (xem trước, lịch sử, giáo trình kéo thả) + Admin tổng quan | Hoàn thiện |
| G | Phụ đạo | Theo mốc 16 |

## 5. Câu hỏi cần bạn chốt
1. Đợt B và C có phải tính vào mốc 12 hay chuyển thành mốc "Hoàn thiện giao diện vận hành" riêng (nên tách, vì đụng cả phần của mốc 14–15)?
2. Điểm danh sửa tay, bài về nhà, điểm kiểm tra, ghi chú, báo cáo là việc của mốc 14–15; có làm giao diện sớm ngay bây giờ cho chúng (dữ liệu đã có bảng) không?
3. Thiết bị chính của giáo viên khi vận hành là máy tính hay điện thoại? (Quyết định bố cục bảng hay thẻ.)
4. Có cần ảnh phác (mockup) từng màn trước khi code như ở mốc 12 không?

## 6. Việc ngoài danh sách cần kiểm
- Chữ "Hết bài của nhánh" hiện ở mọi buổi tương lai của lớp 3A trong dữ liệu demo bước 5: kiểm là lỗi dữ liệu demo hay lỗi logic dời lộ trình.
