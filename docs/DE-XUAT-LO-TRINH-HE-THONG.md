# Đề xuất lộ trình hệ thống · mốc 8–17

**Trạng thái:** CHỜ DUYỆT (phiên 21, 18/11/2026). Chưa sửa `SPEC.md`, chưa sửa `KE-HOACH-DUNG.md`, chưa code.
Khi được duyệt: (1) sửa `SPEC.md` theo mục C (lên bản 2.0); (2) thay khối Mốc 8, Mốc 9 của `KE-HOACH-DUNG.md` bằng mục B; (3) ghi vào nhật ký.
**Căn cứ:** thảo luận phiên 21 với chủ sản phẩm (mục A).

---

## A. Định hướng đã chốt (phiên 21)

1. **Sản phẩm:** từ trình soạn và trình chiếu bài giảng chạy trên một máy, StoryCraft trở thành **hệ thống bài giảng cho cả trường**, với hai chiều tương tác: giáo viên dạy và học sinh làm bài trên máy của mình qua mạng. Khác Articulate Storyline (soạn một chiều, xuất gói) ở ba điểm: dạy trực tiếp, thu dữ liệu học tập, phân tích chất lượng.
2. **Học sinh:** mỗi em một máy.
3. **Mạng:** dạy có mạng; tương tác qua mạng. Không làm chế độ không mạng hoàn toàn, không làm mạng nội bộ. Vẫn phải **tải trước bài** và **giữ câu trả lời khi mạng chập chờn**.
4. **Quy mô:** cả trường. Dữ liệu giảng dạy được thu về để sau này phân tích chất lượng lớp, giáo viên, học sinh. Thu gồm: toàn bộ tương tác của học sinh, **ghi âm giáo viên cả tiết** (mic), **chụp ảnh lớp thỉnh thoảng** (webcam). Giai đoạn phân tích làm sau.
5. **Đăng nhập học sinh:** theo mã lớp (đề xuất thêm ảnh đại diện + PIN 4 số để chống chọn nhầm tên).
6. **Ghi âm:** phục vụ **cả hai mục đích**: giáo viên tự cải thiện và nhà trường đánh giá. Thỏa thuận với giáo viên và phụ huynh: có, thỏa thuận được; **trường lo thủ tục**, app cung cấp chỗ ghi nhận đồng ý và phân quyền.
7. **Máy chủ:** đám mây Cloudflare.
8. **Lesson plan:** app có sẵn lesson plan chung (người soạn viết, như hiện nay); giáo viên điều chỉnh cho lớp mình **trong Take note**. Không có quy trình tổ chuyên môn duyệt bài.
9. **Thứ tự:** kiến trúc hệ thống làm **ngay sau khi đóng mốc 7**, trước chuẩn hóa thao tác.
10. **Phạm vi là bài giảng trên lớp:** công cụ để giáo viên và học sinh tương tác trực tiếp trong giờ học. **Không có bài tập về nhà**, không giao bài, không có học sinh tự học ngoài buổi dạy. Mọi dữ liệu học sinh đều sinh ra trong một buổi dạy do giáo viên mở.

---

## B. Các mốc

### Nguyên tắc chung (áp cho mọi mốc 8–17)
- Giữ quy trình hiện có: mỗi mốc chia đợt, mỗi đợt một lệnh "code", số phiên bản `0.<mốc>.<n>` (ví dụ `0.10.3`); có kiểm trình duyệt thật cho từng tiêu chí; mốc sau chỉ bắt đầu khi mốc trước được duyệt.
- **Hồi quy:** mọi mốc chạy lại toàn bộ bộ kiểm các mốc trước.
- **App vẫn chạy cục bộ** (không đăng nhập, IndexedDB) cho tới khi mốc 11 xong; giáo viên dùng thử không bị gián đoạn.
- **Trợ năng và hiệu năng** (mốc 9 cũ) rải vào từng mốc: thành phần mới phải dùng được bằng bàn phím, tương phản AA, có nhãn cho nút chỉ có icon; không làm chậm các chỉ tiêu hiệu năng đã đạt.
- **Dữ liệu cá nhân:** mỗi mốc có thu hoặc hiện dữ liệu học sinh / giáo viên phải ghi rõ: thu gì, ai xem được, lưu bao lâu.

