# Wireframe các màn hình chính

Bố cục (không phải kiểu dáng). Kiểu dáng theo hệ thiết kế UI ở `SPEC.md` §9. Độ rộng tham khảo ở màn 1440 px.

## 1. Màn soạn

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│ ☰  Animals · course mẫu  ● Đã lưu   ↶ ↷  [Theme: …]  ▶ Xem trước  ✔ Hoàn thành  ⋯    │ 44 px
├────────────┬──────────────────────────────────────────────────────────┬──────────────┤
│ Thanh bên  │  Thanh công cụ:                                          │ Panel        │
│ 240 px     │  [Block▾][Hình▾][Text][Media▾][Nút▾][Hotspot] │ [Content │ 320 px       │
│ SCENE/SLIDE│  [Card▾][Quiz Card][Quiz▾] │ [Layer▾] │ căn, chia đều   │  Card][..]   │
│ ▾ Unit 3   ├──────────────────────────────────────────────────────────┤              │
│   ▫ Mở đầu │                                                          │ Slide 1 ›    │
│   ▫ Card   ├──────────────────────────────────────────────────────────┤ Base ›       │
│ ▸ Unit 4   │        ┌──────────────────────────────────┐              │ Hình         │  ← breadcrumb
│════════════│        │                                  │              │ ──────────── │
│ LAYER/ĐT   │        │      MÀN THAO TÁC (khung slide)  │              │ ● Hình   ↺   │
│ ▸ Quiz   2 │        │      co theo cửa sổ, cuộn / phóng│              │ Tên [____]   │
│ ▾ Base   3 │        │                                  │              │ ▾ Định dạng  │
│   T Tiêu đề│        └──────────────────────────────────┘              │ ▾ Nội dung   │
│      🔒 🗑 │  [− 50% +]  [Vừa khung]                                  │ ▸ Hiệu ứng   │
│   ▣ Hình   ├──────────────────────────────────────────────────────────┤ ▸ Trigger    │
│      🔓 🗑 │ 🗑 TRASH (2)  [▣ Hình ✕] [T Text ✕]      [Xóa hẳn tất cả] │              │
└────────────┴──────────────────────────────────────────────────────────┴──────────────┘
```
- Thanh bên và Panel thu / mở được, kéo đổi độ rộng, nhớ kích thước.
- Thanh bên chia hai nửa bằng nhau: trên Scene / Slide, dưới Layer và cây đối tượng của từng layer (mỗi đối tượng có nút Khóa, Xóa). Base layer luôn ở dưới cùng, không xóa / dời được.
- Thanh Trash nằm ngang dưới màn thao tác, hiện đồ đã xóa của layer đang soạn: bấm mục = khôi phục, ✕ = xóa hẳn; kéo đối tượng thả vào thanh = đưa vào Trash.
- Nút Block mở bảng thumbnail các dạng Block.
- **Quick menu** nổi trên đối tượng đang chọn (không còn thanh thao tác nhanh cố định). Ví dụ khi chọn một Block:
```
        ┌───────────────────────────────────────────────┐
        │ [⇄ Ngang] [Căn▾] [+ Hàng/cột▾] [Đặt lại] [Nền] [⋯] │   ≤ 6 nút + ⋯, cách đối tượng 8 px
        └───────────────────────────────────────────────┘
              ┌─────────────── Block ───────────────┐
```
  `⋯` và chuột phải mở cùng một menu dọc (Sao chép, Dán kiểu, Nhân đôi, Khóa, Xóa… kèm phím tắt). Nút cần chọn giá trị mở một popover dưới nút. Xem `SPEC.md` §8.4.1.
- Đầu Panel luôn có **breadcrumb**; dưới là dòng loại đối tượng (chấm màu, tên sửa được, "↺ Về theme").
- Mục Panel gập được; nhớ trạng thái gập theo tên mục.
- **Panel card chia cấp** (`SPEC.md` §8.5.1): cấp cha chỉ có danh sách, bấm một dòng thì sang Panel của cấp con.
```
 Cấp Quiz Card                 Cấp Câu 2                      Cấp Đáp án B
