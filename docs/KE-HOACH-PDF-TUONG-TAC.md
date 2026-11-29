# Kế hoạch triển khai: PDF tương tác (mốc 12; chưa có trong SPEC)

Lập 29/11/2026 từ bản `0.12.88` (nhánh `claude/html-resource-deployment-c9b537`). **Đã duyệt 29/11/2026 ("Duyệt theo đề xuất", cả 6 điểm mục 7); chưa code. Việc kế: duyệt đề nghị sửa đặc tả (`LICH-SU.md`), rồi lệnh "code" cho đợt 0.** Bản phác chuẩn: `docs/ban-phac/pdf-tuong-tac.html` (artifact `https://claude.ai/artifact/AUMXHau89kQw3Xkp4KCQvV`, riêng tư, bản 33). Điều đã chốt khi thảo luận: `LICH-SU.md` mục "Thảo luận: PDF tương tác". Quy tắc "Bám bản phác" (`CLAUDE.md`) áp dụng: code đúng bố cục, vị trí, nhãn, điều khiển; chụp từng màn đối chiếu.

**Mục tiêu:** mọi thứ đã vẽ trong bản phác chạy được trong app, trên PDF thật, bằng giao diện Soft Mono của app. Không thêm, không bỏ (danh sách đầy đủ ở Phụ lục A, dùng làm tiêu chí nghiệm thu).

## 1. Hiện trạng mã

| Đã có, dùng lại | Chỗ |
|---|---|
| Loại mục `pdf`: tải tệp (tối đa 50 MB), quyền, khóa, kiểm duyệt, chia sẻ | `server/src/v1/libItems.ts` (`FILE_KINDS.pdf`) |
| Cột `library_items.interactive` (không cần di chuyển dữ liệu), nhân bản chép theo | `sys/0014`, `libShare.ts` |
| Ghi tệp con của mục (media trong phần tương tác) | `checkedInteractive`, `registerAsset` ở `server/src/v1/library.ts` (cách Reading đăng ký `readingFiles`) |
| Trần dung lượng phần tương tác 900 000 byte | `MAX_INTERACTIVE_BYTES`, `src/core/audioKit.ts` |
| Hoàn tác / Làm lại cho màn sửa (Ctrl+Z, Ctrl+Y, gõ liên tục là một bước) | `src/app/editHistory.ts`, dùng ở `ResourceEdit.tsx` |
| Một nút "Lưu", hỏi khi rời màn còn thay đổi, "Xem khi dạy" | `ResourceEdit.tsx` |
| Khung nổi cho Audio / Video / Ảnh, script tô theo giờ, thanh phát | `src/lecture/FloatView.tsx`, `ScriptLines.tsx`, `AudioTrack.tsx` |
| Chiếu toàn màn hình không header, có thanh nổi riêng | `src/app/HtmlPlay.tsx` (tiền lệ: không dựng course tạm) |
| Đường mở theo loại: `FRAME_PATH` (`rd`, `au`, `vd`), `teach()`, `isFramed()` | `src/app/KhoBai.tsx` |
| Tách một trang khỏi PDF | `src/app/readingExtract.ts` (dùng `pdf-lib`, **không vẽ được trang**) |
| Token giao diện app | `src/ui/tokens.css` (`--ui-*`), skill `storycraft-soft-mono` |

| Còn thiếu |
|---|
| **Vẽ trang PDF ra màn hình** và lấy chữ thật kèm tọa độ: chưa có thư viện (`package.json` chỉ có `pdf-lib`) |
| Kiểu dữ liệu, kiểm, chuẩn hóa của phần tương tác PDF (`pdfKit.ts`) |
| Máy chủ: `libItemPatch` và đường đọc / ghi phần tương tác đang chỉ nhận Audio, Video, Reading |
| Màn sửa PDF (canvas trang, 8 công cụ, chọn nhiều, panel 4 nhóm), màn Dạy PDF (camera, bước, bút, trang đôi) |
| Đường `#/pf/<mục>` và nhánh trong `ResourceEdit`, `TeachShell`, `ReviewPreview` |

