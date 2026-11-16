# Kiểm thử tay mốc 7 · Layer Bài học và Task · bản 0.7.8

Dành cho người duyệt. Mỗi dòng là một việc làm và kết quả mong đợi; đánh dấu `[x]` khi đạt, ghi lỗi vào bảng "Lỗi tìm thấy" ở cuối.
Bộ kiểm tự động không thay thế phần này: nó không "nhìn" được độ đẹp của khung, độ rõ chữ, cảm giác kéo thả, tiếng và hình của video.

**Dấu ★** = mục còn nợ kiểm tay từ các đợt trước (Tự quyết 0.7.3, 0.7.4, 0.7.5, 0.7.7); nên làm trước.
**Thứ tự nên làm:** 0 → A (khi dạy) → B (khung nổi) → C (đáp án, mở lại) → D (soạn) → E (Lesson plan, Take note) → F (dữ liệu) → G (hồi quy ngắn).

## 0. Chuẩn bị
- **Windows (PowerShell):** lấy bản mới nhất rồi chạy (sau "đóng phiên" thì bản nằm ở `main`; trước đó dùng nhánh của phiên).
  ```powershell
  git fetch origin
  git checkout main
  git pull
  npm ci
  npm run dev
  ```
- Mở địa chỉ in ra (thường `http://localhost:5173`) bằng Chrome hoặc Edge bản mới. Thanh trên phải hiện đúng số bản **0.7.8**.
- Tệp mẫu: `docs/vi-du/course-mau.json` (bản 4: slide 1 có bài "Animals" 4 Task, slide 3 có bài "Pets" 3 Task). Ở màn danh sách bấm nhập tệp này rồi mở.
- Chuẩn bị thêm: một tệp mp4 ngắn và một tệp mp3 trên máy (Video mẫu là đường dẫn ngoài, máy không có mạng thì không chạy).
- Mở DevTools (F12) tab Console; **mọi dòng đỏ trong lúc thao tác là lỗi cần ghi lại**.
- Thử ở hai cỡ màn hình: 1280 × 720 và 1920 × 1080.

## A. Khi dạy: khung bài học và đổi Task
Mở course mẫu, bấm **Xem trước**.
- [ ] Slide 1 lúc đầu chỉ có layer nền (tiêu đề, hình, nút **Bắt đầu**, nút **Làm ngay Task 3**); chưa thấy khung bài học.
- [ ] Bấm **Bắt đầu**: khung bài học hiện, có nhãn "Unit 3 · Lesson 1", tên bài "Animals", menu trái (**Lesson plan**, **Take note**), 4 nút số bên phải (chỉ số, không icon, không dấu ✓), nút **Focus** và **✕** ở trên phải, thanh Task dưới khung ghi "1 · tên Task". Nút số 1 được tô.
- [ ] Bấm số **2**: nội dung Task 2 **thay** Task 1 (không thấy gì của Task 1 chồng bên dưới); số 2 được tô; thanh Task đổi tên.
- [ ] Nội dung Task dài hoặc rộng hơn khung thì bị cắt theo khung (bo góc), không tràn ra menu.
- [ ] **Alt + ↓ / ↑**: sang Task sau / trước; ở Task 4 bấm Alt + ↓ không quay về Task 1; ở Task 1 bấm Alt + ↑ không nhảy xuống Task 4. ★ (0.7.5 mục 8)
- [ ] Bấm **✕** của bài học: về layer nền, khung biến mất.
- [ ] Bấm **Làm ngay Task 3** (khi bài học đang đóng): khung mở và vào thẳng Task 3, số 3 được tô.
- [ ] Bấm **✕** rồi **Bắt đầu** lại: luôn vào Task 1.
- [ ] Sang slide 3 (nút Sau hai lần), bấm **Bắt đầu**: bài "Pets" có 3 nút số, chạy riêng, không dính gì tới bài 1.
- [ ] **Focus:** bấm nút Focus thì cả slide tối đi, chỉ còn **nội dung Task** và **các nút số** sáng; tên bài, menu trái, thanh Task, nút Focus và ✕ đều bị phủ. ★ (0.7.5 mục 6) Bấm một nút số khi Focus bật vẫn đổi Task. Bấm vùng tối hoặc **Esc** thì tắt Focus.
- [ ] Độ tối của Focus dễ nhìn (mặc định 80 %); nội dung Task vẫn rõ.
- [ ] Họa tiết nền (chấm / sóng) của bài học, nếu bật ở Khung chung, nằm dưới khung nội dung và không làm rối chữ.
- [ ] ★ (0.7.5 mục 13, **hạn chế đã biết**): course mẫu có lề quanh khung nội dung. Thử đặt khung nội dung sát mép slide (Panel layer bài học › Khung nội dung: x = 0, y = 0, rộng 1920, cao 1080) rồi Xem trước: tên bài, menu và thanh Task **không còn chỗ**. Ghi lại bạn có muốn sửa không (ví dụ ép lề tối thiểu, hay đưa menu vào trong khung).

