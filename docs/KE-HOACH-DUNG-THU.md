# Kế hoạch code đợt dùng thử theo đối tượng (Nhóm 0, A, B, C)

Trạng thái: **dự thảo chờ duyệt (16/11/2026, phiên 14)**. Nguồn yêu cầu: `docs/Y-KIEN-DUNG-THU.md` (kể cả mục "Đã chốt khi đối chiếu cách hiểu"). Chưa code, chưa sửa `SPEC.md`. Việc dưới đây mô tả theo **mã việc** (số nhóm · thứ tự ý kiến) để đối chiếu từng ý.

**Giới hạn:** chưa xem được các ảnh `[ảnh]` trong doc; việc nào phụ thuộc ảnh được đánh dấu 🖼 và cần người dùng xác nhận (hoặc Claude đọc ảnh) trước khi code.

## 1. Hiện trạng đã kiểm trong mã (cơ sở của kế hoạch)
- **Ô số** `NumberField` (`src/ui/fields.tsx`): 49 chỗ dùng ở 4 tệp. Hiện: nhãn dài hơn 2 ký tự thì hiện "↔" (kéo ngang đổi giá trị), mũi tên bàn phím, hậu tố `suffix`; **chưa có nút tam giác**.
- **Panel** (`Panel.tsx`): `Geometry` (Trong Block, Kích thước và vị trí: X Y, W H, Xoay, **Ẩn lúc đầu và Khóa là `Switch`**), `StyleFields` (viền, bo, bóng, màu), `Content` (Text: textarea rồi `ItemList` "Nội dung n", rồi `SoundSection`), `Actions` (Thứ tự: nút chữ Trên cùng, Dưới cùng; Nhân bản, Xóa), `BlockLayoutFields`.
- **Mặc định theo theme** nằm ở `themeDefaults` (`src/lecture/style.ts`): viền Text = 0, bo = 0, Line dày `border.thick × u` = 4, Audio nền `card`, viền `ink` (thin = 2), bóng nhẹ, tròn; Video nền tối, không viền; Icon tròn nền `card`, không viền.
- **Kích cỡ khi tạo** ở `makeObject` (`src/core/courseOps.ts`): Audio / Icon / Note 96 (M), Video 171 × 96, Hình 400 × 300 nhưng `img.ratio` chưa đặt (= Tự do).
- **Block:** `BLOCK_SPACING = { gap: token:space.md, padding: token:space.md }` (cả hai = 20). `newRootBlock` của Task cũng dùng `space.md`. **Mẫu "Block trống" đã có** (cải chính: trước đây tôi nói chưa có). Panel Block vẫn hiện mục Âm thanh (`SoundSection` cho mọi loại trừ Text / Nút / Hình).
- **Quiz Card:** ô đáp án (`.lq-opt`, `.lq-tf__btn`…) dùng **cùng biến** `--lc-fill / --lc-border / --lc-line / --lc-radius` với khung card, và `look.noFill` đặt `fill = transparent, border = 0` cho cả hai. Đó là nguyên nhân C2.2.
- **Quiz đối tượng:** `QuizObjPanel` + `OptViewFields` (dropdown "Nội dung đáp án": Chỉ chữ, Chỉ ảnh, Ảnh trên chữ dưới, Chỉ icon, Icon + chữ); khoảng cách mặc định ở Panel là 12; đáp án là danh sách chữ, hình ở `optPics`; `QOption` chưa có video / audio.
- **Quick menu:** `quickItems.tsx` (1797 dòng), mỗi nút là `QItem { label, text?, icon?, prio, pop?… }` nên "icon hóa" = thêm `icon`, giữ `label` làm tên đọc và chú thích.
- **Bóng:** token `shadow` của theme là chuỗi CSS; chưa có khóa màu bóng trong `ObjStyle`.
- **Bộ kiểm hiện có chịu ảnh hưởng:** `e2e` 39 tệp; chuỗi bị đổi tên: "Nội dung n" (4 chỗ), "Hình 0" (2), "Ẩn lúc bắt đầu" (3), "Về theme" (10), "Lưu vào Mẫu của tôi" (2), `data-scrub` (1). Công tắc `role="switch"` của Khóa / Ẩn nếu đổi sang ô tích sẽ đổi vai trò.

