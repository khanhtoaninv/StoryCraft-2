# Kế hoạch code đợt dùng thử theo đối tượng (Nhóm 0, A, B, C)

Trạng thái: **đã duyệt (người dùng trả lời "ok", 16/11/2026, phiên 14): chấp nhận cả 12 điểm ở mục 5 theo đề nghị**. **Đã code cả 5 đợt ở bản `0.7.13`** (một lệnh "code tất cả đi"); đã chạy test: xanh (đơn vị 364/364, trình duyệt 411/411).

**Nguồn:**
- `docs/Y-KIEN-DUNG-THU.md`: chữ người dùng viết, cùng 10 điểm đã chốt.
- 15 ảnh trong doc gốc (đã xem hết ở phiên 14).
- Ảnh chụp bản 0.7.12 đang chạy (kiểm bằng hình ảnh ở phiên 14).

Doc gốc không có ý kiến mới sau rev 5386.

**Quy ước:**
- Mã việc dạng `A1-03`, nghĩa là ý thứ 3 của mục A1.
- Cột "Nguồn" trỏ về câu người dùng viết.
- Dấu ★ đánh dấu chỗ Claude hiểu hoặc tự quyết, cần người dùng xác nhận ở mục 5.

## 1. Hiện trạng đã kiểm (mã và ảnh chụp bản 0.7.12)

**Ô số, công tắc, Panel**
- Ô số `NumberField` (`src/ui/fields.tsx`) có 49 chỗ dùng. Có nút "↔" phía trước ô và đơn vị nằm ngoài ô. Chưa có tam giác.
- Ẩn lúc đầu và Khóa là hai công tắc trên hai hàng riêng.
- Hàng Thứ tự và Thao tác là nút chữ.
- **Panel tràn mép phải** ở mọi đối tượng: nút "Dưới cùng" và hàng "Nhấn mạnh / Xem thử" bị cắt (thấy trên ảnh chụp).

**Text**
- Ô nhập nằm trên dãy `[Nội dung 1] × [Nội dung 2]`.
- Thanh `‹ Nội dung 1 · 1/2 ›` nằm giữa (ảnh A1).
- Âm thanh dùng luật "âm 1 dùng chung, từ âm 2 thì âm n đi với nội dung n". Mục này có thêm khối Script (khóa OpenAI, Tạo script, Nhập script, Thêm âm 2) và "Biểu tượng media" (4 góc).
- Quick menu Text: Cỡ, Căn, Màu, Co khít chữ, **Nền**, ⋯.

**Mặc định khi tạo**
- Hình: tỉ lệ "Tự do"; nhãn đầu là "Hình 0".
- Line: dày 4.
- Audio, Icon, Icon Note: cỡ M (96). Video 171 × 96, nền tối.
- Icon: viền 0.
- Icon Note: dùng chung thư viện biểu tượng với Icon.
- Nút: Màu chữ nằm trên Nền; chưa có Màu viền, Màu bóng.

**Block**
- Thực đơn chèn có 9 mẫu, gồm cả Hàng 2 ô và Lưới 3 × 2.
- Mặc định: lề 20, khoảng cách 20.
- Panel có mục Âm thanh, mục "Mẫu của tôi" riêng và mục Kiểu thu gọn.
- Quick menu: Ngang, Căn, + Thêm cột, Đặt lại khoảng cách lề, Nền, Lưu vào Mẫu của tôi, ⋯ (ảnh B1).

**Nhóm**
- Quick menu: Căn, Nhóm lại, Gói vào Block, ⋯ (ảnh B3).

**Card**
- Content Card: bật phần Ảnh nhưng màn thao tác không có khung (ảnh C1).
- Nút loa nằm cao hơn nhãn "Animal".
- Bấm nút loa thì Panel không có cấp riêng; mục Âm thanh nằm cuối Panel card.
- Quiz Card: bật Nội dung chung và Media nhưng màn thao tác không có khung (2 ảnh C2).
- Ô đáp án dùng chung biến nền và viền với khung card.

**Quiz đối tượng**
- Khoảng cách mặc định 12.
- "Nội dung đáp án" là ô sổ "Theo mẫu"; đáp án là danh sách chữ hoặc emoji (ảnh C3).

**Đặc tả đang ngược ý người dùng**
- §4.3: "phần chưa có nội dung không hiện khung trên màn thao tác và khi dạy" (ngược C1-01, C2-01).
- §8.5: "mục Âm thanh ở cấp card giữ nguyên" (ngược C1-03).

