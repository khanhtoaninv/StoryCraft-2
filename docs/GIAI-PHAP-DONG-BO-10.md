# Giải pháp cho ý kiến đồng bộ lần 10 (17/11/2026)

Nguồn: `docs/Y-KIEN-DUNG-THU.md`, mục "Ý kiến mới, đồng bộ lần 10" và "Đã chốt khi hỏi lại". Đối chiếu lại với doc checklist `ee4d8a21` (rev 5519): đủ mọi đề xuất / điều chỉnh, không sót. Nhóm E, F, G, I, J, K, L và các ô tích không kèm đề xuất: giữ hiện trạng (câu chốt 6).

**Đã code ở `0.7.21` (17/11/2026), chưa chạy test** (cả 5 đợt trong một lần "code"; chi tiết và chỗ tự quyết ở `docs/NHAT-KY.md`, mục "Đợt 0.7.21"). Mỗi mục có: **hiện trạng** (đọc mã), **giải pháp**, **tệp sẽ sửa**.

---

## Đợt 1. Ô nhập, khoảng cách, chi tiết panel (nhỏ, không đổi dữ liệu)

| # | Ý kiến | Hiện trạng | Giải pháp | Tệp |
|---|---|---|---|---|
| 1.1 | 0.2 Nút tam giác ở mọi ô số, không đóng viền | `NumberField` có cụm `ui-num__spin` có viền / nền riêng | Bỏ viền và nền của cụm tam giác, chỉ còn 2 tam giác mờ, đậm lên khi rê. Rà các ô `type="number"` còn viết tay, đổi sang `NumberField` | `src/ui/fields.tsx`, `src/ui/ui.css`, các Panel |
| 1.2 | 0.2 Đơn vị và nhãn X, Y, W, H đặt ngay sau số; ° sát số 0 | Nhãn 1–2 chữ nằm trước số; đơn vị nằm cuối ô (sát tam giác) | Ô số co theo độ dài chữ số (`size` / đo `ch`), phần đuôi (đơn vị hoặc nhãn X, Y, W, H) đứng ngay sau số, chữ mờ; tam giác vẫn ở cuối ô. Nhãn dài (Cỡ, Độ dày…) vẫn ở cột nhãn bên trái | `src/ui/fields.tsx`, `src/ui/ui.css` |
| 1.3 | 0 Icon màu trên Quick menu thành hình chữ nhật, cỡ như icon ảnh | Chấm tròn màu hiện tại | Ô chữ nhật bo nhẹ, cùng khung với icon ảnh (đo icon ảnh để lấy đúng cỡ); áp cho mọi nút màu trên Quick menu | `src/app/quickItems.tsx`, `src/app/app.css` |
| 1.4 | 0 Nút x trong ô nhập chữ ngắn | `TextField` là `<input>` trơn | Thêm nút x nằm trong ô (chỉ hiện khi ô có chữ), bấm thì xóa chữ và lưu ngay (không xóa ô). Rà các `<input>` chữ viết tay trong Panel, đổi sang `TextField` | `src/ui/fields.tsx`, các Panel |
| 1.5 | 0 Panel Layer: khoảng cách "Tải ảnh nền lên" – Cảnh nền | Hàng dính nhau | Dùng khoảng hàng chuẩn của Panel (như A1.2) | `src/app/Panel.tsx` |
| 1.6 | A1 Bỏ "Audio của Text 1" và "Khi dạy, bấm biểu tượng loa…"; làm tương tự ở Hình và các khối khác | Câu hướng dẫn ở `PanelInteract.tsx:857`, Video `Panel.tsx:1472` | Bỏ dòng tiêu đề "Audio của …" và câu hướng dẫn ở mọi mục Audio (Text, Hình, Nút, Card…). Câu của Video giữ hay bỏ: bỏ luôn cho nhất quán | `src/app/PanelInteract.tsx`, `src/app/Panel.tsx` |
| 1.7 | A1 Tên audio ("Hello Puppy") dóng hàng với nhãn Audio và nút x | Tên nằm hàng riêng, lệch | Tên tệp nằm cùng hàng với nhãn Audio, nút x ở cuối hàng | `src/app/PanelInteract.tsx` |
| 1.8 | A1 Ẩn lúc đầu / Khóa thụt vào, thẳng cột các ô trên | Hàng bắt đầu từ mép trái Panel | Đặt hàng vào cột điều khiển (mép trái 105, như các hàng trên) | `src/app/Panel.tsx` |
| 1.9 | A1 Icon Reset mờ trước ô Xoay | Chưa có | Icon ↺ mờ, bấm thì Xoay = 0 (đi qua hàm chỉnh sửa trung tâm, hoàn tác được); ẩn khi đã là 0 | `src/app/Panel.tsx` |
| 1.10 | A2 Khối ảnh: "Tải ảnh lên" dính "Phóng ảnh"; hàng Tệp ảnh thiếu nút x | Như ý kiến | Khoảng hàng chuẩn; nút x ở hàng Tệp ảnh, bấm thì hỏi xác nhận (SPEC 8.8) rồi bỏ ảnh, khối trở về màu nền | `src/app/Panel.tsx` |
| 1.11 | A5 Nút Audio độc lập: hàng Link cách các hàng trên | Dính | Khoảng hàng chuẩn | `src/app/Panel.tsx` |
| 1.12 | B1.6 Quick menu Block có cả "+ Cột" và "+ Hàng" | Lưới có cả hai; Block ngang chỉ "+ Cột", Block dọc chỉ "+ Hàng" (`quickItems.tsx:1212`) | Luôn hiện cả hai. Lưới: như cũ. Block ngang bấm "+ Hàng" (hay Block dọc bấm "+ Cột"): xem "Đã chốt" 2 | `src/app/quickItems.tsx`, `src/app/commands.ts` |
| 1.13 | B3 Quick menu Nhóm: mục sổ xuống cũng icon hóa, rê chuột có chú thích | Nút chính đã là icon; mục trong danh sách sổ (Căn trái, giữa…) còn là chữ | Mục sổ xuống thành lưới icon, mỗi icon có `title` và chú thích nhỏ khi rê. Không đụng menu ⋯. Áp cho chọn nhiều (B4) vì dùng chung | `src/app/quickItems.tsx` |
| 1.14 | C1.1 Content Card: khoảng "Tải ảnh lên" – Khung cắt; nút Nghe sang trái tiêu đề | Nút Nghe ở bên phải tiêu đề | Khoảng hàng chuẩn; đặt nút Nghe trước tiêu đề (cùng hàng, căn giữa theo dòng) | `src/app/PanelCard.tsx`, `src/lecture/card/CardView.tsx`, `card.css` |
| 1.15 | C2 Quiz Card: khoảng "Tải ảnh chung lên" – Chỉnh khung | Dính | Khoảng hàng chuẩn | `src/app/PanelCard.tsx` |