## 2. Nguyên tắc thực hiện
1. **Mọi giá trị mặc định mới** đi qua `themeDefaults` hoặc `makeObject`, không rải mã cứng (SPEC §1.3, §7.3). Đối tượng cũ chưa chỉnh riêng sẽ đổi giao diện theo mặc định mới (Video, Icon); **cỡ** (S, 4:3, độ dày Line) chỉ áp cho đối tượng **mới tạo**, không đụng đối tượng đã có.
2. **Một điều khiển, một chỗ** (SPEC §1.1.4): ô số, ô tích, hàng icon làm thành thành phần dùng chung ở `src/ui/fields.tsx`; các Panel chỉ gọi.
3. **Mọi thay đổi dữ liệu qua `edit`**, hoàn tác được; xóa vẫn hỏi.
4. **Dữ liệu:** thêm khóa mới (màu bóng, tùy chọn nội dung / kiểu của Quiz đối tượng, kiểu đáp án của Quiz Card) → cập nhật `schema/course.schema.json`, **`formatVersion` 4 → 5** (một lần, ở đợt 1), hàm chuyển 4 → 5 chỉ đóng dấu số bản (khóa mới đều tùy chọn).
5. **Phiên bản app:** mỗi đợt là một lệnh "code", tăng `0.7.n` (đợt dùng thử tách khỏi mốc 7 nhưng vẫn mang số của mốc đang mở).
6. Mỗi đợt xong: báo "đã code, chưa chạy test"; viết sẵn kiểm (đơn vị + trình duyệt) cho từng ý bên dưới, chưa chạy; sửa các ca cũ bị đổi tên. Chạy test khi người dùng ra lệnh.

## 3. Giải pháp theo từng nhóm

### Nhóm 0 · Chung
| Mã | Giải pháp | Nơi sửa |
|---|---|---|
| 0.1 | Lề trang 30 ở bốn phía: thêm **4 đường bắt dính** (x = 30, x = W − 30, y = 30, y = H − 30) vào bộ bắt dính hiện có, kèm đường dẫn nét mờ khi đang kéo. Việc "menu dọc / ✕ của Task bám lề 30" là **"sau này"** nên **chưa làm** (hiện lề an toàn của bài học là 115 / 130 / 125 / 0), chỉ ghi vào nhật ký. | `snap.ts`, `Stage.tsx` |
| 0.2 | Làm lại `NumberField`: **hai tam giác ▲▼ xếp dọc nằm trong ô**, bấm giữ lặp lại; **nhãn nằm trong ô** (X, Y, W, H, độ, … màu nhạt), **đơn vị sau số** (px, °, %) màu nhạt; bỏ nút "↔" trước ô (kéo ngang trên nhãn vẫn giữ, nhãn đổi con trỏ `ew-resize`). Giữ `aria-label`, `data-scrub`, mũi tên bàn phím, Shift = bước lớn. Chuẩn hóa hàng: mọi ô số cùng chiều cao, mép trái và mép phải thẳng hàng với các nhóm điều khiển khác (lưới cột cố định của `.ui-row`). Áp cho **cả 49 chỗ** dùng. | `fields.tsx`, `ui.css`, `panel.css` |
| 0.3 | Icon / Audio / Video / Icon Note mới tạo **cỡ S = 64** (Video 114 × 64). | `courseOps.ts` `makeObject` |
| 0.4 | **Ô màu bóng**: thêm khóa `style.shadowColor` (tùy chọn); `resolveStyle` dựng bóng từ token (`soft`, `solid`) rồi thay màu bằng `shadowColor` khi có; Panel hiện ô màu cạnh nhóm bóng ở mọi đối tượng có bóng (Text, Nút, Hình, Icon, Audio, Video, Block, card). Chế độ tự động màu: chưa làm. | `types.ts`, `style.ts`, `Panel.tsx`, schema |
| 0.5 | **Công thức viền / bo tự động** (chờ duyệt, xem `Y-KIEN-DUNG-THU.md`): hàm thuần `autoBorder(s)`, `autoRadius(s)` ở tệp mới `src/core/autoStyle.ts`, có kiểm đơn vị. Dùng chung cho mọi khối. | `autoStyle.ts` (mới) |
| 0.6 | **Ô tích dùng chung** `CheckField` (ô tích + nhãn) ở `fields.tsx`. Dùng cho: Khóa, Ẩn lúc đầu (A1.6, áp **mọi khối** qua `Geometry`), Viền, Bo góc (0.5). Các `Switch` còn lại giữ nguyên (xem câu hỏi Q1). | `fields.tsx`, `Panel.tsx` |
| 0.7 | **Khoảng hở hàng Panel**: một biến `--ui-row-gap` cho `.ui-row` và mục; rà các chỗ "dính sát" (Audio, mục Thứ tự, Thao tác). | `ui.css`, `panel.css` |

