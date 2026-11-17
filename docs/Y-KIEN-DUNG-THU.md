# Ý kiến dùng thử theo từng đối tượng (bản chụp từ doc)

- **Doc gốc (nơi người dùng nhập, KHÔNG tạo lại):** https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr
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

Nhóm D đến J.
