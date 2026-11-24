# Kế hoạch dựng app theo mốc

Làm **lần lượt từng mốc**. Mỗi mốc phải **chạy được** và **qua kiểm tự động** (tiêu chí bên dưới) trước khi sang mốc sau. Sau mỗi mốc, dừng và chờ chủ sản phẩm duyệt. Mục tham chiếu (§) là mục của `SPEC.md`.

Nguyên tắc cho mọi mốc:
- Mọi thay đổi dữ liệu đi qua một hàm chỉnh sửa trung tâm (§1.4); hoàn tác / làm lại hoạt động từ mốc 1.
- UI của app theo hệ thiết kế riêng (§9), không dùng token theme bài giảng.
- Có bộ kiểm tự động chạy trình duyệt thật (ví dụ Playwright) cho từng tiêu chí; dữ liệu kiểm thử là `vi-du/course-mau.json` và các course dựng trong test.
- Mỗi mốc viết ngắn gọn vào `docs/NHAT-KY.md`: đã làm gì, chưa làm gì, chỗ tự quyết.

---

## Mốc 0 · Khởi tạo
**Làm:** repo React + TypeScript; công cụ build và kiểm; CI chạy kiểm; cấu trúc thư mục; bộ token UI (§9.3) sáng / tối; khung ứng dụng rỗng (thanh trên, thanh bên, màn thao tác, Panel) đúng bố cục `WIREFRAME.md` §1.
**Nghiệm thu:** build sạch; kiểm tự động chạy được; khung hiện đúng ở 1280 × 720 và 1920 × 1080; đổi sáng / tối được.

## Mốc 1 · Dữ liệu, lưu trữ, hoàn tác
**Làm:** kiểu dữ liệu theo `schema/course.schema.json`; kiểm hợp lệ khi nạp; hàm chỉnh sửa trung tâm; hoàn tác / làm lại (≥ 100 bước, gộp thao tác liên tiếp 1,5 s); lưu IndexedDB qua giao diện thay được (§11.1); danh sách course (tạo, mở, nhân bản, đổi tên, xóa có hỏi); xuất / nhập course JSON (§11.2).
**Nghiệm thu:** nạp `course-mau.json` hợp lệ; sửa → hoàn tác → làm lại đúng; tải lại trang giữ nguyên dữ liệu; xuất rồi nhập lại giống hệt (so sâu); nhập tệp sai cấu trúc thì báo lỗi và không làm hỏng course đang mở.

## Mốc 2 · Thanh bên và màn thao tác cơ bản
**Làm:** thanh bên Scene / Slide / Layer (§8.2: thu gọn, đổi tên tại chỗ, kéo đổi thứ tự, mắt, khóa); thêm / xóa / nhân đôi scene, slide, layer (xóa luôn hỏi, §8.8); Trash; màn thao tác (§8.4): chọn, kéo, đổi cỡ, xoay, bắt dính, chọn nhiều, khung chọn; phím tắt (§8.6); các đối tượng cơ bản **Text, Hình, Nút, Line, Nền, Hotspot, Icon** (§3) với Panel của từng loại (§8.5). **Thanh công cụ** (§8.3) với đủ các nhóm nút; nút thuộc mốc sau thì hiện nhưng khóa; nút căn, chia đều (từ 3 đối tượng), thứ tự; đối tượng **Audio, Video** và nút Media (phần phát media ở mốc 5). *(Bổ sung 12/11/2026, người dùng duyệt.)*
**Nghiệm thu:** tạo một slide có đủ 7 loại đối tượng; kéo, đổi cỡ, xoay, bắt dính đúng; Ctrl C / X / V / D / G / A, Delete, mũi tên chạy đúng; xóa hỏi đúng quy tắc §8.8, "Không nhắc lại" hoạt động; Trash khôi phục đúng.

## Mốc 3 · Block (dàn trang)
**Làm:** đối tượng Block (§2.9): flex / lưới, hướng, xuống dòng, khoảng, lề, căn; cỡ con cố định / lấp đầy / vừa nội dung; "Tự do trong Block"; lồng nhiều cấp; mẫu Block; kéo thả vào Block với vạch chỉ chỗ thả; tay nắm khoảng cách và lề; Alt khi thả; Ctrl Alt G gói vào Block; báo tràn; Panel Block và "Trong Block".
**Nghiệm thu:** dựng "3 hàng, mỗi hàng ảnh + nội dung" bằng Block lồng; nhân đôi hàng, đổi thứ tự hàng, thêm hàng → các hàng tự giãn; đối tượng "tự do" giữ đúng vị trí khi Block đổi cỡ; đổi tỉ lệ khung course thì Block dàn lại; lồng quá 6 cấp có cảnh báo.

## Mốc 4 · Theme
**Làm:** theme theo §7: nạp `theme-mac-dinh.json`; mọi đối tượng lấy giá trị mặc định từ token; trạng thái "theo theme / chỉnh riêng" hiện trên Panel, "về theme" từng ô và cả đối tượng; đổi theme của course; nhập / xuất theme có kiểm hợp lệ (§7.4); cảnh báo chữ nhỏ; hiệu ứng tôn trọng `prefers-reduced-motion`.
**Nghiệm thu:** tạo thêm một theme thứ hai (màu và font khác hẳn); đổi theme → mọi đối tượng đổi giao diện, đối tượng có ô chỉnh riêng giữ ô đó; UI của app không đổi một điểm ảnh; nhập theme thiếu khóa thì lấy mặc định và báo.

## Mốc 5 · Trigger, biến, trình dạy
**Làm:** Panel Trigger và Slide (§2.6, 2.7); trình dạy (§10): Xem trước, Dạy toàn màn hình; mọi sự kiện và hành động; điều kiện biến; layer phụ (hideOthers, blockBelow, ✕, pauseBase); layer Audio / Video / Gallery / Link; nút đóng quay về nơi mở (§2.3); `onRevisit`; chuyển slide, hiệu ứng chuyển; hiệu ứng bấm / vào / nhấn mạnh; trạng thái Normal / Click / Selected / Disabled; **báo trước media** (§10.2); một âm tại một thời điểm.
**Nghiệm thu:** course mẫu: bấm Start mở layer Bài học; mọi cặp sự kiện – hành động trong §2.6 có một kiểm; biến cộng lên rồi điều kiện `>=` chạy đúng; `reset` và `keep` đúng; đóng layer lồng nhiều cấp lùi từng cấp; đối tượng có âm / video luôn có biểu tượng báo trước.

