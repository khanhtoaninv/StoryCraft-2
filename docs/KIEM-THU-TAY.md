# Kế hoạch tự kiểm thử bằng tay · bản 0.6.12

Dành cho người duyệt. Mỗi dòng là một việc làm và kết quả mong đợi; đánh dấu `[x]` khi đạt, ghi lỗi vào bảng "Lỗi tìm thấy" ở cuối.
Bộ kiểm tự động (0.6.11: đơn vị 220/220, trình duyệt 256/256; 0.6.12 chỉ chạy phần liên quan: đơn vị 13/13, quick menu 25/25) không thay thế phần này: nó không "nhìn" được cảm giác kéo thả, độ đẹp, độ rõ chữ, độ thuận tay.

**Đã bỏ so với bản kế hoạch cũ:** toàn bộ các mục kiểm mốc 0–6 và mục "sau 4 đợt cải thiện (0.6.6)", vì lần kiểm tay thứ hai (bản 0.6.8, 13/11/2026) đã chạy qua và chỉ báo các lỗi đã được sửa ở 0.6.9 (xem nhật ký). Nếu lần đó bạn chưa thử mục nào, nói tôi để thêm lại.
**Thứ tự nên làm:** 0.6.12 (Windows) → A (sửa lỗi 0.6.9, bạn chưa thấy) → B (quick menu, mới) → C (hồi quy ngắn những chỗ quick menu động tới).

## 0. Chuẩn bị
- **Windows (PowerShell):** lấy bản mới nhất rồi chạy.
  ```powershell
  git fetch origin
  git checkout claude/jolly-volta-q5dzga
  git pull
  npm ci
  npm run dev
  ```
- Chạy app: `npm ci` (lần đầu) rồi `npm run dev`, mở địa chỉ in ra (thường `http://localhost:5173`). Dùng Chrome hoặc Edge bản mới.
- Số bản hiện ở thanh trên (chữ nhỏ cạnh trạng thái lưu), đối chiếu với `version` trong `package.json` (hai số phải giống nhau).
- Nên mở thêm một cửa sổ ẩn danh để thử "máy sạch" (chưa có dữ liệu).
- Kích thước màn hình thử: 1280 × 720 và 1920 × 1080.
- Tệp mẫu: `docs/vi-du/course-mau.json`. Ảnh thử: một vài ảnh PNG/JPG bất kỳ; một tệp mp3 và một tệp mp4 ngắn.
- Mẹo: mở DevTools (F12) tab Console; **mọi dòng đỏ trong lúc thao tác là lỗi cần ghi lại**.

## 0.6.12. App chạy được trên Windows
Bản 0.6.12 sửa lỗi `focusQuickBar` do `QuickMenu.tsx` và `quickMenu.ts` trùng tên không phân biệt hoa thường (đã đổi `quickMenu.ts` thành `quickLogic.ts`).
- [ ] `npm run dev` trên Windows: trang mở được, không báo lỗi `focusQuickBar`.
- [ ] Thanh trên hiện đúng số bản **0.6.12**.
- [ ] Chọn một đối tượng, nhấn **F6**: tiêu điểm vào quick menu; **Esc** trả về màn thao tác.
- [ ] Thư mục `src\app` chỉ có `QuickMenu.tsx`, `quickItems.tsx`, `quickLogic.ts`, `quickLogic.test.ts` (không còn `quickMenu.ts`).
- [ ] Console (F12) không có dòng đỏ khi mở course thử nghiệm.

## A. Các lỗi và thay đổi của bản 0.6.9 (chưa kiểm tay)
Các mục dưới là thay đổi theo ghi chú kiểm tay lần 2 của bạn. Dùng course mới hoặc `docs/vi-du/course-thu-nghiem.json`.

**Lỗi đã sửa**
- [ ] Theme "Biển đêm": bấm một Nút **không có trigger** vẫn nghe tiếng "pop".
- [ ] Block "Lưới 2 × 2": Panel › Bố cục có hai dòng **Số cột**, **Số hàng**. Đặt 4 cột × 3 hàng: lưới có đủ 12 ô, ô nào cũng có viền nét đứt. Giảm xuống: ô trống tự bỏ; ô có nội dung thì hỏi trước, bỏ thì vào Trash.
- [ ] Lưới: quick menu (chọn lưới) và Panel có **+ Thêm hàng**, **+ Thêm cột** (thêm đủ cả hàng / cột ô trống).
- [ ] Quiz Card "Chọn hình đúng": ở cuối mỗi dòng đáp án có nút tải hình; tải xong ô đáp án hiện ảnh thay emoji. Ảnh câu hỏi tải lên thì phần Media tự bật nên thấy ngay.
- [ ] Hình hẹp (rộng khoảng 140) có âm: khi đang phát, rê chuột vào nút loa thấy **trọn** thanh thời gian (không bị cắt), kể cả khi Hình nằm trong Block hẹp.
- [ ] Mở layer Audio / Video / Ảnh / Link: nút loa của Hình ở Base layer **không** nổi lên trên layer đang mở.
- [ ] Content Card: mục **Kiểu** mở sẵn. Card ảnh: Panel có mục **Ảnh, video, âm thanh** ngay cả khi chưa bấm vào phần nào; tải lên thì phần tương ứng tự bật (kể cả video của mẫu Video).

