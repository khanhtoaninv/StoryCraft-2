# Ý kiến dùng thử theo từng đối tượng (bản chụp từ doc)

- **Doc gốc (nơi người dùng nhập, KHÔNG tạo lại):** https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr
- **Đồng bộ lần 11 (17/11/2026):** người dùng tick và viết đề xuất trong doc checklist mới "Checklist việc còn lại sau 0.7.22" (https://claude.ai/artifact/Fj36KZwdsp5pqiPnWZwAwm, rev **2174**; doc do Claude lập, người dùng sửa). Chép toàn bộ chữ và 8 ảnh vào mục "Ý kiến sau 0.7.22" ở cuối tệp. Doc gốc `QU5p2pjJRR5U6N1PaQxXyr` vẫn rev **5675** (không đổi); doc `ee4d8a21` không đọc được từ tài khoản hiện tại (không chia sẻ). Đã code ở `0.7.23` và `0.7.24` (trừ mục ghi "chưa làm").
- **Đồng bộ lần 10 (17/11/2026):** người dùng sửa lại doc checklist `ee4d8a21` (rev 5519) sau khi tự kiểm tay; Claude đọc toàn bộ chữ và 21 ảnh, chép vào mục "Ý kiến mới, đồng bộ lần 10" ở cuối tệp (trước "Chưa nhập"). Chỉ thêm, không sửa dòng ý kiến cũ. Lưu ý: doc gốc ghi ở đầu tệp là `QU5p2pjJRR5U6N1PaQxXyr`, chưa đọc lại trong lần này; cần xác nhận đây có phải cùng nguồn.
- **Đồng bộ lần 9 (17/11/2026):** đọc lại doc gốc; rev lớn nhất vẫn **5675**, không có đoạn mới. Doc không có nhóm K, L; ý kiến D–L hiện có chỉ từ lần 8 (chat). Ô Ý kiến D–J trong doc vẫn trống. Lần sau đọc từ rev **5675**.
- **Đồng bộ lần 8 (17/11/2026):** người dùng gửi lại ý kiến D–L trong chat, đã ghi vào các mục D–L (K, L chỉ có trong chat). Chưa đối chiếu với doc gốc.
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

## Nhóm D–L: ý kiến người dùng (đồng bộ lần 8, 17/11/2026)

Nguồn: người dùng gửi lại nội dung trong chat. Bản nháp và câu hỏi "Xem:" của Claude vẫn nằm trong doc gốc, không chép lại ở đây. Ô không ghi gì = không có ý kiến.

## Nhóm D. Layer và Task

### D1. Layer thường và layer phụ
Ý kiến: không có ý kiến.

### D2. Layer Bài học
Ý kiến:
1. **Sidebar Layer & Task:** cho phép kéo thả đối tượng (hình, text) và block trên sidebar. Bổ sung Ctrl C / Ctrl X rồi chọn Block đích và Ctrl V, áp dụng cho một hoặc nhiều đối tượng / block.
2. **Khung bài học mặc định:**
   - Mở rộng diện tích hiển thị, theo chiều ngang: [lề trái 30px] [nhóm menu trái] [khoảng hở 30px] [khung hiển thị] [khoảng hở 30px] [nhóm menu phải] [lề phải 30px].
   - Theo chiều dọc: [lề trên 30px] [khung hiển thị] [lề dưới 30px].
   - Mọi nội dung khác đưa vào khung nội dung.
   - Menu task nằm trong khung bài học, góc phải trên, cách lề trên và lề phải của khung 20px.
   - Nút [x] tắt layer bài học đặt cùng cột với dãy menu phải, mép trên bằng mép trên của menu task.
   - Bỏ mục nội dung Tên bài học và Nhãn bài học.
   - Lấy nhóm menu trái làm chuẩn, đưa nhóm menu phải lên và căn thẳng hàng ngang với menu trái (hiện đang lệch).

### D3. Task
Ý kiến:
1. Các Task mẫu hiện tại chỉ mang tính tham khảo, sẽ phải thiết kế lại, nhưng tạm thời chưa bàn.

### D4. Lesson plan và Take note
Ý kiến:
1. **Trang soạn thảo trong màn thao tác (Lesson plan và Take note):**
   - Thanh công cụ: dropdown Đoạn, Tiêu đề 1, Tiêu đề 2 cần cân lại cỡ chữ cho hài hòa. Gộp Danh sách • và Danh sách 1 thành nhóm Bullet cùng các icon. Checklist đưa ra thanh công cụ dưới dạng icon. Thêm icon Dropdown. Đổi "+ Ảnh", "+ Âm thanh" … thành icon đưa ra header, không cần bấm "+" để tìm công cụ.
   - Thanh công cụ gồm: Đoạn; Ảnh, Audio, Video (khi bấm có nút Tải lên và ô dán link); Hyperlink; Table; Bullet; Checklist; Dropdown; Date. Tất cả dùng icon.
   - Điều chỉnh ảnh: chỉ theo chiều cao, không theo tỉ lệ khung hình như hiện tại. Nháy đúp ảnh mở khung căn chỉnh để thu phóng, dịch chuyển tâm ảnh như trong Khối Ảnh đơn.
2. **Tính năng @:** trong Take note, giáo viên gõ @tên user (hiện danh sách user và lớp liên quan) để gọi thông tin người dùng trong phạm vi kết nối với tài khoản giáo viên (học sinh trong lớp, nhân sự trong hệ thống). Sau khi gọi, chọn hiển thị Avatar + tên hoặc chỉ Avatar.
   - Hyperlink trong Take note: khi mở có 2 lựa chọn, mở trong app hoặc cửa sổ mới. Mở trong app có nút Toàn màn hình, hiện tràn ra ngoài khung bài học; nút X để trở về.

## Nhóm E. Course, Scene, Slide và thanh bên

### E1. Course
Ý kiến: không có ý kiến.

### E2. Scene và Slide
Ý kiến: không có ý kiến.

### E3. Thanh bên (hai nửa)
Ý kiến:
1. **Phân vùng Slide và Layer:** cho phép kéo phân vùng để hiển thị được nhiều hơn vùng muốn xem.

## Nhóm F. Giao diện app

### F1. Thanh trên
Ý kiến: không có ý kiến.

### F2. Thanh công cụ
Ý kiến: không có ý kiến.

### F3. Màn thao tác
Ý kiến: (trống).

### F4. Quick menu (các quy tắc chung)
Ý kiến: đã có ý kiến ở A–D.

### F5. Panel
Ý kiến: đã có ý kiến ở A–D.

### F6. Xóa, Trash, Hoàn tác
Ý kiến: không có ý kiến.

### F7. Phím tắt và Ô lệnh nhanh (Ctrl K)
Ý kiến: (trống).

## Nhóm G. Theme, Trigger, Biến, Hiệu ứng

### G1. Theme
Ý kiến:
1. **Theme:**
   - Chuẩn hóa theme theo token, để sau này khi thiết kế theme mới (Neo-Brutal, Playful-Game…) các đối tượng liên quan tự đồng bộ theo.
   - Lập danh sách các đối tượng, thành phần đi theo theme.
   - Ở mỗi đối tượng, trong panel luôn có một nút reset về token của theme.
   - Đối tượng đã chỉnh thủ công không bị đổi theo theme khi đổi theme; dùng nút reset để trở lại theme. Khi đổi theme, hệ thống hỏi: chuyển tất cả về theo theme hay không? Nếu có thì reset tất cả; nếu không thì người dùng tự cân nhắc.

### G2. Trigger và Biến
Ý kiến: không có ý kiến.

### G3. Hiệu ứng
Ý kiến: không có ý kiến.

## Nhóm H và I. Trình dạy và lưu trữ

### H1. Xem trước và trình dạy
Ý kiến: không có ý kiến.

### H2. Khung nổi (Video, ảnh phóng to, Icon Note, Script, layer phụ tự dựng)
Ý kiến:
1. **Khung nổi trong Layer Bài học:** mặc định có kích thước bằng khung bài học tại thời điểm hiện tại.

### I1. Lưu trữ và danh sách course
Ý kiến: không có ý kiến.

### I2. Nhập / xuất
Ý kiến: không có ý kiến.

### I3. Kho bài
Ý kiến: không có ý kiến.

### I4. Mẫu của tôi
Ý kiến:
1. Cần nút "Lưu vào Mẫu của tôi" cho Task. Sau này, khi chọn mẫu Task, hiển thị bảng thumbnail thay vì dropdown dọc như hiện tại.

### I5. Giáo trình
Ý kiến: không có ý kiến.

### I6. Thư viện tài nguyên
Ý kiến:
1. **Câu đúng / sai:**
   - Đúng: pháo hoa giấy + lấy 1 âm thanh từ thư viện âm thanh chúc mừng.
   - Sai: lấy 1 âm thanh từ thư viện âm thanh sai.

## Nhóm J. Mục chéo

### J. Mục chéo
Ý kiến: chưa có điều kiện thử.

## Nhóm K. Tự động cân chỉnh (mới, không có trong doc gốc)

Người dùng nêu các việc tốn thời gian khi thiết kế, cần tìm luật tự động:
- **Font size:** cân chỉnh cỡ chữ các hạng mục cho nhất quán, đặc biệt trong cùng một block có cả Text (làm tiêu đề) và text trong các loại card.
- **Viền, góc bo, đổ bóng** của khối hình: chỉ số theo từng kích thước.
- **Màu sắc:** khi chọn màu chủ đạo của course, hệ thống tự đưa ra bảng màu cho đối tượng trong course. Trong cùng một khối, từ màu hình suy ra màu chữ, viền, bóng, nhưng không lòe loẹt và nằm trong giới hạn. Ví dụ: nền đen thì chữ trắng hoặc gần trắng; nền xanh nhạt, cam nhạt thì chữ đen hoặc gần đen. Cần một luật màu để tự động thay đổi nhưng vẫn trong phạm vi.
- **Nút Audio:** màu nền, viền và khung hover theo khối hình; với khối ảnh cần quy tắc riêng để trong một slide các nút Audio không khác kiểu nhau.
- **Yêu cầu chung:** tìm các nguyên tắc, luật cho sự tự động thích ứng để đồng bộ thiết kế ổn định và nhất quán; đảm bảo độ tương phản là một trong các luật.

## Nhóm L. Live Course (mới, không có trong doc gốc)

- Bài giảng phải sẵn sàng cho dạy học online: trong lúc giảng, giáo viên và học sinh cùng tương tác câu hỏi. Khi giáo viên yêu cầu, màn hình app hiện danh sách học sinh tham gia, kết quả làm bài của từng học sinh và cả lớp. Với Quiz dài, giáo viên xem câu nào đúng nhiều, sai nhiều để lên kế hoạch chữa. Không chỉ Quiz MCQ: với bài viết, sau tổng hợp AI đưa ra đánh giá tổng quan.
- Câu hỏi mở: giáo viên và học sinh có thể cùng xem một màn thao tác trực tiếp trong app không, hay bắt buộc qua Zoom, còn app chỉ là nơi làm bài và thu thập, hiện lên màn hình Zoom?
- Chi tiết bàn ở phiên sau. Hiện tại: ghi nhớ và chuẩn bị nền tảng cho tính năng này.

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

## Ý kiến mới, đồng bộ lần 10 (17/11/2026)

Nguồn: doc checklist `ee4d8a21-3726-4184-b9e7-fe442f8e19be` (rev 5519), phần "Đề xuất" và "Điều chỉnh" do người dùng viết, kèm ảnh. Mỗi mục ghi mã nhóm gần nhất. Ý kiến đã có ở các mục trên không chép lại.

**Nhóm 0**
- 0.2: đặt nút tam giác ở mọi ô số, chỉ cần nút, không đóng viền quanh nút.
- 0.2 (nguyên tắc): luôn đặt đơn vị sau số. Ô X, Y, W, H đưa về sau số; hàng Xoay đặt dấu ° ngay sau số 0.
- Icon màu trên Quick menu: đưa về hình chữ nhật, cỡ như icon ảnh trên Quick menu.
- Ô nhập text ngắn trong panel (mọi đối tượng): thêm nút x nằm trong ô để xóa nhanh nội dung chữ, không xóa ô.
- Panel Layer: chuẩn hóa khoảng cách giữa "Tải ảnh nền lên" và hàng Cảnh nền.
- Cấu trúc panel Khối Hình / Text (vấn đề lớn): hiện chỉ có một Định dạng chung cho mọi Khối 1, 2…. Đề nghị đưa định dạng vào Khối Nội dung:
  - Định dạng: Dạng (Chữ nhật, Tròn); Tỷ lệ (Tự do, 1:1…).
  - Nội dung: `< Khối 1,2 >`, `[Khối 1] [Khối 2]…`; mỗi khối có Nền (màu nền, ảnh, viền, bo góc, bóng, độ đậm) và Audio (Tải lên, Tạo âm).
  - Màu nền quyết định màu nút Audio đi kèm, viền và bóng theo luật tự động. Nút Audio có nền giống màu nền, viền tương phản ngược với nền, thêm bóng nhẹ để tách khỏi hình nền.
  - Ảnh: có ảnh thì ảnh thay màu fill; không có ảnh thì fill là màu nền.
  - Khối 2 khi tạo ra lấy y nguyên cấu hình Khối 1, nhưng chỉnh riêng được. Có nút đồng bộ để đưa khối về thông số Khối 1 (màu nền, ảnh, viền, bo góc, bóng, độ đậm).
  - Bỏ phân biệt Khối màu đặc và Khối ảnh: có ảnh là khối ảnh, không có ảnh là khối màu đặc.
- Kéo khối: kéo góc thì giữ tỉ lệ hiện tại; kéo cạnh thì kéo tự do theo phương đang kéo, tỉ lệ chuyển về Tự do.

**A1. Text**
- Bỏ dòng "Audio của Text 1" và dòng hướng dẫn "Khi dạy, bấm biểu tượng loa ở góc để nghe". Làm tương tự cho Audio ở khối Hình và các khối khác.
- Dòng tên audio ("Hello Puppy") dịch xuống để dóng hàng với nhãn Audio và nút x.
- Ẩn lúc đầu / Khóa: đưa vào trong, mép trái ô tích "Ẩn lúc đầu" thẳng cột với mép trái các ô phía trên.
- Hàng Xoay: thêm icon Reset mờ ngay trước ô số để đưa về 0 độ.
- Quick menu Text: khi có nhiều Text, đổi `[Text x/y ▼]` thành `< text x/y ▼ >`; đổi "+ Audio" thành icon loa. Quick menu gồm Cỡ, Màu chữ, Căn lề, Khít cao, Loa; các nút tác động lên Text đang chọn ở `< text x/y ▼ >`.

**A2. Hình**
- Thanh công cụ: Hình, Tròn, Ảnh, Line, Nền → bỏ Ảnh (còn Hình, Tròn, Line, Nền). Gộp Màu đặc và Ảnh theo mục Cấu trúc panel ở Nhóm 0.
- Khối ảnh: ô "Tải ảnh lên" đang dính sát ô Phóng ảnh; hàng Tệp ảnh chưa có nút x để xóa ảnh đã tải.
- Quick menu Hình: thêm `< Hình x/y ▼ >` ở đầu, các nút sau tác động lên Hình đó. Tiếp theo: Màu nền, Tỷ lệ hiện tại, Hình dạng (chữ nhật / tròn), icon Ảnh, Text, Audio (thêm vào Hình hiện tại), Nghe thử. "+ Hình" đưa vào trong `< Hình x/y ▼ >`, nhất quán với Text.

**A5. Audio**
- Nút Audio độc lập: tăng khoảng cách giữa hàng Link và các hàng trên.
- Nút Audio trong khối: theme mặc định (nền 1E) thì nút nền trắng, viền đen. Đổi màu nền khối thì nút Audio lấy màu nền và viền của khối, thêm bóng đổ.
- Thanh hover của nút Audio: đồng bộ với khối. Nền hover trắng; các màu khác lấy theo viền của khối, tự chỉnh theo màu nền khối.

**A7, A9. Icon, Nút**
- Icon Play mặc định đỏ, nhưng vẫn tự đổi độ theo luật như nút Icon khi màu nền thay đổi.
- Nút mặc định giống Icon: cỡ M, nền trắng, viền đen, không bóng, góc bo tự động (không bo hết cỡ như hiện nay).
- Khi đổi màu nền hoặc kích thước nút thì tự đổi màu chữ, màu và độ dày viền, bóng theo luật tự động.

**B. Block và nhóm**
- B1.6 Quick menu Block: có cả "+ Cột" lẫn "+ Hàng" (hiện chỉ có một trong hai theo hướng).
- B3 Quick menu Nhóm: mục sổ xuống cũng icon hóa tối đa; icon có chú thích nhỏ khi rê chuột. Không áp cho nội dung trong menu ⋯.

**C. Card và Quiz**
- C1.1 Content Card: chuẩn lại khoảng cách giữa "Tải ảnh lên" và hàng Khung cắt. Đưa nút Nghe sang bên trái (đang ở bên phải tiêu đề).
- C1 Tự động màu (vấn đề lớn nhất): các thành phần trong card chưa tự đổi màu triệt để theo màu nền. Ảnh cho thấy tag thành ô trắng trống, nút loa thành vòng trắng mất icon, thanh tiến độ khó thấy.
- Theme, bộ màu chủ đạo: thêm mục bộ màu chủ đạo. Claude tính vài bộ màu (một mặc định, các bộ khác chọn thêm); mỗi bộ quyết định màu mặc định của mọi thành phần trong app một cách hài hòa. Người dùng ghi đây là yêu cầu rất quan trọng, cần xử lý triệt để.
- C2 Quiz Card, breadcrumb: bỏ việc chọn tới từng đáp án; câu hỏi và đáp án phải đi cùng nhau.
- C2 Quiz Card, Kiểu: viền khung Card có nút chọn màu; bóng đổi từ dropdown (soft / none / solid) sang 3 icon như khối Hình, chọn bóng đặc thì hiện ô màu.
- C2 Quiz Card, danh mục Phần: đưa Câu hỏi lên trên Media; Media đổi thành Khung Hình; Nút nghe đổi thành Nút Audio; Khung Hình và Nút Audio thụt vào một cấp, là tập con của Câu hỏi.
- C2 Quiz Card, Nội dung chung: tạo hai nút con Khung Hình và Nút Audio (bật / tắt để hiện ảnh / video và nút audio lên màn); chuẩn lại khoảng cách từ "Tải ảnh chung lên" tới Chỉnh khung.
- C2 Quiz Card, tự động màu: mọi thành phần theo màu nền card; không có nền thì theo màu đáp án; đáp án cũng không có màu thì về một màu nào đó hoặc chọn tay. Viền, bo, bóng của đối tượng nào thì tự theo kích thước của chính đối tượng đó.
- C2 Quiz Card, kiểu đáp án: chỉ ảnh thì ảnh bám đủ 4 lề khung đáp án. Ảnh – Text: ảnh bám lề trên, trái, phải; text dưới; tất cả nằm trong khung đáp án.

**D. Layer bài học, Lesson plan, Take note**
- D2.2 Lề khung bài học: hiện lề trên khá rộng, lề trái, phải, dưới bằng 0. Đề nghị lề 4 cạnh = 20, mọi block con nằm trong đó. Thêm vào panel Khung bài học mục chỉnh Lề 4 cạnh (mặc định 20) và Khoảng hở (mặc định 20).
- D2 Nút Audio khi dạy: khi mở, thanh hover bị đối tượng và block khác che dù nút tạo sau. Đề nghị khi mở thì nút hiện lên trên cùng của task.
- D4.1 Thanh công cụ: danh sách Đoạn, Tiêu đề quá to, xấu; thu nhỏ về cỡ chữ như "Đoạn" trong ô. Tăng chiều cao thanh công cụ một chút cho icon dễ nhìn. Bỏ nút Xong, mặc định tự lưu.
- D4.1d Dropdown: cách trình bày đang rối. Đề nghị: bấm nút thì ra popup nhỏ để nhập nội dung; đóng popup thì trên màn chỉ còn một nút dropdown.
- D4.1g Ảnh / Audio / Video: cụm Tải lên và Link đang chiếm cả một hàng, quá xấu. Đề nghị: bấm nút thì hiện popup nhỏ ngay cạnh với 2 lựa chọn Link và Tải lên.
- D4.3c Hyperlink: giao diện "Mở: hỏi / trong app / cửa sổ mới" quá xấu và cục. Đề nghị thanh mảnh lại, nét viền mảnh, thu chữ về một cỡ. Hiện không mở được link trong app.

**H2. Khung nổi**
- Khung nổi Video không bám hết khung nổi (dải trống trên, dưới, hai bên).

**Đã chốt khi hỏi lại (17/11/2026)**
1. **Nút Audio trong Khối Hình / Text** (thay cho hai câu lệch ở Cấu trúc panel và A5; người dùng ghi trước đó chưa đúng, giao Claude tự cân theo luật):
   - Nền nút = màu nền của khối.
   - Viền nút = màu tương phản với màu nền, cho dễ thấy.
   - Khối ảnh hoặc khối không có nền: nút tự lấy màu theo hệ thống, dựa trên bảng màu của theme (phần cài đặt theme).
   - Mọi nút Audio này có đổ bóng cho dễ nhận ra.
2. **"nền 1E"**: đã giải thích ở câu 1, không còn là yêu cầu riêng.
3. **Nút mặc định cỡ M** (Icon vẫn cỡ S).
4. **Nhãn X, Y, W, H đặt sau số**, như đơn vị (ví dụ `139 X`).
5. **Lề khung bài học là lề riêng của khung** (mặc định 20), khác lề trang 30. Mục đích: block con và đối tượng đặt trong khung bài học không bị sát mép.
6. **Ô tích**: mục nào tích hoặc không tích mà không có đề xuất kèm theo đều được xem là người dùng đồng ý với hiện trạng. Theo đó D1, C1.1 (Audio căn giữa), 0.2 (nhãn trong ô), D4.3a, D4.3b và L4 coi như đồng ý. D4.3a, D4.3b và L4 vẫn hoãn như nhật ký ghi. Mục nào có đề xuất kèm theo thì làm theo đề xuất.

## Chưa nhập

Không còn. Doc checklist rev 5519 đã có nhóm K và L; mọi mục đều tích, không kèm đề xuất, coi như đồng ý hiện trạng (câu chốt 6). Riêng K8, K9 (nút Audio một kiểu cho cả slide) được thay bằng câu chốt 1. Giải pháp cho đồng bộ lần 10: `docs/GIAI-PHAP-DONG-BO-10.md`.

## Ý kiến sau 0.7.22 (đồng bộ lần 11; doc checklist rev 2174, 17/11/2026)

Quy ước tick của người dùng: tick và không đề xuất = giữ hiện trạng; có đề xuất = làm theo đề xuất; mục để trống mà có đề xuất = hiện trạng chưa đạt. Câu cụt "Áp dụng điều…" ở mục 2 người dùng bảo bỏ qua. Ảnh mẫu B2 (hai icon còn lại của menu Task): người dùng tick, không nói thêm, giữ 3 icon.

1. **Panel Khối Hình** (ảnh Nội dung: Nền, Viền, Bo góc, Bóng, Độ đậm, Chữ trên hình, Audio). Hiện muốn chọn hình phải vào Màu nền rồi chọn tải ảnh lên. Đổi: tách "Tải ảnh lên" thành một hàng riêng `Ảnh [Tải ảnh lên]`; có ảnh thì hiện tên ảnh ở hàng Ảnh như hàng Audio (xóa ảnh bằng nút x ở tên ảnh); có ảnh thì khối dùng ảnh, không có thì dùng Màu nền. (`0.7.23`)
2. **Panel Quiz Card** (ảnh danh mục Phần): cân lại vị trí các nút gạt của Nội dung chung và Câu hỏi cho thẳng hàng với các nút phía trên. Bỏ mục **Trạng thái** trong Panel Quiz Card vì không có vai trò. (`0.7.23`)
3. **Quick menu Khối Hình:** sắp xếp lại và bổ sung: `< Hình x/y >` [Hình dạng: Chữ nhật / Tròn] [Tỷ lệ] [Màu nền] [Ảnh] [Text] [Audio] [Nghe thử (nếu có)] [Trigger] [...]. Tất cả dùng icon; Trigger dùng icon tia sét. Bấm Trigger có các lựa chọn nhanh: Bấm để phóng to; Bấm để Hình kế tiếp (disable khi chỉ có 1 Hình); Bấm để trình chiếu (disable khi chỉ có 1 Hình; hiện một khung nổi toàn màn hình nếu thuộc Base layer, hoặc toàn khung bài học nếu thuộc Task; khi trình chiếu có thumbnail nhỏ ở dưới để chọn hình muốn xem); Bấm để mở Layer (chọn nhanh một Layer hiện có trong slide); + Trigger mới (chỉnh ở Panel). (`0.7.23`)
4. **Quick menu Text:** `< Text x/y >` [Cỡ] [Lề] [Màu chữ] [Khít cao] [Audio] [Nghe thử]. (`0.7.23`)
5. **Nút:** khi tạo cũng có viền, cỡ viền và màu viền tự động. Trả lời người dùng: nếu đã có rồi thì thôi, giữ cơ chế viền tự động đã thiết lập (không đổi).
6. **Theme › Bộ màu:** hiện rõ các ô màu của từng set để người dùng trực quan. (`0.7.23`)
7. **Quiz Card, màu và đáp án.** (a) Quiz Card đã đổi nền sang đỏ: ảnh 1 (chế độ sửa) màu text của nút (Submit) không tự đổi; ảnh 2 (xem trước) mất tất cả màu chữ của nội dung, của nút và màu icon Làm lại. (b) Đáp án dạng Ảnh: phải cho phép chỉnh khung các ảnh của từng câu trong đáp án (thu phóng, chỉnh tâm ảnh) như các khối khác. (`0.7.23`)
8. **Trình soạn Lesson plan / Take note.** (a) Thanh công cụ: mở rộng chiều cao sao cho khung con nhỏ có menu Task nằm chính giữa khung, đồng thời cho to các icon lên theo tỷ lệ. (b) Thanh dropdown Đoạn: thu nhỏ chữ trong các mục chọn (Đoạn, Tiêu đề 1, 2, 3) về bằng cỡ chữ của Đoạn đang ở trong khung; mở rộng ô Đoạn cho cân đối. (c) Vùng soạn thảo: để tất cả text trong cùng một vùng soạn thảo (người dùng ghi "kiểu Google Sheet"; đã xác nhận là vùng liền mạch như trình soạn văn bản), không tách mỗi Enter là một vùng. (d) Trình chiếu khung nổi: khi bật khung nổi thì bỏ nút x của khung nổi, dùng nút X ở menu dọc phải làm nút tắt khung nổi, hoặc bấm vùng đen bên ngoài khung nổi để tắt; giữ nút Phóng to toàn màn hình; lý do: hiện có 2 nút x gây rối. (a, b, d: `0.7.23`; c: `0.7.24`)
9. **Liên kết:** vẫn chưa xem được link trong app (phải nghiên cứu để tìm giải pháp). Người dùng hỏi thêm (chat): có thể có liên kết dạng gốc, chỉ trình chiếu nội dung lõi, không kèm giao diện, công cụ, thanh điều hướng của trang? Đã chốt làm **bậc 1** (không cần máy chủ): tệp trực tiếp (ảnh, PDF, video, âm thanh) và bài Wikipedia / Wikimedia; bậc 2 (dịch vụ chế độ đọc cho trang bất kỳ) chờ người dùng quyết. (`0.7.23`: thêm địa chỉ nhúng; `0.7.24`: bậc 1)
10. **Hover loa** (việc còn phải sửa, đã tick) và **‹ › ở Panel cấp Câu Quiz Card** (đã tick): làm ở `0.7.23`.
