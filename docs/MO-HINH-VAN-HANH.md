# Mô hình vận hành StoryCraft (bản chụp từ Claude Doc)

> **Bản chụp** của tab "Mô hình vận hành (mới)" trong Claude Doc `https://claude.ai/artifact/7efqo9X6FP86afeytmngKw` (rev 25, đồng bộ 24/11/2026, phiên 45). Nội dung chốt qua thảo luận 23/11/2026; **đã áp vào** `SPEC.md` bản 3.0, `KE-HOACH-DUNG.md`, `KIEN-TRUC.md` mục 12 và đã code ở mốc 12 (`0.12.1`–`0.12.8`). Khi bản chụp và `SPEC.md` lệch nhau thì `SPEC.md` thắng. Ký hiệu trong bản chụp: **[Bạn]** là người dùng đã chốt; **[TQ]** là Claude tự quyết (đã duyệt T1–T12, Q1–Q6 ngày 23/11/2026). Tra tên mục bằng `grep -n "^#" docs/MO-HINH-VAN-HANH.md`. Quyết định và tự quyết theo đợt: `docs/nhat-ky/LICH-SU.md` (mục "Mô hình vận hành bản 3.0" và "Đợt 0.12.x").

# Mô hình vận hành StoryCraft · đề xuất tối ưu

Đây là mô hình vận hành đã chốt qua thảo luận, chưa đối chiếu với app hiện tại. Nguyên tắc chung: **lớp là đơn vị quản lý, buổi là đơn vị vận hành**. Giáo viên làm trọn vòng trước, trong và sau buổi trên một app; chỉ còn bước dán báo cáo vào Zalo là ra ngoài.

Ký hiệu: **[Bạn]** là bạn đã chốt; **[TQ]** là tôi tự quyết, chờ bạn duyệt. Bạn sửa thẳng vào chữ hoặc ghi ở cột Ý kiến của bảng cuối.

## 1. Vai trò

| Vai trò | Phạm vi | Việc chính |
|---|---|---|
| Admin | Toàn hệ thống | Lập trường. Tạo tài khoản quản trường, gán vai trò Học vụ / Điều hành và các trường được điều hành. Duyệt bài thay khi cần. [Bạn] |
| Quản trường · Học vụ | Toàn hệ thống | Duyệt bài hoặc đề nghị sửa. Quản thư viện chung [Bạn]. Quản cây giáo trình và thư viện mẫu báo cáo [TQ]. |
| Quản trường · Điều hành | Các trường được Admin giao | Mời giáo viên vào trường. Quản hồ sơ học sinh và liên hệ phụ huynh. Lập lớp, gán giáo trình, lập lịch, phân công giáo viên chủ nhiệm và giáo viên dạy thay theo buổi. [Bạn] |
| Giáo viên | Lớp mình chủ nhiệm, cộng các buổi được phân dạy thay | Soạn bài, quản lớp, dạy buổi, làm báo cáo, ghi chú học sinh. [Bạn] |
| Học sinh | Không đăng nhập | Có hồ sơ do Điều hành tạo. Vào buổi bằng mã hoặc QR. [Bạn] |

- Một người có thể giữ cả hai vai Học vụ và Điều hành. [Bạn]
- Tài khoản giáo viên dùng chung cho mọi trường người đó dạy. [Bạn]
- Mỗi lớp có đúng 1 giáo viên chủ nhiệm. Không có vai người soạn riêng, không có trợ giảng. [Bạn]
- Đổi giáo viên chủ nhiệm giữa khóa: Điều hành đổi, giáo viên cũ mất quyền ngay. [Bạn]

## 2. Tài nguyên