### Mốc 7 · Đóng mốc (đang dở)
**Làm:** kiểm tay FreeQuiz `0.7.28` và Audio `0.7.29`; sửa hai kiểm chập chờn (`icon-note.spec.ts:43`, `dung-thu-1.spec.ts` B1-05); duyệt và áp các mục "Tự quyết" và "Đề nghị sửa đặc tả" đang chờ.
**Hoàn thành khi:** bộ kiểm xanh hết 3 lần chạy liên tiếp; không còn mục chờ duyệt của mốc 7; chủ sản phẩm duyệt đóng mốc.

### Mốc 8 · Nền hệ thống (kiến trúc)
**Mục tiêu:** chốt kiến trúc cho hệ thống nhiều trường, nhiều người dùng, có thời gian thực, và chứng minh nó chạy bằng một bản thử nhỏ. Mốc này **không** làm xong máy chủ; nó quyết các điều mà nếu để muộn thì mốc 9–10 phải làm lại.
**Làm:**
1. **Tài liệu kiến trúc** `docs/KIEN-TRUC.md`:
   - Hạ tầng Cloudflare: Pages (app), Workers (API), D1 hoặc Postgres qua Hyperdrive (dữ liệu quan hệ; chọn sau khi ước lượng dung lượng nhật ký sự kiện, D1 giới hạn dung lượng mỗi cơ sở dữ liệu), R2 (ảnh, âm, video, bản ghi lớp), Durable Objects (mỗi buổi dạy trực tiếp là một phòng).
   - Ba ứng dụng trên cùng mã nguồn: **trình soạn**, **màn dạy của giáo viên**, **màn học của học sinh**; dùng chung một **player** (phần chạy bài).
   - Môi trường: phát triển, thử, chạy thật; sao lưu và khôi phục.
2. **Mô hình dữ liệu máy chủ:** Trường › Khối › Lớp; Người dùng và vai trò (quản trị trường, người soạn, giáo viên, học sinh); Bài giảng (bản gốc, `rev`, trạng thái Nháp / Hoàn thành theo §11.3); Giáo trình; **Buổi dạy** (giáo viên, lớp, bài, `rev` lúc dạy, giờ bắt đầu / kết thúc); Take note theo tài khoản; Đồng ý (ai đồng ý gì, khi nào); Nhật ký truy cập dữ liệu nhạy cảm.
3. **Chuẩn sự kiện học tập** `docs/SU-KIEN-HOC-TAP.md` (kiểu xAPI rút gọn): mỗi sự kiện gồm ai, vai trò, trường, lớp, buổi dạy, bài, `rev`, slide, layer / Task, đối tượng / câu, hành động, kết quả (đúng / sai, điểm, câu trả lời), số lần thử, thời gian làm, thời điểm theo đồng hồ máy chủ. Danh sách hành động: vào / rời slide, mở / đóng Task, trả lời, nộp, làm lại, mở đáp án, phát media, kết nối / mất kết nối. Nhật ký chỉ ghi thêm, không sửa, không xóa (trừ khi hết hạn lưu).
4. **Player phát sự kiện theo chuẩn** ngay trong app hiện tại (ghi vào bộ nhớ cục bộ), để mọi đối tượng làm ở mốc 9–10 đã phát đúng khuôn.
5. **Đồng bộ dữ liệu bài giảng:** thiết kế cách gửi chuỗi lệnh của hàm chỉnh sửa trung tâm (§1.4) lên máy chủ; xử lý khi hai người sửa cùng bài (mức tối thiểu: khóa bài khi đang có người sửa).
6. **Danh tính:** đăng nhập giáo viên / người soạn / quản trị; học sinh vào bằng mã lớp + ảnh đại diện + PIN; phiên đăng nhập trên máy dùng chung.
7. **Bảo mật và dữ liệu cá nhân:** phân quyền theo vai trò và theo trường; mã hóa khi truyền và khi lưu; thời hạn lưu từng loại dữ liệu; nhật ký ai đã xem bản ghi; vị trí lưu dữ liệu (Cloudflare không cam kết lưu tại Việt Nam: trường cần làm hồ sơ chuyển dữ liệu ra nước ngoài theo pháp luật về bảo vệ dữ liệu cá nhân).
8. **Bản chạy thử:** một Worker + một phòng Durable Object: một giáo viên mở buổi, 3 học sinh vào bằng mã lớp, làm một câu FreeQuiz Chọn một, giáo viên thấy câu trả lời; sự kiện ghi vào cơ sở dữ liệu.
**Hoàn thành khi:**
- Chủ sản phẩm duyệt `KIEN-TRUC.md` và `SU-KIEN-HOC-TAP.md`.
- Bản chạy thử: 30 máy học sinh giả lập vào cùng buổi, câu trả lời tới màn giáo viên dưới 1 giây (đo trong kiểm tự động); mất kết nối 30 giây rồi nối lại không mất câu trả lời.
- Player hiện tại phát đủ các hành động của chuẩn sự kiện (kiểm đơn vị cho từng loại đối tượng tương tác: Quiz Card, Quiz đối tượng, FreeQuiz, Task).
- Ước tính chi phí hạ tầng cho một trường 40 lớp (lưu trữ, băng thông, số yêu cầu) được ghi trong `KIEN-TRUC.md`.