## B. Khung nổi trong Task
Vào bài 1, Task 1 (có Audio, Video, Icon Note, hình mèo bấm phóng to, nút **Gợi ý**).
- [ ] Bấm nút **Video**: khung xem nhanh hiện **trong khung bài học**; nền tối chỉ phủ khung nội dung; tên bài, menu trái, nút số, ✕ của bài học vẫn sáng và bấm được; khung có nút ✕ riêng.
- [ ] ★ (0.7.3 mục 1) Cho video **đang phát có tiếng**, bấm số **2**: khung đóng, **tiếng video tắt hẳn**. Quay về Task 1: không có khung nổi nào, video không tự phát.
- [ ] ★ (0.7.3 mục 1) Bấm nút **Audio** cho phát, rồi bấm số 2: **âm dừng ngay**. Làm lại, lần này bấm **✕** của bài học: âm dừng.
- [ ] ★ (0.7.3 mục 1) Mở Video cho phát, bấm **✕ của bài học**: về layer nền, không còn nghe tiếng video.
- [ ] Bấm **hình mèo**: ảnh phóng to phủ đúng khung nội dung; có ✕ và nút **toàn màn hình**. ★ (0.7.5 mục 9) Bấm nền quanh ảnh **không** đóng (nền dùng để kéo ảnh); đóng bằng ✕ hoặc Esc.
- [ ] Bấm **Icon Note**: khung nhỏ hiện **cạnh nút** (đúng chỗ nút, không lệch xa), trong khung bài học; bấm mở ra khung Note, cũng trong khung bài học.
- [ ] Phát **Audio**, rê chuột vào nút, bấm nút **Script**: khung Script hiện trong khung bài học, có ✕.
- [ ] Bấm **Gợi ý**: hộp gợi ý (layer phụ tự dựng) hiện như một khung nổi trong khung bài học, **không che mất bài học**, có nút ✕. ★ (0.7.5 mục 4) Bấm nền tối, bấm ✕, bấm Esc: cả ba đều đóng. Khi hộp đang mở, bấm vào nội dung Task bên dưới **không** ăn.
- [ ] **Toàn màn hình:** ở khung Video (hoặc Note, Script, ảnh) bấm nút toàn màn hình: phủ **cả màn hình**, che cả menu và ✕ của bài học. Bấm ✕ hoặc Esc: **thu về** khung nổi trong khung bài học (chưa đóng). ✕ hoặc Esc lần nữa mới đóng. Sau khi đóng vẫn đứng ở đúng Task.
- [ ] Ở toàn màn hình, Alt + ↓ không đổi Task.
- [ ] **Esc lùi từng tầng** (bật Focus, mở Gợi ý rồi bấm Esc nhiều lần): khung nổi đóng trước → Focus tắt → lần nữa mới thoát Xem trước. Esc **không** đóng bài học.
- [ ] Khi một khung nổi đang mở, bấm một nút số khác: khung đóng; quay về Task cũ: không tự mở lại.
- [ ] **Ngoài Task:** ở slide 2 (slide thường) hoặc tự thêm nút Video lên layer nền: khung xem nhanh vẫn nằm **giữa slide**, nền tối phủ cả slide như trước.

