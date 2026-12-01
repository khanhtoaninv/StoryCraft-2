# Chuẩn UX tài nguyên (mẫu: PDF tương tác)

> **Bản nháp, chờ duyệt** (01/12/2026). Chưa code, chưa sửa `SPEC.md`. Bản phác: `docs/ban-phac/chuan-ux/pdf-chuan.html` (mở bằng trình duyệt).

## 0. Đã chốt trong thảo luận 01/12/2026 (thắng các mục dưới khi khác)
> Từ 01/12/2026 nội dung đã chốt nằm ở `SPEC.md` §11.8 (bản 3.18); khi khác thì đặc tả thắng. Tệp này giữ làm ghi chép thảo luận.

- **Mục tiêu:** người mới được hướng dẫn một lần là tự làm được ở các lần sau và với tài nguyên khác.
- **Phải giống nhau, nhất quán hành động:** lệnh chung, bố cục chế độ xem, vị trí panel, cách thao tác breadcrumb, tên gọi. **Được khác:** màn thao tác của từng tài nguyên.
- Sau khi sửa, bấm thoát thì về cùng một màn xem. Chữ dùng là **"Xem thử"**, không phải "Dạy".
- **Duyệt:** gộp hộp "Xem" và trang "Chi tiết" thành **một màn xem**: bấm thẻ là mở; nội dung hiện đúng như khi dạy; "Sửa", "Xem thử", "Dùng cho buổi" cùng một chỗ; breadcrumb về đúng thư mục đã mở; mở từ buổi học thì thoát về buổi.
- **Cách hiểu của Claude, chưa xác nhận riêng:** lệnh chung luôn ở hàng đầu màn (đã vẽ trong mẫu khung chung).
- **Duyệt (4 đề xuất sau khi chấm bản phác):** (1) mọi đường rời màn sửa qua một kiểm tra, tính cả "Đang lưu"; có mạng thì tự lưu lại; bản đã đổi nơi khác thì hỏi, không đè. (2) Màn xem dùng nút **"Toàn màn hình"** thay "Xem thử"; "Xem thử" chỉ ở màn sửa (thay dòng "Duyệt" ở trên về nút này). (3) Giữ tiêu điểm bàn phím; tên trống thì báo; đổi tên hoàn tác được. (4) Khung phải chịu được Reading và quiz của Video.
- **Duyệt (hai nơi cùng sửa):** thẻ mở sau chỉ xem ("Đang sửa ở thẻ khác"); bản cũ không đè bản mới: "Tải bản mới", có phần chưa lưu thì thêm "Lưu thành bản sao". Không làm màn so sánh hai bản (thay phần "thì hỏi" ở dòng trên).
- **Duyệt (thanh đầu):** một thanh đầu cho mọi màn (thư viện, thư mục, buổi học, xem, sửa); breadcrumb: cấp cha xám bấm được, cấp cuối đậm; "← Thoát" luôn ở góc trái, lùi một bước, cấp gốc mờ giữ chỗ; bên phải là lệnh của màn.
- **Duyệt (mẫu khung chung):** `docs/ban-phac/chuan-ux/khung-chung.html` ("Duyệt cả 4"); phần chưa vẽ chưa duyệt. Bốn điểm chốt: (1) có trang gốc "Thư viện" (Chung, Của tôi) và trang lớp, để đường dẫn bấm được; (2) **"Dạy" chỉ có khi mở từ buổi học**; (3) mở một bài ở hai thẻ thì thẻ mở sau chỉ xem; (4) quiz tự lưu cả câu "Nháp", không có nút Lưu riêng (cách chuyển Nháp thành dùng được: chưa chốt).
- **Người dùng nêu (tự lưu):** tự lưu áp dụng cho tất cả, **kể cả quiz do AI tạo**.
- **Chốt (bản đang sửa / bản đang dùng):** (1) tự lưu vào **bản đang sửa**, người dùng chưa thấy; (2) bấm **"Thoát"** thì bản đó thành bản đang dùng; (3) người đang mở dùng tiếp bản cũ, mở lại nhận bản mới; máy chủ **giữ tệp cũ 24 giờ**. Không khóa cập nhật khi có người đang dùng. Mục bị xóa hoặc Vô hiệu vẫn bị chặn như hiện nay.
- **Duyệt (6 điểm đi kèm, thay S3, S4 và điểm (4) về quiz "Nháp" khi khác):** (1) bỏ trạng thái **"Nháp"** của quiz; (2) bỏ hỏi **"Khóa lại để sửa?"** và **"Chia sẻ lại?"**, mục giữ nguyên trạng thái chia sẻ; (3) đóng ngang khi đang sửa thì màn xem hiện **"Áp dụng"** và **"Bỏ"** (bỏ thì hỏi lại); (4) **"Đổi tệp"** nằm trong bản đang sửa, hoàn tác được khi còn ở màn sửa; (5) lưu trên máy sau 0,5 giây; lên máy chủ khi ngừng sửa 3 giây, hai lần cách nhau ít nhất 10 giây, sửa liên tục thì 30 giây một lần; "Thoát" gửi ngay; (6) **không làm "bản trước lần sửa"** (đã áp dụng thì không quay lại bản trước).
- **Duyệt (5 điểm khi cập nhật bản phác):** (1) rời màn sửa bằng đường dẫn cũng áp dụng như "Thoát"; (2) mất mạng lúc Thoát thì có mạng lại không tự áp dụng, người sửa bấm "Áp dụng"; (3) màn xem hiện bản đang dùng, bấm "Sửa" để xem bản đang sửa; thẻ thư viện ghi "Có thay đổi chưa áp dụng"; (4) rời màn khi tệp mới đang tải thì dừng tải, giữ tệp cũ; (5) tab chỉ tải về bản mới do nơi khác sửa rồi thoát thì không tự áp dụng.
- **Duyệt (thứ tự làm):** đợt 1 vẽ "Tạo mới" và "thêm tài nguyên vào buổi"; đợt 2 chọn **một loại tài nguyên làm mẫu**, xem xét xong mới áp dụng đại trà; các đợt sau Claude tự xếp. Loại mẫu: **Audio**.
- **Nguyên tắc khung (người dùng nêu):** khung là nơi hiển thị nội dung; nội dung thuộc khung thì nằm trong khung, cân đối, nhất quán với khung. Ba cỡ: khung đôi (mỗi màn một bên), khung một màn (bằng một bên), khung dài (bằng cả hai bên). Bản phác vẽ khung theo cấu trúc thật của app.
- **Chốt (khung của phần nghe / đọc):** một màn: thẻ trắng dài, ảnh và chữ nằm trong cột rộng bằng một màn đặt giữa thẻ. Hai màn: ảnh và chữ chung một thẻ trắng, cân với thẻ quiz. Ảnh vừa ngang cột (chừa lề trên, trái, phải), chữ ở dưới. Icon bố cục là một trang / hai trang; "Từng câu" đứng trước và là mặc định.
- **Chốt (màn sửa, người dùng "Vẽ cả 5 quy tắc"):** vùng giữa là đúng màn Xem thử, chọn và sửa tại chỗ, liên kết hai chiều với panel. (1) Bấm là chọn, làm thử thì "Xem thử"; (2) nút menu chỉ đổi cách nhìn, không lưu; "Hiện đáp án", "Làm lại" mờ, đáp án đúng luôn đánh dấu; (3) quick menu chỉ có thao tác hay dùng, panel có đủ; (4) khung hiện theo dữ liệu đang có (xem mục dưới), không vẽ ô trống; (5) áp cho mọi loại, vẽ trước ở Audio. Panel thu gọn được; ô đang gõ chữ tối thiểu 14 px.
- **Chốt (khung theo dữ liệu):** có đến đâu hiện đến đó, tự bố trí: chỉ âm → biểu tượng loa trên thẻ dài; thêm ảnh → ảnh trong thẻ dài; thêm script → ảnh trên, script dưới (một màn); thêm quiz → hai màn.
- **Chốt (câu hỏi):** xóa được từng đáp án; cuối ô chữ có dấu × mờ để xóa nhanh chữ.
- **Chốt (quick menu):** dùng icon tối đa, cùng một bộ icon cho các loại tương tự. Ảnh: Tải ảnh, Đặt lại, Gỡ (×). Câu hỏi: chỉ hiện ở tiêu đề câu, không hiện ở đáp án.
- **Chốt (thao tác ảnh):** nháy đúp để phóng, thu, dời tâm; ảnh không nhỏ hơn khung.
- **Chốt (icon bố cục):** icon một trang cao bằng icon hai trang.
- **Chốt (nút của phần nào nằm trong panel phần đó):** ở màn sửa, nút thao tác của một phần đặt trong thẻ của phần đó ở panel, không đặt ở header phụ phía trên vùng giữa. Thẻ đặt theo **phần của tài nguyên**; thứ thuộc một phần không thành thẻ riêng (script, tệp âm nằm trong "Âm thanh"). Header phụ chỉ dùng khi rất nhiều thao tác (như PDF).
- **Duyệt (7 điểm của đợt 1, loại mẫu Audio):** (1) bài mới chưa đến ai đến khi "Thoát", sau đó ở màn xem, riêng tư, tại thư mục đang mở; (2) bài không có tệp mà chưa thêm gì thì Thoát hỏi bỏ, bài từ tệp được giữ; (3) tải tệp lỗi hoặc hủy thì không tạo bài; (4) bài mới đóng ngang: "Áp dụng" / "Bỏ" (bỏ là xóa), chưa áp dụng thì chưa dùng cho buổi được; (5) tạo từ buổi: lưu Của tôi, Thoát về buổi, đã thêm; (6) "Dùng cho buổi" chọn một buổi, ở lại màn xem; (7) bộ chọn bản phác mới có tìm theo tên, lọc loại.
- **Chưa kiểm:** thao tác thêm, chọn, dời, xóa mục trong từng loại có giống nhau không.

