# Kế hoạch bước 1 và 2: cách lưu mới, vá lỗi PDF, Audio tự lưu

> **Đã duyệt**, cả 5 đề xuất ở mục 6 (01/12/2026, app `0.12.116`). Đã code: bước 1 `0.12.117`, bước 2 `0.12.118`; đạt test mức 2, đã duyệt. Căn cứ: `SPEC.md` §11.8 (bản 3.18); `KE-HOACH-CHUAN-UX.md`.
> Đã đọc: `SPEC.md` §1, §8.8, §9, §11.3, §11.6 (đã đọc ở đợt trước), §11.7 (cơ chế chung, Audio, PDF), §11.8, §12.4; dò từ khóa "tự lưu", "khóa để sửa", "Vô hiệu", "content_mark". Chưa đọc chi tiết Reading, Video, Ảnh, Map tour (đọc trước khi code bước 1).
> Mã đã xem: `libItems.ts`, `audio.ts`, `library.ts` (quyền, tệp), `reading.ts` (đọc tệp), `libReview.ts`, `ResourceEdit.tsx`, `AudioEditor.tsx`, `PdfEdit.tsx` (phần lưu), `editEntry.ts`, `editHistory.ts`, `leaveGuard.ts`, `serverLib.ts`.

## 1. Hai bước code
Số bước theo `KE-HOACH-CHUAN-UX.md` mục 3.

| Bước | Phiên bản | Việc | Người dùng thấy |
|---|---|---|---|
| **1** | `0.12.117` | Máy chủ: bản đang sửa, áp dụng, kiểm phiên bản, tệp cũ 24 giờ. Vá PDF | PDF không mất, không đè nội dung. Audio chưa đổi |
| **2** | `0.12.118` | App: tự lưu, "Thoát" áp dụng, quyền sửa mới cho Audio (bố cục cũ) | Audio hết nút "Lưu" |

Tách vì bước 1 đụng dữ liệu, kiểm xong ở máy chủ rồi mới đổi màn.

## 2. Bước 1: máy chủ và PDF
**Dữ liệu** (`sys/0020`, chỉ thêm cột, không đổi dữ liệu cũ, `formatVersion` giữ 14):
- `draft`: bản đang sửa (tên nếu đổi, tệp nếu đổi, phần tương tác); trống = không có gì chờ.
- `edit_rev`: số phiên bản, tăng mỗi lần ghi nội dung.
- `prev_files`: tệp vừa bị thay, kèm hạn 24 giờ.

**Đường gọi mới** (chỉ cho loại đã chuyển, danh sách chung ở `src/core`, đầu tiên rỗng, bước 2 thêm Audio):
| Việc | Quy tắc |
|---|---|
| Đọc bản đang sửa | Chỉ người được sửa; người khác không thấy |
| Ghi bản đang sửa | Kèm số phiên bản; lệch thì từ chối; nhận câu hỏi **chưa đủ**, vẫn kiểm dạng, cỡ, quyền dùng tệp |
| Áp dụng | Kiểm đủ như hiện nay; chép sang bản đang dùng một lần; đổi nội dung thì hiện lại ở Kiểm duyệt (đổi tên thì không) |
| Bỏ | Xóa bản đang sửa (app hỏi trước) |
| Lưu thành bản sao | Tạo mục mới từ phần đang sửa |

**Quyền sửa** (loại đã chuyển): đang chờ duyệt thì chặn; còn lại theo quyền hiện có, không cần khóa, không đổi trạng thái chia sẻ.

**Tệp cũ 24 giờ:** hiện đổi tệp thì đường đọc tệp, ảnh trả ngay **tệp mới** cho cả người đang mở (đã xem mã), dù tệp cũ vẫn nằm trong kho. Sửa: trả đúng tệp theo mã trong đường dẫn nếu là tệp đang dùng hoặc tệp cũ còn hạn.

**Vá PDF** (giữ giao diện):
- Lưu kèm số phiên bản. Bản đã đổi nơi khác thì hỏi "Tải bản mới" hoặc "Lưu thành bản sao".
- Mất mạng: giữ trên máy, hiện "Mất mạng · đã giữ trên máy", có "Thử lại", có mạng thì tự lưu; đóng thẻ khi chưa lưu thì cảnh báo.
- PDF **chưa** chuyển sang bản đang sửa: vẫn lưu thẳng, mục đang chia sẻ vẫn phải khóa như cũ.

