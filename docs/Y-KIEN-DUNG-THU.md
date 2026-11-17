# Ý kiến dùng thử theo từng đối tượng (bản chụp từ doc)

- **Doc gốc (nơi người dùng nhập, KHÔNG tạo lại):** https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr
- **Đồng bộ lần 7 (17/11/2026):** chép nội dung nhóm D1–I6 và J từ doc gốc (rev lớn nhất vẫn 5675, không có ý kiến mới có chữ).Chưa có K, L trong doc.
- **Đồng bộ lần 6 (17/11/2026):** đọc doc gốc; rev lớn nhất trong doc là **5675**, không có đoạn nào rev > 5675, nên không có ý kiến mới. Bản chụp không đổi. Mục "Kiểm tra lại các điều chỉnh đã code" vẫn ghi "chưa có mục nào" (các bản 0.7.13–0.7.20 chưa được liệt kê để kiểm trong doc). Lần sau đọc từ rev **5675**.
- **Đồng bộ lần 5 (17/11/2026):** đọc từ rev 5386 đến rev **5675**. Không có ý kiến mới có chữ. Thay đổi: thêm một mục "Ý kiến:" trống (rev 5675, chưa rõ thuộc mục nào); xóa một dòng "1/ Khung bài học mặc đinh" (rev 5675; nội dung dòng này không có trong bản chụp, không khôi phục được từ doc đang đọc) và vài khối trống. Chưa nhập gì thêm.
- **Đồng bộ lần 4:** 16/11/2026, đọc đến rev **5386** của doc; không có ý kiến mới trong doc (rev 5386 là mục "Kiểm tra lại các điều chỉnh đã code" do Claude thêm). Chỉ chốt câu hỏi B3 / B4: áp cho cả hai. Lần sau đọc từ rev 5386.
- **Đồng bộ lần 3:** đọc đến rev **5385** của doc (lần 1: rev 5274; lần 2: rev 5375). Lần 2 thêm: C2 mục 2 (Kiểu). Lần 3 thêm: A4 và B4 ghi "không có ý kiến"; C3 chỉ thêm một dấu chấm (có vẻ đã nhập xong).
- **Phạm vi đã nhập:** Nhóm 0 (chung), A1–A10, B1–B4, C1–C3. Chưa nhập: nhóm D đến J.
- **Trạng thái xử lý:** kế hoạch `docs/KE-HOACH-DUNG-THU.md` đã duyệt; **đã code ở bản `0.7.13`** (Nhóm 0, A, B, C), đã chạy test: xanh (đơn vị 364/364, trình duyệt 411/411). Công thức viền / bo đã được duyệt ("đồng ý các đề xuất", 16/11/2026).
- Đã xem 15 ảnh `[ảnh]` trong doc (phiên 14); nội dung ảnh ghi vào kế hoạch mục 1.
- Mã việc dạng `A1-01`: đã gán trong kế hoạch.

## Nhóm 0. Chung (áp dụng cho nhiều đối tượng)

1. **Trang và lề.** Lề trang 1920×1080: trên, dưới, trái, phải = 30. Sau này ở trang như Layer bài học: menu dọc trái bám sát lề trái của trang; menu dọc phải bám sát lề phải; nút ✕ của Task bám sát lề trên. Các lề có thể bắt dính khi di chuyển đối tượng.
2. **Ô chỉ số.** Ô có chỉnh chỉ số không dùng nút ↔ ở phía trước, mà dùng 2 nút tam giác (tăng / giảm) đặt trong cùng ô số liệu, vừa tiết kiệm chỗ vừa gọn. Chỉ số có đơn vị đặc biệt (px, độ °, %) thì đặt đơn vị phía sau số, trong cùng ô, chữ mờ nhạt, chủ yếu để người dùng biết nó là gì. Mọi thứ cần được ngay hàng thẳng lối.
3. **Icon.** Mặc định các icon khi tạo có cỡ S.
4. **Bóng.** Tất cả đối tượng có bóng thì có thêm ô màu cho bóng (chế độ tự động màu sẽ bàn sau).

## A1. Text

1. **Panel.**
   - Các nút [Nội dung 1] × [Nội dung 2]… phải đặt lên trên cùng, trên cả ô nội dung; âm thanh của nội dung nào đi cùng nội dung đó. Đổi tên "Nội dung 1, 2" thành **Text 1, 2**.
   - Bố cục đề xuất: `< Text x/y >` · `[Text 1] × [Text 2] …` · Text · `[Ô nhập text]` · Audio `[Tải lên]` `[Tạo âm]`. "Biểu tượng media" đổi thành **Vị trí**. `[ảnh]`
   - Hàng Trên cùng, Dưới cùng, Nhân bản, Xóa đổi thành icon trong các ô chữ nhật cho cùng UI tổng thể (hàng thứ tự 4 ô, hàng thao tác 2 ô); chia đều và căn lề trái, phải cho đẹp. `[ảnh]`
   - Hàng xoay: đưa biểu tượng độ vào cạnh số 0 (màu nhạt); thay nút chỉnh ngang bằng 2 nút tam giác tăng giảm đặt ở cuối ô; kéo dài ô chỉ số bằng mép phải của hàng trên.
   - Bổ sung 2 nút tam giác tăng giảm vào các ô X, Y, W, H. Kéo dài và chia đều nhóm ô vị trí, kích thước sao cho mép trái bằng mép trái chung của các nhóm Icon khác (S, M, L, XL); đưa nhãn X, Y, W, H vào trong ô chỉ số (màu nhạt).
   - Đưa hàng Khóa lên cùng hàng Ẩn lúc đầu; thay công tắc gạt bằng ô tích. Cách chỉnh này áp dụng cho mọi khối khác. `[ảnh]`
   - Dòng Cỡ riêng: đưa px vào sau số, thay nút kéo ngang bằng tam giác tăng giảm đặt trong ô, kéo dài ô chỉ số cho bằng mép với các nhóm icon khác.
   - Viền và bo góc: thêm ô tích. Mặc định với Text là không tích. Chỉ số viền và bo góc có cơ chế tính tự động theo kích thước (cần lập công thức tự động để áp dụng cho các khối khác trong app). Không tích thì ô chỉ số bị vô hiệu (vẫn có số); tích thì hiện chỉ số mặc định theo công thức (mỗi lần tắt / bật đều đưa về mặc định) và người dùng nhập thêm được.
   - Bổ sung nhóm nút tam giác tăng giảm vào trong ô.