## C. Đáp án, Làm lại, Khi mở lại, sự kiện
- [ ] Task 1: thanh Task chỉ có **Làm lại**. Task 3: có **Hiện đáp án** và **Làm lại**.
- [ ] ★ (0.7.3 mục 8) Task 3, bấm **Hiện đáp án**: nút sáng (đang bật); Quiz Card và quiz "Chọn một" đều hiện đáp án đúng, không trả lời tiếp được khi đang hiện. Bấm lần nữa: tắt, quiz về như trước khi bấm (bài đã làm không mất).
- [ ] Trả lời vài câu ở Task 3 rồi bấm **Làm lại**: quiz về trạng thái đầu, Hiện đáp án tắt.
- [ ] Quiz thường (Task 3) chỉ báo **đúng / sai**, không có điểm. Task 4 (Quiz tính điểm): điểm hiện **ngay trong card**.
- [ ] Không ở đâu có dấu ✓ trên nút số hay dòng "Hoàn thành x/y".
- [ ] **Đặt lại** (mặc định): ở Task 3 trả lời một câu, sang Task 1, quay lại Task 3: câu trả lời đã mất (về đầu).
- [ ] **Giữ nguyên:** sang slide 3, bài "Pets", Task 2 (đặt Giữ nguyên): trả lời một câu, sang Task 3, quay lại Task 2: câu trả lời **còn**.
- [ ] ★ (0.7.3 mục 5) **Task ẩn:** khi soạn, bấm nút "Ẩn khỏi menu" ở dòng Task 2. Xem trước: menu phải không có số của Task đó, các Task còn lại đánh số liền nhau; Alt + ↓ bỏ qua nó. Thêm một nút có trigger **Mở Task** tới Task ẩn: bấm thì vẫn mở được; thanh Task chỉ hiện tên, không có số.
- [ ] ★ (0.7.3 mục 7) Mở **Gợi ý** ở Task 1 rồi bấm **✕ của bài học**: về layer nền, hộp gợi ý không còn lơ lửng. Bấm **Bắt đầu** lại: không có hộp nào tự mở.
- [ ] **Trigger Vào Task / Rời Task:** khi soạn, chọn Task 2 › Panel › Tương tác, thêm trigger "Vào Task" → một hành động dễ thấy (ví dụ phát âm hoặc hiện một đối tượng). Xem trước: chỉ chạy khi vào Task 2, không chạy khi vào Task khác.

## D. Soạn
**Thanh bên và khung trên màn thao tác**
- [ ] Slide 1: cây layer có bài học › dòng **Lesson plan**, **Take note** › Task 1…4 (số · tên · loại) › cây Block và đối tượng; layer phụ "Gợi ý" nằm **ngay dưới Task 1**, layer quiz nhanh dưới Task 2.
- [ ] Bấm một dòng Task: màn thao tác hiện khung bài học với Task đó; bấm nút số trên khung cũng sang Task tương ứng. Bấm tên bài hoặc ✕ trên khung: chọn layer bài học (Task đầu hiện mờ).
- [ ] Bấm một đối tượng trong Task: chọn **thẳng** đối tượng (không phải bấm đúp qua Block gốc). Bấm chỗ trống: Panel hiện Task. **Esc** lùi về cấp Task. Đường dẫn (breadcrumb) có cấp bài học, không có cấp Block gốc.
- [ ] Block gốc không kéo, không đổi cỡ được trên màn thao tác; Panel của nó ghi "khóa, phủ khung" và có nút **Về Panel Task**.

**Thêm, nhân đôi, xóa, đổi thứ tự**
- [ ] **+ Task** (dưới Task cuối): mở menu 7 mẫu (Tự do, Reading, Listening, True / False, Điền chỗ trống, Nối cặp, Quiz tính điểm). Chọn Reading: Task mới có sẵn Content Card và Quiz Card xếp hai cột; menu số tăng thêm một.
- [ ] Kéo dòng Task 4 thả lên Task 1: thứ tự đổi, số trên menu cập nhật. Kéo Task ra ngoài bài học: bị từ chối và có thông báo ngắn. Cảm giác kéo thả có rõ chỗ thả không?
- [ ] **Nhân đôi Task** (nút ở dòng Task khi rê chuột): bản sao đứng ngay sau, mang theo layer phụ và trigger của nó. **Ctrl Z** một lần: mất trọn bản sao.
- [ ] **Xóa Task** có layer phụ: hộp hỏi nêu rõ số đối tượng, layer phụ, trigger sẽ mất. Xóa xong không còn layer mồ côi ở cây. **Ctrl Z** một lần trả đủ.
- [ ] **Xóa layer bài học:** hộp hỏi nêu sẽ xóa mấy Task; xóa xong cây không còn Task nào; **Ctrl Z** một lần trả đủ.
- [ ] "Layer mới ▾ › Bài học": **mờ** khi slide đã có bài học; slide chưa có thì tạo được, bài mới chưa có Task (màn rỗng, bấm + Task).
- [ ] **Nhân đôi slide** có bài học: slide mới có bài học và đủ Task; sửa Task ở slide mới không đổi slide cũ.

