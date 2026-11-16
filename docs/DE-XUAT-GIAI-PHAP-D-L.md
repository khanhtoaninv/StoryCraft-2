# Đề xuất giải pháp cho ý kiến dùng thử nhóm D–L

Nguồn: `docs/Y-KIEN-NHOM-D-J.md` (ý kiến người dùng) và kết quả kiểm trên app 0.7.13 ngày 16/11/2026 (chạy Chromium, đo số liệu, chụp hình). Tài liệu thảo luận, **chưa code**, chưa sửa `SPEC.md`.

Mỗi mục gồm: **Hiện trạng** (đã đo), **Giải pháp**, **Chạm đặc tả** (cần người dùng duyệt), **Cần chốt** (câu hỏi; có phương án đề nghị).

Số đo dùng đơn vị logic trên khung 1920 × 1080, nhân theo tỉ lệ khung như hiện nay.

---

## Tổng quan

| # | Mã | Vấn đề | Loại | Chạm đặc tả | Cỡ việc |
|---|---|---|---|---|---|
| 1 | D2-1a | Kéo đối tượng trên thanh bên vào Block khác | Thao tác | §8.2 | Nhỏ |
| 2 | D2-1b | Ctrl C / X → chọn Block đích → Ctrl V | Thao tác | §8.6 | Nhỏ |
| 3 | D2-2 | Bố cục mặc định khung bài học (lề 30, menu, ✕, bỏ tên / nhãn, căn hai cột) | Giao diện | §6.8, §6.11 | Vừa |
| 4 | D3-1 | Thiết kế lại Task mẫu | Nội dung | §6.6 | Để sau (người dùng hoãn) |
| 5 | D4-1 | Thanh công cụ trình soạn Lesson plan / Take note | Giao diện | §6.12 | Vừa |
| 6 | D4-1 | Ảnh chỉnh theo chiều cao; nháy đúp để căn khung | Thao tác | §6.12 | Vừa |
| 7 | D4-2 | `@` gọi người dùng trong Take note | Tính năng | §6.12, §14 | Lớn, cần dữ liệu lớp |
| 8 | D4-2 | Link mở trong app / cửa sổ mới, có toàn màn hình | Tính năng | §6.12 | Vừa |
| 9 | E3 | Kéo chia vùng Slide / Layer ở thanh bên | Giao diện | §8.1, §8.2 | Nhỏ |
| 10 | G1 | Chuẩn hóa theme theo token, danh sách đối tượng theo theme, reset, hỏi khi đổi theme | Tính năng | §7.3 | Vừa (+ một phần lớn) |
| 11 | H2 | Khung nổi trong bài học mặc định bằng khung bài học | Giao diện | §6.11 | Nhỏ |
| 12 | I4 | Nút "Lưu vào Mẫu của tôi" cho Task; chọn mẫu Task bằng bảng thumbnail | Thao tác | §6.6, §8.4.1 | Nhỏ + vừa |
| 13 | I6 | Đúng: pháo giấy + âm chúc mừng từ thư viện; Sai: âm sai từ thư viện | Tính năng | §5 / Quiz, §7.2 | Vừa |
| 14 | K | Luật tự cân chỉnh (chữ, viền / bo / bóng, màu, nút loa) | Nền tảng thiết kế | §7 | Lớn, chia giai đoạn |
| 15 | L | Live Course | Định hướng | §14 | Ghi nhớ, chuẩn bị nền |
| 16 | (ngoài ý kiến) | Danh sách trong Lesson plan không thấy dấu đầu dòng | Lỗi hiển thị | — | Nhỏ |

---

## 1. D2-1a. Kéo đối tượng trên thanh bên vào Block khác

**Ý kiến:** cho phép kéo thả để đưa hình, text, block trên sidebar (vào Block khác).

**Hiện trạng:** `Sidebar.tsx` thả hàng lên hàng chỉ gọi `moveObjectBefore`, và lệnh này dừng nếu hai đối tượng **khác cha** (`commands.ts:1668`). Đã thử: kéo "Hình dog" (Hàng 1) lên "Hàng 2" → không đổi gì. Kéo giữa các Task thì đã có (`moveToTask`).

**Giải pháp:**
- Mỗi hàng đối tượng chia ba vùng thả theo vị trí chuột trên hàng:
  - 1/4 trên: **chèn trước** hàng đó (cùng cha với hàng đích).
  - 1/4 dưới: **chèn sau** hàng đó.
  - giữa (chỉ khi hàng đích là Block): **đưa vào trong** Block, nằm cuối dòng dàn trang.
- Hiện vạch ngang (trước / sau) hoặc khung tô (vào trong) khi đang kéo.
- Dùng lại lệnh có sẵn `moveToBlock(ids, { blockId, index })` (đang dùng cho kéo thả trên màn thao tác): đã có kiểm "không thả Block vào chính con của nó", tự đánh số lại, một bước hoàn tác. Chèn trước / sau khác cha cũng đi qua `moveToBlock` với `index` tính từ hàng đích.
- Kéo nhiều hàng: nếu hàng đang kéo thuộc vùng chọn thì kéo cả vùng chọn (cùng layer).
- Không cho kéo Block gốc của Task; không cho thả sang layer khác (giữ như hiện tại, sang Task khác vẫn theo `moveToTask`).

