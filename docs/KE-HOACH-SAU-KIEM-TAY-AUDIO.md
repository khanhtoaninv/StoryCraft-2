# Kế hoạch triển khai: sau kiểm tay Audio tương tác (SPEC bản 3.4; mốc 12)

Lập 27/11/2026 từ `0.12.61`. **Đã code cả bốn đợt ở `0.12.62` (một lệnh), chưa chạy test.** Đặc tả thắng khi mâu thuẫn. Bản phác khung Audio: `https://claude.ai/artifact/9aShuBaSWL7vYcRx7S2hT6`.

## 1. Yêu cầu của người dùng và nơi thực hiện

| # | Yêu cầu | Chốt | SPEC | Đợt |
|---|---|---|---|---|
| 1a | Nạp API trong tài khoản Admin, dùng cho cả hệ thống: trình soạn bài app và tài nguyên tương tác | Cài đặt › API; mọi lời gọi qua máy chủ | §12.4, §15 | 3 |
| 1b | Whisper, sinh câu hỏi, Gen Audio | **Một khóa OpenAI** cho cả ba; tạm bỏ Claude Haiku, API khác nghiên cứu sau; Gen Audio như hiện nay | §11.7, §12.4 | 3 |
| 1c | "Dùng trên máy" | Bỏ tạo script tự động và Tạo âm; đang đăng nhập (và Admin đã nhập khóa) thì soạn bài vẫn dùng được cả hai | §12.4 | 3 |
| 1d | Tạo Audio từ chữ ở Thư viện | Để sau (dạng khác) | §11.7 | không |
| 2a | Theme chọn ở Cài đặt Admin (Cài đặt gồm API, Theme): theme, bộ màu, cỡ chữ gốc; bỏ theme trong course | **Một theme toàn hệ thống** | §7.4, §7.6, §15 | 4 |
| 2b | Ảnh hưởng mọi tài nguyên | Mọi nội dung app tự vẽ và mọi khung tương tác; Storyline không; PDF trong khung (sau): khung theo theme, trang giữ nguyên | §7.6 | 4 |
| 2c | Bài cũ, bài mới | Chỉ **dữ liệu bài cũ** (S/M/L/XL) giữ cỡ; bài mới theo cỡ gốc Admin; chữ chỉnh tay giữ nguyên | §7.5, §7.6 | 4 |
| 3a | Nút "Sửa" ở menu "⋯" cho mọi tài nguyên do chủ tài khoản tạo | Bảng theo loại | §11.6 | 1 |
| 3b | Sửa được nội dung tương tác (ảnh, script, quiz) | Một màn sửa như bản phác, một nút Lưu; mục đang chia sẻ hỏi "Khóa lại để sửa?", lưu xong hỏi "Chia sẻ lại?"; chờ duyệt không sửa | §11.6, §11.7 | 1 |
| 4a | Phân khu khung Audio như bản phác | Header, thân, hàng chân | §11.7 | 2 |
| 4b | **Header**: tên và các nút menu, gạch ngang ngăn nội dung | Áp cho mọi khung tương tác | §11.7 | 2 |
| 4c | Bỏ dòng "Listening · 1:14" | Không có dòng phụ | §11.7 | 2 |
| 4d | Menu bo tròn, nhất quán với các nút và thanh phát | Viên tròn, nhỏ gọn, có icon, ghép cụm (gồm Hiện đáp án, Làm lại) | §11.7 | 2 |
| 4e | "Chậm \| Vừa \| Nhanh" | Cụm riêng ngoài thanh phát, chỉ chữ | §11.7 | 2 |
| 4f | Thu nhỏ chiều cao | Thanh phát thấp hơn; **giữ** "Nghe lại từ đầu" | §11.7 | 2 |
| 4g | Thời lượng (đang "0:00 / 0:00") | Hiện ngay khi mở | §11.7 | 2 |
| 5 | Ngăn trượt phải ra giữa màn hình, toàn app | Hộp giữa màn; gồm cột "Chi tiết" của Admin; **không đổi** Panel trình soạn và khung nổi khi dạy | §9.2 (15) | 1 |

### Bổ sung: script khi phát và khi soạn (người dùng đồng ý 27/11/2026; SPEC §10.4, §11.7, §12.4)

Áp cho **cả Audio tương tác và script trong bài soạn bằng app**.

