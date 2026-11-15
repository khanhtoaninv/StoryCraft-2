# Đề xuất kế hoạch triển khai mốc 7 · Layer Bài học và Task (kiến trúc H)

**Trạng thái:** đã duyệt (15/11/2026) và **đã đưa vào `KE-HOACH-DUNG.md`** (khối Mốc 7). Tệp này là kế hoạch chi tiết từng đợt, dùng khi code.
**Căn cứ:** `docs/DE-XUAT-LAYER-TASK-H.md` (đặc tả H, đã duyệt tạm), và lần kiểm H trên bản sao của app (schema, runtime, trình soạn thật) ngày 15/11/2026.
Ký hiệu: § = mục của đặc tả H (Phần B = mục 6 mới, Phần C = các mục khác của `SPEC.md`).

---

## 1. Điều kiện bắt đầu
1. **Mốc 6 còn nợ test.** `NHAT-KY.md` ghi bản `0.6.26` đã code, **chưa chạy test**. Trước khi code mốc 7 PHẢI chạy bộ kiểm hiện có (vitest, Playwright) và xử lý kiểm đỏ của mốc 6, để biết hồi quy mốc 7 so với nền nào.
2. **Cập nhật `SPEC.md` lên 1.5** theo đặc tả H (đã được duyệt). Làm ở bước đóng phiên này, không để lệch giữa mã và đặc tả.
3. Nhánh làm việc: tạo từ `main` sau khi gộp phiên này.

## 2. Nguyên tắc triển khai
- Chia **6 đợt** (mục 4–8). Mỗi đợt là một lần lệnh "code" của bạn: code xong → typecheck, lint, prettier → **dừng**, báo "đã code, chưa chạy test", chờ lệnh "chạy test". Kiểm đơn vị / trình duyệt được **viết cùng đợt** nhưng chưa chạy trước lệnh.
- Số phiên bản `0.7.n`, n = số lần lệnh "code" của mốc 7 (đợt 1 → `0.7.1`…). Hiện số này trên thanh trên như cũ.
- Mọi thay đổi dữ liệu đi qua `store.edit` (§1.4); hoàn tác / làm lại đúng ở mọi lệnh mới.
- Đợt sau chỉ bắt đầu khi đợt trước đã chạy test xanh (hoặc bạn cho đi tiếp).
- Đổi cấu trúc dữ liệu: cập nhật `course.schema.json`, `formatVersion` 4, hàm chuyển 3 → 4, ghi `NHAT-KY.md` (đợt 1).
- Mỗi đợt ghi vào `NHAT-KY.md`: đã làm, chưa làm, chỗ tự quyết.

## 3. Bản đồ thay đổi theo tệp

| Khu | Tệp | Việc |
|---|---|---|
| Lõi dữ liệu | `core/types.ts` | `LayerKind` thêm `task`; `Layer.parent`, `Layer.task`; `lesson` cấu trúc mới; bỏ `Obj.task`; `FORMAT_VERSION` 4 |
| | `core/layerKinds.ts` (mới) | Sổ đăng ký kiểu layer (§6.2) |
| | `docs/schema/course.schema.json` | `kind` thêm `task`, khóa `parent`, khối `task`, `lesson` mới; bỏ định nghĩa `task` cũ; `formatVersion` 4 |
| | `core/migrate.ts` | `v3to4` (§2.1) |
| | `core/validate.ts` | Kiểm bất biến (§6.4) cạnh `duplicateId` |
| | `core/courseOps.ts` | `tasksOf`, `lessonOf`, `boxOf`, `newLesson`, `newTask`, `cloneLayerTree`, `deleteLayerImpact`, mẫu Task hệ thống |
| | `core/storage.ts` | `NoteStorage` (Take note), bản IndexedDB và bản bộ nhớ |
| | `core/store.ts` | `gotoLayer(id, { carry })` giữ đối tượng cùng tên và phần |
| Trình dạy | `player/runtime.ts` | `run.cur`, luật `slot`, `openTask`, `enterTask` / `leaveTask`, "Khi mở lại" mặc định, đóng khung nổi khi đổi Task, lệnh Task |
| | `player/Player.tsx` | Vẽ layer bài học qua `LessonView`; khung nổi giới hạn trong khung bài học |
| | `lecture/LessonView.tsx` (mới) | Khung chung: menu trái, menu phải, tên bài, ✕, Focus, thanh Task |
| | `lecture/FloatView.tsx`, `player/Zoom.tsx` | Thêm vùng giới hạn (bounds); toàn màn hình vẫn là cả màn hình |
| | `lecture/SlideView.tsx` | Bỏ `rootObjects` tạm của layer bài học; `box` cho `lesson` và `task` |
| | `lecture/card/QuizView.tsx` | Nhận cờ Hiện đáp án từ cấp Task |
| Trình soạn | `app/Sidebar.tsx` | Cây lồng Task dưới bài học, kéo thả trong cùng cha |
| | `app/commands.ts` | `cloneSlide` đổi lại `parent`; `addLayer` theo sổ; `addTask`; `duplicateLayer` / `deleteLayer` / `moveLayer` mới; `setLessonFrame`; áp / lưu mẫu Task; bỏ lọc `o.task` (dòng 183) |
| | `app/Panel.tsx`, `PanelInteract.tsx` | Nhãn `KIND` theo sổ; Panel layer bài học, Task, Take note, Lesson plan; bật hành động `openTask` (dòng 575) |
| | `app/Stage.tsx` | Vẽ và chọn trong khung bài học khi soạn; bấm menu để đổi Task |
| | `app/Toolbar.tsx`, `shortcuts.ts` | "Layer mới ▾" theo sổ; Alt + ↑ / ↓ |
| Giao diện | `lecture/themes/*.json`, `docs/theme-mac-dinh.json` | Token `lesson.focusDim`, họa tiết nền |
| Dữ liệu mẫu | `docs/vi-du/course-mau.json`, `course-thu-nghiem.json` | Chuyển sang bản 4 (đợt 1) |
| Kiểm | `src/**/*.test.ts`, `e2e/m7-*.spec.ts` | Theo từng đợt; sửa các kiểm cũ có nhắc `ly_lesson` (`e2e/m5-player.spec.ts`, `core.test.ts`, `demo.test.ts`) |

