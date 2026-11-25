# Đề nghị sửa đặc tả · mô hình vận hành 3.2 (đã chốt, đã sửa SPEC.md bản 3.2 ngày 25/11/2026)

Tổng hợp cuộc thảo luận ngày 25/11/2026 và bản phác 23 màn: https://claude.ai/artifact/MG5ubEnTPUc9AwXk7ekwQP
Chưa sửa `SPEC.md`, chưa code. Sau khi bạn duyệt, nội dung này chuyển vào "Đề nghị sửa đặc tả" của `docs/nhat-ky/LICH-SU.md`, rồi mới sửa `SPEC.md`.

**Nhãn:**
- **[Chốt]**: bạn nêu, hoặc bạn đã trả lời "đồng ý".
- **[Phác]**: tôi tự đặt khi vẽ màn, bạn chưa duyệt riêng.
- **[Mở]**: câu hỏi chưa có trả lời. Mục 12 ghi kết quả 15 câu đã trả lời ngày 25/11/2026; các nhãn [Mở] bên dưới đã được giải quyết ở mục 12.

---

## 1. Vai trò và tài khoản (thay §15 bảng vai trò)

| Vai | Việc chính | Nhãn |
|---|---|---|
| Admin | Có mọi quyền, chủ yếu lo kỹ thuật. Tạo trường, tạo tài khoản Quản lý và Giáo viên, gán vai Học vụ / Vận hành. | [Chốt] |
| Quản lý · Học vụ | Duyệt và chỉnh sửa bài giảng của cả Giáo trình và Thư viện. Đặt chế độ hiển thị cho tài nguyên. | [Chốt] |
| Quản lý · Vận hành | Giáo viên: tạo, sửa, ngừng, xóa, gán và gỡ vai với lớp. Học sinh: tạo, sửa, ngừng, chuyển lớp; **không xóa dữ liệu học sinh** (câu 14). Lớp: tạo, sửa. Phụ đạo: lập lịch, chốt nội dung, phân công dạy. | [Chốt] |
| Giáo viên | Chuẩn bị và dạy buổi, cập nhật thông tin học tập, portfolio học sinh, gửi báo cáo phụ huynh. | [Chốt] |
| Học sinh | Không đăng nhập. Chỉ vào app khi buổi bật Live Course hoặc Live Quiz. | [Chốt] |

- Một Quản lý có thể giữ Học vụ, Vận hành hoặc cả hai, do Admin gán. [Chốt]
- Giai đoạn đầu chỉ có 1 trường, Quản lý kiêm cả Học vụ và Vận hành. [Chốt]
- Đổi tên vai "Điều hành" thành "Vận hành" trong mọi tài liệu và app. [Chốt, câu 1]
- Giữ cấu trúc nhiều trường trong dữ liệu, chỉ ẩn phần chọn trường. [Chốt, câu 15]
- Màn 8: tài khoản Quản lý có ô "Cũng là giáo viên" để có thêm màn Hôm nay và lớp chủ nhiệm. [Phác]
- Màn 8: việc tạo giáo viên hằng ngày do Vận hành làm ở màn 12. Admin vẫn tạo được. [Phác]

**Khác với đặc tả hiện tại:** §15 ghi Admin tạo tài khoản và Điều hành chỉ mời giáo viên vào trường. Mô hình mới cho Vận hành tạo, sửa, ngừng và xóa giáo viên.

---

## 2. Giáo trình, Lesson và Buổi (thay §11.5, §16.0 phần lộ trình, §0.4 thuật ngữ)

### 2.1 Định nghĩa [Chốt]
| Đơn vị | Thuộc | Là gì |
|---|---|---|
| Giáo trình | Kho Giáo trình | Cây **Level › Unit › Lesson**, ví dụ Our World: OW-1 (Level) › OW-1-1 (Unit) › OW-1-1-3 (Lesson). |
| Lesson | Unit | Đơn vị nội dung khai báo sẵn: 1 bài giảng cùng một **set** tài nguyên đi kèm. Lesson cũng có thể đứng một mình, không có set. |
| Buổi (session) | Lớp | Một buổi học thật, có ngày giờ, thuộc một Unit. Hiện dạng "OW-1 · Unit 1 · buổi 3/6". |
| Tài nguyên | Set của lesson, Thư viện, hoặc tải lên | Buổi chỉ **trỏ tới** tài nguyên, không chép. |