**Chạm đặc tả:** §8.2 "Kéo thả đổi thứ tự … đối tượng (đổi thứ tự vẽ)" → thêm "và đưa vào / ra Block".

---

## 2. D2-1b. Ctrl C / X → chọn Block đích → Ctrl V

**Ý kiến:** chép hoặc cắt 1 hay nhiều đối tượng / Block, chọn Block đích, Ctrl V.

**Hiện trạng:** `paste()` (`commands.ts:1366`) luôn dán về **cha cũ** của bản gốc, bỏ qua thứ đang chọn. Đã thử: chép "Hình dog", chọn "Hàng 3", Ctrl V → bản sao vào Hàng 1.

**Giải pháp:** đổi luật chọn đích của Dán:
1. Đang chọn **đúng một Block** (và Block đó không nằm trong chính thứ được chép) → dán **vào cuối** Block đó.
2. Đang chọn một đối tượng không phải Block → dán **ngay sau** đối tượng đó, cùng cha.
3. Không chọn gì → như hiện tại (về cha cũ nếu còn, không thì ra layer).
- Áp cho cả thanh bên và màn thao tác (cùng một lệnh), menu chuột phải "Dán" theo luật này.
- Cắt + dán = chuyển chỗ trong một bước hoàn tác như hiện tại.

**Chạm đặc tả:** §8.6 (phím tắt) / §8.4.1: ghi rõ luật đích của Dán.

**Cần chốt:** chọn một Block mà muốn dán **cạnh** Block (không vào trong) thì dùng gì? Đề nghị: chọn Block cha rồi dán, hoặc dán xong kéo ở thanh bên. Không thêm phím mới.

---

## 3. D2-2. Bố cục mặc định khung bài học

**Ý kiến (tóm):** lề ngoài 30, khoảng hở 30 giữa menu và khung hiển thị; trên / dưới 30; mọi nội dung khác vào trong khung; menu Task trong khung, góc phải trên, cách 20; ✕ cùng cột menu phải, mép trên bằng mép trên menu Task; bỏ Tên bài và Nhãn bài; lấy nhóm menu trái làm chuẩn, đưa nhóm menu phải lên thẳng hàng ngang.

**Hiện trạng (đo):**
| Mục | Hiện nay | Yêu cầu |
|---|---|---|
| Lề vùng an toàn (`LESSON_MARGIN`) | trái 115, phải 130, trên 125, dưới 0 | khung từ 140 tới 1780 ngang, 30 tới 1050 dọc (tính bên dưới) |
| Cột trái | x 23–102, tâm dọc 540 | x 30–110 |
| Cột phải (số Task) | x 1811–1884, tâm dọc 605 (lệch xuống 65) | x 1810–1890, thẳng hàng với cột trái |
| Khung nội dung mẫu | x 299–1618, y 150–929 (1320 × 780) | 1640 × 1020 |
| Menu Task (khi dạy) | ngoài khung, hàng tên bài, bên trái ✕ | trong khung, góc phải trên, cách 20 |
| ✕ | cột phải, top = top menu Task (đã đúng) | giữ cột phải, top = top menu Task mới |
| Tên bài + nhãn + tên Task | hàng trên, bên trái | bỏ |

**Giải pháp:**
- **Số đo mới** (khung 1920 × 1080; cỡ nút 68, đệm cột 6 → cột rộng 80):
  - Ngang: lề 30 · cột trái 30–110 · hở 30 · **khung 140–1780** (rộng 1640) · hở 30 · cột phải 1810–1890 · lề 30.
  - Dọc: lề 30 · **khung 30–1050** (cao 1020) · lề 30.
  - Đổi `LESSON_MARGIN` thành `{ left: 140, right: 140, top: 30, bottom: 30 }` và tính `leftX`, `rightX` từ các số trên (một nguồn số, có kiểm đơn vị).
- **Hai cột thẳng hàng:** cột trái giữ nguyên làm chuẩn (giữa dọc). Cột phải đặt **mép trên bằng mép trên cột trái**, nên nút Task 1 cùng hàng với Lesson plan. Nhiều Task quá thì cột phải dài xuống và cuộn trong giới hạn khung.
- **✕:** cột phải, mép trên = mép trên menu Task = khung.y + 20 = 50.
- **Menu Task:** bỏ khỏi hàng trên, đặt **trong khung**, mép phải cách mép phải khung 20, mép trên cách mép trên khung 20; vẽ trên nội dung Task, nằm trong "lỗ" của Focus nên vẫn sáng khi Focus.
- **Bỏ hàng tên:** không vẽ tên bài, nhãn bài, tên Task trên khung (cả soạn và dạy). Bỏ mục "Bài (tên, nhãn)" ở Panel layer bài học. Tên layer bài học vẫn đổi được ở thanh bên. Dữ liệu `lesson.title`, `lesson.label` giữ trong schema (không đổi `formatVersion`), chỉ không hiện.
- **Course cũ:** không sửa ngầm `box` (theo §6.11). Khung cũ nằm trong vùng an toàn mới nên vẫn hợp lệ. Thêm nút "Đặt khung về mặc định" ở mục Khung nội dung của Panel. Layer bài học tạo mới lấy khung mặc định mới.

