# Content Card và Quiz Card · chi tiết

Bổ sung cho `SPEC.md` mục 4 và 5. Tên khóa dữ liệu khớp `schema/course.schema.json`.

## 1. Nguyên tắc chung của mọi card

- Card là **một đối tượng** (`type: "contentCard"` hoặc `"quizCard"`), luôn là một khối; không tách thành đối tượng rời.
- Card gồm các **phần** (part). Mỗi phần có khóa, nhãn, độ ưu tiên (`pri`, số nhỏ = quan trọng, 0 = không bao giờ bị ẩn). Phần có thể **bật / tắt** trên Panel.
- Mỗi dạng có nhiều **mẫu** (preset): một mẫu = tổ hợp phần đang bật + chữ mẫu + giá trị riêng của dạng. **Đổi mẫu trong cùng dạng không làm mất nội dung đã nhập** (phần nào mẫu mới không dùng thì giữ dữ liệu, chỉ ẩn).
- **Co đều:** card được vẽ ở "cỡ thiết kế" rồi phóng theo hệ số `scale` (0,5–4) cùng với chữ, khoảng, bo. Kéo góc = đổi `scale`; kéo cạnh = đổi tỉ lệ khung, qua điểm gãy `breakpoint` thì bố cục đổi (dọc ↔ ngang).
- **Bố cục** (`layout`): `column` (ảnh trên, chữ dưới), `row` (ảnh trái, chữ phải), `cover` (chữ phủ trên ảnh). Mỗi dạng khai báo bố cục nào dùng được.
- **Tràn:** khi không đủ chỗ, ẩn dần phần có `pri` lớn nhất trước; không bao giờ cắt chữ giữa chừng; hiện dấu cảnh báo khi soạn nếu phải ẩn phần đang bật.
- **Chữ nhỏ nhất** khi chiếu: card và Quiz Card cảnh báo khi hệ số co (`scale`) **dưới 1,0** (chữ gốc dưới 16 px ở khung 1080); Text thường vẫn cảnh báo dưới 24 px ở khung 1080.
- **Hình thức** (màu, chữ, bo, viền, bóng, đệm, khoảng) lấy hoàn toàn từ token theme (`card.*`, `quiz.*`); chỉnh riêng được từng giá trị, có "về theme". Các khóa `look` thêm: `noFill` (card trong suốt, bỏ viền và bóng; chọn bằng ô "Không nền" của bảng màu Nền), `bgImg` (ảnh nền), `lineH` (giãn dòng), `mediaPct` (khung ảnh %, card ảnh), `nodeScale`, `stageScale` (sơ đồ), `imgCrop` (khung cắt ảnh). Màu chữ (`ink`) và màu nhấn (`accent`) chưa chỉnh riêng là **Auto** (SPEC §7.3). Chữ hiển thị của card và Quiz Card có định dạng trong dòng như Text (chấm điểm và giọng máy đọc bỏ định dạng).
- **Sửa tại chỗ:** bấm đúp phần chữ để sửa; lần bấm đầu chọn cả card, bấm tiếp vào một phần của card đang chọn → Panel của phần đó (Panel chỉ của phần, không kèm các mục của cả card). Panel card chia cấp Card › Phần, Quiz Card › Câu › Đáp án: `SPEC.md` §8.5.1. Chữ hiển thị của card và Quiz Card có định dạng trong dòng như Text (B / I / U, cỡ, màu; cùng thẻ trong chuỗi, không đổi dữ liệu); chấm điểm và giọng máy đọc bỏ định dạng trước khi so / đọc; ô "đáp án chấp nhận" là chữ thường.
- Phần ảnh: tải lên / thư viện / ảnh mẫu (vẽ theo màu theme); khung cắt kéo được, phóng 100–250 %.
- **Hiệu ứng vào:** mỗi phần hiện so le (trễ 90 ms giữa các phần) khi đối tượng có hiệu ứng vào.
- Card có đủ thuộc tính đối tượng chung (vị trí, kích thước, xoay, ẩn lúc đầu, khóa, âm khi bấm, hiệu ứng, trigger).

### 1.1 Dữ liệu dùng chung

```jsonc
// phần của card
{ "key": "title", "label": "Tiêu đề", "kind": "text", "pri": 0 }
// kind: text | img | badge | chip | list | button | audio | progress | person | video
```
Giá trị nội dung nằm ở `card.text` (chữ theo khóa phần), `card.media` (ảnh / video theo khóa phần), `card.parts` (khóa → bật / tắt).

## 2. Content Card

