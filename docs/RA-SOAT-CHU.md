# Rà soát chữ trong bài giảng (phiên 38, 21/11/2026)

> Tài liệu thảo luận, bước 1 (rà soát). Bước 2 (phân loại cấp chữ, quy chuẩn) làm sau khi người dùng duyệt bước này. Không sửa mã.
> Bản app: `0.10.19`. Số đo là **px logic ở khung 1080** (khung 1920 × 1080, `u = 1`); màn thật nhân thêm hệ số vừa khung.

## 1. Đã rà gì

| Nguồn | Phạm vi |
|---|---|
| Mã | `style.ts` (Text, Nút), `card/model.ts` + `card.css` (Content Card), `quiz.css` + `QuizView.tsx` (Quiz Card, Quiz đối tượng, FreeQuiz), `FloatView.tsx` (Note, Script, Take note), `LessonView.tsx` (vỏ bài học), `SharedView.tsx` (Task chung), `lecture.css` (khung Link) |
| Chụp + đo ở màn soạn | 40 Task, mỗi mẫu ở "+ Task" một Task: 8 mẫu hệ thống, 12 dạng trình bày, 20 dạng phổ thông |
| Chụp + đo ở màn soạn | 40 layer có card độc lập (`course-thu-nghiem.json`): đủ 5 dạng Content Card, 21 mẫu Quiz Card, 5 Quiz đối tượng, FreeQuiz |
| Chụp + đo khi dạy | 9 Task (có card + Text, Task chung ghim cạnh) × 4 màn: máy chiếu 1920 × 1080, laptop 1366 × 768, tablet 1024 × 768, điện thoại 390 × 844 |

Ảnh và số đo thô (không commit): thư mục scratchpad của phiên, `audit/shots`, `shots2`, `shots3`, `*-measure.json`.

## 2. Hiện có 4 hệ cỡ chữ độc lập

| Hệ | Dùng cho | Công thức | Theo theme? |
|---|---|---|---|
| **A. Thang Text** | Text, Nút, chữ trên Hình | `text.S/M/L/XL.pct × u` = 33 / 50 / 87 / 120 | Có (`text.*`) |
| **B. Card** | Content Card, Quiz Card, Quiz đối tượng, FreeQuiz | `16 × scale × u` (scale mặc định 1,5 = **24**), mỗi phần nhân `em` cứng trong CSS | **Không**: đổi `text.*` của theme card không đổi |
| **C. Văn bản dài** | Note, Script, Take note, tiêu đề bài | `docSizes`: Đoạn = S 33, Tiêu đề 3 = 36,3, Tiêu đề 2 = 41,3, Tiêu đề 1 = M 50 | Có (gián tiếp từ S, M) |
| **D. Cố định** | Khung Link (15 px, ghi chú 13 px), nút loa `16 × u`, số Task 24 | px cứng | Không (khung Link còn không co theo khung) |

Đậm cũng tách: Text đậm theo **cỡ** (L / XL dùng `weight.heading`), card đậm theo **vai trò phần** (`--lc-weight-h`), FreeQuiz nút Submit `400` trong khi mọi nút khác `800`.

## 3. Cỡ thực đo theo vai trò (px ở khung 1080)

| Vai trò | Text / Nút | Content Card | Quiz Card | Quiz đối tượng | FreeQuiz | Note |
|---|---|---|---|---|---|---|
| Tiêu đề lớn | XL 120, L **87** (tiêu đề Task ở 32/40 mẫu) | số lớn 81,6; mặt Flashcard 52,8 | điểm tổng 52,8 | – | – | Tiêu đề 1: 50 |
| Tiêu đề | M 50 (tiêu đề "Task n" mẫu Tự do, w500) | tiêu đề 38,4; đầu cột So sánh 28,8; nút gốc Sơ đồ 30 | câu hỏi **32,4** (27,6 khi nhiều câu một trang) | câu hỏi 32,4 | – | Tiêu đề 2–3: 41,3 / 36,3 |
| Lệnh / hướng dẫn | **M 50** nghiêng (mọi dạng phổ thông, trình bày) | – | hướng dẫn 24 | – | – | – |
| Thân chữ | M **50** (mặc định), S 33 (bảng ngữ pháp) | mô tả **24** | đáp án **24**; câu Đúng/Sai lớn 31,2; câu điền 30; từ gạch chân 31,2; ô màu / ảnh 28,8 | – | chữ do Text (A) | Đoạn 33 |
| Nhãn, chip, số | – | nhãn 24 w800 | "Quiz", "Câu x/y", chữ A B C D, chip kéo, tên nhóm 24 | điểm 24 | nhãn "FreeQuiz" **14,4** | – |
| Nút | Nút 50 w700 | nút 24 | Submit 24 w800; True/False lớn 38,4 | Submit 24 | Submit **19,2** w400 | – |
| Phụ | – | gợi ý bước Flow **19,2** | phản hồi 27,6 | – | thanh điểm 19,2 | – |

Ngưỡng chiếu theo SPEC là 24. Dưới ngưỡng: nhãn FreeQuiz 14,4, Submit FreeQuiz 19,2, gợi ý Flow 19,2. Thân chữ card **đúng bằng** 24: co card nhỏ đi một chút là dưới ngưỡng.

## 4. Vấn đề khi phối hợp

