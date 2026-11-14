# StoryCraft · Đặc tả sản phẩm · bản 1.4 (14/11/2026)

Tài liệu giao cho đội phát triển **viết mới toàn bộ app bằng React**, bắt đầu từ trắng; nguồn duy nhất là các tài liệu trong gói này. Đặc tả mô tả **hành vi, hợp đồng dữ liệu và tiêu chí nghiệm thu**; dev được tự chọn kiến trúc và thư viện (trừ chỗ ghi PHẢI).

Gói tài liệu đi kèm (cùng thư mục):
| Tệp | Nội dung |
|---|---|
| `KE-HOACH-DUNG.md` | Các mốc dựng app và tiêu chí nghiệm thu từng mốc (làm theo thứ tự) |
| `WIREFRAME.md` | Bố cục các màn hình chính (màn soạn, Panel, Menu Layer, thư viện card) |
| `CARD-QUIZ-CHI-TIET.md` | Chi tiết từng dạng Content Card và Quiz Card: phần, mẫu, dữ liệu, hành vi chấm |
| `theme-mac-dinh.json` | Theme mặc định đầy đủ giá trị |
| `schema/course.schema.json` | JSON Schema của course |
| `vi-du/course-mau.json` | Course mẫu hợp lệ, dùng làm dữ liệu kiểm thử |
| `CLAUDE.md`, `README.md` | Cách làm việc với repo; cách chạy |

Quy ước: **PHẢI** = bắt buộc; **NÊN** = khuyến nghị, dev được chọn cách khác nếu có lý do; **KHUNG** = chỉ dựng cấu trúc, chưa có dữ liệu / tính năng đầy đủ. Tên khóa dữ liệu viết bằng tiếng Anh (camelCase), chữ trên giao diện bằng tiếng Việt. Ví dụ JSON dùng `jsonc` (có chú thích); tệp thật không có chú thích.

---

## 0. Tổng quan

### 0.1 App là gì
StoryCraft là trình soạn **bài giảng tương tác** cho giáo viên (tiếng Anh tiểu học là trường hợp dùng chính), chiếu trên màn hình lớp học. Giáo viên soạn bài như soạn slide, thêm lớp nội dung (layer) bật / tắt khi dạy, câu hỏi tương tác, và các bài học chia thành Task.

### 0.2 Phạm vi bản viết lại
1. Nền tảng: course › scene › slide › layer › đối tượng; trigger, biến; Content Card; Quiz Card và Quiz đối tượng.
2. Layer Bài học chung theo mô hình Layer › Task (Task = layout + đối tượng).
3. Theme (chỉ cấu trúc chung).
4. Giao diện soạn: thanh bên Scene / Slide / Layer, thanh công cụ, màn thao tác, Panel theo ngữ cảnh; hệ thiết kế UI của app.
5. Trình dạy, lưu trữ, nhập / xuất, Kho bài, Giáo trình (một phần là KHUNG).
6. Tính năng phụ: giọng máy đọc, liên kết hai chiều màn thao tác ↔ Panel, sửa Task bằng code.

### 0.3 Ngoài phạm vi
Các layer bài học chi tiết (từ vựng, ngữ pháp, đọc hiểu, viết, bài hát, thảo luận, giá trị sống…); Task Card; nội dung cụ thể của từng theme; backend, tài khoản, đồng bộ nhiều máy; công cụ giáo viên khi dạy (bút vẽ, đèn soi, chấm điểm, thi đấu) ngoài phần KHUNG; timeline.

### 0.4 Thuật ngữ
| Từ | Nghĩa |
|---|---|
| Course | Một bài giảng (một tệp dữ liệu). |
| Scene | Nhóm slide. |
| Slide | Một màn chiếu; có nhiều layer. |
| Layer | Lớp đối tượng trên slide. Mỗi slide có đúng một **layer nền** (base) và có thể có các layer phụ bật / tắt khi dạy. |
| Đối tượng | Phần tử đặt trên layer: Text, Hình, Nút… |
| Block | Đối tượng hộp chứa tự dàn các phần tử con (đối tượng hoặc Block khác), lồng nhiều cấp; cách dàn trang chung của cả app (mục 2.9). |
| Content Card | Nhóm đối tượng gom sẵn để trình bày nội dung (mục 4). |
| Quiz Card | Nhóm đối tượng gom sẵn để hỏi và chấm (mục 5). |
| Layer Bài học | Loại layer có menu Task và khung nội dung (mục 6). |
| Task | Đơn vị nội dung đặc biệt thuộc Layer Bài học: một layout (Block gốc) + các đối tượng (mục 6). |
| Theme | Bộ giá trị giao diện của bài giảng (mục 7). |
| Panel | Bảng thuộc tính bên phải của trình soạn. |
| Token | Tên một giá trị trong theme (ví dụ `color.primary`). |

---

## 1. Nguyên tắc chung

### 1.1 Nguyên tắc thiết kế trình soạn (kiểu Figma / Claude Design)
**Ít công cụ, tùy biến cao, tiện dụng, đụng đâu ra thông tin cần làm ở đó** (chuẩn tham chiếu: Figma, Claude Design, Elementor). Panel đổi theo thứ đang chọn, thao tác trực tiếp trên màn thao tác.
1. **Ít nguyên thủy, nhiều tổ hợp.** Biến thể tạo bằng bật / tắt, chọn dạng, tham số; không thêm công cụ riêng cho mỗi biến thể.
2. **Theo ngữ cảnh.** Panel chỉ hiện thuộc tính của thứ đang chọn; thuộc tính không áp dụng thì không hiện (không để ô xám). Có đường dẫn (breadcrumb) cấp chọn; Esc lùi một cấp.
3. **Thao tác trực tiếp.** Sửa chữ tại chỗ, kéo, đổi cỡ, xoay ngay trên màn thao tác. Panel để tinh chỉnh, không bắt buộc.
4. **Một thuộc tính, một chỗ, một cách điều khiển** ở mọi loại đối tượng (cùng tên, cùng loại điều khiển, cùng vị trí trong Panel).
5. **Hiện dần.** Mục hay dùng mở sẵn, mục hiếm gập lại (nhớ trạng thái gập theo tên mục). Chọn nhiều đối tượng thì sửa chung được các thuộc tính chung.
6. **Nhất quán và an toàn.** Mọi thay đổi dữ liệu hoàn tác được; xóa luôn hỏi (mục 8.8); nội dung tách khỏi bố cục và kiểu.
7. **Nâng cao:** chọn nhiều, phím tắt đầy đủ, hoàn tác / làm lại nhiều bước, ô lệnh nhanh (tìm thao tác / đối tượng theo tên), chỉnh hàng loạt, kéo thả đối tượng từ thư viện vào màn thao tác.

### 1.2 Hai lớp giao diện tách bạch
| Lớp | Gồm | Quy tắc |
|---|---|---|
| **UI của app** | Thanh bên, thanh công cụ, Panel, breadcrumb, hộp thoại, menu | Hệ thiết kế riêng, cố định (mục 9); **không** đổi theo theme bài giảng. |
| **Giao diện bài giảng** | Slide, layer, đối tượng, card, Task khi soạn và khi dạy | Đi theo theme và chỉnh riêng của người soạn (mục 7). |

Hai lớp PHẢI dùng hai bộ token khác nhau; đổi theme không làm đổi bất kỳ điểm ảnh nào của UI app.

### 1.3 Theme là nguồn giao diện duy nhất
Không có tầng "cài đặt course" chồng lên theme. Mọi giá trị giao diện mặc định của đối tượng lấy từ theme; đối tượng chỉ lưu phần chỉnh riêng (mục 7.3).

### 1.4 Mọi thay đổi qua một cửa
Mọi thay đổi dữ liệu course PHẢI đi qua một hàm chỉnh sửa trung tâm (gọi tắt `edit`), để: ghi lịch sử hoàn tác, kiểm tính hợp lệ, đánh dấu cần lưu, vẽ lại. Không thành phần nào sửa thẳng dữ liệu.

---

## 2. Mô hình dữ liệu nền tảng

Toàn bộ course là **một đối tượng JSON** tự đủ (kèm thư viện tài nguyên). Mọi `id` là chuỗi duy nhất trong course. Tọa độ dùng **đơn vị logic** của khung (mục 2.1), không phải px màn hình.

### 2.1 Course
```jsonc
{
  "formatVersion": 3,                     // bản định dạng tệp; tăng khi đổi cấu trúc
  "id": "c_…", "title": "Unit 3 – Animals",
  "frame": { "ratio": "16:9", "w": 1920, "h": 1080 },   // 16:9 | 9:16 | 4:3 | 3:4; cạnh ngắn = 1080
  "theme": { /* bản sao theme đang dùng, mục 7 */ },
  "library": { "a_…": { "name": "cat.png", "type": "image|audio|video", "src": "<data hoặc URL>" } },
  "scenes": [ /* Scene */ ],
  "templates": [ /* "Mẫu của tôi", mục 11.4: { id, name, kind, objects } (kind = block | card | task) */ ],
  "status": "draft|done", "rev": 1, "doneAt": null, "from": null   // Kho bài, mục 11.3
}
```
- Tài nguyên được tham chiếu bằng `"asset:<id>"`. Ảnh có thể kèm vùng cắt lưu ở từng hình của đối tượng (`img.items[i].crop = { x, y, zoom }`: x, y là điểm neo 0–100 %, zoom 1–2,5), không sửa tệp gốc. Tệp âm / video tải lên cũng lưu ở `library` (kiểu `audio` / `video`). Nâng `formatVersion` 1 → 2: thêm khóa mới ở `sizing`, `groupName`, `trashLayer` và cấu trúc `templates` (dữ liệu bản 1 vẫn hợp lệ; hàm chuyển chỉ nâng số bản). Nâng 2 → 3: âm của đối tượng lưu thành danh sách `audios` thay cho `audio` của đối tượng và `img.items[i].audio` (hàm chuyển gom lại, hình chưa có âm riêng được điền âm của đối tượng).
- Đổi tỉ lệ khung của course PHẢI co giãn mọi tọa độ theo tỉ lệ (có xác nhận).

### 2.2 Scene, Slide
```jsonc
// Scene
{ "id": "sc_…", "name": "Warm-up", "slides": [ /* Slide */ ] }
// Slide
{ "id": "sl_…", "name": "Slide 1",
  "settings": { "onRevisit": "reset|keep", "transition": "none|fade|slide|up|zoom",
                "tools": { "pen": true, "spotlight": true, "scoring": true, "contest": false } },   // tools: KHUNG
  "vars": [ { "name": "score", "type": "number|text|bool", "value": 0 } ],
  "layers": [ /* Layer; phần tử đầu là layer nền */ ],
  "triggers": [ /* Trigger, mục 2.6 */ ],
  "trash": [ /* đối tượng đã xóa, mục 8.8 */ ] }
```
- `onRevisit`: quay lại slide thì đặt lại từ đầu (`reset`) hay giữ nguyên trạng thái (`keep`).

### 2.3 Layer
```jsonc
{ "id": "ly_…", "name": "Hint", "base": false,
  "kind": "normal|audio|video|gallery|link|lesson",
  "owner": null,                  // id đối tượng sở hữu (layer tạo từ đối tượng), mục 2.3.3
  "props": { "hideOthers": false, "blockBelow": true, "closeButton": true, "pauseBase": false },
  "bg": { "color": "token:color.overlay | #000000", "opacity": 0.8, "image": null },
  "box": { "x": 0, "y": 0, "w": 1920, "h": 1080 },   // khung nội dung của layer (null = cả khung); mục 2.3.2
  "media": { /* theo kind, mục 2.3.1 */ },
  "objects": [ /* Đối tượng */ ],
  "lesson": { /* chỉ khi kind = "lesson", mục 6 */ } }
```
- Layer nền: luôn hiện, không có `owner`, nền mặc định theo token `color.paper` của theme. Có thể chọn một **cảnh nền** của theme (mục 7.2), lưu ở `media.scene` (id cảnh); theme không có cảnh đó thì không vẽ.
- Layer phụ: ẩn lúc vào slide; hiện / ẩn bằng trigger. `hideOthers` ẩn các layer phụ khác khi mở; `blockBelow` chặn bấm xuống layer dưới; `closeButton` có nút ✕; `pauseBase` tạm dừng layer nền (KHUNG): khi chưa có timeline, dừng hiệu ứng đang chạy (nền động, hiệu ứng vào) và video của layer nền cho tới khi layer phụ đóng.
- **Khi mở lại (layer phụ):** `media.onRevisit` = `keep` (giữ nguyên trạng thái, mặc định) | `reset` (đặt lại về lúc mới mở); lưu ở `media` vì `props` không nhận khóa lạ. `hideOthers` mặc định **tắt**.
- **Đóng quay về nơi mở:** nút ✕ của layer và của Quiz Card đóng lại thì trở về đúng nơi đã mở nó (slide, layer, Task, ghi chú đang mở trước đó, kể cả trạng thái màn đó). Mở lồng nhiều cấp thì đóng lùi từng cấp.

