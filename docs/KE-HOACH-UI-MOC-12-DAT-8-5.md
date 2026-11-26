# Kế hoạch: đưa UI mốc 12 lên trung bình 8,5

> Bản 1 (26/11/2026). **Đã duyệt 26/11/2026 (6 mục ở mục 4). Đã code A–F (`0.12.42`–`0.12.47`, phiên 50); Đã chạy test `0.12.47`: 8 ca trình duyệt đỏ (`LICH-SU.md` "Đợt B–F").** Căn cứ: lần chấm lại ở `0.12.41` (7,7/10, `LICH-SU.md` phiên 49), ảnh chụp 18 màn so với bản phác "Phác tài nguyên và luồng vận hành theo vai", kế hoạch trước `DE-XUAT-SUA-UI-MOC-12-THEO-BAN-PHAC.md`. Không thêm tính năng ngoài `SPEC.md`.

## 0. Mục tiêu và cách đo

- **Đạt khi:** trung bình 18 màn ≥ 8,5; không màn nào dưới 8; không tràn ngang, cắt chữ hay báo lỗi sai ở khung 1280×820 và 1440×900.
- **Cách chấm như hai lần trước:** chuẩn là bản phác; không trừ điểm màu; dữ liệu demo bước 5; Chromium. Đây là đánh giá của Claude. Người dùng nên tự chấm lại ít nhất 3 màn (đề nghị 2, 5, 9) để so.
- **Một màn được 8,5 khi:** có đủ các khối và thao tác chính của bản phác, đúng thứ tự ưu tiên; thao tác chính làm trọn trên demo; chỗ còn lệch là do đặc tả hoặc đã được duyệt.
- **Điểm dự kiến:** 13 màn lên 8,5 và 5 màn lên 9 → tổng 155,5, trung bình **8,64**. Có dư khoảng 2,5 điểm phòng khi vài màn chỉ lên 8.

## 1. Chỗ thiếu từng màn

Điểm "nay" là lần chấm `0.12.41`. Cột "sửa" là việc cần làm; số đợt ở mục 2.

