# Kế hoạch thực hiện: ý kiến dùng thử nhóm D–L

Căn cứ: `docs/DE-XUAT-GIAI-PHAP-D-L.md` (16 mục). Người dùng trả lời "đồng ý" (16/11/2026). Tài liệu này hiểu là **nhận mọi phương án đề nghị** ở các câu "Cần chốt". Danh sách chốt ở mục A. Sai chỗ nào thì sửa ở đây trước khi code.

Quy ước chung:
- Làm trong **mốc 7** (đợt dùng thử). Mỗi lệnh "code" làm **một đợt**, tăng `version` 0.7.n (bắt đầu 0.7.14). Code xong thì dừng, chờ "chạy test".
- **Trước khi code mỗi đợt:** ghi các dòng sửa đặc tả của đợt đó vào nhật ký mục "Đề nghị sửa đặc tả". Người dùng duyệt thì mới code.
- Mọi thay đổi dữ liệu đi qua hàm chỉnh sửa trung tâm. Không đổi `formatVersion` trừ khi ghi rõ.
- Mỗi tiêu chí nghiệm thu có một kiểm trình duyệt (Playwright) trong `e2e/dot-dl-<n>.spec.ts`. Hồi quy chạy toàn bộ bộ cũ.
- Mỗi đợt xong: thêm mục vào "Kiểm tra lại các điều chỉnh đã code" của `Y-KIEN-NHOM-D-J.md` để người dùng kiểm tay.

---

## A. Các điểm đã chốt (theo phương án đề nghị)

| # | Câu hỏi | Chốt |
|---|---|---|
| A1 | Dán khi đang chọn một Block mà muốn dán cạnh nó | Chọn Block cha rồi dán; không thêm phím |
| A2 | Menu Task đè nội dung | Block gốc tự chừa lề trên = cao menu Task + 20 |
| A3 | "Thẳng hàng ngang" hai cột | Bằng **mép trên** |
| A4 | Tên Task khi dạy | Bỏ (cùng tên bài, nhãn bài) |
| A5 | Take note và Ảnh / Audio / Video | Ẩn ở Take note (giữ §6.12) |
| A6 | Dropdown trong trình soạn | Khối **gập / mở** (tiêu đề bấm để xổ nội dung) |
| A7 | Date | Ngày tĩnh do người viết chọn |
| A8 | Ảnh hẹp trong khung rộng 100 % | Có nút "Vừa ảnh" trong chế độ căn |
| A9 | Link mở trong app | Thanh nổi có ô "Cách mở": Hỏi (mặc định) / Trong app / Cửa sổ mới |
| A10 | Theme mẫu thứ ba | Lập bảng token trước; theme mẫu thứ ba để đợt sau |
| A11 | Khung bài học đổi cỡ thì layer phụ có co theo | **Không** |
| A12 | Quick menu Task | Bố cục ▾, Đổi bên, Nhân đôi, Ẩn khỏi menu, Lưu vào Mẫu của tôi, ⋯ (Áp mẫu, Xuất Task, Xóa) |
| A13 | Âm đúng / sai | Người soạn chọn **một âm cố định** (mặc định theo theme) |
| A14 | Thứ tự phần K | Nút loa → chữ → bóng → màu |
| A15 | Nút loa thống nhất | Một kiểu cho **cả slide** |
| A16 | Live Course | App thu bài, Zoom / Meet lo hình và tiếng |
| A17 | Danh sách Lesson plan mất dấu đầu dòng | Là lỗi, sửa |

---

## B. Các đợt

### Đợt 1: Thanh bên và lỗi danh sách (0.7.14)
**Mục đề xuất:** 1, 2, 9, 16.

| Việc | Tệp chính |
|---|---|
| Hàng đối tượng chia 3 vùng thả (trước / vào trong Block / sau). Vạch hoặc khung tô khi kéo. Gọi `moveToBlock`. Kéo cả vùng chọn | `Sidebar.tsx`, `sidebar.css`, `commands.ts` |
| Luật đích của Dán (A1): một Block đang chọn thì dán vào cuối Block đó; một đối tượng đang chọn thì dán ngay sau nó; không chọn gì thì như cũ | `commands.ts` (`paste`) |
| Tay nắm chia hai nửa thanh bên: kéo, phím ↑ / ↓, nháy đúp về 50 / 50, nhớ tỉ lệ ở `prefs`. Bỏ qua khi đang ở layer bài học | `Sidebar.tsx`, `ResizeHandle.tsx`, `prefs.ts` |
| Trả dấu • / số cho `ul` / `ol` trong trình soạn và khi xem | `lecture.css` / CSS của `lt-doc` |

