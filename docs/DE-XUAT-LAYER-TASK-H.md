# Đề xuất đặc tả · Layer Bài học và Task · kiến trúc H

**Trạng thái:** đã duyệt tạm (15/11/2026; chủ sản phẩm: "tạm đồng ý các đề xuất, sau này vào thực tế sẽ tinh chỉnh") và **đã đưa vào `SPEC.md` bản 1.5** (mục 6 và các mục liên quan). Tệp này giữ làm bản ghi nguồn; khi lệch thì `SPEC.md` thắng.

**Nguồn:** thảo luận phiên 15/11/2026 (mốc 7), các bản thử artifact kiến trúc H, và lần kiểm H trên bản sao của app (schema, runtime, trình soạn thật).

Ký hiệu: **(đề xuất)** = điểm do Claude đưa ra trong lúc thiết kế, chủ sản phẩm chưa nói riêng; cần xác nhận khi duyệt (tổng hợp ở Phần D).

---

## Phần A · Thay đổi so với SPEC 1.4

| SPEC 1.4 | Kiến trúc H |
|---|---|
| Task là bản ghi trong `layer.lesson.tasks`; đối tượng của Task nằm chung `layer.objects`, đánh dấu `task` | Task là **layer con** (`kind: "task"`, `parent` = id Layer Bài học); đối tượng của Task nằm trong `objects` của chính layer Task |
| Menu trái = danh sách ghi chú tùy đặt | Menu trái = **hai Task thông tin cố định**: Lesson plan (người soạn viết) và Take note (giáo viên viết) |
| Task Layout: `panes`, `ratio`, `swap` | Bỏ. Thân Task luôn là **Block gốc**; bố cục là các **mẫu bố cục** áp vào Block gốc (không lưu thành trường riêng) |
| Đối tượng chung (`task = null`) hiện ở mọi Task | Bỏ ở mốc 7 (gắn với "đối tượng form thiết kế", bàn sau) |
| Chấm `none / mark / score`, `tries` đè lượt thử, Task "hoàn thành" | Bỏ. **Task là đơn vị trình chiếu**, không đánh giá hoàn thành hay chưa (theo dõi và đánh giá bổ sung sau); chỉ còn nút Hiện đáp án và Làm lại |
| Task Quiz liên kết tới Quiz Card nằm **ngoài** layer bài học | Task Quiz là Task **chứa** Quiz Card tính điểm; điểm do chính Quiz Card hiển thị (sau phát triển thành live quiz) |
| Khi mở lại: không có | Mỗi Task có **Khi mở lại: Giữ nguyên / Đặt lại**, mặc định **Đặt lại** |
| `teacher { say, note }` của từng Task | Bỏ (thay bằng Lesson plan và Take note) |
| `startTask` | Bỏ: mở layer bài học luôn vào Task 1 (hoặc Task được trigger chỉ định) |
| Kính lúp phóng to khung | **Focus**: phủ đen quanh khung, chỉ để lại nút Task và nội dung hiện hành |
| Video xem nhanh, phóng to ảnh, Note, Script phủ cả slide (§10.4) | Trong Task: **khung nổi giới hạn trong khung bài học**, có nút ✕; layer phụ tự dựng của Task cũng hiện như khung nổi (mục 6.11) |
| Một slide có thể nhiều layer bài học | Mỗi slide **tối đa 1** layer bài học; một slide là một bài học |
| Task Card | Vẫn để sau. Mốc 7 có **mẫu Task** ghép từ Content Card / Quiz Card sẵn có |

---

## Phần B · Mục 6 mới: Layer Bài học và Task

### 6.1 Khái niệm và cấu trúc
- Cấu trúc chung: **Course › Scene › Slide › Layer › Đối tượng**. Một course có nhiều bài học; **mỗi bài học là một slide** có một **Layer Bài học**; mỗi Layer Bài học có nhiều **Task**.
- **Layer Bài học** (`kind: "lesson"`) là một **kiểu layer đặc biệt**. Ngoài nó, layer thường là layer tự do; các kiểu đặc biệt khác (Audio, Video, Ảnh, Link…) và các kiểu sẽ phát sinh sau đều khai báo qua **sổ đăng ký kiểu layer** (mục 6.2).
- **Task** là **layer con** của Layer Bài học (`kind: "task"`, `parent` = id Layer Bài học). Task là layer thật: có `objects`, soạn bằng toàn bộ thao tác nền tảng như mọi layer.
- Task chia hai loại:
  - **Task thông tin** (menu trái, cố định, dùng chung cho cả bài): **Lesson plan** và **Take note** (mục 6.12). Không phải layer.
  - **Task hoạt động** (menu phải): các layer Task, đánh số 1, 2, 3… theo thứ tự.