**Panel layer bài học và Panel Task**
- [ ] Chọn layer bài học: Panel có Bài (tên, nhãn), Task (danh sách), Task thông tin, Khung chung (màu menu, nút số tròn / vuông, họa tiết nền, Focus bật sẵn, độ phủ Focus), Khung nội dung. Đổi tên bài, nhãn: khung trên màn thao tác đổi theo.
- [ ] **Khung nội dung:** đổi x, y, rộng, cao: Block gốc của **mọi** Task theo; Ctrl Z một lần về như cũ.
- [ ] Chọn Task: Panel có Thêm đối tượng, Bố cục Block gốc, Đối tượng, Mẫu Task, Layer phụ của Task, Tương tác, Đáp án, Thuộc tính (Khi mở lại), Kiểu, Thao tác.
- [ ] **Mẫu bố cục** (8 mẫu có hình): từ 2 màn đổi sang 3 hàng thì **hỏi trước**; đối tượng trong luồng xếp lại, đối tượng **tự do** (ví dụ "★ Try it!" ở Task 3) giữ nguyên chỗ; không mất đối tượng nào. Chỉ đổi tỉ lệ (30/70 → 50/50) thì không hỏi. **⇄ Đổi bên** đổi chỗ hai màn kèm bề rộng.
- [ ] **Thêm đối tượng** từ Panel Task: đối tượng vào luồng của màn đang chọn (tự xếp). Bật **Chèn dạng tự do** rồi thêm: đối tượng nằm tự do, kéo đi đâu cũng được.
- [ ] **Áp mẫu…** vào Task đang có nội dung: luôn hỏi, nêu số đối tượng, layer phụ, trigger sẽ mất; tên Task giữ. **Lưu làm mẫu**: mẫu xuất hiện trong menu + Task ở mục Mẫu của tôi.
- [ ] **+ Layer phụ kèm nút mở**: thêm một nút "Mở" trong Task và một layer phụ; Xem trước bấm nút thì layer hiện như khung nổi. Ctrl Z một lần bỏ cả hai.
- [ ] Đối tượng trong Task › Thứ tự và thao tác › **Chuyển sang Task…**: đối tượng sang Task đích, mất ở Task cũ.
- [ ] **Giữ ngữ cảnh:** chọn Quiz Card ở Task 3, bấm Alt + ↓ sang Task 4: Quiz Card của Task 4 được chọn, Panel giữ mục đang mở. Sang Task không có đối tượng cùng loại cùng tên: chọn cả Task và có báo ngắn.
- [ ] **Theme:** đổi theme của course: màu khung, menu, nút số của bài học đổi theo; UI của app không đổi.