### Mốc 9 · Chuẩn hóa thao tác dựng bài
**Mục tiêu:** dựng bài nhanh nhất có thể, giao tác tối giản, trước khi đóng băng cấu trúc bằng thư viện mẫu.
**Làm:**
1. Chọn **10 thao tác dựng bài hay dùng nhất** (đề xuất: tạo slide từ mẫu, thêm Task, thêm Text có âm đọc, thêm Hình có âm, tạo Quiz Card, tạo FreeQuiz từ đối tượng đang chọn, gắn audio cho đối tượng, đổi bố cục Block, nhân đôi Task, đặt trigger mở layer). Chủ sản phẩm chốt danh sách.
2. **Đo hiện trạng** bằng kiểm tự động: số lần bấm, số lần gõ phím, số lần đổi Panel cho từng thao tác; bấm giờ người dùng thật (2–3 giáo viên).
3. **Rà từng đối tượng và Panel:** ô thừa, ô trùng giữa Panel và Quick Menu, giá trị mặc định chưa hợp lý, thao tác cần nhiều bước; Panel "Cơ bản ↔ Nâng cao" (đang để ngỏ).
4. Sửa theo kết quả rà; mỗi thay đổi hành vi ghi "Đề nghị sửa đặc tả".
5. Ổn định cấu trúc đối tượng (không đổi schema sau mốc này nếu không bắt buộc).
**Hoàn thành khi:** mỗi thao tác trong danh sách giảm ít nhất 30 % số lần bấm so với lần đo đầu, hoặc đạt chỉ tiêu chủ sản phẩm đặt; một giáo viên chưa dùng app dựng xong bài mẫu chuẩn (1 slide, 1 bài học, 3 Task, 1 FreeQuiz) trong thời gian chỉ tiêu (đề xuất 15 phút); kiểm đo số bước được giữ trong bộ hồi quy để không tăng lại.

### Mốc 10 · Thư viện mẫu và tài nguyên
**Mục tiêu:** lắp bài từ mẫu nhanh nhất; thay nội dung mà không phải sửa từng đối tượng.
**Làm:**
1. **Mẫu có tham số:** mẫu khai báo các **ô thay** (chữ, ảnh, âm, đáp án); chèn mẫu thì hiện bảng điền ô thay, điền xong là ra nội dung; mẫu theo theme của course.
2. **Loại mẫu:** Content Card, Quiz Card, đối tượng có khối nổi (Icon Note, Hình phóng to, Video xem nhanh…), FreeQuiz, Task, slide.
3. **Thư viện:** mẫu có sẵn của app; Mẫu của tôi (§11.4); tìm theo tên / loại / thẻ; xem trước bằng ảnh; kéo thả vào màn thao tác hoặc chèn bằng Ctrl K.
4. **Thư viện tài nguyên** (§11.6), **xuất / nhập Task và mẫu** (§11.2), **ô lệnh nhanh Ctrl K** (§8.9), liên kết hai chiều màn thao tác ↔ Panel (§12.2), sửa Task bằng code (§12.3) — chuyển từ mốc 8 cũ.
5. Mẫu lưu cục bộ ở mốc này; cấu trúc dữ liệu mẫu theo `KIEN-TRUC.md` để mốc 11 đưa lên máy chủ không đổi dạng.
**Hoàn thành khi:** có ít nhất 20 mẫu có sẵn phủ đủ các loại ở mục 2; chèn một mẫu Task rồi điền ô thay mất không quá 3 bước trước khi điền; xuất một Task rồi nhập vào bài khác đúng (id mới, tài nguyên đi kèm); xóa tài nguyên không dùng có hỏi; kiểm trình duyệt cho mỗi loại mẫu.