**Chạm đặc tả:** §6.8 (bỏ mục Bài), §6.11 "Bố cục khi dạy (bản 1.9)": lề, vị trí menu Task, ✕, bỏ tên bài; §6.10 "Thanh dưới khung nội dung … tên Task" đã lệch với 1.9, sửa luôn cho khớp.

**Cần chốt:**
1. Menu Task nằm **đè** lên nội dung Task ở góc phải trên. Đề nghị: Block gốc tự chừa **lề trên** bằng chiều cao menu + 20 khi Task có menu (đáp án, làm lại, focus). Hay để người soạn tự tránh?
2. "Thẳng hàng ngang" hiểu là **mép trên** hai cột bằng nhau (đề nghị). Hay là **tâm dọc** bằng nhau?
3. Bỏ cả **tên Task** (hiện "3 · Practice" khi dạy)? Đề nghị bỏ, vì nút số đang tô đã cho biết Task hiện hành.

---

## 4. D3-1. Task mẫu

**Ý kiến:** mẫu hiện tại chỉ để tham khảo, sẽ thiết kế lại, tạm chưa bàn.

**Giải pháp:** giữ nguyên 7 mẫu của §6.6. Ghi vào việc chờ, gắn với **Task Card** (§6.6, §14). Không làm gì ở đợt này.

---

## 5. D4-1. Thanh công cụ trình soạn (Lesson plan, Take note)

**Hiện trạng (đo):**
- Thanh: [Kiểu khối ▾] [Ảnh] [+] (Take note không có Ảnh). Bấm "+" mở thêm hàng icon: Đường kẻ, Bảng, Video tải lên, Video link, Audio (Take note chỉ có Đường kẻ, Bảng).
- Dropdown "Kiểu khối" gộp 7 mục: Tiêu đề 1, 2, 3, Đoạn, Danh sách •, Danh sách 1., Checklist ☑.
- Ô dropdown dùng cỡ chữ của bài giảng (to), còn các icon rất nhỏ (khoảng 12 px), nên thanh trông lộn xộn.
- Cỡ trong nội dung: Đoạn 33, Tiêu đề 3 38, Tiêu đề 2 43, Tiêu đề 1 50 (`docSizes`).
- Liên kết: chỉ ở thanh nổi khi bôi chọn.

**Giải pháp:**
- **Thanh mới (một hàng, tất cả là icon, theo token UI của app, không theo theme bài giảng):**
  `[Đoạn ▾] | Ảnh · Audio · Video | Hyperlink · Table | Bullet ▾ · Checklist · Dropdown · Date`
  - **Đoạn ▾** chỉ còn: Đoạn, Tiêu đề 1, Tiêu đề 2, Tiêu đề 3. Mỗi mục xem trước đúng kiểu, nhưng cỡ trong danh sách co về một dải hẹp để không chênh.
  - **Ảnh / Audio / Video:** bấm mở popover nhỏ có nút **Tải lên** và ô **dán link**. Bỏ hàng icon ẩn sau "+".
  - **Hyperlink:** bôi chọn rồi bấm (giống thanh nổi); chưa bôi thì chèn link mới với chữ = địa chỉ.
  - **Table:** chèn bảng 2 × 2 như hiện nay.
  - **Bullet ▾:** một nút, mũi tên chọn • hoặc 1. (nhớ lựa chọn gần nhất).
  - **Checklist:** nút riêng.
  - **Dropdown:** khối mới, xem câu hỏi 2.
  - **Date:** chip ngày, chọn từ lịch, hiển thị theo định dạng vi-VN.
  - Bỏ nút "+".
  - Thanh nổi khi bôi chọn giữ nguyên (đậm, nghiêng, gạch chân, màu, liên kết).
- **Cỡ chữ hài hòa:** thang mới theo token `text` của theme: Đoạn = S (33), Tiêu đề 3 = 1,1 × S, Tiêu đề 2 = 1,25 × S, Tiêu đề 1 = M (50) giữ. Bước nhảy đều hơn. Khoảng cách trên / dưới tiêu đề theo `space`.
- **Dropdown trong ô chọn kiểu:** ô dùng cỡ chữ UI (13–14 px) như mọi ô chọn của app.

**Chạm đặc tả:** §6.12 "Thanh cố định ít nút … Menu '+' cho khối ít dùng" → thanh đầy đủ icon, không có "+". "Không có … chip ngày" → thêm Date. Thêm khối Dropdown. Định dạng lưu thêm thẻ cho Date / Dropdown (thẻ lạ đã được bỏ qua nên course cũ an toàn; `formatVersion` giữ).