- Mã OW-1-1-x là **mã Lesson**, không phải mã buổi. [Chốt]
- Mỗi buổi giáo viên chọn lesson để dạy. Thường 1 buổi dạy 1 lesson, nhưng giáo viên được quay lại lesson cũ. [Chốt]
- **Định mức buổi/Unit:** mỗi Unit có số buổi định mức riêng (có thể 4, 5, 6, 7 hoặc 8), do Học vụ khai trong giáo trình. Đây chỉ là số tham khảo để đếm và nhắc, không chặn. Khi vượt thì số đếm đổi màu để Vận hành thấy. [Chốt, câu 11; phần đổi màu là Phác]
- Set tài nguyên của lesson **không chia sẵn** "Phần 1 / Phần 2". [Chốt]

### 2.2 Tiến độ theo lesson, không theo ngày
Tôi đưa ra phân tích này khi trả lời câu hỏi Lesson / Buổi của bạn. Bạn không phản đối và các màn sau đều dựng theo nó, nhưng bạn chưa xác nhận riêng.
- Tiến độ đi theo **lesson đã dạy xong**. Hệ thống gợi ý lesson kế tiếp chưa xong cho buổi kế tiếp.
- Hệ thống **tự ghi tài nguyên nào đã chiếu** trong buổi.
- Giáo viên tick **"Đã dạy xong lesson chính"** (ở màn 5 và màn 15). Không tick thì lesson còn "dạy dở", buổi sau gợi ý tiếp và xếp phần chưa chiếu lên đầu.
- Các tình huống: lớp nhanh dạy 2 lesson/buổi thì thêm lesson kế tiếp. Buổi ôn tập hoặc kiểm tra thì mở lại tài nguyên của lesson cũ. Buổi nghỉ thì không cần dời bài. Hết lesson của Unit thì gợi ý "Sang Unit 2" để giáo viên xác nhận.

**Thay trong đặc tả:**
- §16.0 "buổi kế tiếp nhận lesson kế tiếp, buổi nghỉ thì các bài sau tự dời".
- §11.5 và §16.0 "số buổi của từng lesson (1–10)": bỏ. Thay bằng định mức buổi của từng Unit (tham khảo). [Chốt, câu 11]

### 2.3 Kho Giáo trình riêng [Chốt]
- Giáo trình là **kho riêng**, tách khỏi Thư viện, do Học vụ quản.
- Mặc định chỉ lớp được gán giáo trình mới thấy. Vận hành gán giáo trình cho lớp, và một lớp có thể có nhiều giáo trình.
- **Điều kiện tôi thêm vào và bạn đồng ý cùng 3 điểm:** tài nguyên chỉ lưu một nơi. Set của lesson chỉ chứa con trỏ, nên sửa một lần thì mọi nơi dùng bản mới.
- Màn 3 [Phác]:
  - Mỗi mục trong set ghi rõ "Trỏ tới thư viện" hoặc "Riêng của giáo trình".
  - Set thêm tài nguyên được theo 3 cách: Từ thư viện, Tải lên, Gắn link.
  - Bài giảng chính của lesson mở đầu tiên khi dạy.
  - Màn có danh sách các lớp đang dùng giáo trình, kèm vị trí unit và buổi của từng lớp.

---

## 3. Thư viện và chế độ hiển thị (thay §11.3, §11.6)

### 3.1 Thư viện [Chốt]
- Thư viện chứa mọi loại tài nguyên: bài giảng, PDF, audio, video, link.
- Có 2 tab: **Hệ thống** (tài nguyên Công khai đã duyệt) và **Của tôi**.
- Tài nguyên do một tài khoản tạo mặc định **Riêng tư**. Chủ bài bật Công khai thì giáo viên khác mới dùng được.

### 3.2 Ba chế độ hiển thị
| Chế độ | Ai thấy | Mặc định cho | Nhãn |
|---|---|---|---|
| Riêng tư | Chỉ chủ bài, dùng cho lớp mình dạy | Bài giáo viên tự tạo | [Chốt] |
| Theo giáo trình | Chỉ lớp được gán giáo trình chứa bài đó | Bài nằm trong giáo trình | [Chốt] |
| Công khai | Mọi giáo viên | Không có | [Chốt] |