**4.1. Text cạnh card lệch gấp đôi.** Text mặc định M 50, thân chữ card 24 (tỉ lệ 2,08). Cùng Task: lệnh "Choose the correct answer." 50 > câu hỏi trong Quiz 32,4 > đáp án 24. Thứ bậc ngược: lệnh to hơn câu hỏi, đáp án nhỏ nhất màn. Gặp ở mọi Task có Text + card (Reading, Listening, 20 dạng phổ thông, tk1, tk3, tk21). Ảnh: `shots/21-…Trắc_nghiệm…png`, `shots3/projector-tk3.png` (Quiz Card 24 cạnh Quiz đối tượng 32,4 và Text "Which one is a dog?" 50).

**4.2. Tiêu đề không cùng thang.** Tiêu đề Task là Text L 87 (32 mẫu) hoặc M 50 w500 (mẫu Tự do, Reading: "Task 6" trông như thân chữ); tiêu đề card 38,4; tiêu đề Note 50. Ba "tiêu đề" cạnh nhau ba cỡ.

**4.3. Card không theo theme chữ.** Cỡ card cố định 16 × 1,5; đổi `text.S/M/L/XL` trong theme chỉ đổi Text, Note, không đổi card. Đổi theme làm lệch thêm tỉ lệ 4.1.

**4.4. Cỡ chữ card không theo cỡ card.** Card 1000 × 800 hay 520 × 400 đều 24 (chỉ kéo góc mới đổi `scale`). Card trong Block được dãn theo ô (Block dàn trang) mà chữ đứng yên: thừa chỗ ở card to, cắt chữ ở card thấp.

**4.5. Card bị cắt mà không báo tràn.** Card trong hàng thấp ẩn bớt phần: "1. Trắc nghiệm" đáp án D bị cắt khi dạy, "5. Nối tiêu đề" ẩn cặp B, C. Báo tràn chỉ xét Block, không xét nội dung bên trong card. Báo tràn ở 9/44 Task (Hội thoại, Bảng ngữ pháp, Bài mẫu có đánh dấu, Phát âm, 5, 14, 15, 20, tk1); thêm ít nhất 2 Task card bị cắt mà không báo.

**4.6. Task chung ghim cạnh không co chữ.** Khung ghim hẹp nhưng chữ giữ cỡ gốc: tiêu đề L 87 bẻ giữa từ ("Nam' / s / villa / ge"), thân chữ M 50 còn 3 từ một dòng. Có A− / A+ nhưng mặc định không vừa. Ảnh `shots3/projector-shared-open.png`.

**4.7. Bảng / danh sách trộn S và M.** "Bảng ngữ pháp": dòng bảng S 33, ô "Lưu ý" M 50: ghi chú to hơn nội dung chính, và tràn khung.

**4.8. Đậm không nhất quán.** Nhãn card w800 cùng cỡ với thân chữ (chỉ khác đậm); Submit FreeQuiz w400 khác mọi Submit (w800); tiêu đề Task mẫu Tự do w500.

**4.9. Khoảng dòng mỗi nơi một kiểu.** Text 1,35 / 1,25 / 1,2 theo cỡ; card 1,35, tiêu đề card 1,2; câu hỏi Quiz 1,25; câu điền 1,9; từ gạch chân 1,7; Note 1,45; khung Link 1,6.

**4.10. Px cứng trái quy tắc token.** Khung Link 15 px / 13 px; nút loa `16 × u`; `lc-snd__ctl` `1rem`. CLAUDE.md: giao diện bài giảng không có cỡ cứng.

## 5. Theo loại màn hình

Cả khung co đều theo cạnh ngắn màn (không có quy tắc riêng từng màn). Cỡ thật trên màn:

| Màn | Hệ số | Text M | Thân card | Submit FreeQuiz |
|---|---|---|---|---|
| Máy chiếu 1920 × 1080 | 0,955 | 47,7 | 22,9 | 18,3 |
| Laptop 1366 × 768 | 0,666 | 33,3 | 16 | 12,8 |
| Tablet 1024 × 768 | 0,533 | 26,7 | 12,8 | 10,2 |
| Điện thoại 390 × 844 (khung 16:9) | 0,203 | 10,2 | **4,9** | **3,9** |

- Tablet: thân card 12,8 px, dưới mức đọc thoải mái (≈ 16).
- Điện thoại dọc: khung 16:9 chiếm 1/4 màn, mọi chữ card dưới 5 px, không đọc được. Hiện chưa có chế độ xem riêng cho màn dọc / nhỏ (học sinh dùng điện thoại ở màn thử `#/thu/hs` sẽ gặp).
- Ngưỡng 24 của SPEC chỉ đúng cho máy chiếu; không có ngưỡng theo màn.

## 6. Tóm tắt nguyên nhân

1. Bốn hệ cỡ không chung gốc; card không đọc token chữ của theme.
2. Cỡ gắn vào **loại đối tượng** (Text, card…), không gắn vào **vai trò chữ** (tiêu đề, lệnh, thân, nhãn, nút).
3. Không có quy tắc co chữ theo chỗ chứa (card trong Block, Task chung ghim) và theo màn.

## 7. Câu hỏi cho bước 2 (phân loại cấp chữ)