**Dễ tìm hơn**
- [ ] Bỏ chọn mọi thứ (Panel Slide): mục **Khung và theme (cả course)** có ô **Tỉ lệ khung** và nút **Đưa cả slide về theme**.
- [ ] Chọn một Block: quick menu (trong `⋯`) có **Lưu vào Mẫu của tôi…**; Panel Block có mục riêng **Mẫu của tôi**.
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

## B. Quick menu (bản 0.6.10 và 0.6.11, mới)
Danh sách nút từng ngữ cảnh: `docs/QUICK-MENU.md`; quy tắc: `docs/SPEC.md` §8.4.1. Dùng `docs/vi-du/course-thu-nghiem.json` (nút "Thêm course thử nghiệm") hoặc course mới tự dựng. Chữ in đậm là tên nút trên màn hình.

### B1. Hiện / ẩn và vị trí
- [ ] Không còn thanh thao tác nhanh cố định dưới thanh công cụ. Chưa chọn gì thì không có menu nổi.
- [ ] Chọn lần lượt Text, Hình, Nút, Line, Nền, Audio, Video, Icon, Hotspot, Block, nhóm, Content Card, Quiz Card: mỗi loại hiện menu nổi **phía trên** đối tượng, tối đa 6 nút + **⋯**, đúng việc của loại (đối chiếu `QUICK-MENU.md` mục 3–5).
- [ ] Menu không che tay nắm xoay; kéo, đổi cỡ, xoay thì menu ẩn, thả ra hiện lại; menu đi theo đối tượng khi dời.
- [ ] Đặt đối tượng sát mép trên khung, rồi sát mép dưới, rồi thu cửa sổ còn 1280 × 720: menu luôn nằm trong vùng soạn, không bị cắt; đối tượng rất bé thì còn ít nút hơn (phần còn lại vào `⋯`).
- [ ] Xem trước và khi dạy: không hiện. Course đã Hoàn thành: không hiện. Đối tượng đang khóa: chỉ **Mở khóa** và `⋯`.

### B2. Text, Nút, Hình
- [ ] Text (chỉ chọn): **Sửa chữ**, **Cỡ**, **Căn**, **Màu**, **Co khít chữ**, **Nền ▾**. **Co khít chữ** làm khung vừa khít chữ (cao hơn cần thì hết dư); Ctrl Z trả lại.
- [ ] **Nền ▾**: có bảng màu theme, **Không nền**, **Theo theme**; chọn xong khung chữ đổi đúng.
- [ ] Nháy đúp Text: hiện thanh B / I / U, cỡ, màu (menu nổi ẩn). Bấm ra ngoài: chữ và định dạng được lưu.
- [ ] Nút: **Sửa chữ**, **Màu nút**, **Kiểu bấm**, **+ Trigger**, **Tạo layer**. Nháy đúp Nút: cùng thanh định dạng chữ như Text.
- [ ] Hình loại Màu đặc: menu có **Màu**, không có **Đổi ảnh**. Hình loại Ảnh / ảnh mẫu: có **Đổi ảnh…**; có tệp ảnh thì thêm **Chỉnh khung ảnh**.
- [ ] Hình: **Tỉ lệ ▾** (1:1, 4:3, 3:4, 16:9, tự do) và **Dạng** (chữ nhật / tròn) áp ngay; **+ Thêm hình** thêm một hình; có từ 2 hình trở lên thì có **Hình kế**.
- [ ] Hình: **+ Thêm chữ** → gõ chữ ngay trên hình, có thanh định dạng; bấm ra ngoài lưu. Lần sau nút thành **Sửa chữ**. Nháy đúp Hình có ảnh vẫn là chỉnh khung ảnh (không sửa chữ).