- **Công khai cần Học vụ duyệt.** Chủ bài bấm "Trình duyệt công khai" thì bài vào hàng chờ. Trong lúc chờ, chủ bài vẫn dùng bài cho lớp mình. Học vụ đổi được chế độ của mọi bài, bất cứ lúc nào. [Chốt]
- Màn 9, Học vụ có 3 quyết định [Phác]:
  - Duyệt và hiện Công khai.
  - Duyệt nhưng chỉ Theo giáo trình.
  - Đề nghị sửa, ghi chú gửi chủ bài là bắt buộc.
  Hàng chờ dùng chung cho mọi Học vụ. Bản sửa của bài đã Công khai cũng vào hàng chờ.
- Màn 2: chi tiết tài nguyên có danh sách "Đang dùng ở" (lesson, buổi), chỉ là con trỏ. [Phác]
- Màn 1: mỗi thẻ có nhãn chế độ, nhãn "Chờ duyệt" và số lesson đang dùng. [Phác]
- Bài Riêng tư của giáo viên được Học vụ đưa vào lesson thì thành "Theo giáo trình" cho các lớp ấy; chủ bài vẫn là giáo viên, bản trong giáo trình chỉ Học vụ sửa. [Chốt, câu 2]

**Thay trong đặc tả:**
- Ba tầng "Thư viện chung / Của tôi / Của lớp" ở §11.6 thành Hệ thống / Của tôi cùng 3 chế độ hiển thị.
- "Của lớp" (sản phẩm học sinh) chuyển thành nhóm Sản phẩm học sinh của buổi, xem mục 5.

---

## 4. Trang lớp: xem buổi trước rồi chọn buổi (thay §16.0 "Trang lớp là Hành trình")

[Chốt luồng] Khi mở lớp, giáo viên xem nhanh thông tin quan trọng của các buổi trước, chọn buổi hiện tại rồi chuẩn bị bài.

Màn 4:
- **Khung "Cần biết trước khi dạy"** có 2–3 buổi gần nhất. Mỗi buổi ghi lesson đã dạy và trạng thái, học sinh vắng hoặc muộn, bài về nhà, ghi chú. Có thêm một thẻ "Còn dang dở": tài nguyên chưa chiếu, em chưa nộp sản phẩm, báo cáo chưa chốt.
- **Chỉ tóm lại điều cần hành động**, ví dụ "Gia Bảo vắng 2 buổi liên tiếp". Các buổi cũ hơn nằm sau nút "Xem thêm". [Phác]
- **Danh sách buổi:** buổi kế tiếp được tô sáng kèm lesson gợi ý và nút "Chuẩn bị buổi này". Mặc định chọn buổi gần nhất chưa dạy.
- Giáo viên dạy thay cần thanh tóm tắt này nhất.

---

## 5. Buổi học: chuẩn bị nội dung (thay §16.1)

### 5.1 Màn 5 [Chốt]
**Phần 1 · Thông tin buổi:**
- Ngày giờ, hình thức, giáo viên.
- Chế độ buổi: Trình chiếu, Live Course hoặc Live Quiz.
- **Dải nhắc từ buổi trước**, khớp với màn 4.

**Phần 2 · Chọn nội dung**, gồm 3 nhóm. Mỗi nhóm có nút **+ Nội dung** cùng hàng với tiêu đề.
1. **Giáo trình:**
   - Tìm trong các giáo trình đã gán cho lớp. Lớp có nhiều giáo trình thì chọn được từ bất kỳ giáo trình nào.
   - Chỉ tìm để dùng, **không tải lên**.
2. **Thư viện:**
   - Có 2 tab Hệ thống / Của tôi.
   - Tìm, hoặc tải lên và dán link.
3. **Sản phẩm học sinh:**
   - Mặc định có danh sách học sinh hiện tại của lớp, mỗi em một hàng.
   - Mỗi hàng có nút **+ Thêm** để dán link hoặc tải lên.
   - Một em có thể có nhiều sản phẩm.

**Cách hiển thị lesson:**
- Lesson có set thì có nút **Thu gọn / Mở rộng**, các tài nguyên của set tụt vào một cấp ngay trong giao diện.
- Lesson đứng một mình thì không có nút này.

**Bổ sung đã chốt:**
- Thứ tự chiếu: kéo ⋮⋮ để sắp xếp, màn chiếu chạy đúng thứ tự này.
- Ô **Ghi chú chuẩn bị**: chỉ giáo viên thấy, buổi sau và người dạy thay đọc được.

**Cột phải:** tiến độ Unit theo lesson, ô "Đã dạy xong lesson chính", khung Live. [Phác]