## Mốc 6 · Content Card và Quiz Card
**Làm:** theo `CARD-QUIZ-CHI-TIET.md`: 5 dạng Content Card; 5 dạng Quiz Card với mọi kiểu câu; thư viện card (thanh công cụ, ảnh thu nhỏ vẽ theo theme); co đều, tràn, sửa tại chỗ, bấm một phần → Panel phần; Mẫu của tôi (§11.4); 5 loại Quiz đối tượng (§5.2); chấm, lượt thử, điểm, phản hồi, sự kiện `correct` / `wrong` / `complete`.
**Nghiệm thu:** mỗi dạng có một course test; mỗi kiểu câu có kiểm đúng / sai / hết lượt; đổi mẫu trong cùng dạng không mất nội dung; chấm điểm đúng theo bảng §3.4 của tài liệu card; điều khiển bằng bàn phím được; chữ phản hồi lấy từ token theme.

## Mốc 7 · Layer Bài học và Task (kiến trúc H)
**Làm:** theo `SPEC.md` §6 (bản 1.5): sổ đăng ký kiểu layer; Layer Bài học là kiểu layer đặc biệt, mỗi slide tối đa 1; Task là layer con (`parent`), thân là Block gốc khóa phủ khung bài học; menu trái (Lesson plan, Take note), menu phải (nút số Task), Focus, ✕; luật `slot` của runtime, hành động `openTask`, sự kiện `enterTask` / `leaveTask`; "Khi mở lại" của Task (mặc định Đặt lại); khung nổi trong Task giới hạn trong khung bài học (video, ảnh, Note, Script, layer phụ tự dựng); mẫu Task ghép từ card sẵn có và "Mẫu của tôi"; cây lồng trên thanh bên, nhân đôi / xóa / kéo đổi thứ tự Task; giữ ngữ cảnh Panel khi đổi Task; Take note theo tài khoản; `formatVersion` 4 và hàm chuyển 3 → 4. Task không đánh giá hoàn thành.
**Điều kiện bắt đầu:** mốc 6 đã xanh ở bản 0.6.27 (đơn vị 255/255, trình duyệt 337/337); đó là nền hồi quy cho mốc 7.
**Đợt (chi tiết ở `DE-XUAT-KE-HOACH-MOC-7.md`, đã duyệt 15/11/2026):** 7.1 nền dữ liệu (`0.7.1`); 7.2 runtime (`0.7.2`); 7.3 trình soạn (`0.7.3`, có thể tách 3a / 3b); 7.4 trình dạy (`0.7.4`); 7.5 Lesson plan và Take note (`0.7.5`); 7.6 hồi quy và nghiệm thu (`0.7.6`). Mỗi đợt một lệnh "code", code xong dừng chờ "chạy test". **Đợt 7.7 (thêm 16/11/2026, trước khi đóng mốc):** Panel của Content Card và Quiz Card theo cấp (`SPEC.md` §8.5.1, bản 1.8): Card › Phần; Quiz Card › Phần hoặc Quiz Card › Câu › Đáp án; mỗi cấp một Panel, breadcrumb và Esc lùi từng cấp (`0.7.9`, gộp 7.7a và 7.7b trong một lệnh "code").
**Nghiệm thu:** theo `vi-du/course-mau.json` bản 4 (2 bài học, mỗi bài 3 Task trở lên) và các kịch bản ở §13 mục 6, 6b, 7: chỉ Task đang chọn hiện; đổi Task không chồng; mở Task 3 từ layer nền khi bài học đóng; khung nổi trong khung bài học, đóng khi đổi Task, không tự mở lại; Đặt lại / Giữ nguyên đúng; xóa / nhân đôi Task và bài học đúng hậu quả, hoàn tác một bước; nhân đôi slide giữ `parent`; Take note không lẫn giữa tài khoản và không vào tệp xuất.

**Đóng mốc 7 (thêm 18/11/2026):**
- **Làm:** kiểm tay FreeQuiz `0.7.28` và Audio `0.7.29`; sửa hai kiểm chập chờn (`icon-note.spec.ts:43`, `dung-thu-1.spec.ts` B1-05); duyệt và áp các mục "Tự quyết" và "Đề nghị sửa đặc tả" đang chờ.
- **Hoàn thành khi:** bộ kiểm xanh hết 3 lần chạy liên tiếp; không còn mục chờ duyệt của mốc 7; chủ sản phẩm duyệt đóng mốc.
- **Đã duyệt đóng mốc 7 (18/11/2026):** các mục chờ của mốc 7 đã duyệt (xem `docs/nhat-ky/LICH-SU.md`, mục "Duyệt đóng mốc 7"). Đề nghị sửa đặc tả 0.7.23 và 0.7.24 đã duyệt, chưa áp `SPEC.md`.

---

## Nguyên tắc chung cho mốc 8–20 (bản 2.0 của đặc tả; mốc 12–20 xếp lại theo bản 3.0)
- Giữ quy trình hiện có: mỗi mốc chia đợt, mỗi đợt một lệnh "code", số phiên bản `0.<mốc>.<n>` (ví dụ `0.10.3`); có kiểm trình duyệt thật cho từng tiêu chí; mốc sau chỉ bắt đầu khi mốc trước được duyệt.
- **Hồi quy:** mọi mốc chạy lại toàn bộ bộ kiểm các mốc trước.
- **App vẫn chạy cục bộ** (không đăng nhập, IndexedDB) cho tới khi mốc 11 xong; giáo viên dùng thử không bị gián đoạn.
- **Trợ năng và hiệu năng** (mốc 9 cũ) rải vào từng mốc: thành phần mới phải dùng được bằng bàn phím, tương phản AA, có nhãn cho nút chỉ có icon; không làm chậm các chỉ tiêu hiệu năng đã đạt.
- **Dữ liệu cá nhân:** mỗi mốc có thu hoặc hiện dữ liệu học sinh / giáo viên phải ghi rõ: thu gì, ai xem được, lưu bao lâu.
- **Không dạy khi mất mạng (bản 3.0):** có mạng thì dạy, không có mạng thì thôi; không có tải trước buổi, không có chế độ ngoại tuyến cho giờ dạy. Mất kết nối ngắn thì máy học sinh giữ câu trả lời rồi gửi lại.
- **Luật "một chạm" trong giờ học:** trong buổi dạy, mỗi thao tác của giáo viên tối đa **2 lần bấm và 5 giây**, không gõ phím, không mở bảng cài đặt. Việc gì cần thiết lập (chia nhóm, chọn tài nguyên, cấu hình bảng điểm) làm **trước giờ** hoặc để hệ thống tự làm. Mỗi tính năng dùng trong giờ ghi rõ số bấm; kiểm tự động giữ con số này trong bộ hồi quy.

