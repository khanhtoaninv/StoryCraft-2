# Nhật ký tiến độ

## Bàn giao phiên sau (ghi đè mỗi lần cập nhật)
- **Phiên bản app:** `0.6.2` (hiện ở thanh trên và màn danh sách course).
- **Mốc:** 0–6 đã chạy test xanh (đơn vị 197/197, trình duyệt 186/186, ngày 12/11/2026). Người dùng đang tự kiểm tay: **đã đánh giá mốc 0–4, chưa đánh giá mốc 5–6** (xem "Kết quả kiểm tay" bên dưới). Course thử nghiệm: `docs/vi-du/course-thu-nghiem.json`.
- **Mốc 6 đã làm (một lệnh "code", 5 vòng):**
  1. Content Card: mô hình `src/lecture/card/model.ts` (5 dạng, phần, 19 mẫu, `look` theo theme); vẽ `CardView.tsx` + `card.css` (media, info, compare, flash, diagram spider / venn / tree / flow); co đều theo `scale`, tràn ẩn theo `pri`, cảnh báo chữ nhỏ, hiện so le.
  2. Lõi Quiz thuần `src/lecture/card/quiz.ts` (11 kiểu câu, chấm, lượt thử, điểm, giảm điểm, gợi ý, xáo, sự kiện); mẫu `quizModel.ts` (21 mẫu của 5 dạng).
  3. Giao diện quiz `QuizView.tsx` + `quiz.css` (Quiz Card và 5 loại Quiz đối tượng dùng chung phần vẽ câu; kéo thả bằng bấm–bấm hoặc kéo chuột; bàn phím; `aria-live`).
  4. Trình dạy: `SlideRun.quiz`, `Runtime.quizAct`, sự kiện `correct` / `wrong` / `complete` cho trigger, âm đúng / sai, pháo giấy, Quiz vùng bấm nhận bấm Hotspot.
  5. Trình soạn: thư viện card `CardLibrary.tsx` (thanh công cụ, ảnh thu nhỏ vẽ theo theme, Mẫu của tôi), Panel `PanelCard.tsx` (dạng và mẫu, phần, phần đang chọn, riêng của dạng, kiểu có "về theme", câu và đáp án, chấm), sửa chữ tại chỗ, bấm một phần → Panel phần, kéo góc = đổi `scale`, kéo cạnh qua điểm gãy = đổi bố cục.
- **Tệp kiểm đã viết, chưa chạy:** `src/lecture/card/quiz.test.ts`, `model.test.ts`, thêm khối quiz ở `src/player/runtime.test.ts`; `e2e/m6-card.spec.ts`, `e2e/m6-quiz.spec.ts`. Vì chưa chạy lần nào nên dự kiến có ca đỏ cần sửa (cả mã lẫn tệp kiểm).
- **Bản 0.6.2 làm nốt phần thiếu của mốc 6:** kéo khung cắt ảnh của card bằng chuột (bấm đúp phần ảnh hoặc nút "Chỉnh khung"; kéo để dời, cuộn để phóng, Esc để xong); ảnh cho từng ô sơ đồ (lưu ở `media["node:<chỉ số>"]`, gắn ở Panel của ô); chữ co theo ngay lúc kéo góc; mẫu "Nhiều câu cùng lúc" (`choice-all`, một nút Submit chấm mọi câu). Có thêm 4 ca kiểm trình duyệt, chưa chạy.
- **Việc dở dang / bước kế tiếp:** (1) chờ người dùng đánh giá nốt mốc 5–6; (2) người dùng ra lệnh "code" **đợt 1** theo kế hoạch 4 đợt ở mục "Kết quả kiểm tay mốc 0–4" (đã chốt D1, D3, D4, D11), trước khi sang mốc 7. Còn lại của mốc 6 theo kế hoạch để mốc sau: xuất / nhập Mẫu của tôi (mốc 8), điểm Task tổng hợp từ quiz (mốc 7). Việc nhỏ còn lại của mốc 5: dời `box` của layer bằng chuột.
- **Tài liệu kiểm tay:** `docs/KIEM-THU-TAY.md` là kế hoạch người dùng tự kiểm mốc 0–6 (danh sách tick, bảng lỗi). Phiên sau: nếu người dùng báo lỗi từ đó thì sửa theo.
- **Để mốc sau:** Task Quiz, điểm Task, "mở Task" (mốc 7); giọng máy đọc ở Panel, xuất / nhập mẫu và Task, Ctrl K (mốc 8).
- **Thảo luận chưa chốt:** không. Người dùng chưa trả lời 3 câu hỏi trước khi code (chia vòng, kéo thả tự viết, ảnh mẫu vẽ bằng mã) nên đã tự quyết, ghi ở "Tự quyết (Mốc 6)".
- **Chờ người dùng duyệt:** mốc 0–5 (đã xanh); mốc 6 sau khi chạy test.

## Kết quả kiểm tay mốc 0–4 (người dùng đánh giá 12/11/2026, bản 0.6.2)
Nguồn: Claude Doc "Kiểm thử tay · mốc 0–6". Bảng "Lỗi tìm thấy" trong doc để trống; các mục dưới ghi từ ghi chú trong từng dòng. Chưa sửa gì.