## 2. Nguyên tắc thực hiện

**Giá trị mặc định**
- Mọi giá trị mặc định mới đi qua `themeDefaults` hoặc `makeObject`; không mã cứng.
- Phần nhìn đổi theo theme (nền, viền, bóng của Video và Icon): đối tượng cũ chưa chỉnh riêng cũng đổi.
- Cỡ và tỉ lệ (cỡ S, Hình 4:3, Line dày 1, lề Block 0): chỉ áp cho đối tượng **mới tạo** (★ Q7).

**Điều khiển dùng chung**
- Ô số, ô tích, hàng `[ô tích][số][màu]`, nút icon có chú thích đều đặt ở `src/ui/fields.tsx`. Panel chỉ gọi.
- Text là mẫu Panel cho mọi khối.

**Dữ liệu**
- Mọi thay đổi dữ liệu đi qua `edit` và hoàn tác được. Xóa vẫn hỏi.
- Khóa mới trong dữ liệu: `style.shadowColor`, `style.fillImage`, kiểu đáp án của Quiz Card, nội dung và kiểu của Quiz đối tượng.
- Khi thêm khóa mới:
  - Cập nhật `docs/schema/course.schema.json`.
  - Tăng `formatVersion` lên 5, làm một lần ở đợt 1.
  - Viết hàm chuyển 4 → 5.
  - Ghi vào nhật ký.

**Phiên bản và kiểm**
- Mỗi đợt là một lệnh "code": tăng `0.7.n` và hiện số này trên thanh trên.
- Viết sẵn kiểm (đơn vị và trình duyệt) cho từng mã việc, nhưng chưa chạy cho tới khi có lệnh "chạy test".

## 3. Việc theo mã

### Nhóm 0 · Chung
| Mã | Nguồn (người dùng) | Việc |
|---|---|---|
| 0-01 | 0.1 Lề trang 30 bốn phía, các lề bắt dính khi di chuyển | Thêm 4 đường bắt dính x = 30, W − 30, y = 30, H − 30. Khi kéo đối tượng tới gần thì hiện đường dẫn mờ. |
| 0-02 | 0.1 "Sau này" menu dọc trái, phải và nút ✕ của Task bám lề | ★ Chưa làm ở đợt này; ghi lại để làm cùng Nhóm D (Layer bài học, Task). |
| 0-03 | 0.2 và chốt 1: ô số có hai tam giác trong ô, đơn vị trong ô màu nhạt, ngay hàng thẳng lối; áp **mọi ô số trong app** | Làm lại `NumberField` cho cả 49 chỗ dùng (chi tiết ở hai dòng sau). |
| | (tiếp 0-03) Cách hiện | Tam giác ▲▼ đặt cuối ô; bấm giữ thì lặp. Nhãn ngắn (X, Y, W, H) và đơn vị (px, °, %) nằm trong ô, màu nhạt. Bỏ nút "↔". |
| | (tiếp 0-03) Giữ nguyên và căn hàng | Vẫn kéo được trên nhãn; giữ phím mũi tên và Shift. Mọi ô số cao bằng nhau; mép trái và mép phải thẳng với các nhóm nút (S, M, L, XL). |
| 0-04 | 0.3 Icon khi tạo có cỡ S | Audio, Icon, Icon Note mới tạo: 64. Video mới tạo: 114 × 64. |
| 0-05 | 0.4 Mọi đối tượng có bóng có ô màu bóng | Thêm khóa `style.shadowColor`. Hàng Bóng mẫu: `[Không][Nhẹ][Đặc] [màu ▼]` (theo ví dụ A9). Áp cho Text, Hình, Nút, Audio, Video, Icon, Icon Note, Block, card. Chưa làm chế độ màu tự động. |
| 0-06 | A1 và chốt 2: công thức viền, bo dùng chung (người dùng đã duyệt) | Tệp mới `src/core/autoStyle.ts`. Gọi s là cạnh ngắn: bo = clamp(round(s × 0.12), 4, 48), không vượt s / 2; viền = clamp(round(s / 80), 2, 6). Có kiểm đơn vị. |
| 0-07 | A1 "ô tích thay công tắc… áp dụng cho mọi khối" | Thêm `CheckField` dùng chung. Khóa đưa lên cùng hàng Ẩn lúc đầu, cả hai là ô tích, áp mọi khối. Viền, Bo góc dùng ô tích (A1-07). ★ Q1: các công tắc khác giữ nguyên. |
| 0-08 | A1-2, A5 "các hàng không dính nhau, khoảng hở nhất quán" | Dùng một biến khoảng hở hàng cho mọi mục Panel. Rà Audio, Thứ tự, Thao tác. |
| 0-09 | (thấy khi kiểm ảnh) "ngay hàng thẳng lối" | Sửa tràn mép phải Panel: hàng Thứ tự, hàng Nhấn mạnh / Xem thử. |