## 2. Thiết kế

### 2.1 Hai quyết định lớn (cần chốt, mục 7)

**A. Màn Dạy là thành phần riêng, không dựng course tạm.** SPEC §11.7 nói "course tạm hợp lệ schema". Với PDF thì course tạm phải thêm loại đối tượng mới (trang PDF, vùng, camera phóng, bút, trang đôi), tức đổi `course.schema.json`, `formatVersion` 12 → 13, hàm chuyển, và nhét camera / bút vào `Player`. Đề xuất: `PdfPlay` đứng riêng như `HtmlPlay` (đã có tiền lệ, SPEC §16c), dùng lại phần dùng chung (khung nổi, script, thanh phát, theme app). Đây là **chỗ lệch SPEC §11.7**: ghi vào "Đề nghị sửa đặc tả", chờ duyệt. Hệ quả: không đổi schema course, không đổi `formatVersion`.

**B. Vẽ trang bằng `pdfjs-dist`** (Apache-2.0, thư viện của Mozilla), nạp lười (chỉ tải khi mở PDF), tệp worker đi cùng bản build. Đây là **phụ thuộc mới**. Dùng cho: ảnh nền trang, lấy chữ thật (Tìm chỗ trống, bấm vào chữ để Đánh dấu / Che), kích thước và độ xoay trang. Không có phương án nhẹ hơn cho "đúng chữ, đúng chỗ".

### 2.2 Dữ liệu (cột `interactive`, JSON, `v: 1`)

```jsonc
{ "v": 1,
  "pages": [                       // thứ tự trong mảng = thứ tự dạy (đổi thứ tự là đổi mảng)
    { "n": 1,                      // trang trong tệp PDF (đếm từ 1)
      "skip": false,               // bỏ qua khi dạy
      "views": [ { "id": "v_…", "x": 0, "y": 0, "w": 1, "h": 0.3, "lock": false, "hide": false } ],
      "regions": [ { "id": "r_…", "kind": "fill|ring|cover|link|paint",
                     "x": 0, "y": 0, "w": 0, "h": 0,   // tỷ lệ 0–1 theo bề rộng và bề cao trang
                     "step": 1,                          // cùng số = cùng bước
                     "text": "has lived",                // fill: đáp án
                     "shape": "tick|under",              // ring: khoanh là mặc định (bỏ trống)
                     "ok": true,                         // ring, link: đúng (mặc định) / sai
                     "d": "dn|up", "fl": false,          // link: chiều đường chéo, kéo từ phải sang trái
                     "color": "#ef4444",                 // paint
                     "label": "",                        // cover: tên vùng; ring, link: nhãn
                     "lock": false, "hide": false } ],
      "media": [ { "id": "m_…", "kind": "audio|video|image",
                   "x": 0, "y": 0, "w": 0, "h": 0,       // image: khung hotspot; audio, video: điểm đặt nút
                   "file": { "hash": "…", "name": "…", "mime": "…", "size": 0 },
                   "script": { "lines": [ { "t0": 0, "t1": 4, "html": "…" } ] },
                   "lock": false, "hide": false } ] } ] }
```

- **Tọa độ theo tỷ lệ trang** (đã chốt khi thảo luận): không phụ thuộc cỡ màn hình hay độ phân giải vẽ. Bản phác dùng px trên trang 600 × 848; đổi sang tỷ lệ khi chép logic. Cỡ ô S / M / L (18 / 26 / 38 px trên 848) thành 0,021 / 0,031 / 0,045 chiều cao trang; cỡ chữ ô Điền lấy từ chiều cao ô như `fillFs` của bản phác.
- `step` chuẩn hóa liền từ 1 ở mỗi lần đọc (như `normOf`). Thứ tự bước mặc định: trên xuống, trái sang (nút "Sắp lại theo vị trí").
- Vùng nhìn, ô, media thuộc **trang trong mảng**, không thuộc số trang PDF, nên đổi thứ tự trang không làm lệch.
- Kích thước phần tương tác nhỏ (một phiếu 15 trang vài trăm ô khoảng 30–60 KB), nằm trong trần 900 000 byte; script Audio dài thì kiểm lại ở đợt 6.
- "Đổi tệp" PDF: bỏ cả phần tương tác (hỏi trước), như Audio và Video.
- Hàm thuần mới `src/core/pdfKit.ts` (tên không trùng khi bỏ đuôi): kiểu, kiểm, chuẩn hóa, đổi tỷ lệ ↔ px, nhóm bước và dựng chuỗi sự kiện, quy tắc "Tìm chỗ trống" (mục 2.5), kích thước S / M / L, hít cạnh, chọn nhiều, gộp / tách bước, chép / dán. Tất cả viết thuần để kiểm bằng đơn vị.