### Nhóm A · Đối tượng đơn
**A1 Text** (chuẩn cho các khối khác):
1. **Nội dung → "Text"**: đưa `‹ Text x/y ›` và dãy `[Text 1] × [Text 2] …` lên **đầu mục**, trên ô nhập; ô nhập; Âm thanh (Tải lên, Tạo âm) đi theo Text đang chọn. Đổi nhãn "Nội dung n" → "Text n" (ở `ItemList`, mặc định tên mục theo loại: Text n, Hình n, Nút n). "Biểu tượng media" → "Vị trí".
2. **Hàng thứ tự (4 ô) và hàng thao tác (2 ô)** đổi sang **icon trong ô chữ nhật**, chia đều, căn hai mép (Trên cùng, Lên, Xuống, Dưới cùng; Nhân bản, Xóa). Tên đọc qua `aria-label`.
3. **Xoay**: icon độ ở cạnh số 0 (theo 0.2); ô kéo dài đến mép phải của hàng trên.
4. **X, Y, W, H**: nhãn trong ô (0.2), nhóm Vị trí / Kích thước chia đều, mép trái thẳng với các nhóm Icon (S, M, L, XL).
5. **Khóa** cùng hàng **Ẩn lúc đầu**, dùng ô tích (0.6).
6. **Cỡ riêng**: "px" sau số, tam giác trong ô (0.2).
7. **Viền, Bo góc**: mỗi dòng `[☐] [số] [màu]`. Không tích → ô số **vô hiệu nhưng vẫn hiện giá trị theo công thức**; tích → đặt giá trị công thức (`autoBorder`, `autoRadius`), mỗi lần bật / tắt đều về mặc định, nhập đè được. Mặc định Text = không tích (giữ `borderW = radius = 0`). Dữ liệu vẫn là `style.borderW`, `style.radius` (0 = tắt), không thêm khóa.
8. **Quick menu Text**: `‹ Text x/y ▼ ›` (1 text thì chỉ "+ Text"; nhiều thì bấm mở danh sách chọn text, "+ Text" ở cuối), Cỡ, Căn (icon; mặc định trái), Màu (icon vẽ **màu hiện tại**), Co khít chữ (icon co dọc như ở Panel), "+ Audio" (bấm là mở hộp tải audio). Gom Căn dọc, âm đọc… trong `⋯` như hiện nay.

**A2 Hình**: Panel như Text: `‹ Hình x/y ›` lên đầu; tên Hình 1, Hình 2, "+ Hình" (bỏ "Hình 0"; chỉ mục lưu vẫn bắt đầu từ 0, chỉ đổi cách hiển thị). Quick menu icon hóa: Màu (chấm màu hiện tại), Khung (nhãn tỉ lệ `a:b` hiện tại), chữ nhật / tròn (icon của dạng đang dùng), "+ Hình" = `+ [icon ô hình]`, "+ Text", "+ [icon loa]". **Hình mới tạo: `img.ratio = '4:3'`** (400 × 300 đã đúng 4:3); Hình "Tròn" giữ 1:1 (xem Q4).