#### 2.3.1 Loại layer
| `kind` | Mục đích | `media` |
|---|---|---|
| `normal` | Lớp đối tượng thường | — |
| `audio` | Phát âm thanh dài, có thanh thời gian | `{ src, autoplay, timebar, loop, closeOnEnd }` |
| `video` | Phát video | `{ src, autoplay, controls, closeOnEnd }`; `src` là tài nguyên hoặc link (kể cả YouTube) |
| `gallery` | Xem nhiều ảnh | `{ mode: "single|thumbs|buttons", items: ["asset:…"], loop }` |
| `link` | Nhúng trang web | `{ url }`; trang không cho nhúng thì hiện nút mở tab mới |
| `lesson` | Layer Bài học có Task | xem mục 6 |

#### 2.3.2 Khung nội dung (`box`)
- Layer Audio / Video / Ảnh / Link: `box` là chỗ đặt nội dung media và nút ✕.
- Layer thường: `box` là khung cắt. Tọa độ đối tượng vẫn tính theo khung slide (không đổi sang tọa độ trong khung); khi dạy, phần đối tượng nằm ngoài `box` bị cắt và không nhận bấm; khi soạn chỉ hiện viền nét đứt. Dời khung (đổi `x`, `y`) thì đối tượng đặt thẳng trên layer dời theo.

#### 2.3.3 Layer sở hữu
- **Tạo nhanh từ đối tượng:** chọn đối tượng → "Tạo layer" → hệ thống tự tạo trigger "bấm đối tượng thì hiện layer". Layer có `owner` = id đối tượng.
- **Tạo thủ công** ở thanh Layer: không có `owner`.
- Xóa đối tượng sở hữu: hộp xác nhận liệt kê layer sẽ mất (mục 8.8).

### 2.4 Đối tượng: phần chung
```jsonc
{ "id": "o_…", "type": "block|text|image|line|backdrop|audio|video|icon|button|hotspot|contentCard|quizCard|pickOne|pickMany|dragDrop|textEntry|hotspotQuiz",
  "name": "Tiêu đề",
  "x": 100, "y": 80, "w": 700, "h": 120, "rot": 0,
  "hidden": false,          // ẩn lúc bắt đầu (hiện bằng trigger)
  "locked": false,          // khóa vị trí, kích thước
  "group": null,            // id nhóm; các đối tượng cùng group chọn / kéo chung
  "groupName": null,        // tên nhóm, lưu ở mọi thành viên (nhóm không có đối tượng riêng)
  "trashLayer": null,       // chỉ khi đối tượng nằm trong Trash: id layer cũ, gỡ khi khôi phục (mục 8.8)
  "style": { /* chỉ phần chỉnh riêng; phần còn lại lấy từ theme, mục 7.3 */ },
  "states": { "click": null, "selected": null, "disabled": null },   // chỉnh riêng theo trạng thái
  "fx": { "press": "theme|sink|slide|clay|scale|none", "enter": "none|fade|up|down|left|right|zoom|pop|flip", "enterDelay": 0,
          "emphasis": "theme|pulse|shake|bounce|flash|tada" },   // mặc định: press = theme với Nút, none với loại khác; enter = none; emphasis = theme
  "audios": [],             // âm của đối tượng, mỗi mục "asset:…" | { tts: "chữ đọc" } | null. Một âm: dùng chung cho mọi hình / nội dung; từ âm thứ hai: âm n đi với hình / nội dung n (null hoặc thiếu thì dùng âm 1)
  "task": null,             // id Task (chỉ trong Layer Bài học, mục 6.4)
  "parent": null,           // id Block chứa đối tượng (null = đặt thẳng trên layer), mục 2.9
  "order": 0,               // thứ tự trong Block cha
  "free": false,            // true = "Tự do trong Block": đặt bằng x, y trong Block cha, ra khỏi dòng dàn trang
  "sizing": { "w": "fixed|fill|hug", "h": "fixed|fill|hug",
             "min": null, "max": null,          // rộng nhỏ nhất / lớn nhất
             "minH": null, "maxH": null,        // cao nhỏ nhất / lớn nhất
             "wPct": null, "hPct": null,        // cố định theo % của Block cha (thay cho w / h)
             "grow": null } }                   // trọng số khi "lấp đầy" (mặc định 1)
```
- Thứ tự vẽ = thứ tự trong mảng `objects` (sau vẽ đè trước); trong một Block, con vẽ trên nền Block, con "tự do" vẽ trên các con khác.
- Đối tượng nằm trong Block (không `free`): `x, y` (và `w, h` khi cỡ là `fill` / `hug`) do Block tính, không lưu tay; Panel hiện giá trị tính được, chỉ đọc.
- Giao diện mặc định khi chưa chỉnh riêng: Click = tối đi 14 % (`brightness(0.86)`); Selected = viền 4 đơn vị màu `primary`; Disabled = mờ 50 %.
- Trạng thái: **Thường** (mặc định), **Click** (khi đang bấm, giữ tối thiểu 180 ms), **Selected**, **Disabled**. Mỗi trạng thái chỉ lưu khác biệt so với Thường.

### 2.5 Nhóm
- Nhóm = các đối tượng có cùng `group`. Không có đối tượng "nhóm" riêng.
- Chọn một đối tượng trong nhóm → chọn cả nhóm. Bấm đúp → vào trong nhóm, chọn một đối tượng; Esc → ra lại cấp nhóm.
- Ctrl G nhóm, Ctrl Shift G bỏ nhóm.

### 2.6 Trigger
Cấu trúc: **Khi [sự kiện] trên [nguồn] thì [hành động] [đích] [giá trị], nếu [điều kiện].**
```jsonc
{ "id": "t_…", "event": "click", "source": "o_…", "action": "showLayer", "target": "ly_…", "value": null,
  "conds": [ { "var": "score", "op": ">=", "value": 3 } ] }
```
| Sự kiện | Hành động |
|---|---|
| bấm, bấm đúp, nhấn giữ; trả lời đúng ở, trả lời sai ở, hoàn thành (quiz / card / Task); media kết thúc ở; biến thay đổi; vào slide, rời slide; nhấn phím; **vào Task, rời Task** | hiện layer, ẩn layer, đảo hiện / ẩn layer; đổi trạng thái; hiện / ẩn đối tượng; chuyển tới slide; phát / dừng âm; mở link; chuyển hình / chữ kế tiếp, đổi hình / chữ (đối tượng nhiều nội dung); phóng to ảnh toàn màn hình; đặt biến, cộng biến, đảo biến; phát hiệu ứng nhấn mạnh; **mở Task**; phát sự kiện ra ngoài (`answer.correct`, `answer.wrong`, `activity.complete`, `celebrate`) |

- Phép so điều kiện: `== != > >= < <=`.
- Chỗ lưu: trigger "nhấn phím" lưu tên phím ở `source`, "biến thay đổi" lưu tên biến ở `source` (trống = phím / biến bất kỳ); phím có trigger thì được ưu tiên hơn chuyển slide. Chuyển slide theo hướng: `target = null`, `value = next | prev | first | last`. Phát âm: `target` là đối tượng Audio, hoặc `value` là `asset:…`. Đích trống ở hành động trên đối tượng = chính đối tượng nguồn; "ẩn layer" để trống = layer chứa đối tượng nguồn (hoặc layer mở sau cùng).
- Sự kiện "xem hết các hình" dùng `complete` với nguồn là Hình, phát một lần khi vừa xem đủ.
- Panel đối tượng có mục "Tương tác" liệt kê trigger có nguồn là đối tượng đó; trigger cấp slide (vào / rời slide, biến, phím) nằm ở Panel Slide.

### 2.7 Biến
Biến khai báo ở slide; chèn vào chữ bằng `%tên%`, hiển thị giá trị khi dạy.

### 2.8 Timeline (KHUNG)
Mô hình chừa chỗ cho thời điểm xuất hiện / biến mất của đối tượng; giao diện tạm khóa, mặc định vô hạn. Dev PHẢI giữ được khóa dữ liệu, không cần làm giao diện.

---

### 2.9 Block (dàn trang)
Block là **cách dàn trang duy nhất của app**, dùng ở mọi nơi: slide, layer, Task, và là nền để dựng Content Card / Task Card về sau. Mô hình theo flexbox / grid của web (như Elementor Flexbox Container, Figma Auto Layout).
```jsonc
// đối tượng type = "block" (có đủ phần chung mục 2.4)
{ "type": "block",
  "layout": {
    "mode": "flex|grid",
    "dir": "row|column",                 // flex: ngang | dọc
    "wrap": false,                       // flex: xuống dòng khi hết chỗ
    "cols": 2, "rows": null,             // grid: số cột (và số hàng, null = tự thêm)
    "gap": "token:space.md | 20",        // khoảng giữa con
    "padding": "token:space.md | [t, r, b, l]",
    "justify": "start|center|end|between|around",   // căn theo trục chính
    "align": "start|center|end|stretch" },          // căn theo trục phụ
  "style": { /* nền, viền, bo, bóng: mặc định trong suốt, theo theme khi bật */ },
  "clip": false }                        // true = cắt phần con tràn
```
- **Con của Block** là đối tượng có `parent` = id Block: đối tượng thường, card, hoặc Block khác (lồng không giới hạn cấp; NÊN cảnh báo khi quá 6 cấp).
- **Cỡ của con** (`sizing`): *Cố định* (px hoặc % của Block cha), *Lấp đầy* (chia phần còn lại theo trục chính, nhiều con lấp đầy thì chia đều hoặc theo trọng số), *Vừa nội dung* (co theo chữ / ảnh); có min / max.
- **Cỡ của Block:** như mọi đối tượng (cố định / lấp đầy / vừa nội dung khi nằm trong Block khác).
- **Tự do trong Block** (`free: true`): con ra khỏi dòng dàn trang, đặt bằng `x, y` tương đối với góc Block cha, có thể chồng lên con khác (như "Ignore auto layout" của Figma, "Custom position" của Elementor). Nhờ vậy một Block vừa ngăn nắp vừa tự do.
- **Đối tượng đặt thẳng trên layer** (`parent = null`) vẫn đặt tự do bằng `x, y` như slide thường.
- **Tràn:** con vượt Block cha → dấu cảnh báo khi soạn; `clip` quyết định có cắt khi dạy.
- **Lưới tự khớp số ô:** đổi số cột / hàng thì thêm / bớt ô cho đủ cột × hàng; bớt ô trống thì không hỏi (hoàn tác được), ô có nội dung hoặc kéo theo trigger / layer thì hỏi và đưa vào Trash. Lưới chưa đặt số hàng thì coi số hàng = đủ chứa các ô đang có (đổi lần đầu thì ghi số hàng cố định). Có "+ Thêm hàng / cột".
- **Mẫu Block** (chèn từ thanh công cụ): 1 cột, 2 cột, 3 cột, Hàng ảnh–chữ, Lưới 2 × 2, Danh sách dọc. Người dùng lưu Block đã chỉnh vào "Mẫu của tôi".
- **Đổi tỉ lệ khung course** (16:9, 4:3…): Block tự dàn lại; con tự do co theo tỉ lệ Block cha.

Ví dụ "3 hàng, mỗi hàng ảnh + nội dung":
```
Block dọc (gap 20)
├─ Block ngang (gap 16)  ← Hàng 1
│   ├─ Hình (cố định 40 %)
│   └─ Block dọc (lấp đầy)
│       ├─ Text tiêu đề (vừa nội dung)
│       └─ Text mô tả (lấp đầy)
├─ Hàng 2  (Ctrl D nhân đôi Hàng 1)
└─ Hàng 3
```

## 3. Đối tượng nền tảng

Mọi đối tượng có chung: vị trí, kích thước, xoay, ẩn lúc đầu, khóa, tên, âm (`audios`, nghe bằng nút loa ở góc, mục 10.2), hiệu ứng, trạng thái, tương tác (trigger). Bảng dưới chỉ ghi phần riêng.