1. Các cấp vai trò đề xuất để bàn: Tiêu đề bài, Tiêu đề Task (H1), Tiêu đề phần / câu hỏi (H2), Tiêu đề nhỏ (H3), Lệnh, Thân, Thân lớn (đáp án ô to), Nhãn / chip, Nút, Phụ / chú thích, Số lớn. Thêm / bớt cấp nào?
2. Card có theo cùng thang với Text không (ví dụ thân card = Thân của Text), hay card giữ thang riêng nhưng neo vào token theme?
3. Text hiện chọn S / M / L / XL: đổi sang chọn **vai trò** (H1, H2, Thân…), hay giữ S–XL và thêm vai trò song song?
4. Chữ co theo chỗ chứa (Task chung ghim, card nhỏ) có làm tự động không, hay chỉ báo?
5. Màn nhỏ (tablet, điện thoại): co đều như hiện tại, hay có mức chữ tối thiểu / bố cục riêng?

## 8. Đề xuất giải pháp: chuẩn hóa chữ tự động (phiên 38, chờ người dùng chốt)

Yêu cầu người dùng: bấm "tự động" thì mọi font / cỡ chữ về chuẩn; sau đó chỉnh tay được.

### 8.1 Thang chữ theo vai trò (token theme mới `type.*`)
Mỗi vai trò có cỡ, đậm, khoảng dòng, font (tiêu đề / thân). Một thang dùng cho **mọi** đối tượng: Text, Nút, chữ trên Hình, Content Card, Quiz Card, Quiz đối tượng, FreeQuiz, Note, Task chung. Bỏ thang riêng 16 × 1,5 của card.

| Vai trò | Dùng cho | Cỡ (khung 1080) | Đậm | Dòng |
|---|---|---|---|---|
| Số lớn | số liệu card, mặt Flashcard, điểm tổng | 96 | 700 | 1,1 |
| H1 | tiêu đề Task, tiêu đề bài | 64 | 700 | 1,15 |
| H2 | câu hỏi, tiêu đề card, tiêu đề Note | 48 | 700 | 1,2 |
| H3 | đầu cột, tiêu đề nhỏ, tên nhóm | 42 | 600 | 1,25 |
| Lệnh | "Choose the correct answer." | 36 | 500, nghiêng, màu phụ | 1,35 |
| Thân | đoạn văn, đáp án, câu điền, thân Note | 36 | 400 | 1,45 |
| Nhãn | nhãn card, "Câu 1/3", chữ A B C D, chip | 28 | 600 | 1,2 |
| Nút | Submit, nút | 30 | 600 | 1 |
| Phụ | gợi ý, chú thích, phản hồi nhỏ | 26 | 400 | 1,35 |

Tỉ lệ giữa bậc ≈ 1,2–1,33; nhỏ nhất 26 (> ngưỡng 24). Font: 2 font của theme (tiêu đề, thân); `font.quiz` theo font thân.

### 8.2 Mật độ của Task (co cả Task, không co từng chữ)
- Mỗi Task (và Task chung khi ghim) có hệ số mật độ: Thoáng 1,15 / Vừa 1 / Gọn 0,85 / Rất gọn 0,72 (thân 26).
- Tự động: chọn mức lớn nhất mà không tràn khung, không cắt card. Mọi chữ trong Task co cùng hệ số nên thứ bậc giữ nguyên.
- Không đủ chỗ ở mức nhỏ nhất thì báo tràn (có tính cả nội dung trong card).

### 8.3 Nút "Chuẩn hóa chữ"
- Có ở Panel Task, Panel bài học (mọi Task), Menu course (cả course).
- Làm: (1) gán vai trò cho chữ chưa có vai trò (đoán: Text trên cùng khối tiêu đề → H1, chữ nghiêng / khối "Lệnh" → Lệnh, chữ trong Block nội dung → Thân, phần card theo tên phần); (2) đưa cỡ, đậm, font, khoảng dòng về thang; (3) chọn mật độ.
- Hỏi trước khi có chỉnh tay: "Giữ chỉnh tay" / "Đưa tất cả về chuẩn" (như đổi theme). Một bước hoàn tác.
- Đối tượng mới chèn và mẫu Task mới đã mang vai trò sẵn: không cần bấm vẫn chuẩn.

### 8.4 Chỉnh tay
- Panel chữ: ô **Vai trò** (H1… Phụ) thay ô S / M / L / XL; ô cỡ số vẫn có. Sửa cỡ / đậm = chỉnh riêng (chấm nhỏ), "Về chuẩn" từng ô.
- Card: ô "Cỡ chữ card" (hệ số, như `scale` hiện tại) nhân trên thang; phần card vẫn theo vai trò.

### 8.5 Màn hình
- Cỡ thang tính ở khung 1080, khung co đều như hiện tại. Bước sau (chưa trong đề xuất này): màn nhỏ (tablet, điện thoại) dùng mức "Thoáng" hoặc chế độ đọc.

### 8.6 Dữ liệu
- Text / Nút: khóa mới `style.role`; `S/M/L/XL` cũ đọc thành vai trò gần nhất (XL, L → H1; M → Thân; S → Phụ? cần chốt). Task: `task.density`. Theme: nhóm `type.*`, thiếu thì lấy theme mặc định. Tăng `formatVersion`, có hàm chuyển.
- Đổi đặc tả §3, §4.3, §7.2, §6.5: chờ người dùng duyệt.

## 9. Tham khảo chuẩn thiết kế (phiên 38)