### Bộ icon quick menu (đề xuất, dùng chung mọi loại)
| Thao tác | Icon |
|---|---|
| Tải / đổi tệp, ảnh | mũi tên lên khay |
| Đặt lại | mũi tên vòng |
| Gỡ khỏi bài (giữ tệp gốc) | × |
| Xóa mục | thùng rác |
| Nghe từ đây | tam giác phát |
| Che chữ | khối gạch chéo |
| Ngắt / gộp dòng | mũi tên xuống giữa hai vạch / mũi tên lên |
| Tạo lại bằng AI | ngôi sao lấp lánh |
| Thu nhỏ / phóng to / xong | − / + / dấu tích |

## 1. Căn cứ
- ISO 9241-110 (nguyên tắc tương tác), 10 nguyên tắc Nielsen, WCAG 2.2 AA, đếm bước theo KLM.
- Quy tắc app: `SPEC.md` §8.8, §9, §11.6. Người dùng đã chọn **tự lưu** (01/12/2026).

## 2. Quy tắc chung (loại nào cũng theo)

### Tạo
- C1. "+ Tạo mới" chia nhóm: Soạn trong app · Từ tệp · Từ link, gói; mỗi loại một dòng giải thích.
- C2. Chọn loại (và tệp nếu cần) là vào thẳng màn sửa. Không có màn trung gian.
- C3. Tên điền sẵn theo tệp, sửa ngay ở đầu màn. Bỏ dở mục trống thì hỏi có bỏ không.
- C4. Gợi ý tự động chỉ áp dụng khi người dùng bấm.