| Đối tượng | Phần riêng |
|---|---|
| **Text** | Chữ có định dạng (đậm, nghiêng, gạch chân, màu, cỡ trong dòng; lưu trong chuỗi `text` bằng vài thẻ cố định `<b>`, `<i>`, `<u>`, `<span data-color data-size>`, chuỗi không thẻ là chữ thường, màu trùng màu theme lưu thành token, thẻ lạ không được hiểu); cỡ chữ theo bậc S / M / L / XL của theme hoặc số riêng; căn ngang / dọc; khung theo chữ: cố định, khít chiều cao, khít chiều rộng (nhấp đúp lề để co khít); nền khối, viền, bóng, bo góc; viền chữ, bóng chữ; **nhiều nội dung** (tối đa 12, chuyển bằng trigger "kế tiếp"); âm đọc của chữ (tệp hoặc giọng máy, mục 12.1). Chữ nhỏ hơn ngưỡng chiếu (24 px ở khung 1080) bị cảnh báo. |
| **Hình** | Một đối tượng gộp Khối, Tròn, Ảnh. **Nhiều hình** (Hình 0…n, tối đa 12) chuyển bằng trigger; mỗi hình: loại Màu đặc / Ảnh (dữ liệu cũ có Ảnh mẫu vẫn vẽ được, không còn trong menu chọn), dạng chữ nhật / tròn, tỉ lệ 1:1, 4:3, 3:4, 16:9 hoặc tự do; khung cắt ảnh (kéo, cuộn để phóng 100–250 %); chữ trên hình; viền, bóng, bo; âm theo từng hình (tự gán theo thứ tự trong `audios` của đối tượng: âm n đi với hình n; đổi hình đang hiện thì âm của hình cũ dừng). Bấm "Tròn" đặt cỡ thành hình vuông theo cạnh ngắn, giữ tâm. Lưu: `img.ratio` (tỉ lệ; đổi tỉ lệ giữ chiều rộng, tính lại chiều cao), `img.items[i]` gồm `kind`, `src` / `color`, `shape`, `crop`, `text`. Sự kiện riêng: "xem hết các hình". Ở Panel, danh sách Hình 0…n (và Nội dung 1…n của Text) có thêm bộ chuyển **‹ Hình x / n ›**: chuyển nhanh giữa các hình / nội dung; chuyển tới đâu thì màn thao tác hiện hình đó và mục Âm thanh của Panel hiện **âm của hình đó**. |
| **Line** | Nét, độ dày, đầu tròn / vuông, góc. |
| **Nền** | Tấm che phủ (mặc định đen 80 %) chặn bấm xuống dưới; kín khung thì không dời được. |
| **Audio** | Nút bấm **hình tròn** phát âm; tệp hoặc giọng máy. Icon dùng đúng bộ icon bài giảng của app (loa khi nghỉ, Dừng khi đang phát), hoạt động như nút loa của Hình / Text (mục 10.2). Cỡ sẵn XS 48 / S 64 / M 96 / L 128 (đơn vị logic, đổi quanh tâm). Nền, viền, bóng chỉnh được (mặc định: nền `card`, viền 2 đơn vị `ink`, bóng nhẹ của theme). **Đối tượng Audio độc lập có cùng chế độ phát với nút loa của Hình / Text** (mục 10.2): bấm phát / dừng, đang phát thì nút thành Dừng nền đỏ, rê chuột thì hiện thanh thời gian, Tạm dừng, Nghe lại (và Script). |
| **Video** | **Nút bấm** hình chữ nhật 16:9 (không phát tại chỗ, không thumbnail): nền, viền, bóng chỉnh được (mặc định nền tối, không viền, bóng nhẹ), biểu tượng Play màu đỏ ở giữa (màu đỏ lấy từ token theme). Nguồn: tệp tải lên hoặc link (kể cả YouTube). Cỡ sẵn theo **chiều cao bằng các icon** XS 48 / S 64 / M 96 / L 128, chiều rộng theo 16:9 (làm tròn): 85 / 114 / 171 / 228 (đơn vị logic, đổi quanh tâm). Video đã đặt cỡ tay trước đây giữ nguyên cỡ. Bấm: mở **khung xem nhanh** (mục 10.4); không cần tạo layer hay trigger. Dữ liệu cũ có `config.poster`, `config.autoplay`, `config.controls` vẫn hợp lệ nhưng không còn được dùng (khung xem nhanh luôn tự phát, có nút điều khiển). |
| **Icon** | Biểu tượng từ bộ icon nét của app; màu theo theme. Mặc định nằm trong **hình tròn** (`config.shape = "circle"`: nền màu `card`, icon màu `ink`; tắt thì chỉ còn icon); **chế độ không nền:** chọn "Không nền" ở ô Nền (ô đầu bảng màu) thì không vẽ nền; lúc đổi từ có nền sang không nền, màu biểu tượng lấy luôn màu nền đang có để vẫn nhìn rõ (về sau chỉnh ở ô Màu); cỡ sẵn XS 48 / S 64 / M 96 / L 128 (đơn vị logic, đổi quanh tâm). **Icon Note** (nằm trong nhóm "Nút" của thanh công cụ): Icon có `config.note = { title, body, view }`; bấm thì mở khung Note (mục 10.4). `body` là văn bản có định dạng do trình soạn kiểu blog (Panel › Note) tạo ra: tiêu đề H1–H3, đoạn, danh sách, đậm / nghiêng / gạch chân, màu, cỡ, và khối **ảnh / video / audio** chèn giữa các đoạn (`<figure data-kind="image|video|audio" data-src="asset:…|link">`); `view` = `popup` (mặc định, khung 3:4) hoặc `full` (toàn màn hình). |
| **Nút** | Dùng chung bộ chữ và khối của Text; nổi (bóng) theo theme; hiệu ứng bấm. Không tự chuyển slide: hành động gắn bằng trigger. |
| **Hotspot** | Vùng bấm vô hình (chữ nhật / tròn); khi soạn hiện tấm xanh trong suốt có viền (token `ui.hotspotFill`), khi dạy vô hình. |
| **Block** | Hộp dàn trang chứa con (mục 2.9). Khi soạn hiện viền mảnh và nhãn "Block" lúc di chuột; trong suốt khi dạy nếu không bật nền / viền. |

- **Nền, viền, bóng:** mọi khối Hình, Icon, Audio, Video (và Icon Note, Text, Nút, Block) đều chỉnh được nền, viền, bóng: cùng tên ô, cùng loại điều khiển, cùng chỗ ở Panel, mặc định theo theme, có "Về theme" từng ô. Lưu trong `style` của đối tượng. Sau này sẽ quy chuẩn thành các **set** (bộ kiểu đặt tên sẵn, chọn một lần); chưa làm.
- Thêm đối tượng: bấm nút trên thanh công cụ (chèn giữa khung, cỡ M), hoặc kéo nút vào vị trí trên màn thao tác. Dán ảnh / kéo tệp ảnh vào khung tạo Hình.
- "↺ Về theme": xóa mọi chỉnh riêng của đối tượng (có xác nhận khi chọn nhiều).

---

## 4. Content Card

### 4.1 Định nghĩa
Content Card là **nhóm đối tượng trình bày được bằng cách dùng các đối tượng đơn lẻ để tự thiết kế**, nhưng gom thành card để **lôi ra một lần cho nhanh**, kèm một số **thông tin điều khiển trên Panel** mà đối tượng đơn lẻ không có.

### 4.2 Các dạng
| Dạng | Nội dung | Điều khiển riêng trên Panel |
|---|---|---|
| **Card ảnh** | Ảnh lớn kèm chữ: nhãn góc, nút phát, thời lượng, nhãn, tiêu đề, nút nghe, dòng phụ, mô tả, ví dụ, thẻ, tiến độ, người | Bố cục dọc / ngang / phủ ảnh; khung ảnh |
| **Card thông tin** | Biểu tượng, ngày, nhãn, con số, tiêu đề, mô tả, danh sách, nút | Kiểu đánh dấu danh sách |
| **So sánh** | Hai hoặc nhiều cột đối chiếu | Số cột |
| **Flashcard** | Hai mặt, bấm để lật | Mặt đang soạn, kiểu lật |
| **Sơ đồ** | Spider (tâm + nhánh), Venn (2–3 vòng), Tree (trên / dưới), Flow (các bước nối mũi tên) | Dạng sơ đồ, số nhánh / vòng / bước |

### 4.3 Hành vi chung
- Mỗi dạng có các **phần** (part) bật / tắt; mỗi dạng có các **mẫu** (preset) = tổ hợp phần bật + chữ mẫu. Đổi mẫu trong cùng dạng không mất nội dung.
- Sửa chữ tại chỗ (bấm đúp phần chữ); bấm một phần → Panel của phần đó (mục 8.5).
- Co đều: kéo góc phóng cả card (chữ, khoảng, bo theo tỉ lệ); kéo cạnh đổi bố cục khi vượt điểm gãy.
- Phần nhìn (màu, chữ, bo, viền, bóng, đệm, khoảng) lấy hoàn toàn từ theme; chỉnh riêng được từng giá trị và "về theme".
- Card hiện so le từng phần khi có hiệu ứng vào.
- **Card luôn là một khối:** không có lệnh tách thành đối tượng rời; mọi thay đổi nội dung và hình thức làm bằng các mục chọn trên Panel (dạng, mẫu, phần bật / tắt, điều khiển riêng, kiểu) và sửa chữ tại chỗ.
- **Màu nhãn** (nhãn của Content Card và Quiz Card) có chế độ **Auto** như màu chữ và màu nhấn (mặc định Auto: tự chọn màu dễ đọc theo màu nền và màu nhấn), chọn màu riêng thì hết Auto, bảng màu có nút Auto để quay lại (`look.labelColor`, thiếu = Auto).
- Người dùng lưu card đã chỉnh vào "Mẫu của tôi" (mục 11.4).
- Bên trong, card NÊN dựng bằng Block (mục 2.9) để dùng chung cách dàn trang; người soạn không thấy và không sửa trực tiếp các Block bên trong.

---

## 5. Quiz Card và Quiz đối tượng

### 5.1 Quiz Card
Loại card riêng, cùng cơ chế với Content Card (phần bật / tắt, mẫu, theme, sửa tại chỗ), thêm phần **hỏi và chấm**. Quan hệ với layer: **chỉ** qua trigger (ví dụ trả lời đúng thì hiện layer); Quiz Card không thuộc riêng loại layer nào.

| Nhóm | Mẫu (gợi ý bộ khởi đầu) |
|---|---|
| Chọn đáp án | Trắc nghiệm A B C D; ô màu 2 × 2; chọn hình đúng; nghe và chọn; nhìn ảnh trả lời; chọn nhiều đáp án; câu hỏi có gợi ý; trắc nghiệm nhiều câu |
| Ghép và kéo thả | Ghép cặp hai cột; thẻ trên, đích dưới; gắn nhãn lên ảnh; phân loại vào nhóm; kéo từ vào chỗ trống; nối dây |
| Điền, gõ, viết | Gõ đáp án; điền từ còn thiếu; viết trên đường kẻ trong dòng; viết trên đường kẻ dưới câu |
| Đúng / Sai | Một câu hai ô lớn; danh sách T / F |
| Gạch chân | Bấm từ trong câu để gạch chân |
| Câu hỏi | Trắc nghiệm; Đúng hay Sai |

- **Phần:** Nhãn, Số câu, Tiến độ, Media (ảnh / video), Nút nghe, Câu hỏi (hoặc Lệnh chung), Hướng dẫn, Đáp án / Vật kéo và ô đích / Ô gõ, Nút Submit, Gợi ý, Giải thích, Điểm và lượt thử.
- **Nhiều câu trong một card:** mỗi câu chọn kiểu (Chọn một, Chọn nhiều, Đúng / Sai, Gạch chân, Viết, Điền chỗ trống, Kéo thả ghép cặp / thẻ trên đích dưới / phân loại / từ vào chỗ trống).
- **Chấm:** điểm mỗi câu, lượt thử, ngưỡng đạt (mặc định 80 %), phản hồi đúng / sai (thanh phản hồi hoặc chỉ dòng chữ, âm, pháo giấy; chữ phản hồi lấy từ theme), luyện tập: hết lượt thì đánh dấu đáp án đúng; xáo đáp án (tắt thì giữ thứ tự soạn).
- Phát sự kiện `correct`, `wrong`, `complete` cho trigger và cho Task chứa nó (mục 6.6).