┌──────────────────────┐      ┌──────────────────────┐       ┌──────────────────────┐
│ … › Quiz › Quiz Card │      │ … › Quiz Card › Câu 2│       │ … › Câu 2 › Đáp án B │
│ ● Quiz Card [____] ↺ │      │ ‹  Câu 2 / 3  ›  ← QC│       │ ← Câu 2              │
│ ▾ Dạng và mẫu        │      │ ▾ Kiểu câu           │       │ Chữ   [dog______]    │
│ ▾ Phần               │      │ ▾ Câu hỏi            │       │ Hình  [Tải lên…]     │
│   Nhãn          [●]  │      │ ▾ Đáp án             │       │ Âm    [Tải lên…]     │
│   Câu hỏi       [●] ›│      │   ☑ cat           ›  │       │ Đúng  [ ]            │
│   Gợi ý         [ ]  │      │   ☐ dog           ›  │       └──────────────────────┘
│ ▾ Câu                │  →   │   + Đáp án           │   →
│   1 Which one… Chọn ›│      │ ▾ Gợi ý · Giải thích │
│   2 Is it a…   Đ/S  ›│      │ ▾ Điểm               │
│   + Câu              │      │ ▾ Thao tác câu       │
│ ▾ Chấm               │      └──────────────────────┘
│ ▸ Kiểu  ▸ Hiệu ứng … │
└──────────────────────┘
```

## 2. Thanh bên khi layer đang soạn là Layer Bài học

```
─ Layer ─
◌ Base
◉ Bài học                 ← đang soạn
   ├ ▫ Lesson plan
   ├ ▫ Take note
   ├ 1 · Look and say         ← Task (layer con, kéo đổi thứ tự trong bài học)
   │   └ Block gốc (khóa, phủ khung)
   │        ├ Màn trái (Block)
   │        │   ├ Lệnh (Text)
   │        │   └ Hình mèo
   │        └ Màn phải (Block)
   │            └ Flashcard cat
   ├ 2 · Words
   │   └ Layer phụ · Gợi ý     ← layer sở hữu của một nút trong Task
   ├ 3 · Quiz tính điểm
   └ + Task ▾ (Tự do, Reading, Listening, True / False, … , Mẫu của tôi)
◌ Quiz
```
- Task thụt dưới layer bài học; kéo thả đổi thứ tự chỉ trong cùng bài học.
- Dòng Task chọn → màn thao tác hiện khung bài học với Task đó; Esc lùi một cấp (Đối tượng → Block → Task → Layer).
- Layer bài học đang soạn: phần Scene / Slide của thanh bên thu còn một dòng "Scene › Slide" (bấm để mở lại).

## 3. Layer Bài học khi dạy

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ ┌──────────┐                                      [Focus]        ┌─────┐   │
│ │ MENU TRÁI│                 Unit 3 · Animals                     │  ✕  │   │
│ │ Task     │                                                      └─────┘   │
│ │ thông tin│  ┌──────────────────────────────────────────┐   ┌─────────┐   │
│ │ ▫ Lesson │  │                                          │   │ MENU    │   │
│ │   plan   │  │       KHUNG NỘI DUNG                     │   │ PHẢI    │   │
│ │ ▫ Take   │  │       (chỉ Task đang chọn hiện ở đây;    │   │ Task    │   │
│ │   note   │  │        khung nổi cũng chỉ hiện ở đây)    │   │ ① ② ③  │   │
│ │          │  │                                          │   └─────────┘   │
│ └──────────┘  └──────────────────────────────────────────┘                 │
│                  [Hiện đáp án]  [Làm lại]      ← menu Task                  │
└─────────────────────────────────────────────────────────────────────────────┘
```
- Menu phải: nút đánh số 1, 2, 3…, không icon, không dấu hoàn thành. Task đang chọn nổi bật.
- Menu trái: Lesson plan (người soạn viết, chỉ đọc khi dạy) và Take note (của giáo viên, viết được); bấm → nội dung hiện trong khung nội dung.
- Menu Task nằm dưới khung nội dung, gắn với Task đang mở; có hai lệnh: Hiện đáp án (khi bật), Làm lại.
- Focus: phủ đen (mặc định 80 %) mọi thứ trừ nút số Task và nội dung hiện hành.
- Khung nổi (video, ảnh phóng to, Note, Script, layer phụ tự dựng) chỉ phủ khung nội dung, có ✕; menu hai bên vẫn bấm được; đổi Task thì khung nổi đóng. Nút toàn màn hình phóng ra cả màn hình.
- Vị trí các menu là gợi ý; dev chọn bố cục cân đối trên khung 16:9 và các tỉ lệ khác, giữ nguyên nhóm trái = Task thông tin, phải = Task hoạt động.