---

## Đợt 2. Khối Hình / Text: cấu trúc panel mới (đổi dữ liệu)

**Hiện trạng.** Mỗi đối tượng Hình có `img.items[]` (Hình 1, 2…, hiện lần lượt); mỗi mục có `kind` = `image | color | sample` và `shape` riêng. Text có `text[]` (Text 1, 2…). Nền, viền, bo, bóng, độ đậm nằm ở `obj.style`, dùng chung cho mọi Hình / Text của đối tượng. Không chỉnh riêng được từng khối.

**Giải pháp.**
1. **Dữ liệu:** thêm `Obj.looks?: ObjStyle[]`, song song với Hình / Text 1, 2…. Kiểu của khối n = `obj.style` (phần chung) đè bởi `looks[n]`. Phần riêng mỗi khối: màu nền, ảnh (`src`, khung cắt), viền, màu viền, bo góc, bóng, màu bóng, độ đậm; với Text thêm cỡ, màu chữ, căn lề (để Quick menu A1.3 tác động lên Text đang chọn).
2. **Dạng (Chữ nhật / Tròn) và Tỷ lệ** chuyển về phần Định dạng chung của đối tượng (`obj.style` / `img.ratio`), không còn `shape` riêng từng mục.
3. **Bỏ phân biệt Màu đặc / Ảnh:** có ảnh thì ảnh phủ khối; không có ảnh thì khối tô màu nền. Bỏ `kind`.
4. **Khối mới** (+ Hình, + Text) chép nguyên `looks` của Khối 1. Mỗi khối chỉnh riêng được. **Nút Đồng bộ** ở phần Nền của khối n: chép lại 6 thông số của Khối 1 (màu nền, ảnh, viền, bo góc, bóng, độ đậm). Khối 1 không có nút này.
5. **Chuyển dữ liệu cũ** (`formatVersion` 6 → 7, cập nhật `course.schema.json`, viết hàm chuyển, ghi nhật ký): `obj.style` phần nền chép vào từng `looks[n]`; mục `color` → nền = màu đó; mục `image` → giữ ảnh; mục `sample` (ảnh minh họa mẫu) → thành khối màu nền theo theme (ảnh mẫu không còn, "Đã chốt" 3); `shape` lấy theo Hình 1.
6. **Panel** theo đúng cấu trúc người dùng vẽ:
   - Định dạng: Dạng [Chữ nhật] [Tròn]; Tỷ lệ [Tự do, 1:1, 4:3…].
   - Nội dung: `< Khối x/y >`, [Khối 1] [Khối 2] [+]; ── Nền: Màu nền (trong bảng màu có "Tải ảnh lên"), Ảnh (tên tệp, Phóng, Khung cắt, x), Viền, Bo góc, Bóng, Độ đậm, [Đồng bộ với Khối 1]; ── Audio: Tải lên, Tạo âm.