- Bố cục Layer Bài học khi hiện: **menu dọc trái** (Task thông tin), **menu dọc phải** (số Task hoạt động), **khung nội dung** ở giữa. Bấm Task nào thì nội dung Task đó hiện trong khung. Khung nội dung là giới hạn trình bày chung: mọi Task chỉ hiện trong khung.
- Khi dạy chỉ **một Task hiện tại một thời điểm**.

### 6.2 Sổ đăng ký kiểu layer
- Mọi kiểu layer khai báo ở **một sổ đăng ký** trong lõi; trình soạn, Panel, thanh bên và trình dạy **đọc luật từ sổ**, không viết điều kiện riêng theo từng kiểu. Thêm kiểu layer mới = thêm một mục vào sổ, không sửa phần lõi.
- Mỗi mục khai báo tối thiểu:

| Khóa | Nghĩa |
|---|---|
| `label`, `icon` | Tên và biểu tượng (thanh bên, Panel, menu Layer mới) |
| `open` | `stack` = mở thì **chồng** lên (layer phụ hiện nay); `slot` = mở thì **thay** layer con đang hiện trong layer cha |
| `parent` | Kiểu cha bắt buộc (`null` = layer cấp slide) |
| `max` | Số layer kiểu này tối đa trên một slide (`null` = không giới hạn) |
| `props` | Thuộc tính layer dùng được (`hideOthers`, `blockBelow`, `closeButton`, `pauseBase`) |
| `box` | Có khung nội dung riêng không, hay lấy khung của cha |
| `revisit` | Giá trị mặc định của "Khi mở lại": `keep` (layer thường) hoặc `reset` (Task) |
| `panel` | Các mục Panel hiện khi chọn layer kiểu này |

- Giá trị cho các kiểu hiện có:

| Kiểu | `open` | `parent` | `max` | Khung |
|---|---|---|---|---|
| `normal`, `audio`, `video`, `gallery`, `link` | `stack` | — | — | `box` riêng (như hiện nay) |
| `lesson` | `stack` | — | 1 | `box` riêng = **khung nội dung** của bài học |
| `task` | `slot` | `lesson` | — | Lấy khung của layer bài học cha; không có `props`, không có `box` riêng |

### 6.3 Dữ liệu
```jsonc
// Layer Bài học
{ "id": "ly_…", "name": "Bài học", "base": false, "kind": "lesson", "owner": null,
  "props": { "hideOthers": false, "blockBelow": true, "pauseBase": false },   // nút ✕ luôn có ở đầu khung
  "box": { "x": 300, "y": 150, "w": 1320, "h": 780 },   // khung nội dung chung của mọi Task (đơn vị logic)
  "objects": [],                                       // mốc 7 không dùng (dành cho đối tượng form thiết kế, bàn sau)
  "lesson": {
    "title": "Wild animals",                // tên bài, hiện ở đầu khung
    "label": "Unit 3 · Lesson 1",           // nhãn bài
    "plan": "<Lesson plan: nội dung có định dạng, cùng trình soạn với Note>",
    "shell": {                              // khung chung; trường vắng mặt = theo theme (token lesson.*)
      "menuColor": null,                    // màu menu, nút ✕, lệnh Task; chọn màu = chỉnh riêng (mục 7.3)
      "numbers": "round",                   // nút số Task: round | square
      "decor": "none",                      // họa tiết nền: none | dots | waves
      "focus": { "default": false, "dim": 0.8 } } } }   // Focus bật sẵn khi mở; độ phủ 0,5–0,95

// Task (layer con)
{ "id": "ly_…", "name": "Elephants", "base": false, "kind": "task",
  "parent": "ly_<id Layer Bài học>",         // bắt buộc với kind = task
  "media": { "onRevisit": "reset" },        // khi mở lại Task: reset (mặc định của Task) | keep
  "objects": [ /* Block gốc và con của nó, mục 6.5 */ ],
  "task": {
    "showAnswer": true,                      // bật nút Hiện đáp án ở menu Task (mục 6.9)
    "look": { "bg": null, "border": null },  // chỉnh riêng nền / viền khung khi Task này hiện; null = theo theme
    "hidden": false } }                      // ẩn khỏi menu khi dạy
```
- **Thứ tự Task** = thứ tự các layer Task trong `slide.layers` (chỉ tính layer có cùng `parent`). Menu phải tự sinh theo thứ tự này; không lưu danh sách riêng.
- `media.onRevisit` của Task mặc định **`reset`** (layer thường mặc định `keep`): giá trị mặc định do sổ đăng ký khai báo cho từng kiểu. Layer bài học **không có** `onRevisit` riêng: mỗi Task tự quyết.
- Layer phụ dùng **trong** một Task (gợi ý, từ mới, bài mẫu…) là layer thường có `owner` = id đối tượng nằm trong Task đó (layer sở hữu, mục 2.3.3); không có `box` riêng, khi dạy hiện như **khung nổi** trong khung bài học (mục 6.11). Không có layer con cấp 2.