**A3 Line**: Line mới tạo `style.strokeW = 1`; thang chọn **1–9** (Panel và quick menu: nút 1–9, nhập số kẹp 1–9); Panel theo mẫu Text (ô số mới, viền không có). Line cũ giữ độ dày hiện có (dữ liệu cũ không có `strokeW` vẫn theo theme = 4, chỉ Line mới có 1).
**A4 Nền**: không đổi.
**A5 Audio**: chỉ khoảng cách hàng (0.7).
**A6 Video**: `themeDefaults.video` → nền `card` (trắng), viền `ink` mảnh, bóng nhẹ, **nút play đỏ** (dấu Play đã vẽ riêng màu đỏ từ token; bỏ vòng tròn đỏ nếu còn); cỡ S; Panel theo Text.
**A7 Icon**: mặc định trùng Audio: Icon tròn có **viền `ink` mảnh và bóng nhẹ** (thêm vào `themeDefaults.icon` nhánh `shape = circle`), cỡ S. Mục "Biểu tượng" thành **một ô sổ**: hiện biểu tượng đang dùng, bấm mở lưới thư viện (popover) để chọn.
**A8 Icon Note**: cỡ / viền / bóng như Icon (A7); **bỏ ô sổ thư viện biểu tượng**; chữ ở khung Note khi bấm lần 1 nhỏ hơn **2 cấp** so với hiện tại (xem Q5); Panel Note: thay các nút chữ "+ Ảnh", "Đường kẻ" … bằng **nút icon SVG** (thêm icon vào bộ icon app nếu thiếu).
**A9 Nút**: Cỡ S, M, L, XL đổi **cả kích thước (w, h) và cỡ chữ**, giữ ô Cỡ riêng; thứ tự: Màu nền, **Màu chữ** (xuống dưới), Viền `[số][màu ▼]`, Bóng `[Không][Nhẹ][Đặc][màu ▼]` (dùng 0.4); phần Nội dung `‹ Nút x/y ›`, `[Nút 1] [Nút 2] [+ Nút]`, Âm thanh; quick menu giữ, thêm icon + chú thích rê chuột.
**A10 Hotspot**: Panel dùng đúng bố cục Text (những phần không áp dụng thì bỏ).