### Sửa
- S1. Đầu màn: `← nơi vừa đến · Tên · trạng thái lưu | Hoàn tác · Làm lại · ▶ Xem thử`.
- S2. Thân: vùng làm việc (thanh công cụ trên, điều hướng dưới) và khung phải 320 px.
- S3. Tự lưu 3 giây sau khi ngừng sửa; trạng thái: Chưa lưu, Đang lưu, Đã lưu, Lưu lỗi (có Thử lại, tự thử lại).
- S4. Máy chủ kiểm phiên bản; bản đã đổi nơi khác thì hỏi, không đè.
- S5. Dữ liệu chưa hợp lệ: nói chỗ sai và có nút tới đúng chỗ.
- S6. Mọi thay đổi hoàn tác được (Ctrl+Z, Ctrl+Y). Ctrl+S lưu ngay.
- S7. Khung phải: thuộc tính của mục đang chọn ở trên, danh sách ở dưới. Xóa hàng loạt ở cuối danh sách, có hỏi.
- S8. Chưa có gì: nói bước đầu tiên và có nút làm bước đó.
- S9. Không đặt văn bản hướng dẫn thử nghiệm trong sản phẩm.

### Xem và dạy
- X1. Tên cố định: **Xem** (nhanh, hộp giữa màn), **Chi tiết** (quản lý), **Dạy**; trong màn sửa là **Xem thử**.
- X2. Thẻ, hộp Xem, Chi tiết cùng bộ nút: Dùng cho buổi (chính, với người dạy) · Dạy · Sửa · ⋯ (hộp Xem xếp nút chính ở góc phải chân hộp).
- X3. Xem trước dùng đúng bộ vẽ của khung dạy.
- X4. Màn dạy: một nút chính ("Tiếp" nếu có bước); tùy chọn ít đổi gom vào "Hiển thị"; nút không dùng được thì ẩn; Thoát về nơi vừa đến.
- X5. Không có quyền đổi thì chỉ hiện trạng thái, không hiện ô bị khóa.