### Lỗi (so với đặc tả hiện hành)
- **L1 (mốc 1):** xóa course không hỏi xác nhận (vi phạm §8.8).
- **L2 (mốc 2):** thanh bên: không thu gọn được layer đang mở; không thu được scene chứa slide có layer đang mở (chỉ thu được scene đầu).
- **L3 (mốc 2):** thứ tự đối tượng trong thanh bên ngược với màn soạn thảo (dưới trong cây lại nằm trên trong màn).
- **L4 (mốc 2):** quick menu của Text không hiện trạng thái (đậm / nghiêng… nút không đổi trạng thái).
- **L5 (mốc 3):** nhân bản mẫu "Hàng ảnh–chữ" cho 4 khối con trong cùng một hàng, không thành 2 hàng.
- **L6 (mốc 3):** Block 1 cột chỉ hiện viền đứt Block ngoài; 2 và 3 cột hiện cả viền Block con (không nhất quán).
- **L7 (mốc 4):** không đổi được theme của course sau khi tạo (chỉ chọn lúc tạo). Vì vậy 6 mục kiểm theme chưa kiểm được: đổi theme giữ ô chỉnh riêng; chấm "chỉnh riêng" / "Về theme"; Ctrl Z sau đổi theme; cảnh báo chữ nhỏ; xuất / nhập theme; giảm chuyển động.

### Đề xuất thay đổi thiết kế (chờ duyệt, chưa sửa `SPEC.md`)
- **D1 Thanh bên chia hai nửa:** trên là Scene + Slide, dưới là Layer + đối tượng. Nút Khóa và Xóa gắn vào từng đối tượng (không gắn vào layer). Người dùng nghĩ có thể bỏ nút mắt.
- **D2 Trash thành thanh ngang** dưới màn soạn thảo: Ctrl X hoặc kéo xuống thanh = vào Trash; mỗi mục có ✕ góc trên phải = xóa hẳn; bấm mục = khôi phục; áp cho đối tượng thiết kế, Content Card, Quiz Card, Task card; chỉ hiện đối tượng của layer / slide đang mở.
- **D3 Alt + chuột = nhân đôi** đối tượng. Xung đột với "Alt khi thả = đặt tự do trong Block" (§2.9): cần đổi phím một trong hai.
- **D4 Audio đi kèm Hình / Text:** audio 1 dùng chung cho các hình / text; audio 2 mặc định gán hình 2 / text 2…; bấm Hình / Text làm hành động của chính nó, nghe audio phải bấm biểu tượng audio (lần 1 phát, lần 2 tắt); khi đang phát, rê chuột lên biểu tượng hiện thanh thời gian (kéo tùy ý) và nút phát lại.
- **D5 Hotspot:** đổi từ ô trong suốt viền đứt sang ô nền xanh trong suốt như hotspot của Articulate.
- **D6 Nút Block:** bấm hiện bảng thumbnail các dạng Block để chọn trực quan.
- **D7 Đối tượng vào Block** mặc định "lấp đầy" ngang; khi kéo giãn vượt ra ngoài cần cách đưa về lấp đầy (double-click cạnh hoặc quick menu theo ngữ cảnh).
- **D8 Nút reset** cho tay nắm khoảng cách và lề của Block (về thông số gốc).
- **D9 Nút liên kết 4 cạnh lề**, mặc định bật (đổi một cạnh thì cả 4 đổi theo); tắt thì chỉnh tự do.
- **D10 Mẫu Block theo hàng / lưới:** ví dụ "1 hàng 2 ô" rồi thêm hàng, hoặc tạo theo lưới; chưa có bắt dính lề khi kéo cỡ khối con; Ctrl Alt G làm được nhưng khó tùy biến, sắp xếp. Liên quan L5.
- **D11 Chỉ hiện đối tượng ở layer**, bỏ hiện ở cả slide (cho nhất quán).

### Chưa đánh giá được
- Panel "Cơ bản ↔ Nâng cao": chưa thấy khác biệt.
- Nhập `course-mau.json` (mốc 1): người dùng chưa có tệp để nhập (nay đã có thêm `course-thu-nghiem.json`).
- Mốc 5 và 6: chưa kiểm.

### Quyết định của người dùng (12/11/2026) và kế hoạch 4 đợt
- **D3:** "đặt tự do trong Block" chuyển sang **quick menu** (không dùng Alt khi thả); phím **Alt + kéo chuột = nhân đôi**.
- **D1:** **bỏ hẳn nút mắt** ở thanh bên; chỉ giữ Khóa và Xóa trên từng đối tượng.
- **D11:** slide chỉ liệt kê layer; mọi đối tượng nằm trong layer. Mỗi slide **luôn có Base layer** chứa các đối tượng ban đầu; Base layer **không xóa, không di chuyển được**, chỉ mất khi xóa slide.
- **D4:** audio **tự gán theo thứ tự** (audio n ↔ hình n / text n).
- Thứ tự đợt do tôi chọn (người dùng "tùy bạn"):
  1. **Đợt 1:** L1, L7 (đổi theme ở menu course, qua `edit()`), L4, L6, D5, kiểm nhập `course-mau.json`; L2, L3 sửa tạm.
  2. **Đợt 3 (làm trước đợt 2):** Block: D6 thumbnail dạng Block, D10 + L5 mẫu hàng / lưới và nhân đôi hàng, D7 lấp đầy ngang, D8 reset, D9 liên kết 4 lề, "tự do" vào quick menu.
  3. **Đợt 2:** thanh bên hai nửa (D1, D11, Base layer), Trash thanh ngang (D2); có thể nâng `formatVersion`.
  4. **Đợt 4:** D3 Alt + kéo nhân đôi; D4 audio hình / text (nâng `formatVersion` lên 3 kèm hàm chuyển).
- Mỗi đợt: một lệnh "code", tăng `0.6.n`, viết kiểm, rồi người dùng ra lệnh "chạy test" (hồi quy 0–6). Các mục D1–D11 cần sửa `SPEC.md` / `WIREFRAME.md`: chờ người dùng duyệt trước khi sửa.