### Nhóm B · Block, Nhóm, Chọn nhiều
| Mã | Giải pháp |
|---|---|
| B1.1 | Danh sách mẫu Block hiện có: Trống, 1 cột, 2 cột, 3 cột, Hàng 2 ô, Hàng ảnh–chữ, Lưới 2×2, Lưới 3×2, Danh sách dọc. Sửa thành đúng danh sách người dùng: **Trống · 1 cột · 2 cột · 3 cột · Lưới (mặc định 2×2, chỉnh hàng / cột bên trong) · Ảnh–Chữ · Danh sách** (bỏ "Hàng 2 ô"; gộp Lưới 2×2 / 3×2 thành một mục "Lưới"). |
| B1.2, B2 | `BLOCK_SPACING = { gap: 20, padding: 0 }`; áp cho Block mới, mọi mẫu, Block con (bỏ các `padding: 0` rải rác thành mặc định chung); `gap` của mẫu Ảnh–Chữ ("Nội dung") từ `space.xs` về 20. Task mới: Block gốc `padding: 0`. Block cũ giữ nguyên. Nút "đặt lại" và dấu "đã chỉnh riêng" so với giá trị mới. |
| B1.3 | Panel Block theo bố cục Text (ô số mới, ô tích, khoảng cách hàng). |
| B1.4 | **Bỏ Âm thanh của Block**: không hiện mục Âm thanh và nút loa cho Block; dữ liệu `audios` của Block cũ (nếu có) giữ trong tệp nhưng không phát. |
| B1.5 | **Kiểu** của Block: Nền (bảng màu thêm "Tải ảnh lên": ảnh nền lưu `style.fillImage = asset:…`, cắt theo bo), Viền `[☐][số][màu]`, Bo `[☐][số]`, Bóng `[loại][màu]` (0.4, 0.5, 0.6). Cần khóa mới `style.fillImage`. |
| B1.6 | Quick menu Block: `[Ngang]` `[Căn]` `[+ Cột]` `[+ Hàng]` `[Khoảng cách ▼]` (popover số khoảng cách + nút đặt lại 20); **"Lưu vào Mẫu của tôi" chuyển vào `⋯`**. 🖼 Ảnh mẫu chưa xem. |
| B3, B4 | Quick menu nhóm / nhiều đối tượng, icon hóa tối đa: `[Căn ▼]` · `[Nhóm / Bỏ nhóm]` · `[Đồng dạng]` (hàm mới `matchLook`: sao chép từ đối tượng chọn đầu sang các đối tượng còn lại **hình dạng, viền, bóng và màu**: `radius`, `borderW`, `borderColor`, `shadow`, `shadowColor`, `fill`, `color`, dạng tròn / chữ nhật của Hình) · `[Đồng cỡ]` (đã có ở Panel, thêm vào menu) · `[Gói vào Block]`. Chọn một **nhóm**: chỉ các nút áp dụng được cho nhóm (Căn, Bỏ nhóm, Đồng dạng, Đồng cỡ, Gói vào Block). "Nhóm" chỉ hiện khi không sinh đối tượng mới (vốn không sinh). |

### Nhóm C · Card và Quiz
| Mã | Giải pháp |
|---|---|
| C1.1 | **Content Card**: phần Ảnh (và các phần cùng loại: Nội dung chung, video, ảnh cột / mặt Flashcard) **bật thì khung hiện trên màn thao tác** dù chưa có ảnh (khung mờ có viền nét đứt như ô trống); **khi dạy / Xem trước vẫn ẩn** nếu rỗng (Q3). Nút Audio **căn giữa ngang** với thẻ (ví dụ "Animal"). 🖼 Ảnh mẫu chưa xem. |
| C1.2 | **Âm thanh gom vào một mục breadcrumb**: kiểm kê mọi chỗ có âm thanh trong Panel card (`PanelCard.tsx`: nút nghe, âm câu hỏi, `SoundSection` ở thân Panel) và đưa vào **một cấp riêng "Âm thanh"** (`part = 'audio'`, thêm vào `cardLevel`), bấm mục Âm thanh ở danh sách Phần hoặc bấm nút nghe trên màn thao tác đều tới đó; thân Panel card không còn mục Âm thanh nằm cuối. |
| C2.1 | **Quiz Card**: phần Ảnh câu hỏi, các mục "Nội dung chung" hiện trên màn thao tác ngay khi phần được bật; bấm vào phần nào cũng ra breadcrumb tương ứng (mở rộng `Stage.tsx` bấm phần → `part`). "Nội dung chung": mặc định có **một khung hình**; có text hoặc audio thì hiện text và nút audio riêng. Cần sửa SPEC §4.3 / §5.1 (đã được cho phép). |
| C2.2 | **Tách kiểu card / đáp án**: card dùng `--lc-card-fill/-border/-radius` (theo `look.fill/border/radius/noFill`); ô đáp án dùng `--lc-opt-fill/-border/-radius` **tính từ theme**, không từ chỉnh riêng của card, và có chỉnh riêng ở khóa mới `look.optFill`, `look.optBorder` (bật / tắt + dày), `look.optRadius`. Panel Quiz Card › Kiểu có hai nhóm: **Card** (nền, viền, bo, bóng) và **Đáp án** (nền, viền, bo), mỗi ô có "Về theme". Tình huống kiểm: True / False, bỏ nền và viền card → ô True, False **vẫn giữ** nền, viền. |
| C3.1 | Khoảng cách mặc định của Quiz đối tượng = 20 (Panel đang mặc định 12; view dùng `look.gap` của theme). Đặt `20` làm mặc định ở cả Panel và view, mọi loại Quiz đối tượng. |
| C3.2 | **Ô nội dung Quiz** (Chọn một, Chọn nhiều; xem Q2): hàng 1 Câu hỏi `[☐ Text] [☐ Audio]` (chọn một hoặc cả hai); hàng 2 Đáp án `[Ảnh ▼ / Video / Audio / None]` + `[☐ Text]` (mặc định Ảnh + Text); nhập liệu: câu hỏi `[ô text] [icon audio] [Tải lên]`; mỗi đáp án `[ô text] [icon ảnh / video / audio] [Tải lên] [×]`; nút "+ Thêm câu" (hiểu là **+ Thêm đáp án**, Q2). Dữ liệu mới: `config.qContent = { text, audio }`, `config.optContent = { media: 'img'|'video'|'audio'|'none', text }` (đáp án cũ `optView.content` được ánh xạ khi đọc: text → none + text; img → img; imgText → img + text; icon / iconText giữ đọc được, không còn trong dropdown), `QOption` thêm `video`, `audio`; câu hỏi thêm `config.promptAudio`. |
| C3.3 | **Trình bày**: câu hỏi: Audio (nếu có) trước, rồi Text. Đáp án Ảnh / Video: khung **4:3**; ảnh không text → chỉ khung ảnh; ảnh + text → một khung đáp án, ảnh trên, text dưới (ảnh nằm trong khung đáp án, lề trên, phải, trái trùng lề khung). Audio: nút cỡ M; Audio không text → chỉ nút; Audio + Text → một khung đáp án, Audio trên, Text dưới. Chỉ text → như cũ. Video / Audio trong ô đáp án: bấm **nút Play / Audio** để xem / nghe, bấm chỗ khác trong ô để chọn đáp án (Q6). |
| C3.4 | **Kiểu đáp án của Quiz đối tượng**: nền (mặc định theo theme + chọn màu), viền và bo (chỉ tích có / không, **mặc định có**) → `config.optStyle = { fill?, border?, radius? }`, hiện ở mục Kiểu của Quiz đối tượng, áp cho các khối đáp án A, B, C. |