## E. Lesson plan và Take note
- [ ] ★ (0.7.7 mục 1) Chọn layer bài học › Panel › **Task thông tin**: có hai thẻ **Lesson plan | Take note**. Bấm dòng "Lesson plan" / "Take note" ở cây layer hoặc nút menu trái trên màn thao tác: mở đúng thẻ. Panel hẹp có đủ chỗ để soạn không? (ghi nhận xét)
- [ ] **Lesson plan:** gõ, đổi kiểu khối (tiêu đề, đoạn, danh sách), đậm / nghiêng / màu, chèn ảnh / audio. Bấm ra ngoài rồi **Ctrl Z**: lùi đúng một bước.
- [ ] Khi dạy bấm **Lesson plan**: nội dung hiện phủ khung, **chỉ đọc**; nút được tô, nút số không tô, thanh Task tạm ẩn. Bấm lại hoặc bấm một số Task để rời.
- [ ] ★ (0.7.5 mục 2) Đang ở Task 3 đã trả lời một câu, bấm Lesson plan rồi bấm lại: vẫn ở Task 3, câu trả lời **còn** (không bị đặt lại). Nếu có khung nổi đang mở thì nó đóng và không tự mở lại. Âm đang phát **không** dừng.
- [ ] ★ (0.7.7 mục 2) **Take note ở Panel:** chỉ có chữ (không có nút chèn ảnh / video / audio). Gõ vài dòng: dòng trạng thái đổi "Đang lưu…" rồi "Đã lưu trên máy này.". **Tải lại trang (F5)**: nội dung còn.
- [ ] Gõ dở chưa bấm ra ngoài, chờ khoảng 1 giây rồi F5: chữ vừa gõ vẫn còn.
- [ ] **Take note khi dạy:** bấm nút Take note ở menu trái: trình soạn phủ khung, gõ được ngay; gõ phím mũi tên, phím cách **không** làm chuyển slide. Thoát Xem trước, mở Panel: thấy đúng nội dung vừa gõ.
- [ ] Ctrl Z của app **không** hoàn tác Take note (chỉ hoàn tác của trình duyệt trong lúc gõ).
- [ ] **Xuất** course ra tệp, mở tệp bằng trình soạn văn bản: không có chữ của Take note. **Nhân bản** course: bản sao có Take note trống.
- [ ] ★ (0.7.7 mục 5) **Xóa course** (vào Thùng rác) rồi **Khôi phục**: Take note còn.
- [ ] ★ (0.7.7 mục 6) Xuất course, xóa hẳn course, **nhập lại** tệp vừa xuất: Take note cũ trên máy này hiện lại. Bạn có muốn hành vi này không? (ghi nhận xét)
- [ ] Mở app ở **cửa sổ ẩn danh** có chặn lưu trữ (hoặc trình duyệt chặn IndexedDB): Take note vẫn gõ được nhưng có dòng báo "Ghi chú sẽ mất khi tải lại trang".

## F. Dữ liệu
- [ ] Nhập một tệp course **bản 3** cũ (nếu còn giữ): mở được, bài học cũ thành layer bài học + Task, không báo lỗi dữ liệu.
- [ ] Xuất course mẫu rồi nhập lại: bài học, Task, layer phụ, trigger đủ như trước.
- [ ] Lưu, đóng trình duyệt, mở lại: course còn nguyên, vào đúng slide.

