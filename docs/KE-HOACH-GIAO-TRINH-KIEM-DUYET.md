# Kế hoạch: Giáo trình, Thư viện và Kiểm duyệt

> **27/11/2026:** đề nghị sửa đặc tả ở mục 8 đã áp vào `SPEC.md` bản 3.3 (theo bản mới nhất; chỗ đợt sau đổi thì `SPEC.md` thắng).

Tổng hợp trao đổi ngày 26/11/2026. 13 điểm C1–C13 đã chốt (mục 0). **Người dùng duyệt cả kế hoạch ngày 27/11/2026; đã code ở `0.12.52`, chưa chạy test.** So với app `0.12.51`.

Bản phác (dữ liệu giả): [Giáo trình](https://claude.ai/artifact/HCJcRciPxk5WE7stXeSEDr), [Thư viện và Kiểm duyệt](https://claude.ai/artifact/9chZvT34UF6X8SDURA4YM8). Khi bản phác khác tài liệu này thì tài liệu này đúng.

**Nguồn của từng quy tắc** (cột "Nguồn"):
- **Bạn**: lời bạn nói.
- **Đồng ý**: đề xuất của tôi, bạn trả lời đồng ý.
- **Phác**: đề xuất của tôi đã vẽ hoặc nêu, bạn chưa trả lời riêng (câu "ok rồi" ngày 26/11 là chung). Sai thì sửa.
- **Mới**: tôi chọn khi lập kế hoạch, chưa trao đổi.

## 0. Đã chốt

| # | Vấn đề | Chốt |
|---|---|---|
| C1 | Ai gán giáo trình cho lớp | **Vận hành**. Học vụ chỉ quản nội dung; phân phối là việc của Vận hành |
| C2 | Từ chối tài nguyên trong lesson | Không xảy ra: tài nguyên phải **được duyệt** mới vào lesson. Học vụ không ưng thì **gỡ** hoặc **sửa**; gỡ thì mất ở mọi nơi có lesson |
| C3 | Sửa mục đã vào Hệ thống | Học vụ tự sửa, hoặc gỡ khỏi lesson rồi **cho phép tác giả sửa** |
| C4 | Mục đã trình duyệt | **Ẩn ngay**, chỉ Học vụ, Quản trị thấy; nơi đang dùng thành **Vô hiệu** |
| C5 | Sửa khi đang chờ | Không; rút lại rồi sửa |
| C6 | Mục con trình riêng | Không; trình ở mục cha |
| C7 | Học vụ tạo nội dung | Mặc định khóa |
| C8 | Vận hành | Tạo, tự chia sẻ được; Học vụ kiểm duyệt như của giáo viên |
| C9 | Nguồn của lesson | Mục ở **Hệ thống** và **Chung** |
| C10 | Giáo trình nhiều Level | Mỗi Level thành một giáo trình |
| C11 | Mục của giáo viên được đưa vào lesson | **Tự chuyển vào Hệ thống** |
| C12 | Mục bị từ chối đang được dùng | Không gỡ; thành **Vô hiệu**, ghi "Bị từ chối" |
| C13 | Khi nào hết Vô hiệu sau trình duyệt | Bạn để tôi chọn (bảng ở mục 2.1) |

## 1. Thư viện

| Mã | Quy tắc | Nguồn |
|---|---|---|
| TV-1 | Trang Thư viện của **Giáo viên là chuẩn** cho mọi tài khoản: tab · ô tìm · + Tạo mới; chip loại · sắp xếp · lưới / hàng; thẻ giống nhau. Không có quyền thì ẩn nút, phần khác giữ vị trí | Bạn |
| TV-2 | Chỉ **Học vụ và Quản trị** có mục **Hệ thống** | Bạn |
| TV-3 | Tab: Giáo viên, Vận hành: **Chung · Của tôi**. Học vụ, Quản trị: **Hệ thống · Chung · Của tôi · Kiểm duyệt** | Phác |
| TV-4 | "Chung" (tên mới của tab "Hệ thống" hiện nay) gồm mục đang công khai. Mục chỉ "Theo giáo trình" không hiện ở Chung, xem trong Giáo trình | Phác (tên) · Mới (phạm vi) |
| TV-5 | Menu: mọi tài khoản **Thư viện › Của tôi**; Học vụ, Quản trị: Thư viện › Hệ thống, Của tôi, Kiểm duyệt (kèm số chờ) | Bạn · Phác |
| TV-6 | Vận hành có menu Thư viện, tab Của tôi, tạo Audio, Hình ảnh, Video, PDF, Link, HTML (không Bài app, Storyline); tự mở khóa được; mục của họ vào danh sách kiểm duyệt | Phác · Đồng ý (C8) |
| TV-7 | Nút theo quyền: "Dùng cho buổi" chỉ người dạy; Bài app, Storyline chỉ giáo viên tạo | Phác |
| TV-8 | Ba nút của thẻ cùng một hàng ở 1280 (nay "⋯" rớt dòng) | Phác |
| TV-9 | Tìm theo tên, #tag, **tác giả** | Phác |
| TV-10 | Bộ chọn tài nguyên (buổi học, lesson) dùng cùng tên tab: Chung, Của tôi; Học vụ thêm Hệ thống | Mới |

## 2. Trình duyệt, Hệ thống, Kiểm duyệt

| Mã | Quy tắc | Nguồn |
|---|---|---|
| KD-1 | Giáo viên mở khóa là chia sẻ ngay (giữ như nay) | Đồng ý |
| KD-2 | Nút **Trình duyệt** (trong "⋯") cho bài giáo viên chọn gửi, ví dụ theo yêu cầu của Học vụ; bài khác không cần. Có "Rút lại" khi đang chờ | Bạn (nút) · Phác (rút lại) |
| KD-3 | Hộp "Trình duyệt" ghi rõ: mục ẩn ngay, số buổi đang dùng sẽ bị Vô hiệu; được duyệt thì mục rời "Của tôi" | Phác · Mới (số buổi) |
| KD-4 | Kiểm duyệt phần 1 **Bài trình duyệt**: Duyệt (ô "Công khai ngay", **không tick sẵn**), Xem, **Trả lại** kèm ghi chú bắt buộc. Trả lại: mục ở lại "Của tôi", giáo viên thấy ghi chú, sửa, gửi lại | Bạn (duyệt, C4) · Phác |
| KD-5 | Được duyệt: mục **rời "Của tôi"** của người tạo, thành **tài nguyên Hệ thống**, vẫn ghi tên tác giả; chỉ Học vụ, Quản trị thấy đến khi công khai | Bạn · Đồng ý |
| KD-6 | Trình ở mục cha; cả set đi theo. Mục con không trình riêng | Đồng ý (C6) |
| KD-7 | Học vụ tự tạo nội dung được **đánh dấu đưa vào Hệ thống** (ô khi tạo, hoặc "⋯" sau đó) | Bạn |
| KD-8 | Học vụ đổi quyền công khai của mục Hệ thống bất cứ lúc nào; công khai thì hiện ở Chung, đúng loại (Bài app, Storyline, Audio…) | Bạn |
| KD-9 | Mục Hệ thống chỉ Học vụ, Quản trị đổi tên, gắn tag, quản set, đổi quyền, **sửa nội dung** (kể cả Bài app; Storyline thì tải lại thay thế), xóa | Bạn (sửa, C3) · Phác |
| KD-10 | Mục Hệ thống đang khóa mà nằm trong lesson: lớp được gán giáo trình vẫn thấy | Phác |
| KD-11 | Bấm "Trình duyệt": mục **ẩn ngay**, mọi người trừ Học vụ, Quản trị không dùng được; tác giả chỉ còn thẻ "Chờ duyệt" ở "Của tôi" (xem được, rút lại được). Nơi đang dùng thành Vô hiệu | Bạn · Mới (tác giả xem được) |
| KD-12 | Phần 2 **Tài nguyên mới**: mọi tài nguyên giáo viên và Vận hành tạo mà chưa lướt; mặc định đạt (dùng cho buổi được ngay), chỉ **Từ chối** khi có vấn đề; hiện tên tác giả | Bạn · Đồng ý (C8) |
| KD-13 | Gồm cả mục đang khóa | Phác |
| KD-14 | **Chấp nhận tất cả**: mục dồn đến hôm nay được tính đã xem; hôm sau chỉ còn mục mới. Không chuyển mục sang Hệ thống | Bạn · Đồng ý |
| KD-15 | Chỉ tính mục có lúc mở trang và đang hiện sau khi lọc | Phác |
| KD-16 | Mục đã chấp nhận mà **đổi nội dung** thì hiện lại; đổi tên, tag thì không | Phác |
| KD-17 | Bài đã duyệt ở phần 1 và bài đang chờ không nằm ở phần 2 | Phác |
| KD-18 | Từ chối: lý do bắt buộc; mục khóa; nơi đang dùng **không bị gỡ** mà thành Vô hiệu, ghi "Bị từ chối" để người dùng tự gỡ, đổi mục khác. Tác giả thấy lý do, chỉ mở khóa lại sau khi sửa nội dung (Storyline thì tải thành mục mới) | Bạn · Phác (mở khóa lại) |
| KD-19 | Lọc theo tác giả | Phác |
| KD-20 | AI đánh dấu mục nghi ngờ: **để sau**, không code lần này | Bạn |
| KD-21 | Học vụ muốn sửa mục của giáo viên đang ở Chung: **nhân bản vào Hệ thống** rồi sửa; bản của giáo viên không đổi | Đồng ý |
| KD-22 | **Cho phép sửa** (trả tác giả): chỉ khi mục không còn ở lesson nào. Mục rời Hệ thống, về "Của tôi", đang khóa; nơi đang dùng thành Vô hiệu đến khi tác giả chia sẻ lại | Bạn · Mới (khóa, Vô hiệu) |

### 2.1 Trạng thái Vô hiệu
Mục Vô hiệu ở buổi: hiện mờ, kèm nhãn, **không mở, không chiếu được**, còn nút "Bỏ". Máy chủ cũng chặn đọc tệp (Mới). Học vụ, Quản trị vẫn mở được.

| Sự việc | Nơi đang dùng | Nguồn |
|---|---|---|
| Trình duyệt | Vô hiệu, ghi "Đã vô hiệu hóa" | Bạn |
| Rút lại, hoặc bị trả lại | Dùng lại như trước | Đồng ý |
| Được duyệt, chưa công khai | Chỗ giáo viên tự thêm vẫn Vô hiệu; qua lesson thì dùng được | Đồng ý |
| Được duyệt và công khai (ngay hoặc sau) | Mọi chỗ dùng được | Đồng ý |
| Bị từ chối | Vô hiệu, ghi "Bị từ chối" | Bạn |
| Bỏ từ chối, hoặc tác giả sửa rồi mở khóa lại | Dùng được; nếu đã sửa thì vào lại "Tài nguyên mới" | Mới |
| Khóa thường; Học vụ thôi công khai sau đó | Buổi đã thêm vẫn mở được, như hiện nay | Mới (giữ quy tắc cũ) |

## 3. Giáo trình

| Mã | Quy tắc | Nguồn |
|---|---|---|
| GT-1 | Giáo trình › **Unit** › **Lesson**; bỏ Level; mỗi cuốn (ví dụ `OW-1`) độc lập | Bạn · Đồng ý |
| GT-2 | Học vụ **tự nhập mã**; trùng thì báo; đổi thứ tự không đổi mã. Unit cũng có mã (`OW-1-1`) | Bạn · Phác (mã Unit) |
| GT-3 | Cây hiển thị theo mã, kèm tên; tìm theo mã hoặc tên | Bạn · Phác |
| GT-4 | Lesson có mã, tên riêng; tạo được khi chưa có tài nguyên; bỏ "bài chính" | Đồng ý |
| GT-5 | Lesson gồm **Thông tin** (mục tiêu, nội dung, hoạt động) và **Bài giảng** | Bạn |
| GT-6 | Học vụ **+ Nội dung** chỉ lấy từ **Hệ thống** và **Chung**; ở Chung chỉ mục **đã được chấp nhận** (mục mới chưa lướt chưa chọn được). Chọn mục cha lấy cả mục con. Bỏ "Tải lên", "Gắn link", "Set riêng" trong giáo trình | Bạn (C2, C9) · Đồng ý |
| GT-7 | Tài nguyên đầu tiên trên cùng, các mục sau **thụt một cấp**; Học vụ đổi thứ tự được, mục lên đầu thành mục trên cùng | Bạn · Phác (đổi thứ tự) |
| GT-8 | Lesson không hiện trong Thư viện; **không có Khóa / Mở**; khóa ở Thư viện không ảnh hưởng quyền xem qua giáo trình | Bạn · Đồng ý |
| GT-9 | Ai dạy lớp (chủ nhiệm, dạy thay theo hạn hiện có: đóng 3 ngày sau buổi dạy thay cuối) thấy **toàn bộ** unit, lesson của giáo trình gán cho lớp | Bạn |
| GT-10 | Giáo viên có menu **Giáo trình** ngang Thư viện, chỉ xem: giáo trình của mọi lớp mình dạy, mỗi cuốn một lần, kèm tên lớp; mở Thông tin, "Xem" / "Dạy" tài nguyên. Không thấy giáo trình khác | Bạn · Đồng ý |
| GT-11 | Soạn buổi: "+ Nội dung" mục Giáo trình chỉ hiện giáo trình **của lớp đó**; giáo viên tự bấm; một buổi lấy lesson từ nhiều giáo trình. Hộp chọn: chuyển giáo trình, tìm mã / tên, nhãn Gợi ý, Đã dạy xong, Dạy dở, mở xem tài nguyên | Bạn |
| GT-12 | Thêm lesson là thêm **toàn bộ** tài nguyên. **Bỏ** được từng mục (chỉ buổi đó); thêm lại lesson thì lấy lại mục đã bỏ | Đồng ý · Phác (lấy lại) |
| GT-13 | Giáo viên **không đổi thứ tự** trong lesson | Bạn ("đi theo set là không thay đổi"); tôi hiểu vẫn bỏ được mục. Nhóm Thư viện của buổi giữ kéo đổi thứ tự |
| GT-14 | Học vụ sửa lesson (thêm, **gỡ**, đổi thứ tự) hoặc sửa nội dung tài nguyên thì **mọi buổi đã thêm đổi theo**, kể cả đã dạy | Bạn |
| GT-15 | Xóa lesson (hoặc Unit, giáo trình): buổi **giữ** tài nguyên và báo cáo, ghi "Lesson không còn"; không chọn mới được; hỏi kèm số buổi | Đồng ý |
| GT-16 | `@lesson` ở tab Thông tin chỉ **lấy Thông tin**, tự cập nhật; không đổi bài của buổi; mọi thể loại buổi; nhiều lesson; danh sách gồm giáo trình của lớp | Đồng ý |
| GT-17 | Nút **Chép vào Lesson Plan**; bản đã chép giữ nguyên, sửa được | Đồng ý |
| GT-18 | Bài của buổi = lesson thêm ở Bài giảng ("Bài của buổi"); chưa thêm là bài app gợi ý ("Theo kế hoạch"); "Mở bài" mở tài nguyên đầu. Tab Thông tin bỏ ô chọn Giáo trình, Unit, "Chọn lesson", "Về lesson theo kế hoạch" | Phác |
| GT-19 | **Bỏ "Đã chiếu / Chưa chiếu"** ở mọi màn | Đồng ý |
| GT-20 | Báo cáo: mỗi lesson một ô **"Đã dạy xong lesson"**, rồi "Chốt buổi"; không tích là dạy dở, buổi sau gợi ý lại | Bạn · Đồng ý |
| GT-21 | Menu Học vụ còn **Thư viện, Giáo trình**; trang Giáo trình có tab **Soạn giáo trình · Đang chạy** (gồm lời báo Vận hành) | Bạn · Đồng ý (Kiểm duyệt nằm trong cụm Thư viện, TV-5) |
| GT-22 | Giữ định mức buổi của Unit, mốc giữa / cuối kỳ, đếm "buổi n/m", cảnh báo sắp hết lesson, gợi ý lesson kế tiếp, dạy dở | Đồng ý ("giữ nguyên") |
| GT-23 | Thêm mục của giáo viên (hoặc Vận hành) vào lesson thì mục **tự chuyển vào Hệ thống**: rời "Của tôi", tác giả không sửa được; hộp thêm báo trước. Đang công khai thì vẫn công khai, nơi đang dùng không bị Vô hiệu | Đồng ý (C11) · Mới (giữ công khai) |
| GT-24 | Chọn một **mục con** vào lesson: cả set chuyển vào Hệ thống (giữ quy tắc cha con cùng chủ), lesson chỉ nhận mục đã chọn | Mới |
| GT-25 | **Vận hành** gán giáo trình cho lớp, như hiện nay | Bạn (C1) |

## 4. Dữ liệu và máy chủ

### 4.1 Thư viện (`sys/0013`)
- Bảng mới theo dòng bài (`origin_id`): `system`; trạng thái trình (`wait`, `back`, `approved`), ghi chú, giờ gửi; lý do, người, giờ từ chối; cờ "đã công khai sau khi duyệt" (để biết khi nào hết Vô hiệu); **dấu nội dung** đã chấp nhận (bản, số gói sửa, tệp / link; không gồm tên, tag) và dấu lúc từ chối.
- Trạng thái trình tách khỏi `status` cũ, vì mục đang công khai vẫn trình được.
- Quyền phải đổi:
  - `mayRead`: chủ mục **mất quyền chủ** khi mục là Hệ thống (nay chủ luôn đọc được); Học vụ đọc được mọi tài nguyên giáo viên, **kể cả đang khóa** (KD-12, 13; trước đây không đọc được nháp riêng).
  - `owns`, "Của tôi", Thùng rác, tag, set: loại mục Hệ thống; Học vụ sửa, xóa được mục Hệ thống.
  - Vận hành được tải tệp, link (`prepareLib`); mục tạo ra **khóa** (nay người không soạn bài tải lên là công khai ngay).
- `libLibrary`: Chung chỉ mục công khai; Hệ thống chỉ cho Học vụ, Quản trị.
- Vô hiệu **tính lúc đọc** từ trạng thái mục, không ghi vào buổi. Áp ở danh sách mục của buổi, mở / chiếu, đọc tệp và quyền đọc nhờ buổi dạy.
- Học vụ sửa được nội dung mục Hệ thống: mở trình soạn và các đường ghi bài app cho Học vụ (nay chỉ giáo viên); sửa bằng "Bản mới", lớp dùng bản cũ đến khi xong (Mới).
- Đường mới: trình, rút, duyệt, trả lại, cho phép sửa, đưa vào Hệ thống, danh sách kiểm duyệt, chấp nhận (gửi kèm mã mục và dấu nội dung đã thấy), từ chối, số chờ.
- Đếm buổi đang dùng (hộp hỏi khi trình, từ chối) phải đi qua mọi trường.
- Thay luồng duyệt cũ (`REVIEW_ON`, `libReview`, `libQueue`, `ChoDuyet.tsx` phần duyệt); phần còn dùng thì giữ.
- Dữ liệu cũ: mọi tài nguyên giáo viên hiện có vào "Tài nguyên mới" lần đầu; chỉ mục đang nằm trong giáo trình thành Hệ thống (GT-23, làm ở đợt C) (Mới).

### 4.2 Giáo trình
- Dạng mới: `{ code, units: [{ id, code, name, quota, lessons: [{ id, code, name, info, items }] }], milestones }`; `items` là danh sách mã dòng bài theo thứ tự.
- Chuyển cũ → mới: `items` = bài chính rồi set; tên lesson = tên bài chính; mục `own` thành mục thường, vào Hệ thống, khóa (Mới).
- **Mã nội bộ của lesson chuyển đổi giữ bằng mã bài chính cũ**, nên lịch, tiến độ, báo cáo (`lesson_ref`, `session_lessons.ref`) không phải chuyển. Lesson mới có mã nội bộ mới. Hai lesson cùng bài chính trong một giáo trình: cái sau cấp mã mới, lịch sử tính cho cái đầu. Tra lesson luôn theo cặp (giáo trình của nhánh, mã).
- Mỗi Level thành một giáo trình (C10). Lớp đang gán giáo trình cũ giữ phần chứa bài kế tiếp; Vận hành gán thêm phần khác khi cần (Mới). Chưa triển khai dữ liệu thật, chỉ có dữ liệu mẫu.
- Tài nguyên của giáo viên đang nằm trong lesson: chuyển vào Hệ thống (GT-23, Mới).
- Gợi ý, đếm unit, tiêu đề buổi: lấy tên lesson và tài nguyên đầu, thay cho "bài chính".
- `GET /curricula` lọc ở máy chủ: giáo viên chỉ nhận giáo trình của lớp mình (nay nhận tất cả); Học vụ, Quản trị tất cả; Vận hành đủ để gán lớp.

### 4.3 Buổi học (`sch/0015`)
- Bảng mới: buổi ↔ lesson (giáo trình, thứ tự, danh sách mục đã bỏ). Tài nguyên **tính lúc đọc** từ lesson (bản duyệt mới nhất), nên Học vụ sửa là buổi đổi theo, không phải ghi vào từng trường.
- Bỏ hết mục của một lesson thì gỡ lesson khỏi buổi.
- Xóa lesson: **chép** tài nguyên thành mục cố định của buổi ở mọi trường **trước**, rồi mới xóa; chạy lại không nhân đôi.
- Quyền đọc nhờ buổi dạy, "Đang dùng ở", số buổi khi khóa / xóa / từ chối phải tính cả tài nguyên đến từ lesson.
- Buổi cũ đã có mục nhóm Giáo trình: giữ nguyên dạng mục cố định (Mới).
- `sessions.info_refs`: lesson lấy bằng `@`.
- `shown` giữ cột, thôi đọc và ghi.

## 5. Chia đợt

Mỗi đợt một lệnh "code" (hoặc gộp), mỗi lần tăng phiên bản, code xong đề xuất ba mức test. **C và D nên cùng một lệnh**: đổi dạng giáo trình mà chưa đổi trang buổi thì phía giáo viên phải viết lớp tương thích rồi bỏ.

| Đợt | Việc | Tệp chính | Quy tắc |
|---|---|---|---|
| **0** | Sửa ca kiểm cũ (đã đồng ý, đang hoãn) | `m11-bai-giang`, `m12-thu-vien-the`, `m12-ui-giao-trinh`, `m12-ui-tran`, `LICH-SU.md` | mục 6 |
| **A** | Bố cục chung, tab, menu, mục Hệ thống, đánh dấu đưa vào, Vận hành tạo nội dung, lỗi "⋯" | `sys/0013`, `library.ts`, `libItems.ts`, `libShare.ts`, `api.ts`, `can.ts`, `KhoBai.tsx`, `LibParts.tsx`, `libActions.ts`, `opsNav.ts`, `accountRoutes.ts` | TV-1…10, KD-1, 7…10 |
| **B** | Trình duyệt, trang Kiểm duyệt, lướt hằng ngày, từ chối, trạng thái Vô hiệu, Học vụ sửa mục Hệ thống, cho phép sửa | máy chủ thư viện, `visibility.ts`, `journey.ts`, `SessionContent.tsx`, trang mới, trình soạn, `ResourceDetail.tsx`, `ChoDuyet.tsx`, `serverLib.ts` | KD-2…6, 11…22, mục 2.1 |
| **C** | Dạng giáo trình mới, chuyển dữ liệu, trang soạn của Học vụ, tự chuyển vào Hệ thống, tab Đang chạy | `curriculumData.ts`, `curricula.ts`, `visibility.ts`, `sessions.ts`, `GiaoTrinh.tsx`, `CurriculumTree.tsx`, `RunningCurricula.tsx`, `demo.ts` | GT-1…8, 21…25 |
| **D** | Menu Giáo trình của giáo viên, trang buổi (Bài giảng, Thông tin, Báo cáo), đồng bộ lesson | `sch/0015`, `journey.ts`, `progressApi.ts`, `progress.ts`, `schedule.ts`, `SessionContent.tsx`, `SessionInfo.tsx`, `SessionReport.tsx`, `CurriculumPickBox.tsx`, `ClassBrief.tsx` | GT-9…20 |

B cần A. C cần A (Hệ thống) và B (mục đã chấp nhận). D cần C. Làm lần lượt: **0, A, B, C + D**.

### Nghiệm thu (viết ca kiểm cùng đợt)
- **A:** bốn loại tài khoản và tài khoản kiêm vai thấy đúng menu, tab; giáo viên, Vận hành gọi đường Hệ thống bị chặn; mục Vận hành tạo là khóa; công khai mục Hệ thống thì hiện ở Chung đúng loại; ở 1280 ba nút cùng hàng.
- **B:** bấm trình thì mục ẩn ngay và buổi đang dùng hiện Vô hiệu, gọi thẳng máy chủ cũng không mở được; từng dòng của bảng 2.1 đúng; duyệt thì cả set rời "Của tôi"; trả lại có ghi chú, gửi lại được; chấp nhận tất cả rồi hết mục; mục mới và mục đổi nội dung hiện lại, đổi tên thì không; mục tải lên sau khi mở trang không bị chấp nhận; từ chối thiếu lý do bị chặn, tác giả không mở khóa được khi chưa sửa; Học vụ sửa được bài app Hệ thống; cho phép sửa bị chặn khi mục còn ở lesson.
- **C:** chuyển dữ liệu chạy hai lần cho cùng kết quả; lịch và tiến độ cũ giữ đúng lesson; mã trùng bị báo; tạo lesson trống; thêm mục cha lấy cả mục con; không chọn được mục chưa chấp nhận hay mục đang khóa của giáo viên; thêm xong thì mục rời "Của tôi" của tác giả.
- **D:** giáo viên lớp A không nhận được giáo trình chỉ của lớp B, kể cả gọi thẳng máy chủ; dạy thay hết hạn thì mất; thêm, bỏ, thêm lại; Học vụ thêm / gỡ tài nguyên thì buổi cũ đổi; xóa lesson buổi vẫn giữ; `@` không đổi bài của buổi; hai lesson hai ô tích.

## 6. Test cũ phải sửa
- Đợt 0: `server/test/m11-bai-giang.test.ts` (đổi chờ 403 thành 200 và không thấy bài người khác); `e2e/m12-thu-vien-the.spec.ts` KB1b.2 (chờ thẻ tải xong); hai ca Giáo trình bị bỏ qua phải tự tạo giáo trình rồi dọn; sửa câu "vẫn bỏ qua khi đã nạp dữ liệu mẫu" trong `LICH-SU.md` (thực ra mới nạp `/dev/seed`, chưa nạp dữ liệu mẫu).
- A, B: `e2e/m12-thu-vien*`, `m12-ui-thu-vien`, `m12-ui-quan-ly`, ca màn Duyệt bài đang bỏ qua, `opsNav`, `accountRoutes`, kiểm máy chủ phần thư viện và quyền.
- C, D: `curriculumData`, `schedule`, `progress` (đơn vị); `m12-giao-trinh`, `m12-ui-giao-trinh`, `m12-ui-tran`, `m12-hanh-trinh`, `m12-vao-buoi`, `m12-ui-chuan-bi`, `m12-ui-day`, `m12-ui-sau-buoi`, `m12-van-hanh`; kiểm máy chủ phần giáo trình, buổi.
- Trước khi đẩy git: mức 3.

## 7. Mặc định tôi tự chọn (Mới)
1. Kiêm nhiều vai: một cụm Thư viện, đủ mục con theo mọi vai, đặt ở nhóm Học vụ nếu có, không thì Giảng dạy, không thì Vận hành.
2. Học vụ đăng nhập vào **Giáo trình › Đang chạy**; địa chỉ cũ `#/cho-duyet` chuyển về đó.
3. Danh sách kiểm duyệt không gồm tệp của lớp, link dán riêng cho một buổi, sản phẩm học sinh, Thùng rác, và mục của người kiêm Học vụ. Mục của Học vụ coi như đã chấp nhận.
4. Từ chối chỉ ở phần 2; phần 1 dùng Trả lại. Học vụ **Bỏ từ chối** được (mục vẫn khóa).
5. Vận hành không có nút "Trình duyệt".
6. Lesson mới bắt buộc có mã và tên.
7. Kết quả Trả lại, Từ chối, Vô hiệu hiện trên thẻ và trong buổi; chưa thêm vào Việc tồn hay thông báo.

## 8. Đề nghị sửa đặc tả (chờ duyệt; không tự sửa `SPEC.md`)
- §11.3: chia sẻ bằng khóa; trình duyệt tùy chọn; tài nguyên Hệ thống; kiểm duyệt hằng ngày; trạng thái Vô hiệu; Học vụ đọc mọi tài nguyên giáo viên, sửa mục Hệ thống.
- §11.5: bỏ Level, bài chính, set riêng, tải lên / gắn link; lesson mới; buổi đi theo lesson.
- §11.6: tab Hệ thống · Chung · Của tôi · Kiểm duyệt.
- §15: việc của Học vụ; Vận hành có Thư viện (người gán giáo trình vẫn là Vận hành).
- §16.0, §16.1: bỏ đã chiếu / chưa chiếu và tick từng tài nguyên; không đổi thứ tự nhóm Giáo trình; `@lesson`; ô "Đã dạy xong lesson" theo từng lesson.
- `KIEN-TRUC.md` 12.4, 12.8: bảng quyền, dạng dữ liệu.

Thay phần "Tạm bỏ duyệt" ở `KE-HOACH-THU-VIEN.md` mục 3, "Học vụ tải lên chia sẻ ngay" và "Kho giáo trình giữ nguyên" ở mục 5.

## 9. Không làm lần này
AI kiểm duyệt; báo cáo gửi phụ huynh, kết quả quiz (mốc 14, 15); ô đặt tag lúc tải lên.
