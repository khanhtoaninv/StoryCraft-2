# Kế hoạch tự kiểm thử bằng tay · mốc 0–6

Dành cho người duyệt. Mỗi dòng là một việc làm và kết quả mong đợi; đánh dấu `[x]` khi đạt, ghi lỗi vào cột cuối của bảng "Lỗi tìm thấy".
Bộ kiểm tự động không thay thế phần này: nó không "nhìn" được cảm giác kéo thả, độ đẹp, độ rõ chữ.

## 0. Chuẩn bị
- Chạy app: `npm ci` (lần đầu) rồi `npm run dev`, mở địa chỉ in ra (thường `http://localhost:5173`). Dùng Chrome hoặc Edge bản mới.
- Số bản hiện ở thanh trên (chữ nhỏ cạnh trạng thái lưu), đối chiếu với `version` trong `package.json` (hai số phải giống nhau).
- Nên mở thêm một cửa sổ ẩn danh để thử "máy sạch" (chưa có dữ liệu).
- Kích thước màn hình thử: 1280 × 720 và 1920 × 1080.
- Tệp mẫu: `docs/vi-du/course-mau.json`. Ảnh thử: một vài ảnh PNG/JPG bất kỳ; một tệp mp3 và một tệp mp4 ngắn.
- Mẹo: mở DevTools (F12) tab Console; **mọi dòng đỏ trong lúc thao tác là lỗi cần ghi lại**.

## Mốc 0 · Khung ứng dụng
- [ ] Mở app: thấy thanh trên, thanh bên trái, màn thao tác ở giữa, Panel bên phải, thanh công cụ.
- [ ] Ở 1280 × 720 và 1920 × 1080 khung không bị cắt, không có thanh cuộn thừa.
- [ ] Nút sáng / tối đổi được; tải lại trang vẫn nhớ.
- [ ] Kéo cạnh thanh bên và Panel đổi độ rộng; thu gọn / mở lại được; tải lại vẫn nhớ.
- [ ] Bấm Tab đi hết các nút: có vòng tiêu điểm nhìn thấy rõ ở mọi nút.

## Mốc 1 · Dữ liệu, lưu trữ, hoàn tác
- [ ] Màn danh sách: tạo course mới (chọn tên, tỉ lệ khung, theme); mở được.
- [ ] Nhân bản, đổi tên, xóa course: xóa luôn có hỏi xác nhận.
- [ ] Nhập `course-mau.json`: có course mới, mở ra thấy nội dung đủ.
- [ ] Sửa gì đó (thêm Text) → Ctrl Z hoàn tác → Ctrl Shift Z (hoặc Ctrl Y) làm lại: đúng từng bước.
- [ ] Thao tác nhanh liên tiếp (gõ chữ, kéo ô số) gộp thành một bước hoàn tác; thử 20 thao tác khác nhau, hoàn tác hết được.
- [ ] Tải lại trang (F5) sau khi thấy "Đã lưu": dữ liệu còn nguyên, mở lại đúng course.
- [ ] Xuất course ra tệp JSON, xóa course, nhập lại: giống hệt (mở so tên, số slide, nội dung).
- [ ] Nhập một tệp JSON sai (đổi đuôi tệp ảnh thành `.json`, hoặc xóa vài dấu ngoặc): có thông báo lỗi, course đang mở không hỏng.

## Mốc 2 · Thanh bên, màn thao tác, đối tượng cơ bản
**Thanh bên (Scene / Slide / Layer)**
- [ ] Thêm / nhân đôi / xóa scene, slide, layer (xóa có hỏi). Đổi tên tại chỗ (bấm đúp). Kéo đổi thứ tự. Thu gọn / mở.
- [ ] Mỗi đối tượng trong cây Layer có nút Khóa và Xóa trên hàng; khóa thì không kéo được, xóa có hỏi. (Bản 0.6.5: layer không còn nút mắt / khóa.)
- [ ] Trash: xóa đối tượng → vào Trash → khôi phục về đúng chỗ; xóa hẳn có hỏi.

