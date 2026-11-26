# Đề xuất kế hoạch: sửa UI mốc 12 theo bản phác

> Bản 1 (26/11/2026). **Chưa duyệt, chưa code.** Căn cứ: bản đánh giá UI/UX mốc 12 so với bản phác "Phác tài nguyên và luồng vận hành theo vai" (https://claude.ai/artifact/MG5ubEnTPUc9AwXk7ekwQP), điểm chung 5,6/10 trên 18 cặp màn; `SPEC.md` bản 3.2 (§9.2, §11.5, §11.6, §16.1); `DE-NGHI-SUA-DAC-TA-3-2.md` mục 3–11.
>
> **Thứ tự ưu tiên khi bản phác và đặc tả khác nhau:** đặc tả thắng (CLAUDE.md). Màu: giữ Soft Mono (đen trắng), không chép màu xanh của bản phác. Chỗ khác nhau ghi ở mục "Câu hỏi cần duyệt".

## 0. Phạm vi

**Làm:** 18 màn đã chấm (1, 2, 3, 4, 5, 6a, 6b, 6c, 8, 9, 10, 11a, 11b, 11c, 12, 14, 15, 16A) và lỗi màn đang dạy.

**Không làm** (thuộc mốc sau, giữ nguyên kế hoạch): 17a–17e công cụ giảng dạy, dock 4 tab, gamification, Thêm nhanh (mốc 13); 16B–16D phòng chờ, Live Quiz, màn học sinh (mốc 14); 13 Phụ đạo (mốc 16); 7 là sơ đồ, không phải màn.

**Mục tiêu đo được:** mỗi màn đạt ≥ 8/10 khi chấm lại cùng cách; không còn chữ bị cắt, nút tràn khỏi khung; mọi nút bấm được bằng cú bấm thật (không `force`).

**Trước khi code:** nhánh phiên đang ở `d1a59c2` (0.12.30), `main` đã có `776bf87` (0.12.31). Gộp `main` vào nhánh trước, rồi số phiên bản tiếp tục từ `0.12.32`.

## 1. Tám đợt

Mỗi đợt là một lần lệnh "code", tăng một số phiên bản, một commit. Thứ tự theo mức nghiêm trọng.

### Đợt 1 · `0.12.32` · Màn đang dạy bị che (lỗi nặng)

**Gốc lỗi (đã xác định):** `src/player/player.css:2-6` cho khung trình dạy `.pl` là `position: fixed; inset: 0; z-index: 50`. Thanh buổi `.teach-bar` và khung mã `.teach-shell__code` chỉ có `z-index: 20` (`src/app/ops.css:818, 834`). Nên trình dạy phủ kín cả màn, che hai khối này. Nút "Thoát" của trình dạy chỉ gọi `setBar(true)` (`src/app/TeachShell.tsx`), trình dạy vẫn phủ nên không có tác dụng.

**Sửa:**
1. Trong màn buổi, trình dạy nằm **trong** vùng `.teach-shell__stage`, không phủ toàn màn: thêm quy tắc `.teach-shell .pl { position: absolute; inset: 0; z-index: auto }` (hoặc prop `embedded` cho `Player`). Không đổi trình dạy khi mở từ Kho bài / Giáo trình.
2. Bố cục `.teach-shell` thành hai hàng: vùng chiếu (co giãn) và thanh buổi (cố định dưới). Thanh buổi không đè lên slide.
3. Khung mã + QR ở góc trên phải, nằm trên vùng chiếu, `z-index` cao hơn trình dạy. Có nút thu nhỏ khung mã thành nhãn "Mã 123456 · Đã vào N".
4. "Thoát" của trình dạy trong màn buổi: thoát toàn màn hình và hiện lại thanh buổi; không đóng buổi.
5. Không thêm công cụ 17a (để mốc 13).

**Nghiệm thu (e2e trình duyệt thật):** buổi Live Course có mục lesson đang chiếu: (a) `elementFromPoint` ở giữa khung mã trả về phần tử trong khung mã; (b) bấm thật "Thu gọn", mục thứ hai, "Kết thúc" đều có tác dụng; (c) sau "Thoát" vẫn bấm được thanh buổi; (d) mở bài từ Kho bài vẫn toàn màn như cũ.

### Đợt 2 · `0.12.33` · Học sinh: Gán lớp, Bảo lưu, Ngừng học, ngăn chi tiết (11a–11c)

Tệp: `src/app/StudentEnroll.tsx`, `src/app/SchoolPeople.tsx` (bảng học sinh), `src/app/ops.css`.

**11b Gán lớp** (`EnrollPanel`, dòng 38–187):
- Danh sách lớp đích **bỏ các lớp mà mọi em đang chọn đều đang học** (hiện chỉ bỏ `from`). Mặc định chọn lớp đầu tiên hợp lệ; không còn lớp nào thì báo "Các em đã ở mọi lớp đang mở".
- Bên trái: ô tìm không dấu và danh sách học sinh có ô tick (lọc nhanh "Chưa có lớp"), các em đang chọn tick sẵn. Tick thêm thì em hiện ngay bên phải với nhãn "+ Mới".
- Bên phải: em đã ở lớp đích mà vẫn được tick thì gắn nhãn "Đã ở lớp này" và không gửi lên.
- Nút "Gán lớp (N em)" ghi đúng số em sẽ thêm.

**11c Bảo lưu / Ngừng học** (`changeStatus`, dòng 189 trở đi): thay hộp gõ chữ bằng ngăn bên cùng kiểu Gán lớp:
- Chọn lớp bằng nút chọn: từng lớp của em (kèm trạng thái hiện tại) và "Tất cả các lớp". **Bỏ việc gõ số thứ tự / "tất cả".**
- Ngày hiệu lực dùng ô chọn ngày (`type="date"`), không gõ `yyyy-mm-dd`. Bảo lưu có thêm "Ngày quay lại" (để trống được).
- Lý do: ô chữ.
- Ngừng học có bước xác nhận nêu rõ: lớp nào, từ ngày nào, hồ sơ không bị xóa.
- Mở lại (`active`) dùng cùng ngăn.

**11a Bảng và ngăn chi tiết** (`StudentDrawer`, dòng 268 trở đi):
- Bỏ dòng "—" thừa dưới tên; hàng không xuống dòng (tên cắt bằng dấu "…", có chú thích khi rê chuột).
- Ngăn chi tiết đủ khối theo bản phác: đầu ngăn có chữ cái đầu tên làm ảnh đại diện, ngày sinh, phụ huynh và số liên hệ; các lớp của em, mỗi lớp có nút Chuyển / Bảo lưu riêng; yêu cầu đang chờ duyệt; lịch sử xếp lớp; ghi chú giáo viên (chỉ xem, đọc từ `/schools/:sid/students/:stid/notes`); nút "Sửa hồ sơ".
- "Nhập từ file" chuyển lên thanh công cụ của bảng, không nằm trong ngăn của một em.

**Nghiệm thu:** gán một em đang ở 3A thì danh sách đích không có 3A; tick thêm em thứ hai thì bên phải có 2 nhãn "+ Mới"; bảo lưu chọn lớp bằng nút và ngày bằng ô ngày, không có ô gõ số thứ tự; ngừng học có bước xác nhận; ngăn chi tiết có đủ 6 khối.

### Đợt 3 · `0.12.34` · Lỗi hiển thị chung (tràn, cắt chữ, tự cuộn, "Sắp có")

1. **Thẻ Thư viện tràn nút** (`src/app/KhoBai.tsx`, ô chọn chế độ ở dòng 454): nút của thẻ đưa vào menu "⋯" (Nhân bản về Của tôi, Bản mới, Gỡ…); trên thẻ chỉ giữ một nút chính "Dùng" và nhãn chế độ. Ô chọn chế độ của Học vụ chuyển vào trang chi tiết (đợt 4).
2. **Ô tìm Thư viện chiếm hai hàng:** tìm + lọc loại trên một hàng.
3. **Dòng giáo trình tràn khung** (`src/app/GiaoTrinh.tsx` khoảng dòng 533–760): hàng tài nguyên dùng lưới cột cố định (tên co lại, cắt "…"; nút gom vào menu "⋯"). Áp luôn cho các dòng ST-1-1-1, ST-2-1-4, ST-2-2-2, ST-2-2-3 đã thấy lỗi.
4. **Bảng lịch giai đoạn bị cắt chữ** (`src/app/ClassSchedule.tsx` dòng 148–260): đặt độ rộng tối thiểu cho từng cột (Thứ, Giờ, Hình thức, Cơ sở) để đọc đủ "Thứ 2", "Tại lớp"; bảng hẹp thì cuộn ngang trong khung, không cắt chữ.
5. **Trang lớp tự cuộn xuống** (`src/app/ClassJourney.tsx` dòng 33–37, `scrollIntoView` lúc mở): bỏ tự cuộn cả trang. Danh sách buổi tự cuộn **bên trong khung của nó** tới buổi kế tiếp; trang mở ở đầu, thấy "Cần biết trước khi dạy".
6. **Mục "Sắp có"** (`src/app/OpsKit.tsx`): kiểm mọi màn dùng mục này đều đặt ở cuối trang, đóng sẵn (§9.2 mục 14). Màn chuẩn bị buổi đang hiện "Sắp có (3)" giữa luồng: chuyển xuống cuối.

**Nghiệm thu:** một kiểm e2e chung "không tràn" chạy qua Thư viện, Giáo trình, Cài đặt lớp ở cỡ 1280×820: mọi nút / ô chọn nằm trong khung cha (`getBoundingClientRect` của con không vượt cha); mọi `<select>` của bảng lịch có `scrollWidth <= clientWidth`; mở trang lớp thì `scrollY === 0`; "Sắp có" là phần tử cuối của trang.

### Đợt 4 · `0.12.35` · Thư viện (1) và trang Chi tiết tài nguyên (2)

Tệp: `src/app/KhoBai.tsx`, trang mới `src/app/ResourceDetail.tsx`, `src/app/accountRoutes.ts`. Máy chủ đã có `GET /lib/items/:iid`, `GET /lib/items/:iid/usage`, `PATCH /lib/items/:iid/visibility`, `POST /lib/items/:iid/review`; không cần API mới.

**Màn 1 Thư viện:**
- Giữ 2 tab **Hệ thống / Của tôi** theo đặc tả §11.6. Thêm hàng lọc theo chế độ hiển thị: Tất cả · Riêng tư · Theo giáo trình · Công khai · Chờ duyệt (bản phác vẽ thành tab; xem câu hỏi Q1).
- Học vụ thấy nhãn số "Chờ duyệt N" dẫn sang màn Duyệt bài.
- Thẻ: ảnh đại diện theo loại (icon nét theo loại tài nguyên trên nền xám nhạt, có ảnh thật thì dùng ảnh), không còn ô xám trống; nhãn chế độ; nhãn "Chờ duyệt"; dòng "Dùng ở N lesson".
- Bấm thẻ mở trang chi tiết.

**Màn 2 Chi tiết tài nguyên** (trang mới, đường dẫn kiểu `#/thu-vien/<id>`):
- Cột trái: xem trước (bài giảng: ảnh slide đầu và nút Xem; PDF / ảnh / video / audio: trình xem; link: địa chỉ và nút mở thẻ mới).
- Thông tin: tên, loại, chủ bài, ngày tạo / sửa, dung lượng.
- **"Đang dùng ở"**: danh sách lesson và buổi (từ `/usage`), mỗi dòng bấm được.
- Cột phải, **chế độ hiển thị**: 3 nút chọn Riêng tư / Theo giáo trình / Công khai. Chủ bài: chọn Công khai thì thành nút "Trình duyệt công khai" (vào hàng chờ). Học vụ: đổi trực tiếp.
- Khối Học vụ: trạng thái duyệt, ghi chú lần duyệt trước.
- Nút: Dùng cho buổi, Nhân bản về Của tôi, Sửa (bài giảng), Xóa (hỏi xác nhận, §8.8).

**Nghiệm thu:** thẻ không có ô xám trống; lọc "Chờ duyệt" chỉ ra bài chờ; trang chi tiết hiện đủ "Đang dùng ở" khớp số trên thẻ; giáo viên trình duyệt được, Học vụ đổi chế độ được.

### Đợt 5 · `0.12.36` · Kho giáo trình (3)

Tệp: `src/app/GiaoTrinh.tsx` (787 dòng; tách phần cây ra `CurriculumTree.tsx` nếu cần), `src/app/ops.css`.

- **Hai cột:** trái là cây Giáo trình › Level › Unit › Lesson (mở / gập, ô tìm không dấu theo mã và tên, nhãn số buổi định mức của Unit; vượt định mức thì nhãn cảnh báo kèm chữ). Phải là chi tiết mục đang chọn. Không còn một trang dài ~2.900 px.
- **Chọn Lesson:** mã, tên, danh sách tài nguyên của set; mỗi dòng ghi "Trỏ tới thư viện" hoặc "Riêng của giáo trình"; thao tác: Thêm từ thư viện, Tải lên, Gắn link, Đưa ra thư viện, Gỡ khỏi set (hỏi).
- **Chọn Unit:** định mức buổi (sửa được), danh sách lesson, mốc giữa / cuối kỳ.
- **Chọn Giáo trình:** thông tin chung và **"Lớp đang dùng"** (lớp, unit, buổi hiện tại) như hiện có.
- Nhớ mục đang chọn trên đường dẫn để quay lại đúng chỗ.

**Nghiệm thu:** cao trang ≤ 1 màn (cây và chi tiết cuộn riêng); chọn lesson ST-2-2-3 thì cột phải hiện đủ tài nguyên, không tràn; tìm "2-2" lọc đúng cây.

### Đợt 6 · `0.12.37` · Trang lớp (4), Chuẩn bị buổi (5), hộp 6a và 6c

Tệp: `src/app/ClassBrief.tsx`, `src/app/ClassJourney.tsx`, `src/app/SessionPrep.tsx`, `src/app/StudentWorks.tsx`, `src/app/ResourcePicker.tsx`.

**Màn 4 Trang lớp:**
- Khung "Cần biết trước khi dạy" hiện sẵn **3 thẻ buổi gần nhất** (không ẩn sau "Xem thêm"): lesson đã dạy và trạng thái, tên em vắng / muộn, bài về nhà, ghi chú. Thêm thẻ **"Còn dang dở"**: tài nguyên chưa chiếu, em chưa nộp sản phẩm, báo cáo chưa chốt.
- Câu nhắc hành động ở đầu khung, ví dụ "Gia Bảo vắng 2 buổi liên tiếp". Buổi cũ hơn mới nằm sau "Xem thêm".
- Danh sách buổi: buổi kế tiếp được tô (nền `ui.selection`, chữ đậm) kèm lesson gợi ý và nút "Chuẩn bị buổi này".

**Màn 5 Chuẩn bị buổi** (`SessionPrep.tsx`):
- Thanh đầu: tên buổi và nút chính **"Bắt đầu buổi"** ở trên cùng (không ở đáy).
- **Phần 1 · Thông tin buổi** đứng đầu: ngày giờ, hình thức, giáo viên; chế độ buổi là **nút chia đoạn 3 lựa chọn** (Trình chiếu / Live Course / Live Quiz), không dùng ô xổ xuống; dải "Từ buổi trước".
- **Phần 2 · Chọn nội dung** với 3 nhóm; tiêu đề nhóm Giáo trình, Thư viện có nút "+ Nội dung" cùng hàng; lesson có set thì có Thu gọn / Mở rộng, tài nguyên tụt một cấp; kéo ⋮⋮ đổi thứ tự. Bỏ khối "Lesson của buổi" đứng trước Phần 1.
- Nhóm Sản phẩm học sinh: mỗi em một hàng có chữ cái đầu tên, các sản phẩm dạng nhãn (bấm mở, có nút gỡ), nút "+ Thêm".
- **Cột phải:** tiến độ Unit theo **danh sách lesson** (đã dạy / đang dạy / chưa), ô "Đã dạy xong lesson chính", khung Live (chế độ, mã khi đã mở); ghi chú chuẩn bị.
- "Sắp có" xuống cuối trang (đợt 3).

**Hộp 6a Chọn từ giáo trình:**
- Cột trái chuyển nhóm (Giáo trình / Thư viện) như §5.2.
- Chọn giáo trình (nút chọn khi lớp có nhiều giáo trình), ô tìm lesson, **danh sách lesson** kèm nhãn trạng thái (đã dạy, đang dạy, chưa); bỏ hai ô xổ xuống.
- Chọn lesson thì hiện set với ô tick từng tài nguyên, nhãn "chưa chiếu" / "đã chiếu ở buổi X" / "để buổi sau" dạng huy hiệu (không phải danh sách gạch đầu dòng).
- Chân hộp: "Đã chọn N mục" và nút "Thêm vào buổi".

**Hộp 6b Chọn từ Thư viện:** gom lọc về một hàng (tab, tìm, loại); giữ phần còn lại.

**Hộp 6c Sản phẩm học sinh:**
- Trái: danh sách học sinh kèm số sản phẩm, mở sẵn em vừa bấm "+ Thêm".
- Phải: 2 tab **Dán link / Tải lên**, ô tên hiển thị, nút "Thêm sản phẩm"; dưới là các sản phẩm em đã có trong buổi (mở, gỡ có hỏi).
- Tải lên dùng lại đường tệp của lớp (`POST /schools/:sid/classes/:cid/files`) rồi gắn vào sản phẩm (`POST .../works`); khi code kiểm lại hai API đủ chưa, thiếu thì ghi Tự quyết.

**Nghiệm thu:** mở trang lớp thấy 3 thẻ buổi và thẻ dang dở ngay; màn 5 có thứ tự Phần 1 → Phần 2, nút Bắt đầu nằm trong màn đầu tiên (không cuộn); 6a không còn `<select>` chọn lesson, có ô tìm và đếm số đã chọn; 6c tải lên được một ảnh và thấy trong danh sách.

### Đợt 7 · `0.12.38` · Sau buổi (15)

Tệp: `src/app/SessionAfter.tsx`, `src/app/SessionPanel.tsx`.

- Từ ngăn dài ~2.300 px thành **trang riêng** (hoặc ngăn rộng có thanh dưới cố định; xem Q4) với nút Lưu nháp / Chốt buổi luôn thấy.
- **Một bảng học sinh**: mỗi em một hàng gồm điểm danh (3 nút biểu tượng theo §7: vòng xanh có dấu tích, vòng cam, vòng rỗng có gạch chéo đỏ; kèm nhãn ẩn), bài về nhà, nhận xét ngắn. Bỏ hai danh sách tách rời.
- Ô "Bài đã dạy" theo 3 nhóm (Giáo trình kèm số mục đã chiếu, Thư viện, Sản phẩm học sinh kèm số bài đã chữa) và dòng Hoạt động.
- Ô "Đã dạy xong lesson chính", nhận xét chung.
- **Gửi phụ huynh:** sao chép từng em (như có) và **"Chia sẻ ảnh"**: vẽ thẻ nhận xét của em thành ảnh PNG trên trình duyệt, dùng chia sẻ của hệ thống nếu có, không thì tải về.

**Nghiệm thu:** điểm danh và bài về nhà của một em sửa trên cùng một hàng; biểu tượng giống 17b; Lưu nháp / Chốt thấy được mà không cuộn; "Chia sẻ ảnh" tạo được tệp PNG.

### Đợt 8 · `0.12.39` · Màn quản trị và luồng ngắn (8, 9, 10, 12, 14, 16A)

**Màn 8 Admin** (`src/app/SysPages.tsx` hoặc `SchoolAdmin.tsx`, tùy màn đã thử): bảng tài khoản có cột vai, trạng thái, lần đăng nhập cuối; bấm hàng mở **ngăn chi tiết** với ô tick vai (Học vụ, Vận hành, Giáo viên), Ngừng / Mở lại, Xóa (hỏi). Bỏ ma trận công tắc.

**Màn 9 Duyệt bài** (`src/app/ChoDuyet.tsx`):
- Chọn bài trong hàng chờ thì **xem trước tự hiện** (không cần bấm).
- 3 quyết định dạng nút chọn (Duyệt Công khai / Duyệt Theo giáo trình / Đề nghị sửa) + ô ghi chú (bắt buộc khi Đề nghị sửa) + nút "Xác nhận".
- Tab: Chờ duyệt / Đã đề nghị sửa / Đã duyệt. Khối phụ phía trên chuyển xuống dưới hàng chờ.

**Màn 10 Lập lớp và lịch** (`src/app/ClassHub.tsx`, `ClassSchedule.tsx`, tab "Cài đặt lớp"): một màn hai cột. Trái: thông tin lớp, giáo trình của lớp (chính / phụ), lịch theo giai đoạn dạng **hàng tóm tắt** ("Giai đoạn 1 · Thứ 2, Thứ 5 · 17:30 · Tại lớp · 12 buổi · OW-1"), bấm hàng mới mở sửa. Phải: danh sách học sinh **chỉ xem** (kèm em bảo lưu, em chờ chuyển vào, nút tắt "+ Thêm học sinh" mở Gán lớp) và **các buổi sẽ tạo** từ lịch.

**Màn 12 Giáo viên** (`src/app/SchoolPeople.tsx`, `TeacherPage.tsx`): bấm tên mở **ngăn bên** (theo §9.2): tên, số điện thoại (sửa được), trạng thái; vai theo lớp (Chủ nhiệm, Dạy thay theo buổi / khoảng ngày) với nút Gán / Gỡ; Sửa / Ngừng / Xóa (đã có buổi dạy thì chỉ Ngừng). Trong ngăn có link "Xem lịch và buổi dạy" tới trang riêng hiện có.

**Màn 14 Hôm nay** (`src/app/Today.tsx`, `SchoolToday.tsx`): lời chào và ngày; khối buổi hôm nay đứng đầu (mỗi buổi có nút Chuẩn bị); ô số liệu bằng 0 thì ẩn; thêm khối **lối vào nhanh** theo vai (Lớp của tôi, Thư viện, Giáo trình, Học sinh).

**Màn 16A Học sinh vào buổi:** gộp thành **một màn**: ô mã ở trên; mã đúng thì lưới tên hiện ngay bên dưới, không qua bước thứ hai. Giữ nút quét QR.

**Nghiệm thu:** Admin bấm hàng mở ngăn; Duyệt bài chọn bài là thấy xem trước, Đề nghị sửa không có ghi chú thì không xác nhận được; Cài đặt lớp thấy đủ lịch, học sinh, buổi sẽ tạo trong một màn; Giáo viên gán / gỡ chủ nhiệm trong ngăn; HS nhập mã đúng thì thấy lưới tên cùng màn.

## 2. Kiểm thử

- Mỗi đợt viết e2e cho từng tiêu chí nghiệm thu trên (Playwright, 1280×820, bấm thật, không `force`).
- Thêm một bộ kiểm chung **"không tràn"** dùng lại cho mọi màn vận hành.
- Sửa các e2e cũ đổi theo giao diện mới (hộp Bảo lưu / Ngừng, 6a, Sau buổi, Duyệt bài).
- Theo CLAUDE.md: code xong mỗi đợt thì dừng, chỉ chạy test khi có lệnh "chạy test".
- Xong 8 đợt: chụp lại 18 cặp màn và chấm lại cùng cách, ghi điểm mới vào `LICH-SU.md`.

## 3. Câu hỏi cần duyệt

- **Q1 · Tab Thư viện.** Bản phác vẽ 5 tab (Tất cả / Của tôi / Công khai / Theo giáo trình / Chờ duyệt); đặc tả §11.6 chốt 2 tab (Hệ thống / Của tôi). Đề xuất: giữ 2 tab, thêm hàng lọc theo chế độ.
- **Q2 · Chi tiết giáo viên.** Bản phác dùng ngăn bên; app có trang riêng nhiều thông tin. Đề xuất: ngăn bên để sửa và gán vai, giữ trang riêng để xem lịch.
- **Q3 · Ngăn học sinh có ghi chú giáo viên.** Có API thêm ghi chú; khi code kiểm API đọc ghi chú, thiếu thì thêm API đọc (cùng quyền `student.note`).
- **Q4 · Sau buổi.** Trang riêng hay ngăn rộng? Đề xuất: trang riêng, vì có bảng nhiều cột.
- **Q5 · Chia sẻ ảnh.** Đề xuất: vẽ ảnh trên trình duyệt, không cần máy chủ.
- **Q6 · Thứ tự đợt.** Đề xuất đúng thứ tự trên (lỗi nặng và lỗi ghi sai dữ liệu trước, làm lại bố cục sau).

Không có mục nào cần sửa đặc tả: mọi việc trên làm theo đặc tả 3.2 và các mục đã chốt trong `DE-NGHI-SUA-DAC-TA-3-2.md`.