7. **Thanh công cụ (A2):** bỏ nút Ảnh, còn Hình, Tròn, Line, Nền. Ảnh thêm vào bằng "Tải ảnh lên" trong khối hoặc kéo thả tệp ảnh lên màn (tạo Hình có ảnh).
8. **Quick menu Text (A1.3):** `< Text x/y ▼ >` (mũi tên chuyển Text, ▼ mở danh sách có "+ Text" cuối), rồi Cỡ, Màu chữ, Căn lề, Khít cao, icon Loa. Các nút tác động lên Text đang chọn (Khít cao là chiều cao cả đối tượng nên vẫn áp cho đối tượng).
9. **Quick menu Hình (A2):** `< Hình x/y ▼ >` (có "+ Hình" trong danh sách), Màu nền, Tỷ lệ hiện tại, Hình dạng, icon Ảnh, icon Text, icon Audio (thêm vào Hình đang chọn), Nghe thử.

**Kéo khối (Nhóm 0):** hiện tại Hình có tỷ lệ cố định thì kéo cạnh nào cũng giữ tỷ lệ (`Stage.tsx:611–631`). Sửa: **kéo góc** giữ tỷ lệ hiện tại (mọi đối tượng có khung, trừ Line); **kéo cạnh** đổi tự do theo phương kéo, Hình đang có tỷ lệ thì chuyển về Tự do. Shift khi kéo cạnh vẫn giữ tỷ lệ. Card giữ luật riêng (góc = co đều, cạnh = đổi khung).

**Tệp:** `src/core/types.ts`, `docs/schema/course.schema.json`, `src/core/migrate.ts`, `src/app/commands.ts`, `src/app/Panel.tsx`, `src/app/PanelInteract.tsx`, `src/app/quickItems.tsx`, `src/app/Toolbar.tsx`, `src/app/Stage.tsx`, `src/lecture/ObjectView.tsx`, `src/lecture/style.ts`.

---

## Đợt 3. Màu tự động và bộ màu chủ đạo (vấn đề lớn nhất)