- **Bài kiểm tra** (`quiz.exam`; bật sẵn khi Quiz Card có từ 2 câu và chưa đặt, Quiz một câu và Quiz đối tượng là luyện tập): mỗi câu một lượt; Submit xong chỉ **đánh dấu câu trả lời của học sinh** (đúng / sai) và hiện chữ báo `quiz.wrongText` (không hiện "đáp án đúng được đánh dấu"), **không lộ đáp án đúng, giải thích**; bấm Tiếp sang câu sau; cuối bài có bảng điểm (Làm lại, Xem lại). Đáp án đúng và giải thích chỉ hiện ở **Xem lại** (sau khi xong cả bài). Tùy chọn `quiz.peek` (Panel Chấm, mặc định tắt): hiện **nút bóng đèn** sau khi câu đã chấm, bấm thì hiện đáp án đúng của câu đó. Kéo thả / ghép cặp chưa được hiện đáp án thì chỉ đánh dấu khi cả câu đúng.
- **Chọn hình đúng:** mỗi đáp án có hình theo thứ tự ảnh tải lên (`img`) > icon của bộ icon bài giảng (`icon`) > emoji > **ô trống** (hình đại diện mờ). Ở Panel, mỗi đáp án có ô thumbnail; bấm mở bảng: Tải ảnh lên, lưới icon, ô emoji, Về ô trống (có hỏi). Trên màn thao tác: bấm card rồi bấm ô đáp án → quick menu "Hình ▾" với cùng bảng.
- **Hình của câu hỏi:** có khung cắt như Hình (`questions[i].media.crop` {x, y, zoom}): bấm đúp ảnh hoặc "Chỉnh khung" ở Panel, kéo dời, cuộn phóng 100–250 %, Esc xong, "Đặt lại" bỏ khung cắt.
- **Tùy biến đáp án và bố trí (mục 14 của kiểm tay lần 3, làm ở 0.6.15):**
  - **Khung ảnh câu hỏi (Quiz Card):** ô "Khung ảnh (%)" ở mục Kiểu (`look.mediaPct`, 20–80): bố cục dọc là % chiều cao (bỏ tỉ lệ 16:9 và mức chặn 38 %), bố cục ngang là % chiều rộng. Chưa đặt thì theo mẫu.
  - **Kiểu nội dung đáp án "Chọn một / Chọn nhiều"** (`optView.content`, ở Quiz Card là `quiz.optView`, ở Quiz đối tượng là `config.optView`): Chỉ chữ, Chỉ ảnh, Ảnh trên chữ dưới, Chỉ icon, Icon + chữ; **Bố cục** (`optView.cols`): Dọc, Lưới 2, Lưới 3. Chưa đặt thì theo mẫu. Kiểu có hình thì mỗi đáp án có ô hình ở Panel (Tải ảnh, Icon, Emoji, Về ô trống); Quiz đối tượng lưu hình đáp án ở `config.optPics[i]` {img, icon, emoji}.
  - **Kéo thả ghép cặp / thẻ trên–đích dưới:** "Mục kéo là" và "Ô đích là" mỗi bên chọn Chữ hoặc Ảnh (`pairView.item / target`; đủ bốn tổ hợp); bên ảnh có nút tải / đổi ảnh cho từng cặp (`pairs[i].itemImg / targetImg`), gỡ có hỏi. Không áp cho "Gắn nhãn lên ảnh" và Nối dây. Ảnh trong thẻ / ô đích phủ khung (chưa có khung cắt riêng).
  - **Bố trí bên trong Quiz đối tượng** (Panel › Quiz › Bố trí bên trong): khoảng cách (`config.gap`, đơn vị logic), căn Trái / Giữa / Phải (`config.align`), câu hỏi Trên / Trái (`config.qPos`), vùng câu hỏi % (`config.qPct`, 10–70: trên là % chiều cao, trái là % chiều rộng), "Đặt lại bố trí".
  - **Bố cục đáp án (làm lại theo kiểm tay 0.6.19):** ô "Số cột" riêng bỏ (không có tác dụng); thay bằng **Bố cục đáp án** có ba lựa chọn **Mẫu / Dọc / Ngang** (`optView.layout` = `preset | col | row`, thiếu = `preset`). Chọn **Ngang** thì có ô **Số cột** (`optView.cols`): mặc định bằng số đáp án (tất cả đáp án trên một hàng), người dùng giảm / tăng thì xuống hàng theo số cột. Áp cho Quiz Card và Quiz đối tượng; "Dọc, Lưới 2, Lưới 3" cũ đọc thành `col` (cols 1) hoặc `row` với số cột 2 / 3.
  - **Khoảng cách:** khoảng giữa các đáp án và giữa các phần của Quiz Card mặc định lấy token `spacing.md` (trước là `sm`) để thoáng hơn; Quiz đối tượng đã có `config.gap`.
  - **Ghép cặp / thẻ trên – đích dưới khi ô đích là Ảnh:** **khung thả bao quanh ảnh đích** (khung và ảnh là một khối, không đứng cạnh nhau); thả thẻ vào thì thẻ nằm trong khung đó và cả khối hiện thành một khối trực quan. Áp cho cả bốn tổ hợp (ô đích chữ thì khung thả như cũ).
  - **Nội dung chung (Quiz Card nhiều câu):** phần dùng chung cho mọi câu, đặt trên các câu: Text, Ảnh, Audio, Video (`quiz.shared` = { text?, img?, audio?, video? }, tùy chọn; ảnh / audio / video lưu ở thư viện như Media của câu). Một Quiz Card có thể có cả **hình chung** (nội dung chung) và **hình riêng** từng câu. Audio chung và audio từng câu đều chạy theo chế độ **Audio theo khối**: bấm thì phát (đang phát là Dừng), rê chuột thì hiện thanh thời gian (mục 10.2). Có công tắc bật / tắt phần "Nội dung chung" ở mục Phần.
  - **Chuyển câu khi soạn:** Panel Quiz Card và màn thao tác có bộ chuyển **‹ Câu x / y ›**: bấm thì đổi câu đang soạn / xem, đồng thời chọn được đối tượng (phần) của câu đó trên màn thao tác.
  - **Tạm gác:** tách khối Quiz thành các đối tượng con để dàn trang tự do (chờ người dùng thử các mục trên rồi quyết).
  - Mọi khóa mới đều tùy chọn; dữ liệu cũ không đổi (`formatVersion` giữ nguyên).

### 5.2 Quiz đối tượng (giữ trong nền tảng)
Quiz dựng bằng đối tượng rời, mỗi đáp án là một đối tượng tự đặt: **Chọn một, Chọn nhiều, Kéo thả, Nhập chữ, Quiz vùng bấm** (vùng đáp án là các Hotspot). Cấu hình: đáp án đúng, lượt thử, điểm, số cột; Text Entry có danh sách đáp án chấp nhận và tùy chọn phân biệt hoa / thường. Phát cùng các sự kiện như Quiz Card.

---

## 6. Layer Bài học và Task

### 6.1 Khái niệm
- **Layer Bài học** (`kind: "lesson"`) gồm: **Menu Layer** + **khung nội dung**.
- **Menu Layer** có hai phần:
  - **Menu trái = Ghi chú:** mỗi nút là một ghi chú (lesson plan, hướng dẫn giáo viên, kiến thức nền… tùy người soạn đặt tên). Bấm để xem nội dung trong khung nội dung.
  - **Menu phải = Task:** mỗi nút là một Task của bài học.
- **Task** là đơn vị đối tượng đặc biệt thuộc Layer Bài học. Mỗi Task có một **nút trên menu phải**.
- **Task Quiz** là Task đặc biệt: không chứa đối tượng riêng mà **liên kết với Quiz Card nằm ở bên ngoài** layer bài học (mục 6.9).
- Khi dạy, **chỉ một Task hiện tại một thời điểm**: Task được chọn trên menu phải của Menu Layer. Task chỉ hiển thị **trong khung nội dung** của Layer.
- Mỗi Task có **menu riêng** để thao tác nhanh các tính năng đặc biệt (danh sách bổ sung sau; mục 6.7).
- Mỗi Task có **đối tượng thành phần riêng** (Text, Hình, Nút, Content Card, Quiz Card, Quiz đối tượng…). Đối tượng của Task nào chỉ hiện khi Task đó được chọn.
- Giai đoạn này Task **chỉ gồm layout + đối tượng**; không có khối nội dung riêng. **Task Card** (nhóm đối tượng gom sẵn cho Task, có điều khiển trên Panel, cùng cách làm với Content Card) sẽ thêm sau (mục 14).

### 6.2 Dữ liệu
```jsonc
// layer.lesson
{ "title": "Can you…?",                 // tên bài, hiện ở đầu khung
  "label": "Unit 3",                    // nhãn bài
  "menu": { "showNumbers": true },      // nút Task đánh số 1, 2, 3…
  "notes": [ { "id": "nt_…", "name": "Lesson plan", "icon": "note", "body": "<văn bản có định dạng>" } ],   // menu trái
  "tasks": [ /* Task */ ],                // menu phải
  "startTask": null }                   // Task mở sẵn khi hiện layer (null = Task đầu)
// Task
{ "id": "tk_…", "name": "Look and say",   // chữ trên nút menu phải
  "kind": "task|quiz",                   // quiz = Task Quiz (mục 6.9)
  "quiz": null,                          // Task Quiz: { "target": "<id Quiz Card hoặc id layer chứa Quiz Card>" }
  "layout": { "panes": 1, "ratio": 50, "swap": false, "root": "o_…" },   // panes 1 | 2; ratio = % màn trái (20–80); root = Block gốc
  "grade": { "mode": "none|mark|score", "tries": "perQuiz|1|2|0", "showAnswer": true },  // 0 = không giới hạn
  "look": { "bg": null, "border": null },   // chỉnh riêng nền / viền khung Task; null = theo theme
  "teacher": { "say": "", "note": "" },  // lời giáo viên, ghi chú: chỉ hiện khi soạn và ở chế độ giáo viên
  "hidden": false }                      // ẩn khỏi menu khi dạy
```
- Đối tượng của Task nằm trong `layer.objects` với `task = <id Task>` (một danh sách đối tượng cho cả layer giúp dùng lại toàn bộ thao tác nền tảng). Đối tượng có `task = null` trong Layer Bài học là **đối tượng chung**, hiện ở mọi Task.
- Mỗi Task có một **Block gốc** (`layout.root`, `task` = id Task) phủ kín khung nội dung của Layer. Mọi đối tượng của Task là con (trực tiếp hoặc lồng) của Block gốc; tọa độ tính trong khung nội dung.

### 6.3 Task Layout
Task Layout là Block gốc của Task với cấu hình sẵn:
- **1 màn:** Block gốc dọc, con trực tiếp là nội dung.
- **2 màn:** Block gốc ngang gồm hai Block con "Màn trái", "Màn phải" (không xóa được khi đang ở chế độ 2 màn). Tỉ lệ chia đặt bằng nút (30/70, 40/60, 50/50, 60/40, 70/30) hoặc kéo vạch chia trên màn thao tác (bắt nấc 5 %); "⇄ Đổi bên" đổi chỗ hai màn cùng nội dung.
- Đổi 2 → 1 màn: nội dung hai màn nối vào Block gốc (trái trước, phải sau); đổi 1 → 2 màn: nội dung về Màn trái.
- Trong mỗi màn người soạn tự lồng Block (hàng, cột, lưới) và thả đối tượng; đối tượng nào cần đặt tùy ý thì bật "Tự do trong Block".
- Lề trong của màn, khoảng giữa con mặc định theo token theme (`lesson.*`, `space.*`).
- **Báo tràn:** như mục 2.9; khi dạy phần tràn khỏi khung nội dung bị cắt.

### 6.4 Soạn Task
- Thanh Layer của layer bài học hiện **cây**: Layer › Task (mỗi dòng: số · tên, kéo đổi thứ tự) › đối tượng của Task. Nút "+ Task" thêm Task cuối danh sách.
- Chọn Task (bấm dòng ở cây hoặc nút trên menu phải ở màn thao tác) → màn thao tác hiện Task đó; đối tượng chèn mới thuộc Task đang chọn.
- Thao tác Task: thêm, đổi tên tại chỗ, nhân đôi (kèm đối tượng), kéo đổi thứ tự, ẩn khỏi menu, xóa (luôn hỏi, liệt kê số đối tượng mất).
- Chuyển đối tượng sang Task khác: kéo trong cây hoặc lệnh "Chuyển sang Task…"; "Đặt làm đối tượng chung".
- Cấp chọn: **Layer › Task › Block (các cấp lồng) › Đối tượng › Phần (của card)**; breadcrumb; Esc lùi một cấp. Cây Layer hiện đúng cấp lồng của Block.

### 6.5 Panel theo cấp (Layer Bài học)
| Cấp | Panel hiện |
|---|---|
| Layer | Bài (tên, nhãn); **Menu trái:** danh sách ghi chú (+ Ghi chú, đổi tên, kéo đổi thứ tự, xóa); **Menu phải:** danh sách Task (+ Task, + Task Quiz, đánh số); Nền và khung nội dung (theo theme) |
| Ghi chú | Tên, icon; **trình soạn thảo đơn giản** ngay trên Panel: tiêu đề H1 / H2 / H3, đoạn, danh sách, đậm / nghiêng / gạch chân, màu chữ, nền chữ; chèn Ảnh, Video, Audio (mỗi thứ một dòng riêng) |
| Task Quiz | Tên; Quiz liên kết (chọn Quiz Card hoặc layer chứa Quiz Card ở ngoài; nút "Tạo Quiz Card mới"); Chấm |
| Task | Tên; Bố cục (1 / 2 màn, tỉ lệ, đổi bên; các ô Bố cục của Block gốc: khoảng, lề, căn); Đối tượng (danh sách, chèn); Chấm (không chấm / đúng sai / tính điểm), Lượt thử, Nút Hiện đáp án; Kiểu (nền, viền; "về theme"); Giáo viên (lời, ghi chú; gập sẵn); Nhân đôi / Ẩn / Xóa |
| Đối tượng / Phần | Panel của đối tượng như ở nền tảng (mục 8.5), thêm dòng "thuộc Task …" |

### 6.6 Chấm điểm của Task
Task không tự có câu hỏi; điểm do **Quiz Card và Quiz đối tượng thuộc Task** cung cấp. Cấp Task chỉ tổng hợp:
- `mode = none`: không hiện điểm; quiz bên trong vẫn phản hồi đúng / sai của riêng nó.
- `mode = mark`: hiện kết quả đúng / sai từng quiz; Task "hoàn thành" khi mọi quiz đã trả lời.
- `mode = score`: điểm Task = tổng điểm các quiz; hiện "điểm / điểm tối đa" ở khung Task.
- `tries`: `perQuiz` = theo cài đặt từng quiz; số cụ thể = đè lượt thử của mọi quiz trong Task.
- `showAnswer`: nút "Hiện đáp án" hiện đáp án của mọi quiz trong Task.
- Task hoàn thành → phát sự kiện `complete` (nguồn = Task) cho trigger.

### 6.7 Menu Task (KHUNG)
Mỗi Task có vùng menu riêng (nằm ngoài khung nội dung, gắn với Task đang mở) chứa các lệnh nhanh. Giai đoạn này chỉ có hai lệnh: **Hiện đáp án** (khi bật ở Chấm) và **Làm lại** (đặt lại mọi quiz trong Task). Dev PHẢI dựng menu Task như một danh sách lệnh đăng ký được (thêm lệnh mới không sửa phần lõi).

### 6.8 Khi dạy
- Hiện layer bài học → mở `startTask`. Menu Layer: **menu trái** một nút cho mỗi ghi chú; **menu phải** một nút cho mỗi Task không ẩn (chỉ đánh số 1, 2, 3…, không icon; kể cả Task Quiz); nút ✕ đóng layer.
- Bấm ghi chú → nội dung ghi chú hiện trong khung nội dung (như một Task); bấm lại hoặc bấm Task khác để rời.
- Chuyển Task **chỉ bằng chuột** trên menu phải. Phím tắt chuyển Task chưa làm (bổ sung sau).
- Kính lúp: phóng to khung nội dung để chiếu.
- Đối tượng chung luôn hiện; đối tượng của Task khác bị ẩn và không nhận bấm.