**Đối tượng** (thử đủ 7 loại + Audio, Video): Text, Hình, Nút, Line, Nền, Hotspot, Icon.
- [ ] Chèn từ thanh công cụ (bấm nút) và kéo nút thả vào màn thao tác.
- [ ] Kéo dời; đổi cỡ bằng 8 tay nắm; xoay bằng tay nắm xoay (Shift = bước 15°); có đường bắt dính khi gần mép / tâm.
- [ ] Chọn nhiều bằng kéo khung chọn và Shift/Ctrl + bấm; đổi cỡ / xoay cả cụm.
- [ ] Phím: Ctrl C / X / V / D (nhân đôi), Ctrl G (nhóm) / Ctrl Shift G (bỏ nhóm), Ctrl A, Delete, mũi tên (Shift = bước lớn).
- [ ] Căn trái / giữa / phải / trên / giữa dọc / dưới; chia đều (cần từ 3 đối tượng); đưa lên / xuống một bậc.
- [ ] Panel của từng loại hiện đúng ô; chuyển Cơ bản ↔ Nâng cao.
- [ ] Xóa đối tượng có hậu quả (đang là đích của trigger) → hộp xác nhận liệt kê hậu quả; tick "Không nhắc lại" hoạt động.
- [ ] Text: bấm đúp sửa chữ; bôi đen một đoạn → đậm / nghiêng / gạch chân / màu / cỡ trong dòng.
- [ ] Hình: tải ảnh lên; bấm đúp chỉnh khung cắt (kéo để dời, cuộn để phóng); đổi tỉ lệ 1:1 / 4:3…; thêm nhiều hình (tối đa 12).
- [ ] Audio / Video: tải tệp mp3 / mp4 hoặc dán link; biểu tượng hiện đúng.

## Mốc 3 · Block
- [ ] Chèn Block từ nút Block (và từng mẫu trong ▾: 1 cột, 2 cột, 3 cột, Hàng ảnh–chữ, Lưới 2 × 2, Danh sách dọc).
- [ ] Panel Block: flex ↔ lưới, hướng, xuống dòng, khoảng, lề, căn: màn thao tác đổi ngay.
- [ ] Kéo một đối tượng vào Block: có vạch chỉ chỗ thả; vào Block thì mặc định lấp đầy ngang. "Tự do trong Block" bật ở thanh thao tác nhanh hoặc Panel. (Bản 0.6.4: không dùng Alt khi thả.)
- [ ] Kéo tay nắm khoảng cách và lề của Block: số trên Panel đổi theo.
- [ ] Cỡ con: cố định / lấp đầy / vừa nội dung; đổi cỡ Block thì các con giãn đúng.
- [ ] Dựng "3 hàng, mỗi hàng ảnh + nội dung" bằng Block lồng; nhân đôi hàng, đổi thứ tự hàng, thêm hàng: các hàng tự giãn.
- [ ] Ctrl Alt G gói các đối tượng đang chọn vào Block; nút bỏ Block trả về đối tượng.
- [ ] Nội dung vượt ra ngoài Block: hiện dấu "!" cảnh báo tràn.
- [ ] Lồng quá 6 cấp: có cảnh báo.
- [ ] Đổi tỉ lệ khung course (menu course): Block dàn lại, không vỡ.
- [ ] Lưu một Block vào "Mẫu của tôi" (Panel Block), chèn lại từ ▾.

## Mốc 4 · Theme
- [ ] Course mới với theme "Mặc định": màu, font đúng; đối tượng mới lấy giá trị từ theme.
- [ ] Menu course → đổi sang "Biển đêm": **mọi đối tượng đổi giao diện** (màu, font, bo); **UI của app (thanh bên, Panel, nút) không đổi một chút nào**.
- [ ] Đối tượng đã chỉnh riêng một ô (ví dụ màu chữ) giữ ô đó sau khi đổi theme; các ô khác theo theme mới.
- [ ] Panel: ô nào chỉnh riêng có chấm đánh dấu; bấm chấm = về theme từng ô; nút "Về theme" ở đầu Panel = cả đối tượng.
- [ ] Đổi theme rồi Ctrl Z: quay về theme cũ.
- [ ] Chữ nhỏ dưới ngưỡng chiếu: viền chấm cam trên màn thao tác + dòng cảnh báo ở Panel.
- [ ] Xuất theme ra JSON; nhập lại. Thử nhập theme thiếu khóa (xóa vài mục màu) → được nhập và có báo "lấy mặc định"; nhập theme sai kiểu / tương phản kém → bị từ chối kèm lý do.
- [ ] Bật "giảm chuyển động" của hệ điều hành rồi mở bài (Xem trước): hiệu ứng nền động tắt.

## Mốc 5 · Trigger, biến, trình dạy
**Xem trước và Dạy**
- [ ] Nút Xem trước (thanh trên): chạy từ slide đang mở; Esc thoát. Nút Dạy: toàn màn hình.
- [ ] Phím → ← PageUp/PageDown, Space chuyển slide; nút Trước / Sau; số slide đúng.
- [ ] Mở `course-mau.json`, Xem trước: bấm Start mở Layer Bài học (phần Layer Bài học làm đầy đủ ở mốc 7, ở đây chỉ cần mở / đóng được).