### 6.4 Bất biến dữ liệu
App PHẢI kiểm các luật dưới khi nhập tệp (báo lỗi rõ, không mở course hỏng) và sau mỗi lần sửa ở chế độ phát triển:
1. Layer `kind = "task"` có `parent`; `parent` trỏ tới layer `kind = "lesson"` **cùng slide**.
2. Chỉ layer `task` có `parent`; không có cấp 2 (cha của Task không phải Task).
3. Mỗi slide tối đa **1** layer bài học.
4. `owner` (nếu có) trỏ tới đối tượng có thật trong cùng slide.
5. Layer Task không có `box`, không có `props`.
6. Layer Task có đúng một **Block gốc** (đối tượng `parent = null` đầu tiên, loại Block).
- Mọi thao tác đổi id (nhân đôi slide, nhân đôi scene, nhân bản course, nhập mẫu, nhập Task) PHẢI đổi lại cả `parent`, `owner` và trigger trỏ tới.

### 6.5 Thân Task: Block gốc
- Mỗi Task có một **Block gốc**: Block cấp ngoài cùng, **khóa vị trí**, phủ đúng khung nội dung (`box` của layer bài học). Mọi đối tượng của Task là con (trực tiếp hoặc lồng) của Block gốc.
- Đổi khung nội dung của layer bài học: Block gốc của **mọi Task con** đổi theo, trong **một bước hoàn tác**.
- Trong Block gốc người soạn tự lồng Block (hàng, cột, lưới) và thả đối tượng; đối tượng cần đặt tùy ý thì bật **"Tự do trong Block"** (mục 2.9): đặt bằng `x, y` trong Block, chồng lên được, kéo thả trên màn thao tác.
- Đối tượng dùng được: mọi đối tượng nền tảng (Text, Hình, Âm, Video, Nút, Icon…), Content Card, Quiz Card, Quiz đối tượng.
- **Mẫu bố cục** áp vào Block gốc (nút có hình ở Panel Task): 1 màn; 2 màn 30/70, 40/60, 50/50, 60/40, 70/30 (kèm "⇄ Đổi bên"); 3 hàng; lưới 2×2. Áp mẫu chỉ xếp lại đối tượng **trong luồng**; đối tượng tự do giữ chỗ. Đổi sang mẫu làm đổi cây Block thì hỏi trước (nói rõ không mất đối tượng). Không lưu "số màn" thành trường dữ liệu.
- **Báo tràn** như mục 2.9; khi dạy phần tràn khỏi khung bị cắt.
- Task tự do mới tạo có sẵn Block gốc kèm một Text tiêu đề "Task mới".

### 6.6 Mẫu Task
- Mẫu Task = cây Block gốc dựng sẵn để thêm Task nhanh. Thêm Task từ mẫu, hoặc **áp mẫu** vào Task đang có (thay toàn bộ nội dung; luôn hỏi, liệt kê số đối tượng và layer phụ sẽ mất; tên, chấm, kiểu của Task giữ nguyên).
- **Mẫu hệ thống ở mốc 7** chỉ ghép từ đối tượng và card **đã có**, không thêm dạng card mới:

| Mẫu | Nội dung Block gốc |
|---|---|
| Tự do | Text tiêu đề |
| Reading | Content Card (ảnh, tiêu đề, đoạn văn) + Quiz Card dạng Chọn |
| Listening | Audio có script + Quiz Card dạng Chọn |
| True / False | Quiz Card dạng Đúng / Sai |
| Điền chỗ trống | Quiz Card dạng Điền |
| Nối cặp | Quiz Card dạng Ghép |
| Quiz tính điểm | Quiz Card bật phần Điểm và lượt thử (Task Quiz, mục 6.13) |

- **Lưu Task làm mẫu** ("Mẫu của tôi", `Template.kind = "task"`, `objects` = cây Block gốc): dùng lại ở "+ Task từ mẫu" và "Áp mẫu".
- **Task Card** (card chức năng riêng cho Task: Reading, Listening… có Panel theo phần) để sau, khi kiến trúc Task đã ổn (mục 14).

### 6.7 Soạn
**Thanh bên (Layer / Đối tượng):**
- Layer bài học hiện **cây**: Layer bài học › Lesson plan, Take note › Task 1, 2, 3… (mỗi dòng: số · tên · loại theo nội dung) › Block › đối tượng; layer phụ của Task hiện dưới Task đó.
- Kéo thả đổi thứ tự Task **chỉ trong cùng layer bài học**; menu số tự cập nhật.
- "+ Task" (thêm cuối danh sách, chọn mẫu). "Layer mới ▾" có Bài học (mờ khi slide đã có) và không có Task (Task chỉ tạo trong layer bài học).