2. **Khoảng cách các hàng trong panel.** Các hàng không dính vào nhau; khoảng hở giữa các hàng có nội dung nhất quán.
3. **Quick menu.** `[ảnh]` Danh sách: `[Text x/y]` (chỉ có 1 text thì hiện "+ Text"; có nhiều thì `< Text x/y ▼ >` bấm để chọn text, và có "+ Text" dưới cùng) · `[Cỡ]` · `[Căn]` (thể hiện bằng icon, mặc định căn lề trái) · `[Màu]` (icon là màu hiện tại) · `[Co khít chữ]` (icon co dọc như trong panel) · `[+ Audio]` (bấm để tải audio).

## A2. Hình

1. **Panel.** Điều chỉnh giống khối Text: đưa `< Hình x/y >` lên đầu; ký hiệu "Hình 0, + Hình" đổi thành **Hình 1, Hình 2, + Hình** (không dùng "Hình 0", cho nhất quán với Text 1, 2…).
2. **Quick menu.** Thứ nhất: icon hóa tối đa các biểu thị thao tác.
   - Màu: hiện luôn màu hiện tại, bấm ra bảng màu.
   - Khung: hiện tỉ lệ khung hiện tại (a:b), mặc định 4:3.
   - Chữ nhật / tròn: hiện luôn dạng hình hiện tại.
   - "+ Hình": ghi `+ [icon ô hình]`. "+ Thêm chữ": `+ Text`. "+ Audio": `+ icon loa`.

## A3. Line

1. Mặc định độ dày là 1; các thang gồm 1–9.
2. Panel: chỉnh như cách điều chỉnh các khối trên.

## A4. Nền (tấm che)

Người dùng ghi: không có ý kiến.

## A5. Audio

1. Điều chỉnh khoảng cách giữa các hạng mục trong panel để đồng bộ nhất quán toàn app (hiện nhiều mục dính sát nhau).

## A6. Video

1. **Mặc định:** có các thông số giống nút Audio: cỡ S, nền trắng, viền đen, icon là **nút play màu đỏ** (không dùng nút play trắng trên nền vòng tròn đỏ như hiện tại).
2. Panel: chỉnh như các khối trên, lấy khối Text làm chuẩn.

## A7. Icon

1. **Mặc định:** có các thông số giống nút Audio.
2. **Panel:** giống các điều chỉnh của nút Audio. Riêng phần Biểu tượng: đưa vào một hộp sổ, mặc định hiện biểu tượng đang dùng, bấm vào thì ra thư viện biểu tượng để chọn.

## A8. Icon Note

1. **Mặc định:** chỉ số giống nút Audio.
2. Không cần thư viện chọn Biểu tượng.
3. Chữ hiển thị khi bấm lần 1: cho nhỏ hơn 2 cấp chữ nữa.
4. **Panel:** cơ bản giống khối Text. `[ảnh]` Thay nhóm "+ Ảnh", "Đường kẻ"… bằng biểu tượng icon SVG hết.

## A9. Nút

1. **Cỡ S, M, L, XL:** điều chỉnh cả kích thước và cỡ chữ, không chỉ cỡ chữ như hiện tại; vẫn giữ mục Cỡ riêng để tự chỉnh. `[ảnh]` Đưa mục Màu chữ xuống dưới Màu nền; bổ sung Màu viền và Màu bóng nhưng cho gọn. Ví dụ: `Viền [Ô chỉ số] [màu hiện tại ▼]`; `Bóng [Không bóng] [Bóng nhẹ] [Bóng đặc] [màu hiện tại ▼]`.
   - Phần Nội dung: `< Nút x/y >` · `[Nút 1] [Nút 2] [+ Nút]` · `[Âm thanh] …`
2. **Quick menu:** như hiện tại là ổn, nhưng cố gắng icon hóa (rê chuột vào thì hiện tên tính năng để người dùng hiểu).

## A10. Hotspot

1. Panel: tối ưu trình bày như khối Text.

## B1. Block

1. **Thao tác (các dạng Block còn lại):** Trống · 1 cột · 2 cột · 3 cột · Lưới (mặc định 2×2, vào trong chỉnh số hàng, cột theo ý) · Ảnh – Chữ · Danh sách.
2. **Lề:** mặc định lề = 0, khoảng cách = 20. `[ảnh]`
3. **Panel:** tối ưu trình bày nội dung như khối Text.
4. **Âm thanh:** bỏ tính năng âm thanh của Block; âm thanh được thêm thông qua đối tượng.
5. **Kiểu** gồm: Nền (trong chọn màu có thêm "Tải ảnh lên") · Viền `[Tickbox] [Chỉ số] [màu viền]` · Bo góc `[Tickbox] [chỉ số]` · Bóng `[loại bóng] [Màu bóng]`.
6. **Quick menu:** `[ảnh]` tối ưu lại: `[Ngang]` `[Căn]` `[+ Cột]` `[+ Hàng]` `[Khoảng cách – chỉ số hiện tại ▼]` (cho lưu vào mẫu, vào mục …).