**Cần chốt:**
1. Ý kiến ghi thanh có Ảnh / Audio / Video cho **cả** Take note. §6.12 hiện **cấm** Take note chèn ảnh / video / audio (Take note lưu theo tài khoản, không vào tệp course). Đề nghị: Take note **ẩn** Ảnh / Audio / Video (giữ đặc tả). Nếu muốn mở thì cần chỗ lưu tệp theo tài khoản (để với `@`, mục 7).
2. **Dropdown** là gì? (a) khối thu gọn / mở ra (tiêu đề bấm để xổ nội dung, kiểu toggle), hay (b) ô chọn một giá trị từ danh sách? Đề nghị (a), vì hợp Lesson plan dài.
3. **Date:** ngày tĩnh do người viết chọn (đề nghị), hay ngày tự cập nhật?

---

## 6. D4-1. Ảnh trong trình soạn: chỉnh theo chiều cao, nháy đúp để căn

**Hiện trạng (sửa lại mô tả trong ý kiến):** ảnh hiện chỉ có **chiều rộng % (20–100)**, kéo bằng tay nắm; chiều cao theo tỉ lệ ảnh. **Không** có chỉnh tỉ lệ khung, không có chiều cao, không có nháy đúp (`FigBlock = { kind, src, w? }`).

**Giải pháp:**
- Đổi tay nắm sang **kéo dọc để chỉnh chiều cao**. Lưu `h` (đơn vị logic theo khung 1080), bỏ `w`. Ảnh luôn rộng hết cột chữ, nên ảnh là một **khung** cao `h`, rộng 100 %.
- **Nháy đúp** vào ảnh mở chế độ căn khung **giống Khối Ảnh đơn** (dùng lại logic `crop`: thu phóng, dời tâm). Esc hoặc bấm ra ngoài để xong. Lưu `zoom`, `cx`, `cy`.
- Dữ liệu cũ có `w`: đọc vào thì đổi sang `h` tương đương lúc vẽ (không sửa ngầm), lần sửa tiếp theo lưu theo kiểu mới. Thêm thuộc tính vào thẻ `<figure>` (`data-h`, `data-crop`); không đổi `formatVersion` vì thẻ cũ vẫn đọc được.

**Chạm đặc tả:** §6.12 "Ảnh chỉnh được cỡ bằng tay cầm" → "chỉnh chiều cao; nháy đúp để căn như Khối Ảnh".

**Cần chốt:** ảnh hẹp (ví dụ ảnh dọc nhỏ) mà khung rộng 100 % thì ảnh bị cắt. Có cần thêm nút "vừa ảnh" (khung theo đúng tỉ lệ ảnh) không? Đề nghị có, đặt trong chế độ căn.

---

## 7. D4-2. Tính năng `@` trong Take note

**Ý kiến:** gõ `@tên` → danh sách user và lớp liên quan (học sinh trong lớp, nhân sự) → chọn hiển thị Avatar + tên hoặc chỉ Avatar.

**Hiện trạng:** chưa có. §6.12 ghi "để mốc sau (§14); cần dữ liệu lớp và học sinh". App chưa có tài khoản (một người dùng cục bộ).

**Giải pháp (chuẩn bị nền, chưa làm giao diện thật):**
- Định nghĩa giao diện nguồn người dùng `PeopleSource` (thay được, giống lớp lưu Take note): `search(text) → [{ id, name, avatar, kind: 'student' | 'staff' | 'class' }]`. Bản cục bộ trả rỗng.
- Thẻ lưu: `<span data-mention="id" data-view="avatar|full">`. Thẻ lạ đã được bỏ qua nên an toàn.
- Khi có tài khoản / lớp (cùng hướng Live Course, mục 15) mới làm menu gợi ý và avatar.

**Chạm đặc tả:** giữ §6.12 "để mốc sau". Chỉ bổ sung hai chế độ hiển thị và phạm vi (học sinh, nhân sự, lớp) vào §14.

---

## 8. D4-2. Mở link trong Take note: trong app hoặc cửa sổ mới

**Hiện trạng:** mọi link là `target="_blank"` (`RichText.tsx:26`). Đặc tả §6.12: "mở ở tab mới".

**Giải pháp:**
- Bấm link trong khung Take note / Lesson plan (khi dạy hoặc xem) → hiện menu nhỏ hai dòng: **Mở trong app**, **Mở cửa sổ mới**.
- **Mở trong app:** khung nổi chứa `iframe` (sandbox) trong khung bài học, có ✕ và nút **Toàn màn hình**. Bấm toàn màn hình thì phủ ra ngoài khung bài học như §10.4; ✕ hoặc Esc lùi một tầng (theo luật Esc lùi từng tầng §6.11).
- Trang **chặn nhúng** (nhiều trang cấm `iframe`): trình duyệt không cho biết chắc chắn. Khung hiện dòng "Trang này có thể không cho mở trong app" kèm nút "Mở cửa sổ mới".
- Lúc soạn: bấm link vẫn để sửa chữ như hiện nay (không mở).

**Chạm đặc tả:** §6.12 "mở ở tab mới" → "chọn mở trong app (khung nổi, toàn màn hình) hoặc cửa sổ mới".