### 6.9 Task Quiz
- Task Quiz là một nút trên menu phải, liên kết với **Quiz Card nằm ngoài layer bài học** (một Quiz Card, hoặc một layer chứa nhiều Quiz Card).
- Khi dạy: bấm Task Quiz → hiện Quiz Card / layer quiz liên kết; đóng → quay về đúng nơi mở (layer bài học, Task đang mở trước đó), theo quy tắc mục 2.3.
- **Quiz Card tạo được từ hai nơi:**
  - Từ màn chính của slide (thanh công cụ › Quiz Card): Quiz Card là đối tượng thường của layer đang soạn.
  - Từ nút **Task Quiz** trong layer bài học: hệ thống tạo **một layer Quiz chứa Quiz Card đó** và tự liên kết với Task Quiz.
- Khi soạn: Panel Task Quiz có ô chọn đích (Quiz Card hoặc layer quiz đã có ở bất kỳ đâu trên slide) và nút "Tạo Quiz Card mới" (đường thứ hai ở trên); bấm đúp nút Task Quiz trên màn thao tác → chuyển tới Quiz Card để soạn.
- Kết quả của Quiz Card liên kết được tính cho Task Quiz (phát `complete` khi xong).
- Xóa Task Quiz không xóa Quiz Card; xóa Quiz Card đang được liên kết thì hỏi và báo Task Quiz nào mất liên kết.

---

## 7. Theme (cấu trúc chung)

Đặc tả chỉ nêu **cấu trúc**; nội dung các theme cụ thể thiết kế riêng sau.

### 7.1 Theme là gì
Một bộ **token** (giá trị có tên) quyết định toàn bộ giao diện bài giảng. Đổi theme của course → mọi slide, layer, đối tượng, card, Task đổi theo ngay, trừ những giá trị người soạn đã chỉnh riêng.

### 7.2 Nhóm token
| Nhóm | Ví dụ khóa |
|---|---|
| Màu theo vai trò | `color.ink`, `color.muted`, `color.paper` (nền slide), `color.card`, `color.line`, `color.primary`, `color.secondary`, `color.accent`, `color.reward`, `color.success`, `color.danger`, `color.overlay` |
| Chữ | `font.heading`, `font.body`, `font.quiz`; `weight.heading`, `weight.body`, `weight.button`; thang cỡ `text.S/M/L/XL` (`pct` = cỡ chữ tính bằng px ở khung có cạnh ngắn 1080, co theo khung; mặc định S 33, M 50, L 87, XL 120) |
| Khoảng cách | `space.xs … space.xl` (bậc 12 / 20 / 28 ở khung 1080 làm chuẩn) |
| Hình khối | `radius.*`, `border.*`, `shadow.*` |
| Thành phần | `button.*`, `image.*`, `card.*` (bo, viền, bóng, đệm, khoảng), `quiz.*` (bo, chữ phản hồi đúng / sai / hết lượt), `frame.*` (khung chung của đối tượng có khung), `lesson.*` (menu, khung nội dung của Layer Bài học) |
| Chuyển động | `motion.press` (kiểu bấm mặc định), `motion.enter` (hiệu ứng vào), `motion.emphasis` (nhấn mạnh), `motion.ambient` (nền động: `none | bubbles | snow | stars | float`, chỉ vẽ khi dạy, tắt khi giảm chuyển động) với màu `motion.ambientColor` (vai trò màu, mặc định `primary`), `motion.pressSound` (âm bấm chung: `none | click | pop | tick`, mặc định `click`) |
| Nền | `scene.list`: cảnh nền tùy chọn cho layer nền; mỗi mục `{ id, name, kind, colors }`, `kind` là `gradient | dots | waves | hills`, `colors` là vai trò màu của theme (vẽ bằng mã, đổi theme thì đổi màu theo) |

### 7.3 Gắn đối tượng với theme
- Mỗi thuộc tính giao diện của đối tượng có hai trạng thái: **theo theme** (lưu tên token hoặc không lưu gì) hoặc **chỉnh riêng** (lưu giá trị). Panel PHẢI cho thấy trạng thái này (ví dụ chấm nhỏ cạnh ô đã chỉnh riêng) và có "về theme" từng ô và cả đối tượng.
- Giá trị suy ra (ví dụ bo góc theo cạnh ngắn, màu chữ tự đủ tương phản trên nền) tính lúc vẽ, không lưu.
- **Chọn màu là chỉnh riêng:** chọn bất kỳ màu nào (kể cả màu trong bảng theme) là chỉnh riêng và lưu **mã màu**; chỉ ô chưa chạm mới theo theme. Dữ liệu cũ đang là token giữ nguyên là token cho tới khi chọn lại. Đổi theme chỉ báo bằng thông báo (không hộp thoại); "Về theme" có cho từng ô, đối tượng, cả slide (Panel Slide) và cả course (Menu course). Ô màu ở Panel hiện "tên · #MÃ" cho màu theme (chú thích ở bảng màu, quick menu cũng vậy) và mã cho màu riêng.
- **Auto (card, Quiz Card):** màu chữ và màu nhấn chưa chỉnh riêng là **Auto**: giữ màu theme nếu đủ tương phản với nền (chữ ≥ 4,5 : 1, màu nhấn ≥ 3 : 1), không thì lấy màu khác của theme đạt ngưỡng; bảng màu có nút "Auto". **Nền** của card có ô "Không nền" (trắng gạch chéo đỏ) ở đầu bảng màu và phần "Ảnh nền" ở cuối bảng.
- Thứ tự áp: theme → chỉnh riêng của Task (`look`, chỉ khung Task) → chỉnh riêng của đối tượng.

### 7.4 Vòng đời theme
- Course lưu **bản sao** theme đang dùng (`course.theme`, có `id`, `name`, `version`, `tokens`).
- Theme có sẵn của app có số bản; khi app có bản theme mới, course hỏi "Cập nhật theme" (không tự đổi).
- Nhập / xuất theme dạng tệp JSON; khi nhập PHẢI kiểm hợp lệ (đủ khóa bắt buộc, kiểu giá trị, tương phản chữ / nền đạt mức tối thiểu); thiếu khóa thì lấy theme mặc định.
- Cảnh báo chữ nhỏ khi chiếu: dưới ngưỡng (24 px ở khung 1080) thì báo khi soạn.
- Hiệu ứng tôn trọng `prefers-reduced-motion`, trừ khi người dùng chọn "Không giảm" ở tùy chọn **Giảm chuyển động** của app (mục 10.2).

---

## 8. Giao diện soạn

### 8.1 Bố cục màn hình
| Vùng | Nội dung |
|---|---|
| Thanh trên | Tên course, trạng thái lưu, Hoàn tác / Làm lại, Xem trước, Hoàn thành (Kho bài), menu course (Theme, Tỉ lệ khung, Giảm chuyển động, Cài đặt app, Nhập / Xuất, Kho bài, Giáo trình). **Cửa sổ tối thiểu 1024 px rộng:** thanh trên không được tràn; hẹp thì rút gọn tên course trước, rồi rút gọn nhãn nút (Theme, Xem trước); nút menu course (⋯) và Hoàn thành luôn nằm trong màn hình, nút ⋯ có viền / nền đủ thấy rõ |
| Thanh bên trái | Hai nửa bằng nhau: Scene / Slide (trên); Layer và đối tượng của slide đang mở (dưới) |
| Dưới màn thao tác | Thanh Trash nằm ngang (mục 8.8) |
| Thanh công cụ | Các nhóm chèn và dàn trang (mục 8.3) |
| Màn thao tác | Khung slide co theo cửa sổ, cuộn / phóng được |
| Panel (phải) | Thuộc tính theo thứ đang chọn (mục 8.5) |

Thanh bên và Panel thu / mở được; độ rộng kéo được và được nhớ.

### 8.2 Thanh bên Scene / Slide / Layer
Thanh bên chia **hai nửa**, mỗi nửa cuộn riêng.
- **Nửa trên, Scene / Slide:** Scene là dải nền đậm, nút ▾ / ▸ thu gọn (scene nào cũng thu được, kể cả scene chứa slide đang mở). **Slide** thụt một cấp, có ảnh thu nhỏ. Dưới slide **không** liệt kê đối tượng.
- **Nửa dưới, Layer / Đối tượng:** các layer của slide đang mở (layer trên cùng ở trên). Mỗi dòng layer có nút ▾ / ▸ thu / mở cây đối tượng, biểu tượng loại, tên, số đối tượng; layer đang soạn mặc định mở, layer khác mặc định thu. **Đối tượng chỉ hiện dưới layer của nó** (nhóm hiện "Nhóm · n đối tượng"); hàng trên cùng là đối tượng nằm trên cùng ở màn thao tác, con của Block theo thứ tự dàn trang. Bấm đối tượng của layer khác thì chuyển sang soạn layer đó.
- **Mỗi đối tượng** có nút **Khóa** và **Xóa** ngay trên hàng (xóa hỏi theo mục 8.8). Layer **không** có nút mắt và khóa.
- **Base layer:** mỗi slide luôn có, chứa các đối tượng ban đầu; luôn ở dưới cùng; không xóa, không nhân đôi, không dời được (chỉ mất khi xóa slide). Layer phụ có nút Nhân đôi và Xóa.
- Nhấp đúp tên Scene, Slide, Layer, đối tượng để **đổi tên tại chỗ** (Enter lưu, Esc hủy).
- Kéo thả đổi thứ tự slide (trong và giữa scene), layer phụ, đối tượng (đổi thứ tự vẽ).
- Layer bài học hiện cây Task (mục 6.4). Đổi sang layer bài học thì phần Scene / Slide thu còn một dòng "Scene › Slide" (bấm để mở lại).
- Chiều cao hàng chung cho Scene, Layer và tiêu đề mục Panel.

### 8.3 Thanh công cụ
Ít nút, mỗi nút nhóm dùng **nút tách**: bấm phần chính chèn đối tượng mặc định của nhóm, bấm ▾ mở danh sách.
| Nhóm | Nút |
|---|---|
| Thiết kế | Block (bấm mở **bảng thumbnail** các dạng: Block trống, 1 cột, 2 cột, 3 cột, Hàng 2 ô, Hàng ảnh–chữ, Lưới 2 × 2, Lưới 3 × 2, Danh sách dọc, và Mẫu của tôi; bấm một dạng để chèn hoặc kéo vào khung) · Hình ▾ (Hình, Tròn, Ảnh, Line, Nền) · Text · Media ▾ (Audio, Video) · Nút ▾ (Nút, Icon, Icon Note) · Hotspot |
| Card | Content Card (mở thư viện dạng / mẫu, kể cả Mẫu của tôi) · Quiz Card (thư viện) · Quiz ▾ (Chọn một, Chọn nhiều, Kéo thả, Nhập chữ, Quiz vùng bấm) |
| Layer | Layer mới ▾ (Thường, Audio, Video, Ảnh, Link, Bài học) |
| Dàn trang | Căn trái / giữa / phải / trên / giữa dọc / dưới; chia đều ngang / dọc (từ 3 đối tượng); thứ tự lên / xuống |

Thư viện card là hộp có ảnh thu nhỏ vẽ theo theme đang dùng; kéo mẫu thả vào màn thao tác hoặc bấm để chèn.

### 8.4 Màn thao tác
- **Chọn:** bấm chọn; Shift / Ctrl bấm thêm bớt; kéo khung chọn từ chỗ trống; Ctrl A chọn tất cả đối tượng của layer đang soạn (trừ nền kín khung, đối tượng khóa).
- **Biến đổi:** kéo dời; tay nắm 8 hướng đổi cỡ (Shift giữ tỉ lệ); tay nắm xoay; mũi tên dời 1 đơn vị (Shift 10).
- **Bắt dính:** mép / tâm khung, mép / tâm đối tượng khác, hít khoảng cách đều; hiện vạch hướng dẫn, **số đo** của khoảng cách đều, và **góc xoay** (so với phương ngang) khi xoay.
- **Block trên màn thao tác:** kéo đối tượng vào Block thì hiện vạch chỉ chỗ thả (giữa hai con, đầu / cuối); kéo ra ngoài thì rời Block. Đối tượng mới vào Block mặc định **lấp đầy theo chiều ngang** (con cao hơn Block thì thêm lấp đầy chiều dọc để vừa Block); nhấp đúp tay nắm ở cạnh = lấp đầy theo chiều đó; đổi cỡ con trong Block có bắt dính vào mép con cùng cấp và mép trong của Block. "Tự do trong Block" bật ở quick menu hoặc Panel (không dùng Alt khi thả). Kéo trong Block đổi thứ tự con. Tay nắm khoảng cách (gap) và lề (padding) kéo được như Figma; lề có **liên kết bốn cạnh** (mặc định bật: đổi một cạnh thì cả bốn đổi theo; tắt thì chỉnh từng cạnh), và nút **đặt lại khoảng cách, lề** về thông số gốc. Block có lệnh **Thêm hàng / cột / ô** (nhân đôi con cuối; mẫu theo hàng là Block dọc chứa các hàng nên nhân đôi một hàng ra hàng mới). Chọn nhiều đối tượng rồi Ctrl Alt G = "Gói vào Block".
- **Vào trong:** bấm đúp Block → chọn con; bấm đúp nhóm → chọn một đối tượng; bấm card → chọn **cả card** (bấm tiếp vào một phần của card đang chọn, hoặc bấm đúp card → chọn phần); bấm đúp chữ → sửa tại chỗ; bấm đúp Hình có ảnh → chế độ chỉnh khung ảnh (kéo, cuộn phóng); Esc lùi một cấp (phần → card → bỏ chọn).
- Chỉ đối tượng của layer đang soạn nhận thao tác; layer nền hiện mờ khi soạn layer phụ.
- **Giữ Alt rồi kéo** đối tượng = nhân đôi: bản gốc đứng yên, bản sao nằm ở chỗ thả (con trong dòng dàn trang của Block thì bản sao nằm ngay sau bản gốc).
- **Quick menu** (thanh nổi cạnh thứ đang chọn) thay thanh thao tác nhanh cố định cũ; xem mục 8.4.1.
- Cuộn chuột trên nền khung để cuộn, Ctrl + cuộn để phóng; nút "Vừa khung".