```jsonc
"card": {
  "form": "media|info|compare|flash|diagram",
  "preset": "media-vertical",
  "layout": "column|row|cover",
  "scale": 1.5,
  "ratio": "16:9",                       // tỉ lệ ảnh của card
  "parts": { "img": true, "title": true, "sub": true },   // bật / tắt theo khóa phần
  "text": { "title": "Tiêu đề", "sub": "Mô tả ngắn" },
  "media": { "img": "asset:a_1" },
  "look": { /* chỉnh riêng so với theme, có thể rỗng */ },
  "flash": null,                         // chỉ dạng flash
  "diagram": null,                       // chỉ dạng diagram
  "compare": null                        // chỉ dạng compare
}
```

### 2.1 Card ảnh (`media`)
Ảnh lớn kèm chữ. Bố cục: column, row, cover.

| Phần | Khóa | Loại | `pri` | Mặc định |
|---|---|---|---|---|
| Ảnh | `img` | img | 4 | bật |
| Nhãn góc | `corner` | chip | — | tắt |
| Nút phát video | `play` | button | — | tắt |
| Thời lượng | `dur` | chip | — | tắt |
| Nhãn | `chip` | chip | 6 | bật |
| Tiêu đề | `title` | text | 0 | bật |
| Nút nghe | `aud` | audio | 5 | tắt |
| Dòng phụ | `meta` | text | 8 | tắt |
| Mô tả | `sub` | text | 8 | bật |
| Ví dụ | `ex` | text | 7 | tắt |
| Thẻ | `tags` | list | 7 | tắt |
| Tiến độ | `prog` | progress | 5 | tắt |
| Người | `who` | person | 7 | tắt |

Mẫu khởi đầu: Ảnh trên (column), Ảnh trái (row), Ảnh phủ chữ (cover), Video (có `play`, `dur`), Từ vựng (ảnh + tiêu đề + nút nghe + ví dụ).
Điều khiển Panel riêng: bố cục, tỉ lệ ảnh (16:9, 4:3, 1:1, 3:4), khung ảnh.

### 2.2 Card thông tin (`info`)
Biểu tượng / con số / danh sách kèm chữ.

| Phần | Khóa | Loại | `pri` | Mặc định |
|---|---|---|---|---|
| Biểu tượng | `badge` | badge | 6 | bật |
| Ngày | `date` | chip | 7 | tắt |
| Nhãn | `chip` | chip | 6 | tắt |
| Con số | `num` | text | 6 | tắt |
| Tiêu đề | `title` | text | 1 | bật |
| Mô tả | `sub` | text | 8 | bật |
| Danh sách | `list` | list | 3 | tắt |
| Nút | `btn` | button | 2 | tắt |

Mẫu khởi đầu: Biểu tượng + chữ, Con số nổi bật, Danh sách đánh dấu, Thông báo có nút.
Điều khiển Panel riêng: chọn biểu tượng (bộ icon), kiểu đánh dấu danh sách (chấm, số, tích).

### 2.3 So sánh (`compare`)
Hai đến bốn cột đối chiếu.
```jsonc
"compare": { "cols": [ { "title": "Dog", "img": "asset:a_2", "items": ["barks", "has a tail"] },
                       { "title": "Cat", "img": "asset:a_3", "items": ["meows", "has a tail"] } ],
             "mark": "dot|tick|none", "headerStyle": "filled|plain" }
```
Điều khiển Panel: số cột (2–4), thêm / xóa / kéo đổi thứ tự cột, kiểu đánh dấu, có ảnh đầu cột hay không.

### 2.4 Flashcard (`flash`)
Hai mặt; bấm để lật (khi dạy và khi xem thử).
```jsonc
"flash": { "front": { "text": "cat", "img": "asset:a_3", "audio": null },
           "back":  { "text": "con mèo", "img": null, "audio": null },
           "flip": "horizontal|vertical|fade", "side": "front" }   // side = mặt đang soạn
```
Điều khiển Panel: mặt đang soạn (Trước / Sau), kiểu lật, mỗi mặt có chữ / ảnh / âm / video. Dạy: bấm lật qua lại; có nút ↻ về mặt trước. Loại thẻ (`flash.kind`) chọn kiểu thẻ.

### 2.5 Sơ đồ (`diagram`)
```jsonc
"diagram": { "kind": "spider|venn|tree|flow",
  "nodes": [ /* theo kind, xem dưới */ ] }
```
| Kind | Cấu trúc `nodes` | Điều khiển Panel |
|---|---|---|
| `spider` | `{ "center": "Animals", "items": ["dog","cat","bird"] }` (3–8 nhánh) | số nhánh, thêm / xóa nhánh |
| `venn` | `[ { "pos": "L", "text": "…" }, { "pos": "B", "text": "…" }, { "pos": "R", "text": "…" } ]` (2 hoặc 3 vòng; `B` = phần giao) | số vòng (2 / 3) |
| `tree` | `{ "top": "Food", "bottom": ["fruit","meat","veg"] }` | số nhánh dưới |
| `flow` | `[ { "stage": "1", "text": "Wake up" }, … ]` (2–6 bước, nối mũi tên) | số bước, hướng (ngang / dọc) |