## B2. Con trong Block

1. **Lề:** tất cả lề trong Block bằng 0, khoảng cách 20.

## B3. Nhóm

1. **Quick menu:** `[ảnh]` `[Căn]` · `[Nhóm / Bỏ nhóm]` (nếu không phát sinh đối tượng mới) · `[Đồng dạng]` (hình dạng, viền, bóng) · `[Đồng cỡ]` · `[Gói vào Block]`. Cố gắng icon hóa tối đa các thao tác.
   - **Đã xác nhận (16/11/2026): áp cho cả B3 (Nhóm) và B4 (Chọn nhiều đối tượng).** Nội dung Đồng dạng, Đồng cỡ vốn là menu chọn nhiều, nên với B3 chỉ áp các nút phù hợp với nhóm.

## B4. Chọn nhiều đối tượng

Người dùng ghi: không có ý kiến riêng. Quick menu ở B3 (Căn, Nhóm / Bỏ nhóm, Đồng dạng, Đồng cỡ, Gói vào Block, icon hóa) **áp cho cả B4** (người dùng xác nhận 16/11/2026).

## C1. Content Card

1. **Khung thao tác.** `[ảnh]` Để lại chế độ hiển thị khung hình ảnh trong màn thao tác khi nút Ảnh trong mục Phần được bật. Điều chỉnh nút Audio căn ngang giữa với thẻ (Animal). `[ảnh]`
2. **Vấn đề Panel.** Khi chọn mục âm thanh, panel không chuyển tới một mục Âm thanh riêng trên breadcrumb mà phải kéo xuống dưới cùng của panel Card mới thấy. Điều chỉnh lại cho nhất quán: gom hết nội dung liên quan đến Âm thanh vào một mục breadcrumb.

## C2. Quiz Card

1. **Màn thao tác.** `[ảnh]` Không hiện khung hình ảnh của câu hỏi, các mục trong Nội dung chung, mặc dù trên mục Phần đã chọn. Điều chỉnh: mục Phần chọn gì thì khung thao tác hiện mục đó; bấm vào phần nào thuộc mục Phần cũng ra breadcrumb. `[ảnh]` Nội dung chung: mặc định có một khung hình; nếu có text hay audio thì hiện ra text và nút audio riêng.

2. **Kiểu.** Bổ sung tính năng cho phép chỉnh nền, viền, bo của Quiz Card và chỉnh nền của đáp án riêng. Ví dụ trong Quiz Card True / False: khi bỏ nền và viền của card thì lập tức cũng mất luôn nền và viền của các ô đáp án True và False (hiện đang bị ràng buộc với nhau; muốn tách riêng).

## C3. Quiz đối tượng

1. **Cấu hình.** `[ảnh]` Khoảng cách mặc định của các loại Quiz đối tượng là 20.
2. **Ô nội dung Quiz:**
   - **Nội dung đáp án:** không theo kiểu nút sổ mà theo kiểu bảng chọn.
     - Hàng 1 – Câu hỏi: có `[Tick chọn]` `[Tick Audio]`; chọn 1 trong 2 hoặc cả 2.
     - Hàng 2 – Đáp án: có box dropdown `[Ảnh / Video / Audio / None]` và `[Tickbox Text]`. Mặc định: Ảnh – Text.
   - **Nhập liệu:** Câu hỏi: `[Ô nhập text]` + icon Audio + `[Tải lên]`. Đáp án: `[Ô nhập text]` `[icon ảnh/video/audio]` `[Tải lên]` `[x]`. Có nút "Thêm câu".
   - **Trình bày:**
     - Phần câu hỏi: Audio (nếu có) trước, rồi Text câu hỏi.
     - Phần đáp án, Ảnh / Video: kích thước 4:3; ảnh không text thì chỉ cần khung ảnh; ảnh kèm text thì cả hai nằm trong một khung đáp án, ảnh trên text dưới (khung ảnh nằm trong khung đáp án, lề trên, phải, trái trùng lề khung).
     - Audio: mặc định size M; Audio không text thì chỉ cần nút Audio; Audio + Text thì cả hai nằm trong một khung đáp án, Audio trên Text dưới.
     - Chỉ có text: hiển thị bình thường.
   - **Kiểu:** nếu có thì bổ sung: màu nền (có màu mặc định và chọn màu), viền, bo (chỉ cần tích có hoặc không, mặc định là có) cho khối đáp án (các khối theo A, B, C).

## Nhóm D–J (chép từ doc, đồng bộ lần 7)

Người dùng chưa ghi ý kiến nào ở D–J (các ô Ý kiến trống). Phần dưới là bản nháp Claude và câu hỏi "Xem:" trong doc.

**Thao tác:** tạo (Layer mới ▾); Base layer luôn có, không xóa, không nhân đôi, không dời; đổi tên tại chỗ; nhân đôi; kéo đổi thứ tự; xóa (hỏi); thuộc tính (ẩn layer khác, chặn bấm, nút ✕, tạm dừng nền); nền layer (màu, độ đậm, ảnh); khung nội dung; Khi mở lại (Giữ / Đặt lại); media theo loại; layer sở hữu (tạo từ đối tượng) và “+ Trigger khi bấm” chọn nhanh layer sẽ hiện.

**Hạng mục xem xét:** layer nền hiện mờ khi soạn layer phụ có đúng ý; chọn đối tượng của layer khác tự chuyển layer có bất ngờ; layer không có nút mắt và khóa (chỉ đối tượng có); Panel Layer có dài quá.