## F2. Panel card theo cấp (đợt 7.7, bản 0.7.9; `SPEC.md` §8.5.1)
- [ ] ★ (0.7.9) Chọn một **Content Card**: Panel ngắn, thứ tự mục **Dạng và mẫu · Phần · Riêng của dạng · Kiểu · Kích thước và vị trí…**; Kiểu, Kích thước, Trạng thái, Âm thanh, Hiệu ứng **gập sẵn**; không còn mục "Ảnh, video, âm thanh".
- [ ] ★ (0.7.9) Ở mục **Phần** bấm tên một phần đang bật (hoặc nút ›): Panel đổi hẳn sang Panel của phần đó (đầu có "← Card", tên phần, công tắc "Hiện phần"), **không còn mục nào của cả card**; đường dẫn hiện `… › Card › Tiêu đề`. Phần đang tắt: tên mờ, chỉ bật / tắt được.
- [ ] ★ (0.7.9) Ở Panel phần: **Esc** về cấp card (card vẫn đang chọn), Esc lần nữa bỏ chọn. Nút "← Card" và bấm tên card trên đường dẫn cũng về cấp card. Tắt "Hiện phần" thì phần tắt và Panel về cấp card.
- [ ] ★ (0.7.9) Phần **Ảnh**, **Nút nghe**, **Nút phát video**, **Người**: ô tải tệp nằm trong Panel của phần đó. Card **So sánh**: bấm một cột trong danh sách → Panel của cột. Card **Sơ đồ**: có danh sách ô, bấm → Panel của ô.
- [ ] ★ (0.7.9) Chọn một **Quiz Card**: mục **Dạng và mẫu · Phần · Câu · Chấm** mở; không còn "Câu và đáp án", "Chữ của card", "Nội dung chung". Mục **Câu** là danh sách (số · đầu câu hỏi · kiểu câu), câu đang hiện tô nhấn; "+ Câu" thêm câu; **kéo** một dòng để đổi thứ tự (Ctrl Z hoàn tác một bước).
- [ ] ★ (0.7.9) Bấm một dòng câu: sang **Panel Câu n** (đầu có "← Quiz Card", "Câu n / N", nút ‹ ›); card trên màn thao tác hiện đúng câu đó; ‹ › đổi câu mà vẫn ở Panel Câu. Các mục: Kiểu câu · Câu hỏi · Đáp án · Gợi ý, giải thích, điểm · Thao tác câu (nhân đôi, lên, xuống, xóa có hỏi).
- [ ] ★ (0.7.9) Ở Panel Câu, dòng đáp án có nút ›: bấm sang **Panel Đáp án** (chữ, Đáp án đúng, hình); đường dẫn `… › Quiz Card › Câu 2 › Đáp án B`. **Esc** lùi đúng từng cấp: Đáp án → Câu → Quiz Card → bỏ chọn.
- [ ] ★ (0.7.9) Trên màn thao tác, với Quiz Card: bấm **câu hỏi** → Panel Câu; bấm **một đáp án** → Panel Đáp án; bấm **Nhãn / Hướng dẫn / Nút Submit / Nội dung chung** → Panel của phần đó (sửa chữ của phần tại đây).
- [ ] ★ (0.7.9) Đang ở Panel Câu 1 của Quiz Card trong một Task, bấm **Alt + ↑ / ↓** sang Task có Quiz Card cùng tên: vẫn ở Câu 1. Đang ở câu mà Quiz Card bên kia không có: về cấp Quiz Card, có báo ngắn.
- [ ] ★ (0.7.9) Chọn một **Hình** hoặc **Text** sau khi xem card: các mục "Định dạng", "Kích thước và vị trí" vẫn mở như trước (mục gập sẵn của card không ảnh hưởng). Quick menu của card và quiz chạy như trước.
- [ ] ★ (0.7.9) Nhận xét: Panel cấp Quiz Card còn dài khoảng 2,5–3 màn (mục tiêu 2). Có muốn gập sẵn thêm **Chấm** hoặc **Dạng và mẫu** không? (ghi nhận xét)

## F3. Bố cục menu, trình soạn, soạn tại chỗ (đợt 7.8–7.10, bản 0.7.10; `SPEC.md` §6.11, §6.12 bản 1.9)
- [ ] ★ (0.7.10) Khi dạy, mở một bài học: **cột trái** là viên có 2 icon (Lesson plan, Take note); **cột phải** là ✕ ở trên và viên nút số Task ở dưới; **hàng trên** có tên bài, tên Task (trái) và icon Hiện đáp án / Làm lại / Focus (phải), cùng hàng với ✕. Rê chuột lên icon thấy tên. So với ảnh mẫu của bạn: vị trí, cỡ, khoảng cách có đúng ý không? (ghi nhận xét, kể cả số đo lề muốn đổi)
- [ ] ★ (0.7.10) Chọn layer bài học › Panel › **Khung cắt (khung nội dung)**: nhập X = 0, Y = 0, W = 1920, H = 1080. Khung tự về **115 / 125 / 1675 / 955** (vùng an toàn), không lấn lề của menu. Xem trước: menu không chồng lên khung.
- [ ] (0.7.10) Panel › **Khung chung**: tắt **Nền khung** thì khung trong suốt; bật **Viền khung** thì có viền. Xem trước thấy đúng như lúc soạn.
- [ ] (0.7.10) Bật **Focus**: mọi thứ tối trừ khung nội dung và viên nút số; bấm vùng tối hoặc Esc thì tắt.
- [ ] ★ (0.7.10) Panel › Task thông tin › Lesson plan: thanh trên chỉ còn **Kiểu khối**, **+ Ảnh**, **+**. **Bôi chọn** vài chữ: hiện **thanh nổi** (B, I, U, màu, 🔗). Bấm 🔗, gõ `example.com`, Enter: chữ thành liên kết. Gõ `javascript:alert(1)`: bị từ chối, có dòng báo.
- [ ] ★ (0.7.10) Đổi Kiểu khối sang **Checklist**: có ô ☐; Enter tạo mục mới; bấm ô thành ☑ và chữ gạch ngang; Enter ở mục trống thì về đoạn thường.
- [ ] ★ (0.7.10) Bấm **+** › **Đường kẻ**, **Bảng**: bảng 2 × 2, gõ vào ô, Tab sang ô sau. Rê chuột lên bảng: có nút + Hàng, − Hàng, + Cột, − Cột, ↑ ↓ ✕. Bớt hàng / cột đang có chữ thì **hỏi**; xóa bảng, đường kẻ thì **hỏi**.
- [ ] (0.7.10) Chèn một ảnh vào Lesson plan, kéo **thanh trượt độ rộng** ở hàng ảnh: khi dạy ảnh nhỏ theo.
- [ ] ★ (0.7.10) Bấm dòng **Lesson plan** ở cây layer (hoặc icon ở cột trái trên màn thao tác): khung bài học trên màn thao tác chuyển sang **soạn tại chỗ**. Gõ, chèn ảnh, kéo **tay cầm bên phải ảnh** để đổi cỡ. Panel bên phải hiện cùng nội dung. **Esc** hai lần (lần đầu rời vùng gõ), bấm **Xong**, hoặc bấm một số Task: thoát. Sau khi thoát, **Ctrl Z** lùi được phần vừa soạn.
- [ ] ★ (0.7.10) Bấm dòng **Take note**: soạn tại chỗ được; không có nút chèn ảnh; có + (đường kẻ, bảng) và checklist. Ctrl Z của app **không** hoàn tác Take note. Xem trước, mở Take note: thấy đúng nội dung và sửa tiếp được.
- [ ] (0.7.10) Khi dạy mở **Lesson plan**: chỉ đọc; checklist, đường kẻ, bảng, liên kết (bấm mở tab mới) hiện đúng.
- [ ] (0.7.10) Mở một **Icon Note** cũ: nội dung cũ còn nguyên; soạn thêm checklist / bảng được; khi dạy khung Note hiện đúng.