### 9.1 Apple HIG, Typography (developer.apple.com/design/human-interface-guidelines/typography)
**iOS / iPadOS, cỡ mặc định "Large"** (pt cỡ / dòng; đậm thường → đậm nhấn):

| Kiểu | Cỡ / dòng | Đậm | × Thân |
|---|---|---|---|
| Large Title | 34 / 41 | Regular → Bold | 2,00 |
| Title 1 | 28 / 34 | Regular → Bold | 1,65 |
| Title 2 | 22 / 28 | Regular → Bold | 1,29 |
| Title 3 | 20 / 25 | Regular → Semibold | 1,18 |
| Headline | 17 / 22 | Semibold | 1,00 |
| Body | 17 / 22 | Regular → Semibold | 1,00 |
| Callout | 16 / 21 | Regular | 0,94 |
| Subhead | 15 / 20 | Regular | 0,88 |
| Footnote | 13 / 18 | Regular | 0,76 |
| Caption 1 / 2 | 12 / 16, 11 / 13 | Regular | 0,71 / 0,65 |

**tvOS** (màn 1920 × 1080, xem từ xa: gần nhất với bài giảng chiếu): Title 1 76 / 96, Title 2 57 / 66, Title 3 48 / 56, Headline 38 / 46, Callout 31 / 38, **Body 29 / 36**, Caption 1 25 / 32, Caption 2 23 / 30; đậm mặc định Medium. Mặc định 29, **tối thiểu 23** (khớp ngưỡng 24 của SPEC).

**Nguyên tắc Apple:** dùng kiểu chữ dựng sẵn (text style) thay cho cỡ tự đặt; ít kiểu chữ (typeface) nhất có thể; tránh Ultralight / Thin / Light, dùng Regular, Medium, Semibold, Bold; thứ bậc bằng cỡ + đậm + màu; mỗi kiểu có bản "nhấn" (đậm hơn, cùng cỡ); khoảng dòng không quá chật khi từ 3 dòng; **Dynamic Type**: người dùng đổi cỡ thì mọi kiểu đổi theo, **giữ nguyên thứ bậc**; hạn chế cắt chữ; mỗi nền tảng có cỡ mặc định và cỡ tối thiểu.

### 9.2 Material Design 3 (Google)
15 kiểu = 5 vai trò × 3 cỡ: Display 57 / 45 / 36, Headline 32 / 28 / 24, Title 22 / 16 / 14, Body 16 / 14 / 12, Label 14 / 12 / 11. Khoảng dòng ≈ 1,2–1,5 (Body Large 16 / 24). Ý chính: tách **Title** (tiêu đề thành phần như card) với **Headline** (tiêu đề trang), tách **Label** (nhãn, nút) với **Body**.

### 9.3 Thang tỉ lệ (modular scale) và chữ co giãn
`cỡ(bậc n) = gốc × tỉ lệ^n`; tỉ lệ thường dùng 1,2 (minor third), 1,25 (major third), 1,333 (perfect fourth). Utopia: thang co theo màn bằng `clamp(min, …vw, max)`, tỉ lệ nhỏ ở màn hẹp (1,2), lớn ở màn rộng (1,33).

### 9.4 Chữ trình chiếu
Quy tắc 10-20-30 (Guy Kawasaki): chữ ≥ 30 pt; nhiều nguồn: thân ≥ 24, tiêu đề 35–45; tối thiểu tuyệt đối khi chiếu 20.

### 9.5 Công thức đề xuất cho StoryCraft (gộp 9.1–9.4)
`cỡ = Gốc × Hệ số vai trò × Mật độ × u` (u = cạnh ngắn khung / 1080)
- **Gốc** (thân chữ ở khung 1080): 32 (giữa tvOS 29 và quy tắc 30; lấy từ token theme `type.base`).
- **Hệ số vai trò**: theo tỉ lệ iOS (thứ bậc gọn, hợp khung Task nằm trong màn).
- **Mật độ** (như Dynamic Type): một hệ số cho cả Task, giữ thứ bậc.
- **Sàn**: không vai trò nào dưới 24 sau khi nhân mật độ (theo tvOS 23, SPEC 24).

| Vai trò StoryCraft | Kiểu Apple tương ứng | Hệ số | Cỡ (gốc 32) | Đậm |
|---|---|---|---|---|
| Tiêu đề lớn (tiêu đề slide, số lớn) | Large Title | 2,00 | 64 | Bold |
| Tiêu đề 1 (tiêu đề Task) | Title 1 | 1,65 | 53 | Bold |
| Tiêu đề 2 (câu hỏi, tiêu đề card, tiêu đề Note) | Title 2 | 1,29 | 41 | Bold |
| Tiêu đề 3 (đầu cột, tên nhóm) | Title 3 | 1,18 | 38 | Semibold |
| Nhấn (từ khóa, ô đáp án to) | Headline | 1,00 | 32 | Semibold |
| Thân (đoạn, đáp án, câu điền) | Body | 1,00 | 32 | Regular |
| Lệnh (hướng dẫn, nghiêng, màu phụ) | Callout | 0,94 | 30 | Regular |
| Nhãn / nút (Submit, nhãn card, A B C D) | Subhead | 0,88 | 28 | Semibold |
| Phụ (gợi ý, chú thích) | Footnote | 0,76 | 24 | Regular |