**Quick menu:** hiện tại chưa có quick menu cho layer (chỉ có menu ⋯ trên hàng thanh bên đề xuất: đổi tên F2, nhân đôi, xóa, đưa lên / xuống). Xem: layer có cần quick menu hay Panel + thanh bên là đủ? nút nào?

**Ý kiến:** (trống trong doc)

## D2. Layer Bài học

**Thao tác:** tạo (mờ khi slide đã có; mỗi slide một); đặt tên bài, nhãn bài; kéo chỉnh khung nội dung (trong vùng an toàn; đổi khung thì Block gốc mọi Task đổi theo, một bước hoàn tác); Khung chung (màu menu, nút số tròn / vuông, họa tiết nền, Focus bật sẵn, độ phủ, viền và nền khung); thuộc tính; nhân đôi (không cho, dùng Nhân đôi slide); xóa (liệt kê hậu quả, một bước hoàn tác).

**Hạng mục xem xét:** bấm menu, tiêu đề, nền khung có chọn đúng layer bài học; vùng an toàn khi kéo khung có dễ hiểu; Panel (Bài, Task, Task thông tin, Khung chung, Khung nội dung, Thuộc tính, Thao tác) thứ tự có hợp.

**Quick menu:** chưa có. Đề xuất: Thêm Task, Đổi khung chung, Bật / tắt Focus sẵn. Xem: bạn muốn nút nào nổi ngay khi chọn bài học?

**Ý kiến:** (trống trong doc)

## D3. Task

**Thao tác:** thêm (+ Task, chọn mẫu: Tự do, Reading, Listening, True / False, Điền chỗ trống, Nối cặp, Quiz tính điểm); đổi tên tại chỗ; kéo đổi thứ tự trong cùng bài; nhân đôi (bản sao ngay sau); ẩn / hiện khỏi menu; áp mẫu (thay toàn bộ nội dung, có hỏi); lưu làm mẫu; xuất / nhập Task; chuyển đối tượng sang Task khác (lệnh hoặc kéo trong cây); mẫu bố cục Block gốc (1 màn, 2 màn 30/70 đến 70/30, đổi bên, 3 hàng, lưới 2×2); layer phụ của Task; Hiện đáp án bật / tắt; Khi mở lại (Đặt lại / Giữ nguyên); kiểu khung (nền, viền); xóa (liệt kê hậu quả).

**Hạng mục xem xét:** Task mới có sẵn Block gốc + Text “Task mới” có hợp lý; đối tượng đặt tự do tự vào Block gốc; báo tràn; Panel Task (Tên, Thêm đối tượng, Bố cục Block gốc, Đối tượng, Mẫu, Layer phụ, Tương tác, Đáp án, Khi mở lại, Kiểu, Thao tác) mục nào khó tìm; giữ ngữ cảnh khi đổi Task; Alt ↑ / ↓ đổi Task.

**Quick menu:** hiện tại chưa có (ghi “mốc sau”). Gợi ý của bản nháp: 1 / 2 màn, đổi bên, tỉ lệ 30/70…70/30, Nhân đôi, Ẩn khỏi menu. Task Quiz: chọn Quiz liên kết, tạo Quiz Card mới, đến Quiz Card. Xem: bạn muốn nút nào?

**Ý kiến:** (trống trong doc)

## D4. Lesson plan và Take note

**Thao tác:** chọn dòng ở thanh bên để vào chế độ soạn tại chỗ; soạn ở Panel hoặc trực tiếp; Esc / đổi Task thì thoát; dạy: Lesson plan chỉ đọc, Take note soạn được; Take note lưu riêng theo tài khoản và không nằm trong tệp course; dòng trạng thái lưu.

**Hạng mục xem xét:** vào / ra chế độ soạn có tự nhiên; Ctrl Z trong vùng soạn chỉ hoàn tác chữ; Take note không chèn ảnh / video / audio có đủ dùng; thông báo lưu có rõ; thanh cố định (kiểu chữ, danh sách, ảnh), thanh nổi khi bôi chọn (đậm, nghiêng, gạch chân, màu, liên kết), menu “+” (checklist, đường kẻ, bảng tối giản); ảnh chỉnh cỡ; liên kết chỉ nhận http, https, mailto; dán từ ngoài (Word, web) có rác thẻ.

**Quick menu:** không có (ghi chú: định dạng nằm ở thanh cố định và thanh nổi của trình soạn, không phải quick menu). Xem: có cần nhất quán với thanh định dạng chữ ở Text?

**Ý kiến:** (trống trong doc)

## Nhóm E. Course, Scene, Slide và thanh bên

Tạo hai Scene, vài Slide, kéo thả, thu gọn, đổi tên, nhân đôi, xóa.

## E1. Course

**Thao tác:** tạo mới (chọn tỉ lệ khung, theme); mở; nhân bản; đổi tên; xóa vào Thùng rác 30 ngày; khôi phục; đổi tỉ lệ khung (có hỏi); Hoàn thành (khóa), Mở khóa, Bản mới.

**Hạng mục xem xét:** danh sách course có dễ tìm; khái niệm khóa / bản mới có dễ hiểu; bấm Hoàn thành nhầm có cứu được.

**Quick menu:** không áp dụng (menu course ở thanh trên). Xem: có việc nào ở course nên có menu nhanh?

**Ý kiến:** (trống trong doc)

## E2. Scene và Slide

