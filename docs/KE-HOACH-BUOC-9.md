# Kế hoạch bước 9: chuyển Reading sang chuẩn UX (§11.8)

> **Đã duyệt bản phác** 02/12/2026: `docs/ban-phac/chuan-ux/reading.html` (nhiều vòng góp ý). Chưa code; chờ lệnh "code" (lập 02/12/2026, app `0.12.137`). Căn cứ: `SPEC.md` §11.8, §11.8 phần Audio (§1077), Reading in / PDF (§1344); `KE-HOACH-CHUAN-UX.md` bước 9; `BAN-GIAO-CHUAN-UX.md`.
> Mã đã xem (cỡ việc là ước lượng, cần đọc kỹ khi code): `ReadingSourceStep`, `ReadingTextStep`, `ReadingAudioStep`, `ReadingQuizStep`, `ReadingPrint`, `ReadingEditor`, `ReadingDraftView`, `ReadingGradeBox`, `ReadingMaterials`, `ReadingPictureEdit`, `ReadingRich`, `ResourceEdit`, `readingDraft.ts`, `src/lecture/frame/FrameMenu.tsx`, `audioFrame.ts`, `QuizView.tsx`; phía máy chủ `libDraft.ts`.

## 1. Phạm vi
- Reading đạt các điều chung §11.8: một thanh đầu, tự lưu, hoàn tác / làm lại, panel bên phải, quick menu, icon theo bảng chung.
- Bốn bước hiện nay (Nguồn, Chữ, Âm, Quiz) + In đổi thành **ba menu giữa thanh đầu**: **1. Bài đọc · 2. Trình bày · 3. In / PDF**. "In / PDF" là một mục menu, không còn nút riêng.
- Không đổi schema course, không đổi cách chấm bài và soạn bằng AI; chỉ đổi bố cục, thao tác và nơi đặt.

## 2. Thanh đầu (chung cho cả ba màn)
- Trái: **Thoát** | Thư viện › Của tôi › [tên bài sửa tại chỗ]. Giữa: ba menu (số thứ tự trong nhãn). Phải: trạng thái tự lưu, Hoàn tác, Làm lại, **Xem thử**, số phiên bản.
- Tâm nhóm menu cố định, **cùng một vị trí ở cả ba màn** (tâm màn thao tác của Trình bày / In: chiều rộng trừ 400 px của panel + khe). Tên bài co lại, có "…" khi hẹp.
- Menu 2 và 3 mờ cho đến khi bài đọc đã "Dùng" và không ở chế độ xem trước.

## 3. Màn 1. Bài đọc
- **Giữ y nguyên** các hoạt động hiện có: Tư liệu (link, tệp, chữ dán, PDF, bản chép video), Soạn và chấm bài, Đánh giá / tiêu chí, Xem đánh dấu / Sửa chữ, "Soạn lại từ đầu", "Dùng làm bài đọc" / "Dùng nguyên".
- Dùng xong thì **tự chuyển sang 2. Trình bày**.
- Chỉ đổi: thanh đầu mới, panel phải theo đúng độ rộng của màn (424 / 400 như bản phác).