## Tự quyết (kèm lý do)
- **Mã ở gốc repo** (`src/`, `package.json`), tên mã tiếng Anh, chú thích và chữ giao diện tiếng Việt. Đã được người dùng đồng ý.
- **Vite + React 19 + TS strict; Vitest; Playwright.** Phổ biến, ít cấu hình. Chưa thêm thư viện trạng thái; quyết ở mốc 1 theo nhu cầu.
- **Thêm token `ui.accentStrong` và đổi cặp nút chính.** Màu nhấn bắt buộc `#0D9488` chỉ đạt 3,7 : 1 với chữ trắng và 3,9 : 1 với chữ tối, không đạt AA 4,5 : 1 cho chữ. Vì vậy: `accent` (#0D9488) chỉ dùng cho viền, vòng chọn, thành phần không phải chữ; chữ / nút chính dùng `accentStrong` (#0F766E sáng, #2DD4BF tối) kèm `accentText`. Có kiểm tương phản tự động. **Hỏi lại khi duyệt.**
- **Chế độ sáng / tối:** mở lần đầu theo hệ thống, nút đổi tay, nhớ trong `localStorage` (khóa `sc.*`). Độ rộng và trạng thái thu / mở thanh bên, Panel cũng lưu ở đó (đây là tùy chọn UI, không phải dữ liệu course).
- **Phạm vi độ rộng:** thanh bên 180–400 px, Panel 240–480 px (đặc tả chỉ nói "kéo được"). Kéo bằng chuột hoặc mũi tên (Shift = bước lớn).
- **Font:** gói `@fontsource-variable/plus-jakarta-sans` (có tiếng Việt) để chạy ngoại tuyến.
- **Thanh công cụ ở mốc 0 để trống**, các nút Hoàn tác / Làm lại / Xem trước / Hoàn thành / Menu course hiện nhưng khóa (làm ở mốc sau).
- **Playwright** dùng Chromium cài sẵn nếu có (`/opt/pw-browsers/chromium` hoặc `PW_CHROMIUM`); CI tự `playwright install`.
- **(Mốc 1) Thư viện:** `immer` (sửa bản nháp, chia sẻ cấu trúc cho lịch sử hoàn tác), `ajv` (kiểm theo `course.schema.json`). Trạng thái: một lớp `EditorStore` tự viết + `useSyncExternalStore`, không thêm thư viện trạng thái.
- **(Mốc 1) Nhập course trùng id:** nhập thành bản sao với id mới, không ghi đè (an toàn cho course đang có); có báo.
- **(Mốc 1) Course đang mở nằm trên địa chỉ** `#/c/<id>` để tải lại trang mở đúng course. Tự lưu trễ 0,3 s; lưu ngay khi rời trang.
- **(Mốc 1) Lịch sử 200 bước** (đặc tả: tối thiểu 100). Thao tác kéo trên màn thao tác chỉ ghi dữ liệu lúc nhả chuột (một bước hoàn tác).
- **(Mốc 1) `window.__sc`** (store, storage, geom): cửa cho kiểm tự động đọc trạng thái và dựng dữ liệu; mã ứng dụng không dùng.
- **(Mốc 2) Mắt / khóa của layer** là trạng thái lúc soạn, không lưu vào course (schema không có khóa; đặc tả nói mắt "không đổi dữ liệu dạy").
- **(Mốc 2) Xóa đối tượng có hậu quả:** layer nó sở hữu bị xóa theo, trigger có nguồn / đích là nó bị gỡ (hộp xác nhận liệt kê). Cắt (Ctrl X) không hỏi, trừ khi có hậu quả.
- **(Mốc 2) Layer cũ của đối tượng trong Trash** lưu ở khóa `trashLayer` trên đối tượng (schema cho phép khóa thêm ở đối tượng); gỡ khi khôi phục.
- **(Mốc 2) Dán:** cắt, hoặc dán sang slide / layer khác thì lần đầu đúng vị trí cũ; sao chép rồi dán cùng chỗ thì lệch 20 mỗi lần.
- **(Mốc 2) Kiểu mặc định của Text:** căn trái, giữa theo chiều dọc. Hình mới là "Màu đặc" dùng `color.secondary`.
- **(Mốc 2) Layer Bài học trước mốc 7:** màn thao tác tạm chỉ vẽ Task đầu và đối tượng chung để các Task không chồng nhau; Panel hiện như layer thường.
- **(Mốc 2) Nhóm nút của mốc sau** (Card, Quiz, layer Audio / Video / Ảnh / Link / Bài học, Xem trước, Hoàn thành, Kho bài, Giáo trình) hiện nhưng khóa, có ghi chú mốc.
- **(Mốc 3) Block dàn bằng flex / grid thật của trình duyệt;** tọa độ con trong Block lấy bằng cách đo DOM (`src/app/geom.ts`), không tự tính. Lý do: "vừa nội dung" theo chữ thật, ít sai lệch.
- **(Mốc 3) Thả vào Block:** hễ con trỏ nằm trên một Block lúc nhả thì đối tượng vào Block đó (Block sâu nhất dưới con trỏ); Alt = tự do. Loại không co theo nội dung được (Hình, Line…) coi "vừa nội dung" như cố định.
- **(Mốc 3) Gói vào Block (Ctrl Alt G):** hướng ngang nếu các đối tượng trải theo chiều ngang nhiều hơn, ngược lại dọc; lề 0, khoảng theo token.
- **(Mốc 4) `text.S/M/L/XL.pct`** hiểu là cỡ chữ tính bằng px ở khung có cạnh ngắn 1080 (S 33, M 50, L 87, XL 120), co theo khung. Đặc tả không nói `pct` là phần trăm của gì. **Hỏi lại khi duyệt.**
- **(Mốc 4) Theme thứ hai "Biển đêm"** (`src/lecture/themes/ocean.json`, font Lexend) để kiểm đổi theme; có trong danh sách theme có sẵn. Font bài giảng: gói `@fontsource-variable/nunito`, `lexend`.
- **(Mốc 4) Nhập theme:** khóa thiếu thì bù từ theme mặc định và báo; sai kiểu, mã màu sai, hoặc cặp chữ / nền dưới 4,5 : 1 thì từ chối. Theme nhập áp thẳng vào course đang mở (chưa có thư viện theme cá nhân).
- **(Mốc 4) Block bật nền / viền** lưu như chỉnh riêng (chọn màu theme trong ô màu thì vẫn theo theme).
- **(Kiểm) Sửa `e2e/shell.spec.ts` của mốc 0:** tạo course rồi mới kiểm khung, vì trang đầu giờ là danh sách course.
- **(Làm bù) Nâng `formatVersion` lên 2.** Lý do: cỡ theo % và trọng số cần khóa mới trong `sizing` mà schema bản 1 cấm khóa lạ. Bản 2 thêm `sizing.wPct / hPct / grow / minH / maxH`, `groupName`, `trashLayer`, cấu trúc của `templates`. Dữ liệu bản 1 hợp lệ ở bản 2 nên hàm chuyển chỉ nâng số bản (và bỏ mẫu thiếu trường). `min / max` cũ giờ là giới hạn chiều rộng.
- **(Làm bù) Chữ có định dạng trong dòng** lưu ngay trong chuỗi `text` bằng vài thẻ cố định (`<b>`, `<i>`, `<u>`, `<span data-color data-size>`); chuỗi không có thẻ là chữ thường (dữ liệu cũ giữ nguyên). Màu trùng màu theme lưu thành token. Thẻ lạ không được hiểu là định dạng (không chạy mã).
- **(Làm bù) Nội dung / hình đang hiện khi soạn** của đối tượng nhiều nội dung là trạng thái lúc soạn, không lưu vào course (khi dạy bắt đầu từ nội dung đầu; chuyển bằng trigger ở mốc 5).
- **(Làm bù) Vùng cắt ảnh** lưu ở từng hình: `img.items[i].crop = { x, y, zoom }`, x / y là điểm neo 0–100 %, zoom 1–2,5. Tỉ lệ hình lưu ở `img.ratio`; đổi tỉ lệ giữ chiều rộng, tính lại chiều cao.
- **(Làm bù) Tên nhóm** lưu ở khóa `groupName` của mọi thành viên (nhóm không có đối tượng riêng theo §2.5).
- **(Làm bù) Cơ bản / Nâng cao:** mặc định Cơ bản, được nhớ. Nâng cao thêm: viền / bóng chữ, độ đậm, đầu nét, min / max, lề từng cạnh, danh sách nhiều nội dung / nhiều hình.
- **(Làm bù) Tay nắm lề:** kéo một cạnh đổi lề cạnh đó; giữ Shift đổi cả bốn cạnh. Bốn cạnh bằng nhau thì lưu thành một số.
- **(Làm bù) Đổi cỡ nhiều đối tượng:** tay nắm ở góc co giãn tự do theo hai chiều, tay nắm ở cạnh hoặc giữ Shift thì giữ tỉ lệ cả cụm.
- **(Làm bù) Hít khoảng cách đều** chỉ thử khi không bắt được mép / tâm trên trục đó, và chỉ với đối tượng đặt thẳng trên layer.
- **(Làm bù) "Mẫu của tôi"** mới làm cho Block, lưu trong `course.templates`; phần thư viện cá nhân trên máy và xuất / nhập để mốc 6, 8.
- **(Làm bù) Màu chữ tự đủ tương phản:** chỉ áp khi màu chữ chưa chỉnh riêng và đối tượng có nền đặc; chọn màu tương phản nhất trong `ink`, `card`, `paper`.
- **(Làm bù) Audio / Video:** tệp tải lên lưu vào `course.library` (kiểu audio / video); link lưu thẳng ở `config.src`.

- **(Mốc 5) Trigger "nhấn phím" và "biến thay đổi":** tên phím / tên biến lưu ở `source` (trống = phím / biến bất kỳ), vì trigger không có trường riêng. Phím có trigger thì trigger được ưu tiên hơn chuyển slide.
- **(Mốc 5) Đích để trống** ở hành động trên đối tượng = chính đối tượng nguồn; "ẩn layer" để trống = layer chứa đối tượng nguồn (hoặc layer mở sau cùng).
- **(Mốc 5) Chuyển slide theo hướng:** `target = null`, `value = next | prev | first | last`. "Phát âm": `target` là đối tượng Audio, hoặc `value` là `asset:…`.
- **(Mốc 5) Layer phụ xếp theo thứ tự mở** (mở sau nằm trên). Layer có `hideOthers` che các layer mở trước nó; đóng thì các layer đó hiện lại (đóng lùi từng cấp).
- **(Mốc 5) `onRevisit = keep`** vẫn chạy trigger "vào slide" mỗi lần vào (đặc tả §10.2 nói vào slide thì chạy).
- **(Mốc 5) "Xem hết các hình"** dùng sự kiện `complete` với nguồn là Hình, phát một lần khi vừa xem đủ. "Kế tiếp" ở hình cuối thì quay về hình đầu.
- **(Mốc 5) Hiệu ứng:** `fx.press` mặc định là "theo theme" cho Nút, "không" cho loại khác; `fx.enter` mặc định "không"; hiệu ứng nhấn mạnh riêng của đối tượng lưu ở `fx.emphasis` (nhịp, lắc, nảy, nháy, reo, hoặc theo theme). Token `motion.enter` của theme hiện chưa dùng cho đối tượng (layer phụ hiện ra luôn mờ dần).
- **(Mốc 5) Trạng thái Disabled** chưa chỉnh riêng thì tự mờ 50 % và không nhận bấm. Khi soạn, chọn một trạng thái ở Panel thì mục Định dạng sửa phần khác biệt của trạng thái đó.
- **(Mốc 5) Biểu tượng media:** hiện ở đối tượng có âm khi bấm, Hình có âm, đối tượng có trigger phát âm hoặc mở layer Audio / Video; Audio và Video tự là biểu tượng nên không thêm. Vị trí (4 góc) lưu ở `config.badgePos`, không tắt được. Âm của hình lưu ở `img.items[i].audio`.
- **(Mốc 5) Layer Link** luôn có nút "Mở trong tab mới" (trình duyệt không cho biết trang có chặn nhúng hay không).
- **(Mốc 5) `box` của layer** hiện là chỗ đặt media và nút ✕; đối tượng của layer vẫn dùng tọa độ của khung slide.
- **(Mốc 5) Dạy toàn màn hình** mở bằng nút "Dạy" ở danh sách course (Kho bài, Giáo trình là mốc 8); trình duyệt từ chối toàn màn hình thì vẫn dạy trong cửa sổ.
- **(Mốc 5) Sự kiện ra ngoài** phát bằng `window` `CustomEvent('storycraft:event')`; `celebrate` kèm pháo giấy. `window.__scPlay` là cửa cho kiểm tự động khi đang dạy.
- **(Mốc 5) Xóa trigger, biến, điều kiện, âm, ảnh của layer** đều hỏi xác nhận; đổi tên biến thì sửa luôn trigger đang dùng; xóa biến gỡ trigger đang dùng (có báo số lượng).
- **(Mốc 5 bù) Cảnh nền:** mỗi mục của `scene.list` là `{ id, name, kind, colors }`, `kind` thuộc `gradient | dots | waves | hills`, `colors` là vai trò màu của theme; vẽ bằng mã, không dùng tệp ảnh. Lý do: đặc tả chỉ nêu cấu trúc, cách này đổi theme là đổi màu theo.
- **(Mốc 5 bù) Cảnh nền đang chọn** lưu ở `layer.media.scene` của layer nền (`media` là đối tượng mở trong schema; `bg` cấm khóa lạ nên thêm vào `bg` phải nâng `formatVersion`). Theme không có cảnh đó thì không vẽ. **Hỏi lại khi duyệt.**
- **(Mốc 5 bù) Nền động** chỉ vẽ khi dạy (không vẽ khi soạn và ở ảnh thu nhỏ để khỏi rối mắt); màu theo `motion.ambientColor` (mặc định `primary`).
- **(Mốc 5 bù) Âm bấm chung:** khóa `motion.pressSound`; theme chưa khai báo thì dùng `click`. Chỉ phát ở đối tượng có kiểu bấm khác "không" (mặc định là Nút) và không có âm riêng. Là tiếng ngắn tạo bằng máy nên không tính vào quy tắc "một âm tại một thời điểm" (không dừng âm đang phát). **Hỏi lại khi duyệt** (theme mặc định giờ có tiếng bấm ở Nút).
- **(Mốc 5 bù) `pauseBase`:** chưa có timeline nên hiểu là dừng hiệu ứng đang chạy và video của layer nền; đối tượng nền vẫn bấm được nếu layer phụ không chặn bấm.
- **(Mốc 5 bù) `box` của layer thường:** tọa độ đối tượng vẫn tính theo khung slide (không đổi sang tọa độ trong khung, để mọi thao tác soạn giữ nguyên); khung chỉ cắt khi dạy, và dời khung thì đối tượng dời theo. Thay cho mục "(Mốc 5) `box` của layer" ở trên.
- **(Mốc 6) Không đổi schema, không tăng `formatVersion`:** `contentCardData` / `quizCardData` trong schema đã đủ. Giá trị riêng của mẫu (kiểu vẽ đáp án, ô gõ dạng đường kẻ, hiện mọi câu) suy ra từ `preset`, không lưu thêm khóa.
- **(Mốc 6) Cỡ card:** chữ gốc 16 px × `scale` × đơn vị khung; mọi cỡ trong card tính bằng em nên co đều. Chữ nhỏ nhất của card = 1 em, vì vậy `scale` mặc định 1,5 cho đúng ngưỡng 24 px; dưới 1,5 thì cảnh báo. Bo / viền / đệm / khoảng của theme hiểu là giá trị ở `scale` 1,5.
- **(Mốc 6) Điểm gãy bố cục** = rộng / cao 1,25: kéo cạnh vượt qua thì card đổi dọc ↔ ngang (chỉ dạng có cả hai bố cục, không áp cho "phủ ảnh"). Kéo góc luôn giữ tỉ lệ và nhân `scale`.
- **(Mốc 6) Tràn:** đo vùng nội dung sau khi vẽ; tràn thì ẩn dần phần có `pri` lớn nhất (cùng `pri`: phần đứng sau trước). Dữ liệu không đổi, chỉ không vẽ; khi soạn có viền cảnh báo.
- **(Mốc 6) Kiểu của card** lưu ở `look` (nền, màu chữ, màu nhấn, bo, viền, bóng, đệm, khoảng), có dấu chỉnh riêng và "về theme" từng ô; mục Định dạng chung của đối tượng không hiện cho card. `look.listMark` (kiểu đánh dấu danh sách) và `look.imgCrop` (khung cắt ảnh) cũng nằm ở đây vì `text` / `media` chỉ nhận chuỗi.
- **(Mốc 6) Phần của So sánh, Flashcard, Sơ đồ:** đặc tả không nêu bảng phần; So sánh và Sơ đồ có một phần "Tiêu đề" (tắt sẵn), Flashcard không có phần bật / tắt.
- **(Mốc 6) Đổi mẫu không mất nội dung:** câu hỏi giữ mọi trường cũ, đổi kiểu chỉ thêm trường kiểu mới cần; sơ đồ đổi kiểu thì chuyển danh sách chữ sang cấu trúc mới; So sánh đổi mẫu chỉ đổi kiểu đầu cột / đánh dấu / ảnh.
- **(Mốc 6) Venn 3 vòng** dùng thêm vị trí `D` (vòng dưới) ngoài `L`, `R`, `B` của đặc tả.
- **(Mốc 6) Đúng / Sai:** các dòng là `options`, `answer` chứa id các dòng Đúng. Mẫu "một câu hai ô lớn" là một dòng với hai nút lớn. Chữ nút mặc định "True" / "False", sửa được ở Panel.
- **(Mốc 6) Kéo thả:** tự viết bằng sự kiện con trỏ, không thêm thư viện. Hai cách: bấm thẻ rồi bấm ô đích (dùng được bằng bàn phím), hoặc kéo thẻ. Bấm thẻ đã đặt thì gỡ ra. Thẻ / đích / từ trong kho **luôn xáo** (không xáo thì lộ đáp án); `shuffle` chỉ áp cho đáp án chọn.
- **(Mốc 6) Submit:** phải trả lời đủ mới bấm được, chưa đủ không tính lượt. Tắt phần "Nút Submit" thì các kiểu chọn một / đúng sai / kéo thả / nối dây tự chấm khi trả lời đủ; kiểu chọn nhiều, gạch chân, viết, điền vẫn có nút.
- **(Mốc 6) Mẫu "Trắc nghiệm nhiều câu"** tạo 3 câu hiện lần lượt (nút "Tiếp"), kèm thanh tiến độ và điểm. Chế độ "hiện tất cả cùng lúc" là mẫu thứ chín của dạng Chọn đáp án, "Nhiều câu cùng lúc" (`choice-all`; đặc tả liệt kê 8 mẫu và chỉ nhắc chế độ này ở §3.3). **Hỏi lại khi duyệt.**
- **(Mốc 6) Ảnh của ô sơ đồ** lưu ở `card.media["node:<chỉ số ô>"]` (các ô sơ đồ là chuỗi nên không gắn ảnh vào ô được); đổi số ô / kiểu sơ đồ thì ảnh đi theo chỉ số.
- **(Mốc 6) "Gắn nhãn lên ảnh":** vị trí ô đích lưu ở `pairs[i].x / y` (%), sửa bằng ô số ở Panel.
- **(Mốc 6) Trạng thái làm bài** nằm trong bộ máy chạy (`run.quiz`), theo `onRevisit` của slide (reset thì làm lại, keep thì giữ). Quiz không tự phát sự kiện ra ngoài; muốn thì gắn trigger `emit`.
- **(Mốc 6) Quiz đối tượng** đưa `config` về cùng mô hình với Quiz Card (một câu) để dùng chung chấm và phần vẽ; không có khung card. Quiz vùng bấm: mỗi lần bấm một Hotspot là một lượt.
- **(Mốc 6) Mẫu của tôi:** lưu vào `course.templates` và vào thư viện cá nhân trên máy (`localStorage`, khóa `sc.templates`). Mẫu cá nhân chèn sang course khác thì tệp ảnh / âm (thuộc thư viện course cũ) không đi theo, phần ảnh hiện ảnh mẫu.
- **(Mốc 6) Âm phản hồi đúng / sai** tạo bằng máy (như âm bấm chung), không phải media nên không dừng âm đang phát. Nút nghe chưa có tệp thì máy đọc chữ.
- **(Mốc 6) Ảnh mẫu của card** vẽ bằng mã theo màu theme.
- **(Quy trình) Số phiên bản** `0.<mốc>.<n>`; hiện bằng chữ nhỏ cạnh trạng thái lưu ở thanh trên và cạnh tên app ở màn danh sách.
- **Chốt 12/11/2026 (người dùng ủy quyền "tự quyết", `SPEC.md` đã sửa theo):** giữ `ui.accentStrong`; `text.*.pct` = px ở khung 1080; giữ `formatVersion` 2; âm bấm chung mặc định `click` (theme mặc định có tiếng bấm ở Nút, đổi bằng `motion.pressSound`); cảnh nền lưu ở `layer.media.scene` (không nâng `formatVersion`); `box` của layer thường chỉ cắt khi dạy, tọa độ vẫn theo khung slide; số phiên bản `0.<mốc>.<n>`; các mục nhỏ "(Mốc 5)" (phím có trigger ưu tiên hơn chuyển slide, `onRevisit = keep` vẫn chạy "vào slide", layer Link luôn có nút mở tab mới, nền động chỉ hiện khi dạy) giữ nguyên.

## Đề nghị sửa đặc tả
- **Đã áp dụng vào `SPEC.md` (12/11/2026, theo ủy quyền):** tất cả các mục dưới đây trừ những mục ghi "chờ" (không còn mục nào chờ). Các mục giữ lại để tra cứu nguồn gốc.
- §9.2.2 và §9.3: thêm token `ui.accentStrong` cho chữ / nút chính, vì `#0D9488` không đạt tương phản AA 4,5 : 1 với chữ (chỉ ~3,8 : 1). Đang áp dụng tạm trong mã, chờ duyệt.
- §2.9 / schema `sizing`: thêm khóa cho "cố định theo % của Block cha" và "trọng số lấp đầy" (ví dụ `wPct`, `hPct`, `grow`); hiện schema chỉ có `w, h, min, max` nên hai tính năng này chưa làm được.
- §7.2 / theme: ghi rõ `text.*.pct` là phần trăm của gì (đang hiểu là px ở khung 1080).
- §8.8 / schema: ghi nhận khóa `trashLayer` (layer cũ của đối tượng trong Trash) vào schema đối tượng.
- `KE-HOACH-DUNG.md` mốc 2: đã bổ sung thanh công cụ, nút chia đều, đối tượng Audio / Video (người dùng duyệt "Ok" ngày 12/11/2026).
- §2.1, §2.4 và ví dụ JSON trong `SPEC.md`: `formatVersion` giờ là 2; `sizing` có thêm `wPct`, `hPct`, `grow`, `minH`, `maxH`; đối tượng có `groupName`, `trashLayer`; `templates` có `{ id, name, kind, objects }`. Schema và course mẫu đã cập nhật; `SPEC.md` chưa sửa (chờ duyệt).
- §3 Text: ghi rõ cách lưu định dạng trong dòng (đang dùng thẻ trong chuỗi `text`) và các mức cỡ chữ trong dòng.
- §3 Hình: ghi rõ `img.ratio`, `img.items[i].crop`, `img.items[i].text`.

- §2.6: ghi rõ chỗ lưu tên phím / tên biến của trigger "nhấn phím", "biến thay đổi" (đang dùng `source`), cách ghi "slide kế / trước" (đang dùng `value`), và nguồn âm của "phát âm".
- §2.4: thêm `fx.emphasis`; ghi rõ mặc định của `fx.press`, `fx.enter`. §3 Hình: `img.items[i].audio`. §10.2: `config.badgePos`.
- §2.3: ghi rõ `box` áp cho đối tượng của layer thường hay chỉ cho media.
- §7.2: ghi rõ cấu trúc mục của `scene.list`, các giá trị của `motion.ambient`, và thêm khóa `motion.pressSound`, `motion.ambientColor`; có nên thêm vào `theme-mac-dinh.json` hay không.
- §2.3 / schema `bg`: thêm khóa `scene` (cảnh nền đang chọn) thay cho chỗ lưu tạm `layer.media.scene`.
- §2.3: `pauseBase` khi chưa có timeline dừng những gì; `box` của layer thường là khung cắt (tọa độ vẫn theo khung slide).
- (Mốc 6, chờ duyệt) `CARD-QUIZ-CHI-TIET.md` §2.3–2.5: nêu bảng phần của So sánh, Flashcard, Sơ đồ (đang: chỉ "Tiêu đề"); §2.5 Venn 3 vòng cần vị trí thứ ba (đang dùng `D`).
- (Mốc 6, chờ duyệt) §1: ghi rõ cỡ thiết kế gốc và `breakpoint` (đang: chữ gốc 16 px ở `scale` 1, điểm gãy rộng / cao 1,25); chỗ lưu khung cắt ảnh và kiểu đánh dấu danh sách (đang: `look.imgCrop`, `look.listMark`).
- (Mốc 6, chờ duyệt) §3.2: kiểu `tf` lưu dòng ở `options`, `answer` = id dòng Đúng; `pairs[i].x / y` cho "Gắn nhãn lên ảnh". §3.4: `shuffle` không áp cho thẻ kéo / đích (luôn xáo).


## Lịch sử
- 12/11/2026: đổi quy trình làm việc trong `CLAUDE.md` thành ba lệnh mở phiên / code / đóng phiên; chưa code.
- 12/11/2026: đổi tên khối "Trạng thái hiện tại" thành "Bàn giao phiên sau" (giữ một tệp nhật ký, không thêm Handout).
- 12/11/2026: mốc 0 xong (khung ứng dụng, token UI, bộ kiểm, CI). Test: đơn vị 10/10, trình duyệt 12/12. Chờ duyệt.
- 12/11/2026: thêm quy tắc: code xong chờ lệnh "chạy test" mới chạy kiểm (`CLAUDE.md`).
- 12/11/2026: bổ sung mốc 2 trong `KE-HOACH-DUNG.md` (thanh công cụ, chia đều, Audio / Video), người dùng duyệt.
- 12/11/2026: code xong mốc 1, 2, 3, 4 và viết bộ kiểm. Test: chưa chạy (chờ lệnh). Typecheck, lint, build sạch.
- 12/11/2026: chạy test mốc 0–4 theo lệnh. Đạt 122/122 (đơn vị 48/48, trình duyệt 74/74). Sửa 3 chỗ trong tệp kiểm / chú thích, không sửa hành vi app.
- 12/11/2026: đẩy git, gộp `main` tại `d8bf50b` theo lệnh.
- 12/11/2026: code bù các việc còn thiếu của mốc 2–4 và viết kiểm; nâng `formatVersion` lên 2 kèm hàm chuyển. Test: chưa chạy (chờ lệnh). Typecheck, lint, build sạch.
- 12/11/2026: code mốc 5 (bộ máy trigger / biến, trình dạy Xem trước và Dạy, layer media, Panel Trigger / Biến / Trạng thái / Hiệu ứng / Âm thanh) và viết kiểm. Test: chưa chạy. Typecheck, lint, build sạch.
- 12/11/2026: đóng phiên: commit mốc 5, đẩy nhánh phiên, gộp `main` (chưa chạy test).
- 12/11/2026: đổi quy trình trong `CLAUDE.md`: sau mỗi lần code tăng `version` (`0.<mốc>.<n>`) và hiển thị trong app; chưa code. Phiên bản hiện tại trong `package.json` vẫn là 0.0.0, lần code kế tiếp đặt 0.5.1 (nếu còn ở mốc 5).
- 12/11/2026: **bản 0.5.1**: code phần làm bù mốc 5 (cảnh nền, nền động, âm bấm chung của theme, `pauseBase`, `box` của layer thường) và hiện số phiên bản trong app; viết kiểm. Test: chưa chạy. Typecheck, lint, build sạch.
- 12/11/2026: chạy test mốc 0–5 theo lệnh. Lần đầu: đơn vị 108/108, trình duyệt 118/123 (5 đỏ). Sửa 1 chỗ mã app (ô Cảnh nền luôn hiện để UI không đổi theo theme) và 4 chỗ tệp kiểm; chạy lại: đơn vị 108/108, trình duyệt 123/123. Số phiên bản giữ 0.5.1 (lệnh chạy test không đổi số).
- 12/11/2026: sửa `SPEC.md` theo các mục "Đề nghị sửa đặc tả" (formatVersion 2, sizing, groupName / trashLayer, định dạng chữ, `img.*`, trigger phím / biến, `fx.emphasis`, `config.badgePos`, `text.*.pct`, `scene.list`, `motion.*`, `accentStrong`, `box`, `pauseBase`) theo ủy quyền của người dùng.
- 12/11/2026: **bản 0.6.1**: code mốc 6 (Content Card 5 dạng, Quiz Card 5 dạng với 11 kiểu câu, 5 loại Quiz đối tượng, thư viện card, Panel card / quiz, Mẫu của tôi, sự kiện quiz cho trigger) và viết kiểm. Test: chưa chạy. Typecheck, lint, build sạch.
- 12/11/2026: **bản 0.6.2**: code nốt phần thiếu của mốc 6 (kéo khung cắt ảnh card bằng chuột, ảnh cho ô sơ đồ, chữ co ngay lúc kéo góc, mẫu "Nhiều câu cùng lúc") và thêm kiểm. Test: chưa chạy. Typecheck, lint, build sạch.
- 12/11/2026: viết `docs/KIEM-THU-TAY.md` (kế hoạch tự kiểm bằng tay mốc 0–6). Đóng phiên: commit, đẩy nhánh phiên, gộp `main` (mốc 6 chưa chạy test).
- 12/11/2026: chạy test mốc 6 và hồi quy 0–5: đơn vị 197/197, trình duyệt 186/186 (sửa 27 ca đỏ, toàn bộ lỗi ở tệp kiểm). Thêm `docs/vi-du/course-thu-nghiem.json`. Số phiên bản giữ 0.6.2.
- 12/11/2026: ghi kết quả kiểm tay mốc 0–4 của người dùng (7 lỗi, 11 đề xuất) vào "Kết quả kiểm tay mốc 0–4"; chưa sửa mã, chưa sửa `SPEC.md`.
- 12/11/2026: người dùng chốt D1, D3, D4, D11 và nhận kế hoạch 4 đợt sửa mốc 0–4; ghi vào nhật ký, chưa code.
- 12/11/2026: **bản 0.6.3** (đợt cải thiện 1 sau kiểm tay): nút "Theme" ở thanh trên (L7: đổi theme vốn có trong Menu course ⋯ nhưng khó thấy); nút Đậm / Nghiêng / Gạch chân hiện trạng thái (L4); scene nào cũng thu gọn được (L2); cây đối tượng xếp trên cùng trước, kéo thả theo thứ tự đó (L3); Hotspot có tấm xanh trong suốt khi soạn (D5, token `--ui-hotspotFill`). L1: mã đã hỏi xác nhận khi xóa course từ trước (có kiểm), không tái hiện được lỗi; thêm một kiểm nữa. L6 chuyển sang đợt Block. Kiểm mới: `e2e/cai-thien-1.spec.ts`. Test: chưa chạy. Typecheck, lint sạch.
- 12/11/2026: **bản 0.6.4** (đợt cải thiện 2, Block): nút Block mở bảng thumbnail 9 mẫu + Mẫu của tôi (D6); mẫu mới "Block trống", "Hàng 2 ô", "Lưới 3 × 2"; "1 cột" có Block con như 2 / 3 cột (L6); "Hàng ảnh–chữ" là Block dọc chứa hàng nên nhân đôi hàng ra hàng mới (L5); lệnh "+ Thêm hàng / cột / ô" (D10); thanh thao tác nhanh dưới thanh công cụ (lấp đầy ngang / dọc, Tự do trong Block, thêm hàng, đặt lại khoảng cách và lề, gói vào Block, nhân đôi, khóa, xóa); thả vào Block mặc định lấp đầy ngang, nhấp đúp tay nắm cạnh = lấp đầy (D7); Alt khi thả không còn đặt "tự do" (D3); nút "Đặt lại khoảng cách và lề" (D8); nút liên kết bốn cạnh lề, mặc định bật (D9); đổi cỡ con trong Block có bắt dính; Ctrl Alt G giữ khoảng cách đang có. Sửa `e2e/m3-block.spec.ts` theo hành vi mới; kiểm mới `e2e/cai-thien-2.spec.ts`. Test: chưa chạy. Typecheck, lint sạch.
- 12/11/2026: **bản 0.6.5** (đợt cải thiện 3, thanh bên và Trash): thanh bên chia hai nửa bằng nhau, trên Scene / Slide, dưới Layer / Đối tượng (D1); đối tượng chỉ hiện dưới layer của nó, layer nào cũng thu / mở được, bấm đối tượng của layer khác thì vào layer đó (D11, L2); mỗi đối tượng có nút Khóa và Xóa trên hàng; bỏ hẳn nút mắt và khóa của layer (bỏ `hiddenLayers`, `lockedLayers`); Base layer không có nút xóa / nhân đôi, không dời được; Trash thành thanh ngang dưới màn thao tác, chỉ hiện đồ đã xóa của layer đang soạn (đồ của layer đã mất tính cho Base layer), bấm mục = khôi phục, ✕ ở góc = xóa hẳn (hỏi), kéo đối tượng thả vào thanh = vào Trash (D2). Không đổi cấu trúc dữ liệu (`formatVersion` vẫn 2). Sửa `e2e/m2-editor.spec.ts`; kiểm mới `e2e/cai-thien-3.spec.ts`. Test: chưa chạy. Typecheck, lint sạch.