**Thao tác:** thêm Scene / Slide; đổi tên tại chỗ (nhấp đúp, F2); thu gọn ▾ / ▸ Scene; kéo đổi thứ tự (trong và giữa Scene); nhân đôi; xóa (hỏi); ảnh thu nhỏ slide; Panel Slide (tên, chuyển slide, khi quay lại, tỉ lệ khung, biến, trigger cấp slide, nền).

**Hạng mục xem xét:** thêm slide mới ở đâu có đúng chỗ; kéo thả giữa Scene; scene chứa slide đang mở vẫn thu được; ảnh thu nhỏ có cập nhật kịp.

**Quick menu:** không có (đề xuất menu ⋯ ngay trên hàng: đổi tên F2, nhân đôi, xóa, đưa lên / xuống). Xem: bạn muốn có không?

**Ý kiến:** (trống trong doc)

## E3. Thanh bên (hai nửa)

**Thao tác:** nửa trên Scene / Slide, nửa dưới Layer / Đối tượng, mỗi nửa cuộn riêng; thu / mở thanh bên, kéo độ rộng; thu / mở cây đối tượng dưới layer; nút Khóa, Xóa trên hàng đối tượng; Layer Bài học hiện cây Bài học › Lesson plan, Take note › Task › Block › đối tượng; đổi sang layer bài học thì nửa trên thu còn một dòng “Scene › Slide”.

**Hạng mục xem xét:** hai nửa bằng nhau có hợp (có muốn kéo chia lại); cây đối tượng dễ đọc; chỉ đối tượng mới có Khóa / Xóa trên hàng, layer thì không: có bất nhất quán; độ rộng được nhớ lại.

**Quick menu:** không áp dụng.

**Ý kiến:** (trống trong doc)

## Nhóm F. Giao diện app

Phần này là khung quanh mọi đối tượng. Thử cả ở cửa sổ rộng và cửa sổ hẹp (1024 px).

## F1. Thanh trên

**Thao tác:** xem tên course, trạng thái lưu (Đã lưu / Đang lưu / Lỗi lưu); Hoàn tác / Làm lại; Xem trước; Hoàn thành; menu course (Theme, Tỉ lệ khung, Giảm chuyển động, Cài đặt app, Nhập / Xuất, Kho bài, Giáo trình); số phiên bản.

**Hạng mục xem xét:** thu hẹp cửa sổ có tràn, có che nút; số phiên bản có che nút khác; menu course đủ mục, đúng thứ tự.

**Quick menu:** không áp dụng.

**Ý kiến:** (trống trong doc)

## F2. Thanh công cụ

**Thao tác:** nút tách (phần chính chèn mặc định, ▾ mở danh sách) cho Thiết kế (Block, Hình, Text, Media, Nút, Hotspot), Card (Content Card, Quiz Card, Quiz), Layer (Layer mới ▾), Dàn trang (căn, chia đều, thứ tự); kéo nút vào màn thao tác; thư viện card có ảnh thu nhỏ.

**Hạng mục xem xét:** nhóm có hợp lý; thiếu / thừa nút; nút tách có dễ hiểu lần đầu; Line, Nền, Icon nằm trong nhóm đúng chưa.

**Quick menu:** không áp dụng. Xem: có nút nào nên chuyển hẳn sang quick menu để thanh công cụ gọn hơn?

**Ý kiến:** (trống trong doc)

## F3. Màn thao tác

**Thao tác:** chọn (bấm, Shift / Ctrl, khung chọn, Ctrl A); kéo dời, đổi cỡ (8 hướng, Shift giữ tỉ lệ), xoay; mũi tên dời 1 đơn vị (Shift 10); bắt dính, vạch hướng dẫn, số đo, góc xoay; vào trong (bấm đúp Block / nhóm / card / chữ), Esc lùi một cấp; Alt kéo nhân đôi; cuộn chuột, Ctrl cuộn phóng, nút “Vừa khung”; chỉ đối tượng của layer đang soạn nhận thao tác; chuột phải vào chỗ trống (Dán, Chọn tất cả, Chèn Text / Hình / Block).

**Hạng mục xem xét:** cảm giác kéo mượt; tay nắm đủ to; bắt dính hỗ trợ hay cản trở (có cần tắt nhanh); độ mượt khi course lớn; Esc lùi có bất ngờ.

**Quick menu:** nổi cạnh đối tượng (xem F4).

**Ý kiến:** (trống trong doc)

## F4. Quick menu (các quy tắc chung)

**Thao tác:** chọn đối tượng thì hiện ngay; tối đa 6 nút, phần còn lại trong ⋯ (⋯ và chuột phải dùng chung menu dọc: Sao chép, Cắt, Dán, Dán kiểu, Nhân đôi, Đưa lên / xuống, Nhóm, Gói vào Block, Tạo layer, Thêm trigger, Lưu vào Mẫu của tôi, Về theme, Đổi tên, Khóa, Xóa, Ẩn lúc bắt đầu, Hiệu ứng vào, Căn giữa trong khung); một lúc một popover; Esc đóng popover rồi mới tới menu; thanh định dạng chữ dùng chung (Text, Nút, Hình, card, đáp án); đối tượng khóa chỉ có Mở khóa và ⋯; Dán kiểu (Ctrl Alt V); F6 đưa tiêu điểm vào thanh, mũi tên trái / phải đi giữa các nút; Shift F10 mở menu ⋯; ẩn khi đang kéo / đổi cỡ / xoay; vị trí phía trên cách 8 px, hết chỗ thì lật xuống.

**Hạng mục xem xét:** 6 nút đủ chưa; nút được ưu tiên (nút nào tự vào ⋯ khi khung nhỏ) có hợp lý; menu có che đối tượng hoặc tay nắm; popover mở và đóng; icon có hiểu không cần chữ; chọn phần card thì menu đổi theo có dễ theo dõi; thứ tự mục trong ⋯.