### 3.1 Nút Audio trong khối Hình / Text (câu chốt 1, A5, K8)
**Hiện trạng:** `speakerColors()` (`src/lecture/theme.ts:80`) bỏ qua màu khối (`_behind`), mọi nút loa trên slide cùng một kiểu.
**Giải pháp:** hàm mới `badgeColors(fill, theme)`:
- Khối có màu nền: nền nút = màu nền khối; viền và icon = màu tương phản (`inkFor`, đạt ≥ 4,5:1 với nền, ưu tiên đen / trắng của theme); bóng = `shadowFor(fill)` theo cỡ nút.
- Khối có ảnh hoặc không nền: theo bảng màu theme (giữ luật hiện tại của `speakerColors`: chọn màu theme tương phản với nền slide).
- Mọi nút Audio có bóng đổ.
- Đang phát: đảo màu (nền = màu tương phản, icon = màu nền khối) để thấy rõ đang phát, thay cho nền đỏ hiện nay ("Đã chốt" 4).
- **Thanh hover:** nền trắng (`card` của theme); icon, thanh thời gian, viền = màu viền của nút; nếu màu đó tương phản < 3:1 với nền trắng thì lấy `ink`.
- Ghi chú K9: trong một slide các nút có thể khác màu nhau, nhưng cùng một luật. Ghi vào `docs/LUAT-THIET-KE.md` thay mục cũ "một kiểu cho cả slide" (A15).

### 3.2 Nút và Icon (A7, A9)
**Hiện trạng:** Nút mặc định nền `primary`, chữ `onPrimary`, bo `pill` (`style.ts:88–95`).
**Giải pháp:** Nút mặc định cỡ M, nền trắng (`card`), chữ / viền đen (`ink`), không bóng, bo theo công thức `autoRadius(s)`. Khi đổi màu nền hoặc cỡ: màu chữ (`inkFor`), màu viền (`borderFor`), độ dày viền (`autoBorder`), bóng (`autoShadowScale`) tự tính, trừ ô người dùng đã chỉnh tay. Icon Play: mặc định đỏ (`danger`); khi đổi nền mà đỏ tương phản < 3:1 thì tự đổi theo luật như icon khác. Sửa token `button` của theme mặc định và `ocean.json`.

### 3.3 Content Card và Quiz Card tự động màu (C1, C2)
**Hiện trạng (nguyên nhân):** trong `lookVars()` (`src/lecture/card/model.ts:698`) chỉ `ink` và `accent` tính theo màu nền card; còn `--lc-paper` (nền tag), `--lc-line`, `--lc-muted`, `--lc-second`, `--lc-third`, nút loa và thanh tiến độ lấy thẳng màu theme. Nền card tối thì tag thành ô trắng trống, loa mất icon, thanh tiến độ chìm.
**Giải pháp:** mọi biến `--lc-*` / `--lq-*` tính từ màu nền card:
- nền phụ (tag, ô phụ) = bậc nhạt / đậm kế cận của nền (`tonesOf`); chữ trên đó = `inkFor`;
- viền = `borderFor(fill)`; chữ mờ = `ink` pha 65 % với nền, vẫn đạt 3:1;
- thanh tiến độ: rãnh = viền, phần chạy = accent đã kiểm tương phản;
- nút loa trong card dùng `badgeColors` của 3.1.
- **Quiz Card:** thứ tự nguồn màu: nền card → (card không nền) màu đáp án → (đáp án không màu) màu theme mặc định; người dùng vẫn chọn tay được.
- **Viền, bo, bóng** của khung card và của từng ô đáp án tính theo cạnh ngắn của chính đối tượng đó (`autoBorder`, `autoRadius`, `autoShadowScale`), thay vì theo hệ số co chung.
- Viết kiểm: mọi cặp chữ / nền trong card đạt ngưỡng ở các nền trắng, đen, xanh nhạt, cam nhạt, màu chủ đạo đậm.