**Tệp sửa:** `server/migrations/sys/0020_ban_dang_sua.sql`, `server/src/migrate.ts`, `v1/routeList.ts`, tệp mới `v1/libDraft.ts`, `v1/library.ts`, `libItems.ts`, `audio.ts`, `reading.ts`, `src/core/` (kiểm bản đang sửa), `serverLib.ts`, `PdfEdit.tsx`.

## 3. Bước 2: app, Audio
- **Tự lưu:** trên máy sau 0,5 giây; lên máy chủ khi ngừng sửa 3 giây, cách nhau ít nhất 10 giây, sửa liên tục thì 30 giây; Ctrl+S gửi ngay. Mở lại mà máy còn bản chưa gửi thì gửi tiếp (hoặc hỏi nếu bản đã đổi).
- **Trạng thái ở đầu màn** đúng câu của §11.8; bỏ nút "Lưu" và nhãn "Nháp" của câu hỏi.
- **Một cửa rời màn** (Thoát, Esc, đường dẫn): tên trống, bản đã đổi, câu chưa đủ, mất mạng; rồi áp dụng.
- **Hai thẻ cùng mở:** thẻ sau chỉ xem, "Đang sửa ở thẻ khác".
- **Hoàn tác:** dùng lại phần đang có, gồm cả tên. **Đổi tệp:** nằm trong bản đang sửa, hoàn tác được.
- **"Xem thử"** thay "Xem khi dạy": hiện bản đang sửa, dùng được ngay.
- **Trang Chi tiết, hộp "Xem", thẻ Thư viện** (tạm, đến bước 3): dải "Có thay đổi chưa áp dụng", "Áp dụng", "Bỏ".
- Bỏ hỏi "Khóa lại để sửa?" và "Chia sẻ lại?" cho Audio.

**Tệp sửa:** tệp mới cho nhịp lưu (logic thuần) và màn sửa Audio tách khỏi `ResourceEdit.tsx`; `AudioEditor.tsx`, `partsEdit.tsx`, `AudioPlay.tsx`, `editEntry.ts`, `leaveGuard.ts`, `ResourceDetail.tsx`, `LibCards.tsx`, `LibParts.tsx`, `libItems.ts` (cờ "chưa áp dụng").

**Chưa làm ở bước 1, 2** (thuộc bước 3–5): thanh đầu, màn xem mới, "+ Tạo" mới, khung 1920 × 1080, sửa trên khung, 2–4 đáp án.

## 4. Kiểm
| | Viết ở bước | Kiểm |
|---|---|---|
| Đơn vị | 1, 2 | Kiểm bản đang sửa, nhịp lưu |
| Máy chủ | 1 | Quyền, lệch phiên bản, áp dụng, Kiểm duyệt, tệp cũ còn / hết hạn, loại cũ không đổi |
| Trình duyệt | 1: `m12-pdf` · 2: `m12-audio` (viết lại phần nút "Lưu"), `m12-thu-vien` | Mất mạng, hai thẻ, đóng ngang, Thoát |

Code xong thì dừng, đề xuất ba mức test; chỉ chạy khi bạn ra lệnh.

## 5. Rủi ro
- Chạy trên dữ liệu thật: sao lưu trước (thêm cột nên lùi bản app cũ vẫn đọc được bản đang dùng; bản đang sửa thì bản cũ không thấy).
- Giữa bước 2 và bước 3: Audio lưu kiểu mới trong màn cũ, khác các loại khác.
- Hỏng mạng đúng lúc áp dụng: gọi lại không được áp hai lần (kiểm số phiên bản).

## 6. Quyết định (đặc tả chưa nói; đã duyệt theo cột "Đề xuất")
| # | Câu hỏi | Đề xuất |
|---|---|---|
| 1 | Tách máy chủ (bước 1) và app (bước 2) | Tách |
| 2 | "Trình duyệt" khi còn thay đổi chưa áp dụng | Chặn, yêu cầu "Áp dụng" hoặc "Bỏ" trước |
| 3 | "Nhân bản" khi còn thay đổi chưa áp dụng | Chép bản đang dùng |
| 4 | Các loại còn lại (Video, Reading, Hình ảnh, Map tour, Link, HTML) cũng đang bị đè khi hai nơi cùng sửa | Thêm kiểm phiên bản ngay ở bước 1, chỉ báo "bản đã đổi", không đổi cách lưu |
| 5 | Mục có bản đang sửa rồi thành Hệ thống | Bản đang sửa đi theo mục, người được sửa thấy và quyết "Áp dụng" hay "Bỏ" |