Khoảng dòng theo Apple: tiêu đề ≈ 1,2, thân ≈ 1,3 (22 / 17), chữ nhỏ ≈ 1,35. Chỉ 2 font của theme (tiêu đề, thân).

So với mục 8.1: thang này gọn hơn (Tiêu đề Task 53 thay 64, thân 32 thay 36), bám tỉ lệ Apple; mục 8.2–8.6 (mật độ, nút "Chuẩn hóa chữ", chỉnh tay, dữ liệu) giữ nguyên.

## 10. Kịch bản chuẩn hóa (phiên 38, bản nháp để thảo luận)

Ý người dùng: không phải trang nào cũng chuẩn hóa theo vai trò. Trang chỉ có vài đối tượng (nút…) thì cỡ chữ theo **kích thước đối tượng chứa** (XS–XL) hoặc **tự do**. Cần bộ kịch bản để nhất quán trong toàn course, toàn trang.

### 10.1 Mô hình tham chiếu
- **PowerPoint / Keynote / Google Slides:** slide master có ô giữ chỗ (tiêu đề, thân) lấy kiểu từ theme; hộp chữ tự do không theo; "Autofit" co **cả ô** khi tràn.
- **Apple:** chữ trong văn bản dùng **text style** (vai trò); chữ trong điều khiển (nút) theo **cỡ điều khiển** (mini / small / regular / large), cỡ chữ đi kèm cỡ nút.
- **Figma:** chữ "Fixed / Auto height / Auto width"; cỡ chữ lấy từ text style của thư viện.

### 10.2 Ba chế độ cỡ chữ (mỗi chữ thuộc đúng một chế độ)
| Chế độ | Khi nào | Cỡ tính thế nào | Chuẩn hóa làm gì |
|---|---|---|---|
| **1. Theo vai trò** | chữ thuộc **dòng nội dung** của trang: Task, Note, phần trong card, slide dạng tài liệu | thang vai trò của course × mật độ trang | gán vai trò, đưa về thang, chọn mật độ |
| **2. Theo khung chứa** | chữ **gắn vào một khối có cỡ riêng**: Nút, chữ trên Hình, mặt Flashcard, ô màu / ô ảnh Quiz, nhãn icon, chip | XS / S / M / L / XL = tỉ lệ theo cạnh ngắn khối, rồi **bắt về bậc gần nhất của thang course** | đặt cỡ theo khối; các khối anh em cùng loại (hàng nút, các ô đáp án) cùng một cỡ = cỡ nhỏ nhất vừa mọi khối |
| **3. Tự do** | chữ trang trí, tiêu đề kiểu poster, một chữ lớn giữa slide | người soạn đặt | không đụng; chỉ báo nếu dưới 24 |

Điểm nhất quán chung: **mọi cỡ đều rơi vào bậc của một thang duy nhất của course** (24, 28, 30, 32, 38, 41, 53, 64, 96…), kể cả chế độ 2. Ba chế độ chỉ khác ở cách chọn bậc.

### 10.3 Ba tầng
- **Course:** một thang (theme `type.*`: gốc, hệ số vai trò, bậc), 2 font, sàn 24.
- **Trang** (slide / layer / Task / Task chung / Note): mật độ (chỉ áp chế độ 1); cùng vai trò cùng cỡ trong trang; anh em cùng loại cùng cỡ (chế độ 2).
- **Đối tượng:** chỉnh tay (chấm "chỉnh riêng"); chuẩn hóa hỏi giữ hay bỏ.

### 10.4 Nhận biết tự động
- **Loại trang:** Task, Task chung, Note, Script, Take note = trang tài liệu. Slide / layer thường: có Block dàn trang hoặc từ 3 chữ trở lên nối thành dòng đọc = trang tài liệu; còn lại = trang tự do (chữ chưa có vai trò giữ chế độ 3, nút ở chế độ 2).
- **Chế độ của chữ:** Text trong Block = 1; Nút, chữ trên Hình, phần "khối" của card (mặt Flashcard, ô màu, số lớn) = 2; Text tự do trên trang tự do = 3.
- **Vai trò** (chế độ 1): Text đầu tiên ở khối tiêu đề → Tiêu đề Task; Text nghiêng / khối "Lệnh" → Lệnh; Text trong Block nội dung → Thân; phần card theo tên phần (tiêu đề → Tiêu đề 2, mô tả → Thân, nhãn → Nhãn, Submit → Nút…).

### 10.5 Bảng kịch bản
| # | Tình huống | Chế độ | Kết quả chuẩn hóa |
|---|---|---|---|
| K1 | Task nhiều đối tượng (Text + card + Quiz) | 1 (+2 cho nút, ô) | vai trò + một mật độ cho cả Task; card trong Task theo mật độ Task |
| K2 | Task chung hiện khung nổi / ghim cạnh / thay khung | 1 | mật độ riêng tính theo bề rộng khung đang hiện (ghim hẹp thì co) |
| K3 | Slide thường: tiêu đề + 1–3 nút | 3 cho tiêu đề tự do / 2 cho nút | tiêu đề giữ (hoặc gán Tiêu đề lớn nếu người soạn chọn); hàng nút cùng cỡ theo khối |
| K4 | Nút đứng riêng | 2 | cỡ theo chiều cao nút, bắt về bậc |
| K5 | Chữ trên Hình, Flashcard, ô màu 2 × 2 | 2 | vừa khối, các ô cùng card cùng cỡ |
| K6 | Card đứng riêng (không trong Task) | 1 bên trong card | vai trò × hệ số cỡ card (`scale` hiện có = mật độ riêng của card) |
| K7 | Quiz đối tượng, FreeQuiz | 1 (câu hỏi, đáp án chữ) / 2 (ô đáp án, nút) | như K1 |
| K8 | Note, Script, Take note | 1 | vai trò; A− / A+ = mật độ của khung |
| K9 | Nhãn trong dòng ([1], (a), Task n) | theo chữ quanh nó | không cỡ riêng (em) |
| K10 | Chữ trang trí, WordArt | 3 | không đụng |
| K11 | Khung Link, menu Task, nút loa | giao diện vỏ | vào thang (bỏ px cứng) |
| K12 | Màn nhỏ khi dạy | cả trang | (để sau) mật độ cộng thêm theo màn |

