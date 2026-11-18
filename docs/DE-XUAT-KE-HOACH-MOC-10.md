# Đề xuất kế hoạch triển khai mốc 10 · Thư viện mẫu và tài nguyên

**Trạng thái:** bản 1, **chờ duyệt** (18/11/2026, phiên 26). Chưa code. Mốc 10 chỉ bắt đầu khi mốc 9 được duyệt đóng (sau đợt 4).

**Căn cứ:** `KE-HOACH-DUNG.md` khối "Mốc 10"; `SPEC.md` 6.6, 8.9, 11.2, 11.4, 11.6, 12.2, 12.3; `KIEN-TRUC.md` mục 3, 4.2, 4.3; mã `core/types.ts`, `app/commands.ts`, `app/taskOps.ts`, `app/CardLibrary.tsx`, `app/BlockPicker.tsx`, `app/TaskTemplateGrid.tsx`.
**Nền hồi quy:** `0.9.3` xanh (đơn vị 503/503, máy chủ 15/15, trình duyệt 503/503).

**Mục tiêu:** lắp bài từ mẫu nhanh nhất; thay nội dung mà không phải sửa từng đối tượng.

---

## 1. Hiện trạng (đã dò mã)

| Phần | Đã có | Còn thiếu |
|---|---|---|
| Dữ liệu mẫu | `Template { id, name, kind, objects }`, `kind` ∈ `block`, `contentCard`, `quizCard`, `task`; nằm trong `course.templates` | Ô thay, thẻ, loại slide, loại đối tượng khối nổi / FreeQuiz; mẫu không mang theo tài nguyên |
| Mẫu có sẵn | 7 mẫu Task (mốc 7); mẫu Content Card / Quiz Card theo dạng (thư viện card); 7 mẫu Block | Chưa đủ 20 mẫu phủ 6 loại; chưa có ô thay |
| Mẫu của tôi | Lưu Block, card, Task; ghi vào course **và** bộ nhớ cá nhân (`readPref('templates')`, bộ nhớ trình duyệt dạng khóa / giá trị) | Tài nguyên của mẫu không đi theo khi dùng ở course khác; bộ nhớ khóa / giá trị dễ đầy khi mẫu có ảnh |
| Thư viện | 3 lối vào riêng: thư viện card, ô chọn Block, lưới mẫu Task | Một thư viện chung có tìm kiếm theo tên / loại / thẻ; kéo thả vào màn thao tác |
| Tài nguyên (§11.6) | `course.library` + `asset:<id>` | Panel thư viện, xem nơi dùng, đổi tên, xóa không dùng, gộp tệp trùng |
| Xuất / nhập (§11.2) | Cả course (`core/io.ts`) | Task; Mẫu của tôi |
| Ctrl K (§8.9) | Chưa có | Toàn bộ |
| Liên kết hai chiều (§12.2) | Bấm card → Panel nhảy đúng mục (mốc 6–7, 8.5.1) | Cần rà đủ 4 ý của §12.2 cho mọi loại đối tượng |
| Sửa Task bằng code (§12.3) | Chưa có | Toàn bộ |

---

## 2. Cấu trúc dữ liệu (đổi schema: `formatVersion` 9 → 10)

### 2.1. Mẫu
```ts
interface Template {
  id: string;
  name: string;
  kind: 'block' | 'contentCard' | 'quizCard' | 'object' | 'task' | 'slide';
  objects?: Obj[];          // block, card, object, task: cây đối tượng (như hiện nay)
  slide?: { layers: Layer[]; triggers: Trigger[]; vars?: Slide['vars'] }; // kind = "slide"
  slots?: Slot[];           // ô thay (mục 2.2)
  tags?: string[];          // thẻ để tìm
  assets?: Record<string, Asset>; // tài nguyên mẫu dùng, chỉ có khi mẫu nằm ngoài course
}
```
- `kind = "object"` (mới): mọi mẫu một đối tượng không phải card và không phải Block bố cục: Icon Note, Hình phóng to, Video xem nhanh, FreeQuiz… Thư viện lọc "loại" theo `type` của đối tượng gốc nên không cần thêm một `kind` cho từng loại.
- `kind = "slide"` (mới): cả slide (layer, trigger, biến). Chèn = thêm slide mới sau slide đang mở, mọi id đổi mới.
- Giữ nguyên 4 `kind` cũ nên course cũ không phải chuyển dữ liệu mẫu. Hàm chuyển 9 → 10 chỉ đổi số bản.
- **Mẫu có sẵn của app không nằm trong course**: là tệp dữ liệu trong mã (`src/app/mau/*.json`), nhỏ, không có tài nguyên nhúng (ảnh mẫu là ô thay để trống, hiện khung chờ).