### 2.3 Máy chủ (không cần di chuyển dữ liệu)

| Việc | Chỗ |
|---|---|
| `libItemPatch` nhận `interactive` cho `pdf` | `libItems.ts` |
| `checkedInteractive`: nhánh `pdf` gọi `checkPdf` (dùng chung với trình duyệt), đăng ký tệp media như `readingFiles` | `library.ts` |
| Đọc / ghi phần tương tác (hiện là của Audio) nhận cả `pdf` | `audio.ts` (`mediaItem`, `partsOf`, `libAudioGet`, `libAudioPut`) |
| Đổi tệp: PDF bỏ phần tương tác | `libItemPatch` |
| Trả `pageCount` không cần: trình duyệt đọc từ tệp | – |

Quyền như Video: ai tạo được mục `pdf` thì tạo và sửa phần tương tác được; chia sẻ, kiểm duyệt, Vô hiệu theo mục. Không có dịch vụ ngoài nào được gọi (OCR để sau, mục 5).

### 2.4 Màn sửa (`PdfEdit`, nhánh trong `ResourceEdit`)

Bố cục theo bản phác, nhãn theo bản phác, tên tiếng Việt như đã duyệt:
- **Đầu màn:** tên tài nguyên, **Hoàn tác / Làm lại** (Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z; `editHistory.ts`; Ctrl+Z trong ô gõ chưa sửa thì dùng hoàn tác của màn, đã gõ thì sửa chữ), **Dạy ▶** (mở từ trang đang soạn), **Lưu** (một nút cho mọi thay đổi, hỏi khi rời màn). Không đưa sang app: nhãn "bản phác", "Dựng lại mẫu", khung "Thử nhanh", nội dung trang mẫu. "Xóa trang này" thành **"Xóa hết ở trang này"** có hộp xác nhận (§8.8) và hoàn tác được.
- **Khối canvas (trái):** thanh công cụ 8 nút (Chọn V, Điền F, Đánh dấu R, Che C, Nối N, Tô màu T, Vùng nhìn W, Ảnh H) + **Tìm chỗ trống** + **Dán đáp án** + nút Trang 1…n; trang PDF ở giữa; dòng gợi ý theo công cụ.
- **Panel (phải), 4 nhóm** (tab có số lượng): **Đáp án** (dải "N ô Điền chưa có đáp án" + "Tới ô đầu", danh sách bước, sửa tại chỗ bằng bấm đúp, Đúng / Sai, ↑ ↓ đổi thứ tự, "Sắp lại theo vị trí"), **Vùng chọn** ("Tự chia theo bài", "Chép sang trang trống", danh sách vùng nhìn, khóa / ẩn từng cái và cả nhóm), **Media** (Audio, Video, Ảnh; panel riêng kiểu đường dẫn `Trang 2 › Audio › tên tệp`), **Trang** (hình thu nhỏ, số bước, số vùng nhìn, con mắt bỏ qua khi dạy, ↑ ↓).
- Quick menu nổi trên ô (nhóm, kiểu đánh dấu, S/M/L, Đúng/Sai, Lật, Cùng bước trước, màu tô, Gộp / Tách bước, Nhân đôi, Xóa), theo `QuickMenu.tsx` và Soft Mono.
- Ô trên màn soạn có nền xanh lơ rất trong (alpha 0,10) và viền mỏng; dấu ✓ và gạch chân có nền nhạt; lúc dạy không nền. Số bước nhỏ 16 px; nút ✕ đỏ chỉ chữ ở góc ô; Nối có số ở điểm đầu, ✕ ở điểm cuối.
- Giao diện dùng token `--ui-*` (không mã màu cứng, `tokens.test.ts` kiểm); chuyển động 150 ms; icon từ `Icon.tsx`; nút chỉ icon dùng `IconButton` có nhãn. Hộp thoại xóa, thông báo "Hoàn tác" theo `overlay.tsx`.
- Tay nắm, khung chọn, nhãn cỡ, đường gióng: theo mục "Thao tác trên canvas" của skill Soft Mono (khung 2 px màu `accent`, tay nắm 10 px).
- Đã lường trước sự khác React so với bản phác: bấm đúp ô Điền dùng `onDoubleClick` thật (bản phác phải tự đo 450 ms vì dựng lại DOM).