**Màn thao tác:**
- Chọn Task (dòng ở cây, hoặc bấm nút số trên menu phải ở màn thao tác) → màn thao tác hiện khung bài học với Task đó; đối tượng chèn mới vào Block đang chọn của Task (hoặc Block gốc).
- Bấm menu, tiêu đề, nền của khung → chọn layer bài học (Panel khung chung).
- Cấp chọn: **Layer bài học › Task › Block (các cấp) › Đối tượng › Phần (của card)**; breadcrumb; Esc lùi một cấp.

**Thao tác Task:** thêm (từ mẫu), đổi tên tại chỗ, nhân đôi, kéo đổi thứ tự, ẩn khỏi menu, áp mẫu, lưu làm mẫu, xóa.
- **Nhân đôi Task:** bản sao đặt **ngay sau** bản gốc; chép kèm layer phụ của Task và trigger có nguồn trong Task (id mới, trỏ lại đúng bản sao).
- **Xóa Task:** luôn hỏi, liệt kê số đối tượng, layer phụ, trigger trỏ tới sẽ mất; hoàn tác một bước.
- **Xóa layer bài học:** luôn hỏi, liệt kê số Task, layer phụ, trigger sẽ mất; xóa tất cả trong một bước hoàn tác (không để Task mồ côi).
- **Nhân đôi layer bài học** trong cùng slide: không cho (mỗi slide một bài học); thông báo dùng "Nhân đôi slide".
- **Chuyển đối tượng sang Task khác** (lệnh "Chuyển sang Task…" hoặc kéo trong cây): đối tượng vào Block cuối của Task đích (đối tượng tự do vào Block gốc); trigger giữ nguyên (cùng slide).

**Giữ ngữ cảnh khi đổi Task (khi soạn):** đang chọn đối tượng mà sang Task khác thì Panel chọn đối tượng **cùng loại, cùng tên** ở Task mới; đang chọn một phần của card thì giữ phần đó; giữ mục Panel đang mở và vị trí cuộn. Không có đối tượng tương ứng thì chọn cả Task và báo ngắn.

### 6.8 Panel theo cấp
| Cấp | Panel hiện |
|---|---|
| Layer bài học | Bài (tên, nhãn); Task (danh sách, + Task từ mẫu); Task thông tin (mở Lesson plan, Take note); **Khung chung** (màu menu, nút số tròn / vuông, họa tiết nền, Focus bật sẵn, độ phủ Focus); Khung nội dung (`box`); Thuộc tính (ẩn layer khác, chặn bấm, tạm dừng nền); Thao tác (xóa) |
| Lesson plan | Trình soạn có định dạng như Note (H1–H3, đoạn, danh sách, đậm / nghiêng / gạch chân, màu chữ, nền chữ, chèn ảnh / video / audio) |
| Take note | Cùng trình soạn; dòng trạng thái lưu, ghi rõ đây là ghi chú của riêng tài khoản này, không nằm trong tệp course |
| Task | Tên; Thêm đối tượng (các nút chèn, thêm card, tùy chọn chèn dạng tự do); Bố cục Block gốc (mẫu bố cục, đổi bên, khoảng, lề); Đối tượng (danh sách); Mẫu Task (áp mẫu, lưu làm mẫu); Layer phụ của Task (+ layer phụ kèm nút mở); Tương tác (trigger trong Task); Đáp án (nút Hiện đáp án, mục 6.9); Khi mở lại (Giữ nguyên / Đặt lại, mặc định Đặt lại); Kiểu (nền, viền khung; "về theme"); Thao tác (nhân đôi, ẩn / hiện, xóa) |
| Block gốc | Ghi chú "khóa, phủ khung"; nút về Panel Task |
| Đối tượng / Block / card / Phần trong Task | Như nền tảng (mục 8.5), breadcrumb có cấp Task |

- Không hiện ở Task: ẩn layer khác, chặn bấm, nút ✕, tạm dừng nền, khung nội dung (đọc từ sổ đăng ký).

### 6.9 Đáp án, không đánh giá Task
- **Task là đơn vị trình chiếu bài giảng.** Task **không** có trạng thái hoàn thành, không có điểm tổng hợp, không có dấu ✓ trên menu, không có dòng "Hoàn thành x/y Task", không phát sự kiện `complete` với nguồn là Task. Tính năng theo dõi và đánh giá Task sẽ bổ sung sau (mục 14).
- Quiz Card và Quiz đối tượng nằm trong Task **tự phản hồi** theo cài đặt của chính nó; quiz thường trong Task hoạt động chỉ hiện **đúng / sai**, không tính điểm (để giáo viên giảng cho sinh động). Quiz Card bật phần Điểm và lượt thử (Task Quiz, mục 6.13) tự hiện điểm của nó trong card; Task không tổng hợp.
- `task.showAnswer`: bật nút "Hiện đáp án" ở menu Task, hiện đáp án của mọi quiz trong Task (không áp cho Quiz Card đang ở chế độ bài kiểm tra).
- Không có lượt thử ở cấp Task: lượt thử theo từng quiz.
- Sự kiện `complete` của quiz / card (nguồn là quiz / card) vẫn dùng như nền tảng (mục 2.6).