| Tầng | Chứa gì | Ai dùng |
|---|---|---|
| Thư viện chung | Bài giảng và tài nguyên đã được Học vụ duyệt: bài giảng, link, PDF in, PDF tương tác, video, audio. | Mọi trường trong hệ thống. [Bạn] |
| Của tôi | Bài giáo viên đang soạn hoặc đang chờ duyệt. | Giáo viên đó, dùng ngay cho các lớp mình dạy. [Bạn] |
| Của lớp | Tệp tải lên cho riêng lớp, sản phẩm học sinh (Canva, Google Slides, video thuyết trình), gắn vào buổi. | Giáo viên của lớp. [TQ] |

**Cây giáo trình**: giáo trình → unit → lesson, mỗi lesson chứa tham chiếu tới tài nguyên. Tài nguyên tồn tại độc lập nên **một tài nguyên nằm được ở nhiều lesson, nhiều giáo trình** mà không phải chép. Giáo trình đánh dấu mốc giữa kỳ và cuối kỳ để nhắc báo cáo. [TQ]

**Luồng soạn – duyệt:**

- Giáo viên soạn bài trong "Của tôi" (bằng app, hoặc nhập nội dung / link từ ngoài), dùng chung khung trình chiếu. Bài dùng được ngay cho lớp mình. [Bạn]
- Giáo viên bấm **Trình duyệt**. Bài vào hàng chờ chung của mọi Học vụ. [Bạn]
- Học vụ **Duyệt** (bài vào thư viện chung, có thể gắn vào giáo trình) hoặc **Đề nghị sửa** kèm ghi chú. Admin duyệt thay khi cần. [Bạn]
- Duyệt bản sửa của bài đã có: mọi lớp dùng bản mới nhất; báo cáo cũ vẫn ghi bản đã dùng. [TQ]

## 3. Lớp, lộ trình và buổi

**Lớp** do Điều hành lập trong một trường, gồm: 1 giáo viên chủ nhiệm, một hoặc nhiều giáo trình, lịch buổi, danh sách học sinh. Giáo viên chủ nhiệm quản lớp. [Bạn]

**Lộ trình nhiều nhánh:**

- Mỗi giáo trình của lớp là một nhánh lộ trình riêng, ví dụ giáo trình chính và phonics. [Bạn]
- Khi lập lịch, Điều hành gán nhánh mặc định cho buổi (ví dụ thứ Hai học giáo trình chính, thứ Sáu phonics). Một buổi có thể gồm nhiều nhánh. [TQ]
- Hệ thống tự khớp: buổi kế tiếp của mỗi nhánh nhận lesson kế tiếp chưa dạy của nhánh đó. Buổi nghỉ thì các bài sau tự dời. Giáo viên chủ nhiệm chỉnh chỗ lệch (ôn tập, kiểm tra, bài tự do). [Bạn đồng ý hướng; cách dời là TQ]

**Buổi** là đơn vị vận hành, đi qua ba trạng thái chưa dạy → đang dạy → đã dạy. [Bạn]

| Giai đoạn | Giáo viên thấy và làm |
|---|---|
| Trước | Buổi gần nhất hiện trước. Hệ thống gợi ý bài theo lộ trình và mở sẵn bộ tài nguyên của lesson. Giáo viên thêm tài nguyên tự do (từ thư viện hoặc từ ngoài), viết ghi chú chuẩn bị, xem nhật ký các buổi gần nhất. |
| Trong | Trình chiếu và các hoạt động, kể cả khen thưởng (phần gamification của công cụ giảng dạy). [Bạn] **Điểm danh**: học sinh vào buổi bằng mã hoặc QR thì tự có mặt; giáo viên sửa tay (vắng có phép, không phép, đi muộn). [Bạn] Hệ thống ghi kết quả hoạt động. |
| Sau | **Báo cáo buổi** tự điền sẵn (điểm danh, bài đã dạy, kết quả hoạt động). Giáo viên thêm nhận xét, ghi kết quả bài về nhà nếu có, rồi chốt buổi. [Bạn] |

Mọi thứ khác suy ra từ dữ liệu buổi: tiến độ lộ trình, thống kê chuyên cần, dòng thời gian của từng học sinh, các báo cáo lớn.

**Quyền theo buổi:**