### 2.5 Tìm chỗ trống (quy tắc đã chốt khi thử trên phiếu WS-FF-1-8)

Chữ thật lấy từ `getTextContent` của pdf.js. Nhận chuỗi từ **3 gạch dưới liền nhau** (`___`) và `....`. Loại:
a. Dòng Name / Date / Parent / Score ở đầu trang, **chỉ khi trang có tiêu đề "DAILY WORKSHEET"** (trang không có đầu trang thì giữ dòng gạch đầu tiên);
b. "Score ___ / N";
c. chữ gạch dưới trong bài đọc (vỡ thành `_h_o_us_e`);
d. ô trắng đè lên tranh không phải chữ: không nhận, giáo viên kéo tay bằng công cụ Điền.

Các quy tắc này chưa vào SPEC: viết trong đề nghị sửa đặc tả (đợt 0). Chiều cao ô theo cỡ chữ của dòng (× 1,85), co lại nếu dòng trên / dưới sát hơn; bấm thẳng vào từ / dòng để Đánh dấu; Dán đáp án gán theo thứ tự bước.

### 2.6 Màn Dạy (`PdfPlay`, đường `#/pf/<mục>`)

- Toàn màn hình, nền tối theo bộ token app ở chế độ tối (bản phác dùng màu cứng `#0e0e11`; app không được dùng mã màu cứng). Khung sân khấu 16:9 co theo cửa sổ; trang đứng yên, **không kéo, không cuộn phóng** (chốt 29/11/2026).
- **Chế độ xem:** Trang đơn / Trang đôi (phím D; ghép theo các trang có dạy, trang lẻ cuối đứng bên trái; bộ đếm "Trang 1–2/n"); toàn trang (G, 0); phóng vùng nhìn bằng nút Phóng ở góc vùng (cố định, nút ✕ hoặc Esc về toàn trang, Esc lần hai thoát); "Chỉ chiếu nội dung của vùng nhìn" (mặc định bật); "Làm nổi chỗ đang nói" (mặc định tắt). Sang trang luôn mở bằng toàn trang.
- **Bước:** Space / → / PageDown hiện bước tiếp, Backspace / ← / PageUp lùi, mọi thao tác điều khiển hoàn tác được; bước đã hiện tay thì Space bỏ qua; bấm vào đáp án hiện, bấm lần hai ẩn; A hiện hết, Shift+A ẩn hết, Shift+Home về đầu; `, .` / Ctrl+←→ / phím 1–9 đổi trang; trang "bỏ qua" bị bỏ qua cả khi đếm. Điều chỉnh: "Bước x / y" không tính trang bỏ qua.
- **Hiệu ứng đáp án:** Điền hiện đúng chỗ, cỡ chữ khớp; Đánh dấu (khoanh, ✓ / ✗, gạch chân; xanh khi đúng, đỏ khi sai); Che mở ra khi tới bước; Nối vẽ đường; Tô màu bằng nhân (multiply) để thấy chữ bên dưới.
- **Bút tạm:** P bật / tắt, nét đỏ, tự xóa khi sang bước khác, X hoặc nút "Xóa nét", Esc tắt bút trước khi thoát.
- **Media trên phiếu:** Audio (bấm phát / dừng; rê vào khi đang phát thì hiện thanh thời gian, Tạm dừng, Nghe lại, Script; Script mở khung nổi §10.4 nền đen 80 %, bấm dòng phát từ đó, A− A+, toàn màn hình, Esc), Video (khung nổi 16:9 tự phát; mở video thì dừng audio), Ảnh hotspot (phóng to ra màn hình, ✕ hoặc Esc). Đổi trang thì dừng audio. Tái dùng `FloatView`, `ScriptLines`, `AudioTrack`.
- **Thứ tự lớp trên trang (dưới lên):** trang PDF → vùng nhìn (khung cắt hình, nhường chuột cho lớp trên) → đáp án (Che, Điền, Đánh dấu / Nối / Tô) → Ảnh → nút Audio / Video → khung nổi.
- Thanh dưới và phím theo bản phác; thông báo nhanh theo `toast`.