### 10.6 Nút "Chuẩn hóa chữ": phạm vi
Đối tượng / Task / Bài học / Course. Ở mỗi phạm vi: nhận biết chế độ → (1) gán vai trò, (2) đặt cỡ theo khối + đồng cỡ anh em, (3) bỏ qua; rồi chọn mật độ để không tràn. Có chỉnh tay thì hỏi giữ / bỏ. Một bước hoàn tác.

## 11. Tự đánh giá kịch bản chuẩn hóa (phiên 38)

**Độ chuẩn so với Apple HIG: 6,8 / 10.** Đạt: dùng kiểu chữ có tên (9), 2 font (9), bỏ nét mảnh, thứ bậc bằng cỡ + đậm + màu (8). Chưa đạt: tỉ lệ lấy của iOS (màn cầm tay) trong khi bối cảnh chiếu gần tvOS, gốc 32 chọn tay (7); chưa có tracking theo cỡ, khoảng dòng mới xấp xỉ (6); mật độ co tuyến tính, còn Dynamic Type co phi tuyến (chữ lớn tăng ít hơn chữ nhỏ) (7); sàn 24 làm Lệnh, Thân, Phụ dồn về cùng 24 ở mức Rất gọn, phá thứ bậc (5); chưa xét tương phản của màu Lệnh, Phụ (5).

**Độ bao phủ tình huống: 6,3 / 10.** Đã có 12 kịch bản chính. Còn thiếu:
1. Cỡ riêng trong dòng của Text (`data-size`), chuẩn hóa giữ hay bỏ.
2. Text nhiều nội dung (tối đa 12): đo vừa theo nội dung dài nhất.
3. Chế độ khung Text (cố định / khít chiều cao / khít chiều rộng) với chế độ 1–2.
4. Hình bật Block (con là Text trên Hình) và phóng to Hình.
5. Task chung: mới vẽ "ghim cạnh"; chưa vẽ "khung nổi", "thay khung".
6. Trạng thái Quiz: thanh phản hồi, bảng điểm, Xem lại, trang câu hỏi "tự ngắt khi đầy" (đo lúc dạy) cùng lúc với mật độ.
7. Nội dung hiện dần (Flow, đối tượng ẩn lúc đầu, layer mở bằng trigger): đo mật độ khi đã hiện hết.
8. Đổi theme: Nunito và Inter cùng px nhưng độ cao chữ khác, cần hệ số theo font.
9. Tiếng Việt nhiều dấu: khoảng dòng tối thiểu.
10. Khung dọc 9:16, 3:4.
11. Mẫu của tôi, gói Task nhập từ course khác, dữ liệu cũ S/M/L/XL: hàm chuyển.
12. Script, Lesson plan, Take note khi dạy; đồng hồ; chữ trong thanh công cụ trình chiếu.
13. Từ dài không ngắt, chữ lẫn emoji.

**Chung: khoảng 6,5 / 10.** Khung ý tưởng (3 chế độ, 3 tầng, một thang) vững; thiếu chi tiết kỹ thuật và chưa kiểm bằng mắt trên máy chiếu thật.

**Việc để nâng lên ≥ 8:** chọn tỉ lệ theo tvOS (hoặc tỉ lệ giữa iOS và tvOS) và đo trên máy chiếu; mật độ co phi tuyến và sàn theo bậc (Phụ 24, Thân 26, Lệnh 25…) để không dồn bậc; tracking, khoảng dòng theo bảng Apple; hệ số theo font của theme; bổ sung kịch bản 1–13 ở trên vào bảng 10.5.

## 12. Bổ sung để nâng mọi tiêu chí lên 9 (phiên 38, đề xuất)