| Người | Được làm |
|---|---|
| Giáo viên chủ nhiệm | Mọi buổi của lớp, lộ trình, thư viện lớp, báo cáo, ghi chú học sinh. [Bạn] |
| Giáo viên dạy thay | Dạy, nhập và sửa buổi được giao. Xem nhật ký giảng dạy và hồ sơ học sinh của lớp. Quyền mở từ lúc được phân công, đóng **3 ngày sau buổi dạy thay cuối**. [Bạn] |
| Điều hành | Xem mọi lớp trong trường mình; lập lớp, lịch, phân công; sửa hồ sơ học sinh. [Bạn; phần xem là TQ] |

Học sinh chuyển lớp: hồ sơ và ghi chú đi theo học sinh, dữ liệu các buổi ở lớp cũ giữ nguyên. [Bạn]

**Bàn giao dạy thay**: không có ghi chú bàn giao riêng. Buổi nào ghi buổi đó; người dạy thay đọc nhật ký các buổi gần nhất. [Bạn]

**Báo nghỉ**: không làm tính năng riêng. Giáo viên báo quản lý (ngoài app); Điều hành đổi người dạy hoặc dời buổi trong app. [Bạn]

## 4. Đánh giá và kết quả học tập

- **Sổ điểm**: buổi được đánh dấu "kiểm tra" có cột điểm từng em. Báo cáo unit, giữa kỳ, cuối kỳ lấy điểm từ đây. [Bạn]
- **Bài về nhà: chỉ ghi nhận kết quả, không quản lý.** App không giao, không thu bài. Giáo viên ghi kết quả từng em (đã làm / chưa làm, điểm hoặc nhận xét ngắn). Bài về nhà rất đa dạng (giấy, LMS…), và LMS riêng của bạn sẽ được tích hợp sau để chuyển kết quả tự động. [Bạn]
- **Khen thưởng** là một hoạt động trong phần gamification của công cụ giảng dạy, không phải một tính năng quản lý riêng. Kết quả ghi vào dữ liệu buổi. [Bạn]
- **Trang tiến bộ từng em**: chuyên cần, điểm, kết quả bài về nhà, khen thưởng, ghi chú. Có thêm trang tiến độ của lớp theo lộ trình. [Bạn]

## 5. Báo cáo

Nguyên tắc: có **thư viện mẫu sẵn** và **tự điền từ dữ liệu buổi**, giáo viên chỉ xem lại và thêm nhận xét. Chi tiết từng mẫu sẽ bàn sau. [Bạn]

| Loại | Khi nào hệ thống nhắc | Tự điền từ |
|---|---|---|
| Hằng ngày | Cuối mỗi buổi | Điểm danh, bài đã dạy, kết quả hoạt động của buổi |
| Theo unit | Lộ trình học hết unit | Các buổi của unit, chuyên cần, nhận xét đã ghi |
| Giữa kỳ | Tới mốc giữa kỳ đánh dấu trong giáo trình | Các unit đã học, kết quả, chuyên cần |
| Cuối kỳ | Học hết giáo trình | Toàn bộ giáo trình |
| Đột xuất | Giáo viên tự tạo | Khoảng thời gian giáo viên chọn |

- Thời điểm nhắc và nguồn tự điền là [TQ]. Mỗi nhánh lộ trình có báo cáo unit / giữa kỳ / cuối kỳ riêng. [TQ]
- Gửi phụ huynh: nút **sao chép hoặc chia sẻ từng em** (văn bản hoặc ảnh) để dán vào Zalo, dùng số liên hệ trong hồ sơ. Phụ huynh không có tài khoản. [Bạn; cách gửi là TQ]

## 6. Hồ sơ học sinh và màn hình Hôm nay

**Hồ sơ học sinh** thuộc trường, do Điều hành lập, sửa, xoá. Gồm thông tin cơ bản, liên hệ phụ huynh, các lớp đã và đang học. [Bạn]