**Cần chốt:** có nhớ lựa chọn cho từng link (người soạn đặt sẵn "luôn mở trong app") để khỏi hỏi mỗi lần khi dạy không? Đề nghị: có ô chọn ở thanh nổi khi sửa link, mặc định "hỏi".

---

## 9. E3. Kéo chia vùng Slide / Layer ở thanh bên

**Hiện trạng:** hai nửa cố định bằng nhau (419 / 421 px); chỉ có tay nắm đổi độ rộng thanh bên và Panel. §8.1 ghi "Hai nửa bằng nhau".

**Giải pháp:**
- Thêm tay nắm ngang giữa hai nửa (`ResizeHandle` hướng dọc, `role="separator"`, phím ↑ / ↓ chỉnh).
- Giới hạn mỗi nửa ít nhất khoảng 3 hàng.
- Nhớ tỉ lệ (không phải px) trong `prefs`. Nháy đúp tay nắm thì về 50 / 50.
- Khi đổi sang layer bài học (nửa trên thu còn một dòng "Scene › Slide") thì bỏ qua tỉ lệ này; ra khỏi bài học thì trả lại.

**Chạm đặc tả:** §8.1 "Hai nửa bằng nhau" → "hai nửa, mặc định bằng nhau, kéo chia lại được và được nhớ"; §8.2 tương tự.

---

## 10. G1. Theme

**Ý kiến (4 ý):**
(a) Chuẩn hóa theo token để theme mới (Neo-Brutal, Playful-Game…) tự đồng bộ.
(b) Lập danh sách đối tượng / thành phần đi theo theme.
(c) Mỗi đối tượng trong Panel luôn có nút reset về token.
(d) Đối tượng đã đổi tay thì không đổi theo theme; khi đổi theme thì hỏi "chuyển tất cả về theme?".

**Hiện trạng (đo):**
- (c) đã có nút "Về theme" ở đầu Panel, mờ khi chưa chỉnh riêng; có "Về theme" cả slide (Panel Slide) và cả course (menu course).
- (d) phần đầu đã đúng: đặt màu #ff00ff, đổi sang "Biển đêm" thì màu vẫn giữ.
- (d) phần sau chưa có: đổi theme **không hỏi**. §7.3 hiện ghi rõ "Đổi theme chỉ báo bằng thông báo (không hộp thoại)".
- (a), (b): token đã có (§7.2), nhưng chưa có bảng liệt kê đầy đủ thành phần nào dùng token nào. Một số chỗ có thể còn giá trị cứng (cần rà).

**Giải pháp:**
- **(d) Hỏi khi đổi theme**, chỉ khi course có đối tượng chỉnh riêng (dùng `overrideCount('course')` sẵn có). Hộp thoại: "Đổi sang theme X. Có N đối tượng đang chỉnh riêng." với hai nút:
  - **Giữ chỉnh riêng** (mặc định);
  - **Đưa tất cả về theme** (một bước hoàn tác, gộp với đổi theme).
  - Không có chỉnh riêng thì đổi thẳng, báo bằng thông báo như nay.
- **(c)** giữ nút ở đầu Panel. Thêm **chấm + nút ↺ từng ô** đã chỉnh riêng (§7.3 đã yêu cầu; rà lại các ô còn thiếu).
- **(b) Danh sách thành phần theo theme:** viết `docs/THEME-TOKEN-MAP.md`: bảng *thành phần → phần → token* (slide, layer nền, Text, Hình, Nút, Hotspot, Block, Content Card và từng phần, Quiz Card và từng phần, Quiz, nút loa, Icon Note, khung nổi, Layer Bài học: menu, nút số, khung, Focus…). Kèm kiểm tự động quét mã giao diện bài giảng tìm mã màu / cỡ cứng (CLAUDE.md đã cấm), báo chỗ vi phạm.
- **(a) Chuẩn hóa:** sau khi có bảng (b), bổ sung token còn thiếu để một theme mới chỉ cần đổi tệp JSON. Ví dụ: kiểu viền dày + bóng đặc cho Neo-Brutal, bo lớn + màu tươi cho Playful-Game, đã có `shadow.*`, `border.*`, có thể thiếu "độ lệch bóng đặc", "kiểu chữ nút". Làm thử bằng một theme mẫu thứ ba để chứng minh.

**Chạm đặc tả:** §7.3 "Đổi theme chỉ báo bằng thông báo (không hộp thoại)" → "hỏi khi có chỉnh riêng". Phần (a), (b) bổ sung §7.2.

**Cần chốt:** làm theme mẫu thứ ba (Neo-Brutal hoặc Playful-Game) ngay ở đợt chuẩn hóa để kiểm, hay chỉ lập bảng trước?

---

## 11. H2. Khung nổi trong Layer Bài học mặc định bằng khung bài học

**Hiện trạng:** layer phụ tự dựng của Task hiện đúng tọa độ các đối tượng của nó, chỉ bị cắt theo khung bài học. Course mẫu: hộp gợi ý 700 × 320, Quiz 1000 × 800, trong khung 1320 × 780. §6.11 ghi "Cỡ khung tính theo khung nội dung (ví dụ tối đa 80 %…)" cho Video / Note / Script.