## 4. Panel theo cấp (Layer Bài học)

```
Cấp Layer                     Cấp Task                      Cấp Lesson plan / Take note
┌────────────────────┐        ┌────────────────────┐        ┌────────────────────┐
│ Bài học            │        │ Bài học › 1 Look…  │        │ Bài học › Take note│
│ Bài: [Animals]     │        │ Tên: [Look and say]│        │ ┌────────────────┐ │
│ Nhãn: [Unit 3]     │        │ ▾ Thêm đối tượng   │        │ │H1 H2 H3 ¶ • B I│ │
│ ▾ Task             │        │ ▾ Bố cục Block gốc │        │ │🖼 ▶ 🔊           │ │
│  ① Look and say ⠿  │        │  (1)(2 màn) ⇄      │        │ │ Ghi chú của    │ │
│  ② Words        ⠿  │        │  Khoảng / Lề       │        │ │ riêng tôi…     │ │
│  ③ Quiz         ⠿  │        │ ▸ Mẫu Task         │        │ └────────────────┘ │
│  + Task từ mẫu     │        │ ▸ Layer phụ        │        │ Đã lưu · riêng tài │
│ ▾ Khung chung      │        │ ▸ Đáp án           │        │ khoản, ngoài course│
│  Menu, số, họa tiết│        │ ▸ Khi mở lại       │        └────────────────────┘
│  Focus, độ phủ     │        │   (Giữ)(Đặt lại)   │
│ ▸ Khung nội dung   │        │ ▸ Kiểu             │
│ ▸ Thuộc tính       │        │ Nhân đôi Ẩn Xóa    │
└────────────────────┘        └────────────────────┘
```

## 5. Panel Block và đối tượng trong Block

```
Block                              Đối tượng nằm trong Block
┌──────────────────────────┐       ┌──────────────────────────┐
│ ● Block   ↺              │       │ ● Text   ↺               │
│ Bố cục                   │       │ ▾ Trong Block            │
│ (Flex)(Lưới)             │       │   Rộng (Cố định|Lấp|Vừa) │
│ Hướng (→)(↓)  Xuống dòng │       │   Cao  (Cố định|Lấp|Vừa) │
│ Khoảng [20]  Lề [20]     │       │   Căn riêng (đầu…cuối)   │
│ Căn (đầu)(giữa)(cuối)    │       │   ☐ Tự do trong Block    │
│ ▾ Cỡ (Cố định|Lấp|Vừa)   │       │ ▾ Nội dung …             │
│ ▸ Kiểu (trong suốt)      │       └──────────────────────────┘
│ ☐ Cắt phần tràn          │
│ ▾ Con (kéo đổi thứ tự)   │
│   Hình          ⠿        │
│   Nội dung      ⠿        │
│ Bỏ Block                 │
└──────────────────────────┘
```
Trên màn thao tác: viền Block hiện khi di chuột hoặc khi chọn; kéo đối tượng vào thì hiện vạch xanh chỉ chỗ thả giữa hai con; tay nắm khoảng cách giữa các con và lề trong kéo được.

## 6. Thư viện card

```
┌──────────────────────────────────────────────────────────────┐
│ Content Card                                  🔍 [Tìm…]  ✕  │
│ ┌──────┬──────┬──────┬──────┬──────┐                         │
│ │ Card │ Card │ So   │ Flash│ Sơ   │   ← dạng               │
│ │ ảnh  │ t.tin│ sánh │ card │ đồ   │                         │
│ └──────┴──────┴──────┴──────┴──────┘                         │
│ Mẫu của dạng đang chọn (ảnh thu nhỏ vẽ theo theme):          │
│ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐      │
│ │ Ảnh    │ │ Ảnh    │ │ Ảnh phủ│ │ Video  │ │ Từ vựng│      │
│ │ trên   │ │ trái   │ │ chữ    │ │        │ │        │      │
│ └────────┘ └────────┘ └────────┘ └────────┘ └────────┘      │
│ Mẫu của tôi:  [ + ]                                          │
└──────────────────────────────────────────────────────────────┘
```
Bấm mẫu = chèn vào giữa khung; kéo mẫu ra màn thao tác = chèn đúng chỗ thả. Thư viện Quiz Card cùng bố cục (dạng: Chọn đáp án, Ghép và kéo thả, Điền / gõ / viết, Đúng / Sai, Gạch chân).