**Quick menu:** chính là phần này; chi tiết từng đối tượng ghi ở nhóm A–D.

**Ý kiến:** (trống trong doc)

## F5. Panel

**Thao tác:** breadcrumb ở đầu (bấm để nhảy cấp); chuyển Cơ bản / Nâng cao; thứ tự mục cố định (Đầu, Cấu hình, Định dạng, Nội dung, Thao tác, Thêm, Biểu tượng media, Trigger, Thứ tự và thao tác, Hiệu ứng); gập / mở mục và nhớ trạng thái; ô số (kéo ngang trên nhãn, ▲▼, Shift bước lớn); thu / mở Panel, kéo độ rộng; Panel cho Slide, Layer, nhiều đối tượng, nhóm, Block, card theo cấp, Task.

**Hạng mục xem xét:** Panel có dài quá, phải cuộn nhiều; mục nào bạn không bao giờ dùng; Cơ bản / Nâng cao chia đúng chỗ; ô số kéo nhãn có dễ phát hiện; phần Panel trùng việc với quick menu có thừa không.

**Quick menu:** đối chiếu: mỗi nút quick menu có tương đương ở Panel; việc nào chỉ có ở Panel mà bạn hay làm nên đưa lên quick menu.

**Ý kiến:** (trống trong doc)

## F6. Xóa, Trash, Hoàn tác

**Thao tác:** xóa (Delete) có hỏi, ô “Không nhắc lại” (vô hiệu khi có hậu quả); Ctrl X hoặc kéo xuống thanh Trash; bấm mục trong Trash để khôi phục; ✕ trên mục để xóa hẳn (luôn hỏi); xóa slide, scene, layer, Task luôn hỏi; Ctrl Z / Y (≥1 00 bước, gộp thao tác cùng loại trong 1,5 giây); course đã Hoàn thành thì không sửa, không hoàn tác.

**Hạng mục xem xét:** hộp xác nhận có quá nhiều hoặc quá ít; Trash chỉ hiện đồ của layer đang soạn có gây nhầm; Task chưa vào Trash có sao; hoàn tác gom bước có đúng ý; thao tác nào không hoàn tác được mà bạn kỳ vọng.

**Quick menu:** Xóa và Khóa nằm trong ⋯ (không có nút riêng); đối tượng khóa chỉ còn Mở khóa. Xem: Xóa có nên nằm sẵn?

**Ý kiến:** (trống trong doc)

## F7. Phím tắt và Ô lệnh nhanh (Ctrl K)

**Thao tác:** Ctrl Z / Y; Ctrl C / X / V; Ctrl D; Ctrl G / Shift G; Ctrl A; Delete; mũi tên; Esc; Shift F10; Ctrl Alt V; Alt ↑ / ↓ đổi Task; F2 đổi tên; Enter sửa chữ; Ctrl K tìm lệnh và nơi (đối tượng, slide, Task theo tên).

**Hạng mục xem xét:** phím nào bấm quen tay, phím nào khó nhớ, có xung đột; thiếu phím nào; Ctrl K có đủ lệnh, kết quả sắp xếp có hợp lý; phím không chạy khi đang gõ ở ô nhập có đúng ý.

**Quick menu:** phím F6, Shift F10, mũi tên trong thanh (xem F4).

**Ý kiến:** (trống trong doc)

## Nhóm G. Theme, Trigger, Biến, Hiệu ứng

Thử đổi theme, gắn trigger cho nút và hotspot, thêm biến, chọn hiệu ứng vào / nhấn mạnh.

## G1. Theme

**Thao tác:** chọn theme cho course; sửa token (màu, chữ, bo, bóng, đệm, khoảng); nhân, nhập / xuất theme; gắn đối tượng với theme, “↺ Về theme” từng ô và cả đối tượng; đổi theme giữa course đang có nội dung.

**Hạng mục xem xét:** đổi theme có đúng kỳ vọng, có phá chỗ đã chỉnh riêng; tạo theme riêng có dễ; ô màu có dãy màu theme và Auto; chữ nhỏ hơn ngưỡng chiếu có cảnh báo.

**Quick menu:** nút màu / nền trong quick menu mở bảng màu theme (kèm “Không nền”, “Theo theme”); “Về theme” nằm trong ⋯. Xem: có cần nút Về theme nổi sẵn khi đối tượng đã chỉnh riêng?

**Ý kiến:** (trống trong doc)

## G2. Trigger và Biến

**Thao tác:** + Trigger khi bấm (chọn layer sẽ hiện, rồi Panel mở đúng trigger vừa thêm); sửa, xóa trigger; trigger cấp slide; sự kiện (vào slide, xem hết các hình, tiếp theo…); hành động (hiện / ẩn layer, mở Task, chuyển slide); biến (tạo, gán, điều kiện).

**Hạng mục xem xét:** thêm, sửa, xóa trigger mấy bước; đọc danh sách trigger có hiểu đang làm gì; xóa đối tượng có trigger trỏ tới thì cảnh báo có rõ; biến có dễ dùng cho giáo viên không chuyên.

**Quick menu:** nút “+ Trigger khi bấm” (Nút, Hotspot, và trong ⋯ cho đối tượng khác) và “Tạo layer”. Xem: mọi đối tượng có nút này ở đúng chỗ, có cần nút sửa trigger sẵn có.

**Ý kiến:** (trống trong doc)

## G3. Hiệu ứng