### Chung
- G1. Mỗi vùng tối đa một nút chính; hàng lặp lại dùng nút phụ.
- G2. Không phần tử nào đè nhau ở 1024 và 1366 px.
- G3. Vùng bấm ≥ 24 px; làm được bằng bàn phím; tiêu điểm thấy rõ.
- G4. Đang tải, trống, lỗi đều nói bước tiếp theo.

## 3. Riêng cho PDF
- Tải xong: nếu tìm thấy chỗ trống thì hiện gợi ý "Thêm N ô" / "Bỏ qua".
- Thanh công cụ: Chọn, Điền, Đánh dấu, Che, Nối, Tô màu, Vùng nhìn, Media, "Tìm chỗ trống". Hẹp hơn 1100 px thì ẩn phím tắt, công cụ được xuống dòng.
- Khung phải: Đáp án, Vùng chọn, Media, Trang (kèm số lượng).
- Dạy: Lùi, Tiếp, Bước, Trang | Hiện hết, Bút, Hiển thị, Phím, Thoát.

## 4. Nghiệm thu
| Việc | Đạt khi | Hiện nay (đo 0.12.116) |
|---|---|---|
| Tạo PDF đến màn đặt ô | 2 lần bấm + chọn tệp | 5 + chọn tệp |
| Thêm các ô gợi ý | thêm 1 lần bấm | chưa đo |
| Thẻ đến màn Dạy | 1 lần bấm | 2 (⋯, Dạy; theo mã) |
| Thẻ đến màn sửa file | 1 lần bấm | 3 (⋯, Sửa, Sửa file) |
| Đưa vào buổi | 2 lần bấm | 2 |
| Soát Nielsen | không lỗi mức ≥ 2 | còn lỗi |
| 1024 và 1366 px | không đè, không cuộn ngang | thanh công cụ đè nút ở 1366 |

Mục tiêu số bấm là đề xuất, chưa thử với giáo viên.

## 5. Khác bản phác PDF và đặc tả hiện tại (cần duyệt)
1. Bỏ màn trung gian "Sửa tài nguyên" của PDF; tên sửa ở đầu màn, mô tả và tag ở Chi tiết.
2. "Dạy ▶" trong màn sửa đổi thành "▶ Xem thử" và là nút chính.
3. Tự lưu 3 giây (đang 0,8 giây), thêm kiểm phiên bản. Loại khác đổi từ nút Lưu sang tự lưu (§11.6, §11.7).
4. "Xóa ô trống", "Dán đáp án" rời thanh công cụ vào khung Đáp án ("Xóa ô trống" gộp vào "Xóa hết trang này…" và nút xóa từng ô).
5. Gộp Audio, Video, Ảnh thành công cụ "Media".
6. Màn dạy gom tùy chọn vào "Hiển thị"; khi đã hiện hết thì nút "Hiện hết" đổi thành "Ẩn hết"; "Xóa nét" chỉ hiện khi dùng Bút.
7. Bỏ khung "Thử nhanh".
