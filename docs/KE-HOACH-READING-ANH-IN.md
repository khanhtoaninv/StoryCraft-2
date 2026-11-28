# Kế hoạch code: ảnh trong bài đọc; in, tải PDF

**Trạng thái:** lập và chốt ngày 28/11/2026, đã ghi `SPEC.md` bản 3.11, **code đủ năm đợt ở `0.12.81`, đạt test mức 2**. Gốc: `DE-XUAT-READING-ANH.md`, `DE-XUAT-READING-IN.md` (đối chiếu mã `0.12.80`). Không gồm chấm điểm bài đọc (chưa duyệt).

## 0. Bảy điểm đã chốt

Người dùng giao quyết ("hãy tự quyết các đề xuất"); chọn đúng đề nghị ở cả 7 điểm.

| # | Vấn đề | Quyết định |
|---|---|---|
| 1 | Đề xuất in viết "câu Nháp không in, báo số câu", nhưng bài **đã lưu không còn câu Nháp** (`readingData` bỏ cờ nháp khi Lưu) | Chỉ in bản đã lưu: còn thay đổi chưa lưu thì nút mờ "Lưu trước để in" (như "Xem khi dạy"). **Bỏ dòng báo câu Nháp** |
| 2 | Bản phác đặt "In / PDF" ở thanh trên; màn sửa thật chỉ có thanh nút dưới | Đặt cạnh "Xem khi dạy" |
| 3 | Bản phác nháy đúp tự phóng 140 % | Không tự phóng; hiện gợi ý "Cuộn chuột để phóng rồi kéo" (ảnh Gốc ở 100 % không có phần thừa để kéo) |
| 4 | Bỏ danh sách ảnh dưới khung chữ thì mất nút lên, xuống cho người dùng bàn phím | Chọn ảnh rồi Alt+↑ / Alt+↓ |
| 5 | Tay cầm cạnh chưa có giới hạn tỷ lệ | Rộng : cao từ 1 : 4 đến 4 : 1 |
| 6 | Quiz "Chọn nhiều" in ra không biết được chọn mấy đáp án | Thêm dưới "Questions": "Choose all correct answers." |
| 7 | Cỡ chữ in chưa có số | Nhỏ 12, Vừa 14, Lớn 16 pt; lề 14 mm (trên, dưới), 16 mm (trái, phải), theo tỷ lệ bản phác |

## 1. Dữ liệu (Reading bản 2 → 3)

`Picture`: bỏ `size`; thêm `width` (số nguyên 20–100, mặc định 60), `ratio?` (rộng / cao, 0,25–4; không có = Gốc), `crop?` `{x, y, zoom}` (như `ImageCrop`; giữa và 100 % thì không lưu).

- Tệp: `src/core/readingKit.ts`. `checkReading` nhận bản 1, 2, 3; chuỗi chuyển 1 → 2 → 3; ghi ra bản 3. Bản 2: `s/m/l` → `width` 40 / 65 / 100.
- Dùng lại `imageFraming` (`audioKit.ts`) để kiểm khung cắt.
- Hằng mới: `PICTURE_PRESETS` (S 40, M 60, L 80, XL 100), `PICTURE_RATIOS` (Gốc, 16:9, 4:3, 1:1, 3:4). "Tự do" = tỷ lệ không trùng mẫu nào.
- Hàm thuần mới: `pictureBox(p, cột)` → rộng, cao, bo (`autoRadius`), viền (`autoBorder`); `resizePicture(p, tay cầm, dx, dy, cột)`; `movePictureTo(images, id, after, vị trí)` cho kéo thả (`shiftPicture` giữ cho phím).
- Course không đổi (`formatVersion` 12). Máy chủ không đổi bảng, không thêm đường; `library.ts`, `reading.ts` dùng chung hàm kiểm.
- Rủi ro: `readReading` trả bài **rỗng** khi kiểm lỗi, nên chuyển sai có thể mất bài ở lần Lưu sau. Bắt buộc có kiểm chuyển bản 1, 2 với dữ liệu đủ mọi phần.
- Tab còn mở bản app cũ sau khi cập nhật có thể hiện sai cỡ ảnh: tải lại trang.

## 2. Đợt 1: khung ảnh chung, hiện khi dạy