### 6.10 Menu Task
- Thanh dưới khung nội dung, gắn với Task đang hiện: tên Task và các lệnh nhanh (không hiện trạng thái hoàn thành hay điểm).
- Mốc 7 có hai lệnh: **Hiện đáp án** (khi `showAnswer` bật) và **Làm lại** (đặt lại mọi quiz trong Task).
- Dev PHẢI dựng menu Task như danh sách lệnh đăng ký được (thêm lệnh mới không sửa phần lõi).

### 6.11 Khi dạy
**Mở layer bài học** (trigger "hiện layer" tới layer bài học): vào **Task 1** (Task không ẩn đầu tiên); chưa có Task thì hiện màn rỗng. Mỗi Task áp "Khi mở lại" của chính nó (bên dưới).

**Mở Task** (bấm nút số; trigger "hiện layer" hoặc "mở Task" có đích là layer Task):
- Luật `slot`: Task mới **thay** Task đang hiện trong khung, không chồng lên.
- Layer bài học chưa mở thì mở trước rồi vào Task đó (nút "Làm ngay Task 3" trên layer nền chạy được).
- Phát `leaveTask` (nguồn = Task cũ) rồi `enterTask` (nguồn = Task mới).
- **Khi mở lại Task** (rời Task rồi quay lại, hoặc đóng rồi mở lại layer bài học), theo `media.onRevisit` của Task:
  - `reset` (mặc định): mọi thứ trong Task về trạng thái đầu (câu đã trả lời, hình đang hiện, ô điền…).
  - `keep`: giữ nguyên như lần trước.
  Lệnh Làm lại ở menu Task đặt lại Task đang hiện bất kể cài đặt này.
- "Ẩn layer" / "đảo hiện ẩn" có đích là Task: không làm gì (Task chỉ đổi, không ẩn).

**Khung nổi trong Task.** Mọi nội dung phụ mở từ đối tượng trong Task đều hiện dưới dạng **khung nổi**, không tạo layer để hiển thị:
- **Gồm:** xem nhanh Video, phóng to ảnh, Icon Note (khung nhỏ cạnh nút rồi khung Note), Script của audio, và **layer phụ tự dựng** của Task (hộp gợi ý, từ mới, bài mẫu… do người soạn tự đặt đối tượng vào; dữ liệu vẫn là layer sở hữu, mục 6.3).
- **Giới hạn trong khung bài học:** khung nổi và nền tối của nó chỉ phủ **khung nội dung** của layer bài học; menu trái, menu phải, tên bài và nút ✕ của bài học **vẫn sáng và bấm được**. Cỡ khung tính theo khung nội dung (ví dụ tối đa 80 % chiều rộng và cao của khung, đúng tỉ lệ của nội dung). Nền tối dùng token `overlay` như §10.4.
- **Nút ✕ bắt buộc** ở mọi khung nổi; bấm nền tối hoặc Esc cũng đóng. Esc lùi từng tầng: toàn màn hình → khung nổi (trong khung bài học) → Focus; không đóng layer bài học.
- **Nút toàn màn hình** của khung nổi (Video, Note, Script, ảnh phóng to) là phóng ra **toàn bộ màn hình**, như §10.4 (nền đen đặc, phủ cả menu hai bên và nút ✕ của bài học). Ở chế độ này không đổi Task được; bấm ✕ hoặc Esc thì thu về khung nổi trong khung bài học (✕ lần nữa mới đóng). Đóng khung nổi từ toàn màn hình thì về đúng Task đang đứng.
- **Khung nổi thuộc về Task mở ra nó.** Đổi sang Task khác (bấm menu hai bên, phím, trigger) thì khung nổi **tự đóng** (Video dừng). Khung nổi **không bao giờ tự mở lại**: quay về Task cũ thì không còn khung nổi nào, dù Task đó đặt "Giữ nguyên" hay "Đặt lại".
- **Khi quay về Task cũ**, nội dung Task theo "Khi mở lại" (mục trên): **Đặt lại** (mặc định) thì Task về trạng thái đầu, kể cả đối tượng trong layer phụ tự dựng của Task; **Giữ nguyên** thì giữ trạng thái nội dung Task và của layer phụ (câu đã trả lời, hình đang hiện, ô điền…) nhưng khung nổi vẫn đóng, giáo viên bấm nút để mở lại.
- **✕ của bài học** đóng luôn khung nổi đang mở và layer bài học.
- Khung nổi đang mở không chặn menu hai bên; chặn bấm xuống **nội dung Task** bên dưới.
- Phạm vi của luật: chỉ áp cho khung nổi mở từ đối tượng **nằm trong layer Task**. Khung nổi của layer / slide thường giữ nguyên §10.4 (giữa slide, phủ cả slide).
- Người soạn chỉ tạo layer phụ khi cần **nội dung tự dựng**. Video, ảnh, Note, Script dùng đối tượng và hành động có sẵn, không cần layer.