| Màn | Nay → đích | Chỗ thiếu thấy trên ảnh | Sửa (đợt) |
|---|---|---|---|
| 1 Thư viện | 8 → 8,5 | Hai hàng tab chồng nhau (Hệ thống / Của tôi rồi chế độ hiển thị); loại bài là ô xổ xuống; lưới 3 cột, 30 thẻ dài liền; nút "Dùng cho buổi…" bị cắt chữ; mỗi thẻ 3 nút | Gộp một hàng tab; loại bài thành chip; lưới 4 cột ở ≥ 1280; nút chính chữ ngắn, gộp thao tác phụ vào "⋯"; "Xem thêm" sau 24 thẻ (C) |
| 2 Chi tiết tài nguyên | 7,5 → 8,5 | Chưa có hàng đầu trang (đường dẫn, chip trạng thái, nút Nhân bản / Mở soạn); chọn chế độ hiển thị là radio nhỏ, mô tả rơi xuống dòng; thẻ "Thao tác" trống (Học vụ); "Đang dùng ở" là danh sách chấm, thiếu buổi; Thông tin thiếu mô tả | Hàng đầu trang có đường dẫn, chip và nút; chế độ hiển thị thành thẻ chọn có mô tả và một nút xác nhận; bỏ thẻ trống; "Đang dùng ở" thành hàng có nhãn "trong set lesson" / "thêm vào buổi", thêm các buổi đã dùng (cần một truy vấn máy chủ, mục 3); thêm dòng mô tả (C) |
| 3 Kho giáo trình | 7 → 8,5 | Khung Unit: hàng lesson xuống dòng không đều, định mức hiện hai lần, nhiều nút nhỏ; khung lesson thiếu đường dẫn, chip hiển thị, câu giải thích; tài nguyên trong set thiếu nhãn loại và "Trỏ tới thư viện / Riêng của giáo trình"; không thấy lớp nào đang ở lesson này; cây không có số mục | Hàng lesson một dòng cố định (mã, tên, số mục, nút gọn ở cuối); bỏ định mức lặp; khung lesson thêm đường dẫn, chip, giải thích; mỗi tài nguyên có nhãn loại và nhãn nguồn; thêm khối "Lớp đang dùng" (Unit, buổi, lesson đã dạy hay chưa); cây ghi số mục ở lesson (D) |
| 4 Trang lớp | 8 → 8,5 | Khối "Hành trình lớp" cuộn trong khung: tiêu đề tuần bị cắt ở trên, nút "Chuẩn bị buổi này" bị cắt ở dưới; buổi sắp tới giấu trong "Sắp có (3)"; "Còn dang dở" là danh sách chấm; thẻ 3 buổi gần nhất cao, trống | Bỏ cuộn trong khung (hoặc chừa đệm để không cắt); hiện 3–4 buổi tới ngay dưới buổi kế tiếp, mỗi buổi có nút Chuẩn bị; "Còn dang dở" thành dòng có nhãn; thẻ buổi gọn chiều cao; bỏ nút "Chuẩn bị buổi này" lặp (E) |
| 5 Chuẩn bị buổi | 5,5 → 8,5 | **Ngăn tràn 50 px, cột phải bị cắt**; Phần 1 chỉ có một dòng "Từ buổi trước" thay vì ba ô (buổi trước, cần lưu ý, còn dang dở) và "Xem trang lớp"; lesson chính không mở được set ngay trong nhóm; tiến độ Unit cắt nhãn | Sửa bề rộng ngăn và lưới hai cột (cột phải cố định, cột trái co); Phần 1 thêm ba ô như bản phác; lesson chính có nút Thu / Mở hiện set và số đã chiếu; tiến độ Unit thành danh sách có chấm trạng thái, không cắt chữ (A, E) |
| 6a Chọn từ giáo trình | 7,5 → 8,5 | Đầu hộp không nói vào buổi nào; không chọn sẵn lesson gợi ý (dạy dở); set hiện ở cột riêng, chữ "Để buổi sau" xuống dòng; lesson đã dạy vẫn ghi "Chưa chiếu"; thiếu nhóm "Sản phẩm học sinh"; thiếu câu giải thích ở chân | Tiêu đề có ngày buổi và Unit; mở sẵn lesson gợi ý, tick sẵn mục chưa chiếu; set mở ngay dưới lesson, nhãn trạng thái một dòng; trạng thái chiếu lấy theo lịch sử buổi; thêm nhóm Sản phẩm học sinh ở cột trái; chân hộp nêu số mục và "chỉ thêm con trỏ"; nút Thêm tắt khi chọn 0 (D) |
| 6b Chọn từ Thư viện | 8 → 8,5 | Đầu hộp không nói vào buổi nào; không có cột nhóm như 6a; hàng thiếu chủ bài, chế độ, số mục set; không mở set để chọn từng phần; mỗi hàng một nút "Xem trước" to; không có chỗ tải lên / dán link | Dùng chung khung với 6a (cột nhóm trái, tiêu đề buổi); hàng có dòng phụ (chủ bài · chế độ · set N mục), bấm hàng để xem trước; bài có set thì Thu / Mở để tick từng phần; tab "Của tôi" có nút "Tải lên / dán link" (D) |
| 6c Sản phẩm học sinh | 8,5 → 9 | Danh sách em không cho biết em nào đã có sản phẩm; chưa có cách xem cả lớp | Mỗi em ghi số sản phẩm; mục đầu "Cả lớp" liệt kê theo hàng như bản phác (D) |
| 8 Admin | 7,5 → 8,5 | Ngăn chi tiết đè lên bảng, chỉ có ba ô vai; thiếu nút tới "Đặt lại mật khẩu", "Khóa"; bảng thiếu cột trạng thái; vai bị cắt chữ | Chi tiết thành cột phải cố định (bảng co lại, không đè); thêm trạng thái, nút "Đặt lại mật khẩu" và "Khóa / Mở khóa" (dùng đường máy chủ đã có ở màn Tài khoản người dùng); vai xuống dòng thay vì cắt. Sửa họ tên / email: **không làm**, đặc tả chưa có (mục 4) (F) |
| 9 Duyệt bài | 5,5 → 8,5 | **Khung xem trước báo "Không tìm thấy course"**; cột chi tiết hẹp, chừa trống bên phải; chọn quyết định là radio nhỏ, mô tả rơi dòng; thiếu dòng "Chủ bài · đã dùng cho N lớp"; nút xem toàn màn hình nằm dưới khung | Sửa lỗi nạp bài trong khung (chờ xong tài khoản rồi mới đọc bài, có thử lại); cột chi tiết dãn hết bề ngang; quyết định thành thẻ chọn có mô tả; thêm dòng chủ bài và số lớp đang dùng; nút "Mở xem thử" lên hàng tiêu đề (A, C) |
| 10 Lớp và lịch | 8 → 8,5 | Lịch giai đoạn lặp mỗi thứ một dòng (Giai đoạn 1 hiện hai lần), dòng dài xuống hàng; buổi sắp tới dòng thì một hàng, dòng thì hai; thiếu "Dời buổi", "Phân công dạy thay" tại đây; danh sách học sinh không có trạng thái | Gộp theo giai đoạn: một hàng = giai đoạn, ngày, các thứ trong tuần, giờ, nhánh; buổi sắp tới cùng một bố cục; thêm hai nút dẫn tới đổi buổi và dạy thay (đã có ở màn Lịch); học sinh có nhãn bảo lưu / chờ chuyển (F) |
| 11a Học sinh và ngăn chi tiết | 8,5 → 9 | Bảng: mỗi hàng 4 nút làm hàng dày, chip "→ 3A (chờ duyệt)" xuống dòng; ngăn: "Yêu cầu chờ duyệt" là dòng chấm | Hàng giữ "Gán lớp" và "⋯" (Chuyển, Bảo lưu, Ngừng); chip chờ chuyển rút gọn một dòng; bỏ dấu chấm (B, F) |
| 11b Gán lớp | 7,5 → 8,5 | Danh sách có dấu chấm đầu dòng; **danh sách chọn còn các em đã ở lớp đích** (3A); bên phải không có trạng thái em (bảo lưu, học lớp khác), không đếm số em; tiêu đề không nêu tên em; thiếu câu chân hộp | Bỏ dấu chấm, mỗi em một hàng có nhãn "chưa có lớp / từ lớp X" ở cuối; loại em đã ở lớp đích; bên phải "Lớp 3A · hiện có N em", nhãn trạng thái, em mới có nhãn "+ Mới"; tiêu đề nêu tên em đã tick; chân hộp "Gán thêm không làm mất lớp khác" (B, F) |
| 11c Chuyển, Bảo lưu, Ngừng | 8,5 → 9 | Bảo lưu không chọn sẵn lớp; ô ngày quay lại hiện "mm/dd/yyyy" | Chọn sẵn lớp khi em chỉ có một lớp đang học; ô ngày có gợi ý "để trống = chưa biết" (F) |
| 12 Giáo viên | 8,5 → 9 | Người chờ nhận lời mời hiện cả trong bảng và trong danh sách chờ; cột Vai trò cắt chữ; dòng phụ ở ngăn bị cắt "…" | Người chưa nhận lời mời chỉ ở danh sách chờ; vai xuống dòng; dòng phụ xuống dòng (B, F) |
| 14 Hôm nay | 8 → 8,5 | Một cột dài; ngày không có buổi chỉ báo "không có buổi", không đưa tới buổi kế tiếp; hai ô số lặp với việc tồn | Hai cột như bản phác: trái buổi hôm nay + lịch tuần, phải việc tồn + lối vào nhanh; không có buổi thì hiện "Buổi tới: …" kèm nút Chuẩn bị; bỏ hai ô số (E) |
| 15 Sau buổi | 8 → 8,5 | Một cột dài, phải cuộn; nút điểm danh chưa chọn trông như đã chọn (màu nhạt); mỗi hàng hai nút gửi phụ huynh; tiêu đề không nêu lesson; thiếu dòng kết quả hoạt động (quiz) | Hai cột: trái điểm danh và bài về nhà, phải "Bài đã dạy" (giáo trình, thư viện, sản phẩm, hoạt động) và nhận xét chung + gửi phụ huynh; nút chưa chọn thành viền xám rỗng; "Sao chép / Chia sẻ ảnh" gộp vào "⋯" của hàng và hai nút chung; tiêu đề "Báo cáo buổi · lesson" (E) |
| 16A Học sinh vào buổi | 8,5 → 9 | Ba bước chồng nhau, nút "Vào buổi" rơi dưới mép màn; em đã vào không bị làm mờ | Sau khi nhập mã chỉ hiện chọn tên; chọn tên xong nút "Vào lớp" to ở cuối khung; tên đã vào làm mờ, ghi "đã vào" (F) |