**Đã bỏ:** 4 nhóm cũ (Lesson chính, Mở lại, Tự do, Sản phẩm học sinh) được thay bằng 3 nhóm trên.
- "Lesson chính" và "Mở lại" chỉ còn là nhãn trên lesson.
- Link ngoài nằm trong Thư viện.

### 5.2 Hộp chọn nội dung (màn 6a, 6b, 6c) [Chốt]
- Bấm "+ Nội dung" ở nhóm nào thì hộp mở đúng nhóm đó, và chuyển nhóm được ở cột trái.
- **6a · Giáo trình:**
  - Chọn giáo trình rồi lesson, tick từng tài nguyên trong set.
  - Mỗi mục có nhãn "chưa chiếu", "đã chiếu ở buổi X" hoặc "để buổi sau".
  - Phần chưa tick vẫn còn trong lesson cho buổi sau. [Phác phần nhãn]
- **6b · Thư viện:**
  - Có 2 tab, ô tìm, lọc theo loại, nút "Tải lên / dán link".
  - Tệp tải lên lưu vào Của tôi ở chế độ Riêng tư, rồi thêm luôn vào buổi.
  - Tab Hệ thống chỉ để dùng, không tải lên. [Phác phần lưu]
- **6c · Sản phẩm học sinh:**
  - Bên trái là danh sách học sinh kèm số sản phẩm.
  - Chọn một em thì hiện form với 2 tab Dán link / Tải lên, ô tên hiển thị và nút Thêm sản phẩm.
- Khi thêm vào buổi chỉ thêm con trỏ, không sao chép tài nguyên.

**Nhóm Sản phẩm học sinh không có nút "+ Nội dung"** ở tiêu đề; chỉ có nút "+ Thêm" ở từng hàng. Màn 6c mở từ nút "+ Thêm" đó. [Chốt, câu 9]

**Thêm tài nguyên ngoài giáo trình** [Chốt, câu 10]:
- Giáo viên thêm từ giao diện chuẩn bị buổi (tải lên, dán link), hoặc thêm trước vào Thư viện mục "Của tôi" rồi add vào buổi ở giao diện chuẩn bị.
- **Trong lúc dạy**, nếu quên chuẩn bị, giáo viên vẫn vào Thư viện hệ thống (và Của tôi) chọn nội dung và đưa ra giảng dạy ngay. Nội dung đó tự được gán vào buổi đang dạy. Ngăn "+ Thêm nhanh" ở 17a làm việc này.
- Tài nguyên tự thêm gắn **theo buổi**, bỏ ý "buổi sau dạy cùng bài thì có sẵn" của §16.1.
- Học sinh tự gửi link sản phẩm từ màn vào buổi (§16.0 bản 3.1): giữ.

---

## 6. Công cụ giảng dạy: màn đang dạy (thay §10.3, §16.2)

### 6.1 Nguyên tắc [Chốt]
- Cấu trúc nội dung buổi (3 nhóm, set thu/mở, thứ tự) được **tích hợp vào công cụ trình chiếu**. Giáo viên thao tác trên cùng một màn hình, không đóng mở cửa sổ khác.
- Màn đang dạy có 2 bộ công cụ:
  - **Trình chiếu:** bút vẽ, đèn soi…
  - **Quản lớp:** nội dung buổi, gamification, học sinh…

### 6.2 Màn 17a–17d [Phác chi tiết]
- **Thanh trên:** lớp, buổi, lesson, giờ, trạng thái Live (mã, số em đã vào), nút Thoát toàn màn hình và Kết thúc buổi.
- **Thanh Trình chiếu:**
  - Chọn, Bút, Highlight, Đèn soi, Tẩy, Chữ, Phóng to, Che / hiện, Hẹn giờ.
  - 4 màu bút và nút Xóa nét.
  - So với §10.3: "Chữ", "Che / hiện" và "Hẹn giờ" là mới. "Màn đen / trắng" và "bảng trắng" chưa có trên bản phác. Danh sách công cụ **tạm thời như bản phác**, bàn kỹ ở mốc 13. [Chốt, câu 13]