**Nghiệm thu:**
1. Kéo "Hình dog" (Hàng 1) vào giữa hàng "Hàng 2": cha thành Hàng 2, nằm cuối. Ctrl Z trả lại một bước.
2. Kéo lên 1/4 trên của "Hình cat": nằm ngay trước Hình cat, cùng cha.
3. Kéo một Block vào chính con của nó: không đổi.
4. Chép "Hình dog", chọn "Hàng 3", Ctrl V: bản sao có cha Hàng 3. Cắt + dán: chuyển chỗ, một bước hoàn tác.
5. Chọn "Hình cat", Ctrl V: bản sao nằm ngay sau Hình cat.
6. Kéo tay nắm lên 150 px: nửa trên thấp đi, nửa dưới cao lên. Tải lại trang thì vẫn giữ. Nháy đúp thì về bằng nhau.
7. Lesson plan mẫu: mục "Các bước" hiện dấu •, cả khi soạn và khi dạy.

**Sửa đặc tả:** §8.1, §8.2 (chia vùng; kéo vào / ra Block), §8.6 (luật đích của Dán).

---

### Đợt 2: Khung bài học và khung nổi (0.7.15)
**Mục đề xuất:** 3, 11.

| Việc | Tệp chính |
|---|---|
| Số đo mới: `LESSON_MARGIN = { left 140, right 140, top 30, bottom 30 }`. Cột trái x 30–110, cột phải x 1810–1890. Một hàm tính, có kiểm đơn vị | `lessonLayout.ts`, `lessonLayout.test.ts` |
| Hai cột thẳng mép trên (A3). Cột phải cuộn khi nhiều Task | `LessonView.tsx` |
| ✕ ở cột phải, mép trên = khung.y + 20 | `LessonView.tsx` |
| Menu Task vào trong khung, cách mép phải và mép trên khung 20. Nằm trong lỗ Focus | `LessonView.tsx` |
| Block gốc chừa lề trên khi Task có menu (A2). Tính lúc vẽ, không lưu | `taskLayout.ts` |
| Bỏ tên bài, nhãn bài, tên Task (A4). Bỏ mục "Bài" ở Panel. Giữ `lesson.title / label` trong dữ liệu | `LessonView.tsx`, `PanelLesson.tsx` |
| Nút "Đặt khung về mặc định" ở mục Khung nội dung. Layer bài học mới lấy khung mặc định mới. Course cũ không bị sửa ngầm | `PanelLesson.tsx`, `commands.ts` |
| Layer phụ tạo mới trong Task: `box` = khung bài học lúc tạo; không co theo về sau (A11) | `taskOps.ts` |
| Video / ảnh phóng to / Note / Script trong Task: cỡ mặc định = khung bài học, giữ tỉ lệ nội dung | `LessonView.tsx`, `FloatView.tsx` |

**Nghiệm thu** (khung 1920 × 1080, đo logic):
1. Layer bài học mới: khung nội dung x 140, y 30, 1640 × 1020.
2. Cột trái x 30–110, cột phải x 1810–1890. Mép trên hai cột chênh nhau ≤ 1.
3. Khi dạy: menu Task có mép phải = khung.phải − 20, mép trên = khung.trên + 20. ✕ có mép trên bằng mép trên menu Task.
4. Không còn `lesson-title`, `task-name` trên màn hình. Panel layer bài học không còn ô Tên bài, Nhãn bài.
5. Task có menu Task: con đầu tiên của Block gốc nằm dưới đáy menu Task.
6. Course mẫu (khung cũ 300, 150, 1320 × 780): mở được, `box` không đổi. Bấm "Đặt khung về mặc định" thì box mới như mục 1, một bước hoàn tác.
7. Tạo layer phụ trong Task: `box` = khung bài học. Kéo khung bài học nhỏ đi thì `box` layer phụ giữ nguyên.
8. Video xem nhanh trong Task: 16:9, chiều rộng hoặc cao chạm khung bài học.
9. Focus bật: menu Task không bị phủ.

**Sửa đặc tả:** §6.8, §6.10, §6.11 (bố cục; khung nổi bằng khung nội dung).

---

