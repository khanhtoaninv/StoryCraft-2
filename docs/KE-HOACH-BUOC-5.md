# Kế hoạch bước 5: màn sửa Audio mới (sửa ngay trên khung)

> **Đã duyệt**, cả 5 đề xuất ở mục 7 (lập và duyệt 01/12/2026, app `0.12.124`); đã code `0.12.125`–`.128`, đạt test mức 3. Căn cứ: `SPEC.md` §11.8 (bản 3.19); `KE-HOACH-CHUAN-UX.md`; `BAN-GIAO-CHUAN-UX.md`. 
> Đã đọc: `SPEC.md` §8.8, §9.2, §11.7 (cơ chế chung; Audio: tạo và sửa, khi dạy, theo §11.8), §11.8 (mọi mục), §12.4; bản phác `khung-chung.html` (`audioPanel`, `scriptEdit`, `quizEdit`, `quick`, `placeQuick`, `select`, `follow`, `cover`, `autoShow`, xử lý bấm, gõ, phím, kéo, lăn).
> Mã đã xem: `AudioEdit.tsx`, `AudioEditor.tsx`, `partsEdit.tsx` (script, câu hỏi), `AudioPicture.tsx`, `cropFrame.ts`, `editHistory.ts`, `audioKit.ts`, `script.ts` (ngắt, gộp), `audioFrame.ts`, `libDraft.ts`, `audio.ts` (tạo script, gợi ý). Chưa đọc kỹ: `QuizView.tsx`, `draftSync.ts`.
> Bước 3, 4 còn chờ xem tay, duyệt; bước 5 không phụ thuộc, trừ khi bạn yêu cầu sửa khung. Xong bước 5 là **cổng duyệt mẫu**.

## 1. Phạm vi
- Chỉ màn sửa **Audio** và quiz Audio 2–4 đáp án. Loại khác giữ nguyên màn sửa và quiz 4 đáp án.
- Giữ nguyên: tự lưu, "Thoát" áp dụng, xung đột, hai thẻ, hoàn tác, thanh đầu, "Xem thử" (bước 1–4).
- Không làm: cảm ứng đầy đủ (bước 13), màn xem rộng 1024 (§11.8 "còn mở").

## 2. Khác nhau hiện nay
| Việc | Hiện nay | Đích (§11.8, bản phác) |
|---|---|---|
| Bố cục | Một cột biểu mẫu | Khung như "Xem thử" ở giữa, panel phải ba thẻ **Âm thanh · Ảnh · Quiz**, thu gọn được |
| Nhìn kết quả | Phải bấm "Xem thử" | Khung đổi theo ngay, tự bố trí theo dữ liệu đang có; đáp án đúng, chữ che hiện cho người soạn |
| Chọn | Không có | Chọn hai chiều khung ↔ panel; viền màu nhấn |
| Sửa | Ô nhập trong biểu mẫu | Gõ tại chỗ trên khung hoặc ở panel; dấu × xóa chữ ô ngắn |
| Quick menu | Không có | Dòng chữ: Nghe · Che chữ · Ngắt · Gộp; câu (chỉ ở tiêu đề): Tạo lại · Xóa; ảnh: Tải · Đặt lại · Gỡ; tệp: Đổi tệp âm |
| Che chữ | Tự gõ `[ ]` | Thêm: bôi đen rồi bấm "Che chữ" (bấm lại thì bỏ che) |
| Ảnh | Khung xem trước riêng, kéo luôn được | Nháy đúp (hoặc Enter) mới chỉnh: kéo, mũi tên, lăn chuột, + / −, "Xong" |
| Đáp án | Cố định 4 | 2–4, "+ Thêm đáp án", xóa từng đáp án (hỏi), đánh dấu bằng chữ A–D |
| "Tạo lại câu này" | Chỉ câu AI vừa gợi ý | Mọi câu (cần script) |
| Phím | Ctrl+S, Ctrl+Z / Y | Thêm Esc lùi từng lớp rồi mới "Thoát"; chọn, sửa được bằng bàn phím |
| "Xem thử" | Luôn mặc định | Mở theo thẻ đang chọn (Âm thanh: bật script; Quiz: trang quiz); về thì giữ cách nhìn cũ |

Lỗi sẵn có sửa kèm: ngắt / gộp dòng không dời "dòng căn cứ" của câu hỏi nên căn cứ trỏ lệch.

## 3. Cách làm trên khung
- Khung sửa dùng **chung** số đo (`audioFrame.ts`), menu khung, khung nền và thanh phát với khi dạy; script và quiz ở chế độ soạn là thành phần mới trong lớp bài giảng, chỉ dùng token theme. Không sửa Quiz Card đang dùng cho bài app.
- Quick menu và panel là lớp UI app (Soft Mono), đặt theo tọa độ màn hình trên khung đã thu nhỏ; chữ ô đang gõ tối thiểu 14 px.
- Mọi lệnh sửa (thêm, xóa, đánh dấu, đổi dạng, ngắt, gộp, che) là **hàm thuần** một chỗ (`audioOps.ts`), khung và panel cùng gọi, mỗi lệnh một bước hoàn tác.
- Thứ dùng chung cho loại sau (panel thẻ, chọn hai chiều, quick menu, ô gõ có ×, vị trí menu) viết không dính Audio.

## 4. Bốn lần code
Sau mỗi lần app vẫn dùng được trọn vẹn.