### 3.4 Bộ màu chủ đạo trong menu Theme (C1, K4)
**Hiện trạng:** chỉ có 2 theme dựng sẵn; bảng màu Panel có 5 bậc sinh từ `primary` (`panelKit.tsx:21`); không có lựa chọn bộ màu.
**Giải pháp:**
- Menu Theme thêm mục **Bộ màu**: 6 bộ dựng sẵn (Mặc định, Biển, Rừng, Hoàng hôn, Kẹo ngọt, Trầm), và "Tự chọn màu chủ đạo".
- Mỗi bộ = 3 màu gốc (chủ đạo, phụ, nhấn). Hàm `paletteTokens(seed)` sinh đủ token màu (`paper`, `card`, `ink`, `muted`, `line`, `primary`, `onPrimary`, `secondary`, `accent`, `success`, `danger`, `reward`, `overlay`…) trong OKLCH, giới hạn độ rực (`MAX_CHROMA`), kiểm mọi cặp chữ / nền ≥ 4,5:1.
- Chọn bộ màu: ghi đè token màu của `course.theme` qua hàm chỉnh sửa trung tâm, hỏi "Đưa cả course về theo bộ màu?" như khi đổi theme (G1.4). Đối tượng chưa chỉnh tay đổi theo ngay vì đều đọc token.
- Rà toàn bộ thành phần bài giảng còn lấy màu cố định không qua token / luật (kiểm `tokensScan.test.ts` mở rộng) để bộ màu tác động "triệt để".
- Ghi bảng mã màu từng bộ vào `docs/LUAT-THIET-KE.md`, và đề nghị sửa đặc tả §7.

**Tệp:** `src/core/autoColor.ts`, `src/lecture/theme.ts`, `src/lecture/AudioBadge.tsx`, `src/lecture/ObjectView.tsx`, `src/lecture/style.ts`, `src/lecture/card/model.ts`, `card.css`, `quiz.css`, `src/lecture/themes/ocean.json`, `src/app/TopBar.tsx`, `src/app/panelKit.tsx`, `docs/LUAT-THIET-KE.md`, `docs/THEME-TOKEN-MAP.md`.

---

## Đợt 4. Panel Quiz Card

| # | Ý kiến | Hiện trạng | Giải pháp |
|---|---|---|---|
| 4.1 | Breadcrumb không xuống tới từng đáp án | Có cấp `option` (`cardLevel.ts:15`) | Bỏ cấp `option`; bấm đáp án trên màn thì mở cấp Câu x, cuộn tới và tô sáng hàng đáp án đó |
| 4.2 | Viền khung Card có nút chọn màu | Viền chỉ có ô tích + số | Viền [ô tích] [số] [màu ▼], như Block |
| 4.3 | Bóng: 3 icon như khối Hình; bóng đặc có ô màu | Dropdown soft / none / solid | Dùng cùng cụm 3 icon (Không, Nhẹ, Đặc) + ô màu khi chọn Đặc |
| 4.4 | Danh mục Phần: Câu hỏi lên trên; Media → Khung Hình; Nút nghe → Nút Audio; hai mục thụt một cấp dưới Câu hỏi | Media, Nút nghe, Câu hỏi ngang hàng | Cây: Câu hỏi › └ Khung Hình, └ Nút Audio. Bấm Khung Hình / Nút Audio mở cấp Câu x, cuộn tới mục đó |
| 4.5 | Nội dung chung có 2 mục con Khung Hình và Nút Audio (bật / tắt hiện lên màn) | Một công tắc cho cả phần | Nội dung chung › └ Khung Hình, └ Nút Audio, mỗi mục bật / tắt riêng (thêm 2 khóa phần vào danh sách ẩn; không cần đổi `formatVersion`) |
| 4.6 | Đáp án chỉ ảnh: ảnh bám đủ 4 lề khung đáp án. Ảnh – Text: ảnh bám trên, trái, phải; text dưới, trong khung | Ảnh có đệm trong ô | Ảnh không đệm, bo theo bo trong của ô (bo ô − viền); text có đệm riêng phía dưới |