### 8.4.1 Quick menu (menu nổi theo ngữ cảnh)
Chi tiết từng ngữ cảnh và nút: `docs/QUICK-MENU.md` (mục 3–5, 11). Quy tắc:
1. **Là gì:** thanh nút nhỏ nổi cạnh thứ đang chọn, chỉ chứa việc hay dùng của đúng ngữ cảnh; không thay Panel (mỗi nút có tương đương ở Panel hoặc phím tắt). Chỉ hiện khi soạn (không hiện khi dạy, Xem trước, course Hoàn thành); thuộc lớp UI của app (§1.2), không đổi theo theme bài giảng. Không có thanh thao tác nhanh cố định.
2. **Khi nào hiện:** chọn đối tượng thì hiện ngay; **Text** giữ nháy đúp để sửa chữ (lúc đó hiện thanh định dạng chữ). Đối tượng **khóa**: chỉ nút "Mở khóa" và `⋯`.
3. **Thanh định dạng chữ dùng chung:** mọi chữ đang sửa tại chỗ (Text, Nút, chữ trên Hình, phần chữ của card, đáp án Quiz) dùng cùng một thanh: B / I / U, cỡ, màu (Text thêm âm đọc). Chữ hiển thị của card và Quiz Card có định dạng trong dòng như Text, lưu cùng kiểu thẻ trong chuỗi (không đổi cấu trúc dữ liệu); chấm điểm và giọng máy đọc bỏ định dạng trước khi so / đọc. Ô "đáp án chấp nhận" (gõ chữ, điền chỗ trống) vẫn là chữ thường. Hình có nút "Sửa chữ" / "+ Thêm chữ" để sửa chữ trên hình tại chỗ (nháy đúp Hình có ảnh vẫn là chỉnh khung ảnh).
4. **Số nút:** tối đa 6 nút hiện sẵn, còn lại vào nút `⋯` (luôn có, cuối cùng). Mỗi nút có độ ưu tiên; thanh đo chỗ có, nút ưu tiên thấp tự vào `⋯` (kể cả khi đối tượng bé hoặc khung nhỏ). Nhóm "Trong Block" (lấp đầy ngang / dọc, Tự do trong Block, vị trí, Ra khỏi Block) là **một** nút mở popover; "Ra khỏi Block" lùi một cấp (lên Block cha, ngay sau Block cũ; không có Block cha thì lên layer đúng chỗ đang hiển thị). Nền của Text và Block là một nút "Nền ▾" mở bảng màu theme (có "Không nền", "Theo theme"). Quiz Card: một nút "Chấm" mở popover (lượt thử, Submit, xáo, điểm đạt).
5. **Popover:** nút cần chọn giá trị (màu, tỉ lệ, đổi ảnh, + Trigger…) mở **một popover** dưới nút; một lúc chỉ một popover; Esc đóng popover trước rồi mới tới menu. Không có menu lồng.
6. **Theo loại:** Hình đổi theo loại của hình đang hiện (Ảnh: Đổi ảnh, Chỉnh khung ảnh; Màu đặc: Màu). Quiz Card nhiều câu có ngữ cảnh "câu đang hiện" (kiểu câu, thêm đáp án / cặp, đặt đáp án đúng, + Câu, Xóa câu hỏi xác nhận). Đáp án của Quiz đối tượng (Chọn một / Chọn nhiều) có ngữ cảnh riêng khi bấm vào đáp án của quiz đang chọn (Đặt là đáp án đúng, + Thêm đáp án, Xóa đáp án, ← Quiz); Hotspot là vùng của Quiz vùng bấm có "Đặt là vùng đúng". Audio, và Text / Hình / Nút có âm, có "▶ Nghe thử / ■ Dừng" (chỉ khi soạn). "+ Trigger khi bấm" chọn nhanh layer sẽ hiện, rồi Panel mở mục Trigger ở trigger vừa thêm. Đang ở một phần của card, nút của cả card vẫn có nhưng nằm trong `⋯`.
7. **Chọn nhiều:** cùng loại thì hiện nút chung của loại đó (ví dụ màu chữ, cỡ) cùng nút dàn trang; khác loại thì chỉ nút chung (căn, chia đều, nhóm, gói vào Block, về theme).
8. **Nút `⋯` và chuột phải dùng chung một menu dọc**, kèm phím tắt: Sao chép · Cắt · Dán · **Dán kiểu** · Nhân đôi · Đưa lên / xuống · Nhóm / Bỏ nhóm · Gói vào Block / Bỏ Block · Tạo layer · Thêm trigger · Lưu vào "Mẫu của tôi" · Về theme · Đổi tên · Khóa · Xóa; thêm **Ẩn lúc bắt đầu**, **Hiệu ứng vào**, **Căn giữa trong khung** (ngang / dọc). Nhân đôi, Khóa, Xóa không có nút riêng trên thanh. Chuột phải vào đối tượng thì chọn đối tượng đó (không bỏ chọn); chuột phải vào chỗ trống: Dán · Chọn tất cả · Chèn Text / Hình / Block tại điểm bấm.
9. **Dán kiểu:** sao chép đối tượng A, chọn B, "Dán kiểu" thì B nhận phần chỉnh riêng về giao diện của A (`style`, `states`, `fx`); không đổi nội dung, vị trí, kích thước, trigger, âm. Một bước hoàn tác; phím Ctrl Alt V.
10. **Bàn phím:** Shift F10 hoặc phím Menu mở menu dọc của đối tượng chọn; F6 đưa tiêu điểm vào thanh nổi; mũi tên trái / phải đi giữa các nút; Enter bấm; Esc trả tiêu điểm về màn thao tác.
11. **Vị trí:** phía trên đối tượng, cách 8 px; hết chỗ thì lật xuống dưới hoặc vào trong khung; không che tay nắm; ẩn khi đang kéo / đổi cỡ / xoay. Menu là `role="toolbar"` có tên; nút bật / tắt dùng `aria-pressed`.
12. **Icon:** hành động phổ biến hiện bằng icon (tên đầy đủ ở chú thích và tên đọc); hành động khó biểu diễn và nút mở popover (▾) giữ chữ.
13. **Loa và ô hình khi soạn:** bấm biểu tượng loa ở góc đối tượng có âm thì chọn loa (viền nhấn), quick menu riêng: Nghe thử, Đổi âm thanh, Vị trí, Gỡ âm (có hỏi), ← Đối tượng; Panel mở phần Âm thanh. Ô hình của đáp án "chọn hình" trong Quiz Card: bấm card rồi bấm ô thì quick menu "Hình ▾".
14. Mọi nút đi qua hàm chỉnh sửa trung tâm (hoàn tác được); xóa hỏi xác nhận theo §8.8. Không đổi dữ liệu course (`formatVersion` giữ nguyên).

### 8.5 Panel theo ngữ cảnh
Panel luôn có **breadcrumb** cấp chọn ở đầu (ví dụ `Slide 3 › Hint › Card ảnh › Tiêu đề`), bấm một cấp để nhảy lên (có cả cấp **phần** của card). Đầu Panel có chấm màu loại đối tượng, tên (sửa được), nút hành động nhanh.

| Đang chọn | Panel hiện |
|---|---|
| Không chọn gì (layer nền) | **Slide:** tên, chuyển slide, khi quay lại (đặt lại / giữ), tỉ lệ khung (đổi có hỏi), biến, trigger cấp slide, công cụ giáo viên (KHUNG); nền layer nền |
| Không chọn gì (layer phụ) | **Layer:** tên, loại, nền (màu, độ đậm, ảnh), khung nội dung, thuộc tính (ẩn layer khác, chặn bấm, nút ✕, tạm dừng nền), khi mở lại (giữ / đặt lại), media theo loại, đối tượng sở hữu |
| Layer Bài học | Theo mục 6.5 |
| Một đối tượng | Thứ tự cố định cho mọi loại (mục nào không áp dụng thì không hiện): **Đầu** (loại, tên, breadcrumb, "↺ Về theme", Cơ bản / Nâng cao) · **Cấu hình** (layer chứa / layer sở hữu, theme của đối tượng) · **Định dạng** (khung, tỉ lệ, cỡ S / M / L, vị trí, kích thước, xoay, khung theo chữ, căn, nền, viền, bo, bóng) · **Nội dung** (chữ / ảnh / màu / icon / tệp âm, video; Hình và Text có danh sách Hình / Nội dung kèm "+ Hình" / "+ Nội dung" luôn hiện, cả mức Cơ bản; **Âm thanh** của hình / nội dung nằm cuối mục này: tải lên, giọng máy, vị trí biểu tượng; Video có thumbnail) · **Thao tác** (khi bấm khi dạy: phóng to ảnh, mở link…) · **Thêm** (trạng thái Normal / Click / Selected / Disabled; nhiều hình / nhiều chữ) · **Biểu tượng media** (đối tượng có âm / video) · **Trigger** (+ Trigger khi bấm, danh sách) · **Thứ tự và thao tác** (trên cùng, lên, xuống, dưới cùng, nhân bản, xóa) · **Hiệu ứng** (khi bấm, khi hiện, nhấn mạnh, xem thử) |
| Nhiều đối tượng | Số đang chọn; thuộc tính chung sửa hàng loạt (giá trị khác nhau hiện "—"); Nhóm lại / Bỏ nhóm / Về theme / Nhân bản / Xóa; căn, chia đều, **Đồng cỡ** (đối tượng chọn sau lấy rộng, cao của đối tượng chọn đầu; một bước hoàn tác) |
| Nhóm | Như nhiều đối tượng + tên nhóm |
| Block | **Bố cục:** Flex / Lưới, hướng, xuống dòng, số cột, khoảng, lề, căn (nút có hình); **Cỡ** (cố định / lấp đầy / vừa nội dung, min / max); Kiểu (nền, viền, bo, bóng; mặc định trong suốt); Cắt phần tràn; danh sách con (kéo đổi thứ tự); "Bỏ Block" (giữ con, đặt tự do) |
| Đối tượng nằm trong Block | Như một đối tượng, mục "Kích thước và vị trí" thay bằng **Trong Block:** cỡ (cố định / lấp đầy / vừa nội dung), căn riêng, công tắc "Tự do trong Block" |
| Content Card / Quiz Card | Dạng và mẫu (lưới ảnh thu nhỏ); Phần (công tắc bật / tắt); điều khiển riêng của dạng; Kiểu; Kích thước; (Quiz) Câu và đáp án, Chấm; Hiệu ứng; Tương tác |
| Một phần của card | Nội dung phần, kiểu của phần, "← Card" |
| Task / Layer Bài học | Theo mục 6.5 |

- Ô số: kéo ngang trên nhãn để đổi giá trị, mũi tên ▲▼, giữ Shift bước lớn.
- Điều khiển: công tắc trượt cho bật / tắt; nhóm nút (segmented) cho lựa chọn ít; lưới nút có hình cho dạng / mẫu; ô màu có dãy màu theme.

### 8.6 Phím tắt
Ctrl Z hoàn tác; Ctrl Y / Ctrl Shift Z làm lại; Ctrl C / X / V sao chép / cắt / dán (cắt = cất gốc vào Trash, dán lần đầu đúng vị trí cũ, kể cả sang slide khác); **Ctrl C / X ghi một dấu vào bảng tạm của hệ điều hành** (chữ thường), để Ctrl V sau đó dán đối tượng đã chép / cắt, không bị một ảnh cũ còn trong bảng tạm chen vào thành Hình; ảnh nào chép sau đó từ ngoài app thì Ctrl V vẫn chèn thành Hình); Ctrl D nhân bản (hoặc giữ Alt rồi kéo); Ctrl G / Ctrl Shift G nhóm / bỏ nhóm; Ctrl A chọn tất cả; Delete / Backspace xóa; mũi tên / Shift mũi tên dời; Esc lùi một cấp (đang ở một phần của card thì chỉ thoát phần, về card) / bỏ chọn; Shift F10 hoặc phím Menu mở menu của đối tượng chọn; Ctrl Alt V dán kiểu; Ctrl K ô lệnh nhanh; F2 đổi tên đối tượng / slide / layer / Task đang chọn (tên ở thanh bên, không đổi chữ hiển thị); Enter sửa chữ tại chỗ của đối tượng có chữ đang chọn. Phím tắt không chạy khi đang gõ trong ô nhập.