### 2.2. Ô thay
```ts
interface Slot {
  id: string;
  label: string;                   // "Câu hỏi 1", "Ảnh minh họa"…
  kind: 'text' | 'image' | 'audio' | 'answers';
  target: { obj: string; field: string }; // id đối tượng trong mẫu + trường cần điền
  hint?: string;                   // gợi ý hiện trong ô điền
}
```
- `field` lấy từ **danh sách cố định theo loại đối tượng** (ví dụ Text: `text`; Hình: `img`; Audio: `src`; Content Card: `title`, `body`, `img`; Quiz Card: `q:<n>`, `answers:<n>`). Không dùng đường dẫn tự do để tránh trỏ sai khi đổi cấu trúc.
- `answers` = danh sách đáp án của một câu kèm dấu đúng; bảng điền hiện như danh sách dòng (thêm / bớt dòng, tích đúng).
- Ô để trống thì giữ nội dung mẫu.

### 2.3. Tài nguyên dùng chung một lần (§11.6)
- Thêm khóa băm `hash` (SHA-256 của nội dung) vào `Asset`. Nhập ảnh / âm / video, chèn mẫu hay nhập Task mà trùng `hash` thì dùng lại `library[id]` đang có.
- Cách băm trùng với tên tệp R2 `assets/<sha256>` (`KIEN-TRUC.md` 4.3), nên mốc 11 không đổi dạng.
- Course cũ: hàm chuyển 9 → 10 tính `hash` cho tài nguyên nhúng và gộp các bản trùng (đối tượng trỏ về một `id`).

### 2.4. Nơi lưu Mẫu của tôi
- Chuyển từ bộ nhớ khóa / giá trị sang **IndexedDB** (kho `templates`), mỗi mẫu kèm `assets` của nó. Lần đầu mở bản mới thì tự chép mẫu cũ sang.
- Giữ hành vi hiện có: lưu mẫu thì ghi vào course **và** thư viện cá nhân; thư viện hiện mẫu của course trước, rồi mẫu cá nhân chưa có trong course.
- Đề nghị bổ sung `KIEN-TRUC.md` 4.2 cho mốc 11: bảng `templates(id, scope, owner_id, kind, name, tags, data, updated_at)`, `scope` ∈ `teacher`, `school`, `company` (giống `assets`). Ghi vào "Đề nghị sửa đặc tả", không tự sửa.

---

## 3. Các đợt

Mỗi đợt một lệnh "code", số bản `0.10.<n>`. Mỗi đợt có kiểm trình duyệt cho tiêu chí của đợt; lần "chạy test" chạy lại toàn bộ hồi quy.