| # | Chốt | Đợt |
|---|---|---|
| S1 | Bấm một dòng thì phát từ dòng đó và **chạy tiếp**; đang dừng cũng phát. App đã có cho dòng có thời gian; dòng chưa canh thời gian không bấm được | 2 (kiểm lại) |
| S2 | Khi soạn: **Enter** ngắt dòng tại con trỏ, **Backspace** ở đầu dòng gộp với dòng trên. Ngắt chia theo mốc từng từ (nếu có), gộp nối hai khoảng thời gian. Trình soạn bài đã có; màn sửa Audio bổ sung | 1 |
| S3 | Dòng đang phát luôn ở **vị trí thứ 2** của khung script (dòng vừa đọc ở trên); dòng đầu nằm trên cùng. Dòng xuống hàng tính là một dòng; cuối bài vẫn ở vị trí 2, dưới để trống. Cuộn tay thì tạm ngừng tự cuộn như hiện nay | 2 |
| S4 | Soạn `[chữ]` hoặc `[cụm nhiều từ]`: khi hiển thị che chữ, không hiện dấu ngoặc; ô che rộng **theo độ dài chữ**. Bài có ngoặc thì **mở lên là đang che**; nút trên menu mở / che tất cả (không có ngoặc thì mờ). **Bấm một ô** chỉ mở ô đó, không nhảy âm. Đọc tới chữ đang che thì tô ô, không lộ chữ. Ngoặc không ảnh hưởng canh thời gian, không gửi sang dịch vụ AI | 2 |

Tự điền, đã duyệt 27/11/2026: ngoặc rỗng hoặc thiếu một nửa thì hiện như chữ thường.

## 2. Các đợt (mỗi đợt một lệnh "code", tăng phiên bản)

### Đợt 1 · Hộp giữa màn và "Sửa" (`0.12.62`; cỡ lớn)
**Làm**
1. `Drawer` dùng chung (`OpsKit.tsx`, `ops.css`) thành hộp giữa màn: giữ ba bề rộng (560 / 880 / 980), cao tối đa khoảng 90 % màn, đầu và chân cố định. 12 chỗ dùng: xem mục thư viện (cả ở Kiểm duyệt), set, gắn tag, tạo bài, Trang buổi, gán lớp, đổi trạng thái, hồ sơ học sinh, hồ sơ giáo viên, dạy thay theo khoảng ngày, "Dùng cho buổi", hộp chọn (`PickFrame`).
2. Cột "Chi tiết" ở Tài khoản người dùng (`AdminPeople.tsx`) thành cùng loại hộp.
3. Menu "⋯": thêm "Sửa" (`KhoBai.tsx`), bỏ "Sửa bài", "Ảnh, script, quiz…".
4. Màn sửa tài nguyên (đường dẫn riêng): Audio (tên, tệp, ảnh, script, quiz); PDF, video, ảnh, HTML, link (thông tin, link, "Đổi tệp"); Storyline (thông tin). Một nút "Lưu"; rời màn khi chưa lưu thì hỏi. Phần soạn Audio chuyển khỏi trang Chi tiết, trang đó có nút "Sửa". Tải Audio mới thì mở màn sửa.
5. Máy chủ: một lần lưu ghi cùng lúc tên, tệp, ảnh, script, quiz; tạo script chạy được trên tệp vừa chọn chưa lưu.
6. "Khóa lại để sửa?" (kèm số lớp đang dùng) và "Chia sẻ lại?".

7. Màn sửa Audio: ngắt / gộp dòng script bằng Enter / Backspace (S2).

**Nghiệm thu**
- Enter, Backspace đổi đúng dòng và thời gian; Lưu rồi mở lại còn nguyên.
- Không còn chỗ nào trượt từ mép phải; hộp nằm giữa ở 1280 và 1440; Esc và nút đóng chạy; hộp xác nhận chồng lên đúng; không tràn ở màn thấp.
- Mỗi loại mục do mình tạo có "Sửa" và đổi được đúng nội dung theo bảng §11.6; mục người khác không có.
- Audio đang chia sẻ: Sửa → khóa → đổi ảnh, script, quiz → Lưu → chia sẻ lại, buổi đang dùng thấy bản mới. Chưa bấm Lưu thì dữ liệu cũ còn nguyên.
- Chờ duyệt: không sửa. Theo giáo trình, set do Học vụ đặt: báo lý do.