**Trigger** (Panel đối tượng → Tương tác): thử từng cặp, mỗi cặp một đối tượng nhỏ.
- [ ] Sự kiện: bấm, bấm đúp, nhấn giữ, vào slide, rời slide, nhấn phím, biến thay đổi, media kết thúc.
- [ ] Hành động: hiện / ẩn / bật tắt layer; đổi trạng thái; hiện / ẩn đối tượng; chuyển slide; phát / dừng âm; mở link; chuyển hình kế / đổi hình; phóng to ảnh; đặt / cộng / đảo biến; hiệu ứng nhấn mạnh; phát sự kiện ra ngoài.
- [ ] Biến: tạo biến số; nút "cộng 1" nhiều lần; trigger có điều kiện `>=` chạy đúng khi đủ; chữ có `%tên biến%` cập nhật.
- [ ] Slide đặt "Vào lại": **reset** → quay lại slide thì mọi thứ về đầu; **keep** → giữ trạng thái.

**Layer phụ**
- [ ] Layer phụ có "ẩn layer khác", "chặn bấm xuống dưới", nút ✕, "dừng layer nền": bật / tắt từng cái, kiểm tra khi dạy.
- [ ] Mở layer A rồi từ A mở layer B: đóng B quay về A, đóng A quay về slide (lùi từng cấp).
- [ ] Layer Audio, Video, Ảnh (gallery), Link: mỗi loại chạy đúng khi mở; video đóng được khi hết (nếu bật).
- [ ] Khung nội dung (`box`) của layer thường: khi dạy đối tượng bị cắt theo khung; khi soạn thấy viền đứt.

**Trạng thái, hiệu ứng, âm**
- [ ] Trạng thái Click / Selected / Disabled: chỉnh ở Panel, khi dạy đổi đúng; Disabled thì không bấm được.
- [ ] Hiệu ứng bấm (lún, trượt…), hiệu ứng vào, hiệu ứng nhấn mạnh chạy; **bật giảm chuyển động của hệ điều hành** thì tắt.
- [ ] Đối tượng có âm hoặc dẫn tới video **luôn có biểu tượng báo trước** ở góc.
- [ ] Hai âm cùng lúc: bấm đối tượng thứ hai thì âm thứ nhất dừng (chỉ một âm tại một thời điểm); bấm lại chính nó thì dừng.
- [ ] Theme "Biển đêm": thấy cảnh nền (Panel Slide → Cảnh nền), nền động bong bóng chỉ khi dạy, âm bấm chung "pop" khi bấm nút.

## Mốc 6 · Content Card và Quiz Card
**Thư viện Content Card** (nút Content Card trên thanh công cụ)
- [ ] Mở thư viện: 5 tab dạng + "Mẫu của tôi"; ảnh thu nhỏ vẽ đúng màu theme; Esc đóng.
- [ ] Chèn từng dạng, ít nhất 2 mẫu mỗi dạng: Card ảnh (5 mẫu), Card thông tin (4), So sánh (3), Flashcard (3), Sơ đồ (Spider, Venn, Tree, Flow).
- [ ] Kéo nút Content Card thả vào màn thao tác (chèn tại chỗ thả).