### 8.7 Hoàn tác
Tối thiểu 100 bước; thao tác liên tiếp cùng loại trên cùng ô trong 1,5 giây gộp thành một bước (ví dụ gõ chữ, dời bằng mũi tên). Course đã Hoàn thành (khóa) không sửa, không hoàn tác.

### 8.8 Xóa và Trash
- Mọi thao tác xóa PHẢI hỏi xác nhận.
- Hộp xóa **đối tượng** có ô "Không nhắc lại"; đã tick thì các lần xóa đối tượng sau trong cùng phiên làm việc không hỏi, **trừ khi** xóa kéo theo hậu quả (layer sở hữu, trigger trỏ tới) — khi đó vẫn hỏi và ô tick bị vô hiệu.
- Xóa slide, scene, layer, Task và "Xóa hẳn" trong Trash **luôn hỏi**.
- Đối tượng xóa (kể cả Content Card, Quiz Card) vào **Trash** của slide; khôi phục về layer cũ (hoặc layer đang chọn nếu layer cũ đã mất).
- **Thanh Trash** nằm ngang dưới màn thao tác, chỉ hiện đối tượng đã xóa của **layer đang soạn** (đồ của layer đã mất tính cho Base layer). Ctrl X hoặc **kéo đối tượng thả xuống thanh** = đưa vào Trash (không hỏi, trừ khi có hậu quả). Bấm một mục = khôi phục; nút ✕ ở góc trên phải của mục = xóa hẳn (luôn hỏi). Task card vào Trash làm ở mốc 7.

### 8.9 Ô lệnh nhanh (Ctrl K)
Một ô tìm kiếm nổi giữa màn hình (như Ctrl K của Figma, VS Code): gõ vài chữ để tìm **lệnh** (chèn Text, căn giữa, thêm Task…) hoặc **nơi** (đối tượng, slide, Task theo tên); mũi tên chọn, Enter thực hiện hoặc nhảy tới. Giúp làm nhanh mà không cần nhớ vị trí nút.

---

## 9. Hệ thiết kế UI của app

### 9.1 Nguồn
- Hướng dẫn thiết kế: skill **UI UX Pro Max** (repo `nextlevelbuilder/ui-ux-pro-max-skill`, cài từ repo gốc), kiểu **chuyên nghiệp**. Quy tắc của dự án (mục 1.1, 9.2) **thắng** khi mâu thuẫn với skill.
- Chỉ áp cho lớp UI của app (mục 1.2), không áp cho giao diện bài giảng.
- Dev PHẢI viết bộ token UI và rút gọn thành `SKILL.md` riêng của dự án để dùng khi phát triển tiếp.

### 9.2 Quy tắc (đã đối chiếu với UI UX Pro Max v2.15.0, 13/11/2026)
Kết quả tra skill cho "công cụ soạn chuyên nghiệp, mật độ dày, ít chuyển động": kiểu **Minimalism & Swiss Style** (hợp "công cụ chuyên nghiệp, dashboard, SaaS"), tham khảo thêm **Adobe Spectrum** (công cụ sáng tạo: token ngữ nghĩa, điều khiển dày nhưng dễ đọc, tiêu điểm rõ). Chỗ skill khác với quy tắc dự án được ghi rõ; quy tắc dự án thắng.
1. **Kiểu:** phẳng, nền xám trung tính, ít trang trí, không gradient, không bóng đổ nặng (chỉ bóng nhẹ cho menu / hộp nổi), bo nhỏ 4–8 px, viền mảnh 1 px.
2. **Màu:** token ngữ nghĩa, không mã màu cứng trong thành phần (skill). **Một** màu nhấn: teal `#0D9488` (skill đề xuất), chỉ dùng cho viền, vòng chọn và thành phần không phải chữ vì chỉ đạt khoảng 3,8 : 1 với chữ; chữ và nút chính dùng `ui.accentStrong` (`#0F766E` sáng, `#2DD4BF` tối) kèm `ui.accentText` để đạt AA 4,5 : 1; màu cam `#EA580C` của skill chỉ dùng cho cảnh báo, không làm màu nhấn thứ hai. Nền và viền dùng xám trung tính (skill đề xuất nền và viền ngả teal: **không theo**, vì UI công cụ phải trung tính để không lẫn với màu bài giảng).
3. **Chữ:** họ **Plus Jakarta Sans** cho cả tiêu đề và thân (skill đề xuất; có bộ chữ tiếng Việt). Chữ nhỏ nhất **12 px** (skill coi dưới 12 px là lỗi): chữ Panel 12–13 px, tiêu đề mục 12 px chữ hoa, chữ nội dung hộp thoại 14–16 px; dòng 1,4–1,5.
4. **Mật độ:** dày (density 8/10 của skill: thang khoảng 8–32 px), bậc 4 px; hàng 28–32 px.
5. **Icon:** SVG nét (bộ kiểu Lucide / Heroicons), cỡ 16 / 20, nét 1,5 px; **không dùng emoji làm icon** trong UI app (skill). Nút chỉ có icon PHẢI có nhãn ẩn (aria-label) và chú thích khi di chuột.
6. **Trạng thái:** di chuột (chuyển 150–200 ms), chọn, khóa, lỗi, đang tải; con trỏ tay trên mọi phần bấm được; vòng tiêu điểm bàn phím luôn thấy; tương phản chữ ≥ 4,5 : 1 (WCAG AA).
7. **Vùng bấm:** tối thiểu 24 × 24 px với chuột (WCAG 2.2), 44 × 44 px khi dùng cảm ứng (skill).
8. **Chuyển động:** ít (motion 2/10): chỉ phản hồi trạng thái, 150–200 ms; tắt khi `prefers-reduced-motion`; không phụ thuộc sự kiện kết thúc hiệu ứng để đặt trạng thái (skill).
9. **Sáng và tối:** cả hai, theo hệ thống, đổi được tay; mỗi token có hai giá trị; không phụ thuộc theme bài giảng.
10. **Màn hình:** trình soạn tối thiểu rộng 1280 px; trình dạy co theo mọi màn chiếu (skill yêu cầu 375–1440 px cho web nói chung; trình soạn không nhắm điện thoại).
11. Màu loại đối tượng (chấm đầu Panel, cây Layer) là màu của UI app; không dùng màu làm tín hiệu duy nhất (kèm icon hoặc chữ).
12. **Quick menu** (§8.4.1) là thành phần UI của app: dùng token UI, vùng bấm ≥ 24 px, tiêu điểm bàn phím rõ, đóng bằng Esc.

Khi phát triển, dev chạy skill (`search.py … --design-system --density 8 --variance 2 --motion 2`) và các tra cứu `--domain ux`, `--stack react` để tham khảo; lưu kết quả đã duyệt vào `design-system/storycraft/MASTER.md` của dự án.

### 9.3 Bộ token UI (tối thiểu)
`ui.bg`, `ui.surface`, `ui.surfaceAlt`, `ui.border`, `ui.text`, `ui.textMuted`, `ui.accent`, `ui.accentStrong`, `ui.accentText`, `ui.danger`, `ui.warning`, `ui.focus`, `ui.selection`; `ui.space.1…6`; `ui.radius.sm/md`; `ui.font`, `ui.size.xs/sm/md`; `ui.rowH`; `ui.kind.<loại>` (màu loại đối tượng); `ui.hotspotFill` (tấm Hotspot khi soạn). Mỗi token có giá trị sáng và tối.

---

## 10. Trình dạy

### 10.1 Chế độ
- **Xem trước:** chạy bài trong trình soạn (cửa sổ phủ), bắt đầu ở slide đang mở; Esc thoát.
- **Dạy:** toàn màn hình, không có công cụ soạn; mở từ Kho bài hoặc Giáo trình.
- Khi dạy, ghi chú (menu trái) và lời giáo viên của Task luôn bấm xem được; không có công tắc ẩn ở bản này.

### 10.2 Hành vi
- Vào slide: layer nền hiện, layer phụ ẩn, đối tượng `hidden` ẩn, chạy trigger "vào slide", hiệu ứng vào.
- Trigger, biến, quiz, card, Task chạy theo mục 2, 4, 5, 6; phát sự kiện ngoài cho bộ công cụ.
- Chuyển slide: phím → / ← / Space, nút; hiệu ứng chuyển slide; `onRevisit`.
- Media: âm / video theo đối tượng và layer; một âm phát tại một thời điểm (âm mới dừng âm cũ).
- **Âm của Hình / Text / đối tượng khác (`audios`):** bấm vào đối tượng thì đối tượng làm việc của nó (trigger, đổi hình…), **không** phát âm. Muốn nghe thì bấm **nút loa** ở góc đối tượng: lần 1 phát âm của hình / nội dung đang hiện, lần 2 dừng. Đang phát mà rê chuột (hoặc đưa tiêu điểm) vào nút loa thì hiện **thanh thời gian** (kéo để tua) và nút **nghe lại** từ đầu; đang phát thì nút loa thành **Dừng** (tắt hẳn), bảng bên cạnh có **Tạm dừng**; giọng máy đọc chỉ có nút nghe lại. Đối tượng Audio vẫn phát / dừng khi bấm vào nó. Audio có script thì thanh điều khiển có thêm nút **Script** cạnh Reset và Tạm dừng (mục 12.4).
- **Màu nút loa (loa trong khối Hình / Text và các nút loa khác):** nền và viền **tự động** theo quy tắc tương phản, không luôn là màu nhấn xanh: nền chọn trong `accent`, `ink`, `card` sao cho tương phản với màu phía sau (nền của đối tượng chứa, không có thì nền slide) đạt ít nhất 3 : 1; viền mặc định **trắng** (`onAccent`), nếu trắng không tách được khỏi nền thì đổi sang `ink`.
- **Loa đang phát (loa trong khối, đối tượng Audio, Icon loa độc lập):** nút thành **Dừng** có **nền đỏ** (`danger`), biểu tượng trắng (`onDanger`), viền như trên, để phân biệt nút nào đang phát khi một slide có nhiều nút loa.
- **Xếp chồng của nút loa:** nút loa cùng cấp hiển thị với đối tượng chứa nó (mỗi đối tượng là một lớp xếp chồng riêng): đối tượng nằm trên che nút loa của đối tượng nằm dưới như che phần còn lại.
- **Giảm chuyển động:** tùy chọn của app ở Menu course (nhóm "Giảm chuyển động": Theo hệ điều hành / Luôn giảm / Không giảm; lưu cục bộ `sc.motion`) áp cho cả UI app và bài giảng; "Không giảm" bỏ qua thiết lập của hệ điều hành.
- **Báo trước media (bắt buộc):** ở đâu có audio hoặc video thì PHẢI có biểu tượng (loa / phát) hoặc chữ báo trước để giáo viên biết: đối tượng có âm khi bấm, Text có âm đọc, Hình có âm, card có nút nghe, layer Audio / Video. Biểu tượng media chỉ đặt **ở các đối tượng**; nút trên Menu Layer không có biểu tượng media (Task chỉ đánh số). Biểu tượng theo theme, không che nội dung; người soạn chỉnh vị trí (4 góc, lưu ở `config.badgePos`) nhưng không tắt hẳn.
- Ảnh: phóng to toàn màn hình (khung xem: kéo, cuộn phóng, nút lớn ≥ 55 px).
- Hiệu ứng: bấm theo theme, vào, nhấn mạnh, pháo giấy, âm bấm. **Âm bấm chung** (`motion.pressSound`) phát khi bấm đối tượng có kiểu bấm khác "không" (trừ đối tượng Audio); là tiếng ngắn nên không dừng âm đang phát (không tính vào quy tắc một âm tại một thời điểm).

### 10.3 Công cụ giáo viên (KHUNG)
Slide có cờ `tools` (Bút vẽ, Đèn soi, Chấm điểm, Thi đấu). Dev PHẢI dựng thanh công cụ dạy với cơ chế đăng ký công cụ; chưa cần làm công cụ nào.

### 10.4 Khung nổi: xem nhanh Video, Note, Script
Một thành phần chung cho ba nội dung. Khung nằm **ngoài layer** (không bị `box` cắt, không cần layer hay trigger), hiện giữa màn hình trên **nền đen** (đen 80 % khi ở chế độ khung, đen đặc khi toàn màn hình) chặn bấm xuống dưới. Có nút ✕ và phím Esc (đóng; Esc lùi một tầng: toàn màn hình → khung → đóng), nút **toàn màn hình**; bấm nền đen thì đóng. Đóng thì quay về đúng chỗ đang đứng.
- **Video (khung xem nhanh):** khung 16:9, tự phát, có nút điều khiển. Mở thì dừng âm đang phát; đóng thì dừng video.
- **Note, bước một: khung nhỏ cạnh nút.** Bấm Icon Note thì trước hết hiện **khung nhỏ ngay cạnh nút** (mở về phía còn chỗ), cho xem nhanh nội dung: ít nhất **một bức ảnh** (nếu khối đầu là ảnh) hoặc **một đoạn chữ ngắn** (cắt có dấu …), kèm tiêu đề; khung có nút **phóng to**; bấm ra ngoài hoặc Esc thì đóng. Bấm phóng to thì mở khung Note bên dưới (theo `config.note.view`: khung 3:4 hoặc toàn màn hình). Khung nhỏ không dừng âm đang phát.
- **Note:** khung **tỉ lệ 3:4 (dọc)**, hiện tiêu đề và nội dung chỉ đọc (cuộn được; ảnh, video, audio trong nội dung chạy tại chỗ). Mở ở khung hay toàn màn hình theo `config.note.view`; học sinh bấm nút toàn màn hình để phóng.
- **Script:** cùng kiểu khung Note. Toàn màn hình: phía trên là **thanh phát audio** (Phát, Tạm dừng, Dừng, Reset, thanh thời gian), phía dưới là **khối script**; đọc tới đâu tô chữ tới đó, bấm một dòng thì nhảy tới dòng đó; thanh phát **Phát và Dừng là một nút** (đang phát thì là Dừng, đang dừng thì là Phát), **Tạm dừng chỉ bấm được khi đang phát** (dừng thì mờ, không bấm), thanh thời gian kéo dài hết bề ngang và chỉ số giờ nằm **dưới** thanh; có nút **−A  A  +A** chỉnh cỡ chữ trong khung; dòng chưa tới và dòng đã qua nét **mỏng và mờ hơn** dòng đang đọc (mục 12.4).