## Mốc 8 · Nền hệ thống (kiến trúc)
> **Kế hoạch chi tiết đã duyệt (18/11/2026):** `docs/DE-XUAT-KE-HOACH-MOC-8.md` bản 2 (phần A tài liệu + 5 đợt `0.8.1`–`0.8.5`, thước đo đạt / không đạt từng đợt). Đã chốt: D1 + R2 cho nhật ký thô; học sinh vào bằng mã lớp + PIN 4 số; bản thử chỉ chạy trên máy; khóa bài khi đang có người sửa.
**Mục tiêu:** chốt kiến trúc cho hệ thống nhiều trường, nhiều người dùng, có thời gian thực, và chứng minh nó chạy bằng một bản thử nhỏ. Mốc này **không** làm xong máy chủ; nó quyết các điều mà nếu để muộn thì mốc 9–10 phải làm lại.
**Làm:**
1. **Tài liệu kiến trúc** `docs/KIEN-TRUC.md`:
   - Hạ tầng Cloudflare: Pages (app), Workers (API), D1 hoặc Postgres qua Hyperdrive (dữ liệu quan hệ; chọn sau khi ước lượng dung lượng nhật ký sự kiện, D1 giới hạn dung lượng mỗi cơ sở dữ liệu), R2 (ảnh, âm, video, bản ghi lớp), Durable Objects (mỗi buổi dạy trực tiếp là một phòng).
   - Ba ứng dụng trên cùng mã nguồn: **trình soạn**, **màn dạy của giáo viên**, **màn học của học sinh**; dùng chung một **player** (phần chạy bài).
   - Môi trường: phát triển, thử, chạy thật; sao lưu và khôi phục.
2. **Mô hình dữ liệu máy chủ:** Trường › Khối › Lớp; Người dùng và vai trò (quản trị trường, người soạn, giáo viên, học sinh); Bài giảng (bản gốc, `rev`, trạng thái Nháp / Hoàn thành theo §11.3); Giáo trình; **Buổi dạy** (giáo viên, lớp, bài, `rev` lúc dạy, giờ bắt đầu / kết thúc, tài nguyên của buổi, nét vẽ, điểm); **Tài nguyên** (đi kèm bài / giáo viên tự thêm; tệp hoặc link; kho công ty); **Game** và **nội dung game theo bài** (khuôn nội dung của từng game; nội dung gắn id bài); Take note theo tài khoản; Đồng ý (ai đồng ý gì, khi nào); Nhật ký truy cập dữ liệu nhạy cảm.
3. **Chuẩn sự kiện học tập** `docs/SU-KIEN-HOC-TAP.md` (kiểu xAPI rút gọn): mỗi sự kiện gồm ai, vai trò, trường, lớp, buổi dạy, bài, `rev`, slide, layer / Task, đối tượng / câu, hành động, kết quả (đúng / sai, điểm, câu trả lời), số lần thử, thời gian làm, thời điểm theo đồng hồ máy chủ. Danh sách hành động: vào / rời slide, mở / đóng Task, trả lời, nộp, làm lại, mở đáp án, phát media, kết nối / mất kết nối. Nhật ký chỉ ghi thêm, không sửa, không xóa (trừ khi hết hạn lưu).
4. **Player phát sự kiện theo chuẩn** ngay trong app hiện tại (ghi vào bộ nhớ cục bộ), để mọi đối tượng làm ở mốc 9–10 đã phát đúng khuôn.
5. **Đồng bộ dữ liệu bài giảng:** thiết kế cách gửi chuỗi lệnh của hàm chỉnh sửa trung tâm (§1.4) lên máy chủ; xử lý khi hai người sửa cùng bài (mức tối thiểu: khóa bài khi đang có người sửa).
6. **Danh tính:** đăng nhập giáo viên / người soạn / quản trị; học sinh vào bằng mã lớp + chọn tên + PIN; phiên đăng nhập trên máy dùng chung.
7. **Bảo mật và dữ liệu cá nhân:** phân quyền theo vai trò và theo trường; mã hóa khi truyền và khi lưu; thời hạn lưu từng loại dữ liệu; nhật ký ai đã xem bản ghi; vị trí lưu dữ liệu (Cloudflare không cam kết lưu tại Việt Nam: trường cần làm hồ sơ chuyển dữ liệu ra nước ngoài theo pháp luật về bảo vệ dữ liệu cá nhân).
8. **Bản chạy thử:** một Worker + một phòng Durable Object: một giáo viên mở buổi, 3 học sinh vào bằng mã lớp, làm một câu FreeQuiz Chọn một, giáo viên thấy câu trả lời; sự kiện ghi vào cơ sở dữ liệu.
**Hoàn thành khi:**
- Chủ sản phẩm duyệt `KIEN-TRUC.md` và `SU-KIEN-HOC-TAP.md`.
- Bản chạy thử: 30 máy học sinh giả lập vào cùng buổi, câu trả lời tới màn giáo viên dưới 1 giây (đo trong kiểm tự động); mất kết nối 30 giây rồi nối lại không mất câu trả lời.
- Player hiện tại phát đủ các hành động của chuẩn sự kiện (kiểm đơn vị cho từng loại đối tượng tương tác: Quiz Card, Quiz đối tượng, FreeQuiz, Task).
- Ước tính chi phí hạ tầng cho một trường 40 lớp (lưu trữ, băng thông, số yêu cầu) được ghi trong `KIEN-TRUC.md`.

## Mốc 9 · Chuẩn hóa thao tác dựng bài
**Mục tiêu:** dựng bài nhanh nhất có thể, giao tác tối giản, trước khi đóng băng cấu trúc bằng thư viện mẫu.
**Làm:**
1. Chọn **10 thao tác dựng bài hay dùng nhất** (đề xuất: tạo slide từ mẫu, thêm Task, thêm Text có âm đọc, thêm Hình có âm, tạo Quiz Card, tạo FreeQuiz từ đối tượng đang chọn, gắn audio cho đối tượng, đổi bố cục Block, nhân đôi Task, đặt trigger mở layer). Chủ sản phẩm chốt danh sách.
2. **Đo hiện trạng** bằng kiểm tự động: số lần bấm, số lần gõ phím, số lần đổi Panel cho từng thao tác; bấm giờ người dùng thật (2–3 giáo viên).
3. **Rà từng đối tượng và Panel:** ô thừa, ô trùng giữa Panel và Quick Menu, giá trị mặc định chưa hợp lý, thao tác cần nhiều bước; Panel "Cơ bản ↔ Nâng cao" (đang để ngỏ).
4. Sửa theo kết quả rà; mỗi thay đổi hành vi ghi "Đề nghị sửa đặc tả".
5. Ổn định cấu trúc đối tượng (không đổi schema sau mốc này nếu không bắt buộc).
**Hoàn thành khi:** mỗi thao tác trong danh sách giảm ít nhất 30 % số lần bấm so với lần đo đầu, hoặc đạt chỉ tiêu chủ sản phẩm đặt; một giáo viên chưa dùng app dựng xong bài mẫu chuẩn (1 slide, 1 bài học, 3 Task, 1 FreeQuiz) trong thời gian chỉ tiêu (đề xuất 15 phút); kiểm đo số bước được giữ trong bộ hồi quy để không tăng lại.