## 4. Chia đợt code (mỗi đợt một lệnh "code", dừng chờ "chạy test")
| Đợt | Nội dung | Phụ thuộc | Rủi ro chính |
|---|---|---|---|
| **1 · Nền chung** | 0.2 (ô số mới), 0.6 (ô tích), 0.7 (khoảng hàng), 0.5 (công thức + kiểm đơn vị), 0.4 (màu bóng), **formatVersion 5** (schema + hàm chuyển + `validate`), 0.1 (bắt dính lề 30) | — | Đổi 49 chỗ dùng ô số; nhiều ca e2e chạm ô số |
| **2 · Đối tượng đơn (A)** | A1 → A10, 0.3 (cỡ S), mặc định Video / Icon / Line / Hình 4:3, quick menu icon hóa theo nhóm A | Đợt 1 | Nhiều ca e2e đổi tên ("Text n", "Hình n", "Về theme", thứ tự) |
| **3 · Block, Nhóm, Chọn nhiều (B)** | B1 → B4, bỏ âm Block, ảnh nền (`fillImage`), `matchLook` | Đợt 1, 2 | Mặc định lề 0 làm lệch bố cục các ca test dựng bằng Block |
| **4 · Card (C1, C2)** | khung phần bật, gom Âm thanh, tách kiểu card / đáp án, sửa SPEC §4.3 / §5.1 | Đợt 1 | `cardLevel` và quick menu card đã phức tạp (7.7); phải giữ cấp Panel và Esc |
| **5 · Quiz đối tượng (C3)** | khoảng cách 20, bảng chọn nội dung, nhập liệu, trình bày ảnh / video / audio, kiểu đáp án | Đợt 1, 4 | Mô hình đáp án mới, tương thích dữ liệu cũ, Video / Audio trong ô đáp án |