## 2. Các đợt code

Mỗi đợt một lệnh "code", tăng phiên bản. Viết test theo đợt nhưng chỉ chạy khi có lệnh "chạy test".

| Đợt | Phiên bản | Nội dung | Màn |
|---|---|---|---|
| A | `0.12.42` | Lỗi nặng: khung xem trước Duyệt bài; ngăn Chuẩn bị buổi tràn. Thêm bộ kiểm chung: (1) không tràn ngang ở 1280 và 1440 cho 18 màn; (2) khung xem trước có nội dung bài, không có chữ "Không tìm thấy" | 5, 9 |
| B | `0.12.43` | Lỗi hiển thị chung: bỏ dấu đầu dòng ở mọi danh sách trong ngăn và hộp; nhãn và chip không xuống dòng lệch; bỏ thẻ trống; người chưa nhận lời mời không lặp; `demo.mjs` in đúng mã | 2, 4, 11a, 11b, 12 |
| C | `0.12.44` | Thư viện, Chi tiết tài nguyên, bố cục Duyệt bài; thẻ chọn có mô tả dùng chung cho chế độ hiển thị và quyết định duyệt | 1, 2, 9 |
| D | `0.12.45` | Kho giáo trình; khung chọn nội dung dùng chung cho 6a, 6b, 6c | 3, 6a, 6b, 6c |
| E | `0.12.46` | Trang lớp, Chuẩn bị buổi (Phần 1, set, tiến độ), Hôm nay, Sau buổi | 4, 5, 14, 15 |
| F | `0.12.47` | Admin, Lớp và lịch, Học sinh (bảng, Gán lớp, Bảo lưu), Giáo viên, Học sinh vào buổi | 8, 10, 11a, 11b, 11c, 12, 16A |