Mọi ô chữ của sơ đồ sửa tại chỗ được; có thể bật ảnh cho từng ô (tùy chọn).

## 3. Quiz Card

```jsonc
"quiz": {
  "form": "choice|match|fill|tf|underline",
  "preset": "choice-abcd",
  "layout": "column|row|cover",
  "scale": 1.5,
  "parts": { "chip": true, "num": true, "q": true, "opts": true, "check": true },
  "text": { "chip": "Quiz", "guide": "Chọn một đáp án" },
  "questions": [ /* Câu, mục 3.2 */ ],
  "tries": 2,                       // lượt thử mỗi câu (0 = không giới hạn)
  "passPct": 80,                    // ngưỡng đạt (%)
  "shuffle": true,                  // xáo thứ tự đáp án khi dạy (tắt: giữ thứ tự soạn)
  "feedback": { "mode": "bar|text", "sound": true, "confetti": true },
  "look": {}
}
```

### 3.1 Phần của Quiz Card
| Phần | Khóa | Ghi chú |
|---|---|---|
| Nhãn | `chip` | ví dụ "Quiz" |
| Số câu | `num` | "Câu 1/10" |
| Tiến độ | `prog` | thanh tiến độ |
| Media | `img` | ảnh hoặc video của câu |
| Nút nghe | `aud` | phát âm của câu |
| Câu hỏi / Lệnh chung | `q` | |
| Hướng dẫn | `guide` | |
| Đáp án / Vật kéo và ô đích / Ô gõ | `opts` / `drag` / `input` | tùy dạng |
| Nút Submit | `check` | |
| Gợi ý | `hint` | bấm mới hiện |
| Giải thích | `expl` | hiện sau khi chấm |
| Điểm và lượt thử | `score` | |

### 3.2 Câu (`questions[]`)
```jsonc
{ "id": "q1",
  "kind": "one|many|tf|underline|write|cloze|dnd-pairs|dnd-topbottom|dnd-sort|dnd-words|link",
  "prompt": "Which one is a cat?",
  "media": { "img": "asset:a_3", "audio": null, "video": null, "crop": null },   // crop = {x, y, zoom}: khung cắt ảnh câu hỏi
  "options": [ { "id": "o1", "text": "cat", "img": null, "icon": null, "emoji": null }, … ],   // kind one | many | tf; mẫu "chọn hình": hình = img > icon > emoji > ô trống
  "answer": ["o1"],                    // id đáp án đúng (many: nhiều)
  "pairs": [ { "item": "cat", "target": "con mèo" } ],    // dnd-pairs | dnd-topbottom | link
  "groups": [ { "name": "Fruit", "items": ["apple","pear"] } ],   // dnd-sort
  "template": "I like [apple] and [pear].",   // cloze | dnd-words | underline: đáp án trong [ngoặc vuông]
  "accept": ["apple"],                 // write: các đáp án chấp nhận
  "caseSensitive": false,
  "hint": "", "why": "", "points": 1 }
```

### 3.3 Dạng và mẫu

| Dạng (`form`) | Mẫu khởi đầu | Kiểu câu dùng |
|---|---|---|
| **Chọn đáp án** `choice` | Trắc nghiệm A B C D; Ô màu 2 × 2; Chọn hình đúng; Nghe và chọn; Nhìn ảnh trả lời; Chọn nhiều đáp án; Câu hỏi có gợi ý; Trắc nghiệm nhiều câu | `one`, `many` |
| **Ghép và kéo thả** `match` | Ghép cặp hai cột; Thẻ trên, đích dưới; Gắn nhãn lên ảnh; Phân loại vào nhóm; Kéo từ vào chỗ trống; Nối dây | `dnd-pairs`, `dnd-topbottom`, `dnd-sort`, `dnd-words`, `link` |
| **Điền, gõ, viết** `fill` | Gõ đáp án; Điền từ còn thiếu; Viết trên đường kẻ trong dòng; Viết trên đường kẻ dưới câu | `write`, `cloze` |
| **Đúng / Sai** `tf` | Một câu hai ô lớn; Danh sách T / F | `tf` |
| **Gạch chân** `underline` | Bấm từ trong câu để gạch chân | `underline` |

Quiz Card có thể chứa **nhiều câu, mỗi câu một kiểu khác nhau**; câu hiện lần lượt hoặc tất cả cùng lúc (mẫu "nhiều câu").

### 3.4 Hành vi từng kiểu câu (khi dạy)