## 4. Màn 2. Trình bày
- **Giữa: khung dạy** (sân khấu 1920×1080 co theo cửa sổ), giống Audio tương tác: bài đọc bên trái, Quiz bên phải (chế độ Chung màn), hoặc Lần lượt (hai trang, chấm chuyển trang).
- **Menu khung** (icon, thứ tự, nhóm như Audio): [Quiz, Che/hiện chữ] | [Lần lượt, Chung màn] | [Từng câu, Tất cả] | [Hiện đáp án, Làm lại] | [A−, A, A+]. Hiện đáp án / Làm lại mờ khi đang sửa.
- **Thanh phát** giống Audio (phát, nghe lại, thanh thời gian, tốc độ) khi bài có âm.
- **Panel phải, ba thẻ không có số đếm**: Âm thanh · Từ mới · Quiz. Liên kết hai chiều với khung: chọn từ / câu / câu hỏi ở một bên thì sáng ở bên kia; sửa ở đâu cũng cập nhật cả hai.
  - **Âm thanh:** như app hiện tại (giọng, tạo âm, tải lên, canh câu). Sửa chữ khi đã có âm thì báo **"Âm không còn khớp"** và cho tạo lại.
  - **Từ mới:** danh sách từ, nghĩa, phiên âm; ô ảnh nhận **dán, kéo thả, chọn tệp**; bỏ nút "Gen ảnh".
  - **Quiz:** câu hỏi, 2–6 đáp án (nút "+ Thêm đáp án"), chọn đáp án đúng bằng A/B/C…, dẫn chứng **chọn từ danh sách câu** (cả trên khung lẫn trong panel). Câu chưa đủ: cảnh báo, không hiện khi dạy.
- **Sửa chữ ngay trên khung** (từng khối `contenteditable`). **Quick menu** khi bôi chọn chữ: B I U (sáng khi đang áp dụng; chữ đậm không sáng trong tiêu đề) | H1 H2 H3 (sáng theo khối) | chấm màu chữ hiện màu hiện hành, bấm mở bảng màu | **[x] Từ ẩn** | **[[x]] Từ mới** | **Chèn ảnh**. Các nhóm có vạch ngăn.
- **Ảnh trong bài:** bấm ảnh có thanh nổi: Tỷ lệ, S M L XL, vừa ngang, **Phóng to**, Gỡ. Xem thử: bấm ảnh để phóng to; đóng bằng ✕, bấm ra ngoài, Esc.
- **Quiz trên khung** như Audio: chip **Q1** đặc chữ trắng + tên vai (Tổng quan / Chi tiết / Phản biện); **Submit, ‹ ›** cố định góc dưới phải, cùng màu nền với trang. Nút x xám trong ô xoá chữ, x ngoài xoá đáp án (cả khung và panel).
- Thẻ từ mới nổi đóng bằng ✕, bấm ngoài hoặc Esc. Từ ẩn bấm để mở khi dạy.

## 5. Màn 3. In / PDF
- **Giữa: các trang A4** (xem 1 hoặc 2 trang), **panel tuỳ chọn bên phải** (392 px). Logic in hiện có giữ nguyên (tuỳ chọn, chia trang); màu và kiểu chữ riêng của khung dạy bị bỏ khi in.

## 6. Tự lưu và bản nháp (việc cần máy chủ)
- §11.8 yêu cầu tự lưu; Reading chưa có bản nháp độc lập. `libDraft` hiện đòi có tệp chính, nên Reading **chưa có "bản nháp" khi chưa Dùng**.
- Đề xuất: Reading dùng cùng cơ chế nháp như Hình ảnh / Audio (`draftKit`, `libDraft`); chưa có bài đọc đã dùng thì nháp giữ bản soạn đang làm. Cần đọc `libDraft.ts` kỹ trước khi chốt; nếu phải đổi máy chủ thì làm riêng một lần code.

## 7. Tách lần code (đề xuất)
1. **Lần 1:** thanh đầu mới + ba menu, màn 1 giữ chức năng, tự lưu / nháp + hoàn tác.
2. **Lần 2:** màn Trình bày (khung, menu khung, panel ba thẻ, liên kết hai chiều, quick menu, ảnh phóng to).
3. **Lần 3:** In / PDF, đối chiếu bản phác từng màn, dọn mã Reading cũ, gỡ nút "In" riêng và "Gen ảnh".
Mỗi lần: tăng version, dừng, chờ "chạy test".