### Nhóm A · Đối tượng đơn

**A1 Text (mẫu cho các khối khác)**
| Mã | Nguồn | Việc |
|---|---|---|
| A1-01 | A1.1 đổi tên | "Nội dung 1, 2" → **Text 1, 2**; "Biểu tượng media" → **Vị trí** (chọn 4 góc của nút loa). |
| A1-02 | A1.1 bố cục mục Text | Thứ tự từ trên xuống: `‹ Text x/y ›`, `[Text 1] × [Text 2] … [+ Text]`, ô nhập, Audio `[Tải lên] [Tạo âm]`, Vị trí. |
| A1-03 | A1.1 "Âm thanh của nội dung nào đi cùng nội dung đó" | Mỗi Text có âm riêng; Panel chỉ hiện âm của Text đang chọn. ★ Q13: bỏ luật "âm 1 dùng chung"? Giữ khối Script trong mục Audio? |
| A1-04 | A1.1 hàng Thứ tự và Thao tác (ảnh) | Hàng Thứ tự 4 ô icon (Trên cùng, Lên, Xuống, Dưới cùng); hàng Thao tác 2 ô icon (Nhân bản, Xóa). Chia đều, thẳng hai mép; rê chuột thì hiện tên. |
| A1-05 | A1.1 hàng Xoay (ảnh) | Dùng ô số mới; dấu ° nằm trong ô; ô kéo dài tới mép phải như hàng X, Y. |
| A1-06 | A1.1 X, Y, W, H (ảnh) | Nhãn nằm trong ô; hai nhóm Vị trí và Kích thước chia đều; mép trái thẳng với nhóm S, M, L, XL. |
| A1-07 | A1.1 Viền, Bo góc | Viền `[☐][số][màu ▼]`; Bo `[☐][số]`. Với Text: mặc định không tích. Không tích: ô số mờ, vẫn hiện số của công thức. Tích: đặt số theo công thức, nhập đè được. Mỗi lần bật hoặc tắt đều về số của công thức. ★ Q10: các khối mà theme đã có viền, bo. |
| A1-08 | A1.1 Cỡ riêng | Dùng ô số mới: "px" nằm sau số, tam giác trong ô, mép thẳng với nhóm S, M, L, XL. |
| A1-09 | A1.3 Quick menu (ảnh) | Thứ tự: Text x/y, Cỡ, Căn, Màu, Co khít, + Audio (chi tiết ở dòng sau). Nền không có trong danh sách người dùng: ★ Q11 đưa vào ⋯. |
| | (tiếp A1-09) Chi tiết từng nút | Text x/y: có 1 Text thì hiện "+ Text"; nhiều Text thì hiện `‹ Text x/y ▼ ›`, mở danh sách, "+ Text" ở cuối. Căn: icon, mặc định trái. Màu: icon vẽ màu hiện tại. Co khít: icon co dọc như ở Panel. + Audio: mở hộp tải audio. |

**A2 Hình**
| Mã | Nguồn | Việc |
|---|---|---|
| A2-01 | A2.1 Panel | Áp A1; `‹ Hình x/y ›` lên đầu; dãy tên **Hình 1, Hình 2, + Hình**, không còn "Hình 0". |
| A2-02 | A2.2 và chốt 3: mặc định 4:3, áp cho Hình mới | Hình mới tạo có `img.ratio = 4:3`. ★ Q4: Hình Tròn vẫn 1:1. |
| A2-03 | A2.2 Quick menu icon hóa | Màu: chấm màu hiện tại. Khung: chữ "a:b" của tỉ lệ hiện tại. Dạng: icon của dạng đang dùng. Ba nút thêm: `+ [icon ô hình]`, `+ Text`, `+ [icon loa]`. |

**A3–A5**
| Mã | Nguồn | Việc |
|---|---|---|
| A3-01 | A3.1 | Line mới tạo dày 1; thang chọn 1–9 ở cả Panel và quick menu. Ô nhập kẹp trong 1–9. |
| A3-02 | A3.2 | Panel Line áp A1 (ô số, ô tích, khoảng hàng). |
| A4 | Không có ý kiến | Không đổi. |
| A5-01 | A5.1 | Khoảng hở hàng của Panel Audio (0-08). Audio mới tạo cỡ S (0-04). |