| Việc | Tệp |
|---|---|
| Dữ liệu bản 3 (mục 1) | `readingKit.ts` |
| Thành phần `ReadingFigure`: khung đúng tỷ lệ, `cropCss`, bo, viền màu theme; dùng cho dạy, soạn, in | mới `src/lecture/ReadingFigure.tsx` |
| Khi dạy: bề rộng `width` %, bo và viền tính theo đơn vị khung (cột = `HALF_W` trừ đệm) nhân `u`; chừa chỗ đúng tỷ lệ; phóng to vẫn hiện cả ảnh gốc | `ReadingView.tsx`, `lecture.css`, `frame/readingFrame.ts` |
| Tạm đổi ô chọn cỡ ở danh sách sang S / M / L / XL để app chạy được | `ReadingImages.tsx` |

**Xong khi:** bài cũ mở ra ảnh giữ bề rộng, có bo, viền; tự cuộn không giật; phóng to thấy ảnh gốc.

## 3. Đợt 2: ảnh hiện trong ô soạn, quick menu, xóa

Phần khó nhất: ô soạn là một vùng `contentEditable`, hiện coi **mọi** phần tử con là đoạn văn.

- `ReadingRich.tsx`: mỗi ảnh một nút giữ chỗ `contenteditable=false`, giữ cố định theo mã ảnh, chèn giữa các đoạn; React vẽ ảnh vào đó (portal) nên gõ chú thích không mất con trỏ.
- Một hàm `blockNodes(root)` bỏ nút giữ chỗ, dùng cho `parse`, `posOf`, `select`; vẽ lại khi đổi chữ **hoặc** đổi chỗ ảnh.
- Chặn trình duyệt tự xóa ảnh: vùng chọn qua nhiều đoạn hoặc chứa ảnh (gõ đè, cắt, Backspace, Delete ở mép ảnh) đi qua `insertText`; ảnh dồn theo `movePictures`.
- Phím và dán trong ảnh, chú thích không lọt vào ô soạn.
- Bấm ảnh: khung chọn, tay cầm, nút ✕; bấm ra ngoài hoặc Esc bỏ chọn. Quick menu chỉ **Tỷ lệ** và **S · M · L · XL** (đổi cỡ giữ tỷ lệ; đổi tỷ lệ giữ bề rộng, tâm).
- Chú thích gõ ngay dưới ảnh. Delete hoặc ✕: hỏi, rồi xóa; Hoàn tác được. Alt+↑ / ↓ (điểm 4).
- "Chèn ảnh" (tải lên, Thư viện, AI) giữ; ảnh mới cỡ M, được chọn sẵn; hiện "n / 10 ảnh".
- Bỏ danh sách ảnh và vạch "Ảnh minh họa" (`reading-edit.css`). Đang lưu: khóa mọi thao tác ảnh.
- UI theo Soft Mono (khung chọn, tay cầm màu `accent`; menu `shadowPop`).

**Xong khi:** gõ, xóa, tách, gộp đoạn quanh ảnh không mất và không nhảy sai ảnh; Lưu rồi mở lại giữ nguyên.

## 4. Đợt 3: tay cầm, dời tâm, kéo đổi chỗ

- Tay cầm góc đổi `width`, giữ tỷ lệ; cạnh trái, phải đổi bề rộng, cao giữ; cạnh trên, dưới đổi cao; cạnh nào cũng thành "Tự do". Ảnh căn giữa nên rộng đổi gấp đôi quãng kéo.
- Nháy đúp: vào chế độ dời tâm; kéo, phím mũi tên, cuộn chuột 100–250 %, "Đặt lại", Esc hoặc "Xong". Tách phần kéo, phóng của `AudioPicture.tsx` thành hook dùng chung.
- Kéo ảnh (quá 5 px, ngoài chế độ dời tâm): vạch báo chỗ thả giữa các đoạn, ô soạn tự cuộn.
- Một lần kéo = một bước Hoàn tác (xem trước tại chỗ, ghi khi thả); cuộn phóng liên tiếp gộp một bước.
- Cảm ứng: dùng pointer event, vùng bấm tay cầm 44 px.

**Xong khi:** đủ 8 tay cầm đúng quy tắc; Audio kéo tâm như cũ.

## 5. Đợt 4: dán, kéo thả

- Trong ô soạn: bảng tạm có chữ thì chỉ lấy chữ; chỉ có ảnh thì tải lên, chèn dưới đoạn đang có con trỏ. Thả tệp: cùng chỗ.
- Nhận PNG, JPG, GIF, WebP; nhiều ảnh chèn theo thứ tự tới đủ 10, báo phần dư; loại khác báo lỗi; đang có việc chạy thì báo chờ. Chỗ chèn không vượt số đoạn lúc tải xong.
- Thả tệp trượt ra ngoài ô không làm trình duyệt mở tệp.
- Bảng từ mới: bấm ô ảnh rồi Ctrl+V; đã có ảnh thì hỏi thay (`ReadingTextStep.tsx`).