**Ghi chú**: giáo viên chỉ được ghi ở trường Ghi chú. Ghi chú là **dòng thời gian chỉ thêm, không ghi đè**; mỗi mục tự gắn tên giáo viên và thời gian. [Bạn; dạng dòng thời gian là TQ]

**Màn hình Hôm nay** là trang đầu của giáo viên. [TQ]

- Các buổi hôm nay ở mọi trường và mọi lớp, kể cả buổi dạy thay. Bấm vào buổi thì mở bảng điều khiển buổi.
- Việc tồn: báo cáo chưa làm, bài bị Học vụ đề nghị sửa, báo cáo unit / kỳ đến hạn.
- Lịch tuần của giáo viên [Bạn]. Lối vào các lớp chủ nhiệm, "Của tôi", thư viện chung.

## 7. Khung trình chiếu và công cụ dạy

Sáu giải pháp để nâng mô hình lên khoảng 9/10. Thứ tự làm: 7.1 → 7.2 → 7.3 → 7.6 → 7.5 → 7.4. Hai mục 7.1 và 7.2 là nền, vì mọi bài đều chạy qua khung. [Bạn]

### 7.1. Khung trình chiếu chung cho mọi bài giảng

Nguyên tắc: **công cụ dạy nằm trên khung, không nằm trong nội dung**. Bài làm bằng app hay bài đưa từ ngoài vào đều chạy trong cùng khung. Khung lo điều hướng, công cụ lớp học, điểm danh và ghi nhận buổi.

| Mức | Nguồn | Cách đưa vào | Công cụ dùng được |
|---|---|---|---|
| A. Chuyển thành trang (khuyên dùng) | PDF, ảnh. PowerPoint, Canva, Google Slides thì xuất ra PDF trước. | Mỗi trang PDF thành một slide. Giáo viên chèn thêm slide hoạt động của app vào giữa (câu hỏi, bình chọn, trò chơi). | Toàn bộ: lật trang, vẽ lên slide, hoạt động học sinh, ghi tiến độ "đã dạy tới trang X". |
| B. Nhúng tệp | Video, audio, PDF tương tác hoặc HTML | Tệp lưu trong thư viện, phát ngay trong khung | Công cụ lớp học trên khung. Video có mốc dừng để chèn câu hỏi. |
| C. Nhúng link | Google Slides, Canva, YouTube, trang web | Nhúng link vào trong khung | Công cụ lớp học trên khung. App không điều khiển được bên trong link; trang chặn nhúng thì mở tab riêng, có cảnh báo. |

Mọi bài, dù làm bằng app hay đưa từ ngoài vào, đều là một mục trong thư viện: đi qua cùng luồng duyệt, gắn được vào lesson của giáo trình, ghi được vào buổi.

### 7.2. Bộ công cụ lớp học trên khung

Thanh công cụ luôn có mặt trên mọi loại bài:

- bút vẽ và bảng trắng;
- hẹn giờ;
- gọi tên ngẫu nhiên;
- chia nhóm;
- điểm đội và khen thưởng (gamification);
- âm thanh hiệu ứng.

Kết quả tự ghi vào dữ liệu buổi. Giáo viên không phải mở app hẹn giờ, app quay tên hay bảng điểm riêng.

### 7.3. Một chạm vào dạy và điều khiển bằng điện thoại

- Ở màn hình Hôm nay, bấm **Bắt đầu buổi** thì app mở bài gợi ý, hiện QR điểm danh và bật thanh công cụ cùng lúc.
- **Điện thoại làm điều khiển**: lật trang, xem ghi chú bài, chấm có mặt, cộng điểm đội. Giáo viên đi lại trong lớp mà không phải đứng cạnh máy.
- Chuẩn bị bài ở nhà trên máy này, lên lớp mở máy khác vẫn thấy đúng bài đó.

### 7.4. Cảnh báo sớm trên màn hình Hôm nay

Hệ thống tự nêu học sinh cần chú ý:

- vắng 2 buổi liền;
- chưa làm bài về nhà 3 lần;
- điểm kiểm tra giảm;
- lâu chưa có nhận xét.

Ngưỡng cụ thể (số buổi, số lần) sẽ chốt sau.

### 7.5. Nhận xét và gửi phụ huynh hàng loạt

- **Câu mẫu và thẻ nhận xét** do Học vụ soạn sẵn. Áp một lần cho nhiều em, rồi sửa riêng từng em.
- Chế độ **gửi lần lượt**: app hiện báo cáo em 1, giáo viên chép và dán vào Zalo; bấm sang em 2, và cứ thế. Cả lớp 15 em mất khoảng 2–3 phút.

### Điểm dự kiến

| Tiêu chí | Trước | Sau |
|---|---|---|
| Hữu dụng với giáo viên (×3) | 8.5 | 9.5 |
| Bao phủ nghiệp vụ (×3) | 8 | 9 |
| Ít phải đổi app | 7.5 | 9 |
| Thông tin trực quan | 7 | 8.5 |
| Độ đơn giản, khả thi | 7 | 6.5 |
| Tổng | 8.2 | khoảng 9 |

## 8. Các điểm tự quyết chờ duyệt

**Đã chốt ngày 23/11/2026:** bạn đồng ý toàn bộ đề xuất trong bảng dưới.

| # | Điểm | Đề xuất của tôi | Ý kiến của bạn |
|---|---|---|---|
| T1 | Học vụ quản cây giáo trình và mẫu báo cáo | Có, cùng với thư viện chung |  |
| T2 | Thư viện "Của lớp" | Tách riêng, gắn tài nguyên vào buổi |  |
| T3 | Một tài nguyên ở nhiều lesson / giáo trình | Tham chiếu, không chép |  |
| T4 | Bài được duyệt bản sửa | Mọi lớp dùng bản mới nhất; báo cáo cũ giữ bản đã dùng |  |
| T5 | Gán nhánh lộ trình cho buổi | Điều hành gán nhánh mặc định theo lịch; một buổi có thể nhiều nhánh |  |
| T6 | Buổi nghỉ | Các bài sau tự dời |  |
| T7 | Điểm danh | Đã chốt (xem mục 3) |  |
| T8 | Điều hành xem lớp | Xem mọi lớp trong trường mình |  |
| T9 | Thời điểm nhắc báo cáo | Theo bảng mục 5; báo cáo kỳ riêng theo từng nhánh |  |
| T10 | Gửi phụ huynh | Sao chép hoặc chia sẻ từng em để dán Zalo |  |
| T11 | Ghi chú học sinh | Dòng thời gian chỉ thêm |  |
| T12 | Màn hình Hôm nay | Trang đầu của giáo viên |  |

## 9. Câu hỏi còn mở

**Đã chốt ngày 23/11/2026:** bạn đồng ý toàn bộ gợi ý trong bảng dưới.

| # | Câu hỏi | Gợi ý của tôi | Quyết định của bạn |
|---|---|---|---|
| Q1 | Báo cáo có cần Điều hành xem trước khi gửi phụ huynh không? | Không với báo cáo ngày; có với giữa kỳ và cuối kỳ |  |
| Q2 | Buổi đã dạy sửa được đến bao giờ? | Giáo viên chủ nhiệm sửa bất cứ lúc nào khi lớp còn mở, có ghi người sửa |  |
| Q3 | Học sinh học ở hai trường | Hai hồ sơ riêng, mỗi trường một hồ sơ |  |
| Q4 | Lớp kết thúc | Chuyển sang lưu trữ, chỉ xem |  |
| Q5 | Bài chưa duyệt bị đề nghị sửa | Lớp vẫn dùng được trong lúc giáo viên sửa |  |
| Q6 | Mốc giữa kỳ / cuối kỳ do ai đặt? | Học vụ đánh dấu trong giáo trình |  |

**Chốt thêm (23/11/2026):**