### 2.7 Vẽ trang

- Mỗi trang vẽ bằng `canvas` ở độ phân giải đủ cho **phóng vùng nhìn tới 2,3 lần** (vẽ lại nét hơn khi phóng, bỏ khi rời). Chỉ giữ trang đang xem ± 1 trong bộ nhớ; trang đôi giữ cặp hiện tại và cặp kế.
- Trang khác cỡ, trang xoay (`/Rotate`): tọa độ ô theo tỷ lệ trang đã xoay; thử ở đợt 0.
- PDF có khóa mật khẩu: báo "Tệp PDF có khóa bảo vệ" như `readingExtract.ts`, không soạn được.
- Trang không có chữ thật (ảnh quét): vẫn soạn được bằng tay; nút Tìm chỗ trống báo "Trang này không có chữ để tìm" (OCR để sau, mục 5).

## 3. Rủi ro phải thử trước (đợt 0)

| Rủi ro | Cần chứng minh | Không đạt thì |
|---|---|---|
| `pdfjs-dist` + worker trong bản build Vite và trên hạ tầng triển khai (chính sách nội dung, nạp worker) | Mở PDF mẫu ở bản `dev` và bản build; không lỗi chặn; kích thước tải lười chấp nhận được | Nạp worker từ cùng gốc; xin chỉnh chính sách nội dung |
| Chữ thật: tọa độ `____` khớp ô ở nhiều kiểu phiếu | Trên phiếu thật (WS-FF-1-8) đạt số ô như phép thử (trang 1: 12, trang 5: 4, trang 11: 16, trang 15: 19) | Hạ độ tin: đề nghị, giáo viên kéo tay |
| Phóng vùng nhìn 2,3× vẫn nét, không giật, không hết bộ nhớ (máy lớp yếu) | Phiếu 15 trang, chuyển trang liên tục, phóng ra vào | Giảm độ phân giải cơ sở, chỉ vẽ lại khi dừng |
| Tỷ lệ tọa độ đúng với trang khác cỡ hoặc xoay | Hai tệp thử (A4, Letter, một trang xoay 90°) | Lưu kèm kích thước trang tham chiếu |
| Phím tắt không đụng phím của app / trình duyệt (Ctrl+A, Ctrl+D, Ctrl+C/V trên màn soạn; D, G, A, P, X, 1–9 khi dạy) | `preventDefault` đúng chỗ, không đụng ô nhập | Đổi phím, ghi bản phác |
| Khung nổi, script, thanh phát dùng lại được ngoài course | Mở Audio / Video của phiếu trong `PdfPlay` | Tách phần dùng chung khỏi `Player` (mốc 13) |

## 4. Các đợt (mỗi đợt một lệnh "code", tăng phiên bản)