## Mốc 10 · Thư viện mẫu và tài nguyên
**Mục tiêu:** lắp bài từ mẫu nhanh nhất; thay nội dung mà không phải sửa từng đối tượng.
**Làm:**
1. **Mẫu có tham số:** mẫu khai báo các **ô thay** (chữ, ảnh, âm, đáp án); chèn mẫu thì hiện bảng điền ô thay, điền xong là ra nội dung; mẫu theo theme của course.
2. **Loại mẫu:** Content Card, Quiz Card, đối tượng có khối nổi (Icon Note, Hình phóng to, Video xem nhanh…), FreeQuiz, Task, slide.
3. **Thư viện:** mẫu có sẵn của app; Mẫu của tôi (§11.4); tìm theo tên / loại / thẻ; xem trước bằng ảnh; kéo thả vào màn thao tác hoặc chèn bằng Ctrl K.
4. **Thư viện tài nguyên** (§11.6), **xuất / nhập Task và mẫu** (§11.2), **ô lệnh nhanh Ctrl K** (§8.9), liên kết hai chiều màn thao tác ↔ Panel (§12.2), sửa Task bằng code (§12.3) — chuyển từ mốc 8 cũ.
5. Mẫu lưu cục bộ ở mốc này; cấu trúc dữ liệu mẫu theo `KIEN-TRUC.md` để mốc 11 đưa lên máy chủ không đổi dạng.
6. **Chuẩn hóa chữ (đợt 14–19, bản `0.10.20`–`0.10.25`, SPEC §7.5):** thang chữ theo vai trò từ một cỡ gốc (32 / 40 / 48 / 56, mặc định 32); Text, Nút, card, Quiz, FreeQuiz theo vai trò hoặc khối chứa; mật độ tự suy ra, báo tràn; nút "Chuẩn hóa chữ". Chi tiết từng đợt: `KE-HOACH-CHUAN-HOA-CHU.md`.
**Hoàn thành khi:** có ít nhất 20 mẫu có sẵn phủ đủ các loại ở mục 2; chèn một mẫu Task rồi điền ô thay mất không quá 3 bước trước khi điền; xuất một Task rồi nhập vào bài khác đúng (id mới, tài nguyên đi kèm); xóa tài nguyên không dùng có hỏi; kiểm trình duyệt cho mỗi loại mẫu. Chuẩn hóa chữ: 7 điều kiểm ở SPEC §13 mục 0 đạt trên 40 mẫu Task, 40 lớp card, 4 cỡ màn.

## Mốc 11 · Máy chủ, trường, tài khoản
> **Kế hoạch chi tiết đã duyệt (22/11/2026):** `docs/DE-XUAT-KE-HOACH-MOC-11.md` bản 2 (9 đợt `0.11.1`–`0.11.9`, thước đo từng đợt) và `KIEN-TRUC.md` bản 2. Chạy được trên PC sau khi clone, không cần Cloudflare.
> **Bản 3.0 (23/11/2026):** mốc 11 **thu hẹp thành phần nền**: máy chủ, kho theo trường và cách ly, đăng nhập, đồng bộ bài và mất mạng, R2, sao lưu / khôi phục, nhập dữ liệu cũ, đồng ý. Phần **vai trò, quản trị trường, Kho bài và Giáo trình theo trường** làm lại theo mô hình mới ở **mốc 12**; kiểm tay mốc 11 chỉ phần nền. Việc đã code ở đợt 3 (quản trị trường) và đợt 7 (Kho bài, Giáo trình) giữ lại làm điểm xuất phát cho mốc 12.
**Mục tiêu:** đưa toàn bộ dữ liệu lên máy chủ; nhiều trường, nhiều người dùng, có phân quyền.
**Làm:**
1. Dựng Worker API, cơ sở dữ liệu, R2 theo `KIEN-TRUC.md`.
2. **Quản trị trường:** tạo khối, lớp; nhập danh sách giáo viên, học sinh từ Excel; in **thẻ đăng nhập** cho học sinh (mã lớp, tên, PIN, QR); gán giáo viên vào lớp.
3. **Đăng nhập:** giáo viên / người soạn / quản trị (email hoặc tài khoản trường); học sinh bằng mã lớp + chọn tên + PIN, hoặc quét QR bằng webcam.
4. **Bài giảng trên máy chủ:** lớp lưu trữ máy chủ thay IndexedDB (§11.1); tự lưu, báo trạng thái; Kho bài, Giáo trình (§11.3, §11.5) theo trường; bài của trường dùng chung cho mọi giáo viên được phép.
   - **Bài Storyline:** tải lên tệp zip → giải nén lưu trên R2 → tự tìm tệp khởi chạy (`story.html`, `index_lms.html` hoặc `index.html`; không thấy thì báo rõ); là một loại bài trong Kho bài / Giáo trình, chọn được khi đăng ký buổi.
5. **Take note** chuyển lên máy chủ theo tài khoản (§6.12 đã chừa lớp lưu thay được). Lesson plan chung giữ trong bài; giáo viên điều chỉnh trong Take note.
6. **Nhập dữ liệu cũ:** giáo viên đã dùng bản cục bộ đẩy course và Take note từ máy lên tài khoản.
7. **Đồng ý:** chỗ ghi nhận trường đã có đồng ý của giáo viên / phụ huynh cho từng loại dữ liệu (tương tác, ghi âm, ảnh); thiếu đồng ý thì tính năng tương ứng không bật được cho lớp / người đó.
**Hoàn thành khi:** người dùng trường A không thấy dữ liệu trường B (kiểm tự động theo từng vai trò); học sinh vào lớp bằng mã + PIN dưới 30 giây; sửa bài trên máy này, mở ở máy khác thấy ngay; mất mạng khi soạn thì giữ thay đổi và gửi khi có mạng lại; course cục bộ cũ đưa lên không mất dữ liệu; sao lưu và khôi phục thử thành công.

