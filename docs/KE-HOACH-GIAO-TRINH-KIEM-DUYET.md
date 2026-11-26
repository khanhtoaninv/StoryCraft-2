# Kế hoạch: Giáo trình, Thư viện và Kiểm duyệt

Tổng hợp trao đổi ngày 26/11/2026. **Chưa duyệt, chưa code.** So với app `0.12.51`.

Bản phác (dữ liệu giả): [Giáo trình](https://claude.ai/artifact/HCJcRciPxk5WE7stXeSEDr), [Thư viện và Kiểm duyệt](https://claude.ai/artifact/9chZvT34UF6X8SDURA4YM8). Khi bản phác khác tài liệu này thì tài liệu này đúng.

**Nguồn của từng quy tắc** (cột "Nguồn"):
- **Bạn**: lời bạn nói.
- **Đồng ý**: đề xuất của tôi, bạn trả lời đồng ý.
- **Phác**: đề xuất của tôi đã vẽ hoặc nêu, bạn chưa trả lời riêng (câu "ok rồi" ngày 26/11 là chung). Sai thì sửa.
- **Mới**: tôi chọn khi lập kế hoạch, chưa trao đổi.

## 0. Cần bạn chốt trước khi code

| # | Vấn đề | Đề xuất | Đợt |
|---|---|---|---|
| C1 | **Ai gán giáo trình cho lớp?** Bạn nói "Học vụ gán giáo trình cho lớp"; app và đặc tả đang là **Vận hành**. Tôi đã nêu, bạn chưa trả lời | Giữ Vận hành. Muốn chuyển sang Học vụ thì thêm một màn gán ở đợt D | D |
| C2 | **Từ chối** một tài nguyên đang nằm trong lesson. Chỉ gỡ khỏi buổi thì lesson đưa nó vào lại | Khóa, gỡ khỏi **mọi lesson và mọi buổi**, kể cả buổi đã dạy; hộp hỏi nêu số lesson, số buổi. Không hoàn tác việc gỡ | B |
| C3 | **Bài app đã vào Hệ thống cần sửa.** Học vụ không có trình soạn, tác giả không còn giữ bài | Học vụ bấm **Trả về tác giả**: mục về "Của tôi", sửa, trình lại. Lesson vẫn trỏ đúng mục; trong lúc sửa và chờ duyệt lại, lớp dùng bản đã duyệt trước | B |
| C4 | Duyệt một mục **đang công khai** mà không tick "Công khai ngay" (bản phác đang làm mục bị ẩn) | Giữ trạng thái đang có: mục đang công khai thì ô tick sẵn | B |
| C5 | Mục **đang chờ duyệt**, giáo viên sửa được không? | Không; "Rút lại" rồi sửa | B |
| C6 | **Mục con** của set trình duyệt riêng được không? (Quy tắc set: cha con cùng chủ) | Không; chỉ trình ở mục cha, cả set đi theo | B |
| C7 | **Học vụ tự tạo** nội dung: khóa hay chia sẻ ngay? (Nay: chia sẻ ngay. Bản phác: khóa) | Khóa; Học vụ bấm Công khai khi muốn | A |
| C8 | **Vận hành** có Của tôi: tự mở khóa chia sẻ được không, có phải qua lướt không? Bạn nói lướt "tài nguyên do giáo viên tạo" | Tự mở khóa được, không vào danh sách lướt | A |
| C9 | **"+ Nội dung" của lesson** lấy từ đâu? | Ba tab Hệ thống, Chung, Của tôi của Học vụ. Không lấy mục đang khóa của giáo viên (nay lấy được và tự thành "Theo giáo trình"); mục đã có trong lesson giữ nguyên | C |
| C10 | **Giáo trình nhiều Level** đang có | Mỗi Level thành một giáo trình; lớp được gán phần chứa bài kế tiếp, phần khác gán thêm khi cần. Tôi hiểu chưa triển khai dữ liệu thật (chỉ dữ liệu mẫu) | C |

Trả lời "đồng ý cả" thì mọi đề xuất trên, các quy tắc ghi **Phác** hoặc **Mới** và mục 7 được tính là đã duyệt.

## 1. Thư viện

| Mã | Quy tắc | Nguồn |
|---|---|---|
| TV-1 | Trang Thư viện của **Giáo viên là chuẩn** cho mọi tài khoản: tab · ô tìm · + Tạo mới; chip loại · sắp xếp · lưới / hàng; thẻ giống nhau. Không có quyền thì ẩn nút, phần khác giữ vị trí | Bạn |
| TV-2 | Chỉ **Học vụ và Quản trị** có mục **Hệ thống** | Bạn |
| TV-3 | Tab: Giáo viên, Vận hành: **Chung · Của tôi**. Học vụ, Quản trị: **Hệ thống · Chung · Của tôi · Kiểm duyệt** | Phác |
| TV-4 | "Chung" (tên mới của tab "Hệ thống" hiện nay) gồm mục đang công khai. Mục chỉ "Theo giáo trình" không hiện ở Chung, xem trong Giáo trình | Phác (tên) · Mới (phạm vi) |
| TV-5 | Menu: mọi tài khoản **Thư viện › Của tôi**; Học vụ, Quản trị: Thư viện › Hệ thống, Của tôi, Kiểm duyệt (kèm số chờ) | Bạn · Phác |
| TV-6 | Vận hành có menu Thư viện, tab Của tôi, tạo Audio, Hình ảnh, Video, PDF, Link, HTML (không Bài app, Storyline) | Phác |
| TV-7 | Nút theo quyền: "Dùng cho buổi" chỉ người dạy; Bài app, Storyline chỉ giáo viên tạo | Phác |
| TV-8 | Ba nút của thẻ cùng một hàng ở 1280 (nay "⋯" rớt dòng) | Phác |
| TV-9 | Tìm theo tên, #tag, **tác giả** | Phác |
| TV-10 | Bộ chọn tài nguyên (buổi học, lesson) dùng cùng tên tab: Chung, Của tôi; Học vụ thêm Hệ thống | Mới |

## 2. Trình duyệt, Hệ thống, Kiểm duyệt

| Mã | Quy tắc | Nguồn |
|---|---|---|
| KD-1 | Giáo viên mở khóa là chia sẻ ngay (giữ như nay) | Đồng ý |
| KD-2 | Nút **Trình duyệt** (trong "⋯") cho bài giáo viên chọn gửi, ví dụ theo yêu cầu của Học vụ; bài khác không cần. Có "Rút lại" khi đang chờ | Bạn (nút) · Phác (rút lại) |
| KD-3 | Hộp "Trình duyệt" ghi rõ: được duyệt thì mục rời "Của tôi" | Phác |
| KD-4 | Kiểm duyệt phần 1 **Bài trình duyệt**: Duyệt (ô "Công khai ngay"), Xem, **Trả lại** kèm ghi chú bắt buộc. Trả lại: mục ở lại "Của tôi", giáo viên thấy ghi chú, sửa, gửi lại | Bạn (duyệt) · Phác |
| KD-5 | Được duyệt: mục **rời "Của tôi"** của người tạo, thành **tài nguyên Hệ thống**, vẫn ghi tên tác giả | Bạn · Đồng ý |
| KD-6 | Duyệt mục cha thì cả set chuyển theo | Phác |
| KD-7 | Học vụ tự tạo nội dung được **đánh dấu đưa vào Hệ thống** (ô khi tạo, hoặc "⋯" sau đó) | Bạn |
| KD-8 | Học vụ đổi quyền công khai của mục Hệ thống bất cứ lúc nào; công khai thì hiện ở Chung, đúng loại (Bài app, Storyline, Audio…) | Bạn |
| KD-9 | Mục Hệ thống chỉ Học vụ, Quản trị đổi tên, gắn tag, quản set, đổi quyền, xóa | Phác |
| KD-10 | Mục Hệ thống đang khóa mà nằm trong giáo trình: lớp được gán vẫn thấy | Phác |
| KD-11 | Buổi **đã thêm** mục trước khi duyệt vẫn mở được. Tác giả thêm vào buổi mới khi mục công khai hoặc có trong giáo trình của lớp | Phác |
| KD-12 | Phần 2 **Tài nguyên mới**: mọi tài nguyên giáo viên tạo chưa lướt; mặc định đạt (dùng được ngay), chỉ **Từ chối** khi có vấn đề; hiện tên tác giả | Bạn |
| KD-13 | Gồm cả mục đang khóa | Phác |
| KD-14 | **Chấp nhận tất cả**: mục dồn đến hôm nay được tính đã xem; hôm sau chỉ còn mục mới. Không chuyển mục sang Hệ thống | Bạn · Đồng ý |
| KD-15 | Chỉ tính mục có lúc mở trang và đang hiện sau khi lọc | Phác |
| KD-16 | Mục đã chấp nhận mà **đổi nội dung** thì hiện lại; đổi tên, tag thì không | Phác |
| KD-17 | Bài đã duyệt ở phần 1 và bài đang chờ không nằm ở phần 2 | Phác |
| KD-18 | Từ chối: lý do bắt buộc; mục khóa; giáo viên thấy lý do, chỉ mở khóa lại sau khi sửa nội dung; gỡ theo C2. Storyline không sửa được thì tải thành mục mới | Phác (xem C2) |
| KD-19 | Lọc theo tác giả | Phác |
| KD-20 | AI đánh dấu mục nghi ngờ: **để sau**, không code lần này | Bạn |

## 3. Giáo trình

| Mã | Quy tắc | Nguồn |
|---|---|---|
| GT-1 | Giáo trình › **Unit** › **Lesson**; bỏ Level; mỗi cuốn (ví dụ `OW-1`) độc lập | Bạn · Đồng ý |
| GT-2 | Học vụ **tự nhập mã**; trùng thì báo; đổi thứ tự không đổi mã. Unit cũng có mã (`OW-1-1`) | Bạn · Phác (mã Unit) |
| GT-3 | Cây hiển thị theo mã, kèm tên; tìm theo mã hoặc tên | Bạn · Phác |
| GT-4 | Lesson có mã, tên riêng; tạo được khi chưa có tài nguyên; bỏ "bài chính" | Đồng ý |
| GT-5 | Lesson gồm **Thông tin** (mục tiêu, nội dung, hoạt động) và **Bài giảng** | Bạn |
| GT-6 | Học vụ **+ Nội dung** lấy từ Thư viện; chọn mục cha lấy cả mục con. Bỏ "Tải lên", "Gắn link", "Set riêng" trong giáo trình | Bạn · Đồng ý |
| GT-7 | Tài nguyên đầu tiên trên cùng, các mục sau **thụt một cấp**; Học vụ đổi thứ tự được, mục lên đầu thành mục trên cùng | Bạn · Phác (đổi thứ tự) |
| GT-8 | Lesson không hiện trong Thư viện; **không có Khóa / Mở**; khóa ở Thư viện không ảnh hưởng quyền xem qua giáo trình (trừ mục bị từ chối, KD-18) | Bạn · Đồng ý |
| GT-9 | Ai dạy lớp (chủ nhiệm, dạy thay theo hạn hiện có: đóng 3 ngày sau buổi dạy thay cuối) thấy **toàn bộ** unit, lesson của giáo trình gán cho lớp | Bạn |
| GT-10 | Giáo viên có menu **Giáo trình** ngang Thư viện, chỉ xem: giáo trình của mọi lớp mình dạy, mỗi cuốn một lần, kèm tên lớp; mở Thông tin, "Xem" / "Dạy" tài nguyên. Không thấy giáo trình khác | Bạn · Đồng ý |
| GT-11 | Soạn buổi: "+ Nội dung" mục Giáo trình chỉ hiện giáo trình **của lớp đó**; giáo viên tự bấm; một buổi lấy lesson từ nhiều giáo trình. Hộp chọn: chuyển giáo trình, tìm mã / tên, nhãn Gợi ý, Đã dạy xong, Dạy dở, mở xem tài nguyên | Bạn |
| GT-12 | Thêm lesson là thêm **toàn bộ** tài nguyên. **Bỏ** được từng mục (chỉ buổi đó); thêm lại lesson thì lấy lại mục đã bỏ | Đồng ý · Phác (lấy lại) |
| GT-13 | Giáo viên **không đổi thứ tự** trong lesson | Bạn ("đi theo set là không thay đổi"); tôi hiểu vẫn bỏ được mục. Nhóm Thư viện của buổi giữ kéo đổi thứ tự |
| GT-14 | Học vụ sửa lesson thì **mọi buổi đã thêm đổi theo**, kể cả đã dạy | Bạn |
| GT-15 | Xóa lesson (hoặc Unit, giáo trình): buổi **giữ** tài nguyên và báo cáo, ghi "Lesson không còn"; không chọn mới được; hỏi kèm số buổi | Đồng ý |
| GT-16 | `@lesson` ở tab Thông tin chỉ **lấy Thông tin**, tự cập nhật; không đổi bài của buổi; mọi thể loại buổi; nhiều lesson; danh sách gồm giáo trình của lớp | Đồng ý |
| GT-17 | Nút **Chép vào Lesson Plan**; bản đã chép giữ nguyên, sửa được | Đồng ý |
| GT-18 | Bài của buổi = lesson thêm ở Bài giảng ("Bài của buổi"); chưa thêm là bài app gợi ý ("Theo kế hoạch"); "Mở bài" mở tài nguyên đầu. Tab Thông tin bỏ ô chọn Giáo trình, Unit, "Chọn lesson", "Về lesson theo kế hoạch" | Phác |
| GT-19 | **Bỏ "Đã chiếu / Chưa chiếu"** ở mọi màn | Đồng ý |
| GT-20 | Báo cáo: mỗi lesson một ô **"Đã dạy xong lesson"**, rồi "Chốt buổi"; không tích là dạy dở, buổi sau gợi ý lại | Bạn · Đồng ý |
| GT-21 | Menu Học vụ còn **Thư viện, Giáo trình**; trang Giáo trình có tab **Soạn giáo trình · Đang chạy** (gồm lời báo Vận hành) | Bạn · Đồng ý (Kiểm duyệt nằm trong cụm Thư viện, TV-5) |
| GT-22 | Giữ định mức buổi của Unit, mốc giữa / cuối kỳ, đếm "buổi n/m", cảnh báo sắp hết lesson, gợi ý lesson kế tiếp, dạy dở | Đồng ý ("giữ nguyên") |

## 4. Dữ liệu và máy chủ

### 4.1 Thư viện (`sys/0013`)
- Bảng mới theo dòng bài (`origin_id`): `system`; trạng thái trình (`wait`, `back`, `approved`), ghi chú, giờ gửi; lý do, người, giờ từ chối; **dấu nội dung** đã chấp nhận (bản, số gói sửa, tệp / link; không gồm tên, tag) và dấu lúc từ chối.
- Trạng thái trình tách khỏi `status` cũ, vì mục đang công khai vẫn trình được.
- Quyền phải đổi:
  - `mayRead`: chủ mục **mất quyền chủ** khi mục là Hệ thống (nay chủ luôn đọc được); Học vụ đọc được mọi tài nguyên giáo viên, **kể cả đang khóa** (KD-12, 13; trước đây không đọc được nháp riêng).
  - `owns`, "Của tôi", Thùng rác, tag, set: loại mục Hệ thống; Học vụ sửa, xóa được mục Hệ thống.
  - Vận hành được tải tệp, link (`prepareLib`); mục tạo ra **khóa** (nay người không soạn bài tải lên là công khai ngay).
- `libLibrary`: Chung chỉ mục công khai; Hệ thống chỉ cho Học vụ, Quản trị.
- Đường mới: trình, rút, duyệt, trả lại, trả về tác giả, đưa vào Hệ thống, danh sách kiểm duyệt, chấp nhận (gửi kèm mã mục và dấu nội dung đã thấy), từ chối, số chờ.
- Từ chối và đếm buổi phải đi qua mọi trường.
- Thay luồng duyệt cũ (`REVIEW_ON`, `libReview`, `libQueue`, `ChoDuyet.tsx` phần duyệt); phần còn dùng thì giữ.
- Dữ liệu cũ: mọi tài nguyên giáo viên hiện có vào "Tài nguyên mới" lần đầu; không mục nào tự thành Hệ thống.

### 4.2 Giáo trình
- Dạng mới: `{ code, units: [{ id, code, name, quota, lessons: [{ id, code, name, info, items }] }], milestones }`; `items` là danh sách mã dòng bài theo thứ tự.
- Chuyển cũ → mới: `items` = bài chính rồi set; tên lesson = tên bài chính; mục `own` thành mục thường, vào Hệ thống, khóa (Mới).
- **Mã nội bộ của lesson chuyển đổi giữ bằng mã bài chính cũ**, nên lịch, tiến độ, báo cáo (`lesson_ref`, `session_lessons.ref`) không phải chuyển. Lesson mới có mã nội bộ mới. Hai lesson cùng bài chính trong một giáo trình: cái sau cấp mã mới, lịch sử tính cho cái đầu. Tra lesson luôn theo cặp (giáo trình của nhánh, mã).
- Tách Level theo C10.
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
| **B** | Trình duyệt, trang Kiểm duyệt, lướt hằng ngày, từ chối, trả về tác giả | máy chủ thư viện, trang mới, `ResourceDetail.tsx`, `ChoDuyet.tsx`, `serverLib.ts` | KD-2…6, 11…19 |
| **C** | Dạng giáo trình mới, chuyển dữ liệu, trang soạn của Học vụ, tab Đang chạy | `curriculumData.ts`, `curricula.ts`, `visibility.ts`, `sessions.ts`, `GiaoTrinh.tsx`, `CurriculumTree.tsx`, `RunningCurricula.tsx`, `demo.ts` | GT-1…8, 21, 22 |
| **D** | Menu Giáo trình của giáo viên, trang buổi (Bài giảng, Thông tin, Báo cáo), đồng bộ lesson | `sch/0015`, `journey.ts`, `progressApi.ts`, `progress.ts`, `schedule.ts`, `SessionContent.tsx`, `SessionInfo.tsx`, `SessionReport.tsx`, `CurriculumPickBox.tsx`, `ClassBrief.tsx` | GT-9…20 |

B cần A. D cần C. A–B và C–D độc lập về tính năng nhưng cùng sửa quyền thư viện, nên làm lần lượt: **0, A, B, C + D**.

### Nghiệm thu (viết ca kiểm cùng đợt)
- **A:** bốn loại tài khoản và tài khoản kiêm vai thấy đúng menu, tab; giáo viên, Vận hành gọi đường Hệ thống bị chặn; mục Vận hành tạo là khóa; công khai mục Hệ thống thì hiện ở Chung đúng loại; ở 1280 ba nút cùng hàng.
- **B:** trình → chờ → duyệt (cả set rời "Của tôi", tác giả không sửa được); trả lại có ghi chú, gửi lại được; chấp nhận tất cả rồi hết mục; mục mới và mục đổi nội dung hiện lại, đổi tên thì không; mục tải lên sau khi mở trang không bị chấp nhận; từ chối thiếu lý do bị chặn, có lý do thì gỡ đúng nơi (C2) và giáo viên không mở khóa được.
- **C:** chuyển dữ liệu chạy hai lần cho cùng kết quả; lịch và tiến độ cũ giữ đúng lesson; mã trùng bị báo; tạo lesson trống; thêm mục cha lấy cả mục con.
- **D:** giáo viên lớp A không nhận được giáo trình chỉ của lớp B, kể cả gọi thẳng máy chủ; dạy thay hết hạn thì mất; thêm, bỏ, thêm lại; Học vụ thêm / gỡ tài nguyên thì buổi cũ đổi; xóa lesson buổi vẫn giữ; `@` không đổi bài của buổi; hai lesson hai ô tích.

## 6. Test cũ phải sửa
- Đợt 0: `server/test/m11-bai-giang.test.ts` (đổi chờ 403 thành 200 và không thấy bài người khác); `e2e/m12-thu-vien-the.spec.ts` KB1b.2 (chờ thẻ tải xong); hai ca Giáo trình bị bỏ qua phải tự tạo giáo trình rồi dọn; sửa câu "vẫn bỏ qua khi đã nạp dữ liệu mẫu" trong `LICH-SU.md` (thực ra mới nạp `/dev/seed`, chưa nạp dữ liệu mẫu).
- A, B: `e2e/m12-thu-vien*`, `m12-ui-thu-vien`, `m12-ui-quan-ly`, ca màn Duyệt bài đang bỏ qua, `opsNav`, `accountRoutes`, kiểm máy chủ phần thư viện và quyền.
- C, D: `curriculumData`, `schedule`, `progress` (đơn vị); `m12-giao-trinh`, `m12-ui-giao-trinh`, `m12-ui-tran`, `m12-hanh-trinh`, `m12-vao-buoi`, `m12-ui-chuan-bi`, `m12-ui-day`, `m12-ui-sau-buoi`, `m12-van-hanh`; kiểm máy chủ phần giáo trình, buổi.
- Trước khi đẩy git: mức 3.

## 7. Mặc định tôi tự chọn (Mới)
1. Kiêm nhiều vai: một cụm Thư viện, đủ mục con theo mọi vai, đặt ở nhóm Học vụ nếu có, không thì Giảng dạy, không thì Vận hành.
2. Học vụ đăng nhập vào **Giáo trình › Đang chạy**; địa chỉ cũ `#/cho-duyet` chuyển về đó.
3. "Tài nguyên giáo viên tạo" không gồm tệp của lớp, link dán riêng cho một buổi, sản phẩm học sinh, Thùng rác. Người kiêm Học vụ và giáo viên: mục của họ không vào danh sách lướt.
4. Từ chối chỉ ở phần 2; phần 1 dùng Trả lại. Học vụ **Bỏ từ chối** được (mục vẫn khóa; những chỗ đã gỡ không tự trở lại).
5. Mục đã vào Hệ thống chỉ rời bằng "Trả về tác giả" (C3).
6. Lesson mới bắt buộc có mã và tên.
7. Kết quả Trả lại, Từ chối hiện trên thẻ ở "Của tôi"; chưa thêm vào Việc tồn hay thông báo.

## 8. Đề nghị sửa đặc tả (chờ duyệt; không tự sửa `SPEC.md`)
- §11.3: chia sẻ bằng khóa; trình duyệt tùy chọn; tài nguyên Hệ thống; kiểm duyệt hằng ngày; Học vụ đọc mọi tài nguyên giáo viên.
- §11.5: bỏ Level, bài chính, set riêng, tải lên / gắn link; lesson mới; buổi đi theo lesson.
- §11.6: tab Hệ thống · Chung · Của tôi · Kiểm duyệt.
- §15: việc của Học vụ (và người gán giáo trình theo C1); Vận hành có Thư viện.
- §16.0, §16.1: bỏ đã chiếu / chưa chiếu và tick từng tài nguyên; không đổi thứ tự nhóm Giáo trình; `@lesson`; ô "Đã dạy xong lesson" theo từng lesson.
- `KIEN-TRUC.md` 12.4, 12.8: bảng quyền, dạng dữ liệu.

Thay phần "Tạm bỏ duyệt" ở `KE-HOACH-THU-VIEN.md` mục 3, "Học vụ tải lên chia sẻ ngay" (nếu C7 được duyệt) và "Kho giáo trình giữ nguyên" ở mục 5.

## 9. Không làm lần này
AI kiểm duyệt; báo cáo gửi phụ huynh, kết quả quiz (mốc 14, 15); ô đặt tag lúc tải lên.