Sau đợt F: "chạy test" (đơn vị, máy chủ, trình duyệt toàn bộ), rồi chụp lại 18 màn ở 1280 và 1440, chấm lại cùng cách, ghi `LICH-SU.md`. Nếu trung bình dưới 8,5 hoặc có màn dưới 8: một đợt bù `0.12.48` chỉ cho các màn đó.

## 3. Thay đổi máy chủ

- Chỉ một chỗ: màn 2 "Đang dùng ở" cần danh sách buổi đã thêm tài nguyên (đọc `session_items` theo từng trường, giống `libUsage`). Chỉ đọc, không đổi dữ liệu, không đổi schema.
- Màn 3 "Lớp đang dùng" và 6a "đã chiếu" dùng dữ liệu đã có (tiến độ lớp, lịch sử buổi); nếu thiếu thì báo lại trước khi thêm truy vấn.
- Màn 8 dùng đường đặt lại mật khẩu và khóa tài khoản đã có.

## 4. Quyết định đã duyệt (26/11/2026)

1. **Mục tiêu:** trung bình ≥ 8,5 và không màn nào dưới 8 (không đòi mọi màn ≥ 8,5).
2. **Màn 8:** không làm sửa họ tên / email người khác (`SPEC.md` 15 chưa có).
3. **Màn 2, 9:** chế độ hiển thị và quyết định duyệt dùng thẻ chọn + nút xác nhận.
4. **Màn 14:** bỏ hai ô số "Buổi chưa chốt" và "Tuần này".
5. **Màn 1:** "Xem thêm" sau 24 thẻ.
6. **Người dùng tự chấm** màn 2, 5, 9 sau đợt C. Lưu ý: tới đợt C màn 5 mới chỉ hết tràn (đợt A); phần còn lại của màn 5 ở đợt E, nên chấm lại màn 5 sau E.

## 5. Cách chụp và chấm lại

Xem `docs/CHUP-CHAM-LAI-UI.md`.