**Kiểm mức 2:** đơn vị, máy chủ; `m12-audio`, `m12-thu-vien`, `m12-thu-vien-the`, `m12-ui-thu-vien`, `m12-kiem-duyet`, `m12-s0`, `m12-cuon-trang`, `m12-ui-hoc-sinh`, `m12-ui-quan-ly`, `m12-admin`, `m12-hop-chon`, `m12-ui-khong-tran`.

### Đợt 2 · Khung Audio (`0.12.63`; cỡ vừa)
**Làm** (`audioFrame.ts`, `FrameMenu.tsx`, `AudioTrack.tsx`, `lecture.css`)
1. Header: tên trái, menu phải, đường kẻ ngang; không dòng phụ.
2. Menu viên tròn nhỏ, có icon, cụm Lần lượt / Chung màn, Tất cả / Từng câu, A− A A+; thêm kiểu cho Hiện đáp án, Làm lại.
3. Thân theo bản phác: ảnh trên, script dưới; Chung màn hai cột; không hiện gì thì biểu tượng âm thanh.
4. Hàng chân: thanh phát thấp (phát, nghe lại, thanh thời gian, thời gian), cụm Chậm | Vừa | Nhanh, chuyển trang.
5. Đọc thời lượng khi mở.
6. Script (`ScriptLines.tsx`, dùng chung cho khung nổi và khung Audio): vị trí dòng thứ 2 (S3), che / mở chữ trong ngoặc và nút trên menu (S4); kiểm lại bấm dòng (S1).

**Nghiệm thu:** đúng ba phần; menu đủ lệnh, một hàng ở 16:9; thanh phát thấp hơn bản cũ; mở là thấy tổng thời lượng; tô chữ vẫn khớp ba tốc độ; âm không dừng, câu đã chọn còn khi đổi bố cục; mọi thành phần nằm trong khung. Người dùng so bằng mắt với bản phác.

Thêm: bấm dòng thì phát từ đó; dòng đang đọc ở vị trí 2 kể cả cuối bài; bài có ngoặc mở lên đang che, mở một ô và mở tất cả đúng, không lộ chữ khi tô.

**Kiểm mức 2:** đơn vị (`audioFrame.test.ts`), `m12-audio`, `script-audio`, và các tệp có khung Script của bài.

### Đợt 3 · Khóa dịch vụ do Admin nhập (`0.12.64`; cỡ lớn)
**Làm**
1. Di chuyển `sys/0015`: bảng cài đặt hệ thống. Khóa mã hóa bằng bí mật máy chủ `SETTINGS_KEY`.
2. Máy chủ: đọc (chỉ có / 4 ký tự cuối), lưu, gỡ, "Thử khóa"; hai đường mới cho trình soạn (tạo script, tạo âm); đường Audio đọc khóa từ cài đặt.
3. Admin › Cài đặt, thẻ API (`accountRoutes.ts`, `opsNav.ts`).
4. Trình soạn (`stt.ts`, `tts.ts`, `scriptOps.ts`, `PanelScript.tsx`, `PanelSpeech.tsx`, `PanelCard.tsx`): gọi máy chủ; bỏ "Cài đặt app" phần khóa; xóa khóa cũ trong trình duyệt; "Dùng trên máy" hiện lời nhắc đăng nhập.
5. Bỏ lựa chọn và mã gọi Claude, gỡ `@anthropic-ai/sdk` (cần `npm install`); sửa `.dev.vars.example`.

**Nghiệm thu:** khóa không xuất hiện ở trình duyệt, tệp xuất, nhật ký (kiểm tự động); chỉ Admin đọc / đổi cài đặt; đã nhập khóa thì giáo viên tạo script, Tạo âm ở trình soạn, và Audio tạo script, gợi ý câu hỏi, không phải nhập gì; chưa có khóa thì báo rõ; "Dùng trên máy" không có hai nút; giữ hộp xác nhận gửi ra ngoài và giới hạn 25 MB / 4096 ký tự.

**Kiểm mức 2:** đơn vị, máy chủ (dịch vụ giả); `m12-audio`, `gen-am`, `script-audio`, `kiem-tay-5`, `kiem-tay-6`, `m12-admin`.