## 6. Đợt 5: In / PDF

| Việc | Tệp |
|---|---|
| Đường `#/rd/<mục>/in` | `accountRoutes.ts`, `AccountPages.tsx` |
| Nút "In / PDF": trang chi tiết (ai mở được trang đều thấy, khi mục là Reading) và màn sửa (điểm 1, 2) | `ResourceDetail.tsx`, `ResourceEdit.tsx` |
| Màn xem trước: tùy chọn bên trái, các trang A4 bên phải, số trang; "Quay lại"; "In / Lưu PDF" gọi `window.print()` | mới `ReadingPrint.tsx`, `reading-print.css` |
| Nội dung và chia trang (hàm thuần) | mới `src/core/readingPrint.ts` |

- Đọc qua `lib.reading(id)` (quyền đọc mục sẵn có); chưa có bài đọc thì báo, không cho in. Học sinh không có tài khoản nên không tới được.
- Tùy chọn và mặc định đúng bảng ở đề xuất; không nhớ giữa các lần mở. Mục không có nội dung (ảnh, từ, câu hỏi) thì ô mờ.
- Thứ tự: dòng Họ tên, Lớp, Ngày → tên bài → bài và ảnh → Nguồn → "New words" (từ có phiên âm hoặc giải thích) → "Questions" (A–D) → trang "Đáp án (dành cho giáo viên)".
- Từ mới in đậm gạch chân; B, I, U, H1–H3 giữ; màu chữ thành đen. Dấu ngoặc không in.
- Từ ẩn "Chừa trống": `__________` dài bằng nhau; đáp án thêm "Từ điền". Cùng từ có trong bảng từ mới thì bảng vẫn hiện (tắt bảng nếu làm bài điền).
- Chia trang: app đo và tự chia, xem trước đúng như in. Ảnh, hàng bảng, một câu hỏi không bị cắt; tiêu đề đi cùng đoạn sau; đoạn dài hơn chỗ còn lại thì cắt theo từ; ảnh cao hơn trang thì thu lại; số trang cuối mỗi trang; đáp án luôn ở trang riêng.
- `@page` A4 dọc, lề 0 (lề nằm trong trang, không có đầu, chân trang của trình duyệt); khi in ẩn mọi thứ ngoài trang giấy; CSS in chỉ áp ở màn này.
- Nút in mờ tới khi phông và ảnh tải xong; ảnh lỗi thì báo, có "Thử lại".
- Không in điểm đánh giá, tư liệu, âm.

**Xong khi:** PDF lưu từ Chrome có số trang và chỗ ngắt như xem trước, ở cả ba cỡ chữ.

## 7. Thứ tự, phiên bản

0. Đã xong: `SPEC.md` bản 3.11 (§11.7), tiêu chí ở `KE-HOACH-DUNG.md`, hai đề xuất đã sửa theo mục 0.
1. Đợt 1 → 2 → 3 → 4 → 5. Đợt 5 chỉ cần đợt 1, có thể làm sớm nếu cần in trước.
2. Mỗi lệnh "code" tăng một số, từ `0.12.81`; gõ "code tất cả các đợt" thì một số. Xong thì dừng, build và lint, chưa chạy test.

## 8. Kiểm (viết cùng mã, chạy khi có lệnh)

| Đợt | Đơn vị, máy chủ | Trình duyệt (`m12-reading.spec.ts`) |
|---|---|---|
| 1 | chuyển bản 1, 2 → 3; giới hạn rộng, tỷ lệ, khung cắt; `pictureBox`; lưu, đọc ở máy chủ | ảnh khi dạy đúng cỡ, tỷ lệ, phóng to ảnh gốc |
| 2 | `movePictureTo` | gõ, xóa qua ảnh; quick menu; chú thích; xóa, Hoàn tác |
| 3 | `resizePicture` | kéo góc, cạnh; dời tâm; kéo đổi chỗ; Audio kéo tâm (`m12-audio`) |
| 4 | | dán, thả ảnh; dán chữ kèm ảnh; ô ảnh từ mới |
| 5 | nội dung theo tùy chọn, chia trang, từ ẩn, đáp án | nút ở hai chỗ, quyền xem; tùy chọn đổi trang; PDF của trình duyệt đúng số trang |

Sửa kiểm cũ đang dùng `size`, danh sách ảnh (`readingSources.test.ts`, `m12-reading.spec.ts`).

**Phải xem tay:** hình bo, viền so bản phác (sáng, tối); cảm giác kéo, cảm ứng; dán từ Word, trang web, ảnh chụp màn hình; hộp in thật ở Chrome, Edge; bản in giấy.