## 4. Đợt 1 · Nền dữ liệu (`0.7.1`)
**Làm:**
- Sổ đăng ký kiểu layer (`layerKinds.ts`) và đưa các `if (layer.kind …)` rải rác về đọc sổ: `Panel.tsx:1623`, `Sidebar.tsx` (`LAYER_ICON`), `PanelInteract.tsx:1175`, `SlideView.tsx:47`.
- `types.ts`, schema, `FORMAT_VERSION` 4, `migrate.ts` (3 → 4), kiểm bất biến trong `validate.ts` (6 luật của §6.4).
- `courseOps.ts`: `tasksOf`, `lessonOf`, `boxOf`, `newLesson`, `newTask` (Block gốc khóa, phủ khung, kèm Text tiêu đề), `cloneLayerTree`, `deleteLayerImpact`.
- `commands.ts`: `cloneSlide` đổi lại `parent`; `duplicateLayer`, `deleteLayer`, `moveLayer` chạy theo `cloneLayerTree` / `deleteLayerImpact` (kể cả với layer thường có layer sở hữu: sửa luôn lỗi chép thiếu layer phụ và xóa để lại layer mồ côi).
- Bỏ hai chỗ tạm của layer bài học cũ: `SlideView.rootObjects` và dòng lọc `o.task` ở `commands.ts:183`.
- Chuyển `course-mau.json` và `course-thu-nghiem.json` sang bản 4. Dữ liệu mẫu mới: **2 bài học (2 slide)**; bài 1 có Task tự do 2 màn, Task 3 hàng, Task có đối tượng tự do, Task mẫu Quiz tính điểm, một layer phụ tự dựng, một nút Video, một Icon Note, một audio có Script; bài 2 có 3 Task. Giữ id `ly_base1`, `ly_lesson`, `ly_quiz` để các kiểm cũ không vỡ vô cớ.

**Kiểm (vitest):**
1. Course bản 4 hợp lệ; course bản 3 cũ được chuyển đúng (giữ một bản bản-3 làm tài liệu kiểm: Task → layer, ghi chú → `lesson.plan`, `grade.showAnswer` → `task.showAnswer`, đối tượng chung giữ trong layer bài học).
2. Mỗi luật bất biến có một ca lỗi: Task mất cha; cha không phải bài học; cấp 2; 2 bài học một slide; `owner` không tồn tại; Task thiếu Block gốc; Task có `box` / `props`.
3. `cloneSlide` và nhân đôi scene giữ đúng `parent`, `owner`, trigger.
4. `cloneLayerTree`: bản sao Task đứng ngay sau bản gốc, chép layer phụ (`owner` mới) và trigger (nguồn, đích mới).
5. `deleteLayerImpact` liệt kê đúng Task con, layer phụ, trigger; xóa trong một bước hoàn tác (`undo` trả đủ).
6. Xuất rồi nhập course bản 4: giống hệt (so sâu).