- Ngưỡng cảnh báo sớm: vắng 2 buổi liền; chưa làm bài về nhà 3 lần; điểm giảm từ 20% trở lên; 4 buổi chưa có nhận xét.
- Mẫu chi tiết từng loại báo cáo: bàn riêng sau.
- Bộ khởi đầu: một giáo trình mẫu đầy đủ, nhập học sinh và lịch lớp từ Excel.
- Cho 1–2 giáo viên dạy thử thật vài tuần, sau khi xong khung trình chiếu và điểm danh.
- Kiểm tay mốc 11 chỉ phần nền (máy chủ, đăng nhập, sao lưu); phần vai trò làm lại theo mô hình này. Bước tiếp: đối chiếu mô hình với app hiện tại rồi chia mốc.

## 10. Phụ đạo

Phụ đạo chạy song song với lớp gốc, không làm dời lộ trình lớp. Toàn bộ mục này đã chốt ngày 23/11/2026. [Bạn]

### 10.1. Sổ phụ đạo

- **Mỗi trường có một sổ phụ đạo riêng**, tạo một lần và dùng mãi. Admin hoặc Điều hành quản nhiều trường thì xem được nhiều sổ.
- Sổ **không có học sinh cố định, không có giáo viên chủ nhiệm, không có lộ trình**. Sổ chỉ chứa danh sách đề cử, các phiên phụ đạo và lịch sử.

### 10.2. Phiên phụ đạo

Mỗi lần phụ đạo là một **phiên**. Một ngày có thể có nhiều phiên, kể cả nhiều phiên cùng giờ với các giáo viên khác nhau. Mỗi phiên gồm:

- 1 giáo viên của trường;
- 1 giờ học;
- 1 hình thức: tại lớp, từ xa hoặc kết hợp;
- 1 mã vào phiên;
- danh sách học sinh, lấy từ bất kỳ lớp nào trong trường.

Phiên một em là phụ đạo 1 kèm 1; phiên nhiều em là phụ đạo nhóm. Hai loại tổ chức giống hệt nhau. Phiên dùng chung khung trình chiếu, công cụ lớp học, điểm danh và báo cáo như buổi thường.

### 10.3. Học sinh là trung tâm của nội dung

| Phần | Gắn với | Ví dụ |
|---|---|---|
| Mục tiêu | Từng em, lấy từ lúc đề cử | An: ôn Unit 3, điểm kiểm tra 5/10 |
| Tài nguyên | Từng em | An: bài Unit 3 và phiếu luyện tập |
| Tài nguyên chung | Phiên, khi nhóm học chung một phần | Trò chơi khởi động |
| Kết quả | Từng em | An: Đạt, kèm nhận xét |

**Mạch phụ đạo của một em**: các phiên em đã học, nối liền từ lúc được đề cử đến khi Đạt.

### 10.4. Ví dụ một tuần

| Phiên | Giờ | Giáo viên | Học sinh | Nội dung |
|---|---|---|---|---|
| 1 | Thứ Bảy 9:00 | Cô Lan | An (3A) | Ôn Unit 3 |
| 2 | Thứ Bảy 9:00 | Thầy Minh | Bình (3A), Chi (3B), Dũng (4A) | Mỗi em một mục tiêu, chung phần phonics |
| 3 | Thứ Bảy 10:30 | Cô Lan | Hà (4A) | Luyện nói |
| 4 | Chủ Nhật 8:00 | Thầy Minh | An (3A) | Ôn Unit 3, lần 2 |

Phiên 1 và 2 cùng giờ nhưng là hai phiên riêng, mỗi phiên có giáo viên và mã vào riêng.

### 10.5. Luồng hàng tuần