**Thao tác:** ẩn lúc bắt đầu; hiệu ứng vào, nhấn mạnh, khi bấm (theo theme, pháo giấy, âm bấm chung); xem thử; card hiện so le từng phần; Giảm chuyển động (Theo hệ điều hành / Luôn giảm / Không giảm).

**Hạng mục xem xét:** xem thử có nhanh; hiệu ứng có quá nhiều lựa chọn; giảm chuyển động đúng ý.

**Quick menu:** “Ẩn lúc bắt đầu”, “Hiệu ứng vào”, kiểu bấm (Nút) nằm trong ⋯ hoặc nút riêng. Xem: hiệu ứng có nên ra nút nổi?

**Ý kiến:** (trống trong doc)

Nhóm H và I. Trình dạy và lưu trữ

Bấm Xem trước và giảng thử như đang dạy; sau đó thử lưu, xuất, nhập lại, Hoàn thành vào Kho bài. Quick menu không hiện khi dạy, Xem trước, hay course đã Hoàn thành.

## H1. Xem trước và trình dạy

**Thao tác:** Xem trước (bắt đầu ở slide đang mở, Esc thoát); Dạy toàn màn hình (mở từ Kho bài / Giáo trình); chuyển slide (→ / ← / Space, nút); menu bài học (cột trái Lesson plan, Take note; cột phải nút số Task và ✕); menu Task (Focus, Làm lại, Hiện đáp án); chuyển Task; Focus; Quiz (đúng / sai, Hiện đáp án, Quiz tính điểm); nút loa (nghe, thanh thời gian, nghe lại), Script; Take note khi dạy.

**Hạng mục xem xét:** vào / ra Xem trước nhanh, ra xong về đúng chỗ; nút đủ to dễ bấm trên màn chiếu; biểu tượng có dễ hiểu; không có trạng thái hoàn thành Task có thiếu cho giáo viên; “Khi mở lại” (Đặt lại / Giữ nguyên) đúng mong đợi; một âm tại một lúc; Focus độ phủ, cách tắt; phím nào giáo viên hay bấm nhầm.

**Quick menu:** không hiện khi dạy. Xem: có nút nào trên menu Task / menu bài học bạn muốn thêm như một quick menu của chế độ dạy?

**Ý kiến:** (trống trong doc)

## H2. Khung nổi (Video, ảnh phóng to, Icon Note, Script, layer phụ tự dựng)

**Thao tác:** mở từ đối tượng; đóng bằng ✕, bấm nền, Esc; toàn màn hình (Esc lùi từng tầng); trong Task: giới hạn trong khung bài học, tự đóng khi đổi Task, không tự mở lại; ảnh phóng to: kéo, cuộn phóng, nền không đóng; Note: khung nhỏ cạnh nút rồi phóng to, mục lục H1–H3; Script: tô theo đoạn đọc, bấm dòng nhảy tới, −A A +A.

**Hạng mục xem xét:** mở / đóng có đúng ý; khung có che menu hai bên ngoài ý muốn; video dừng khi đóng; nút Phát / Dừng, Tạm dừng có đúng.

**Quick menu:** không áp dụng khi dạy.

**Ý kiến:** (trống trong doc)

## I1. Lưu trữ và danh sách course

**Thao tác:** tự lưu cục bộ sau mỗi thay đổi; xem trạng thái lưu; danh sách course (tạo, mở, nhân bản, đổi tên, xóa); Thùng rác 30 ngày (khôi phục, xóa hẳn); đóng tab khi đang gõ, tải lại trang, mở hai tab cùng course.

**Hạng mục xem xét:** trạng thái lưu có đáng tin và dễ thấy; có lúc nào lo mất dữ liệu; tìm course cần mở có nhanh; Thùng rác dễ thấy, thông báo 30 ngày rõ.

**Quick menu:** không áp dụng.

**Ý kiến:** (trống trong doc)

## I2. Nhập / xuất

**Thao tác:** xuất / nhập course (JSON tự đủ, kèm tài nguyên); xuất / nhập Task (nhập vào cuối danh sách bài khác); xuất / nhập theme; xuất / nhập Mẫu của tôi; nhập tệp sai định dạng.

**Hạng mục xem xét:** xuất có đủ (ảnh, âm, video); nhập lỗi báo rõ và không hỏng course đang mở; xuất Task có đủ layer phụ và trigger.

**Quick menu:** “Lưu vào Mẫu của tôi” (Block, card) nằm ở quick menu / ⋯; xuất nằm ở menu course. Xem: nút xuất mẫu ở đâu?

**Ý kiến:** (trống trong doc)

## I3. Kho bài

**Thao tác:** Hoàn thành (bài vào Kho bài, bị khóa, dạy được ngay); Mở khóa về nháp; Bản mới (course mới rev + 1); danh sách Kho bài (tên, bản, ngày); Dạy, Mở.

**Hạng mục xem xét:** vòng đời Nháp → Hoàn thành → Mở khóa / Bản mới có dễ hiểu; Hoàn thành nhầm có cứu được.

**Quick menu:** không áp dụng.

**Ý kiến:** (trống trong doc)

## I4. Mẫu của tôi

**Thao tác:** lưu Content Card, Quiz Card, Block, Task đã chỉnh làm mẫu; dùng lại ở thư viện card, bảng Block, “+ Task từ mẫu”, Áp mẫu; xuất / nhập.

**Hạng mục xem xét:** quản lý mẫu ở đâu; đổi tên, xóa mẫu; tìm lại mẫu đã lưu có dễ.

**Quick menu:** nút “Lưu vào Mẫu của tôi” trên Block, card. Xem: Task có cần nút tương tự?

**Ý kiến:** (trống trong doc)