**Soạn Content Card**
- [ ] Bấm đúp chữ trên card: sửa tại chỗ, bấm ra ngoài là lưu; Ctrl Z hoàn tác.
- [ ] Bấm một phần của card (ảnh, mô tả…): Panel hiện "Phần: …" với ô của phần đó.
- [ ] Công tắc Phần bật / tắt: phần hiện / mất ngay.
- [ ] **Đổi mẫu trong cùng dạng không mất nội dung** (nhập chữ → đổi mẫu → đổi lại: chữ còn). Đổi sang dạng khác: chữ trùng tên (tiêu đề…) được giữ.
- [ ] Ảnh: tải ảnh lên; bấm đúp phần ảnh để kéo dời / cuộn phóng / Esc xong; đổi tỉ lệ ảnh; bố cục dọc / ngang / phủ ảnh.
- [ ] So sánh: thêm cột (tối đa 4), xóa cột (có hỏi), đổi thứ tự cột, kiểu đánh dấu, ảnh đầu cột.
- [ ] Flashcard: Panel đổi mặt đang soạn Trước / Sau, kiểu lật; thêm ảnh / âm cho từng mặt.
- [ ] Sơ đồ: đổi kiểu Spider ↔ Tree ↔ Flow ↔ Venn (chữ giữ), đổi số nhánh / vòng / bước, hướng Flow; gắn ảnh cho một ô.
- [ ] Co đều: kéo **góc** → cả card phóng cùng chữ (chữ co ngay lúc kéo); kéo **cạnh** làm card rộng hơn hẳn → bố cục đổi dọc → ngang.
- [ ] Thu nhỏ card hoặc hạ chiều cao: phần kém quan trọng tự ẩn, tiêu đề không bao giờ ẩn, có viền cảnh báo khi soạn.
- [ ] Hệ số co dưới 1,5: cảnh báo chữ nhỏ.
- [ ] Mục Kiểu: đổi nền / màu nhấn / bo / bóng; chấm "chỉnh riêng" + về theme từng ô + nút "Kiểu về theme". Đổi theme course: ô theo theme đổi, ô chỉnh riêng giữ.
- [ ] Lưu vào Mẫu của tôi; chèn lại từ thư viện (tab "Mẫu của tôi"); mở course khác vẫn thấy mẫu; xóa mẫu có hỏi.
- [ ] Card có đủ thuộc tính đối tượng chung: kéo, xoay, ẩn lúc đầu, khóa, hiệu ứng vào (các phần hiện so le, cách nhau khoảng 0,1 s), trigger bấm.
- [ ] Khi dạy: flashcard bấm lật qua lại, nút ↻ về mặt trước, Enter / Space cũng lật; Card ảnh mẫu "Video" bấm nút phát chạy được video đã gắn; nút nghe phát tệp âm (chưa có tệp thì máy đọc tiêu đề).

**Quiz Card**
- [ ] Thư viện Quiz Card: 5 dạng (Chọn đáp án 9 mẫu, Ghép và kéo thả 6, Điền gõ viết 4, Đúng / Sai 2, Gạch chân 1); chèn từng mẫu được.
- [ ] Panel: đổi câu hỏi, sửa đáp án, tick đáp án đúng (khi soạn, đáp án đúng có viền đứt), thêm / xóa đáp án và câu, đổi kiểu câu, ảnh / âm / gợi ý / giải thích / điểm cho câu.
- [ ] Thêm nhiều câu, mỗi câu một kiểu; chuyển câu bằng nút "Câu 1, Câu 2…".
- [ ] Đổi mẫu trong cùng dạng: câu và đáp án giữ nguyên.

**Làm bài khi dạy** (Xem trước): với **mỗi kiểu câu** thử ba tình huống: đúng, sai (còn lượt), sai đến hết lượt.

| Kiểu | Cách trả lời | Mong đợi |
|---|---|---|
| Chọn một | bấm đáp án (+ Submit hoặc tự chấm tùy mẫu) | đúng: chữ "Great!" (theo theme), âm, pháo giấy |
| Chọn nhiều | tick nhiều rồi Submit | chỉ đúng khi đúng đủ tập |
| Đúng / Sai | bấm True / False (từng dòng nếu là danh sách) | |
| Gạch chân | bấm từ cần gạch rồi Submit | |
| Viết / Gõ | gõ vào ô, Enter hoặc Submit | không phân biệt hoa thường, thừa khoảng trắng vẫn đúng |
| Điền chỗ trống | gõ từng chỗ | chỗ có nhiều đáp án "a/b" nhận cả hai |
| Kéo thả ghép cặp / thẻ trên đích dưới | kéo thẻ vào ô, hoặc bấm thẻ rồi bấm ô | bấm thẻ đã đặt thì gỡ ra |
| Phân loại vào nhóm | kéo thẻ vào nhóm | |
| Kéo từ vào chỗ trống | kéo từ vào chỗ trống trong câu | |
| Nối dây | bấm / kéo từ ô trái sang ô phải | có đường cong nối giữa hai chấm |