| Đợt | Làm | Xong khi | Kiểm | Cỡ |
|---|---|---|---|---|
| **0. Thử nền** | Thêm `pdfjs-dist`; trang mở được ở màn tối thiểu; vẽ nét theo vùng nhìn; lấy chữ + tọa độ; thử phiếu thật | Bốn rủi ro đầu của mục 3 có kết luận | Đơn vị, trình duyệt | Nhỏ |
| **1. Dữ liệu, máy chủ** | `pdfKit.ts`, `checkPdf`, nhánh `pdf` ở `libItemPatch` / `checkedInteractive` / đọc ghi; đổi tệp bỏ phần tương tác | Quyền đúng từng vai; dữ liệu sai bị từ chối; nhân bản giữ phần tương tác | Đơn vị, máy chủ | Vừa |
| **2. Màn sửa: nền** | `PdfEdit`: trang, 5 loại ô (Điền, Đánh dấu, Che, Nối, Tô), Chọn / dời / đổi cỡ, Quick menu một ô, Đáp án tab, Hoàn tác / Làm lại, Lưu, ✕ nhanh, khóa / ẩn, nền ô | Soạn được một trang đủ 5 loại, Lưu, mở lại còn nguyên | Đơn vị, trình duyệt | Lớn |
| **3. Màn Dạy** | `PdfPlay`, `#/pf`, camera, bước, đáp án, vùng nhìn + Phóng, trang đơn / đôi, bỏ qua trang, phím, bút, Hiện hết | Dạy được phiếu đã soạn; đúng thứ tự, đúng hiệu ứng, lùi được | Đơn vị, trình duyệt | Lớn |
| **4. Vùng nhìn và công cụ tìm** | Vùng nhìn (kéo, tay nắm, hít cạnh, khóa, Tự chia theo bài, Chép sang trang trống); Tìm chỗ trống; Dán đáp án; bấm vào chữ để Đánh dấu / Che; Sắp lại theo vị trí | Khớp phép thử trên phiếu thật | Đơn vị, trình duyệt | Vừa |
| **5. Nhóm ô và chỉnh nhanh** | Chọn nhiều (khung kéo, Shift, Ctrl+A), Quick menu nhóm, Ctrl+C / V / D, Gộp / Tách bước, kiểu Đánh dấu nhớ lần chọn, S / M / L, bấm đúp gõ đáp án, ô nhiều dòng, màu tô | Mọi phép chọn nhiều và hoàn tác đúng | Đơn vị, trình duyệt | Vừa |
| **6. Trang và media** | Tab Trang (thu nhỏ, bỏ qua, đổi thứ tự); Audio, Video, Ảnh hotspot (tải tệp, panel riêng, script, khung nổi lúc dạy) | Media chạy lúc dạy, dừng khi đổi trang; tệp đăng ký vào kho mục | Đơn vị, máy chủ, trình duyệt | Lớn |
| **7. Nghiệm thu** | Test mức 3; **đối chiếu bản phác từng màn** (Phụ lục A); xem tay trên phiếu thật; sáng / tối; 1280 và 1440 | Mọi dòng Phụ lục A đạt hoặc có ghi chú lệch | Mức 3, tay | Vừa |

- Đợt 2–3 có thể chung một lần "code" nếu thấy nhanh; đợt 0 phải chạy riêng trước.
- Trước khi vào đợt 1: viết **đề nghị sửa đặc tả** (một mục "PDF" trong §11.7: dữ liệu, màn sửa, màn Dạy, quy tắc Tìm chỗ trống, các chỗ lệch §11.7 / §8.8) và chờ duyệt. Không tự sửa `SPEC.md`.
- Phiên bản: `0.12.89` (đợt 0) trở đi, mỗi lần "code" tăng một.

## 5. Ngoài phạm vi (ghi lại, làm sau)

- **OCR** cho PDF dạng ảnh: miễn phí, chạy trong trình duyệt, chỉ là gợi ý đánh dấu "chưa kiểm", sửa được (đã chốt hướng; bản phác không giả lập). Cần quyết riêng về dữ liệu ngôn ngữ (nạp từ đâu, offline) và chính sách mạng.
- Học sinh làm trên máy, nộp, chấm; xuất PDF có / không đáp án; sự kiện học tập, công cụ trình chiếu §10.3 và Live (mốc 13–14) trong `PdfPlay`.
- Gộp phím clicker, ưu tiên bút tạm so với công cụ khác của §10.3.