### Đợt 3: Trình soạn Lesson plan / Take note (0.7.16)
**Mục đề xuất:** 5, 6.

| Việc | Tệp chính |
|---|---|
| Thanh mới một hàng, toàn icon, cỡ theo token UI: `[Đoạn ▾] \| Ảnh · Audio · Video \| Hyperlink · Table \| Bullet ▾ · Checklist · Dropdown · Date`. Bỏ nút "+". Take note ẩn Ảnh / Audio / Video (A5) | `DocEditor.tsx`, CSS trình soạn |
| "Đoạn ▾" chỉ còn Đoạn, Tiêu đề 1–3. Bullet ▾ chọn • / 1., nhớ lần gần nhất. Checklist là nút riêng | `DocEditor.tsx` |
| Popover media: nút Tải lên + ô dán link (ảnh, audio, video) | `DocEditor.tsx` |
| Hyperlink ở thanh: có bôi chọn thì gắn link; không thì chèn link mới | `DocEditor.tsx`, `richEdit.ts` |
| Khối mới **Dropdown** (gập / mở, A6): `<details data-fold><summary>…</summary>…</details>` | `doc.ts`, `DocEditor.tsx`, `FloatView.tsx` |
| Khối mới **Date** (A7): chip `<time datetime="YYYY-MM-DD">`, chọn từ lịch, hiện dạng vi-VN | `rich.ts`, `DocEditor.tsx` |
| Thang cỡ: Đoạn = S, H3 = 1,1 S, H2 = 1,25 S, H1 = M | `FloatView.tsx` (`docSizes`) |
| Ảnh: kéo tay nắm dọc để chỉnh chiều cao (`data-h`), rộng 100 %. Nháy đúp mở chế độ căn (thu phóng, dời tâm, nút "Vừa ảnh", A8), lưu `data-crop`. Ảnh cũ có `w`: đọc và đổi lúc vẽ, không sửa ngầm | `doc.ts`, `DocEditor.tsx` |

**Nghiệm thu:**
1. Thanh Lesson plan có đúng 10 điều khiển theo thứ tự trên (không tính nút "Xong"), không có "+". Take note có 7 (không có Ảnh, Audio, Video).
2. Mọi nút có `aria-label`. Cỡ chữ ô "Đoạn ▾" bằng cỡ chữ ô chọn của Panel.
3. Bullet ▾ chọn "1." thì khối thành danh sách số. Lần sau bấm Bullet thì ra danh sách số.
4. Chèn Dropdown: bấm tiêu đề thì nội dung gập / mở, cả khi soạn và khi dạy.
5. Chèn Date chọn 20/11/2026: hiện "20/11/2026". Lưu rồi mở lại vẫn đúng.
6. Chuỗi có thẻ lạ hoặc thẻ mới mở ở bản cũ: không hỏng khối khác (kiểm đơn vị trong `doc.test.ts`).
7. Kéo tay nắm ảnh lên 100: `data-h` giảm, ảnh vẫn rộng 100 %. Nháy đúp, phóng 150 %, dời tâm, Esc: lưu `data-crop` và ảnh hiện đúng vùng đã căn.
8. Ảnh cũ có `data-w="50"`: hiện đúng như trước khi sửa lần đầu.
9. Thang cỡ H1 / H2 / H3 / Đoạn đúng 50 / 41,25 / 36,3 / 33 (khung 1080).

**Sửa đặc tả:** §6.8 (Lesson plan, Take note), §6.12 (thanh, Date, Dropdown, ảnh).

---

### Đợt 4: Task (quick menu, mẫu) và âm đúng / sai (0.7.17)
**Mục đề xuất:** 12, 13.

| Việc | Tệp chính |
|---|---|
| Quick menu Task (A12), hiện khi chọn Task ở thanh bên hoặc nút số. Theo luật §8.4.1 (tối đa 6, F6, Shift F10, Esc) | `QuickMenu.tsx`, `quickItems.tsx`, `quickLogic.ts`, `docs/QUICK-MENU.md` |
| Đổi nhãn "Lưu làm mẫu" thành "Lưu vào Mẫu của tôi…" | `PanelLesson.tsx` |
| Hộp chọn mẫu Task dạng lưới thumbnail (nhóm Hệ thống / Của tôi), dùng cho "+ Task từ mẫu" và "Áp mẫu". Ảnh thu nhỏ vẽ lúc mở | thành phần mới `TaskTemplatePicker.tsx`, `PanelLesson.tsx`, `Sidebar.tsx` |
| Thư viện âm phản hồi đóng gói (Chúc mừng 5, Sai 3), tạo bằng WebAudio | `player/` (tệp mới `sfx.ts`) |
| Token theme `quiz.soundCorrect`, `quiz.soundWrong`. Theme có sẵn gán mặc định. Kiểm theme nhập: thiếu thì lấy mặc định | `theme.ts`, `themes/*`, `theme-mac-dinh.json` |
| Panel quiz: thay công tắc "Âm phản hồi" bằng hai ô chọn: Theo theme / tên âm / Tắt / Tải lên…, có nút ▶ nghe thử. Dữ liệu cũ `sound: false` đọc thành Tắt | `PanelCard.tsx`, `quiz.ts`, `runtime.ts`, schema |