### 12.1 Độ chuẩn
| Tiêu chí (điểm hiện tại) | Bổ sung | Cách kiểm |
|---|---|---|
| Tỉ lệ thang (7) | Lấy **tvOS** (1920 × 1080, nhìn xa) làm chuẩn chính; tỉ lệ tvOS gần **1,25 mỗi bậc**. Gốc thân chữ tính từ **khoảng cách nhìn** theo chuẩn trình chiếu AVIXA DISCAS (ANSI/AVIXA V202.01): hàng cuối lớp / chiều cao màn → cỡ tối thiểu; chọn gốc 32 / 36 theo kết quả, ghi căn cứ | Bảng tính trong tài liệu; thử trên máy chiếu thật ở 2–3 phòng, đọc từ hàng cuối |
| Co theo mật độ (7) | Như Dynamic Type: **bảng cỡ cho từng mức** (Thoáng / Vừa / Gọn / Rất gọn) chứ không nhân đều; tiêu đề co ít hơn thân (ví dụ cỡ = gốc vai trò × d^α, α tiêu đề 0,6, thân 1) | Kiểm tự động: ở mọi mức, bậc trên ≥ 1,1 × bậc dưới |
| Cỡ tối thiểu (5) | **Sàn theo từng vai trò** (Phụ 24, Nhãn 24, Lệnh 25, Thân 26, Tiêu đề 3 30, Tiêu đề 2 33, Tiêu đề 1 40); hết mức Rất gọn vẫn không vừa thì **báo tràn**, không co thêm | Kiểm tự động: không chữ nào dưới sàn vai trò; thứ bậc đơn điệu |
| Khoảng dòng, khoảng cách chữ (6) | Bảng khoảng dòng theo vai trò (tiêu đề 1,15–1,2; thân ≥ 1,35 vì dấu tiếng Việt); khoảng cách chữ theo cỡ: dùng công thức "Dynamic Metrics" của Inter (tracking = a + b·e^(c·cỡ), cần kiểm số), font khác dùng bảng xấp xỉ | So ảnh chụp với Keynote / Apple; chuỗi kiểm "Ở Ẩ Ỡ Ợ Ừ" không chạm dòng trên |
| Font (9) | Thêm **cân chiều cao chữ x giữa các font** (CSS `font-size-adjust`), để Nunito / Inter / Lexend cùng cỡ thì nhìn cùng to | Đo chiều cao chữ x ở 3 theme lệch ≤ 3 % |
| Đậm (8) | Mỗi vai trò có **bản nhấn** (như Apple Emphasized); đậm map theo độ đậm font thật có | Panel có nút "Nhấn" thay chọn số đậm |
| Tương phản (5) | Màu Lệnh, Phụ, Nhãn đạt **≥ 4,5 : 1** trên nền thẻ và nền slide (WCAG AA), dùng cơ chế Auto màu đã có | Kiểm tự động qua mọi theme, bộ màu |

### 12.2 Độ bao phủ: thêm kịch bản K13–K28 vào bảng 10.5
| # | Tình huống | Quy tắc |
|---|---|---|
| K13 | Cỡ riêng trong dòng của Text (`data-size`) | Giữ dạng em (tỉ lệ so với dòng), giới hạn 0,8–1,5; chuẩn hóa hỏi "bỏ cỡ trong dòng" |
| K14 | Text nhiều nội dung (≤ 12) | Đo theo nội dung dài nhất; mọi nội dung cùng cỡ, chuyển không nhảy cỡ |
| K15 | Khung Text: cố định / khít cao / khít rộng | Khít cao: chế độ 1, khung theo chữ; cố định: phần dư tính vào tràn để chọn mật độ; khít rộng: không xuống dòng, coi như chế độ 2 |
| K16 | Hình bật Block, phóng to Hình | Text con theo chế độ 2 với khung Hình; phóng to là phóng hình học, không chuẩn hóa lại |
| K17 | Task chung "khung nổi", "thay khung" | Khung nổi: mật độ theo cỡ khung nổi; thay khung: như Task |
| K18 | Trạng thái Quiz (phản hồi, bảng điểm, Xem lại) | Phản hồi = Nhấn, chú thích = Phụ, điểm tổng = Số lớn; Xem lại dùng cùng cỡ câu |
| K19 | Trang câu hỏi "Tự ngắt khi đầy" | Chọn mật độ trước (theo câu dài nhất), rồi mới ngắt trang |
| K20 | Hiện dần (Flow, ẩn lúc đầu, layer mở bằng trigger) | Đo ở trạng thái **hiện hết**, để khi dạy chữ không đổi cỡ |
| K21 | Layer bật lên bằng trigger (popup) | Là trang riêng, mật độ riêng |
| K22 | Đổi theme, đổi bộ màu | Cân chiều cao chữ x (12.1), tính lại mật độ; chỉnh tay giữ nguyên |
| K23 | Khung dọc 9:16, 3:4 | Cùng thang (u theo cạnh ngắn); thêm điều kiện cột ≥ 20 ký tự thân, không đủ thì xuống mật độ |
| K24 | Dữ liệu cũ, Mẫu của tôi, gói Task nhập | Hàm chuyển S/M/L/XL → vai trò (bảng ánh xạ); mẫu và gói nhập chuẩn hóa khi chèn (có hỏi) |
| K25 | Lesson plan, Take note, Script, đồng hồ khi dạy | Gán vai trò; thanh công cụ trình chiếu là UI app (Soft Mono), ngoài phạm vi |
| K26 | Từ dài, emoji, chữ số | Không ngắt giữa từ (chỉ ngắt ở khoảng trắng); từ dài nhất không vừa thì xuống bậc / mật độ; emoji 1–1,2 em; số dùng tabular cho điểm, đồng hồ |
| K27 | Ảnh thu nhỏ, thư viện mẫu, Xem trước nhỏ | Vẽ đúng thang, không báo dưới ngưỡng |
| K28 | Card ảnh bố cục "phủ ảnh" (chữ trên ảnh) | Chế độ 2 với vùng chữ; nền mờ để đủ tương phản |