| Đợt | Bản | Nội dung | Kiểm chính |
|---|---|---|---|
| 1 | `0.10.1` | **Dữ liệu:** schema `formatVersion` 10 (mục 2), hàm chuyển 9 → 10 (băm, gộp tài nguyên trùng), cập nhật `khoa-schema.json`, `course-mau.json`; Mẫu của tôi sang IndexedDB, mẫu kèm tài nguyên | Đơn vị: chuyển dữ liệu, gộp trùng, mẫu cá nhân dùng ở course khác đủ ảnh |
| 2 | `0.10.2` | **Ô thay:** chèn mẫu có `slots` thì hiện hộp "Điền nội dung" (một cột ô theo thứ tự, Tab đi tiếp, Enter cuối = Xong, "Bỏ qua" = giữ nội dung mẫu); áp vào qua `edit`, cả lần chèn là **một bước hoàn tác**. Khi "Lưu vào Mẫu của tôi": app tự đề xuất ô thay từ mọi chữ / ảnh / âm / đáp án trong cây, người dùng bỏ tích ô không cần, đặt tên ô | Trình duyệt: chèn, điền, hoàn tác; lưu mẫu kèm ô thay rồi dùng lại |
| 3 | `0.10.3` | **Thư viện mẫu chung:** một hộp "Thư viện mẫu" gồm cột loại (Tất cả, Slide, Task, Content Card, Quiz Card, Đối tượng, Block), ô tìm (tên, thẻ), hai nhóm "Mẫu có sẵn" / "Mẫu của tôi"; ảnh thu nhỏ vẽ thật theo theme của course (cách của `CardThumb`); kéo thả vào màn thao tác hoặc Enter để chèn; đổi tên, gắn thẻ, xóa (hỏi) Mẫu của tôi. Ba lối vào cũ (nút card, "+ Block", "+ Task") mở hộp này đã lọc đúng loại | Trình duyệt: tìm, lọc, kéo thả, bàn phím; mỗi lối vào cũ vẫn đúng số bước |
| 4 | `0.10.4` | **22 mẫu có sẵn** (mục 4), có ô thay | Trình duyệt: mỗi loại chèn + điền một mẫu; số bước "mẫu Task" ≤ 3 thêm vào `so-buoc-toi-da.json` |
| 5 | `0.10.5` | **Thư viện tài nguyên (§11.6):** Panel "Thư viện" của course: lưới ảnh / âm / video, tải lên, đổi tên, "Nơi dùng" (danh sách đối tượng; bấm thì nhảy tới), xóa tài nguyên không dùng (hỏi, liệt kê), nút "Xóa mọi tài nguyên không dùng" (hỏi, nêu số lượng) | Trình duyệt: nơi dùng đúng, xóa có hỏi, không xóa được tài nguyên đang dùng |
| 6 | `0.10.6` | **Xuất / nhập (§11.2):** xuất Task (layer Task, đối tượng, layer phụ, trigger trong Task, tài nguyên dùng tới) thành tệp `.task.json`; nhập vào Layer Bài học bất kỳ (cuối danh sách, đổi mọi id, gộp tài nguyên trùng); xuất / nhập Mẫu của tôi (một hoặc nhiều mẫu, tệp `.mau.json`). Nhập kiểm `formatVersion` và cấu trúc, lỗi thì báo rõ, không đụng course | Trình duyệt: xuất Task → nhập bài khác: id mới, ảnh / âm hiện đủ, trigger chạy |
| 7 | `0.10.7` | **Ô lệnh nhanh Ctrl K (§8.9):** ô nổi giữa màn; tìm **lệnh** (chèn đối tượng, căn, thêm Task, mở thư viện…), **nơi** (đối tượng, slide, Task theo tên) và **mẫu** ("Mẫu: Reading…"); mũi tên chọn, Enter làm / nhảy tới, Esc đóng. Lệnh lấy từ danh sách lệnh sẵn có của thanh công cụ và quick menu, không viết lệnh mới | Trình duyệt: mỗi nhóm kết quả; chèn mẫu bằng Ctrl K ≤ 3 bước |
| 8 | `0.10.8` | **Liên kết hai chiều (§12.2):** rà đủ 4 ý cho mọi loại đối tượng, chỉ bổ sung chỗ thiếu (danh sách chỗ thiếu ghi ở đầu đợt). **Sửa Task bằng code (§12.3):** chế độ "Code" với thẻ Nội dung (JSON, kiểm cấu trúc + `asset:` tồn tại, báo dòng / khóa sai) và Trình bày (CSS trong khung Task, chỉ biến theme, cấm `@import`, `url()`, `position: fixed / sticky`, `!important`; dòng vi phạm bị bỏ và báo); áp dụng qua `edit` | Trình duyệt: JSON sai không áp; CSS cấm bị bỏ; hoàn tác được |

**Đợt 9 (tay):** giáo viên dựng lại bài mẫu chuẩn của mốc 9 **bằng mẫu**, so số bước và thời gian với số đo `DO-BUOC-MOC-9.md`. Rồi duyệt đóng mốc 10.

---

## 4. 22 mẫu có sẵn (đề xuất, phủ 6 loại)

| Loại | Mẫu | Ô thay chính |
|---|---|---|
| **Slide** (3) | Bìa bài học | Tên bài, ảnh nền |
| | Giới thiệu từ vựng (4 thẻ) | 4 × (từ, ảnh, âm) |
| | Tổng kết | Tiêu đề, 3 ý |
| **Task** (7) | 7 mẫu mốc 7 (Tự do, Reading, Listening, True / False, Điền chỗ trống, Nối cặp, Quiz tính điểm) **thêm ô thay** | Theo nội dung từng mẫu |
| **Content Card** (3) | Ảnh + đoạn văn; Từ mới (từ, nghĩa, ảnh, âm); Hai cột so sánh | Chữ, ảnh, âm |
| **Quiz Card** (4) | Chọn 1 có ảnh; Đúng / Sai 3 câu; Điền từ; Ghép ảnh – chữ | Câu hỏi, đáp án |
| **Đối tượng khối nổi** (3) | Icon Note; Hình phóng to; Video xem nhanh | Chữ / ảnh / video của khối nổi |
| **FreeQuiz** (2) | Chọn đáp án trên ảnh; Sắp xếp | Ảnh, đáp án |