## 5. Đợt 2 · Runtime (`0.7.2`)
**Làm (theo §6.11):**
- `run.cur[lessonId]`; `visibleLayers(slide, open, cur)` vẫn là hàm thuần: Task hiện hành chèn ngay sau layer bài học.
- `showLayer(task)`: luật `slot` (thay, không chồng); mở bài học trước nếu đang đóng; `hideLayer` / `toggleLayer` nhắm Task thì bỏ qua; bài học mở lần đầu hoặc mở lại thì vào Task 1 (bỏ Task ẩn).
- Hành động `openTask` (cùng nghĩa với "hiện layer" tới Task).
- `matches()` cho `enterTask` / `leaveTask` lọc theo nguồn (`!t.source || t.source === source`); phát `leaveTask(cũ)` rồi `enterTask(mới)`; đóng bài học phát `leaveTask`.
- "Khi mở lại" của Task (mặc định `reset` đọc từ sổ): đặt lại đối tượng của Task **và của các layer phụ sở hữu** (mở rộng khối reset hiện có trong `showLayer`); `keep` giữ nguyên.
- Đổi Task đóng khung nổi đang mở (`zoom`, `quick`, Script) và layer phụ của Task cũ; khung nổi không bao giờ tự mở lại.
- Lệnh Task (danh sách đăng ký): **Hiện đáp án** và **Làm lại**. Hiện nay `QuizAction` chưa có "hiện đáp án" (chỉ `hint`); thêm cờ mức run `reveal` theo Task, truyền xuống `QuizView` qua prop `reveal` sẵn có. **Làm lại** dùng `startQuiz` cho mọi quiz của Task.

**Kiểm (vitest, `runtime.test.ts`):** 7 tình huống:
1. Mở Task 3 bằng trigger khi bài học đóng → bài học mở, `cur` = Task 3, `run.open` chỉ chứa bài học.
2. Mở Task 1 rồi Task 2 → `layers()` chỉ có Task 2.
3. Đổi Task khi layer phụ và khung nổi đang mở → cả hai đóng.
4. ✕ (đóng bài học) khi khung nổi mở.
5. Quay về Task `reset` → đáp án, hình đang hiện về đầu, cả trong layer phụ; Task `keep` → giữ trạng thái, khung nổi vẫn đóng.
6. `enterTask` / `leaveTask` đúng nguồn; trigger không nguồn khớp mọi Task (giữ kiểm cũ ở dòng 198).
7. Hiện đáp án và Làm lại; mở lại bài học vào Task 1, bỏ qua Task ẩn.

## 6. Đợt 3 · Trình soạn (`0.7.3`)
**Làm:**
- **Thanh bên:** cây lồng (bài học › Lesson plan, Take note › Task › Block › đối tượng; layer phụ dưới Task), thụt lề theo cách của `ObjRows`; kéo thả Task chỉ trong cùng cha; "Layer mới ▾" và "+ Task" (chọn mẫu) theo sổ.
- **Panel** theo §6.8: Layer bài học (Bài, Khung chung, Khung nội dung, Thuộc tính), Task (thêm đối tượng, bố cục Block gốc, mẫu, layer phụ, tương tác, đáp án, khi mở lại, kiểu), Block gốc; nhãn `KIND` theo sổ; Task không hiện các mục không áp dụng.
- **Khung bài học khi soạn:** `Stage` vẽ khung bài học quanh Task đang chọn; bấm số ở menu phải hoặc dòng ở cây thì đổi Task; bấm menu, tiêu đề, nền thì chọn layer bài học.
- `setLessonFrame` (một bước hoàn tác, Block gốc của mọi Task đổi theo); mẫu bố cục (1 màn, 2 màn các tỉ lệ + đổi bên, 3 hàng, lưới 2×2); đối tượng tự do trong Block gốc.
- **Mẫu Task:** mẫu hệ thống ghép từ card sẵn có (Tự do, Reading, Listening, True / False, Điền, Nối cặp, Quiz tính điểm), "Áp mẫu" (hỏi), "Lưu làm mẫu" (`Template.kind = "task"`), "+ Task từ mẫu".
- **`gotoLayer(id, { carry })`:** giữ đối tượng cùng loại và tên, giữ phần của card; kiểm trạng thái mục Panel đang mở có được giữ khi đổi layer (chưa đọc kỹ `panelKit.tsx`); phím Alt + ↑ / ↓.
- Bật hành động "Mở Task" ở Panel Trigger (hiện đang tắt).