## I5. Giáo trình

**Thao tác:** tạo Giáo trình › Unit › bài; đổi tên; kéo xếp, gỡ bài; Dạy từ giáo trình.

**Hạng mục xem xét:** cấu trúc có đủ dùng cho lớp thật.

**Quick menu:** không áp dụng.

**Ý kiến:** (trống trong doc)

## I6. Thư viện tài nguyên

**Thao tác:** xem ảnh, âm, video đã dùng; tải lên; đổi tên; xem nơi dùng; xóa tài nguyên không còn dùng (hỏi).

**Hạng mục xem xét:** tìm tài nguyên đã dùng có dễ; xóa có hỏi đúng lúc; có dùng chung từ quick menu “Đổi ảnh / Âm” không.

**Quick menu:** “Đổi ảnh”, “Tải âm” mở chọn từ thư viện. Xem: chọn từ thư viện có nhanh.

**Ý kiến:** (trống trong doc)

## Nhóm J. Mục chéo và tổng hợp

Ghi ở đây những điều không thuộc một đối tượng cụ thể, sau khi đã đi hết A–I.

## J. Mục chéo

**Thao tác:** dùng app liên tục cả buổi; làm một bài giảng trọn vẹn từ đầu đến lúc dạy.

**Hạng mục xem xét:** tốc độ và độ mượt (course lớn, ảnh nặng); nhất quán giữa các màn (cùng một việc làm cùng cách); thông báo, hộp thoại, lời báo lỗi; nhãn, tên gọi, thuật ngữ; màu, cỡ chữ, khoảng cách, biểu tượng chung; thu hẹp cửa sổ; đọc màn hình và bàn phím (Tab, F6, aria); mất dữ liệu khi đóng tab / hai tab; tính năng thiếu để làm trọn một bài mà phải làm ngoài app.

**Quick menu:** nhất quán giữa các quick menu (thứ tự nút, icon, chữ, cách đặt ⋯); có đối tượng nào thiếu quick menu.

**Ý kiến:** (trống trong doc)

## Tổng hợp

Khi đã đi hết, nói “tổng hợp”. Mình gom mọi ý kiến theo mã (A1…J), phân nhóm (giao diện, thao tác, tính năng, nội dung, lỗi) và ưu tiên, rồi đề nghị thứ tự sửa. Mình đối chiếu số ý kiến đã ghi với số dòng đưa vào kế hoạch.

**3 điều thấy tệ nhất sau cả phiên** (ghi mã):

**Nhận xét chung** (cảm giác dùng cả phiên, điều muốn giữ nguyên):

## Đã chốt khi đối chiếu cách hiểu (phiên 14, 16/11/2026)

Claude tóm tắt lại Nhóm 0, A, B, C; người dùng trả lời 10 câu hỏi:
1. **Ô chỉ số có tam giác tăng / giảm, nhãn và đơn vị nằm trong ô** (Nhóm 0.2, A1): quy chuẩn cho **mọi ô số trong app**, không riêng Text.
2. **Công thức viền / bo góc tự động (A1):** người dùng giao Claude **tự đề xuất theo chuẩn thiết kế chung**; đề xuất ghi ở mục dưới, chờ duyệt.
3. **Hình (A2):** tỉ lệ mặc định **4:3**, áp cho cả hình tạo mới.
4. **Video, Icon, Icon Note (A6–A8):** "giống nút Audio" = cỡ S, nền trắng, viền đen; Video đổi sang nền trắng, viền đen, nút play đỏ (khác mặc định cũ nền tối, không viền).
5. **Block (B1.1):** thêm dạng **Trống** vào mẫu Block.
6. **Block (B1.6):** "Lưu vào Mẫu của tôi" **đưa vào menu ⋯** của quick menu (không để nút riêng).
7. **Lề trong Block (B1.2, B2):** **mọi padding của Block mẹ và Block con = 0**, khoảng cách (gap) = 20.
8. **Đồng dạng (B3, B4):** gồm hình dạng, viền, bóng **và cả màu** (nền, màu).
9. **Quiz Card (C2.1):** khung hình "Nội dung chung" hiện sẵn dù chưa có ảnh. **Người dùng cho phép sửa đặc tả** (SPEC §4.3 đang ghi "phần chưa có nội dung không hiện khung"); ghi vào "Đề nghị sửa đặc tả" của nhật ký, sửa `SPEC.md` khi gom kế hoạch.
10. **Quiz đối tượng (C3.2):** chỉ ô **loại đáp án** (Ảnh / Video / Audio / None) là dropdown; các tùy chọn còn lại hiện sẵn dạng bảng chọn.

### Công thức viền / bo góc tự động (A1; đã duyệt 16/11/2026)
Cạnh ngắn `s = min(w, h)` của đối tượng, đơn vị logic (khung 1080):
- **Bo góc** = `clamp(round(s × 0.12), 4, 48)`, không vượt `s / 2`. Cơ sở: bo tỉ lệ theo cạnh ngắn, như thang bo của Material 3 / iOS (nút 8–16, thẻ 12–28).
- **Viền** = `clamp(round(s / 80), 2, 6)`. Cơ sở: viền mảnh, tỉ lệ với cạnh ngắn, đủ nhìn rõ ở khung chiếu lớp học; Text 120 cao → 2, thẻ 400 → 5.
- Bật / tắt ô tích đều đưa về giá trị công thức; người dùng nhập đè được. Công thức đặt ở một hàm dùng chung cho mọi khối.

## Chưa nhập

Nhóm K, L: doc không có (doc kết thúc ở J). Ý kiến D–J: các ô Ý kiến còn trống.