- [ ] Sai: chữ "Try again!"; hết lượt: chữ báo, đáp án đúng được đánh dấu xanh, câu bị khóa (không đổi được).
- [ ] Điểm / lượt thử hiện đúng; Panel Chấm: đổi số lượt (0 = vô hạn), ngưỡng đạt, bật "Giảm điểm theo lượt" (lượt 2 một nửa điểm), trừ điểm gợi ý.
- [ ] Gợi ý chỉ hiện khi bấm nút; Giải thích chỉ hiện sau khi chấm xong câu.
- [ ] Nhiều câu: nút "Tiếp" sang câu sau; cuối cùng hiện tổng điểm và Đạt / Chưa đạt theo ngưỡng. Mẫu "Nhiều câu cùng lúc": một Submit chấm tất cả.
- [ ] Nút ↺ làm lại: điểm, lượt, trạng thái về đầu.
- [ ] Bật "Xáo đáp án": đáp án đổi thứ tự mỗi lần mở; tắt thì giữ thứ tự soạn. Thẻ kéo thả luôn bị xáo.
- [ ] **Bàn phím:** Tab vào đáp án, mũi tên chuyển, Enter / Space chọn, Tab tới Submit + Enter; **không bị nhảy sang slide khác**.
- [ ] Đổi theme sang "Biển đêm": chữ phản hồi đổi theo theme ("Correct!" / "Not yet!").
- [ ] Trigger: tạo trigger với nguồn là Quiz Card, sự kiện "Trả lời đúng" / "Trả lời sai" / "Hoàn thành" (ví dụ cộng biến, mở layer "Giỏi lắm"): chạy đúng.

**Quiz đối tượng** (nút Quiz ▾): chèn đủ 5 loại: Chọn một, Chọn nhiều, Kéo thả, Nhập chữ, Quiz vùng bấm.
- [ ] Panel: sửa đáp án, đánh dấu đáp án đúng, số cột, lượt thử, điểm.
- [ ] Quiz vùng bấm: chèn vài Hotspot, vào Panel của Quiz tick "Vùng" và "Đúng"; khi dạy bấm vùng sai → báo sai, bấm vùng đúng → báo đúng.
- [ ] Khi dạy cả 5 loại chấm đúng / sai / hết lượt và phát sự kiện cho trigger.

## Kiểm chéo cuối cùng
- [ ] Tải lại trang giữa chừng: card, quiz, theme còn nguyên (nhớ chờ "Đã lưu").
- [ ] Xuất course có card + quiz ra JSON, nhập lại, Xem trước: mọi thứ chạy như trước.
- [ ] Mở `course-mau.json` ở Xem trước: Flashcard, Quiz Card, Card ảnh trong mẫu hiện và chạy được.
- [ ] Thử ở chế độ sáng và tối của app: không có chữ mất tương phản.
- [ ] Console không có dòng lỗi đỏ.

## Kiểm lại sau 4 đợt cải thiện (bản 0.6.6)

Các mục dưới đây là thay đổi theo đánh giá mốc 0–4 của bạn. Dùng `docs/vi-du/course-thu-nghiem.json` hoặc course mới.

**Đợt 1 (0.6.3)**
- [ ] Thanh trên có nút "Theme: …": bấm để đổi theme, nhập, xuất theme; Ctrl Z quay về theme cũ. (Sau đó kiểm lại 6 mục theme của mốc 4.)
- [ ] Sửa chữ: bôi chữ đậm thì nút B sáng; đưa con trỏ sang chữ thường thì nút tắt (tương tự I, U).
- [ ] Scene nào cũng thu gọn được, kể cả scene chứa slide đang mở.
- [ ] Cây đối tượng: hàng trên cùng là đối tượng nằm trên cùng ở màn thao tác; kéo thả hàng đổi đúng thứ tự.
- [ ] Hotspot là tấm xanh trong suốt khi soạn; Xem trước thì vô hình.
- [ ] Xóa course ở màn danh sách có hỏi xác nhận.

**Đợt 2 · Block (0.6.4)**
- [ ] Bấm nút Block: hiện bảng thumbnail 9 dạng + Mẫu của tôi; bấm để chèn hoặc kéo vào khung.
- [ ] "1 cột" thấy viền Block con như "2 cột", "3 cột".
- [ ] "Hàng ảnh–chữ" / "Hàng 2 ô": chọn một hàng rồi Ctrl D → ra hàng mới bên dưới (không thành 4 ô một hàng); các hàng tự chia đều.
- [ ] Chọn Block: thanh thao tác nhanh và Panel có "+ Thêm hàng / cột / ô".
- [ ] Đối tượng thả vào Block lấp đầy ngang; nhấp đúp tay nắm cạnh = lấp đầy chiều đó; nút "↔ Lấp đầy ngang", "↕ Lấp đầy dọc" bật / tắt.
- [ ] Panel Block: nút liên kết bốn cạnh lề (mặc định bật); tắt thì hiện ô từng cạnh. Kéo tay nắm lề theo đúng trạng thái liên kết.
- [ ] "Đặt lại khoảng cách và lề" đưa về thông số gốc.
- [ ] Đổi cỡ một con trong Block: hít vào mép con bên cạnh và mép trong của Block.