**Menu và nút:**
- Menu trái: Lesson plan, Take note; bấm thì nội dung hiện trong khung (như một Task); bấm lại hoặc bấm số Task để rời.
- Menu phải: một nút số cho mỗi Task không ẩn (chỉ số, không icon); Task đang hiện được tô (không có dấu hoàn thành).
- **✕** (đầu khung): đóng layer bài học, về layer nền; phát `leaveTask`; layer phụ của bài học đóng theo.
- **Focus** (nút ở góc khung): mặc định tắt (hoặc bật sẵn theo Khung chung). Bật thì phủ đen (độ phủ mặc định 80 %, chỉnh được) lên mọi thứ trừ **nút số Task** và **nội dung hiện hành**; bấm vùng phủ hoặc Esc thì tắt.
- Chuyển Task **chủ yếu bằng bấm** các menu dọc hai bên (nút số ở menu phải, Lesson plan / Take note ở menu trái). Phím **Alt + ↑ / ↓** (Task trước / sau) chỉ là **lựa chọn thêm**.
- Đóng quay về nơi mở theo mục 2.3.

### 6.12 Task thông tin: Lesson plan và Take note
- **Lesson plan:** một mục cố định của layer bài học, **người soạn viết** (mục tiêu, tiến trình…), lưu trong `lesson.plan`; khi dạy chỉ đọc.
- **Take note:** ghi chú riêng của **từng giáo viên**; thuộc **nội dung của tài khoản** người dùng: mỗi giáo viên tự ghi nội dung của mình, giáo viên khác mở cùng bài không thấy. Viết **lúc nào cũng được** (phần lớn khi chuẩn bị bài): ở Panel khi soạn và ngay trong khung khi dạy.
  - Lưu ở **kho riêng theo tài khoản** (kho `notes`), khóa = id tài khoản + id course + id layer bài học. **Không nằm trong tệp course**, không vào tệp xuất; course chia sẻ cho giáo viên khác thì mỗi người có Take note riêng.
  - Khi app chưa có tài khoản: dùng một người dùng cục bộ duy nhất, lưu IndexedDB trên máy. Lớp lưu Take note là giao diện thay được để chuyển sang lưu theo tài khoản trên máy chủ mà không sửa phần còn lại.
  - Nhân bản course tạo id bài học mới nên Take note không đi theo bản sao.
  - Báo trạng thái lưu; trình duyệt chặn lưu thì báo rõ ghi chú sẽ mất khi tải lại.

### 6.13 Task Quiz
- Task Quiz là hoạt động quiz **có tính điểm** (sau phát triển thành live quiz tương tác trực tiếp với học sinh online).
- Là Task tạo từ mẫu "Quiz tính điểm": Block gốc chứa Quiz Card bật phần **Điểm và lượt thử** (chế độ bài kiểm tra: mỗi câu một lượt, bảng điểm cuối bài, xem lại). Task Quiz không phải một loại Task riêng trong dữ liệu; chỉ là cách gọi Task có Quiz Card tính điểm.
- Nằm trên menu phải như mọi Task (chỉ số). Điểm hiện trong Quiz Card; Task không tổng hợp điểm.
- Quiz thường trong Task hoạt động chỉ hiện đúng / sai (mục 6.9).

---

## Phần C · Sửa các mục khác của SPEC

**0.4 Thuật ngữ**
- Layer Bài học: "Kiểu layer đặc biệt có menu Task thông tin (trái), menu Task hoạt động (phải) và khung nội dung (mục 6)."
- Task: "Layer con của Layer Bài học; thân là Block gốc phủ khung nội dung (mục 6)."
- Thêm "Sổ đăng ký kiểu layer: nơi khai báo luật của từng kiểu layer (mục 6.2)."

**2.1 Course**
- `formatVersion: 4`. Ghi chú nâng 3 → 4: thêm kiểu layer `task`, khóa `parent`, khối `task` của layer; `lesson` đổi cấu trúc (mục 6.3).
- Hàm chuyển 3 → 4 (dữ liệu bản 3):
  - Mỗi `lesson.tasks[i]` → một layer `task` đặt ngay sau layer bài học theo thứ tự; đối tượng có `task` = id đó chuyển sang layer mới (bỏ khóa `task`); `name`, `hidden`, `look` giữ; `grade.showAnswer` → `task.showAnswer`; `media.onRevisit` = `reset`; bỏ `grade.mode`, `tries`, `layout`, `startTask`, `menu`.
  - `lesson.notes` → `lesson.plan`: ghép nội dung các ghi chú, mỗi ghi chú một tiêu đề theo tên; `teacher.say / note` của Task ghép vào cuối plan dưới tiêu đề "Task n · tên".
  - Task Quiz bản 3 (liên kết Quiz Card ngoài) → Task thường có một Nút mở layer chứa Quiz Card đó (trigger "hiện layer").
  - Đối tượng chung (`task = null`) của layer bài học giữ nguyên trong `objects` của layer bài học (mốc 7 không vẽ, không cho thêm).