- **Vùng chiếu:** nút Trước / Sau, dải thumbnail, gợi ý mục kế tiếp.
- **Dải Gamification** ở chân vùng chiếu luôn hiện: điểm hai đội, Gọi ngẫu nhiên, Thưởng sao.
- **Ngăn Quản lớp** có 4 tab:
  - **17a · Nội dung buổi:**
    - Cây 3 nhóm như màn 5, mỗi mục có dấu đã chiếu, đang chiếu, chưa chiếu.
    - Bấm một mục là chiếu ngay, kéo ⋮⋮ để đổi thứ tự khi đang dạy.
    - Bấm chip sản phẩm học sinh để chiếu và chữa bài.
    - Nút **+ Thêm nhanh** (chưa vẽ ngăn thêm).
  - **17b · Học sinh:**
    - Mỗi em một hàng gồm chấm đã vào Live, điểm danh bằng 3 biểu tượng (mục 7) và số sao.
    - Có ghi chú nhanh, lưu vào buổi và hồ sơ em.
    - Có các nút Thưởng sao, Chiếu bài của em, Điểm danh lại.
  - **17c · Gamification:**
    - Hai đội, chia tự động hoặc tay, nút +1/+2/+5.
    - Gọi ngẫu nhiên không lặp em đã gọi trong buổi và loại em vắng.
    - Đếm ngược 1, 3, 5 phút.
    - Điểm và sao lưu vào buổi, hiện ở màn Sau buổi và hồ sơ học sinh.
  - **17d · Live:**
    - Chọn chế độ, mã và QR, danh sách em đã vào hoặc chưa vào.
    - Mở quiz của lesson hiện tại: máy học sinh tự chuyển sang màn làm bài và tự quay lại khi xong.
    - Các nút "Cho em tự xem" và "Đóng mã".
- Chia đội tự động hoặc tay, đội chỉ có trong một buổi. Sao và điểm lưu theo buổi, không cộng dồn sang buổi sau; tổng sao từng em hiện ở hồ sơ. [Chốt, câu 4]

---

## 7. Điểm danh (sửa §16.0 "Trong")
- **Biểu tượng** [Chốt]:
  - **Có mặt:** vòng xanh đặc có dấu tích.
  - **Muộn:** vòng cam đặc.
  - **Vắng:** vòng tròn rỗng, viền xám, có gạch chéo đỏ.
  Bấm vòng nào thì vòng đó sáng.
- Dùng cùng biểu tượng ở màn 15 (sau buổi) và 17b (đang dạy). [Phác]
- Màu: xanh #1F6B44, cam #F29A1F. [Chốt, câu 8]
- Bỏ phân biệt "vắng có phép / không phép" của §16.0; chỉ ghi lý do bằng chữ khi cần. [Chốt, câu 6]
- Điểm danh làm ngay trong lúc dạy (17b), màn 15 để sửa lại, hai nơi dùng chung một dữ liệu. [Chốt, câu 5]
- **Tự tick có mặt:**
  - Live Course: em vào bằng mã thì tự được tick.
  - Live Quiz trên máy tính bảng dùng chung: không tự tick, vì có thể chọn nhầm tên. Điểm danh tay vẫn là chính.
  [Phác]

---

## 8. Live là tùy chọn (thay §10.3 "Một chạm vào dạy", §16.2 "Vào lớp bằng QR")

### 8.1 Ba chế độ [Chốt]
| Chế độ | Khi nào | Học sinh |
|---|---|---|
| **Trình chiếu** (mặc định) | Buổi thường | Không vào app, không có mã. Giáo viên lấy tài nguyên để dạy và điểm danh tay. |
| **Live Course** | Buổi online | Vào từ đầu buổi. Máy học sinh chạy theo màn giáo viên, tiếng đi qua Zoom. Gặp quiz thì làm trên máy mình. |
| **Live Quiz** | Buổi online hoặc offline, bật bất cứ lúc nào | Chỉ vào làm phần quiz. Buổi offline dùng máy tính bảng của trung tâm. |

- Mỗi buổi chỉ có **một mã**, dùng cho cả hai chế độ Live. [Chốt]
- Có **phòng chờ**: máy vào buổi một lần rồi chờ, khi giáo viên bật quiz hoặc chiếu bài thì máy tự hiện. [Chốt]
- Học sinh **chọn tên trong danh sách lớp**, không gõ tên. [Chốt cùng phòng chờ]
- Học sinh vào muộn hoặc rớt mạng thì máy tự nhảy tới trang giáo viên đang chiếu. [Chốt]
- Video và audio của bài phát trên máy học sinh, theo lệnh của giáo viên. [Chốt]
- Màn 16 có thêm nút "Hỏi cô (giơ tay)". [Phác]
- **Bỏ PIN 4 số** của §15 khi vào Live (chọn tên trong danh sách lớp, Live Quiz không tự tick điểm danh). [Tự quyết theo "tùy", câu 7; ghi mục Tự quyết]

