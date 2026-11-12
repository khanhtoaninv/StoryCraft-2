# Nhật ký tiến độ

## Bàn giao phiên sau (ghi đè mỗi lần cập nhật)
- **Mốc:** 0–4 đã chạy test đạt 122/122 (commit `d8bf50b`, đã gộp `main`). Đợt làm bù mốc 2–4 đã commit `90b2fdf` (đã đẩy nhánh phiên, chưa gộp `main`), **chưa chạy test**. **Mốc 5 đã code (12/11/2026), CHƯA chạy test**; đã commit, đẩy và gộp `main` khi đóng phiên (gộp cả mã chưa chạy test theo lệnh "đóng phiên").
- **Mốc 5 đã làm (mã chưa chạy lần nào trên trình duyệt; mới qua typecheck, lint, build):**
  - Bộ máy chạy `src/player/runtime.ts` (không đụng DOM): trạng thái từng slide, mọi sự kiện và hành động của §2.6, điều kiện biến, layer phụ (hideOthers, đóng lùi từng cấp), `onRevisit`, nhiều hình / nhiều chữ, "xem hết các hình", chống trigger gọi vòng.
  - Trình dạy `src/player/Player.tsx`: Xem trước (nút trên thanh trên, bắt đầu ở slide đang mở, Esc thoát) và Dạy toàn màn hình (`#/play/<id>`, nút "Dạy" ở danh sách course); phím → / ← / Space; hiệu ứng chuyển slide; trạng thái Click giữ 180 ms; nhấn giữ 0,6 s; một âm tại một thời điểm (`media.ts`); khung phóng ảnh; pháo giấy; thanh công cụ dạy có cơ chế đăng ký công cụ (`tools.ts`, chưa có công cụ nào).
  - Lớp vẽ bài giảng: trạng thái Normal / Click / Selected / Disabled, kiểu bấm, hiệu ứng vào, nhấn mạnh (`fx.ts`), biến `%tên%` trong chữ, **biểu tượng báo trước media** (hiện cả khi soạn), video phát được, nội dung layer Audio / Video / Ảnh / Link và nút ✕ (`LayerMedia.tsx`).
  - Panel (`PanelInteract.tsx`, lệnh ở `interact.ts`): Trigger của đối tượng, Trigger của slide, Biến, Công cụ giáo viên (cờ), Thao tác (tạo layer từ đối tượng, bấm để phóng to), Trạng thái, Âm thanh (âm khi bấm, âm của hình, vị trí biểu tượng media), Hiệu ứng (khi bấm, khi hiện, trễ, nhấn mạnh, xem thử); Panel Layer có Media theo loại, Khung nội dung, trigger "media kết thúc".
  - Thanh công cụ: layer Audio / Video / Ảnh / Link đã mở.
  - Không đổi cấu trúc dữ liệu: `formatVersion` vẫn là 2 (các khóa mới nằm trong `fx`, `config`, `img.items[]`, `media` vốn là đối tượng mở trong schema).
- **Kiểm đã VIẾT, chưa chạy:** đơn vị `src/player/runtime.test.ts` (mỗi sự kiện và mỗi hành động của §2.6 một ca); trình duyệt `e2e/m5-player.spec.ts`. Cộng với kiểm của đợt làm bù mốc 2–4 cũng chưa chạy.
- **Việc dở dang / bước kế tiếp:** (1) lệnh "chạy test" → chạy `npm test` và `npm run test:e2e` (mốc 5 + hồi quy 0–4 + đợt làm bù), sửa kiểm đỏ; lần chạy đầu của mốc 5 nhiều khả năng có lỗi vì mã chưa từng chạy; (2) duyệt mốc 0–5 và mục "Tự quyết".
- **Mốc 5 chưa làm:** cảnh nền và hiệu ứng nền động của theme (theme mặc định để trống `scene.list`, `motion.ambient = none`); `pauseBase` (KHUNG, mới lưu cờ); hành động "mở Task" và sự kiện vào / rời Task (mốc 7, bộ máy đã nhận sự kiện); sự kiện đúng / sai / hoàn thành của quiz, card (mốc 6); giọng máy đọc ở Panel (mốc 8; trình dạy đã đọc được `{ tts }`); âm bấm chung của theme (chỉ có âm khi bấm của từng đối tượng); `box` của layer thường chưa cắt / dời đối tượng.
- **Vẫn chưa làm của mốc trước / sau:** thư viện mẫu cá nhân, xuất / nhập mẫu, mẫu cho card và Task (mốc 6, 8); ô lệnh nhanh Ctrl K (mốc 8).
- **Thảo luận chưa chốt:** không.
- **Chờ người dùng duyệt:** mốc 0–4; các mục "Tự quyết" (đặc biệt: `text.*.pct`, `ui.accentStrong`, `formatVersion` 2, và các mục "(Mốc 5)" bên dưới).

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

## Đề nghị sửa đặc tả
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
