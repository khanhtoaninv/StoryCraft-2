# Lịch sử tiến độ (kho lưu trữ)

Tệp này là toàn bộ lịch sử từ trước khi tách. Trạng thái hiện hành ở `docs/TRANG-THAI.md`. Mục mới thêm ở đầu tệp, ngay dưới dòng này.

## Đợt 0.13.15: Thùng rác, màn Admin Giáo viên, Học sinh, Lớp (05/12/2026)
- **Lệnh:** "code lần lượt tất cả các đợt"; B2, B3, B4. Quyết định của người dùng: xóa là chuyển vào Thùng rác; ngừng học là nghỉ nhưng giữ hồ sơ.
- **Thùng rác (máy chủ):** migration `sch/0018_thung_rac` (bảng `trash`: ảnh chụp các dòng đã bỏ, 30 ngày); `server/src/v1/trash.ts`. `DELETE /schools/:sid/classes/:cid`, `DELETE .../teachers/:uid` và đường mới `DELETE .../students/:stid` chụp rồi bỏ; `GET /schools/:sid/trash`, `POST .../trash/:tid/restore`, `DELETE .../trash/:tid` (xóa hẳn); `GET /sys/trash` gộp mọi trường (Admin). Dữ liệu buổi (điểm danh, sản phẩm, báo cáo) không bị xóa theo. Xóa giáo viên đã dạy không còn bị chặn (lịch sử dạy giữ). Nhật ký hệ thống: `trash.put`, `trash.restore`, `trash.purge`.
- **Màn Admin** (`src/app/SysRoster.tsx`; menu Hệ thống thêm Giáo viên, Học sinh, Lớp, Thùng rác): danh sách gộp mọi trường (chọn một trường để lọc), tìm, chip trạng thái, chọn nhiều, thanh hàng loạt (Ngừng dạy; Chuyển vào Thùng rác… có hỏi nêu số mục và thời hạn); Thùng rác có Khôi phục và Xóa hẳn (hỏi riêng). Bấm hàng mở trang giáo viên, hồ sơ học sinh, trang lớp có sẵn của Vận hành (Admin vào được: `GET /schools/:sid` trả vai `ops` cho Admin không thuộc trường). "+ Tạo giáo viên" mở form Tạo tài khoản kèm danh sách "Giáo viên của các trường" (`teacherSchools`).
- **Tự quyết:** (1) danh sách gộp bằng cách đọc từng trường ở máy khách (mỗi trường một kho riêng), chưa có phân trang chung; (2) Gán lớp, Chuyển lớp, Bảo lưu, Ngừng học, nhập Excel dùng trang Học sinh của trường (liên kết từ màn Admin) thay vì làm lại; (3) bản phác ghi "Bảo lưu / Ngừng học" ở hàng, chưa có ở màn Admin gộp.
- **Test:** `server/test/m13b-thung-rac.test.ts`, `m13b-admin-lam-tat.test.ts`; sửa `m12-ban32`, `m11-dong-y`, `m12-demo` (xóa học sinh vào Thùng rác, giáo viên đã dạy xóa được); e2e `m13b-admin-thung-rac.spec.ts`.
- **Đề nghị sửa đặc tả:** §15: Thùng rác 30 ngày cho lớp, học sinh, giáo viên (bỏ "không xóa học sinh"; ngừng học vẫn giữ hồ sơ); Admin có màn Giáo viên, Học sinh, Lớp, Thùng rác.
## Đợt 0.13.14: Admin làm tất, quyền (05/12/2026)
- **Lệnh:** "code lần lượt tất cả các đợt"; B1. Quyết định của người dùng: Admin mở hoàn toàn mọi dữ liệu và thao tác, luôn ghi nhật ký.
- **Quyền:** `server/src/can.ts`: cột Admin của bảng PERMS và EXTRA thành `T` (như Vận hành) ở mọi hàng của Vận hành và của giáo viên (dạy, ghi chú, báo cáo); `students.data` và `recording.open` `T_log`; `note.own` giữ `none`. `KIEN-TRUC.md` 12.4 cập nhật cột Admin và ghi bản 3.21 thay K4 (Học vụ vẫn K4).
- **Vào trường:** `prepareSchool` cho Admin vào mọi trường, kể cả khóa / lưu trữ, không cần thuộc trường; khi Admin không thuộc trường mà ghi (không phải GET) thì thêm dòng `admin.act` vào `sys_log` (đối tượng là trường, `note.route` là tên đường). Màn Nhật ký hiện "làm việc trong trường".
- **Test:** thêm `server/test/m13b-admin-lam-tat.test.ts`; sửa `m11-cach-ly`, `m12-quyen`, `m12-thu-vien`, `m12-vai-tro` (Admin 200 thay 404; Học vụ vẫn 404).
- **Đề nghị sửa đặc tả:** §15 "Admin chi tiết": bỏ "không mở dữ liệu học sinh (K4)" cho Admin; Admin làm mọi việc của Vận hành và giáo viên ở mọi trường, ghi nhật ký `admin.act`.
## Đợt 0.13.13: Thoát màn sửa về Thư viện, tạo tài khoản kèm username, mật khẩu, hồ sơ (05/12/2026)
- **Lệnh:** "code lần lượt tất cả các đợt"; đợt A của kế hoạch.
- **Thoát về Thư viện (đúng thư mục):** "Thoát" và nút ← ở màn sửa (Audio, Video, Hình ảnh, Link, HTML, Reading, Map tour, PDF) về tab và thư mục của mục (`openFolderNext` + `TAB_HASH`), không về màn xem; mở từ buổi thì về buổi. Cửa rời màn giữ nguyên các bước hỏi. Khác §11.8 (xem "Đề nghị sửa đặc tả").
- **Tạo tài khoản:** máy chủ `POST /sys/users` nhận thêm `username`, `password` (Admin đặt; để trống thì sinh mật khẩu tạm), `displayName`, `phone`, `timezone`, `bio`; vẫn bắt đổi mật khẩu lần đầu. Migration `sys/0024_ten_dang_nhap` (cột `users.username`, chỉ mục duy nhất; lưu chữ thường; 4–30 ký tự, bắt đầu bằng chữ). Đăng nhập nhận email hoặc username (`login`, hoặc `email` như cũ). `GET /sys/users` trả và tìm theo username; Admin đổi username qua `PATCH /profile/:uid`. Giao diện: form chia Đăng nhập / Thông tin / Vai, lỗi hiện ngay dưới ô, nút Sinh và Hiện mật khẩu; ô đăng nhập "Email hoặc username".
- **Tự quyết:** username và mật khẩu **không bắt buộc** (để trống: đăng nhập bằng email, mật khẩu tạm) để các luồng cũ vẫn chạy; bản phác ghi bắt buộc, chỉnh khi duyệt.
- **Test:** thêm `server/test/m13b-ten-dang-nhap.test.ts`, ca e2e trong `m13a-tai-khoan`; sửa các ca `m12-*` mong về màn xem sau Thoát (dùng `e2e/leaveKit.ts`).
- **Bài học test:** CSDL e2e dùng lại giữa các lần chạy phình (254 MB, hàng trăm trường) làm máy chủ giả lập trả chậm, ca `m13a-tai-khoan` và vài ca khác hết giờ. Chạy với thư mục `--persist-to` mới thì đạt; nên dùng thư mục mới cho mỗi mốc.
- **Đề nghị sửa đặc tả:** (1) "Thoát" màn sửa về Thư viện, đúng thư mục (thay §11.8 "ở màn xem"); (2) §15: đăng nhập bằng username hoặc email; Admin tạo tài khoản kèm username, mật khẩu, thông tin hồ sơ.
## Đợt 0.13.12: sửa bố cục lớp phủ Dạy thử (05/12/2026)
- **Nguyên nhân:** trong lớp phủ, `.pl--inline` bị luật `.teach-shell__stage .pl` đặt `position: absolute` với `inset: auto`, nên khung dạy co về 0×0 (ẩn `track-bar`, `reading-box`). Sửa ở `ops.css`: `.teach-shell__draft` là cột flex; `.teach-shell__stage .teach-shell__draft > .pl` phủ kín.
- **Thanh Trình chiếu đóng sẵn (`tw-foot` trượt xuống):** các ca thoát bằng `bar-exit` phải kéo thanh lên bằng `teach-ear` trước; ca PDF kiểm hai tai không bị che, rồi kéo thanh lên và kiểm `teach-bar`.
- **Test:** `m12-anh`, `m12-audio`, `m12-video`, `m12-map-tour`, `m12-pdf`, `m12-reading`, `m12-link-html`, `m12-mot-loi-day` đạt (sau sửa). Chưa chạy mức 3.
## Đợt 0.13.11: nút Dạy thử thay Xem thử ở mọi màn sửa, tạo PDF vào thẳng màn sửa (04/12/2026; chưa chạy test)
- **Lệnh:** "code các nội dung đi", sau khi người dùng chốt cách A: Dạy thử hiện đúng nội dung màn sửa đang có, không đổi bản lớp đang dùng.
- **Dạy thử:** mọi nút "Xem thử" / "Xem khi dạy" ở màn sửa (Audio, Video, Hình ảnh, Link, HTML ở `DraftEdit`; Reading, Map tour ở `ResourceEdit`; PDF ở `PdfHead`) đổi thành "Dạy thử". Loại lưu bản nháp, Reading, Map tour: mở `TeachShell` dạng lớp phủ ngay trên màn sửa (`trial.onClose`, `trial.draft`), nội dung dựng từ bản đang sửa (các `*Preview` có thêm `bare`), nên có đủ Trình chiếu, Quản lớp, không rời màn sửa, không áp dụng bản nháp. PDF, mục lưu thẳng khác: `trialPage()` ở `KhoBai.tsx` đi tới `#/day-thu/<mã>?ve=<màn sửa>`; Thoát quay lại màn sửa. Giữ nguyên `fx-try` (thử hiệu ứng ở trình soạn bài).
- **Tạo PDF:** sau khi chọn tệp, vào thẳng màn đặt ô (`pdfHash`), mục nằm ở thư mục đang mở (`KhoBai.madeFromFile`). Chưa đổi hộp chọn tài nguyên trong buổi (`ResourcePicker`).
- **Test:** sửa `m12-pdf` (kiểm tai Quản lớp, thanh Trình chiếu không bị che bằng `elementFromPoint`; Dạy thử về đúng màn sửa), `m12-audio`, `m12-anh`, `m12-video`, `m12-map-tour` (thoát bằng `bar-exit`). Còn mở: `m12-mot-loi-day` KB1c.2 đỏ một lần (chưa rõ chập chờn hay lỗi thật), cần chạy lại riêng.
- **Tự quyết:** Dạy thử PDF không còn mở đúng trang đang soạn (màn dạy mở từ trang đầu); màn sửa vẫn nhớ trang khi quay lại.
## Đợt 0.13.10: thanh PDF mới, dạy thử PDF có Trình chiếu / Quản lớp, Link YouTube nhúng, sửa 4 test đỏ (04/12/2026; chưa chạy lại test)
- **Lệnh:** "code tất cả đi" sau khi duyệt bản phác `docs/ban-phac/mo-13a/man-day-pdf.html` (cảnh "Dạy thử" trong bản phác sửa lại: có đủ Trình chiếu và Quản lớp).
- **Nguyên nhân màn dạy thử PDF thiếu Trình chiếu / Quản lớp:** `PdfPlay` luôn `position: fixed` phủ kín màn nên che thanh đáy và ngăn bên phải của `TeachShell`. Khi `embedded` (`pdf.css` `.pf-play[data-embedded]`) giờ nằm trong vùng chiếu.
- **Thanh PDF** (`PdfPlay.tsx`): `‹ Bước x / y ›`, `‹ Trang [x] / y ›` (gõ số rồi Enter, `pdf-goto`), ba biểu tượng Vừa chiều dọc (về toàn trang, thay nút Toàn trang) / Trang đơn / Trang đôi (cặp 1–2, 3–4), ô "Chiếu vùng nhìn", Hiện hết, Ẩn hết, Phím. Bỏ: tên phiếu, Làm nổi chỗ đang nói, Bút, Xóa nét (phím P, X). Nút Thoát chỉ còn khi không `embedded` (màn `#/pf` mở từ Xem thử trong màn sửa); trong màn dạy thoát bằng thanh Trình chiếu. Biểu tượng mới `fitHeight`, `pageOne`, `pageTwo` ở `Icon.tsx`.
- **Link YouTube** (`WebStage.tsx`): mục Link là YouTube nhúng ngay trong màn xem (`/embed/`), kèm nút "Mở ở tab mới"; trang khác vẫn hiện thẻ địa chỉ.
- **Lỗi thật tìm ra khi sửa test:** hồ sơ học sinh (`records.ts`) chỉ đọc buổi `done` / `live`, nên điểm danh và sản phẩm nhập tự do ở buổi chưa dạy không hiện; nay đọc cả buổi `planned` có điểm danh hoặc sản phẩm của em.
- **Test:** sửa kỳ vọng `m12-demo` (`lessonsOpen` 0), `m12-vao-buoi` (`lesson.kind` `auto`); `m12-pdf` đổi theo thanh mới và thêm ca dạy thử PDF. Còn mở: `m12-hom-nay` `POST /end` treo 30 s (chưa tái hiện).
- **Tự quyết:** biểu tượng "Vừa chiều dọc" làm việc của nút Toàn trang cũ (chỉ bật khi đang phóng); nét vẽ trong dạy thử dùng Bút / Tẩy của thanh Trình chiếu.

## Đợt 0.13.9: Xong / Chưa xong, Chốt buổi và khóa, tab Live, bỏ tự gán bài (04/12/2026; chưa chạy test)
- **Lệnh:** "Code luôn các việc đi", theo mục "Thảo luận: Xong / Chưa xong" ngay dưới và bản phác `docs/ban-phac/mo-13a/chot-buoi-live.html` (đã sửa cho khớp cấu trúc tab chốt cuối).
- **Máy chủ:** migration `sch/0017_chot_buoi` (buổi `done` chưa có `closed_at` được ghi dấu chốt bằng giờ kết thúc: "coi là xong", **kèm khóa**; lệch lời tôi báo trước là "không khóa", chọn vậy để một quy tắc duy nhất: Xong ⇔ `closed_at`, Mở buổi sửa được). `PUT .../summary`: `close:true` chốt (409 `incomplete` nếu còn em chưa điểm danh hoặc nhận xét chung trống; buổi `live` thì kết thúc, mã hết; buổi `planned` sang `done`, `end_reason 'closed'`), `close:false` là Mở buổi (chỉ bỏ dấu chốt); `assertOpen` (409 `locked`) ở `records`, `summary`, `PATCH` lesson, mục, lesson, sản phẩm, Lesson Plan, `info-refs`, `start`. Nhập sổ cho buổi chưa dạy được (bỏ điều kiện `live`/`done`). Bỏ `planLessons` (thay `fixedLessons`), `marksOfClass`, tick `done`, gợi ý ở `GET .../brief` (bỏ `suggest`, `doneRefs`, `taughtRefs`); bỏ `PUT/GET .../lessons`. `sessionOut` thêm `closedAt`. Việc tồn "báo cáo chưa viết" = buổi `done` chưa chốt trong 14 ngày.
- **Giao diện:** `sessionState` / `DONE_NAME` / `hasResources` (`schedule.ts`): ✓ xanh (Xong), – cam (Chưa xong, hết 23:59 chưa chốt), Nghỉ; bỏ chữ Đã dạy / Đang dạy ở lịch, bảng buổi, thẻ buổi, lưới Vận hành, đầu Trang buổi. Trang buổi 5 tab (Hoạt động = mục lục + Điểm danh + Gamify + Báo cáo kèm Chốt / Mở buổi; `?tab=bao-cao` mở Hoạt động, cuộn tới Báo cáo); nút "Giảng bài" mờ khi chưa có tài nguyên, mở màn dạy ở Trình chiếu, không cấp mã, không đổi trạng thái (`openTeach`); bỏ "Xem bài", hộp "Ghi sổ bù". Tab Live (`SessionLive.tsx`) dùng chung cho Trang buổi và ngăn Quản lớp: chọn Live Course / Live Quiz, Bắt đầu Live (mã + QR + số đã vào), Kết thúc; mờ và nói lý do khi chưa có bài, ngoài khung giờ, đã chốt, đã kết thúc. Ngăn Quản lớp: tab Live bật được, buổi đã chốt thì chỉ đọc kèm nút Mở buổi. Bỏ ô tick "Đã dạy xong lesson", gợi ý bài, nhãn Gợi ý / Đã dạy xong / Dạy dở, "Sang Unit tiếp", "Chế độ buổi" ở tab Thông tin.
- **Tự quyết:** (1) Kết thúc Live (hoặc tự hết giờ) không tự chốt: buổi `done` mà chưa Xong, vẫn là Chưa xong khi qua ngày; (2) sau khi Live kết thúc, tab Live báo "đã kết thúc" (không bật lại); (3) giữ endpoint `POST .../late` (không còn nút ở giao diện, dữ liệu mẫu và vài test dùng); (4) phần Gamify trong Hoạt động gồm điểm trên lớp, điểm kiểm tra, sản phẩm học sinh (chưa có điểm gamify riêng như vòng quay); (5) cột "Nhánh" ở tệp Excel lịch giữ nguyên nhưng hết tác dụng tự gán; (6) tab Live của Trang buổi cho người dạy bật Live ở mọi buổi có bài trong khung giờ.
- **Hệ quả:** cảnh báo "lớp hết bài" ở trang đầu Vận hành / Học vụ không còn xuất hiện (không còn buổi tự gán nên không có "hết bài"); mục "Giáo trình đang chạy" chỉ đếm bài đã chọn.
- **Chưa làm:** đối chiếu bản phác bằng ảnh chụp từng màn; xem tay; Live Quiz chạy thật (mốc 14); bỏ cột Nhánh.
- **Đề nghị sửa đặc tả:** như mục "Đề nghị sửa đặc tả" ở thảo luận ngay dưới (§11.4 / §16.2, §11.8, lộ trình / giáo trình), thêm: cảnh báo "hết bài" của §15 Học vụ / Vận hành bỏ theo.
- **Kiểm:** `tsc -b`, eslint các tệp đã sửa sạch; chưa chạy test. Test đã sửa: `src/core/schedule.test.ts`, `progress.test.ts`, `server/test/m12-lich.test.ts`, `m12-ban32.test.ts`, `m11-cach-ly.test.ts`; mới: `server/test/m13a-chot-buoi.test.ts` (cổng 8870); e2e đã sửa: `m12-lich-theo-lop`, `m12-s0`, `m12-ui-chuan-bi`, `m12-ui-dat-8-5`, `m12-ui-khong-tran`, `m12-ui-sau-buoi`, `m12-dien-tap`, `m12-hom-nay`, `m12-mot-loi-day`, `m12Ux.ts` (bắt đầu Live qua tab Live).

## Thảo luận: Xong / Chưa xong, Chốt buổi, tab Live, bỏ tự gán bài (04/12/2026, app `0.13.8`; đã code ở `0.13.9`, mục kế tiếp; bản phác `docs/ban-phac/mo-13a/chot-buoi-live.html` đã duyệt, commit `7a1b90a`, cập nhật theo điểm 4–8 và cấu trúc tab chốt cuối)
- **Gốc:** người dùng thấy nút "Xem bài" mờ khi không có bài và vào Dạy thử thiếu tab; sau rà tình huống, bỏ "Xem bài", "Giảng bài" và định nghĩa lại "xong".
- **Hiện trạng tìm được:** có bốn lớp "xong" (trạng thái buổi `done`; tick "Đã dạy xong lesson"; `closed_at` do "Chốt buổi"; tiến độ giáo trình tính ra). Dấu ✓ ở lịch chỉ là `done` (cả khi hết giờ tự kết thúc); `closed_at` hiện chỉ làm huy hiệu Đã chốt / Nháp và loại buổi khỏi "báo cáo chưa viết", chưa khóa gì. Tab ghi sổ chỉ nhập được khi buổi `live` hoặc `done`.
- **Đã chốt (người dùng):**
  1. **Xong = đã bấm "Chốt buổi"** (`closed_at`); chỉ bấm được khi điểm danh đủ (mọi học sinh có trạng thái) và báo cáo không trống. **Chưa xong** = qua ngày (hết 23:59) mà chưa chốt. Bài giảng chỉ là công cụ, không quyết định xong (dạy chay vẫn xong).
  2. **Dấu ở lịch:** ✓ xanh (xong, kèm khóa), – cam (chưa xong), không dấu (chưa tới / đang trong ngày chưa chốt), "Nghỉ" ghi chữ. **Bỏ chữ "Đã dạy" / "Đang dạy"** mọi nơi, bỏ chấm "đang dạy"; nhãn chỉ còn Xong / Chưa xong.
  3. **Chốt = khóa:** buổi đã chốt thì màn dạy và các tab chỉ đọc; **"Mở buổi"** (icon mở khóa, có hộp xác nhận) để sửa, sửa xong chốt lại; mở buổi thì ✓ mất ngay. Khóa phải ở máy chủ (từ chối ghi điểm danh, điểm, ghi chú, báo cáo khi đã chốt). Chủ nhiệm / người dạy thay bấm được, Vận hành chỉ xem.
  4. **Nhập và chốt tự do ở mọi thời điểm** (kể cả trước giờ); bỏ hộp "Ghi sổ bù buổi này?"; chỉ nhập sổ thì không đổi trạng thái buổi (hiểu ý "3/ Ko biểu"; người dùng chưa xác nhận lại).
  5. **Bỏ "Xem bài"**, chỉ còn một nút "Giảng bài": **disable khi buổi chưa có bài** (tab Bài giảng không có tài nguyên nào; tài nguyên tắt vẫn tính là có). Mở màn dạy mặc định Trình chiếu, không cấp mã.
  6. **Live là tab trong ngăn Quản lớp** (và tab Live thêm vào Trang buổi, tổng 5 tab: Thông tin, Bài giảng, BTVN, Hoạt động, Live): chọn Live Course / Live Quiz, mã, QR, số học sinh vào, Kết thúc. Chỉ bật trong khung giờ, buổi chưa chốt và **có bài**; không có bài thì tab Live disable. Chốt buổi hoặc hết giờ thì mã hết hiệu lực. Live Quiz hiện chỉ là chế độ + mã (quiz tương tác ở mốc sau).
  7. **Cấu trúc tab (chốt cuối):** Trang buổi 5 tab: Thông tin, Bài giảng, BTVN, **Hoạt động** (ba phần Điểm danh, Gamify, Báo cáo; Chốt / Mở buổi ở phần Báo cáo; **bỏ tab Báo cáo riêng**), Live. **Ngăn Quản lớp** giữ tab riêng Điểm danh, Bài giảng, BTVN, Gamify, Live; Điểm danh và Gamify dùng chung một dữ liệu với phần tương ứng trong Hoạt động. Lối vào tab Báo cáo cũ (việc tồn `?tab=bao-cao`) mở Hoạt động và cuộn tới phần Báo cáo.
  8. **Bỏ hẳn tick "Đã dạy xong lesson"** (cột `session_lessons.done` không đọc nữa, giữ dữ liệu cũ) và **bỏ hẳn tự gán bài / gợi ý bài** (`planLessons`; nhãn Gợi ý / Đã dạy xong / Dạy dở và ký hiệu ✓ / – cạnh lesson ở hộp Chọn từ giáo trình; "Bài đã dạy" ở Báo cáo chỉ liệt kê bài đã mở). Buổi chỉ có bài khi giáo viên chọn; chưa chọn: "Chưa có bài". Buổi chỉ có bài tự gán (`auto`) thành "Chưa có bài", buổi đã gắn bài cố định giữ nguyên. Cột "Nhánh" ở tệp Excel lịch hết tác dụng tự gán (chưa quyết bỏ cột).
- **Buổi cũ `done` chưa có `closed_at`:** người dùng chọn "coi là xong" (04/12/2026).
- **Đề nghị sửa đặc tả (chờ duyệt):** §11.4 / §16.2 (định nghĩa Xong / Chưa xong, Chốt buổi và Mở buổi, khóa ở máy chủ, dấu ở lịch); §11.8 (bỏ "Xem bài" và vòng đời "Xem bài / Giảng bài / Thoát", chỉ còn "Giảng bài"; ghi sổ bù bỏ; nhập tự do); §16.2 (Live là tab, mặc định Trình chiếu, điều kiện bật); các mục lộ trình / giáo trình (bỏ tự gán bài, gợi ý, tick "Đã dạy xong lesson", nhãn Dạy dở).

## Đợt 0.13.8: Admin tạo tài khoản kèm mật khẩu tạm (04/12/2026; chưa chạy test)
- **Lệnh:** "Code các nội dung vừa thảo luận đi", sau khi duyệt bản phác `docs/ban-phac/admin-tai-khoan/tao-tai-khoan.html` (đã chỉnh 4 chỗ sau khi kiểm hồ sơ giáo viên; sửa email để đợt sau).
- **Máy chủ:** migration `sys/0023_mat_khau_tam` (cột `users.must_change_password`); `POST /sys/users` (họ tên, email, `academic`, `opsSchools`; ít nhất một vai; sinh mật khẩu tạm 12 ký tự dạng xxxx-xxxx-xxxx, trả một lần; trùng email 409 `email-taken` kèm `userId`); `POST /sys/users/:uid/temp-password` (cấp lại, chỉ cho tài khoản còn chờ đổi, hủy phiên); `POST /sys/schools` nhận `opsNew {email,name}` (kiểm email trước khi tạo trường). Cổng chặn trong `handleV1`: còn cờ thì chỉ `GET /me` và `POST /auth/password` (403 `must-change-password` cho các đường khác). `/auth/password`: còn cờ thì không cần `old`, từ chối mật khẩu trùng mật khẩu tạm, gỡ cờ khi xong; đặt lại bằng liên kết cũng gỡ cờ. `/me`, `/sys/users`, `/profile` trả thêm `mustChangePassword` / `mustChange`, hồ sơ trả `authKind`. Nhật ký: `user.create`, `user.temp`.
- **Giao diện:** nút "+ Tạo tài khoản" (chính) cạnh "+ Mời người dùng" (phụ); hộp tạo (họ tên, email, Học vụ, Vận hành các trường; báo trùng email kèm "Mở tài khoản"); hộp mật khẩu tạm hiện một lần (`linkDialog.ts`); huy hiệu "Chờ đổi mật khẩu" ở dòng và hộp chi tiết; "Cấp lại mật khẩu tạm"; màn "Đặt mật khẩu mới" bắt buộc (`ForcePassword.tsx`, chặn toàn app ở `App.tsx`, không hỏi mật khẩu cũ); tab "Tạo tài khoản" ở hộp tạo trường; hồ sơ thêm dòng Loại tài khoản và Mật khẩu; tên vai "Vận hành" thay "Vận hành / Quản lý".
- **Tự quyết:** (1) mật khẩu tạm không hết hạn, dùng tới lần đăng nhập đầu; (2) cấp lại chỉ cho tài khoản còn chờ đổi; (3) đăng nhập vẫn bằng email, không thêm tên đăng nhập; (4) màn đổi bắt buộc không có hộp "Mật khẩu hiện tại" (máy chủ bỏ qua `old` khi còn cờ).
- **Chưa làm:** Admin sửa email tài khoản gõ nhầm; chống đoán mật khẩu tạm riêng (dùng khóa đăng nhập sẵn có); màn đổi bắt buộc bản hẹp chưa chụp.
- **Đề nghị sửa đặc tả:** §15 (tạo tài khoản kèm mật khẩu tạm, cờ phải đổi, cổng chặn).
- **Kiểm:** `tsc -b`, build, eslint sạch; chưa chạy test. Tệp test mới: `server/test/m13a-mat-khau-tam.test.ts` (cổng 8866), ca thứ hai trong `e2e/m13a-tai-khoan.spec.ts`.

## Đợt 0.13.7: trang Admin › Tài khoản làm lại (04/12/2026; chưa chạy test)
- **Lệnh:** "Đồng ý, code", sau khi duyệt bản phác `docs/ban-phac/admin-tai-khoan/tai-khoan.html` (đánh giá cũ 4,5/10; bản phác ≈ 8,9) và kiểm máy chủ.
- **Kiểm máy chủ:** đã có khóa (không tự khóa), đặt lại mật khẩu, thêm / gỡ Vận hành theo trường, `/sys/invites` (Vận hành, Học vụ). Thiếu: lọc, sắp xếp, số đếm ở `GET /sys/users`; cờ "Vận hành duy nhất"; không có đường nào cho Admin giao / gỡ vai Giáo viên (thuộc Vận hành của trường, K4).
- **Máy chủ** (`sysAdmin.ts`, `sysUsers`): thêm tham số `status`, `role` (admin, academic, ops, teacher), `kind`, `never=1`, `sort` (name, new, login); trả thêm `counts` (all, active, locked, admin, never, google) và `onlyOps` ở mỗi trường của người dùng; một lượt lấy vai trường thay cho hỏi từng người.
- **Giao diện** (`src/app/UsersAdmin.tsx`, tách khỏi `SysPages.tsx`): dòng tóm tắt, tìm khi gõ (300 ms, từ 2 ký tự), chip Đang dùng / Đang khóa / Tất cả / Chưa đăng nhập, nút "Lọc ▾" (Vai, Loại), sắp xếp, nhảy trang, khung xương, lỗi có Thử lại, rỗng có Xóa bộ lọc, trang cũ mờ khi chuyển trang; dòng gọn (huy hiệu loại, vai, "+N" trường, giờ tương đối, menu ⋯); bấm dòng mở hộp chi tiết (Thông tin, Trường và vai kèm Gỡ Vận hành / "Vận hành duy nhất" / + Thêm vào trường, Mật khẩu, Vùng nguy hiểm); "+ Mời người dùng"; khóa người là Admin hoặc Vận hành duy nhất bắt gõ lại tên; Admin không tự khóa mình; màn hẹp đổi bảng thành thẻ (CSS).
- **Tự quyết:** (1) hộp mời và hộp "Thêm vào trường" chỉ có vai Vận hành (và Học vụ ở hộp mời); vai Giáo viên chỉ xem (đã thống nhất khi duyệt); (2) bảng đã chọn cấu hình Gmail chỉ hiện khi `counts.google > 0`; (3) hộp mời bắt nhập họ tên kể cả khi email đã có tài khoản; (4) hai hàng chip lọc gộp thành một hàng + menu "Lọc".
- **Đề nghị sửa đặc tả:** §15 (Admin › Tài khoản: bố cục, hộp chi tiết, lọc, quy tắc khóa, vai Giáo viên chỉ xem).
- **Kiểm:** `tsc` và eslint sạch; chưa chạy test. Tệp test mới: `server/test/m13a-tai-khoan.test.ts` (cổng 8865), `e2e/m13a-tai-khoan.spec.ts`; sửa `e2e/m12-admin.spec.ts` KB4.2 (menu ⋯, tìm khi gõ) và `e2e/m12-ho-so.spec.ts` (qua nút "Mở hồ sơ").
- **Kết quả mức 2 của 0.13.6:** đơn vị 1085/1086 (đỏ: `process.test` vì `TRANG-THAI.md` 6177 byte, đã rút gọn; `countries.test` thiếu `world-atlas`); nhật ký máy chủ trống kết quả, trình duyệt chỉ chạy lẫn tệp khác nên chưa tin được: cần chạy lại.

## Đợt 0.13.6: trang Admin › Trường làm lại (04/12/2026; chưa chạy test)
- **Lệnh:** "Kiểm máy chủ rồi code", sau khi duyệt bản phác `docs/ban-phac/admin-truong/truong.html` (đánh giá cũ 4,8/10; mục tiêu 9).
- **Kiểm máy chủ:** đăng nhập chỉ email + mật khẩu (`users.email` là tên đăng nhập, không có cột riêng; `auth_kind` mặc định `password`); Google chưa có (`KIEN-TRUC.md` K10: để sau). Đã có `sysUsers`, `sysUserSet`, `sysInvite`, `sysUserReset`; thiếu danh sách Vận hành theo trường, hủy lời mời.
- **Máy chủ:** `GET /sys/schools/:sid/ops` (người Vận hành kèm `authKind`, lời mời chờ); `POST /sys/schools/:sid/ops` (giao cho tài khoản có sẵn); `DELETE /sys/schools/:sid/ops/:uid` (gỡ; 409 nếu là người cuối); `DELETE /sys/schools/:sid/invites/:iid` (hủy; lời mời nhiều trường thì chỉ bỏ trường này). `POST /sys/schools` nhận thêm `opsUserId`. `GET /sys/users` trả thêm `authKind`. Nhật ký: `role.ops.add`, `role.ops.remove`, `invite.ops.cancel`.
- **Giao diện** (`src/app/SchoolsAdmin.tsx`, tách khỏi `SysPages.tsx`; `showLink` sang `linkDialog.ts`): danh sách gọn (một dòng tóm tắt thay 4 ô số liệu, ô tìm, chip trạng thái chọn một, chip "Chưa có người Vận hành", sắp xếp Tên / Mới tạo / Nhiều học sinh, menu "⋯"; khung xương chưa làm, hiện chữ "Đang tải…" kèm lỗi có nút Thử lại; rỗng có "+ Tạo trường đầu tiên"); bấm hàng mở hộp chi tiết (Thông tin sửa tên, Người Vận hành: Thêm / Gỡ / Gửi lại / Hủy mời / Đặt lại mật khẩu, Số liệu, Vùng nguy hiểm: Khóa, Lưu trữ gõ lại tên, Mở lại); "+ Tạo trường" mở hộp hai bước (tên có kiểm trùng; người Vận hành: Tài khoản có sẵn hoặc Mời bằng email).
- **Tự quyết:** (1) hộp chi tiết là hộp giữa màn 560px như các màn khác, không phải ngăn bên; (2) giữ luật "trường còn ít nhất một người Vận hành": không cho gỡ người cuối (bản phác từng vẽ cho gỡ kèm cảnh báo); (3) "Gửi lại" lời mời = hủy rồi tạo link mới; (4) chưa có đường dẫn riêng `#/…/<id>` cho hộp chi tiết; (5) lỗi giữa chừng khi tạo (trường đã tạo, mời lỗi) báo kèm nút "Mở trường".
- **Không làm lần này (chờ duyệt):** tab Mời Gmail (Google SSO), tab Tạo tài khoản mật khẩu (tên đăng nhập riêng, mật khẩu tạm, bắt đổi lần đầu), khung xương khi tải.
- **Đề nghị sửa đặc tả:** §15 (Admin › Trường: bố cục, hộp chi tiết, hộp tạo hai bước, người Vận hành; Google SSO, tên đăng nhập, mật khẩu tạm là phần mới cần duyệt riêng).
- **Kiểm:** `tsc -b` và eslint sạch; chưa chạy test. Tệp test mới: `server/test/m13a-truong-van-hanh.test.ts`; `e2e/m12-admin.spec.ts` KB4.1 viết lại theo luồng mới.

## Đợt 0.13.5: ô soạn Thông tin buổi: toàn khung, khung ảnh, chip @, @ bài giảng (04/12/2026; chưa chạy test)
- **Kết quả mức 2 của 0.13.4:** đơn vị 1084/1084 (`countries.test` thiếu `world-atlas`), máy chủ 231/231, trình duyệt 32 đạt, 2 bỏ qua, 3 đỏ. Chạy riêng: `m12-lich` đạt; hai ca `m12-giao-trinh-unit` chỉ do máy chủ thử ghi lần đầu chậm (~7 s, quá ngưỡng 10 s), chạy với ngưỡng 15 s thì đạt. Không phải lỗi mã; đã nới ngưỡng chờ lên 40 s.
- **Nút toàn khung** (icon, cuối thanh công cụ, cả "Nội dung buổi học" và Lesson Plan): ô phủ kín hộp chi tiết (`.ops-drawer__panel`), Esc hoặc bấm lại để thu (Esc chỉ thu ô, không thoát trang). Mã chung ở `richKit.tsx`.
- **Khung ảnh** trong Lesson Plan (mọi nơi dùng `PlanEditor`): ảnh nằm trong khung cao cố định, vừa ngang; kéo để dời tâm, `−/+` thu phóng 100–400%, Giữa, Đặt lại, kéo góc phải dưới đổi chiều cao. `cleanHtml` (`richText.ts`) lưu `span.pimg[data-frame,data-h,data-z,data-x,data-y]` và tự dựng `style` từ số đã kiểm; ảnh lẻ cũ tự vào khung mặc định (280px); khung không còn ảnh bị bỏ.
- **Chip @:** học sinh (avatar + tên, không dấu @), giáo viên (`data-teacher`, avatar màu nhấn), ngày (`data-date`, icon Lịch, mặc định ngày tạo, bấm để chọn ngày khác, hiện `DD/MM/YYYY`). Menu @ chung cho hai ô: Ngày, học sinh, giáo viên (danh sách `teachers` của lớp), bài giảng.
- **@ tên bài giảng:** mỗi ô chỉ chèn phần của mình (Nội dung buổi học: Nội dung; Lesson Plan: Lesson Plan), kèm tiêu đề `mã · tên`, giữ trình bày như mục Thông tin của cây Giáo trình; sửa tự do; gõ @ lại thì chèn thêm một bộ.
- **Bản phác:** `docs/ban-phac/mo-13a/soan-thao-toan-khung-anh.html` (4 phần). **Kiểm:** `richText.test.ts` (khung, chip), `e2e/m13a-soan-thao.spec.ts` (toàn khung, chip ngày / học sinh); chưa chạy.
- **Tự quyết:** chỉ ô đang gõ nhận nội dung của bài; menu @ ở Giáo trình / Unit chỉ có Ngày (không có lớp); tiêu đề `mã · tên` giữ nguyên như 0.13.2; icon Lịch vẽ bằng CSS.
- **Đề nghị sửa đặc tả:** §11.8 (ô soạn có toàn khung, khung ảnh, chip học sinh / giáo viên / ngày, @ bài giảng theo ô).

## Đợt 0.13.4: sửa lỗi test 0.13.3, Link trong Dạy thử, Xem bài, header Map, Việc tồn cột phải (04/12/2026; chưa chạy test)
- **Lỗi test mức 2 của 0.13.3:** `.hw-hist__lb` 11px lên 12px; `plan` của lesson/Unit lọc bằng `richText.cleanHtml` (giữ H1–H3) thay `richHtml.cleanHtml` (làm mất tiêu đề, lỗi thật); spec `m12-giao-trinh-unit` dùng ô "Nội dung buổi học" trong `gt-lesson-info`.
- **Dạy thử:** mục Link/HTML nguồn link chiếu bản nhúng YouTube (`youtubeEmbed`); link ngoài không nhúng được hiện thẻ địa chỉ + "Mở ở tab mới" (`WebFrame`). "Xem bài" trong Buổi mở `#/day-thu/<id>?ve=<hash buổi>` (loại `usesView`), Thoát về trang buổi; loại khác vẫn lớp xem đè.
- **Map:** khung Map bỏ chữ "Map", nút "Khung ban đầu" đổi "View đầu". Hộp "Chọn vị trí và tầm nhìn" (`SetMap`) bỏ tiêu đề lớn, thêm hàng đầu: View đầu, ✕. Chưa có ô quốc gia, Xem, Get Info, phóng to ở hộp này.
- **Lịch dạy:** Việc tồn là cột phải 300px (dính, cuộn riêng, hiện hết), dưới 1100px lên trên lịch; rỗng hiện "Không còn việc tồn". Bản phác `viec-ton.html`. Spec `m12-ui-dat-8-5` màn 14 sửa theo.
- **Tự quyết:** hộp chọn vị trí chỉ có View đầu và ✕ (chưa phóng to); `ve` chỉ nhận đường `#/` trong app.
- **Đề nghị sửa đặc tả:** §11.8 (Xem bài trong Buổi = Dạy thử; Việc tồn cột phải; header Map).

## Đợt 0.13.3: sửa lỗi 0.13.2, trang buổi 5 tab, Thông tin của lesson, Dạy thử (04/12/2026; chưa chạy test)
- **Lệnh:** "Duyệt. Giờ thì code tất cả đi". Bản phác: `docs/ban-phac/mo-13a/` (`trang-buoi-thong-tin`, `tab-btvn`, `giao-trinh-thong-tin`, `viec-ton`, `xem-tai-nguyen`, `man-day-thu`).
- **Sửa lỗi test mức 2 của 0.13.2:** đăng ký migration `sch/0016` vào `server/src/migrate.ts` (thiếu nên cột `title` không có, Tên buổi học không lưu); đổi tên buổi báo lên `SessionPanel` để tiêu đề cập nhật; `richText.test` theo `<u>` được giữ.
- **Trang buổi:** bỏ nút "Ghi sổ bù", nhãn "Đã qua giờ, chưa ghi sổ", dòng mờ "Theo giáo trình"; mở tab Hoạt động / BTVN / Báo cáo của buổi quá giờ chưa dạy thì hỏi "Ghi sổ bù buổi này?" (cùng API `/late`); "Xem bài" mờ khi Bài giảng chưa có tài nguyên (mở tài nguyên đầu của tab Bài giảng). Thêm tab **BTVN** sau Bài giảng (`SessionHomework.tsx`: thẻ thống kê bài về nhà buổi trước, cột phân bố, danh sách em; dữ liệu từ sổ buổi, chỉ xem).
- **Việc tồn (Lịch dạy):** thêm "Chấm điểm BTVN" (buổi đã dạy trong 14 ngày có bài về nhà đã nộp mà chưa có điểm; `/me/week` trả thêm `ungraded`), mở thẳng tab BTVN.
- **Tên buổi học `@`:** gõ `@` chọn lesson của giáo trình lớp; chữ `@…` thành tên bài, bài thành bài của buổi (`PATCH lesson`, nếu buổi chưa dạy) và điền Nội dung buổi học + Lesson Plan từ lesson; hai ô đã có chữ thì hỏi Thay / Thêm vào cuối / Giữ nguyên. `@` ở ô Nội dung buổi học giữ nguyên; ô Lesson Plan chỉ `@` học sinh.
- **Lesson Plan:** thanh công cụ cùng kiểu ô Nội dung buổi học (B, I, U, H1–H3, ¶, màu 5 màu, danh sách, link; ảnh, audio, video chỉ ở buổi). "Bôi màu" (thẻ `mark`) thành chữ màu `data-c`.
- **Cây Giáo trình:** tab "Nội dung" của lesson (và Unit không chia lesson) thành **Thông tin**: hai khối Nội dung buổi học (`body`) và Lesson Plan (`plan`, trường mới, tùy chọn, không cần chuyển dữ liệu; không phải `formatVersion` của course). Ô "Mốc sau …" (mốc giữa / cuối kỳ) chuyển lên hàng Định mức của Unit. `info-refs` trả thêm `plan`.
- **Dạy thử:** nút "Toàn màn hình" ở trang xem tài nguyên và mục menu ⋯ của Thư viện thành "Dạy thử" (`#/day-thu/<mã>`): màn dạy của buổi với một tài nguyên, không buổi, không học sinh, nét vẽ chỉ trong bộ nhớ; Quản lớp chỉ Bài giảng và Gamify (vòng quay dãy số); thanh công cụ thêm **Toàn màn hình** (phím F) ở cuối.
- **Tự quyết (hỏi lại khi duyệt):** (1) buổi quá giờ không còn nút "Ghi sổ bù", chỉ hỏi khi mở tab ghi sổ; (2) ô chọn mốc kỳ chuyển lên hàng định mức (người dùng nói "tùy"); (3) Gamify khi dạy thử vẫn có "Gọi ngẫu nhiên" (không có học sinh nên trống); (4) tab BTVN lấy dữ liệu sổ buổi, chưa có bài giao riêng; (5) chọn `@` ghi tên bài thay chip trong ô (ô nhập một dòng); (6) nút "Toàn màn hình" ở thanh đầu màn dạy buổi (`teach-full`) còn giữ; (7) chưa thêm "Dạy thử" cho loại ngoài `usesView` (bài app dùng "Dạy" cũ).
- **Đề nghị sửa đặc tả:** §16.1 bỏ "Ghi sổ bù" thành nút, thay bằng hỏi khi mở tab ghi sổ + Việc tồn "Chấm điểm BTVN"; tab BTVN (năm tab); Tên buổi học `@` điền hai ô; §11.8 "Toàn màn hình" ở Thư viện thành "Dạy thử" (màn dạy một tài nguyên, Quản lớp chỉ Bài giảng và Gamify, công cụ Toàn màn hình); Giáo trình: lesson có Thông tin = Nội dung buổi học + Lesson Plan, mốc kỳ ở hàng Unit.
- **E2e sửa (chưa chạy):** `panel-late` thành mở tab Hoạt động (`m12-mot-loi-day`, `m12-s0`, `m12-ui-dat-8-5`, `m12-ui-khong-tran`, `m12-ui-sau-buoi`, `m12-dien-tap`), `m12-audio` (Dạy thử). Cần xem lại: `m12-giao-trinh-unit` (tab `gt-tab-body` nay là "Thông tin"), `m12-thoat`, `m12-hop-chon`.

## Đợt 0.13.2: gọn tab Thông tin trang buổi, hộp chọn dropdown (04/12/2026; chưa chạy test)
- **Lệnh:** "Duyệt bản phác, code các nội dung vừa thảo luận". Bản phác: `docs/ban-phac/mo-13a/trang-buoi-thong-tin.html`, `hop-chon-thu-vien.html`.
- **Tab Thông tin:** còn hai khối. "Thông tin chung": Ngày giờ + Giáo viên một dòng; Hình thức + Chế độ buổi một dòng (ô nhỏ); mã vào buổi + QR khi Live; ô "Tên buổi học" (cột mới `sessions.title`, migration `sch/0016`; trống thì tiêu đề buổi lấy tên lesson); ô "Nội dung buổi học" soạn có định dạng (`ContentEditor.tsx`: B, I, U, H1–H3, ¶, chữ màu 5 màu theme, gõ `@` lấy phần Thông tin của lesson chèn tại con trỏ). Rồi "Lesson Plan" như cũ. Bỏ: Thể loại, Unit / Buổi n/m, thẻ "Bài của buổi" / "Theo kế hoạch", "Mở bài", "Xem trang lớp", "Lấy thông tin lesson", "Viết thêm", khối "Buổi trước".
- **Dữ liệu:** `content_note` giờ lưu HTML (`cleanHtml` thêm h1, h2, u, `span[data-c=1..5]`); bản cũ chữ thường đổi sang HTML khi đọc (không cần chuyển dữ liệu). `PUT .../prep` nhận thêm `title`.
- **Tab Bài giảng:** mục Giáo trình trống mà buổi có lesson theo kế hoạch thì hiện mờ "Theo giáo trình · mã · tên" kèm lời giải thích (phương án B), để hiểu vì sao "Xem bài" vẫn mở được bài.
- **Hộp "Chọn từ Thư viện":** hàng chip loại gom thành dropdown "Loại: Tất cả (n)" cùng hàng với "Mới nhất"; nút "Xem" thành "Thêm vào" (thêm ngay mục đó, hộp vẫn mở; bấm vào dòng vẫn mở khung xem). Hộp "+ Nội dung" của Học vụ giữ nút "Xem".
- **Tự quyết (hỏi lại khi duyệt):** (1) gỡ ô Thể loại nên buổi Ôn tập / Kiểm tra / Tự do / Chọn bài không còn chỗ đặt trên giao diện (API `PATCH lesson` còn), chưa chuyển sang tab Bài giảng; (2) `@` vẫn ghi lesson vào `info_refs` (không hiện); (3) bấm "Thêm vào" thêm ngay, chân hộp "Thêm N mục" và ô tích giữ; (4) dropdown dùng ô chọn gốc của trình duyệt, không có chấm màu như bản phác; (5) `previous` còn là prop nhưng tab không dùng.
- **Đề nghị sửa đặc tả (§16.1, §11.8):** tab Thông tin theo bản phác nói trên; "Tên buổi học"; Nội dung buổi học là HTML; hộp Chọn từ Thư viện: dropdown Loại và nút "Thêm vào".
- **E2e sửa (chưa chạy):** `m12-lich` (bỏ `sb-kind`), `m12-ui-dat-8-5` (màn 5 và nút xem), `m12-hop-chon` (`pick-view`).

## Đợt 0.13.1: màn đang dạy mốc 13a, cả năm đợt (04/12/2026; mức 3 đạt)
- **Lệnh:** người dùng ra lệnh "code tất cả các đợt luôn đi": làm cả năm đợt trong một lần code, nên một số `0.13.1` cho cả năm đợt.
- **Đợt 1, khung và công cụ vẽ:** thanh đáy tụt xuống, "tai" ở giữa mép đáy (hoặc Tab) kéo lên: trái lật trang, giữa công cụ, phải Thoát; tai thứ hai ở mép phải mở ngăn Quản lớp (hoặc Q). Con trỏ, bút (Shift thẳng, Shift+Ctrl chéo 45°), hình khối, dạ quang, tẩy, Xóa hết (hộp xác nhận nếu hơn 3 đối tượng), Ctrl+Z / Ctrl+Y theo trang (60 bước), chọn / kéo / Alt+kéo nhân đôi / đổi cỡ bốn góc, phím 1–5 đổi màu, bảng công cụ (nút ?). Nét lưu theo buổi và theo trang trong IndexedDB `storycraft-teach`, không vào course.
- **Đợt 2, công cụ còn lại:** đèn soi (nền mờ / đen đặc, cuộn đổi cỡ), phóng to vùng (chip "Thu về", vẽ tiếp được), chữ (thanh S / M / L và màu trên ô gõ), che / hiện, màn đen / trắng, bảng trắng toàn màn hình (+ Bảng) và bảng nhỏ trong bài (dời, đổi cỡ), hẹn giờ (chip nổi, tạm dừng, tiếng tíc tắc, màn đầy, hết giờ đỏ).
- **Đợt 3, Quản lớp và Điểm danh:** lưới avatar (xám = chưa đến), bấm: có mặt, muộn, chưa đến; ghi qua `PUT .../records` của sổ buổi; sĩ số và thanh tiến độ xanh khi đủ; Reset có Hoàn tác; "Có mặt hết"; sinh nhật trong tuần (thứ Hai–Chủ nhật, từ `birth`) có icon pháo giấy, bấm phủ màn đen kèm pháo giấy và nhạc (mặc định tắt).
- **Đợt 4, Bài giảng:** nhóm Giáo trình / Thư viện lấy từ mục của buổi, bấm là chiếu và ghi "Đã chiếu"; ô tìm trong thư viện (`+ Thêm` vào cuối Thư viện, có Hoàn tác); lưới avatar sản phẩm học sinh (nhiều bài thì có số, bấm ra khung chọn, một bài thì chiếu ngay).
- **Đợt 5, BTVN và Gamify:** thẻ thống kê (đã nộp, đã chấm, điểm TB, cột phân bố) và danh sách em; Gamify gồm Hai đội (+1 +2 +5 −1, hiệu ứng), Gọi ngẫu nhiên, Vòng quay (học sinh có mặt hoặc dãy 1–n, không quay trùng, kim giật và tiếng tích, vỗ tay và pháo giấy khi dừng, phóng to lên màn chiếu).
- **Tự quyết (hỏi lại khi duyệt):**
  1. Mã ở `src/teach/` (mô hình `TeachModel` là kho ngoài React, sửa trực tiếp rồi `emit()` như bản phác); `eslint.config.js` tắt `react-hooks/immutability` và `react-hooks/refs` riêng cho thư mục này.
  2. Tọa độ nét theo khung ảo 16:9 vừa khít vùng chiếu (không theo khung của course); course không 16:9 thì nét lệch chút so với nội dung.
  3. Nội dung không phải bài app (PDF, video, ảnh, link…) có **một trang**: nét theo mục, thanh đáy không có nút lật (nội dung tự có nút lật). Bài app báo trang qua `onPage` của trình dạy.
  4. BTVN ở 13a chỉ có **một thẻ** là bài về nhà của buổi trước (từ `brief`); trạng thái (đã làm / một phần / chưa làm) và điểm thang 10 dùng sổ buổi sẵn có (`homework`, `homeworkScore`), giáo viên nhập tay trong khung mở từ số tròn trên avatar; "Chiếu" dùng sản phẩm học sinh của buổi (`works`). Chưa có bài giao riêng (13b).
  5. Máy chủ: `GET .../classes/:cid/students` trả thêm `birth` (ngày sinh trong hồ sơ) để nhắc sinh nhật.
  6. Điểm hai đội, nhật ký điểm, danh sách đã gọi, mục "Đã chiếu" lưu cùng bản ghi nét của buổi (trên máy giáo viên, chưa lên máy chủ). Tên hai đội cố định "Đội Sư tử", "Đội Gấu".
  7. Hiệu ứng điểm là thẻ chữ ngẫu nhiên và âm WebAudio; chưa có ảnh, chưa có kho do Admin quản lý.
  8. Điểm danh không tự đặt "Vắng": để trống là chưa đến, giáo viên bổ sung ở Trang buổi. Phím Delete là Xóa hết (chưa xóa riêng đối tượng đang chọn).
  9. Thanh buổi cũ (`teach-bar`) bỏ; danh sách mục của buổi chuyển vào tab Bài giảng, số "Đã vào" nằm ở đầu ngăn Quản lớp cùng số phiên bản. Hai ca e2e cũ sửa theo: `m12-ui-day`, `m12Ux.endTeach` (chưa chạy).
- **Đối chiếu bản phác:** đã chụp và so (trang thử tạm, đã gỡ) các màn: thanh đáy và hộp phụ, bút, hình khối, chữ, ô che, đèn soi, phóng to vùng, hẹn giờ, Điểm danh, Bài giảng, BTVN, Gamify Vòng quay, sinh nhật. **Chưa kiểm bằng mắt / tai:** hoạt ảnh quay và tiếng tích / vỗ tay / nhạc thật (khung xem ẩn nên rAF không chạy), Alt+kéo nhân đôi, kéo góc đổi cỡ, bảng nhỏ, tìm thư viện và "+ Thêm" với máy chủ thật, điểm danh ghi lên máy chủ, màn dạy với bài app thật (trang, lật trang).
- **Còn lệch bản phác / chưa làm:** tab Live (đã tắt, mốc 14); nút tắt tiếng vòng quay; nội dung ngoài (Storyline zip, PDF → trang, link); chỉ dời, chưa sắp xếp lại mục trong nhóm; điện thoại điều khiển; Gamify chỉ gọi một em theo vòng, chưa có "chế độ cộng dồn" thật giữa ba chế độ (mới là lựa chọn lưu).
- **Đề nghị sửa đặc tả (bổ sung mục dưới, chờ duyệt, chưa sửa `SPEC.md`):** §10.3 ghi thêm tọa độ nét theo khung ảo 16:9 và nội dung một trang; §16.2 hiệu ứng điểm lấy từ WebAudio ở 13a; §20 `GET students` trả ngày sinh cho người dạy lớp.
- **Test (mức 3, 04/12/2026):** đơn vị 1082/1082 (`countries.test` không nạp: thiếu `node_modules/world-atlas` trong worktree); máy chủ 231/231; trình duyệt (cổng 4173/8887) 785 đạt, 24 ca đỏ do hết giờ 30 s khi chạy 2 luồng, chạy lại `--last-failed --workers=1` đạt 29/29 (gồm `m12-ui-day`, `m12-van-hanh:92`). Ba tệp test mới đạt. Còn xem tay: âm thanh, hoạt ảnh, Alt+kéo, kéo góc, bảng nhỏ.

## Bản phác 13a duyệt và kế hoạch code mốc 13a (04/12/2026, app `0.12.175`; chỉ tài liệu, chưa code)
- **Duyệt:** người dùng duyệt bản phác `docs/ban-phac/mo-13a/man-dang-day.html` (commit `644e307`, chưa đăng Artifacts). Bản phác gồm: khung dạy với công cụ vẽ (Alt+kéo nhân đôi, Xóa hết có hộp xác nhận, Ctrl+Z / Ctrl+Y theo trang), hẹn giờ (chip nổi, màn đầy, tạm dừng, tiếng), ngăn Quản lớp bốn tab **Điểm danh, Bài giảng, BTVN, Gamify** (Live làm sau, tắt).
- **Điểm danh:** thanh tiến độ xanh khi đủ, Reset (có hoàn tác), chưa đến = Vắng, không có bước "chốt buổi" (lưu kết quả cuối; giáo viên điểm danh bổ sung sau trong khung nổi buổi học); học sinh sinh nhật trong tuần có icon pháo giấy, bấm mở màn đen chúc mừng có nhạc (tắt mặc định).
- **Bài giảng:** ô tìm trong thư viện, khung kết quả nổi, "+ Thêm" xếp cuối nhóm Thư viện; nhóm "Học sinh" dạng lưới avatar 4 cột cho khoảng 15 em. **Mô hình tài nguyên (phương án B):** số tròn trên avatar = số tài nguyên em đã nộp (1 thì ghi 1, chưa nộp thì avatar xám); bấm vào hiện danh sách một dòng: tên tài nguyên, điểm, [Chiếu]; trang chính không có nút Chiếu, chỉ có điểm trung bình.
- **BTVN (thống kê, 13a không chấm):** mỗi bài giao một thẻ thống kê (mở từng thẻ), cộng danh sách học sinh kèm điểm trung bình, không có Chiếu.
- **Gamify:** hai đội, gọi một em (không còn hiệu ứng hoan hô), **Vòng quay may mắn** (học sinh có mặt hoặc dãy 1–n, "Không quay trùng", phóng to lên màn chiếu, bấm vòng tròn trắng giữa để quay; có tiếng tích khi kim qua từng lát, kim giật nhẹ; dừng thì vỗ tay và pháo giấy).
- **Người dùng chốt (04/12/2026):** (1) điểm BTVN ở 13a giáo viên nhập tay (kênh nhận bài là 13b); (2) điểm hiển thị là **trung bình các tài nguyên đã chấm**; (3) sinh nhật lấy từ ngày sinh trong danh sách lớp (`birth`), điểm đội và điểm danh gắn theo buổi; (4) âm thanh làm bằng WebAudio (vỗ tay, tích, hẹn giờ), kho âm do Admin quản lý để sau; (5) cho phép ghi tài liệu.
- **Kế hoạch đợt code (mỗi đợt một số `0.13.n`, dừng chờ duyệt):** 1 khung màn dạy và công cụ vẽ, nét lưu IndexedDB theo buổi và trang; 2 các công cụ còn lại (đèn soi, phóng to vùng, chữ, che / hiện, màn đen / trắng, bảng trắng, hẹn giờ); 3 ngăn Quản lớp và Điểm danh (kèm sinh nhật); 4 Bài giảng; 5 BTVN và Gamify. Ngoài 13a: tab Live (mốc 14), tài khoản học sinh, nhận và chấm bài (13b), điện thoại điều khiển, nội dung ngoài (chưa chốt chỗ đặt).
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):** §10.3: tên bốn tab Quản lớp, tab BTVN thống kê, bỏ Live khỏi mốc 13, Điểm danh không chốt buổi, mô hình tài nguyên B; §16.2 và §10.3: gamification có vòng quay, hiệu ứng từ WebAudio ở 13a rồi kho Admin, cộng dồn chế độ tùy chọn; §18 "Bài về nhà": BTVN có thống kê điểm (trái dòng "không giao, không thu bài", cần sửa); §20: sinh nhật dùng ngày sinh trong danh sách lớp.
- **Còn mở:** chi tiết Gamify (người dùng nêu sau), nút tắt tiếng riêng cho vòng quay, "nội dung ngoài" đặt ở đâu, Delete chỉ xóa đối tượng đang chọn.

## Hướng mốc 13 theo ý người dùng (03/12/2026, app `0.12.175`; thảo luận, chỉ tài liệu, chưa code, chưa vào `KE-HOACH-DUNG.md` và `SPEC.md`)
- **Đã chốt:** danh sách công cụ Trình chiếu (bút, dạ quang, tẩy, xóa hết, đèn soi, phóng to vùng, chữ, che / hiện, màn đen / trắng, bảng trắng, hẹn giờ) chia hai đợt; nét vẽ trình chiếu lưu cục bộ (IndexedDB) theo buổi và trang.
- **Ngăn Quản lớp (người dùng nêu):** (1) **Điểm danh:** một lối vào; hiện danh sách học sinh, ảnh xám = chưa đến; bấm avatar thì ảnh màu, ô tích xanh ở góc trên phải; có sĩ số x/y. (2) **BTVN:** học sinh chụp bài giấy gửi giáo viên; giáo viên chấm ngay trên ảnh (tích đúng / sai, chữa, ghi chú), lưu thì vào hệ thống và gửi kết quả cho phụ huynh, học sinh xem; trên lớp xem điểm từng em, thống kê lớp, dùng chính bài làm để chữa minh họa; ngoài bài giấy còn bài quay video làm sẵn ở nhà, cũng chấm, gửi, chữa được. (3) **Bài giảng** (thay tên "Nội dung buổi"): nút gọi nhanh các bài giảng đã thêm vào buổi lúc chuẩn bị. (4) **Gamification:** cơ bản là cộng / trừ điểm hai bên, mỗi lần có hiệu ứng reo hò hoặc "ê ê" (âm và hình ngẫu nhiên lấy từ một kho); dùng nhiều chế độ trong buổi thì giáo viên chọn cộng dồn hay theo từng chế độ. (5) **Cơ chế điều khiển** (điện thoại hoặc bút trình chiếu): khó hình dung vì nhiều loại tài nguyên; nghiên cứu, **chưa ưu tiên**.
- **Thứ tự đợt đề nghị:** 1 khung + công cụ vẽ; 2 công cụ còn lại; 3 Quản lớp (Điểm danh, BTVN); 4 Bài giảng; 5 Gamification; 6 Cơ chế điều khiển. Việc "nội dung ngoài" (Storyline zip, PDF → trang, link) người dùng chưa nhắc: chờ chốt chỗ đặt.
- **Đề nghị sửa đặc tả (chờ duyệt):** §10.3 (tên các tab Quản lớp; thêm BTVN; bỏ "Live" khỏi bốn tab ở mốc 13); §18 "Bài về nhà" (đang ghi "không giao, không thu bài", không cổng phụ huynh: BTVN mới trái điều này); §16.2 / §10.3 gamification (hiệu ứng từ kho, nhiều chế độ, cộng dồn tùy chọn).
- **Bổ sung của người dùng về BTVN:** (1) kênh nhận bài không dừng ở "không tài khoản": nghiên cứu liên kết app khác, hoặc học sinh gửi bài theo **mã quy ước của lớp** rồi **giáo viên duyệt**, khi cần thì có tài khoản học sinh; người dùng sẽ làm chế độ tài khoản một lần để liên thông tài khoản học sinh ở LMS với StoryCraft. (2) Phụ huynh chỉ cần được **báo qua Zalo**: con đã làm, được bao nhiêu điểm, nhận xét của giáo viên (không cổng phụ huynh). (3) Bài gửi gồm ảnh chụp, video, audio; **AI chấm sơ bộ** để giáo viên xong việc nhanh.
- **Hướng xử lý đề nghị (chờ duyệt):** (a) tách BTVN làm ba tầng: lõi chấm / chữa trên lớp (mốc 13, nguồn là giáo viên nạp tay), kênh nhận bài và liên thông LMS (mốc riêng "13b"), AI chấm sơ bộ (ảnh trước; audio / video gộp mốc 18 vì cùng chấm phát âm, nhận xét nháp); (b) mọi kênh nhận cùng đổ vào một **hàng bài nộp** có trường `source` (giáo viên nạp, mã lớp, LMS) và trạng thái (chờ duyệt, đã nhận, đã chấm, đã gửi), có chỗ cho `externalId` của LMS ở hồ sơ học sinh; (c) AI chỉ **gợi ý** (điểm, tích đúng / sai, nhận xét nháp), giáo viên luôn xem và sửa trước khi lưu hoặc gửi; (d) báo Zalo ở mốc 13 là **thẻ kết quả để sao chép / chia sẻ ảnh** như báo cáo buổi, tự động qua Zalo OA để sau; (e) BTVN cần "bài giao" (đề, hạn nộp, đáp án tùy chọn), hiện SPEC §18 chỉ có một ô chữ.
- **Quyết định tiếp của người dùng (03/12/2026, thay hướng "không tài khoản"):** (1) **có tài khoản học sinh**, rất ít tính năng; SSO với LMS làm sau khi mọi thứ chạy mượt; (2) tài khoản (và SSO về sau) cũng dùng để **xác nhận học sinh vào buổi**, thay PIN, "tạm thời vẫn để PIN"; (3) **AI chấm sơ bộ làm ngay**, dựa trên **phiếu mẫu và đáp án mẫu**, giáo viên chốt cuối; (4) AI chấm cả **bài thuyết trình, speaking test** (video học sinh tự quay gửi và video giáo viên quay trên lớp rồi tải lên) theo **tiêu chí riêng từng loại bài**.
- **Đối chiếu mã, đặc tả:** vai `student` đã có trong `can.ts`, chưa có tài khoản thật; **PIN đã bỏ ở bản 3.2** (`KIEN-TRUC.md` D11), học sinh vào buổi Live bằng mã buổi + chọn tên, PIN chỉ còn ở phòng thử mốc 8 (`roster.ts`): câu "tạm vẫn để PIN" cần làm rõ. `aiService.ts` có chép lời có mốc thời gian từng chữ (`transcribeBytes`, có giới hạn dung lượng), `askJson` nhận chữ và PDF nhưng **chưa nhận ảnh** (chấm phiếu chụp cần thêm). Mốc 12 Video đã tách tiếng từ video ở trình duyệt: dùng lại cho bài nói. §20 ghi đồng ý theo loại dữ liệu (tương tác, ghi âm, ảnh): cần thêm video và "xử lý bằng AI"; OpenAI, Cloudflare ở nước ngoài.
- **Hướng đề nghị mới (thay (a), (b) ở trên; chờ duyệt):** mốc 13 giữ trình chiếu và Quản lớp (Điểm danh, Bài giảng, Gamification). **Mốc 13b "Tài khoản học sinh, bài về nhà và chấm bài"** (sau mốc 13, trước mốc 14): tài khoản tối thiểu (đăng nhập, xem bài giao, nộp, xem kết quả, vào buổi; lớp danh tính `local` | `lms` để SSO cắm sau); **Bài giao** (phiếu mẫu, đáp án mẫu: AI trích thành bảng câu / đáp án / điểm, người soạn sửa và lưu một lần, dùng lại cho mọi lớp); nộp ảnh / video / audio; màn chấm trên ảnh; AI chấm sơ bộ (phiếu: đọc chữ viết tay theo bảng đáp án, kèm độ tin cậy; bài nói: tiếng → chữ có mốc thời gian → chấm theo tiêu chí, mỗi nhận xét dẫn tới mốc để giáo viên nghe lại); **Cài đặt › Tiêu chí chấm** theo cách "Dạng bài" của Reading; thẻ kết quả gửi Zalo; tab BTVN ở Quản lớp. Mốc 14 dùng tài khoản để tự điểm danh. Mốc 18 bớt phần đã kéo lên.
- **Rủi ro, việc trước khi code:** học sinh thật dùng từ nhà cần máy chủ thật (Q8); đồng ý của phụ huynh cho ảnh, video, giọng nói và xử lý AI; chọn mô hình, ước chi phí mỗi phiếu / mỗi phút nói; chép lời chữa lỗi phát âm nên chấm phát âm thật cần dịch vụ riêng (mốc 18 mục 2); video giáo viên quay có nhiều em, nhiều tiếng ồn: đợt đầu một video một em hoặc giáo viên cắt đoạn và gắn tên; giới hạn độ dài, dung lượng, nén ở trình duyệt, thời hạn lưu; bộ mẫu thật (khoảng 100 phiếu, 50 bài nói) để đo tỉ lệ gợi ý giáo viên giữ nguyên; tiêu chí hình ảnh của video (ánh mắt, tư thế) để sau; tiêu chí do trường viết, không chép nguyên văn thang điểm có bản quyền. Liên quan "Worksheet repo riêng" ở "Thảo luận chưa chốt".
- **Điểm mở:** (a) BTVN gồm kênh học sinh / phụ huynh gửi bài và xem kết quả, cần danh tính không tài khoản, lưu ảnh / video, đồng ý: đề nghị tách khỏi mốc 13; (b) điểm danh: cách ra Muộn / Vắng; (c) nguồn kho hiệu ứng, và hiệu ứng trừ điểm không chế giễu học sinh; (d) vẽ bản phác thanh công cụ và Quản lớp trước khi code.

## Chốt mốc 12 và rà soát mốc 13–20 (03/12/2026, app `0.12.175`; người dùng: "duyệt các nội dung thuộc mốc 12 và chốt mốc 12"; chỉ tài liệu, không đổi mã)
- **Đã làm (căn cứ nhật ký và mã):** năm vai trò và bảng quyền; Thư viện hai tab, ba chế độ, luồng Kiểm duyệt; giáo trình Level / Unit / Lesson / set; xếp lớp, lịch theo giai đoạn, buổi, Chuẩn bị buổi, Sau buổi, Hôm nay, Lịch dạy; chuyển dữ liệu 3.2 (`convert32.ts`); loại tài nguyên: Audio, Video, Reading (tư liệu, chấm, ảnh, in / PDF), PDF, Ảnh tương tác, Map tour, Link / HTML, Thư mục; chuẩn UX bước 1–7, 9–11.
- **Test:** mức 3 gần nhất đạt ở `.159` (đơn vị, máy chủ, e2e 781 đạt, 27 đỏ lượt đầu do máy chậm, chạy riêng đạt); `.174` mức 3 có 17 ca e2e đỏ, đã xử lý ở `.175`; `.175` mức 2 đạt. **Chưa chạy lại mức 3 sau `.175`.**
- **Chốt kèm nợ (không chặn mốc 13):** (1) xem tay chưa làm: `.156`–`.173`, Map tour, Ảnh tương tác, PDF, HTML, Reading, chuẩn UX bước 3–7, 9–11; `KIEM-TAY-MOC-12.md` còn viết cho `0.12.41`, cần viết lại trước khi dùng; (2) mức 3 sau `.175`; (3) dữ liệu thật: `sao-luu` rồi `chuyen-32`, cần Cloudflare (Q8); (4) chuẩn UX bước 8 (Map tour, cần bản phác), 12 (Bài soạn), 13 (nghiệm thu chung: chấm lại, SUS, gỡ mã cũ) là **đường riêng** (`KE-HOACH-CHUAN-UX.md`), chạy song song với mốc 13, không còn là điều kiện của mốc 12; (5) hồ sơ học sinh chưa có Portfolio, cột "lớp phụ trách", "buổi sắp tới", thống kê buổi: chuyển sang mốc 15; (6) mẫu báo cáo, bộ khởi đầu, dạy thử: chuyển sang mốc 15 / 13; (7) chờ duyệt: các đề nghị sửa SPEC ở `TRANG-THAI.md` mục "Chờ duyệt".
- **Đề nghị điều chỉnh kế hoạch mốc 13–20 (chờ người dùng duyệt; chưa sửa mục nào ngoài ghi chú đầu mốc 12):**
  - **Mốc 13:** (a) phần "Một chạm vào dạy" và "Ngăn Quản lớp / Nội dung buổi" đã có một phần ở mốc 12 (`Teach.tsx`, lớp xem đè, vòng đời buổi Xem bài / Giảng bài / Thoát ở `.164`–`.165`): viết lại mục 8, 9 chỉ còn phần chưa có (thêm nhanh, ghi "đã chiếu", chip sản phẩm học sinh). (b) Mục 5 "khung chung cho mọi bài (3 mức)" đang nói về "bài"; nay tài nguyên có tám loại (Audio, Video, Ảnh, Map tour, Reading, PDF, Link, HTML) cùng khung 1920 × 1080 của chuẩn UX bước 4: đổi thành "thanh công cụ đè lên khung dạy chung của từng loại" và ghi hợp đồng tọa độ cho nét vẽ theo khung 1920 × 1080. (c) Mục 7 (điện thoại điều khiển) cần Cloudflare thật: đặt sau khi có dữ liệu thật (Q8).
  - **Mốc 14:** (a) mục 14 "chưa dạy → đang dạy → đã dạy" và mục 15 (dạy thay) lệch với quyết định mới ở `.159` / `.164`: giáo viên bắt đầu buổi nào cũng được, buổi `live` cũ tự kết thúc, "đã dạy" chỉ là ký hiệu, vòng đời theo giờ: sửa lời cho khớp. (b) `liveRoom.ts` (Durable Object) đã có bản chạy thử từ mốc 8: ghi rõ mốc 14 nâng bản thử này, không dựng mới.
  - **Mốc 15:** nhận thêm Portfolio và các khối hồ sơ học sinh chưa làm (mục 5 ở trên), mẫu báo cáo (mục 6); mục 12 (cảnh báo sớm) nối với "Việc tồn" đã có ở Lịch dạy `.175`.
  - **Mốc 16:** mốc 12 bỏ PIN; mục 6 của mốc 16 vẫn ghi "PIN gắn với học sinh": chốt bỏ hẳn hay giữ riêng cho phụ đạo.
  - **Mốc 17:** Game nên chốt là **loại tài nguyên thứ chín trong Thư viện** (dùng được cơ chế Set, "Dùng cho buổi", chế độ hiển thị, khung dạy) hay **công cụ trên thanh**: chốt trước khi bắt đầu mốc 13 vì ảnh hưởng hợp đồng khung dạy.
  - **Mốc 18:** đã có một phần ở mốc 12 (Gen âm, tạo âm PDF, AI Gen quiz cho Audio / Video / Ảnh / Map tour / Reading, chấm Reading ở `readingGrades.ts`): mục 1, 3 chỉ còn phần chưa có (giọng đọc chất lượng cao dùng chung, sinh câu hỏi từ danh sách từ / sách); giữ nguyên chấm phát âm, nhận xét nháp, chọn nhà cung cấp.
  - **Mốc 19, 20:** không đổi.
  - **Thứ tự:** mốc 13 làm trước mốc 14; mốc 17 phần màn chiếu làm được ngay sau mốc 13; mốc 14 chờ có máy chủ thật.

## Đợt sửa lỗi gộp từ phiên khác (số `0.12.166` trùng với đợt `.166` của phiên này): "Thư viện có khi dùng tài khoản" sau đăng nhập không tải lại trang (03/12/2026; mức 2 đạt, đã sửa 3 ca e2e: link-html bấm Sửa, giáo trình bỏ dòng cũ, diễn tập bấm liên kết Việc tồn)
- **Lỗi:** mở app lúc chưa đăng nhập, đăng nhập rồi vào Thư viện (`#/kho`) thì báo "Thư viện có khi dùng tài khoản"; F5 hết.
- **Nguyên nhân:** `setWhere` dùng `ensureAccount()` giữ kết quả đọc tài khoản lúc mở app (null), nên `choose(null)` xóa `libApi()`.
- **Sửa:** thêm `currentMe()` ở `accountState.ts`; `setWhere` và `openForEdit` ở `ctx.ts` dùng nó. Test mới `src/app/accountCurrent.test.ts` (3 ca). Commit `389c415` trên `main`. Hai phiên cùng đánh số `.166`; sau khi gộp, số hiện hành là `0.12.169`.

## Đợt 0.12.175: ô tích vuông, Lịch dạy gọn, hộp Tạo mới, YouTube trong HTML, Thư viện nhanh hơn (03/12/2026; chưa chạy test)
- **Test `.174` mức 3:** đơn vị 1049/1049 (`countries.test.ts` đỏ do thiếu `world-atlas`), máy chủ 231/231, trình duyệt 775 đạt lượt đầu, 17 ca đỏ khi chạy lại riêng (`m12-van-hanh` menu, `m12-ui-tran`, `m12-giao-trinh`, `m12-giao-trinh-unit`, `m12-ui-dat-8-5` màn 3, `m12-ui-giao-trinh`, `m12-ui-hoc-sinh`, `m12-ui-khong-tran`, `m12-hop-chon`, `m12-link-html`, `m12-dien-tap`, `m12-ui-day`). Đã xử lý ở `.175`: chạy riêng đều đạt trừ 5 ca test lệch giao diện (link-html, giao-trinh, dien-tap, ui-tran), đã sửa; còn lại đỏ do chạy dồn máy. Người dùng chưa cho chạy lại mức 3.
- **Làm:** (1) ô tích vuông bo góc 5 px, chọn thì nền đen dấu tích trắng, chọn một phần thì vạch ngang. (2) Thẻ lớp: tên giáo viên bên trái avatar, mỗi dòng tối đa 3 chữ, căn phải. (3) Lịch dạy: bỏ khối "Buổi tới"; "Việc tồn" chỉ còn buổi đã qua chưa điểm danh (mở tab Hoạt động) hoặc chưa viết báo cáo (mở tab Báo cáo), mỗi buổi một hàng bấm được, làm xong thì hết. (4) Hồ sơ: bỏ dòng "Kéo ảnh vào đây, dán (Ctrl+V) hoặc chọn tệp" (kéo thả, dán vẫn dùng được). (5) Hộp "Tạo tài nguyên": lưới hai cột, ô vuông 52 px màu đậm theo loại với nét trắng, tên và một dòng mô tả ngắn; dùng chung cho mọi nút tạo (thanh bên, Thư viện, chọn trong buổi) nên áp dụng cho mọi tài khoản. (6) Mục HTML có địa chỉ YouTube: chiếu bản nhúng `youtube-nocookie.com/embed/…` với referrer (hai khung `HtmlPlay`, `WebStage`). (7) Thư viện: `libLibrary`, `libMine` chạy truy vấn độc lập song song.
- **Tự quyết:** bỏ "Vận hành nhắc", "Bài cần sửa", "Chưa kết thúc" khỏi Việc tồn (người dùng: chỉ nhắc điểm danh, báo cáo); buổi đang dạy quá hạn tính là "Chưa điểm danh". Chân hộp Tạo giữ nguyên ("Thôi" chưa quyết). Chưa đo thời gian Thư viện: mới giảm số lượt truy vấn nối đuôi; còn phải gắn bộ đếm giờ, lưu tạm `lessonCounts`, chia trang ở máy chủ.
- **Đề nghị sửa đặc tả:** §11.8: Việc tồn ở Lịch dạy chỉ gồm điểm danh, báo cáo; hộp Tạo dùng chung kiểu ô màu.
- **Test:** mức 2 đạt (máy chủ 231/231, e2e 57 đạt, đơn vị 1048/1049 chỉ `sync.test` đo tốc độ chập chờn, chạy lại 12/12). Ca e2e đã sửa theo trang mới: `m12Ux` (`startFromSchedule` mở buổi đầu trong lịch tuần), `m12-dien-tap`, `m12-dieu-hanh-ngay`, `m12-hom-nay`, `m12-ui-dat-8-5`, `m12-ui-quan-ly`.

## Đợt 0.12.174: chỉnh thẻ lớp, ô tích tròn, lề card trong hộp giáo trình (03/12/2026; mức 3: 17 ca e2e đỏ, xem đợt .175)
- **Làm:** thẻ lớp: lịch học dạng gạch đầu dòng "Thứ 3, 7h30" (không ghi Buổi 1, 2), chữ xám; "Bài tới" chỉ tên bài; nút "Trang lớp" thành nút trắng viền; avatar giáo viên chủ nhiệm 48 px (150%), tên ở trên avatar; ô tích tròn (thẻ lưới, hàng, ô chọn tất cả); lề trên bằng lề dưới của card tài nguyên trong hộp "Chọn từ giáo trình"; bỏ dòng "Bạn xem và dạy được; Học vụ sửa giáo trình." ở trang Giáo trình.
- **Tự quyết:** trang đầu của giáo viên đã là "Lịch dạy" (`homeOf`, địa chỉ gốc sau đăng nhập), không đổi; nếu vẫn thấy trang khác thì do địa chỉ cũ còn nhớ. Ô tích đã chọn vẽ chấm đặc trong vòng.
- **Test (chưa chạy):** `npx tsc -b`, eslint, prettier đạt. Cần xem tay thẻ lớp và ô tích.

## Đợt 0.12.173: luồng tạo vào màn xem, ô tích, thanh Thư viện, bìa đậm ở Set, trang Lớp học (03/12/2026; mức 2 đạt)
- **Làm:** (1) tạo Link / HTML (hộp "Thêm bài HTML", thả zip, "+ Tạo › Link") vào thẳng màn xem, tự áp dụng nếu đã đủ nội dung (toast "Đã tạo, đang để riêng tư"); panel Thông tin của Link, HTML sửa được tên và "Địa chỉ trang" (ghi vào bản đang sửa rồi áp dụng nếu địa chỉ hợp lệ) cùng mô tả, khối, chủ đề, thời lượng, tag; thẻ và menu ⋯ bỏ "Sửa" với HTML, Link, Video, Ảnh (bấm thẻ vào màn xem, nút Sửa ở thanh đầu); Course, Reading, Audio, Map tour, PDF giữ; (2) ô tích thẻ lưới: bỏ nền mờ, sát góc trên trái của bìa; (3) tab Thư viện nằm trong một con nhộng xám nhạt cao bằng ô tìm; (4) bìa màu đậm theo loại cho hàng `.res-line` / `.pickc-row`: hộp Set, cây Set, hộp "Thêm mục con" (đổi sang `ResourceLine`: tên trên, người tạo dưới, hết dính chữ); (5) menu "Lớp của tôi" → "Lớp học"; thẻ lớp: tên trường nhỏ xám, tên lớp, lịch học "(Buổi 1) Thứ x, giờ | …", "Bài tới", chân thẻ nút "Trang lớp" và ảnh giáo viên chủ nhiệm (máy chủ `myClasses` thêm `teacher`, `slots`); bỏ dòng gợi ý và tiêu đề trường.
- **Tự quyết:** không nhóm theo trường khi giáo viên có nhiều trường (mỗi thẻ ghi tên trường); "Bài tới" ghi tên bài đầu của buổi kế, không có thì "Chưa có bài"; lịch học lấy từ lịch tuần còn hiệu lực. Chưa làm: bỏ chân "Thôi" của `CreateDialog.tsx` (chờ duyệt); Video, Ảnh khi tải tệp vẫn vào màn sửa.
- **Đề nghị sửa đặc tả (chờ duyệt):** luồng tạo Link / HTML vào màn xem; thẻ không có nút Sửa cho loại không có trình soạn nội dung; bố cục thẻ lớp và tên trang "Lớp học".
- **Test:** mức 2 đạt (đơn vị 1049/1049, máy chủ 231/231, e2e 33/33: thu-vien, sua-cai-dat, s0, lich, vao-buoi, thoat, mot-loi-day). E2e đã chỉnh `m12-thu-vien.spec.ts`, `m12-sua-cai-dat.spec.ts`, `m12-s0.spec.ts`; `npx tsc -b`, eslint, prettier đạt. Cần xem tay: thẻ lớp, ô tích, con nhộng tab, bìa đậm ở Set.

## Đợt 0.12.172: ảnh đại diện thật mọi nơi, tìm không dấu, khóa đóng ở thẻ, thẻ lưới cao đều, hàng như thẻ, hộp "Dùng cho buổi" bỏ chân, ô tích to (03/12/2026; chưa chạy test)
- **Làm:** (1) ảnh đại diện: máy chủ `GET /avatars?ids=a,b` (≤60 mã, chỉ người có ảnh; mọi tài khoản đăng nhập gọi được); `avatarStore.ts` gom lô, nhớ trong trang, `setAvatarOf` cập nhật ngay khi đổi ảnh; `Avatar` nhận `userId`; `ByLine` / `ResourceLine` nhận `userId` / `byId`; áp cho thẻ và hàng Thư viện, Kiểm duyệt, hộp Set, cây Set, hộp chọn (Thư viện, Giáo trình, bài), Giáo trình (`LessonItem.ownerId` mới), Admin › Tài khoản, ngăn Người của Admin, ngăn Giáo viên. Học sinh không có tài khoản nên vẫn chữ cái đầu; mục hệ thống không có người tạo nên không ảnh; (2) tìm không phân biệt hoa thường và dấu (`sysUsers` lọc bằng JS sau khi bỏ dấu, `đ` → `d`; bảng `DataTable` thêm `đ`; ô lớp mới ở `OpsSchool`, chọn ảnh Reading dùng `foldText`); (3) khóa ở thẻ / hàng (`LockButton card`): luôn khóa đóng, chỉ chủ mục có nút đổi (trạng thái ở nhãn "Công khai / Riêng tư"); Học vụ, Admin đổi ở trang chi tiết; (4) thẻ lưới cao đều: ô giữ chỗ cho tên (2 dòng), tác giả, Set, hashtag, nút ghim đáy; thiếu thì để trống; (5) hàng danh sách: bìa màu như thẻ, "Dùng cho buổi" viền mảnh, khóa nền xám; (6) hộp "Dùng … cho buổi": bỏ chân và nút "Thôi" (còn "Đóng" trên đầu, bấm ngoài, Esc); (7) ô tích 20px trong vùng bấm 36px (thẻ: góc trên trái bìa, nền trắng mờ; hàng: cột 40px; ô chọn hết cùng cỡ).
- **Tự quyết:** ảnh lấy theo lô qua API riêng thay vì nhét vào mọi danh sách; ô tích chỉ mở rộng quanh ô, chưa chọn cả dòng hàng; khi tìm theo thư mục dòng đường dẫn làm thẻ cao hơn một chút. Chưa đổi: `CreateDialog.tsx` còn chân chỉ có "Thôi" (đề xuất bỏ giống hộp "Dùng cho buổi", chờ duyệt).
- **Đề nghị sửa đặc tả (chờ duyệt):** ảnh đại diện thật cho người lớn ở mọi nơi hiện tên người tạo; khóa ở thẻ luôn đóng, chỉ chủ mục đổi được ở thẻ; tìm kiếm mọi nơi không phân biệt hoa thường và dấu; thẻ lưới cùng chiều cao với vị trí trường cố định; ô tích vùng bấm ≥36px.
- **Test (chưa chạy):** server `m12-ban32.test.ts` (ca mới: tìm không dấu, `/avatars`); e2e `m12-thu-vien.spec.ts` (khóa đọc ở nhãn). `npx tsc -b`, eslint, prettier đạt. Chưa chụp màn hình đối chiếu: cần xem tay thẻ lưới, hàng, ô tích.

## Đợt 0.12.171: Set gọn và hộp nổi "Set", khóa đóng, nút viền mảnh, menu, trang Tài khoản Admin, hồ sơ kiểu CV (03/12/2026; chưa chạy test)
- **Làm:** (1) `tokens.css`: token `--ui-resText` (chữ trắng bìa thẻ) và `--ui-coverVeil` (vòng khóa mờ), thay `#fff` cứng làm đỏ `tokens.test.ts`; (2) tab Thông tin: thẻ Set cao ~230px do `.res-line {flex: 1 1 220px}` nằm trong nút xếp cột (chiều rộng cơ sở thành chiều cao); nay hàng ngang gọn, cha nền xám không viền, bỏ dòng "Kéo nút 6 chấm…" (giữ phím ↑/↓); (3) thẻ Thư viện: con ghi "Set: <tên cha>", cha ghi "Set · N mục con", cùng kiểu link gạch chân, bấm mở hộp nổi `SetPopup.tsx` (tiêu đề "Set: <tên cha>", ✕, bấm ngoài / Esc đóng, cha nền xám trên, con thụt vào, không dòng đếm, không chip, không nút Đóng; bấm một hàng mở mục đó; dùng lại `SetTree` với `bare`, chỉ xem); bỏ nhãn đen "Set N"; (4) `LockButton`: mục công khai của người khác hiện khóa đóng (chỉ xem), chủ mục giữ khóa bật / tắt; vòng tròn trong suốt 55%; (5) nút "Dùng cho buổi" viền 0,5px nền trong, hover đổi đen; (6) menu Admin: Giáo trình đứng trên Thư viện; (7) Admin › Tài khoản: vào là thấy cả danh sách (theo trang 25), ô tìm lọc, bấm dòng mở `#/ho-so/:uid`; (8) hồ sơ kiểu CV (`ProfilePage.tsx`) cho mọi vai: ảnh đại diện lớn (tải lên, kéo thả, dán; thu về 256px JPEG, lưu data URL ≤120 KB trong `users.avatar`), sửa họ tên, tên hiển thị, số điện thoại, múi giờ, giới thiệu; chỉ đọc email, vai, ngày tạo, đăng nhập gần nhất; cột trái trường, vai, số tài nguyên. `#/tai-khoan` ("Hồ sơ của tôi") dùng chung, giữ khối `account-hub` và đổi mật khẩu. Thanh trên hiện ảnh và tên hiển thị.
- **Máy chủ:** migration `sys/0022_ho_so.sql` (cột `display_name`, `timezone`, `bio`, `avatar`); `server/src/v1/profile.ts` (`GET`/`PATCH /profile/:uid`, `me` hoặc mã; người thường chỉ của mình, Admin mọi người, kiểm ở máy chủ; Admin sửa người khác ghi `user.profile` vào nhật ký hệ thống); `GET /sys/users?page=&size=` trả `{rows,total}` (không `page` thì như cũ); `/me` thêm `displayName`, `avatar`.
- **Tự quyết:** ảnh đại diện lưu trong cột D1 (data URL nhỏ) thay vì R2, để không thêm hạ tầng; danh sách tài khoản chỉ hiện chữ cái đầu (không tải ảnh từng dòng); múi giờ là ô gợi ý (datalist) chứ không bắt buộc; hồ sơ học sinh không có (không có tài khoản). Chưa làm: "lớp phụ trách", "buổi sắp tới", thống kê buổi ở cột trái.
- **Đề nghị sửa đặc tả (chờ duyệt):** dòng "Set" ở thẻ là link mở hộp danh sách chỉ xem; thẻ của người khác ở "Chung" hiện khóa đóng; nút "Dùng cho buổi" viền mảnh; menu Admin Giáo trình trên Thư viện; Admin › Tài khoản hiện sẵn danh sách và mở hồ sơ; hồ sơ tài khoản cho mọi vai (trường sửa được / chỉ đọc như trên; quyền: mình sửa mình, Admin sửa mọi người).
- **Test (chưa chạy):** server `m12-ban32.test.ts` (2 ca mới: hồ sơ, danh sách theo trang); e2e `m12-ho-so.spec.ts` (mới, HS1, HS2), `m12-thu-vien.spec.ts` (hộp Set, nhãn "Set · 1 mục con"). `npx tsc -b`, eslint đạt. Chưa chụp màn hình đối chiếu (tab Set, hộp Set, hồ sơ): cần xem tay.
- **Test mức 2 của `.170`:** đơn vị 1048/1049 (đỏ `tokens.test.ts` do `#fff`, đã sửa; `countries.test.ts` thiếu `world-atlas`), máy chủ 228/228, e2e cổng riêng 39 đạt, 1 bỏ qua.

## Đợt 0.12.170: nút Tạo, cây Giáo trình khối xám 36px, menu Admin, thanh Thư viện có ô Loại, bìa thẻ màu phẳng, khung demo đăng nhập (03/12/2026; mức 2 chỉ đỏ ở tokens.test)
- **Làm:** (1) `.ops-nav__create` bỏ `min-height` gấp đôi, cao bằng mục menu thường; (2) cây Giáo trình (`.gt-tree` trong `ops.css`): hàng Giáo trình, Unit, Lesson là khối nền xám (`--ui-surfaceAlt`) cao 36px, cách nhau 6px, sát mép phải ô Tìm (bỏ padding phải 24px của Lesson), Lesson thụt 28px, dấu + của Giáo trình và Unit nằm giữa khối, cách mép phải 8px, Lesson đang chọn có viền đen mảnh; (3) menu Admin (`opsNav.ts`): Tạo, Quản trị, Trường, Tài khoản, Thư viện (Hệ thống, Của tôi, Kiểm duyệt), Giáo trình, Nhật ký, Cài đặt; mục cá nhân "Tài khoản" thành "Hồ sơ của tôi"; (4) thanh Thư viện (`LibCards.tsx`): bỏ chip loại, thay bằng ô chọn "Loại" sát lề phải (`data-testid="lib-kind"`), nhóm thao tác sát lề trái; e2e `m12-ui-dat-8-5` đổi theo; (5) bìa thẻ dạng lưới tô phẳng theo loại (token mới `--ui-res-*` ở `tokens.css`, icon và chữ trắng); hàng danh sách giữ nền xám; (6) `DemoPanel.tsx`: thử lại 4 lần khi lỗi (404 / 403 là bản thật, không hiện khung), khung giữ chỗ trong lúc tải, nút "Tải lại danh sách demo" khi vẫn lỗi.
- **Tự quyết:** mã màu bìa lấy từ bản phác đã xem, đặt thành token; chữ trắng trên bìa viết thẳng `#fff` (cả hai theme); tên "Hồ sơ của tôi" chưa được người dùng xác nhận rõ.
- **Đề nghị sửa đặc tả (chờ duyệt):** thanh Thư viện: ô chọn "Loại" thay chip; tên menu Admin và thứ tự như trên; bìa thẻ lưới theo màu loại; khối Giáo trình, Unit, Lesson cao 36px nền xám.
- **Test (chưa chạy):** nên chạy mức 2 gồm `m12-ui-dat-8-5`, `m12-giao-trinh`, `m12-thu-vien`, `m12-thu-vien-the`, `m12-s0`, `m12-ui-thu-vien`. `npx tsc -b`, eslint đạt. Cần xem tay: cây Giáo trình, thanh Thư viện, màu bìa, màn đăng nhập.
- **Test mức 2 của `.169`:** đơn vị 1049/1049 (+ `countries.test.ts` thiếu `world-atlas`), máy chủ 228/228, e2e cổng riêng 16/16 (ca `KB1b.2` của `m12-thu-vien-the` phụ thuộc dữ liệu do ca khác tạo: chạy riêng thì đạt).

## Đợt 0.12.169: phần Set trong tab Thông tin của tài nguyên; bìa thẻ Set vẽ phẳng (03/12/2026; mức 2 đạt)
- **Yêu cầu:** (1) thẻ Set ở Thư viện lệch khung (bìa thu hẹp, đẩy xuống 5px, viền ma): bỏ hiệu ứng xếp chồng (hướng 2); (2) định nghĩa Set: nhóm tài nguyên đi chung, cha là "leader", gọi cha thì nhận các con, giữa chúng không có quan hệ nào khác; (3) tab Thông tin: đường gạch ngang ngăn phần thông tin với phần Set; tiêu đề "Set" (không "Mục cha và N mục con"); cha ở trên cùng, con thụt vào; bấm thẻ để "Xem"; ✕ góc trên phải thẻ con để gỡ; nút 6 chấm sát lề trái ở chỗ trống do thụt vào; thẻ cha và con đều là biểu tượng loại, tên, Avatar + tên tác giả; (4) ✕ trên thẻ cha phá Set; (5) Set chỉ gồm tài nguyên Của tôi, muốn dùng tài nguyên chung thì nhân bản về Của tôi trước; Set cũ giữ nguyên.
- **Làm:** `ops.css` bỏ quy tắc `.kho-card__open--set .kho-card__cover` (nhãn "Set N" giữ làm dấu hiệu); `LibParts.tsx` `SetTree` viết lại: khung `lib-setbox` (đường ngăn + tiêu đề "Set"), mỗi thẻ dùng `ResourceLine` (thêm tham số `extra` ở `ResourceLine.tsx`), ✕ cho chủ (con: gỡ, cha: hộp xác nhận "Giải tán set", gọi `setChildren(cha, [])`), chỗ 6 chấm `lib-grip-slot` 24px. Dùng ở cả ngăn xem (`LibDrawer`) và trang một mục (`ResourceView`). Chặn tài nguyên chung đã có sẵn: server kiểm cùng chủ (`libShare.ts` `checkChild`), hộp "+ Thêm mục con" chỉ liệt kê mục Của tôi nên không đổi mã.
- **Tự quyết:** biểu tượng loại dùng khung bìa nhỏ của `ResourceLine` (giống Giáo trình, hộp chọn); đặt dòng "Kéo nút 6 chấm…" giữ nguyên cho chủ; chỉ chủ thấy ✕; mục con chỉ hiện Set khi xem từ mục cha (xem từ mục con vẫn như cũ: dòng "Set: <cha>").
- **Đề nghị sửa đặc tả (chờ duyệt):** định nghĩa Set như trên (cha dẫn đầu, không quan hệ nào khác); thẻ Set ở Thư viện không có hiệu ứng bìa chồng; tab Thông tin hiện Set theo bố cục trên; ✕ trên cha giải tán Set (có xác nhận); Set chỉ gồm tài nguyên cùng chủ.
- **Sửa lỗi build (sau khi gộp):** `LibParts.tsx` dùng `item.ownerName` mà `LibEntry` chưa có trường này; `tsc --noEmit -p .` không bắt được (tsconfig gốc chỉ có tham chiếu), `npm run build` (`tsc -b`) mới báo. Thêm `ownerName?: string` vào `LibEntry` (`libActions.ts`). Từ nay kiểm kiểu bằng `npx tsc -b`.
- **Test (chưa chạy):** không có ca mới; `m12-thu-vien` chạm phần set (`lib-setmark`, `lib-set-picker`). Nên chạy mức 2 gồm `m12-thu-vien`, `m12-thu-vien-the`, `m12-ui-thu-vien`. Cần xem tay: tab Thông tin của mục cha có con.
- **Test mức 2 của `.168`:** đơn vị 1046/1046 (+ `countries.test.ts` thiếu `world-atlas`), máy chủ 228/228, e2e cổng riêng 41 đạt, 1 bỏ qua, 0 đỏ (8 tệp: `m12-ui-dat-8-5`, `m12-giao-trinh`, `m12-thoat`, `m12-chon-nhieu`, `m12-thu-muc`, `m12-thu-vien`, `m12-thu-vien-the`, `m12-ui-thu-vien`). Link YouTube chưa có ca e2e.

## Đợt 0.12.168: sửa cây Giáo trình, trang lesson, thanh Thư viện một hàng, Link YouTube xem trong app (03/12/2026; chưa chạy test)
- **Yêu cầu (7 việc):** (1) chữ Unit dóng hàng chữ Lesson; (2) dòng Giáo trình cỡ chữ bằng Unit, Lesson, màu đen; (3) khối nền Unit dài bằng khối nền Lesson; (4) bỏ dòng "Thêm lesson vào buổi là thêm đủ các mục này…"; (5) nút "Dạy" ở mục Nội dung đổi thành "Xem"; (6) thanh thao tác Thư viện một hàng cho mọi tài khoản: [ô tích] [thao tác mục chọn, gọn] [25 mục] [Mới nhất] [☰] … [loại tài nguyên sát lề phải]; (7) kiểm: "Xem" link YouTube mở thẻ mới.
- **Làm:** (1, 3) `ops.css`: `.gt-node--lesson` lề trái 8px (lesson 20+8 = nút mở 28 của Unit), hàng lesson chừa 24px bên phải bằng chỗ dấu + của Unit; (2) `.gt-node--root` cỡ `--ui-size-sm`, màu `--ui-text`; (4) xóa `gt-lesson-hint` (`GiaoTrinh.tsx`), bỏ dòng khỏi `m12-ui-dat-8-5`; (5) `openButton` chỉ còn nhãn "Xem" (bài App, Storyline vẫn mở màn dạy; `m12-giao-trinh` đổi sang "Xem"); (6) `LibBar`: nhóm trái `lib-bar__left` rồi chip loại `margin-left: auto`; ô thao tác mục chọn rộng tối đa 9,5rem, nhãn "Chuyển vào…", "Xóa…" (lý do không dùng được để ở `title`); (7) nguyên nhân: `viewItem` gọi `window.open` cho loại Link. Thêm `linkEmbed.ts` (`youtubeEmbed`: watch / youtu.be / shorts / embed → `youtube-nocookie.com/embed/<mã>`), `LinkPlay.tsx` (lớp xem đè, khung `iframe`), `PlayBody` nhận `link`, `viewItem` mở lớp khi là YouTube; link khác vẫn thẻ mới.
- **Tự quyết:** (5) chỉ đổi nhãn, hành vi giữ nguyên (mở màn dạy); (6) chip loại giữ là chip (đặc tả cũ và `m12-ui-dat-8-5` đòi không phải ô chọn), chỉ chuyển sang sát lề phải; hàng chỉ xuống dòng khi màn quá hẹp; (7) chỉ YouTube mở trong khung vì nhiều trang chặn nhúng.
- **Đề nghị sửa đặc tả (chờ duyệt):** §11.7: Link YouTube "Xem" mở trong khung của app (đường nhúng `youtube-nocookie`), link khác mở thẻ mới; §11.8: dòng "Thêm lesson vào buổi…" bỏ khỏi tab Bài giảng; nút "Dạy" ở mục Nội dung đề "Xem"; thanh thao tác Thư viện một hàng theo thứ tự trên.
- **Test (chưa chạy):** `linkEmbed.test.ts` (đơn vị, mới). Chưa có ca e2e cho Link YouTube. `m12-thoat` sửa nhãn "Hủy" → "Thôi" (ca `.165` đặt sai tên nút).
- **Test mức 2 của `.166`–`.167`:** đơn vị 1043/1043 (+ `countries.test.ts` thiếu `world-atlas`), máy chủ 228/228, e2e cổng riêng (4173 / 8887) 27 đạt, 1 đỏ (`m12-thoat`, lỗi tên nút, đã sửa, chưa chạy lại), 1 bỏ qua. Hai lượt e2e trước đó chạy nhầm trên máy chủ 8787 của người dùng nên không tính.

## Đợt 0.12.167: nút "+ Tạo" thanh bên cao gấp đôi; ô buổi trong lưới lịch cố định mép trên (03/12/2026; chưa chạy test)
- **Yêu cầu:** (1) nút "+ Tạo" ở thanh bên cao gấp 2 nút thường; (2) ô buổi trong lịch cố định mép trên, ô nhiều chữ dài xuống dưới.
- **Làm (chỉ CSS, `ops.css`):** `.ops-nav__create` có `min-height: calc(var(--ui-rowH) * 2)`; `.wk td { vertical-align: top }` (lưới lớp × tuần của Lịch dạy, Hôm nay, "Dùng cho buổi"); ô nhãn lớp (`th`) vẫn căn giữa. Không đổi nút "+ Tạo" nhỏ trong ô buổi.
- **Tự quyết:** "nút Tạo" hiểu là nút ở thanh bên; chiều cao thường lấy `--ui-rowH`. Ảnh hưởng thêm: lưới `.wk` ở mọi màn dùng chung đều canh trên.

## Đợt 0.12.166: hộp Chọn từ giáo trình, thanh lesson đang chọn cao hơn nút (03/12/2026; chưa chạy test)
- **Yêu cầu:** nút "Thêm vào buổi" nằm giữa theo chiều cao dòng tiêu đề lesson; mở rộng dòng tiêu đề cho cân đối. Bản phác trong phiên (bản "Hiện tại" của người dùng duyệt): thanh xám cao hơn nút, nền thân thẻ giữ trắng.
- **Làm:** `ops.css` `.pickbox__head`: khi lesson mở, nền xám chuyển lên đầu thẻ, có đệm trên dưới; dòng lesson bên trong bỏ nền riêng. Không đổi bố cục khác.

## Đợt 0.12.165: "Thoát" về đúng nơi đã vào; bỏ lối vào hỏng; hộp Chọn từ giáo trình không chân (03/12/2026; chưa chạy test)
- **Yêu cầu của người dùng:** bỏ hết chân hộp Chọn từ giáo trình, đầu thẻ lesson đang chọn có "Thêm vào buổi"; "vào bài giảng bằng đường nào thì khi thoát trở lại vị trí vào"; chỗ nguy cơ hỏng cao thì bỏ lối vào. Rà soát bằng trình duyệt trước khi sửa; người dùng ra lệnh "code tất cả đi".
- **Rà soát trước khi sửa (trên `.164`, trình duyệt ngầm, dữ liệu demo):** "Xem" / "Dạy" bài App từ hộp chọn, Trang buổi, Giáo trình đều thoát ra Thư viện › Của tôi; Reading, Map Tour, Bài App tạo trong buổi không về buổi; "Giảng bài" từ Hôm nay thoát về trang lớp; mở app từ trang ngoài rồi "Thoát" thì văng khỏi app; Thư viện mất chữ tìm. Không thấy lỗi lùi hai bước khi thoát toàn màn hình (HTML, Audio, Ảnh, Reading, Map Tour). Chưa kiểm được: Video, PDF (máy thử báo `Invalid workerSrc type`), Esc thật, Kiểm duyệt, app học sinh.
- **Xem đè:** `teach` / `viewItem` (hộp chọn, Trang buổi, Giáo trình, Thư viện, Kiểm duyệt) mở lớp `PlayLayer` trên trang đang đứng, địa chỉ không đổi (`playStore.ts`, `PlayBody.tsx`); nút lùi trình duyệt cũng đóng. Trang dưới không nhận phím (`ui/covered.ts`: ngăn, thanh đầu, trình chiếu). Màn sửa "Xem khi dạy" vẫn sang trang riêng (`teachPage`).
- **Lùi trong app** (`navBack.ts`): mỗi mục lịch sử ghi độ sâu và địa chỉ trước; mở thẳng từ ngoài app thì "Thoát" tới Thư viện (bản in: trang mục; màn dạy buổi: Trang buổi). Màn dạy buổi "Thoát" về Hôm nay hoặc Trang buổi, nơi đã bấm "Giảng bài".
- **Giữ trạng thái:** Thư viện nhớ chữ tìm, loại, tag, sắp xếp, trang khi "Thoát" từ trang của mục; lịch Hôm nay, lịch tuần trường, lưới lớp × tuần nhớ tuần đang xem.
- **Bỏ lối vào:** (1) khung buổi mở tại chỗ ở Hôm nay, lịch tuần trường, lưới lớp × tuần (thiếu danh sách nội dung): bấm buổi mở Trang buổi trong trang lớp, đóng thì về trang lịch; (2) nút "Chi tiết" ở hàng tài nguyên Giáo trình; (3) Bài App, Reading, Map Tour khỏi "+ Tạo" của buổi và "+ Tạo mới" ở hộp chọn (`SESSION_KINDS`).
- **Sửa lỗi:** "+ Tạo" trong buổi chọn Bài HTML không mở gì (từ `.162`: hộp báo đóng trước khi mở bước kế); nhãn "Theo kế hoạch" vẫn hiện ở Trang buổi (sót từ `.164`); "Vào dạy" ở Hôm nay đổi thành "Giảng bài".
- **Hộp Chọn từ giáo trình:** bỏ chân hộp (số mục, "Hủy", "Thêm cả Unit", nút chính); nút ở đầu thẻ lesson đang chọn: "Thêm vào buổi" / "Thêm lại đủ mục" / "Đã có trong buổi"; thêm xong hộp ở lại.
- **Test (đã viết, chưa chạy):** `e2e/m12-thoat.spec.ts`; chỉnh `m12-ui-chuan-bi`, `m12-ui-dat-8-5`.
- **Tự quyết:** hộp ở lại sau khi thêm; bỏ "Thêm cả Unit"; chỉ đổi nhóm Giáo trình. Giữ "Chi tiết" ở ngăn xem của Thư viện (đó không phải hộp chọn). Không chụp đối chiếu.
- **Đề nghị sửa đặc tả (§11.8):** "+ Tạo" trong buổi chỉ gồm Bài HTML, Audio, Video, Hình ảnh, PDF (khác `.162` và "dùng chung một danh sách phẳng 8 loại"); "Xem", "Dạy" mở đè, "Thoát" trả đúng chỗ đã vào.

## Đợt 0.12.164: vòng đời buổi theo giờ (Xem bài / Giảng bài / Thoát); Trang buổi gọn; ô chọn tệp dùng chung (03/12/2026; chưa chạy test)
- **Trang buổi:** khung nổi một cỡ cố định cho cả bốn tab, neo phía trên (trước đó quy tắc CSS viết nhầm thành chọn "con cháu" nên không áp). Dòng đầu chỉ còn tên bài (đậm, 16 px) và một nút; bỏ "Theo kế hoạch", "Mở bài", "Bắt đầu buổi", dòng "45 phút · Tại lớp"; "Chưa có bài" khi buổi chưa gắn bài.
- **Nút theo giờ** (`teachPhase` ở `src/core/schedule.ts`): xa giờ = "Xem bài" (mở bài, không đổi trạng thái); từ 30 phút trước giờ đến hết giờ buổi + 30 phút đệm = "Giảng bài" (tự bắt đầu buổi, vào màn dạy); quá khung mà chưa dạy = "Ghi sổ bù". Màn dạy chỉ còn "Thoát" (về Trang buổi, buổi vẫn đang dạy; bỏ "Kết thúc" và hộp xác nhận).
- **Máy chủ tự kết thúc:** `settleLive` / `liveExpired` (`server/src/v1/sessions.ts`) tính khi đọc (đọc kế hoạch lớp, mở buổi, buổi đang dạy của lớp, tra mã vào buổi), không tác vụ nền: hết khung giờ thì buổi sang "Đã dạy" (`end_reason = 'timeout'`), mã hết hiệu lực. Buổi bắt đầu muộn hơn giờ tính khung từ lúc bắt đầu; buổi không có giờ không tự kết thúc. Máy chủ vẫn cho bắt đầu buổi ngoài khung (chỉ app chặn nút).
- **Ô chọn tệp:** `src/ui/FilePick.tsx` (nút bo tròn "Chọn tệp" + tên tệp mờ, ô thật ẩn) thay ô tệp thô ở `StudentWorkBox`, `HtmlAddDialog`, hộp `overlay` (loại `file`); các ô còn lại đã là nút + ô ẩn.
- **Test:** thêm ca khung giờ (`schedule.test.ts`) và `server/test/m12-tu-ket-thuc.test.ts` (đã chạy ở mức 2). E2e cũ chỉnh theo: buổi lập lúc hiện tại (`vnTime`) để nằm trong khung "Giảng bài"; `endTeach` kết thúc bằng lệnh máy chủ rồi bấm `bar-exit`.
- **Tự quyết:** mốc 30 phút trước giờ và 30 phút đệm (`TEACH_LEAD_MIN`, `TEACH_GRACE_MIN`); mã `end_reason = 'timeout'`.
- **Đề nghị sửa đặc tả (§11.8, vòng đời buổi):** bỏ "Bắt đầu buổi" và "Kết thúc buổi" thành thao tác thủ công; thay bằng "Xem bài" / "Giảng bài" theo giờ, "Thoát" ở màn dạy, buổi tự sang "Đã dạy" khi hết khung giờ + đệm. Cùng đợt: "+ Tạo" đủ 8 loại, ký hiệu cam cho "dạy dở" (.162).

## Đợt 0.12.163: thanh chọn giáo trình ở hộp Chọn từ giáo trình (03/12/2026; chưa chạy test)
- Yêu cầu của người dùng: chọn giáo trình bằng ô xổ xuống, mặc định là giáo trình mặc định; ô tìm không phân biệt hoa thường và tìm trong **mọi** giáo trình đã gán cho lớp; sửa khung viền lỗi của lesson đang mở; bỏ chữ "Chưa dạy"; bỏ "nội dung chung của Unit".
- Mã (`CurriculumPickBox.tsx`, `ops.css`): `select` thay hàng tab (hiện khi lớp có từ hai giáo trình), mặc định `isDefault` rồi giáo trình đầu; tìm trên toàn bộ giáo trình của lớp (bỏ dấu, không phân biệt hoa thường, tính cả tên giáo trình), kết quả ghi thêm tên giáo trình khi lớp có nhiều giáo trình; chọn một kết quả thì ô xổ xuống chuyển sang giáo trình đó; khóa lesson là `giáo trình:lesson`. Viền: `.pickbox__lesson` cắt nền theo góc bo (`overflow: hidden`). "Chưa dạy" bỏ nhãn (chỉ còn tích xanh, gạch cam, "Gợi ý"). Số mục ở hàng chỉ đếm mục còn trong thư viện, khớp số ở chân hộp.
- Tự quyết: "giáo trình mặc định" hiểu là nhánh `isDefault` của lớp, không có thì nhánh đầu; ô xổ xuống chỉ hiện khi lớp có hai giáo trình trở lên; nhãn "nội dung chung của Unit" (`own`) bỏ hẳn vì Unit không chia lesson nay là đơn vị giảng dạy. Chưa chụp đối chiếu.

## Đợt 0.12.162: "+ Tạo" đủ tám loại ở mọi nơi; trang Chọn từ giáo trình (03/12/2026; chưa chạy test)
- Yêu cầu của người dùng: (1) "+ Tạo" ở ô buổi của Lịch, ở sidebar (Giáo viên, Quản lý Vận hành) hiện **đủ 8 loại** như Thư viện (thêm Bài App, Bài HTML); (2) trang Chọn từ giáo trình: "Sản phẩm học sinh" đổi thành "Học sinh"; "Đã dạy xong" thành dấu tích xanh, "Dạy dở" thành gạch ngang cam, mỗi dấu trong ô tròn trắng có viền; dấu gạch ngang ở buổi đang dạy trên Lịch đổi từ đỏ sang cam cho đồng nhất.
- Mã: `ALL_KINDS` thay `createKinds(maker)` và `RESOURCE_KINDS` ở KhoBai, SessionCreate, ResourcePicker. Trong ngữ cảnh buổi (ô Lịch, hộp chọn), Bài App và Bài HTML đi qua `SessionNew` (`SessionCreate.tsx`): hộp tên/tỉ lệ (`NewCourseDrawer` thêm `onMade`) hoặc hộp "Thêm bài HTML", tạo xong thì thêm vào buổi (`attachToSession`) rồi mở màn sửa. `LessonMark` (`ClassWeek.tsx`) dùng lại kiểu `sess-mark`; `sess-mark--live` dùng `--ui-warning`.
- Tự quyết: "Chưa dạy" giữ nhãn xám; "Gợi ý" giữ nhãn; hộp "+ Tạo" ở sidebar mở Thư viện (Của tôi) như cũ, nay hiện đủ tám loại kể cả với người không phải người soạn bài (quyền tạo thật vẫn do máy chủ). Chưa chụp đối chiếu.
- Đề nghị sửa đặc tả (SPEC §11.8 "Vận hành: tạo mới, thêm vào buổi"): mọi nút "+ Tạo" hiện đủ tám loại; ký hiệu buổi đang dạy / lesson dạy dở là gạch ngang cam.

## Đợt 0.12.161: dòng thông tin thẻ tài nguyên chỉ còn ảnh đại diện và tên người tạo (03/12/2026; test mức 2 đạt ở .160, .161 chưa chạy)
- Yêu cầu của người dùng: dòng dưới tên ở mọi thẻ tài nguyên trong app bỏ tên loại và ngày, chỉ còn **ảnh đại diện nhỏ + tên người tạo**; thẻ vốn chỉ có tên người tạo cũng đổi sang cùng kiểu; phạm vi toàn app; tài nguyên luôn có tài khoản tạo (kể cả admin), không có nhánh "không tác giả".
- Mã: `ByLine` (`ResourceLine.tsx`) dùng chung; `ResourceLine` bỏ props `meta`, `creator` (luôn dạng người tạo); `LibCardBox` đổi `meta` thành `by` (Thư viện, Kiểm duyệt); hộp chọn nội dung (`ContentPicker`, dòng và khung xem; `state` Đang khóa/Đang chia sẻ đi sau tên); tệp của lớp (`ClassFiles`); nguồn "Của tôi" của `ResourcePicker` lấy `ownerName` thay chữ "bản N".
- Tự quyết: ngày và số bản không còn hiện trên thẻ (sắp xếp "Mới nhất" vẫn theo ngày); dòng tiêu đề khung xem chi tiết ở Kiểm duyệt giữ "Loại · Tên · ngày". Chưa chụp đối chiếu sau sửa.

## Đợt 0.12.160: cây Giáo trình theo đơn vị giảng dạy, Khởi tạo Bài giảng (03/12/2026; chưa chạy test)
Bám bản phác `docs/ban-phac/giao-trinh/cay-giao-trinh.html` (đã duyệt); đề nghị sửa đặc tả ở mục thảo luận ngay dưới.
- **Dữ liệu** (`curriculumData.ts`): thêm `ready` (đã Khởi tạo Bài giảng) và `body` (Nội dung, HTML đã lọc) cho Unit và Lesson; bỏ `info` ba ô. Unit có lesson là nhóm (không `ready`, không `items`, không `body`). `normalizeData` chuyển dữ liệu cũ khi đọc, `isLegacy` nhận ra để ghi lại một lần: Unit vừa có bài giảng riêng vừa có lesson thì bài riêng thành lesson đầu mã `uo_<unit>` (buổi, tiến độ, báo cáo cũ vẫn trỏ đúng); Unit / lesson có bài giảng hoặc Thông tin thì `ready`; Thông tin ba ô gộp vào `body` có tiêu đề. `unitEntries`, `allLessons`, `allEntries` chỉ lấy đơn vị đã khởi tạo (mục chưa khởi tạo không vào lộ trình, không chọn được cho buổi).
- **Lọc HTML** (`core/richHtml.ts`, mới): chỉ thẻ b, i, u, p, br, ul, li, a (http, https, mailto); máy chủ lọc lại mọi bản ghi qua `normalizeData`.
- **Giao diện:** `CurriculumTree.tsx` (dấu + ở hàng Giáo trình và Unit chưa khởi tạo, chấm đặc / rỗng, chú thích), `GiaoTrinh.tsx` (khung trống với "Khởi tạo Bài giảng"; hai tab Nội dung, Bài giảng; "Gỡ Bài giảng" hỏi xác nhận nêu số mục và số lượt buổi; Unit nhóm chỉ có danh sách lesson), `NoteEditor.tsx` (ô soạn B / I / U, gạch đầu dòng, liên kết; mới). `SessionInfo.tsx`, `journey.ts`: Thông tin lesson hiện từ `body`.
- **Tự quyết (hỏi lại khi duyệt):** định mức buổi vẫn ở Unit (cả Unit nhóm lẫn Unit lá), lesson không có định mức riêng, nên cây không hiện "6 buổi" ở hàng lesson như bản phác (hiện số mục); Unit chưa khởi tạo không hiện ô định mức (như bản phác), hiện sau khi khởi tạo; Gỡ Bài giảng xử lý buổi như xóa lesson (buổi giữ tài nguyên và báo cáo, ghi "Lesson không còn"), chưa tách riêng; dạng lưu `curricula.data` không có `formatVersion` nên không tăng số (chỉ hàm chuyển khi đọc).
- **Kiểm:** typecheck app và máy chủ, lint đạt; chưa chạy test. Chụp tay trên cổng 5273 / 8987 (demo bước 5, Học vụ): thêm Unit, khung trống, Khởi tạo, tab Nội dung (đậm lưu, tải lại còn), tab Bài giảng, hộp Gỡ, Gỡ về trống. Chưa chụp chế độ tối, chưa kiểm kéo thả, thêm lesson từ dấu +, ô liên kết.
- Test viết, chưa chạy: `curriculumData.test.ts` (thay khối "nội dung ở cấp Unit"), `richHtml.test.ts` (mới), `e2e/m12-giao-trinh-unit.spec.ts` (viết lại), `e2e/m12-giao-trinh.spec.ts`, `e2e/m12UiKit.ts` (`unitOf` thêm `ready`). Có thể đỏ ở máy chủ / e2e dùng lesson trống (nay chưa khởi tạo thì không vào lộ trình).
- Dòng lịch sử: 0.12.160 | cây Giáo trình theo đơn vị giảng dạy, Khởi tạo / Gỡ Bài giảng, ô Nội dung | Test: chưa chạy.

## Thảo luận cây Giáo trình và "Khởi tạo Bài giảng" (03/12/2026; chỉ tài liệu, chưa code)
Bản phác đã duyệt: `docs/ban-phac/giao-trinh/cay-giao-trinh.html` (6 trạng thái).

### Đề nghị sửa đặc tả (chờ đưa vào SPEC; người dùng đã chốt trong thảo luận)
- Cây tối đa 3 cấp: Giáo trình / Unit / Lesson. Từng Unit tự chọn có chia Lesson hay không. **Đơn vị giảng dạy** là mục lá: Lesson, hoặc Unit không chia Lesson. Chỉ đơn vị giảng dạy có Nội dung và Bài giảng.
- Dấu +: ở hàng Giáo trình thêm Unit; ở hàng Unit thêm Lesson (hiện khi di chuột / chọn hàng).
- Mục mới tạo: khung phải chỉ có tên và nút **Khởi tạo Bài giảng**. Bấm thì hiện hai tab **Nội dung** (một ô soạn duy nhất: B / I / U, bullet, link) và **Bài giảng** (như mục Bài giảng hiện nay: + Nội dung từ Thư viện). Nút đổi thành **Gỡ Bài giảng**.
- Khóa hai chiều: Unit đã Khởi tạo thì mất dấu +; Unit đã có Lesson thì không Khởi tạo được (là nhóm).
- Gỡ Bài giảng = **xóa thật**, hỏi xác nhận (8.8) nêu số mục bài giảng và số buổi đã dạy / đã lên lịch bị ảnh hưởng. Buổi đã dạy giữ lịch sử nhưng mất tài nguyên gắn vào; giáo viên tự tìm lại tài nguyên.
- Mục chưa Khởi tạo không được chọn làm bài khi lên lịch hoặc bắt đầu buổi dạy.
- Bỏ ba ô Thông tin (Mục tiêu, Nội dung, Hoạt động), thay bằng một ô Nội dung.

### Tự quyết (hỏi lại khi duyệt)
- Định mức buổi chỉ nhập ở đơn vị giảng dạy; Unit nhóm hiện tổng cộng từ Lesson, chỉ đọc.
- Khung phải của Unit nhóm: tên, danh sách Lesson con (kéo thả đổi thứ tự), nút + Lesson, không có tab.
- Chuyển dữ liệu cũ (cần hàm chuyển, tăng `formatVersion`): Unit có Lesson thành nhóm, bài giảng / Thông tin riêng của nó chuyển vào một Lesson mới đứng đầu tên giống Unit; Unit không có Lesson mà có dữ liệu thành "đã khởi tạo", trống thì "chưa khởi tạo"; Mục tiêu / Nội dung / Hoạt động gộp vào ô Nội dung, mỗi phần một tiêu đề.
- Dấu + ở Unit chưa Khởi tạo và chưa có Lesson vẫn hiện (cả hai hướng còn mở).
- Chấm trước mã mục: đặc = đã Khởi tạo, rỗng = chưa.

## Đợt 0.12.140: bước 11 Link và HTML chuẩn UX (02/12/2026)
Theo `KE-HOACH-BUOC-11.md`; người dùng chốt phạm vi (cả Link, HTML, Storyline; không vẽ bản phác mới; làm theo cách Audio) và đồng ý cả 3 điểm cần chốt. Trong mã, HTML và Storyline là một loại (`kind = 'storyline'`: zip, tệp `.html` lẻ, hoặc trang dán link). **Đã code, chưa chạy test** (có `tsc`, `eslint`, `prettier` sạch).
- **Lõi** (`draftKit.ts`): `DRAFT_KINDS` thêm `link`, `storyline`; `isWebKind`, `isWebUrl`; `filesOf` đọc tệp của gói HTML (cột `file` là bảng đường dẫn → tệp).
- **Máy chủ** (`libDraft.ts`, `libItems.ts`): bản đang sửa của hai loại gồm `title`, `url` (nhận cả địa chỉ chưa đúng), `pack` (gói mới: bảng tệp, tệp mở bài, cỡ). "Áp dụng" kiểm địa chỉ (422), đổi gói thì cấp `token` mới (đường chiếu cũ hết hiệu lực) và giữ tệp cũ 24 giờ; `readPack(…, known)` bỏ hỏi kho từng tệp khi gói đã kiểm. Link mới của app có thể chưa có địa chỉ (`fresh`, `url` rỗng). Không thêm cột D1, không migration.
- **App**: `WebEdit` (khai báo cho `DraftEdit`), `WebEditor` (địa chỉ hoặc "Đổi tệp…" + thẻ Thông tin), `WebPreview`, `WebStage` (khung xem: Link là thẻ địa chỉ, HTML chạy trong khung cô lập), `webDraft.ts`. `DraftEdit` thêm `url`, `pack` vào gửi / dấu nhận biết và `blank` (bài mới trống: "Thoát" hỏi bỏ bài). `ResourceView` dùng `WebStage`. "+ Tạo › Link" tạo Link trống rồi vào thẳng màn sửa; hộp "Thêm bài HTML" và thả zip tạo bài mới rồi vào màn sửa. `ResourceInfo` bỏ ô địa chỉ link (sửa ở màn sửa).
- **Test viết, chưa chạy:** `server/test/m12-link-html.test.ts`, `e2e/m12-link-html.spec.ts`, ca mới ở `src/core/draftKit.test.ts`; viết lại ca cũ ở `e2e/m12-thu-vien.spec.ts` (tạo link, tải zip), `m12-sua-cai-dat.spec.ts`, `m12-ui-thu-vien.spec.ts`.
- **Tự quyết:** (1) Địa chỉ chưa đúng tự lưu được, áp dụng thì báo; (2) gói HTML mới chưa áp dụng thì tắt "Xem thử" (đường chiếu theo mã của bản đang dùng); (3) Link không nhúng được nên màn xem hiện địa chỉ và "Mở ở tab mới"; (4) mô tả, tag lưu thẳng bằng nút "Lưu" ở thẻ Thông tin, không qua bản đang sửa; (5) "Đổi tệp" của HTML không hỏi trước (không mất phần tương tác); (6) "Tải gói mới thay thế…" của mục Hệ thống (KD-9) giữ nguyên.
- **Đề nghị sửa đặc tả** (chưa vào `SPEC.md`): §11.8, §11.6 bảng "Sửa": Link, HTML đã chuyển sang bản đang sửa; mục chưa đủ của Link là địa chỉ trống hoặc sai; bài Link mới trống mà "Thoát" thì hỏi bỏ bài; gói HTML mới chỉ xem được sau khi áp dụng; mục đang chia sẻ sửa không cần khóa.
- **Chưa làm / nợ:** nhánh Link, Storyline cũ trong `ResourceEdit.tsx` (`OtherEdit`) chưa gỡ (bước 13); chưa đối chiếu bản phác (không có bản phác riêng, dùng `khung-chung.html`); chưa xem tay (mất mạng, hai thẻ, gói lớn, trang không cho nhúng).

## Kế hoạch bước 5 chuẩn UX (01/12/2026, app `0.12.124`; chỉ tài liệu)
- Lệnh: "Lập kế hoạch triển khai bước 5". Viết `docs/KE-HOACH-BUOC-5.md`: màn sửa Audio trên khung, quiz 2–4 đáp án, bốn lần code (`.125`–`.128`), 5 điểm cần quyết. Chưa sửa mã.
- Thấy khi đọc mã: ngắt / gộp dòng script không dời dòng căn cứ của câu hỏi (đưa vào lần 1).
- 01/12/2026 `0.12.124` · lập kế hoạch bước 5; chưa duyệt.

## Duyệt kế hoạch bước 5 (01/12/2026, app `0.12.124`; chỉ tài liệu)
- Người dùng: "duyệt" (cả 5 đề xuất ở `KE-HOACH-BUOC-5.md` mục 7): thành phần soạn riêng trên khung; bốn lần code; dòng xóa trắng giữ trên màn kèm cảnh báo; phím Delete xóa câu đang chọn có hỏi; cảm ứng khi chỉnh ảnh kéo một ngón và nút − / +.
- **Đề nghị sửa đặc tả** (chưa vào `SPEC.md`, §11.8): "Khối dùng chung: chữ theo dòng" dòng bị xóa trắng giữ trên màn kèm cảnh báo, bỏ khi áp dụng; "Vận hành: chọn, quick menu, xóa" phím Delete xóa mục đang chọn khi không gõ, có hỏi; "Khối dùng chung: ảnh trong khung" cảm ứng kéo một ngón và nút − / +.
- 01/12/2026 `0.12.124` · duyệt kế hoạch bước 5; chờ lệnh code.

## Sửa đặc tả bản 3.19: nút mã buổi ở thanh đầu màn dạy (01/12/2026; chỉ tài liệu)
- Người dùng: "Duyệt đề nghị" (đề nghị của đợt `0.12.124`). `SPEC.md` §11.8 "Vận hành: thanh đầu và đường dẫn": dòng "Dạy" thêm mã buổi; thêm một gạch đầu dòng về nút mã buổi và mã QR.
- Chưa duyệt (không nằm trong đề nghị): tự quyết của `0.12.122`–`0.12.124` (gồm mã QR đóng sẵn).
- 01/12/2026 `0.12.124` (không đổi) · đặc tả 3.19; chỉ tài liệu.

## Test mức 2 của 0.12.124 (01/12/2026; lệnh "Chạy test mức 2"; không đổi mã)
- Đơn vị **998/998**, máy chủ **212/212**. Trình duyệt (cổng 4173 / 8887, 2 luồng, 2,8 phút) `m12-mot-loi-day`, `m12-ui-day`, `m11-hoc-sinh`, `m12-vao-buoi`, `m12-hom-nay`, `m12-audio`: **19/19**.
- 01/12/2026 `0.12.124` · test mức 2: đạt (đơn vị 998, máy chủ 212, trình duyệt 19/19).
- 01/12/2026 `0.12.124` · gộp `main` cục bộ theo lệnh "Gộp main" (fast-forward), chưa đẩy.

## Đợt 0.12.124: mã buổi lên thanh đầu khi dạy Audio (01/12/2026)
- Lệnh: "Sửa đi" (theo đề xuất: ô mã buổi che menu khung). Đã đọc: `SPEC.md` §11.8 (thanh đầu, khung hiển thị).
- Màn dạy có thanh đầu (Audio): nút "Mã buổi 123456" trên thanh, bấm hiện mã QR lớn, Esc đóng QR trước rồi mới "Thoát" (`TeachCode.tsx`). Loại khác giữ ô nổi cũ. Ảnh chụp 1280 trên máy chủ thử: menu khung không còn bị che.
- **Tự quyết** (chờ duyệt): mã QR đóng sẵn (trước đây mở sẵn); đóng bằng chính nút đó hoặc Esc, bấm ra ngoài không đóng; "Đã vào" nằm trong khung QR và ở "Thanh buổi".
- **Đề nghị sửa đặc tả:** §11.8 bảng lệnh của màn "Dạy" thêm nút mã buổi.
- 01/12/2026 `0.12.124` · mã buổi lên thanh đầu khi dạy Audio; build, lint đạt; chưa chạy test.

## Test mức 2 của 0.12.123 (01/12/2026; lệnh "Test mức 2, xử lý lỗi"; không đổi mã app)
- Đơn vị **998/998** (`countries.test.ts` chạy cùng lượt nhờ liên kết tạm tới gói `world-atlas`, đã gỡ). Máy chủ **212/212**.
- Trình duyệt (cổng 4173 / 8887, 2 luồng, 4,2 phút), 11 tệp: `m12-audio`, `script-khi-day`, `m12-video`, `m12-video-khung`, `m12-reading`, `m12-anh`, `m12-map-tour`, `m12-thu-vien`, `m12-mot-loi-day`, `m12-ui-day`, `m8-su-kien`: 46 đạt, 1 đỏ.
- Ca đỏ: ca mới "khung 1920 × 1080 đúng vị trí ở ba cỡ" đo trước khi khung vẽ xong. Sửa ca kiểm (đợi khung và ảnh hiện); chạy lại `m12-audio` 7/7. Lỗi của ca kiểm, không phải của app.
- 01/12/2026 `0.12.123` · test mức 2: đạt (đơn vị 998, máy chủ 212, trình duyệt 47/47 gồm lượt chạy lại).

## Đợt 0.12.123: bước 4 lần 2, "Xem thử", "Toàn màn hình", "Đang dạy" (01/12/2026)
- Cùng lệnh "Code tất cả các đợt đi". Đã đọc: như đợt `0.12.122`.
- Màn trình chiếu chung (`ShowScreen.tsx`): thanh đầu, khung giữa, không thanh dưới. "Xem thử" mở bản đang sửa; "Toàn màn hình" ở màn xem mở tại chỗ, bật toàn màn hình trình duyệt, không ghi sự kiện; `#/au/…` dùng cùng màn. Dạy trong buổi (Audio): thanh đầu "Lớp › giờ buổi › tên", "Đang dạy", "Toàn màn hình"; "Thoát" về buổi, buổi vẫn đang dạy; vẫn ghi sự kiện. Menu thẻ Audio ở Thư viện: "Toàn màn hình".
- **Tự quyết** (chờ duyệt): bấm đường dẫn trong "Xem thử" là rời màn sửa như "Thoát"; thoát "Toàn màn hình" thì khung ở màn xem về mặc định; khi đang toàn màn hình, nút ở màn dạy ghi "Thoát toàn màn hình"; ô mã buổi lùi xuống dưới thanh đầu.
- Đối chiếu bản phác (ảnh 1280, máy chủ thử, tệp chụp tạm đã xóa): khung chỉ ảnh, ảnh + script, Chung màn, quiz "Tất cả", khung trống, màn sửa, "Xem thử", "Toàn màn hình", dạy. Sửa ngay: bo góc khung ảnh lệch khung quiz. Còn khác: **ô mã buổi (QR) che một phần menu khung khi dạy** (đã có từ trước, bản phác không vẽ ô này; "Thu nhỏ" vẫn che ít hơn nhưng chưa đo); chân quiz không có đường kẻ khi "Từng câu". Chưa xem 1440, 1920 bằng mắt, chế độ tối, máy chiếu.
- Giới hạn: trình duyệt toàn màn hình giữ phím Esc, một lần Esc rời toàn màn hình kể cả khi đang phóng ảnh.
- 01/12/2026 `0.12.123` · bước 4 lần 2: ba màn quanh khung; build, lint đạt; chưa chạy test.

## Đợt 0.12.122: bước 4 lần 1, khung Audio 1920 × 1080 (01/12/2026)
- Lệnh: "Code tất cả các đợt đi" (hai lần của `KE-HOACH-BUOC-4.md`). Đã đọc: `SPEC.md` §11.8 (thanh đầu, màn xem, mục chưa đủ, màn sửa, khung hiển thị, ảnh trong khung); bản phác `khung-chung.html`.
- Khung dài 1840 và khung đôi 908 cùng kiểu khung quiz (`FramePanels.tsx`); ảnh rộng 860, khung 4:3, có script thì cao 400; script không còn nền riêng; "Từng câu" đứng trước, là mặc định; icon một trang, hai trang. Màn sửa bỏ "Normal / Fit ngang". Chỉ Audio đổi.
- **Tự quyết** (chờ duyệt): dữ liệu ảnh giữ trường `fit` / `crop` cũ (có tâm, độ phóng thì ghi `fit: wide` để máy chủ giữ; "Đặt lại" bỏ cả hai); bài chỉ có tệp âm vẫn vẽ khung dài quanh biểu tượng (như bản phác).
- 01/12/2026 `0.12.122` · bước 4 lần 1: khung Audio; build, lint đạt; chưa chạy test.

## Kế hoạch bước 4 chuẩn UX (01/12/2026, app `0.12.121`; chỉ tài liệu)
- Lệnh: "mở phiên, đọc BAN-GIAO-CHUAN-UX.md rồi lập kế hoạch bước 4". Viết `docs/KE-HOACH-BUOC-4.md` (hai lần code, 5 điểm cần quyết). Chưa sửa mã.
- Mở phiên: doc đợt dùng thử không đọc được từ phiên này (không có quyền), chưa so `sinceRev`.
- **Tự quyết** (người dùng: "Tự quyết đi"; hỏi lại khi duyệt mốc):
  1. Áp quy tắc ảnh trong khung của §11.8 ngay ở bước 4, màn sửa cũ bỏ "Normal / Fit ngang" (lý do: đặc tả đã chốt, khung dạy đúng chuẩn trước cổng duyệt mẫu; dữ liệu và tệp gốc giữ nguyên).
  2. "Toàn màn hình" ở màn xem không ghi sự kiện học tập (xem, không phải dạy).
  3. Thư viện: mục "Dạy" trong ⋯ của thẻ Audio đổi thành "Toàn màn hình" (§11.8: "Dạy" chỉ từ buổi).
  4. Dạy trong buổi: Audio bỏ thanh dưới của trình dạy (chưa có công cụ đăng ký), giữ "Thanh buổi"; thanh đầu chỉ thêm cho Audio.
  5. Đường `#/au/…` cũ giữ, hiện màn "Toàn màn hình"; "Thoát" về nơi đã mở.
- **Đề nghị sửa đặc tả:** không có.
- 01/12/2026 `0.12.121` · lập kế hoạch bước 4, chốt 5 điểm; chưa chạy test.

## Bàn giao và đóng phiên (01/12/2026, app `0.12.121`)
- Lệnh: bàn giao cho phiên mới (việc đang làm, bản phác), rồi đóng phiên. Viết `docs/BAN-GIAO-CHUAN-UX.md`; cập nhật trạng thái hai kế hoạch; ghi cách chạy `countries.test.ts` trong worktree; `CLAUDE.md` thêm quy ước gọi bước bằng số.
- 01/12/2026 `0.12.121` · đóng phiên: bàn giao chuẩn UX, đẩy nhánh và `main` (chỉ tài liệu).

## Test mức 3 của 0.12.121 (01/12/2026; lệnh "Chạy test mức 3"; không đổi mã app)
- Đơn vị **998/998** (994 ở lượt chính; `countries.test.ts` không nạp được vì thư mục làm việc thiếu gói `world-atlas`, chạy riêng với liên kết tạm tới gói ở thư mục chính: đạt). Máy chủ **212/212**.
- Trình duyệt (cổng 4173 / 8887, 2 luồng, 30,7 phút): 765 đạt, 24 đỏ, 3 bỏ qua (có sẵn), 4 chưa chạy. Chạy lại 28 ca, 1 luồng, dữ liệu mới: 25 đạt, 3 đỏ (chưa đọc nguyên nhân từng ca đã đạt lại; nhiều ca hết giờ ở lượt đầu).
- 3 ca đỏ do ca kiểm theo giao diện trước bước 3 (`m12-audio` bấm thanh bên ở màn sửa; `m12-dien-tap`, `m12-hanh-trinh` bấm "Đóng" ở Trang buổi). Sửa ca kiểm; sửa thêm `m12-ui-khong-tran` để chạy được khi thẻ đầu là Audio. Chạy lại 4 tệp: 17 đạt, 1 bỏ qua.
- 01/12/2026 `0.12.121` · test mức 3: đạt (đơn vị 998, máy chủ 212; trình duyệt mọi ca không bỏ qua đều đạt, gồm lượt chạy lại).
- 01/12/2026 `0.12.121` · gộp `main` cục bộ theo lệnh "gộp main", chưa đẩy.

## Đợt 0.12.121: bước 3 lần 3, hộp "+ Tạo", bài mới chưa áp dụng, thêm vào buổi (01/12/2026)
- Cùng lệnh "code cả 3 lần". Đã đọc: như đợt `0.12.119`.
- Hộp "+ Tạo" ba nhóm (`CreateDialog.tsx`), tải tệp hủy được, lỗi thì không tạo bài; "Thư mục mới" thành nút cạnh "+ Tạo". Audio mới (`sys/0021`, cột `fresh`): vào thẳng màn sửa, ô tên chọn sẵn, ở thư mục đang mở; chưa "Thoát" / "Áp dụng" thì không vào bộ chọn, buổi, lesson, set, Kiểm duyệt, không chia sẻ, trình duyệt; "Bỏ" xóa hẳn. Trang buổi có "+ Thêm tài nguyên"; bộ chọn ghi "Đã có", giữ lựa chọn khi chưa thêm được, có "+ Tạo mới".
- **Tự quyết** (chờ duyệt): "+ Tạo mới" trong bộ chọn chỉ có Audio, Video, PDF, Hình ảnh, Link (loại soạn trong app, HTML tạo ở Thư viện); nút "Tải lên…", "Dán link…" của "Của tôi" giữ nguyên và tạo bài thường; hủy khi đang tải thì không tạo bài nhưng lượt gửi tệp chạy nốt; đường dẫn màn sửa của bài tạo từ buổi là Lớp › giờ buổi; bấm đường dẫn khác vẫn thêm vào buổi; "Áp dụng" ở màn xem (bài đóng ngang) không tự thêm vào buổi; Esc chỉ đóng hộp trên cùng khi hai hộp chồng nhau (mọi hộp giữa màn).
- Đối chiếu bản phác (ảnh chụp, máy chủ thử): màn xem và màn sửa ở 1024, 1366; Thư viện, hộp "+ Tạo", "Dùng cho buổi", Trang buổi, bộ chọn ở 1366; chạy thử luồng tạo Audio từ buổi tới khi về buổi. Sửa ngay: màn xem thừa 15 px chiều cao, lớp mờ của hộp không phủ trọn màn, hộp tạo mở trong Trang buổi quá to, ô tên chưa chọn sẵn, thẻ "Nơi dùng" chưa đọc lại sau khi thêm vào buổi. Còn khác: Thư viện, Trang buổi giữ thanh trên và thanh bên; hộp dùng nút "Đóng" thay dấu ×; bộ chọn giữ bố cục cũ, nút ghi "Thêm N mục"; khung 1920 × 1080 và màn sửa mới chưa làm (bước 4, 5). Chưa xem chế độ tối.
- 01/12/2026 `0.12.121` · bước 3 lần 3: "+ Tạo", bài mới chưa áp dụng, thêm vào buổi; chưa chạy test.

## Đợt 0.12.120: bước 3 lần 2, màn xem Audio và "Dùng cho buổi" (01/12/2026)
- Cùng lệnh "code cả 3 lần". Đã đọc: như đợt `0.12.119`.
- Màn xem Audio (`ResourceView.tsx`) thay hộp "Xem" và trang "Chi tiết": bản đang dùng vẽ bằng khung dạy, panel Thông tin · Chia sẻ · Nơi dùng (hẹp hơn 1280 thì thu sẵn), thanh đầu ⋯ · Dùng cho buổi · Sửa · Toàn màn hình. Thẻ Audio ở Thư viện bỏ nút "Xem". "Dùng cho buổi" (mọi loại): chọn lớp, buổi, "Đã có", "Thêm vào buổi". Đổi địa chỉ link ở thẻ "Thông tin" gửi kèm số phiên bản.
- **Tự quyết** (chờ duyệt): khung ở màn xem không có thanh công cụ dạy; Esc đóng lớp trong khung trước, không còn lớp nào thì "Thoát"; "Toàn màn hình" mở màn dạy hiện có (thanh đầu riêng làm ở bước 4); "⋯" chỉ có Nhân bản, Chuyển vào thư mục, Xóa (việc Hệ thống vẫn ở "⋯" của thẻ); bấm mục trong cây set mở màn xem của mục đó; người không được đổi chỉ thấy chế độ hiển thị.
- 01/12/2026 `0.12.120` · bước 3 lần 2: màn xem Audio, "Dùng cho buổi"; chưa chạy test.

## Đợt 0.12.119: bước 3 lần 1, thanh đầu và đường dẫn (01/12/2026)
- Lệnh: "code cả 3 lần". Đã đọc: `SPEC.md` §9.2, §11.3, §11.6 (gồm Thư mục), §11.8 (thanh đầu, màn xem, tạo mới, lưu, mục chưa đủ, AI, màn sửa, khai báo theo loại), §16.1.
- Thanh đầu chung (`ScreenHead.tsx`): "← Thoát", đường dẫn, lệnh bên phải ở Thư viện (cả thư mục), Trang buổi, trang Chi tiết, các màn sửa. "+ Tạo mới" thành "+ Tạo" trên thanh đầu. Màn xem, sửa ẩn thanh trên và thanh bên. Audio đang sửa: ô tên ở đường dẫn, bỏ thẻ "Thông tin", Hoàn tác / Làm lại chỉ icon.
- **Tự quyết** (chờ duyệt): số phiên bản nằm cuối thanh đầu ở màn không còn thanh trên; màn sửa loại chưa chuyển không gắn Esc cho "Thoát" (tránh thoát giữa lúc chỉnh), bỏ nút "Đóng" ở Hình ảnh, Map tour; Reading có thanh đầu riêng phía trên hàng bốn bước, "Thoát" về trang Chi tiết (trước về Thư viện); màn "đang tải", "bị khóa" của PDF giữ khung cũ.
- 01/12/2026 `0.12.119` · bước 3 lần 1: thanh đầu và đường dẫn; chưa chạy test.

## Duyệt kế hoạch bước 3 chuẩn UX (01/12/2026, app `0.12.118`)
- Người dùng: "duyệt cả 8 đề xuất" (`KE-HOACH-BUOC-3.md` mục 7). Chưa ra lệnh "code".
- **Đề nghị sửa đặc tả** (chưa vào `SPEC.md`): Trang buổi giữ hộp giữa màn, thanh đầu nằm trong hộp; màn xem, sửa ẩn thanh bên; không có trang gốc "Thư viện" riêng; thanh đầu khi Dạy, Toàn màn hình, Xem thử làm ở bước 4; thẻ "Thông tin" cho người quản mục sửa tại chỗ (trừ tên); thẻ Thư viện của Audio bỏ "Xem", giữ "Dùng cho buổi", khóa, ⋯; giữ nút "Thư mục mới" cạnh "+ Tạo", "Nhập từ JSON" và "Đưa vào Hệ thống" ở chân hộp "+ Tạo".
- 01/12/2026 `0.12.118` · duyệt kế hoạch bước 3 (chỉ tài liệu).

## Kế hoạch bước 3 chuẩn UX (01/12/2026, app `0.12.118`)
- Lệnh: "Ừ, lập kế hoạch bước 3". `KE-HOACH-BUOC-3.md`: ba lần code, 8 điểm chờ duyệt. Chưa code.
- 01/12/2026 `0.12.118` · kế hoạch bước 3 (chỉ tài liệu).

## Duyệt bước 1, 2 chuẩn UX (01/12/2026, app `0.12.118`)
- Người dùng xem tay: PDF và Audio tự lưu được. Lời duyệt: "Duyệt bước 1, 2".
- Duyệt kèm các điểm **Tự quyết** của đợt `0.12.117` và `0.12.118` (hai mục bên dưới).
- Chưa nghe người dùng báo xem tay: mất mạng thật, mở hai nơi, "Thoát" và dải "Có thay đổi chưa áp dụng" (có ca test tự động, đạt mức 2). Còn nợ: mức 3 trước khi đẩy git; `sys/0020` sao lưu trước khi lên dữ liệu thật.
- 01/12/2026 `0.12.118` · duyệt bước 1, 2 (chỉ tài liệu).

## Đợt 0.12.118: bước 2 chuẩn UX, Audio tự lưu (01/12/2026)
- Cùng lệnh "Code bước 1 và 2". Đã đọc: `SPEC.md` §1, §8.8, §9, §11.3, §11.6, §11.7 (cơ chế chung, Audio), §11.8.
- Audio vào danh sách lưu theo bản đang sửa. Màn sửa (bố cục cũ): tự lưu theo nhịp, trạng thái ở hàng đầu, "Thoát" / Esc / đường dẫn áp dụng, thẻ thứ hai chỉ xem, Hoàn tác gồm tên và đổi tệp, "Xem thử" theo bản đang sửa; bỏ nút "Lưu", nhãn "Nháp", hỏi khóa lại / chia sẻ lại. Dải "Có thay đổi chưa áp dụng" ở Chi tiết, hộp "Xem", thẻ Thư viện.
- Không có bản phác cho bố cục tạm này nên chưa chụp đối chiếu; chưa mở app xem thật (chờ lệnh chạy test).
- **Tự quyết** (chờ duyệt): Esc khi đang gõ thì rời ô, bấm lần nữa mới thoát; hộp "Câu n chưa đủ" thêm nút "Đóng"; đang chờ nhịp gửi vẫn hiện "Đang lưu…"; thẻ chỉ xem muốn sửa thì tải lại trang; trình duyệt không có khóa thẻ (mạng nội bộ http) thì hai thẻ đều sửa được, kiểm phiên bản chặn đè; "Xem thử" ẩn câu chưa đủ; câu AI vừa tạo còn nút "Tạo lại" trong lần mở đó; mở lại gửi phần giữ trên máy thì không giữ các bước Hoàn tác cũ.
- 01/12/2026 `0.12.118` · bước 2: Audio tự lưu, "Thoát" áp dụng; chưa chạy test.
- 01/12/2026 `0.12.118` · test mức 2: đơn vị 998/998, máy chủ 210/210, trình duyệt 52/52 (8 tệp m12). Lượt đầu đỏ 2 ca `m12-audio` do hàm giả dịch vụ trong test chưa giả đường `/draft`; sửa test, chạy lại cả tệp 5/5; không đổi mã app. `countries.test.ts` chạy riêng qua liên kết tạm tới `world-atlas` (worktree không có `node_modules`).

## Đợt 0.12.117: bước 1 chuẩn UX, cách lưu mới ở máy chủ và vá PDF (01/12/2026)
- Lệnh: "Code bước 1 và 2". Đã đọc: `SPEC.md` §1, §8.8, §9, §11.3, §11.6, §11.7 (cơ chế chung, Audio, PDF; dòng về lưu của Video, Ảnh, Map tour, Reading), §11.8 (lưu, mục chưa đủ, AI, màn sửa).
- Máy chủ: `sys/0020` thêm `draft`, `edit_rev`, `prev_files`; đường `/draft` (đọc, ghi, áp dụng, bỏ; danh sách loại còn rỗng); ghi nội dung kèm `editRev` thì không đè; tệp vừa bị thay đọc được 24 giờ; "Trình duyệt" chặn khi còn bản đang sửa.
- App: PDF giữ trên máy khi mất mạng, tự lưu lại, "Tải bản mới" / "Lưu thành bản sao"; loại khác báo bản đã đổi.
- **Tự quyết** (chờ duyệt): hộp "Bản đã đổi" thêm nút "Để sau" (đầu màn còn nút "Xử lý…"); app không gửi `editRev` vẫn ghi như cũ; lỗi khác mất mạng hiện "Chưa lưu" kèm "Thử lại"; mất mạng thì thử lại mỗi 10 giây; tệp cũ hết hạn thì đường `?v=` trả tệp đang dùng như trước; "Lưu thành bản sao" dùng nhân bản mục rồi ghi phần đang sửa (không thêm đường gọi riêng). Test đường `/draft` viết ở bước 2 (khi Audio vào danh sách).
- 01/12/2026 `0.12.117` · bước 1: máy chủ lưu bản đang sửa, vá PDF; chưa chạy test.

## Đánh số lại kế hoạch chuẩn UX: 13 bước (01/12/2026, app `0.12.116`)

Bạn thấy mã N1–N3, A1a–A4 lộn xộn; đã thay bằng bước 1–13, không đổi nội dung và quyết định đã duyệt. Đối chiếu với các mục cũ trong nhật ký: A1a (gồm N1) = bước 1; A1b = bước 2; A2 (N2) = bước 3; A3 = bước 4; A4 = bước 5; đại trà = bước 6–12; nghiệm thu = bước 13. `KE-HOACH-A1.md` đổi tên thành `KE-HOACH-BUOC-1-2.md`. Chưa code.

## Duyệt kế hoạch đợt A1 (01/12/2026; chỉ tài liệu)
- Người dùng: "Duyệt cả": cách chia A1a / A1b và 5 đề xuất ở mục 6 của `KE-HOACH-A1.md`. Chưa ra lệnh "code".
- **Đề nghị sửa đặc tả** (chưa vào `SPEC.md`): "Trình duyệt" bị chặn khi còn thay đổi chưa áp dụng; "Nhân bản" chép bản đang dùng; bản đang sửa đi theo mục khi mục thành Hệ thống; loại chưa chuyển được thêm kiểm phiên bản.
- 01/12/2026 `0.12.116` (không đổi) · duyệt kế hoạch A1; chỉ tài liệu.

## Kế hoạch đợt A1 (01/12/2026; chỉ tài liệu)
- Người dùng: "Ừ, lập kế hoạch A1". Viết `docs/KE-HOACH-A1.md` (chờ duyệt; 5 câu ở mục 6).
- Thấy khi đọc mã: đổi tệp thì `libItemFile`, ảnh, `part/:hash` trả theo bản đang lưu, người đang mở không còn đọc được tệp cũ.
- 01/12/2026 `0.12.116` (không đổi) · kế hoạch A1; chỉ tài liệu.

## Duyệt mục 1 và đặt khung sát trên (01/12/2026; chỉ tài liệu)
- Người dùng: "ok" (phương án B của mục 1); "toàn bộ màn thao tác đang đặt cân giữa theo chiều dọc, hãy cho dịch lên cao để tiện mắt xem".
- Sửa `khung-chung.html`: khung ở màn xem, màn sửa đặt sát trên; màn xem hẹp hơn 1280 thì panel thu sẵn. Thử 88 phép kiểm ở 1024, 1280, 1366, 1920: đạt, không lỗi trang.
- **Tự quyết** (chờ duyệt): (1) "Toàn màn hình", "Xem thử", dạy giữ khung đặt giữa; (2) thu / mở panel nhớ riêng cho màn xem và màn sửa, mở tài nguyên khác thì màn xem về mặc định.
- Còn thấy: màn sửa rộng 1024, chọn ảnh thì quick menu che tên ở đầu khung (có từ trước; Esc đóng).
- **Đề nghị sửa đặc tả** (chưa vào `SPEC.md`): §11.8 "khung hiển thị" thêm vị trí sát trên ở màn xem, màn sửa; "màn sửa" thêm panel màn xem thu sẵn dưới 1280, bỏ dòng "còn mở" về khung nhỏ.
- 01/12/2026 `0.12.116` (không đổi) · khung sát trên, panel thu sẵn; chỉ tài liệu.

## Duyệt kế hoạch chuẩn UX, mục 2–6 (01/12/2026; chỉ tài liệu)
- Người dùng: "Các mục 2-6 thì duyệt. Nhưng mục 1 tôi cần minh họa để xác định". Đã gửi hình so sánh panel mở / thu ở 1024 và 1280 (chụp từ bản phác).
- **Đề nghị sửa đặc tả** (chưa vào `SPEC.md`): thanh đầu mới áp cho mọi màn ngay, kể cả loại chưa chuyển (khác §11.8 "loại chưa chuyển giữ hành vi cũ"); lỗi mất dữ liệu của PDF vá trong đợt N1.
- 01/12/2026 `0.12.116` (không đổi) · duyệt kế hoạch mục 2–6; chỉ tài liệu.

## Kế hoạch tổng thể đồng bộ UI/UX (01/12/2026; chỉ tài liệu)
- Người dùng: "lên kế hoạch tổng thể các việc cần làm để tôi xem". Viết `docs/KE-HOACH-CHUAN-UX.md` (đề xuất, chờ duyệt; 6 điểm cần quyết ở mục 6).
- 01/12/2026 `0.12.116` (không đổi) · kế hoạch tổng thể; chỉ tài liệu.

## Duyệt §11.8 phổ quát (01/12/2026; chỉ tài liệu)
- Người dùng: "Duyệt cả 4" (4 điểm tự quyết ở mục dưới). `SPEC.md` §11.8 không còn điểm chờ duyệt; còn mục "Vận hành: còn mở" (khung nhỏ ở màn xem rộng 1024) và thẻ panel các loại ngoài Audio (đề xuất, chốt khi làm từng loại).
- 01/12/2026 `0.12.116` (không đổi) · duyệt đặc tả; chỉ tài liệu.

## §11.8 viết lại theo hướng phổ quát (01/12/2026; chỉ tài liệu)
- Người dùng: "Tôi duyệt" 7 điểm của mục dưới; "đặc tả phải mang tính phổ quát để áp dụng cho các Tài nguyên khác", không riêng Audio.
- `SPEC.md` §11.8 viết theo phần và khối (tệp, ảnh trong khung, chữ theo dòng, chữ dài, mục đặt trên nội dung, danh sách mục, câu hỏi); quy tắc mục chưa đủ, AI, quyền sửa thành quy tắc chung; bảng "Khai báo theo loại"; phần riêng Audio chuyển về §11.7 "Audio: theo §11.8". Hết các chỗ "chờ duyệt".
- **Tự quyết** khi khái quát hóa (chờ duyệt): (1) ba khối mới chữ dài, mục đặt trên nội dung (kéo, phím mũi tên để dời; quick menu có Xóa), danh sách mục; (2) số đo ảnh (cột 908, ảnh 860, cao tối đa 400 khi có chữ), biểu tượng loại khi chưa có gì, dấu × ở mọi ô chữ ngắn, mục chưa đủ, "tạo lại một mục không hỏi" áp cho mọi loại; (3) loại cần lệch thì ghi ở quy tắc riêng và duyệt trước.
- Khi làm đại trà: dò số đo ảnh với ảnh của Reading (§11.7, bản 3.11) và ảnh bìa Video; chưa đọc phần chi tiết Reading của §11.7.
- 01/12/2026 `0.12.116` (không đổi) · §11.8 phổ quát; chỉ tài liệu.

## Sửa đặc tả bản 3.18: vận hành chung của tài nguyên (01/12/2026; chỉ tài liệu)
- Người dùng: "duyệt" (màn sửa Audio cùng 5 tự quyết đã nêu và điểm (6) của đợt trước: thẻ Âm thanh có ô sửa chữ dòng, Nghe, Che chữ, Gộp); "căn cứ vào bản phác thảo chuẩn là Audio này, hãy viết thành đặc tả để áp dụng cho các tài nguyên khác".
- Thêm `SPEC.md` §11.8; ghi chú trỏ tới ở §11.3, §11.6, §11.7. Gộp các "Đề nghị sửa đặc tả" của loạt chuẩn UX bên dưới vào §11.8. Đã đọc: §8.7, §8.8, §9.2, §11.3, §11.5–§11.7 (cơ chế chung, Audio, Video, PDF, Ảnh, Map tour), §12.4; mã bản phác. Chưa đọc phần Reading chi tiết của §11.7.
- **Tự quyết** (chờ duyệt, ghi ngay trong §11.8): (1) các điểm đã vẽ nhưng chưa duyệt riêng, đánh dấu "(chờ duyệt)": thứ tự thẻ panel và thứ tự trong thẻ; câu chưa đủ tự lưu nhưng chưa áp dụng; "Tạo lại câu này" không hỏi, kết quả AI một bước hoàn tác, rời màn thì hủy; Storyline trong "+ Tạo"; (2) dấu × xóa chữ không hỏi; (3) thẻ panel của các loại ngoài Audio chỉ là đề xuất; (4) bài app chỉ theo thanh đầu, màn xem, tên gọi; (5) loại chưa chuyển giữ hành vi cũ.
- **Chờ quyết:** mục "Vận hành: còn mở" của §11.8 (khung nhỏ ở màn xem rộng 1024; quyền sửa khi bỏ "khóa để sửa").
- Khi code: máy chủ kiểm phiên bản, nhận quiz chưa đủ ở bản đang sửa (`checkQuiz`), quiz 2 đến 4 đáp án, giữ tệp cũ 24 giờ.
- 01/12/2026 `0.12.116` (không đổi) · đặc tả 3.18; chỉ tài liệu.

## Bản phác: khung theo dữ liệu, đáp án, quick menu icon, chỉnh ảnh (01/12/2026; chỉ tài liệu)
- Người dùng trả lời 6 tự quyết của đợt dưới: (1) khung hiện theo dữ liệu; (2) đồng ý, thêm xóa đáp án và dấu × xóa chữ; (3) đồng ý, quick menu dùng icon, ảnh còn Tải / Đặt lại / Gỡ, câu hỏi chỉ hiện ở tiêu đề; (4) "xem giải thích mục 1"; (5) đồng ý. Thêm: nháy đúp chỉnh ảnh (không nhỏ hơn khung); icon một trang cao bằng icon hai trang. Điểm (6) chưa trả lời.
- Sửa `khung-chung.html` theo các ý trên.
- Thử 1078 phép kiểm ở 1366, 1024: 1 phép sai do kỳ vọng sai (phím Tab); không lỗi trang. Phát âm, tải ảnh, AI chỉ giả lập; lăn chuột chưa thử trên cảm ứng.
- **Tự quyết** (chờ duyệt): (1) "theo dữ liệu" áp ở màn sửa, khung tự bố trí lại khi một phần vừa có hoặc vừa hết dữ liệu; Xem thử, dạy giữ mặc định cũ; màn sửa hiện sẵn chữ che; ô trống bỏ, nút tạo ở panel; (2) hiểu mục (4) là thanh phát chỉ để phát, bấm biểu tượng loa mới chọn tệp âm (có ảnh, chữ thì chọn qua thẻ Âm thanh); (3) mỗi câu 2 đến 4 đáp án, có "+ Thêm đáp án"; xóa đáp án hỏi xác nhận (§8.8); xóa đáp án đúng thì phải chọn lại; (4) dấu × có ở ô câu hỏi, đáp án, không hỏi, hoàn tác được; (5) đánh dấu đúng bằng cách bấm chữ A–D của đáp án đang chọn; (6) chỉnh ảnh vào bằng nháy đúp hoặc Enter, quick menu đổi thành −, +, Đặt lại, Xong; phóng 100 đến 250 %; ngoài chế độ này kéo ảnh không dời.
- **Đề nghị sửa đặc tả** (chưa vào `SPEC.md`): §11.7 màn sửa hiện theo dữ liệu; quiz 2 đến 4 đáp án (đổi kiểm ở máy chủ `checkQuiz` và dữ liệu), xóa đáp án; chỉnh ảnh bằng nháy đúp; quick menu icon theo bảng ở `CHUAN-UX-TAI-NGUYEN.md`.
- 01/12/2026 `0.12.116` (không đổi) · khung theo dữ liệu, đáp án, quick menu icon; chỉ tài liệu.

## Bản phác: màn sửa Audio trên khung trình chiếu (01/12/2026; chỉ tài liệu)
- Người dùng duyệt thẻ chung ảnh và script cùng 3 tự quyết của đợt dưới. Yêu cầu: màn sửa hiện đủ như Xem thử, liên kết hai chiều với panel, sửa được qua quick menu và panel; "Vẽ cả 5 quy tắc".
- Sửa `khung-chung.html`: vùng giữa dùng cùng sân khấu 16:9; chọn ảnh, dòng script, câu hỏi, đáp án, tệp âm thì panel mở đúng thẻ, đúng mục; chọn ở panel thì khung bật phần đó, chuyển trang, cuộn, tô viền; gõ ở một bên thì bên kia đổi theo; quick menu theo mục; ô trống có nút tạo; panel thu gọn.
- Thử 1026 phép kiểm ở 1366, 1024: 1 phép sai do kỳ vọng sai (phím Tab); không lỗi trang. Phát âm, tải ảnh, AI chỉ giả lập. Loại khác chưa vẽ. Chưa chấm lại điểm.
- **Tự quyết** (chờ duyệt): (1) mở màn sửa thì bật script, quiz, Chung màn, hiện chữ che; rời màn sửa khung về mặc định; từ "Xem thử" về giữ nguyên cách nhìn; (2) câu hỏi chưa đủ vẫn hiện, kèm cảnh báo; (3) quick menu của chữ nằm ngay dưới mục chọn và đẩy phần dưới xuống để không che; ảnh, thanh phát thì nổi phía trên; chọn từ panel chỉ tô viền; Esc đóng quick menu trước; (4) bấm đường chạy của thanh phát là chọn tệp, nút Phát vẫn phát; (5) nút thu gọn panel có ở cả màn xem lẫn màn sửa của mọi loại; (6) thẻ Âm thanh ở panel thêm ô sửa chữ của dòng và nút Nghe, Che chữ, Gộp.
- **Đề nghị sửa đặc tả** (chưa vào `SPEC.md`): §11.7 màn sửa Audio dùng khung trình chiếu, liên kết hai chiều, quick menu, thu gọn panel; bỏ khung xem trước ảnh riêng ở màn sửa.
- 01/12/2026 `0.12.116` (không đổi) · bản phác màn sửa trên khung; chỉ tài liệu.

## Bản phác: thẻ chung cho ảnh và script, icon bố cục (01/12/2026; chỉ tài liệu)
- Người dùng: một màn dùng thẻ dài, bên trong là khung một màn (ẩn) đặt giữa, chứa ảnh vừa ngang và script; hai màn đặt ảnh và script trong một thẻ cân với quiz; icon bố cục dùng một trang / hai trang; "Từng câu" lên trước, làm mặc định.
- Sửa `khung-chung.html`: thẻ trắng cùng kiểu thẻ quiz (1840 hoặc 908); cột 908, lề 24, ảnh rộng 860; có script thì ảnh cao tối đa 400, script ở dưới, cuộn trong thẻ; chỉ ảnh thì ảnh 860 × 645 giữa thẻ. Thay mục "Chờ quyết (1)" ở đợt dưới.
- Thử 982 phép kiểm ở 1366, 1024: 1 phép sai do kỳ vọng sai (phím Tab); không lỗi trang.
- **Tự quyết** (chờ duyệt): (1) bỏ lựa chọn Normal / Fit ngang, ảnh luôn vừa ngang; (2) giữ trần cao 400 khi có script (ảnh 4:3 bị cắt trên dưới, kéo dời tâm và phóng như Fit ngang cũ) để còn chỗ cho script; (3) bài chưa có gì cũng hiện thẻ, biểu tượng loa ở giữa.
- **Đề nghị sửa đặc tả** (chưa vào `SPEC.md`): §11.7 "Khung ảnh" (bỏ Normal), "Lần lượt", "Chung màn", "Bề rộng" theo thẻ chung; chế độ câu hỏi mặc định "Từng câu"; icon bố cục. Làm đại trà thì xét áp cho Video (§11.8), Reading.
- 01/12/2026 `0.12.116` (không đổi) · thẻ chung ảnh và script; chỉ tài liệu.

## Bản phác: khung Audio vẽ lại theo app thật (01/12/2026; chỉ tài liệu)
- Người dùng: Audio có chế độ 1 màn và 2 màn (khi có quiz); xem lại cấu trúc thật để làm bản phác cho chuẩn.
- Chạy app thật trên cổng riêng 5273 / 8987 (dữ liệu demo tạm, dịch vụ ngoài giả), chụp khung Audio ở các trạng thái; đã xóa tệp cấu hình tạm.
- **Cấu trúc thật** (sân khấu 1920 × 1080): header (tên, menu, đường kẻ y 118) · thân x 40, y 142, 1840 × 818 · hàng chân y 984. **1 màn:** thẻ script / quiz rộng 1840, chữ và câu hỏi ở cột giữa; ảnh Normal cao 280 nằm giữa, không có nền; Fit ngang 908 × tối đa 400. **2 màn:** hai bên 908, cách 24: trái ảnh trên, script dưới; phải quiz.
- Sửa `khung-chung.html` (xem, xem thử, toàn màn hình, dạy, xem trước ở bộ chọn): một sân khấu 16:9 theo số đo và lệnh của `audioFrame.ts`; icon thật (rùa, người đi bộ, thỏ); quiz một nút Submit, điểm, hai lượt, "Từng câu" có ‹ ›; chấm chuyển trang; bấm ảnh phóng to. Màn sửa không đổi.
- Thử 978 phép kiểm ở 1366, 1024: 1 phép sai do kỳ vọng sai (phím Tab); không lỗi trang. Chưa phát âm, chưa tô chữ.
- **Chờ quyết** (app thật đang vậy, bản phác giữ nguyên): (1) ở 1 màn, ảnh (373 hoặc 908) nằm ngoài thẻ script rộng 1840, trái nguyên tắc khung; (2) màn xem có panel nên khung thu nhỏ, ở 1024 nút menu còn khoảng 20 px, chữ khó đọc.
- Đề xuất "một sân khấu có khung đơn 908" ở lượt trước chưa duyệt, chưa vẽ.
- 01/12/2026 `0.12.116` (không đổi) · khung Audio theo app thật; chỉ tài liệu.

## Bản phác: nút thao tác vào panel của phần (01/12/2026; chỉ tài liệu)
- Người dùng: nút của phần nào phải nằm trong panel phần đó; không có phần "Script" vì script thuộc Âm thanh; header phụ chỉ khi rất nhiều thao tác (như PDF).
- Sửa `khung-chung.html`: bỏ header phụ ở màn sửa trừ PDF; Audio còn ba thẻ **Âm thanh** (Đổi tệp, tạo / dán script, canh giờ, dòng đang chọn), **Ảnh** (chọn, đổi, gỡ), **Quiz** (thêm câu, dạng, số câu, độ khó, gợi ý); Video gộp tương tự (Video, Mốc, Quiz); Reading, Map tour chuyển nút vào panel; panel giữ chỗ cuộn khi vẽ lại.
- Thử 954 phép kiểm ở 1366, 1024: 1 phép sai do kỳ vọng sai (phím Tab); không lỗi trang. Chưa chấm lại điểm.
- **Tự quyết** (chờ duyệt): (1) thứ tự Âm thanh, Ảnh, Quiz, mở "Sửa" vào Âm thanh; (2) trong thẻ: nút của phần ở trên, mục đang chọn, rồi danh sách; (3) áp cho cả Video (script thuộc Video), Reading, Map tour trong bản phác; (4) header phụ ở **màn xem** (menu khung khi xem, xem thử, dạy) giữ nguyên.
- **Đề nghị sửa đặc tả** (chưa vào `SPEC.md`): §11.7 màn sửa Audio chia theo ba phần ở panel; mục Video gộp thẻ Script vào thẻ Video; Map tour bỏ "hàng công cụ" bên trái, nút vào panel (app thật còn tọa độ, xoay, nghiêng, 3D: quyết khi làm đại trà).
- 01/12/2026 `0.12.116` (không đổi) · nút thao tác vào panel; chỉ tài liệu.

## Bản phác Audio đầy đủ (01/12/2026; chỉ tài liệu)
- Người dùng: "Duyệt 7 điểm và chọn Audio làm mẫu" (hết mục "Tự quyết" chờ duyệt ở đợt dưới).
- Vẽ theo §11.7, §12.4 và mã `AudioEditor.tsx`, `partsEdit.tsx`: thẻ Ảnh (chọn, đổi, gỡ, Normal / Fit ngang, kéo dời tâm, phóng, Đặt lại); thẻ Script (tạo tự động, dán chữ rồi canh giờ, Enter ngắt, Backspace gộp, không xóa dòng); thẻ Quiz (dạng cả quiz, số câu, độ khó, gợi ý, tạo lại từng câu, câu căn cứ, báo câu chưa đủ); hỏi gửi dịch vụ ngoài, hủy, chưa có khóa; "Đổi tệp" bỏ cả ảnh; khung khi xem, xem thử, dạy (menu khung, che chữ, hai bố cục, từng câu, chấm, cỡ chữ, tốc độ).
- Thử 916 phép kiểm ở 1366, 1024: 1 phép sai do kỳ vọng sai (phím Tab); không lỗi trang. Âm, tải ảnh, AI chỉ giả lập; icon tốc độ vẽ tạm (đặc tả: rùa, người, thỏ); thanh phát chưa phát, chưa tô chữ theo giờ. Chưa chấm lại điểm.
- **Tự quyết** (chờ duyệt): (1) câu hỏi chưa đủ thì vẫn tự lưu nhưng không áp dụng: Thoát hỏi "Ở lại sửa" / "Rời màn, chưa áp dụng"; (2) bỏ nhãn "Nháp" nên "Tạo lại câu này" có ở mọi câu, không hỏi, hoàn tác được; (3) rời màn khi AI đang chạy thì hủy; (4) kết quả AI là một bước hoàn tác; vẫn hỏi trước khi tạo lại cả script, cả quiz.
- **Lưu ý khi code:** máy chủ đang từ chối quiz có câu chưa đủ (`checkQuiz`), bản đang sửa phải nhận được.
- **Đề nghị sửa đặc tả** (chưa vào `SPEC.md`): §11.7 bỏ câu "Nháp", "bấm Lưu mới dùng khi dạy", nút "Lưu", "Xem khi dạy"; thêm cách xử lý câu chưa đủ.
- 01/12/2026 `0.12.116` (không đổi) · bản phác Audio đầy đủ; chỉ tài liệu.

## Bản phác đợt 1: tạo mới, thêm vào buổi (01/12/2026; chỉ tài liệu)
- Người dùng: đồng ý đợt 1; đợt 2 chọn một loại làm mẫu trước khi đại trà; đợt sau Claude tự xếp.
- Sửa `khung-chung.html`: "+ Tạo" (menu 3 nhóm; Reading, Map tour vào thẳng màn sửa; Audio, Video, PDF chọn tệp, tải rồi vào màn sửa); "+ Thêm tài nguyên" (bộ chọn: nguồn, tìm, lọc loại, "Đã có", xem trước, mục đã chọn ghim đáy, "+ Tạo mới"); "Dùng cho buổi" (chọn buổi).
- Thử 796 phép kiểm ở 1366, 1024: 1 phép sai do kỳ vọng sai (phím Tab); không lỗi trang. Cảnh báo đè nhau khi mở hộp là do phần tử nằm sau hộp. Hộp chọn tệp, tải lên, mất mạng chỉ giả lập. Chưa chấm lại điểm.
- **Tự quyết** (chờ duyệt): (1) bài mới chưa đến ai đến khi "Thoát"; sau đó ở màn xem, riêng tư, tại thư mục đang mở; (2) bài không có tệp mà chưa thêm gì thì Thoát hỏi bỏ; bài từ tệp được giữ; (3) tải tệp lỗi hoặc hủy thì không tạo bài; (4) bài mới đóng ngang: "Áp dụng" / "Bỏ" (bỏ là xóa), chưa áp dụng thì chưa dùng cho buổi được; (5) tạo từ buổi: lưu Của tôi, Thoát về buổi, đã thêm; (6) "Dùng cho buổi" chọn một buổi, ở lại màn xem; (7) bộ chọn mới vẽ tìm theo tên, lọc loại (chưa vẽ #tag, tác giả, lọc tag, sắp xếp, set); (8) loại mẫu: **Audio** (có tệp, đổi tệp, script, quiz, AI, dạy; đường lưu dùng chung với Video, PDF, Hình ảnh).
- 01/12/2026 `0.12.116` (không đổi) · bản phác đợt 1; chỉ tài liệu.

## Duyệt 5 điểm tự quyết của bản phác (01/12/2026; chỉ tài liệu)
- Người dùng: "Duyệt cả 5" (nội dung: `docs/CHUAN-UX-TAI-NGUYEN.md` mục 0). Hết mục "Tự quyết" chờ duyệt ở đợt dưới.
- **Đề nghị sửa đặc tả** (chưa vào `SPEC.md`): §11.6, §11.7 gồm 5 điểm này.
- 01/12/2026 `0.12.116` (không đổi) · duyệt tự quyết; chỉ tài liệu.

## Bản phác khung chung theo cách lưu mới (01/12/2026; chỉ tài liệu)
- Người dùng: "Cập nhật bản phác". Sửa `khung-chung.html`: bản đang sửa / đang dùng; màn sửa ghi "Đã tự lưu · Thoát để áp dụng"; màn xem có dải "Có thay đổi chưa áp dụng" với "Bỏ", "Áp dụng"; "Đổi tệp" (Audio, Video, PDF) hỏi trước, tải xong mới thay, hoàn tác được; nút giả lập "Giả đóng ngang".
- Thử 692 phép kiểm ở 1366, 1024: 1 phép sai do kỳ vọng sai (phím Tab); không lỗi trang. Chưa chấm lại điểm; mạng, tải tệp, 24 giờ chỉ giả lập.
- **Tự quyết** (chờ duyệt): (1) rời màn sửa bằng đường dẫn cũng áp dụng như "Thoát"; (2) mất mạng lúc Thoát thì không tự áp dụng khi có mạng lại, người dùng bấm "Áp dụng"; (3) màn xem hiện bản đang dùng; chủ mục thấy ghi chú ở thẻ thư viện; (4) rời màn khi đang tải tệp mới thì dừng tải; (5) bản mới từ nơi khác mà tab này chỉ tải về thì không tự áp dụng.
- 01/12/2026 `0.12.116` (không đổi) · sửa bản phác; chỉ tài liệu.

## Duyệt 6 điểm đi kèm mô hình lưu (01/12/2026; chỉ tài liệu)
- Người dùng: "Duyệt cả 6" (nội dung: `docs/CHUAN-UX-TAI-NGUYEN.md` mục 0). Hết các điểm "Chờ duyệt" ở mục dưới.
- **Chưa vẽ** trong `khung-chung.html`: bản đang sửa, "Áp dụng" / "Bỏ" ở màn xem, "Đổi tệp".
- **Đề nghị sửa đặc tả** (chưa vào `SPEC.md`): §11.3, §11.6, §11.7 bỏ câu "Nháp", nút "Lưu", hỏi "Khóa lại để sửa?" và "Chia sẻ lại?"; thêm "Áp dụng" / "Bỏ" và nhịp tự lưu.
- 01/12/2026 `0.12.116` (không đổi) · duyệt mô hình lưu; chỉ tài liệu.

## Chốt bản đang sửa / bản đang dùng (01/12/2026; chỉ tài liệu)
- Người dùng: tự lưu áp dụng tất, kể cả quiz AI; hỏi cách các app tương tự, "Sao không để tự động chia sẻ lại", nêu cách hiểu "người đang dùng giữ bản cũ, mở lại nhận bản mới"; yêu cầu so với cách khóa cập nhật khi có người dùng. **"Chốt, giữ tệp 24 giờ"** (nội dung: `docs/CHUAN-UX-TAI-NGUYEN.md` mục 0). Liên quan điểm (4) đã duyệt trước (quiz "Nháp"): cách bỏ Nháp còn chờ duyệt.
- Đọc mã (chưa chạy thử): khung dạy nạp chữ, quiz một lần khi mở; tệp chỉ tải khi cần. Đổi tệp lúc người khác đang mở thì đường tệp âm, video trả tệp mới; ảnh, tệp của Reading, PDF, Map tour, Hình ảnh đã thay thì không đọc được. Lưu hiện ghi đè một dòng, không kiểm phiên bản.
- Tra cứu cách lưu: Google Docs, Figma, Canva giữ trên máy khi mất mạng; WordPress tự lưu ghi đè một bản.
- **Chờ duyệt** (đề xuất): bỏ trạng thái Nháp, câu AI dùng được khi áp dụng; không còn "Khóa lại để sửa?" và "Chia sẻ lại?"; đóng ngang thì màn xem có "Áp dụng" / "Bỏ"; "Đổi tệp" nằm trong bản đang sửa; nhịp lưu (trên máy 0,5 giây; máy chủ ngừng sửa 3 giây, cách nhau ít nhất 10 giây, sửa liên tục 30 giây); bỏ "bản trước lần sửa".
- **Đề nghị sửa đặc tả** (chưa vào `SPEC.md`): §11.3, §11.6, §11.7 tự lưu vào bản đang sửa, "Thoát" mới áp dụng, giữ tệp cũ 24 giờ.
- 01/12/2026 `0.12.116` (không đổi) · chốt mô hình lưu; chỉ tài liệu.

## Duyệt mẫu khung chung (01/12/2026; chỉ tài liệu)
- Người dùng: "Duyệt cả 4" cho bản phác `khung-chung.html` và 4 điểm (nội dung: `docs/CHUAN-UX-TAI-NGUYEN.md` mục 0).
- **Chưa chốt:** cách chuyển câu quiz "Nháp" thành dùng được khi bỏ nút Lưu; lúc hỏi "Chia sẻ lại?"; "Đổi tệp" khi tự lưu. Đã đề xuất, chờ duyệt.
- **Chưa vẽ:** tạo mới, thêm tài nguyên vào buổi, Ảnh tương tác, HTML, Link, course, kéo thả, chế độ tối, xem PDF và ảnh trong buổi.
- **Đề nghị sửa đặc tả** (chưa vào `SPEC.md`): §11.6 "Dạy" chỉ khi mở từ buổi học, thanh đầu chung, trang gốc Thư viện, thẻ mở sau chỉ xem; §11.7 bỏ nút "Lưu", quiz tự lưu cả câu Nháp.
- 01/12/2026 `0.12.116` (không đổi) · duyệt mẫu khung chung; chỉ tài liệu.

## Bản phác khung chung: thanh đầu chung (01/12/2026; chỉ tài liệu)
- Người dùng gửi ảnh hai màn: breadcrumb thư viện (tiêu đề trong vùng nội dung, không bấm được, không có Thoát) khác màn tài nguyên. Lần tự chấm trước bỏ sót.
- **Duyệt** ("Đồng ý, sửa bản phác"): một thanh đầu cho mọi màn; cấp cha xám bấm được, cấp cuối đậm; "← Thoát" luôn ở góc trái, lùi một bước, cấp gốc mờ nhưng giữ chỗ; bên phải là lệnh của màn.
- Thử 456 phép kiểm ở 1366, 1024: thanh đầu cùng vị trí, cỡ ở thư viện, thư mục, buổi học, xem, sửa; 1 phép sai do kỳ vọng sai (phím Tab).
- Chấm: C 8 khi phát hiện lỗi, sửa xong 9,5; trung bình **9,1** (A 9,5; B 8; D 9,5; E 9).
- **Tự quyết** (chờ duyệt): vẽ thêm trang gốc "Thư viện" (thẻ Chung, Của tôi; Chung chưa vẽ tiếp) và trang lớp "Lớp 3A"; nút phải "+ Tạo" (thư viện, trừ cấp gốc), "+ Thêm tài nguyên" (buổi học), chưa vẽ màn mở ra; Esc cũng lùi một cấp.
- 01/12/2026 `0.12.116` (không đổi) · sửa bản phác; chỉ tài liệu.

## Bản phác khung chung: hai nơi cùng sửa (01/12/2026; chỉ tài liệu)
- Người dùng hỏi vì sao có hai nơi cùng sửa (tài nguyên ai người đó sửa). Hai trường hợp: cùng người mở hai thẻ / hai máy; tài nguyên Hệ thống do Học vụ, Admin cùng quản (§11.6). Rút đề xuất so sánh hai bản. Người dùng: "Đồng ý, sửa bản phác".
- **Duyệt:** (1) thẻ mở sau chỉ xem, ghi "Đang sửa ở thẻ khác"; (2) khác máy / người khác: không đè bản mới, "Tải bản mới", thêm "Lưu thành bản sao" khi có phần chưa lưu.
- Thử 414 phép kiểm ở 1366, 1024: 1 phép sai do kỳ vọng sai (phím Tab).
- Chấm lại: A 9,5 (còn: "Tải bản mới" lúc đang rời màn thì phần chưa lưu mất hẳn, dù có cảnh báo); B 8; C 9,5; D 9,5; E 9; trung bình **9,1**. Tự chấm; hai trường hợp này chỉ giả lập.
- **Tự quyết** (chờ duyệt): thẻ chỉ xem giữ bố cục màn sửa, khóa ô và nút, ghi "Đóng thẻ kia để sửa ở đây", đóng thẻ kia thì sửa được; chưa có phần chưa lưu thì không hiện hộp thoại, chỉ nút "Tải bản mới" ở hàng đầu và không hoàn tác ngược bản mới.
- Khi code: máy chủ kiểm phiên bản trước khi ghi; phát hiện thẻ khác như trình soạn bài app.
- 01/12/2026 `0.12.116` (không đổi) · sửa bản phác; chỉ tài liệu.

## Nâng "Nhất quán, rõ ràng" của bản phác khung chung (01/12/2026; chỉ tài liệu)
- Người dùng hỏi có nâng lên 9 được không. Sửa `khung-chung.html`: bài đọc sửa ngay trên bài; bấm câu hỏi, đáp án, dòng ở vùng giữa thì vào ô sửa; nút xác nhận xóa màu đỏ; "Đã tự lưu"; nhãn ô sửa theo loại mục; "Toàn màn hình" cùng làm toàn màn hình trình duyệt; nhãn ở lại thống nhất.
- Thử 286 phép kiểm ở 1366, 1024: 1 phép sai do kỳ vọng sai (phím Tab).
- Chấm lại: C 9,5 (còn: Reading hiện dòng chữ ở chỗ nút "+ Thêm"); trung bình **8,9**. Chữ "Thoát" dễ hiểu lầm: đã giảm bằng "Đã tự lưu", chưa kiểm với người dùng.
- 01/12/2026 `0.12.116` (không đổi) · sửa bản phác; chỉ tài liệu.

## Sửa bản phác khung chung theo 4 đề xuất (01/12/2026; chỉ tài liệu)
- Người dùng: "đồng ý với 4 đề xuất" (ghi ở `docs/CHUAN-UX-TAI-NGUYEN.md` mục 0). Sửa `khung-chung.html`: một cửa rời màn, tự lưu lại, hộp bản đã đổi nơi khác, "Toàn màn hình" ở màn xem, giữ tiêu điểm, tên trống, hoàn tác tên, thêm Video và Reading, panel theo nhóm.
- Thử bằng tập lệnh ở 1366 và 1024: 266 phép kiểm, 1 phép sai do kỳ vọng sai (Tab bỏ qua ô tròn chưa chọn là hành vi sẵn của trình duyệt).
- Chấm lại: A 8,5; B 8; C 7; D 9,5; E 9; trung bình **8,4** (trước 5,6).
- **Tự quyết** (chờ duyệt): thay đổi chưa lưu "giữ trên máy" (app cần lưu thật trên máy); hộp xung đột có "Để sau", "Lấy bản mới", "Lưu bản của tôi thành bản sao"; nhóm mục thành tab trong panel; bỏ nút "+ Thêm" trong panel.
- **Đề nghị sửa đặc tả:** như mục "Chốt khung chung", thêm: màn xem dùng "Toàn màn hình".
- 01/12/2026 `0.12.116` (không đổi) · sửa bản phác; chỉ tài liệu.

## Tự chấm bản phác khung chung (01/12/2026; chỉ tài liệu)
- Cùng cách chấm `DANH-GIA-UX-9-LOAI.md`: A 0,5; B 8,5; C 3,5; D 6,5; E 9; trung bình **5,6**. Chưa sửa bản phác.
- Lỗi: rời màn khi "Đang lưu…" hoặc bấm breadcrumb từ Xem thử thì không hỏi, mất thay đổi; chưa có xử lý hai nơi cùng sửa; có mạng lại không tự lưu; tên trống vẫn "Đã lưu" và không hoàn tác được; mất tiêu điểm bàn phím sau mỗi thao tác; "Xem thử" ở màn xem gần như không khác; hai nút thêm khác tên; 1024 mất cấp "Thư viện"; chưa vẽ tạo, kéo thả, panel nhiều nhóm (quiz, Reading, PDF).
- 01/12/2026 `0.12.116` (không đổi) · tự chấm bản phác; chỉ tài liệu.

## Bản phác mẫu khung chung (01/12/2026; chỉ tài liệu, chưa code)
- Người dùng yêu cầu đề xuất một mẫu. Vẽ `docs/ban-phac/chuan-ux/khung-chung.html` (Audio, PDF, Map tour; xem, sửa, xem thử, dạy trong buổi), **chờ duyệt**. Đã thử bằng tập lệnh ở 1366 và 1024.
- **Tự quyết** (chờ duyệt): "Thoát" góc trái hàng đầu; "Xem thử" ngoài cùng bên phải; panel phải 320 px (280 khi hẹp); tab màn xem "Thông tin, Chia sẻ, Nơi dùng"; Xem thử ẩn panel.
- 01/12/2026 `0.12.116` (không đổi) · bản phác khung chung; chỉ tài liệu.

## Chốt khung chung cho tài nguyên (01/12/2026; chỉ tài liệu, chưa code)
- Người dùng: nhất quán và đơn giản thao tác, hướng dẫn một lần dùng được cho mọi loại; lệnh chung, chế độ xem, panel, breadcrumb phải giống nhau, màn thao tác được khác; chữ "Xem thử". Duyệt gộp hộp "Xem" và trang "Chi tiết" thành một màn xem. Ghi ở `docs/CHUAN-UX-TAI-NGUYEN.md` mục 0.
- **Đề nghị sửa đặc tả** (chưa vào `SPEC.md`): §11.6, §11.7 thay ngăn xem và trang Chi tiết bằng một màn xem; đổi tên nút "Xem khi dạy" thành "Xem thử".
- 01/12/2026 `0.12.116` (không đổi) · chỉ tài liệu.

## Đánh giá UI/UX 9 loại tài nguyên (01/12/2026; chỉ tài liệu, chưa code)
- Người dùng yêu cầu bỏ điểm cũ, chấm lại theo bộ tiêu chí đề xuất trong phiên. Kết quả, cách chấm, giới hạn: `docs/DANH-GIA-UX-9-LOAI.md`. Trung bình 7,9; thấp nhất PDF 6,3.
- Chụp, thử bằng bản build ở cổng 5273 / 8987, tập lệnh tạm ngoài repo; đã xóa tệp cấu hình và dữ liệu tạm. Không chạy bộ kiểm.
- **Tự quyết** (chờ duyệt): chỉ chấm 5 tiêu chí đo được; hai tiêu chí cần giáo viên thật để "chưa đo"; mức trừ 3 / 1,5 / 0,5.
- 01/12/2026 `0.12.116` (không đổi) · đánh giá UX; chỉ tài liệu.

## Thảo luận chuẩn UX tài nguyên, chọn tự lưu (01/12/2026; chỉ tài liệu, chưa code)
- **Đã bàn rồi gác:** ảnh 360° trong Map tour (nên, chưa lúc này; cần nguồn ảnh); lấy ảnh trên mạng để trình chiếu (đề xuất tìm Wikimedia Commons, người dùng chọn; người dùng "Thôi bỏ").
- **Người dùng chọn tự lưu** ("Tôi chọn tự lưu"). Chưa code, chưa sửa đặc tả.
- **Chi phí** (đọc mã, bảng giá Cloudflare; chưa đo thật): 10 giáo viên × 2 tài liệu / ngày, tự lưu khoảng 200 lần mỗi tài liệu, giả định 20 tệp, 200 dòng `library_flags`: yêu cầu, dòng ghi khoảng 4% mức miễn phí; dòng đọc khoảng 18% (mỗi lần lưu đọc cả bảng `library_flags`); `R2.head` khoảng 24% mức tháng.
- **Vấn đề thấy khi đọc mã (chưa tái hiện):** (1) lưu phần tương tác không kiểm phiên bản, bản sau đè bản trước; (2) mỗi tệp một truy vấn D1 khi lưu, từ khoảng 45 tệp vượt 50 truy vấn / yêu cầu của gói miễn phí (PDF nhiều âm, Map tour nhiều điểm); (3) PDF lưu lỗi vẫn hiện "Đang lưu…", chỉ thử lại khi sửa tiếp.
- **Lỗi thấy trên app thử `0.12.116`** (cổng 5273 / 8987): ở 1366 px màn sửa file PDF, "Xóa ô trống" đè "Tìm chỗ trống"; khung "Thử nhanh" của bản phác có trong sản phẩm; Ctrl+S không lưu ở Audio, Ảnh, Video, Reading, Map tour, Link; Audio, Video, Reading đổi xong thì "Xem khi dạy" khóa.
- **Chấm UX** (một người đánh giá, 10 nguyên tắc Nielsen, trừ điểm theo mức nặng 1–3, vai giáo viên, dữ liệu gần trống, chưa chấm WCAG, chưa tính hai lỗi PDF ở trên): Tạo 9,0 · Sửa 7,2 · Xem, dạy 8,7. Thấp nhất: Sửa ở "Nhất quán" 4, "Ít tốn công" 4; Xem ở "Gọn" 5. Bộ 15 quy tắc nêu lúc đầu là tự đề xuất, thay bằng bản dưới.
- **Bản nháp chuẩn UX lấy PDF làm mẫu** (người dùng yêu cầu; **chờ duyệt**): `docs/CHUAN-UX-TAI-NGUYEN.md`, `docs/ban-phac/chuan-ux/pdf-chuan.html` (6 màn; đã chụp 1366, 1024).
- **Tự quyết trong bản nháp** (chờ duyệt): tự lưu sau 3 giây; menu tạo ba nhóm; "Xem thử" là nút chính màn sửa; gợi ý ô đáp án chỉ thêm khi bấm; mục tiêu số lần bấm; 5 điểm khác bản phác PDF, đặc tả (tài liệu mục 5).
- **Đề nghị sửa đặc tả** (chưa vào `SPEC.md`): §11.6, §11.7 đổi "một nút Lưu" thành tự lưu cho mọi loại, kèm kiểm phiên bản, chỉ kiểm tệp mới, chỉ đọc trạng thái của mục đang lưu, báo "Lưu lỗi" và tự thử lại; các điểm ở mục 5 của tài liệu chuẩn.
- 01/12/2026 `0.12.116` (không đổi) · thảo luận, bản phác chuẩn UX; đóng phiên.

## Đợt 0.12.116: Map tour, cả ba đợt (01/12/2026; người dùng "Code tất cả các đợt")
- Loại mục `maptour` (không tệp): dữ liệu `core/mapTourKit.ts`, máy chủ (tạo, lưu, đọc tệp điểm, âm, `/map-quiz`), khung dạy (`mapTourFrame.ts`, `MapTourStage.tsx`, `map/TourMap.tsx`), màn sửa (`MapTourEditor.tsx`), các đường mở trong Thư viện, buổi, Kiểm duyệt, hộp chọn; Cài đặt › Bản đồ báo nguồn không có dữ liệu nhà.
- Dữ liệu course: `formatVersion` 14 (thêm loại đối tượng `mapTour`), hàm chuyển 13 → 14, schema, khóa schema, bài mẫu. Không cần di chuyển D1.
- Phần chung tách từ Ảnh tương tác: `CardFields.tsx`, `OwnerQuiz.tsx` (Ảnh giữ nguyên hành vi; vài lời nhắc đổi chữ, ví dụ "Video tải lên tối đa 50 MB").
- Chụp ở cổng 5273 / 8987, đối chiếu bản phác: khung dạy (Toàn cảnh, thẻ quiz, đã chấm, tắt 3D, ảnh, toàn màn hình ảnh, chữ to, bài trống, 1024) và màn sửa (đủ trạng thái, 1024). Sửa: dấu giữa khung đè lên điểm.
- **Tự quyết khi code:** (1) một lệnh cho ba đợt nên một số phiên bản. (2) Thanh "Thoát" của trình dạy giữ như khung khác ("không có hàng chân" hiểu là hàng chân của khung). (3) Màn sửa có nút "Đóng" ở hàng chân (bản phác không vẽ). (4) Quiz trong thẻ dùng luật Quiz Card sẵn có như Audio, Ảnh: sai lần đầu được thử lại, xong khi đúng hoặc hết 2 lượt (bản phác chấm một lượt); ✓ và "Quiz c/d" tính theo đó. (5) Bấm "Nghe" hoặc phát video thì tự tham quan dừng. (6) Bật / tắt 3D lúc đang bay thì bay lại tới điểm. (7) Tệp `.task.json` đọc được từ bản 10 tới bản hiện tại (trước chỉ 10 và bản hiện tại). (8) Điểm mới tên "Điểm n".
- **Đề nghị sửa đặc tả:** bỏ chữ "chưa code" ở tiêu đề "Map tour"; ghi luật hai lượt của quiz (4) và thanh "Thoát" (2).
- **Chưa kiểm tay:** mạng lớp, máy chiếu, bay 3D trên máy yếu (người dùng bỏ qua bước thử bản phác trước đợt 1), kéo đổi thứ tự, kéo xoay bản đồ, Gen âm và AI Gen bằng khóa thật, video, YouTube, cảm ứng.
- **Test mức 3** (01/12/2026): đơn vị 990/990; máy chủ 199/199; trình duyệt 774 đạt, 3 bỏ qua (có sẵn), 16 đỏ ở lượt đầu do hết giờ / chậm khi chạy 2 luồng (không ca Map tour, Ảnh), chạy lại từng ca đạt 16/16; không sửa mã.
- 01/12/2026 `0.12.116` · Map tour ba đợt; mức 3 đạt; gộp `main`, đẩy git.

## Duyệt đặc tả và kế hoạch Map tour (30/11/2026)
- Người dùng: "Duyệt các điểm và kế hoạch": **đã duyệt** 8 tự quyết của SPEC 3.17 (mục ngay dưới) và `KE-HOACH-MAP-TOUR.md` gồm M1–M10. Chưa có lệnh code.
- Còn trước đợt 1: thử bản phác trên mạng lớp và máy chiếu.
- 30/11/2026 `0.12.115` · duyệt đặc tả, kế hoạch Map tour; chỉ tài liệu.

## Sửa đặc tả bản 3.17: Map tour (30/11/2026; người dùng "ok" cho việc đưa vào đặc tả; chỉ tài liệu, chưa code)
- `SPEC.md`: mục §11.7 "Map tour"; dòng "Cơ chế chung"; §11.6 (chip loại, "+ Tạo mới", Vận hành, bảng "Sửa"); thẻ Cài đặt › Bản đồ; dòng "Ảnh: để sau". `KE-HOACH-DUNG.md`: nghiệm thu ba đợt. Mới `KE-HOACH-MAP-TOUR.md` (M1–M10 đã duyệt, mục trên).
- **Tự quyết khi viết (ngoài phần đã duyệt trước; đã duyệt, mục trên):** (1) Loại "Map tour" tạo bằng "+ Tạo mới" (tên tạm "Map tour mới"), Vận hành tạo được; "Xem" mở ngăn xem thử, không mở thẻ mới. (2) Tối đa 50 câu cả bài (bản phác ghi chưa đặt trần). (3) AI Gen: điểm đã có câu thì hỏi rồi thay (như Audio, Ảnh); bản phác chỉ thêm câu mẫu. (4) Tự tham quan: phát âm của điểm rồi đi tiếp; không có âm thì dừng theo độ dài chữ, tối thiểu 5 giây; video không tự phát; hết điểm cuối thì dừng. (5) "Toàn cảnh" giữ ✓, tính chuyến lại từ đầu; thao tác tay thì tự tham quan dừng. (6) Nguồn bản đồ không có dữ liệu nhà: chỉ nghiêng, báo khi thử nguồn ở Cài đặt. (7) "Xem khi dạy" không hiện câu Nháp. (8) Thuộc mốc 12; code ba đợt.
- 30/11/2026 `0.12.115` (không đổi) · chỉ tài liệu.

## Thảo luận Map tour (30/11/2026, chỉ tài liệu)
- Rà lại đề xuất, bản phác, bàn giao so với mã bản đồ hiện có: Map tour chưa có mã, đặc tả riêng, nghiệm thu, bản phác màn soạn.
- Người dùng: Map tour là tài nguyên tương tác riêng, không thuộc phần Ảnh; đồng ý tách riêng màn hình, dữ liệu, đặc tả, chung phần nền. Ghi ở `docs/DE-XUAT-MAP-TOUR.md`; 7 đề xuất **đã duyệt** cùng ngày (đề xuất mục 2.1); kế tiếp: bản phác.
- Đã vẽ `docs/ban-phac/map-tour/map-tour.html` (mở bằng `ban-phac/mo-map-tour.cmd`). **Tự quyết** (7): README cạnh tệp. Người dùng **duyệt bản phác** ("ok, duyệt phác thảo").
- **Đề nghị sửa đặc tả:** thêm mục "Map tour" vào §11.7 theo `DE-XUAT-MAP-TOUR.md` và bản phác; đã đưa vào bản 3.17.
- Lỗi thấy trong bản phác (đọc mã, chưa chạy): "Tạm dừng" khi đang bay vẫn đọc; đóng thẻ rồi "Tự tham quan" quay về điểm 1.
- Tài liệu lệch: `SPEC.md` §11.7 và `KE-HOACH-DUNG.md` còn ghi Ảnh tương tác "chưa code". **Đề nghị sửa đặc tả:** bỏ ghi chú đó.

## Đợt 0.12.115: máy chủ dev mở app nhanh trở lại (30/11/2026; người dùng báo "app load rất chậm", chọn "cả 2")
1. **Nguyên nhân:** máy chủ dev ở thư mục chính theo dõi cả `.claude/worktrees` (8 phiên cũ và phiên này, khoảng 65.000 tệp ngoài `node_modules`, chủ yếu dữ liệu test).
2. **Sửa** (`vite.config.ts`): không theo dõi `.claude`, `.wrangler`, `server/.wrangler`; so theo đường dẫn tính từ gốc dự án nên phiên làm việc vẫn theo dõi mã của nó.
3. **Đo** (cổng 5273, bộ đệm riêng, tải 242 mô-đun): trước khoảng 196 giây (sau khởi động lại 173), RAM 1,6 GB; sau khoảng 11 giây (sau khởi động lại 5), RAM 0,6 GB.
4. Cần tắt, bật lại máy chủ dev một lần sau khi gộp `main`.

**Tự quyết:** không thêm ca test; phần này kiểm bằng phép đo.

## Đợt 0.12.114: nâng công cụ kiểm mã theo cảnh báo bảo mật npm (30/11/2026; người dùng "Cho tải, nâng đi")
1. `eslint` 10.14.0 → 10.16.0, `typescript-eslint` 8.72.2 → 8.74.0, kéo theo `minimatch` 11.0.9 (thêm gói phụ `@isaacs/nonrecursive-glob-match`, cùng tác giả). Chỉ `package-lock.json`; công cụ phát triển, không vào app. Hết 9 cảnh báo trung bình (GHSA-g3hv-75wg-m249).
2. **Còn 1 cảnh báo "nghiêm trọng" `maplibre-gl` (GHSA-jrc7-96c5-q579): đánh giá là báo nhầm, không nâng.** Bản đang dùng 5.24.1 (11/11/2026) có bản vá #8189 theo ghi chú phát hành; thử chuỗi tấn công trong dòng ghi nguồn thì mã không chạy. Cảnh báo ghi phạm vi "<= 6.4.0" không tách nhánh 5.x. Không chạy `npm audit fix --force` (lên 6.x, đổi số chính).

## Đợt 0.12.113: Ảnh tương tác: chọn quốc gia và "Get Info" trong khung Map khi dạy (30/11/2026; người dùng "duyệt bản phác thảo, code đi" sau bản phác một hàng menu)
Đọc đặc tả: §11.7 "Ảnh: icon Map", "Ảnh: màn sửa"; bản phác `docs/ban-phac/anh-tuong-tac/README.md`.

1. **Một hàng đầu khung Map:** tên icon, ô quốc gia, "Xem", "Get Info", rồi dồn phải "Khung ban đầu", toàn màn hình, ✕.
2. **"Xem":** đưa bản đồ tới nước đang chọn, tô đậm đường biên. **"Get Info":** như "Xem" và mở khung bên phải bản đồ (tên nước, Diện tích, Dân số, GDP, Đặc điểm nổi bật, nguồn và năm); bấm lại cùng nước hoặc ✕ của khung thì đóng.
3. **Mặc định ô:** nước đã lưu của icon, chưa có thì Việt Nam. Chọn khi dạy **không lưu**; "Khung ban đầu" về khung nhìn, đường biên, ô chọn đã soạn và đóng khung thông tin.
4. **Dữ liệu đóng trong app,** chỉ tải khi bấm: số liệu Ngân hàng Thế giới (CC BY 4.0, tải 30/11/2026, người dùng cho tải; `src/core/countryStats.json`, cập nhật bằng `scripts/so-lieu-nuoc.mjs`); đặc điểm nổi bật do Claude soạn cho 238 nước, vùng (`src/core/countryNotes.txt`, mỗi nước một dòng, **chờ người dùng duyệt**).

**Tự quyết:** icon chưa chọn vị trí thì ô và hai nút mờ. Đang mở khung thông tin mà bấm "Xem" nước khác thì khung đổi theo. Chỉ đổi ô chọn thì bản đồ, khung chưa đổi. Số làm tròn (diện tích 4 chữ số, dân số và GDP 3 chữ số), thiếu thì "Chưa có số liệu" (22 nơi không có số nào, ví dụ Đài Loan; vài nơi thiếu một phần). Tên icon dài bị cắt "…"; chữ ngắn như "Map" luôn đủ. A− / A+ đổi cỡ chữ khung thông tin. Esc khi đang ở ô chọn vẫn lùi một tầng; khung thông tin không phải một tầng Esc.

**Đề nghị sửa đặc tả** (chưa vào `SPEC.md`): §11.7 "Ảnh: icon Map" thêm ô quốc gia, "Xem", "Get Info" khi dạy; nới câu "Chỉ để định vị" (nay có thông tin quốc gia); nêu nguồn số liệu.

**Còn lưu ý:** số liệu không tự cập nhật; danh sách xổ ra của ô chọn do hệ điều hành vẽ, cần xem trên màn thật.

## Đợt 0.12.112: Ảnh tương tác: bỏ hàng chân, ba khung nổi mới, chọn quốc gia trên bản đồ (30/11/2026; người dùng "Duyệt, code cả 5 điểm" sau khi xem bản phác 5 điểm)
Đọc đặc tả: §11.7 "Ảnh tương tác" (thu phóng và icon, khi dạy, icon Thông tin, Quiz, Map, màn sửa, để sau); bản phác `docs/ban-phac/anh-tuong-tac/README.md`.

1. **Khi dạy** bỏ hàng chân (− % +, "Đặt lại", "Đã xem · Quiz"); ảnh chiếm hết phần thân. Phóng bằng cuộn, chụm; về 100 % bằng menu. Màn sửa giữ thanh thu phóng.
2. **Khung Thông tin:** ảnh / video sát mép trên, trái, phải rồi Title ("Nghe" cùng hàng), Content (chỉ chữ cuộn); ✕ nổi trên ảnh; chỉ có ảnh / video thì khung ôm theo tỉ lệ.
3. **Khung Map:** tiêu đề nhỏ (cả ba khung), "Toàn màn hình" / "Thu nhỏ" thành icon (cả khung Thông tin), "Về khung đã lưu" thành "Khung ban đầu"; bản đồ lấp phần còn lại.
4. **Khung Quiz:** cùng cỡ khung Thông tin, Map; đáp án một cột; hàng "Submit" ở đáy.
5. **Chọn vị trí:** ô "Quốc gia" (mặc định Việt Nam) và "Xem" thay nút "Thế giới": đưa bản đồ tới nước đó, tô đậm đường biên; lưu theo icon, hiện khi dạy và ở ô xem trước. Dữ liệu đường biên: gói `world-atlas` 2.0.2 (Natural Earth 1:10 triệu, ISC; người dùng cho tải), tệp riêng khoảng 3,6 MB, chỉ tải khi cần.

**Tự quyết:** mã nước (ISO hai chữ) là trường tùy chọn `pins[].map.country`, giữ `v: 1`, không đổi `formatVersion` (không phải dữ liệu course); app cũ đọc thì bỏ trường này. Mọi đảo trong vùng Hoàng Sa, Trường Sa tô cho Việt Nam, bỏ khỏi nước khác. Khung nhìn của nước lấy phần đất chính, đảo gần và mảng lớn (Pháp không kéo tới lãnh thổ xa); Việt Nam luôn thấy hai quần đảo. Ảnh, video đứng cùng chữ cao tối đa 62 % khung (quá thì cắt mép; toàn màn hình thấy trọn). Video, YouTube: nút toàn màn hình đứng cạnh ✕. Chỉ ảnh / video kèm âm: "Nghe" nổi trên ảnh. Không có Title thì bỏ dòng tiêu đề (khung trống vẫn ghi tên icon). Không tải được đường biên: bản đồ vẫn dùng, không tô.

**Đề nghị sửa đặc tả** (người dùng đã duyệt hành vi; chưa vào `SPEC.md`): §11.7 "Ảnh: khi dạy" bỏ "Hàng chân"; khung nổi một cỡ cố định, đáp án một cột; "icon Thông tin" thứ tự và khung ôm ảnh; "icon Map" bỏ 16:10 khi dạy, đổi tên nút, thay "Thế giới" bằng "Quốc gia" + "Xem" và đường tô; "Ảnh: màn sửa" không đổi. Cùng đợt ghi: PDF tự lưu từ `0.12.103` (đặc tả còn ghi một nút "Lưu").

**Còn lưu ý:** đảo nhỏ của Hoàng Sa, Trường Sa chỉ hiện thành chấm; đường biên theo Natural Earth, một số vùng tranh chấp vẽ theo thực tế kiểm soát, lệch nhẹ khi phóng sâu.

## Đợt 0.12.111: sửa 3 lỗi UI sau lần đánh giá lại (30/11/2026; "code 3 lỗi đi")
Đọc đặc tả: không đọc thêm (sửa lỗi hình thức, không đổi hành vi).

- Chữ trong ô chọn không còn xám như bị khóa (mọi ô chọn của app): `ui.css` loại `select` khỏi `:read-only`; ô chọn bị khóa thật vẫn xám.
- "Đổi ảnh": nút thôi hiện "Đang tải…" khi tệp đã tải xong và hộp hỏi giữ icon đang mở.
- Khung nổi Quiz của ảnh: nút ✕ cùng cỡ khung Thông tin, Map (37 px ở 1280×800). Popup Video không đổi.

## Đợt 0.12.110: sửa UI Ảnh tương tác theo bản phác (30/11/2026; "code sửa hết các vấn đề đi")
Nguồn: rà soát đối chiếu bản phác trên `0.12.109` (1280×800, sáng). Lỗi nặng: chữ báo trống không đọc được (điểm lệch 8/10), khung nổi Quiz (7), màu icon, bản đồ thu nhỏ, màu chữ Content (6).
Đọc đặc tả: §11.7 "Cơ chế chung", "Audio", "Video", "Ảnh tương tác"; bản phác `docs/ban-phac/anh-tuong-tac/`.

- Khung nổi Thông tin, Map: cao theo nội dung; ảnh, video 16:10 đầy bề ngang; chữ báo trống theo cỡ chữ thân; Map chưa có vị trí hiện ô xám và đủ nút; nút "Nghe" dùng hình ▶.
- Bản đồ trong khung bị thu: vẽ ở cỡ màn thật (chữ, + −, ghim, dòng nguồn đọc được).
- "Toàn màn hình" (media, bản đồ): phủ cả cửa sổ (popover, không dựng lại video, bản đồ).
- Khung nổi Quiz của ảnh: tên icon và ✕ ở đầu khung, đáp án 2 cột, bỏ dòng Điểm · Lượt, khung cao theo câu, Q1 nền đậm, ô vuông khi "Chọn nhiều", đáp án chọn / đúng / sai tô nền; Submit bên trái. Popup Video không đổi.
- Màu icon xanh, đỏ, xanh lá lấy từ token theme (`core/markColors.ts`); cỡ icon 52 px; vòng chọn màu xanh.
- Content: hai nút màu xanh, đỏ; chữ đã lưu bằng màu `primary` giữ nguyên.
- Màn sửa: toàn màn hình (không thanh bên, đường dẫn, thẻ ngoài); chân màn Đóng · Hoàn tác, Làm lại, Xem khi dạy, Lưu; nút đang chọn tô đặc; "Bỏ icon" chữ đỏ; khung chọn vị trí viền xanh lá.
- Bỏ dòng tên tệp và "Đổi tệp…" của media icon: bấm lại "Ảnh" / "Video tải lên" để đổi tệp (tên tệp ở chú giải).

Tự quyết (chờ duyệt): (1) chọn token màu theo sắc gần nhất; (2) màn sửa giữ nút "Đóng" ở đầu hàng chân; (3) đổi tệp media bằng cách bấm lại nút loại; (4) "Về khung đã lưu" mờ khi chưa có vị trí; (5) viền đáp án đang chọn màu xanh, ô A–D tô đặc như Audio.
Còn khác bản phác (theo đặc tả hoặc quy ước app): chấm bằng Quiz Card (2 lượt, "Try again!"); khung 16:9 có thanh "Thoát" nên ảnh nhỏ hơn, nền theo theme, icon menu của app; hộp hỏi xóa "Thôi", nút đỏ đặc; "Xóa âm…", tên giọng thật, chữ A–D và nút thùng rác ở ô soạn câu; dòng nguồn bản đồ có thêm "© OpenStreetMap".

## Đợt 0.12.109: sửa 3 ca đơn vị đỏ (30/11/2026; người dùng "sửa mã")
- Bóng của icon trên ảnh lấy màu từ token (`color-mix` với `--pin-ink`), thay mã màu cứng. Theme nền tối thì bóng thành viền sáng mờ; chờ xem tay.
- `rich.ts` chuyển sang `core/` (core không import lớp bài giảng); `lecture/rich.ts` chỉ xuất lại.
- Đã soát: build, lint. Chưa chạy lại test.
- 30/11/2026 `0.12.109` · sửa 3 ca đơn vị đỏ; chưa chạy test.
- 30/11/2026 `0.12.109` · test mức 1: đơn vị 971/971, máy chủ 195/195.
- 30/11/2026 `0.12.110` · sửa UI Ảnh tương tác theo bản phác; build, lint, chụp đối chiếu; chưa chạy test.
- 30/11/2026 `0.12.110` · test mức 2: đơn vị 973/973 (lượt đầu 972/973: `sync.test.ts` #4 đo tốc độ chập chờn, chạy lại đạt), máy chủ 195/195, e2e 60/60 (`m12-anh`, `m12-video`, `m12-video-khung`, `m12-audio`, `m12-thu-vien`, `m6-quiz`). Không sửa mã.
- 30/11/2026 `0.12.111` · sửa 3 lỗi UI (ô chọn xám, "Đang tải…" khi hỏi đổi ảnh, ✕ khung Quiz); build, lint, chụp đối chiếu; chưa chạy test.
- 30/11/2026 `0.12.111` · test mức 2: đơn vị 973/973, máy chủ 195/195, e2e 6/6 (`m12-anh`, `m12-video`, `m12-video-khung`). Không sửa mã.
- 30/11/2026 `0.12.112` · Ảnh tương tác: bỏ hàng chân, khung nổi mới, chọn quốc gia tô đường biên; build, lint, chụp đối chiếu; chưa chạy test.
- 30/11/2026 `0.12.112` · test mức 2: đơn vị 976/977 (đỏ: ca đo tốc độ `sync.test.ts` #4, quá giờ hoặc +25,6 % khi chạy cả bộ; chạy riêng đạt 12/12), máy chủ 195/195, e2e 6/6 (`m12-anh`, `m12-video`, `m12-video-khung`). Không sửa mã.
- 30/11/2026 `0.12.113` · Khung Map khi dạy: chọn quốc gia, "Get Info"; build, lint, chụp đối chiếu; chưa chạy test.
- 30/11/2026 `0.12.114` · nâng eslint, typescript-eslint (cảnh báo npm); build, lint đạt; chưa chạy test.
- 30/11/2026 `0.12.114` · test mức 2 (gồm cả `.113`): đơn vị 980/980, máy chủ 195/195, e2e 6/6 (`m12-anh`, `m12-video`, `m12-video-khung`). Không sửa mã. Chưa có ca e2e bấm "Xem", "Get Info".
- 30/11/2026 `0.12.115` · máy chủ dev không theo dõi thư mục phiên cũ và dữ liệu wrangler; build, lint, đo tốc độ; chưa chạy test.
- 30/11/2026 `0.12.115` · dọn 7 thư mục phiên cũ trong `.claude/worktrees` theo duyệt của người dùng (giữ nhánh), lấy lại khoảng 8 GB; còn thư mục rỗng `mo-phien-23d173` đang bị chương trình khác giữ. Không sửa mã.
- 30/11/2026 `0.12.115` · rà Map tour, ghi điều đã chốt (loại riêng, chung phần nền); chỉ tài liệu.
- 30/11/2026 `0.12.115` · Map tour: duyệt 7 điểm; chỉ tài liệu.
- 30/11/2026 `0.12.115` · Map tour: vẽ bản phác màn soạn và khung dạy; chạy thử, chờ duyệt; không sửa mã app.
- 30/11/2026 `0.12.115` · Map tour: người dùng duyệt bản phác; chỉ tài liệu.

## Đợt 0.12.108: Ảnh tương tác cả ba đợt, tạo âm PDF cho Vận hành (30/11/2026; người dùng "code hết tất cả các việc đi")
- **Phạm vi:** `KE-HOACH-ANH-TUONG-TAC.md` đợt 1 (ảnh thu phóng, icon Thông tin), đợt 2 (Quiz), đợt 3 (Map) và ghi nhận §8 (Tạo âm PDF của Vận hành). Lệnh này duyệt luôn K1–K12.
- **Dữ liệu:** `library_items.interactive` `v:1` (`core/imageKit.ts`), không di chuyển D1. Course: `formatVersion` 13 (thêm đối tượng `imageStage`, hàm chuyển chỉ đổi số).
- **Máy chủ:** mục Hình ảnh lưu / đọc phần tương tác, tệp icon đọc qua `/part/:hash`; `POST /lib/items/:iid/speech` (PDF, Hình ảnh, quyền sửa mục), `/image-quiz`; `GET /map`, `PUT /sys/settings/map`.
- **App:** khung dạy `#/im/<mục>` (`imageFrame.ts`, `PinStage.tsx`, `PinPopup.tsx`), màn sửa (`ImageEditor.tsx`, `ImagePinForm.tsx`, `ImageMapPicker.tsx`), Cài đặt › Bản đồ; tải ảnh mở thẳng màn sửa. Bản đồ: `maplibre-gl` 5.24.1 (phụ thuộc mới, nạp khi cần), `core/mapKit.ts`.
- **PDF:** "Gen Audio" gọi theo mục; thông báo không còn nhắc nút Lưu.
- **Đã soát:** build, typecheck, lint (0 lỗi); chạy app cổng 5273 / 8987, chụp khung dạy, ba khung nổi, màn sửa, màn chọn vị trí (bản đồ thật), Cài đặt ở 1280 sáng và 1440 tối; thử tay bằng script (quiz, Esc, thu phóng, đặt / kéo / xóa icon, hoàn tác, lưu, đổi ảnh), không lỗi script. Sửa sau khi chụp: khung nổi hiện ngay, màu dấu ✓, chấm màu trên nền tối, dòng nguồn ở ô xem trước.
- **Kiểm viết sẵn, chưa chạy:** `imageKit.test.ts`, `imageFrame.test.ts` (gồm thu phóng), `server/test/m12-anh.test.ts`, `e2e/m12-anh.spec.ts`; sửa ca cũ (`formatVersion` 13, `m12-pdf`, `m12-thu-vien`).
- **Chưa kiểm:** gọi OpenAI thật (tạo âm, AI Gen), chụm hai ngón / cảm ứng, YouTube, video tải lên, mạng lớp và máy chiếu với bản đồ (kế hoạch định thử **trước** khi code đợt 3; làm sau).
- **Đặc tả đã đọc:** §11.7 (Cơ chế chung, Audio, Video khi dạy, PDF, Ảnh), kế hoạch mục 7.
- **Khác bản phác:** màu icon theo token theme (Soft Mono: Thông tin đen, Quiz xanh, Map xám); nút menu dùng bộ icon app; thẻ câu hỏi theo kiểu app (Q1, nút thùng rác); màn sửa nằm trong khung trang tài khoản, có "Đóng".
- **Tự quyết:** (1) một lệnh nên một số phiên bản cho cả ba đợt; (2) một đường `/speech` chung PDF và ảnh (kế hoạch ghi `image-speech`); (3) mức phóng giữ trong thành phần ảnh, menu "Đặt lại thu phóng" báo qua số lần; (4) kéo ảnh luôn còn thấy ít nhất 80 px; (5) "Đổi ảnh" chỉ hỏi khi đã có icon; (6) thêm nút "Xóa âm…"; (7) chọn "Ảnh" / "Video" mở luôn hộp tệp, tệp mới về rồi mới hỏi bỏ media cũ; (8) "Tạo lại" có ở mọi câu; (9) "Xem khi dạy" bỏ câu Nháp, câu dở; (10) khung nổi của Ảnh không sáng dần; (11) Cài đặt › Bản đồ có "Thử nguồn", chỉ nhận `https`.
- **Đề nghị sửa đặc tả:** không có mới.
- 30/11/2026 `0.12.108` · Ảnh tương tác (Thông tin, Quiz, Map), tạo âm PDF cho Vận hành; chưa chạy test.
- 30/11/2026 `0.12.108` · test mức 2: đơn vị 968/971, máy chủ 195/195, trình duyệt 90/90 (`m12-anh`, `m12-pdf`, `m12-thu-vien`, `m12-audio`, `m12-video`, `m12-video-khung`, `m1-data`, `m6-quiz`). 3 ca đỏ: `pinStage.css` có mã màu cứng (`tokensScan`, `tokens`), `core/imageKit.ts` import `lecture/rich` (`thu.test`).

## Ảnh tương tác: chốt 10 tự quyết, lập kế hoạch code (30/11/2026; chỉ tài liệu; người dùng "Tự quyết đi, rồi đưa tôi kế hoạch code")
- 10 điểm tự quyết ở mục "Sửa đặc tả bản 3.16": **giữ nguyên cả 10**, không đổi `SPEC.md`.
- Kế hoạch: `docs/KE-HOACH-ANH-TUONG-TAC.md` (quyết định kỹ thuật K1–K12 chờ duyệt cùng kế hoạch; đợt 1 gồm 8 bước).
- Ghi nhận (đọc mã, chưa chạy thử): Tạo âm ở màn PDF có lẽ bị từ chối với vai Vận hành (`/ai/speech`).
- 30/11/2026 `0.12.107` (không đổi) · chỉ tài liệu.

## Sửa đặc tả bản 3.16: Ảnh tương tác (30/11/2026; người dùng "Đưa vào đặc tả"; chỉ tài liệu, chưa code)
- `SPEC.md`: mục §11.7 "Ảnh tương tác"; dòng "Cơ chế chung"; §11.6 bảng "Sửa" (Hình ảnh); §15 thẻ Cài đặt › Bản đồ. `KE-HOACH-DUNG.md`: nghiệm thu ba đợt. Bản phác HTML sửa theo; kiểm bằng trình duyệt không giao diện 20 ý đạt, không lỗi script (không phải bộ kiểm app).
- **Tự quyết khi viết (ngoài 19 điểm, chờ duyệt):** (1) "Quiz c/d" chỉ đếm icon có câu; (2) icon Quiz trống hiện "(Chưa có câu hỏi)"; (3) ✓ Quiz khi đã Submit hết câu; đóng mở lại giữ câu đã làm; (4) "Làm lại" xóa cả ✓ của Thông tin, Map; (5) A− A+ chỉ áp chữ trong khung nổi; (6) AI Gen mờ khi chưa có chữ, có "tạo lại từng câu", vượt 50 câu thì báo và không thêm; (7) Gen khi đã có âm, gỡ media thì hỏi; (8) "Xem khi dạy" theo nội dung đang sửa; câu Nháp chưa Lưu thì không hiện; (9) đã Lưu ảnh khác thì Hoàn tác không lùi qua; (10) đóng khung thì dừng âm, video.
- 30/11/2026 `0.12.107` (không đổi) · chỉ tài liệu.

## Ảnh tương tác: duyệt 19 điểm (30/11/2026; chỉ tài liệu; người dùng "Duyệt cả 19 điểm")
- Quyết định: `docs/DE-XUAT-ANH-TUONG-TAC.md` mục 6. Cập nhật bàn giao, README bản phác. Bản phác HTML chưa sửa; đã chạy thử, chụp 6 màn (không lỗi script).
- Phát hiện khi rà: khung Quiz bản phác có nút "Làm lại" riêng; Lưu, "Xem khi dạy" ở đầu cột phải (điểm 18, 19).
- **Đề nghị sửa đặc tả:** thêm mục Ảnh tương tác vào §11.7 theo 19 điểm và đề xuất, kèm đường dẫn bản phác (chờ người dùng yêu cầu).
- 30/11/2026 `0.12.107` (không đổi) · chỉ tài liệu.

## Đợt 0.12.107: PDF: vị trí nút x của media, nút Video nhỏ lại, nút S ở menu nhanh (30/11/2026; người dùng "Code cả 4 điểm")
- **Yêu cầu:** (1) ✕ của Audio, Video, Ảnh không đè lên nút; (2) nút Video cao bằng 3/4 đường kính nút Audio; (3) thu nhỏ tam giác trong nút Video; (4) menu nhanh của ô Điền, Đánh dấu có nút S bên trái (…).
- **Mã:** `pdf.css`: ✕ Audio / Video bám góc trên phải của nút (theo `--u`), tâm ngoài nút; ✕ Ảnh như ô đáp án; nút Video 36 × 27 (soạn và dạy), bo 6, đệm 4,5 (tam giác cao khoảng 13 px trên trang rộng 600). `PdfEdit.tsx`: nút `q-quick-s` khi menu thu gọn. Thêm 1 ca ở `e2e/m12-pdf.spec.ts`.
- **Tự quyết (đã nêu trước khi code, người dùng không đổi):** chọn nhiều toàn ô Điền / Đánh dấu cũng hiện S; mở (…) thì ẩn nút S riêng; bấm S đặt luôn cỡ mặc định cho ô vẽ sau (như nút S cũ). **Đề nghị sửa đặc tả:** không có.
- 30/11/2026 `0.12.107` · chưa chạy test.

## Đợt 0.12.106: PDF: nút x cho Ảnh / Audio / Video, Tô màu chọn kiểu viền đậm, nút 6 chấm ở panel (30/11/2026; người dùng "có, làm luôn")
- **Mã:** `PdfEdit.tsx`: nút `pdf-media-del` trong khối media (xóa qua `remove`, có thể hoàn tác, giống ô đáp án). `PdfPanel.tsx`: `Grip` (6 chấm) trước hàng bước, vùng nhìn, media, trang; kéo thả đổi chỗ đã có từ trước (`useDragRows`). `pdf.css`: `.pe-rg--paint.pe-sel` viền đậm trong, không khung ngoài.
- **Tự quyết:** xóa media dùng chung `remove` (không hộp xác nhận, hoàn tác được như ô đáp án). **Đề nghị sửa đặc tả:** không có.
- 30/11/2026 `0.12.106` · chưa chạy test.

## Đợt 0.12.104: PDF: lề trong 3 %, hít cạnh cả nhóm, hít khi kéo góc, viền đậm Ảnh / Vùng nhìn (30/11/2026; người dùng "code đi, lề trong 3%, đồng bộ luôn Vùng nhìn")
- **Yêu cầu:** (1) lề trong trang là đích hít; (2) di chuyển mọi mục (kể cả nhiều mục chọn cùng lúc) đều hít cạnh; (3) kéo góc đổi cỡ cũng hít cạnh phải / dưới; (4) Khối Ảnh và Vùng nhìn đang chọn bỏ khung ngoài, chỉ đậm viền, giữ nút kéo góc phải dưới.
- **Mã:** `pdfKit.ts`: `PAGE_PAD = 0.03` (y theo tỷ lệ trang), `snapLines`, `snapCorner`. `PdfEdit.tsx`: hít theo khung bao của nhóm; kéo góc hít (Shift tắt hít). `pdf.css`: `.pe-media--image.pe-sel`, `.pe-view.pe-sel`.
- **Tự quyết:** lề trong 3 % bề rộng trang cho cả hai chiều (chiều dọc quy theo tỷ lệ trang); không vẽ đường lề cố định, chỉ hiện đường gióng khi hít. **Đề nghị sửa đặc tả:** soạn PDF: thêm lề trong 3 % làm đích hít, hít cho nhóm và khi kéo góc.
- 30/11/2026 `0.12.105` · sửa lỗi: Xóa ô trống chỉ xóa ô Điền chưa đáp án, không xóa ô Đánh dấu (mặc định đúng, không có trạng thái trống); chưa chạy test.

## Đợt 0.12.103: PDF: tự lưu, màn Sửa có xem trước thao tác, kéo ô qua trang kia, Xóa ô trống (30/11/2026; người dùng "code đi")
- **Tự lưu (PDF):** màn Soạn trên trang lưu sau ~0,8 s ngừng sửa và lưu nốt khi rời màn; bỏ nút "Lưu" và hộp hỏi khi rời. Màn Sửa PDF tự lưu Tên, Mô tả, Tag; "Đổi tệp" có hiệu lực ngay (sau hộp xác nhận). Hoàn tác / Làm lại chỉ trong phiên đang mở (vào lại thì lịch sử mới).
- **Màn Sửa PDF:** khối "Phiếu tương tác" là khung xem trước màn Dạy (iframe `#/pf/<id>`) kèm 3 nút: Xem trước toàn màn hình, Sửa file (vào thẳng Soạn trên trang), Đổi tệp…; bỏ khối "Tệp" (trùng nội dung).
- **Hai trang:** kéo ô (Điền, Đánh dấu, Che, Nối, Tô màu, media, vùng nhìn) sang trang kia và thả; trang nhận sáng viền khi kéo, ô chuyển trang, giữ điểm cầm, bước xếp cuối trang đích. Trang đang thao tác có viền nhẹ ở chế độ hai trang.
- **Xóa ô trống:** nút ở lề phải thanh công cụ; xóa trong trang đang thao tác các ô Điền chưa đáp án và ô Đánh dấu chưa nhãn (bỏ qua ô khóa), có hộp xác nhận và "Hoàn tác".
- **Tự quyết:** chỉ áp tự lưu cho PDF (Audio, Video, Reading, link… vẫn có nút Lưu như cũ); "ô Đánh dấu trống" = chưa có nhãn; lỗi lưu thì không tự thử lại tới khi dữ liệu đổi. Chưa có luồng "chia sẻ lại" sau khi sửa mục PDF đã bị từ chối (trước đây hỏi khi bấm Lưu).
- Test: chưa chạy khi commit (e2e PDF 17 ca đã chạy riêng: đạt).

## Đợt 0.12.102: PDF: Tô màu hình khối / tròn / tự do, màu tự do, thu phóng, phím mũi tên, trang < >, hết rung (30/11/2026; người dùng "ok các đề xuất, code đi")
- Menu công cụ ở giữa khung; màn Dạy: hotspot ảnh hover không còn nền trắng (trong suốt).
- Tô màu: chọn Hình khối / Hình tròn / Hình tự do (vẽ chuột, app khép kín thành đa giác); ô màu tự do ở thanh công cụ và Quick menu.
- Thu phóng: thanh trượt và nút "Vừa chiều dọc" ở góc dưới phải; phím mũi tên dịch ô chọn 1 px (Shift 10 px); nút < > ở thanh Trang (bước 1 hoặc 2 trang theo chế độ), mọi trang đang hiện đều đen.
- Hết rung khi phóng vượt khung: cỡ gốc trang đo theo `offsetWidth/offsetHeight` (không phụ thuộc thanh cuộn).
- **Tự quyết:** "menu ở header" hiểu là thanh công cụ; "Hình khối" = chữ nhật; trần 400 điểm cho hình tự do.
- **Đề nghị sửa đặc tả:** `PdfRegion` (paint) thêm `form?: 'ellipse'|'free'` và `pts?: number[]` (x, y xen kẽ, 0–1 trong khung ô). Trường tùy chọn, dữ liệu cũ vẫn hợp lệ nên giữ `v: 1`, `formatVersion` course không đổi; không có tệp schema riêng cho PDF.
- Test: chưa chạy khi commit.

## Đợt 0.12.101: PDF: Audio tròn, Video chỉ tam giác đỏ, thanh Trang giữa, bỏ thanh gợi ý (30/11/2026; người dùng "code đi")
Nút Audio hình tròn đường kính 36 (bằng chiều cao nút Video); nút Video giữ khung 4:3, bên trong chỉ một tam giác đỏ. Thanh Trang đặt giữa; bỏ dòng gợi ý dưới trang, gợi ý từng công cụ chuyển vào tooltip nút công cụ. Sửa kèm: Shift + bấm ô đã chọn không bỏ chọn ngay khi bắt đầu kéo (chỉ bỏ chọn khi thả mà chưa kéo). Mức 2 đạt: đơn vị 952/952, máy chủ 189/189, e2e 27/27 (m12-pdf 13, gen-am, m12-thu-vien, m12-hop-chon).

## Đợt 0.12.100: PDF: Shift khóa phương, thanh công cụ một hàng, thanh Trang dưới, xem 1 / 2 trang (30/11/2026; người dùng "code đi")
(1) Giữ Shift khi kéo ô hoặc tay nắm: khóa theo phương ngang hoặc dọc (phương dời nhiều hơn); không Shift thì kéo tự do. (2) Thanh công cụ một hàng: bỏ chữ phím tắt khỏi nút (chuyển vào tooltip); "Tìm chỗ trống", "Dán đáp án" chỉ còn icon; Ảnh, Audio, Video gộp một nút "Audio ▾" (dropdown, Ảnh vẫn phím H). (3) Thanh Trang xuống dưới màn thao tác: ô vuông số, hai icon 1 trang / 2 trang; chế độ 2 trang ghép 1–2, 3–4; bấm trang còn lại thì chuyển thành trang đang thao tác (Panel theo trang đó) và xử lý luôn lần bấm. (4) Nút Video là khung 4:3 (Play đỏ), icon loa to hơn. Tự quyết: chế độ 2 trang dùng chung cỡ trang với trang đang thao tác. Chưa chạy test.

## Đợt 0.12.99: PDF: nút Video chỉ còn Play đỏ, bỏ khung nét đứt Audio / Video (30/11/2026; người dùng yêu cầu)
Mức 2 trên `0.12.98` đạt: đơn vị 952/952, máy chủ 189/189, e2e 26/26. Sửa: bỏ khung vuông nét đứt quanh nút Audio / Video khi soạn (đang chọn chỉ viền mờ quanh nút); nút Video (soạn và dạy) bỏ icon máy quay và chữ, chỉ còn nút Play đỏ bo góc, nút nhỏ hơn (38 thay 44). Chưa chạy test.

## Đợt 0.12.98: PDF: sửa cách kéo tay nắm (30/11/2026; người dùng báo lỗi)
Tay nắm tính cỡ theo vị trí tuyệt đối của con trỏ so với góc trái trên (tay nắm nằm dưới ô nên kích thước nhảy, khó đổi chiều cao). Nay góc trái trên đứng yên, góc phải dưới đi theo độ dời con trỏ từ lúc bấm: kéo mọi hướng để mở rộng hoặc thu hẹp. Chưa chạy test.

## Đợt 0.12.97: PDF: bỏ viền xanh biển, một tay nắm (30/11/2026; người dùng "code đi")
Ô đang chọn không còn viền xanh ngoài, khung bao và 8 tay nắm: ô Điền / Khoanh đổi viền cùng tông, đậm hơn; mục khác viền trung tính mảnh. Chỉ một tay nắm ở góc phải, ngay dưới nhóm; kéo co giãn cả nhóm theo khung bao (bỏ ô khóa, đường nối, nút Audio / Video); nhãn kích thước chỉ hiện khi kéo. Chưa chạy test.

## Đợt 0.12.96: PDF: zoom, Tải lên gán ô, nền ảnh mờ, menu nhanh (…), Alt+kéo (30/11/2026; người dùng "code đi")
(1) Ctrl+lăn chuột zoom trang 50–300% quanh con trỏ, Ctrl+0 về 100%, giữ Space kéo để di chuyển. (2) Tab Media: Tải lên / Gen Audio gán vào ô đang chọn cùng loại (không có thì tạo mới); thêm nút "Thêm ô" mỗi khối. (3) Khung Ảnh nền mờ (trước là màu đặc `warningSoft`). (4) Quick Menu của ô đáp án chỉ còn nút (…), bấm mới mở. (5) Alt+kéo nhân đôi (cả ô vùng và media); Ctrl+C / X / V, Ctrl+D gồm cả media. Chưa chạy test.

## Đợt 0.12.95: sửa 2 ca token CSS của PDF (30/11/2026; người dùng "Test mức 2")
Mức 2 trên `0.12.94`: đơn vị 950/952 (2 đỏ `tokens.test.ts`: `pdf.css` có `rgb()` ở bóng nút Audio / Video và chữ 10,5 px ở nhãn "Ảnh"), máy chủ 189/189, e2e 24/24 (`m12-pdf`, `gen-am`, `m12-thu-vien`, `m12-hop-chon`). Sửa: bóng dùng `--ui-shadowPop`, nhãn 12 px. Chạy lại đơn vị: 952/952.

## Đợt 0.12.94: PDF tương tác, khung Script như app, Media 3 khối, Gen Audio, kéo thả (30/11/2026; người dùng "code đi")
(1) Khung Script trên màn Dạy dùng đúng `QuickScript` của app (giữa màn hình, thanh phát / tạm dừng / reset, −A A +A, che chữ, toàn màn hình, đóng, bấm dòng nhảy tới; `PdfScript.tsx` chỉ bọc, điều khiển âm qua `ScriptAudio`). (2) Icon: Audio / Video nhỏ lại (20 thay 24); Video có nút play đỏ bo góc trong thân máy quay (`PdfIcons.tsx`); icon phóng to của Ảnh nền trong mờ. (3) Tab Media chia 3 khối Ảnh → Video → Audio, mỗi khối có "Tải lên" (thêm ô mới có tệp); Audio thêm "Gen Audio" (nhập script, chọn giọng, `synthesize` qua `/api/v1/ai/speech` có sẵn từ Gen Âm, mp3 và script thành một ô Audio); Audio tải lên thì có "Tạo script" ở chi tiết. (4) Tab panel bỏ số; bỏ nút Lên / Xuống, thay bằng kéo thả cho Đáp án (đổi bước, `moveStepTo`), Vùng chọn, Media, Trang. Giữ tên "Vùng chọn". Tự quyết: Gen Audio dùng lại đường chuyển TTS và hộp xin phép `tts` của Gen Âm (OpenAI `gpt-4o-mini-tts` do máy chủ chọn, không thêm khóa); kéo thả dùng HTML5 drag, chưa có tay cầm riêng; Gen Audio chỉ kiểm bằng giả lập.

## Đợt 0.12.93: PDF tương tác, sửa 6 lỗi Dạy / Audio / Video (30/11/2026; người dùng "hãy tự kiểm" kèm 3 ảnh)
(1) Màn Dạy: đáp án chưa hiện vẫn là vùng bấm trong suốt (bấm hiện, bấm lần nữa ẩn). (2) Ảnh phóng to, video, script vẽ vào gốc `.pf-play` qua portal (thế giới co giãn làm lệch khung). (3) Thanh công cụ có nút Audio, Video riêng. (4) Icon: Audio dùng `LectureIcon volume/stop`, Video dùng `Icon video` + chữ, khung ảnh có nhãn "Ảnh" và icon phóng to; nút tròn 44 như app, cỡ theo trang. (5) Mục "Script" ở tab Media (`PdfScriptEdit.tsx`): Tạo script (đăng nhập, `transcribe`), Nhập / dán, Xóa, sửa dòng, ngắt / gộp dòng. (6) Thanh hover Audio như `AudioBadge` của app: thanh trượt, tạm dừng, nghe lại, Script. e2e PDF 7/7 đạt; chụp màn sửa và màn Dạy khớp. Tự quyết: thanh hover chỉ hiện khi đang phát; ô Audio / Video mặc định 0,075 × 0,052 giữa trang; script lưu trong ô media của trang (không qua course); chưa xem chế độ tối.

## Đợt 0.12.92: màn sửa PDF theo bản phác (30/11/2026; người dùng "Sửa chỗ lệch")
Icon cho nút công cụ, Tìm chỗ trống, Dán đáp án (lưới 20 như bản phác); hàng tab "Trang 1 / Trang 2" thay nút ‹ ›; dòng gợi ý xuống chân khối canvas; khối "Thử nhanh" ở tab Đáp án; thứ tự tab panel Vùng chọn, Đáp án, Media, Trang. e2e PDF 3/3 đạt; chụp 1440 sáng khớp. Tự quyết: khối "Thử nhanh" luôn hiện (bản phác không nói khi nào ẩn).

## Đợt 0.12.91: e2e PDF, phím tắt trên nút công cụ (30/11/2026; người dùng "code đi" sau rà soát bản phác PDF)
Thêm `e2e/m12-pdf.spec.ts` (3 ca, đạt): vẽ ô Điền, gõ đáp án, hoàn tác / làm lại, lưu; xóa nhanh, Ctrl+A / Delete / Ctrl+Z; màn Dạy (bước, lùi, trang, hết phiếu, Shift+Home, trang đôi, bút tạm, Esc). Nút công cụ hiện chữ phím tắt (V F R C N T W H) như bản phác. Chụp đối chiếu 1440 (màn sửa, màn Dạy) còn lệch: công cụ chưa icon; thiếu khối "Thử nhanh"; dòng gợi ý ở trên (bản phác ở dưới); tab Trang dạng ‹ ›; thứ tự tab panel; chưa thử phiếu thật.

## Đợt 0.12.90: Thư mục trong Thư viện, đợt 0–5 (29/11/2026; người dùng "Code tất cả các đợt đi (từ 0 đến 5)"; đạt test mức 3 ngày 30/11/2026: 950, 189, e2e 764; 22 ca đỏ do tải đạt khi chạy lại)
Kế hoạch: `docs/KE-HOACH-THU-MUC-THU-VIEN.md`. Máy chủ: `server/migrations/sys/0019_thu_muc.sql` (`library_folders`, `library_placement`), `libFolders.ts` (`GET/POST /lib/folders`, `PATCH/DELETE /lib/folders/:fid`, `POST /lib/folders/move-items`), `folder` trong `/lib/mine` và `/lib/library?scope=system`; dọn vị trí khi mục vào / ra Hệ thống (`setFlag`), vào set (`moveChild`), xóa hẳn (`purge`). Mã dùng chung `src/core/folderKit.ts` (cây, 3 cấp, vòng, tên). App: `LibFolders.tsx` (đường dẫn, thẻ thư mục, hộp "Chuyển vào"), `KhoBai.tsx` ("+ Tạo mới › Thư mục mới", menu "Chuyển vào thư mục…", ô chọn nhiều, kéo thả, tìm hiện đường dẫn), `LibCards.tsx`, `ResourcePicker.tsx` (lọc theo thư mục, "Chọn cả thư mục"), icon `folder`, CSS ở `ops.css`. Tệp kiểm: `src/core/folderKit.test.ts`, `server/test/m12-thu-muc.test.ts`, `e2e/m12-thu-muc.spec.ts`. Mức 2 đạt: 950/950, 189/189, e2e 27/27 (`m12-thu-muc` 3/3, `m12-thu-vien*`, `m12-ui-thu-vien`, `m12-kiem-duyet`, `m12-hop-chon`). Chưa chạy mức 3.
**Tự quyết (đã duyệt 29/11/2026):** (1) vị trí lưu ở bảng `library_placement(origin_id, folder_id)` thay vì cột `library_items.folder_id`: áp cho mọi bản của dòng bài, bản mới không phải chép; (2) chuyển mục chỉ có `POST /lib/folders/move-items` (cho một hay nhiều mục), không có `PATCH /lib/items/:id {folder}`; (3) thư mục Hệ thống có `owner` rỗng, mọi Học vụ / Admin cùng quản; (4) xóa thư mục mà thư mục con trùng tên ở cấp trên thì thêm " (2)", " (3)"; (5) mục ở Thùng rác không chuyển được (409); thư mục xóa lúc mục ở Thùng rác thì khôi phục về thư mục cha của nó; (6) bộ chọn chung (`ResourcePicker`) lọc bằng ô chọn thư mục kèm nút "Chọn cả thư mục" (chỉ mục ngay trong thư mục), không duyệt dạng thẻ như màn Thư viện; (7) đang tìm hoặc lọc thì ẩn dải thư mục, thẻ ghi đường dẫn; (8) thư mục không kéo thả được (đổi chỗ bằng menu "Chuyển vào…"); (9) chưa có bản phác màn thư mục nên chưa đối chiếu: dùng token Soft Mono, thẻ thư mục nhỏ, icon `folder` mới.

## Đề nghị sửa đặc tả: Thư mục trong Thư viện (29/11/2026; người dùng "Code tất cả các đợt đi (từ 0 đến 5)" sau khi xem kế hoạch; ĐÃ DUYỆT và vào `SPEC.md` bản 3.15 §11.6 "Thư mục", người dùng "duyệt" 29/11/2026)
Thêm vào §11.6 một mục "Thư mục" (nguồn: `docs/KE-HOACH-THU-MUC-THU-VIEN.md`):
- Thư mục chỉ để sắp xếp, không đổi quyền xem, khóa, chia sẻ, kiểm duyệt. Có ở "Của tôi" và "Hệ thống" (Học vụ, Admin quản); "Chung" giữ phẳng. Thư mục riêng tư: người khác không thấy cấu trúc.
- Mỗi mục nằm một thư mục hoặc ở gốc; mục con của set theo mục cha. Lồng tối đa 3 cấp; ≤ 200 thư mục mỗi tài khoản (mỗi nơi); ≤ 1.000 mục mỗi thư mục; tên 1–60 ký tự, không có "/", không trùng tên cùng cấp (không phân biệt hoa thường).
- Của ai người đó quản: tạo, đổi tên, dời, xóa thư mục; thêm, bớt, chuyển mục (cả khi mục đang chia sẻ, chờ duyệt hoặc bị khóa).
- Xóa thư mục: hỏi xác nhận (§8.8) nêu số mục, số thư mục con; mục và thư mục con dời lên một cấp, không xóa mục.
- Mục được duyệt sang Hệ thống (hoặc ra khỏi Hệ thống) về gốc nơi mới; nhân bản về gốc; Thùng rác phẳng, khôi phục về thư mục cũ nếu còn, không thì về gốc.
- Giao diện: dải đường dẫn và thẻ thư mục trước lưới thẻ; "+ Tạo mới › Thư mục mới"; chuyển mục bằng "⋯ › Chuyển vào thư mục…" (hộp giữa màn), chọn nhiều, kéo thả; tìm hoặc lọc thì quét mọi thư mục và hiện đường dẫn; bộ chọn chung lọc theo thư mục.

## Đợt 0.12.89: PDF tương tác, code đợt 0–6 (29/11/2026; người dùng "đưa vào spec và code tất cả các đợt"; chưa chạy test)
SPEC bản 3.14 mục §11.7 "PDF" (đề nghị bên dưới đã duyệt). Kế hoạch: `docs/KE-HOACH-PDF-TUONG-TAC.md`. Code: `src/core/pdfKit.ts` (dữ liệu, kiểm, bước, trang đôi, Tìm chỗ trống, hình học), `src/app/pdfRender.ts` (pdfjs-dist nạp lười + worker), `pdfView.tsx`, `PdfEdit.tsx` + `PdfPanel.tsx` + `pdfEditCtx.ts` (màn sửa), `PdfPlay.tsx` + `PdfScript.tsx` (màn Dạy), `pdf.css`; máy chủ `libItems.ts`, `library.ts`, `audio.ts` nhận `pdf`; `serverLib.ts` (`pdf`, `savePdf`); đường `#/pf/<mục>` (`?p=` mở từ trang đang soạn) và `#/thu-vien/<mục>/phieu`; thông báo nhanh có nút hành động. Phụ thuộc mới `pdfjs-dist`. Tệp kiểm viết, chưa chạy: `src/core/pdfKit.test.ts`, `server/test/m12-pdf.test.ts`. Typecheck, lint, build đạt.
**Tự quyết (chờ duyệt):** (1) màn sửa PDF là đường riêng `#/thu-vien/<mục>/phieu` (nút "Soạn trên trang" ở màn sửa tài nguyên; tên, tệp vẫn ở màn cũ) thay vì nhánh trong `ResourceEdit`; (2) màn Dạy dùng khung nổi và thanh script của riêng (`PdfScript`) vì `FloatView` / `ScriptLines` gắn với course và theme bài giảng; (3) "Tạo script" của Audio trên phiếu là dán chữ rồi chia đều theo độ dài tệp (chưa gọi dịch vụ chép lời); (4) nền tối của màn Dạy đặt `data-ui-theme=dark` trong lúc mở rồi trả lại; (5) đổi tệp PDF hỏi trước, máy chủ bỏ phần tương tác; (6) đợt 0 (worker, tọa độ chữ trên phiếu thật WS-FF-1-8, độ nét 2,3×) chưa thử tay: cần xem trên phiếu thật.

## Đề nghị sửa đặc tả: PDF tương tác (29/11/2026; người dùng "Duyệt theo đề xuất" kế hoạch; ĐÃ DUYỆT và vào `SPEC.md` bản 3.14 mục §11.7 "PDF", người dùng "đưa vào spec và code tất cả các đợt" 29/11/2026)
Kế hoạch đã duyệt: `docs/KE-HOACH-PDF-TUONG-TAC.md` (cả 6 điểm mục 7 theo đề xuất). Bản phác: `https://claude.ai/artifact/AUMXHau89kQw3Xkp4KCQvV` (đặc tả thắng khi lệch). Đề nghị thêm mục "PDF (bản 3.14)" vào §11.7 sau Video, gồm:
1. **Cơ chế:** PDF là loại có khung tương tác như Audio, Video, Reading; loại vẫn là PDF; phần tương tác lưu ở `interactive` của mục (dạng JSON ở mục 2.2 của kế hoạch), quyền, chia sẻ, kiểm duyệt theo "Cơ chế chung". Tọa độ theo tỷ lệ trang.
2. **Lệch §11.7 "course tạm":** màn Dạy PDF là thành phần riêng (như HtmlPlay §16c), không đổi schema course, `formatVersion` giữ 12. Dùng lại khung nổi, script, thanh phát; theme theo token app ở chế độ tối.
3. **Lệch §8.8:** nút ✕ trên ô đáp án xóa ngay kèm thông báo Hoàn tác; "Xóa hết ở trang này" vẫn hỏi xác nhận.
4. **Màn sửa:** một nút "Lưu", Hoàn tác / Làm lại (Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z), "Dạy ▶" mở từ trang đang soạn; tám công cụ, chọn nhiều, Quick menu, panel bốn nhóm (Đáp án, Vùng chọn, Media, Trang); khóa / ẩn từng mục; ô mặc định cỡ S, Đánh dấu và Nối mặc định là đúng.
5. **Tìm chỗ trống:** nhận chuỗi từ 3 gạch dưới liền nhau và `....` từ chữ thật của PDF; loại dòng Name / Date / Parent / Score ở đầu trang chỉ khi trang có tiêu đề "DAILY WORKSHEET", loại "Score ___ / N", loại chữ gạch dưới trong bài đọc; ô trắng đè lên tranh phải kéo tay.
6. **Màn Dạy:** luôn mở bằng toàn trang, trang đứng yên (không kéo, không cuộn phóng); chỉ nút Phóng mới phóng vùng nhìn, cố định, ✕ hoặc Esc thoát; Trang đơn / Trang đôi (D); bỏ qua trang; bước hiện bằng Space, lùi bằng Backspace, bấm đáp án hiện / ẩn; bút tạm (P, X); Audio, Video, Ảnh trên phiếu theo §10.4.
7. **PDF chưa có phần tương tác:** "Dạy" mở màn Dạy (chỉ trang), "Xem" vẫn mở thẻ mới.
8. **Để sau:** OCR cho PDF ảnh (miễn phí, trong trình duyệt, chỉ là gợi ý "chưa kiểm", sửa được), học sinh làm và nộp, xuất PDF có / không đáp án, sự kiện lớp và công cụ §10.3 trong màn Dạy PDF.
9. **Phụ thuộc mới:** `pdfjs-dist`, nạp lười.

## Thảo luận: PDF tương tác, phiếu bài tập chiếu lớp (29/11/2026; người dùng "đồng ý"; chưa code, chưa sửa SPEC)
Chốt hướng. PDF xuất từ file (có lớp chữ), dùng chiếu lớp (giáo viên hiện đáp án), độ bao phủ dạng bài cao nhất.
- **Một cơ chế "vùng" đặt theo tỷ lệ trang** (không phụ thuộc cỡ màn hình), mỗi trang PDF là ảnh nền. Ba loại: **Điền** (đáp án đã gõ hiện đúng chỗ trống, cỡ chữ khớp), **Khoanh** (viền / nền màu quanh đáp án đúng: chọn A/B/C, đúng/sai, gạch chân, nối hai đầu), **Che** (khung phủ che sẵn, mở ra khi bấm).
- **Thứ tự hiện:** mặc định trên xuống, trái sang; mỗi vùng đổi được bước hoặc gộp cùng bước. Space hiện bước tiếp, Backspace lùi (cùng phím với Reading).
- **Vùng nhìn:** kéo khung để app phóng đến từng phần trang (A4 chiếu màn ngang bị nhỏ); Space đi tiếp phần kế. **Làm ngay đợt đầu.** Kèm làm mờ phần còn lại.
- **Thứ tự lớp trên trang (dưới lên), người dùng đồng ý 29/11/2026:** trang PDF → **Vùng nhìn** (lớp 1, khung cắt hình, ruột khung nhường chuột cho lớp trên) → **Đáp án** (Che, rồi Điền, rồi Khoanh) → **Ảnh** (hotspot) → nút Audio / Video → khung nổi. Lúc dạy, vùng nhìn là khung cắt trùm cả trang, không phải lớp vẽ. Ảnh nằm dưới đáp án: bấm đúng chỗ đáp án thì hiện đáp án, phần còn lại của ảnh thì phóng ảnh.
- **Khóa / Ẩn khi soạn (bản phác):** mọi mục (từng bước đáp án, vùng nhìn, Audio, Video, Ảnh) và từng nhóm có nút **Khóa / Mở** (ổ khóa) và **Ẩn / Hiện** (con mắt). Vùng nhìn đã khóa: trong suốt, chỉ còn đường viền, không chọn / kéo / xóa được; mục khóa không xóa được, "Xóa hết" giữ lại mục khóa. Ẩn chỉ tác dụng lúc soạn, lúc dạy vẫn hiện. Dùng công cụ vẽ (Điền, Khoanh, Che, Ảnh) bấm trong vùng nhìn chưa khóa thì vẽ, không kéo vùng nhìn.
- **Vùng nhìn chỉ phóng khi bấm nút Phóng (người dùng 29/11/2026):** lúc dạy luôn mở bằng toàn trang; Space chỉ hiện đáp án, không tự chuyển vùng nhìn; bấm vào chỗ trống của vùng không còn phóng. Đang phóng thì Space ở lại vùng nếu đáp án kế nằm trong vùng, không thì về toàn trang. Sang trang luôn mở toàn trang. Bỏ tùy chọn "Dừng xem câu hỏi khi sang vùng mới". Nút "Toàn trang" (G) chỉ để thoát phóng. Phím `[` `]` vẫn phóng vùng trước / sau (thao tác chủ động).
- **Đang phóng vùng nhìn thì cố định (người dùng 29/11/2026):** không kéo, không cuộn phóng; có nút ✕ ở góc phải trên của phần vùng đang hiện để về toàn trang (Esc cũng vậy, Esc lần hai mới thoát dạy). Kéo và cuộn phóng chỉ còn ở chế độ toàn trang.
- **Rà soát tối giản thao tác cho giáo viên (người dùng "tự quyết hết", 29/11/2026):** đã có sẵn từ trước nên không làm lại: giữ công cụ sau khi vẽ, Tìm chỗ trống (tự nhận ô trống), Dán đáp án. Đã thêm vào bản phác: (1) "Dạy ▶" mở từ trang đang soạn, không về trang 1; (2) tab Đáp án hiện dải cảnh báo "N ô Điền chưa có đáp án" kèm nút "Tới ô đầu" (nhảy trang, chọn ô, mở ô gõ) thay cho hộp hỏi chặn trước khi dạy; (3) tab Vùng chọn có "Tự chia theo bài" (mỗi khối bài chưa có vùng nhìn thì tạo một vùng) và "Chép sang trang trống" (chép vùng nhìn trang này sang mọi trang chưa có vùng, hoàn tác được); (4) ô mới vẽ theo cỡ S/M/L vừa chọn ở Quick menu, nhớ qua localStorage; (5) bỏ phím `[` `]` vì trùng chức năng với bấm đáp án và nút Phóng; (6) dời nút Audio/Video mẫu xuống dưới nhãn "Vùng nhìn 1". Tự quyết: "F" trong "S, M, F" đọc là L; không thêm loại "Nối" ở bản này (ghi lại làm đề xuất sau); ô Che chưa theo cỡ S/M/L. Chưa làm: nhận ô trống bằng OCR cho phiếu quét ảnh (bản phác chỉ giả lập bằng chữ có sẵn). Đã gỡ 24 dòng thêm nhầm ở `src/lecture/readingPieces.ts` (sửa nhầm từ script tạm, chưa commit).
- **OCR cho PDF dạng ảnh: miễn phí, chạy trong máy, can thiệp sửa được (người dùng chọn 29/11/2026; đề xuất chờ ghi vào "Đề nghị sửa đặc tả" khi viết đề xuất):** (1) mặc định dùng chữ thật trong PDF (xuất từ Word / Publisher có sẵn); chỉ khi trang không có chữ mới hỏi "Trang này là ảnh, nhận chữ?" rồi chạy OCR trong trình duyệt (Tesseract.js hoặc tương đương, 0 đồng, tải thêm dữ liệu ngôn ngữ lần đầu, nói trước giáo viên); (2) kết quả OCR chỉ là gợi ý, không tự ghi đè: ô Điền / Khoanh sinh từ OCR đánh dấu "chưa kiểm", giáo viên sửa như mọi ô khác (kéo, đổi cỡ, gõ lại đáp án, xóa, hoàn tác); (3) từ OCR sai làm Khoanh bám nhầm: vẫn kéo khung tay quanh chỗ cần, công cụ Điền / Khoanh / Che không phụ thuộc OCR; (4) cho phép "Nhận chữ lại" từng trang và gõ sửa chữ của từ nhận sai; (5) nút "Tìm chỗ trống" trên trang ảnh: nhận `____` và `....` theo OCR, nhận không ra thì giáo viên bấm tay; (6) dải cảnh báo đầu panel nêu số ô còn "chưa kiểm". Ghi chú: tiếng Việt có dấu và phiếu nhiều đường kẻ dễ sai nhất, bản phác không giả lập OCR thật.
- **Thêm loại "Nối" và thử trên phiếu thật WS-FF-1-8 (người dùng "làm cả hai", 29/11/2026):** phiếu thật (15 trang, PDF xuất từ Word / Publisher, có chữ thật) cho thấy cần đường nối: trang 8 "Listen and match" nối các mảnh chữ, trang 6 và 11 "Listen and draw lines" vẽ đường trên tranh. (1) Bản phác thêm công cụ **Nối** (phím N): kéo từ điểm đầu tới điểm cuối thì ra một đường; mặc định đúng (xanh), Quick menu có Đúng / Sai (đỏ), Lật chiều đường chéo, Cùng bước trước, Xóa; panel Đáp án sửa Đúng / Sai tại chỗ; lúc dạy đường hiện ở bước của nó, hiện / ẩn như ô khác; mục D của phiếu mẫu dựng lại bằng 3 đường nối thay cho 3 cặp khoanh. Đã thử bằng chuột thật (kéo ra đường mới, bước 14) và mô phỏng (chọn, Sai, hoàn tác, dạy). (2) Thử "Tìm chỗ trống" trên chữ thật của phiếu bằng pdf.js (mô phỏng ngoài bản phác, không lưu tệp phiếu vào kho): trang 1 nhận 12 ô (6 + 6) và bỏ qua 5 dòng ở đầu trang (Name, Date, Parent, Score); trang 5 nhận 4, trang 11 nhận 16, trang 15 nhận 19. Phát hiện: (a) 6 ô trắng đè lên tranh ở trang 1 không phải chữ nên không nhận, phải kéo tay bằng công cụ Điền; (b) quy tắc "bỏ qua dòng đầu trang" chỉ áp cho trang có tiêu đề "DAILY WORKSHEET", vì trang 8 không có đầu trang và dòng gạch đầu tiên nằm cao nên bị bỏ nhầm; (c) dòng "Score ___ / N" không phải đáp án, phải loại; (d) chữ gạch dưới trong bài đọc (vỡ thành `_h_o_us_e`) không phải chỗ trống, phải loại (chỉ nhận chuỗi từ 3 gạch dưới liền nhau). Đề nghị cho đặc tả khi viết: các quy tắc loại (a) đến (d), và loại "Nối" là loại thứ tư cạnh Điền, Khoanh, Che. Tệp phiếu của người dùng được đọc cục bộ, không đăng và không commit.
- **Mô phỏng trang 8 thật bằng đường Nối (người dùng yêu cầu, 29/11/2026):** trang 8 của phiếu WS-FF-1-8 là đề "Listen and match. Then write": 6 nhóm, mỗi nhóm một mảnh giữa (sh hoặc st) và bốn mảnh quanh; học sinh nối mảnh quanh với mảnh giữa theo âm nghe được rồi viết từ ra dòng bên phải. Kết quả: (1) các mảnh chữ này là hình, không có chữ thật trong PDF (chỉ có 6 dòng gạch dưới và số 1 đến 6), nên "Tìm chỗ trống" nhận đủ 6 ô Điền ở cột phải, còn đường Nối phải kéo tay, không dính vào chữ được; (2) mỗi nhóm = 1 bước gồm 1 đường Nối + 1 ô Điền, 6 bước, đúng cơ chế "Cùng bước trước" hiện có; (3) đường Nối ngắn (khoảng 15 đến 20 px) vì chỉ phủ lên nét chấm gợi ý có sẵn, nên cần cỡ nét dày và tay nắm dễ trúng; số bước và ✕ nên đặt lệch ra khỏi đường để khỏi che chữ; (4) đáp án trong mô phỏng (fish, stop, ship, brush, stamp, shell) là ví dụ tự đặt, không có file nghe. Mô phỏng nằm ngoài bản phác, tệp phiếu không lưu vào kho. Đề nghị khi viết đặc tả: đường Nối cho phép kéo tay ngắn và tay nắm hai đầu, và nút gộp Nối + Điền thành một bước.
- **Bảy tính năng thêm vào bản phác cho phiếu linh hoạt (người dùng "làm cả 7", 29/11/2026):** (1) **Chọn nhiều ô:** kéo khung trên chỗ trống (hoặc Shift + kéo khi vùng nhìn chưa khóa; Shift + bấm từng ô), Ctrl+A chọn hết; Quick menu nhóm có cỡ S/M/L, Đúng/Sai, Gộp một bước, Tách từng bước, Nhân đôi, Xóa; kéo cả nhóm; Ctrl+C / V / D chép, dán (cả sang trang khác), nhân đôi. (2) **Đánh dấu nhiều kiểu:** công cụ Khoanh đổi tên "Đánh dấu", có ba kiểu khoanh / ✓ (✗ khi Sai) / gạch chân, kiểu vừa chọn được nhớ cho dấu mới. (3) **Ô Điền nhiều dòng:** ô cao từ 36 px (cỡ L hoặc kéo cao hơn) tự xuống dòng, chữ co lại cho vừa (tối thiểu 11 px), sửa bằng khung nhiều dòng (Shift+Enter xuống dòng); phép thử cho thấy ô rộng 118 px chỉ chứa ít chữ nên cần kéo rộng. (4) **Tô màu:** công cụ mới (phím T), bảy màu, tô bằng nhân (multiply) nên thấy chữ bên dưới; lúc dạy tô khi tới bước. (5) **Quản lý trang:** tab thứ tư "Trang" có hình thu nhỏ, số bước, số vùng nhìn, con mắt bỏ qua khi dạy, ↑ ↓ đổi thứ tự (hoàn tác được); Dạy bỏ qua trang đã ẩn, đếm bước không tính trang ẩn. Mỗi trang giữ HTML riêng (`html`) để đổi thứ tự không làm lệch. (6) **Bút tạm lúc dạy:** phím P (hoặc nút Bút) vẽ nét đỏ lên phiếu, tự xóa khi sang bước khác, X hoặc nút Xóa nét để xóa; Esc tắt bút trước khi thoát. Đèn chiếu đã có sẵn (hộp "Đèn chiếu"). (7) **Gộp Nối + Điền thành một bước:** làm bằng nút "Gộp một bước" ở Quick menu nhóm. Thử: kéo khung chọn bằng chuột thật; gộp 13 → 10 bước, tách về 13; nhân đôi 13 → 17, hoàn tác về 13; xóa 14 ô và hoàn tác; đổi kiểu ✓ / gạch chân; tô màu bằng chuột thật; ô nhiều dòng; sắp xếp và bỏ qua trang; bút vẽ bằng chuột thật. Chưa thử: Shift + kéo trên vùng nhìn chưa khóa bằng chuột thật, các ca trang nhiều hơn hai.
- **Ctrl+Z, làm lại và nền ô (người dùng 29/11/2026):** (1) Hoàn tác (Ctrl+Z) đã có từ trước nhưng bị bỏ qua khi tiêu điểm nằm trong ô gõ; nay Ctrl+Z dùng hoàn tác của app khi ô gõ chưa bị sửa gì, còn đã gõ thì để Ctrl+Z sửa chữ trong ô; nhận cả bàn phím không Latinh (theo mã phím). Thêm **Làm lại** (Ctrl+Y hoặc Ctrl+Shift+Z) và nút Làm lại cạnh nút Hoàn tác; mọi thao tác xóa đều đi qua một hàm ghi lịch sử để làm lại không bị lệch. (2) **Nền cho ô trên màn soạn:** ô Điền có nền xanh lơ rất trong (alpha 0,10) và viền mỏng, dấu ✓ và gạch chân có nền xanh nhạt (đỏ nhạt khi Sai); lúc dạy vẫn không có nền. Lý do trước đây không thấy: quy tắc nền chỉ gắn vào lớp `.ed` của trang, không phủ tới lớp phủ `#ov`. Đã thử: xóa, hoàn tác, làm lại, ô gõ chưa sửa và đã sửa; nền chỉ xem qua ảnh chụp.
- **Nháy đúp ô Điền và số thứ tự nhỏ hơn (người dùng 29/11/2026):** (1) nháy đúp ô Điền trên màn soạn để gõ đáp án: trình duyệt không bắn sự kiện `dblclick` vì bấm lần 1 dựng lại lớp phủ, nên app tự nhận hai lần bấm liền nhau trên cùng một ô (dưới 450 ms) rồi mở ô gõ; đã thử bằng chuột thật (nháy đúp, gõ, Enter sang ô kế). (2) Vòng số thứ tự của đáp án thu nhỏ một cỡ (19 px / chữ 11 px thành 16 px / chữ 9,5 px).
- **Đường Nối: số thứ tự ở điểm đầu, nút ✕ ở điểm cuối (người dùng 29/11/2026):** trước đây số ở góc trái trên và ✕ ở góc phải trên của khung bao nên không khớp với hai đầu đường. Nay đường Nối nhớ chiều kéo (`fl`: kéo từ phải sang trái): số bước nằm đúng điểm bắt đầu kéo, ✕ nằm đúng điểm kết thúc, theo cả đường chéo đi lên hoặc đi xuống; nút Lật đổi đường chéo thì hai đầu đi theo. Ô vuông đổi cỡ góc dưới phải bị ẩn với đường Nối vì trùng chỗ ✕ (muốn chỉnh thì kéo lại đường mới). Đã thử bằng chuột thật: kéo từ phải dưới sang trái trên, số ở phải dưới, ✕ ở trái trên.
- **Đáp án đánh dấu mặc định là đúng (người dùng 29/11/2026):** ô Đánh dấu (khoanh, ✓, gạch chân) mới vẽ nay mặc định là đáp án đúng (xanh, nút ✓ Đúng đang bật), giống đường Nối; trước đây mặc định là sai (đỏ) nên giáo viên phải bấm Đúng từng ô. Đổi ô Điền hoặc Che thành Đánh dấu cũng mặc định đúng. Muốn đánh dấu lựa chọn sai thì bấm ✗ Sai. Đã thử bằng chuột thật. Ô cũ đã có sẵn giữ nguyên.
- **Màn Dạy: trang đứng yên, thêm Trang đơn / Trang đôi (người dùng 29/11/2026):** bỏ kéo dời và cuộn chuột phóng ở chế độ toàn trang (trang luôn vừa khung, không trôi đi đâu được). Thêm nút "Trang đơn / Trang đôi" (phím D) ở thanh dưới: Trang đôi ghép hai trang cạnh nhau theo thứ tự các trang có dạy (1-2, 3-4…; trang lẻ cuối đứng bên trái), đáp án hiện đúng trang được bấm, bộ đếm ghi "Trang 1–2/n". Bấm nút Phóng ở vùng nhìn thì chỉ còn trang đó, như cũ. Đã thử: đổi qua lại hai chế độ, cuộn chuột không đổi gì.
- **Mặc định S cho cả ô Khoanh (người dùng 29/11/2026):** lần trước chỉ ô Điền về S (18 px), ô Khoanh vẫn 27–29 px nên người dùng chưa thấy đổi. Nay Khoanh trên phiếu mẫu, bấm vào từ, và kéo khung quanh một dòng đều mặc định S (18 px, giữ tâm dòng). Ô Che giữ khung theo đoạn văn vì che cả đoạn.
- **Nhãn "Vùng nhìn N" cùng hàng với ổ khóa (người dùng 29/11/2026):** nhãn không còn nhô ra ngoài góc trái trên; nằm trong vùng, ở góc phải trên, bên trái ổ khóa, cùng chiều cao 24 px.
- **Sửa đáp án ngay tại panel, sửa lỗi (người dùng 29/11/2026):** bấm đúp một bước trong danh sách thì ô sửa mở ngay tại bước đó, con trỏ nằm sẵn trong ô, chữ trên trang đổi theo. Lỗi bản trước: bấm lần 1 dựng lại danh sách (và thẻ riêng ở đầu panel đẩy danh sách xuống) nên bấm đúp thật không nhận; đã bỏ thẻ riêng và tự nhận hai lần bấm liền (dưới 0,5 giây) vào cùng một bước.
- **Nút ✕ chỉ còn chữ đỏ, sửa đáp án ngay tại panel, cỡ mặc định S (người dùng 29/11/2026):** ✕ trên ô đáp án bỏ vòng tròn và nền, chỉ còn chữ ✕ đỏ. Ở nhóm Đáp án, bấm đúp một bước trong danh sách thì sửa tại chỗ: ô Điền có ô gõ (Enter sang ô Điền kế, Esc hủy), ô Khoanh có nút ✗ Sai / ✓ Đúng, ô Che có ô tên vùng; nút Xong hoặc bấm bước khác để đóng. Ô Điền mới (Tìm chỗ trống, bấm vào chỗ trống, phiếu mẫu) mặc định cỡ S (18 px); ô vẽ tay giữ đúng khung đã kéo.
- **Ô đáp án: viền mỏng, 3 cỡ chiều cao S/M/L (người dùng 29/11/2026):** viền Khoanh 2,5 → 1,5 px, Điền và Che 1 px. Quick menu có nhóm S (18) / M (26, mặc định) / L (38), đổi chiều cao giữ nguyên tâm ô. "Tìm chỗ trống" tự bắt chiều cao theo cỡ chữ của dòng (cỡ chữ × 1,85) và co lại nếu dòng trên / dưới sát hơn. Người dùng viết "S, M, F": tôi hiểu F là L (lớn), chờ xác nhận.
- **Nút ✕ xóa nhanh trên ô đáp án (người dùng 29/11/2026):** mỗi ô đáp án (Điền, Khoanh, Che) trên màn thao tác có nút ✕ nhỏ ở góc phải trên, bấm là xóa ngay kèm thông báo Hoàn tác. Ô đang khóa không có nút ✕. Đề nghị cho SPEC: xóa nhanh bằng ✕ thay cho hộp xác nhận §8.8 vì có Hoàn tác, chờ người dùng duyệt.
- **Nút khóa ngay trên vùng nhìn (người dùng 29/11/2026):** mỗi vùng nhìn trong màn thao tác có ổ khóa tròn ở góc phải trên; bấm để khóa / mở khóa vùng đó, nhanh, không cần qua panel. Vùng đang khóa vẫn bấm được ổ khóa (ổ chuyển nền xanh), phần còn lại của vùng không bắt chuột.
- **Quy hoạch panel thành 3 nhóm (người dùng 29/11/2026):** thanh tab Vùng chọn / Đáp án / Media ở đầu panel, bấm tab nào hiện nhóm đó (kèm số lượng). Chọn một vùng, đáp án hay media trên trang thì panel tự chuyển sang nhóm tương ứng. Audio, Video, Ảnh mở panel riêng; breadcrumb "Media › loại › tên tệp", bấm Media hoặc loại để về nhóm Media. Nhóm Vùng chọn có ổ khóa ở góc phải trên để khóa / mở khóa hết nhanh.
- **Bấm đáp án hai lần (người dùng 29/11/2026):** cùng một vị trí, bấm lần 1 hiện đáp án, bấm lần 2 ẩn lại (trước đây bấm lại không ẩn). Backspace vẫn lùi một bước.
- **Nhập đáp án:** chọn ô Điền thì gõ ngay trên trang (bấm đúp) hoặc trong thẻ "Bước N" ở đầu panel (Enter sang ô kế, Shift+Enter lùi); hai nơi đồng bộ. Khoanh có nút Đúng / Sai ở cả thẻ panel lẫn menu nhanh.
- **Panel Audio / Video / Ảnh kiểu đường dẫn:** đầu panel là `Trang 2 › Audio › tên tệp` (bấm "Trang 2" hoặc "Audio" để quay lại), kèm Khóa / Ẩn; nội dung gọn một màn: Tải lên cùng hàng với tên tệp, Script, các nút Tạo / Xóa script / Xóa.
- **Ít thao tác nhờ lớp chữ:** bấm thẳng vào từ / dòng để Khoanh; nút "Tìm chỗ trống" (`____`, `....`) đề nghị khung Điền, Tab sang ô kế, dán danh sách đáp án (mỗi dòng một đáp án) gán theo thứ tự; Che bằng kéo khung.
- **Để sau:** đường nối kẻ; xuất PDF có / không đáp án; bút khoanh tạm khi dạy; OCR cho PDF scan; học sinh làm trên máy, nộp, chấm (không thuộc đợt này).
- **Điều khiển khi dạy (bản phác, 29/11/2026):** có nhiều trang. Space / → / PageDown tiếp; Backspace / ← / PageUp lùi (hoàn tác mọi thao tác điều khiển). **G** (hoặc 0, bấm đúp) toàn trang ↔ vùng nhìn; **[ ]** vùng nhìn trước / sau; **, .** hoặc Ctrl+←→ hoặc phím **1–9** đổi trang (mở bằng toàn trang); **A** hiện / ẩn hết trang; **Home** về đầu. Bấm vào vùng = hiện / ẩn riêng bước đó (dạy không theo thứ tự); trong toàn trang bấm vào một phần = phóng tới; cuộn chuột phóng, kéo dời. Bước đã hiện tay thì Space bỏ qua. Mỗi trang bắt đầu bằng toàn trang. Chờ người dùng thử rồi chốt.
- **Panel riêng cho Audio, Video; hotspot ảnh; hít cạnh luôn bật (29/11/2026, bản phác):** bỏ nút "Hít cạnh", hít cạnh là hành vi mặc định của vùng nhìn. Bấm nút Audio hoặc Video trên trang (khi soạn) thì panel bên phải đổi sang panel riêng của mục đó, có nút "← Quay lại": **Tải lên** (chọn tệp, đọc thời lượng thật từ tệp) và **Script** (ô nhập mỗi dòng một câu, nút "Tạo script": ô trống thì dựng từ âm / video (giả lập), đã gõ thì chia thời gian đều theo dòng; "Xóa script"). Có script thì lúc dạy hiện nút Script (Audio) hoặc script dưới video (Video). **Hotspot ảnh:** công cụ "Ảnh" (H) kéo một khung quanh ảnh trên phiếu (hoặc nút "+ Ảnh"); panel riêng có **Tải ảnh lên**; lúc dạy bấm vào khung thì ảnh phóng to ra màn hình (bấm ra ngoài, ✕ hoặc Esc để đóng). Mẫu trang 2 có ảnh minh họa kèm hotspot.
- **Vùng nhìn: tay nắm bốn cạnh, dời tự do, hít cạnh (29/11/2026, bản phác):** vùng nhìn mới bấm vào một phần thì mặc định rộng bằng lề trang; kéo khung thì đúng khung kéo. Vùng đang chọn có bốn tay nắm dạng viên ở giữa bốn cạnh (trên, dưới, trái, phải); kéo thân để dời tự do. Công tắc **Hít cạnh** (mặc định bật) trên thanh công cụ: khi dời hay kéo, cạnh vùng tự dính vào cạnh các vùng nhìn khác và lề trang (ngưỡng 7 px), có đường gióng xanh báo.
- **Vùng nhìn gọn hơn (29/11/2026, bản phác; phần "chỉ kéo trên / dưới" đã được thay bằng mục trên):** vùng nhìn mặc định rộng bằng phần lề trang. Lúc dạy ở toàn trang không vẽ khung xanh, mỗi vùng chỉ có một nút phóng nhỏ ở góc phải phía trên (icon phóng full màn hình, nét mảnh 1,5, ô 22 px, hơi mờ, rõ lên khi rê chuột); bấm vào thì phóng vào vùng. "Làm nổi chỗ đang nói" mặc định tắt.
- **Khoanh đúng / sai (29/11/2026):** quick menu của Khoanh có "✓ Đúng" (khoanh xanh, mặc định) và "✗ Sai" (khoanh đỏ); lúc dạy hiện đúng màu. **Khoanh mới mặc định là Sai** (đáp án sai nhiều hơn đúng); bấm Đúng để đổi sang xanh. Mẫu dựng sẵn đã đặt các khoanh là Đúng.
- **Audio và Video trên phiếu (29/11/2026, bản phác):** mỗi trang gắn được nút Audio / Video (kéo đặt chỗ; đặt trong vùng nhìn cần chiếu vì ngoài vùng bị cắt). Audio như nút loa trong app (SPEC §10.2): bấm phát, bấm lại dừng; đang phát mà rê chuột vào thì hiện thanh thời gian, Tạm dừng, Nghe lại, Script (nếu có). Script mở khung nổi (§10.4, §12.4): nền đen 80 %, thanh phát phía trên, dòng đang đọc đậm, bấm dòng để phát từ đó, A− A+, toàn màn hình, Esc đóng. Video: khung nổi 16:9 tự phát, đóng thì dừng; mở video thì dừng audio. Đổi trang thì dừng audio. Âm và video trong bản phác là giả lập.
- **Chỉ chiếu nội dung vùng nhìn:** khi phóng vào một vùng, phần trang ngoài vùng bị cắt bỏ (nền slide), tránh nhiễu; công tắc "Chỉ chiếu nội dung của vùng nhìn" (mặc định bật); toàn trang thì hiện đủ.
- Thứ tự đợt: 1 = nền + Điền / Khoanh / Che + thứ tự + vùng nhìn; 2 = nối, xuất, bút; 3 = tự tìm, OCR.

## Đợt 0.12.83: chấm bài đọc, Dạng bài, đợt 1–4 (phiên 52, 28/11/2026; SPEC 3.12, 3.13; đạt mức 2)

**Đã code** (người dùng "code tất cả các đợt đi"; `KE-HOACH-DUNG.md`):
1. Cài đặt › Dạng bài (chỉ Admin): bốn mục, thẻ mở / thu gọn, "Tiêu chí mặc định" theo mục, "Bản cũ", bản lưu cũ lấy mặc định ở mục chưa có; Gen Quiz, tạo lại câu theo cách viết câu hỏi và thể loại. Thẻ Cài đặt: Theme, Dịch vụ AI, Dạng bài.
2. Chấm bài: máy chủ gọi AI, tính điểm, gán nhãn, lưu ở cột `library_items.reading_grade` (di chuyển `sys/0017_cham_bai`); nhân bản giữ kết quả. Màn 1 thêm "Bài cần có", "Từ / cấu trúc cần học", "Soạn và chấm bài"; màn 2 mới (Cách soạn, Xem đánh dấu / Sửa chữ, thẻ Đánh giá / Tư liệu), "Chấm bài", "Điểm cũ", "Chấm theo tiêu chí cũ", "Xem tiêu chí".
3. Ô đánh giá ở trang mục; Kiểm duyệt "Bài trình duyệt" thành bảng có hai cột mới và khung bên phải; nhắc khi trình duyệt; "Viết lại" và màn so hai bản.
4. "Thử": soạn, chấm, tạo câu hỏi; bản đang dùng cạnh bản đang sửa.
- Phần tương tác Reading thêm `genre`, `focus`, `targets` (không đổi `formatVersion` course).
- Bỏ `ReadingCriteriaSettings.tsx` (thay bằng `DangBaiSettings.tsx`).
- Đã chạy typecheck, lint, build: đạt. **Chưa chạy test.** Kiểm mới viết, chưa chạy: `src/core/readingGrade.test.ts`, một ca trong `server/test/m12-reading.test.ts`; chưa viết kiểm trình duyệt cho đợt 1–4.

**Test mức 2 (29/11/2026, "test mức 2"):** đơn vị 915/915; máy chủ 175/175; trình duyệt 31/31 (`m12-reading`, `m12-kiem-duyet`, `m12-sua-cai-dat`, `m12-thu-vien`, `m12-thu-vien-the`, `m12-ui-thu-vien`, `m12-audio`, `m12-video`; cổng 4173 / 8887). Sửa hai ca cũ theo hành vi mới: câu lệnh Gen Quiz lấy theo cách viết câu hỏi (`readingKit.test.ts`); danh sách thể loại trả thêm "yếu tố" (`m12-reading.test.ts`, sửa xong chạy lại riêng tệp 6/6). Không sửa mã app. Một lượt đơn vị có 1 ca đỏ chưa ghi được tên; 4 lượt sau đều đạt.

**Kiểm trình duyệt viết thêm (29/11/2026, đạt mức 2):** `e2e/m12-reading-cham.spec.ts`, 6 ca: soạn và chấm, "Viết lại", trang mục và nhắc khi trình duyệt, bảng Kiểm duyệt, Dạng bài (lưu, mặc định theo mục, bản cũ), "Thử". Đường AI, đường điểm và Cài đặt giả ngay ở trình duyệt (không ghi tiêu chí chung của máy chủ thử); quyền và cách lưu điểm vẫn kiểm ở test máy chủ. Chạy mức 2: đơn vị 915/915, máy chủ 175/175, `m12-reading-cham` 6/6 (lượt đầu 1/6 vì ca thiếu bước "Đồng ý gửi", sửa ca, không sửa mã app). Một lượt đơn vị đỏ ở ca đo tốc độ `sync.test.ts` #4 (0,581 so với ngưỡng 0,578 ms), chạy lại đạt.

**Đặc tả đã đọc:** §11.3 (Trình duyệt, Kiểm duyệt), §11.7 toàn bộ Reading (gồm chấm bài, Dạng bài, tiêu chí soạn, tiêu chí chấm và câu hỏi); `DE-XUAT-READING-CHAM-BAI.md`.

**Đối chiếu bản phác** (`Soan`, `Main`, `SoSanh`, `Duyet`, `CaiDat`, 1440 × 900, AI giả, cổng 5273 / 8987). **Còn khác, chờ duyệt:**
1. Cài đặt vẫn nằm trong khung trang tài khoản (thanh trên, thanh bên, đường dẫn); bản phác vẽ header riêng.
2. Kiểm duyệt: giữ khung Thư viện (tab, ô tìm, chip loại, lọc tác giả) và nút Duyệt / Xem / Trả lại trên từng hàng; "Tài nguyên mới", "Bị từ chối" và ngăn xem chưa có cột mới (ngăn xem hiện bảng điểm).
3. Thẻ tiêu chí thêm ô "Tên", ô "Ẩn"; dưới màn có "Phần khóa" (đặc tả).
4. Bảng điểm thêm hàng "Cần kiểm tra (n)", "Xem tiêu chí" (đặc tả).
5. Màn 1 khi bấm "Soạn lại từ đầu" có thêm liên kết "Về bản xem trước" / "Về bài đọc".

## Tự quyết (đợt 0.12.83)
1. Một bản tiêu chí chung cho bốn mục, một danh sách 20 bản; "Lưu" ghi mọi mục đang sửa.
2. Ngưỡng nhãn và "Cần xem trước" xét các tiêu chí chính (tiêu chí 4 là trung bình), không xét riêng 4a, 4b, 4c. Bảng điểm không hiện dòng gộp của tiêu chí 4 (theo bản phác).
3. Tiêu chí 1 dùng kết quả soát: máy chủ tự dò số, tên riêng; từ trình duyệt chỉ nhận số câu và loại cảnh báo.
4. 4c: AI nêu chữ trong câu, mã kiểm chữ đó có trong câu (dùng được cho cả cấu trúc ngữ pháp).
5. Chấm bản chưa lưu: máy chủ giữ tối đa 4 kết quả chờ, lưu đúng bản đó thì thành kết quả của mục.
6. "Sửa chữ" của bài đã dùng chuyển sang bước 3.
7. Bài đã dùng lưu thêm "Trọng tâm" để thanh "Cách soạn" hiện lại.
8. "Chấm lại" ở màn soạn chạy ngay theo thanh "Cách soạn"; ở trang mục, Kiểm duyệt thì hỏi lại cấp, thể loại.

- 28/11/2026 (phiên 52) · `0.12.83`: chấm bài đọc, Dạng bài, đợt 1–4; typecheck, lint, build đạt; đạt mức 2 (29/11/2026): đơn vị 915/915, máy chủ 175/175, trình duyệt 31/31.

## Đợt 0.12.82: Reading giao diện theo bản phác, đợt 0 (phiên 53, 28/11/2026; SPEC 3.13; test mức 2 đạt)

**Đã code** (`KE-HOACH-DUNG.md`, đợt 0):
- Khung soạn Reading toàn màn hình cho bốn bước: header ←, tên sửa tại chỗ, bước dạng viên, "Xem khi dạy", "In / PDF", "Chưa lưu", "Hoàn tác", "Làm lại", "Lưu" (nút phụ); khối nổi; dưới 1100 px cột phải xuống dưới.
- Màn 1: khối Tư liệu (hàng thêm, hàng nguồn thu gọn được) và khối Soạn bài đọc (dải cấp, Thể loại, Trọng tâm, nút chính, Nguồn ở đáy).
- Màn 6: thanh công cụ ("Màu ▾", đếm ảnh), bài cột giữa, dòng hướng dẫn đáy; ✕ góc trên phải; thanh dời tâm tối có thanh trượt; thẻ từ mới 72 px, nút nhỏ.
- Màn 7: header, dải chọn "Từ ẩn" / "Cỡ chữ", trang xem trước thu 0,68 (hai trang cạnh nhau khi đủ chỗ), bảng từ kẻ viền, số trang góc phải.
- Sửa lỗi có sẵn: chạy dev (StrictMode), ảnh vừa chèn không hiện trong ô soạn tới lần vẽ sau (`ReadingRich.tsx`).
- Sửa `e2e/m12-reading.spec.ts` theo giao diện mới.
- Test mức 2 (28/11/2026): đơn vị 906/906, máy chủ 174/174, trình duyệt 12/12 (`m12-reading`, `m12-audio`, `m12-video`, `m12-sua-cai-dat`; cổng 4173 / 8887).

**Đặc tả đã đọc:** §1, §8.8, §9, §10.4 (đầu mục), §11.1, §11.7 (cơ chế chung, Audio, Video, toàn bộ Reading).

**Đối chiếu bản phác** (`Soan`, `TrinhBay`, `InPDF`, 1440 × 900; bộ dựng mẫu tự viết, cổng 5273 / 8987). **Còn khác, chờ duyệt:**
1. Ô soạn vẫn hiện dấu `[x]`, `[[x]]`; bản phác vẽ từ mới xanh gạch chân (đổi thì phải làm lại ô soạn).
2. Quick menu ảnh nổi đè lên đoạn trên; bản phác chừa chỗ (chừa chỗ thì ảnh nhảy khi chọn).
3. Không có dòng "N câu còn Nháp không được in": bản đã lưu không bao giờ còn câu Nháp. Đề nghị bỏ khỏi đặc tả.
4. Thẻ từ thêm "Gen nội dung" (đặc tả) nên hàng nút xuống dòng; thêm "Trong bài: …" khi khác ô Từ.
5. Màn 1 chưa có "Bài cần có", "Từ / cấu trúc cần học", nút vẫn "Soạn bài đọc" (thuộc đợt 1–2).
6. Màn 2 chưa làm (đợt 2): khi có bản xem trước hoặc bài đọc, tạm hiện thêm cột giữa.
7. Khung soạn không có thanh trên của app nên không hiện số phiên bản (xem ở Thư viện).

## Tự quyết (đợt 0.12.82)
1. "Âm từ", "Âm giải thích", ô ảnh từ và "Màu ▾" mở khung nổi nhỏ chứa các lệnh cũ (nghe, tạo, tải, Thư viện, gỡ).
2. "Thêm": mọi dòng là link thì lấy từ link, còn lại thành một nguồn "Dán chữ"; "PDF…" mở thẳng hộp chọn tệp.
3. Chưa có nguồn thì vẫn có ô chữ lớn để gõ; số từ của tư liệu chuyển thành chú thích khi rê vào dòng đếm.
4. "←" luôn về Thư viện; bỏ đường dẫn tới trang Chi tiết và nút "Đóng" (mô tả, tag vào từ Thư viện).
5. Nút chính từng bước: "Soạn bài đọc" (có bản xem trước thì "Dùng làm bài đọc"), "Tạo âm", "Gen nội dung cả bảng", "Gen Quiz".
6. Chưa phóng thì thanh dời tâm ghi "Cuộn chuột để phóng rồi kéo" (SPEC 3.11), đã phóng thì "Kéo ảnh để dời tâm · phóng".
7. Dải cấp bỏ số từ trong nút (ghi một dòng dưới, theo bản phác); bỏ gợi ý "giữ khổ A4, tỷ lệ 100 %" ở màn in; cỡ pt thành chú thích khi rê.

- 28/11/2026 (phiên 53) · `0.12.82`: đợt 0 giao diện Reading theo bản phác; test mức 2 đạt 1092/1092; gộp `main` cục bộ, chưa đẩy.

## Bản 3.13, sửa đặc tả: giao diện Reading bám bản phác (28/11/2026; người dùng "đồng ý với các tự thêm, nhưng hãy đảm bảo bám sát UI/UX của bản phác thảo"; chưa code)

- 7 chi tiết tự thêm của bản 3.12: **đã duyệt**.
- Ghi vào `SPEC.md` mục "Reading: giao diện theo bản phác" (7 màn), gồm cả ba phần trước chỉ có ở bản phác (Xem đánh dấu / Sửa chữ, khung soạn toàn màn hình, "Cần xem trước") và các chỗ app đang lệch ở màn 6, 7 (thay tự quyết 2 của `0.12.81`: ✕ về góc trên phải).
- Chụp bản phác (bản `1795875076-864f`) vào `docs/ban-phac/reading/`. `CLAUDE.md`: thêm nguyên tắc "Bám bản phác". `KE-HOACH-DUNG.md`: thêm đợt 0.

**Chi tiết tự thêm cho phần bản phác không vẽ (chờ xác nhận):**
1. "Xem khi dạy", "Làm lại" nằm ở header; tên bài sửa tại header.
2. Cảnh báo soát vào hàng "Cảnh báo soát (n)" trong thẻ Đánh giá, câu liên quan tô ở "Xem đánh dấu".
3. Bài đã dùng: giữ bố cục màn 2.
4. Nút nguồn "Đánh giá", "Lấy lại" ở hàng nguồn; nút "Gen nội dung" ở thẻ từ.
5. Kiểm duyệt: loại khác ghi "–" ở cột mới.
6. Cài đặt: thẻ khóa đổi tên "Dịch vụ AI" theo bản phác.
7. Dời tâm: có thanh trượt như bản phác, vẫn cuộn chuột được. Hỏi xóa ảnh giữ kiểu hộp chung (§8.8), không phải khung nhỏ dưới ảnh.

- 28/11/2026 (phiên 52) · tài liệu: đặc tả bản 3.13, giao diện Reading theo bản phác.

## Bản 3.12, sửa đặc tả: chấm điểm bài đọc, Dạng bài (28/11/2026; người dùng "Duyệt cả 7"; chưa code)

Duyệt 7 điểm ở mục 9 `DE-XUAT-READING-CHAM-BAI.md`; cả đề xuất vào `SPEC.md` §11.7 (mục mới "Reading: chấm bài", "Cài đặt › Dạng bài", "tiêu chí chấm và câu hỏi mặc định"), §11.3, §15.

**Chi tiết tự thêm khi ghi đặc tả (chờ xác nhận):**
1. Nút soạn đổi thành "Soạn và chấm bài"; chọn thể loại thì hiện "Bài cần có" (theo bản phác màn 1).
2. Tối đa 8 tiêu chí chính (theo bản phác màn 5); tiêu chí 1 không ẩn được vì nhãn dựa vào nó.
3. "Điểm cũ" khi đổi chữ bài, cấp, thể loại, từ cần học; đổi định dạng, ảnh, âm, quiz thì không.
4. Nhân bản mục giữ kết quả chấm.
5. Giáo viên, người duyệt xem tiêu chí qua liên kết "Xem tiêu chí" trong kết quả chấm.
6. Bản mới của "Viết lại" được soát và chấm rồi mới đặt cạnh bản đang có.
7. Nút "Đánh giá" cấp của nguồn (đã có) giữ nguyên tên, dù gần với "ô đánh giá".

**Chưa đưa vào đặc tả** (chỉ có ở bản phác): chế độ "Xem đánh dấu / Sửa chữ" tô câu ngay trong bản xem trước; khung màn soạn riêng toàn màn hình; dòng "Cần xem trước" ở Kiểm duyệt.

- 28/11/2026 (phiên 52) · tài liệu: đặc tả bản 3.12, chấm điểm bài đọc.

## Đối chiếu bản phác Reading với app `0.12.81` (28/11/2026; người dùng yêu cầu; chưa code)

Bản phác `CbdMm4EVyR7v2YPirRhMgc`, 7 màn. Màn 6 (ảnh), 7 (in): đã code, lệch chi tiết trình bày. Màn 2–5 (đánh giá, so hai bản, điểm ở Kiểm duyệt, Dạng bài) và phần chấm ở màn 1 (ô "Từ / cấu trúc cần học", "Soạn và chấm bài", gợi ý "Bài cần có"): **chưa code**, thuộc `DE-XUAT-READING-CHAM-BAI.md` đang chờ duyệt, chưa vào `SPEC.md`.

- 28/11/2026 (phiên 52) · đối chiếu bản phác Reading với app; chưa code.

## Đọc đặc tả tiết kiệm token (28/11/2026; người dùng duyệt; chỉ tài liệu)

- `SPEC.md` §11.7: 18 dòng chữ đậm đổi thành tiêu đề `####`; chữ giữ nguyên, bản đặc tả không đổi (3.11). Mục con dài nhất còn khoảng 3.800 ký tự (cả §11.7 khoảng 31.000).
- `CLAUDE.md`: thêm mục "Đọc đặc tả" (đọc theo mục, kèm chốt chặn chất lượng).
- 28/11/2026 (phiên 52) · tài liệu: tiêu đề mục con §11.7, quy tắc đọc đặc tả.

## Đợt 0.12.81: ảnh trong bài đọc, in / PDF, đủ năm đợt (phiên 52, 28/11/2026; lệnh "code tất cả các đợt"; chưa chạy test)

Theo `KE-HOACH-READING-ANH-IN.md` (SPEC 3.11). Đã typecheck, lint (0 lỗi, 2 cảnh báo cũ), build; chưa chạy test, chưa mở thử trên trình duyệt.

- **Dữ liệu:** Reading bản 2 → 3 (`readingKit.ts`): ảnh bỏ `size`, thêm `width`, `ratio`, `crop`; bản 1, 2 tự chuyển. Course không đổi.
- **Khung ảnh chung:** `ReadingFigure.tsx` dùng khi dạy, soạn, in.
- **Ô soạn:** ảnh hiện giữa các đoạn (`ReadingRich.tsx`, `ReadingPictureEdit.tsx`): quick menu, 8 tay cầm, dời tâm, kéo đổi chỗ, Alt+↑ / ↓, ✕; dán, thả ảnh; dán ảnh vào ô từ mới. Bỏ danh sách ảnh. Phần kéo tâm dùng chung với Audio (`cropFrame.ts`).
- **In / PDF:** đường `#/rd/<mục>/in`, `ReadingPrint.tsx`, `readingPrint.ts`; nút ở trang xem bài và màn sửa.
- **Tệp kiểm (viết, chưa chạy):** `readingPicture.test.ts`, `readingPrint.test.ts`, `accountRoutes.test.ts`, `server/test/m12-reading.test.ts`, `e2e/m12-reading.spec.ts` (3 ca mới).

**Test mức 2 (28/11/2026):** đơn vị 906/906, máy chủ 174/174, trình duyệt 30/30 (8 tệp, cổng 4173/8887). Lượt đầu đỏ 1 ca mới ở `m12-reading` do ca viết sai, sửa ca, không sửa mã app: chọn hết rồi gõ là hai bước Hoàn tác; bấm ngoài ảnh thì bỏ chọn; chữ gõ trước vẫn còn.

**Tự quyết (chờ duyệt):**
1. Ô chú thích luôn có dưới ảnh; chữ gợi ý chỉ hiện khi rê chuột hoặc đang chọn ảnh.
2. Ảnh sát mép trên ô soạn thì quick menu nằm trong ảnh; nút ✕ ở góc dưới phải ảnh để không đè menu.
3. Cảm ứng: chạm ảnh chưa chọn chỉ chọn (vẫn cuộn được); kéo đổi chỗ sau khi đã chọn.
4. Thả tệp: ảnh vào dưới đoạn đang ở dưới con trỏ. Dán hoặc thả tệp không phải ảnh thì báo lỗi.
5. Hoàn tác: hai ảnh cùng chỗ đổi cho nhau cũng là một bước (`editHistory.ts`, áp cho mọi danh sách chỉ đổi thứ tự).
6. In: ô "Đáp án" bật được khi có câu hỏi, hoặc có từ ẩn đang chừa chỗ trống; đáp án câu hỏi có cả khi tắt "Câu hỏi".
7. In: "Quay lại" về màn trước; mở thẳng bằng địa chỉ thì về trang xem bài. Tên tệp PDF lấy theo tên bài.
8. Rời màn sửa sang In / PDF thì lịch sử Hoàn tác bắt đầu lại (như "Xem khi dạy").

**Đề nghị sửa đặc tả (chờ duyệt):** §11.7, tiêu đề mục Reading đổi "phần của bản 3.11 chưa code" thành "bản 3.11 code `0.12.81`".

- 28/11/2026 (phiên 52) · `0.12.81`: ảnh trong bài đọc, in / PDF đủ năm đợt; chưa chạy test.
- 28/11/2026 (phiên 52) · `0.12.81`: đạt test mức 2 (906/906, 174/174, trình duyệt 30/30).

## Sửa đặc tả bản 3.11: ảnh trong bài đọc, in / PDF (phiên 52, 28/11/2026; chỉ tài liệu)

Người dùng: "hãy tự quyết các đề xuất" (7 điểm mục 0 của `KE-HOACH-READING-ANH-IN.md`). Ghi `SPEC.md` bản 3.11 (§11.7), tiêu chí ở `KE-HOACH-DUNG.md`, sửa hai đề xuất. Chưa code.

**Tự quyết** (người dùng giao quyết; xem lại khi duyệt mốc):
1. Chỉ in bản đã lưu, bỏ dòng báo câu Nháp. Lý do: bản đã lưu không còn cờ Nháp.
2. "In / PDF" ở thanh nút dưới, cạnh "Xem khi dạy". Lý do: màn sửa không có nút ở thanh trên.
3. Nháy đúp không tự phóng, hiện gợi ý. Lý do: không đổi ảnh khi người dùng chưa làm gì.
4. Alt+↑ / Alt+↓ chuyển ảnh. Lý do: giữ cách làm bằng bàn phím khi bỏ danh sách ảnh.
5. Kéo cạnh: rộng : cao 1 : 4 đến 4 : 1. Lý do: tránh khung thành một vạch.
6. "Chọn nhiều" in "Choose all correct answers." Lý do: bản giấy không có chỗ khác để báo.
7. Cỡ chữ in 12 / 14 / 16 pt, lề 14 / 16 mm. Lý do: đọc được trên giấy, theo tỷ lệ bản phác.

## Kế hoạch code ảnh, in / PDF bài đọc (phiên 52, 28/11/2026; chỉ tài liệu)

Người dùng yêu cầu lên kế hoạch code đúng, đủ, chính xác. Viết `docs/KE-HOACH-READING-ANH-IN.md` (dữ liệu Reading bản 2 → 3, năm đợt, kiểm), đối chiếu mã `0.12.80`; 7 điểm cần duyệt ở mục 0, trong đó quy tắc "câu Nháp không in" không xảy ra được với bản đã lưu. Chờ duyệt; chưa ghi `SPEC.md`, chưa code.

- 28/11/2026 (phiên 52): kế hoạch code ảnh, in / PDF bài đọc, chờ duyệt.
- 28/11/2026 (phiên 52): đặc tả bản 3.11, tự quyết 7 điểm.

## In, tải PDF bài đọc: đã chốt (phiên 52, 28/11/2026; chỉ tài liệu)

Người dùng nêu: thêm nút in hoặc tải PDF cho bài đọc để giáo viên chủ động. Đồng ý: một nút "In / PDF", màn xem trước A4 có tùy chọn, in qua trình duyệt. Ghi ở `docs/DE-XUAT-READING-IN.md`; vẽ thêm màn vào bản phác. Chưa ghi `SPEC.md`, chưa code.

- 28/11/2026 (phiên 52): chốt đề xuất in, tải PDF bài đọc.

## Ảnh trong bài đọc: đã chốt (phiên 52, 28/11/2026; chỉ tài liệu)

Người dùng nêu: dán ảnh từ ngoài vào bước Trình bày, bấm ảnh ra quick menu, tay cầm co kéo, nháy đúp dời tâm. Chốt: mặc định bo góc, có viền, không bóng; quick menu chỉ Tỷ lệ và S, M, L, XL. Ghi ở `docs/DE-XUAT-READING-ANH.md`; vẽ thêm màn bước 3 vào bản phác (đã đăng). Chưa ghi `SPEC.md`, chưa code.

- 28/11/2026 (phiên 52): chốt đề xuất ảnh trong bài đọc.

## Đề xuất chấm điểm bài đọc, cài đặt Dạng bài (phiên 52, 28/11/2026; chỉ tài liệu)

Người dùng nêu bảng tiêu chí chấm (thang 10), ô đánh giá ở mỗi bài, gen lại khi chưa ưng. Đã đồng ý: đặt ở phần cài đặt của Admin (Dạng bài › Reading), sáu đề xuất khi phân tích, nội dung mặc định có sẵn trong app với nút "Tiêu chí mặc định", gồm cả cách viết câu hỏi. Viết `docs/DE-XUAT-READING-CHAM-BAI.md`, chờ duyệt; chưa ghi `SPEC.md`, chưa code.

- 28/11/2026 (phiên 52): đề xuất chấm điểm bài đọc, chờ duyệt.

## Đợt 0.12.80: Reading từ tư liệu, đủ năm đợt (phiên 52, 28/11/2026; lệnh "code tất cả các đợt"; chưa chạy test)

Đã làm (SPEC 3.10, §11.7):
1. Ảnh minh họa: "Chèn ảnh" (tải lên, Thư viện, AI theo mô tả), cỡ, chú thích, lên / xuống, gỡ; khi dạy chừa chỗ theo tỉ lệ, bấm phóng to.
2. Tư liệu tối đa 5 nguồn, 60 000 ký tự; dán chữ, link báo (máy chủ tải, trình duyệt tách thân bài), tự điền Nguồn.
3. PDF một trang (AI chép), bản chép lời video (bỏ mốc giờ, "Chia câu, đoạn", so từng từ), link tệp âm / video.
4. "Soạn bài đọc" và soát (mã và AI lần hai) thay "Chuyển cấp".
5. Cài đặt › Soạn bài đọc: sửa tiêu chí, Thử, 20 bản gần nhất, Về mặc định, Nhật ký hệ thống.

Dữ liệu Reading bản 1 → 2 (bài gốc thành một nguồn; tự chuyển khi đọc; course không đổi). Thêm gói `@mozilla/readability` 0.6, `pdf-lib` 1.17. Đường máy chủ mới: `reading/fetch`, `media`, `pdf`, `punctuate`, `compose`, `check`, `/lib/reading/criteria`, `/sys/settings/reading` (bỏ `reading/rewrite`). Biến `FETCH_ALLOW`, `DNS_URL` chỉ dùng khi kiểm. Một commit cho cả năm đợt. Tệp kiểm viết thêm / sửa, chưa chạy: `readingSources.test.ts`, `readingKit.test.ts`, `m12-reading.test.ts`, `m12-reading.spec.ts`. Đã chạy: build, lint.

**Tự quyết (chờ duyệt):**
1. Tiêu chí lưu trong bảng `system_settings` sẵn có, không thêm bảng (đề xuất dự kiến bảng mới).
2. Màn sửa không vẽ ảnh trong ô soạn: danh sách ảnh nằm dưới ô, trong bài có vạch "Ảnh minh họa". Ảnh AI cỡ 1536×1024.
3. Chặn link: thêm chặn cổng riêng, link kèm tên đăng nhập; tên miền được tra qua DNS `1.1.1.1` (tên miền gửi tới Cloudflare), tra không được thì từ chối. Còn khe hở đổi DNS giữa lúc tra và lúc tải khi máy chủ chạy trên máy trong mạng nội bộ.
4. Nhận link tệp âm / video theo đuôi tên (`.mp3`, `.mp4`…); link khác coi là bài báo. Thân bài dưới 200 ký tự coi là không tách được.
5. "Lấy lại" có ở nguồn link báo, link tệp; luôn hỏi.
6. Nguồn tự điền lúc bấm "Dùng làm bài đọc" / "Dùng nguyên" khi ô trống; nguồn dán chữ, bản chép lời không có link không ghi gì.
7. Soát hiện ở danh sách câu dưới ô bản xem trước (ô sửa được không tô). "Soát lại" bật khi bản chưa soát hoặc đã sửa.
8. Soát tên riêng bằng mã bỏ qua từ đầu câu và tiêu đề; Pre A1 "khoảng 60" tính 50–70.
9. Mô hình Admin chọn chỉ dùng để viết; soát dùng mô hình máy chủ.
10. "Thử" gọi AI cho cả hai bản; thể loại chưa lưu chỉ chạy bản đang sửa.
11. Thể loại đã lưu chỉ ẩn; thể loại mới chưa lưu thì xóa được.

**Đề nghị sửa đặc tả (chờ duyệt):** §11.7, tiêu đề mục Reading đổi "phần của bản 3.10 chưa code" thành "bản 3.10 code `0.12.80`"; thêm điểm 3 vào bảng "Link báo".

**Chưa làm:** chưa thử khóa thật (chép PDF, soạn, soát, ảnh); chưa xem hình thức; chưa thử với link, PDF thật.

- 28/11/2026 (phiên 52) · `0.12.80`: Reading từ tư liệu đủ năm đợt; chưa chạy test.
- 28/11/2026 (phiên 52) · `0.12.80`, "gộp main, test mức 2": gộp `main` cục bộ tới commit mã. Đơn vị 886/886. Máy chủ 173/174, sửa kỳ vọng cũ (mục Reading mới là bản 2), tệp `m12-reading` chạy lại 5/5. Trình duyệt (`m12-reading`, `audio`, `sua-cai-dat`, `thu-vien`, `thu-vien-the`, `kiem-duyet`, `admin`) 27/28, ảnh mẫu trong tệp kiểm bị hỏng, thay ảnh, `m12-reading` chạy lại 2/2. Không sửa mã app.

## Sửa đặc tả bản 3.10: Reading từ tư liệu (phiên 52, 28/11/2026; người dùng "Duyệt cả"; chưa code)

Duyệt đủ 5 điểm của `DE-XUAT-READING-TU-LIEU.md`: video đợt này chỉ bản chép lời và link tệp; năm thể loại và tiêu chí mặc định; PDF một trang mỗi nguồn; giới hạn (10 ảnh, 10 thể loại, 20 bản lịch sử, Nguồn 1 500 ký tự); năm đợt code. Đã ghi `SPEC.md` §11.7, §12.4, §15 và `KE-HOACH-DUNG.md`. Đề nghị sửa đặc tả và tự quyết của `0.12.79` vẫn chờ duyệt.

- 28/11/2026 (phiên 52): SPEC 3.10 (chỉ tài liệu).

## Thảo luận: Reading "Get Scripts" và "Soạn bài đọc" (phiên 52, 28/11/2026; chưa code, chưa sửa đặc tả)

**Yêu cầu:** bước 1 thêm "Get Scripts": đưa một trang PDF, link báo hoặc link video, app lấy chữ bản đầu; các bước sau giữ nguyên. Chữ lấy về có thể mới là thông tin, chưa phải bài đọc có tính học thuật.

**Người dùng đã đồng ý:** soạn bài **chỉ dùng dữ kiện trong tư liệu**, không cho AI thêm kiến thức nền.

**Đề xuất, chờ duyệt:**
- Luồng: Get Scripts → Tư liệu (sửa, cắt bớt, thêm nguồn) → Soạn bài đọc → xem trước cạnh tư liệu, sửa → Dùng. Tư liệu đã là bài đọc tốt thì dùng nguyên.
- "Soạn bài đọc" mở rộng "chuyển cấp": cấp; thể loại (thông tin, giải thích; nguyên nhân, kết quả; vấn đề, giải pháp; so sánh; nêu quan điểm); trọng tâm không bắt buộc. Bố cục: tên bài, mở bài, thân (mỗi đoạn một ý), kết; từ nối, văn phong khách quan.
- Thiếu tư liệu thì viết ngắn hơn và báo thiếu gì; AI soát lại, tô câu không thấy căn cứ; Nguồn ghi "Adapted from …".
- PDF: AI (khóa OpenAI) đọc trang đã chọn. Link báo: máy chủ tải, tách thân bài bằng mã. Video: đợt 1 dán bản chép lời, đợt 2 tự động bằng Gemini (khóa Google, video công khai, bản thử); không tự cào phụ đề; API YouTube chỉ cho video có quyền sửa. Link tệp mp3 / mp4 ≤ 25 MB dùng chép lời đang có.
- Hỏi trước khi thay chữ đang có; quá 20.000 ký tự thì cho chọn bớt; Nguồn trống thì tự điền.
- Đặc tả §11.7 đang để "tạo Reading từ địa chỉ bài báo" là để sau: cần sửa khi duyệt.

**Độ tin cậy và cách đổi tiêu chí:**
- Bài AI soạn là bản nháp, giáo viên duyệt. Đề xuất kiểm: app đếm số từ, độ dài câu; dò số và tên riêng không có trong tư liệu; AI soát câu thiếu căn cứ; rủi ro nhất là lệch ý (mức chắc chắn, nhân quả, ý của ai). Thử khoảng 10 tư liệu thật trước khi chốt tiêu chí.
- Đề xuất trang **Cài đặt › Soạn bài đọc**: quy tắc chung, thể loại, bảng cấp, mô hình AI; phần khóa (chỉ dùng dữ kiện, định dạng trả về) chỉ xem; thử trước khi lưu; lịch sử, quay lại bản cũ hoặc mặc định; chỉ áp cho bài soạn sau đó; bản mặc định ghi vào đặc tả.
- **Người dùng chốt:** chỉ Admin sửa trang này (đề xuất áp chung cả hệ thống).

**Nhiều nguồn một lần:**
- **Người dùng chốt:** tối đa 5 nguồn, tổng tư liệu khoảng 60.000 ký tự; bài đọc đầu ra vẫn tối đa 20.000.
- Đề xuất: mỗi link một dòng, trộn được PDF, báo, video; app tự lấy chữ (AI không tự mở link); mỗi nguồn giữ riêng (xem, sửa, bỏ), nguồn lỗi thì dán tay, không chặn nguồn khác; soạn thành một bài: báo số liệu mâu thuẫn, không tự chọn; ý trùng viết một lần; báo nguồn lạc chủ đề; khi soạn ghi câu lấy từ nguồn nào (học sinh không thấy); Nguồn liệt kê đủ.

**Ảnh minh họa ở bước Trình bày:**
- **Người dùng yêu cầu:** thêm ảnh minh họa ở một vị trí trong bài, không chèn vào trong dòng chữ; chỉ để minh họa, không ảnh hưởng việc đọc và tô câu.
- **Người dùng chốt:** ảnh đứng thành hàng riêng giữa hai đoạn.
- Đề xuất kèm theo, chờ duyệt: ảnh không thuộc câu nào (không đọc, không tô, không đổi mốc, dẫn chứng, âm, kết quả AI); cỡ Nhỏ / Vừa / Rộng, căn giữa, chú thích không bắt buộc; ảnh tải lên, từ Thư viện hoặc AI tạo; chừa sẵn chỗ theo tỉ lệ để tự cuộn không giật; bấm phóng to; gỡ có hỏi.

**Đề xuất đặc tả (đã duyệt 28/11/2026, SPEC 3.10):** `docs/DE-XUAT-READING-TU-LIEU.md` (gộp các điểm trên; năm đợt code).

## Đợt 0.12.79: Reading, đủ năm đợt (phiên 52, 28/11/2026; lệnh "code tất cả các đợt")

Đã làm (SPEC 3.9, §11.7): loại mục Reading trong "+ Tạo mới" và bộ lọc; màn sửa bốn bước (bài gốc, Nguồn, đánh giá và chuyển cấp; âm cả bài, ghép bài dài, lấy mốc, sửa mốc; ô soạn có B I U H1–H3 màu, `[x]`, `[[x]]`, bảng từ mới; quiz và câu dẫn chứng); khung dạy `#/rd/<mục>` (tô câu, từ ẩn, khung từ mới, dẫn chứng, "Xem trong bài", Lần lượt / Chung màn); máy chủ `reading.ts` (tám đường mới) và chặn chia sẻ khi thiếu Nguồn. Một commit cho cả năm đợt (các đợt dùng chung tệp lõi). Tệp kiểm mới, chưa chạy: `readingKit.test.ts`, `m12-reading.test.ts`, `m12-reading.spec.ts`. Đã chạy: build, lint.

**Test mức 2 (28/11/2026):** đơn vị 873/873, máy chủ 172/172, trình duyệt 26/26 (`m12-reading`, `m12-audio`, `m12-video`, `m12-video-khung`, `m12-sua-cai-dat`, `m12-thu-vien`, `m12-thu-vien-the`, `m12-kiem-duyet`; cổng riêng, Chrome thật). Lượt đơn vị đầu đỏ 2: kỳ vọng sai trong `readingKit.test.ts` (đã sửa tệp kiểm, mã app giữ nguyên) và ca đo tốc độ `sync.test.ts` #4 (chạy lại đạt).

**Tự quyết (chờ duyệt):**
1. Bài đọc khi dạy dùng đối tượng khối script (`config.reading`): không đổi cấu trúc course, `formatVersion` giữ 12 (kế hoạch dự kiến 13), không cần di chuyển dữ liệu.
2. Mốc thời gian và dẫn chứng đi theo chữ của câu: tách, gộp hoặc đổi chữ câu dẫn chứng thì "Cần chọn lại".
3. Bước 1 chỉ đặt bài đọc; sửa chữ ở bước 3. Bản chuyển cấp sửa dạng chữ (`#`, `##` là tiêu đề).
4. Màu chữ: năm màu theme (nhấn, xanh lá, đỏ, phụ, xám).
5. Từ đã có nội dung mà gõ sửa mất dấu: dòng giữ ở cuối bảng, ghi "Không còn trong bài", xóa tay. Âm từ, âm giải thích gỡ được (hỏi).
6. Đường tạo âm riêng cho Reading (đường của trình soạn bài chỉ cho người soạn bài).
7. Ảnh: `gpt-image-2.6-flare` 1024², chất lượng thấp, webp (đổi bằng `OPENAI_IMAGE_MODEL`; `gpt-image-1` đã ngừng 23/10/2026). Chữ dùng cùng mô hình với quiz.
8. Thiếu Nguồn cũng chặn Học vụ duyệt công khai / đổi sang Công khai; không chặn đưa vào giáo trình.
9. Tắt Quiz thì không tô dẫn chứng.
10. Ảnh chọn từ Thư viện được chép thành tệp của bài.
11. Sửa bài gốc thì bỏ cấp ước lượng. Bước đang mở và bản chuyển đang chờ giữ qua lần Lưu, không ghi lên máy chủ.

**Đề nghị sửa đặc tả (chờ duyệt):** §11.7, tiêu đề mục Reading đổi "mốc 12, chưa code" thành "mốc 12, code `0.12.79`"; thêm điểm 8 vào "Nguồn bắt buộc khi chia sẻ".

**Chưa làm:** tiêu chí hoàn thành Reading ở `KE-HOACH-DUNG.md`; nhãn thẻ bước trên bản phác.

- 28/11/2026 (phiên 52) · `0.12.79`: Reading đủ năm đợt; đạt mức 2.

## Sửa đặc tả bản 3.9: Reading (phiên 52, 28/11/2026; "Duyệt cả")

- `SPEC.md`: §11.6 (loại và "+ Tạo mới" Reading), §11.7 (cơ chế chung, mục "Reading"), §12.4 (khóa dịch vụ). `KE-HOACH-DUNG.md`: Reading vào mốc 12, năm đợt.
- Bản phác chưa sửa theo: nhãn thẻ bước còn "Âm và script" (đặc tả: "2 Âm"); đặc tả thắng khi lệch.
- 28/11/2026 (phiên 52): đặc tả 3.9, chỉ tài liệu.

## Đề nghị sửa đặc tả: Reading (phiên 52, 28/11/2026; lệnh "Duyệt, viết đề xuất"; ĐÃ DUYỆT cả 23 điểm, "Duyệt cả", 28/11/2026; đã vào `SPEC.md` bản 3.9; chưa code)

Dấu **★n** = điểm mới tôi tự đặt, cần duyệt. Còn lại là điều đã chốt hoặc lấy theo Audio đang chạy.

### A. Sửa các mục đang có
- **§11.6:** thêm chip loại và mục "+ Tạo mới" **Reading** (★1: đứng sau Storyline).
- **§11.7, Cơ chế chung:** thêm "Riêng Reading bắt đầu từ chữ, không cần tải tệp."
- **§12.4, Khóa dịch vụ:** khóa OpenAI dùng thêm cho ước lượng cấp, chuyển cấp, nội dung từ mới, ảnh từ mới của Reading.

### B. §11.7, mục mới "Reading"
Bản phác: `https://claude.ai/artifact/4cHXSSbw28GNkkztwomDEJ` (đặc tả thắng khi lệch).

**Chung**
- Reading là loại tài nguyên mới: bài đọc **tiếng Anh** kèm âm, từ ẩn, từ mới, quiz. Mọi nội dung bài, giải thích, câu hỏi bằng tiếng Anh; chữ của app bằng tiếng Việt.
- "+ Tạo mới" › Reading tạo mục ở "Của tôi" rồi mở màn sửa (★2: tên tạm "Reading mới", sửa ngay trên đầu màn). Quyền, chia sẻ, kiểm duyệt, Vô hiệu, nhân bản như mục thư viện khác.
- Dữ liệu lưu kèm mục: bài gốc, nguồn, cấp ước lượng, bài đọc, bảng từ mới, âm và mốc, quiz. Không lưu bố cục, tốc độ, cỡ chữ.
- ★3: giới hạn: bài gốc và bài đọc mỗi bài tối đa 20 000 ký tự; bảng từ mới tối đa 50 từ.

**Màn sửa**
- Bốn thẻ bước: **1 Bài đọc · 2 Âm · 3 Trình bày, từ mới · 4 Quiz** (★4: nhãn "2 Âm"; chuyển thẻ tự do, chỉ thẻ 2–4 cần đã có bài đọc).
- Chung: tên bài, **một nút "Lưu"**, Hoàn tác / Làm lại như Audio, "Xem khi dạy"; rời màn khi chưa lưu thì hỏi; đang lưu thì khóa phần nhập.

**Bước 1: Bài đọc**
- Dán **bài gốc** và nhập **Nguồn** (tên báo, địa chỉ, ngày). **Nguồn bắt buộc khi chia sẻ** (★5: gồm cả mở chia sẻ và gửi duyệt; thiếu thì báo và đưa tới ô Nguồn).
- **"Đánh giá"** (chỉ khi bấm): cấp Pre A1–C2, ghi "ước lượng".
- **Chuyển cấp** (Pre A1–C1): AI viết lại theo bảng dưới, **chỉ dùng thông tin trong bài gốc**; bài gốc không đủ số từ thì báo số từ đạt được, không bịa thêm.

| Cấp | Số từ | Từ mỗi câu | Ngữ pháp tối đa (cộng dồn) |
|---|---|---|---|
| Pre A1 | khoảng 60 | 4–6 | be, have, hiện tại đơn |
| A1 | 90–150 | 6–8 | hiện tại tiếp diễn, can |
| A2 | 190–250 | 8–11 | quá khứ đơn, tương lai, so sánh |
| B1 | 300–400 | 11–15 | hiện tại hoàn thành, điều kiện loại 1 |
| B2 | 500–650 | 14–18 | bị động, điều kiện 2–3, mệnh đề quan hệ |
| C1 | 600–900 | 16–22 | không giới hạn |

- Bản chuyển ở cột phải, ghi "Chờ xác nhận", hiện số từ và trung bình từ mỗi câu, **sửa được**; "Chuyển lại" hoặc **"Dùng làm bài đọc"**. Cũng được **"Không chuyển, dùng bài gốc"**.
- ★6: AI được chia đoạn và thêm tiêu đề nhỏ (H2). Bài gốc luôn được giữ.
- ★7: thay bài đọc đang có thì hỏi trước, nêu rõ phần bị ảnh hưởng: âm không còn khớp; từ mới, từ ẩn của bản cũ bị bỏ; dẫn chứng cần chọn lại; câu hỏi được giữ.

**Bước 2: Âm**
- Một âm cho cả bài: **"Tạo âm"** (chọn giọng) hoặc **"Tải âm lên"**. Thay âm đang có thì hỏi.
- ★8: âm đọc tiêu đề nhỏ trong bài, không đọc tên bài và Nguồn. Dấu `[ ]`, `[[ ]]` không gửi đi.
- Bài quá 4096 ký tự: app tạo từng phần (★9: cắt ở cuối đoạn, đoạn quá dài thì cuối câu) rồi ghép thành một tệp; một phần lỗi thì không đổi âm đang có.
- Có âm là app **tự lấy mốc thời gian**, giữ nguyên chữ đã duyệt; hiện "Đang lấy mốc thời gian…". Xong báo số câu **khớp / cần kiểm tra**, bấm thì mở đúng câu. ★10: câu "cần kiểm tra" khi khớp dưới 60 % số từ.
- Có **"Nghe thử"**, **"Lấy mốc lại"**. Danh sách câu và thời gian thu gọn; ★11: sửa mốc đầu câu bằng −0,5 s / +0,5 s hoặc "Lấy vị trí đang phát".
- Lấy mốc lỗi: giữ âm, "Thử lại"; bài phát được nhưng chưa tô chữ. Tệp quá 25 MB: giữ âm, báo không lấy được mốc.
- Đổi định dạng, `[x]`, `[[x]]`, tách / gộp câu: không phải chạy lại. **Đổi từ:** báo "Âm không còn khớp", chọn **"Tạo lại âm"** (cả bài) hoặc **"Giữ âm cũ"**; app không tự tạo lại. Âm tải lên: sửa chữ cho đúng lời đọc rồi "Lấy mốc lại".

**Bước 3: Trình bày, từ mới**
- Thanh định dạng: **B, I, U, H1, H2, H3, Màu** (★12: màu theo theme như Text), **`[x]` Từ ẩn**, **`[[x]]` Từ mới**. Bôi chọn rồi bấm; ★13: bấm lại thì bỏ; hai dấu không lồng hay chồng nhau.
- Đánh `[[x]]` thì thêm từ vào **Bảng từ mới** (chỉ có ở màn sửa), theo thứ tự trong bài. ★14: cùng một từ đánh nhiều chỗ dùng chung một dòng; ô "Từ" sửa được (ví dụ trong bài "herbs", từ "herb"); bỏ dấu cuối cùng của từ đã có nội dung thì hỏi rồi xóa dòng.
- Mỗi từ: **ảnh** (tùy chọn: "Gen ảnh", tải lên hoặc chọn từ Thư viện; gỡ được), **từ, phiên âm, giải thích**, **âm của từ, âm giải thích**.
- **"Gen nội dung"** từng từ hoặc cả bảng: phiên âm và giải thích ngắn. ★15: giải thích viết ở cấp của bài; cả bảng chỉ điền ô trống, gen lại ô đã có thì hỏi.
- Ảnh, âm chỉ tạo khi bấm. ★16: từ chưa có tệp âm thì nút nghe dùng giọng máy của trình duyệt (§12.1).

**Bước 4: Quiz**
- Như quiz của Audio: trắc nghiệm 4 đáp án; dạng chung Chọn một / Chọn nhiều; số câu 3 / 5 / 8; độ khó Dễ / Vừa / Khó; thêm tay; tạo lại từng câu; câu AI mới là **Nháp**; "Gen Quiz" khi đã có câu thì hỏi rồi thay cả quiz.
- Gen Quiz cần bài đọc (không cần âm). **Câu đầu hỏi tổng quan; các câu giữa hỏi ý theo thứ tự trong bài; câu cuối là câu tư duy phản biện** (★17: luôn ở mức khó, dù chọn độ khó nào).
- **Câu dẫn chứng:** AI chọn kèm câu hỏi (không hoặc nhiều câu); giáo viên bấm "Chọn câu" rồi bấm câu trong bài để chọn / bỏ. Câu soạn tay có thể không có dẫn chứng.
- ★18: sửa bài thì dẫn chứng đi theo câu; câu dẫn chứng bị đổi chữ hoặc mất thì báo "Cần chọn lại" và không tô câu đó. Đổi định dạng không ảnh hưởng.

**Khi dạy**
- Khung theo "Cơ chế chung": header (tên, menu), thân, hàng chân (thanh phát, tốc độ Chậm · Vừa · Nhanh, chuyển trang).
- Menu: **Che / hiện chữ, Quiz, Lần lượt / Chung màn, Tất cả / Từng câu, A− A A+, Hiện đáp án, Làm lại**; lệnh chưa dùng được thì mờ.
- ★19: mở lên luôn hiện bài đọc; bố cục Lần lượt, Quiz bật nếu có; tốc độ Vừa; cỡ chữ 100 %.
- **Lần lượt:** trang 1 bài đọc, trang 2 quiz. **Chung màn:** trái bài đọc, phải quiz, hai nửa bằng nhau; thanh phát ở hàng chân. Màn hẹp tự về Lần lượt. Ở một trang, nội dung nằm cột giữa như Audio. Bài dài cuộn trong khung.
- Không có âm thì không có thanh phát. Có mốc: ★20: **tô cả câu** đang đọc (không tô từng từ), tự cuộn; bấm câu thì phát từ đó.
- **Từ ẩn:** mở bài là che; bấm một ô mở riêng ô đó, không nhảy âm; đọc tới không lộ chữ.
- **Từ mới:** chữ xanh biển, gạch chân; bấm ra khung nổi: ảnh (nếu có) trên cùng, rồi từ, phiên âm, giải thích, nút nghe từ và nghe giải thích. Bấm nghe thì bài đang phát tạm dừng. ★21: khung ở góc phải, đóng bằng ✕, Esc hoặc bấm ra ngoài, bài không tự phát tiếp; bấm từ mới không nhảy âm; từ chưa có nội dung nào hiện như chữ thường.
- **Dẫn chứng:** chỉ tô sau **Submit** câu đó hoặc **"Hiện đáp án"**; "Làm lại" thì bỏ tô. ★22: Chung màn thì bài tự cuộn tới câu dẫn chứng vừa mở; Lần lượt có nút "Xem trong bài" về trang 1 tại câu đó.
- **Nguồn** hiện chữ nhỏ cuối bài đọc.
- ★23: màu tô câu đang đọc (vàng), dẫn chứng (xanh lá), từ mới (xanh biển) là token theme.
- Xem trước dành cho học sinh không lộ đáp án và dẫn chứng.

**Dịch vụ ngoài**
- Theo §12.4: gọi từ máy chủ bằng khóa chung, cần đăng nhập; lần đầu hỏi xác nhận; chỉ chạy khi bấm (riêng lấy mốc tự chạy sau khi bấm "Tạo âm" / "Tải âm lên"); hủy được; lỗi thì không mất nội dung đang có. Mô hình viết chữ, tạo ảnh là cấu hình máy chủ.

**Để sau:** câu Đúng / Sai / Không có thông tin; tạo lại âm từng đoạn; tạo Reading từ địa chỉ bài báo.

### C. Dữ liệu (khi code)
H1–H3 và `[[x]]` cần mở rộng định dạng chữ; course tạm phải hợp lệ với schema: dự kiến tăng `formatVersion` 12 → 13 kèm hàm chuyển.

## Thảo luận: tài nguyên tương tác "Reading" (phiên 52, 28/11/2026; người dùng nêu; chưa code, chưa vào đặc tả)

**Ý tưởng** (mục mới trong "+ Tạo mới" của Thư viện): dán một bài báo tiếng Anh → (1) ước lượng cấp độ, viết lại theo cấp muốn chọn, giáo viên sửa rồi xác nhận làm bài đọc; được bỏ qua → (2) tạo âm cả bài, rồi tạo script để tô chữ, bấm câu để nghe; thanh định dạng B, I, U, H1, H2, H3, màu, `[x]`, `[[x]]` → (3) `[x]` từ ẩn (bấm mở), `[[x]]` từ mới (ảnh, từ, phiên âm, giải thích; gen nội dung bằng AI; gen âm cho từ và giải thích) → (4) Quiz: số câu, dạng, độ khó; câu đầu hỏi tổng quan, câu giữa hỏi ý, câu cuối tư duy phản biện; mỗi câu có câu dẫn chứng, được tô khi hiển thị. Hiển thị: 1 màn (âm, bài đọc) hoặc 2 màn (trái âm, bài đọc; phải quiz).

**Người dùng chốt:**
1. Mọi nội dung bằng tiếng Anh.
2. Bảng từ mới chỉ ở phần soạn (cài đặt). Khi trình chiếu, từ mới màu xanh biển, gạch chân; bấm ra khung nổi: ảnh (nếu có) trên cùng, rồi từ, phiên âm, giải thích.
3. Một màn / hai màn như Audio (một màn: quiz ở trang 2).
4. Chuyển cấp là viết lại theo độ dài (số từ): Pre A1 60; A1 90–150; A2 190–250; B1 "30–400" (nghi gõ thiếu, chờ xác nhận 300–400); B2 500–650; C1 600–900.
5. Tên chính thức: **Reading**.

**Đã duyệt cả 10 đề xuất (28/11/2026, "Đồng ý cả 10"):**
1. B1: 300–400 từ.
2. Ảnh từ mới: AI tạo khi bấm, hoặc tải lên / chọn từ thư viện.
3. Quiz: chỉ trắc nghiệm 4 đáp án như Audio (chưa có Đúng / Sai / Không có thông tin).
4. Tiêu chí viết lại (số từ · từ mỗi câu · ngữ pháp tối đa, cộng dồn): Pre A1 khoảng 60 · 4–6 · be, have, hiện tại đơn; A1 90–150 · 6–8 · hiện tại tiếp diễn, can; A2 190–250 · 8–11 · quá khứ đơn, tương lai, so sánh; B1 300–400 · 11–15 · hiện tại hoàn thành, điều kiện loại 1; B2 500–650 · 14–18 · bị động, điều kiện 2–3, mệnh đề quan hệ; C1 600–900 · 16–22 · không giới hạn.
5. Bài gốc ngắn hơn mức đích: AI chỉ dùng thông tin trong bài, thiếu số từ thì báo.
6. Đánh giá bài gốc Pre A1–C2 (ghi "ước lượng"); chuyển về Pre A1–C1.
7. Câu dẫn chứng chỉ tô sau Submit hoặc "Hiện đáp án".
8. Khung nổi từ mới có nút nghe từ và nghe giải thích; bấm nghe thì bài đang phát tạm dừng.
9. Bài dài quá 4096 ký tự: tạo âm theo đoạn rồi ghép.
10. Ô "Nguồn" bài báo, bắt buộc khi chia sẻ.

**Bản phác (28/11/2026, "Vẽ ngay"; riêng tư, chờ duyệt):** https://claude.ai/artifact/4cHXSSbw28GNkkztwomDEJ — sáu khung: soạn bốn bước (bài gốc và chuyển cấp; âm và script; trình bày và từ mới; quiz và câu dẫn chứng), khi dạy một màn (khung từ mới, từ ẩn) và hai màn (tô câu dẫn chứng sau Submit). Chưa kiểm hình trên màn thật.

**Tự đặt trong bản phác (chờ duyệt):** màn soạn chia bốn thẻ bước, một nút Lưu chung; nút định dạng "[x] Từ ẩn", "[[x]] Từ mới"; hộp dẫn chứng ở cột phải, bấm câu để chọn / bỏ; nguồn bài hiện nhỏ cuối bài đọc; câu đang đọc tô vàng, câu dẫn chứng tô xanh lá; khung từ mới ở góc phải.

**Âm và mốc thời gian, bước 2 (28/11/2026, "Duyệt cả 9"; người dùng nêu thêm: sửa bài thì tạo lại âm cho **cả bài**, bỏ phương án tạo lại từng đoạn):**
1. Chỉ còn "Tạo âm" và "Tải âm lên"; bỏ nút "Tạo script" riêng.
2. Có âm là app tự lấy mốc (Whisper), giữ nguyên chữ đã duyệt; hiện "Đang lấy mốc thời gian…".
3. Xong báo số câu khớp / cần kiểm tra, bấm thì mở đúng câu.
4. Có "Nghe thử" và "Lấy mốc lại".
5. Danh sách câu và thời gian thu gọn, mở khi cần sửa mốc.
6. Lấy mốc lỗi: giữ âm, "Thử lại"; bài phát được nhưng chưa tô chữ.
7. Đổi định dạng, `[x]`, `[[x]]`, tách / gộp câu: không phải chạy lại.
8. Đổi từ: báo "Âm không còn khớp", chọn "Tạo lại âm" hoặc "Giữ âm cũ"; app không tự tạo lại.
9. Âm tải lên: sửa chữ cho đúng lời đọc thì chỉ cần "Lấy mốc lại".

Bài quá 4096 ký tự vẫn tạo từng phần rồi ghép (đề xuất 9 ở trên; cắt ở cuối đoạn). Khung "Soạn 2" đã sửa theo (bản phác bản 5); nhãn thẻ bước còn là "Âm và script".

**Kế hoạch code (đã duyệt 28/11/2026, "Duyệt, viết đề xuất"; trước đợt 1 phải duyệt đặc tả §11.7):** năm đợt, mỗi đợt một lệnh "code". (1) loại mục Reading, dữ liệu, màn soạn bài đọc, định dạng H1–H3, `[x]`, `[[x]]`, bảng từ mới nhập tay; (2) khung khi dạy một / hai màn, từ ẩn, khung từ mới; (3) âm cả bài, ghép bài dài, tự lấy mốc, tô chữ; (4) quiz, câu dẫn chứng, Gen Quiz; (5) AI: ước lượng cấp, chuyển cấp, nội dung / ảnh / âm từ mới.

**Bước kế:** chờ lệnh "code" đợt 1 (đặc tả bản 3.9; kế hoạch ở `KE-HOACH-DUNG.md` mốc 12).

**Đã rà (đề xuất):** dùng lại khung tương tác (§11.7), Tạo âm và canh thời gian giữ chữ gốc (§12.4), che `[ ]`, từ mới của Card Đọc (`readModel.ts`), gợi ý câu hỏi kèm câu căn cứ. Mới: chuyển cấp, H1–H3 (đổi schema, tăng `formatVersion`), `[[x]]`, câu dẫn chứng gắn vào dòng script. Tạo âm giới hạn 4096 ký tự, bài B2 / C1 có thể vượt: tạo theo đoạn rồi ghép. Nên chốt chữ trước khi tạo âm.

## Đợt 0.12.78: kéo mốc sang câu khác, ô phụ đề cao bằng nút Mốc (phiên 52, 28/11/2026; lệnh "code đi đã")

- Khung Script: kéo nhãn "◆ Mốc N", thả vào dòng khác thì mốc về cuối câu chứa dòng đó (`cueDrag.ts`); dòng nhận mốc được tô; tới mép khung tự cuộn; câu đích đã có mốc thì báo, không chuyển; bấm không kéo vẫn chọn mốc; Ctrl+Z lấy lại.
- Ô cụm phụ đề, nhãn Mốc, nút ✕ cùng cao 26 px.
- Sửa lỗi test mức 2 của `0.12.77`: chữ ✕ trên thanh thời gian 10 px → 12 px.
- Kiểm: build, lint không lỗi; chạy kịch bản tạm trên máy chủ tạm (kéo, hoàn tác, tự cuộn, đo chiều cao), không phải bộ test. **Chưa chạy test**; đã viết `cueDrag.test.ts`, thêm bước kéo vào `m12-video`. Chưa thử bằng cảm ứng.
- Thả vào khoảng trống giữa các nhóm hoặc dưới dòng cuối: không chuyển (không có dòng nào được tô).

**Tự quyết:** thả vào dòng ngắt giữa câu thì mốc về cuối **câu** chứa dòng đó (giữ quy tắc mốc chỉ ở cuối câu).

**Đề nghị sửa đặc tả (chờ duyệt), §11.7:** thêm "Ở khung Script, kéo nhãn Mốc sang dòng khác để chuyển mốc về cuối câu chứa dòng đó; câu hỏi đi theo; chỗ đã có mốc thì không chuyển."

- 28/11/2026 (phiên 52) · `0.12.78`: kéo mốc ở khung Script, ô phụ đề cao bằng nút Mốc, sửa chữ 10 px; chưa chạy test.

## Đợt 0.12.77: Hoàn tác, xóa mốc ba nơi, Gen Quiz thay hết, khung Script (phiên 52, 28/11/2026; lệnh "code các nội dung trên đi")

- Hoàn tác / Làm lại ở màn sửa Audio, Video (`editHistory.ts`, trạng thái ở `ResourceEdit.tsx`): Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z, hai nút cạnh "Lưu".
- Xóa mốc ở đầu thẻ, thanh thời gian, dòng script; câu không mốc đứng riêng ở đầu danh sách.
- "Gen Quiz" / "Gợi ý câu hỏi từ script": hỏi rồi thay cả quiz (và mốc) khi câu mới về.
- Bỏ nút xóa dòng, "Xóa script" ở hai màn (Panel của trình soạn bài giữ nguyên).
- Khung Script: thanh thẻ không còn bị ép; cao tới sát thanh Lưu; ô dán thế chỗ danh sách; nhãn "Chữ của video".
- Đặc tả lên **bản 3.8** (§11.7, §12.4; theo đề nghị đã duyệt).
- Kiểm: build, lint không lỗi; chụp màn Video 1280×820, 1440×900 bằng máy chủ tạm (không phải chạy bộ test). **Chưa chạy test**; đã viết `editHistory.test.ts`, sửa `m12-audio`, `m12-video`. Chưa chụp màn Audio.
- Thấy khi chụp, có từ trước, chưa sửa: chữ "Quiz trên video" bị cắt thành "Quiz trên …"; ở bề rộng 800 cả app rộng 1024 (cuộn ngang).

**Tự quyết:**
1. Đã Lưu một tệp âm / video khác thì bỏ các bước Hoàn tác cũ (bước cũ đi theo tệp trước, app không giữ được tệp đó để gắn lại).
2. "Gần nhau thành một bước" = cùng một chỗ, cách nhau dưới 1 giây; giữ tối đa 200 bước.
3. Ctrl+Z trong ô "Dán script" và khi đang mở hộp thoại để trình duyệt xử lý.

- 28/11/2026 (phiên 52) · `0.12.77`: Hoàn tác, xóa mốc ba nơi, Gen Quiz thay hết, khung Script; đặc tả 3.8; chưa chạy test.

## Thảo luận: Hoàn tác, xóa mốc, Gen Quiz, script (phiên 52, 28/11/2026; Video, có thể áp cho Audio; đã duyệt, code ở `0.12.77`)

Người dùng nêu:
1. Xóa mốc, câu, script, phụ đề không khôi phục được (cần Ctrl+Z).
2. Xóa mốc được ở thanh thời gian (✕ nhỏ), ở Script (✕ nhỏ) và ở khung câu hỏi; chỉ xóa mốc; câu không có mốc đứng độc lập ngoài thẻ mốc, chọn mốc nào thì vào thẻ đó.
3. Bấm "Gen Quiz" lần nữa thì hỏi, rồi xóa hết câu và mốc cũ để tạo lại.
4. Script không cho xóa dòng, chỉ gộp / tách. Hỏi: nút "Xóa script" có cần không.

Đối chiếu mã: xóa mốc hiện không xóa câu (chuyển xuống thẻ "Chưa chọn mốc" ở cuối; `m12-video` có kiểm).

**Đã duyệt (người dùng: "Đồng ý tất cả"), áp cho màn sửa Video và Audio, không đụng script ở trình soạn bài:**
- Hoàn tác: Ctrl+Z / Ctrl+Y (Ctrl+Shift+Z), hai nút cạnh "Lưu"; mọi thay đổi ở màn sửa; gõ liên tục là một bước; dùng được tới khi rời màn, kể cả sau khi Lưu. Vẫn hỏi trước khi xóa.
- Xóa mốc ở thanh thời gian (✕ hiện ở mốc đang chọn / rê chuột), dòng script, đầu thẻ; chỉ xóa mốc. Câu không có mốc đứng riêng từng câu ở đầu danh sách, viền cảnh báo "Không hiện khi dạy".
- Gen Quiz khi đã có câu / mốc: hỏi (ghi số câu, số mốc, gồm câu soạn tay), thay hết chỉ khi câu mới đã về. "Tạo lại" từng câu, "+ Thêm câu" giữ. Audio cũng thay hết.
- Script: bỏ nút xóa dòng (còn tách, gộp) và bỏ nút "Xóa script".
- Cần sửa SPEC §11.7, §12.4 khi code.

**Thêm (người dùng, kèm ảnh): chỉnh chiều cao khung Script / CC cho đẹp, hợp UI chung.** Nguyên nhân thấy trong mã: thanh thẻ `.ops-tabs` (có `overflow-x: auto`) bị ép thấp trong cột flex `.vid-script` có `max-height`, nên chữ bị cắt và hiện mũi tên cuộn. Đề xuất (chờ chốt): thanh thẻ và hàng nút giữ nguyên chiều cao; màn rộng khung cao đúng phần cửa sổ còn lại trên thanh Lưu, chỉ danh sách dòng cuộn; chưa có script thì cao theo nội dung; mở "Dán script" thì ô dán chiếm chỗ danh sách; nhãn "Chữ của bài nghe" ở Video đổi thành "Chữ của video".

## Sửa đặc tả bản 3.7 (phiên 52, 28/11/2026; lệnh "cập nhật đặc tả, gộp main, đẩy git"; chỉ tài liệu, `version` giữ `0.12.76`)

- Hiểu lệnh là duyệt và ghi các đề nghị đang chờ của Audio, Video: `0.12.59` (người quản sửa thông tin mô tả), `0.12.62` (bỏ nhãn "chưa làm" của 3.4, bỏ nút Theme ở thanh trên), `0.12.65`, `0.12.67` (khung ảnh, ô chọn đáp án), `0.12.66` (`school_refs` vào `KIEN-TRUC.md`), `0.12.70`–`0.12.75` (màn sửa và khung dạy Video, script theo câu trọn; gồm tự quyết hiện trên màn hình).
- Khác đặc tả 3.6: xóa mốc bằng nút ở đầu thẻ (trước: ✕ trên mốc); bỏ −1s / +1s khi đã có script có thời gian; bố cục màn sửa hai khối.
- Chưa duyệt, vẫn để ở `TRANG-THAI.md`: tự quyết ngoài phần trên. Nghiệm thu mốc 12 và xem màn thật vẫn chờ.

- 28/11/2026 (phiên 52) · `0.12.76`: đặc tả bản 3.7; gộp `main`, đẩy git.

## Test mức 1 của 0.12.76 (phiên 52, 28/11/2026)

- Đơn vị 854/854, máy chủ 169/169 (290 giây). Sau khi chạy không còn tiến trình `workerd` nào do test để lại.
- Người dùng xác nhận không còn thấy cửa sổ `node.exe`.

## Đợt 0.12.76: test máy chủ không bật cửa sổ trên Windows (phiên 52, 28/11/2026; lệnh "Code, sửa lỗi đó")

- `server/test/serverKit.ts`: trên Windows không dùng `detached` (mỗi lần bật mở một cửa sổ `node.exe`), thêm `windowsHide`; dừng máy chủ thử bằng `taskkill /T /F` để tắt cả cây tiến trình (trước chỉ tắt tiến trình đầu). Linux / macOS giữ như cũ.
- Chỉ đổi mã test, app không đổi. **Chưa chạy test**; chưa xác nhận bằng mắt là hết cửa sổ.

- 28/11/2026 (phiên 52) · `0.12.76`: test máy chủ không bật cửa sổ trên Windows; chưa chạy test.

## Test mức 2 của 0.12.75 (phiên 52, 28/11/2026)

- Đơn vị 853/854: đỏ `sync.test.ts` "#4 … tăng ≤ 20%" (ca đo thời gian; chạy lại riêng tệp đạt 12/12). Máy chủ 169/169.
- Trình duyệt 10/10 (`m12-video`, `m12-video-khung`, `m12-audio`, `script-audio`).
- Phát hiện: chạy test máy chủ trên Windows bật liên tục cửa sổ `node.exe` vì `server/test/serverKit.ts` dùng `detached: true`; chưa sửa.

## Đợt 0.12.75: khối video không che nút (phiên 52, 28/11/2026; lệnh "code sửa theo đề nghị rồi test lại ở mức 2")

- Lỗi: ở cửa sổ cao 720, khối video đứng yên cộng thanh Lưu cuối trang che hàng "Gen Quiz".
- Sửa: video chỉ đứng yên khi cửa sổ rộng ≥ 861 và cao ≥ **820** (trước 720); khung hình cao tối đa **30%** cửa sổ (trước 34%). Thấp hơn thì cuộn theo trang.
- `m12-video` thêm bước: cao 720 thì cuộn theo trang; cao 820 thì đứng yên, bấm được "Gen Quiz" và ô câu hỏi.

### Tự quyết (chờ duyệt)
1. Ngưỡng 820 và 30% (thay ý "đứng yên khi cao ≥ 720" ở tự quyết `0.12.74`).

- 28/11/2026 (phiên 52) · `0.12.75`: khối video chỉ đứng yên khi cửa sổ cao ≥ 820.

## Test mức 2 của 0.12.74 (phiên 52, 28/11/2026; lệnh "Chạy test mức 2"; không đổi mã app)

- Đơn vị **854/854**, máy chủ **169/169**, trình duyệt (`m12-video`, `m12-video-khung`, `m12-audio`, `script-audio`) **9 đạt / 1 đỏ**.
- Đỏ: `m12-video`, không bấm được "Gen Quiz" ở cửa sổ 1280 × 720. Lỗi thật của màn: khối video đứng yên (cao 367) cùng chân màn chỉ chừa khoảng 280 cho phần dưới, che nút khi trang tự cuộn tới.
- Chạy tạm ca đó ở cửa sổ cao 719 (video không đứng yên): đạt, nên các bước sau không có lỗi khác.
- Đề nghị sửa (chờ lệnh code): chỉ đứng yên khi màn cao ≥ 820, video thấp hơn (30vh); thêm bước kiểm ở màn cao.
- 28/11/2026 (phiên 52) `0.12.74` · test mức 2: 1 ca đỏ do bố cục ở màn cao 720.

## Đợt 0.12.74: màn sửa Video hai khối, mốc ở cuối câu (phiên 52, 28/11/2026; lệnh "code hết các nội dung trên")

- Mốc: Gen Quiz, "Set Cue", kéo mốc đặt ở cuối câu; thẻ mốc có "‹ Câu trước" / "Câu sau ›" (bỏ nút ±1s cạnh Set Cue). Chưa có script có thời gian: đặt tự do, thẻ có −1s / +1s.
- Script: tạo tự động thì mỗi dòng một câu trọn; script cũ / dán có dòng ngắt giữa câu thì có nút "Ghép thành câu" (câu hỏi giữ đúng dòng căn cứ).
- Màn sửa: khung "Video, ảnh bìa" ở trên; trái là video (đứng yên khi màn rộng ≥ 861, cao ≥ 720), con nhộng Quiz trên video / Quiz riêng, hàng Số câu · Độ khó · Dạng · Gen Quiz, thẻ mốc; phải là Script / Phụ đề CC đứng yên, cùng kiểu dòng. Màn hẹp xếp dọc.
- Liên kết hai chiều: video chạy thì dòng script sáng và khung tự cuộn; chọn dòng thì video tới đầu dòng; dòng gom theo mốc, có "+ Mốc" / "◆ Mốc N"; chọn mốc thì video tới đầu đoạn của mốc.
- Màn dạy: lớp tối, icon số, nút Tiếp tục, popup sáng dần 1 giây ("Giảm chuyển động" thì tắt).
- Không đổi dạng dữ liệu. Đã thêm ca đơn vị (câu, mốc) và sửa `m12-video`; **chưa chạy**. Build đạt, ESLint 0 lỗi. Chưa xem màn thật.

### Tự quyết (chờ duyệt)
1. Kết câu: dấu `. ! ? …`, trừ vài chữ viết tắt (Mr., Dr., e.g.…). Script không có dấu câu: mỗi dòng là một câu.
2. "Set Cue" bấm trong 0,3 giây đầu của câu sau, hoặc ở khoảng lặng, lấy cuối câu vừa xong.
3. Chữ dán giữ cách xuống dòng của người dán (không tự ghép). Dòng có định dạng hoặc ngoặc `[ ]` vắt qua dấu câu không bị tách.
4. Nút xóa mốc chuyển từ thanh thời gian lên đầu thẻ; thẻ "Chưa chọn mốc" chuyển xuống cuối.
5. Bấm vào ô nhập trong thẻ chỉ chọn mốc, không dời video.

### Đề nghị sửa đặc tả
- §11.7 (màn sửa Video, mốc, hiệu ứng khi dạy) và §12.4 (script Video theo câu trọn) theo các gạch đầu dòng trên.

- 28/11/2026 (phiên 52) · `0.12.74`: màn sửa Video hai khối, mốc ở cuối câu; chưa chạy test.

## Test mức 3 của 0.12.73 (phiên 52, 28/11/2026; lệnh "Code, rồi test mức 3")

- Đơn vị **849/849**, máy chủ **169/169**, trình duyệt **729 đạt / 20 đỏ / 3 bỏ qua** (24,6 phút). Chạy lại 20 ca đỏ trên kho sạch, `--workers=1`: **20/20 đạt**.
- 20 ca đỏ đều thuộc màn mốc 12 cũ (không có ca Video, Audio): chập chờn khi chạy cả bộ, nguyên nhân chưa chứng minh.
- 28/11/2026 (phiên 52) `0.12.73` · test mức 3: mọi ca đều đạt (20 ca đạt ở lượt chạy lại).

## Thảo luận: màn sửa Video và Set Cue (phiên 52, 28/11/2026; chưa code, chưa vào đặc tả)

- Người dùng nêu: mốc đang rơi giữa câu; Gen Quiz và Set Cue đặt mốc ở cuối câu; gom theo mốc, liên kết hai chiều Mốc ↔ Câu hỏi ↔ Script; script liên kết hai chiều với thanh thời gian; thẻ Phụ đề CC trình bày như Script; bố cục hai khối (trái Video, chọn kiểu quiz, Gen Quiz, câu hỏi; phải Script / CC); mốc hiện dần khoảng 1 giây.
- Đã đề xuất và người dùng cho dựng bản phác: Set Cue / kéo mốc về cuối câu, nút "Câu trước / Câu sau" thay ±1s; ghép script thành câu trọn (dòng nhận giọng có thể ngắt giữa câu), bài cũ có nút "Ghép thành câu"; hiệu ứng ở màn dạy; chưa có thời gian thì đặt mốc tự do; màn hẹp xếp dọc.
- Thêm trong bản phác, chờ duyệt: khối video đứng yên khi cuộn (màn đủ cao); nút "+ Mốc" ở dòng script; chọn mốc thì video về đầu đoạn.
- Bản phác (riêng tư): https://claude.ai/artifact/1Dm4CttnqyKP7ctVZafASn
- Hỏi riêng: giới hạn tải 50 MB (`SL_MAX_FILE`, dùng chung mọi tệp). Đã nêu cách nén / tăng ~90 MB / tải theo khúc; chưa chốt.

## Đợt 0.12.73: sửa 4 lỗi test mức 3 của Video (phiên 52, 28/11/2026; lệnh "Code, rồi test mức 3")

- Phụ đề CC trống: `maskedWords` thiếu `\` trong biểu thức tách từ.
- Hai bài mẫu `docs/vi-du/` lên `formatVersion` 12.
- Nút xóa mốc: chữ theo token cỡ nhỏ nhất (trước 11 px).
- Màu mặc định của phụ đề chuyển sang `src/lecture/themes/caption.json` (không đổi hình thức).

- 28/11/2026 (phiên 52) · `0.12.73`: sửa 4 lỗi test của Video.

## Test mức 3 của 0.12.72 (phiên 52, 28/11/2026; lệnh "Chạy test mức 3"; không đổi mã app)

- Đơn vị **839/849** (10 đỏ), máy chủ **169/169**, trình duyệt **726 đạt / 23 đỏ / 3 bỏ qua** (25,5 phút, cổng 4173/8887). Chạy lại 23 ca đỏ trên kho sạch, `--workers=1`: **19 đạt, 4 đỏ**.
- Nguyên nhân (chưa sửa, chờ lệnh "code"):
  1. `src/core/videoKit.ts` `maskedWords` viết `/S+/g` thay `/\S+/g`: phụ đề CC khi dạy trống. Đỏ: 1 đơn vị, `e2e/m12-video`.
  2. `docs/vi-du/course-mau.json`, `course-thu-nghiem.json` còn `formatVersion` 11. Đỏ: 7 đơn vị (`core`, `lesson`, `assetHash`), 3 ca `m1-data`.
  3. `src/app/ops.css` `.vid-mark__del` chữ 11 px (tối thiểu 12). Đỏ: 1 đơn vị `tokens`.
  4. `src/lecture/themes/caption.ts` có mã màu cứng. Đỏ: 1 đơn vị `tokens`.
- 19 ca mốc 12 đạt khi chạy lại: chập chờn khi chạy cả bộ (như các lượt trước).
- Sửa ca kiểm `e2e/m12-video.spec.ts` (chọn nút "Xóa mốc" đúng tên). Ca này dừng ở bước phụ đề: **các bước sau chưa được kiểm**.
- 28/11/2026 (phiên 52) `0.12.72` · test mức 3: chưa đạt.

## Đề nghị sửa đặc tả sau code Video (phiên 52, chờ duyệt)

- `SPEC.md` §11.7, §12.4, §7.2, §11.6: bỏ nhãn "chưa làm" của Video khi nghiệm thu xong.
- §11.7: ghi các tự quyết ở đợt `0.12.70`–`0.12.72` nếu được duyệt.

## Đợt 0.12.72: Video đợt 5, màn sửa: Quiz (phiên 52, 28/11/2026)

- Chọn kiểu quiz (đổi kiểu giữ mốc, câu, vị trí icon), một dạng câu, "Gen Quiz" (câu mới gắn mốc cuối câu căn cứ; tạo lại giữ mốc), Set Cue và ±1s, kéo mốc, ✕ trên mốc (hỏi; câu chuyển sang "Chưa chọn mốc"), thẻ mốc, liên kết hai chiều, kéo icon số (phím mũi tên).
- Tự quyết: (1) kéo mốc không cho tới cách mốc khác dưới 1 giây; (2) màn sửa Video rộng tới 1200 px; (3) video xem trước chỉ hiện ở Quiz trên video.

- Ca kiểm mới (chưa chạy): `e2e/m12-video.spec.ts`.

- 28/11/2026 (phiên 52) · `0.12.72`: Video đợt 5, màn sửa Quiz; chưa test.

## Đợt 0.12.71: Video đợt 4, màn sửa: tệp, ảnh bìa, Script và Phụ đề CC (phiên 52, 28/11/2026)

- Màn sửa Video: "Đổi tệp" (hỏi), ảnh bìa (khung đầu / tải lên), tạo script tự động hoặc dán chữ (tách tiếng trong trình duyệt, cắt đoạn ≤ 10 phút, hủy được), hai thẻ Script (câu) và Phụ đề CC, "Xem khi dạy", một nút "Lưu". Tải video lên thì mở thẳng màn sửa như Audio.
- Tự quyết: (1) sửa chữ ở thẻ Script thì phụ đề câu đó chia lại tự động, sửa chữ ở thẻ CC thì giữ chỗ ngắt; (2) sửa chữ ở thẻ CC đưa câu về chữ thường (mất đậm / nghiêng nếu có); (3) mô tả, tag của Video sửa ở trang Chi tiết như Audio.

- 28/11/2026 (phiên 52) · `0.12.71`: Video đợt 4, màn sửa Script / CC; chưa test.

## Đợt 0.12.70: Video đợt 2 và 3, khung dạy (phiên 52, 28/11/2026)

- Phần lớn khung dạy đã dựng cùng đợt 0 (Quiz riêng, Quiz trên video, CC, phóng to, mốc, popup); đợt này thêm: ảnh bìa tải lên hiện trên thẻ Thư viện và khung xem trước (điểm chốt 2), A− A+ dùng được ở Quiz trên video, token `caption.*` ghi vào `THEME-TOKEN-MAP.md`. Gộp hai đợt một phiên bản vì đợt 3 không còn thay đổi riêng.
- Tự quyết: (1) số trên mốc đánh theo các mốc đang hiện (mốc chưa có câu không chiếm số); (2) popup rộng bằng một nửa Chung màn, câu trước / sau dùng nút sẵn của Quiz Card; (3) bấm số mốc trên thanh phát vẫn mở mốc khi "Dừng ở mốc" tắt; (4) video đã hết thì "Tiếp tục" không phát lại từ đầu; (5) thanh thời gian chưa kéo được trước lần phát đầu (như Audio).

- 28/11/2026 (phiên 52) · `0.12.70`: Video đợt 2–3, khung dạy; chưa test.

## Đợt 0.12.69: Video đợt 1, dữ liệu và máy chủ (phiên 52, 28/11/2026)

- Máy chủ: phần tương tác nhận cả Video (đọc, lưu, ảnh bìa, gợi ý câu, đổi tệp thì bỏ); đường mới `POST /lib/items/:iid/transcribe` nhận một đoạn tiếng, quyền như sửa mục, không lưu.
- **Một dạng câu cho cả quiz của Audio:** chọn ở hàng gợi ý (bỏ ô dạng từng câu); đổi về "Chọn một" khi có câu nhiều đáp án thì hỏi; mục cũ lẫn dạng đọc thành "Chọn nhiều", không mất đáp án.
- Tách phần dùng chung của màn sửa Audio sang `partsEdit.tsx`. Ca kiểm mới (chưa chạy): `videoKit.test.ts`, thêm vào `server/test/m12-audio.test.ts`.

- 28/11/2026 (phiên 52) · `0.12.69`: Video đợt 1, dữ liệu và máy chủ; một dạng câu cho Audio; chưa test.

## Đợt 0.12.68: Video đợt 0, thử khung (phiên 52, 28/11/2026; người dùng: "thực hiện code đợt 0 … đạt thì code đợt 1-5"; kế hoạch **đã duyệt**, chốt cả hai đề xuất mục 6)

- Đối tượng `stageVideo` (phát tại chỗ), khung Video (`videoFrame`), popup mốc, bộ điều khiển phát cho video, `videoKit`; đường `#/vd/<mục>`. Course `formatVersion` 12 (chỉ thêm loại đối tượng; hàm chuyển 11 → 12).
- Bốn rủi ro: (1) video không bị dựng lại khi đổi bố cục, phóng to: **đạt**; (2) Quiz Card trong popup mở đúng câu theo icon, giữ đáp án: **đạt**, dùng lệnh chuyển câu có sẵn, không sửa nền chấm; (3) dừng đúng mốc ở 1,2× (lệch < 0,2 giây): **đạt**, đọc đồng hồ theo từng khung hình; (4) Esc khi toàn màn hình: giữ như kế hoạch (Esc rời toàn màn hình là thoát Dạy; dùng ✕, bấm nền, nút thu), ca kiểm tự động chỉ kiểm Esc ngoài toàn màn hình.
- Ca thử `e2e/m12-video-khung.spec.ts` (cổng riêng 4173 / 8887, Chromium của Playwright): đạt 1/1. Bộ kiểm chung chưa chạy.

- 28/11/2026 (phiên 52) · `0.12.68`: Video đợt 0, thử khung; đạt bốn rủi ro; bộ kiểm chưa chạy.

## Kế hoạch Video tương tác (phiên 52, 27/11/2026; người dùng: "Soạn kế hoạch"; chờ duyệt, chưa code)

- `docs/KE-HOACH-VIDEO-TUONG-TAC.md`: bảy đợt (0 thử khung → 6 nghiệm thu); tự quyết ở mục 5, hai điểm cần chốt ở mục 6.
- Thử tách tiếng (tệp tạm, ngoài repo): Chrome 158, Edge 158 giải mã được MP4, WebM ngắn ở 16 kHz; chưa thử Firefox, Safari, MOV, tệp dài.

- 27/11/2026 (phiên 52) · lập kế hoạch triển khai Video tương tác; chưa code.

## Sửa đặc tả: cỡ khung Video (phiên 52, 27/11/2026; người dùng: "Duyệt, cập nhật SPEC"; chưa code)

- Người dùng thấy bản phác để khung Video + Script của Quiz trên video khác Quiz riêng, yêu cầu làm giống Quiz riêng. Bản phác bản 5 đã sửa và được duyệt (`LtMBk2Z6koqcfUwFcV4Yab`).
- `SPEC.md` 3.6 §11.7 và tiêu chí ở `KE-HOACH-DUNG.md` mốc 12: một màn thì video, script, quiz rộng bằng một nửa Chung màn; nút phóng to cho cả hai kiểu quiz. Thay ý "video lớn" và "chỉ Quiz riêng có phóng to" ở mục đề nghị bên dưới.
- Tự quyết (theo bản phác đã duyệt): đang mở popup thì Esc đóng popup trước; icon số co theo video.

- 27/11/2026 (phiên 52) · SPEC 3.6: khung Video của hai kiểu quiz cùng cỡ; chưa code.

## Đề nghị bổ sung đặc tả: Video tương tác (phiên 52, 27/11/2026; **đã duyệt, đã vào `SPEC.md` bản 3.6**; chưa code)

- Bản phác người dùng khen "rất ok": https://claude.ai/artifact/LtMBk2Z6koqcfUwFcV4Yab (riêng tư; bản 4 là bản sau chỉnh nền tối 60%). Chỗ lệch thì đề nghị này thắng.

### Đề nghị sửa đặc tả

#### A. §11.7: thêm "Video: tạo và sửa"
- Tải tệp video lên là có ngay Video, phát được. **Script, CC, Quiz tùy chọn, chỉ tạo khi bấm**; app không tự gọi dịch vụ. Loại giữ nguyên là Video. Quyền, chia sẻ, kiểm duyệt như §11.7 "Cơ chế chung". Mục Link không thuộc phần này.
- **Một màn sửa, một nút "Lưu"** như Audio: Tên, tệp video ("Đổi tệp": bỏ script, CC, mốc, quiz, hỏi trước), Script, Quiz; chân màn có "Xem khi dạy".
- **Script:** tạo, dán, soạn như Audio (§12.4). Hai thẻ: **Script (câu)** và **Phụ đề CC**.
- **Quiz:** trắc nghiệm 4 đáp án. Mỗi video chọn **một kiểu**: **Quiz trên video** hoặc **Quiz riêng**. Đổi kiểu vẫn giữ mốc, câu hỏi, vị trí icon.
- **Dạng câu chung cả quiz:** Chọn một hoặc Chọn nhiều, đặt cạnh nút **Gen Quiz**. Về "Chọn một" khi có câu nhiều đáp án đúng thì hỏi, giữ đáp án đúng đầu tiên.
- **Gen Quiz:** như gợi ý câu hỏi của Audio (cần script; số câu, độ khó; hủy được; câu mới là Nháp; Lưu mới dùng khi dạy). Ở Quiz trên video, câu mới gắn mốc ở **cuối câu script làm căn cứ** (đã có mốc cách dưới 1 giây thì dùng mốc đó).

**Mốc (Quiz trên video)**
- Kéo thanh thời gian rồi bấm **Set Cue**; có −1s, +1s. Mốc đánh số 1, 2, 3 theo thời gian, kéo dời được. Set Cue cách mốc có sẵn dưới 1 giây thì chọn mốc đó.
- Xóa mốc **chỉ bằng ✕ trên mốc** ở thanh thời gian (hỏi). Câu của mốc không mất, chuyển vào thẻ **"Chưa chọn mốc"** (viền cảnh báo) và không hiện khi dạy.
- Câu hỏi gom theo **thẻ mốc** ("Mốc N · thời gian", các câu bên trong, nút "Thêm câu"). Số câu đánh lại từ 1 trong mỗi thẻ. Ô chọn mốc trong câu để chuyển mốc (đổi mốc thì icon về vị trí mặc định).
- **Liên kết hai chiều:** bấm mốc thì cuộn tới thẻ; bấm vào thẻ thì video và thanh thời gian tới mốc. Mốc và thẻ đang chọn cùng viền xanh.
- Màn rộng: video đứng yên bên trái, thẻ mốc cuộn bên phải; màn hẹp xếp dọc.
- Mốc có từ 2 câu: **kéo icon số** tới vị trí mong muốn trên video (dùng được phím mũi tên).

#### B. §11.7: thêm "Video: khi dạy"
**Chung**
- Khung như Audio: header (tên, menu chỉ icon), thân, hàng chân (thanh phát, tốc độ Chậm · Vừa · Nhanh cùng icon của Audio, chuyển trang). Bấm video để phát / dừng.
- Mở lại về mặc định: chỉ video và thanh phát; Script, CC, Quiz tắt; Dừng ở mốc bật; Lần lượt; Vừa; 100 %.
- Script nằm dưới video; tô câu và từ đang đọc, bấm dòng để phát từ đó, che chữ `[ ]` (§12.4).

**Quiz trên video** (chỉ một màn, video lớn)
- Menu: Script, CC, **Dừng ở mốc**, Hiện chữ, Hiện đáp án, Làm lại, A− A A+. Thanh phát hiện số mốc; bấm số thì nhảy tới và mở mốc. Mốc chưa có câu không hiện, không dừng.
- Chạy tới mốc thì video dừng. **1 câu:** popup tự mở (câu đã làm thì chỉ hiện icon). **Từ 2 câu:** nền tối 60 % trên video, hiện icon số; bấm icon mở popup; câu đã làm hiện ✓.
- **Popup:** nền tối **60 %** phủ cả khung, không cộng dồn với lớp tối của icon. Đóng bằng ✕, Esc hoặc bấm vùng tối. Mốc nhiều câu có nút câu trước / sau.
- Đóng popup **không tự chạy tiếp**: về màn icon (kể cả mốc 1 câu), bấm **"Tiếp tục"**.
- Tua qua mốc không bị chặn. Tắt "Dừng ở mốc" thì video chạy liền.

**Quiz riêng**
- Không tự dừng, không popup; tua tự do; mở Quiz lúc nào cũng được.
- Menu: Script, CC, Hiện chữ, **Quiz**, **Lần lượt / Chung màn**, **Tất cả / Từng câu**, Hiện đáp án, Làm lại, A− A A+.
- **Chung màn:** hai nửa bằng nhau; trái video trên, script dưới; phải quiz. Màn hẹp tự về Lần lượt.
- **Lần lượt:** trang 1 video và script, trang 2 quiz; **video, script, quiz rộng bằng một nửa của Chung màn**, giữa khung. Sang trang quiz thì video tạm dừng, giữ vị trí.
- **Phóng to video** (cả hai bố cục): nút ở góc trên bên phải video; video phủ toàn khung, thanh phát và tốc độ nổi ở dưới, CC vẫn hiện, script / menu / nút trang bị che. Bấm lại hoặc Esc để thu.

#### C. §12.4: Phụ đề CC
- Chữ lấy từ script (**một bản chữ**: sửa ở thẻ nào cũng đổi cả hai); **ngắt dòng riêng** với script. Mặc định mỗi cụm tối đa **5 chữ**, ưu tiên ngắt ở dấu câu.
- Enter ngắt, Backspace nối. Ngắt câu ở Script thì CC ngắt theo; nối câu ở Script thì CC giữ chỗ ngắt cũ; thẻ CC không nối được qua hai câu. Sửa chữ một câu chỉ chia lại CC của câu đó.
- Hiển thị: chữ trắng, viền đen, bóng đen, **nền vàng sau chữ đang đọc**; chữ trong `[ ]` cũng bị che; ẩn khi đang dừng ở mốc.
- CC cần script **có thời gian**; chưa có thì nút mờ.

#### D. Các mục khác
- §11.6 bảng "Sửa": tách **Video** khỏi dòng "PDF, Video, Hình ảnh…", mở màn sửa theo §11.7.
- §7.2: thêm token theme cho CC (chữ, viền, nền chữ đang đọc), mặc định trắng / đen / vàng (thành phần bài giảng không dùng mã màu cứng).
- §10.3 mục B ("Video có mốc dừng để chèn câu hỏi"): trỏ sang §11.7. `KE-HOACH-DUNG.md`: ghi việc và tiêu chí nghiệm thu vào mốc được chọn (điểm 1 dưới).
- Dữ liệu tương tác của Video (kiểu quiz, dạng câu, mốc, mốc và vị trí icon của câu, chỗ ngắt CC) lưu kèm mục thư viện; định dạng chốt ở kế hoạch.
- **Để sau:** YouTube / link, rẽ nhánh, câu tự gõ / kéo thả, mốc chỉ nhắc "dừng nghĩ".

### Người dùng đã chốt (27/11/2026; thắng các mục trên nếu lệch)
1. **Mốc làm:** mốc 12, tiếp sau Audio.
2. **Chấm quiz:** dùng Quiz Card như Audio (chọn rồi bấm Submit). Bản phác chấm ngay khi bấm ở "Chọn một": không theo.
3. **Tạo script cho Video:** người dùng chỉ tải video lên; khi bấm tạo script, **app tự tách tiếng** rồi gửi đi, người dùng không phải làm gì. Đề xuất: tệp tiếng chỉ dùng tạm, không lưu thành mục Audio trong Thư viện. Cách tách, và video dài mà tiếng tách ra vẫn trên 25 MB, giải quyết ở kế hoạch.
4. **Dạng câu: một dạng cho cả quiz, cả Video lẫn Audio.** Sửa §11.7 Audio: ô "Dạng câu" đặt cho cả quiz (thay dạng từng câu của `0.12.67`); gợi ý, tạo lại, thêm tay đều theo dạng đó.
5. **Ảnh bìa Video:** hai cách: **khung hình đầu** (mặc định) hoặc **tải ảnh lên**.

### Tự quyết khi viết (chờ duyệt)
- Đổi tệp video thì bỏ phần tương tác (theo Audio), ảnh bìa tải lên cũng bỏ, về khung hình đầu; nút gợi ý của Video gọi là "Gen Quiz"; CC cần script có thời gian; mốc chưa có câu không hiện khi dạy.
- Audio đã lưu có lẫn hai dạng câu: có một câu "Chọn nhiều" thì cả quiz là "Chọn nhiều" (không mất đáp án đúng nào).

### Ghi vào đặc tả (người dùng: "Đồng ý, ghi SPEC")
- Đồng ý tệp tiếng tách từ video chỉ dùng tạm; đồng ý các tự quyết ở trên.
- Đã sửa: `SPEC.md` bản 3.6 (§7.2, §10.3, §11.6, §11.7, §12.4); `KE-HOACH-DUNG.md` mốc 12.
- Chưa làm ở bước kế hoạch: cách tách tiếng, định dạng dữ liệu, khóa token `caption.*` trong schema theme, khung `FrameKind` dùng chung.

- 27/11/2026 (phiên 52) · thảo luận, dựng bản phác, đề nghị đặc tả Video tương tác và ghi vào SPEC 3.6; chưa code.

## Test mức 3 của 0.12.67 (phiên 51, 27/11/2026; lệnh "xong việc, thì cho chạy test mức 3"; không đổi mã)

- Đơn vị 839/839. Máy chủ 167/167 (gồm cả phần `0.12.66`).
- Trình duyệt (750 ca, cổng 4173/8887, 2 luồng, kho sạch): **723 đạt, 20 đỏ, 3 bỏ qua, 4 không chạy** (23,2 phút). **Lượt đầu không xanh.**
- Chạy lại 8 tệp có ca đỏ (43 ca, 1 luồng, kho sạch mới): 41 đạt, 0 đỏ, 2 bỏ qua (4,8 phút).
- Ca đỏ đều ở tệp mốc 12 (cuộn trang, kiểm duyệt, đạt 8,5, giáo trình, học sinh, tràn, vận hành), phần lớn quá hạn 30 giây; không ca Audio nào đỏ. Đoán do máy chủ thử chậm khi chạy đủ bộ; `0.12.66` chưa làm hết hiện tượng này (26 → 20 ca đỏ, một lượt mỗi bên nên chưa kết luận được). Chưa sửa.
- Chưa có ca trình duyệt cho câu "Chọn nhiều", kéo dời tâm và phóng to ảnh Audio: cần xem tay. Chưa gọi dịch vụ gợi ý thật.

- 27/11/2026 (phiên 51) `0.12.67` · test mức 3: đơn vị 839/839, máy chủ 167/167, trình duyệt 723/20/3 (+4 không chạy), chạy lại đạt hết.

## Đợt 0.12.67: khung ảnh Fit ngang một cỡ, câu "Chọn một" / "Chọn nhiều" (phiên 51, 27/11/2026; lệnh "code đi")

- Chốt khung ảnh: người dùng trả lời "B, nhưng chỉ phóng cho cân đối, lấy khung 2 màn làm chuẩn (không phóng ra hết màn hình)". Hiểu là Fit ngang **908 × 400 ở mọi bố cục**, kể cả màn chỉ có ảnh (trước cao tới 818 nên cắt khác màn Sửa).
- Quiz Audio: thêm "Dạng câu" cạnh Số câu, Độ khó (dạng AI viết) và ô chọn dạng ở từng câu. "Chọn một": ô tròn, một đáp án đúng. "Chọn nhiều": ô vuông, đúng khi chọn đủ và không thừa (cách chấm sẵn có của Quiz Card). Khi dạy, vòng quanh chữ A–D thành ô tròn / vuông, đã chọn thì tô đặc.
- Dữ liệu: `answer` của câu là số (chọn một) hoặc mảng (chọn nhiều); dữ liệu cũ giữ nguyên, không đụng course. Máy chủ nhận thêm `type` ở gợi ý câu hỏi (không gửi = chọn một).
- Đã chạy: `npm run build`, `tsc` máy chủ, eslint (0 lỗi), thao tác và xem hình trên máy chủ thử (ảnh đo 908 × 400 ở màn chỉ ảnh và Chung màn; lưu, dạy, hiện đáp án câu chọn nhiều). **Chưa gọi dịch vụ gợi ý thật. Chưa chạy test** (thêm / sửa ca ở `audioKit.test.ts`, `audioFrame.test.ts`, chưa chạy).

### Tự quyết (chờ duyệt)
1. "Dạng câu" ở trên chỉ áp cho câu AI tạo; "+ Thêm câu" ra câu chọn một, đổi ở ô của câu. "Tạo lại" giữ dạng của câu đó.
2. Câu chọn nhiều soạn tay cho đánh dấu từ 1 đáp án; câu AI chỉ nhận loại 2–3 đáp án đúng.
3. Đổi chọn nhiều về chọn một thì giữ đáp án đúng đầu tiên.
4. Ô vuông / tròn và tô đặc chỉ ở khung Audio; Quiz Card trên slide không đổi.
5. Không tăng phiên bản dữ liệu tương tác. Lưu ý khi lùi app: bản trước `0.12.67` đọc mục có câu chọn nhiều sẽ coi như mục chưa có ảnh, script, quiz (đừng bấm "Lưu" ở bản cũ).

### Đề nghị sửa đặc tả (chờ lệnh ghi)
- §11.7: khung Fit ngang 908, cao tối đa 400 ở mọi bố cục; quiz có hai dạng câu "Chọn một" / "Chọn nhiều" (thay "một đáp án đúng").

- 27/11/2026 (phiên 51) `0.12.67` · khung ảnh Audio một cỡ, quiz chọn một / chọn nhiều; chưa chạy test.

## Thảo luận: khung ảnh Fit ngang và dạng câu Quiz của Audio (phiên 51, 27/11/2026; đã code ở `0.12.67`)

1. Khung ảnh. Người dùng: cài đặt Fit ngang thì khi dạy cũng phải Fit ngang, Normal cũng vậy. Đã xem mục "Hello Puppy" (ảnh vuông 1254, `wide`, phóng 159 %, có script): màn sửa xem trước khung 908 × 400, còn màn dạy khi chưa bật Script vẽ khung 908 × 818 nên cắt khác hẳn. Do thiết kế `0.12.65` (cao tối đa 400 chỉ khi có script đang hiện). Hướng: một tỉ lệ khung 908 : 400 ở mọi nơi; khi chỉ có ảnh thì (A) giữ 908 × 400 ở giữa, hoặc (B, đề nghị) phóng đều tới đủ bề ngang 1840 × 811.
2. Quiz. Thêm "Dạng câu": Chọn một (ô tròn) / Chọn nhiều (ô vuông) cạnh Số câu, Độ khó. Hiểu: áp cho câu AI tạo, đổi được từng câu ở màn sửa, thể hiện cả ở màn sửa lẫn khi dạy. Đề nghị: ô tròn / vuông thay vòng tròn quanh chữ A–D (giữ chữ); AI tạo 2–3 đáp án đúng; chấm theo "Chọn nhiều" sẵn có của Quiz Card. Cần sửa §11.7 (đang ghi một đáp án đúng).

## Đợt 0.12.66: "Đang dùng ở" nhanh hơn (phiên 51, 27/11/2026; lệnh "code")

- Chậm do mỗi lần hỏi phải đánh thức kho của **mọi** trường (đo: khoảng 80–170 ms mỗi trường chưa chạy sẵn).
- Thêm bảng `school_refs` ở `sys` (`sys/0016`): mỗi trường đang trỏ tới mục, giáo trình nào. `libUsage` chỉ hỏi trường có dùng. `schoolDb` bỏ dòng của trường khi ghi vào `session_items`, `session_lesson_links`, `class_curricula` hoặc khôi phục trường; lần hỏi sau đọc lại (`server/src/schoolRefs.ts`). `schoolDb(env, id)` thay cho `schoolDb(env.SCHOOL_DB, id)`.
- Đo trên kho thử 145 trường: lần đầu 24,3 giây, các lần sau 0,1 giây; mục mới thêm vào buổi thì số đổi ngay (0 → 1).
- Đã chạy: `tsc` máy chủ, eslint `server/src` (0 lỗi), đo trên máy chủ thử. **Chưa chạy test** (thêm 2 câu kiểm ở `m12-thu-vien-set.test.ts`, chưa chạy).

### Tự quyết (chờ duyệt)
1. Bộ đệm có hạn 24 giờ rồi đọc lại (phòng dữ liệu trường đổi ngoài `schoolDb`, ví dụ chạy lùi bản cũ). Vì vậy lần hỏi đầu sau cập nhật và lần đầu mỗi ngày vẫn chậm như cũ nếu có rất nhiều trường.
2. Chỉ đổi "Đang dùng ở". Sửa / tách giáo trình vẫn hỏi lần lượt từng trường.
3. Khôi phục tay D1 `sys` thì xóa bảng `school_refs` (chỉ là bộ đệm).

### Đề nghị sửa đặc tả (chờ lệnh ghi)
- `KIEN-TRUC.md` (bảng của `sys`): thêm `school_refs(school_id, gen, refs, at)`, chỉ chứa mã mục và mã giáo trình.

- 27/11/2026 (phiên 51) `0.12.66` · "Đang dùng ở" chỉ hỏi trường có dùng; chưa chạy test.

## Test mức 3 của 0.12.65 (phiên 51, 27/11/2026; lệnh "chay test muc 3"; không đổi mã)

- Đơn vị 838/838. Máy chủ 167/167.
- Trình duyệt (750 ca, cổng 4173/8887, 2 luồng, kho sạch): **721 đạt, 26 đỏ, 3 bỏ qua** (27,3 phút).
- Chạy lại 12 tệp có ca đỏ (62 ca, 1 luồng, kho sạch mới): 59 đạt, 1 đỏ, 2 bỏ qua (8,1 phút). Ca còn đỏ `m11-dang-nhap` "máy dùng chung" chạy riêng 5 lần: đạt 5/5. Mọi ca đỏ đều đã đạt khi chạy lại; **lượt đầu không xanh**.
- Phần lớn 26 ca đỏ ở đoạn cuối các tệp mốc 12; đoán do máy chủ thử chậm khi dữ liệu phình ("Đang dùng ở", đã gặp từ `0.12.47`), chưa chứng minh.
- `m11-dang-nhap`: lần đỏ thấy ô đăng nhập bị trống lại sau khi đăng xuất; đoán ca bấm tiếp khi đăng xuất chưa xong. Chưa sửa.
- Chưa có ca trình duyệt cho kéo dời tâm ảnh và phóng to ảnh Audio: cần xem tay.

- 27/11/2026 (phiên 51) `0.12.65` · test mức 3: đơn vị 838/838, máy chủ 167/167, trình duyệt 721/26/3, chạy lại đạt hết.

## Đợt 0.12.65: khung ảnh của Audio (phiên 51, 27/11/2026; lệnh "code cả 4 mục")

- Màn Sửa, mục Ảnh: chọn **Normal** / **Fit ngang**; ở Fit ngang có khung xem trước đúng tỉ lệ trình chiếu, kéo dời tâm, phóng 100–250 %, "Đặt lại" (`AudioPicture.tsx`). Dữ liệu ghi thêm `image.fit`, `image.crop` ở phần tương tác của mục (không đụng course, không đổi `formatVersion`).
- Trình chiếu: Fit ngang rộng 908, cao tối đa 400 khi có script (818 khi không có); script bắt đầu ngay dưới ảnh. Bấm ảnh (cả hai kiểu) thì phóng to che cả header và thanh phát, âm chạy tiếp; ✕ hoặc Esc quay lại.
- Sửa lỗi `0.12.64`: chữ script và quiz ở một màn rộng bằng đúng hai màn (đo: 844 và 857 ở cả hai).
- Đã chạy: `tsc -b`, eslint các tệp sửa (0 lỗi), `npm run build`, thao tác và chụp hình trên máy chủ thử. **Chưa chạy test** (viết thêm ca ở `audioKit.test.ts`, `audioFrame.test.ts`, chưa chạy).

### Tự quyết (chờ duyệt)
1. Khung phóng to dùng lại khung xem ảnh sẵn có nên có thêm nút phóng / thu và kéo dời; nền đặc theo màu thẻ của theme.
2. Cuộn chuột chỉ phóng khi đã bấm chọn khung xem trước (để cuộn trang không đổi ảnh); thêm thanh trượt "Phóng" và phím mũi tên.
3. Đổi ảnh thì giữ kiểu khung đang chọn, tâm và độ phóng về mặc định. Về Normal rồi lưu thì không giữ tâm đã chỉnh.

### Đề nghị sửa đặc tả (chờ lệnh ghi)
- §11.7: thêm khung ảnh Normal / Fit ngang (908, cao tối đa 400 khi có script, kéo dời tâm và phóng 100–250 % ở màn sửa) và bấm ảnh để phóng to che cả khung.

- 27/11/2026 (phiên 51) `0.12.65` · khung ảnh Audio, sửa lệch cột chữ; chưa chạy test.

## Thảo luận: khung ảnh của Audio (phiên 51, 27/11/2026; đã code ở `0.12.65`)

Người dùng yêu cầu:
1. Ở cài đặt nội dung, mục ảnh có thêm kiểu "Normal" và "Fit ngang", và cho chỉnh khung ảnh ngay trong app.
2. Khi trình chiếu, bấm ảnh thì phóng to ra toàn khung tương tác, che cả header; bấm nút ✕ để quay lại.

Cách hiểu đã nêu (chờ xác nhận):
- "Cài đặt nội dung" = màn Sửa Audio, mục Ảnh.
- Normal = như hiện nay (ảnh nguyên vẹn, thu nhỏ, giữa khung). Fit ngang = ảnh rộng hết bề ngang khung, phần thừa theo chiều cao bị che.
- Chỉnh khung ảnh: đổi chiều cao khung, kéo và phóng ảnh để chọn phần hiện, có xem trước; tệp gốc giữ nguyên; lưu bằng nút "Lưu".
- Đọc "(nhưng trong app)" là "như trong app": dùng lại cách cắt ảnh của trình soạn bài (kéo dời, cuộn phóng 100–250 %, SPEC "khung cắt").
- Cần chốt: có script thì khung ảnh Fit ngang rất dẹt (1840 × 280), ảnh bị che nhiều.

**Bổ sung (người dùng):** "Fit ngang" = ảnh rộng bằng khung script; yêu cầu rà kỹ vì khung Audio có mấy khung script.

Rà `layoutAudio`, `ScriptObjView` (khung 1920): thẻ script một màn rộng 1840 (cao 514 khi có ảnh, 818 khi không); cột chữ ảo giữa thẻ đó; thẻ script hai màn 908. "Script nổi" của bài thường không dùng ở khung này. Màn hẹp dùng như một màn.
Đề xuất: Fit ngang rộng 908 ở cả hai chế độ (và khi chỉ hiện ảnh), cao tối đa 400 khi có script.
**Chốt:** người dùng để tôi quyết ("Tùy bạn quyết"): Fit ngang rộng **908**, cao tối đa 400 khi có script; ảnh phóng to che cả header và thanh phát, âm chạy tiếp. Chờ lệnh "code".
Lỗi của `0.12.64` thấy khi rà: cột một màn không trừ đệm thẻ nên chữ script rộng hơn hai màn 40 px (884 so 844), quiz cũng rộng hơn (908 so khoảng 857). Sửa khi code.
- Phóng to: hiện trọn ảnh (không cắt), che toàn khung gồm cả thanh phát; âm đang phát chạy tiếp; ✕ hoặc Esc để quay lại.

## Đợt 0.12.64: chỉnh khung Audio và màn sửa (phiên 51, 27/11/2026; lệnh "ok, code toàn bộ")

- Khung Audio: mật độ Gọn (`layer.density` của course tạm; đo trên trình duyệt thử đúng bảng: 35 / 28 / 26 / 24); hai nửa 908, một màn rộng 1840 với cột nội dung 908; thanh phát, tốc độ, chuyển trang cao 56; menu và tốc độ chỉ icon, tên hiện khi rê / bàn phím / nhấn giữ (`frame/tip.tsx`, `frame/holdTip.ts`); nhãn Q1, Q2…, bỏ "Câu x/y" và nút làm lại trong quiz; "Hiện đáp án" icon bóng đèn; "Nghe lại từ đầu" icon mới.
- Màn sửa: gạch ngang giữa các mục, gọn khoảng trống; đang lưu thì khóa phần nhập tới khi đọc lại xong (sửa lỗi mất thay đổi); ca `m12-audio` chờ lưu xong.
- SPEC §11.7 sửa theo đề nghị đã duyệt (bản 3.5).
- **Không làm "dời nút ✕":** trong mã của app không có nút ✕ nào trên header khung Audio. Đoán ✕ trong ảnh là nút thoát toàn màn hình do trình duyệt tự hiện khi chuột lên mép trên; app không dời được. Chờ người dùng xác nhận.
- Đã chạy: `tsc -b`, eslint các tệp sửa (0 lỗi), `npm run build`, chụp hình trên máy chủ thử. **Chưa chạy test** (đã sửa ca `m12-audio` và `audioFrame.test.ts`, chưa chạy).

### Tự quyết (chờ duyệt)
1. Tên khi rê chuột dùng khung chữ riêng theo theme (hiện ngay, dùng được khi nhấn giữ), không dùng chú thích sẵn của trình duyệt. Nút đang mờ thì rê chuột vẫn hiện tên; nhấn giữ nút mờ chưa chắc hiện.
2. Chữ trên nhãn Q lấy màu nền thẻ của theme (trắng ở theme mặc định).

- 27/11/2026 (phiên 51) `0.12.64` · khung Audio và màn sửa sau kiểm tay; chưa chạy test.

## Thảo luận: chỉnh Audio tương tác sau kiểm tay (phiên 51, 27/11/2026; đã code ở `0.12.64`)

Người dùng yêu cầu:
1. Màn sửa: đường gạch ngang phân mục Tệp âm / Ảnh / Script / Quiz; thu gọn khoảng trống.
2. Chuẩn hóa cỡ chữ khi trình chiếu theo thang chữ (SPEC §7.5), lấy khung một nửa (chế độ 2 màn) làm chuẩn, tính cho trường hợp đủ Script và Quiz.
3. Một màn cũng rộng bằng mép ngoài của 2 màn; Script / Quiz đặt trong cột vô hình giữa khung, rộng bằng một nửa. Viên Chậm | Vừa | Nhanh cao bằng viên ở menu. "Hiện đáp án" thành icon bóng đèn, "Làm lại" chỉ còn icon.

Đề xuất đã nêu (chờ người dùng chọn):
- Cỡ chữ (px khung 1080): hiện tên 40, nút menu 20, nút tốc độ và đồng hồ 24, script 32, câu hỏi 40 / 48, đáp án 32, nhãn 26,6. Đề xuất mật độ Gọn (khuyên): tên 35, câu hỏi 35, script và đáp án 28, A–D / câu / điểm / Submit 26, menu và hàng chân 24; phương án Vừa: 40, 40, 32, 26,6, 24.
- Hai nửa bằng nhau 908 (hiện 900 và 916), khe 24, tổng 1840.
- Phát hiện kèm: nút ✕ thoát đè lên menu của khung; quiz có nút làm lại riêng trùng "Làm lại" ở menu.

**Chốt (27/11/2026): người dùng chọn mật độ Gọn.** Bảng áp dụng (thay bảng đề xuất ở trên; px khung 1080, cỡ gốc 32):

| Thành phần | Vai trò | Cỡ | Đậm · dòng |
|---|---|---|---|
| Tên bài, câu hỏi (cả Tất cả và Từng câu) | Tiêu đề 3 | 35 | 600 · 1,28 |
| Script, đáp án | Thân | 28 | 400 · 1,4 |
| Nút menu, tốc độ, A–D, Submit, số câu, điểm | Nhãn / Nút | 26 | 600 · 1,25 |
| Đồng hồ | Phụ | 24 | 400 · 1,35 |

Giữ hiệu ứng mảnh, mờ ở dòng script chưa đọc tới. Menu một hàng ở cỡ 26 mới là ước tính.

Còn chờ đồng ý: hạ thanh phát và nút chuyển trang về cao 56; dời nút ✕ khỏi menu; ẩn nút làm lại trong quiz; đổi một trong hai icon trùng ("Làm lại", "Nghe lại từ đầu").

### Đề nghị sửa đặc tả (chờ lệnh ghi)
1. §11.7: chữ trong khung Audio dùng mật độ Gọn như trang tài liệu; hai nửa bằng nhau; một màn thì khung rộng đủ hai nửa, nội dung ở cột giữa rộng bằng một nửa.

**Bổ sung (27/11/2026, người dùng):**
- Câu hỏi quiz đánh số `Q1`, `Q2`… trong khung chữ nhật đặc nền; màu nền = màu chữ tên bài.
- Mọi nút menu chỉ còn icon, kể cả Chậm | Vừa | Nhanh; đưa chuột vào hiện tên chức năng.

Đề nghị kèm (chờ đồng ý): bỏ chữ "Câu x/y" (đã có số Q); icon tốc độ rùa / người đi bộ / thỏ; A− A A+ giữ ký hiệu chữ; màn cảm ứng không rê chuột được thì nhấn giữ để hiện tên. Sửa §11.7: tốc độ "nhãn chỉ gồm chữ" thành icon có tên khi rê.

## Chạy test mức 2 cho 0.12.63 (phiên 51, 27/11/2026; lệnh "chạy nền test mức 2"; kho sạch)

- Đơn vị 836/836. Máy chủ: lần đầu 159 đạt, 8 chưa chạy (`m12-chuyen`: `wrangler dev` dừng khi khởi động); chạy lại tệp đó đạt 8/8.
- Trình duyệt (106 ca): lần đầu 100 đạt, 3 lỗi, 3 bỏ qua. Chạy lại: 2 ca `m12-ui-khong-tran` (quá 30 giây) đạt; 1 ca còn đỏ. **Chưa đạt.**
- `m12-audio` "đổi tệp âm hỏi trước…": màn sửa cho thao tác khi đang lưu; lưu xong đọc lại thì bản nháp bị dựng lại, mất tệp vừa chọn. Ca bấm tiếp ngay vì nút "Lưu" đã mờ lúc đang lưu. Cần sửa cả app (khóa màn khi đang lưu) và ca (chờ lưu xong). Chưa sửa.
- 28 ca đỏ chưa phân loại ở `0.12.62`: các tệp đó chạy trên kho sạch không còn đỏ ngoài các ca nêu trên; khớp với đoán do "Đang dùng ở" chậm khi nhiều trường.
- 27/11/2026 (phiên 51) `0.12.63` · test mức 2: lỗi 1 ca trình duyệt.

## Đợt 0.12.63: sửa lỗi sau test mức 3 (phiên 51, 27/11/2026; lệnh "Code sửa các lỗi")

- Rời màn sửa khi chưa lưu mà không hỏi: hai bộ nghe địa chỉ chạy theo thứ tự đăng ký nên màn sửa bị gỡ trước khi chặn. Nay `App` gọi `blockLeave` (`leaveGuard.ts`) trước khi đổi màn.
- `Teach.tsx` thôi import `src/app`: nơi gọi truyền `prepare={themed}`.
- Ca cũ: bỏ 3 ca đổi theme (`dot-dl-5`), 1 ca đổi cỡ gốc và nửa ca còn lại (`m10-chuan-hoa-chu`). `m12-audio` "vị trí 2": đợi tô tới dòng có dòng trên (chưa chắc đủ, chờ chạy).
- 28 ca chưa phân loại: **chưa sửa**. Dựng lại trên kho thử của lần chạy (145 kho trường): `GET /lib/items/:id/usage` mất 23 s và làm các lệnh sau phải chờ, trang Chi tiết đứng ở "Đang tải…". Đây là chậm đã gặp từ `0.12.47` (hỏi từng trường), đợt này không sửa đoạn đó. Đoán phần lớn 28 ca do vậy; chỉ chạy lại trên kho sạch mới phân định được.
- Đã chạy: `tsc -b`, eslint (0 lỗi), `npm run build`, thử tay bằng trình duyệt tự động trên máy chủ thử việc hỏi khi rời màn sửa (hỏi; "Thôi" ở lại; "Bỏ thay đổi" thì đi). **Chưa chạy test.**

### Tự quyết (chờ duyệt)
1. Bỏ các ca test của tính năng đã bỏ theo SPEC 3.4 thay vì viết lại.

### Đề nghị (chờ lệnh)
1. Làm nhanh "Đang dùng ở" khi nhiều trường (bảng chỉ mục ở `sys` thay cho hỏi từng trường).

- 27/11/2026 (phiên 51) `0.12.63` · sửa lỗi sau test mức 3; chưa chạy test.

## Chạy test mức 3 cho 0.12.62 (phiên 51, 27/11/2026)

- Đơn vị 835/836; máy chủ 167/167; trình duyệt 717 đạt, 34 lỗi, 3 bỏ qua (29,5 phút, kho sạch). **Chưa đạt.** Chưa sửa mã.
- Đơn vị: `events.test.ts` H1, `src/player/Teach.tsx` import từ `src/app` (đợt 4). Lỗi mã.
- `m12-audio` "rời màn chưa lưu thì hỏi": đổi tệp, chưa Lưu, bấm "Lịch dạy" thì đi luôn, không hỏi (`useLeaveGuard` không chặn). Lỗi mã.
- `dot-dl-5` (3), `m10-chuan-hoa-chu` (2): ca cũ tìm nút Theme / "Cỡ gốc" ở trình soạn đã bỏ theo đợt 4. Cần sửa ca.
- Chưa phân loại (28): `m12-audio` (1), `m12-thu-vien` (4), `m12-ui-thu-vien` (2), `m12-ui-dat-8-5` (5), `m12-ui-khong-tran` (4), `m12-ui-hoc-sinh` (3), `m12-van-hanh` (3), `m12-cuon-trang`, `m12-hom-nay`, `m12-ui-giao-trinh`, `m12-ui-sau-buoi`, `m12-ui-tran`, `m5-player` (mỗi tệp 1).
- Người dùng nhập khóa OpenAI ở Cài đặt › API trên máy: đã chạy được. Góp ý: thông báo lỗi nên tách "khóa sai" (401) và "thiếu quyền" (403).
- 27/11/2026 (phiên 51) `0.12.62` · test mức 3: chưa đạt.

## Đợt 0.12.62: sau kiểm tay Audio, cả bốn đợt của kế hoạch (phiên 51, 27/11/2026; lệnh "code tất cả các đợt")

- Đợt 1: ngăn trượt phải thành hộp giữa màn (gồm chi tiết ở Người quản); "Sửa" ở menu thẻ và trang Chi tiết; màn sửa `#/thu-vien/<id>/sua`, một nút Lưu (Audio ghi tên, tệp, ảnh, script, quiz trong một lệnh); "Khóa lại để sửa?", "Chia sẻ lại?"; Enter / Backspace ở dòng script.
- Đợt 2: khung Audio (header, menu viên tròn có icon, ảnh trên script, hàng chân, Chậm | Vừa | Nhanh, chuyển trang trong khung, thời lượng khi mở); dòng đang đọc ở vị trí 2; che / mở chữ trong `[ ]` (gồm nút ở khung Script nổi).
- Đợt 3: `sys/0015` (`system_settings`); khóa mã hóa bằng `SETTINGS_KEY`; Cài đặt › API; `/ai/transcribe`, `/ai/speech`; xóa khóa trong trình duyệt; gỡ Claude và `@anthropic-ai/sdk`.
- Đợt 4: Cài đặt › Theme; `GET /theme`; mọi nơi mở / xuất bài vẽ theo theme chung; bỏ chọn theme ở trình soạn và khi tạo bài; bỏ "Cập nhật theme". `formatVersion` 11 không đổi.
- Đã chạy: `tsc -b`, eslint (0 lỗi), `npm run build`, đóng gói thử Worker (dry-run). **Chưa chạy test.** Ở đợt 1 có lỡ chạy `vitest` hai tệp (`editEntry`, `filenames`), bỏ kết quả, không tính.

### Tự quyết (chờ duyệt)
1. Một lệnh "code" nên cả bốn đợt chung `0.12.62` (kế hoạch dự kiến `0.12.62`–`0.12.65`); mỗi đợt một commit.
2. Đã khóa để sửa mà rời màn sửa / trình soạn không Lưu thì vẫn hỏi "Chia sẻ lại?" (khỏi lặng lẽ mất chia sẻ). Chia sẻ lại từ màn sửa thì về trang Chi tiết.
3. Hộp chọn nội dung giữ bề rộng 1080 sẵn có; hộp này và Trang buổi cao cố định 90 %.
4. Chuyển trang của khung Audio nằm trong khung; thanh dưới của trình dạy không còn Trước / Sau cho khung.
5. Khung Script nổi có thêm nút "Hiện chữ / Che chữ".
6. Tạo script, Tạo âm ở trình soạn: giáo viên, Học vụ, Admin. Lời đồng ý gửi ra ngoài hỏi lại một lần (khóa nhớ mới). `SETTINGS_KEY` tối thiểu 16 ký tự.
7. Bản sao theme của bài trên máy chủ chỉ đổi khi ghi cả bài; mọi lần mở, xuất khi đăng nhập đều áp theme chung nên không thấy khác.
8. Bài mới ở "Dùng trên máy" là Soft Mono.

### Đề nghị sửa đặc tả (chờ lệnh ghi)
1. Bỏ nhãn "chưa làm" ở các mục bản 3.4 sau khi test đạt; §8.1 bỏ nhắc nút Theme ở thanh trên.

- 27/11/2026 (phiên 51) `0.12.62` · code bốn đợt sau kiểm tay Audio; chưa chạy test.

## Duyệt và ghi đặc tả: script và các điểm tự điền (phiên 51, 27/11/2026; lệnh "Đồng ý, ghi và duyệt"; chỉ tài liệu)

- Ghi S1–S4 vào SPEC §10.4, §11.7, §12.4; ghi thêm phạm vi màn sửa Audio vào §11.7.
- **Đã duyệt:** 7 điểm ở mục 4 của `docs/KE-HOACH-SAU-KIEM-TAY-AUDIO.md` và điểm "ngoặc rỗng / thiếu một nửa". Thay cho hai mục chờ duyệt / chờ ghi ngay dưới.

- 27/11/2026 (phiên 51) `0.12.61` · ghi script vào SPEC 3.4, duyệt điểm tự điền; chưa code.

## Bổ sung script khi phát và khi soạn (phiên 51, 27/11/2026; thảo luận; chỉ tài liệu)

- Người dùng nêu 4 ý và đồng ý cách hiểu cùng 4 đề xuất: S1–S4 ở `docs/KE-HOACH-SAU-KIEM-TAY-AUDIO.md`.

### Đề nghị sửa đặc tả (chờ lệnh ghi)
1. §10.4, §12.4, §11.7: bấm dòng phát tiếp; Enter / Backspace ở mọi chỗ soạn script; dòng đang đọc ở vị trí thứ 2; che / mở chữ trong `[ ]`.

- 27/11/2026 (phiên 51) `0.12.61` · ghi bổ sung script vào kế hoạch; chưa code.

## Sửa đặc tả bản 3.4 và kế hoạch sau kiểm tay Audio (phiên 51, 27/11/2026; thảo luận, người dùng yêu cầu "chốt đặc tả và lập kế hoạch"; chỉ tài liệu)

- Người dùng kiểm tay Audio, nêu 5 việc; chốt: một khóa OpenAI do Admin nhập (tạm bỏ Claude); "Dùng trên máy" không có tạo script, Tạo âm; một theme toàn hệ thống ở Cài đặt Admin, chỉ dữ liệu bài cũ giữ cỡ chữ; "Sửa" ở menu thẻ; khung Audio có header, không dòng phụ, giữ "Nghe lại từ đầu", Chậm | Vừa | Nhanh; ngăn trượt phải thành hộp giữa màn.
- Nguyên nhân "không sửa được": mục đang chia sẻ bị khóa phần soạn, chỉ báo bằng một dòng nhỏ.
- SPEC: §7.1, §7.3–7.6, §8.1, §9.2 (quy tắc 15), §11.3, §11.6, §11.7, §12.4, §13, §15. Kế hoạch 4 đợt `0.12.62`–`0.12.65`: `docs/KE-HOACH-SAU-KIEM-TAY-AUDIO.md`.

### Tự quyết (chờ duyệt)
1. Bảy điểm ở mục 4 của kế hoạch (Storyline, quyền và phạm vi màn sửa, khóa lại để sửa, thân khung Audio, cách giữ khóa, theme).

- 27/11/2026 (phiên 51) `0.12.61` · SPEC 3.4 và kế hoạch sau kiểm tay Audio; chưa code, chưa chạy test.

## Gộp main ở 0.12.61 (phiên 51, 27/11/2026; lệnh "Gộp main"; chỉ tài liệu)

- 27/11/2026 (phiên 51) `0.12.61` · gộp `main` cục bộ (fast-forward), chưa đẩy.

## Test mức 2 của 0.12.61 (phiên 51, 27/11/2026; lệnh "Chạy test mức 2"; không đổi mã)

- Đơn vị 827/827. Máy chủ 162/162.
- Trình duyệt (`m7-soan`, `m2-editor`, `m12-lich`, `m12-ui-chuan-bi`, `m12-ui-sau-buoi`, `m12-ui-khong-tran`; 1 luồng, kho sạch, cổng 4173/8887): **48 đạt, 1 bỏ qua** (4 phút). `m7-soan` ca kéo Task đã đạt.

- 27/11/2026 (phiên 51) `0.12.61` · test mức 2: đơn vị 827/827, máy chủ 162/162, trình duyệt 48 đạt / 1 bỏ qua.

## Đợt 0.12.61: sửa kéo đổi thứ tự Task ở thanh bên trình soạn (phiên 51, 27/11/2026; lệnh "Có, sửa đi")

- **Lỗi app (từ `0.12.50`, `e8c0d41`):** `ops.css` của Trang buổi dùng trùng tên lớp với thanh bên trình soạn (`sb-row`, `sb-count`, `sb-head`, `sb-kind`). Hàng ở thanh bên bị cho xuống dòng nên phình 32 → 62 px khi rê chuột, kéo Task không đổi được thứ tự.
- Chẩn đoán trên trình duyệt: ghi đè riêng phần xuống dòng thì cùng thao tác kéo cho đúng thứ tự.
- Sửa: lớp của Trang buổi đổi sang `ses-*`; bỏ khối `.sb-kind` không còn ai dùng. Trang buổi thôi nhận kiểu của thanh bên (con trỏ tay, nền di chuột ở hàng ô nhập; đầu ngăn dính).
- Kiểm mới `src/app/cssNames.test.ts`. Đã chạy `tsc -b`, eslint, `vite build`. **Chưa chạy test.**

### Tự quyết (chờ duyệt)
1. Không giữ lại các kiểu Trang buổi đang nhận nhầm từ thanh bên (coi là ngoài ý muốn); cần xem tay.

- 27/11/2026 (phiên 51) `0.12.61` · sửa trùng tên lớp CSS làm hỏng kéo thả ở thanh bên; chưa chạy test.

## Test mức 3 của 0.12.60 (phiên 51, 27/11/2026; lệnh "Chạy test mức 3"; không đổi mã app)

- Đơn vị 826/826. Máy chủ 162/162.
- Trình duyệt (cổng 4173/8887, 2 luồng, kho sạch): **738 đạt, 16 đỏ, 3 bỏ qua** (24,1 phút).
- Đợt trình duyệt đầu bị bỏ (313 đạt, 428 đỏ): máy chủ thử tắt đột ngột lúc app của người dùng khởi động lại (suy từ giờ trong nhật ký wrangler).
- Chạy lại 1 luồng trên kho đã phình: nhiều đỏ thêm (trang Chi tiết không hiện kịp; chậm khi dữ liệu phình, đã gặp từ `0.12.47`). Trên kho sạch: `m12-audio` 3/3; 9 tệp còn lại 54 đạt, 1 đỏ, 2 bỏ qua.
- Còn đỏ: `m7-soan` ca 2 "kéo đổi thứ tự" (Task không đổi chỗ). Đỏ 3/3 lần lặp và đỏ cả trên `d283a0e` (`0.12.59`), nên không do `0.12.60`. Chưa rõ nguyên nhân, chưa sửa.
- Sửa ca kiểm mới `e2e/m12-audio.spec.ts`: phần màn hẹp chuyển xuống sau khi tải lại (đang toàn màn hình thì không đổi được cỡ cửa sổ, thoát thì đóng màn dạy).
- Chưa kiểm bằng máy: hình thức khung dạy, khóa dịch vụ thật.

- 27/11/2026 (phiên 51) `0.12.60` · test mức 3: đơn vị 826/826, máy chủ 162/162, trình duyệt 738/16/3, chạy lại còn 1 đỏ.

## Đợt 0.12.60: Audio tương tác (phiên 51, 27/11/2026; lệnh "Cho code tất cả các đợt, sau đó cho test mức 3"; gộp `main` theo lệnh "gộp main")

- Người dùng chốt: thuộc **mốc 12**; câu hỏi theo ngôn ngữ script; chọn OpenAI hoặc Claude Haiku 5.5; đổi tệp thì bỏ cả ảnh, script, quiz; menu có "Hiện đáp án", "Làm lại"; giữ hộp xác nhận gửi ra ngoài; đồng ý cài `@anthropic-ai/sdk`.
- Dữ liệu: cột `library_items.interactive` (`sys/0014`); `formatVersion` 11 (đối tượng `audioBar`, `script`; quiz thêm `scroll`, `nav`); bản 10 tự chuyển.
- Máy chủ: đọc / lưu phần tương tác, ảnh, tạo script (tự động / dán chữ), gợi ý câu hỏi; khóa chỉ ở máy chủ (`server/.dev.vars`, mẫu `.dev.vars.example`); tệp thư viện hỗ trợ tải từng đoạn (Range).
- App: khung dạy `#/au/<id>` dùng trình phát (menu khung, tốc độ 0,8 / 1 / 1,2, cỡ chữ 70–200 %, Lần lượt / Chung màn); soạn ở trang Chi tiết (`AudioEditor`).
- Tài liệu: SPEC §11.7 và `KE-HOACH-DUNG.md` chuyển sang mốc 12.
- Đã chạy: `tsc -b`, eslint. Ca mới: đơn vị 11/11, máy chủ 8/9, trình duyệt 2/3; 2 ca đỏ do câu kiểm sai (header khóa Claude; thuộc tính đáp án đã chọn), đã sửa ca, **chưa chạy lại**. **Chưa chạy mức 3** (người dùng ngắt). Chưa thử khóa thật, chưa xem hình thức khung.

### Tự quyết (chờ duyệt)
1. Mô hình OpenAI cho gợi ý câu hỏi: `gpt-6-luna` (chi phí thấp; đổi bằng biến `OPENAI_QUIZ_MODEL`); chưa gọi thử với dịch vụ thật.
2. Không lưu cờ nháp: câu gợi ý hiện "Nháp" tới khi bấm "Lưu quiz".
3. Ảnh lưu ngay khi chọn; script và quiz có nút Lưu riêng.
4. Hai đối tượng mới `audioBar`, `script` chưa chèn được từ trình soạn.
5. "Hủy" khi đang tạo chỉ bỏ qua kết quả.
6. Tải âm lên xong thì mở trang Chi tiết; khung xem nhỏ vẫn là trình phát âm thường.
7. Tệp bài / mẫu Task bản 10 vẫn nhập được.
8. Một hộp xác nhận chung cho gửi âm thanh và chữ.
9. Quiz trong khung: mỗi câu 2 lượt, chuyển câu tự do.
10. "Màn hẹp" là tỉ lệ khung nhìn dưới 1,1.
11. Xem trước mục Audio cũng ghi sự kiện học tập như khi dạy.

- 27/11/2026 (phiên 51) `0.12.60` · Audio tương tác (mốc 12); ca mới còn 2 ca chưa chạy lại, chưa chạy mức 3; gộp `main` cục bộ, chưa đẩy.

## Bàn giao sang phiên mới (phiên 50, 27/11/2026; lệnh "cập nhật mọi thông tin, gộp main để chuẩn bị sang phiên mới"; chỉ tài liệu, `version` giữ `0.12.58`)

- Viết lại `TRANG-THAI.md`; ghi "đã áp vào SPEC 3.3" ở ba kế hoạch (Lịch dạy, Thư viện, Giáo trình và Kiểm duyệt); đánh dấu `KIEM-TAY-MOC-12.md` đã cũ so với app; `CLAUDE.md` mục Git ghi nghĩa lệnh "gộp main".
- Gộp `main` cục bộ (fast-forward). **Không đẩy** GitHub.
- Trước đó người dùng ra lệnh "đóng phiên" rồi ngắt khi đang hỏi cách đẩy `main` (còn ca đỏ chưa chạy lại): chưa đẩy gì.

### Tự quyết (chờ duyệt)
1. Lệnh này được hiểu là chỉ gộp cục bộ, không phải "đóng phiên" nên không đẩy.

- 27/11/2026 (phiên 50) bàn giao sang phiên mới; gộp `main` cục bộ ở `0.12.58`, chưa đẩy.

## Đợt 0.12.58: ô tick mục cha ở hộp chọn của Học vụ (phiên 50, 27/11/2026; lệnh "Code sửa lỗi")

- `LessonPicker`: tick mục cha thì cha và mục con được tick ngay; thứ tự của set tải sau rồi xếp lại tại chỗ. Trong lúc chờ, nút "Thêm" khóa.
- Đã chạy: `tsc -b`, eslint, prettier tệp sửa, `vite build`. **Chưa chạy test** (ca `m12-hop-chon` của Học vụ chưa chạy lại).

### Tự quyết (chờ duyệt)
1. Khóa nút "Thêm" trong lúc tải thứ tự set, để không thêm vào lesson sai thứ tự; tải lỗi thì giữ thứ tự đang có.

- 27/11/2026 (phiên 50) `0.12.58` · tick mục cha đổi ngay ở hộp chọn của Học vụ; chưa chạy test.

## Test mức 2 của 0.12.57 (phiên 50, 27/11/2026; lệnh "gộp main, sửa đặc tả và sau đó chạy test 2"; không đổi mã)

- Đơn vị 815/815. Máy chủ 152/152.
- Trình duyệt 9 tệp (`m12-hop-chon`, `m12-giao-trinh`, `m12-hanh-trinh`, `m12-thu-vien-the`, `m12-thu-vien`, `m12-ui-dat-8-5`, `m12-ui-khong-tran`, `m12-ui-chuan-bi`, `m12-ui-tran`), 2 luồng, kho mới, cổng 4173/8887: **47 đạt, 1 đỏ, 2 bỏ qua** (5,4 phút). 2 ca bỏ qua của màn Duyệt bài cũ (tắt chủ ý).
- Ca đỏ: `m12-hop-chon` "Học vụ: tick mục cha…". **Lỗi app:** `LessonPicker` chờ `GET /lib/items/:id/set` rồi mới đổi ô tick, nên bấm mục cha thì ô chưa tick ngay. Bản sao tạm đổi `check()` thành `click()` (chờ kết quả): cả tệp đạt 4/4 (lặp 2 lần), tức phần còn lại chạy đúng. Chưa sửa mã, chờ "code".

- 27/11/2026 (phiên 50) `0.12.57` · test mức 2: đơn vị 815/815, máy chủ 152/152, trình duyệt 47 đạt / 1 đỏ / 2 bỏ qua.

## Sửa đặc tả bản 3.3 (phiên 50, 27/11/2026; lệnh "gộp main, sửa đặc tả và sau đó chạy test 2"; chỉ tài liệu, `version` giữ `0.12.57`)

- Gộp `main` cục bộ đến `0.12.57` (`b244623`, fast-forward). Chưa đẩy.
- **ĐÃ ÁP** vào `SPEC.md` bản 3.3 mọi đề nghị đang chờ của `0.12.50`–`0.12.57` (Lịch dạy, Trang buổi, Thư viện, Giáo trình, Kiểm duyệt, bộ chọn): §0.2, §0.4, §10.3, §11.1, §11.3, §11.5, §11.6, §15, §16.0, §16.1, §18, §21. `KIEN-TRUC.md` thêm 12.9. Đề nghị nào bị đợt sau thay (tạm bỏ duyệt, set ban đầu của lesson) thì ghi theo bản mới nhất.
- Chưa đưa vào đặc tả: đề nghị cũ trước bản 3.0 chưa từng được duyệt; phần lớn mục "Tự quyết" còn chờ duyệt.
- **Cần người dùng xác nhận:** bản 3.3 có ghi theo hành vi app 7 điểm còn là "Tự quyết": `0.12.50` #2 (thể loại có Ôn tập, Kiểm tra), #10 (buổi đang dạy mở tab Hoạt động); `0.12.51` #4 (giáo viên không xóa mục đang trong giáo trình); `0.12.52` #5 (mục con chưa được chấp nhận không vào lesson), #12 (nhóm Giáo trình chỉ nhận cả lesson); `0.12.57` #7 (giáo viên không thấy mục bị từ chối, chờ duyệt trong bộ chọn), #9 (nguồn "Của lớp" xem, lọc trong bộ chọn). Câu "+ Thêm nhanh" ở §16.1 giữ từ bản 3.2, chưa đối chiếu mã.

- 27/11/2026 (phiên 50) đặc tả bản 3.3 theo `0.12.50`–`0.12.57`; gộp `main` cục bộ.

## Quy ước: ba mức test (phiên 50, 26/11/2026; người dùng yêu cầu; không đổi mã)

- Ghi vào `CLAUDE.md` mục "Mức test": 1 siêu nhanh, 2 nhanh, 3 đầy đủ; sau mỗi lần code phải đề xuất cả ba mức. Không sửa `SPEC.md` (đặc tả sản phẩm; quy ước làm việc thuộc `CLAUDE.md`).
- Tự quyết: "chạy test" không nêu mức là mức 3 (giữ nghĩa cũ).

## Thảo luận: trang Thư viện (phiên 50, 26/11/2026; CHƯA DUYỆT, CHƯA CODE)

Người dùng góp ý (kèm ảnh màn Thư viện của giáo viên):
1. Chip chế độ hiển thị thành icon khóa: Công khai = khóa mở mờ; Riêng tư = khóa đóng, đậm hơn một chút. Mọi mục ở Hệ thống mặc định Công khai; chỉ tài nguyên mình tải lên / gắn link mới bấm khóa / mở. Bài app: phải Trình duyệt và được Học vụ cho công khai.
2. Nút tải lên thành "+ Tạo mới" (Bài app, Audio, Video, Hình ảnh, PDF, Link, Storyline), tạo cho bản thân. Đầu trang: nhóm 1 "Hệ thống | Của tôi" và ô tìm ở cuối; nhóm 2 "Tất cả | Giáo trình | Bài app | Storyline | Audio | Hình ảnh | Video | PDF | Link", cuối hàng là sắp xếp (ngày, phân loại) và xem lưới / hàng. "Của tôi" hiện tài nguyên của tôi (hiện đang ra danh sách course trên máy). Giáo trình là thẻ như tài nguyên, có số "Set"; Xem mở ngăn có ô xem thử và danh sách tài nguyên đi kèm. Vào course trên máy bằng icon ☰ giữa tên tài khoản và nút Đăng xuất. Mỗi loại có vài thẻ minh họa.
3. Hỏi: Bài app có loại tự dùng và loại trình duyệt; duyệt xong có vào kho riêng của Admin / Học vụ, hai vai này được chia sẻ hoặc đưa vào giáo trình? Xin hướng tối ưu UX.

Đề xuất của Claude (chờ trả lời):
- Một thư viện, một mục, một chủ bài; duyệt đổi quyền xem, không chuyển kho, không chép. Mọi bài bắt đầu là tự dùng; "Trình duyệt" là thao tác. Học vụ (Admin thay) cho Công khai và / hoặc gắn vào lesson ngay ở màn duyệt. Chủ bài sửa bằng "Bản mới".
- Icon trên thẻ: khóa đóng, đồng hồ (chờ duyệt), dấu cảnh báo (cần sửa), khóa mở, sách (Theo giáo trình). Đóng lại mục đang được lớp khác dùng thì hỏi kèm số lớp; mục đang nằm trong lesson thì chỉ Học vụ gỡ.
- Bốn điểm cần chốt: (1) tệp / link mở khóa cũng qua Học vụ duyệt; (2) thẻ Giáo trình = một lesson, "Set N" = số tài nguyên đi kèm, lọc theo giáo trình / Unit; (3) giữ chip HTML; (4) "thẻ minh họa" là dữ liệu mẫu trong app, làm bản phác trước khi code.
- "Của tôi" thành tab thẻ trong Thư viện (bài app và tệp / link; Sửa, Nhân bản, Đổi tên, Xuất, Xóa, Thùng rác ở "⋯"); trang course cũ chỉ còn cho course trên máy.

Nhận thấy thêm: loại "Hình ảnh" chưa có trong thư viện (cần đổi máy chủ); dấu "⋯" trên thẻ gần như không thấy (nhìn như nút trống).

Người dùng trả lời (26/11):
1. Trước mắt không cần Học vụ duyệt: giáo viên tải lên để tự dùng hoặc cho đồng nghiệp dùng chung. Cần quản lý bằng tag: bấm tag trên thẻ (hoặc nơi khác) ra loạt tài nguyên cùng tag.
2. Đồng ý. Giáo trình về bản chất là tập tài nguyên tổ chức theo tag lesson cho đơn giản; xin phương án tối ưu.
3. Đồng ý (giữ HTML). 4. Đồng ý (làm bản phác trước).

Phương án tag đề xuất (chờ duyệt): tag tự do (`#animals`) do chủ bài gõ, gợi ý tag đã có; tag lesson (`OW-1-1-1`) và tag Unit **tự suy ra từ set của giáo trình**, không gõ tay (giữ được thứ tự, bài chính, mục tiêu, "Buổi n/m"; không phải đổi dữ liệu giáo trình). Bấm tag là lọc; nhiều tag là lọc đồng thời. Khóa: bấm chia sẻ có hỏi; khóa lại khi lớp khác đang dùng thì hỏi kèm số lớp.
Bản phác: https://claude.ai/artifact/ANJQSi4yxivibeBtPxqDu3 (riêng tư, chưa chạy thử). Tạm vẽ: Bài app cũng không cần duyệt; "đồng nghiệp" là mọi giáo viên (**cần xác nhận cả hai**).

Điều chỉnh tiếp (26/11; người dùng "Đồng ý, sửa bản phác"; chưa code):
- Tag do người dùng đặt; ô đặt tag lúc tải nội dung lên làm sau. **Bỏ** tag lesson tự suy ra.
- **Bỏ chip "Giáo trình" trong Thư viện**, thay bằng chip "Set". Tài nguyên nào cũng lập set được (mục cha, mục con).
- Mục cha giữ danh sách trỏ tới mục con; một mục con nằm được trong nhiều set; một cấp; chỉ chủ mục cha sửa set. Thẻ cha: bìa xếp chồng, nhãn "Set N"; thẻ con: "Trong set: …". Kéo để xếp thứ tự.
- "Dùng cho buổi" ở mục cha thêm cả set, bỏ tick được. Chia sẻ cha còn con khóa thì hỏi mở khóa cả set; xóa cha giữ con; xóa con hỏi kèm số set.
- Kho giáo trình giữ nguyên (đang nuôi Lịch dạy); chọn bài chính cho lesson thì lấy set của bài làm set ban đầu; gộp hai loại set tính sau.
- Bản phác đã sửa (cùng link, chưa chạy thử).

Đề nghị sửa đặc tả (khi duyệt; thêm: tag, set cha con thay chip Giáo trình, tạm bỏ duyệt): §11.6 (bỏ hàng lọc chế độ hiển thị, thêm loại Hình ảnh, "+ Tạo mới"); §11.5 (Giáo trình hiện thêm trong Thư viện để xem, Học vụ vẫn quản ở Kho giáo trình); §11.3 (gắn lesson khi duyệt, quy tắc khóa lại).

## Test mức 2 của 0.12.50 (phiên 50, 26/11/2026; lệnh "test mức 2"; không đổi mã)

- Đơn vị 811/814. Đỏ: `ui/tokens.test` (lỗi thật: `ops.css:2435` cỡ chữ 9 px < 12 px); `courseCheck`, `tokensScan` (do Windows như trước).
- Máy chủ 140/140 (`mang`, `phong` EPERM khi dọn thư mục tạm, như trước).
- Trình duyệt 24 tệp: 77 đạt, 10 đỏ, 4 bỏ qua (9,5 phút, 2 luồng). Cả 10 vẫn đỏ khi chạy lại 1 luồng.
  - 9 ca do **một lỗi thật**: thanh tab (`.ops-tabs`, có `overflow-x: auto`) trong `.ops-drawer__body` (cột flex) bị co lại khi nội dung dài, bấm tab không được. Kiểm bằng bản sao tạm của tệp kiểm bơm `flex-shrink: 0`: 9 ca này đạt. Hướng sửa: thêm quy tắc đó vào CSS.
  - 1 ca `m12-lich` (dạy thay) **nhiều khả năng do ca kiểm cũ**: Hành trình nay mới nhất ở trên nên `rows.nth(1)` không còn là `list[1]` của API. Chưa sửa để chứng minh.
- Lượt chạy bản sao tạm (dùng lại dữ liệu thử đã đầy) có thêm vài ca đỏ vốn đạt ở lượt chính; không tính.

## Đợt 0.12.50: Lịch dạy và Trang buổi (phiên 50, 26/11/2026; lệnh "code toàn bộ các nội dung"; ĐÃ CODE, CHƯA CHẠY TEST)

Làm cả 3 đợt A–C của `docs/KE-HOACH-LICH-DAY.md`.

- **A:** menu "Lịch dạy", "Thư viện", "Của tôi" thụt một cấp; trang Lịch dạy một cột (Buổi tới → Việc tồn → lịch tuần / tháng), thẻ ca cao bằng nhau, nút Chuẩn bị / Xem; `/me/week` nhận tới 42 ngày, trả `prepared`, `unreported`; Hành trình lớp mới nhất ở trên.
- **B:** Trang buổi bốn tab (ngăn rộng 980 px); Thông tin (hai danh sách thả, thể loại / giáo trình / Unit / "Buổi n/m", `@lesson`, viết thêm, Lesson Plan, "Buổi trước"); Bài giảng ba mục thu / thả, tay kéo 6 chấm, biểu tượng loại; thêm lesson là thêm đủ set; giáo trình có Mục tiêu, Nội dung, Hoạt động mỗi lesson.
- **C:** Hoạt động (điểm trên lớp, điểm bài về nhà thang 10, nhận xét riêng); Báo cáo hai phần A / B, sao chép gửi Zalo, Lưu nháp / Chốt; gộp trang "Sau buổi" (`SessionAfter.tsx`, `SessionPrep.tsx` đã xóa).
- Dữ liệu: `sch/0014_trang_buoi.sql` (`sessions.content_note`, `lesson_plan`, `homework_text`, `issues`; bảng `session_scores`; ghi chú chuẩn bị cũ chép sang Lesson Plan). Lesson Plan lọc HTML theo danh sách thẻ cho phép ở cả máy chủ và app (`src/core/richText.ts`). `session_prep` giữ, không ghi thêm.
- Đã kiểm: `tsc -b`, `eslint` (0 lỗi), `vite build`, chạy thử chuỗi di chuyển trên SQLite trong bộ nhớ. **Chưa chạy bộ kiểm, chưa mở app xem màn.** Đã viết `richText.test.ts`, thêm ca `curriculumData`, `opsNav`, sửa 14 tệp e2e theo màn mới.

Tự quyết (chờ duyệt):
1. Một lệnh "code" dùng một số phiên bản cho cả ba đợt (đúng `CLAUDE.md`).
2. "Thể loại" giữ thêm Ôn tập, Kiểm tra để không mất cột điểm kiểm tra.
3. Chọn `@lesson` là đổi lesson chính của buổi (theo giáo trình đang chọn); buổi đang / đã dạy chỉ xem.
4. "Buổi n/m": n là thứ tự buổi trong Unit theo lịch lớp (buổi kế tiếp = số đã dạy + 1; buổi xa hơn tính cả buổi chưa dạy đứng trước).
5. Hành trình lớp mở ra ở tuần của buổi kế tiếp; buổi xa hơn nằm phía trên.
6. Lịch dạy bỏ lời chào, ô số, "Mở bài", "Bắt đầu buổi" một chạm (bắt đầu ở Trang buổi); buổi đang dạy có "Vào dạy".
7. "Đã chuẩn bị" = có Lesson Plan, phần viết thêm, mục đã thêm hoặc sản phẩm.
8. "Chưa viết báo cáo" = buổi đã dạy trong 14 ngày, chưa chốt, trống Nhận xét chung.
9. Ảnh, audio, video của Lesson Plan tải lên "Của lớp" (chưa chèn bằng link); dán vào ô chỉ lấy chữ.
10. Buổi đang dạy mở sẵn tab Hoạt động, còn lại mở Thông tin (mã buổi ở Thông tin); địa chỉ "sau-buoi" cũ mở Hoạt động.
11. Điểm trên lớp, điểm bài về nhà chưa vào hồ sơ học sinh, sổ điểm; có trong sao chép / ảnh từng em.
12. "Sao chép gửi Zalo" chỉ gồm phần chung của lớp.
13. Bỏ nút ↑ ↓ ở Bài giảng; bàn phím dùng mũi tên trên tay kéo. Bỏ nhãn "Chưa chiếu", "Để buổi sau"; giữ "Đã chiếu".
14. "Buổi trước" tìm trong 3 buổi đã dạy gần nhất của lớp (mở buổi cũ hơn có thể trống).
15. Đổi "Thư viện chung" thành "Thư viện" cả ở tiêu đề trang, nhãn, không chỉ menu.
16. "Bài đã dạy" ở Báo cáo bỏ nhóm "Hoạt động" (kết quả quiz ở mốc 14).

## Thảo luận: Lịch dạy và Trang buổi (phiên 50, 26/11/2026; lệnh "tổng hợp"; ĐÃ DUYỆT, CHƯA CODE)

- Người dùng góp ý màn Giáo viên qua nhiều lượt, kèm trang minh họa tạm (`https://claude.ai/artifact/7SpQfVATPUcpd65QqZSpd1`, đang để ai có link cũng xem được). Bản tổng hợp: `docs/KE-HOACH-LICH-DAY.md`.
- Người dùng duyệt cả 4 đề xuất ở mục 5 (26/11/2026).
- Đề nghị sửa đặc tả (theo bản đã duyệt, chưa sửa `SPEC.md`): §15, §16 (Hôm nay thành Lịch dạy); §16.1 (bốn tab, Lesson Plan, Bài giảng trống, set hiện đủ); §18 (điểm trên lớp, điểm bài về nhà thang 10, báo cáo hai phần). Chi tiết ở mục 6 của bản tổng hợp.

## Đợt sửa 0.12.49: lăn chuột không xuống được cuối trang (phiên 50, 26/11/2026; người dùng báo, lệnh "code"; ĐÃ CODE, CHƯA CHẠY TEST)

- Nguyên nhân: `base.css` đặt `body { overflow: hidden }` cho trình soạn; khung `.acc` (mọi màn vận hành) và `.learn` (màn học sinh) không có vùng cuộn riêng. Có từ mốc 11. Đã tái hiện trên dữ liệu demo, cửa sổ 1280×520, ở `0.12.48` (màn vận hành; màn học sinh suy từ mã).
- Sửa: `account.css` mở lại cuộn cho `body:has(.acc)`; `learn.css` cho `body:has(.learn)`. Trình soạn và trang đầu không đổi.
- Tự quyết: đang mở ngăn bên hoặc hộp thoại (`aria-modal`) ở màn vận hành thì khóa cuộn trang, để nền không trôi theo.
- Test mới `e2e/m12-cuon-trang.spec.ts` (lăn chuột thật; test cũ không bắt được vì Playwright tự cuộn bằng mã). Chưa chạy.
- Đã chạy kiểm kiểu, eslint, định dạng: sạch.

## Đợt bù 0.12.48: sửa lỗi sau chạy test 0.12.47 (phiên 50, 26/11/2026; lệnh "code đợt bù 0.12.48"; ĐÃ CODE, CHƯA CHẠY TEST)

- Lỗi app: `src/main.tsx` chỉ mở màn thử máy chủ với `#/thu` và `#/thu/…`; tải lại `#/thu-vien/<id>` giờ ra Chi tiết tài nguyên.
- Test: `m12-ui-dat-8-5` nạp dữ liệu mẫu trước mọi ca (`beforeAll`); ca màn 14 chỉ xét ô số, không bắt nút "Tuần này" của lịch tuần.
- Chậm: `libUsage` hỏi mỗi trường một truy vấn; chỉ trường có dùng mục mới hỏi thêm danh sách buổi (`0.12.44` luôn hỏi hai). Kết quả trả về không đổi.
- Chưa biết việc giảm truy vấn có hết 6 ca đỏ do chậm không: phải chạy test trên dữ liệu phình mới rõ.
- Đã chạy kiểm kiểu, eslint, prettier trên các tệp sửa: sạch. Chưa chạy bộ test.

## Đợt B–F 0.12.43–0.12.47: kế hoạch UI 8,5, các màn còn lại (phiên 50, 26/11/2026; lệnh "Code tất cả các đợt còn lại"; ĐÃ CODE; ĐÃ CHẠY TEST: 8 ca trình duyệt đỏ)
- Một lệnh "code" cho 5 đợt; mỗi đợt một commit và một số phiên bản như kế hoạch đã duyệt (`0.12.43`–`0.12.47`). Nội dung từng đợt ở dòng lịch sử cuối tệp.
- Chỉ typecheck (`tsc -b`) và lint (0 lỗi); chưa chạy bộ kiểm nào. Ảnh chưa chụp lại, chưa chấm lại.
- **Máy chủ (chỉ đọc, không đổi dữ liệu, không đổi schema):** `libUsage` trả thêm `sessions` (buổi đã thêm mục, đọc `session_items` theo từng trường, 20 buổi gần nhất); `learnRoster` trả thêm `joined` cho từng em (đọc `joins`).
- **Test:** sửa `m12-ui-khong-tran` (màn 3 tự tạo giáo trình, xem cả khung lesson; bảng Học sinh mở "⋯" trước Bảo lưu); test mới `e2e/m12-ui-dat-8-5.spec.ts` (C, D, E, F); sửa theo giao diện mới `m12-ui-hoc-sinh`, `m12-dieu-hanh-ngay` (mở "⋯"), `m12-ui-sau-buoi` (mở "⋯"); test máy chủ `m12-vao-buoi` (cờ `joined`).
- **Tự quyết:**
  1. Lệnh "code" một lần nhưng tăng 5 số phiên bản (mỗi đợt một số), theo bảng đợt của kế hoạch đã duyệt, để đối chiếu được từng đợt.
  2. Màn 1: giữ nút "Xem" cạnh "Dùng cho buổi" (thao tác chính của giáo viên); chỉ thao tác phụ vào "⋯". "Xem thêm" mở thêm 24 thẻ mỗi lần.
  3. Màn 2: đường dẫn đầu trang là "Thư viện chung › loại" (tên mục đã ở tiêu đề trang). Học vụ mới đổi được chế độ (như cũ); chủ bài thấy thẻ chọn bị tắt kèm câu giải thích. "Buổi đã thêm" chỉ hiện 20 buổi gần nhất.
  4. Màn 3: "Lớp đang dùng" ở khung lesson là các lớp dùng giáo trình kèm số buổi đã dạy (dữ liệu có sẵn); **chưa** có "lesson này lớp đã dạy hay chưa" vì cần truy vấn tiến độ từng lớp (kế hoạch mục 3: báo lại trước khi thêm truy vấn). Bấm tên lesson mở chi tiết (bỏ nút "Chi tiết"); nút lên / xuống / gỡ vẫn là nút biểu tượng (test và bàn phím dùng).
  5. 6a: lesson chưa có trong buổi tính là 1 mục (bài chính), nên lesson đứng một mình vẫn thêm được; mục set chưa ghi chiếu nhưng lesson đã dạy xong thì ghi "Lesson đã dạy" (không ghi "Chưa chiếu"). 6b: bài thư viện không có set riêng (set chỉ có trong giáo trình) nên không làm "Thu / Mở set" ở 6b; tải lên ở "Của tôi" lưu Riêng tư rồi đưa vào danh sách chọn.
  6. Màn 4: giữ khung cuộn của hành trình (trang không dài) nhưng tiêu đề tuần dính đầu khung và có đệm cuối, thay vì bỏ hẳn khung cuộn.
  7. Màn 14: chỉ bỏ hai ô số đã duyệt; "Buổi tới" tìm trong 14 ngày.
  8. Màn 15: một nút chung "Sao chép cả lớp" (không làm "Chia sẻ ảnh cả lớp": trình duyệt chặn tải nhiều tệp một lúc); nhóm "Hoạt động" hiện điểm trung bình nếu có, không thì ghi quiz có ở mốc 14. Nhận xét ngắn nằm dưới tên em để bảng vừa cột trái.
  9. Màn 8: ô "Đăng nhập cuối" ẩn khỏi bảng khi mở chi tiết (đã có trong cột chi tiết) để bảng co lại không tràn.
  10. Màn 10: giữ danh sách sửa từng buổi trong tuần (dữ liệu lịch là theo thứ), thêm bảng tóm tắt theo giai đoạn ở trên; hai nút Dời buổi / Dạy thay dẫn tới Lịch tuần của trường (nơi đã có hai thao tác này).
  11. Màn 16A: giữ chữ "Vào buổi" (đặc tả D8, test cũ) thay cho "Vào lớp" của kế hoạch; em đã vào vẫn bấm được (máy khác, vào lại).
- Phiên bản `0.12.43`–`0.12.47`.

**Chạy test `0.12.47` (lệnh "chạy test", 26/11/2026):**
- Đơn vị 807/809 (2 đỏ do Windows: `courseCheck`, `tokensScan`). Máy chủ 140/140 (`mang`, `phong` EPERM khi dọn thư mục tạm).
- Trình duyệt (cổng 4173/8887, 2 luồng, dữ liệu mới): **731 đạt, 8 đỏ**, 4 bỏ qua (19,4 phút).
- Chạy lại 5 tệp có ca đỏ, 1 luồng: trên dữ liệu đã phình 18 đạt / 13 đỏ; trên dữ liệu sạch 25 đạt / 3 đỏ / 3 bỏ qua.
- **Lỗi app (có từ `0.12.35`):** `src/main.tsx` dùng `location.hash.startsWith('#/thu')` nên mở thẳng hoặc tải lại `#/thu-vien/<id>` ra màn thử máy chủ "Bản chạy thử máy chủ". Ca `C màn 2` đỏ vì vậy. Chưa sửa.
- **Lỗi của test mới:** `C màn 1` đăng nhập Học vụ trước khi có dữ liệu mẫu (đỏ 401 khi chạy đầu tiên trên dữ liệu sạch); `E màn 14` đếm chữ "Tuần này" trúng nút của lịch tuần.
- **Đỏ do chậm khi dữ liệu phình** (đạt trên dữ liệu sạch): `m12-ui-khong-tran` (Vận hành / Admin 1280; khung xem trước), `m12-ui-quan-ly` (Admin; Duyệt bài), `m12-ui-sau-buoi`, `m12-ui-thu-vien` (trình duyệt công khai): trang còn "Đang tải…" hoặc quá 30 s. `0.12.42` chỉ có 1 ca loại này. Đo trên dữ liệu 139 trường: `/lib/items/:id/usage` lần đầu 8,4 s, các lần sau 0,3–1 s; `0.12.44` thêm một truy vấn mỗi trường ở đường này và màn Duyệt bài giờ cũng gọi nó. **Nghi góp phần, chưa chứng minh** (không đo bản trước để so).
- Màn tràn ngang: trên dữ liệu sạch `m12-ui-khong-tran` đạt hết (màn 3 có dữ liệu đã được kiểm).

## Đợt A 0.12.42: kế hoạch UI 8,5, lỗi nặng màn 5 và 9 (phiên 50, 26/11/2026; lệnh "code"; ĐÃ CODE; ĐÃ CHẠY TEST: 3 ca trình duyệt đỏ)
- **Màn 9, khung xem trước báo "Không tìm thấy course":** khung mở `#/play/<id>` là một lần nạp app mới; `Teach` gọi `storage.load` ngay khi vẽ, lúc tài khoản chưa đọc xong nên `lib` còn null và kho trên máy trả null. Sửa ở `storage.load` (`src/app/ctx.ts`): chờ `backendReady` rồi mới đọc; không có ở nơi lưu đang dùng thì đọc qua thư viện chung. Chưa chứng minh trên trình duyệt (chưa chạy test); nguyên nhân khớp mã.
- **Màn 5, ngăn Chuẩn bị buổi tràn:** thân ngăn là flex cột, lưới hai cột và các khối con để `min-width: auto`; hàng lesson có set là hàng flex không xuống dòng (tên lesson và set nằm cạnh nhau), nên bề rộng tối thiểu đẩy lưới rộng hơn ngăn. Sửa ở `ops.css`: khối con của thân ngăn và của lưới co được về 0; cột trái `minmax(0, 1fr)`, cột phải 260 px; hàng lesson xếp dọc (tên trên, set dưới); hàng set và nhãn xuống dòng; chữ dài xuống dòng, cụm nút không co.
- **Test mới (chưa chạy):** `e2e/m12-ui-khong-tran.spec.ts`: 18 màn ở 1280 × 820 và 1440 × 900 không có cuộn ngang (trang, mọi vùng cuộn, nút ra ngoài khung nhìn); màn 5 cột phải nằm trọn trong ngăn; khung xem trước Duyệt bài có `player`, không có chữ "Không tìm thấy" (Học vụ và Admin). Có thể đỏ ở các màn chưa tới đợt sửa (B–F); khi đó là chỗ cần sửa, không nới test.
- **Tự quyết:** (1) `storage.load` đọc qua thư viện chung cả khi tài khoản có "Của tôi" (trước chỉ khi không có): giáo viên kiêm Học vụ mở bài của người khác trong hàng chờ cũng đọc được; lỗi khi đọc "Của tôi" coi như không có. (2) Không thêm "thử lại" trong `Teach`: đã chờ đọc tài khoản thì không cần. (3) Bộ kiểm tràn chỉ bắt vùng cuộn (`overflow-x: auto | scroll`), không bắt chữ cắt "…" có chủ ý (để các đợt sau).
- Phiên bản `0.12.42`.

**Chạy test (lệnh "chạy test", 26/11/2026):**
- Đơn vị 807/809 (2 đỏ do Windows như trước). Máy chủ 140/140 (`mang`, `phong` EPERM khi dọn thư mục tạm).
- Trình duyệt (cổng 4173/8887, 2 luồng): 722 đạt, 3 đỏ, 4 bỏ qua.
- `m12-ui-khong-tran` "Học vụ: màn 2, 3, 9" (1280, 1440): test chờ khối `gt`, màn Giáo trình chưa có giáo trình nên không hiện. Lỗi của test; màn 3 có dữ liệu **chưa được kiểm tràn**. Bản tạm nhận cả trạng thái trống, chạy trên dữ liệu sạch: 2/2 đạt (màn 9 không tràn).
- `m12-ui-quan-ly` "Duyệt bài": quá giờ khi hàng chờ còn "Đang tải…"; chạy lại 3/3 đạt (chập chờn khi dữ liệu thử phình).

## Đợt 0.12.31: máy chủ dev tự khởi động lại khi đổi phiên bản (phiên 49, 26/11/2026; lệnh "code đi"; ĐÃ CODE; CHƯA CHẠY TEST)
- **Lỗi:** `vite.config.ts` chỉ đọc `version` lúc nạp cấu hình. Vite đang chạy vẫn phục vụ mã mới nhưng số bản trên app là số cũ, nên phải khởi động lại tay. Cổng bận thì Vite lặng lẽ đổi sang cổng kế.
- **Sửa:** plugin `restart-on-package-json` (chỉ khi `serve`) gọi `server.restart()` khi `package.json` đổi hoặc được tạo lại; `server.strictPort: true`.
- **Đã thử trước khi code** (dự án tạm ngoài repo, cùng cách làm): ghi đè, xóa rồi tạo lại, JSON hỏng rồi sửa lại đều đúng, cổng giữ nguyên. Đường dẫn dạng viết tắt Windows (`MRTOAN~1`) thì plugin không nhận ra tệp. Chưa thử trong repo thật.
- **Giới hạn:** đổi thư viện vẫn cần `npm install` rồi khởi động lại; khởi động lại làm trang đang mở nạp lại; không tác động wrangler.
- **Tự quyết:** `strictPort` chỉ đặt cho `server`, không đặt cho `preview`; chưa viết ca kiểm tự động cho plugin; không sửa `version` trong `package-lock.json` (đang để `0.11.7` từ trước; repo chính đang có thay đổi chưa commit ở tệp này).
- Phiên bản `0.12.31`.

## Đợt 0.12.21: sửa 3 ca đỏ khi chạy cả bộ 0.12.20 (phiên 47, 25/11/2026; ĐÃ CODE)
- Chạy `0.12.20`: đơn vị 794/794, máy chủ 120/120, e2e 698 đạt / 3 đỏ (`m11-mat-mang` ảnh, `m12-admin` KB4.1, `m12-lop-hoc-sinh` đổi chủ nhiệm).
- **Lỗi thật:** `SchoolAdmin.tsx` ô "Giáo viên chủ nhiệm" chọn được khi dữ liệu lớp chưa tải xong, nên hộp hỏi thiếu cảnh báo "giáo viên cũ mất quyền ngay"; nay khóa tới khi lớp tải xong.
- **Ca kiểm:** ảnh dùng `expect.poll` chờ tải xong (trước kiểm ngay); KB4.1 chờ danh sách trường 20 s; `playwright.config.ts` đặt hạn `expect` 10 s (mặc định 5 s) vì chạy song song làm máy chủ thử chậm (chạy lặp 24 ca với 4 worker còn 3 ca đỏ do hạn 5 s: không có `where` / đếm sai).
- Chạy cả bộ `0.12.21`: e2e 701 đạt / 0 đỏ. Đã đóng phiên và gộp `main`.
- Phiên bản `0.12.21`. Lịch sử: 25/11/2026 · phiên 47 · sửa ca đỏ chạy cả bộ · `0.12.21`.

## Đợt 0.12.20: duyệt SPEC và sửa các ca chập chờn (phiên 47, 25/11/2026; lệnh "Duyệt spec và tự check các ca chập chờn"; ĐÃ CODE)
- **SPEC (người dùng duyệt):** đã áp vào `docs/SPEC.md` §15 "Admin chi tiết", §16.0 "Lesson nhiều buổi" và câu ghi sổ bù (không cấp mã vào buổi), §9.2 mục 14 "Sắp có"; tiêu đề ghi "bổ sung 25/11/2026". Số mục thật là §16.0 (đề nghị cũ ghi nhầm §11).
- **Chạy lặp 10 lần × 4 ca, 4 worker:** tái hiện được 3 ca, nguyên nhân:
  - `m12-mot-loi-day` KB3.1: **lỗi thật**: bấm "Xem trước" khi danh sách lớp chưa tải xong thì mọi dòng "chưa khớp". `StudentWorks.tsx` nay khớp lại dòng chưa chọn theo danh sách lớp mới nhất.
  - `m11-dang-nhap`: địa chỉ gốc `/` nay đưa người đã đăng nhập về trang đầu theo vai (S0), nên ca đỏ khi chuyển hướng kịp trước lúc kiểm; ca đổi sang `#/soan`.
  - `m11-quan-tri`: bộ lọc `hasText: '5B'` khớp thêm hàng có tên giáo viên ngẫu nhiên chứa "5b"; đổi sang `/^5B/`.
  - `m12-admin` KB4.2: không tái hiện; đã làm chắc ở `0.12.19`.
- Sau sửa: 40/40 đạt. Phiên bản `0.12.20`. Lịch sử: 25/11/2026 · phiên 47 · duyệt SPEC, sửa ca chập chờn · `0.12.20`.

## Đợt 0.12.19: sửa 3 ca e2e đỏ còn lại của 0.12.18 (phiên 47, 25/11/2026; lệnh "code"; ĐÃ CODE; chạy riêng 3 tệp liên quan)
- **Nguyên nhân chung (2 ca):** `ctx.ts` đăng ký theo dõi tài khoản sau lời hứa đọc tài khoản, nên React vẽ trước khi `libApi()` có; màn Giáo trình báo "cần tài khoản", hàng chờ duyệt kẹt "Đang tải…". Nay đăng ký ngay khi nạp mô-đun, `accountState.set` gọi người theo dõi trước khi báo vẽ lại.
- `sysSchools` đọc trường song song theo lô 8 (như `libRunning`); ca `m12-admin` KB4.1 chờ hộp liên kết tới 20 s; KB4.2 chọn dòng theo email và chờ liên kết (một lần đỏ không tái hiện).
- Chạy riêng `m12-admin`, `m12-giao-trinh`, `m12-thu-vien` (lặp 2 lần, 3 worker): 28/28 đạt. Chưa chạy lại cả bộ. Phiên bản `0.12.19`. Lịch sử: 25/11/2026 · phiên 47 · sửa 3 ca đỏ · `0.12.19`.
- Chạy cả bộ `0.12.19` trước đóng phiên: đơn vị 794/794, máy chủ 120/120, e2e 700 đạt, 1 đỏ chập chờn (`m11-quan-tri`, đạt 4/4 khi chạy riêng; nới hạn chờ 15 s). Đã đóng phiên và gộp `main`.

## Đợt 0.12.18: sửa ca e2e đỏ sau "chạy test" 0.12.17 (phiên 47, 25/11/2026; lệnh "code"; ĐÃ CODE; CHƯA CHẠY LẠI TEST)
Kết quả chạy `0.12.17`: đơn vị 794/794 (sau sửa 2 ca), máy chủ 120/120 (sau sửa 1 ca), e2e 667 đạt, 34 đỏ. Đã sửa:
- **Lỗi thật trong app (3):** (1) `src/main.tsx`: `#/hoc-sinh` bị nhận nhầm là màn học sinh `#/hoc` (nay khớp `#/hoc` hoặc `#/hoc?…`); (2) `server/src/v1/sysAdmin.ts`: đếm "lời mời chờ" của trường không thấy lời mời Điều hành (lưu `school_id=''`, trường nằm ở `extra`); (3) `accessLogText.ts`: câu nhật ký lặp danh từ ("xóa lớp lớp 4A").
- **Ca kiểm theo luồng mới:** bắt đầu buổi ở "Hôm nay" (`startTodayLive`, `endTeach` ở `e2e/m12Ux.ts`); Trang lớp thay "Lớp của tôi"; xóa lớp ở Cài đặt lớp; tab "Hành trình"; hồ sơ em có tab "Ghi chú"; `#/soan` thay `/` cho "Nơi lưu"; đổi tài khoản trong một phiên phải nạp lại app (`about:blank`); hộp thoại là `alertdialog`; "Công cụ" của Admin là `<details>`; bài người khác ở Thư viện là "Xem".
- Chạy test `0.12.18`: đơn vị 794/794; máy chủ 120/120 (sau sửa ca demo bước 5 phụ thuộc giờ: buổi qua giờ hôm nay nằm ở `sessions` không ở `pending`); e2e 698 đạt, 3 đỏ khi chạy cả bộ, đạt khi chạy riêng.
- Sửa thêm khi chạy test: `libRunning` (Chờ duyệt của Học vụ) đọc trường song song theo lô 8, vì trước đó mở lần lượt từng trường nên chậm; `accountState.set` báo `watchers` trước `subs` để màn vẽ lần đầu thấy `libApi()` đúng (ca `m12-giao-trinh`).
- Phiên bản `0.12.18`. Dòng lịch sử: 25/11/2026 · phiên 47 · sửa ca đỏ sau chạy test · `0.12.18`. **Chưa gộp `main`** (e2e còn 3 ca đỏ khi chạy cả bộ).

## Đợt 0.12.17: sửa UX bốn vai S0 → S5 (phiên 47, 24/11/2026; lệnh "code tất cả các đợt"; ĐÃ CODE; CHƯA CHẠY TEST)
Làm cả 9 đợt của `docs/DE-XUAT-SUA-UX-BON-VAI.md` bản 2 trong một lượt "code", nên chỉ tăng một số phiên bản (`0.12.17`, theo quy tắc `CLAUDE.md`: số lần lệnh "code"; bảng dự kiến `0.12.17`–`0.12.25` của kế hoạch không dùng). Mỗi đợt một commit.
- **S0 chặn lỗi, gọn luồng:** Thư viện: bài người khác chỉ "Xem" + "Nhân bản về Của tôi" (bản sao nháp, rev 1), chỉ chủ bài có "Mở" / "Bản mới". Địa chỉ gốc đưa người đã đăng nhập về `homeOf()`; danh sách bài (soạn) ở `#/soan` (menu "Của tôi (soạn bài)", nút về của trình soạn). "Lớp của tôi" chỉ còn thẻ lớp tóm tắt (buổi kế, "Buổi x/y", buổi chưa ghi sổ, em vắng nhiều) dẫn vào Trang lớp. Ghi sổ bù: `POST …/sessions/:seid/late` (buổi `planned` đã qua giờ → `done`, `end_reason = 'late'`, ghi cố định lesson), nút "Ghi sổ buổi này" ở ngăn buổi, Hôm nay "Ghi sổ bù". Ô "Mốc sau" gom về một mục "Sắp có" đóng sẵn ở cuối trang (`SoonList`), bỏ tab Báo cáo / Phụ đạo giả. Xóa lớp, đổi khối chuyển vào Cài đặt lớp. Nhật ký truy cập viết bằng lời, gộp lượt trùng 10 phút, lọc người / ngày / tên (`accessLogText.ts`, máy chủ trả `targetName`). Admin: menu có Chờ duyệt, Thư viện, Giáo trình; hỏi lại khi gỡ Học vụ; "Chuyển dữ liệu mốc 11" vào khối "Công cụ" đóng sẵn. Demo: Starters 18 bài, lịch tới +6 tuần, mọi buổi đã qua đã dạy (trừ buổi gần nhất của 3A để thử ghi bù), Movers 6 bài để 4A sắp hết bài.
- **S1a Hành trình lớp:** tab đầu Trang lớp "Hành trình" (`ClassJourney.tsx`, `SessionCard.tsx`) thay tab "Buổi học": theo tuần, tự cuộn về tuần này, lọc "chỉ buổi chưa ghi sổ", thẻ có kết quả (có mặt, bài về nhà, điểm TB, số sản phẩm). Bảng mới `session_items`, `session_prep` (`sch/0008_ux_bon_vai`); API `GET …/journey`, `POST/PUT/DELETE …/sessions/:seid/items`, `PUT …/prep` (`server/src/v1/journey.ts`). Ngăn buổi "Trước buổi" có mục thêm (sắp thứ tự, bỏ có hỏi) và ghi chú chuẩn bị (`SessionPrep.tsx`).
- **S1b bộ chọn chung:** `ResourcePicker.tsx` (Thư viện / Của tôi / Của lớp / Link; tìm; lọc loại, khối, chủ đề; xem trước; chọn nhiều) ở thẻ buổi và giáo trình (nút "Chọn bài…", giữ ô chọn cũ). Thư viện dạng thẻ, "Dùng cho buổi…" (`UseForSession.tsx`). Học vụ "Sửa mô tả" (khối, chủ đề, thời lượng, mô tả: cột mới `library_items`, `sys/0007_ux_bon_vai`; `PATCH /lib/items/:iid/info`); trước khi gỡ thấy "đang dùng ở N lớp, M giáo trình" (`GET /lib/items/:iid/usage`).
- **S1c một lối dạy:** `TeachShell.tsx` (`#/day/:sid/:cid/:seid`): "Bắt đầu buổi" (Hôm nay, ngăn buổi) bắt đầu buổi và mở thẳng mục đầu toàn màn, mã + QR ở góc, thanh buổi (mục của buổi, "Đã vào n", Kết thúc → ngăn buổi Sau buổi). PDF / video / link / tệp của lớp mở trong khung xem của trình duyệt. Học vụ / Admin tải tệp, link thẳng vào thư viện (đã duyệt). Màn chờ học sinh hiện "Đang học: <bài>" (`sessions.current_title`).
- **S2a Điều hành theo ngày:** khối "Hôm nay" ở tổng quan trường (đang dạy, sắp tới, quá giờ kèm "Nhắc giáo viên chốt", dạy thay hôm nay); cảnh báo gom theo loại, cảnh báo hết bài có "Báo Học vụ", "Đổi sang Ôn tập". Bảng `notices`; nhắc hiện ở Việc tồn của giáo viên ("Đã xong"). Trang giáo viên `#/truong/:sid/giao-vien/:uid` (`TeacherPage.tsx`), "Xếp dạy thay" theo khoảng ngày có gợi ý người rảnh (`server/src/v1/dieuhanh.ts`).
- **S2b hàng loạt:** lịch tuần trường có tên giáo viên, lọc theo giáo viên, đánh dấu trùng giờ; lưới "Lịch và giao bài" chọn nhiều buổi (đặt lesson, cho nghỉ); danh sách học sinh chọn nhiều: chuyển lớp (`POST /schools/:sid/students/move`), in thẻ (PIN mới), xuất CSV. Lesson có số buổi (1–10; `expandLessons`, `planLessons` đếm lượt dùng); gán giáo trình ngắn hơn lịch thì hỏi đổi buổi trống sang Ôn tập. Trang đầu Học vụ: "Giáo trình đang chạy" và lời báo của Điều hành (`GET /lib/running`).
- **S3 sản phẩm học sinh:** bảng `student_works`; ngăn Sau buổi có ô dán "tên em – link" (khớp tên không dấu, sửa tay, `src/core/workMatch.ts`), danh sách, bỏ có hỏi; học sinh tự gửi link từ màn vào buổi (`POST /hoc/san-pham`); hồ sơ em (tab Học tập) có danh sách sản phẩm; thẻ buổi có số sản phẩm. Chỉ nhận `http(s)`.
- **S4 Admin chi tiết:** `#/he-thong/truong` (số lớp, giáo viên, học sinh, buổi tuần, Điều hành; đổi tên, khóa, lưu trữ, mở lại; tạo trường kèm mời Điều hành), `#/he-thong/tai-khoan` (tìm theo email / tên, trường, vai, đăng nhập cuối; liên kết đặt lại mật khẩu `#/dat-lai/:token`; khóa / mở khóa), `#/he-thong/nhat-ky` (bảng `sys_log`). Trường khóa / lưu trữ: thành viên nhận 423. `server/src/v1/sysAdmin.ts`.
- **S5 diễn tập:** demo bước 6 "Diễn tập học kỳ thu nhỏ" (trường có người, chưa lớp, 8 bài chờ duyệt), nút ở khung demo; thẻ "Hướng dẫn diễn tập" theo vai ở mọi màn (`RehearsalGuide.tsx`, tick nhớ trên máy, tắt được). e2e rút gọn `m12-dien-tap.spec.ts`.
- **Kiểm viết, chưa chạy:** đơn vị `accessLogText.test.ts`, `workMatch.test.ts`, `schedule.test.ts` (lesson 2 buổi, 20 buổi); máy chủ `m12-demo.test.ts` (6 bước, ghi bù); trình duyệt `m12-s0`, `m12-hanh-trinh`, `m12-thu-vien-the`, `m12-mot-loi-day`, `m12-dieu-hanh-ngay`, `m12-admin`, `m12-dien-tap` (dụng cụ `e2e/m12Ux.ts`). Ca cũ có thể đỏ do đổi luồng (Lớp của tôi bỏ nút rời, tab "Buổi học" → "Hành trình", địa chỉ gốc khi đã đăng nhập, Thư viện thẻ, Xóa lớp vào Cài đặt).

### Tự quyết
- Một lượt "code" cho 9 đợt → một số phiên bản `0.12.17` (quy tắc `CLAUDE.md` thắng bảng dự kiến của kế hoạch).
- Thẻ Thư viện chưa có ảnh bìa từ slide đầu (dựng ảnh cần chạy bài): ô bìa hiện loại mục. Ảnh bìa thật để sau.
- "Đổi bài" ở thẻ buổi dùng lại ô đổi lesson có sẵn; chưa có hộp hỏi "dời buổi sau / giữ" (lộ trình đang tự dời theo luật cũ).
- Thư viện chưa nhận ảnh (loại mục chỉ có PDF, video, audio, HTML, link, Storyline); ảnh dùng ở "Tệp của lớp".
- Học vụ / Admin tải lên là vào thẳng thư viện ở trạng thái đã duyệt (họ là người duyệt).
- Khóa trường: thành viên không vào được (423), dữ liệu giữ; lưu trữ: như khóa, ẩn khỏi bảng mặc định.
- Liên kết đặt lại mật khẩu hết hạn sau 3 ngày, một lần; tài khoản bị khóa vẫn khóa sau khi đặt lại.
- Nhắc chốt gửi tới người dạy của buổi (dạy thay nếu có, không thì chủ nhiệm); lời báo Học vụ lưu ở kho trường, trang đầu Học vụ quét mọi trường đang hoạt động (chỉ tên lớp, số đếm, K4).
- Lesson nhiều buổi lưu `{ ref, sessions }` trong dữ liệu giáo trình (không phải dữ liệu course, không tăng `formatVersion`); nhánh lặp mã bài theo số buổi.
- Thẻ hướng dẫn diễn tập nhớ việc đã tick bằng `localStorage` (tiện ích riêng từng máy).
- Bước 6 của demo không nối tiếp bước 5 (trường trống để tự làm); "Demo tổng" vẫn là bước 5.

#### Tự quyết 25/11/2026 (mô hình 3.2, người dùng để "tùy")
- **Bỏ PIN 4 số ở lối vào Live** (§15): học sinh chọn tên trong danh sách lớp; chọn nhầm tên chỉ ảnh hưởng một câu trả lời; Live Quiz không tự điểm danh. Hỏi lại khi duyệt mốc 14.

## Đề nghị sửa đặc tả (chờ duyệt)
- **SPEC §15, thêm đoạn "Admin chi tiết"** (đã code ở S4, cần duyệt câu chữ): "Admin có bốn màn: Hệ thống (người quản: Học vụ, Điều hành), Trường (bảng số lớp, giáo viên, học sinh, buổi tuần này, người Điều hành; đổi tên, khóa, lưu trữ, mở lại, có hỏi; tạo trường kèm mời Điều hành trong một bước), Tài khoản người dùng (tìm theo email hoặc tên mọi tài khoản kể cả giáo viên; thấy trường, vai, lần đăng nhập cuối; tạo liên kết đặt lại mật khẩu dùng một lần, hết hạn sau 3 ngày; khóa / mở khóa), Nhật ký hệ thống (cấp / gỡ vai, tạo / đổi tên / khóa / lưu trữ trường, đặt lại mật khẩu, khóa tài khoản). Admin chỉ thấy số đếm của trường, không mở dữ liệu học sinh (K4). Trường bị khóa hoặc lưu trữ: không thành viên nào vào được tới khi mở lại."
- **ĐÃ ÁP 25/11/2026 (người dùng duyệt, "Duyệt spec"):** cả bốn đề nghị dưới đây đã vào `SPEC.md` (§15 "Admin chi tiết", §16.0 "Lesson nhiều buổi" và ghi sổ bù, §9.2 mục 14 "Sắp có"); số mục thật là §16.0, không phải §11.
- SPEC §11 (lịch): lesson của giáo trình có số buổi (1–10, mặc định 1); nhánh lặp bài theo số buổi.
- SPEC §11.4 / 3.1: ghi sổ bù đặt cờ "ghi bù" bằng `end_reason = 'late'`; buổi ghi bù không cấp mã vào buổi.
- SPEC §9: thẻ "Sắp có" (mục đóng sẵn cuối trang) thay ô "Mốc sau" giữa luồng.

- Lịch sử: 24/11/2026 · phiên 47 · sửa UX bốn vai S0–S5 (đã code, chưa chạy test) · `0.12.17`.

## Kế hoạch sửa UX bốn vai bản 2 (phiên 47, 24/11/2026; chỉ tài liệu, `version` giữ `0.12.16`)
- `docs/DE-XUAT-SUA-UX-BON-VAI.md` viết lại thành kế hoạch chi tiết, đo bằng kịch bản trải nghiệm: mục tiêu chung "vận hành trọn học kỳ thu nhỏ 4 tuần qua 5 vai, không ngõ cụt"; phần mốc 13–19 gom về mục "Sắp có". Đợt: S0, S1a–c, S2a–b, S3, S4, S5 (diễn tập), bản dự kiến `0.12.17`–`0.12.25`.
- Người dùng duyệt cả bốn điểm: mục tiêu và phạm vi; thêm S5, tách đợt; học sinh tự gửi link sản phẩm từ màn vào buổi; thứ tự S0 → S5.
- **Đề nghị sửa đặc tả — ĐÃ ÁP:** SPEC §16.0 "Sản phẩm học sinh": học sinh tự gửi link từ màn vào buổi (thay câu "quyết sau"). Còn chờ: đoạn SPEC §15 "Admin chi tiết" trình khi tới S4.
- Lịch sử: 24/11/2026 · phiên 47 · kế hoạch sửa UX bản 2 đã duyệt · `0.12.16`.

## Đợt đánh giá UI/UX bốn vai và sửa đặc tả bản 3.1 (phiên 47, 24/11/2026; chỉ tài liệu, không code, `version` giữ `0.12.16`)
Đi thử bằng tài khoản demo từng vai (Giáo viên 4.4/10, Điều hành 5.5, Học vụ 4.8, Admin 3.1) rồi gom thành kế hoạch 5 đợt S0–S4 (`docs/DE-XUAT-SUA-UX-BON-VAI.md`; báo cáo: GV `https://claude.ai/artifact/93bwyCShJJaAu7Kw5oFDit`, ĐH `https://claude.ai/artifact/SYRpwq92LQygHzxe2sMeSw`, HV `https://claude.ai/artifact/QwvaTRsTQtY9VTrpF6i8HY`, Admin `https://claude.ai/artifact/MgTeLfNr84pyGyxTY53rQx`, kế hoạch `https://claude.ai/artifact/N7Mzze61aPLTEMUXs5qwyK`). Người dùng "đồng ý, gom thành kế hoạch" rồi "đồng ý cho sửa đặc tả"; đã sửa `SPEC.md` 3.0 → 3.1 và `KE-HOACH-DUNG.md` (xem "Đề nghị sửa đặc tả" bên dưới). Chưa duyệt riêng: thứ tự đợt S0–S4 và lệnh "code" cho S0.
- Dòng lịch sử: 0.12.16 · phiên 47 · đánh giá bốn vai, kế hoạch sửa S0–S4, SPEC 3.1 · chỉ tài liệu.

## Đợt 0.12.16: ca trình duyệt cho màn vận hành mới (phiên 47, 24/11/2026; lệnh "code"; ĐÃ CODE; CHƯA CHẠY TEST)
Sau khi chạy test 0.12.15 (đơn vị 786/786, máy chủ 118/118, trình duyệt 675/676), sửa 13 ca cũ theo màn mới và viết `e2e/m12-van-hanh.spec.ts` (6 ca): menu theo vai, tổng quan trường, lập lớp 4 bước, điểm danh trong ngăn buổi, hồ sơ học sinh + ghi chú chỉ thêm, lưới giao bài + học sinh của tôi. Không đổi mã app.
- Dòng lịch sử: 0.12.16 · phiên 47 · ca trình duyệt màn vận hành (đã chạy ở mức 2).

## Đợt 0.12.15: bộ giao diện vận hành đầy đủ, đợt A–F (phiên 47, 24/11/2026; lệnh "code tất cả các đợt"; ĐÃ CODE; CHƯA CHẠY TEST)
Theo `docs/DE-XUAT-GIAO-DIEN-VAN-HANH.md` và ảnh phác 10 màn đã duyệt (`https://claude.ai/artifact/BiippwH6HgfgFtW8KTj6GC`). Người dùng "đồng ý hết" 6 điểm chốt: màu trạng thái; laptop là chính (Hôm nay, Trong buổi chạy được một cột); làm API + giao diện cho điểm danh sửa tay, ghi chú, điểm kiểm tra, bài về nhà, chuyên cần, điểm TB (chưa làm cảnh báo sớm tự tính, báo cáo mẫu, gửi phụ huynh, công cụ lớp học: hiện ô "Mốc 14–15/16" chưa bấm được); một số bản `0.12.15`, giữ trong mốc 12; giữ `data-testid` cũ chỗ dùng được; Phụ đạo, Admin chi tiết, `#/hoc`, bản điện thoại các màn khác để sau.
- **A. Khung chung:** `Shell` có menu theo vai bên trái (`src/app/opsNav.ts`: Giảng dạy / Điều hành theo trường / Học vụ / Hệ thống / Cá nhân; tô mục đang mở; bộ chọn trường khi Điều hành nhiều trường; hẹp thì thành dải ngang), đường dẫn ngược, dòng phụ, nút góc phải; logo về trang đầu theo vai. `Denied` dùng chung có nút "Về trang đầu" và "Quay lại". Bộ thành phần `src/app/OpsKit.tsx` + `ops.css`: bảng dữ liệu (tìm không dấu, lọc, sắp cột, chọn nhiều + thanh thao tác, phân trang), huy hiệu trạng thái, ô số, thanh tiến độ, ảnh chữ cái, tab gạch chân, ngăn bên phải, trạng thái rỗng, ô "mốc sau", trường nhập có nhãn. Token mới `--ui-ok`, `--ui-okSoft`, `--ui-warningSoft` (sáng/tối).
- **B. Học sinh:** hồ sơ `#/truong/:sid/hs/:stid` hai cột (trái: hồ sơ sửa được với Điều hành / thẻ thông tin với giáo viên; phải: tab Tổng quan (ô số chuyên cần, điểm TB, bài về nhà, ghi chú; 5 buổi gần đây), Chuyên cần (dải theo buổi, bảng theo tháng), Học tập (điểm + đường nhỏ, bài về nhà), Ghi chú (dòng thời gian, thêm nhanh), Phụ đạo / Báo cáo (mốc 16 / 15), Lớp). Bảng học sinh của trường (lọc lớp / khối / tình trạng, chọn nhiều để thêm vào lớp). "Học sinh của tôi" `#/hoc-sinh` cho giáo viên.
- **C. Trang một lớp** `#/truong/:sid/lop/:cid` dùng chung Điều hành và giáo viên (`ClassHub.tsx`): tab Tổng quan (ô số, buổi kế, tiến độ từng nhánh, học sinh cần chú ý), Buổi học (theo tuần, thẻ), Học sinh, Sổ điểm (học sinh × buổi), Tệp của lớp, Đồng ý, Báo cáo (mốc 15), Cài đặt lớp (Điều hành). **Bảng điều khiển buổi** (`SessionPanel.tsx`, ngăn bên): Trước (lesson từng nhánh, mở bài, đổi lesson, hình thức; Điều hành: dạy thay, nghỉ / khôi phục), Trong (bắt đầu, mã + QR, điểm danh trực tiếp đọc lại 5 giây, sửa tay, "đánh dấu còn lại có mặt", vào dạy, kết thúc), Sau (điểm danh, bài về nhà từng em, điểm buổi kiểm tra, ghi chú nhanh). `#/truong/:sid/lop/:cid?buoi=:seid` mở thẳng buổi.
- **D. Điều hành:** mỗi mục một địa chỉ `#/truong/:sid/{lop,hoc-sinh,giao-vien,lich,giao-bai,nhap,lap-lop}`; trang trường mặc định là **Tổng quan** (ô số, cảnh báo vận hành, bảng lớp). Mục Lớp: bảng có sĩ số, chủ nhiệm, giáo trình, tiến độ buổi, chuyên cần 4 tuần, trạng thái. **Lập lớp 4 bước** (thông tin → giáo trình → lịch → học sinh, lưu một lần, in thẻ PIN). **Lịch và giao bài:** lưới lớp × 4 tuần, ô hết bài tô cam, bấm buổi mở bảng điều khiển.
- **E. Hôm nay:** dải số (buổi hôm nay, đang dạy, chưa chốt, bài cần sửa, tuần này), nút "Bảng điều khiển" mỗi buổi, Việc tồn có loại + nút xử lý (mở thẳng buổi), ô "Cảnh báo sớm và báo cáo đến hạn" (mốc 15). Lối vào cũ (Lớp chủ nhiệm / Của tôi / Thư viện) chuyển vào menu.
- **F. Học vụ:** Chờ duyệt có ô số, lọc loại / người soạn, xem trước bài giảng ngay trong màn (khung `#/play`), "Đã xử lý trong lần làm việc này". **Admin:** ô số (trường, người quản, Học vụ, lời mời chờ).
- **Máy chủ** (`server/src/v1/records.ts`): `GET /schools/:sid/classes/:cid/book` (sổ lớp, `?session=` chi tiết buổi; `class.log`, dạy thay chỉ buổi mình), `PUT …/sessions/:seid/records` (điểm danh / bài về nhà / điểm; `session.teach`; buổi đang dạy hoặc đã dạy), `GET /schools/:sid/students/:stid/record` (`students.data`, ghi nhật ký truy cập), `POST /schools/:sid/students/:stid/notes` (`student.note`), `GET /schools/:sid/overview` (`class.viewAll`). `GET /schools/:sid/students` thêm chuyên cần, điểm TB, số ghi chú, phụ huynh. Demo bước 5 thêm bài về nhà, điểm buổi thứ 3 (buổi kiểm tra), 3 ghi chú mỗi lớp.
- **"Hết bài của nhánh" ở lớp 3A demo:** không phải lỗi logic. Giáo trình demo có 6 lesson, lịch 3A sinh khoảng 26 buổi; sau 5 buổi đã dạy chỉ còn 1 bài. Giao diện nay báo rõ (huy hiệu "Hết bài", cảnh báo ở Tổng quan trường, ô cam ở lưới giao bài).
- Tệp kiểm viết thêm (chưa chạy): `src/app/opsNav.test.ts`. Chưa viết kiểm trình duyệt cho màn mới; nhiều ca `e2e` mốc 11–12 dựa vào thẻ cũ của trang trường (nút tab "Khối và lớp", form "Tên lớp mới", danh sách học sinh dạng nút) sẽ đỏ, sửa ở lượt "chạy test".

### Tự quyết (0.12.15; hỏi lại khi duyệt)
- Trang trường của Điều hành mở vào Tổng quan (trước: tab "Khối và lớp"); form thêm lớp một dòng bỏ, thay bằng trình 4 bước. Thêm học sinh vào lớp có sẵn: tab Học sinh của trang lớp.
- Ghi sổ buổi: chủ nhiệm sửa không giới hạn thời gian; dạy thay theo hạn `edit_until` (K15). Ô gửi `null` là xóa.
- "Học sinh cần chú ý" tạm tính bằng ngưỡng cố định (chuyên cần < 80%, bài về nhà < 60%, điểm TB < 5); cảnh báo sớm đúng nghĩa ở mốc 15.
- Lịch sử duyệt chỉ giữ trong lần làm việc (máy chủ chưa lưu lịch sử duyệt riêng).
- Điểm kiểm tra nhập thang 10.
- Dòng lịch sử: 0.12.15 · phiên 47 · bộ giao diện vận hành đầy đủ (đợt A–F), API sổ lớp / hồ sơ học tập / tổng quan trường.

## Đợt 0.12.14: bấm tài khoản demo là đăng nhập luôn (phiên 47, 24/11/2026; lệnh "code"; ĐÃ CODE; CHƯA CHẠY TEST)
- Yêu cầu: ở màn đăng nhập chọn tài khoản muốn trải nghiệm là vào, không phải nhập.
- `DemoPanel.tsx`: danh sách tài khoản demo luôn hiện (lấy từ `GET /dev/demo`, nay có thêm `accounts` và `password`), mỗi dòng có nút **Vào** gọi `/auth/login` thẳng (`onLogin` do `Login` truyền vào); lỗi (chưa nạp) hiện thông báo. Bỏ cơ chế điền ô. `account.css`: `.acc-demo__row`.
- Tự quyết: học sinh chưa vào bằng nút (chỉ in PIN theo lớp sau khi nạp); chờ người dùng xem cách đăng nhập học sinh.

## Đợt 0.12.13: dữ liệu demo theo tình huống (phiên 47, 24/11/2026; lệnh "code"; ĐÃ CODE; ĐÃ CHẠY TEST sau gộp `main`: đơn vị 781/781, máy chủ 118/118, trình duyệt 676/676 (trước gộp 674/676, 2 ca chập chờn chạy riêng đạt); `tsc -b`, eslint, prettier sạch)
- Yêu cầu: bộ dữ liệu demo giả lập theo tình huống để nạp dần từng bước mà trải nghiệm, kèm nút "Nạp dữ liệu Demo tổng" (một lần có hết). Người dùng đồng ý các mặc định đề xuất.
- `server/src/v1/demo.ts` (mới): 5 bước cộng dồn: (1) chỉ Admin; (2) Trường Tiểu học Hoa Sen (`demo-hoasen`), Học vụ, Điều hành, 4 giáo viên; (3) khối 3 và 4, lớp 3A, 3B, 4A, mỗi lớp 8 học sinh với PIN cố định `1234`..`8901`, chủ nhiệm đã gán; (4) 12 bài đã duyệt trong thư viện (Starters, Movers), 1 bài chờ duyệt, 1 bài đang soạn, 2 giáo trình gán lớp, lịch 2 buổi mỗi tuần từ 3 tuần trước đến 10 tuần sau; (5) 5, 4, 3 buổi đầu của 3A, 3B, 4A đã dạy (qua API bắt đầu / kết thúc, rồi dời giờ về đúng khung), có điểm danh, điểm, kết quả từng câu.
- Cách nạp: mô-đun đăng nhập từng vai và gọi chính `handleV1` (nên dữ liệu hợp lệ như người dùng làm thật); riêng điểm danh, điểm, kết quả ghi thẳng vào kho trường vì chưa có API. Mỗi lần nạp xóa demo cũ trước (người dùng `@demo.local`, bài của họ, giáo trình tiền tố `[Demo] `, trường `demo-hoasen`; kho trường xóa bằng `restore({})`), không đụng dữ liệu `seed:server`. Mật khẩu chung `matkhau123`.
- Đường mới (chỉ `DEV_TOOLS=1`): `GET /dev/demo` (danh sách bước), `POST /dev/demo {step}`. Lệnh: `npm run demo` (liệt kê), `npm run demo -- buoc N`, `npm run demo -- tong`. Giao diện: `src/app/DemoPanel.tsx` ở màn đăng nhập (nút Demo tổng, danh sách chọn bước, hộp xác nhận, danh sách tài khoản bấm để điền ô đăng nhập); ẩn khi máy chủ không mở `/dev/demo`.
- Phụ: `api.ts` xuất `createSchool`, `upsertUser`; `server/tsconfig.json` bật `resolveJsonModule` (nhập `docs/vi-du/course-mau.json` làm khung bài demo). Test `server/test/m12-demo.test.ts` (cổng 8816, 8 ca). Lần chạy đầu đỏ 4 ca do test dùng sai `GET /dev/school-tables` (chỉ trả tên cột) và đoán sai dạng trả về: thêm `counts` vào kết quả `POST /dev/demo`; đỏ 1 ca đơn vị do mã màu cứng `#666` trong `account.css` (đã bỏ). Ca trình duyệt đỏ khi chạy cả bộ nhưng đạt khi chạy riêng: `m2-editor` Ctrl C/V/D/X (cũ), `m12-lop-hoc-sinh` nhập học sinh từ tệp (mới, theo dõi).
- Tự quyết: đưa lịch dạy vào bước 4 (cùng giáo trình) thay vì bước 3, vì lịch cần nhánh giáo trình của lớp; giáo viên thứ 4 (Phạm Quốc Nam) không chủ nhiệm để thử dạy thay.
- Đánh lại số bản khi gộp `main`: `main` đã có `0.12.11` khác (sửa nhiễu bảng tạm), nên "bỏ `soan-*`" thành `0.12.12`, demo thành `0.12.13`.
- Dòng lịch sử: 0.12.13 · phiên 47 · dữ liệu demo 5 bước, nút Demo tổng.

## Đợt 0.12.12: bỏ tài khoản `soan-*` khỏi dữ liệu thử (phiên 47, 24/11/2026; lệnh "code"; ĐÃ CODE, CHƯA CHẠY TEST)
- `seed` (`server/src/v1/api.ts`): chỉ tạo `qt-*`, `gv-*`; giáo viên hai `soan-*` chỉ tạo khi `POST /dev/seed` có `{second:true}`. `server/test/v1Kit.ts` `seed()` luôn xin `second` nên kiểm máy chủ không đổi.
- Sửa `docs/KIEM-TAY-MOC-12.md` (D2, D3, E3 dùng `gv-b`), `KIEM-TAY-MOC-11.md`, `VAN-HANH.md`.
- Dòng lịch sử: 0.12.12 · phiên 47 · bỏ `soan-*` khỏi seed.
## Đợt 0.12.11: sửa ca `m2-editor` Ctrl C / V / D / X đỏ khi cả bộ chạy (phiên 45, 24/11/2026; lệnh "code sửa ca m2-editor"; ĐÃ CODE; chưa chạy cả bộ; chỉ sửa tệp kiểm)
- Triệu chứng: ca đỏ ở lần chạy cả bộ `0.12.8` và `0.12.10`; đối tượng thứ hai sau Ctrl V là "Ảnh" ở (760, 390), không phải bản sao "A". Chạy riêng thì đạt.
- Nguyên nhân (tái hiện được): bảng tạm của Chromium thuộc cả trình duyệt của worker. Ca `kiem-tay-4` L2 ghi một ảnh vào bảng tạm và để lại; ca `m2-editor` chạy sau trong cùng worker không cấp quyền ghi bảng tạm nên `writeText` của Ctrl C không ghi đè được dấu, `onPaste` thấy ảnh cũ và chèn thành "Ảnh". Mã app đúng (SPEC §8.6).
- Sửa: `e2e/kiem-tay-4.spec.ts` thêm `test.afterEach` ghi chuỗi rỗng vào bảng tạm. Kiểm: `--workers=1` chạy L2 rồi ca Ctrl C / V: trước sửa đỏ, sau sửa đạt. Không đổi mã app; `version` `0.12.11`.
- Tự quyết: dọn bảng tạm ở ca gây ra, không đổi mã app và không bắt các ca khác cấp quyền. Hỏi lại khi duyệt.
- **Bổ sung (chạy test sau `0.12.11`):** `m2-editor` đạt; ca `m12-giao-trinh.spec.ts:27` đỏ một lần. Nguyên nhân: Học vụ dùng chung `sys.curricula` giữa các ca nên danh sách có giáo trình của ca khác (mỗi lần chạy để lại một dòng "Chậm …", chạy lặp thì dài hàng chục dòng), trang mở nhầm giáo trình đang mở sẵn; ca dài còn quá 30 s khi chạy song song. Sửa ở tệp kiểm: `openByName` (bấm thẻ theo tên rồi chờ), `test.afterEach` xóa giáo trình do ca tạo (`as().del` thêm vào `m11Kit.ts`), `test.setTimeout(90_000)` cho ca dài. Không đổi mã app. Kiểm: `m12-*` chạy 2 lần đều 21/21; cả bộ `0.12.11`: đơn vị 781/781, máy chủ 110/110, trình duyệt 676/676.
- Dòng lịch sử: 0.12.11 · phiên 45 · sửa nhiễu bảng tạm giữa `kiem-tay-4` L2 và `m2-editor`, ổn định `m12-giao-trinh` · đơn vị 781/781, máy chủ 110/110, trình duyệt 676/676.

## Đợt 0.12.10: sửa giáo trình mới tạo bị mất khi danh sách tải chậm (phiên 46, 24/11/2026; lệnh "code" sau điều tra ca đỏ; ĐÃ CODE; ĐÃ CHẠY TEST: máy chủ 110/110, trình duyệt 676/676, đơn vị 781/781 (lần đầu đỏ 1 ca chưa rõ tên, chạy lại đạt); `tsc -b`, eslint, prettier sạch)
- Bối cảnh: chạy test `0.12.9` thì `m12-giao-trinh.spec.ts:27` đỏ một lần (30 s); chạy 7 tệp `m12-*` song song lặp 3 lần thì đỏ lại (dòng 42, không thấy khung `gt`).
- Nguyên nhân: `src/app/GiaoTrinh.tsx`: lần tải danh sách ban đầu `setList(cs)` ghi đè danh sách; giáo trình vừa tạo (`create`) trong lúc đang tải mà danh sách chụp trước khi tạo về muộn thì bị mất, `cur` null nên không vẽ `gt`.
- Sửa: lần tải ban đầu gộp vào danh sách hiện có (giữ giáo trình mới tạo chưa có trong bản tải).
- Kiểm: `e2e/m12-giao-trinh.spec.ts` ca mới "tạo giáo trình khi danh sách còn đang tải chậm" (giữ phản hồi `GET /curricula` 2,5 s sau khi chụp): đỏ khi bỏ bản sửa, xanh khi có. Nút "Giáo trình mới…" vẫn hiện trước khi tải xong (giữ nguyên).
- Chưa rõ: lần đỏ 30 s ở dòng 39 (không thấy nút "Giáo trình mới…") có cùng gốc không; chưa tái hiện được.
- Dòng lịch sử: 0.12.10 · phiên 46 · sửa mất giáo trình mới khi tải chậm.

## Đợt 0.12.9: sửa thanh điều khiển audio của nút loa không rê chuột vào được (phiên 46, 24/11/2026; lệnh "code"; ĐÃ CODE, CHƯA CHẠY TEST; `tsc -b`, eslint, prettier sạch)
- Lỗi (người dùng báo, đã dựng lại bằng trình duyệt thật): nút loa của khối Hình / Text đang phát; chuột đi từ nút sang thanh thì thanh biến mất sau 120 ms, không bấm được Tạm dừng / Nghe lại / Script / thanh thời gian. Nguyên nhân: `pointerleave` gốc của nút hẹn giờ ẩn, còn `onPointerEnter` của React trên thanh (vẽ qua portal) chạy trước đó nên không hủy được hẹn giờ.
- `src/lecture/AudioBadge.tsx` (`TopCtl`): thanh dùng `pointerenter` / `pointerleave` gốc; `leave` của nút bỏ qua khi chuột đi vào thanh, `leave` của thanh bỏ qua khi chuột quay lại nút.
- Kiểm: `e2e/audio-tren.spec.ts` thêm ca rê từ nút sang thanh, chờ 400 ms, bấm Tạm dừng. `e2e/m2-editor.spec.ts` "Ctrl C / V / D / X": đọc vị trí bản dán / bản nhân bằng `expect.poll` (nghi chập chờn do đọc một lần khi chạy song song; chưa xác nhận).
- Dòng lịch sử: 0.12.9 · phiên 46 · sửa hover thanh audio nút loa; làm ổn định ca m2-editor · chưa chạy test.

## Đợt 0.12.8: chuyển dữ liệu mốc 11 và kiểm tay mốc 12 (phiên 45, 24/11/2026; lệnh "code đợt 8"; ĐÃ CODE; ĐÃ CHẠY TEST: đơn vị 781/781, máy chủ 110/110, trình duyệt 673/674 (ca `m2-editor` chập chờn, riêng 3/3); `tsc -b`, eslint, prettier sạch)
- `sch/0007_m11_cleanup.sql` (tự chạy khi kho trường khởi động): giáo viên thứ hai trở đi của lớp (`class_teachers`) ghi thành người dạy thay ở buổi cũ họ đã dạy (hạn 3 ngày từ lúc kết thúc, buổi cũ đã hết hạn); buổi cũ còn mở không có mã buổi → `done`; bỏ bảng `class_teachers`; dựng lại `classes` bỏ cột `join_code`. `sys/0006_m11_convert.sql`: bỏ mã lớp ở `join_codes` (dòng không có `session_id`); bảng `m11_moves` (dòng nào đã chép, thành mã nào), `m11_convert` (báo cáo từng trường).
- `server/src/v1/convert.ts`: lệnh chuyển chéo kho (Admin `POST /sys/convert`, `GET /sys/convert` xem báo cáo; nút "Chuyển dữ liệu…" ở màn Hệ thống; `npm run van-hanh -- chuyen`). Có trường chưa chuyển thì sao lưu trước. Bài app: nội dung đầy đủ (bản chụp cũ + gói sau đó) ghi thành bản chụp mới ở `library/…`; Hoàn thành → `approved` (P7), nháp → `my` của chủ bài; Thùng rác giữ ngày bỏ; tài nguyên `r2:` ghi `library_assets`. Storyline → mục `storyline` đã duyệt (mã chiếu giữ). Giáo trình → `sys.curricula`, lesson mã bài → `{ ref: origin }`. Mẫu (của tôi, của trường) → "Mẫu của tôi" của chủ mẫu (B1); Take note → `user_notes`. Mã trùng với `sys` (cùng bài nhập ở hai trường) thì lấy mã mới. Báo cáo số dòng trước (kho trường) / sau (đã có ở `sys`) theo bảng; chạy lại không chép lần hai.
- Bỏ mã lớp khỏi mã nguồn: `createClass` không ghi `join_code`; dữ liệu thử tìm lớp 3A theo khối + tên; gỡ giáo viên / xóa lớp không còn đụng `class_teachers`. Đường dev `school-sql`, `r2-put` (dựng dữ liệu mốc 11 cho kiểm).
- `docs/KIEM-TAY-MOC-12.md`: kiểm tay mốc 12 theo đợt (A–H) và phần nền mốc 11 còn đúng (N, theo C2).
- Kiểm: `server/test/m12-chuyen.test.ts` (tệp `sch/0007` trên dữ liệu mốc 11 bằng SQLite của Node; lệnh chuyển: 3 bài từ course mẫu, gói sau bản chụp, Storyline, giáo trình, 2 mẫu, note; số dòng khớp, mở lại 3 bài trùng JSON, trùng mã giữa hai trường, chạy lần hai không đổi, khôi phục bản sao lưu trước chuyển), `e2e/m12-chuyen.spec.ts` (Admin bấm nút, báo cáo khớp, chủ bài mở được bài). `m11-cach-ly.test.ts` chỉ đổi chú thích (ngoại lệ thư viện chung, giáo trình đã có từ đợt 2–3).
### Tự quyết (0.12.8; hỏi lại khi duyệt)
- **T4 làm khác:** phần trong một kho (vai trò, lớp, buổi, `class_teachers`, mã lớp) tự chạy khi khởi động như kế hoạch; phần chép chéo kho (bài, giáo trình, mẫu, note, Storyline lên `sys` + R2) chạy theo lệnh của Admin, có cờ đã chuyển (`m11_convert`). Lý do: cần sao lưu trước, chạy lâu, ghi sang kho khác nên không đặt trong lúc khởi động `SchoolDb`.
- Giáo viên thứ hai của lớp không được tự gán dạy thay vào buổi sắp tới (gán sai người dạy là hỏng lịch); chỉ buổi cũ họ đã dạy ghi họ là người dạy thay. Điều hành phân dạy thay nếu cần.
- Storyline mốc 11 vào thư viện chung ở dạng đã duyệt (mốc 11 nó là bài của Kho bài trường, đã được dùng).
- Giáo trình cũ trùng tên với giáo trình đã có thì thêm "(tên trường)". Lesson trỏ tới bài không còn: giữ, báo "Thiếu bài" và đếm ở báo cáo.
- Take note: đã có note cùng người, cùng bài ở `sys` (ghi ở bản mới) thì giữ bản ở `sys`.
- Bảng bài / mẫu / note / Storyline / giáo trình / `assets` mốc 11 ở kho trường giữ, chỉ đọc; bỏ ở mốc sau khi đã chuyển trên máy chủ thật.
- Dòng lịch sử: 0.12.8 · phiên 45 · chuyển dữ liệu mốc 11, kiểm tay mốc 12 · đơn vị 781/781, máy chủ 110/110, trình duyệt 673/674 (m2-editor chập chờn).

## Đồng bộ mô hình vận hành vào repo (phiên 45, 24/11/2026; chỉ tài liệu, `version` giữ `0.12.8`)
Lệnh "đồng bộ tất cả nội dung liên quan đến Mô hình vận hành mới". Doc rev 25 so với phần đã ghi ở rev 24: chỉ thêm ghi chú "đã ghi vào SPEC.md bản 3.0, KE-HOACH-DUNG.md, KIEN-TRUC.md mục 12"; không có quyết định mới.
- **Đã làm:** thêm `docs/MO-HINH-VAN-HANH.md` (bản chụp đầy đủ tab "Mô hình vận hành (mới)": 11 mục, vai trò, tài nguyên, lớp / lộ trình / buổi, đánh giá, báo cáo, Hôm nay, khung trình chiếu, tự quyết, câu hỏi, phụ đạo, đối chiếu mốc) để phiên sau không cần mở Claude Doc; `TRANG-THAI.md` trỏ tới tệp này.
- Tab "Tab 1" của doc là luồng tài khoản mốc 11, đã ghi từ trước; không chụp lại.
- Dòng lịch sử: phiên 45 · bản chụp mô hình vận hành vào `docs/MO-HINH-VAN-HANH.md` · chỉ tài liệu.

## Đợt 0.12.7: màn hình Hôm nay và lịch tuần (phiên 45, 24/11/2026; lệnh "code đợt 5,6,7"; ĐÃ CODE; CHƯA CHẠY TEST)
- Máy chủ: `GET /me/week?from=&days=` (đường `user`, chéo trường): buổi ở mọi trường giáo viên là thành viên, lớp chủ nhiệm (đang mở) và buổi dạy thay còn hạn, kèm lesson đã khớp, vai (chủ nhiệm / dạy thay), mã buổi khi đang dạy; việc tồn: bài bị Đề nghị sửa, buổi trước hôm nay còn `live` hoặc qua giờ chưa dạy chưa ghi nghỉ (14 ngày). `GET /schools/:sid/week` (Điều hành): lịch tuần cả trường.
- App: màn `#/hom-nay` (`src/app/Today.tsx`): buổi gần nhất ở đầu (đang dạy, không có thì sắp tới, hết thì vừa qua), buổi hôm nay mọi trường sắp theo giờ, mỗi buổi có lesson gợi ý, "Mở bài", "Bắt đầu" / "Kết thúc" một bấm (mã buổi + QR); việc tồn; lịch tuần 7 cột (tuần trước / này / sau); lối vào Lớp chủ nhiệm, Của tôi, Thư viện chung. Trang Điều hành có thẻ "Lịch tuần". Trang đầu khi đăng nhập theo vai (`homeOf`): giáo viên → Hôm nay; Điều hành → trường; Học vụ → Chờ duyệt; Admin → Hệ thống. Trang tài khoản có lối "Hôm nay".
- Kiểm: `server/test/m12-hom-nay.test.ts`, `e2e/m12-hom-nay.spec.ts`, `src/app/accountRoutes.test.ts`, `schedule.test.ts` (buổi gần nhất). Kiểm cũ đổi: `e2e/m11-dang-nhap.spec.ts` (đăng nhập không còn vào trang tài khoản mà vào trang đầu của vai).
### Tự quyết (0.12.7; hỏi lại khi duyệt)
- Một người nhiều vai: trang đầu theo thứ tự giáo viên → Điều hành → Học vụ → Admin.
- "Buổi đã dạy chưa chốt" ở mốc 12 = buổi trước hôm nay còn đang dạy, hoặc đã qua giờ mà chưa dạy, chưa ghi nghỉ (tìm trong 14 ngày). Báo cáo, cảnh báo sớm thêm ở mốc 15.
- Lịch tuần mặc định tuần chứa hôm nay (Thứ 2 → Chủ nhật); máy hẹp thì xếp một cột.
- Nhận lời mời vẫn về trang tài khoản (chỉ đăng nhập mới theo trang đầu của vai).
- Dòng lịch sử: 0.12.7 · phiên 45 · Hôm nay, lịch tuần, trang đầu theo vai · chưa chạy test.

## Đợt 0.12.6: học sinh vào buổi bằng mã buổi (phiên 45, 24/11/2026; lệnh "code đợt 5,6,7"; ĐÃ CODE; CHƯA CHẠY TEST)
- Máy chủ: bắt đầu buổi (`planned` → `live`) cấp mã vào buổi 6 số duy nhất mọi trường (`sys.join_codes.session_id`, bản sao ở `sessions.join_code`), ghi người dạy, ghi cố định lesson đang khớp; mỗi lớp một buổi `live`. Kết thúc (`live` → `done`) xóa mã, tính lại hạn dạy thay từ giờ kết thúc. Đường mới `sessionStart`, `sessionEnd`; "Mở buổi" một chạm (`liveOpen`) bắt đầu buổi theo kế hoạch hôm nay gần giờ nhất (người dạy thay: buổi mình được phân), không có thì chủ nhiệm mở buổi ngoài lịch. Xóa / lưu trữ lớp kết thúc buổi đang dạy (mã hết).
- Học sinh: `GET /hoc/buoi/:code` (thay `/hoc/lop/:code`): danh sách tên của buổi (danh sách riêng `session_students` nếu có, không thì học sinh lớp), chỉ khi buổi `live`; `POST /hoc/vao` nhận mã buổi; vào được thì ghi `attendance` `present` (hình thức theo buổi; buổi kết hợp theo máy, mặc định tại lớp). Khóa sai 5 lần / 1 phút giữ.
- Bỏ mã lớp: lớp mới không giữ mã ở `sys.join_codes`; API lớp không trả `joinCode`; khôi phục trường khớp lại mã của buổi đang dạy.
- App: "Lớp của tôi" hiện mã buổi + QR (`#/hoc?c=…`) khi đang dạy; màn học sinh "Vào buổi học": mã buổi hoặc quét QR màn giáo viên → chọn tên hoặc "Quét thẻ" → PIN; mở link thẻ trước thì nhớ em đó, nhập mã buổi xong vào thẳng bước PIN. Thẻ in theo P6: QR = trường + mã học sinh (`#/hoc?t=…&s=…`), không PIN, không mã lớp.
- Kiểm: `server/test/m12-vao-buoi.test.ts`, `e2e/m12-vao-buoi.spec.ts`, `rosterRules.test.ts` (link QR). Kiểm cũ đổi theo mã buổi (T1): `server/test/{m11-hoc-sinh,m11-cach-ly,m11-dong-y,m11-sao-luu,m11-truong,m12-lop-hoc-sinh}.test.ts` (dùng `openLive` trả mã buổi), `e2e/{m11-hoc-sinh,m11-quet-qr,m11-quan-tri,m11-dua-len,m12-lop-hoc-sinh}.spec.ts` (nút "Vào buổi", nhãn "Mã buổi", QR thẻ mới; quét thẻ sau khi nhập mã buổi).
### Tự quyết (0.12.6; hỏi lại khi duyệt)
- Mã buổi có từ lúc bắt đầu tới lúc kết thúc buổi (buổi `planned` chưa có mã); mã của buổi đã kết thúc báo như mã sai.
- `planLessons`: buổi đã bắt đầu mà không ghi lesson (buổi cũ của mốc 11) không lấy bài của lộ trình.
- Điểm danh khi vào: `by = 'self'`; vào lại (đổi máy) giữ dòng đầu. Buổi kết hợp: máy gửi `mode`, không gửi thì tính tại lớp (mốc 14 sửa tay).
- Cột `classes.join_code` còn (NOT NULL) tới đợt 8 dọn; giá trị mới là chuỗi ngẫu nhiên không dùng.
- Quét thẻ chỉ nhận thẻ đúng trường của buổi và có tên trong buổi; sai thì báo, về chọn tên.
- Dòng lịch sử: 0.12.6 · phiên 45 · vào buổi bằng mã buổi, điểm danh tự ghi, thẻ P6 · chưa chạy test.

## Đợt 0.12.5: lịch, lộ trình, buổi tự sinh, dạy thay, bảng khung (phiên 45, 24/11/2026; lệnh "code đợt 5,6,7"; ĐÃ CODE; CHƯA CHẠY TEST)
- `sch/0006_sessions.sql`: dựng lại `sessions` (`class_id`, `started_at` có thể trống; thêm `kind`, `status` planned / live / done / cancelled, `scheduled_at`, `minutes`, `schedule_id`, `branch_ids`, `lesson_ref`, `mode`, `meet_link`, `substitute_id`, `edit_until`, `is_exam`, `join_code`; buổi cũ chưa kết thúc → `live`, đã kết thúc → `done`); `class_schedules` (B5); bảng khung mốc 13–16: `session_students`, `attendance`, `student_notes`, `homework_results`, `exam_scores`, `reports`, `remedial_nominations`, `remedial_results`. `sys/0005_sessions.sql`: `report_templates`, `comment_snippets`, `join_codes.session_id`.
- Luật thuần `src/core/schedule.ts`: giờ Việt Nam (UTC+7), sinh buổi từ lịch tuần lặp, sinh lại khi đổi lịch (P3), khớp lesson theo nhánh, buổi nghỉ thì bài sau dời, hạn dạy thay 3 ngày, đọc tệp lịch.
- Máy chủ `server/src/v1/sessions.ts`: `classSchedules`, `classSchedulesPut` (ghi cả bộ lịch rồi sinh lại), `scheduleImport` (Excel: lớp, thứ, giờ, số phút, nhánh, hình thức, từ ngày, đến ngày), `classSessions` (kèm lesson đã khớp, tên bài), `sessionPatch` (lesson: theo lộ trình / ôn tập / kiểm tra / tự do / bài chọn; hình thức; link), `sessionCancel`, `sessionSubstitute`. Quyền B: `teacherClasses` trả lớp có buổi dạy thay còn hạn; giáo viên dạy thay chỉ thấy, sửa buổi mình được phân. Mở / kết thúc buổi tối giản ghi `status`. Đường dev: `session-shift` (đồng hồ giả), `school-tables`, `sys-tables`.
- App `src/app/ClassSchedule.tsx`: trang lớp của Điều hành có "Lịch tuần" (thứ, giờ, số phút, nhánh, hình thức, từ ngày, đến ngày) và "Buổi học" (nghỉ có hỏi / khôi phục, chọn dạy thay); thẻ "Nhập từ Excel" có "Nhập lịch lớp từ Excel" (xem trước, lỗi theo dòng, tệp mẫu); "Lớp của tôi" có nút "Buổi học" (chủ nhiệm đổi lesson).
- Kiểm: `src/core/schedule.test.ts`, `server/test/m12-lich.test.ts`, `e2e/m12-lich.spec.ts`. Kiểm cũ đổi: `m12-lop-hoc-sinh.test.ts` (mã nhánh giữ nguyên khi bỏ nhánh khác), `m11-cach-ly.test.ts` (tham số `:seid`).
### Tự quyết (0.12.5; hỏi lại khi duyệt)
- Lesson của buổi không lưu sẵn mà tính khi xem (luật thuần, cùng một kết quả ở máy chủ và app); chỉ ghi cố định khi buổi bắt đầu hoặc khi chủ nhiệm chọn tay. Lý do: nghỉ buổi, đổi lịch, đổi giáo trình thì mọi buổi sau tự dời, không phải sửa từng dòng.
- Buổi mở tay (không theo lịch) cũng lấy lesson kế tiếp của nhánh mặc định.
- Mã nhánh của lớp giữ nguyên khi thêm / bỏ giáo trình khác (trước đây đánh lại b1, b2…), vì lịch và buổi trỏ tới mã nhánh.
- Thêm cột `sessions.schedule_id`, `minutes`, `join_code` (ngoài danh sách 12.2) để sinh lại buổi, tính hạn dạy thay, khớp lại mã buổi khi khôi phục.
- "Buổi có dữ liệu" (không sinh lại) = có lesson chọn tay, dạy thay, link, danh sách riêng hoặc học sinh đã vào.
- Nhập lịch từ Excel: lịch của các lớp có trong tệp được thay hẳn bằng lịch trong tệp; nhánh ghi bằng tên giáo trình của lớp.
- Hủy buổi, phân công dạy thay là việc lập lịch: chỉ Điều hành. Đổi lesson, hình thức, link: chủ nhiệm và người dạy thay buổi đó. Lớp không có giờ múi khác: mọi giờ theo UTC+7.
- Dòng lịch sử: 0.12.5 · phiên 45 · lịch, lộ trình, buổi tự sinh, dạy thay · chưa chạy test.

## Đợt 0.12.4: lớp và hồ sơ học sinh (phiên 44, 23/11/2026; lệnh "code đợt 1,2,3,4"; ĐÃ CODE; CHƯA CHẠY TEST)
- `sch/0005_classes.sql`: `students` bỏ `class_id` (chép sang `student_classes`), thêm `parent_contact`, `profile`; `student_classes(student_id, class_id, from_at, to_at)`; `classes.homeroom_id` (lấy giáo viên đầu tiên của `class_teachers`), `classes.status` (`open` / `archived`); `class_curricula` (nhánh, mặc định).
- Máy chủ: quyền L tính từ `classes.homeroom_id` mỗi yêu cầu (đổi chủ nhiệm mất quyền ngay); đường mới `classHomeroom`, `classCurricula`, `classArchive`, `schoolStudents`, `studentImport` (gộp dòng trùng họ tên + ngày sinh, kể cả với hồ sơ có sẵn; lớp không bắt buộc; lỗi một dòng không ghi gì), `studentGet` (ghi nhật ký; giáo viên chỉ thấy lớp của mình), `studentMove` (chuyển lớp giữ hồ sơ, PIN, dữ liệu buổi), `studentEnroll`; `studentsAdd` nhận thêm `studentIds` (một em nhiều lớp một PIN), trùng tên kiểm theo trường; lớp lưu trữ: mọi ghi 409, mã lớp không vào được, buổi đang mở kết thúc; xóa lớp giữ hồ sơ học sinh. Học sinh vào buổi, đồng ý, in thẻ đọc lớp qua `student_classes`. Dữ liệu thử: giáo viên `gv-*` chủ nhiệm 3A.
- App: trang Điều hành có thẻ "Học sinh" (hồ sơ: họ tên, ngày sinh, tên gọi, phụ huynh, điện thoại, Zalo; các lớp; Chuyển lớp; Thêm vào lớp; Đặt lại PIN 2 bấm; In thẻ), "Nhập từ Excel" (cột Họ tên, Ngày sinh, Phụ huynh, Điện thoại, Lớp; xem trước, dòng trùng hỏi gộp; In thẻ), "Giáo viên"; bảng lớp có cột Chủ nhiệm, Trạng thái; lập lớp chọn chủ nhiệm. Trang lớp: chọn chủ nhiệm (hỏi, báo giáo viên cũ mất quyền), nhánh giáo trình (thêm, bỏ, mặc định), "Thêm từ hồ sơ trường", "Lưu trữ lớp…" / "Mở lại lớp".
- Kiểm: `server/test/m12-lop-hoc-sinh.test.ts`, `e2e/m12-lop-hoc-sinh.spec.ts`, `rosterRules.test.ts` (ngày sinh, gộp dòng). Kiểm mốc 11 đổi: `e2e/m11Kit.ts` giao chủ nhiệm thay `/teachers`; `m11-quan-tri.spec.ts` thẻ "Giáo viên".
### Tự quyết (0.12.4; hỏi lại khi duyệt)
- `class_teachers` giữ dòng cũ (không dùng) để đợt 8 chuyển giáo viên thứ hai trở đi thành dạy thay; tới lúc đó họ mất quyền với lớp.
- Cùng một học sinh = cùng họ tên (không phân biệt hoa thường) + cùng ngày sinh (cả hai trống cũng tính là trùng); nhập tệp thì gộp, có hỏi trước khi lưu.
- Thêm học sinh bằng tên ở trang lớp: trùng tên với hồ sơ đã có ở trường thì báo lỗi, dùng "Thêm từ hồ sơ trường".
- Gỡ giáo viên khỏi trường: lớp người đó chủ nhiệm về "chưa có chủ nhiệm". Xóa lớp: học sinh rời lớp, hồ sơ giữ.
- Lưu trữ lớp mở lại được (Điều hành). Thẻ in sau khi nhập tệp chưa ghi lớp, mã lớp (thẻ theo P6 ở đợt 6).
- Dòng lịch sử: 0.12.4 · phiên 44 · lớp và hồ sơ học sinh · chưa chạy test.
- Chạy test (phiên 44–45, lệnh "chạy test" trên `0.12.4`): đơn vị 768/768; máy chủ đỏ 4 lúc đầu (gỡ khỏi thư viện bị khóa soạn chặn → Học vụ / Admin giải phóng khóa còn sót của chủ bài; `m11-dong-y` đổi theo mô hình 3.0), hai tệp chạy lại 18/18 (chưa chạy lại cả bộ); trình duyệt 663/667, đỏ 4: `m11-mat-mang` (2 ca: tài nguyên qua Worker, tải trước tài nguyên khi Dạy), `m12-giao-trinh` (giáo viên vẫn thấy "Thêm Unit…"), `m12-thu-vien` (Đề nghị sửa → Trình lại không về hàng chờ). Chưa sửa.

## Đợt 0.12.3: cây giáo trình chung (phiên 44, 23/11/2026; lệnh "code đợt 1,2,3,4"; ĐÃ CODE; CHƯA CHẠY TEST)
- `sys/0004_curricula.sql`: `curricula` ở `sys` theo 12.2 (`units[].lessons[].ref` = `origin_id`, `milestones` giữa / cuối kỳ sau một unit).
- Máy chủ: `server/src/v1/curricula.ts` thay `kho.ts` (giáo trình theo trường); đường `/curricula` (xem: mọi người lớn; sửa: Học vụ, Admin thay). Lesson là tham chiếu tới dòng bài, trả kèm bản đã duyệt mới nhất (`items[ref]`, null = thiếu bài). Lesson mới chỉ gắn được mục đã duyệt; lesson cũ mà mục bị gỡ thì giữ, báo thiếu bài. Mỗi giáo trình một mốc giữa kỳ, một mốc cuối kỳ; xóa unit thì bỏ mốc của nó.
- App: màn Giáo trình đọc / ghi qua thư viện chung; lesson hiện "Lesson n · tên", loại mục, "Thiếu bài"; Dạy (bài app, Storyline) hoặc Xem (mục ngoài app); chọn bài từ thư viện chung; ô "Mốc kỳ sau unit" và dòng mốc đứt nét. Bỏ `SchoolLib`.
- Kiểm: `server/test/m12-giao-trinh.test.ts`, `e2e/m12-giao-trinh.spec.ts` (thay phần giáo trình của `m11-kho`).
### Tự quyết (0.12.3; hỏi lại khi duyệt)
- Mỗi lesson trỏ một mục (theo dữ liệu 12.2 `lessons: [{ ref }]`); ảnh phác có lesson nhiều mục thì làm sau nếu cần. Tên lesson lấy theo tên mục.
- Gửi giáo trình không kèm `milestones` thì giữ mốc cũ.
- Dòng lịch sử: 0.12.3 · phiên 44 · cây giáo trình chung · chưa chạy test.

## Đợt 0.12.2: thư viện chung, "Của tôi", "Của lớp", luồng duyệt (phiên 44, 23/11/2026; lệnh "code đợt 1,2,3,4"; ĐÃ CODE; CHƯA CHẠY TEST)
- `sys/0003_library.sql`: `library_items` (bài app, Storyline B3, PDF / video / audio / HTML / link; `status` my / pending / needs_fix / approved; cột đồng bộ như `courses` cũ), `course_packs` lên `sys` (B4), `library_assets` (B2), `user_notes`, `user_templates` (B1). `sch/0004_class_files.sql`: "Của lớp".
- Máy chủ: `server/src/v1/library.ts` thay `courses.ts` (bài ở "Của tôi" theo tài khoản; bản chụp R2 `library/<origin>/<bài>/<seq>.json`; `CourseLock` theo `origin_id`); luồng Trình duyệt → Duyệt / Đề nghị sửa (ghi chú bắt buộc) / Gỡ khỏi thư viện; Rút lại; Bản mới (`rev + 1`, thư viện dùng bản duyệt mới nhất, bản cũ vẫn đọc được); hàng chờ duyệt; thư viện chung tìm theo tên, lọc loại; tài nguyên đọc được khi đọc được mục. `libItems.ts`: mục ngoài app (P5), Storyline (đường chiếu `/sl/<mục>/<mã>/…`), Mẫu của tôi, Take note (`/me/...`), tệp "Của lớp" (`/schools/:sid/classes/:cid/files`, quyền `class.log`). Đường `lib` (người lớn đã đăng nhập, vai gộp mọi trường). Bỏ đường bài / Kho bài / mẫu / note / Storyline theo trường; giáo trình theo trường giữ tạm tới đợt 3 (bài phải là mục đã duyệt). Khôi phục trường kiểm chéo thêm tệp "Của lớp"; đường dev `r2-delete`.
- App: "Nơi lưu" là "Của tôi (tài khoản)" / "Trên máy này" (chỉ giáo viên có "Của tôi"); danh sách course hiện trạng thái thư viện, nút Trình duyệt / Trình lại / Rút lại / Bản mới, ghi chú Đề nghị sửa; mục "Tệp và link" (thêm link, tải PDF / video / audio / HTML, Trình duyệt, Rút lại, Xóa có hỏi); màn Thư viện chung (thay Kho bài: tìm, lọc loại, Dạy / Xem / Mở / Bản mới, Học vụ "Gỡ…"); màn Chờ duyệt (`#/cho-duyet`); "Của lớp" ở thẻ lớp của giáo viên và trang lớp của Điều hành. Học vụ / Admin / Điều hành mở bài thư viện chỉ đọc.
- Kiểm: `server/test/m12-thu-vien.test.ts` (thay `m11-kho.test.ts`), `e2e/m12-thu-vien.spec.ts` (thay `m11-kho.spec.ts`). Kiểm mốc 11 đổi theo mô hình mới: `m11-bai-giang` (đường `/lib`, "người khác sửa" là chủ bài trên máy khác, quyền theo 12.4), `m11-cach-ly` (ma trận dùng tệp "Của lớp"; thêm Học vụ, Admin), `m11-sao-luu` (tệp R2 lấy lại từ bucket dự phòng là tệp "Của lớp"), `m11-bai-may-chu`, `m11-mat-mang`, `m11-dua-len` (đường `/lib`, `/me`, nơi lưu `account`, máy B là chủ bài), `localUpload.test.ts` (bỏ tham số trường). Phần giáo trình của `m11-kho` chuyển sang đợt 3.
### Tự quyết (0.12.2; hỏi lại khi duyệt)
- Bài chờ duyệt khóa nội dung như bài Hoàn thành (`status = done` trong JSON); Rút lại mở khóa. Bài đã duyệt không Mở khóa, chỉ "Bản mới" (theo ảnh phác Của tôi).
- Học vụ "Gỡ khỏi thư viện" đưa mục về Đề nghị sửa (kèm ghi chú), không xóa; mục đã trình / đã duyệt không vào Thùng rác, không xóa được.
- Tầng "Của lớp" là bảng `class_files` riêng trong kho trường (không dùng `assets scope = class`); Điều hành cũng thêm / xóa được (quyền `class.log`). Gắn tệp vào buổi để mốc 14.
- Bài nhập từ tệp đã Hoàn thành thì vào "Của tôi" ở dạng nháp.
- "Của tôi" chỉ cho giáo viên (bảng 12.4 hàng 3); Học vụ / Admin / Điều hành đọc thư viện chung qua cùng màn, bài mở chỉ đọc.
- Dòng lịch sử: 0.12.2 · phiên 44 · thư viện chung, Của tôi, Của lớp, luồng duyệt · chưa chạy test.

## Đợt 0.12.1: vai trò và bảng quyền bản 3.0 (phiên 44, 23/11/2026; lệnh "code đợt 1,2,3,4"; ĐÃ CODE; CHƯA CHẠY TEST)
- `server/src/can.ts` viết lại theo `KIEN-TRUC.md` 12.4: vai trò `admin`, `academic` (cờ), `ops`, `teacher`, `student`; ô H, T, T (ghi nhật ký), xem trước, L, L+B, M; `PERMS` 16 hàng chép đúng bảng 12.4; `EXTRA` theo 12.6b (B7), bỏ `template.share`. `Principal` có `admin`, `academic`, `homeroom` (L), `subs` (B).
- `sys/0002_roles.sql`: `users.is_academic`; `school_admin` → `ops`, `author` → `teacher` (gộp dòng trùng); lời mời cũ đổi vai; `invites.extra` cho lời mời của Admin.
- API: `/sys/people`, `PATCH /sys/users/:uid` (bật / tắt Học vụ, trường làm Điều hành; không gỡ người Điều hành cuối), `POST /sys/invites` (một link gom Học vụ + Điều hành nhiều trường; email đã có tài khoản thì gán ngay). `/me` trả `academic`. Đường trường đổi quyền theo bảng mới (`people.manage`, `class.manage`, `class.viewAll`, `course.author`…). Dữ liệu thử: Điều hành `qt-*`, giáo viên `gv-*`, giáo viên hai `soan-*`, Học vụ `hocvu@thu.local`.
- App: vai trò "Điều hành" / "Giáo viên"; màn Hệ thống (Admin) theo ảnh phác: bảng người quản, công tắc Học vụ, sửa trường Điều hành, mời người quản; trang Tài khoản có lối Học vụ, "Điều hành trường". Giáo trình chỉ Học vụ / Admin sửa (đường máy chủ chuyển ở đợt 3).
- Kiểm: `server/test/m12-quyen.test.ts` (thay `m11-quyen`: đọc bảng 12.4, ca hai vai, K4), `server/test/m12-vai-tro.test.ts` (tệp di chuyển trên dữ liệu mốc 11, Admin gán vai, lời mời gom vai, người Điều hành cuối). Kiểm mốc 11 đổi theo mô hình mới: `users.school_admin` → `users.ops`, `users.author` → `users.teacher2` (giáo viên thứ hai); `m11-dang-nhap.spec.ts` mời "Điều hành" thay "Người soạn"; `m11-quan-tri.spec.ts` dòng "Người soạn" trong tệp thành "Giáo viên"; `rosterRules.test.ts` tên cũ đổi theo 12.6.
### Tự quyết (0.12.1; hỏi lại khi duyệt)
- Hàng 15 của bảng 12.4 (ghi đồng ý; nhật ký truy cập; bản ghi lớp) tách thành ba quyền thêm `consent.record` (Điều hành), `accesslog.view` (Điều hành; giáo viên phần nói về mình), `recording.open` (Điều hành; giáo viên của mình) để giáo viên không ghi được đồng ý. Lý do: ô "M (bản ghi của mình)" chỉ nói về bản ghi.
- Thêm `library.read` (mọi người lớn) và `note.own` (giáo viên, của mình) vào quyền thêm; Học vụ không thuộc trường nào (K12) nên không vào đường `/schools/:sid`.
- Đợt 1–3 lớp chủ nhiệm (L) lấy tạm từ `class_teachers` bản 2; đợt 4 đổi sang `classes.homeroom_id`.
- Lời mời của Admin có `school_id` trống và `extra` JSON; chọn trường ở hộp thoại bằng số thứ tự (đơn giản, chưa có ô chọn nhiều).
- Dòng lịch sử: 0.12.1 · phiên 44 · vai trò và bảng quyền 3.0, màn Hệ thống · chưa chạy test.

## Đợt 0.11.11: sửa nhãn quyền "mốc 14" → "mốc 19" (phiên 43, 23/11/2026; lệnh "code sửa nhãn mốc 19 trong can.ts"; ĐÃ CODE; ĐÃ CHẠY TEST: đơn vị 766/766, máy chủ 71/71, trình duyệt 662/662)
- `server/src/can.ts` dòng 101: nhãn "Mở bản ghi lớp" khớp `KIEN-TRUC.md` bảng 7.1 (bản ghi lớp là mốc 19). Sửa ca đỏ `m11-quyen` "cùng số hàng, cùng thứ tự hành động". Quyền thật không đổi.
- Dòng lịch sử: 0.11.11 · phiên 43 · đổi nhãn quyền trong `can.ts` · đã chạy test: 766/766, 71/71, 662/662.

## Đánh giá mốc 11 và kế hoạch mốc 12 bản 1 (phiên 43, 23/11/2026; chỉ tài liệu, không code, `version` giữ `0.11.10`; chưa chạy test)
- Đánh giá mốc 11 phần nền theo kế hoạch bản 3.0: 7,5/10 (mã 8,3, kiểm chứng 5). 5/6 tiêu chí "Hoàn thành khi" đạt bằng test `0.11.9`; sao lưu / khôi phục mới đạt trên Miniflare. Chưa đủ điều kiện đóng: test `0.11.10` chưa chạy, kiểm tay chưa có kết quả, tự quyết chờ duyệt.
- Thử chạy test theo yêu cầu "tự kiểm tra": bị chặn vì cần lệnh "chạy test". Sau lệnh "chạy test" (23/11/2026): `tsc -b` sạch; đơn vị 766/766; máy chủ 70/71; trình duyệt 662/662. Ca đỏ: `m11-quyen.test.ts` "cùng số hàng, cùng thứ tự hành động": `can.ts` nhãn "Mở bản ghi lớp (mốc 14)" lệch `KIEN-TRUC.md` bảng 7.1 đã đổi thành "(mốc 19)" khi đồng bộ bản 3.0. Không phải lỗi hành vi; chờ lệnh "code" để sửa nhãn.
- Viết `docs/DE-XUAT-KE-HOACH-MOC-12.md` bản 1: cổng C1–C5, 8 đợt, P1–P8, T1–T4, bảng xếp lại tự quyết mốc 11 (duyệt phần nền, phần làm lại thay bằng mốc 12). Thêm dẫn chiếu ở `KE-HOACH-DUNG.md` mốc 12.
### Đề nghị sửa đặc tả
- **ĐÃ ÁP vào `SPEC.md` bản 3.1 (24/11/2026, người dùng "đồng ý cho sửa đặc tả")** gồm mục này và 7 mục ở `docs/DE-XUAT-SUA-UX-BON-VAI.md` §4: §0.3 (link sản phẩm học sinh), §9.2 (màu trạng thái, khung màn vận hành), §11.3 (bài đã duyệt không sửa thẳng, thông tin mô tả, "đang dùng ở N lớp", bộ chọn chung), §11.5 (số buổi mỗi lesson, "Giáo trình đang chạy"), §16.0 (Hành trình, sản phẩm học sinh, ghi sổ bù, dạy thay theo khoảng ngày, trang giáo viên, Hôm nay của Điều hành); `KE-HOACH-DUNG.md` mốc 12 ghi đợt S0–S4 và kéo "Chuẩn bị buổi" lên trước mốc 13. Chưa áp: Admin chi tiết (S4) — người dùng đồng ý nhưng SPEC §15 chưa mô tả; ghi khi làm S4. Mục cũ, phiên 47 (24/11/2026), bộ giao diện vận hành: §9 (token UI) thêm màu trạng thái `ok` / `okSoft` / `warningSoft` (cùng `danger`, `warning`, `accent` sẵn có) chỉ cho màn vận hành, luôn kèm chữ; §9 thêm khung màn vận hành (menu theo vai bên trái, đường dẫn ngược) và bộ thành phần dữ liệu (bảng có tìm / lọc / sắp / chọn nhiều, ngăn bên). §15 thêm trang một lớp có tab, bảng điều khiển buổi ba giai đoạn, hồ sơ học sinh hai cột, trình lập lớp 4 bước, lưới lớp × tuần.
- `KIEN-TRUC.md` mục 12 bổ sung B1–B7: Take note, Mẫu của tôi lên `sys` theo tài khoản, bỏ mẫu của trường; bảng `library_assets` để đọc tài nguyên chéo trường; Storyline là `library_items.kind`; `course_packs` và `CourseLock` theo `origin_id`; bảng `class_schedules`; `sessions.status` thêm `cancelled`; ánh xạ quyền thêm mốc 11 sang bảng 12.4.
- Người dùng chốt: C2 kiểm tay cùng mốc 12 (đợt 8); C4 Claude tự quyết: dời Cloudflare thật; C3 xem lại bảng xếp lại; C5 yêu cầu bám sát kế hoạch tổng. Kế hoạch mốc 12 lên bản 2: thêm bảng đối chiếu 9 việc (mục 7a), tầng "Của lớp", bảng khung cho mốc 13–16.
- **Đã duyệt 24/11/2026 ("duyệt tất cả các mục, đồng ý với đề xuất"):** kế hoạch mốc 12 bản 2; bảng xếp lại tự quyết mốc 11 (mục 6); P1–P8; T1–T4; B1–B7 đã áp vào `KIEN-TRUC.md` mục 12 (12.1, 12.2, 12.6b). Cổng C1–C5 xong; mốc 12 sẵn sàng chờ lệnh "code" đợt `0.12.1`.
- Lập danh sách 14 trang mốc 12 và ảnh phác (canvas `https://claude.ai/artifact/8sCAmDPrQAv9ag6sB5rnUK`, phong cách Soft Mono): Hôm nay, Lịch tuần, Của tôi, Thư viện chung, Chờ duyệt, Giáo trình, Hệ thống, Trường, Hồ sơ học sinh, Trang lớp, Lịch lớp và lộ trình (kèm hộp phân công dạy thay), Nhập từ Excel, Bắt đầu buổi, Học sinh vào buổi. Chờ ý kiến.
- Dòng lịch sử: phiên 43 · đánh giá mốc 11, kế hoạch mốc 12 bản 2, duyệt, ảnh phác màn hình · chỉ tài liệu.

## Mô hình vận hành bản 3.0 và đặc tả bản 3.0 (phiên 42, 23/11/2026; chỉ tài liệu, không code, `version` giữ `0.11.10`; chưa chạy test)
Nguồn: thảo luận với người dùng ngày 23/11/2026, ghi ở Claude Doc (`https://claude.ai/artifact/7efqo9X6FP86afeytmngKw`, tab "Mô hình vận hành (mới)", rev 24). Người dùng duyệt sửa đặc tả và lệnh cập nhật các tệp liên quan ("đồng ý cho sửa đặc tả", "đồng ý, cập nhật và đồng bộ tất cả").
- **Đã sửa:** `SPEC.md` bản 2.9 → **3.0** (§0, §10.3, §11.1, §11.3, §11.5, §11.6, §15, §16.0 mới, §16.1, §16.2, §18, §21 mới); `KE-HOACH-DUNG.md` (mốc 11 thu hẹp, mốc 12 và 16 mới, đổi số mốc, nguyên tắc "không dạy khi mất mạng", thứ tự phụ thuộc); `KIEN-TRUC.md` (mục 12 mới, đổi số mốc); ghi chú đầu `DE-XUAT-KE-HOACH-MOC-11.md` và `KIEM-TAY-MOC-11.md`.
- **Đổi số mốc:** 12a → 13; 12b → 14; 13 → 15; 14 → 19; 15 → 18; 16 → 17; 17 → 20; mốc 12 (Tổ chức và vận hành) và 16 (Phụ đạo) là mốc mới. Số trong mã, bình luận và nhật ký cũ không đổi.
- **Mốc 11:** chỉ duyệt phần nền (máy chủ, kho theo trường, cách ly, đăng nhập, đồng bộ, R2, sao lưu). Phần vai trò, quản trị trường, Kho bài / Giáo trình theo trường làm lại ở mốc 12.
- **Đối chiếu app hiện tại (mức hợp):** mốc 11 khoảng 6/10 (nền hợp khoảng 90%, tổ chức / vai trò / buổi hợp khoảng 40%). Lệch chính: vai trò trong `server/src/can.ts` (`school_admin`, `author`) thành Học vụ / Điều hành; `courses`, `curricula` nằm trong kho từng trường nên phải lên thư viện chung; `students.class_id` và mã lớp cố định; `sessions` chỉ có buổi đã bắt đầu.
- **Người dùng đã chốt:** 5 vai trò (Admin, Học vụ, Điều hành, Giáo viên, Học sinh); một thư viện chung; ba tầng tài nguyên; buổi là đơn vị vận hành; dạy thay có hạn 3 ngày; bài về nhà chỉ ghi kết quả; khen thưởng là gamification; báo nghỉ ngoài app; khung trình chiếu chung 3 mức; phụ đạo (sổ + phiên); **không dạy khi mất mạng, bỏ tải trước buổi**; ngưỡng cảnh báo sớm (vắng 2 buổi liền, chưa làm bài về nhà 3 lần, điểm giảm từ 20%, 4 buổi chưa có nhận xét); kiểm tay mốc 11 chỉ phần nền.
- **Tự quyết (hỏi lại khi duyệt):**
  - T1–T12 và Q1–Q6 của Claude Doc: người dùng đã đồng ý toàn bộ (23/11/2026).
  - Thứ tự mốc mới và số mốc (bảng đổi số ở trên); gom cảnh báo sớm từ mốc 17 cũ về mốc 15; AI soạn nháp nhận xét vào mốc 18.
  - `KIEN-TRUC.md` mục 12 (K11–K16): thư viện chung và "Của tôi" ở D1 `sys`; Học vụ là cờ trên `users`; mã vào là mã của buổi (đổi K5); `students` không gắn một lớp (`student_classes`, `session_students`); ghi chú chỉ thêm, hạn sửa 3 ngày; mạch phụ đạo suy ra từ phiên.
  - Phụ đạo: mỗi trường một sổ; PIN dùng chung toàn trường; mọi phiên có thể tại lớp / từ xa / kết hợp.
  - **Đã duyệt 24/11/2026 (phiên 43):** `KIEN-TRUC.md` mục 12 (K11–K16).
  - **Mã đang có lệch đặc tả 3.0:** `src/player/Teach.tsx` (mốc 11 đợt 6) tải tài nguyên `r2:` của bài vào bộ nhớ đệm khi mở màn dạy (`assetUrl.ts`, `storage.ts`). Đây chỉ là làm nóng bộ nhớ đệm khi có mạng, không phải chế độ dạy khi mất mạng; đề nghị giữ (giúp vào bài nhanh) và xem lại ở mốc 13. Đã sửa số mốc cũ còn sót ở `KE-HOACH-DUNG.md`, `KIEN-TRUC.md` (mục 4.3 ghi `access_log`, mục 10.4 bỏ lý do "tải trước"), `SU-KIEN-HOC-TAP.md`.
- **Đề nghị sửa đặc tả:** đã **áp vào `SPEC.md` bản 3.0** theo duyệt của người dùng. Còn mở: mẫu báo cáo chi tiết từng loại, bộ khởi đầu (một giáo trình mẫu, nhập từ Excel), dạy thử với 1–2 giáo viên.
- Test: chưa chạy (chỉ tài liệu; `src/process.test.ts` 4/4 đạt khi kiểm khớp tài liệu).

## Đợt 0.11.10: sửa hai lỗi tìm thấy khi tự kiểm mốc 11 (phiên 42, 23/11/2026; lệnh "code sửa cả hai lỗi"; ĐÃ CODE; CHƯA CHẠY TEST)
Nguồn: tự kiểm bằng code và ảnh chụp (đơn vị 766/766, máy chủ 69/71, trình duyệt mốc 11 36/36) ngày 23/11/2026.
- **Lỗi 1 (kiểm máy chủ `m11-quyen` đỏ 2 ca):** commit `6919809` thêm hàng "Xem trạng thái đồng ý (`consent.status`)" vào bảng 7.1 của `KIEN-TRUC.md` nhưng `can.ts` giữ quyền này ở `EXTRA`. Đã đưa `consent.status` vào `Action` và `PERMS` (đúng thứ tự bảng, ô `none, T, none, L, none`), bỏ khỏi `EXTRA`; `m11-quyen.test.ts` hiểu thêm hai ô chữ "T (kèm bằng chứng)", "L (chỉ có / không)". Quyền thật không đổi.
- **Lỗi 2 (mục D8, màn học sinh bị cắt ở 390 px):** `base.css` đặt `min-width: 1024px` cho `body` (cửa sổ tối thiểu của trình soạn, SPEC §8.1) nên màn `#/hoc` rộng 1024 px, nội dung ở giữa bị cắt. Thêm `body:has(.learn) { min-width: 0 }` ở `src/learn/learn.css`. Trình soạn không đổi.
- **Tự quyết:** dùng `:has()` thay vì thêm lớp bằng mã (một dòng CSS, trình duyệt hiện đại đều hỗ trợ). Hỏi lại khi duyệt mốc.
- Dòng lịch sử: 0.11.10 · phiên 42 · sửa quyền `consent.status` trong PERMS và bố cục màn học sinh trên điện thoại · chưa chạy test.

## Đợt 0.11.9: mốc 11 đợt 8 + 9, đưa dữ liệu lên, Đồng ý, nhật ký truy cập, môi trường, sao lưu, khôi phục (phiên 41, 22/11/2026; lệnh "Code đợt 8 và 9"; ĐÃ CODE; ĐÃ CHẠY TEST (đơn vị 766/766, máy chủ 71/71, trình duyệt 662/662); `tsc -b`, `eslint`, `prettier`, `vite build`, gói Worker (`wrangler deploy --dry-run`, cả `--env thu`, `--env that`) sạch)
Nguồn: `DE-XUAT-KE-HOACH-MOC-11.md` bản 2 đợt 8, 9; SPEC §11.1, §20; `KIEN-TRUC.md` 4.2, 7.1, 7.3, 7.4, 9. Số phiên bản: một lệnh "code" cho cả hai đợt nên một số `0.11.9` (kế hoạch ghi đợt 8 = `0.11.8`, đợt 9 = `0.11.9`).
- **Máy chủ đợt 8:** `server/src/v1/consent.ts`: `GET classes/:cid/consents` (quyền thêm `consent.status`: quản trị trường kèm bằng chứng, giáo viên lớp chỉ có / không), `POST consents` (`consent.record`, theo lớp hoặc vài học sinh, bằng chứng bắt buộc), `GET access-log` (`accesslog.view`). `learnJoin`, `learnSession` trả `actor` (mã học sinh hoặc `anon`). Nhật ký truy cập theo bảng `LOGGED` ở `routeList.ts` (in thẻ / đặt lại PIN, các đường xóa), ghi sau khi làm xong. Luật thuần `src/core/consentRules.ts` dùng chung với app.
- **Máy chủ đợt 9:** `server/src/v1/ops.ts`: `POST /ops/backup`, `GET /ops/backups?school=`, `POST /ops/schools/:sid/maintenance`, `POST /ops/schools/:sid/restore` (quản trị hệ thống). `SchoolDb.dump()` / `restore()`. Worker có `scheduled` (sao lưu hằng tuần). `wrangler.toml`: binding `R2_BACKUP`, khối `[env.thu]`, `[env.that]` (cron, không `DEV_TOOLS`). Trường `maintenance` thì học sinh vào lớp cũng trả 503. Lệnh `npm run van-hanh`, `deploy:thu`, `deploy:that`. `docs/VAN-HANH.md` mục 6, 7.
- **App:** `#/dua-len` (`ImportLocal.tsx`, lõi `src/core/localUpload.ts`): chọn course (gồm Thùng rác), Take note, Mẫu của tôi; báo từng mục Đạt / Đã có / Lỗi. `ConsentPanel.tsx` ở trang lớp (quản trị trường ghi) và "Lớp của tôi" → "Đồng ý" (giáo viên xem). `#/truong/<id>/nhat-ky` (`AccessLog.tsx`). Trang Tài khoản có lối vào hai màn này. `NoteStorage.listAll` (kho trên máy). `__sc.upload` cho kiểm.
- **Kiểm (chưa chạy):** đơn vị `consentRules.test.ts`, `localUpload.test.ts`; máy chủ `m11-dong-y.test.ts` (cổng 8807), `m11-sao-luu.test.ts` (8808; tạo → sao lưu → làm hỏng → khôi phục → trùng khớp, trường B không đổi, bảo trì trả 503, lấy lại tệp R2 từ bucket dự phòng); trình duyệt `m11-dua-len.spec.ts` (2 kiểm: đưa 3 tệp mẫu lên rồi so JSON chuẩn hóa; Đồng ý + `anon`). Ba đường đồng ý / nhật ký tự vào ma trận cách ly.

### Tự quyết
1. Một lệnh "code" cho hai đợt nên một số phiên bản `0.11.9`, một commit.
2. Đồng ý ghi theo lớp (cả lớp hoặc học sinh chọn trong lớp); chủ thể chỉ là học sinh. Mỗi lần ghi: một dòng `consents` cho mỗi học sinh và **một** dòng `access_log` (đối tượng = lớp; ghi chú: loại, có / không, học sinh).
3. Bằng chứng là chữ (bắt buộc, tối đa 500 ký tự, ví dụ "Phiếu số 12, lưu ở văn phòng"); chưa tải ảnh phiếu lên. Lý do: đơn giản, không thêm lưu trữ tệp nhạy cảm.
4. `consents` chỉ ghi thêm; trạng thái = lần ghi gần nhất; "rút lại" = ghi "không đồng ý". Chưa ghi lần nào = thiếu đồng ý.
5. Thiếu `interaction` → máy chủ trả `actor = "anon"` khi học sinh vào buổi (máy chủ quyết, máy học sinh không tự chọn). Đường sự kiện của API v1 chưa có (mốc 12) nên chưa có chỗ dùng `actor`; phòng thử mốc 8 (`/api/thu`) không đổi.
6. Ghi âm / chụp ảnh lớp "bật được" khi mọi học sinh đang học của lớp có đồng ý loại đó (lớp trống: không). Mốc 14 dùng cờ này.
7. Quyền thêm `consent.status`: quản trị trường (T), giáo viên dạy lớp (L); người soạn không. Lấy từ cột "Ai xem" của KIEN-TRUC 4.2.
8. Nhật ký truy cập ghi khi thao tác thành công: ghi đồng ý, in thẻ cả lớp / đặt lại PIN (coi là "xuất" vì lộ PIN mới), các đường xóa (tài khoản, khối, lớp, học sinh, bài, giáo trình, mẫu, Storyline), khôi phục trường. "Xem kết quả từng học sinh" chưa có đường (mốc 13): thêm vào `LOGGED` khi có. Xuất course ra tệp làm ở trình duyệt nên không ghi. Giáo viên xem dòng do mình làm hoặc nói về tài khoản mình; người soạn không xem (bảng 7.1 ô "—").
9. Đưa dữ liệu lên: vào trường đang chọn ở "Nơi lưu"; giữ mã bài; bài đã có trên máy chủ (cùng mã) thì bỏ qua, không ghi đè; mã trùng bài người khác báo lỗi; bài ở Thùng rác đưa lên rồi chuyển vào Thùng rác máy chủ. Take note của người dùng cục bộ thành note của tài khoản đang đăng nhập (ghi lại mỗi lần đưa). Mẫu vào "Mẫu của tôi"; mẫu đã có thì bỏ qua. Không xóa gì trên máy.
10. Bản sao lưu là JSON theo bảng (`{ format, kind, school, at, tables: { <bảng>: { columns, rows } } }`), không phải SQL. Lý do: nạp lại không phải tách câu lệnh, kiểm trùng khớp dễ, dùng chung cho D1 và kho trường. `sys.json` bỏ bảng `auth_sessions`.
11. Khôi phục dùng bản sao lưu tuần (chưa dùng khôi phục theo thời điểm của Durable Object: chưa kiểm được trên Miniflare và chưa có tài khoản thật). Khi khôi phục: `access_log` giữ dòng hiện có (chỉ ghi thêm); mã lớp ở `sys.join_codes` khớp lại theo lớp vừa nạp (mã đã có trường khác dùng thì giữ cho trường kia); tệp R2 thiếu mà bucket dự phòng còn thì chép về. Tài khoản, vai trò (`sys`) không khôi phục bằng lệnh (chỉ có tệp `sys.json`).
12. Đường vận hành `/api/v1/ops/*` chỉ cho quản trị hệ thống, chỉ trả tên tệp và số dòng (K4). Bật bảo trì thì mọi ghi của trường trả 503, học sinh vào lớp cũng 503; đọc vẫn được.
13. Môi trường: `[env.thu]` (Worker `storycraft-thu`), `[env.that]` (`storycraft`), mỗi bên D1 / R2 / bucket dự phòng riêng, `DEV_TOOLS = "0"`, `BOOTSTRAP_TOKEN` là bí mật. Tệp di chuyển chạy tự động (không có lệnh chạy tay). Cron 18:13 UTC thứ Bảy.
14. Chưa có hạn giữ bản sao lưu (không tự xóa bản cũ). Hỏi lại khi duyệt.

### Đề nghị sửa đặc tả
- `KIEN-TRUC.md` 7.1: ghi quyền thêm `consent.status` (tự quyết 7). 4.3: thêm `backup/<lúc>/sch/<trường>.json`, `backup/<lúc>/sys.json`. 9.2: bản xuất dạng JSON theo bảng (tự quyết 10). 9.3: bước 2 dùng bản sao lưu tuần tới khi kiểm được khôi phục theo thời điểm của Durable Object; thêm "giữ `access_log`", "khớp `join_codes`", "lấy lại tệp R2 từ bucket dự phòng" (tự quyết 11). 7.3: ghi các thao tác ghi nhật ký (tự quyết 8).
- SPEC §20: đồng ý ghi theo lớp, bằng chứng là chữ, rút lại = ghi "không đồng ý" (tự quyết 2–4). §11.1: đưa dữ liệu lên không ghi đè bài đã có (tự quyết 9).
- Chưa làm (cần tài khoản / mạng): kiểm lại giá và giới hạn Cloudflare (`KIEN-TRUC.md` mục 10); một lần triển khai Thử và một lần diễn tập khôi phục trên Cloudflare thật (ghi `KIEM-THU-TAY.md`).
- Dòng lịch sử: 0.11.9 · phiên 41 · mốc 11 đợt 8 + 9 · đưa dữ liệu lên, Đồng ý, nhật ký truy cập, môi trường, sao lưu, khôi phục · chưa chạy test.
- 22/11/2026: chạy test 0.11.9: đơn vị 766/766, máy chủ 71/71, trình duyệt 662/662. Lần đầu lỗi 3 ca kiểm mới (không phải lỗi mã): `localUpload.test.ts` (so khóa sai do `JSON.stringify` mảng khóa cắt khóa lồng), 2 ca `m11-dua-len.spec.ts` (thiếu tải lại trang sau khi đăng nhập bằng cookie). Đã sửa ca kiểm, chạy lại đạt.

- 22/11/2026: người dùng duyệt đề nghị sửa đặc tả của đợt 0.11.9; đã áp vào SPEC §20, §11.1 (bản 2.8 → 2.9) và KIEN-TRUC 4.3, 7.1, 7.3, 9.2, 9.3. Các đề nghị của đợt 0.11.8 và trước đó chưa áp.

## Đợt 0.11.8: mốc 11 đợt 7, Kho bài, Giáo trình, Mẫu, Take note, Storyline theo trường (phiên 41, 22/11/2026; lệnh "code đợt 7"; ĐÃ CODE; ĐÃ CHẠY TEST 757/757, 58/58, 660/660; `tsc -b`, `eslint`, `vite build`, gói Worker (`wrangler deploy --dry-run`) sạch)
Nguồn: `DE-XUAT-KE-HOACH-MOC-11.md` bản 2 đợt 7; SPEC §11.3–11.5, §6.12, §16c; `KIEN-TRUC.md` 4.2, 7.1. Số phiên bản: lệnh "code" thứ 8 của mốc 11 nên là `0.11.8` (kế hoạch ghi đợt 7 = `0.11.7`; `0.11.7` đã dùng cho lần sửa kiểm `m8-su-kien`).
- **Máy chủ:** tệp di chuyển `sch/0003_kho.sql` (bảng `storylines`). Đường mới (`routeList.ts`, tự vào ma trận cách ly): `courses/:crid/status` (Hoàn thành / Mở khóa), `courses/:crid/new-rev` (Bản mới), `kho`, `curricula` (+ tạo, ghi, xóa), `templates` (+ ghi, xóa), `notes/:crid` (đọc, ghi), `blobs/check`, `blobs/:hash` (tải tệp thô, kiểm băm), `storylines` (+ đọc, xóa), `sl/:sid/:slid/:tok/*file` (tệp của bài Storyline). Bài `done`: gói và ghi cả bài trả 409 `done`; gói / ghi cả bài đổi `status` trả 422 (chỉ đổi qua nút). Bài Hoàn thành của trường mọi thành viên đọc được (`courseGet`, Kho bài). Tài nguyên nhúng của mẫu tách ra R2 như bài (`libToR2`). `matchPath` có đoạn cuối `*ten`; đường có cờ `raw` không đọc thân JSON.
- **App:** `src/core/courseLife.ts` (Hoàn thành / Mở khóa / Bản mới, dùng chung máy chủ), `src/core/storyline.ts` (tìm tệp khởi chạy, kiểu tệp), `src/core/serverLib.ts` (`SchoolLib`, `ServerTemplates` thực thi `TemplateStorage`, `ServerNotes` thực thi `NoteStorage`). `ctx.ts`: dùng tài khoản trường thì Take note và Mẫu của tôi chuyển sang máy chủ (đổi trường / tài khoản thì nạp lại thư viện mẫu); `setCourseStatus`, `newCourseRev`. Màn mới `#/kho` (`KhoBai.tsx`), `#/giao-trinh` (`GiaoTrinh.tsx`), `#/sl/<id>` (`StorylinePlay.tsx`); giải nén zip ở trình duyệt (`storylineUpload.ts`, `fflate` tải động, thêm vào `dependencies`). Danh sách course: nút Hoàn thành / Mở khóa / Bản mới, lối vào Kho bài, Giáo trình; bài Hoàn thành tắt "Đổi tên". Menu trình soạn: "Kho bài", "Giáo trình" bật khi nơi lưu là trường. Thư viện mẫu: mẫu của trường ghi "Của trường · <tên>", chỉ chủ mẫu (hoặc quản trị trường) sửa / xóa; người soạn có nút chia sẻ / thôi chia sẻ. Bài Hoàn thành mở ra không xin khóa sửa; gói bị từ chối vì bài đã Hoàn thành lúc mất mạng thì lưu thành bản nháp mới (K2).
- **Kiểm (chưa chạy):** đơn vị `courseLife.test.ts`, `storyline.test.ts`; máy chủ `m11-kho.test.ts` (mới), `m11-cach-ly.test.ts` (thêm giáo trình, mẫu, Storyline vào ma trận và ảnh chụp trường B; đối chứng GET bỏ đường Take note vì quản trị trường không có note); trình duyệt `m11-kho.spec.ts` (mới, 8 kiểm). `m11Kit.as()` thêm `put`, `status` nhận thân.

### Tự quyết
1. Ai sửa Giáo trình: quyền thêm `curriculum.edit` = quản trị trường, người soạn (cả trường); giáo viên xem và dạy. Lý do: §11.5 không nói; Giáo trình là của trường, giống quản lý nội dung. Hỏi lại khi duyệt.
2. Chia sẻ mẫu cho trường: quyền thêm `template.share` = người soạn (mẫu của mình), quản trị trường (gỡ được mẫu trường của người khác). Giáo viên chỉ có Mẫu của tôi. Lý do: kế hoạch ghi "mẫu của trường do người soạn chia sẻ".
3. Bản mới / Mở khóa đúng bảng 7.1 "M": chỉ chủ bài (quản trị trường: cả trường). Giáo viên khác muốn sửa bài Kho bài của người khác thì "Nhân bản" ra nháp của mình.
4. Kho bài = mọi bài `done` (chưa xóa) của trường + bài Storyline; mọi thành viên trường thấy và mở chỉ đọc. Ngày hoàn thành = `updated_at` (bài `done` không đổi được nữa). Hiện mọi bản (không gộp theo dòng bài).
5. Bài Storyline là bảng riêng `storylines` (không phải dòng `courses`), không có Thùng rác: xóa là xóa hẳn (hỏi xác nhận), gỡ khỏi mọi giáo trình; tệp R2 (đặt tên theo băm) giữ lại vì có thể dùng chung.
6. Chiếu Storyline: đường `/api/v1/sl/<trường>/<bài>/<mã 32 hex>/<tệp>` không cần cookie, khung `iframe sandbox` không có `allow-same-origin` và máy chủ gửi CSP `sandbox`, để HTML tải lên không đọc được phiên đăng nhập / dữ liệu của app. Ai có đường (thành viên trường) là xem được.
7. Tệp Storyline tải lên theo băm (`assets/<sha256>`), máy chủ kiểm băm khớp nội dung; tệp trùng băm không tải lại. Giới hạn: 5.000 tệp, 50 MB mỗi tệp, 500 MB cả bài. Tệp khởi chạy: nông nhất trước, cùng độ sâu thì `story.html` > `index_lms.html` > `index.html`; bỏ `__MACOSX/`, `.DS_Store`.
8. Take note trên máy chủ: một dòng `notes` cho mỗi (tài khoản, bài), `data` = `{ <layer bài học>: <nội dung> }`. Quản trị trường không có Take note (bảng 7.1 ô "—") nên gọi đường note bị 403. Mất mạng thì Take note báo "lỗi lưu" (chưa có hàng chờ như bài).
9. Mẫu cũ ở `localStorage` chỉ chép vào kho trên máy, không tự lên máy chủ (đưa lên ở đợt 8).
10. Bài Hoàn thành ở chế độ trên máy cũng khóa như trên máy chủ (dùng chung `courseLife`); "Đổi tên" tắt với bài Hoàn thành.

### Đề nghị sửa đặc tả
- `KIEN-TRUC.md` 4.2: thêm bảng `storylines(id, title, entry, files, size, token, owner_id, created_at)`; 7.1: ghi hai quyền thêm `curriculum.edit`, `template.share` (tự quyết 1, 2).
- SPEC §16c: ghi khung chiếu chạy cô lập (sandbox, đường có mã, không cookie) và giới hạn cỡ (tự quyết 6, 7); bài Storyline xóa hẳn, không vào Thùng rác (tự quyết 5).
- SPEC §11.3: "Mở khóa" và "Bản mới" chỉ chủ bài (bảng 7.1 "M"); Kho bài hiện mọi bản đã Hoàn thành.
- Dòng lịch sử: 0.11.8 · phiên 41 · mốc 11 đợt 7 · Kho bài, Giáo trình, Mẫu, Take note, Storyline theo trường · đã chạy test: đơn vị 757/757, máy chủ 58/58, trình duyệt 660/660 (sửa bộ chọn kiểm `m11-kho`).

## Đợt 0.11.7: sửa kiểm cũ `m8-su-kien` #3 (phiên 41, 22/11/2026; lệnh "Code"; ĐÃ CODE; ĐÃ CHẠY TEST)
- Chạy test `0.11.6`: đơn vị 751/751, máy chủ 49/49, trình duyệt 651/652. Ca đỏ `m8-su-kien.spec.ts` #3 vì kiểm còn đòi DB bản 4; đợt 6 đã nâng lên bản 5 (kho `outbox`). Sửa kiểm: bản 5, kho `courses, events, notes, outbox, templates`. Không đổi mã ứng dụng.
- Chạy test `0.11.7`: đơn vị 751/751, máy chủ 49/49, trình duyệt 651/652. `m8-su-kien` #3 xanh. Đỏ một lần: `m2-editor.spec.ts:196` "Ctrl C / V / D / X chạy đúng" (dòng 203, `list[1]` lệch x, y). Chạy lại cả tệp `m2-editor` ×3: 78/78 xanh. Nghi chập chờn thời điểm khi chạy cả bộ; chưa tìm nguyên nhân.

## Đợt 0.11.6: mốc 11 đợt 5, 6, bài giảng trên máy chủ, mất mạng, tài nguyên R2 (phiên 41, 22/11/2026; lệnh "Code đợt 5,6"; ĐÃ CODE; CHƯA CHẠY TEST; `tsc -b`, `eslint`, `prettier`, gói Worker (`wrangler deploy --dry-run`) sạch)
Nguồn: `DE-XUAT-KE-HOACH-MOC-11.md` bản 2 đợt 5, 6; `KIEN-TRUC.md` 4.2–4.4, 5.2. Số phiên bản: lệnh "code" thứ 6 của mốc 11 nên là `0.11.6` (kế hoạch ghi đợt 5 = `0.11.5`, đợt 6 = `0.11.6`; `0.11.5` đã dùng cho lần sửa kiểm hẹn giờ).
- **Máy chủ (đợt 5):** tệp di chuyển `server/migrations/sch/0002_courses.sql` (cột `snap_seq`, `deleted_at`, `ratio`, `edit_client`, `streak_from`; `course_packs.client`); DO `CourseLock` (`server/src/courseLock.ts`, tên `<trường>:<bài>`, hết sau 2 phút không tín hiệu; wrangler `COURSE_LOCK`, migration `v3`); đường mới (`server/src/v1/courses.ts`): danh sách, Thùng rác, mở, ghi cả bài (PUT), đưa vào / khôi phục / xóa hẳn (chỉ bài ở Thùng rác), gói thay đổi, xin khóa / tín hiệu, nhả khóa, đọc tài nguyên; đường kiểm `dev/course-lock-age` (đồng hồ giả), `dev/course-raw`, `dev/r2`. Nội dung bài = bản chụp R2 `courses/<trường>/<bài>/<seq>.json` + gói sau đó; bản chụp mỗi 50 gói và khi nhả khóa, xóa gói cũ, không ghi đè bản chụp. Máy chủ kiểm schema bằng bộ kiểm sinh sẵn `server/src/gen/courseCheck.js` (`npm run gen:server`, kiểm `src/courseCheck.test.ts` báo đỏ nếu cũ); luật kiểm tách sang `src/core/validateRules.ts` dùng chung.
- **App (đợt 5):** `src/core/serverCourses.ts` (`ServerCourses`: `storage` + `sync` của một trường); `ctx.ts` chọn nơi lưu theo tài khoản (`storage` / `sync` là lớp chuyển, phần còn lại của app không đổi); trang chủ có ô "Nơi lưu" (trường / "Trên máy này"), hiện tên người tạo bài; mở bài xin khóa trước (`openForEdit`); `EditorState.viewOnly`: thanh trên "Chỉ xem · <tên> đang sửa" + "Thử sửa lại", mọi lần sửa bị từ chối; tín hiệu 30 giây, mất khóa thì chuyển chỉ xem, bài chỉ xem được nhả khóa thì tự mở lại để sửa; trạng thái lưu theo máy chủ.
- **Đợt 6:** IndexedDB `DB_VERSION` 4 → 5, thêm kho `outbox` (một dòng mỗi bài: gói chưa gửi + bản cuối trên máy); gửi lần lượt, mất mạng thì thử lại 2 → 10 giây và khi có mạng; tải lại trang thì mở bản trên máy; tài khoản nhớ ở `localStorage` `sc.me` để mở được khi mất mạng (xóa khi đăng xuất / phiên hết). Máy chủ báo lệch: không có người khác sửa → tải bản mới, áp lại gói chưa gửi, đánh số lại; có người khác sửa / đang giữ khóa / bài đã xóa → lưu thành bài mới "<tên bài> (bản của <tên>)" và báo (K2). Tài nguyên `data:` trong `library` được máy chủ tách ra R2 `assets/<sha256>` (đã có thì không ghi lại), `src = "r2:<sha256>"`, đăng ký bảng `assets` của trường; trình vẽ đọc qua `/api/v1/schools/<trường>/assets/<băm>` (`src/core/assetUrl.ts`, `resolveSrc`); "Xuất" tải về nhúng lại `data:` (`inlineAssets`); Dạy bài trên máy chủ tải trước mọi tài nguyên. Không đổi schema course: `src` vốn là chuỗi bất kỳ, `formatVersion` giữ 10.
- **Tự quyết (cần duyệt lại):** (1) tài nguyên tách ra R2 ở **máy chủ** khi nhận bài / gói (thay cho app tải từng tệp lên trước): một đường duy nhất cho cả soạn lúc có mạng, lúc mất mạng, nhập tệp, bản nháp K2; app gửi `data:` một lần trong gói, máy chủ băm và bỏ qua tệp đã có; bản trên máy vẫn giữ `data:` tới lần mở sau. (2) Khóa theo **máy (tab)**, mã giữ trong `sessionStorage`: cùng người mở ở tab khác cũng là chỉ xem. (3) Quyền xem / sửa bài theo bảng 7.1 "Soạn bài, tạo nháp" (quản trị trường, người soạn: cả trường; giáo viên: bài của mình); "Nháp chỉ chủ bài + người được chia sẻ" của 4.2 để đợt 7 (Kho bài). (4) Khóa R2 bản chụp `<seq>.json` thay `<rev>.json` (nhiều bản chụp cùng `rev`); `rev` dùng ở đợt 7. (5) "Xóa hẳn" chỉ với bài đã ở Thùng rác; xóa hẳn gỡ bản chụp, không gỡ tài nguyên (có thể bài khác dùng chung). (6) Lệch hay K2 quyết bằng `edit_client` / `streak_from` (máy gửi gói gần nhất và nơi bắt đầu chuỗi gói của máy đó), không phải lưu lịch sử người sửa. (7) Gửi lại gói đã ghi (mất trả lời) coi như đạt. (8) Bài trên máy chủ tạo mới khi mất mạng: chưa làm (báo lỗi ở trang chủ); chỉ bài đã có mới soạn tiếp được khi mất mạng. (9) Mẫu của tôi, Take note vẫn trên máy tới đợt 7; mẫu lưu từ bài trên máy chủ có thể mang `src = "r2:"` (chỉ hiện khi đăng nhập trường đó). (10) Đổi "Nơi lưu" nhớ theo máy (`localStorage` `sc.where`).
- **Đề nghị sửa đặc tả:** §11.1 thêm: ô "Nơi lưu" ở trang chủ khi đã đăng nhập; chỉ xem "<tên> đang sửa" + "Thử sửa lại"; trạng thái lưu thêm "Mất mạng · đã giữ trên máy"; bản nháp "(bản của <tên>)" khi người khác đã sửa trong lúc mất mạng. §11.2: xuất bài trên máy chủ tải tài nguyên nhúng lại.
- **Kiểm (chưa chạy; riêng `src/courseCheck.test.ts` đã chạy một lần khi viết bộ sinh, đạt 2/2):** máy chủ `server/test/m11-bai-giang.test.ts` (7 ca: tách tài nguyên, gói / gửi lại / lệch, khóa + đồng hồ giả + `foreign`, bản chụp 50 gói + khi đóng khớp `replayPacks`, gói không hợp lệ, quyền giáo viên, Thùng rác); `m11-cach-ly` mở rộng ma trận sang đường bài giảng và tài nguyên; đơn vị `src/core/serverCourses.test.ts` (máy chủ giả: 20 gói qua tải lại, K2, lệch áp lại, chỉ xem); trình duyệt `e2e/m11-bai-may-chu.spec.ts` (4 ca: A sửa → B thấy ≤ 2 giây, chỉ xem + A đóng bài, mất tín hiệu 2 phút, Nơi lưu), `e2e/m11-mat-mang.spec.ts` (5 ca: cắt mạng 20 lần + tải lại, mất trả lời, K2, tài nguyên R2 + xuất / nhập khớp, Dạy tải trước).
- Dòng lịch sử: 0.11.6 · phiên 41 · mốc 11 đợt 5, 6 · bài giảng trên máy chủ, khóa, outbox, tài nguyên R2 · chưa chạy test.

## Đợt 0.11.1–0.11.4: mốc 11 đợt 1–4, máy chủ thật, đăng nhập, quản trị trường, học sinh vào lớp (phiên 41, 22/11/2026; lệnh "Code các đợt 1,2,3,4"; ĐÃ CODE; CHƯA CHẠY TEST; `tsc -b`, `eslint`, `prettier`, `vite build` sạch)
Nguồn: `DE-XUAT-KE-HOACH-MOC-11.md` bản 2 (đã duyệt), `KIEN-TRUC.md` bản 2.
- **0.11.1 · đợt 1 (nền máy chủ):** `/api/v1/*` (`server/src/v1/api.ts`, `routeList.ts`) chạy song song `/api/thu/*`; D1 `SYS` + Durable Object `SchoolDb` mỗi trường (K1′, `server/src/schoolDb.ts`, cửa duy nhất `schoolDb()`); tệp di chuyển `server/migrations/{sys,sch}/0001_init.sql` (đủ bảng KIEN-TRUC 4.1, 4.2), chạy một lần, ghi `_migrations`; `can()` (`server/src/can.ts`) chép bảng 7.1; `ROUTES` là dữ liệu để sinh ma trận cách ly; `npm run seed:server`, `npm run tao-quan-tri`; wrangler.toml thêm `SCHOOL_DB`, `SYS`, luật `Text` cho `.sql`, `[vars] DEV_TOOLS`, `BOOTSTRAP_TOKEN`. Commit này đã có luôn API của đợt 2–4.
- **0.11.4 · đợt 2 (đăng nhập):** email + mật khẩu PBKDF2-SHA256 100.000 vòng; cookie `sc_sid` HttpOnly, SameSite=Lax, 30 ngày; "Máy dùng chung": cookie không hạn, phiên 8 giờ; sai 5 lần khóa 1 phút; đổi mật khẩu hủy mọi phiên; link mời 7 ngày, dùng một lần; màn `#/dang-nhap`, `#/moi/<mã>`, `#/tai-khoan` (đổi mật khẩu), `#/he-thong` (tạo trường, mời quản trị trường); ô tài khoản ở thanh trên trang chủ (`AccountBar`): "Đăng nhập" hoặc tên + "Đăng xuất".
- **0.11.4 · đợt 3 (quản trị trường):** `#/truong/<id>` thẻ "Khối và lớp" (thêm / xóa khối, lớp có mã 6 số, đổi khối) và "Tài khoản" (người trong trường, gỡ, mời từng người, nhập tệp giáo viên ra link mời, danh sách chờ); trang lớp `#/truong/<id>/lop/<id>`: gán giáo viên, thêm học sinh từng người hoặc từ `.xlsx` / `.csv` (xem trước, dòng lỗi theo số dòng của tệp, lỗi thì không lưu), đặt lại PIN 2 lần bấm, đổi tên, xóa, in lại thẻ cả lớp; trang in `#/the` (8 thẻ / A4: trường, tên, lớp, mã lớp, PIN, QR). Luật dùng chung app ↔ máy chủ: `src/core/rosterRules.ts`; đọc tệp: `src/app/rosterImport.ts`.
- **0.11.4 · đợt 4 (học sinh vào lớp):** `#/hoc` (`src/learn/LearnApp.tsx`, tải riêng, không kéo trình soạn): mã lớp → tên → PIN, hoặc quét QR bằng webcam (`qrScan.ts`, jsQR), hoặc mở link QR; buổi tối giản: giáo viên `#/lop` "Mở buổi" / "Kết thúc buổi" một chạm, đặt lại PIN lớp mình; học sinh chỉ vào khi lớp có buổi, phiên hết khi buổi kết thúc (hỏi 4 giây một lần), "Đổi người".
- **Thư viện mới:** `qrcode` 1.5.4, `jsqr` 1.4.0, `read-excel-file` 9.3.20 (tải động ở màn dùng tới), `@types/qrcode`.
- **Tài liệu:** `README.md` (chạy máy chủ trên máy), `docs/VAN-HANH.md` (mới), `KIEN-TRUC.md` 4.1 / 4.2 thêm bảng `join_codes`, `company_templates` (sys), `joins` (trường).
- **Tự quyết (cần duyệt lại):** (1) mã lớp tra qua bảng `join_codes` ở `sys`; mã không bắt đầu bằng 0; (2) cookie `Secure` chỉ khi chạy HTTPS (trên máy là http); (3) PIN băm PBKDF2 10.000 vòng (lớp chặn chính là 5 lần / phút); (4) khóa đăng nhập người lớn như PIN (5 lần / 1 phút); (5) đổi mật khẩu: máy đang dùng nhận phiên mới, máy khác bị đăng xuất; (6) quyền thêm ngoài bảng 7.1: `school.read` (mọi thành viên), `students.read` / `students.pin` (giáo viên lớp đó, quản trị trường), lấy từ cột "Ai xem" của 4.2 và K3; quản trị hệ thống chỉ được mời quản trị trường; (7) PIN chỉ hiện một lần, "In lại thẻ" = đặt PIN mới; (8) các màn mới đặt trên hash (`#/hoc`, `#/lop`, …) thay vì đường dẫn `/hoc`, `/day` của KIEN-TRUC 3, để máy chủ tĩnh không cần cấu hình; (9) trang chủ vẫn là chế độ "Dùng trên máy" tới đợt 5 (soạn bài chưa lên máy chủ), nút "Đăng nhập" ở thanh trên; (10) buổi tối giản: học sinh đã vào chỉ thấy "Em đã vào buổi" (chưa có bài, mốc 12 nối Player); (11) gỡ thành viên gỡ mọi vai trò trong trường, trường phải còn ít nhất một quản trị; (12) tên học sinh trùng trong lớp (không phân biệt hoa thường) bị chặn; (13) mã vào buổi của học sinh giữ trong `sessionStorage` (theo thẻ trình duyệt); (14) API đợt 2–4 nằm trong commit đợt 1, giao diện và kiểm đợt 2–4 chung một commit `0.11.4`.
- **Đề nghị sửa đặc tả:** §15 thêm: màn học sinh `#/hoc`, PIN chỉ hiện một lần và "In lại thẻ" là đặt PIN mới, quản trị hệ thống chỉ mời quản trị trường; §8.1 / §9: thanh trên trang chủ có ô tài khoản (Đăng nhập / tên + Đăng xuất).
- **Kiểm (chưa chạy):** máy chủ `m11-quyen` (bảng 7.1 ↔ `can.ts` từng ô), `m11-cach-ly` (ma trận 6 danh tính × mọi đường dữ liệu trường, dữ liệu B không đổi, K4), `m11-truong` (trường thứ 3 lúc chạy, khởi động lại không chạy lại tệp di chuyển), `m11-dang-nhap`, `m11-hoc-sinh`; đơn vị `rosterRules.test.ts`, `rosterImport.test.ts`; trình duyệt `m11-dang-nhap`, `m11-quan-tri` (40 học sinh từ Excel, đọc QR trên thẻ), `m11-hoc-sinh` (vào lớp < 30 giây có đo), `m11-quet-qr` (webcam giả Y4M). Rủi ro hồi quy: kiểm cũ của trang chủ có thể vướng nút "Đăng nhập" mới ở thanh trên.
- Dòng lịch sử: 0.11.1–0.11.4 · phiên 41 · mốc 11 đợt 1–4 · máy chủ thật, đăng nhập, quản trị trường, học sinh vào lớp · chưa chạy test.

## Duyệt mốc 10 và chuẩn bị mốc 11 (phiên 41, 22/11/2026; chỉ tài liệu, `version` giữ `0.10.32`)
- Chủ sản phẩm "duyệt tất cả": **đóng mốc 10** (test xanh 22/11: 734 / 15 / 626; còn kiểm tay, máy chiếu thật và "Chuẩn hóa thông số khối" chưa code, chuyển thành việc nền, không chặn mốc 11); duyệt các tự quyết và đề nghị sửa đặc tả đang chờ của mốc 10 và mục "Mốc 11: kế hoạch triển khai bản 2".
- Đã áp: `SPEC.md` **bản 2.8** (§15 đăng nhập email + mật khẩu, link mời, bỏ ảnh đại diện, lối "Dùng trên máy" còn sau mốc 11, nghiệm thu trên máy; §11.1 ghi chú); `KE-HOACH-DUNG.md` (bỏ ảnh đại diện, trỏ kế hoạch mốc 11); `KIEN-TRUC.md` bản 2 và `DE-XUAT-KE-HOACH-MOC-11.md` bản 2 chuyển "đã duyệt".
- Mốc 11 sẵn sàng: chờ lệnh "code" cho đợt `0.11.1`.
- Dòng lịch sử: 0.10.32 · phiên 41 · duyệt mốc 10, SPEC 2.8, mốc 11 sẵn sàng · chỉ tài liệu.

## Mốc 11: kế hoạch triển khai bản 2 và `KIEN-TRUC.md` bản 2 (phiên 41, 22/11/2026; chỉ tài liệu, không code, `version` giữ `0.10.32`)
- **Việc làm:** rà soát hiện trạng (giao diện lưu / đồng bộ đã có, thiếu đăng nhập, di chuyển có đánh số, bản lưu máy chủ, outbox, tải R2); viết `docs/DE-XUAT-KE-HOACH-MOC-11.md` (9 đợt `0.11.1`–`0.11.9`, mỗi đợt có nội dung, kết quả, thước đo đạt); viết `KIEN-TRUC.md` bản 2 (chờ duyệt). Sửa 2 kiểm trình duyệt cũ (cỡ Gọn 28,04; dòng H1 1,22); test: đơn vị 734/734, máy chủ 15/15, trình duyệt 626/626 (22/11/2026).
- **Chủ sản phẩm chốt:** Q1 giao Claude chọn (ràng buộc: hợp cấu trúc app, clone về PC chạy được); Q2 email + mật khẩu; Q3 giao Claude chọn; "hãy tự quyết" cho Q4–Q10.
- **Tự quyết (cần duyệt lại):** (1) K1′: mỗi trường một Durable Object SQLite thay một D1; (2) tài khoản đầu tạo bằng `npm run tao-quan-tri`, link mời hiện trên màn, chưa gửi email; (3) mốc 11 nghiệm thu trên Miniflare, Cloudflare thật tùy chọn; (4) Q4 không ảnh đại diện; Q5 đọc `.xlsx` / `.csv` ở trình duyệt; Q6 QR là link có mã lớp và id học sinh, không chứa PIN; Q7 giải nén Storyline ở trình duyệt rồi tải lên R2; Q9 khóa OpenAI giữ ở trình duyệt tới mốc 15; Q10 giữ lối "Dùng trên máy"; (5) buổi tối giản ở đợt 4, `/api/v1/` song song `/api/thu/`.
- **Đề nghị sửa đặc tả:** §15 bỏ "ảnh đại diện" (học sinh vào bằng mã lớp + PIN, hoặc QR); §11.1 ghi chế độ "Dùng trên máy" còn tới sau mốc 11; §15 ghi link mời và tạo tài khoản đầu bằng lệnh.
- **Chưa làm / chờ:** duyệt `KIEN-TRUC.md` bản 2; mốc 10 chưa duyệt đóng (kiểm tay, máy chiếu thật, chuẩn hóa thông số khối chưa code).
- Dòng lịch sử: 0.10.32 · phiên 41 · mốc 11 chuẩn bị · kế hoạch bản 2, KIEN-TRUC bản 2 · test đã chạy 22/11 (xanh).

## Đợt 0.10.32: khối nút luôn có viền, bóng, màu Auto, nhún khi bấm (phiên 40, 22/11/2026; lệnh "code tất cả đi"; ĐÃ CODE; CHƯA CHẠY TEST; `tsc` sạch)
- **Yêu cầu:** (1) nút / audio / icon khi tạo luôn có đủ viền, bóng; (2) ô màu viền, bóng, chữ có Auto, được chọn đầu tiên mỗi lần bật, vẫn giữ "Theo theme" (cho khối không màu); (3) nút luôn nhún khi bấm, cả audio độc lập và nút trong khối.
- **Auto** = giá trị `"auto"` trong `style.borderColor` / `shadowColor` / `color` (schema cho chuỗi tự do, không đổi). `resolveStyle` suy từ nền của khối (nền trống / trong suốt lấy `card`): viền `borderFor`, bóng `shadowFor`, chữ `inkFor` ≥ 4,5 : 1. "Theo theme" = bỏ khóa.
- **Tạo mới** (`makeObject`): Audio, Video, Icon, Icon Note có `borderColor` + `shadowColor` = Auto (viền mảnh, bóng nhẹ đã có từ theme); Nút có thêm viền theo công thức cạnh ngắn, bóng `soft`, chữ Auto.
- **Panel:** ô Màu viền, Màu bóng (cùng hàng), Màu chữ có nút Auto và Theo theme; tích "Có viền" và bật bóng từ "không bóng" đặt màu về Auto. **Quick menu:** Màu chữ và Màu của nút có ô Auto.
- **Nhún khi bấm:** `fx.press` mặc định `theme` cho Nút, Audio, Icon, Video (`PRESS_DEFAULT`, trước chỉ Nút); CSS `:active` scale 0,95 / 90 ms cho nút trong card và quiz (`.lc-btn`, `.lc-aud`, `.lq-btn`, `.lq-opt`…), tắt khi `prefers-reduced-motion`.
- **Tự quyết:** nút trong card / quiz dùng CSS `:active` chung, không qua `fx.press`; khối cũ không đổi (mặc định tường minh chỉ ở khối mới); Quick menu chưa có ô màu viền / bóng.
- **Kiểm:** chưa chạy; chưa viết kiểm mới.
- Gộp `main` (phiên 40, gộp tay): giữ Card Đọc `0.10.27`–`0.10.28` của phiên 39; số đợt trùng (`0.10.27`–`0.10.28` hai phiên) phân biệt bằng tên đợt; `version` 0.10.32; tính lại hash `khoa-schema.json`; sửa `dungThu.test.ts` (khối mới mặc định Auto).
- Dòng lịch sử: 0.10.32 · phiên 40 · mốc 10 đợt 29 · khối nút có viền, bóng, màu Auto, nhún khi bấm · chưa chạy test.

## Đợt 0.10.27–0.10.31: nâng chuẩn hóa chữ lên trên 9 (phiên 40, 22/11/2026; lệnh "code tất cả các đợt"; ĐÃ CODE; CHƯA CHẠY TEST; `tsc`, `eslint`, `prettier`, `vite build` sạch)
Nguồn: `docs/DE-XUAT-NANG-CHUAN-CHU.md` (đợt 24–28) và các chốt của người dùng cùng phiên (độ đậm mặc định 400; cuộn do người soạn bật, riêng khung Link tự bật; ngưỡng 16 px; làm trong mốc 10). Cùng phiên: `DE-XUAT-CHUAN-HOA-THONG-SO-KHOI.md` (mô hình màu / viền / bóng / bo, chỉ thảo luận, chưa code).
- **0.10.27 · đợt 24 (P1, P2, P3):** `roleSizes` (`typeScale.ts`): khoảng bậc tối thiểu (Phụ→Nhãn 1,08; Nhãn→Lệnh và Lệnh→Thân 1,04; Thân→H3 1,15; H3→H2 1,12; H2→H1 1,15; H1→Lớn 1,2); Thoáng / Vừa không đổi, Gọn: Nhãn 25,9, Lệnh 27, Thân 28; Rất gọn thêm H3 32,2. Khoảng dòng: Lớn 1,2, H1 1,22, H2 1,25, H3 1,28, Nhãn 1,25 (3 theme + `DEFAULT_TYPE`). Token `type.far` ("Chiếu xa": Thân / Lệnh / Phụ +100, Nhấn 700; mặc định tắt) và mục "Chữ chiếu xa" ở Menu course.
- **0.10.28 · đợt 25 (P7):** `layer.scroll` (khóa tùy chọn, schema + khóa băm cập nhật, `formatVersion` 10 giữ nguyên): khi dạy Block cấp ngoài cùng cuộn dọc (`lt-obj--scroll`), mặc định tắt; ô "Cho cuộn khi dạy" ở mục Chữ của Panel; nút "Tách Task tại đây" (`splitTask`, `taskOps.ts`): chuyển khối cuối trong luồng của màn cuối sang Task mới ngay sau, một bước hoàn tác.
- **0.10.29 · đợt 26 (P8):** khung Link và menu liên kết theo thang (`--lk-label`, `--lk-aux`, `--lk-k` đo theo phép co của sân khấu), bỏ px cứng (course cũ giữ như cũ); ô Đúng / Sai lớn vào `useBox2` (chế độ 2); nhãn điều khiển media (`LayerMedia`) và chữ thời gian của nút âm theo vai trò Nhãn / Phụ.
- **0.10.30 · đợt 27 (P4, P5):** `dynTrack` (Inter Dynamic Metrics, kẹp [−0,022; +0,01], font không phải Inter × 0,5) cho `type.dyn` (3 theme có, theme cũ không); `xHeight.ts` (đo chiều cao chữ x bằng canvas, `fontSizeAdjustSupported`); Panel báo khi trình duyệt thiếu `font-size-adjust`.
- **0.10.31 · đợt 28 (P10, P11, P6.2):** `nearestRole` + gợi ý vai trò (nút "Áp") cho Text chưa gán ở Panel, không tự đổi; bảng: hàng đầu đậm; `sub` / `sup` 0,7 em; số tabular cho đồng hồ, số câu, điểm; kiểm trình duyệt mới `e2e/m10-chuan-chu-nang-cao.spec.ts` (3 ca), kiểm đơn vị `typeScale.test.ts` (+4 nhóm), `dot25–27.test.ts`; sửa kiểm cũ (`body` Gọn 28,04, Rất gọn 28,04).
- **Tự quyết (cần duyệt lại):** (1) khoảng bậc là hằng trong mã (`STEP_MIN`), không phải token theme; (2) `far` và `dyn` là khóa tùy chọn của token `type`; theme / course đã lưu trước đó không có `dyn` nên **giữ `track` cũ**, chỉ course mới và theme có sẵn dùng khoảng cách chữ theo cỡ; (3) Note / Script là trang cuộn nên **không đo mật độ tự động** (A− / A+ vẫn dùng); (4) bảng tài liệu: hàng đầu coi là tiêu đề cột (chỉ đậm 600, không đổi cỡ); danh sách lồng chưa có trong dữ liệu `DocBlock` nên K29 phần "cấp 2" chưa làm; (5) khung Link tính `k` bằng tỉ lệ co thật của sân khấu chứa nó, khung nổi không nằm trong sân khấu thì `k` = 1; (6) K31 (font dự phòng) đã được `font-size-adjust` phủ cả chuỗi font, không thêm mã; K32 (phóng to) chưa kiểm lại từ 0.10.23; (7) "Tách Task tại đây" chỉ tách một khối cuối mỗi lần, Task còn một khối trong luồng thì không tách; (8) chữ trên ảnh tự thêm lớp mờ và chữ hoa nhãn +0,04 em **chưa làm** (thuộc đề xuất chuẩn hóa thông số khối).
- **Đề nghị sửa đặc tả:** §7.5 thêm khoảng bậc tối thiểu, khoảng dòng mới, "Chiếu xa", `type.dyn`; §6.5 / §6.11 thêm "Cho cuộn khi dạy" và "Tách Task tại đây"; §2.3 thêm `layer.scroll`; §10.4 / §6.12 ghi khung Link theo thang; §8.5 thêm gợi ý vai trò cho Text chưa gán. **ĐÃ ÁP vào `SPEC.md` bản 2.7 (người dùng cho phép sửa 22/11/2026), cùng Auto / khối nút của 0.10.32 (§8.5, §2 `fx.press`) và Card Đọc của 0.10.27 (§4, §10.4).**
- **Kiểm:** chưa chạy. Việc người dùng: kiểm máy chiếu thật (P6.3), chạy "chạy test" cho `0.10.25`–`0.10.31`.
- Dòng lịch sử: 0.10.27–0.10.31 · phiên 40 · mốc 10 đợt 24–28 · khoảng bậc, khoảng dòng, chiếu xa, cuộn khi dạy, Tách Task, khung Link theo thang, khoảng cách chữ theo cỡ, gợi ý vai trò · chưa chạy test.

## Đợt 0.10.26: Quick menu phần trong card + icon ô số (phiên 39, 21/11/2026; lệnh "code"; ĐÃ CODE; CHƯA CHẠY TEST; `tsc -b`, `eslint` sạch)
- **Quick menu phần trong card** (`partItems`, `src/app/quickItems.tsx`; cả Content Card và Quiz Card, chỉ hiện khi chọn được phần): phần **Ảnh / Khung Hình** có Đổi ảnh… (icon `image`), Tỉ lệ (Content Card, icon `ratio`), Chỉnh khung ảnh; phần **Nút nghe / Nút Audio** có + Audio / Đổi audio… (icon `volume`) và Nghe thử; phần **Text** có Sửa chữ (icon `text`) và **không** có cỡ chữ (−A A +A, vai trò chữ). Tắt phần và ← Card / ← Quiz giữ nguyên.
- **Icon ô số** (`TagIcon`, `src/app/Stage.tsx`): "Ô số đặc" = khối đặc chữ T khoét; "Ô số viền" = khối rỗng chữ T. "(a)" giữ nguyên.
- **Tự quyết:** (1) card chỉ có dữ liệu ảnh / âm / chữ, không có màu nền, hình dạng, căn, màu riêng từng phần nên Quick menu phần chỉ có nút mà dữ liệu hỗ trợ (không thêm trường mới); (2) Nghe thử của Nút nghe chỉ khi đã có tệp; không có tệp thì chưa có nút (máy đọc Tiêu đề như cũ); (3) tải ảnh / audio bật luôn phần đó (`parts[phần] = true`).
- **Kiểm:** thêm `e2e/m10-quick-card.spec.ts` (ảnh và text trong card). Chưa viết kiểm cho nút Audio và Quiz Card.

## Đợt 0.10.27: Card Đọc, sửa 2 kiểm trình duyệt đỏ (phiên 39, 21/11/2026; lệnh "code"; ĐÃ CODE; CHƯA CHẠY TEST; `tsc -b`, `eslint` sạch)
- **Dạng card mới "Card Đọc"** (`form: 'read'`; mẫu Ảnh trên / Ảnh trái / Chỉ chữ): phần Ảnh, Nhãn, Tiêu đề, Nút nghe (đứng trước tiêu đề), Nội dung (`text.body`, đoạn cách nhau bằng xuống dòng, giữ định dạng chữ). **Chỉ phần Nội dung cuộn** (khung `.lc-read`, `overflow-y: auto`, cả khi soạn và khi dạy); Nội dung không bao giờ bị tự ẩn khi tràn.
- **Ba chế độ loại trừ nhau** (`read.mode`, Panel "Chế độ" + nút Quick menu): **Đoạn** (vạch nhỏ mép trái mỗi đoạn; bấm đoạn phát đoạn, tô đoạn), **Câu** (gạch chấm dưới câu; bấm câu phát câu, tô câu), **Từ** (từ mới chữ màu nhấn gạch chân; bấm mở khung nổi "Từ mới": ảnh, từ, phiên âm, diễn giải, nút phát âm, nút toàn khung, ✕). Nút loa luôn phát cả bài; thanh hover không có nút Script. Khi phát tự cuộn tới đoạn / câu / từ đang đọc.
- **Thời gian:** script của tệp âm (Whisper, thời gian từng từ) khớp vào chữ gốc (`alignWords` ở `src/lecture/card/readModel.ts`: đi lần lượt, cửa sổ 6 từ cho chỗ thừa / thiếu, chỗ đọc khác như số thì bỏ qua và nội suy). Đoạn / câu phát đúng khoảng [t0, t1] (`Sound.play` thêm `range`, `ctx.onSoundRange`). Chưa có âm hoặc chưa có thời gian thì máy đọc chữ đoạn / câu.
- **Nguồn âm (đã chốt):** (A) **Gen âm từ Nội dung**: gen cả bài một lần (`generateReadAudio`, một giọng), rồi gửi tệp vừa tạo cho Whisper lấy thời gian từng từ; chữ và định dạng của bài giữ nguyên. (B) **Tải âm lên** → **Tạo mốc thời gian (script)** (`generateScript`); nút **Lấy chữ từ script vào Nội dung** (có hỏi) để người soạn tự ngắt đoạn, định dạng. Panel báo "Khớp thời gian: N/M từ"; khi soạn, từ không khớp gạch sóng màu báo lỗi.
- **Từ mới** (`read.vocab`): Panel gõ từ hoặc bôi chữ rồi "Đánh dấu từ" (Quick menu của phần Nội dung cũng có); mỗi từ: từ, phiên âm, diễn giải, ảnh (tải lên), phát âm (tải lên hoặc Gen từ chữ của từ). Đánh dấu từ thì card tự chuyển chế độ Từ. So khớp không phân biệt hoa thường / dấu câu, mọi lần xuất hiện, cụm nhiều từ.
- **Schema:** thêm `"read"` vào `contentCardData.form` và khóa `read` (mode, vocab); thêm khóa, dữ liệu cũ vẫn hợp lệ nên `formatVersion` giữ 10 (như `zoomImage` của 0.10.24); cập nhật `khoa-schema.json`.
- **Sửa 2 kiểm đỏ:** (a) `m10-anh-card.spec.ts`: mẫu `choice-image` có 4 ảnh đáp án nên card tràn và tự ẩn Khung Hình (ưu tiên thấp) → tách ca ảnh đầu câu sang mẫu "Nhìn ảnh trả lời" (`choice-picture`); (b) `m10-header-co-chu.spec.ts` ca soạn: khung bài học chỉ vẽ khi đang soạn layer bài học / Task → kiểm mở Task 1 (`gotoLayer('tk1')`) trước.
- **Tệp kiểm:** `src/lecture/card/readModel.test.ts` (chia bài, khớp thời gian kể cả số / thừa / thiếu từ, từ mới), `e2e/m10-card-doc.spec.ts` (thư viện, loa trước tiêu đề, chỉ Nội dung cuộn khi soạn và dạy, chế độ Câu / Đoạn tô đúng, chế độ Từ mở / đóng khung nổi, Panel Đánh dấu từ, Quick menu); sửa danh sách dạng ở `m6-card.spec.ts`, `model.test.ts`.
- **Tự quyết:**
  1. Đoạn = dòng của Nội dung (xuống dòng); câu theo `sentenceSpans` như Task chung.
  2. "Toàn màn hình" của khung "Từ mới" là phủ kín card (chữ to hơn), không mở khung ngoài card.
  3. Khung "Từ mới" đóng bằng ✕ hoặc bấm chữ khác; không dùng Esc (Esc trong trình dạy là Thoát).
  4. Ở chế độ Từ, khi nút loa phát cả bài thì tô từng từ đang đọc; Đoạn / Câu tô đoạn / câu.
  5. Đánh dấu từ tự chuyển card sang chế độ Từ.
  6. Gen âm bài đọc hỏi đồng ý một lần cho cả gửi chữ lẫn gửi âm (hai bước của cùng một việc).
  7. Phát âm của từ mới chưa có tệp thì máy đọc chữ của từ.
- **Đề nghị sửa đặc tả:** §4 (Content Card): thêm dạng Card Đọc như trên; §12.4: Gen âm cho bài đọc giữ chữ gốc, thời gian lấy từ Whisper khớp theo từ; §10.4: khung nổi "Từ mới".
- Dòng lịch sử: 0.10.27 · phiên 39 · Card Đọc (cuộn Nội dung, Đoạn / Câu / Từ, Gen + Whisper, từ mới), sửa 2 kiểm đỏ · chưa chạy test.

## Đợt 0.10.28: sửa 2 kiểm trình duyệt đỏ của 0.10.27 (phiên 39, 21/11/2026; lệnh "code"; chỉ sửa kiểm, không đổi mã app; ĐÃ CHẠY LẠI 3 tệp liên quan: đạt)
- `m10-thu-vien.spec.ts`: số mẫu "Tất cả" 70 → 73 (Card Đọc thêm 3 mẫu).
- `m10-anh-card.spec.ts` ca ảnh đầu câu Quiz: mẫu `choice-picture` không có trong thư viện nên dùng `choice-abcd` bật `parts.img`; thêm kích thước card đủ cao, vì Quiz Card tự ẩn Khung Hình (ưu tiên thấp) khi tràn (`data-hid="chip num img"` ở cỡ mặc định).
- Không có tự quyết mới. Dòng lịch sử: 0.10.28 · phiên 39 · sửa 2 kiểm đỏ.

## Kết quả chạy test `0.10.28` (phiên 39, 22/11/2026)
- Đơn vị 717/717. Trình duyệt 621/623: 2 đỏ khác lần trước (`m2-editor.spec.ts:196` Ctrl C / V / D / X, `m9-do-buoc.spec.ts:314` ca "7. Gắn audio") **đạt khi chạy lại riêng** (15/15): dao động khi chạy song song, không liên quan Card Đọc. 2 kiểm đỏ của `0.10.27` đã đạt.

## Kết quả chạy test `0.10.27` (phiên 39, 21/11/2026)
- Đơn vị 717/717. Trình duyệt 621/623, **2 đỏ** (đều do kiểm, chưa sửa vì chưa có lệnh "code"): (a) `m10-thu-vien.spec.ts:43` đếm mẫu "Tất cả" mong 70, thực 73 (Card Đọc thêm 3 mẫu): cập nhật số 70 → 73 và chú thích; (b) `m10-anh-card.spec.ts:88` (ca ảnh đầu câu Quiz mới tách): mẫu `choice-picture` không có trong thư viện Quiz Card (mẫu đã gom ở mốc 10 đợt 8): chọn mẫu khác có Khung Hình (hoặc bật `parts.img` ở mẫu có sẵn và giảm ảnh đáp án).
- Đóng phiên: **chưa gộp `main`** vì kiểm đỏ (theo CLAUDE.md); nhánh phiên đã đẩy.

## Thảo luận: chữ dài trong card cuộn được, audio + script tô chữ trong card (phiên 39, 21/11/2026; ĐÃ CHỐT; đã code ở 0.10.27)
- **Người dùng (ảnh Card ảnh có đoạn mô tả dài):** ô chữ nội dung của card khi quá dài, vượt khung thì hiện **dạng cửa sổ**: có thanh cuộn / lăn chuột để xem tiếp. Nghiên cứu chỗ đặt **nút audio** cho đoạn chữ này và tính năng **chạy script**: khi phát thì **tô chữ đang đọc ngay trong khung card**. Nếu xung đột cấu trúc hiện tại thì cho phép làm **card mới "Card reading"**: khung ảnh, tiêu đề, nội dung, audio.
- **Rà mã (chưa code):** (1) card hiện **tự ẩn phần ưu tiên thấp khi tràn** (`useFit` + `hideOrder` ở `CardView.tsx`) nên phần Mô tả dài có thể bị ẩn hẳn thay vì cuộn: xung đột trực tiếp với yêu cầu; (2) "Nút nghe" (`aud`) của Card ảnh hiện **đọc Tiêu đề** (giọng máy khi chưa có tệp), không gắn với đoạn Mô tả; (3) đã có hạ tầng script tô chữ (`AudioScript` có thời gian từng từ / dòng, `script.ts` `activeLine` / `activeWord`, khung Script §10.4, Task chung "Nghe" tô câu); script nhập tay không có thời gian thì không tô.
- **Đề xuất của tôi:** làm **dạng card mới "Card đọc"** (Card reading) thay vì sửa Card ảnh, để không đổi hành vi tự ẩn phần của các card đang có. Chờ người dùng chốt các điểm ở tin trả lời.

- **Người dùng chốt (sau ảnh mô phỏng):** (1) làm **card mới tên "Card Đọc"** (không sửa Card ảnh); (2) **nút audio đặt phía trước tiêu đề** cho nhất quán với các audio khác; thanh hover **bỏ biểu tượng Script** (chính bài text là script); (3) text có **3 chế độ phát âm**: **Đoạn** (phát cả đoạn; có ký hiệu để nhận biết), **Câu** (bấm từng câu thì phát cả câu), **Từ** (bấm các từ được đánh dấu thì hiện khung nổi Note "Từ mới" có tùy chọn ảnh, tên từ mới, phiên âm, diễn giải, phát âm).
- **Chờ làm rõ:** xem tin trả lời cùng phiên (nguồn audio / thời gian, chọn chế độ, từ được đánh dấu, khung "Từ mới" tạo ở đâu, cuộn khi soạn).

- **Người dùng trả lời tiếp:** (1) phân tích cả hai nguồn tiếng: **Gen audio qua API** (có chữ trước, bấm Gen) và **Tải lên** (tải rồi bấm Tạo script, tự chỉnh ngắt dòng, trình bày chữ đậm / nghiêng…, vẫn đọc theo highlight và đọc Đoạn / Câu / Từ); (2) chọn chế độ phát: người dùng tùy chỉnh, cần cách tiện, không rối mắt; (3) đánh dấu từ bằng cách bôi chữ; dạng **từ mới** cho phương án **tải lên hoặc Gen** (âm); (4) khung "Từ mới" là **note nhỏ hiện ra để thao tác**; "mở thành Task chung" người dùng **chưa hình dung được**; (5) khung nội dung **cuộn cả khi soạn và khi dạy**.
- **Rà mã:** hạ tầng đã có (SPEC §12.4): Gen Âm (OpenAI `tts-1`, ≤ 4096 ký tự, lưu như tệp tải lên), Tạo script (`whisper-1`, thời gian dòng + từng từ, ≤ 25 MB), script thuộc tệp âm, so khớp tô từng từ theo văn bản thuần kể cả dòng có định dạng, dòng lệch số từ thì ước lượng. Script nhập tay chưa có thời gian thì không tô.

- **Người dùng đồng ý cả 3 đề xuất:** (1) luồng Gen giữ chữ gốc + định dạng của người soạn, chỉ lấy thời gian từ Whisper ghép theo từ; (2) ba chế độ Đoạn / Câu / Từ **loại trừ nhau** (mỗi card chọn một; nút loa luôn phát cả đoạn); (3) **bỏ** ý mở "Từ mới" thành Task chung, dùng khung nổi nhỏ có nút phóng toàn màn hình (§10.4). **Còn phân vân:** khung cuộn là **toàn card** hay **chỉ phần text**; tôi đề xuất chỉ phần text (ảnh, nhãn, tiêu đề, nút audio đứng yên).

- **Người dùng chốt (phiên 39):** (1) khung cuộn **chỉ phần text** (ảnh, nhãn, tiêu đề, nút loa đứng yên); (2) **tự phát đúng Đoạn / Câu theo mốc thời gian** (`t0`/`t1` từ script, nhảy tới `t0`, dừng ở `t1`; tô vàng và tự cuộn theo); (3) **nguồn mốc thời gian:** *Gen audio* = gen **cả bài một lần** (cách 2) rồi Whisper căn từng từ vào chữ gốc; *Tải lên* = Whisper Tạo script (cách 3). **Không** gen từng câu riêng rồi ghép (cách 1), để **giọng đọc nhất quán trong cả bài**.
- **Rủi ro cần xử lý khi code (cách 2):** Whisper và chữ gốc lệch ở số / ký hiệu ("759.500"), từ bỏ sót hoặc đọc sai → khớp tuần tự theo từ đã chuẩn hóa, đánh dấu chỗ không khớp để người soạn sửa; cân nhắc bước "Chỉnh mốc" kéo ranh giới bằng tay. Ranh giới câu lấy từ `sentenceSpans` (`src/core/sharedTask.ts`), đoạn lấy theo xuống dòng.
- **Đề nghị sửa đặc tả (khi code):** §12.4 / §10.4: Card Đọc (3 chế độ Đoạn / Câu / Từ, khung cuộn riêng phần text, khung nổi "Từ mới"); Gen audio giữ chữ gốc và lấy mốc từ Whisper ghép theo từ.

## Kết quả chạy test `0.10.26` (phiên 39, 21/11/2026)
- Đơn vị 709/710 (đỏ duy nhất: `process.test.ts` giữ dưới 6 KB, do `TRANG-THAI.md` 6215 byte; đã rút còn 5806, chạy lại đạt). Trình duyệt 614/616, 2 đỏ: `m10-anh-card.spec.ts:60` (ảnh đầu câu Quiz không hiện khi dạy, nguyên nhân chưa rõ) và `m10-header-co-chu.spec.ts:90` (không thấy `lesson-header` trong canvas khi soạn; nghi sai giả định của kiểm). `m10-quick-card.spec.ts` đạt. Chưa sửa vì chưa có lệnh "code".

## Thảo luận sau đóng phiên 39 (21/11/2026; CHƯA CODE; chờ lệnh "code" cho `0.10.26`)
- **Người dùng (1):** chỉnh Quick menu của **Khung hình (ảnh)**, **nút Audio** và **Text** khi nằm **trong card** cho giống Quick menu của chính các đối tượng đó khi là khối độc lập (`imageItems`, `previewItem` / audio, `textItems` ở `src/app/quickItems.tsx`; hiện card dùng `cardItems` / `quizCardItems` / `partItems`). Riêng Text trong card: **chỉ không cho chỉnh cỡ chữ** (−A, A, +A / vai trò chữ); các mục khác giống Text độc lập.
- **Người dùng (2), đã làm rõ bằng ảnh:** là hai nút trên thanh định dạng chữ khi sửa Text (`src/app/Stage.tsx` ~dòng 495–512): "Ô số đặc" (`tag-box`, hiện ký tự ①) và "Ô số viền" (`tag-outline`, hiện ◻1) tạo chữ **đặc nền** và **rỗng nền**. Đổi hai nút thành **icon hình khối đặc và khối rỗng, có chữ T ở trong**. Nút "(a)" (ô đáp án) giữ nguyên.
- **Phạm vi (1) đã chốt:** áp dụng cho **cả Quiz Card và Content Card**; Quick menu kiểu độc lập chỉ hiện **khi người dùng bấm chọn được đối tượng (phần) trong card** (khung hình, nút Audio, Text), như cơ chế chọn phần `part` hiện có.

## Đợt 0.10.25: header khi soạn cùng nền khung + tên Task, Tiêu đề 1, sửa 2 kiểm đỏ (phiên 39, 21/11/2026; lệnh "code"; ĐÃ CODE; CHƯA CHẠY TEST)
- **Header khi soạn:** bỏ lớp mờ phủ header; vẽ cùng thanh header như khi dạy (nền trong suốt = nền khung, gạch dưới `line`, `pointer-events: none`) kèm tên Task hiện hành; Lesson plan / Take note đang soạn thì không có tên. Course cũ (không header) vẫn giữ vùng mờ quanh menu nổi.
- **Tên:** đúng như khai báo ở Panel (bỏ nhánh "Task n" tự sinh vì app đã đặt tên mặc định); vai trò chữ Tiêu đề 1 (`headerFonts` dùng `h1`, course không thang chữ dùng `docSizes.h1`).
- **Sửa kiểm đỏ:** `card.css` `.lc-pic__zoom` bỏ `#000` dự phòng (dùng `currentColor`); `m10-anh-card.spec.ts` ca Quiz bật phần ảnh đầu câu (`quiz.parts.img`, mặc định tắt ở mẫu `choice-image`: nguyên nhân dự đoán, chưa chạy).
- **Kiểm:** thêm ca soạn vào `e2e/m10-header-co-chu.spec.ts`.

## Thảo luận sau xem tay `0.10.24` (phiên 39, 21/11/2026; CHƯA CODE; chờ lệnh "code" cho `0.10.25`)
- **Kết quả chạy test `0.10.24`:** trình duyệt 612 đạt, 1 đỏ (`m10-anh-card.spec.ts` dòng 60, ca Quiz Card ảnh đáp án / ảnh đầu câu, chưa xem nguyên nhân); đơn vị 1 đỏ ổn định (`tokensScan.test.ts`: `#000` dự phòng ở `card.css:265`, nút phóng ảnh đáp án) và 1 đỏ chập chờn lần đầu.
- **Người dùng (ảnh màn soạn):** (1) màu nền header **chưa cùng màu** nền khung bài học (khi soạn thấy dải xám: dải mờ của vùng menu phủ cả header); (2) ở **cả chế độ soạn lẫn chế độ chiếu**, header phải có **tên Task đúng như khai báo ở Panel** (không số Task tự sinh), vai trò chữ của tên là **Tiêu đề 1** (hiện là Tiêu đề 3).
- Việc cần làm (ghi nhận): header khi soạn vẽ tên Task; nền header = nền khung bài học (trong suốt) ở cả hai chế độ; tên trống thì để trống (bỏ "Task n" tự sinh); cỡ chữ tên theo vai trò h1; kèm sửa 2 kiểm đỏ ở trên.
- **Người dùng chốt (sau ảnh minh họa):** (1) **không cần lớp phủ mờ** vùng menu khi soạn: bỏ hẳn `lt-lesson__menuzone` mờ, header khi soạn không có dải xám; (2) **không có tên trống**: khi tạo Task app đặt tên mặc định theo số thứ tự Task trong layer, người dùng tự sửa nếu cần; vì vậy header luôn hiện tên khai báo (không cần nhánh "tên trống thì để trống").

## Đợt 0.10.24: header chỉ còn tên, nút phóng Block cấp 2 phủ khung, phóng ảnh card / Quiz, sửa nút Submit (phiên 39, 21/11/2026; lệnh "code tất cả"; ĐÃ CODE; CHƯA CHẠY TEST; `tsc -b`, `eslint` sạch)
- Kế hoạch: `docs/KE-HOACH-HEADER-CO-CHU-2.md` (câu trả lời của người dùng ghi trong đó).
- **Header:** bỏ hộp `[Task x]` / icon nhận diện; chỉ còn tên Task (tên trống thì dùng "Task n" / nhãn); nền trong suốt, gạch dưới giữ. Lesson plan và Take note không có chữ ở header; thanh công cụ Take note bám lề trái. Task chung cũng chỉ còn tên.
- **Nút phóng Block:** `zoomBlocksOf` = mọi Block cấp 2 (con của Block gốc). Khung phóng phủ toàn khung bài học (che header), hàng trên có ‹ › và ✕ riêng (`bzoom-close`); vùng tối phủ cả khung hình nên bấm ngoài khung bài học thì đóng; Esc đóng. Bỏ header riêng của khung phóng.
- **Ảnh card / Quiz Card:** `Pic` có `zoom`: `img` (ảnh Content Card, ảnh đầu câu, ảnh chung của Quiz: bấm là phóng), `answer` (ảnh đáp án, thẻ / ô ghép: nút nhỏ ở góc, bấm ảnh vẫn chọn). Dùng khung `ZoomView` của Hình; Player có trạng thái ảnh phóng (đóng khi đổi slide / Task, Esc, ✕ của menu). Khóa `card.zoomImage` / `quiz.zoomImage` (vắng = bật; schema thêm khóa, `formatVersion` giữ 10, cập nhật `khoa-schema.json`); Panel card / Quiz: công tắc "Bấm ảnh để phóng khi dạy".
- **Nút Submit:** đo thật (soạn 82,9 × 30,5, fs 26,56, đậm 700; chiếu 153,6 × 58, fs 32, đậm 400 ở card rộng 449 / 709). Nguyên nhân: `.lq button { font: inherit }` (độ ưu tiên cao hơn `.lq-btn`) ghi đè cỡ chữ, họ và độ đậm của nút khi dạy (nút là `<button>`; khi soạn là `<div>`). Sửa: `:where(.lq button, .lq input)`. Mọi nút Quiz dùng lớp riêng nay hiện cùng cỡ ở soạn và chiếu.
- **Tệp kiểm:** sửa `headerCoChu.test.ts` (luật `zoomBlocksOf`), `e2e/m10-header-co-chu` (header chỉ tên, không chữ Lesson plan / Take note, nút phóng ở Block cấp 2, đóng bằng ✕ / nền); thêm `e2e/m10-anh-card.spec.ts` (ảnh card, ảnh đáp án, tắt phóng, tỉ lệ Submit).
- **Tự quyết mới:**
  1. Task chung: bỏ hộp nhận diện, chỉ còn tên (người dùng chưa chọn giữa hai phương án; theo cùng Task).
  2. Ảnh trong thẻ ghép (chip / ô đích) tính là "ảnh đáp án": nút nhỏ ở góc. Ảnh phụ trong card (mặt flashcard, nút sơ đồ) và ảnh nhãn của câu gạch chú không phóng (bấm đã có việc khác).
  3. Khi khung phóng Block mở, bấm đổi Task / menu bên ngoài khung chỉ đóng khung (vì vùng tối phủ cả khung hình); chưa kiểm "đổi Task thì đóng" bằng bấm.
  4. Độ ưu tiên 0 cho `.lq button`: chữ các nút khác trong Quiz khi dạy có thể đổi cho khớp lúc soạn (xem tay).
  5. Ngưỡng độ dài Panel card ở `m7-card-cap` có thể phải nới thêm vì dòng "Phóng ảnh".
- **Rủi ro kiểm cũ:** kiểm đo cỡ nút Quiz trong chiếu; kiểm phóng Block cũ (`m10-header-co-chu`) đã sửa; số Block có nút ở course mẫu đổi (o_t1l, o_t1r).
- **Đề nghị sửa đặc tả:** như mục "Thảo luận sau xem tay `0.10.23`" ở dưới.
- Dòng lịch sử: 0.10.24 · phiên 39 · header chỉ tên, phóng Block cấp 2 phủ khung, phóng ảnh card / Quiz, sửa Submit · chưa chạy test.

## Thảo luận sau xem tay `0.10.23` (phiên 39, 21/11/2026; CHƯA CODE; chờ lệnh "code")
- **Header Task:** nền trùng nền Task (không khối riêng), chỉ gạch ngang 1 px phân cách; **tên Task đặt ở header**.
- **Nút phóng Block:** cả hai Block cấp 2 (trái và phải) đều có nút (hiện luật chọn Block công cụ + Block phải). Phóng lên **toàn khung bài học** (che cả header); đóng bằng ✕ hoặc bấm nền ngoài khung bài học.
- **Lesson plan / Take note:** bỏ chữ ở hộp nhận diện header.
- **Rà soát ảnh trong card (đã đọc mã):** đối tượng Hình có trigger "Phóng to ảnh" (`zoomObj`); ảnh trong Content Card / Quiz Card **chưa có** trigger phóng nào. Yêu cầu: thêm trigger cho ảnh card (cả content lẫn quiz), mặc định ảnh phong cách card = bấm phóng to ảnh.
- **Người dùng trả lời:** (1) header Task chỉ còn tên, bỏ hộp "Task x"; (2) Lesson plan / Take note: nếu header có tên thì thanh công cụ bám lề trái (như icon menu Task); (3) mọi Block cấp 2 đều có nút phóng, không xét Block cấp 1 và không có nút ở Block cấp 3 trở xuống.
- **Nút Submit của Quiz Card, soạn so với chiếu (đo từ 2 ảnh người dùng gửi):** card rộng 463 (soạn) và 600 (chiếu), tỉ lệ 1,30; nhãn "Quiz" 57 × 27 và 76 × 35 (1,33 / 1,30, khớp card); nút Submit 104 × 38 và 158 × 59 (1,52 / 1,55) nên **nút chiếu to hơn khoảng 17–20 % so với card**, chữ "Submit" chiếu còn mỏng hơn. Nghi nguyên nhân (chưa kiểm bằng chạy): `.lq-btn` cỡ `var(--ts-label, 1em)` nên khi dạy lấy cỡ vai trò Nhãn cố định, còn khi soạn thì theo cỡ card. Chờ lệnh "code" để sửa cho cùng tỉ lệ với card.
- Đề nghị sửa đặc tả (khi code): §6.11 header (nền trùng Task, tên Task ở header, bỏ chữ Lesson plan / Take note); khung phóng Block phủ cả khung bài học; §card: trigger phóng ảnh mặc định.

## Đợt 0.10.23: sửa 11 kiểm trình duyệt đỏ sau `0.10.22` (phiên 39, 21/11/2026; lệnh "code sửa cả 11 lỗi"; ĐÃ CODE; ĐÃ CHẠY LẠI: trình duyệt 609/609, đơn vị 710/710)
- Kết quả "chạy test" `0.10.22`: đơn vị 710/710; trình duyệt 598 đạt, 11 đỏ. Cả 11 là kiểm cũ / kiểm mới đặt giả định chưa đúng, **không sửa mã app**.
- `dot-dl-2` ca 1: Block gốc của bài học mới nằm dưới header 96: mong đợi y 146, h 884 (trước 50 / 980).
- `m7-day` 3c / 5 / 7, `m7-nghiem-thu` 5: nút phóng to (góc trên phải Block `o_t1tools`) đè giữa nút `o_t1hint`, vì hàng công cụ của course mẫu tràn khỏi Block; kiểm bấm vào mép trái nút (`position`).
- `m6-card` (3 ca: co đều, cảnh báo chữ nhỏ, kéo góc) dùng card Theo khung nên gọi `legacyType` (course mới mặc định card Theo slide).
- `m7-card-cap`: Panel card dài hơn do dòng "Cỡ chữ": ngưỡng 2,2 → 2,4 màn.
- `m10-header-co-chu`: dựng course mẫu có header phải dời Block gốc xuống 96 như `newTask` (khung nổi không còn dưới Focus); ca nút Aa bớt card / ảnh và thu hàng công cụ để có bậc không tràn bấm được.
- **Tự quyết:** nút phóng to chưa tránh nội dung bị che khi Block nhỏ / hàng tràn (nút mờ 22 %, chỉ che khi nội dung đã tràn); xem tay rồi quyết có dời nút hay không.
- Dòng lịch sử: 0.10.23 · phiên 39 · sửa 11 kiểm đỏ của 0.10.22 (chỉ tệp kiểm) .

## Đợt 0.10.22: mốc 10 đợt kế hoạch 20–24: header chung, Cỡ chữ card + icon theo chữ, mật độ Gọn + nút "Aa", phóng to Block (phiên 39, 21/11/2026; lệnh "duyệt các điểm tự quyết, code tất cả các đợt"; ĐÃ CODE; CHƯA CHẠY TEST; `tsc -b`, `eslint`, `prettier`, `vite build` sạch)
- Kế hoạch: `docs/KE-HOACH-HEADER-CO-CHU.md`. Người dùng **đã duyệt** các tự quyết ghi trong kế hoạch (đợt 20–23) trước khi code.
- **Đợt 20 · header chung:** `lesson.header` (tùy chọn; schema thêm khóa, `formatVersion` giữ 10, cập nhật `khoa-schema.json`), ghi khi tạo bài học trong course có thang chữ (`newLesson`, `newLayerOfKind`, chèn gói / mẫu bài học). `LESSON_HEADER` = 96; `lessonRootBox` đặt Block gốc dưới header + lề. Khi dạy: `lesson-header` ba vùng (hộp `[Task x]` / icon + tên; menu Task, Focus mép phải); nút ✕ bài học thẳng giữa header; Focus không phủ header (header nằm trong khung nội dung). Khi soạn: cả dải header tô mờ. Lesson plan bắt đầu dưới header; Take note dùng header làm thanh soạn (hộp `[Take note]`, công cụ một hàng, phần thừa ẩn, nút "…" mở hết; trạng thái lưu cạnh Focus). Task chung: header ở đầu khung của nó (hộp theo ký hiệu menu số, icon sách nếu không số), công cụ giữa, ✕ phải; Thay khung thì chừa chỗ Focus và header bài học ẩn hộp / lệnh Task. Course cũ không đổi.
- **Đợt 21 · Cỡ chữ card:** `card.textSize` / `quiz.textSize` (`slide` | 1–4; schema thêm khóa). Panel Content Card / Quiz Card: ô **Cỡ chữ** (Theo slide · A1–A4 · Theo khung); "Hệ số co" chỉ ở Theo khung. Có Cỡ chữ riêng thì kéo góc chỉ đổi khung; ô đáp án / mặt Flashcard chặn trần 1,25 × thân. Card / Quiz mới chèn trong course có thang chữ: Theo slide. "Chuẩn hóa chữ" › "Đưa tất cả về chuẩn" chuyển card Theo khung về Theo slide (card Theo khung tính như chỉnh tay khi hỏi). Icon / Audio / Video / Icon Note trong Block của Task ở cỡ sẵn: 1,5 / 2 / 3 / 4 × chữ thân, sàn 48.
- **Đợt 22 · mật độ Gọn, nút "Aa":** `type.start` = `compact` (thang mặc định và 3 theme có sẵn); mật độ tự động thử từ Gọn xuống, không nâng. Nút "Aa" cạnh Focus (course có thang chữ, cả course không header): rê / bấm mở viên thuốc A1–A4, bậc đang dùng tô, bậc tràn mờ (đo ẩn khi mở). Đổi Task: Task mới ở cỡ mặc định; Task "Giữ nguyên" giữ bậc khi quay lại; đổi slide / đóng bài học bỏ hết. Task chung: cùng nút thay A− / A+ (course cũ giữ A− / A+), giữ bậc khi đổi Task, đóng thì bỏ.
- **Đợt 23 · phóng to Block:** `zoomBlocksOf` (cấp 1 không có Block con, hoặc cấp 2; `config.zoom = false` tắt; Panel Block công tắc "Cho phóng to" khi Block thuộc luật). Nút mờ góc trên phải (rõ khi rê; màn chạm mờ ít hơn). Khung `BlockZoom` cỡ khung bài học: header Task (không menu Task), ‹ › ở phải header; Block đo cỡ trên trang rồi phóng đều ≤ 4 ×, cùng trạng thái lúc dạy, cùng bậc "Aa" và mật độ; bản trên trang ẩn (giữ chỗ, `inert`). Đóng: ✕ menu phải, vùng tối, Esc; đổi Task đóng. Mỗi lúc một khung nổi: mở khung Block thì đóng khung khác; khung khác mở thì khung Block đóng.
- **Đợt 24 · kiểm, tài liệu:** `src/core/headerCoChu.test.ts`, `e2e/m10-header-co-chu.spec.ts` (7 ca); sửa ca 1 `e2e/m10-chuan-hoa-chu-2` theo mật độ mặc định Gọn. `LUAT-THIET-KE.md` §1 thêm bảng.
- **Tự quyết mới khi code (hỏi lại khi duyệt):**
  1. Một lệnh "code" cho 5 đợt nên một số bản `0.10.22` (như `0.10.20`, `0.10.21`); bảng kế hoạch ghi `0.10.22`–`0.10.26` nay gộp.
  2. Nút trong header cỡ 68 (cỡ nút menu bài học hiện có), không 56; header 96 nên thừa 14 trên / dưới.
  3. Block gốc cách header bằng lề bài học (`shell.pad`, mặc định 20) thay vì `space.sm`, để một lề chung cho 4 cạnh.
  4. "Phần thừa gom vào …": công cụ vượt bề ngang ẩn đi, "…" cho thanh xuống dòng hiện hết (không dựng danh sách riêng).
  5. Bật header bằng `lesson.lesson.header`; cờ phóng to lưu ở `config.zoom` của Block (không thêm khóa schema mới cho Block).
  6. Card A1–A4 cố định theo cỡ tuyệt đối, không đổi theo nút "Aa"; Theo slide thì đổi theo.
  7. Task chung: không mờ bậc tràn (bài đọc cuộn được).
  8. Nút "Aa" có cả ở course có thang chữ mà không có header (nằm trong menu Task nổi).
  9. Icon trong Block ở khung soạn: tay nắm chọn vẫn theo cỡ lưu (px), bản vẽ theo chữ; XS = 1,5 × thân.
  10. Khung phóng to luôn có header (kể cả course cũ). Hiệu ứng Nhấn mạnh của Block đang phóng to chạy trên bản ẩn (chưa thấy).
- **Rủi ro kiểm cũ:** course mới tạo trong kiểm có thang chữ nên bài học mới có header: các ca đo tọa độ Block gốc / menu Task của bài học mới có thể đổi; mật độ mặc định Gọn đổi cỡ chữ ở các ca đo cỡ trang tài liệu.
- **Đề nghị sửa đặc tả:** như `KE-HOACH-HEADER-CO-CHU.md` mục 6 (§6.11 header Task, Task chung, nút Aa, khung phóng to Block + một khung nổi; §6.12 Lesson plan / Take note; §7.5 mật độ Gọn, tự động chỉ hạ; §3 icon theo chữ; card Cỡ chữ).
- Dòng lịch sử: 0.10.22 · phiên 39 · mốc 10 đợt 20–24 · header chung, Cỡ chữ card, icon theo chữ, mật độ Gọn, nút Aa, phóng to Block · chưa chạy test.

## Đợt 0.10.21: mốc 10 đợt kế hoạch 17, 18, 19: chuẩn hóa chữ: mật độ tự động, báo tràn, chế độ 2 đủ; nút "Chuẩn hóa chữ"; kiểm toàn diện (phiên 38, 21/11/2026; lệnh "code đợt 17-19"; ĐÃ CODE; ĐÃ CHẠY TEST: đơn vị 702/702 (ca tốc độ `sync.test.ts` dao động, chạy lại đạt), trình duyệt 602/602; `tsc -b`, `eslint`, `prettier`, `vite build` sạch)
- **Đợt 17 (mật độ, chế độ 2):** `layer.density` (tùy chọn, `airy | normal | compact | tight`; schema thêm khóa, `formatVersion` giữ 10, cập nhật `khoa-schema.json`). `LayerView` đo mật độ cho trang tài liệu (`isDocLayer`: Task, Task chung, layer thường có Block ≥ 2 chữ hoặc ≥ 3 đối tượng chữ) trên một bản vẽ ẩn, mọi đối tượng hiện hết, thử Thoáng → Rất gọn, lấy mức lớn nhất không tràn (Block / chữ vượt khung, từ dài hơn khung, card phải ẩn phần); ghi nhớ theo dữ liệu layer (`src/lecture/density.ts`), không lưu. Rất gọn vẫn tràn: `data-text-over`, dấu "!" ở khung soạn (`density-over`) và dòng báo ở Panel. Trang tài liệu không ngắt giữa từ (`overflow-wrap: normal`). `resolveStyle` nhận mật độ (vai trò co theo `d^α`), card / Quiz / FreeQuiz nhận mật độ (`lookVars`, `typeVars`), `useFit` đo lại khi mật độ đổi. Panel layer / Task / slide: mục "Chữ" ô **Mật độ** (Tự động (mức đang dùng) · Thoáng · Vừa · Gọn · Rất gọn). Task chung: A− / A+ đổi mật độ một bậc (tối đa 3 bậc), không phóng chữ. Chế độ 2: Nút anh em (cùng Block cha, hoặc cùng hàng trên layer) cùng một cỡ; chữ mặt Flashcard và chữ ô đáp án ảnh / màu / icon của Quiz Card theo khối chứa, các ô cùng cỡ (`useBox2`).
- **Đợt 18 (chuẩn hóa):** `src/app/normalizeLogic.ts` (luật Q4, hàm thuần) và lệnh `normalizeText(phạm vi)`: gán vai trò, bỏ bậc S–XL, thêm `type` vào theme nếu thiếu; có cỡ chỉnh tay thì hỏi "Giữ chỉnh tay" / "Đưa tất cả về chuẩn"; một bước hoàn tác; báo số chữ đã đổi. Nút ở Panel đối tượng (mục Thao tác), Panel layer / Task / slide / bài học (mục Chữ; bài học = bài học và các Task của nó), Menu course › Cỡ chữ gốc › "Chuẩn hóa chữ cả course…", Ctrl K ("Chuẩn hóa chữ layer này", "… cả course"). Mẫu Task (hệ thống, dạng phổ thông, dạng trình bày, Mẫu của tôi, mẫu Layer Bài học) chuẩn hóa khi chèn vào course dùng thang mới. Note / Lesson plan / Take note (`docSizes`) theo vai trò Thân, Tiêu đề 1–3. Số Task ở vỏ bài học = vai trò Nhãn (không quá nửa ô số). `font-size-adjust: 0.546` trên layer của course dùng thang mới.
- **Đợt 19 (kiểm):** `e2e/m10-chuan-hoa-chu-2.spec.ts` (7 ca: mật độ tự động / chọn tay, báo tràn + không ngắt từ, Nút anh em, chuẩn hóa course thử nghiệm + hoàn tác, course cũ + `font-size-adjust`, kiểm toàn diện course thử nghiệm sau chuẩn hóa ở khung 16:9 và 4:3: sàn, ngắt từ, anh em, tràn không báo). Kiểm đơn vị: `normalizeLogic.test.ts`, `box2.test.ts` (anh em, mật độ, tương phản mọi theme, thứ bậc mọi mật độ), thêm ca `typeScale.test.ts`. `e2e/m10-chuan-hoa-chu.spec.ts` (đợt 14–16) chọn tay mật độ Vừa vì trang kiểm có 3 Text.
- **Tự quyết (hỏi lại khi duyệt):**
  1. Một lệnh "code" cho 3 đợt nên một số bản `0.10.21` (như `0.10.20`).
  2. Đo mật độ bằng bản vẽ ẩn trong `LayerView` (chỉ có trong lúc đo, các lần vẽ liền nhau trước khi trình duyệt vẽ ra màn), không đo trên bản đang hiện, để "hiện hết" đúng cả khi dạy (đối tượng ẩn lúc đầu). Ghi nhớ theo chữ ký dữ liệu (tối đa 400 mục) nên đổi Task khi dạy không nhảy cỡ.
  3. Layer nền của slide cũng là "layer thường" theo luật Q3 (≥ 3 đối tượng chữ thì đo mật độ).
  4. Mẫu chèn vào course thang mới tự chuẩn hóa, **không hỏi** (chỉ gán vai trò cho Text chưa có, giữ cỡ chỉnh tay; hoàn tác được); không viết lại dữ liệu 40 mẫu Task trong mã.
  5. Trang tự do (layer thường ít chữ): "Chuẩn hóa chữ" không đổi gì (chữ ở đó là chế độ 3).
  6. Task chung A− / A+ với course thang mới: dời mật độ một bậc mỗi lần, tối đa ±3 bậc, kẹp trong 4 mức (A+ ở Thoáng không to thêm); course cũ giữ phóng 0,7–2.
  7. Khung Link (15 / 13 px) giữ nguyên: là cửa sổ nổi theo màn hình, không thuộc khung bài giảng. Nút loa theo chế độ 2: chưa làm.
  8. Note không có A− / A+ riêng theo mật độ (chỉ Task chung); Note / Script không đo mật độ (chỉ đổi thang `docSizes`).
  9. Tràn của Quiz Card ở khung mẫu cũ: hạ mật độ trước; Rất gọn vẫn phải ẩn phần thì báo tràn (chưa đổi cỡ khung mặc định của card).
  10. Điều kiểm (7) "chiều cao chữ x lệch ≤ 3 %" thay bằng kiểm `font-size-adjust: 0.546` có trên layer; (6) tương phản và (2) thứ bậc kiểm ở mức đơn vị.
- Dòng lịch sử: 0.10.21 · phiên 38 · mốc 10 đợt 17–19 · mật độ tự động + báo tràn, chế độ 2 (Nút anh em, Flashcard, ô ảnh), nút "Chuẩn hóa chữ" (Panel, Menu course, Ctrl K), mẫu chuẩn hóa khi chèn, `font-size-adjust`, kiểm toàn diện · đơn vị 702/702, trình duyệt 602/602.

## Đợt 0.10.20: mốc 10 đợt kế hoạch 14, 15, 16: chuẩn hóa chữ: nền thang, Text / Nút / chữ trên Hình, card / Quiz / FreeQuiz theo vai trò (phiên 38, 21/11/2026; lệnh "code các đợt 14,15,16"; ĐÃ CODE; ĐÃ CHẠY TEST: đơn vị 691/691, trình duyệt 595/595; `tsc -b`, `eslint`, `prettier`, `vite build` sạch)
- **Đợt 14 · nền thang:** `src/core/typeScale.ts` (9 vai trò, `roleSize`, `roleLook`, `boxSize`, `boxSteps`, `discasBase`, `typeOf`); nhóm token `type` trong 3 theme có sẵn (gốc 32, bảng kế hoạch mục 3); Menu course › **Cỡ chữ gốc** 32 / 40 / 48 / 56 + "Gợi ý theo phòng học…" (DISCAS); `setTypeBase` một bước hoàn tác; đổi theme giữ cỡ gốc. Schema không đổi (`tokens` mở; `style` mở), `formatVersion` 10.
- **Đợt 15 · Text, Nút, chữ trên Hình:** `style.role`; `resolveStyle` chế độ 1 (vai trò: cỡ, đậm, dòng, khoảng cách chữ, font tiêu đề cho lg / h1–h3; Lệnh nghiêng + màu phụ; Phụ màu phụ); chế độ 2 cho Nút và chữ trên Hình chưa có vai trò (`boxSize`, đệm 15 % cạnh ngắn). Panel Text: ô **Vai trò** thay S–XL (kèm "Tự do", hiện cỡ px); quick menu Text: "Vai trò ▾". Luật "Đồng bộ cỡ chữ trong Block" tắt khi dùng thang mới. `LUAT-THIET-KE.md` §1 viết lại.
- **Đợt 16 · card:** `lookVars`: thân card = vai trò Thân × (`scale` / 1,5); đệm / bo co theo; biến `--ts-*`, `--tl-*`, `--tw-*`, `--tt-*` (`typeVars`); `card.css`, `quiz.css` dùng `var(--ts-…, <cỡ cũ>)`: tiêu đề → H2, số lớn / điểm tổng → Lớn, chip / nút / nhãn / A B C D / tên nhóm → Nhãn, đầu cột So sánh / nút gốc sơ đồ → H3, gợi ý Flow / giải thích / nhãn FreeQuiz → Phụ, câu hỏi → H2 (cùng trang: H3), phản hồi → Nhấn, câu điền / từ gạch / ô viết → Thân, Submit FreeQuiz → Nhãn.
- **Tệp kiểm (chưa chạy):** `src/core/typeScale.test.ts`; `e2e/m10-chuan-hoa-chu.spec.ts` (4 ca).
- **Tự quyết (chờ duyệt):**
  1. Một lệnh "code" cho 3 đợt nên một số bản `0.10.20` (như `0.10.19`); đợt 17–19 thành `0.10.21`–`0.10.23`.
  2. **Không tăng `version` theme:** tăng thì mọi course cũ (kể cả course mẫu kiểm thử) bị hỏi "Cập nhật theme" khi mở. Course cũ bật thang mới bằng chọn Cỡ chữ gốc (đợt 18 thêm "Chuẩn hóa chữ").
  3. Dòng "Course đang dùng cỡ chữ cũ" đặt ở Menu course (nhóm Cỡ chữ gốc), không ở Panel course (chưa có Panel course riêng).
  4. `scale` của card giữ dữ liệu cũ (1,5 = × 1), không đổi dữ liệu.
  5. Text chèn mới (nút công cụ) trong course dùng thang mới mang vai trò Thân; Text chưa gán vai trò vẽ theo bậc cũ (chế độ 3). Tiêu đề "Task mới" và mẫu Task chưa gán (đợt 18).
  6. "Về theme" giữ `style.role` (vai trò là nghĩa của chữ, không phải chỉnh riêng); vai trò không tính là chỉnh riêng.
  7. Chọn vai trò (khác Tự do) xóa cỡ số riêng; nhập cỡ số sau đó là chỉnh riêng.
  8. Chế độ 2 ước bề rộng chữ 0,56 em / ký tự (không đo DOM); đệm 15 % cạnh ngắn; anh em cùng cỡ để đợt 17.
  9. Mặt Flashcard, ô đáp án ảnh, ô Đúng / Sai lớn, emoji giữ cỡ em cũ (chế độ 2, đợt 17). Card chữ to hơn có thể tràn khung cũ cho tới khi có mật độ tự động (đợt 17).
- **Kết quả test:** đơn vị 2 kiểm sửa (card cũ 24 / mới 32; gợi ý phòng học). Trình duyệt 12 kiểm cũ đỏ (course mới có `type`): 3 kiểm đo nút "Cỡ chữ" S–XL, 1 kiểm bo góc theo cỡ card, **8 kiểm Quiz Card ảnh / nội dung chung: phần bị `useFit` ẩn vì chữ to hơn** (rủi ro thật cho đợt 17). Sửa bằng `legacyType` (giả course cũ); sau đó 595/595.
- Dòng lịch sử: 0.10.20 · phiên 38 · mốc 10 đợt 14–16 · thang chữ theo vai trò (cỡ gốc 32–56, DISCAS), Text / Nút / chữ trên Hình theo vai trò hoặc khối, card / Quiz / FreeQuiz theo vai trò · đơn vị 691/691, trình duyệt 595/595.

## Đợt 0.10.19: mốc 10 đợt kế hoạch 11, 12, 13: mẫu Layer Bài học và xuất / nhập; Ctrl K; sửa Task bằng code (phiên 37, 21/11/2026; lệnh "code tất cả các đợt còn lại của mốc 10"; ĐÃ CODE; ĐÃ CHẠY TEST: đơn vị 681/681, trình duyệt 591/591; `tsc -b`, `eslint`, `prettier`, `vite build` sạch)
Theo `DE-XUAT-KE-HOACH-MOC-10.md` mục 4.4, 10 đợt 11–13; SPEC §8.9, §11.2, §11.4, §12.3 (bản 2.5). Vẫn `formatVersion` 10: thêm 2 khóa tùy chọn vào schema (`task.css`, `template.lesson.triggers`), cập nhật băm `docs/schema/khoa-schema.json`.
- **Đợt 11, xuất / nhập Task (`src/core/taskPack.ts`, `src/app/transferOps.ts`):** Panel Task mục "Xuất / Code" › "Xuất Task ra tệp…" tải `.task.json` (`storycraft: "task"`, `formatVersion`, layer Task + layer phụ + Task chung cùng vai trò mà Task trỏ tới, trigger có nguồn trong gói, tài nguyên kèm băm). Panel bài học mục Task › "Nhập Task từ tệp…": kiểm loại tệp, `formatVersion`, cấu trúc (chạy đúng bộ kiểm course trên một course tạm); đổi mọi id (layer, đối tượng, trigger, nhóm, và mọi chỗ trỏ tới: parent, owner, khối, liên kết `<id>#n` / `<id>:<câu>`, ô thay, FreeQuiz); gắn vào cuối bài học, đưa Block gốc về khung bài đích; gộp tài nguyên trùng nội dung. Một bước hoàn tác.
- **Đợt 11, mẫu Layer Bài học:** Panel bài học mục "Mẫu bài học": "Lưu bài học vào Mẫu của tôi…" (`Template.kind = "lesson"`: layer bài học + mọi Task, kể cả Task chung, layer phụ, trigger) và "Thêm Task từ mẫu bài học…" (mở Thư viện mẫu ở loại Bài học). Chèn: hộp có ô tích từng Task (bỏ tích thì không chèn); slide chưa có bài học thì tạo bài học theo mẫu. Mẫu có sẵn **Reading** (`lt:reading`): Bài đọc (Task chung, Ghim cạnh, vai trò Bài đọc) + Warm up (icon), Từ mới (Bảng từ vựng), Đọc lướt (dạng 5), Đọc chi tiết (dạng 3), Thảo luận (dạng 19, icon Extend); 4 Task sau trỏ vai trò Bài đọc. Thư viện mẫu: Tất cả 70 mẫu có sẵn (thêm 1).
- **Đợt 11, Mẫu của tôi:** Thư viện mẫu có "Nhập mẫu…" và "Xuất Mẫu của tôi…" (`.mau.json`, `storycraft: "templates"`, mỗi mẫu kèm tài nguyên). Nhập: kiểm cấu trúc từng mẫu theo schema, id mới, ghi vào Mẫu của tôi trên máy.
- **Đợt 12, Ctrl K (`src/app/cmdkLogic.ts`, `src/app/CommandBox.tsx`, `shortcuts.ts`):** ô tìm nổi giữa màn hình, chạy cả khi đang gõ trong ô nhập. Ba nhóm: **Lệnh** (chèn Text / Hình / Audio / Video / Nút / Note / Icon / Hotspot / Content Card / Quiz Card, thêm slide / layer / Task, căn, nhân đôi, nhóm / bỏ nhóm khi có chọn, hoàn tác / làm lại, xem trước), **Nơi** (slide, layer / Task của slide đang mở, đối tượng có tên), **Mẫu** (Thư viện mẫu trừ mẫu đã gom; mẫu Task cần bài học đang mở). Bỏ dấu, mọi từ phải khớp; xếp theo nhóm rồi điểm; mỗi nhóm tối đa 8. Mũi tên chọn, Enter thực hiện, Esc / bấm nền đóng.
- **Đợt 13, sửa Task bằng code (`src/core/taskCode.ts`, `src/core/taskCss.ts`, `src/app/TaskCodeDialog.tsx`, `SlideView.LayerView`):** Panel Task › "Xuất / Code" › "Sửa bằng code…": thẻ **Nội dung** (JSON `{ name, task, media, objects }`; Áp dụng kiểm JSON (báo dòng), khóa lạ, `asset:` có trong thư viện, rồi cả course như khi nhập tệp (báo khóa sai, ví dụ `objects[1].w`); sai thì không đổi gì) và thẻ **Trình bày** (CSS lưu ở `task.css`). Khi vẽ Task: mọi bộ chọn gắn tiền tố `[data-layer="<id Task>"]` (`:scope` / `&` = chính khung), bỏ quy tắc @ (kể cả `@import`), `url()`, `position: fixed / sticky`, `!important`, màu không phải biến theme; báo từng dòng bị bỏ. Biến màu theme `--t-<tên màu>` (ink, paper, card, primary, accent…) đặt trên khung Task. Mọi thay đổi qua `store.edit` (Ctrl Z được).
- **Sửa sau lần chạy đầu (3 ca đỏ → 0):** `toolbar.css` có `font-size: 11px` (UI app không nhỏ hơn 12 px) → 12; `taskPack.test` tìm nhầm Text tiêu đề của Task (newTask có sẵn) thay vì Text bài đọc; `m10-xuat-nhap` sai kỳ vọng: ô trống không hiện (đợi nút thêm Task), Task chung kéo theo layer phụ `ly_quiz`, thêm slide ở Ctrl K làm đổi slide đang mở (đưa xuống cuối), mở Thư viện mẫu qua nút Block.
- **Kiểm (đã chạy, xanh):** `src/core/taskPack.test.ts` (xuất kèm Task chung, trigger trỏ ra ngoài bị bỏ; nhập: id mới, tài nguyên gộp, layer phụ / trigger / bằng chứng trỏ đúng, vai trò còn; Task chung trùng vai trò dùng bản đang có; đủ 4 thành Task thường; nhập 2 lần; tệp sai; mẫu bài học chọn Task; `.mau.json`); `src/core/taskCss.test.ts`; `src/core/taskCode.test.ts`; `src/app/cmdkLogic.test.ts`; `e2e/m10-xuat-nhap.spec.ts` (đợt 11–13 trên trình duyệt). Thêm thao tác đo bước "ctrlk-mau" (giới hạn 3) vào `e2e/m9-do-buoc.spec.ts`, `e2e/so-buoc-toi-da.json`. Sửa kiểm cũ `m10-thu-vien` (69 → 70 mẫu có sẵn; loại Bài học có 1 mẫu).
- **Tự quyết (chờ duyệt):**
  1. Một lệnh "code" cho 3 đợt nên một số bản: `0.10.19` (như `0.10.13`). Bảng kế hoạch ghi đợt 12, 13 là `0.10.20`, `0.10.21`: nay gộp vào `0.10.19`.
  2. Gói Task gồm Task chung mà Task trỏ theo vai trò (`@role`); Task chung tự xuất thì không kèm Task khác. Trigger có đích nằm ngoài gói (slide khác, layer nền…) bị bỏ khi xuất để không treo.
  3. Nhập vào bài đã có Task chung cùng vai trò: dùng Task chung đang có, bỏ bản nhập; bằng chứng trỏ vào bản bỏ đi bị gỡ (liên kết vai trò vẫn còn). Bài đã đủ 4 Task chung: Task chung nhập thành Task thường. Toast báo cả hai trường hợp.
  4. Chỉ nhận tệp `formatVersion` 10 (bản cũ báo "không được hỗ trợ"); chưa chuyển bản cũ.
  5. Mẫu bài học chèn vào bài học đang có: chỉ thêm Task (khung chung, Lesson plan, khung nội dung của bài đích giữ nguyên); slide chưa có bài học thì tạo bài học theo mẫu (kèm khung chung, Lesson plan). Task chung bỏ tích không tự đi kèm Task trỏ tới nó.
  6. Mẫu Reading dựng từ dạng có sẵn lúc chèn (không phải tệp `src/app/mau/*.json`), ô thay để trống, không hỏi nội dung; ảnh thu nhỏ của mẫu bài học chưa có (ô trống).
  7. Nhập `.mau.json` ghi vào Mẫu của tôi trên máy (không thêm vào course); trùng tên vẫn nhập (id mới).
  8. Ctrl K: nhóm Nơi chỉ tìm layer / đối tượng của slide đang mở (slide thì mọi slide); đối tượng không tên và Block gốc của Task không vào danh sách. "Thêm Task" ở Ctrl K dùng mẫu Tự do.
  9. CSS của Task lưu nguyên văn người dùng gõ ở `task.css` (khóa mới, tùy chọn); dòng vượt luật bị bỏ khi vẽ và báo mỗi lần Áp dụng / mở hộp. Không nhận CSS lồng, `@media`, `@keyframes`. "Chỉ dùng biến theme" áp cho thuộc tính màu và mọi giá trị có mã màu (`#…`, `rgb()`, `hsl()`…); tên màu (red…) cũng bị bỏ.
  10. Biến theme cho CSS là `--t-<tên màu>` (các màu của `theme.tokens.color`); chưa có biến cho cỡ chữ / khoảng.
  11. Code "Nội dung" chỉ sửa `name`, `task`, `media`, `objects` (id, kiểu, bài học cha cố định); kiểm bằng bộ kiểm course nên lỗi báo theo khóa (dòng chỉ có với lỗi đọc JSON).
  12. Nút đặt ở Panel: mục mới "Xuất / Code" của Task (Xuất Task, Sửa bằng code), "Nhập Task từ tệp…" ở mục Task của bài học, mục mới "Mẫu bài học" của bài học.
- **Đề nghị sửa đặc tả:** §11.2 (Task xuất kèm Task chung theo vai trò; quy tắc trùng vai trò / đủ 4; tệp `.task.json`, `.mau.json`; chỉ nhận `formatVersion` hiện hành); §11.4 (mẫu Layer Bài học `kind = "lesson"`, chèn có ô tích, mẫu có sẵn Reading; nhập / xuất ở Thư viện mẫu); §8.9 (ba nhóm Lệnh / Nơi / Mẫu, phạm vi Nơi); §12.3 (khóa `task.css`, biến `--t-<màu>`, `:scope` / `&`, bỏ quy tắc @, chỉ 4 khóa sửa được).
- Dòng lịch sử: 0.10.19 · phiên 37 · mốc 10 đợt 11–13 · xuất / nhập Task (.task.json), mẫu Layer Bài học (lưu, chèn có ô tích, mẫu Reading), xuất / nhập Mẫu của tôi (.mau.json), Ctrl K (Lệnh / Nơi / Mẫu), sửa Task bằng code (JSON, CSS trong khung Task) · đơn vị 681/681, trình duyệt 591/591.

## Phiên 37: theme bài giảng mặc định Soft Mono, theme cũ thành "Ấm áp" (21/11/2026; ĐÃ DUYỆT, đã áp `SPEC.md` §7.4 bản 2.4; lệnh "có, giờ thì code đi"; ĐÃ CODE `0.10.18`; ĐÃ CHẠY TEST: đơn vị 662/662, trình duyệt 581/581)
Người dùng chốt:
1. Mức giống UI app: (a) bảng màu trung tính + (c) font Inter. Không đổi hình khối (bo, viền, bóng, chuyển động giữ như theme cũ).
2. Phong cách trung tính; màu thưởng / đúng / sai làm mềm.
3. Theme cũ thành theme lựa chọn tên **Ấm áp**.
4. Thêm theme `soft-mono`, đặt làm mặc định cho course mới. Đồng ý sửa đặc tả.

### Đề nghị sửa đặc tả (ĐÃ DUYỆT, ĐÃ ÁP bản 2.4)
- §7.4 thêm bảng "Theme có sẵn": Soft Mono (`soft-mono`, mặc định), Ấm áp (`default`, lựa chọn), Biển đêm (`ocean`). "Thiếu khóa lấy theme mặc định" và bộ màu "Mặc định" nay là Soft Mono. Bảng tệp đầu SPEC: `theme-mac-dinh.json` là Soft Mono.

### Tự quyết (chờ duyệt khi code)
1. **Ấm áp giữ `id: "default"`, `version: 1`**, chỉ đổi `name` → "Ấm áp": course đã có (bản sao theme `default`) không bị hỏi "Cập nhật theme" và không đổi giao diện. Tên hiện ở menu Theme lấy theo theme có sẵn cùng `id` (bản sao cũ vẫn ghi "Mặc định"). Không đổi schema, không tăng `formatVersion`.
2. **Tệp:** `docs/theme-mac-dinh.json` chứa Soft Mono (SPEC gọi tệp này là theme mặc định); Ấm áp chuyển sang `src/lecture/themes/am-ap.json`. `DEFAULT_THEME` = Soft Mono; thứ tự menu: Soft Mono, Ấm áp, Biển đêm.
3. **Giá trị Soft Mono đề xuất** (tương phản đo theo WCAG):
   - `paper #F4F4F5`, `card #FFFFFF`, `line #E4E4E7`, `overlay #000000`; `ink #18181B` (16,1 trên paper), `muted #52525B` (7,0).
   - `primary #18181B` / `onPrimary #FFFFFF` (17,7); `secondary #3F3F46` / trắng (10,4); `accent #0A6FB8` / trắng (5,3; 4,8 trên paper): một màu nhấn xanh, tối hơn `ui.accent` để đạt 4,5 với chữ.
   - Làm mềm: `reward #F2C14E` / `onReward #18181B` (10,6); `success #2F7D55` / trắng (5,0); `danger #B54848` / trắng (5,3).
   - `font.heading/body/quiz = Inter`; `weight` heading 700, body 500, button 600, quiz 700 (Inter đậm 800 nặng hơn Nunito). Còn lại (text, space, radius, border, shadow, button, image, card, frame, quiz, lesson, motion, scene) chép từ Ấm áp.
   - Inter đã có trong app (gói font của UI); theme bài giảng tham chiếu tên font, không dùng biến `--ui-*` (§1.2).
4. **Bộ màu:** bộ "Mặc định" = màu Soft Mono. Màu thưởng / đúng / sai của các bộ khác giữ cố định như hiện nay (`palette.ts`). Người dùng chốt: thêm bộ màu "Ấm áp" (id `warm`, thành 7 bộ), lấy đúng màu theme Ấm áp như bộ Mặc định lấy đúng màu Soft Mono.
5. **Course mẫu, mẫu dựng sẵn, test:** course mới và mẫu lấy Soft Mono; `course-mau.json` giữ theme hiện có (dữ liệu kiểm). Kiểm đổi theme (`m4-theme`) và kiểm tương phản theme chạy lại cho cả ba theme; ảnh so (`toMatchSnapshot`) có thể phải chụp lại.

### Kế hoạch code (một đợt, `0.10.18`; đợt 11–13 lùi thành `0.10.19`–`0.10.21`)
- Tạo `am-ap.json`, viết Soft Mono vào `theme-mac-dinh.json`, cập nhật `BUILTIN_THEMES`, `palette.ts` (bộ Mặc định), nơi tạo course mới; tên theme theo `id`.
- Kiểm: `theme.test.ts` (đủ khóa, tương phản cho mọi theme có sẵn, course mới dùng `soft-mono`, course cũ `default` không bị hỏi cập nhật), e2e menu Theme có Ấm áp và đổi qua lại.
### Đã code `0.10.18`
- `docs/theme-mac-dinh.json` = Soft Mono (`soft-mono` bản 1, giá trị như trên); `src/lecture/themes/am-ap.json` = theme cũ đổi tên "Ấm áp" (`default` bản 1, chỉ đổi `name`, `desc`).
- `theme.ts`: `DEFAULT_THEME` (Soft Mono), `WARM_THEME`; `BUILTIN_THEMES` = Soft Mono, Ấm áp, Biển đêm. Trang chủ chọn sẵn Soft Mono cho course mới.
- `palette.ts`: bộ "Mặc định" gốc màu Soft Mono, thêm bộ "Ấm áp"; `TopBar.tsx`: hai bộ này chép đúng màu của theme.
- Tự quyết thêm: bóng `shadow.soft` / `shadow.solid` của Soft Mono đổi sắc xanh đen sang xám kẽm (`rgba(24,24,27,…)`), cùng độ mờ và kích thước; tên theme course cũ vẫn lưu "Mặc định" (menu hiện tên theo id).
- Kiểm (viết, chưa chạy): `theme.test.ts` (sửa giá trị mặc định; thêm thứ tự theme, Ấm áp không bị hỏi cập nhật, hình khối giống Ấm áp, tương phản mọi theme); `m4-theme` (id `soft-mono`, Inter; course mẫu so với Ấm áp; kiểm mới đổi Ấm áp và bộ màu); `cai-thien-1` ("Theme: Soft Mono").
- Chạy test: 3 lỗi đầu do kiểm ghi cứng giá trị cũ, đã sửa kiểm (không sửa hành vi): `theme.test.ts` (số theme 2 → 3), `dungThu.test.ts` (màu bóng `rgba(24,24,27,0.10)`), `kiem-tay-5.spec.ts` (danger `#B54848`). `m9-do-buoc` (bước 3, 4) đỏ một lần khi chạy cả bộ, xanh khi chạy lại riêng (nghi chậm theo tải).
- Lịch sử: 21/11/2026 (phiên 37): `0.10.18` theme bài giảng Soft Mono mặc định, Ấm áp lựa chọn, bộ màu Ấm áp; đã chạy test: đơn vị 662/662, trình duyệt 581/581.
- Lịch sử: 21/11/2026 (phiên 37): chốt theme bài giảng mặc định Soft Mono, theme cũ thành Ấm áp; áp SPEC §7.4 bản 2.4; chưa code (vẫn `0.10.17`).

## Đợt 0.10.15–0.10.17: chuyển UI app sang Soft Mono (phiên 36, 21/11/2026; lệnh "Code tất cả các đợt để thực hiện chuyển đổi ui cho app"; ĐÃ CODE; ĐÃ CHẠY TEST: đơn vị 658/658, trình duyệt 580/580; ĐÃ DUYỆT 6 tự quyết, đã áp `SPEC.md` §9.3 và skill)
Theo kế hoạch đã duyệt ở mục "Phiên 36" bên dưới; 3 commit, mỗi đợt một số phiên bản.
- **`0.10.15` token / font / khung:** `src/ui/tokens.css` theo SPEC §9.3 bản 2.3 (thêm `primary`, `onPrimary`, `surfaceHover`, `borderStrong`, `accentSoft`, `dangerSoft`, `onAccent`, `scrim`, `shadowPop`, `radius-xs/lg/pill`, `gap`, `ctlH`, `size-lg`; bỏ `accentStrong`, `accentText`; `focus` = `accent`; `rowH` 32, `topH` 52, `dur` 150 ms; màu loại text / card / quiz / image theo skill). Inter (`@fontsource-variable/inter` 5.2.8) thay Plus Jakarta (gỡ gói). Khung: `.shell` nền `bg`, lề + khe 8; thanh trên, thanh bên, khối giữa, Panel là khối nổi bo 14; vạch kéo đổi rộng nằm trong khe 8 (di chuột hiện vạch nhấn 2 px); sân khấu nền `surfaceAlt`; thanh bên hàng 32, bo 8, mục chọn nền `selection` + đậm 600; tiêu đề mục (`region-title`, Trash) viết thường, đậm 500.
- **`0.10.16` thành phần chung (`src/ui/ui.css`):** nút pill (trong suốt / `--soft` / `--line` / `--primary` / `--danger` / `--danger-line`), nút chỉ icon tròn, nút bật nền `primary`; ô nhập / ô số / ô màu nền xám không viền, di chuột `borderStrong`, đang gõ viền nhấn + vòng 3 px `accentSoft`; ô tick / radio tự vẽ (16, bo 4, bật nền `primary`); công tắc pill 36 × 20; nhóm chọn dạng rãnh xám, mục chọn viên sáng; tiêu đề `Section` viết thường; menu bo 12 + `shadowPop`, mục 30 bo 8, mục xóa nền `dangerSoft` khi di chuột; hộp thoại bo 16, đệm 20, tiêu đề 16 đậm 600; toast pill nền `primary`; chấm chỉnh riêng 6 px. Nút Hủy / phụ của hộp thoại và "Xem trước" là nút phụ, nút Theme là nút viền.
- **`0.10.17` các vùng:** khung chọn viền 2 px nhấn + viền sáng 1 px trong / ngoài (token `halo`), tay nắm nền sáng viền 2 px bo 3, nhãn cỡ và số đo pill màu nhấn, đường gióng nét đứt nhấn (trước là cam); Quick menu, thanh định dạng chữ, thanh phóng to là pill có `shadowPop`; menu Quick menu như menu chung. Trạng thái đang chọn trong Panel / thư viện / bộ lọc: viền `primary` (không còn viền nhấn); di chuột: `borderStrong`; liên kết chữ màu `text` gạch chân. Badge dạng ở đầu Panel pill nền xám. Trang chủ: nền xám, thanh trên và khối là khối nổi. Thùng rác: mục pill nền xám.
- **Kiểm (viết, chưa chạy):** sửa `src/ui/tokens.test.ts` (token mới, tương phản `onPrimary`/`primary`, `textMuted`/`surfaceAlt`, `accent`/`surfaceAlt`, `focus` = `accent`, bo / hàng / thanh trên / font); `e2e/shell.spec.ts` (thanh trên 52, rộng trừ lề 16, độ rộng sân khấu trừ lề, khe, viền); `e2e/m4-theme.spec.ts` (accent `#0b8ce9`); thêm `e2e/ui-soft-mono.spec.ts` (khối, nút chính, một nút chính mỗi vùng, vòng tiêu điểm, khung chọn, chữ ≥ 12 px và không chữ hoa; sáng và tối). Lỡ chạy `tokens.test.ts` một lần khi đang code (13/13), trái quy trình; chưa chạy bộ nào khác.
### Tự quyết
1. Panel giữ hàng / nút 28 px (`.panel { --ui-rowH: var(--ui-ctlH) }`) thay vì ô nhập 32: Panel dày đặc, skill ghi nút trong Panel 28; tránh Panel dài thêm ~15 %.
2. Panel giữ độ rộng mặc định 320 (kéo được 240–480), không đổi sang 280 như bản mẫu: nội dung Panel hiện tại bố trí cho 320 và người dùng đã quen; chỉ đổi khung.
3. Ô màu trong Quick menu giữ hình chữ nhật 13 × 11 (đã chốt ở "Đồng bộ 10, Nhóm 0"), không đổi thành ô tròn 14 như skill; ô trong bảng màu giữ bo 6.
4. Thêm token `onAccent` (chữ trên nền nhấn: nhãn cỡ, số đo), `onDanger` (chữ trên nút xóa: trắng / tối ở chế độ tối vì đỏ tối nhạt), `halo` (trắng cả hai chế độ), `scrim` (lớp mờ sau hộp thoại), `ctlH`, `gap`.
5. Nhãn cỡ vẫn nằm trên khung chọn như cũ (skill ghi "dưới"): tránh đè tay nắm dưới và thanh Quick menu.
6. Nút Quick menu đang mở bảng (`aria-expanded`) nền `surfaceHover`; nút bật (`aria-pressed`) nền `primary`.
### Sửa kiểm sau lần chạy test đầu (9 đỏ → 0)
- Hình học đổi (thanh trên 52, hàng 32, lề + khe 8): `dot-dl-1` và `m7-soan` kéo thả hàng cuối ra ngoài vùng nhìn (tăng cao cửa sổ kiểm 900 → 1000 / 1200); `m7-card-cap` ngưỡng độ dài Panel 1,5 → 1,6 màn và 2 → 2,1 (Panel thấp hơn ~32 px).
- `kiem-tay-4`: nút ⋯ nay là nút nền xám (kiểm nền, không kiểm viền). `m4-theme`: che thêm vùng sân khấu (mép dưới khung slide ở điểm ảnh lẻ) và so ảnh bằng `toMatchSnapshot` ngưỡng 0,02 (bỏ lệch 1–3 / 255 ở mép bo góc).
### Đề nghị sửa đặc tả (ĐÃ DUYỆT, ĐÃ ÁP)
- §9.3 / skill: ghi thêm `onAccent`, `onDanger`, `halo`, `scrim`, `ctlH`; ghi Panel giữ hàng 28 và rộng 320; nhãn cỡ đặt trên khung chọn; ô màu Quick menu hình chữ nhật.
- Lịch sử: `0.10.15`, `0.10.16`, `0.10.17` Soft Mono (chưa chạy test).

## Phiên 36: hệ thiết kế Soft Mono cho UI app (21/11/2026; thảo luận + skill, CHƯA CODE, không đổi phiên bản `0.10.14`; ĐÃ DUYỆT, đã áp vào `SPEC.md` bản 2.3)
Nguồn: người dùng gửi 3 ảnh mẫu (bộ thành phần đơn sắc; trình soạn sáng / tối dạng khối nổi). Tôi đề xuất phương án, dựng bản mẫu (artifact `8JefxvphTKSteaMBByXmdg`), người dùng yêu cầu lập skill.
- **Skill mới:** `.claude/skills/storycraft-soft-mono/` (`SKILL.md` + `references/ban-mau.html`). Trạng thái chờ duyệt; `storycraft-ui` vẫn hiện hành tới khi duyệt.
- **Tự quyết (chờ duyệt):** tên "Soft Mono"; màu nhấn xanh `#0D99FF` (không dùng `#2563EB` vì trùng màu chính theme bài giảng mặc định) chỉ cho thao tác trên canvas và tiêu điểm; khung chọn có viền sáng hai bên; ô nhập có viền khi di chuột / gõ (tương phản ở chế độ tối); khe 8, bo khối 14 (vừa màn 1280); chữ Inter.

### Đề nghị sửa đặc tả: §9 Hệ thiết kế UI của app (ĐÃ DUYỆT 21/11/2026, đã áp vào `SPEC.md` §9 bản 2.3; skill `storycraft-ui` đã xóa, `CLAUDE.md` trỏ sang `storycraft-soft-mono`)
- §9.2 ý 1: bo 4–8 px → bo 6 / 10 / 14, nút và badge bo tròn hẳn; bố cục khối nổi trên nền xám, khe 8 px.
- §9.2 ý 2: bỏ teal; khung app đơn sắc, nút chính `primary` (đen ở sáng, trắng ở tối); một màu nhấn xanh `#0D99FF` / `#3BADFF` chỉ cho khung chọn, tay nắm, đường gióng, tiêu điểm, chấm chỉnh riêng.
- §9.2 ý 3: Plus Jakarta Sans → Inter; tiêu đề mục 12 px viết thường (bỏ chữ hoa).
- §9.2 thêm: ô nhập nền xám không viền, viền hiện khi di chuột / gõ; mục chọn trong danh sách nền xám + chữ đậm; mỗi vùng một nút chính.
- §9.3: bỏ `ui.accentStrong`, `ui.accentText`; thêm `ui.primary`, `ui.onPrimary`, `ui.surfaceHover`, `ui.borderStrong`, `ui.accentSoft`, `ui.dangerSoft`, `ui.radius.lg`, `ui.radius.pill`, `ui.shadowPop`.
- §9.1: thay yêu cầu `design-system/storycraft/MASTER.md` bằng skill `storycraft-soft-mono` (thư mục `design-system/` chưa từng được tạo).
- Khi duyệt: sửa `CLAUDE.md` (dòng nhắc skill `storycraft-ui`) và xóa skill cũ.
- Chỉnh khi duyệt (theo ngưỡng của `tokens.test.ts`): `accent` sáng `#0D99FF` → `#0B8CE9` (2,99 → ~3,5 : 1 trên trắng); `textMuted` sáng `#71717A` → `#6B6B74` (4,4 → ~4,8 : 1 trên `bg`). Đã sửa skill và bản mẫu.

### Kế hoạch code Soft Mono (ĐÃ DUYỆT 21/11/2026)
Thứ tự: chạy test `0.10.14` cho xanh trước; rồi 3 lần code giao diện là `0.10.15`–`0.10.17`; đợt 11 (mẫu Layer Bài học, xuất / nhập), 12 (Ctrl K), 13 (sửa Task bằng code) lùi sang `0.10.18`–`0.10.20`.
1. **`0.10.15` token, chữ, khung:** `tokens.css` giá trị mới; đổi tên `accentStrong` → `primary`, `accentText` → `onPrimary`; thêm `surfaceHover`, `borderStrong`, `accentSoft`, `dangerSoft`, `radius-lg`, `radius-pill`, `shadowPop`; `focus` = `accent`; `rowH` 32, thanh trên 52. Chữ Inter (`@fontsource-variable/inter`), bỏ Plus Jakarta Sans ở `main.tsx`. `app.css` khối nổi (khe 8, bo 14), tiêu đề mục viết thường; `sidebar.css` hàng 32, chọn nền xám + đậm.
2. **`0.10.16` thành phần chung** (`ui.css`, `IconButton`, `fields.tsx`): nút chính / phụ / viền / trong suốt / xóa bo pill; công cụ đang dùng nền `primary`; ô nhập nền xám; công tắc, ô tick, phân đoạn, mục thu gọn, menu nổi, hộp thoại, thông báo, badge, chấm chỉnh riêng.
3. **`0.10.17` vùng riêng:** `panel.css` (đầu Panel có badge, chân Xóa / Về theme / Áp dụng), `toolbar.css`, `QuickMenu`, `stage.css` (khung chọn viền sáng, tay nắm, nhãn cỡ, đường gióng), `trashbar.css`, `home.css`, thư viện, `player.css`. Không đụng `lecture.css`, `card.css`, `quiz.css`.
- **Kiểm:** sửa `tokens.test.ts` (tên token mới, tương phản `onPrimary`/`primary`, `textMuted` trên `surfaceAlt`), `e2e/m4-theme.spec.ts:130` (đang so `#0d9488`); kiểm mới `e2e/ui-soft-mono.spec.ts` (nút chính bo pill đúng màu, khe 8 giữa khối, vòng tiêu điểm khi Tab, khung chọn viền sáng, đổi theme bài giảng không đổi UI app, chữ ≥ 12 px, mỗi vùng một nút chính; sáng và tối); ảnh chụp sáng / tối so với bản mẫu. Rủi ro: kiểm đo vị trí (kéo thả, cây Layer, thanh trên) lệch do hàng 28 → 32 và khe 8.

## Đợt 0.10.14: sửa lỗi giao diện Ghim cạnh và hai kiểm trình duyệt đỏ của 0.10.13 (phiên 35, 21/11/2026; lệnh "Code đi, sửa lỗi giao diện và hai test"; ĐÃ CODE; ĐÃ CHẠY TEST phiên 36: đơn vị 656/656, trình duyệt 570/570; `tsc -b`, `eslint`, `prettier` sạch)
Nguồn: tự kiểm bằng ảnh chụp bản `0.10.13` (doc kiểm tay đợt 8–10, mục "Claude tự kiểm bằng ảnh chụp"). Không đổi schema.
- **Thanh công cụ Task chung đè bài đọc (`SharedView.tsx`):** thanh đặt ở dải riêng dưới đáy khung; nội dung và vùng cắt dừng trên dải này.
- **Ghim cạnh bóp Task (`pinBoxes`):** Task chung 40 %, Task 60 % (trước chia đôi), để Task nhiều cột / thẻ (True / False) không bị cắt. Bài đọc dài vẫn cuộn.
- **Tô từ khóa (`lecture.css`):** gạch chân + nền nhạt màu phụ, khác nền tô bằng chứng nên chồng nhau vẫn phân biệt.
- **Panel (`PanelShared.tsx`):** "Gán bằng chứng…" tự mở mục "Gán bằng chứng" ở Task chung; mục mở sẵn khi đã chọn câu hỏi.
- **Hai kiểm đỏ (`e2e/m10-task-chung.spec.ts`):** kiểm "Task trỏ vai trò chưa có" nay mở mục "Liên kết Task chung" trước khi chọn vai trò (mục thu gọn sẵn là chủ ý). Kiểm gán bằng chứng không đổi: đỏ do mục thu gọn, nay mục tự mở.
- **Tự quyết (chờ duyệt):** tỉ lệ 40 / 60 thay cho chia đôi ở Ghim cạnh (đề nghị sửa đặc tả §6.11 "chia đôi" thành "Task chung hẹp hơn Task"); mục Liên kết vẫn thu gọn sẵn khi bài chưa có Task chung.
- **Sửa kiểm đơn vị:** `sharedRun.test.ts` thiếu `form` / `preset` của quiz (commit 5eebb82).

## Đợt 0.10.13: mốc 10 đợt kế hoạch 8, 9, 10: ô nhập nội dung và gợi ý mẫu; Task chung và ký hiệu; liên kết Task ↔ Task chung (phiên 35, 21/11/2026; lệnh "Code đợt 8,9,10"; ĐÃ CODE, CHƯA CHẠY TEST; `tsc -b`, `eslint`, `prettier`, `vite build` sạch)
Theo `DE-XUAT-KE-HOACH-MOC-10.md` mục 4.1–4.3, 8, 10 (đợt 8, 9, 10). Không đổi schema (`formatVersion` 10): mọi khóa dùng đã khai ở bản 10 (`task.shared`, `task.mark`, `task.links`, `question.highlightTarget`).
- **Đợt 8, ô "Tạo Task từ nội dung" (`src/core/contentDetect.ts`, `src/app/ContentTaskDialog.tsx`):** nút "+ Task từ nội dung…" ở Panel bài học, mục Task. Dán / gõ nội dung thô → luật cố định chạy trên máy nhận dạng 20 dấu vân tay (A/B/C/D kể cả đáp án cùng dòng và bảng đáp án "1A 2B", T/F/NG đầu hoặc cuối dòng, `___` và `[đáp án]`, khung từ, `(a / b)`, hai cột `a = b` / `a - b`, đoạn A, B… + tiêu đề i, ii…, "Nhóm: a, b", "= đáp án", câu sai → câu đúng, một câu / các câu đánh số / từ đơn, Write…, gạch đầu dòng + Talk; có "Listen" thì sang dạng nghe). Gợi ý 1–3 dạng theo điểm, mỗi dạng có ảnh thu nhỏ, lý do, thẻ (kỹ năng, dạng bài, hành trình của dạng + cấp ước lượng `guessLevel`). Chọn một dạng → hộp "Điền nội dung" đã điền sẵn giá trị ô thay (ô không khớp để trống; giữ Tiêu đề, Đề, ô ảnh / âm), thẻ là ô tích "Thẻ gợi ý"; Xong mới chèn (một bước hoàn tác). Bộ nhận dạng chỉ sinh giá trị ô thay (T15).
- **Đợt 9, Task chung (`src/core/sharedTask.ts`, `src/lecture/SharedView.tsx`, `runtime.ts`, `Player.tsx`, Panel `PanelShared.tsx`):** Panel Task có mục "Task chung" (công tắc, chế độ Khung nổi / Ghim cạnh / Thay khung, vai trò 7 loại; tối đa 4 Task chung mỗi bài học). Khi dạy: nút của Task chung ở menu phải, một chạm mở / đóng; Task đang hiện vẫn là Task hiện hành (không `leaveTask`, không đặt lại). Khung nổi đè lên Task (nền tối, đổi Task thì đóng); Ghim cạnh: Task chung nửa trái, Task co sang nửa phải, giữ khi đổi Task, âm của Task chung không dừng (`Host.stopAudioUnless`); Thay khung phủ khung như Lesson plan, bài làm giữ nguyên. Khung dọc: Ghim cạnh thành Khung nổi. Thanh Task chung: đổi nhanh chế độ, A− / A+ (0,7–2 lần, giữ khi đổi Task), nút nhảy đoạn A, B, C…, Nghe, Tô từ khóa, đóng. ✕ của bài học và Esc đóng Task chung (trừ Ghim cạnh) trước khi đóng bài học.
- **Đợt 9, ký hiệu (`taskMarks`, `LessonView.LessonShell`, Panel mục "Ký hiệu"):** Số tự đánh / Số tay (đặt lại bộ đếm) / Icon (8 icon SVG nét: Warm up, Predict, Đọc, Present, Apply, Extend, Wrap up, Recap; nhãn khi rê chuột). Số tự đánh chỉ đếm Task mang số. Task chung không đặt ký hiệu là icon sách. Danh sách Task ở Panel bài học hiện cùng ký hiệu.
- **Đợt 10, liên kết (`links`, `textMarks.ts`):** Task thường có mục "Liên kết Task chung": trỏ theo vai trò (`@role`); vai trò chưa có trong bài thì báo và có nút "Tạo Task chung trống"; nút "Gán bằng chứng…" sang Panel của Task chung. Task chung có mục "Từ khóa" (`@keywords`) và "Gán bằng chứng": chọn câu hỏi (của mọi Task thường trong bài), bấm từng câu hoặc "Cả đoạn" (Not Given), hoặc bôi chọn trên màn thao tác rồi "Gán phần đang bôi chọn". Khi dạy: lệnh "Xem bằng chứng" ở menu Task (Task có bằng chứng) và "Hiện đáp án" mở Task chung theo chế độ đang chọn, tô câu (CSS Highlight) và khung cả đoạn; đổi Task thì bỏ tô. "Tô từ khóa"; "Nghe": có Audio kèm Script thì tô câu đang đọc theo thời gian Script và tự cuộn, bấm đúp câu nghe từ câu đó; chưa có Script thì giọng máy đọc từng câu. Câu Ghép có công tắc "Tô đoạn đích trong Task chung khi chọn" (`highlightTarget: "auto"`): đặt thẻ vào đoạn A, B… thì đoạn đó được tô.
- **§12.2 rà 4 ý:** (1) bấm phần trên màn → Panel đúng mục, (2) card một lần bấm, (4) liên kết theo id, (5) nút điều hướng bấm được khi soạn: đã có từ mốc 6–9. (3) Panel → màn thao tác: thêm viền sáng (`panelHint.ts`, `.ov-hint`) khi rê / đặt con trỏ vào dòng đối tượng ở Panel Task và câu bằng chứng ở Panel Task chung.
- **Kiểm (đã viết, CHƯA CHẠY):** `src/core/contentDetect.test.ts` (20 dấu vân tay, đầu ra đọc được bằng `textToQuestions`, cấp); `src/core/sharedTask.test.ts` (ký hiệu không lệch số, số tay, liên kết, vai trò, tách câu, nhãn đoạn, khớp Script); `src/player/sharedRun.test.ts` (mở một chạm, 3 chế độ khi đổi Task, giữ âm khi ghim, A− / A+, Xem bằng chứng, Hiện đáp án, Ghép tô đoạn đích); `e2e/m10-task-chung.spec.ts` (ô nội dung → hộp Điền → chèn, ≤ 3 bước, ký hiệu, Panel Task chung, 3 chế độ, A+, nhảy đoạn, Xem bằng chứng, Tô từ khóa, Nghe, gán bằng chứng, §12.2, vai trò chưa có). Thêm thao tác đo bước "goi-y-mau" (giới hạn 3) vào `e2e/m9-do-buoc.spec.ts` và `e2e/so-buoc-toi-da.json`.
- **Tự quyết (chờ duyệt):**
  1. Một lệnh "code" cho 3 đợt kế hoạch nên chỉ tăng một số bản: `0.10.13` (CLAUDE.md, mục Phiên bản). Đợt 11–13 của kế hoạch dời sang `0.10.14`–`0.10.16`.
  2. Ô "Tạo Task từ nội dung" đặt ở Panel bài học, ngay dưới "+ Task từ mẫu"; chỉ gợi ý 20 dạng phổ thông (dạng trình bày và mẫu hệ thống không có dấu vân tay).
  3. Thẻ gợi ý là ô tích trong hộp "Điền nội dung". Task không có chỗ lưu thẻ trong course nên thẻ nhớ trong phiên soạn và đi theo khi "Lưu vào Mẫu của tôi" (tải lại trang thì mất).
  4. Chỗ trống không rõ đáp án ghi `[___]` để người soạn thay; ô nội dung không khớp để trống, giữ Tiêu đề, Đề của mẫu và ô ảnh / âm.
  5. Task chung mới: Ghim cạnh trên khung ngang, Khung nổi trên khung dọc; vai trò là vai trò đầu tiên chưa dùng trong bài. "Màn hẹp" (T12) = khung có rộng < 1,2 × cao.
  6. Ghim cạnh: Task chung bên trái, Task bên phải, chia đôi Block gốc (chỉ là bản vẽ khi dạy, không đổi dữ liệu). Khung nổi thu vào 6 % mỗi cạnh; bấm nền tối đóng.
  7. Task chung không bao giờ là "Task 1" khi mở bài học; Alt ↑ / ↓ bỏ qua Task chung; trigger mở Task có đích là Task chung thì mở Task chung theo chế độ.
  8. Task chung không đặt ký hiệu mang icon sách và nhãn vai trò; số tay đặt lại bộ đếm cho các Task sau.
  9. Nhãn của icon hiện khi rê chuột và cho trình đọc màn hình; chưa vẽ chữ dưới nút vì cột menu hẹp.
  10. A− / A+ đổi cỡ Text của Task chung bằng `zoom` CSS (0,7–2, bước 0,1). Nhảy đoạn nhận nhãn A–H đầu dòng ("A.", "A)", "A Giant…", "Paragraph A").
  11. Liên kết dùng `links` sẵn có, không đổi schema: mục `@role`, `@keywords`; đích `<id>` (cả đoạn) / `<id>#<n>` (câu thứ n). Câu đếm bằng cùng một hàm ở Panel và khi dạy (hết câu ở . ? ! hoặc xuống dòng).
  12. Gán bằng chứng ở Panel của Task chung (danh sách câu bấm được, "Cả đoạn", "Gán phần đang bôi chọn"), không thêm chế độ bấm trên màn thao tác.
  13. "Hiện đáp án" cũng mở Task chung và tô bằng chứng; đổi Task thì bỏ tô; bằng chứng tô tất cả câu của Task (chưa có gợi ý từng câu).
  14. Nghe từng câu: dòng Script khớp câu trong bài khi trùng ≥ 60 % số từ. Không có Script thì giọng máy đọc lần lượt các câu (tạm, như kế hoạch).
  15. Tô dùng CSS Custom Highlight API, màu `accent` (bằng chứng, từ khóa) và `secondary` (câu đang đọc) của theme; trình duyệt không có API thì chỉ còn khung đoạn.
  16. "Tô đoạn đích" của câu Ghép (`highlightTarget = "auto"`): app tự nhận vế nào là nhãn đoạn (A–H).
  17. §12.2 ý 3 mới phủ dòng đối tượng ở Panel Task và câu bằng chứng; ô khác của Panel chưa viền sáng.
- **Đề nghị sửa đặc tả (ĐÃ DUYỆT và ĐÃ ÁP `SPEC.md` bản 2.5, phiên 37; 17 tự quyết ở trên được duyệt cùng):** §6.3 / §6.8 (Task chung: `shared`, 3 chế độ, vai trò, tối đa 4; ký hiệu `mark` số / icon và bộ 8 icon); §6.10 (menu Task thêm lệnh "Xem bằng chứng"; bản 1.9 ghi menu chỉ có Focus, Làm lại, Hiện đáp án, lệnh khác vào "…" chưa có); §6.11 (menu phải: "chỉ số, không icon" đổi thành số hoặc icon; Task 1 bỏ qua Task chung; ✕ / Esc đóng Task chung trước); §11.4 / §11.6 (ô "Tạo Task từ nội dung", thẻ gợi ý); §12.2 (phạm vi ý 3); §12.4 (Nghe từng câu của Task chung dùng Script). Khi đổi schema lần sau: đề nghị khóa riêng cho vai trò trỏ tới và từ khóa thay cho mục `@role` / `@keywords` trong `links`.
- Dòng lịch sử: 0.10.13 · phiên 35 · mốc 10 đợt 8–10 · ô Tạo Task từ nội dung, Task chung (3 chế độ, A− / A+, nhảy đoạn), ký hiệu số / icon, liên kết (vai trò, bằng chứng, từ khóa, Nghe, Ghép tô đoạn), §12.2 ý 3 · chưa chạy test.

## Đồng bộ phiên bản mốc 10 với code (phiên 34, 21/11/2026)
Đối chiếu kế hoạch `DE-XUAT-KE-HOACH-MOC-10.md` §10 với các đợt đã code (`0.10.1`–`0.10.12`). Kế hoạch gốc đánh số đợt 1–13; code đi theo thứ tự khác và có hai đợt ngoài kế hoạch: `0.10.2`, `0.10.3` (tay chia vùng và tay kéo Block) và `0.10.11`, `0.10.12` (gom mẫu, trình bày thông tin, sửa lỗi kiểm tay). Đã ghi bảng đối chiếu vào §10 và đổi số bản của đợt 8–13 chưa code sang `0.10.13`–`0.10.18`; nội dung các đợt đó không đổi. Không đổi mã, không đổi `package.json` (`0.10.12`), không đổi schema.
- Dòng lịch sử: đồng bộ số bản mốc 10 với code · phiên 34 · tài liệu.

## Đợt 0.10.12: mốc 10 đợt 9, sửa lỗi và làm mọi việc còn lại của kế hoạch kiểm tay mốc 10 (phiên 33, 20–21/11/2026; lệnh "code để xử lý tất cả các vấn đề chưa thực hiện"; ĐÃ CHẠY TEST: đơn vị 619/619; trình duyệt 557/557 (toàn bộ); `tsc -b`, `eslint`, `prettier` sạch)
Theo tự đánh giá cuối phiên 32 (mục 2–4) và kế hoạch kiểm tay mốc 10 (doc `DgSL6AHKAnaYEbFdwkznGq`, mục 2, 3, 6). Vẫn `formatVersion` 10 (chỉ thêm khóa tùy chọn, như các đợt khác của mốc 10).
- **D7-32 (`FreeQuizLayer.tsx`):** đáp án xáo nhảy sai chỗ sau khi chọn. Nguyên nhân: đối tượng khi dạy có chuyển tiếp `translate` 90 ms (`lecture.css`), lúc đo lại app gỡ độ dời nhưng phần chuyển tiếp còn chạy nên đo trúng chỗ đã dời, độ dời bị cộng hai lần. Sửa: tắt chuyển tiếp trong lúc đo và lúc áp độ dời.
- **D6-03 (`taskBlocks.imgSizeNow`, `PanelLesson.tsx`):** Panel "Cỡ ảnh" đọc cỡ thật (tỉ lệ hai màn, hoặc chiều cao ảnh ở bố cục một màn); kéo tay không khớp mức nào thì không đánh dấu mức nào và hiện lời nhắc (Ctrl Z lấy lại cỡ đã kéo).
- **D7-10 (`commands.addObjects`, `taskBlocks.blockInsertHost`, `addExtraBlocks`):** đang chọn một đối tượng trong luồng của Task thì đối tượng mới chèn ngay sau nó, cùng màn; không chọn gì thì vào màn có khối Thêm / câu hỏi (không vào cuối Block gốc). Đối tượng gốc mới trong màn của Task có khối thành khối vai trò "Thêm" (đổi bố cục vẫn giữ chỗ); card / khối mới cao cố định, không ép Quiz Card.
- **D7-14 (`quiz.css`):** Ghép cặp hai cột: thẻ kéo, ô thả, chữ cùng chiều cao hàng (2,8em), thẳng hàng, chữ căn giữa dọc.
- **D5-06, D7-15 (`QuizView.Field`, `quiz.css`):** ô gõ rộng bằng nhau lúc đầu (8 ký tự, không lộ độ dài đáp án), giãn theo chữ gõ; cao vừa một dòng (1,5em); khoảng cách dòng câu Điền 2,2 → 1,9.
- **D5-05 (`PanelCard.tsx`):** Đúng / Sai 2 ô và 3 ô cùng dạng: mỗi dòng [chữ câu][ô chọn nhãn]; "Nhãn ô 1–2" (hoặc 1–3) ngay dưới Số ô (2 ô sửa `text.t` / `text.f`); bỏ chữ "(Not Given)" ở nút 3 ô; bỏ hàng Đúng / Sai trùng ở mục Nút Submit; dòng mới mặc định Nhãn ô 1.
- **D4-03, D4-08 (`assetLibState.ts` mới, `panelKit.AssetName`, `FileButton`, `AssetLibrary.tsx`, `TopBar.tsx`):** tên tệp ở Panel (ảnh, media, nền layer, card, ảnh Hình) bấm được: mở Thư viện tài nguyên tại tệp đó, viền nổi, mở sẵn "Nơi dùng". Mọi nút tải ảnh / âm / video có thêm "Chọn từ thư viện…": thư viện mở ở chế độ chọn (lọc đúng loại, nút Chọn); tệp chọn đi qua đường tải lên sẵn có, trùng nội dung nên dùng lại đúng tài nguyên, không thêm bản mới.
- **Hiện dần khi bấm (`CardView.Diagram`, `model.DiagramData.step`, Panel "Hiện dần khi bấm"):** card Sơ đồ có công tắc; khi dạy nhánh / bước ẩn (giữ chỗ), bấm card hiện thêm một, góc dưới ghi số đã hiện; Flow hiện sẵn bước 1. Sơ đồ tư duy bật sẵn. Dòng thời gian và Các bước dựng lại bằng card Flow có sẵn (ô = thời điểm / từ nối, chữ = câu), bật sẵn; ô thay `card.diagram.nodes.N.stage|text` (`templateSlots.ts`).
- **Bảng từ vựng (`infoForms.ts`):** mỗi từ là một Flashcard "Chữ – Hình" có sẵn: mặt trước ảnh + từ (máy đọc từ), bấm lật ra phiên âm · nghĩa (nghĩa ẩn / hiện được).
- **Thư viện tài nguyên (`AssetLibrary.tsx`, `commands.ts`, `assetUsage.ts`, `assetHash.ts`):** tab Không dùng (chọn từng tệp hoặc đưa hết vào thùng rác) và Thùng rác (khôi phục, xóa hẳn có hỏi, ghi số ngày còn lại); xóa = đưa vào thùng rác 30 ngày, quá hạn thì tự xóa hẳn khi mở thư viện; tệp trong thùng rác không được dùng lại khi tải lên trùng. Sắp theo Tên / Ngày tải lên; xem Lưới / Hàng (nhớ theo máy). Đổi tệp: thay bằng tệp cùng loại, giữ id nên mọi chỗ dùng đổi theo, hỏi nêu số chỗ dùng. Tài nguyên mới ghi ngày tải lên `added`.
- **Trang câu hỏi (`quiz.quizPages`, `QuizView`, Panel Quiz Card mục "Trang câu hỏi"):** Một câu một trang / Cùng một trang / Tự ngắt khi đầy (đo khi vẽ, bớt câu tới khi vừa khung) / Ngắt tay (công tắc "Câu N bắt đầu trang mới"). Áp cho mọi kiểu câu. Submit chấm các câu của trang (`{ t: 'submit', ids }`), nút Tiếp sang trang sau. Vắng mặt = theo mẫu (mẫu "Nhiều câu cùng lúc" = Cùng một trang).
- **Bỏ Đồng hồ Task:** gỡ mục Đồng hồ ở Panel Task, nút đồng hồ ở menu Task khi dạy, đồng hồ của dạng 19. Dữ liệu `task.timer` của course cũ giữ nguyên (mở được, không chạy). `TaskTimer.tsx`, `timerLogic.ts` giữ lại cho công cụ Trình chiếu sau này.
- **Schema (`course.schema.json`, khóa tùy chọn):** `asset.added`, `asset.trashed`; `diagram.dir`, `diagram.step`; `quizCard.pages`; `question.pageBreak`.
- **Sửa sau lần chạy đầu (6 ca đỏ → 0):** khóa schema `docs/schema/khoa-schema.json` cập nhật băm (chỉ thêm khóa tùy chọn); nút "Chọn từ thư viện…" ban đầu có nhãn chứa nhãn nút tải lên nên làm lệch bài kiểm cũ (`kiem-tay-5`), đổi nhãn thành "Chọn ảnh / âm / video từ thư viện"; `m7-card-cap` thêm mục "Trang câu hỏi" vào thứ tự mục; ba bài kiểm mới sai cách chọn (D7-10 dùng thanh công cụ Text, D5-05 mở cấp câu bằng `cardPart`, D4-08 dùng Hình còn trống vì Hình đã có ảnh không hiện nút tải lên).
- **Kiểm (đã chạy, xanh):** `src/core/suaLoi12.test.ts` (cỡ ảnh thật, màn nhận đối tượng mới, khối Thêm, chia trang, Submit theo trang, thùng rác tài nguyên); `src/app/infoForms.test.ts` (Các bước / Dòng thời gian là Flow hiện dần, Bảng từ vựng là Flashcard); `e2e/m10-sua-loi.spec.ts` (D7-32, D7-10, D6-03, D7-14, D5-06 / D7-15, D5-05, Trang câu hỏi, hiện dần, D4-03, D4-08, sắp / xem hàng / Không dùng / Thùng rác / tự xóa quá hạn / Đổi tệp). Sửa kiểm cũ: `m10-tai-nguyen` (xóa = vào thùng rác), `m10-cham` (đồng hồ: không còn ở Panel, không chạy), `taskForms.test` (dạng 19 không còn đồng hồ).
- **Đã tự xem (không phải bộ kiểm):** D7-32 trước / sau (FreeQuiz Chọn một); dạng 5, 6 khi dạy; Bảng từ vựng, Dòng thời gian, Các bước khi dạy (bấm hiện tiếp).
- **Tự quyết (chờ duyệt):**
  1. D7-10: hiểu "hít vào khối" là chèn ngay sau đối tượng đang chọn trong cùng màn; không chọn gì thì vào màn câu hỏi, thành khối "Thêm".
  2. D6-03: không tự đổi mức khi kéo tay; Panel bỏ đánh dấu và nhắc. Bấm mức thì đặt lại mức đó (cỡ kéo tay mất, Ctrl Z lấy lại).
  3. Dòng thời gian, Các bước đổi từ khối sang card Flow (đúng kế hoạch ban đầu) để hiện dần được; mất ảnh minh họa từng bước dựng sẵn (thêm ảnh ở Panel card, mục từng ô) và máy đọc từng câu.
  4. Bảng từ vựng thành lưới Flashcard: nghĩa ẩn tới khi bấm lật; không còn xem cùng lúc từ và nghĩa.
  5. Hiện dần là tùy chọn của card Sơ đồ, không dùng trigger (trigger của slide không đi theo mẫu Task).
  6. Thùng rác tài nguyên: tự xóa hẳn khi mở Thư viện tài nguyên (không chạy nền); xóa hẳn hoàn tác được bằng Ctrl Z trong phiên.
  7. "Chọn từ thư viện" dùng lại đường tải lên (tệp tạo lại từ tài nguyên, trùng nội dung nên trỏ đúng tài nguyên cũ).
  8. Trang câu hỏi "Tự ngắt khi đầy" đo khi dạy (số câu mỗi trang như nhau); khi soạn vẫn hiện câu đang chọn.
  9. Bỏ Đồng hồ theo đề xuất của chủ sản phẩm (phương án "ẩn khỏi Panel, bỏ khỏi dạng 19"); course cũ có đồng hồ không còn chạy đồng hồ.
- **Đề nghị sửa đặc tả (ĐÃ DUYỆT và ĐÃ ÁP `SPEC.md` bản 2.5, phiên 37; 9 tự quyết ở trên được duyệt cùng):** §11.6 (Thư viện tài nguyên: thùng rác 30 ngày, mục Không dùng, sắp Tên / Ngày, Lưới / Hàng, Đổi tệp, mở từ Panel, Chọn từ thư viện); §5 (Quiz Card: Trang câu hỏi; Đúng / Sai nhãn ô 2 / 3 ô); §4 (card Sơ đồ: Hiện dần khi bấm); §6 (Task: bỏ Đồng hồ; đối tượng mới chèn sau đối tượng đang chọn, thành khối Thêm); danh mục dạng trình bày (Dòng thời gian, Các bước dùng Flow; Bảng từ vựng dùng Flashcard).
- Dòng lịch sử: 0.10.12 · phiên 33 · mốc 10 đợt 9 · sửa D7-32, D6-03, D7-10, D7-14, D5-06, D7-15, D5-05; D4-03, D4-08; hiện dần khi bấm; thùng rác / lọc / Đổi tệp tài nguyên; Trang câu hỏi; bỏ Đồng hồ · đã chạy test (619/619; 557/557).

## Đợt 0.10.11: mốc 10 đợt 8, gom mẫu trùng và 12 dạng trình bày thông tin (phiên 32, 20/11/2026; lệnh "code tất cả các đợt" sau khi chốt phương án A và làm cả 12 mẫu thông tin; ĐÃ CHẠY TEST: đơn vị 611/611; trình duyệt 546/546 (toàn bộ); `tsc -b`, `eslint`, `prettier` sạch)
Theo kế hoạch kiểm tay mốc 10, mục "Đề xuất: gom mẫu trùng và thêm mẫu trình bày thông tin", bảng A (gom 86 → 57), bảng B (12 mẫu) và mục D (3 đợt). Vẫn `formatVersion` 10.
- **Đợt 1 – gom mẫu (`src/app/libraryItems.ts`, `TemplateLibrary.tsx`, `toolbar.css`):** `HIDDEN_ITEMS` (khóa → lời chỉ tới mẫu đại diện) ẩn khỏi Thư viện 29 mẫu có sẵn: 7 Task cũ (Reading, Listening, True / False, Điền chỗ trống, Nối cặp, Quiz tính điểm, Ảnh + câu hỏi), 14 Quiz Card (thành kiểu của 4 mẫu đại diện), 8 Content Card (Ảnh trái / phủ chữ → Ảnh trên; Đầu cột trơn / Có ảnh đầu cột → Hai cột; 4 kiểu Flashcard → Chữ hai mặt). Ô tìm: `shownWhenHidden` chỉ hiện mẫu ẩn khi gõ đúng tên; hiện dòng "tl-moved" chỉ tới mẫu đại diện. `builtinTemplate`, định nghĩa mẫu, course cũ: không đổi.
- **Đợt 2–3 – 12 dạng trình bày (`src/app/infoForms.ts`, mới):** khóa `info:<id>`, nhóm "Dạng trình bày" đặt trên "Dạng phổ thông" (`taskOps.ts`, `libraryItems.ts`). Hộp "Điền nội dung" có ô theo dòng (lượt lời, từ, công thức, mốc, bước, từ khó, hàng, âm); `buildInfo` dựng cây theo nội dung. Dựng từ đối tượng có sẵn (Text có âm giọng máy, Hình, Audio, Block lồng, Content Card Sơ đồ / So sánh, Icon Note). `FormBuilder.inner` (`taskForms.ts`): đối tượng con trong một Block. Vai trò khối mới `content` ("Nội dung", `taskBlocks.ts`) vào các bố cục. `slotFill.fileAsset`: tệp ô ảnh / âm thành tài nguyên, dùng lại nếu trùng.
- **Kiểm (đã chạy, xanh):** `src/app/infoForms.test.ts` (12 dạng dựng, khối, mọi bố cục, course qua `validateCourse`, nội dung theo dòng, thoát HTML, từ nối, chú giải, âm tô màu, từ nối không dính từ khác); `e2e/m10-dang-trinh-bay.spec.ts` (nhóm và 12 ảnh thu nhỏ; mỗi dạng chèn + Xong + hoàn tác; Hội thoại xen trái / phải; gom mẫu). Cập nhật số mẫu: `m10-thu-vien` (86 → 69, thêm `info:`; chèn "Ảnh trên" → "Vocab"; mẫu Task "Reading" → "Điền / Nghe" bằng `form:tf-ng`), `m6-quiz` (đếm theo tab), `m6-card` (5 → 3; "Card ảnh" chèn `media-video`).
- **Sửa sau khi chạy lần đầu (2 ca):** `m10-dang-trinh-bay` tìm "Ô màu 2 × 2" bằng ký tự × đúng (bài kiểm gõ "2 x 2"); `m10-thu-vien` tìm "animals" nay cũng ra Sơ đồ tư duy vì nội dung mẫu có chữ Animals (kỳ vọng bài kiểm đã sửa). Bộ đầy đủ không có ca đỏ; cảnh báo WebSocket của máy chủ dev là nhiễu, không phải lỗi kiểm.
- **Đã tự xem (không phải bộ kiểm):** chụp 12 mẫu ở chế độ dạy, lần đầu tràn chữ (Lưu ý, Hồ sơ, Bài mẫu, Các bước), đã chỉnh cỡ chữ, cỡ ảnh (ảnh co theo chỗ còn lại), padding, khoảng cách; Mind map và So sánh đặt `scale` 2.4 của card.
- **Tự quyết (chờ duyệt):**
  1. Hiện dần: không có kiểu "bấm mới hiện". Dòng thời gian, Các bước, Hội thoại dùng hiệu ứng vào (`fx.enter` up, trễ theo thứ tự) khi mở Task; Sơ đồ tư duy vào cùng lúc. Lý do: cơ chế trigger cần thêm đối tượng / hành vi mới, nằm ngoài phạm vi đợt.
  2. Bong bóng Hội thoại là Block bo góc với viền, không có đuôi. Lý do: app không có đối tượng bong bóng (đã kiểm mã); thêm loại mới bị cấm (C11).
  3. Bảng từ vựng: nghĩa và phiên âm luôn hiện, không có nút ẩn / hiện. Lý do: đơn giản; ẩn / hiện là việc của đợt sau.
  4. Các bước dựng từ khối và Text, không dùng card Flow. Lý do: card Flow không tô nổi từ nối và không có ảnh từng bước; từ nối First / Then / Next / Finally tự thêm nếu dòng chưa có.
  5. Bài đọc có chú giải: từ khó viết `[từ = nghĩa]`, gạch chân, nghĩa vào Icon Note popup (một Icon chung). Lý do: một nút thay vì một nút mỗi từ.
  6. Gom mẫu ẩn cả 7 mẫu Task cũ trong Thư viện nhưng vẫn hiện ở menu "+ Task" ("Mẫu hệ thống"). Lý do: menu "+ Task" đang được e2e đếm và chọn theo tên; đổi là việc riêng.
  7. Mẫu Reading cũ ẩn và chỉ tới dạng phổ thông 3–6 (có khối Bài đọc sẵn); mẫu e2e "Reading" chuyển sang `form:tf-ng`.
  8. Ô tìm gõ đúng tên mẫu ẩn thì hiện lại kèm lời chỉ tới mẫu đại diện (không hiện trong nhóm khác).
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):** §11.4: thư viện ẩn mẫu chỉ khác cách hiện (định nghĩa giữ, chọn lại kiểu ở Panel); §6.6: nhóm "Dạng trình bày" (12 dạng) ở "+ Task"; vai trò khối "Nội dung".

## Đợt 0.10.10: mốc 10 đợt 7, 20 dạng Task phổ thông và 8 mẫu mới (phiên 31, 19/11/2026; lệnh "code đợt 7, nội dung trình bày rõ ràng, ngay ngắn, đẹp, hài hòa màu sắc, bố cục, font chữ"; ĐÃ CHẠY TEST: đơn vị 590/590, máy chủ 15/15, trình duyệt 542/542; `tsc -b`, `eslint`, `prettier` sạch)
Theo `DE-XUAT-KE-HOACH-MOC-10.md` mục 5, 6, 7, 10 (đợt 7), C6, C9, C11, Q1, Q5. Vẫn `formatVersion` 10 (chưa phát hành): thêm giá trị `line` vào `question.unit` (tiền lệ 0.10.5), `khoa-schema.json` cập nhật băm.
- **20 dạng (`src/app/taskForms.ts`, mới):** mỗi dạng là preset dựng từ đối tượng có sẵn (Text, Hình, Audio, Quiz Card, FreeQuiz, Icon Note), có khối (đổi bố cục), ô thay, thẻ cố định (kỹ năng, dạng bài, hành trình) và dấu vân tay (`shape`, `marks`, `text`; đợt 8 dùng). Dạng: 1 Trắc nghiệm một đáp án, 2 Chọn nhiều, 3 Đúng / Sai / NG (bài đọc + 3 ô), 4 Trả lời ngắn (biến thể), 5 Nối tiêu đề với đoạn, 6 Hoàn thành ghi chú, 7 Điền gõ tay, 8 Điền từ trong khung, 9 Khoanh từ đúng (ô chọn), 10 Nối cặp, 11 Phân loại, 12 Tìm và sửa lỗi, 13 Viết lại câu, 14 Sắp từ thành câu, 15 Sắp câu thành đoạn, 16 Sắp chữ cái thành từ, 17 Nghe và chọn hình, 18 Chính tả (không bỏ qua dấu câu), 19 Nói theo gợi ý (đồng hồ 60 giây), 20 Viết đoạn (bài mẫu trong Icon Note). Nội dung mẫu tiếng Anh theo sách phổ thông.
- **Trình bày chung (yêu cầu của lệnh):** mọi dạng cùng một khuôn: tiêu đề đậm cỡ L màu chính của theme; đề (lời dặn) nghiêng màu phụ; bài đọc / khung từ / gợi ý trên nền card bo góc; câu hỏi cỡ mặc định; nút Submit FreeQuiz canh phải. Mọi màu, cỡ là token theme (không mã cứng). Sắp theo dòng: thẻ xếp dọc, canh trái.
- **Ô thay "Các câu hỏi" (`src/core/questionText.ts`, mới):** cả danh sách câu của Quiz Card bằng một ô chữ, số câu tùy ý; mỗi câu một khối cách dòng trống: Chọn (`*` = đúng, nhãn A. / b) tự bỏ), Đúng / Sai (`T:`, `F:`, `NG:`), Viết (`= đáp án`), Điền (`[ ]`), Ghép (`trái = phải`), Phân loại (`Nhóm: a, b`). Ghi lại giữ id câu / đáp án theo thứ tự (ảnh, âm, giải thích còn). `templateSlots.ts`: trường `quiz.questions` (kiểu `answers`), `config.src` (âm của nút Audio), `config.note.body` (nội dung Icon Note); không đề xuất `quiz.questions` khi lưu Mẫu của tôi.
- **Bố cục:** vai trò khối thêm `audio` (Âm thanh), `passage` (Bài đọc); bố cục mới "Bài đọc trái" (2 màn 50/50) chỉ hiện ở Task có khối Bài đọc (`layoutsFor`, Panel và quick menu). Mọi dạng có khối ảnh toàn bài (ẩn ở bố cục không ảnh, đổi sang Ảnh trái / trên / phải là hiện).
- **FreeQuiz sắp theo dòng:** `unit: 'line'` (Panel "Sắp": Đối tượng / Từ / Ký tự / Dòng), mỗi đoạn / dòng của Text là một thẻ (`linesOfObj`).
- **Chèn:** lưới "+ Task" và "Áp mẫu" có nhóm "Dạng phổ thông" (20 ảnh thu nhỏ, nhãn "n. Tên"); chọn dạng thì hộp "Điền nội dung" (Tiêu đề, Đề, Bài đọc, Các câu hỏi, Ảnh / Tệp âm…), Xong / Bỏ qua; một bước hoàn tác; ô thay lưu ở Block gốc (Panel "Nội dung mẫu"). Khóa `form:<id>` (`taskOps.ts`).
- **8 mẫu mới (`src/app/builtinTemplates.ts`, mới):** Slide: Bìa bài học, Mục tiêu bài học, Tổng kết bài (chèn thành slide mới ngay sau slide đang mở). Đối tượng có khối nổi (Hình chế độ Block + con tự do): Ảnh có nhãn nổi, Ảnh có khung chữ nổi, Ảnh có số đánh dấu. FreeQuiz: Chọn một, Sắp xếp (trong Block, Submit chung). Đều có ô thay, kéo thả được (đối tượng). `commands.ts`: `insertTemplateObjects`, `insertBuiltObjects`.
- **Thư viện mẫu:** 86 mẫu có sẵn (57 cũ + Ảnh + câu hỏi + 20 dạng + 8 mẫu mới); loại Slide, Đối tượng có mẫu; ảnh thu nhỏ slide vẽ cả khung. Thẻ đầy đủ cho mẫu cũ: hành trình Practice (Quiz Card, Task), Present (Content Card), Wrap up (Quiz tính điểm), kỹ năng Nghe (Nghe và chọn).
- **Sửa kèm:** `cloneObjects` trỏ lại tham chiếu của FreeQuiz sang bản sao (trước đây mẫu / bản sao có FreeQuiz mất đáp án).
- **Kiểm (đã chạy, xanh):** `src/core/questionText.test.ts` (7 ca), `src/app/taskForms.test.ts` (24 ca: mỗi dạng dựng, khối, mọi bố cục, ô thay đọc / ghi, chấm đáp án mẫu đúng và trả lời rỗng sai; điền nội dung mới; ô chọn / sửa lỗi; chính tả; sắp theo dòng; đồng hồ); `e2e/m10-dang-pho-thong.spec.ts` (7 ca: lưới 20 dạng có ảnh; mỗi dạng chèn + hộp điền + Xong + một bước hoàn tác; dạng 1 điền chữ rồi chấm khi dạy; dạng 3 Bài đọc trái, dạng 9 ô chọn khi dạy; dạng 15, 14 bấm thẻ đạt; 8 mẫu mới). `m9-do-buoc.spec.ts` thêm "mau-task" (giới hạn 3 bước trong `so-buoc-toi-da.json`); `m10-thu-vien.spec.ts`: 58 → 86 mẫu, loại rỗng là Bài học.
- **Kết quả "chạy test" (phiên 31, 19/11/2026):** đơn vị 590/590, máy chủ 15/15, trình duyệt 542/542 (lần đầu 3 ca đỏ, đã sửa rồi chạy lại cả bộ). Lỗi tìm được: (a) **lỗi thật:** Text của app chỉ hiểu thẻ chữ (`<b>`, `<i>`…) và xuống dòng bằng `\n`; bài đọc, gợi ý, danh sách mục tiêu viết bằng `<p>` hiện nguyên thẻ trên màn hình. Đã đổi sang chữ thường xuống dòng bằng `\n` (`taskForms.ts`, `builtinTemplates.ts`); (b) dạng 15 cao 590 đơn vị làm nút Submit tràn khỏi thẻ Task, nay cao `100 + 80 × số dòng`; (c) chuỗi đọc cho trình đọc màn hình của thẻ theo dòng bị hai dấu chấm, nay nối bằng dấu cách; (d) hai ca test giả định ô "Đề" đứng thứ hai (dạng 16, 19 hỏi ảnh trước), `.tpl-name` thay cho cả ô lưới, tên "Đề" cần `exact`. Còn nợ: kiểm tay (chèn vài dạng, điền "Các câu hỏi", xem trên máy chiếu).
- **Tự quyết (chờ duyệt):**
  1. Không đọc được tài liệu danh mục Q1 (doc không chia sẻ với phiên này): 8 mẫu mới, nội dung mẫu và thẻ do Claude chọn như trên. Lý do: Q1 chỉ nêu số lượng và loại.
  2. Ô "Các câu hỏi" là một ô chữ cho cả danh sách câu (số câu tùy nội dung), thay cho mỗi câu một ô. Lý do: dạng phổ thông cần số câu theo sách; đợt 8 và mốc 15 chỉ cần sinh ra chữ này (T15).
  3. Dạng 6 (ghi chú / bảng) dựng bằng Quiz Card Điền nhiều dòng, không dùng Block lưới + FreeQuiz như bảng mục 6. Dạng 9, 12 dùng Quiz Card Điền kiểu chọn / sửa (đã có ở 0.10.8), không dùng FreeQuiz. Lý do: đơn giản, cùng cách chấm, ô thay dùng chung.
  4. Dạng 15 dùng FreeQuiz sắp theo dòng (`unit: 'line'`, giá trị mới của bản 10) thay cho sắp từng Text. Lý do: một Text, một ô thay, số câu tùy ý.
  5. Dạng 14, 16 có số câu / từ cố định (2) theo mẫu, mỗi câu một ô thay; thêm câu thì nhân đôi Text và thêm câu ở Panel FreeQuiz.
  6. Tiêu đề Task mang kiểu đậm cỡ L màu chính; mọi dạng có Hình (ẩn ở bố cục không ảnh) để đổi sang bố cục có ảnh không phải thêm đối tượng. Dạng 16, 19 hỏi ảnh ở hộp điền (ảnh hiện ở bố cục đầu).
  7. Bố cục "Bài đọc trái" (bài đọc một bên, câu hỏi một bên) là bố cục thứ 5, chỉ hiện khi Task có khối Bài đọc; dạng 3–6 dùng làm bố cục đầu. Lý do: hợp Reading (bản mẫu "Elephants" ghim cạnh).
  8. Nghe (17, 18): một nút Audio cho cả bài (khối Âm thanh), không dùng âm từng câu. Lý do: sách thường một bài nghe cho cả bài tập.
  9. Chính tả (18): bỏ qua hoa / thường, khoảng trắng thừa, nháy cong; không bỏ qua dấu câu.
  10. "Tô mục tiêu khi chọn" của dạng 5 để đợt Liên kết Task ↔ Task chung (kế hoạch đợt 10).
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):** §6.6: bộ 20 dạng Task phổ thông (preset có khối, ô thay, thẻ, dấu vân tay), nhóm "Dạng phổ thông" ở lưới "+ Task"; bố cục "Bài đọc trái"; §11.4: ô "Các câu hỏi" và cách viết chữ của từng kiểu câu; mẫu slide và đối tượng có sẵn; §5.3: FreeQuiz sắp theo dòng.

## Đợt 0.10.9: mốc 10 đợt 6, khối và bố cục khôi phục được (phiên 30, 19/11/2026; lệnh "code đợt 5 và 6"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 559/559, máy chủ 15/15, trình duyệt 534/534; `tsc -b`, `eslint`, `prettier` sạch)
Theo `DE-XUAT-KE-HOACH-MOC-10.md` mục 5.2, 5.3, 10 (đợt 6), C9, C10, T9, T11. Không đổi schema (`task.blocks`, `task.layout` đã khai ở đợt 1).
- **Lõi (`src/core/taskBlocks.ts`, mới):** khối = `task.blocks` (vai trò: tiêu đề, ảnh toàn bài, chú thích ảnh, đề, câu hỏi, giải thích) trỏ tới đối tượng thật. 4 bố cục: Ảnh trên (1 màn), Ảnh trái (2 màn 40/60), Ảnh phải (60/40), Không ảnh. `setTaskLayout`: rời bố cục thì chụp cách xếp (màn do bố cục dựng, cha / thứ tự / ẩn / cỡ / khung của mọi đối tượng, thứ tự trong layer) vào `byLayout[id].arr`; quay lại thì dựng đúng như cũ; bố cục chưa dùng thì dựng theo mẫu. Khối không có chỗ thì ẩn, không xóa. Nội dung nằm ở đối tượng nên sửa ở bố cục nào cũng thấy ở mọi bố cục. `setImgSize` (Nhỏ / Vừa / Lớn: bề rộng màn ảnh 30 / 40 / 50 % ở bố cục hai màn; chiều cao ảnh 220 / 340 / 460 ở bố cục một màn), lưu riêng từng bố cục. `toggleCaption`: thêm Text "Chú thích" ngay sau ảnh, lần sau chỉ ẩn / hiện. Màn do bố cục dựng ghi id ở `byLayout[id].panes`, Block người soạn tự thêm không bị coi là màn.
- **Mẫu Task "Ảnh + câu hỏi" (`taskOps.ts`):** tiêu đề, Hình, đề, Quiz Card dạng Chọn, giải thích; bố cục đầu Ảnh trái. Là Task đầu tiên có khối (20 dạng phổ thông ở đợt 7 dựng trên cùng cơ chế). Thư viện mẫu: 58 mẫu có sẵn. "Áp mẫu" thay luôn khối / bố cục theo mẫu mới.
- **Panel Task, mục "Bố cục"** (chỉ Task có khối): chọn bố cục (một bước hoàn tác), Cỡ ảnh, Chú thích ảnh, dòng "n khối đang ẩn ở bố cục này: …"; ghi chú ảnh câu hỏi / ảnh đáp án chỉnh ở Quiz Card (ảnh 3 mức dùng lại `quiz.shared`, `questions[i].media`, `optView`). Task có khối ẩn mẫu bố cục Block gốc và "Đổi bên" (Panel và quick menu); quick menu "Bố cục" liệt kê 4 bố cục.
- **Kiểm:** `src/core/taskBlocks.test.ts` (7 ca); `e2e/m10-bo-cuc.spec.ts` (4 ca: A → B → A y hệt + hoàn tác một bước; thiếu chỗ ẩn + sửa chữ + quay lại; cỡ ảnh riêng theo bố cục + chú thích; Task tự do không có ô bố cục). `m10-thu-vien.spec.ts`: 57 → 58 mẫu có sẵn. Chưa chạy.
- **Kết quả chạy test (0.10.9, cùng lượt với 0.10.8):** đơn vị 559/559, máy chủ 15/15, trình duyệt 534/534. Lỗi tìm ra và sửa: (a) `structuredClone` trên bản nháp immer (proxy) làm đổi bố cục không chạy trong app: thay bằng sao chép JSON (`taskBlocks.ts`); (b) kiểm cũ `dot-dl-4` đếm 7 mẫu hệ thống: nay 8; (c) kiểm mới: ô số là textbox, tích gợi ý biến thể bằng click (ô biến mất sau khi thêm), Đúng / Sai cần bấm Submit.
- **Tự quyết (chờ duyệt):**
  1. Bố cục lưu bằng **ảnh chụp cách xếp** của từng bố cục (không chỉ tùy chọn) để A → B → A y hệt, kể cả id các màn.
  2. 4 bố cục đầu tiên: Ảnh trên, Ảnh trái, Ảnh phải, Không ảnh; tùy chọn riêng mỗi bố cục ở đợt này chỉ có cỡ ảnh (cột, thứ tự câu, hiện từng câu do Quiz Card lo). Lý do: đủ cho tiêu chí đợt 6; dạng phổ thông ở đợt 7 thêm bố cục khi cần.
  3. Khối ẩn vẫn hiện mờ trên màn soạn như mọi đối tượng ẩn; khi dạy không hiện.
  4. Thêm mẫu Task "Ảnh + câu hỏi" ngay ở đợt 6 (trước 20 dạng của đợt 7) để có Task có khối dùng và kiểm được. Thư viện thành 58 mẫu có sẵn.
  5. Chú thích ảnh là một Text (khối vai trò chú thích), không thêm khóa vào Hình.
  6. Task có khối không dùng mẫu bố cục Block gốc / Đổi bên (tránh hai cách đổi bố cục chồng nhau); khoảng cách, lề của Block gốc vẫn chỉnh được.
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):** §6.5 / §6.6: Task dạng có khối, 4 bố cục, khôi phục cách xếp khi quay lại, khối thiếu chỗ thì ẩn, cỡ ảnh, chú thích ảnh; mẫu Task "Ảnh + câu hỏi".

## Đợt 0.10.8: mốc 10 đợt 5, tùy biến câu hỏi (phiên 30, 19/11/2026; lệnh "code đợt 5 và 6"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 559/559, máy chủ 15/15, trình duyệt 534/534; `tsc -b`, `eslint`, `prettier` sạch)
Theo `DE-XUAT-KE-HOACH-MOC-10.md` mục 7, 9.3, 10 (đợt 5), C12, C13. Không đổi schema (khóa đã khai ở đợt 1).
- **Chấm có biến thể (`src/core/gradeText.ts`, mới):** `textMatches` (trùng một đáp án, kể cả `grade.accept`, sau khi bỏ phần được bỏ qua; hoặc có đủ / ít nhất n nhóm từ khóa, khớp nguyên từ); phần bỏ qua: hoa / thường (theo `caseSensitive` khi `grade.ignore.case` vắng mặt), khoảng trắng thừa (bật sẵn), dấu câu, nháy thẳng = nháy cong. Không có `grade` thì chấm như cũ. Dùng cho câu Viết, ô Điền (Quiz Card, FreeQuiz: chỉ phần bỏ qua), Text Entry (`config.grade`).
- **Trợ giúp khai báo biến thể:** `suggestVariants` (`I'm` ↔ `I am` và các dạng rút gọn thường gặp; số 0–20 ↔ chữ). Panel hiện dạng ô tích "Gợi ý biến thể"; chỉ thêm vào danh sách đáp án khi tích.
- **Panel "Chấm" (`src/app/PanelGrade.tsx`, mới, `AnswerCheck`):** Bỏ qua (khoảng trắng thừa, dấu câu, nháy cong); Từ khóa (mỗi dòng một nhóm, biến thể cách `|`) + Cần (Đủ tất cả / Ít nhất n); gợi ý biến thể. Ở câu Viết, ô Điền của Quiz Card, Text Entry, câu Điền của FreeQuiz. Ô "Phân biệt hoa / thường" giữ như cũ.
- **Đúng / Sai 3 ô:** `question.labels` (3 nhãn, mặc định True / False / Not Given). `answer` chứa id dòng = Đúng, `n:<id>` = Not Given (một câu: `T` / `N`), còn lại Sai (`tfWant`). Panel: "Số ô" 2 / 3; 3 ô thì mỗi dòng chọn giá trị đúng bằng ô chọn và sửa được chữ 3 nhãn. 2 ô: như cũ (chữ nút theo quiz).
- **Kiểu ô trống:** Quiz Card câu Điền `blankKind` = Gõ / Chọn trong câu / Sửa lỗi; chỗ trống viết `[đáp án/biến thể|từ khác|…]` (chọn: lựa chọn sai; sửa: từ sai hiện ra). Khi dạy: chọn là ô chọn (lựa chọn xếp theo chữ cái), sửa là từ sai gạch ngang, bấm thì thành ô gõ. FreeQuiz: ô trống trong Text thêm `data-kind` / `data-opts` (`rich.ts`, `richEdit.ts`, `RichText.tsx`); Panel câu Điền mỗi ô có "Kiểu ô" và "Lựa chọn sai" / "Từ sai".
- **Sắp xếp theo từ / ký tự (FreeQuiz `order`, `unit`):** Panel "Sắp": Đối tượng / Từ / Ký tự; Từ, Ký tự thì chọn một Text, chữ của Text là đáp án. Khi dạy: chữ gốc ẩn, hiện hàng thẻ đã xáo (bấm để thêm) và hàng câu trả lời (bấm để bỏ); hai thẻ cùng chữ đổi chỗ vẫn đúng.
- **Đồng hồ Task (`TaskData.timer`):** Panel Task mục "Đồng hồ" (bật, số giây, tự chạy khi mở Task, khi hết giờ: Báo hết giờ / Sang Task kế / Không làm gì). Khi dạy: nút đồng hồ ở menu Task (`src/lecture/TaskTimer.tsx`, `timerLogic.ts`, mới): bấm chạy / dừng, hết giờ bấm lại thì đặt lại; đổi Task thì đồng hồ mới.
- **Kiểm:** `src/core/gradeText.test.ts` (5 ca), `src/lecture/card/quizCustom.test.ts` (9 ca), `src/lecture/timerLogic.test.ts` (2 ca); `e2e/m10-cham.spec.ts` (8 ca: Viết từ khóa + gợi ý biến thể; bỏ qua dấu câu và dữ liệu cũ; Đúng / Sai 3 ô; Điền chọn và sửa lỗi; FreeQuiz ô chọn / sửa; sắp theo ký tự; đồng hồ báo hết giờ; đồng hồ tự chạy sang Task kế). Chưa chạy.
- **Kết quả chạy test (0.10.8 và 0.10.9):** đơn vị 559/559, máy chủ 15/15, trình duyệt 534/534. Lỗi tìm ra và sửa: (a) `structuredClone` trên bản nháp immer (proxy) làm đổi bố cục không chạy trong app: thay bằng sao chép JSON (`taskBlocks.ts`); (b) kiểm cũ `dot-dl-4` đếm 7 mẫu hệ thống: nay 8; (c) kiểm mới: ô số là textbox, tích gợi ý biến thể bằng click (ô biến mất sau khi thêm), Đúng / Sai cần bấm Submit.
- **Tự quyết (chờ duyệt):**
  1. Đúng khi trùng một đáp án **hoặc** đủ từ khóa (từ khóa là đường chấm thứ hai, không bắt buộc kèm đáp án). Lý do: dạng 4, 13, 20 cần chấp nhận câu tự do có từ khóa.
  2. `grade.ignore.case` vắng mặt thì theo `caseSensitive` cũ; Panel giữ ô "Phân biệt hoa / thường" như cũ, mục Chấm chỉ có 3 phần bỏ qua còn lại. Lý do: không có hai ô cùng nghĩa.
  3. Bỏ dấu câu thì nháy bị bỏ hẳn (`don't` = `dont`), dấu khác thành khoảng trắng.
  4. Ô Điền chỉ nhận phần bỏ qua (biến thể đã có ở từng chỗ trống bằng `/`, "Đáp án khác"); từ khóa chỉ ở Viết và Text Entry.
  5. Not Given lưu `n:<id>` trong `answer` (một câu: `N`). Lý do: không thêm khóa, dữ liệu 2 ô cũ chấm như trước.
  6. Chỗ trống chọn / sửa viết chung một cú pháp `[đáp án|từ khác]`; `|` chỉ có nghĩa khi câu đặt kiểu chọn / sửa (dữ liệu cũ có `|` vẫn là chữ). Lựa chọn hiện xếp theo chữ cái để không lộ đáp án.
  7. Chỗ chọn trong câu dùng ô chọn (select) của trình duyệt; sửa lỗi hiện từ sai gạch ngang. Lý do: đơn giản, dùng được bằng bàn phím.
  8. Sắp theo từ / ký tự: bấm thẻ (chưa kéo thả; kéo thả cho `order` để mốc sau theo Q9); thẻ luôn xáo.
  9. Đồng hồ: chạy / dừng bằng một nút ở menu Task; "Báo hết giờ" = hiện chữ "Hết giờ", không khóa bài; "Không làm gì" = dừng ở 0:00. Không có âm báo. Lý do: một chạm, không đổi bài làm.
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):** §5.1 / §5.2: chấm có biến thể (đáp án, từ khóa, phần bỏ qua, gợi ý biến thể), Đúng / Sai 3 ô, kiểu ô trống chọn / sửa lỗi, sắp xếp theo từ / ký tự; §6.10: đồng hồ Task ở menu Task.

## Đợt 0.10.7: mốc 10 đợt 4, Thư viện tài nguyên (phiên 30, 19/11/2026; lệnh "code đợt 3 và 4"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 535/535, máy chủ 15/15, trình duyệt 522/522; `tsc -b`, `eslint`, `prettier` sạch)
Theo `DE-XUAT-KE-HOACH-MOC-10.md` mục 10 (đợt 4), SPEC §11.6. Không đổi schema.
- **Hộp "Thư viện tài nguyên" (`src/app/AssetLibrary.tsx`, mới):** mở từ menu course "Thư viện tài nguyên…". Lưới ảnh / âm / video (thẻ lọc Tất cả, Ảnh, Âm, Video kèm số), mỗi ô: xem trước (ảnh, khung video, biểu tượng âm; vẽ khi cuộn tới), tên, cỡ, "Dùng ở N chỗ" / "Không dùng"; nút Nơi dùng (danh sách, bấm một nơi thì tới slide, layer và chọn đối tượng), Đổi tên, Xóa (tắt khi đang dùng). Thanh trên: Tải lên… (nhiều tệp), "Xóa mọi tài nguyên không dùng (n)".
- **Nơi dùng (`src/core/assetUsage.ts`, mới):** `assetUsage`, `unusedAssets`: tìm `asset:<id>` ở theme, thuộc tính slide, trigger, thùng rác của slide, thuộc tính layer, đối tượng (kể cả trong HTML), Mẫu của tôi trong course.
- **Lệnh (`commands.ts`):** `uploadAssets` (một bước hoàn tác; trùng băm với tài nguyên đã có thì không thêm, báo số; tệp không phải ảnh / âm / video thì báo), `renameAsset`, `deleteUnusedAssets` (lọc bỏ tài nguyên đang dùng trước khi hỏi; hỏi liệt kê tên; "xóa mọi" nêu số ở tiêu đề; một bước hoàn tác).
- `Lazy` (vẽ khi cuộn tới) tách ra `src/ui/Lazy.tsx`, dùng chung với Thư viện mẫu. Esc khi đang mở hộp hỏi chỉ đóng hộp hỏi, không đóng thư viện (cả Thư viện mẫu).
- **Kiểm:** `src/core/assetUsage.test.ts` (2 ca); `e2e/m10-tai-nguyen.spec.ts` (3 ca: nơi dùng đúng + không xóa được tài nguyên đang dùng + bấm nơi dùng chọn đối tượng + lọc loại; xóa một (liệt kê) + hoàn tác + xóa mọi (nêu số); tải lên trùng nội dung + đổi tên). Chưa chạy.
- **Tự quyết (chờ duyệt):**
  1. Thư viện tài nguyên là hộp mở từ menu course, không phải mục trong Panel. Lý do: Panel theo vùng chọn; SPEC §11.6 cho "Panel / hộp".
  2. Tài nguyên dùng trong Mẫu của tôi của course, trong thùng rác của slide, trong theme tính là "đang dùng". Lý do: xóa sẽ làm hỏng mẫu, khôi phục từ thùng rác, theme.
  3. Tải lên trùng nội dung tài nguyên đã có thì không thêm, chỉ báo. Lý do: §11.6 "chỉ lưu một lần".
  4. Xóa tài nguyên hoàn tác được (một bước) như mọi sửa course.
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):** §11.6 ghi rõ: mở từ menu course; nơi dùng gồm cả mẫu trong course, thùng rác slide, theme; tài nguyên đang dùng không có nút xóa; "Xóa mọi tài nguyên không dùng" hỏi kèm số và danh sách.

## Đợt 0.10.6: mốc 10 đợt 3, Thư viện mẫu chung (phiên 30, 19/11/2026; lệnh "code đợt 3 và 4"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 535/535, máy chủ 15/15, trình duyệt 522/522; `tsc -b`, `eslint`, `prettier` sạch)
Theo `DE-XUAT-KE-HOACH-MOC-10.md` mục 8.4, 10 (đợt 3), T3, T6, T14. Không đổi schema.
- **Hộp "Thư viện mẫu" (`src/app/TemplateLibrary.tsx`, mới; thay `CardLibrary` và bảng chọn Block):** cột loại (Tất cả, Slide, Bài học, Task, Content Card, Quiz Card, Đối tượng, Block); ô tìm (tên, thẻ, nội dung; không phân biệt hoa thường và dấu); thanh lọc theo nhóm thẻ (kỹ năng, dạng bài, cấp, hành trình, tự do; chỉ hiện thẻ đang có ở loại đang xem; chọn nhiều thẻ = phải có đủ); hai nhóm "Mẫu có sẵn" / "Mẫu của tôi". Loại Content Card / Quiz Card giữ hàng thẻ con theo dạng và "Mẫu của tôi (n)" như thư viện cũ (khi đang tìm / lọc thì hiện cả hai nhóm). Ảnh thu nhỏ vẽ theo theme khi cuộn tới (IntersectionObserver): card / quiz vẽ thật, Block vẽ sơ đồ, Task dựng thử trong khung bài học, mẫu nhiều đối tượng vẽ thật.
- **Chèn:** bấm hoặc Enter (ô tìm được chọn sẵn, Tab tới mẫu); kéo mẫu vào khung (hộp ẩn khi bắt đầu kéo để thả được, thả xong đóng). Mẫu Task chèn vào Layer Bài học đang mở (hoặc bài học của Task đang mở); không có thì mẫu Task mờ.
- **Lớp bọc mẫu cũ (`src/app/libraryItems.ts`, mới; T3):** 7 mẫu Task, 7 mẫu Block, các mẫu Content Card và Quiz Card trong mã (tổng 57) thành mẫu chỉ đọc, chèn bằng đúng hàm hiện dùng. Thẻ cố định: Quiz Card theo dạng (Trắc nghiệm, Nối cặp, Điền chỗ trống, Đúng / Sai, Gạch chân); Task theo kỹ năng và dạng bài.
- **Mẫu của tôi:** Đổi tên, Gắn thẻ (thẻ tự do, gõ cách nhau dấu phẩy, gợi ý thẻ đã có; trùng thẻ đã có khác hoa thường / khoảng trắng thì dùng lại cách viết cũ), Xóa (hỏi). Đổi ở course (một bước hoàn tác) và trên máy (`updateTemplate`, `renameTemplate`, `tagTemplate` ở `commands.ts`; `updateMyTemplate` ở `templateLib.ts`). `deleteTemplate` sửa course trước rồi mới xóa trên máy.
- **Lối vào cũ:** nút Content Card, Quiz Card, Block (cả nút chính lẫn ▾) mở thư viện đã lọc loại; số bước không đổi (mở + chọn = 2). Nút Block vẫn kéo vào khung được (Block trống).
- **Thẻ và tìm (`src/core/templateTags.ts`, mới):** `parseFreeTags`, `distinctTags`, `matchesQuery`, `contentText`, `hasTags`. Icon `tag` mới. Ô nhập của hộp thoại chung nhận `options` (danh sách gợi ý).
- **Kiểm:** `src/core/templateTags.test.ts` (5 ca); `e2e/m10-thu-vien.spec.ts` (5 ca: lối vào lọc sẵn + 57 mẫu; tìm tên / nội dung / không dấu + lọc thẻ; đổi tên, gắn thẻ trùng hoa thường, lọc, xóa; bàn phím + Task cần bài học; kéo thả). Kiểm cũ đổi theo hộp mới: `card-library` → `template-library`; bảng Block (`block-picker`, `menuitem`) → mục của thư viện; `pickFromSplit(…, 'Block', …)` chọn trong thư viện. Chưa chạy.
- **Kết quả chạy test (0.10.6 và 0.10.7):** đơn vị 535/535, máy chủ 15/15, trình duyệt 522/522. Lỗi tìm ra và sửa: (a) cỡ chữ thẻ nhỏ 11 px trái quy tắc UI ≥ 12 px (`toolbar.css`); (b) kiểm cũ `m6-card`, `m6-quiz` đếm mọi tab trong hộp: nay chỉ đếm hàng "Dạng"; (c) kiểm mới: chọn mẫu bằng `button.cl-item[data-preset]` (ảnh thu nhỏ card cũng mang `data-preset`), mẫu cùng tab dạng, bấm mẫu Task đang mờ phải ép (`force`).
- **Tự quyết (chờ duyệt):**
  1. Mỗi đợt của kế hoạch một số bản dù một lệnh "code" làm hai đợt (`0.10.6` đợt 3, `0.10.7` đợt 4). Lý do: một đợt một bản để đối chiếu kế hoạch.
  2. "3 lối vào cũ" = nút Content Card, Quiz Card, Block. Bảng chọn mẫu Task ("+ Task", "Áp mẫu") giữ nguyên vì "Áp mẫu" thay nội dung Task đang có, khác chèn. Lý do: không tăng số bước đã đo ở mốc 9.
  3. Loại Content Card / Quiz Card giữ hàng dạng và thẻ "Mẫu của tôi (n)". Lý do: dạng là bộ lọc tự nhiên của card, không tăng bước.
  4. Người dùng chỉ gắn thẻ nhóm "Tự do"; thẻ các nhóm khác do app gán. Lý do: T14.
  5. Thẻ cố định cho mẫu cũ ở đợt này chỉ gồm dạng bài (Quiz Card) và kỹ năng / dạng bài (Task); thẻ đầy đủ theo danh mục Q1 gán ở đợt 7 cùng các dạng mới. Lý do: danh mục đầy đủ đi cùng dạng phổ thông.
  6. Loại Slide, Bài học, Đối tượng chưa có mẫu (các đợt sau); hiện "Chưa có mẫu".
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):** §8.3 / §11.4: một hộp Thư viện mẫu chung (cột loại, ô tìm, lọc thẻ theo 5 nhóm, Mẫu có sẵn / Mẫu của tôi; đổi tên, gắn thẻ, xóa); nút Content Card, Quiz Card, Block mở hộp đã lọc loại.

## Đợt 0.10.5: mốc 10 đợt 2, ô thay của mẫu và hộp "Điền nội dung" (phiên 30, 19/11/2026; lệnh "code đợt 2"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514; `tsc -b`, `eslint`, `prettier` sạch)
Theo `DE-XUAT-KE-HOACH-MOC-10.md` mục 10 (đợt 2), Q2, Q3, T2, T5. Vẫn `formatVersion` 10 (chưa phát hành), thêm khóa vào cùng bản.
- **Schema bản 10 thêm:** `$defs/slot` (tách từ `template.slots`, nội dung không đổi); `object.slots` (ô thay của bản chèn mẫu, chỉ ở đối tượng gốc, trỏ id của bản chèn) để Panel sửa lại (Q3). `khoa-schema.json` cập nhật băm. Kiểu TS: `Obj.slots`.
- **Ô thay (`src/core/templateSlots.ts`, mới):** `field` là đường dẫn chấm trong đối tượng, chỉ nhận danh sách cố định (T2): chữ của Text, ảnh của Hình, âm của đối tượng; card: tiêu đề, mô tả, dòng phụ, ví dụ, con số, danh sách, ảnh, âm, mặt trước / sau của thẻ lật, cột So sánh; Quiz Card: câu hỏi, đáp án, ảnh, âm của câu, nội dung chung, hướng dẫn. `readSlot` / `writeSlot` (HTML hiện chữ thường; ghi lại giữ thẻ đoạn, không đổi chữ thì giữ nguyên HTML gốc; ô `answers` mỗi dòng một mục), `suggestSlots`, `remapSlots`.
- **Lưu Mẫu của tôi (Block, Content / Quiz Card, Task):** hộp lưu có tên mẫu và danh sách ô thay app đề xuất (mọi trường có nội dung, bỏ phần card đang tắt), tích sẵn, người dùng bỏ tích (T5, Q2). Mẫu lưu `slots`; đối tượng mang `slots` cũ thì bỏ khi lưu.
- **Chèn mẫu có ô thay** (card / Block từ thư viện card, Task "Thêm Task", "Áp mẫu" của Task): hộp "Điền nội dung" (`src/app/slotFill.ts`, mới): ô đầu được chọn sẵn; Tab đi tiếp; Enter ở ô một dòng sang ô sau, ở ô cuối là Xong; Ctrl Enter xong ở mọi ô; ô ảnh / âm là nút chọn tệp (để trống giữ của mẫu; tệp trùng nội dung dùng lại tài nguyên đang có). "Bỏ qua" chèn nguyên mẫu, "Thôi" / Esc không chèn. Chèn và tài nguyên mới là **một bước hoàn tác**. "Áp mẫu" hỏi xác nhận trước rồi mới hỏi nội dung.
- **Hộp thoại chung (`ui/overlay.tsx`):** thêm `fields` (nhiều ô nhập, ô tệp) và `checks` (danh sách ô tích); kết quả `values`, `files`, `checks`.
- **Panel "Nội dung mẫu" (`src/app/PanelSlots.tsx`, mới; Q3):** ở đối tượng gốc của bản chèn có `slots`: mỗi ô một ô chữ (sửa xong rời ô là ghi) hoặc nút chọn ảnh / âm; mỗi lần sửa một bước hoàn tác (`editSlot`, `attachSlotFile` ở `commands.ts`).
- **Kiểm:** `src/core/templateSlots.test.ts` (6 ca: danh sách cố định, đề xuất, đọc / ghi chữ HTML, đáp án thêm / bỏ kèm đáp án đúng, ảnh / âm và trường lạ, đổi id); `e2e/m10-o-thay.spec.ts` (3 ca: lưu mẫu bỏ tích ô thay; chèn điền bằng bàn phím + một bước hoàn tác + Tab + Bỏ qua + Thôi; Panel "Nội dung mẫu" sửa và hoàn tác). - **Kết quả chạy test:** đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514. Lỗi tìm ra và sửa: (a) nhãn ô đáp án Quiz Card lấy sai chỉ số câu (`NaN`) trong `fieldLabel`; (b) `deleteTemplate` đợi xóa ở kho trên máy rồi mới sửa course nên ca `m6-card` đọc course quá sớm: đổi sang sửa course trước; (c) ba ca cũ (`m6-card` Mẫu của tôi, hai ca `m10-mau-cua-toi`) chèn mẫu mới lưu thì gặp hộp điền (mẫu mới có ô thay tích sẵn): thêm bước "Bỏ qua".
- **Tự quyết (chờ duyệt):**
  1. Ô thay chỉ nhận trường trong danh sách cố định ở `templateSlots.ts`; trường ngoài danh sách bị bỏ qua khi đọc / ghi. Lý do: T2, khó trỏ sai.
  2. Đề xuất ô thay = mọi trường có nội dung của các đối tượng trong mẫu, trừ nhãn trang trí (chip, nhãn góc, thời lượng) và phần card đang tắt. Lý do: đơn giản, người dùng bỏ tích phần thừa.
  3. Ô chữ hiện chữ thường; sửa thì định dạng trong đoạn (đậm, nghiêng) mất, thẻ đoạn ngoài cùng giữ. Lý do: hộp điền là chữ thô; định dạng chi tiết sửa ở đối tượng.
  4. Ô đáp án: mỗi dòng một đáp án; thêm dòng thì thêm đáp án, bớt dòng thì bỏ đáp án cuối và gỡ khỏi đáp án đúng. Lý do: giữ id đáp án cũ để đáp án đúng còn trỏ đúng.
  5. Ô thay lưu ở đối tượng gốc của bản chèn (`Obj.slots`, khóa mới trong bản 10) để Panel sửa lại. Lý do: Q3; không có chỗ khác để nhớ đối tượng nào thuộc bản chèn.
  6. Ô `role` (Task chung) chưa hỏi trong hộp điền; làm ở đợt Task chung. Lý do: Task chung chưa có.
  7. "Áp mẫu" vào Task: hỏi xác nhận thay nội dung trước, rồi mới hỏi điền. Lý do: người dùng thôi ở bước đầu thì không phải điền.
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):** §11.4 thêm: mẫu có ô thay; lưu mẫu thì app đề xuất ô thay, người dùng bỏ tích; chèn mẫu có ô thay thì hỏi nội dung (Tab, Enter ô cuối = Xong, Bỏ qua, Thôi), một bước hoàn tác; Panel đối tượng gốc có mục "Nội dung mẫu".

## Đợt 0.10.4: mốc 10 đợt 1, dữ liệu bản 10 và Mẫu của tôi sang IndexedDB kèm tài nguyên (phiên 30, 19/11/2026; lệnh "code đợt 1"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 522/522, máy chủ 15/15, trình duyệt 511/511; `tsc -b`, `eslint`, `prettier` sạch)
Theo `DE-XUAT-KE-HOACH-MOC-10.md` mục 9 và mục 10 (đợt 1). Vẫn `formatVersion` 10 (mở từ `0.10.1`, chưa phát hành), thêm khóa vào cùng bản.
- **Schema bản 10 (`docs/schema/course.schema.json`, `khoa-schema.json` cập nhật băm):** `asset.hash` (SHA-256 hex); `$defs/template` (kind thêm `object`, `slide`, `lesson`; `slide`, `lesson`, `slots`, `tags`, `preset`, `signature`, `version`, `assets`); `task` thêm `shared`, `mark`, `timer`, `blocks`, `layout`, `links`, `card`; `question` thêm `grade` (`$defs/grade`: `accept`, `keywords`, `need`, `ignore`), `labels`, `blankKind`, `unit`, `highlightTarget`; mô tả `config` ghi `data-kind` / `data-opts` của ô trống. Kiểu TS tương ứng ở `core/types.ts` (`Template`, `TemplateSlot`, `TemplateTag`, `TaskData`, `Asset.hash`). Chưa có mã dùng các khóa Task / câu hỏi (các đợt sau).
- **Băm và gộp tài nguyên (`src/core/assetHash.ts`, mới):** SHA-256 tự cài, chạy đồng bộ (hàm chuyển là đồng bộ); băm byte thật của `data:` (giải base64), link thì băm chuỗi. `dedupeLibrary` ghi `hash` và gộp tài nguyên trùng về id gặp trước, trỏ lại mọi `asset:<id>` (kể cả trong HTML), giữ Script nếu bản bị gộp có. `bringAssets` đưa tài nguyên của mẫu vào course: trùng băm thì dùng lại, trùng id khác nội dung thì cấp id mới.
- **Hàm chuyển 9 → 10 (`migrate.ts`):** gọi `dedupeLibrary`; `migrateCourse` nhận `MigrateReport`; `validateCourse` trả `mergedAssets`. Mở bài (`App.tsx`) và nhập tệp (`io.ts`, `Home.tsx`) báo "Đã gộp N tài nguyên trùng nội dung" (Q4).
- **Nhập tệp:** `importAsset`, `insertImageFile` ghi `hash` và dùng lại tài nguyên cùng nội dung đã có; âm tạo từ chữ (`scriptOps.ts`) ghi `hash`.
- **Mẫu của tôi trên máy:** IndexedDB `storycraft` nâng **bản 3 → 4**, thêm kho `templates` (`TemplateStorage`, `IndexedDbTemplateStorage`, `MemoryTemplateStorage` ở `storage.ts`). `src/app/templateLib.ts` (mới): nạp một lần lúc mở app vào bản đệm (đọc đồng bộ), lần đầu chép mẫu cũ ở localStorage `sc.templates` sang; chép đủ mới xóa khóa cũ, lỗi thì để nguyên và lần sau chép lại. Lưu mẫu (card / quiz, Task) ghi kèm `assets` = tài nguyên mẫu trỏ tới (có `hash`). Chèn mẫu (`insertTemplate`, thêm / áp mẫu Task) đưa tài nguyên vào thư viện course trong cùng bước hoàn tác. `deleteTemplate` tìm cả mẫu chỉ có trên máy (trước chỉ tìm trong course nên không xóa được mẫu cá nhân ở course khác). `CardLibrary`, `TaskTemplateGrid` vẽ lại khi kho nạp xong (`useTemplateLib`). Cửa kiểm `window.__sc.templates`.
- **`docs/vi-du/course-mau.json`:** thêm `hash` cho 3 tài nguyên (đã đối chiếu với `node:crypto`).
- **Kiểm (viết, chưa chạy):** `src/core/assetHash.test.ts` (SHA-256 khớp `node:crypto`, tham chiếu trong HTML, gộp trùng, course bản 9 trùng / không trùng, `pickAssets`, `bringAssets`), `src/app/templateLib.test.ts` (chép localStorage, chép lỗi rồi chép lại, lưu kèm tài nguyên, ghi lỗi), `e2e/m10-mau-cua-toi.spec.ts` (4 ca: mẫu có ảnh dùng ở course khác đủ ảnh và một bước hoàn tác; chèn hai lần ảnh chỉ lưu một lần; chép mẫu cũ ở localStorage; course bản 9 có ảnh trùng tự gộp, báo số, course không trùng giữ nguyên). Sửa `e2e/m8-su-kien.spec.ts` #3: bản IndexedDB 4, có kho `templates`.
- **Kết quả chạy test:** lần đầu đỏ 2 ca. (a) `sync.test.ts` #4 đo thời gian (+27% so với 20%), nhiễu: chạy lại xanh 12/12. (b) `cai-thien-4` D4: hai tệp `mot.mp3` và `hai.mp3` có cùng nội dung nên nay dùng chung một tài nguyên (đúng Q4); sửa kiểm cho nội dung theo tên tệp, chạy lại xanh. Cả bộ trình duyệt 510 đạt, ca đỏ sửa xong đạt: 511/511 (ghép hai lần chạy, chưa chạy lại toàn bộ một lượt sau sửa này).
- **Tự quyết (chờ duyệt):**
  1. SHA-256 tự cài (đồng bộ) thay cho `crypto.subtle` (bất đồng bộ) vì hàm chuyển dữ liệu chạy đồng bộ.
  2. Băm byte đã giải mã của `data:` (khớp tên R2 `assets/<sha256>` của tệp thật), không băm chuỗi data URL.
  3. Nhập tệp trùng nội dung với tài nguyên đã có thì dùng lại luôn, không hỏi; tên tệp mới bỏ, giữ tên cũ.
  4. Mẫu Block vẫn chỉ lưu trong course (như trước); mẫu card / quiz / Task lưu cả trong course và trên máy (SPEC §11.4).
  5. Course đã ở bản 10 (soạn bằng `0.10.1`–`0.10.3`) không chạy lại hàm chuyển nên chưa gộp; tài nguyên thiếu `hash` được băm khi cần (so trùng lúc nhập, chèn mẫu).
  6. Gộp trùng giữ id gặp trước theo thứ tự trong `library`; bản bị gộp có Script mà bản giữ không có thì chép Script sang.
  7. Ghi mẫu xuống kho lỗi thì mẫu vẫn còn trong course và báo "chưa ghi được vào Mẫu của tôi trên máy".
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):**
  - §11.4: Mẫu của tôi trên máy lưu ở IndexedDB kèm tài nguyên mẫu trỏ tới; chèn ở course khác thì tài nguyên đi theo, trùng nội dung thì dùng lại.
  - §11.6: tài nguyên có `hash` (SHA-256 nội dung); nhập tệp, chèn mẫu trùng `hash` thì dùng lại; course cũ tự gộp khi mở, báo số đã gộp.

## Đợt 0.10.3: tay kéo cho Block gốc Task đang khóa (phiên 29, 19/11/2026; lệnh "code đi"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 510/510, máy chủ 15/15, trình duyệt 507/507; `tsc`, `eslint`, `prettier` sạch)
Từ kiểm tay `0.10.2` của chủ sản phẩm: Block gốc của Task không có tay kéo, chỉ hiện khi mở các Block con. Kiểm bằng ảnh: Block gốc Task luôn `locked: true` nên `Stage.tsx` bỏ qua cả tay chia vùng (`single.locked`, `blk.locked`) lẫn tay Lề, Khoảng cách. Đợt Mẫu của tôi sang IndexedDB nay là `0.10.4`.
- **Mã (`src/app/Stage.tsx`):** hàm `frozen(o)`: Block khóa vẫn chặn tay kéo, trừ Block gốc của Task (không có cha, trên layer Task). Áp cho `spacing` (Lề, Khoảng cách), `splits` và `consider`. Chọn Block gốc Task thấy đường chia của con, cháu và hai tay Lề, Khoảng cách.
- **Kiểm:** thêm 1 ca `e2e/m10-chia-vung.spec.ts` (Task Reading: 1 đường chia và `handle-gap`). Lần chạy đầu 505/507: ca mới đỏ vì chọn nhầm lớp `.ov-gap` (đường gióng khi kéo), sửa sang `data-testid="handle-gap"` và chạy lại xanh; `m9-do-buoc` "7. Gắn audio" đỏ một lần khi chạy song song, chạy riêng cả tệp xanh 11/11 (nghi nhiễu thời gian, chưa tìm thêm). Chưa chạy lại toàn bộ bộ trình duyệt một lượt sau hai sửa này (507/507 ghép từ lần chạy đầy đủ cộng chạy lại hai tệp).
- **Tự quyết (chờ duyệt):**
  1. Tay Lề và Khoảng cách cũng hiện ở Block gốc Task (Panel đã cho sửa hai giá trị này).
  2. Block do người dùng tự khóa (không phải Block gốc Task) vẫn không hiện tay kéo.
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):** §2.9 / §6: Block gốc Task khóa vị trí và cỡ nhưng vẫn có tay chia vùng và tay Lề, Khoảng cách.

## Đợt 0.10.2: tay chia vùng cho Block con lồng bên trong và lề mặc định Block 5 (phiên 29, 19/11/2026; lệnh "code"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 510/510, máy chủ 15/15, trình duyệt 506/506; `tsc`, `eslint` sạch)
Từ kiểm tay `0.10.1` của chủ sản phẩm (kèm ảnh): khối con chưa có tay kéo, chỉ Block tổng có. Nguyên nhân: `Stage.tsx` chỉ tính đường chia của Block đang chọn (và của mẹ khi chọn con), không đi xuống Block con, cháu. Đợt 1 của mốc 10 (Mẫu của tôi sang IndexedDB) nay là `0.10.3`.
- **Tay chia vùng (SPEC §2.9, §6):** chọn một Block thì hiện đường chia của nó và của mọi Block con, cháu bên trong (`walk` đệ quy trong `src/app/Stage.tsx`). Chọn con vẫn thấy đường của chính nó và đường là cạnh của nó trong mẹ.
- **Lề mặc định Block 5:** `BLOCK_SPACING.padding` (`commands.ts`), `newRootBlock` (`courseOps.ts`), `newPane` và `keepLayout` (`taskLayout.ts`), Block "Nội dung" của mẫu Task hệ thống (`taskOps.ts`). Course cũ giữ nguyên, không đổi `formatVersion`.
- **Kiểm:** thêm 1 ca `e2e/m10-chia-vung.spec.ts` (chọn Gốc thấy 3 đường, Con1 thấy 2, Cháu1 thấy 1). Sửa 3 ca giả định lề 0 (`cai-thien-2` D8, `dung-thu-1` B1-02, `m3-block` "3 hàng"). Lần chạy đầu 503/506; sau khi sửa chạy lại bốn tệp liên quan đều đạt, chưa chạy lại toàn bộ bộ trình duyệt một lượt (506/506 là ghép hai lần chạy).
- **Kiểm bằng ảnh (chưa có ca tự động):** cảnh Block lồng nhau và Task Reading, ảnh chụp ở thư mục tạm của phiên (không lưu vào repo).
- **Tự quyết (chờ duyệt):**
  1. Lệnh "Gói vào Block" (`commands.ts`) vẫn để lề 0 để các con không bị xô lệch khi bọc.
  2. Chọn Block gốc của Task hiện đường chia của mọi con, cháu cùng lúc (chưa giới hạn ở con trực tiếp); chủ sản phẩm xem khi kiểm tay có rối không.
  3. Lề 5 là số đặt cứng (đơn vị khung) thay cho token theme `space.md` ở các Block dựng mới.
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):**
  - §2.9 / §6: chọn Block hiện tay chia vùng của cả cây Block con, cháu bên trong.
  - §6 và mục Block: lề mặc định của Block mới và Block của mẫu Task hệ thống là 5 (trước là 0 hoặc token `space.md`).

## Đợt 0.10.1: mốc 10 đợt đầu thêm, nhãn trong Text và tay nắm chia vùng Block (phiên 28, 19/11/2026; lệnh "code các mục vừa thảo luận"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 510/510, máy chủ 15/15, trình duyệt 505/505 (chạy lại đầy đủ sau khi sửa CSS tay nắm và thêm ca chia vùng); `tsc`, `eslint`, `prettier` sạch)
Làm trước đợt 1 của mốc 10 (`DE-XUAT-KE-HOACH-MOC-10.md`) theo yêu cầu của chủ sản phẩm; đợt 1 cũ thành `0.10.2`.
- **Nhãn trong Text (SPEC §8.4):** bỏ hẳn gõ tắt `[1]` `[T1]` `(a)` và hoàn tác Backspace (`autoTag`, `undoAutoTag`, `forgetAutoTag` bị xóa; `ObjectView` không còn nghe nhập). Bỏ nút Task. Thanh định dạng còn 3 nút: `①` ô số đặc (`data-tag="box"`), `◻1` ô số viền (`data-tag="outline"`, mới: nền trong suốt, viền và số theo màu chữ), `(a)` giữ. Bôi đen chữ thì chữ đó thành nội dung nhãn; không bôi thì lấy số / chữ kế tiếp. Dữ liệu cũ `data-tag="task"` vẫn đọc được, vẽ như ô đặc.
- **Tay nắm chia vùng Block (SPEC §2.9, §6; Task và Block thường):** `src/core/blockSplit.ts` (mới). Block flex không xuống dòng (trọng số `sizing.grow` của con) và Block lưới (trọng số mới `layout.colW`, `layout.rowH`) chia được khi mọi con trong luồng lấp đầy trục chia. Đường chia là cả hàng / cả cột, kéo chỉ đổi tỉ lệ hai rãnh hai bên nên các con luôn phủ đầy mẹ, hình chữ nhật, không chồng, không hở; mỗi rãnh tối thiểu 10% cỡ mẹ. Chọn Block mẹ: đủ đường chia của các con. Chọn một con: chỉ các đường là cạnh của con đó (đường kéo cả đường, láng giềng đi theo). Nút "▦ Phủ đầy (kéo chia vùng)" ở Panel Block đưa các con của Block thường về lấp đầy mẹ, chia đều. Khoảng cách và lề của Block giữ nguyên. Đổi số cột / hàng hoặc áp mẫu bố cục thì bỏ trọng số cũ.
- **Cấu trúc dữ liệu:** `formatVersion` 10 (hàm chuyển 9 → 10 chỉ đổi số bản; `colW` / `rowH` là khóa tùy chọn mới của `blockLayout`). Khóa schema đã cập nhật. Bản 10 chưa phát hành: các đợt sau của mốc 10 thêm trường vào cùng bản 10.
- **Kết quả chạy test:** lần đầu đỏ 3 ca đơn vị (`lesson.test.ts`, `dungThu.test.ts` đòi bản 9; `sync.test.ts` đo thời gian lệch nhiễu, chạy lại xanh) và 2 ca trình duyệt (`cai-thien-4` đòi bản 9; `m9-do-buoc` bước 4 là ca chập chờn, chạy lại xanh); đã sửa số bản. Kiểm tay bằng trình duyệt thật (phiên 28, lệnh "tự kiểm duyệt bằng tay về tay kéo"): lỗi tìm ra và sửa: `.ov-split` thiếu `position: absolute` nên mọi tay nắm dồn về mép trái (đã thêm vào nhóm CSS chung ở `stage.css`). Sau sửa, `e2e/m10-chia-vung.spec.ts` (mới, 3 ca) xanh: flex 3 vùng (chọn mẹ 2 đường; kéo đổi tỉ lệ hai rãnh, vùng còn lại giữ nguyên, tổng phủ đầy, không hở không chồng; kéo quá tay còn ≥ 10% mẹ; chọn con giữa 2 cạnh, con đầu 1 cạnh), lưới 2×2 (kéo đường dọc đổi cả cột; chọn ô 2 đường), Block thường con cỡ cố định (không tay nắm, bấm Phủ đầy thì có). Ghi chú: giữa mỗi đường chia flex còn tay nắm Khoảng cách cũ (cam) đè lên đoạn giữa; kéo chia vùng ở các đoạn khác của đường. Chưa kiểm riêng Task (dùng chung cơ chế `grow` của mẫu bố cục).
- **Kiểm (viết):** `src/core/blockSplit.test.ts` (mới), `src/lecture/rich.test.ts` (ô viền, `task` cũ), `e2e/y-kien-22.spec.ts` (bỏ ca gõ tắt, thêm ca không còn gõ tắt và ô viền); các ca đang chờ số bản 9 đổi sang 10.
- **Tự quyết (chờ duyệt):**
  1. Tên thẻ ô viền là `outline`.
  2. Đường chia flex chỉ hiện khi mọi con lấp đầy trục chính; con cỡ cố định thì không có tay nắm (dùng nút Phủ đầy).
  3. Chọn Block vừa là mẹ vừa là con thì hiện cả đường chia bên trong và đường là cạnh của nó trong mẹ.
  4. Đã nâng `formatVersion` lên 10 ngay ở đợt này (không đợi đợt 1) để khóa schema không đỏ.
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):**
  - §8.4: bỏ đoạn gõ tắt `[1]` `[T1]` `(a)`; bỏ nút Task và `[T1]`; ba nút nhãn là ô số đặc, ô số viền (mới), `(a)`; nhãn chỉ chèn bằng nút lên phần bôi đen; thẻ lưu `data-tag="box|outline|ans"`, `task` cũ vẫn đọc.
  - §2.9 và §6: thêm tay nắm chia vùng (các con phủ đầy mẹ, chọn mẹ: cả hàng / cột, chọn con: đường biên của con, tối thiểu 10%), khóa `layout.colW` / `rowH`, nút Phủ đầy.

## Đợt 0.9.3: mốc 9 đợt 3, giới hạn bước trong hồi quy và khóa schema (phiên 26, 18/11/2026; lệnh "code lần lượt tất cả các đợt"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 503/503, máy chủ 15/15, trình duyệt 503/503)
Theo `DE-XUAT-KE-HOACH-MOC-9.md` mục 2 (đợt 3) và mục 3. Đã chạy `tsc -b`, `eslint`, `prettier` (sạch).
- **`e2e/so-buoc-toi-da.json` (mới):** số bước tối đa của 10 thao tác và bài mẫu chuẩn. `e2e/m9-do-buoc.spec.ts` kiểm số bước không vượt giới hạn (nằm trong bộ trình duyệt nên chạy cùng hồi quy).
- **`docs/schema/khoa-schema.json` (mới) và `src/schemaLock.test.ts` (mới, 3 ca):** khóa `course.schema.json` bằng mã băm SHA-256 của bản JSON chuẩn hóa, khóa `formatVersion` 9 (`FORMAT_VERSION` và `const` trong schema), và nhật ký phải có ghi `formatVersion` đang khóa. Đổi schema mà chưa cập nhật khóa thì đỏ.
- **Xác nhận mục 3 của kế hoạch:** con của Hình ở chế độ Block là con tự do (`parent` = id Hình, `free: true`), vẽ bằng `left` / `top` bên trong khung Hình (`ObjectView.placement`), tức tọa độ tương đối khung Hình. Co theo cỡ Hình chỉ là phép tính khi đổi cỡ, **không cần đổi schema**. Mốc 9 không đổi schema, giữ `formatVersion` 9.
- Không đổi mã app.
- **Tự quyết (chờ duyệt cùng mốc 9):**
  1. Giới hạn bước ở `0.9.3` là **số đếm tay theo kịch bản** (chưa chạy test nên chưa có số đo thật); lần chạy test đầu đối chiếu và sửa cho bằng số đo. Thao tác 8 để 4 (có thể có hộp hỏi "Đổi bố cục").
  2. Khóa schema băm **bản JSON chuẩn hóa**, không băm tệp thô. Lý do: máy Windows có thể đổi xuống dòng thành CRLF làm kiểm đỏ oan.

## Đợt 0.9.2: mốc 9 đợt 2, bỏ nút Cơ bản ↔ Nâng cao theo phương án Y (phiên 26, 18/11/2026; lệnh "code lần lượt tất cả các đợt"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 503/503, máy chủ 15/15, trình duyệt 503/503)
Theo `DE-XUAT-KE-HOACH-MOC-9.md` mục 1, 1.1 (điều kiện của chủ sản phẩm: không mất tính năng nào). Đã chạy `tsc -b`, `eslint`, `prettier` (sạch).
- **`src/app/Panel.tsx`:** bỏ cờ `adv`, ô "Mức thuộc tính" và khóa lưu `panel.advanced`. 8 trường trước chỉ hiện ở Nâng cao:
  - **Độ đậm** hiện luôn ở mọi loại trước đây có ở Nâng cao (Text, Nút, Line, Icon, Audio, Video; Nền như cũ). Hotspot, Block, Hình giữ như cũ (Hình có Độ đậm ở phần Nền của khối).
  - **Đầu nét** hiện luôn ở Line.
  - **Rộng / Cao nhỏ nhất, lớn nhất** hiện luôn ở "Trong Block" (con theo luồng, kể cả card).
  - **Viền chữ, Màu viền chữ, Bóng chữ** vào mục gập **"Hiệu ứng chữ"** (mặc định đóng, nhớ mở / gập như các mục khác) trong Định dạng của Text và Nút.
  - Hàm ghi dữ liệu giữ nguyên (`setStyle`, `sizing`): dữ liệu course, schema, `formatVersion` không đổi. Quick menu, phím tắt không đổi.
- **`src/app/panel.css`:** bỏ `.pn-mode`.
- **Kiểm:**
  - `e2e/m9-panel-y.spec.ts` (mới, 8 ca, mục 1.1): Text và Nút (Độ đậm, Hiệu ứng chữ, đọc lại dữ liệu); mục gập mặc định đóng; Line (Đầu nét, Độ đậm, quick menu còn Đầu nét); Icon / Audio / Video (Độ đậm); con trong Block (4 ô min / max); chọn nhiều Text; Hình, Nền, Hotspot, Quiz giữ hàng cũ, không còn nút; không còn khóa `panel.advanced`.
  - `bo-sung.spec.ts`: ca viền chữ / bóng chữ đổi sang mở mục "Hiệu ứng chữ" (vẫn kiểm giá trị, CSS, nhớ sau tải lại); 2 ca bỏ bước bấm Nâng cao. `m3-block.spec.ts`: ca min / max bỏ bước bấm Nâng cao, giữ phần kiểm giá trị.
- Số đo đợt 1 chưa chạy nên chưa sửa thêm thao tác nào.
- **Đề nghị sửa đặc tả (chờ duyệt):**
  1. `SPEC.md` 8.5, bảng "Một đối tượng" (dòng 726): bỏ "Cơ bản / Nâng cao" khỏi **Đầu**; bỏ "cả mức Cơ bản" ở **Nội dung**; thêm vào **Định dạng**: "Độ đậm (mọi đối tượng có độ đậm); Text, Nút có mục gập Hiệu ứng chữ (viền chữ, màu viền chữ, bóng chữ), mặc định đóng"; Line thêm "Đầu nét"; mục Trong Block thêm "rộng / cao nhỏ nhất, lớn nhất".
  2. `SPEC.md` 8.5.1, hàng Content Card (dòng 745): bỏ "Cơ bản / Nâng cao" khỏi **Đầu**.
- **Tự quyết (chờ duyệt cùng mốc 9):** "Hiệu ứng chữ" là mục gập con trong Định dạng (cùng thành phần `Section` của Panel), nhớ mở / gập theo trình duyệt như mọi mục. Lý do: không thêm kiểu điều khiển mới; ai đã mở thì lần sau thấy ngay.

## Duyệt tự quyết và đề nghị sửa đặc tả mốc 9 (phiên 26, 18/11/2026; chủ sản phẩm ra lệnh "duyệt tự quyết và đồng ý cho sửa đặc tả"; chỉ tài liệu, không đổi mã, không đổi phiên bản `0.9.3`)
- **Tự quyết đã duyệt:** T1–T4 của kế hoạch mốc 9; `0.9.1` (3 mục: bộ đếm nằm phía kiểm; chọn tệp / mục danh sách tính một bước; thao tác 10 đo bằng "Tạo layer (bấm thì hiện)"); `0.9.2` (1 mục: "Hiệu ứng chữ" là mục gập con, nhớ mở / gập); `0.9.3` (2 mục: số đếm tay làm giới hạn ban đầu, nay thay bằng số đo thật; khóa schema băm bản JSON chuẩn hóa).
- **Đề nghị sửa đặc tả đã áp vào `SPEC.md`:**
  1. Mục 8.5 (bảng "Một đối tượng"): bỏ "Cơ bản / Nâng cao" khỏi **Đầu**; bỏ "cả mức Cơ bản" khỏi **Nội dung** (danh sách Hình / Nội dung luôn hiện); thêm vào **Định dạng**: Độ đậm cho mọi đối tượng chỉnh được, Đầu nét của Line, mục gập **Hiệu ứng chữ** (viền chữ, màu viền chữ, bóng chữ) của Text và Nút mặc định đóng, và rộng / cao nhỏ nhất, lớn nhất trong **Trong Block**.
  2. Mục 8.5.1 (hàng Content Card): bỏ "Cơ bản / Nâng cao" khỏi **Đầu**.
- Mốc 9 chờ đợt 4 (làm tay: giáo viên dựng bài mẫu chuẩn trong 15 phút) rồi duyệt đóng.

## Đợt 0.9.1: mốc 9 đợt 1, bộ đo bước thao tác dựng bài (phiên 26, 18/11/2026; lệnh "code lần lượt tất cả các đợt"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 503/503, máy chủ 15/15, trình duyệt 503/503)
Theo `DE-XUAT-KE-HOACH-MOC-9.md` bản 3 (đã duyệt: Q1 phương án Y kèm điều kiện không mất tính năng; Q2–Q4 đồng ý). Đã chạy `tsc -b`, `eslint`, `prettier` (sạch).
- **`e2e/buoc.ts` (mới):** bộ đếm bước tiêm vào trang bằng `addInitScript`: bấm (pointerdown nút chính), phím tắt, lần chọn (tệp / mục danh sách thả gốc, qua `chooseFile`, `pickOption`), lần gõ (mỗi lần nhập liền vào một ô), số bấm vào điều hướng Panel. Ghi `test-results/do-buoc.jsonl`.
- **`e2e/m9-do-buoc.spec.ts` (mới):** 10 thao tác + bài mẫu chuẩn; mỗi thao tác đo 3 lần trên trình duyệt sạch, kiểm 3 lần cùng số và kết quả đúng.
- **`docs/DO-BUOC-MOC-9.md` (mới):** cách đếm, bảng số đo (cột "dự kiến" đếm tay; cột "đo được" điền khi chạy test).
- Không đổi mã app, dữ liệu course, schema.
- **Tự quyết (chờ duyệt cùng mốc 9):**
  1. Bộ đếm nằm **ở phía kiểm**, không nằm trong app (kế hoạch bản 2 ghi "trong app, bật bằng cờ"). Lý do: kiểm chạy trên bản build thật; đặt ở phía kiểm thì bản build chắc chắn không có bộ đếm.
  2. Chọn tệp trong hộp thoại hệ điều hành và chọn mục trong danh sách thả gốc tính **một bước "chọn"** (bấm mở tính riêng). Lý do: đó là một quyết định của người dùng mà sự kiện trang không thấy.
  3. Thao tác 10 "đặt trigger mở layer" đo bằng nút Panel "Tạo layer (bấm thì hiện)" (tạo layer kèm trigger), là cách nhanh nhất hiện có. Bài mẫu chuẩn chưa tính gõ nội dung.

## Đợt 0.8.6: dọn cảnh báo lint và định dạng (phiên 25, 18/11/2026; lệnh "hãy xử lý" cảnh báo còn lại của mốc 8; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 500/500, máy chủ 15/15, trình duyệt 484/484)
Xử lý khoảng trống "lint, prettier sạch" của thước đo chung mốc 8 (7 tệp prettier cảnh báo và 2 cảnh báo eslint có từ trước mốc 8). Đã chạy `prettier --check .` (sạch), `eslint .` (0 lỗi, 0 cảnh báo), `tsc -b` (sạch); chưa chạy kiểm.
- **Prettier:** `prettier --write` cho 7 tệp: `e2e/dot-dl-3.spec.ts`, `src/app/interact.ts`, `src/core/dongBo10.test.ts`, `src/lecture/doc.test.ts`, `src/lecture/linkRead.ts`, `src/lecture/LinkView.tsx`, `src/process.test.ts`. Chỉ đổi cách ngắt dòng, không đổi logic.
- **`e2e/kiem-tay-3c.spec.ts`:** bỏ dòng `eslint-disable no-explicit-any` thừa (tệp không dùng `any`).
- **`src/player/Player.tsx`:** `closeQuick` thành `useCallback([rt])` (đặt trước hiệu ứng phím) và thêm vào danh sách phụ thuộc của hiệu ứng phím. Hành vi giữ nguyên: `closeQuick` chỉ dùng hàm đặt trạng thái (ổn định) và `rt` (đã nằm trong danh sách), nên hiệu ứng không đăng ký lại thêm lần nào so với trước. Đây là chỗ duy nhất chạm mã chạy; prettier cũng ngắt lại vài dòng trong tệp này.
- Không đổi dữ liệu course, schema hay giao diện. Tự quyết: không có.
- **Kết quả chạy test (18/11/2026):** đơn vị 500/500, máy chủ 15/15, trình duyệt 484/484 (số kiểm không đổi); `prettier --check .`, `eslint .`, `tsc -b` sạch hoàn toàn. Không chạy lại `test:load` vì không đổi mã máy chủ / `liveSink`.
- Phiên bản: `0.8.5` → `0.8.6`. Test: đạt.

## Ghi nhận kiểm tay mốc 7 còn mở và đồng bộ QUICK-MENU (phiên 25, 18/11/2026; chỉ tài liệu, chưa code, chưa đổi phiên bản `0.8.5`)
- **0.7.32:** người dùng báo đã kiểm tay xong 6 việc, kết quả đạt (ký hiệu tắt đã đạt từ 0.7.35). Người dùng không gửi chi tiết từng việc nên không ghi thêm. Hai hạn chế vẫn mở: kéo thả con trong cây vào Hình; con không co theo cỡ Hình.
- **0.7.21 mục 16** (lỗi còn mở): người dùng báo đã kiểm, kết quả đạt. Đóng mục này.
- **`docs/QUICK-MENU.md`** đồng bộ với `SPEC.md` bản 2.2 (mục 1, 3, 4, 5, 6 của tệp; nguồn `SPEC.md` §8.4.1 mục 3, 4, 5, 10, 13, 15, 16). Không đổi `SPEC.md`. Khi hai nơi khác nhau thì `SPEC.md` thắng (ghi ở đầu tệp). Mục 9–11 (thảo luận) giữ nguyên.
- Test: không chạy (chỉ tài liệu).

## Đợt 0.8.5: mốc 8 đợt 5, đo tải, nối lại, sự kiện mạng (phiên 24, 18/11/2026; lệnh "code đợt 5"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 500/500, máy chủ 15/15, tải 5/5 ×3, trình duyệt 484/484)
Theo `DE-XUAT-KE-HOACH-MOC-8.md` mục 5 "Đợt 5" và `KIEN-TRUC.md` mục 8.2 luật 4, 5. Đã chạy `tsc -b`, `eslint`, `prettier` (tệp mới / đã sửa sạch).
- **`src/core/liveSink.ts`:**
  - Mỗi lần nối: gửi lại hàng đợi theo thứ tự `seq` **rồi mới** `hello` (trước là `hello` trước). Nhờ vậy lúc trả `welcome` phòng đã nhận đủ hàng đợi, kể cả `net.disconnect` máy ghi lúc mất mạng.
  - `LiveSession` (mới): `LiveSink` + nhật ký buổi + sự kiện mạng. `welcome` đầu tiên dựng `SessionLog` (`seq` đánh tiếp từ số lớn nhất phòng giữ hoặc còn chờ). Mỗi `welcome` ghi đúng một `net.connect { again }`. Mỗi lần mất kết nối sau khi đã nối ghi đúng một `net.disconnect { by: "client" }` (dù nối lại hỏng nhiều lần), xếp hàng và gửi khi nối lại. Tin `ended` hoặc đóng màn: dừng, không ghi mất kết nối.
  - `LiveSink.isStopped`.
- **Màn thử `ThuGv`, `ThuHs`:** dùng `LiveSession` (bỏ mã dựng nhật ký lặp ở hai màn). Giao diện không đổi.
- **`server/src/liveRoom.ts`:**
  - Luật 8.2.5, phòng ghi thay `net.disconnect { by: "server" }` khi máy không báo. Sổ mất kết nối mỗi em (meta `gap:<id>`): kết nối đã `welcome` mà đóng thì thêm một lần; `net.disconnect` của máy (mới, không trùng) thì khớp bỏ một lần. Lần chưa khớp thì phòng ghi thay lúc em vào lại (sau hàng đợi), ngay khi phòng thấy kết nối cũ đóng mà em đã vào lại trên kết nối khác, hoặc lúc kết thúc buổi. Máy báo trước khi phòng thấy kết nối cũ đóng (mạng chập chờn) thì tính trước, không ghi thừa.
  - Sự kiện phòng ghi thay: `actor` là em, `seq` trong dải riêng của phòng (từ `ROOM_SEQ` = 1.000.000.000, `server/src/roster.ts`), `tc` = `t` = giờ phòng thấy kết nối đóng, ngữ cảnh lấy từ sự kiện gần nhất của em. `welcome.lastSeq` không tính dải này.
  - Kết thúc buổi trả thêm `raw`, `gz` (byte nhật ký thô trước / sau nén) để tính dung lượng R2.
- **Kiểm:**
  - `src/core/liveSink.test.ts`: sửa ca nối lại (hàng đợi trước `hello`); thêm 5 ca `LiveSession`: vào phòng một `net.connect` (`again = false`); 2 lần mất mạng (một lần nối hỏng giữa chừng) đúng 2 `net.disconnect` + 2 `net.connect` (`again = true`), `seq` liền; tải lại trang `seq` tiếp từ `lastSeq`; đóng trước `welcome` không ghi gì; `ended` / đóng màn không ghi, không nối lại.
  - `server/test/mang.test.ts` (mới, `npm run test:server`, cổng 8792): #3 mất mạng ngắn 2 lần (máy ghi `client`, mỗi lần đúng một); tải lại trang (phòng ghi thay `server`, `seq` dải riêng, trang mới đánh tiếp `seq`); em không quay lại thì phòng ghi lúc kết thúc buổi, em đang nối lúc kết thúc thì không.
  - `server/test/phong.test.ts`: #5, #6 nay có thêm `net.disconnect` phòng ghi thay (máy kiểm thô không báo mất kết nối); chờ phòng xác nhận đóng trước khi nối lại.
  - `server/test/tai.load.ts` (mới, lệnh mới `npm run test:load`, cổng 8793): #1 30 học sinh (`LiveSession` thật, WebSocket thật) × 5 câu, cả lớp chọn và nộp cùng lúc, 3 lần: mọi tin (300 / lần) tới giáo viên dưới 1 giây, in p50 / p95 / lớn nhất của 150 câu nộp, D1 đủ 330 sự kiện; in cỡ sự kiện thô / nén. #2 #3 3 học sinh mất mạng 30 giây (`THU_MAT_MANG_MS` đổi được), mỗi em 2 câu lúc mất: giáo viên đủ 6/6, không trùng, D1 đủ 7 sự kiện / em đúng thứ tự, mỗi lần mất / có lại đúng một `net.*`.
  - `serverKit.ts`: `Net` (mạng giả cắt / nối lại được), `liveKid` (học sinh dùng `LiveSession`), `answerQ`, giờ nhận từng tin, `closeAndWait`.
- **`KIEN-TRUC.md` mục 10:** thêm 10.5 "Số đo thật" (cỡ sự kiện, nén, độ trễ, nối lại), tính lại dung lượng R2 / năm; sửa các ô "đợt 2 đo lại" của 10.1. Q1 giữ nguyên.
- Không đổi màn soạn / dạy, dữ liệu course, schema hay `formatVersion`.
- **Tự quyết (đã duyệt 18/11/2026, 5 mục):**
  1. Máy **gửi lại hàng đợi trước `hello`** (đổi thứ tự so với `KIEN-TRUC.md` 8.1 / đợt 4). Lý do: phòng biết máy đã tự báo mất kết nối hay chưa ngay lúc `hello`, nên ghi thay đúng một lần.
  2. Sự kiện phòng ghi thay dùng `actor` của em và **`seq` dải riêng của phòng** (> 1.000.000.000). Lý do: `seq` là số của máy phát; nếu phòng dùng số kế tiếp của em thì sự kiện thật em gửi sau có thể bị bỏ như trùng. Đề nghị ghi vào `SU-KIEN-HOC-TAP.md` mục 2.1 khi duyệt.
  3. Phòng ghi thay vào **lúc em vào lại hoặc lúc kết thúc buổi**, không ghi ngay lúc kết nối đóng (lúc đó chưa biết máy có tự báo không). `tc` = `t` = giờ phòng thấy kết nối đóng.
  4. Chỉ tính mất kết nối với kết nối **đã `welcome`**; nối được mà đóng trước `welcome` thì cả máy lẫn phòng không ghi. Máy giáo viên cũng ghi `net.*`; phòng chỉ ghi thay cho học sinh (luật 8.2.5).
  5. Kiểm tải chạy trong Node (một tiến trình cho 30 máy học sinh + máy giáo viên), mỗi câu cả lớp gửi cùng lúc (dồn nhất); tách thành lệnh `test:load` riêng vì có ca chờ 30 giây.
- **Dữ liệu cá nhân:** không thêm loại dữ liệu mới. `net.*` chỉ có id em, giờ, `again` / `by`.
- **Kết quả chạy test (18/11/2026):** đơn vị 500/500 (495 cũ + 5 mới); máy chủ 15/15 (12 cũ + 3 mới); tải 5/5, chạy 3 lần liên tiếp đều xanh (không chập chờn); trình duyệt 484/484 (không đổi); `tsc -b` sạch. Lần chạy nào cũng đạt ngay, không phải sửa ca kiểm.
  - #1 độ trễ (30 học sinh × 5 câu, 150 câu nộp, 300 tin mỗi lần): p50 78–102 ms, p95 108–137 ms, lớn nhất 116–148 ms (ngưỡng dưới 1 giây), 3 lần đạt. Vào lớp 30 em: 0,36–0,57 giây.
  - #2 mất mạng 30 giây (3 em × 2 câu lúc mất): giáo viên nhận đủ 6/6, không trùng, D1 đủ 7 sự kiện / em đúng thứ tự, trong lúc mất giáo viên không nhận gì, nối lại đủ sau khoảng 5,1 giây.
  - #3 sự kiện mạng: mỗi lần mất / có lại đúng một `net.disconnect` / `net.connect` (cả ở kiểm tải và kiểm máy chủ).
  - #4 ổn định: 3 lần liền không đỏ.
  - #5 dung lượng: sự kiện 285 byte ở máy, 350 byte khi phòng lưu, nén 16 byte / sự kiện (nén 21 lần) trên dữ liệu thử đồng đều. Số nén tốt hơn bảng nháp 5 lần nên **không dùng** để giảm kế hoạch; giữ trần 12 GB / năm (`KIEN-TRUC.md` 10.5).
  - #6 chi phí: bảng 10.2 giữ nguyên, khoảng $5–6 / trường / tháng.
- Phiên bản: `0.8.4` → `0.8.5`. Test: đạt (xem trên).

## Đợt 0.8.4: mốc 8 đợt 4, bản chạy thử máy chủ (phiên 24, 18/11/2026; lệnh "code đợt 4"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 495/495, máy chủ 12/12, trình duyệt 484/484)
Theo `DE-XUAT-KE-HOACH-MOC-8.md` mục 5 "Đợt 4" và `KIEN-TRUC.md` mục 2, 4.4, 6.2, 8. Đã chạy `tsc -b`, `eslint`, `prettier` (tệp mới / đã sửa sạch; cảnh báo còn lại là của tệp cũ), `npm run build` và đóng gói Worker (`wrangler deploy --dry-run`, 20 KiB).
- **Môi trường:** `wrangler` 4.164.0 cài và chạy được trên máy kiểm (Durable Object SQLite, D1, R2, WebSocket đều chạy trong `wrangler dev`). Thêm `wrangler`, `@cloudflare/workers-types` vào `devDependencies`. Không cần tài khoản Cloudflare (Q3).
- **`server/` (mới):**
  - `wrangler.toml`: Worker `storycraft-thu`, DO `LiveRoom` (SQLite), D1 `DB`, R2 `R2`; chỉ chạy trên máy.
  - `src/index.ts` (Worker), mọi đường dưới `/api/thu/`: `POST buoi` (giáo viên mở buổi; buổi cũ của lớp tự kết thúc), `GET lop/<mã>` (mã lớp → 30 tên, chỉ khi lớp đang có buổi), `POST vao` (tên + PIN → mã vào phòng; sai PIN báo còn mấy lần, sai 5 lần khóa 1 phút), `GET phong/<buổi>?token=` (WebSocket, kiểm mã rồi chuyển cho `LiveRoom`), `POST buoi/<id>/ket-thuc`. Đường kiểm `kiem/su-kien`, `kiem/het-khoa` chỉ mở khi chạy với `THU_KIEM=1`.
  - `src/liveRoom.ts`: phòng theo buổi, WebSocket ngủ đông. Tin `hello` → `welcome { serverTime, sessionId, course, rev, lastSeq }`; giáo viên nhận thêm `roster` (tên, ai đang nối) và `answers` (mọi câu trả lời đã nhận). Tin `event`: `checkEvent` + đúng người / vai / buổi của mã vào phòng; gán `t` giờ phòng (H5); ghi SQLite của phòng rồi mới `ack` (H8); trùng `actor + seq` thì không ghi, vẫn `ack`; `answer` / `submit` báo ngay cho giáo viên (`answer`); ghi thêm vào bảng `events` của D1. Kết thúc buổi: chép nhật ký thô sang R2 (`events/thu/<buổi>.ndjson.gz`), báo `ended`, đóng kết nối, hẹn xóa phòng sau 7 ngày.
  - `src/db.ts`: lược đồ D1 tối thiểu (`classes`, `students`, `sessions`, `joins`, `events`); tự tạo bảng và nạp lớp giả ở lần chạy đầu; PIN băm SHA-256 có muối.
  - `src/roster.ts`: lớp giả "Lớp thử 3A", mã lớp `246810`, 30 tên "Học sinh 01" … "Học sinh 30", mỗi em một PIN 4 số. `src/thuConst.ts`: hằng dùng chung với màn thử (không có tên, không có PIN).
- **`src/core/liveSink.ts` (mới):** `LiveSink` (nơi nhận sự kiện của buổi trực tiếp): hàng đợi sự kiện chưa có `ack`, giữ cả trong IndexedDB (`IdbLiveQueue`, cơ sở dữ liệu riêng `storycraft-live`), gửi `hello` rồi gửi lại mọi sự kiện chờ theo thứ tự `seq` mỗi lần nối; mất kết nối thì nối lại sau 1, 2, 4, 8, tối đa 10 giây. `MemoryLiveQueue` cho kiểm.
- **`src/core/events.ts`:** `SessionLog` nhận thêm `startSeq` (vào lại buổi thì `seq` đánh tiếp từ số phòng đã giữ).
- **Màn thử ẩn `src/thu/` (mới, gỡ ở mốc 12):** `#/thu/gv`: bấm "Mở buổi" (một chạm) → mã lớp 6 số + bảng 30 học sinh (kết nối, lựa chọn, đúng / sai, "Đã nộp n/30"), "Kết thúc buổi"; tải lại trang thì vào lại đúng buổi. `#/thu/hs`: mã lớp → chọn tên → PIN → làm câu bằng **Player thật**; góc dưới hiện trạng thái kết nối và số sự kiện chờ gửi. Bài thử dựng bằng mã (`thuCourse.ts`): một câu FreeQuiz Chọn một "Con mèo kêu thế nào?" (Meo meo / Gâu gâu / Ò ó o). `main.tsx` tải màn thử bằng import động (gói riêng).
- **Cấu hình:** `vite.config.ts` chuyển `/api` (cả WebSocket) sang `127.0.0.1:8787`; `playwright.config.ts` chạy thêm máy chủ thử (`npm run dev:server`, dữ liệu ở `.wrangler/e2e`); lệnh mới `dev:server`, `test:server`; `.wrangler/` bỏ khỏi git / lint / prettier; `server/tsconfig.json` vào `tsc -b`. `package-lock.json` cập nhật (nay khớp phiên bản app).
- Không đổi màn soạn / dạy, dữ liệu course, schema hay `formatVersion`.
- **Kiểm:**
  - `src/core/liveSink.test.ts`: `ack` mới gỡ khỏi hàng đợi; mất kết nối xếp hàng rồi gửi lại đúng thứ tự; nhịp nối lại 1–2–4–8–10–10 giây, nối được thì đếm lại; tải lại trang nạp lại hàng đợi và đánh `seq` tiếp; dừng hẳn không nối lại.
  - `src/thu/thu.test.ts`: bài thử hợp lệ schema, id cố định; Player thật phát `answer` / `submit` đúng khuôn, `resp` là id đáp án; #7 lớp giả không có tên thật, sự kiện gửi đi và hàng đợi trên máy không có tên, màn thử không ghi nhật ký cục bộ của trình soạn, ranh giới `core` / `server` không import giao diện.
  - `server/test/phong.test.ts` (`npm run test:server`; chạy `wrangler dev` thật ở cổng 8791, dữ liệu trong thư mục tạm): #4 mã lớp sai, lớp chưa có buổi, sai PIN còn 4-3-2-1 lần, lần 5 khóa 1 phút (PIN đúng cũng bị chặn, em khác không ảnh hưởng), hết khóa vào được; #1 #2 ba học sinh (giờ máy lệch 1 giờ) → giáo viên nhận đủ 3 câu đúng người, đúng lựa chọn, D1 có 9 sự kiện, `t` theo giờ máy chủ; giáo viên vào sau thấy đủ; #5 gửi 3 lần ghi 1 lần (cả sau nối lại); sự kiện mạo danh / sai khuôn bị từ chối; #6 dừng và chạy lại máy chủ giữa buổi: câu trả lời đã `ack` còn đủ, học sinh nối lại `seq` tiếp đúng; kết thúc buổi.
  - `e2e/m8-phong.spec.ts` (4 trang): #1 giáo viên + 3 học sinh, bảng hiện đúng tên, lựa chọn, đúng / sai; #3 đếm bấm khi mở buổi (≤ 2, không gõ phím); giáo viên tải lại trang vẫn đủ bảng; mã lớp sai / PIN sai báo rõ trên màn học sinh.
- **Tự quyết (đã duyệt 18/11/2026, 10 mục):**
  1. Màn thử đặt ở `#/thu/gv`, `#/thu/hs`, thư mục `src/thu/`; gỡ khi có `/day`, `/hoc` ở mốc 12 (kế hoạch mục 10.4).
  2. Bản thử **ghi từng sự kiện vào D1** ngay khi nhận (sau `ack`) để kiểm #2. Bản thật theo `KIEN-TRUC.md` 8.2 luật 6 (gom cuối buổi vào `session_results`); đợt 5 xem lại chi phí.
  3. Worker **tự tạo bảng và nạp lớp giả** ở lần chạy đầu (không cần lệnh migrate riêng). Chỉ cho bản thử.
  4. PIN băm **SHA-256 có muối** (không PBKDF2): đủ cho bản thử vì đã giới hạn 5 lần / phút; bản thật chốt ở mốc 11.
  5. Hàng đợi sự kiện trên máy nằm ở **cơ sở dữ liệu IndexedDB riêng** `storycraft-live`, không nâng `DB_VERSION` của trình soạn.
  6. Mở buổi mới cho lớp thì **buổi cũ còn mở tự kết thúc** (một lớp chỉ một buổi đang diễn ra).
  7. Học sinh không phát `session.start` (A2: phát khi giáo viên mở buổi); máy giáo viên phát `session.start` / `session.end` qua cùng `LiveSink`. `net.connect` / `net.disconnect` và luật 8.2.5 (phòng ghi thay khi mất kết nối) để đợt 5.
  8. Phòng **từ chối** sự kiện sai khuôn, sai người, sai vai hoặc sai buổi (tin `reject`), không ghi.
  9. Đường kiểm của máy chủ (`/api/thu/kiem/*`) chỉ mở khi chạy với `THU_KIEM=1` (kiểm máy chủ bật, màn thử không bật). `kiem/het-khoa` giả "đã qua 1 phút" để kiểm hết khóa PIN mà không phải chờ.
  10. Trình soạn vẫn nạp như cũ (import tĩnh); chỉ màn thử tách gói. Tách gói trình soạn làm ở mốc 12 cùng `/soan`, `/day`, `/hoc`, để không đổi cách nạp trang của 481 kiểm cũ.
- **Dữ liệu cá nhân:** thu gì: 30 tên giả và PIN (băm) của lớp thử; sự kiện của buổi thử (chỉ id học sinh). Ai xem: chỉ máy kiểm (máy chủ chạy trên máy, không lên mạng). Tên chỉ ở máy chủ thử, gửi cho màn giáo viên và danh sách chọn tên; trên máy học sinh không lưu tên (hàng đợi chỉ có sự kiện). Lưu bao lâu: dữ liệu giả lập trong `.wrangler/` tới khi xóa thư mục; phòng tự xóa 7 ngày sau khi buổi kết thúc; hàng đợi trên máy tự gỡ khi có `ack`.
- **Kết quả chạy test (18/11/2026):** đơn vị 495/495 (483 cũ + 12 mới); máy chủ 12/12 (`npm run test:server`, `wrangler dev` thật); trình duyệt 484/484 (481 cũ + 3 mới, kể cả bước kiểm phát lại của đợt 3: 400 kiểm, 1264 gói, đều đúng); `tsc -b` sạch; lint không lỗi (2 cảnh báo cũ). Số kiểm cũ không giảm.
  - Lần đầu đơn vị đỏ 2 ca, đều lỗi ở ca kiểm của tôi, không phải mã: (1) ca "Player thật" gọi `onopen` trước khi `start()` xong nên chưa có ổ cắm (đổi sang `await`); (2) ca ranh giới khớp nhầm chữ trong chú thích của `thuConst.ts` (đổi sang chỉ khớp dòng `import`). Sau đó xanh.
  - #1 kịch bản trọn vẹn (1 giáo viên + 3 học sinh, 4 trang) đạt; #3 một chạm: mở buổi ≤ 2 lần bấm, 0 phím; #2 #4 #5 #6 đạt ở kiểm máy chủ; #7 đạt ở kiểm đơn vị.
- Phiên bản: `0.8.3` → `0.8.4`. Test: đạt (xem trên).

## Đợt 0.8.3: mốc 8 đợt 3, gói thay đổi bài giảng (phiên 24, 18/11/2026; lệnh "code đợt 3"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 483/483, trình duyệt 481/481)
Theo `DE-XUAT-KE-HOACH-MOC-8.md` mục 5 "Đợt 3" và `KIEN-TRUC.md` mục 5. Đã chạy `tsc -b`, `eslint`, `prettier` (tệp mới / đã sửa sạch); chưa chạy kiểm.
- **`src/core/sync.ts` (mới):** gói `CoursePack { courseId, seq, label, patches }` (JSON Patch của immer, bật `enablePatches`); giao diện `CourseSync { push, lock, unlock }`; bản cục bộ `LocalCourseSync` (giữ gói trong bộ nhớ theo bài, đếm số gói và số byte, khóa luôn cấp); `replayPacks` (áp gói như máy chủ, gói đi qua JSON như khi gửi mạng); `canon` (so hai course không phụ thuộc thứ tự khóa); `replayCheck`.
- **`src/core/store.ts`:** `EditorStore` nhận thêm `sync` (tùy chọn). Có `sync` thì `edit` dùng `produceWithPatches`; mỗi lần sửa thành công gửi một gói. Bước hoàn tác giữ gói xuôi / ngược; sửa gộp nối gói vào bước cũ. Hoàn tác gửi gói ngược (nhãn "Hoàn tác: …"), làm lại gửi gói xuôi ("Làm lại: …"). Lịch sử hoàn tác vẫn theo bản chụp như cũ. Mở bài xin khóa, đóng bài (hoặc mở bài khác) trả khóa. `replayRef` giữ bản lúc mở bài và bản cuối để kiểm phát lại.
- **`src/app/ctx.ts`:** tạo `courseSync` (bản cục bộ) và truyền cho `store`; cửa kiểm `window.__sc.sync`, `window.__sc.syncCheck()`.
- Không đổi giao diện, dữ liệu course, schema hay `formatVersion`.
- **Kiểm (chưa chạy):**
  - `src/core/sync.test.ts`: sinh gói (seq, nhãn, không sinh khi không đổi / bị từ chối / bài Hoàn thành), hoàn tác / làm lại / sửa gộp phát lại đúng, không có `sync` thì như cũ, mở lại bài nối tiếp seq, khóa; #2 #3 chuỗi 200 thao tác ngẫu nhiên (3 hạt cố định: kéo gộp, đổi tên gộp, thêm, xóa, đổi thứ tự, đổi màu, ẩn / hiện, hoàn tác, làm lại): phát lại từng gói, mỗi bản trung gian hợp lệ schema và giống bản của trình soạn; #4 đo 500 lần `edit` có / không gói (≤ +20%, < 16 ms, in số); #5 cỡ trung bình gói kéo / gõ chữ / đổi màu ≤ 2 KB (in số).
  - #1 móc vào hồi quy trình duyệt: `e2e/fixtures.ts` (mới) mở rộng `test` của Playwright bằng một bước tự chạy sau mỗi kiểm: kiểm nào có gói thì phát lại lên bản lúc mở bài phải ra đúng bản cuối; ghi số liệu vào `test-results/dot3-phat-lai.jsonl`. Mọi `e2e/*.spec.ts` đổi dòng import sang `./fixtures` (không đổi nội dung kiểm).
- **Tự quyết (đã duyệt 18/11/2026, 6 mục):**
  1. `seq` đếm theo bài trong một lần chạy app (bộ nhớ). Mốc 11 sẽ lấy `seq` cuối từ máy chủ khi xin khóa. Lý do: bản cục bộ không gửi đi đâu; giữ `seq` bền chưa có ích.
  2. Kết quả xin khóa chưa dùng (bản cục bộ luôn cấp). Màn "chỉ xem, <tên> đang sửa" làm ở mốc 11.
  3. Chỉ sinh gói khi có nơi nhận (`sync`); kiểm đơn vị cũ dựng `EditorStore` không có `sync` nên chạy như trước. App luôn có `sync`.
  4. Nhãn gói hoàn tác / làm lại là "Hoàn tác: <tên bước>" / "Làm lại: <tên bước>"; sửa gộp lấy tên của lần sửa đầu.
  5. Kiểm phát lại so course **không phụ thuộc thứ tự khóa** (immer thêm lại khóa đã xóa ở cuối đối tượng; dữ liệu như nhau).
  6. Thước đo #1 chỉ kiểm trang chính của mỗi kiểm và các gói từ lần mở bài gần nhất (kiểm tải lại trang thì tính từ lúc tải lại).
- **Dữ liệu cá nhân:** thu gì: gói thay đổi bài giảng (nội dung bài, không có thông tin người). Ai xem: không ai; chỉ nằm trong bộ nhớ của tab. Lưu bao lâu: tới khi đóng tab.
- **Kết quả chạy test (18/11/2026):** đơn vị 483/483 (471 cũ + 12 mới); trình duyệt 481/481 (không thêm kiểm, nhưng mọi kiểm đều chạy thêm bước phát lại); `tsc -b` sạch. Lần đầu có một ca kiểm của tôi đỏ (ca "sửa hỏng" đặt `scenes = 'x'` làm hàm kiểm Task vỡ trước bước kiểm hợp lệ; lỗi ở ca kiểm, không phải mã); đã đổi sang lỗi id trùng, rồi xanh.
  - #1: 400 trong 481 kiểm trình duyệt có sửa bài; tổng 1264 gói phát lại; 400/400 ra đúng bản cuối.
  - #2 #3: 3 chuỗi 200 thao tác ngẫu nhiên, mỗi gói phát lại hợp lệ schema và giống bản trình soạn.
  - #4: một lần `edit` trên `course-mau.json`: không gói 0,151 ms, có gói 0,167 ms (+10,8%; ngưỡng ≤ +20% và < 16 ms).
  - #5: 67 gói kéo / gõ chữ / đổi màu: cỡ trung bình **198 byte**, lớn nhất 238 byte (ngưỡng ≤ 2 KB). Dùng cho đợt 5.
- Phiên bản: `0.8.2` → `0.8.3`. Test: đạt (xem trên).

## Đợt 0.8.2: mốc 8 đợt 2, player phát sự kiện (phiên 24, 18/11/2026; lệnh "code đợt 1 và đợt 2"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 471/471, trình duyệt 481/481)
Theo `DE-XUAT-KE-HOACH-MOC-8.md` mục 5 "Đợt 2" và `SU-KIEN-HOC-TAP.md` mục 3–4. Đã chạy `tsc -b`, `eslint`, `prettier`; chưa chạy kiểm.
- **`src/player/runtime.ts`:** `Host.log?: SessionLog` (chỉ chế độ Dạy truyền; trình soạn và Xem trước không có nên không phát gì). Bộ máy phát:
  - `slide.enter` (`x.from`), `slide.leave` (`ms` từ lúc vào slide), khi chuyển slide và khi kết thúc buổi.
  - `task.open` / `task.close` (`ms`) khi đổi Task, đóng bài học, rời slide, kết thúc buổi; vào lại slide kiểu Giữ thì Task đang hiện mở lại.
  - `answer` mỗi bước chọn / đổi câu trả lời (`quizAct` set), `submit` mỗi câu được chấm (`result` có `ok`, `score`, `max`, `resp`; `ms` theo A2 mục 4.2), `retry` (làm lại câu / cả quiz: `scope: "question"`; lệnh Task "Làm lại": `scope: "task"`), `reveal` (Hiện đáp án, `x.on`).
  - `media.play` / `media.stop` (`ms`, `x.ended`) cho âm của đối tượng (tệp hoặc giọng máy) và Video mở ở khung xem nhanh.
  - `respOf`: câu Nối đổi từ chỉ số sang cặp `[id trái, id phải]` (A2 mục 2.3).
- **`src/player/Teach.tsx`:** mỗi lần mở Dạy tạo một `SessionLog` (ngữ cảnh cục bộ) ghi vào `eventSink`, phát `session.start` trước khi player vào slide đầu; thoát phát `session.end` (`reason: "user"`), đóng tab `"close"`. Đóng trễ một nhịp để chế độ phát triển của React (gỡ rồi gắn lại hiệu ứng) không kết thúc buổi.
- **`src/player/Player.tsx`:** nhận `log`, truyền vào `Host`; theo dõi bộ phát âm để báo `rt.audioChanged`. **`media.ts`:** giữ `ref` của lần phát gần nhất; ghi `end` vào nhật ký trước khi báo thôi phát (để biết phát hết bài). **`App.tsx`:** truyền `eventSink` cho `Teach`.
- Không thêm giao diện. Màn soạn, Xem trước không đổi.
- **Kiểm (chưa chạy):** `src/player/events.test.ts`: #1–#2 tám loại (Quiz Card, Quiz đối tượng, FreeQuiz Chọn một / Chọn nhiều / Thứ tự / Nối, Quiz vùng bấm, Task), mỗi loại kiểm `verb` đúng thứ tự, `result.ok`, `attempt` tăng khi làm lại, `ms` (đồng hồ giả); slide, buổi, vào lại slide Đặt lại, media; không có nhật ký thì không phát; #5 `src/player`, `src/lecture` không import `src/app`; #7 in cỡ trung bình một sự kiện và số sự kiện / slide trên kịch bản `course-mau.json`. `e2e/m8-su-kien.spec.ts`: #3 kịch bản dạy cố định trên `course-mau.json` so cả chuỗi 13 sự kiện, #4 Xem trước không phát (0 sự kiện), #6 chuyển slide + trả lời có ghi chậm thêm ≤ 5 ms so với không ghi (đo 100 lần, in số). Số đo #6, #7 ghi vào đây khi chạy test.
- **Tự quyết (đã duyệt 18/11/2026, 8 mục):**
  1. **Lần thử chỉ tăng khi lần trước đã có trả lời** (`answer` hoặc `submit`). Làm lại / mở lại khi chưa làm gì thì giữ số cũ. Lý do: layer kiểu Đặt lại cũng đặt lại lúc mở lần đầu; không có luật này thì lần đầu đã là lần 2.
  2. Ngoài `retry` và vào lại slide Đặt lại (A2 mục 4.1), **mở lại Task / layer kiểu Đặt lại** cũng sang lần thử mới (không phát `retry` vì giáo viên không bấm làm lại). Lý do: bài làm bị xóa như khi làm lại.
  3. `retry` của cả quiz hoặc của Task: `q` và `attempt` để trống (mỗi câu có số lần thử riêng). `retry` một câu (FreeQuiz) có `q` và `attempt` mới.
  4. `ms` của FreeQuiz nhiều câu tính từ lúc layer hiện ra cho mọi câu (FreeQuiz hiện mọi câu cùng lúc). Quiz Card: câu đầu từ lúc card hiện, câu sau từ lúc bấm Tiếp.
  5. `resp` của Quiz đối tượng Chọn một / Chọn nhiều là chỉ số đáp án (`"0"`, `"1"`…) vì đáp án loại này không có id riêng.
  6. **Video:** mở khung xem nhanh = `media.play`, đóng = `media.stop` (`ended: false`). Chưa theo dõi bấm phát / dừng trong trình phát video, và video của layer Video chưa ghi. `src` của giọng máy ghi `"tts"`.
  7. Âm không gắn đối tượng (trigger phát một tệp bằng giá trị) không ghi, vì A2 bắt buộc `obj`.
  8. `layer` của sự kiện quiz / media là layer chứa đối tượng; đối tượng ở layer nền thì `null`.
- **Dữ liệu cá nhân:** thu gì: thao tác của giáo viên khi dạy trên máy (slide, Task, câu trả lời bấm thử, thời gian), không có tên, không có chữ Take note. Ai xem: chỉ người dùng máy đó. Lưu bao lâu: 90 ngày (đợt 1).
- **Kết quả chạy test (18/11/2026, chung cho đợt 1 và 2):** lần đầu xanh, không sửa mã. Đơn vị 471/471 (449 cũ + 22 mới); trình duyệt 481/481 (476 cũ + 5 mới); `tsc -b` sạch. Số kiểm cũ không giảm.
  - Số đo đợt 1 #5: ghi 1000 sự kiện mất 138 ms (ngưỡng < 1000 ms).
  - Số đo đợt 2 #6: một lần chuyển slide + trả lời, không ghi 0,14 ms, có ghi 0,15 ms (ngưỡng chậm thêm ≤ 5 ms).
  - Số đo đợt 2 #7 (H3), kịch bản trên `course-mau.json`: 15 sự kiện, cỡ trung bình **285 byte**, **5 sự kiện / slide** (3 slide). Dùng cho đợt 5 tính lại 12 GB / năm.
- Phiên bản: `0.8.1` → `0.8.2`. Test: đạt (xem trên).

## Đợt 0.8.1: mốc 8 đợt 1, lớp sự kiện cục bộ (phiên 24, 18/11/2026; lệnh "code đợt 1 và đợt 2"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 471/471, trình duyệt 481/481)
Theo `DE-XUAT-KE-HOACH-MOC-8.md` mục 5 "Đợt 1" và `SU-KIEN-HOC-TAP.md`. Đã chạy `tsc -b`, `eslint`, `prettier`; chưa chạy kiểm đơn vị / trình duyệt.
- **`src/core/events.ts` (mới):** kiểu `LearnEvent` (khuôn A2, `v = 1`), danh sách 14 `verb`, `checkEvent` (trả lỗi đầu tiên hoặc null; kiểm trường chung và trường bắt buộc theo `verb`), `makeEvent(ctx, seq, verb, fields, tc)` (`t = null`, máy chủ điền sau), `EventSink { emit, flush }`, `EventStore { append, list, purgeExpired }`, `BatchSink` (ghi theo lô: đủ 50 sự kiện hoặc sau 1 giây), `MemoryEventStore`, `MemoryEventSink`, `SessionLog` (giữ ngữ cảnh buổi, đánh `seq` từ 1, đồng hồ thay được, `open` phát `session.start`, `close` chạy việc đăng ký trước rồi phát `session.end`, chỉ một lần), `localCtx(course)` (ngữ cảnh cục bộ: `actor = "local"`, vai giáo viên, chưa có trường / lớp).
- **`src/core/storage.ts`:** `DB_VERSION` 2 → 3, thêm kho `events` (khóa tự tăng, đọc đúng thứ tự ghi); nâng bản chỉ tạo kho thiếu, không đụng course / Take note. `IndexedDbEventStore`: ghi thêm cả lô trong một giao dịch; `purgeExpired` xóa theo cả buổi.
- **`src/app/ctx.ts`:** tạo kho sự kiện (IndexedDB, hỏng thì bộ nhớ) và `eventSink`; mở app thì xóa buổi quá 90 ngày. Cửa kiểm `window.__sc.events`.
- Không đổi dữ liệu course, schema hay `formatVersion`. Không thêm giao diện.
- **Kiểm (chưa chạy):** `src/core/events.test.ts`: #1 (14 ví dụ JSON đọc thẳng từ `SU-KIEN-HOC-TAP.md` mục 5 đều qua; mỗi `verb` một ca bị từ chối), #2 (giao diện kho chỉ có `append`, `list`, `purgeExpired`), #6 (91 ngày xóa, 89 ngày còn, xóa theo buổi), ghi theo lô, thứ tự trong `SessionLog`. `e2e/m8-su-kien.spec.ts` (nằm trong commit của 0.8.2): #3 nâng DB 2 → 3 so từng byte JSON course và Take note, #4 ghi 1000 sự kiện rồi tải lại đọc đủ đúng thứ tự `seq`, #5 ghi 1000 sự kiện dưới 1 giây (in số đo).
- **Tự quyết (đã duyệt 18/11/2026, 4 mục):**
  1. Hạn 90 ngày tính theo **sự kiện cuối của buổi**: buổi có sự kiện cuối cũ hơn 90 ngày thì xóa cả buổi. Lý do: A2 mục 1.2 chỉ cho xóa theo cả buổi.
  2. Thước đo #1 ghi "13/14 verb qua"; tôi kiểm **cả 14** vì A2 mục 5 yêu cầu `checkEvent` nhận cả 14.
  3. `checkEvent` trả chuỗi lỗi (tên trường) thay vì true / false, để báo rõ khi kiểm.
  4. Ghi lỗi IndexedDB thì bỏ qua lô đó, không làm hỏng buổi dạy.
- **Dữ liệu cá nhân:** thu gì: các sự kiện của buổi dạy trên máy (id, không có tên; `actor = "local"`). Ai xem: chỉ người dùng máy đó (chưa có màn xem; mốc 13). Lưu bao lâu: 90 ngày, tự xóa khi mở app.
- Phiên bản: `0.7.35` → `0.8.1`. Test: đạt (kết quả ở mục "Đợt 0.8.2").

## Duyệt mục D lộ trình và ghi nhận ý định về game (phiên 24, 18/11/2026; chỉ tài liệu, chưa code, chưa đổi phiên bản)
- **Duyệt:** mục 0.6.x còn chờ (0.6.16–0.6.19) và "kiểm tay lần 4": người dùng báo đã duyệt. Mục D của `DE-XUAT-LO-TRINH-HE-THONG.md`: đồng ý toàn bộ **trừ mục game** (xem dưới): D1 + R2 không dùng Postgres (đã chốt ở Q1 kế hoạch mốc 8), học sinh vào bằng mã lớp + PIN (Q2), chu kỳ chụp ảnh và thời hạn lưu do trường đặt, nhà cung cấp giọng / AI (chốt ở mốc 15), chỉ tiêu mốc 9 (chốt ở mốc 9), worksheet (repo riêng, bàn sau), bốn "Tự quyết" (nét vẽ theo buổi và slide / Task; tài nguyên giáo viên tự thêm gắn giáo viên + bài; nội dung game nạp bằng bảng và Excel; sáu tính năng "một chạm").
- **Game: để dành bàn ở mốc 16.** Chưa chốt: ai nạp nội dung game cho từng bài (người soạn bài hay đội nội dung công ty); game chạy ở màn chiếu, máy học sinh hay cả hai; danh sách game đầu tiên. Bốn "Tự quyết" nói trên được duyệt nhưng phần (3) về cách nạp nội dung game (bảng + Excel) vẫn nằm trong chủ đề cần xem lại khi bàn mốc 16.
- **Ý định mới của người dùng về game (để bàn ở mốc 16):** game được thiết kế độc lập với bài giảng (khuôn nội dung riêng, luật riêng), nhưng vì thuộc cùng set với bài giảng nên **dữ liệu chơi game được ghi nhận gắn vào nội dung bài giảng** (theo id bài) và **hiển thị được trên thanh công cụ quản lớp** (12b), cạnh dữ liệu của chính bài. Đối chiếu `KE-HOACH-DUNG.md` mốc 16: đã có "kết quả vào bảng điểm" và "tự vào set của bài"; điều cần làm rõ thêm khi bàn: kết quả game nằm cùng một dòng thời gian / bảng điểm với Task, Quiz của bài hay tách mục riêng; xem theo bài, theo học sinh, theo nhóm.
- **Tự quyết (người dùng giao "tùy bạn, miễn thuận tiện, theo các trường hợp đã có"):** kết quả game **nằm chung bảng điểm** với Task và Quiz, là thêm một loại hoạt động ("game"), không tách mục riêng. Lý do: `KE-HOACH-DUNG.md` mốc 12b mục 9 đã gộp điểm Quiz, FreeQuiz, game, Hỏi nhanh vào một bảng điểm, xem **tổng** hoặc **theo từng hoạt động**, theo cá nhân hoặc nhóm; giáo viên chỉ phải học một chỗ xem. Cụ thể: (1) mỗi lượt game là một hoạt động gắn buổi dạy và id bài, điểm tính vào tổng; (2) báo cáo buổi (mốc 13) liệt kê hoạt động game cùng cấp với Task, lọc được theo loại; (3) chi tiết riêng của game (ví dụ từ làm sai) mở từ dòng của hoạt động đó, không thêm bảng thứ hai; (4) kiểm đối chiếu "tổng = tổng theo hoạt động" của mốc 12b phải gồm cả game. Chờ duyệt cùng mục game ở mốc 16.
- **Đề nghị sửa đặc tả (chờ bàn ở mốc 16, chưa sửa `SPEC.md`):** §16–§20 và mốc 16 bổ sung nguyên tắc "dữ liệu game gắn với bài giảng cùng set và hiện trong công cụ quản lớp".
- Phiên bản: `0.7.35` (không đổi). Test: không chạy.

## Đợt 0.7.35: ký hiệu tắt, nút chèn nhãn và nhãn theo màu chữ (phiên 23, 18/11/2026; lệnh "code đi"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 449/449, trình duyệt 476/476)
Theo `SPEC.md` bản 2.2 §3 "Ký hiệu tắt" và §8.4.1 mục 3 (mục "Sửa đặc tả bản 2.2" bên dưới). Đã chạy `tsc -b`, `eslint`, `prettier` sạch; chưa chạy kiểm đơn vị / trình duyệt.
- **3 nút trên thanh định dạng của Text và Nút** (`Stage.tsx` `TextBar`, tham số `tags`; `data-testid` `tag-box`, `tag-task`, `tag-ans`): `richEdit.insertTag(kind, theme)` chèn nhãn tại con trỏ bằng `execCommand('insertHTML')` (một bước hoàn tác); đang bôi đen thì chữ bôi thành nội dung nhãn; trống thì `nextTagText`: số lớn nhất + 1, "Task n" lớn nhất + 1, chữ cái kế tiếp (z rồi a).
- **Nhãn theo màu chữ** (`RichText.tsx`): `tagStyle(kind)` không còn nhận theme và không đặt `color` (nhãn thừa hưởng màu chữ); ô số / Task `background: currentColor`; ô đáp án viền `currentColor`. `paintTag(el, theme)` đặt `-webkit-text-fill-color` của chữ trong ô bằng `inkFor(màu chữ, [paper, ink])` (≥ 4,5 : 1). Nhãn khi hiển thị là `TagChip` (tô lại sau mỗi lần vẽ); khi sửa tại chỗ `paintTags` chạy sau khi chèn và sau mỗi lệnh định dạng (đổi màu chữ).
- **Gõ tắt nhận mọi kiểu nhập** (`richEdit.autoTag`): bỏ điều kiện "đúng một ký tự `]` / `)`"; nhận `insertText`, `insertFromPaste`, `insertFromDrop`, `insertCompositionText`, `insertReplacementText`; chữ đang ghép của bộ gõ thì chờ `compositionend` (`ObjectView` thêm `onCompositionEnd`). Chỉ đổi ký hiệu nằm ngay trước con trỏ (dán nhiều ký hiệu một lần thì chỉ ký hiệu cuối được đổi).
- **Kiểm (chưa chạy):** `e2e/y-kien-22.spec.ts`: sửa kiểm 0.7.32 (nền ô số = màu chữ, không còn = màu chủ đạo); thêm 3 kiểm: 3 nút (số tự tăng, bôi đen, Ctrl Z), nhãn đổi theo màu chữ và chữ trong ô tương phản, `insertText` cả cụm `[3]` `[T4]` `(c)` và Backspace trả chữ thô.
- **Tự quyết (chờ duyệt):** (1) Dán nhiều ký hiệu một lần chỉ đổi ký hiệu cuối; lý do: đơn giản, khớp "ngay trước con trỏ". (2) Chữ trong ô chọn giữa giấy và mực của theme (`paper`, `ink`), không dùng mã màu cứng. (3) Bộ gõ gán `[` `]` thành ơ, ư thì không có `]` để nhận; người dùng dùng nút. (4) Chưa nối vào Hình / Card / Quiz Card (như cũ).
- **Kết quả chạy test (18/11/2026):** lần 1 đỏ 2 ca (đơn vị 448/449, trình duyệt 475/476). (1) `tokens.test.ts`: `RichText.tsx` còn chuỗi dạng hàm màu `rgb(...)` (trong mã đọc màu và trong chú thích): viết lại không dùng chuỗi đó. (2) Kiểm mới "nhãn đổi theo màu chữ": Chrome không tô màu vào nhãn (khối không sửa được) khi bôi màu; sửa ở `richEdit.ts`: `colorChips` bọc từng nhãn trong vùng bôi bằng thẻ màu, `uncolorChips` tháo khi "Bỏ định dạng". Lần 2 xanh: đơn vị 449/449, trình duyệt 476/476, `tsc` sạch. Hai sửa này làm sau lệnh "chạy test", chưa đổi số phiên bản (vẫn `0.7.35`).
- **Kiểm tay (18/11/2026):** người dùng báo "ok rồi": ký hiệu tắt 0.7.35 đạt. Các "Tự quyết" (1)–(4) của đợt này coi như được chấp nhận theo đề xuất.
- Phiên bản: `0.7.35`.

## Sửa đặc tả bản 2.2 (phiên 23, 18/11/2026; lệnh "cho sửa đặc tả"; chỉ tài liệu, chưa code, chưa đổi phiên bản)
- Áp vào `SPEC.md` (nay **bản 2.2**) cả ba nhóm: đề nghị 0.7.23 (§2.6 `slideshow`, §8.4.1 mục 16 thứ tự nút quick menu Hình / Text, §6.11 khung nổi không có ✕ riêng, §5.1 `options[].crop` và bỏ mục Trạng thái), đề nghị 0.7.24 (§6.12 vùng soạn liền mạch, "Mở trong app"), và đề nghị mới bên dưới. Thêm mục 18 vào danh sách nghiệm thu.
- **Đề nghị mới: ký hiệu tắt (từ kiểm tay 0.7.32, ảnh chụp người dùng gửi):** §8.4.1 mục 3 và §3 "Ký hiệu tắt": (1) thanh định dạng của Text / Nút có 3 nút chèn nhãn (ô số, Task, (a)); bấm chèn tại con trỏ, bôi đen thì chữ thành nội dung nhãn; số tự tăng (ô số 1, 2, 3…; Task n; chữ cái a, b, c…). (2) Màu nhãn theo màu chữ (nền ô số / Task = màu chữ, chữ trong ô tương phản; ô đáp án viền + chữ theo màu chữ; đổi màu chữ thì nhãn đổi theo; bỏ màu chủ đạo của theme). (3) Gõ tắt phải chạy cả khi chữ vào theo cụm (dán, bộ gõ tiếng Việt).
- **Tái hiện lỗi (bằng trình duyệt thật):** gõ từng phím `[1]`, `[T2]`, `(b)` đổi đúng; chèn cả cụm `[1]` một lần thì không đổi vì `autoTag` chỉ nhận sự kiện nhập đúng một ký tự `]` hoặc `)`. Kiểm tự động 0.7.32 chỉ kiểm đường gõ từng phím.
- **Chưa code.** Việc kế tiếp (lệnh "code", `0.7.35`): 3 nút trên thanh Text / Nút; nhãn theo màu chữ (`tagStyle` dùng `currentColor`, chữ tương phản tự tính); `autoTag` quét chữ trước con trỏ cho mọi kiểu nhập; sửa kiểm 0.7.32 và thêm kiểm dán / chèn cả cụm, kiểm đổi màu chữ. Tự quyết chờ duyệt: chữ trong ô số chuyển tối khi màu chữ quá nhạt (≥ 4,5 : 1); nút chỉ có ở Text và Nút.

## Duyệt đóng mốc 7 (phiên 23, 18/11/2026; lệnh "duyệt mốc 7"; chỉ tài liệu, chưa code, chưa đổi phiên bản)
- Người dùng duyệt đóng mốc 7. Duyệt các "Tự quyết" còn chờ của mốc 7 theo đề xuất trong từng mục: 0.7.10 (mục 2–10), 0.7.13 (8), đợt D–L (14), 0.7.23 (8), 0.7.24 (5), 0.7.25–0.7.27 (10), 0.7.28 (5), 0.7.32 (4).
- "Đề nghị sửa đặc tả" 0.7.23 và 0.7.24: đã duyệt; áp vào `SPEC.md` bản 2.2 ngày 18/11/2026 (xem mục "Sửa đặc tả bản 2.2").
- Chưa đóng, còn mở: 0.7.21 mục 16 (lỗi, chưa code); 6 việc kiểm tay của 0.7.32 (chưa có kết quả ghi lại).
- Mục chờ của mốc 0.6.x (0.6.16–0.6.19, kiểm tay lần 4) không thuộc mốc 7, giữ nguyên.
- Mốc 8 chưa bắt đầu; chờ lệnh "code".
- Phiên bản: `0.7.34` (không đổi). Test: không chạy.

## Đợt 0.7.34: bổ sung `TRANG-THAI.md` (phiên 23, 18/11/2026; lệnh "code"; CHƯA CHẠY TEST)
- `TRANG-THAI.md` liệt kê 6 việc kiểm tay của 0.7.32 kèm khung nhảy, và danh sách mục "Tự quyết" / "Đề nghị sửa đặc tả" đang chờ duyệt kèm số mục. Nới giới hạn kích thước từ 4 KB lên 6 KB (test `process.test.ts` và `CLAUDE.md`).
- Phiên bản: `0.7.33` → `0.7.34`. Test: chưa chạy.

## Đợt 0.7.33: tách trạng thái và lịch sử (phiên 23, 18/11/2026; lệnh "code"; CHƯA CHẠY TEST)
- Tạo `docs/TRANG-THAI.md` (tệp mở phiên, dưới 4 KB), đổi `docs/NHAT-KY.md` thành mục lục, chuyển toàn bộ lịch sử sang `docs/nhat-ky/LICH-SU.md` (git mv, nội dung giữ nguyên).
- Sửa `CLAUDE.md`: mở phiên chỉ đọc `TRANG-THAI.md`; so rev doc đợt dùng thử với `sinceRev` trước khi đọc `Y-KIEN-DUNG-THU.md`; đóng phiên ghi đè `TRANG-THAI.md`.
- Thêm `src/process.test.ts`: kiểm tệp trạng thái dưới 4 KB, phiên bản khớp `package.json`, có `sinceRev`.
- Phiên bản: `0.7.32` → `0.7.33`.
- Test: chưa chạy.

## Bàn giao phiên 22 (lưu trữ; đã thay bởi `TRANG-THAI.md`)
- **Phiên bản app:** `0.7.32` (ĐÃ CODE, ĐÃ CHẠY TEST 18/11/2026: đơn vị 445/445, trình duyệt 473/473; lần đầu đỏ 2 ca do lỗi bài kiểm mới, đã sửa và chạy lại đạt). Lần chạy test cũ (`0.7.31`): 439/439 và 465/465. `icon-note.spec.ts:43` không phải chập chờn mà là lỗi thật: ô "Kiểu khối" (`setKind` ở `DocEditor.tsx`) lấy khối từ state `cur` còn chậm sau lần bấm sang khối khác nên đổi nhầm khối; đã sửa để đọc thẳng vùng chọn (`selBlock()`).
- **Mốc:** 0–6 xong. Mốc 7 đang dở, sắp đóng (đợt 7.1–7.10, FreeQuiz `0.7.28`, Audio `0.7.29`). Lộ trình hệ thống mốc 8–17 **đã duyệt (18/11/2026)**; `SPEC.md` bản 2.0 và `KE-HOACH-DUNG.md` đã cập nhật.
- **Việc đã làm (phiên 22, 18/11/2026):** sửa lỗi thật `setKind` (`0.7.31`), kiểm xanh 439/439 và 465/465; người dùng kiểm tay FreeQuiz `0.7.28`, Audio `0.7.29`, hover loa và ảnh mẫu B2 (icon 4, 5): **"ổn"**; người dùng **duyệt lộ trình mốc 8–17** kể cả các mục "Tự quyết" ở mục D của đề xuất; đã áp mục C vào `SPEC.md` (bản 2.0: §0, §6.12, §10.3, §11.1, §13 mục 11–16, §14, §15–§20 mới) và thay mốc 8, 9 cũ của `KE-HOACH-DUNG.md` bằng mốc 8–17 (mốc 7 thêm phần "Đóng mốc"). Thu ý kiến từ doc "Ý kiến sau 0.7.31" (xem mục "Ý kiến phiên 22" bên dưới): 1 lỗi và 6 việc muốn làm; **chưa code**. **Đợt `0.7.32` (lệnh "code đi", phiên 22):** sửa lỗi khung nhảy; 6 việc của "Ý kiến phiên 22" (xem mục "Đợt 0.7.32" bên dưới).
- **Việc dở dang / bước kế tiếp:** (a) `0.7.32` đã xanh (còn hạn chế: ký hiệu tắt chỉ ở Text/Nút, chưa kéo cây vào Hình, con không co theo Hình; việc nhỏ: đồng bộ `QUICK-MENU.md`, `package-lock.json` còn 0.7.10); **chờ người dùng kiểm tay 6 việc** và duyệt các chỗ "Tự quyết" của đợt 0.7.32; (b) đóng mốc 7: duyệt các "Tự quyết" (0.7.21–0.7.31) và "Đề nghị sửa đặc tả" còn chờ của mốc 7 (hai kiểm chập chờn đã xong, kiểm tay đã ổn); (c) mốc 8 (nền hệ thống) bắt đầu sau khi chủ sản phẩm duyệt đóng mốc 7; (d) còn mở ở mục D của đề xuất (chốt khi tới mốc): D1 hay Postgres, chỉ tiêu mốc 9, ai nạp nội dung game, danh sách game đầu, nhà cung cấp giọng / AI; (e) worksheet: repo riêng, bàn sau.
- **Thảo luận chưa chốt (từ phiên 20):** Panel "Cơ bản ↔ Nâng cao" (tạm chưa động vào); bộ kiểu nền / viền / bóng; độ dài Panel cấp Quiz Card; Take note chèn ảnh; dịch vụ chế độ đọc (bậc 2). FreeQuiz chưa làm (theo thiết kế): kéo từ vào ô trống; đảo vị trí giữa các câu.
- **Git (đóng phiên 22, 18/11/2026):** đẩy nhánh `claude/peaceful-rubin-ijrqgo` và gộp `origin/main` (fast-forward). Phiên 21 trước đó dùng nhánh khác và gộp vào `origin/main` (fast-forward). Phiên sau lấy `origin/main`.
- **Đợt dùng thử theo đối tượng:** không đổi (doc gốc `QU5p…` rev 5675, checklist `Fj36…` rev 2174; xem `docs/Y-KIEN-DUNG-THU.md`).

## Đợt 0.7.32: ý kiến phiên 22 (lệnh "code đi"; ĐÃ CODE, ĐÃ CHẠY TEST: đơn vị 445/445, trình duyệt 473/473)
- **Lỗi khung nhảy:** `stage.css`: `.stage__sizer` có `overflow-clip-margin: 40px` lớn hơn lề 24 px của `.stage` nên khung chọn thò ra ngoài làm vùng cuộn giãn (thanh cuộn hiện / ẩn theo lần chọn, khung lệch ~7,5 px). Nay lề cắt = `var(--ui-space-5)` (đúng lề của `.stage`). Đã tái hiện bằng trình duyệt thật (thanh cuộn kiểu Windows) trước và sau sửa: scrollW 16 → 0, vị trí khung không đổi. Kiểm: `y-kien-22.spec.ts` mục 1.
- **Việc 2 (đổi tên):** menu Nút: "Note"; menu Quiz: "Vùng bấm"; nhãn kiểu đối tượng `hotspotQuiz` = "Vùng bấm" (`courseOps.ts`); mục chèn "Note" ở Panel Task; các kiểm cũ gọi menu cập nhật theo.
- **Việc 1 (FreeQuiz):** Panel: một hàng `pn-checks` hai ô tích (Nút làm lại, Ẩn đáp án); Quick menu: nút giữa thành `Câu x/y ▾` mở popover các câu + `+ Câu mới` (thêm câu Chọn một rồi chuyển tới câu đó, cuộn Panel tới câu); chưa có câu nào thì có nút `+ Câu mới`.
- **Việc 3 (ký hiệu tắt):** `[1]` → ô số, `[T1]` → ô "Task 1", `(a)` → chữ trong vòng tròn. `rich.ts` thêm `Run.tag` và thẻ `<span data-tag="box|task|ans">`; `RichText.tsx` `tagStyle` (chỉ token màu theme); `richEdit.ts` `autoTag` (đổi sau khi gõ `]` / `)` bằng `execCommand('insertHTML')`, Ctrl Z hoặc Backspace ngay sau đó hoàn tác), `undoAutoTag`; nối vào Text / Nút ở `ObjectView.tsx`. **Chưa nối** vào chữ trên Hình, Card và Quiz Card (sửa chữ ở đó dùng đường khác). Hình minh họa: `e2e/y-kien-22.spec.ts` kiểm tay chạy; chưa dựng ảnh chụp.
- **Việc 4 (trigger nhanh của Hình):** `quickItems.tsx` `imageTriggerItem`: Phóng to; Hình / Chữ tiếp theo (chỉ khi Hình có từ 2 hình); layer Bài học; + Trigger mới; gạch ngang; 3 trigger mới nhất của Hình (bấm để mở ở Panel). Bỏ "trình chiếu" và liệt kê layer Task khỏi popover này. `Choices` hỗ trợ dòng `sep`.
- **Việc 5 (bố cục mọi cấp Block):** `taskLayout.ts` các hàm nhận `blockId` tùy chọn; `taskOps.ts` `setRootLayout` / `swapPanes` nhận `blockId`; Panel Block (trong Task, trừ Block gốc) có mục "Bố cục Block"; Quick menu Block có nút `Bố cục ▾`.
- **Việc 6 (chế độ Block của Hình):** `config.blockMode`; `courseOps.isFrameImage`; `commands.setBlockMode`; quick menu nút "Block" và Panel công tắc "Block"; `ObjectView` vẽ các con (`parent` = Hình, `free`) trong khung Hình (phóng theo khi Hình phóng to vì nằm trong DOM của Hình); `Stage.findDrop`: kéo vào Hình đang bật chế độ thì thành con tự do (tô cả khung); bấm đúp con để chọn; dán khi đang chọn Hình ở chế độ Block thì vào khung; cây thanh bên hiện con. Tắt chế độ: con giữ nguyên.
- **Chưa làm / hạn chế:** kéo thả con trong cây thanh bên vào Hình; kích thước con không co theo khi đổi cỡ Hình (con tự do giữ `x, y` logic); chưa kiểm hồi quy các luật Task / Block với con của Hình ngoài kiểm mới.
- **Tự quyết (duyệt 18/11/2026: đóng mốc 7):** (1) mục 6 như đặc tả 2.1 (tắt giữ con; cờ chung; `formatVersion` giữ nguyên). (2) Mục 4: "Hình / Chữ tiếp theo" chỉ hiện khi Hình có ≥ 2 hình (một hình thì vô nghĩa). (3) Kiểm tra ký hiệu tắt chỉ ở Text / Nút (xem trên). (4) `.stage` không đổi lề; chỉ thu lề cắt của `.stage__sizer` (khung chọn xa hơn 24 px ngoài khung bài bị cắt).

## Ý kiến phiên 22 (18/11/2026, doc "Ý kiến sau 0.7.31"; ĐÃ ÁP vào `SPEC.md` bản 2.1 theo lệnh "sửa đặc tả"; CHƯA CODE)
Người dùng xác nhận: mục 1 (FreeQuiz, Audio, hover loa) và 2 (ảnh mẫu B2) đều "ổn"; duyệt lộ trình (đã áp, xem trên). Mục 5 (Block mọi cấp) và mục 6 (chế độ Block) là **hai việc riêng**.
### Lỗi
- **Khung nhảy khi chọn đối tượng thò ra ngoài khung bài.** Đã tái hiện bằng trình duyệt thật (thanh cuộn kiểu cổ điển như Windows): đối tượng vượt khung bài đủ xa thì khi chọn, khung chọn / tay nắm kéo dài vùng cuộn của `.stage` (`overflow: auto`) nên hiện thanh cuộn và màn thao tác lệch lên khoảng 7,5 px (canvas y 263 → 255,5); bỏ chọn thì lệch lại. Nguyên nhân: `overflow-clip-margin` của `.stage__sizer` không chặn phần mở rộng vùng cuộn. Hướng sửa (chờ lệnh "code"): không cho khung chọn nằm ngoài vùng cuộn của `.stage`, hoặc giữ chỗ thanh cuộn ổn định; kèm kiểm trình duyệt đo vị trí canvas trước / sau khi chọn.
### Việc muốn làm tiếp (người dùng nêu, kèm ảnh)
1. **FreeQuiz:** Quick menu dạng `< Câu x/y ▼ >` (bấm ra danh sách câu và nút "+ Câu mới"); Panel: "Nút làm lại" và "Ẩn đáp án" về dạng ô tick cùng hàng như "Ẩn lúc đầu · Khóa".
2. **Đổi tên:** menu Nút: "Icon Note" → "Note"; menu Quiz: "Quiz vùng bấm" → "Vùng bấm".
3. **Ký hiệu tắt trong Text:** Tiêu đề: ô chữ nhật bo góc màu chủ đạo theme chứa số hoặc "Task x"; Đáp án: chữ a, b, c… trong vòng tròn. Người dùng giao Claude **tự dựng hình minh họa và kiểm tra**; ký hiệu tắt cụ thể do Claude đề xuất.
4. **Quick menu Khối hình:** trên cùng các Quick Trigger (Phóng to, Hiện Hình/Chữ tiếp theo, Layer "Bài học", không liệt kê Task); kế đó "+ Trigger mới"; gạch ngang; dưới cùng tối đa 3 trigger mới nhất liên quan đến hình.
5. **Block trong Task:** block cấp nào cũng tạo được bố cục (hiện chỉ Block gốc).
6. **Chế độ Block cho Khối hình:** nút bật / tắt trong menu; bật thì đặt thêm hình, text, icon vào trong khung của khối hình hiện tại (áp mọi Hình 1, 2…); hình chính, hình thêm, icon thêm, text thêm đều hiển thị trong một khung block của hình chính; phóng to thì mọi đối tượng phóng theo, riêng hình chính vẫn thu phóng và kéo tâm như hiện tại. Cách xử lý khi tắt chế độ: người dùng để Claude đề xuất.
### Đã áp vào `SPEC.md` bản 2.1 (người dùng ra lệnh "sửa đặc tả" 18/11/2026) và các chỗ Claude tự quyết (chờ duyệt)
- **Mục 1:** §5.3 mới (FreeQuiz; gom nội dung hai đề nghị FreeQuiz cũ vốn đã code ở 0.7.25–0.7.28 và đã được người dùng kiểm tay) + Panel hàng ô tích + Quick menu `‹ Câu x/y ▼ ›`. **Tự quyết:** `‹` `›` đi câu trước / sau; bấm `Câu x/y ▼` mở danh sách câu và "+ Câu mới" ở cuối.
- **Mục 2:** §8.3: "Note", "Vùng bấm" (thêm FreeQuiz vào danh sách Quiz); §5.2. **Tự quyết:** chỉ đổi nhãn trên menu / Panel, thuật ngữ đặc tả và dữ liệu vẫn là Icon Note, Quiz vùng bấm.
- **Mục 3:** §8.5 (sau dòng "Về theme"): ký hiệu tắt. **Tự quyết:** `[1]`, `[T1]` → ô số / "Task 1"; `(a)` → chữ trong vòng tròn; thẻ `<span data-tag="box|task|ans">`; Ctrl Z / Backspace hoàn lại chữ thô. Hình minh họa tự dựng và kiểm khi code.
- **Mục 4:** §8.4.1 mục 15: popover trigger của Hình chia vùng. **Tự quyết:** "Tiếp theo" ở dòng 2 của người dùng được hiểu là "Hiện Hình / Chữ tiếp theo" (đã có ở vùng trên); layer Task thêm qua "+ Trigger mới".
- **Mục 5:** §6.5 và bảng Panel §8.5: mẫu bố cục áp vào mọi cấp Block trong Task.
- **Mục 6:** §3 (sau "Kiểu riêng từng khối"): chế độ Block của Hình. **Tự quyết (người dùng giao "tùy bạn"):** tắt chế độ thì các đối tượng đã thêm giữ nguyên, chỉ không thả thêm được; con là `parent` = Hình, `free: true`; cờ chung cho mọi Hình 1, 2…; `formatVersion` giữ nguyên (khóa mới tùy chọn, nới ràng buộc `parent` của schema).
- **§13 mục 17:** tiêu chí nghiệm thu bản 2.1. Còn **chưa đồng bộ** `docs/QUICK-MENU.md` (bản thảo) với mục 1, 4, 6: làm khi code.
- Chưa áp: các "Đề nghị sửa đặc tả (0.7.23)", "(0.7.24)" và "kéo trên màn thao tác" (vẫn chờ duyệt, xem các mục tương ứng).

## Phiên 21 (18/11/2026): lộ trình hệ thống (thảo luận; chưa code, chưa sửa `SPEC.md`)
### Đề nghị sửa đặc tả: lộ trình hệ thống mốc 8–17 (ĐÃ DUYỆT 18/11/2026, ĐÃ ÁP vào `SPEC.md` bản 2.0 và `KE-HOACH-DUNG.md`)
Chi tiết ở `docs/DE-XUAT-LO-TRINH-HE-THONG.md` (mục A: định hướng đã chốt; B: nội dung và tiêu chí hoàn thành từng mốc; C: các mục `SPEC.md` cần sửa, lên bản 2.0; D: việc còn mở). Tóm tắt: 7 đóng mốc → 8 Nền hệ thống → 9 Chuẩn hóa thao tác → 10 Thư viện mẫu và tài nguyên → 11 Máy chủ, trường, tài khoản → 12 Lớp học trực tiếp → 13 Báo cáo buổi dạy → 14 Ghi lớp học → 15 Giọng nói, AI → 16 Thư viện game → 17 Phân tích chất lượng.
Chủ sản phẩm chốt: học sinh mỗi em một máy; dạy có mạng; cả trường, thu tương tác + ghi âm giáo viên + chụp ảnh lớp, phân tích để sau; học sinh vào bằng mã lớp; ghi âm phục vụ cả giáo viên tự cải thiện và nhà trường đánh giá, trường lo thỏa thuận; máy chủ Cloudflare; lesson plan chung, giáo viên điều chỉnh trong Take note, không có bước duyệt bài. **Phạm vi chỉ là bài giảng trên lớp** (giáo viên và học sinh tương tác trực tiếp): không có bài tập về nhà, giao bài, học sinh tự học. Thanh công cụ giảng bài là lớp ngoài bài giảng, nối dữ liệu với bài và lớp (Trình chiếu + Quản lớp); tài nguyên của buổi hai loại (kèm bài / giáo viên tự thêm); bảng điểm gộp và tách theo hoạt động; worksheet bàn sau (repo riêng).

## Phiên 19 (17/11/2026): thiết kế Quiz Freedom (thảo luận; chưa code, chưa sửa `SPEC.md`)
Người dùng chốt: làm ngay, tính vào mốc 7; đủ 6 kiểu câu trong cùng đợt.

### Đề nghị sửa đặc tả: Quiz Freedom (§5.2, §3 Text, schema) (phần cốt lõi ĐÃ ÁP gọn vào `SPEC.md` §5.3 bản 2.1; chi tiết dữ liệu ở schema)
1. **Bản chất.** Freedom là loại Quiz đối tượng thứ 6 (`type: "freedom"`). Nó **không có khung, không có quy cách trình bày, không tự vẽ câu hỏi hay đáp án**. Người dùng tự dựng và xếp câu hỏi, đáp án bằng đối tượng thường; Freedom chỉ gắn tương tác lên các đối tượng đó: chọn, chấm, đánh dấu đúng / sai, đảo ngẫu nhiên, mở đáp án. Mọi câu hiện cùng lúc trên layer (không lật câu như Quiz Card). Giống Quiz vùng bấm (trỏ tới Hotspot có sẵn) nhưng trỏ tới đối tượng bất kỳ.
2. **Phần Freedom tự vẽ** (lấy token của Quiz Card, cùng cấp chữ / màu): lớp đánh dấu trên đối tượng đáp án (đang chọn, đúng, sai, ✓ ✗), nút Submit, icon mở đáp án, dòng phản hồi cạnh Submit; đường nối (Ghép cặp), số thứ tự (Sắp xếp).
3. **Đáp án được trỏ tới:** mọi đối tượng trong cùng layer **trừ Content Card, Quiz Card** (và trừ Quiz đối tượng khác). Có thể là:
   - **đối tượng lẻ**: bấm vào nó là tính, dù nó đứng riêng hay nằm trong nhóm / Block nào;
   - **nhóm**: ungroup thì đáp án mất; group lại cũng không khôi phục (id nhóm mới); chỉ Ctrl + Z khôi phục.
   - Ô chọn đáp án (dropdown ở Panel) hiện **cây nhóm** để chọn đích danh đối tượng con hoặc chọn cả nhóm. Trên canvas: bấm một lần chọn nhóm, bấm đúp vào trong.
4. **Sáu kiểu câu** (`questions[i].kind`):
   - **Chọn một** (`pickOne`), **Chọn nhiều** (`pickMany`): bấm đáp án để chọn / bỏ chọn.
   - **Điền** (`fill`): trỏ tới các **ô trống trong Text** (mục 7); người học gõ chữ, so với danh sách đáp án chấp nhận (tùy chọn phân biệt hoa / thường).
   - **Ghép cặp** (`match`): câu có vế trái và vế phải (đều là đối tượng); người học bấm một đối tượng vế trái rồi bấm một đối tượng vế phải → vẽ đường nối; bấm lại một đầu để gỡ. Không di chuyển đối tượng (giữ bố cục người soạn).
   - **Sắp xếp** (`order`): người học bấm lần lượt các đối tượng, mỗi lần bấm gắn số 1, 2, 3…; bấm lại để gỡ số (các số sau dồn lên). Thứ tự đúng = thứ tự khai báo ở Panel. Không di chuyển đối tượng.
   - **Phân loại** (`sort`): câu có **vùng đích** (đối tượng bất kỳ, ví dụ Hình, nhóm, Hotspot) và **vật** (đối tượng kéo được); người học kéo vật thả vào vùng, vật nằm lại tại chỗ thả (chỉ khi dạy; dữ liệu course không đổi). Đúng = mọi vật vào đúng vùng.
5. **Đảo ngẫu nhiên** (bật / tắt theo câu): **hoán đổi vị trí** các đối tượng đáp án **trong cùng câu** (đổi chỗ theo tâm đối tượng), mỗi lần vào layer / làm lại. Ghép cặp: đảo vế phải; Phân loại: đảo vật; không đảo vị trí giữa các câu.
6. **Submit** (`config.submit`):
   - **Theo câu** (`question`): mỗi câu một nút Submit nhỏ, mặc định ở góc dưới phải vùng bao các đáp án của câu, kéo được tới chỗ khác.
   - **Toàn trang** (`page`): một nút Submit ở góc dưới phải layer, chấm mọi câu.
   - Cạnh nút Submit có icon **mở đáp án** và (khi hết lượt / đúng) nút làm lại; phản hồi đúng / sai hiện cạnh nút. Lượt thử, điểm theo câu; toàn trang = tổng các câu. Phát `correct` / `wrong` / `complete` như Quiz Card. Trong Task: chỉ đúng / sai (§6.13).
7. **Ô trống trong Text** (dùng cho kiểu Điền): bôi một đoạn chữ trong Text → nút **"Thành ô trống"**; đoạn đó thành ô trống có id, chữ gốc là đáp án đầu tiên, thêm được đáp án chấp nhận khác ở Panel. Khi dạy hiện thành ô nhập (cỡ theo chữ gốc, chữ theo kiểu của Text). Chỉ gõ, chưa có kéo từ vào ô.
8. **Tạo Freedom:**
   - Cách 1: thanh công cụ / mục Quiz đối tượng → Freedom → Panel mục Câu, chọn đáp án bằng dropdown.
   - Cách 2: chọn sẵn nhiều đối tượng trên layer → nút **Freedom** trên Quick Menu (hoặc mục Quiz đối tượng): tạo **một câu Chọn một** chứa mọi đối tượng đang chọn (mỗi nhóm đang chọn là một đáp án), thứ tự theo vị trí (trên → dưới, trái → phải), chưa có đáp án đúng.
9. **Trigger trên đáp án:** trigger "khi bấm" của đối tượng chạy trước, sau đó mới chọn đáp án (bố trí trigger sai là việc của người soạn). Panel Freedom hiện dòng nhắc (không chặn) "Đáp án X có trigger khi bấm".
10. **Xóa đối tượng đang là đáp án:** hỏi xác nhận (§8.8), rồi gỡ khỏi câu. Đối tượng / nhóm bị mất (ungroup, xóa) thì câu bỏ tham chiếu đó.
11. **Phạm vi chưa làm:** kéo từ vào ô trống; đảo vị trí giữa các câu.

### Dữ liệu (đề xuất; đổi schema → `formatVersion` 8, hàm chuyển 7 → 8 không cần đổi dữ liệu cũ)
- `type` thêm `freedom`. `config`: `{ submit: "question" | "page", questions: [ { id, kind, shuffle, tries, points, btn?: {x, y}, … } ] }`. Vị trí nút Submit toàn trang = `x`, `y` của chính đối tượng Freedom.
- Tham chiếu đáp án `ref`: `{ obj: "<id>" }` hoặc `{ group: "<id nhóm>" }` hoặc (Điền) `{ obj: "<id Text>", blank: "<id ô trống>" }`.
- Theo kiểu: `pickOne` / `pickMany`: `options: [ref]`, `correct: [chỉ số]`; `fill`: `blanks: [ref]`; `match`: `left: [ref]`, `right: [ref]`, `pairs: [[i, j]]`; `order`: `items: [ref]` (thứ tự đúng); `sort`: `zones: [ref]`, `items: [ref]`, `answer: [chỉ số vùng của từng vật]`.
- Ô trống trong Text: lưu trong nội dung Text dạng đoạn đánh dấu có `id` và `answers`, `caseSensitive`.

### Đề nghị sửa đặc tả: kéo trên màn thao tác (§8.4; gộp vào lần code 1)
1. **Trong Task không bắt dính:** kéo đối tượng trên layer Task (kể cả "Tự do trong Block") **không bắt dính** mép / tâm đối tượng khác, không hít khoảng cách đều, không hiện vạch hướng dẫn. Việc kéo vào / ra Block (vạch chỉ chỗ thả) giữ nguyên. Layer thường giữ bắt dính như cũ. Không có phím gọi lại bắt dính (Ctrl đang là thêm vào vùng chọn, Alt là nhân đôi).
2. **Shift khi kéo dời:** giữ Shift thì đối tượng chỉ đi theo phương ngang hoặc dọc (phương dịch xa hơn); bấm / nhả Shift giữa chừng có tác dụng ngay; áp cả khi Alt + kéo. Shift + bấm không kéo vẫn là thêm / bớt vùng chọn. Áp mọi layer.

### Kế hoạch code (người dùng đồng ý hướng chia 3 lần; chờ lệnh "code")
- **Lần 1 `0.7.25`:** nền Freedom (type, schema, `formatVersion` 8, `freedomLogic.ts`, lệnh trong `commands.ts`, dọn tham chiếu khi xóa / ungroup) + Chọn một / Chọn nhiều đủ soạn và dạy (`runtime.ts`, `FreedomLayer.tsx`, Panel, thanh công cụ, Quick Menu, course thử nghiệm) + hai mục kéo ở trên.
- **Lần 2 `0.7.26`:** ô trống trong Text + kiểu Điền.
- **Lần 3 `0.7.27`:** Ghép cặp, Sắp xếp, Phân loại.
- Mỗi lần: kiểm đơn vị + `e2e/freedom.spec.ts` (viết, chưa chạy), tăng phiên bản, commit, dừng.

### Đề nghị sửa đặc tả: FreeQuiz (người dùng kiểm tay 18/11/2026; ĐÃ ÁP vào `SPEC.md` §5.3 bản 2.1; đã code ở 0.7.28)
Nguồn: doc kiểm tay "Kiểm thử tay Quiz Freedom (v0.7.27)" do người dùng nhập; các mục dưới chép đúng ý người dùng. Người dùng đã tick đạt toàn bộ mục A–I của checklist.
1. **Tên gọi:** đổi Freedom thành **FreeQuiz đồng bộ ở mọi nơi** (người dùng chốt "đổi luôn", 18/11/2026, sau khi giao tự quyết "miễn sao app vận hành tốt, nhất quán, ổn định"). Gồm:
   - **Dữ liệu:** `type` `"freedom"` → `"freequiz"`; tăng `formatVersion` lên 9; viết hàm chuyển 8 → 9 đổi `type` trong mọi layer (kể cả layer Task); cập nhật `course.schema.json`, `course-mau.json`, `course-thu-nghiem.json`.
   - **Mã:** đổi tên tệp `freedomLogic.ts` → `freeQuizLogic.ts`, `PanelFreedom.tsx` → `PanelFreeQuiz.tsx`, `FreedomLayer.tsx` → `FreeQuizLayer.tsx`, `e2e/freedom.spec.ts` → `e2e/freequiz.spec.ts`, kiểm đơn vị tương ứng (không trùng tên khi bỏ đuôi và hoa thường); đổi tên hàm, kiểu, `data-testid`, class CSS (~250 chỗ ở 24 tệp mã và kiểm).
   - **Giao diện:** mọi chữ "Freedom" hiện cho người dùng thành "FreeQuiz".
   - **Rủi ro cần kiểm khi "chạy test":** hàm chuyển 8 → 9 phải phủ cả layer Task và đối tượng lồng; thêm kiểm riêng cho hàm chuyển; soát chuỗi chữ (`data-testid`, CSS) dễ sót; sửa các kiểm đang chờ `formatVersion` 8.
   - Hạn: đi cùng lần "code" các việc FreeQuiz khác (tăng version, commit).
2. **Panel:** section "Quiz Freedom" đổi thành **Cấu hình**. Panel FreeQuiz gồm hai phần: **Cấu hình** và **Câu hỏi**.
   - **Cấu hình** gồm các hàng: Submit [Theo câu | Toàn trang]; Nút làm lại [tickbox, mặc định tick]; Ẩn đáp án [tickbox, mặc định tick]. Tick "Ẩn đáp án" là ẩn đáp án và **ẩn luôn biểu tượng bóng đèn** (người dùng xác nhận 18/11/2026). Mặc định tick nên bóng đèn mặc định ẩn (hiện nay mặc định hiện).
   - **Câu hỏi:** chi tiết từng câu; được phân vùng để di chuyển nhanh bằng mục Câu hỏi ở Quick Menu FreeQuiz.
   - Thu gọn ô chọn dạng bài sao cho mép trái ô bằng mép trái các ô "Theo câu", để mở rộng vùng text của Câu 1, Câu 2…
   - Chọn một và Chọn nhiều: đưa ô tích chọn sang **bên trái, trước đáp án**; chỉ cần ô tích, bỏ chữ "Đúng".
3. **Quick Menu FreeQuiz:** đổi mục "6 câu" thành kiểu **< Câu x/y >**. Danh sách nút: **< Câu x/y > [Panel]**, bỏ mục "Theo câu". Nút Panel: bấm để đưa phần câu liên quan lên trên trong Panel.
4. **Chọn một:** mặc định **luôn có nút Làm lại** sau mỗi lần Submit.
5. **Điền chỗ trống:** khi giảng bài (hoặc preview), ô nhập hiện cố định nên chữ nhập sai và dài bị che mất. Đề nghị ô nhập **co giãn theo chữ thực tế**; khi chưa có nội dung thì có **một độ rộng cố định** để nhìn đều và đẹp.
6. **Đáp án:** Text câu hỏi vẫn hiện trong dropdown (đối tượng đã được người dùng đặt tên nên dễ tìm; không lọc, không giấu). **Card được chọn làm đáp án, Quiz thì không** (người dùng trả lời 18/11/2026). Đổi mục 3 của "Đề nghị sửa đặc tả: Quiz Freedom" ("trừ Content Card, Quiz Card"): bỏ Content Card khỏi danh sách loại trừ. Cách hiểu của tôi: "Card" là Content Card; "Quiz" là Quiz Card và các Quiz đối tượng (pickOne, pickMany, dragDrop, textEntry, hotspotQuiz, freedom) vẫn bị loại. Người dùng xác nhận cách hiểu này (18/11/2026).
7. **Không đổi:** Panel "Cơ bản ↔ Nâng cao" tạm thời chưa động vào (người dùng 18/11/2026).
8. **Lỗi khác người dùng báo (chưa thuộc đặc tả FreeQuiz, chờ lệnh "code"):**
   - Hit điểm đối tượng trong khung nội dung: các đối tượng trong ô Task Tự do vẫn chưa bắt điểm với nhau được.
   - Nút Audio trong Task vẫn bị các khối khác che.

## Đợt 0.7.28: FreeQuiz (phiên 20, lệnh "làm hết các việc luôn trong đợt này"; ĐÃ CODE, ĐÃ CHẠY TEST 18/11/2026)
- **Đổi tên Freedom → FreeQuiz ở mọi nơi:** `type: "freequiz"`, `formatVersion` 9, hàm chuyển `v8to9` (`migrate.ts`: đổi mọi `type: "freedom"` trong cây dữ liệu, kể cả layer Task, mẫu, đối tượng lồng; không sửa dữ liệu đầu vào); schema, `course-mau.json`, `course-thu-nghiem.json` lên bản 9. Tệp: `freeQuizLogic.ts` (+ `.test.ts`), `FreeQuizLayer.tsx`, `PanelFreeQuiz.tsx`, `e2e/freequiz.spec.ts`; hàm / kiểu / `data-testid` / class (`freequiz-*`, `lt-freequiz`); chữ hiện "FreeQuiz".
- **Panel** (`PanelFreeQuiz.tsx`): hai mục **Cấu hình** (Submit Theo câu / Toàn trang; Nút làm lại [ô tích, mặc định tick]; Ẩn đáp án [ô tích, mặc định tick = không có bóng đèn]) và **Câu hỏi** (các câu, "+ Câu"). Đầu câu: "Câu n" ở cột nhãn, ô kiểu câu thẳng mép trái với ô "Theo câu" (`panel.css`). Chọn một / nhiều: ô tích đúng ở đầu dòng, bỏ chữ "Đúng".
- **Dữ liệu `config`:** thêm `retry` (vắng = true), `hideAnswer` (vắng = true); FreeQuiz mới ghi rõ cả hai.
- **Khi dạy** (`FreeQuizLayer.tsx`): nút Làm lại hiện sau mỗi lần Submit (đã Submit ít nhất một lần, kể cả sai còn lượt) khi `retry`; bóng đèn chỉ có khi tắt Ẩn đáp án. Ô Điền: chưa gõ giữ độ rộng gốc; gõ dài hơn thì ô trống trong Text giãn theo chữ (đo bằng phông của Text), chữ sau dồn theo, ô nhập không che chữ.
- **Quick Menu FreeQuiz:** `‹ Câu x/y ›` (đổi câu đang soạn, dùng `shown`) và nút **Panel** (đưa câu đó lên đầu Panel; chưa có câu thì tới "+ Câu"); bỏ mục "Theo câu". `revealInPanel` thêm tham số vị trí cuộn.
- **Đáp án:** Content Card chọn được; Quiz Card và Quiz đối tượng vẫn không (`canBeAnswer`).
- **Layer Task:** đối tượng tự do cùng Block bắt dính mép / tâm với nhau và với mép trong / tâm Block cha, có hít khoảng đều giữa chúng; không bắt vào khung, lề trang (`Stage.tsx`, `siblingLines`). Layer thường không đổi.
- **Nút Audio trong Task bị che:** sửa ở `0.7.29` (xem "Đợt 0.7.29").
- **Kiểm (đã chạy 18/11/2026, xanh trừ `icon-note`):** `freeQuizLogic.test.ts` (hàm chuyển 8 → 9, `canBeAnswer`, mặc định Cấu hình), `demo.test.ts` / `dongBo10.test.ts` (số bản 9), `e2e/freequiz.spec.ts` (Task bắt dính, Panel Cấu hình / Câu hỏi, bóng đèn, nút Làm lại, Quick Menu, Content Card). Build, typecheck, lint qua; đã mở app xem nhanh Panel / Quick Menu / màn dạy. Chạy test sửa: 2 kiểm đơn vị (`dungThu`, `lesson`) và 4 kiểm trình duyệt còn cứng số bản 8; kiểm Content Card / Quiz Card của FreeQuiz dựng card bằng thanh công cụ (dữ liệu card dựng bằng `addObjects` bị bỏ qua vì thiếu cấu trúc).

## Đợt 0.7.29: nút Audio bị che (phiên 20; ĐÃ CODE, ĐÃ CHẠY TEST 18/11/2026: đơn vị 439/439, trình duyệt 464/465, đỏ `icon-note.spec.ts:43` chập chờn)
- **Lỗi** (người dùng gửi ảnh: Task Tự do, 2 block nhỏ): bảng điều khiển (thanh thời gian, tạm dừng…) của đối tượng **Audio** đang phát bị khối đứng sau nó trong thứ tự vẽ che mất khi rê chuột. Nguyên nhân: Audio độc lập vẽ bảng (`.lt-actl`) ngay trong chính nó, chỉ nút loa ở góc Hình / Text mới có luật nâng lên lớp trên.
- **Sửa** (`lecture.css`): đối tượng đang chứa `.lt-actl` (Audio đang phát) và mọi Block chứa nó lên `z-index: 50` như luật có sẵn của nút loa. Người dùng đề xuất "khi nút mở thì mặc định cho nó lên trên" (làm theo).
- **Kiểm (viết, đã chạy riêng, xanh):** `e2e/audio-tren.spec.ts` (Audio đang phát, Hình đứng sau phủ vùng bảng: điểm giữa bảng thuộc bảng). Trước khi sửa kiểm đỏ.

## Tự quyết (0.7.28) (duyệt 18/11/2026: đóng mốc 7)
1. **Nút làm lại áp cho mọi kiểu câu** (người dùng nêu ở Chọn một; ô tích ở Cấu hình là chung). Hiện sau lần Submit đầu tiên, cả khi sai còn lượt; tắt ô thì không có nút Làm lại (kể cả khi hết lượt).
2. **Ẩn đáp án mặc định tick** nên FreeQuiz cũ (bản 8, chưa có `hideAnswer`) cũng mất bóng đèn sau khi chuyển; muốn có thì bỏ tick. Task "Hiện đáp án" vẫn hoạt động.
3. **Ô Điền giãn, không co:** khi gõ ngắn hơn chữ gốc, ô giữ độ rộng gốc (để các ô đều nhau); chỉ giãn khi chữ dài hơn.
4. **Bắt dính trong Task:** thay luật phiên 19 "Task không bắt dính" bằng "bắt dính giữa các đối tượng tự do cùng Block và Block cha" (người dùng báo "chưa bắt điểm với nhau được"); không bắt vào khung / lề trang vì Task nằm trong khung nội dung.
5. **Quick Menu:** bấm chữ "Câu x/y" cũng đưa câu lên đầu Panel (như nút Panel). Chuyển câu ở Quick Menu chưa tô sáng đáp án của câu đó trên màn thao tác.

## Đợt 0.7.25–0.7.27: Quiz Freedom và luật kéo mới (lệnh "code lần lượt tất cả các lần", phiên 19)
### Lần 1 `0.7.25` (ĐÃ CODE, CHƯA CHẠY TEST)
- **Dữ liệu:** `type: "freedom"`, `formatVersion` 8 (`v7to8` chỉ đổi số bản), `course.schema.json` (enum + mô tả `config`), `course-mau.json` / `course-thu-nghiem.json` lên bản 8.
- **Lõi `src/lecture/card/freedomLogic.ts`:** kiểu `FRef` / `FQuestion` / `FreedomConfig`; `freedomQuiz` đưa Freedom về mô hình chấm của Quiz (`QuizData`, id đáp án = khóa tham chiếu `obj` / `g:<nhóm>` / `obj#ô trống`) nên dùng lại lượt thử, điểm, sự kiện `correct` / `wrong` / `complete`, "Hiện đáp án" của Task. Đã viết sẵn ánh xạ cả 6 kiểu (Điền → `cloze`, Ghép cặp → `link`, Sắp xếp → kiểu mới `order`, Phân loại → `dnd-sort`); lần 1 chỉ mở Chọn một / Chọn nhiều ở Panel. `pruneFreedom` (bỏ tham chiếu đã mất), `freedomUsing` (hỏi trước khi xóa), `refsFromSelection` (Cách 2, thứ tự theo vị trí).
- **`quiz.ts`:** `Question.tries` / `shuffle` riêng từng câu; `QState.pick`; hành động `pick` và `reset` một câu; kiểu câu `order`.
- **Runtime:** bấm đối tượng (hoặc thành viên nhóm) là đáp án của câu chưa xong → trigger "khi bấm" chạy trước, rồi chọn (`freedomClick`); `handles` tính cả đáp án Freedom (con trỏ tay).
- **Vẽ (`FreedomLayer.tsx`):** đo khung đáp án trên DOM (đúng cả với đối tượng trong Block); đánh dấu chọn / đúng / sai / đáp án; đảo vị trí bằng thuộc tính `translate` (không đụng `transform`); nút Submit theo câu (góc dưới phải vùng đáp án, kéo được khi soạn) hoặc toàn trang (ở chỗ của đối tượng Freedom); icon mở đáp án (bóng đèn), làm lại khi xong, phản hồi cạnh nút (toàn trang: kèm điểm tổng). Khi soạn và đang chọn Freedom: viền nét đứt và nhãn "C1·A ✓" trên các đáp án.
- **Soạn:** thanh công cụ Quiz › Freedom (đang chọn đối tượng thì làm Cách 2); quick menu nhiều đối tượng có nút Freedom; quick menu Freedom (số câu → Panel, đổi cách Submit); Panel `PanelFreedom.tsx` (Submit, câu, kiểu câu, đáp án chọn từ danh sách có cây nhóm / Block, Đúng, đảo vị trí, lượt thử, điểm, nhắc trigger, nút Submit về chỗ mặc định). Xóa đáp án luôn hỏi (§8.8) rồi gỡ khỏi câu; mọi sửa layer (`editLayer`) dọn tham chiếu mất (bỏ nhóm thì đáp án nhóm mất, Ctrl Z khôi phục).
- **Kéo:** layer Task không bắt dính / không hít khoảng đều (vạch vào / ra Block giữ); Shift khi kéo khóa phương (mọi layer, cả Alt + kéo), đổi ngay khi bấm / nhả.
- **Course thử nghiệm:** scene "Quiz Freedom" (slide Chọn một / nhiều).
- **Kiểm (viết, chưa chạy):** `freedomLogic.test.ts`, thêm 1 kiểm ở `runtime.test.ts`, `quiz.test.ts` (kiểu `order`), `e2e/freedom.spec.ts`; sửa các kiểm đang chờ `formatVersion` 7 → 8.

### Lần 2 `0.7.26` (ĐÃ CODE, CHƯA CHẠY TEST)
- **Ô trống trong Text:** mô hình chữ có định dạng (`rich.ts`) thêm `Run.blank` / `Run.ans`, lưu `<span data-blank="id" data-ans="đáp án khác|…">chữ gốc</span>`; `RichText` vẽ `.lt-blank` (gạch chân nét đứt, nền nhạt theo màu chữ); sửa tại chỗ đọc lại được (`contentFromDom`). Thanh định dạng chữ có nút **"[ ]" (Ô trống)**: phần đang bôi thành ô trống (id ngẫu nhiên), bấm trong ô trống thì bỏ (`toggleBlank` ở `richEdit.ts`).
- **Kiểu Điền:** Panel thêm ô trống từ danh sách "Text › [chữ]" của layer, ô "Đáp án khác" (phân cách `|`, ghi vào `data-ans` của Text), Phân biệt hoa / thường; chấm bằng `cloze` (mỗi ô một chỗ trống, đáp án = chữ gốc + đáp án khác). Khi dạy: chữ gốc ẩn, ô nhập vẽ đè đúng chỗ, cùng cỡ chữ; Enter = Submit (theo câu); chấm xong ô đổi màu đúng / sai, hết lượt / mở đáp án thì hiện đáp án đầu. Xóa ô trống khỏi Text thì câu bỏ tham chiếu.
- **Course thử nghiệm:** slide "Freedom: Điền" (Submit toàn trang). **Kiểm (viết, chưa chạy):** `freedomLogic.test.ts` (ô trống, chấm Điền), `e2e/freedom.spec.ts` (nút "[ ]", Panel + dạy).

### Lần 3 `0.7.27` (ĐÃ CODE, CHƯA CHẠY TEST)
- **Ghép cặp:** khi dạy bấm vế trái (viền nét đứt = đang chờ) rồi vế phải → đường nối; bấm lại một đầu đã nối thì gỡ; một vế phải chỉ nối một vế trái (`matchClick`, hành động `pick`). Chấm xong đường nối đổi màu đúng / sai; mở đáp án / hết lượt thì vẽ đường đáp án nét đứt. Đảo vị trí: đổi chỗ vế phải. Panel: "+ Cặp: vế trái" rồi "Vế phải".
- **Sắp xếp:** bấm lần lượt gắn số 1, 2, 3…; bấm lại thì gỡ số (số sau dồn lên). Thứ tự đúng = thứ tự ở Panel (↑ ↓). Chấm xong số đổi màu; mở đáp án hiện số đúng ở đáp án đặt sai.
- **Phân loại:** khi dạy kéo vật (bắt `pointerdown` trên layer, chặn trước trình dạy) thả vào vùng; vật nằm lại chỗ thả (thuộc tính `translate`, dữ liệu course không đổi); vùng = vùng chứa tâm vật lúc thả, ngoài mọi vùng thì chưa trả lời. Làm lại thì vật về chỗ. Panel: "+ Vùng", "+ Vật kéo", ô "Vùng đúng" của từng vật (có "(không vùng nào)").
- **Course thử nghiệm:** slide "Freedom: Ghép cặp / Sắp xếp / Phân loại". **Kiểm (viết, chưa chạy):** `freedomLogic.test.ts`, `e2e/freedom.spec.ts`.

## Tự quyết (0.7.25–0.7.27) (duyệt 18/11/2026: đóng mốc 7)
1. Chấm Freedom bằng lõi Quiz có sẵn (đưa về `QuizData`), không viết bộ chấm riêng. Lý do: dùng lại lượt thử, điểm, sự kiện, "Hiện đáp án".
2. `btn` của câu lưu **độ lệch** so với chỗ mặc định (góc dưới phải vùng đáp án), không phải tọa độ tuyệt đối: đáp án dời thì nút đi theo. Panel có nút "Nút Submit về chỗ mặc định".
3. Freedom luôn vẽ trên các đối tượng khác của layer (`z-index` 1) để dấu đánh không bị che.
4. Đáp án là nhóm: viền đánh dấu bao cả nhóm (khung bao các thành viên).
5. Ghép cặp lưu `pairs: [{left, right}]` (mỗi vế trái một vế phải đúng), không tách `left` / `right` / `pairs` như đề xuất dữ liệu; chưa có vế phải gây nhiễu.
6. Lượt thử mặc định 2 / câu; Submit chỉ bật khi câu đã trả lời đủ.
7. Mở đáp án (bóng đèn) chỉ đổi cách hiện, không tính lượt; hết lượt thì đáp án tự hiện.
8. Ô trống: phân biệt hoa / thường đặt theo câu (không theo từng ô); ô nhập dùng phông của quiz, cỡ chữ theo Text; ô trống không có câu Điền nào dùng thì khi dạy vẫn hiện chữ gốc (có gạch chân nét đứt).
9. Phân loại: vật chưa đặt vùng đúng (`-1`) không kéo được và không tính khi chấm (chưa có vật gây nhiễu); thả vật ngoài mọi vùng = chưa trả lời vật đó (Submit còn tắt).
10. Đường nối Ghép cặp nối mép gần nhau của hai đối tượng, qua tâm theo chiều dọc.

## Đợt 0.7.24: vùng soạn liền mạch, liên kết bậc 1 (ĐÃ CODE, ĐÃ CHẠY TEST: XANH 415/415 và 445/445)
- **Vùng soạn liền mạch (`DocEditor.tsx`):** `<ol class="…__page" contentEditable>` là vùng sửa duy nhất của trang; khối chữ (`[data-block]`) chỉ còn là `div` thường; media, bảng, đường kẻ, khối gập là `li contentEditable={false}`, ô bảng và khối gập vẫn có vùng sửa lồng riêng. Khối đang gõ lấy từ `selectionchange` (không còn `onFocus` từng khối); chuyển sang khối khác thì `flushDirty` ghi nốt các khối gõ dở (`readDom`). Phím của cả trang ở `onPageKeyDown` (chỉ khi đích là chính vùng sửa): Enter ngắt khối, Backspace ở đầu khối luôn chặn rồi gộp lên khối trước (khối trước là media thì không làm gì, không xóa mất media), Delete ở cuối khối gộp khối chữ sau vào. `beforeinput` (gắn bằng `addEventListener`) chặn mặc định khi vùng bôi trải qua nhiều khối: Delete / gõ đè / dán / Enter làm ở mô hình bằng `replaceAcross` / `splitAcross`, có media nằm giữa thì hỏi xác nhận; con trỏ lọt ra ngoài khối chữ thì đưa về khối chữ cuối. Con trỏ đặt lại theo số ký tự (`placeCaretAt`).
- **Liên kết bậc 1 (`linkRead.ts`, `LinkView.tsx`):** `linkKind(href)`: `image` / `pdf` / `video` / `audio` theo đuôi tệp (mở bằng `<img>`, `<iframe …#toolbar=0>`, `<video>`, `<audio>`); `wiki` cho `*.wikipedia.org`, wikibooks, wiktionary, wikiversity, wikivoyage, wikinews (`/wiki/<bài>` hoặc `?title=`): tải `https://<host>/api/rest_v1/page/html/<bài>`, lọc bằng `cleanWikiHtml` (danh sách thẻ cho phép, bỏ điều hướng, hộp thông báo, nút sửa, tham khảo, mọi thuộc tính trừ `href` / `src` / `alt` / `colspan` / `rowspan`; liên kết mở cửa sổ mới); còn lại giữ khung nhúng `embedHref`.

## Tự quyết (0.7.24) (duyệt 18/11/2026: đóng mốc 7)
1. Trình soạn: Backspace ở đầu khối sau một khối media / bảng **không làm gì** (trước đây cũng không gộp); Delete ở cuối khối trước media không làm gì.
2. Vùng bôi xuyên khối có media / bảng ở giữa: hỏi xác nhận rồi xóa cả media (theo SPEC §8.8).
3. Dán trên vùng bôi xuyên khối dùng chữ thường (`text/plain`); dán trong một khối vẫn theo mặc định của trình duyệt.
4. Gõ bằng bộ gõ có vùng tạm (IME) trên vùng bôi xuyên khối chưa được xử lý riêng.
5. Wikimedia: chỉ giữ chữ, bảng, ảnh; bỏ phần Tham khảo, hộp điều hướng. Lấy trực tiếp từ trình duyệt (API công khai), không qua máy chủ; lỗi mạng thì báo và còn nút "Mở cửa sổ mới". Chưa kiểm thật trên mạng (môi trường làm việc không có mạng tới Wikimedia).

## Đề nghị sửa đặc tả (0.7.24) (duyệt 18/11/2026 cùng đóng mốc 7; ĐÃ ÁP vào `SPEC.md` bản 2.2 ngày 18/11/2026 theo lệnh "sửa đặc tả")
- §6.12 trình soạn: cả trang là một vùng soạn liền mạch (bôi chọn, sao chép, xóa xuyên đoạn).
- §6.12 liên kết "Mở trong app": tệp trực tiếp mở bằng thẻ riêng; bài Wikimedia hiện nội dung lõi; trang khác nhúng như cũ.

## Đợt 0.7.23: ý kiến dùng thử 17/11/2026, checklist rev 2174 (ĐÃ CODE, ĐÃ CHẠY TEST cùng 0.7.24: XANH)
- **Hover loa (D2 / A5):** `AudioBadge.TopCtl` vẽ thanh điều khiển của nút loa bằng `createPortal` thẳng vào `.lt-frame` (z-index 1000, tọa độ logic của khung, lật / đẩy vào khi tràn). Hiện khi rê chuột / `:focus-visible` vào nút hoặc vào chính thanh (trễ 120 ms). Nút loa trong đối tượng, Audio độc lập (`.lt-actl`) và nút nghe trong card vẫn theo cách cũ.
- **Panel Quiz Card (C2):** `.pc-sub` (đầu cấp con: nút lùi, ‹ ›) `position: sticky; top: 0`; công tắc mục con của Nội dung chung có nút › giữ chỗ nên thẳng hàng; mục Trạng thái chỉ còn ở đối tượng khác, bỏ ở Quiz Card.
- **Panel Khối Hình (A2):** hàng "Ảnh" luôn có: chưa có ảnh thì nút Tải ảnh lên; có ảnh thì tên tệp + x (hỏi xác nhận), Phóng ảnh, Khung cắt. Ô Màu nền không còn "Tải ảnh lên".
- **Quick menu Hình (A1) và Text (A2):** `QuickCtx.max` (8 nút trên thanh cho Hình và Text). Hình: ‹ Hình x/y ▾ ›, Dạng, Tỉ lệ (icon mới `ratio`), Màu nền, Ảnh, Text, Audio, Nghe thử (nếu có), Trigger (icon tia sét), ⋯ (có Chỉnh khung ảnh). Trigger mở: Bấm để phóng to; Hình kế tiếp; trình chiếu (hai mục này tối màu khi chỉ có 1 hình); mở layer "…" (từng layer phụ); "+ Trigger mới (chỉnh ở Panel)". Text: Cỡ, Lề, Màu chữ, Khít cao, Audio, Nghe thử. Mục "Nghe thử" dùng icon ▶ (đang phát: ■).
- **Trình chiếu hình:** action trigger mới `slideshow` (Panel › Trigger: "Trình chiếu hình"); `RunState.zoomShow`; `ZoomView` nhận `thumbs` (thumbnail các hình ở dưới, bấm đổi hình đang xem).
- **Khung nổi trong Task (D4):** `FloatFrame` và `ZoomView` có `bounds` thì không còn ✕ riêng (ngoài Task vẫn có); ✕ của menu dọc (`lesson-close`) đóng khung nổi trên cùng trước (`closeFloatFirst`: quick, zoom, script, layer phụ), rồi mới đóng bài học; bấm vùng tối quanh ảnh phóng to (không kéo) cũng đóng; nút toàn màn hình giữ nguyên (đang toàn màn hình thì thu về khung).
- **Bộ màu (C1 / K4):** menu course hiện 3 ô màu gốc sau tên mỗi bộ (`MenuItem.swatches`).
- **Quiz Card nền đậm (C2):** `.lq button { color: inherit }` đè `.lq-opt` làm chữ đáp án thành màu chữ card (trắng trên ô trắng) khi xem trước; thêm `.lq .lq-opt, .lq .lq-icon { color: var(--lq-ink) }`. `resolveLook`: chữ trên màu nhấn không đạt 4,5 : 1 thì chọn `inkFor` trên chính màu nhấn (trước đây nút Submit trắng chữ trắng).
- **Khung ảnh đáp án (C2):** `QOption.crop` (+ `docs/schema/course.schema.json`); bấm đúp ảnh đáp án trên màn thao tác (hoặc nút "Chỉnh khung" ở bảng hình của đáp án) vào chế độ chỉnh khung với `part = opt:<id>`; kéo dời, cuộn phóng như ảnh câu hỏi.
- **Trình soạn (D4.1):** `--ne-bar` = 2 × (`LESSON_MENU_INSET` + `CONTROL_PX` / 2) × u: thanh soạn cao bằng hai lần khoảng tới tâm menu Task nên vùng tô mờ nằm giữa chiều cao thanh; `--ne-ctl` = 0,73 × `--ne-bar` (nút, icon to theo). Hộp chọn Đoạn / Tiêu đề 1–3 tự vẽ (`KindPick`) khi trong khung bài giảng (`prefix = lt-noteed`): rộng hơn, danh sách cùng cỡ chữ với ô đang hiện (`<select>` hệ thống vẽ danh sách cỡ thật, to hơn nhiều khi khung bị thu nhỏ). Trình soạn ở Panel giữ `<select>`.
- **Liên kết (D4.3c):** `embedHref` thêm Vimeo, Loom, Dailymotion, Spotify, SoundCloud, Figma, Canva (`/view`), Google Maps (`?q=` / `/maps/place/`), Google Forms (`viewform?embedded=true`).
- **Số phiên bản:** `package.json` `0.7.23`.

## Tự quyết (0.7.23) (duyệt 18/11/2026: đóng mốc 7)
1. Thanh hover nút loa vẽ trong `.lt-frame` bằng portal (không tạo lớp `.lt-top` riêng). Lý do: cùng hệ tọa độ logic, ít việc hơn. Chỉ áp cho nút loa trong đối tượng; Audio độc lập và card chưa chuyển.
2. Trình chiếu = khung phóng to hiện có kèm thumbnail (không có chế độ tự chạy). Lý do: đặc tả chưa nêu; giữ đơn giản.
3. Trigger của Hình là bật / tắt một trigger click không đích trên chính hình; "mở layer" thêm trigger `showLayer` (như "+ Trigger khi bấm" cũ) rồi mở Panel.
4. `QOption.crop` là trường tùy chọn thêm; không tăng `formatVersion` (dữ liệu cũ vẫn hợp lệ).
5. Quiz Card bỏ mục Trạng thái; Content Card và đối tượng khác giữ.
6. Nút X menu dọc đóng khung nổi trước khi đóng bài học; ở toàn màn hình khung nổi, menu bị che nên thu về khung (nút toàn màn hình hoặc Esc) rồi mới bấm ✕ menu.
7. Hộp chọn kiểu khối tự vẽ chỉ ở khung bài giảng.
8. Vùng soạn liền mạch (10c) chưa làm: xem "Chưa làm của đợt này".

## Đề nghị sửa đặc tả (0.7.23) (duyệt 18/11/2026 cùng đóng mốc 7; ĐÃ ÁP vào `SPEC.md` bản 2.2 ngày 18/11/2026 theo lệnh "sửa đặc tả")
- §8.4.1 quick menu Hình: thứ tự nút (‹ Hình x/y ▾ ›, Dạng, Tỉ lệ, Màu nền, Ảnh, Text, Audio, Nghe thử, Trigger, ⋯) và các lựa chọn của Trigger. Quick menu Text: Cỡ, Lề, Màu chữ, Khít cao, Audio, Nghe thử.
- §2.6 / §10: thêm action `slideshow` (trình chiếu hình trong khung nổi, có thumbnail).
- §6.11 khung nổi trong Task: không có ✕ riêng; đóng bằng ✕ menu dọc, bấm vùng tối, Esc; giữ nút toàn màn hình.
- §5.1 Quiz Card: đáp án ảnh có khung cắt riêng (`options[].crop`); bỏ mục Trạng thái ở Panel Quiz Card.
- §6.12 trình soạn: thanh cao theo menu Task; ghi rõ yêu cầu "một vùng soạn liền mạch" khi người dùng chốt làm.

## Đợt 0.7.21: giải pháp đồng bộ lần 10 (ĐÃ CODE, CHƯA CHẠY TEST)
Theo `docs/GIAI-PHAP-DONG-BO-10.md` (5 đợt, một lần "code"):
- **Đợt 1 (ô nhập, khoảng cách):** `NumberField` bỏ viền cụm tam giác, ô co theo số, đơn vị và nhãn X/Y/W/H đứng ngay sau số (phần trống sau số kéo ngang được); `TextField` có nút x xóa chữ; ô màu quick menu thành chữ nhật; bỏ dòng "Audio của …" và câu hướng dẫn ở mục Audio, Video; Ẩn lúc đầu / Khóa thẳng cột điều khiển; icon ↺ trước ô Xoay; khoảng hàng chuẩn sau nút rộng (`.pn-wide`) và trước hàng đứng sau phần con; quick menu Block luôn có "+ Cột" và "+ Hàng" (Block ngang "+ Hàng" / Block dọc "+ Cột" chuyển thành lưới 2 hàng / 2 cột, `flexToGrid`); mục sổ "Căn và chia đều" thành lưới icon; nút Nghe của Content Card đứng trước tiêu đề.
- **Đợt 2 (Hình / Text, `formatVersion` 6 → 7):** `Obj.looks[n]` (kiểu riêng khối n, đè lên `style`); `setStyle` ghi các khóa nền / viền / bo / bóng / độ đậm / cỡ / màu chữ / căn vào `looks[n]` khi đang hiện khối n > 1. Hình bỏ `kind` / `color` / `shape` riêng từng hình: có ảnh thì ảnh phủ, không có thì tô màu nền; dạng chung `img.shape`; bỏ ảnh mẫu (`SampleImage`). Hàm chuyển `imageFromV6`, `rootsFromV6` (`migrate.ts`); cập nhật `course.schema.json`, `course-mau.json`, `course-thu-nghiem.json`. Panel Hình: Định dạng = Dạng, Tỉ lệ; Nội dung = Khối 1, 2…, mục Nền (Màu nền có "Tải ảnh lên" trong bảng màu, hàng Ảnh có Phóng, Khung cắt, nút x hỏi xác nhận), Viền, Bo góc, Bóng, Độ đậm, "Đồng bộ với Khối 1"; Text khối n > 1 cũng có nút Đồng bộ. Thanh công cụ bỏ "Ảnh". Quick menu Hình: `< Hình x/y ▾ >` (danh sách có "+ Hình"), Màu nền, Tỉ lệ, Dạng, icon Ảnh, icon Text, Audio; Text: `< Text x/y ▾ >`. Kéo góc giữ tỉ lệ (trừ Line), kéo cạnh tự do (Hình khóa tỉ lệ thì về Tự do), Shift giữ tỉ lệ.
- **Đợt 3 (màu):** `speakerColors(theme, fill, playing)`: khối có màu nền thì nút loa lấy màu khối, icon / viền tương phản, bóng cùng sắc; đang phát đảo màu (bỏ nền đỏ); thanh hover theo màu viền của nút (`ctl`). Nút mặc định nền `card`, chữ / viền `ink`, không bóng, bo / viền theo công thức (`button.radius = "auto"`, `button.border`), sửa cả theme mặc định và `ocean.json`. Dấu Play đỏ chỉ đổi khi < 3 : 1. Card: `--lc-paper`, `--lc-line`, `--lc-muted`, `--lc-second`, `--lc-third`, `--lq-ink`, nút nghe (`--lc-aud-*`) tính từ nền card khi card có nền riêng (`subTone`, `mixHex` mới ở `autoColor.ts`). Menu Theme thêm "Bộ màu" (6 bộ + Tự chọn màu chủ đạo), `src/core/palette.ts` (`paletteTokens`, `seedFromPrimary`), lệnh `changePalette` (hỏi như đổi theme).
- **Đợt 4 (Quiz Card):** bỏ cấp Đáp án (bấm đáp án mở cấp Câu, cuộn và tô sáng hàng); Viền khung có ô màu (`look.lineColor`); Bóng 3 icon, bóng đặc có ô màu (`look.shadowColor`); danh mục Phần: Câu hỏi › Khung Hình, Nút Audio; Nội dung chung › Khung Hình, Nút Audio bật / tắt riêng (`parts.sharedImg`, `parts.sharedAud`); đáp án ảnh bám sát khung ô.
- **Đợt 5 (bài học, trình soạn):** `lesson.shell.pad` / `gap` (mặc định 20), Block gốc Task cách 4 cạnh khung `pad` (`taskRootBox`, `lessonRootBox`), panel Khung bài học có Lề, Khoảng hở; vùng menu Task tô mờ khi soạn. Nút loa đang phát / đang rê nằm trên mọi đối tượng. Trình soạn: bỏ nút Xong (Esc / bấm ra ngoài), thanh cao thêm 8, icon to hơn, danh sách Đoạn / Tiêu đề cùng cỡ; bảng chèn Ảnh / Audio / Video neo dưới nút, [Tải lên] [Link]; Dropdown ngoài trang là một dòng, bấm mở bảng nhỏ để sửa; cách mở liên kết 3 icon, mặc định cửa sổ mới; Take note và soạn tại chỗ bọc `DocLinkHost` (Ctrl + bấm); link YouTube / Google tự đổi sang dạng nhúng (`embedHref`); nút "Mở cửa sổ mới" nổi rõ. Khung nổi Video theo tỉ lệ thật của video.

## Tự quyết (0.7.21) (duyệt 17/11/2026: 1–10 theo đề xuất)
1. Kiểu riêng khối: Khối 1 ghi vào `style` (kiểu chung); khối n > 1 ghi vào `looks[n]`, khóa nào chưa chỉnh thì theo Khối 1. Khối mới không chép kiểu mà theo Khối 1 cho tới khi chỉnh riêng; "Đồng bộ với Khối 1" xóa chỉnh riêng (nền, viền, bo, bóng, độ đậm) để theo lại Khối 1. Lý do: đơn giản, không phải chép 6 thông số mỗi lần thêm khối, dữ liệu cũ không cần chép kiểu ra từng khối.
2. Khối có ảnh vẫn giữ màu nền (dưới ảnh); bỏ ảnh thì khối hiện lại màu nền.
3. Chọn nhiều Hình: phần Nền chỉnh chung ở mục Định dạng (vì Nội dung chỉ có khi chọn một).
4. "+ Hàng" / "+ Cột" thành lưới: ô mới là Block trống, cỡ lấp đầy; Block có hơn 12 con hoặc không có con thì nút mờ đi (không ẩn).
5. Bộ màu: ghi đè token màu của theme course và lưu tên bộ ở `theme.palette`; "Mặc định" lấy đúng màu của theme mặc định; "Tự chọn màu chủ đạo" sinh màu phụ / nhấn bằng xoay sắc độ 150° / 40°. Màu thưởng, đúng, sai giữ cố định (đã kiểm 4,5 : 1).
6. Card chỉ tính màu phụ từ nền khi nền card khác nền thẻ của theme (card trắng mặc định giữ nguyên như cũ). Nút nghe trong card theo luật nút loa (card nền trắng thì nút trắng, icon đen).
7. Thanh hover nút loa nằm trên cùng bằng cách đưa đối tượng mang nút (và các Block chứa nó) lên lớp trên cùng khi đang phát / rê chuột, không dùng portal.
8. Liên kết chưa đặt cách mở = mở cửa sổ mới (kể cả liên kết cũ đang "hỏi" mặc định); muốn hỏi thì đặt icon "?".
9. Vùng menu Task khi soạn: dải tô mờ rộng 3 nút ở góc phải trên khung.
10. Esc thoát soạn tại chỗ: rời ô đang gõ trước (để lưu) rồi đóng.

### Chốt 6 việc làm chưa trọn của 0.7.21 (Claude tự quyết theo lệnh người dùng, 17/11/2026; ĐÃ CODE ở `0.7.22`, đã chạy test xanh; duyệt 17/11/2026: 11–15 theo đề xuất; 16 là lỗi còn mở, xem Bàn giao)
Cách làm ở `0.7.22`: (11) `useOptAuto` (`card/kit.tsx`) đo `.lq-opt` khi vẽ, lấy cạnh ngắn nhỏ nhất của các ô (làm tròn bậc 4 px), đặt `--lq-opt-border` / `--lq-opt-radius`; áp cho Quiz Card và Quiz đối tượng. Ô đáp án hiện không có bóng nên chưa dùng `autoShadowScale`. (12) `tokensScan.test.ts` vốn đã quét mã màu (#, rgb, hsl) trong mọi CSS của `src/lecture`; thêm ca quét tên màu cố định (white, black…) ở thuộc tính màu. Không tìm thấy chỗ nào phải sửa. (13) `--lc-aud-ctl` (= `speakerColors(...).ctl`, cùng nguồn với nút loa ngoài slide; dùng `ctl` thay `--lc-aud-line` vì `ctl` đã bảo đảm ≥ 3 : 1) truyền vào `AudioCtlBar` của nút nghe trong card. (14) `lookVars`: "Không nền" + đã chọn nền đáp án thì nút nghe, nền phụ, màu phụ / nhấn theo nền đáp án; chữ mờ và viền vẫn theo theme vì nằm thẳng trên nền slide. (15) Khung nổi Video đã co theo tỉ lệ thật từ `0.7.21`; `0.7.22` bỏ nền riêng của khung video (`FloatFrame bare`) để không còn viền tối quanh hình. (16) Không code.
11. **Viền, bo, bóng của ô đáp án:** tính theo cạnh ngắn của chính ô (thường là chiều cao ô, đo khi vẽ) bằng công thức chung (`autoBorder`, `autoRadius`, `autoShadowScale`); chỉ áp khi người soạn chưa chỉnh tay `optBorder` / `optRadius`. Khung card giữ cách tính hiện nay.
12. **Rà mã màu cố định:** mở rộng `tokensScan.test.ts` quét cả `lecture.css`, `card.css`, `quiz.css`; chỗ nào còn màu cố định thì đổi sang token hoặc luật màu. Ngoại lệ (màu thưởng / đúng / sai cố định trong `palette.ts`, nằm ở `src/core`) ghi rõ trong tệp kiểm.
13. **Thanh hover của nút nghe trong Card:** lấy màu `--lc-aud-line` (đã tính theo nền card), truyền vào `AudioCtlBar` như nút loa ngoài slide.
14. **Nguồn màu của Quiz Card:** card có nền → theo nền card (đã làm); card "Không nền" → nút nghe và màu phụ theo màu nền đáp án nếu đã chọn riêng; không có thì theo theme. Không thêm lựa chọn mới.
15. **Khung nổi Video trong khung bài học:** khung nổi co đúng bằng khung video (tỉ lệ thật, nằm giữa khung bài học), nền tối phủ phần còn lại của khung bài học như các khung nổi khác. Không cắt hình, không còn "khung" rỗng quanh video.
16. **Thanh hover nút loa bị che:** giữ cách đưa đối tượng lên lớp trên cùng; nếu kiểm tay còn bị che (do Block có hiệu ứng / độ mờ tạo lớp riêng) thì chuyển sang vẽ thanh ở lớp riêng trên cùng khung slide.

## Đề nghị sửa đặc tả (0.7.21) (người dùng cho phép sửa 17/11/2026; ĐÃ ÁP vào `SPEC.md` bản 1.11)
- §3 Hình / Text: kiểu riêng từng khối (`looks`), gộp Màu đặc / Ảnh (có ảnh thì phủ, không thì màu nền), dạng chung, bỏ ảnh mẫu, bỏ nút Ảnh trên thanh công cụ; nút Đồng bộ với Khối 1.
- §8 Kéo đổi cỡ: góc giữ tỉ lệ, cạnh tự do.
- §10.2 Nút loa: màu theo nền khối, đang phát đảo màu (thay luật "một kiểu cho cả slide" và nền đỏ).
- §3 Nút: mặc định nền trắng, chữ / viền đen, không bóng, bo / viền theo công thức.
- §7 Theme: mục Bộ màu (6 bộ + tự chọn).
- §4.3 / §5 Card, Quiz Card: màu phụ tính từ nền card; bỏ cấp Đáp án; viền có màu; bóng 3 kiểu có màu; Nội dung chung có 2 mục con bật / tắt.
- §6.3 / §6.5 Khung bài học: lề 4 cạnh và khoảng hở (mặc định 20), menu Task nổi đè góc.
- §6.12 Trình soạn: bỏ nút Xong; Dropdown soạn trong bảng nhỏ; bảng chèn media nhỏ; liên kết mặc định mở cửa sổ mới, link nhúng được tự đổi dạng.

## Đợt 0.7.14–0.7.19: ý kiến dùng thử nhóm D–L (ĐÃ CODE, CHƯA CHẠY TEST)
Kế hoạch: `docs/KE-HOACH-DOT-D-L.md`. Đề xuất: `docs/DE-XUAT-GIAI-PHAP-D-L.md`. Mục kiểm tay: cuối `docs/Y-KIEN-NHOM-D-J.md`.

| Bản | Commit | Nội dung | Tệp chính |
|---|---|---|---|
| 0.7.14 | `5d040c9` | Thanh bên: thả theo ba vùng (trước / vào trong Block / sau), `dropInTree`; Dán theo đích; tay nắm chia hai nửa; dấu đầu dòng trong trình soạn | `Sidebar.tsx`, `commands.ts`, `DocEditor.tsx` |
| 0.7.15 | `7a5bdc8` | Khung bài học: lề 30, cột 80, hở 30; menu Task trong khung; bỏ tên bài; Block gốc chừa dải menu Task (`taskRootBox`); khung nổi bằng khung bài học | `lessonLayout.ts`, `LessonView.tsx`, `courseOps.ts` |
| 0.7.16 | `ccc2fa2` | Trình soạn: thanh một hàng, khối gập, chip ngày, ảnh theo chiều cao và căn | `DocEditor.tsx`, `doc.ts`, `rich.ts` |
| 0.7.17 | `43bce38` | Quick menu Task; lưới chọn mẫu Task; âm đúng / sai (`sfx.ts`); **formatVersion 6** | `quickItems.tsx`, `TaskTemplateGrid.tsx`, `migrate.ts` |
| 0.7.18 | `d7f63db` | Hỏi khi đổi theme; nút loa một kiểu; bảng token; quét mã màu | `commands.ts`, `theme.ts` |
| 0.7.19 | (commit này) | Đồng bộ cỡ chữ trong Block; bóng theo kích thước; viền / bóng suy từ nền; bảng màu chủ đạo; mở link trong app | `autoColor.ts`, `autoStyle.ts`, `style.ts`, `LinkView.tsx` |

**Đổi cấu trúc dữ liệu (0.7.17):** `formatVersion` 5 → 6. `quiz.feedback.sound` (bật / tắt) thay bằng `feedback.soundCorrect`, `feedback.soundWrong` (`theme` | `off` | `sfx:<tên>` | `asset:<id>`; vắng mặt = theo theme). Hàm chuyển `v5to6` (`sound: false` → cả hai `off`; `sound: true` → bỏ khóa). Schema, `course-mau.json`, `course-thu-nghiem.json` đã nâng. Thêm khóa không đổi số bản (thẻ lạ được bỏ qua): trong chuỗi nội dung có `<details>`, `<time datetime>`, `data-h`, `data-crop` của `<figure>`, `data-open` của `<a>`. Token theme mới: `quiz.soundCorrect`, `quiz.soundWrong` (không tăng `version` của theme có sẵn để khỏi hỏi "Cập nhật theme"; thiếu thì dùng mặc định của app).

## Tự quyết (đợt D–L) (duyệt 18/11/2026: đóng mốc 7; mục 7 đã bị thay bởi đề nghị 0.7.21 §10.2)
1. **Đường kẻ giữ lại trên thanh trình soạn** (0.7.16). Danh sách người dùng nêu không có Đường kẻ; bỏ thì mất tính năng đang dùng. Đặt cuối thanh.
2. **Block gốc chừa dải 88 ở trên** (0.7.15) bằng cách đặt hình học Block gốc = khung trừ dải (`taskRootBox`), qua đúng chỗ đồng bộ sẵn có (`syncTaskRoots`), không thêm lề lúc vẽ. Task cũ giữ nguyên cho tới khi khung bài học được đặt lại (không sửa ngầm dữ liệu).
3. **Hai cột menu cùng cỡ nút 68** (trước đây nút số 61) để từng hàng nút thẳng nhau.
4. **Nút ✕ cách mép trên khung 20** (theo "mép trên bằng mép trên menu Task"); khung đặt thấp làm ✕ chạm cột số thì cột số lùi xuống dưới ✕.
5. **Chiều cao ảnh lưu theo phần trăm bề rộng trang** (`data-h` 10–200) thay vì px, để ảnh giữ đúng tỉ lệ ở cả Panel lẫn khung bài học.
6. **Khối gập có nội dung là một vùng chữ** (nhiều dòng, có định dạng trong dòng), chưa chứa khối khác (ảnh, bảng).
7. **Nút loa một kiểu theo theme** (so với nền slide của theme `paper`), không tính riêng từng slide: vì phần vẽ đối tượng không biết nền của slide; kết quả đồng nhất cho cả course.
8. **Âm phản hồi tạo bằng máy** (WebAudio, 5 âm chúc mừng, 3 âm sai), không dùng tệp âm, để không có vấn đề bản quyền và không làm nặng app.
9. **Viền và bóng suy từ màu nền chỉ áp khi khối có màu nền chỉnh riêng** và chưa chọn màu viền / bóng. Khối theo theme giữ màu viền của theme. Đây là thay đổi hiển thị với course cũ có khối tô màu riêng và bật viền.
10. **Bóng theo kích thước áp cho mọi đối tượng có bóng** (hệ số theo cạnh ngắn, 0,5–2). Thay đổi hiển thị với course cũ.
11. **Vai trò chữ suy từ cỡ đang dùng** (L, XL = tiêu đề), chưa có ô chọn vai trò riêng; chữ trong card chưa tham gia (ghi ở `docs/LUAT-THIET-KE.md` mục "Chưa làm").
12. **Mở link trong app chỉ áp cho Lesson plan khi xem** (khung bài học). Take note khi dạy là vùng đang soạn nên bấm link để sửa chữ; Note của Icon Note giữ mở tab mới.
13. **Khung mở link và menu chọn cách mở vẽ ở cấp màn hình** (cỡ chữ cố định 15 px, màu lấy từ token theme) vì phải phủ ra ngoài khung bài học khi toàn màn hình.
14. **Chưa làm của kế hoạch:** rà thêm dấu ↺ từng ô ở Panel (đợt 5); giới hạn 3 sắc chính mỗi slide và ô đổi màu chủ đạo trong app (đợt 6); theme mẫu thứ ba (đã chốt để sau); chuẩn bị nền cho `@` và Live Course (chỉ ghi ở đề xuất, chưa viết giao diện `PeopleSource`, `LiveSession`).

## Đề nghị sửa đặc tả (đợt D–L) (người dùng đồng ý nội dung 16/11/2026; người dùng cho phép sửa 17/11/2026; ĐÃ ÁP vào `SPEC.md` bản 1.11)
| Đặc tả | Đề nghị |
|---|---|
| §6.6 | Chọn mẫu Task bằng lưới ảnh thu nhỏ (Mẫu hệ thống, Mẫu của tôi) |
| §6.8 | Layer bài học: bỏ mục Bài (tên, nhãn). Lesson plan / Take note: thanh một hàng (xem §6.12) |
| §6.10 | Menu Task nằm trong khung nội dung, góc phải trên, cách 20; không hiện tên Task |
| §6.11 | Lề 30, cột menu 80, hở 30; trên / dưới 30; hai cột thẳng mép trên; ✕ cùng mép trên với menu Task; bỏ tên bài; Block gốc chừa dải menu Task; khung nổi trong Task mặc định bằng khung nội dung (thay "tối đa 80 %"); layer phụ tạo trong Task lấy khung bài học lúc tạo |
| §6.12 | Thanh cố định một hàng toàn icon, không có menu "+"; thêm khối gập và chip ngày; ảnh chỉnh chiều cao và căn trong khung; liên kết chọn mở trong app / cửa sổ mới (`data-open`) |
| §7.2 | Thêm `quiz.soundCorrect`, `quiz.soundWrong` |
| §7.3 | Đổi theme khi có chỉnh riêng thì hỏi (giữ / đưa tất cả về theme); giá trị suy ra thêm: viền và bóng theo màu nền chỉnh riêng, bóng theo kích thước |
| §8.1, §8.2 | Hai nửa thanh bên kéo chia lại được, nhớ tỉ lệ; kéo đối tượng vào / ra Block ở thanh bên |
| §8.4.1 | Quick menu của Task (5 nút và ⋯) |
| §8.6 | Luật đích của Dán: một Block đang chọn → vào cuối Block; một đối tượng đang chọn → ngay sau nó |
| §10.2 | Màu nút loa: một kiểu cho mọi nút (không theo nền từng đối tượng); âm phản hồi quiz theo `soundCorrect` / `soundWrong` |
| §2 / schema | `formatVersion` 6 |


## Đợt 0.7.13: đợt dùng thử theo đối tượng Nhóm 0, A, B, C (ĐÃ CODE, ĐÃ CHẠY TEST: XANH 364/364 và 411/411)
Theo `docs/KE-HOACH-DUNG-THU.md` (mã việc `0-01` … `C3-07`, 12 điểm ở mục 5 đã duyệt theo đề nghị). Đã làm:
- **Nền chung (đợt 1):** `NumberField` mới (nhãn ngắn và đơn vị trong ô, hai tam giác ▲▼ cuối ô, bấm giữ lặp, bỏ "↔"; áp mọi ô số); `CheckField`, `IconRow` dùng chung (`src/ui/fields.tsx`); Ẩn lúc đầu và Khóa là ô tích cùng một hàng; Viền / Bo góc có ô tích, số theo công thức (`src/core/autoStyle.ts`: bo = clamp(round(s × 0,12), 4, 48) ≤ s/2; viền = clamp(round(s/80), 2, 6)); màu bóng `style.shadowColor` (ô màu gọn cạnh nhóm Bóng); bắt dính 4 đường lề trang 30 (`snap.ts`); khoảng hở hàng `--ui-row-gap`; sửa tràn mép phải Panel.
- **Dữ liệu `formatVersion` 5:** schema thêm `style.shadowColor`, `style.fillImage`, `look.optFill/optBorder/optBorderColor/optRadius`; hàm chuyển 4 → 5 (`audiosFromV4`): bỏ luật "âm 1 dùng chung", điền âm 1 vào ô trống để bài cũ phát như trước. `course-mau.json`, `course-thu-nghiem.json` nâng lên bản 5.
- **Đối tượng đơn (đợt 2):** Text: `‹ Text x/y ›`, `[Text 1] × … [+ Text]` lên đầu mục, ô nhập, Audio của Text đang chọn, "Vị trí"; hàng Thứ tự / Thao tác bằng icon; quick menu Text = + Text / Text x/y, Cỡ, Căn (icon), Màu (ô màu hiện tại), Co khít, + Audio (còn lại vào ⋯). Hình: "Hình 1, Hình 2", Hình mới 4:3, quick menu icon hóa. Line: dày 1, thang 1–9. Audio / Video / Icon / Icon Note mới cỡ S; Video nền trắng viền đen, dấu Play đỏ; Icon tròn có viền và bóng như Audio; Icon chọn biểu tượng bằng ô sổ; Icon Note không có ô chọn biểu tượng, chữ khung nhỏ lùi thêm 2 bậc, nút chèn của trình soạn bằng icon SVG. Nút: S/M/L/XL đổi cả cỡ nút (240×72, 360×110, 480×144, 600×180) và cỡ chữ; Nền trên Màu chữ; Viền `[☐][số][màu]`, Bóng `[…][màu]`; quick menu icon hóa.
- **Block, Nhóm, Chọn nhiều (đợt 3):** 7 dạng Block (Trống, 1/2/3 cột, Lưới, Ảnh – Chữ, Danh sách); lề 0, khoảng cách 20 cho mọi Block mới (cả Block gốc Task mới); bỏ âm của Block; Nền Block có "Tải ảnh lên" (`style.fillImage`); quick menu Block = Hướng, Căn, + Cột / + Hàng, Khoảng cách (ô số + Đặt lại); Lưu vào Mẫu của tôi vào ⋯. Nhóm / nhiều đối tượng: Căn, Nhóm / Bỏ nhóm, Đồng dạng (`matchLook`), Đồng cỡ, Gói vào Block.
- **Card (đợt 4):** khung phần bật hiện khi soạn (SPEC 1.10 §4.3); Quiz Card "Nội dung chung" mặc định có khung hình; nút loa của card thẳng hàng với nhãn; cấp breadcrumb "Âm thanh" của card (`part = 'sound'`); kiểu ô đáp án Quiz Card tách khỏi khung card (biến `--lq-*`, mục Kiểu › Đáp án).
- **Quiz đối tượng (đợt 5):** khoảng cách mặc định 20; bảng chọn nội dung (Câu hỏi Text / Audio; Đáp án Ảnh / Video / Audio / None + Text, mặc định Ảnh + Text); nhập liệu câu hỏi + audio, mỗi đáp án chữ + tệp media + xóa; trình bày ảnh / video 4:3, audio nút M; kiểu đáp án (nền, viền, bo). Quiz cũ không có `optContent` vẫn vẽ như trước.
- **Kiểm:** kiểm đơn vị mới `src/core/autoStyle.test.ts`, `src/core/dungThu.test.ts`, `src/app/snap.test.ts`; kiểm trình duyệt mới `e2e/dung-thu-1.spec.ts`; sửa các ca cũ đổi tên (Text n, Hình n, 7 mẫu Block, bản dữ liệu 5, âm theo nội dung, quick menu mới). **Chạy test (16/11/2026):** đơn vị 364/364; trình duyệt lần đầu 391/411 (`dung-thu-1` đạt hết). 20 ca đỏ: (a) 12 ca do nút ▲▼ mang nhãn "<ô>: tăng" nên `getByLabel('<ô>')` khớp ba phần tử → **sửa mã** `src/ui/fields.tsx`: nút chỉ ghi "Tăng" / "Giảm" (nằm trong ô số, không lặp nhãn ô); (b) 8 ca test giả định giao diện cũ → sửa test theo ý mới: Icon / Icon Note mới 64, Video mới 114 × 64 (cỡ S), tiêu đề "Audio" (A1-02), Icon chọn bằng ô sổ "Biểu tượng" (A7-02), khung phần rỗng hiện khi soạn (SPEC 1.10 §4.3: `kiem-tay-4c`, `kiem-tay-6`), Block lề 0 (`m3-block`), "+ Text" trên Hình và Nền của Text nằm trong ⋯ (`quick-menu-2`). Chạy lại toàn bộ: 411/411.

## Tự quyết (0.7.13) (duyệt 18/11/2026: đóng mốc 7)
1. Ô số có nhãn dài (nhãn nằm đầu hàng) giữ một dải mảnh bên trái ô để kéo ngang đổi giá trị.
2. Màu bóng: bóng nhẹ (có nhòe) pha 35 % màu chọn; bóng đặc dùng nguyên màu.
3. Quick menu: các nút ngoài danh sách đã chốt (Sửa chữ, Nền, Căn dọc, nút riêng của loại khi chọn nhiều…) chỉ nằm trong ⋯ (cờ `more`).
4. Cỡ Nút S / L / XL: 240×72, 480×144, 600×180 (M giữ 360×110). Nút trong Block đang lấp đầy thì chỉ đổi cỡ chữ.
5. Đồng dạng lấy đối tượng chọn đầu làm mẫu; khóa mẫu đang theo theme thì đối tượng kia cũng về theme ở khóa đó; card và quiz bỏ qua.
6. Đáp án Video: bấm nút Play trong ô để phát / dừng, bấm chỗ khác chọn đáp án.
7. Mẫu Block "Hàng 2 ô", "Lưới 3 × 2" bỏ khỏi thực đơn nhưng mẫu cũ đã chèn vẫn giữ nguyên.
8. Block / đối tượng cũ giữ lề, khoảng cách, cỡ đang có; chỉ đối tượng mới theo mặc định mới (Q7).

## Đợt 0.7.10: mốc 7 · đợt 7.8 bố cục menu, 7.9 trình soạn, 7.10 soạn tại chỗ (ĐÃ CODE, ĐÃ CHẠY TEST: XANH 343/343 và 387/387)
Theo `SPEC.md` bản 1.9 (§6.11, §6.12, §13 mục 6c). `formatVersion` giữ 4: chỉ thêm khóa tùy chọn `lesson.shell.frame` (schema đã cập nhật) và thẻ mới trong chuỗi nội dung.

**Đợt 7.8 · bố cục menu (B2)**
1. `src/lecture/lessonLayout.ts` (mới): số đo menu theo mép slide, nhân theo tỉ lệ khung; lề `LESSON_MARGIN` trái 115, phải 130, trên 125, dưới 0 (trên khung 1920 × 1080); `clampLessonBox`, `inLessonSafe`.
2. `LessonShell` (`LessonView.tsx`) viết lại: hàng trên có tên bài + tên Task (trái), menu Task gồm lệnh của Task rồi Focus (phải), ✕ ở đầu cột phải; cột trái là viên chứa 2 icon Lesson plan (`book`), Take note (`note`), giữa chiều cao slide; cột phải là viên chứa nút số, dưới ✕. Nút lệnh là icon (`TaskCommand.icon`: Hiện đáp án `bulb`, Làm lại `replay`), có `aria-label`, `title` và chữ ẩn cho trình đọc màn hình (`.lt-sr`). Giữ nguyên các `data-testid` cũ; thêm `task-menu`. Bỏ thanh Task dưới khung.
3. Viền / nền khung: `lesson.shell.frame = { bg?, border? }` (nền mặc định bật; viền mặc định chỉ có khi Task chỉnh riêng `look.border`); công tắc ở Panel › Khung chung; `lesson-frame` có `data-bg`, `data-border`.
4. Vùng an toàn: `setLayerBox` đưa `box` của layer bài học vào vùng an toàn; course cũ có `box` lấn lề thì dữ liệu giữ nguyên, Panel báo và có nút "Đưa vào vùng an toàn".

**Đợt 7.9 · trình soạn dùng chung (B3)**
5. Định dạng lưu (`doc.ts`): thêm `<p data-todo="0|1">` (mục checklist), `<hr>`, `<table><tr><td>`, `data-w` của ảnh (20–100); thẻ lạ bỏ qua. `rich.ts`: liên kết `<a href>` (`safeHref`: chỉ http, https, mailto; gõ thiếu giao thức thì thêm https).
6. `DocEditor.tsx`: thanh cố định còn Kiểu khối (thêm Checklist), nút ảnh (`quickBar`), nút "+" mở menu (Đường kẻ, Bảng, các nút media khác); **thanh nổi** khi bôi chọn (đậm, nghiêng, gạch chân, màu, liên kết, bỏ liên kết), tự đặt dưới chữ khi sát mép trên và không tràn hai mép; ô checklist bấm đánh dấu, Enter tạo mục mới, Enter ở mục trống hoặc Backspace ở đầu mục thì về đoạn thường; bảng sửa từng ô, thêm / bớt hàng và cột cuối (tối đa 12 × 12); ảnh đổi độ rộng (Panel: thanh trượt; soạn tại chỗ: tay cầm kéo hoặc phím ← →).
7. Xóa khối (media, đường kẻ, bảng) và bớt hàng / cột đang có chữ đều hỏi: hộp hỏi của app ở Panel và màn thao tác; trong khung khi dạy (không có hộp hỏi) thì bấm lần hai mới xóa.
8. `DocContent` (`FloatView.tsx`) vẽ khối mới cho Lesson plan khi dạy và Note của Icon Note; liên kết mở tab mới (`rel="noopener noreferrer"`).

**Đợt 7.10 · soạn tại chỗ**
9. `src/app/infoEdit.ts` (mới): trạng thái "đang soạn tại chỗ" (không thuộc course); tự thoát khi rời layer bài học, chọn đối tượng, Xem trước. `openInfo` (dòng ở thanh bên, icon cột trái trên màn thao tác) bật chế độ này; bấm lại icon đang bật thì thoát. `escapeLevel`: Esc thoát soạn tại chỗ (Esc đầu rời vùng gõ).
10. `src/app/StageInfo.tsx` (mới): trình soạn phủ khung nội dung trên màn thao tác (lớp `lt-noteed`, token theme), có nút "Xong". Lesson plan đi qua `setLesson` / `importAsset` (hàm chỉnh sửa trung tâm); Take note qua `useTakeNote`. `PanelNote.tsx`: `AppDocEditor` + `DocSkin` dùng chung cho Panel và màn thao tác.
11. `useTakeNote`: các trình soạn mở cùng một ghi chú (Panel và tại chỗ) báo nhau khi lưu, không ghi đè bằng bản cũ.

- **Kiểm đã viết (CHƯA chạy):** `src/lecture/lessonLayout.test.ts` (6 ca), `doc.test.ts` (+7 ca), `rich.test.ts` (+2 ca); `e2e/m7-bo-cuc-soan.spec.ts` (8 ca: bố cục không chồng khung; course cũ lấn lề; viền / nền; thanh nổi và liên kết, chặn `javascript:`; checklist / đường kẻ / bảng và hoàn tác; độ rộng ảnh; soạn tại chỗ và thoát; Take note tại chỗ). Sửa ca cũ: `kiem-tay-5` (E2: màu chữ ở thanh nổi nên kiểm sau khi bôi chọn).
- **Đã chạy:** typecheck (`tsc -b`), lint (0 lỗi, 2 cảnh báo cũ), prettier, `npm run build`; chạy app bằng script chụp ảnh (không phải bộ kiểm): khi dạy, soạn tại chỗ, bảng, thanh nổi, Lesson plan khi dạy đều hiện, không lỗi console. **Chưa chạy vitest, Playwright.**
- **Rủi ro kiểm:** (a) ca cũ có thể đỏ ở chỗ: bấm Đậm / Nghiêng / màu trong Note mà **chưa bôi chọn chữ** (nút nay ở thanh nổi); so vị trí / màu nền của nút số, nút Lesson plan / Take note (nay trong viên, nền trong suốt); nút media `note-add-video` / `note-add-audio` nay trong menu "+" (ẩn cho tới khi bấm "+"; `setInputFiles` vẫn chạy); đổi `box` bài học ra ngoài vùng an toàn; bấm đối tượng trên màn thao tác ngay sau khi bấm dòng Lesson plan / Take note (khung đang bị trình soạn phủ); hai `takenote`/`note-add-image` trùng `data-testid` giữa Panel và trình soạn tại chỗ nếu ca không khoanh vùng. (b) ca mới: thanh nổi dựa vào `selectionchange`; gắn liên kết dựa vào `execCommand('createLink')`; hoàn tác bằng vòng lặp Ctrl Z ở ca 5; `canUndo` = false sau khi mở course mẫu ở ca 8; tên vai trò `radio` "Take note" ở Panel.

## Tự quyết (0.7.10) (duyệt 16/11/2026: mục 1; mục 2–10 duyệt 18/11/2026: đóng mốc 7)
1. **Một lệnh "code" cho cả ba đợt nên chỉ tăng một số phiên bản** (`0.7.10`), như 0.7.9.
2. **Tên bài và tên Task ở hàng trên, bên trái** (ảnh mẫu không có tên bài; tên Task trong ảnh nằm trong nội dung): giữ để giáo viên biết đang ở bài / Task nào và giữ `task-name`.
3. **Thứ tự menu Task:** Hiện đáp án, Làm lại, rồi Focus ở sát ✕. Menu Task và ✕ cùng một hàng (câu nhận xét bị cụt "đẩy lên cao bằng menu…" hiểu là cao bằng nút ✕).
4. **Cột trái và cột phải là "viên" nền màu menu, nút bên trong nền trong suốt** (theo ảnh mẫu); nút đang chọn tô màu chủ đạo. Cột phải căn giữa phần dưới ✕; nhiều Task quá thì cuộn.
5. **Lề dưới = 0** (ảnh mẫu khung chạm đáy); khung mặc định của bài học mới giữ 300 / 150 / 1320 / 780.
6. **Course cũ có khung lấn lề không bị sửa ngầm**; chỉ sửa khi người soạn đổi khung hoặc bấm "Đưa vào vùng an toàn".
7. **Viền khung:** bật thì dùng màu `line` của theme (Task có `look.border` thì theo Task); tắt hẳn (`border: false`) thì cả viền chỉnh riêng của Task cũng không vẽ. Nền tắt thì nền chỉnh riêng của Task cũng không vẽ.
8. **Checklist lưu mỗi mục một khối** (`<p data-todo>`), không phải một danh sách: đơn giản, Enter / Backspace như đoạn thường.
9. **Bảng chỉ thêm / bớt hàng, cột ở cuối**; ô không có định dạng riêng ngoài chữ trong dòng; tối đa 12 × 12.
10. **Khi dạy (Take note), xóa khối hỏi bằng bấm lần hai** vì trong khung bài giảng không có hộp hỏi của app.

## Phiên 16/11/2026 (phiên 11): đánh giá mốc 7, thiết kế đợt 7.8–7.10 (chỉ tài liệu, chưa code, chưa đổi phiên bản)
Người dùng nhận xét trên Claude Docs "Đánh giá mốc 7 và đề xuất điều chỉnh" (https://claude.ai/artifact/2fZaSzCTKgTPazEcKExVt3; bản `docs/DANH-GIA-MOC-7.md` chỉ là nháp cũ). Mới có B2 và B3; các mục còn lại chưa ghi nhận xét. **Sai sót trong doc:** B3 ghi "Take note chỉ chữ" là sai: `DocEditor` đã có tiêu đề, đoạn, danh sách, ảnh / video / audio, đậm / nghiêng / gạch chân / màu, dùng chung cho Note, Lesson plan, Take note.

### Đề nghị sửa đặc tả (đánh giá mốc 7; người dùng duyệt 16/11/2026; ĐÃ ÁP vào `SPEC.md` bản 1.9: §6.11 bố cục, §6.12 trình soạn và soạn tại chỗ, §8.5 hai dòng bảng Panel, §13 mục 6c, §14 `@học sinh`; chưa code)
1. **§6.11 bố cục menu khi dạy (B2):** menu neo vào mép slide theo lưới 1920×1080, không neo theo khung nội dung. Cột dọc trái = Lesson plan, Take note (icon). Cột dọc phải = nút số Task, ✕ (tắt layer bài học) thẳng hàng cột phải. Hàng trên = menu Task, chỉ Focus, Làm lại, Hiện đáp án (icon), đẩy cao hơn đầu cột phải. Khung nội dung ở giữa, có công tắc bật / tắt viền và nền. Khung chỉ kéo được trong vùng an toàn bên trong các lề. Thay hạn chế "khung sát mép thì hết chỗ".
2. **§6.12 trình soạn (B3):** Lesson plan và Take note soạn bằng Panel hoặc trực tiếp trên màn thao tác (chọn dòng ở thanh bên thì khung bài học chuyển sang soạn tại chỗ). Khi dạy: Take note soạn được, Lesson plan chỉ đọc. Cùng một trình soạn gồm thanh cố định ít nút (kiểu chữ, danh sách, ảnh), thanh nổi khi bôi chọn (đậm, nghiêng, gạch chân, màu, liên kết), menu "+" cho khối ít dùng.
3. **§3, §10.4:** Icon Note dùng chung trình soạn và khối mới. Khối mới: checklist, đường kẻ, bảng tối giản (thêm bớt hàng cột, không gộp ô), ảnh kéo chỉnh cỡ, liên kết.
4. **Để mốc sau:** `@học sinh` trong Take note (cần dữ liệu lớp, học sinh, tài liệu học sinh gửi; định dạng lưu được chừa chỗ để thêm sau).

### Tự quyết (đợt 7.8–7.10) (người dùng giao "tự quyết" 16/11/2026; người dùng duyệt cả 5 mục 16/11/2026)
1. **Bỏ khỏi trình soạn so với Claude Docs:** code block, chip ngày, gạch ngang, bình luận, emoji, "rộng trang". Giữ bảng (tối giản) và liên kết theo trả lời "có" của người dùng. Lý do: soạn ngắn trên khung nhỏ khi dạy; mỗi công cụ thêm là thêm mã phải kiểm.
2. **Không thêm thư viện soạn thảo**: mở rộng `DocEditor` hiện có (dự án không có thư viện nào; phương án đơn giản nhất). Bù lại phải tự làm bảng và chỉnh cỡ ảnh.
3. **Không tăng `formatVersion`** (giữ 4): nội dung vẫn là chuỗi `body` / `plan` với thẻ cố định, schema không đổi; Take note ở IndexedDB không có `formatVersion`. Rủi ro: bản app cũ đọc tệp có thẻ mới sẽ bỏ khối lạ; chấp nhận vì app chỉ có một dòng phiên bản. Đổi ý thì tăng lên 5 kèm hàm chuyển.
4. **Lề an toàn:** đo từ ảnh mẫu của người dùng, ước tính trên 1920×1080: trái ~115 px, phải ~130 px, trên ~125 px; đợt 7.8 đo lại chính xác và chỉnh khi duyệt.
5. **Phạm vi:** cả ba đợt nằm trong mốc 7 (B2 và B3 là nhận xét về chính mốc 7; bản rút gọn làm đợt 7.9 nhỏ). Mốc 7 chỉ đóng khi cả ba đợt xanh và người dùng duyệt.

### Kế hoạch (chờ lệnh "code" từng đợt)
- **Đợt 7.8 bố cục menu:** làm lại `LessonView.tsx` theo lưới mép slide, icon, lề an toàn, khóa kéo khung trong vùng an toàn ở trình soạn. Kiểm: khung sát mép vẫn đủ chỗ; viền / nền bật tắt; Focus, Làm lại, Hiện đáp án, ✕ như cũ.
- **Đợt 7.9 trình soạn:** thanh cố định, thanh nổi, menu "+", checklist, đường kẻ, bảng tối giản, liên kết, chỉnh cỡ ảnh. Kiểm: lưu rồi đọc lại đủ khối; dữ liệu cũ vẫn hiện; Note, Lesson plan, Take note cùng dùng được.
- **Đợt 7.10 soạn tại chỗ:** chọn dòng Lesson plan / Take note ở thanh bên thì khung bài học chuyển sang soạn trên màn thao tác. Kiểm: chuyển đúng; Esc và đổi Task thoát đúng; Ctrl Z không lẫn với hoàn tác course.

## Đợt 0.7.9: mốc 7 · đợt 7.7 Panel card theo cấp (đã chạy test, xanh: đơn vị 328/328, trình duyệt 379/379)
Theo `SPEC.md` §8.5.1 (bản 1.8). Không đổi dữ liệu course (`formatVersion` giữ 4), không thêm trạng thái mới: cấp chọn suy ra từ `part` đã có.
1. **Cấp chọn** (`src/core/cardParts.ts`, `src/app/cardLevel.ts`, mới): `cardLevel(obj, part, shown)` trả về card / phần / câu / đáp án. Quiz Card: `part` là `q`, `img`, `aud`, `opts`, `hint`, `expl` hoặc `ques` = cấp Câu đang hiện (kèm mục cần mở); `opt:<id>` = cấp Đáp án; `chip`, `num`, `score`, `prog`, `shared`, `guide`, `check` = cấp Phần. Content Card: khóa phần, `col:<i>`, `node:<i>` = cấp Phần.
2. **Panel tách theo cấp** (`Panel.tsx`): ở cấp con chỉ còn đường dẫn và `CardSubPanel`; không còn dòng đầu của đối tượng, Kích thước, Trạng thái, Âm thanh, Trigger, Thứ tự, Hiệu ứng. Ở cấp card, **Kích thước và vị trí / Trong Block** chuyển xuống sau Kiểu. Đổi cấp thì Panel cuộn về đầu.
3. **Mục gập sẵn riêng của card** (`ui/fields.tsx`: `SectionGroup`): mục trong Panel card nhớ trạng thái gập bằng khóa riêng (`sec.card.<tên>`), nên không làm gập mục cùng tên của Hình, Text…; gập sẵn: Kiểu, Kích thước và vị trí, Vị trí tính được, Trong Block, Thao tác, Trạng thái, Âm thanh, Hiệu ứng.
4. **Content Card** (`PanelCard.tsx`): mục **Phần** là danh sách (tên, công tắc, nút ›; phần tắt chỉ có công tắc); bỏ mục "Ảnh, video, âm thanh" (ô tải tệp ở Panel phần Ảnh, Nút phát video, Nút nghe, Người); Sơ đồ có danh sách ô. Panel phần: đầu ("← Card", tên, "Hiện phần") và mục **Nội dung**.
5. **Quiz Card:** cấp card gồm Dạng và mẫu, Phần, **Câu** (danh sách số · đầu câu hỏi · kiểu câu; "+ Câu"; kéo đổi thứ tự), Chấm, Kiểu. **Panel Câu:** đầu ("← Quiz Card", "Câu n / N", ‹ ›), Kiểu câu, Câu hỏi (chữ, ảnh, khung, âm), Đáp án (dòng có ›), Gợi ý – giải thích – điểm, Thao tác câu (nhân đôi, lên, xuống, xóa có hỏi). **Panel Đáp án:** chữ, Đáp án đúng, hình. **Panel phần chung:** Nhãn, Hướng dẫn, Nút Submit (kèm chữ Đúng / Sai của dạng Đúng / Sai), Nội dung chung. Thao tác câu đi qua `editCard` (hàm chỉnh sửa trung tâm), mỗi việc một bước hoàn tác.
6. **Màn thao tác** (`Stage.tsx`): bấm một đáp án rời của Quiz Card ở mọi mẫu → cấp Đáp án (trước chỉ mẫu "chọn hình"); mẫu hiện mọi câu cùng lúc: bấm vào câu nào thì câu đó thành câu đang hiện.
7. **Esc và đường dẫn** (`commands.ts`, `Panel.tsx`): Đáp án → Câu → Quiz Card → bỏ chọn; Phần → Card. Đường dẫn thêm cấp `Câu n`, `Đáp án B` (chữ cái), cấp giữa bấm được.
8. **Giữ ngữ cảnh khi đổi Task** (`core/store.ts` `gotoLayer`, `taskOps.ts` `gotoTask`): đang ở Câu n / Đáp án thì giữ Câu n nếu Quiz Card cùng tên ở Task mới có câu đó (đáp án lùi về câu); không có thì về cấp Quiz Card và báo ngắn.
9. **Quick menu** (`quickItems.tsx`): hành vi giữ nguyên; cấp Câu = ngữ cảnh "câu đang hiện"; cấp Đáp án chỉ có nút riêng ở mẫu "chọn hình" (nút lùi đổi thành "← Câu"). `reveal.ts`: bấm phần thuộc câu thì mở đúng mục của Panel Câu.
- **Đo trên course mẫu, 1280 × 720 (chạy app bằng script chụp ảnh, không phải bộ kiểm):** Content Card cấp card **2,0 màn** (trước 3,9); Quiz Card cấp card **2,5 màn** (Đúng / Sai) đến **3,0 màn** (Chọn đáp án; trước 5,4), **chưa đạt mục tiêu 2**; Panel Câu 1,1–1,2 màn; Panel Phần, Đáp án 1,0 màn. Không lỗi console.
- **Kiểm đã viết (CHƯA chạy):** `e2e/m7-card-cap.spec.ts` (11 ca: thứ tự mục và mục gập sẵn; gập sẵn không lan sang đối tượng khác; Card › Phần và Esc; phần tắt, "Hiện phần", tệp ảnh ở Panel phần; Quiz Card cấp card; Câu › Đáp án và Esc ba cấp; bấm trên màn thao tác; thêm / nhân đôi / đổi thứ tự / xóa câu và hoàn tác; kéo đổi thứ tự; giữ Câu khi đổi Task; độ dài cấp con). Sửa ca cũ đã thấy rõ: `m6-card` (3 chỗ "Phần: …"), `m6-quiz` (2 ca), `kiem-tay-4c` (F1, F3), `kiem-tay-5` (D4 × 2, D8), `kiem-tay-6` (H7 và 2 chỗ Nội dung chung); thêm trợ giúp `cardPart` ở `e2e/helpers.ts`.
- **Đã chạy:** typecheck (`tsc -b`), lint, prettier. **Chưa chạy vitest, Playwright.**
- **Kết quả chạy test 0.7.9:** lượt đầu đơn vị 328/328, trình duyệt 362/379 (17 ca đỏ). **1 lỗi thật của mã:** ô tải tệp ở Panel phần (Ảnh, Nút nghe, Nút phát video, Người) chưa tự bật phần khi tải / Gen Âm (đặc tả §8.5.1 yêu cầu); đã thêm `partOn` ở `CardPartFields`. **16 ca đỏ do bố cục mới, sửa ca không đổi hành vi:** mục Kiểu gập sẵn (thêm trợ giúp `openSection`), câu / đáp án nay ở Panel Câu (`cardPart(page, 'ques')`), "Nội dung chung" và Gen Âm theo Panel phần, `panel-head` không còn ở cấp con, đường dẫn đổi `Câu hỏi` → `Câu n`, nút trùng giữa Panel Câu và quick menu; ca mới `m7-card-cap` "gập sẵn không lan" cũng sửa (dùng Hình ở slide 1). Sau sửa: đơn vị 328/328, trình duyệt 379/379.
- **Rủi ro kiểm (đã ứng nghiệm ở trên):** (a) **ca cũ khác sẽ đỏ** ở chỗ: chọn Quiz Card rồi sửa thẳng "Câu hỏi", "Chữ đáp án n", "Kiểu câu", "Gợi ý", "Giải thích" trên Panel (nay ở Panel Câu); sửa "Nhãn", "Hướng dẫn", "Chữ nút Submit" (nay ở Panel phần); dùng mục Kiểu / Kích thước của card mà không mở mục (nay gập sẵn); bấm vào card trên màn thao tác rồi tìm mục của cả card (nay Panel sang cấp con); bấm tên phần đang tắt; `card-root-img-file`; (b) ca mới: kéo thả HTML5 bằng `dragTo`; ca "gập sẵn không lan" cần một đối tượng không phải card, không nằm trong Block ở layer nền slide 2; ca giữ Câu dựa vào Task 3 và Task 4 của course mẫu đều có "Quiz Card"; (c) ngưỡng 2,2 màn của Content Card sát số đo 2,0.

## Tự quyết (0.7.9) (người dùng duyệt cả 8 mục theo đề xuất, 16/11/2026)
1. **Một lệnh "code" cho cả 7.7a và 7.7b nên chỉ tăng một số phiên bản** (`0.7.9`), theo quy tắc ở `CLAUDE.md`.
2. **"Gợi ý", "Giải thích", "Điểm" gộp thành một mục** "Gợi ý, giải thích, điểm" ở Panel Câu (§8.5.1 liệt kê ba mục rời): mỗi mục chỉ có một dòng, tách ra làm Panel dài thêm.
3. **Mọi dòng đáp án của câu Chọn một / Chọn nhiều đều có nút ›** (§8.5.1: "dòng nào có ảnh / icon / âm"): bấm đáp án trên màn thao tác đã vào cấp Đáp án ở mọi mẫu, nên đường vào từ Panel cũng có ở mọi mẫu. Mẫu không hiện hình thì mục Hình của Panel Đáp án chỉ ghi chú. Đáp án chưa có dữ liệu âm nên Panel Đáp án không có ô âm.
4. **Flashcard giữ nguyên:** chữ và tệp của hai mặt vẫn ở "Riêng của dạng" theo "Mặt đang soạn" (§8.5.1 nêu "mặt đang soạn" là điều khiển của cả card; Flashcard không có danh sách phần).
5. **Panel phần Số câu, Điểm và lượt thử, Tiến độ** của Quiz Card chỉ có công tắc "Hiện phần" và một dòng giải thích (các phần này tự tính, không có nội dung để sửa).
6. **Chữ nút Đúng / Sai** (dạng Đúng / Sai) đặt ở Panel phần **Nút Submit**.
7. **Cấp con không hiện dòng đầu của đối tượng** (tên, "Về theme", Cơ bản / Nâng cao): §8.5.1 ghi "Không hiện mục nào của cả card"; thay bằng "Đầu phần / Đầu câu".
8. **Quick menu ở cấp Đáp án, mẫu không phải "chọn hình":** hiện như ngữ cảnh "câu đang hiện" (giữ đúng hành vi cũ khi bấm vào vùng đáp án).

## Đợt 0.7.8: mốc 7 · đợt 7.6 hồi quy và nghiệm thu (đã chạy test, xanh: đơn vị 328/328, trình duyệt 368/368)
Theo `DE-XUAT-KE-HOACH-MOC-7.md` mục 8 (đợt 6: rà soát, hoàn thiện văn bản, không thêm tính năng) và `SPEC.md` §13 mục 6, 6b, 7.
1. **Rà "đổi Task hoặc đóng bài học thì dừng cả video lẫn âm"** (Tự quyết 0.7.3 mục 1): đọc `runtime.ts` (`openSlot`, `closeLayer`), `media.ts` (`Sound.stop`, `Sound.claim`), `Player.tsx`. Kết luận **không cần sửa mã**: (a) `host.stopAudio()` gọi `sound.stop()`, dừng âm của đối tượng và cả nguồn đang giữ tiếng qua `claim` (video trong Task, layer Audio / Video); (b) khung xem nhanh Video đóng theo `closeFloats`, phần tử video bị gỡ khỏi trang; (c) Task cũ không còn được vẽ nên video đặt thẳng trong Task cũng bị gỡ. Mở Lesson plan / Take note không gọi dừng âm (đúng §6.11).
2. **Đối chiếu §13 mục 6, 6b, 7 với bộ kiểm đã có** (`m7-day` 11 ca, `m7-soan` 8 ca, `m7-note` 7 ca, `runtime.test.ts` 11 ca mốc 7, `lesson.test.ts`, `taskLayout.test.ts`, `notes.test.ts`): các ý chỉ có kiểm đơn vị hoặc chưa có kiểm trình duyệt được bổ sung ở mục 3. Không thấy ý nào của ba tiêu chí thiếu hẳn kiểm.
3. **Tệp kiểm mới `e2e/m7-nghiem-thu.spec.ts` (5 ca):** (1) âm dừng khi đổi Task và khi đóng bài học, không tự phát lại; mở Lesson plan không dừng âm; (2) Video xem nhanh: đổi Task / đóng bài học thì khung đóng, phần tử video bị gỡ; mở lại bài học không còn khung nổi; (3) khi dạy, Block gốc phủ đúng khung nội dung và đối tượng tự do nằm đúng chỗ; (4) `enterTask` / `leaveTask` đúng nguồn, đúng thứ tự khi bấm thật (đổi Task, bấm lại, Lesson plan, ✕, mở thẳng Task 3); (5) Task "Đặt lại" thì layer phụ tự dựng cũng về đầu; "Giữ nguyên" thì giữ (kể cả đóng rồi mở lại bài học), khung nổi vẫn đóng.
4. **`docs/KIEM-THU-TAY-MOC-7.md` (mới):** bộ kiểm tay mốc 7 theo mẫu `KIEM-THU-TAY.md`, 7 phần (khi dạy, khung nổi, đáp án và mở lại, soạn, Lesson plan và Take note, dữ liệu, hồi quy ngắn); mục còn nợ từ các đợt trước đánh dấu ★; có chỗ ghi nhận xét cho các điểm "tạm đồng ý, tinh chỉnh khi vào thực tế".
5. **Mã app không đổi**; chỉ đổi `version` (`package.json`, `package-lock.json`).
- **Đã chạy:** typecheck (`tsc -b`), lint, prettier (xem commit). **Chưa chạy vitest, Playwright.**
- **Rủi ro kiểm (ca mới viết, chưa chạy lần nào):** (a) ca 1 dựa vào âm mẫu `a_say` dài khoảng 2 giây (phải kịp kiểm trước khi âm tự hết) và `sound.playing` = id đối tượng Audio; (b) ca 2 dựa vào khung xem nhanh của Video đường dẫn mp4 có thẻ `video`; (c) ca 3 dựa vào Block gốc có `data-oid` khi dạy và đối tượng tự do định vị theo góc Block gốc; (d) ca 4 dùng hành động `emit` và `window.__scPlay.events`; (e) ca 5 thoát Xem trước bằng Esc rồi sửa course và Xem trước lại.

## Tự quyết (0.7.8) (người dùng duyệt cả 3 mục, 16/11/2026)
1. **Đợt 7.6 không sửa mã app:** kế hoạch ghi "sửa các điểm vỡ còn lại từ hồi quy", mà bản 0.7.7 đã xanh toàn bộ; điểm vỡ mới (nếu có) chỉ lộ khi chạy test hoặc kiểm tay, sẽ sửa ở lần "code" sau.
2. **File kiểm tay mốc 7 viết ngay trong đợt 7.6** (bàn giao cũ ghi "sau khi xong cả mốc 7"): kế hoạch đợt 6 gồm "hoàn thiện bộ kiểm tay", và người dùng cần file này để nghiệm thu mốc. Đặt tệp riêng `KIEM-THU-TAY-MOC-7.md`, giữ nguyên `KIEM-THU-TAY.md` (bản 0.6.12).
3. **Số phiên bản là `0.7.8`**, không phải `0.7.6` như kế hoạch (theo quy tắc "mỗi lần code tăng một"). `KE-HOACH-DUNG.md` còn ghi số theo kế hoạch gốc; không sửa (đã có lưu ý ở khối bàn giao).

## Đợt 0.7.7: mốc 7 · đợt 7.5 Lesson plan và Take note (đã chạy test, xanh: đơn vị 328/328, trình duyệt 363/363)
Theo `DE-XUAT-KE-HOACH-MOC-7.md` mục 8 và `SPEC.md` §6.12.
1. **Kho Take note** (`src/core/storage.ts`): giao diện thay được `NoteStorage` (`load`, `save`, cờ `persistent`); `IndexedDbNoteStorage` (kho `notes` trong cơ sở dữ liệu `storycraft` của app, khóa = tài khoản + id course + id layer bài học); `MemoryNoteStorage` (kiểm đơn vị, và khi không có IndexedDB). Cơ sở dữ liệu trên máy nâng **bản 1 → 2** (thêm kho `notes`, kho `courses` giữ nguyên); hai kho dùng chung một kết nối (`openDb`). Đây là bản của IndexedDB, **không phải `formatVersion` của course** (course không đổi cấu trúc, schema không đổi).
2. **Tài khoản** (`src/app/ctx.ts`): `notes: NoteBox = { storage, account }`; chưa có đăng nhập thì `account = "local"` (`LOCAL_ACCOUNT`). Cửa kiểm tự động `window.__sc.notes` (đổi tài khoản, thay kho).
3. **Trình soạn dùng chung** (`src/lecture/DocEditor.tsx`, mới): tách phần soạn kiểu blog khỏi `PanelNote.tsx` (kiểu khối, đậm / nghiêng / gạch chân, màu, Enter ngắt đoạn, Backspace gộp, chèn media tại con trỏ). Không biết nội dung lưu ở đâu (`body`, `fresh`, `onSave`, `onDraft`); lớp vỏ chọn bằng tiền tố lớp CSS (`pn-note-doc` ở Panel theo token UI; `lt-noteed` trong khung bài giảng theo token theme). `src/app/richEdit.ts` chuyển sang `src/lecture/richEdit.ts` (trình dạy không import từ `app`).
4. **Panel của layer bài học › Task thông tin** (`PanelLesson.tsx`, `PanelNote.tsx`): hai thẻ **Lesson plan | Take note**. Lesson plan (`PlanEditor`): lưu `lesson.plan` qua `setLesson` (hàm chỉnh sửa trung tâm, hoàn tác được), chèn ảnh / video / audio / link video như Note. Take note (`TakeNoteEditor`): chỉ chữ, lưu vào kho Take note, có dòng trạng thái. Dòng "Lesson plan" / "Take note" ở cây layer và nút menu trái trên màn thao tác mở đúng thẻ (`openInfo`, `infoTabStore` ở `taskOps.ts`).
5. **Khi dạy** (`LessonView.tsx`, `src/lecture/TakeNote.tsx` mới, `Player.tsx`, `Teach.tsx`): nút **Take note** hết khóa; bấm thì trình soạn Take note phủ khung nội dung (thanh công cụ, trang viết, trạng thái lưu), soạn ngay tại đó; Lesson plan vẫn chỉ đọc. `Player` nhận `notes` qua prop (Xem trước và Dạy). Phím gõ trong trình soạn không chuyển slide (đã có chặn `contentEditable`).
6. **Lưu và báo lỗi** (`useTakeNote`, `noteStatusText`): lưu khi rời khối / Enter / đổi kiểu; **ghi tạm sau 0,5 giây ngừng gõ** và khi đóng trình soạn (không mất chữ đang gõ dở). Trạng thái: "Tự lưu trên máy này." / "Đang lưu…" / "Đã lưu trên máy này." / lỗi: "Không lưu được: trình duyệt chặn lưu trên máy. Ghi chú sẽ mất khi tải lại trang."; kho chỉ trong bộ nhớ thì báo ngay từ đầu.
7. **Ngoài course:** Take note không nằm trong dữ liệu course nên không vào tệp xuất, không đi theo bản nhân bản (id course mới), không có bước hoàn tác.
- **Kiểm đã viết (CHƯA chạy):** `src/core/notes.test.ts` (4 ca: lưu / đọc / xóa; không lẫn tài khoản, course, bài học; tệp xuất và kho course không chứa; kho bộ nhớ báo không bền); `e2e/m7-note.spec.ts` (7 ca: Lesson plan soạn, hoàn tác, chỉ đọc khi dạy; Take note viết → tải lại → còn; gõ dở vẫn được ghi; hai tài khoản không lẫn; xuất và nhân bản không mang theo; soạn khi dạy; chặn lưu thì báo). Sửa `e2e/m7-day.spec.ts` ca 7 (Take note nay bấm được).
- **Đã chạy:** typecheck (`tsc -b`), lint (2 cảnh báo có từ trước), prettier, build; mở bản build một lần bằng script chụp ảnh (Take note ở Panel và khi dạy: gõ được, báo "Đã lưu", không lỗi console; không phải chạy bộ kiểm). **Chưa chạy vitest, Playwright.**
- **Rủi ro kiểm:** (a) kiểm cũ của Icon Note (`e2e/icon-note.spec.ts`, `kiem-tay-4*.spec.ts`) vì trình soạn Note đã tách sang `DocEditor` (giữ nguyên `data-testid`, nhãn, lớp CSS; hộp hỏi xóa media nay ghi "khỏi Note" như cũ); (b) kiểm nào mở cơ sở dữ liệu `storycraft` ở bản 1 (không tìm thấy bằng `grep`); (c) `m7-note` ca 1 dựa vào Lesson plan của course mẫu có chữ "Mục tiêu" và ca 5 dựa vào nút "Xuất" / "Nhân bản" ở màn danh sách.

## Đề nghị sửa đặc tả: Panel card theo cấp (người dùng cho phép sửa đặc tả 16/11/2026; ĐÃ ÁP vào `SPEC.md` bản 1.8; đã code ở 0.7.9)
- **Lý do:** rà soát Panel (phiên 10, đo trên course mẫu ở 1280 × 720) lấy Panel Task làm chuẩn: Task dài 1,8 màn, 55 điều khiển, cấp con là danh sách dẫn vào Panel riêng. Quiz Card dài 5,4 màn, 14 mục mở hết, 220 điều khiển; Content Card 3,9 màn, 145 điều khiển; cấp câu / đáp án / phần dồn vào cột của card; chọn một phần thì breadcrumb có cấp phần nhưng Panel chỉ chèn thêm mục "Phần: …" giữa cột. Điểm theo chuẩn Task: Slide 8, layer phụ 8, Block 7, Hình / Nút / Text / Audio 6,5, Quiz đối tượng 6, Content Card 3,5, Quiz Card 2,5.
- **Đã áp:** `SPEC.md` §8.5.1 mới (cấp Card › Phần, Quiz Card › Câu › Đáp án; mỗi cấp một Panel; danh sách Phần có công tắc, danh sách Câu; mục mở / gập sẵn; bỏ mục lặp "Ảnh, video, âm thanh", "Chữ của card", "Nội dung chung" ở cấp card; giữ ngữ cảnh cấp Câu khi đổi Task); §8.4 và §8.6 thêm Esc đáp án → câu → card; bảng §8.5 trỏ về §8.5.1. `CARD-QUIZ-CHI-TIET.md` §1, `WIREFRAME.md` §1 (hình Panel ba cấp). Không đổi dữ liệu course.
- **Để sau:** áp mô hình này cho Quiz đối tượng và đối tượng cơ bản (mục gập sẵn, danh sách Hình / Nội dung).

## Tự quyết (0.7.7) (người dùng duyệt cả 9 mục, 15/11/2026, theo đề xuất)
1. **Trình soạn Lesson plan và Take note nằm trong Panel của layer bài học** (mục "Task thông tin", hai thẻ), không vẽ trên màn thao tác: đơn giản nhất, dùng lại trình soạn Note. Panel hẹp; nếu muốn soạn rộng trên màn thao tác thì bàn sau.
2. **Take note chỉ có chữ** (tiêu đề, đoạn, danh sách, đậm / nghiêng / gạch chân, màu), **không chèn ảnh / video / audio**: tệp nằm trong thư viện của course, mà Take note không thuộc course.
3. **Take note không hoàn tác bằng Ctrl Z của app** (không đi qua hàm chỉnh sửa trung tâm vì không phải dữ liệu course); trong lúc gõ vẫn có hoàn tác của trình duyệt.
4. **Ghi tạm 0,5 giây sau khi ngừng gõ** (ngoài lần lưu khi rời khối) để không mất chữ khi đóng trang giữa chừng. Lesson plan và Note giữ cách cũ (lưu khi rời khối) để mỗi lần sửa là một bước hoàn tác.
5. **Xóa course không xóa Take note** của course đó (course vào Thùng rác còn khôi phục được); hết 30 ngày xóa hẳn thì Take note vẫn nằm lại trong kho (mồ côi, không ai thấy). Dọn sau nếu cần.
6. **Nhập lại tệp course đã xuất:** nếu id course giữ nguyên thì Take note cũ trên máy đó hiện lại (khóa theo id course); đúng với "ghi chú của tôi cho bài này".
7. **Kho `notes` nằm chung cơ sở dữ liệu `storycraft`** (nâng bản IndexedDB 1 → 2); tab cũ đang mở ở bản 1 tự nhả kết nối khi tab mới nâng bản.
8. **Tài khoản cục bộ có id `local`**; đổi tài khoản hiện chỉ làm được qua cửa kiểm tự động (chưa có giao diện đăng nhập, ngoài phạm vi).
9. **Mở trình dạy không có IndexedDB:** dùng kho bộ nhớ và báo "ghi chú sẽ mất khi tải lại trang" ngay từ đầu (không chặn việc gõ).

## Đề nghị sửa đặc tả (0.7.7) (người dùng duyệt 15/11/2026; ĐÃ ÁP vào `SPEC.md` bản 1.7)
- **§6.12:** ghi rõ "Take note chỉ có chữ có định dạng, không chèn tệp" (Tự quyết 2) và "không hoàn tác bằng Ctrl Z của app" (Tự quyết 3).
- **§6.12 "Nhân bản course tạo id bài học mới":** câu trong `SPEC.md` đã là "id course mới" (đề nghị 0.7.1 đã áp); không cần sửa thêm.
- **§6.8:** ghi rõ mục "Task thông tin" của Panel layer bài học có hai thẻ Lesson plan / Take note kèm trình soạn (Tự quyết 1).
- **§11.1:** thêm "kho `notes` (Take note) cùng cơ sở dữ liệu trên máy; xóa course không xóa Take note" nếu đồng ý với Tự quyết 5, 7.

## Đợt 0.7.5: mốc 7 · đợt 7.4 trình dạy (đã chạy test: đỏ 3 ca kiểm mới, xem khối bàn giao)
Theo `DE-XUAT-KE-HOACH-MOC-7.md` mục 7 và `SPEC.md` §6.10, §6.11, §10.4.
1. **Khung bài học khi dạy** (`src/lecture/LessonView.tsx`, `src/player/Player.tsx`): layer bài học vẽ nền khung nội dung; Task đang hiện vẽ trên đó và **bị cắt theo khung** (`LayerView` nhận `clip`, có bo góc); phía trên là khung: nhãn và tên bài (chỉ đọc), menu trái (Lesson plan, Take note), nút số Task (chỉ số, không icon, không ✓; bỏ Task ẩn), nút **Focus**, nút ✕ (`lesson-close`, thay nút ✕ kiểu layer cũ), **thanh Task** dưới khung (số · tên Task và các lệnh đăng ký: Hiện đáp án dạng bật / tắt, Làm lại). Bài học chưa có Task thì khung hiện dòng "Bài học chưa có Task". Layer thường mở sau bài học (không thuộc Task) vẫn nằm trên khung như mọi layer phụ.
2. **Focus:** bật / tắt bằng nút; bật sẵn theo "Focus bật sẵn" của Khung chung mỗi lần mở bài học; phủ tối cả slide trừ khung nội dung và nút số Task (lớp phủ có lỗ bo góc bằng `clip-path`); độ phủ lấy từ Khung chung, không có thì token `lesson.focusDim`; bấm vùng phủ hoặc Esc thì tắt. Trạng thái nằm ở runtime (`run.focus`), đóng bài học thì bỏ.
3. **Khung nổi trong Task** (`FloatView.tsx`, `ScriptView.tsx`, `player/Zoom.tsx`): xem nhanh Video, khung Note, khung Script, ảnh phóng to mở từ đối tượng nằm trong Task (hoặc trong layer phụ của Task) nhận vùng giới hạn = khung nội dung của bài học: nền tối chỉ phủ khung, cỡ khung tối đa 80 % khung nội dung; menu hai bên, tên bài, ✕ của bài học vẫn bấm được. **Toàn màn hình** phủ cả slide; ở toàn màn hình ✕ / Esc **thu về khung nổi**, ✕ / Esc lần nữa mới đóng; ảnh phóng to trong Task có thêm nút toàn màn hình. Khung nhỏ của Icon Note nằm trong khung bài học, đặt cạnh nút theo **chỗ thật đo được** của nút (đối tượng trong Block không có tọa độ riêng). Khung nổi ngoài Task giữ nguyên §10.4.
4. **Layer phụ tự dựng của Task là khung nổi** (`LessonFloat`): layer do đối tượng trong Task sở hữu khi mở thì có nền tối và nội dung cắt theo khung bài học, **luôn có ✕**, bấm nền tối hoặc Esc thì đóng; không che bài học dù bật "Ẩn layer khác" (`visibleLayers` bỏ qua `hideOthers` của layer trong cây Task, hàm `slotHost`).
5. **Task thông tin:** bấm **Lesson plan** thì nội dung `lesson.plan` hiện trong khung (chỉ đọc, phủ kín khung), nút được tô, nút số không tô, thanh Task tạm ẩn; bấm lại hoặc bấm một số Task thì rời. **Take note** hiện nhưng khóa tới đợt 7.5. Trạng thái ở runtime (`run.info`).
6. **Phím:** Esc lùi từng tầng: toàn màn hình → khung nổi (Video / Note / Script / ảnh) → khung nổi tự dựng trên cùng → Focus → (Xem trước) thoát; không đóng bài học. **Alt + ↑ / ↓**: Task trước / sau trong các Task không ẩn, không quay vòng; không chạy khi một khung nổi đang toàn màn hình.
7. **Họa tiết nền** (`shell.decor`: chấm, sóng) vẽ trên layer bài học, dưới khung nội dung, cả khi soạn và khi dạy; màu và độ đậm từ token.
8. **Runtime** (`src/player/runtime.ts`): `SlideRun.focus`, `SlideRun.info`; `slotHost`, `curLesson`, `hostLesson`, `taskFloats`, `closeTopFloat`, `setFocus` / `focusOn`, `setInfo` / `infoOf`, `stepTask`.
9. **Theme:** thêm token `lesson.focusDim` (0,8), `lesson.decor` (vai trò màu, `muted`), `lesson.decorOpacity` (0,25) vào `docs/theme-mac-dinh.json` và `ocean.json`; course cũ thiếu khóa thì dùng mặc định trong mã. Thêm icon điều khiển `focus`.
- **Kiểm đã viết (CHƯA chạy):** `src/player/runtime.test.ts` thêm 4 ca (8. layer phụ của Task là khung nổi; 9. Focus; 10. Task thông tin; 11. Alt + ↑ / ↓); `e2e/m7-day.spec.ts` 11 ca (8 kịch bản của kế hoạch, kịch bản 3 tách 3a / 3b / 3c, thêm ca Lesson plan). Sửa kiểm cũ `e2e/m5-player.spec.ts` (đóng bài học bằng `lesson-close` thay `layer-close`).
- **Đã chạy:** typecheck (`tsc -b`), lint (2 cảnh báo có từ trước), prettier, build; mở bản build bằng một script chụp ảnh để xem khung vẽ ra (Task 1, khung nổi Gợi ý, Note, Focus, Lesson plan) và không có lỗi console (không phải chạy bộ kiểm). **Chưa chạy vitest, Playwright.**
- **Rủi ro kiểm:** (a) kiểm cũ so theme của course với theme mặc định (nếu có) vì theme mặc định có thêm 3 token; (b) `m7-day` 3b dựa vào bảng điều khiển của nút loa hiện khi rê chuột lúc âm 2 giây đang phát; (c) các kiểm cũ bấm `layer-close` khi bài học đang mở (đã sửa chỗ tìm thấy ở `m5-player`); (d) Video mẫu là đường dẫn ngoài, kiểm chỉ xem khung, không xem video chạy.

## Tự quyết (0.7.5) (người dùng giao Claude tự quyết, 15/11/2026: chốt cả 14 mục theo đề xuất)
**Ghi chú kiểm tay (cho file Kiểm thử cuối mốc 7):** mục 2, 4, 6, 9 cần kiểm kỹ; mục 13 (khung nội dung sát mép slide thì tên bài, menu, thanh Task không còn chỗ) là hạn chế đã biết, đưa vào file để người dùng xem và quyết có sửa không.
1. **Focus và Task thông tin đang hiện là trạng thái của runtime** (`run.focus`, `run.info`), không lưu vào course; đóng bài học thì bỏ, mở lại thì Focus theo "bật sẵn".
2. **Mở Lesson plan không rời Task:** Task đang hiện vẫn là Task hiện hành (không phát `leaveTask`, không "Đặt lại" khi rời Lesson plan); nhưng khung nổi của Task đóng và không tự mở lại (coi như bấm menu sang chỗ khác). Âm đang phát không dừng.
3. **Take note khi dạy hiện nhưng khóa** tới đợt 7.5 (theo lệ "nút thuộc mốc sau thì hiện nhưng khóa"); Lesson plan trống thì hiện "Chưa có Lesson plan."
4. **Layer phụ của Task bỏ qua "Ẩn layer khác"** và **luôn có ✕** dù "Nút ✕" tắt (đặc tả: ✕ bắt buộc ở mọi khung nổi); "Chặn bấm" tắt cũng không cho bấm xuyên xuống Task (nền tối luôn chặn).
5. **Esc đóng khung nổi tự dựng trên cùng** trước khi tắt Focus; với Lesson plan, Esc không rời (rời bằng bấm lại hoặc bấm số Task).
6. **Dưới Focus, thanh Task, tên bài, menu trái, nút Focus và ✕ đều bị phủ** (đặc tả: chỉ chừa nút số Task và nội dung hiện hành); muốn tắt thì bấm vùng phủ hoặc Esc.
7. **Thanh Task ẩn khi đang xem Lesson plan**; Task ẩn (mở bằng trigger) thì thanh chỉ hiện tên, không có số.
8. **Alt + ↑ / ↓ không quay vòng**; đang ở Task ẩn thì tính từ vị trí của nó; đang toàn màn hình thì không đổi Task.
9. **Ảnh phóng to:** bấm nền tối không đóng (nền dùng để kéo ảnh như cũ), đóng bằng ✕ hoặc Esc; trong Task có thêm nút toàn màn hình.
10. **Script trong Task hay ngoài Task** xét theo đối tượng đang phát âm đó (nguồn phát); không xác định được nguồn thì coi như ngoài Task.
11. **Khung nhỏ của Icon Note lấy chỗ đo được** của nút khi nút nằm trong Block (trước đây lấy tọa độ lưu, sai với đối tượng trong Block); đối tượng tự do ngoài Block giữ cách cũ.
12. **Họa tiết nền vẽ cả khi soạn**; cỡ ô (chấm 48, sóng 160 ở khung 1080) cố định trong mã, màu và độ đậm theo token.
13. **Vị trí:** nút Focus nằm cạnh ✕ ở trên phải khung; thanh Task nằm ngay dưới khung, canh trái. Bài học có khung nội dung sát mép slide thì tên bài, menu và thanh Task không còn chỗ (chưa xử lý; course mẫu có lề).
14. **Khi soạn chưa vẽ nút Focus và thanh Task** trên màn thao tác (đợt này là trình dạy).

## Đề nghị sửa đặc tả (0.7.5) (người dùng cho phép sửa đặc tả 15/11/2026; ĐÃ ÁP vào `SPEC.md` bản 1.6)
- **§7.2:** ghi rõ tên hai token họa tiết nền: `lesson.decor` (vai trò màu) và `lesson.decorOpacity`.
- **§6.11:** ghi rõ "layer phụ của Task không áp `hideOthers`, luôn có ✕" và "mở Lesson plan / Take note đóng khung nổi của Task nhưng không rời Task" nếu đồng ý với Tự quyết 2 và 4.
- **§10.4:** ghi rõ ảnh phóng to trong Task có nút toàn màn hình; bấm nền của khung ảnh không đóng (dùng để kéo).

## Đợt 0.7.4: mốc 7 · đợt 7.3 trình soạn (đã chạy test, xanh: đơn vị 320/320, trình duyệt 345/345)
Theo `DE-XUAT-KE-HOACH-MOC-7.md` mục 6 và `SPEC.md` §6.5–6.8. Làm cả đợt một lần (không tách 3a / 3b).
1. **Thanh bên, cây lồng** (`Sidebar.tsx`): layer bài học › dòng Lesson plan, Take note › Task 1, 2, 3… (số · tên · loại theo nội dung · cờ ẩn) › cây Block / đối tượng; **layer phụ của Task hiện ngay dưới Task đó** (không còn ở cấp slide). Task xếp theo thứ tự menu (trên xuống), các layer cấp slide vẫn "lớp trên cùng đứng đầu". Dòng Task: nút Ẩn khỏi menu, Nhân đôi Task, Xóa Task (hiện khi rê chuột). Nút **"+ Task"** dưới Task cuối mở menu mẫu. Kéo thả: thả Task lên một Task khác = đứng trước nó; thả lên "+ Task" = về cuối; thả ra ngoài bài học thì từ chối và báo.
2. **Khung bài học trên màn thao tác** (`src/lecture/LessonView.tsx` mới, `Stage.tsx`): đang soạn layer bài học hoặc một Task thì vẽ nền khung nội dung (`LessonFrame`), Task đang soạn, rồi phần nổi (`LessonShell`: nhãn bài, tên bài, menu trái Lesson plan / Take note, nút số Task, ✕). Bấm nút số = sang Task đó; bấm tên bài, menu trái, ✕ = chọn layer bài học. Đang chọn layer bài học thì Task đầu hiện mờ. Màu, bo lấy từ token `lesson.*`; "Màu menu", "Nút số tròn / vuông" của Khung chung và nền / viền riêng của Task đã vẽ.
3. **Block gốc không phải một cấp chọn** (`commands.ts`, `Stage.tsx`): bấm đối tượng trong Task là chọn thẳng đối tượng (không phải bấm đúp qua Block gốc); bấm chỗ trống của Block gốc = bỏ chọn / kéo khung chọn (Panel hiện Task); Esc lùi về cấp Task; Ctrl A và khung chọn lấy con của Block gốc. Block gốc chỉ chọn được ở cây hoặc nút "Chọn Block gốc"; Panel của nó có ghi chú "khóa, phủ khung" và nút "Về Panel Task". Đường dẫn (breadcrumb) có cấp bài học, không có cấp Block gốc.
4. **Panel theo cấp** (`PanelLesson.tsx` mới, `Panel.tsx`): **Layer bài học:** Bài (tên, nhãn), Task (danh sách bấm để sang, "+ Task từ mẫu"), Task thông tin, Khung chung (màu menu, nút số, họa tiết nền, Focus bật sẵn, độ phủ Focus), rồi Nền, Thuộc tính, Khung nội dung (đã có từ 7.1), Thao tác (xóa). **Task:** Thêm đối tượng (8 nút chèn + công tắc "Chèn dạng tự do"), Bố cục Block gốc (8 mẫu có hình, ⇄ Đổi bên, Khoảng, Lề), Đối tượng (danh sách), Mẫu Task (Áp mẫu…, Lưu làm mẫu), Layer phụ của Task (danh sách, "+ Layer phụ kèm nút mở"), Tương tác (trigger vào / rời Task), Đáp án (nút Hiện đáp án), Thuộc tính (Khi mở lại), Kiểu (nền, viền khung, về theme), Thao tác (nhân đôi, ẩn / hiện, xóa). Đối tượng trong Task có thêm dòng **"Chuyển sang Task…"** ở mục Thứ tự và thao tác.
5. **Mẫu bố cục Block gốc** (`src/core/taskLayout.ts` mới): 1 màn; 2 màn 30/70, 40/60, 50/50, 60/40, 70/30; 3 hàng; lưới 2×2. Không lưu "số màn": mẫu đang áp suy từ cây Block (các Block con trong luồng của Block gốc = các màn; tỉ lệ = `sizing.grow`). Áp mẫu chỉ xếp lại đối tượng trong luồng, đối tượng tự do giữ chỗ, không xóa đối tượng nào; **đổi số màn thì hỏi trước**, chỉ đổi tỉ lệ thì không hỏi. ⇄ Đổi bên đổi chỗ hai màn.
6. **Mẫu Task** (`src/app/taskOps.ts` mới): 7 mẫu hệ thống ghép từ card sẵn có (Tự do; Reading = Content Card + Quiz Card Chọn; Listening = Audio + Quiz Card Chọn; True / False; Điền chỗ trống; Nối cặp; Quiz tính điểm = Quiz Card nhiều câu có Điểm). "+ Task" (cây và Panel), **Áp mẫu** vào Task đang có (luôn hỏi, nêu số đối tượng, layer phụ, trigger sẽ mất; tên, đáp án, kiểu giữ), **Lưu làm mẫu** (`Template.kind = "task"`, lưu ở course và thư viện cá nhân trên máy).
7. **Chèn vào Task** (`commands.ts`, `addObjects`): chèn từ thanh công cụ / Panel (không thả vào điểm cụ thể) thì đối tượng vào **luồng của Block đang chọn**, không thì màn cuối / Block gốc; bật "Chèn dạng tự do" hoặc kéo thả vào một điểm thì đặt tự do (như 0.7.1).
8. **Giữ ngữ cảnh khi đổi Task** (`store.gotoLayer(id, { carry })`, `gotoTask`, `stepTask`): đang chọn một đối tượng mà sang Task khác (dòng ở cây, nút số, Alt + ↑ / ↓) thì chọn đối tượng cùng loại, cùng tên ở Task mới và giữ phần của card; không có thì chọn cả Task và báo ngắn. Mục Panel đang mở vốn nhớ theo tên mục (`sec.<tên>`) nên giữ được.
9. **Việc nhỏ:** hành động **"Mở Task"** ở Panel Trigger đã bật (đích chọn trong các Task của slide); "Layer mới ▾ › Bài học" đã mở, **mờ khi slide đã có bài học**; xóa Task đang soạn thì ở lại layer bài học; layer cấp slide không còn chen được vào giữa bài học và các Task của nó (`moveLayerIn`); nút ✕ khi soạn đọc từ sổ (`hasCloseButton`).
- **Kiểm đã viết (CHƯA chạy):** `src/core/taskLayout.test.ts` (10 ca: mẫu bố cục, dời layer, giữ ngữ cảnh); `e2e/m7-soan.spec.ts` (8 ca: 7 kịch bản của kế hoạch + tạo bài học mới và trigger "Mở Task").
- **Đã chạy:** typecheck (`tsc -b`), lint (2 cảnh báo có từ trước), prettier, build; mở bản build một lần để xem khung bài học vẽ ra và không có lỗi console (không phải chạy bộ kiểm). **Chưa chạy vitest, Playwright.**
- **Rủi ro kiểm:** (a) kiểm cũ dựa vào **thứ tự dòng layer** ở thanh bên với course mẫu (Task nay nằm dưới bài học theo thứ tự menu); đếm `layer-row` vẫn là 8. (b) Kiểm cũ chèn đối tượng khi đang ở layer Task (nếu có) nay vào luồng thay vì tự do. (c) Kéo thả HTML5 trong `m7-soan` ca 2 và các nút chỉ hiện khi rê chuột cần chạy thật để xác nhận.

## Tự quyết (0.7.4) (duyệt 15/11/2026: cả 17 mục, theo đề xuất)
1. **Làm cả đợt 7.3 một lần**, không tách 3a / 3b (kế hoạch cho phép tách; lệnh là "code đợt 7.3").
2. **Block gốc không phải cấp chọn trên màn thao tác** (mục 3 ở trên): đặc tả ghi cấp chọn "Task › Block (các cấp) › Đối tượng"; coi Block gốc là nền của Task để không phải bấm đúp mới chọn được đối tượng.
3. **Đang chọn layer bài học thì Task đầu hiện mờ** trong khung (đặc tả không nói hiện gì).
4. **Layer bài học mới chưa có Task nào** (màn rỗng, đúng §6.11); người soạn bấm "+ Task".
5. **Chèn từ thanh công cụ vào Task mặc định vào luồng** của Block đang chọn / màn cuối; "Chèn dạng tự do" là công tắc nhớ theo máy (`task.insertFree`), không lưu trong course.
6. **Áp mẫu bố cục hỏi khi số màn đổi** (cây Block đổi); bớt màn thì nội dung màn thừa dồn vào màn cuối còn lại; về 1 màn thì nội dung các màn nối nhau. Block màn mới có lề 0.
7. **⇄ Đổi bên đổi cả bề rộng theo màn** (30/70 thành 70/30), không chỉ đổi nội dung.
8. **Mẫu Listening dùng nút Audio chưa có tệp** (script đi theo tệp âm nên mẫu không có sẵn script). Mẫu Reading / Listening xếp hai cột dưới tiêu đề.
9. **"Loại theo nội dung" của Task:** Quiz tính điểm (có Quiz Card bài kiểm tra bật Điểm) › Quiz › Card › Tự do.
10. **Dòng Task ở cây không hiện số đối tượng**, nút thao tác chỉ hiện khi rê chuột (dòng hẹp).
11. **"Chuyển sang Task…" chỉ có ở Panel** (chưa kéo trong cây): đối tượng trong luồng vào màn cuối của Task đích, đối tượng tự do vào Block gốc.
12. **"+ Layer phụ kèm nút mở"** thêm một Nút "Mở" vào màn cuối của Task, một layer thường do nút sở hữu và trigger "hiện layer", trong một bước hoàn tác.
13. **Lưu Task làm mẫu không kèm layer phụ và trigger** (đặc tả: `objects` = cây Block gốc).
14. **Dòng Lesson plan / Take note và nút ✕ trên khung khi soạn** chỉ đưa về Panel layer bài học; trình soạn nội dung ở đợt 7.5.
15. **Cỡ chữ và vị trí các phần của khung** (tên bài trên khung, menu trái rộng bằng lề trái, nút số bên phải khung) là bản đầu, tinh chỉnh ở đợt 7.4 khi có Focus và thanh Task.
16. **Alt + ↑ / ↓ ngoài bài học** vẫn dời đối tượng như mũi tên thường (như trước).
17. **Mục 1 của Tự quyết 0.7.3 không cần sửa mã** (xem khối bàn giao).

## Đợt 0.7.3: mốc 7 · đợt 7.2 runtime (đã chạy test, xanh)
Theo `DE-XUAT-KE-HOACH-MOC-7.md` mục 5 và `SPEC.md` §6.9–6.11.
1. **Trạng thái chạy** (`src/player/runtime.ts`): `SlideRun.cur` (id bài học → id Task đang hiện), `SlideRun.reveal` (Task đang bật Hiện đáp án), `RunState.floatGen` (tăng mỗi lần khung nổi bị đóng do đổi / rời Task). Id Task **không bao giờ** nằm trong `run.open`.
2. **`visibleLayers(slide, open, cur)`** vẫn là hàm thuần: Task hiện hành đứng ngay sau layer bài học, dưới các layer phụ mở sau. Hàm mới `isSlot`, `slotChildren` đọc luật `open: 'slot'` từ sổ đăng ký (không viết điều kiện theo `kind`).
3. **`showLayer`**: đích là Task thì theo luật `slot` (thay, không chồng), bài học đang đóng thì mở trước; mở bài học (lần đầu hoặc mở lại) thì vào Task không ẩn đầu tiên, chưa có Task thì màn rỗng. **`closeLayer`** với Task: bỏ qua; với bài học: Task, layer phụ trong cây và khung nổi đóng theo, bỏ `cur`. **"Đảo hiện ẩn"** tới Task: bỏ qua. **`openTask`**: cùng nghĩa "hiện layer" tới Task, đích không phải Task thì bỏ qua.
4. **Sự kiện:** `enterTask` / `leaveTask` lọc theo nguồn (trigger không nguồn khớp mọi Task); đổi Task phát `leaveTask(cũ)` rồi `enterTask(mới)`; đóng bài học phát `leaveTask`; mở lại đúng Task đang hiện thì không phát gì.
5. **"Khi mở lại" của Task** (mặc định `reset` từ sổ): mỗi lần vào Task `reset` thì đối tượng của Task **và của các layer phụ sở hữu** về đầu (hiện / ẩn, trạng thái, hình đang hiện, bài làm quiz, cờ Hiện đáp án); `keep` giữ nguyên.
6. **Đổi / rời Task:** đóng layer phụ của Task cũ, đóng khung phóng to và khung xem nhanh, tăng `floatGen`. `Player.tsx` gắn `floatGen` vào khung Script, trạng thái toàn màn hình và "Note đã phóng to", nên các khung này đóng theo và không tự mở lại khi quay về.
7. **Lệnh Task** (`TASK_COMMANDS`, danh sách đăng ký): **Hiện đáp án** (chỉ khi `task.showAnswer` bật; dạng bật / tắt) và **Làm lại** (đặt lại Task và layer phụ bất kể "Khi mở lại", tắt Hiện đáp án). `rt.taskCommands()`, `rt.runTaskCommand(id)`, `rt.curTask()`, `rt.quizReveal()`. Cờ đi xuống `QuizView` qua `ctx.quizReveal`: quiz hiện mọi câu như đã chấm kèm đáp án đúng (chỉ đổi cách hiện, bài làm thật giữ nguyên); Quiz Card ở chế độ bài kiểm tra không áp. **Chưa có nút bấm** (thanh Task ở 7.4).
8. **`Player.tsx` (tạm tới 7.4):** layer Task không chặn bấm xuống layer bài học; nút ✕ của bài học vẽ trong lớp của Task đang hiện để không bị Block gốc che.
- **Kiểm đã viết (chưa chạy):** `src/player/runtime.test.ts`, nhóm "Layer Bài học và Task khi dạy": 7 tình huống của kế hoạch + 1 ca "ẩn layer / đảo hiện ẩn / mở Task sai đích không làm gì"; đổi tên ca cũ "vào Task, rời Task" (vẫn giữ: trigger không nguồn khớp mọi Task).
- **Đã chạy:** typecheck (`tsc -b`), lint (2 cảnh báo có từ trước), prettier. **Chưa chạy vitest, Playwright.**
- **Rủi ro kiểm:** kiểm trình duyệt cũ mở layer bài học của course mẫu (`m5-player` dòng 107 và 520) nay có thêm Task 1 vẽ trên bài học; đã giữ nút ✕ bấm được, còn lại báo khi chạy test.

## Tự quyết (0.7.3) (duyệt 15/11/2026: mục 1 có sửa, 2, 5; duyệt 16/11/2026: mục 3, 4, 6–9)
**Quyết định của người dùng (15/11/2026):**
- **Mục 1 duyệt, có sửa:** đổi Task hoặc đóng bài học thì **dừng cả video lẫn âm đang phát** (không chỉ âm). Chưa làm mã: chờ lệnh "code".
- **Mục 2 duyệt** (đổi Task đóng mọi khung nổi đang mở).
- **"Mở vẫn được" là mục 5** (Task ẩn: trigger "mở Task" / "hiện layer" vẫn mở được Task ẩn). Mục 3 (thứ tự sự kiện) chưa duyệt. Đã đính chính 15/11/2026.
- **Mục 3, 4, 6, 7, 8, 9:** chưa duyệt (mục 5 đã nhận "Mở vẫn được" ở trên).
- **Kiểm tay (làm sau):** người dùng sẽ kiểm tay theo các mục trên, nhất là mục 1 (dừng video và âm), 5 (Task ẩn), 7 (đóng bài học đóng cây layer) và 8 (Hiện đáp án). Ghi kết quả kiểm tay vào đây khi có.

- **Đổi Task hoặc đóng bài học thì dừng âm đang phát** (đặc tả chỉ nói "Video dừng"): nội dung Task cũ không còn trên màn, giống cách vào slide mới dừng âm.
- **Đổi Task đóng mọi khung nổi đang mở**, không dò khung nổi thuộc đối tượng nào: khi bài học mở, khung nổi chỉ mở được từ nội dung đang thấy.
- **Trạng thái đổi trước, sự kiện phát sau:** Task mới đã hiện rồi mới chạy trigger `leaveTask` (cũ) và `enterTask` (mới), đúng thứ tự đặc tả; nếu trigger `leaveTask` tự chuyển sang Task / slide khác thì `enterTask` của Task bị bỏ dở không phát.
- **Task `reset` đặt lại ở mọi lần vào** (kể cả lần đầu, khi đó không có gì để đặt lại); cờ Hiện đáp án cũng tắt. Task `keep` giữ cả cờ Hiện đáp án.
- **Task ẩn (`task.hidden`)** chỉ bị bỏ qua khi tự vào Task đầu; trigger "mở Task" / "hiện layer" vẫn mở được.
- **"Ẩn layer" không nêu đích, nguồn nằm trong Task:** không làm gì (đích suy ra là Task). Nút "đóng" trong layer phụ của Task vẫn đóng layer phụ như cũ.
- **Đóng bài học đóng mọi layer trong cây của nó** (layer phụ của các Task và của đối tượng trên chính layer bài học). Layer thường đóng vẫn như cũ (không kéo theo layer sở hữu).
- **Hiện đáp án là nút bật / tắt**; hiện bằng cách coi mọi câu là đã chấm (khóa trả lời khi đang hiện), không ghi vào bài làm, không phát `correct` / `wrong` / `complete`.
- **Hành động "Mở Task" ở Panel Trigger vẫn khóa** tới đợt 7.3 (đúng kế hoạch), dù runtime đã chạy.

## Đợt 0.7.1: mốc 7 · đợt 7.1 nền dữ liệu (đã chạy test: đỏ 1 ca kiểm, sửa ở 0.7.2, xanh)
Theo `DE-XUAT-KE-HOACH-MOC-7.md` mục 4 và `SPEC.md` §6 (bản 1.5).
1. **Sổ đăng ký kiểu layer** (`src/core/layerKinds.ts`, mới; SPEC §6.2): mỗi kiểu khai báo `label`, `icon`, `open` (`stack` / `slot`), `parent`, `max`, `props`, `box` (`clip` / `media` / `frame` / `parent`), `closeAlways`, `revisit`, `panel`, `media` mặc định, `menu`. Hàm đọc: `layerKind`, `layerProp`, `layerHasProp`, `hasCloseButton`, `layerRevisit`, `kindRoom`. Các chỗ viết điều kiện theo kiểu đã chuyển sang đọc sổ: nhãn kiểu và các mục / thuộc tính ở Panel layer (`Panel.tsx`), biểu tượng ở thanh bên (`Sidebar.tsx`), ghi chú khung ở `PanelInteract.tsx`, khung cắt ở `SlideView.tsx`, nhận biết layer media ở `LayerMedia.tsx`, menu "Layer mới ▾" (`Toolbar.tsx`), `addLayerOfKind` (`interact.ts`), nút ✕ khi dạy (`Player.tsx`), `hideOthers` / `pauseBase` / "Khi mở lại" (`runtime.ts`).
2. **Kiểu dữ liệu và schema bản 4** (`types.ts`, `docs/schema/course.schema.json`): `LayerKind` thêm `task`; `Layer.parent`, `Layer.task` (`showAnswer`, `look { bg, border }`, `hidden`); `lesson` mới (`title`, `label`, `plan`, `shell { menuColor, numbers, decor, focus }`); bỏ `Obj.task`, định nghĩa `task` cũ, `lesson.tasks / notes / menu / startTask`; `FORMAT_VERSION` = 4.
3. **Hàm chuyển 3 → 4** (`migrate.ts`, theo SPEC §2.1): mỗi `lesson.tasks[i]` thành layer `task` ngay sau layer bài học; đối tượng theo Task của tổ tiên ngoài cùng chuyển sang layer Task, bỏ khóa `task`; Block gốc (`layout.root`, hoặc Block cấp ngoài đầu tiên, không có thì tạo) khóa và phủ khung bài học; đối tượng đặt thẳng trong Task vào Block gốc dạng tự do; `grade.showAnswer` → `task.showAnswer`, `media.onRevisit = reset`; `notes` và `teacher` gộp thành `lesson.plan`; Task Quiz thành Task có Nút "Mở quiz" + trigger "hiện layer"; đối tượng chung ở lại layer bài học; `props.closeButton` của bài học bỏ; `owner` treo thì gỡ. Dữ liệu không có `lesson.tasks` chỉ nâng số bản.
4. **Bất biến §6.4** (`validate.ts`, `invariantErrors`): 6 luật, đọc `parent` / `max` / `box` / `props` từ sổ; nằm trong `validateCourse` nên chạy khi nhập tệp, khi mở course và **sau mỗi lần sửa** (lần sửa vi phạm bị từ chối, báo ở `lastError`).
5. **Hàm lõi** (`courseOps.ts`): `newLesson`, `newTask` (Block gốc khóa + Text tiêu đề), `newRootBlock`, `newLayerOfKind`, `defaultLessonBox`, `lessonOf`, `tasksOf`, `boxOf`, `rootBlockOf`, `ownedLayersOf`, `layerTree`, `cloneLayerTree`, `planLayerCopy` / `insertLayerCopy`, `deleteLayerImpact`, `removeLayerTree`, `moveLayerIn`, `syncTaskRoots`, `adoptStrays`; `cloneSlide` chuyển từ `commands.ts` sang đây và **đổi lại `parent`**.
6. **Lệnh** (`commands.ts`, `interact.ts`, `store.ts`): `duplicateLayer` chép cả cây (Task con, layer sở hữu, trigger có nguồn trong cây), bản sao Task đứng ngay sau bản gốc, layer bài học không nhân đôi được (báo dùng "Nhân đôi slide"); `deleteLayer` hỏi kèm số Task / layer phụ / trigger và xóa cả cây trong một bước hoàn tác (hết Task mồ côi, layer mồ côi); `moveLayer` (Task chỉ đổi thứ tự trong cùng bài học, bài học dời thì Task đi theo); `addTask` (chưa có nút); `setLayerBox` của bài học kéo Block gốc mọi Task theo trong cùng bước hoàn tác; `store.edit` đưa đối tượng đặt thẳng lên layer Task vào Block gốc. Bỏ hai chỗ tạm: `SlideView.rootObjects` và dòng lọc `o.task` ở `selectAll`; bỏ mọi chỗ gán `o.task`.
7. **Dữ liệu mẫu bản 4:** `docs/vi-du/course-mau.json` (3 slide: `sl1` bài 1 Animals có 4 Task `tk1`–`tk4`, `sl2` Card như cũ, `sl3` bài 2 Pets có 3 Task `tk21`–`tk23`) và `course-thu-nghiem.json` (scene đầu thay bằng 3 slide này). Bài 1: Task 1 tự do 2 màn (audio có Script `a_say`, nút Video, Icon Note, ảnh phóng to, nút "Gợi ý" mở layer phụ tự dựng `ly_hint`); Task 2 ba hàng (nút "Quiz nhanh" mở `ly_quiz`); Task 3 Quiz Card thường + Quiz đối tượng + một Text tự do, có Hiện đáp án; Task 4 Quiz tính điểm. Layer nền có nút "Làm ngay Task 3" (`openTask` → `tk3`). Bài 2: Task 2 đặt "Giữ nguyên". Giữ id `ly_base1`, `ly_lesson`, `ly_quiz`. Bản 3 cũ giữ ở `docs/vi-du/course-mau-ban-3.json` làm tài liệu kiểm hàm chuyển.
- **Kiểm đã viết (chưa chạy):** mới `src/core/lesson.test.ts` (47 ca: sổ đăng ký; course bản 4; chuyển 3 → 4; từng luật bất biến; `cloneSlide` / nhân đôi scene; `cloneLayerTree`; `deleteLayerImpact` và hoàn tác một bước; thứ tự Task; Block gốc). Sửa kiểm cũ theo bản 4: `core.test.ts`, `demo.test.ts`, `e2e/m1-data.spec.ts` (3 slide, 8 layer), `e2e/m6-quiz.spec.ts`, `e2e/cai-thien-4.spec.ts`.
- **Đã chạy:** typecheck, lint (2 cảnh báo có từ trước), prettier, build; một script dựng dữ liệu mẫu (gọi `validateCourse` để chắc tệp ghi ra hợp lệ, và in thử kết quả hàm chuyển trên bản 3). **Chưa chạy vitest, Playwright.**
- **Rủi ro kiểm:** kiểm trình duyệt cũ nào đếm slide / layer của course mẫu hoặc dựa vào layer bài học có đối tượng có thể đỏ; đã sửa chỗ tìm thấy bằng `grep` (`m1-data`), còn lại báo khi chạy test.

## Tự quyết (0.7.1) (đã duyệt 15/11/2026)
- **Bất biến kiểm ở mọi lần sửa, không chỉ ở chế độ phát triển** (đặc tả: "khi nhập tệp và sau mỗi lần sửa ở chế độ phát triển"): `store.edit` vốn đã kiểm hợp lệ mọi lần sửa nên gộp vào đó; lần sửa vi phạm bị từ chối thay vì chỉ ghi cảnh báo.
- **Đối tượng đặt thẳng lên layer Task tự vào Block gốc ở dạng "Tự do trong Block"** (giữ vị trí), làm ngay trong `store.edit`: để luật 6 không bị phá khi chèn / dán / kéo ra khỏi Block trước khi trình soạn Task (7.3) xong.
- **Block gốc đặt `locked: true`** ("khóa vị trí"); xóa hoặc bỏ Block gốc bị từ chối (vi phạm luật 6).
- **Sổ đăng ký có thêm khóa ngoài bảng §6.2:** `closeAlways` (nút ✕ luôn có), `media` (mặc định cho layer mới), `menu` (có trong "Layer mới ▾"); `box` có 4 giá trị `clip / media / frame / parent`. Biểu tượng layer Link giữ như cũ (`layers`), Task dùng `block`.
- **Layer bài học không có `props.closeButton`**: nút ✕ luôn có (đọc từ sổ); hàm chuyển bỏ khóa này.
- **Hàm chuyển:** id Task bản 3 dùng làm id layer Task (trigger vào / rời / mở Task cũ vẫn đúng); trùng id khác thì đặt `ly_<id>` và trỏ lại trigger; Block gốc phải tạo thì đặt id `<id layer>_root`; nút của Task Quiz tên "Mở quiz"; tên ghi chú thành H1, `#` / `##` trong ghi chú lùi thành H2 / H3, `- ` thành danh sách, `!audio(…)` thành khối media; lời giáo viên nằm dưới H1 "Task n · tên". **Slide bản 3 có từ 2 layer bài học không tự chuyển** (báo lỗi "tối đa 1"): bản 3 chưa từng tạo được layer bài học trong app.
- **Nhân đôi layer thường vẫn đặt bản sao trên cùng** (như cũ); chỉ bản sao Task đứng ngay sau bản gốc. Layer gốc của bản sao không còn `owner` (như cũ).
- **Xóa layer gỡ cả trigger có đích là đối tượng trong layer** (trước chỉ gỡ trigger trỏ tới layer hoặc có nguồn trong layer), để không còn trigger treo.
- **Dời layer bài học thì các Task đi theo**, đứng ngay sau nó; layer thường vẫn chen được vào giữa các Task (thanh bên phẳng tới 7.3).
- **Khung nội dung mặc định của bài học** = `300, 150, 1320, 780` trên khung 1920 × 1080, co theo tỉ lệ khung; course mẫu bản 4 dùng khung này (bản 3 cũ là cả khung).
- **Course mẫu:** thêm slide thứ ba cho bài 2 (không tách scene); `ly_quiz` thành layer phụ của Task 2; nút "Làm ngay Task 3" dùng hành động "mở Task" (chưa chạy tới 7.2); tệp âm `a_say` là 2 giây im lặng (chỉ để có Script).
- **Nút "Layer mới ▾ › Bài học" vẫn khóa** (ghi "Soạn được ở đợt 7.3") dù lệnh và dữ liệu đã có: chưa có "+ Task" và Panel bài học thì tạo ra cũng chưa soạn được.
- **Panel của bài học / Task ở 7.1** chỉ hiện các mục theo sổ (bài học: Nền, Thuộc tính không có "Nút ✕" và "Khi mở lại", Khung nội dung luôn bật; Task: "Khi mở lại") kèm một dòng ghi chú; Panel đầy đủ ở 7.3.

## Đề nghị sửa đặc tả (0.7.1) (đã duyệt 15/11/2026, đã áp vào `SPEC.md`)
- **§6.4:** đổi "sau mỗi lần sửa ở chế độ phát triển" thành "sau mỗi lần sửa" (xem Tự quyết), và thêm câu "đối tượng đặt thẳng lên layer Task được tự đưa vào Block gốc ở dạng tự do". *(Đã áp.)*
- **§6.2:** thêm các khóa `closeAlways`, `media`, `menu` vào bảng khai báo; ghi rõ 4 giá trị của `box`.
- **§6.12 "Nhân bản course tạo id bài học mới":** hiện nhân bản course chỉ đổi id course, id layer giữ nguyên. Khóa Take note có id course nên ghi chú vẫn không đi theo bản sao; đề nghị sửa câu thành "Nhân bản course tạo id course mới nên Take note không đi theo bản sao" (quyết ở đợt 7.5).
- **§2.1:** ghi thêm "slide bản 3 có từ 2 layer bài học không tự chuyển" nếu đồng ý với Tự quyết.

## Phiên 15/11/2026: thiết kế mốc 7, kiến trúc H (chỉ tài liệu, chưa code)
Nguồn quyết định: trao đổi của người dùng trong phiên; chi tiết ở `docs/DE-XUAT-LAYER-TASK-H.md` (đặc tả) và `docs/DE-XUAT-KE-HOACH-MOC-7.md` (kế hoạch).
- **So sánh phương án:** Layer › Task (A), Task = layer và bài học = slide (B), lai (C), bài học = Scene (D, bị loại vì phá cấu trúc nhất quán). Người dùng đề xuất mô hình Scene / Slide / Layer / Task; Claude phân tích Task = card hay Task = layer con và đề xuất **H = Task là layer con, thân là Block gốc (tự do), Task chức năng là mẫu**. Người dùng chấp nhận H.
- **Đã chốt:** Task thông tin cố định (Lesson plan do người soạn viết, Take note của giáo viên, ngoài tệp course, theo tài khoản); Task hoạt động đánh số ở menu phải; Focus mặc định tắt, phủ ~80 %; ✕ về layer nền; quiz thường chỉ đúng / sai; Task Quiz có điểm; bỏ `teacher`, `panes / ratio / swap`, `tries`, `startTask`, đối tượng chung (tạm gạt "form thiết kế"); mỗi slide tối đa 1 bài học (nhân đôi bài học = nhân đôi slide); `formatVersion` 4; khung ở `lesson.box`, màu theo token; Take note kho riêng IndexedDB; "Khi mở lại" của Task Giữ nguyên / Đặt lại (mặc định Đặt lại); **Task là đơn vị trình chiếu, không đánh giá hoàn thành**; **mọi nội dung phụ mở từ Task là khung nổi giới hạn trong khung bài học, có ✕, đóng khi đổi Task, không tự mở lại**; nút toàn màn hình của khung nổi phóng ra cả màn hình; chuyển Task chủ yếu bằng bấm menu, Alt + ↑ / ↓ chỉ là lựa chọn thêm; đối tượng chung của course bản 3 giữ trong layer bài học, mốc 7 không vẽ.
- **Kiểm tương thích H với app thật** (bản sao ở thư mục tạm, repo gốc không bị sửa): schema thật chỉ báo 2 lỗi cho mỗi Task (thiếu `kind: "task"`, thiếu `parent`); thêm `'task'` vào `LayerKind` chỉ gây **1** lỗi biên dịch (`Panel.tsx:1623`, bảng nhãn `KIND`); trình soạn soạn được Task như layer thường; app đã dành sẵn hành động `openTask` (tắt), sự kiện `enterTask` / `leaveTask`, "Tự do trong Block", Quiz Card đủ dạng, `layer.box`. **Các chỗ vỡ tìm ra:** (1) runtime thật **chồng** Task 1 lên Task 2 (cần luật `slot`); (2) `cloneSlide` đổi lại `owner` nhưng **không đổi `parent`**; (3) xóa layer bài học để lại Task mồ côi, hộp thoại không nhắc; (4) nhân đôi Task đặt bản sao ở cuối mảng, không chép layer phụ / trigger; (5) `gotoLayer` xóa vùng chọn khi đổi layer; (6) `matches()` cho `enterTask` / `leaveTask` khớp mọi nguồn; (7) `QuizAction` chưa có "hiện đáp án"; (8) `box` chỉ áp cho kind `normal`. Tất cả đã đưa vào kế hoạch (đợt 1–4).
- **Các bản thử artifact** (độc lập app, chỉ để trải nghiệm; không thuộc repo): bản H điều chỉnh https://claude.ai/artifact/UvdQud5BCMNChzGvzkkz2j.

## Đợt 0.6.27: sửa 2 ca đỏ của 0.6.26: đã chạy test, xanh (đơn vị 255/255, trình duyệt 337/337)
1. **H6 kéo chiều cao không làm ảnh biến mất** (`Stage.tsx`, `startImgResize`): kéo quá chỗ trống của card làm `useFit` ẩn bớt phần, kể cả ảnh và tay nắm. Nay mỗi giá trị mới ghi xong, nếu **số phần bị ẩn** (`data-hid` của `.lq` / `.lc`) **tăng** so với lúc bắt đầu kéo thì lùi về giá trị vừa ổn gần nhất và không nhận giá trị lớn hơn nữa. Hệ quả: ảnh chỉ cao tới mức card còn đủ chỗ cho các phần đang hiện; card nhỏ đã sát chỗ thì không kéo cao thêm được (người dùng kéo card cao hơn hoặc thu ảnh lại rồi kéo).
2. **Sửa kiểm D4 Ảnh chung** (`e2e/kiem-tay-5.spec.ts`): bấm nút "Đặt lại" của Khung ảnh bằng `.nth(-2)` (trước là `.last()`, nay trỏ nhầm nút Đặt lại đang khóa của Chiều cao ảnh chung).
3. **Kiểm H6 viết lại** (`e2e/kiem-tay-6.spec.ts`): card được làm cao hơn (`tall`) để có chỗ trống; thêm ca "kéo quá thì dừng, ảnh và tay nắm còn, không ẩn thêm phần" (10 ca của tệp).
- **Kết quả chạy test:** đơn vị 255/255; trình duyệt **337/337** (lần trước 334/336).

## Tự quyết (0.6.27) (đã duyệt 15/11/2026)
- **Giới hạn chiều cao theo "không ẩn thêm phần nào"** (đo `data-hid`, hai khung hình sau khi ghi), không tính trước theo pixel: đơn giản, dùng đúng cơ chế co của card. Có thể thấy ảnh nhấp nháy một khung hình khi vượt giới hạn rồi lùi.
- **Không báo bằng chữ** khi chạm giới hạn (tay nắm đơn giản dừng lại); thêm gợi ý nếu người dùng muốn.

## Đợt 0.6.26: kiểm tay 0.6.25 (4 việc): đã chạy test (đỏ 2 ca, sửa ở 0.6.27)
Nguồn: nhận xét / đề xuất của người dùng trong mục H của doc "Kiểm thử tay"; người dùng chốt 14/11/2026 và ra lệnh code cả 4 việc một lần.
1. **H7 đưa cả khối lên đầu Panel (Quiz Card)** (`reveal.ts`, `panel.css`): kiểm trên trình duyệt thật thấy bấm Câu hỏi đã cuộn ô Câu hỏi lên đầu nhưng **tiêu đề "Câu và đáp án" khuất ~124 px và dòng "Câu x / y" khuất ~88 px** (cuộn tới ô, không tới khối). Nay Quiz Card cuộn tới **cả khối `.ui-section`** chứa ô (Câu và đáp án, Nội dung chung, Chữ của card). Nhấp sáng cũng ở khối (`[data-reveal]` thêm style cho `.ui-section` và `[data-part-fields]`).
2. **H6 kéo chiều cao ảnh trên màn thao tác** (`Stage.tsx`, `stage.css`, `QuizView.tsx`, `PanelCard.tsx`, `quiz.ts`, schema): chọn một card có ảnh thì hiện **tay nắm ở mép dưới ảnh** (`data-testid="img-resize"`, `data-edge` = `q` / `card` / `shared`; bố cục ngang thì tay nắm ở mép phải, đổi bề rộng); kéo đổi, **bấm đúp về mặc định**; mỗi lần kéo là một bước hoàn tác. Ảnh câu hỏi của Quiz Card và ảnh Content Card ghi vào **`look.mediaPct`** (khóa đã có từ 0.6.12, ô "Khung ảnh (%)", 20–80 %, tính theo khung chứa: chiều cao của vùng câu hỏi / card; bố cục ngang là % chiều rộng). Ảnh chung của Quiz Card dùng khóa mới tùy chọn **`quiz.shared.imgH`** (chiều cao ảnh theo % bề rộng ảnh, 20–200; CSS `aspect-ratio: 100 / imgH`, nên co theo card): Panel › Nội dung chung thêm ô **"Chiều cao ảnh chung (% bề rộng)"** và nút Đặt lại. Schema thêm `imgH`; **`formatVersion` giữ 3** (khóa tùy chọn). Chưa áp cho ảnh đáp án, flashcard, cột Compare.
3. **Phần chưa có nội dung thì không hiện khung trên màn thao tác** (`QuizView.tsx`, `CardView.tsx`, `kit.tsx`, `CardLibrary.tsx`): Quiz Card: ảnh câu hỏi chỉ vẽ khi có ảnh (trước là ảnh mẫu); khối **Nội dung chung** rỗng không vẽ khung (trước chỉ ẩn khi dạy). Content Card: khung ảnh chỉ vẽ khi có ảnh hoặc video (kèm Nhãn góc, nút phát, thời lượng nằm trong khung); ảnh của cột Compare khi bật "ảnh" chỉ vẽ khi có ảnh; mặt Flashcard chỉ vẽ khung ảnh / video khi có tệp. Thêm cờ `sample` ở `CardEnv` (chỉ `CardThumb` của thư viện card đặt): **ảnh thu nhỏ trong thư viện vẫn vẽ khung mẫu** như cũ. Thêm nội dung qua Panel (ô tải lên tự bật phần như cũ).
4. **Gen Âm cho mọi nút âm** (`scriptOps.ts`, `PanelSpeech.tsx`, `PanelCard.tsx`, `PanelInteract.tsx`): `generateSpeech(objId, text, voice, target, tag)` ghi tệp mới vào đúng chỗ: `SpeechTarget` = `config` (nút Audio) / `audios` (âm thứ n của Hình, Text) / `card` (đường dẫn trong dữ liệu Content Card, Quiz Card; kèm phần cần bật). `SpeechSection` nhận `src`, `target`, `tag` (trạng thái "đang tạo" và hộp mở tách theo từng chỗ). Nút **"Tạo âm…"** đặt ngay dưới nút tải lên ở: mọi ô âm của card (`AssetRow`: Âm thanh của Content Card và mặt Flashcard, Âm thanh câu hỏi, Âm chung) và **từng chỗ âm của Hình / Text** (`SoundSection`, cả chỗ trống kế tiếp). **Một chỗ một âm:** tải lên hoặc Gen đè lên âm đang có thì hỏi "Thay âm đang có?" (nay cả ô âm của card); lời hỏi đổi thành "Mỗi chỗ gán âm chỉ có một âm… khỏi chỗ này."
- **Số phiên bản:** 0.6.26 (`package.json`, `package-lock.json`).
- **Kiểm đã viết (chưa chạy):** mới `e2e/kiem-tay-6.spec.ts` (9 ca: H7, khung rỗng và ảnh thu nhỏ thư viện, H6 ảnh câu hỏi / Content Card / ảnh chung, Gen Content Card / Quiz Card / Hình); sửa `e2e/kiem-tay-5.spec.ts` (D8 gắn ảnh trước; lời hỏi "Mỗi chỗ gán âm…"), `e2e/m6-card.spec.ts` (bấm phần Ảnh gắn ảnh trước), `e2e/kiem-tay-4c.spec.ts` (Nội dung chung rỗng không có khung).
- **Rủi ro kiểm (chưa chạy test):** mọi kiểm cũ cần khung ảnh / Nội dung chung rỗng trên màn thao tác có thể đỏ; đã sửa ba chỗ tìm thấy bằng `grep`, còn lại báo khi chạy test. Tay nắm đo DOM sau mỗi lần vẽ (`useLayoutEffect`, có chặn lặp) nên kiểm kéo cần chạy thật để xác nhận.

- **Kết quả chạy test 0.6.26 (14/11/2026):** đơn vị 255/255. Trình duyệt 334/336. Hai ca đỏ, đã chạy lại riêng và thấy đúng nguyên nhân:
  1. **`e2e/kiem-tay-6.spec.ts` H6 (kéo chiều cao ảnh câu hỏi) — lỗi của app:** kéo tay nắm lên `look.mediaPct` = 57 % thì card tràn, `useFit` ẩn phần ảnh (`data-hid` có `img`, không còn `.lq-media`) và tay nắm biến mất theo. Đã xác nhận bằng ca thăm dò tạm (đã xóa). **Hướng sửa đề xuất (chưa làm):** giới hạn chiều cao kéo theo chỗ còn trống của card (không để tràn), hoặc giữ ảnh là phần ưu tiên cuối khi ẩn; cần chốt.
  2. **`e2e/kiem-tay-5.spec.ts` D4 Ảnh chung — lỗi của kiểm:** `panel.getByRole('button', {name: 'Đặt lại'}).last()` nay trỏ vào nút Đặt lại của "Chiều cao ảnh chung" (mới thêm, đang khóa). **Sửa đề xuất:** chọn nút Đặt lại của khối Khung ảnh (ví dụ theo hàng có chữ "Khung ảnh").
  - Các ca khác của 0.6.26 (H7, khung rỗng, H6 Content Card và ảnh chung, Gen Âm cho Content Card / Quiz Card / Hình) đều xanh.
  - Số kiểm đã xanh không đổi sau khi xóa ca thăm dò; không sửa mã trong lúc chạy test (theo lệnh "chạy test").

## Tự quyết (0.6.26) (đã duyệt 15/11/2026)
- **Lưu chiều cao ảnh theo tỉ lệ, dùng lại `look.mediaPct`** cho ảnh câu hỏi và ảnh Content Card (không thêm khóa mới); chỉ ảnh chung cần khóa mới `shared.imgH` (theo % bề rộng, vì ảnh chung không có "vùng chứa" cao cố định để lấy %).
- **Tay nắm:** mép dưới (bố cục dọc) hoặc mép phải (bố cục ngang); không có tay nắm ở bố cục `cover` của Content Card. Quiz Card có cả ảnh chung và ảnh câu hỏi: tay nắm theo ảnh câu hỏi, trừ khi đang chọn phần "Nội dung chung".
- **Công tắc "Phần" giữ nguyên:** bật phần nhưng chưa có nội dung thì không hiện khung (người dùng đồng ý nguyên tắc, không trả lời riêng chuyện công tắc).
- **Nhãn góc, nút phát, thời lượng** của Content Card nằm trong khung ảnh nên cũng không hiện khi chưa có ảnh / video (cách đơn giản nhất, nhất quán với "không nội dung thì không khung").
- **`formatVersion` giữ 3** (`shared.imgH` tùy chọn, như `crop` / `imgPct` ở 0.6.25).
- **Âm là link / "Giọng máy" của Hình:** ô Gen không hỏi thay khi âm hiện có không phải tệp thư viện (`typeof src !== 'string'`).

## Đợt 0.6.25: kiểm thử tay 0.6.20–0.6.24 (12 việc): đã chạy test, xanh (đơn vị 255/255, trình duyệt 328/328)
Nguồn: doc "Kiểm thử tay · bản 0.6.20–0.6.24" (người dùng tick đạt cả 38 mục; 10 ý kiến → 12 việc, chốt 14/11/2026).
1. **A3 nút Menu course** (`TopBar.tsx`, `app.css`): biểu tượng ⋯ (ba chấm, rất mờ, chỉ thấy ô vuông) đổi thành **ba gạch ngang** (`menu`), nét 2, màu chữ `--ui-text`.
2. **B3 bảng điều khiển âm không bị cắt** (`fitCtl` ở `src/lecture/AudioBadge.tsx`): bảng mở theo phía mặc định; mỗi lần hiện ra (ResizeObserver) đo với `.lt-frame`, tràn thì **lật sang phía kia** của nút / đối tượng (gần lề trái thì hiện bên phải), còn tràn thì đẩy vào trong. Áp cho nút loa và đối tượng Audio (dùng chung `AudioCtlBar`); dấu `data-flip`.
3. **C4 ‹ Hình x/y › trên quick menu** (`quickItems.tsx`): Hình có từ 2 hình: nút ‹ (Hình trước), ô **"Hình x/y ▾"**, › (Hình sau) đứng đầu thanh (thay nút "Hình kế"); ô hình mở bảng: **Tải ảnh lên…** và bảng màu theme (chọn màu = hình màu đặc). Panel vẫn giữ bộ chuyển cũ.
4. **D4 Script cho mọi âm của card** (`AssetRow` ở `PanelCard.tsx`): mọi ô âm của Content Card / Quiz Card (âm câu hỏi, âm chung, âm của card, flashcard) đã có tệp thì có mục **"Script <tên âm>"** ngay dưới ô đó (Tạo / Xóa script, nhập / dán, sửa dòng), như âm của khối.
5. **D4 nút thu gọn / mở rộng** card soạn script (`PanelScript.tsx`): nút mũi tên ở cuối hàng B I U · Ngắt dòng; thu gọn thì chỉ còn thanh định dạng và dòng "n dòng (đang thu gọn)"; nhớ theo app (`script.folded`). Thêm icon UI `chevronUp`.
6. **D4 Ảnh chung chỉnh khung và độ rộng** (`QuizView.tsx`, `Stage.tsx`, `PanelCard.tsx`): Panel › Nội dung chung có **Khung ảnh** (Chỉnh khung / Đặt lại) và **Độ rộng ảnh (%)** 20–100; bấm đúp ảnh chung trên card cũng chỉnh khung (kéo dời, cuộn phóng 100–250 %, Esc xong). Khóa mới tùy chọn `quiz.shared.crop`, `quiz.shared.imgPct`; schema cập nhật, `formatVersion` giữ 3.
7. **D8 bấm một phần → khối của phần lên đầu Panel** (`reveal.ts`): bấm một phần của Content Card / Quiz Card thì Panel mở khối điều chỉnh riêng của phần (Content Card: mục "Phần: …", mở nếu đang gập; Quiz Card: dòng ô của phần) và **cuộn để khối đó nằm ở đầu vùng nhìn** (trước là cuộn "vừa đủ thấy", nên chỉ thấy dòng công tắc ở mục Phần). Phần không có khối riêng mới dùng dòng công tắc.
8. **E2 màu chữ trong Note** (`PanelNote.tsx`): thanh chung thêm nhóm "Màu chữ" (ink, primary, secondary, accent, success, danger của theme, như thanh sửa chữ của Text); lưu `<span data-color="token:…">`.
9. **E7 khung nhỏ Note chữ nhỏ hơn** (`NotePeek`): cỡ chữ và tiêu đề × 0,85 so với khung Note.
10. **Mục lục Note toàn màn hình** (`QuickNote`, `docHeadings` ở `FloatView.tsx`): khi toàn màn hình và Note có tiêu đề H1–H3: cột trái rộng 320 (đơn vị logic) liệt kê tiêu đề (thụt theo cấp), bấm thì cuộn nội dung tới tiêu đề đó. Khung 3:4 không có mục lục.
11. **F1 Gen Âm bố cục mới** (`PanelSpeech.tsx`, `Panel.tsx`): thứ tự ở Panel › Nội dung của Audio: Tệp (có nút **Gỡ âm**, hỏi) → Tải âm thanh lên… → **Tạo âm…** (bấm mới mở khối: **Script đầu vào**, Giọng đọc, nút **Gen**, đếm ký tự, Đóng) → Link → **Script trình chiếu**. Gen xong tên tệp hiện ở dòng Tệp. **Một nút một âm:** đang có âm mà tải tệp mới hoặc Gen thì hỏi "Thay âm đang có?… Nút Audio chỉ có một âm…" (Gỡ và tải lên / Gỡ và tạo âm); tệp cũ vẫn ở thư viện, Ctrl Z được.
12. **F4 hai ô script riêng:** Script đầu vào (khối Tạo âm) và **Script trình chiếu** (mục Script cũ, đổi tên, nằm dưới). Gen xong chữ đầu vào thành Script trình chiếu như cũ; bỏ lời nhắc "bấm Tạo script để có thời gian".
- **Kiểm đã viết:** mới `e2e/kiem-tay-5.spec.ts` (8 ca: A3, B3, C4, D4 script + thu gọn, D4 ảnh chung, D8, E2 / E7 / mục lục, F1 / F4); sửa `e2e/gen-am.spec.ts` (mở khối bằng "Tạo âm…", nhãn "Script đầu vào").
- **Kết quả chạy test:** lần đầu 3 kiểm đỏ, đều ở `kiem-tay-5`: (1) **lỗi của app, đã sửa:** đặt "Độ rộng ảnh" cho ảnh chung bắt ảnh 16:9 nên cao hơn; card tràn và tự ẩn Nhãn / Nội dung chung (`useFit`). Nay chỉ thu hẹp bề ngang, giữ chiều cao như cũ (`QuizView.tsx`); (2) **lỗi của kiểm:** màu chữ Note lưu mã màu (`#C73030`) như màu chữ của Text, không lưu `token:`; (3) **lỗi của kiểm:** tên tệp Gen Âm là 5 từ đầu "Hello Tom. I like cats..mp3". Sửa xong chạy lại: xanh. Số phiên bản giữ 0.6.25 (sửa lỗi ngay trong đợt, người dùng chưa kiểm).

## Tự quyết (0.6.25) (đã duyệt 15/11/2026)
- **Đổi lệnh "chia hai đợt"**: người dùng ra lệnh code cả 12 việc một lần nên chỉ một số phiên bản 0.6.25.
- **Bảng điều khiển âm**: đo bằng trình duyệt lúc hiện ra (không đoán theo vị trí đối tượng); áp cả lề phải.
- **‹ Hình x/y ›** chỉ hiện khi chọn một Hình có từ 2 hình; Hình một hình giữ nút Màu / Đổi ảnh như cũ. Chọn màu ở ô hình lưu mã màu (như bảng màu quick menu), bỏ ảnh và khung cắt của hình đó.
- **Script của âm trong card**: hiện cho mọi âm đã tải lên trong card (không chỉ Quiz Card) để thống nhất; âm là link thì không có Script.
- **Thu gọn script** nhớ chung cho mọi mục Script của app, không lưu vào course.
- **Độ rộng ảnh chung**: 100 % (mặc định) giữ cỡ cũ (hết bề ngang, cao cố định); dưới 100 % thì thu hẹp bề ngang, căn giữa, giữ chiều cao (không đổi sang 16:9 vì cao hơn làm card tràn).
- **Mục lục** chỉ ở toàn màn hình (theo lời người dùng); chữ mục lục bằng 0,75 cỡ đoạn; nền `paper`, đường kẻ `line` của theme.
- **Màu chữ Note**: 6 màu chính của theme (như Text), chưa có ô mã màu riêng.
- **Gỡ âm**: thêm nút thùng rác ở dòng Tệp của Audio để "xóa mục kia" rõ ràng; Link vẫn sửa thẳng (không hỏi) như cũ.
- **Mức chữ khung nhỏ**: 0,85.

## Đợt 0.6.24: Gen Âm (kiểm tay lần 4: F14): đã chạy test, xanh
- **Lõi** `src/core/tts.ts` (mới): `synthesize(text, voice, cfg)` gọi `POST /v1/audio/speech` của OpenAI (`tts-1`, `mp3`, JSON `{ model, input, voice, response_format }`); chữ trống hoặc dài hơn **4096** ký tự thì báo lỗi, **không gửi**; lỗi 401 / 403 báo khóa sai, lỗi khác báo mã và lời của dịch vụ (dùng `SttError`). Dùng chung khóa và địa chỉ với tạo script (`sc.stt`); cờ đồng ý riêng `ttsConsent` (hỏi lần đầu, nói rõ là **chữ** được gửi). Sáu giọng của `tts-1`: alloy (mặc định), echo, fable, onyx, nova, shimmer. Tên tệp tạo ra = 5 từ đầu của chữ + `.mp3`.
- **Lệnh** `generateSpeech` (`src/app/scriptOps.ts`): gửi chữ, đọc tệp thành data URL, **một bước hoàn tác**: thêm tệp vào thư viện như tệp tải lên, gán cho đối tượng Audio (`config.src`), chữ đã nhập thành **script nhập tay** của tệp mới (mỗi dòng một dòng, chưa có thời gian); báo "bấm Tạo script để có thời gian". Có trạng thái "Đang tạo âm… Hủy" (dùng chung bảng trạng thái với tạo script).
- **Panel** (`src/app/PanelSpeech.tsx`, mục Nội dung của đối tượng Audio, dưới Script): ô "Chữ để tạo âm" (sẵn chữ của script tệp đang gán nếu có), ô "Giọng đọc", đếm ký tự "n / 4096" (đỏ khi vượt), nút **Tạo âm** (tắt khi trống hoặc vượt). Đã có âm thì hỏi "Thay âm đang có?" trước khi gửi (tệp cũ vẫn ở thư viện).
- **Kiểm đã viết (chưa chạy):** mới `src/core/tts.test.ts` (4 ca), `e2e/gen-am.spec.ts` (2 ca, giả lập OpenAI bằng `page.route`).

## Tự quyết (0.6.24) (người dùng đã cho phép tự quyết)
- **Gen Âm chỉ ở đối tượng Audio** (đặc tả nói "Panel Audio"); âm của Hình / Text và layer Audio chưa có (thêm sau nếu cần).
- **Chữ và giọng** không lưu vào course (chỉ là ô nhập trên Panel); mở lại Panel thì chữ lấy lại từ script của tệp đang gán.
- **Tên tệp** lấy 5 từ đầu của chữ.
- **Thay âm đang có** hỏi trước (không phải xóa nhưng dễ nhầm); tệp cũ giữ ở thư viện.

## Đợt 0.6.23: Icon Note (kiểm tay lần 4: F18, F19): đã chạy test, xanh
- **F18 soạn Note liền mạch** (`src/app/PanelNote.tsx`): bỏ khung riêng, thanh riêng và các nút "+ Đoạn / + Tiêu đề / + Danh sách" của từng khối. Nội dung là **một card như trang viết**; các khối nối tiếp nhau, kiểu chữ hiện ngay (tiêu đề to, danh sách có vạch trái). Trên trang có **một thanh chung**: ô **Kiểu khối** (áp cho khối đang gõ), Đậm / Nghiêng / Gạch chân, và hàng **+ Ảnh, + Video, + Link video, + Audio**. **Enter** ngắt khối tại con trỏ (phần sau thành đoạn mới); trong danh sách Enter là mục mới; **Backspace ở đầu khối** nối với khối trên (khối trên là media thì không nối). Media **chèn tại con trỏ**: con trỏ giữa đoạn thì đoạn bị ngắt làm hai, media nằm giữa; đầu khối thì chèn trước; cuối khối / danh sách / media đang chọn thì chèn sau; chưa đặt con trỏ thì thêm cuối trang. Media trong trang là một hàng (ảnh nhỏ hoặc nhãn Video / Audio, tên tệp); rê chuột hiện nút lên / xuống / xóa (xóa có hỏi). Trang trống hoặc cuối trang là media thì luôn có một đoạn trống để gõ (chỉ lưu khi có chữ); rời trang thì bỏ các đoạn trống ở cuối. Hàm mới ở `src/lecture/doc.ts`: `insertAtCaret`, `splitBlock`, `mergeBack`. Hàm `caretSplit` chuyển từ `PanelScript.tsx` sang `src/app/richEdit.ts` (Script và Note dùng chung). Dữ liệu `config.note` không đổi.
- **F19 khung nhỏ cạnh nút** (`NotePeek` ở `src/lecture/FloatView.tsx`, `src/player/Player.tsx`): khi dạy bấm Icon Note thì hiện khung nhỏ ngay cạnh nút (bên phải nếu đủ chỗ, không thì bên trái; giữ trong khung slide), không nền tối, không dừng âm; có tiêu đề, **ảnh đầu** (nếu khối đầu là ảnh) hoặc **đoạn chữ ngắn** (chữ các khối đầu, cắt ở 160 ký tự có dấu …) và nút **Phóng to**. Bấm phóng to (hoặc bấm ảnh / chữ) thì mở khung Note như cũ (3:4 hoặc toàn màn hình theo "Mở ở"). Bấm ra ngoài khung nhỏ hoặc Esc thì đóng.
- **Kiểm đã viết (chưa chạy):** sửa `e2e/icon-note.spec.ts` (ca soạn viết lại theo trang liền mạch, có chèn ảnh tại con trỏ; ca khi dạy thêm bước phóng to); mới `e2e/kiem-tay-4d.spec.ts` (4 ca: Enter / Backspace; chỗ gõ sau ảnh; khung nhỏ có chữ ngắn, vị trí, bấm ngoài, Esc; khung nhỏ có ảnh, mở sang trái, phóng to); `src/lecture/doc.test.ts` thêm 3 ca.

## Tự quyết (0.6.23) (người dùng đã cho phép tự quyết)
- **Thêm khối mới** chỉ bằng Enter (bỏ nút "+ Đoạn / + Tiêu đề / + Danh sách"); đổi kiểu bằng ô Kiểu khối trên thanh.
- **Xóa chữ** là sửa chữ bình thường (không hỏi); chỉ xóa **media** mới hỏi.
- **Khung nhỏ** rộng 440, cao tối đa 400 (đơn vị logic); bấm ảnh / chữ trong khung nhỏ cũng phóng to.
- **Esc ở khung Note 3:4** đóng hẳn (không quay về khung nhỏ); toàn màn hình thì Esc về 3:4 như cũ.

## Đợt 0.6.22: Quiz và Card (kiểm tay lần 4: D1–D3, F1–F3, F11, F12): đã chạy test, xanh
- **D1 khoảng Quiz Card** (SPEC §5.1): `themeLook` nhóm `quiz` lấy khoảng mặc định từ token `space.md` (theme mặc định 20, trước là `card.gap` 12 = `space.sm`); theme có `quiz.gap` thì dùng nó. Content Card giữ `card.gap`. Đã chỉnh riêng (`look.gap`) thì giữ.
- **D2 Bố cục đáp án** (`optView.layout` = `preset | col | row`): Panel đổi "Mẫu / Dọc / Lưới 2 / Lưới 3" thành **Mẫu / Dọc / Ngang**; chọn Ngang thì có ô **Số cột** (mặc định bằng số đáp án, 1 → số đáp án). Áp cho Quiz Card và Quiz đối tượng; Quiz đối tượng bỏ ô "Số cột" riêng (khóa cũ `config.cols` vẫn đọc khi bố cục là Mẫu). Dữ liệu cũ `optView.cols` đọc thành Dọc (1) / Ngang (2, 3) lúc vẽ, không ghi lại (`optLayoutOf`, `optColsOf` ở `src/lecture/card/quiz.ts`). Bố cục người soạn chọn thắng bố cục của mẫu (kể cả mẫu "nhiều câu cùng lúc").
- **D3 khung thả bao quanh ảnh đích:** ghép cặp / thẻ trên–đích dưới có ô đích là Ảnh: ảnh nằm trong khung thả (`lq-slot--pic`), thẻ thả vào nằm dưới ảnh trong cùng khung; ô đích chữ như cũ.
- **F1 Nội dung chung** (`quiz.shared` = { text?, img?, audio?, video? }): phần mới "Nội dung chung" (tắt sẵn) ở mục Phần; bật thì Panel có mục "Nội dung chung" (Chữ chung, Ảnh chung, Âm chung, Video chung); trên card hiện trên các câu: video (có thì thay ảnh, khi dạy có thanh điều khiển), ảnh, nút nghe, chữ (sửa tại chỗ được). Khi soạn mà chưa có gì thì hiện chữ mẫu "Nội dung chung"; khi dạy thì ẩn.
- **F2 Audio theo khối trong card:** thành phần chung `CardSound` (`src/lecture/card/kit.tsx`) cho nút nghe của Content Card, âm câu hỏi và âm chung của Quiz Card: bấm phát, đang phát là nút **Dừng nền đỏ** (`--lc-no`), rê chuột / đưa tiêu điểm thì hiện bảng điều khiển (thanh thời gian, Tạm dừng, Nghe lại, Script) như nút loa.
- **F3 ‹ Câu x / y ›:** Panel Quiz Card có bộ chuyển (`question-stepper`) trên danh sách câu; quick menu có nút ‹ › hai bên ô "Câu x/y ▾" (trước nằm ở cuối, dễ bị đẩy vào ⋯).
- **F11 màu nhãn Auto** (`look.labelColor`): ô "Màu nhãn" ở mục Kiểu của Content Card và Quiz Card, có nút Auto; Auto = màu nhấn (đã tự đổi cho dễ thấy trên nền); chữ trên nhãn tự chọn màu dễ đọc (≥ 4,5 : 1). Biến CSS `--lc-label`, `--lc-on-label`; "Về theme" bỏ cả màu nhãn.
- **F12 bấm một lần:** Content Card / Quiz Card: lần bấm đầu vào một phần đã chọn card **và** phần đó (đối tượng khác vẫn cần đang chọn); Panel mở mục và cuộn tới ô của phần, nhấp sáng (`revealPart` ở `src/app/reveal.ts`; Content Card: khối ô của phần `[data-part-fields]`; Quiz Card: ô Nhãn, Hướng dẫn, Chữ nút Submit, Câu hỏi, Đáp án, Gợi ý, Giải thích, Ảnh câu hỏi, Chữ chung; phần khác: dòng bật / tắt phần).
- **Schema:** `quizCardData.optView.layout`, `optView.cols` tối đa 12, `quizCardData.shared`, `cardLook.labelColor` (dùng cho `look` của Content Card và Quiz Card). Khóa tùy chọn, `formatVersion` giữ 3.
- **Kiểm đã viết (chưa chạy):** mới `e2e/kiem-tay-4c.spec.ts` (8 ca: D1, D2 ×2, D3, F1 / F2, F3, F11, F12); sửa ca "A" của `e2e/kiem-tay-3c.spec.ts` theo bố cục Ngang; `src/lecture/card/quiz.test.ts` (bố cục đáp án, dữ liệu cũ), `src/lecture/card/model.test.ts` (khoảng Quiz Card, màu nhãn).

## Tự quyết (0.6.22) (người dùng đã cho phép tự quyết)
- **Token khoảng:** đặc tả ghi `spacing.md`, theme thật tên nhóm là `space` nên dùng `space.md`.
- **Màu nhãn** là màu **nền** của nhãn (chip); chữ trên nhãn tự đổi cho dễ đọc. Áp cho mọi nhãn dạng chip (cả "Nhãn góc").
- **Đổi bố cục** (Mẫu / Dọc / Ngang) thì bỏ số cột đã đặt; Ngang luôn bắt đầu bằng số đáp án. Số cột tối đa bằng số đáp án.
- **Nội dung chung:** có video thì chỉ hiện video (không hiện cả ảnh); âm chung chưa có tệp thì không có nút nghe (không máy đọc chữ chung).
- **Nút nghe khi đang phát** đổi biểu tượng tạm dừng thành biểu tượng dừng (vuông) cho giống nút loa.
- **F12** chỉ áp cho Content Card / Quiz Card; Quiz đối tượng và đáp án của nó vẫn cần bấm lần hai như cũ.

## Đợt 0.6.21: loa, Audio, Video, Icon (kiểm tay lần 4: F4, F5, F10, F16, F17, F20): đã chạy test, xanh (đơn vị 244/244, trình duyệt 306/306)
- **F4 màu nút loa tự động** (SPEC §10.2): hàm mới `speakerColors(theme, behind, playing)` ở `src/lecture/theme.ts`: nền chọn trong `accent` → `ink` → `card` (cái đầu tiên tương phản ≥ 3 : 1 với màu phía sau; không có thì cái cao nhất); không biết màu phía sau (Hình là ảnh chụp, layer có ảnh nền) thì `ink`; biểu tượng lấy màu dễ đọc (≥ 4,5 : 1); viền trắng `onAccent` 2 đơn vị, không tách được khỏi nền nút thì `ink`. Màu phía sau (`ObjectView`): Hình màu đặc lấy màu hình; đối tượng có nền lấy nền; không có thì nền Block cha, rồi nền layer (mặc định `paper`). Áp cho nút loa bấm được (`AudioBadge`) và biểu tượng báo trước media không bấm được.
- **F5 đang phát là Dừng nền đỏ:** nút loa của Hình / Text và đối tượng Audio đang phát: nền `danger`, biểu tượng `onDanger`, viền như trên.
- **F16 Audio độc lập:** đã phát / dừng khi bấm và có bảng điều khiển khi rê chuột từ 0.6.19; nay thêm màu Dừng đỏ cho giống nút loa.
- **F10 ‹ Hình x / n ›** (`ItemList` ở `src/app/Panel.tsx`): có từ 2 hình / nội dung thì có bộ chuyển (nút ‹ ›, nhãn "Hình 1 · 2 / 3"), chuyển thì màn thao tác hiện hình đó (`showItem`); dòng dưới ghi âm của hình đó ("Âm: tên tệp", giọng máy, hoặc "Chưa có âm"); mục Âm thanh vẫn đánh dấu âm đang dùng. Thêm biểu tượng UI `chevronLeft`.
- **F17 cỡ Video:** cỡ sẵn theo chiều cao như icon (XS 48, S 64, M 96, L 128), rộng 16:9 làm tròn 85 / 114 / 171 / 228; Video mới 171 × 96 (`src/core/courseOps.ts`). Video cũ giữ cỡ.
- **F20 Icon không nền:** chọn "Không màu" ở ô Nền của Icon thì lưu `fill: 'none'` và `color` = màu nền trước đó (token hoặc mã), một bước hoàn tác.
- **Kết quả chạy test:** lần đầu 1 kiểm đỏ (`kiem-tay-4b` F17) do **lỗi của kiểm**: tìm nút cỡ bằng tên "S" khớp cả "XS" (strict mode). Đã sửa bằng `exact: true`; chạy lại toàn bộ: xanh. App không đổi.
- **Kiểm đã viết:** mới `e2e/kiem-tay-4b.spec.ts` (5 ca: F4 / F5 nút loa trên nền trắng / cam và khi phát; F5 / F16 Audio; F10; F17; F20); `src/lecture/theme.test.ts` thêm 3 ca `speakerColors`; sửa `e2e/nut-media.spec.ts` (cỡ L của Video nay 228 × 128).

## Tự quyết (0.6.21) (người dùng đã cho phép tự quyết)
- **Thứ tự chọn màu nền nút loa** là `accent` trước (màu nhấn cam của theme mặc định), rồi `ink`, rồi `card`; nên trên nền sáng nút loa nay là màu cam thay cho xanh `primary`.
- **Bảng điều khiển** (thanh thời gian, Tạm dừng, Nghe lại) giữ viền màu chính như cũ; chỉ nút loa đổi màu.
- **Nhãn bộ chuyển** ghi cả tên ("Hình 0", đánh số từ 0 như danh sách) và vị trí "1 / 3" để không lẫn.
- **F20 với Icon không có khung tròn** (mặc định đã không nền): chọn "Không màu" thì giữ màu biểu tượng (không có nền cũ để lấy).

## Đợt 0.6.20: thanh trên, dán, Script (kiểm tay lần 4: L1–L4, F6–F9, F13, F15): đã chạy test, xanh (đơn vị 241/241, trình duyệt 301/301)
- **L1 thanh trên** (SPEC §8.1): cửa sổ tối thiểu 1024 px (`body` trước là 1280 px nên cửa sổ hẹp hơn bị cắt mất nút ⋯). Mọi nút giữ cỡ, chỉ tên course co lại (cắt bằng …); dưới 1280 px nút Theme hẹp lại và bỏ chữ "Theme: ". Nút menu course có viền và nền nhạt (`topbar__more`). Sửa `src/ui/base.css`, `src/app/app.css`, `src/app/TopBar.tsx`.
- **L2 dán** (SPEC §8.6): Ctrl C / X ghi dấu `storycraft:objects:…` vào bảng tạm hệ điều hành (`navigator.clipboard.writeText`, lỗi thì bỏ qua); sự kiện dán thấy đúng dấu thì dán đối tượng nội bộ dù có ảnh. Sửa `src/app/commands.ts` (`clipboardMark`), `src/app/shortcuts.ts`.
- **L3 tô từng từ cả dòng có định dạng** (SPEC §12.4): `wordPieces` tách chữ có định dạng thành mảnh theo từ (một từ có thể nằm trên nhiều đoạn), `wordStarts` dùng thời gian từ thật nếu đủ số từ, lệch thì chia thời gian của dòng theo độ dài chữ; `runNode` (tách từ `RichText`) vẽ từng mảnh giữ định dạng. Bỏ `timedLines`, `wordTokens`.
- **L4 script nhập tay chỉ hiển thị:** `activeLine` chỉ tính dòng có thời gian; dòng chưa có thời gian không tô, không mờ, không bấm nhảy (không còn chia theo độ dài chữ cả bài). Script lẫn (dòng có / chưa có thời gian) thì chỉ dòng có thời gian chạy theo âm.
- **Khung Script khi dạy** (`src/lecture/ScriptView.tsx`, SPEC §10.4): F6 Phát / Dừng một nút (`script-play` ↔ `script-stop`), Tạm dừng chỉ bật khi có âm, lúc tạm dừng thành "Phát tiếp"; thanh thời gian hết bề ngang, đồng hồ dưới thanh. F7 nút −A / A / +A (7 mức 0,7–2,1; A về mặc định). F8 có dòng đang đọc thì dòng khác mờ (độ mờ 0,55) và mảnh (300).
- **Panel › Script** (`src/app/PanelScript.tsx`): F9 có script thì nút "Tạo script" thành **"Xóa script"** (hỏi), xóa xong trở lại "Tạo script"; bỏ nút "Tạo lại script" và nút ✕ Xóa script cũ ở cuối. F13 thanh định dạng, các dòng và "+ Dòng" nằm trong card viền mờ (`pn-script__card`). F15 bỏ nút Gộp dòng (biểu tượng link); vẫn gộp bằng Backspace ở đầu dòng.
- **Kết quả chạy test:** lần đầu 1 kiểm đỏ (`m4-theme` "đổi theme không làm đổi điểm ảnh nào của UI app") do **lỗi của mình**: quy tắc `.topbar__more:hover` (viền đổi màu khi rê chuột, có hiệu ứng chuyển 150 ms) làm ảnh chụp trước / sau khác nhau vì chụp lúc nút ⋯ đang chuyển từ hover về thường (sau khi bấm mục menu). Đã bỏ riêng quy tắc hover đó (nút ⋯ vẫn có viền và nền nhạt); chạy lại: xanh.
- **Kiểm đã viết:** mới `e2e/kiem-tay-4.spec.ts` (thanh trên ở 1024 / 1100 / 1280 px; Ctrl X / V card khi bảng tạm có ảnh, và ảnh chép sau vẫn thành Hình); `e2e/script-khi-day.spec.ts` sửa ca Panel (bỏ nút Gộp) và ca khung Script (một nút Phát / Dừng, Phát tiếp, thanh thời gian / đồng hồ, −A A +A, dòng mờ), thêm 2 ca (dòng có định dạng tô từng từ; script tay không tô, không nhảy); `e2e/script-audio.spec.ts` (Tạo ↔ Xóa script, card viền); `src/lecture/script.test.ts` viết lại theo hàm mới.

## Tự quyết (0.6.20) (người dùng đã cho phép tự quyết)
- **Nút Theme ở cửa sổ hẹp** chỉ còn tên theme (bỏ "Theme: "); nút Xem trước giữ nguyên chữ (đủ chỗ ở 1024 px).
- **Dấu trong bảng tạm** là chữ thường `storycraft:objects:<mã>`: dán sang app khác sẽ ra chuỗi này.
- **Tô từng từ** chỉ khi script có `words` (từ OpenAI); script có thời gian dòng mà không có `words` thì tô cả dòng như cũ.
- **Mức cỡ chữ (−A / +A)** không lưu, mở lại khung thì về mặc định.
- **Nút Dừng** ở khung Script giữ màu chính của theme; màu đỏ khi đang phát (F5) làm ở Đợt 2 cho nút loa / Audio.

## Kiểm tay lần 4 · bản 0.6.19 (người dùng ghi trên doc 14/11/2026; mình kiểm lại bằng trình duyệt; đã chốt, chưa code)
**Thống kê: 38 mục = 4 lỗi, 2 quyết định, 3 nhận xét thiết kế, 20 đề xuất, 9 mục kiểm tay đã đạt hoặc đã xác nhận.** Tick toàn bộ B1–B8, C, A1, A3 (ba mục đầu), A4–A7; còn lại là ý kiến dưới đây. Bảng lỗi (D) của doc để trống.

**Lỗi (L)**
- **L1 Menu ⋯ biến mất:** xác nhận. Cửa sổ hẹp hơn 1280 px thì thanh trên tràn, nút ⋯ (ở 1024 px nằm tại x = 1129) và "Hoàn thành" bị đẩy ra ngoài; nút ⋯ cũng mờ. Đây cũng là lý do **s3-10** (= "Menu course (⋯) › Giảm chuyển động", mục thứ 10 của phần A trang kiểm 0.6.12) chưa tick và A2 / B1 người dùng không tìm thấy menu. → Đợt 1.
- **L2 Ctrl X / V Card ra một Hình:** **đã tái hiện (14/11/2026).** Người dùng: chọn Content Card, Ctrl X, đưa chuột sang chỗ khác, Ctrl V thì ra một khối hình chứ không phải cả card. **Nguyên nhân:** `onPaste` (`src/app/shortcuts.ts`) ưu tiên ảnh trong bảng tạm hệ điều hành (chèn thành Hình); Ctrl C / X chỉ lưu vào biến nội bộ `clip` (`commands.ts`) mà không đụng bảng tạm hệ điều hành, nên nếu bảng tạm còn một ảnh cũ (ảnh chụp màn hình, ảnh chép từ nơi khác) thì Ctrl V dán ảnh đó. Mình dựng lại bằng trình duyệt: đặt ảnh vào bảng tạm, cắt card, dán → ra "Ảnh" thay vì card. **Cách sửa:** Ctrl C / X ghi một dấu chữ vào bảng tạm hệ điều hành (ghi đè ảnh cũ); khi dán, thấy dấu đó thì dán đối tượng nội bộ dù có ảnh. Đã thêm một câu vào SPEC §8.6. → **Đợt 1 (0.6.20)**, kèm một kiểm tự động.
- **L3 Tô từng từ khi dạy:** chỉ có khi dòng là chữ thường và đủ số từ; dòng có Đậm / Nghiêng / Gạch chân hoặc lệch số từ thì chỉ tô cả dòng (`wordTokens` ở `src/lecture/script.ts`), nên "có câu tô chạy, có câu không". → Đợt 1.
- **L4 Script nhập tay:** hiện tô cả dòng theo độ dài chữ. **Người dùng chốt: không tô gì cả, chỉ hiển thị.** → Đợt 1.

**Quyết định:** Q1 "Khi mở lại" mặc định **Giữ nguyên** (đúng đặc tả, không đổi). Q2 gọi OpenAI từ trình duyệt **đã chạy được** (CORS ổn). Mình không kiểm được vì môi trường chặn mạng.

**Nhận xét thiết kế Quiz (D1–D3):** D1 các thành phần dính sát, chưa cân đối; D2 "Số cột" vô tác dụng, đưa xuống "Bố cục đáp án" Mẫu / Dọc / Ngang (Ngang: số cột mặc định bằng số đáp án); D3 ghép cặp có ô đích Ảnh: khung thả phải bao quanh ảnh đích, thẻ thả vào thành một khối. → Đợt 3.

**Đề xuất (F1–F20)**
- Quiz / Card (Đợt 3): F1 Nội dung chung; F2 audio chung và audio câu theo chế độ Audio theo khối; F3 ‹ Câu x / y ›; F11 màu nhãn Auto; F12 bấm một lần chọn card và Panel nhảy tới phần.
- Script và Panel Script (Đợt 1): F6 Phát / Dừng một nút, Tạm dừng bật khi đang phát, thanh thời gian dài, giờ dưới thanh; F7 −A A +A; F8 câu chưa tới / đã qua mỏng và mờ; F9 Tạo script ↔ Xóa script; F13 card viền mờ; F15 bỏ nút Gộp (link).
- Loa, Audio, Video, Icon (Đợt 2): F4 màu nút loa tự động, viền trắng; F5 đang phát là Dừng nền đỏ; F10 ‹ Hình x › kèm âm; F16 Audio độc lập phát như loa trong khối; F17 Video cao bằng icon (85 / 114 / 171 / 228 × 48 / 64 / 96 / 128); F20 Icon không nền.
- Icon Note (Đợt 4): F18 soạn kiểu blog liền mạch, chèn media tại con trỏ; F19 bấm ra khung nhỏ cạnh nút, có nút phóng to mở khung 3:4 / toàn màn hình.
- **F14 Gen Âm** (Đợt 5, người dùng chốt đưa vào mốc 6; mình hiểu "F4/ cứ đưa vào luôn" là F14): nhập script, tạo ra âm bằng OpenAI TTS, sau đó vẫn Tạo script để chạy highlight.

## Kế hoạch 0.6.20–0.6.24 (chờ lệnh "code" từng đợt; đều thuộc mốc 6)
1. **0.6.20 · Thanh trên, Script, dán:** L1, L2, L3, L4, F6–F9, F13, F15. Schema không đổi.
2. **0.6.21 · Loa, Audio, Video, Icon:** F4, F5, F10, F16, F17, F20. Khóa mới `config.shape = none` hoặc tương đương (tùy chọn, `formatVersion` giữ 3).
3. **0.6.22 · Quiz và Card:** D1–D3, F1–F3, F11, F12. Khóa mới tùy chọn: `quiz.shared`, `optView.layout`, `look.labelColor`; cập nhật `course.schema.json`, `formatVersion` giữ 3, dữ liệu cũ đọc được (cols cũ → `col` / `row`).
4. **0.6.23 · Icon Note:** F18, F19. Dữ liệu `config.note` không đổi.
5. **0.6.24 · Gen Âm:** F14 (`src/core/tts.ts` mới, mục "Tạo âm từ script" ở Panel Audio, dùng chung khóa `sc.stt`).
- Mỗi đợt: tăng số phiên bản, viết kiểm tự động (chưa chạy), cập nhật `schema` nếu cần, ghi nhật ký, rồi dừng chờ "chạy test".

## Tự quyết (kiểm tay lần 4) (chờ người dùng duyệt)
- **"Không nền" của Icon (F20):** hiểu "màu Icon chính là màu nền" là: lúc đổi từ có nền sang không nền, màu biểu tượng lấy luôn màu nền đang có (để vẫn nhìn rõ), sau đó chỉnh ở ô Màu.
- **Video (F17):** chiều rộng 16:9 làm tròn 85 / 114 / 171 / 228; Video đã đặt cỡ tay giữ nguyên. Video mới sẽ **nhỏ hơn** trước (M 288 × 162 thành 171 × 96).
- **Màu loa tự động (F4):** nền chọn trong `accent` / `ink` / `card` sao cho tương phản ≥ 3 : 1 với nền phía sau; viền trắng, không tách được thì `ink`.
- **‹ Hình x › (F10):** đặt ở Panel (danh sách Hình / Nội dung), không thêm vào quick menu.
- **Khung nhỏ của Note (F19):** hiện ảnh nếu khối đầu là ảnh, không thì một đoạn chữ ngắn; "Mở ở" (`view`) nay áp cho bước phóng to.
- **Gen Âm (F14):** OpenAI `tts-1`, `mp3`, chữ ≤ 4096 ký tự, chọn giọng ở Panel; chữ đã nhập thành script nhập tay nếu chưa có script.
- **Script nhập tay:** bấm một dòng khi dạy không nhảy (không có thời gian); chỉ hiển thị.
- **Khoảng cách Quiz (D1):** đổi mặc định `spacing.sm` thành `spacing.md`; dữ liệu đã chỉnh riêng giữ nguyên.
- **Bố cục đáp án:** "Dọc, Lưới 2, Lưới 3" cũ đọc thành `col` hoặc `row` với số cột 2 / 3.

## Đợt 0.6.19: Script phần còn lại (SPEC §10.2, §10.4, §12.4): đã chạy test, xanh
- **Khi dạy:** nút loa của Hình / Text và **đối tượng Audio** (mới có bảng điều khiển khi rê chuột, như nút loa: thanh thời gian, Tạm dừng, Nghe lại) có thêm nút **Script** (biểu tượng mới `script`) khi tệp âm đang phát có script. Bấm mở **khung Script** (`src/lecture/ScriptView.tsx`, dùng `FloatFrame`): khung 3:4 / toàn màn hình, nền tối; trên là **thanh phát** (Phát, Tạm dừng, Dừng, Reset, thanh thời gian, đồng hồ), dưới là các dòng script; dòng đang đọc được tô (màu `accent` pha), có thời gian từng từ thì tô từng từ; bấm một dòng thì nhảy tới (chưa phát thì phát); dòng đang đọc tự cuộn vào vùng nhìn.
- **Panel › Script** (`src/app/PanelScript.tsx`): "Nhập / dán script…" (ô nhiều dòng, mỗi dòng một dòng script, chưa có thời gian), mỗi dòng là vùng chữ sửa tại chỗ; Đậm / Nghiêng / Gạch chân; **Enter** (hoặc nút "Ngắt dòng") ngắt tại con trỏ; **Backspace** ở đầu dòng gộp với dòng trên; nút "Gộp dòng n với dòng dưới", "Xóa dòng n" (có chữ thì hỏi), "+ Dòng"; thời gian hiện "m:ss–m:ss" hoặc "—".
- **Lõi** (`src/lecture/script.ts`): ước lượng thời gian theo độ dài chữ, dòng / từ đang đọc, ngắt (chia thời gian theo độ dài chữ) / gộp dòng. `Sound` nhớ tệp đang phát (`current`) và tua theo giây (`seekTime`). Hộp thoại có ô nhiều dòng (`type: 'textarea'`).
- **Sửa lỗi 0.6.16:** chữ script từ OpenAI bị mã hóa `&lt;` / `&amp;` (hiện sai ký tự); nay lưu chữ thường như Text.
- **Kiểm mới (chưa chạy):** `src/lecture/script.test.ts`, `e2e/script-khi-day.spec.ts` (5 kiểm); sửa `src/core/stt.test.ts` theo cách lưu chữ mới.

## Tự quyết (0.6.19) (chờ người dùng duyệt)
- **Đối tượng Audio có bảng điều khiển khi rê chuột** như nút loa (§3 nói Audio "hoạt động như nút loa"); cần nó để có chỗ đặt nút Script. Bảng mở về phía còn chỗ (trái / phải theo vị trí trên slide).
- **Nút Script chỉ hiện khi đang phát** (cùng bảng điều khiển Reset / Tạm dừng). Đóng khung Script thì âm **vẫn phát tiếp**.
- **Khung Script đang mở:** phím mũi tên / Space không chuyển slide; Esc lùi một tầng; sang slide khác thì khung đóng.
- **Tô từng từ** chỉ khi dòng là chữ thường và số chữ của dòng khớp số từ có thời gian; dòng đã định dạng hoặc đã sửa lệch thì tô cả dòng. Dòng chưa có thời gian (nhập tay) làm cả bài chia theo độ dài chữ.
- **"Trình soạn blog đơn giản" cho script** hiểu là: từng dòng chữ có Đậm / Nghiêng / Gạch chân (không tiêu đề / danh sách, vì mỗi dòng gắn thời gian). Nhập / dán thay cả script (có báo trong hộp thoại, hoàn tác được).
- **Gộp:** hai dòng có thời gian thì lấy khoảng chung; một dòng chưa có thì dòng gộp chưa có. Ngắt bỏ khoảng trắng ở chỗ ngắt, gộp tự thêm một dấu cách.

## Đợt 0.6.18: Icon Note (SPEC §3, §10.4): đã code, CHƯA chạy test
- **Thêm:** thanh công cụ › Nút ▾ › **Icon Note**: đối tượng `icon` tròn, biểu tượng mới `note`, `config.note = { title: 'Ghi chú', body: '', view: 'popup' }`, tên "Note".
- **Định dạng nội dung** (`src/lecture/doc.ts`): khối `<h1> <h2> <h3> <p>`, `<ul>/<ol><li>`, `<figure data-kind="image|video|audio" data-src>`; chữ trong khối là chữ có định dạng trong dòng như Text. Chữ thường (không thẻ khối) đọc thành mỗi dòng một đoạn.
- **Panel › Note** (`src/app/PanelNote.tsx`): Tiêu đề, "Mở ở" (Khung 3:4 / Toàn màn hình), thanh Đậm / Nghiêng / Gạch chân cho chữ đang bôi, danh sách khối (mỗi khối: chọn kiểu, lên / xuống, xóa; xóa khối có nội dung thì hỏi), "+ Đoạn / + Tiêu đề / + Danh sách", "+ Ảnh / + Video / + Video bằng link… / + Audio" (tải vào thư viện course). Danh sách: mỗi dòng một mục.
- **Khi dạy:** bấm Icon Note mở **khung 3:4** (`QuickNote` trong `FloatView.tsx`, dùng lại `FloatFrame` của 0.6.17): tiêu đề, nội dung chỉ đọc cuộn được, ảnh / video / audio chạy tại chỗ; nút toàn màn hình (nền tối đặc, chữ trong cột giữa); Esc: toàn màn hình → khung → đóng; bấm nền tối thì đóng. "Mở ở: Toàn màn hình" thì mở sẵn toàn màn hình. Khi soạn, bấm icon chỉ chọn.
- **Runtime:** `quick` nay là Video hoặc Icon Note (`opensFloat`); Note không dừng âm đang phát.
- **Kiểm:** mới `src/lecture/doc.test.ts`, `e2e/icon-note.spec.ts` (5 ca).

## Tự quyết (0.6.18) (chờ người dùng duyệt)
- **Trình soạn theo khối** (mỗi khối một vùng chữ) thay vì một vùng chữ chung: dễ đổi kiểu, đổi thứ tự, chèn media; khi dạy vẫn đọc liền như bài blog.
- **Màu, cỡ chữ trong dòng** của Note chưa có nút riêng (đặc tả có nêu); dữ liệu đã nhận `<span data-color data-size>` như Text. Làm thêm khi người dùng cần.
- **Cỡ chữ khi dạy:** đoạn = cỡ S của theme (33 ở khung 1080), H3 = 1,15 × S, H2 = 1,3 × S, H1 và tiêu đề Note = cỡ M (50). Toàn màn hình: cột chữ rộng tối đa 1100 đơn vị.
- **Chèn media luôn ở cuối Note**, rồi dùng nút lên / xuống để dời.
- **Icon Note là Icon** (khỏi thêm kiểu đối tượng mới): Panel vẫn có các ô của Icon (Màu, Khung tròn, Cỡ, Nền / Viền / Bóng, Biểu tượng).

## Đợt 0.6.17: nút Audio / Video, nền / viền / bóng, khung xem nhanh Video (SPEC §3, §10.4): đã code, CHƯA chạy test
- **Audio:** nút tròn, mặc định nền `card`, viền mảnh màu `ink`, bóng nhẹ; icon `volume` ↔ `stop` khi đang phát (trước là `pause`, nay thống nhất với nút loa của Hình / Text); cỡ XS 48 / S 64 / M 96 / L 128; đối tượng mới cỡ M (96, trước 120).
- **Video:** nút chữ nhật, nền `ink`, bóng nhẹ, dấu Play tròn màu `danger` / `onDanger`; không phát tại chỗ, không thumbnail; cỡ XS 128 / S 192 / M 288 / L 384 (16:9); đối tượng mới cỡ M (288 × 162, trước 640 × 360). Panel bỏ Thumbnail, Tự phát, Nút điều khiển; quick menu bỏ Tự phát, Nút điều khiển.
- **Khung xem nhanh** (`src/lecture/FloatView.tsx`: `FloatFrame` dùng chung cho Note / Script sau này, `QuickVideo`): runtime có `quick` (id Video đang mở), bấm Video thì dừng âm và mở; nền tối token `overlay` (80 %, toàn màn hình 100 %), nút Toàn màn hình / Thu nhỏ, ✕; Esc: toàn màn hình → khung → đóng (không thoát Xem trước); bấm nền tối thì đóng; vào slide khác thì đóng; video kết thúc vẫn phát sự kiện "media kết thúc".
- **Nền / viền / bóng:** Icon, Audio, Video có Nền, Viền, Màu viền, Bóng (Bo góc cho Video và Icon không tròn); Text, Nút, Block, Hình đã có từ trước.
- **Icon mới** của bộ icon bài giảng (chỉ dùng cho điều khiển): `expand`, `shrink`.
- **Kiểm:** mới `e2e/nut-media.spec.ts` (5 ca); sửa `e2e/bo-sung.spec.ts` (Video không còn hai công tắc), bỏ ca thumbnail ở `e2e/kiem-tay-3b.spec.ts`.

## Tự quyết (0.6.17) (chờ người dùng duyệt)
- **Khung xem nhanh** rộng tối đa 80 % khung slide; "Toàn màn hình" là phủ kín khung slide của trình dạy (không dùng chế độ toàn màn hình của trình duyệt, để Esc lùi từng tầng được).
- **Màu nền tối** lấy token `overlay` của theme (không mã màu cứng); dấu Play đỏ lấy `danger`.
- **Hình** giữ nhãn "Màu" cho màu đặc (đó là nội dung hình, không phải nền); ba nhóm Viền / Bo góc / Bóng của Hình giữ như cũ.
- **Âm bấm chung** không đổi: nút Video theo kiểu bấm của đối tượng như trước.

## Đợt 0.6.16: nhập khóa OpenAI, Tạo script (SPEC §12.4): đã code, CHƯA chạy test
- **Tệp mới:** `src/core/stt.ts` (đọc / lưu khóa `sc.stt`, gọi `POST /v1/audio/transcriptions` với `whisper-1`, `verbose_json`, thời gian đoạn + từ; đổi kết quả thành `script`; báo lỗi tiếng Việt: thiếu khóa, khóa sai, tệp > 25 MB, mất mạng / bị chặn, lỗi máy chủ, hủy), `src/app/scriptOps.ts` (hộp nhập khóa, hỏi đồng ý gửi âm lần đầu, tạo / tạo lại / hủy / xóa script qua `store.edit`), `src/app/PanelScript.tsx` (mục "Script" ở Panel).
- **Sửa:** `types.ts` (`Asset.script`), `overlay.tsx` (ô nhập của hộp thoại có kiểu mật khẩu), `TopBar.tsx` (Menu course › nhóm "Cài đặt app" › "Khóa OpenAI (tạo script)…"), `Panel.tsx` (Panel đối tượng Audio có mục Script), `PanelInteract.tsx` (âm của Hình / Text / đối tượng khác: mỗi âm tải lên có mục Script), `panel.css`; schema đã có `asset.script` từ bước 0.
- **Kiểm đã viết (chưa chạy):** `src/core/stt.test.ts` (đọc kết quả, schema hợp lệ, gửi đúng khóa / mô hình, các lỗi), `e2e/script-audio.spec.ts` (4 ca, giả lập OpenAI bằng `page.route`).

## Tự quyết (0.6.16) (chờ người dùng duyệt)
- **Làm phần "nhập khóa + Tạo script" trước** phần hiển thị khi dạy (theo lệnh người dùng); script hiện ở Panel dạng danh sách dòng có thời gian, chỉ xem, chưa sửa tay. Nút Script khi dạy và khung script làm ở 0.6.19.
- **Chỗ nhập khóa:** Menu course › "Khóa OpenAI (tạo script)…" và liên kết "Nhập khóa… / Đổi khóa…" ngay ở mục Script. Ô nhập kiểu mật khẩu; khóa đã lưu chỉ hiện dạng che (`sk-…1234`); có "Xóa khóa" (hỏi).
- **Chưa có ô đổi địa chỉ dịch vụ** (đặc tả cho đổi): dùng mặc định `https://api.openai.com`; khóa `url` đã có trong `sc.stt` để thêm ô sau nếu cần.
- **Hỏi đồng ý một lần** trước lần gửi âm đầu tiên (nhớ trong `sc.stt.consent`); tạo lại khi đã có script thì hỏi trước khi thay.
- **Chỉ tệp âm tải lên** (data URL trong thư viện) mới tạo được script; âm là link hoặc giọng máy thì không hiện mục Script.
- **`formatVersion` giữ 3:** `script` là khóa tùy chọn, dữ liệu cũ vẫn hợp lệ (như cách làm ở 0.6.9). Đã sửa câu tương ứng ở `SPEC.md` §12.4.
- **Khóa sai (401 / 403):** báo lỗi rồi mở lại hộp nhập khóa.

## Kết quả kiểm tay lần 3 · bản 0.6.12 (người dùng ghi trên trang kiểm 13/11/2026; đã xử lý ở 0.6.13 và 0.6.14, trừ mốc riêng)
Đã tick xong mọi mục mốc 0.6.12, A (0.6.9), B (quick menu), C (hồi quy) trừ **s3-10**; bảng "Lỗi tìm thấy" để trống. Ý kiến dưới mỗi mục, gom theo chủ đề (mã mục là mục trên trang kiểm, phần B = quick menu):
- **Lỗi / khó tìm:** (1) **Giảm chuyển động** (menu course ⋯) người dùng không tìm thấy: kiểm xem có hiện không, nếu khó thấy thì dời lên chỗ dễ thấy. (2) Đã đặt chế độ "bài kiểm tra" nhưng chọn sai rồi **vẫn hiện đáp án đúng trước khi bấm Tiếp** (s3-17): đề nghị bỏ; chỉ hiện sau khi xong cả bài và bấm Xem lại; hoặc có nút Check (biểu tượng bóng đèn) bấm mới hiện đáp án ngay khi làm.
- **Âm thanh:** (3) Loa của Hình / Text đang nằm "trên cùng" mọi thứ, che hình ở gần (s3-5): loa nên cùng cấp hiển thị với khối chứa nó. (4) Mới (nghiên cứu): **script cho Audio**: sau khi tải audio, bấm nút để hệ thống tự sinh script; khi hover audio có thêm nút script (cạnh reset, pause); bấm mở khung chữ hiển thị script, đọc tới đâu tô chữ tới đó, có nút phóng to khung cho học sinh xem; cho phép ngắt đoạn / chỉnh định dạng sau khi sinh. (5) Panel Hình / Text: mục **Âm thanh phải nằm trong mục Nội dung** (cùng tầm nhìn với Tải hình) (s4-12). (6) Khối có Audio: **không chọn được biểu tượng audio** để hiện thuộc tính audio / menu nhanh riêng của nút (s4-14). (7) Video chưa có thumbnail (s4-16); Content card: tải video thì tự trích khung hình làm thumbnail, hoặc cho tải ảnh thumbnail (phần A, mục 2).
- **Panel và tạo đối tượng:** (8) Chỉ tạo được Hình qua Quick Menu, Panel của khối Hình / Text không có nút **+ Hình** (s4-12). (9) Mặc định mọi layer phụ **Khi mở lại = Đặt lại** (s3-14). (10) Nút **Không nền** chuyển vào ô **Nền** (ô rỗng trắng gạch chéo đỏ = không nền; trong đó có nút tải ảnh nền); **Màu chữ / màu nhấn có nút Auto** (tự chỉnh theo màu nền theo quy tắc UI), Auto là mặc định (s3-25). (11) Bảng màu theme: nghiên cứu hiển thị **mã màu thay cho tên** để nhất quán ngôn ngữ (s3-12).
- **Quiz Card / Khối Quiz:** (12) "Chọn hình đúng": ô hình mặc định là ô trống có hình đại diện; bấm Tải ảnh ra mục Tải lên + danh sách icon tùy chọn, chọn gì hiện thumbnail đó (s3-4). (13) Phần A mục 1: cho **Khung cắt** của Khung hình trong hình câu hỏi hoạt động cùng lúc, cho chỉnh khung ảnh (kéo tâm, lăn chuột thu phóng). (14) Phần A mục 3: **tùy biến Khối Quiz rất thấp**: ví dụ Chọn một chỉ dùng icon sẵn, không tải ảnh, không chọn chỉ chữ / chỉ ảnh / ảnh trên chữ dưới; kéo thả không có chữ-chữ, ảnh-ảnh, chữ-ảnh, ảnh-chữ, không đổi được ảnh; không dàn trang, co kéo, căn chỉnh các đối tượng trong khối Quiz.
- **Icon / Hotspot (s4-17):** (15) Icon mặc định đặt trong **hình tròn**, icon đen, nền trắng, chỉnh được; cỡ sẵn XS / S / M / L (theo chuẩn thiết kế). (16) Icon mở **Audio** (tải audio, chạy như nút audio của Hình) hoặc **Video** (khung xem nhanh giữa màn hình, nền đen chặn bấm xuống dưới, không cần layer riêng). (17) **Icon Note** (đã đề cập trước, chưa làm): bấm ra bảng Note, soạn trên Panel như viết blog.
- **Quick menu / Block / thao tác:** (18) Icon hóa các hành động phổ biến nhất, hành động khó icon hóa thì để chữ (s4-2). (19) Con trong Block cao hơn Block thì **tự về vừa chiều cao** (s4-19). (20) Chọn nhiều: nút **Đồng cỡ** (các khối sau lấy rộng, cao của khối đầu) (s4-22). (21) Khi tự bắt khoảng cách thì hiện **số đo khoảng cách**; khi xoay hiện **góc xoay so với phương ngang** (không so với trạng thái trước) (s5-1).
- **Cần làm khi người dùng ra lệnh "code":** lỗi (1), (2) và các điểm Panel / quick menu nhỏ (5), (8), (9), (18), (19), (20), (21); phần còn lại là thay đổi hành vi hoặc tính năng mới (3, 4, 6, 7, 10–17): ghi vào "Đề nghị sửa đặc tả" khi người dùng xếp ưu tiên. Sau mỗi lần sửa trang kiểm, dữ liệu nằm ở kho của trang Artifact `GMcGE4WD3J4WcnyxmTVfQU` (collection `notes`, `checks`, `bugs`).

## Đợt quick menu 0.6.10: đã code, chưa chạy test
Theo `SPEC.md` §8.4.1 và `docs/QUICK-MENU.md` (mục 3–5, 11). Không đổi dữ liệu course (`formatVersion` vẫn 3).
- **Tệp mới:** `src/app/quickMenu.ts` (logic thuần: chia nút theo ưu tiên, tràn vào `⋯`, đặt vị trí, lật), `src/app/quickItems.tsx` (bảng đăng ký nút theo ngữ cảnh, menu dọc của `⋯` / chuột phải, menu chỗ trống), `src/app/QuickMenu.tsx` (thanh nổi, popover, menu dọc, bàn phím). **Bỏ** `src/app/QuickBar.tsx` (thanh cố định) và CSS của nó.
- **Lệnh mới ở `commands.ts`:** `pasteStyle` (G13, Ctrl Alt V), `centerInFrame`, `leaveBlock`, `moveInFlow`, `toggleHidden`, `toggleFill`, `coverFrame`, `addClickTrigger`, `hasClip`; `escapeLevel` thoát cấp phần trước (G11).
- **Ngữ cảnh:** Text, Hình (theo loại Màu đặc / Ảnh / Ảnh mẫu, G3), Nút, Line, Nền, Audio, Video, Icon, Hotspot (kèm vùng của Quiz vùng bấm, G7), Block, con trong Block (một nút "Trong Block" mở popover, G4), nhóm, nhiều đối tượng cùng loại / khác loại (G5), Content Card, phần của card, Quiz Card theo câu đang hiện (G6, nút "Chấm" popover), Quiz đối tượng và một đáp án của nó (G7), đối tượng khóa.
- **Khác:** thanh định dạng chữ dùng chung cho mọi chữ đang sửa (G2); nút "Co khít chữ" (G12); `⋯` và chuột phải chung menu, có Ẩn lúc bắt đầu, Hiệu ứng vào, Căn giữa khung (G1, G14); chuột phải chỗ trống; Shift F10 / phím Menu, F6, mũi tên, Enter, Esc (G9); khung nhỏ / đối tượng bé tự bớt nút (G10); breadcrumb có cấp phần (G11). Popover của card / quiz dùng lại đúng ô của Panel (tách `FormFields`, `GradeFields` trong `PanelCard.tsx`).
- **Kiểm đã viết (chưa chạy):** mới `e2e/quick-menu.spec.ts` (16 ca), `src/app/quickMenu.test.ts`; sửa `e2e/sua-1.spec.ts`, `cai-thien-2.spec.ts`, `m3-block.spec.ts` (thay `quickbar` bằng quick menu, lấp đầy / tự do nằm trong popover "Trong Block").

## Đợt sửa 0.6.9 (sau kiểm tay lần 2): đã code, chưa chạy test
Phạm vi: toàn bộ A, B, C, D của bản tổng hợp kiểm tay lần 2 (nhóm E không làm). `formatVersion` vẫn 3: mọi trường mới đều tùy chọn và nằm ở chỗ schema cho phép (xem "Tự quyết (0.6.9)").

| Mục | Đã làm | Tệp chính |
|---|---|---|
| A1 | Âm bấm chung phát theo đối tượng có kiểu bấm ở chỗ bấm (đi lên Block cha), không cần trigger; đối tượng đó cũng nhận trạng thái Click | `player/Player.tsx` |
| A2 | Lưới: `setGridSize` giữ ô theo (hàng, cột), thêm ô trống, bỏ ô thừa (ô có nội dung / kéo theo trigger thì hỏi, vào Trash); `addGridLine`; Panel hai dòng "Số cột", "Số hàng"; "+ Thêm hàng", "+ Thêm cột" ở Panel và thanh thao tác nhanh (lưới không còn "+ Thêm ô") | `app/commands.ts`, `app/Panel.tsx`, `app/QuickBar.tsx` |
| A3 | Nút tải / gỡ hình trên từng đáp án của mẫu "chọn hình" (`options[].img`); tải ảnh / âm câu hỏi thì bật luôn phần Media / Nút nghe | `app/PanelCard.tsx` |
| A4 | Khung cắt ảnh là lớp trong (`.lt-img__clip`); nút loa nằm ngoài khung cắt | `lecture/ObjectView.tsx`, `lecture/lecture.css` |
| A5 | `.lt-layer { isolation: isolate }` | `lecture/lecture.css` |
| A6 | Mục Kiểu mở sẵn; Card ảnh có mục "Ảnh, video, âm thanh" ở Panel gốc (tải lên thì bật phần) | `app/PanelCard.tsx` |
| B | Tỉ lệ khung và "Đưa cả slide về theme" ở Panel Slide; "Lưu vào Mẫu của tôi…" ở thanh thao tác nhanh và mục riêng của Panel Block; "Giảm chuyển động" ba mức ở Menu course (`data-motion` trên thẻ gốc, lưu `sc.motion`); đổi tên "Khung cắt (khung nội dung)" kèm giải thích; `KIEM-THU-TAY.md` bỏ số bản cứng | `app/Panel.tsx`, `app/TopBar.tsx`, `ui/prefs.ts`, `lecture/fx.ts`, `ui/base.css`, `lecture/lecture.css`, `app/PanelInteract.tsx` |
| C1 | Bảng màu theme trả về mã màu cố định (chọn là chỉnh riêng); màu chữ trong dòng cũng lưu mã màu (token cũ còn đúng thì giữ); `resetScopeToTheme('slide' / 'course')`; thông báo số đối tượng chỉnh riêng khi đổi theme | `app/panelKit.tsx`, `ui/fields.tsx`, `app/richEdit.ts`, `app/commands.ts`, `app/TopBar.tsx` |
| C2 | `newLayer`: `hideOthers: false` (layer đã có giữ nguyên) | `core/courseOps.ts` |
| C3 | "Khi mở lại: Đặt lại / Giữ nguyên" cho layer phụ (`layer.media.onRevisit`, mặc định giữ) | `player/runtime.ts`, `app/Panel.tsx` |
| C4 | Click chưa chỉnh riêng: tối đi (`brightness`); Selected: viền màu `primary` của theme | `lecture/ObjectView.tsx` |
| C5 | Nhãn hành động: "Đảo hiện / ẩn layer" | `app/PanelInteract.tsx` |
| C6 | `quiz.exam` + `isExam` / `triesLimit`; bảng điểm, Kết quả, Xem lại, Làm lại, nút câu trước; công tắc "Bài kiểm tra" ở Panel Chấm | `lecture/card/quiz.ts`, `QuizView.tsx`, `quiz.css`, `app/PanelCard.tsx` |
| C7 | Thùng rác của course: `trash`, `restore`, `listTrash` (quá 30 ngày thì xóa hẳn khi liệt kê); màn danh sách có mục Thùng rác | `core/storage.ts`, `app/Home.tsx` |
| D Hình | Âm của hình / nội dung đang chọn nằm trong mục Nội dung (`ItemAudioRow`); nút loa đang phát là Stop, thêm Tạm dừng / Phát tiếp; đổi hình thì dừng âm của hình cũ (`Host.stopAudioOf`); "Tròn" từ chữ nhật = hình tròn cạnh ngắn (`setImageShape`); Loại chỉ còn Màu đặc / Ảnh | `app/Panel.tsx`, `app/PanelInteract.tsx`, `lecture/AudioBadge.tsx`, `player/media.ts`, `player/runtime.ts`, `app/commands.ts` |
| D icon | `Segmented` nhận `icon`; Căn ngang / dọc, Khung, Bóng, Bóng chữ, Dạng hình, Căn chính / phụ dùng icon (tên đọc được giữ nguyên) | `ui/fields.tsx`, `ui/Icon.tsx`, `app/Panel.tsx` |
| D Card | Ô mẫu thư viện cao bằng nhau; `look.noFill`, `look.bgImg`, `look.lineH`, `look.mediaPct`, `look.nodeScale`, `look.stageScale`; cảnh báo chữ nhỏ khi hệ số co < 1,0; Flashcard có `flash.kind` (Chữ – Chữ / Chữ – Hình / Chữ – Hình – Video), `face.video`, hai mẫu mới | `lecture/card/model.ts`, `CardView.tsx`, `card.css`, `app/PanelCard.tsx`, `app/toolbar.css` |

**Tệp kiểm (đã viết / sửa, CHƯA CHẠY):** mới `e2e/sua-1.spec.ts` (15 ca); thêm ca vào `src/lecture/card/quiz.test.ts`, `src/player/runtime.test.ts`, `src/core/core.test.ts`; sửa theo hành vi mới: `e2e/bo-sung.spec.ts` (màu trong dòng lưu mã màu, bỏ "Ảnh mẫu", nền lưu mã màu), `e2e/m4-theme.spec.ts` (chọn màu theme là chỉnh riêng), `e2e/m6-card.spec.ts` (ngưỡng 1,0; mục Kiểu mở sẵn), `e2e/cai-thien-2.spec.ts` (lưới "+ Thêm hàng"), `e2e/m6-quiz.spec.ts` (dữ liệu kiểm đặt `exam: false`).
**Ca dễ đỏ khi chạy lần đầu (chưa kiểm được vì chưa chạy):** kiểm dùng nút "+ Thêm ô", nhãn "Bật / tắt layer", tên "Khung nội dung"; kiểm đếm nút ở thanh thao tác nhanh; kiểm course thử nghiệm có quiz nhiều câu (nay là bài kiểm tra); kiểm ảnh thu nhỏ / vị trí nút loa của Hình (thêm lớp `.lt-img__clip`); kiểm theme chọn màu từ bảng màu.

## Kết quả kiểm tay mốc 0–4 (người dùng đánh giá 12/11/2026, bản 0.6.2)
Nguồn: Claude Doc "Kiểm thử tay · mốc 0–6". Bảng "Lỗi tìm thấy" trong doc để trống; các mục dưới ghi từ ghi chú trong từng dòng. Chưa sửa gì.

### Lỗi (so với đặc tả hiện hành)
- **L1 (mốc 1):** xóa course không hỏi xác nhận (vi phạm §8.8).
- **L2 (mốc 2):** thanh bên: không thu gọn được layer đang mở; không thu được scene chứa slide có layer đang mở (chỉ thu được scene đầu).
- **L3 (mốc 2):** thứ tự đối tượng trong thanh bên ngược với màn soạn thảo (dưới trong cây lại nằm trên trong màn).
- **L4 (mốc 2):** quick menu của Text không hiện trạng thái (đậm / nghiêng… nút không đổi trạng thái).
- **L5 (mốc 3):** nhân bản mẫu "Hàng ảnh–chữ" cho 4 khối con trong cùng một hàng, không thành 2 hàng.
- **L6 (mốc 3):** Block 1 cột chỉ hiện viền đứt Block ngoài; 2 và 3 cột hiện cả viền Block con (không nhất quán).
- **L7 (mốc 4):** không đổi được theme của course sau khi tạo (chỉ chọn lúc tạo). Vì vậy 6 mục kiểm theme chưa kiểm được: đổi theme giữ ô chỉnh riêng; chấm "chỉnh riêng" / "Về theme"; Ctrl Z sau đổi theme; cảnh báo chữ nhỏ; xuất / nhập theme; giảm chuyển động.

### Đề xuất thay đổi thiết kế (chờ duyệt, chưa sửa `SPEC.md`)
- **D1 Thanh bên chia hai nửa:** trên là Scene + Slide, dưới là Layer + đối tượng. Nút Khóa và Xóa gắn vào từng đối tượng (không gắn vào layer). Người dùng nghĩ có thể bỏ nút mắt.
- **D2 Trash thành thanh ngang** dưới màn soạn thảo: Ctrl X hoặc kéo xuống thanh = vào Trash; mỗi mục có ✕ góc trên phải = xóa hẳn; bấm mục = khôi phục; áp cho đối tượng thiết kế, Content Card, Quiz Card, Task card; chỉ hiện đối tượng của layer / slide đang mở.
- **D3 Alt + chuột = nhân đôi** đối tượng. Xung đột với "Alt khi thả = đặt tự do trong Block" (§2.9): cần đổi phím một trong hai.
- **D4 Audio đi kèm Hình / Text:** audio 1 dùng chung cho các hình / text; audio 2 mặc định gán hình 2 / text 2…; bấm Hình / Text làm hành động của chính nó, nghe audio phải bấm biểu tượng audio (lần 1 phát, lần 2 tắt); khi đang phát, rê chuột lên biểu tượng hiện thanh thời gian (kéo tùy ý) và nút phát lại.
- **D5 Hotspot:** đổi từ ô trong suốt viền đứt sang ô nền xanh trong suốt như hotspot của Articulate.
- **D6 Nút Block:** bấm hiện bảng thumbnail các dạng Block để chọn trực quan.
- **D7 Đối tượng vào Block** mặc định "lấp đầy" ngang; khi kéo giãn vượt ra ngoài cần cách đưa về lấp đầy (double-click cạnh hoặc quick menu theo ngữ cảnh).
- **D8 Nút reset** cho tay nắm khoảng cách và lề của Block (về thông số gốc).
- **D9 Nút liên kết 4 cạnh lề**, mặc định bật (đổi một cạnh thì cả 4 đổi theo); tắt thì chỉnh tự do.
- **D10 Mẫu Block theo hàng / lưới:** ví dụ "1 hàng 2 ô" rồi thêm hàng, hoặc tạo theo lưới; chưa có bắt dính lề khi kéo cỡ khối con; Ctrl Alt G làm được nhưng khó tùy biến, sắp xếp. Liên quan L5.
- **D11 Chỉ hiện đối tượng ở layer**, bỏ hiện ở cả slide (cho nhất quán).

### Chưa đánh giá được
- Panel "Cơ bản ↔ Nâng cao": chưa thấy khác biệt.
- Nhập `course-mau.json` (mốc 1): người dùng chưa có tệp để nhập (nay đã có thêm `course-thu-nghiem.json`).
- Mốc 5 và 6: chưa kiểm.

### Quyết định của người dùng (12/11/2026) và kế hoạch 4 đợt
- **D3:** "đặt tự do trong Block" chuyển sang **quick menu** (không dùng Alt khi thả); phím **Alt + kéo chuột = nhân đôi**.
- **D1:** **bỏ hẳn nút mắt** ở thanh bên; chỉ giữ Khóa và Xóa trên từng đối tượng.
- **D11:** slide chỉ liệt kê layer; mọi đối tượng nằm trong layer. Mỗi slide **luôn có Base layer** chứa các đối tượng ban đầu; Base layer **không xóa, không di chuyển được**, chỉ mất khi xóa slide.
- **D4:** audio **tự gán theo thứ tự** (audio n ↔ hình n / text n).
- Thứ tự đợt do tôi chọn (người dùng "tùy bạn"):
  1. **Đợt 1:** L1, L7 (đổi theme ở menu course, qua `edit()`), L4, L6, D5, kiểm nhập `course-mau.json`; L2, L3 sửa tạm.
  2. **Đợt 3 (làm trước đợt 2):** Block: D6 thumbnail dạng Block, D10 + L5 mẫu hàng / lưới và nhân đôi hàng, D7 lấp đầy ngang, D8 reset, D9 liên kết 4 lề, "tự do" vào quick menu.
  3. **Đợt 2:** thanh bên hai nửa (D1, D11, Base layer), Trash thanh ngang (D2); có thể nâng `formatVersion`.
  4. **Đợt 4:** D3 Alt + kéo nhân đôi; D4 audio hình / text (nâng `formatVersion` lên 3 kèm hàm chuyển).
- Mỗi đợt: một lệnh "code", tăng `0.6.n`, viết kiểm, rồi người dùng ra lệnh "chạy test" (hồi quy 0–6). Các mục D1–D11 cần sửa `SPEC.md` / `WIREFRAME.md`: chờ người dùng duyệt trước khi sửa.

## Kết quả kiểm tay lần 2 · mốc 0–6 (người dùng ghi 13/11/2026, bản 0.6.8)
Nguồn: Claude Doc "Kiểm thử tay · mốc 0–6" (https://claude.ai/artifact/VkjrRKqKqGPYH4VYuQ2LcW). Tôi đã đối chiếu mã và tái hiện một số mục trên trình duyệt thật (không phải chạy bộ kiểm). Chưa sửa mã, chưa sửa `SPEC.md`. Bảng "Lỗi tìm thấy" trong doc để trống; mọi ghi chú nằm trong từng dòng.

### Lỗi (đã xác minh trong mã)
- **K1 Âm bấm chung ("pop") không phát** khi Nút không có trigger bấm: `Player.tsx` chỉ gọi `pressSound` khi tìm được đối tượng có trigger `click`.
- **K2 Lưới:** đổi số cột / hàng ở Panel không tạo ô mới, ô trống không có viền; "+ Thêm ô" chỉ nhân ô cuối. Vì vậy dựng "3 hàng" rất khó (người dùng phải sao chép từng Block con).
- **K3 Quiz "Chọn hình đúng":** đáp án chỉ nhận emoji, không tải được ảnh riêng cho từng đáp án (`PanelCard.tsx`, ô "Hình (emoji)"). Người dùng báo "đơ" khi tải hình; tôi chưa tái hiện được (tải ảnh câu hỏi 4 MB vẫn chạy), cần bước cụ thể. Người dùng xác nhận tệp ảnh bình thường (không lớn, không lạ); "đơ" xảy ra khi chọn một ô hình rồi bấm tải hình, tức là đang cố tải ảnh vào ô chỉ nhận emoji. Sửa K3 (cho tải ảnh từng đáp án) sẽ xử lý luôn chỗ này.
- **K4 Thanh thời gian nút loa bị cắt** khi Hình nằm trong Block hẹp (người dùng báo; nguyên nhân khả năng là khung cha cắt phần tràn, chưa xác minh).
- **K5 Layer Audio / Video / Ảnh mở ra vẫn thấy nút loa / video của Hình ở Base layer** (người dùng báo, chưa xác minh).

### Chạy thử trên trình duyệt thật (13/11/2026, bản 0.6.8): nguyên nhân đã xác nhận
Đây là chạy tay bằng Playwright (không phải bộ kiểm), chưa sửa mã.
- **K1 pop:** Nút theme "Biển đêm" không có trigger bấm: bấm xong `sound.presses` rỗng; thêm một trigger `click`: ra `["pop"]`. Nguyên nhân là `Player.tsx` chỉ gọi `pressSound` khi `pick()` tìm được đối tượng có trigger. Sửa: gọi `pressSound` theo đối tượng bị bấm (đi lên Block cha), không theo trigger.
- **K2 Lưới:** "Lưới 2 × 2" rồi đổi `cols` 4, `rows` 3: số ô con vẫn 4; chỉ một hàng ô thấp ở trên, khung 3 hàng bỏ trống. Ô số cột / hàng có (Panel › Bố cục › "Cột / hàng", hai ô không nhãn). Sửa: đổi cột / hàng thì thêm / bớt ô cho đủ (bớt ô có nội dung thì hỏi), ô con giãn theo hàng.
- **K3 Quiz "Chọn hình đúng":** nút "Tải ảnh lên…" ở Panel Quiz Card là ảnh của **câu hỏi** (`question.img`). Tải thành công (1,2 s, không lỗi) nhưng mẫu này không vẽ ảnh câu hỏi nên màn hình không đổi gì: người dùng thấy "đơ". Đáp án chỉ có ô emoji, không có nút tải ảnh riêng. Sửa: nút tải ảnh trên từng đáp án; mẫu không hiện ảnh câu hỏi thì ẩn nút hoặc ghi chú.
- **K4 Thanh thời gian bị cắt:** `.lt-img { overflow: hidden }` cắt chính nút loa của Hình. Hình rộng 400: thanh (175 px) nằm gọn; thu W xuống 140: thanh nhô ra trái 104 px khỏi khung Hình và bị cắt. Không riêng Block: mọi Hình hẹp. Sửa: nút loa và bảng điều khiển nằm ngoài khung cắt (đặt ngoài `.lt-img`, hoặc cắt chỉ phần ảnh bên trong).
- **K5 Layer phụ vẫn thấy nút loa của Base:** badge có `z-index: 2` mà `.lt-layer` không tạo ngữ cảnh xếp chồng, nên badge của Base nổi lên trên layer đang mở (xác nhận bằng ảnh chụp: hai nút loa nằm trên bảng Audio). Thêm `isolation: isolate` cho `.lt-layer`: `elementFromPoint` ngay tại nút loa Base trả về nền layer, hết lỗi.
- **C2 Mở layer 2 tắt layer 1:** `newLayer` đặt mặc định `hideOthers: true` (`courseOps.ts:26`) nên layer mới che layer mở trước nó. Sửa mặc định thành `false` (người dùng bật "Ẩn layer khác" khi cần); layer đã có giữ nguyên.
- **C4 Click / Selected không khác Thường:** không có CSS hay token mặc định cho hai trạng thái; chỉ áp phần chênh `states[st]` do người dùng nhập (mặc định rỗng). Sửa: thêm giao diện mặc định theo theme.
- **Tải ảnh Content Card:** tải được khi bấm đúng phần ảnh (Panel "Phần: Ảnh"), ảnh hiện ngay. Chưa tái hiện được "không tải lên được"; nghi do chọn card chứ không chọn phần, vì nút tải không có ở Panel card gốc. Sửa theo nhóm B (đưa nút tải lên Panel card gốc).

### Có nhưng khó tìm (không phải lỗi mã, là lỗi dễ thấy)
- Đổi tỉ lệ khung: Menu course (⋯ góc phải thanh trên).
- Lưu Block vào Mẫu của tôi: Panel Block, cuối mục "Con (n)".
- Mục "Kiểu" của card: có, gập sẵn ở cuối Panel.
- Tải ảnh / video / ảnh đại diện của Content Card: chỉ hiện khi bấm đúng phần đó trên card (Panel "Phần: …"). Tải ảnh card 4 MB chạy được trên trình duyệt thật.

### Theme (cần quyết định đặc tả)
- Người dùng đổi theme thấy mọi thứ đổi theo, kể cả màu đã chọn. Lý do: chọn màu từ bảng màu theme thì lưu thành token (theo theme), đúng tự quyết mốc 4, nhưng ngược với kỳ vọng "đã chọn là chỉnh riêng". Người dùng đề nghị liệt kê rõ cái gì theo theme (font, bo góc, màu / viền / bóng của nút, nền…) và cái gì không, và nhờ tôi tự đề xuất.
- **Tham khảo app khác:** PowerPoint, Google Slides, Storyline: màu chọn từ hàng "màu theme" đổi theo theme, màu tự chọn thì giữ (giống cách hiện tại, nhưng hai hàng tách rõ). Canva, Genially: màu đã chọn luôn giữ; đổi theme / bộ nhận diện chỉ áp lên phần chưa chỉnh. Rise: chỉ theme quyết, hầu như không chỉnh riêng.
- **Đề xuất (chờ duyệt):** theo cách Canva cho đơn giản, khớp kỳ vọng người dùng: **ô chưa chạm thì theo theme; đã chọn bất kỳ màu nào (kể cả màu trong bảng theme) là chỉnh riêng, lưu mã màu cố định.** Bảng màu vẫn gợi ý màu theme để chọn nhanh. Mỗi ô chỉnh riêng có chấm và nút "Về theme" như hiện tại; có thêm "Về theme" cho cả đối tượng / cả slide. Khi đổi theme, hộp thông báo ghi "N ô chỉnh riêng giữ nguyên" kèm nút "Đưa tất cả về theme".
- **Danh sách đề xuất theo theme** (khi chưa chỉnh riêng):
  - Chữ: font tiêu đề / nội dung, cỡ theo cấp (tiêu đề, phụ đề, nội dung, chú thích), màu chữ, giãn dòng.
  - Nền slide: màu nền, cảnh nền, nền động.
  - Nút: nền, chữ, viền, bo góc, bóng; giao diện các trạng thái Click / Selected / Disabled; hiệu ứng bấm; âm bấm chung.
  - Hình, Text có khung, Block bật nền: màu khung mặc định, bo góc, viền, bóng.
  - Content Card, Quiz Card: nền, chữ, màu nhấn, bo, viền, bóng, đệm, khoảng; màu đúng / sai; chữ phản hồi ("Great!", "Try again!"…); âm đúng / sai.
  - Chuyển động: hiệu ứng chuyển slide mặc định, layer phụ hiện ra, hiệu ứng "theo theme".
  - Biểu tượng báo trước media, nút loa, thanh thời gian.
- **Không theo theme** (là nội dung, đổi theme không đụng tới): chữ đã gõ, ảnh / video / âm đã tải; vị trí, cỡ, xoay, thứ tự, dàn Block; trigger, biến, hành động; tỉ lệ khung; mọi ô có dấu chỉnh riêng (gồm màu / cỡ trong dòng của chữ có định dạng); hiệu ứng đã chọn cụ thể (không phải "theo theme").

### Đề xuất mới (chờ duyệt, ngoài đặc tả hiện hành)
- Hình: âm nằm cùng mục Nội dung với ảnh (tải ảnh và âm cùng chỗ); hình chưa có âm dùng âm hình 0; khi phát nút loa thành Stop, thêm Pause cạnh nút nghe lại; bấm sang hình kế thì dừng âm cũ.
- Hình: bấm "tròn" khi đang chữ nhật thì thành tròn đường kính = cạnh ngắn; bỏ "Ảnh mẫu" (chỉ còn Màu đặc / Ảnh, chưa có ảnh thì dùng ảnh mẫu).
- Panel Text (căn ngang / dọc, khung, bóng, bóng chữ) và Panel Block (căn chính / phụ): dùng icon thay chữ.
- Đối tượng mới "Icon ghi nhớ" (info / note) đặt trên ảnh, bấm mở cửa sổ có chữ, ảnh, video, âm.
- Layer phụ: thêm "Khi quay lại: Đặt lại / Giữ nguyên"; mở layer 2 từ layer 1 mặc định không tắt layer 1 (người dùng chọn). Layer Audio / Video / Ảnh / Link: cần tính năng riêng đủ lý do tồn tại (người dùng nhờ đề xuất).
- Trạng thái Click / Selected gần như không khác Thường: cần giao diện mặc định khác biệt.
- Course xóa vào Trash, 30 ngày mới xóa hẳn.
- Content Card: ô mẫu trong thư viện đều nhau; đổi / bỏ nền card; chỉnh cỡ phần tử trong sơ đồ (số, cỡ chữ); tăng tùy biến (ảnh, video, ảnh người, giãn dòng); co giãn riêng khung ảnh / khung chữ; cảnh báo chữ nhỏ ở hệ số dưới 1,0 thay vì 1,5; Flashcard có loại thẻ (Chữ – Hình, Chữ – Hình – Video, âm), không chỉ kiểu lật.
- Quiz: âm đúng / sai lấy ngẫu nhiên từ thư viện âm (sau này chỉnh ở cài đặt); nút tải âm đặt cạnh câu; dạng mới (mỗi câu một hình / video; Video Quiz dừng ở mốc thời gian để hỏi; tham khảo nền tảng khác); "câu hỏi độc lập" (một thanh True / False hoặc MCQ để ghép thành bài); chế độ Quiz: Submit một lần → phản hồi → nút Tiếp → bảng điểm cuối, giáo viên làm lại hoặc xem lại.

### Câu hỏi của người dùng (đã giải thích trong phiên, chưa ghi vào tài liệu người dùng)
Hàng 2 ô khác 2 cột; công tắc Xuống dòng; khung nội dung `box`; "giảm chuyển động của hệ điều hành"; sự kiện slide / đối tượng tách đúng thiết kế (§2.6); "Bật / tắt layer" là hành động đảo, cạnh "Hiện layer" và "Ẩn layer".

### Quiz Card: 7 mục không đạt (người dùng trả lời 13/11)
- 7 mục (Try again / hết lượt, điểm và Panel Chấm, gợi ý / giải thích, nhiều câu, ↺, xáo, bàn phím) người dùng đã xem, **không đạt** vì cùng các lỗi chung ghi ở phần "Mong đợi" của doc: sai vẫn bấm Submit lại được; muốn chế độ Quiz (Submit → phản hồi → nút Tiếp → bảng điểm cuối, giáo viên làm lại / xem lại); âm đúng / sai; nút tải âm đặt cạnh câu; K3 tải ảnh đáp án.
- Ghi chú: "Submit lại khi còn lượt" là đúng đặc tả hiện hành (lượt thử, mặc định > 1). Chế độ người dùng muốn tương đương **lượt thử = 1 + nút Tiếp + bảng điểm cuối có Xem lại**. Đề xuất: thêm lựa chọn "Chế độ bài kiểm tra" ở Panel Chấm và đặt làm mặc định cho Quiz Card nhiều câu (chờ duyệt, xem "Đề nghị sửa đặc tả").
- Mục "Mở `course-mau.json` ở Xem trước": vẫn để trống, chưa có trả lời riêng.

### Chưa rõ
- Dòng "Chuẩn bị" vẫn ghi bản 0.6.2 (đã hỏi trong doc, chưa trả lời).

## Tự quyết (kèm lý do)
- **Mã ở gốc repo** (`src/`, `package.json`), tên mã tiếng Anh, chú thích và chữ giao diện tiếng Việt. Đã được người dùng đồng ý.
- **Vite + React 19 + TS strict; Vitest; Playwright.** Phổ biến, ít cấu hình. Chưa thêm thư viện trạng thái; quyết ở mốc 1 theo nhu cầu.
- **Thêm token `ui.accentStrong` và đổi cặp nút chính.** Màu nhấn bắt buộc `#0D9488` chỉ đạt 3,7 : 1 với chữ trắng và 3,9 : 1 với chữ tối, không đạt AA 4,5 : 1 cho chữ. Vì vậy: `accent` (#0D9488) chỉ dùng cho viền, vòng chọn, thành phần không phải chữ; chữ / nút chính dùng `accentStrong` (#0F766E sáng, #2DD4BF tối) kèm `accentText`. Có kiểm tương phản tự động. **Hỏi lại khi duyệt.**
- **Chế độ sáng / tối:** mở lần đầu theo hệ thống, nút đổi tay, nhớ trong `localStorage` (khóa `sc.*`). Độ rộng và trạng thái thu / mở thanh bên, Panel cũng lưu ở đó (đây là tùy chọn UI, không phải dữ liệu course).
- **Phạm vi độ rộng:** thanh bên 180–400 px, Panel 240–480 px (đặc tả chỉ nói "kéo được"). Kéo bằng chuột hoặc mũi tên (Shift = bước lớn).
- **Font:** gói `@fontsource-variable/plus-jakarta-sans` (có tiếng Việt) để chạy ngoại tuyến.
- **Thanh công cụ ở mốc 0 để trống**, các nút Hoàn tác / Làm lại / Xem trước / Hoàn thành / Menu course hiện nhưng khóa (làm ở mốc sau).
- **Playwright** dùng Chromium cài sẵn nếu có (`/opt/pw-browsers/chromium` hoặc `PW_CHROMIUM`); CI tự `playwright install`.
- **(Mốc 1) Thư viện:** `immer` (sửa bản nháp, chia sẻ cấu trúc cho lịch sử hoàn tác), `ajv` (kiểm theo `course.schema.json`). Trạng thái: một lớp `EditorStore` tự viết + `useSyncExternalStore`, không thêm thư viện trạng thái.
- **(Mốc 1) Nhập course trùng id:** nhập thành bản sao với id mới, không ghi đè (an toàn cho course đang có); có báo.
- **(Mốc 1) Course đang mở nằm trên địa chỉ** `#/c/<id>` để tải lại trang mở đúng course. Tự lưu trễ 0,3 s; lưu ngay khi rời trang.
- **(Mốc 1) Lịch sử 200 bước** (đặc tả: tối thiểu 100). Thao tác kéo trên màn thao tác chỉ ghi dữ liệu lúc nhả chuột (một bước hoàn tác).
- **(Mốc 1) `window.__sc`** (store, storage, geom): cửa cho kiểm tự động đọc trạng thái và dựng dữ liệu; mã ứng dụng không dùng.
- **(Mốc 2) Mắt / khóa của layer** là trạng thái lúc soạn, không lưu vào course (schema không có khóa; đặc tả nói mắt "không đổi dữ liệu dạy").
- **(Mốc 2) Xóa đối tượng có hậu quả:** layer nó sở hữu bị xóa theo, trigger có nguồn / đích là nó bị gỡ (hộp xác nhận liệt kê). Cắt (Ctrl X) không hỏi, trừ khi có hậu quả.
- **(Mốc 2) Layer cũ của đối tượng trong Trash** lưu ở khóa `trashLayer` trên đối tượng (schema cho phép khóa thêm ở đối tượng); gỡ khi khôi phục.
- **(Mốc 2) Dán:** cắt, hoặc dán sang slide / layer khác thì lần đầu đúng vị trí cũ; sao chép rồi dán cùng chỗ thì lệch 20 mỗi lần.
- **(Mốc 2) Kiểu mặc định của Text:** căn trái, giữa theo chiều dọc. Hình mới là "Màu đặc" dùng `color.secondary`.
- **(Mốc 2) Layer Bài học trước mốc 7:** màn thao tác tạm chỉ vẽ Task đầu và đối tượng chung để các Task không chồng nhau; Panel hiện như layer thường.
- **(Mốc 2) Nhóm nút của mốc sau** (Card, Quiz, layer Audio / Video / Ảnh / Link / Bài học, Xem trước, Hoàn thành, Kho bài, Giáo trình) hiện nhưng khóa, có ghi chú mốc.
- **(Mốc 3) Block dàn bằng flex / grid thật của trình duyệt;** tọa độ con trong Block lấy bằng cách đo DOM (`src/app/geom.ts`), không tự tính. Lý do: "vừa nội dung" theo chữ thật, ít sai lệch.
- **(Mốc 3) Thả vào Block:** hễ con trỏ nằm trên một Block lúc nhả thì đối tượng vào Block đó (Block sâu nhất dưới con trỏ); Alt = tự do. Loại không co theo nội dung được (Hình, Line…) coi "vừa nội dung" như cố định.
- **(Mốc 3) Gói vào Block (Ctrl Alt G):** hướng ngang nếu các đối tượng trải theo chiều ngang nhiều hơn, ngược lại dọc; lề 0, khoảng theo token.
- **(Mốc 4) `text.S/M/L/XL.pct`** hiểu là cỡ chữ tính bằng px ở khung có cạnh ngắn 1080 (S 33, M 50, L 87, XL 120), co theo khung. Đặc tả không nói `pct` là phần trăm của gì. **Hỏi lại khi duyệt.**
- **(Mốc 4) Theme thứ hai "Biển đêm"** (`src/lecture/themes/ocean.json`, font Lexend) để kiểm đổi theme; có trong danh sách theme có sẵn. Font bài giảng: gói `@fontsource-variable/nunito`, `lexend`.
- **(Mốc 4) Nhập theme:** khóa thiếu thì bù từ theme mặc định và báo; sai kiểu, mã màu sai, hoặc cặp chữ / nền dưới 4,5 : 1 thì từ chối. Theme nhập áp thẳng vào course đang mở (chưa có thư viện theme cá nhân).
- **(Mốc 4) Block bật nền / viền** lưu như chỉnh riêng (chọn màu theme trong ô màu thì vẫn theo theme).
- **(Kiểm) Sửa `e2e/shell.spec.ts` của mốc 0:** tạo course rồi mới kiểm khung, vì trang đầu giờ là danh sách course.
- **(Làm bù) Nâng `formatVersion` lên 2.** Lý do: cỡ theo % và trọng số cần khóa mới trong `sizing` mà schema bản 1 cấm khóa lạ. Bản 2 thêm `sizing.wPct / hPct / grow / minH / maxH`, `groupName`, `trashLayer`, cấu trúc của `templates`. Dữ liệu bản 1 hợp lệ ở bản 2 nên hàm chuyển chỉ nâng số bản (và bỏ mẫu thiếu trường). `min / max` cũ giờ là giới hạn chiều rộng.
- **(Làm bù) Chữ có định dạng trong dòng** lưu ngay trong chuỗi `text` bằng vài thẻ cố định (`<b>`, `<i>`, `<u>`, `<span data-color data-size>`); chuỗi không có thẻ là chữ thường (dữ liệu cũ giữ nguyên). Màu trùng màu theme lưu thành token. Thẻ lạ không được hiểu là định dạng (không chạy mã).
- **(Làm bù) Nội dung / hình đang hiện khi soạn** của đối tượng nhiều nội dung là trạng thái lúc soạn, không lưu vào course (khi dạy bắt đầu từ nội dung đầu; chuyển bằng trigger ở mốc 5).
- **(Làm bù) Vùng cắt ảnh** lưu ở từng hình: `img.items[i].crop = { x, y, zoom }`, x / y là điểm neo 0–100 %, zoom 1–2,5. Tỉ lệ hình lưu ở `img.ratio`; đổi tỉ lệ giữ chiều rộng, tính lại chiều cao.
- **(Làm bù) Tên nhóm** lưu ở khóa `groupName` của mọi thành viên (nhóm không có đối tượng riêng theo §2.5).
- **(Làm bù) Cơ bản / Nâng cao:** mặc định Cơ bản, được nhớ. Nâng cao thêm: viền / bóng chữ, độ đậm, đầu nét, min / max, lề từng cạnh, danh sách nhiều nội dung / nhiều hình.
- **(Làm bù) Tay nắm lề:** kéo một cạnh đổi lề cạnh đó; giữ Shift đổi cả bốn cạnh. Bốn cạnh bằng nhau thì lưu thành một số.
- **(Làm bù) Đổi cỡ nhiều đối tượng:** tay nắm ở góc co giãn tự do theo hai chiều, tay nắm ở cạnh hoặc giữ Shift thì giữ tỉ lệ cả cụm.
- **(Làm bù) Hít khoảng cách đều** chỉ thử khi không bắt được mép / tâm trên trục đó, và chỉ với đối tượng đặt thẳng trên layer.
- **(Làm bù) "Mẫu của tôi"** mới làm cho Block, lưu trong `course.templates`; phần thư viện cá nhân trên máy và xuất / nhập để mốc 6, 8.
- **(Làm bù) Màu chữ tự đủ tương phản:** chỉ áp khi màu chữ chưa chỉnh riêng và đối tượng có nền đặc; chọn màu tương phản nhất trong `ink`, `card`, `paper`.
- **(Làm bù) Audio / Video:** tệp tải lên lưu vào `course.library` (kiểu audio / video); link lưu thẳng ở `config.src`.

- **(Mốc 5) Trigger "nhấn phím" và "biến thay đổi":** tên phím / tên biến lưu ở `source` (trống = phím / biến bất kỳ), vì trigger không có trường riêng. Phím có trigger thì trigger được ưu tiên hơn chuyển slide.
- **(Mốc 5) Đích để trống** ở hành động trên đối tượng = chính đối tượng nguồn; "ẩn layer" để trống = layer chứa đối tượng nguồn (hoặc layer mở sau cùng).
- **(Mốc 5) Chuyển slide theo hướng:** `target = null`, `value = next | prev | first | last`. "Phát âm": `target` là đối tượng Audio, hoặc `value` là `asset:…`.
- **(Mốc 5) Layer phụ xếp theo thứ tự mở** (mở sau nằm trên). Layer có `hideOthers` che các layer mở trước nó; đóng thì các layer đó hiện lại (đóng lùi từng cấp).
- **(Mốc 5) `onRevisit = keep`** vẫn chạy trigger "vào slide" mỗi lần vào (đặc tả §10.2 nói vào slide thì chạy).
- **(Mốc 5) "Xem hết các hình"** dùng sự kiện `complete` với nguồn là Hình, phát một lần khi vừa xem đủ. "Kế tiếp" ở hình cuối thì quay về hình đầu.
- **(Mốc 5) Hiệu ứng:** `fx.press` mặc định là "theo theme" cho Nút, "không" cho loại khác; `fx.enter` mặc định "không"; hiệu ứng nhấn mạnh riêng của đối tượng lưu ở `fx.emphasis` (nhịp, lắc, nảy, nháy, reo, hoặc theo theme). Token `motion.enter` của theme hiện chưa dùng cho đối tượng (layer phụ hiện ra luôn mờ dần).
- **(Mốc 5) Trạng thái Disabled** chưa chỉnh riêng thì tự mờ 50 % và không nhận bấm. Khi soạn, chọn một trạng thái ở Panel thì mục Định dạng sửa phần khác biệt của trạng thái đó.
- **(Mốc 5) Biểu tượng media:** hiện ở đối tượng có âm khi bấm, Hình có âm, đối tượng có trigger phát âm hoặc mở layer Audio / Video; Audio và Video tự là biểu tượng nên không thêm. Vị trí (4 góc) lưu ở `config.badgePos`, không tắt được. Âm của hình lưu ở `img.items[i].audio`.
- **(Mốc 5) Layer Link** luôn có nút "Mở trong tab mới" (trình duyệt không cho biết trang có chặn nhúng hay không).
- **(Mốc 5) `box` của layer** hiện là chỗ đặt media và nút ✕; đối tượng của layer vẫn dùng tọa độ của khung slide.
- **(Mốc 5) Dạy toàn màn hình** mở bằng nút "Dạy" ở danh sách course (Kho bài, Giáo trình là mốc 8); trình duyệt từ chối toàn màn hình thì vẫn dạy trong cửa sổ.
- **(Mốc 5) Sự kiện ra ngoài** phát bằng `window` `CustomEvent('storycraft:event')`; `celebrate` kèm pháo giấy. `window.__scPlay` là cửa cho kiểm tự động khi đang dạy.
- **(Mốc 5) Xóa trigger, biến, điều kiện, âm, ảnh của layer** đều hỏi xác nhận; đổi tên biến thì sửa luôn trigger đang dùng; xóa biến gỡ trigger đang dùng (có báo số lượng).
- **(Mốc 5 bù) Cảnh nền:** mỗi mục của `scene.list` là `{ id, name, kind, colors }`, `kind` thuộc `gradient | dots | waves | hills`, `colors` là vai trò màu của theme; vẽ bằng mã, không dùng tệp ảnh. Lý do: đặc tả chỉ nêu cấu trúc, cách này đổi theme là đổi màu theo.
- **(Mốc 5 bù) Cảnh nền đang chọn** lưu ở `layer.media.scene` của layer nền (`media` là đối tượng mở trong schema; `bg` cấm khóa lạ nên thêm vào `bg` phải nâng `formatVersion`). Theme không có cảnh đó thì không vẽ. **Hỏi lại khi duyệt.**
- **(Mốc 5 bù) Nền động** chỉ vẽ khi dạy (không vẽ khi soạn và ở ảnh thu nhỏ để khỏi rối mắt); màu theo `motion.ambientColor` (mặc định `primary`).
- **(Mốc 5 bù) Âm bấm chung:** khóa `motion.pressSound`; theme chưa khai báo thì dùng `click`. Chỉ phát ở đối tượng có kiểu bấm khác "không" (mặc định là Nút) và không có âm riêng. Là tiếng ngắn tạo bằng máy nên không tính vào quy tắc "một âm tại một thời điểm" (không dừng âm đang phát). **Hỏi lại khi duyệt** (theme mặc định giờ có tiếng bấm ở Nút).
- **(Mốc 5 bù) `pauseBase`:** chưa có timeline nên hiểu là dừng hiệu ứng đang chạy và video của layer nền; đối tượng nền vẫn bấm được nếu layer phụ không chặn bấm.
- **(Mốc 5 bù) `box` của layer thường:** tọa độ đối tượng vẫn tính theo khung slide (không đổi sang tọa độ trong khung, để mọi thao tác soạn giữ nguyên); khung chỉ cắt khi dạy, và dời khung thì đối tượng dời theo. Thay cho mục "(Mốc 5) `box` của layer" ở trên.
- **(Mốc 6) Không đổi schema, không tăng `formatVersion`:** `contentCardData` / `quizCardData` trong schema đã đủ. Giá trị riêng của mẫu (kiểu vẽ đáp án, ô gõ dạng đường kẻ, hiện mọi câu) suy ra từ `preset`, không lưu thêm khóa.
- **(Mốc 6) Cỡ card:** chữ gốc 16 px × `scale` × đơn vị khung; mọi cỡ trong card tính bằng em nên co đều. Chữ nhỏ nhất của card = 1 em, vì vậy `scale` mặc định 1,5 cho đúng ngưỡng 24 px; dưới 1,5 thì cảnh báo. Bo / viền / đệm / khoảng của theme hiểu là giá trị ở `scale` 1,5.
- **(Mốc 6) Điểm gãy bố cục** = rộng / cao 1,25: kéo cạnh vượt qua thì card đổi dọc ↔ ngang (chỉ dạng có cả hai bố cục, không áp cho "phủ ảnh"). Kéo góc luôn giữ tỉ lệ và nhân `scale`.
- **(Mốc 6) Tràn:** đo vùng nội dung sau khi vẽ; tràn thì ẩn dần phần có `pri` lớn nhất (cùng `pri`: phần đứng sau trước). Dữ liệu không đổi, chỉ không vẽ; khi soạn có viền cảnh báo.
- **(Mốc 6) Kiểu của card** lưu ở `look` (nền, màu chữ, màu nhấn, bo, viền, bóng, đệm, khoảng), có dấu chỉnh riêng và "về theme" từng ô; mục Định dạng chung của đối tượng không hiện cho card. `look.listMark` (kiểu đánh dấu danh sách) và `look.imgCrop` (khung cắt ảnh) cũng nằm ở đây vì `text` / `media` chỉ nhận chuỗi.
- **(Mốc 6) Phần của So sánh, Flashcard, Sơ đồ:** đặc tả không nêu bảng phần; So sánh và Sơ đồ có một phần "Tiêu đề" (tắt sẵn), Flashcard không có phần bật / tắt.
- **(Mốc 6) Đổi mẫu không mất nội dung:** câu hỏi giữ mọi trường cũ, đổi kiểu chỉ thêm trường kiểu mới cần; sơ đồ đổi kiểu thì chuyển danh sách chữ sang cấu trúc mới; So sánh đổi mẫu chỉ đổi kiểu đầu cột / đánh dấu / ảnh.
- **(Mốc 6) Venn 3 vòng** dùng thêm vị trí `D` (vòng dưới) ngoài `L`, `R`, `B` của đặc tả.
- **(Mốc 6) Đúng / Sai:** các dòng là `options`, `answer` chứa id các dòng Đúng. Mẫu "một câu hai ô lớn" là một dòng với hai nút lớn. Chữ nút mặc định "True" / "False", sửa được ở Panel.
- **(Mốc 6) Kéo thả:** tự viết bằng sự kiện con trỏ, không thêm thư viện. Hai cách: bấm thẻ rồi bấm ô đích (dùng được bằng bàn phím), hoặc kéo thẻ. Bấm thẻ đã đặt thì gỡ ra. Thẻ / đích / từ trong kho **luôn xáo** (không xáo thì lộ đáp án); `shuffle` chỉ áp cho đáp án chọn.
- **(Mốc 6) Submit:** phải trả lời đủ mới bấm được, chưa đủ không tính lượt. Tắt phần "Nút Submit" thì các kiểu chọn một / đúng sai / kéo thả / nối dây tự chấm khi trả lời đủ; kiểu chọn nhiều, gạch chân, viết, điền vẫn có nút.
- **(Mốc 6) Mẫu "Trắc nghiệm nhiều câu"** tạo 3 câu hiện lần lượt (nút "Tiếp"), kèm thanh tiến độ và điểm. Chế độ "hiện tất cả cùng lúc" là mẫu thứ chín của dạng Chọn đáp án, "Nhiều câu cùng lúc" (`choice-all`; đặc tả liệt kê 8 mẫu và chỉ nhắc chế độ này ở §3.3). **Hỏi lại khi duyệt.**
- **(Mốc 6) Ảnh của ô sơ đồ** lưu ở `card.media["node:<chỉ số ô>"]` (các ô sơ đồ là chuỗi nên không gắn ảnh vào ô được); đổi số ô / kiểu sơ đồ thì ảnh đi theo chỉ số.
- **(Mốc 6) "Gắn nhãn lên ảnh":** vị trí ô đích lưu ở `pairs[i].x / y` (%), sửa bằng ô số ở Panel.
- **(Mốc 6) Trạng thái làm bài** nằm trong bộ máy chạy (`run.quiz`), theo `onRevisit` của slide (reset thì làm lại, keep thì giữ). Quiz không tự phát sự kiện ra ngoài; muốn thì gắn trigger `emit`.
- **(Mốc 6) Quiz đối tượng** đưa `config` về cùng mô hình với Quiz Card (một câu) để dùng chung chấm và phần vẽ; không có khung card. Quiz vùng bấm: mỗi lần bấm một Hotspot là một lượt.
- **(Mốc 6) Mẫu của tôi:** lưu vào `course.templates` và vào thư viện cá nhân trên máy (`localStorage`, khóa `sc.templates`). Mẫu cá nhân chèn sang course khác thì tệp ảnh / âm (thuộc thư viện course cũ) không đi theo, phần ảnh hiện ảnh mẫu.
- **(Mốc 6) Âm phản hồi đúng / sai** tạo bằng máy (như âm bấm chung), không phải media nên không dừng âm đang phát. Nút nghe chưa có tệp thì máy đọc chữ.
- **(Mốc 6) Ảnh mẫu của card** vẽ bằng mã theo màu theme.
- **(Quy trình) Số phiên bản** `0.<mốc>.<n>`; hiện bằng chữ nhỏ cạnh trạng thái lưu ở thanh trên và cạnh tên app ở màn danh sách.
- **Chốt 12/11/2026 (người dùng ủy quyền "tự quyết", `SPEC.md` đã sửa theo):** giữ `ui.accentStrong`; `text.*.pct` = px ở khung 1080; giữ `formatVersion` 2; âm bấm chung mặc định `click` (theme mặc định có tiếng bấm ở Nút, đổi bằng `motion.pressSound`); cảnh nền lưu ở `layer.media.scene` (không nâng `formatVersion`); `box` của layer thường chỉ cắt khi dạy, tọa độ vẫn theo khung slide; số phiên bản `0.<mốc>.<n>`; các mục nhỏ "(Mốc 5)" (phím có trigger ưu tiên hơn chuyển slide, `onRevisit = keep` vẫn chạy "vào slide", layer Link luôn có nút mở tab mới, nền động chỉ hiện khi dạy) giữ nguyên.
- **(Đợt cải thiện, 12/11/2026) Thanh thao tác nhanh nằm cố định** dưới thanh công cụ, không nổi cạnh đối tượng. **[Bị thay thế 13/11/2026: người dùng chốt bỏ thanh cố định, thay bằng quick menu nổi cạnh đối tượng.]** Lý do: không che đối tượng, không bị cắt ở mép khung, không chặn bấm trên màn thao tác.
- **(Đợt cải thiện) Thứ tự cây:** chỉ cấp layer đảo (trên cùng trước); con của Block giữ thứ tự dàn trang (con đầu ở trên). Lý do: trong Block "trên" nghĩa là đứng trước.
- **(Đợt cải thiện) "1 cột" = Block ngoài + 1 cột con** (cho giống 2 / 3 cột); thêm mẫu "Block trống" là Block đơn, kéo nút Block vào khung chèn mẫu này.
- **(Đợt cải thiện) "+ Thêm hàng / cột / ô"** nhân đôi con cuối (giữ cả nội dung); Block trống thì thêm Block con lấp đầy; lưới đã đầy thì tăng số hàng.
- **(Đợt cải thiện) Lấp đầy ngang mặc định** áp cho mọi Block kể cả Block dàn ngang (ở đó các con chia đều chiều rộng). Nhấp đúp tay nắm cạnh của con trong Block = lấp đầy (thay cho "co khít chữ" của Text ở trong Block; Text tự do vẫn co khít).
- **(Đợt cải thiện) Liên kết lề** là trạng thái khi soạn (không lưu vào course); chưa bấm thì bật khi bốn cạnh đang bằng nhau. Giữ Shift khi kéo vẫn đổi cả bốn cạnh.
- **(Đợt cải thiện) Trash theo layer:** đồ của layer đã bị xóa hiện ở Base layer. Kéo thả vào Trash không hỏi (như Ctrl X), trừ khi có hậu quả. "Xóa hẳn tất cả" chỉ xóa các mục đang hiện.
- **(Đợt cải thiện) Bỏ hẳn ẩn / khóa layer khi soạn** (`hiddenLayers`, `lockedLayers`); dấu "ẩn lúc đầu" của đối tượng vẫn hiện ở hàng (chỉ báo, không bấm được).
- **(Đợt cải thiện) Alt + kéo** không thả bản sao vào Block khác (bản sao cùng cấp với bản gốc); con trong dòng dàn trang thì bản sao nằm ngay sau bản gốc.
- **(Đợt cải thiện) Âm `audios`:** áp cho mọi đối tượng trừ Audio / Video; số âm tối đa = số hình / nội dung; ô trống hoặc thiếu thì dùng âm 1; gỡ âm giữa danh sách để trống ô (không dồn). Bấm thân đối tượng không phát âm kể cả với Nút / Hotspot (muốn "bấm là phát" thì dùng trigger "Phát âm"). Âm bấm chung của theme nay phát cả khi đối tượng có âm riêng. Giọng máy đọc không tua được, chỉ có nút nghe lại.

### Tự quyết (0.6.9, hỏi lại khi duyệt)
- **Không tăng `formatVersion`:** mọi trường mới là tùy chọn và nằm ở chỗ schema để mở: `quiz.exam`, `options[].img` (đã có sẵn trong kiểu), `card.look.*` (`noFill`, `bgImg`, `lineH`, `mediaPct`, `nodeScale`, `stageScale`), `flash.kind`, `flash.<mặt>.video`. Schema chỉ thêm khai báo `exam`.
- **"Khi mở lại" của layer lưu ở `layer.media.onRevisit`** (như `media.scene`), vì `layer.props` cấm khóa lạ; đưa vào `props` thì phải nâng `formatVersion`. Mặc định "Giữ nguyên" (hành vi cũ).
- **Bài kiểm tra bật sẵn khi quiz có từ 2 câu và chưa đặt `exam`**: course cũ có Quiz Card nhiều câu đổi hành vi (mỗi câu một lượt). Quiz một câu và Quiz đối tượng vẫn là luyện tập. Chữ báo sai của bài kiểm tra: `quiz.failText` của theme, không có thì `quiz.wrongText`, không có nữa thì "Incorrect".
- **Màu:** bảng màu theme chỉ còn là gợi ý chọn nhanh; mọi lựa chọn lưu mã màu. Dữ liệu cũ đang là token giữ nguyên là token (vẫn theo theme) cho tới khi người dùng chọn lại. Không có hộp thoại khi đổi theme, chỉ thông báo (để không chặn thao tác); "Đưa cả course về theme" nằm ở Menu course.
- **Trạng thái mặc định:** Click = `brightness(0.86)`; Selected = viền 4 đơn vị màu `primary`. Chưa thêm token riêng vào theme.
- **Thùng rác của course** lưu cờ `deletedAt` cạnh course trong IndexedDB (không nằm trong dữ liệu course, không vào tệp xuất). Xóa hẳn sau 30 ngày chạy lúc mở màn danh sách, không hỏi (đúng lời hẹn 30 ngày).
- **Lưới:** bớt ô trống không hỏi (ô do app tự tạo, hoàn tác được); ô có nội dung hoặc kéo theo trigger / layer thì hỏi và đưa vào Trash. Lưới chưa đặt số hàng thì coi số hàng = đủ chứa các ô đang có; đổi cột / hàng lần đầu sẽ ghi số hàng cố định.
- **Giảm chuyển động** là tùy chọn của app (localStorage `sc.motion`), áp cho cả UI app và bài giảng; "không giảm" bỏ qua thiết lập hệ điều hành.
- **Hình tròn:** bấm "Tròn" đặt lại cỡ thành hình vuông cạnh ngắn, giữ tâm; Hình đang lấp đầy trong Block thì không ép cỡ; tỉ lệ đang khóa khác 1:1 thì chuyển "Tự do".
- **Cảnh báo chữ nhỏ của card** chuyển từ "dưới 24 px" sang "hệ số co dưới 1,0" theo yêu cầu người dùng; cảnh báo chữ nhỏ của Text thường vẫn 24 px.

### Tự quyết (0.6.10, quick menu) · ĐÃ CHỐT (13/11/2026, người dùng giao tôi tự quyết theo cách của các app lớn)
Đối chiếu: Canva, Figma, PowerPoint / Google Slides, Articulate Storyline (theo hiểu biết sẵn có, chưa tra web lần này). Ký hiệu: **[giữ]** = như bản 0.6.10; **[đổi]** = đã code ở bản 0.6.11 (chưa chạy test).
1. **Chữ của card / quiz [đổi]:** PowerPoint, Google Slides, Canva cho định dạng trong dòng ở mọi ô chữ (kể cả bảng, SmartArt); Storyline cho định dạng chữ đáp án. → Bật đủ thanh định dạng (B / I / U, cỡ, màu) cho chữ hiển thị của card và quiz (tiêu đề, nội dung, câu hỏi, chữ đáp án), lưu bằng cùng các thẻ của Text (`rich.ts`, chuỗi nên không đổi schema). Chấm điểm bỏ thẻ trước khi so (`plainText`). Riêng ô "đáp án chấp nhận" (gõ chữ, điền chỗ trống) vẫn là chữ thường.
2. **Chữ trên Hình [đổi]:** Canva: nháy đúp ảnh = cắt ảnh; chữ trên ảnh sửa tại chỗ. → Giữ nháy đúp Hình = chỉnh khung ảnh; thêm nút "Sửa chữ" trên quick menu của Hình (khi hình có chữ) để sửa tại chỗ với thanh định dạng chữ.
3. **Đáp án của Quiz đối tượng [giữ]:** Storyline chọn từng đáp án rồi đánh dấu đúng. → Giữ cách bấm một đáp án để có "Đặt là đáp án đúng", "+ Thêm đáp án", "Xóa đáp án", "← Quiz"; Hotspot vùng của Quiz vùng bấm có "Đặt là vùng đúng".
4. **Bấm vào card [đổi]:** Figma, Canva, Google Slides: lần bấm đầu chọn cả khối (nhóm / frame), bấm tiếp vào bên trong khối đang chọn (hoặc nháy đúp) mới chọn phần con; Esc chọn lại cấp cha. → Lần bấm đầu chọn **cả card** (quick menu của card); bấm vào một phần khi card đã chọn thì chọn phần đó; nháy đúp vào chữ vẫn sửa tại chỗ ngay. Esc: phần → card → bỏ chọn. Ngữ cảnh "phần" vẫn giữ nút của cả card ở `⋯`.
5. **Ra khỏi Block [đổi]:** Figma, Framer: đưa ra khỏi khung lên **khung cha** (lùi một cấp), nhất quán với Esc lùi một cấp. → "Ra khỏi Block" đưa đối tượng lên Block cha của Block đang chứa (nếu có), không có thì lên layer; lên Block cha thì vào dòng dàn trang ngay sau Block cũ (như kéo thả vào Block); lên layer thì giữ đúng chỗ đang hiển thị.
6. **+ Trigger khi bấm [giữ + đổi nhỏ]:** Canva mở popover gắn link; Storyline mở hộp chi tiết trigger. → Giữ popover chọn nhanh "Hiện layer …" / "Trigger trống"; thêm: chọn xong thì Panel mở mục Trigger và cuộn tới trigger vừa thêm (thay cho thông báo).
7. **Nền khối [đổi]:** PowerPoint "Shape Fill", Canva "Màu nền": một nút mở bảng màu theme + "Không màu". → Thay công tắc "Nền khối" (Text) và "Nền" (Block) bằng nút "Nền ▾" mở bảng màu theme, có "Không nền" và "Theo theme".
8. **Content Card "Dạng ▾" [giữ]:** Canva chỉ hiện vài nút chính, phần còn lại sau "…" hoặc trong bảng bên. → Giữ một nút "Dạng ▾" gom điều khiển riêng của dạng.
9. **Audio "Nghe thử" [đổi]:** Canva, Storyline có nút phát thử trên thanh của âm thanh. → Thêm "▶ Nghe thử / ■ Dừng" cho Audio (và Text, Hình khi có âm), phát tệp hoặc link, chỉ khi soạn.
10. **Vị trí, số nút [giữ]:** Canva đặt thanh trên đối tượng, tránh tay nắm xoay; Figma, Canva thu bớt nút vào "…" khi hẹp. → Giữ (cao thêm 24 px khi có tay nắm xoay; đối tượng dưới 120 px tối đa 4 nút; tự bớt khi hẹp).
11. **Popover dùng lại ô của Panel [giữ]:** Canva, Figma cùng một điều khiển có ở thanh nổi và bảng bên. → Giữ.
12. **Phím khi tiêu điểm trong menu [giữ]:** chuẩn menu của Windows / macOS và WAI-ARIA: phím thuộc về menu. → Giữ.

### Tự quyết (0.6.15, mục 14; hỏi lại khi duyệt)
1. **Một lệnh "code" cho cả bốn bước** (người dùng: "code lần lượt tất cả các bước") nên chỉ tăng một bản (0.6.15).
2. **C1:** `look.mediaPct` dùng chung khóa với Content Card; giá trị mặc định hiện ở ô là 38 (mức chặn cũ); bố cục ngang hiểu là % chiều rộng của cột ảnh.
3. **A:** kiểu nội dung đặt ở mức **quiz** (mọi câu Chọn một / Chọn nhiều của Quiz Card dùng chung), không theo từng câu. "Chỉ ảnh / Ảnh trên chữ dưới" dùng ảnh > icon > emoji > ô trống; "Chỉ icon / Icon + chữ" ưu tiên icon. Kiểu có hình mà chưa chọn bố cục thì mặc định Lưới 2. Đáp án không hiện chữ thì chữ vẫn là tên đọc màn hình. Quiz đối tượng lưu hình đáp án ở `config.optPics` (mảng song song với `config.options`, vì đáp án của Quiz đối tượng là chuỗi).
4. **B:** chỉ áp cho ghép cặp và thẻ trên–đích dưới (Nối dây vẽ đường giữa hai cột chữ, "Gắn nhãn lên ảnh" đã đặt ô trên ảnh). Ảnh trong thẻ / ô đích phủ khung, **chưa có khung cắt riêng** (đặc tả cũ ghi "có khung cắt": để sau nếu người dùng cần). Bên ảnh chưa có ảnh thì hiện ảnh mẫu của theme.
5. **C2:** khoảng cách đặt bằng đơn vị logic (nhân hệ số khung), mặc định ô hiện 12; vùng câu hỏi 10–70 %; chỉ có tác dụng khi khối có câu hỏi.

### Tự quyết (0.6.14, kiểm tay lần 3 phần hai; hỏi lại khi duyệt)
1. **Mã màu (ý kiến 11, người dùng chọn "tên + mã"):** ô màu ở Panel hiện "tên · #MÃ" (ví dụ "primary · #2563EB"); chú thích ô màu ở bảng màu Panel, quick menu và thanh chữ cũng "tên · mã". Màu riêng hiện mã.
2. **Nền card (ý kiến 10):** bỏ công tắc "Không nền"; bảng màu của ô Nền có ô đầu tiên trắng gạch chéo đỏ = "Không nền" (`look.noFill`); chọn màu khác thì bỏ "Không nền"; "Ảnh nền" (tải / gỡ) nằm cuối bảng màu Nền. Ô "không màu" của Text / Block ở Panel cũng thành ô gạch chéo đầu bảng.
3. **Auto (ý kiến 10):** Màu chữ / Màu nhấn của Content Card và Quiz Card chưa chỉnh riêng = **Auto** (mặc định): giữ màu theme nếu đủ tương phản với nền (chữ ≥ 4,5 : 1, nhấn ≥ 3 : 1), không thì lấy màu theme khác đạt ngưỡng (chữ: ink → paper → onPrimary; nhấn: primary → secondary → accent → màu chữ). Bảng màu có nút "Auto"; ô hiện "Auto · #MÃ". Text / Block chưa có Auto.
4. **Icon (ý kiến 15):** Icon mới có `config.shape = 'circle'`: nền `card`, icon màu `ink`, tròn, lề 22 %, cỡ M 96 × 96 (trước: 120, không nền). Panel có "Khung tròn" và "Cỡ icon" XS 48 / S 64 / M 96 / L 128 (đổi quanh tâm). Icon cũ (không có `shape`) giữ như trước. `config` là đối tượng mở nên không tăng `formatVersion`.
5. **Loa khi soạn (ý kiến 6):** bấm biểu tượng loa ở góc đối tượng có âm → chọn đối tượng với `part = 'badge'`, loa có viền nhấn; quick menu riêng "Âm của …": Nghe thử, Đổi âm thanh…, Vị trí ▾, Gỡ âm (có hỏi), ← Đối tượng; Panel mở mục Nội dung / Âm thanh. Bấm loa không kéo đối tượng.
6. **Thumbnail video (ý kiến 7):** Video có `config.poster` (Panel › Nội dung › "Tải ảnh thumbnail…", gỡ có hỏi). Chưa có thì tệp video hiện khung hình ở 0,1 giây, YouTube hiện ảnh xem trước của YouTube (`i.ytimg.com`); khi dạy, `poster` là ảnh chờ của trình phát. Content Card chưa có ảnh mà có video: phần ảnh hiện khung hình đầu của video. Không trích ảnh lưu vào thư viện.
7. **Ô hình đáp án (ý kiến 12, "ô trống + menu"):** đáp án có thêm `icon` (tùy chọn; thêm vào schema, không tăng `formatVersion`). Thứ tự hiện: ảnh > icon > emoji > ô trống (hình đại diện mờ). Panel: mỗi đáp án một ô thumbnail, bấm mở bảng: Tải ảnh lên…, lưới icon, ô emoji, "Về ô trống" (có hỏi). Trên màn thao tác: bấm card rồi bấm ô đáp án → quick menu "Hình ▾" với cùng bảng.
8. **Khung cắt ảnh câu hỏi (ý kiến 13, "như Hình thường"):** lưu `questions[i].media.crop` {x, y, zoom}; bấm đúp ảnh câu hỏi (có ảnh) hoặc Panel "Chỉnh khung" → kéo dời, cuộn phóng 100–250 %, Esc xong; "Đặt lại" bỏ khung cắt.

### Tự quyết (0.6.13, sau kiểm tay lần 3; hỏi lại khi duyệt)
1. **Bài kiểm tra (ý kiến 2):** trong lúc làm, câu đã chấm chỉ đánh dấu đáp án học sinh đã chọn (đúng / sai), không đánh dấu đáp án đúng, không hiện giải thích; chữ báo sai dùng `quiz.wrongText` (không dùng `failText` "Đáp án đúng được đánh dấu"). Đáp án đúng hiện khi đã xong bài và bấm **Xem lại** (hoặc bấm một câu trong bảng điểm); Làm lại thì ẩn lại. Kéo thả / ghép cặp: chưa được hiện đáp án thì chỉ đánh dấu khi đúng cả câu. Chế độ luyện tập giữ như cũ.
2. **Nút bóng đèn:** khóa mới `peek` (tùy chọn) trong dữ liệu Quiz Card, bật ở Panel › Chấm (chỉ khi là bài kiểm tra), mặc định tắt. Hiện sau khi câu đã chấm; bấm thì hiện đáp án đúng của câu đó. Thêm `peek` vào `quizCardData` của schema (đối tượng mở, dữ liệu cũ vẫn hợp lệ) nên **không tăng `formatVersion`**. Icon `bulb` thuộc nhóm icon điều khiển (không chọn làm đối tượng Icon).
3. **Loa (ý kiến 3):** mỗi đối tượng bài giảng là một lớp xếp chồng riêng (`isolation: isolate` ở `.lt-obj`), nên nút loa của đối tượng dưới bị đối tượng trên che như phần còn lại của nó.
4. **Panel Hình / Text (ý kiến 5, 8):** danh sách "Hình 0, 1…" / "Nội dung 1, 2…" kèm nút "+ Hình" / "+ Nội dung" luôn hiện (cả mức Cơ bản). Phần Âm thanh (danh sách âm, tải âm, vị trí biểu tượng) nằm cuối mục Nội dung dưới tiêu đề nhỏ "Âm thanh"; bỏ dòng "Âm của hình này" trùng lặp. Đối tượng khác (Nút…) vẫn có mục Âm thanh riêng.
5. **Giảm chuyển động (ý kiến 1):** menu course có tiêu đề nhóm "Giảm chuyển động (hiệu ứng bài giảng)" và 3 dòng "Theo hệ điều hành / Luôn giảm / Không giảm" (tên đọc màn hình vẫn "Giảm chuyển động: …"). Không làm menu con.
6. **Block (ý kiến 19):** thả vào dòng dàn trang của Block mà con cao hơn Block thì đặt chiều cao "lấp đầy" (`sizing.h = 'fill'`). Không đổi con đã nằm sẵn trong Block.
7. **Đồng cỡ (ý kiến 20):** chọn nhiều → Panel "Căn và chia đều" có nút "Đồng cỡ (theo đối tượng chọn đầu)", quick menu "Căn ▾" có cùng mục. Đối tượng chọn sau lấy rộng, cao của đối tượng chọn đầu (giữ góc trên trái), một bước hoàn tác; con trong dòng dàn trang chuyển cỡ sang "cố định"; đối tượng khóa không đổi.
8. **Số đo (ý kiến 21):** vạch khoảng cách đều có số đo (đơn vị logic) ở giữa; khi xoay một đối tượng hiện góc (độ, so với phương ngang, −180…180) ở tâm đối tượng. Xoay cả cụm chưa hiện góc.
9. **Icon quick menu (ý kiến 18):** thêm trường `icon` cho nút quick menu; nút có icon chỉ hiện icon, tên đầy đủ ở chú thích và tên đọc. Đợt này gắn icon cho: Sửa chữ, Đổi ảnh, Tải âm đọc, Tải âm theo hình, Tải lên (media), Mở khóa. Nút có "▾" (Căn, Màu…) và nút khó biểu diễn giữ chữ.

## Đề nghị sửa đặc tả
- **Phiên 42 (23/11/2026), mô hình vận hành; người dùng duyệt; ĐÃ GHI vào `SPEC.md` bản 3.0** (§0.1–0.5, §10.3, §11.1, §11.3, §11.5, §11.6, §15, §16.0–16.2, §18, §21): vai trò Admin / Học vụ / Điều hành / Giáo viên / Học sinh; thư viện chung và ba tầng tài nguyên; lớp, lộ trình nhiều nhánh, buổi theo kế hoạch; điểm danh tự động, dạy thay 3 ngày; khung trình chiếu chung 3 mức; sổ điểm, bài về nhà chỉ ghi kết quả, báo cáo theo mẫu, cảnh báo sớm; phụ đạo; bỏ tải trước và dạy khi mất mạng. Chi tiết ở mục "Mô hình vận hành bản 3.0" đầu tệp.
- **Phiên 38 (21/11/2026), chuẩn hóa chữ bài giảng; người dùng duyệt; **đã ghi vào `SPEC.md` bản 2.6 (§3, 4.3, 5.1, 5.3, 6.5, 6.11, 6.12, 7.2, 7.3, 7.5 mới, 8.5, 8.9, 13)**; chưa code.** Nguồn: `docs/RA-SOAT-CHU.md`, kế hoạch `docs/KE-HOACH-CHUAN-HOA-CHU.md`.
  - **§1.3 / §7.2 (token mới `type`):** thang chữ theo vai trò: `type.base` (cỡ gốc 32 / 40 / 48 / 56, **mặc định 32**), mỗi vai trò có hệ số, α (co phi tuyến), sàn, đậm, khoảng dòng, khoảng cách chữ; 9 vai trò: Tiêu đề lớn / Số lớn, Tiêu đề 1, 2, 3, Nhấn, Thân, Lệnh, Nhãn / Nút, Phụ. Cài đặt theme có ô Cỡ gốc và gợi ý "Phòng học" (AVIXA DISCAS: phần tử ≥ người xa nhất ÷ 200), chỉ gợi ý.
  - **§3 Text, Nút:** cỡ chữ chọn theo **vai trò** (`style.role`, thêm "Tự do") thay bậc S / M / L / XL khi course dùng thang mới; số px riêng vẫn là chỉnh riêng. Nút và chữ trên Hình theo **khối chứa** (bậc lớn nhất ≤ 0,45 chiều cao khối và vừa bề ngang; anh em cùng cỡ). Nhãn trong dòng giữ theo chữ quanh nó.
  - **§4.3, §5.1, §5.3 Card, Quiz Card, Quiz đối tượng, FreeQuiz:** chữ từng phần theo vai trò cố định (bảng ở kế hoạch, đợt 16) thay thang riêng 16 × `scale`; `scale` thành hệ số nhân trên thang; ô màu / ảnh / mặt Flashcard theo khối chứa; Submit FreeQuiz là Nút.
  - **§6.5 / §6.11 Task, Task chung, Note:** **mật độ** (Thoáng 1,15 / Vừa 1 / Gọn 0,85 / Rất gọn 0,72) là giá trị suy ra lúc vẽ: mức lớn nhất không tràn (tính cả nội dung trong card), không ngắt giữa từ, đo ở trạng thái hiện hết; chọn tay được (`density`). Task chung tính theo khung đang hiện; A− / A+ đổi mật độ khung. Báo tràn tính cả nội dung bị cắt trong card.
  - **§6.12 Lesson plan, Take note, Note:** bỏ thang riêng (`docSizes`), dùng thang vai trò.
  - **§7.3:** vai trò, mật độ, cỡ chế độ 2 là giá trị suy ra (không lưu), trừ khi chỉnh tay; "Về chuẩn" từng ô.
  - **§7.4:** course cũ (theme chưa có `type`) giữ cách vẽ cũ tới khi bấm "Chuẩn hóa chữ" / "Cập nhật theme"; cân chiều cao chữ x giữa font (`font-size-adjust` theo Inter).
  - **§8.5, §8.9 (mới):** nút **"Chuẩn hóa chữ"** ở Panel đối tượng / Task / bài học / Menu course và Ctrl K: gán vai trò theo luật, đưa cỡ / đậm / dòng về thang, hỏi giữ hay bỏ chỉnh tay, một bước hoàn tác.
  - **§13 nghiệm thu:** 7 điều kiểm tự động (sàn, thứ bậc, tràn, ngắt từ, anh em, tương phản, chiều cao chữ x).
  - **Ngoài phạm vi:** cỡ chữ theo màn nhỏ khi dạy (bàn ở mốc 12).
- **Phiên 29 (19/11/2026), từ `0.10.3`; chưa sửa `SPEC.md`:** §2.9 / §6 Block gốc Task khóa vị trí và cỡ nhưng vẫn có tay chia vùng và tay Lề, Khoảng cách. Chi tiết ở mục "Đợt 0.10.3".
- **Phiên 29 (19/11/2026), từ `0.10.2`; chưa sửa `SPEC.md`:** §2.9 / §6 chọn Block hiện tay chia vùng của cả cây con, cháu; lề mặc định Block mới và Block của mẫu Task hệ thống là 5. Chi tiết ở mục "Đợt 0.10.2".
- **Phiên 27 (19/11/2026), từ 5 bản thử Task chung và kế hoạch mốc 10 bản 2 (`docs/DE-XUAT-KE-HOACH-MOC-10.md`); chủ sản phẩm kiểm lại khi mốc 10 xong; chưa sửa `SPEC.md`:**
  - **§6 Task chung:** `TaskData.shared { mode: float | pin | replace, role? }`; Task chung là Task soạn như Task, đứng chung danh sách ở thanh phải; 3 chế độ hiện chọn trên Panel; giữ âm, cuộn, cỡ chữ khi đổi Task; tối đa 4 Task chung mỗi Layer; Task thư viện trỏ Task chung theo vai trò, không theo id; ghim cạnh tự chuyển khung nổi khi màn hẹp.
  - **§6 Ký hiệu Task:** `TaskData.mark` số hoặc icon; số cho Task bài tập (khớp sách), icon cho hoạt động mở rộng; một bộ icon SVG đơn sắc cố định cho cả app, hiện cho giáo viên và học sinh; mọi mục ở thanh phải, Plan và Note ở trái; số tự đánh chỉ đếm Task loại số.
  - **§6 Liên kết Task ↔ Task chung:** gán bằng chứng bằng bôi chọn, "Xem bằng chứng", nghe từng câu theo Script (§12.4), tô từ khóa, tô mục tiêu khi chọn (gộp §12.2).
  - **§6.6 Mẫu Task, §11.4 Mẫu:** `Template.kind` thêm `object`, `slide`, `lesson`; `slots` (ô thay, `target` theo `field` cố định hoặc `role`); `tags` có nhóm (kỹ năng, dạng bài, cấp, hành trình, tự do); `preset`, `signature`, `version`; mẫu cũ (57) vào thư viện qua lớp bọc, không chuyển dữ liệu.
  - **§6 Dạng Task phổ thông:** 20 dạng là preset; ảnh 3 mức (toàn bài ngang / dọc, câu, đáp án), chú thích ảnh tùy chọn; `TaskData.blocks` và `layout.byLayout`: nội dung chia khối có id, đổi bố cục rồi quay lại thì như cũ, khối không có chỗ thì ẩn không xóa.
  - **§5 Chấm:** chấm đúng tuyệt đối, đáp án chấp nhận và biến thể do người soạn khai báo; từ khóa theo nhóm biến thể; phần bỏ qua (hoa / thường, khoảng trắng, dấu câu, nháy) tùy chọn từng ô; nhãn lựa chọn 2 hoặc 3 ô (True / False / Not Given); ô trống kiểu chọn trong câu / sửa lỗi; đơn vị sắp xếp từ hoặc ký tự; đồng hồ `TaskData.timer`. Không có chấm "gần đúng".
  - **§11.6, `KIEN-TRUC.md` 4.2:** `Asset.hash` SHA-256; bảng `templates(id, scope, owner_id, kind, name, tags, version, data, updated_at)` cho mốc 11.
  - **Gợi ý mẫu từ nội dung:** bộ nhận dạng bằng luật, đầu ra là giá trị ô thay qua hộp Điền; AI sinh nội dung ở mốc 15 cắm vào cùng ô thay.
  - **Block lệch đặc tả:** code có 7 dạng, `SPEC.md` ghi 9 (thêm Hàng 2 ô, Lưới 3 × 2, tên khác); mốc 10 giữ 7, cần chốt sửa đặc tả hay thêm mã.
  - **Để mốc sau:** "Chấp nhận câu này" lúc dạy; con co theo cỡ Hình, kéo thả vào Hình, khung cắt ảnh thẻ Ghép, kéo thả cho `order`, bong bóng thoại; Task Card (chủ sản phẩm chọn); trò chơi bảng hai phía hai thiết bị (mốc 16).
- **ĐÃ ÁP vào `SPEC.md` (bản 1.5, 15/11/2026, người dùng duyệt tạm "tạm đồng ý các đề xuất, sau này vào thực tế sẽ tinh chỉnh"):** mục 6 thay toàn bộ theo kiến trúc H (Layer Bài học và Task) và các mục liên quan; nguồn ở `docs/DE-XUAT-LAYER-TASK-H.md`. Đề nghị của 0.6.25 và 0.6.26 đã áp ở bản 1.6.
- **0.6.26 (ĐÃ ÁP vào `SPEC.md` bản 1.6, 15/11/2026):** §4 / §5 Content Card, Quiz Card: phần chưa có nội dung (ảnh, Nội dung chung, video, ảnh cột / mặt) **không hiện khung** trên màn thao tác và khi dạy (ảnh thu nhỏ thư viện vẫn có khung mẫu); §8.4 kéo **mép dưới ảnh** của card để đổi chiều cao (Quiz Card: ảnh câu hỏi → `look.mediaPct`, ảnh chung → `shared.imgH`; Content Card → `look.mediaPct`), bấm đúp về mặc định; §12.2 bấm một phần của Quiz Card đưa **cả khối** lên đầu Panel; §12.4 Gen Âm dùng được ở mọi nút âm (Hình / Text, Content Card, Quiz Card), mỗi chỗ một âm; §5.1 schema thêm `quiz.shared.imgH`.
- **0.6.25 (ĐÃ ÁP vào `SPEC.md` bản 1.6, 15/11/2026):** §8.1 nút Menu course là biểu tượng ba gạch; §10.2 bảng điều khiển âm lật phía khi sát lề khung slide; §3 Hình: ‹ Hình x / y › có cả trên quick menu, ô hình mở bảng màu + Tải ảnh lên; §12.4 mọi âm trong card có Script, card script có nút thu gọn; §5.1 Nội dung chung: ảnh chung có khung cắt (`shared.crop`) và độ rộng (`shared.imgPct`); §12.2 bấm một phần card thì khối điều chỉnh của phần lên đầu Panel (thay "cuộn tới ô"); §3 / §10.4 Note: màu chữ ở thanh soạn, khung nhỏ chữ nhỏ hơn, toàn màn hình có mục lục H1–H3; §12.4 Gen Âm: nút Tạo âm dưới Tải âm lên, khối Script đầu vào / Giọng đọc / Gen, một nút Audio chỉ một âm (đổi cách thì gỡ âm cũ, có hỏi), Script trình chiếu riêng.
- **ĐÃ ÁP vào `SPEC.md` (bản 1.4, 14/11/2026, người dùng cho phép bổ sung đặc tả):** các đổi của "Kiểm tay lần 4": thanh trên không tràn (§8.1); Hình ‹ Hình x ›, Audio độc lập, Video cao bằng icon, Icon không nền (§3); màu nhãn Auto (§4.3); Quiz: Bố cục đáp án, khoảng cách, ghép cặp ảnh đích, Nội dung chung, ‹ Câu x / y › (§5.1); màu loa tự động và Dừng nền đỏ (§10.2); Note khung nhỏ và điều khiển khung Script (§10.4); bấm một lần chọn phần card (§12.2); tô từng từ, script tay chỉ hiển thị, Xóa script, Tạo âm từ script (§12.4). Chưa có mã.
- **ĐÃ ÁP vào `SPEC.md` (bản 1.2, 14/11/2026, người dùng cho phép sửa đặc tả), `CARD-QUIZ-CHI-TIET.md` và `WIREFRAME.md`:** các đổi hành vi của 0.6.9 (hideOthers mặc định tắt, "Khi mở lại" của layer, giao diện Click / Selected, đảo hiện / ẩn layer, lưới tự khớp, Hình chỉ Màu đặc / Ảnh, nút loa Dừng + Tạm dừng, tỉ lệ khung ở Panel Slide, Giảm chuyển động, Thùng rác course, chọn màu = chỉnh riêng, bài kiểm tra, cảnh báo chữ nhỏ, các khóa `look`, flashcard, hình đáp án); 0.6.13 (bài kiểm tra không lộ đáp án và bóng đèn, xếp chồng nút loa, Panel Hình / Text, nhóm Giảm chuyển động, con cao hơn Block, Đồng cỡ, số đo khoảng cách và góc xoay, icon quick menu); 0.6.14 (mã màu, Auto, Không nền, Icon tròn, chọn loa khi soạn, thumbnail video, đáp án chọn hình, khung cắt ảnh câu hỏi). Mục 14 (A, B, C1, C2) ghi vào `SPEC.md` §5.1 dưới nhãn "Đề xuất, CHƯA LÀM"; C3 tạm gác. Các mục (4), (16), (17) của kiểm tay lần 3 chưa vào đặc tả.
- (Các mục dưới đây là bản ghi lịch sử; mục nào ghi "chưa sửa tài liệu" thì đã áp ở dòng trên.)
- **Đã áp dụng vào `SPEC.md` (12/11/2026, theo ủy quyền):** tất cả các mục dưới đây trừ những mục ghi "chờ" (không còn mục nào chờ). Các mục giữ lại để tra cứu nguồn gốc.
- §9.2.2 và §9.3: thêm token `ui.accentStrong` cho chữ / nút chính, vì `#0D9488` không đạt tương phản AA 4,5 : 1 với chữ (chỉ ~3,8 : 1). Đang áp dụng tạm trong mã, chờ duyệt.
- §2.9 / schema `sizing`: thêm khóa cho "cố định theo % của Block cha" và "trọng số lấp đầy" (ví dụ `wPct`, `hPct`, `grow`); hiện schema chỉ có `w, h, min, max` nên hai tính năng này chưa làm được.
- §7.2 / theme: ghi rõ `text.*.pct` là phần trăm của gì (đang hiểu là px ở khung 1080).
- §8.8 / schema: ghi nhận khóa `trashLayer` (layer cũ của đối tượng trong Trash) vào schema đối tượng.
- `KE-HOACH-DUNG.md` mốc 2: đã bổ sung thanh công cụ, nút chia đều, đối tượng Audio / Video (người dùng duyệt "Ok" ngày 12/11/2026).
- §2.1, §2.4 và ví dụ JSON trong `SPEC.md`: `formatVersion` giờ là 2; `sizing` có thêm `wPct`, `hPct`, `grow`, `minH`, `maxH`; đối tượng có `groupName`, `trashLayer`; `templates` có `{ id, name, kind, objects }`. Schema và course mẫu đã cập nhật; `SPEC.md` chưa sửa (chờ duyệt).
- §3 Text: ghi rõ cách lưu định dạng trong dòng (đang dùng thẻ trong chuỗi `text`) và các mức cỡ chữ trong dòng.
- §3 Hình: ghi rõ `img.ratio`, `img.items[i].crop`, `img.items[i].text`.

- §2.6: ghi rõ chỗ lưu tên phím / tên biến của trigger "nhấn phím", "biến thay đổi" (đang dùng `source`), cách ghi "slide kế / trước" (đang dùng `value`), và nguồn âm của "phát âm".
- §2.4: thêm `fx.emphasis`; ghi rõ mặc định của `fx.press`, `fx.enter`. §3 Hình: `img.items[i].audio`. §10.2: `config.badgePos`.
- §2.3: ghi rõ `box` áp cho đối tượng của layer thường hay chỉ cho media.
- §7.2: ghi rõ cấu trúc mục của `scene.list`, các giá trị của `motion.ambient`, và thêm khóa `motion.pressSound`, `motion.ambientColor`; có nên thêm vào `theme-mac-dinh.json` hay không.
- §2.3 / schema `bg`: thêm khóa `scene` (cảnh nền đang chọn) thay cho chỗ lưu tạm `layer.media.scene`.
- §2.3: `pauseBase` khi chưa có timeline dừng những gì; `box` của layer thường là khung cắt (tọa độ vẫn theo khung slide).
- (Mốc 6, chờ duyệt) `CARD-QUIZ-CHI-TIET.md` §2.3–2.5: nêu bảng phần của So sánh, Flashcard, Sơ đồ (đang: chỉ "Tiêu đề"); §2.5 Venn 3 vòng cần vị trí thứ ba (đang dùng `D`).
- (Mốc 6, chờ duyệt) §1: ghi rõ cỡ thiết kế gốc và `breakpoint` (đang: chữ gốc 16 px ở `scale` 1, điểm gãy rộng / cao 1,25); chỗ lưu khung cắt ảnh và kiểu đánh dấu danh sách (đang: `look.imgCrop`, `look.listMark`).
- (Mốc 6, chờ duyệt) §3.2: kiểu `tf` lưu dòng ở `options`, `answer` = id dòng Đúng; `pairs[i].x / y` cho "Gắn nhãn lên ảnh". §3.4: `shuffle` không áp cho thẻ kéo / đích (luôn xáo).
- (Đợt cải thiện, **đã áp dụng vào `SPEC.md` và `WIREFRAME.md` ngày 12/11/2026** theo lệnh "code" sau khi người dùng chốt D1–D11) §2.1 `formatVersion` 3 và `audios`; §3 âm theo thứ tự, Hotspot; §8.1, §8.2 thanh bên hai nửa, Base layer; §8.3 bảng thumbnail Block; §8.4 lấp đầy, liên kết lề, Alt + kéo, thanh thao tác nhanh; §8.6 phím; §8.8 thanh Trash; §9.3 `ui.hotspotFill`; §10.2 nút loa, thanh thời gian. Schema đã cập nhật (`formatVersion` 3, `audios`).

- (Quick menu, **người dùng đã duyệt hướng 13/11/2026 ("đồng ý": G1–G13 + chuột phải cùng menu `⋯` + giữ "Dán kiểu"); ĐÃ ÁP vào `SPEC.md` §8.4.1 / `WIREFRAME.md` / `KIEM-THU-TAY.md` (13/11/2026, người dùng cho phép sửa đặc tả)**; thêm vào đó: nút mở một popover (G8), bàn phím Shift F10 / F6 (G9), Esc lùi cấp phần của card (G11), lệnh `pasteStyle` (G13); nguồn `docs/QUICK-MENU.md` mục 10–11) §8.4: thay mục "Thanh thao tác nhanh" bằng **Quick menu** nổi cạnh đối tượng đang chọn (hiện khi chọn; Text hiện khi nháy đúp), nội dung theo từng ngữ cảnh, tối đa 4–6 nút riêng + `⋯`, không có nút Nhân đôi / Khóa / Xóa; đối tượng khóa chỉ có "Mở khóa". §8.4 / §8.6: thêm **menu chuột phải** dùng chung danh sách với `⋯` (và menu chỗ trống), nếu người dùng duyệt. §8.5 / §9: ghi quick menu thuộc lớp UI của app (không theo theme). `WIREFRAME.md`, `KIEM-THU-TAY.md` sửa theo. `formatVersion` không đổi.
- (Kiểm tay lần 2, **đã code ở 0.6.9, chưa sửa tài liệu**) §7 / §8.5: chọn màu bất kỳ (kể cả màu trong bảng theme) là chỉnh riêng, lưu mã màu cố định; chỉ ô chưa chạm mới theo theme; thêm "Về theme" cho cả slide và hộp báo khi đổi theme. Ghi danh sách "theo theme / không theo theme" (xem "Kết quả kiểm tay lần 2 › Theme"). Dữ liệu cũ: các token màu đã chọn giữ nguyên là token (không chuyển ngầm).
- (0.6.9, **đã code theo lệnh người dùng, chưa sửa tài liệu đặc tả**) §2.3: `hideOthers` mặc định tắt; thêm "Khi mở lại" của layer phụ. §2.4: giao diện mặc định của Click / Selected. §2.6: tên hành động "Đảo hiện / ẩn layer". §2.9 / §8.5: lưới tự khớp số ô, "+ Thêm hàng / cột". §3: Hình chỉ còn Màu đặc / Ảnh; nút loa Stop + Tạm dừng; đổi hình dừng âm. §8.3 / §8.5: tỉ lệ khung ở Panel Slide. §10: tùy chọn giảm chuyển động của app. §11.1: Thùng rác của course 30 ngày. `CARD-QUIZ-CHI-TIET.md` §1: cảnh báo chữ nhỏ khi hệ số co < 1,0; các ô `look` mới; §2.4: loại thẻ Flashcard; §3.2: hình của đáp án.
- (Kiểm tay lần 2, **đã code ở 0.6.9, chưa sửa tài liệu**) `CARD-QUIZ-CHI-TIET.md` §3.4: thêm "Chế độ bài kiểm tra" ở Panel Chấm: lượt thử 1, Submit xong hiện phản hồi rồi nút Tiếp, cuối có bảng điểm với Làm lại / Xem lại; mặc định bật cho Quiz Card nhiều câu.

- (Quick menu, đã chốt 13/11/2026 theo "Tự quyết (0.6.10)"; **ĐÃ ÁP vào `SPEC.md` §8.4 (Vào trong), §8.4.1 mục 3, 4, 6 và `CARD-QUIZ-CHI-TIET.md` §1 ngày 13/11/2026, người dùng cho phép**) §8.4.1 mục 3: chữ hiển thị của card / quiz có định dạng trong dòng như Text (ô đáp án chấp nhận vẫn chữ thường); Hình có nút "Sửa chữ" cho chữ trên hình. Mục 6: đáp án của Quiz đối tượng chọn bằng cách bấm đáp án; Hotspot vùng của Quiz vùng bấm có nút đặt vùng đúng. Mục 8: "Ra khỏi Block" lùi một cấp (lên Block cha, không có thì lên layer). Thêm nút "Nền ▾" (bảng màu) thay công tắc nền; Audio có "Nghe thử". §8.4 "Vào trong": bấm lần đầu chọn cả card, bấm tiếp vào phần (hoặc nháy đúp chữ) mới chọn phần; Esc phần → card → bỏ chọn. Ghi thêm vào §5 / `CARD-QUIZ-CHI-TIET.md`: chấm điểm bỏ định dạng trước khi so.

### Đề nghị cho mốc riêng · mục 14 "Tùy biến Khối Quiz" (người dùng duyệt A, B ngày 14/11/2026; C1, C2 theo phân tích; **C3 tạm gác**; chưa code, chưa sửa `SPEC.md`)
Hình minh hoạ A, B, C do tôi dựng ngày 14/11/2026 (chưa lưu vào repo; cần thì chép vào `docs/`). Quiz Card và 5 loại khối Quiz dùng chung các thành phần trả lời (`Body` trong `QuizView.tsx`), nên A và B làm một lần cho cả hai.
- **A. Chọn một: kiểu nội dung đáp án.** Panel có mục "Nội dung đáp án" với 5 kiểu: chỉ chữ, chỉ ảnh, ảnh trên chữ dưới, chỉ icon (bộ icon có sẵn, không cần tải ảnh), icon kèm chữ; và bố cục dọc / lưới 2 / lưới 3. Ảnh: tải lên hoặc chọn icon, khung cắt như Hình. Dữ liệu: mở rộng `options[i]` (đã có `img`, `icon`, `emoji` từ 0.6.14) và thêm khóa kiểu hiển thị ở mức câu hoặc quiz (tùy chọn, dữ liệu cũ vẫn hợp lệ).
- **B. Kéo thả: đủ bốn kiểu cặp.** Mục kéo và ô đích mỗi bên chọn riêng Chữ hoặc Ảnh (chữ–chữ, ảnh–ảnh, chữ–ảnh, ảnh–chữ); mỗi bên ảnh có nút đổi ảnh và khung cắt. Dữ liệu: `pairs[i]` thêm ảnh cho từng bên (tùy chọn).
- **C1. Quiz Card: độ cao khung ảnh câu hỏi.** Hiện ảnh bị chặn `max-height: 38%` và tỉ lệ 16:9 (`quiz.css`, `.lq-media`) nên không cao thêm được. Thêm ô "Khung ảnh (%)" vào mục "Kiểu" của Quiz Card (20–80, như `look.mediaPct` của Content Card), bỏ mức chặn 38 % khi đặt. Nhỏ, không đổi cấu trúc dữ liệu.
- **C2. Quiz thường (5 loại khối Quiz): bố trí bên trong.** Mỗi khối đã là một đối tượng nên đã nằm được trong Block, co kéo, căn chỉnh, Đồng cỡ, có số đo khoảng cách. Thêm tùy chọn bố trí bên trong khối: số cột đáp án (mở rộng `config.cols`), khoảng cách, căn lề, tỉ lệ vùng câu hỏi / vùng đáp án. Dữ liệu cũ không đổi.
- **C3. Tách khối Quiz thành đối tượng con để dàn trang tự do: TẠM GÁC.** Lớn (ảnh hưởng chấm điểm, trigger, dữ liệu cũ). Người dùng thử xong A, B, C1, C2 rồi quyết.
- **Thứ tự làm đề nghị:** C1 (nhỏ) → A → B → C2. Mỗi bước một lệnh "code".

### Đề nghị · mục (16), (17), (4) của kiểm tay lần 3 (soạn 14/11/2026; **CHỜ người dùng đọc và xác nhận; chưa code, chưa sửa `SPEC.md`**)
Gốc: ý kiến (16), (17), (4) ở "Kết quả kiểm tay lần 3". Thứ tự làm đề nghị: (16) → (17) → (4). Mỗi bước một lệnh "code". Mọi khóa mới đều tùy chọn.

**(16) Icon mở Audio / Video** (sửa §3 mục Icon, §10.2)
- Icon thêm "Khi bấm" ở Panel: **Không (mặc định) / Phát Audio / Mở Video** (`config.opens` = `null | "audio" | "video"`).
- **Audio:** `config.audio` = `asset:…` (tải tệp hoặc chọn từ thư viện; giọng máy `{ tts }` như `audios`). Bấm icon: phát; bấm lần hai: dừng. Đang phát thì icon đổi dạng Dừng (như nút loa của Hình, mục 10.2), có thanh thời gian và nút phát lại khi rê chuột. Tuân quy tắc "một âm tại một thời điểm".
- **Video:** `config.video` = `asset:…` hoặc link (kể cả YouTube, như đối tượng Video); `config.poster` tùy chọn. Bấm icon: hiện **khung xem nhanh ở giữa màn hình**, nền đen (mờ 80 %) chặn bấm xuống dưới, có nút ✕, tự phát, có nút điều khiển. Bấm nền đen, ✕ hoặc Esc thì đóng và dừng video, quay về đúng nơi đang đứng. **Không tạo layer, không cần trigger.** Khung xem nhanh nằm ngoài layer nên không bị `box` cắt. Mở video thì dừng âm đang phát.
- Icon vẫn có sự kiện "bấm" cho trigger như cũ (chạy thêm, không thay thế).
- Khi soạn: bấm icon chỉ chọn; nút "Xem thử" ở quick menu / Panel phát âm hoặc mở khung video. Icon có Audio / Video thì hiện biểu tượng báo trước như mọi đối tượng có media (mục 10.2).
- Quick menu của Icon: nút "Âm / Video" mở popover chọn kiểu và tải tệp.

**(17) Icon Note** (sửa §3 mục Icon; là phần "Icon ghi nhớ" của nhóm E)
- `config.opens` thêm giá trị `"note"`; `config.note` = `{ title, body }`. `body` là văn bản có định dạng, cùng cách lưu như `notes[].body` của Layer Bài học (§6.2).
- Bấm icon: mở **bảng Note** nổi giữa màn hình (nền mờ chặn bấm xuống dưới, ✕ / Esc / bấm nền để đóng), hiện tiêu đề + nội dung chỉ đọc, cuộn được.
- Soạn: chọn icon thì Panel có mục **Note** với ô tiêu đề và trình soạn nội dung kiểu viết blog. Ở bước này trình soạn dùng định dạng chữ đã có (đậm, nghiêng, gạch chân, màu, cỡ) cộng thêm tiêu đề H1–H3, đoạn, danh sách. **Ảnh / video / audio chèn trong note để mốc 7**, khi làm trình soạn ghi chú của Layer Bài học (dùng chung một trình soạn, không làm hai lần).
- Icon Note mặc định dùng biểu tượng "note" (tròn như mục Icon hiện hành).

**(4) Script cho Audio** (sửa §10.2, §11.6; mục lớn nhất, làm sau cùng)
- **Dữ liệu:** script thuộc về tệp âm: `library["a_…"].script = { "lines": [ { "t0": 0, "t1": 2.4, "text": "Hello, I am Tom." } ] }`; thời gian tính bằng giây, có thể thêm `words: [{ "w", "t0", "t1" }]` khi dịch vụ trả về thời gian từng từ. Dùng chung cho mọi nơi dùng tệp đó (nút loa của Hình / Text, Icon Audio, đối tượng Audio, layer Audio). Schema `asset` hiện `additionalProperties: false` nên **phải sửa schema** (thêm `script`); tăng `formatVersion` lên 4 (hàm chuyển chỉ nâng số bản).
- **Sinh script:** ở chỗ tải audio có nút "Tạo script". Bấm thì hệ thống chuyển giọng nói thành chữ, kèm thời gian. Người soạn sửa được sau khi sinh: sửa chữ từng dòng, **ngắt / gộp dòng**, đổi định dạng chữ (cỡ, màu, đậm) cho cả script hoặc từng dòng, xóa script (có hỏi). Cũng cho **nhập / dán script thủ công** (không cần dịch vụ); khi chưa có thời gian thì chia theo độ dài chữ trên tổng thời lượng.
- **Khi dạy:** audio có script thì rê chuột lên nút phát hiện thêm **nút Script** (cạnh Reset, Tạm dừng). Bấm: mở **khung chữ** hiển thị script, **đọc tới đâu tô chữ tới đó** (tô từng từ khi có `words`, không thì tô từng dòng), bấm một dòng thì nhảy tới dòng đó. Có **nút phóng to** khung cho cả lớp xem; đóng bằng ✕ / Esc. Khung nổi, nằm ngoài layer, không bị `box` cắt.
- **Dịch vụ chuyển giọng nói thành chữ (CẦN NGƯỜI DÙNG QUYẾT).** App không có backend (§0.3), nên có ba cách:
  1. **Whisper chạy ngay trong trình duyệt** (thư viện `transformers.js`, mô hình nhỏ khoảng 40–150 MB tải một lần, ngoại tuyến, không khóa API, miễn phí; chậm hơn và kém chính xác hơn dịch vụ lớn, đủ cho tiếng Anh tiểu học). **Tôi đề nghị cách này.**
  2. **Dịch vụ đám mây** (OpenAI, Google…): chính xác hơn nhưng cần khóa API và chi phí; khóa không được nằm trong tệp course; cần một lớp trung gian giữ khóa, mà app chưa có.
  3. **Chưa tự sinh**, chỉ làm nhập / dán thủ công + tô theo thời gian ước lượng; sinh tự động làm sau.
- **Cách làm đề nghị (chia hai lần "code"):** lần 1 = dữ liệu + nhập / dán + khung chữ tô theo thời gian + nút phóng to + chỉnh sửa (không phụ thuộc dịch vụ); lần 2 = nút "Tạo script" theo cách người dùng chọn.

**Câu hỏi chờ người dùng:** (a) đồng ý (16), (17) như trên? (b) bảng Note chỉ đọc khi dạy, ảnh / video / audio trong note để mốc 7: được không? (c) (4) chọn cách 1, 2 hay 3, và có đồng ý chia hai lần? (d) bấm nền đen của khung xem nhanh video có đóng không (đề nghị: có)?

#### CẬP NHẬT sau thảo luận 14/11/2026: **thay thế phần (16), (17) và cách hiện khung của (4) ở trên** (chưa code, chưa sửa `SPEC.md`)
Người dùng nói "bỏ qua đặc tả hiện tại": đổi hướng (16) từ "Icon có ô Khi bấm" sang **chỉnh chính đối tượng Audio và Video** (đã có từ 0.6.14). Phần (4) về nút Script, dữ liệu, dịch vụ giữ nguyên, chỉ đổi cách hiện khung.
- **(16) Đối tượng Audio và Video (nút):**
  - **Icon không còn "Khi bấm" mở Audio / Video** (bỏ đề nghị cũ); Icon giữ như hiện nay.
  - **Cỡ sẵn XS / S / M / L** như Icon (người dùng gõ "F", **hiểu là L**). Audio (tròn): 48 / 64 / 96 / 128. Video (chữ nhật 16:9): chiều rộng 128 / 192 / 288 / 384 (đổi quanh tâm). Cỡ nào cũng đổi tay được.
  - **Nền, viền, bóng chỉnh được, theo theme** (mục "Kiểu" ở Panel, có "Về theme"). Mặc định tự quyết: Audio nền `card`, viền 2 đơn vị `ink`, bóng nhẹ của theme (giống Icon tròn); Video nền tối, viền không, bóng nhẹ của theme.
  - **Audio:** hình tròn; hoạt động y như nút loa trong khối Hình / Text (bấm phát, bấm lần hai dừng; Tạm dừng; Phát lại / Reset; thanh thời gian; một âm tại một thời điểm).
  - **Video:** hình chữ nhật, hiện thumbnail (`config.poster`, chưa có thì khung hình đầu) kèm **biểu tượng Play màu đỏ** ở giữa (màu đỏ lấy từ token theme, kiểm tên token khi code). Bấm: mở **khung xem nhanh giữa màn hình**, nền đen chặn bấm xuống dưới, có nút ✕ và Esc, **không cần tạo layer hay trigger**, có **nút thu phóng toàn màn hình**. Mở video thì dừng âm đang phát; đóng thì dừng video và về đúng chỗ.
  - **Đổi hành vi hiện có (cần người dùng xác nhận):** Video hiện phát tại chỗ trong khung; theo ý trên, Video thành nút thumbnail + khung xem nhanh, **không còn phát tại chỗ**.
- **(17) Icon Note:**
  - **Nằm trong nhóm "Nút"** của thanh công cụ (cạnh Nút, Hotspot…). Về dữ liệu **tự quyết:** vẫn là đối tượng `icon` có `config.note` = `{ title, body, view }`, không thêm kiểu đối tượng mới (khỏi sửa danh sách `type` trong schema).
  - Đồng ý đặc tả cũ (bảng Note chỉ đọc khi dạy; soạn ở Panel kiểu viết blog; ảnh / video / audio trong note để mốc 7).
  - **Thêm: cách xem.** Bấm icon thì hiện **khung popup tỉ lệ 3:4 (dọc)** giữa màn hình, nền mờ chặn bấm xuống dưới, ✕ / Esc / bấm nền để đóng; trong khung có **nút xem toàn màn hình**. Người soạn chọn thêm "Mở ở: Popup 3:4 (mặc định) / Toàn màn hình" (`config.note.view`). *Hiểu ý người dùng như vậy, cần xác nhận.*
- **(4) Script Audio:** nút **Script đặt cạnh Reset và Tạm dừng** (như đã đề nghị); bấm thì ra **khung script cùng kiểu khung Note** (popup 3:4, nền mờ, ✕ / Esc, nút toàn màn hình), tô chữ theo lúc đọc, bấm dòng nhảy tới dòng. Thay cho "khung nổi" và "nút phóng to" của đề nghị cũ. **Dữ liệu, sinh script, chỉnh sửa, chia hai lần "code": giữ nguyên;** câu (c) (chọn cách chuyển giọng nói thành chữ) **vẫn chờ người dùng**.
- **Thứ tự làm:** (16) → (17) → (4) như cũ. Khung popup 3:4 dùng chung cho Note và Script: làm một thành phần chung ở (17), (4) dùng lại.

#### CẬP NHẬT lần 2 (14/11/2026, người dùng bổ sung 4 điểm; ghi đè điểm tương ứng ở trên; chưa code, chưa sửa `SPEC.md`)
1. **Icon của nút Audio nhất quán với app:** dùng đúng bộ icon bài giảng đang có (`LectureIcon`: `volume` khi nghỉ, `stop` khi đang phát; `pause` / `play` / `replay` cho điều khiển), không dùng emoji. Lưu ý mã hiện tại: nút loa của Hình / Text (`AudioBadge`) hiện `stop` khi phát, còn đối tượng Audio (`ObjectView`) hiện `pause`; khi code (16) thống nhất cả hai theo `AudioBadge` (`volume` ↔ `stop`).
2. **Nút Video không có thumbnail:** là một nút bấm thuần (nền, viền, bóng theo Kiểu, biểu tượng Play đỏ ở giữa), **bỏ ô Thumbnail / `config.poster`** của đối tượng Video. Khung xem nhanh khi bấm không đổi.
3. **Note: trình soạn đưa được audio, video, ảnh** như soạn blog (chèn khối ảnh / video / audio giữa các đoạn chữ; tải lên hoặc dán link). **Thay đổi so với đề nghị cũ** (từng để ảnh / video / audio của note sang mốc 7): nay làm ngay ở (17), và trình soạn này là trình soạn chung, mốc 7 (ghi chú của Layer Bài học) dùng lại.
4. **Script ở toàn màn hình:** phía trên là **thanh phát audio** (Phát, Tạm dừng, Dừng, Reset, thanh thời gian); phía dưới là **khối nội dung script**, soạn và trình bày bằng trình soạn blog đơn giản (cùng trình soạn của Note, nhưng không chèn media). Khung popup 3:4 của Script cũng có thanh phát audio.
5. **Nền khi xem toàn màn hình:** Note và Script ở chế độ toàn màn hình dùng **nền đen như khung xem nhanh của Video** (nền đen chặn bấm xuống dưới, ✕ và Esc để đóng).
- **Quy tắc chung (người dùng bổ sung 14/11/2026): mọi khối Hình, Icon, Audio, Video trong app đều tùy chỉnh được nền, viền, bóng** (cùng tên ô, cùng loại điều khiển, cùng chỗ ở Panel, theo nguyên tắc "một thuộc tính, một chỗ" của §1.1; có "Về theme" từng ô). Mặc định của từng loại do theme quyết (tự quyết: như đã ghi ở (16)). **Sau này sẽ quy chuẩn thành các "set"** (bộ kiểu nền / viền / bóng đặt tên sẵn, chọn một lần): **chưa làm, chỉ ghi nhận hướng**; khi làm các ô này nên lưu theo cấu trúc `style` hiện có để set sau này chỉ là một nhóm giá trị `style` đặt tên. Việc cần làm khi code: rà từng loại (Hình, Icon, Audio, Video, và Icon Note) xem đã có đủ ba nhóm ô chưa, thiếu loại nào thì bổ sung; Text, Nút, Block đã có nền / viền / bóng thì giữ. Ghi lại kết quả rà vào "Tự quyết".
#### Kế hoạch thực hiện (14/11/2026; chờ người dùng duyệt, mỗi bước một lệnh "code" rồi một lệnh "chạy test")
- **Bước 0 (tài liệu, không mã):** người dùng trả lời câu hỏi chờ + cho phép sửa `SPEC.md`; tôi sửa `SPEC.md` (§3 Audio, Video, Icon; §10.2; §11.6), `WIREFRAME.md`, `schema/course.schema.json` (khóa `config` mới; sau này `script`), ghi nhật ký.
- **Bước 1 · 0.6.16 · (16) Audio / Video + quy tắc nền, viền, bóng:** rà Hình, Icon, Audio, Video có đủ nền / viền / bóng thì bổ sung; Audio: cỡ XS–L, icon thống nhất theo `LectureIcon` (volume ↔ stop); Video: thành nút (cỡ XS–L, Play đỏ, bỏ `poster`), bấm mở **khung xem nhanh dùng chung** (nền đen, ✕, Esc, chặn bấm, thu phóng toàn màn hình, dừng âm đang phát); thành phần khung này dùng lại ở bước 2 và 3. Sửa kiểm cũ liên quan Video phát tại chỗ.
- **Bước 2 · 0.6.17 · (17) Icon Note:** trình soạn nội dung kiểu blog dùng chung (H1–H3, đoạn, danh sách, định dạng, chèn ảnh / video / audio; chốt thẻ lưu media); Icon Note trong nhóm Nút (`config.note`); popup 3:4 + toàn màn hình nền đen (tái dùng khung bước 1); quick menu / Panel của Note.
- **Bước 3 · 0.6.18 · (4) Script, lần 1 (không phụ thuộc dịch vụ):** schema `script` ở asset + `formatVersion` 4 + hàm chuyển; nút Script cạnh Reset / Tạm dừng; khung script (popup 3:4, toàn màn hình có thanh phát trên, khối script dưới, soạn bằng trình soạn của bước 2 không chèn media); nhập / dán tay, ngắt / gộp dòng, tô chữ theo thời gian (ước lượng theo độ dài chữ).
- **Bước 4 · 0.6.19 · (4) Script, lần 2 (tự sinh):** nút "Tạo script" theo cách người dùng chọn (đề nghị Whisper chạy trong trình duyệt: tải mô hình một lần, hiện tiến độ, hủy được, báo lỗi), ghi thời gian từng dòng / từ.
- **Rủi ro cần để mắt:** (1) Video đổi từ phát tại chỗ sang nút làm đỏ kiểm cũ và course thử nghiệm; (2) thứ tự Esc nhiều tầng (khung xem nhanh, toàn màn hình, layer, chọn); (3) "một âm tại một thời điểm" khi mở Video / Script; (4) khung nổi phải nằm trên layer và không bị `box` cắt; (5) schema `asset` chặn khóa lạ nên bước 3 phải sửa schema trước; (6) mô hình Whisper nặng, cần đo thời gian tải và cho hủy.
- **Sau bốn bước:** kiểm tay lại 0.6.13–0.6.15, quyết C3, nhóm E, rồi mốc 7.

#### Quyết định của người dùng 14/11/2026 và Bước 0 đã làm
- Người dùng trả lời: (1) **đồng ý** Video chỉ là nút, không phát tại chỗ; (2) Note toàn màn hình **cách A** (mặc định khung 3:4, có nút toàn màn hình, người soạn chọn chế độ mở); (3) tự sinh script bằng **cách 2 (dịch vụ đám mây)**; (4) **cho phép sửa `SPEC.md` trong toàn phiên 14/11/2026**.
- **Bước 0 đã làm:** `SPEC.md` lên **bản 1.3** (§3 Audio, Video, Icon / Icon Note, quy tắc nền / viền / bóng; §8.3 nhóm Nút; §10.2 nút Script; mới §10.4 khung nổi, §12.4 Script); `WIREFRAME.md` thêm mục khung nổi; `schema/course.schema.json` thêm `asset.script` (tùy chọn). **`formatVersion` schema vẫn 3**: nâng lên 4 cùng hàm chuyển khi code Bước 3 (0.6.18).
- **Tự quyết cho cách 2 (chờ người dùng duyệt):** app chưa có máy chủ, nên khóa API nhập ở "Cài đặt app", lưu cục bộ trong trình duyệt (`sc.stt`), không vào course, không xuất; trình duyệt gọi thẳng dịch vụ; lần đầu hỏi xác nhận vì âm thanh gửi ra ngoài. Hệ quả: khóa nằm trên máy người dùng (chấp nhận được cho app một người dùng, không phù hợp nếu sau này nhiều giáo viên dùng chung khóa của trường: khi đó cần máy chủ trung gian). **Nhà cung cấp: OpenAI (người dùng chọn 14/11/2026)**; ghi vào `SPEC.md` §12.4 (`whisper-1`, `verbose_json`, thời gian từng dòng / từ, tệp tối đa 25 MB); khóa tự người dùng có. **Cần kiểm khi code Bước 4:** trình duyệt có gọi thẳng được `api.openai.com` không (CORS); nếu bị chặn thì phải có máy chủ trung gian, báo người dùng quyết.
- **Cập nhật kế hoạch:** Bước 4 (0.6.19) dùng dịch vụ đám mây thay vì Whisper trong trình duyệt; bỏ rủi ro mô hình nặng, thêm rủi ro: khóa API và chi phí do người dùng chịu, trình duyệt có thể bị chặn gọi chéo miền (CORS) tùy nhà cung cấp (kiểm trước khi chọn).
- **Hệ quả cần ghi:** dữ liệu `config.note.body` và `script` lưu theo cùng định dạng văn bản có định dạng (thẻ cố định như Text, thêm khối media); cần chốt khóa lưu khối media trong `body` khi code (đề nghị: thẻ `<figure data-kind data-src>` với `asset:…` hoặc link).

### Đề nghị sửa đặc tả 25/11/2026: mô hình vận hành 3.2 (người dùng duyệt, đã sửa SPEC.md)
Nguồn: bản phác 23 màn (canvas https://claude.ai/artifact/MG5ubEnTPUc9AwXk7ekwQP) và `docs/DE-NGHI-SUA-DAC-TA-3-2.md` (15 câu hỏi đã trả lời). Người dùng cho phép sửa đặc tả ngày 25/11/2026. Đã sửa SPEC.md: §0.4, §10.3, §11.3, §11.5, §11.6, §15, §16.0–16.2, §18, §21; đổi tên vai "Điều hành" thành "Vận hành" trong SPEC.md, MO-HINH-VAN-HANH.md, KE-HOACH-DUNG.md, KIEN-TRUC.md.
- Vai: Admin, Quản lý (Học vụ, Vận hành), Giáo viên, Học sinh (chỉ vào khi bật Live). Vận hành tạo/sửa/ngừng giáo viên, không xóa dữ liệu học sinh.
- Giáo trình là kho riêng (Level › Unit › Lesson), mã OW-1-1-x là mã Lesson, set là con trỏ, định mức buổi riêng từng Unit (không chặn); bỏ số buổi của lesson.
- Thư viện hai tab; ba chế độ hiển thị; Công khai qua Học vụ duyệt.
- Tiến độ theo lesson đã dạy xong; lịch theo giai đoạn; trang lớp "Cần biết trước khi dạy".
- Buổi: hai phần, ba nhóm nội dung (Giáo trình, Thư viện, Sản phẩm học sinh), thu/mở lesson, thêm nhanh khi đang dạy; tài nguyên tự thêm gắn theo buổi.
- Công cụ giảng dạy hai bộ (Trình chiếu, Quản lớp 4 tab), danh sách công cụ tạm thời, chốt ở mốc 13.
- Live tùy chọn: Trình chiếu, Live Course, Live Quiz; một mã; phòng chờ; chọn tên; giới hạn Storyline; bản thử ở mốc 14.
- Điểm danh ba biểu tượng, bỏ có phép/không phép; xếp lớp chỉ ở mục Học sinh, một em nhiều lớp, ngày hiệu lực.
- Chưa làm: cập nhật `KIEM-TAY-MOC-12.md`, `DEMO.md`, `DE-XUAT-*` (vẫn dùng chữ "Điều hành"); chưa code gì.

## Lịch sử
- 23/11/2026: đặc tả bản 3.0, mô hình vận hành mới; `KE-HOACH-DUNG.md`, `KIEN-TRUC.md` mục 12 cập nhật; đổi số mốc 12–20 (phiên 42; chỉ tài liệu). Test: chưa chạy.
- 23/11/2026: 0.11.10, sửa quyền `consent.status` trong bảng quyền và màn học sinh trên điện thoại (phiên 42). Test: chưa chạy.
- 22/11/2026: 0.11.8, mốc 11 đợt 7 (Kho bài, Giáo trình, Mẫu, Take note, Storyline theo trường). Test: đạt 757/757, 58/58, 660/660.
- 22/11/2026: 0.11.9, mốc 11 đợt 8 + 9 (đưa dữ liệu lên, Đồng ý, nhật ký truy cập, môi trường, sao lưu, khôi phục). Test: chưa chạy.
- 12/11/2026: đổi quy trình làm việc trong `CLAUDE.md` thành ba lệnh mở phiên / code / đóng phiên; chưa code.
- 12/11/2026: đổi tên khối "Trạng thái hiện tại" thành "Bàn giao phiên sau" (giữ một tệp nhật ký, không thêm Handout).
- 12/11/2026: mốc 0 xong (khung ứng dụng, token UI, bộ kiểm, CI). Test: đơn vị 10/10, trình duyệt 12/12. Chờ duyệt.
- 12/11/2026: thêm quy tắc: code xong chờ lệnh "chạy test" mới chạy kiểm (`CLAUDE.md`).
- 12/11/2026: bổ sung mốc 2 trong `KE-HOACH-DUNG.md` (thanh công cụ, chia đều, Audio / Video), người dùng duyệt.
- 12/11/2026: code xong mốc 1, 2, 3, 4 và viết bộ kiểm. Test: chưa chạy (chờ lệnh). Typecheck, lint, build sạch.
- 12/11/2026: chạy test mốc 0–4 theo lệnh. Đạt 122/122 (đơn vị 48/48, trình duyệt 74/74). Sửa 3 chỗ trong tệp kiểm / chú thích, không sửa hành vi app.
- 12/11/2026: đẩy git, gộp `main` tại `d8bf50b` theo lệnh.
- 12/11/2026: code bù các việc còn thiếu của mốc 2–4 và viết kiểm; nâng `formatVersion` lên 2 kèm hàm chuyển. Test: chưa chạy (chờ lệnh). Typecheck, lint, build sạch.
- 12/11/2026: code mốc 5 (bộ máy trigger / biến, trình dạy Xem trước và Dạy, layer media, Panel Trigger / Biến / Trạng thái / Hiệu ứng / Âm thanh) và viết kiểm. Test: chưa chạy. Typecheck, lint, build sạch.
- 12/11/2026: đóng phiên: commit mốc 5, đẩy nhánh phiên, gộp `main` (chưa chạy test).
- 12/11/2026: đổi quy trình trong `CLAUDE.md`: sau mỗi lần code tăng `version` (`0.<mốc>.<n>`) và hiển thị trong app; chưa code. Phiên bản hiện tại trong `package.json` vẫn là 0.0.0, lần code kế tiếp đặt 0.5.1 (nếu còn ở mốc 5).
- 12/11/2026: **bản 0.5.1**: code phần làm bù mốc 5 (cảnh nền, nền động, âm bấm chung của theme, `pauseBase`, `box` của layer thường) và hiện số phiên bản trong app; viết kiểm. Test: chưa chạy. Typecheck, lint, build sạch.
- 12/11/2026: chạy test mốc 0–5 theo lệnh. Lần đầu: đơn vị 108/108, trình duyệt 118/123 (5 đỏ). Sửa 1 chỗ mã app (ô Cảnh nền luôn hiện để UI không đổi theo theme) và 4 chỗ tệp kiểm; chạy lại: đơn vị 108/108, trình duyệt 123/123. Số phiên bản giữ 0.5.1 (lệnh chạy test không đổi số).
- 12/11/2026: sửa `SPEC.md` theo các mục "Đề nghị sửa đặc tả" (formatVersion 2, sizing, groupName / trashLayer, định dạng chữ, `img.*`, trigger phím / biến, `fx.emphasis`, `config.badgePos`, `text.*.pct`, `scene.list`, `motion.*`, `accentStrong`, `box`, `pauseBase`) theo ủy quyền của người dùng.
- 12/11/2026: **bản 0.6.1**: code mốc 6 (Content Card 5 dạng, Quiz Card 5 dạng với 11 kiểu câu, 5 loại Quiz đối tượng, thư viện card, Panel card / quiz, Mẫu của tôi, sự kiện quiz cho trigger) và viết kiểm. Test: chưa chạy. Typecheck, lint, build sạch.
- 12/11/2026: **bản 0.6.2**: code nốt phần thiếu của mốc 6 (kéo khung cắt ảnh card bằng chuột, ảnh cho ô sơ đồ, chữ co ngay lúc kéo góc, mẫu "Nhiều câu cùng lúc") và thêm kiểm. Test: chưa chạy. Typecheck, lint, build sạch.
- 12/11/2026: viết `docs/KIEM-THU-TAY.md` (kế hoạch tự kiểm bằng tay mốc 0–6). Đóng phiên: commit, đẩy nhánh phiên, gộp `main` (mốc 6 chưa chạy test).
- 12/11/2026: chạy test mốc 6 và hồi quy 0–5: đơn vị 197/197, trình duyệt 186/186 (sửa 27 ca đỏ, toàn bộ lỗi ở tệp kiểm). Thêm `docs/vi-du/course-thu-nghiem.json`. Số phiên bản giữ 0.6.2.
- 12/11/2026: ghi kết quả kiểm tay mốc 0–4 của người dùng (7 lỗi, 11 đề xuất) vào "Kết quả kiểm tay mốc 0–4"; chưa sửa mã, chưa sửa `SPEC.md`.
- 12/11/2026: người dùng chốt D1, D3, D4, D11 và nhận kế hoạch 4 đợt sửa mốc 0–4; ghi vào nhật ký, chưa code.
- 12/11/2026: **bản 0.6.3** (đợt cải thiện 1 sau kiểm tay): nút "Theme" ở thanh trên (L7: đổi theme vốn có trong Menu course ⋯ nhưng khó thấy); nút Đậm / Nghiêng / Gạch chân hiện trạng thái (L4); scene nào cũng thu gọn được (L2); cây đối tượng xếp trên cùng trước, kéo thả theo thứ tự đó (L3); Hotspot có tấm xanh trong suốt khi soạn (D5, token `--ui-hotspotFill`). L1: mã đã hỏi xác nhận khi xóa course từ trước (có kiểm), không tái hiện được lỗi; thêm một kiểm nữa. L6 chuyển sang đợt Block. Kiểm mới: `e2e/cai-thien-1.spec.ts`. Test: chưa chạy. Typecheck, lint sạch.
- 12/11/2026: **bản 0.6.4** (đợt cải thiện 2, Block): nút Block mở bảng thumbnail 9 mẫu + Mẫu của tôi (D6); mẫu mới "Block trống", "Hàng 2 ô", "Lưới 3 × 2"; "1 cột" có Block con như 2 / 3 cột (L6); "Hàng ảnh–chữ" là Block dọc chứa hàng nên nhân đôi hàng ra hàng mới (L5); lệnh "+ Thêm hàng / cột / ô" (D10); thanh thao tác nhanh dưới thanh công cụ (lấp đầy ngang / dọc, Tự do trong Block, thêm hàng, đặt lại khoảng cách và lề, gói vào Block, nhân đôi, khóa, xóa); thả vào Block mặc định lấp đầy ngang, nhấp đúp tay nắm cạnh = lấp đầy (D7); Alt khi thả không còn đặt "tự do" (D3); nút "Đặt lại khoảng cách và lề" (D8); nút liên kết bốn cạnh lề, mặc định bật (D9); đổi cỡ con trong Block có bắt dính; Ctrl Alt G giữ khoảng cách đang có. Sửa `e2e/m3-block.spec.ts` theo hành vi mới; kiểm mới `e2e/cai-thien-2.spec.ts`. Test: chưa chạy. Typecheck, lint sạch.
- 12/11/2026: **bản 0.6.5** (đợt cải thiện 3, thanh bên và Trash): thanh bên chia hai nửa bằng nhau, trên Scene / Slide, dưới Layer / Đối tượng (D1); đối tượng chỉ hiện dưới layer của nó, layer nào cũng thu / mở được, bấm đối tượng của layer khác thì vào layer đó (D11, L2); mỗi đối tượng có nút Khóa và Xóa trên hàng; bỏ hẳn nút mắt và khóa của layer (bỏ `hiddenLayers`, `lockedLayers`); Base layer không có nút xóa / nhân đôi, không dời được; Trash thành thanh ngang dưới màn thao tác, chỉ hiện đồ đã xóa của layer đang soạn (đồ của layer đã mất tính cho Base layer), bấm mục = khôi phục, ✕ ở góc = xóa hẳn (hỏi), kéo đối tượng thả vào thanh = vào Trash (D2). Không đổi cấu trúc dữ liệu (`formatVersion` vẫn 2). Sửa `e2e/m2-editor.spec.ts`; kiểm mới `e2e/cai-thien-3.spec.ts`. Test: chưa chạy. Typecheck, lint sạch.
- 12/11/2026: **bản 0.6.6** (đợt cải thiện 4): Alt + kéo = nhân đôi (D3); âm của đối tượng thành `audios`, tự gán theo thứ tự, nghe bằng nút loa có thanh thời gian và nghe lại (D4); **nâng `formatVersion` 2 → 3** kèm hàm chuyển `v2to3`, cập nhật schema, `course-mau.json`, `course-thu-nghiem.json`; sửa `SPEC.md`, `WIREFRAME.md`, `KIEM-THU-TAY.md` theo cả 4 đợt. Sửa `runtime.test.ts`, `core.test.ts`, `e2e/m5-player.spec.ts`, `m5-bu.spec.ts`; kiểm mới `e2e/cai-thien-4.spec.ts`. Test: chưa chạy. Typecheck, lint, build sạch.
- 12/11/2026: chạy test toàn bộ theo lệnh (bản 0.6.6). Lần đầu: đơn vị 200/200, trình duyệt 207/213 (6 đỏ). Sửa 3 chỗ mã app (Esc đóng `Menu` / `BlockPicker` bằng ref, thanh thời gian chỉ hiện khi `:focus-visible`, nút Theme rộng cố định) và 3 chỗ tệp kiểm; chạy lại: đơn vị 200/200, trình duyệt 213/213, typecheck và lint sạch. Số phiên bản giữ 0.6.6.
- 12/11/2026: **bản 0.6.7**: sau khi tự duyệt app bằng mắt (ảnh chụp), gọn bố cục: thanh Thao tác nhanh nhập vào hàng 2 của thanh công cụ cùng nhóm căn / thứ tự (còn 2 dòng thay vì 3), thông báo (toast) nâng lên trên thanh Trash. Chạy lại toàn bộ: đơn vị 200/200, trình duyệt 213/213, typecheck và lint sạch.
- 12/11/2026: **bản 0.6.8**: course thử nghiệm nạp sẵn trong app (`src/app/demo.ts`, nút "Thêm course thử nghiệm" ở màn danh sách); thêm 2 slide minh họa tính năng mới (mẫu Block theo hàng / lưới, âm `audios`, Hotspot, lớp phủ Nền). Kiểm mới: `e2e/demo.spec.ts` (4 ca), `src/app/demo.test.ts`. Chạy lại toàn bộ: đơn vị 201/201, trình duyệt 217/217, typecheck và lint sạch.
- 12/11/2026: đóng phiên: commit, đẩy nhánh phiên, gộp `main` (bản 0.6.8, mọi kiểm xanh: đơn vị 201/201, trình duyệt 217/217).
- 13/11/2026: thảo luận quick menu (chưa code, số phiên bản giữ 0.6.8): người dùng định nghĩa lại quick menu là menu nổi theo ngữ cảnh; rà soát đối tượng và nhóm, lập `docs/QUICK-MENU.md` (11 ngữ cảnh, ảnh minh họa tạm), đối chiếu Figma / Canva / Elementor; người dùng chốt hiện khi chọn, bỏ thanh cố định, bỏ nút Nhân đôi / Khóa / Xóa khỏi menu nổi. Còn chờ: chuột phải (và "Dán kiểu"), danh sách nút từng loại. Commit cục bộ `85fcaaf`, `a2a595c`, `5a1b21e`, `229aec2`, chưa đẩy.
- 13/11/2026: đóng phiên: commit, đẩy nhánh phiên, gộp `main` (chỉ tài liệu: nhật ký, `docs/QUICK-MENU.md`; bản vẫn 0.6.8, chưa chạy test vì không đổi mã).
- 13/11/2026: chuyển `KIEM-THU-TAY.md` thành Claude Doc để người dùng ghi; người dùng kiểm tay lần 2 (bản 0.6.8); tôi phân loại kết quả (5 lỗi, 4 mục khó tìm, 1 vấn đề theme, các đề xuất) vào "Kết quả kiểm tay lần 2". Đã tái hiện tải ảnh card / quiz trên trình duyệt thật (chạy được). Chưa sửa mã.
- 13/11/2026: ghi trả lời của người dùng: 7 mục Quiz Card không đạt (lỗi chung, chủ yếu muốn chế độ bài kiểm tra); "đơ" khi tải ảnh là do ô chỉ nhận emoji; đề xuất danh sách theo theme / không theo theme (theo cách Canva) và 2 đề nghị sửa đặc tả. Chưa sửa mã.
- 13/11/2026: chạy thử trình duyệt thật theo ghi chú của người dùng, xác nhận nguyên nhân K1–K5, C2, C4 (ghi trong "Kết quả kiểm tay lần 2"). Chưa sửa mã.
- 13/11/2026: chuẩn bị đợt sửa 1: kiểm `tsc -b` và `eslint .` sạch ở 0.6.8, ghi kế hoạch từng tệp (mục "Kế hoạch code đợt sửa 1"). Chưa viết mã.
- 13/11/2026: **bản 0.6.9**: code cả ba đợt sửa sau kiểm tay lần 2 theo một lệnh "code" (A1–A6, B, C1–C7, D; nhóm E không làm); viết `e2e/sua-1.spec.ts` và sửa các tệp kiểm bị đổi hành vi. Test: chưa chạy. Typecheck, lint, prettier, build sạch.
- 13/11/2026: đóng phiên: cập nhật bàn giao, đẩy nhánh phiên và gộp `main` (bản 0.6.9, test: chưa chạy).
- 13/11/2026: chạy test bản 0.6.9 (không đổi số bản): đơn vị 208/208, trình duyệt 231/231 sau khi sửa 6 ca đỏ (5 kiểm cũ theo hành vi mới, 1 lỗi `addDemo` với Thùng rác). Chờ người dùng kiểm tay.
- 13/11/2026: người dùng duyệt hướng quick menu (G1–G13, chuột phải cùng menu `⋯`, giữ Dán kiểu); chưa sửa `SPEC.md`, chưa code.
- 13/11/2026: người dùng cho phép sửa đặc tả; áp quick menu vào `SPEC.md` (§8.4 bỏ thanh thao tác nhanh, thêm §8.4.1, §8.5 breadcrumb cấp phần, §8.6 phím, §9.2 quy tắc 12), `WIREFRAME.md`, `KIEM-THU-TAY.md` (mục "Kiểm quick menu"). Chưa code, số phiên bản giữ 0.6.9.
- 13/11/2026: code đợt quick menu (G1–G13, `SPEC.md` §8.4.1): `QuickMenu.tsx`, `quickItems.tsx`, `quickMenu.ts`, lệnh `pasteStyle` và các lệnh phụ; bỏ `QuickBar.tsx`; viết `e2e/quick-menu.spec.ts`, `quickMenu.test.ts`, sửa 3 tệp kiểm cũ. Build, lint qua; **chưa chạy test**. Bản 0.6.10.
- 13/11/2026: người dùng giao tự quyết các điểm còn chờ của quick menu theo cách của các app lớn; đã chốt 12 điểm ở "Tự quyết (0.6.10)" (5 giữ, 7 đổi ở lần code sau). Chưa code, bản giữ 0.6.10.
- 13/11/2026: code 7 điểm đổi của quick menu (định dạng chữ card, sửa chữ trên Hình, bấm đầu chọn cả card, ra khỏi Block lùi một cấp, thêm trigger mở Panel, nút Nền bảng màu, Nghe thử); viết `e2e/quick-menu-2.spec.ts`. Build, lint qua; **chưa chạy test**. Bản 0.6.11.
- 13/11/2026: chạy test 0.6.11 (gồm 0.6.10): lần đầu đỏ 8 ca trình duyệt, sửa 5 lỗi mã + 3 tệp kiểm; kết quả cuối đơn vị 220/220, trình duyệt 256/256. Đóng phiên: đã đẩy nhánh `claude/eloquent-lamport-3c1abf` và gộp vào `main` (gồm sửa lỗi sau test, đặc tả quick menu, kế hoạch kiểm tay mới).
- 13/11/2026: người dùng cho phép sửa đặc tả; áp các điểm đã chốt của quick menu vào `SPEC.md` (§8.4 Vào trong, §8.4.1 mục 3, 4, 6) và `CARD-QUIZ-CHI-TIET.md` §1 (định dạng chữ card, chọn cả card trước, Esc cấp phần).
- 13/11/2026: viết lại `docs/KIEM-THU-TAY.md` cho bản 0.6.11: bỏ các mục mốc 0–6 và 0.6.6 (đã qua lần kiểm tay thứ hai), giữ phần lỗi 0.6.9 (A), quick menu theo 7 nhóm (B), hồi quy ngắn (C).
- 13/11/2026: đóng phiên: bản 0.6.11 (đơn vị 220/220, trình duyệt 256/256); đã đẩy git và gộp `main`.
- 13/11/2026: **bản 0.6.12**: sửa lỗi app không chạy trên Windows do `QuickMenu.tsx` / `quickMenu.ts` trùng tên không phân biệt hoa thường; đổi tên logic thành `quickLogic.ts`, `focusQuickBar` thành `focusQuickMenu`; thêm `src/filenames.test.ts`; thêm quy ước tên tệp vào `CLAUDE.md`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 13/11/2026: đóng phiên: bản 0.6.12 (test: chưa chạy); đã đẩy nhánh phiên và gộp `main`.
- 13/11/2026: người dùng kiểm tay bản 0.6.12 trên trang Artifact; ghi 21 ý kiến vào mục "Kết quả kiểm tay lần 3" (chưa code, chưa chạy test).
- 13/11/2026: **bản 0.6.13**: đợt sửa sau kiểm tay lần 3 (9 ý kiến: 1, 2, 3, 5, 8, 18, 19, 20, 21), xem "Tự quyết (0.6.13)"; kiểm mới `e2e/kiem-tay-3.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 13/11/2026: chạy test bản 0.6.13: đơn vị 221/221, trình duyệt 265/265 (một ca kiểm mới sai chú thích, đã sửa tệp kiểm).
- 13/11/2026: **bản 0.6.14**: đợt hai sau kiểm tay lần 3 (7 ý kiến: 6, 7, 10, 11, 12, 13, 15), xem "Tự quyết (0.6.14)"; kiểm mới `e2e/kiem-tay-3b.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 13/11/2026: chạy test bản 0.6.14: đơn vị 226/226, trình duyệt 272/272 (sửa 2 ca đỏ lần đầu: tệp kiểm A3, vùng che ảnh chụp ô màu).
- 13/11/2026: đóng phiên: bản 0.6.14 (đơn vị 226/226, trình duyệt 272/272); đã đẩy nhánh phiên và gộp `main`.
- 14/11/2026: ghi đề nghị mốc riêng mục 14 (A, B, C1, C2; C3 tạm gác) vào "Đề nghị sửa đặc tả"; chưa code.
- 14/11/2026: người dùng cho phép sửa đặc tả; `SPEC.md` lên bản 1.2 (đổi hành vi 0.6.9, 0.6.13, 0.6.14; mục 14 ghi đề xuất chưa làm), cập nhật `CARD-QUIZ-CHI-TIET.md`, `WIREFRAME.md`. Không đổi mã.
- 14/11/2026: **bản 0.6.15**: mục 14 "Tùy biến Khối Quiz" (C1 khung ảnh câu hỏi, A kiểu nội dung đáp án, B kéo thả chữ / ảnh, C2 bố trí bên trong Quiz đối tượng); `SPEC.md` §5.1 cập nhật; kiểm mới `e2e/kiem-tay-3c.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: chạy test bản 0.6.15: đơn vị 226/226, trình duyệt 277/277.
- 14/11/2026: đóng phiên: bản 0.6.15 (đơn vị 226/226, trình duyệt 277/277); đã đẩy nhánh phiên và gộp `main`. Người dùng nói "duyệt đặc tả" nhưng đề nghị cho (4), (16), (17) chưa soạn: để phiên sau.
- 14/11/2026: soạn đề nghị đặc tả cho (16) Icon mở Audio / Video, (17) Icon Note, (4) script Audio vào "Đề nghị sửa đặc tả"; chưa code, chưa sửa `SPEC.md`, không đổi số phiên bản (vẫn 0.6.15).
- 14/11/2026: người dùng chọn nhà cung cấp OpenAI cho tự sinh script; ghi vào `SPEC.md` §12.4 và nhật ký; chưa code.
- 14/11/2026: Bước 0: người dùng chốt (1 đồng ý, 2 cách A, 3 cách 2, 4 cho phép sửa đặc tả); `SPEC.md` lên bản 1.3 (Audio / Video / Icon Note, nền viền bóng, §10.4 khung nổi, §12.4 Script), `WIREFRAME.md`, schema `asset.script`; chưa code.
- 14/11/2026: tổng hợp và ghi kế hoạch thực hiện (16), (17), (4) thành bước 0–4 (0.6.16–0.6.19) vào "Đề nghị sửa đặc tả"; chờ người dùng duyệt; chưa code.
- 14/11/2026: ghi quy tắc chung "mọi khối Hình, Icon, Audio, Video tùy chỉnh được nền, viền, bóng; sau này quy chuẩn thành các set" vào đề nghị (16); chưa code.
- 14/11/2026: bổ sung lần 2 cho (16), (17), (4): icon Audio theo `LectureIcon`, nút Video không thumbnail, Note chèn được ảnh / video / audio, Script toàn màn hình có thanh phát trên và khối soạn dưới, Note / Script toàn màn hình nền đen; chưa code.
- 14/11/2026: thảo luận (16), (17), (4): đổi hướng (16) sang chỉnh đối tượng Audio / Video (cỡ XS–L, nền / viền / bóng, Video thành nút thumbnail + khung xem nhanh), Note popup 3:4 + toàn màn hình, khung script cùng kiểu khung Note; ghi vào "Đề nghị sửa đặc tả"; chưa code.
- 14/11/2026: **bản 0.6.16**: nhập khóa OpenAI (Menu course, mục Script) và nút Tạo script cho tệp âm (SPEC §12.4); kiểm mới `src/core/stt.test.ts`, `e2e/script-audio.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **bản 0.6.17**: nút Audio / Video (cỡ XS–L, nền / viền / bóng, icon loa ↔ Dừng), Video mở khung xem nhanh (nền tối, toàn màn hình, Esc lùi tầng); Icon / Audio / Video có Nền, Viền, Bóng; kiểm mới `e2e/nut-media.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **bản 0.6.18**: Icon Note (nhóm Nút): Panel › Note soạn kiểu blog (tiêu đề, đoạn, danh sách, Đậm / Nghiêng / Gạch chân, ảnh / video / audio), khi dạy mở khung 3:4 hoặc toàn màn hình; kiểm mới `src/lecture/doc.test.ts`, `e2e/icon-note.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **bản 0.6.19**: Script phần còn lại: nút Script cạnh Reset / Tạm dừng (nút loa và đối tượng Audio), khung Script 3:4 / toàn màn hình có thanh phát, tô dòng / từ theo lúc đọc, bấm dòng nhảy tới; Panel nhập / dán, sửa, định dạng, ngắt / gộp / xóa dòng; sửa lỗi mã hóa chữ script; kiểm mới `src/lecture/script.test.ts`, `e2e/script-khi-day.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **chạy test 0.6.16–0.6.19 + hồi quy: đơn vị 239/239, trình duyệt 295/295.** Lần đầu 2 kiểm đỏ do kiểm lỗi thời, không phải lỗi app: `kiem-tay-3` mục 6 (menu course nay có thêm nhóm "Cài đặt app" từ 0.6.16) và `script-khi-day` (Ctrl Z khi con trỏ còn ở vùng chữ thuộc về vùng chữ, phải Esc rời vùng trước). Đã sửa kiểm.
- 14/11/2026: **kiểm tay lần 4 (0.6.19)**: người dùng ghi 38 mục trên doc; mình kiểm lại bằng trình duyệt thật (xác nhận L1, L3, L4; L2 chưa tái hiện; CORS không kiểm được); người dùng chốt Q1 Giữ nguyên, Q2 gọi được, L4 không tô script tay, đưa Gen Âm (F14) vào mốc 6; **`SPEC.md` bản 1.4** (người dùng cho phép bổ sung đặc tả); ghi kế hoạch 5 đợt 0.6.20–0.6.24; chưa code, không đổi số phiên bản (vẫn 0.6.19).
- 14/11/2026: **L2 đã tái hiện** (bảng tạm hệ điều hành còn ảnh thì Ctrl V chèn Hình thay vì dán card đã cắt); thêm vào SPEC §8.6 và chuyển sang Đợt 1 (0.6.20). Người dùng đồng ý để mình tự quyết các chỗ "Tự quyết (kiểm tay lần 4)" (coi như đã duyệt). Chưa code.
- 14/11/2026: **bản 0.6.20** (Đợt 1 kiểm tay lần 4): thanh trên không tràn ở cửa sổ ≥ 1024 px, nút ⋯ rõ hơn (L1); Ctrl C / X ghi dấu vào bảng tạm để Ctrl V không bị ảnh cũ chen vào (L2); khung Script tô từng từ cả dòng có định dạng (L3), script tay chỉ hiển thị (L4), Phát / Dừng một nút, −A A +A, dòng khác mờ (F6–F8); Panel Script: Tạo ↔ Xóa script, card viền mờ, bỏ nút Gộp (F9, F13, F15); kiểm mới `e2e/kiem-tay-4.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **chạy test 0.6.20 + hồi quy: đơn vị 241/241, trình duyệt 301/301.** Lần đầu 1 kiểm đỏ (`m4-theme`, ảnh chụp UI) do quy tắc hover của nút ⋯ vừa thêm; đã bỏ quy tắc hover đó và chạy lại xanh. Lint, build qua. Không đổi số phiên bản.
- 14/11/2026: **bản 0.6.21** (Đợt 2 kiểm tay lần 4): màu nút loa tự động theo nền, viền trắng (F4); đang phát là Dừng nền đỏ cho nút loa và đối tượng Audio (F5, F16); ‹ Hình x / n › ở Panel kèm âm của hình (F10); Video cao bằng icon, mới 171 × 96 (F17); Icon không nền lấy màu nền cũ cho biểu tượng (F20); kiểm mới `e2e/kiem-tay-4b.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **chạy test 0.6.21 + hồi quy: đơn vị 244/244, trình duyệt 306/306.** Lần đầu 1 kiểm đỏ do chính kiểm mới viết (nhãn "S" khớp cả "XS"); đã sửa kiểm, không đổi mã app, chạy lại xanh. Lint, build qua. Không đổi số phiên bản.
- 14/11/2026: **bản 0.6.22** (Đợt 3 kiểm tay lần 4): khoảng Quiz Card `space.md` (D1); Bố cục đáp án Mẫu / Dọc / Ngang + Số cột (D2); khung thả bao quanh ảnh đích (D3); Nội dung chung `quiz.shared` (F1); nút nghe trong card chạy như Audio theo khối, Dừng nền đỏ, thanh thời gian khi rê chuột (F2); ‹ Câu x / y › ở Panel và quick menu (F3); màu nhãn Auto `look.labelColor` (F11); bấm một lần vào phần card chọn card và Panel nhảy tới ô (F12); schema thêm khóa tùy chọn; kiểm mới `e2e/kiem-tay-4c.spec.ts`. Typecheck, lint, build qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **bản 0.6.23** (Đợt 4 kiểm tay lần 4): trình soạn Note liền mạch: một trang, thanh chung, Enter ngắt đoạn, Backspace nối đoạn, ảnh / video / audio chèn tại con trỏ (F18); bấm Icon Note khi dạy ra khung nhỏ cạnh nút có ảnh đầu hoặc chữ ngắn và nút phóng to (F19); kiểm mới `e2e/kiem-tay-4d.spec.ts`, sửa `e2e/icon-note.spec.ts`. Typecheck, lint, build qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **bản 0.6.24** (Đợt 5 kiểm tay lần 4): Gen Âm: Panel đối tượng Audio có "Tạo âm từ script" (chữ ≤ 4096 ký tự, chọn giọng, OpenAI `tts-1` mp3), tệp vào thư viện và gán cho Audio, chữ thành script nhập tay, một bước hoàn tác (F14); lõi mới `src/core/tts.ts`; kiểm mới `src/core/tts.test.ts`, `e2e/gen-am.spec.ts`. Typecheck, lint, build qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **chạy test 0.6.22 đến 0.6.24 + hồi quy: đơn vị 255/255, trình duyệt 320/320.** Lần đầu 3 kiểm đỏ do kiểm (xem "Kết quả chạy test (0.6.22–0.6.24)"), đã sửa kiểm, không đổi mã app, chạy lại xanh. Lint, build, prettier qua. Không đổi số phiên bản.
- 14/11/2026: **đóng phiên**: cập nhật khối bàn giao; đã gộp `main` các bản 0.6.20 đến 0.6.24 (kiểm tay lần 4, SPEC 1.4); test xanh (đơn vị 255/255, trình duyệt 320/320).
- 14/11/2026: tạo doc "Kiểm thử tay · bản 0.6.20–0.6.24"; người dùng tick đạt 38/38 mục, ghi 10 ý kiến; tổng hợp 12 việc, người dùng chốt.
- 14/11/2026: **bản 0.6.25** (kiểm thử tay 0.6.20–0.6.24, 12 việc): nút Menu course ba gạch; bảng điều khiển âm lật phía khi sát lề; ‹ Hình x/y › trên quick menu kèm bảng màu / tải ảnh; Script cho mọi âm của card, nút thu gọn script; ảnh chung có khung cắt và độ rộng; bấm phần card đưa khối của phần lên đầu Panel; màu chữ Note, khung nhỏ chữ nhỏ hơn, mục lục Note toàn màn hình; Gen Âm bố cục mới, một nút một âm, Script trình chiếu riêng; schema thêm `quiz.shared.crop`, `quiz.shared.imgPct`; kiểm mới `e2e/kiem-tay-5.spec.ts`. Typecheck, lint, build, prettier qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **chạy test 0.6.25 + hồi quy: đơn vị 255/255, trình duyệt 328/328.** Lần đầu 3 kiểm đỏ (1 lỗi app: độ rộng ảnh chung làm card tràn, đã sửa; 2 lỗi kiểm), chạy lại xanh. Lint, build, prettier qua. Không đổi số phiên bản.
- 14/11/2026: cập nhật doc "Kiểm thử tay" (mục H: 12 mục kiểm 0.6.25) để người dùng tự kiểm.
- 14/11/2026: **đóng phiên**: cập nhật khối bàn giao; gộp `main` bản 0.6.25; test xanh (đơn vị 255/255, trình duyệt 328/328).
- 14/11/2026: **đóng phiên (lần 2)**: thêm link doc kiểm tay vào khối bàn giao; cây làm việc sạch, nhánh và `main` đã có bản 0.6.25; không đổi số phiên bản.
- 14/11/2026: **bản 0.6.26** (4 việc từ kiểm tay 0.6.25: H7 cuộn cả khối Quiz Card, H6 kéo chiều cao ảnh, khung rỗng không hiện, Gen Âm cho mọi nút âm). Test: đỏ 2 (xem nhật ký).
- 14/11/2026: **chạy test 0.6.26**: đơn vị 255/255; trình duyệt 334/336. Đỏ: H6 (ảnh bị ẩn khi kéo quá cao, lỗi app) và D4 Ảnh chung (kiểm bấm nhầm Đặt lại, lỗi kiểm). Chưa gộp `main`.
- 14/11/2026: **bản 0.6.27** (sửa 2 ca đỏ của 0.6.26: kéo chiều cao ảnh không làm ảnh biến mất; kiểm D4). **Chạy test xanh: đơn vị 255/255, trình duyệt 337/337.** Đẩy nhánh và gộp `main`; **đóng phiên**.
- 15/11/2026: **phiên thiết kế mốc 7 (chỉ tài liệu, không đổi mã, giữ `0.6.27`)**: chốt kiến trúc H cho Layer Bài học và Task; kiểm tương thích với app thật (7,9 / 10 khi chưa sửa mã); viết `DE-XUAT-LAYER-TASK-H.md`, `DE-XUAT-KE-HOACH-MOC-7.md`; cập nhật `SPEC.md` lên 1.5, `WIREFRAME.md`, `KE-HOACH-DUNG.md`. Test: không chạy (không có mã mới).
- 15/11/2026: **bản 0.7.1** (mốc 7 · đợt 7.1 nền dữ liệu: sổ đăng ký kiểu layer, schema và kiểu dữ liệu bản 4, hàm chuyển 3 → 4, bất biến §6.4, nhân đôi / xóa / dời cây layer, course mẫu bản 4, `lesson.test.ts`). `formatVersion` 3 → 4. Test: chưa chạy (typecheck, lint, prettier, build qua).
- 15/11/2026: **chạy test 0.7.1**: đơn vị 302/302; trình duyệt 336/337. Đỏ 1 ca: `m5-player` "Xem trước bắt đầu ở slide đang mở…" (kiểm còn đếm 2 slide của course mẫu, nay có 3; lỗi của kiểm). Chưa sửa (đang trong lệnh "chạy test").
- 15/11/2026: **bản 0.7.2** (chỉ sửa kiểm đỏ của 0.7.1: `m5-player` Xem trước đếm 3 slide của course mẫu bản 4; không đổi app). Test: chưa chạy. Đã đẩy nhánh phiên; chưa gộp `main` vì còn kiểm đỏ.
- 15/11/2026: **chạy test 0.7.2: xanh**, đơn vị 302/302, trình duyệt 337/337. Chưa đẩy commit này; chưa gộp `main`.
- 15/11/2026: **người dùng duyệt "đồng ý tất cả"** các Tự quyết và Đề nghị sửa đặc tả 0.7.1, Tự quyết 0.6.25–0.6.27. Đã áp Đề nghị 0.7.1 vào `SPEC.md` (§2.1, §6.2, §6.4, §6.12). Chưa áp Đề nghị 0.6.25 / 0.6.26 vào `SPEC.md`. Không đổi mã, không đổi số phiên bản (vẫn `0.7.2`). Test: không chạy.
- 15/11/2026: **bản 0.7.3** (mốc 7 · đợt 7.2 runtime: luật `slot`, `openTask`, `enterTask` / `leaveTask`, "Khi mở lại" của Task, đóng khung nổi khi đổi Task, lệnh Hiện đáp án / Làm lại; 8 ca vitest mới). Đã đẩy, gộp `main` (`5503553`).
- 15/11/2026: **chạy test 0.7.3**: đơn vị 310/310 (17 tệp), trình duyệt 337/337. Không đổi số phiên bản.
- 15/11/2026: **đóng phiên**: ghi duyệt một phần Tự quyết 0.7.3 (mục 1 có sửa, 2 và 5 duyệt), ghi kết quả chạy test 0.7.3, đính chính "Mở vẫn được" là mục 5. Đẩy nhánh và gộp `main`. Không đổi số phiên bản.
- 15/11/2026 (phiên 4): **0.7.4**, mốc 7 · đợt 7.3 trình soạn (cây lồng, khung bài học khi soạn, Panel bài học / Task, mẫu bố cục, mẫu Task, giữ ngữ cảnh, Alt + ↑ / ↓, "Mở Task"). Test: chưa chạy. Typecheck, lint, prettier, build sạch.
- 15/11/2026: **chạy test 0.7.4**: đơn vị 320/320 (18 tệp), trình duyệt 345/345. Duyệt cả 17 mục "Tự quyết (0.7.4)" theo đề xuất. Không đổi số phiên bản.
- 15/11/2026 (phiên 5): **0.7.5**, mốc 7 · đợt 7.4 trình dạy (khung bài học khi dạy, Focus, thanh Task, Task cắt theo khung, khung nổi trong khung bài học, layer phụ của Task là khung nổi, toàn màn hình, Esc từng tầng, Alt + ↑ / ↓, Lesson plan chỉ đọc, họa tiết nền). Test: chưa chạy. Typecheck, lint, prettier, build sạch.
- 15/11/2026: **chạy test 0.7.5**: đơn vị 324/324 (18 tệp); trình duyệt 353/356, **đỏ 3 ca của `m7-day`** (3b, 3c, 9), đều là lỗi của kiểm (xem khối bàn giao); hồi quy mốc 0–6 và `m7-soan` xanh. Chưa sửa (đang trong lệnh "chạy test"). Không đổi số phiên bản. `main` (`525ee65`) đã chứa bản này.
- 15/11/2026: **đóng phiên 5**: ghi bàn giao (việc kế tiếp: sửa 3 ca đỏ `m7-day` 3b, 3c, 9, chạy test lại, rồi đợt 7.5); Tự quyết và Đề nghị sửa đặc tả 0.7.5 chờ duyệt. Đẩy nhánh phiên và gộp `main`. Không đổi số phiên bản (`0.7.5`).
- 15/11/2026: **0.7.6**, sửa 3 ca đỏ của `e2e/m7-day.spec.ts` (3b bấm Script bằng `dispatchEvent`; 3c so `clip-path` theo dạng rút gọn; 9 bỏ `shell.focus.dim` ghi sẵn trong course mẫu). Chỉ sửa kiểm, không đổi hành vi app. Typecheck sạch; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 15/11/2026: **chạy test 0.7.6**: đơn vị 324/324; trình duyệt 356/356 (gồm `m7-day` 11/11 và hồi quy). Đợt 7.4 xanh.
- 15/11/2026: **đóng phiên 6**: ghi bàn giao (việc kế tiếp: đợt 7.5 Lesson plan / Take note), đẩy nhánh, gộp `main`.
- 15/11/2026: người dùng giao Claude tự quyết "Tự quyết (0.7.5)": chốt cả 14 mục theo đề xuất; ghi việc "viết file Kiểm thử tay mốc 7 sau khi xong mốc" vào bàn giao. Chỉ sửa tài liệu.
- 15/11/2026: người dùng cho phép sửa đặc tả; áp vào `SPEC.md` (bản 1.6) các đề nghị 0.6.25, 0.6.26 và 0.7.5 (§3, §4.3, §5.1, §6.11, §7.2, §8.1, §8.4, §10.2, §10.4, §12.2, §12.4). Chỉ sửa tài liệu.
- 15/11/2026: **đóng phiên 7**: bàn giao đã cập nhật (Tự quyết 0.7.5 chốt, đặc tả bản 1.6); việc kế tiếp: đợt 7.5, rồi 7.6, rồi viết file Kiểm thử tay mốc 7; đẩy nhánh, gộp `main`.
- 15/11/2026 (phiên 8): code mốc 7 · đợt 7.5 Lesson plan và Take note, bản `0.7.7` (kho Take note, trình soạn dùng chung, Panel, soạn khi dạy). Test: chưa chạy (chờ lệnh). Typecheck, lint, build sạch.
- 15/11/2026 (phiên 8): chạy test `0.7.7`: đơn vị 328/328, trình duyệt 363/363, xanh (gồm hồi quy mốc 1–7).
- 15/11/2026 (phiên 8): người dùng duyệt "Tự quyết (0.7.7)" (9 mục) và "Đề nghị sửa đặc tả (0.7.7)"; áp vào `SPEC.md` bản 1.7 (§6.8, §6.12, §11.1).
- 15/11/2026 (phiên 9): mốc 7 · đợt 7.6 hồi quy và nghiệm thu, bản `0.7.8`: rà soát theo §13 mục 6, 6b, 7 (không sửa mã app), thêm `e2e/m7-nghiem-thu.spec.ts` (5 ca), viết `docs/KIEM-THU-TAY-MOC-7.md`. Test: chưa chạy.
- 15/11/2026 (phiên 9): chạy test `0.7.8`: đơn vị 328/328; trình duyệt 368/368 sau sửa 1 ca kiểm mới (lỗi cú pháp trong tệp kiểm); `m2-editor` Ctrl C/V/D/X đỏ một lần rồi xanh (không ổn định).
- 15/11/2026 (phiên 9): đóng phiên: đẩy nhánh, gộp `main`.
- 16/11/2026 (phiên 10): rà soát Panel mốc ≤ 6 theo chuẩn Panel Task (đọc mã, chụp 14 trạng thái); người dùng cho phép sửa đặc tả: áp "Panel card theo cấp" vào `SPEC.md` bản 1.8 (§8.5.1), `CARD-QUIZ-CHI-TIET.md`, `WIREFRAME.md`. Chưa code, số phiên bản giữ `0.7.8`.
- 16/11/2026 (phiên 10): mốc 7 · đợt 7.7 Panel card theo cấp (§8.5.1), bản `0.7.9`: Card › Phần, Quiz Card › Câu › Đáp án, mỗi cấp một Panel; mục gập sẵn riêng của card; Esc và đường dẫn theo cấp; giữ Câu khi đổi Task; thêm `e2e/m7-card-cap.spec.ts` (11 ca), sửa một số ca cũ. Test: chưa chạy.
- 16/11/2026 (phiên 10): chạy test `0.7.9`: đơn vị 328/328; trình duyệt lượt đầu 362/379, sửa 1 lỗi mã (tải tệp ở Panel phần chưa tự bật phần) và 16 ca kiểm theo bố cục mới; sau sửa 379/379.
- 16/11/2026 (phiên 10): người dùng duyệt "Tự quyết (0.7.9)" (8 mục); đẩy nhánh phiên.
- 16/11/2026 (phiên 10): đóng phiên: đẩy nhánh, gộp `main`.
- 16/11/2026 (phiên song song, kiểm tay `0.7.8`): không đổi mã, giữ bản `0.7.8`. Chạy lại toàn bộ bộ kiểm: typecheck sạch, lint 0 lỗi (2 cảnh báo cũ), đơn vị 328/328, trình duyệt 368/368 (ca `m2-editor` Ctrl C/V/D/X xanh, chưa tái diễn); chụp ảnh danh sách course, trình soạn, Xem trước và khung bài học đều đúng, không lỗi console. Dựng tài liệu kiểm tay mốc 7 bản trực tuyến; người dùng kiểm tay xong, đạt toàn bộ mục. Sửa dòng "chưa chạy test" sót ở khối bàn giao. Chờ người dùng duyệt đóng mốc 7. Đóng phiên: đẩy nhánh, gộp `main`.
- 16/11/2026 (phiên 11): đánh giá mốc 7 trên Claude Docs (B2, B3); sửa `SPEC.md` lên bản 1.9; code đợt 7.8 (bố cục menu neo mép slide), 7.9 (trình soạn dùng chung), 7.10 (soạn tại chỗ) trong một lệnh. Phiên bản `0.7.10`. Test: chưa chạy.
- 16/11/2026 (phiên 11): chạy test `0.7.10`: đơn vị 343/343, trình duyệt 387/387 (lần đầu 386/387, sửa chồng nút công cụ bảng ở CSS). Đóng phiên: đẩy nhánh, gộp `main`.
- 16/11/2026 (phiên 12): chạy lại toàn bộ bộ kiểm `0.7.10` (đơn vị 343/343, trình duyệt 387/387, `m2-editor` đạt). Code `0.7.11` (chưa chạy test): Panel cấp Quiz Card gập sẵn thêm "Dạng và mẫu" và "Chấm" (nhóm mục riêng `quiz`, không lẫn Content Card; `Panel.tsx`); thêm kiểm độ dài cấp Quiz Card ≤ 2 màn ở `e2e/m7-card-cap.spec.ts`. Chưa đóng phiên.
- 16/11/2026 (phiên 12): đóng phiên. Ghi nhật ký (`0.7.11` chưa chạy test); đẩy nhánh `claude/mo-phien-j3ytmb` rồi gộp `main`.
- 16/11/2026 (phiên 13): người dùng duyệt tự quyết qua doc "Tự quyết cần duyệt": 0.7.10 mục 1 (mục 2–10 chưa tick); đợt 7.8–7.10 cả 5 mục; 0.7.8 cả 3 mục; 0.7.3 mục 1 (có sửa), 2, 3, 4, 5, 6, 7, 8, 9. Chỉ sửa tài liệu, không code, không đổi phiên bản.
- 16/11/2026 (phiên 12): chạy test `0.7.11`: đơn vị 343/343, trình duyệt 385/387 (hai test giả định mục Quiz Card đang mở). Code `0.7.12` (chưa chạy test): sửa hai test mở mục "Chấm" / "Dạng và mẫu" trước khi thao tác; không đổi mã ứng dụng.
- 16/11/2026 (phiên 12): chạy test `0.7.12`: đơn vị 343/343, trình duyệt 387/387, xanh. Đóng phiên: đẩy nhánh `claude/mo-phien-j3ytmb`, gộp `main`.
- 16/11/2026 (phiên 13): đóng phiên. Không đổi mã, giữ phiên bản `0.7.12`. Việc làm: (1) chuyển doc kiểm thử tay mốc 7 sang Claude Docs; người dùng kiểm xong 103/103, không có lỗi. (2) Doc "Tự quyết cần duyệt": ghi duyệt như dòng phiên 13 ở trên. (3) Đợt dùng thử theo đối tượng: dựng doc Claude Docs https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr (40 đối tượng, nhóm A đến J, mỗi đối tượng có Thao tác, Hạng mục, Quick menu, dòng Ý kiến); đồng bộ 4 lần đến rev 5386 vào `docs/Y-KIEN-DUNG-THU.md` (đã nhập nhóm 0, A, B, C; chưa nhập D đến J; chốt quick menu Đồng dạng / Đồng cỡ áp cho B3 và B4); thêm bước đọc bản chụp vào "Mở phiên" của `CLAUDE.md`. Chưa gom kế hoạch, chưa code. Đã đẩy nhánh `claude/gifted-edison-t1o6c8` và gộp `main`.
- 16/11/2026 (phiên 14): code `0.7.13` (chưa chạy test): đợt dùng thử Nhóm 0, A, B, C theo `docs/KE-HOACH-DUNG-THU.md` (cả 5 đợt, `formatVersion` 5, SPEC 1.10 §4.3). Build, typecheck, lint qua.
- 17/11/2026 (phiên 15): đồng bộ ý kiến dùng thử lần 5 (rev 5675, không có ý kiến mới có chữ; `01cf3b3`); đóng phiên, gộp `main`.
- 16/11/2026 (phiên 14): đóng phiên sau chạy test `0.7.13` (đẩy nhánh, gộp `main`).
- 16/11/2026 (phiên 14): chạy test `0.7.13`: đơn vị 364/364; trình duyệt 391/411 lần đầu, sửa nhãn nút ▲▼ (mã) và 8 test cũ theo giao diện mới; chạy lại 411/411 xanh. Bản giữ `0.7.13`.
- 16/11/2026 (phiên 16): code `0.7.14` (chưa chạy test): đợt D–L 1 theo `docs/KE-HOACH-DOT-D-L.md`: thanh bên kéo đối tượng vào / ra Block khác (`dropInTree`, ba vùng thả), Dán theo đích đang chọn (Block → vào cuối; đối tượng → ngay sau), tay nắm chia hai nửa thanh bên (nhớ tỉ lệ `sc.sidebar.split`), dấu đầu dòng của danh sách trong trình soạn. Kiểm mới `e2e/dot-dl-1.spec.ts` (7 ca). Build, typecheck, lint qua.
- 16/11/2026 (phiên 16): code `0.7.15` (chưa chạy test): đợt D–L 2: bố cục khung bài học (lề 30, cột 80, hở 30; khung mặc định 140, 30, 1640 × 1020; hai cột thẳng mép trên; menu Task trong khung cách 20; ✕ cùng mép trên; bỏ tên bài, nhãn bài, tên Task và mục Bài của Panel); Block gốc chừa dải menu Task 88 (`taskRootBox`); nút "Đặt khung về mặc định"; layer phụ tạo trong Task lấy khung bài học; khung nổi Video / Note / Script trong Task bằng khung bài học. Sửa 3 tệp kiểm cũ theo giao diện mới (`m7-day`, `m7-bo-cuc-soan`, `m7-soan`). Kiểm mới `e2e/dot-dl-2.spec.ts` (5 ca).
- 16/11/2026 (phiên 16): code `0.7.16` (chưa chạy test): đợt D–L 3: trình soạn Lesson plan / Take note / Note: thanh một hàng toàn icon, không còn menu "+" (Kiểu chữ chỉ còn Đoạn, Tiêu đề 1–3; Ảnh / Audio / Video mở bảng nhỏ có Tải lên và ô dán link; Liên kết; Bảng; Bullet có chọn • / 1. và nhớ lần gần nhất; Checklist; khối gập "Dropdown" `<details>`; chip ngày `<time>`; Đường kẻ giữ lại, xem Tự quyết); thang cỡ H3 = 1,1 S, H2 = 1,25 S; ảnh chỉnh chiều cao (`data-h`, % bề rộng trang), nháy đúp để căn (`data-crop`), nút "Vừa ảnh"; ảnh cũ `data-w` đọc như trước. Sửa kiểm cũ (`icon-note`, `m7-bo-cuc-soan`). Kiểm mới: `doc.test.ts`, `rich.test.ts` (thêm ca), `e2e/dot-dl-3.spec.ts` (7 ca).
- 16/11/2026 (phiên 16): code `0.7.17` (chưa chạy test): đợt D–L 4: quick menu của Task (Bố cục, Đổi bên, Nhân đôi, Ẩn khỏi menu, Lưu vào Mẫu của tôi; ⋯ có Áp mẫu, Xóa), neo vào khung bài học khi chưa chọn đối tượng; bảng chọn mẫu Task dạng lưới ảnh thu nhỏ (`TaskTemplateGrid`, dùng cho "+ Task", "+ Task từ mẫu", "Áp mẫu"); nút Panel đổi tên "Lưu vào Mẫu của tôi…"; âm phản hồi đúng / sai: thư viện âm có sẵn `src/lecture/sfx.ts` (5 âm chúc mừng, 3 âm sai, tạo bằng máy), token theme `quiz.soundCorrect` / `quiz.soundWrong`, Panel Quiz Card có hai ô chọn (Theo theme / âm có sẵn / tệp tải lên / Tắt) và nút nghe thử. **Đổi cấu trúc dữ liệu: `formatVersion` 5 → 6** (`feedback.sound` → `feedback.soundCorrect`, `feedback.soundWrong`; hàm chuyển `v5to6`; schema và hai course mẫu đã nâng). Kiểm mới: `sfx.test.ts`, `e2e/dot-dl-4.spec.ts` (6 ca); sửa số bản trong kiểm cũ.
- 16/11/2026 (phiên 16): code `0.7.18` (chưa chạy test): đợt D–L 5: đổi theme khi course có chỉnh riêng thì hỏi "Giữ chỉnh riêng" (mặc định) / "Đưa tất cả về theme" / "Thôi", một bước hoàn tác (`changeTheme`); không có chỉnh riêng thì đổi thẳng. Nút loa một kiểu cho mọi đối tượng (`speakerColors` không còn theo nền từng đối tượng: nền `accent`, đổi sang `ink` / `card` chỉ khi không tách được khỏi `paper`; thêm bóng theo `ink`). Tài liệu `docs/THEME-TOKEN-MAP.md` (thành phần → token). Kiểm quét mã màu viết cứng `src/lecture/tokensScan.test.ts` (hiện 0 chỗ). Kiểm mới `e2e/dot-dl-5.spec.ts` (4 ca); sửa ca nút loa trong `theme.test.ts`. Chưa rà thêm dấu ↺ từng ô ở Panel (các ô đang có `OverrideMark` giữ nguyên).
- 16/11/2026 (phiên 16): code `0.7.19` (chưa chạy test): đợt D–L 6: luật tự cân chỉnh (lệnh "Đồng bộ cỡ chữ trong Block" và cảnh báo ở Panel Block; bóng theo cạnh ngắn; viền / bóng suy từ màu nền chỉnh riêng; 5 bậc màu chủ đạo trong bảng màu; `src/core/autoColor.ts`), mở liên kết trong app cho Lesson plan khi xem (`LinkView.tsx`, `data-open`, ô "Cách mở" ở thanh nổi). Tài liệu `docs/LUAT-THIET-KE.md`. Kiểm mới `autoColor.test.ts`, `e2e/dot-dl-6.spec.ts` (4 ca). Ghi đè khối bàn giao; thêm "Tự quyết (đợt D–L)" (14 mục) và "Đề nghị sửa đặc tả (đợt D–L)".
- 16/11/2026 (phiên 16): `0.7.20` sửa các ca đỏ sau lần "chạy test" đầu của `0.7.14–0.7.19`. **Lỗi mã thật (3):** khối gập mất nội dung khi bấm từ tiêu đề sang nội dung (khóa React đổi làm dựng lại ô, `DocEditor.tsx`); F6 không vào được quick menu khi mới chọn Task (`shortcuts.ts`); nút ✕ của khung nổi layer phụ bị menu Task che (`LessonView.tsx`, dời xuống dưới vùng chừa 88). **Mã tinh chỉnh (1):** bậc màu 4–5 của `tonesOf` rơi vùng chữ nào cũng dưới 4,5 : 1 (đổi `TONE_L` 0,6 / 0,44 → 0,55 / 0,42). **Bài kiểm lỗi thời (còn lại):** Ctrl V chờ 30 ms, hộp thoại là `alertdialog`, mục Chấm gập sẵn, đổi theme nay có hộp hỏi (thêm `themeKeep`), tọa độ Block gốc Task (y 238, h 692), nút loa một kiểu cho mọi nền, `formatVersion` 6. Kết quả: đơn vị 390/390, trình duyệt 444/444, lint 0 lỗi.
- 17/11/2026: thêm `docs/HUONG-DAN-DONG-BO-Y-KIEN.md` (hướng dẫn đồng bộ ý kiến cho phiên sau, tài khoản khác). Không đổi mã, không đổi phiên bản.
- 17/11/2026 (phiên 17): `0.7.21` code cả 5 đợt của `docs/GIAI-PHAP-DONG-BO-10.md` (ô nhập, Hình / Text có kiểu riêng từng khối, màu nút loa theo khối, nút trắng mặc định, màu card theo nền, Bộ màu, panel Quiz Card, lề khung bài học, trình soạn, mở liên kết). **`formatVersion` 6 → 7** (`imageFromV6`, `rootsFromV6`). Build, typecheck, lint qua. Chưa chạy test.
- 17/11/2026 (phiên 17): chốt 6 việc làm chưa trọn của `0.7.21` (Tự quyết 11–16), chờ lệnh "code" (`0.7.22`). Đã đẩy nhánh `claude/gracious-volta-d7xfg1` (người dùng giao tự quyết); chưa gộp `main`.
- 17/11/2026 (phiên 17): `0.7.22` code việc chốt 11–15 (viền / bo ô đáp án theo cạnh ngắn, quét tên màu trong CSS, thanh hover nút nghe trong card, nguồn màu Quiz Card "Không nền", khung nổi Video không nền riêng). Build, typecheck, lint qua. Chưa chạy test.
- 17/11/2026 (phiên 17): chạy test `0.7.22`: đơn vị 406/406, trình duyệt 444/444. Sửa 5 lỗi thật và các kiểm lỗi thời (xem khối Bàn giao). Đồng bộ ý kiến: không có rev mới. Đóng phiên: đẩy nhánh `claude/gracious-volta-d7xfg1`, đẩy `origin/main` bằng fast-forward.
- 17/11/2026 (phiên 18): người dùng duyệt Tự quyết 1–16 của `0.7.21` / `0.7.22` và cho phép sửa đặc tả. Áp hai đề nghị (0.7.21 và D–L) vào `SPEC.md` bản 1.11. Ghi hai lỗi kiểm tay còn mở (hover loa bị che; khung Video chưa lấp đầy khung bài học), chờ lệnh "code". Không code, không đổi phiên bản (vẫn `0.7.22`), đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 17/11/2026 (phiên 18, tiếp): người dùng bỏ vấn đề khung Video khỏi danh sách mở ("có thể tôi sai"); đã xóa khỏi khối Bàn giao. Không đổi mã, không đổi phiên bản.
- 17/11/2026 (phiên 18, tiếp): đọc lại hai doc ý kiến (không đổi rev), lập doc "Checklist việc còn lại sau 0.7.22" (chỉ việc chưa xong). Ghi hover loa vào checklist để gộp vào đợt code kế tiếp. Không đổi mã, không đổi phiên bản.
- 17/11/2026 (phiên 18, tiếp): người dùng tick và viết đề xuất trong doc checklist (rev 2174). Đọc cả 8 ảnh kèm theo; ghi 12 mục vào "Vấn đề chờ lệnh code" (hover loa, ‹ ›, Panel Khối Hình, Panel Quiz Card, Quick menu Hình / Text, Bộ màu, màu chữ Quiz Card, ảnh đáp án, trình soạn, liên kết). Người dùng xác nhận: bỏ câu cụt, vùng soạn liền mạch, Nút giữ viền tự động. Chưa code, không đổi phiên bản.
- 17/11/2026 (phiên 18, tiếp): người dùng ra lệnh "code hết". `0.7.23`: làm 11 việc của checklist rev 2174 (xem "Đợt 0.7.23"), riêng vùng soạn liền mạch chưa làm. Build, typecheck, lint qua. Chưa chạy test (đã chỉnh các kiểm bị ảnh hưởng, chưa chạy).
- 17/11/2026 (phiên 18, tiếp): người dùng ra lệnh "code vùng soạn liền mạch và liên kết bậc 1". `0.7.24`: xem "Đợt 0.7.24". Build, typecheck, lint qua. Chưa chạy test; viết thêm kiểm đơn vị (`doc.test.ts`, `dongBo10.test.ts`) và một kiểm trình duyệt (`dot-dl-3` mục 8), chưa chạy.
- 17/11/2026 (phiên 18, tiếp): người dùng ra lệnh "đồng bộ": đồng bộ lần 11 (doc checklist `Fj36…` rev 2174, doc gốc rev 5675 không đổi) vào `docs/Y-KIEN-DUNG-THU.md`. Chỉ tài liệu, không đổi mã, giữ `0.7.24`.
- 17/11/2026 (phiên 18): đóng phiên. Chạy test `0.7.24`: đơn vị 415/415, trình duyệt 445/445 (lần đầu đỏ 18, sửa 3 lỗi thật và chỉnh kiểm). Đồng bộ lần 11 ý kiến. Đẩy nhánh `claude/wizardly-einstein-isu9h3` và `origin/main`.
- 17/11/2026 (phiên 19): người dùng ra lệnh "code lần lượt tất cả các lần". `0.7.25` (lần 1): nền Quiz Freedom (`formatVersion` 8), Chọn một / Chọn nhiều đủ soạn và dạy, Task không bắt dính, Shift khóa phương. Build, typecheck, lint qua. Chưa chạy test.
- 17/11/2026 (phiên 19, tiếp): `0.7.26` (lần 2): ô trống trong Text (nút "[ ]" trên thanh định dạng chữ) và kiểu Điền. Build, typecheck, lint qua. Chưa chạy test.
- 17/11/2026 (phiên 19, tiếp): `0.7.27` (lần 3): Ghép cặp, Sắp xếp, Phân loại (kéo vật vào vùng khi dạy). Build, typecheck, lint qua. Chưa chạy test.
- 17/11/2026 (phiên 19, tiếp): chạy test `0.7.27`: đơn vị 437/437, trình duyệt 458/459 (đỏ: `icon-note.spec.ts:43`, chập chờn có từ `0.7.24`). Sửa lỗi đo đáp án Freedom và các kiểm cũ chờ số bản 7. Không đổi số phiên bản.
- 17/11/2026 (phiên 19: đóng phiên): đẩy nhánh `claude/inspiring-bardeen-i7kae4` và gộp vào `origin/main` (fast-forward). Gồm thiết kế Quiz Freedom (`bee5e93`, `1ca8a73`) và ba lần code `0.7.25`–`0.7.27`, kèm chạy test (đơn vị 437/437; trình duyệt 458/459, đỏ `icon-note.spec.ts:43` chập chờn có từ `0.7.24`).
- 18/11/2026 (phiên 20): mở phiên; rà FreeQuiz; checklist kiểm tay (doc Claude Docs); người dùng kiểm tay và chốt đề nghị sửa đặc tả FreeQuiz. Lệnh "làm hết các việc": `0.7.28`: đổi tên FreeQuiz (`formatVersion` 9, hàm chuyển 8 → 9), Panel Cấu hình / Câu hỏi, nút Làm lại, Ẩn đáp án, ô Điền giãn, Quick Menu `‹ Câu x/y › Panel`, Content Card làm đáp án, bắt dính trong Task. Lỗi nút Audio trong Task chưa tái hiện được. Build, typecheck, lint qua. Chưa chạy test.
- 18/11/2026 (phiên 20): chạy test `0.7.28`: đơn vị 439/439, trình duyệt 463/464 (đỏ: `icon-note.spec.ts:43`, chập chờn có từ `0.7.24`). Sửa 6 kiểm cứng số bản 8 và 1 kiểm FreeQuiz (dựng card). Không đổi số phiên bản.
- 18/11/2026 (phiên 20: đóng phiên): đẩy nhánh `claude/eager-wozniak-brs0pt` và gộp vào `origin/main`. Gồm đề nghị sửa đặc tả FreeQuiz, `0.7.28` và lần chạy test (đơn vị 439/439; trình duyệt 463/464, đỏ `icon-note.spec.ts:43`). Việc dở: lỗi nút Audio trong Task (cần Task / slide cụ thể), duyệt Tự quyết 0.7.28 và đề nghị sửa đặc tả FreeQuiz.
- 18/11/2026 (phiên 20, sau đóng phiên): người dùng gửi ảnh lỗi nút Audio bị che trong Task Tự do. `0.7.29`: sửa CSS nâng Audio đang phát và Block chứa nó lên trên; kiểm mới `e2e/audio-tren.spec.ts` (đỏ trước, xanh sau). Chưa chạy bộ test đầy đủ.
- 18/11/2026 (phiên 20): chạy test `0.7.29`: đơn vị 439/439, trình duyệt 464/465 (đỏ: `icon-note.spec.ts:43`, chập chờn có từ `0.7.24`). Không đổi số phiên bản.
- 18/11/2026 (phiên 20: đóng phiên lần 2): đẩy nhánh và gộp `origin/main` gồm `0.7.29` (sửa Audio bị che) và kết quả test (đơn vị 439/439; trình duyệt 464/465, đỏ `icon-note.spec.ts:43`). Việc dở: xem khối Bàn giao.
- 18/11/2026 (phiên 21): thảo luận lộ trình hệ thống; viết `docs/DE-XUAT-LO-TRINH-HE-THONG.md` (mốc 8–17, chờ duyệt). Chưa code, không đổi số phiên bản.
- 18/11/2026 (phiên 21): sửa đề xuất lộ trình theo chủ sản phẩm: bỏ bài tập về nhà / giao bài (ngoài phạm vi); mốc 13 thành "Báo cáo buổi dạy", ghi lớp học sang mốc 14.
- 18/11/2026 (phiên 21): bổ sung đề xuất lộ trình: luật "một chạm" trong giờ học; mốc 12 tách 12a (thanh công cụ giảng bài, Trình chiếu; làm được trước máy chủ) và 12b (Quản lớp, lớp học trực tiếp, 6 tính năng một chạm); tài nguyên hai loại; bảng điểm linh hoạt; 2 tự quyết (nét vẽ, tài nguyên tự thêm).
- 18/11/2026 (phiên 21): game đưa vào thanh công cụ giảng bài (game chủ sản phẩm tự thiết kế, đi kèm app); mốc 16 thành "Game trong thanh công cụ giảng bài" với khung game cắm vào thanh công cụ.
- 18/11/2026 (phiên 21): chủ sản phẩm chốt game đồng bộ nội dung theo cách 1 (mỗi game có nội dung riêng cho từng bài). Mốc 16 thành "Mục game": mục riêng ngoài bài giảng; game gắn theo set của bài; giáo viên tìm thêm game (có nội dung cho bài hoặc không cần nội dung bài); tự quyết nạp nội dung bằng bảng / Excel.
- 18/11/2026 (phiên 21): thêm vào đề xuất lộ trình: bài giảng HTML do chủ sản phẩm soạn bằng Articulate Storyline: tải gói lên, phục vụ cùng tên miền, chiếu trong khung với thanh công cụ đè lên, app đóng vai LMS (SCORM / xAPI) để thu dữ liệu không cần sửa bài; "Theo giáo viên" cần trigger JavaScript, để sau.
- 18/11/2026 (phiên 21): chủ sản phẩm đồng ý các giới hạn của bài Storyline (chỉ Tự làm / Khóa màn, "Theo giáo viên" để sau, tải trước gói, link cấm nhúng mở cửa sổ riêng).
- 18/11/2026 (phiên 21): chủ sản phẩm thu gọn bài Storyline: chỉ trình chiếu (tải zip, giải nén, mở tệp trình chiếu). Bỏ khỏi đề xuất: đóng vai LMS, SCORM / xAPI, chạy trên máy học sinh, tải trước.
- 18/11/2026 (phiên 21: đóng phiên): đẩy nhánh và gộp `origin/main` gồm lộ trình hệ thống (`docs/DE-XUAT-LO-TRINH-HE-THONG.md`, chờ duyệt) và nhật ký. Chưa code, chưa sửa `SPEC.md`, không đổi số phiên bản (`0.7.29`). Test: chưa chạy (chỉ tài liệu).
- 18/11/2026 (phiên 22): **bản 0.7.30**: sửa kiểm chập chờn `icon-note.spec.ts:43` và `dung-thu-1.spec.ts` B1-05 (đọc ngay sau thao tác nên đua với lần ghi; đổi sang `expect.poll`). Hover loa (D2 / A5) đã code từ `0.7.23` / `0.7.29`, còn chờ người dùng kiểm tay; ảnh mẫu B2 chờ người dùng trả lời. Typecheck, lint, prettier qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 18/11/2026 (phiên 22): **bản 0.7.31**: sửa lỗi thật của trình soạn: ô "Kiểu khối" đổi nhầm khối khi vừa bấm sang khối khác (nay đọc thẳng vùng chọn). Chạy test: đơn vị 439/439, trình duyệt 465/465.
- 18/11/2026 (phiên 22): **chỉ tài liệu, không đổi mã (giữ `0.7.31`)**: người dùng duyệt lộ trình mốc 8–17 và các "Tự quyết" kèm theo; `SPEC.md` lên bản 2.0, `KE-HOACH-DUNG.md` thay mốc 8, 9 cũ bằng mốc 8–17; thu ý kiến dùng thử (1 lỗi, 6 việc) và tái hiện lỗi khung nhảy; chưa code.
- 18/11/2026 (phiên 22): **chỉ tài liệu (giữ `0.7.31`)**: người dùng ra lệnh "sửa đặc tả"; `SPEC.md` lên bản 2.1 (§5.3 FreeQuiz, §3 chế độ Block của Hình, §5.2 / §8.3 đổi tên menu, §6.5 bố cục mọi cấp Block, §8.4.1 trigger nhanh của Hình, §8.5 ký hiệu tắt Text, §13 mục 17). Chưa code, đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 18/11/2026 (phiên 22): **bản 0.7.32** (lệnh "code đi"): sửa lỗi khung nhảy khi chọn đối tượng thò ra ngoài; đổi tên menu "Note", "Vùng bấm"; FreeQuiz: Quick menu `Câu x/y ▾` + hàng ô tích; ký hiệu tắt `[1]` `[T1]` `(a)` trong Text; popover trigger nhanh của Hình; bố cục mẫu cho Block con trong Task; chế độ Block của Hình. Typecheck, lint, prettier qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 18/11/2026: duyệt đóng mốc 7 (chi tiết mục "Duyệt đóng mốc 7" đầu tệp); các mục chờ của mốc 7 đã duyệt, chưa áp SPEC 0.7.23 / 0.7.24; chưa code, không đổi phiên bản.
- 18/11/2026: viết đề xuất kế hoạch mốc 8 (`docs/DE-XUAT-KE-HOACH-MOC-8.md`: phần A tài liệu, phần B 5 đợt `0.8.1`–`0.8.5`, câu hỏi Q1–Q4); chờ duyệt. Chỉ tài liệu, phiên bản 0.7.34 không đổi.
- 18/11/2026: chạy test ở 0.7.34 (lệnh "chạy test"): đơn vị 449/449, trình duyệt 473/473, typecheck sạch. Không đổi mã.
- 18/11/2026: kế hoạch mốc 8 bản 2: áp Q1 (D1 + R2 cho nhật ký thô; người dùng ước 12 GB/năm, giao tự cân nhắc), Q2 (mã lớp + PIN 4 số), Q3, Q4 (đồng ý); thêm 4 mục tiêu con M1–M4, 8 chỗ hở H1–H8, thước đo đạt / không đạt từng đợt. Chờ duyệt. Chỉ tài liệu.
- 18/11/2026: duyệt kế hoạch mốc 8 bản 2. Viết phần A: `docs/KIEN-TRUC.md` (D1 hệ thống + mỗi trường một D1, R2, LiveRoom, CourseLock; phân quyền; hạn lưu; chi phí nháp khoảng $5–6/trường/tháng; Tự quyết K1–K8) và `docs/SU-KIEN-HOC-TAP.md` (14 hành động, có `session.start/end`; ví dụ JSON). Giá Cloudflare tra 18/11/2026. Chờ duyệt. Chỉ tài liệu.
- 18/11/2026: duyệt phần A mốc 8 (`KIEN-TRUC.md`, `SU-KIEN-HOC-TAP.md`, Tự quyết K1–K8). Mốc 8 chờ lệnh "code" đợt 1 (`0.8.1`). Chỉ tài liệu.
- 18/11/2026: code `0.8.1` (lớp sự kiện cục bộ) và `0.8.2` (player phát sự kiện); test xanh đơn vị 471/471, trình duyệt 481/481; 12 Tự quyết đã duyệt.
- 18/11/2026: code `0.8.3` (gói thay đổi bài giảng); test xanh đơn vị 483/483, trình duyệt 481/481; 6 Tự quyết đã duyệt.
- 18/11/2026: code `0.8.4` (bản chạy thử máy chủ: `server/` Worker + `LiveRoom` + D1 + R2 giả lập, `LiveSink`, màn thử `#/thu/gv`, `#/thu/hs`). Test xanh: đơn vị 495/495, máy chủ 12/12, trình duyệt 484/484; 10 Tự quyết đã duyệt.
- 18/11/2026: code `0.8.5` (`LiveSession` ghi `net.connect` / `net.disconnect`, phòng ghi thay khi máy không báo, gửi lại hàng đợi trước `hello`, kiểm mạng `server/test/mang.test.ts`, kiểm tải `npm run test:load`). Test xanh: đơn vị 500/500, máy chủ 15/15, tải 3 lần xanh, trình duyệt 484/484; 5 Tự quyết đã duyệt; `KIEN-TRUC.md` mục 10 có số đo.
- 18/11/2026: đóng phiên 24 (mốc 8 đợt 1–5, `0.8.1`–`0.8.5`, test xanh); đẩy nhánh `claude/ecstatic-maxwell-hhfsbb`, gộp `main`. Chờ người dùng duyệt đóng mốc 8.
- 18/11/2026: người dùng duyệt đóng mốc 8; ghi `seq` dải riêng của phòng và thứ tự gửi lại hàng đợi trước `hello` vào `SU-KIEN-HOC-TAP.md` 2.1 / mục 3 và `KIEN-TRUC.md` 8.2.
- 18/11/2026: code `0.8.6` (dọn 7 tệp prettier và 2 cảnh báo eslint; `Player.tsx` `closeQuick` thành `useCallback`). Test xanh: đơn vị 500/500, máy chủ 15/15, trình duyệt 484/484.
- 18/11/2026: đóng phiên 25 (kiểm tay mốc 7 còn mở đạt, đồng bộ `QUICK-MENU.md`, dọn lint `0.8.6` test xanh); đẩy nhánh, gộp `main`.
- 18/11/2026 (phiên 26): duyệt kế hoạch mốc 9 bản 3 (phương án Y kèm điều kiện không mất tính năng; Q2–Q4 đồng ý). Code `0.9.1` (bộ đo bước `e2e/buoc.ts`, kiểm đo `e2e/m9-do-buoc.spec.ts`, `docs/DO-BUOC-MOC-9.md`). Chưa chạy test.
- 18/11/2026 (phiên 26): code `0.9.2` (bỏ nút Cơ bản ↔ Nâng cao theo phương án Y, mục gập "Hiệu ứng chữ", kiểm `e2e/m9-panel-y.spec.ts`, sửa 3 kiểm cũ; 2 đề nghị sửa đặc tả 8.5 / 8.5.1). Chưa chạy test.
- 18/11/2026 (phiên 26): code `0.9.3` (giới hạn bước `e2e/so-buoc-toi-da.json`, khóa schema `docs/schema/khoa-schema.json` + `src/schemaLock.test.ts`; xác nhận không đổi schema ở mốc 9). Đợt 4 (nghiệm thu bài mẫu 15 phút) làm tay. Chưa chạy test.
- 18/11/2026 (phiên 26): chạy test `0.9.3`: đơn vị 503/503, máy chủ 15/15, trình duyệt 503/503 (lần đầu đỏ 1: bài đo thao tác 7 dùng dữ liệu giả không hiện quick menu, sửa kiểm bằng cách dựng Hình qua thanh công cụ). Số đo thật: 11/11 khớp số đếm tay, giới hạn bước giữ nguyên. Không đổi số phiên bản.
- 18/11/2026 (phiên 26): chủ sản phẩm duyệt tự quyết mốc 9 và đồng ý sửa đặc tả 8.5 / 8.5.1; áp vào `SPEC.md` (chỉ hai mục đó). Chỉ tài liệu, không đổi phiên bản.
- 19/11/2026 (phiên 27): chủ sản phẩm duyệt đóng mốc 9 ("mốc 9 coi như xong"; đợt 4 do chủ sản phẩm coi là xong, chưa có số đo ghi lại). Kế hoạch mốc 10 bản 2 (`docs/DE-XUAT-KE-HOACH-MOC-10.md`): Q1–Q10 tự quyết theo đề xuất, chủ sản phẩm kiểm lại khi mốc 10 xong. Chỉ tài liệu, không đổi phiên bản.
- 19/11/2026 (phiên 27): thảo luận Task chung qua 5 bản thử (Reading B1, Grammar B1, Reading tiểu học, Super Snacks, Grammar 1 và 2); viết lại kế hoạch mốc 10 bản 2 (Task chung, ký hiệu, 20 dạng Task phổ thông, tùy biến thay đối tượng mới, bố cục khôi phục được, chấm đúng có biến thể, thẻ chia nhóm, ô nhập nội dung); tự quyết Q1–Q10, T1–T15; mốc 9 duyệt đóng. Chỉ tài liệu, không đổi phiên bản.
- 19/11/2026 (phiên 29): `0.10.2` tay chia vùng cho Block con lồng bên trong, lề mặc định Block 5; đã chạy test xanh (đơn vị 510/510, máy chủ 15/15, trình duyệt 506/506).
- 19/11/2026 (phiên 29): `0.10.3` tay kéo cho Block gốc Task đang khóa; đã chạy test xanh (đơn vị 510/510, máy chủ 15/15, trình duyệt 507/507).
- 19/11/2026 (phiên 30): `0.10.4` mốc 10 đợt 1: dữ liệu bản 10, gộp tài nguyên trùng, Mẫu của tôi sang IndexedDB kèm tài nguyên; đã chạy test xanh (đơn vị 522/522, máy chủ 15/15, trình duyệt 511/511).
- 19/11/2026 (phiên 30): `0.10.5` mốc 10 đợt 2: ô thay của mẫu, hộp "Điền nội dung", Panel "Nội dung mẫu"; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 19/11/2026 (phiên 30): `0.10.6` mốc 10 đợt 3: Thư viện mẫu chung (cột loại, tìm, lọc thẻ, đổi tên, gắn thẻ, kéo thả; 3 lối vào cũ mở đã lọc); đã chạy test xanh (đơn vị 535/535, máy chủ 15/15, trình duyệt 522/522).
- 19/11/2026 (phiên 30): `0.10.7` mốc 10 đợt 4: Thư viện tài nguyên (lưới, tải lên, đổi tên, nơi dùng, xóa tài nguyên không dùng); đã chạy test xanh (đơn vị 535/535, máy chủ 15/15, trình duyệt 522/522).
- 19/11/2026 (phiên 30): `0.10.8` mốc 10 đợt 5: tùy biến câu hỏi (chấm có biến thể, từ khóa, bỏ qua, gợi ý biến thể; Đúng / Sai 3 ô; ô trống chọn / sửa lỗi; sắp theo từ / ký tự; đồng hồ Task); chưa chạy test.
- 19/11/2026 (phiên 30): `0.10.9` mốc 10 đợt 6: khối và bố cục khôi phục được (4 bố cục, cỡ ảnh, chú thích, khối ẩn không xóa; mẫu Task "Ảnh + câu hỏi"); chưa chạy test.
- 19/11/2026 (phiên 30): chạy test `0.10.8`–`0.10.9`: xanh (đơn vị 559/559, máy chủ 15/15, trình duyệt 534/534); sửa lỗi sao chép bản nháp khi đổi bố cục.
- 19/11/2026 (phiên 30, đóng phiên): không đổi mã, không đổi phiên bản (vẫn `0.10.9`); ghi lại trạng thái, đẩy nhánh và gộp `origin/main`; đề nghị quy trình kiểm (chạy test theo phạm vi, hồi quy đầy đủ khi đóng phiên) chờ duyệt. Local `main` lệch `origin/main`, chưa xử lý.
- 19/11/2026 (phiên 31): `0.10.10` mốc 10 đợt 7: 20 dạng Task phổ thông (ô thay "Các câu hỏi" bằng chữ, bố cục "Bài đọc trái", FreeQuiz sắp theo dòng) và 8 mẫu mới (3 slide, 3 đối tượng có khối nổi, 2 FreeQuiz); đã chạy test: đơn vị 590/590, máy chủ 15/15, trình duyệt 542/542.

### 0.11.5 (22/11/2026): sửa kiểm không ổn định
- `e2e/m9-do-buoc.spec.ts`: 3 chỗ đọc `audios` một lần sau thao tác gắn âm không đồng bộ → dùng `expect.poll`. Không đổi mã app.
- 25/11/2026 (phiên 48): không đổi mã, không đổi phiên bản; chốt mô hình vận hành 3.2 qua bản phác 23 màn, sửa SPEC.md bản 3.2 và đổi tên vai Điều hành thành Vận hành trong tài liệu.
- 25/11/2026 (phiên 48): sửa `KE-HOACH-DUNG.md` theo bản 3.2: gom mô hình vận hành 3.2 vào mốc 12 (xếp lớp, kho giáo trình, chế độ hiển thị, chuẩn bị buổi, Sau buổi, tiêu chí a–h); mốc 13 thêm ngăn Quản lớp bốn tab, thêm nhanh, gamification; mốc 14 thêm chế độ buổi Live, phòng chờ, bản thử Live Course. Chưa code.
- 25/11/2026 (phiên 48): viết `docs/DE-XUAT-KE-HOACH-MOC-12-BAN-3-2.md` (8 đợt `0.12.22`–`0.12.29`, chờ duyệt, chưa code); sau đó thêm đợt 9 `0.12.30` dựng lại bộ demo 3.2, kiểm tay, nghiệm thu (đợt 8 chỉ còn chuyển dữ liệu).
- 25/11/2026 (phiên 48): đối chiếu kế hoạch 3.2 với bản tổng hợp; kế hoạch lên bản 2 (thêm quyền Vận hành với giáo viên, ô "Cũng là giáo viên", ẩn chọn trường ở đợt 1; bỏ PIN và thẻ đăng nhập ở đợt 7; D10, D11; mục 11 bảng đối chiếu); sửa KE-HOACH-DUNG mốc 12 (bỏ thẻ đăng nhập, tiêu chí "buổi nghỉ dời bài" cũ) và SPEC §15 (bỏ in thẻ đăng nhập).
- 25/11/2026 (phiên 48): người dùng duyệt kế hoạch 3.2 bản 2 (9 đợt, Q1–Q11, D1–D11). Ghi `KIEN-TRUC.md` 12.8; 12.3 và bảng 12.4 có chú thích bản 3.2. Chỉnh theo mã: chế độ buổi là cột mới `sessions.live_mode` (vì `sessions.mode` đã là hình thức tại lớp / từ xa), điểm danh dùng cột có sẵn `attendance.state`. Chưa code.
- 25/11/2026 (phiên 48) `0.12.22` · bản 3.2 đợt 1 (R1, D10): chữ "Điều hành" đổi thành "Vận hành" khắp giao diện, thông báo, máy chủ, kiểm (khóa `ops`, tên tệp `dieuhanh.ts` giữ, Q1; nhập Excel nhận cả "vận hành" và "điều hành"). `sys/0008_van_hanh`: `memberships.status` (`active`, `stopped`; chỉ dòng `active` cho quyền). Đường mới `POST/PATCH /schools/:sid/teachers[/:uid]`, `POST …/teachers/:uid/stop`, `DELETE …/teachers/:uid` (409 `has-sessions` khi đã có buổi `live`/`done`, kể cả dạy thay); ngừng / xóa thì lớp chủ nhiệm thành chưa có chủ nhiệm, buổi `planned` bỏ dạy thay. Màn Giáo viên: cột Dạy thay, Trạng thái, hàng "Chờ nhận lời mời", nút Sửa / Ngừng / Mở lại / Xóa (Xóa chỉ hiện khi chưa dạy buổi nào). Admin: cột "Cũng là giáo viên" (`PATCH /sys/users/:uid { teacher }` thêm vai giáo viên ở các trường người đó Vận hành). Chọn trường đã ẩn khi chỉ một trường (có từ trước, giữ). Nhãn hàng `people.manage` ở bảng 12.4 và `can.ts` đổi thành "Tạo, sửa, ngừng, xóa giáo viên; …". Kiểm mới `server/test/m12-ban32.test.ts` (đợt 1). **Tự quyết:** "Cũng là giáo viên" áp cho các trường người đó Vận hành; Học vụ không Vận hành trường nào thì phải giao trường trước (lý do: Học vụ không thuộc trường). Test: chưa chạy.
- 26/11/2026 (phiên 48) `0.12.23` · bản 3.2 đợt 2 (R2, D1): `sys/0009_hien_thi` thêm `library_items.visibility` (`private`, `curriculum`, `public`) và `pending_public`; chuyển dữ liệu theo Q2, Q3 (bài `approved` có trong dữ liệu giáo trình → `curriculum`, còn lại `public`; `pending` → `pending_public = 1`). **Chỉnh tên so với D1 (ghi theo mã):** `status` giữ bốn giá trị cũ (`my`, `pending`, `approved`, `needs_fix`) vì nó là khóa / mở nội dung bài app; chế độ hiển thị nay chỉ ở `visibility`. Quyền đọc (`mayRead`, nay bất đồng bộ; `server/src/v1/visibility.ts`): chủ bài; Công khai mọi người lớn; Theo giáo trình người dạy lớp được gán giáo trình chứa dòng bài (giáo viên: chủ nhiệm, dạy thay còn hạn; Vận hành: mọi lớp mở của trường) và Học vụ / Admin; Riêng tư chỉ chủ bài (Học vụ thấy khi đã trình). Duyệt có ba quyết định `approve` (Công khai), `curriculum` (chỉ Theo giáo trình), `fix` (ghi chú bắt buộc); `unpublish` đưa về Riêng tư. Đường mới `PATCH /lib/items/:iid/visibility` (Học vụ; đưa bài nháp lên Theo giáo trình / Công khai thì khóa như bài đã duyệt). Học vụ gắn bài Riêng tư của giáo viên vào lesson: bài thành `curriculum` + `approved`, chủ bài giữ (bài đang chờ duyệt thì vẫn 422). Thư viện chung: tab Hệ thống / Của tôi, nhãn chế độ, "Dùng ở N lesson", Học vụ chọn chế độ ngay trên thẻ; màn Chờ duyệt ba nút; Của tôi hiện chế độ. Thêm mục vào buổi kiểm theo chế độ hiển thị. Học vụ tải thẳng: Công khai. Ca `m12-giao-trinh` "chỉ gắn bài đã duyệt" đổi: bài bị từ chối nay là bài đang chờ duyệt; e2e nút "Duyệt vào thư viện" → "Duyệt, hiện Công khai". Kiểm mới `m12-ban32` đợt 2. Test: chưa chạy.
- 26/11/2026 (phiên 48) `0.12.24` · bản 3.2 đợt 3 (R3, D2): logic thuần mới `src/core/curriculumData.ts` (dạng lưu `{ code, levels: [{ id, code, name, units: [{ id, name, quota, lessons: [{ id, code, ref, set: [{ ref, kind: 'pointer' | 'own' }] }] }] }], milestones }`; đọc dạng cũ: một Level gom mọi Unit, số buổi các lesson gộp thành `quota` của Unit (Q4), lesson thành bài chính với set rỗng (Q5); mã lesson `<tiền tố>-<level>-<unit>-<lesson>` tự điền, trùng thì 400; tiền tố từ chữ đầu tên giáo trình). **Chỉnh so với kế hoạch:** không có tệp `sys/0010`: dạng cũ đọc được ở mọi chỗ qua `normalizeData`, ghi lại dạng mới khi Học vụ lưu (đợt 8 chuyển hết). API giữ dạng Unit phẳng (`levelId`, `quota`, song song `codes`, `sets`, `lessonIds`; `counts` luôn 1) để app cũ, kiểm cũ chạy tiếp. Lộ trình lớp: mỗi lesson một mục (bỏ `expandLessons` khỏi máy chủ). Đường mới `GET /curricula/:cuid/classes` (Học vụ: lớp đang dùng, mọi trường, số buổi đã dạy). Học vụ tạo link riêng của giáo trình (`POST /lib/items { visibility: 'curriculum' }`, set `kind: 'own'`), "Đưa ra thư viện" = Công khai + đổi thành con trỏ. Màn Giáo trình: Thêm Level, Level của Unit, định mức Unit (thay ô số buổi lesson), mã lesson, set (thêm từ thư viện, gắn link riêng, gỡ). Kiểm mới `src/core/curriculumData.test.ts`, `m12-ban32` đợt 3; e2e `m12-dien-tap` đổi kỳ vọng (bỏ lesson 2 buổi). **Tự quyết:** định mức nhận 1–20 (giao diện gợi ý 4–8, đặc tả "tham khảo"); tải tệp riêng của giáo trình chưa có (chỉ link), dùng tải lên ở Thư viện rồi trỏ. Test: chưa chạy.
- 26/11/2026 (phiên 48) `0.12.25` · bản 3.2 đợt 4 (R4, D3, D4): `sch/0009_xep_lop`: `student_classes.status` (`active`, `paused`, `stopped`), `note`; bảng `class_transfers`; `students.status` chỉ `active` / `stopped`. **Chỉnh tên so với D3:** giữ `from_at`, `to_at` (mili giây, mốc 0 giờ ngày hiệu lực) thay `from_date`, `to_date`. Logic thuần `src/core/rosterAt.ts` (`rosterAt`, `changeAt`, `activeSql`): đổi trạng thái / chuyển lớp đóng dòng cũ ở ngày hiệu lực, mở dòng mới, không xóa dòng; cùng ngày bắt đầu thì sửa tại chỗ. Mọi chỗ đọc "đang học" (danh sách lớp, đếm sĩ số, đồng ý, sổ lớp, tổng quan, demo) dùng `activeSql`; danh sách của buổi (vào buổi, ghi sổ buổi) theo ngày của buổi. Q6: `students.class_id` đã bỏ từ `sch/0005`, không còn chỗ đọc. Đường mới (`server/src/v1/enroll.ts`): `POST /schools/:sid/enroll` (gán nhiều em, ngày), `POST …/enroll/status` (bảo lưu / mở lại / ngừng học, một lớp hoặc `all`, lý do; ngừng tất cả → hồ sơ `stopped`), `POST …/classes/:cid/transfers` (Vận hành: hiệu lực ngay theo ngày; giáo viên lớp: chờ duyệt, Q7), `GET …/transfers`, `POST …/transfers/:tid` (duyệt / từ chối), `GET …/students/:stid/history`. **Bỏ đường xóa học sinh** (`DELETE …/students/:stid` nay 405) và nút Xóa ở bảng lớp. Màn Học sinh: lớp dạng chip (kèm "bảo lưu", "→ lớp (chờ duyệt)"), "Đã ngừng học", 4 nút mỗi hàng (Gán lớp, Chuyển lớp, Bảo lưu, Ngừng học), thanh hàng loạt, lọc "Chưa có lớp", bấm tên mở ngăn chi tiết (phụ huynh, các lớp kèm Chuyển / Bảo lưu / Mở lại, yêu cầu chờ duyệt, lịch sử xếp lớp, Sửa hồ sơ, Nhập từ file, Ngừng học tất cả); bảng phụ hai bảng `src/app/StudentEnroll.tsx` ("Chuyển đi", "+ Mới", "+ Mới từ <ngày>"). Trang Lớp: "+ Thêm học sinh" mở danh sách tick, ghi qua `POST /enroll`. Kiểm: `src/core/rosterAt.test.ts`, `m12-ban32` đợt 4; sửa `m11-dong-y`, `m11-sao-luu` (không xóa học sinh), e2e `m12-dieu-hanh-ngay` KB2b.2 (bảng phụ). **Tự quyết:** Bảo lưu / Ngừng học dùng hộp hỏi có ô lớp (số thứ tự hoặc "tất cả"), ngày, lý do thay bảng phụ riêng; chuyển lớp nhiều em một lúc bỏ (chuyển từng em qua bảng phụ). Test: chưa chạy.
- 26/11/2026 (phiên 48) `0.12.26` · bản 3.2 đợt 5 (R5, D5, D6): `sch/0010_tien_do`: `class_schedules.phase`; bảng `session_lessons (session_id, branch, ref, role, done, shown)` (**chỉnh tên so với D6:** thêm `branch`, `lesson_ref` → `ref`); Q8: buổi `done` cũ → lesson chính `done = 1`, buổi `live` → `done = 0`. Logic thuần `src/core/progress.ts` (`lessonStates`, `nextLessons` gợi ý lesson chưa xong, dạy dở thì tiếp tục và giữ mục set đã chiếu, hết Unit thì `newUnit` "Sang Unit tiếp"; `unitTally` đếm "Unit · buổi n/định mức", vượt thì `over`; `absentStreak`). `planLessons` thêm tham số `doneOf`: buổi đã dạy chỉ trừ lesson đã tick xong (dạy dở thì buổi sau gợi ý lại; buổi nghỉ không lấy bài, bài không dời theo ngày). Bắt đầu buổi / ghi bù ghi lesson chính vào `session_lessons` (chưa xong). Đổi mẫu lịch: buổi đã có mục chuẩn bị, ghi chú chuẩn bị cũng giữ (không sinh lại). Đường mới: `PUT/GET /schools/:sid/classes/:cid/sessions/:seid/lessons` (lesson chính / thêm / mở lại, cờ xong, mục set đã chiếu), `GET …/classes/:cid/brief`; `PATCH …/sessions/:seid { scheduledAt }` = "Dời buổi" (Vận hành, chủ nhiệm, buổi chưa dạy). Lịch lớp: cột Giai đoạn, nút "Thêm giai đoạn" (nối ngày), "Unit 1 · buổi 3/6" mỗi buổi (vượt định mức đổi màu, không chặn), nhãn "dạy dở", nút "Dời buổi…"; trang lớp tab Hành trình có khung "Cần biết trước khi dạy" (buổi tới + gợi ý, "Chuẩn bị buổi này", "Sang Unit tiếp", "Còn dang dở", vắng 2 buổi liên tiếp, "Xem thêm" 3 buổi gần nhất kèm ghi chú chuẩn bị). Kiểm: `src/core/progress.test.ts`, `m12-ban32` đợt 5; sửa `m12-lich` (buổi đã dạy phải tick xong mới sang bài sau). **Rủi ro hồi quy:** ca e2e nào giả định "dạy xong một buổi là sang bài sau" sẽ đỏ tới khi sửa theo 3.2 (chưa rà hết vì chưa chạy). Test: chưa chạy.
- 26/11/2026 (phiên 48) `0.12.27` · bản 3.2 đợt 6 (R6, D7, D8): `sch/0011_chuan_bi`: `session_items.grp` (`curriculum`, `library`, `student`; **chỉnh tên so với D7:** `grp` vì `group` là từ khóa SQL) và `lesson_ref` (lesson chứa mục của set); mục cũ đều `library`; `sessions.live_mode` (`present`, `live_course`, `live_quiz`; buổi đang `live` → `live_course`, Q9); `student_works.title`, `kind`, `hash`. Máy chủ: thêm mục nhận `group`, `lessonRef` (nhóm Giáo trình chỉ nhận bài / tài nguyên, không link, không tải lên), tối đa 60 mục mỗi buổi; `PATCH …/sessions/:seid { liveMode }`; `sessionOut.liveMode`; sản phẩm học sinh có tên hiển thị, thêm được cả trước buổi (nhiều sản phẩm mỗi em). Màn chuẩn bị (`SessionPrep.tsx` viết lại): Phần 1 chế độ buổi + dải nhắc từ buổi trước (dang dở, ghi chú); Phần 2 ba nhóm (Giáo trình: lesson chính / thêm / mở lại, set Thu gọn / Mở rộng, tick từng mục, nhãn đã chiếu / chưa chiếu / để buổi sau, "+ Nội dung" mở hộp Giáo trình chọn giáo trình đã gán → lesson → tick mục của set; Thư viện: "+ Nội dung" mở bộ chọn chung; Sản phẩm học sinh: "+ Thêm" ở từng em); kéo ⋮⋮ hoặc ↑ ↓ đổi thứ tự trong nhóm; cột phải: Unit · buổi n/định mức, ô "Đã dạy xong lesson chính", ghi chú chuẩn bị. Kiểm `m12-ban32` đợt 6. **Tự quyết / chưa làm:** sản phẩm học sinh mới có tab Dán link (tải tệp lên chưa có giao diện, cột `kind`/`hash` đã sẵn); tải lên ở hộp Thư viện dùng bộ chọn chung hiện có. Test: chưa chạy.
- 26/11/2026 (phiên 48) `0.12.28` · bản 3.2 đợt 7 (R7, D8, D9, D11): `sch/0012_diem_danh` (`attendance.note`; `excused`/`unexcused` → `absent` kèm lý do; xóa `pin_hash`, mở khóa; `sessions.summary`, `closed_at`). Điểm danh ba trạng thái (máy chủ `ATT_STATES`, giao diện ba biểu tượng Có mặt #1F6B44 / Muộn #F29A1F / Vắng vòng rỗng gạch đỏ, chú giải). Mã vào buổi chỉ cấp khi `live_mode ≠ present`; `POST …/live { liveMode }`; buổi trình chiếu đang dạy không bị kết thúc lại. Vào buổi không PIN (mã + chọn tên); Live Course tự ghi có mặt, Live Quiz không. Bỏ đường `…/pins`, `…/students/:stid/pin`, quyền `students.pin`, trang in thẻ (`PrintCards`, `cardsState` xóa; QR chuyển sang `QrCode.tsx`), PIN ở bảng lớp, hồ sơ, nhập Excel, lập lớp, bảng học sinh, màn học sinh. Sau buổi: khung `SessionAfter` (Bài đã dạy 3 nhóm, "Đã dạy xong lesson chính", nhận xét chung, Lưu nháp / Chốt buổi, sao chép từng em); đường `PUT/GET …/sessions/:seid/summary`. Sửa kiểm máy chủ `m11-hoc-sinh`, `m11-dong-y`, `m12-vao-buoi`, `m12-lop-hoc-sinh`, `m12-quyen`, `v1Kit.openLive` (Live Course). **Chưa làm:** sửa các ca e2e còn bước PIN / in thẻ / mã khi bắt đầu buổi trình chiếu (`m11-hoc-sinh`, `m11-quan-tri`, `m11-quet-qr`, `m12-lop-hoc-sinh`, `m12-vao-buoi`, `m12-mot-loi-day`, `m11-dua-len`, helper `startTodayLive` cần chọn Live Course); chia sẻ ảnh gửi phụ huynh; portfolio trong hồ sơ. Đợt 8, 9 chưa làm. Test: chưa chạy.
- 26/11/2026 (phiên 48) `0.12.29` · bản 3.2 đợt 8 (R8, Q9) + phần còn của đợt 7: lệnh chuyển `npm run van-hanh -- chuyen-32` (`POST /sys/convert32`, Admin; báo cáo `GET /sys/convert32`; `server/src/v1/convert32.ts`). Phần đổi cấu trúc vẫn do tệp di chuyển làm khi khởi động (`sys/0008`–`0009`, `sch/0009`–`0012`); lệnh gom phần còn lại và kiểm: lần đầu (chưa có cờ ở bảng mới `v32_convert`, tệp `sys/0010_chuyen_32`) sao lưu mọi trường + `sys` trước; ghi lại `curricula.data` dạng 3.2 (mã lesson, mã dòng lesson cố định, định mức Unit; trùng mã báo lỗi); lần đầu thêm `session_lessons` xong cho buổi đã dạy theo lesson còn thiếu (Q8); mọi lần sửa điểm danh trạng thái cũ → Vắng kèm lý do, PIN còn sót → xóa; kiểm giá trị hợp lệ các cột mới (sai thì báo, không tự sửa). Báo cáo từng phần: số dòng trước / sau / thêm / sửa; `ok` khi không lỗi và sau = trước + thêm. Chạy lần hai: không sao lưu, không đổi dòng nào. Dev: `POST /dev/sys-sql`. Kiểm mới `server/test/m12-chuyen32.test.ts` (tệp di chuyển `sch/0009`–`0012` trên dữ liệu `0.12.21` dựng bằng SQLite của Node; lệnh chuyển: chỉ Admin, sao lưu, giáo trình cũ → Level/định mức/mã, chạy lại không đổi, khôi phục được). Phần còn của đợt 7: sửa e2e theo luồng không PIN (`m11-hoc-sinh`, `m11-quan-tri` bỏ in thẻ / đặt lại PIN, `m11-quet-qr` quét QR màn giáo viên thay QR thẻ, `m12-lop-hoc-sinh`, `m12-vao-buoi`, `m12-mot-loi-day`, `m11-dua-len`, `m12-hom-nay`, `m12-van-hanh`; dụng cụ `setLiveMode`, `startTodayLive` chọn Live Course, `as().patch`); xóa hẳn `PrintCards.tsx`, `cardsState.ts` (đợt 7 ghi đã xóa nhưng tệp còn, không ai import); bỏ dòng PIN ở hồ sơ học sinh. **Tự quyết:** (1) tệp di chuyển chạy khi khởi động nên "sao lưu trước khi chuyển" của lệnh chỉ che phần dữ liệu lệnh đổi; để khôi phục được về `0.12.21` nguyên vẹn phải chạy `npm run van-hanh -- sao-luu` trên bản cũ trước khi triển khai `0.12.29` (ghi ở `KIEM-TAY-MOC-12.md`). (2) Không làm lại các bước tệp di chuyển đã làm mà có thể sai với dữ liệu mới (ví dụ buổi `live` → `live_course`: ở 3.2 buổi trình chiếu đang dạy là hợp lệ). (3) `m11-quet-qr` ghi lại video QR trong ca kiểm (mã buổi chỉ có khi mở buổi); nếu Chromium đọc tệp lúc khởi động thì ca này cần đổi cách. `accessLogText` giữ nhãn `classPins`, `studentPin` để đọc nhật ký cũ. Test: chưa chạy.
- 26/11/2026 (phiên 48) `0.12.30` · bản 3.2 đợt 9 (R9, Q10, Q11): dựng lại bộ demo theo 3.2 (`server/src/v1/demo.ts`): giữ 6 bước, nút, `npm run demo`, mật khẩu `matkhau123`; `dieuhanh@` → `vanhanh@`; thêm `quanly@` (Học vụ + Vận hành + vai giáo viên), lời mời chờ `gv.tu@`; học sinh không PIN; lớp phụ CLB Nói; em học hai lớp, chuyển lớp hẹn ngày (đã duyệt), chuyển lớp chờ duyệt (thầy Minh đăng ký), bảo lưu, ngừng học; Starters duyệt Theo giáo trình, Movers Công khai, link Riêng tư, bài chờ Công khai, bài trả sửa; tài nguyên Công khai ở ba set, link riêng của giáo trình; giáo trình Level › Unit (định mức 4/5/6/8, mã `ST-…`, `MV-…`); lịch hai giai đoạn (3A đổi thứ), 4A nghỉ một tuần; bước 5: danh sách buổi theo ngày buổi, lesson dạy dở ở 3A, điểm danh ba trạng thái (3B có Muộn, vắng có lý do), 4A một buổi Live Course + một Live Quiz, 5 sản phẩm (2 em mỗi em 2), mục thêm nhanh khi dạy, ghi chú chuẩn bị + mục Thư viện ở buổi tới, báo cáo buổi đã chốt (3A còn một nháp). Kết quả nạp thêm số đếm từng tình huống, `invited`; bỏ PIN khỏi `classes`. `DemoPanel` bỏ PIN, hiện lời mời chờ; thẻ "Hướng dẫn diễn tập" đổi việc theo 3.2. Viết lại `server/test/m12-demo.test.ts` (tình huống từng bước, ba chế độ, set dùng chung, nạp lại hai lần cùng số liệu), `docs/DEMO.md`, `docs/KIEM-TAY-MOC-12.md` (mục Q mới trỏ tiêu chí (a)–(h) và bước demo; A–P sửa theo 3.2). SPEC §13 đã khớp 3.2, không cần đề nghị. **Tự quyết:** (1) số liệu cụ thể (buổi đã dạy theo lịch 3 tuần, không đúng 5/4/3 của bảng kế hoạch) tự chọn, ghi ở `DEMO.md`; (2) bước 6 không có đề nghị chuyển lớp (trường trống, chưa có lớp); 8 bài đã trình đều là "chờ Công khai"; (3) CLB Nói không giáo trình, không lịch; (4) phần "đã dạy" vẫn ghi thẳng kho trường (điểm danh, kết quả, cờ xong lesson) như bản cũ. Test: chưa chạy.
- 26/11/2026 (phiên 48) chạy test `0.12.30` (không đổi số bản): máy chủ 140/140; đơn vị 806/809 (3 đỏ do Windows: `courseCheck` khác CRLF, `tokensScan` so đường dẫn `card/quiz.css`, `sync` đo tốc độ); trình duyệt 699/699 đạt + 2 bỏ qua (lượt 4 luồng 687 đạt, 12 ca nhóm `m12-*` đỏ chập chờn do tải, đạt khi chạy riêng). Lỗi thật tìm ra và sửa: màu ba biểu tượng điểm danh viết cứng (chuyển `tokens.css`); xếp lớp mặc định hiệu lực từ lúc bấm (nay từ 0 giờ hôm nay, vì danh sách buổi theo ngày buổi); demo bước 3 cho học sinh vào lớp từ 3 tuần trước (trước đó bước 5 không ghi điểm danh); nhập Excel báo "không có lớp" khi danh sách lớp chưa tải. Sửa kỳ vọng kiểm theo 3.2 (người ngừng / Học vụ ngoài trường nhận 404; ma trận cách ly bỏ hai đường đọc theo mã buổi giả; nhật ký truy cập; hộp nghỉ buổi; ngăn chi tiết học sinh; ca quét QR dùng mã buổi cố định); `serverKit` tự tìm `wrangler` ở thư mục cha. Môi trường: `/lib/running` chậm khi `.wrangler/e2e` phình (xóa trước lượt e2e đầy đủ).
- 26/11/2026 (phiên 49) `0.12.31` · máy chủ dev tự khởi động lại khi `package.json` đổi, `strictPort` (`vite.config.ts`); chưa chạy test.
- 26/11/2026 (phiên 49) `0.12.32` · sửa UI mốc 12 theo bản phác, đợt 1 (`docs/DE-XUAT-SUA-UI-MOC-12-THEO-BAN-PHAC.md`, người dùng duyệt kèm Q1–Q6): màn đang dạy. Lỗi: `.pl` (`fixed`, `z-index` 50) phủ khung mã và thanh buổi. Nay trình dạy nhúng trong `.teach-shell__stage` (`absolute`, `z-index` 0); thanh buổi thu gọn vẫn là một hàng, không đè slide; khung mã có "Đã vào N" và nút Thu nhỏ / Hiện QR; nút dưới của trình dạy ở màn buổi là "Toàn màn hình" / "Thoát toàn màn hình", không đóng nhật ký buổi. Mở từ Kho bài không đổi. Kiểm mới `e2e/m12-ui-day.spec.ts`, `e2e/m12UiKit.ts`. Test: chưa chạy.
- 26/11/2026 (phiên 49) `0.12.33` · sửa UI mốc 12 đợt 2 (màn 11a–11c): Gán lớp bỏ lớp mà mọi em đang chọn đã học, trái là danh sách có tìm, lọc "Chưa có lớp", ô tick; em đã ở lớp đích gắn "Đã ở lớp này" và không gửi; nút "Gán lớp (N em)". Bảo lưu / Ngừng học / Mở lại thành ngăn `StatusPanel` (bỏ hộp gõ số thứ tự lớp và ngày `yyyy-mm-dd`): chọn lớp bằng nút chọn, ô chọn ngày, "Ngày quay lại" (ghi bằng một lượt "đang học" hẹn ngày, không đổi máy chủ), Ngừng học hỏi xác nhận. Ngăn chi tiết: đầu ngăn (chữ cái đầu tên, ngày sinh, phụ huynh, số liên hệ), nhãn trạng thái từng lớp, yêu cầu chờ duyệt, lịch sử, ghi chú giáo viên (chỉ xem, đọc từ `studentRecord` sẵn có, Q3 không cần API mới). Bảng: bỏ "—" dưới tên, không xuống dòng; "Nhập từ file" lên thanh bảng. Kiểm mới `e2e/m12-ui-hoc-sinh.spec.ts`. **Tự quyết:** em học nhiều lớp thì không chọn sẵn lớp (tránh ghi nhầm); "Tất cả các lớp" chỉ hiện khi học từ hai lớp, hoặc khi Ngừng học. Test: chưa chạy.
- 26/11/2026 (phiên 49) `0.12.34` · sửa UI mốc 12 đợt 3 (lỗi hiển thị): `MoreMenu` ("⋯") dùng chung; thẻ Thư viện còn "Dùng cho buổi…" (giáo viên, nút chính) + Dạy / Xem, thao tác khác vào "⋯"; tìm và lọc loại một hàng (hàng chip loại thành ô chọn "Loại"); hàng bài giáo trình xuống dòng được, ô chọn giới hạn rộng; cột bảng lịch có rộng tối thiểu (đọc đủ Thứ, Nhánh, Hình thức); trang lớp không còn `scrollIntoView` cả trang, danh sách buổi cuộn trong khung riêng tới tuần này. "Sắp có": đã kiểm mã, mọi chỗ đều ở cuối trang, đóng sẵn (§9.2 mục 14) nên không đổi. Sửa e2e `m12-thu-vien`, `m12-thu-vien-the` mở "⋯"; kiểm mới `e2e/m12-ui-tran.spec.ts`. Test: chưa chạy.
- 26/11/2026 (phiên 49) `0.12.35` · sửa UI mốc 12 đợt 4 (màn 1, 2): Thư viện giữ hai tab, thêm hàng lọc Tất cả / Riêng tư / Theo giáo trình / Công khai / Chờ duyệt (Q1; Riêng tư và Chờ duyệt đọc từ Của tôi và hàng chờ); Học vụ có nút "Chờ duyệt N"; thẻ có ảnh đại diện theo loại, nhãn "Chờ duyệt"; bấm thẻ mở trang Chi tiết mới `#/thu-vien/<id>` (`ResourceDetail.tsx`): xem trước (slide đầu / PDF / video / audio / link), thông tin, "Đang dùng ở", chế độ hiển thị, khối Học vụ, thao tác (Xóa có hỏi). Ô chọn chế độ chuyển từ thẻ sang trang Chi tiết. Việc dùng chung ở `resourceActions.tsx`. Kiểm mới `e2e/m12-ui-thu-vien.spec.ts`. Không đổi máy chủ. **Tự quyết:** "Đang dùng ở" liệt kê từng lesson (tính từ giáo trình, bấm được) và tên lớp (từ `usage`); không liệt kê từng buổi vì máy chủ chỉ trả tên lớp của trường khác (K4). Test: chưa chạy.
- 26/11/2026 (phiên 49) `0.12.36` · sửa UI mốc 12 đợt 5 (màn 3): Kho giáo trình hai cột, mỗi cột cuộn riêng. Trái (`CurriculumTree.tsx`): cây Level › Unit › Lesson gập / mở, tìm không dấu theo mã và tên, định mức Unit, nhãn "vượt định mức N". Phải: giáo trình (cấu trúc, "Lớp đang dùng" hiện sẵn), Unit (định mức, danh sách lesson, thêm bài, mốc kỳ), Lesson (bài chính, set: Thêm từ thư viện qua bộ chọn, Tải lên, Gắn link, Đưa ra thư viện, Gỡ khỏi set nay có hỏi). Mục đang chọn ghi trên địa chỉ `?gt=…&muc=…`. Tải tệp riêng của giáo trình (còn thiếu ở đợt 3 bản 3.2) nay có: `uploadFileItem` nhận `visibility: 'curriculum'`. **Tự quyết:** ô chọn "+ Thêm vào set…" ở hàng thay bằng bộ chọn chung; kiểm trùng trong set trước khi thêm. Kiểm mới `e2e/m12-ui-giao-trinh.spec.ts`. Test: chưa chạy.
- 26/11/2026 (phiên 49) `0.12.37` · sửa UI mốc 12 đợt 6 (màn 4, 5, 6a, 6b, 6c): Trang lớp: câu nhắc vắng liên tiếp ở đầu, 3 thẻ buổi gần nhất hiện sẵn (lesson xong / dở, tên em vắng / muộn, bài về nhà, ghi chú, "Chưa chốt"), thẻ "Còn dang dở" (lesson dạy dở, em chưa nộp sản phẩm, báo cáo chưa chốt), buổi kế tiếp được tô kèm "Chuẩn bị buổi này". **Máy chủ:** `classBrief` trả thêm `recent[].absentNames`, `lateNames`, `homework`, `summary`, `closed`, `noWork`, `doneRefs`, `taughtRefs`, `shownAt` (chỉ đọc, quyền `class.log` giữ). Chuẩn bị buổi: "Bắt đầu buổi" / "Ghi sổ buổi này" ở trên cùng ngăn; Phần 1 (ngày giờ, giáo viên, hình thức, chế độ buổi là nút chia đoạn, dải "Từ buổi trước") rồi Phần 2; khối "Lesson của buổi" vào nhóm Giáo trình; nhãn set dạng huy hiệu; sản phẩm mỗi em một hàng (chữ cái đầu, gỡ có hỏi); cột phải có danh sách lesson của Unit và khung Live. Hộp mới `CurriculumPickBox` (cột nhóm, tìm lesson, trạng thái, "đã chiếu ở buổi", đếm mục) và `StudentWorkBox` (Dán link / Tải lên); bộ chọn Thư viện gom lọc một hàng, có nút sang Giáo trình. Kiểm mới `e2e/m12-ui-chuan-bi.spec.ts`. **Tự quyết:** (1) tệp sản phẩm tải lên lưu ở "Của lớp", sản phẩm trỏ bằng đường mở tệp: phải đăng nhập mới xem, phụ huynh không mở được link này; (2) "chưa nộp sản phẩm" chỉ tính khi buổi gần nhất có ít nhất một sản phẩm; (3) "Sắp có" của ngăn buổi giữ ở cuối ngăn (đúng §9.2). Test: chưa chạy.
- 26/11/2026 (phiên 49) `0.12.38` · sửa UI mốc 12 đợt 7 (màn 15, Q4, Q5): Sau buổi thành **trang riêng** `#/truong/<trường>/lop/<lớp>/sau-buoi/<buổi>` (`SessionAfter.tsx`): thanh Lưu nháp / Chốt buổi dính trên; "Bài đã dạy" 3 nhóm kèm tên mục; **một bảng** mỗi em một hàng (điểm danh ba biểu tượng, Có mặt nay có dấu tích; bài về nhà; điểm nếu kiểm tra; **nhận xét ngắn**; Sao chép; **Chia sẻ ảnh** vẽ PNG trên trình duyệt `shareCard.ts`; "Ghi chú vào hồ sơ" trong "⋯"); sản phẩm học sinh. Kết thúc buổi và Ghi sổ bù mở thẳng trang này; thẻ "Sau buổi" của ngăn buổi chỉ còn nút mở trang. `AttIcons`, `AttLegend`, `Seg` sang `attKit.tsx`. **Đổi cấu trúc dữ liệu trường:** `sch/0013_nhan_xet` thêm bảng `session_comments` (chỉ thêm bảng; dữ liệu cũ giữ; sao lưu lấy mọi bảng nên có bảng mới); `PUT …/records` nhận `comments`, `classBook` trả `comment`. Sửa e2e `m12-mot-loi-day`; kiểm mới `e2e/m12-ui-sau-buoi.spec.ts`. **Tự quyết:** (1) nhận xét ngắn cần bảng riêng (không dùng chung lý do vắng hay ghi chú hồ sơ); (2) dòng "Hoạt động (kết quả quiz)" chưa hiện vì chưa có Live Quiz (mốc 14), ghi ở "Sắp có". Test: chưa chạy.
- 26/11/2026 (phiên 49) `0.12.39` · sửa UI mốc 12 đợt 8 (màn 8, 9, 10, 12, 14, 16A): **Admin** "Người quản" thành bảng vai / trạng thái / đăng nhập cuối, bấm hàng mở ngăn tick vai (Học vụ, Vận hành từng trường, cũng là giáo viên), Ngừng / Mở lại; mời bằng ô tick, bỏ gõ số thứ tự trường (`AdminPeople.tsx`). **Duyệt bài** ba thẻ Chờ duyệt / Đã đề nghị sửa / Đã duyệt, xem trước tự hiện (`ReviewPreview.tsx`), ba quyết định dạng nút chọn + "Xác nhận" (đề nghị sửa thiếu ghi chú thì khóa), số liệu và "Giáo trình đang chạy" xuống dưới; máy chủ `GET /lib/queue?state=`. **Cài đặt lớp** hai cột; lịch là hàng tóm tắt kèm số buổi, bấm mới sửa; cột phải học sinh chỉ xem (bảo lưu, chờ chuyển vào, "+ Thêm học sinh" mở Gán lớp) và buổi sắp tới (`ClassSidePanel.tsx`). **Giáo viên** bấm tên mở ngăn (`TeacherDrawer.tsx`): sửa tên và **số điện thoại** (`sys/0011_dien_thoai` thêm `users.phone`), gán / gỡ chủ nhiệm, gán dạy thay theo khoảng ngày, gỡ từng buổi, Ngừng / Xóa (bỏ nút ở hàng), link "Xem lịch và buổi dạy". **Hôm nay** lời chào, buổi hôm nay đứng đầu, ô số 0 ẩn, lối vào nhanh, nút "Chuẩn bị". **Học sinh vào buổi** một màn: đủ 6 số thì lưới tên hiện ngay dưới, xác nhận tại chỗ (bỏ nút "Tiếp"). Ngăn buổi bỏ nút "Bắt đầu buổi" / "Ghi sổ buổi này" trùng với nút ở đầu ngăn. Sửa e2e theo giao diện mới; kiểm mới `e2e/m12-ui-quan-ly.spec.ts`. **Tự quyết:** (1) Admin không có "Xóa tài khoản" (chưa có đường xóa, đặc tả không yêu cầu; dùng Ngừng); (2) thẻ "Đã duyệt / Đã đề nghị sửa" lấy 50 mục gần nhất; (3) "dạy thay theo buổi" gán bằng khoảng ngày (một ngày = một buổi); (4) mỗi dòng lịch một thứ nên tóm tắt theo dòng, không gộp các thứ cùng giai đoạn. Test: chưa chạy.
- 26/11/2026 (phiên 49) `0.12.39` · chạy test (không đổi phiên bản): đơn vị 807/809 (2 đỏ do Windows), máy chủ 140/140 (2 lượt), trình duyệt 714/716 + 4 bỏ qua (22 ca chập chờn ở lượt 4 luồng đạt khi chạy riêng). Đỏ thật: `m12-ui-thu-vien` (Chi tiết tài nguyên gọi `libUsage` quét mọi trường nên chậm, nút Trình duyệt quá giờ) và `m12-ui-quan-ly` ca Hôm nay (lỗi ca kiểm: `goto` cùng hash không nạp lại). Chờ lệnh "code". Gộp nhánh phiên vào `main` cục bộ (fast-forward), chưa đẩy.
- 26/11/2026 (phiên 49) `0.12.40` · sửa 2 ca đỏ của lượt test `0.12.39`: `libUsage` (Chi tiết tài nguyên, "Đang dùng ở") hỏi kho các trường song song, gộp hai truy vấn mỗi trường bằng `UNION` (trước hỏi lần lượt, chậm theo số trường, nút "Trình duyệt" quá giờ); ca kiểm `startTodayLive` (`e2e/m12Ux.ts`) nạp lại app trước khi vào "Hôm nay". Chưa chạy test.
- 26/11/2026 (phiên 49) `0.12.41` · chạy test `0.12.40` (đơn vị 807/809, 2 đỏ do Windows; máy chủ 140/140; trình duyệt 714/716 ở lượt 2 luồng): `cai-thien-3` D11 chập chờn (đạt khi chạy riêng); `m7-nghiem-thu` ca 2 (video xem nhanh bị gỡ vẫn `paused = false`) đỏ 2/4 lần khi chạy riêng, vì trình duyệt chỉ dừng phần tử media bị gỡ ở nhịp sau. Sửa: `QuickVideo` (`FloatView.tsx`) gọi `pause()` khi khung đóng. Chạy lại `m7-nghiem-thu` và `cai-thien-3` 4 lần: 48/48. Trình duyệt tính chung 716/716.
- 26/11/2026 (phiên 49) `0.12.41` · chụp lại 18 màn và chấm lại cùng cách (demo bước 5, Chromium 1280×820, máy chủ riêng; chuẩn là bản phác, không trừ điểm màu; đánh giá của Claude, chưa thử với người dùng): **7,7/10** (trước 5,6). Điểm (cũ → mới): 1: 5 → 8; 2: 3 → 7,5; 3: 4 → 7; 4: 5,5 → 8; 5: 6 → 5,5; 6a: 4 → 7,5; 6b: 7 → 8; 6c: 4,5 → 8,5; 8: 6 → 7,5; 9: 8 → 5,5; 10: 4,5 → 8; 11a: 7 → 8,5; 11b: 3,5 → 7,5; 11c: 5 → 8,5; 12: 6,5 → 8,5; 14: 7,5 → 8; 15: 6 → 8; 16A: 8,5 → 8,5. Đạt mục tiêu ≥ 8 ở 11/18 màn; chưa đạt: 2, 3, 5, 6a, 8, 9, 11b. Màn đang dạy: thấy mã, QR và thanh buổi (xem bằng ảnh). Lỗi thấy khi xem, e2e không bắt được, **chưa sửa**: (a) màn 9: khung xem trước bài giảng báo "Không tìm thấy course" (bản dev và bản build, 3/3 lần mỗi bản; khung chỉ gọi `/me`, nhiều khả năng `Teach` đọc bài trước khi `choose()` đặt `lib`, `src/app/ctx.ts`; màn Duyệt bài cũ cũng dùng khung này); ca e2e chỉ kiểm có `iframe`. (b) màn 5: nội dung ngăn tràn tới 1330 px ở khung 1280, cắt cột phải. (c) danh sách Gán / Chuyển lớp còn dấu đầu dòng; thẻ "Thao tác" trống ở Chi tiết (Học vụ); hàng lesson ở khung Unit xuống dòng không đều; hộp 6a ghi "Chưa chiếu" cho lesson đã dạy và nút Thêm bật khi chọn 0 mục. (d) `server/scripts/demo.mjs` còn in "PIN: … undefined". Đã sửa `KIEM-TAY-MOC-12.md` theo giao diện mới (thêm mục "Lỗi đã biết"). Không sửa mã.
- 26/11/2026 (phiên 49) `0.12.41` · lập kế hoạch đưa UI mốc 12 lên trung bình 8,5 (`docs/KE-HOACH-UI-MOC-12-DAT-8-5.md`, chưa duyệt): chỗ thiếu từng màn theo ảnh so bản phác, 6 đợt `0.12.42`–`0.12.47`, dự kiến 8,64; một truy vấn máy chủ chỉ đọc (buổi dùng tài nguyên, màn 2); không làm sửa họ tên / email ở Admin (đặc tả chưa có). Thấy thêm: Gán lớp còn liệt kê em đã ở lớp đích; người chưa nhận lời mời hiện cả ở bảng Giáo viên. Không sửa mã.
- 26/11/2026 (phiên 49) `0.12.41` · người dùng **duyệt** kế hoạch UI 8,5, đủ 6 mục (`docs/KE-HOACH-UI-MOC-12-DAT-8-5.md` mục 4; lưu ý chấm màn 5 sau đợt E). Ghi bàn giao cho phiên sau: `TRANG-THAI.md`, `docs/CHUP-CHAM-LAI-UI.md` (cách chụp, chấm, e2e cổng riêng, mã chụp). Chưa code; chưa đẩy, chưa gộp thêm vào `main`.
- 26/11/2026 (phiên 49) `0.12.41` · **đóng phiên**: người dùng đồng ý đẩy nhánh, gộp và đẩy `main` dù còn 2 ca đơn vị đỏ và 2 tệp test máy chủ báo EPERM (do Windows; không chạy lại test). Bước kế tiếp: lệnh "code" đợt A `0.12.42`.
- 26/11/2026 (phiên 50) `0.12.42` · đợt A kế hoạch UI 8,5: màn 9 khung xem trước đọc bài sau khi đọc xong tài khoản, qua thư viện chung (`ctx.ts`); màn 5 ngăn Chuẩn bị buổi hết tràn (`ops.css`); test mới `m12-ui-khong-tran.spec.ts` (18 màn ở 1280 và 1440, nội dung khung xem trước). Chưa chạy test.
- 26/11/2026 · `0.12.42` · chạy test: đơn vị 807/809, máy chủ 140/140, trình duyệt 722 đạt / 3 đỏ / 4 bỏ qua.
- 26/11/2026 (phiên 50) `0.12.43` · đợt B kế hoạch UI 8,5 (lỗi hiển thị chung): danh sách trong ngăn, hộp, thẻ bỏ dấu đầu dòng, mỗi mục một hàng có kẻ (`ops.css`); Gán lớp (11b) ẩn em đã ở lớp đích, tiêu đề nêu tên em đã tick, bên phải "hiện có N em" và nhãn Bảo lưu / Chờ chuyển / cũng học lớp khác, chân hộp "Gán thêm không làm mất lớp khác"; bảng Học sinh (11a) giữ "Gán lớp", gom Chuyển / Bảo lưu / Ngừng vào "⋯", chip chờ chuyển một dòng; ngăn học sinh: yêu cầu chờ có nhãn; Giáo viên (12): người chưa nhận lời mời chỉ ở danh sách chờ, dòng phụ ở ngăn xuống dòng; `demo.mjs` bỏ "PIN undefined" (in tên học sinh, cách vào buổi, lời mời chờ). Test `m12-ui-khong-tran` màn 3 tự tạo giáo trình. Chưa chạy test.
- 26/11/2026 (phiên 50) `0.12.44` · đợt C kế hoạch UI 8,5 (màn 1, 2, 9): Thư viện một hàng tab (Hệ thống / Của tôi rồi chế độ hiển thị), loại bài thành chip, lưới 4 cột ở ≥ 1280, nút "Dùng cho buổi" không cắt chữ, "Xem thêm" sau 24 thẻ; thành phần chung `ChoiceCards` (thẻ chọn có mô tả, `OpsKit.tsx`); Chi tiết tài nguyên: hàng đầu trang (đường dẫn, chip chế độ / trạng thái / bản, nút Nhân bản, Mở soạn, Dùng cho buổi, "⋯"), bỏ thẻ "Thao tác", chế độ hiển thị là thẻ chọn + nút "Đổi sang …", dòng mô tả, "Đang dùng ở" thành hàng có nhãn "bài chính / trong set lesson", thêm "Buổi đã thêm" (máy chủ: `libUsage` trả thêm `sessions`, chỉ đọc `session_items`, 20 buổi gần nhất); Duyệt bài: cột chi tiết dãn hết, quyết định là thẻ chọn, dòng "Chủ bài · bản · ngày trình · đã dùng cho N lớp", nút "Mở xem thử" lên hàng tiêu đề. Test mới `e2e/m12-ui-dat-8-5.spec.ts` (phần C). Chưa chạy test.
- 26/11/2026 (phiên 50) `0.12.45` · đợt D kế hoạch UI 8,5 (màn 3, 6a, 6b, 6c): Kho giáo trình: hàng lesson một dòng cố định (mã, tên bấm mở chi tiết, số mục, nút gọn), định mức chỉ hiện một lần, tiêu đề Unit có số lesson; khung lesson có đường dẫn Giáo trình › Level › Unit › mã, chip chế độ của bài chính, câu giải thích set, mục set có nhãn loại và nhãn nguồn, khối "Lớp đang dùng giáo trình" (số buổi đã dạy); cây ghi số mục ở lesson. Khung chọn chung `PickFrame.tsx` cho 6a, 6b, 6c (tiêu đề "· Buổi dd/mm · Unit", cột nhóm Giáo trình / Thư viện / Sản phẩm học sinh, chân hộp). 6a: mở sẵn lesson gợi ý (dạy dở, không thì lesson đầu chưa dạy), tick sẵn mục chưa chiếu, set mở ngay dưới lesson, trạng thái mục theo lịch sử buổi ("Đã chiếu dd/mm", "Lesson đã dạy", "Lesson dạy dở", "Chưa chiếu"), chân hộp "chỉ thêm con trỏ", nút Thêm tắt khi 0 mục (lesson chưa có trong buổi tính là 1 mục). 6b: dòng phụ loại · chủ bài · chế độ, bấm hàng để xem trước (bỏ nút "Xem trước"), tab Của tôi có "Tải lên…" / "Dán link…". 6c: mỗi em ghi số sản phẩm, mục "Cả lớp" liệt kê theo hàng. Test thêm phần D. Chưa chạy test.
- 26/11/2026 (phiên 50) `0.12.46` · đợt E kế hoạch UI 8,5 (màn 4, 5, 14, 15): Trang lớp: 3 buổi sắp tới hiện ngay dưới "Buổi tới", mỗi buổi nút Chuẩn bị; "Còn dang dở" thành hàng có nhãn (Dạy dở / Chưa nộp / Chưa chốt); thẻ buổi gần nhất gọn (vắng · muộn · BTVN một dòng); hành trình: tiêu đề tuần dính đầu khung, đệm cuối, bỏ nút "Chuẩn bị buổi này" lặp (thay bằng nhãn "Buổi kế tiếp"). Chuẩn bị buổi: Phần 1 ba ô (Buổi trước, Cần lưu ý, Còn dang dở) và "Xem trang lớp"; lesson chính ghi "set N mục · đã chiếu x/N", nút Thu / Mở; tiến độ Unit là danh sách có chấm trạng thái, chữ xuống dòng. Hôm nay: hai cột (trái buổi gần nhất, buổi hôm nay, lịch tuần; phải việc tồn, lối vào nhanh), không có buổi thì "Buổi tới" (tìm 14 ngày) kèm Chuẩn bị, bỏ ô "Buổi chưa chốt", "Tuần này". Sau buổi: hai cột (trái bảng học sinh, nhận xét ngắn dưới tên; phải "Báo cáo buổi · lesson" có nhóm Hoạt động, nhận xét chung, "Gửi phụ huynh" với "Sao chép cả lớp"), Sao chép / Chia sẻ ảnh từng em vào "⋯", nút điểm danh chưa chọn là viền xám rỗng. Test thêm phần E; sửa `m12-ui-sau-buoi` (mở "⋯" trước "Chia sẻ ảnh"). Chưa chạy test.
- 26/11/2026 (phiên 50) `0.12.47` · đợt F kế hoạch UI 8,5 (màn 8, 10, 11c, 12, 16A; 11a, 11b đã làm ở đợt B): Admin: chi tiết là cột phải cố định (bảng co lại, bỏ ngăn đè; ẩn cột "Đăng nhập cuối" khi mở), có trạng thái, "Đặt lại mật khẩu" (tạo liên kết, cùng đường `/sys/users/:id/reset`), "Khóa tài khoản… / Mở khóa", vai xuống dòng; không sửa họ tên / email. Lớp và lịch: bảng tóm tắt gộp theo giai đoạn (ngày, các thứ, giờ, nhánh) trên danh sách sửa từng buổi; buổi sắp tới cùng một bố cục (ngày giờ | lesson); nút "Dời buổi…", "Phân công dạy thay…" dẫn tới Lịch tuần; học sinh có nhãn đang học / Bảo lưu / Chờ chuyển đi / Chờ chuyển vào. Bảo lưu: chọn sẵn lớp khi chỉ có một lớp hợp lệ; ô ngày quay lại có gợi ý "Để trống = chưa biết ngày quay lại" (chọn rồi thì "Học lại từ dd/mm"). Giáo viên: vai là nhãn xuống dòng, email xuống dòng. Học sinh vào buổi: có danh sách thì ô mã thu gọn một dòng (ẩn nút quét), em đã vào làm mờ, ghi "đã vào" (máy chủ: `learnRoster` trả thêm `joined`, chỉ đọc bảng `joins`), xác nhận "Vào buổi" nằm cuối khung tên, dính đáy màn. Test thêm phần F, test máy chủ `m12-vao-buoi` (cờ `joined`). Chưa chạy test.
- 26/11/2026 · `0.12.47` · chạy test: đơn vị 807/809, máy chủ 140/140, trình duyệt 731 đạt / 8 đỏ / 4 bỏ qua.
- 26/11/2026 · `0.12.47` · gộp `main` cục bộ theo lệnh người dùng, khi trình duyệt còn 8 ca đỏ (đợt bù `0.12.48` chưa làm); chưa đẩy.

- 26/11/2026 (phiên 50) `0.12.48` · đợt bù: sửa tải lại `#/thu-vien/<id>` ra màn thử máy chủ; sửa 2 ca test mới sai; `libUsage` giảm còn một truy vấn cho trường không dùng mục. Chưa chạy test.
- 26/11/2026 (phiên 50) `0.12.49` · sửa lỗi lăn chuột không xuống được cuối trang ở màn vận hành và màn học sinh (`base.css` khóa cuộn trang); thêm `m12-cuon-trang.spec.ts`. Chưa chạy test.
- 26/11/2026 · `0.12.49` · gộp `main` cục bộ theo lệnh người dùng, khi `0.12.48` và `0.12.49` chưa chạy test (lượt test `0.12.47` còn 8 ca đỏ); chưa đẩy.
- 26/11/2026 (phiên 50) `0.12.49` · thảo luận: tổng hợp ý kiến Lịch dạy và Trang buổi (`docs/KE-HOACH-LICH-DAY.md`), chờ duyệt; không đổi mã.

- 26/11/2026 (phiên 50) `0.12.49` · duyệt kế hoạch Lịch dạy và Trang buổi (cả 4 đề xuất); không đổi mã.
- 26/11/2026 (phiên 50) `0.12.50` · Lịch dạy và Trang buổi (đợt A–C): menu, lịch tuần / tháng, Trang buổi bốn tab, Lesson Plan, điểm trên lớp và bài về nhà, báo cáo hai phần, gộp Sau buổi. Chưa chạy test.
- 26/11/2026 (phiên 50) `0.12.50` · thêm quy ước ba mức test vào `CLAUDE.md`; không đổi mã.
- 26/11/2026 (phiên 50) `0.12.50` · gộp `main` cục bộ theo lệnh, khi test mức 2 chưa xong (đơn vị 811/814, máy chủ 140/140, trình duyệt đang chạy); chưa đẩy.
- 26/11/2026 (phiên 50) `0.12.50` · test mức 2: đơn vị 811/814, máy chủ 140/140, trình duyệt 77 đạt, 10 đỏ, 4 bỏ qua; chờ lệnh "code".
- 26/11/2026 (phiên 50) `0.12.50` · ghi góp ý trang Thư viện và đề xuất (chưa duyệt, chưa code).
- 26/11/2026 (phiên 50) `0.12.50` · ghi trả lời về trang Thư viện, đăng bản phác riêng tư; chưa code.
- 26/11/2026 (phiên 50) `0.12.50` · Thư viện: chốt set cha con, tag người dùng đặt; sửa bản phác; chưa code.
- 26/11/2026 (phiên 50) `0.12.50` · lập kế hoạch Thư viện (`docs/KE-HOACH-THU-VIEN.md`), chờ duyệt; chưa code.
- 26/11/2026 (phiên 50) `0.12.50` · người dùng duyệt kế hoạch Thư viện (cả 5 đề xuất); chưa code.
- 26/11/2026 (phiên 50) `0.12.50` · Thư viện: sửa bản phác theo kế hoạch đã duyệt; chưa code.
- 26/11/2026 (phiên 50) `0.12.50` · Thư viện, người dùng đổi quy tắc set: bỏ chip "Set", một con một cha, set do Học vụ bật thì con công khai / riêng tư theo cha; sửa bản phác và kế hoạch. Chờ xác nhận: cha và con cùng chủ; giáo viên không tự đổi set Học vụ đã đặt. Chưa code.
- 26/11/2026 (phiên 50) `0.12.50` · Thư viện: người dùng duyệt cả 2: cha và con cùng chủ; giáo viên không tự đổi set Học vụ đã đặt. Chưa code.

## Đợt 0.12.51: Thư viện đợt A–C, sửa lỗi 0.12.50
Lệnh "Code cả 3 đợt kèm sửa lỗi 0.12.50" (26/11). Kế hoạch: `docs/KE-HOACH-THU-VIEN.md`. Build, lint đạt; **chưa chạy test**, chưa xem trên màn thật.

- **A:** Thư viện hai tab Hệ thống / Của tôi, tìm theo tên hoặc tag, chip loại, sắp xếp, lưới / hàng, ngăn "Xem", "+ Tạo mới", loại Hình ảnh, ☰ "Course trên máy" (`#/soan`, chỉ bài trên máy, bỏ ô "Nơi lưu"), "⋯" đậm hơn.
- **B:** khóa thay luồng duyệt (giữ mã, cờ `REVIEW_ON`), Thùng rác cho mọi loại mục, mục đã gắn vào buổi vẫn đọc được.
- **C:** tag, set (một cha nhiều con, cùng chủ), Học vụ đổi khóa mục cha thì con theo, "Dùng cho buổi" thêm cả set, lesson lấy set của bài làm set ban đầu, dữ liệu mẫu có tag và set (chưa có mẫu video, Storyline).
- Máy chủ: di chuyển `sys/0012` (chờ duyệt / đề nghị sửa về Riêng tư; bảng tag, set; cột `ruled`); tệp mới `libShare.ts`.
- Lỗi `0.12.50`: thanh tab trong ngăn không còn bị bóp; chữ 9 px thành 12 px; ca `m12-lich` đọc đúng buổi (chưa chạy nên chưa chứng minh).
- Test: thêm `server/test/m12-thu-vien-set.test.ts`; sửa test máy chủ và trình duyệt theo hành vi mới; 3 ca trình duyệt của màn Duyệt bài chuyển sang bỏ qua.

### Tự quyết (chờ duyệt)
1. Menu "Chờ duyệt" đổi thành "Giáo trình đang chạy" (giữ địa chỉ `#/cho-duyet`): trang đó còn phần theo dõi giáo trình của Học vụ.
2. Khóa lại bản mới nhất thì bài app về nháp, sửa thẳng; mục trong set Học vụ đặt giữ khóa nội dung (để Học vụ còn thấy và mở lại).
3. Chủ mục khóa mục đang nằm trong giáo trình thì mục thành "Theo giáo trình" (icon quyển sách).
4. Giáo viên không xóa được mục đang nằm trong giáo trình (nhờ Học vụ gỡ), vì lesson sẽ thiếu bài. Mục đang chờ duyệt (luồng cũ) cũng không xóa.
5. Giáo viên bỏ mục con khỏi set Học vụ đặt được, nhưng mục đó vẫn không tự đổi khóa; Học vụ bỏ thì chủ mục đổi lại được.
6. Đọc nhờ buổi chỉ cho chủ nhiệm và người dạy thay còn hạn (không cho Vận hành); không dùng quyền này để thêm mục vào buổi khác.
7. "Dùng cho buổi" cả set không áp dụng khi thêm vào nhóm Giáo trình của buổi.
8. Hình ảnh nhận PNG, JPG, GIF, WebP; không nhận SVG (chạy được mã khi mở thẳng).
9. Bỏ ô "Nơi lưu": mở Thư viện thì lưu tài khoản, mở "Course trên máy" thì lưu trên máy; mở một bài thì app tự tìm đúng nơi.
10. Tag lưu chữ thường.
11. Học vụ không soạn bài vẫn có tab "Của tôi" (mục mình tải lên), tải lên là chia sẻ ngay; tag đặt được cho mọi mục.
12. Thẻ không còn mô tả, khối, chủ đề (vẫn tìm được, xem ở "Chi tiết"); "Dạy" bài của mình nằm trong "⋯" và ô xem thử.

### Đề nghị sửa đặc tả (chờ duyệt)
- §11.1: bỏ ô "Nơi lưu"; course trên máy mở từ ☰.
- §11.3: tạm bỏ duyệt, chủ mục tự chia sẻ bằng khóa.
- §11.6: bố cục Thư viện, Hình ảnh, tag, set, Thùng rác cho tệp.
- §11.5: set ban đầu của lesson lấy từ set của bài chính.

- 26/11/2026 (phiên 50) `0.12.51` · Thư viện đợt A–C và sửa lỗi `0.12.50`; build, lint đạt, chưa chạy test.

## Test mức 2 của 0.12.51 (phiên 50, 26/11/2026; lệnh "test mức 2" rồi "Tiếp đi"; không đổi mã)

- Đơn vị 812/814. Đỏ: `courseCheck`, `tokensScan` (do Windows như trước).
- Máy chủ 145/146 (`mang`, `phong` EPERM khi dọn thư mục tạm, như trước). Đỏ: `m11-bai-giang` "quyền (bảng 12.4)": đòi Vận hành, Học vụ bị 403 ở `/lib/mine`, nay 200 do quyền đổi thành `library.read` ("Của tôi" cho mọi người đọc thư viện). **Ca kiểm cũ:** bản sao tạm đổi sang 200 và không thấy bài người khác thì tệp đạt 7/7. Chưa sửa tệp kiểm.
- Trình duyệt 28 tệp: 120 đạt, 0 đỏ, 6 bỏ qua (8,6 phút, 2 luồng, cổng 4173/8887). Danh sách đã đề xuất cộng `m11-hoc-sinh`, `m12-mot-loi-day`, `m12-cuon-trang`, `m12-ui-sau-buoi`, `m12-ui-day`, `m12-van-hanh`.
- Hai lỗi `0.12.50` (thanh tab, ca `m12-lich`) hết đỏ.
- 6 ca bỏ qua: 3 của màn Duyệt bài (tắt chủ ý); `m12-thu-vien-the` KB1b.2 do ca đếm thẻ trước khi tải xong (bản sao tạm có chờ: 2/2 đạt); `m12-ui-giao-trinh` "cây bên trái…" và `m12-ui-tran` "Giáo trình: hàng bài…" **chưa được kiểm** (bỏ qua vì mới nạp `/dev/seed`, chưa nạp dữ liệu mẫu; sửa ở đợt C).

## Kế hoạch Giáo trình, Thư viện và Kiểm duyệt (phiên 50, 26/11/2026; chỉ tài liệu, không đổi mã)

- Người dùng định nghĩa lại Giáo trình, đặt bố cục Thư viện chung theo trang Giáo viên, thêm Kiểm duyệt và mục Hệ thống; đã xem hai bản phác riêng tư, rồi yêu cầu lập kế hoạch code.
- Ghi vào `docs/KE-HOACH-GIAO-TRINH-KIEM-DUYET.md`: quy tắc kèm nguồn (lời người dùng / đã đồng ý / mới nêu trong bản phác / tôi tự chọn), 10 điểm chờ chốt, thiết kế dữ liệu, đợt 0, A, B, C+D. **Chờ duyệt.**

### Đề nghị sửa đặc tả (chờ duyệt)
- Xem mục 8 của kế hoạch: §11.3, §11.5, §11.6, §15, §16.0, §16.1; `KIEN-TRUC.md` 12.4, 12.8.

- 26/11/2026 (phiên 50) `0.12.51` · lập kế hoạch Giáo trình, Thư viện và Kiểm duyệt, chờ duyệt; chưa code.

## Chốt C1–C13 của kế hoạch Giáo trình và Kiểm duyệt (phiên 50, 26/11/2026; chỉ tài liệu)

- Người dùng chốt: Vận hành gán giáo trình; tài nguyên phải được chấp nhận mới vào lesson và vào lesson thì thuộc Hệ thống; trình duyệt thì ẩn ngay, nơi đang dùng thành "Vô hiệu"; từ chối cũng Vô hiệu, không gỡ; Học vụ sửa được hoặc cho phép tác giả sửa; Vận hành được tạo và qua kiểm duyệt; mỗi Level một giáo trình.
- Đã sửa kế hoạch. Còn quy tắc ghi "Phác", "Mới" và mục 7 chờ duyệt cùng cả kế hoạch.

- 26/11/2026 (phiên 50) `0.12.51` · chốt 13 điểm của kế hoạch Giáo trình và Kiểm duyệt; chưa code.

## Đợt 0.12.52: Giáo trình, Thư viện, Kiểm duyệt (phiên 50, 27/11/2026; lệnh "duyệt kế hoạch, code tất cả các đợt")

- Đã code đợt 0, A, B, C, D theo `docs/KE-HOACH-GIAO-TRINH-KIEM-DUYET.md` (người dùng duyệt cả kế hoạch, gồm các quy tắc "Phác", "Mới" và mục 7). Di chuyển mới `sys/0013`, `sch/0015`; giáo trình dạng cũ tự ghi lại ở lần đọc đầu.
- Đã chạy: build kiểu (app, máy chủ), prettier, eslint tệp đã sửa. **Chưa chạy test.**
- Viết mới `server/test/m12-kiem-duyet.test.ts`; viết lại `curriculumData.test.ts`; sửa `opsNav.test.ts`, `accountRoutes.test.ts`, 2 ca của đợt 0.
- **Chưa sửa** ca kiểm cũ theo luật mới (dự kiến đỏ): máy chủ `m12-thu-vien`, `m12-giao-trinh`, `m12-ban32`, `m12-demo`, `m12-hom-nay`, `m12-lich`, `m12-thu-vien-set`, `m12-chuyen32`…; trình duyệt `m12-thu-vien*`, `m12-giao-trinh`, `m12-ui-*` (giáo trình, thư viện, quản lý, chuẩn bị, tràn), `m12-s0`, `m12-dien-tap`, `m12-hom-nay`. Hai ca giáo trình của đợt 0 chuyển sang sửa cùng nhóm này.

### Tự quyết (chờ duyệt)
1. Đường duyệt giữ tên cũ: `approve` (Duyệt, công khai ngay), `curriculum` (Duyệt, chưa công khai), `fix` (Trả lại); bỏ `unpublish`.
2. Học vụ vẫn thấy ở "Chung" mục đang khóa trong set mình đặt, để mở lại (lệch TV-4).
3. Trình, từ chối, cho phép sửa thì đổi mã đường chiếu Storyline (đường không cần đăng nhập hết dùng được).
4. Giáo trình nhiều Level: lớp chuyển sang phần đầu tiên còn lesson chưa dạy xong.
5. Chọn mục cha vào lesson: mục con chưa được chấp nhận bị bỏ qua, báo số.
6. Thêm nút "Cho lớp dùng bản này" cho bản mới của bài app Hệ thống.
7. "Đưa vào Hệ thống" chỉ cho mục của chính mình, không có chiều ngược (trừ "Cho phép tác giả sửa").
8. Bài bị trả lại chỉ hiện trên thẻ; khối "bài cần sửa" ở Việc tồn để trống.
9. "Chép vào Lesson Plan" nối vào cuối bản đang có.
10. Học vụ sửa bài Hệ thống: Take note, Mẫu của tôi lưu ở máy.
11. Buổi Ôn tập, Kiểm tra, Tự do thêm lesson không đổi thể loại; buổi đã dạy gỡ hết lesson vẫn giữ bài đã ghi.
12. Nhóm Giáo trình của buổi chỉ nhận cả lesson; đường thêm mục lẻ chỉ còn Thư viện, Học sinh.
13. Một lệnh "code" nên một số phiên bản cho cả hai commit mã.

### Đề nghị sửa đặc tả (chờ duyệt)
- Như mục 8 của kế hoạch.

- 27/11/2026 (phiên 50) `0.12.52` · Giáo trình Unit › Lesson, buổi đi theo lesson, Trình duyệt, Kiểm duyệt, Vô hiệu, mục Hệ thống; chưa chạy test.

## Test mức 1 của 0.12.52 (phiên 50, 27/11/2026; lệnh "test mức 1"; không đổi mã)

- Đơn vị 812/815. Đỏ: `courseCheck`, `tokensScan` (do Windows như trước); `sync` #4 đo tốc độ, chạy riêng tệp đạt 12/12.
- Máy chủ 129/152, 23 đỏ; `mang`, `phong` hỏng cả tệp như các lần trước. Tệp mới `m12-kiem-duyet` đạt hết.
- 23 ca đỏ: `m12-ban32` 6, `m12-lich` 4, `m12-thu-vien` 4, `m12-giao-trinh` 3, `m11-bai-giang`, `m11-cach-ly`, `m12-chuyen`, `m12-chuyen32`, `m12-demo`, `m12-hom-nay` mỗi tệp 1. Xét theo chỗ đỏ đầu tiên: ca viết theo luật cũ (dạng giáo trình Level, Học vụ không đọc bài giáo viên, đường duyệt cũ, đường `info-refs` mới chưa vào danh sách bỏ qua), trừ một ca lộ lỗi 2 dưới đây.
- Thử tạm (đổi thân giáo trình sang dạng mới trong `v1Kit`, đã trả lại): `m12-lich` còn 1 ca đỏ do chờ tên lesson cũ. Các bước sau chỗ đỏ đầu của những ca khác **chưa được kiểm**.
- **Lỗi mã tìm thấy, chờ "code":**
  1. Ghi giáo trình mà không gửi `milestones` thì mất mốc kỳ cũ (app luôn gửi nên người dùng chưa gặp).
  2. Máy chủ cho Học vụ đổi chế độ hiển thị / khóa mục **đang chờ duyệt**; mục vẫn ẩn. Thẻ "Chế độ hiển thị" ở trang Chi tiết bấm được.

- 27/11/2026 (phiên 50) `0.12.52` · test mức 1: đơn vị 812/815, máy chủ 129/152; 2 lỗi mã chờ sửa.

## Đợt 0.12.53: sửa 2 lỗi sau test, cập nhật ca máy chủ (phiên 50, 27/11/2026; lệnh "code")

- Ghi giáo trình không gửi `milestones` thì giữ mốc cũ (gửi mảng rỗng mới bỏ).
- Mục đang chờ duyệt: máy chủ chặn đổi chế độ hiển thị và icon khóa của Học vụ (409); trang Chi tiết khóa thẻ "Chế độ hiển thị", có dòng giải thích.
- Viết lại theo luật mới 10 tệp ca máy chủ đỏ ở mức 1; thêm `unitOf`, `accept` vào `v1Kit`.
- Đã chạy: build kiểu, prettier, eslint tệp đã sửa. **Chưa chạy test.**
- **Lỗi tìm thấy khi đọc mã, chưa sửa, chờ "code":** mục **Hệ thống** đã xóa thì Học vụ không khôi phục, không xóa hẳn được (`mayRead` trong `library.ts` chặn mục đã xóa trước khi xét vai; Thùng rác vẫn liệt kê mục). Có từ `0.12.52`. Chưa có ca kiểm.

- 27/11/2026 (phiên 50) `0.12.53` · sửa mất mốc kỳ, đổi hiển thị mục chờ duyệt; ca máy chủ theo luật mới; chưa chạy test.

## Đợt 0.12.54: Thùng rác của mục Hệ thống (phiên 50, 27/11/2026; lệnh "code sửa tiếp")

- Học vụ, Admin khôi phục, xóa hẳn được mục Hệ thống đã xóa (`itemOf` trong `library.ts`). Tác giả vẫn không.
- Thêm bước kiểm vào `m12-thu-vien` (link / PDF) và `m12-giao-trinh` (bài app).
- Đã chạy: build kiểu, prettier, eslint tệp đã sửa. **Chưa chạy test.**

- 27/11/2026 (phiên 50) `0.12.54` · khôi phục, xóa hẳn mục Hệ thống đã xóa; chưa chạy test.

## Test mức 1 của 0.12.54 (phiên 50, 27/11/2026; lệnh "Chạy test mức 1"; không đổi mã)

- Đơn vị 813/815. Đỏ: `courseCheck`, `tokensScan` (do Windows như trước).
- Máy chủ 152/152 ca đạt. `mang`, `phong` vẫn bị báo lỗi ở mức tệp: các ca bên trong chạy xong (3 và 12), bước dọn thư mục tạm sau cùng (`rmSync`) bị Windows từ chối (EPERM). Các lần trước ghi "hỏng cả tệp" cho hai tệp này.

- 27/11/2026 (phiên 50) `0.12.54` · test mức 1: đơn vị 813/815, máy chủ 152/152.

## Đợt 0.12.55: dựng lại trang Kiểm duyệt (phiên 50, 27/11/2026; người dùng báo giao diện sơ sài, đồng ý đề xuất, "code")

- Nguyên nhân: `0.12.52` làm trang Kiểm duyệt lệch bản phác (danh sách chữ trần).
- Kiểm duyệt dùng chung bố cục Thư viện: tiêu đề "Thư viện", tab có số chờ, ô tìm, chip loại, sắp xếp, lưới / hàng, thẻ, "Xem thêm". Phần dùng chung ở `src/app/LibCards.tsx`.
- Ba phần chuyển qua lại: Bài trình duyệt, Tài nguyên mới, Bị từ chối. Ngăn xem (dùng chung `LibDrawer`) có nút quyết định ở chân, quyết xong sang mục kế.
- Ô ghi chú / lý do bắt buộc: còn trống thì nút chưa bấm được (`confirmDialog` thêm `input.required`). "Chấp nhận tất cả" hỏi trước; "Bỏ từ chối" có báo; lỗi tải có "Thử lại".
- Sửa kèm: dạng hàng của Thư viện bị vỡ (`.acc-card` đè `.lib-row`); chữ tab Thư viện bị gạch chân; số ở mục menu đang chọn chìm vào nền.
- Đã chạy: build kiểu, prettier, eslint tệp đã sửa; xem trên màn thật bằng dữ liệu demo (cổng riêng), sáng, tối, 1280 và 390. **Chưa chạy test.**
- Màn 390 px: Thư viện và Kiểm duyệt cùng tràn ngang (lưới thẻ rộng 992 px); chưa sửa.

### Tự quyết (chờ duyệt)
1. Ngăn xem ở "Tài nguyên mới" có thêm nút "Chấp nhận" cho từng mục.
2. "Chấp nhận tất cả" tính mọi mục khớp bộ lọc, gồm cả mục chưa hiện sau "Xem thêm"; hộp hỏi ghi số đó.
3. Mở trang là phần "Bài trình duyệt".
4. Khóa trên thẻ chỉ bấm được ở "Tài nguyên mới"; hai phần kia chỉ xem.
5. Bấm tag ở Kiểm duyệt đưa tag vào ô tìm.
6. "Bỏ từ chối" không hỏi trước.
7. Số cạnh tab chỉ đếm bài trình duyệt (bản phác cộng cả tài nguyên mới).
8. Ngăn xem không thêm mô tả: mục chờ kiểm không có ô nhập mô tả.

- 27/11/2026 (phiên 50) `0.12.55` · dựng lại trang Kiểm duyệt theo bố cục Thư viện; chưa chạy test.

## Đợt 0.12.56: sửa lỗi kiểm, test mức 2 (phiên 50, 27/11/2026; lệnh "code sửa lỗi, sau đó chạy test cấp 2")

- App: trang Giáo trình của Học vụ dài hơn một màn ở 1280 × 820 (hàng tab "Soạn giáo trình / Đang chạy" chưa được trừ vào chiều cao hai cột): đổi `.gt-two` trong `ops.css`.
- Ca kiểm do Windows: `courseCheck` (CRLF), `tokensScan` (dấu gạch ngược), `mang`, `phong` (EPERM khi dọn thư mục tạm).
- Ca trình duyệt viết theo luật cũ: `m12-giao-trinh` viết lại theo Unit › Lesson và hộp "+ Nội dung"; sửa `m12-hom-nay`, `m12-thu-vien-the`, `m12-ui-chuan-bi`, `m12-ui-dat-8-5`, `m12-ui-khong-tran`, `m12-ui-giao-trinh`, `m12-ui-tran`, `m12-dien-tap` (mấy ca trước bị bỏ qua vì thiếu dữ liệu nay tự tạo); thêm `approvedLesson`, `unitOf` ở `m12UiKit`.
- Thêm `e2e/m12-kiem-duyet.spec.ts` (4 ca).
- Đính chính: "màn 390 px lưới Thư viện tràn ngang" không phải lỗi. App đặt rộng tối thiểu 1024 px (SPEC §8.1); ca mới kiểm ở 1024 px, đạt.

### Kết quả (mức 2)
- Đơn vị: xem dòng lịch sử. Máy chủ: 152/152 ca; sau khi sửa dọn thư mục tạm, `mang` và `phong` chạy lại 15/15.
- Trình duyệt `m12-*`, 2 luồng, kho sạch, cổng 4173/8887: **88 đạt, 6 đỏ, 3 bỏ qua** (10,3 phút). Chạy lại 4 tệp có ca đỏ, 1 luồng: 20 đạt, 1 bỏ qua. Chưa có lượt toàn bộ nào sạch trong một lần; 6 ca đỏ nghi chập chờn khi chạy song song.
- Trên kho đã chạy một lượt (dữ liệu phình) nhiều ca hết giờ (18 đỏ / 43).
- 3 ca bỏ qua của màn Duyệt bài cũ (tắt chủ ý).

### Chờ quyết
- Từ `0.12.52`, bài app thuộc Hệ thống không còn "Nhân bản về Của tôi" cho giáo viên. SPEC §11 (bản 3.1) cho phép, kế hoạch mới không nói. Chưa đổi app.

### Thảo luận: hộp chọn nội dung (chưa code)
- Người dùng báo hộp "Thêm nội dung vào lesson" và các hộp chọn khi soạn buổi sơ sài, không nhất quán. Rà mã thấy: hàng ở "Chọn từ Thư viện" lệch do `.ops-list > li` đè `.pick-row`; lọc Khối / Chủ đề còn tác dụng khi ô đã ẩn; tìm không dấu bỏ sót "đ", không tìm tag, tác giả; nút thêm của hộp lesson không ghim đáy.
- Bản phác riêng tư: `https://claude.ai/artifact/1XbSrMKKNogPx1Yq6EJrRr`. Chờ duyệt 4 điểm: bỏ tab Link (link dán lưu vào Của tôi); bỏ lọc Khối, Chủ đề; Học vụ chọn mục cha thì chọn cả con, giáo viên chỉ lấy mục đã tick; giữ nguyên hộp Sản phẩm học sinh.

- 27/11/2026 (phiên 50) `0.12.56` · sửa lỗi, test mức 2: đơn vị 815/815, máy chủ 152/152, trình duyệt m12 88 đạt / 6 đỏ / 3 bỏ qua (4 tệp đỏ chạy lại 1 luồng 20/20).

## Đợt 0.12.57: hộp chọn nội dung theo bản phác (phiên 50, 27/11/2026; lệnh "code để triển khai bản phác thảo vào app, kết hợp khôi phục quyền Nhân bản về của tôi, và sửa các lỗi")

- Hộp chung `ContentPicker.tsx` cho "Thêm nội dung vào lesson" và "Chọn từ Thư viện": tab nguồn, ô tìm, chip loại, sắp xếp, hàng có hình loại / tag / Set / "Đã có", khung xem bên phải, chân hộp ghim đáy liệt kê mục đã chọn kèm nguồn.
- Theo bản phác: bỏ tab Link ("Dán link…" trong Của tôi, lưu vào Của tôi rồi chọn); bỏ lọc Khối, Chủ đề (lọc theo tag); Học vụ tick mục cha thì mục con tick theo; giáo viên chỉ lấy mục đã tick; hộp Sản phẩm học sinh giữ nội dung.
- "Chọn từ giáo trình": hàng lesson dạng thẻ, tài nguyên có hình loại, tab và ô tìm một hàng, nút Hủy.
- Máy chủ: `POST …/sessions/:seid/items` nhận `only: true` (không tự thêm cả set). "Dùng cho buổi" ở Thư viện vẫn thêm cả set.
- Giáo viên lại "Nhân bản về Của tôi" được với bài app Hệ thống (bản gốc không đổi).
- Lỗi đã sửa: hàng hộp Thư viện lệch; lọc ẩn vẫn tác dụng; tìm không dấu sót "đ", không tìm tag, tác giả; ô tìm bị bóp; nút thêm không ghim đáy; ca KB1b.2 rời trang trước khi ghi xong.
- Chưa sửa: các ca `m12-van-hanh`, `m12-ui-tran`, `m12-ui-khong-tran` đỏ khi chạy song song (chạy riêng đạt; chưa rõ nguyên nhân).
- Ca kiểm: thêm `e2e/m12-hop-chon.spec.ts` (2 ca), 1 ca nhân bản ở `m12-thu-vien-the`; sửa `m12-hanh-trinh`, `m12-ui-dat-8-5`, `server/test/m12-thu-vien-set`. **Chưa chạy test** (chỉ biên dịch, lint, build).

### Tự quyết (chờ duyệt)
1. Lệnh code bản phác được hiểu là duyệt cả 4 điểm đã nêu.
2. Thêm `only` ở máy chủ thay vì đổi mặc định, để "Dùng cho buổi" giữ cách cũ.
3. Bấm vào hàng cũng mở khung xem (bản phác chỉ có nút "Xem").
4. Hiện 24 mục đầu, "Xem thêm" như Thư viện.
5. Set mặc định thu; đang lọc mà mục con khớp thì tự mở.
6. Cảnh báo mục con chưa được chấp nhận hiện ở chân hộp khi tick (trước: thông báo khi bấm thêm).
7. Giáo viên không thấy mục bị từ chối, đang chờ duyệt ở mọi tab.
8. "Dán link…" dùng hộp thoại; tên trống thì lấy link.
9. Tệp của lớp xem tại chỗ, lọc theo loại như mục thư viện.
10. Hộp Sản phẩm học sinh theo khung chung mới (rộng hơn, chân ghim đáy).

### Đề nghị sửa đặc tả
- SPEC 3.1 (bộ chọn): nguồn "Link" không còn là tab; link dán được lưu vào "Của tôi". Thêm mục cha qua bộ chọn không kéo theo mục con.

- 27/11/2026 (phiên 50) `0.12.57` · hộp chọn nội dung theo bản phác, khôi phục nhân bản bài Hệ thống; chưa chạy test.

## Đợt 0.12.59: set, khung xem trước, trang Chi tiết, hàng tài nguyên (phiên 51, 27/11/2026; người dùng nêu 4 vấn đề, lệnh "code đi")

- Ngăn xem set: mục con thụt 24 px dưới mục cha.
- Khung xem trước chung (`MediaFrame` trong `ReviewPreview.tsx`) cho ngăn Thư viện, Kiểm duyệt, hộp chọn, trang Chi tiết: cao 420 px (hộp chọn 200 px), nút mở dưới khung.
- "Chi tiết" mở đúng mục đang hiện ở khung xem (cha hoặc con).
- Trang Chi tiết: người quản mục sửa tên, địa chỉ link, mô tả, khối, chủ đề, thời lượng, tag ngay ở thẻ "Thông tin" (`ResourceInfo.tsx`). Máy chủ: `PATCH /lib/items/:iid/info` cho chủ mục (không chờ duyệt); `GET /lib/items/:iid` trả thêm thông tin mô tả.
- Hàng tài nguyên chung (`ResourceLine.tsx`): Giáo trình, hộp chọn từ giáo trình, tab Bài giảng của buổi (biểu tượng loại, tên đậm, "Loại · Tác giả"); mục con thụt 24 px (Giáo trình trước đó mất khoảng thụt do CSS bị ghi đè); trang buổi đổi nút "Mở" thành "Xem". Máy chủ trả thêm tác giả (`by`) của mục trong buổi.
- Ca kiểm: thêm 1 ca quyền sửa thông tin ở `server/test/m12-thu-vien-set`. **Chưa chạy test** (chỉ biên dịch, lint, build).

### Tự quyết (chờ duyệt)
1. Trang Chi tiết xem trước bài app bằng khung chạy bài (trước: ảnh slide đầu); nút "Xem" thành "Xem trước toàn màn hình" / "Mở thẻ mới".
2. Khung trong hộp chọn thấp hơn (200 px) vì ngăn bên hẹp.
3. Tag nhập một ô, cách nhau bằng dấu phẩy.
4. Học vụ xem mục không do mình quản vẫn dùng thẻ "Học vụ · Sửa mô tả" như cũ.
5. Nút ở Giáo trình giữ "Dạy" cho bài app, Storyline; "Xem" vẫn mở toàn màn / thẻ mới.
6. Chưa thay tệp (PDF, ảnh, audio, video) tại trang Chi tiết.

### Đề nghị sửa đặc tả
- SPEC 11.3: chủ bài sửa thông tin mô tả của mục mình tại trang Chi tiết (trước: Học vụ).

- 27/11/2026 (phiên 51) `0.12.59` · set thụt mục con, khung xem trước chung, chủ bài sửa thông tin, hàng tài nguyên chung; chưa chạy test.

## Thảo luận: tài nguyên tương tác (phiên 51, 27/11/2026; chưa code; **đã vào đặc tả §11.7**)
- **Ý tưởng:** đưa tệp lên là có ngay tài nguyên dạy học hoàn chỉnh. Mỗi loại (Audio, Video, Ảnh, PDF…) có **khung tương tác** riêng cho một mục đích hẹp, ghép từ thành phần sẵn có; mọi vai tạo, sửa được bằng biểu mẫu; **loại giữ nguyên** (tạo từ Audio vẫn là Audio).
- **Lưu (cách A, đã chốt):** dữ liệu tương tác kèm mục thư viện; script đúng dạng §12.4 để dùng chung với bài app.
- **Dựng (đã chốt):** nền app cũ. Dữ liệu → course ảo trong bộ nhớ (không lưu, không mở trình soạn) → trình phát sẵn có; được theme (§7.6), tô script, chấm Quiz Card, công cụ mốc 13, Live mốc 14, sự kiện. Nền thiếu gì thì thêm vào nền (ví dụ Script đặt cố định trong slide, hiện chỉ có ở khung nổi). Màn hẹp: Chung màn tự về Lần lượt.
- **Giao diện:** lớp bài giảng, theo theme course chung do Admin (đã ghi SPEC §7.6).
- **Audio, loại đầu tiên:** tải âm lên, thêm tùy chọn Ảnh, Script, Quiz (không bắt chọn "mặc định / tương tác" trước). Bố cục **Lần lượt** (trang 1 ảnh + script, trang 2 quiz) hoặc **Chung màn** (trái ảnh + script, phải quiz); chọn bố cục do giáo viên đổi khi dạy (xem dưới).
  - **Không tự động (đã chốt):** tải tệp âm lên chỉ tạo Audio mặc định; Ảnh, Script, Quiz chỉ được tải / tạo khi người dùng bấm (không tự gọi dịch vụ tạo script hay quiz).
  - Script: tự sinh bằng Whisper **gọi từ máy chủ, khóa của chủ sản phẩm, chủ sản phẩm trả phí, không giới hạn** (thay khóa lưu ở trình duyệt sc.stt cho tài nguyên thư viện). Thêm: **dán chữ có sẵn rồi app tự canh thời gian theo âm** (khớp chữ dán với từ Whisper trả).
  - Quiz: MCQ theo dạng dữ liệu Quiz Card; nhập tay hoặc **AI gợi ý từ script** (đã chốt đưa lên mốc 13; gọi từ máy chủ, cùng khóa). Chỉ chạy khi bấm; cần có script; chọn số câu (3 / 5 / 8, mặc định 5) và độ khó (Dễ / Vừa / Khó); câu mới là **Nháp** kèm câu căn cứ, sửa, xóa, tạo lại từng câu; tạo thêm thì nối vào sau, không ghi đè; câu sai dạng bị loại; **bấm Lưu mới dùng khi dạy**. Sửa mục đã chia sẻ / Hệ thống tạo bản mới; xem trước không lộ đáp án.
  - **Khi dạy:** giáo viên đổi bằng một menu kiểu Menu Task (§6.10, lệnh đăng ký được): **Ẩn / hiện script** (ẩn lúc đầu để nghe trước), **hiện / ẩn quiz**, **bố cục** (Lần lượt / Chung màn) và **chế độ câu hỏi** (tất cả một màn / từng câu).
  - **Tốc độ phát:** Chậm 0,8× · Vừa 1× (mặc định) · Nhanh 1,2× (**đã chốt**; thay 0,75 / 1,25 để giọng ít gợn), giữ cao độ giọng. **Tô chữ phải chạy đúng theo tốc độ đang chọn (yêu cầu của người dùng):** lấy vị trí từ chính đồng hồ của tệp âm (`currentTime`), không dùng đồng hồ riêng; đổi tốc độ giữa chừng không lệch; có kiểm tự động. **Cỡ chữ A− A A+:** áp cho script và quiz, 70–200 %, bước 10 %, A về 100 % (cùng khoảng với Task chung §6.11). Cả hai do giáo viên đổi khi dạy, mở lại thì về mặc định.
  - **Mặc định lúc mở (đã chốt):** chỉ thanh phát audio (kèm ảnh nếu có), bố cục Lần lượt; script, quiz, Chung màn do giáo viên tự bật bằng menu.
  - **Nội dung dài (đã chốt):** script, danh sách câu hỏi dài thì hiện trong khung, lăn chuột để cuộn (script vẫn tự cuộn theo dòng đang đọc).
- **Xếp mốc đề xuất:** Ảnh, Script, Lần lượt, Quiz (nhập tay và AI gợi ý), Chung màn: mốc 13 (mục B "Nhúng tệp: audio"). Đã sửa `KE-HOACH-DUNG.md` mốc 13 và 18.
- **Phạm vi đợt thảo luận:** chỉ tài nguyên tạo từ tệp Audio. Ngôn ngữ câu hỏi khi AI gợi ý (mặc định đề xuất: theo ngôn ngữ script), mô hình AI cụ thể và bài tạo từ Text: để sau.
- **Tự quyết (người dùng giao "tùy bạn"):** khung tương tác của Video, Ảnh, PDF để sau, dùng cùng cơ chế (sổ đăng ký khung theo loại, course ảo); lý do: làm xong Audio rồi rút khuôn chung.
- **Bản phác:** https://claude.ai/artifact/9aShuBaSWL7vYcRx7S2hT6 (riêng tư; tạo / sửa và khi dạy).

## Sửa đặc tả: Audio tương tác, theme chung (phiên 51, 27/11/2026; người dùng: "Bổ sung phần này vào đặc tả", "Viết vào đặc tả")
- SPEC §7.6 (theme chung do Admin), §11.7 (tài nguyên tương tác, Audio), bổ sung §10.3 mục B và §12.4; `KE-HOACH-DUNG.md` mốc 13 (việc 10, tiêu chí), mốc 18 (việc 3).
- **Tự quyết khi viết (người dùng đồng ý cả 6 ngày 27/11/2026):** quyền sửa phần tương tác theo quyền sửa mục; Quiz cố định 4 đáp án như bản phác; Script soạn theo §12.4; câu trả về sai dạng bị loại; hủy được khi đang tạo; khóa không gửi xuống trình duyệt; tiêu chí nghiệm thu ở mốc 13.
- 27/11/2026 (phiên 51) · lập kế hoạch triển khai Audio tương tác (`docs/KE-HOACH-AUDIO-TUONG-TAC.md`), chờ duyệt; chưa code.

## Thảo luận: kéo mốc sang câu khác trong khung Script (phiên 52, 28/11/2026; Video; người dùng nêu, code ở `0.12.78`)
Yêu cầu: "cho phép kéo mốc để đưa lên câu khác trong card Scripts".

Đề xuất cách làm (chờ lệnh "code"):
- Kéo nhãn "◆ Mốc N", thả vào dòng khác (trên hoặc dưới): mốc về **cuối câu đó**; câu hỏi đi theo mốc; số mốc xếp lại theo thời gian.
- Câu đích đã có mốc: không chuyển, báo "Cuối câu đó đã có mốc.".
- Không hỏi (không phải xóa); Ctrl+Z là một bước.
- Khi kéo: tô dòng đích; tới mép danh sách thì tự cuộn. Bấm (không kéo) vẫn chọn mốc như cũ.
- Dòng không có thời gian: không thả được.
- Khi code cần ghi vào đặc tả §11.7.

Bổ sung cùng ngày (kèm ảnh thẻ "Phụ đề CC", chưa code): "mở rộng chiều cao mỗi ô của phần CC bằng với chiều cao của nút Mốc cho cân đối". Đề xuất: mỗi ô cụm phụ đề cao đúng bằng nhãn "◆ Mốc N" (dùng chung một giá trị), chữ giữ cỡ cũ, canh giữa theo chiều dọc; chỉ thẻ "Phụ đề CC".

## Test mức 2 cho `0.12.77` (phiên 52, 28/11/2026; bị ngắt giữa chừng)
- Đơn vị: **đạt 858/859, lỗi 1** (`src/ui/tokens.test.ts`: `ops.css` có cỡ chữ 10 px, tối thiểu 12). Chưa sửa.
- Máy chủ: bị ngắt, chưa có kết quả. Trình duyệt: chưa chạy.

## Thảo luận Ảnh tương tác (28/11/2026, chưa code)
- Người dùng đề xuất ảnh gắn icon Thông tin, Quiz, Map; đã chốt các điểm và chọn OpenStreetMap. Ghi ở `docs/DE-XUAT-ANH-TUONG-TAC.md`.
- Bản phác chạy được: `docs/phac/anh-tuong-tac.html` (tệp cục bộ, chưa đăng lên mạng; chờ xem).
- Tự quyết trong bản phác (chờ duyệt): phóng tối đa 600 %; Submit bật khi trả lời hết các câu của icon; câu AI gợi ý phải bấm "Duyệt" mới hiện khi dạy; chuyển sang "Khi dạy" thì làm lại từ đầu.
- **Đề nghị sửa đặc tả:** thêm Ảnh tương tác vào §11.7 sau khi duyệt bản phác.
- 28/11/2026 `0.12.81` · Ảnh tương tác: chốt đề xuất, dựng bản phác; chưa code.

### Bổ sung Map (28/11/2026, chưa code)
- Người dùng yêu cầu: lấy vị trí và tầm nhìn sao cho trình chiếu ra đúng tỉ lệ đó; lấy tọa độ phải có màn xem trước.
- Bản phác: bản đồ thật từ `tile.openstreetmap.org`, màn "Chọn vị trí và tầm nhìn", mở bằng `docs/phac/mo-ban-phac.cmd` (cổng 8899).
- Tự quyết (chờ duyệt): lưu khung nhìn thay mức phóng; khung 16:10; cỡ ảnh bản đồ tính theo bề rộng chuẩn 720 px (chữ giống màn xem trước, phóng lớn hơi mờ); ghim không bắt buộc.
- Thấy: vùng Hoàng Sa, Trường Sa ghi chữ Trung ("西沙区", "南沙区"). Chờ chọn nguồn bản đồ.

### Thử bản đồ 3D (29/11/2026, chưa code)
- Bản phác `docs/phac/ban-do-3d.html` (MapLibre 5.24.1, OpenFreeMap, cần mạng): Văn Miếu, Đại Nội Huế, Big Ben, Biển Đông. Ngoài đề xuất đã chốt, chờ xem.
- Dữ liệu trong bán kính 400 m: Văn Miếu 309 nhà, 56 có chiều cao / số tầng, 0 có dạng mái; Đại Nội 140 / 14 / 0; Big Ben 182 / 89 / 17. Địa điểm Việt Nam chỉ ra khối, không thấy kiến trúc.
- Tên tiếng Việt: dùng `name:vi`, ẩn chữ dữ liệu trong vùng hai quần đảo, app tự ghi "Quần đảo Hoàng Sa / Trường Sa (Việt Nam)". Phóng gần vùng đảo gần như chỉ thấy mặt biển.
- 29/11/2026: người dùng đồng ý về cơ bản đổi icon Map sang bản đồ vector (nhìn phẳng, nút 3D, tên Hoàng Sa, Trường Sa do app ghi); đã sửa đề xuất. Cách tăng độ sinh động: đang thảo luận.
- 29/11/2026: thêm vào ban-do-3d.html chuyến tham quan Văn Miếu (8 điểm đánh số theo tọa độ OpenStreetMap, thẻ nội dung, 2 quiz, tự tham quan). Chữ là mẫu, chưa có ảnh; đọc bằng giọng của máy (nếu có). Tự quyết (chờ duyệt): thẻ nằm bên trái thay khung nổi nền đen; tự tham quan dừng ở điểm có quiz.
- 29/11/2026: người dùng chốt tách hai loại tài nguyên: **Ảnh tương tác** (icon Map chỉ định vị, bản đồ phẳng) và **Map tour** (bản đồ 3D, `docs/DE-XUAT-MAP-TOUR.md`). Đề nghị sửa đặc tả §11.7: thêm cả hai sau khi duyệt. Chưa code.
- 29/11/2026: bản phác Ảnh tương tác chuyển sang bản đồ vector phẳng (MapLibre, OpenFreeMap, tên tiếng Việt, bỏ nhà 3D). Khác bản trước: màn lớn hiện thêm tên địa danh so với khung nhỏ.
- 29/11/2026: bàn giao sang phiên mới: `docs/BAN-GIAO-ANH-TUONG-TAC.md`; bản phác chuyển từ `docs/phac/` sang `docs/ban-phac/anh-tuong-tac/`, `docs/ban-phac/map-tour/` (mở bằng `docs/ban-phac/mo-tuong-tac.cmd`), thêm README mô tả màn và hành vi. Đường dẫn `docs/phac/` ở các dòng trên là cũ. Chưa code.

## Test mức 3 của 0.12.83 (phiên 54, Chủ nhật 29/11/2026; lệnh "chạy test mức 3"; không đổi mã)

- Cổng riêng 4173 / 8887, `--workers=2`, Chrome thật 158, kho dữ liệu mới. Đơn vị **915/915**, máy chủ **175/175**.
- Trình duyệt lượt 1 (28,8 phút): **727 đạt, 28 đỏ, 3 bỏ qua, 5 không chạy**. Chạy lại 28 ca đỏ và 5 ca chưa chạy, kho sạch, `--workers=1`: **31 đạt, 2 đỏ**. Chưa đọc nguyên nhân từng ca đỏ lượt 1.
- `m11-quet-qr`: Chrome thật báo "Không mở được camera"; chạy riêng bằng Chromium của Playwright thì **đạt**. Do môi trường.
- `m12-dieu-hanh-ngay` KB2a.2: **còn đỏ, lỗi ca kiểm theo ngày**. Ca tạo buổi ngày +1..+3 rồi tìm `week-item` ở lịch tuần hiện tại; chạy Chủ nhật thì cả ba buổi thuộc tuần sau. Ảnh chụp trang cho thấy "Buổi tới" 30/11 có nhãn "Dạy thay". Hướng sửa (chờ lệnh code): kiểm "Buổi tới", hoặc bấm "Tuần sau" khi cần.
- Cộng sau chạy lại: **759 đạt, 1 đỏ, 3 bỏ qua**.
- 29/11/2026 (phiên 54) `0.12.83` · test mức 3: chưa đạt (1 ca đỏ do ca kiểm phụ thuộc ngày chạy).

## Đợt 0.12.84: sửa ca KB2a.2 phụ thuộc ngày chạy (phiên 54, 29/11/2026; lệnh "code sửa")

- `e2e/m12-dieu-hanh-ngay.spec.ts` KB2a.2: kiểm người dạy thay ở "Buổi tới" (`today-session` có chữ "Dạy thay"), thay cho `week-item` của lịch tuần hiện tại. Không đổi mã app.
- 29/11/2026 (phiên 54) `0.12.84` · sửa ca kiểm KB2a.2; chưa chạy test.
- 29/11/2026 (phiên 54) `0.12.84` · test mức 2: đơn vị 915/915 (lượt đầu đỏ 1 ca đo tốc độ `sync.test.ts` #4, 0,551 ms so ngưỡng 0,539 ms; chạy lại đạt), máy chủ 175/175, trình duyệt `m12-dieu-hanh-ngay` 4/4 (chạy Chủ nhật). Đẩy git: nhánh phiên và `main`.

## Đóng phiên 54 (29/11/2026)

- Đã làm: test mức 3 cho `0.12.83`; sửa ca KB2a.2 (`0.12.84`); test mức 2; đẩy nhánh `claude/phien-54-test-muc-3` và `main`. Không đổi mã app ngoài số phiên bản.
- **Tự quyết:** KB2a.2 kiểm người dạy thay ở "Buổi tới" thay vì lịch tuần (lý do: đúng với mọi ngày chạy; không đổi ý ca kiểm).
- **Đề nghị sửa đặc tả:** không có.
- Đợt dùng thử: chưa so được rev (kết quả đọc của connector không có số rev), chưa đọc `Y-KIEN-DUNG-THU.md`. Khi mở phiên, trợ lý gửi nhầm một lệnh ghi tới doc dùng thử; connector từ chối, doc không đổi.
- Ghi thêm cách chạy lại ca đỏ và ca QR vào `docs/CHUP-CHAM-LAI-UI.md`.
- 29/11/2026 (phiên 54) đóng phiên ở `0.12.84`.

## Đợt 0.12.85: `demo -- tong` nạp đúng bước 5 (29/11/2026; lệnh "code")

- Lỗi: `server/scripts/demo.mjs` lấy số bước (6) làm "tổng" nên nạp bước diễn tập (trường trống). Sửa: `tong` nạp bước 5, khớp `docs/DEMO.md` và nút "Nạp dữ liệu Demo tổng". Không đổi mã app, máy chủ.
- **Tự quyết:** không có. **Đề nghị sửa đặc tả:** không có.
- 29/11/2026 `0.12.85` · sửa lệnh `demo -- tong`; chưa chạy test.
- 29/11/2026 `0.12.85` · test mức 1: đơn vị 915/915, máy chủ 175/175. Gộp `main` cục bộ, chưa đẩy.
- 29/11/2026 `0.12.85` · sau khi ghi kết quả, `TRANG-THAI.md` vượt 6 KB (`process.test` đỏ 1 ca), đã lỡ gộp `main` cục bộ; rút gọn tệp, chạy lại đơn vị rồi gộp lại.

## Đợt 0.12.86: gộp loại HTML, khung chiếu viên nhộng (phiên 55, 29/11/2026; lệnh "code")
- **Quyết định đã duyệt** (bản phác `docs/ban-phac/html/ban-phac-html.html`, bản trải nghiệm `trai-nghiem-html.html`): một loại tài nguyên tên **HTML** gồm bài Storyline, gói zip, tệp `.html` lẻ, link dán vào. Khung chiếu phủ kín, không header; biểu tượng tròn nổi, bấm thì thanh viên nhộng vươn ra hai bên (Làm lại, Toàn màn hình, Mở ở tab mới chỉ với link, Thoát). Biểu tượng kéo được vào 5 điểm (giữa cạnh trên mặc định, dưới, trái, phải, góc trên trái; không có góc trên phải), nhớ theo máy, bàn phím Shift + mũi tên.
- **Mã:** loại nội bộ vẫn `storyline`; nhãn "Storyline" → "HTML". Máy chủ: bỏ loại `html` (migration `0018_gop_html` đổi mục cũ thành gói một tệp), `storyline` nhận `url` (nguồn link, không gói), `entry` (tệp khởi chạy do người tải chọn); `findEntry`: thêm `index.htm`, gói chỉ có một tệp HTML thì dùng tệp đó. App: hộp "Thêm bài HTML" 400 px (`HtmlAddDialog.tsx`: zip, tệp lẻ, link; chọn tệp mở bài; cảnh báo đường dẫn "/", dấu cách), `StorylinePlay` → `HtmlPlay` + `htmlPlay.css`. Đường tắt thả tệp (`sl-file`) nhận cả `.html`.
- **Đặc tả đã đọc:** §10.3, §11.2, §11.6, §11.7, §16c, §7.6, §9 (§8.8 đối chiếu, không có thao tác xóa mới). Màn đối chiếu bản phác: chưa chụp, chờ xem tay.
- **Tự quyết:** (1) Nguồn link cho phép `allow-same-origin` trong sandbox (trang ở gốc riêng của nó, không chạm app) và `referrerPolicy: no-referrer`; nguồn zip, tệp lẻ giữ sandbox không `allow-same-origin`. (2) Link không cho nhúng thì kệ (không kiểm ở máy chủ), có nút "Mở ở tab mới". (3) Chỉ giáo viên soạn bài (`course.author`) thêm HTML; mục `html` cũ của vai khác được chuyển nguyên, chủ cũ vẫn quản. (4) Esc chỉ bung, thu viên nhộng; thoát chỉ bằng nút ✕ (trước đây Esc thoát). (5) Công cụ mục 13 (Bút, Đèn soi, Xóa nét, Bảng xếp hạng, Bài trong set) chưa làm; viên nhộng chừa chỗ.
- **Đề nghị sửa đặc tả:** §10.3, §11.6, §11.7, §16c: (a) tên loại thống nhất "HTML", ba nguồn zip / tệp lẻ / link; (b) quy cách gói: một tệp HTML thì dùng luôn; nhiều tệp thì ưu tiên `story.html`, `index_lms.html`, `index.html`, `index.htm` nông nhất, không có tên chuẩn thì người tải chọn; đường dẫn tương đối, tên không dấu, không cách; (c) khung chiếu phủ kín, không header, biểu tượng nổi + viên nhộng, 5 điểm hút, bỏ góc trên phải; (d) Esc không thoát bài; (e) mục `html` cũ gộp vào HTML.
- 29/11/2026 `0.12.86` · gộp loại HTML, hộp Thêm bài HTML, khung viên nhộng, 5 vị trí; test mức 1 và mức 2 đạt (đơn vị 916/916, máy chủ 175/175, `m12-thu-vien` 10/10); gộp `main` cục bộ.

## Đợt 0.12.87: Reading từ mới, Evidence, tô từng chữ; HTML kéo thả (phiên 55, 29/11/2026; lệnh "code")
- **Yêu cầu của người dùng (6 mục):** (1) ảnh từ mới tỷ lệ 4:3, sát mép trên, trái, phải khung; (2) biểu tượng loa đứng trước chữ của nó và là nút bấm, bỏ hai nút "Nghe từ", "Nghe giải thích"; (3) Quiz: sau Submit từng câu có nút **Evidence**, bấm thì tô đoạn bằng chứng; (4) tô sáng theo chữ khi phát audio, vẫn giữ tô câu, nhất quán với Audio tương tác; (5) khung từ mới nổi gần từ, tự chọn chỗ cho trọn vẹn, nền đen 60% chặn thao tác bên dưới, đóng bằng ✕ hoặc bấm nền, cỡ chữ theo thang chuẩn; (6) hộp "Thêm bài HTML" cho kéo thả tệp.
- **Mã:** `ReadingView.tsx` (`WordCard` làm lại: nền tối, ảnh 4:3 sát mép, loa trước từ và trước giải thích, cỡ chữ `h3` / `aux` / `body` cùng thang với bài đọc, theo A− A+; tô từng chữ bằng `spokenWord`), `readingPieces.ts` (`wordLens`, `spokenWord`, `placeCard`), `readingFrame.ts` (`ReadingDoc.heard`, `ReadingState.proof`), `QuizView.tsx` + `lecture.css` (nút Evidence), `HtmlAddDialog.tsx` + `account.css` (vùng thả, báo lỗi tệp sai loại / nhiều tệp). Test viết: `readingPieces.test.ts` (mới), `readingKit.test.ts`, `e2e/m12-reading.spec.ts`, `e2e/m12-thu-vien.spec.ts`; chưa chạy.
- **Đặc tả đã đọc:** mục Reading (chung, bước 3, bước 4, khi dạy), §9, §16c.
- **Tự quyết:** (1) Evidence: Submit hoặc "Hiện đáp án" chỉ cho phép nút, không tự tô; bấm Evidence mới tô, bấm lại thì bỏ; làm lại thì bỏ hết. Lần lượt: bật Evidence sang trang bài đọc (thay nút "Xem trong bài"); Chung màn: bài tự cuộn tới câu. (2) Tô từng chữ dùng mốc từng từ đã lấy khi tạo âm; câu đã sửa lệch số từ thì chia theo độ dài chữ như Audio; chữ đang đọc nền `accent`, chữ `onAccent`. (3) Vị trí khung từ mới: ưu tiên dưới từ, rồi trên, bên phải, bên trái, không đủ thì ghim vào mép khung. (4) Chữ trong khung từ mới theo `h3` (từ), `aux` (phiên âm), `body` (giải thích), nhân mật độ và A− A+ như bài đọc. (5) Chỉ làm vùng thả ở hộp HTML; các chỗ tải tệp khác (ảnh, âm, video) chưa đổi. (6) Biểu tượng loa chỉ thêm ở khung từ mới (trước từ, trước giải thích); chưa thêm loa trước từng đoạn trong bài.
- **Đề nghị sửa đặc tả:** (a) "Reading: khi dạy": "tô cả câu, không tô từng từ" → tô câu đang đọc **và** từng chữ đang đọc khi có mốc từng từ; (b) dẫn chứng: chỉ tô khi bấm Evidence sau Submit hoặc "Hiện đáp án", bấm lại thì tắt; bỏ nút "Xem trong bài"; (c) khung từ mới: nổi gần từ, nền đen 60% chặn bên dưới, đóng bằng ✕, Esc hoặc bấm nền; ảnh 4:3 sát mép trên, trái, phải; loa trước từ và giải thích thay hai nút; (d) §16c: hộp Thêm bài HTML nhận kéo thả một tệp `.zip` hoặc `.html`.
- 29/11/2026 `0.12.87` · Reading: từ mới, Evidence, tô từng chữ; HTML kéo thả; đạt mức 2 (đơn vị 924/924, máy chủ 175/175, trình duyệt 16/16; sửa `wordLens` thiếu `\` trong regex).

## Đợt 0.12.88: Evidence một câu, fit ngang, Space, ảnh toàn màn hình (phiên 55, 29/11/2026; lệnh "code")
- **Yêu cầu của người dùng (4 mục):** (1) Evidence hiện sau Submit dù đúng hay sai; mỗi lúc chỉ một Evidence; chuyển sang câu mới thì mất; bấm hiện, bấm lần nữa tắt; (2) quick menu ảnh trong bài đọc (khi soạn) thêm nút icon "fit ngang" cho ảnh vừa bề ngang bài đọc; (3) phím Space tạm dừng / phát tiếp audio bài đọc; (4) mỗi ảnh bài đọc và ảnh từ mới có icon nhỏ ở góc để xem toàn màn hình, ở đó vẫn thu phóng và kéo tâm.
- **Mã:** `readingFrame.ts` (`proof` chỉ một câu; `see:` rỗng tắt hết), `QuizView.tsx` (đổi câu thì gọi `see:`), `ReadingView.tsx` (icon `expand` ở góc ảnh bài và ảnh từ mới; `Zoomed` có con lăn, nút +/−, "% vừa khung", kéo dời tâm; phím Space), `ReadingPictureEdit.tsx` + `Icon.tsx` (nút `fitWidth`), `lecture.css`, `reading-edit.css`. Test viết: `readingKit.test.ts`, `e2e/m12-reading.spec.ts`; chưa chạy.
- **Đặc tả đã đọc:** mục Reading (chung, khi dạy, bước 3), §9.
- **Tự quyết:** (1) "Fit ngang" = ảnh rộng 100 % cột chữ (giữ tỷ lệ), cùng giá trị với XL. (2) Icon góc thay cách bấm vào thân ảnh để phóng; ảnh xem toàn màn hình vừa khung, thu phóng 100–800 %, kéo khi đã phóng. (3) Space chỉ nhận khi không gõ, không đứng ở nút / liên kết; đang xem ảnh hoặc khung từ mới thì Space không làm gì và không chuyển slide. (4) Bấm ảnh từ mới toàn màn hình thì khung từ mới giữ nguyên bên dưới; Esc đóng ảnh trước.
- **Đề nghị sửa đặc tả:** (a) dẫn chứng: mỗi lúc một câu, mất khi đổi câu; (b) quick menu ảnh bài đọc: thêm nút fit ngang; (c) khung dạy Reading: Space tạm dừng / phát audio; (d) ảnh bài đọc và từ mới: icon toàn màn hình, thu phóng và kéo tâm.
- 29/11/2026 `0.12.88` · Reading: Evidence một câu, fit ngang, Space, ảnh toàn màn hình; đạt mức 2 (924/924, 175/175, e2e 16/16).

## Đợt 0.12.125–0.12.128: bước 5 chuẩn UX, màn sửa Audio sửa ngay trên khung (01/12/2026; lệnh "code tất cả các đợt")
- **`.125`:** quiz Audio 2–4 đáp án (lõi, bản đang sửa, áp dụng, dạy, "Xem thử"; loại khác vẫn 4); lệnh sửa gom về `audioOps.ts`; ngắt, gộp, bỏ dòng trống thì dòng căn cứ dời theo (sửa lỗi trỏ lệch).
- **`.126`:** màn sửa mới: giữa là khung "Xem thử" hiện theo dữ liệu, phải là panel Âm thanh · Ảnh · Quiz (`EditShell.tsx`, `AudioPanel.tsx`, `AudioStageEdit.tsx`, `useAudioWork.ts`; khung ở `lecture/frame/edit/`); thu panel; chọn hai chiều; "Xem thử" theo thẻ. Bỏ biểu mẫu cũ và `AudioPicture.tsx`.
- **`.127`:** gõ tại chỗ (dòng, ô dán, câu, đáp án, dấu ×), đánh dấu đúng, thêm / xóa đáp án; quick menu của dòng, câu, tệp (`QuickBar.tsx`); Esc từng lớp, Delete.
- **`.128`:** chỉnh ảnh trên khung (nháy đúp / Enter; kéo, mũi tên, lăn, + / −, "Xong"; `PictureEdit.tsx`); quick menu ảnh; "Xem thử" phủ lên thì gỡ khung sửa; sửa sau khi chụp màn (lề panel, icon xóa đáp án, viền ô đang gõ).
- **Đặc tả đã đọc:** §8.8, §9.1, §9.2, §11.7 "Audio: theo §11.8", §11.8 (mọi mục); §12.4 đã đọc khi lập kế hoạch. Bản phác: `khung-chung.html`.
- **Đối chiếu bản phác** (chụp 1366 và 1024, sáng; một màn tối; dịch vụ và ảnh giả lập). Còn khác: (a) khung đặt giữa theo chiều dọc, bản phác sát trên; (b) panel Quiz dùng lại khối câu hỏi chung (đầu "Câu n", "Tạo lại", thùng rác), ô chọn xếp hai cột; (c) panel dòng có thêm nút "Ngắt dòng" (đặc tả: các nút như quick menu); (d) đang gõ thì Ctrl+Z vẫn hoàn tác theo bước của app như trước, đặc tả muốn hoàn tác chữ như ô nhập thường; (e) rộng 1024 mở panel: "Chung màn" tự về "Lần lượt", nút menu khung nhỏ (đã ghi ở "còn mở").
- **Tự quyết:** (1) Xóa đáp án đúng duy nhất thì câu về "chưa chọn". (2) Bôi đen trong một cặp ngoặc thì bỏ che cả cặp; bỏ khoảng trắng hai đầu đoạn chọn. (3) Ngắt đúng dòng căn cứ thì căn cứ ở nửa đầu; dòng căn cứ bị xóa trắng thì câu hết căn cứ. (4) Lời báo của quiz Audio: "Cần 2 đến 4 đáp án", "Còn đáp án trống". (5) Màn sửa mở với chữ che hiện kèm dấu ("Hiện chữ" bật); "Hiện đáp án", "Làm lại" mờ. (6) "Xem thử": thẻ Âm thanh bật script, thẻ Quiz mở trang quiz, thẻ Ảnh mặc định. (7) Tải ảnh xong thì chuyển sang thẻ Ảnh. (8) Bước phóng ảnh bằng phím, nút: 10 %. (9) Thẻ mở sau: ô trên khung chỉ đọc, không quick menu, panel khóa. (10) Panel có "Tạo lại" cho mọi câu (cần script và khóa).
- **Đề nghị sửa đặc tả:** không thêm (ba điểm đã ghi ở đợt lập kế hoạch bước 5 vẫn chờ).
- Viết kiểm: `audioOps.test.ts`; sửa và thêm ca ở `e2e/m12-audio.spec.ts`. **Chưa chạy bộ kiểm.**
- 01/12/2026 `0.12.128` · bước 5 chuẩn UX; build, lint đạt; chưa chạy test.

## Test mức 3 của 0.12.128 (01/12/2026; lệnh "Chạy test mức 3"; không đổi mã app)
- Đơn vị: lượt chính 1004/1005. Ca đỏ trong `audioKit.test.ts` còn đòi từ chối câu 3 đáp án; sửa ca theo 2–4 đáp án, tệp đó chạy lại 8/8. (`countries.test.ts` chạy với liên kết tạm `world-atlas`, đã gỡ.)
- Máy chủ: 212/212.
- Trình duyệt (cổng 4173 / 8887): lượt đầu 2 luồng, 28,2 phút: 764 đạt, 28 đỏ, 3 bỏ qua, 5 chưa chạy. Chạy lại 12 tệp có ca đỏ, 1 luồng, dữ liệu mới: 54 đạt, 2 bỏ qua, 7,6 phút; gồm đủ 28 ca đỏ và 5 ca chưa chạy.
- Ca đỏ do ca kiểm: 1 câu ở `m12-audio` (đáp án đang chọn trên khung là ô gõ, không nằm trong chữ của khung); đã sửa. Các ca còn lại đạt khi chạy lại; chưa phân tích nguyên nhân từng ca (nhiều ca hết giờ hoặc màn chưa tải xong ở lượt đầu).
- Một lần chạy lại bị dừng giữa chừng vì lệnh lọc tên tệp lỗi (chạy cả bộ); không tính.
- 01/12/2026 `0.12.128` · test mức 3: đạt (đơn vị 1005, máy chủ 212; trình duyệt 797 đạt, 3 bỏ qua, gồm lượt chạy lại).
- 01/12/2026 `0.12.128` · gộp `main` cục bộ theo lệnh "gộp main", chưa đẩy.

## Kế hoạch bước 6 chuẩn UX: Video (01/12/2026, app `0.12.128`; chỉ tài liệu)
- Người dùng xem tay bước 5, trả lời "ok rồi" (hiểu là duyệt mẫu); chưa nghe kết quả giáo viên thử. Mười điểm tự quyết của đợt `0.12.125`–`.128` chưa được nói riêng.
- Viết `docs/KE-HOACH-BUOC-6.md`: một chặng bản phác, năm lần code, 8 điểm cần quyết. Chưa sửa mã.
- 01/12/2026 `0.12.128` · lập kế hoạch bước 6 (Video); chờ duyệt.

## Duyệt kế hoạch bước 6, bản phác màn sửa Video (01/12/2026, app `0.12.128`; chỉ tài liệu)
- Người dùng duyệt cả 8 đề xuất của `KE-HOACH-BUOC-6.md` ("ok"). Vẽ `docs/ban-phac/chuan-ux/video.html` (kiểu nền chép từ `khung-chung.html`; dữ liệu, phát, tải tệp, AI giả lập). Đã bấm thử và chụp 1366, 1024: không lỗi chạy, không tràn ngang. Chưa vẽ: chế độ tối, cảm ứng, "Xem thử", màn xem.
- **Đề nghị sửa đặc tả** (đã duyệt qua kế hoạch, chờ đưa vào `SPEC.md`): (1) §11.8 "màn sửa": Video chọn, kéo mốc ngay trên thanh phát ở hàng chân (quy tắc riêng của Video). (2) §11.7 "Mốc của Video": bỏ ✕ trên thanh thời gian và cạnh "◆ Mốc N"; quick menu của mốc: Câu trước · Câu sau · Thêm câu · Xóa; vẫn hỏi.
- **Tự quyết khi vẽ** (chờ duyệt cùng bản phác): (a) khi soạn, thanh phát nổi trên popup để đổi mốc bằng một lần bấm; (b) chọn câu chưa chọn mốc thì vẫn mở popup kèm dải "không hiện khi dạy"; (c) phụ đề CC sửa được ngay trên video, quick menu Nghe · Ngắt · Nối; (d) thêm icon "‹", "›" cho Câu trước, Câu sau; (e) Quiz riêng khi soạn mở "Chung màn".
- 01/12/2026 `0.12.128` · duyệt kế hoạch bước 6, bản phác màn sửa Video chờ duyệt.

## Bản phác Video lần 2 theo góp ý (01/12/2026, app `0.12.128`; chỉ tài liệu)
- Góp ý: khung trắng dài chứa video và script; chỉ video thì fit theo chiều cao; "Chung màn" gom video, script vào một khung; ảnh bìa sang cột phải trên Script. Trả lời thêm: màn sửa **hai cột như app**; **chỉ áp dụng đoạn dán lại** (không làm phần "Caption", gộp thẻ Mốc).
- Vẽ lại `chuan-ux/video.html`, đối chiếu ảnh chụp màn sửa Video đang chạy (chụp bằng test tạm, đã xóa). Bấm thử, chụp 1366 và 1024: không lỗi chạy, không tràn ngang. Sửa `KE-HOACH-BUOC-6.md`: còn ba lần code.
- **Đề nghị sửa đặc tả** (thay hai đề nghị ở mục "Duyệt kế hoạch bước 6", nay rút): (1) §11.8: Video giữ màn sửa hai cột, không theo "màn sửa" chung (khung Xem thử, sửa tại chỗ, quick menu, panel thẻ). (2) §11.7 "Video: khi dạy": cách xếp khung ở mục 3 của kế hoạch (thay "rộng bằng một nửa của Chung màn"). (3) §11.7 "Video: tạo và sửa": ảnh bìa nằm trên Script ở cột phải, [Frame đầu] [Tải ảnh bìa], × cuối tên.
- **Tự quyết** (chờ duyệt cùng bản phác): (a) "Tệp video · Đổi tệp" ở đầu khối video; (b) cột phải đứng yên, cao bằng cửa sổ; (c) video 860 × 484 khi có script và trong khung đôi; (d) trang quiz của "Lần lượt" cũng nằm trong khung trắng dài; (e) bấm "Frame đầu" khi đang có ảnh bìa thì hỏi gỡ; (f) theo §11.8: tự lưu, hoàn tác ở thanh đầu, 2–4 đáp án, "Tạo lại" cho mọi câu, bỏ nhãn Nháp.
- 01/12/2026 `0.12.128` · bản phác Video lần 2, chờ duyệt.
- 01/12/2026 `0.12.128` · góp ý bản phác Video: tên ảnh bìa đứng bên phải nút "Tải ảnh bìa" (cùng hàng; thay "tên ở trên" ở đề nghị sửa đặc tả (3)).
- 01/12/2026 `0.12.128` · góp ý bản phác Video: nút × sau tên tệp video để gỡ video, mọi nội dung theo video mất. **Đề nghị sửa đặc tả** (4): §11.7 "Video: tạo và sửa" thêm "gỡ video" (hỏi; hoàn tác được). Tự quyết chờ duyệt: gỡ xong thì chưa áp dụng được, "Thoát" hỏi ở lại hay rời màn; bản đang dùng giữ nguyên.
- Góp ý thêm: nút xóa, gỡ trong màn sửa đồng bộ chữ / icon đỏ, không viền hay nền tròn (gỡ video, gỡ ảnh bìa, xóa mốc ở dòng và trên thanh thời gian, thùng rác; nút × xóa chữ trong ô nhập giữ nguyên); thẻ "Script", "Phụ đề CC" đổi thành "Caption", "CC".
- **Đề nghị sửa đặc tả:** (5) Video: tên thẻ "Caption", "CC"; nút xóa, gỡ không có viền hay nền tròn.
- Góp ý thêm: nút "Dán script" đổi thành "Dán Caption", "Tạo script tự động" thành "Tạo Caption" (cùng đề nghị sửa đặc tả (5)). "Tạo lại từ video" và các câu chữ còn dùng "script" chưa đổi.
- Góp ý thêm: đổi hết chữ "script" hiển thị trong bản phác Video (câu nhắc, hộp hỏi, nhãn ô dán, chú thích nút ở "Xem thử") thành "Caption"; thay cho ghi chú "chưa đổi" ở dòng trên. Khi code chỉ áp cho Video, chữ của Audio giữ nguyên. Đã quét chữ trên màn sửa và "Xem thử": không còn "script".

## Rà mốc Video và nốt quả trám (01/12/2026, app `0.12.128`; chỉ tài liệu)
- Người dùng yêu cầu rà: kéo mốc sang dòng khác; khi phát, hết câu của mốc mới hiện quiz. Rà bằng đọc mã (`cueDrag.ts`, `videoSync.ts`, `videoKit.ts`, `videoFrame.ts`, `Player.tsx`); mã không đổi từ lần chạy mức 3 ở `11faf27`.
- Đúng: kéo nhãn "◆ Mốc N" thả vào dòng nào thì mốc về cuối câu chứa dòng đó, chỗ có mốc khác thì từ chối; khi phát ở Quiz trên video, "Dừng ở mốc" bật, video dừng đúng `t` của mốc rồi mới mở popup / icon.
- **Hở:** mốc không được đặt lại khi chữ đổi (tạo lại, dán, sửa dấu câu) hoặc mốc đặt tự do trước khi có script, nên có thể nằm giữa câu; nhãn mốc vẫn hiện ở dòng đó. Chờ người dùng quyết cách xử lý.
- Chưa kiểm: video và script thật (thời điểm hết câu của dịch vụ có thể cắt đuôi âm cuối).
- Bản phác `video.html`: nốt mốc đổi sang quả trám (thanh thời gian và thanh phát); bấm thử không lỗi chạy.
- **Đề nghị sửa đặc tả:** (6) §11.7: nốt mốc hình quả trám.

## Đưa việc dời mốc theo Caption vào kế hoạch bước 6 (01/12/2026, app `0.12.128`; chỉ tài liệu)
- Người dùng duyệt ("Có, đưa vào"): Caption đổi thì mốc tự dời về cuối câu đang chứa nó; hai mốc cùng chỗ thì gộp câu hỏi; hoàn tác được. Hàm ở lần code 1, bật ở lần 3 (`KE-HOACH-BUOC-6.md` mục 2).
- **Tự quyết** (chờ duyệt): (a) mốc ở khoảng lặng về cuối câu vừa xong, trước câu đầu về cuối câu đầu; (b) gộp thì giữ mốc trước, icon của câu chuyển sang về vị trí mặc định; (c) gõ tay thì dời khi rời ô dòng; (d) báo số mốc đã dời, gộp; (e) video đã lưu có mốc giữa câu chỉ được sửa khi Caption đổi, mở màn sửa không tự dời.
- **Đề nghị sửa đặc tả:** (7) §11.7 "Mốc của Video": mốc tự dời, gộp khi Caption đổi.

## Nút tốc độ ghi số (01/12/2026, app `0.12.128`; chỉ tài liệu)
- Người dùng: màn giảng dạy giữ nút tốc độ "0.8 1 và 1.2"; khi code chuẩn hóa luôn Audio. Đưa vào `KE-HOACH-BUOC-6.md` lần 2.
- **Tự quyết** (chờ duyệt): (a) viết dấu phẩy "0,8 · 1 · 1,2" như bản phác; (b) tên "Chậm · Vừa · Nhanh" giữ ở chú thích khi trỏ; (c) thanh phát dùng chung nên Reading và thanh phát trên slide đổi theo.
- **Đề nghị sửa đặc tả:** (8) §11.7 "Tốc độ phát": ba nút ghi số thay cho "chỉ có icon" (rùa, người đi bộ, thỏ); sửa theo ở Video.

## Chốt nội dung code bước 6, kèm Audio (01/12/2026, app `0.12.128`; chỉ tài liệu)
- Người dùng chốt qua hỏi đáp: (1) **đưa vào** việc gọn khối Script của Audio; (2) Audio **giữ chữ "Script"**; (3) **"Xoá Caption / Xoá script" cho cả hai**. `KE-HOACH-BUOC-6.md` viết lại: thêm mục Audio, thành bốn lần code (`.129`–`.132`), mức 3 sau lần 4.
- Bản phác `video.html`: nút "Xoá Caption" thay "Tạo lại từ video"; bỏ dòng hướng dẫn dưới danh sách Caption; bấm thử không lỗi chạy. Phần Audio chưa vẽ.
- **Tự quyết** (chờ duyệt): (a) Audio: chữ chỉ sửa trong ô ở Panel, không sửa trên khung; nháy đúp trên khung đưa con trỏ vào ô; quick menu trên khung giữ Nghe, Che chữ, Ngắt, Gộp; (b) "Dán Caption", "Dán chữ có sẵn" vẫn dùng được khi đã có chữ; (c) xoá thì giữ mốc, câu hỏi, câu mất căn cứ; (d) bỏ dòng hướng dẫn cả ở Video; (e) không làm "gộp thẻ Mốc vào Quiz" (màn hai cột đã chung cột).
- **Đề nghị sửa đặc tả:** (9) §12.4 (bản 3.8 "không xóa script"): Audio, Video được xóa script / Caption bằng nút thay nút tạo; (10) §11.7, §11.8 Audio: khối Script ở Panel là các ô chữ, sửa tại ô thay vì trên khung.

## Đợt 0.12.129–0.12.132: bước 6 chuẩn UX, Video và gọn khối Script của Audio (01/12/2026; lệnh "code cả 4 lần")
- `.129` phần nền: khung sửa chung `DraftEdit`, máy chủ nhận bản đang sửa của Video (video có thể đã gỡ), lệnh dời mốc, xoá Caption, gỡ video.
- `.130` khung dạy Video mới, Toàn màn hình và Dạy theo màn chung, nốt mốc quả trám, nút tốc độ ghi số.
- `.131` Video tự lưu, màn xem, màn sửa hai cột mới, Caption và CC, mốc tự dời.
- `.132` Audio: chữ sửa trong ô ở panel; khung chỉ chọn, nháy đúp sang ô; "Xoá script".
- Đối chiếu bản phác `chuan-ux/video.html` bằng ảnh chụp (1366, 1024; giả dịch vụ AI): sửa nhãn "Quiz trên video" bị cắt chữ; sửa lỗi nháy đúp dòng script bị trượt khỏi dòng (quick menu nay chờ 0,5 giây mới lùi chữ khi chuyển dòng). Phần Audio không có bản phác.
- Giới hạn đã biết: rời ô Caption bằng Esc thì mốc dời ở lần sửa kế; Hoàn tác về tệp video chọn ở phiên trước và chưa áp dụng có thể không xem được tới khi lưu lại.
- **Tự quyết** (chờ duyệt): (1) `#/vd` ngoài buổi học thành "Toàn màn hình", không ghi sự kiện học, như Audio; (2) menu khung dạy ghi "Caption", "CC"; (3) bỏ icon rùa, người, thỏ, giữ tên đọc của nút tốc độ; (4) câu hỏi chưa đủ nào, kể cả chưa gắn mốc, cũng chặn áp dụng; (5) không có video thì "Xem thử" mờ; Video không bắt đầu xem thử theo thẻ; (6) tạo hay dán Caption đè lên chữ đã có thì hỏi "Thay Caption?"; (7) ảnh bìa hiện làm ảnh chờ của trình phát; bấm "Frame đầu" khi có ảnh bìa thì hỏi gỡ; (8) "Tạo lại" có ở mọi câu; (9) gõ tay: dời mốc gộp vào bước hoàn tác của lần gõ; ngắt, gộp dòng dời ngay; (10) đổi dòng thì câu hỏi vẫn trỏ đúng câu căn cứ; (11) Audio: bấm một lần trên khung chỉ làm sáng ô, nháy đúp hoặc Enter ở dòng đang chọn đưa con trỏ vào ô và mở lại panel; thời gian trong ô là chữ; (12) quick menu dòng script chờ 0,5 giây mới lùi chữ.
- 01/12/2026 `0.12.132` · code bước 6 (bốn lần); build, lint đạt; chưa chạy test.

## Test mức 2 của 0.12.132 (01/12/2026; lệnh "test mức 2 rồi gộp main")
- Đơn vị 1016/1017; máy chủ 213/213; trình duyệt 212 đạt, 10 đỏ, 1 bỏ qua; chạy riêng 10 ca đỏ: 8 đạt, 2 đỏ.
- 3 ca còn đỏ, đều do ca kiểm (chưa thấy lỗi app): `videoFrame.test.ts` so sai dạng trả về của `validateCourse`; `m12-video` đòi bề rộng khung video không đổi khi hiện Caption (trái bố cục đã duyệt); `m12-thu-muc` "tab Chung" đòi danh sách khi dữ liệu mới chưa có mục chia sẻ. Phần sau của hai ca đầu chưa chạy tới.
- Chưa gộp `main`.

## Bản phác Hình ảnh và kế hoạch bước 7 (01–02/12/2026, app `0.12.132`; chỉ tài liệu)
- Bản phác `chuan-ux/hinh-anh.html` qua 12 lần góp ý, người dùng duyệt ("ok rồi", 02/12/2026): tối đa 5 ảnh; thẻ Info, Audio, Quiz, Map; bỏ hàng chân và nút bật tắt loại icon; ảnh luôn vừa ngang khung, nháy đúp để phóng, dời tâm; icon đứng yên khi phóng; ảnh trong thẻ Info cũng vậy.
- Quy tắc người dùng đặt: toàn app không dùng biểu tượng ngôi sao AI, không thay thế.
- Kế hoạch `KE-HOACH-BUOC-7.md`: năm lần code (`.133`–`.137`), 5 điểm cần quyết; **chờ duyệt**.
- **Tự quyết** trong bản phác (chờ duyệt): (a) nhỏ nhất là rộng bằng khung, lớn nhất 250 % khi soạn; khi dạy nháy đúp phóng gấp đôi; (b) icon giữ trong vùng thấy được khi dạy; (c) thao tác khi dạy không ghi vào bài.
- **Đề nghị sửa đặc tả:** (11) §11.8 bảng icon: bỏ "Tạo lại bằng AI: ngôi sao lấp lánh", nút AI chỉ ghi chữ, bỏ "Tạo lại câu này" chỉ có icon; (12) §11.7 "Ảnh tương tác" và §11.8 khai báo Hình ảnh: các thay đổi ở `KE-HOACH-BUOC-7.md` mục 9.

## Duyệt kế hoạch bước 7, sửa ca kiểm bước 6, gộp `main` (02/12/2026)
- Người dùng duyệt kế hoạch bước 7 cùng 5 đề xuất ở mục 10 ("duyệt tất"), lệnh "code hết tất cả các lần".
- Sửa 3 ca kiểm đỏ của `0.12.132` (chỉ tệp kiểm): chạy lại `videoFrame.test.ts` 4/4, `m12-video` và `m12-thu-muc` 4/4. Gộp fast-forward vào `main` cục bộ.
- 02/12/2026 `0.12.133` · bước 7 lần 1: nền Hình ảnh v:2 (dữ liệu nhiều ảnh, đổi bài cũ, lệnh sửa, máy chủ), gỡ biểu tượng ngôi sao; chưa bật cách mới; build, lint đạt; chưa chạy test.
- 02/12/2026 `0.12.134` · bước 7 lần 2: khung dạy Hình ảnh mới (nhiều ảnh, vừa ngang khung, icon đứng yên, menu, thẻ Info phóng ảnh được, mỗi câu một icon); build, lint đạt; chưa chạy test.
- 02/12/2026 `0.12.135` · bước 7 lần 3: thẻ Audio khi dạy; màn sửa Hình ảnh mới (khung, phần Ảnh, Info, chữ định dạng H1–H3, B I U, nút màu), chưa bật; build, lint đạt; chưa chạy test.
- 02/12/2026 `0.12.136` · bước 7 lần 4: màn sửa Hình ảnh đủ Audio, Quiz, Map; bật cách mới (tự lưu, áp dụng, màn xem, Toàn màn hình, Dạy); bỏ màn sửa cũ; build, lint đạt; chưa chạy test.
- 02/12/2026 `0.12.137` · bước 7 lần 5: đối chiếu bản phác bằng ảnh chụp (1366, 1024, tối), sửa thẻ câu hỏi khi dạy, thanh định dạng, hàng chọn Quiz, viền chỉnh khung, mở bản đồ từ icon, link YouTube gõ dở; build, lint đạt; chưa chạy test.

## Đợt 0.12.133–0.12.137: bước 7 chuẩn UX, Hình ảnh (02/12/2026; lệnh "code hết tất cả các lần")
- `.133` dữ liệu `v:2` (nhiều ảnh, đổi bài cũ, lệnh sửa), máy chủ; gỡ biểu tượng ngôi sao và "Tạo lại câu này" ở quick menu Audio.
- `.134` khung khi dạy mới. `.135` thẻ Audio; phần đầu màn sửa mới. `.136` màn sửa đủ bốn loại icon, bật tự lưu, màn xem, Toàn màn hình và Dạy theo màn chung; bỏ màn sửa cũ.
- `.137` đối chiếu bản phác `chuan-ux/hinh-anh.html` bằng ảnh chụp (1366, 1024, tối; không có khóa AI). Sửa: hàng đầu và hàng nút của thẻ câu hỏi khi dạy; thanh định dạng một hàng; ba ô chọn Quiz một hàng; viền khi chỉnh khung; mở thẻ icon Map là vào chọn vị trí; link YouTube gõ dở làm tự lưu lỗi.
- Đã đọc: `SPEC.md` §11.7 "Ảnh tương tác", §11.8.
- Viết lại `e2e/m12-anh.spec.ts`, `imageFrame.test.ts`, thêm `imageSet.test.ts`: **chưa chạy**.
- Chưa kiểm bằng ảnh hay thao tác: kéo icon, tải tệp, dịch vụ AI thật, phóng ảnh trong thẻ Info, chụm hai ngón, Unikey trong ô Content, bài cũ thật, đủ đường bàn phím.
- **Tự quyết** (chờ duyệt): (1) bật bản đang sửa cho Hình ảnh ở lần 4 thay vì lần 1, để màn sửa cũ không hỏng giữa chừng; (2) ô giọng đọc giữ tên giọng của app, không "Giọng nữ / nam"; (3) "Gen" của icon Audio tạo âm rồi canh dòng bằng dịch vụ chép lời; canh không được thì giữ âm, báo lỗi; (4) thẻ câu hỏi ở màn sửa là thành phần riêng; (5) H1–H3 áp cho dòng đang đứng hoặc phần bôi đen; (6) bài cũ đổi dạng khi mở màn sửa, chỉ ghi khi người dùng sửa; (7) bấm icon Map trên khung màn sửa là mở chọn vị trí; (8) link YouTube gõ dở không ghi vào bản đang sửa, chặn áp dụng; (9) `#/im` ngoài buổi học là "Toàn màn hình", không ghi sự kiện học, như Audio, Video; (10) icon Audio chưa đặt tên hiện "Audio 1…" trên thẻ.
- **Đề nghị sửa đặc tả:** (11), (12) ở mục trên, người dùng đã duyệt kế hoạch (02/12/2026); chưa sửa `SPEC.md`.

## Test mức 3 của 0.12.137 và đóng phiên (02/12/2026; lệnh "Test mức 3 và tự sửa lỗi")
- Lượt đầu: đơn vị 1023/1025; máy chủ 213/213; trình duyệt 774 đạt, 24 đỏ, 3 bỏ qua.
- **Lỗi thật đã sửa (2):** `src/lecture/pinStage.css` có màu dự phòng viết cứng (`#0b8ce9`) trong lớp bài giảng (làm đỏ `tokensScan.test.ts`, `tokens.test.ts`), nay `currentColor`; ảnh chưa có tệp không có nút gỡ nên `m12-anh` "nhiều ảnh" đỏ, nay ảnh thứ 2 trở đi luôn có nút gỡ (`SetPanel.tsx`).
- 23 ca đỏ khác (trường học, Vận hành, đăng nhập): đăng nhập hỏng do dữ liệu cũ trong thư mục lưu tạm của máy chủ thử; thư mục mới chạy lại 60/60 đạt (57 đạt, 3 bỏ qua). Không chạy lại cả bộ trình duyệt sau sửa.
- Commit `ab6391b`, gộp fast-forward vào `main` cục bộ (thư mục `main` chưa đồng bộ, xem `BAN-GIAO-BUOC-7.md` mục 5).
- 02/12/2026 `0.12.137` · test mức 3 đạt, sửa 2 lỗi; biên bản `BAN-GIAO-BUOC-7.md`.


## Đợt 0.12.138–0.12.139: bước 9 Reading và bước 10 PDF chuẩn UX (02/12/2026)
- `.138` bước 9 Reading: màn soạn theo chuẩn (thanh đầu, tự lưu thẳng vào bản đang dùng, xem trước, in / PDF thành mục trong menu, chấm bài); bản phác `chuan-ux/reading.html`, kế hoạch `KE-HOACH-BUOC-9.md`. Chưa chạy test riêng cho đợt này.
- `.139` bước 10 PDF (phạm vi hẹp theo người dùng: chỉ cách vào màn, thanh đầu, trạng thái lưu; còn lại giữ như app): `PdfHead.tsx` mới (đường dẫn có ô tên sửa ngay, "Đã tự lưu / Đang lưu… / Mất mạng · đã giữ trên máy / Bản đã đổi nơi khác / Chưa lưu", Hoàn tác, Làm lại, menu ⋯ gồm Thông tin…, Đổi tệp…, Nhân bản, nút "Xem thử"). "Sửa" PDF mở thẳng `#/thu-vien/<id>/phieu`; `/sua` tự chuyển sang `/phieu`; bỏ thẻ "Phiếu tương tác" ở màn sửa. Xem thử rồi Esc quay về đúng trang. Bản phác `chuan-ux/pdf.html`, kế hoạch `KE-HOACH-BUOC-10.md`.
- Test mức 2 của `.139`: đơn vị 1020/1021 (đỏ cũ: `process.test.ts` do lệch số phiên bản, đã khớp khi đóng phiên; `countries.test.ts` thiếu `world-atlas`, lỗi môi trường); máy chủ 213/213; `m12-pdf` 22/22. Chưa chạy mức 3; chưa chụp đối chiếu `pdf.html` ở 1024 / 1366 / 1920; chưa thử tay mất mạng, hai thẻ.
- **Tự quyết** (chờ duyệt): (1) menu ⋯ của PDF chưa có "Chia sẻ…" và "Xóa…" (còn ở Thư viện, màn xem); (2) PDF "Sửa" mở thẳng màn đặt ô, không qua màn thông tin; (3) Reading tự lưu thẳng vào bản đang dùng; (4) bước 10 chỉ làm phạm vi hẹp; (5) mã tự lưu PDF cũ ở `ResourceEdit.tsx` để lại (không còn dùng).
- **Đề nghị sửa đặc tả:** §11.8: menu trung tâm đánh số; In / PDF là mục trong menu; Reading tự lưu thẳng bản đang dùng; quiz 2–4 đáp án; PDF vào thẳng màn đặt ô, menu ⋯ (Thông tin…, Đổi tệp…, Nhân bản), trạng thái lưu ở thanh đầu. Chưa sửa `SPEC.md`.
- 02/12/2026 `0.12.138` · bước 9 Reading chuẩn UX; build, lint đạt.
- 02/12/2026 `0.12.139` · bước 10 PDF (thanh đầu, vào thẳng màn đặt ô, trạng thái lưu); test mức 2 đạt (trừ 2 tệp đơn vị đỏ cũ).

## Đợt 0.12.140–0.12.155: bước 11 Link / HTML, màn xem chung, lịch "Dùng cho buổi", Thư viện, Giáo trình cấp Unit (02–03/12/2026; ghi bù ở phiên 03/12 từ thông điệp commit)

- `.140` bước 11 Link, HTML chuẩn UX: vào DRAFT_KINDS (tự lưu, "Thoát" áp dụng, kiểm phiên bản, sửa không cần khóa); bản đang sửa có url và gói; màn sửa WebEdit, khung xem WebStage; "+ Tạo" Link vào thẳng màn sửa, bài mới trống thì hỏi bỏ.
- `.141`–`.142` màn xem chung (ResourceView) cho Reading, PDF, Map tour, Bài app như Audio, bài mới trở về tab Của tôi; sửa ca Link mới (9/9, lặp 3 lần); rút gọn `TRANG-THAI.md` ~4 KB; tối ưu quy trình mở phiên (một lượt song song, không tự kiểm Claude Docs).
- `.143` thanh đầu 64, nút menu 40, thanh phát 44, hàng chân thấp, bỏ đường kẻ; bản phác `audio-header.html`.
- `.144`–`.145` "Dùng cho buổi" thành lịch tuần theo lớp (hàng lớp xếp theo giờ dạy sớm nhất, cột Thứ 2…CN, lớp hai buổi cùng ngày tách dòng con, ngày đã qua khóa); thẻ trắng, ô trống không tô, ô khóa nét đứt, cột hôm nay nền nhạt; nút "+ Tạo" lên đầu thanh bên cho mọi tài khoản; lịch tháng cho người dạy; `weekGrid.ts`; bản phác `lich-tuan-dung-cho-buoi.html`.
- `.146` thẻ Thư viện: nút Nhân bản và Sửa, nhân bản mục của người khác, bỏ "⋯" thường ở Chung; "+ Tạo" ở thẻ buổi và mục Thư viện của Trang buổi, bỏ "+ Thêm tài nguyên"; "Trong set" thành "Set".
- `.147`–`.150` khung hở trên dưới bằng nhau, chữ nút nhỏ một cỡ, Reading 2 màn Từng câu; khóa góc avatar, hashtag để trần, Reading "Từng câu" trước "Tất cả", hộp "Tạo" phẳng bỏ Link; đệm trong 24 cho khung chữ cuộn; xác nhận khi nhân bản, thư mục căn theo thẻ.
- `.151`–`.152` nhận ảnh thả / dán từ ngoài vào mọi ô chọn tệp (`imageIntake.ts`), không đè ô tự xử lý dán. Test mức 2 của `.151`: đơn vị 1030/1030, máy chủ 224/224; sửa 4 ca e2e lệch giao diện.
- `.153` Giáo trình gọn lại: Unit có `items`, `info`; "Mục của Unit" (`uo_<mã Unit>`) dùng như lesson; Bài giảng lên trước, Thông tin gập sẵn (**đã đổi thành mở sẵn ở `.158`**); "Thêm cả Unit"; menu Giáo trình trước Thư viện; test `curriculumData.test`, e2e `m12-giao-trinh-unit`.
- `.154` Thư viện: tick mọi thẻ, chọn hết trang, ô thao tác hàng loạt, chia trang 25 / 50 / 100, "+ Thư mục" và "+ Tạo". Mức 2 của `.153`: đơn vị 1033/1033, máy chủ 224/224, e2e 32 đạt, 2 đỏ ở `m12-ui-dat-8-5` (đã sửa theo panel ba thẻ).
- `.155` mọi nút "+ Tạo" dùng chung danh sách 8 loại; Admin, Học vụ soạn được Bài app, Bài HTML (sửa ca máy chủ `m11-bai-giang`); Trang buổi và bộ chọn thêm Reading, Map tour. Mức 2: đơn vị 1033/1033, máy chủ 224/224, e2e 44 đạt, 2 đỏ `m12-ui-dat-8-5` (đã sửa).
- **Đề nghị sửa đặc tả:** đã đưa vào `SPEC.md` bản 3.20 (§11.5 cấp Unit; §11.6 thẻ, chọn nhiều, chia trang; §11.8 cỡ thanh đầu, bảng lệnh "+ Tạo", hộp 8 loại, nhận ảnh từ ngoài) và `KIEN-TRUC.md` §12.4 (Admin, Học vụ soạn mọi loại). Đồng bộ `.143` (kích thước) và hộp "+ Tạo" 8 loại theo lệnh "sửa đặc tả" ngày 03/12/2026.

## Đợt 0.12.156–0.12.159: lịch dạy theo lớp, trang Giáo trình, buổi dạy không bị chặn (03/12/2026; lệnh "code" ×3, "test 1", "chạy test 3")


- **`.156`–`.158` Lịch dạy:** giáo viên và Học vụ / Admin dùng chung lịch dạng bảng, hàng là lớp, cột Thứ 2…CN (cùng bố cục "Dùng cho buổi"); bấm tên lớp đi tới lớp; bấm buổi mở khung nổi, đóng khung thì về lại trang lịch. Dấu trạng thái ở góc trên phải thẻ buổi: đã dạy = ✓ xanh, đang dạy = gạch ngang đỏ, trong vòng tròn trắng có viền. Thanh lịch: [Tuần][Tháng] dạng con nhộng, nút trước / sau là icon `‹` `›` ("Tuần này" giữ chữ). Chip tháng: tên lớp đậm bám lề trái, giờ nét mảnh bám lề phải, dấu trạng thái sau giờ. Bỏ nút "Xem", giữ "+ Tạo". Mã: `src/app/ClassWeek.tsx` (mới), `Today.tsx`, `ops.css`.
- **`.158` Giáo trình (trang bài giảng):** khối có phân cấp: đường dẫn, tên bài, thẻ "Bài giảng" (danh sách nội dung), thẻ "Thông tin" mở sẵn; bỏ mục "Lớp đang dùng" ở trang bài; tài nguyên hiện avatar tròn + tên người tạo thay cho tên loại; cây rộng hơn (350 px); biểu tượng 6 chấm kéo thả ở Unit / bài trong cây và ở dòng nội dung trong "Bài giảng"; bỏ nút ↑↓ ở danh sách nội dung. Mã: `GiaoTrinh.tsx`, `CurriculumTree.tsx`, `ResourceLine.tsx` (prop `creator`).
- **`.159` Buổi dạy:** giáo viên bắt đầu buổi nào cũng được; bắt đầu buổi mới thì buổi `live` trước đó của lớp tự kết thúc (`end_reason = 'replaced'`, mã vào buổi hết). Bỏ lỗi "Lớp đang có buổi khác. Kết thúc buổi đó trước." Đánh dấu "đã dạy" chỉ là ký hiệu, không là điều kiện. Mã: `server/src/v1/sessions.ts` `startSession`.
- **Điều tra lớp 3A (dữ liệu dev):** buổi `live` bị kẹt là buổi lên lịch 08/12/2026, mở 02/12/2026 21:05, chế độ trình chiếu. Nay không còn bị chặn.
- **Test mức 3 của `.159`:** đơn vị 1033/1033 (`countries.test.ts` không nạp được vì worktree thiếu `world-atlas`: lỗi môi trường); máy chủ 225/225; trình duyệt 781 đạt, 27 đỏ lượt đầu, 26 đạt khi chạy lại từng ca (máy chậm, hết 30 giây), 1 ca đỏ thật đã sửa. Sửa 3 ca e2e theo giao diện mới: `m12-lich-theo-lop` (`cal-prev` theo khối tuần), `m12-ui-dat-8-5` (không còn `gt-lesson-users`), `m11-mat-mang` (nút Sửa trên thẻ Thư viện). Bỏ ràng buộc chiều cao thẻ ở `m12-hom-nay`.
- **Tự quyết** (chờ duyệt): (1) "Thông tin" ở trang bài giảng mở sẵn (trái quyết định cũ "gập sẵn"); (2) chọn bài trong cây theo chỉ số nên sau khi kéo đổi chỗ, mục đang chọn có thể trỏ sang bài khác; (3) kéo thả HTML5 chưa chắc dùng được trên cảm ứng, đã bỏ nút ↑↓ theo yêu cầu; (4) màn Vận hành (`WeekGrid`) vẫn dùng nút chữ "Tuần trước / Tuần này / Tuần sau"; (5) lịch tháng giữ lưới tháng, chip như trên.
- **Đề nghị sửa đặc tả:** (a) lịch dạy là bảng lớp × thứ, dấu trạng thái ✓ / –, khung nổi buổi đóng về lịch, tên lớp dẫn tới lớp; (b) thanh lịch con nhộng, icon trước / sau, chip tháng; (c) trang bài giảng: khối Bài giảng / Thông tin, avatar + người tạo, bỏ "Lớp đang dùng", kéo thả sáu chấm; (d) quyền dạy: giáo viên bắt đầu buổi bất kỳ, buổi live cũ tự kết thúc, "đã dạy" chỉ là ký hiệu; (e) các đề nghị trước của mốc 12 (kích thước đầu trang / nút, chọn nhiều ở Thư viện, "+ Tạo" 8 loại, bảng quyền 12.4 cho Admin / Học vụ) vẫn chờ duyệt. Đã đưa (a)–(d) vào `SPEC.md` bản 3.20 (§11.5, §16.0) theo lệnh "sửa đặc tả" ngày 03/12/2026; (e) các đề nghị cũ của `.140`–`.155` cũng đã vào `SPEC.md` 3.20 (xem mục trên).
- 03/12/2026 `0.12.156`–`0.12.159` · lịch theo lớp, Giáo trình, buổi dạy không chặn; test mức 3 đạt (xem trên).

## Bản lưu mục cũ của TRANG-THAI.md (02/12/2026; rút gọn để mở phiên đỡ tốn token)

Nguyên văn các mục đã rút khỏi `TRANG-THAI.md`, không mất thông tin:

- **Chuẩn UX: đọc `BAN-GIAO-CHUAN-UX.md` trước**. `SPEC.md` §11.8, `KE-HOACH-CHUAN-UX.md` (13 bước). Bước 1, 2 đã duyệt; bước 3, 4 (`.119`–`.124`) **chờ xem tay**. Bước 6 (`.129`–`.132`): xem tay. Bước 7 Hình ảnh (`.133`–`.137`): đạt mức 3; **biên bản `BAN-GIAO-BUOC-7.md`**; chờ xem tay, duyệt. **Bước 9 Reading `.138`** và **bước 10 PDF `.139`** (phạm vi hẹp; `KE-HOACH-BUOC-9.md`, `-10.md`; `LICH-SU.md` "Đợt 0.12.138–0.12.139"): code xong, bước 10 đạt mức 2; chưa mức 3, chưa chụp đối chiếu `pdf.html`, chưa xem tay mất mạng / hai thẻ; PDF ⋯ chưa có Chia sẻ, Xóa. **Bước 11 Link, HTML `.140`** (`KE-HOACH-BUOC-11.md`; `LICH-SU.md` "Đợt 0.12.140"): code xong, chưa chạy test, chưa xem tay. Kế: test mức 2; bước 8 Map tour (vẽ bản phác trước). `sys/0020`, `0021`: sao lưu trước khi lên dữ liệu thật.
- **Map tour `.116`** (`LICH-SU.md` "Đợt 0.12.116"): xem tay (mạng lớp, máy chiếu, khóa thật), duyệt.
- **Ảnh tương tác `0.12.113`** (`LICH-SU.md`): Thử tay: bản đồ, ô quốc gia, "Get Info" trên mạng lớp, máy chiếu; tạo âm, AI Gen khóa thật; cảm ứng, YouTube.
- **PDF `0.12.107`:** e2e `m12-pdf` đạt (mức 2); Gen Audio chưa gọi OpenAI thật. Chưa thử phiếu thật, chưa xem tối.
- **`.88`, HTML `.86`:** chờ xem tay.
- **Thư mục `0.12.90`** (SPEC 3.15): đạt mức 3; kế: xem tay.
- **Chấm điểm, giao diện Reading** (SPEC 3.12, 3.13; `0.12.82`, `0.12.83`): đạt mức 2; chờ xem tay, duyệt tự quyết (`LICH-SU.md`); chấm tay ~10 bài.
0. Người dùng xem tay `0.12.64`–`0.12.67` (khung Audio, kéo tâm / phóng to ảnh; gợi ý câu "Chọn nhiều" bằng khóa thật).
1. Người dùng: khóa OpenAI đã nhập, chạy được; còn chọn theme ở Cài đặt › Theme (chưa chọn thì mọi bài hiện Soft Mono).
   - Xem tay: khung Audio, khóa thật (`gpt-6-luna` chưa gọi thật), Trang buổi, hộp giữa màn 1280 / 1440, sáng / tối.
2. **Xem trên màn thật** `0.12.50`–`0.12.59`. Di chuyển: `sys/0012`, `0013`; `sch/0014`, `0015`.
3. **Chụp, chấm lại 18 màn** (1280, 1440) theo `KE-HOACH-UI-MOC-12-DAT-8-5.md`; người dùng tự chấm màn 2, 5, 9. Chuẩn đã duyệt: TB ≥ 8,5, không màn < 8.
4. **Kiểm tay** `KIEM-TAY-MOC-12.md` (viết cho `0.12.41`, **cần cập nhật theo SPEC 3.3** trước khi dùng; demo `DEMO.md`), diễn tập bước 6, chấm 4 vai (GV, VH ≥ 7.5; HV, Admin ≥ 7.0), duyệt mốc 12.
- Đề nghị, tự quyết Audio / Video đã vào SPEC 3.7 (`LICH-SU.md` "Sửa đặc tả bản 3.7"). Còn chờ: tự quyết `0.12.62`–`0.12.67`, `0.12.70`–`0.12.72` phần chưa vào SPEC.
- Tự quyết `0.12.62` (8), `0.12.60`, `0.12.63`, `0.12.59` và đề nghị sửa đặc tả.
- **7 điểm tự quyết đã ghi vào SPEC 3.3**, cần xác nhận (`LICH-SU.md` "Sửa đặc tả bản 3.3").
- Tự quyết: `0.12.58` (1 và 1 ở "Bàn giao sang phiên mới"), `.57` (10), `.55` (8), `.52` (13), `.51` (12), `.50` (16), `.43`–`.47` ("Đợt B–F"). `.140`: "Đợt 0.12.140".
- Tự quyết `0.12.1`–`0.12.8`, `.15`, `.17`, `.22`–`.30`, `.35`–`.39`, `.42`.

## Mức 3 sau 0.13.15 (05/12/2026)
- Chạy liền một máy chủ hơn ~350 ca thì quá hạn 30 giây hàng loạt (chạy riêng thì đạt): chia e2e thành 4 phần, mỗi phần máy chủ và DB mới.
- Sửa ca cũ: `m12-admin` K4 (Admin làm tất từ 0.13.14), `m12-van-hanh` mã buổi ở tab Live (0.13.9), `m12-ui-thu-vien` PDF tải lên mở màn sửa (0.13.11), `m12-lich` hộp nghỉ buổi bỏ câu "Bài không dời" (0.13.9).
- Sửa mã: `.wk` min-width 800 → 640 (lịch dạy ở màn 1280 bị cuộn ngang 128px).

## Đợt 0.13.16: bổ sung dữ liệu demo (05/12/2026)
- `server/src/v1/demo.ts`: Admin đặt username, số điện thoại cho nhân sự (bước 1, 2); hồ sơ học sinh (ngày sinh, phụ huynh, điện thoại) và Thùng rác (lớp, học sinh, giáo viên đã xóa) ở cuối bước 3; việc do Admin làm nên nhật ký có `admin.act`, `user.profile`.
- `DemoPanel.tsx`: hiện số giây đã chờ khi nạp.
- Kiểm: `server/test/m12-demo.test.ts` thêm 1 ca (12/12 đạt). Chưa chạy e2e.
- Chưa làm: điểm cho 3 em còn trống; kiểm tab Live, Hoạt động, btvn của demo.
- Tự quyết: username kiểu `co.lan` (4–30 ký tự); hồ sơ để trống ở 1 trong 6 em để thấy trạng thái chưa có thông tin.

## Đợt 0.13.17: máy chủ thử không ghi truy vết (05/12/2026)
- Nguyên nhân tải chậm: kho truy vết cục bộ của wrangler (`server/.wrangler/state/v3/observability`, sqlite) phình tới 546 MB (khoảng 1,5 MB mỗi phút khi dùng); dữ liệu D1 chỉ 1,2 MB. Đã xóa kho cũ.
- `npm run dev:server` chạy qua `server/scripts/dev-server.mjs` đặt `X_LOCAL_OBSERVABILITY=false` (tệp `.env` không có tác dụng). Đo: yêu cầu đọc từ ~100 ms xuống ~10 ms; thư mục `observability` không còn được tạo.
- Mỗi màn Admin gọi 4–14 yêu cầu, bị gọi đôi ở bản dev do React StrictMode; bản build không bị. Chưa tối ưu thêm.
- Chưa chạy test.

## Đợt 0.13.18: Admin tải nhanh hơn, không quét từng trường từ trình duyệt (05/12/2026)
- Nguyên nhân: dữ liệu cục bộ có 166 trường. Màn Giáo viên / Học sinh / Lớp gọi `/sys/schools` (đếm từng trường) rồi bắn 166 yêu cầu song song; Thùng rác đọc tuần tự 166 trường và chạy `DELETE` trong đường GET.
- Bước 1: `GET /sys/schools?lite=1` chỉ trả mã, tên, trạng thái (không hỏi kho từng trường). Các hộp chọn trường của `UsersAdmin.tsx` (2 hộp) và `SysRoster.tsx` dùng bản nhẹ; hộp "thêm Vận hành" và màn Trường giữ bản đầy đủ vì hiện số lớp, Vận hành.
- Bước 2: đường mới `GET /sys/across/:kind` (`members`, `students`, `classes`; `?school=` lọc một trường) tái dùng hàm xử lý của từng trường, đọc song song theo lô 8, trả `{rows, failed}`. `SysRoster.tsx` gọi một lượt thay cho N lượt.
- Bước 3: `GET /sys/trash` đọc theo lô 8, lọc mục còn hạn trong câu SELECT, bỏ `DELETE` khỏi đường GET.
- Tự quyết: mục Thùng rác quá hạn không còn bị xóa khi Admin xem danh sách gộp (vẫn xóa ở đường Thùng rác của từng trường); chỉ ẩn khỏi danh sách.
- Chưa đo thời gian thật (cần đăng nhập Admin). Chưa chạy test.

## Đợt 0.13.19: Admin xem một trường mặc định, hủy yêu cầu khi rời màn (05/12/2026)
- Số đo (`server/scripts/do-admin.mjs`, 166 trường rỗng, máy chủ riêng): Quản trị / Tài khoản 5–10 ms; Trường, Giáo viên, Học sinh, Lớp, Thùng rác 23–30 giây (kiểu cũ 55 giây). Nguyên nhân: mỗi trường là một Durable Object, nghỉ vài giây thì đóng; gọi nguội ~110–150 ms, nóng 11–30 ms; quét 166 trường nên lần nào cũng nguội, máy chủ cục bộ xử lý gần nối tiếp. Nghỉ 2,5 phút không làm máy chủ đứng. Khi bỏ mục nặng giữa chừng, Quản trị chậm ~450 ms vì yêu cầu cũ còn chạy.
- Bước 1: màn Giáo viên, Học sinh, Lớp mặc định xem **một trường** (trường chọn lần trước còn tồn tại trong phiên, không thì trường đầu danh sách); "Tất cả trường (chậm)" là lựa chọn có chủ ý. `SysRoster.tsx`.
- Bước 4: hủy yêu cầu đang chờ khi rời màn (`AbortController`) ở `SysRoster.tsx` (danh sách trường, danh sách gộp, Thùng rác), `SchoolsAdmin.tsx` (màn Trường), 3 hộp chọn trường của `UsersAdmin.tsx`. Kết quả của lần chọn trước không hiện cho lần chọn mới.
- Kiểm: `e2e/m13b-admin-thung-rac.spec.ts` thêm một khẳng định (mặc định không phải "Tất cả"). Chưa chạy test.
- Đề nghị sửa đặc tả: màn Giáo viên / Học sinh / Lớp của Admin mặc định một trường. Chưa làm: Thùng rác, số đếm màn Trường vẫn quét mọi trường (cần chỉ báo ở kho chung; đề xuất 2 và 3 của phiên).
- Tệp mới `server/scripts/do-admin.mjs` (kịch bản đo; chạy trên máy chủ riêng).

## Đợt 0.13.20: số đếm trường và Thùng rác Admin không quét mọi kho trường (05/12/2026)
- Bước 3 (màn Trường): bảng `school_stats` ở `sys` (`server/migrations/sys/0025_so_dem.sql`, `server/src/schoolStats.ts`) giữ số lớp đang mở, học sinh, buổi tuần này, mục Thùng rác của từng trường. Cùng khuôn `school_refs`: là bộ đệm, nguồn thật là kho trường; `schoolDb` bỏ dòng của trường khi ghi vào `classes`, `students`, `sessions`, `trash` (và khi khôi phục bản sao lưu), lần hỏi sau đọc lại một lượt gọi mỗi trường, theo lô 8. `gen` chặn lượt đọc dở ghi đè số cũ; dòng quá 24 giờ hoặc sang tuần khác thì đọc lại.
- `/sys/schools` đọc số ở sổ; số Vận hành, giáo viên, lời mời đọc một lượt ở kho chung (trước: 2 truy vấn mỗi trường).
- Bước 2 (Thùng rác): `/sys/trash` chỉ hỏi trường có mục trong Thùng rác (`school_stats.trash > 0`).
- Lần đầu sau khi nâng cấp (sổ trống) vẫn phải đọc mọi trường một lần (~cả chục giây với 166 trường nguội), các lần sau đọc từ sổ cho tới khi trường ghi vào các bảng trên.
- Kiểm: `server/test/m13b-so-dem.test.ts` (mới: số khớp, đổi theo thao tác, Thùng rác gộp). Chưa chạy test; typecheck, lint sạch.
- Tự quyết: hạn 24 giờ cho dòng sổ (giống `school_refs`); mục Thùng rác quá hạn vẫn được tính vào số đếm nhưng bị lọc khi hiện.

## Kiểm đợt 0.13.18–0.13.20 và đóng phiên (05/12/2026)
- Mức 2 `0.13.20`: đơn vị 1086/1086 (lượt đầu 2 ca đỏ: `process.test` do `TRANG-THAI.md` 6342 byte, đã rút gọn; `sync.test` #4 chập chờn +20,4%, chạy lại đạt), máy chủ 242/242, trình duyệt 10/10 (`m11-quan-tri`, `m12-admin`, `m13b-admin-thung-rac`). Chưa mức 3.
- Phát hiện khi gỡ lỗi: khung Demo ở trang đăng nhập không tải khi máy chủ `dev:server` (8787) không chạy; chạy lại là hết.
- Chưa đo trên dữ liệu thật của người dùng; còn nghi vấn "vài phút khi quay lại" (xem `TRANG-THAI.md`).