### 8.2 Khả thi và giới hạn kỹ thuật (để ghi vào đặc tả và kế hoạch)
- **Cách làm:** đồng bộ trạng thái qua WebSocket, mỗi buổi là một Durable Object, theo hướng đã có trong `KE-HOACH-DUNG.md`. Hệ thống không truyền hình ảnh.
- **Chi phí máy chủ:** ước tính 5–10 USD/tháng cho 1000 buổi 1 giờ, lớp 8 em. Giá này tôi nhớ, chưa tra lại, cần kiểm trước khi chốt.
- **Giới hạn cần ghi:**
  - Bài Storyline chỉ đồng bộ được việc mở bài. Trạng thái bên trong bài không đồng bộ được.
  - Trình duyệt chặn tự phát tiếng, nên học sinh phải bấm "Vào lớp" một lần ở phòng chờ.
  - Nét bút và đèn soi gửi theo lô, máy học sinh vẽ lại theo cỡ màn của mình.
  - Phải thử trên iPad/Safari.
  - Dữ liệu được lưu ngoài Việt Nam.
- **Đề nghị:** làm bản thử nhỏ ở mốc 14 (1 giáo viên, vài máy, chỉ lật trang và bút) trước khi cam kết toàn bộ.

---

## 9. Sau buổi (sửa §16.0 "Sau", §18)
Màn 15 [Phác, trừ biểu tượng điểm danh]:
- **Báo cáo tự điền** từ điểm danh, bài đã chiếu và kết quả hoạt động. Có nút Lưu nháp và Chốt buổi.
- **Bảng học sinh:** điểm danh, bài về nhà, nhận xét ngắn.
- **Ô "Bài đã dạy"** chia theo 3 nhóm (Giáo trình kèm số mục đã chiếu, Thư viện, Sản phẩm học sinh kèm số bài đã chữa), cộng thêm dòng Hoạt động (kết quả quiz).
- Ô **"Đã dạy xong lesson chính"**. Chưa tick thì lesson còn dạy dở.
- **Nhận xét chung** của buổi.
- **Gửi phụ huynh:** sao chép từng em hoặc chia sẻ ảnh, dán vào Zalo. Phụ huynh không có tài khoản.
- Portfolio học sinh nằm trong hồ sơ học sinh (ngăn chi tiết màn 11a): sản phẩm theo buổi, nhận xét, điểm, sao. Chưa cần màn riêng. [Chốt, câu 12]

---

## 10. Học sinh và xếp lớp (thay §15 "Hồ sơ học sinh", §16.0 "danh sách học sinh")

### 10.1 Quyết định [Chốt]
- **Gán lớp, chuyển lớp, bảo lưu, ngừng học chỉ làm ở mục Học sinh.** Mục Lớp chỉ nhận thông tin từ đó.
  - Thay ý ban đầu "gán được ở cả trang Học sinh và trang Lớp".
- **Một học sinh học được nhiều lớp**, ví dụ lớp chính và lớp Phonics.
- **Danh sách học sinh là một bảng:**
  - Bấm tên học sinh thì ngăn bên phải (drawer) mở ra với chi tiết của em.
  - Mỗi hàng có 4 nút: **Gán lớp, Chuyển lớp, Bảo lưu, Ngừng học**.
- **Gán lớp mở một bảng phụ có hai bảng:**
  - Bên trái là học sinh cần gán.
  - Bên phải là danh sách đang học của lớp. Em mới gán tự thêm vào bảng phải.
- Thao tác phải trực quan và tối ưu.

### 10.2 Quy tắc đi kèm
Tôi đề nghị các quy tắc này khi trả lời câu "có nên không". Bạn trả lời "một học sinh có thể học nhiều lớp" rồi duyệt hướng vẽ, nhưng chưa xác nhận từng điều.
- **Thao tác hàng loạt:** tick nhiều em rồi bấm một nút. Bộ lọc có thêm "Chưa có lớp".
- **Lối tắt từ trang Lớp:** nút "+ Thêm học sinh" mở danh sách để tick, dữ liệu vẫn ghi ở mục Học sinh.
- **Danh sách học sinh ở trang Lớp chỉ để xem** (màn 10). Màn này hiện cả em đang bảo lưu và em đang chờ chuyển vào.
- **Ngày hiệu lực:** gán, chuyển, bảo lưu và ngừng đều có ngày hiệu lực.
  - Danh sách học sinh của một buổi **tính theo ngày buổi đó**.
  - Buổi và điểm danh trước ngày hiệu lực vẫn ở lớp cũ.