### B3. Line, Nền, Audio, Video, Icon, Hotspot
- [ ] Line: **Màu**, **Độ dày**, **Đầu nét**. Nền (tấm che): **Màu**, **Độ đậm**, **Phủ kín khung** (kín khung rồi thì nút mờ).
- [ ] Audio: **▶ Nghe thử** phát, nút thành **■ Dừng** (bấm lần nữa dừng); chọn đối tượng khác thì âm tự dừng. Có **Tải lên**, **Link…**, **Vị trí** (4 góc biểu tượng).
- [ ] Text / Hình / Nút có âm: có **▶ Nghe thử** (trên thanh hoặc trong `⋯`).
- [ ] Video: **Tải lên**, **Link…**, **Tự phát**, **Nút điều khiển** bật / tắt đúng.
- [ ] Icon: **Icon ▾** chọn biểu tượng khác; **Màu ▾**. Hotspot: **Dạng** (chữ nhật / tròn), **+ Trigger**, **Tạo layer**.

### B4. Block, con của Block, nhóm, chọn nhiều
- [ ] Block: **Hướng** (ngang / dọc), **Căn**, **+ Thêm hàng / cột / ô** (lưới: **+ Thêm hàng**, **+ Thêm cột**), **Đặt lại khoảng cách, lề**, **Nền ▾**. Trong `⋯`: Lưu vào Mẫu của tôi, Bỏ Block, Cắt phần tràn, Xuống dòng.
- [ ] Con trong Block: một nút **Trong Block ▾** mở popover (Lấp đầy ngang / dọc, Tự do trong Block, Lên trước / Ra sau, Ra khỏi Block); Lấp đầy ngang bật sáng khi đang lấp đầy.
- [ ] Block lồng trong Block: con của Block trong → **Ra khỏi Block**: con sang Block ngoài, đứng ngay sau Block trong. Lần nữa (Block ngoài không có cha): lên layer, đúng chỗ đang thấy.
- [ ] Nhóm (chọn một thành viên): menu **Bỏ nhóm**, **Đổi tên**, **Vào trong**, **Gói vào Block**, **Căn**.
- [ ] Chọn 3 Text (Ctrl bấm thêm): có **Cỡ**, **Màu**, **Căn** chung cùng **Căn và chia đều**, **Nhóm lại**, **Gói vào Block**; đổi cỡ áp cho cả ba. Chọn Text lẫn Hình: chỉ còn nút chung (căn, nhóm, gói), không có Màu chữ.

### B5. Card, Quiz Card, Quiz đối tượng
- [ ] Content Card: lần bấm đầu vào card chọn **cả card** (menu: **Đổi mẫu ▾**, **Phần ▾**, **Dạng ▾**, **Lưu mẫu**); các popover dùng được và khớp Panel.
- [ ] Bấm tiếp vào một phần của card đang chọn: menu của phần (**Sửa chữ**, **Tắt phần …**, **← Card**), breadcrumb ở Panel có thêm cấp phần. **Esc**: phần → cả card → bỏ chọn (mỗi lần lùi một cấp).
- [ ] Chữ của card: nháy đúp tiêu đề, bôi chữ, bấm **I** (nghiêng): giữ sau khi bấm ra ngoài và trong Xem trước. (Tiêu đề card vốn đậm nên **B** chỉ tắt đậm; dùng **I**, màu hoặc cỡ để thử.) Ô chữ ở Panel hiện chữ thường, không lộ thẻ.
- [ ] Quiz Card nhiều câu: menu theo **câu đang hiện** (**Câu n / m ▾**, **+ Đáp án** hoặc **+ Cặp** theo kiểu câu, **+ Câu**, **Chấm ▾**, **Đổi mẫu**, **Phần**). Sang câu 2 rồi bấm **+ Đáp án**: thêm vào câu 2, không phải câu 1. **Chấm ▾** mở popover có Bài kiểm tra, Lượt thử, Ngưỡng đạt, Xáo đáp án. **Xóa câu** hỏi xác nhận.
- [ ] Quiz đối tượng (Chọn một / Chọn nhiều): chọn quiz → **Đáp án ▾**, **+ Thêm đáp án**, **Lượt thử**. Bấm tiếp vào một đáp án: **Đặt là đáp án đúng**, **+ Thêm đáp án**, **Xóa đáp án** (hỏi xác nhận), **← Quiz**; **Esc** về menu cả quiz.
- [ ] Hotspot là vùng của Quiz vùng bấm: có **Đặt là vùng đúng** (bật sáng khi đã đúng) và **→ tên quiz**.