**Kiểm (Playwright, `e2e/m7-soan.spec.ts`):**
1. Mở `course-mau` bản 4 → cây lồng đúng; chọn Task thì màn thao tác hiện khung bài học với Task đó.
2. Thêm Task từ mẫu; kéo đổi thứ tự (menu số cập nhật); kéo ra khỏi cha thì bị từ chối.
3. Nhân đôi Task (đứng sau bản gốc, có layer phụ và trigger); xóa Task và xóa bài học hỏi đúng số Task / layer phụ / trigger; Ctrl Z trả đủ trong một bước.
4. Đổi khung nội dung → mọi Block gốc theo, một bước hoàn tác.
5. Áp mẫu bố cục; đối tượng tự do giữ chỗ khi đổi mẫu.
6. Alt + ↓ giữ đối tượng cùng tên và phần card đang chọn; báo ngắn khi không có đối tượng tương ứng.
7. Nhân đôi slide chứa bài học → Task giữ đúng `parent`, bài học bản sao chạy độc lập.

## 7. Đợt 4 · Trình dạy (`0.7.4`)
**Làm (theo §6.11):**
- `LessonView`: tiêu đề, menu trái (Lesson plan, Take note), menu phải (nút số, không icon, không ✓), ✕, Focus (nền đen theo `lesson.focusDim`, chỉ chừa nút số Task và nội dung hiện hành), thanh Task (tên + lệnh), màn rỗng khi chưa có Task. Màu, bo, đệm chỉ lấy từ token `lesson.*`.
- Task bị cắt theo khung (tái dùng `clipPath` của `box`); layer bài học giữ thuộc tính `data-layer` như cũ.
- **Khung nổi trong Task:** `FloatFrame` và `ZoomView` nhận vùng giới hạn; nền tối chỉ phủ khung bài học; menu hai bên vẫn bấm được; ✕, bấm nền tối, Esc; **toàn màn hình** phóng ra cả màn hình, ✕ / Esc thu về khung. Layer phụ tự dựng của Task hiện dưới dạng khung nổi (có ✕). Khung nổi ngoài Task giữ nguyên.
- Esc lùi từng tầng: toàn màn hình → khung nổi → Focus.
- Phím Alt + ↑ / ↓ khi dạy.

**Kiểm (Playwright, `e2e/m7-day.spec.ts`):**
1. Course bản 4 có hai bài; vào bài từ layer nền; chỉ Task đang chọn hiện; đổi Task không chồng; ✕ về layer nền.
2. Nút "Làm ngay Task 3" mở bài học và Task 3.
3. Mỗi thứ sau hiện **trong khung bài học**, có ✕, menu hai bên bấm được: xem nhanh Video, phóng to ảnh, Icon Note, Script của audio, layer phụ tự dựng. Bấm số Task khác thì khung nổi đóng và Video dừng; quay về không tự mở lại.
4. Toàn màn hình phủ cả màn hình; ✕ thu về khung; ✕ lần nữa đóng.
5. Focus bật / tắt; Esc đúng thứ tự; Task `reset` / `keep`.
6. Hiện đáp án, Làm lại; Quiz thường chỉ đúng / sai; Quiz Card tính điểm hiện điểm trong card; không có ✓ hay "Hoàn thành x/y".
7. Ngoài Task (slide thường), khung nổi vẫn giữa slide như cũ (kiểm hồi quy các kiểm khung nổi của mốc 5–6).
8. Đổi theme → khung bài học đổi theo token; không có mã màu cứng trong `LessonView`.

## 8. Đợt 5 · Lesson plan và Take note (`0.7.5`) và Đợt 6 · Hồi quy, nghiệm thu (`0.7.6`)
**Đợt 5, làm:**
- `NoteStorage` (IndexedDB, kho `notes`, khóa = id tài khoản + id course + id layer bài học; người dùng cục bộ khi chưa có tài khoản); giao diện thay được; bản bộ nhớ cho test.
- Panel Lesson plan và Take note dùng trình soạn Note có sẵn (`PanelNote.tsx`, `doc.ts`); Take note soạn được ngay trong khung khi dạy; báo trạng thái lưu và lỗi lưu.
- Không đi vào tệp xuất; nhân bản course không mang theo.

**Đợt 5, kiểm:** viết Take note → tải lại → còn; hai "tài khoản" khác nhau không lẫn; xuất course không chứa Take note; Lesson plan chỉ đọc khi dạy; trình duyệt chặn lưu thì báo lỗi.