**Giải pháp:**
- **Layer phụ tạo mới trong Task:** khi tạo, đặt **khung nội dung của layer phụ (`box`) = khung bài học hiện tại** (x, y, w, h), và nội dung mặc định (nếu có) phủ hết khung đó.
- **Video, ảnh phóng to, Note, Script trong Task:** cỡ mặc định = khung bài học (thay "tối đa 80 %"), vẫn giữ đúng tỉ lệ nội dung (video 16:9 vừa trong khung; Note 3:4 thì cao bằng khung).
- "Tại thời điểm hiện tại": nếu sau đó khung bài học đổi cỡ thì layer phụ đã tạo **không** tự đổi theo (đề nghị, đơn giản và đoán được), hay có đổi theo? → câu hỏi.

**Chạm đặc tả:** §6.11 đoạn "Giới hạn trong khung bài học": thay "tối đa 80 %" bằng "mặc định bằng khung nội dung".

**Cần chốt:** khi người soạn kéo khung bài học to / nhỏ, các layer phụ đã có có co theo không? Đề nghị **không** (đúng nghĩa "tại thời điểm hiện tại").

---

## 12. I4. Mẫu của tôi cho Task

**Hiện trạng:** Panel Task đã có "Lưu làm mẫu" (mục Mẫu Task, mặc định **gập**, `PanelLesson.tsx:414`). Task, Bài học, layer phụ **không có quick menu**. "+ Task từ mẫu" mở **danh sách chữ dọc** 7 dòng.

**Giải pháp:**
- **Đổi tên** nút thành "Lưu vào Mẫu của tôi…" cho đồng nhất với Block / card.
- **Quick menu cho Task** (cũng là câu hỏi mở ở D3): khi chọn Task (dòng thanh bên hoặc nút số), hiện thanh nổi trên khung bài học với tối đa 6 nút theo §8.4.1:
  - Bố cục Block gốc ▾ (1 màn, 2 màn và tỉ lệ, 3 hàng, lưới);
  - Đổi bên;
  - Nhân đôi;
  - Ẩn / hiện khỏi menu;
  - **Lưu vào Mẫu của tôi**;
  - ⋯ (Áp mẫu, Xuất Task, Xóa…).
- **Bảng chọn mẫu Task bằng thumbnail:** thay danh sách bằng hộp lưới (giống thư viện card có ảnh thu nhỏ):
  - nhóm "Mẫu hệ thống" và "Mẫu của tôi";
  - mỗi ô là ảnh thu nhỏ vẽ Block gốc của mẫu ở khung bài học + tên;
  - dùng chung cho "+ Task từ mẫu" và "Áp mẫu".
  - Ảnh thu nhỏ vẽ lúc mở (dùng bộ vẽ slide có sẵn), không lưu ảnh.

**Chạm đặc tả:** §6.6 (cách chọn mẫu), §8.4.1 / `QUICK-MENU.md` (quick menu Task).

**Cần chốt:** danh sách nút quick menu Task ở trên có đúng ý? (D3 trước đó hỏi "bạn muốn nút nào" chưa có trả lời.)

---

## 13. I6. Âm đúng / sai lấy từ thư viện

**Ý kiến:** Đúng: pháo hoa giấy + 1 âm chúc mừng lấy từ thư viện âm chúc mừng. Sai: 1 âm từ thư viện âm sai.

**Hiện trạng:** Quiz có công tắc "Âm phản hồi" (một âm có sẵn, `quizSound('ok' | 'no')`) và "Pháo giấy khi đúng". Không chọn được âm; không có thư viện âm phản hồi.

**Giải pháp:**
- **Thư viện âm phản hồi có sẵn của app** (đóng gói cùng app, không vào tệp course): hai nhóm **Chúc mừng** (4–6 âm) và **Sai** (3–4 âm), tiếng ngắn dưới 2 giây, có quyền dùng rõ ràng. Có thể tự tạo bằng WebAudio để khỏi lo bản quyền (giống âm bấm `click | pop | tick` hiện nay).
- **Theme quyết định mặc định:** thêm token `quiz.soundCorrect`, `quiz.soundWrong` (tên âm trong thư viện). Theme vui thì âm vui.
- **Từng quiz chỉnh riêng:** ở Panel quiz, thay công tắc "Âm phản hồi" bằng:
  - Âm khi đúng: [Theo theme ▾ / tên âm / Tắt / Tải lên…];
  - Âm khi sai: như trên;
  - nút ▶ nghe thử.
  - "Tải lên" dùng Thư viện tài nguyên của course (I6) cho âm riêng.
- **Pháo giấy:** mặc định bật khi đúng (đã có), giữ công tắc.
- "Lấy 1 âm" hiểu là một âm cố định đã chọn. Nếu muốn **ngẫu nhiên** mỗi lần trong nhóm → câu hỏi.
- Âm phản hồi là tiếng ngắn: không dừng âm đang phát, giống âm bấm chung (§10.2).

**Chạm đặc tả:** mục Quiz (phản hồi), §7.2 thêm token `quiz.soundCorrect / soundWrong`.