**A6–A8**
| Mã | Nguồn | Việc |
|---|---|---|
| A6-01 | A6.1 và chốt 4 | Video mới: cỡ S, nền trắng (`card`), viền đen (`ink`) mảnh, bóng nhẹ, nút play đỏ (lấy từ token theme), bỏ vòng tròn đỏ. |
| A6-02 | A6.2 | Panel Video áp A1. |
| A7-01 | A7.1 và chốt 4 | Icon mới: cỡ S, nền trắng, viền đen mảnh, bóng nhẹ (như Audio). |
| A7-02 | A7.2 | Panel Icon như Panel Audio. "Biểu tượng" thành một ô sổ: hiện biểu tượng đang dùng; bấm thì mở lưới thư viện để chọn. |
| A8-01 | A8.1, A8.2 | Icon Note: mặc định như A7-01; không có ô chọn biểu tượng. |
| A8-02 | A8.3 | Chữ trong khung Note khi bấm lần 1: nhỏ hơn 2 cấp (★ Q5). |
| A8-03 | A8.4 (ảnh Panel Note) | Panel Note áp A1. Các nút chữ "+ Ảnh", "+", "+ Đường kẻ", "+ Bảng", "+ Video", "+ Link video", "+ Audio" thành nút icon SVG có chú thích. |

**A9, A10**
| Mã | Nguồn | Việc |
|---|---|---|
| A9-01 | A9.1 (ảnh) | Cỡ S, M, L, XL đổi cả kích thước (w, h) và cỡ chữ; vẫn giữ Cỡ riêng. |
| A9-02 | A9.1 | Thứ tự: Nền, Màu chữ, Viền `[số][màu ▼]`, Bóng `[Không][Nhẹ][Đặc][màu ▼]`. |
| A9-03 | A9.1 phần Nội dung | `‹ Nút x/y ›`, `[Nút 1] [Nút 2] [+ Nút]`, Âm thanh. |
| A9-04 | A9.2 | Giữ các nút quick menu hiện có, đổi sang icon kèm chú thích khi rê chuột. |
| A10-01 | A10.1 | Panel Hotspot áp A1, bỏ phần không áp dụng. |

### Nhóm B · Block, Nhóm, Chọn nhiều
| Mã | Nguồn | Việc |
|---|---|---|
| B1-01 | B1.1 và chốt 5 | Thực đơn chèn Block còn đúng 7 mục: Trống, 1 cột, 2 cột, 3 cột, Lưới, Ảnh – Chữ, Danh sách. Bỏ Hàng 2 ô; gộp Lưới 2 × 2 và 3 × 2 thành "Lưới" (mặc định 2 × 2, chỉnh số hàng, cột trong Panel). |
| B1-02 | B1.2, B2.1 và chốt 7 | Mọi Block (mẹ và con), mọi mẫu: lề 0, khoảng cách 20. Block cũ giữ số đang có. Nút "đặt lại" và dấu "đã chỉnh riêng" so với 0 / 20. ★ Q8: Block gốc của Task mới. |
| B1-03 | B1.3 | Panel Block áp A1. |
| B1-04 | B1.4 | Bỏ Âm thanh của Block: không còn mục Âm thanh, không còn nút loa. Âm của Block cũ giữ trong tệp nhưng không phát. |
| B1-05 | B1.5 | Mục Kiểu (chi tiết ở dòng sau). Ảnh nền lưu ở khóa mới `style.fillImage`. |
| | (tiếp B1-05) Các hàng của Kiểu | Nền: bảng màu có thêm "Tải ảnh lên". Viền `[☐][số][màu]`. Bo `[☐][số]`. Bóng `[loại][màu]`. |
| B1-06 | B1.6 (2 ảnh) và chốt 6 | Quick menu `[Ngang] [Căn] [+ Cột] [+ Hàng] [Khoảng cách ▼]`, chi tiết ở dòng sau. ★ Q12: "+ Hàng" ở Block flex. |
| | (tiếp B1-06) Chi tiết | Khoảng cách hiện số đang dùng; mở ô số kèm nút đặt lại. Bỏ khỏi menu "Đặt lại khoảng cách, lề" và "Nền". "Lưu vào Mẫu của tôi" chuyển vào ⋯. Mục "Mẫu của tôi" trong Panel giữ nguyên. |
| B3-01 | B3.1 (ảnh), chốt B3 / B4 và chốt 8 | Quick menu `[Căn] [Nhóm / Bỏ nhóm] [Đồng dạng] [Đồng cỡ] [Gói vào Block]`, icon hóa tối đa. Đồng dạng chép hình dạng, viền, bóng và màu (chi tiết ở dòng sau). |
| | (tiếp B3-01) Đồng dạng | Chép từ đối tượng chọn đầu tiên (★) sang các đối tượng còn lại: bo, viền, màu viền, bóng, màu bóng, nền, màu chữ, dạng chữ nhật hay tròn. |
| B4-01 | B4 và chốt B3 / B4 | Cùng menu B3-01 cho chọn nhiều đối tượng. Với nhóm: chỉ hiện các nút dùng được cho nhóm. |