- **Trạng thái theo từng lớp:** Đang học, Bảo lưu, Ngừng học. Thêm nút "Ngừng học tất cả các lớp".
  - Bảo lưu hoặc ngừng thì em rời các buổi sau ngày đó. Hồ sơ và lịch sử giữ nguyên.
- **Đăng ký chuyển lớp** là yêu cầu có ngày hiệu lực và người duyệt là Vận hành. Em vẫn ở lớp cũ đến ngày đó.
- **Màn 11a–11c** [Phác]:
  - Ngăn chi tiết có: phụ huynh và số liên hệ, các lớp của em (mỗi lớp có nút Chuyển / Bảo lưu riêng), yêu cầu đang chờ duyệt, lịch sử xếp lớp, ghi chú giáo viên (chỉ xem).
  - Nút "Nhập từ file" và "Sửa hồ sơ".
  - Gán thêm lớp không làm mất lớp khác của em.
  - Chuyển lớp dùng hai bảng. Bên lớp cũ em bị gạch kèm nhãn "Chuyển đi", bên lớp mới em có nhãn "+ Mới từ ngày".
  - Bảo lưu: chọn lớp (một hoặc tất cả), ngày bắt đầu, lý do. Ngày quay lại để trống được.
  - Ngừng học: chọn lớp hoặc tất cả, ngày, lý do. Có bước xác nhận. Hồ sơ không bị xóa.
- Chuyển lớp chỉ cần duyệt khi người đăng ký không phải người duyệt; Vận hành tự làm thì có hiệu lực ngay. [Chốt, câu 3]
- **Không xóa dữ liệu học sinh**, kể cả đã nghỉ học; chỉ chuyển sang Đã ngừng học. [Chốt, câu 14]
- Sửa đặc tả: §15 "Điều hành lập, sửa, xóa hồ sơ học sinh" bỏ chữ "xóa".

---

## 11. Lớp, giáo viên, phụ đạo, Hôm nay

### 11.1 Lập lớp (§16.0) · màn 10
- **Lịch theo giai đoạn** [Chốt]: ví dụ giai đoạn 1 có 1 buổi/tuần, giai đoạn 2 có 2 buổi/tuần. Lập tới đâu thì lên lịch buổi tới đó.
- **Gán giáo trình cho lớp** [Chốt]: Vận hành gán, và một lớp có nhiều giáo trình.
- Mỗi giáo trình là một nhánh (chính / phụ), giữ như §16.0. Mỗi giai đoạn ghi rõ buổi nào thuộc giáo trình nào. [Phác]
- Đổi mẫu lịch giữa khóa không làm mất các buổi đã dạy. Có nút Dời buổi và Phân công dạy thay. [Phác]
- Mỗi lớp có đúng 1 chủ nhiệm. Đổi chủ nhiệm thì giáo viên cũ mất quyền ngay (giữ như §15).

### 11.2 Giáo viên (§15, §16.0) · màn 12 [Phác]
- Bảng giáo viên có các cột lớp chủ nhiệm, dạy thay, trạng thái. Giáo viên mới có trạng thái "Chờ nhận lời mời".
- Gán vai với lớp: Chủ nhiệm, hoặc Dạy thay theo buổi hay khoảng ngày. Quyền dạy thay đóng 3 ngày sau buổi cuối (giữ §16.0).
- Xóa luôn hỏi xác nhận. **Giáo viên đã có buổi dạy thì chỉ ngừng, không xóa hẳn.**

### 11.3 Phụ đạo (§21) · màn 13
- Phụ đạo thuộc Vận hành: lập lịch, chốt nội dung, phân công dạy. [Chốt]
- Nội dung chốt cho phiên gắn nhãn theo 3 nhóm (Giáo trình, Thư viện, Sản phẩm học sinh). [Phác]
- Màn có gợi ý giáo viên đang rảnh. Vận hành chỉ chốt nội dung, giáo viên phụ đạo mở phiên giống một buổi và dùng cùng màn chuẩn bị. [Phác]