## Mốc 12 · Tổ chức và vận hành (mới ở bản 3.0)
> **Bản 3.1 (24/11/2026):** sau đánh giá giao diện bốn vai, mốc 12 thêm các đợt sửa **S0–S4** (`docs/DE-XUAT-SUA-UX-BON-VAI.md`): S1 kéo phần "Chuẩn bị buổi" (mốc 14 mục 1: thêm tài nguyên vào buổi, ghi chú chuẩn bị, bộ chọn bài) và "Một chạm vào dạy" (mốc 13 mục 8, phần nhẹ) lên trước mốc 13; mốc 13 còn thanh công cụ và khung trình chiếu; mốc 14 còn phần thời gian thực.
> **Kế hoạch chi tiết (chờ duyệt):** `docs/DE-XUAT-KE-HOACH-MOC-12.md` bản 1 (cổng bắt đầu C1–C5, 8 đợt `0.12.1`–`0.12.8`, thước đo từng đợt).
**Mục tiêu:** dựng nền tổ chức theo mô hình vận hành đã chốt: vai trò, thư viện chung, lớp, lộ trình, buổi theo kế hoạch, màn hình Hôm nay. Mốc 11 chỉ duyệt phần nền (máy chủ, đăng nhập, cách ly trường, đồng bộ, R2, sao lưu); phần vai trò và quản trị trường của mốc 11 được **làm lại ở mốc này**. Chi tiết: `SPEC.md` §11.3–11.6, §15, §16.0.
**Làm:**
1. **Vai trò mới:** Admin / Quản trường Học vụ / Quản trường Điều hành / Giáo viên / Học sinh (thay `school_admin`, `author`, `teacher`); một người giữ được hai vai Học vụ và Điều hành; một giáo viên một tài khoản dùng chung mọi trường; làm lại bảng quyền (`server/src/can.ts`, test quyền) và `KIEN-TRUC.md` mục 7.1.
2. **Thư viện chung** cho mọi trường (Học vụ quản) và luồng soạn → Trình duyệt → Học vụ Duyệt / Đề nghị sửa (Admin duyệt thay); bài bị đề nghị sửa lớp vẫn dùng; bản sửa được duyệt thì mọi lớp dùng bản mới nhất, báo cáo cũ giữ bản đã dùng.
3. **Ba tầng tài nguyên:** thư viện chung, "Của tôi", "Của lớp"; tài nguyên là tham chiếu (một tài nguyên ở nhiều lesson, nhiều giáo trình, không chép).
4. **Cây giáo trình** do Học vụ quản (giáo trình → unit → lesson); đánh dấu mốc giữa kỳ, cuối kỳ.
5. **Quản trị trường (Điều hành):** hồ sơ học sinh (cơ bản, liên hệ phụ huynh, các lớp), nhập danh sách giáo viên / học sinh / lịch lớp từ Excel, thẻ đăng nhập, lập lớp (1 giáo viên chủ nhiệm, một hoặc nhiều giáo trình), phân công dạy thay, đổi chủ nhiệm giữa khóa (giáo viên cũ mất quyền ngay), lớp kết thúc thì lưu trữ.
6. **Lộ trình nhiều nhánh và buổi theo kế hoạch:** mỗi giáo trình của lớp là một nhánh; Điều hành gán nhánh mặc định theo lịch; hệ thống tự khớp lesson kế tiếp cho từng buổi, buổi nghỉ thì bài sau tự dời; buổi có ba trạng thái chưa dạy → đang dạy → đã dạy.
7. **Học sinh vào buổi bằng mã hoặc QR của buổi;** PIN gắn với học sinh, dùng chung mọi lớp trong trường; chuyển lớp thì hồ sơ, ghi chú đi theo.
8. **Màn hình Hôm nay** (trang đầu của giáo viên) và **lịch tuần**: buổi hôm nay ở mọi trường, mọi lớp (kể cả dạy thay), việc tồn, lối vào lớp chủ nhiệm / "Của tôi" / thư viện chung.
9. **Khung dữ liệu:** thêm bảng cho thư viện chung, lộ trình, buổi theo kế hoạch, điểm danh, ghi chú, hồ sơ học sinh; hàm chuyển dữ liệu từ lớp / giáo trình / buổi hiện có (`KIEN-TRUC.md` mục 12).
**Hoàn thành khi:** năm vai trò đúng bảng quyền (kiểm tự động theo từng vai trò, gồm hai vai trong một người, dạy thay đóng quyền sau 3 ngày, đổi chủ nhiệm mất quyền ngay); người dùng trường A không thấy dữ liệu trường B (giữ từ mốc 11), trừ thư viện chung và giáo trình; lập lớp, lịch và 20 buổi tự sinh theo lộ trình hai nhánh đúng, buổi nghỉ thì bài sau dời đúng; bài đi hết luồng Trình duyệt → Duyệt vào thư viện chung và gắn vào giáo trình; màn hình Hôm nay hiện đúng buổi của giáo viên dạy hai trường và buổi dạy thay; dữ liệu mốc 11 đã có chuyển sang mô hình mới không mất.

## Mốc 13 · Khung trình chiếu và công cụ dạy (trước bản 3.0 là 12a)
> **Bản 3.0:** mốc này là nền của mọi bài (làm bằng app hay đưa từ ngoài vào) và chạy được cục bộ, chưa cần máy chủ. **Không có tải trước buổi, không dạy khi mất mạng** (có mạng thì dạy, không có mạng thì thôi). Chi tiết: `SPEC.md` §10.3.
**Mục tiêu:** một **khung trình chiếu chung** có thanh công cụ giảng bài nằm ngoài bài giảng, nối dữ liệu với bài và với lớp; mọi loại bài chạy qua cùng khung.
**Làm:**
1. **Thanh công cụ** (§10.3, hiện là KHUNG): lớp ngoài bài giảng, thuộc giao diện app (§1.2, không dùng token theme bài); cơ chế đăng ký công cụ; nhận sự kiện từ player; ẩn / hiện bằng 1 bấm, không che nội dung chính.
2. **Trình chiếu:** bút (màu, cỡ), bút dạ quang, tẩy / xóa hết, đèn soi, phóng to vùng, màn đen / trắng tạm.
3. **Nét vẽ** (tự quyết, xem mục D): lưu **theo buổi và theo slide / Task**, không vào dữ liệu course; chuyển slide thì ẩn, quay lại thì hiện lại; có "Xóa hết" của slide. Khi có ghi lớp học (mốc 19), nét vẽ xem lại được cùng dòng thời gian.
4. **Chiếu bài Storyline:** mở tệp khởi chạy trong khung của app, thanh công cụ nằm đè lên trên; mọi công cụ Trình chiếu dùng được. Ở mốc 13 (chạy cục bộ, chưa có máy chủ): chọn tệp zip trên máy → app giải nén trong trình duyệt → chiếu.
5. **Khung chung cho mọi bài (3 mức):** A. chuyển PDF / ảnh thành trang (mỗi trang một slide; chèn được slide hoạt động của app vào giữa; ghi tiến độ "đã dạy tới trang X"); B. nhúng tệp (video có mốc dừng chèn câu hỏi, audio, PDF tương tác, HTML); C. nhúng link (Google Slides, Canva, YouTube, trang web; trang chặn nhúng thì mở tab riêng kèm cảnh báo). Bài đưa từ ngoài là một mục trong thư viện như bài làm bằng app (cùng luồng duyệt, gắn vào lesson, ghi vào buổi).
6. **Bộ công cụ mở rộng:** bảng trắng, hẹn giờ, gọi tên ngẫu nhiên, chia nhóm, điểm đội và khen thưởng (gamification), âm thanh hiệu ứng; kết quả tự ghi vào dữ liệu buổi.
7. **Điện thoại làm điều khiển** (cần máy chủ, làm khi có mốc 11): lật trang, xem ghi chú bài, chấm có mặt, cộng điểm đội.
8. **Một chạm vào dạy:** từ màn hình Hôm nay (mốc 12) bấm "Bắt đầu buổi" thì mở bài theo lộ trình, hiện QR và bật thanh công cụ cùng lúc.
**Hoàn thành khi:** mỗi công cụ bật bằng 1 bấm (kiểm số bấm); vẽ không làm chậm bài (≥ 50 khung hình / giây trên slide 200 đối tượng); nét vẽ không lọt vào course hay tệp xuất; chuyển đi rồi quay lại slide thấy lại nét vẽ. Tải một tệp zip Storyline thật của chủ sản phẩm → giải nén → bài chạy đủ (hình, âm, video, chuyển slide) trong khung, thanh công cụ dùng được trên bài; zip thiếu tệp khởi chạy thì báo rõ.; mỗi mức nội dung ngoài (A, B, C) có ít nhất một bài thật chạy được trong khung với thanh công cụ; chuyển PDF 30 trang thành 30 slide dưới 30 giây; hẹn giờ, gọi tên ngẫu nhiên, chia nhóm, khen thưởng mỗi thao tác tối đa 2 bấm; điện thoại điều khiển lật trang dưới 1 giây.