### Nhóm C · Card và Quiz
| Mã | Nguồn | Việc |
|---|---|---|
| C1-01 | C1.1 (ảnh) | Content Card: phần Ảnh bật thì khung hiện trên **màn thao tác** dù chưa có ảnh. Cũng áp cho các phần cùng loại (video, ảnh cột, mặt Flashcard). Khi dạy, phần rỗng vẫn ẩn. Phải sửa SPEC §4.3. |
| C1-02 | C1.1 (ảnh) | Tâm nút loa thẳng hàng ngang với tâm nhãn "Animal". |
| C1-03 | C1.2 (ảnh) | Gom mọi thứ về âm (tệp, Tạo âm, Script, Vị trí) vào một cấp breadcrumb **Âm thanh**. Bấm nút loa trên màn thao tác hoặc mục âm thanh trong Panel đều tới cấp này. Thân Panel card bỏ mục Âm thanh ở cuối. Phải sửa SPEC §8.5. |
| C2-01 | C2.1 (2 ảnh) và chốt 9 | Quiz Card: phần nào bật ở mục Phần thì khung phần đó hiện trên màn thao tác; bấm vào phần nào cũng mở cấp breadcrumb của phần đó. |
| | (tiếp C2-01) Nội dung chung | Mặc định có một khung hình; có text hoặc audio thì hiện thêm text và nút audio riêng. Phải sửa SPEC §4.3. |
| C2-02 | C2.2 | Tách kiểu card và kiểu đáp án. Kiểu card: nền, viền, bo (bóng). Kiểu đáp án: nền, viền, bo, theo theme và chỉnh riêng được. Ca kiểm: Đúng / Sai, bỏ nền và viền card thì ô Đúng, Sai vẫn giữ nền, viền. |
| C3-01 | C3.1 (ảnh) | Mọi loại Quiz đối tượng: khoảng cách mặc định 20. |
| C3-02 | C3.2 và chốt 10 | Bảng chọn nội dung, chỉ ô loại đáp án là ô sổ (2 hàng ở dòng sau). Áp Chọn một, Chọn nhiều (★ Q2b). |
| | (tiếp C3-02) Hai hàng | Câu hỏi: `[☐ Text] [☐ Audio]`, chọn một hoặc cả hai. Đáp án: `[Ảnh / Video / Audio / None ▼] [☐ Text]`, mặc định Ảnh + Text. |
| C3-03 | C3.2 Nhập liệu | Câu hỏi `[ô text] [icon audio] [Tải lên]`. Mỗi đáp án `[ô text] [icon ảnh / video / audio] [Tải lên] [×]`. Có nút "Thêm câu" (★ Q2a). |
| C3-04 | C3.2 Trình bày: câu hỏi | Audio (nếu có) trước, rồi Text. |
| C3-05 | C3.2 Trình bày: đáp án Ảnh, Video | Khung 4:3. Không text: chỉ khung ảnh. Có text: ảnh và text chung một khung đáp án, ảnh trên, text dưới; lề trên, trái, phải của ảnh trùng lề khung. |
| C3-06 | C3.2 Trình bày: đáp án Audio, Text | Audio: nút cỡ M. Không text: chỉ nút. Có text: Audio trên, Text dưới, chung một khung. Chỉ có text: hiện bình thường. ★ Q6: bấm Play hay chọn đáp án. |
| C3-07 | C3.2 Kiểu | Khối đáp án A, B, C: màu nền (mặc định theo theme, chọn được màu khác); viền và bo chỉ có ô tích, mặc định có. |

## 4. Chia đợt code
Mỗi đợt là một lệnh "code"; xong đợt thì dừng, chờ lệnh "chạy test".