- `templates[].kind`: `block | contentCard | quizCard | task` (task = cây Block gốc của Task).

**2.3 Layer**
- `kind`: thêm `task`; thêm khóa `parent` (chỉ layer `task`), khối `task` (chỉ layer `task`); `lesson` theo mục 6.3.
- Luật của từng kiểu đọc từ sổ đăng ký (mục 6.2).

**2.3.1 Loại layer:** thêm dòng `task` — "Task: layer con của Layer Bài học; xem mục 6"; dòng `lesson` ghi "tối đa 1 / slide".

**2.3.2 Khung nội dung:** thêm "Layer Bài học: `box` là khung nội dung chung; Task lấy khung của layer cha và bị cắt theo khung đó khi dạy. Đổi `box` của layer bài học thì Block gốc của mọi Task đổi theo."

**2.4 Đối tượng:** bỏ khóa `task` của đối tượng.

**5.1 Quiz Card:** bỏ "và cho Task chứa nó (mục 6.6)" ở dòng phát `correct`, `wrong`, `complete`.

**2.6 Trigger**
- "vào Task", "rời Task": `source` = id layer Task; trống = Task bất kỳ.
- "hoàn thành" chỉ có nguồn là quiz / card (không có nguồn là Task).
- "mở Task": `target` = id layer Task (cùng nghĩa với "hiện layer" tới Task).

**7.2 Token:** `lesson.*` gồm màu và chữ của menu, nút đang chọn, nền / bo / đệm của khung (đang có), thêm độ phủ Focus mặc định (`lesson.focusDim`) và họa tiết nền mặc định.

**8.2 Thanh bên:** thay dòng "Layer bài học hiện cây Task (mục 6.4)" bằng "Layer bài học hiện cây theo mục 6.7; Task kéo đổi thứ tự trong cùng bài học."

**8.3 Thanh công cụ:** "Layer mới ▾ (Thường, Audio, Video, Ảnh, Link, Bài học)"; Bài học mờ khi slide đã có.

**8.5 Panel:** dòng "Layer Bài học" và "Task / Layer Bài học" trỏ tới mục 6.8.

**8.6 Phím tắt:** thêm Alt + ↑ / ↓ đổi Task (khi soạn và khi dạy), là lựa chọn thêm; cách chính là bấm menu hai bên.

**8.8 Xóa và Trash:** "Xóa Task và xóa layer bài học luôn hỏi, liệt kê hậu quả (mục 6.7); hoàn tác được. Task chưa vào Trash (để sau)."

**10.1:** thay "ghi chú (menu trái) và lời giáo viên của Task luôn bấm xem được" bằng "Lesson plan và Take note luôn bấm xem được khi dạy."

**10.2:** thêm "Layer bài học và Task chạy theo mục 6.11."

**10.4 Khung nổi:** thêm "Khung nổi mở từ đối tượng trong Task giới hạn trong khung nội dung của layer bài học, có nút ✕, đóng khi đổi Task (mục 6.11); nơi khác giữ nguyên."

**11.1 Lưu trữ:** thêm kho `notes` cho Take note, theo tài khoản (mục 6.12), không thuộc dữ liệu course.

**11.2 Nhập / xuất · Task:** "xuất một Task (layer Task kèm đối tượng, layer phụ của Task, trigger trong Task và tài nguyên dùng tới); nhập vào layer bài học bất kỳ (cuối danh sách, đổi id)."

**11.4 Mẫu của tôi:** Task lưu làm mẫu theo mục 6.6.

**12.2 Liên kết hai chiều:** giữ "tự chuyển Task, mở layer nếu cần".

**12.3 Sửa Task bằng code:** "JSON của layer Task và đối tượng của nó"; kiểm theo mục 6.3–6.4.