## 7. Panel Content Card / Quiz Card

```
┌──────────────────────────────┐
│ Slide 1 › Base › Card ảnh    │
│ ● Card ảnh   ↺ Về theme      │
│ Dạng   [Card ảnh ▾]          │
│ Mẫu    ┌──┐┌──┐┌──┐┌──┐ ...  │  ← lưới ảnh thu nhỏ
│ Bố cục (Dọc)(Ngang)(Phủ)     │
│ ▾ Phần  (công tắc bật / tắt) │
│   Ảnh ▣  Nhãn ▣  Tiêu đề ▣   │
│   Nút nghe ▢  Ví dụ ▢ …     │
│ ▾ Điều khiển riêng của dạng  │
│ ▸ Kiểu    ▸ Kích thước       │
│ ▸ Hiệu ứng  ▸ Tương tác      │
└──────────────────────────────┘
Quiz Card thêm: ▾ Câu (danh sách, kéo đổi thứ tự, + Câu, kiểu từng câu; ảnh câu hỏi: Chỉnh khung / Đặt lại;
                  đáp án "chọn hình": ô thumbnail mở bảng Tải ảnh / Icon / Emoji / Về ô trống)
                ▾ Chấm (bài kiểm tra, bóng đèn, lượt thử, ngưỡng đạt, xáo, phản hồi)
Mục Kiểu: Nền (ô "Không nền" gạch chéo đầu bảng; Ảnh nền cuối bảng), Màu chữ / Màu nhấn có nút Auto;
          ô màu hiện "tên · #MÃ".
```
Bấm một phần của card trên màn thao tác → Panel của phần đó (nội dung, kiểu), nút "← Card".

## 8. Hộp xóa

```
┌─────────────────────────────────────┐
│ Xóa "Hình mèo"?                     │
│ Hình sẽ chuyển vào Trash của slide. │
│ ☐ Không nhắc lại                    │
│                    [Thôi]  [Xóa]    │
└─────────────────────────────────────┘
```
Xóa kéo theo hậu quả (layer sở hữu, trigger trỏ tới, Task con và layer phụ khi xóa layer bài học): liệt kê hậu quả; ô "Không nhắc lại" bị vô hiệu. Xóa slide, scene, layer, Task và "Xóa hẳn" luôn hỏi.

## Khung nổi: xem nhanh Video, Note, Script (SPEC §10.4)
```
Khung (khi soạn: Xem trước; khi dạy)       Toàn màn hình
┌──────────────────────────────┐          ┌────────────────────────────────────┐
│ nền đen 80 %, chặn bấm       │          │ nền đen đặc            [⤢] [✕]    │
│     ┌───────────┐ [⤢] [✕]    │          │  Script: ┌──────────────────────┐  │
│     │ Video 16:9│            │          │  thanh   │ ▶ ⏸ ■ ↺ ━━━━━ 0:04 │  │
│     └───────────┘            │          │  phát    └──────────────────────┘  │
│  Note / Script: khung 3:4    │          │  ┌──────────────────────────────┐  │
│     ┌───────┐                │          │  │ khối script (tô chữ theo     │  │
│     │ 3 : 4 │                │          │  │ lúc đọc) / nội dung Note     │  │
│     └───────┘                │          │  └──────────────────────────────┘  │
└──────────────────────────────┘          └────────────────────────────────────┘
```
- Audio: nút tròn (XS–L), icon loa / Dừng; thanh điều khiển khi phát có **Script** cạnh Reset và Tạm dừng.
- Video: nút chữ nhật 16:9 (XS–L), Play đỏ, không thumbnail.
- Icon Note: trong nhóm "Nút"; Panel › Note có tiêu đề, "Mở ở" (Khung 3:4 / Toàn màn hình), trình soạn kiểu blog (H1–H3, đoạn, danh sách, định dạng, + Ảnh, + Video, + Audio).
- Panel Audio › Script: nhập / dán, Tạo script, sửa dòng, ngắt / gộp, định dạng, xóa.
