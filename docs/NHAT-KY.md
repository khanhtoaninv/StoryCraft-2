# Nhật ký tiến độ

## Bàn giao phiên sau (ghi đè mỗi lần cập nhật)
- **Mốc:** 0, 1, 2, 3, 4 đã code xong và **đã chạy test, đạt 122/122** (đơn vị 48/48, trình duyệt 74/74, gồm hồi quy mốc 0). Chờ người dùng duyệt. Chưa sang mốc 5.
- **Đã làm (mốc 1–4):**
  - Mốc 1: kiểu dữ liệu + kiểm hợp lệ (Ajv theo schema, id trùng, formatVersion); hàm `edit` trung tâm (`src/core/store.ts`); hoàn tác / làm lại 200 bước, gộp 1,5 s; lưu IndexedDB qua giao diện `CourseStorage`; màn danh sách course (tạo, mở, nhân bản, đổi tên, xóa có hỏi); xuất / nhập JSON.
  - Mốc 2: thanh bên Scene / Slide / Layer / cây đối tượng / Trash; màn thao tác (chọn, kéo, đổi cỡ, xoay, bắt dính, khung chọn, sửa chữ tại chỗ, phóng / vừa khung); phím tắt §8.6 (trừ Ctrl K); xóa có hỏi + "Không nhắc lại" + hậu quả; thanh công cụ §8.3; Panel theo ngữ cảnh; 7 đối tượng cơ bản + Audio, Video (chỉ hình, chưa phát).
  - Mốc 3: Block flex / lưới, cỡ con, "Tự do trong Block", lồng nhiều cấp, 6 mẫu, kéo thả có vạch chỉ chỗ thả, Alt = tự do, Ctrl Alt G, Bỏ Block, tay nắm khoảng cách / lề, báo tràn, cảnh báo quá 6 cấp, Panel Block và "Trong Block", đổi tỉ lệ khung.
  - Mốc 4: theme mặc định + theme thứ hai "Biển đêm"; mọi kiểu lấy từ token; chấm "chỉnh riêng" + "về theme" từng ô và cả đối tượng; đổi theme; nhập / xuất theme có kiểm (bù khóa thiếu, từ chối sai kiểu / tương phản kém); cảnh báo chữ nhỏ; hỏi "Cập nhật theme"; `prefers-reduced-motion`.
- **Kiểm (12/11/2026):** `npm test` đạt 48/48; `npm run test:e2e` đạt 74/74, chạy 2 lần liên tiếp đều xanh (`shell` 12, `m1-data` 10, `m2-editor` 26, `m3-block` 13, `m4-theme` 13). Lint, build sạch. Lần chạy đầu có 2 chỗ đỏ, đều do tệp kiểm chứ không do app: hàm trợ giúp trong `e2e/helpers.ts` gọi nhầm biến ngoài trình duyệt; kiểm "UI không đổi điểm ảnh" chụp ảnh trước khi phông chữ tải xong. Thêm 1 chỗ đỏ ở kiểm đơn vị do một dòng chú thích trong `src/lecture/theme.ts` nhắc tên token UI.
- **Việc dở dang / bước kế tiếp:** không còn việc dở. (1) Người dùng duyệt mốc 0–4 và mục "Tự quyết"; (2) làm mốc 5 khi có lệnh "code".
- **Chưa làm trong mốc 1–4 (so với đặc tả §3, §8, §2.9, §7):** hít khoảng cách đều; đổi cỡ / xoay nhiều đối tượng cùng lúc; định dạng chữ trong dòng, viền chữ, bóng chữ; Text nhiều nội dung, Hình nhiều hình (chỉ vẽ nội dung đầu); chỉnh khung cắt ảnh, tỉ lệ hình; nhấp đúp lề co khít; tên nhóm; "Cơ bản / Nâng cao"; chọn tệp cho Audio / Video; cỡ cố định theo % và trọng số lấp đầy (schema chưa có khóa); min / max chỉ áp trục chính; tay nắm lề chỉ đổi lề đều 4 phía; "Mẫu của tôi"; cảnh nền và hiệu ứng nền động của theme; màu chữ tự đủ tương phản; ô lệnh nhanh Ctrl K (mốc 8). Panel mục Trạng thái / Hiệu ứng / Trigger thuộc mốc 5.
- **Thảo luận chưa chốt:** không.
- **Chờ người dùng duyệt:** mốc 0–4; các mục "Tự quyết" (đặc biệt: nghĩa của `text.*.pct`, token `ui.accentStrong`); quy tắc "code xong chờ lệnh chạy test".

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

## Đề nghị sửa đặc tả
- §9.2.2 và §9.3: thêm token `ui.accentStrong` cho chữ / nút chính, vì `#0D9488` không đạt tương phản AA 4,5 : 1 với chữ (chỉ ~3,8 : 1). Đang áp dụng tạm trong mã, chờ duyệt.
- §2.9 / schema `sizing`: thêm khóa cho "cố định theo % của Block cha" và "trọng số lấp đầy" (ví dụ `wPct`, `hPct`, `grow`); hiện schema chỉ có `w, h, min, max` nên hai tính năng này chưa làm được.
- §7.2 / theme: ghi rõ `text.*.pct` là phần trăm của gì (đang hiểu là px ở khung 1080).
- §8.8 / schema: ghi nhận khóa `trashLayer` (layer cũ của đối tượng trong Trash) vào schema đối tượng.
- `KE-HOACH-DUNG.md` mốc 2: đã bổ sung thanh công cụ, nút chia đều, đối tượng Audio / Video (người dùng duyệt "Ok" ngày 12/11/2026).

## Lịch sử
- 12/11/2026: đổi quy trình làm việc trong `CLAUDE.md` thành ba lệnh mở phiên / code / đóng phiên; chưa code.
- 12/11/2026: đổi tên khối "Trạng thái hiện tại" thành "Bàn giao phiên sau" (giữ một tệp nhật ký, không thêm Handout).
- 12/11/2026: mốc 0 xong (khung ứng dụng, token UI, bộ kiểm, CI). Test: đơn vị 10/10, trình duyệt 12/12. Chờ duyệt.
- 12/11/2026: thêm quy tắc: code xong chờ lệnh "chạy test" mới chạy kiểm (`CLAUDE.md`).
- 12/11/2026: bổ sung mốc 2 trong `KE-HOACH-DUNG.md` (thanh công cụ, chia đều, Audio / Video), người dùng duyệt.
- 12/11/2026: code xong mốc 1, 2, 3, 4 và viết bộ kiểm. Test: chưa chạy (chờ lệnh). Typecheck, lint, build sạch.
- 12/11/2026: chạy test mốc 0–4 theo lệnh. Đạt 122/122 (đơn vị 48/48, trình duyệt 74/74). Sửa 3 chỗ trong tệp kiểm / chú thích, không sửa hành vi app.