---

## 11. Lưu trữ, nhập / xuất, Kho bài, Giáo trình

### 11.1 Lưu trữ
- Lưu cục bộ trên trình duyệt (IndexedDB), tự lưu sau mỗi thay đổi (có trễ ngắn), báo trạng thái "Đã lưu / Đang lưu / Lỗi lưu".
- Lớp lưu trữ PHẢI là một giao diện thay được (sau này chuyển sang máy chủ không sửa phần còn lại).
- Danh sách course: tạo mới (chọn tỉ lệ khung, theme), mở, nhân bản, đổi tên, xóa (hỏi).
- **Thùng rác của course:** xóa course thì vào Thùng rác 30 ngày; khôi phục được; xóa hẳn có hỏi; quá 30 ngày tự xóa hẳn lúc mở màn danh sách. Cờ `deletedAt` nằm cạnh course trong IndexedDB, không thuộc dữ liệu course và không vào tệp xuất.

### 11.2 Nhập / xuất
- **Course:** xuất / nhập một tệp JSON tự đủ (kèm tài nguyên). Nhập PHẢI kiểm `formatVersion` và cấu trúc; lỗi thì báo rõ, không làm hỏng course đang mở.
- **Theme:** mục 7.4.
- **Task:** xuất một Task (kèm đối tượng và tài nguyên dùng tới) thành tệp; nhập vào Layer Bài học bất kỳ (cuối danh sách).
- **Card:** xuất / nhập Mẫu của tôi.
- Xuất HTML chạy độc lập để chiếu không cần app: KHUNG.

### 11.3 Kho bài (KHUNG có hành vi tối thiểu)
- Vòng đời: **Nháp** → "Hoàn thành" → bài vào Kho bài, **bị khóa** (không sửa, không hoàn tác), dạy được ngay → "Mở khóa" về nháp, hoặc "Bản mới" (tạo course mới `rev + 1`, `from` = id bản trước).
- Danh sách Kho bài: tên, bản, ngày hoàn thành; Dạy, Mở, Bản mới.

### 11.4 Mẫu của tôi
Người dùng lưu Content Card, Quiz Card, Task đã chỉnh làm mẫu (trong course và trong thư viện cá nhân trên máy); xuất / nhập được.

### 11.5 Giáo trình (KHUNG)
Giáo trình › Unit › bài (tham chiếu course trong Kho bài). Tạo, đổi tên, kéo xếp, gỡ bài; Dạy từ giáo trình. Dữ liệu: `{ id, name, units: [{ id, name, lessons: [courseId] }] }`.

### 11.6 Thư viện tài nguyên
Panel / hộp "Thư viện" của course: ảnh, âm, video đã dùng; tải lên, đổi tên, xem nơi dùng, xóa tài nguyên không còn dùng (hỏi). Tài nguyên dùng ở nhiều chỗ chỉ lưu một lần.

---

## 12. Tính năng phụ

### 12.1 Giọng máy đọc
- Mọi chữ bấm để nghe (Text có âm đọc, nút nghe của card, câu của Quiz) có hai nguồn: **tệp âm** (tải lên) hoặc **giọng máy** (Text-to-Speech của trình duyệt; chọn giọng, tốc độ).
- "Tạo" = ghi giọng máy thành tệp lưu vào thư viện (khi có dịch vụ đọc ngoài; KHUNG cho dịch vụ ngoài).
- Panel của Layer / Task có mục "Âm thanh các câu": liệt kê mọi chữ có thể bấm để nghe, mỗi dòng có Tải lên / Tạo / ▶ / ✕.

### 12.2 Liên kết hai chiều màn thao tác ↔ Panel
- Bấm đối tượng / phần trên màn thao tác → Panel mở đúng mục, cuộn tới ô, nhấp sáng, đặt con trỏ đúng đoạn chữ.
- **Content Card, Quiz Card:** bấm vào một phần của card trên màn soạn thì **chỉ một lần bấm** đã chọn card và Panel nhảy ngay tới mục của phần đó (không cần bấm lần hai).
- Đặt con trỏ / chọn ô trong Panel → màn thao tác viền sáng đối tượng / phần tương ứng (tự chuyển Task, mở layer nếu cần).
- Liên kết dựa trên **id** đối tượng và id phần, không so khớp chữ.
- Các nút điều hướng của bài (menu Task, nút ✕, ◀ ▶) vẫn bấm được khi soạn để chuyển màn.

### 12.3 Sửa Task bằng code
- Mỗi Task có chế độ "Code" gồm hai thẻ: **Nội dung** (JSON của Task và đối tượng của nó) và **Trình bày** (CSS riêng của Task).
- Nội dung: sửa xong bấm Áp dụng → kiểm cấu trúc theo hợp đồng dữ liệu (mục 2, 6.2), kiểm tài nguyên `asset:` tồn tại; lỗi thì báo dòng / khóa sai, không áp dụng.
- Trình bày: CSS chỉ tác dụng trong khung Task, chỉ khi Task đó hiện; màu chỉ được dùng biến theme; cấm `@import`, `url()`, `position: fixed / sticky`, `!important`; vượt luật thì báo và bỏ dòng đó.
- Mọi thay đổi qua `edit` (hoàn tác được).

### 12.4 Script của Audio
- **Dữ liệu:** script thuộc tệp âm: `library["a_…"].script = { lines: [{ t0, t1, html }], words?: [{ w, t0, t1 }] }` (giây; `html` là văn bản có định dạng như Text). Dùng chung mọi nơi dùng tệp đó (nút loa của Hình / Text, Audio, layer Audio). Khóa tùy chọn, dữ liệu cũ vẫn hợp lệ nên `formatVersion` giữ 3 (làm ở 0.6.16).
- **Soạn (Panel › Audio › Script):** nhập hoặc dán tay; **Tạo script** tự sinh; sửa chữ từng dòng; ngắt / gộp dòng; định dạng như trình soạn blog đơn giản (như Note, không chèn media); xóa script (hỏi). Nội dung các dòng nằm trong **một card có viền mờ**. Nút **Tạo script** đổi thành **Xóa script** khi đã có script (bấm thì hỏi rồi xóa hết, nút trở lại Tạo script). **Bỏ** nút "Gộp dòng n với dòng dưới" (biểu tượng link) cho đỡ rối; vẫn gộp bằng Backspace ở đầu dòng.
- **Khi dạy:** nút Script mở khung (mục 10.4); tô chữ theo thời gian **tô từng từ khi có `words`, kể cả dòng có Đậm / Nghiêng / Gạch chân** (so khớp theo văn bản thuần, tô chữ giữ nguyên định dạng; dòng lệch số từ thì dùng thời gian từng từ ước lượng theo độ dài chữ trong khoảng thời gian của dòng); không có `words` thì tô cả dòng. **Script nhập tay (chưa có thời gian) chỉ để hiển thị:** khi dạy hiện nội dung bình thường, không tô gì, không chạy theo âm. Dòng đang đọc rõ hơn; dòng đã qua và chưa tới mỏng và mờ hơn (mục 10.4).
- **Tự sinh (dịch vụ chuyển giọng nói thành chữ, nhà cung cấp đám mây):**
  - App chưa có máy chủ nên người dùng nhập **địa chỉ dịch vụ và khóa API** ở "Cài đặt app"; lưu **cục bộ trong trình duyệt** (`sc.stt`), **không** nằm trong course, không xuất / nhập cùng course, không hiện lại sau khi lưu (chỉ cho thay hoặc xóa).
  - Trình duyệt gửi tệp âm trực tiếp tới dịch vụ; lần đầu có hộp xác nhận nói rõ âm thanh được gửi ra ngoài thiết bị. Chưa có khóa thì nút Tạo script hướng tới Cài đặt app; lỗi mạng / khóa sai thì báo rõ, không làm mất script đang có; hủy được khi đang xử lý.
  - Kết quả có thời gian từng dòng (và từng từ nếu dịch vụ trả). **Nhà cung cấp: OpenAI** (người dùng chọn 14/11/2026): gọi `POST /v1/audio/transcriptions` với mô hình `whisper-1`, `response_format = verbose_json`, `timestamp_granularities = [segment, word]` để có thời gian từng dòng và từng từ; địa chỉ mặc định `https://api.openai.com`, cho đổi (nhập địa chỉ khác tương thích). Tệp âm tối đa 25 MB: lớn hơn thì báo rõ, không gửi. Khóa là của người dùng (trả phí theo phút âm thanh). Người dùng xác nhận gọi OpenAI từ trình duyệt chạy được (14/11/2026).
- **Tạo âm từ script (Gen Âm, thêm 14/11/2026):** Panel Audio có mục **Tạo âm từ script**: nhập chữ (hoặc dán), chọn giọng, bấm Tạo → app gọi `POST /v1/audio/speech` của OpenAI (mô hình `tts-1`, định dạng `mp3`, chữ tối đa 4096 ký tự, vượt thì báo rõ không gửi), lưu kết quả vào thư viện như một tệp âm tải lên và gán cho đối tượng. Dùng chung khóa và hộp xác nhận gửi ra ngoài (nói rõ **chữ** được gửi). Sau khi có âm vẫn bấm **Tạo script** như bình thường để có thời gian và chạy highlight; chữ đã nhập làm script nhập tay ban đầu nếu chưa có script.

---

## 13. Tiêu chí nghiệm thu (tóm tắt)

Dev PHẢI có bộ kiểm tự động (trình duyệt thật) cho các tiêu chí dưới; mỗi chương trên là nguồn chi tiết.
1. **Dữ liệu:** tạo course trắng → thêm scene, slide, layer các loại, đối tượng mọi loại, trigger, biến → xuất JSON → nhập lại → giống hệt (so sâu).
2. **Theme:** đổi theme course → mọi đối tượng theo theme đổi giao diện; đối tượng có ô chỉnh riêng giữ ô đó; "về theme" xóa chỉnh riêng; UI app không đổi một điểm ảnh nào.
3. **Panel theo ngữ cảnh:** với mỗi dòng của bảng 8.5 và 6.5, chọn đúng thứ đó → Panel hiện đúng các mục; Esc lùi đúng một cấp; breadcrumb đúng.
4. **Thao tác:** kéo, đổi cỡ, xoay, bắt dính, chọn nhiều, nhóm / vào nhóm, sao chép / cắt / dán (kể cả sang slide khác), hoàn tác 100 bước.
5. **Xóa:** mọi loại xóa hỏi đúng quy tắc 8.8; Trash khôi phục đúng.
6. **Layer Bài học:** tạo layer, thêm 3 Task, mỗi Task có đối tượng riêng + một đối tượng chung → khi dạy chỉ đối tượng của Task đang chọn và đối tượng chung hiện; đổi 1 → 2 màn, đổi tỉ lệ, đổi bên thì nội dung các màn dàn lại đúng; Task 3 hàng ảnh + nội dung dựng bằng Block lồng, nhân đôi hàng, đổi thứ tự hàng, một đối tượng "tự do" giữ đúng vị trí; báo tràn đúng.
7. **Chấm Task:** Task có 2 Quiz Card + 1 Quiz đối tượng → điểm tổng, lượt thử đè, Hiện đáp án, Làm lại, sự kiện `complete` đúng; Task Quiz mở đúng Quiz Card liên kết và quay về đúng Task.
8. **Trình dạy:** trigger mọi sự kiện / hành động chạy đúng; `onRevisit` đúng; một âm tại một thời điểm.
9. **Kho bài:** Hoàn thành khóa sửa; Mở khóa; Bản mới tăng `rev`.
10. **Trợ năng UI:** điều khiển bằng bàn phím được mọi thao tác chính; tương phản UI đạt AA; vòng tiêu điểm luôn thấy.

---

## 14. Hướng mở rộng (không làm ở bản này)
- **Task Card:** Block mẫu có điều khiển trên Panel cho Task, cùng cách làm với Content Card; người dùng yêu cầu khi thấy Task layout + đối tượng đã ổn.
- Lệnh của menu Task; mẫu Task (bộ khởi đầu soạn nhanh) sau khi soạn tay làm được mọi việc.
- Các layer bài học chi tiết (từ vựng, ngữ pháp, đọc hiểu, viết, bài hát, thảo luận, giá trị sống…) dựng trên Layer Bài học + Task Card.
- Timeline; công cụ giáo viên khi dạy; dịch vụ đọc ngoài; máy chủ, tài khoản, chia sẻ.

---