Mỗi đợt kèm: kiểm tự động mới cho từng mã việc (đơn vị + trình duyệt), sửa các ca cũ đổi tên, cập nhật `docs/QUICK-MENU.md`, `docs/KIEM-THU-TAY-*`, nhật ký, và mục "Kiểm tra lại các điều chỉnh đã code" trong doc dùng thử.

**Đề nghị sửa đặc tả** (người dùng đã cho phép, áp khi code đợt liên quan): §4.3 / §5.1 (khung phần bật hiện khi soạn; Quiz Card "Nội dung chung" mặc định có khung hình); §3 và §9 (ô số có tam giác, đơn vị trong ô; ô tích; viền / bo có tick và công thức tự động; màu bóng); §3 (mặc định Icon / Audio / Video / Icon Note cỡ S, Video nền trắng viền đen, Hình 4:3, Line dày 1); §2.9 (lề Block = 0, khoảng cách 20; bỏ âm Block); §5.2 (Quiz đối tượng: nội dung câu hỏi / đáp án, Video / Audio, kiểu đáp án); §2.1 `formatVersion` 5.

## 5. Điểm cần người dùng chốt trước khi code
1. **Q1 · Ô tích thay công tắc:** chỉ thay ở Khóa, Ẩn lúc đầu, Viền, Bo (đề nghị), hay thay **mọi** công tắc gạt trong Panel (28 chỗ: Xuống dòng, Tự do trong Block, Khung tròn, Phân biệt hoa / thường, công tắc phần của card…)?
2. **Q2 · C3:** (a) "Thêm câu" ở Quiz đối tượng là **thêm đáp án** hay thêm câu hỏi? (Quiz đối tượng hiện chỉ có một câu hỏi, SPEC §5.2.) (b) Bảng chọn nội dung áp cho **Chọn một và Chọn nhiều** (đề nghị); Kéo thả, Nhập chữ, Vùng bấm giữ như hiện nay?
3. **Q3 · C1.1 / C2.1:** khung ảnh rỗng chỉ hiện **khi soạn** (đề nghị; khi dạy vẫn ẩn như SPEC §4.3), hay cũng hiện khi dạy?
4. **Q4 · A2:** Hình "Tròn" (ô vuông) giữ tỉ lệ 1:1 (đề nghị) hay cũng 4:3?
5. **Q5 · A8:** chữ khung Note "nhỏ hơn 2 cấp": hiện đang cỡ nào? (Đề nghị: lùi hai bậc trong thang S / M / L / XL, thấp nhất là S, và nếu đã ở M thì dùng cỡ S rồi giảm thêm 1 bậc nội bộ; cần xem ảnh hoặc số đo cụ thể.)
6. **Q6 · C3.3:** bấm vào ô đáp án có Video / Audio: bấm nút Play / Audio thì phát, bấm chỗ khác thì chọn đáp án (đề nghị), đúng ý chưa?
7. **Q7 · Mặc định cũ:** Video / Icon (nền, viền, bóng) đổi qua `themeDefaults` nên đối tượng **cũ chưa chỉnh riêng** cũng đổi giao diện; cỡ S, Hình 4:3, Line dày 1 chỉ áp cho đối tượng **mới**. Đồng ý?
8. **Q8 · Block gốc của Task:** lề mặc định 0 áp cho Task mới (đề nghị) hay giữ 20 cho riêng Block gốc?
9. **Q9 · Công thức viền / bo** (`Y-KIEN-DUNG-THU.md`): duyệt hoặc chỉnh.
10. 🖼 Cần đọc ảnh: A1 (Panel và quick menu Text, hàng thứ tự / xoay), A8 (Panel Note), B1 (lề, quick menu Block), B3, C1 (khung ảnh, nút Audio với thẻ Animal), C2.1, C3.1. Cho phép Claude đọc ảnh trong doc, hoặc người dùng mô tả những điểm khác với chữ.