## 8. Rủi ro / câu hỏi
- Thứ tự bước 8 (Map tour) và 9: bước 8 chưa làm; làm 9 trước thì ghi lại trong `KE-HOACH-CHUAN-UX.md`.
- Bản phác vẽ giả lập: AI, phát âm thanh, chọn tệp, "Che chữ" (chỉ hình thức); khi code giữ chức năng thật của app.
- Điểm bản phác thêm ngoài app, cần xác nhận khi duyệt mốc: "+ Thêm đáp án" (tối đa 6), tên vai trong chip quiz, in bỏ màu chữ.
- Đề nghị sửa đặc tả (ghi vào `LICH-SU.md` khi đóng phiên): ba menu đánh số, "In / PDF" là mục menu, tự lưu của Reading, quiz tối đa 6 đáp án.

## 9. Đã code (app `0.12.138`, chưa chạy test)
Ba lần code làm một lượt theo lệnh "code tất cả các đợt". Đã xem tay trên máy chủ riêng (1440, 1920, 1358): menu giữa cùng chỗ ở cả ba màn (tâm = (rộng − 400) / 2), tự lưu, Hoàn tác, menu nhanh, chèn ảnh, hai chiều câu hỏi, Xem thử, in.

**Tự quyết (đề nghị ghi vào `LICH-SU.md` khi đóng phiên):**
- **Tự lưu thẳng vào bản đang dùng** (`useReadingSave`: sau 1,2 s ngừng gõ, kèm `editRev`), **không** dùng cơ chế bản đang sửa / "Áp dụng" của Audio, Video, Hình ảnh. Lý do: cơ chế đó đòi tệp chính (Reading không có) và kéo theo đổi Chi tiết, Thư viện, máy chủ cho một loại nữa. Hệ quả: câu hỏi chưa đủ, tư liệu quá dài thì chưa lưu được phần tương tác (tên vẫn lưu); trạng thái ở thanh đầu báo lý do; rời màn thì hỏi. Làm "bản đang sửa" thật cho Reading là việc riêng.
- **Quiz giữ 2–4 đáp án** (quy tắc dùng chung `OPTION_COUNT`), chưa lên 6 như bản phác.
- Mặc định mở ở "2. Trình bày" khi bài đã có chữ; "1. Bài đọc" khi bài trống hoặc vừa chọn "Nguồn". "Dùng / Dùng nguyên / Dùng làm bài đọc" tự chuyển sang "2. Trình bày".
- "3. In / PDF" trong màn sửa: lưu nốt rồi in chính bản đang sửa; đường `#/rd/<mục>/in` vẫn giữ cho Chi tiết.

**Chưa làm so với bản phác (cần quyết hoặc làm tiếp):**
- Chọn câu dẫn chứng ngay trên khung (hiện chỉ chọn trong panel Quiz, danh sách câu hiện dưới câu hỏi).
- Chip Q có tên vai (Tổng quan / Chi tiết / Phản biện) trên khung: khung chỉ có "Q1"; tên vai nằm ở panel.
- Từ ẩn / từ mới tô màu ngay trong chữ trên khung: hiện vẫn thấy dấu `[x]`, `[[x]]` như app cũ.
- Thanh ảnh có nút "Phóng to": phóng to nằm ở "Xem thử" (nút mở rộng ở góc ảnh sẵn có).
- Vocab: bỏ "Gen ảnh", thêm kéo thả / dán ảnh vào ô ảnh (đã làm); "Âm không còn khớp" dùng thông báo sẵn của thẻ Âm thanh.

**Tệp chính:** `ReadingPresent.tsx`, `ReadingStage.tsx`, `ReadingPreview.tsx`, `useReadingSave.ts`, `readingStage.css` (mới); `ReadingEditor`, `ReadingTextStep` (tách `useReadingText`, `ReadingBody`, `ReadingVocab`), `ReadingRich` (menu nhanh), `ReadingQuizStep`, `ReadingPrint` (nhúng), `ResourceEdit` (thanh đầu, tự lưu, cửa rời màn), `ScreenHead` (`center`), `EditShell` (`wide`), `leaveGuard` (`enabled`). E2e `m12-reading*.spec.ts` đã chỉnh theo giao diện mới nhưng chưa chạy.