### Mốc 11 · Máy chủ, trường, tài khoản
**Mục tiêu:** đưa toàn bộ dữ liệu lên máy chủ; nhiều trường, nhiều người dùng, có phân quyền.
**Làm:**
1. Dựng Worker API, cơ sở dữ liệu, R2 theo `KIEN-TRUC.md`.
2. **Quản trị trường:** tạo khối, lớp; nhập danh sách giáo viên, học sinh từ Excel; in **thẻ đăng nhập** cho học sinh (mã lớp, ảnh đại diện, PIN, QR); gán giáo viên vào lớp.
3. **Đăng nhập:** giáo viên / người soạn / quản trị (email hoặc tài khoản trường); học sinh bằng mã lớp + ảnh đại diện + PIN, hoặc quét QR bằng webcam.
4. **Bài giảng trên máy chủ:** lớp lưu trữ máy chủ thay IndexedDB (§11.1); tự lưu, báo trạng thái; Kho bài, Giáo trình (§11.3, §11.5) theo trường; bài của trường dùng chung cho mọi giáo viên được phép.
5. **Take note** chuyển lên máy chủ theo tài khoản (§6.12 đã chừa lớp lưu thay được). Lesson plan chung giữ trong bài; giáo viên điều chỉnh trong Take note.
6. **Nhập dữ liệu cũ:** giáo viên đã dùng bản cục bộ đẩy course và Take note từ máy lên tài khoản.
7. **Đồng ý:** chỗ ghi nhận trường đã có đồng ý của giáo viên / phụ huynh cho từng loại dữ liệu (tương tác, ghi âm, ảnh); thiếu đồng ý thì tính năng tương ứng không bật được cho lớp / người đó.
**Hoàn thành khi:** người dùng trường A không thấy dữ liệu trường B (kiểm tự động theo từng vai trò); học sinh vào lớp bằng mã + PIN dưới 30 giây; sửa bài trên máy này, mở ở máy khác thấy ngay; mất mạng khi soạn thì giữ thay đổi và gửi khi có mạng lại; course cục bộ cũ đưa lên không mất dữ liệu; sao lưu và khôi phục thử thành công.

### Mốc 12 · Lớp học trực tiếp
**Mục tiêu:** giáo viên dạy, học sinh làm bài trên máy mình, dữ liệu về ngay.
**Làm:**
1. **Mở buổi dạy:** giáo viên chọn lớp và bài (từ Kho bài / Giáo trình) → tạo buổi; học sinh vào buổi từ màn học; **tải trước** tài nguyên của bài lên máy học sinh trước giờ học.
2. **Chế độ điều khiển** (giáo viên chuyển bất cứ lúc nào):
   - **Theo giáo viên:** máy học sinh hiện đúng slide / Task giáo viên đang chiếu;
   - **Tự làm:** giáo viên mở một Task / bài tập, học sinh làm theo tốc độ riêng;
   - **Khóa màn:** máy học sinh tạm tối, chờ giáo viên.