## 6. Kiểm thử

- **Đơn vị** (`src/core/pdfKit.test.ts`): kiểm / chuẩn hóa dữ liệu, tỷ lệ ↔ px, bước (gộp, tách, sắp lại, `normOf`), chuỗi sự kiện và Space / Backspace / bấm hai lần, trang đôi (ghép cặp, trang bỏ qua), Tìm chỗ trống (các quy tắc a–d trên văn bản mẫu), hít cạnh, chọn nhiều, chép / dán.
- **Máy chủ** (`server/test/m12-pdf.test.ts`): quyền theo vai, từ chối dữ liệu sai, đăng ký tệp media, đổi tệp bỏ phần tương tác, nhân bản.
- **Trình duyệt** (`e2e/m12-pdf.spec.ts`, cổng riêng): PDF thử **do ca kiểm tự tạo bằng `pdf-lib`** (có `____`, tiêu đề DAILY WORKSHEET, dòng Name / Date / Score); soạn đủ 5 loại ô, vùng nhìn, trang; Lưu, mở lại; Dạy: bước, phóng, trang đôi, bút, media. Không commit tệp phiếu thật của người dùng.
- Chưa tự kiểm được, cần xem tay: độ nét khi phóng ở máy chiếu, cảm giác kéo / hít cạnh, sáng / tối, phiếu thật nhiều kiểu.
- Chạy theo mức của `CLAUDE.md`: sau mỗi đợt đề xuất ba mức; đợt 7 chạy mức 3.

## 7. Cần người dùng chốt

1. **Màn Dạy riêng, không dùng course tạm** (mục 2.1A), ghi vào đề nghị sửa đặc tả là chỗ lệch §11.7. Đề xuất: đồng ý.
2. **Thêm `pdfjs-dist`** (mục 2.1B). Đề xuất: đồng ý.
3. **PDF chưa có phần tương tác:** "Dạy" mở `PdfPlay` (chỉ trang, không bước) còn "Xem" vẫn mở thẻ mới như cũ? Đề xuất: đúng như vậy.
4. **✕ xóa nhanh trên ô** (có thông báo Hoàn tác) thay hộp xác nhận §8.8: giữ theo bản phác? Đề xuất: giữ, ghi vào đề nghị sửa đặc tả. "Xóa hết ở trang này" vẫn hỏi.
5. **Nền màn Dạy:** dùng token app ở chế độ tối thay màu cứng của bản phác? Đề xuất: đồng ý.
6. **Cách code:** đề xuất code đợt 0, báo kết quả thử, rồi viết đề nghị sửa đặc tả; duyệt xong code đợt 1–6 liên tiếp, sau đó test mức 3. Cách khác: duyệt từng đợt.
7. **Còn mở từ bản phác** (không chặn đợt 0): Che có theo S / M / L không; nên giữ hai tay nắm hai đầu đường Nối không; sửa hai ghi chú OCR ("Nhận chữ lại", "gõ sửa chữ") ở `LICH-SU.md`; chuyện nhúng Canva.

## Phụ lục A. Danh mục nghiệm thu: mọi thứ trong bản phác