## Mốc 14 · Lớp học trực tiếp (trước bản 3.0 là 12b)
> **Bản 3.0:** buổi đã tự sinh từ lịch và lộ trình (mốc 12), không đăng ký từng buổi; không có tải trước. Chi tiết: `SPEC.md` §16.0–§16.2.
**Mục tiêu:** khi lên lớp, học sinh làm bài trên máy mình, dữ liệu về ngay; giáo viên điều khiển bằng thanh công cụ (mốc 13). Mọi thao tác trong giờ theo luật "một chạm".
**Làm:**
1. **Chuẩn bị buổi (trước giờ):** buổi gần nhất hiện trước; hệ thống gợi ý bài theo lộ trình và mở sẵn tài nguyên của lesson; giáo viên **thêm tài nguyên** từ thư viện hoặc từ ngoài (tệp / link), viết ghi chú chuẩn bị, xem nhật ký các buổi gần nhất. Tài nguyên giáo viên tự thêm gắn với giáo viên + bài, hoặc với lớp ("Của lớp"). Chia nhóm làm ở bước này, không làm trong giờ.
2. **Vào lớp bằng QR:** giáo viên bấm "Bắt đầu" → màn chiếu hiện QR và mã lớp; học sinh quét là vào đúng buổi và **tự được điểm danh**; kiểm tự động mạng, mic.
3. **Hai màn tách nhau:** màn chiếu chỉ hiện bài (và bảng điểm khi giáo viên bấm chiếu); máy giáo viên hiện thanh công cụ và bảng lớp. Tên học sinh trả lời sai không lên màn chung.
4. **Chế độ điều khiển** (1 bấm để chuyển): **Theo giáo viên** (máy học sinh hiện đúng slide / Task đang chiếu); **Tự làm** (học sinh làm Task theo tốc độ riêng, trong buổi); **Khóa màn**.
5. **Bảng lớp:** ai online / mất kết nối, ai đang ở đâu, thanh "đã trả lời 32/40", tỉ lệ đúng từng câu theo thời gian thực; bấm một học sinh xem kết quả làm bài.
6. **Bước của buổi:** thanh tiến trình theo cấu trúc bài (slide, Task) và Lesson plan; giáo viên thấy đang ở bước nào; bấm 1 lần mở tài nguyên của bước.
7. **Kết quả tự hiện sau mỗi câu:** hết giờ hoặc đủ người trả lời thì câu tự đóng, biểu đồ đúng / sai hiện lên màn chiếu; giáo viên bấm 1 lần để đóng sớm.
8. **Hỏi nhanh không cần soạn:** bấm "Hỏi nhanh" → chọn A/B/C/D hoặc Đúng/Sai; giáo viên nói câu hỏi, học sinh bấm trên máy; có dữ liệu như câu soạn sẵn.
9. **Bảng điểm linh hoạt:** gộp điểm tự chấm (Quiz, FreeQuiz, game, Hỏi nhanh) và điểm cộng tay (**khen thưởng 1 chạm** vào tên học sinh / nhóm); xem **tổng** hoặc **theo từng hoạt động**; theo cá nhân và theo nhóm; bấm 1 lần chiếu lên màn chung.
10. **Công cụ 1 chạm khác:** gọi tên ngẫu nhiên; chiếu câu trả lời của một học sinh lên màn chung (ẩn tên tùy chọn).
11. **Sự cố tự xử lý:** học sinh mất mạng, tải lại trang, vào muộn thì tự về đúng chỗ của buổi; máy học sinh giữ câu trả lời và gửi lại; giáo viên không phải dừng lớp.
12. Mọi tương tác, điểm, khen thưởng ghi thành sự kiện theo chuẩn (mốc 8), gắn buổi dạy và hoạt động.
13. **Điểm danh:** học sinh vào buổi bằng mã / QR thì tự có mặt; giáo viên sửa tay (vắng có phép, không phép, đi muộn); ghi rõ có mặt tại lớp hay từ xa.
14. **Trạng thái buổi:** chưa dạy → đang dạy → đã dạy; chốt buổi khi xong.
15. **Dạy thay:** giáo viên dạy thay dạy và nhập buổi được giao, xem nhật ký giảng dạy và hồ sơ học sinh của lớp; quyền mở từ lúc được phân công, đóng 3 ngày sau buổi dạy thay cuối.
16. **Hình thức buổi:** tại lớp / từ xa / kết hợp; cùng một mã vào dù ở đâu; buổi lưu sẵn link họp (gọi video nằm ngoài app).
**Hoàn thành khi:** từ lúc bấm "Bắt đầu" tới khi 40 học sinh vào buổi dưới 1 phút; buổi 40 học sinh ổn định 45 phút (kiểm tải tự động); chuyển slide tới máy học sinh và câu trả lời tới bảng lớp đều dưới 1 giây; mất mạng 2 phút không mất câu trả lời; mọi thao tác trong giờ đạt luật "một chạm" (kiểm số bấm); bảng điểm tổng bằng tổng theo hoạt động (kiểm đối chiếu); sau buổi, tổng hợp sự kiện khớp với những gì học sinh đã làm.; học sinh vào bằng mã / QR được điểm danh tự động đúng (kiểm tự động); giáo viên dạy thay xem được hồ sơ lớp trong thời hạn quyền và mất quyền sau 3 ngày (kiểm theo vai trò).