3. **Bảng lớp** (màn giáo viên, cạnh công cụ trình chiếu): ai online / mất kết nối, ai đang ở đâu, ai xong, tỉ lệ đúng từng câu theo thời gian thực; bấm một học sinh xem chi tiết.
4. **Công cụ dạy** (§10.3, hiện là KHUNG): gọi tên ngẫu nhiên, chia nhóm, thi đấu nhóm / bảng xếp hạng, chiếu câu trả lời của một học sinh lên màn chung (ẩn tên tùy chọn), chấm nhanh / khen thưởng, bút vẽ, đèn soi.
5. **Mạng chập chờn:** máy học sinh giữ câu trả lời và gửi lại; nối lại thì về đúng chỗ của buổi.
6. Mọi tương tác ghi thành sự kiện theo chuẩn (mốc 8), gắn buổi dạy.
**Hoàn thành khi:** buổi 40 học sinh chạy ổn định 45 phút (kiểm tải tự động); chuyển slide của giáo viên tới máy học sinh dưới 1 giây; câu trả lời tới bảng lớp dưới 1 giây; mất mạng 2 phút không mất câu trả lời; mỗi công cụ dạy có kiểm trình duyệt; sau buổi, tổng hợp sự kiện khớp với những gì học sinh đã làm (kiểm đối chiếu).

### Mốc 13 · Báo cáo buổi dạy
**Mục tiêu:** sau mỗi buổi, giáo viên biết lớp đã học thế nào để điều chỉnh buổi sau; nhà trường có số liệu đúng và đủ cho phân tích (mốc 17). Báo cáo chỉ lấy từ dữ liệu trong buổi dạy (không có bài về nhà).
**Làm:**
1. **Báo cáo một buổi:** tỉ lệ đúng từng câu; học sinh chưa trả lời / vắng / mất kết nối; thời gian làm từng Task; câu nhiều học sinh sai; xem lại câu trả lời của từng học sinh.
2. **Theo học sinh:** kết quả qua các buổi trong lớp; học sinh tiến bộ / cần chú ý.
3. **Theo bài:** cùng một bài dạy ở nhiều lớp (cùng `rev`) thì so được kết quả giữa các lớp.
4. **Nối với Take note:** từ báo cáo, giáo viên ghi nhanh vào Take note của bài (điều chỉnh cho lần dạy sau).
5. Xuất Excel; giáo viên chỉ thấy lớp mình, nhà trường thấy theo quyền.
6. Cổng phụ huynh: ngoài phạm vi (chỉ chừa chỗ trong mô hình dữ liệu).
**Hoàn thành khi:** số liệu báo cáo khớp dữ liệu sự kiện (kiểm đối chiếu trên buổi dựng sẵn); báo cáo buổi hiện ngay khi giáo viên kết thúc buổi; báo cáo một lớp 40 học sinh mở dưới 2 giây; giáo viên không xem được lớp khác (kiểm theo vai trò).

### Mốc 14 · Ghi lớp học (ghi âm, chụp ảnh)
**Mục tiêu:** ghi âm cả tiết khớp với bài, chụp ảnh lớp định kỳ; phục vụ giáo viên tự cải thiện và nhà trường đánh giá, trong khuôn đồng ý và phân quyền.
**Làm (hai bước):**
1. **Bước A · Ghi âm:**
   - Bật ghi âm theo buổi (trường quy định bắt buộc hay tùy chọn); chỉ bật được khi đã có đồng ý (mốc 11).
   - **Báo đang ghi** rõ trên màn giáo viên và màn học sinh.
   - Ghi bằng mic máy giáo viên, chia đoạn, tải lên R2 dần trong lúc dạy; mất mạng thì giữ trên máy và tải sau; đóng tab ngoài ý muốn không mất đoạn đã ghi.
   - **Khớp thời gian** với sự kiện của buổi (chuyển slide, mở Task, câu hỏi).
   - **Nghe lại theo slide:** dòng thời gian của buổi, bấm slide / Task để nhảy tới đoạn âm tương ứng.
   - **Chỉ số không cần phiên âm:** thời gian từng slide / Task / hoạt động; tỉ lệ có tiếng nói / im lặng.
2. **Bước B · Chụp ảnh lớp:** webcam máy giáo viên chụp theo chu kỳ trường đặt (ví dụ 5 phút một ảnh); báo đang chụp; ảnh gắn mốc thời gian vào dòng thời gian của buổi.
3. **Phân quyền hai mức:**
   - **Giáo viên:** nghe / xem toàn bộ bản ghi của mình.
   - **Nhà trường (vai trò được giao):** mặc định thấy chỉ số tổng hợp; mở nghe / xem bản ghi theo quy trình của trường; **mọi lần mở đều ghi nhật ký** (ai, khi nào, bản nào), giáo viên xem được nhật ký này.