| Kiểu | Tương tác | Chấm đúng khi |
|---|---|---|
| `one` | Bấm một đáp án | đáp án chọn ∈ `answer` |
| `many` | Bấm nhiều đáp án rồi Submit | tập chọn == tập `answer` |
| `tf` | Bấm Đúng hoặc Sai (mỗi dòng nếu là danh sách) | khớp `answer` từng dòng |
| `underline` | Bấm từ / cụm từ trong câu để gạch chân, rồi Submit | tập từ gạch == tập từ trong `[ ]` |
| `write` | Gõ vào ô (hoặc viết trên đường kẻ) | chuẩn hóa (cắt khoảng trắng, hoa / thường theo `caseSensitive`) khớp một `accept` |
| `cloze` | Gõ vào từng chỗ trống | mọi chỗ trống đúng (mỗi chỗ so với mục trong `[ ]`, có thể nhiều đáp án phân cách `/`) |
| `dnd-pairs`, `dnd-topbottom` | Kéo thẻ vào ô đích | mọi thẻ đúng đích |
| `dnd-sort` | Kéo vật vào nhóm | mọi vật đúng nhóm |
| `dnd-words` | Kéo từ vào chỗ trống của câu | mọi chỗ đúng từ |
| `link` | Kéo từ chấm trái sang chấm phải, vẽ dây cong | mọi dây đúng cặp |

Quy tắc chung:
- **Phản hồi:** đúng → thanh phản hồi / chữ "Great!" (chữ lấy từ token `quiz.okText`), âm, pháo giấy; sai → "Try again!" (`quiz.noText`); hết lượt (luyện tập) → đánh dấu đáp án đúng và chữ `quiz.failText`. **Bài kiểm tra** (`exam`): sai là hết lượt ngay, chỉ đánh dấu câu đã chọn và hiện `quiz.wrongText` (không có thì "Incorrect"); đáp án đúng chỉ hiện ở Xem lại hoặc khi bấm nút bóng đèn (`peek`, mặc định tắt, Panel Chấm).
- **Lượt thử** (`tries`): mỗi lần Submit sai trừ một lượt; hết lượt thì khóa câu và (luyện tập) hiện đáp án đúng.
- **Chế độ bài kiểm tra** (`exam`, Panel Chấm): mỗi câu một lượt; Submit xong hiện đúng / sai rồi bấm Tiếp; cuối bài có bảng điểm với Xem lại và Làm lại. Bật sẵn cho Quiz Card từ 2 câu khi chưa đặt; Quiz một câu và Quiz đối tượng là luyện tập.
- **Điểm:** mỗi câu `points`; câu đúng ở lượt đầu được đủ điểm, đúng ở lượt sau được điểm giảm theo bậc (mặc định: đủ điểm ở lượt 1; một nửa ở lượt 2; một phần tư từ lượt 3) **hoặc** đủ điểm ở mọi lượt đúng, theo công tắc `scoring.decay` (mặc định tắt: đủ điểm).
- **Đạt:** tổng điểm ≥ `passPct` % điểm tối đa.
- **Xáo:** `shuffle` bật thì xáo đáp án mỗi lần mở; tắt thì giữ thứ tự soạn.
- **Gợi ý** (`hint`): bấm mới hiện; có thể trừ điểm (tùy chọn `hintPenalty`, mặc định 0).
- **Giải thích** (`why`): hiện sau khi chấm xong câu (bài kiểm tra: ở Xem lại hoặc sau khi bấm bóng đèn).
- **Sự kiện phát ra:** `correct` / `wrong` (mỗi lần chấm một câu), `complete` (xong mọi câu; kèm `score`, `max`, `passed`) cho trigger và cho Task chứa card.
- **Làm lại:** nút ↺ đặt lại toàn bộ card về trạng thái đầu (điểm, lượt thử, xáo lại).
- **Trợ năng:** mọi đáp án chọn được bằng bàn phím (mũi tên + Enter / Space); thông báo đúng / sai cho trình đọc màn hình (`aria-live`).

## 4. Quiz đối tượng (dựng bằng đối tượng rời)

Dùng khi người soạn muốn tự thiết kế hình thức từng đáp án. `type`: `pickOne`, `pickMany`, `dragDrop`, `textEntry`, `hotspotQuiz`. Cấu hình ở `config`:

| Loại | `config` |
|---|---|
| `pickOne` | `{ "options": ["🍎","🍌"], "answer": [1], "tries": 2, "cols": 3, "points": 1 }` |
| `pickMany` | như `pickOne`, `answer` nhiều phần tử |
| `dragDrop` | `{ "pairs": [ { "item": "🍎", "target": "apple" } ], "points": 1 }` |
| `textEntry` | `{ "prompt": "🍎 = ?", "answers": ["apple"], "caseSensitive": false, "tries": 3, "points": 1 }` |
| `hotspotQuiz` | `{ "zones": [ "<id Hotspot>" ], "correct": [ "<id Hotspot>" ], "tries": 2, "points": 1, "prompt": "Bấm vào vùng đúng" }` |

Quy tắc chấm, phản hồi, sự kiện: như mục 3.4.