## Mốc 15 · Đánh giá và báo cáo (trước bản 3.0 là mốc 13)
**Mục tiêu:** sau mỗi buổi, giáo viên biết lớp đã học thế nào để điều chỉnh buổi sau; nhà trường có số liệu đúng và đủ cho phân tích (mốc 20). Báo cáo lấy từ dữ liệu buổi dạy, cộng kết quả bài về nhà do giáo viên ghi (app không giao, không thu bài). Chi tiết: `SPEC.md` §18.
**Làm:**
1. **Báo cáo một buổi:** tỉ lệ đúng từng câu; học sinh chưa trả lời / vắng / mất kết nối; thời gian làm từng Task; câu nhiều học sinh sai; xem lại câu trả lời của từng học sinh.
2. **Theo học sinh:** kết quả qua các buổi trong lớp; học sinh tiến bộ / cần chú ý.
3. **Theo bài:** cùng một bài dạy ở nhiều lớp (cùng `rev`) thì so được kết quả giữa các lớp.
4. **Nối với Take note:** từ báo cáo, giáo viên ghi nhanh vào Take note của bài (điều chỉnh cho lần dạy sau).
5. Xuất Excel; giáo viên chỉ thấy lớp mình, nhà trường thấy theo quyền.
6. Cổng phụ huynh và tài khoản phụ huynh: ngoài phạm vi (phụ huynh chỉ là thông tin liên hệ trong hồ sơ học sinh).
7. **Sổ điểm:** buổi đánh dấu "kiểm tra" có cột điểm từng em; báo cáo unit, giữa kỳ, cuối kỳ lấy điểm từ đây.
8. **Kết quả bài về nhà:** giáo viên ghi từng em (đã làm / chưa làm, điểm hoặc nhận xét ngắn); LMS riêng tích hợp sau.
9. **Hồ sơ học sinh, ghi chú, trang tiến bộ:** ghi chú là dòng thời gian chỉ thêm, mỗi mục gắn tên giáo viên và thời gian; trang tiến bộ từng em (chuyên cần, điểm, bài về nhà, khen thưởng, ghi chú) và trang tiến độ lớp theo lộ trình.
10. **Báo cáo theo mẫu, tự điền:** thư viện mẫu do Học vụ quản; loại: hằng ngày, theo unit, giữa kỳ, cuối kỳ (mỗi nhánh lộ trình có báo cáo riêng), đột xuất; hệ thống nhắc theo mốc đánh dấu trong giáo trình; giữa kỳ và cuối kỳ cần Điều hành xem trước khi gửi.
11. **Nhận xét hàng loạt và gửi phụ huynh lần lượt:** câu mẫu / thẻ nhận xét áp một lần cho nhiều em rồi sửa riêng; chế độ gửi lần lượt từng em (sao chép văn bản hoặc ảnh dán Zalo, theo số liên hệ trong hồ sơ).
12. **Cảnh báo sớm trên màn hình Hôm nay:** vắng 2 buổi liền; chưa làm bài về nhà 3 lần; điểm kiểm tra giảm từ 20% trở lên; 4 buổi chưa có nhận xét.
**Hoàn thành khi:** số liệu báo cáo khớp dữ liệu sự kiện (kiểm đối chiếu trên buổi dựng sẵn); báo cáo buổi hiện ngay khi giáo viên kết thúc buổi; báo cáo một lớp 40 học sinh mở dưới 2 giây; giáo viên không xem được lớp khác (kiểm theo vai trò).; sổ điểm đối chiếu đúng với báo cáo unit / kỳ; báo cáo ngày tự điền đủ (điểm danh, bài đã dạy, kết quả hoạt động) và giáo viên chốt buổi dưới 3 phút; gửi 15 em lần lượt dưới 3 phút; cảnh báo sớm đúng theo 4 ngưỡng trên dữ liệu dựng sẵn; ghi chú không sửa, không xóa được (kiểm).

## Mốc 16 · Phụ đạo (mới ở bản 3.0)
**Mục tiêu:** phụ đạo là phiên chạy song song với lớp gốc, dùng lại mô hình buổi, học sinh lấy từ bất kỳ lớp nào trong trường; nội dung lấy học sinh làm trung tâm. Chi tiết: `SPEC.md` §21.
**Làm:**
1. **Sổ phụ đạo** mỗi trường (tạo một lần), chứa danh sách đề cử, các phiên và lịch sử; Admin / Điều hành quản nhiều trường xem được nhiều sổ.
2. **Phiên phụ đạo:** 1 giáo viên của trường, 1 giờ, 1 hình thức (tại lớp / từ xa / kết hợp), 1 mã vào, danh sách học sinh từ bất kỳ lớp nào trong trường; nhiều phiên cùng giờ với giáo viên khác nhau; dùng chung khung trình chiếu, điểm danh, báo cáo như buổi thường.
3. **Nội dung theo học sinh:** mục tiêu (từ lúc đề cử), tài nguyên, kết quả Đạt / Chưa đạt kèm nhận xét gắn từng em; tài nguyên chung gắn phiên; mạch phụ đạo của một em từ lúc đề cử tới khi Đạt.
4. **Luồng hằng tuần:** đề cử (ở hồ sơ học sinh hoặc từ cảnh báo sớm, kèm mục tiêu) → Điều hành lập phiên → dạy (phiên hiện trên màn hình Hôm nay) → kết quả vào hồ sơ, trang tiến bộ, báo cáo; mẫu báo cáo phụ đạo gửi phụ huynh; em Chưa đạt tự vào lại danh sách đề cử tuần sau.
5. **Quyền:** Điều hành lập, sửa, xóa phiên và chỉ định giáo viên; giáo viên dạy phiên dạy, sửa và xem hồ sơ, nhật ký lớp gốc của các em trong phiên (quyền đóng 3 ngày sau phiên); giáo viên chủ nhiệm xem mạch và kết quả của em mình, đề cử em.
6. **Tiện ích:** chép phiên sang tuần sau; cảnh báo trùng giờ (em hoặc giáo viên bị xếp hai phiên cùng giờ); PIN gắn với học sinh, dùng chung mọi lớp trong trường.
**Hoàn thành khi:** lập 4 phiên mẫu của một tuần (kể cả hai phiên cùng giờ khác giáo viên, một phiên nhiều em từ 3 lớp) và dạy chạy đúng; học sinh vào bằng mã / QR của phiên với PIN chung toàn trường; kết quả Đạt / Chưa đạt vào mạch phụ đạo và hồ sơ đúng; em Chưa đạt xuất hiện lại trong danh sách đề cử tuần sau; cảnh báo trùng giờ đúng; giáo viên dạy phiên mất quyền xem hồ sơ sau 3 ngày (kiểm theo vai trò); giáo viên chủ nhiệm chỉ thấy mạch của em mình.