4. **Thời hạn lưu** do trường đặt theo loại (âm, ảnh); quá hạn tự xóa; xóa có ghi nhật ký.
**Hoàn thành khi:** ghi 45 phút liên tục không mất đoạn, kể cả khi mất mạng 2 phút và khi tải lại trang; nhảy theo slide lệch không quá 2 giây; người không có quyền không mở được bản ghi (kiểm tự động theo vai trò); quá hạn lưu thì bản ghi bị xóa (kiểm với hạn rút ngắn); chưa có đồng ý thì không bật được ghi; ước tính và đo thực tế dung lượng / chi phí mỗi tiết.

### Mốc 15 · Giọng nói và AI
**Mục tiêu:** tăng chất lượng âm và giảm công soạn bằng AI.
**Làm:**
1. **Giọng đọc chất lượng cao** từ dịch vụ ngoài: "Tạo" giọng đọc thành tệp lưu vào thư viện (§12.1, hiện là KHUNG).
2. **Chấm phát âm:** đối tượng / kiểu câu mới: học sinh đọc vào mic máy mình, app chấm độ đúng và chỉ ra âm sai; ghi thành sự kiện.
3. **AI hỗ trợ soạn:** từ một đoạn văn / bài trong sách / danh sách từ → sinh câu hỏi FreeQuiz, Quiz Card, Task gợi ý; người soạn duyệt trước khi chèn.
4. **Phiên âm bản ghi lớp** (nếu mốc 14 cho thấy có giá trị): tỉ lệ giáo viên nói / học sinh nói, câu hỏi của giáo viên.
5. Chọn nhà cung cấp, ước chi phí, kiểm điều kiện xử lý giọng nói trẻ em.
**Hoàn thành khi:** chấm phát âm khớp đánh giá của giáo viên ở ít nhất 80 % trường hợp trên bộ mẫu 100 câu đọc; AI sinh bộ câu hỏi từ một bài đọc trong dưới 30 giây và người soạn chèn được bằng một lần duyệt; chi phí mỗi học sinh mỗi tháng nằm trong ngân sách chủ sản phẩm đặt.

### Mốc 16 · Thư viện game
**Mục tiêu:** trò chơi học tập lắp nhanh như mẫu.
**Làm:**
1. Game là **mẫu có tham số** (mốc 10) dựng trên FreeQuiz, trigger, biến, timer: ví dụ ghép thẻ, đua trả lời nhanh, bánh xe may mắn, ô chữ, lật thẻ trí nhớ, chọn đúng sai theo thời gian.
2. Game chạy được cả **trên màn chiếu chung** và **trên máy học sinh trong buổi trực tiếp** (thi đấu nhóm, bảng xếp hạng của mốc 12).
3. Game phát sự kiện theo chuẩn.
**Hoàn thành khi:** có ít nhất 8 game; mỗi game dựng từ mẫu bằng cách điền ô thay trong dưới 5 phút; mỗi game có kiểm trình duyệt ở cả hai chế độ; kết quả game vào báo cáo.

### Mốc 17 · Phân tích chất lượng (làm sau)
**Mục tiêu:** dùng dữ liệu đã thu để đánh giá chất lượng lớp, giáo viên, học sinh.
**Làm (sẽ chi tiết khi tới mốc):** bảng chỉ số cho trường / khối / lớp / giáo viên / học sinh; xu hướng theo thời gian; cảnh báo học sinh cần hỗ trợ; liên hệ giữa cách dạy (từ bản ghi) và kết quả học (từ sự kiện); giáo viên xem chỉ số của mình trước khi nhà trường xem.
**Hoàn thành khi:** chủ sản phẩm và trường duyệt bộ chỉ số; số liệu tính lại được từ nhật ký sự kiện gốc.

### Thứ tự phụ thuộc
7 → 8 → 9 → 10 → 11 → 12 → 13 → 14 → 15 → 16 → 17.
Có thể làm song song khi có thêm người: 15 (giọng đọc, AI soạn) sau 10; 16 sau 10 và 12; 13 và 14 làm song song được sau 12. Mốc 14 cần 11 (đồng ý, phân quyền) và 12 (buổi dạy).