| Lần | Phiên bản | Việc | Cỡ |
|---|---|---|---|
| 1 | `0.12.125` | Quiz Audio 2–4 đáp án: kiểm ở lõi và máy chủ theo loại, dạy và "Xem thử" với 2, 3 đáp án, thêm / xóa đáp án ở màn sửa cũ; `audioOps.ts`, sửa lỗi dòng căn cứ | V |
| 2 | `0.12.126` | Bố cục mới thay biểu mẫu: khung giữa (chỉ xem, hiện theo dữ liệu) và panel ba thẻ **đủ mọi thuộc tính, lệnh**; thu gọn panel; chọn hai chiều; "Xem thử" theo thẻ | L |
| 3 | `0.12.127` | Sửa tại chỗ trên khung: dòng chữ, ô dán, câu, đáp án, dấu ×; quick menu của chữ, câu, tệp; Esc từng lớp, phím | L |
| 4 | `0.12.128` | Ảnh: chế độ chỉnh, quick menu; khung trống bấm để chọn tệp; gỡ mã màn sửa cũ; 1024 và 1366; sáng, tối | V |

**Tệp chính**
- Lần 1: `audioKit.ts`, mới `audioOps.ts`, `partsEdit.tsx`, `AudioEditor.tsx`, `draftKit.ts`, `server/src/v1/libDraft.ts` hoặc `library.ts` (nếu phải truyền loại).
- Lần 2: `AudioEdit.tsx`, mới `AudioStageEdit.tsx`, `AudioPanel.tsx`, `EditShell.tsx` (khung + panel dùng chung), `AudioPreview.tsx`, `ops.css`.
- Lần 3: mới trong `src/lecture/frame/edit/` (dòng chữ, câu hỏi), `QuickBar.tsx`, `audioFrame.ts`, `lecture.css`.
- Lần 4: `AudioStageEdit.tsx`, `cropFrame.ts`; xóa `AudioEditor.tsx`, `AudioPicture.tsx` nếu không còn nơi dùng.

## 5. Rủi ro
| Rủi ro | Cách giảm |
|---|---|
| Khung sửa lệch khung dạy | Chung số đo, khung nền; kiểm đo vị trí giữa màn sửa và "Xem thử" |
| Gõ trên khung thu nhỏ: con trỏ nhảy, bộ gõ tiếng Việt | Ô nhập thật, không vẽ lại khi đang ghép chữ; thử Unikey bằng tay |
| Nới 2–4 đáp án làm loại khác nhận quiz thiếu | Giới hạn theo loại, mặc định vẫn 4; kiểm máy chủ từng loại |
| Quay về bản app cũ sau khi có câu 2–3 đáp án: bản cũ đọc cả phần tương tác thành trống | Chưa lên dữ liệu thật; sao lưu trước khi lên |
| 22 chỗ trong `m12-audio` bám biểu mẫu cũ | Giữ tên kiểm (`audio-line`, `audio-q`, `audio-opt`…) khi được; viết lại ở lần 2, 3 |
| Rộng 1024, mở panel: nút menu khung dưới 24 px | Giữ quyết định đã duyệt (màn sửa mở sẵn panel; trình soạn tối thiểu 1280, §9.2); ghi lại ở cổng duyệt |

## 6. Kiểm
| Lần | Đơn vị, máy chủ | Trình duyệt liên quan |
|---|---|---|
| 1 | `audioKit`, `audioOps`, ghi bản đang sửa 2 đáp án; loại khác vẫn đòi 4 | `m12-audio`, `m12-video`, `m12-reading`, `m12-anh`, `m12-map-tour` |
| 2 | `audioOps` | `m12-audio` (viết lại), `m12-thu-vien`, `m12-mot-loi-day` |
| 3 | `audioOps` | `m12-audio` (sửa trên khung, phím, quick menu), `script-khi-day` |
| 4 | không | `m12-audio`, `m12-ui-khong-tran`; sau đó **mức 3** |

**Cổng duyệt mẫu:** chụp từng màn đối chiếu bản phác (1024, 1366, sáng, tối), test mức 3, bạn xem tay, 2–3 giáo viên thử. Sửa chuẩn (nếu cần) ở đây rồi mới sang Video.

## 7. Quyết định (đã duyệt theo cột "Đề xuất")
| # | Câu hỏi | Đề xuất |
|---|---|---|
| 1 | Sửa trên khung bằng thành phần soạn riêng, hay thêm chế độ sửa vào Quiz Card và script đang dùng khi dạy? | Thành phần riêng (mục 3): không đụng bài app, ít rủi ro; đổi lại phải giữ hai bản vẽ khớp nhau |
| 2 | Chia 4 lần code như mục 4? | Đồng ý chia 4; mỗi lần bạn ra lệnh "code" riêng, hoặc "code cả 4 lần" |
| 3 | Dòng chữ bị xóa trắng (đặc tả: không xóa dòng) | Giữ dòng trên màn kèm cảnh báo "bỏ khi áp dụng" (hiện nay bỏ lặng lẽ); câu hỏi căn cứ dời theo |
| 4 | Phím Delete xóa câu đang chọn (bản phác có, đặc tả chưa nói) | Làm, vẫn hỏi xác nhận |
| 5 | Chỉnh ảnh trên màn cảm ứng (đặc tả: chốt khi triển khai) | Kéo một ngón trong chế độ chỉnh và nút − / +; chụm hai ngón để bước 13 |