**Tệp:** `src/app/cardLevel.ts`, `src/app/PanelCard.tsx`, `src/lecture/card/QuizView.tsx`, `quiz.css`, `src/lecture/card/quizModel.ts`.

---

## Đợt 5. Layer bài học, Lesson plan, Take note, khung nổi

| # | Ý kiến | Hiện trạng | Giải pháp |
|---|---|---|---|
| 5.1 | D2.2 Lề khung bài học 4 cạnh = 20, khoảng hở = 20, chỉnh trong panel | Block gốc của Task phủ khung, trừ dải trên 88 cho menu Task (`courseOps.ts:340`); trái, phải, dưới = 0 | Thêm `lesson.shell.margin` (mặc định 20) và `lesson.shell.gap` (mặc định 20) vào dữ liệu (`formatVersion` +1, gộp với đợt 2 nếu làm cùng); Block gốc mọi Task đặt trong khung trừ lề; gap áp cho Block gốc. Panel Khung bài học thêm 2 ô số Lề, Khoảng hở. Xem "Đã chốt" 1 |
| 5.2 | D2 Nút Audio khi mở: thanh hover bị đối tượng / block khác che | Thanh nằm trong `.lt-obj`, chịu thứ tự lớp của Block | Thanh hover vẽ ở một lớp trên cùng của khung slide (portal), vị trí tính theo nút; nút đang phát được đưa lên trên cùng |
| 5.3 | D4.1 Danh sách Đoạn / Tiêu đề quá to; thanh công cụ cao hơn; bỏ nút Xong, tự lưu | Mục trong danh sách hiện theo cỡ tiêu đề thật; nút "Xong" ở `StageInfo.tsx:80` | Mục danh sách cùng cỡ chữ "Đoạn" (phân biệt bằng độ đậm); thanh cao thêm ~8 px, icon 20 px. Bỏ nút Xong: nội dung đã lưu theo từng lần sửa (kiểm lại khi code); thoát bằng Esc hoặc bấm ra ngoài trình soạn |
| 5.4 | D4.1d Dropdown: bấm nút ra popup nhỏ để nhập; đóng popup thì màn chỉ còn một nút dropdown | Khối gập soạn thẳng trong trang | Bấm icon Dropdown: popup nhỏ (Tiêu đề, Nội dung). Đóng popup: trang chỉ còn một dòng dropdown đã gập. Bấm vào dòng đó khi soạn: mở lại popup để sửa |
| 5.5 | D4.1g Ảnh / Audio / Video: popup nhỏ cạnh nút, 2 lựa chọn Link và Tải lên | Cụm Tải lên + ô link chiếm cả hàng | Popup nhỏ neo dưới nút: [Tải lên] [Link]; chọn Link thì ô dán link hiện trong popup |
| 5.6 | D4.3c Giao diện "Mở: hỏi / trong app / cửa sổ mới" thanh mảnh; không mở được link trong app | Ô chọn `<select>` cỡ chữ khác nhau; `DocLinkHost` chỉ bọc Lesson plan khi xem (`LessonView.tsx:465`) | (a) Thay ô chọn bằng nhóm 3 icon nhỏ viền mảnh, chữ một cỡ. (b) Bọc cả Take note và trình soạn tại chỗ bằng `DocLinkHost` (Ctrl + bấm hoặc nút mở cạnh link khi đang soạn). (c) Trang cấm nhúng (Google, Facebook…) hiện trắng: tự đổi link YouTube sang dạng nhúng, Google Docs / Slides sang dạng xem trước; còn lại báo rõ "Trang này không cho mở trong app" và nút Mở cửa sổ mới. Xem "Đã chốt" 5 |
| 5.7 | H2 Khung nổi Video không bám hết khung nổi | Khung nổi = khung bài học (1045 × 618), video 16:9 cao 588 → dải trống | Khung nổi Video co theo tỷ lệ thật của video (đọc khi tải xong), nằm giữa khung bài học, không còn dải trống, không cắt hình |