**Dữ liệu:** `feedback.sound` (boolean) chuyển thành `feedback.soundCorrect` / `feedback.soundWrong` (chuỗi: `theme | off | sfx:<tên> | asset:<id>`). Đây là đổi cấu trúc nên phải: cập nhật schema, **tăng `formatVersion`**, viết hàm chuyển cũ → mới, ghi nhật ký.

**Nghiệm thu:**
1. Chọn Task "Words": quick menu hiện đủ 6 nút theo thứ tự. F6 vào thanh, ← / → đi giữa các nút.
2. "Lưu vào Mẫu của tôi" từ quick menu: mẫu có trong lưới chọn mẫu, nhóm "Của tôi".
3. "+ Task từ mẫu" mở hộp lưới, có 7 ô hệ thống, mỗi ô có ảnh thu nhỏ. Bấm "Reading" thì thêm Task như trước.
4. Course có `sound: false` mở lên: cả hai ô thành "Tắt". `formatVersion` tăng và hợp lệ schema.
5. Đặt âm đúng là "Chúc mừng 3": trả lời đúng thì phát đúng âm đó (theo dõi qua host âm), có pháo giấy. Trả lời sai thì phát âm sai theo theme.
6. Âm phản hồi không dừng âm đang phát (kiểm với một audio đang phát).

**Sửa đặc tả:** §6.6 (chọn mẫu dạng lưới), §8.4.1 (quick menu Task), mục Quiz phản hồi, §7.2 (token âm).

---

### Đợt 5: Theme và nút loa (0.7.18)
**Mục đề xuất:** 10, 14 (giai đoạn 4).

| Việc | Tệp chính |
|---|---|
| Đổi theme khi course có chỉnh riêng: hộp thoại "Giữ chỉnh riêng" (mặc định) / "Đưa tất cả về theme". Gộp làm một bước hoàn tác | `TopBar.tsx`, `commands.ts` (`applyTheme`) |
| Rà ô Panel: ô đã chỉnh riêng có chấm và nút ↺ (§7.3). Bổ sung chỗ còn thiếu | `Panel.tsx`, `PanelCard.tsx`, `panelKit.tsx` |
| `docs/THEME-TOKEN-MAP.md`: bảng thành phần → phần → token | tài liệu |
| Kiểm tự động: quét `src/lecture/**` tìm mã màu / px cứng ngoài danh sách cho phép | `src/lecture/tokens-scan.test.ts` (mới) |
| Nút loa một kiểu cho cả slide (A15): nền `accent`, viền trắng, bóng nhẹ, hover cùng kiểu. Chỉ khi tương phản `accent` với nền slide < 3 : 1 mới đổi, và đổi cả slide | `theme.ts` (`audioBadgeColors`), `AudioBadge.tsx` |

**Nghiệm thu:**
1. Course không có chỉnh riêng: đổi theme không hiện hộp thoại.
2. Có 1 đối tượng chỉnh riêng: hiện hộp thoại ghi "1 đối tượng". "Giữ" thì màu giữ nguyên. "Đưa về theme" thì màu riêng mất. Một lần Ctrl Z trả lại cả theme cũ lẫn màu riêng.
3. Mọi ô màu đã chỉnh riêng ở Panel Text, Hình, Nút, Content Card có ↺. Bấm thì về theme.
4. Kiểm quét token: đạt (hoặc liệt kê chỗ vi phạm để sửa trong đợt).
5. Slide mẫu có nút loa trên Hình xanh, Hình vàng, khối ảnh: mọi nút loa cùng màu nền và viền.

**Sửa đặc tả:** §7.2, §7.3 (hỏi khi đổi theme), §10.2 (màu nút loa).