Mẫu chỉ ghép từ đối tượng và card **đã có** (như nguyên tắc mẫu hệ thống mốc 7), không thêm dạng card mới.

---

## 5. Nguyên tắc chung áp cho mốc này
- **Một chạm trong giờ học:** mốc 10 chỉ có việc trước giờ, không thêm thao tác trong giờ.
- **Dữ liệu cá nhân:** không thu dữ liệu học sinh. Mẫu và tài nguyên của giáo viên lưu trên máy (IndexedDB), chỉ người dùng máy đó thấy, còn tới khi họ xóa.
- **Trợ năng:** hộp thư viện, hộp điền ô thay, Ctrl K dùng được hoàn toàn bằng bàn phím (kéo thả có thay thế là Enter); nút chỉ có icon có nhãn.
- **Hiệu năng:** ảnh thu nhỏ vẽ khi cuộn tới (không vẽ cả 22 + Mẫu của tôi một lúc); mở thư viện không chậm hơn thư viện card hiện nay.
- **Số bước:** thêm vào `so-buoc-toi-da.json`: "mau-task" (chèn mẫu Task tới lúc điền ô đầu) ≤ 3, "ctrl-k-mau" ≤ 3. Các số cũ không được tăng.

---

## 6. Tự quyết đề nghị (ghi `LICH-SU.md` khi duyệt)
- **T1.** Một `kind = "object"` cho mọi mẫu một đối tượng (khối nổi, FreeQuiz…), lọc theo `type` đối tượng gốc; thêm `kind = "slide"`. Lý do: ít loại, không phải đổi schema mỗi khi có đối tượng mới.
- **T2.** Ô thay trỏ `obj` + `field` theo danh sách cố định, không dùng đường dẫn tự do. Lý do: kiểm được bằng schema, khó trỏ sai.
- **T3.** Mẫu có sẵn nằm trong mã, không trong course; ảnh thu nhỏ vẽ thật theo theme thay vì ảnh chụp sẵn. Lý do: "mẫu theo theme của course" và không phải lưu ảnh.
- **T4.** Gộp tài nguyên trùng bằng SHA-256 nội dung, trùng với cách đặt tên R2. Lý do: §11.6 "chỉ lưu một lần" và mốc 11 không đổi dạng.
- **T5.** Ô thay của Mẫu của tôi do app tự đề xuất, người dùng bỏ tích. Lý do: không bắt người dùng hiểu "ô thay" mới lưu được mẫu.
- **T6.** Một hộp Thư viện mẫu chung; 3 lối vào cũ giữ nguyên chỗ, chỉ mở hộp đã lọc. Lý do: điều kiện "không mất tính năng" và không làm tăng số bước đã đo ở mốc 9.

---

## 7. Còn cần chủ sản phẩm chốt
- **Q1. Ô thay của Mẫu của tôi:** đồng ý T5 (app đề xuất, người dùng bỏ tích)? Hay mẫu người dùng **không** có ô thay ở mốc này (chỉ mẫu có sẵn có)? Đề xuất: T5.
- **Q2. Danh sách 22 mẫu** ở mục 4: thêm / bớt / đổi mẫu nào? Đặc biệt 3 mẫu slide.
- **Q3. Thẻ:** mẫu có sẵn có thẻ cố định (môn, kỹ năng: "từ vựng", "nghe", "đọc"…); người dùng gắn thẻ tự do khi lưu Mẫu của tôi (ô gõ, cách bằng dấu phẩy). Đồng ý?
- **Q4. Phạm vi:** giữ §12.2 và §12.3 ở đợt 8 của mốc này, hay tách sang mốc sau để mốc 10 gọn (6 đợt + đợt tay)? Đề xuất: giữ, làm cuối; nếu đợt 1–7 kéo dài thì tách.
- **Q5. Gộp tài nguyên trùng ở course cũ** khi chuyển 9 → 10: tự gộp không hỏi (an toàn vì nội dung giống hệt)? Đề xuất: tự gộp, ghi số đã gộp vào thông báo mở bài.