## Mốc 17 · Mục game (trước bản 3.0 là mốc 16)
**Mục tiêu:** một mục game riêng, ngoài bài giảng, đi kèm app; game đồng bộ nội dung với bài theo cách 1 (nội dung riêng của game cho từng bài); giáo viên mở game trong giờ bằng 1 bấm từ thanh công cụ, kết quả vào bảng điểm.
**Làm:**
1. **Khung game (giao diện cắm):** mỗi game là một công cụ đăng ký vào thanh công cụ giảng bài (mốc 13). Khung cấp cho game: **nội dung của game cho bài đang dạy**, **lớp** (học sinh, nhóm), **màn** (màn chiếu, máy học sinh), **bảng điểm**, **sự kiện**. Game chỉ việc chơi; không tự quản lớp hay lưu dữ liệu.
2. **Nội dung game theo bài (cách 1):** mỗi game khai báo **khuôn nội dung** riêng (ví dụ: danh sách từ + ảnh + âm; danh sách câu hỏi + đáp án). Nội dung cho từng bài nạp vào game, gắn với bài (id bài; giữ qua các `rev`). Cách nạp (tự quyết, mục D): **bảng nhập trong mục game** (mỗi dòng một mục) và **nhập từ Excel**, có ảnh / âm lấy từ thư viện tài nguyên.
3. **Mục game:** danh sách game của app; xem trước; lọc theo bài có nội dung, theo kiểu chơi (màn chiếu / máy học sinh / thi nhóm), theo thời lượng.
4. **Gắn vào buổi:** game có nội dung cho bài thì **tự vào set của bài** khi buổi được chuẩn bị (mốc 14); giáo viên **tìm thêm** trong mục game (chỉ game có nội dung cho bài hoặc game không cần nội dung bài) rồi đưa vào buổi; game tự thêm gắn với giáo viên + bài như tài nguyên tự thêm.
5. **Các game của chủ sản phẩm:** mỗi game có bản thiết kế riêng (luật, màn, khuôn nội dung, điểm, thời lượng) do chủ sản phẩm duyệt, rồi mới code; mỗi game một đợt "code".
6. **Luật "một chạm":** mở game bằng 1 bấm, chơi trọn dưới 5 phút (hoặc theo thiết kế được duyệt); game phát sự kiện theo chuẩn, điểm vào bảng điểm theo hoạt động.
**Hoàn thành khi:** khung game có kiểm cho đủ 5 thứ cấp cho game; nạp nội dung một bài cho một game bằng Excel đúng (kể cả báo lỗi dòng sai); chọn bài khi đăng ký buổi thì set có đúng các game có nội dung cho bài đó; tìm thêm không hiện game thiếu nội dung cho bài; mở game từ thanh công cụ trong 1 bấm; điểm game hiện đúng trong bảng điểm của buổi; mỗi game có kiểm trình duyệt ở các màn nó dùng.
Mốc 17 có thể bắt đầu ngay sau mốc 13 với game chỉ dùng màn chiếu; game có máy học sinh và việc gắn vào buổi cần mốc 14. Điểm và khen thưởng của game dùng chung bảng điểm với khen thưởng của thanh công cụ (mốc 13, 14).

## Mốc 18 · Giọng nói và AI (trước bản 3.0 là mốc 15)
**Mục tiêu:** tăng chất lượng âm và giảm công soạn bằng AI.
**Làm:**
1. **Giọng đọc chất lượng cao** từ dịch vụ ngoài: "Tạo" giọng đọc thành tệp lưu vào thư viện (§12.1, hiện là KHUNG).
2. **Chấm phát âm:** đối tượng / kiểu câu mới: học sinh đọc vào mic máy mình, app chấm độ đúng và chỉ ra âm sai; ghi thành sự kiện.
3. **AI hỗ trợ soạn:** từ một đoạn văn / bài trong sách / danh sách từ → sinh câu hỏi FreeQuiz, Quiz Card, Task gợi ý; người soạn duyệt trước khi chèn.
4. **Phiên âm bản ghi lớp** (nếu mốc 19 cho thấy có giá trị): tỉ lệ giáo viên nói / học sinh nói, câu hỏi của giáo viên.
4b. **AI soạn nháp nhận xét học sinh** (bản 3.0): từ dữ liệu buổi, gợi ý nhận xét; giáo viên duyệt và sửa trước khi lưu.
5. Chọn nhà cung cấp, ước chi phí, kiểm điều kiện xử lý giọng nói trẻ em.
**Hoàn thành khi:** chấm phát âm khớp đánh giá của giáo viên ở ít nhất 80 % trường hợp trên bộ mẫu 100 câu đọc; AI sinh bộ câu hỏi từ một bài đọc trong dưới 30 giây và người soạn chèn được bằng một lần duyệt; chi phí mỗi học sinh mỗi tháng nằm trong ngân sách chủ sản phẩm đặt.

## Mốc 19 · Ghi lớp học: ghi âm, chụp ảnh (trước bản 3.0 là mốc 14; để lùi)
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

## Mốc 20 · Phân tích chất lượng (làm sau; trước bản 3.0 là mốc 17)
**Mục tiêu:** dùng dữ liệu đã thu để đánh giá chất lượng lớp, giáo viên, học sinh.
**Làm (sẽ chi tiết khi tới mốc):** bảng chỉ số cho trường / khối / lớp / giáo viên / học sinh; xu hướng theo thời gian; (cảnh báo sớm đã làm ở mốc 15); liên hệ giữa cách dạy (từ bản ghi) và kết quả học (từ sự kiện); giáo viên xem chỉ số của mình trước khi nhà trường xem.
**Hoàn thành khi:** chủ sản phẩm và trường duyệt bộ chỉ số; số liệu tính lại được từ nhật ký sự kiện gốc.

---

## Thứ tự phụ thuộc
0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11 → 12 → 13 → 14 → 15 → 16 → 17 → 18 → 19 → 20 (mốc 4 làm song song với mốc 3 được nếu có hai người).
Từ bản 3.0: **12 (tổ chức và vận hành) là nền của 14–16**. **13 (khung trình chiếu)** chỉ cần mốc 9 cho phần chạy cục bộ nên có thể làm sớm; phần điện thoại điều khiển và "một chạm vào dạy" cần 11–12. 14 cần 11–13; 15 cần 12–14; 16 cần 12–15 (dùng lại buổi và báo cáo). 17 (game) sau 13 (game trên màn chiếu) và 14 (game có máy học sinh); 18 (giọng nói, AI) sau 10, phần AI nhận xét sau 15; 19 (ghi lớp) cần 11 (đồng ý, phân quyền) và 14 (buổi dạy), làm song song được với 15, 16; 20 (phân tích) làm sau cùng.

**Bảng đổi số mốc (bản 3.0):** 12a → 13; 12b → 14; 13 → 15; 14 → 19; 15 → 18; 16 → 17; 17 → 20; mốc 12 và 16 là mốc mới.

## Khi gặp điều đặc tả chưa nói
Chọn phương án đơn giản nhất nhất quán với §1 (nguyên tắc), ghi vào `docs/NHAT-KY.md` mục "Tự quyết" kèm lý do, và hỏi lại chủ sản phẩm ở lần duyệt mốc. Không tự thêm tính năng ngoài đặc tả.