**Đợt 3 · Thanh bên và Trash (0.6.5)**
- [ ] Thanh bên hai nửa: trên Scene / Slide, dưới Layer / Đối tượng; đối tượng chỉ hiện dưới layer.
- [ ] Layer nào cũng thu / mở được; bấm đối tượng của layer khác thì vào layer đó.
- [ ] Base layer không có nút xóa / nhân đôi, không kéo dời được.
- [ ] Thanh Trash dưới màn thao tác: Ctrl X hoặc kéo đối tượng thả xuống thanh → vào Trash; bấm mục = khôi phục; ✕ = xóa hẳn (có hỏi).
- [ ] Sang layer khác: Trash chỉ hiện đồ đã xóa của layer đó.
- [ ] Content Card, Quiz Card cũng vào Trash và khôi phục được.

**Đợt 4 · Alt + kéo, Audio (0.6.6)**
- [ ] Giữ Alt rồi kéo một đối tượng: ra bản sao ở chỗ thả, bản gốc đứng yên; Ctrl Z bỏ bản sao.
- [ ] Hình có 2–3 hình: Panel → Âm thanh → tải âm 1 (ghi "dùng chung"), tải âm 2 (ghi "→ hình 2").
- [ ] Xem trước: bấm vào Hình thì chỉ chạy việc của Hình (ví dụ trigger "hình kế"), không phát âm.
- [ ] Bấm nút loa ở góc: lần 1 phát, lần 2 dừng; hình 2 đang hiện thì phát âm 2.
- [ ] Đang phát, rê chuột vào nút loa: hiện thanh thời gian (kéo để tua) và nút nghe lại.
- [ ] Mở course cũ (bản 2) có âm khi bấm: âm vẫn còn, nay nghe bằng nút loa.

## Kiểm lại sau đợt sửa theo kiểm tay lần 2 (bản 0.6.9)
Các mục dưới là thay đổi theo ghi chú kiểm tay lần 2 của bạn. Dùng course mới hoặc `docs/vi-du/course-thu-nghiem.json`.

**Lỗi đã sửa**
- [ ] Theme "Biển đêm": bấm một Nút **không có trigger** vẫn nghe tiếng "pop".
- [ ] Block "Lưới 2 × 2": Panel › Bố cục có hai dòng **Số cột**, **Số hàng**. Đặt 4 cột × 3 hàng: lưới có đủ 12 ô, ô nào cũng có viền nét đứt. Giảm xuống: ô trống tự bỏ; ô có nội dung thì hỏi trước, bỏ thì vào Trash.
- [ ] Lưới: thanh thao tác nhanh và Panel có **+ Thêm hàng**, **+ Thêm cột** (thêm đủ cả hàng / cột ô trống).
- [ ] Quiz Card "Chọn hình đúng": ở cuối mỗi dòng đáp án có nút tải hình; tải xong ô đáp án hiện ảnh thay emoji. Ảnh câu hỏi tải lên thì phần Media tự bật nên thấy ngay.
- [ ] Hình hẹp (rộng khoảng 140) có âm: khi đang phát, rê chuột vào nút loa thấy **trọn** thanh thời gian (không bị cắt), kể cả khi Hình nằm trong Block hẹp.
- [ ] Mở layer Audio / Video / Ảnh / Link: nút loa của Hình ở Base layer **không** nổi lên trên layer đang mở.
- [ ] Content Card: mục **Kiểu** mở sẵn. Card ảnh: Panel có mục **Ảnh, video, âm thanh** ngay cả khi chưa bấm vào phần nào; tải lên thì phần tương ứng tự bật (kể cả video của mẫu Video).

**Dễ tìm hơn**
- [ ] Bỏ chọn mọi thứ (Panel Slide): mục **Khung và theme (cả course)** có ô **Tỉ lệ khung** và nút **Đưa cả slide về theme**.
- [ ] Chọn một Block: thanh thao tác nhanh có **Lưu vào Mẫu của tôi…**; Panel Block có mục riêng **Mẫu của tôi**.
- [ ] Menu course (⋯): **Giảm chuyển động: theo hệ điều hành / luôn giảm / không giảm**. Chọn "luôn giảm" rồi Xem trước: nền động và pháo giấy tắt.
- [ ] Panel layer phụ: mục **Khung cắt (khung nội dung)** có dòng giải thích.