## G. Hồi quy ngắn (những chỗ mốc 7 động tới)
- [ ] Slide thường (không có bài học): layer phụ, nút ✕ của layer, "Ẩn layer khác", "Khi mở lại" chạy như trước.
- [ ] Icon Note ở slide thường: soạn Note ở Panel (chèn ảnh, video, audio), khi dạy khung nhỏ rồi khung Note như trước.
- [ ] Audio có Script ở slide thường: khung Script giữa slide, bấm dòng để tua.
- [ ] Một âm tại một thời điểm: phát Audio rồi bấm nút loa của Hình: âm trước dừng.
- [ ] Quiz Card, Content Card ở slide thường: soạn và chấm như mốc 6.
- [ ] Alt + ↑ / ↓ khi **không** ở trong bài học: không có lỗi, không nhảy layer lạ.
- [ ] Khung 1280 × 720 và 1920 × 1080: khung bài học khi soạn và khi dạy không vỡ, chữ menu đọc được.
- [ ] Console (F12) không có dòng đỏ trong suốt các bước trên.

## Lỗi tìm thấy
| # | Mục | Bước tái hiện | Mong đợi | Thực tế |
|---|---|---|---|---|
| 1 | | | | |

## Nhận xét về các chỗ "tạm đồng ý, tinh chỉnh khi vào thực tế"
Ghi ý của bạn sau khi dùng thử (để chốt trước khi đóng mốc 7):
- "Khi mở lại" thuộc từng Task; mở lại layer bài học luôn vào Task 1:
- Menu số không có dấu hoàn thành:
- Cỡ và hành vi khung nổi trong khung bài học (tối đa 80 % khung nội dung):
- Trình soạn Lesson plan / Take note nằm trong Panel (hẹp):
- Vị trí nút Focus, ✕, thanh Task, cỡ chữ tên bài và menu:

## Chưa có ở mốc 7 (đừng tính là lỗi)
Task Card; đối tượng form thiết kế; theo dõi và đánh giá Task (hoàn thành, điểm tổng hợp); live quiz; Trash cho Task; Take note lưu trên máy chủ và giao diện đăng nhập; tô từ vựng bấm xem nghĩa; kéo đối tượng giữa các Task ngay trong cây; nút Focus và thanh Task trên màn thao tác khi soạn. Xuất / nhập Task, sửa Task bằng code, Thư viện tài nguyên, Kho bài, Ctrl K (mốc 8). Trợ năng và hiệu năng toàn diện (mốc 9).