| Đợt | Mã việc | Phụ thuộc | Rủi ro chính |
|---|---|---|---|
| 1 · Nền chung | 0-01, 0-03, 0-05, 0-06, 0-07, 0-08, 0-09; schema và `formatVersion` 5 | Không | 49 ô số; nhiều ca kiểm e2e chạm ô số và công tắc Khóa / Ẩn |
| 2 · Đối tượng đơn | 0-04, A1 → A10 | Đợt 1 | Ca kiểm đổi tên ("Text n", "Hình n", nút thứ tự) |
| 3 · Block, Nhóm, Chọn nhiều | B1 → B4 | Đợt 1, 2 | Lề 0 làm lệch các ca kiểm dựng bằng Block |
| 4 · Card | C1, C2 | Đợt 1 | Cấp Panel card và Esc (đã phức tạp từ 7.7) |
| 5 · Quiz đối tượng | C3 | Đợt 1, 4 | Mô hình đáp án mới; dữ liệu cũ; Video / Audio trong ô đáp án |

Mỗi đợt cập nhật thêm:
- `docs/QUICK-MENU.md` và `docs/KIEM-THU-TAY-*`.
- Nhật ký.
- Mục "Kiểm tra lại các điều chỉnh đã code" trong doc dùng thử.

**Sửa đặc tả**
- Đã sửa ở phiên 14, theo cho phép của người dùng: §4.3 về khung của phần đang bật trên màn thao tác (C1-01, C2-01).
- Sửa khi code đợt tương ứng:
  - §3, §9: ô số, ô tích, viền và bo có ô tích cùng công thức, màu bóng; mặc định cỡ S, Video, Icon, Hình 4:3, Line 1.
  - §2.9: lề Block 0, bỏ âm Block.
  - §8.5: cấp Âm thanh của card.
  - §5.2: Quiz đối tượng.
  - §2.1: `formatVersion` 5.

## 5. Điểm cần người dùng chốt trước khi code
Mỗi câu có một đề nghị. Nếu anh/chị không có ý kiến khác, tôi làm theo đề nghị.

1. **Q1 · Ô tích:** chỉ thay công tắc ở Khóa, Ẩn lúc đầu, Viền, Bo. Các công tắc khác (Xuống dòng, Khung tròn, công tắc phần của card…) giữ nguyên.
2. **Q2 · Quiz đối tượng:**
   - (a) "Thêm câu" hiểu là **thêm đáp án**, vì Quiz đối tượng chỉ có một câu hỏi.
   - (b) Bảng chọn nội dung áp cho Chọn một và Chọn nhiều. Kéo thả, Nhập chữ, Vùng bấm giữ như cũ.
3. **Q4 · Hình Tròn:** giữ 1:1, không theo 4:3.
4. **Q5 · Chữ Note:** lùi hai bậc trên thang cỡ chữ của theme so với cỡ hiện tại.
5. **Q6 · Đáp án có Video / Audio:** bấm nút Play hoặc loa thì phát; bấm chỗ khác trong ô thì chọn đáp án.
6. **Q7 · Áp cho đối tượng cũ:** nền, viền, bóng mới của Video và Icon áp cả cho đối tượng cũ chưa chỉnh riêng. Cỡ S, Hình 4:3, Line 1, lề Block 0 chỉ áp cho đối tượng mới.
7. **Q8 · Block gốc của Task mới:** lề cũng là 0.
8. **Q10 · Ô tích Viền / Bo ở khối mà theme đã có số** (Hình bo 28, Nút bo 55, Audio viền 2): khi tạo mới, ô tích đã bật và giữ số của theme. Chỉ khi người dùng tắt rồi bật lại thì mới đặt số theo công thức.
9. **Q11 · Nút Nền trong quick menu Text:** chuyển vào ⋯ (không có trong danh sách anh/chị liệt kê).
10. **Q12 · "+ Hàng" ở Block flex:** Lưới hiện cả "+ Cột" và "+ Hàng". Block Ngang chỉ hiện "+ Cột"; Block Dọc chỉ hiện "+ Hàng". Cả hai đều thêm một ô con.
11. **Q13 · Âm của Text:** bỏ luật "âm 1 dùng chung". Text nào chưa có âm thì không phát âm. Khối Script (OpenAI) giữ trong mục Audio của từng Text.
12. **Đồng dạng (B3-01):** lấy đối tượng **chọn đầu tiên** làm mẫu.