---

### Đợt 6: Tự cân chỉnh và mở link trong app (0.7.19, có thể tách 2 lần code)
**Mục đề xuất:** 14 (giai đoạn 1–3), 8.

| Việc | Tệp chính |
|---|---|
| `docs/LUAT-THIET-KE.md`: luật chữ, hình khối, màu, nút loa, tương phản | tài liệu |
| Vai trò chữ (Tiêu đề khối, Tiêu đề card, Nội dung, Chú thích) gắn `text.*`. Lệnh "Đồng bộ cỡ chữ trong Block". Cảnh báo cùng vai trò mà lệch cỡ | `autoStyle.ts`, `Panel.tsx`, `quickItems.tsx` |
| Bóng theo cạnh ngắn (bậc như bo / viền) | `autoStyle.ts` |
| Màu chủ đạo → bảng 5 bậc OKLCH, giới hạn độ rực. Suy chữ / viền / bóng từ nền khối (chữ ≥ 4,5 : 1; viền ≥ 3 : 1). Tối đa 3 sắc chính mỗi slide | `theme.ts`, `autoStyle.ts`, Panel theme |
| Link: thanh nổi có ô "Cách mở" (A9). Khi dạy: menu Trong app / Cửa sổ mới. Khung nổi `iframe` sandbox có toàn màn hình, Esc lùi tầng, dòng báo trang có thể chặn nhúng | `rich.ts`, `RichText.tsx`, `LessonView.tsx`, `Player.tsx` |

**Nghiệm thu:**
1. Block có Text vai trò "Tiêu đề khối" cỡ L và tiêu đề card cỡ M: hiện cảnh báo. "Đồng bộ" đưa cả hai về cùng cỡ, một bước hoàn tác.
2. Hình 200 × 200 và 800 × 800 bật "Tự động": bóng khác bậc theo bảng luật.
3. Màu chủ đạo #2563EB: sinh 5 bậc, mọi bậc dùng làm nền đều có chữ suy ra ≥ 4,5 : 1. Nền đen ra chữ trắng; nền xanh nhạt ra chữ đen.
4. Link "Trong app": bấm khi dạy thì khung nổi có `iframe` và nút toàn màn hình. Esc lần 1 thu về khung, lần 2 đóng. Link "Hỏi" hiện menu hai lựa chọn.

**Sửa đặc tả:** §7.2, §7.3 (giá trị suy ra), §6.12 (mở link).

---

### Để sau (không code ở các đợt trên)
| Mục | Việc chuẩn bị (ghi tài liệu, không làm giao diện) |
|---|---|
| 4. Task mẫu | Ghi vào §14 cùng Task Card |
| 7. `@` | Giao diện `PeopleSource` và thẻ `data-mention`. Ghi §14 hai chế độ hiển thị và phạm vi (học sinh, nhân sự, lớp) |
| 15. Live Course | Ghi danh sách sự kiện công khai thành quy ước cố định (`docs/SU-KIEN-CONG-KHAI.md`). Giao diện `LiveSession` rỗng. Ghi §14: phiên Live, tài khoản học sinh, bảng kết quả theo em / theo câu, AI tổng hợp bài viết. Kiến trúc A16 |

Phần chuẩn bị cho mục 7 và 15 có thể làm kèm đợt 6 nếu người dùng ra lệnh.

---

## C. Rủi ro

| Rủi ro | Cách giảm |
|---|---|
| Đợt 2 đổi lề làm vỡ kiểm cũ của mốc 7 (đo vị trí menu) | Sửa kiểm cũ theo số mới trong cùng đợt, ghi rõ trong commit |
| Đợt 4 tăng `formatVersion` | Hàm chuyển có kiểm đơn vị; course mẫu `docs/vi-du/course-mau.json` nâng theo |
| `iframe` bị trang chặn | Luôn có nút "Mở cửa sổ mới" trong khung |
| Bảng màu tự sinh lòe loẹt | Giới hạn độ rực (chroma) và số sắc / slide; người dùng kiểm tay trước khi bật mặc định |
| Lesson plan cũ có ảnh `w` | Đọc tương thích, không sửa ngầm |

## D. Bước kế tiếp

1. Người dùng xác nhận bảng A (sửa chỗ nào chưa đúng ý).
2. Duyệt dòng sửa đặc tả của **đợt 1**.
3. Ra lệnh "code" đợt 1.