### 11.4 Hôm nay (§16.0) · màn 14 [Phác, gần như giữ đặc tả]
- Màn có buổi hôm nay (kể cả dạy thay và phụ đạo), việc tồn, lịch tuần, lối vào nhanh.

---

## 12. Kết quả 15 câu hỏi (trả lời ngày 25/11/2026)
| # | Chủ đề | Quyết định |
|---|---|---|
| 1 | Tên vai | Đổi "Điều hành" thành "Vận hành". |
| 2 | Riêng tư và Theo giáo trình | Đưa vào giáo trình thì thành "Theo giáo trình"; chủ bài vẫn là giáo viên, bản trong giáo trình chỉ Học vụ sửa. |
| 3 | Duyệt chuyển lớp | Chỉ duyệt khi người đăng ký khác người duyệt. |
| 4 | Gamification | Đội theo buổi, chia tự động hoặc tay; sao không cộng dồn qua buổi; tổng sao ở hồ sơ. |
| 5 | Điểm danh | Cả 17b và màn 15, chung dữ liệu. |
| 6 | Có phép / không phép | Bỏ phân biệt. |
| 7 | PIN ở Live | Bỏ (người dùng để tùy; ghi vào "Tự quyết"). |
| 8 | Màu điểm danh | Xanh #1F6B44, cam #F29A1F. |
| 9 | Nút "+ Nội dung" nhóm Sản phẩm học sinh | Không thêm (người dùng quyết sau khi xem bản phác). |
| 10 | Tài nguyên tự thêm | Gắn theo buổi; thêm từ màn chuẩn bị hoặc từ Của tôi; trong lúc dạy vẫn lấy từ Thư viện (xem mục 5.2). |
| 11 | Số buổi | Mỗi Unit có số buổi định mức riêng (4–8), chỉ tham khảo; bỏ số buổi của lesson. |
| 12 | Portfolio | Nằm trong hồ sơ học sinh. |
| 13 | Công cụ trình chiếu | Tạm như bản phác; bàn kỹ ở mốc 13. |
| 14 | Xóa học sinh | Không xóa dữ liệu học sinh. |
| 15 | Nhiều trường | Giữ cấu trúc, ẩn chọn trường. |

**Việc còn lại trên bản phác (chưa làm, chờ lệnh):** thêm nút "+ Nội dung" vào nhóm Sản phẩm học sinh ở màn 5; vẽ ngăn "+ Thêm nhanh" ở 17a (chọn từ Thư viện khi đang dạy); sửa chữ "Điều hành" thành "Vận hành" ở các màn; màn 5 và 7 ghi định mức buổi theo từng Unit.

---

## 13. Các mục đặc tả sẽ sửa
| Mục | Nội dung sửa |
|---|---|
| §0.4 | Thuật ngữ Lesson, Buổi, Giáo trình (Level › Unit › Lesson), chế độ hiển thị, Live Course, Live Quiz. Bỏ "Thư viện chung dùng cho mọi trường". |
| §10.3 | Công cụ giảng dạy hai bộ, nội dung buổi nằm trong công cụ. Buổi không tự cấp mã. |
| §11.3, §11.6 | Thư viện 2 tab, 3 chế độ hiển thị, Công khai qua duyệt. |
| §11.5 | Kho giáo trình riêng, cây 4 tầng, set con trỏ, mã lesson. |
| §15 | Vai Quản lý (Học vụ / Vận hành), quyền tạo giáo viên của Vận hành, học sinh nhiều lớp. |
| §16.0 | Tiến độ theo lesson, lịch theo giai đoạn, trang lớp, điểm danh 3 biểu tượng, xếp lớp chỉ ở mục Học sinh. |
| §16.1 | Màn chuẩn bị 2 phần, 3 nhóm nội dung. |
| §16.2 | 3 chế độ, một mã, phòng chờ, chọn tên. |
| §18 | Báo cáo sau buổi theo 3 nhóm, portfolio. |
| §21 | Nội dung phiên theo 3 nhóm. |
| `MO-HINH-VAN-HANH.md` | Cập nhật thành bản 3.2 theo các mục trên. |
| `KE-HOACH-DUNG.md` | Thêm bản thử Live Course ở mốc 14 (phòng Durable Object đã thử ở mốc 8). Xem lại thứ tự mốc vì đổi mô hình buổi. |