- **Đề cử**: trong tuần, giáo viên bấm **Đề cử phụ đạo** ở hồ sơ học sinh hoặc từ cảnh báo sớm, kèm mục tiêu. App gom vào danh sách đề cử của sổ.
- **Họp tổ chuyên môn** (khái niệm quản lý bên ngoài, không có trong app) dùng danh sách đề cử để chốt danh sách tuần tới.
- **Điều hành lập các phiên**: xếp học sinh vào phiên, chọn giáo viên, giờ, hình thức và tài nguyên. Phụ đạo gấp ngoài lịch tuần cũng do Điều hành quyết định.
- **Dạy**: phiên hiện trên màn hình Hôm nay của giáo viên. Học sinh vào bằng mã hoặc QR của phiên, chọn tên, nhập PIN; hệ thống tự điểm danh.
- **Lưu kết quả**: báo cáo phiên tự điền; giáo viên đánh giá từng em **Đạt / Chưa đạt** và nhận xét.
- **Khép vòng**: kết quả vào hồ sơ, trang tiến bộ, báo cáo unit / kỳ; có mẫu báo cáo phụ đạo gửi phụ huynh. Em Chưa đạt tự vào lại danh sách đề cử tuần sau.

### 10.6. Quyền và tiện ích

| Người | Được làm |
|---|---|
| Điều hành | Lập, sửa, xoá phiên; chỉ định giáo viên. Giáo viên chủ nhiệm không tự lập phiên. |
| Giáo viên dạy phiên | Dạy và sửa phiên được giao; xem hồ sơ và nhật ký các buổi lớp gốc gần nhất của các em trong phiên. Quyền đóng 3 ngày sau phiên. |
| Giáo viên chủ nhiệm đang quản lý em | Xem mạch phụ đạo và kết quả của em; đề cử em. |

- **Chép sang tuần sau**: em cần phụ đạo nhiều tuần thì Điều hành chép phiên sang tuần sau, không phải tạo lại.
- **Cảnh báo trùng giờ**: khi một em hoặc một giáo viên bị xếp vào hai phiên cùng giờ.
- **PIN gắn với học sinh, dùng chung mọi lớp trong trường**, vì phiên có học sinh từ nhiều lớp.

### 10.7. Học tập hỗn hợp (áp cho mọi buổi và phiên)

Mỗi buổi hoặc phiên có hình thức **tại lớp / từ xa / kết hợp**. Học sinh vào bằng cùng một mã dù ở đâu; điểm danh ghi rõ có mặt tại lớp hay từ xa; công cụ và kết quả như nhau. Phần gọi video (Zoom, Meet) nằm ngoài app; buổi lưu sẵn link họp.

## 11. Đối chiếu với mốc 11 và các mốc còn lại

Kết luận: phần nền của mốc 11 hợp khoảng 90%; phần tổ chức trường, vai trò, dữ liệu lớp và buổi hợp khoảng 40%. Các mốc 12–17 đúng hướng nhưng chia theo tính năng kỹ thuật, chưa có chỗ cho các luồng vận hành đã chốt. Mức hợp chung của mốc 11: khoảng 6/10.

**Không làm chạy khi mất mạng** (đã chốt): có mạng thì dạy, không có mạng thì thôi. Bỏ "tải trước buổi" khỏi mô hình (7.4 cũ) và khỏi kế hoạch.

### 11.1. Mốc 11: hợp và lệch

| Phần | Mức hợp | Ghi chú |
|---|---|---|
| Máy chủ, kho riêng từng trường, R2, khóa bài, đồng bộ, sao lưu | Cao | Giữ nguyên |
| Đăng nhập người lớn, mời, phiên đăng nhập | Cao | Giữ, chỉ đổi danh sách vai trò |
| Nhập Excel, in thẻ, QR, PIN | Cao | Giữ |
| Vai trò | Lệch | Mã đang có sys_admin / school_admin / author / teacher / student. Mô hình mới: Admin / Học vụ / Điều hành / Giáo viên / Học sinh. Bỏ author; school_admin tách đôi. Bảng quyền làm lại |
| Bài giảng, Kho bài, Giáo trình | Lệch lớn | Đang lưu theo từng trường; mô hình cần một thư viện chung, lớp và buổi chỉ tham chiếu |
| Tài nguyên | Lệch | Có tầng công ty và tầng trường; thiếu tầng riêng của giáo viên và tầng gắn lớp |
| Học sinh | Lệch vừa | Học sinh gắn một lớp, vào bằng mã lớp; phụ đạo cần PIN toàn trường và mã vào theo phiên |
| Buổi | Lệch lớn | Chỉ có buổi đã bắt đầu; thiếu buổi theo kế hoạch, trạng thái, điểm danh, bàn giao, hạn sửa 3 ngày, dạy thay, loại phiên |
| Take note, Đồng ý | Trung bình | Giữ; thiếu nhận xét học sinh chỉ ghi thêm |