**Cần chốt:** "lấy 1 âm thanh từ thư viện" là (a) người soạn chọn một âm cố định (đề nghị), hay (b) mỗi lần đúng / sai app chọn ngẫu nhiên một âm trong nhóm?

---

## 14. K. Tự động cân chỉnh

**Ý kiến (5 ý):**
(1) Cỡ chữ nhất quán trong cùng Block (Text ngoài làm tiêu đề và text trong card).
(2) Viền, bo góc, bóng theo kích thước.
(3) Màu: chọn màu chủ đạo → bảng màu tự sinh; trong một khối, màu hình suy ra màu chữ, viền, bóng, có giới hạn, đủ tương phản.
(4) Nút audio thống nhất trong slide (cả trên khối ảnh, cả khung hover).
(5) Tìm bộ luật để đồng bộ ổn định.

**Hiện trạng:**
- (2) đã có viền / bo theo cạnh ngắn (`autoStyle.ts`: bo 12 % cạnh ngắn trong 4–48, viền s/80 trong 2–6). **Bóng** chưa theo kích thước.
- (3) đã có màu chữ "Auto" giữ màu theme nếu tương phản ≥ 4,5, không thì lấy màu khác của theme (`readableOn`). Chưa có bảng màu sinh từ màu chủ đạo, chưa suy viền / bóng từ màu nền.
- (4) màu nút loa tự chọn theo tương phản với **nền phía sau** (§10.2), nên trên các nền khác nhau sẽ ra màu khác nhau. Đó chính là điều người dùng thấy không nhất quán. Trên khối ảnh, "nền phía sau" là ảnh, không đo được màu chắc chắn.
- (1) chưa có.

**Giải pháp: "Luật thiết kế tự thích ứng" theo 4 giai đoạn, mỗi giai đoạn một bảng luật trong `docs/LUAT-THIET-KE.md` + kiểm tự động:**
1. **Chữ (1):** thang chữ theo vai trò thay cho cỡ tự do: Tiêu đề khối, Tiêu đề card, Nội dung, Chú thích; ánh xạ vào `text.S/M/L/XL`. Text đặt làm tiêu đề trong Block và tiêu đề card cùng vai trò thì **cùng cỡ**. Thêm lệnh "Đồng bộ cỡ chữ trong Block" (một bước hoàn tác) và cảnh báo khi hai đối tượng cùng vai trò lệch cỡ.
2. **Hình khối (2):** thêm luật **bóng theo cạnh ngắn** (độ lệch và độ nhòe theo bậc như bo / viền). Gom 3 luật vào một chỗ, áp khi bật ô "Tự động".
3. **Màu (3):** từ **màu chủ đạo** sinh bảng 5 bậc (rất nhạt → đậm) theo không gian OKLCH (đổi độ sáng, giữ sắc độ, giới hạn độ bão hòa để không lòe loẹt). Trong một khối:
   - Nền = màu khối.
   - Chữ = chọn trong {ink, gần trắng} cái đạt ≥ 4,5 : 1. Ví dụ đúng ý kiến: nền đen → chữ trắng / gần trắng; nền xanh nhạt, cam nhạt → chữ đen / gần đen.
   - Viền = cùng sắc, tối hơn nền một bậc (≥ 3 : 1 với nền slide).
   - Bóng = cùng sắc, độ trong suốt cố định.
   - Giới hạn: mỗi slide tối đa 3 sắc chính + trung tính.
4. **Nút loa (4):** đổi luật §10.2 từ "theo nền phía sau" sang **"một kiểu cho cả slide"**: nền = `accent` của theme, viền trắng, có lớp bóng nhẹ để tách khỏi mọi nền (kể cả ảnh); khung hover cùng một kiểu. Chỉ khi tương phản với **nền slide** dưới 3 : 1 mới đổi, và đổi cho **cả slide**, không từng nút.

**Chạm đặc tả:** §7.2, §7.3 (giá trị suy ra), §10.2 (màu nút loa: đổi luật).

**Cần chốt:**
1. Giai đoạn nào làm trước? Đề nghị: 4 (nút loa, nhỏ, thấy ngay) → 1 (chữ) → 2 (bóng) → 3 (màu, lớn nhất).
2. Nút loa "một kiểu cho cả slide" có đúng ý không, hay muốn "một kiểu cho cả course"?

---

## 15. L. Live Course

**Ý kiến:** dạy online: học sinh cùng làm câu hỏi, giáo viên thấy danh sách học sinh, kết quả từng em và cả lớp; quiz dài thì xem câu đúng / sai nhiều; bài viết thì AI tổng hợp đánh giá; câu hỏi: dùng chung màn hình app hay qua Zoom? Hiện tại: ghi nhớ, chuẩn bị nền.