### Đối chiếu với mốc 8, 9 cũ
| Việc cũ | Mốc mới |
|---|---|
| Thư viện tài nguyên, Mẫu của tôi, xuất / nhập Task, Ctrl K, liên kết hai chiều, sửa Task bằng code | 10 |
| Giọng máy đọc, "Âm thanh các câu" | 10 (giọng trình duyệt), 15 (dịch vụ ngoài) |
| Kho bài, Giáo trình | 11 (trên máy chủ) |
| Hoàn thiện: trợ năng, hiệu năng, lỗi, trạng thái rỗng | rải mọi mốc (nguyên tắc chung) |
| Tài liệu người dùng ngắn | 11 và 12 (khi có người dùng thật ở trường) |
| Bài tập về nhà, giao bài, học sinh tự học | Bỏ: ngoài phạm vi (A.10) |

---

## C. Đề nghị sửa `SPEC.md` (lên bản 2.0; chờ duyệt)
1. **§0.1 App là gì:** thêm: hệ thống bài giảng cho trường; giáo viên dạy trực tiếp, học sinh làm bài trên máy mình qua mạng; thu dữ liệu học tập để phân tích chất lượng.
2. **§0.2 Phạm vi:** thêm máy chủ, tài khoản, trường / lớp, lớp học trực tiếp, báo cáo buổi dạy, ghi lớp học.
3. **§0.3 Ngoài phạm vi:** bỏ "backend, tài khoản, đồng bộ nhiều máy" và "công cụ giáo viên khi dạy … ngoài phần KHUNG"; thêm: **bài tập về nhà, giao bài, học sinh tự học ngoài buổi dạy**; chế độ không mạng hoàn toàn, mạng nội bộ; cổng phụ huynh.
4. **§0.4 Thuật ngữ:** thêm Trường, Lớp, Buổi dạy, Màn học (học sinh), Màn dạy (giáo viên), Player, Sự kiện học tập, Bản ghi lớp, Đồng ý.
5. **§6.12 Take note:** lưu theo tài khoản trên máy chủ (bỏ "khi app chưa có tài khoản" sau mốc 11); ghi rõ Take note là nơi giáo viên điều chỉnh lesson plan chung cho lớp mình.
6. **§10 Trình dạy:** thêm chế độ "Dạy trực tiếp" (Theo giáo viên / Tự làm / Khóa màn), bảng lớp, màn học sinh; §10.3 bỏ KHUNG, liệt kê công cụ dạy của mốc 12.
7. **§11 Lưu trữ:** lưu trên máy chủ; Kho bài, Giáo trình theo trường; tải trước bài; giữ câu trả lời khi mất mạng.
8. **Mục mới §15 Tài khoản và trường**, **§16 Lớp học trực tiếp**, **§17 Sự kiện học tập**, **§18 Báo cáo buổi dạy**, **§19 Ghi lớp học**, **§20 Dữ liệu cá nhân** (đồng ý, phân quyền hai mức, thời hạn lưu, nhật ký truy cập).
9. **§14 Hướng mở rộng:** chuyển các mục đã vào lộ trình (live quiz, theo dõi Task, Take note trên máy chủ, `@học sinh`, dịch vụ đọc ngoài, máy chủ / tài khoản / chia sẻ, công cụ giáo viên) sang mốc tương ứng; giữ phần còn lại.
10. **§13 Tiêu chí nghiệm thu:** thêm nhóm tiêu chí cho các mục mới (lấy từ "Hoàn thành khi" của mục B).

## D. Còn mở (chốt khi tới mốc)
- D1 hay Postgres (mốc 8, sau khi ước dung lượng).
- Học sinh: chỉ mã lớp + chọn tên, hay thêm ảnh đại diện + PIN (đề xuất có PIN để dữ liệu đúng người).
- Chu kỳ chụp ảnh, thời hạn lưu âm / ảnh (trường quyết; app cho đặt).
- Nhà cung cấp giọng đọc, chấm phát âm, AI (mốc 15).
- Chỉ tiêu cụ thể của mốc 9 (số bước, thời gian dựng bài mẫu).