### Đợt 4 · Theme chung (`0.12.65`; cỡ lớn, rủi ro cao nhất)
**Làm**
1. Lưu theme chung (theme, bộ màu, cỡ gốc, chữ chiếu xa, theme nhập) ở bảng cài đặt; mọi tài khoản đăng nhập đọc được, chỉ Admin ghi.
2. Cài đặt › Theme: theme, bộ màu, màu tự chọn, cỡ gốc kèm gợi ý phòng học, chữ chiếu xa, nhập / xuất; Lưu hỏi một lần.
3. Một hàm thuần "theme chung + bản sao của bài → theme để vẽ" (bài cũ giữ S/M/L/XL), dùng ở trình soạn, xem trước, ảnh thu nhỏ, trình chiếu, tệp xuất, khung Audio (`schoolTheme.ts`). Không đánh dấu bài đã sửa; bản sao ghi khi lưu và xuất.
4. Bỏ nút, menu Theme, "Cập nhật theme", chữ chiếu xa khỏi trình soạn (`TopBar.tsx`, `Editor.tsx`, `commands.ts`); giữ "Chuẩn hóa chữ", "Đưa cả course về theme".
5. Sửa các ca kiểm đang đổi theme qua trình soạn.

**Nghiệm thu:** Admin đổi theme → bài mới, bài cũ, bài đang khóa, khung Audio, xem trước, tệp xuất cùng đổi ở lần mở sau; UI app không đổi; chỉnh riêng giữ nguyên; bài mới đổi cỡ theo Admin, bài cũ giữ cỡ tới khi "Chuẩn hóa chữ"; Storyline không đổi; mở bài không tạo thay đổi chưa lưu.

**Kiểm:** mức 3 (đụng mọi màn bài giảng).

**Cuối kế hoạch:** chạy mức 3, xem tay sáng / tối ở 1280 và 1440, thử khóa thật một bài; sau đó mới đẩy git.

## 3. Bạn cần chuẩn bị
- Trước đợt 3: tự điền một dòng `SETTINGS_KEY` (chuỗi ngẫu nhiên) vào `server/.dev.vars`; chạy thật dùng `wrangler secret`. Mất hoặc đổi chuỗi này thì nhập lại khóa OpenAI.
- Sau đợt 3: tự nhập khóa OpenAI ở Cài đặt › API.

## 4. Điều tôi tự điền (người dùng duyệt 27/11/2026)
1. **Storyline:** "Sửa" chỉ đổi tên, mô tả, tag; đổi gói giữ luật hiện nay (chỉ mục Hệ thống; giáo viên tải lại thành mục mới).
2. "Sửa" cho mục Hệ thống thuộc Học vụ, Admin; giữ "Đổi tên", "Sửa mô tả".
3. Màn sửa Audio chỉ có tên, tệp, ảnh, script, quiz; mô tả ở trang Chi tiết, tag ở "Gắn tag". Phần soạn Audio rời trang Chi tiết.
4. Khóa lại để sửa: hỏi kèm số lớp; không đổi khóa được thì báo lý do. Bài app Hệ thống vẫn dùng "Bản mới".
5. Khung Audio: xếp ảnh trên, script dưới (hiện nay trái / phải); thân trống hiện biểu tượng âm thanh.
6. Khóa: mã hóa bằng `SETTINGS_KEY`; **chỉ dùng khóa Admin nhập** (bỏ `OPENAI_API_KEY` trong `.dev.vars`); địa chỉ dịch vụ và mô hình là cấu hình máy chủ (bỏ ô đổi địa chỉ); xóa khóa cũ trong trình duyệt; gỡ hẳn mã Claude; ghi nhật ký hệ thống.
7. Theme: Lưu hỏi một lần; chưa hẹn lịch, chưa "Về theme" hàng loạt; "Dùng trên máy" không đổi theme được.

## 5. Rủi ro
- **Đợt 4:** khi chưa chọn gì, theme chung là Soft Mono, nên bài đang dùng theme khác (ví dụ Ấm áp) **đổi sang Soft Mono ngay** tới khi Admin chọn.
- Đổi cỡ gốc có thể làm tràn chữ ở đối tượng đặt tay.
- Màu chỉnh riêng của bài cũ có thể lệch với theme sự kiện.
- Đợt 1 và 4 chạm nhiều ca kiểm trình duyệt.
- Mô hình OpenAI mặc định cho câu hỏi (`gpt-6-luna`) chưa gọi thử thật.

## 6. Ngoài phạm vi
Tạo Audio từ chữ; API ngoài OpenAI; khung cho PDF, Video, Ảnh; hẹn lịch theme; Live trên máy học sinh.