### 11.2. Các mốc còn lại

| Mốc cũ | Mức hợp | Thiếu |
|---|---|---|
| 12a Thanh công cụ | Cao | Nội dung ngoài 3 mức (PDF thành slide, nhúng tệp, nhúng link), hẹn giờ, chia nhóm, âm thanh hiệu ứng |
| 12b Lớp trực tiếp | Trung bình | Buổi tự sinh từ lộ trình thay cho đăng ký tay; màn Hôm nay, lịch tuần, điểm danh tự động, dạy thay, điều khiển bằng điện thoại, học hỗn hợp |
| 13 Báo cáo | Trung bình | Kết quả bài về nhà, mẫu báo cáo, báo cáo tự điền, sổ điểm, hồ sơ học sinh, trang tiến bộ, gửi phụ huynh lần lượt, cảnh báo sớm |
| 14 Ghi lớp | Không liên quan | Để lùi |
| 15 Giọng nói, AI | Không liên quan | Có thể thêm AI soạn nháp nhận xét |
| 16 Game | Cao | Gom khen thưởng và bảng điểm về một chỗ |
| 17 Phân tích | Trung bình | Cảnh báo sớm chuyển lên cùng báo cáo |
| Phụ đạo | Chưa có | Cần mốc riêng |

### 11.3. Tự quyết: thứ tự mốc mới

- **Mốc 11 (thu hẹp):** chỉ kiểm và duyệt phần nền: máy chủ, đăng nhập, cách ly trường, đồng bộ, R2, sao lưu. Vai trò và quản trị trường chuyển sang mốc 12.
- **Mốc 12 · Tổ chức và vận hành:** 5 vai trò, thư viện chung, 3 tầng tài nguyên, lớp, lộ trình tự sinh buổi, trạng thái buổi, PIN toàn trường, màn Hôm nay, lịch tuần.
- **Mốc 13 · Khung trình chiếu và công cụ:** 12a mở rộng (nội dung ngoài 3 mức, bộ công cụ 7.2, điện thoại điều khiển). Không có tải trước.
- **Mốc 14 · Lớp trực tiếp:** 12b, cộng điểm danh, dạy thay, bàn giao, học hỗn hợp.
- **Mốc 15 · Đánh giá và báo cáo:** 13 mở rộng, gồm cảnh báo sớm.
- **Mốc 16 · Phụ đạo:** dùng lại mô hình buổi.
- Sau đó: 17 Game, 18 Giọng nói và AI, 19 Ghi lớp, 20 Phân tích. Đã ghi vào SPEC.md bản 3.0, KE-HOACH-DUNG.md, KIEN-TRUC.md mục 12 (23/11/2026).

Lý do: vai trò và dữ liệu lớp/buổi là nền của mọi mốc sau; làm trước thì công cụ, báo cáo và phụ đạo không phải sửa lại.

### 11.4. Việc ghi khi đóng phiên

- Đề nghị sửa đặc tả: vai trò, thư viện chung, buổi theo kế hoạch, cách học sinh vào, phụ đạo, bài về nhà, bỏ chạy khi mất mạng.
- Viết lại KE-HOACH-DUNG.md (mốc 12–17) và mô hình dữ liệu trong KIEN-TRUC.md theo thứ tự trên.