**Soạn (màn sửa)**
1. Công cụ: Chọn V, Điền F, Đánh dấu R, Che C, Nối N, Tô màu T, Vùng nhìn W, Ảnh H; giữ công cụ sau khi vẽ; dòng gợi ý theo công cụ.
2. Điền: bấm chỗ trống hoặc kéo khung, gõ đáp án, Enter / Tab sang ô kế, bấm đúp sửa; cỡ mặc định S (18); ô cao từ 36 px nhiều dòng (Shift+Enter, chữ co tối thiểu 11 px); ô vẽ tay giữ đúng khung.
3. Đánh dấu: khoanh / ✓ (✗ khi Sai) / gạch chân; kiểu vừa chọn được nhớ; bấm từ, kéo qua nhiều từ; mặc định **đúng** (xanh), nút ✗ Sai; mặc định cỡ S giữ tâm dòng.
4. Che: bấm đoạn hoặc kéo khung, tên vùng; lúc dạy Space mở ra.
5. Nối: kéo điểm đầu → điểm cuối; mặc định đúng; Đúng / Sai, Lật chiều chéo, Cùng bước trước; số bước ở điểm đầu, ✕ ở điểm cuối; ô đổi cỡ góc bị ẩn; kéo tay đường ngắn.
6. Tô màu: bảy màu, đổi ở Quick menu, tô bằng nhân.
7. Chọn nhiều (khung kéo, Shift + kéo trên vùng nhìn chưa khóa, Shift + bấm, Ctrl+A); kéo cả nhóm; Quick menu nhóm (S/M/L, Đúng, Sai, Gộp một bước, Tách từng bước, Nhân đôi, Xóa); Ctrl+C / V (cả sang trang khác) / D; Delete.
8. Cỡ S / M / L (18 / 26 / 38), nhớ cỡ cho ô mới; đổi cỡ giữ tâm.
9. Hoàn tác / Làm lại, kể cả mọi thao tác xóa; Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z; hành vi trong ô gõ.
10. Nền xanh lơ mờ cho ô Điền, nền cho ✓ / gạch chân (đỏ nhạt khi Sai).
11. Số thứ tự bước nhỏ; nút ✕ đỏ chỉ chữ ở góc ô (không ở ô khóa).
12. Tìm chỗ trống (quy tắc a–d), Dán đáp án (hộp thoại, mỗi dòng một đáp án), Tab sang ô kế.
13. Vùng nhìn: kéo khung, bấm một phần để tạo, tay nắm bốn cạnh, dời tự do, hít cạnh (7 px, đường gióng), nhãn "Vùng nhìn N" và ổ khóa cùng hàng, khóa (trong suốt, chỉ còn viền, không chọn / kéo / xóa), chip "Vùng nhìn" mờ khi khóa; Tự chia theo bài; Chép sang trang trống.
14. Ảnh hotspot: kéo khung hoặc "+ Ảnh", panel tải ảnh. Audio, Video: nút kéo đặt chỗ, panel riêng, Tải lên (đọc thời lượng thật), Script (Tạo script, Xóa script).
15. Khóa / Ẩn: mọi mục và nhóm; ẩn chỉ tác dụng lúc soạn; mục khóa không xóa được, "Xóa hết" giữ mục khóa.
16. Panel 4 nhóm có số lượng; chọn trên trang thì panel tự chuyển nhóm; dải "N ô Điền chưa có đáp án" + "Tới ô đầu"; sửa đáp án tại chỗ bằng bấm đúp; Sắp lại theo vị trí; ↑ ↓ đổi bước.
17. Tab Trang: hình thu nhỏ, số bước, số vùng nhìn, bỏ qua khi dạy, ↑ ↓ (hoàn tác được); mỗi trang giữ dữ liệu riêng.
18. Dạy ▶ mở từ trang đang soạn.

**Dạy**
19. Space / → / PageDown, Backspace / ← / PageUp, `, .`, Ctrl+←→, 1–9, G, 0, A, Shift+A, Shift+Home, D, P, X, Esc (từng tầng).
20. Toàn trang, nút Phóng ở góc vùng, ✕ ở góc vùng đang phóng, cố định khi phóng, "Chỉ chiếu nội dung của vùng nhìn", "Làm nổi chỗ đang nói".
21. Trang đơn / Trang đôi (D), trang đứng yên, bộ đếm "Bước x / y" và "Trang a–b/n", bỏ qua trang.
22. Bấm đáp án hiện / ẩn; bấm trong trang đôi tính đúng trang; Space giữ chế độ xem (toàn trang vẫn toàn trang; đang phóng thì ở lại nếu đáp án nằm trong vùng).
23. Bút tạm (nét đỏ, tự xóa khi sang bước khác, X, Esc).
24. Audio (thanh phát, Script khung nổi), Video (khung nổi 16:9), Ảnh (phóng to); đổi trang dừng audio; mở video dừng audio.
25. Hết phiếu: dòng "Hết phiếu · Backspace để lùi, Shift+Home để dạy lại".