**Tệp:** `src/core/types.ts`, `docs/schema/course.schema.json`, `src/core/migrate.ts`, `src/core/courseOps.ts`, `src/app/PanelLesson.tsx`, `src/lecture/AudioBadge.tsx`, `src/lecture/DocEditor.tsx`, `src/app/StageInfo.tsx`, `src/lecture/LinkView.tsx`, `src/lecture/TakeNote.tsx`, `src/lecture/FloatView.tsx`.

---

## Đã chốt (17/11/2026)

1. **Lề khung bài học = padding:** khung bài học giữ nguyên như hiện nay; nội dung đặt trong khung cách 4 cạnh trên, dưới, trái, phải 20 (thay dải trên 88 và lề 0 hiện nay). Ô "Lề" (padding, mặc định 20) và "Khoảng hở" (gap, mặc định 20) trong panel Khung bài học. Menu Task (góc phải trên) vì thế nổi đè lên góc nội dung: Claude tự quyết để menu nổi trên, khi soạn tô mờ vùng menu để người soạn tránh đặt nội dung ở đó.
2. **"+ Hàng" / "+ Cột" để tạo lưới linh hoạt:** Block ngang có n con bấm "+ Hàng" thì chuyển thành Lưới n cột × 2 hàng (con cũ là hàng 1, hàng 2 là ô trống); Block dọc bấm "+ Cột" tương tự (n hàng × 2 cột). Lưới thì thêm hàng / cột như cũ. Nếu khi code thấy Block có con tự do hoặc cỡ cố định làm lưới vỡ bố cục thì ẩn nút ở Block đó và báo lại.
3. **Bỏ hình mẫu:** khối chưa có ảnh là khối màu nền theo theme. Đồng ý.
4. **Nút Audio đang phát:** Claude tự quyết đảo màu (nền = màu tương phản, icon = màu nền khối), bỏ nền đỏ.
5. **Link trong Lesson plan, trang thường không mở được trong app.** Mã mở link (`LinkView.tsx`) đúng đường; nguyên nhân gần chắc là phần lớn trang thường cấm nhúng vào trang khác (X-Frame-Options / CSP), trình duyệt để trống khung, và app không đọc được lý do. Giải pháp: (a) khi code, chạy thử trên trình duyệt thật để xác nhận; (b) tự đổi link nhúng được (YouTube, Google Docs / Slides / Drive) sang dạng nhúng; (c) mặc định của liên kết đổi thành "Mở cửa sổ mới", "Mở trong app" chỉ là lựa chọn; (d) khung mở trong app luôn có dòng "Trang trống nghĩa là trang không cho mở trong app" và nút Mở cửa sổ mới nổi rõ. Mở mọi trang trong app chỉ làm được khi app chạy dạng ứng dụng máy tính, ngoài phạm vi hiện nay.

## Việc đi kèm (không phải mã)
- Ghi vào "Đề nghị sửa đặc tả" của nhật ký: cấu trúc khối Hình / Text (looks riêng, gộp Màu đặc / Ảnh, bỏ nút Ảnh), luật kéo góc / cạnh, luật màu nút Audio theo khối (thay A15), bộ màu chủ đạo, lề và khoảng hở khung bài học, Quiz Card bỏ cấp đáp án, Dropdown dạng popup.
- `docs/Y-KIEN-DUNG-THU.md` mục "Chưa nhập" đã cũ: doc checklist rev 5519 đã có K và L (đều tích, không đề xuất, coi như đồng ý theo câu chốt 6). Đã sửa dòng này.
- Còn treo: doc checklist `ee4d8a21` và doc gốc `QU5p2pjJRR5U6N1PaQxXyr` có phải cùng nguồn không (để ghi `sinceRev` cho lần đồng bộ sau).
- Phiên bản: lần "code" kế tiếp là `0.7.21`. Đề xuất làm theo thứ tự đợt 1 → 5, mỗi đợt một lần "code".