### 12.3 Nguyên tắc dữ liệu (để nhất quán với SPEC §7.3)
- Mật độ tự động là **giá trị suy ra, tính lúc vẽ, không lưu**; chỉ lưu khi người soạn chọn tay (`task.density`).
- Vai trò lưu ở `style.role`; cỡ chỉnh tay lưu như hiện tại (chấm "chỉnh riêng").

### 12.4 Kiểm thử tự động cho mọi kịch bản
Chạy trên 40 mẫu Task + 40 layer card + 4 màn: (1) không chữ nào dưới sàn vai trò; (2) thứ bậc đơn điệu trong trang; (3) không tràn, không cắt trong card; (4) không ngắt giữa từ; (5) anh em cùng loại cùng cỡ; (6) tương phản ≥ 4,5 : 1; (7) đổi theme thì chiều cao chữ x lệch ≤ 3 %.

### 12.5 Kiểm bằng mắt
Bảng so sánh (artifact "Kịch bản chuẩn hóa chữ") vẽ lại theo bản thang chốt; chiếu thật 1 bài mẫu, người dùng chấm từ hàng cuối.

## 13. Cỡ gốc theo khoảng cách nhìn: AVIXA DISCAS (phiên 38)

Nguồn: kết quả tìm kiếm về ANSI/INFOCOMM V202.01 (DISCAS) của AVIXA; trang gốc avixa.org bị chặn mạng ở phiên này, **chưa đọc văn bản chuẩn**.
- Mức "quyết định cơ bản" (đọc được chữ): **chiều cao phần tử ≥ người xa nhất ÷ 200**; %EH = chiều cao phần tử / chiều cao ảnh. Trang tính bên thứ ba ghi 3 % cho slide bài giảng. Người xa nhất ≤ 8 lần chiều cao ảnh khi xem thụ động. Mức phân tích (ADM): IH = độ phân giải × người xa nhất ÷ 3438.
- **Chưa rõ** "phần tử" là chiều cao chữ thường (x) hay chữ hoa: cần đọc bản chuẩn.

Tính cho lớp học (font Inter: x = 0,546 em, chữ hoa = 0,727 em):
| Phòng | Phần tử | Thân chữ nếu là chữ hoa | nếu là chữ x |
|---|---|---|---|
| TV 75", hàng cuối 7 m | 40 px | 56 | 74 |
| Máy chiếu 100", 8 m | 35 px | 48 | 64 |
| TV 65", 5 m | 33 px | 46 | 61 |
| Laptop 15,6", 0,6 m | 17 px | 23 | 31 |

Đối chiếu: PowerPoint khuyên thân ≥ 24 pt trên slide cao 540 pt = **48 px** ở khung 1080; quy tắc 10-20-30 là 30 pt = 60 px.

**Kết luận, sửa đề xuất mục 9.5:** gốc 32 (theo iOS / tvOS, vốn cho màn nhìn gần hoặc TV 2–3 người) **quá nhỏ cho lớp học chiếu**. Đề xuất **gốc 48**; tỉ lệ ~1,25 mỗi bậc (theo tvOS): Phụ 36 · Nhãn 40 · Lệnh 44 · Thân 48 · Tiêu đề 3 60 · Tiêu đề 2 72 · Tiêu đề 1 90 · Tiêu đề lớn 120 (ở mật độ Vừa). Sàn theo vai trò (24–48), co phi tuyến α 0,6–1. Thang Text cũ (S 33, M 50, L 87, XL 120) thực ra gần chuẩn trình chiếu; lỗi chính là card dùng 24.
- Đề xuất thêm: cỡ gốc là **cài đặt của course** ("Phòng học": chọn phòng mẫu hoặc nhập màn + hàng cuối, app gợi ý gốc theo DISCAS); app báo khi chữ dưới mức đọc được ở hàng cuối.
- Trang so sánh bản 2 (artifact "Kịch bản chuẩn hóa chữ") có bộ tính DISCAS, chọn gốc 32 / 40 / 48 / 56, và chạy thuật toán thật: chọn mật độ lớn nhất không tràn (tính cả card bên trong, không ngắt giữa từ), chọn cỡ chữ trong khối (≤ 0,45 chiều cao, vừa bề ngang), đồng cỡ anh em.

## 14. Chốt của người dùng (phiên 38)
- Mọi chữ chế độ 1 (vai trò) và chế độ 2 (theo khối, bắt về bậc) tính từ **một cỡ gốc**; chế độ 3 (tự do) không theo gốc.
- Cỡ gốc là lựa chọn ở **cài đặt theme của course** (32 / 40 / 48 / 56); người dùng tự chọn cho từng course.
- **Mặc định 32.** Ghi chú: thấp hơn mức DISCAS / PowerPoint (≈ 48) cho lớp chiếu xa; hợp màn gần, nội dung dày. Đề nghị kèm: gợi ý "Phòng học" (DISCAS) đặt cạnh ô chọn, chỉ gợi ý, không tự đổi.
- Thang ở gốc 32, mật độ Vừa: Phụ 24 · Nhãn 27 · Lệnh 29 · Thân 32 · Tiêu đề 3 40 · Tiêu đề 2 48 · Tiêu đề 1 60 · Tiêu đề lớn 80. Sàn theo vai trò giữ như mục 12.1 (Phụ 24 … Tiêu đề 1 40).