**Trả lời câu hỏi kiến trúc:** đề nghị **app là nơi làm bài và thu kết quả**, còn hình / tiếng của lớp vẫn đi qua Zoom / Meet. Lý do:
- Đồng bộ "cùng xem một màn thao tác" đòi máy chủ thời gian thực cho cả bài giảng (nặng, khó).
- Mô hình "giáo viên trình chiếu (chia sẻ màn hình qua Zoom) + học sinh mở đường link trả lời trên máy của mình" chỉ cần đồng bộ **trạng thái câu hỏi** và **câu trả lời**, nhẹ hơn nhiều. Kahoot, Quizizz, Nearpod đều làm vậy.
- Về sau có thể thêm "học sinh thấy slide đang chiếu" (đồng bộ chỉ số slide / Task), không cần đồng bộ cả màn thao tác.

**Chuẩn bị nền ngay (không làm tính năng):**
- Bộ máy chạy (`runtime.ts`) đã phát sự kiện ra ngoài (`correct`, `wrong`, `complete`, `enterTask`…). Giữ và **ghi danh sách sự kiện công khai** thành hợp đồng ổn định (tên, dữ liệu kèm).
- Mỗi quiz / câu hỏi có **id ổn định** (đã có) để ghép câu trả lời của học sinh.
- Lớp lưu đã là giao diện thay được (§11.1); Take note cũng vậy. Live dùng cùng cách: giao diện `LiveSession` (mở phiên, phát câu hỏi, nhận trả lời) với bản cục bộ rỗng.
- Ghi vào §14 (sau này): phiên Live, tài khoản học sinh, bảng kết quả (theo em, theo câu), AI tổng hợp bài viết.

---

## 16. Ngoài ý kiến: danh sách trong Lesson plan không thấy dấu đầu dòng

**Hiện trạng:** ảnh `07-Lessonplan-editor.png`: mục "Các bước" chỉ có thanh dọc bên trái, không thấy "•".

**Giải pháp:** kiểm CSS `.lt-doc ul` (có thể `list-style: none` do reset chung). Trả dấu • / số cho `ul` / `ol`, checklist giữ ô tích. Kiểm cả chế độ xem khi dạy.

**Cần chốt:** người dùng xác nhận đây là lỗi (không phải kiểu "trích dẫn" chủ ý).

---

## Thứ tự làm đề nghị

| Đợt | Nội dung | Lý do |
|---|---|---|
| 1 | Mục 1, 2, 9, 16 (thanh bên: kéo vào Block, dán vào Block đích, chia vùng; sửa dấu đầu dòng) | Nhỏ, ít chạm đặc tả, dùng hằng ngày |
| 2 | Mục 3 (bố cục khung bài học) + mục 11 (khung nổi bằng khung bài học) | Cùng một phần mã (`lessonLayout.ts`, `LessonView.tsx`) |
| 3 | Mục 5, 6 (thanh công cụ trình soạn, ảnh) | Cùng `DocEditor.tsx` |
| 4 | Mục 12 (Task: nút lưu mẫu, quick menu, bảng thumbnail) + mục 13 (âm đúng / sai) | Cần chốt danh sách nút và kiểu âm |
| 5 | Mục 10 (theme: hỏi khi đổi, bảng token) + mục 14 giai đoạn 4 (nút loa) | Nền cho K |
| 6 | Mục 14 giai đoạn 1 → 3; mục 8 (link mở trong app) | Lớn hơn |
| Sau | Mục 4 (Task mẫu), 7 (`@`), 15 (Live) | Người dùng hoãn hoặc cần tài khoản / máy chủ |

Mỗi đợt: duyệt "Đề nghị sửa đặc tả" trước, rồi mới code.

## Đề nghị sửa đặc tả (gom lại để duyệt)

| Đặc tả | Hiện ghi | Đề nghị |
|---|---|---|
| §6.8 | Layer bài học: Bài (tên, nhãn) | Bỏ mục Bài |
| §6.10 | Thanh dưới khung nội dung, có tên Task | Menu Task trong khung, góc phải trên, cách 20; không tên Task |
| §6.11 | Lề 115 / 130 / 125 / 0; menu Task cao hơn đầu cột phải; tên bài ở hàng trên | Lề 30 + cột 80 + hở 30; dọc 30 / 30; hai cột thẳng mép trên; ✕ top = menu Task; bỏ tên bài |
| §6.11 | Khung nổi tối đa 80 % khung nội dung | Mặc định bằng khung nội dung |
| §6.12 | Thanh ít nút + menu "+"; không chip ngày; ảnh chỉnh cỡ; link mở tab mới | Thanh icon đầy đủ (mục 5), Date, Dropdown; ảnh chỉnh chiều cao + căn; link chọn mở trong app / cửa sổ mới |
| §7.2 | — | Thêm `quiz.soundCorrect`, `quiz.soundWrong`; token theo bảng THEME-TOKEN-MAP |
| §7.3 | Đổi theme không hộp thoại | Hỏi khi có chỉnh riêng |
| §8.1, §8.2 | Hai nửa bằng nhau | Kéo chia lại, nhớ tỉ lệ |
| §8.2 | Kéo đổi thứ tự đối tượng | Thêm đưa vào / ra Block |
| §8.6 | — | Luật đích của Dán |
| §10.2 | Màu nút loa theo nền phía sau | Một kiểu cho cả slide |