**Đợt 6, làm:** rà soát và sửa các điểm vỡ còn lại từ hồi quy, hoàn thiện văn bản (nhật ký, bộ kiểm tay), không thêm tính năng.

**Đợt 6, kiểm:** toàn bộ bộ kiểm mốc 1–7 xanh; chạy tay các kịch bản trong `KIEM-THU-TAY.md` bổ sung cho mốc 7; đối chiếu `SPEC.md` mục 13 (tiêu chí 6, 6b, 7).

## 9. Khối thay thế cho `KE-HOACH-DUNG.md`

> ## Mốc 7 · Layer Bài học và Task (kiến trúc H)
> **Làm:** theo `SPEC.md` §6 (bản 1.5): sổ đăng ký kiểu layer; Layer Bài học là kiểu layer đặc biệt, mỗi slide tối đa 1; Task là layer con (`parent`), thân là Block gốc khóa phủ khung bài học; menu trái (Lesson plan, Take note), menu phải (nút số Task), Focus, ✕; luật `slot` của runtime, hành động `openTask`, sự kiện `enterTask` / `leaveTask`; "Khi mở lại" của Task (mặc định Đặt lại); khung nổi trong Task giới hạn trong khung bài học (video, ảnh, Note, Script, layer phụ tự dựng); mẫu Task ghép từ card sẵn có và "Mẫu của tôi"; cây lồng trên thanh bên, nhân đôi / xóa / kéo đổi thứ tự Task; giữ ngữ cảnh Panel khi đổi Task; Take note theo tài khoản; `formatVersion` 4 và hàm chuyển 3 → 4. Task không đánh giá hoàn thành.
> **Nghiệm thu:** theo `vi-du/course-mau.json` bản 4 (2 bài học, mỗi bài 3 Task trở lên) và các kịch bản ở §13 mục 6, 6b, 7: chỉ Task đang chọn hiện; đổi Task không chồng; mở Task 3 từ layer nền khi bài học đóng; khung nổi trong khung bài học, đóng khi đổi Task, không tự mở lại; Đặt lại / Giữ nguyên đúng; xóa / nhân đôi Task và bài học đúng hậu quả, hoàn tác một bước; nhân đôi slide giữ `parent`; Take note không lẫn giữa tài khoản và không vào tệp xuất.

## 10. Rủi ro và cách giảm
| Rủi ro | Giảm |
|---|---|
| Mốc 6 chưa chạy test nên khó phân biệt kiểm đỏ cũ và mới | Chạy test `0.6.26` trước đợt 1 (mục 1) |
| Đổi `formatVersion` làm hỏng course cũ | Hàm chuyển có kiểm với bản-3 gốc; giữ course mẫu cũ làm tài liệu kiểm |
| Kiểm cũ nhắc `ly_lesson` đỏ sau khi chuyển dữ liệu mẫu | Giữ id layer; `LessonView` giữ `data-layer`; rà `m5-player.spec.ts`, `core.test.ts` ở đợt 1 |
| Khung nổi giới hạn trong khung làm Video nhỏ | Tính cỡ theo khung bài học, nút toàn màn hình phóng ra cả màn hình |
| `QuizView` chưa có "hiện đáp án" cấp Task | Thêm cờ `reveal` mức run, tái dùng prop `reveal` sẵn có (đợt 2) |
| Panel không giữ mục đang mở khi đổi layer | Kiểm `panelKit.tsx` ở đợt 3; nếu cần, giữ trạng thái mở theo tên mục |
| Đợt 3 lớn (soạn) | Có thể tách 3a (thanh bên, nhân đôi, xóa) và 3b (Panel, mẫu, khung); báo trước khi code |

## 11. Ngoài phạm vi mốc 7
Task Card; đối tượng form thiết kế; theo dõi và đánh giá Task; live quiz; Trash cho Task; Take note lưu trên máy chủ; tô từ vựng bấm xem nghĩa; xuất / nhập Task và sửa Task bằng code (mốc 8).

## 12. Chỗ tự quyết kỹ thuật (sẽ ghi vào `NHAT-KY.md` khi làm)
- Mẫu Task hệ thống ghép từ card có sẵn; không thêm dạng card mới.
- Hiện đáp án mức Task là cờ run `reveal`, không thêm `QuizAction`.
- `Layer.task` chỉ có `showAnswer`, `look`, `hidden`; không có `grade`.
- Chỗ lưu Take note là kho `notes` của IndexedDB hiện có của app.
