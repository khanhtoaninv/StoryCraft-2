# Nhật ký tiến độ

## Bàn giao phiên sau (ghi đè mỗi lần cập nhật)
- **Mốc:** 0–4 đã code và đã chạy test đạt 122/122 (commit `d8bf50b`, đã gộp `main`). Sau đó **đã code bù các việc còn thiếu của mốc 2–4, CHƯA chạy test** (chờ lệnh "chạy test"). Chưa sang mốc 5.
- **Đợt làm bù (12/11/2026), đã code, chưa chạy test:**
  - Mốc 2: hít khoảng cách đều (có vạch báo); đổi cỡ và xoay nhiều đối tượng bằng khung bao chung; chữ có định dạng trong dòng (đậm, nghiêng, gạch chân, màu theo token, cỡ) với thanh định dạng khi sửa tại chỗ; viền chữ, bóng chữ; Text nhiều nội dung (tối đa 12); nhấp đúp tay nắm ở lề để co khít; Hình nhiều hình (tối đa 12), tỉ lệ 1:1 / 4:3 / 3:4 / 16:9, khung cắt ảnh (bấm đúp, kéo, cuộn 100–250 %), chữ trên hình; Audio / Video chọn tệp hoặc link, Video có tự phát / nút điều khiển; tên nhóm; Cơ bản / Nâng cao; ảnh nền của layer.
  - Mốc 3: cỡ cố định theo % Block cha, trọng số lấp đầy, min / max riêng cho rộng và cao; lề từng cạnh (Panel và 4 tay nắm, Shift = cả bốn cạnh); "Mẫu của tôi" cho Block (lưu trong course, chèn từ menu Block, xóa có hỏi).
  - Mốc 4: màu chữ theo theme tự đổi cho đủ tương phản trên nền của chính đối tượng.
  - **Đổi cấu trúc dữ liệu: `formatVersion` 1 → 2** (schema, `course-mau.json`, hàm chuyển `src/core/migrate.ts`). Course bản 1 vẫn nhập / mở được, tự nâng lên bản 2.
- **Kiểm:** đã VIẾT, chưa chạy: đơn vị `src/lecture/rich.test.ts`, `src/app/snap.test.ts`, thêm ca trong `core.test.ts`, `theme.test.ts`; trình duyệt `e2e/bo-sung.spec.ts` (mới), thêm ca trong `m3-block.spec.ts`, `m1-data.spec.ts`. Đã sửa ca cũ bị ảnh hưởng: tay nắm lề (giờ đổi một cạnh), formatVersion lạ. Mới chạy typecheck, lint, build (sạch) và mở thử app bằng trình duyệt (không phải bộ kiểm).
- **Việc dở dang / bước kế tiếp:** (1) người dùng ra lệnh "chạy test" → chạy `npm test` và `npm run test:e2e` (cả hồi quy mốc 0–4), sửa kiểm đỏ; (2) duyệt mốc 0–4 và mục "Tự quyết"; (3) mốc 5 khi có lệnh "code".
- **Vẫn chưa làm, vì thuộc mốc sau hoặc theme chưa có dữ liệu:** chuyển nội dung / hình bằng trigger, sự kiện "xem hết các hình", âm theo hình, âm đọc của Text, phát Audio / Video, Panel mục Trạng thái / Hiệu ứng / Trigger (mốc 5); thư viện mẫu cá nhân trên máy, xuất / nhập mẫu, mẫu cho card và Task (mốc 6, 8); cảnh nền và hiệu ứng nền động của theme (theme mặc định để trống, cần mốc 5); ô lệnh nhanh Ctrl K (mốc 8).
- **Giới hạn đã biết của đợt làm bù:** đổi cỡ / xoay chung chỉ cho đối tượng đặt thẳng trên layer (không cho con trong Block); cỡ chữ trong dòng có 3 mức (nhỏ 0,75 · thường · lớn 1,5); chữ vốn đã đậm theo theme (cỡ L, XL) thì nút Đậm trong dòng không làm đậm thêm; màu trong dòng chọn từ 6 màu theme.
- **Thảo luận chưa chốt:** không.
- **Chờ người dùng duyệt:** mốc 0–4; các mục "Tự quyết" (đặc biệt: `text.*.pct`, `ui.accentStrong`, nâng `formatVersion` lên 2); quy tắc "code xong chờ lệnh chạy test".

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

## Đề nghị sửa đặc tả
- §9.2.2 và §9.3: thêm token `ui.accentStrong` cho chữ / nút chính, vì `#0D9488` không đạt tương phản AA 4,5 : 1 với chữ (chỉ ~3,8 : 1). Đang áp dụng tạm trong mã, chờ duyệt.
- §2.9 / schema `sizing`: thêm khóa cho "cố định theo % của Block cha" và "trọng số lấp đầy" (ví dụ `wPct`, `hPct`, `grow`); hiện schema chỉ có `w, h, min, max` nên hai tính năng này chưa làm được.
- §7.2 / theme: ghi rõ `text.*.pct` là phần trăm của gì (đang hiểu là px ở khung 1080).
- §8.8 / schema: ghi nhận khóa `trashLayer` (layer cũ của đối tượng trong Trash) vào schema đối tượng.
- `KE-HOACH-DUNG.md` mốc 2: đã bổ sung thanh công cụ, nút chia đều, đối tượng Audio / Video (người dùng duyệt "Ok" ngày 12/11/2026).
- §2.1, §2.4 và ví dụ JSON trong `SPEC.md`: `formatVersion` giờ là 2; `sizing` có thêm `wPct`, `hPct`, `grow`, `minH`, `maxH`; đối tượng có `groupName`, `trashLayer`; `templates` có `{ id, name, kind, objects }`. Schema và course mẫu đã cập nhật; `SPEC.md` chưa sửa (chờ duyệt).
- §3 Text: ghi rõ cách lưu định dạng trong dòng (đang dùng thẻ trong chuỗi `text`) và các mức cỡ chữ trong dòng.
- §3 Hình: ghi rõ `img.ratio`, `img.items[i].crop`, `img.items[i].text`.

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