### B6. `⋯`, chuột phải, Dán kiểu
- [ ] **⋯** mở menu dọc: Sao chép, Cắt, Dán, **Dán kiểu**, Nhân đôi, Đưa lên / xuống, Nhóm, Gói vào Block, Tạo layer, Thêm trigger, Lưu vào Mẫu của tôi (Block, card), **Ẩn lúc bắt đầu**, **Hiệu ứng vào…**, **Căn giữa khung**, Về theme, Đổi tên, Khóa, Xóa; phím tắt hiện bên phải. Nút bị bớt khỏi thanh (vì hết chỗ) nằm ở đầu menu.
- [ ] Chuột phải vào đối tượng: mở **đúng menu đó** và đối tượng được chọn (chuột phải vào đối tượng chưa chọn thì chọn nó; đang chọn nhiều thì giữ nguyên lựa chọn).
- [ ] **Ẩn lúc bắt đầu**: đối tượng mờ khi soạn; Xem trước thì không thấy lúc đầu. **Hiệu ứng vào…** chọn được và Xem trước chạy. **Căn giữa khung (ngang / dọc)** đưa đối tượng vào giữa khung; Ctrl Z hoàn tác một bước.
- [ ] **Xóa** từ menu vẫn hỏi xác nhận; xóa được và còn trong Trash.
- [ ] Chuột phải chỗ trống: **Dán** (mờ khi chưa sao chép), **Chọn tất cả**, **Chèn Text / Hình / Block tại đây** (đối tượng mới nằm quanh điểm bấm).
- [ ] **Dán kiểu** (Ctrl Alt V hoặc trong menu): sao chép Text A (đã đổi màu, cỡ, viền, hiệu ứng), chọn Text B, Dán kiểu: B đổi theo A; chữ, vị trí, kích thước, trigger của B giữ nguyên; Ctrl Z hoàn tác trọn một bước. Khi chưa sao chép gì thì mục mờ.

### B7. Trigger, popover, bàn phím
- [ ] Nút: **+ Trigger ▾** → chọn một layer (hoặc "Trigger trống"): Panel tự mở (kể cả đang thu), mục **Trigger** mở ra, trigger mới có viền nhấn trong chốc lát. Xem trước: bấm nút ra đúng hành động.
- [ ] Popover: mở popover này thì popover kia đóng; chọn xong tự đóng; bấm ra ngoài đóng; **Esc** đóng popover trước, Esc nữa đóng menu `⋯`, Esc nữa mới bỏ chọn (bấm bằng chuột xong thì Esc tác động ở màn thao tác).
- [ ] Bàn phím: chọn một đối tượng, **Shift F10** (hoặc phím Menu) mở menu dọc, mũi tên lên / xuống đi, Enter chạy, Esc đóng. **F6** đưa tiêu điểm vào thanh nổi, mũi tên trái / phải đổi nút, Enter bấm, Esc trả về màn thao tác. Khi tiêu điểm đang ở nút menu: Ctrl Z vẫn hoàn tác, Delete **không** xóa đối tượng.
- [ ] Mọi nút của quick menu hoàn tác được bằng Ctrl Z (mỗi lần bấm là một bước); không có dòng đỏ nào ở Console.

## C. Hồi quy ngắn: những chỗ quick menu động tới
- [ ] Chọn, kéo, đổi cỡ (8 tay nắm), xoay, Shift giữ tỉ lệ, bắt dính vẫn như trước; kéo thả vào / ra Block có vạch chỉ chỗ thả; Alt + kéo = nhân đôi.
- [ ] Chọn nhiều bằng khung chọn và Ctrl bấm; xoay / đổi cỡ chung có tay nắm chung, menu không che tay nắm xoay chung.
- [ ] Sửa chữ tại chỗ: Text, Nút, tiêu đề card, câu hỏi Quiz Card: gõ, bấm ra ngoài lưu, Ctrl Z lùi đúng.
- [ ] Ctrl C / X / V / D / G, Delete, mũi tên dời, F2 đổi tên, Enter sửa chữ: vẫn chạy khi tiêu điểm ở màn thao tác.
- [ ] Xem trước một course có Content Card, Quiz Card (mọi dạng), Quiz đối tượng, Block, Hình có âm: không lỗi, chấm điểm đúng như trước.
- [ ] Mở `docs/vi-du/course-mau.json` và `course-thu-nghiem.json`: không báo lỗi dữ liệu; lưu, đóng, mở lại vẫn đủ.
- [ ] Khung 1280 × 720 và 1920 × 1080: bố cục màn soạn không vỡ.

## Lỗi tìm thấy
| # | Mốc | Bước tái hiện | Mong đợi | Thực tế |
|---|---|---|---|---|
| 1 | | | | |

## Chưa có ở mốc 0–6 (đừng tính là lỗi)
Layer Bài học, Task, Task Quiz (mốc 7); nghe thử cho Video trên quick menu, định dạng chữ trong dòng cho ô "đáp án chấp nhận"; Thư viện tài nguyên, giọng máy đọc nâng cao, Kho bài, Giáo trình, xuất / nhập Mẫu của tôi, Ctrl K (mốc 8); trợ năng và hiệu năng toàn diện (mốc 9). Dời khung `box` của layer bằng chuột chưa có (chỉ có ô số).