**Hành vi đổi**
- [ ] Chọn một màu trong bảng màu theme cho chữ / nền, rồi đổi theme: màu đã chọn **giữ nguyên**; ô chưa chạm đổi theo theme. Có thông báo "N đối tượng có chỉnh riêng giữ nguyên". Menu course › **Đưa cả course về theme…** (có hỏi) đưa tất cả về theme.
- [ ] Tạo layer mới: "Ẩn layer khác" **tắt** sẵn. Mở layer 2 từ layer 1: layer 1 vẫn hiện bên dưới; đóng layer 2 thì còn layer 1.
- [ ] Panel layer phụ › **Khi mở lại: Đặt lại / Giữ nguyên**. Đặt lại: đóng rồi mở lại layer thì đối tượng trong layer về trạng thái đầu.
- [ ] Trạng thái **Click** (đang bấm): đối tượng tối đi; **Selected**: có viền màu nhấn. Chỉnh riêng ở Panel thì dùng phần chỉnh riêng.
- [ ] Trigger: hành động thứ ba của layer tên là **Đảo hiện / ẩn layer** (Hiện layer và Ẩn layer vẫn là hai hành động riêng).
- [ ] Quiz Card nhiều câu: mặc định là **bài kiểm tra**: mỗi câu một lượt, Submit xong hiện đúng / sai và đáp án đúng, bấm **Tiếp**; hết câu bấm **Kết quả** ra bảng điểm (điểm, Đạt / Chưa đạt, danh sách câu ✓ ✗); **Xem lại** từng câu, **Làm lại** từ đầu. Panel Chấm › tắt "Bài kiểm tra" thì về chế độ luyện tập (thử lại theo số lượt).
- [ ] Màn danh sách: xóa course thì course vào **Thùng rác** (ghi còn 30 ngày); **Khôi phục** được; **Xóa hẳn** có hỏi.

**Hình, Text, Block**
- [ ] Hình: mục Nội dung có cả **Tải ảnh lên…** và **Tải âm thanh cho hình này…**. Hình 2 chưa có âm riêng thì ghi "Dùng âm của hình đầu".
- [ ] Khi dạy: đang phát thì nút loa thành **Stop** (bấm để tắt); rê chuột có nút **Tạm dừng / Phát tiếp** cạnh nút nghe lại. Bấm sang hình kế thì âm cũ dừng.
- [ ] Hình chữ nhật, bấm Dạng **Tròn**: thành hình tròn, đường kính bằng cạnh ngắn; sau đó co kéo tự do.
- [ ] Loại hình chỉ còn **Màu đặc / Ảnh**; chọn Ảnh mà chưa tải tệp thì hiện ảnh mẫu.
- [ ] Panel Text: Căn ngang, Căn dọc, Khung, Bóng, Bóng chữ là icon (rê chuột thấy tên). Panel Block: Căn chính, Căn phụ là icon, đổi theo hướng dàn.

**Content Card**
- [ ] Thư viện Content Card / Quiz Card: các ô mẫu cao bằng nhau.
- [ ] Mục Kiểu: **Không nền**, **Ảnh nền**, **Giãn dòng**; Card ảnh có **Khung ảnh (%)** để chia phần ảnh / phần chữ; Sơ đồ có **Cỡ chữ ô** (Flow có thêm **Cỡ số bước**).
- [ ] Cảnh báo chữ nhỏ chỉ hiện khi **Hệ số co dưới 1,0**.
- [ ] Flashcard: **Loại thẻ** Chữ – Chữ / Chữ – Hình / Chữ – Hình – Video; mỗi mặt gắn được ảnh, video, âm. Thư viện có thêm hai mẫu "Chữ – Hình", "Chữ – Hình – Video".