**13 Tiêu chí nghiệm thu (thay mục 6, 7):**
- 6. **Layer Bài học:** course 2 bài học (2 slide), mỗi bài 3 Task trở lên; khi dạy chỉ Task đang chọn hiện trong khung; trigger từ layer nền mở thẳng Task 3 khi bài học đang đóng; đổi Task không chồng; ✕ về layer nền; Focus bật / tắt; Task có Block lồng và một đối tượng tự do giữ đúng vị trí; đổi khung nội dung thì mọi Task theo; nhân đôi / xóa Task và xóa layer bài học hỏi đúng, không để Task mồ côi, hoàn tác một bước; nhân đôi slide giữ đúng `parent`.
- 6b. **Khung nổi trong Task:** Task có nút Video, ảnh phóng to, Icon Note, audio có Script và một nút mở layer phụ tự dựng → mỗi thứ hiện đúng **trong khung bài học**, menu hai bên vẫn bấm được, có ✕; bấm số Task khác thì khung nổi đóng và Video dừng; quay về Task cũ không có khung nổi nào (cả hai chế độ Đặt lại và Giữ nguyên); Task `reset` quay về thì layer phụ cũng về trạng thái đầu; nút toàn màn hình phóng ra cả màn hình, ✕ thu về khung nổi; ✕ của bài học đóng tất cả; Esc lùi từng tầng; ngoài Task (slide thường) khung nổi vẫn giữa slide như cũ.
- 7. **Đáp án, mở lại, Take note:** Task có Quiz Card + Quiz đối tượng → quiz thường chỉ đúng / sai; Hiện đáp án, Làm lại đúng; Quiz Card tính điểm hiện điểm trong card; Task `reset` đặt lại khi quay về, Task `keep` giữ nguyên; không có ✓ hay "Hoàn thành x/y"; `enterTask` / `leaveTask` đúng nguồn; Take note của hai tài khoản khác nhau không lẫn.

**14 Hướng mở rộng:** giữ Task Card; thêm "đối tượng form thiết kế của layer bài học", "theo dõi và đánh giá Task (hoàn thành, điểm tổng hợp, biến tổng hợp cho trigger)", "live quiz cho Task Quiz", "Trash cho Task", "Take note lưu theo tài khoản trên máy chủ".

---

## Phần D · Điểm cần xác nhận khi duyệt

**Đã chốt** (phiên 15/11/2026): mọi nội dung phụ mở từ Task (video, phóng to ảnh, Note, Script, layer phụ tự dựng) là **khung nổi giới hạn trong khung bài học, có nút ✕**; kiến trúc H; Task là layer con; 2 Task thông tin cố định; Take note thuộc nội dung tài khoản, ngoài tệp course; Focus mặc định tắt, phủ ~80 %; ✕ về layer nền; quiz thường chỉ đúng / sai; Task Quiz là Task chứa Quiz Card tính điểm; bỏ `teacher`, `panes / ratio / swap`, `tries`; tạm gạt đối tượng form thiết kế; `formatVersion` 4; mỗi slide 1 bài học (nhân đôi bài học = nhân đôi slide); mốc 7 chỉ Task tự do + mẫu ghép từ card sẵn có; khung lưu ở `lesson.box`, màu theo token; Task tự do mở với Block gốc + Text tiêu đề; đổi Task thì đóng layer phụ của Task cũ; chuyển Task chủ yếu bằng bấm menu, Alt + ↑ / ↓ chỉ là lựa chọn thêm; Task có "Khi mở lại" Giữ nguyên / Đặt lại, mặc định Đặt lại; **Task là đơn vị trình chiếu, không đánh giá hoàn thành** (theo dõi và đánh giá làm sau).

**Đã xác nhận thêm** (15/11/2026): khung nổi không tự mở lại khi quay về Task, kể cả "Giữ nguyên" (chỉ giữ trạng thái nội dung); nút toàn màn hình của khung nổi phóng ra **toàn bộ màn hình** (không chỉ khung bài học); khung nổi đang mở không chặn menu hai bên (bấm số Task thì đóng khung nổi); câu 5: course bản 3 cũ có đối tượng chung thì giữ trong layer bài học, mốc 7 không vẽ.

**Suy ra từ câu trả lời, chưa được xác nhận rõ:**
1. "Khi mở lại" là thuộc tính của **từng Task**; layer bài học không có cài đặt riêng. Mở lại layer bài học thì luôn vào Task 1 (mỗi Task tự áp đặt lại / giữ nguyên của nó).
2. Vì Task không đánh giá hoàn thành nên bỏ cả `grade.mode`: chỉ còn `showAnswer`. Task Quiz không còn là loại Task riêng; điểm do Quiz Card hiển thị, Task không tổng hợp.
3. Menu số Task không có dấu ✓, đầu khung không có "Hoàn thành x/y Task".
4. Ngoài Task, khung nổi giữ nguyên như §10.4 (giữa slide, phủ cả slide).

## Phần E · Ngoài phạm vi mốc 7
Task Card (card chức năng Reading, Listening… có Panel theo phần); đối tượng form thiết kế của layer bài học; live quiz; Trash cho Task; Take note theo tài khoản; tô từ vựng bấm xem nghĩa trong đoạn đọc (thêm làm phần của Content Card ở mốc sau); xuất / nhập Task, sửa Task bằng code (mốc 8 như kế hoạch).