## Kiểm quick menu (bản 0.6.10)
Danh sách nút từng ngữ cảnh: `docs/QUICK-MENU.md`. Điểm tự quyết: `docs/NHAT-KY.md` mục "Tự quyết (0.6.10)".
- [ ] Chọn lần lượt Text, Hình, Nút, Line, Nền, Audio, Video, Icon, Hotspot, Block, nhóm, Content Card, Quiz Card: quick menu hiện đúng nút của loại, tối đa 6 nút + `⋯`, nằm trên đối tượng, không che tay nắm.
- [ ] Đối tượng sát mép trên khung: menu lật xuống dưới; kéo / đổi cỡ / xoay thì menu ẩn; khi dạy hoặc Xem trước không hiện.
- [ ] Không còn thanh thao tác nhanh cố định dưới thanh công cụ.
- [ ] Text: nháy đúp → thanh B / I / U, cỡ, màu. Cùng thanh đó hiện khi sửa chữ của Nút; khi sửa chữ của card / Quiz Card thanh cũng hiện nhưng nút định dạng mờ (chữ card là chữ thường).
- [ ] Hình loại Màu đặc: menu có "Màu", không có "Đổi ảnh". Hình loại Ảnh: có Đổi ảnh, Chỉnh khung ảnh.
- [ ] Đối tượng nằm trong Block: có một nút "Trong Block" mở popover (lấp đầy ngang / dọc, Tự do, vị trí, ra khỏi Block). Đối tượng bé hoặc khung nhỏ: nút ưu tiên thấp tự vào `⋯`.
- [ ] Nút có giá trị (màu, tỉ lệ…) mở một popover; mở popover khác thì cái cũ đóng; Esc đóng popover trước, Esc lần nữa mới đóng menu.
- [ ] `⋯` và chuột phải đối tượng mở cùng menu dọc; chuột phải không làm mất chọn. Menu có Nhân đôi, Khóa, Xóa (hỏi xác nhận), Ẩn lúc bắt đầu, Hiệu ứng vào, Căn giữa trong khung.
- [ ] Chuột phải chỗ trống: Dán, Chọn tất cả, Chèn Text / Hình / Block tại điểm bấm.
- [ ] Dán kiểu (Ctrl Alt V): sao chép A, chọn B, dán kiểu: B đổi màu, viền, bóng, bo, cỡ chữ theo A; chữ, vị trí, kích thước, trigger của B giữ nguyên; Ctrl Z hoàn tác một bước.
- [ ] Chọn 3 Text: menu có màu chữ, cỡ cùng nút dàn trang. Chọn Text lẫn Hình: chỉ nút chung.
- [ ] Quiz Card nhiều câu: menu theo câu đang hiện (kiểu câu, thêm đáp án, đặt đáp án đúng, + Câu, Xóa câu hỏi xác nhận). Nút "Chấm" mở popover lượt thử / Submit / xáo.
- [ ] Quiz đối tượng (Chọn một / Chọn nhiều): bấm một đáp án thì có Đặt là đáp án đúng, + Thêm đáp án, Xóa đáp án, ← Quiz. Hotspot là vùng của Quiz vùng bấm: có Đặt là vùng đúng.
- [ ] Bàn phím: Shift F10 / phím Menu mở menu; F6 vào thanh nổi, mũi tên đổi nút, Enter bấm, Esc về màn thao tác.
- [ ] Card: bấm một phần rồi Esc: chỉ thoát phần, vẫn chọn card; breadcrumb có cấp phần.
- [ ] Text chỉ chọn: nút "Co khít chữ" khớp khung với chữ.

**Bản 0.6.11 (7 điểm đổi)**
- [ ] Card: bấm đúp tiêu đề, bôi chữ, bấm **B**: chữ đậm và còn đậm sau khi bấm ra ngoài; Xem trước vẫn đậm. Ô ở Panel hiện chữ thường.
- [ ] Hình: quick menu **+ Thêm chữ** → gõ chữ ngay trên hình; lần sau nút thành **Sửa chữ**. Nháy đúp Hình có ảnh vẫn là chỉnh khung ảnh.
- [ ] Card chưa chọn: bấm vào tiêu đề chỉ chọn cả card; bấm thêm lần nữa mới chọn phần tiêu đề. Esc: phần → card → bỏ chọn.
- [ ] Block lồng trong Block: con của Block trong → "Trong Block" › **Ra khỏi Block**: con sang Block ngoài, đứng ngay sau Block trong.
- [ ] Nút: **+ Trigger** › chọn một mục: Panel mở mục Trigger, trigger mới có viền nhấn.
- [ ] Text / Block: **Nền ▾** có bảng màu theme, **Không nền**, **Theo theme**.
- [ ] Audio: **▶ Nghe thử** phát, nút thành **■ Dừng**; Text có âm: Nghe thử (trên thanh hoặc trong `⋯`).

## Lỗi tìm thấy
| # | Mốc | Bước tái hiện | Mong đợi | Thực tế |
|---|---|---|---|---|
| 1 | | | | |

## Chưa có ở mốc 0–6 (đừng tính là lỗi)
Layer Bài học, Task, Task Quiz (mốc 7); Thư viện tài nguyên, giọng máy đọc nâng cao, Kho bài, Giáo trình, xuất / nhập Mẫu của tôi, Ctrl K (mốc 8); trợ năng và hiệu năng toàn diện (mốc 9). Dời khung `box` của layer bằng chuột chưa có (chỉ có ô số).
