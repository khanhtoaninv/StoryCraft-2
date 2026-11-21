# Lịch sử tiến độ (kho lưu trữ)

Tệp này là toàn bộ lịch sử từ trước khi tách. Trạng thái hiện hành ở `docs/TRANG-THAI.md`. Mục mới thêm ở đầu tệp, ngay dưới dòng này.

## Phiên 37: theme bài giảng mặc định Soft Mono, theme cũ thành "Ấm áp" (21/11/2026; ĐÃ DUYỆT, đã áp `SPEC.md` §7.4 bản 2.4; lệnh "có, giờ thì code đi"; ĐÃ CODE `0.10.18`; ĐÃ CHẠY TEST: đơn vị 662/662, trình duyệt 581/581)
Người dùng chốt:
1. Mức giống UI app: (a) bảng màu trung tính + (c) font Inter. Không đổi hình khối (bo, viền, bóng, chuyển động giữ như theme cũ).
2. Phong cách trung tính; màu thưởng / đúng / sai làm mềm.
3. Theme cũ thành theme lựa chọn tên **Ấm áp**.
4. Thêm theme `soft-mono`, đặt làm mặc định cho course mới. Đồng ý sửa đặc tả.

### Đề nghị sửa đặc tả (ĐÃ DUYỆT, ĐÃ ÁP bản 2.4)
- §7.4 thêm bảng "Theme có sẵn": Soft Mono (`soft-mono`, mặc định), Ấm áp (`default`, lựa chọn), Biển đêm (`ocean`). "Thiếu khóa lấy theme mặc định" và bộ màu "Mặc định" nay là Soft Mono. Bảng tệp đầu SPEC: `theme-mac-dinh.json` là Soft Mono.

### Tự quyết (chờ duyệt khi code)
1. **Ấm áp giữ `id: "default"`, `version: 1`**, chỉ đổi `name` → "Ấm áp": course đã có (bản sao theme `default`) không bị hỏi "Cập nhật theme" và không đổi giao diện. Tên hiện ở menu Theme lấy theo theme có sẵn cùng `id` (bản sao cũ vẫn ghi "Mặc định"). Không đổi schema, không tăng `formatVersion`.
2. **Tệp:** `docs/theme-mac-dinh.json` chứa Soft Mono (SPEC gọi tệp này là theme mặc định); Ấm áp chuyển sang `src/lecture/themes/am-ap.json`. `DEFAULT_THEME` = Soft Mono; thứ tự menu: Soft Mono, Ấm áp, Biển đêm.
3. **Giá trị Soft Mono đề xuất** (tương phản đo theo WCAG):
   - `paper #F4F4F5`, `card #FFFFFF`, `line #E4E4E7`, `overlay #000000`; `ink #18181B` (16,1 trên paper), `muted #52525B` (7,0).
   - `primary #18181B` / `onPrimary #FFFFFF` (17,7); `secondary #3F3F46` / trắng (10,4); `accent #0A6FB8` / trắng (5,3; 4,8 trên paper): một màu nhấn xanh, tối hơn `ui.accent` để đạt 4,5 với chữ.
   - Làm mềm: `reward #F2C14E` / `onReward #18181B` (10,6); `success #2F7D55` / trắng (5,0); `danger #B54848` / trắng (5,3).
   - `font.heading/body/quiz = Inter`; `weight` heading 700, body 500, button 600, quiz 700 (Inter đậm 800 nặng hơn Nunito). Còn lại (text, space, radius, border, shadow, button, image, card, frame, quiz, lesson, motion, scene) chép từ Ấm áp.
   - Inter đã có trong app (gói font của UI); theme bài giảng tham chiếu tên font, không dùng biến `--ui-*` (§1.2).
4. **Bộ màu:** bộ "Mặc định" = màu Soft Mono. Màu thưởng / đúng / sai của các bộ khác giữ cố định như hiện nay (`palette.ts`). Người dùng chốt: thêm bộ màu "Ấm áp" (id `warm`, thành 7 bộ), lấy đúng màu theme Ấm áp như bộ Mặc định lấy đúng màu Soft Mono.
5. **Course mẫu, mẫu dựng sẵn, test:** course mới và mẫu lấy Soft Mono; `course-mau.json` giữ theme hiện có (dữ liệu kiểm). Kiểm đổi theme (`m4-theme`) và kiểm tương phản theme chạy lại cho cả ba theme; ảnh so (`toMatchSnapshot`) có thể phải chụp lại.

### Kế hoạch code (một đợt, `0.10.18`; đợt 11–13 lùi thành `0.10.19`–`0.10.21`)
- Tạo `am-ap.json`, viết Soft Mono vào `theme-mac-dinh.json`, cập nhật `BUILTIN_THEMES`, `palette.ts` (bộ Mặc định), nơi tạo course mới; tên theme theo `id`.
- Kiểm: `theme.test.ts` (đủ khóa, tương phản cho mọi theme có sẵn, course mới dùng `soft-mono`, course cũ `default` không bị hỏi cập nhật), e2e menu Theme có Ấm áp và đổi qua lại.
### Đã code `0.10.18`
- `docs/theme-mac-dinh.json` = Soft Mono (`soft-mono` bản 1, giá trị như trên); `src/lecture/themes/am-ap.json` = theme cũ đổi tên "Ấm áp" (`default` bản 1, chỉ đổi `name`, `desc`).
- `theme.ts`: `DEFAULT_THEME` (Soft Mono), `WARM_THEME`; `BUILTIN_THEMES` = Soft Mono, Ấm áp, Biển đêm. Trang chủ chọn sẵn Soft Mono cho course mới.
- `palette.ts`: bộ "Mặc định" gốc màu Soft Mono, thêm bộ "Ấm áp"; `TopBar.tsx`: hai bộ này chép đúng màu của theme.
- Tự quyết thêm: bóng `shadow.soft` / `shadow.solid` của Soft Mono đổi sắc xanh đen sang xám kẽm (`rgba(24,24,27,…)`), cùng độ mờ và kích thước; tên theme course cũ vẫn lưu "Mặc định" (menu hiện tên theo id).
- Kiểm (viết, chưa chạy): `theme.test.ts` (sửa giá trị mặc định; thêm thứ tự theme, Ấm áp không bị hỏi cập nhật, hình khối giống Ấm áp, tương phản mọi theme); `m4-theme` (id `soft-mono`, Inter; course mẫu so với Ấm áp; kiểm mới đổi Ấm áp và bộ màu); `cai-thien-1` ("Theme: Soft Mono").
- Chạy test: 3 lỗi đầu do kiểm ghi cứng giá trị cũ, đã sửa kiểm (không sửa hành vi): `theme.test.ts` (số theme 2 → 3), `dungThu.test.ts` (màu bóng `rgba(24,24,27,0.10)`), `kiem-tay-5.spec.ts` (danger `#B54848`). `m9-do-buoc` (bước 3, 4) đỏ một lần khi chạy cả bộ, xanh khi chạy lại riêng (nghi chậm theo tải).
- Lịch sử: 21/11/2026 (phiên 37): `0.10.18` theme bài giảng Soft Mono mặc định, Ấm áp lựa chọn, bộ màu Ấm áp; đã chạy test: đơn vị 662/662, trình duyệt 581/581.
- Lịch sử: 21/11/2026 (phiên 37): chốt theme bài giảng mặc định Soft Mono, theme cũ thành Ấm áp; áp SPEC §7.4 bản 2.4; chưa code (vẫn `0.10.17`).

## Đợt 0.10.15–0.10.17: chuyển UI app sang Soft Mono (phiên 36, 21/11/2026; lệnh "Code tất cả các đợt để thực hiện chuyển đổi ui cho app"; ĐÃ CODE; ĐÃ CHẠY TEST: đơn vị 658/658, trình duyệt 580/580; ĐÃ DUYỆT 6 tự quyết, đã áp `SPEC.md` §9.3 và skill)
Theo kế hoạch đã duyệt ở mục "Phiên 36" bên dưới; 3 commit, mỗi đợt một số phiên bản.
- **`0.10.15` token / font / khung:** `src/ui/tokens.css` theo SPEC §9.3 bản 2.3 (thêm `primary`, `onPrimary`, `surfaceHover`, `borderStrong`, `accentSoft`, `dangerSoft`, `onAccent`, `scrim`, `shadowPop`, `radius-xs/lg/pill`, `gap`, `ctlH`, `size-lg`; bỏ `accentStrong`, `accentText`; `focus` = `accent`; `rowH` 32, `topH` 52, `dur` 150 ms; màu loại text / card / quiz / image theo skill). Inter (`@fontsource-variable/inter` 5.2.8) thay Plus Jakarta (gỡ gói). Khung: `.shell` nền `bg`, lề + khe 8; thanh trên, thanh bên, khối giữa, Panel là khối nổi bo 14; vạch kéo đổi rộng nằm trong khe 8 (di chuột hiện vạch nhấn 2 px); sân khấu nền `surfaceAlt`; thanh bên hàng 32, bo 8, mục chọn nền `selection` + đậm 600; tiêu đề mục (`region-title`, Trash) viết thường, đậm 500.
- **`0.10.16` thành phần chung (`src/ui/ui.css`):** nút pill (trong suốt / `--soft` / `--line` / `--primary` / `--danger` / `--danger-line`), nút chỉ icon tròn, nút bật nền `primary`; ô nhập / ô số / ô màu nền xám không viền, di chuột `borderStrong`, đang gõ viền nhấn + vòng 3 px `accentSoft`; ô tick / radio tự vẽ (16, bo 4, bật nền `primary`); công tắc pill 36 × 20; nhóm chọn dạng rãnh xám, mục chọn viên sáng; tiêu đề `Section` viết thường; menu bo 12 + `shadowPop`, mục 30 bo 8, mục xóa nền `dangerSoft` khi di chuột; hộp thoại bo 16, đệm 20, tiêu đề 16 đậm 600; toast pill nền `primary`; chấm chỉnh riêng 6 px. Nút Hủy / phụ của hộp thoại và "Xem trước" là nút phụ, nút Theme là nút viền.
- **`0.10.17` các vùng:** khung chọn viền 2 px nhấn + viền sáng 1 px trong / ngoài (token `halo`), tay nắm nền sáng viền 2 px bo 3, nhãn cỡ và số đo pill màu nhấn, đường gióng nét đứt nhấn (trước là cam); Quick menu, thanh định dạng chữ, thanh phóng to là pill có `shadowPop`; menu Quick menu như menu chung. Trạng thái đang chọn trong Panel / thư viện / bộ lọc: viền `primary` (không còn viền nhấn); di chuột: `borderStrong`; liên kết chữ màu `text` gạch chân. Badge dạng ở đầu Panel pill nền xám. Trang chủ: nền xám, thanh trên và khối là khối nổi. Thùng rác: mục pill nền xám.
- **Kiểm (viết, chưa chạy):** sửa `src/ui/tokens.test.ts` (token mới, tương phản `onPrimary`/`primary`, `textMuted`/`surfaceAlt`, `accent`/`surfaceAlt`, `focus` = `accent`, bo / hàng / thanh trên / font); `e2e/shell.spec.ts` (thanh trên 52, rộng trừ lề 16, độ rộng sân khấu trừ lề, khe, viền); `e2e/m4-theme.spec.ts` (accent `#0b8ce9`); thêm `e2e/ui-soft-mono.spec.ts` (khối, nút chính, một nút chính mỗi vùng, vòng tiêu điểm, khung chọn, chữ ≥ 12 px và không chữ hoa; sáng và tối). Lỡ chạy `tokens.test.ts` một lần khi đang code (13/13), trái quy trình; chưa chạy bộ nào khác.
### Tự quyết
1. Panel giữ hàng / nút 28 px (`.panel { --ui-rowH: var(--ui-ctlH) }`) thay vì ô nhập 32: Panel dày đặc, skill ghi nút trong Panel 28; tránh Panel dài thêm ~15 %.
2. Panel giữ độ rộng mặc định 320 (kéo được 240–480), không đổi sang 280 như bản mẫu: nội dung Panel hiện tại bố trí cho 320 và người dùng đã quen; chỉ đổi khung.
3. Ô màu trong Quick menu giữ hình chữ nhật 13 × 11 (đã chốt ở "Đồng bộ 10, Nhóm 0"), không đổi thành ô tròn 14 như skill; ô trong bảng màu giữ bo 6.
4. Thêm token `onAccent` (chữ trên nền nhấn: nhãn cỡ, số đo), `onDanger` (chữ trên nút xóa: trắng / tối ở chế độ tối vì đỏ tối nhạt), `halo` (trắng cả hai chế độ), `scrim` (lớp mờ sau hộp thoại), `ctlH`, `gap`.
5. Nhãn cỡ vẫn nằm trên khung chọn như cũ (skill ghi "dưới"): tránh đè tay nắm dưới và thanh Quick menu.
6. Nút Quick menu đang mở bảng (`aria-expanded`) nền `surfaceHover`; nút bật (`aria-pressed`) nền `primary`.
### Sửa kiểm sau lần chạy test đầu (9 đỏ → 0)
- Hình học đổi (thanh trên 52, hàng 32, lề + khe 8): `dot-dl-1` và `m7-soan` kéo thả hàng cuối ra ngoài vùng nhìn (tăng cao cửa sổ kiểm 900 → 1000 / 1200); `m7-card-cap` ngưỡng độ dài Panel 1,5 → 1,6 màn và 2 → 2,1 (Panel thấp hơn ~32 px).
- `kiem-tay-4`: nút ⋯ nay là nút nền xám (kiểm nền, không kiểm viền). `m4-theme`: che thêm vùng sân khấu (mép dưới khung slide ở điểm ảnh lẻ) và so ảnh bằng `toMatchSnapshot` ngưỡng 0,02 (bỏ lệch 1–3 / 255 ở mép bo góc).
### Đề nghị sửa đặc tả (ĐÃ DUYỆT, ĐÃ ÁP)
- §9.3 / skill: ghi thêm `onAccent`, `onDanger`, `halo`, `scrim`, `ctlH`; ghi Panel giữ hàng 28 và rộng 320; nhãn cỡ đặt trên khung chọn; ô màu Quick menu hình chữ nhật.
- Lịch sử: `0.10.15`, `0.10.16`, `0.10.17` Soft Mono (chưa chạy test).

## Phiên 36: hệ thiết kế Soft Mono cho UI app (21/11/2026; thảo luận + skill, CHƯA CODE, không đổi phiên bản `0.10.14`; ĐÃ DUYỆT, đã áp vào `SPEC.md` bản 2.3)
Nguồn: người dùng gửi 3 ảnh mẫu (bộ thành phần đơn sắc; trình soạn sáng / tối dạng khối nổi). Tôi đề xuất phương án, dựng bản mẫu (artifact `8JefxvphTKSteaMBByXmdg`), người dùng yêu cầu lập skill.
- **Skill mới:** `.claude/skills/storycraft-soft-mono/` (`SKILL.md` + `references/ban-mau.html`). Trạng thái chờ duyệt; `storycraft-ui` vẫn hiện hành tới khi duyệt.
- **Tự quyết (chờ duyệt):** tên "Soft Mono"; màu nhấn xanh `#0D99FF` (không dùng `#2563EB` vì trùng màu chính theme bài giảng mặc định) chỉ cho thao tác trên canvas và tiêu điểm; khung chọn có viền sáng hai bên; ô nhập có viền khi di chuột / gõ (tương phản ở chế độ tối); khe 8, bo khối 14 (vừa màn 1280); chữ Inter.

### Đề nghị sửa đặc tả: §9 Hệ thiết kế UI của app (ĐÃ DUYỆT 21/11/2026, đã áp vào `SPEC.md` §9 bản 2.3; skill `storycraft-ui` đã xóa, `CLAUDE.md` trỏ sang `storycraft-soft-mono`)
- §9.2 ý 1: bo 4–8 px → bo 6 / 10 / 14, nút và badge bo tròn hẳn; bố cục khối nổi trên nền xám, khe 8 px.
- §9.2 ý 2: bỏ teal; khung app đơn sắc, nút chính `primary` (đen ở sáng, trắng ở tối); một màu nhấn xanh `#0D99FF` / `#3BADFF` chỉ cho khung chọn, tay nắm, đường gióng, tiêu điểm, chấm chỉnh riêng.
- §9.2 ý 3: Plus Jakarta Sans → Inter; tiêu đề mục 12 px viết thường (bỏ chữ hoa).
- §9.2 thêm: ô nhập nền xám không viền, viền hiện khi di chuột / gõ; mục chọn trong danh sách nền xám + chữ đậm; mỗi vùng một nút chính.
- §9.3: bỏ `ui.accentStrong`, `ui.accentText`; thêm `ui.primary`, `ui.onPrimary`, `ui.surfaceHover`, `ui.borderStrong`, `ui.accentSoft`, `ui.dangerSoft`, `ui.radius.lg`, `ui.radius.pill`, `ui.shadowPop`.
- §9.1: thay yêu cầu `design-system/storycraft/MASTER.md` bằng skill `storycraft-soft-mono` (thư mục `design-system/` chưa từng được tạo).
- Khi duyệt: sửa `CLAUDE.md` (dòng nhắc skill `storycraft-ui`) và xóa skill cũ.
- Chỉnh khi duyệt (theo ngưỡng của `tokens.test.ts`): `accent` sáng `#0D99FF` → `#0B8CE9` (2,99 → ~3,5 : 1 trên trắng); `textMuted` sáng `#71717A` → `#6B6B74` (4,4 → ~4,8 : 1 trên `bg`). Đã sửa skill và bản mẫu.

### Kế hoạch code Soft Mono (ĐÃ DUYỆT 21/11/2026)
Thứ tự: chạy test `0.10.14` cho xanh trước; rồi 3 lần code giao diện là `0.10.15`–`0.10.17`; đợt 11 (mẫu Layer Bài học, xuất / nhập), 12 (Ctrl K), 13 (sửa Task bằng code) lùi sang `0.10.18`–`0.10.20`.
1. **`0.10.15` token, chữ, khung:** `tokens.css` giá trị mới; đổi tên `accentStrong` → `primary`, `accentText` → `onPrimary`; thêm `surfaceHover`, `borderStrong`, `accentSoft`, `dangerSoft`, `radius-lg`, `radius-pill`, `shadowPop`; `focus` = `accent`; `rowH` 32, thanh trên 52. Chữ Inter (`@fontsource-variable/inter`), bỏ Plus Jakarta Sans ở `main.tsx`. `app.css` khối nổi (khe 8, bo 14), tiêu đề mục viết thường; `sidebar.css` hàng 32, chọn nền xám + đậm.
2. **`0.10.16` thành phần chung** (`ui.css`, `IconButton`, `fields.tsx`): nút chính / phụ / viền / trong suốt / xóa bo pill; công cụ đang dùng nền `primary`; ô nhập nền xám; công tắc, ô tick, phân đoạn, mục thu gọn, menu nổi, hộp thoại, thông báo, badge, chấm chỉnh riêng.
3. **`0.10.17` vùng riêng:** `panel.css` (đầu Panel có badge, chân Xóa / Về theme / Áp dụng), `toolbar.css`, `QuickMenu`, `stage.css` (khung chọn viền sáng, tay nắm, nhãn cỡ, đường gióng), `trashbar.css`, `home.css`, thư viện, `player.css`. Không đụng `lecture.css`, `card.css`, `quiz.css`.
- **Kiểm:** sửa `tokens.test.ts` (tên token mới, tương phản `onPrimary`/`primary`, `textMuted` trên `surfaceAlt`), `e2e/m4-theme.spec.ts:130` (đang so `#0d9488`); kiểm mới `e2e/ui-soft-mono.spec.ts` (nút chính bo pill đúng màu, khe 8 giữa khối, vòng tiêu điểm khi Tab, khung chọn viền sáng, đổi theme bài giảng không đổi UI app, chữ ≥ 12 px, mỗi vùng một nút chính; sáng và tối); ảnh chụp sáng / tối so với bản mẫu. Rủi ro: kiểm đo vị trí (kéo thả, cây Layer, thanh trên) lệch do hàng 28 → 32 và khe 8.

## Đợt 0.10.14: sửa lỗi giao diện Ghim cạnh và hai kiểm trình duyệt đỏ của 0.10.13 (phiên 35, 21/11/2026; lệnh "Code đi, sửa lỗi giao diện và hai test"; ĐÃ CODE; ĐÃ CHẠY TEST phiên 36: đơn vị 656/656, trình duyệt 570/570; `tsc -b`, `eslint`, `prettier` sạch)
Nguồn: tự kiểm bằng ảnh chụp bản `0.10.13` (doc kiểm tay đợt 8–10, mục "Claude tự kiểm bằng ảnh chụp"). Không đổi schema.
- **Thanh công cụ Task chung đè bài đọc (`SharedView.tsx`):** thanh đặt ở dải riêng dưới đáy khung; nội dung và vùng cắt dừng trên dải này.
- **Ghim cạnh bóp Task (`pinBoxes`):** Task chung 40 %, Task 60 % (trước chia đôi), để Task nhiều cột / thẻ (True / False) không bị cắt. Bài đọc dài vẫn cuộn.
- **Tô từ khóa (`lecture.css`):** gạch chân + nền nhạt màu phụ, khác nền tô bằng chứng nên chồng nhau vẫn phân biệt.
- **Panel (`PanelShared.tsx`):** "Gán bằng chứng…" tự mở mục "Gán bằng chứng" ở Task chung; mục mở sẵn khi đã chọn câu hỏi.
- **Hai kiểm đỏ (`e2e/m10-task-chung.spec.ts`):** kiểm "Task trỏ vai trò chưa có" nay mở mục "Liên kết Task chung" trước khi chọn vai trò (mục thu gọn sẵn là chủ ý). Kiểm gán bằng chứng không đổi: đỏ do mục thu gọn, nay mục tự mở.
- **Tự quyết (chờ duyệt):** tỉ lệ 40 / 60 thay cho chia đôi ở Ghim cạnh (đề nghị sửa đặc tả §6.11 "chia đôi" thành "Task chung hẹp hơn Task"); mục Liên kết vẫn thu gọn sẵn khi bài chưa có Task chung.
- **Sửa kiểm đơn vị:** `sharedRun.test.ts` thiếu `form` / `preset` của quiz (commit 5eebb82).

## Đợt 0.10.13: mốc 10 đợt kế hoạch 8, 9, 10: ô nhập nội dung và gợi ý mẫu; Task chung và ký hiệu; liên kết Task ↔ Task chung (phiên 35, 21/11/2026; lệnh "Code đợt 8,9,10"; ĐÃ CODE, CHƯA CHẠY TEST; `tsc -b`, `eslint`, `prettier`, `vite build` sạch)
Theo `DE-XUAT-KE-HOACH-MOC-10.md` mục 4.1–4.3, 8, 10 (đợt 8, 9, 10). Không đổi schema (`formatVersion` 10): mọi khóa dùng đã khai ở bản 10 (`task.shared`, `task.mark`, `task.links`, `question.highlightTarget`).
- **Đợt 8, ô "Tạo Task từ nội dung" (`src/core/contentDetect.ts`, `src/app/ContentTaskDialog.tsx`):** nút "+ Task từ nội dung…" ở Panel bài học, mục Task. Dán / gõ nội dung thô → luật cố định chạy trên máy nhận dạng 20 dấu vân tay (A/B/C/D kể cả đáp án cùng dòng và bảng đáp án "1A 2B", T/F/NG đầu hoặc cuối dòng, `___` và `[đáp án]`, khung từ, `(a / b)`, hai cột `a = b` / `a - b`, đoạn A, B… + tiêu đề i, ii…, "Nhóm: a, b", "= đáp án", câu sai → câu đúng, một câu / các câu đánh số / từ đơn, Write…, gạch đầu dòng + Talk; có "Listen" thì sang dạng nghe). Gợi ý 1–3 dạng theo điểm, mỗi dạng có ảnh thu nhỏ, lý do, thẻ (kỹ năng, dạng bài, hành trình của dạng + cấp ước lượng `guessLevel`). Chọn một dạng → hộp "Điền nội dung" đã điền sẵn giá trị ô thay (ô không khớp để trống; giữ Tiêu đề, Đề, ô ảnh / âm), thẻ là ô tích "Thẻ gợi ý"; Xong mới chèn (một bước hoàn tác). Bộ nhận dạng chỉ sinh giá trị ô thay (T15).
- **Đợt 9, Task chung (`src/core/sharedTask.ts`, `src/lecture/SharedView.tsx`, `runtime.ts`, `Player.tsx`, Panel `PanelShared.tsx`):** Panel Task có mục "Task chung" (công tắc, chế độ Khung nổi / Ghim cạnh / Thay khung, vai trò 7 loại; tối đa 4 Task chung mỗi bài học). Khi dạy: nút của Task chung ở menu phải, một chạm mở / đóng; Task đang hiện vẫn là Task hiện hành (không `leaveTask`, không đặt lại). Khung nổi đè lên Task (nền tối, đổi Task thì đóng); Ghim cạnh: Task chung nửa trái, Task co sang nửa phải, giữ khi đổi Task, âm của Task chung không dừng (`Host.stopAudioUnless`); Thay khung phủ khung như Lesson plan, bài làm giữ nguyên. Khung dọc: Ghim cạnh thành Khung nổi. Thanh Task chung: đổi nhanh chế độ, A− / A+ (0,7–2 lần, giữ khi đổi Task), nút nhảy đoạn A, B, C…, Nghe, Tô từ khóa, đóng. ✕ của bài học và Esc đóng Task chung (trừ Ghim cạnh) trước khi đóng bài học.
- **Đợt 9, ký hiệu (`taskMarks`, `LessonView.LessonShell`, Panel mục "Ký hiệu"):** Số tự đánh / Số tay (đặt lại bộ đếm) / Icon (8 icon SVG nét: Warm up, Predict, Đọc, Present, Apply, Extend, Wrap up, Recap; nhãn khi rê chuột). Số tự đánh chỉ đếm Task mang số. Task chung không đặt ký hiệu là icon sách. Danh sách Task ở Panel bài học hiện cùng ký hiệu.
- **Đợt 10, liên kết (`links`, `textMarks.ts`):** Task thường có mục "Liên kết Task chung": trỏ theo vai trò (`@role`); vai trò chưa có trong bài thì báo và có nút "Tạo Task chung trống"; nút "Gán bằng chứng…" sang Panel của Task chung. Task chung có mục "Từ khóa" (`@keywords`) và "Gán bằng chứng": chọn câu hỏi (của mọi Task thường trong bài), bấm từng câu hoặc "Cả đoạn" (Not Given), hoặc bôi chọn trên màn thao tác rồi "Gán phần đang bôi chọn". Khi dạy: lệnh "Xem bằng chứng" ở menu Task (Task có bằng chứng) và "Hiện đáp án" mở Task chung theo chế độ đang chọn, tô câu (CSS Highlight) và khung cả đoạn; đổi Task thì bỏ tô. "Tô từ khóa"; "Nghe": có Audio kèm Script thì tô câu đang đọc theo thời gian Script và tự cuộn, bấm đúp câu nghe từ câu đó; chưa có Script thì giọng máy đọc từng câu. Câu Ghép có công tắc "Tô đoạn đích trong Task chung khi chọn" (`highlightTarget: "auto"`): đặt thẻ vào đoạn A, B… thì đoạn đó được tô.
- **§12.2 rà 4 ý:** (1) bấm phần trên màn → Panel đúng mục, (2) card một lần bấm, (4) liên kết theo id, (5) nút điều hướng bấm được khi soạn: đã có từ mốc 6–9. (3) Panel → màn thao tác: thêm viền sáng (`panelHint.ts`, `.ov-hint`) khi rê / đặt con trỏ vào dòng đối tượng ở Panel Task và câu bằng chứng ở Panel Task chung.
- **Kiểm (đã viết, CHƯA CHẠY):** `src/core/contentDetect.test.ts` (20 dấu vân tay, đầu ra đọc được bằng `textToQuestions`, cấp); `src/core/sharedTask.test.ts` (ký hiệu không lệch số, số tay, liên kết, vai trò, tách câu, nhãn đoạn, khớp Script); `src/player/sharedRun.test.ts` (mở một chạm, 3 chế độ khi đổi Task, giữ âm khi ghim, A− / A+, Xem bằng chứng, Hiện đáp án, Ghép tô đoạn đích); `e2e/m10-task-chung.spec.ts` (ô nội dung → hộp Điền → chèn, ≤ 3 bước, ký hiệu, Panel Task chung, 3 chế độ, A+, nhảy đoạn, Xem bằng chứng, Tô từ khóa, Nghe, gán bằng chứng, §12.2, vai trò chưa có). Thêm thao tác đo bước "goi-y-mau" (giới hạn 3) vào `e2e/m9-do-buoc.spec.ts` và `e2e/so-buoc-toi-da.json`.
- **Tự quyết (chờ duyệt):**
  1. Một lệnh "code" cho 3 đợt kế hoạch nên chỉ tăng một số bản: `0.10.13` (CLAUDE.md, mục Phiên bản). Đợt 11–13 của kế hoạch dời sang `0.10.14`–`0.10.16`.
  2. Ô "Tạo Task từ nội dung" đặt ở Panel bài học, ngay dưới "+ Task từ mẫu"; chỉ gợi ý 20 dạng phổ thông (dạng trình bày và mẫu hệ thống không có dấu vân tay).
  3. Thẻ gợi ý là ô tích trong hộp "Điền nội dung". Task không có chỗ lưu thẻ trong course nên thẻ nhớ trong phiên soạn và đi theo khi "Lưu vào Mẫu của tôi" (tải lại trang thì mất).
  4. Chỗ trống không rõ đáp án ghi `[___]` để người soạn thay; ô nội dung không khớp để trống, giữ Tiêu đề, Đề của mẫu và ô ảnh / âm.
  5. Task chung mới: Ghim cạnh trên khung ngang, Khung nổi trên khung dọc; vai trò là vai trò đầu tiên chưa dùng trong bài. "Màn hẹp" (T12) = khung có rộng < 1,2 × cao.
  6. Ghim cạnh: Task chung bên trái, Task bên phải, chia đôi Block gốc (chỉ là bản vẽ khi dạy, không đổi dữ liệu). Khung nổi thu vào 6 % mỗi cạnh; bấm nền tối đóng.
  7. Task chung không bao giờ là "Task 1" khi mở bài học; Alt ↑ / ↓ bỏ qua Task chung; trigger mở Task có đích là Task chung thì mở Task chung theo chế độ.
  8. Task chung không đặt ký hiệu mang icon sách và nhãn vai trò; số tay đặt lại bộ đếm cho các Task sau.
  9. Nhãn của icon hiện khi rê chuột và cho trình đọc màn hình; chưa vẽ chữ dưới nút vì cột menu hẹp.
  10. A− / A+ đổi cỡ Text của Task chung bằng `zoom` CSS (0,7–2, bước 0,1). Nhảy đoạn nhận nhãn A–H đầu dòng ("A.", "A)", "A Giant…", "Paragraph A").
  11. Liên kết dùng `links` sẵn có, không đổi schema: mục `@role`, `@keywords`; đích `<id>` (cả đoạn) / `<id>#<n>` (câu thứ n). Câu đếm bằng cùng một hàm ở Panel và khi dạy (hết câu ở . ? ! hoặc xuống dòng).
  12. Gán bằng chứng ở Panel của Task chung (danh sách câu bấm được, "Cả đoạn", "Gán phần đang bôi chọn"), không thêm chế độ bấm trên màn thao tác.
  13. "Hiện đáp án" cũng mở Task chung và tô bằng chứng; đổi Task thì bỏ tô; bằng chứng tô tất cả câu của Task (chưa có gợi ý từng câu).
  14. Nghe từng câu: dòng Script khớp câu trong bài khi trùng ≥ 60 % số từ. Không có Script thì giọng máy đọc lần lượt các câu (tạm, như kế hoạch).
  15. Tô dùng CSS Custom Highlight API, màu `accent` (bằng chứng, từ khóa) và `secondary` (câu đang đọc) của theme; trình duyệt không có API thì chỉ còn khung đoạn.
  16. "Tô đoạn đích" của câu Ghép (`highlightTarget = "auto"`): app tự nhận vế nào là nhãn đoạn (A–H).
  17. §12.2 ý 3 mới phủ dòng đối tượng ở Panel Task và câu bằng chứng; ô khác của Panel chưa viền sáng.
- **Đề nghị sửa đặc tả (ĐÃ DUYỆT và ĐÃ ÁP `SPEC.md` bản 2.5, phiên 37; 17 tự quyết ở trên được duyệt cùng):** §6.3 / §6.8 (Task chung: `shared`, 3 chế độ, vai trò, tối đa 4; ký hiệu `mark` số / icon và bộ 8 icon); §6.10 (menu Task thêm lệnh "Xem bằng chứng"; bản 1.9 ghi menu chỉ có Focus, Làm lại, Hiện đáp án, lệnh khác vào "…" chưa có); §6.11 (menu phải: "chỉ số, không icon" đổi thành số hoặc icon; Task 1 bỏ qua Task chung; ✕ / Esc đóng Task chung trước); §11.4 / §11.6 (ô "Tạo Task từ nội dung", thẻ gợi ý); §12.2 (phạm vi ý 3); §12.4 (Nghe từng câu của Task chung dùng Script). Khi đổi schema lần sau: đề nghị khóa riêng cho vai trò trỏ tới và từ khóa thay cho mục `@role` / `@keywords` trong `links`.
- Dòng lịch sử: 0.10.13 · phiên 35 · mốc 10 đợt 8–10 · ô Tạo Task từ nội dung, Task chung (3 chế độ, A− / A+, nhảy đoạn), ký hiệu số / icon, liên kết (vai trò, bằng chứng, từ khóa, Nghe, Ghép tô đoạn), §12.2 ý 3 · chưa chạy test.

## Đồng bộ phiên bản mốc 10 với code (phiên 34, 21/11/2026)
Đối chiếu kế hoạch `DE-XUAT-KE-HOACH-MOC-10.md` §10 với các đợt đã code (`0.10.1`–`0.10.12`). Kế hoạch gốc đánh số đợt 1–13; code đi theo thứ tự khác và có hai đợt ngoài kế hoạch: `0.10.2`, `0.10.3` (tay chia vùng và tay kéo Block) và `0.10.11`, `0.10.12` (gom mẫu, trình bày thông tin, sửa lỗi kiểm tay). Đã ghi bảng đối chiếu vào §10 và đổi số bản của đợt 8–13 chưa code sang `0.10.13`–`0.10.18`; nội dung các đợt đó không đổi. Không đổi mã, không đổi `package.json` (`0.10.12`), không đổi schema.
- Dòng lịch sử: đồng bộ số bản mốc 10 với code · phiên 34 · tài liệu.

## Đợt 0.10.12: mốc 10 đợt 9, sửa lỗi và làm mọi việc còn lại của kế hoạch kiểm tay mốc 10 (phiên 33, 20–21/11/2026; lệnh "code để xử lý tất cả các vấn đề chưa thực hiện"; ĐÃ CHẠY TEST: đơn vị 619/619; trình duyệt 557/557 (toàn bộ); `tsc -b`, `eslint`, `prettier` sạch)
Theo tự đánh giá cuối phiên 32 (mục 2–4) và kế hoạch kiểm tay mốc 10 (doc `DgSL6AHKAnaYEbFdwkznGq`, mục 2, 3, 6). Vẫn `formatVersion` 10 (chỉ thêm khóa tùy chọn, như các đợt khác của mốc 10).
- **D7-32 (`FreeQuizLayer.tsx`):** đáp án xáo nhảy sai chỗ sau khi chọn. Nguyên nhân: đối tượng khi dạy có chuyển tiếp `translate` 90 ms (`lecture.css`), lúc đo lại app gỡ độ dời nhưng phần chuyển tiếp còn chạy nên đo trúng chỗ đã dời, độ dời bị cộng hai lần. Sửa: tắt chuyển tiếp trong lúc đo và lúc áp độ dời.
- **D6-03 (`taskBlocks.imgSizeNow`, `PanelLesson.tsx`):** Panel "Cỡ ảnh" đọc cỡ thật (tỉ lệ hai màn, hoặc chiều cao ảnh ở bố cục một màn); kéo tay không khớp mức nào thì không đánh dấu mức nào và hiện lời nhắc (Ctrl Z lấy lại cỡ đã kéo).
- **D7-10 (`commands.addObjects`, `taskBlocks.blockInsertHost`, `addExtraBlocks`):** đang chọn một đối tượng trong luồng của Task thì đối tượng mới chèn ngay sau nó, cùng màn; không chọn gì thì vào màn có khối Thêm / câu hỏi (không vào cuối Block gốc). Đối tượng gốc mới trong màn của Task có khối thành khối vai trò "Thêm" (đổi bố cục vẫn giữ chỗ); card / khối mới cao cố định, không ép Quiz Card.
- **D7-14 (`quiz.css`):** Ghép cặp hai cột: thẻ kéo, ô thả, chữ cùng chiều cao hàng (2,8em), thẳng hàng, chữ căn giữa dọc.
- **D5-06, D7-15 (`QuizView.Field`, `quiz.css`):** ô gõ rộng bằng nhau lúc đầu (8 ký tự, không lộ độ dài đáp án), giãn theo chữ gõ; cao vừa một dòng (1,5em); khoảng cách dòng câu Điền 2,2 → 1,9.
- **D5-05 (`PanelCard.tsx`):** Đúng / Sai 2 ô và 3 ô cùng dạng: mỗi dòng [chữ câu][ô chọn nhãn]; "Nhãn ô 1–2" (hoặc 1–3) ngay dưới Số ô (2 ô sửa `text.t` / `text.f`); bỏ chữ "(Not Given)" ở nút 3 ô; bỏ hàng Đúng / Sai trùng ở mục Nút Submit; dòng mới mặc định Nhãn ô 1.
- **D4-03, D4-08 (`assetLibState.ts` mới, `panelKit.AssetName`, `FileButton`, `AssetLibrary.tsx`, `TopBar.tsx`):** tên tệp ở Panel (ảnh, media, nền layer, card, ảnh Hình) bấm được: mở Thư viện tài nguyên tại tệp đó, viền nổi, mở sẵn "Nơi dùng". Mọi nút tải ảnh / âm / video có thêm "Chọn từ thư viện…": thư viện mở ở chế độ chọn (lọc đúng loại, nút Chọn); tệp chọn đi qua đường tải lên sẵn có, trùng nội dung nên dùng lại đúng tài nguyên, không thêm bản mới.
- **Hiện dần khi bấm (`CardView.Diagram`, `model.DiagramData.step`, Panel "Hiện dần khi bấm"):** card Sơ đồ có công tắc; khi dạy nhánh / bước ẩn (giữ chỗ), bấm card hiện thêm một, góc dưới ghi số đã hiện; Flow hiện sẵn bước 1. Sơ đồ tư duy bật sẵn. Dòng thời gian và Các bước dựng lại bằng card Flow có sẵn (ô = thời điểm / từ nối, chữ = câu), bật sẵn; ô thay `card.diagram.nodes.N.stage|text` (`templateSlots.ts`).
- **Bảng từ vựng (`infoForms.ts`):** mỗi từ là một Flashcard "Chữ – Hình" có sẵn: mặt trước ảnh + từ (máy đọc từ), bấm lật ra phiên âm · nghĩa (nghĩa ẩn / hiện được).
- **Thư viện tài nguyên (`AssetLibrary.tsx`, `commands.ts`, `assetUsage.ts`, `assetHash.ts`):** tab Không dùng (chọn từng tệp hoặc đưa hết vào thùng rác) và Thùng rác (khôi phục, xóa hẳn có hỏi, ghi số ngày còn lại); xóa = đưa vào thùng rác 30 ngày, quá hạn thì tự xóa hẳn khi mở thư viện; tệp trong thùng rác không được dùng lại khi tải lên trùng. Sắp theo Tên / Ngày tải lên; xem Lưới / Hàng (nhớ theo máy). Đổi tệp: thay bằng tệp cùng loại, giữ id nên mọi chỗ dùng đổi theo, hỏi nêu số chỗ dùng. Tài nguyên mới ghi ngày tải lên `added`.
- **Trang câu hỏi (`quiz.quizPages`, `QuizView`, Panel Quiz Card mục "Trang câu hỏi"):** Một câu một trang / Cùng một trang / Tự ngắt khi đầy (đo khi vẽ, bớt câu tới khi vừa khung) / Ngắt tay (công tắc "Câu N bắt đầu trang mới"). Áp cho mọi kiểu câu. Submit chấm các câu của trang (`{ t: 'submit', ids }`), nút Tiếp sang trang sau. Vắng mặt = theo mẫu (mẫu "Nhiều câu cùng lúc" = Cùng một trang).
- **Bỏ Đồng hồ Task:** gỡ mục Đồng hồ ở Panel Task, nút đồng hồ ở menu Task khi dạy, đồng hồ của dạng 19. Dữ liệu `task.timer` của course cũ giữ nguyên (mở được, không chạy). `TaskTimer.tsx`, `timerLogic.ts` giữ lại cho công cụ Trình chiếu sau này.
- **Schema (`course.schema.json`, khóa tùy chọn):** `asset.added`, `asset.trashed`; `diagram.dir`, `diagram.step`; `quizCard.pages`; `question.pageBreak`.
- **Sửa sau lần chạy đầu (6 ca đỏ → 0):** khóa schema `docs/schema/khoa-schema.json` cập nhật băm (chỉ thêm khóa tùy chọn); nút "Chọn từ thư viện…" ban đầu có nhãn chứa nhãn nút tải lên nên làm lệch bài kiểm cũ (`kiem-tay-5`), đổi nhãn thành "Chọn ảnh / âm / video từ thư viện"; `m7-card-cap` thêm mục "Trang câu hỏi" vào thứ tự mục; ba bài kiểm mới sai cách chọn (D7-10 dùng thanh công cụ Text, D5-05 mở cấp câu bằng `cardPart`, D4-08 dùng Hình còn trống vì Hình đã có ảnh không hiện nút tải lên).
- **Kiểm (đã chạy, xanh):** `src/core/suaLoi12.test.ts` (cỡ ảnh thật, màn nhận đối tượng mới, khối Thêm, chia trang, Submit theo trang, thùng rác tài nguyên); `src/app/infoForms.test.ts` (Các bước / Dòng thời gian là Flow hiện dần, Bảng từ vựng là Flashcard); `e2e/m10-sua-loi.spec.ts` (D7-32, D7-10, D6-03, D7-14, D5-06 / D7-15, D5-05, Trang câu hỏi, hiện dần, D4-03, D4-08, sắp / xem hàng / Không dùng / Thùng rác / tự xóa quá hạn / Đổi tệp). Sửa kiểm cũ: `m10-tai-nguyen` (xóa = vào thùng rác), `m10-cham` (đồng hồ: không còn ở Panel, không chạy), `taskForms.test` (dạng 19 không còn đồng hồ).
- **Đã tự xem (không phải bộ kiểm):** D7-32 trước / sau (FreeQuiz Chọn một); dạng 5, 6 khi dạy; Bảng từ vựng, Dòng thời gian, Các bước khi dạy (bấm hiện tiếp).
- **Tự quyết (chờ duyệt):**
  1. D7-10: hiểu "hít vào khối" là chèn ngay sau đối tượng đang chọn trong cùng màn; không chọn gì thì vào màn câu hỏi, thành khối "Thêm".
  2. D6-03: không tự đổi mức khi kéo tay; Panel bỏ đánh dấu và nhắc. Bấm mức thì đặt lại mức đó (cỡ kéo tay mất, Ctrl Z lấy lại).
  3. Dòng thời gian, Các bước đổi từ khối sang card Flow (đúng kế hoạch ban đầu) để hiện dần được; mất ảnh minh họa từng bước dựng sẵn (thêm ảnh ở Panel card, mục từng ô) và máy đọc từng câu.
  4. Bảng từ vựng thành lưới Flashcard: nghĩa ẩn tới khi bấm lật; không còn xem cùng lúc từ và nghĩa.
  5. Hiện dần là tùy chọn của card Sơ đồ, không dùng trigger (trigger của slide không đi theo mẫu Task).
  6. Thùng rác tài nguyên: tự xóa hẳn khi mở Thư viện tài nguyên (không chạy nền); xóa hẳn hoàn tác được bằng Ctrl Z trong phiên.
  7. "Chọn từ thư viện" dùng lại đường tải lên (tệp tạo lại từ tài nguyên, trùng nội dung nên trỏ đúng tài nguyên cũ).
  8. Trang câu hỏi "Tự ngắt khi đầy" đo khi dạy (số câu mỗi trang như nhau); khi soạn vẫn hiện câu đang chọn.
  9. Bỏ Đồng hồ theo đề xuất của chủ sản phẩm (phương án "ẩn khỏi Panel, bỏ khỏi dạng 19"); course cũ có đồng hồ không còn chạy đồng hồ.
- **Đề nghị sửa đặc tả (ĐÃ DUYỆT và ĐÃ ÁP `SPEC.md` bản 2.5, phiên 37; 9 tự quyết ở trên được duyệt cùng):** §11.6 (Thư viện tài nguyên: thùng rác 30 ngày, mục Không dùng, sắp Tên / Ngày, Lưới / Hàng, Đổi tệp, mở từ Panel, Chọn từ thư viện); §5 (Quiz Card: Trang câu hỏi; Đúng / Sai nhãn ô 2 / 3 ô); §4 (card Sơ đồ: Hiện dần khi bấm); §6 (Task: bỏ Đồng hồ; đối tượng mới chèn sau đối tượng đang chọn, thành khối Thêm); danh mục dạng trình bày (Dòng thời gian, Các bước dùng Flow; Bảng từ vựng dùng Flashcard).
- Dòng lịch sử: 0.10.12 · phiên 33 · mốc 10 đợt 9 · sửa D7-32, D6-03, D7-10, D7-14, D5-06, D7-15, D5-05; D4-03, D4-08; hiện dần khi bấm; thùng rác / lọc / Đổi tệp tài nguyên; Trang câu hỏi; bỏ Đồng hồ · đã chạy test (619/619; 557/557).

## Đợt 0.10.11: mốc 10 đợt 8, gom mẫu trùng và 12 dạng trình bày thông tin (phiên 32, 20/11/2026; lệnh "code tất cả các đợt" sau khi chốt phương án A và làm cả 12 mẫu thông tin; ĐÃ CHẠY TEST: đơn vị 611/611; trình duyệt 546/546 (toàn bộ); `tsc -b`, `eslint`, `prettier` sạch)
Theo kế hoạch kiểm tay mốc 10, mục "Đề xuất: gom mẫu trùng và thêm mẫu trình bày thông tin", bảng A (gom 86 → 57), bảng B (12 mẫu) và mục D (3 đợt). Vẫn `formatVersion` 10.
- **Đợt 1 – gom mẫu (`src/app/libraryItems.ts`, `TemplateLibrary.tsx`, `toolbar.css`):** `HIDDEN_ITEMS` (khóa → lời chỉ tới mẫu đại diện) ẩn khỏi Thư viện 29 mẫu có sẵn: 7 Task cũ (Reading, Listening, True / False, Điền chỗ trống, Nối cặp, Quiz tính điểm, Ảnh + câu hỏi), 14 Quiz Card (thành kiểu của 4 mẫu đại diện), 8 Content Card (Ảnh trái / phủ chữ → Ảnh trên; Đầu cột trơn / Có ảnh đầu cột → Hai cột; 4 kiểu Flashcard → Chữ hai mặt). Ô tìm: `shownWhenHidden` chỉ hiện mẫu ẩn khi gõ đúng tên; hiện dòng "tl-moved" chỉ tới mẫu đại diện. `builtinTemplate`, định nghĩa mẫu, course cũ: không đổi.
- **Đợt 2–3 – 12 dạng trình bày (`src/app/infoForms.ts`, mới):** khóa `info:<id>`, nhóm "Dạng trình bày" đặt trên "Dạng phổ thông" (`taskOps.ts`, `libraryItems.ts`). Hộp "Điền nội dung" có ô theo dòng (lượt lời, từ, công thức, mốc, bước, từ khó, hàng, âm); `buildInfo` dựng cây theo nội dung. Dựng từ đối tượng có sẵn (Text có âm giọng máy, Hình, Audio, Block lồng, Content Card Sơ đồ / So sánh, Icon Note). `FormBuilder.inner` (`taskForms.ts`): đối tượng con trong một Block. Vai trò khối mới `content` ("Nội dung", `taskBlocks.ts`) vào các bố cục. `slotFill.fileAsset`: tệp ô ảnh / âm thành tài nguyên, dùng lại nếu trùng.
- **Kiểm (đã chạy, xanh):** `src/app/infoForms.test.ts` (12 dạng dựng, khối, mọi bố cục, course qua `validateCourse`, nội dung theo dòng, thoát HTML, từ nối, chú giải, âm tô màu, từ nối không dính từ khác); `e2e/m10-dang-trinh-bay.spec.ts` (nhóm và 12 ảnh thu nhỏ; mỗi dạng chèn + Xong + hoàn tác; Hội thoại xen trái / phải; gom mẫu). Cập nhật số mẫu: `m10-thu-vien` (86 → 69, thêm `info:`; chèn "Ảnh trên" → "Vocab"; mẫu Task "Reading" → "Điền / Nghe" bằng `form:tf-ng`), `m6-quiz` (đếm theo tab), `m6-card` (5 → 3; "Card ảnh" chèn `media-video`).
- **Sửa sau khi chạy lần đầu (2 ca):** `m10-dang-trinh-bay` tìm "Ô màu 2 × 2" bằng ký tự × đúng (bài kiểm gõ "2 x 2"); `m10-thu-vien` tìm "animals" nay cũng ra Sơ đồ tư duy vì nội dung mẫu có chữ Animals (kỳ vọng bài kiểm đã sửa). Bộ đầy đủ không có ca đỏ; cảnh báo WebSocket của máy chủ dev là nhiễu, không phải lỗi kiểm.
- **Đã tự xem (không phải bộ kiểm):** chụp 12 mẫu ở chế độ dạy, lần đầu tràn chữ (Lưu ý, Hồ sơ, Bài mẫu, Các bước), đã chỉnh cỡ chữ, cỡ ảnh (ảnh co theo chỗ còn lại), padding, khoảng cách; Mind map và So sánh đặt `scale` 2.4 của card.
- **Tự quyết (chờ duyệt):**
  1. Hiện dần: không có kiểu "bấm mới hiện". Dòng thời gian, Các bước, Hội thoại dùng hiệu ứng vào (`fx.enter` up, trễ theo thứ tự) khi mở Task; Sơ đồ tư duy vào cùng lúc. Lý do: cơ chế trigger cần thêm đối tượng / hành vi mới, nằm ngoài phạm vi đợt.
  2. Bong bóng Hội thoại là Block bo góc với viền, không có đuôi. Lý do: app không có đối tượng bong bóng (đã kiểm mã); thêm loại mới bị cấm (C11).
  3. Bảng từ vựng: nghĩa và phiên âm luôn hiện, không có nút ẩn / hiện. Lý do: đơn giản; ẩn / hiện là việc của đợt sau.
  4. Các bước dựng từ khối và Text, không dùng card Flow. Lý do: card Flow không tô nổi từ nối và không có ảnh từng bước; từ nối First / Then / Next / Finally tự thêm nếu dòng chưa có.
  5. Bài đọc có chú giải: từ khó viết `[từ = nghĩa]`, gạch chân, nghĩa vào Icon Note popup (một Icon chung). Lý do: một nút thay vì một nút mỗi từ.
  6. Gom mẫu ẩn cả 7 mẫu Task cũ trong Thư viện nhưng vẫn hiện ở menu "+ Task" ("Mẫu hệ thống"). Lý do: menu "+ Task" đang được e2e đếm và chọn theo tên; đổi là việc riêng.
  7. Mẫu Reading cũ ẩn và chỉ tới dạng phổ thông 3–6 (có khối Bài đọc sẵn); mẫu e2e "Reading" chuyển sang `form:tf-ng`.
  8. Ô tìm gõ đúng tên mẫu ẩn thì hiện lại kèm lời chỉ tới mẫu đại diện (không hiện trong nhóm khác).
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):** §11.4: thư viện ẩn mẫu chỉ khác cách hiện (định nghĩa giữ, chọn lại kiểu ở Panel); §6.6: nhóm "Dạng trình bày" (12 dạng) ở "+ Task"; vai trò khối "Nội dung".

## Đợt 0.10.10: mốc 10 đợt 7, 20 dạng Task phổ thông và 8 mẫu mới (phiên 31, 19/11/2026; lệnh "code đợt 7, nội dung trình bày rõ ràng, ngay ngắn, đẹp, hài hòa màu sắc, bố cục, font chữ"; ĐÃ CHẠY TEST: đơn vị 590/590, máy chủ 15/15, trình duyệt 542/542; `tsc -b`, `eslint`, `prettier` sạch)
Theo `DE-XUAT-KE-HOACH-MOC-10.md` mục 5, 6, 7, 10 (đợt 7), C6, C9, C11, Q1, Q5. Vẫn `formatVersion` 10 (chưa phát hành): thêm giá trị `line` vào `question.unit` (tiền lệ 0.10.5), `khoa-schema.json` cập nhật băm.
- **20 dạng (`src/app/taskForms.ts`, mới):** mỗi dạng là preset dựng từ đối tượng có sẵn (Text, Hình, Audio, Quiz Card, FreeQuiz, Icon Note), có khối (đổi bố cục), ô thay, thẻ cố định (kỹ năng, dạng bài, hành trình) và dấu vân tay (`shape`, `marks`, `text`; đợt 8 dùng). Dạng: 1 Trắc nghiệm một đáp án, 2 Chọn nhiều, 3 Đúng / Sai / NG (bài đọc + 3 ô), 4 Trả lời ngắn (biến thể), 5 Nối tiêu đề với đoạn, 6 Hoàn thành ghi chú, 7 Điền gõ tay, 8 Điền từ trong khung, 9 Khoanh từ đúng (ô chọn), 10 Nối cặp, 11 Phân loại, 12 Tìm và sửa lỗi, 13 Viết lại câu, 14 Sắp từ thành câu, 15 Sắp câu thành đoạn, 16 Sắp chữ cái thành từ, 17 Nghe và chọn hình, 18 Chính tả (không bỏ qua dấu câu), 19 Nói theo gợi ý (đồng hồ 60 giây), 20 Viết đoạn (bài mẫu trong Icon Note). Nội dung mẫu tiếng Anh theo sách phổ thông.
- **Trình bày chung (yêu cầu của lệnh):** mọi dạng cùng một khuôn: tiêu đề đậm cỡ L màu chính của theme; đề (lời dặn) nghiêng màu phụ; bài đọc / khung từ / gợi ý trên nền card bo góc; câu hỏi cỡ mặc định; nút Submit FreeQuiz canh phải. Mọi màu, cỡ là token theme (không mã cứng). Sắp theo dòng: thẻ xếp dọc, canh trái.
- **Ô thay "Các câu hỏi" (`src/core/questionText.ts`, mới):** cả danh sách câu của Quiz Card bằng một ô chữ, số câu tùy ý; mỗi câu một khối cách dòng trống: Chọn (`*` = đúng, nhãn A. / b) tự bỏ), Đúng / Sai (`T:`, `F:`, `NG:`), Viết (`= đáp án`), Điền (`[ ]`), Ghép (`trái = phải`), Phân loại (`Nhóm: a, b`). Ghi lại giữ id câu / đáp án theo thứ tự (ảnh, âm, giải thích còn). `templateSlots.ts`: trường `quiz.questions` (kiểu `answers`), `config.src` (âm của nút Audio), `config.note.body` (nội dung Icon Note); không đề xuất `quiz.questions` khi lưu Mẫu của tôi.
- **Bố cục:** vai trò khối thêm `audio` (Âm thanh), `passage` (Bài đọc); bố cục mới "Bài đọc trái" (2 màn 50/50) chỉ hiện ở Task có khối Bài đọc (`layoutsFor`, Panel và quick menu). Mọi dạng có khối ảnh toàn bài (ẩn ở bố cục không ảnh, đổi sang Ảnh trái / trên / phải là hiện).
- **FreeQuiz sắp theo dòng:** `unit: 'line'` (Panel "Sắp": Đối tượng / Từ / Ký tự / Dòng), mỗi đoạn / dòng của Text là một thẻ (`linesOfObj`).
- **Chèn:** lưới "+ Task" và "Áp mẫu" có nhóm "Dạng phổ thông" (20 ảnh thu nhỏ, nhãn "n. Tên"); chọn dạng thì hộp "Điền nội dung" (Tiêu đề, Đề, Bài đọc, Các câu hỏi, Ảnh / Tệp âm…), Xong / Bỏ qua; một bước hoàn tác; ô thay lưu ở Block gốc (Panel "Nội dung mẫu"). Khóa `form:<id>` (`taskOps.ts`).
- **8 mẫu mới (`src/app/builtinTemplates.ts`, mới):** Slide: Bìa bài học, Mục tiêu bài học, Tổng kết bài (chèn thành slide mới ngay sau slide đang mở). Đối tượng có khối nổi (Hình chế độ Block + con tự do): Ảnh có nhãn nổi, Ảnh có khung chữ nổi, Ảnh có số đánh dấu. FreeQuiz: Chọn một, Sắp xếp (trong Block, Submit chung). Đều có ô thay, kéo thả được (đối tượng). `commands.ts`: `insertTemplateObjects`, `insertBuiltObjects`.
- **Thư viện mẫu:** 86 mẫu có sẵn (57 cũ + Ảnh + câu hỏi + 20 dạng + 8 mẫu mới); loại Slide, Đối tượng có mẫu; ảnh thu nhỏ slide vẽ cả khung. Thẻ đầy đủ cho mẫu cũ: hành trình Practice (Quiz Card, Task), Present (Content Card), Wrap up (Quiz tính điểm), kỹ năng Nghe (Nghe và chọn).
- **Sửa kèm:** `cloneObjects` trỏ lại tham chiếu của FreeQuiz sang bản sao (trước đây mẫu / bản sao có FreeQuiz mất đáp án).
- **Kiểm (đã chạy, xanh):** `src/core/questionText.test.ts` (7 ca), `src/app/taskForms.test.ts` (24 ca: mỗi dạng dựng, khối, mọi bố cục, ô thay đọc / ghi, chấm đáp án mẫu đúng và trả lời rỗng sai; điền nội dung mới; ô chọn / sửa lỗi; chính tả; sắp theo dòng; đồng hồ); `e2e/m10-dang-pho-thong.spec.ts` (7 ca: lưới 20 dạng có ảnh; mỗi dạng chèn + hộp điền + Xong + một bước hoàn tác; dạng 1 điền chữ rồi chấm khi dạy; dạng 3 Bài đọc trái, dạng 9 ô chọn khi dạy; dạng 15, 14 bấm thẻ đạt; 8 mẫu mới). `m9-do-buoc.spec.ts` thêm "mau-task" (giới hạn 3 bước trong `so-buoc-toi-da.json`); `m10-thu-vien.spec.ts`: 58 → 86 mẫu, loại rỗng là Bài học.
- **Kết quả "chạy test" (phiên 31, 19/11/2026):** đơn vị 590/590, máy chủ 15/15, trình duyệt 542/542 (lần đầu 3 ca đỏ, đã sửa rồi chạy lại cả bộ). Lỗi tìm được: (a) **lỗi thật:** Text của app chỉ hiểu thẻ chữ (`<b>`, `<i>`…) và xuống dòng bằng `\n`; bài đọc, gợi ý, danh sách mục tiêu viết bằng `<p>` hiện nguyên thẻ trên màn hình. Đã đổi sang chữ thường xuống dòng bằng `\n` (`taskForms.ts`, `builtinTemplates.ts`); (b) dạng 15 cao 590 đơn vị làm nút Submit tràn khỏi thẻ Task, nay cao `100 + 80 × số dòng`; (c) chuỗi đọc cho trình đọc màn hình của thẻ theo dòng bị hai dấu chấm, nay nối bằng dấu cách; (d) hai ca test giả định ô "Đề" đứng thứ hai (dạng 16, 19 hỏi ảnh trước), `.tpl-name` thay cho cả ô lưới, tên "Đề" cần `exact`. Còn nợ: kiểm tay (chèn vài dạng, điền "Các câu hỏi", xem trên máy chiếu).
- **Tự quyết (chờ duyệt):**
  1. Không đọc được tài liệu danh mục Q1 (doc không chia sẻ với phiên này): 8 mẫu mới, nội dung mẫu và thẻ do Claude chọn như trên. Lý do: Q1 chỉ nêu số lượng và loại.
  2. Ô "Các câu hỏi" là một ô chữ cho cả danh sách câu (số câu tùy nội dung), thay cho mỗi câu một ô. Lý do: dạng phổ thông cần số câu theo sách; đợt 8 và mốc 15 chỉ cần sinh ra chữ này (T15).
  3. Dạng 6 (ghi chú / bảng) dựng bằng Quiz Card Điền nhiều dòng, không dùng Block lưới + FreeQuiz như bảng mục 6. Dạng 9, 12 dùng Quiz Card Điền kiểu chọn / sửa (đã có ở 0.10.8), không dùng FreeQuiz. Lý do: đơn giản, cùng cách chấm, ô thay dùng chung.
  4. Dạng 15 dùng FreeQuiz sắp theo dòng (`unit: 'line'`, giá trị mới của bản 10) thay cho sắp từng Text. Lý do: một Text, một ô thay, số câu tùy ý.
  5. Dạng 14, 16 có số câu / từ cố định (2) theo mẫu, mỗi câu một ô thay; thêm câu thì nhân đôi Text và thêm câu ở Panel FreeQuiz.
  6. Tiêu đề Task mang kiểu đậm cỡ L màu chính; mọi dạng có Hình (ẩn ở bố cục không ảnh) để đổi sang bố cục có ảnh không phải thêm đối tượng. Dạng 16, 19 hỏi ảnh ở hộp điền (ảnh hiện ở bố cục đầu).
  7. Bố cục "Bài đọc trái" (bài đọc một bên, câu hỏi một bên) là bố cục thứ 5, chỉ hiện khi Task có khối Bài đọc; dạng 3–6 dùng làm bố cục đầu. Lý do: hợp Reading (bản mẫu "Elephants" ghim cạnh).
  8. Nghe (17, 18): một nút Audio cho cả bài (khối Âm thanh), không dùng âm từng câu. Lý do: sách thường một bài nghe cho cả bài tập.
  9. Chính tả (18): bỏ qua hoa / thường, khoảng trắng thừa, nháy cong; không bỏ qua dấu câu.
  10. "Tô mục tiêu khi chọn" của dạng 5 để đợt Liên kết Task ↔ Task chung (kế hoạch đợt 10).
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):** §6.6: bộ 20 dạng Task phổ thông (preset có khối, ô thay, thẻ, dấu vân tay), nhóm "Dạng phổ thông" ở lưới "+ Task"; bố cục "Bài đọc trái"; §11.4: ô "Các câu hỏi" và cách viết chữ của từng kiểu câu; mẫu slide và đối tượng có sẵn; §5.3: FreeQuiz sắp theo dòng.

## Đợt 0.10.9: mốc 10 đợt 6, khối và bố cục khôi phục được (phiên 30, 19/11/2026; lệnh "code đợt 5 và 6"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 559/559, máy chủ 15/15, trình duyệt 534/534; `tsc -b`, `eslint`, `prettier` sạch)
Theo `DE-XUAT-KE-HOACH-MOC-10.md` mục 5.2, 5.3, 10 (đợt 6), C9, C10, T9, T11. Không đổi schema (`task.blocks`, `task.layout` đã khai ở đợt 1).
- **Lõi (`src/core/taskBlocks.ts`, mới):** khối = `task.blocks` (vai trò: tiêu đề, ảnh toàn bài, chú thích ảnh, đề, câu hỏi, giải thích) trỏ tới đối tượng thật. 4 bố cục: Ảnh trên (1 màn), Ảnh trái (2 màn 40/60), Ảnh phải (60/40), Không ảnh. `setTaskLayout`: rời bố cục thì chụp cách xếp (màn do bố cục dựng, cha / thứ tự / ẩn / cỡ / khung của mọi đối tượng, thứ tự trong layer) vào `byLayout[id].arr`; quay lại thì dựng đúng như cũ; bố cục chưa dùng thì dựng theo mẫu. Khối không có chỗ thì ẩn, không xóa. Nội dung nằm ở đối tượng nên sửa ở bố cục nào cũng thấy ở mọi bố cục. `setImgSize` (Nhỏ / Vừa / Lớn: bề rộng màn ảnh 30 / 40 / 50 % ở bố cục hai màn; chiều cao ảnh 220 / 340 / 460 ở bố cục một màn), lưu riêng từng bố cục. `toggleCaption`: thêm Text "Chú thích" ngay sau ảnh, lần sau chỉ ẩn / hiện. Màn do bố cục dựng ghi id ở `byLayout[id].panes`, Block người soạn tự thêm không bị coi là màn.
- **Mẫu Task "Ảnh + câu hỏi" (`taskOps.ts`):** tiêu đề, Hình, đề, Quiz Card dạng Chọn, giải thích; bố cục đầu Ảnh trái. Là Task đầu tiên có khối (20 dạng phổ thông ở đợt 7 dựng trên cùng cơ chế). Thư viện mẫu: 58 mẫu có sẵn. "Áp mẫu" thay luôn khối / bố cục theo mẫu mới.
- **Panel Task, mục "Bố cục"** (chỉ Task có khối): chọn bố cục (một bước hoàn tác), Cỡ ảnh, Chú thích ảnh, dòng "n khối đang ẩn ở bố cục này: …"; ghi chú ảnh câu hỏi / ảnh đáp án chỉnh ở Quiz Card (ảnh 3 mức dùng lại `quiz.shared`, `questions[i].media`, `optView`). Task có khối ẩn mẫu bố cục Block gốc và "Đổi bên" (Panel và quick menu); quick menu "Bố cục" liệt kê 4 bố cục.
- **Kiểm:** `src/core/taskBlocks.test.ts` (7 ca); `e2e/m10-bo-cuc.spec.ts` (4 ca: A → B → A y hệt + hoàn tác một bước; thiếu chỗ ẩn + sửa chữ + quay lại; cỡ ảnh riêng theo bố cục + chú thích; Task tự do không có ô bố cục). `m10-thu-vien.spec.ts`: 57 → 58 mẫu có sẵn. Chưa chạy.
- **Kết quả chạy test (0.10.9, cùng lượt với 0.10.8):** đơn vị 559/559, máy chủ 15/15, trình duyệt 534/534. Lỗi tìm ra và sửa: (a) `structuredClone` trên bản nháp immer (proxy) làm đổi bố cục không chạy trong app: thay bằng sao chép JSON (`taskBlocks.ts`); (b) kiểm cũ `dot-dl-4` đếm 7 mẫu hệ thống: nay 8; (c) kiểm mới: ô số là textbox, tích gợi ý biến thể bằng click (ô biến mất sau khi thêm), Đúng / Sai cần bấm Submit.
- **Tự quyết (chờ duyệt):**
  1. Bố cục lưu bằng **ảnh chụp cách xếp** của từng bố cục (không chỉ tùy chọn) để A → B → A y hệt, kể cả id các màn.
  2. 4 bố cục đầu tiên: Ảnh trên, Ảnh trái, Ảnh phải, Không ảnh; tùy chọn riêng mỗi bố cục ở đợt này chỉ có cỡ ảnh (cột, thứ tự câu, hiện từng câu do Quiz Card lo). Lý do: đủ cho tiêu chí đợt 6; dạng phổ thông ở đợt 7 thêm bố cục khi cần.
  3. Khối ẩn vẫn hiện mờ trên màn soạn như mọi đối tượng ẩn; khi dạy không hiện.
  4. Thêm mẫu Task "Ảnh + câu hỏi" ngay ở đợt 6 (trước 20 dạng của đợt 7) để có Task có khối dùng và kiểm được. Thư viện thành 58 mẫu có sẵn.
  5. Chú thích ảnh là một Text (khối vai trò chú thích), không thêm khóa vào Hình.
  6. Task có khối không dùng mẫu bố cục Block gốc / Đổi bên (tránh hai cách đổi bố cục chồng nhau); khoảng cách, lề của Block gốc vẫn chỉnh được.
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):** §6.5 / §6.6: Task dạng có khối, 4 bố cục, khôi phục cách xếp khi quay lại, khối thiếu chỗ thì ẩn, cỡ ảnh, chú thích ảnh; mẫu Task "Ảnh + câu hỏi".

## Đợt 0.10.8: mốc 10 đợt 5, tùy biến câu hỏi (phiên 30, 19/11/2026; lệnh "code đợt 5 và 6"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 559/559, máy chủ 15/15, trình duyệt 534/534; `tsc -b`, `eslint`, `prettier` sạch)
Theo `DE-XUAT-KE-HOACH-MOC-10.md` mục 7, 9.3, 10 (đợt 5), C12, C13. Không đổi schema (khóa đã khai ở đợt 1).
- **Chấm có biến thể (`src/core/gradeText.ts`, mới):** `textMatches` (trùng một đáp án, kể cả `grade.accept`, sau khi bỏ phần được bỏ qua; hoặc có đủ / ít nhất n nhóm từ khóa, khớp nguyên từ); phần bỏ qua: hoa / thường (theo `caseSensitive` khi `grade.ignore.case` vắng mặt), khoảng trắng thừa (bật sẵn), dấu câu, nháy thẳng = nháy cong. Không có `grade` thì chấm như cũ. Dùng cho câu Viết, ô Điền (Quiz Card, FreeQuiz: chỉ phần bỏ qua), Text Entry (`config.grade`).
- **Trợ giúp khai báo biến thể:** `suggestVariants` (`I'm` ↔ `I am` và các dạng rút gọn thường gặp; số 0–20 ↔ chữ). Panel hiện dạng ô tích "Gợi ý biến thể"; chỉ thêm vào danh sách đáp án khi tích.
- **Panel "Chấm" (`src/app/PanelGrade.tsx`, mới, `AnswerCheck`):** Bỏ qua (khoảng trắng thừa, dấu câu, nháy cong); Từ khóa (mỗi dòng một nhóm, biến thể cách `|`) + Cần (Đủ tất cả / Ít nhất n); gợi ý biến thể. Ở câu Viết, ô Điền của Quiz Card, Text Entry, câu Điền của FreeQuiz. Ô "Phân biệt hoa / thường" giữ như cũ.
- **Đúng / Sai 3 ô:** `question.labels` (3 nhãn, mặc định True / False / Not Given). `answer` chứa id dòng = Đúng, `n:<id>` = Not Given (một câu: `T` / `N`), còn lại Sai (`tfWant`). Panel: "Số ô" 2 / 3; 3 ô thì mỗi dòng chọn giá trị đúng bằng ô chọn và sửa được chữ 3 nhãn. 2 ô: như cũ (chữ nút theo quiz).
- **Kiểu ô trống:** Quiz Card câu Điền `blankKind` = Gõ / Chọn trong câu / Sửa lỗi; chỗ trống viết `[đáp án/biến thể|từ khác|…]` (chọn: lựa chọn sai; sửa: từ sai hiện ra). Khi dạy: chọn là ô chọn (lựa chọn xếp theo chữ cái), sửa là từ sai gạch ngang, bấm thì thành ô gõ. FreeQuiz: ô trống trong Text thêm `data-kind` / `data-opts` (`rich.ts`, `richEdit.ts`, `RichText.tsx`); Panel câu Điền mỗi ô có "Kiểu ô" và "Lựa chọn sai" / "Từ sai".
- **Sắp xếp theo từ / ký tự (FreeQuiz `order`, `unit`):** Panel "Sắp": Đối tượng / Từ / Ký tự; Từ, Ký tự thì chọn một Text, chữ của Text là đáp án. Khi dạy: chữ gốc ẩn, hiện hàng thẻ đã xáo (bấm để thêm) và hàng câu trả lời (bấm để bỏ); hai thẻ cùng chữ đổi chỗ vẫn đúng.
- **Đồng hồ Task (`TaskData.timer`):** Panel Task mục "Đồng hồ" (bật, số giây, tự chạy khi mở Task, khi hết giờ: Báo hết giờ / Sang Task kế / Không làm gì). Khi dạy: nút đồng hồ ở menu Task (`src/lecture/TaskTimer.tsx`, `timerLogic.ts`, mới): bấm chạy / dừng, hết giờ bấm lại thì đặt lại; đổi Task thì đồng hồ mới.
- **Kiểm:** `src/core/gradeText.test.ts` (5 ca), `src/lecture/card/quizCustom.test.ts` (9 ca), `src/lecture/timerLogic.test.ts` (2 ca); `e2e/m10-cham.spec.ts` (8 ca: Viết từ khóa + gợi ý biến thể; bỏ qua dấu câu và dữ liệu cũ; Đúng / Sai 3 ô; Điền chọn và sửa lỗi; FreeQuiz ô chọn / sửa; sắp theo ký tự; đồng hồ báo hết giờ; đồng hồ tự chạy sang Task kế). Chưa chạy.
- **Kết quả chạy test (0.10.8 và 0.10.9):** đơn vị 559/559, máy chủ 15/15, trình duyệt 534/534. Lỗi tìm ra và sửa: (a) `structuredClone` trên bản nháp immer (proxy) làm đổi bố cục không chạy trong app: thay bằng sao chép JSON (`taskBlocks.ts`); (b) kiểm cũ `dot-dl-4` đếm 7 mẫu hệ thống: nay 8; (c) kiểm mới: ô số là textbox, tích gợi ý biến thể bằng click (ô biến mất sau khi thêm), Đúng / Sai cần bấm Submit.
- **Tự quyết (chờ duyệt):**
  1. Đúng khi trùng một đáp án **hoặc** đủ từ khóa (từ khóa là đường chấm thứ hai, không bắt buộc kèm đáp án). Lý do: dạng 4, 13, 20 cần chấp nhận câu tự do có từ khóa.
  2. `grade.ignore.case` vắng mặt thì theo `caseSensitive` cũ; Panel giữ ô "Phân biệt hoa / thường" như cũ, mục Chấm chỉ có 3 phần bỏ qua còn lại. Lý do: không có hai ô cùng nghĩa.
  3. Bỏ dấu câu thì nháy bị bỏ hẳn (`don't` = `dont`), dấu khác thành khoảng trắng.
  4. Ô Điền chỉ nhận phần bỏ qua (biến thể đã có ở từng chỗ trống bằng `/`, "Đáp án khác"); từ khóa chỉ ở Viết và Text Entry.
  5. Not Given lưu `n:<id>` trong `answer` (một câu: `N`). Lý do: không thêm khóa, dữ liệu 2 ô cũ chấm như trước.
  6. Chỗ trống chọn / sửa viết chung một cú pháp `[đáp án|từ khác]`; `|` chỉ có nghĩa khi câu đặt kiểu chọn / sửa (dữ liệu cũ có `|` vẫn là chữ). Lựa chọn hiện xếp theo chữ cái để không lộ đáp án.
  7. Chỗ chọn trong câu dùng ô chọn (select) của trình duyệt; sửa lỗi hiện từ sai gạch ngang. Lý do: đơn giản, dùng được bằng bàn phím.
  8. Sắp theo từ / ký tự: bấm thẻ (chưa kéo thả; kéo thả cho `order` để mốc sau theo Q9); thẻ luôn xáo.
  9. Đồng hồ: chạy / dừng bằng một nút ở menu Task; "Báo hết giờ" = hiện chữ "Hết giờ", không khóa bài; "Không làm gì" = dừng ở 0:00. Không có âm báo. Lý do: một chạm, không đổi bài làm.
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):** §5.1 / §5.2: chấm có biến thể (đáp án, từ khóa, phần bỏ qua, gợi ý biến thể), Đúng / Sai 3 ô, kiểu ô trống chọn / sửa lỗi, sắp xếp theo từ / ký tự; §6.10: đồng hồ Task ở menu Task.

## Đợt 0.10.7: mốc 10 đợt 4, Thư viện tài nguyên (phiên 30, 19/11/2026; lệnh "code đợt 3 và 4"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 535/535, máy chủ 15/15, trình duyệt 522/522; `tsc -b`, `eslint`, `prettier` sạch)
Theo `DE-XUAT-KE-HOACH-MOC-10.md` mục 10 (đợt 4), SPEC §11.6. Không đổi schema.
- **Hộp "Thư viện tài nguyên" (`src/app/AssetLibrary.tsx`, mới):** mở từ menu course "Thư viện tài nguyên…". Lưới ảnh / âm / video (thẻ lọc Tất cả, Ảnh, Âm, Video kèm số), mỗi ô: xem trước (ảnh, khung video, biểu tượng âm; vẽ khi cuộn tới), tên, cỡ, "Dùng ở N chỗ" / "Không dùng"; nút Nơi dùng (danh sách, bấm một nơi thì tới slide, layer và chọn đối tượng), Đổi tên, Xóa (tắt khi đang dùng). Thanh trên: Tải lên… (nhiều tệp), "Xóa mọi tài nguyên không dùng (n)".
- **Nơi dùng (`src/core/assetUsage.ts`, mới):** `assetUsage`, `unusedAssets`: tìm `asset:<id>` ở theme, thuộc tính slide, trigger, thùng rác của slide, thuộc tính layer, đối tượng (kể cả trong HTML), Mẫu của tôi trong course.
- **Lệnh (`commands.ts`):** `uploadAssets` (một bước hoàn tác; trùng băm với tài nguyên đã có thì không thêm, báo số; tệp không phải ảnh / âm / video thì báo), `renameAsset`, `deleteUnusedAssets` (lọc bỏ tài nguyên đang dùng trước khi hỏi; hỏi liệt kê tên; "xóa mọi" nêu số ở tiêu đề; một bước hoàn tác).
- `Lazy` (vẽ khi cuộn tới) tách ra `src/ui/Lazy.tsx`, dùng chung với Thư viện mẫu. Esc khi đang mở hộp hỏi chỉ đóng hộp hỏi, không đóng thư viện (cả Thư viện mẫu).
- **Kiểm:** `src/core/assetUsage.test.ts` (2 ca); `e2e/m10-tai-nguyen.spec.ts` (3 ca: nơi dùng đúng + không xóa được tài nguyên đang dùng + bấm nơi dùng chọn đối tượng + lọc loại; xóa một (liệt kê) + hoàn tác + xóa mọi (nêu số); tải lên trùng nội dung + đổi tên). Chưa chạy.
- **Tự quyết (chờ duyệt):**
  1. Thư viện tài nguyên là hộp mở từ menu course, không phải mục trong Panel. Lý do: Panel theo vùng chọn; SPEC §11.6 cho "Panel / hộp".
  2. Tài nguyên dùng trong Mẫu của tôi của course, trong thùng rác của slide, trong theme tính là "đang dùng". Lý do: xóa sẽ làm hỏng mẫu, khôi phục từ thùng rác, theme.
  3. Tải lên trùng nội dung tài nguyên đã có thì không thêm, chỉ báo. Lý do: §11.6 "chỉ lưu một lần".
  4. Xóa tài nguyên hoàn tác được (một bước) như mọi sửa course.
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):** §11.6 ghi rõ: mở từ menu course; nơi dùng gồm cả mẫu trong course, thùng rác slide, theme; tài nguyên đang dùng không có nút xóa; "Xóa mọi tài nguyên không dùng" hỏi kèm số và danh sách.

## Đợt 0.10.6: mốc 10 đợt 3, Thư viện mẫu chung (phiên 30, 19/11/2026; lệnh "code đợt 3 và 4"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 535/535, máy chủ 15/15, trình duyệt 522/522; `tsc -b`, `eslint`, `prettier` sạch)
Theo `DE-XUAT-KE-HOACH-MOC-10.md` mục 8.4, 10 (đợt 3), T3, T6, T14. Không đổi schema.
- **Hộp "Thư viện mẫu" (`src/app/TemplateLibrary.tsx`, mới; thay `CardLibrary` và bảng chọn Block):** cột loại (Tất cả, Slide, Bài học, Task, Content Card, Quiz Card, Đối tượng, Block); ô tìm (tên, thẻ, nội dung; không phân biệt hoa thường và dấu); thanh lọc theo nhóm thẻ (kỹ năng, dạng bài, cấp, hành trình, tự do; chỉ hiện thẻ đang có ở loại đang xem; chọn nhiều thẻ = phải có đủ); hai nhóm "Mẫu có sẵn" / "Mẫu của tôi". Loại Content Card / Quiz Card giữ hàng thẻ con theo dạng và "Mẫu của tôi (n)" như thư viện cũ (khi đang tìm / lọc thì hiện cả hai nhóm). Ảnh thu nhỏ vẽ theo theme khi cuộn tới (IntersectionObserver): card / quiz vẽ thật, Block vẽ sơ đồ, Task dựng thử trong khung bài học, mẫu nhiều đối tượng vẽ thật.
- **Chèn:** bấm hoặc Enter (ô tìm được chọn sẵn, Tab tới mẫu); kéo mẫu vào khung (hộp ẩn khi bắt đầu kéo để thả được, thả xong đóng). Mẫu Task chèn vào Layer Bài học đang mở (hoặc bài học của Task đang mở); không có thì mẫu Task mờ.
- **Lớp bọc mẫu cũ (`src/app/libraryItems.ts`, mới; T3):** 7 mẫu Task, 7 mẫu Block, các mẫu Content Card và Quiz Card trong mã (tổng 57) thành mẫu chỉ đọc, chèn bằng đúng hàm hiện dùng. Thẻ cố định: Quiz Card theo dạng (Trắc nghiệm, Nối cặp, Điền chỗ trống, Đúng / Sai, Gạch chân); Task theo kỹ năng và dạng bài.
- **Mẫu của tôi:** Đổi tên, Gắn thẻ (thẻ tự do, gõ cách nhau dấu phẩy, gợi ý thẻ đã có; trùng thẻ đã có khác hoa thường / khoảng trắng thì dùng lại cách viết cũ), Xóa (hỏi). Đổi ở course (một bước hoàn tác) và trên máy (`updateTemplate`, `renameTemplate`, `tagTemplate` ở `commands.ts`; `updateMyTemplate` ở `templateLib.ts`). `deleteTemplate` sửa course trước rồi mới xóa trên máy.
- **Lối vào cũ:** nút Content Card, Quiz Card, Block (cả nút chính lẫn ▾) mở thư viện đã lọc loại; số bước không đổi (mở + chọn = 2). Nút Block vẫn kéo vào khung được (Block trống).
- **Thẻ và tìm (`src/core/templateTags.ts`, mới):** `parseFreeTags`, `distinctTags`, `matchesQuery`, `contentText`, `hasTags`. Icon `tag` mới. Ô nhập của hộp thoại chung nhận `options` (danh sách gợi ý).
- **Kiểm:** `src/core/templateTags.test.ts` (5 ca); `e2e/m10-thu-vien.spec.ts` (5 ca: lối vào lọc sẵn + 57 mẫu; tìm tên / nội dung / không dấu + lọc thẻ; đổi tên, gắn thẻ trùng hoa thường, lọc, xóa; bàn phím + Task cần bài học; kéo thả). Kiểm cũ đổi theo hộp mới: `card-library` → `template-library`; bảng Block (`block-picker`, `menuitem`) → mục của thư viện; `pickFromSplit(…, 'Block', …)` chọn trong thư viện. Chưa chạy.
- **Kết quả chạy test (0.10.6 và 0.10.7):** đơn vị 535/535, máy chủ 15/15, trình duyệt 522/522. Lỗi tìm ra và sửa: (a) cỡ chữ thẻ nhỏ 11 px trái quy tắc UI ≥ 12 px (`toolbar.css`); (b) kiểm cũ `m6-card`, `m6-quiz` đếm mọi tab trong hộp: nay chỉ đếm hàng "Dạng"; (c) kiểm mới: chọn mẫu bằng `button.cl-item[data-preset]` (ảnh thu nhỏ card cũng mang `data-preset`), mẫu cùng tab dạng, bấm mẫu Task đang mờ phải ép (`force`).
- **Tự quyết (chờ duyệt):**
  1. Mỗi đợt của kế hoạch một số bản dù một lệnh "code" làm hai đợt (`0.10.6` đợt 3, `0.10.7` đợt 4). Lý do: một đợt một bản để đối chiếu kế hoạch.
  2. "3 lối vào cũ" = nút Content Card, Quiz Card, Block. Bảng chọn mẫu Task ("+ Task", "Áp mẫu") giữ nguyên vì "Áp mẫu" thay nội dung Task đang có, khác chèn. Lý do: không tăng số bước đã đo ở mốc 9.
  3. Loại Content Card / Quiz Card giữ hàng dạng và thẻ "Mẫu của tôi (n)". Lý do: dạng là bộ lọc tự nhiên của card, không tăng bước.
  4. Người dùng chỉ gắn thẻ nhóm "Tự do"; thẻ các nhóm khác do app gán. Lý do: T14.
  5. Thẻ cố định cho mẫu cũ ở đợt này chỉ gồm dạng bài (Quiz Card) và kỹ năng / dạng bài (Task); thẻ đầy đủ theo danh mục Q1 gán ở đợt 7 cùng các dạng mới. Lý do: danh mục đầy đủ đi cùng dạng phổ thông.
  6. Loại Slide, Bài học, Đối tượng chưa có mẫu (các đợt sau); hiện "Chưa có mẫu".
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):** §8.3 / §11.4: một hộp Thư viện mẫu chung (cột loại, ô tìm, lọc thẻ theo 5 nhóm, Mẫu có sẵn / Mẫu của tôi; đổi tên, gắn thẻ, xóa); nút Content Card, Quiz Card, Block mở hộp đã lọc loại.

## Đợt 0.10.5: mốc 10 đợt 2, ô thay của mẫu và hộp "Điền nội dung" (phiên 30, 19/11/2026; lệnh "code đợt 2"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514; `tsc -b`, `eslint`, `prettier` sạch)
Theo `DE-XUAT-KE-HOACH-MOC-10.md` mục 10 (đợt 2), Q2, Q3, T2, T5. Vẫn `formatVersion` 10 (chưa phát hành), thêm khóa vào cùng bản.
- **Schema bản 10 thêm:** `$defs/slot` (tách từ `template.slots`, nội dung không đổi); `object.slots` (ô thay của bản chèn mẫu, chỉ ở đối tượng gốc, trỏ id của bản chèn) để Panel sửa lại (Q3). `khoa-schema.json` cập nhật băm. Kiểu TS: `Obj.slots`.
- **Ô thay (`src/core/templateSlots.ts`, mới):** `field` là đường dẫn chấm trong đối tượng, chỉ nhận danh sách cố định (T2): chữ của Text, ảnh của Hình, âm của đối tượng; card: tiêu đề, mô tả, dòng phụ, ví dụ, con số, danh sách, ảnh, âm, mặt trước / sau của thẻ lật, cột So sánh; Quiz Card: câu hỏi, đáp án, ảnh, âm của câu, nội dung chung, hướng dẫn. `readSlot` / `writeSlot` (HTML hiện chữ thường; ghi lại giữ thẻ đoạn, không đổi chữ thì giữ nguyên HTML gốc; ô `answers` mỗi dòng một mục), `suggestSlots`, `remapSlots`.
- **Lưu Mẫu của tôi (Block, Content / Quiz Card, Task):** hộp lưu có tên mẫu và danh sách ô thay app đề xuất (mọi trường có nội dung, bỏ phần card đang tắt), tích sẵn, người dùng bỏ tích (T5, Q2). Mẫu lưu `slots`; đối tượng mang `slots` cũ thì bỏ khi lưu.
- **Chèn mẫu có ô thay** (card / Block từ thư viện card, Task "Thêm Task", "Áp mẫu" của Task): hộp "Điền nội dung" (`src/app/slotFill.ts`, mới): ô đầu được chọn sẵn; Tab đi tiếp; Enter ở ô một dòng sang ô sau, ở ô cuối là Xong; Ctrl Enter xong ở mọi ô; ô ảnh / âm là nút chọn tệp (để trống giữ của mẫu; tệp trùng nội dung dùng lại tài nguyên đang có). "Bỏ qua" chèn nguyên mẫu, "Thôi" / Esc không chèn. Chèn và tài nguyên mới là **một bước hoàn tác**. "Áp mẫu" hỏi xác nhận trước rồi mới hỏi nội dung.
- **Hộp thoại chung (`ui/overlay.tsx`):** thêm `fields` (nhiều ô nhập, ô tệp) và `checks` (danh sách ô tích); kết quả `values`, `files`, `checks`.
- **Panel "Nội dung mẫu" (`src/app/PanelSlots.tsx`, mới; Q3):** ở đối tượng gốc của bản chèn có `slots`: mỗi ô một ô chữ (sửa xong rời ô là ghi) hoặc nút chọn ảnh / âm; mỗi lần sửa một bước hoàn tác (`editSlot`, `attachSlotFile` ở `commands.ts`).
- **Kiểm:** `src/core/templateSlots.test.ts` (6 ca: danh sách cố định, đề xuất, đọc / ghi chữ HTML, đáp án thêm / bỏ kèm đáp án đúng, ảnh / âm và trường lạ, đổi id); `e2e/m10-o-thay.spec.ts` (3 ca: lưu mẫu bỏ tích ô thay; chèn điền bằng bàn phím + một bước hoàn tác + Tab + Bỏ qua + Thôi; Panel "Nội dung mẫu" sửa và hoàn tác). - **Kết quả chạy test:** đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514. Lỗi tìm ra và sửa: (a) nhãn ô đáp án Quiz Card lấy sai chỉ số câu (`NaN`) trong `fieldLabel`; (b) `deleteTemplate` đợi xóa ở kho trên máy rồi mới sửa course nên ca `m6-card` đọc course quá sớm: đổi sang sửa course trước; (c) ba ca cũ (`m6-card` Mẫu của tôi, hai ca `m10-mau-cua-toi`) chèn mẫu mới lưu thì gặp hộp điền (mẫu mới có ô thay tích sẵn): thêm bước "Bỏ qua".
- **Tự quyết (chờ duyệt):**
  1. Ô thay chỉ nhận trường trong danh sách cố định ở `templateSlots.ts`; trường ngoài danh sách bị bỏ qua khi đọc / ghi. Lý do: T2, khó trỏ sai.
  2. Đề xuất ô thay = mọi trường có nội dung của các đối tượng trong mẫu, trừ nhãn trang trí (chip, nhãn góc, thời lượng) và phần card đang tắt. Lý do: đơn giản, người dùng bỏ tích phần thừa.
  3. Ô chữ hiện chữ thường; sửa thì định dạng trong đoạn (đậm, nghiêng) mất, thẻ đoạn ngoài cùng giữ. Lý do: hộp điền là chữ thô; định dạng chi tiết sửa ở đối tượng.
  4. Ô đáp án: mỗi dòng một đáp án; thêm dòng thì thêm đáp án, bớt dòng thì bỏ đáp án cuối và gỡ khỏi đáp án đúng. Lý do: giữ id đáp án cũ để đáp án đúng còn trỏ đúng.
  5. Ô thay lưu ở đối tượng gốc của bản chèn (`Obj.slots`, khóa mới trong bản 10) để Panel sửa lại. Lý do: Q3; không có chỗ khác để nhớ đối tượng nào thuộc bản chèn.
  6. Ô `role` (Task chung) chưa hỏi trong hộp điền; làm ở đợt Task chung. Lý do: Task chung chưa có.
  7. "Áp mẫu" vào Task: hỏi xác nhận thay nội dung trước, rồi mới hỏi điền. Lý do: người dùng thôi ở bước đầu thì không phải điền.
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):** §11.4 thêm: mẫu có ô thay; lưu mẫu thì app đề xuất ô thay, người dùng bỏ tích; chèn mẫu có ô thay thì hỏi nội dung (Tab, Enter ô cuối = Xong, Bỏ qua, Thôi), một bước hoàn tác; Panel đối tượng gốc có mục "Nội dung mẫu".

## Đợt 0.10.4: mốc 10 đợt 1, dữ liệu bản 10 và Mẫu của tôi sang IndexedDB kèm tài nguyên (phiên 30, 19/11/2026; lệnh "code đợt 1"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 522/522, máy chủ 15/15, trình duyệt 511/511; `tsc -b`, `eslint`, `prettier` sạch)
Theo `DE-XUAT-KE-HOACH-MOC-10.md` mục 9 và mục 10 (đợt 1). Vẫn `formatVersion` 10 (mở từ `0.10.1`, chưa phát hành), thêm khóa vào cùng bản.
- **Schema bản 10 (`docs/schema/course.schema.json`, `khoa-schema.json` cập nhật băm):** `asset.hash` (SHA-256 hex); `$defs/template` (kind thêm `object`, `slide`, `lesson`; `slide`, `lesson`, `slots`, `tags`, `preset`, `signature`, `version`, `assets`); `task` thêm `shared`, `mark`, `timer`, `blocks`, `layout`, `links`, `card`; `question` thêm `grade` (`$defs/grade`: `accept`, `keywords`, `need`, `ignore`), `labels`, `blankKind`, `unit`, `highlightTarget`; mô tả `config` ghi `data-kind` / `data-opts` của ô trống. Kiểu TS tương ứng ở `core/types.ts` (`Template`, `TemplateSlot`, `TemplateTag`, `TaskData`, `Asset.hash`). Chưa có mã dùng các khóa Task / câu hỏi (các đợt sau).
- **Băm và gộp tài nguyên (`src/core/assetHash.ts`, mới):** SHA-256 tự cài, chạy đồng bộ (hàm chuyển là đồng bộ); băm byte thật của `data:` (giải base64), link thì băm chuỗi. `dedupeLibrary` ghi `hash` và gộp tài nguyên trùng về id gặp trước, trỏ lại mọi `asset:<id>` (kể cả trong HTML), giữ Script nếu bản bị gộp có. `bringAssets` đưa tài nguyên của mẫu vào course: trùng băm thì dùng lại, trùng id khác nội dung thì cấp id mới.
- **Hàm chuyển 9 → 10 (`migrate.ts`):** gọi `dedupeLibrary`; `migrateCourse` nhận `MigrateReport`; `validateCourse` trả `mergedAssets`. Mở bài (`App.tsx`) và nhập tệp (`io.ts`, `Home.tsx`) báo "Đã gộp N tài nguyên trùng nội dung" (Q4).
- **Nhập tệp:** `importAsset`, `insertImageFile` ghi `hash` và dùng lại tài nguyên cùng nội dung đã có; âm tạo từ chữ (`scriptOps.ts`) ghi `hash`.
- **Mẫu của tôi trên máy:** IndexedDB `storycraft` nâng **bản 3 → 4**, thêm kho `templates` (`TemplateStorage`, `IndexedDbTemplateStorage`, `MemoryTemplateStorage` ở `storage.ts`). `src/app/templateLib.ts` (mới): nạp một lần lúc mở app vào bản đệm (đọc đồng bộ), lần đầu chép mẫu cũ ở localStorage `sc.templates` sang; chép đủ mới xóa khóa cũ, lỗi thì để nguyên và lần sau chép lại. Lưu mẫu (card / quiz, Task) ghi kèm `assets` = tài nguyên mẫu trỏ tới (có `hash`). Chèn mẫu (`insertTemplate`, thêm / áp mẫu Task) đưa tài nguyên vào thư viện course trong cùng bước hoàn tác. `deleteTemplate` tìm cả mẫu chỉ có trên máy (trước chỉ tìm trong course nên không xóa được mẫu cá nhân ở course khác). `CardLibrary`, `TaskTemplateGrid` vẽ lại khi kho nạp xong (`useTemplateLib`). Cửa kiểm `window.__sc.templates`.
- **`docs/vi-du/course-mau.json`:** thêm `hash` cho 3 tài nguyên (đã đối chiếu với `node:crypto`).
- **Kiểm (viết, chưa chạy):** `src/core/assetHash.test.ts` (SHA-256 khớp `node:crypto`, tham chiếu trong HTML, gộp trùng, course bản 9 trùng / không trùng, `pickAssets`, `bringAssets`), `src/app/templateLib.test.ts` (chép localStorage, chép lỗi rồi chép lại, lưu kèm tài nguyên, ghi lỗi), `e2e/m10-mau-cua-toi.spec.ts` (4 ca: mẫu có ảnh dùng ở course khác đủ ảnh và một bước hoàn tác; chèn hai lần ảnh chỉ lưu một lần; chép mẫu cũ ở localStorage; course bản 9 có ảnh trùng tự gộp, báo số, course không trùng giữ nguyên). Sửa `e2e/m8-su-kien.spec.ts` #3: bản IndexedDB 4, có kho `templates`.
- **Kết quả chạy test:** lần đầu đỏ 2 ca. (a) `sync.test.ts` #4 đo thời gian (+27% so với 20%), nhiễu: chạy lại xanh 12/12. (b) `cai-thien-4` D4: hai tệp `mot.mp3` và `hai.mp3` có cùng nội dung nên nay dùng chung một tài nguyên (đúng Q4); sửa kiểm cho nội dung theo tên tệp, chạy lại xanh. Cả bộ trình duyệt 510 đạt, ca đỏ sửa xong đạt: 511/511 (ghép hai lần chạy, chưa chạy lại toàn bộ một lượt sau sửa này).
- **Tự quyết (chờ duyệt):**
  1. SHA-256 tự cài (đồng bộ) thay cho `crypto.subtle` (bất đồng bộ) vì hàm chuyển dữ liệu chạy đồng bộ.
  2. Băm byte đã giải mã của `data:` (khớp tên R2 `assets/<sha256>` của tệp thật), không băm chuỗi data URL.
  3. Nhập tệp trùng nội dung với tài nguyên đã có thì dùng lại luôn, không hỏi; tên tệp mới bỏ, giữ tên cũ.
  4. Mẫu Block vẫn chỉ lưu trong course (như trước); mẫu card / quiz / Task lưu cả trong course và trên máy (SPEC §11.4).
  5. Course đã ở bản 10 (soạn bằng `0.10.1`–`0.10.3`) không chạy lại hàm chuyển nên chưa gộp; tài nguyên thiếu `hash` được băm khi cần (so trùng lúc nhập, chèn mẫu).
  6. Gộp trùng giữ id gặp trước theo thứ tự trong `library`; bản bị gộp có Script mà bản giữ không có thì chép Script sang.
  7. Ghi mẫu xuống kho lỗi thì mẫu vẫn còn trong course và báo "chưa ghi được vào Mẫu của tôi trên máy".
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):**
  - §11.4: Mẫu của tôi trên máy lưu ở IndexedDB kèm tài nguyên mẫu trỏ tới; chèn ở course khác thì tài nguyên đi theo, trùng nội dung thì dùng lại.
  - §11.6: tài nguyên có `hash` (SHA-256 nội dung); nhập tệp, chèn mẫu trùng `hash` thì dùng lại; course cũ tự gộp khi mở, báo số đã gộp.

## Đợt 0.10.3: tay kéo cho Block gốc Task đang khóa (phiên 29, 19/11/2026; lệnh "code đi"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 510/510, máy chủ 15/15, trình duyệt 507/507; `tsc`, `eslint`, `prettier` sạch)
Từ kiểm tay `0.10.2` của chủ sản phẩm: Block gốc của Task không có tay kéo, chỉ hiện khi mở các Block con. Kiểm bằng ảnh: Block gốc Task luôn `locked: true` nên `Stage.tsx` bỏ qua cả tay chia vùng (`single.locked`, `blk.locked`) lẫn tay Lề, Khoảng cách. Đợt Mẫu của tôi sang IndexedDB nay là `0.10.4`.
- **Mã (`src/app/Stage.tsx`):** hàm `frozen(o)`: Block khóa vẫn chặn tay kéo, trừ Block gốc của Task (không có cha, trên layer Task). Áp cho `spacing` (Lề, Khoảng cách), `splits` và `consider`. Chọn Block gốc Task thấy đường chia của con, cháu và hai tay Lề, Khoảng cách.
- **Kiểm:** thêm 1 ca `e2e/m10-chia-vung.spec.ts` (Task Reading: 1 đường chia và `handle-gap`). Lần chạy đầu 505/507: ca mới đỏ vì chọn nhầm lớp `.ov-gap` (đường gióng khi kéo), sửa sang `data-testid="handle-gap"` và chạy lại xanh; `m9-do-buoc` "7. Gắn audio" đỏ một lần khi chạy song song, chạy riêng cả tệp xanh 11/11 (nghi nhiễu thời gian, chưa tìm thêm). Chưa chạy lại toàn bộ bộ trình duyệt một lượt sau hai sửa này (507/507 ghép từ lần chạy đầy đủ cộng chạy lại hai tệp).
- **Tự quyết (chờ duyệt):**
  1. Tay Lề và Khoảng cách cũng hiện ở Block gốc Task (Panel đã cho sửa hai giá trị này).
  2. Block do người dùng tự khóa (không phải Block gốc Task) vẫn không hiện tay kéo.
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):** §2.9 / §6: Block gốc Task khóa vị trí và cỡ nhưng vẫn có tay chia vùng và tay Lề, Khoảng cách.

## Đợt 0.10.2: tay chia vùng cho Block con lồng bên trong và lề mặc định Block 5 (phiên 29, 19/11/2026; lệnh "code"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 510/510, máy chủ 15/15, trình duyệt 506/506; `tsc`, `eslint` sạch)
Từ kiểm tay `0.10.1` của chủ sản phẩm (kèm ảnh): khối con chưa có tay kéo, chỉ Block tổng có. Nguyên nhân: `Stage.tsx` chỉ tính đường chia của Block đang chọn (và của mẹ khi chọn con), không đi xuống Block con, cháu. Đợt 1 của mốc 10 (Mẫu của tôi sang IndexedDB) nay là `0.10.3`.
- **Tay chia vùng (SPEC §2.9, §6):** chọn một Block thì hiện đường chia của nó và của mọi Block con, cháu bên trong (`walk` đệ quy trong `src/app/Stage.tsx`). Chọn con vẫn thấy đường của chính nó và đường là cạnh của nó trong mẹ.
- **Lề mặc định Block 5:** `BLOCK_SPACING.padding` (`commands.ts`), `newRootBlock` (`courseOps.ts`), `newPane` và `keepLayout` (`taskLayout.ts`), Block "Nội dung" của mẫu Task hệ thống (`taskOps.ts`). Course cũ giữ nguyên, không đổi `formatVersion`.
- **Kiểm:** thêm 1 ca `e2e/m10-chia-vung.spec.ts` (chọn Gốc thấy 3 đường, Con1 thấy 2, Cháu1 thấy 1). Sửa 3 ca giả định lề 0 (`cai-thien-2` D8, `dung-thu-1` B1-02, `m3-block` "3 hàng"). Lần chạy đầu 503/506; sau khi sửa chạy lại bốn tệp liên quan đều đạt, chưa chạy lại toàn bộ bộ trình duyệt một lượt (506/506 là ghép hai lần chạy).
- **Kiểm bằng ảnh (chưa có ca tự động):** cảnh Block lồng nhau và Task Reading, ảnh chụp ở thư mục tạm của phiên (không lưu vào repo).
- **Tự quyết (chờ duyệt):**
  1. Lệnh "Gói vào Block" (`commands.ts`) vẫn để lề 0 để các con không bị xô lệch khi bọc.
  2. Chọn Block gốc của Task hiện đường chia của mọi con, cháu cùng lúc (chưa giới hạn ở con trực tiếp); chủ sản phẩm xem khi kiểm tay có rối không.
  3. Lề 5 là số đặt cứng (đơn vị khung) thay cho token theme `space.md` ở các Block dựng mới.
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):**
  - §2.9 / §6: chọn Block hiện tay chia vùng của cả cây Block con, cháu bên trong.
  - §6 và mục Block: lề mặc định của Block mới và Block của mẫu Task hệ thống là 5 (trước là 0 hoặc token `space.md`).

## Đợt 0.10.1: mốc 10 đợt đầu thêm, nhãn trong Text và tay nắm chia vùng Block (phiên 28, 19/11/2026; lệnh "code các mục vừa thảo luận"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 510/510, máy chủ 15/15, trình duyệt 505/505 (chạy lại đầy đủ sau khi sửa CSS tay nắm và thêm ca chia vùng); `tsc`, `eslint`, `prettier` sạch)
Làm trước đợt 1 của mốc 10 (`DE-XUAT-KE-HOACH-MOC-10.md`) theo yêu cầu của chủ sản phẩm; đợt 1 cũ thành `0.10.2`.
- **Nhãn trong Text (SPEC §8.4):** bỏ hẳn gõ tắt `[1]` `[T1]` `(a)` và hoàn tác Backspace (`autoTag`, `undoAutoTag`, `forgetAutoTag` bị xóa; `ObjectView` không còn nghe nhập). Bỏ nút Task. Thanh định dạng còn 3 nút: `①` ô số đặc (`data-tag="box"`), `◻1` ô số viền (`data-tag="outline"`, mới: nền trong suốt, viền và số theo màu chữ), `(a)` giữ. Bôi đen chữ thì chữ đó thành nội dung nhãn; không bôi thì lấy số / chữ kế tiếp. Dữ liệu cũ `data-tag="task"` vẫn đọc được, vẽ như ô đặc.
- **Tay nắm chia vùng Block (SPEC §2.9, §6; Task và Block thường):** `src/core/blockSplit.ts` (mới). Block flex không xuống dòng (trọng số `sizing.grow` của con) và Block lưới (trọng số mới `layout.colW`, `layout.rowH`) chia được khi mọi con trong luồng lấp đầy trục chia. Đường chia là cả hàng / cả cột, kéo chỉ đổi tỉ lệ hai rãnh hai bên nên các con luôn phủ đầy mẹ, hình chữ nhật, không chồng, không hở; mỗi rãnh tối thiểu 10% cỡ mẹ. Chọn Block mẹ: đủ đường chia của các con. Chọn một con: chỉ các đường là cạnh của con đó (đường kéo cả đường, láng giềng đi theo). Nút "▦ Phủ đầy (kéo chia vùng)" ở Panel Block đưa các con của Block thường về lấp đầy mẹ, chia đều. Khoảng cách và lề của Block giữ nguyên. Đổi số cột / hàng hoặc áp mẫu bố cục thì bỏ trọng số cũ.
- **Cấu trúc dữ liệu:** `formatVersion` 10 (hàm chuyển 9 → 10 chỉ đổi số bản; `colW` / `rowH` là khóa tùy chọn mới của `blockLayout`). Khóa schema đã cập nhật. Bản 10 chưa phát hành: các đợt sau của mốc 10 thêm trường vào cùng bản 10.
- **Kết quả chạy test:** lần đầu đỏ 3 ca đơn vị (`lesson.test.ts`, `dungThu.test.ts` đòi bản 9; `sync.test.ts` đo thời gian lệch nhiễu, chạy lại xanh) và 2 ca trình duyệt (`cai-thien-4` đòi bản 9; `m9-do-buoc` bước 4 là ca chập chờn, chạy lại xanh); đã sửa số bản. Kiểm tay bằng trình duyệt thật (phiên 28, lệnh "tự kiểm duyệt bằng tay về tay kéo"): lỗi tìm ra và sửa: `.ov-split` thiếu `position: absolute` nên mọi tay nắm dồn về mép trái (đã thêm vào nhóm CSS chung ở `stage.css`). Sau sửa, `e2e/m10-chia-vung.spec.ts` (mới, 3 ca) xanh: flex 3 vùng (chọn mẹ 2 đường; kéo đổi tỉ lệ hai rãnh, vùng còn lại giữ nguyên, tổng phủ đầy, không hở không chồng; kéo quá tay còn ≥ 10% mẹ; chọn con giữa 2 cạnh, con đầu 1 cạnh), lưới 2×2 (kéo đường dọc đổi cả cột; chọn ô 2 đường), Block thường con cỡ cố định (không tay nắm, bấm Phủ đầy thì có). Ghi chú: giữa mỗi đường chia flex còn tay nắm Khoảng cách cũ (cam) đè lên đoạn giữa; kéo chia vùng ở các đoạn khác của đường. Chưa kiểm riêng Task (dùng chung cơ chế `grow` của mẫu bố cục).
- **Kiểm (viết):** `src/core/blockSplit.test.ts` (mới), `src/lecture/rich.test.ts` (ô viền, `task` cũ), `e2e/y-kien-22.spec.ts` (bỏ ca gõ tắt, thêm ca không còn gõ tắt và ô viền); các ca đang chờ số bản 9 đổi sang 10.
- **Tự quyết (chờ duyệt):**
  1. Tên thẻ ô viền là `outline`.
  2. Đường chia flex chỉ hiện khi mọi con lấp đầy trục chính; con cỡ cố định thì không có tay nắm (dùng nút Phủ đầy).
  3. Chọn Block vừa là mẹ vừa là con thì hiện cả đường chia bên trong và đường là cạnh của nó trong mẹ.
  4. Đã nâng `formatVersion` lên 10 ngay ở đợt này (không đợi đợt 1) để khóa schema không đỏ.
- **Đề nghị sửa đặc tả (chờ duyệt, chưa sửa `SPEC.md`):**
  - §8.4: bỏ đoạn gõ tắt `[1]` `[T1]` `(a)`; bỏ nút Task và `[T1]`; ba nút nhãn là ô số đặc, ô số viền (mới), `(a)`; nhãn chỉ chèn bằng nút lên phần bôi đen; thẻ lưu `data-tag="box|outline|ans"`, `task` cũ vẫn đọc.
  - §2.9 và §6: thêm tay nắm chia vùng (các con phủ đầy mẹ, chọn mẹ: cả hàng / cột, chọn con: đường biên của con, tối thiểu 10%), khóa `layout.colW` / `rowH`, nút Phủ đầy.

## Đợt 0.9.3: mốc 9 đợt 3, giới hạn bước trong hồi quy và khóa schema (phiên 26, 18/11/2026; lệnh "code lần lượt tất cả các đợt"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 503/503, máy chủ 15/15, trình duyệt 503/503)
Theo `DE-XUAT-KE-HOACH-MOC-9.md` mục 2 (đợt 3) và mục 3. Đã chạy `tsc -b`, `eslint`, `prettier` (sạch).
- **`e2e/so-buoc-toi-da.json` (mới):** số bước tối đa của 10 thao tác và bài mẫu chuẩn. `e2e/m9-do-buoc.spec.ts` kiểm số bước không vượt giới hạn (nằm trong bộ trình duyệt nên chạy cùng hồi quy).
- **`docs/schema/khoa-schema.json` (mới) và `src/schemaLock.test.ts` (mới, 3 ca):** khóa `course.schema.json` bằng mã băm SHA-256 của bản JSON chuẩn hóa, khóa `formatVersion` 9 (`FORMAT_VERSION` và `const` trong schema), và nhật ký phải có ghi `formatVersion` đang khóa. Đổi schema mà chưa cập nhật khóa thì đỏ.
- **Xác nhận mục 3 của kế hoạch:** con của Hình ở chế độ Block là con tự do (`parent` = id Hình, `free: true`), vẽ bằng `left` / `top` bên trong khung Hình (`ObjectView.placement`), tức tọa độ tương đối khung Hình. Co theo cỡ Hình chỉ là phép tính khi đổi cỡ, **không cần đổi schema**. Mốc 9 không đổi schema, giữ `formatVersion` 9.
- Không đổi mã app.
- **Tự quyết (chờ duyệt cùng mốc 9):**
  1. Giới hạn bước ở `0.9.3` là **số đếm tay theo kịch bản** (chưa chạy test nên chưa có số đo thật); lần chạy test đầu đối chiếu và sửa cho bằng số đo. Thao tác 8 để 4 (có thể có hộp hỏi "Đổi bố cục").
  2. Khóa schema băm **bản JSON chuẩn hóa**, không băm tệp thô. Lý do: máy Windows có thể đổi xuống dòng thành CRLF làm kiểm đỏ oan.

## Đợt 0.9.2: mốc 9 đợt 2, bỏ nút Cơ bản ↔ Nâng cao theo phương án Y (phiên 26, 18/11/2026; lệnh "code lần lượt tất cả các đợt"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 503/503, máy chủ 15/15, trình duyệt 503/503)
Theo `DE-XUAT-KE-HOACH-MOC-9.md` mục 1, 1.1 (điều kiện của chủ sản phẩm: không mất tính năng nào). Đã chạy `tsc -b`, `eslint`, `prettier` (sạch).
- **`src/app/Panel.tsx`:** bỏ cờ `adv`, ô "Mức thuộc tính" và khóa lưu `panel.advanced`. 8 trường trước chỉ hiện ở Nâng cao:
  - **Độ đậm** hiện luôn ở mọi loại trước đây có ở Nâng cao (Text, Nút, Line, Icon, Audio, Video; Nền như cũ). Hotspot, Block, Hình giữ như cũ (Hình có Độ đậm ở phần Nền của khối).
  - **Đầu nét** hiện luôn ở Line.
  - **Rộng / Cao nhỏ nhất, lớn nhất** hiện luôn ở "Trong Block" (con theo luồng, kể cả card).
  - **Viền chữ, Màu viền chữ, Bóng chữ** vào mục gập **"Hiệu ứng chữ"** (mặc định đóng, nhớ mở / gập như các mục khác) trong Định dạng của Text và Nút.
  - Hàm ghi dữ liệu giữ nguyên (`setStyle`, `sizing`): dữ liệu course, schema, `formatVersion` không đổi. Quick menu, phím tắt không đổi.
- **`src/app/panel.css`:** bỏ `.pn-mode`.
- **Kiểm:**
  - `e2e/m9-panel-y.spec.ts` (mới, 8 ca, mục 1.1): Text và Nút (Độ đậm, Hiệu ứng chữ, đọc lại dữ liệu); mục gập mặc định đóng; Line (Đầu nét, Độ đậm, quick menu còn Đầu nét); Icon / Audio / Video (Độ đậm); con trong Block (4 ô min / max); chọn nhiều Text; Hình, Nền, Hotspot, Quiz giữ hàng cũ, không còn nút; không còn khóa `panel.advanced`.
  - `bo-sung.spec.ts`: ca viền chữ / bóng chữ đổi sang mở mục "Hiệu ứng chữ" (vẫn kiểm giá trị, CSS, nhớ sau tải lại); 2 ca bỏ bước bấm Nâng cao. `m3-block.spec.ts`: ca min / max bỏ bước bấm Nâng cao, giữ phần kiểm giá trị.
- Số đo đợt 1 chưa chạy nên chưa sửa thêm thao tác nào.
- **Đề nghị sửa đặc tả (chờ duyệt):**
  1. `SPEC.md` 8.5, bảng "Một đối tượng" (dòng 726): bỏ "Cơ bản / Nâng cao" khỏi **Đầu**; bỏ "cả mức Cơ bản" ở **Nội dung**; thêm vào **Định dạng**: "Độ đậm (mọi đối tượng có độ đậm); Text, Nút có mục gập Hiệu ứng chữ (viền chữ, màu viền chữ, bóng chữ), mặc định đóng"; Line thêm "Đầu nét"; mục Trong Block thêm "rộng / cao nhỏ nhất, lớn nhất".
  2. `SPEC.md` 8.5.1, hàng Content Card (dòng 745): bỏ "Cơ bản / Nâng cao" khỏi **Đầu**.
- **Tự quyết (chờ duyệt cùng mốc 9):** "Hiệu ứng chữ" là mục gập con trong Định dạng (cùng thành phần `Section` của Panel), nhớ mở / gập theo trình duyệt như mọi mục. Lý do: không thêm kiểu điều khiển mới; ai đã mở thì lần sau thấy ngay.

## Duyệt tự quyết và đề nghị sửa đặc tả mốc 9 (phiên 26, 18/11/2026; chủ sản phẩm ra lệnh "duyệt tự quyết và đồng ý cho sửa đặc tả"; chỉ tài liệu, không đổi mã, không đổi phiên bản `0.9.3`)
- **Tự quyết đã duyệt:** T1–T4 của kế hoạch mốc 9; `0.9.1` (3 mục: bộ đếm nằm phía kiểm; chọn tệp / mục danh sách tính một bước; thao tác 10 đo bằng "Tạo layer (bấm thì hiện)"); `0.9.2` (1 mục: "Hiệu ứng chữ" là mục gập con, nhớ mở / gập); `0.9.3` (2 mục: số đếm tay làm giới hạn ban đầu, nay thay bằng số đo thật; khóa schema băm bản JSON chuẩn hóa).
- **Đề nghị sửa đặc tả đã áp vào `SPEC.md`:**
  1. Mục 8.5 (bảng "Một đối tượng"): bỏ "Cơ bản / Nâng cao" khỏi **Đầu**; bỏ "cả mức Cơ bản" khỏi **Nội dung** (danh sách Hình / Nội dung luôn hiện); thêm vào **Định dạng**: Độ đậm cho mọi đối tượng chỉnh được, Đầu nét của Line, mục gập **Hiệu ứng chữ** (viền chữ, màu viền chữ, bóng chữ) của Text và Nút mặc định đóng, và rộng / cao nhỏ nhất, lớn nhất trong **Trong Block**.
  2. Mục 8.5.1 (hàng Content Card): bỏ "Cơ bản / Nâng cao" khỏi **Đầu**.
- Mốc 9 chờ đợt 4 (làm tay: giáo viên dựng bài mẫu chuẩn trong 15 phút) rồi duyệt đóng.

## Đợt 0.9.1: mốc 9 đợt 1, bộ đo bước thao tác dựng bài (phiên 26, 18/11/2026; lệnh "code lần lượt tất cả các đợt"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 503/503, máy chủ 15/15, trình duyệt 503/503)
Theo `DE-XUAT-KE-HOACH-MOC-9.md` bản 3 (đã duyệt: Q1 phương án Y kèm điều kiện không mất tính năng; Q2–Q4 đồng ý). Đã chạy `tsc -b`, `eslint`, `prettier` (sạch).
- **`e2e/buoc.ts` (mới):** bộ đếm bước tiêm vào trang bằng `addInitScript`: bấm (pointerdown nút chính), phím tắt, lần chọn (tệp / mục danh sách thả gốc, qua `chooseFile`, `pickOption`), lần gõ (mỗi lần nhập liền vào một ô), số bấm vào điều hướng Panel. Ghi `test-results/do-buoc.jsonl`.
- **`e2e/m9-do-buoc.spec.ts` (mới):** 10 thao tác + bài mẫu chuẩn; mỗi thao tác đo 3 lần trên trình duyệt sạch, kiểm 3 lần cùng số và kết quả đúng.
- **`docs/DO-BUOC-MOC-9.md` (mới):** cách đếm, bảng số đo (cột "dự kiến" đếm tay; cột "đo được" điền khi chạy test).
- Không đổi mã app, dữ liệu course, schema.
- **Tự quyết (chờ duyệt cùng mốc 9):**
  1. Bộ đếm nằm **ở phía kiểm**, không nằm trong app (kế hoạch bản 2 ghi "trong app, bật bằng cờ"). Lý do: kiểm chạy trên bản build thật; đặt ở phía kiểm thì bản build chắc chắn không có bộ đếm.
  2. Chọn tệp trong hộp thoại hệ điều hành và chọn mục trong danh sách thả gốc tính **một bước "chọn"** (bấm mở tính riêng). Lý do: đó là một quyết định của người dùng mà sự kiện trang không thấy.
  3. Thao tác 10 "đặt trigger mở layer" đo bằng nút Panel "Tạo layer (bấm thì hiện)" (tạo layer kèm trigger), là cách nhanh nhất hiện có. Bài mẫu chuẩn chưa tính gõ nội dung.

## Đợt 0.8.6: dọn cảnh báo lint và định dạng (phiên 25, 18/11/2026; lệnh "hãy xử lý" cảnh báo còn lại của mốc 8; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 500/500, máy chủ 15/15, trình duyệt 484/484)
Xử lý khoảng trống "lint, prettier sạch" của thước đo chung mốc 8 (7 tệp prettier cảnh báo và 2 cảnh báo eslint có từ trước mốc 8). Đã chạy `prettier --check .` (sạch), `eslint .` (0 lỗi, 0 cảnh báo), `tsc -b` (sạch); chưa chạy kiểm.
- **Prettier:** `prettier --write` cho 7 tệp: `e2e/dot-dl-3.spec.ts`, `src/app/interact.ts`, `src/core/dongBo10.test.ts`, `src/lecture/doc.test.ts`, `src/lecture/linkRead.ts`, `src/lecture/LinkView.tsx`, `src/process.test.ts`. Chỉ đổi cách ngắt dòng, không đổi logic.
- **`e2e/kiem-tay-3c.spec.ts`:** bỏ dòng `eslint-disable no-explicit-any` thừa (tệp không dùng `any`).
- **`src/player/Player.tsx`:** `closeQuick` thành `useCallback([rt])` (đặt trước hiệu ứng phím) và thêm vào danh sách phụ thuộc của hiệu ứng phím. Hành vi giữ nguyên: `closeQuick` chỉ dùng hàm đặt trạng thái (ổn định) và `rt` (đã nằm trong danh sách), nên hiệu ứng không đăng ký lại thêm lần nào so với trước. Đây là chỗ duy nhất chạm mã chạy; prettier cũng ngắt lại vài dòng trong tệp này.
- Không đổi dữ liệu course, schema hay giao diện. Tự quyết: không có.
- **Kết quả chạy test (18/11/2026):** đơn vị 500/500, máy chủ 15/15, trình duyệt 484/484 (số kiểm không đổi); `prettier --check .`, `eslint .`, `tsc -b` sạch hoàn toàn. Không chạy lại `test:load` vì không đổi mã máy chủ / `liveSink`.
- Phiên bản: `0.8.5` → `0.8.6`. Test: đạt.

## Ghi nhận kiểm tay mốc 7 còn mở và đồng bộ QUICK-MENU (phiên 25, 18/11/2026; chỉ tài liệu, chưa code, chưa đổi phiên bản `0.8.5`)
- **0.7.32:** người dùng báo đã kiểm tay xong 6 việc, kết quả đạt (ký hiệu tắt đã đạt từ 0.7.35). Người dùng không gửi chi tiết từng việc nên không ghi thêm. Hai hạn chế vẫn mở: kéo thả con trong cây vào Hình; con không co theo cỡ Hình.
- **0.7.21 mục 16** (lỗi còn mở): người dùng báo đã kiểm, kết quả đạt. Đóng mục này.
- **`docs/QUICK-MENU.md`** đồng bộ với `SPEC.md` bản 2.2 (mục 1, 3, 4, 5, 6 của tệp; nguồn `SPEC.md` §8.4.1 mục 3, 4, 5, 10, 13, 15, 16). Không đổi `SPEC.md`. Khi hai nơi khác nhau thì `SPEC.md` thắng (ghi ở đầu tệp). Mục 9–11 (thảo luận) giữ nguyên.
- Test: không chạy (chỉ tài liệu).

## Đợt 0.8.5: mốc 8 đợt 5, đo tải, nối lại, sự kiện mạng (phiên 24, 18/11/2026; lệnh "code đợt 5"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 500/500, máy chủ 15/15, tải 5/5 ×3, trình duyệt 484/484)
Theo `DE-XUAT-KE-HOACH-MOC-8.md` mục 5 "Đợt 5" và `KIEN-TRUC.md` mục 8.2 luật 4, 5. Đã chạy `tsc -b`, `eslint`, `prettier` (tệp mới / đã sửa sạch).
- **`src/core/liveSink.ts`:**
  - Mỗi lần nối: gửi lại hàng đợi theo thứ tự `seq` **rồi mới** `hello` (trước là `hello` trước). Nhờ vậy lúc trả `welcome` phòng đã nhận đủ hàng đợi, kể cả `net.disconnect` máy ghi lúc mất mạng.
  - `LiveSession` (mới): `LiveSink` + nhật ký buổi + sự kiện mạng. `welcome` đầu tiên dựng `SessionLog` (`seq` đánh tiếp từ số lớn nhất phòng giữ hoặc còn chờ). Mỗi `welcome` ghi đúng một `net.connect { again }`. Mỗi lần mất kết nối sau khi đã nối ghi đúng một `net.disconnect { by: "client" }` (dù nối lại hỏng nhiều lần), xếp hàng và gửi khi nối lại. Tin `ended` hoặc đóng màn: dừng, không ghi mất kết nối.
  - `LiveSink.isStopped`.
- **Màn thử `ThuGv`, `ThuHs`:** dùng `LiveSession` (bỏ mã dựng nhật ký lặp ở hai màn). Giao diện không đổi.
- **`server/src/liveRoom.ts`:**
  - Luật 8.2.5, phòng ghi thay `net.disconnect { by: "server" }` khi máy không báo. Sổ mất kết nối mỗi em (meta `gap:<id>`): kết nối đã `welcome` mà đóng thì thêm một lần; `net.disconnect` của máy (mới, không trùng) thì khớp bỏ một lần. Lần chưa khớp thì phòng ghi thay lúc em vào lại (sau hàng đợi), ngay khi phòng thấy kết nối cũ đóng mà em đã vào lại trên kết nối khác, hoặc lúc kết thúc buổi. Máy báo trước khi phòng thấy kết nối cũ đóng (mạng chập chờn) thì tính trước, không ghi thừa.
  - Sự kiện phòng ghi thay: `actor` là em, `seq` trong dải riêng của phòng (từ `ROOM_SEQ` = 1.000.000.000, `server/src/roster.ts`), `tc` = `t` = giờ phòng thấy kết nối đóng, ngữ cảnh lấy từ sự kiện gần nhất của em. `welcome.lastSeq` không tính dải này.
  - Kết thúc buổi trả thêm `raw`, `gz` (byte nhật ký thô trước / sau nén) để tính dung lượng R2.
- **Kiểm:**
  - `src/core/liveSink.test.ts`: sửa ca nối lại (hàng đợi trước `hello`); thêm 5 ca `LiveSession`: vào phòng một `net.connect` (`again = false`); 2 lần mất mạng (một lần nối hỏng giữa chừng) đúng 2 `net.disconnect` + 2 `net.connect` (`again = true`), `seq` liền; tải lại trang `seq` tiếp từ `lastSeq`; đóng trước `welcome` không ghi gì; `ended` / đóng màn không ghi, không nối lại.
  - `server/test/mang.test.ts` (mới, `npm run test:server`, cổng 8792): #3 mất mạng ngắn 2 lần (máy ghi `client`, mỗi lần đúng một); tải lại trang (phòng ghi thay `server`, `seq` dải riêng, trang mới đánh tiếp `seq`); em không quay lại thì phòng ghi lúc kết thúc buổi, em đang nối lúc kết thúc thì không.
  - `server/test/phong.test.ts`: #5, #6 nay có thêm `net.disconnect` phòng ghi thay (máy kiểm thô không báo mất kết nối); chờ phòng xác nhận đóng trước khi nối lại.
  - `server/test/tai.load.ts` (mới, lệnh mới `npm run test:load`, cổng 8793): #1 30 học sinh (`LiveSession` thật, WebSocket thật) × 5 câu, cả lớp chọn và nộp cùng lúc, 3 lần: mọi tin (300 / lần) tới giáo viên dưới 1 giây, in p50 / p95 / lớn nhất của 150 câu nộp, D1 đủ 330 sự kiện; in cỡ sự kiện thô / nén. #2 #3 3 học sinh mất mạng 30 giây (`THU_MAT_MANG_MS` đổi được), mỗi em 2 câu lúc mất: giáo viên đủ 6/6, không trùng, D1 đủ 7 sự kiện / em đúng thứ tự, mỗi lần mất / có lại đúng một `net.*`.
  - `serverKit.ts`: `Net` (mạng giả cắt / nối lại được), `liveKid` (học sinh dùng `LiveSession`), `answerQ`, giờ nhận từng tin, `closeAndWait`.
- **`KIEN-TRUC.md` mục 10:** thêm 10.5 "Số đo thật" (cỡ sự kiện, nén, độ trễ, nối lại), tính lại dung lượng R2 / năm; sửa các ô "đợt 2 đo lại" của 10.1. Q1 giữ nguyên.
- Không đổi màn soạn / dạy, dữ liệu course, schema hay `formatVersion`.
- **Tự quyết (đã duyệt 18/11/2026, 5 mục):**
  1. Máy **gửi lại hàng đợi trước `hello`** (đổi thứ tự so với `KIEN-TRUC.md` 8.1 / đợt 4). Lý do: phòng biết máy đã tự báo mất kết nối hay chưa ngay lúc `hello`, nên ghi thay đúng một lần.
  2. Sự kiện phòng ghi thay dùng `actor` của em và **`seq` dải riêng của phòng** (> 1.000.000.000). Lý do: `seq` là số của máy phát; nếu phòng dùng số kế tiếp của em thì sự kiện thật em gửi sau có thể bị bỏ như trùng. Đề nghị ghi vào `SU-KIEN-HOC-TAP.md` mục 2.1 khi duyệt.
  3. Phòng ghi thay vào **lúc em vào lại hoặc lúc kết thúc buổi**, không ghi ngay lúc kết nối đóng (lúc đó chưa biết máy có tự báo không). `tc` = `t` = giờ phòng thấy kết nối đóng.
  4. Chỉ tính mất kết nối với kết nối **đã `welcome`**; nối được mà đóng trước `welcome` thì cả máy lẫn phòng không ghi. Máy giáo viên cũng ghi `net.*`; phòng chỉ ghi thay cho học sinh (luật 8.2.5).
  5. Kiểm tải chạy trong Node (một tiến trình cho 30 máy học sinh + máy giáo viên), mỗi câu cả lớp gửi cùng lúc (dồn nhất); tách thành lệnh `test:load` riêng vì có ca chờ 30 giây.
- **Dữ liệu cá nhân:** không thêm loại dữ liệu mới. `net.*` chỉ có id em, giờ, `again` / `by`.
- **Kết quả chạy test (18/11/2026):** đơn vị 500/500 (495 cũ + 5 mới); máy chủ 15/15 (12 cũ + 3 mới); tải 5/5, chạy 3 lần liên tiếp đều xanh (không chập chờn); trình duyệt 484/484 (không đổi); `tsc -b` sạch. Lần chạy nào cũng đạt ngay, không phải sửa ca kiểm.
  - #1 độ trễ (30 học sinh × 5 câu, 150 câu nộp, 300 tin mỗi lần): p50 78–102 ms, p95 108–137 ms, lớn nhất 116–148 ms (ngưỡng dưới 1 giây), 3 lần đạt. Vào lớp 30 em: 0,36–0,57 giây.
  - #2 mất mạng 30 giây (3 em × 2 câu lúc mất): giáo viên nhận đủ 6/6, không trùng, D1 đủ 7 sự kiện / em đúng thứ tự, trong lúc mất giáo viên không nhận gì, nối lại đủ sau khoảng 5,1 giây.
  - #3 sự kiện mạng: mỗi lần mất / có lại đúng một `net.disconnect` / `net.connect` (cả ở kiểm tải và kiểm máy chủ).
  - #4 ổn định: 3 lần liền không đỏ.
  - #5 dung lượng: sự kiện 285 byte ở máy, 350 byte khi phòng lưu, nén 16 byte / sự kiện (nén 21 lần) trên dữ liệu thử đồng đều. Số nén tốt hơn bảng nháp 5 lần nên **không dùng** để giảm kế hoạch; giữ trần 12 GB / năm (`KIEN-TRUC.md` 10.5).
  - #6 chi phí: bảng 10.2 giữ nguyên, khoảng $5–6 / trường / tháng.
- Phiên bản: `0.8.4` → `0.8.5`. Test: đạt (xem trên).

## Đợt 0.8.4: mốc 8 đợt 4, bản chạy thử máy chủ (phiên 24, 18/11/2026; lệnh "code đợt 4"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 495/495, máy chủ 12/12, trình duyệt 484/484)
Theo `DE-XUAT-KE-HOACH-MOC-8.md` mục 5 "Đợt 4" và `KIEN-TRUC.md` mục 2, 4.4, 6.2, 8. Đã chạy `tsc -b`, `eslint`, `prettier` (tệp mới / đã sửa sạch; cảnh báo còn lại là của tệp cũ), `npm run build` và đóng gói Worker (`wrangler deploy --dry-run`, 20 KiB).
- **Môi trường:** `wrangler` 4.164.0 cài và chạy được trên máy kiểm (Durable Object SQLite, D1, R2, WebSocket đều chạy trong `wrangler dev`). Thêm `wrangler`, `@cloudflare/workers-types` vào `devDependencies`. Không cần tài khoản Cloudflare (Q3).
- **`server/` (mới):**
  - `wrangler.toml`: Worker `storycraft-thu`, DO `LiveRoom` (SQLite), D1 `DB`, R2 `R2`; chỉ chạy trên máy.
  - `src/index.ts` (Worker), mọi đường dưới `/api/thu/`: `POST buoi` (giáo viên mở buổi; buổi cũ của lớp tự kết thúc), `GET lop/<mã>` (mã lớp → 30 tên, chỉ khi lớp đang có buổi), `POST vao` (tên + PIN → mã vào phòng; sai PIN báo còn mấy lần, sai 5 lần khóa 1 phút), `GET phong/<buổi>?token=` (WebSocket, kiểm mã rồi chuyển cho `LiveRoom`), `POST buoi/<id>/ket-thuc`. Đường kiểm `kiem/su-kien`, `kiem/het-khoa` chỉ mở khi chạy với `THU_KIEM=1`.
  - `src/liveRoom.ts`: phòng theo buổi, WebSocket ngủ đông. Tin `hello` → `welcome { serverTime, sessionId, course, rev, lastSeq }`; giáo viên nhận thêm `roster` (tên, ai đang nối) và `answers` (mọi câu trả lời đã nhận). Tin `event`: `checkEvent` + đúng người / vai / buổi của mã vào phòng; gán `t` giờ phòng (H5); ghi SQLite của phòng rồi mới `ack` (H8); trùng `actor + seq` thì không ghi, vẫn `ack`; `answer` / `submit` báo ngay cho giáo viên (`answer`); ghi thêm vào bảng `events` của D1. Kết thúc buổi: chép nhật ký thô sang R2 (`events/thu/<buổi>.ndjson.gz`), báo `ended`, đóng kết nối, hẹn xóa phòng sau 7 ngày.
  - `src/db.ts`: lược đồ D1 tối thiểu (`classes`, `students`, `sessions`, `joins`, `events`); tự tạo bảng và nạp lớp giả ở lần chạy đầu; PIN băm SHA-256 có muối.
  - `src/roster.ts`: lớp giả "Lớp thử 3A", mã lớp `246810`, 30 tên "Học sinh 01" … "Học sinh 30", mỗi em một PIN 4 số. `src/thuConst.ts`: hằng dùng chung với màn thử (không có tên, không có PIN).
- **`src/core/liveSink.ts` (mới):** `LiveSink` (nơi nhận sự kiện của buổi trực tiếp): hàng đợi sự kiện chưa có `ack`, giữ cả trong IndexedDB (`IdbLiveQueue`, cơ sở dữ liệu riêng `storycraft-live`), gửi `hello` rồi gửi lại mọi sự kiện chờ theo thứ tự `seq` mỗi lần nối; mất kết nối thì nối lại sau 1, 2, 4, 8, tối đa 10 giây. `MemoryLiveQueue` cho kiểm.
- **`src/core/events.ts`:** `SessionLog` nhận thêm `startSeq` (vào lại buổi thì `seq` đánh tiếp từ số phòng đã giữ).
- **Màn thử ẩn `src/thu/` (mới, gỡ ở mốc 12):** `#/thu/gv`: bấm "Mở buổi" (một chạm) → mã lớp 6 số + bảng 30 học sinh (kết nối, lựa chọn, đúng / sai, "Đã nộp n/30"), "Kết thúc buổi"; tải lại trang thì vào lại đúng buổi. `#/thu/hs`: mã lớp → chọn tên → PIN → làm câu bằng **Player thật**; góc dưới hiện trạng thái kết nối và số sự kiện chờ gửi. Bài thử dựng bằng mã (`thuCourse.ts`): một câu FreeQuiz Chọn một "Con mèo kêu thế nào?" (Meo meo / Gâu gâu / Ò ó o). `main.tsx` tải màn thử bằng import động (gói riêng).
- **Cấu hình:** `vite.config.ts` chuyển `/api` (cả WebSocket) sang `127.0.0.1:8787`; `playwright.config.ts` chạy thêm máy chủ thử (`npm run dev:server`, dữ liệu ở `.wrangler/e2e`); lệnh mới `dev:server`, `test:server`; `.wrangler/` bỏ khỏi git / lint / prettier; `server/tsconfig.json` vào `tsc -b`. `package-lock.json` cập nhật (nay khớp phiên bản app).
- Không đổi màn soạn / dạy, dữ liệu course, schema hay `formatVersion`.
- **Kiểm:**
  - `src/core/liveSink.test.ts`: `ack` mới gỡ khỏi hàng đợi; mất kết nối xếp hàng rồi gửi lại đúng thứ tự; nhịp nối lại 1–2–4–8–10–10 giây, nối được thì đếm lại; tải lại trang nạp lại hàng đợi và đánh `seq` tiếp; dừng hẳn không nối lại.
  - `src/thu/thu.test.ts`: bài thử hợp lệ schema, id cố định; Player thật phát `answer` / `submit` đúng khuôn, `resp` là id đáp án; #7 lớp giả không có tên thật, sự kiện gửi đi và hàng đợi trên máy không có tên, màn thử không ghi nhật ký cục bộ của trình soạn, ranh giới `core` / `server` không import giao diện.
  - `server/test/phong.test.ts` (`npm run test:server`; chạy `wrangler dev` thật ở cổng 8791, dữ liệu trong thư mục tạm): #4 mã lớp sai, lớp chưa có buổi, sai PIN còn 4-3-2-1 lần, lần 5 khóa 1 phút (PIN đúng cũng bị chặn, em khác không ảnh hưởng), hết khóa vào được; #1 #2 ba học sinh (giờ máy lệch 1 giờ) → giáo viên nhận đủ 3 câu đúng người, đúng lựa chọn, D1 có 9 sự kiện, `t` theo giờ máy chủ; giáo viên vào sau thấy đủ; #5 gửi 3 lần ghi 1 lần (cả sau nối lại); sự kiện mạo danh / sai khuôn bị từ chối; #6 dừng và chạy lại máy chủ giữa buổi: câu trả lời đã `ack` còn đủ, học sinh nối lại `seq` tiếp đúng; kết thúc buổi.
  - `e2e/m8-phong.spec.ts` (4 trang): #1 giáo viên + 3 học sinh, bảng hiện đúng tên, lựa chọn, đúng / sai; #3 đếm bấm khi mở buổi (≤ 2, không gõ phím); giáo viên tải lại trang vẫn đủ bảng; mã lớp sai / PIN sai báo rõ trên màn học sinh.
- **Tự quyết (đã duyệt 18/11/2026, 10 mục):**
  1. Màn thử đặt ở `#/thu/gv`, `#/thu/hs`, thư mục `src/thu/`; gỡ khi có `/day`, `/hoc` ở mốc 12 (kế hoạch mục 10.4).
  2. Bản thử **ghi từng sự kiện vào D1** ngay khi nhận (sau `ack`) để kiểm #2. Bản thật theo `KIEN-TRUC.md` 8.2 luật 6 (gom cuối buổi vào `session_results`); đợt 5 xem lại chi phí.
  3. Worker **tự tạo bảng và nạp lớp giả** ở lần chạy đầu (không cần lệnh migrate riêng). Chỉ cho bản thử.
  4. PIN băm **SHA-256 có muối** (không PBKDF2): đủ cho bản thử vì đã giới hạn 5 lần / phút; bản thật chốt ở mốc 11.
  5. Hàng đợi sự kiện trên máy nằm ở **cơ sở dữ liệu IndexedDB riêng** `storycraft-live`, không nâng `DB_VERSION` của trình soạn.
  6. Mở buổi mới cho lớp thì **buổi cũ còn mở tự kết thúc** (một lớp chỉ một buổi đang diễn ra).
  7. Học sinh không phát `session.start` (A2: phát khi giáo viên mở buổi); máy giáo viên phát `session.start` / `session.end` qua cùng `LiveSink`. `net.connect` / `net.disconnect` và luật 8.2.5 (phòng ghi thay khi mất kết nối) để đợt 5.
  8. Phòng **từ chối** sự kiện sai khuôn, sai người, sai vai hoặc sai buổi (tin `reject`), không ghi.
  9. Đường kiểm của máy chủ (`/api/thu/kiem/*`) chỉ mở khi chạy với `THU_KIEM=1` (kiểm máy chủ bật, màn thử không bật). `kiem/het-khoa` giả "đã qua 1 phút" để kiểm hết khóa PIN mà không phải chờ.
  10. Trình soạn vẫn nạp như cũ (import tĩnh); chỉ màn thử tách gói. Tách gói trình soạn làm ở mốc 12 cùng `/soan`, `/day`, `/hoc`, để không đổi cách nạp trang của 481 kiểm cũ.
- **Dữ liệu cá nhân:** thu gì: 30 tên giả và PIN (băm) của lớp thử; sự kiện của buổi thử (chỉ id học sinh). Ai xem: chỉ máy kiểm (máy chủ chạy trên máy, không lên mạng). Tên chỉ ở máy chủ thử, gửi cho màn giáo viên và danh sách chọn tên; trên máy học sinh không lưu tên (hàng đợi chỉ có sự kiện). Lưu bao lâu: dữ liệu giả lập trong `.wrangler/` tới khi xóa thư mục; phòng tự xóa 7 ngày sau khi buổi kết thúc; hàng đợi trên máy tự gỡ khi có `ack`.
- **Kết quả chạy test (18/11/2026):** đơn vị 495/495 (483 cũ + 12 mới); máy chủ 12/12 (`npm run test:server`, `wrangler dev` thật); trình duyệt 484/484 (481 cũ + 3 mới, kể cả bước kiểm phát lại của đợt 3: 400 kiểm, 1264 gói, đều đúng); `tsc -b` sạch; lint không lỗi (2 cảnh báo cũ). Số kiểm cũ không giảm.
  - Lần đầu đơn vị đỏ 2 ca, đều lỗi ở ca kiểm của tôi, không phải mã: (1) ca "Player thật" gọi `onopen` trước khi `start()` xong nên chưa có ổ cắm (đổi sang `await`); (2) ca ranh giới khớp nhầm chữ trong chú thích của `thuConst.ts` (đổi sang chỉ khớp dòng `import`). Sau đó xanh.
  - #1 kịch bản trọn vẹn (1 giáo viên + 3 học sinh, 4 trang) đạt; #3 một chạm: mở buổi ≤ 2 lần bấm, 0 phím; #2 #4 #5 #6 đạt ở kiểm máy chủ; #7 đạt ở kiểm đơn vị.
- Phiên bản: `0.8.3` → `0.8.4`. Test: đạt (xem trên).

## Đợt 0.8.3: mốc 8 đợt 3, gói thay đổi bài giảng (phiên 24, 18/11/2026; lệnh "code đợt 3"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 483/483, trình duyệt 481/481)
Theo `DE-XUAT-KE-HOACH-MOC-8.md` mục 5 "Đợt 3" và `KIEN-TRUC.md` mục 5. Đã chạy `tsc -b`, `eslint`, `prettier` (tệp mới / đã sửa sạch); chưa chạy kiểm.
- **`src/core/sync.ts` (mới):** gói `CoursePack { courseId, seq, label, patches }` (JSON Patch của immer, bật `enablePatches`); giao diện `CourseSync { push, lock, unlock }`; bản cục bộ `LocalCourseSync` (giữ gói trong bộ nhớ theo bài, đếm số gói và số byte, khóa luôn cấp); `replayPacks` (áp gói như máy chủ, gói đi qua JSON như khi gửi mạng); `canon` (so hai course không phụ thuộc thứ tự khóa); `replayCheck`.
- **`src/core/store.ts`:** `EditorStore` nhận thêm `sync` (tùy chọn). Có `sync` thì `edit` dùng `produceWithPatches`; mỗi lần sửa thành công gửi một gói. Bước hoàn tác giữ gói xuôi / ngược; sửa gộp nối gói vào bước cũ. Hoàn tác gửi gói ngược (nhãn "Hoàn tác: …"), làm lại gửi gói xuôi ("Làm lại: …"). Lịch sử hoàn tác vẫn theo bản chụp như cũ. Mở bài xin khóa, đóng bài (hoặc mở bài khác) trả khóa. `replayRef` giữ bản lúc mở bài và bản cuối để kiểm phát lại.
- **`src/app/ctx.ts`:** tạo `courseSync` (bản cục bộ) và truyền cho `store`; cửa kiểm `window.__sc.sync`, `window.__sc.syncCheck()`.
- Không đổi giao diện, dữ liệu course, schema hay `formatVersion`.
- **Kiểm (chưa chạy):**
  - `src/core/sync.test.ts`: sinh gói (seq, nhãn, không sinh khi không đổi / bị từ chối / bài Hoàn thành), hoàn tác / làm lại / sửa gộp phát lại đúng, không có `sync` thì như cũ, mở lại bài nối tiếp seq, khóa; #2 #3 chuỗi 200 thao tác ngẫu nhiên (3 hạt cố định: kéo gộp, đổi tên gộp, thêm, xóa, đổi thứ tự, đổi màu, ẩn / hiện, hoàn tác, làm lại): phát lại từng gói, mỗi bản trung gian hợp lệ schema và giống bản của trình soạn; #4 đo 500 lần `edit` có / không gói (≤ +20%, < 16 ms, in số); #5 cỡ trung bình gói kéo / gõ chữ / đổi màu ≤ 2 KB (in số).
  - #1 móc vào hồi quy trình duyệt: `e2e/fixtures.ts` (mới) mở rộng `test` của Playwright bằng một bước tự chạy sau mỗi kiểm: kiểm nào có gói thì phát lại lên bản lúc mở bài phải ra đúng bản cuối; ghi số liệu vào `test-results/dot3-phat-lai.jsonl`. Mọi `e2e/*.spec.ts` đổi dòng import sang `./fixtures` (không đổi nội dung kiểm).
- **Tự quyết (đã duyệt 18/11/2026, 6 mục):**
  1. `seq` đếm theo bài trong một lần chạy app (bộ nhớ). Mốc 11 sẽ lấy `seq` cuối từ máy chủ khi xin khóa. Lý do: bản cục bộ không gửi đi đâu; giữ `seq` bền chưa có ích.
  2. Kết quả xin khóa chưa dùng (bản cục bộ luôn cấp). Màn "chỉ xem, <tên> đang sửa" làm ở mốc 11.
  3. Chỉ sinh gói khi có nơi nhận (`sync`); kiểm đơn vị cũ dựng `EditorStore` không có `sync` nên chạy như trước. App luôn có `sync`.
  4. Nhãn gói hoàn tác / làm lại là "Hoàn tác: <tên bước>" / "Làm lại: <tên bước>"; sửa gộp lấy tên của lần sửa đầu.
  5. Kiểm phát lại so course **không phụ thuộc thứ tự khóa** (immer thêm lại khóa đã xóa ở cuối đối tượng; dữ liệu như nhau).
  6. Thước đo #1 chỉ kiểm trang chính của mỗi kiểm và các gói từ lần mở bài gần nhất (kiểm tải lại trang thì tính từ lúc tải lại).
- **Dữ liệu cá nhân:** thu gì: gói thay đổi bài giảng (nội dung bài, không có thông tin người). Ai xem: không ai; chỉ nằm trong bộ nhớ của tab. Lưu bao lâu: tới khi đóng tab.
- **Kết quả chạy test (18/11/2026):** đơn vị 483/483 (471 cũ + 12 mới); trình duyệt 481/481 (không thêm kiểm, nhưng mọi kiểm đều chạy thêm bước phát lại); `tsc -b` sạch. Lần đầu có một ca kiểm của tôi đỏ (ca "sửa hỏng" đặt `scenes = 'x'` làm hàm kiểm Task vỡ trước bước kiểm hợp lệ; lỗi ở ca kiểm, không phải mã); đã đổi sang lỗi id trùng, rồi xanh.
  - #1: 400 trong 481 kiểm trình duyệt có sửa bài; tổng 1264 gói phát lại; 400/400 ra đúng bản cuối.
  - #2 #3: 3 chuỗi 200 thao tác ngẫu nhiên, mỗi gói phát lại hợp lệ schema và giống bản trình soạn.
  - #4: một lần `edit` trên `course-mau.json`: không gói 0,151 ms, có gói 0,167 ms (+10,8%; ngưỡng ≤ +20% và < 16 ms).
  - #5: 67 gói kéo / gõ chữ / đổi màu: cỡ trung bình **198 byte**, lớn nhất 238 byte (ngưỡng ≤ 2 KB). Dùng cho đợt 5.
- Phiên bản: `0.8.2` → `0.8.3`. Test: đạt (xem trên).

## Đợt 0.8.2: mốc 8 đợt 2, player phát sự kiện (phiên 24, 18/11/2026; lệnh "code đợt 1 và đợt 2"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 471/471, trình duyệt 481/481)
Theo `DE-XUAT-KE-HOACH-MOC-8.md` mục 5 "Đợt 2" và `SU-KIEN-HOC-TAP.md` mục 3–4. Đã chạy `tsc -b`, `eslint`, `prettier`; chưa chạy kiểm.
- **`src/player/runtime.ts`:** `Host.log?: SessionLog` (chỉ chế độ Dạy truyền; trình soạn và Xem trước không có nên không phát gì). Bộ máy phát:
  - `slide.enter` (`x.from`), `slide.leave` (`ms` từ lúc vào slide), khi chuyển slide và khi kết thúc buổi.
  - `task.open` / `task.close` (`ms`) khi đổi Task, đóng bài học, rời slide, kết thúc buổi; vào lại slide kiểu Giữ thì Task đang hiện mở lại.
  - `answer` mỗi bước chọn / đổi câu trả lời (`quizAct` set), `submit` mỗi câu được chấm (`result` có `ok`, `score`, `max`, `resp`; `ms` theo A2 mục 4.2), `retry` (làm lại câu / cả quiz: `scope: "question"`; lệnh Task "Làm lại": `scope: "task"`), `reveal` (Hiện đáp án, `x.on`).
  - `media.play` / `media.stop` (`ms`, `x.ended`) cho âm của đối tượng (tệp hoặc giọng máy) và Video mở ở khung xem nhanh.
  - `respOf`: câu Nối đổi từ chỉ số sang cặp `[id trái, id phải]` (A2 mục 2.3).
- **`src/player/Teach.tsx`:** mỗi lần mở Dạy tạo một `SessionLog` (ngữ cảnh cục bộ) ghi vào `eventSink`, phát `session.start` trước khi player vào slide đầu; thoát phát `session.end` (`reason: "user"`), đóng tab `"close"`. Đóng trễ một nhịp để chế độ phát triển của React (gỡ rồi gắn lại hiệu ứng) không kết thúc buổi.
- **`src/player/Player.tsx`:** nhận `log`, truyền vào `Host`; theo dõi bộ phát âm để báo `rt.audioChanged`. **`media.ts`:** giữ `ref` của lần phát gần nhất; ghi `end` vào nhật ký trước khi báo thôi phát (để biết phát hết bài). **`App.tsx`:** truyền `eventSink` cho `Teach`.
- Không thêm giao diện. Màn soạn, Xem trước không đổi.
- **Kiểm (chưa chạy):** `src/player/events.test.ts`: #1–#2 tám loại (Quiz Card, Quiz đối tượng, FreeQuiz Chọn một / Chọn nhiều / Thứ tự / Nối, Quiz vùng bấm, Task), mỗi loại kiểm `verb` đúng thứ tự, `result.ok`, `attempt` tăng khi làm lại, `ms` (đồng hồ giả); slide, buổi, vào lại slide Đặt lại, media; không có nhật ký thì không phát; #5 `src/player`, `src/lecture` không import `src/app`; #7 in cỡ trung bình một sự kiện và số sự kiện / slide trên kịch bản `course-mau.json`. `e2e/m8-su-kien.spec.ts`: #3 kịch bản dạy cố định trên `course-mau.json` so cả chuỗi 13 sự kiện, #4 Xem trước không phát (0 sự kiện), #6 chuyển slide + trả lời có ghi chậm thêm ≤ 5 ms so với không ghi (đo 100 lần, in số). Số đo #6, #7 ghi vào đây khi chạy test.
- **Tự quyết (đã duyệt 18/11/2026, 8 mục):**
  1. **Lần thử chỉ tăng khi lần trước đã có trả lời** (`answer` hoặc `submit`). Làm lại / mở lại khi chưa làm gì thì giữ số cũ. Lý do: layer kiểu Đặt lại cũng đặt lại lúc mở lần đầu; không có luật này thì lần đầu đã là lần 2.
  2. Ngoài `retry` và vào lại slide Đặt lại (A2 mục 4.1), **mở lại Task / layer kiểu Đặt lại** cũng sang lần thử mới (không phát `retry` vì giáo viên không bấm làm lại). Lý do: bài làm bị xóa như khi làm lại.
  3. `retry` của cả quiz hoặc của Task: `q` và `attempt` để trống (mỗi câu có số lần thử riêng). `retry` một câu (FreeQuiz) có `q` và `attempt` mới.
  4. `ms` của FreeQuiz nhiều câu tính từ lúc layer hiện ra cho mọi câu (FreeQuiz hiện mọi câu cùng lúc). Quiz Card: câu đầu từ lúc card hiện, câu sau từ lúc bấm Tiếp.
  5. `resp` của Quiz đối tượng Chọn một / Chọn nhiều là chỉ số đáp án (`"0"`, `"1"`…) vì đáp án loại này không có id riêng.
  6. **Video:** mở khung xem nhanh = `media.play`, đóng = `media.stop` (`ended: false`). Chưa theo dõi bấm phát / dừng trong trình phát video, và video của layer Video chưa ghi. `src` của giọng máy ghi `"tts"`.
  7. Âm không gắn đối tượng (trigger phát một tệp bằng giá trị) không ghi, vì A2 bắt buộc `obj`.
  8. `layer` của sự kiện quiz / media là layer chứa đối tượng; đối tượng ở layer nền thì `null`.
- **Dữ liệu cá nhân:** thu gì: thao tác của giáo viên khi dạy trên máy (slide, Task, câu trả lời bấm thử, thời gian), không có tên, không có chữ Take note. Ai xem: chỉ người dùng máy đó. Lưu bao lâu: 90 ngày (đợt 1).
- **Kết quả chạy test (18/11/2026, chung cho đợt 1 và 2):** lần đầu xanh, không sửa mã. Đơn vị 471/471 (449 cũ + 22 mới); trình duyệt 481/481 (476 cũ + 5 mới); `tsc -b` sạch. Số kiểm cũ không giảm.
  - Số đo đợt 1 #5: ghi 1000 sự kiện mất 138 ms (ngưỡng < 1000 ms).
  - Số đo đợt 2 #6: một lần chuyển slide + trả lời, không ghi 0,14 ms, có ghi 0,15 ms (ngưỡng chậm thêm ≤ 5 ms).
  - Số đo đợt 2 #7 (H3), kịch bản trên `course-mau.json`: 15 sự kiện, cỡ trung bình **285 byte**, **5 sự kiện / slide** (3 slide). Dùng cho đợt 5 tính lại 12 GB / năm.
- Phiên bản: `0.8.1` → `0.8.2`. Test: đạt (xem trên).

## Đợt 0.8.1: mốc 8 đợt 1, lớp sự kiện cục bộ (phiên 24, 18/11/2026; lệnh "code đợt 1 và đợt 2"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 471/471, trình duyệt 481/481)
Theo `DE-XUAT-KE-HOACH-MOC-8.md` mục 5 "Đợt 1" và `SU-KIEN-HOC-TAP.md`. Đã chạy `tsc -b`, `eslint`, `prettier`; chưa chạy kiểm đơn vị / trình duyệt.
- **`src/core/events.ts` (mới):** kiểu `LearnEvent` (khuôn A2, `v = 1`), danh sách 14 `verb`, `checkEvent` (trả lỗi đầu tiên hoặc null; kiểm trường chung và trường bắt buộc theo `verb`), `makeEvent(ctx, seq, verb, fields, tc)` (`t = null`, máy chủ điền sau), `EventSink { emit, flush }`, `EventStore { append, list, purgeExpired }`, `BatchSink` (ghi theo lô: đủ 50 sự kiện hoặc sau 1 giây), `MemoryEventStore`, `MemoryEventSink`, `SessionLog` (giữ ngữ cảnh buổi, đánh `seq` từ 1, đồng hồ thay được, `open` phát `session.start`, `close` chạy việc đăng ký trước rồi phát `session.end`, chỉ một lần), `localCtx(course)` (ngữ cảnh cục bộ: `actor = "local"`, vai giáo viên, chưa có trường / lớp).
- **`src/core/storage.ts`:** `DB_VERSION` 2 → 3, thêm kho `events` (khóa tự tăng, đọc đúng thứ tự ghi); nâng bản chỉ tạo kho thiếu, không đụng course / Take note. `IndexedDbEventStore`: ghi thêm cả lô trong một giao dịch; `purgeExpired` xóa theo cả buổi.
- **`src/app/ctx.ts`:** tạo kho sự kiện (IndexedDB, hỏng thì bộ nhớ) và `eventSink`; mở app thì xóa buổi quá 90 ngày. Cửa kiểm `window.__sc.events`.
- Không đổi dữ liệu course, schema hay `formatVersion`. Không thêm giao diện.
- **Kiểm (chưa chạy):** `src/core/events.test.ts`: #1 (14 ví dụ JSON đọc thẳng từ `SU-KIEN-HOC-TAP.md` mục 5 đều qua; mỗi `verb` một ca bị từ chối), #2 (giao diện kho chỉ có `append`, `list`, `purgeExpired`), #6 (91 ngày xóa, 89 ngày còn, xóa theo buổi), ghi theo lô, thứ tự trong `SessionLog`. `e2e/m8-su-kien.spec.ts` (nằm trong commit của 0.8.2): #3 nâng DB 2 → 3 so từng byte JSON course và Take note, #4 ghi 1000 sự kiện rồi tải lại đọc đủ đúng thứ tự `seq`, #5 ghi 1000 sự kiện dưới 1 giây (in số đo).
- **Tự quyết (đã duyệt 18/11/2026, 4 mục):**
  1. Hạn 90 ngày tính theo **sự kiện cuối của buổi**: buổi có sự kiện cuối cũ hơn 90 ngày thì xóa cả buổi. Lý do: A2 mục 1.2 chỉ cho xóa theo cả buổi.
  2. Thước đo #1 ghi "13/14 verb qua"; tôi kiểm **cả 14** vì A2 mục 5 yêu cầu `checkEvent` nhận cả 14.
  3. `checkEvent` trả chuỗi lỗi (tên trường) thay vì true / false, để báo rõ khi kiểm.
  4. Ghi lỗi IndexedDB thì bỏ qua lô đó, không làm hỏng buổi dạy.
- **Dữ liệu cá nhân:** thu gì: các sự kiện của buổi dạy trên máy (id, không có tên; `actor = "local"`). Ai xem: chỉ người dùng máy đó (chưa có màn xem; mốc 13). Lưu bao lâu: 90 ngày, tự xóa khi mở app.
- Phiên bản: `0.7.35` → `0.8.1`. Test: đạt (kết quả ở mục "Đợt 0.8.2").

## Duyệt mục D lộ trình và ghi nhận ý định về game (phiên 24, 18/11/2026; chỉ tài liệu, chưa code, chưa đổi phiên bản)
- **Duyệt:** mục 0.6.x còn chờ (0.6.16–0.6.19) và "kiểm tay lần 4": người dùng báo đã duyệt. Mục D của `DE-XUAT-LO-TRINH-HE-THONG.md`: đồng ý toàn bộ **trừ mục game** (xem dưới): D1 + R2 không dùng Postgres (đã chốt ở Q1 kế hoạch mốc 8), học sinh vào bằng mã lớp + PIN (Q2), chu kỳ chụp ảnh và thời hạn lưu do trường đặt, nhà cung cấp giọng / AI (chốt ở mốc 15), chỉ tiêu mốc 9 (chốt ở mốc 9), worksheet (repo riêng, bàn sau), bốn "Tự quyết" (nét vẽ theo buổi và slide / Task; tài nguyên giáo viên tự thêm gắn giáo viên + bài; nội dung game nạp bằng bảng và Excel; sáu tính năng "một chạm").
- **Game: để dành bàn ở mốc 16.** Chưa chốt: ai nạp nội dung game cho từng bài (người soạn bài hay đội nội dung công ty); game chạy ở màn chiếu, máy học sinh hay cả hai; danh sách game đầu tiên. Bốn "Tự quyết" nói trên được duyệt nhưng phần (3) về cách nạp nội dung game (bảng + Excel) vẫn nằm trong chủ đề cần xem lại khi bàn mốc 16.
- **Ý định mới của người dùng về game (để bàn ở mốc 16):** game được thiết kế độc lập với bài giảng (khuôn nội dung riêng, luật riêng), nhưng vì thuộc cùng set với bài giảng nên **dữ liệu chơi game được ghi nhận gắn vào nội dung bài giảng** (theo id bài) và **hiển thị được trên thanh công cụ quản lớp** (12b), cạnh dữ liệu của chính bài. Đối chiếu `KE-HOACH-DUNG.md` mốc 16: đã có "kết quả vào bảng điểm" và "tự vào set của bài"; điều cần làm rõ thêm khi bàn: kết quả game nằm cùng một dòng thời gian / bảng điểm với Task, Quiz của bài hay tách mục riêng; xem theo bài, theo học sinh, theo nhóm.
- **Tự quyết (người dùng giao "tùy bạn, miễn thuận tiện, theo các trường hợp đã có"):** kết quả game **nằm chung bảng điểm** với Task và Quiz, là thêm một loại hoạt động ("game"), không tách mục riêng. Lý do: `KE-HOACH-DUNG.md` mốc 12b mục 9 đã gộp điểm Quiz, FreeQuiz, game, Hỏi nhanh vào một bảng điểm, xem **tổng** hoặc **theo từng hoạt động**, theo cá nhân hoặc nhóm; giáo viên chỉ phải học một chỗ xem. Cụ thể: (1) mỗi lượt game là một hoạt động gắn buổi dạy và id bài, điểm tính vào tổng; (2) báo cáo buổi (mốc 13) liệt kê hoạt động game cùng cấp với Task, lọc được theo loại; (3) chi tiết riêng của game (ví dụ từ làm sai) mở từ dòng của hoạt động đó, không thêm bảng thứ hai; (4) kiểm đối chiếu "tổng = tổng theo hoạt động" của mốc 12b phải gồm cả game. Chờ duyệt cùng mục game ở mốc 16.
- **Đề nghị sửa đặc tả (chờ bàn ở mốc 16, chưa sửa `SPEC.md`):** §16–§20 và mốc 16 bổ sung nguyên tắc "dữ liệu game gắn với bài giảng cùng set và hiện trong công cụ quản lớp".
- Phiên bản: `0.7.35` (không đổi). Test: không chạy.

## Đợt 0.7.35: ký hiệu tắt, nút chèn nhãn và nhãn theo màu chữ (phiên 23, 18/11/2026; lệnh "code đi"; ĐÃ CODE, ĐÃ CHẠY TEST: XANH đơn vị 449/449, trình duyệt 476/476)
Theo `SPEC.md` bản 2.2 §3 "Ký hiệu tắt" và §8.4.1 mục 3 (mục "Sửa đặc tả bản 2.2" bên dưới). Đã chạy `tsc -b`, `eslint`, `prettier` sạch; chưa chạy kiểm đơn vị / trình duyệt.
- **3 nút trên thanh định dạng của Text và Nút** (`Stage.tsx` `TextBar`, tham số `tags`; `data-testid` `tag-box`, `tag-task`, `tag-ans`): `richEdit.insertTag(kind, theme)` chèn nhãn tại con trỏ bằng `execCommand('insertHTML')` (một bước hoàn tác); đang bôi đen thì chữ bôi thành nội dung nhãn; trống thì `nextTagText`: số lớn nhất + 1, "Task n" lớn nhất + 1, chữ cái kế tiếp (z rồi a).
- **Nhãn theo màu chữ** (`RichText.tsx`): `tagStyle(kind)` không còn nhận theme và không đặt `color` (nhãn thừa hưởng màu chữ); ô số / Task `background: currentColor`; ô đáp án viền `currentColor`. `paintTag(el, theme)` đặt `-webkit-text-fill-color` của chữ trong ô bằng `inkFor(màu chữ, [paper, ink])` (≥ 4,5 : 1). Nhãn khi hiển thị là `TagChip` (tô lại sau mỗi lần vẽ); khi sửa tại chỗ `paintTags` chạy sau khi chèn và sau mỗi lệnh định dạng (đổi màu chữ).
- **Gõ tắt nhận mọi kiểu nhập** (`richEdit.autoTag`): bỏ điều kiện "đúng một ký tự `]` / `)`"; nhận `insertText`, `insertFromPaste`, `insertFromDrop`, `insertCompositionText`, `insertReplacementText`; chữ đang ghép của bộ gõ thì chờ `compositionend` (`ObjectView` thêm `onCompositionEnd`). Chỉ đổi ký hiệu nằm ngay trước con trỏ (dán nhiều ký hiệu một lần thì chỉ ký hiệu cuối được đổi).
- **Kiểm (chưa chạy):** `e2e/y-kien-22.spec.ts`: sửa kiểm 0.7.32 (nền ô số = màu chữ, không còn = màu chủ đạo); thêm 3 kiểm: 3 nút (số tự tăng, bôi đen, Ctrl Z), nhãn đổi theo màu chữ và chữ trong ô tương phản, `insertText` cả cụm `[3]` `[T4]` `(c)` và Backspace trả chữ thô.
- **Tự quyết (chờ duyệt):** (1) Dán nhiều ký hiệu một lần chỉ đổi ký hiệu cuối; lý do: đơn giản, khớp "ngay trước con trỏ". (2) Chữ trong ô chọn giữa giấy và mực của theme (`paper`, `ink`), không dùng mã màu cứng. (3) Bộ gõ gán `[` `]` thành ơ, ư thì không có `]` để nhận; người dùng dùng nút. (4) Chưa nối vào Hình / Card / Quiz Card (như cũ).
- **Kết quả chạy test (18/11/2026):** lần 1 đỏ 2 ca (đơn vị 448/449, trình duyệt 475/476). (1) `tokens.test.ts`: `RichText.tsx` còn chuỗi dạng hàm màu `rgb(...)` (trong mã đọc màu và trong chú thích): viết lại không dùng chuỗi đó. (2) Kiểm mới "nhãn đổi theo màu chữ": Chrome không tô màu vào nhãn (khối không sửa được) khi bôi màu; sửa ở `richEdit.ts`: `colorChips` bọc từng nhãn trong vùng bôi bằng thẻ màu, `uncolorChips` tháo khi "Bỏ định dạng". Lần 2 xanh: đơn vị 449/449, trình duyệt 476/476, `tsc` sạch. Hai sửa này làm sau lệnh "chạy test", chưa đổi số phiên bản (vẫn `0.7.35`).
- **Kiểm tay (18/11/2026):** người dùng báo "ok rồi": ký hiệu tắt 0.7.35 đạt. Các "Tự quyết" (1)–(4) của đợt này coi như được chấp nhận theo đề xuất.
- Phiên bản: `0.7.35`.

## Sửa đặc tả bản 2.2 (phiên 23, 18/11/2026; lệnh "cho sửa đặc tả"; chỉ tài liệu, chưa code, chưa đổi phiên bản)
- Áp vào `SPEC.md` (nay **bản 2.2**) cả ba nhóm: đề nghị 0.7.23 (§2.6 `slideshow`, §8.4.1 mục 16 thứ tự nút quick menu Hình / Text, §6.11 khung nổi không có ✕ riêng, §5.1 `options[].crop` và bỏ mục Trạng thái), đề nghị 0.7.24 (§6.12 vùng soạn liền mạch, "Mở trong app"), và đề nghị mới bên dưới. Thêm mục 18 vào danh sách nghiệm thu.
- **Đề nghị mới: ký hiệu tắt (từ kiểm tay 0.7.32, ảnh chụp người dùng gửi):** §8.4.1 mục 3 và §3 "Ký hiệu tắt": (1) thanh định dạng của Text / Nút có 3 nút chèn nhãn (ô số, Task, (a)); bấm chèn tại con trỏ, bôi đen thì chữ thành nội dung nhãn; số tự tăng (ô số 1, 2, 3…; Task n; chữ cái a, b, c…). (2) Màu nhãn theo màu chữ (nền ô số / Task = màu chữ, chữ trong ô tương phản; ô đáp án viền + chữ theo màu chữ; đổi màu chữ thì nhãn đổi theo; bỏ màu chủ đạo của theme). (3) Gõ tắt phải chạy cả khi chữ vào theo cụm (dán, bộ gõ tiếng Việt).
- **Tái hiện lỗi (bằng trình duyệt thật):** gõ từng phím `[1]`, `[T2]`, `(b)` đổi đúng; chèn cả cụm `[1]` một lần thì không đổi vì `autoTag` chỉ nhận sự kiện nhập đúng một ký tự `]` hoặc `)`. Kiểm tự động 0.7.32 chỉ kiểm đường gõ từng phím.
- **Chưa code.** Việc kế tiếp (lệnh "code", `0.7.35`): 3 nút trên thanh Text / Nút; nhãn theo màu chữ (`tagStyle` dùng `currentColor`, chữ tương phản tự tính); `autoTag` quét chữ trước con trỏ cho mọi kiểu nhập; sửa kiểm 0.7.32 và thêm kiểm dán / chèn cả cụm, kiểm đổi màu chữ. Tự quyết chờ duyệt: chữ trong ô số chuyển tối khi màu chữ quá nhạt (≥ 4,5 : 1); nút chỉ có ở Text và Nút.

## Duyệt đóng mốc 7 (phiên 23, 18/11/2026; lệnh "duyệt mốc 7"; chỉ tài liệu, chưa code, chưa đổi phiên bản)
- Người dùng duyệt đóng mốc 7. Duyệt các "Tự quyết" còn chờ của mốc 7 theo đề xuất trong từng mục: 0.7.10 (mục 2–10), 0.7.13 (8), đợt D–L (14), 0.7.23 (8), 0.7.24 (5), 0.7.25–0.7.27 (10), 0.7.28 (5), 0.7.32 (4).
- "Đề nghị sửa đặc tả" 0.7.23 và 0.7.24: đã duyệt; áp vào `SPEC.md` bản 2.2 ngày 18/11/2026 (xem mục "Sửa đặc tả bản 2.2").
- Chưa đóng, còn mở: 0.7.21 mục 16 (lỗi, chưa code); 6 việc kiểm tay của 0.7.32 (chưa có kết quả ghi lại).
- Mục chờ của mốc 0.6.x (0.6.16–0.6.19, kiểm tay lần 4) không thuộc mốc 7, giữ nguyên.
- Mốc 8 chưa bắt đầu; chờ lệnh "code".
- Phiên bản: `0.7.34` (không đổi). Test: không chạy.

## Đợt 0.7.34: bổ sung `TRANG-THAI.md` (phiên 23, 18/11/2026; lệnh "code"; CHƯA CHẠY TEST)
- `TRANG-THAI.md` liệt kê 6 việc kiểm tay của 0.7.32 kèm khung nhảy, và danh sách mục "Tự quyết" / "Đề nghị sửa đặc tả" đang chờ duyệt kèm số mục. Nới giới hạn kích thước từ 4 KB lên 6 KB (test `process.test.ts` và `CLAUDE.md`).
- Phiên bản: `0.7.33` → `0.7.34`. Test: chưa chạy.

## Đợt 0.7.33: tách trạng thái và lịch sử (phiên 23, 18/11/2026; lệnh "code"; CHƯA CHẠY TEST)
- Tạo `docs/TRANG-THAI.md` (tệp mở phiên, dưới 4 KB), đổi `docs/NHAT-KY.md` thành mục lục, chuyển toàn bộ lịch sử sang `docs/nhat-ky/LICH-SU.md` (git mv, nội dung giữ nguyên).
- Sửa `CLAUDE.md`: mở phiên chỉ đọc `TRANG-THAI.md`; so rev doc đợt dùng thử với `sinceRev` trước khi đọc `Y-KIEN-DUNG-THU.md`; đóng phiên ghi đè `TRANG-THAI.md`.
- Thêm `src/process.test.ts`: kiểm tệp trạng thái dưới 4 KB, phiên bản khớp `package.json`, có `sinceRev`.
- Phiên bản: `0.7.32` → `0.7.33`.
- Test: chưa chạy.

## Bàn giao phiên 22 (lưu trữ; đã thay bởi `TRANG-THAI.md`)
- **Phiên bản app:** `0.7.32` (ĐÃ CODE, ĐÃ CHẠY TEST 18/11/2026: đơn vị 445/445, trình duyệt 473/473; lần đầu đỏ 2 ca do lỗi bài kiểm mới, đã sửa và chạy lại đạt). Lần chạy test cũ (`0.7.31`): 439/439 và 465/465. `icon-note.spec.ts:43` không phải chập chờn mà là lỗi thật: ô "Kiểu khối" (`setKind` ở `DocEditor.tsx`) lấy khối từ state `cur` còn chậm sau lần bấm sang khối khác nên đổi nhầm khối; đã sửa để đọc thẳng vùng chọn (`selBlock()`).
- **Mốc:** 0–6 xong. Mốc 7 đang dở, sắp đóng (đợt 7.1–7.10, FreeQuiz `0.7.28`, Audio `0.7.29`). Lộ trình hệ thống mốc 8–17 **đã duyệt (18/11/2026)**; `SPEC.md` bản 2.0 và `KE-HOACH-DUNG.md` đã cập nhật.
- **Việc đã làm (phiên 22, 18/11/2026):** sửa lỗi thật `setKind` (`0.7.31`), kiểm xanh 439/439 và 465/465; người dùng kiểm tay FreeQuiz `0.7.28`, Audio `0.7.29`, hover loa và ảnh mẫu B2 (icon 4, 5): **"ổn"**; người dùng **duyệt lộ trình mốc 8–17** kể cả các mục "Tự quyết" ở mục D của đề xuất; đã áp mục C vào `SPEC.md` (bản 2.0: §0, §6.12, §10.3, §11.1, §13 mục 11–16, §14, §15–§20 mới) và thay mốc 8, 9 cũ của `KE-HOACH-DUNG.md` bằng mốc 8–17 (mốc 7 thêm phần "Đóng mốc"). Thu ý kiến từ doc "Ý kiến sau 0.7.31" (xem mục "Ý kiến phiên 22" bên dưới): 1 lỗi và 6 việc muốn làm; **chưa code**. **Đợt `0.7.32` (lệnh "code đi", phiên 22):** sửa lỗi khung nhảy; 6 việc của "Ý kiến phiên 22" (xem mục "Đợt 0.7.32" bên dưới).
- **Việc dở dang / bước kế tiếp:** (a) `0.7.32` đã xanh (còn hạn chế: ký hiệu tắt chỉ ở Text/Nút, chưa kéo cây vào Hình, con không co theo Hình; việc nhỏ: đồng bộ `QUICK-MENU.md`, `package-lock.json` còn 0.7.10); **chờ người dùng kiểm tay 6 việc** và duyệt các chỗ "Tự quyết" của đợt 0.7.32; (b) đóng mốc 7: duyệt các "Tự quyết" (0.7.21–0.7.31) và "Đề nghị sửa đặc tả" còn chờ của mốc 7 (hai kiểm chập chờn đã xong, kiểm tay đã ổn); (c) mốc 8 (nền hệ thống) bắt đầu sau khi chủ sản phẩm duyệt đóng mốc 7; (d) còn mở ở mục D của đề xuất (chốt khi tới mốc): D1 hay Postgres, chỉ tiêu mốc 9, ai nạp nội dung game, danh sách game đầu, nhà cung cấp giọng / AI; (e) worksheet: repo riêng, bàn sau.
- **Thảo luận chưa chốt (từ phiên 20):** Panel "Cơ bản ↔ Nâng cao" (tạm chưa động vào); bộ kiểu nền / viền / bóng; độ dài Panel cấp Quiz Card; Take note chèn ảnh; dịch vụ chế độ đọc (bậc 2). FreeQuiz chưa làm (theo thiết kế): kéo từ vào ô trống; đảo vị trí giữa các câu.
- **Git (đóng phiên 22, 18/11/2026):** đẩy nhánh `claude/peaceful-rubin-ijrqgo` và gộp `origin/main` (fast-forward). Phiên 21 trước đó dùng nhánh khác và gộp vào `origin/main` (fast-forward). Phiên sau lấy `origin/main`.
- **Đợt dùng thử theo đối tượng:** không đổi (doc gốc `QU5p…` rev 5675, checklist `Fj36…` rev 2174; xem `docs/Y-KIEN-DUNG-THU.md`).

## Đợt 0.7.32: ý kiến phiên 22 (lệnh "code đi"; ĐÃ CODE, ĐÃ CHẠY TEST: đơn vị 445/445, trình duyệt 473/473)
- **Lỗi khung nhảy:** `stage.css`: `.stage__sizer` có `overflow-clip-margin: 40px` lớn hơn lề 24 px của `.stage` nên khung chọn thò ra ngoài làm vùng cuộn giãn (thanh cuộn hiện / ẩn theo lần chọn, khung lệch ~7,5 px). Nay lề cắt = `var(--ui-space-5)` (đúng lề của `.stage`). Đã tái hiện bằng trình duyệt thật (thanh cuộn kiểu Windows) trước và sau sửa: scrollW 16 → 0, vị trí khung không đổi. Kiểm: `y-kien-22.spec.ts` mục 1.
- **Việc 2 (đổi tên):** menu Nút: "Note"; menu Quiz: "Vùng bấm"; nhãn kiểu đối tượng `hotspotQuiz` = "Vùng bấm" (`courseOps.ts`); mục chèn "Note" ở Panel Task; các kiểm cũ gọi menu cập nhật theo.
- **Việc 1 (FreeQuiz):** Panel: một hàng `pn-checks` hai ô tích (Nút làm lại, Ẩn đáp án); Quick menu: nút giữa thành `Câu x/y ▾` mở popover các câu + `+ Câu mới` (thêm câu Chọn một rồi chuyển tới câu đó, cuộn Panel tới câu); chưa có câu nào thì có nút `+ Câu mới`.
- **Việc 3 (ký hiệu tắt):** `[1]` → ô số, `[T1]` → ô "Task 1", `(a)` → chữ trong vòng tròn. `rich.ts` thêm `Run.tag` và thẻ `<span data-tag="box|task|ans">`; `RichText.tsx` `tagStyle` (chỉ token màu theme); `richEdit.ts` `autoTag` (đổi sau khi gõ `]` / `)` bằng `execCommand('insertHTML')`, Ctrl Z hoặc Backspace ngay sau đó hoàn tác), `undoAutoTag`; nối vào Text / Nút ở `ObjectView.tsx`. **Chưa nối** vào chữ trên Hình, Card và Quiz Card (sửa chữ ở đó dùng đường khác). Hình minh họa: `e2e/y-kien-22.spec.ts` kiểm tay chạy; chưa dựng ảnh chụp.
- **Việc 4 (trigger nhanh của Hình):** `quickItems.tsx` `imageTriggerItem`: Phóng to; Hình / Chữ tiếp theo (chỉ khi Hình có từ 2 hình); layer Bài học; + Trigger mới; gạch ngang; 3 trigger mới nhất của Hình (bấm để mở ở Panel). Bỏ "trình chiếu" và liệt kê layer Task khỏi popover này. `Choices` hỗ trợ dòng `sep`.
- **Việc 5 (bố cục mọi cấp Block):** `taskLayout.ts` các hàm nhận `blockId` tùy chọn; `taskOps.ts` `setRootLayout` / `swapPanes` nhận `blockId`; Panel Block (trong Task, trừ Block gốc) có mục "Bố cục Block"; Quick menu Block có nút `Bố cục ▾`.
- **Việc 6 (chế độ Block của Hình):** `config.blockMode`; `courseOps.isFrameImage`; `commands.setBlockMode`; quick menu nút "Block" và Panel công tắc "Block"; `ObjectView` vẽ các con (`parent` = Hình, `free`) trong khung Hình (phóng theo khi Hình phóng to vì nằm trong DOM của Hình); `Stage.findDrop`: kéo vào Hình đang bật chế độ thì thành con tự do (tô cả khung); bấm đúp con để chọn; dán khi đang chọn Hình ở chế độ Block thì vào khung; cây thanh bên hiện con. Tắt chế độ: con giữ nguyên.
- **Chưa làm / hạn chế:** kéo thả con trong cây thanh bên vào Hình; kích thước con không co theo khi đổi cỡ Hình (con tự do giữ `x, y` logic); chưa kiểm hồi quy các luật Task / Block với con của Hình ngoài kiểm mới.
- **Tự quyết (duyệt 18/11/2026: đóng mốc 7):** (1) mục 6 như đặc tả 2.1 (tắt giữ con; cờ chung; `formatVersion` giữ nguyên). (2) Mục 4: "Hình / Chữ tiếp theo" chỉ hiện khi Hình có ≥ 2 hình (một hình thì vô nghĩa). (3) Kiểm tra ký hiệu tắt chỉ ở Text / Nút (xem trên). (4) `.stage` không đổi lề; chỉ thu lề cắt của `.stage__sizer` (khung chọn xa hơn 24 px ngoài khung bài bị cắt).

## Ý kiến phiên 22 (18/11/2026, doc "Ý kiến sau 0.7.31"; ĐÃ ÁP vào `SPEC.md` bản 2.1 theo lệnh "sửa đặc tả"; CHƯA CODE)
Người dùng xác nhận: mục 1 (FreeQuiz, Audio, hover loa) và 2 (ảnh mẫu B2) đều "ổn"; duyệt lộ trình (đã áp, xem trên). Mục 5 (Block mọi cấp) và mục 6 (chế độ Block) là **hai việc riêng**.
### Lỗi
- **Khung nhảy khi chọn đối tượng thò ra ngoài khung bài.** Đã tái hiện bằng trình duyệt thật (thanh cuộn kiểu cổ điển như Windows): đối tượng vượt khung bài đủ xa thì khi chọn, khung chọn / tay nắm kéo dài vùng cuộn của `.stage` (`overflow: auto`) nên hiện thanh cuộn và màn thao tác lệch lên khoảng 7,5 px (canvas y 263 → 255,5); bỏ chọn thì lệch lại. Nguyên nhân: `overflow-clip-margin` của `.stage__sizer` không chặn phần mở rộng vùng cuộn. Hướng sửa (chờ lệnh "code"): không cho khung chọn nằm ngoài vùng cuộn của `.stage`, hoặc giữ chỗ thanh cuộn ổn định; kèm kiểm trình duyệt đo vị trí canvas trước / sau khi chọn.
### Việc muốn làm tiếp (người dùng nêu, kèm ảnh)
1. **FreeQuiz:** Quick menu dạng `< Câu x/y ▼ >` (bấm ra danh sách câu và nút "+ Câu mới"); Panel: "Nút làm lại" và "Ẩn đáp án" về dạng ô tick cùng hàng như "Ẩn lúc đầu · Khóa".
2. **Đổi tên:** menu Nút: "Icon Note" → "Note"; menu Quiz: "Quiz vùng bấm" → "Vùng bấm".
3. **Ký hiệu tắt trong Text:** Tiêu đề: ô chữ nhật bo góc màu chủ đạo theme chứa số hoặc "Task x"; Đáp án: chữ a, b, c… trong vòng tròn. Người dùng giao Claude **tự dựng hình minh họa và kiểm tra**; ký hiệu tắt cụ thể do Claude đề xuất.
4. **Quick menu Khối hình:** trên cùng các Quick Trigger (Phóng to, Hiện Hình/Chữ tiếp theo, Layer "Bài học", không liệt kê Task); kế đó "+ Trigger mới"; gạch ngang; dưới cùng tối đa 3 trigger mới nhất liên quan đến hình.
5. **Block trong Task:** block cấp nào cũng tạo được bố cục (hiện chỉ Block gốc).
6. **Chế độ Block cho Khối hình:** nút bật / tắt trong menu; bật thì đặt thêm hình, text, icon vào trong khung của khối hình hiện tại (áp mọi Hình 1, 2…); hình chính, hình thêm, icon thêm, text thêm đều hiển thị trong một khung block của hình chính; phóng to thì mọi đối tượng phóng theo, riêng hình chính vẫn thu phóng và kéo tâm như hiện tại. Cách xử lý khi tắt chế độ: người dùng để Claude đề xuất.
### Đã áp vào `SPEC.md` bản 2.1 (người dùng ra lệnh "sửa đặc tả" 18/11/2026) và các chỗ Claude tự quyết (chờ duyệt)
- **Mục 1:** §5.3 mới (FreeQuiz; gom nội dung hai đề nghị FreeQuiz cũ vốn đã code ở 0.7.25–0.7.28 và đã được người dùng kiểm tay) + Panel hàng ô tích + Quick menu `‹ Câu x/y ▼ ›`. **Tự quyết:** `‹` `›` đi câu trước / sau; bấm `Câu x/y ▼` mở danh sách câu và "+ Câu mới" ở cuối.
- **Mục 2:** §8.3: "Note", "Vùng bấm" (thêm FreeQuiz vào danh sách Quiz); §5.2. **Tự quyết:** chỉ đổi nhãn trên menu / Panel, thuật ngữ đặc tả và dữ liệu vẫn là Icon Note, Quiz vùng bấm.
- **Mục 3:** §8.5 (sau dòng "Về theme"): ký hiệu tắt. **Tự quyết:** `[1]`, `[T1]` → ô số / "Task 1"; `(a)` → chữ trong vòng tròn; thẻ `<span data-tag="box|task|ans">`; Ctrl Z / Backspace hoàn lại chữ thô. Hình minh họa tự dựng và kiểm khi code.
- **Mục 4:** §8.4.1 mục 15: popover trigger của Hình chia vùng. **Tự quyết:** "Tiếp theo" ở dòng 2 của người dùng được hiểu là "Hiện Hình / Chữ tiếp theo" (đã có ở vùng trên); layer Task thêm qua "+ Trigger mới".
- **Mục 5:** §6.5 và bảng Panel §8.5: mẫu bố cục áp vào mọi cấp Block trong Task.
- **Mục 6:** §3 (sau "Kiểu riêng từng khối"): chế độ Block của Hình. **Tự quyết (người dùng giao "tùy bạn"):** tắt chế độ thì các đối tượng đã thêm giữ nguyên, chỉ không thả thêm được; con là `parent` = Hình, `free: true`; cờ chung cho mọi Hình 1, 2…; `formatVersion` giữ nguyên (khóa mới tùy chọn, nới ràng buộc `parent` của schema).
- **§13 mục 17:** tiêu chí nghiệm thu bản 2.1. Còn **chưa đồng bộ** `docs/QUICK-MENU.md` (bản thảo) với mục 1, 4, 6: làm khi code.
- Chưa áp: các "Đề nghị sửa đặc tả (0.7.23)", "(0.7.24)" và "kéo trên màn thao tác" (vẫn chờ duyệt, xem các mục tương ứng).

## Phiên 21 (18/11/2026): lộ trình hệ thống (thảo luận; chưa code, chưa sửa `SPEC.md`)
### Đề nghị sửa đặc tả: lộ trình hệ thống mốc 8–17 (ĐÃ DUYỆT 18/11/2026, ĐÃ ÁP vào `SPEC.md` bản 2.0 và `KE-HOACH-DUNG.md`)
Chi tiết ở `docs/DE-XUAT-LO-TRINH-HE-THONG.md` (mục A: định hướng đã chốt; B: nội dung và tiêu chí hoàn thành từng mốc; C: các mục `SPEC.md` cần sửa, lên bản 2.0; D: việc còn mở). Tóm tắt: 7 đóng mốc → 8 Nền hệ thống → 9 Chuẩn hóa thao tác → 10 Thư viện mẫu và tài nguyên → 11 Máy chủ, trường, tài khoản → 12 Lớp học trực tiếp → 13 Báo cáo buổi dạy → 14 Ghi lớp học → 15 Giọng nói, AI → 16 Thư viện game → 17 Phân tích chất lượng.
Chủ sản phẩm chốt: học sinh mỗi em một máy; dạy có mạng; cả trường, thu tương tác + ghi âm giáo viên + chụp ảnh lớp, phân tích để sau; học sinh vào bằng mã lớp; ghi âm phục vụ cả giáo viên tự cải thiện và nhà trường đánh giá, trường lo thỏa thuận; máy chủ Cloudflare; lesson plan chung, giáo viên điều chỉnh trong Take note, không có bước duyệt bài. **Phạm vi chỉ là bài giảng trên lớp** (giáo viên và học sinh tương tác trực tiếp): không có bài tập về nhà, giao bài, học sinh tự học. Thanh công cụ giảng bài là lớp ngoài bài giảng, nối dữ liệu với bài và lớp (Trình chiếu + Quản lớp); tài nguyên của buổi hai loại (kèm bài / giáo viên tự thêm); bảng điểm gộp và tách theo hoạt động; worksheet bàn sau (repo riêng).

## Phiên 19 (17/11/2026): thiết kế Quiz Freedom (thảo luận; chưa code, chưa sửa `SPEC.md`)
Người dùng chốt: làm ngay, tính vào mốc 7; đủ 6 kiểu câu trong cùng đợt.

### Đề nghị sửa đặc tả: Quiz Freedom (§5.2, §3 Text, schema) (phần cốt lõi ĐÃ ÁP gọn vào `SPEC.md` §5.3 bản 2.1; chi tiết dữ liệu ở schema)
1. **Bản chất.** Freedom là loại Quiz đối tượng thứ 6 (`type: "freedom"`). Nó **không có khung, không có quy cách trình bày, không tự vẽ câu hỏi hay đáp án**. Người dùng tự dựng và xếp câu hỏi, đáp án bằng đối tượng thường; Freedom chỉ gắn tương tác lên các đối tượng đó: chọn, chấm, đánh dấu đúng / sai, đảo ngẫu nhiên, mở đáp án. Mọi câu hiện cùng lúc trên layer (không lật câu như Quiz Card). Giống Quiz vùng bấm (trỏ tới Hotspot có sẵn) nhưng trỏ tới đối tượng bất kỳ.
2. **Phần Freedom tự vẽ** (lấy token của Quiz Card, cùng cấp chữ / màu): lớp đánh dấu trên đối tượng đáp án (đang chọn, đúng, sai, ✓ ✗), nút Submit, icon mở đáp án, dòng phản hồi cạnh Submit; đường nối (Ghép cặp), số thứ tự (Sắp xếp).
3. **Đáp án được trỏ tới:** mọi đối tượng trong cùng layer **trừ Content Card, Quiz Card** (và trừ Quiz đối tượng khác). Có thể là:
   - **đối tượng lẻ**: bấm vào nó là tính, dù nó đứng riêng hay nằm trong nhóm / Block nào;
   - **nhóm**: ungroup thì đáp án mất; group lại cũng không khôi phục (id nhóm mới); chỉ Ctrl + Z khôi phục.
   - Ô chọn đáp án (dropdown ở Panel) hiện **cây nhóm** để chọn đích danh đối tượng con hoặc chọn cả nhóm. Trên canvas: bấm một lần chọn nhóm, bấm đúp vào trong.
4. **Sáu kiểu câu** (`questions[i].kind`):
   - **Chọn một** (`pickOne`), **Chọn nhiều** (`pickMany`): bấm đáp án để chọn / bỏ chọn.
   - **Điền** (`fill`): trỏ tới các **ô trống trong Text** (mục 7); người học gõ chữ, so với danh sách đáp án chấp nhận (tùy chọn phân biệt hoa / thường).
   - **Ghép cặp** (`match`): câu có vế trái và vế phải (đều là đối tượng); người học bấm một đối tượng vế trái rồi bấm một đối tượng vế phải → vẽ đường nối; bấm lại một đầu để gỡ. Không di chuyển đối tượng (giữ bố cục người soạn).
   - **Sắp xếp** (`order`): người học bấm lần lượt các đối tượng, mỗi lần bấm gắn số 1, 2, 3…; bấm lại để gỡ số (các số sau dồn lên). Thứ tự đúng = thứ tự khai báo ở Panel. Không di chuyển đối tượng.
   - **Phân loại** (`sort`): câu có **vùng đích** (đối tượng bất kỳ, ví dụ Hình, nhóm, Hotspot) và **vật** (đối tượng kéo được); người học kéo vật thả vào vùng, vật nằm lại tại chỗ thả (chỉ khi dạy; dữ liệu course không đổi). Đúng = mọi vật vào đúng vùng.
5. **Đảo ngẫu nhiên** (bật / tắt theo câu): **hoán đổi vị trí** các đối tượng đáp án **trong cùng câu** (đổi chỗ theo tâm đối tượng), mỗi lần vào layer / làm lại. Ghép cặp: đảo vế phải; Phân loại: đảo vật; không đảo vị trí giữa các câu.
6. **Submit** (`config.submit`):
   - **Theo câu** (`question`): mỗi câu một nút Submit nhỏ, mặc định ở góc dưới phải vùng bao các đáp án của câu, kéo được tới chỗ khác.
   - **Toàn trang** (`page`): một nút Submit ở góc dưới phải layer, chấm mọi câu.
   - Cạnh nút Submit có icon **mở đáp án** và (khi hết lượt / đúng) nút làm lại; phản hồi đúng / sai hiện cạnh nút. Lượt thử, điểm theo câu; toàn trang = tổng các câu. Phát `correct` / `wrong` / `complete` như Quiz Card. Trong Task: chỉ đúng / sai (§6.13).
7. **Ô trống trong Text** (dùng cho kiểu Điền): bôi một đoạn chữ trong Text → nút **"Thành ô trống"**; đoạn đó thành ô trống có id, chữ gốc là đáp án đầu tiên, thêm được đáp án chấp nhận khác ở Panel. Khi dạy hiện thành ô nhập (cỡ theo chữ gốc, chữ theo kiểu của Text). Chỉ gõ, chưa có kéo từ vào ô.
8. **Tạo Freedom:**
   - Cách 1: thanh công cụ / mục Quiz đối tượng → Freedom → Panel mục Câu, chọn đáp án bằng dropdown.
   - Cách 2: chọn sẵn nhiều đối tượng trên layer → nút **Freedom** trên Quick Menu (hoặc mục Quiz đối tượng): tạo **một câu Chọn một** chứa mọi đối tượng đang chọn (mỗi nhóm đang chọn là một đáp án), thứ tự theo vị trí (trên → dưới, trái → phải), chưa có đáp án đúng.
9. **Trigger trên đáp án:** trigger "khi bấm" của đối tượng chạy trước, sau đó mới chọn đáp án (bố trí trigger sai là việc của người soạn). Panel Freedom hiện dòng nhắc (không chặn) "Đáp án X có trigger khi bấm".
10. **Xóa đối tượng đang là đáp án:** hỏi xác nhận (§8.8), rồi gỡ khỏi câu. Đối tượng / nhóm bị mất (ungroup, xóa) thì câu bỏ tham chiếu đó.
11. **Phạm vi chưa làm:** kéo từ vào ô trống; đảo vị trí giữa các câu.

### Dữ liệu (đề xuất; đổi schema → `formatVersion` 8, hàm chuyển 7 → 8 không cần đổi dữ liệu cũ)
- `type` thêm `freedom`. `config`: `{ submit: "question" | "page", questions: [ { id, kind, shuffle, tries, points, btn?: {x, y}, … } ] }`. Vị trí nút Submit toàn trang = `x`, `y` của chính đối tượng Freedom.
- Tham chiếu đáp án `ref`: `{ obj: "<id>" }` hoặc `{ group: "<id nhóm>" }` hoặc (Điền) `{ obj: "<id Text>", blank: "<id ô trống>" }`.
- Theo kiểu: `pickOne` / `pickMany`: `options: [ref]`, `correct: [chỉ số]`; `fill`: `blanks: [ref]`; `match`: `left: [ref]`, `right: [ref]`, `pairs: [[i, j]]`; `order`: `items: [ref]` (thứ tự đúng); `sort`: `zones: [ref]`, `items: [ref]`, `answer: [chỉ số vùng của từng vật]`.
- Ô trống trong Text: lưu trong nội dung Text dạng đoạn đánh dấu có `id` và `answers`, `caseSensitive`.

### Đề nghị sửa đặc tả: kéo trên màn thao tác (§8.4; gộp vào lần code 1)
1. **Trong Task không bắt dính:** kéo đối tượng trên layer Task (kể cả "Tự do trong Block") **không bắt dính** mép / tâm đối tượng khác, không hít khoảng cách đều, không hiện vạch hướng dẫn. Việc kéo vào / ra Block (vạch chỉ chỗ thả) giữ nguyên. Layer thường giữ bắt dính như cũ. Không có phím gọi lại bắt dính (Ctrl đang là thêm vào vùng chọn, Alt là nhân đôi).
2. **Shift khi kéo dời:** giữ Shift thì đối tượng chỉ đi theo phương ngang hoặc dọc (phương dịch xa hơn); bấm / nhả Shift giữa chừng có tác dụng ngay; áp cả khi Alt + kéo. Shift + bấm không kéo vẫn là thêm / bớt vùng chọn. Áp mọi layer.

### Kế hoạch code (người dùng đồng ý hướng chia 3 lần; chờ lệnh "code")
- **Lần 1 `0.7.25`:** nền Freedom (type, schema, `formatVersion` 8, `freedomLogic.ts`, lệnh trong `commands.ts`, dọn tham chiếu khi xóa / ungroup) + Chọn một / Chọn nhiều đủ soạn và dạy (`runtime.ts`, `FreedomLayer.tsx`, Panel, thanh công cụ, Quick Menu, course thử nghiệm) + hai mục kéo ở trên.
- **Lần 2 `0.7.26`:** ô trống trong Text + kiểu Điền.
- **Lần 3 `0.7.27`:** Ghép cặp, Sắp xếp, Phân loại.
- Mỗi lần: kiểm đơn vị + `e2e/freedom.spec.ts` (viết, chưa chạy), tăng phiên bản, commit, dừng.

### Đề nghị sửa đặc tả: FreeQuiz (người dùng kiểm tay 18/11/2026; ĐÃ ÁP vào `SPEC.md` §5.3 bản 2.1; đã code ở 0.7.28)
Nguồn: doc kiểm tay "Kiểm thử tay Quiz Freedom (v0.7.27)" do người dùng nhập; các mục dưới chép đúng ý người dùng. Người dùng đã tick đạt toàn bộ mục A–I của checklist.
1. **Tên gọi:** đổi Freedom thành **FreeQuiz đồng bộ ở mọi nơi** (người dùng chốt "đổi luôn", 18/11/2026, sau khi giao tự quyết "miễn sao app vận hành tốt, nhất quán, ổn định"). Gồm:
   - **Dữ liệu:** `type` `"freedom"` → `"freequiz"`; tăng `formatVersion` lên 9; viết hàm chuyển 8 → 9 đổi `type` trong mọi layer (kể cả layer Task); cập nhật `course.schema.json`, `course-mau.json`, `course-thu-nghiem.json`.
   - **Mã:** đổi tên tệp `freedomLogic.ts` → `freeQuizLogic.ts`, `PanelFreedom.tsx` → `PanelFreeQuiz.tsx`, `FreedomLayer.tsx` → `FreeQuizLayer.tsx`, `e2e/freedom.spec.ts` → `e2e/freequiz.spec.ts`, kiểm đơn vị tương ứng (không trùng tên khi bỏ đuôi và hoa thường); đổi tên hàm, kiểu, `data-testid`, class CSS (~250 chỗ ở 24 tệp mã và kiểm).
   - **Giao diện:** mọi chữ "Freedom" hiện cho người dùng thành "FreeQuiz".
   - **Rủi ro cần kiểm khi "chạy test":** hàm chuyển 8 → 9 phải phủ cả layer Task và đối tượng lồng; thêm kiểm riêng cho hàm chuyển; soát chuỗi chữ (`data-testid`, CSS) dễ sót; sửa các kiểm đang chờ `formatVersion` 8.
   - Hạn: đi cùng lần "code" các việc FreeQuiz khác (tăng version, commit).
2. **Panel:** section "Quiz Freedom" đổi thành **Cấu hình**. Panel FreeQuiz gồm hai phần: **Cấu hình** và **Câu hỏi**.
   - **Cấu hình** gồm các hàng: Submit [Theo câu | Toàn trang]; Nút làm lại [tickbox, mặc định tick]; Ẩn đáp án [tickbox, mặc định tick]. Tick "Ẩn đáp án" là ẩn đáp án và **ẩn luôn biểu tượng bóng đèn** (người dùng xác nhận 18/11/2026). Mặc định tick nên bóng đèn mặc định ẩn (hiện nay mặc định hiện).
   - **Câu hỏi:** chi tiết từng câu; được phân vùng để di chuyển nhanh bằng mục Câu hỏi ở Quick Menu FreeQuiz.
   - Thu gọn ô chọn dạng bài sao cho mép trái ô bằng mép trái các ô "Theo câu", để mở rộng vùng text của Câu 1, Câu 2…
   - Chọn một và Chọn nhiều: đưa ô tích chọn sang **bên trái, trước đáp án**; chỉ cần ô tích, bỏ chữ "Đúng".
3. **Quick Menu FreeQuiz:** đổi mục "6 câu" thành kiểu **< Câu x/y >**. Danh sách nút: **< Câu x/y > [Panel]**, bỏ mục "Theo câu". Nút Panel: bấm để đưa phần câu liên quan lên trên trong Panel.
4. **Chọn một:** mặc định **luôn có nút Làm lại** sau mỗi lần Submit.
5. **Điền chỗ trống:** khi giảng bài (hoặc preview), ô nhập hiện cố định nên chữ nhập sai và dài bị che mất. Đề nghị ô nhập **co giãn theo chữ thực tế**; khi chưa có nội dung thì có **một độ rộng cố định** để nhìn đều và đẹp.
6. **Đáp án:** Text câu hỏi vẫn hiện trong dropdown (đối tượng đã được người dùng đặt tên nên dễ tìm; không lọc, không giấu). **Card được chọn làm đáp án, Quiz thì không** (người dùng trả lời 18/11/2026). Đổi mục 3 của "Đề nghị sửa đặc tả: Quiz Freedom" ("trừ Content Card, Quiz Card"): bỏ Content Card khỏi danh sách loại trừ. Cách hiểu của tôi: "Card" là Content Card; "Quiz" là Quiz Card và các Quiz đối tượng (pickOne, pickMany, dragDrop, textEntry, hotspotQuiz, freedom) vẫn bị loại. Người dùng xác nhận cách hiểu này (18/11/2026).
7. **Không đổi:** Panel "Cơ bản ↔ Nâng cao" tạm thời chưa động vào (người dùng 18/11/2026).
8. **Lỗi khác người dùng báo (chưa thuộc đặc tả FreeQuiz, chờ lệnh "code"):**
   - Hit điểm đối tượng trong khung nội dung: các đối tượng trong ô Task Tự do vẫn chưa bắt điểm với nhau được.
   - Nút Audio trong Task vẫn bị các khối khác che.

## Đợt 0.7.28: FreeQuiz (phiên 20, lệnh "làm hết các việc luôn trong đợt này"; ĐÃ CODE, ĐÃ CHẠY TEST 18/11/2026)
- **Đổi tên Freedom → FreeQuiz ở mọi nơi:** `type: "freequiz"`, `formatVersion` 9, hàm chuyển `v8to9` (`migrate.ts`: đổi mọi `type: "freedom"` trong cây dữ liệu, kể cả layer Task, mẫu, đối tượng lồng; không sửa dữ liệu đầu vào); schema, `course-mau.json`, `course-thu-nghiem.json` lên bản 9. Tệp: `freeQuizLogic.ts` (+ `.test.ts`), `FreeQuizLayer.tsx`, `PanelFreeQuiz.tsx`, `e2e/freequiz.spec.ts`; hàm / kiểu / `data-testid` / class (`freequiz-*`, `lt-freequiz`); chữ hiện "FreeQuiz".
- **Panel** (`PanelFreeQuiz.tsx`): hai mục **Cấu hình** (Submit Theo câu / Toàn trang; Nút làm lại [ô tích, mặc định tick]; Ẩn đáp án [ô tích, mặc định tick = không có bóng đèn]) và **Câu hỏi** (các câu, "+ Câu"). Đầu câu: "Câu n" ở cột nhãn, ô kiểu câu thẳng mép trái với ô "Theo câu" (`panel.css`). Chọn một / nhiều: ô tích đúng ở đầu dòng, bỏ chữ "Đúng".
- **Dữ liệu `config`:** thêm `retry` (vắng = true), `hideAnswer` (vắng = true); FreeQuiz mới ghi rõ cả hai.
- **Khi dạy** (`FreeQuizLayer.tsx`): nút Làm lại hiện sau mỗi lần Submit (đã Submit ít nhất một lần, kể cả sai còn lượt) khi `retry`; bóng đèn chỉ có khi tắt Ẩn đáp án. Ô Điền: chưa gõ giữ độ rộng gốc; gõ dài hơn thì ô trống trong Text giãn theo chữ (đo bằng phông của Text), chữ sau dồn theo, ô nhập không che chữ.
- **Quick Menu FreeQuiz:** `‹ Câu x/y ›` (đổi câu đang soạn, dùng `shown`) và nút **Panel** (đưa câu đó lên đầu Panel; chưa có câu thì tới "+ Câu"); bỏ mục "Theo câu". `revealInPanel` thêm tham số vị trí cuộn.
- **Đáp án:** Content Card chọn được; Quiz Card và Quiz đối tượng vẫn không (`canBeAnswer`).
- **Layer Task:** đối tượng tự do cùng Block bắt dính mép / tâm với nhau và với mép trong / tâm Block cha, có hít khoảng đều giữa chúng; không bắt vào khung, lề trang (`Stage.tsx`, `siblingLines`). Layer thường không đổi.
- **Nút Audio trong Task bị che:** sửa ở `0.7.29` (xem "Đợt 0.7.29").
- **Kiểm (đã chạy 18/11/2026, xanh trừ `icon-note`):** `freeQuizLogic.test.ts` (hàm chuyển 8 → 9, `canBeAnswer`, mặc định Cấu hình), `demo.test.ts` / `dongBo10.test.ts` (số bản 9), `e2e/freequiz.spec.ts` (Task bắt dính, Panel Cấu hình / Câu hỏi, bóng đèn, nút Làm lại, Quick Menu, Content Card). Build, typecheck, lint qua; đã mở app xem nhanh Panel / Quick Menu / màn dạy. Chạy test sửa: 2 kiểm đơn vị (`dungThu`, `lesson`) và 4 kiểm trình duyệt còn cứng số bản 8; kiểm Content Card / Quiz Card của FreeQuiz dựng card bằng thanh công cụ (dữ liệu card dựng bằng `addObjects` bị bỏ qua vì thiếu cấu trúc).

## Đợt 0.7.29: nút Audio bị che (phiên 20; ĐÃ CODE, ĐÃ CHẠY TEST 18/11/2026: đơn vị 439/439, trình duyệt 464/465, đỏ `icon-note.spec.ts:43` chập chờn)
- **Lỗi** (người dùng gửi ảnh: Task Tự do, 2 block nhỏ): bảng điều khiển (thanh thời gian, tạm dừng…) của đối tượng **Audio** đang phát bị khối đứng sau nó trong thứ tự vẽ che mất khi rê chuột. Nguyên nhân: Audio độc lập vẽ bảng (`.lt-actl`) ngay trong chính nó, chỉ nút loa ở góc Hình / Text mới có luật nâng lên lớp trên.
- **Sửa** (`lecture.css`): đối tượng đang chứa `.lt-actl` (Audio đang phát) và mọi Block chứa nó lên `z-index: 50` như luật có sẵn của nút loa. Người dùng đề xuất "khi nút mở thì mặc định cho nó lên trên" (làm theo).
- **Kiểm (viết, đã chạy riêng, xanh):** `e2e/audio-tren.spec.ts` (Audio đang phát, Hình đứng sau phủ vùng bảng: điểm giữa bảng thuộc bảng). Trước khi sửa kiểm đỏ.

## Tự quyết (0.7.28) (duyệt 18/11/2026: đóng mốc 7)
1. **Nút làm lại áp cho mọi kiểu câu** (người dùng nêu ở Chọn một; ô tích ở Cấu hình là chung). Hiện sau lần Submit đầu tiên, cả khi sai còn lượt; tắt ô thì không có nút Làm lại (kể cả khi hết lượt).
2. **Ẩn đáp án mặc định tick** nên FreeQuiz cũ (bản 8, chưa có `hideAnswer`) cũng mất bóng đèn sau khi chuyển; muốn có thì bỏ tick. Task "Hiện đáp án" vẫn hoạt động.
3. **Ô Điền giãn, không co:** khi gõ ngắn hơn chữ gốc, ô giữ độ rộng gốc (để các ô đều nhau); chỉ giãn khi chữ dài hơn.
4. **Bắt dính trong Task:** thay luật phiên 19 "Task không bắt dính" bằng "bắt dính giữa các đối tượng tự do cùng Block và Block cha" (người dùng báo "chưa bắt điểm với nhau được"); không bắt vào khung / lề trang vì Task nằm trong khung nội dung.
5. **Quick Menu:** bấm chữ "Câu x/y" cũng đưa câu lên đầu Panel (như nút Panel). Chuyển câu ở Quick Menu chưa tô sáng đáp án của câu đó trên màn thao tác.

## Đợt 0.7.25–0.7.27: Quiz Freedom và luật kéo mới (lệnh "code lần lượt tất cả các lần", phiên 19)
### Lần 1 `0.7.25` (ĐÃ CODE, CHƯA CHẠY TEST)
- **Dữ liệu:** `type: "freedom"`, `formatVersion` 8 (`v7to8` chỉ đổi số bản), `course.schema.json` (enum + mô tả `config`), `course-mau.json` / `course-thu-nghiem.json` lên bản 8.
- **Lõi `src/lecture/card/freedomLogic.ts`:** kiểu `FRef` / `FQuestion` / `FreedomConfig`; `freedomQuiz` đưa Freedom về mô hình chấm của Quiz (`QuizData`, id đáp án = khóa tham chiếu `obj` / `g:<nhóm>` / `obj#ô trống`) nên dùng lại lượt thử, điểm, sự kiện `correct` / `wrong` / `complete`, "Hiện đáp án" của Task. Đã viết sẵn ánh xạ cả 6 kiểu (Điền → `cloze`, Ghép cặp → `link`, Sắp xếp → kiểu mới `order`, Phân loại → `dnd-sort`); lần 1 chỉ mở Chọn một / Chọn nhiều ở Panel. `pruneFreedom` (bỏ tham chiếu đã mất), `freedomUsing` (hỏi trước khi xóa), `refsFromSelection` (Cách 2, thứ tự theo vị trí).
- **`quiz.ts`:** `Question.tries` / `shuffle` riêng từng câu; `QState.pick`; hành động `pick` và `reset` một câu; kiểu câu `order`.
- **Runtime:** bấm đối tượng (hoặc thành viên nhóm) là đáp án của câu chưa xong → trigger "khi bấm" chạy trước, rồi chọn (`freedomClick`); `handles` tính cả đáp án Freedom (con trỏ tay).
- **Vẽ (`FreedomLayer.tsx`):** đo khung đáp án trên DOM (đúng cả với đối tượng trong Block); đánh dấu chọn / đúng / sai / đáp án; đảo vị trí bằng thuộc tính `translate` (không đụng `transform`); nút Submit theo câu (góc dưới phải vùng đáp án, kéo được khi soạn) hoặc toàn trang (ở chỗ của đối tượng Freedom); icon mở đáp án (bóng đèn), làm lại khi xong, phản hồi cạnh nút (toàn trang: kèm điểm tổng). Khi soạn và đang chọn Freedom: viền nét đứt và nhãn "C1·A ✓" trên các đáp án.
- **Soạn:** thanh công cụ Quiz › Freedom (đang chọn đối tượng thì làm Cách 2); quick menu nhiều đối tượng có nút Freedom; quick menu Freedom (số câu → Panel, đổi cách Submit); Panel `PanelFreedom.tsx` (Submit, câu, kiểu câu, đáp án chọn từ danh sách có cây nhóm / Block, Đúng, đảo vị trí, lượt thử, điểm, nhắc trigger, nút Submit về chỗ mặc định). Xóa đáp án luôn hỏi (§8.8) rồi gỡ khỏi câu; mọi sửa layer (`editLayer`) dọn tham chiếu mất (bỏ nhóm thì đáp án nhóm mất, Ctrl Z khôi phục).
- **Kéo:** layer Task không bắt dính / không hít khoảng đều (vạch vào / ra Block giữ); Shift khi kéo khóa phương (mọi layer, cả Alt + kéo), đổi ngay khi bấm / nhả.
- **Course thử nghiệm:** scene "Quiz Freedom" (slide Chọn một / nhiều).
- **Kiểm (viết, chưa chạy):** `freedomLogic.test.ts`, thêm 1 kiểm ở `runtime.test.ts`, `quiz.test.ts` (kiểu `order`), `e2e/freedom.spec.ts`; sửa các kiểm đang chờ `formatVersion` 7 → 8.

### Lần 2 `0.7.26` (ĐÃ CODE, CHƯA CHẠY TEST)
- **Ô trống trong Text:** mô hình chữ có định dạng (`rich.ts`) thêm `Run.blank` / `Run.ans`, lưu `<span data-blank="id" data-ans="đáp án khác|…">chữ gốc</span>`; `RichText` vẽ `.lt-blank` (gạch chân nét đứt, nền nhạt theo màu chữ); sửa tại chỗ đọc lại được (`contentFromDom`). Thanh định dạng chữ có nút **"[ ]" (Ô trống)**: phần đang bôi thành ô trống (id ngẫu nhiên), bấm trong ô trống thì bỏ (`toggleBlank` ở `richEdit.ts`).
- **Kiểu Điền:** Panel thêm ô trống từ danh sách "Text › [chữ]" của layer, ô "Đáp án khác" (phân cách `|`, ghi vào `data-ans` của Text), Phân biệt hoa / thường; chấm bằng `cloze` (mỗi ô một chỗ trống, đáp án = chữ gốc + đáp án khác). Khi dạy: chữ gốc ẩn, ô nhập vẽ đè đúng chỗ, cùng cỡ chữ; Enter = Submit (theo câu); chấm xong ô đổi màu đúng / sai, hết lượt / mở đáp án thì hiện đáp án đầu. Xóa ô trống khỏi Text thì câu bỏ tham chiếu.
- **Course thử nghiệm:** slide "Freedom: Điền" (Submit toàn trang). **Kiểm (viết, chưa chạy):** `freedomLogic.test.ts` (ô trống, chấm Điền), `e2e/freedom.spec.ts` (nút "[ ]", Panel + dạy).

### Lần 3 `0.7.27` (ĐÃ CODE, CHƯA CHẠY TEST)
- **Ghép cặp:** khi dạy bấm vế trái (viền nét đứt = đang chờ) rồi vế phải → đường nối; bấm lại một đầu đã nối thì gỡ; một vế phải chỉ nối một vế trái (`matchClick`, hành động `pick`). Chấm xong đường nối đổi màu đúng / sai; mở đáp án / hết lượt thì vẽ đường đáp án nét đứt. Đảo vị trí: đổi chỗ vế phải. Panel: "+ Cặp: vế trái" rồi "Vế phải".
- **Sắp xếp:** bấm lần lượt gắn số 1, 2, 3…; bấm lại thì gỡ số (số sau dồn lên). Thứ tự đúng = thứ tự ở Panel (↑ ↓). Chấm xong số đổi màu; mở đáp án hiện số đúng ở đáp án đặt sai.
- **Phân loại:** khi dạy kéo vật (bắt `pointerdown` trên layer, chặn trước trình dạy) thả vào vùng; vật nằm lại chỗ thả (thuộc tính `translate`, dữ liệu course không đổi); vùng = vùng chứa tâm vật lúc thả, ngoài mọi vùng thì chưa trả lời. Làm lại thì vật về chỗ. Panel: "+ Vùng", "+ Vật kéo", ô "Vùng đúng" của từng vật (có "(không vùng nào)").
- **Course thử nghiệm:** slide "Freedom: Ghép cặp / Sắp xếp / Phân loại". **Kiểm (viết, chưa chạy):** `freedomLogic.test.ts`, `e2e/freedom.spec.ts`.

## Tự quyết (0.7.25–0.7.27) (duyệt 18/11/2026: đóng mốc 7)
1. Chấm Freedom bằng lõi Quiz có sẵn (đưa về `QuizData`), không viết bộ chấm riêng. Lý do: dùng lại lượt thử, điểm, sự kiện, "Hiện đáp án".
2. `btn` của câu lưu **độ lệch** so với chỗ mặc định (góc dưới phải vùng đáp án), không phải tọa độ tuyệt đối: đáp án dời thì nút đi theo. Panel có nút "Nút Submit về chỗ mặc định".
3. Freedom luôn vẽ trên các đối tượng khác của layer (`z-index` 1) để dấu đánh không bị che.
4. Đáp án là nhóm: viền đánh dấu bao cả nhóm (khung bao các thành viên).
5. Ghép cặp lưu `pairs: [{left, right}]` (mỗi vế trái một vế phải đúng), không tách `left` / `right` / `pairs` như đề xuất dữ liệu; chưa có vế phải gây nhiễu.
6. Lượt thử mặc định 2 / câu; Submit chỉ bật khi câu đã trả lời đủ.
7. Mở đáp án (bóng đèn) chỉ đổi cách hiện, không tính lượt; hết lượt thì đáp án tự hiện.
8. Ô trống: phân biệt hoa / thường đặt theo câu (không theo từng ô); ô nhập dùng phông của quiz, cỡ chữ theo Text; ô trống không có câu Điền nào dùng thì khi dạy vẫn hiện chữ gốc (có gạch chân nét đứt).
9. Phân loại: vật chưa đặt vùng đúng (`-1`) không kéo được và không tính khi chấm (chưa có vật gây nhiễu); thả vật ngoài mọi vùng = chưa trả lời vật đó (Submit còn tắt).
10. Đường nối Ghép cặp nối mép gần nhau của hai đối tượng, qua tâm theo chiều dọc.

## Đợt 0.7.24: vùng soạn liền mạch, liên kết bậc 1 (ĐÃ CODE, ĐÃ CHẠY TEST: XANH 415/415 và 445/445)
- **Vùng soạn liền mạch (`DocEditor.tsx`):** `<ol class="…__page" contentEditable>` là vùng sửa duy nhất của trang; khối chữ (`[data-block]`) chỉ còn là `div` thường; media, bảng, đường kẻ, khối gập là `li contentEditable={false}`, ô bảng và khối gập vẫn có vùng sửa lồng riêng. Khối đang gõ lấy từ `selectionchange` (không còn `onFocus` từng khối); chuyển sang khối khác thì `flushDirty` ghi nốt các khối gõ dở (`readDom`). Phím của cả trang ở `onPageKeyDown` (chỉ khi đích là chính vùng sửa): Enter ngắt khối, Backspace ở đầu khối luôn chặn rồi gộp lên khối trước (khối trước là media thì không làm gì, không xóa mất media), Delete ở cuối khối gộp khối chữ sau vào. `beforeinput` (gắn bằng `addEventListener`) chặn mặc định khi vùng bôi trải qua nhiều khối: Delete / gõ đè / dán / Enter làm ở mô hình bằng `replaceAcross` / `splitAcross`, có media nằm giữa thì hỏi xác nhận; con trỏ lọt ra ngoài khối chữ thì đưa về khối chữ cuối. Con trỏ đặt lại theo số ký tự (`placeCaretAt`).
- **Liên kết bậc 1 (`linkRead.ts`, `LinkView.tsx`):** `linkKind(href)`: `image` / `pdf` / `video` / `audio` theo đuôi tệp (mở bằng `<img>`, `<iframe …#toolbar=0>`, `<video>`, `<audio>`); `wiki` cho `*.wikipedia.org`, wikibooks, wiktionary, wikiversity, wikivoyage, wikinews (`/wiki/<bài>` hoặc `?title=`): tải `https://<host>/api/rest_v1/page/html/<bài>`, lọc bằng `cleanWikiHtml` (danh sách thẻ cho phép, bỏ điều hướng, hộp thông báo, nút sửa, tham khảo, mọi thuộc tính trừ `href` / `src` / `alt` / `colspan` / `rowspan`; liên kết mở cửa sổ mới); còn lại giữ khung nhúng `embedHref`.

## Tự quyết (0.7.24) (duyệt 18/11/2026: đóng mốc 7)
1. Trình soạn: Backspace ở đầu khối sau một khối media / bảng **không làm gì** (trước đây cũng không gộp); Delete ở cuối khối trước media không làm gì.
2. Vùng bôi xuyên khối có media / bảng ở giữa: hỏi xác nhận rồi xóa cả media (theo SPEC §8.8).
3. Dán trên vùng bôi xuyên khối dùng chữ thường (`text/plain`); dán trong một khối vẫn theo mặc định của trình duyệt.
4. Gõ bằng bộ gõ có vùng tạm (IME) trên vùng bôi xuyên khối chưa được xử lý riêng.
5. Wikimedia: chỉ giữ chữ, bảng, ảnh; bỏ phần Tham khảo, hộp điều hướng. Lấy trực tiếp từ trình duyệt (API công khai), không qua máy chủ; lỗi mạng thì báo và còn nút "Mở cửa sổ mới". Chưa kiểm thật trên mạng (môi trường làm việc không có mạng tới Wikimedia).

## Đề nghị sửa đặc tả (0.7.24) (duyệt 18/11/2026 cùng đóng mốc 7; ĐÃ ÁP vào `SPEC.md` bản 2.2 ngày 18/11/2026 theo lệnh "sửa đặc tả")
- §6.12 trình soạn: cả trang là một vùng soạn liền mạch (bôi chọn, sao chép, xóa xuyên đoạn).
- §6.12 liên kết "Mở trong app": tệp trực tiếp mở bằng thẻ riêng; bài Wikimedia hiện nội dung lõi; trang khác nhúng như cũ.

## Đợt 0.7.23: ý kiến dùng thử 17/11/2026, checklist rev 2174 (ĐÃ CODE, ĐÃ CHẠY TEST cùng 0.7.24: XANH)
- **Hover loa (D2 / A5):** `AudioBadge.TopCtl` vẽ thanh điều khiển của nút loa bằng `createPortal` thẳng vào `.lt-frame` (z-index 1000, tọa độ logic của khung, lật / đẩy vào khi tràn). Hiện khi rê chuột / `:focus-visible` vào nút hoặc vào chính thanh (trễ 120 ms). Nút loa trong đối tượng, Audio độc lập (`.lt-actl`) và nút nghe trong card vẫn theo cách cũ.
- **Panel Quiz Card (C2):** `.pc-sub` (đầu cấp con: nút lùi, ‹ ›) `position: sticky; top: 0`; công tắc mục con của Nội dung chung có nút › giữ chỗ nên thẳng hàng; mục Trạng thái chỉ còn ở đối tượng khác, bỏ ở Quiz Card.
- **Panel Khối Hình (A2):** hàng "Ảnh" luôn có: chưa có ảnh thì nút Tải ảnh lên; có ảnh thì tên tệp + x (hỏi xác nhận), Phóng ảnh, Khung cắt. Ô Màu nền không còn "Tải ảnh lên".
- **Quick menu Hình (A1) và Text (A2):** `QuickCtx.max` (8 nút trên thanh cho Hình và Text). Hình: ‹ Hình x/y ▾ ›, Dạng, Tỉ lệ (icon mới `ratio`), Màu nền, Ảnh, Text, Audio, Nghe thử (nếu có), Trigger (icon tia sét), ⋯ (có Chỉnh khung ảnh). Trigger mở: Bấm để phóng to; Hình kế tiếp; trình chiếu (hai mục này tối màu khi chỉ có 1 hình); mở layer "…" (từng layer phụ); "+ Trigger mới (chỉnh ở Panel)". Text: Cỡ, Lề, Màu chữ, Khít cao, Audio, Nghe thử. Mục "Nghe thử" dùng icon ▶ (đang phát: ■).
- **Trình chiếu hình:** action trigger mới `slideshow` (Panel › Trigger: "Trình chiếu hình"); `RunState.zoomShow`; `ZoomView` nhận `thumbs` (thumbnail các hình ở dưới, bấm đổi hình đang xem).
- **Khung nổi trong Task (D4):** `FloatFrame` và `ZoomView` có `bounds` thì không còn ✕ riêng (ngoài Task vẫn có); ✕ của menu dọc (`lesson-close`) đóng khung nổi trên cùng trước (`closeFloatFirst`: quick, zoom, script, layer phụ), rồi mới đóng bài học; bấm vùng tối quanh ảnh phóng to (không kéo) cũng đóng; nút toàn màn hình giữ nguyên (đang toàn màn hình thì thu về khung).
- **Bộ màu (C1 / K4):** menu course hiện 3 ô màu gốc sau tên mỗi bộ (`MenuItem.swatches`).
- **Quiz Card nền đậm (C2):** `.lq button { color: inherit }` đè `.lq-opt` làm chữ đáp án thành màu chữ card (trắng trên ô trắng) khi xem trước; thêm `.lq .lq-opt, .lq .lq-icon { color: var(--lq-ink) }`. `resolveLook`: chữ trên màu nhấn không đạt 4,5 : 1 thì chọn `inkFor` trên chính màu nhấn (trước đây nút Submit trắng chữ trắng).
- **Khung ảnh đáp án (C2):** `QOption.crop` (+ `docs/schema/course.schema.json`); bấm đúp ảnh đáp án trên màn thao tác (hoặc nút "Chỉnh khung" ở bảng hình của đáp án) vào chế độ chỉnh khung với `part = opt:<id>`; kéo dời, cuộn phóng như ảnh câu hỏi.
- **Trình soạn (D4.1):** `--ne-bar` = 2 × (`LESSON_MENU_INSET` + `CONTROL_PX` / 2) × u: thanh soạn cao bằng hai lần khoảng tới tâm menu Task nên vùng tô mờ nằm giữa chiều cao thanh; `--ne-ctl` = 0,73 × `--ne-bar` (nút, icon to theo). Hộp chọn Đoạn / Tiêu đề 1–3 tự vẽ (`KindPick`) khi trong khung bài giảng (`prefix = lt-noteed`): rộng hơn, danh sách cùng cỡ chữ với ô đang hiện (`<select>` hệ thống vẽ danh sách cỡ thật, to hơn nhiều khi khung bị thu nhỏ). Trình soạn ở Panel giữ `<select>`.
- **Liên kết (D4.3c):** `embedHref` thêm Vimeo, Loom, Dailymotion, Spotify, SoundCloud, Figma, Canva (`/view`), Google Maps (`?q=` / `/maps/place/`), Google Forms (`viewform?embedded=true`).
- **Số phiên bản:** `package.json` `0.7.23`.

## Tự quyết (0.7.23) (duyệt 18/11/2026: đóng mốc 7)
1. Thanh hover nút loa vẽ trong `.lt-frame` bằng portal (không tạo lớp `.lt-top` riêng). Lý do: cùng hệ tọa độ logic, ít việc hơn. Chỉ áp cho nút loa trong đối tượng; Audio độc lập và card chưa chuyển.
2. Trình chiếu = khung phóng to hiện có kèm thumbnail (không có chế độ tự chạy). Lý do: đặc tả chưa nêu; giữ đơn giản.
3. Trigger của Hình là bật / tắt một trigger click không đích trên chính hình; "mở layer" thêm trigger `showLayer` (như "+ Trigger khi bấm" cũ) rồi mở Panel.
4. `QOption.crop` là trường tùy chọn thêm; không tăng `formatVersion` (dữ liệu cũ vẫn hợp lệ).
5. Quiz Card bỏ mục Trạng thái; Content Card và đối tượng khác giữ.
6. Nút X menu dọc đóng khung nổi trước khi đóng bài học; ở toàn màn hình khung nổi, menu bị che nên thu về khung (nút toàn màn hình hoặc Esc) rồi mới bấm ✕ menu.
7. Hộp chọn kiểu khối tự vẽ chỉ ở khung bài giảng.
8. Vùng soạn liền mạch (10c) chưa làm: xem "Chưa làm của đợt này".

## Đề nghị sửa đặc tả (0.7.23) (duyệt 18/11/2026 cùng đóng mốc 7; ĐÃ ÁP vào `SPEC.md` bản 2.2 ngày 18/11/2026 theo lệnh "sửa đặc tả")
- §8.4.1 quick menu Hình: thứ tự nút (‹ Hình x/y ▾ ›, Dạng, Tỉ lệ, Màu nền, Ảnh, Text, Audio, Nghe thử, Trigger, ⋯) và các lựa chọn của Trigger. Quick menu Text: Cỡ, Lề, Màu chữ, Khít cao, Audio, Nghe thử.
- §2.6 / §10: thêm action `slideshow` (trình chiếu hình trong khung nổi, có thumbnail).
- §6.11 khung nổi trong Task: không có ✕ riêng; đóng bằng ✕ menu dọc, bấm vùng tối, Esc; giữ nút toàn màn hình.
- §5.1 Quiz Card: đáp án ảnh có khung cắt riêng (`options[].crop`); bỏ mục Trạng thái ở Panel Quiz Card.
- §6.12 trình soạn: thanh cao theo menu Task; ghi rõ yêu cầu "một vùng soạn liền mạch" khi người dùng chốt làm.

## Đợt 0.7.21: giải pháp đồng bộ lần 10 (ĐÃ CODE, CHƯA CHẠY TEST)
Theo `docs/GIAI-PHAP-DONG-BO-10.md` (5 đợt, một lần "code"):
- **Đợt 1 (ô nhập, khoảng cách):** `NumberField` bỏ viền cụm tam giác, ô co theo số, đơn vị và nhãn X/Y/W/H đứng ngay sau số (phần trống sau số kéo ngang được); `TextField` có nút x xóa chữ; ô màu quick menu thành chữ nhật; bỏ dòng "Audio của …" và câu hướng dẫn ở mục Audio, Video; Ẩn lúc đầu / Khóa thẳng cột điều khiển; icon ↺ trước ô Xoay; khoảng hàng chuẩn sau nút rộng (`.pn-wide`) và trước hàng đứng sau phần con; quick menu Block luôn có "+ Cột" và "+ Hàng" (Block ngang "+ Hàng" / Block dọc "+ Cột" chuyển thành lưới 2 hàng / 2 cột, `flexToGrid`); mục sổ "Căn và chia đều" thành lưới icon; nút Nghe của Content Card đứng trước tiêu đề.
- **Đợt 2 (Hình / Text, `formatVersion` 6 → 7):** `Obj.looks[n]` (kiểu riêng khối n, đè lên `style`); `setStyle` ghi các khóa nền / viền / bo / bóng / độ đậm / cỡ / màu chữ / căn vào `looks[n]` khi đang hiện khối n > 1. Hình bỏ `kind` / `color` / `shape` riêng từng hình: có ảnh thì ảnh phủ, không có thì tô màu nền; dạng chung `img.shape`; bỏ ảnh mẫu (`SampleImage`). Hàm chuyển `imageFromV6`, `rootsFromV6` (`migrate.ts`); cập nhật `course.schema.json`, `course-mau.json`, `course-thu-nghiem.json`. Panel Hình: Định dạng = Dạng, Tỉ lệ; Nội dung = Khối 1, 2…, mục Nền (Màu nền có "Tải ảnh lên" trong bảng màu, hàng Ảnh có Phóng, Khung cắt, nút x hỏi xác nhận), Viền, Bo góc, Bóng, Độ đậm, "Đồng bộ với Khối 1"; Text khối n > 1 cũng có nút Đồng bộ. Thanh công cụ bỏ "Ảnh". Quick menu Hình: `< Hình x/y ▾ >` (danh sách có "+ Hình"), Màu nền, Tỉ lệ, Dạng, icon Ảnh, icon Text, Audio; Text: `< Text x/y ▾ >`. Kéo góc giữ tỉ lệ (trừ Line), kéo cạnh tự do (Hình khóa tỉ lệ thì về Tự do), Shift giữ tỉ lệ.
- **Đợt 3 (màu):** `speakerColors(theme, fill, playing)`: khối có màu nền thì nút loa lấy màu khối, icon / viền tương phản, bóng cùng sắc; đang phát đảo màu (bỏ nền đỏ); thanh hover theo màu viền của nút (`ctl`). Nút mặc định nền `card`, chữ / viền `ink`, không bóng, bo / viền theo công thức (`button.radius = "auto"`, `button.border`), sửa cả theme mặc định và `ocean.json`. Dấu Play đỏ chỉ đổi khi < 3 : 1. Card: `--lc-paper`, `--lc-line`, `--lc-muted`, `--lc-second`, `--lc-third`, `--lq-ink`, nút nghe (`--lc-aud-*`) tính từ nền card khi card có nền riêng (`subTone`, `mixHex` mới ở `autoColor.ts`). Menu Theme thêm "Bộ màu" (6 bộ + Tự chọn màu chủ đạo), `src/core/palette.ts` (`paletteTokens`, `seedFromPrimary`), lệnh `changePalette` (hỏi như đổi theme).
- **Đợt 4 (Quiz Card):** bỏ cấp Đáp án (bấm đáp án mở cấp Câu, cuộn và tô sáng hàng); Viền khung có ô màu (`look.lineColor`); Bóng 3 icon, bóng đặc có ô màu (`look.shadowColor`); danh mục Phần: Câu hỏi › Khung Hình, Nút Audio; Nội dung chung › Khung Hình, Nút Audio bật / tắt riêng (`parts.sharedImg`, `parts.sharedAud`); đáp án ảnh bám sát khung ô.
- **Đợt 5 (bài học, trình soạn):** `lesson.shell.pad` / `gap` (mặc định 20), Block gốc Task cách 4 cạnh khung `pad` (`taskRootBox`, `lessonRootBox`), panel Khung bài học có Lề, Khoảng hở; vùng menu Task tô mờ khi soạn. Nút loa đang phát / đang rê nằm trên mọi đối tượng. Trình soạn: bỏ nút Xong (Esc / bấm ra ngoài), thanh cao thêm 8, icon to hơn, danh sách Đoạn / Tiêu đề cùng cỡ; bảng chèn Ảnh / Audio / Video neo dưới nút, [Tải lên] [Link]; Dropdown ngoài trang là một dòng, bấm mở bảng nhỏ để sửa; cách mở liên kết 3 icon, mặc định cửa sổ mới; Take note và soạn tại chỗ bọc `DocLinkHost` (Ctrl + bấm); link YouTube / Google tự đổi sang dạng nhúng (`embedHref`); nút "Mở cửa sổ mới" nổi rõ. Khung nổi Video theo tỉ lệ thật của video.

## Tự quyết (0.7.21) (duyệt 17/11/2026: 1–10 theo đề xuất)
1. Kiểu riêng khối: Khối 1 ghi vào `style` (kiểu chung); khối n > 1 ghi vào `looks[n]`, khóa nào chưa chỉnh thì theo Khối 1. Khối mới không chép kiểu mà theo Khối 1 cho tới khi chỉnh riêng; "Đồng bộ với Khối 1" xóa chỉnh riêng (nền, viền, bo, bóng, độ đậm) để theo lại Khối 1. Lý do: đơn giản, không phải chép 6 thông số mỗi lần thêm khối, dữ liệu cũ không cần chép kiểu ra từng khối.
2. Khối có ảnh vẫn giữ màu nền (dưới ảnh); bỏ ảnh thì khối hiện lại màu nền.
3. Chọn nhiều Hình: phần Nền chỉnh chung ở mục Định dạng (vì Nội dung chỉ có khi chọn một).
4. "+ Hàng" / "+ Cột" thành lưới: ô mới là Block trống, cỡ lấp đầy; Block có hơn 12 con hoặc không có con thì nút mờ đi (không ẩn).
5. Bộ màu: ghi đè token màu của theme course và lưu tên bộ ở `theme.palette`; "Mặc định" lấy đúng màu của theme mặc định; "Tự chọn màu chủ đạo" sinh màu phụ / nhấn bằng xoay sắc độ 150° / 40°. Màu thưởng, đúng, sai giữ cố định (đã kiểm 4,5 : 1).
6. Card chỉ tính màu phụ từ nền khi nền card khác nền thẻ của theme (card trắng mặc định giữ nguyên như cũ). Nút nghe trong card theo luật nút loa (card nền trắng thì nút trắng, icon đen).
7. Thanh hover nút loa nằm trên cùng bằng cách đưa đối tượng mang nút (và các Block chứa nó) lên lớp trên cùng khi đang phát / rê chuột, không dùng portal.
8. Liên kết chưa đặt cách mở = mở cửa sổ mới (kể cả liên kết cũ đang "hỏi" mặc định); muốn hỏi thì đặt icon "?".
9. Vùng menu Task khi soạn: dải tô mờ rộng 3 nút ở góc phải trên khung.
10. Esc thoát soạn tại chỗ: rời ô đang gõ trước (để lưu) rồi đóng.

### Chốt 6 việc làm chưa trọn của 0.7.21 (Claude tự quyết theo lệnh người dùng, 17/11/2026; ĐÃ CODE ở `0.7.22`, đã chạy test xanh; duyệt 17/11/2026: 11–15 theo đề xuất; 16 là lỗi còn mở, xem Bàn giao)
Cách làm ở `0.7.22`: (11) `useOptAuto` (`card/kit.tsx`) đo `.lq-opt` khi vẽ, lấy cạnh ngắn nhỏ nhất của các ô (làm tròn bậc 4 px), đặt `--lq-opt-border` / `--lq-opt-radius`; áp cho Quiz Card và Quiz đối tượng. Ô đáp án hiện không có bóng nên chưa dùng `autoShadowScale`. (12) `tokensScan.test.ts` vốn đã quét mã màu (#, rgb, hsl) trong mọi CSS của `src/lecture`; thêm ca quét tên màu cố định (white, black…) ở thuộc tính màu. Không tìm thấy chỗ nào phải sửa. (13) `--lc-aud-ctl` (= `speakerColors(...).ctl`, cùng nguồn với nút loa ngoài slide; dùng `ctl` thay `--lc-aud-line` vì `ctl` đã bảo đảm ≥ 3 : 1) truyền vào `AudioCtlBar` của nút nghe trong card. (14) `lookVars`: "Không nền" + đã chọn nền đáp án thì nút nghe, nền phụ, màu phụ / nhấn theo nền đáp án; chữ mờ và viền vẫn theo theme vì nằm thẳng trên nền slide. (15) Khung nổi Video đã co theo tỉ lệ thật từ `0.7.21`; `0.7.22` bỏ nền riêng của khung video (`FloatFrame bare`) để không còn viền tối quanh hình. (16) Không code.
11. **Viền, bo, bóng của ô đáp án:** tính theo cạnh ngắn của chính ô (thường là chiều cao ô, đo khi vẽ) bằng công thức chung (`autoBorder`, `autoRadius`, `autoShadowScale`); chỉ áp khi người soạn chưa chỉnh tay `optBorder` / `optRadius`. Khung card giữ cách tính hiện nay.
12. **Rà mã màu cố định:** mở rộng `tokensScan.test.ts` quét cả `lecture.css`, `card.css`, `quiz.css`; chỗ nào còn màu cố định thì đổi sang token hoặc luật màu. Ngoại lệ (màu thưởng / đúng / sai cố định trong `palette.ts`, nằm ở `src/core`) ghi rõ trong tệp kiểm.
13. **Thanh hover của nút nghe trong Card:** lấy màu `--lc-aud-line` (đã tính theo nền card), truyền vào `AudioCtlBar` như nút loa ngoài slide.
14. **Nguồn màu của Quiz Card:** card có nền → theo nền card (đã làm); card "Không nền" → nút nghe và màu phụ theo màu nền đáp án nếu đã chọn riêng; không có thì theo theme. Không thêm lựa chọn mới.
15. **Khung nổi Video trong khung bài học:** khung nổi co đúng bằng khung video (tỉ lệ thật, nằm giữa khung bài học), nền tối phủ phần còn lại của khung bài học như các khung nổi khác. Không cắt hình, không còn "khung" rỗng quanh video.
16. **Thanh hover nút loa bị che:** giữ cách đưa đối tượng lên lớp trên cùng; nếu kiểm tay còn bị che (do Block có hiệu ứng / độ mờ tạo lớp riêng) thì chuyển sang vẽ thanh ở lớp riêng trên cùng khung slide.

## Đề nghị sửa đặc tả (0.7.21) (người dùng cho phép sửa 17/11/2026; ĐÃ ÁP vào `SPEC.md` bản 1.11)
- §3 Hình / Text: kiểu riêng từng khối (`looks`), gộp Màu đặc / Ảnh (có ảnh thì phủ, không thì màu nền), dạng chung, bỏ ảnh mẫu, bỏ nút Ảnh trên thanh công cụ; nút Đồng bộ với Khối 1.
- §8 Kéo đổi cỡ: góc giữ tỉ lệ, cạnh tự do.
- §10.2 Nút loa: màu theo nền khối, đang phát đảo màu (thay luật "một kiểu cho cả slide" và nền đỏ).
- §3 Nút: mặc định nền trắng, chữ / viền đen, không bóng, bo / viền theo công thức.
- §7 Theme: mục Bộ màu (6 bộ + tự chọn).
- §4.3 / §5 Card, Quiz Card: màu phụ tính từ nền card; bỏ cấp Đáp án; viền có màu; bóng 3 kiểu có màu; Nội dung chung có 2 mục con bật / tắt.
- §6.3 / §6.5 Khung bài học: lề 4 cạnh và khoảng hở (mặc định 20), menu Task nổi đè góc.
- §6.12 Trình soạn: bỏ nút Xong; Dropdown soạn trong bảng nhỏ; bảng chèn media nhỏ; liên kết mặc định mở cửa sổ mới, link nhúng được tự đổi dạng.

## Đợt 0.7.14–0.7.19: ý kiến dùng thử nhóm D–L (ĐÃ CODE, CHƯA CHẠY TEST)
Kế hoạch: `docs/KE-HOACH-DOT-D-L.md`. Đề xuất: `docs/DE-XUAT-GIAI-PHAP-D-L.md`. Mục kiểm tay: cuối `docs/Y-KIEN-NHOM-D-J.md`.

| Bản | Commit | Nội dung | Tệp chính |
|---|---|---|---|
| 0.7.14 | `5d040c9` | Thanh bên: thả theo ba vùng (trước / vào trong Block / sau), `dropInTree`; Dán theo đích; tay nắm chia hai nửa; dấu đầu dòng trong trình soạn | `Sidebar.tsx`, `commands.ts`, `DocEditor.tsx` |
| 0.7.15 | `7a5bdc8` | Khung bài học: lề 30, cột 80, hở 30; menu Task trong khung; bỏ tên bài; Block gốc chừa dải menu Task (`taskRootBox`); khung nổi bằng khung bài học | `lessonLayout.ts`, `LessonView.tsx`, `courseOps.ts` |
| 0.7.16 | `ccc2fa2` | Trình soạn: thanh một hàng, khối gập, chip ngày, ảnh theo chiều cao và căn | `DocEditor.tsx`, `doc.ts`, `rich.ts` |
| 0.7.17 | `43bce38` | Quick menu Task; lưới chọn mẫu Task; âm đúng / sai (`sfx.ts`); **formatVersion 6** | `quickItems.tsx`, `TaskTemplateGrid.tsx`, `migrate.ts` |
| 0.7.18 | `d7f63db` | Hỏi khi đổi theme; nút loa một kiểu; bảng token; quét mã màu | `commands.ts`, `theme.ts` |
| 0.7.19 | (commit này) | Đồng bộ cỡ chữ trong Block; bóng theo kích thước; viền / bóng suy từ nền; bảng màu chủ đạo; mở link trong app | `autoColor.ts`, `autoStyle.ts`, `style.ts`, `LinkView.tsx` |

**Đổi cấu trúc dữ liệu (0.7.17):** `formatVersion` 5 → 6. `quiz.feedback.sound` (bật / tắt) thay bằng `feedback.soundCorrect`, `feedback.soundWrong` (`theme` | `off` | `sfx:<tên>` | `asset:<id>`; vắng mặt = theo theme). Hàm chuyển `v5to6` (`sound: false` → cả hai `off`; `sound: true` → bỏ khóa). Schema, `course-mau.json`, `course-thu-nghiem.json` đã nâng. Thêm khóa không đổi số bản (thẻ lạ được bỏ qua): trong chuỗi nội dung có `<details>`, `<time datetime>`, `data-h`, `data-crop` của `<figure>`, `data-open` của `<a>`. Token theme mới: `quiz.soundCorrect`, `quiz.soundWrong` (không tăng `version` của theme có sẵn để khỏi hỏi "Cập nhật theme"; thiếu thì dùng mặc định của app).

## Tự quyết (đợt D–L) (duyệt 18/11/2026: đóng mốc 7; mục 7 đã bị thay bởi đề nghị 0.7.21 §10.2)
1. **Đường kẻ giữ lại trên thanh trình soạn** (0.7.16). Danh sách người dùng nêu không có Đường kẻ; bỏ thì mất tính năng đang dùng. Đặt cuối thanh.
2. **Block gốc chừa dải 88 ở trên** (0.7.15) bằng cách đặt hình học Block gốc = khung trừ dải (`taskRootBox`), qua đúng chỗ đồng bộ sẵn có (`syncTaskRoots`), không thêm lề lúc vẽ. Task cũ giữ nguyên cho tới khi khung bài học được đặt lại (không sửa ngầm dữ liệu).
3. **Hai cột menu cùng cỡ nút 68** (trước đây nút số 61) để từng hàng nút thẳng nhau.
4. **Nút ✕ cách mép trên khung 20** (theo "mép trên bằng mép trên menu Task"); khung đặt thấp làm ✕ chạm cột số thì cột số lùi xuống dưới ✕.
5. **Chiều cao ảnh lưu theo phần trăm bề rộng trang** (`data-h` 10–200) thay vì px, để ảnh giữ đúng tỉ lệ ở cả Panel lẫn khung bài học.
6. **Khối gập có nội dung là một vùng chữ** (nhiều dòng, có định dạng trong dòng), chưa chứa khối khác (ảnh, bảng).
7. **Nút loa một kiểu theo theme** (so với nền slide của theme `paper`), không tính riêng từng slide: vì phần vẽ đối tượng không biết nền của slide; kết quả đồng nhất cho cả course.
8. **Âm phản hồi tạo bằng máy** (WebAudio, 5 âm chúc mừng, 3 âm sai), không dùng tệp âm, để không có vấn đề bản quyền và không làm nặng app.
9. **Viền và bóng suy từ màu nền chỉ áp khi khối có màu nền chỉnh riêng** và chưa chọn màu viền / bóng. Khối theo theme giữ màu viền của theme. Đây là thay đổi hiển thị với course cũ có khối tô màu riêng và bật viền.
10. **Bóng theo kích thước áp cho mọi đối tượng có bóng** (hệ số theo cạnh ngắn, 0,5–2). Thay đổi hiển thị với course cũ.
11. **Vai trò chữ suy từ cỡ đang dùng** (L, XL = tiêu đề), chưa có ô chọn vai trò riêng; chữ trong card chưa tham gia (ghi ở `docs/LUAT-THIET-KE.md` mục "Chưa làm").
12. **Mở link trong app chỉ áp cho Lesson plan khi xem** (khung bài học). Take note khi dạy là vùng đang soạn nên bấm link để sửa chữ; Note của Icon Note giữ mở tab mới.
13. **Khung mở link và menu chọn cách mở vẽ ở cấp màn hình** (cỡ chữ cố định 15 px, màu lấy từ token theme) vì phải phủ ra ngoài khung bài học khi toàn màn hình.
14. **Chưa làm của kế hoạch:** rà thêm dấu ↺ từng ô ở Panel (đợt 5); giới hạn 3 sắc chính mỗi slide và ô đổi màu chủ đạo trong app (đợt 6); theme mẫu thứ ba (đã chốt để sau); chuẩn bị nền cho `@` và Live Course (chỉ ghi ở đề xuất, chưa viết giao diện `PeopleSource`, `LiveSession`).

## Đề nghị sửa đặc tả (đợt D–L) (người dùng đồng ý nội dung 16/11/2026; người dùng cho phép sửa 17/11/2026; ĐÃ ÁP vào `SPEC.md` bản 1.11)
| Đặc tả | Đề nghị |
|---|---|
| §6.6 | Chọn mẫu Task bằng lưới ảnh thu nhỏ (Mẫu hệ thống, Mẫu của tôi) |
| §6.8 | Layer bài học: bỏ mục Bài (tên, nhãn). Lesson plan / Take note: thanh một hàng (xem §6.12) |
| §6.10 | Menu Task nằm trong khung nội dung, góc phải trên, cách 20; không hiện tên Task |
| §6.11 | Lề 30, cột menu 80, hở 30; trên / dưới 30; hai cột thẳng mép trên; ✕ cùng mép trên với menu Task; bỏ tên bài; Block gốc chừa dải menu Task; khung nổi trong Task mặc định bằng khung nội dung (thay "tối đa 80 %"); layer phụ tạo trong Task lấy khung bài học lúc tạo |
| §6.12 | Thanh cố định một hàng toàn icon, không có menu "+"; thêm khối gập và chip ngày; ảnh chỉnh chiều cao và căn trong khung; liên kết chọn mở trong app / cửa sổ mới (`data-open`) |
| §7.2 | Thêm `quiz.soundCorrect`, `quiz.soundWrong` |
| §7.3 | Đổi theme khi có chỉnh riêng thì hỏi (giữ / đưa tất cả về theme); giá trị suy ra thêm: viền và bóng theo màu nền chỉnh riêng, bóng theo kích thước |
| §8.1, §8.2 | Hai nửa thanh bên kéo chia lại được, nhớ tỉ lệ; kéo đối tượng vào / ra Block ở thanh bên |
| §8.4.1 | Quick menu của Task (5 nút và ⋯) |
| §8.6 | Luật đích của Dán: một Block đang chọn → vào cuối Block; một đối tượng đang chọn → ngay sau nó |
| §10.2 | Màu nút loa: một kiểu cho mọi nút (không theo nền từng đối tượng); âm phản hồi quiz theo `soundCorrect` / `soundWrong` |
| §2 / schema | `formatVersion` 6 |


## Đợt 0.7.13: đợt dùng thử theo đối tượng Nhóm 0, A, B, C (ĐÃ CODE, ĐÃ CHẠY TEST: XANH 364/364 và 411/411)
Theo `docs/KE-HOACH-DUNG-THU.md` (mã việc `0-01` … `C3-07`, 12 điểm ở mục 5 đã duyệt theo đề nghị). Đã làm:
- **Nền chung (đợt 1):** `NumberField` mới (nhãn ngắn và đơn vị trong ô, hai tam giác ▲▼ cuối ô, bấm giữ lặp, bỏ "↔"; áp mọi ô số); `CheckField`, `IconRow` dùng chung (`src/ui/fields.tsx`); Ẩn lúc đầu và Khóa là ô tích cùng một hàng; Viền / Bo góc có ô tích, số theo công thức (`src/core/autoStyle.ts`: bo = clamp(round(s × 0,12), 4, 48) ≤ s/2; viền = clamp(round(s/80), 2, 6)); màu bóng `style.shadowColor` (ô màu gọn cạnh nhóm Bóng); bắt dính 4 đường lề trang 30 (`snap.ts`); khoảng hở hàng `--ui-row-gap`; sửa tràn mép phải Panel.
- **Dữ liệu `formatVersion` 5:** schema thêm `style.shadowColor`, `style.fillImage`, `look.optFill/optBorder/optBorderColor/optRadius`; hàm chuyển 4 → 5 (`audiosFromV4`): bỏ luật "âm 1 dùng chung", điền âm 1 vào ô trống để bài cũ phát như trước. `course-mau.json`, `course-thu-nghiem.json` nâng lên bản 5.
- **Đối tượng đơn (đợt 2):** Text: `‹ Text x/y ›`, `[Text 1] × … [+ Text]` lên đầu mục, ô nhập, Audio của Text đang chọn, "Vị trí"; hàng Thứ tự / Thao tác bằng icon; quick menu Text = + Text / Text x/y, Cỡ, Căn (icon), Màu (ô màu hiện tại), Co khít, + Audio (còn lại vào ⋯). Hình: "Hình 1, Hình 2", Hình mới 4:3, quick menu icon hóa. Line: dày 1, thang 1–9. Audio / Video / Icon / Icon Note mới cỡ S; Video nền trắng viền đen, dấu Play đỏ; Icon tròn có viền và bóng như Audio; Icon chọn biểu tượng bằng ô sổ; Icon Note không có ô chọn biểu tượng, chữ khung nhỏ lùi thêm 2 bậc, nút chèn của trình soạn bằng icon SVG. Nút: S/M/L/XL đổi cả cỡ nút (240×72, 360×110, 480×144, 600×180) và cỡ chữ; Nền trên Màu chữ; Viền `[☐][số][màu]`, Bóng `[…][màu]`; quick menu icon hóa.
- **Block, Nhóm, Chọn nhiều (đợt 3):** 7 dạng Block (Trống, 1/2/3 cột, Lưới, Ảnh – Chữ, Danh sách); lề 0, khoảng cách 20 cho mọi Block mới (cả Block gốc Task mới); bỏ âm của Block; Nền Block có "Tải ảnh lên" (`style.fillImage`); quick menu Block = Hướng, Căn, + Cột / + Hàng, Khoảng cách (ô số + Đặt lại); Lưu vào Mẫu của tôi vào ⋯. Nhóm / nhiều đối tượng: Căn, Nhóm / Bỏ nhóm, Đồng dạng (`matchLook`), Đồng cỡ, Gói vào Block.
- **Card (đợt 4):** khung phần bật hiện khi soạn (SPEC 1.10 §4.3); Quiz Card "Nội dung chung" mặc định có khung hình; nút loa của card thẳng hàng với nhãn; cấp breadcrumb "Âm thanh" của card (`part = 'sound'`); kiểu ô đáp án Quiz Card tách khỏi khung card (biến `--lq-*`, mục Kiểu › Đáp án).
- **Quiz đối tượng (đợt 5):** khoảng cách mặc định 20; bảng chọn nội dung (Câu hỏi Text / Audio; Đáp án Ảnh / Video / Audio / None + Text, mặc định Ảnh + Text); nhập liệu câu hỏi + audio, mỗi đáp án chữ + tệp media + xóa; trình bày ảnh / video 4:3, audio nút M; kiểu đáp án (nền, viền, bo). Quiz cũ không có `optContent` vẫn vẽ như trước.
- **Kiểm:** kiểm đơn vị mới `src/core/autoStyle.test.ts`, `src/core/dungThu.test.ts`, `src/app/snap.test.ts`; kiểm trình duyệt mới `e2e/dung-thu-1.spec.ts`; sửa các ca cũ đổi tên (Text n, Hình n, 7 mẫu Block, bản dữ liệu 5, âm theo nội dung, quick menu mới). **Chạy test (16/11/2026):** đơn vị 364/364; trình duyệt lần đầu 391/411 (`dung-thu-1` đạt hết). 20 ca đỏ: (a) 12 ca do nút ▲▼ mang nhãn "<ô>: tăng" nên `getByLabel('<ô>')` khớp ba phần tử → **sửa mã** `src/ui/fields.tsx`: nút chỉ ghi "Tăng" / "Giảm" (nằm trong ô số, không lặp nhãn ô); (b) 8 ca test giả định giao diện cũ → sửa test theo ý mới: Icon / Icon Note mới 64, Video mới 114 × 64 (cỡ S), tiêu đề "Audio" (A1-02), Icon chọn bằng ô sổ "Biểu tượng" (A7-02), khung phần rỗng hiện khi soạn (SPEC 1.10 §4.3: `kiem-tay-4c`, `kiem-tay-6`), Block lề 0 (`m3-block`), "+ Text" trên Hình và Nền của Text nằm trong ⋯ (`quick-menu-2`). Chạy lại toàn bộ: 411/411.

## Tự quyết (0.7.13) (duyệt 18/11/2026: đóng mốc 7)
1. Ô số có nhãn dài (nhãn nằm đầu hàng) giữ một dải mảnh bên trái ô để kéo ngang đổi giá trị.
2. Màu bóng: bóng nhẹ (có nhòe) pha 35 % màu chọn; bóng đặc dùng nguyên màu.
3. Quick menu: các nút ngoài danh sách đã chốt (Sửa chữ, Nền, Căn dọc, nút riêng của loại khi chọn nhiều…) chỉ nằm trong ⋯ (cờ `more`).
4. Cỡ Nút S / L / XL: 240×72, 480×144, 600×180 (M giữ 360×110). Nút trong Block đang lấp đầy thì chỉ đổi cỡ chữ.
5. Đồng dạng lấy đối tượng chọn đầu làm mẫu; khóa mẫu đang theo theme thì đối tượng kia cũng về theme ở khóa đó; card và quiz bỏ qua.
6. Đáp án Video: bấm nút Play trong ô để phát / dừng, bấm chỗ khác chọn đáp án.
7. Mẫu Block "Hàng 2 ô", "Lưới 3 × 2" bỏ khỏi thực đơn nhưng mẫu cũ đã chèn vẫn giữ nguyên.
8. Block / đối tượng cũ giữ lề, khoảng cách, cỡ đang có; chỉ đối tượng mới theo mặc định mới (Q7).

## Đợt 0.7.10: mốc 7 · đợt 7.8 bố cục menu, 7.9 trình soạn, 7.10 soạn tại chỗ (ĐÃ CODE, ĐÃ CHẠY TEST: XANH 343/343 và 387/387)
Theo `SPEC.md` bản 1.9 (§6.11, §6.12, §13 mục 6c). `formatVersion` giữ 4: chỉ thêm khóa tùy chọn `lesson.shell.frame` (schema đã cập nhật) và thẻ mới trong chuỗi nội dung.

**Đợt 7.8 · bố cục menu (B2)**
1. `src/lecture/lessonLayout.ts` (mới): số đo menu theo mép slide, nhân theo tỉ lệ khung; lề `LESSON_MARGIN` trái 115, phải 130, trên 125, dưới 0 (trên khung 1920 × 1080); `clampLessonBox`, `inLessonSafe`.
2. `LessonShell` (`LessonView.tsx`) viết lại: hàng trên có tên bài + tên Task (trái), menu Task gồm lệnh của Task rồi Focus (phải), ✕ ở đầu cột phải; cột trái là viên chứa 2 icon Lesson plan (`book`), Take note (`note`), giữa chiều cao slide; cột phải là viên chứa nút số, dưới ✕. Nút lệnh là icon (`TaskCommand.icon`: Hiện đáp án `bulb`, Làm lại `replay`), có `aria-label`, `title` và chữ ẩn cho trình đọc màn hình (`.lt-sr`). Giữ nguyên các `data-testid` cũ; thêm `task-menu`. Bỏ thanh Task dưới khung.
3. Viền / nền khung: `lesson.shell.frame = { bg?, border? }` (nền mặc định bật; viền mặc định chỉ có khi Task chỉnh riêng `look.border`); công tắc ở Panel › Khung chung; `lesson-frame` có `data-bg`, `data-border`.
4. Vùng an toàn: `setLayerBox` đưa `box` của layer bài học vào vùng an toàn; course cũ có `box` lấn lề thì dữ liệu giữ nguyên, Panel báo và có nút "Đưa vào vùng an toàn".

**Đợt 7.9 · trình soạn dùng chung (B3)**
5. Định dạng lưu (`doc.ts`): thêm `<p data-todo="0|1">` (mục checklist), `<hr>`, `<table><tr><td>`, `data-w` của ảnh (20–100); thẻ lạ bỏ qua. `rich.ts`: liên kết `<a href>` (`safeHref`: chỉ http, https, mailto; gõ thiếu giao thức thì thêm https).
6. `DocEditor.tsx`: thanh cố định còn Kiểu khối (thêm Checklist), nút ảnh (`quickBar`), nút "+" mở menu (Đường kẻ, Bảng, các nút media khác); **thanh nổi** khi bôi chọn (đậm, nghiêng, gạch chân, màu, liên kết, bỏ liên kết), tự đặt dưới chữ khi sát mép trên và không tràn hai mép; ô checklist bấm đánh dấu, Enter tạo mục mới, Enter ở mục trống hoặc Backspace ở đầu mục thì về đoạn thường; bảng sửa từng ô, thêm / bớt hàng và cột cuối (tối đa 12 × 12); ảnh đổi độ rộng (Panel: thanh trượt; soạn tại chỗ: tay cầm kéo hoặc phím ← →).
7. Xóa khối (media, đường kẻ, bảng) và bớt hàng / cột đang có chữ đều hỏi: hộp hỏi của app ở Panel và màn thao tác; trong khung khi dạy (không có hộp hỏi) thì bấm lần hai mới xóa.
8. `DocContent` (`FloatView.tsx`) vẽ khối mới cho Lesson plan khi dạy và Note của Icon Note; liên kết mở tab mới (`rel="noopener noreferrer"`).

**Đợt 7.10 · soạn tại chỗ**
9. `src/app/infoEdit.ts` (mới): trạng thái "đang soạn tại chỗ" (không thuộc course); tự thoát khi rời layer bài học, chọn đối tượng, Xem trước. `openInfo` (dòng ở thanh bên, icon cột trái trên màn thao tác) bật chế độ này; bấm lại icon đang bật thì thoát. `escapeLevel`: Esc thoát soạn tại chỗ (Esc đầu rời vùng gõ).
10. `src/app/StageInfo.tsx` (mới): trình soạn phủ khung nội dung trên màn thao tác (lớp `lt-noteed`, token theme), có nút "Xong". Lesson plan đi qua `setLesson` / `importAsset` (hàm chỉnh sửa trung tâm); Take note qua `useTakeNote`. `PanelNote.tsx`: `AppDocEditor` + `DocSkin` dùng chung cho Panel và màn thao tác.
11. `useTakeNote`: các trình soạn mở cùng một ghi chú (Panel và tại chỗ) báo nhau khi lưu, không ghi đè bằng bản cũ.

- **Kiểm đã viết (CHƯA chạy):** `src/lecture/lessonLayout.test.ts` (6 ca), `doc.test.ts` (+7 ca), `rich.test.ts` (+2 ca); `e2e/m7-bo-cuc-soan.spec.ts` (8 ca: bố cục không chồng khung; course cũ lấn lề; viền / nền; thanh nổi và liên kết, chặn `javascript:`; checklist / đường kẻ / bảng và hoàn tác; độ rộng ảnh; soạn tại chỗ và thoát; Take note tại chỗ). Sửa ca cũ: `kiem-tay-5` (E2: màu chữ ở thanh nổi nên kiểm sau khi bôi chọn).
- **Đã chạy:** typecheck (`tsc -b`), lint (0 lỗi, 2 cảnh báo cũ), prettier, `npm run build`; chạy app bằng script chụp ảnh (không phải bộ kiểm): khi dạy, soạn tại chỗ, bảng, thanh nổi, Lesson plan khi dạy đều hiện, không lỗi console. **Chưa chạy vitest, Playwright.**
- **Rủi ro kiểm:** (a) ca cũ có thể đỏ ở chỗ: bấm Đậm / Nghiêng / màu trong Note mà **chưa bôi chọn chữ** (nút nay ở thanh nổi); so vị trí / màu nền của nút số, nút Lesson plan / Take note (nay trong viên, nền trong suốt); nút media `note-add-video` / `note-add-audio` nay trong menu "+" (ẩn cho tới khi bấm "+"; `setInputFiles` vẫn chạy); đổi `box` bài học ra ngoài vùng an toàn; bấm đối tượng trên màn thao tác ngay sau khi bấm dòng Lesson plan / Take note (khung đang bị trình soạn phủ); hai `takenote`/`note-add-image` trùng `data-testid` giữa Panel và trình soạn tại chỗ nếu ca không khoanh vùng. (b) ca mới: thanh nổi dựa vào `selectionchange`; gắn liên kết dựa vào `execCommand('createLink')`; hoàn tác bằng vòng lặp Ctrl Z ở ca 5; `canUndo` = false sau khi mở course mẫu ở ca 8; tên vai trò `radio` "Take note" ở Panel.

## Tự quyết (0.7.10) (duyệt 16/11/2026: mục 1; mục 2–10 duyệt 18/11/2026: đóng mốc 7)
1. **Một lệnh "code" cho cả ba đợt nên chỉ tăng một số phiên bản** (`0.7.10`), như 0.7.9.
2. **Tên bài và tên Task ở hàng trên, bên trái** (ảnh mẫu không có tên bài; tên Task trong ảnh nằm trong nội dung): giữ để giáo viên biết đang ở bài / Task nào và giữ `task-name`.
3. **Thứ tự menu Task:** Hiện đáp án, Làm lại, rồi Focus ở sát ✕. Menu Task và ✕ cùng một hàng (câu nhận xét bị cụt "đẩy lên cao bằng menu…" hiểu là cao bằng nút ✕).
4. **Cột trái và cột phải là "viên" nền màu menu, nút bên trong nền trong suốt** (theo ảnh mẫu); nút đang chọn tô màu chủ đạo. Cột phải căn giữa phần dưới ✕; nhiều Task quá thì cuộn.
5. **Lề dưới = 0** (ảnh mẫu khung chạm đáy); khung mặc định của bài học mới giữ 300 / 150 / 1320 / 780.
6. **Course cũ có khung lấn lề không bị sửa ngầm**; chỉ sửa khi người soạn đổi khung hoặc bấm "Đưa vào vùng an toàn".
7. **Viền khung:** bật thì dùng màu `line` của theme (Task có `look.border` thì theo Task); tắt hẳn (`border: false`) thì cả viền chỉnh riêng của Task cũng không vẽ. Nền tắt thì nền chỉnh riêng của Task cũng không vẽ.
8. **Checklist lưu mỗi mục một khối** (`<p data-todo>`), không phải một danh sách: đơn giản, Enter / Backspace như đoạn thường.
9. **Bảng chỉ thêm / bớt hàng, cột ở cuối**; ô không có định dạng riêng ngoài chữ trong dòng; tối đa 12 × 12.
10. **Khi dạy (Take note), xóa khối hỏi bằng bấm lần hai** vì trong khung bài giảng không có hộp hỏi của app.

## Phiên 16/11/2026 (phiên 11): đánh giá mốc 7, thiết kế đợt 7.8–7.10 (chỉ tài liệu, chưa code, chưa đổi phiên bản)
Người dùng nhận xét trên Claude Docs "Đánh giá mốc 7 và đề xuất điều chỉnh" (https://claude.ai/artifact/2fZaSzCTKgTPazEcKExVt3; bản `docs/DANH-GIA-MOC-7.md` chỉ là nháp cũ). Mới có B2 và B3; các mục còn lại chưa ghi nhận xét. **Sai sót trong doc:** B3 ghi "Take note chỉ chữ" là sai: `DocEditor` đã có tiêu đề, đoạn, danh sách, ảnh / video / audio, đậm / nghiêng / gạch chân / màu, dùng chung cho Note, Lesson plan, Take note.

### Đề nghị sửa đặc tả (đánh giá mốc 7; người dùng duyệt 16/11/2026; ĐÃ ÁP vào `SPEC.md` bản 1.9: §6.11 bố cục, §6.12 trình soạn và soạn tại chỗ, §8.5 hai dòng bảng Panel, §13 mục 6c, §14 `@học sinh`; chưa code)
1. **§6.11 bố cục menu khi dạy (B2):** menu neo vào mép slide theo lưới 1920×1080, không neo theo khung nội dung. Cột dọc trái = Lesson plan, Take note (icon). Cột dọc phải = nút số Task, ✕ (tắt layer bài học) thẳng hàng cột phải. Hàng trên = menu Task, chỉ Focus, Làm lại, Hiện đáp án (icon), đẩy cao hơn đầu cột phải. Khung nội dung ở giữa, có công tắc bật / tắt viền và nền. Khung chỉ kéo được trong vùng an toàn bên trong các lề. Thay hạn chế "khung sát mép thì hết chỗ".
2. **§6.12 trình soạn (B3):** Lesson plan và Take note soạn bằng Panel hoặc trực tiếp trên màn thao tác (chọn dòng ở thanh bên thì khung bài học chuyển sang soạn tại chỗ). Khi dạy: Take note soạn được, Lesson plan chỉ đọc. Cùng một trình soạn gồm thanh cố định ít nút (kiểu chữ, danh sách, ảnh), thanh nổi khi bôi chọn (đậm, nghiêng, gạch chân, màu, liên kết), menu "+" cho khối ít dùng.
3. **§3, §10.4:** Icon Note dùng chung trình soạn và khối mới. Khối mới: checklist, đường kẻ, bảng tối giản (thêm bớt hàng cột, không gộp ô), ảnh kéo chỉnh cỡ, liên kết.
4. **Để mốc sau:** `@học sinh` trong Take note (cần dữ liệu lớp, học sinh, tài liệu học sinh gửi; định dạng lưu được chừa chỗ để thêm sau).

### Tự quyết (đợt 7.8–7.10) (người dùng giao "tự quyết" 16/11/2026; người dùng duyệt cả 5 mục 16/11/2026)
1. **Bỏ khỏi trình soạn so với Claude Docs:** code block, chip ngày, gạch ngang, bình luận, emoji, "rộng trang". Giữ bảng (tối giản) và liên kết theo trả lời "có" của người dùng. Lý do: soạn ngắn trên khung nhỏ khi dạy; mỗi công cụ thêm là thêm mã phải kiểm.
2. **Không thêm thư viện soạn thảo**: mở rộng `DocEditor` hiện có (dự án không có thư viện nào; phương án đơn giản nhất). Bù lại phải tự làm bảng và chỉnh cỡ ảnh.
3. **Không tăng `formatVersion`** (giữ 4): nội dung vẫn là chuỗi `body` / `plan` với thẻ cố định, schema không đổi; Take note ở IndexedDB không có `formatVersion`. Rủi ro: bản app cũ đọc tệp có thẻ mới sẽ bỏ khối lạ; chấp nhận vì app chỉ có một dòng phiên bản. Đổi ý thì tăng lên 5 kèm hàm chuyển.
4. **Lề an toàn:** đo từ ảnh mẫu của người dùng, ước tính trên 1920×1080: trái ~115 px, phải ~130 px, trên ~125 px; đợt 7.8 đo lại chính xác và chỉnh khi duyệt.
5. **Phạm vi:** cả ba đợt nằm trong mốc 7 (B2 và B3 là nhận xét về chính mốc 7; bản rút gọn làm đợt 7.9 nhỏ). Mốc 7 chỉ đóng khi cả ba đợt xanh và người dùng duyệt.

### Kế hoạch (chờ lệnh "code" từng đợt)
- **Đợt 7.8 bố cục menu:** làm lại `LessonView.tsx` theo lưới mép slide, icon, lề an toàn, khóa kéo khung trong vùng an toàn ở trình soạn. Kiểm: khung sát mép vẫn đủ chỗ; viền / nền bật tắt; Focus, Làm lại, Hiện đáp án, ✕ như cũ.
- **Đợt 7.9 trình soạn:** thanh cố định, thanh nổi, menu "+", checklist, đường kẻ, bảng tối giản, liên kết, chỉnh cỡ ảnh. Kiểm: lưu rồi đọc lại đủ khối; dữ liệu cũ vẫn hiện; Note, Lesson plan, Take note cùng dùng được.
- **Đợt 7.10 soạn tại chỗ:** chọn dòng Lesson plan / Take note ở thanh bên thì khung bài học chuyển sang soạn trên màn thao tác. Kiểm: chuyển đúng; Esc và đổi Task thoát đúng; Ctrl Z không lẫn với hoàn tác course.

## Đợt 0.7.9: mốc 7 · đợt 7.7 Panel card theo cấp (đã chạy test, xanh: đơn vị 328/328, trình duyệt 379/379)
Theo `SPEC.md` §8.5.1 (bản 1.8). Không đổi dữ liệu course (`formatVersion` giữ 4), không thêm trạng thái mới: cấp chọn suy ra từ `part` đã có.
1. **Cấp chọn** (`src/core/cardParts.ts`, `src/app/cardLevel.ts`, mới): `cardLevel(obj, part, shown)` trả về card / phần / câu / đáp án. Quiz Card: `part` là `q`, `img`, `aud`, `opts`, `hint`, `expl` hoặc `ques` = cấp Câu đang hiện (kèm mục cần mở); `opt:<id>` = cấp Đáp án; `chip`, `num`, `score`, `prog`, `shared`, `guide`, `check` = cấp Phần. Content Card: khóa phần, `col:<i>`, `node:<i>` = cấp Phần.
2. **Panel tách theo cấp** (`Panel.tsx`): ở cấp con chỉ còn đường dẫn và `CardSubPanel`; không còn dòng đầu của đối tượng, Kích thước, Trạng thái, Âm thanh, Trigger, Thứ tự, Hiệu ứng. Ở cấp card, **Kích thước và vị trí / Trong Block** chuyển xuống sau Kiểu. Đổi cấp thì Panel cuộn về đầu.
3. **Mục gập sẵn riêng của card** (`ui/fields.tsx`: `SectionGroup`): mục trong Panel card nhớ trạng thái gập bằng khóa riêng (`sec.card.<tên>`), nên không làm gập mục cùng tên của Hình, Text…; gập sẵn: Kiểu, Kích thước và vị trí, Vị trí tính được, Trong Block, Thao tác, Trạng thái, Âm thanh, Hiệu ứng.
4. **Content Card** (`PanelCard.tsx`): mục **Phần** là danh sách (tên, công tắc, nút ›; phần tắt chỉ có công tắc); bỏ mục "Ảnh, video, âm thanh" (ô tải tệp ở Panel phần Ảnh, Nút phát video, Nút nghe, Người); Sơ đồ có danh sách ô. Panel phần: đầu ("← Card", tên, "Hiện phần") và mục **Nội dung**.
5. **Quiz Card:** cấp card gồm Dạng và mẫu, Phần, **Câu** (danh sách số · đầu câu hỏi · kiểu câu; "+ Câu"; kéo đổi thứ tự), Chấm, Kiểu. **Panel Câu:** đầu ("← Quiz Card", "Câu n / N", ‹ ›), Kiểu câu, Câu hỏi (chữ, ảnh, khung, âm), Đáp án (dòng có ›), Gợi ý – giải thích – điểm, Thao tác câu (nhân đôi, lên, xuống, xóa có hỏi). **Panel Đáp án:** chữ, Đáp án đúng, hình. **Panel phần chung:** Nhãn, Hướng dẫn, Nút Submit (kèm chữ Đúng / Sai của dạng Đúng / Sai), Nội dung chung. Thao tác câu đi qua `editCard` (hàm chỉnh sửa trung tâm), mỗi việc một bước hoàn tác.
6. **Màn thao tác** (`Stage.tsx`): bấm một đáp án rời của Quiz Card ở mọi mẫu → cấp Đáp án (trước chỉ mẫu "chọn hình"); mẫu hiện mọi câu cùng lúc: bấm vào câu nào thì câu đó thành câu đang hiện.
7. **Esc và đường dẫn** (`commands.ts`, `Panel.tsx`): Đáp án → Câu → Quiz Card → bỏ chọn; Phần → Card. Đường dẫn thêm cấp `Câu n`, `Đáp án B` (chữ cái), cấp giữa bấm được.
8. **Giữ ngữ cảnh khi đổi Task** (`core/store.ts` `gotoLayer`, `taskOps.ts` `gotoTask`): đang ở Câu n / Đáp án thì giữ Câu n nếu Quiz Card cùng tên ở Task mới có câu đó (đáp án lùi về câu); không có thì về cấp Quiz Card và báo ngắn.
9. **Quick menu** (`quickItems.tsx`): hành vi giữ nguyên; cấp Câu = ngữ cảnh "câu đang hiện"; cấp Đáp án chỉ có nút riêng ở mẫu "chọn hình" (nút lùi đổi thành "← Câu"). `reveal.ts`: bấm phần thuộc câu thì mở đúng mục của Panel Câu.
- **Đo trên course mẫu, 1280 × 720 (chạy app bằng script chụp ảnh, không phải bộ kiểm):** Content Card cấp card **2,0 màn** (trước 3,9); Quiz Card cấp card **2,5 màn** (Đúng / Sai) đến **3,0 màn** (Chọn đáp án; trước 5,4), **chưa đạt mục tiêu 2**; Panel Câu 1,1–1,2 màn; Panel Phần, Đáp án 1,0 màn. Không lỗi console.
- **Kiểm đã viết (CHƯA chạy):** `e2e/m7-card-cap.spec.ts` (11 ca: thứ tự mục và mục gập sẵn; gập sẵn không lan sang đối tượng khác; Card › Phần và Esc; phần tắt, "Hiện phần", tệp ảnh ở Panel phần; Quiz Card cấp card; Câu › Đáp án và Esc ba cấp; bấm trên màn thao tác; thêm / nhân đôi / đổi thứ tự / xóa câu và hoàn tác; kéo đổi thứ tự; giữ Câu khi đổi Task; độ dài cấp con). Sửa ca cũ đã thấy rõ: `m6-card` (3 chỗ "Phần: …"), `m6-quiz` (2 ca), `kiem-tay-4c` (F1, F3), `kiem-tay-5` (D4 × 2, D8), `kiem-tay-6` (H7 và 2 chỗ Nội dung chung); thêm trợ giúp `cardPart` ở `e2e/helpers.ts`.
- **Đã chạy:** typecheck (`tsc -b`), lint, prettier. **Chưa chạy vitest, Playwright.**
- **Kết quả chạy test 0.7.9:** lượt đầu đơn vị 328/328, trình duyệt 362/379 (17 ca đỏ). **1 lỗi thật của mã:** ô tải tệp ở Panel phần (Ảnh, Nút nghe, Nút phát video, Người) chưa tự bật phần khi tải / Gen Âm (đặc tả §8.5.1 yêu cầu); đã thêm `partOn` ở `CardPartFields`. **16 ca đỏ do bố cục mới, sửa ca không đổi hành vi:** mục Kiểu gập sẵn (thêm trợ giúp `openSection`), câu / đáp án nay ở Panel Câu (`cardPart(page, 'ques')`), "Nội dung chung" và Gen Âm theo Panel phần, `panel-head` không còn ở cấp con, đường dẫn đổi `Câu hỏi` → `Câu n`, nút trùng giữa Panel Câu và quick menu; ca mới `m7-card-cap` "gập sẵn không lan" cũng sửa (dùng Hình ở slide 1). Sau sửa: đơn vị 328/328, trình duyệt 379/379.
- **Rủi ro kiểm (đã ứng nghiệm ở trên):** (a) **ca cũ khác sẽ đỏ** ở chỗ: chọn Quiz Card rồi sửa thẳng "Câu hỏi", "Chữ đáp án n", "Kiểu câu", "Gợi ý", "Giải thích" trên Panel (nay ở Panel Câu); sửa "Nhãn", "Hướng dẫn", "Chữ nút Submit" (nay ở Panel phần); dùng mục Kiểu / Kích thước của card mà không mở mục (nay gập sẵn); bấm vào card trên màn thao tác rồi tìm mục của cả card (nay Panel sang cấp con); bấm tên phần đang tắt; `card-root-img-file`; (b) ca mới: kéo thả HTML5 bằng `dragTo`; ca "gập sẵn không lan" cần một đối tượng không phải card, không nằm trong Block ở layer nền slide 2; ca giữ Câu dựa vào Task 3 và Task 4 của course mẫu đều có "Quiz Card"; (c) ngưỡng 2,2 màn của Content Card sát số đo 2,0.

## Tự quyết (0.7.9) (người dùng duyệt cả 8 mục theo đề xuất, 16/11/2026)
1. **Một lệnh "code" cho cả 7.7a và 7.7b nên chỉ tăng một số phiên bản** (`0.7.9`), theo quy tắc ở `CLAUDE.md`.
2. **"Gợi ý", "Giải thích", "Điểm" gộp thành một mục** "Gợi ý, giải thích, điểm" ở Panel Câu (§8.5.1 liệt kê ba mục rời): mỗi mục chỉ có một dòng, tách ra làm Panel dài thêm.
3. **Mọi dòng đáp án của câu Chọn một / Chọn nhiều đều có nút ›** (§8.5.1: "dòng nào có ảnh / icon / âm"): bấm đáp án trên màn thao tác đã vào cấp Đáp án ở mọi mẫu, nên đường vào từ Panel cũng có ở mọi mẫu. Mẫu không hiện hình thì mục Hình của Panel Đáp án chỉ ghi chú. Đáp án chưa có dữ liệu âm nên Panel Đáp án không có ô âm.
4. **Flashcard giữ nguyên:** chữ và tệp của hai mặt vẫn ở "Riêng của dạng" theo "Mặt đang soạn" (§8.5.1 nêu "mặt đang soạn" là điều khiển của cả card; Flashcard không có danh sách phần).
5. **Panel phần Số câu, Điểm và lượt thử, Tiến độ** của Quiz Card chỉ có công tắc "Hiện phần" và một dòng giải thích (các phần này tự tính, không có nội dung để sửa).
6. **Chữ nút Đúng / Sai** (dạng Đúng / Sai) đặt ở Panel phần **Nút Submit**.
7. **Cấp con không hiện dòng đầu của đối tượng** (tên, "Về theme", Cơ bản / Nâng cao): §8.5.1 ghi "Không hiện mục nào của cả card"; thay bằng "Đầu phần / Đầu câu".
8. **Quick menu ở cấp Đáp án, mẫu không phải "chọn hình":** hiện như ngữ cảnh "câu đang hiện" (giữ đúng hành vi cũ khi bấm vào vùng đáp án).

## Đợt 0.7.8: mốc 7 · đợt 7.6 hồi quy và nghiệm thu (đã chạy test, xanh: đơn vị 328/328, trình duyệt 368/368)
Theo `DE-XUAT-KE-HOACH-MOC-7.md` mục 8 (đợt 6: rà soát, hoàn thiện văn bản, không thêm tính năng) và `SPEC.md` §13 mục 6, 6b, 7.
1. **Rà "đổi Task hoặc đóng bài học thì dừng cả video lẫn âm"** (Tự quyết 0.7.3 mục 1): đọc `runtime.ts` (`openSlot`, `closeLayer`), `media.ts` (`Sound.stop`, `Sound.claim`), `Player.tsx`. Kết luận **không cần sửa mã**: (a) `host.stopAudio()` gọi `sound.stop()`, dừng âm của đối tượng và cả nguồn đang giữ tiếng qua `claim` (video trong Task, layer Audio / Video); (b) khung xem nhanh Video đóng theo `closeFloats`, phần tử video bị gỡ khỏi trang; (c) Task cũ không còn được vẽ nên video đặt thẳng trong Task cũng bị gỡ. Mở Lesson plan / Take note không gọi dừng âm (đúng §6.11).
2. **Đối chiếu §13 mục 6, 6b, 7 với bộ kiểm đã có** (`m7-day` 11 ca, `m7-soan` 8 ca, `m7-note` 7 ca, `runtime.test.ts` 11 ca mốc 7, `lesson.test.ts`, `taskLayout.test.ts`, `notes.test.ts`): các ý chỉ có kiểm đơn vị hoặc chưa có kiểm trình duyệt được bổ sung ở mục 3. Không thấy ý nào của ba tiêu chí thiếu hẳn kiểm.
3. **Tệp kiểm mới `e2e/m7-nghiem-thu.spec.ts` (5 ca):** (1) âm dừng khi đổi Task và khi đóng bài học, không tự phát lại; mở Lesson plan không dừng âm; (2) Video xem nhanh: đổi Task / đóng bài học thì khung đóng, phần tử video bị gỡ; mở lại bài học không còn khung nổi; (3) khi dạy, Block gốc phủ đúng khung nội dung và đối tượng tự do nằm đúng chỗ; (4) `enterTask` / `leaveTask` đúng nguồn, đúng thứ tự khi bấm thật (đổi Task, bấm lại, Lesson plan, ✕, mở thẳng Task 3); (5) Task "Đặt lại" thì layer phụ tự dựng cũng về đầu; "Giữ nguyên" thì giữ (kể cả đóng rồi mở lại bài học), khung nổi vẫn đóng.
4. **`docs/KIEM-THU-TAY-MOC-7.md` (mới):** bộ kiểm tay mốc 7 theo mẫu `KIEM-THU-TAY.md`, 7 phần (khi dạy, khung nổi, đáp án và mở lại, soạn, Lesson plan và Take note, dữ liệu, hồi quy ngắn); mục còn nợ từ các đợt trước đánh dấu ★; có chỗ ghi nhận xét cho các điểm "tạm đồng ý, tinh chỉnh khi vào thực tế".
5. **Mã app không đổi**; chỉ đổi `version` (`package.json`, `package-lock.json`).
- **Đã chạy:** typecheck (`tsc -b`), lint, prettier (xem commit). **Chưa chạy vitest, Playwright.**
- **Rủi ro kiểm (ca mới viết, chưa chạy lần nào):** (a) ca 1 dựa vào âm mẫu `a_say` dài khoảng 2 giây (phải kịp kiểm trước khi âm tự hết) và `sound.playing` = id đối tượng Audio; (b) ca 2 dựa vào khung xem nhanh của Video đường dẫn mp4 có thẻ `video`; (c) ca 3 dựa vào Block gốc có `data-oid` khi dạy và đối tượng tự do định vị theo góc Block gốc; (d) ca 4 dùng hành động `emit` và `window.__scPlay.events`; (e) ca 5 thoát Xem trước bằng Esc rồi sửa course và Xem trước lại.

## Tự quyết (0.7.8) (người dùng duyệt cả 3 mục, 16/11/2026)
1. **Đợt 7.6 không sửa mã app:** kế hoạch ghi "sửa các điểm vỡ còn lại từ hồi quy", mà bản 0.7.7 đã xanh toàn bộ; điểm vỡ mới (nếu có) chỉ lộ khi chạy test hoặc kiểm tay, sẽ sửa ở lần "code" sau.
2. **File kiểm tay mốc 7 viết ngay trong đợt 7.6** (bàn giao cũ ghi "sau khi xong cả mốc 7"): kế hoạch đợt 6 gồm "hoàn thiện bộ kiểm tay", và người dùng cần file này để nghiệm thu mốc. Đặt tệp riêng `KIEM-THU-TAY-MOC-7.md`, giữ nguyên `KIEM-THU-TAY.md` (bản 0.6.12).
3. **Số phiên bản là `0.7.8`**, không phải `0.7.6` như kế hoạch (theo quy tắc "mỗi lần code tăng một"). `KE-HOACH-DUNG.md` còn ghi số theo kế hoạch gốc; không sửa (đã có lưu ý ở khối bàn giao).

## Đợt 0.7.7: mốc 7 · đợt 7.5 Lesson plan và Take note (đã chạy test, xanh: đơn vị 328/328, trình duyệt 363/363)
Theo `DE-XUAT-KE-HOACH-MOC-7.md` mục 8 và `SPEC.md` §6.12.
1. **Kho Take note** (`src/core/storage.ts`): giao diện thay được `NoteStorage` (`load`, `save`, cờ `persistent`); `IndexedDbNoteStorage` (kho `notes` trong cơ sở dữ liệu `storycraft` của app, khóa = tài khoản + id course + id layer bài học); `MemoryNoteStorage` (kiểm đơn vị, và khi không có IndexedDB). Cơ sở dữ liệu trên máy nâng **bản 1 → 2** (thêm kho `notes`, kho `courses` giữ nguyên); hai kho dùng chung một kết nối (`openDb`). Đây là bản của IndexedDB, **không phải `formatVersion` của course** (course không đổi cấu trúc, schema không đổi).
2. **Tài khoản** (`src/app/ctx.ts`): `notes: NoteBox = { storage, account }`; chưa có đăng nhập thì `account = "local"` (`LOCAL_ACCOUNT`). Cửa kiểm tự động `window.__sc.notes` (đổi tài khoản, thay kho).
3. **Trình soạn dùng chung** (`src/lecture/DocEditor.tsx`, mới): tách phần soạn kiểu blog khỏi `PanelNote.tsx` (kiểu khối, đậm / nghiêng / gạch chân, màu, Enter ngắt đoạn, Backspace gộp, chèn media tại con trỏ). Không biết nội dung lưu ở đâu (`body`, `fresh`, `onSave`, `onDraft`); lớp vỏ chọn bằng tiền tố lớp CSS (`pn-note-doc` ở Panel theo token UI; `lt-noteed` trong khung bài giảng theo token theme). `src/app/richEdit.ts` chuyển sang `src/lecture/richEdit.ts` (trình dạy không import từ `app`).
4. **Panel của layer bài học › Task thông tin** (`PanelLesson.tsx`, `PanelNote.tsx`): hai thẻ **Lesson plan | Take note**. Lesson plan (`PlanEditor`): lưu `lesson.plan` qua `setLesson` (hàm chỉnh sửa trung tâm, hoàn tác được), chèn ảnh / video / audio / link video như Note. Take note (`TakeNoteEditor`): chỉ chữ, lưu vào kho Take note, có dòng trạng thái. Dòng "Lesson plan" / "Take note" ở cây layer và nút menu trái trên màn thao tác mở đúng thẻ (`openInfo`, `infoTabStore` ở `taskOps.ts`).
5. **Khi dạy** (`LessonView.tsx`, `src/lecture/TakeNote.tsx` mới, `Player.tsx`, `Teach.tsx`): nút **Take note** hết khóa; bấm thì trình soạn Take note phủ khung nội dung (thanh công cụ, trang viết, trạng thái lưu), soạn ngay tại đó; Lesson plan vẫn chỉ đọc. `Player` nhận `notes` qua prop (Xem trước và Dạy). Phím gõ trong trình soạn không chuyển slide (đã có chặn `contentEditable`).
6. **Lưu và báo lỗi** (`useTakeNote`, `noteStatusText`): lưu khi rời khối / Enter / đổi kiểu; **ghi tạm sau 0,5 giây ngừng gõ** và khi đóng trình soạn (không mất chữ đang gõ dở). Trạng thái: "Tự lưu trên máy này." / "Đang lưu…" / "Đã lưu trên máy này." / lỗi: "Không lưu được: trình duyệt chặn lưu trên máy. Ghi chú sẽ mất khi tải lại trang."; kho chỉ trong bộ nhớ thì báo ngay từ đầu.
7. **Ngoài course:** Take note không nằm trong dữ liệu course nên không vào tệp xuất, không đi theo bản nhân bản (id course mới), không có bước hoàn tác.
- **Kiểm đã viết (CHƯA chạy):** `src/core/notes.test.ts` (4 ca: lưu / đọc / xóa; không lẫn tài khoản, course, bài học; tệp xuất và kho course không chứa; kho bộ nhớ báo không bền); `e2e/m7-note.spec.ts` (7 ca: Lesson plan soạn, hoàn tác, chỉ đọc khi dạy; Take note viết → tải lại → còn; gõ dở vẫn được ghi; hai tài khoản không lẫn; xuất và nhân bản không mang theo; soạn khi dạy; chặn lưu thì báo). Sửa `e2e/m7-day.spec.ts` ca 7 (Take note nay bấm được).
- **Đã chạy:** typecheck (`tsc -b`), lint (2 cảnh báo có từ trước), prettier, build; mở bản build một lần bằng script chụp ảnh (Take note ở Panel và khi dạy: gõ được, báo "Đã lưu", không lỗi console; không phải chạy bộ kiểm). **Chưa chạy vitest, Playwright.**
- **Rủi ro kiểm:** (a) kiểm cũ của Icon Note (`e2e/icon-note.spec.ts`, `kiem-tay-4*.spec.ts`) vì trình soạn Note đã tách sang `DocEditor` (giữ nguyên `data-testid`, nhãn, lớp CSS; hộp hỏi xóa media nay ghi "khỏi Note" như cũ); (b) kiểm nào mở cơ sở dữ liệu `storycraft` ở bản 1 (không tìm thấy bằng `grep`); (c) `m7-note` ca 1 dựa vào Lesson plan của course mẫu có chữ "Mục tiêu" và ca 5 dựa vào nút "Xuất" / "Nhân bản" ở màn danh sách.

## Đề nghị sửa đặc tả: Panel card theo cấp (người dùng cho phép sửa đặc tả 16/11/2026; ĐÃ ÁP vào `SPEC.md` bản 1.8; đã code ở 0.7.9)
- **Lý do:** rà soát Panel (phiên 10, đo trên course mẫu ở 1280 × 720) lấy Panel Task làm chuẩn: Task dài 1,8 màn, 55 điều khiển, cấp con là danh sách dẫn vào Panel riêng. Quiz Card dài 5,4 màn, 14 mục mở hết, 220 điều khiển; Content Card 3,9 màn, 145 điều khiển; cấp câu / đáp án / phần dồn vào cột của card; chọn một phần thì breadcrumb có cấp phần nhưng Panel chỉ chèn thêm mục "Phần: …" giữa cột. Điểm theo chuẩn Task: Slide 8, layer phụ 8, Block 7, Hình / Nút / Text / Audio 6,5, Quiz đối tượng 6, Content Card 3,5, Quiz Card 2,5.
- **Đã áp:** `SPEC.md` §8.5.1 mới (cấp Card › Phần, Quiz Card › Câu › Đáp án; mỗi cấp một Panel; danh sách Phần có công tắc, danh sách Câu; mục mở / gập sẵn; bỏ mục lặp "Ảnh, video, âm thanh", "Chữ của card", "Nội dung chung" ở cấp card; giữ ngữ cảnh cấp Câu khi đổi Task); §8.4 và §8.6 thêm Esc đáp án → câu → card; bảng §8.5 trỏ về §8.5.1. `CARD-QUIZ-CHI-TIET.md` §1, `WIREFRAME.md` §1 (hình Panel ba cấp). Không đổi dữ liệu course.
- **Để sau:** áp mô hình này cho Quiz đối tượng và đối tượng cơ bản (mục gập sẵn, danh sách Hình / Nội dung).

## Tự quyết (0.7.7) (người dùng duyệt cả 9 mục, 15/11/2026, theo đề xuất)
1. **Trình soạn Lesson plan và Take note nằm trong Panel của layer bài học** (mục "Task thông tin", hai thẻ), không vẽ trên màn thao tác: đơn giản nhất, dùng lại trình soạn Note. Panel hẹp; nếu muốn soạn rộng trên màn thao tác thì bàn sau.
2. **Take note chỉ có chữ** (tiêu đề, đoạn, danh sách, đậm / nghiêng / gạch chân, màu), **không chèn ảnh / video / audio**: tệp nằm trong thư viện của course, mà Take note không thuộc course.
3. **Take note không hoàn tác bằng Ctrl Z của app** (không đi qua hàm chỉnh sửa trung tâm vì không phải dữ liệu course); trong lúc gõ vẫn có hoàn tác của trình duyệt.
4. **Ghi tạm 0,5 giây sau khi ngừng gõ** (ngoài lần lưu khi rời khối) để không mất chữ khi đóng trang giữa chừng. Lesson plan và Note giữ cách cũ (lưu khi rời khối) để mỗi lần sửa là một bước hoàn tác.
5. **Xóa course không xóa Take note** của course đó (course vào Thùng rác còn khôi phục được); hết 30 ngày xóa hẳn thì Take note vẫn nằm lại trong kho (mồ côi, không ai thấy). Dọn sau nếu cần.
6. **Nhập lại tệp course đã xuất:** nếu id course giữ nguyên thì Take note cũ trên máy đó hiện lại (khóa theo id course); đúng với "ghi chú của tôi cho bài này".
7. **Kho `notes` nằm chung cơ sở dữ liệu `storycraft`** (nâng bản IndexedDB 1 → 2); tab cũ đang mở ở bản 1 tự nhả kết nối khi tab mới nâng bản.
8. **Tài khoản cục bộ có id `local`**; đổi tài khoản hiện chỉ làm được qua cửa kiểm tự động (chưa có giao diện đăng nhập, ngoài phạm vi).
9. **Mở trình dạy không có IndexedDB:** dùng kho bộ nhớ và báo "ghi chú sẽ mất khi tải lại trang" ngay từ đầu (không chặn việc gõ).

## Đề nghị sửa đặc tả (0.7.7) (người dùng duyệt 15/11/2026; ĐÃ ÁP vào `SPEC.md` bản 1.7)
- **§6.12:** ghi rõ "Take note chỉ có chữ có định dạng, không chèn tệp" (Tự quyết 2) và "không hoàn tác bằng Ctrl Z của app" (Tự quyết 3).
- **§6.12 "Nhân bản course tạo id bài học mới":** câu trong `SPEC.md` đã là "id course mới" (đề nghị 0.7.1 đã áp); không cần sửa thêm.
- **§6.8:** ghi rõ mục "Task thông tin" của Panel layer bài học có hai thẻ Lesson plan / Take note kèm trình soạn (Tự quyết 1).
- **§11.1:** thêm "kho `notes` (Take note) cùng cơ sở dữ liệu trên máy; xóa course không xóa Take note" nếu đồng ý với Tự quyết 5, 7.

## Đợt 0.7.5: mốc 7 · đợt 7.4 trình dạy (đã chạy test: đỏ 3 ca kiểm mới, xem khối bàn giao)
Theo `DE-XUAT-KE-HOACH-MOC-7.md` mục 7 và `SPEC.md` §6.10, §6.11, §10.4.
1. **Khung bài học khi dạy** (`src/lecture/LessonView.tsx`, `src/player/Player.tsx`): layer bài học vẽ nền khung nội dung; Task đang hiện vẽ trên đó và **bị cắt theo khung** (`LayerView` nhận `clip`, có bo góc); phía trên là khung: nhãn và tên bài (chỉ đọc), menu trái (Lesson plan, Take note), nút số Task (chỉ số, không icon, không ✓; bỏ Task ẩn), nút **Focus**, nút ✕ (`lesson-close`, thay nút ✕ kiểu layer cũ), **thanh Task** dưới khung (số · tên Task và các lệnh đăng ký: Hiện đáp án dạng bật / tắt, Làm lại). Bài học chưa có Task thì khung hiện dòng "Bài học chưa có Task". Layer thường mở sau bài học (không thuộc Task) vẫn nằm trên khung như mọi layer phụ.
2. **Focus:** bật / tắt bằng nút; bật sẵn theo "Focus bật sẵn" của Khung chung mỗi lần mở bài học; phủ tối cả slide trừ khung nội dung và nút số Task (lớp phủ có lỗ bo góc bằng `clip-path`); độ phủ lấy từ Khung chung, không có thì token `lesson.focusDim`; bấm vùng phủ hoặc Esc thì tắt. Trạng thái nằm ở runtime (`run.focus`), đóng bài học thì bỏ.
3. **Khung nổi trong Task** (`FloatView.tsx`, `ScriptView.tsx`, `player/Zoom.tsx`): xem nhanh Video, khung Note, khung Script, ảnh phóng to mở từ đối tượng nằm trong Task (hoặc trong layer phụ của Task) nhận vùng giới hạn = khung nội dung của bài học: nền tối chỉ phủ khung, cỡ khung tối đa 80 % khung nội dung; menu hai bên, tên bài, ✕ của bài học vẫn bấm được. **Toàn màn hình** phủ cả slide; ở toàn màn hình ✕ / Esc **thu về khung nổi**, ✕ / Esc lần nữa mới đóng; ảnh phóng to trong Task có thêm nút toàn màn hình. Khung nhỏ của Icon Note nằm trong khung bài học, đặt cạnh nút theo **chỗ thật đo được** của nút (đối tượng trong Block không có tọa độ riêng). Khung nổi ngoài Task giữ nguyên §10.4.
4. **Layer phụ tự dựng của Task là khung nổi** (`LessonFloat`): layer do đối tượng trong Task sở hữu khi mở thì có nền tối và nội dung cắt theo khung bài học, **luôn có ✕**, bấm nền tối hoặc Esc thì đóng; không che bài học dù bật "Ẩn layer khác" (`visibleLayers` bỏ qua `hideOthers` của layer trong cây Task, hàm `slotHost`).
5. **Task thông tin:** bấm **Lesson plan** thì nội dung `lesson.plan` hiện trong khung (chỉ đọc, phủ kín khung), nút được tô, nút số không tô, thanh Task tạm ẩn; bấm lại hoặc bấm một số Task thì rời. **Take note** hiện nhưng khóa tới đợt 7.5. Trạng thái ở runtime (`run.info`).
6. **Phím:** Esc lùi từng tầng: toàn màn hình → khung nổi (Video / Note / Script / ảnh) → khung nổi tự dựng trên cùng → Focus → (Xem trước) thoát; không đóng bài học. **Alt + ↑ / ↓**: Task trước / sau trong các Task không ẩn, không quay vòng; không chạy khi một khung nổi đang toàn màn hình.
7. **Họa tiết nền** (`shell.decor`: chấm, sóng) vẽ trên layer bài học, dưới khung nội dung, cả khi soạn và khi dạy; màu và độ đậm từ token.
8. **Runtime** (`src/player/runtime.ts`): `SlideRun.focus`, `SlideRun.info`; `slotHost`, `curLesson`, `hostLesson`, `taskFloats`, `closeTopFloat`, `setFocus` / `focusOn`, `setInfo` / `infoOf`, `stepTask`.
9. **Theme:** thêm token `lesson.focusDim` (0,8), `lesson.decor` (vai trò màu, `muted`), `lesson.decorOpacity` (0,25) vào `docs/theme-mac-dinh.json` và `ocean.json`; course cũ thiếu khóa thì dùng mặc định trong mã. Thêm icon điều khiển `focus`.
- **Kiểm đã viết (CHƯA chạy):** `src/player/runtime.test.ts` thêm 4 ca (8. layer phụ của Task là khung nổi; 9. Focus; 10. Task thông tin; 11. Alt + ↑ / ↓); `e2e/m7-day.spec.ts` 11 ca (8 kịch bản của kế hoạch, kịch bản 3 tách 3a / 3b / 3c, thêm ca Lesson plan). Sửa kiểm cũ `e2e/m5-player.spec.ts` (đóng bài học bằng `lesson-close` thay `layer-close`).
- **Đã chạy:** typecheck (`tsc -b`), lint (2 cảnh báo có từ trước), prettier, build; mở bản build bằng một script chụp ảnh để xem khung vẽ ra (Task 1, khung nổi Gợi ý, Note, Focus, Lesson plan) và không có lỗi console (không phải chạy bộ kiểm). **Chưa chạy vitest, Playwright.**
- **Rủi ro kiểm:** (a) kiểm cũ so theme của course với theme mặc định (nếu có) vì theme mặc định có thêm 3 token; (b) `m7-day` 3b dựa vào bảng điều khiển của nút loa hiện khi rê chuột lúc âm 2 giây đang phát; (c) các kiểm cũ bấm `layer-close` khi bài học đang mở (đã sửa chỗ tìm thấy ở `m5-player`); (d) Video mẫu là đường dẫn ngoài, kiểm chỉ xem khung, không xem video chạy.

## Tự quyết (0.7.5) (người dùng giao Claude tự quyết, 15/11/2026: chốt cả 14 mục theo đề xuất)
**Ghi chú kiểm tay (cho file Kiểm thử cuối mốc 7):** mục 2, 4, 6, 9 cần kiểm kỹ; mục 13 (khung nội dung sát mép slide thì tên bài, menu, thanh Task không còn chỗ) là hạn chế đã biết, đưa vào file để người dùng xem và quyết có sửa không.
1. **Focus và Task thông tin đang hiện là trạng thái của runtime** (`run.focus`, `run.info`), không lưu vào course; đóng bài học thì bỏ, mở lại thì Focus theo "bật sẵn".
2. **Mở Lesson plan không rời Task:** Task đang hiện vẫn là Task hiện hành (không phát `leaveTask`, không "Đặt lại" khi rời Lesson plan); nhưng khung nổi của Task đóng và không tự mở lại (coi như bấm menu sang chỗ khác). Âm đang phát không dừng.
3. **Take note khi dạy hiện nhưng khóa** tới đợt 7.5 (theo lệ "nút thuộc mốc sau thì hiện nhưng khóa"); Lesson plan trống thì hiện "Chưa có Lesson plan."
4. **Layer phụ của Task bỏ qua "Ẩn layer khác"** và **luôn có ✕** dù "Nút ✕" tắt (đặc tả: ✕ bắt buộc ở mọi khung nổi); "Chặn bấm" tắt cũng không cho bấm xuyên xuống Task (nền tối luôn chặn).
5. **Esc đóng khung nổi tự dựng trên cùng** trước khi tắt Focus; với Lesson plan, Esc không rời (rời bằng bấm lại hoặc bấm số Task).
6. **Dưới Focus, thanh Task, tên bài, menu trái, nút Focus và ✕ đều bị phủ** (đặc tả: chỉ chừa nút số Task và nội dung hiện hành); muốn tắt thì bấm vùng phủ hoặc Esc.
7. **Thanh Task ẩn khi đang xem Lesson plan**; Task ẩn (mở bằng trigger) thì thanh chỉ hiện tên, không có số.
8. **Alt + ↑ / ↓ không quay vòng**; đang ở Task ẩn thì tính từ vị trí của nó; đang toàn màn hình thì không đổi Task.
9. **Ảnh phóng to:** bấm nền tối không đóng (nền dùng để kéo ảnh như cũ), đóng bằng ✕ hoặc Esc; trong Task có thêm nút toàn màn hình.
10. **Script trong Task hay ngoài Task** xét theo đối tượng đang phát âm đó (nguồn phát); không xác định được nguồn thì coi như ngoài Task.
11. **Khung nhỏ của Icon Note lấy chỗ đo được** của nút khi nút nằm trong Block (trước đây lấy tọa độ lưu, sai với đối tượng trong Block); đối tượng tự do ngoài Block giữ cách cũ.
12. **Họa tiết nền vẽ cả khi soạn**; cỡ ô (chấm 48, sóng 160 ở khung 1080) cố định trong mã, màu và độ đậm theo token.
13. **Vị trí:** nút Focus nằm cạnh ✕ ở trên phải khung; thanh Task nằm ngay dưới khung, canh trái. Bài học có khung nội dung sát mép slide thì tên bài, menu và thanh Task không còn chỗ (chưa xử lý; course mẫu có lề).
14. **Khi soạn chưa vẽ nút Focus và thanh Task** trên màn thao tác (đợt này là trình dạy).

## Đề nghị sửa đặc tả (0.7.5) (người dùng cho phép sửa đặc tả 15/11/2026; ĐÃ ÁP vào `SPEC.md` bản 1.6)
- **§7.2:** ghi rõ tên hai token họa tiết nền: `lesson.decor` (vai trò màu) và `lesson.decorOpacity`.
- **§6.11:** ghi rõ "layer phụ của Task không áp `hideOthers`, luôn có ✕" và "mở Lesson plan / Take note đóng khung nổi của Task nhưng không rời Task" nếu đồng ý với Tự quyết 2 và 4.
- **§10.4:** ghi rõ ảnh phóng to trong Task có nút toàn màn hình; bấm nền của khung ảnh không đóng (dùng để kéo).

## Đợt 0.7.4: mốc 7 · đợt 7.3 trình soạn (đã chạy test, xanh: đơn vị 320/320, trình duyệt 345/345)
Theo `DE-XUAT-KE-HOACH-MOC-7.md` mục 6 và `SPEC.md` §6.5–6.8. Làm cả đợt một lần (không tách 3a / 3b).
1. **Thanh bên, cây lồng** (`Sidebar.tsx`): layer bài học › dòng Lesson plan, Take note › Task 1, 2, 3… (số · tên · loại theo nội dung · cờ ẩn) › cây Block / đối tượng; **layer phụ của Task hiện ngay dưới Task đó** (không còn ở cấp slide). Task xếp theo thứ tự menu (trên xuống), các layer cấp slide vẫn "lớp trên cùng đứng đầu". Dòng Task: nút Ẩn khỏi menu, Nhân đôi Task, Xóa Task (hiện khi rê chuột). Nút **"+ Task"** dưới Task cuối mở menu mẫu. Kéo thả: thả Task lên một Task khác = đứng trước nó; thả lên "+ Task" = về cuối; thả ra ngoài bài học thì từ chối và báo.
2. **Khung bài học trên màn thao tác** (`src/lecture/LessonView.tsx` mới, `Stage.tsx`): đang soạn layer bài học hoặc một Task thì vẽ nền khung nội dung (`LessonFrame`), Task đang soạn, rồi phần nổi (`LessonShell`: nhãn bài, tên bài, menu trái Lesson plan / Take note, nút số Task, ✕). Bấm nút số = sang Task đó; bấm tên bài, menu trái, ✕ = chọn layer bài học. Đang chọn layer bài học thì Task đầu hiện mờ. Màu, bo lấy từ token `lesson.*`; "Màu menu", "Nút số tròn / vuông" của Khung chung và nền / viền riêng của Task đã vẽ.
3. **Block gốc không phải một cấp chọn** (`commands.ts`, `Stage.tsx`): bấm đối tượng trong Task là chọn thẳng đối tượng (không phải bấm đúp qua Block gốc); bấm chỗ trống của Block gốc = bỏ chọn / kéo khung chọn (Panel hiện Task); Esc lùi về cấp Task; Ctrl A và khung chọn lấy con của Block gốc. Block gốc chỉ chọn được ở cây hoặc nút "Chọn Block gốc"; Panel của nó có ghi chú "khóa, phủ khung" và nút "Về Panel Task". Đường dẫn (breadcrumb) có cấp bài học, không có cấp Block gốc.
4. **Panel theo cấp** (`PanelLesson.tsx` mới, `Panel.tsx`): **Layer bài học:** Bài (tên, nhãn), Task (danh sách bấm để sang, "+ Task từ mẫu"), Task thông tin, Khung chung (màu menu, nút số, họa tiết nền, Focus bật sẵn, độ phủ Focus), rồi Nền, Thuộc tính, Khung nội dung (đã có từ 7.1), Thao tác (xóa). **Task:** Thêm đối tượng (8 nút chèn + công tắc "Chèn dạng tự do"), Bố cục Block gốc (8 mẫu có hình, ⇄ Đổi bên, Khoảng, Lề), Đối tượng (danh sách), Mẫu Task (Áp mẫu…, Lưu làm mẫu), Layer phụ của Task (danh sách, "+ Layer phụ kèm nút mở"), Tương tác (trigger vào / rời Task), Đáp án (nút Hiện đáp án), Thuộc tính (Khi mở lại), Kiểu (nền, viền khung, về theme), Thao tác (nhân đôi, ẩn / hiện, xóa). Đối tượng trong Task có thêm dòng **"Chuyển sang Task…"** ở mục Thứ tự và thao tác.
5. **Mẫu bố cục Block gốc** (`src/core/taskLayout.ts` mới): 1 màn; 2 màn 30/70, 40/60, 50/50, 60/40, 70/30; 3 hàng; lưới 2×2. Không lưu "số màn": mẫu đang áp suy từ cây Block (các Block con trong luồng của Block gốc = các màn; tỉ lệ = `sizing.grow`). Áp mẫu chỉ xếp lại đối tượng trong luồng, đối tượng tự do giữ chỗ, không xóa đối tượng nào; **đổi số màn thì hỏi trước**, chỉ đổi tỉ lệ thì không hỏi. ⇄ Đổi bên đổi chỗ hai màn.
6. **Mẫu Task** (`src/app/taskOps.ts` mới): 7 mẫu hệ thống ghép từ card sẵn có (Tự do; Reading = Content Card + Quiz Card Chọn; Listening = Audio + Quiz Card Chọn; True / False; Điền chỗ trống; Nối cặp; Quiz tính điểm = Quiz Card nhiều câu có Điểm). "+ Task" (cây và Panel), **Áp mẫu** vào Task đang có (luôn hỏi, nêu số đối tượng, layer phụ, trigger sẽ mất; tên, đáp án, kiểu giữ), **Lưu làm mẫu** (`Template.kind = "task"`, lưu ở course và thư viện cá nhân trên máy).
7. **Chèn vào Task** (`commands.ts`, `addObjects`): chèn từ thanh công cụ / Panel (không thả vào điểm cụ thể) thì đối tượng vào **luồng của Block đang chọn**, không thì màn cuối / Block gốc; bật "Chèn dạng tự do" hoặc kéo thả vào một điểm thì đặt tự do (như 0.7.1).
8. **Giữ ngữ cảnh khi đổi Task** (`store.gotoLayer(id, { carry })`, `gotoTask`, `stepTask`): đang chọn một đối tượng mà sang Task khác (dòng ở cây, nút số, Alt + ↑ / ↓) thì chọn đối tượng cùng loại, cùng tên ở Task mới và giữ phần của card; không có thì chọn cả Task và báo ngắn. Mục Panel đang mở vốn nhớ theo tên mục (`sec.<tên>`) nên giữ được.
9. **Việc nhỏ:** hành động **"Mở Task"** ở Panel Trigger đã bật (đích chọn trong các Task của slide); "Layer mới ▾ › Bài học" đã mở, **mờ khi slide đã có bài học**; xóa Task đang soạn thì ở lại layer bài học; layer cấp slide không còn chen được vào giữa bài học và các Task của nó (`moveLayerIn`); nút ✕ khi soạn đọc từ sổ (`hasCloseButton`).
- **Kiểm đã viết (CHƯA chạy):** `src/core/taskLayout.test.ts` (10 ca: mẫu bố cục, dời layer, giữ ngữ cảnh); `e2e/m7-soan.spec.ts` (8 ca: 7 kịch bản của kế hoạch + tạo bài học mới và trigger "Mở Task").
- **Đã chạy:** typecheck (`tsc -b`), lint (2 cảnh báo có từ trước), prettier, build; mở bản build một lần để xem khung bài học vẽ ra và không có lỗi console (không phải chạy bộ kiểm). **Chưa chạy vitest, Playwright.**
- **Rủi ro kiểm:** (a) kiểm cũ dựa vào **thứ tự dòng layer** ở thanh bên với course mẫu (Task nay nằm dưới bài học theo thứ tự menu); đếm `layer-row` vẫn là 8. (b) Kiểm cũ chèn đối tượng khi đang ở layer Task (nếu có) nay vào luồng thay vì tự do. (c) Kéo thả HTML5 trong `m7-soan` ca 2 và các nút chỉ hiện khi rê chuột cần chạy thật để xác nhận.

## Tự quyết (0.7.4) (duyệt 15/11/2026: cả 17 mục, theo đề xuất)
1. **Làm cả đợt 7.3 một lần**, không tách 3a / 3b (kế hoạch cho phép tách; lệnh là "code đợt 7.3").
2. **Block gốc không phải cấp chọn trên màn thao tác** (mục 3 ở trên): đặc tả ghi cấp chọn "Task › Block (các cấp) › Đối tượng"; coi Block gốc là nền của Task để không phải bấm đúp mới chọn được đối tượng.
3. **Đang chọn layer bài học thì Task đầu hiện mờ** trong khung (đặc tả không nói hiện gì).
4. **Layer bài học mới chưa có Task nào** (màn rỗng, đúng §6.11); người soạn bấm "+ Task".
5. **Chèn từ thanh công cụ vào Task mặc định vào luồng** của Block đang chọn / màn cuối; "Chèn dạng tự do" là công tắc nhớ theo máy (`task.insertFree`), không lưu trong course.
6. **Áp mẫu bố cục hỏi khi số màn đổi** (cây Block đổi); bớt màn thì nội dung màn thừa dồn vào màn cuối còn lại; về 1 màn thì nội dung các màn nối nhau. Block màn mới có lề 0.
7. **⇄ Đổi bên đổi cả bề rộng theo màn** (30/70 thành 70/30), không chỉ đổi nội dung.
8. **Mẫu Listening dùng nút Audio chưa có tệp** (script đi theo tệp âm nên mẫu không có sẵn script). Mẫu Reading / Listening xếp hai cột dưới tiêu đề.
9. **"Loại theo nội dung" của Task:** Quiz tính điểm (có Quiz Card bài kiểm tra bật Điểm) › Quiz › Card › Tự do.
10. **Dòng Task ở cây không hiện số đối tượng**, nút thao tác chỉ hiện khi rê chuột (dòng hẹp).
11. **"Chuyển sang Task…" chỉ có ở Panel** (chưa kéo trong cây): đối tượng trong luồng vào màn cuối của Task đích, đối tượng tự do vào Block gốc.
12. **"+ Layer phụ kèm nút mở"** thêm một Nút "Mở" vào màn cuối của Task, một layer thường do nút sở hữu và trigger "hiện layer", trong một bước hoàn tác.
13. **Lưu Task làm mẫu không kèm layer phụ và trigger** (đặc tả: `objects` = cây Block gốc).
14. **Dòng Lesson plan / Take note và nút ✕ trên khung khi soạn** chỉ đưa về Panel layer bài học; trình soạn nội dung ở đợt 7.5.
15. **Cỡ chữ và vị trí các phần của khung** (tên bài trên khung, menu trái rộng bằng lề trái, nút số bên phải khung) là bản đầu, tinh chỉnh ở đợt 7.4 khi có Focus và thanh Task.
16. **Alt + ↑ / ↓ ngoài bài học** vẫn dời đối tượng như mũi tên thường (như trước).
17. **Mục 1 của Tự quyết 0.7.3 không cần sửa mã** (xem khối bàn giao).

## Đợt 0.7.3: mốc 7 · đợt 7.2 runtime (đã chạy test, xanh)
Theo `DE-XUAT-KE-HOACH-MOC-7.md` mục 5 và `SPEC.md` §6.9–6.11.
1. **Trạng thái chạy** (`src/player/runtime.ts`): `SlideRun.cur` (id bài học → id Task đang hiện), `SlideRun.reveal` (Task đang bật Hiện đáp án), `RunState.floatGen` (tăng mỗi lần khung nổi bị đóng do đổi / rời Task). Id Task **không bao giờ** nằm trong `run.open`.
2. **`visibleLayers(slide, open, cur)`** vẫn là hàm thuần: Task hiện hành đứng ngay sau layer bài học, dưới các layer phụ mở sau. Hàm mới `isSlot`, `slotChildren` đọc luật `open: 'slot'` từ sổ đăng ký (không viết điều kiện theo `kind`).
3. **`showLayer`**: đích là Task thì theo luật `slot` (thay, không chồng), bài học đang đóng thì mở trước; mở bài học (lần đầu hoặc mở lại) thì vào Task không ẩn đầu tiên, chưa có Task thì màn rỗng. **`closeLayer`** với Task: bỏ qua; với bài học: Task, layer phụ trong cây và khung nổi đóng theo, bỏ `cur`. **"Đảo hiện ẩn"** tới Task: bỏ qua. **`openTask`**: cùng nghĩa "hiện layer" tới Task, đích không phải Task thì bỏ qua.
4. **Sự kiện:** `enterTask` / `leaveTask` lọc theo nguồn (trigger không nguồn khớp mọi Task); đổi Task phát `leaveTask(cũ)` rồi `enterTask(mới)`; đóng bài học phát `leaveTask`; mở lại đúng Task đang hiện thì không phát gì.
5. **"Khi mở lại" của Task** (mặc định `reset` từ sổ): mỗi lần vào Task `reset` thì đối tượng của Task **và của các layer phụ sở hữu** về đầu (hiện / ẩn, trạng thái, hình đang hiện, bài làm quiz, cờ Hiện đáp án); `keep` giữ nguyên.
6. **Đổi / rời Task:** đóng layer phụ của Task cũ, đóng khung phóng to và khung xem nhanh, tăng `floatGen`. `Player.tsx` gắn `floatGen` vào khung Script, trạng thái toàn màn hình và "Note đã phóng to", nên các khung này đóng theo và không tự mở lại khi quay về.
7. **Lệnh Task** (`TASK_COMMANDS`, danh sách đăng ký): **Hiện đáp án** (chỉ khi `task.showAnswer` bật; dạng bật / tắt) và **Làm lại** (đặt lại Task và layer phụ bất kể "Khi mở lại", tắt Hiện đáp án). `rt.taskCommands()`, `rt.runTaskCommand(id)`, `rt.curTask()`, `rt.quizReveal()`. Cờ đi xuống `QuizView` qua `ctx.quizReveal`: quiz hiện mọi câu như đã chấm kèm đáp án đúng (chỉ đổi cách hiện, bài làm thật giữ nguyên); Quiz Card ở chế độ bài kiểm tra không áp. **Chưa có nút bấm** (thanh Task ở 7.4).
8. **`Player.tsx` (tạm tới 7.4):** layer Task không chặn bấm xuống layer bài học; nút ✕ của bài học vẽ trong lớp của Task đang hiện để không bị Block gốc che.
- **Kiểm đã viết (chưa chạy):** `src/player/runtime.test.ts`, nhóm "Layer Bài học và Task khi dạy": 7 tình huống của kế hoạch + 1 ca "ẩn layer / đảo hiện ẩn / mở Task sai đích không làm gì"; đổi tên ca cũ "vào Task, rời Task" (vẫn giữ: trigger không nguồn khớp mọi Task).
- **Đã chạy:** typecheck (`tsc -b`), lint (2 cảnh báo có từ trước), prettier. **Chưa chạy vitest, Playwright.**
- **Rủi ro kiểm:** kiểm trình duyệt cũ mở layer bài học của course mẫu (`m5-player` dòng 107 và 520) nay có thêm Task 1 vẽ trên bài học; đã giữ nút ✕ bấm được, còn lại báo khi chạy test.

## Tự quyết (0.7.3) (duyệt 15/11/2026: mục 1 có sửa, 2, 5; duyệt 16/11/2026: mục 3, 4, 6–9)
**Quyết định của người dùng (15/11/2026):**
- **Mục 1 duyệt, có sửa:** đổi Task hoặc đóng bài học thì **dừng cả video lẫn âm đang phát** (không chỉ âm). Chưa làm mã: chờ lệnh "code".
- **Mục 2 duyệt** (đổi Task đóng mọi khung nổi đang mở).
- **"Mở vẫn được" là mục 5** (Task ẩn: trigger "mở Task" / "hiện layer" vẫn mở được Task ẩn). Mục 3 (thứ tự sự kiện) chưa duyệt. Đã đính chính 15/11/2026.
- **Mục 3, 4, 6, 7, 8, 9:** chưa duyệt (mục 5 đã nhận "Mở vẫn được" ở trên).
- **Kiểm tay (làm sau):** người dùng sẽ kiểm tay theo các mục trên, nhất là mục 1 (dừng video và âm), 5 (Task ẩn), 7 (đóng bài học đóng cây layer) và 8 (Hiện đáp án). Ghi kết quả kiểm tay vào đây khi có.

- **Đổi Task hoặc đóng bài học thì dừng âm đang phát** (đặc tả chỉ nói "Video dừng"): nội dung Task cũ không còn trên màn, giống cách vào slide mới dừng âm.
- **Đổi Task đóng mọi khung nổi đang mở**, không dò khung nổi thuộc đối tượng nào: khi bài học mở, khung nổi chỉ mở được từ nội dung đang thấy.
- **Trạng thái đổi trước, sự kiện phát sau:** Task mới đã hiện rồi mới chạy trigger `leaveTask` (cũ) và `enterTask` (mới), đúng thứ tự đặc tả; nếu trigger `leaveTask` tự chuyển sang Task / slide khác thì `enterTask` của Task bị bỏ dở không phát.
- **Task `reset` đặt lại ở mọi lần vào** (kể cả lần đầu, khi đó không có gì để đặt lại); cờ Hiện đáp án cũng tắt. Task `keep` giữ cả cờ Hiện đáp án.
- **Task ẩn (`task.hidden`)** chỉ bị bỏ qua khi tự vào Task đầu; trigger "mở Task" / "hiện layer" vẫn mở được.
- **"Ẩn layer" không nêu đích, nguồn nằm trong Task:** không làm gì (đích suy ra là Task). Nút "đóng" trong layer phụ của Task vẫn đóng layer phụ như cũ.
- **Đóng bài học đóng mọi layer trong cây của nó** (layer phụ của các Task và của đối tượng trên chính layer bài học). Layer thường đóng vẫn như cũ (không kéo theo layer sở hữu).
- **Hiện đáp án là nút bật / tắt**; hiện bằng cách coi mọi câu là đã chấm (khóa trả lời khi đang hiện), không ghi vào bài làm, không phát `correct` / `wrong` / `complete`.
- **Hành động "Mở Task" ở Panel Trigger vẫn khóa** tới đợt 7.3 (đúng kế hoạch), dù runtime đã chạy.

## Đợt 0.7.1: mốc 7 · đợt 7.1 nền dữ liệu (đã chạy test: đỏ 1 ca kiểm, sửa ở 0.7.2, xanh)
Theo `DE-XUAT-KE-HOACH-MOC-7.md` mục 4 và `SPEC.md` §6 (bản 1.5).
1. **Sổ đăng ký kiểu layer** (`src/core/layerKinds.ts`, mới; SPEC §6.2): mỗi kiểu khai báo `label`, `icon`, `open` (`stack` / `slot`), `parent`, `max`, `props`, `box` (`clip` / `media` / `frame` / `parent`), `closeAlways`, `revisit`, `panel`, `media` mặc định, `menu`. Hàm đọc: `layerKind`, `layerProp`, `layerHasProp`, `hasCloseButton`, `layerRevisit`, `kindRoom`. Các chỗ viết điều kiện theo kiểu đã chuyển sang đọc sổ: nhãn kiểu và các mục / thuộc tính ở Panel layer (`Panel.tsx`), biểu tượng ở thanh bên (`Sidebar.tsx`), ghi chú khung ở `PanelInteract.tsx`, khung cắt ở `SlideView.tsx`, nhận biết layer media ở `LayerMedia.tsx`, menu "Layer mới ▾" (`Toolbar.tsx`), `addLayerOfKind` (`interact.ts`), nút ✕ khi dạy (`Player.tsx`), `hideOthers` / `pauseBase` / "Khi mở lại" (`runtime.ts`).
2. **Kiểu dữ liệu và schema bản 4** (`types.ts`, `docs/schema/course.schema.json`): `LayerKind` thêm `task`; `Layer.parent`, `Layer.task` (`showAnswer`, `look { bg, border }`, `hidden`); `lesson` mới (`title`, `label`, `plan`, `shell { menuColor, numbers, decor, focus }`); bỏ `Obj.task`, định nghĩa `task` cũ, `lesson.tasks / notes / menu / startTask`; `FORMAT_VERSION` = 4.
3. **Hàm chuyển 3 → 4** (`migrate.ts`, theo SPEC §2.1): mỗi `lesson.tasks[i]` thành layer `task` ngay sau layer bài học; đối tượng theo Task của tổ tiên ngoài cùng chuyển sang layer Task, bỏ khóa `task`; Block gốc (`layout.root`, hoặc Block cấp ngoài đầu tiên, không có thì tạo) khóa và phủ khung bài học; đối tượng đặt thẳng trong Task vào Block gốc dạng tự do; `grade.showAnswer` → `task.showAnswer`, `media.onRevisit = reset`; `notes` và `teacher` gộp thành `lesson.plan`; Task Quiz thành Task có Nút "Mở quiz" + trigger "hiện layer"; đối tượng chung ở lại layer bài học; `props.closeButton` của bài học bỏ; `owner` treo thì gỡ. Dữ liệu không có `lesson.tasks` chỉ nâng số bản.
4. **Bất biến §6.4** (`validate.ts`, `invariantErrors`): 6 luật, đọc `parent` / `max` / `box` / `props` từ sổ; nằm trong `validateCourse` nên chạy khi nhập tệp, khi mở course và **sau mỗi lần sửa** (lần sửa vi phạm bị từ chối, báo ở `lastError`).
5. **Hàm lõi** (`courseOps.ts`): `newLesson`, `newTask` (Block gốc khóa + Text tiêu đề), `newRootBlock`, `newLayerOfKind`, `defaultLessonBox`, `lessonOf`, `tasksOf`, `boxOf`, `rootBlockOf`, `ownedLayersOf`, `layerTree`, `cloneLayerTree`, `planLayerCopy` / `insertLayerCopy`, `deleteLayerImpact`, `removeLayerTree`, `moveLayerIn`, `syncTaskRoots`, `adoptStrays`; `cloneSlide` chuyển từ `commands.ts` sang đây và **đổi lại `parent`**.
6. **Lệnh** (`commands.ts`, `interact.ts`, `store.ts`): `duplicateLayer` chép cả cây (Task con, layer sở hữu, trigger có nguồn trong cây), bản sao Task đứng ngay sau bản gốc, layer bài học không nhân đôi được (báo dùng "Nhân đôi slide"); `deleteLayer` hỏi kèm số Task / layer phụ / trigger và xóa cả cây trong một bước hoàn tác (hết Task mồ côi, layer mồ côi); `moveLayer` (Task chỉ đổi thứ tự trong cùng bài học, bài học dời thì Task đi theo); `addTask` (chưa có nút); `setLayerBox` của bài học kéo Block gốc mọi Task theo trong cùng bước hoàn tác; `store.edit` đưa đối tượng đặt thẳng lên layer Task vào Block gốc. Bỏ hai chỗ tạm: `SlideView.rootObjects` và dòng lọc `o.task` ở `selectAll`; bỏ mọi chỗ gán `o.task`.
7. **Dữ liệu mẫu bản 4:** `docs/vi-du/course-mau.json` (3 slide: `sl1` bài 1 Animals có 4 Task `tk1`–`tk4`, `sl2` Card như cũ, `sl3` bài 2 Pets có 3 Task `tk21`–`tk23`) và `course-thu-nghiem.json` (scene đầu thay bằng 3 slide này). Bài 1: Task 1 tự do 2 màn (audio có Script `a_say`, nút Video, Icon Note, ảnh phóng to, nút "Gợi ý" mở layer phụ tự dựng `ly_hint`); Task 2 ba hàng (nút "Quiz nhanh" mở `ly_quiz`); Task 3 Quiz Card thường + Quiz đối tượng + một Text tự do, có Hiện đáp án; Task 4 Quiz tính điểm. Layer nền có nút "Làm ngay Task 3" (`openTask` → `tk3`). Bài 2: Task 2 đặt "Giữ nguyên". Giữ id `ly_base1`, `ly_lesson`, `ly_quiz`. Bản 3 cũ giữ ở `docs/vi-du/course-mau-ban-3.json` làm tài liệu kiểm hàm chuyển.
- **Kiểm đã viết (chưa chạy):** mới `src/core/lesson.test.ts` (47 ca: sổ đăng ký; course bản 4; chuyển 3 → 4; từng luật bất biến; `cloneSlide` / nhân đôi scene; `cloneLayerTree`; `deleteLayerImpact` và hoàn tác một bước; thứ tự Task; Block gốc). Sửa kiểm cũ theo bản 4: `core.test.ts`, `demo.test.ts`, `e2e/m1-data.spec.ts` (3 slide, 8 layer), `e2e/m6-quiz.spec.ts`, `e2e/cai-thien-4.spec.ts`.
- **Đã chạy:** typecheck, lint (2 cảnh báo có từ trước), prettier, build; một script dựng dữ liệu mẫu (gọi `validateCourse` để chắc tệp ghi ra hợp lệ, và in thử kết quả hàm chuyển trên bản 3). **Chưa chạy vitest, Playwright.**
- **Rủi ro kiểm:** kiểm trình duyệt cũ nào đếm slide / layer của course mẫu hoặc dựa vào layer bài học có đối tượng có thể đỏ; đã sửa chỗ tìm thấy bằng `grep` (`m1-data`), còn lại báo khi chạy test.

## Tự quyết (0.7.1) (đã duyệt 15/11/2026)
- **Bất biến kiểm ở mọi lần sửa, không chỉ ở chế độ phát triển** (đặc tả: "khi nhập tệp và sau mỗi lần sửa ở chế độ phát triển"): `store.edit` vốn đã kiểm hợp lệ mọi lần sửa nên gộp vào đó; lần sửa vi phạm bị từ chối thay vì chỉ ghi cảnh báo.
- **Đối tượng đặt thẳng lên layer Task tự vào Block gốc ở dạng "Tự do trong Block"** (giữ vị trí), làm ngay trong `store.edit`: để luật 6 không bị phá khi chèn / dán / kéo ra khỏi Block trước khi trình soạn Task (7.3) xong.
- **Block gốc đặt `locked: true`** ("khóa vị trí"); xóa hoặc bỏ Block gốc bị từ chối (vi phạm luật 6).
- **Sổ đăng ký có thêm khóa ngoài bảng §6.2:** `closeAlways` (nút ✕ luôn có), `media` (mặc định cho layer mới), `menu` (có trong "Layer mới ▾"); `box` có 4 giá trị `clip / media / frame / parent`. Biểu tượng layer Link giữ như cũ (`layers`), Task dùng `block`.
- **Layer bài học không có `props.closeButton`**: nút ✕ luôn có (đọc từ sổ); hàm chuyển bỏ khóa này.
- **Hàm chuyển:** id Task bản 3 dùng làm id layer Task (trigger vào / rời / mở Task cũ vẫn đúng); trùng id khác thì đặt `ly_<id>` và trỏ lại trigger; Block gốc phải tạo thì đặt id `<id layer>_root`; nút của Task Quiz tên "Mở quiz"; tên ghi chú thành H1, `#` / `##` trong ghi chú lùi thành H2 / H3, `- ` thành danh sách, `!audio(…)` thành khối media; lời giáo viên nằm dưới H1 "Task n · tên". **Slide bản 3 có từ 2 layer bài học không tự chuyển** (báo lỗi "tối đa 1"): bản 3 chưa từng tạo được layer bài học trong app.
- **Nhân đôi layer thường vẫn đặt bản sao trên cùng** (như cũ); chỉ bản sao Task đứng ngay sau bản gốc. Layer gốc của bản sao không còn `owner` (như cũ).
- **Xóa layer gỡ cả trigger có đích là đối tượng trong layer** (trước chỉ gỡ trigger trỏ tới layer hoặc có nguồn trong layer), để không còn trigger treo.
- **Dời layer bài học thì các Task đi theo**, đứng ngay sau nó; layer thường vẫn chen được vào giữa các Task (thanh bên phẳng tới 7.3).
- **Khung nội dung mặc định của bài học** = `300, 150, 1320, 780` trên khung 1920 × 1080, co theo tỉ lệ khung; course mẫu bản 4 dùng khung này (bản 3 cũ là cả khung).
- **Course mẫu:** thêm slide thứ ba cho bài 2 (không tách scene); `ly_quiz` thành layer phụ của Task 2; nút "Làm ngay Task 3" dùng hành động "mở Task" (chưa chạy tới 7.2); tệp âm `a_say` là 2 giây im lặng (chỉ để có Script).
- **Nút "Layer mới ▾ › Bài học" vẫn khóa** (ghi "Soạn được ở đợt 7.3") dù lệnh và dữ liệu đã có: chưa có "+ Task" và Panel bài học thì tạo ra cũng chưa soạn được.
- **Panel của bài học / Task ở 7.1** chỉ hiện các mục theo sổ (bài học: Nền, Thuộc tính không có "Nút ✕" và "Khi mở lại", Khung nội dung luôn bật; Task: "Khi mở lại") kèm một dòng ghi chú; Panel đầy đủ ở 7.3.

## Đề nghị sửa đặc tả (0.7.1) (đã duyệt 15/11/2026, đã áp vào `SPEC.md`)
- **§6.4:** đổi "sau mỗi lần sửa ở chế độ phát triển" thành "sau mỗi lần sửa" (xem Tự quyết), và thêm câu "đối tượng đặt thẳng lên layer Task được tự đưa vào Block gốc ở dạng tự do". *(Đã áp.)*
- **§6.2:** thêm các khóa `closeAlways`, `media`, `menu` vào bảng khai báo; ghi rõ 4 giá trị của `box`.
- **§6.12 "Nhân bản course tạo id bài học mới":** hiện nhân bản course chỉ đổi id course, id layer giữ nguyên. Khóa Take note có id course nên ghi chú vẫn không đi theo bản sao; đề nghị sửa câu thành "Nhân bản course tạo id course mới nên Take note không đi theo bản sao" (quyết ở đợt 7.5).
- **§2.1:** ghi thêm "slide bản 3 có từ 2 layer bài học không tự chuyển" nếu đồng ý với Tự quyết.

## Phiên 15/11/2026: thiết kế mốc 7, kiến trúc H (chỉ tài liệu, chưa code)
Nguồn quyết định: trao đổi của người dùng trong phiên; chi tiết ở `docs/DE-XUAT-LAYER-TASK-H.md` (đặc tả) và `docs/DE-XUAT-KE-HOACH-MOC-7.md` (kế hoạch).
- **So sánh phương án:** Layer › Task (A), Task = layer và bài học = slide (B), lai (C), bài học = Scene (D, bị loại vì phá cấu trúc nhất quán). Người dùng đề xuất mô hình Scene / Slide / Layer / Task; Claude phân tích Task = card hay Task = layer con và đề xuất **H = Task là layer con, thân là Block gốc (tự do), Task chức năng là mẫu**. Người dùng chấp nhận H.
- **Đã chốt:** Task thông tin cố định (Lesson plan do người soạn viết, Take note của giáo viên, ngoài tệp course, theo tài khoản); Task hoạt động đánh số ở menu phải; Focus mặc định tắt, phủ ~80 %; ✕ về layer nền; quiz thường chỉ đúng / sai; Task Quiz có điểm; bỏ `teacher`, `panes / ratio / swap`, `tries`, `startTask`, đối tượng chung (tạm gạt "form thiết kế"); mỗi slide tối đa 1 bài học (nhân đôi bài học = nhân đôi slide); `formatVersion` 4; khung ở `lesson.box`, màu theo token; Take note kho riêng IndexedDB; "Khi mở lại" của Task Giữ nguyên / Đặt lại (mặc định Đặt lại); **Task là đơn vị trình chiếu, không đánh giá hoàn thành**; **mọi nội dung phụ mở từ Task là khung nổi giới hạn trong khung bài học, có ✕, đóng khi đổi Task, không tự mở lại**; nút toàn màn hình của khung nổi phóng ra cả màn hình; chuyển Task chủ yếu bằng bấm menu, Alt + ↑ / ↓ chỉ là lựa chọn thêm; đối tượng chung của course bản 3 giữ trong layer bài học, mốc 7 không vẽ.
- **Kiểm tương thích H với app thật** (bản sao ở thư mục tạm, repo gốc không bị sửa): schema thật chỉ báo 2 lỗi cho mỗi Task (thiếu `kind: "task"`, thiếu `parent`); thêm `'task'` vào `LayerKind` chỉ gây **1** lỗi biên dịch (`Panel.tsx:1623`, bảng nhãn `KIND`); trình soạn soạn được Task như layer thường; app đã dành sẵn hành động `openTask` (tắt), sự kiện `enterTask` / `leaveTask`, "Tự do trong Block", Quiz Card đủ dạng, `layer.box`. **Các chỗ vỡ tìm ra:** (1) runtime thật **chồng** Task 1 lên Task 2 (cần luật `slot`); (2) `cloneSlide` đổi lại `owner` nhưng **không đổi `parent`**; (3) xóa layer bài học để lại Task mồ côi, hộp thoại không nhắc; (4) nhân đôi Task đặt bản sao ở cuối mảng, không chép layer phụ / trigger; (5) `gotoLayer` xóa vùng chọn khi đổi layer; (6) `matches()` cho `enterTask` / `leaveTask` khớp mọi nguồn; (7) `QuizAction` chưa có "hiện đáp án"; (8) `box` chỉ áp cho kind `normal`. Tất cả đã đưa vào kế hoạch (đợt 1–4).
- **Các bản thử artifact** (độc lập app, chỉ để trải nghiệm; không thuộc repo): bản H điều chỉnh https://claude.ai/artifact/UvdQud5BCMNChzGvzkkz2j.

## Đợt 0.6.27: sửa 2 ca đỏ của 0.6.26: đã chạy test, xanh (đơn vị 255/255, trình duyệt 337/337)
1. **H6 kéo chiều cao không làm ảnh biến mất** (`Stage.tsx`, `startImgResize`): kéo quá chỗ trống của card làm `useFit` ẩn bớt phần, kể cả ảnh và tay nắm. Nay mỗi giá trị mới ghi xong, nếu **số phần bị ẩn** (`data-hid` của `.lq` / `.lc`) **tăng** so với lúc bắt đầu kéo thì lùi về giá trị vừa ổn gần nhất và không nhận giá trị lớn hơn nữa. Hệ quả: ảnh chỉ cao tới mức card còn đủ chỗ cho các phần đang hiện; card nhỏ đã sát chỗ thì không kéo cao thêm được (người dùng kéo card cao hơn hoặc thu ảnh lại rồi kéo).
2. **Sửa kiểm D4 Ảnh chung** (`e2e/kiem-tay-5.spec.ts`): bấm nút "Đặt lại" của Khung ảnh bằng `.nth(-2)` (trước là `.last()`, nay trỏ nhầm nút Đặt lại đang khóa của Chiều cao ảnh chung).
3. **Kiểm H6 viết lại** (`e2e/kiem-tay-6.spec.ts`): card được làm cao hơn (`tall`) để có chỗ trống; thêm ca "kéo quá thì dừng, ảnh và tay nắm còn, không ẩn thêm phần" (10 ca của tệp).
- **Kết quả chạy test:** đơn vị 255/255; trình duyệt **337/337** (lần trước 334/336).

## Tự quyết (0.6.27) (đã duyệt 15/11/2026)
- **Giới hạn chiều cao theo "không ẩn thêm phần nào"** (đo `data-hid`, hai khung hình sau khi ghi), không tính trước theo pixel: đơn giản, dùng đúng cơ chế co của card. Có thể thấy ảnh nhấp nháy một khung hình khi vượt giới hạn rồi lùi.
- **Không báo bằng chữ** khi chạm giới hạn (tay nắm đơn giản dừng lại); thêm gợi ý nếu người dùng muốn.

## Đợt 0.6.26: kiểm tay 0.6.25 (4 việc): đã chạy test (đỏ 2 ca, sửa ở 0.6.27)
Nguồn: nhận xét / đề xuất của người dùng trong mục H của doc "Kiểm thử tay"; người dùng chốt 14/11/2026 và ra lệnh code cả 4 việc một lần.
1. **H7 đưa cả khối lên đầu Panel (Quiz Card)** (`reveal.ts`, `panel.css`): kiểm trên trình duyệt thật thấy bấm Câu hỏi đã cuộn ô Câu hỏi lên đầu nhưng **tiêu đề "Câu và đáp án" khuất ~124 px và dòng "Câu x / y" khuất ~88 px** (cuộn tới ô, không tới khối). Nay Quiz Card cuộn tới **cả khối `.ui-section`** chứa ô (Câu và đáp án, Nội dung chung, Chữ của card). Nhấp sáng cũng ở khối (`[data-reveal]` thêm style cho `.ui-section` và `[data-part-fields]`).
2. **H6 kéo chiều cao ảnh trên màn thao tác** (`Stage.tsx`, `stage.css`, `QuizView.tsx`, `PanelCard.tsx`, `quiz.ts`, schema): chọn một card có ảnh thì hiện **tay nắm ở mép dưới ảnh** (`data-testid="img-resize"`, `data-edge` = `q` / `card` / `shared`; bố cục ngang thì tay nắm ở mép phải, đổi bề rộng); kéo đổi, **bấm đúp về mặc định**; mỗi lần kéo là một bước hoàn tác. Ảnh câu hỏi của Quiz Card và ảnh Content Card ghi vào **`look.mediaPct`** (khóa đã có từ 0.6.12, ô "Khung ảnh (%)", 20–80 %, tính theo khung chứa: chiều cao của vùng câu hỏi / card; bố cục ngang là % chiều rộng). Ảnh chung của Quiz Card dùng khóa mới tùy chọn **`quiz.shared.imgH`** (chiều cao ảnh theo % bề rộng ảnh, 20–200; CSS `aspect-ratio: 100 / imgH`, nên co theo card): Panel › Nội dung chung thêm ô **"Chiều cao ảnh chung (% bề rộng)"** và nút Đặt lại. Schema thêm `imgH`; **`formatVersion` giữ 3** (khóa tùy chọn). Chưa áp cho ảnh đáp án, flashcard, cột Compare.
3. **Phần chưa có nội dung thì không hiện khung trên màn thao tác** (`QuizView.tsx`, `CardView.tsx`, `kit.tsx`, `CardLibrary.tsx`): Quiz Card: ảnh câu hỏi chỉ vẽ khi có ảnh (trước là ảnh mẫu); khối **Nội dung chung** rỗng không vẽ khung (trước chỉ ẩn khi dạy). Content Card: khung ảnh chỉ vẽ khi có ảnh hoặc video (kèm Nhãn góc, nút phát, thời lượng nằm trong khung); ảnh của cột Compare khi bật "ảnh" chỉ vẽ khi có ảnh; mặt Flashcard chỉ vẽ khung ảnh / video khi có tệp. Thêm cờ `sample` ở `CardEnv` (chỉ `CardThumb` của thư viện card đặt): **ảnh thu nhỏ trong thư viện vẫn vẽ khung mẫu** như cũ. Thêm nội dung qua Panel (ô tải lên tự bật phần như cũ).
4. **Gen Âm cho mọi nút âm** (`scriptOps.ts`, `PanelSpeech.tsx`, `PanelCard.tsx`, `PanelInteract.tsx`): `generateSpeech(objId, text, voice, target, tag)` ghi tệp mới vào đúng chỗ: `SpeechTarget` = `config` (nút Audio) / `audios` (âm thứ n của Hình, Text) / `card` (đường dẫn trong dữ liệu Content Card, Quiz Card; kèm phần cần bật). `SpeechSection` nhận `src`, `target`, `tag` (trạng thái "đang tạo" và hộp mở tách theo từng chỗ). Nút **"Tạo âm…"** đặt ngay dưới nút tải lên ở: mọi ô âm của card (`AssetRow`: Âm thanh của Content Card và mặt Flashcard, Âm thanh câu hỏi, Âm chung) và **từng chỗ âm của Hình / Text** (`SoundSection`, cả chỗ trống kế tiếp). **Một chỗ một âm:** tải lên hoặc Gen đè lên âm đang có thì hỏi "Thay âm đang có?" (nay cả ô âm của card); lời hỏi đổi thành "Mỗi chỗ gán âm chỉ có một âm… khỏi chỗ này."
- **Số phiên bản:** 0.6.26 (`package.json`, `package-lock.json`).
- **Kiểm đã viết (chưa chạy):** mới `e2e/kiem-tay-6.spec.ts` (9 ca: H7, khung rỗng và ảnh thu nhỏ thư viện, H6 ảnh câu hỏi / Content Card / ảnh chung, Gen Content Card / Quiz Card / Hình); sửa `e2e/kiem-tay-5.spec.ts` (D8 gắn ảnh trước; lời hỏi "Mỗi chỗ gán âm…"), `e2e/m6-card.spec.ts` (bấm phần Ảnh gắn ảnh trước), `e2e/kiem-tay-4c.spec.ts` (Nội dung chung rỗng không có khung).
- **Rủi ro kiểm (chưa chạy test):** mọi kiểm cũ cần khung ảnh / Nội dung chung rỗng trên màn thao tác có thể đỏ; đã sửa ba chỗ tìm thấy bằng `grep`, còn lại báo khi chạy test. Tay nắm đo DOM sau mỗi lần vẽ (`useLayoutEffect`, có chặn lặp) nên kiểm kéo cần chạy thật để xác nhận.

- **Kết quả chạy test 0.6.26 (14/11/2026):** đơn vị 255/255. Trình duyệt 334/336. Hai ca đỏ, đã chạy lại riêng và thấy đúng nguyên nhân:
  1. **`e2e/kiem-tay-6.spec.ts` H6 (kéo chiều cao ảnh câu hỏi) — lỗi của app:** kéo tay nắm lên `look.mediaPct` = 57 % thì card tràn, `useFit` ẩn phần ảnh (`data-hid` có `img`, không còn `.lq-media`) và tay nắm biến mất theo. Đã xác nhận bằng ca thăm dò tạm (đã xóa). **Hướng sửa đề xuất (chưa làm):** giới hạn chiều cao kéo theo chỗ còn trống của card (không để tràn), hoặc giữ ảnh là phần ưu tiên cuối khi ẩn; cần chốt.
  2. **`e2e/kiem-tay-5.spec.ts` D4 Ảnh chung — lỗi của kiểm:** `panel.getByRole('button', {name: 'Đặt lại'}).last()` nay trỏ vào nút Đặt lại của "Chiều cao ảnh chung" (mới thêm, đang khóa). **Sửa đề xuất:** chọn nút Đặt lại của khối Khung ảnh (ví dụ theo hàng có chữ "Khung ảnh").
  - Các ca khác của 0.6.26 (H7, khung rỗng, H6 Content Card và ảnh chung, Gen Âm cho Content Card / Quiz Card / Hình) đều xanh.
  - Số kiểm đã xanh không đổi sau khi xóa ca thăm dò; không sửa mã trong lúc chạy test (theo lệnh "chạy test").

## Tự quyết (0.6.26) (đã duyệt 15/11/2026)
- **Lưu chiều cao ảnh theo tỉ lệ, dùng lại `look.mediaPct`** cho ảnh câu hỏi và ảnh Content Card (không thêm khóa mới); chỉ ảnh chung cần khóa mới `shared.imgH` (theo % bề rộng, vì ảnh chung không có "vùng chứa" cao cố định để lấy %).
- **Tay nắm:** mép dưới (bố cục dọc) hoặc mép phải (bố cục ngang); không có tay nắm ở bố cục `cover` của Content Card. Quiz Card có cả ảnh chung và ảnh câu hỏi: tay nắm theo ảnh câu hỏi, trừ khi đang chọn phần "Nội dung chung".
- **Công tắc "Phần" giữ nguyên:** bật phần nhưng chưa có nội dung thì không hiện khung (người dùng đồng ý nguyên tắc, không trả lời riêng chuyện công tắc).
- **Nhãn góc, nút phát, thời lượng** của Content Card nằm trong khung ảnh nên cũng không hiện khi chưa có ảnh / video (cách đơn giản nhất, nhất quán với "không nội dung thì không khung").
- **`formatVersion` giữ 3** (`shared.imgH` tùy chọn, như `crop` / `imgPct` ở 0.6.25).
- **Âm là link / "Giọng máy" của Hình:** ô Gen không hỏi thay khi âm hiện có không phải tệp thư viện (`typeof src !== 'string'`).

## Đợt 0.6.25: kiểm thử tay 0.6.20–0.6.24 (12 việc): đã chạy test, xanh (đơn vị 255/255, trình duyệt 328/328)
Nguồn: doc "Kiểm thử tay · bản 0.6.20–0.6.24" (người dùng tick đạt cả 38 mục; 10 ý kiến → 12 việc, chốt 14/11/2026).
1. **A3 nút Menu course** (`TopBar.tsx`, `app.css`): biểu tượng ⋯ (ba chấm, rất mờ, chỉ thấy ô vuông) đổi thành **ba gạch ngang** (`menu`), nét 2, màu chữ `--ui-text`.
2. **B3 bảng điều khiển âm không bị cắt** (`fitCtl` ở `src/lecture/AudioBadge.tsx`): bảng mở theo phía mặc định; mỗi lần hiện ra (ResizeObserver) đo với `.lt-frame`, tràn thì **lật sang phía kia** của nút / đối tượng (gần lề trái thì hiện bên phải), còn tràn thì đẩy vào trong. Áp cho nút loa và đối tượng Audio (dùng chung `AudioCtlBar`); dấu `data-flip`.
3. **C4 ‹ Hình x/y › trên quick menu** (`quickItems.tsx`): Hình có từ 2 hình: nút ‹ (Hình trước), ô **"Hình x/y ▾"**, › (Hình sau) đứng đầu thanh (thay nút "Hình kế"); ô hình mở bảng: **Tải ảnh lên…** và bảng màu theme (chọn màu = hình màu đặc). Panel vẫn giữ bộ chuyển cũ.
4. **D4 Script cho mọi âm của card** (`AssetRow` ở `PanelCard.tsx`): mọi ô âm của Content Card / Quiz Card (âm câu hỏi, âm chung, âm của card, flashcard) đã có tệp thì có mục **"Script <tên âm>"** ngay dưới ô đó (Tạo / Xóa script, nhập / dán, sửa dòng), như âm của khối.
5. **D4 nút thu gọn / mở rộng** card soạn script (`PanelScript.tsx`): nút mũi tên ở cuối hàng B I U · Ngắt dòng; thu gọn thì chỉ còn thanh định dạng và dòng "n dòng (đang thu gọn)"; nhớ theo app (`script.folded`). Thêm icon UI `chevronUp`.
6. **D4 Ảnh chung chỉnh khung và độ rộng** (`QuizView.tsx`, `Stage.tsx`, `PanelCard.tsx`): Panel › Nội dung chung có **Khung ảnh** (Chỉnh khung / Đặt lại) và **Độ rộng ảnh (%)** 20–100; bấm đúp ảnh chung trên card cũng chỉnh khung (kéo dời, cuộn phóng 100–250 %, Esc xong). Khóa mới tùy chọn `quiz.shared.crop`, `quiz.shared.imgPct`; schema cập nhật, `formatVersion` giữ 3.
7. **D8 bấm một phần → khối của phần lên đầu Panel** (`reveal.ts`): bấm một phần của Content Card / Quiz Card thì Panel mở khối điều chỉnh riêng của phần (Content Card: mục "Phần: …", mở nếu đang gập; Quiz Card: dòng ô của phần) và **cuộn để khối đó nằm ở đầu vùng nhìn** (trước là cuộn "vừa đủ thấy", nên chỉ thấy dòng công tắc ở mục Phần). Phần không có khối riêng mới dùng dòng công tắc.
8. **E2 màu chữ trong Note** (`PanelNote.tsx`): thanh chung thêm nhóm "Màu chữ" (ink, primary, secondary, accent, success, danger của theme, như thanh sửa chữ của Text); lưu `<span data-color="token:…">`.
9. **E7 khung nhỏ Note chữ nhỏ hơn** (`NotePeek`): cỡ chữ và tiêu đề × 0,85 so với khung Note.
10. **Mục lục Note toàn màn hình** (`QuickNote`, `docHeadings` ở `FloatView.tsx`): khi toàn màn hình và Note có tiêu đề H1–H3: cột trái rộng 320 (đơn vị logic) liệt kê tiêu đề (thụt theo cấp), bấm thì cuộn nội dung tới tiêu đề đó. Khung 3:4 không có mục lục.
11. **F1 Gen Âm bố cục mới** (`PanelSpeech.tsx`, `Panel.tsx`): thứ tự ở Panel › Nội dung của Audio: Tệp (có nút **Gỡ âm**, hỏi) → Tải âm thanh lên… → **Tạo âm…** (bấm mới mở khối: **Script đầu vào**, Giọng đọc, nút **Gen**, đếm ký tự, Đóng) → Link → **Script trình chiếu**. Gen xong tên tệp hiện ở dòng Tệp. **Một nút một âm:** đang có âm mà tải tệp mới hoặc Gen thì hỏi "Thay âm đang có?… Nút Audio chỉ có một âm…" (Gỡ và tải lên / Gỡ và tạo âm); tệp cũ vẫn ở thư viện, Ctrl Z được.
12. **F4 hai ô script riêng:** Script đầu vào (khối Tạo âm) và **Script trình chiếu** (mục Script cũ, đổi tên, nằm dưới). Gen xong chữ đầu vào thành Script trình chiếu như cũ; bỏ lời nhắc "bấm Tạo script để có thời gian".
- **Kiểm đã viết:** mới `e2e/kiem-tay-5.spec.ts` (8 ca: A3, B3, C4, D4 script + thu gọn, D4 ảnh chung, D8, E2 / E7 / mục lục, F1 / F4); sửa `e2e/gen-am.spec.ts` (mở khối bằng "Tạo âm…", nhãn "Script đầu vào").
- **Kết quả chạy test:** lần đầu 3 kiểm đỏ, đều ở `kiem-tay-5`: (1) **lỗi của app, đã sửa:** đặt "Độ rộng ảnh" cho ảnh chung bắt ảnh 16:9 nên cao hơn; card tràn và tự ẩn Nhãn / Nội dung chung (`useFit`). Nay chỉ thu hẹp bề ngang, giữ chiều cao như cũ (`QuizView.tsx`); (2) **lỗi của kiểm:** màu chữ Note lưu mã màu (`#C73030`) như màu chữ của Text, không lưu `token:`; (3) **lỗi của kiểm:** tên tệp Gen Âm là 5 từ đầu "Hello Tom. I like cats..mp3". Sửa xong chạy lại: xanh. Số phiên bản giữ 0.6.25 (sửa lỗi ngay trong đợt, người dùng chưa kiểm).

## Tự quyết (0.6.25) (đã duyệt 15/11/2026)
- **Đổi lệnh "chia hai đợt"**: người dùng ra lệnh code cả 12 việc một lần nên chỉ một số phiên bản 0.6.25.
- **Bảng điều khiển âm**: đo bằng trình duyệt lúc hiện ra (không đoán theo vị trí đối tượng); áp cả lề phải.
- **‹ Hình x/y ›** chỉ hiện khi chọn một Hình có từ 2 hình; Hình một hình giữ nút Màu / Đổi ảnh như cũ. Chọn màu ở ô hình lưu mã màu (như bảng màu quick menu), bỏ ảnh và khung cắt của hình đó.
- **Script của âm trong card**: hiện cho mọi âm đã tải lên trong card (không chỉ Quiz Card) để thống nhất; âm là link thì không có Script.
- **Thu gọn script** nhớ chung cho mọi mục Script của app, không lưu vào course.
- **Độ rộng ảnh chung**: 100 % (mặc định) giữ cỡ cũ (hết bề ngang, cao cố định); dưới 100 % thì thu hẹp bề ngang, căn giữa, giữ chiều cao (không đổi sang 16:9 vì cao hơn làm card tràn).
- **Mục lục** chỉ ở toàn màn hình (theo lời người dùng); chữ mục lục bằng 0,75 cỡ đoạn; nền `paper`, đường kẻ `line` của theme.
- **Màu chữ Note**: 6 màu chính của theme (như Text), chưa có ô mã màu riêng.
- **Gỡ âm**: thêm nút thùng rác ở dòng Tệp của Audio để "xóa mục kia" rõ ràng; Link vẫn sửa thẳng (không hỏi) như cũ.
- **Mức chữ khung nhỏ**: 0,85.

## Đợt 0.6.24: Gen Âm (kiểm tay lần 4: F14): đã chạy test, xanh
- **Lõi** `src/core/tts.ts` (mới): `synthesize(text, voice, cfg)` gọi `POST /v1/audio/speech` của OpenAI (`tts-1`, `mp3`, JSON `{ model, input, voice, response_format }`); chữ trống hoặc dài hơn **4096** ký tự thì báo lỗi, **không gửi**; lỗi 401 / 403 báo khóa sai, lỗi khác báo mã và lời của dịch vụ (dùng `SttError`). Dùng chung khóa và địa chỉ với tạo script (`sc.stt`); cờ đồng ý riêng `ttsConsent` (hỏi lần đầu, nói rõ là **chữ** được gửi). Sáu giọng của `tts-1`: alloy (mặc định), echo, fable, onyx, nova, shimmer. Tên tệp tạo ra = 5 từ đầu của chữ + `.mp3`.
- **Lệnh** `generateSpeech` (`src/app/scriptOps.ts`): gửi chữ, đọc tệp thành data URL, **một bước hoàn tác**: thêm tệp vào thư viện như tệp tải lên, gán cho đối tượng Audio (`config.src`), chữ đã nhập thành **script nhập tay** của tệp mới (mỗi dòng một dòng, chưa có thời gian); báo "bấm Tạo script để có thời gian". Có trạng thái "Đang tạo âm… Hủy" (dùng chung bảng trạng thái với tạo script).
- **Panel** (`src/app/PanelSpeech.tsx`, mục Nội dung của đối tượng Audio, dưới Script): ô "Chữ để tạo âm" (sẵn chữ của script tệp đang gán nếu có), ô "Giọng đọc", đếm ký tự "n / 4096" (đỏ khi vượt), nút **Tạo âm** (tắt khi trống hoặc vượt). Đã có âm thì hỏi "Thay âm đang có?" trước khi gửi (tệp cũ vẫn ở thư viện).
- **Kiểm đã viết (chưa chạy):** mới `src/core/tts.test.ts` (4 ca), `e2e/gen-am.spec.ts` (2 ca, giả lập OpenAI bằng `page.route`).

## Tự quyết (0.6.24) (người dùng đã cho phép tự quyết)
- **Gen Âm chỉ ở đối tượng Audio** (đặc tả nói "Panel Audio"); âm của Hình / Text và layer Audio chưa có (thêm sau nếu cần).
- **Chữ và giọng** không lưu vào course (chỉ là ô nhập trên Panel); mở lại Panel thì chữ lấy lại từ script của tệp đang gán.
- **Tên tệp** lấy 5 từ đầu của chữ.
- **Thay âm đang có** hỏi trước (không phải xóa nhưng dễ nhầm); tệp cũ giữ ở thư viện.

## Đợt 0.6.23: Icon Note (kiểm tay lần 4: F18, F19): đã chạy test, xanh
- **F18 soạn Note liền mạch** (`src/app/PanelNote.tsx`): bỏ khung riêng, thanh riêng và các nút "+ Đoạn / + Tiêu đề / + Danh sách" của từng khối. Nội dung là **một card như trang viết**; các khối nối tiếp nhau, kiểu chữ hiện ngay (tiêu đề to, danh sách có vạch trái). Trên trang có **một thanh chung**: ô **Kiểu khối** (áp cho khối đang gõ), Đậm / Nghiêng / Gạch chân, và hàng **+ Ảnh, + Video, + Link video, + Audio**. **Enter** ngắt khối tại con trỏ (phần sau thành đoạn mới); trong danh sách Enter là mục mới; **Backspace ở đầu khối** nối với khối trên (khối trên là media thì không nối). Media **chèn tại con trỏ**: con trỏ giữa đoạn thì đoạn bị ngắt làm hai, media nằm giữa; đầu khối thì chèn trước; cuối khối / danh sách / media đang chọn thì chèn sau; chưa đặt con trỏ thì thêm cuối trang. Media trong trang là một hàng (ảnh nhỏ hoặc nhãn Video / Audio, tên tệp); rê chuột hiện nút lên / xuống / xóa (xóa có hỏi). Trang trống hoặc cuối trang là media thì luôn có một đoạn trống để gõ (chỉ lưu khi có chữ); rời trang thì bỏ các đoạn trống ở cuối. Hàm mới ở `src/lecture/doc.ts`: `insertAtCaret`, `splitBlock`, `mergeBack`. Hàm `caretSplit` chuyển từ `PanelScript.tsx` sang `src/app/richEdit.ts` (Script và Note dùng chung). Dữ liệu `config.note` không đổi.
- **F19 khung nhỏ cạnh nút** (`NotePeek` ở `src/lecture/FloatView.tsx`, `src/player/Player.tsx`): khi dạy bấm Icon Note thì hiện khung nhỏ ngay cạnh nút (bên phải nếu đủ chỗ, không thì bên trái; giữ trong khung slide), không nền tối, không dừng âm; có tiêu đề, **ảnh đầu** (nếu khối đầu là ảnh) hoặc **đoạn chữ ngắn** (chữ các khối đầu, cắt ở 160 ký tự có dấu …) và nút **Phóng to**. Bấm phóng to (hoặc bấm ảnh / chữ) thì mở khung Note như cũ (3:4 hoặc toàn màn hình theo "Mở ở"). Bấm ra ngoài khung nhỏ hoặc Esc thì đóng.
- **Kiểm đã viết (chưa chạy):** sửa `e2e/icon-note.spec.ts` (ca soạn viết lại theo trang liền mạch, có chèn ảnh tại con trỏ; ca khi dạy thêm bước phóng to); mới `e2e/kiem-tay-4d.spec.ts` (4 ca: Enter / Backspace; chỗ gõ sau ảnh; khung nhỏ có chữ ngắn, vị trí, bấm ngoài, Esc; khung nhỏ có ảnh, mở sang trái, phóng to); `src/lecture/doc.test.ts` thêm 3 ca.

## Tự quyết (0.6.23) (người dùng đã cho phép tự quyết)
- **Thêm khối mới** chỉ bằng Enter (bỏ nút "+ Đoạn / + Tiêu đề / + Danh sách"); đổi kiểu bằng ô Kiểu khối trên thanh.
- **Xóa chữ** là sửa chữ bình thường (không hỏi); chỉ xóa **media** mới hỏi.
- **Khung nhỏ** rộng 440, cao tối đa 400 (đơn vị logic); bấm ảnh / chữ trong khung nhỏ cũng phóng to.
- **Esc ở khung Note 3:4** đóng hẳn (không quay về khung nhỏ); toàn màn hình thì Esc về 3:4 như cũ.

## Đợt 0.6.22: Quiz và Card (kiểm tay lần 4: D1–D3, F1–F3, F11, F12): đã chạy test, xanh
- **D1 khoảng Quiz Card** (SPEC §5.1): `themeLook` nhóm `quiz` lấy khoảng mặc định từ token `space.md` (theme mặc định 20, trước là `card.gap` 12 = `space.sm`); theme có `quiz.gap` thì dùng nó. Content Card giữ `card.gap`. Đã chỉnh riêng (`look.gap`) thì giữ.
- **D2 Bố cục đáp án** (`optView.layout` = `preset | col | row`): Panel đổi "Mẫu / Dọc / Lưới 2 / Lưới 3" thành **Mẫu / Dọc / Ngang**; chọn Ngang thì có ô **Số cột** (mặc định bằng số đáp án, 1 → số đáp án). Áp cho Quiz Card và Quiz đối tượng; Quiz đối tượng bỏ ô "Số cột" riêng (khóa cũ `config.cols` vẫn đọc khi bố cục là Mẫu). Dữ liệu cũ `optView.cols` đọc thành Dọc (1) / Ngang (2, 3) lúc vẽ, không ghi lại (`optLayoutOf`, `optColsOf` ở `src/lecture/card/quiz.ts`). Bố cục người soạn chọn thắng bố cục của mẫu (kể cả mẫu "nhiều câu cùng lúc").
- **D3 khung thả bao quanh ảnh đích:** ghép cặp / thẻ trên–đích dưới có ô đích là Ảnh: ảnh nằm trong khung thả (`lq-slot--pic`), thẻ thả vào nằm dưới ảnh trong cùng khung; ô đích chữ như cũ.
- **F1 Nội dung chung** (`quiz.shared` = { text?, img?, audio?, video? }): phần mới "Nội dung chung" (tắt sẵn) ở mục Phần; bật thì Panel có mục "Nội dung chung" (Chữ chung, Ảnh chung, Âm chung, Video chung); trên card hiện trên các câu: video (có thì thay ảnh, khi dạy có thanh điều khiển), ảnh, nút nghe, chữ (sửa tại chỗ được). Khi soạn mà chưa có gì thì hiện chữ mẫu "Nội dung chung"; khi dạy thì ẩn.
- **F2 Audio theo khối trong card:** thành phần chung `CardSound` (`src/lecture/card/kit.tsx`) cho nút nghe của Content Card, âm câu hỏi và âm chung của Quiz Card: bấm phát, đang phát là nút **Dừng nền đỏ** (`--lc-no`), rê chuột / đưa tiêu điểm thì hiện bảng điều khiển (thanh thời gian, Tạm dừng, Nghe lại, Script) như nút loa.
- **F3 ‹ Câu x / y ›:** Panel Quiz Card có bộ chuyển (`question-stepper`) trên danh sách câu; quick menu có nút ‹ › hai bên ô "Câu x/y ▾" (trước nằm ở cuối, dễ bị đẩy vào ⋯).
- **F11 màu nhãn Auto** (`look.labelColor`): ô "Màu nhãn" ở mục Kiểu của Content Card và Quiz Card, có nút Auto; Auto = màu nhấn (đã tự đổi cho dễ thấy trên nền); chữ trên nhãn tự chọn màu dễ đọc (≥ 4,5 : 1). Biến CSS `--lc-label`, `--lc-on-label`; "Về theme" bỏ cả màu nhãn.
- **F12 bấm một lần:** Content Card / Quiz Card: lần bấm đầu vào một phần đã chọn card **và** phần đó (đối tượng khác vẫn cần đang chọn); Panel mở mục và cuộn tới ô của phần, nhấp sáng (`revealPart` ở `src/app/reveal.ts`; Content Card: khối ô của phần `[data-part-fields]`; Quiz Card: ô Nhãn, Hướng dẫn, Chữ nút Submit, Câu hỏi, Đáp án, Gợi ý, Giải thích, Ảnh câu hỏi, Chữ chung; phần khác: dòng bật / tắt phần).
- **Schema:** `quizCardData.optView.layout`, `optView.cols` tối đa 12, `quizCardData.shared`, `cardLook.labelColor` (dùng cho `look` của Content Card và Quiz Card). Khóa tùy chọn, `formatVersion` giữ 3.
- **Kiểm đã viết (chưa chạy):** mới `e2e/kiem-tay-4c.spec.ts` (8 ca: D1, D2 ×2, D3, F1 / F2, F3, F11, F12); sửa ca "A" của `e2e/kiem-tay-3c.spec.ts` theo bố cục Ngang; `src/lecture/card/quiz.test.ts` (bố cục đáp án, dữ liệu cũ), `src/lecture/card/model.test.ts` (khoảng Quiz Card, màu nhãn).

## Tự quyết (0.6.22) (người dùng đã cho phép tự quyết)
- **Token khoảng:** đặc tả ghi `spacing.md`, theme thật tên nhóm là `space` nên dùng `space.md`.
- **Màu nhãn** là màu **nền** của nhãn (chip); chữ trên nhãn tự đổi cho dễ đọc. Áp cho mọi nhãn dạng chip (cả "Nhãn góc").
- **Đổi bố cục** (Mẫu / Dọc / Ngang) thì bỏ số cột đã đặt; Ngang luôn bắt đầu bằng số đáp án. Số cột tối đa bằng số đáp án.
- **Nội dung chung:** có video thì chỉ hiện video (không hiện cả ảnh); âm chung chưa có tệp thì không có nút nghe (không máy đọc chữ chung).
- **Nút nghe khi đang phát** đổi biểu tượng tạm dừng thành biểu tượng dừng (vuông) cho giống nút loa.
- **F12** chỉ áp cho Content Card / Quiz Card; Quiz đối tượng và đáp án của nó vẫn cần bấm lần hai như cũ.

## Đợt 0.6.21: loa, Audio, Video, Icon (kiểm tay lần 4: F4, F5, F10, F16, F17, F20): đã chạy test, xanh (đơn vị 244/244, trình duyệt 306/306)
- **F4 màu nút loa tự động** (SPEC §10.2): hàm mới `speakerColors(theme, behind, playing)` ở `src/lecture/theme.ts`: nền chọn trong `accent` → `ink` → `card` (cái đầu tiên tương phản ≥ 3 : 1 với màu phía sau; không có thì cái cao nhất); không biết màu phía sau (Hình là ảnh chụp, layer có ảnh nền) thì `ink`; biểu tượng lấy màu dễ đọc (≥ 4,5 : 1); viền trắng `onAccent` 2 đơn vị, không tách được khỏi nền nút thì `ink`. Màu phía sau (`ObjectView`): Hình màu đặc lấy màu hình; đối tượng có nền lấy nền; không có thì nền Block cha, rồi nền layer (mặc định `paper`). Áp cho nút loa bấm được (`AudioBadge`) và biểu tượng báo trước media không bấm được.
- **F5 đang phát là Dừng nền đỏ:** nút loa của Hình / Text và đối tượng Audio đang phát: nền `danger`, biểu tượng `onDanger`, viền như trên.
- **F16 Audio độc lập:** đã phát / dừng khi bấm và có bảng điều khiển khi rê chuột từ 0.6.19; nay thêm màu Dừng đỏ cho giống nút loa.
- **F10 ‹ Hình x / n ›** (`ItemList` ở `src/app/Panel.tsx`): có từ 2 hình / nội dung thì có bộ chuyển (nút ‹ ›, nhãn "Hình 1 · 2 / 3"), chuyển thì màn thao tác hiện hình đó (`showItem`); dòng dưới ghi âm của hình đó ("Âm: tên tệp", giọng máy, hoặc "Chưa có âm"); mục Âm thanh vẫn đánh dấu âm đang dùng. Thêm biểu tượng UI `chevronLeft`.
- **F17 cỡ Video:** cỡ sẵn theo chiều cao như icon (XS 48, S 64, M 96, L 128), rộng 16:9 làm tròn 85 / 114 / 171 / 228; Video mới 171 × 96 (`src/core/courseOps.ts`). Video cũ giữ cỡ.
- **F20 Icon không nền:** chọn "Không màu" ở ô Nền của Icon thì lưu `fill: 'none'` và `color` = màu nền trước đó (token hoặc mã), một bước hoàn tác.
- **Kết quả chạy test:** lần đầu 1 kiểm đỏ (`kiem-tay-4b` F17) do **lỗi của kiểm**: tìm nút cỡ bằng tên "S" khớp cả "XS" (strict mode). Đã sửa bằng `exact: true`; chạy lại toàn bộ: xanh. App không đổi.
- **Kiểm đã viết:** mới `e2e/kiem-tay-4b.spec.ts` (5 ca: F4 / F5 nút loa trên nền trắng / cam và khi phát; F5 / F16 Audio; F10; F17; F20); `src/lecture/theme.test.ts` thêm 3 ca `speakerColors`; sửa `e2e/nut-media.spec.ts` (cỡ L của Video nay 228 × 128).

## Tự quyết (0.6.21) (người dùng đã cho phép tự quyết)
- **Thứ tự chọn màu nền nút loa** là `accent` trước (màu nhấn cam của theme mặc định), rồi `ink`, rồi `card`; nên trên nền sáng nút loa nay là màu cam thay cho xanh `primary`.
- **Bảng điều khiển** (thanh thời gian, Tạm dừng, Nghe lại) giữ viền màu chính như cũ; chỉ nút loa đổi màu.
- **Nhãn bộ chuyển** ghi cả tên ("Hình 0", đánh số từ 0 như danh sách) và vị trí "1 / 3" để không lẫn.
- **F20 với Icon không có khung tròn** (mặc định đã không nền): chọn "Không màu" thì giữ màu biểu tượng (không có nền cũ để lấy).

## Đợt 0.6.20: thanh trên, dán, Script (kiểm tay lần 4: L1–L4, F6–F9, F13, F15): đã chạy test, xanh (đơn vị 241/241, trình duyệt 301/301)
- **L1 thanh trên** (SPEC §8.1): cửa sổ tối thiểu 1024 px (`body` trước là 1280 px nên cửa sổ hẹp hơn bị cắt mất nút ⋯). Mọi nút giữ cỡ, chỉ tên course co lại (cắt bằng …); dưới 1280 px nút Theme hẹp lại và bỏ chữ "Theme: ". Nút menu course có viền và nền nhạt (`topbar__more`). Sửa `src/ui/base.css`, `src/app/app.css`, `src/app/TopBar.tsx`.
- **L2 dán** (SPEC §8.6): Ctrl C / X ghi dấu `storycraft:objects:…` vào bảng tạm hệ điều hành (`navigator.clipboard.writeText`, lỗi thì bỏ qua); sự kiện dán thấy đúng dấu thì dán đối tượng nội bộ dù có ảnh. Sửa `src/app/commands.ts` (`clipboardMark`), `src/app/shortcuts.ts`.
- **L3 tô từng từ cả dòng có định dạng** (SPEC §12.4): `wordPieces` tách chữ có định dạng thành mảnh theo từ (một từ có thể nằm trên nhiều đoạn), `wordStarts` dùng thời gian từ thật nếu đủ số từ, lệch thì chia thời gian của dòng theo độ dài chữ; `runNode` (tách từ `RichText`) vẽ từng mảnh giữ định dạng. Bỏ `timedLines`, `wordTokens`.
- **L4 script nhập tay chỉ hiển thị:** `activeLine` chỉ tính dòng có thời gian; dòng chưa có thời gian không tô, không mờ, không bấm nhảy (không còn chia theo độ dài chữ cả bài). Script lẫn (dòng có / chưa có thời gian) thì chỉ dòng có thời gian chạy theo âm.
- **Khung Script khi dạy** (`src/lecture/ScriptView.tsx`, SPEC §10.4): F6 Phát / Dừng một nút (`script-play` ↔ `script-stop`), Tạm dừng chỉ bật khi có âm, lúc tạm dừng thành "Phát tiếp"; thanh thời gian hết bề ngang, đồng hồ dưới thanh. F7 nút −A / A / +A (7 mức 0,7–2,1; A về mặc định). F8 có dòng đang đọc thì dòng khác mờ (độ mờ 0,55) và mảnh (300).
- **Panel › Script** (`src/app/PanelScript.tsx`): F9 có script thì nút "Tạo script" thành **"Xóa script"** (hỏi), xóa xong trở lại "Tạo script"; bỏ nút "Tạo lại script" và nút ✕ Xóa script cũ ở cuối. F13 thanh định dạng, các dòng và "+ Dòng" nằm trong card viền mờ (`pn-script__card`). F15 bỏ nút Gộp dòng (biểu tượng link); vẫn gộp bằng Backspace ở đầu dòng.
- **Kết quả chạy test:** lần đầu 1 kiểm đỏ (`m4-theme` "đổi theme không làm đổi điểm ảnh nào của UI app") do **lỗi của mình**: quy tắc `.topbar__more:hover` (viền đổi màu khi rê chuột, có hiệu ứng chuyển 150 ms) làm ảnh chụp trước / sau khác nhau vì chụp lúc nút ⋯ đang chuyển từ hover về thường (sau khi bấm mục menu). Đã bỏ riêng quy tắc hover đó (nút ⋯ vẫn có viền và nền nhạt); chạy lại: xanh.
- **Kiểm đã viết:** mới `e2e/kiem-tay-4.spec.ts` (thanh trên ở 1024 / 1100 / 1280 px; Ctrl X / V card khi bảng tạm có ảnh, và ảnh chép sau vẫn thành Hình); `e2e/script-khi-day.spec.ts` sửa ca Panel (bỏ nút Gộp) và ca khung Script (một nút Phát / Dừng, Phát tiếp, thanh thời gian / đồng hồ, −A A +A, dòng mờ), thêm 2 ca (dòng có định dạng tô từng từ; script tay không tô, không nhảy); `e2e/script-audio.spec.ts` (Tạo ↔ Xóa script, card viền); `src/lecture/script.test.ts` viết lại theo hàm mới.

## Tự quyết (0.6.20) (người dùng đã cho phép tự quyết)
- **Nút Theme ở cửa sổ hẹp** chỉ còn tên theme (bỏ "Theme: "); nút Xem trước giữ nguyên chữ (đủ chỗ ở 1024 px).
- **Dấu trong bảng tạm** là chữ thường `storycraft:objects:<mã>`: dán sang app khác sẽ ra chuỗi này.
- **Tô từng từ** chỉ khi script có `words` (từ OpenAI); script có thời gian dòng mà không có `words` thì tô cả dòng như cũ.
- **Mức cỡ chữ (−A / +A)** không lưu, mở lại khung thì về mặc định.
- **Nút Dừng** ở khung Script giữ màu chính của theme; màu đỏ khi đang phát (F5) làm ở Đợt 2 cho nút loa / Audio.

## Kiểm tay lần 4 · bản 0.6.19 (người dùng ghi trên doc 14/11/2026; mình kiểm lại bằng trình duyệt; đã chốt, chưa code)
**Thống kê: 38 mục = 4 lỗi, 2 quyết định, 3 nhận xét thiết kế, 20 đề xuất, 9 mục kiểm tay đã đạt hoặc đã xác nhận.** Tick toàn bộ B1–B8, C, A1, A3 (ba mục đầu), A4–A7; còn lại là ý kiến dưới đây. Bảng lỗi (D) của doc để trống.

**Lỗi (L)**
- **L1 Menu ⋯ biến mất:** xác nhận. Cửa sổ hẹp hơn 1280 px thì thanh trên tràn, nút ⋯ (ở 1024 px nằm tại x = 1129) và "Hoàn thành" bị đẩy ra ngoài; nút ⋯ cũng mờ. Đây cũng là lý do **s3-10** (= "Menu course (⋯) › Giảm chuyển động", mục thứ 10 của phần A trang kiểm 0.6.12) chưa tick và A2 / B1 người dùng không tìm thấy menu. → Đợt 1.
- **L2 Ctrl X / V Card ra một Hình:** **đã tái hiện (14/11/2026).** Người dùng: chọn Content Card, Ctrl X, đưa chuột sang chỗ khác, Ctrl V thì ra một khối hình chứ không phải cả card. **Nguyên nhân:** `onPaste` (`src/app/shortcuts.ts`) ưu tiên ảnh trong bảng tạm hệ điều hành (chèn thành Hình); Ctrl C / X chỉ lưu vào biến nội bộ `clip` (`commands.ts`) mà không đụng bảng tạm hệ điều hành, nên nếu bảng tạm còn một ảnh cũ (ảnh chụp màn hình, ảnh chép từ nơi khác) thì Ctrl V dán ảnh đó. Mình dựng lại bằng trình duyệt: đặt ảnh vào bảng tạm, cắt card, dán → ra "Ảnh" thay vì card. **Cách sửa:** Ctrl C / X ghi một dấu chữ vào bảng tạm hệ điều hành (ghi đè ảnh cũ); khi dán, thấy dấu đó thì dán đối tượng nội bộ dù có ảnh. Đã thêm một câu vào SPEC §8.6. → **Đợt 1 (0.6.20)**, kèm một kiểm tự động.
- **L3 Tô từng từ khi dạy:** chỉ có khi dòng là chữ thường và đủ số từ; dòng có Đậm / Nghiêng / Gạch chân hoặc lệch số từ thì chỉ tô cả dòng (`wordTokens` ở `src/lecture/script.ts`), nên "có câu tô chạy, có câu không". → Đợt 1.
- **L4 Script nhập tay:** hiện tô cả dòng theo độ dài chữ. **Người dùng chốt: không tô gì cả, chỉ hiển thị.** → Đợt 1.

**Quyết định:** Q1 "Khi mở lại" mặc định **Giữ nguyên** (đúng đặc tả, không đổi). Q2 gọi OpenAI từ trình duyệt **đã chạy được** (CORS ổn). Mình không kiểm được vì môi trường chặn mạng.

**Nhận xét thiết kế Quiz (D1–D3):** D1 các thành phần dính sát, chưa cân đối; D2 "Số cột" vô tác dụng, đưa xuống "Bố cục đáp án" Mẫu / Dọc / Ngang (Ngang: số cột mặc định bằng số đáp án); D3 ghép cặp có ô đích Ảnh: khung thả phải bao quanh ảnh đích, thẻ thả vào thành một khối. → Đợt 3.

**Đề xuất (F1–F20)**
- Quiz / Card (Đợt 3): F1 Nội dung chung; F2 audio chung và audio câu theo chế độ Audio theo khối; F3 ‹ Câu x / y ›; F11 màu nhãn Auto; F12 bấm một lần chọn card và Panel nhảy tới phần.
- Script và Panel Script (Đợt 1): F6 Phát / Dừng một nút, Tạm dừng bật khi đang phát, thanh thời gian dài, giờ dưới thanh; F7 −A A +A; F8 câu chưa tới / đã qua mỏng và mờ; F9 Tạo script ↔ Xóa script; F13 card viền mờ; F15 bỏ nút Gộp (link).
- Loa, Audio, Video, Icon (Đợt 2): F4 màu nút loa tự động, viền trắng; F5 đang phát là Dừng nền đỏ; F10 ‹ Hình x › kèm âm; F16 Audio độc lập phát như loa trong khối; F17 Video cao bằng icon (85 / 114 / 171 / 228 × 48 / 64 / 96 / 128); F20 Icon không nền.
- Icon Note (Đợt 4): F18 soạn kiểu blog liền mạch, chèn media tại con trỏ; F19 bấm ra khung nhỏ cạnh nút, có nút phóng to mở khung 3:4 / toàn màn hình.
- **F14 Gen Âm** (Đợt 5, người dùng chốt đưa vào mốc 6; mình hiểu "F4/ cứ đưa vào luôn" là F14): nhập script, tạo ra âm bằng OpenAI TTS, sau đó vẫn Tạo script để chạy highlight.

## Kế hoạch 0.6.20–0.6.24 (chờ lệnh "code" từng đợt; đều thuộc mốc 6)
1. **0.6.20 · Thanh trên, Script, dán:** L1, L2, L3, L4, F6–F9, F13, F15. Schema không đổi.
2. **0.6.21 · Loa, Audio, Video, Icon:** F4, F5, F10, F16, F17, F20. Khóa mới `config.shape = none` hoặc tương đương (tùy chọn, `formatVersion` giữ 3).
3. **0.6.22 · Quiz và Card:** D1–D3, F1–F3, F11, F12. Khóa mới tùy chọn: `quiz.shared`, `optView.layout`, `look.labelColor`; cập nhật `course.schema.json`, `formatVersion` giữ 3, dữ liệu cũ đọc được (cols cũ → `col` / `row`).
4. **0.6.23 · Icon Note:** F18, F19. Dữ liệu `config.note` không đổi.
5. **0.6.24 · Gen Âm:** F14 (`src/core/tts.ts` mới, mục "Tạo âm từ script" ở Panel Audio, dùng chung khóa `sc.stt`).
- Mỗi đợt: tăng số phiên bản, viết kiểm tự động (chưa chạy), cập nhật `schema` nếu cần, ghi nhật ký, rồi dừng chờ "chạy test".

## Tự quyết (kiểm tay lần 4) (chờ người dùng duyệt)
- **"Không nền" của Icon (F20):** hiểu "màu Icon chính là màu nền" là: lúc đổi từ có nền sang không nền, màu biểu tượng lấy luôn màu nền đang có (để vẫn nhìn rõ), sau đó chỉnh ở ô Màu.
- **Video (F17):** chiều rộng 16:9 làm tròn 85 / 114 / 171 / 228; Video đã đặt cỡ tay giữ nguyên. Video mới sẽ **nhỏ hơn** trước (M 288 × 162 thành 171 × 96).
- **Màu loa tự động (F4):** nền chọn trong `accent` / `ink` / `card` sao cho tương phản ≥ 3 : 1 với nền phía sau; viền trắng, không tách được thì `ink`.
- **‹ Hình x › (F10):** đặt ở Panel (danh sách Hình / Nội dung), không thêm vào quick menu.
- **Khung nhỏ của Note (F19):** hiện ảnh nếu khối đầu là ảnh, không thì một đoạn chữ ngắn; "Mở ở" (`view`) nay áp cho bước phóng to.
- **Gen Âm (F14):** OpenAI `tts-1`, `mp3`, chữ ≤ 4096 ký tự, chọn giọng ở Panel; chữ đã nhập thành script nhập tay nếu chưa có script.
- **Script nhập tay:** bấm một dòng khi dạy không nhảy (không có thời gian); chỉ hiển thị.
- **Khoảng cách Quiz (D1):** đổi mặc định `spacing.sm` thành `spacing.md`; dữ liệu đã chỉnh riêng giữ nguyên.
- **Bố cục đáp án:** "Dọc, Lưới 2, Lưới 3" cũ đọc thành `col` hoặc `row` với số cột 2 / 3.

## Đợt 0.6.19: Script phần còn lại (SPEC §10.2, §10.4, §12.4): đã chạy test, xanh
- **Khi dạy:** nút loa của Hình / Text và **đối tượng Audio** (mới có bảng điều khiển khi rê chuột, như nút loa: thanh thời gian, Tạm dừng, Nghe lại) có thêm nút **Script** (biểu tượng mới `script`) khi tệp âm đang phát có script. Bấm mở **khung Script** (`src/lecture/ScriptView.tsx`, dùng `FloatFrame`): khung 3:4 / toàn màn hình, nền tối; trên là **thanh phát** (Phát, Tạm dừng, Dừng, Reset, thanh thời gian, đồng hồ), dưới là các dòng script; dòng đang đọc được tô (màu `accent` pha), có thời gian từng từ thì tô từng từ; bấm một dòng thì nhảy tới (chưa phát thì phát); dòng đang đọc tự cuộn vào vùng nhìn.
- **Panel › Script** (`src/app/PanelScript.tsx`): "Nhập / dán script…" (ô nhiều dòng, mỗi dòng một dòng script, chưa có thời gian), mỗi dòng là vùng chữ sửa tại chỗ; Đậm / Nghiêng / Gạch chân; **Enter** (hoặc nút "Ngắt dòng") ngắt tại con trỏ; **Backspace** ở đầu dòng gộp với dòng trên; nút "Gộp dòng n với dòng dưới", "Xóa dòng n" (có chữ thì hỏi), "+ Dòng"; thời gian hiện "m:ss–m:ss" hoặc "—".
- **Lõi** (`src/lecture/script.ts`): ước lượng thời gian theo độ dài chữ, dòng / từ đang đọc, ngắt (chia thời gian theo độ dài chữ) / gộp dòng. `Sound` nhớ tệp đang phát (`current`) và tua theo giây (`seekTime`). Hộp thoại có ô nhiều dòng (`type: 'textarea'`).
- **Sửa lỗi 0.6.16:** chữ script từ OpenAI bị mã hóa `&lt;` / `&amp;` (hiện sai ký tự); nay lưu chữ thường như Text.
- **Kiểm mới (chưa chạy):** `src/lecture/script.test.ts`, `e2e/script-khi-day.spec.ts` (5 kiểm); sửa `src/core/stt.test.ts` theo cách lưu chữ mới.

## Tự quyết (0.6.19) (chờ người dùng duyệt)
- **Đối tượng Audio có bảng điều khiển khi rê chuột** như nút loa (§3 nói Audio "hoạt động như nút loa"); cần nó để có chỗ đặt nút Script. Bảng mở về phía còn chỗ (trái / phải theo vị trí trên slide).
- **Nút Script chỉ hiện khi đang phát** (cùng bảng điều khiển Reset / Tạm dừng). Đóng khung Script thì âm **vẫn phát tiếp**.
- **Khung Script đang mở:** phím mũi tên / Space không chuyển slide; Esc lùi một tầng; sang slide khác thì khung đóng.
- **Tô từng từ** chỉ khi dòng là chữ thường và số chữ của dòng khớp số từ có thời gian; dòng đã định dạng hoặc đã sửa lệch thì tô cả dòng. Dòng chưa có thời gian (nhập tay) làm cả bài chia theo độ dài chữ.
- **"Trình soạn blog đơn giản" cho script** hiểu là: từng dòng chữ có Đậm / Nghiêng / Gạch chân (không tiêu đề / danh sách, vì mỗi dòng gắn thời gian). Nhập / dán thay cả script (có báo trong hộp thoại, hoàn tác được).
- **Gộp:** hai dòng có thời gian thì lấy khoảng chung; một dòng chưa có thì dòng gộp chưa có. Ngắt bỏ khoảng trắng ở chỗ ngắt, gộp tự thêm một dấu cách.

## Đợt 0.6.18: Icon Note (SPEC §3, §10.4): đã code, CHƯA chạy test
- **Thêm:** thanh công cụ › Nút ▾ › **Icon Note**: đối tượng `icon` tròn, biểu tượng mới `note`, `config.note = { title: 'Ghi chú', body: '', view: 'popup' }`, tên "Note".
- **Định dạng nội dung** (`src/lecture/doc.ts`): khối `<h1> <h2> <h3> <p>`, `<ul>/<ol><li>`, `<figure data-kind="image|video|audio" data-src>`; chữ trong khối là chữ có định dạng trong dòng như Text. Chữ thường (không thẻ khối) đọc thành mỗi dòng một đoạn.
- **Panel › Note** (`src/app/PanelNote.tsx`): Tiêu đề, "Mở ở" (Khung 3:4 / Toàn màn hình), thanh Đậm / Nghiêng / Gạch chân cho chữ đang bôi, danh sách khối (mỗi khối: chọn kiểu, lên / xuống, xóa; xóa khối có nội dung thì hỏi), "+ Đoạn / + Tiêu đề / + Danh sách", "+ Ảnh / + Video / + Video bằng link… / + Audio" (tải vào thư viện course). Danh sách: mỗi dòng một mục.
- **Khi dạy:** bấm Icon Note mở **khung 3:4** (`QuickNote` trong `FloatView.tsx`, dùng lại `FloatFrame` của 0.6.17): tiêu đề, nội dung chỉ đọc cuộn được, ảnh / video / audio chạy tại chỗ; nút toàn màn hình (nền tối đặc, chữ trong cột giữa); Esc: toàn màn hình → khung → đóng; bấm nền tối thì đóng. "Mở ở: Toàn màn hình" thì mở sẵn toàn màn hình. Khi soạn, bấm icon chỉ chọn.
- **Runtime:** `quick` nay là Video hoặc Icon Note (`opensFloat`); Note không dừng âm đang phát.
- **Kiểm:** mới `src/lecture/doc.test.ts`, `e2e/icon-note.spec.ts` (5 ca).

## Tự quyết (0.6.18) (chờ người dùng duyệt)
- **Trình soạn theo khối** (mỗi khối một vùng chữ) thay vì một vùng chữ chung: dễ đổi kiểu, đổi thứ tự, chèn media; khi dạy vẫn đọc liền như bài blog.
- **Màu, cỡ chữ trong dòng** của Note chưa có nút riêng (đặc tả có nêu); dữ liệu đã nhận `<span data-color data-size>` như Text. Làm thêm khi người dùng cần.
- **Cỡ chữ khi dạy:** đoạn = cỡ S của theme (33 ở khung 1080), H3 = 1,15 × S, H2 = 1,3 × S, H1 và tiêu đề Note = cỡ M (50). Toàn màn hình: cột chữ rộng tối đa 1100 đơn vị.
- **Chèn media luôn ở cuối Note**, rồi dùng nút lên / xuống để dời.
- **Icon Note là Icon** (khỏi thêm kiểu đối tượng mới): Panel vẫn có các ô của Icon (Màu, Khung tròn, Cỡ, Nền / Viền / Bóng, Biểu tượng).

## Đợt 0.6.17: nút Audio / Video, nền / viền / bóng, khung xem nhanh Video (SPEC §3, §10.4): đã code, CHƯA chạy test
- **Audio:** nút tròn, mặc định nền `card`, viền mảnh màu `ink`, bóng nhẹ; icon `volume` ↔ `stop` khi đang phát (trước là `pause`, nay thống nhất với nút loa của Hình / Text); cỡ XS 48 / S 64 / M 96 / L 128; đối tượng mới cỡ M (96, trước 120).
- **Video:** nút chữ nhật, nền `ink`, bóng nhẹ, dấu Play tròn màu `danger` / `onDanger`; không phát tại chỗ, không thumbnail; cỡ XS 128 / S 192 / M 288 / L 384 (16:9); đối tượng mới cỡ M (288 × 162, trước 640 × 360). Panel bỏ Thumbnail, Tự phát, Nút điều khiển; quick menu bỏ Tự phát, Nút điều khiển.
- **Khung xem nhanh** (`src/lecture/FloatView.tsx`: `FloatFrame` dùng chung cho Note / Script sau này, `QuickVideo`): runtime có `quick` (id Video đang mở), bấm Video thì dừng âm và mở; nền tối token `overlay` (80 %, toàn màn hình 100 %), nút Toàn màn hình / Thu nhỏ, ✕; Esc: toàn màn hình → khung → đóng (không thoát Xem trước); bấm nền tối thì đóng; vào slide khác thì đóng; video kết thúc vẫn phát sự kiện "media kết thúc".
- **Nền / viền / bóng:** Icon, Audio, Video có Nền, Viền, Màu viền, Bóng (Bo góc cho Video và Icon không tròn); Text, Nút, Block, Hình đã có từ trước.
- **Icon mới** của bộ icon bài giảng (chỉ dùng cho điều khiển): `expand`, `shrink`.
- **Kiểm:** mới `e2e/nut-media.spec.ts` (5 ca); sửa `e2e/bo-sung.spec.ts` (Video không còn hai công tắc), bỏ ca thumbnail ở `e2e/kiem-tay-3b.spec.ts`.

## Tự quyết (0.6.17) (chờ người dùng duyệt)
- **Khung xem nhanh** rộng tối đa 80 % khung slide; "Toàn màn hình" là phủ kín khung slide của trình dạy (không dùng chế độ toàn màn hình của trình duyệt, để Esc lùi từng tầng được).
- **Màu nền tối** lấy token `overlay` của theme (không mã màu cứng); dấu Play đỏ lấy `danger`.
- **Hình** giữ nhãn "Màu" cho màu đặc (đó là nội dung hình, không phải nền); ba nhóm Viền / Bo góc / Bóng của Hình giữ như cũ.
- **Âm bấm chung** không đổi: nút Video theo kiểu bấm của đối tượng như trước.

## Đợt 0.6.16: nhập khóa OpenAI, Tạo script (SPEC §12.4): đã code, CHƯA chạy test
- **Tệp mới:** `src/core/stt.ts` (đọc / lưu khóa `sc.stt`, gọi `POST /v1/audio/transcriptions` với `whisper-1`, `verbose_json`, thời gian đoạn + từ; đổi kết quả thành `script`; báo lỗi tiếng Việt: thiếu khóa, khóa sai, tệp > 25 MB, mất mạng / bị chặn, lỗi máy chủ, hủy), `src/app/scriptOps.ts` (hộp nhập khóa, hỏi đồng ý gửi âm lần đầu, tạo / tạo lại / hủy / xóa script qua `store.edit`), `src/app/PanelScript.tsx` (mục "Script" ở Panel).
- **Sửa:** `types.ts` (`Asset.script`), `overlay.tsx` (ô nhập của hộp thoại có kiểu mật khẩu), `TopBar.tsx` (Menu course › nhóm "Cài đặt app" › "Khóa OpenAI (tạo script)…"), `Panel.tsx` (Panel đối tượng Audio có mục Script), `PanelInteract.tsx` (âm của Hình / Text / đối tượng khác: mỗi âm tải lên có mục Script), `panel.css`; schema đã có `asset.script` từ bước 0.
- **Kiểm đã viết (chưa chạy):** `src/core/stt.test.ts` (đọc kết quả, schema hợp lệ, gửi đúng khóa / mô hình, các lỗi), `e2e/script-audio.spec.ts` (4 ca, giả lập OpenAI bằng `page.route`).

## Tự quyết (0.6.16) (chờ người dùng duyệt)
- **Làm phần "nhập khóa + Tạo script" trước** phần hiển thị khi dạy (theo lệnh người dùng); script hiện ở Panel dạng danh sách dòng có thời gian, chỉ xem, chưa sửa tay. Nút Script khi dạy và khung script làm ở 0.6.19.
- **Chỗ nhập khóa:** Menu course › "Khóa OpenAI (tạo script)…" và liên kết "Nhập khóa… / Đổi khóa…" ngay ở mục Script. Ô nhập kiểu mật khẩu; khóa đã lưu chỉ hiện dạng che (`sk-…1234`); có "Xóa khóa" (hỏi).
- **Chưa có ô đổi địa chỉ dịch vụ** (đặc tả cho đổi): dùng mặc định `https://api.openai.com`; khóa `url` đã có trong `sc.stt` để thêm ô sau nếu cần.
- **Hỏi đồng ý một lần** trước lần gửi âm đầu tiên (nhớ trong `sc.stt.consent`); tạo lại khi đã có script thì hỏi trước khi thay.
- **Chỉ tệp âm tải lên** (data URL trong thư viện) mới tạo được script; âm là link hoặc giọng máy thì không hiện mục Script.
- **`formatVersion` giữ 3:** `script` là khóa tùy chọn, dữ liệu cũ vẫn hợp lệ (như cách làm ở 0.6.9). Đã sửa câu tương ứng ở `SPEC.md` §12.4.
- **Khóa sai (401 / 403):** báo lỗi rồi mở lại hộp nhập khóa.

## Kết quả kiểm tay lần 3 · bản 0.6.12 (người dùng ghi trên trang kiểm 13/11/2026; đã xử lý ở 0.6.13 và 0.6.14, trừ mốc riêng)
Đã tick xong mọi mục mốc 0.6.12, A (0.6.9), B (quick menu), C (hồi quy) trừ **s3-10**; bảng "Lỗi tìm thấy" để trống. Ý kiến dưới mỗi mục, gom theo chủ đề (mã mục là mục trên trang kiểm, phần B = quick menu):
- **Lỗi / khó tìm:** (1) **Giảm chuyển động** (menu course ⋯) người dùng không tìm thấy: kiểm xem có hiện không, nếu khó thấy thì dời lên chỗ dễ thấy. (2) Đã đặt chế độ "bài kiểm tra" nhưng chọn sai rồi **vẫn hiện đáp án đúng trước khi bấm Tiếp** (s3-17): đề nghị bỏ; chỉ hiện sau khi xong cả bài và bấm Xem lại; hoặc có nút Check (biểu tượng bóng đèn) bấm mới hiện đáp án ngay khi làm.
- **Âm thanh:** (3) Loa của Hình / Text đang nằm "trên cùng" mọi thứ, che hình ở gần (s3-5): loa nên cùng cấp hiển thị với khối chứa nó. (4) Mới (nghiên cứu): **script cho Audio**: sau khi tải audio, bấm nút để hệ thống tự sinh script; khi hover audio có thêm nút script (cạnh reset, pause); bấm mở khung chữ hiển thị script, đọc tới đâu tô chữ tới đó, có nút phóng to khung cho học sinh xem; cho phép ngắt đoạn / chỉnh định dạng sau khi sinh. (5) Panel Hình / Text: mục **Âm thanh phải nằm trong mục Nội dung** (cùng tầm nhìn với Tải hình) (s4-12). (6) Khối có Audio: **không chọn được biểu tượng audio** để hiện thuộc tính audio / menu nhanh riêng của nút (s4-14). (7) Video chưa có thumbnail (s4-16); Content card: tải video thì tự trích khung hình làm thumbnail, hoặc cho tải ảnh thumbnail (phần A, mục 2).
- **Panel và tạo đối tượng:** (8) Chỉ tạo được Hình qua Quick Menu, Panel của khối Hình / Text không có nút **+ Hình** (s4-12). (9) Mặc định mọi layer phụ **Khi mở lại = Đặt lại** (s3-14). (10) Nút **Không nền** chuyển vào ô **Nền** (ô rỗng trắng gạch chéo đỏ = không nền; trong đó có nút tải ảnh nền); **Màu chữ / màu nhấn có nút Auto** (tự chỉnh theo màu nền theo quy tắc UI), Auto là mặc định (s3-25). (11) Bảng màu theme: nghiên cứu hiển thị **mã màu thay cho tên** để nhất quán ngôn ngữ (s3-12).
- **Quiz Card / Khối Quiz:** (12) "Chọn hình đúng": ô hình mặc định là ô trống có hình đại diện; bấm Tải ảnh ra mục Tải lên + danh sách icon tùy chọn, chọn gì hiện thumbnail đó (s3-4). (13) Phần A mục 1: cho **Khung cắt** của Khung hình trong hình câu hỏi hoạt động cùng lúc, cho chỉnh khung ảnh (kéo tâm, lăn chuột thu phóng). (14) Phần A mục 3: **tùy biến Khối Quiz rất thấp**: ví dụ Chọn một chỉ dùng icon sẵn, không tải ảnh, không chọn chỉ chữ / chỉ ảnh / ảnh trên chữ dưới; kéo thả không có chữ-chữ, ảnh-ảnh, chữ-ảnh, ảnh-chữ, không đổi được ảnh; không dàn trang, co kéo, căn chỉnh các đối tượng trong khối Quiz.
- **Icon / Hotspot (s4-17):** (15) Icon mặc định đặt trong **hình tròn**, icon đen, nền trắng, chỉnh được; cỡ sẵn XS / S / M / L (theo chuẩn thiết kế). (16) Icon mở **Audio** (tải audio, chạy như nút audio của Hình) hoặc **Video** (khung xem nhanh giữa màn hình, nền đen chặn bấm xuống dưới, không cần layer riêng). (17) **Icon Note** (đã đề cập trước, chưa làm): bấm ra bảng Note, soạn trên Panel như viết blog.
- **Quick menu / Block / thao tác:** (18) Icon hóa các hành động phổ biến nhất, hành động khó icon hóa thì để chữ (s4-2). (19) Con trong Block cao hơn Block thì **tự về vừa chiều cao** (s4-19). (20) Chọn nhiều: nút **Đồng cỡ** (các khối sau lấy rộng, cao của khối đầu) (s4-22). (21) Khi tự bắt khoảng cách thì hiện **số đo khoảng cách**; khi xoay hiện **góc xoay so với phương ngang** (không so với trạng thái trước) (s5-1).
- **Cần làm khi người dùng ra lệnh "code":** lỗi (1), (2) và các điểm Panel / quick menu nhỏ (5), (8), (9), (18), (19), (20), (21); phần còn lại là thay đổi hành vi hoặc tính năng mới (3, 4, 6, 7, 10–17): ghi vào "Đề nghị sửa đặc tả" khi người dùng xếp ưu tiên. Sau mỗi lần sửa trang kiểm, dữ liệu nằm ở kho của trang Artifact `GMcGE4WD3J4WcnyxmTVfQU` (collection `notes`, `checks`, `bugs`).

## Đợt quick menu 0.6.10: đã code, chưa chạy test
Theo `SPEC.md` §8.4.1 và `docs/QUICK-MENU.md` (mục 3–5, 11). Không đổi dữ liệu course (`formatVersion` vẫn 3).
- **Tệp mới:** `src/app/quickMenu.ts` (logic thuần: chia nút theo ưu tiên, tràn vào `⋯`, đặt vị trí, lật), `src/app/quickItems.tsx` (bảng đăng ký nút theo ngữ cảnh, menu dọc của `⋯` / chuột phải, menu chỗ trống), `src/app/QuickMenu.tsx` (thanh nổi, popover, menu dọc, bàn phím). **Bỏ** `src/app/QuickBar.tsx` (thanh cố định) và CSS của nó.
- **Lệnh mới ở `commands.ts`:** `pasteStyle` (G13, Ctrl Alt V), `centerInFrame`, `leaveBlock`, `moveInFlow`, `toggleHidden`, `toggleFill`, `coverFrame`, `addClickTrigger`, `hasClip`; `escapeLevel` thoát cấp phần trước (G11).
- **Ngữ cảnh:** Text, Hình (theo loại Màu đặc / Ảnh / Ảnh mẫu, G3), Nút, Line, Nền, Audio, Video, Icon, Hotspot (kèm vùng của Quiz vùng bấm, G7), Block, con trong Block (một nút "Trong Block" mở popover, G4), nhóm, nhiều đối tượng cùng loại / khác loại (G5), Content Card, phần của card, Quiz Card theo câu đang hiện (G6, nút "Chấm" popover), Quiz đối tượng và một đáp án của nó (G7), đối tượng khóa.
- **Khác:** thanh định dạng chữ dùng chung cho mọi chữ đang sửa (G2); nút "Co khít chữ" (G12); `⋯` và chuột phải chung menu, có Ẩn lúc bắt đầu, Hiệu ứng vào, Căn giữa khung (G1, G14); chuột phải chỗ trống; Shift F10 / phím Menu, F6, mũi tên, Enter, Esc (G9); khung nhỏ / đối tượng bé tự bớt nút (G10); breadcrumb có cấp phần (G11). Popover của card / quiz dùng lại đúng ô của Panel (tách `FormFields`, `GradeFields` trong `PanelCard.tsx`).
- **Kiểm đã viết (chưa chạy):** mới `e2e/quick-menu.spec.ts` (16 ca), `src/app/quickMenu.test.ts`; sửa `e2e/sua-1.spec.ts`, `cai-thien-2.spec.ts`, `m3-block.spec.ts` (thay `quickbar` bằng quick menu, lấp đầy / tự do nằm trong popover "Trong Block").

## Đợt sửa 0.6.9 (sau kiểm tay lần 2): đã code, chưa chạy test
Phạm vi: toàn bộ A, B, C, D của bản tổng hợp kiểm tay lần 2 (nhóm E không làm). `formatVersion` vẫn 3: mọi trường mới đều tùy chọn và nằm ở chỗ schema cho phép (xem "Tự quyết (0.6.9)").

| Mục | Đã làm | Tệp chính |
|---|---|---|
| A1 | Âm bấm chung phát theo đối tượng có kiểu bấm ở chỗ bấm (đi lên Block cha), không cần trigger; đối tượng đó cũng nhận trạng thái Click | `player/Player.tsx` |
| A2 | Lưới: `setGridSize` giữ ô theo (hàng, cột), thêm ô trống, bỏ ô thừa (ô có nội dung / kéo theo trigger thì hỏi, vào Trash); `addGridLine`; Panel hai dòng "Số cột", "Số hàng"; "+ Thêm hàng", "+ Thêm cột" ở Panel và thanh thao tác nhanh (lưới không còn "+ Thêm ô") | `app/commands.ts`, `app/Panel.tsx`, `app/QuickBar.tsx` |
| A3 | Nút tải / gỡ hình trên từng đáp án của mẫu "chọn hình" (`options[].img`); tải ảnh / âm câu hỏi thì bật luôn phần Media / Nút nghe | `app/PanelCard.tsx` |
| A4 | Khung cắt ảnh là lớp trong (`.lt-img__clip`); nút loa nằm ngoài khung cắt | `lecture/ObjectView.tsx`, `lecture/lecture.css` |
| A5 | `.lt-layer { isolation: isolate }` | `lecture/lecture.css` |
| A6 | Mục Kiểu mở sẵn; Card ảnh có mục "Ảnh, video, âm thanh" ở Panel gốc (tải lên thì bật phần) | `app/PanelCard.tsx` |
| B | Tỉ lệ khung và "Đưa cả slide về theme" ở Panel Slide; "Lưu vào Mẫu của tôi…" ở thanh thao tác nhanh và mục riêng của Panel Block; "Giảm chuyển động" ba mức ở Menu course (`data-motion` trên thẻ gốc, lưu `sc.motion`); đổi tên "Khung cắt (khung nội dung)" kèm giải thích; `KIEM-THU-TAY.md` bỏ số bản cứng | `app/Panel.tsx`, `app/TopBar.tsx`, `ui/prefs.ts`, `lecture/fx.ts`, `ui/base.css`, `lecture/lecture.css`, `app/PanelInteract.tsx` |
| C1 | Bảng màu theme trả về mã màu cố định (chọn là chỉnh riêng); màu chữ trong dòng cũng lưu mã màu (token cũ còn đúng thì giữ); `resetScopeToTheme('slide' / 'course')`; thông báo số đối tượng chỉnh riêng khi đổi theme | `app/panelKit.tsx`, `ui/fields.tsx`, `app/richEdit.ts`, `app/commands.ts`, `app/TopBar.tsx` |
| C2 | `newLayer`: `hideOthers: false` (layer đã có giữ nguyên) | `core/courseOps.ts` |
| C3 | "Khi mở lại: Đặt lại / Giữ nguyên" cho layer phụ (`layer.media.onRevisit`, mặc định giữ) | `player/runtime.ts`, `app/Panel.tsx` |
| C4 | Click chưa chỉnh riêng: tối đi (`brightness`); Selected: viền màu `primary` của theme | `lecture/ObjectView.tsx` |
| C5 | Nhãn hành động: "Đảo hiện / ẩn layer" | `app/PanelInteract.tsx` |
| C6 | `quiz.exam` + `isExam` / `triesLimit`; bảng điểm, Kết quả, Xem lại, Làm lại, nút câu trước; công tắc "Bài kiểm tra" ở Panel Chấm | `lecture/card/quiz.ts`, `QuizView.tsx`, `quiz.css`, `app/PanelCard.tsx` |
| C7 | Thùng rác của course: `trash`, `restore`, `listTrash` (quá 30 ngày thì xóa hẳn khi liệt kê); màn danh sách có mục Thùng rác | `core/storage.ts`, `app/Home.tsx` |
| D Hình | Âm của hình / nội dung đang chọn nằm trong mục Nội dung (`ItemAudioRow`); nút loa đang phát là Stop, thêm Tạm dừng / Phát tiếp; đổi hình thì dừng âm của hình cũ (`Host.stopAudioOf`); "Tròn" từ chữ nhật = hình tròn cạnh ngắn (`setImageShape`); Loại chỉ còn Màu đặc / Ảnh | `app/Panel.tsx`, `app/PanelInteract.tsx`, `lecture/AudioBadge.tsx`, `player/media.ts`, `player/runtime.ts`, `app/commands.ts` |
| D icon | `Segmented` nhận `icon`; Căn ngang / dọc, Khung, Bóng, Bóng chữ, Dạng hình, Căn chính / phụ dùng icon (tên đọc được giữ nguyên) | `ui/fields.tsx`, `ui/Icon.tsx`, `app/Panel.tsx` |
| D Card | Ô mẫu thư viện cao bằng nhau; `look.noFill`, `look.bgImg`, `look.lineH`, `look.mediaPct`, `look.nodeScale`, `look.stageScale`; cảnh báo chữ nhỏ khi hệ số co < 1,0; Flashcard có `flash.kind` (Chữ – Chữ / Chữ – Hình / Chữ – Hình – Video), `face.video`, hai mẫu mới | `lecture/card/model.ts`, `CardView.tsx`, `card.css`, `app/PanelCard.tsx`, `app/toolbar.css` |

**Tệp kiểm (đã viết / sửa, CHƯA CHẠY):** mới `e2e/sua-1.spec.ts` (15 ca); thêm ca vào `src/lecture/card/quiz.test.ts`, `src/player/runtime.test.ts`, `src/core/core.test.ts`; sửa theo hành vi mới: `e2e/bo-sung.spec.ts` (màu trong dòng lưu mã màu, bỏ "Ảnh mẫu", nền lưu mã màu), `e2e/m4-theme.spec.ts` (chọn màu theme là chỉnh riêng), `e2e/m6-card.spec.ts` (ngưỡng 1,0; mục Kiểu mở sẵn), `e2e/cai-thien-2.spec.ts` (lưới "+ Thêm hàng"), `e2e/m6-quiz.spec.ts` (dữ liệu kiểm đặt `exam: false`).
**Ca dễ đỏ khi chạy lần đầu (chưa kiểm được vì chưa chạy):** kiểm dùng nút "+ Thêm ô", nhãn "Bật / tắt layer", tên "Khung nội dung"; kiểm đếm nút ở thanh thao tác nhanh; kiểm course thử nghiệm có quiz nhiều câu (nay là bài kiểm tra); kiểm ảnh thu nhỏ / vị trí nút loa của Hình (thêm lớp `.lt-img__clip`); kiểm theme chọn màu từ bảng màu.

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

## Kết quả kiểm tay lần 2 · mốc 0–6 (người dùng ghi 13/11/2026, bản 0.6.8)
Nguồn: Claude Doc "Kiểm thử tay · mốc 0–6" (https://claude.ai/artifact/VkjrRKqKqGPYH4VYuQ2LcW). Tôi đã đối chiếu mã và tái hiện một số mục trên trình duyệt thật (không phải chạy bộ kiểm). Chưa sửa mã, chưa sửa `SPEC.md`. Bảng "Lỗi tìm thấy" trong doc để trống; mọi ghi chú nằm trong từng dòng.

### Lỗi (đã xác minh trong mã)
- **K1 Âm bấm chung ("pop") không phát** khi Nút không có trigger bấm: `Player.tsx` chỉ gọi `pressSound` khi tìm được đối tượng có trigger `click`.
- **K2 Lưới:** đổi số cột / hàng ở Panel không tạo ô mới, ô trống không có viền; "+ Thêm ô" chỉ nhân ô cuối. Vì vậy dựng "3 hàng" rất khó (người dùng phải sao chép từng Block con).
- **K3 Quiz "Chọn hình đúng":** đáp án chỉ nhận emoji, không tải được ảnh riêng cho từng đáp án (`PanelCard.tsx`, ô "Hình (emoji)"). Người dùng báo "đơ" khi tải hình; tôi chưa tái hiện được (tải ảnh câu hỏi 4 MB vẫn chạy), cần bước cụ thể. Người dùng xác nhận tệp ảnh bình thường (không lớn, không lạ); "đơ" xảy ra khi chọn một ô hình rồi bấm tải hình, tức là đang cố tải ảnh vào ô chỉ nhận emoji. Sửa K3 (cho tải ảnh từng đáp án) sẽ xử lý luôn chỗ này.
- **K4 Thanh thời gian nút loa bị cắt** khi Hình nằm trong Block hẹp (người dùng báo; nguyên nhân khả năng là khung cha cắt phần tràn, chưa xác minh).
- **K5 Layer Audio / Video / Ảnh mở ra vẫn thấy nút loa / video của Hình ở Base layer** (người dùng báo, chưa xác minh).

### Chạy thử trên trình duyệt thật (13/11/2026, bản 0.6.8): nguyên nhân đã xác nhận
Đây là chạy tay bằng Playwright (không phải bộ kiểm), chưa sửa mã.
- **K1 pop:** Nút theme "Biển đêm" không có trigger bấm: bấm xong `sound.presses` rỗng; thêm một trigger `click`: ra `["pop"]`. Nguyên nhân là `Player.tsx` chỉ gọi `pressSound` khi `pick()` tìm được đối tượng có trigger. Sửa: gọi `pressSound` theo đối tượng bị bấm (đi lên Block cha), không theo trigger.
- **K2 Lưới:** "Lưới 2 × 2" rồi đổi `cols` 4, `rows` 3: số ô con vẫn 4; chỉ một hàng ô thấp ở trên, khung 3 hàng bỏ trống. Ô số cột / hàng có (Panel › Bố cục › "Cột / hàng", hai ô không nhãn). Sửa: đổi cột / hàng thì thêm / bớt ô cho đủ (bớt ô có nội dung thì hỏi), ô con giãn theo hàng.
- **K3 Quiz "Chọn hình đúng":** nút "Tải ảnh lên…" ở Panel Quiz Card là ảnh của **câu hỏi** (`question.img`). Tải thành công (1,2 s, không lỗi) nhưng mẫu này không vẽ ảnh câu hỏi nên màn hình không đổi gì: người dùng thấy "đơ". Đáp án chỉ có ô emoji, không có nút tải ảnh riêng. Sửa: nút tải ảnh trên từng đáp án; mẫu không hiện ảnh câu hỏi thì ẩn nút hoặc ghi chú.
- **K4 Thanh thời gian bị cắt:** `.lt-img { overflow: hidden }` cắt chính nút loa của Hình. Hình rộng 400: thanh (175 px) nằm gọn; thu W xuống 140: thanh nhô ra trái 104 px khỏi khung Hình và bị cắt. Không riêng Block: mọi Hình hẹp. Sửa: nút loa và bảng điều khiển nằm ngoài khung cắt (đặt ngoài `.lt-img`, hoặc cắt chỉ phần ảnh bên trong).
- **K5 Layer phụ vẫn thấy nút loa của Base:** badge có `z-index: 2` mà `.lt-layer` không tạo ngữ cảnh xếp chồng, nên badge của Base nổi lên trên layer đang mở (xác nhận bằng ảnh chụp: hai nút loa nằm trên bảng Audio). Thêm `isolation: isolate` cho `.lt-layer`: `elementFromPoint` ngay tại nút loa Base trả về nền layer, hết lỗi.
- **C2 Mở layer 2 tắt layer 1:** `newLayer` đặt mặc định `hideOthers: true` (`courseOps.ts:26`) nên layer mới che layer mở trước nó. Sửa mặc định thành `false` (người dùng bật "Ẩn layer khác" khi cần); layer đã có giữ nguyên.
- **C4 Click / Selected không khác Thường:** không có CSS hay token mặc định cho hai trạng thái; chỉ áp phần chênh `states[st]` do người dùng nhập (mặc định rỗng). Sửa: thêm giao diện mặc định theo theme.
- **Tải ảnh Content Card:** tải được khi bấm đúng phần ảnh (Panel "Phần: Ảnh"), ảnh hiện ngay. Chưa tái hiện được "không tải lên được"; nghi do chọn card chứ không chọn phần, vì nút tải không có ở Panel card gốc. Sửa theo nhóm B (đưa nút tải lên Panel card gốc).

### Có nhưng khó tìm (không phải lỗi mã, là lỗi dễ thấy)
- Đổi tỉ lệ khung: Menu course (⋯ góc phải thanh trên).
- Lưu Block vào Mẫu của tôi: Panel Block, cuối mục "Con (n)".
- Mục "Kiểu" của card: có, gập sẵn ở cuối Panel.
- Tải ảnh / video / ảnh đại diện của Content Card: chỉ hiện khi bấm đúng phần đó trên card (Panel "Phần: …"). Tải ảnh card 4 MB chạy được trên trình duyệt thật.

### Theme (cần quyết định đặc tả)
- Người dùng đổi theme thấy mọi thứ đổi theo, kể cả màu đã chọn. Lý do: chọn màu từ bảng màu theme thì lưu thành token (theo theme), đúng tự quyết mốc 4, nhưng ngược với kỳ vọng "đã chọn là chỉnh riêng". Người dùng đề nghị liệt kê rõ cái gì theo theme (font, bo góc, màu / viền / bóng của nút, nền…) và cái gì không, và nhờ tôi tự đề xuất.
- **Tham khảo app khác:** PowerPoint, Google Slides, Storyline: màu chọn từ hàng "màu theme" đổi theo theme, màu tự chọn thì giữ (giống cách hiện tại, nhưng hai hàng tách rõ). Canva, Genially: màu đã chọn luôn giữ; đổi theme / bộ nhận diện chỉ áp lên phần chưa chỉnh. Rise: chỉ theme quyết, hầu như không chỉnh riêng.
- **Đề xuất (chờ duyệt):** theo cách Canva cho đơn giản, khớp kỳ vọng người dùng: **ô chưa chạm thì theo theme; đã chọn bất kỳ màu nào (kể cả màu trong bảng theme) là chỉnh riêng, lưu mã màu cố định.** Bảng màu vẫn gợi ý màu theme để chọn nhanh. Mỗi ô chỉnh riêng có chấm và nút "Về theme" như hiện tại; có thêm "Về theme" cho cả đối tượng / cả slide. Khi đổi theme, hộp thông báo ghi "N ô chỉnh riêng giữ nguyên" kèm nút "Đưa tất cả về theme".
- **Danh sách đề xuất theo theme** (khi chưa chỉnh riêng):
  - Chữ: font tiêu đề / nội dung, cỡ theo cấp (tiêu đề, phụ đề, nội dung, chú thích), màu chữ, giãn dòng.
  - Nền slide: màu nền, cảnh nền, nền động.
  - Nút: nền, chữ, viền, bo góc, bóng; giao diện các trạng thái Click / Selected / Disabled; hiệu ứng bấm; âm bấm chung.
  - Hình, Text có khung, Block bật nền: màu khung mặc định, bo góc, viền, bóng.
  - Content Card, Quiz Card: nền, chữ, màu nhấn, bo, viền, bóng, đệm, khoảng; màu đúng / sai; chữ phản hồi ("Great!", "Try again!"…); âm đúng / sai.
  - Chuyển động: hiệu ứng chuyển slide mặc định, layer phụ hiện ra, hiệu ứng "theo theme".
  - Biểu tượng báo trước media, nút loa, thanh thời gian.
- **Không theo theme** (là nội dung, đổi theme không đụng tới): chữ đã gõ, ảnh / video / âm đã tải; vị trí, cỡ, xoay, thứ tự, dàn Block; trigger, biến, hành động; tỉ lệ khung; mọi ô có dấu chỉnh riêng (gồm màu / cỡ trong dòng của chữ có định dạng); hiệu ứng đã chọn cụ thể (không phải "theo theme").

### Đề xuất mới (chờ duyệt, ngoài đặc tả hiện hành)
- Hình: âm nằm cùng mục Nội dung với ảnh (tải ảnh và âm cùng chỗ); hình chưa có âm dùng âm hình 0; khi phát nút loa thành Stop, thêm Pause cạnh nút nghe lại; bấm sang hình kế thì dừng âm cũ.
- Hình: bấm "tròn" khi đang chữ nhật thì thành tròn đường kính = cạnh ngắn; bỏ "Ảnh mẫu" (chỉ còn Màu đặc / Ảnh, chưa có ảnh thì dùng ảnh mẫu).
- Panel Text (căn ngang / dọc, khung, bóng, bóng chữ) và Panel Block (căn chính / phụ): dùng icon thay chữ.
- Đối tượng mới "Icon ghi nhớ" (info / note) đặt trên ảnh, bấm mở cửa sổ có chữ, ảnh, video, âm.
- Layer phụ: thêm "Khi quay lại: Đặt lại / Giữ nguyên"; mở layer 2 từ layer 1 mặc định không tắt layer 1 (người dùng chọn). Layer Audio / Video / Ảnh / Link: cần tính năng riêng đủ lý do tồn tại (người dùng nhờ đề xuất).
- Trạng thái Click / Selected gần như không khác Thường: cần giao diện mặc định khác biệt.
- Course xóa vào Trash, 30 ngày mới xóa hẳn.
- Content Card: ô mẫu trong thư viện đều nhau; đổi / bỏ nền card; chỉnh cỡ phần tử trong sơ đồ (số, cỡ chữ); tăng tùy biến (ảnh, video, ảnh người, giãn dòng); co giãn riêng khung ảnh / khung chữ; cảnh báo chữ nhỏ ở hệ số dưới 1,0 thay vì 1,5; Flashcard có loại thẻ (Chữ – Hình, Chữ – Hình – Video, âm), không chỉ kiểu lật.
- Quiz: âm đúng / sai lấy ngẫu nhiên từ thư viện âm (sau này chỉnh ở cài đặt); nút tải âm đặt cạnh câu; dạng mới (mỗi câu một hình / video; Video Quiz dừng ở mốc thời gian để hỏi; tham khảo nền tảng khác); "câu hỏi độc lập" (một thanh True / False hoặc MCQ để ghép thành bài); chế độ Quiz: Submit một lần → phản hồi → nút Tiếp → bảng điểm cuối, giáo viên làm lại hoặc xem lại.

### Câu hỏi của người dùng (đã giải thích trong phiên, chưa ghi vào tài liệu người dùng)
Hàng 2 ô khác 2 cột; công tắc Xuống dòng; khung nội dung `box`; "giảm chuyển động của hệ điều hành"; sự kiện slide / đối tượng tách đúng thiết kế (§2.6); "Bật / tắt layer" là hành động đảo, cạnh "Hiện layer" và "Ẩn layer".

### Quiz Card: 7 mục không đạt (người dùng trả lời 13/11)
- 7 mục (Try again / hết lượt, điểm và Panel Chấm, gợi ý / giải thích, nhiều câu, ↺, xáo, bàn phím) người dùng đã xem, **không đạt** vì cùng các lỗi chung ghi ở phần "Mong đợi" của doc: sai vẫn bấm Submit lại được; muốn chế độ Quiz (Submit → phản hồi → nút Tiếp → bảng điểm cuối, giáo viên làm lại / xem lại); âm đúng / sai; nút tải âm đặt cạnh câu; K3 tải ảnh đáp án.
- Ghi chú: "Submit lại khi còn lượt" là đúng đặc tả hiện hành (lượt thử, mặc định > 1). Chế độ người dùng muốn tương đương **lượt thử = 1 + nút Tiếp + bảng điểm cuối có Xem lại**. Đề xuất: thêm lựa chọn "Chế độ bài kiểm tra" ở Panel Chấm và đặt làm mặc định cho Quiz Card nhiều câu (chờ duyệt, xem "Đề nghị sửa đặc tả").
- Mục "Mở `course-mau.json` ở Xem trước": vẫn để trống, chưa có trả lời riêng.

### Chưa rõ
- Dòng "Chuẩn bị" vẫn ghi bản 0.6.2 (đã hỏi trong doc, chưa trả lời).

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
- **(Đợt cải thiện, 12/11/2026) Thanh thao tác nhanh nằm cố định** dưới thanh công cụ, không nổi cạnh đối tượng. **[Bị thay thế 13/11/2026: người dùng chốt bỏ thanh cố định, thay bằng quick menu nổi cạnh đối tượng.]** Lý do: không che đối tượng, không bị cắt ở mép khung, không chặn bấm trên màn thao tác.
- **(Đợt cải thiện) Thứ tự cây:** chỉ cấp layer đảo (trên cùng trước); con của Block giữ thứ tự dàn trang (con đầu ở trên). Lý do: trong Block "trên" nghĩa là đứng trước.
- **(Đợt cải thiện) "1 cột" = Block ngoài + 1 cột con** (cho giống 2 / 3 cột); thêm mẫu "Block trống" là Block đơn, kéo nút Block vào khung chèn mẫu này.
- **(Đợt cải thiện) "+ Thêm hàng / cột / ô"** nhân đôi con cuối (giữ cả nội dung); Block trống thì thêm Block con lấp đầy; lưới đã đầy thì tăng số hàng.
- **(Đợt cải thiện) Lấp đầy ngang mặc định** áp cho mọi Block kể cả Block dàn ngang (ở đó các con chia đều chiều rộng). Nhấp đúp tay nắm cạnh của con trong Block = lấp đầy (thay cho "co khít chữ" của Text ở trong Block; Text tự do vẫn co khít).
- **(Đợt cải thiện) Liên kết lề** là trạng thái khi soạn (không lưu vào course); chưa bấm thì bật khi bốn cạnh đang bằng nhau. Giữ Shift khi kéo vẫn đổi cả bốn cạnh.
- **(Đợt cải thiện) Trash theo layer:** đồ của layer đã bị xóa hiện ở Base layer. Kéo thả vào Trash không hỏi (như Ctrl X), trừ khi có hậu quả. "Xóa hẳn tất cả" chỉ xóa các mục đang hiện.
- **(Đợt cải thiện) Bỏ hẳn ẩn / khóa layer khi soạn** (`hiddenLayers`, `lockedLayers`); dấu "ẩn lúc đầu" của đối tượng vẫn hiện ở hàng (chỉ báo, không bấm được).
- **(Đợt cải thiện) Alt + kéo** không thả bản sao vào Block khác (bản sao cùng cấp với bản gốc); con trong dòng dàn trang thì bản sao nằm ngay sau bản gốc.
- **(Đợt cải thiện) Âm `audios`:** áp cho mọi đối tượng trừ Audio / Video; số âm tối đa = số hình / nội dung; ô trống hoặc thiếu thì dùng âm 1; gỡ âm giữa danh sách để trống ô (không dồn). Bấm thân đối tượng không phát âm kể cả với Nút / Hotspot (muốn "bấm là phát" thì dùng trigger "Phát âm"). Âm bấm chung của theme nay phát cả khi đối tượng có âm riêng. Giọng máy đọc không tua được, chỉ có nút nghe lại.

### Tự quyết (0.6.9, hỏi lại khi duyệt)
- **Không tăng `formatVersion`:** mọi trường mới là tùy chọn và nằm ở chỗ schema để mở: `quiz.exam`, `options[].img` (đã có sẵn trong kiểu), `card.look.*` (`noFill`, `bgImg`, `lineH`, `mediaPct`, `nodeScale`, `stageScale`), `flash.kind`, `flash.<mặt>.video`. Schema chỉ thêm khai báo `exam`.
- **"Khi mở lại" của layer lưu ở `layer.media.onRevisit`** (như `media.scene`), vì `layer.props` cấm khóa lạ; đưa vào `props` thì phải nâng `formatVersion`. Mặc định "Giữ nguyên" (hành vi cũ).
- **Bài kiểm tra bật sẵn khi quiz có từ 2 câu và chưa đặt `exam`**: course cũ có Quiz Card nhiều câu đổi hành vi (mỗi câu một lượt). Quiz một câu và Quiz đối tượng vẫn là luyện tập. Chữ báo sai của bài kiểm tra: `quiz.failText` của theme, không có thì `quiz.wrongText`, không có nữa thì "Incorrect".
- **Màu:** bảng màu theme chỉ còn là gợi ý chọn nhanh; mọi lựa chọn lưu mã màu. Dữ liệu cũ đang là token giữ nguyên là token (vẫn theo theme) cho tới khi người dùng chọn lại. Không có hộp thoại khi đổi theme, chỉ thông báo (để không chặn thao tác); "Đưa cả course về theme" nằm ở Menu course.
- **Trạng thái mặc định:** Click = `brightness(0.86)`; Selected = viền 4 đơn vị màu `primary`. Chưa thêm token riêng vào theme.
- **Thùng rác của course** lưu cờ `deletedAt` cạnh course trong IndexedDB (không nằm trong dữ liệu course, không vào tệp xuất). Xóa hẳn sau 30 ngày chạy lúc mở màn danh sách, không hỏi (đúng lời hẹn 30 ngày).
- **Lưới:** bớt ô trống không hỏi (ô do app tự tạo, hoàn tác được); ô có nội dung hoặc kéo theo trigger / layer thì hỏi và đưa vào Trash. Lưới chưa đặt số hàng thì coi số hàng = đủ chứa các ô đang có; đổi cột / hàng lần đầu sẽ ghi số hàng cố định.
- **Giảm chuyển động** là tùy chọn của app (localStorage `sc.motion`), áp cho cả UI app và bài giảng; "không giảm" bỏ qua thiết lập hệ điều hành.
- **Hình tròn:** bấm "Tròn" đặt lại cỡ thành hình vuông cạnh ngắn, giữ tâm; Hình đang lấp đầy trong Block thì không ép cỡ; tỉ lệ đang khóa khác 1:1 thì chuyển "Tự do".
- **Cảnh báo chữ nhỏ của card** chuyển từ "dưới 24 px" sang "hệ số co dưới 1,0" theo yêu cầu người dùng; cảnh báo chữ nhỏ của Text thường vẫn 24 px.

### Tự quyết (0.6.10, quick menu) · ĐÃ CHỐT (13/11/2026, người dùng giao tôi tự quyết theo cách của các app lớn)
Đối chiếu: Canva, Figma, PowerPoint / Google Slides, Articulate Storyline (theo hiểu biết sẵn có, chưa tra web lần này). Ký hiệu: **[giữ]** = như bản 0.6.10; **[đổi]** = đã code ở bản 0.6.11 (chưa chạy test).
1. **Chữ của card / quiz [đổi]:** PowerPoint, Google Slides, Canva cho định dạng trong dòng ở mọi ô chữ (kể cả bảng, SmartArt); Storyline cho định dạng chữ đáp án. → Bật đủ thanh định dạng (B / I / U, cỡ, màu) cho chữ hiển thị của card và quiz (tiêu đề, nội dung, câu hỏi, chữ đáp án), lưu bằng cùng các thẻ của Text (`rich.ts`, chuỗi nên không đổi schema). Chấm điểm bỏ thẻ trước khi so (`plainText`). Riêng ô "đáp án chấp nhận" (gõ chữ, điền chỗ trống) vẫn là chữ thường.
2. **Chữ trên Hình [đổi]:** Canva: nháy đúp ảnh = cắt ảnh; chữ trên ảnh sửa tại chỗ. → Giữ nháy đúp Hình = chỉnh khung ảnh; thêm nút "Sửa chữ" trên quick menu của Hình (khi hình có chữ) để sửa tại chỗ với thanh định dạng chữ.
3. **Đáp án của Quiz đối tượng [giữ]:** Storyline chọn từng đáp án rồi đánh dấu đúng. → Giữ cách bấm một đáp án để có "Đặt là đáp án đúng", "+ Thêm đáp án", "Xóa đáp án", "← Quiz"; Hotspot vùng của Quiz vùng bấm có "Đặt là vùng đúng".
4. **Bấm vào card [đổi]:** Figma, Canva, Google Slides: lần bấm đầu chọn cả khối (nhóm / frame), bấm tiếp vào bên trong khối đang chọn (hoặc nháy đúp) mới chọn phần con; Esc chọn lại cấp cha. → Lần bấm đầu chọn **cả card** (quick menu của card); bấm vào một phần khi card đã chọn thì chọn phần đó; nháy đúp vào chữ vẫn sửa tại chỗ ngay. Esc: phần → card → bỏ chọn. Ngữ cảnh "phần" vẫn giữ nút của cả card ở `⋯`.
5. **Ra khỏi Block [đổi]:** Figma, Framer: đưa ra khỏi khung lên **khung cha** (lùi một cấp), nhất quán với Esc lùi một cấp. → "Ra khỏi Block" đưa đối tượng lên Block cha của Block đang chứa (nếu có), không có thì lên layer; lên Block cha thì vào dòng dàn trang ngay sau Block cũ (như kéo thả vào Block); lên layer thì giữ đúng chỗ đang hiển thị.
6. **+ Trigger khi bấm [giữ + đổi nhỏ]:** Canva mở popover gắn link; Storyline mở hộp chi tiết trigger. → Giữ popover chọn nhanh "Hiện layer …" / "Trigger trống"; thêm: chọn xong thì Panel mở mục Trigger và cuộn tới trigger vừa thêm (thay cho thông báo).
7. **Nền khối [đổi]:** PowerPoint "Shape Fill", Canva "Màu nền": một nút mở bảng màu theme + "Không màu". → Thay công tắc "Nền khối" (Text) và "Nền" (Block) bằng nút "Nền ▾" mở bảng màu theme, có "Không nền" và "Theo theme".
8. **Content Card "Dạng ▾" [giữ]:** Canva chỉ hiện vài nút chính, phần còn lại sau "…" hoặc trong bảng bên. → Giữ một nút "Dạng ▾" gom điều khiển riêng của dạng.
9. **Audio "Nghe thử" [đổi]:** Canva, Storyline có nút phát thử trên thanh của âm thanh. → Thêm "▶ Nghe thử / ■ Dừng" cho Audio (và Text, Hình khi có âm), phát tệp hoặc link, chỉ khi soạn.
10. **Vị trí, số nút [giữ]:** Canva đặt thanh trên đối tượng, tránh tay nắm xoay; Figma, Canva thu bớt nút vào "…" khi hẹp. → Giữ (cao thêm 24 px khi có tay nắm xoay; đối tượng dưới 120 px tối đa 4 nút; tự bớt khi hẹp).
11. **Popover dùng lại ô của Panel [giữ]:** Canva, Figma cùng một điều khiển có ở thanh nổi và bảng bên. → Giữ.
12. **Phím khi tiêu điểm trong menu [giữ]:** chuẩn menu của Windows / macOS và WAI-ARIA: phím thuộc về menu. → Giữ.

### Tự quyết (0.6.15, mục 14; hỏi lại khi duyệt)
1. **Một lệnh "code" cho cả bốn bước** (người dùng: "code lần lượt tất cả các bước") nên chỉ tăng một bản (0.6.15).
2. **C1:** `look.mediaPct` dùng chung khóa với Content Card; giá trị mặc định hiện ở ô là 38 (mức chặn cũ); bố cục ngang hiểu là % chiều rộng của cột ảnh.
3. **A:** kiểu nội dung đặt ở mức **quiz** (mọi câu Chọn một / Chọn nhiều của Quiz Card dùng chung), không theo từng câu. "Chỉ ảnh / Ảnh trên chữ dưới" dùng ảnh > icon > emoji > ô trống; "Chỉ icon / Icon + chữ" ưu tiên icon. Kiểu có hình mà chưa chọn bố cục thì mặc định Lưới 2. Đáp án không hiện chữ thì chữ vẫn là tên đọc màn hình. Quiz đối tượng lưu hình đáp án ở `config.optPics` (mảng song song với `config.options`, vì đáp án của Quiz đối tượng là chuỗi).
4. **B:** chỉ áp cho ghép cặp và thẻ trên–đích dưới (Nối dây vẽ đường giữa hai cột chữ, "Gắn nhãn lên ảnh" đã đặt ô trên ảnh). Ảnh trong thẻ / ô đích phủ khung, **chưa có khung cắt riêng** (đặc tả cũ ghi "có khung cắt": để sau nếu người dùng cần). Bên ảnh chưa có ảnh thì hiện ảnh mẫu của theme.
5. **C2:** khoảng cách đặt bằng đơn vị logic (nhân hệ số khung), mặc định ô hiện 12; vùng câu hỏi 10–70 %; chỉ có tác dụng khi khối có câu hỏi.

### Tự quyết (0.6.14, kiểm tay lần 3 phần hai; hỏi lại khi duyệt)
1. **Mã màu (ý kiến 11, người dùng chọn "tên + mã"):** ô màu ở Panel hiện "tên · #MÃ" (ví dụ "primary · #2563EB"); chú thích ô màu ở bảng màu Panel, quick menu và thanh chữ cũng "tên · mã". Màu riêng hiện mã.
2. **Nền card (ý kiến 10):** bỏ công tắc "Không nền"; bảng màu của ô Nền có ô đầu tiên trắng gạch chéo đỏ = "Không nền" (`look.noFill`); chọn màu khác thì bỏ "Không nền"; "Ảnh nền" (tải / gỡ) nằm cuối bảng màu Nền. Ô "không màu" của Text / Block ở Panel cũng thành ô gạch chéo đầu bảng.
3. **Auto (ý kiến 10):** Màu chữ / Màu nhấn của Content Card và Quiz Card chưa chỉnh riêng = **Auto** (mặc định): giữ màu theme nếu đủ tương phản với nền (chữ ≥ 4,5 : 1, nhấn ≥ 3 : 1), không thì lấy màu theme khác đạt ngưỡng (chữ: ink → paper → onPrimary; nhấn: primary → secondary → accent → màu chữ). Bảng màu có nút "Auto"; ô hiện "Auto · #MÃ". Text / Block chưa có Auto.
4. **Icon (ý kiến 15):** Icon mới có `config.shape = 'circle'`: nền `card`, icon màu `ink`, tròn, lề 22 %, cỡ M 96 × 96 (trước: 120, không nền). Panel có "Khung tròn" và "Cỡ icon" XS 48 / S 64 / M 96 / L 128 (đổi quanh tâm). Icon cũ (không có `shape`) giữ như trước. `config` là đối tượng mở nên không tăng `formatVersion`.
5. **Loa khi soạn (ý kiến 6):** bấm biểu tượng loa ở góc đối tượng có âm → chọn đối tượng với `part = 'badge'`, loa có viền nhấn; quick menu riêng "Âm của …": Nghe thử, Đổi âm thanh…, Vị trí ▾, Gỡ âm (có hỏi), ← Đối tượng; Panel mở mục Nội dung / Âm thanh. Bấm loa không kéo đối tượng.
6. **Thumbnail video (ý kiến 7):** Video có `config.poster` (Panel › Nội dung › "Tải ảnh thumbnail…", gỡ có hỏi). Chưa có thì tệp video hiện khung hình ở 0,1 giây, YouTube hiện ảnh xem trước của YouTube (`i.ytimg.com`); khi dạy, `poster` là ảnh chờ của trình phát. Content Card chưa có ảnh mà có video: phần ảnh hiện khung hình đầu của video. Không trích ảnh lưu vào thư viện.
7. **Ô hình đáp án (ý kiến 12, "ô trống + menu"):** đáp án có thêm `icon` (tùy chọn; thêm vào schema, không tăng `formatVersion`). Thứ tự hiện: ảnh > icon > emoji > ô trống (hình đại diện mờ). Panel: mỗi đáp án một ô thumbnail, bấm mở bảng: Tải ảnh lên…, lưới icon, ô emoji, "Về ô trống" (có hỏi). Trên màn thao tác: bấm card rồi bấm ô đáp án → quick menu "Hình ▾" với cùng bảng.
8. **Khung cắt ảnh câu hỏi (ý kiến 13, "như Hình thường"):** lưu `questions[i].media.crop` {x, y, zoom}; bấm đúp ảnh câu hỏi (có ảnh) hoặc Panel "Chỉnh khung" → kéo dời, cuộn phóng 100–250 %, Esc xong; "Đặt lại" bỏ khung cắt.

### Tự quyết (0.6.13, sau kiểm tay lần 3; hỏi lại khi duyệt)
1. **Bài kiểm tra (ý kiến 2):** trong lúc làm, câu đã chấm chỉ đánh dấu đáp án học sinh đã chọn (đúng / sai), không đánh dấu đáp án đúng, không hiện giải thích; chữ báo sai dùng `quiz.wrongText` (không dùng `failText` "Đáp án đúng được đánh dấu"). Đáp án đúng hiện khi đã xong bài và bấm **Xem lại** (hoặc bấm một câu trong bảng điểm); Làm lại thì ẩn lại. Kéo thả / ghép cặp: chưa được hiện đáp án thì chỉ đánh dấu khi đúng cả câu. Chế độ luyện tập giữ như cũ.
2. **Nút bóng đèn:** khóa mới `peek` (tùy chọn) trong dữ liệu Quiz Card, bật ở Panel › Chấm (chỉ khi là bài kiểm tra), mặc định tắt. Hiện sau khi câu đã chấm; bấm thì hiện đáp án đúng của câu đó. Thêm `peek` vào `quizCardData` của schema (đối tượng mở, dữ liệu cũ vẫn hợp lệ) nên **không tăng `formatVersion`**. Icon `bulb` thuộc nhóm icon điều khiển (không chọn làm đối tượng Icon).
3. **Loa (ý kiến 3):** mỗi đối tượng bài giảng là một lớp xếp chồng riêng (`isolation: isolate` ở `.lt-obj`), nên nút loa của đối tượng dưới bị đối tượng trên che như phần còn lại của nó.
4. **Panel Hình / Text (ý kiến 5, 8):** danh sách "Hình 0, 1…" / "Nội dung 1, 2…" kèm nút "+ Hình" / "+ Nội dung" luôn hiện (cả mức Cơ bản). Phần Âm thanh (danh sách âm, tải âm, vị trí biểu tượng) nằm cuối mục Nội dung dưới tiêu đề nhỏ "Âm thanh"; bỏ dòng "Âm của hình này" trùng lặp. Đối tượng khác (Nút…) vẫn có mục Âm thanh riêng.
5. **Giảm chuyển động (ý kiến 1):** menu course có tiêu đề nhóm "Giảm chuyển động (hiệu ứng bài giảng)" và 3 dòng "Theo hệ điều hành / Luôn giảm / Không giảm" (tên đọc màn hình vẫn "Giảm chuyển động: …"). Không làm menu con.
6. **Block (ý kiến 19):** thả vào dòng dàn trang của Block mà con cao hơn Block thì đặt chiều cao "lấp đầy" (`sizing.h = 'fill'`). Không đổi con đã nằm sẵn trong Block.
7. **Đồng cỡ (ý kiến 20):** chọn nhiều → Panel "Căn và chia đều" có nút "Đồng cỡ (theo đối tượng chọn đầu)", quick menu "Căn ▾" có cùng mục. Đối tượng chọn sau lấy rộng, cao của đối tượng chọn đầu (giữ góc trên trái), một bước hoàn tác; con trong dòng dàn trang chuyển cỡ sang "cố định"; đối tượng khóa không đổi.
8. **Số đo (ý kiến 21):** vạch khoảng cách đều có số đo (đơn vị logic) ở giữa; khi xoay một đối tượng hiện góc (độ, so với phương ngang, −180…180) ở tâm đối tượng. Xoay cả cụm chưa hiện góc.
9. **Icon quick menu (ý kiến 18):** thêm trường `icon` cho nút quick menu; nút có icon chỉ hiện icon, tên đầy đủ ở chú thích và tên đọc. Đợt này gắn icon cho: Sửa chữ, Đổi ảnh, Tải âm đọc, Tải âm theo hình, Tải lên (media), Mở khóa. Nút có "▾" (Căn, Màu…) và nút khó biểu diễn giữ chữ.

## Đề nghị sửa đặc tả
- **Phiên 29 (19/11/2026), từ `0.10.3`; chưa sửa `SPEC.md`:** §2.9 / §6 Block gốc Task khóa vị trí và cỡ nhưng vẫn có tay chia vùng và tay Lề, Khoảng cách. Chi tiết ở mục "Đợt 0.10.3".
- **Phiên 29 (19/11/2026), từ `0.10.2`; chưa sửa `SPEC.md`:** §2.9 / §6 chọn Block hiện tay chia vùng của cả cây con, cháu; lề mặc định Block mới và Block của mẫu Task hệ thống là 5. Chi tiết ở mục "Đợt 0.10.2".
- **Phiên 27 (19/11/2026), từ 5 bản thử Task chung và kế hoạch mốc 10 bản 2 (`docs/DE-XUAT-KE-HOACH-MOC-10.md`); chủ sản phẩm kiểm lại khi mốc 10 xong; chưa sửa `SPEC.md`:**
  - **§6 Task chung:** `TaskData.shared { mode: float | pin | replace, role? }`; Task chung là Task soạn như Task, đứng chung danh sách ở thanh phải; 3 chế độ hiện chọn trên Panel; giữ âm, cuộn, cỡ chữ khi đổi Task; tối đa 4 Task chung mỗi Layer; Task thư viện trỏ Task chung theo vai trò, không theo id; ghim cạnh tự chuyển khung nổi khi màn hẹp.
  - **§6 Ký hiệu Task:** `TaskData.mark` số hoặc icon; số cho Task bài tập (khớp sách), icon cho hoạt động mở rộng; một bộ icon SVG đơn sắc cố định cho cả app, hiện cho giáo viên và học sinh; mọi mục ở thanh phải, Plan và Note ở trái; số tự đánh chỉ đếm Task loại số.
  - **§6 Liên kết Task ↔ Task chung:** gán bằng chứng bằng bôi chọn, "Xem bằng chứng", nghe từng câu theo Script (§12.4), tô từ khóa, tô mục tiêu khi chọn (gộp §12.2).
  - **§6.6 Mẫu Task, §11.4 Mẫu:** `Template.kind` thêm `object`, `slide`, `lesson`; `slots` (ô thay, `target` theo `field` cố định hoặc `role`); `tags` có nhóm (kỹ năng, dạng bài, cấp, hành trình, tự do); `preset`, `signature`, `version`; mẫu cũ (57) vào thư viện qua lớp bọc, không chuyển dữ liệu.
  - **§6 Dạng Task phổ thông:** 20 dạng là preset; ảnh 3 mức (toàn bài ngang / dọc, câu, đáp án), chú thích ảnh tùy chọn; `TaskData.blocks` và `layout.byLayout`: nội dung chia khối có id, đổi bố cục rồi quay lại thì như cũ, khối không có chỗ thì ẩn không xóa.
  - **§5 Chấm:** chấm đúng tuyệt đối, đáp án chấp nhận và biến thể do người soạn khai báo; từ khóa theo nhóm biến thể; phần bỏ qua (hoa / thường, khoảng trắng, dấu câu, nháy) tùy chọn từng ô; nhãn lựa chọn 2 hoặc 3 ô (True / False / Not Given); ô trống kiểu chọn trong câu / sửa lỗi; đơn vị sắp xếp từ hoặc ký tự; đồng hồ `TaskData.timer`. Không có chấm "gần đúng".
  - **§11.6, `KIEN-TRUC.md` 4.2:** `Asset.hash` SHA-256; bảng `templates(id, scope, owner_id, kind, name, tags, version, data, updated_at)` cho mốc 11.
  - **Gợi ý mẫu từ nội dung:** bộ nhận dạng bằng luật, đầu ra là giá trị ô thay qua hộp Điền; AI sinh nội dung ở mốc 15 cắm vào cùng ô thay.
  - **Block lệch đặc tả:** code có 7 dạng, `SPEC.md` ghi 9 (thêm Hàng 2 ô, Lưới 3 × 2, tên khác); mốc 10 giữ 7, cần chốt sửa đặc tả hay thêm mã.
  - **Để mốc sau:** "Chấp nhận câu này" lúc dạy; con co theo cỡ Hình, kéo thả vào Hình, khung cắt ảnh thẻ Ghép, kéo thả cho `order`, bong bóng thoại; Task Card (chủ sản phẩm chọn); trò chơi bảng hai phía hai thiết bị (mốc 16).
- **ĐÃ ÁP vào `SPEC.md` (bản 1.5, 15/11/2026, người dùng duyệt tạm "tạm đồng ý các đề xuất, sau này vào thực tế sẽ tinh chỉnh"):** mục 6 thay toàn bộ theo kiến trúc H (Layer Bài học và Task) và các mục liên quan; nguồn ở `docs/DE-XUAT-LAYER-TASK-H.md`. Đề nghị của 0.6.25 và 0.6.26 đã áp ở bản 1.6.
- **0.6.26 (ĐÃ ÁP vào `SPEC.md` bản 1.6, 15/11/2026):** §4 / §5 Content Card, Quiz Card: phần chưa có nội dung (ảnh, Nội dung chung, video, ảnh cột / mặt) **không hiện khung** trên màn thao tác và khi dạy (ảnh thu nhỏ thư viện vẫn có khung mẫu); §8.4 kéo **mép dưới ảnh** của card để đổi chiều cao (Quiz Card: ảnh câu hỏi → `look.mediaPct`, ảnh chung → `shared.imgH`; Content Card → `look.mediaPct`), bấm đúp về mặc định; §12.2 bấm một phần của Quiz Card đưa **cả khối** lên đầu Panel; §12.4 Gen Âm dùng được ở mọi nút âm (Hình / Text, Content Card, Quiz Card), mỗi chỗ một âm; §5.1 schema thêm `quiz.shared.imgH`.
- **0.6.25 (ĐÃ ÁP vào `SPEC.md` bản 1.6, 15/11/2026):** §8.1 nút Menu course là biểu tượng ba gạch; §10.2 bảng điều khiển âm lật phía khi sát lề khung slide; §3 Hình: ‹ Hình x / y › có cả trên quick menu, ô hình mở bảng màu + Tải ảnh lên; §12.4 mọi âm trong card có Script, card script có nút thu gọn; §5.1 Nội dung chung: ảnh chung có khung cắt (`shared.crop`) và độ rộng (`shared.imgPct`); §12.2 bấm một phần card thì khối điều chỉnh của phần lên đầu Panel (thay "cuộn tới ô"); §3 / §10.4 Note: màu chữ ở thanh soạn, khung nhỏ chữ nhỏ hơn, toàn màn hình có mục lục H1–H3; §12.4 Gen Âm: nút Tạo âm dưới Tải âm lên, khối Script đầu vào / Giọng đọc / Gen, một nút Audio chỉ một âm (đổi cách thì gỡ âm cũ, có hỏi), Script trình chiếu riêng.
- **ĐÃ ÁP vào `SPEC.md` (bản 1.4, 14/11/2026, người dùng cho phép bổ sung đặc tả):** các đổi của "Kiểm tay lần 4": thanh trên không tràn (§8.1); Hình ‹ Hình x ›, Audio độc lập, Video cao bằng icon, Icon không nền (§3); màu nhãn Auto (§4.3); Quiz: Bố cục đáp án, khoảng cách, ghép cặp ảnh đích, Nội dung chung, ‹ Câu x / y › (§5.1); màu loa tự động và Dừng nền đỏ (§10.2); Note khung nhỏ và điều khiển khung Script (§10.4); bấm một lần chọn phần card (§12.2); tô từng từ, script tay chỉ hiển thị, Xóa script, Tạo âm từ script (§12.4). Chưa có mã.
- **ĐÃ ÁP vào `SPEC.md` (bản 1.2, 14/11/2026, người dùng cho phép sửa đặc tả), `CARD-QUIZ-CHI-TIET.md` và `WIREFRAME.md`:** các đổi hành vi của 0.6.9 (hideOthers mặc định tắt, "Khi mở lại" của layer, giao diện Click / Selected, đảo hiện / ẩn layer, lưới tự khớp, Hình chỉ Màu đặc / Ảnh, nút loa Dừng + Tạm dừng, tỉ lệ khung ở Panel Slide, Giảm chuyển động, Thùng rác course, chọn màu = chỉnh riêng, bài kiểm tra, cảnh báo chữ nhỏ, các khóa `look`, flashcard, hình đáp án); 0.6.13 (bài kiểm tra không lộ đáp án và bóng đèn, xếp chồng nút loa, Panel Hình / Text, nhóm Giảm chuyển động, con cao hơn Block, Đồng cỡ, số đo khoảng cách và góc xoay, icon quick menu); 0.6.14 (mã màu, Auto, Không nền, Icon tròn, chọn loa khi soạn, thumbnail video, đáp án chọn hình, khung cắt ảnh câu hỏi). Mục 14 (A, B, C1, C2) ghi vào `SPEC.md` §5.1 dưới nhãn "Đề xuất, CHƯA LÀM"; C3 tạm gác. Các mục (4), (16), (17) của kiểm tay lần 3 chưa vào đặc tả.
- (Các mục dưới đây là bản ghi lịch sử; mục nào ghi "chưa sửa tài liệu" thì đã áp ở dòng trên.)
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
- (Đợt cải thiện, **đã áp dụng vào `SPEC.md` và `WIREFRAME.md` ngày 12/11/2026** theo lệnh "code" sau khi người dùng chốt D1–D11) §2.1 `formatVersion` 3 và `audios`; §3 âm theo thứ tự, Hotspot; §8.1, §8.2 thanh bên hai nửa, Base layer; §8.3 bảng thumbnail Block; §8.4 lấp đầy, liên kết lề, Alt + kéo, thanh thao tác nhanh; §8.6 phím; §8.8 thanh Trash; §9.3 `ui.hotspotFill`; §10.2 nút loa, thanh thời gian. Schema đã cập nhật (`formatVersion` 3, `audios`).

- (Quick menu, **người dùng đã duyệt hướng 13/11/2026 ("đồng ý": G1–G13 + chuột phải cùng menu `⋯` + giữ "Dán kiểu"); ĐÃ ÁP vào `SPEC.md` §8.4.1 / `WIREFRAME.md` / `KIEM-THU-TAY.md` (13/11/2026, người dùng cho phép sửa đặc tả)**; thêm vào đó: nút mở một popover (G8), bàn phím Shift F10 / F6 (G9), Esc lùi cấp phần của card (G11), lệnh `pasteStyle` (G13); nguồn `docs/QUICK-MENU.md` mục 10–11) §8.4: thay mục "Thanh thao tác nhanh" bằng **Quick menu** nổi cạnh đối tượng đang chọn (hiện khi chọn; Text hiện khi nháy đúp), nội dung theo từng ngữ cảnh, tối đa 4–6 nút riêng + `⋯`, không có nút Nhân đôi / Khóa / Xóa; đối tượng khóa chỉ có "Mở khóa". §8.4 / §8.6: thêm **menu chuột phải** dùng chung danh sách với `⋯` (và menu chỗ trống), nếu người dùng duyệt. §8.5 / §9: ghi quick menu thuộc lớp UI của app (không theo theme). `WIREFRAME.md`, `KIEM-THU-TAY.md` sửa theo. `formatVersion` không đổi.
- (Kiểm tay lần 2, **đã code ở 0.6.9, chưa sửa tài liệu**) §7 / §8.5: chọn màu bất kỳ (kể cả màu trong bảng theme) là chỉnh riêng, lưu mã màu cố định; chỉ ô chưa chạm mới theo theme; thêm "Về theme" cho cả slide và hộp báo khi đổi theme. Ghi danh sách "theo theme / không theo theme" (xem "Kết quả kiểm tay lần 2 › Theme"). Dữ liệu cũ: các token màu đã chọn giữ nguyên là token (không chuyển ngầm).
- (0.6.9, **đã code theo lệnh người dùng, chưa sửa tài liệu đặc tả**) §2.3: `hideOthers` mặc định tắt; thêm "Khi mở lại" của layer phụ. §2.4: giao diện mặc định của Click / Selected. §2.6: tên hành động "Đảo hiện / ẩn layer". §2.9 / §8.5: lưới tự khớp số ô, "+ Thêm hàng / cột". §3: Hình chỉ còn Màu đặc / Ảnh; nút loa Stop + Tạm dừng; đổi hình dừng âm. §8.3 / §8.5: tỉ lệ khung ở Panel Slide. §10: tùy chọn giảm chuyển động của app. §11.1: Thùng rác của course 30 ngày. `CARD-QUIZ-CHI-TIET.md` §1: cảnh báo chữ nhỏ khi hệ số co < 1,0; các ô `look` mới; §2.4: loại thẻ Flashcard; §3.2: hình của đáp án.
- (Kiểm tay lần 2, **đã code ở 0.6.9, chưa sửa tài liệu**) `CARD-QUIZ-CHI-TIET.md` §3.4: thêm "Chế độ bài kiểm tra" ở Panel Chấm: lượt thử 1, Submit xong hiện phản hồi rồi nút Tiếp, cuối có bảng điểm với Làm lại / Xem lại; mặc định bật cho Quiz Card nhiều câu.

- (Quick menu, đã chốt 13/11/2026 theo "Tự quyết (0.6.10)"; **ĐÃ ÁP vào `SPEC.md` §8.4 (Vào trong), §8.4.1 mục 3, 4, 6 và `CARD-QUIZ-CHI-TIET.md` §1 ngày 13/11/2026, người dùng cho phép**) §8.4.1 mục 3: chữ hiển thị của card / quiz có định dạng trong dòng như Text (ô đáp án chấp nhận vẫn chữ thường); Hình có nút "Sửa chữ" cho chữ trên hình. Mục 6: đáp án của Quiz đối tượng chọn bằng cách bấm đáp án; Hotspot vùng của Quiz vùng bấm có nút đặt vùng đúng. Mục 8: "Ra khỏi Block" lùi một cấp (lên Block cha, không có thì lên layer). Thêm nút "Nền ▾" (bảng màu) thay công tắc nền; Audio có "Nghe thử". §8.4 "Vào trong": bấm lần đầu chọn cả card, bấm tiếp vào phần (hoặc nháy đúp chữ) mới chọn phần; Esc phần → card → bỏ chọn. Ghi thêm vào §5 / `CARD-QUIZ-CHI-TIET.md`: chấm điểm bỏ định dạng trước khi so.

### Đề nghị cho mốc riêng · mục 14 "Tùy biến Khối Quiz" (người dùng duyệt A, B ngày 14/11/2026; C1, C2 theo phân tích; **C3 tạm gác**; chưa code, chưa sửa `SPEC.md`)
Hình minh hoạ A, B, C do tôi dựng ngày 14/11/2026 (chưa lưu vào repo; cần thì chép vào `docs/`). Quiz Card và 5 loại khối Quiz dùng chung các thành phần trả lời (`Body` trong `QuizView.tsx`), nên A và B làm một lần cho cả hai.
- **A. Chọn một: kiểu nội dung đáp án.** Panel có mục "Nội dung đáp án" với 5 kiểu: chỉ chữ, chỉ ảnh, ảnh trên chữ dưới, chỉ icon (bộ icon có sẵn, không cần tải ảnh), icon kèm chữ; và bố cục dọc / lưới 2 / lưới 3. Ảnh: tải lên hoặc chọn icon, khung cắt như Hình. Dữ liệu: mở rộng `options[i]` (đã có `img`, `icon`, `emoji` từ 0.6.14) và thêm khóa kiểu hiển thị ở mức câu hoặc quiz (tùy chọn, dữ liệu cũ vẫn hợp lệ).
- **B. Kéo thả: đủ bốn kiểu cặp.** Mục kéo và ô đích mỗi bên chọn riêng Chữ hoặc Ảnh (chữ–chữ, ảnh–ảnh, chữ–ảnh, ảnh–chữ); mỗi bên ảnh có nút đổi ảnh và khung cắt. Dữ liệu: `pairs[i]` thêm ảnh cho từng bên (tùy chọn).
- **C1. Quiz Card: độ cao khung ảnh câu hỏi.** Hiện ảnh bị chặn `max-height: 38%` và tỉ lệ 16:9 (`quiz.css`, `.lq-media`) nên không cao thêm được. Thêm ô "Khung ảnh (%)" vào mục "Kiểu" của Quiz Card (20–80, như `look.mediaPct` của Content Card), bỏ mức chặn 38 % khi đặt. Nhỏ, không đổi cấu trúc dữ liệu.
- **C2. Quiz thường (5 loại khối Quiz): bố trí bên trong.** Mỗi khối đã là một đối tượng nên đã nằm được trong Block, co kéo, căn chỉnh, Đồng cỡ, có số đo khoảng cách. Thêm tùy chọn bố trí bên trong khối: số cột đáp án (mở rộng `config.cols`), khoảng cách, căn lề, tỉ lệ vùng câu hỏi / vùng đáp án. Dữ liệu cũ không đổi.
- **C3. Tách khối Quiz thành đối tượng con để dàn trang tự do: TẠM GÁC.** Lớn (ảnh hưởng chấm điểm, trigger, dữ liệu cũ). Người dùng thử xong A, B, C1, C2 rồi quyết.
- **Thứ tự làm đề nghị:** C1 (nhỏ) → A → B → C2. Mỗi bước một lệnh "code".

### Đề nghị · mục (16), (17), (4) của kiểm tay lần 3 (soạn 14/11/2026; **CHỜ người dùng đọc và xác nhận; chưa code, chưa sửa `SPEC.md`**)
Gốc: ý kiến (16), (17), (4) ở "Kết quả kiểm tay lần 3". Thứ tự làm đề nghị: (16) → (17) → (4). Mỗi bước một lệnh "code". Mọi khóa mới đều tùy chọn.

**(16) Icon mở Audio / Video** (sửa §3 mục Icon, §10.2)
- Icon thêm "Khi bấm" ở Panel: **Không (mặc định) / Phát Audio / Mở Video** (`config.opens` = `null | "audio" | "video"`).
- **Audio:** `config.audio` = `asset:…` (tải tệp hoặc chọn từ thư viện; giọng máy `{ tts }` như `audios`). Bấm icon: phát; bấm lần hai: dừng. Đang phát thì icon đổi dạng Dừng (như nút loa của Hình, mục 10.2), có thanh thời gian và nút phát lại khi rê chuột. Tuân quy tắc "một âm tại một thời điểm".
- **Video:** `config.video` = `asset:…` hoặc link (kể cả YouTube, như đối tượng Video); `config.poster` tùy chọn. Bấm icon: hiện **khung xem nhanh ở giữa màn hình**, nền đen (mờ 80 %) chặn bấm xuống dưới, có nút ✕, tự phát, có nút điều khiển. Bấm nền đen, ✕ hoặc Esc thì đóng và dừng video, quay về đúng nơi đang đứng. **Không tạo layer, không cần trigger.** Khung xem nhanh nằm ngoài layer nên không bị `box` cắt. Mở video thì dừng âm đang phát.
- Icon vẫn có sự kiện "bấm" cho trigger như cũ (chạy thêm, không thay thế).
- Khi soạn: bấm icon chỉ chọn; nút "Xem thử" ở quick menu / Panel phát âm hoặc mở khung video. Icon có Audio / Video thì hiện biểu tượng báo trước như mọi đối tượng có media (mục 10.2).
- Quick menu của Icon: nút "Âm / Video" mở popover chọn kiểu và tải tệp.

**(17) Icon Note** (sửa §3 mục Icon; là phần "Icon ghi nhớ" của nhóm E)
- `config.opens` thêm giá trị `"note"`; `config.note` = `{ title, body }`. `body` là văn bản có định dạng, cùng cách lưu như `notes[].body` của Layer Bài học (§6.2).
- Bấm icon: mở **bảng Note** nổi giữa màn hình (nền mờ chặn bấm xuống dưới, ✕ / Esc / bấm nền để đóng), hiện tiêu đề + nội dung chỉ đọc, cuộn được.
- Soạn: chọn icon thì Panel có mục **Note** với ô tiêu đề và trình soạn nội dung kiểu viết blog. Ở bước này trình soạn dùng định dạng chữ đã có (đậm, nghiêng, gạch chân, màu, cỡ) cộng thêm tiêu đề H1–H3, đoạn, danh sách. **Ảnh / video / audio chèn trong note để mốc 7**, khi làm trình soạn ghi chú của Layer Bài học (dùng chung một trình soạn, không làm hai lần).
- Icon Note mặc định dùng biểu tượng "note" (tròn như mục Icon hiện hành).

**(4) Script cho Audio** (sửa §10.2, §11.6; mục lớn nhất, làm sau cùng)
- **Dữ liệu:** script thuộc về tệp âm: `library["a_…"].script = { "lines": [ { "t0": 0, "t1": 2.4, "text": "Hello, I am Tom." } ] }`; thời gian tính bằng giây, có thể thêm `words: [{ "w", "t0", "t1" }]` khi dịch vụ trả về thời gian từng từ. Dùng chung cho mọi nơi dùng tệp đó (nút loa của Hình / Text, Icon Audio, đối tượng Audio, layer Audio). Schema `asset` hiện `additionalProperties: false` nên **phải sửa schema** (thêm `script`); tăng `formatVersion` lên 4 (hàm chuyển chỉ nâng số bản).
- **Sinh script:** ở chỗ tải audio có nút "Tạo script". Bấm thì hệ thống chuyển giọng nói thành chữ, kèm thời gian. Người soạn sửa được sau khi sinh: sửa chữ từng dòng, **ngắt / gộp dòng**, đổi định dạng chữ (cỡ, màu, đậm) cho cả script hoặc từng dòng, xóa script (có hỏi). Cũng cho **nhập / dán script thủ công** (không cần dịch vụ); khi chưa có thời gian thì chia theo độ dài chữ trên tổng thời lượng.
- **Khi dạy:** audio có script thì rê chuột lên nút phát hiện thêm **nút Script** (cạnh Reset, Tạm dừng). Bấm: mở **khung chữ** hiển thị script, **đọc tới đâu tô chữ tới đó** (tô từng từ khi có `words`, không thì tô từng dòng), bấm một dòng thì nhảy tới dòng đó. Có **nút phóng to** khung cho cả lớp xem; đóng bằng ✕ / Esc. Khung nổi, nằm ngoài layer, không bị `box` cắt.
- **Dịch vụ chuyển giọng nói thành chữ (CẦN NGƯỜI DÙNG QUYẾT).** App không có backend (§0.3), nên có ba cách:
  1. **Whisper chạy ngay trong trình duyệt** (thư viện `transformers.js`, mô hình nhỏ khoảng 40–150 MB tải một lần, ngoại tuyến, không khóa API, miễn phí; chậm hơn và kém chính xác hơn dịch vụ lớn, đủ cho tiếng Anh tiểu học). **Tôi đề nghị cách này.**
  2. **Dịch vụ đám mây** (OpenAI, Google…): chính xác hơn nhưng cần khóa API và chi phí; khóa không được nằm trong tệp course; cần một lớp trung gian giữ khóa, mà app chưa có.
  3. **Chưa tự sinh**, chỉ làm nhập / dán thủ công + tô theo thời gian ước lượng; sinh tự động làm sau.
- **Cách làm đề nghị (chia hai lần "code"):** lần 1 = dữ liệu + nhập / dán + khung chữ tô theo thời gian + nút phóng to + chỉnh sửa (không phụ thuộc dịch vụ); lần 2 = nút "Tạo script" theo cách người dùng chọn.

**Câu hỏi chờ người dùng:** (a) đồng ý (16), (17) như trên? (b) bảng Note chỉ đọc khi dạy, ảnh / video / audio trong note để mốc 7: được không? (c) (4) chọn cách 1, 2 hay 3, và có đồng ý chia hai lần? (d) bấm nền đen của khung xem nhanh video có đóng không (đề nghị: có)?

#### CẬP NHẬT sau thảo luận 14/11/2026: **thay thế phần (16), (17) và cách hiện khung của (4) ở trên** (chưa code, chưa sửa `SPEC.md`)
Người dùng nói "bỏ qua đặc tả hiện tại": đổi hướng (16) từ "Icon có ô Khi bấm" sang **chỉnh chính đối tượng Audio và Video** (đã có từ 0.6.14). Phần (4) về nút Script, dữ liệu, dịch vụ giữ nguyên, chỉ đổi cách hiện khung.
- **(16) Đối tượng Audio và Video (nút):**
  - **Icon không còn "Khi bấm" mở Audio / Video** (bỏ đề nghị cũ); Icon giữ như hiện nay.
  - **Cỡ sẵn XS / S / M / L** như Icon (người dùng gõ "F", **hiểu là L**). Audio (tròn): 48 / 64 / 96 / 128. Video (chữ nhật 16:9): chiều rộng 128 / 192 / 288 / 384 (đổi quanh tâm). Cỡ nào cũng đổi tay được.
  - **Nền, viền, bóng chỉnh được, theo theme** (mục "Kiểu" ở Panel, có "Về theme"). Mặc định tự quyết: Audio nền `card`, viền 2 đơn vị `ink`, bóng nhẹ của theme (giống Icon tròn); Video nền tối, viền không, bóng nhẹ của theme.
  - **Audio:** hình tròn; hoạt động y như nút loa trong khối Hình / Text (bấm phát, bấm lần hai dừng; Tạm dừng; Phát lại / Reset; thanh thời gian; một âm tại một thời điểm).
  - **Video:** hình chữ nhật, hiện thumbnail (`config.poster`, chưa có thì khung hình đầu) kèm **biểu tượng Play màu đỏ** ở giữa (màu đỏ lấy từ token theme, kiểm tên token khi code). Bấm: mở **khung xem nhanh giữa màn hình**, nền đen chặn bấm xuống dưới, có nút ✕ và Esc, **không cần tạo layer hay trigger**, có **nút thu phóng toàn màn hình**. Mở video thì dừng âm đang phát; đóng thì dừng video và về đúng chỗ.
  - **Đổi hành vi hiện có (cần người dùng xác nhận):** Video hiện phát tại chỗ trong khung; theo ý trên, Video thành nút thumbnail + khung xem nhanh, **không còn phát tại chỗ**.
- **(17) Icon Note:**
  - **Nằm trong nhóm "Nút"** của thanh công cụ (cạnh Nút, Hotspot…). Về dữ liệu **tự quyết:** vẫn là đối tượng `icon` có `config.note` = `{ title, body, view }`, không thêm kiểu đối tượng mới (khỏi sửa danh sách `type` trong schema).
  - Đồng ý đặc tả cũ (bảng Note chỉ đọc khi dạy; soạn ở Panel kiểu viết blog; ảnh / video / audio trong note để mốc 7).
  - **Thêm: cách xem.** Bấm icon thì hiện **khung popup tỉ lệ 3:4 (dọc)** giữa màn hình, nền mờ chặn bấm xuống dưới, ✕ / Esc / bấm nền để đóng; trong khung có **nút xem toàn màn hình**. Người soạn chọn thêm "Mở ở: Popup 3:4 (mặc định) / Toàn màn hình" (`config.note.view`). *Hiểu ý người dùng như vậy, cần xác nhận.*
- **(4) Script Audio:** nút **Script đặt cạnh Reset và Tạm dừng** (như đã đề nghị); bấm thì ra **khung script cùng kiểu khung Note** (popup 3:4, nền mờ, ✕ / Esc, nút toàn màn hình), tô chữ theo lúc đọc, bấm dòng nhảy tới dòng. Thay cho "khung nổi" và "nút phóng to" của đề nghị cũ. **Dữ liệu, sinh script, chỉnh sửa, chia hai lần "code": giữ nguyên;** câu (c) (chọn cách chuyển giọng nói thành chữ) **vẫn chờ người dùng**.
- **Thứ tự làm:** (16) → (17) → (4) như cũ. Khung popup 3:4 dùng chung cho Note và Script: làm một thành phần chung ở (17), (4) dùng lại.

#### CẬP NHẬT lần 2 (14/11/2026, người dùng bổ sung 4 điểm; ghi đè điểm tương ứng ở trên; chưa code, chưa sửa `SPEC.md`)
1. **Icon của nút Audio nhất quán với app:** dùng đúng bộ icon bài giảng đang có (`LectureIcon`: `volume` khi nghỉ, `stop` khi đang phát; `pause` / `play` / `replay` cho điều khiển), không dùng emoji. Lưu ý mã hiện tại: nút loa của Hình / Text (`AudioBadge`) hiện `stop` khi phát, còn đối tượng Audio (`ObjectView`) hiện `pause`; khi code (16) thống nhất cả hai theo `AudioBadge` (`volume` ↔ `stop`).
2. **Nút Video không có thumbnail:** là một nút bấm thuần (nền, viền, bóng theo Kiểu, biểu tượng Play đỏ ở giữa), **bỏ ô Thumbnail / `config.poster`** của đối tượng Video. Khung xem nhanh khi bấm không đổi.
3. **Note: trình soạn đưa được audio, video, ảnh** như soạn blog (chèn khối ảnh / video / audio giữa các đoạn chữ; tải lên hoặc dán link). **Thay đổi so với đề nghị cũ** (từng để ảnh / video / audio của note sang mốc 7): nay làm ngay ở (17), và trình soạn này là trình soạn chung, mốc 7 (ghi chú của Layer Bài học) dùng lại.
4. **Script ở toàn màn hình:** phía trên là **thanh phát audio** (Phát, Tạm dừng, Dừng, Reset, thanh thời gian); phía dưới là **khối nội dung script**, soạn và trình bày bằng trình soạn blog đơn giản (cùng trình soạn của Note, nhưng không chèn media). Khung popup 3:4 của Script cũng có thanh phát audio.
5. **Nền khi xem toàn màn hình:** Note và Script ở chế độ toàn màn hình dùng **nền đen như khung xem nhanh của Video** (nền đen chặn bấm xuống dưới, ✕ và Esc để đóng).
- **Quy tắc chung (người dùng bổ sung 14/11/2026): mọi khối Hình, Icon, Audio, Video trong app đều tùy chỉnh được nền, viền, bóng** (cùng tên ô, cùng loại điều khiển, cùng chỗ ở Panel, theo nguyên tắc "một thuộc tính, một chỗ" của §1.1; có "Về theme" từng ô). Mặc định của từng loại do theme quyết (tự quyết: như đã ghi ở (16)). **Sau này sẽ quy chuẩn thành các "set"** (bộ kiểu nền / viền / bóng đặt tên sẵn, chọn một lần): **chưa làm, chỉ ghi nhận hướng**; khi làm các ô này nên lưu theo cấu trúc `style` hiện có để set sau này chỉ là một nhóm giá trị `style` đặt tên. Việc cần làm khi code: rà từng loại (Hình, Icon, Audio, Video, và Icon Note) xem đã có đủ ba nhóm ô chưa, thiếu loại nào thì bổ sung; Text, Nút, Block đã có nền / viền / bóng thì giữ. Ghi lại kết quả rà vào "Tự quyết".
#### Kế hoạch thực hiện (14/11/2026; chờ người dùng duyệt, mỗi bước một lệnh "code" rồi một lệnh "chạy test")
- **Bước 0 (tài liệu, không mã):** người dùng trả lời câu hỏi chờ + cho phép sửa `SPEC.md`; tôi sửa `SPEC.md` (§3 Audio, Video, Icon; §10.2; §11.6), `WIREFRAME.md`, `schema/course.schema.json` (khóa `config` mới; sau này `script`), ghi nhật ký.
- **Bước 1 · 0.6.16 · (16) Audio / Video + quy tắc nền, viền, bóng:** rà Hình, Icon, Audio, Video có đủ nền / viền / bóng thì bổ sung; Audio: cỡ XS–L, icon thống nhất theo `LectureIcon` (volume ↔ stop); Video: thành nút (cỡ XS–L, Play đỏ, bỏ `poster`), bấm mở **khung xem nhanh dùng chung** (nền đen, ✕, Esc, chặn bấm, thu phóng toàn màn hình, dừng âm đang phát); thành phần khung này dùng lại ở bước 2 và 3. Sửa kiểm cũ liên quan Video phát tại chỗ.
- **Bước 2 · 0.6.17 · (17) Icon Note:** trình soạn nội dung kiểu blog dùng chung (H1–H3, đoạn, danh sách, định dạng, chèn ảnh / video / audio; chốt thẻ lưu media); Icon Note trong nhóm Nút (`config.note`); popup 3:4 + toàn màn hình nền đen (tái dùng khung bước 1); quick menu / Panel của Note.
- **Bước 3 · 0.6.18 · (4) Script, lần 1 (không phụ thuộc dịch vụ):** schema `script` ở asset + `formatVersion` 4 + hàm chuyển; nút Script cạnh Reset / Tạm dừng; khung script (popup 3:4, toàn màn hình có thanh phát trên, khối script dưới, soạn bằng trình soạn của bước 2 không chèn media); nhập / dán tay, ngắt / gộp dòng, tô chữ theo thời gian (ước lượng theo độ dài chữ).
- **Bước 4 · 0.6.19 · (4) Script, lần 2 (tự sinh):** nút "Tạo script" theo cách người dùng chọn (đề nghị Whisper chạy trong trình duyệt: tải mô hình một lần, hiện tiến độ, hủy được, báo lỗi), ghi thời gian từng dòng / từ.
- **Rủi ro cần để mắt:** (1) Video đổi từ phát tại chỗ sang nút làm đỏ kiểm cũ và course thử nghiệm; (2) thứ tự Esc nhiều tầng (khung xem nhanh, toàn màn hình, layer, chọn); (3) "một âm tại một thời điểm" khi mở Video / Script; (4) khung nổi phải nằm trên layer và không bị `box` cắt; (5) schema `asset` chặn khóa lạ nên bước 3 phải sửa schema trước; (6) mô hình Whisper nặng, cần đo thời gian tải và cho hủy.
- **Sau bốn bước:** kiểm tay lại 0.6.13–0.6.15, quyết C3, nhóm E, rồi mốc 7.

#### Quyết định của người dùng 14/11/2026 và Bước 0 đã làm
- Người dùng trả lời: (1) **đồng ý** Video chỉ là nút, không phát tại chỗ; (2) Note toàn màn hình **cách A** (mặc định khung 3:4, có nút toàn màn hình, người soạn chọn chế độ mở); (3) tự sinh script bằng **cách 2 (dịch vụ đám mây)**; (4) **cho phép sửa `SPEC.md` trong toàn phiên 14/11/2026**.
- **Bước 0 đã làm:** `SPEC.md` lên **bản 1.3** (§3 Audio, Video, Icon / Icon Note, quy tắc nền / viền / bóng; §8.3 nhóm Nút; §10.2 nút Script; mới §10.4 khung nổi, §12.4 Script); `WIREFRAME.md` thêm mục khung nổi; `schema/course.schema.json` thêm `asset.script` (tùy chọn). **`formatVersion` schema vẫn 3**: nâng lên 4 cùng hàm chuyển khi code Bước 3 (0.6.18).
- **Tự quyết cho cách 2 (chờ người dùng duyệt):** app chưa có máy chủ, nên khóa API nhập ở "Cài đặt app", lưu cục bộ trong trình duyệt (`sc.stt`), không vào course, không xuất; trình duyệt gọi thẳng dịch vụ; lần đầu hỏi xác nhận vì âm thanh gửi ra ngoài. Hệ quả: khóa nằm trên máy người dùng (chấp nhận được cho app một người dùng, không phù hợp nếu sau này nhiều giáo viên dùng chung khóa của trường: khi đó cần máy chủ trung gian). **Nhà cung cấp: OpenAI (người dùng chọn 14/11/2026)**; ghi vào `SPEC.md` §12.4 (`whisper-1`, `verbose_json`, thời gian từng dòng / từ, tệp tối đa 25 MB); khóa tự người dùng có. **Cần kiểm khi code Bước 4:** trình duyệt có gọi thẳng được `api.openai.com` không (CORS); nếu bị chặn thì phải có máy chủ trung gian, báo người dùng quyết.
- **Cập nhật kế hoạch:** Bước 4 (0.6.19) dùng dịch vụ đám mây thay vì Whisper trong trình duyệt; bỏ rủi ro mô hình nặng, thêm rủi ro: khóa API và chi phí do người dùng chịu, trình duyệt có thể bị chặn gọi chéo miền (CORS) tùy nhà cung cấp (kiểm trước khi chọn).
- **Hệ quả cần ghi:** dữ liệu `config.note.body` và `script` lưu theo cùng định dạng văn bản có định dạng (thẻ cố định như Text, thêm khối media); cần chốt khóa lưu khối media trong `body` khi code (đề nghị: thẻ `<figure data-kind data-src>` với `asset:…` hoặc link).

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
- 12/11/2026: **bản 0.6.6** (đợt cải thiện 4): Alt + kéo = nhân đôi (D3); âm của đối tượng thành `audios`, tự gán theo thứ tự, nghe bằng nút loa có thanh thời gian và nghe lại (D4); **nâng `formatVersion` 2 → 3** kèm hàm chuyển `v2to3`, cập nhật schema, `course-mau.json`, `course-thu-nghiem.json`; sửa `SPEC.md`, `WIREFRAME.md`, `KIEM-THU-TAY.md` theo cả 4 đợt. Sửa `runtime.test.ts`, `core.test.ts`, `e2e/m5-player.spec.ts`, `m5-bu.spec.ts`; kiểm mới `e2e/cai-thien-4.spec.ts`. Test: chưa chạy. Typecheck, lint, build sạch.
- 12/11/2026: chạy test toàn bộ theo lệnh (bản 0.6.6). Lần đầu: đơn vị 200/200, trình duyệt 207/213 (6 đỏ). Sửa 3 chỗ mã app (Esc đóng `Menu` / `BlockPicker` bằng ref, thanh thời gian chỉ hiện khi `:focus-visible`, nút Theme rộng cố định) và 3 chỗ tệp kiểm; chạy lại: đơn vị 200/200, trình duyệt 213/213, typecheck và lint sạch. Số phiên bản giữ 0.6.6.
- 12/11/2026: **bản 0.6.7**: sau khi tự duyệt app bằng mắt (ảnh chụp), gọn bố cục: thanh Thao tác nhanh nhập vào hàng 2 của thanh công cụ cùng nhóm căn / thứ tự (còn 2 dòng thay vì 3), thông báo (toast) nâng lên trên thanh Trash. Chạy lại toàn bộ: đơn vị 200/200, trình duyệt 213/213, typecheck và lint sạch.
- 12/11/2026: **bản 0.6.8**: course thử nghiệm nạp sẵn trong app (`src/app/demo.ts`, nút "Thêm course thử nghiệm" ở màn danh sách); thêm 2 slide minh họa tính năng mới (mẫu Block theo hàng / lưới, âm `audios`, Hotspot, lớp phủ Nền). Kiểm mới: `e2e/demo.spec.ts` (4 ca), `src/app/demo.test.ts`. Chạy lại toàn bộ: đơn vị 201/201, trình duyệt 217/217, typecheck và lint sạch.
- 12/11/2026: đóng phiên: commit, đẩy nhánh phiên, gộp `main` (bản 0.6.8, mọi kiểm xanh: đơn vị 201/201, trình duyệt 217/217).
- 13/11/2026: thảo luận quick menu (chưa code, số phiên bản giữ 0.6.8): người dùng định nghĩa lại quick menu là menu nổi theo ngữ cảnh; rà soát đối tượng và nhóm, lập `docs/QUICK-MENU.md` (11 ngữ cảnh, ảnh minh họa tạm), đối chiếu Figma / Canva / Elementor; người dùng chốt hiện khi chọn, bỏ thanh cố định, bỏ nút Nhân đôi / Khóa / Xóa khỏi menu nổi. Còn chờ: chuột phải (và "Dán kiểu"), danh sách nút từng loại. Commit cục bộ `85fcaaf`, `a2a595c`, `5a1b21e`, `229aec2`, chưa đẩy.
- 13/11/2026: đóng phiên: commit, đẩy nhánh phiên, gộp `main` (chỉ tài liệu: nhật ký, `docs/QUICK-MENU.md`; bản vẫn 0.6.8, chưa chạy test vì không đổi mã).
- 13/11/2026: chuyển `KIEM-THU-TAY.md` thành Claude Doc để người dùng ghi; người dùng kiểm tay lần 2 (bản 0.6.8); tôi phân loại kết quả (5 lỗi, 4 mục khó tìm, 1 vấn đề theme, các đề xuất) vào "Kết quả kiểm tay lần 2". Đã tái hiện tải ảnh card / quiz trên trình duyệt thật (chạy được). Chưa sửa mã.
- 13/11/2026: ghi trả lời của người dùng: 7 mục Quiz Card không đạt (lỗi chung, chủ yếu muốn chế độ bài kiểm tra); "đơ" khi tải ảnh là do ô chỉ nhận emoji; đề xuất danh sách theo theme / không theo theme (theo cách Canva) và 2 đề nghị sửa đặc tả. Chưa sửa mã.
- 13/11/2026: chạy thử trình duyệt thật theo ghi chú của người dùng, xác nhận nguyên nhân K1–K5, C2, C4 (ghi trong "Kết quả kiểm tay lần 2"). Chưa sửa mã.
- 13/11/2026: chuẩn bị đợt sửa 1: kiểm `tsc -b` và `eslint .` sạch ở 0.6.8, ghi kế hoạch từng tệp (mục "Kế hoạch code đợt sửa 1"). Chưa viết mã.
- 13/11/2026: **bản 0.6.9**: code cả ba đợt sửa sau kiểm tay lần 2 theo một lệnh "code" (A1–A6, B, C1–C7, D; nhóm E không làm); viết `e2e/sua-1.spec.ts` và sửa các tệp kiểm bị đổi hành vi. Test: chưa chạy. Typecheck, lint, prettier, build sạch.
- 13/11/2026: đóng phiên: cập nhật bàn giao, đẩy nhánh phiên và gộp `main` (bản 0.6.9, test: chưa chạy).
- 13/11/2026: chạy test bản 0.6.9 (không đổi số bản): đơn vị 208/208, trình duyệt 231/231 sau khi sửa 6 ca đỏ (5 kiểm cũ theo hành vi mới, 1 lỗi `addDemo` với Thùng rác). Chờ người dùng kiểm tay.
- 13/11/2026: người dùng duyệt hướng quick menu (G1–G13, chuột phải cùng menu `⋯`, giữ Dán kiểu); chưa sửa `SPEC.md`, chưa code.
- 13/11/2026: người dùng cho phép sửa đặc tả; áp quick menu vào `SPEC.md` (§8.4 bỏ thanh thao tác nhanh, thêm §8.4.1, §8.5 breadcrumb cấp phần, §8.6 phím, §9.2 quy tắc 12), `WIREFRAME.md`, `KIEM-THU-TAY.md` (mục "Kiểm quick menu"). Chưa code, số phiên bản giữ 0.6.9.
- 13/11/2026: code đợt quick menu (G1–G13, `SPEC.md` §8.4.1): `QuickMenu.tsx`, `quickItems.tsx`, `quickMenu.ts`, lệnh `pasteStyle` và các lệnh phụ; bỏ `QuickBar.tsx`; viết `e2e/quick-menu.spec.ts`, `quickMenu.test.ts`, sửa 3 tệp kiểm cũ. Build, lint qua; **chưa chạy test**. Bản 0.6.10.
- 13/11/2026: người dùng giao tự quyết các điểm còn chờ của quick menu theo cách của các app lớn; đã chốt 12 điểm ở "Tự quyết (0.6.10)" (5 giữ, 7 đổi ở lần code sau). Chưa code, bản giữ 0.6.10.
- 13/11/2026: code 7 điểm đổi của quick menu (định dạng chữ card, sửa chữ trên Hình, bấm đầu chọn cả card, ra khỏi Block lùi một cấp, thêm trigger mở Panel, nút Nền bảng màu, Nghe thử); viết `e2e/quick-menu-2.spec.ts`. Build, lint qua; **chưa chạy test**. Bản 0.6.11.
- 13/11/2026: chạy test 0.6.11 (gồm 0.6.10): lần đầu đỏ 8 ca trình duyệt, sửa 5 lỗi mã + 3 tệp kiểm; kết quả cuối đơn vị 220/220, trình duyệt 256/256. Đóng phiên: đã đẩy nhánh `claude/eloquent-lamport-3c1abf` và gộp vào `main` (gồm sửa lỗi sau test, đặc tả quick menu, kế hoạch kiểm tay mới).
- 13/11/2026: người dùng cho phép sửa đặc tả; áp các điểm đã chốt của quick menu vào `SPEC.md` (§8.4 Vào trong, §8.4.1 mục 3, 4, 6) và `CARD-QUIZ-CHI-TIET.md` §1 (định dạng chữ card, chọn cả card trước, Esc cấp phần).
- 13/11/2026: viết lại `docs/KIEM-THU-TAY.md` cho bản 0.6.11: bỏ các mục mốc 0–6 và 0.6.6 (đã qua lần kiểm tay thứ hai), giữ phần lỗi 0.6.9 (A), quick menu theo 7 nhóm (B), hồi quy ngắn (C).
- 13/11/2026: đóng phiên: bản 0.6.11 (đơn vị 220/220, trình duyệt 256/256); đã đẩy git và gộp `main`.
- 13/11/2026: **bản 0.6.12**: sửa lỗi app không chạy trên Windows do `QuickMenu.tsx` / `quickMenu.ts` trùng tên không phân biệt hoa thường; đổi tên logic thành `quickLogic.ts`, `focusQuickBar` thành `focusQuickMenu`; thêm `src/filenames.test.ts`; thêm quy ước tên tệp vào `CLAUDE.md`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 13/11/2026: đóng phiên: bản 0.6.12 (test: chưa chạy); đã đẩy nhánh phiên và gộp `main`.
- 13/11/2026: người dùng kiểm tay bản 0.6.12 trên trang Artifact; ghi 21 ý kiến vào mục "Kết quả kiểm tay lần 3" (chưa code, chưa chạy test).
- 13/11/2026: **bản 0.6.13**: đợt sửa sau kiểm tay lần 3 (9 ý kiến: 1, 2, 3, 5, 8, 18, 19, 20, 21), xem "Tự quyết (0.6.13)"; kiểm mới `e2e/kiem-tay-3.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 13/11/2026: chạy test bản 0.6.13: đơn vị 221/221, trình duyệt 265/265 (một ca kiểm mới sai chú thích, đã sửa tệp kiểm).
- 13/11/2026: **bản 0.6.14**: đợt hai sau kiểm tay lần 3 (7 ý kiến: 6, 7, 10, 11, 12, 13, 15), xem "Tự quyết (0.6.14)"; kiểm mới `e2e/kiem-tay-3b.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 13/11/2026: chạy test bản 0.6.14: đơn vị 226/226, trình duyệt 272/272 (sửa 2 ca đỏ lần đầu: tệp kiểm A3, vùng che ảnh chụp ô màu).
- 13/11/2026: đóng phiên: bản 0.6.14 (đơn vị 226/226, trình duyệt 272/272); đã đẩy nhánh phiên và gộp `main`.
- 14/11/2026: ghi đề nghị mốc riêng mục 14 (A, B, C1, C2; C3 tạm gác) vào "Đề nghị sửa đặc tả"; chưa code.
- 14/11/2026: người dùng cho phép sửa đặc tả; `SPEC.md` lên bản 1.2 (đổi hành vi 0.6.9, 0.6.13, 0.6.14; mục 14 ghi đề xuất chưa làm), cập nhật `CARD-QUIZ-CHI-TIET.md`, `WIREFRAME.md`. Không đổi mã.
- 14/11/2026: **bản 0.6.15**: mục 14 "Tùy biến Khối Quiz" (C1 khung ảnh câu hỏi, A kiểu nội dung đáp án, B kéo thả chữ / ảnh, C2 bố trí bên trong Quiz đối tượng); `SPEC.md` §5.1 cập nhật; kiểm mới `e2e/kiem-tay-3c.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: chạy test bản 0.6.15: đơn vị 226/226, trình duyệt 277/277.
- 14/11/2026: đóng phiên: bản 0.6.15 (đơn vị 226/226, trình duyệt 277/277); đã đẩy nhánh phiên và gộp `main`. Người dùng nói "duyệt đặc tả" nhưng đề nghị cho (4), (16), (17) chưa soạn: để phiên sau.
- 14/11/2026: soạn đề nghị đặc tả cho (16) Icon mở Audio / Video, (17) Icon Note, (4) script Audio vào "Đề nghị sửa đặc tả"; chưa code, chưa sửa `SPEC.md`, không đổi số phiên bản (vẫn 0.6.15).
- 14/11/2026: người dùng chọn nhà cung cấp OpenAI cho tự sinh script; ghi vào `SPEC.md` §12.4 và nhật ký; chưa code.
- 14/11/2026: Bước 0: người dùng chốt (1 đồng ý, 2 cách A, 3 cách 2, 4 cho phép sửa đặc tả); `SPEC.md` lên bản 1.3 (Audio / Video / Icon Note, nền viền bóng, §10.4 khung nổi, §12.4 Script), `WIREFRAME.md`, schema `asset.script`; chưa code.
- 14/11/2026: tổng hợp và ghi kế hoạch thực hiện (16), (17), (4) thành bước 0–4 (0.6.16–0.6.19) vào "Đề nghị sửa đặc tả"; chờ người dùng duyệt; chưa code.
- 14/11/2026: ghi quy tắc chung "mọi khối Hình, Icon, Audio, Video tùy chỉnh được nền, viền, bóng; sau này quy chuẩn thành các set" vào đề nghị (16); chưa code.
- 14/11/2026: bổ sung lần 2 cho (16), (17), (4): icon Audio theo `LectureIcon`, nút Video không thumbnail, Note chèn được ảnh / video / audio, Script toàn màn hình có thanh phát trên và khối soạn dưới, Note / Script toàn màn hình nền đen; chưa code.
- 14/11/2026: thảo luận (16), (17), (4): đổi hướng (16) sang chỉnh đối tượng Audio / Video (cỡ XS–L, nền / viền / bóng, Video thành nút thumbnail + khung xem nhanh), Note popup 3:4 + toàn màn hình, khung script cùng kiểu khung Note; ghi vào "Đề nghị sửa đặc tả"; chưa code.
- 14/11/2026: **bản 0.6.16**: nhập khóa OpenAI (Menu course, mục Script) và nút Tạo script cho tệp âm (SPEC §12.4); kiểm mới `src/core/stt.test.ts`, `e2e/script-audio.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **bản 0.6.17**: nút Audio / Video (cỡ XS–L, nền / viền / bóng, icon loa ↔ Dừng), Video mở khung xem nhanh (nền tối, toàn màn hình, Esc lùi tầng); Icon / Audio / Video có Nền, Viền, Bóng; kiểm mới `e2e/nut-media.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **bản 0.6.18**: Icon Note (nhóm Nút): Panel › Note soạn kiểu blog (tiêu đề, đoạn, danh sách, Đậm / Nghiêng / Gạch chân, ảnh / video / audio), khi dạy mở khung 3:4 hoặc toàn màn hình; kiểm mới `src/lecture/doc.test.ts`, `e2e/icon-note.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **bản 0.6.19**: Script phần còn lại: nút Script cạnh Reset / Tạm dừng (nút loa và đối tượng Audio), khung Script 3:4 / toàn màn hình có thanh phát, tô dòng / từ theo lúc đọc, bấm dòng nhảy tới; Panel nhập / dán, sửa, định dạng, ngắt / gộp / xóa dòng; sửa lỗi mã hóa chữ script; kiểm mới `src/lecture/script.test.ts`, `e2e/script-khi-day.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **chạy test 0.6.16–0.6.19 + hồi quy: đơn vị 239/239, trình duyệt 295/295.** Lần đầu 2 kiểm đỏ do kiểm lỗi thời, không phải lỗi app: `kiem-tay-3` mục 6 (menu course nay có thêm nhóm "Cài đặt app" từ 0.6.16) và `script-khi-day` (Ctrl Z khi con trỏ còn ở vùng chữ thuộc về vùng chữ, phải Esc rời vùng trước). Đã sửa kiểm.
- 14/11/2026: **kiểm tay lần 4 (0.6.19)**: người dùng ghi 38 mục trên doc; mình kiểm lại bằng trình duyệt thật (xác nhận L1, L3, L4; L2 chưa tái hiện; CORS không kiểm được); người dùng chốt Q1 Giữ nguyên, Q2 gọi được, L4 không tô script tay, đưa Gen Âm (F14) vào mốc 6; **`SPEC.md` bản 1.4** (người dùng cho phép bổ sung đặc tả); ghi kế hoạch 5 đợt 0.6.20–0.6.24; chưa code, không đổi số phiên bản (vẫn 0.6.19).
- 14/11/2026: **L2 đã tái hiện** (bảng tạm hệ điều hành còn ảnh thì Ctrl V chèn Hình thay vì dán card đã cắt); thêm vào SPEC §8.6 và chuyển sang Đợt 1 (0.6.20). Người dùng đồng ý để mình tự quyết các chỗ "Tự quyết (kiểm tay lần 4)" (coi như đã duyệt). Chưa code.
- 14/11/2026: **bản 0.6.20** (Đợt 1 kiểm tay lần 4): thanh trên không tràn ở cửa sổ ≥ 1024 px, nút ⋯ rõ hơn (L1); Ctrl C / X ghi dấu vào bảng tạm để Ctrl V không bị ảnh cũ chen vào (L2); khung Script tô từng từ cả dòng có định dạng (L3), script tay chỉ hiển thị (L4), Phát / Dừng một nút, −A A +A, dòng khác mờ (F6–F8); Panel Script: Tạo ↔ Xóa script, card viền mờ, bỏ nút Gộp (F9, F13, F15); kiểm mới `e2e/kiem-tay-4.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **chạy test 0.6.20 + hồi quy: đơn vị 241/241, trình duyệt 301/301.** Lần đầu 1 kiểm đỏ (`m4-theme`, ảnh chụp UI) do quy tắc hover của nút ⋯ vừa thêm; đã bỏ quy tắc hover đó và chạy lại xanh. Lint, build qua. Không đổi số phiên bản.
- 14/11/2026: **bản 0.6.21** (Đợt 2 kiểm tay lần 4): màu nút loa tự động theo nền, viền trắng (F4); đang phát là Dừng nền đỏ cho nút loa và đối tượng Audio (F5, F16); ‹ Hình x / n › ở Panel kèm âm của hình (F10); Video cao bằng icon, mới 171 × 96 (F17); Icon không nền lấy màu nền cũ cho biểu tượng (F20); kiểm mới `e2e/kiem-tay-4b.spec.ts`. Build, lint qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **chạy test 0.6.21 + hồi quy: đơn vị 244/244, trình duyệt 306/306.** Lần đầu 1 kiểm đỏ do chính kiểm mới viết (nhãn "S" khớp cả "XS"); đã sửa kiểm, không đổi mã app, chạy lại xanh. Lint, build qua. Không đổi số phiên bản.
- 14/11/2026: **bản 0.6.22** (Đợt 3 kiểm tay lần 4): khoảng Quiz Card `space.md` (D1); Bố cục đáp án Mẫu / Dọc / Ngang + Số cột (D2); khung thả bao quanh ảnh đích (D3); Nội dung chung `quiz.shared` (F1); nút nghe trong card chạy như Audio theo khối, Dừng nền đỏ, thanh thời gian khi rê chuột (F2); ‹ Câu x / y › ở Panel và quick menu (F3); màu nhãn Auto `look.labelColor` (F11); bấm một lần vào phần card chọn card và Panel nhảy tới ô (F12); schema thêm khóa tùy chọn; kiểm mới `e2e/kiem-tay-4c.spec.ts`. Typecheck, lint, build qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **bản 0.6.23** (Đợt 4 kiểm tay lần 4): trình soạn Note liền mạch: một trang, thanh chung, Enter ngắt đoạn, Backspace nối đoạn, ảnh / video / audio chèn tại con trỏ (F18); bấm Icon Note khi dạy ra khung nhỏ cạnh nút có ảnh đầu hoặc chữ ngắn và nút phóng to (F19); kiểm mới `e2e/kiem-tay-4d.spec.ts`, sửa `e2e/icon-note.spec.ts`. Typecheck, lint, build qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **bản 0.6.24** (Đợt 5 kiểm tay lần 4): Gen Âm: Panel đối tượng Audio có "Tạo âm từ script" (chữ ≤ 4096 ký tự, chọn giọng, OpenAI `tts-1` mp3), tệp vào thư viện và gán cho Audio, chữ thành script nhập tay, một bước hoàn tác (F14); lõi mới `src/core/tts.ts`; kiểm mới `src/core/tts.test.ts`, `e2e/gen-am.spec.ts`. Typecheck, lint, build qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **chạy test 0.6.22 đến 0.6.24 + hồi quy: đơn vị 255/255, trình duyệt 320/320.** Lần đầu 3 kiểm đỏ do kiểm (xem "Kết quả chạy test (0.6.22–0.6.24)"), đã sửa kiểm, không đổi mã app, chạy lại xanh. Lint, build, prettier qua. Không đổi số phiên bản.
- 14/11/2026: **đóng phiên**: cập nhật khối bàn giao; đã gộp `main` các bản 0.6.20 đến 0.6.24 (kiểm tay lần 4, SPEC 1.4); test xanh (đơn vị 255/255, trình duyệt 320/320).
- 14/11/2026: tạo doc "Kiểm thử tay · bản 0.6.20–0.6.24"; người dùng tick đạt 38/38 mục, ghi 10 ý kiến; tổng hợp 12 việc, người dùng chốt.
- 14/11/2026: **bản 0.6.25** (kiểm thử tay 0.6.20–0.6.24, 12 việc): nút Menu course ba gạch; bảng điều khiển âm lật phía khi sát lề; ‹ Hình x/y › trên quick menu kèm bảng màu / tải ảnh; Script cho mọi âm của card, nút thu gọn script; ảnh chung có khung cắt và độ rộng; bấm phần card đưa khối của phần lên đầu Panel; màu chữ Note, khung nhỏ chữ nhỏ hơn, mục lục Note toàn màn hình; Gen Âm bố cục mới, một nút một âm, Script trình chiếu riêng; schema thêm `quiz.shared.crop`, `quiz.shared.imgPct`; kiểm mới `e2e/kiem-tay-5.spec.ts`. Typecheck, lint, build, prettier qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 14/11/2026: **chạy test 0.6.25 + hồi quy: đơn vị 255/255, trình duyệt 328/328.** Lần đầu 3 kiểm đỏ (1 lỗi app: độ rộng ảnh chung làm card tràn, đã sửa; 2 lỗi kiểm), chạy lại xanh. Lint, build, prettier qua. Không đổi số phiên bản.
- 14/11/2026: cập nhật doc "Kiểm thử tay" (mục H: 12 mục kiểm 0.6.25) để người dùng tự kiểm.
- 14/11/2026: **đóng phiên**: cập nhật khối bàn giao; gộp `main` bản 0.6.25; test xanh (đơn vị 255/255, trình duyệt 328/328).
- 14/11/2026: **đóng phiên (lần 2)**: thêm link doc kiểm tay vào khối bàn giao; cây làm việc sạch, nhánh và `main` đã có bản 0.6.25; không đổi số phiên bản.
- 14/11/2026: **bản 0.6.26** (4 việc từ kiểm tay 0.6.25: H7 cuộn cả khối Quiz Card, H6 kéo chiều cao ảnh, khung rỗng không hiện, Gen Âm cho mọi nút âm). Test: đỏ 2 (xem nhật ký).
- 14/11/2026: **chạy test 0.6.26**: đơn vị 255/255; trình duyệt 334/336. Đỏ: H6 (ảnh bị ẩn khi kéo quá cao, lỗi app) và D4 Ảnh chung (kiểm bấm nhầm Đặt lại, lỗi kiểm). Chưa gộp `main`.
- 14/11/2026: **bản 0.6.27** (sửa 2 ca đỏ của 0.6.26: kéo chiều cao ảnh không làm ảnh biến mất; kiểm D4). **Chạy test xanh: đơn vị 255/255, trình duyệt 337/337.** Đẩy nhánh và gộp `main`; **đóng phiên**.
- 15/11/2026: **phiên thiết kế mốc 7 (chỉ tài liệu, không đổi mã, giữ `0.6.27`)**: chốt kiến trúc H cho Layer Bài học và Task; kiểm tương thích với app thật (7,9 / 10 khi chưa sửa mã); viết `DE-XUAT-LAYER-TASK-H.md`, `DE-XUAT-KE-HOACH-MOC-7.md`; cập nhật `SPEC.md` lên 1.5, `WIREFRAME.md`, `KE-HOACH-DUNG.md`. Test: không chạy (không có mã mới).
- 15/11/2026: **bản 0.7.1** (mốc 7 · đợt 7.1 nền dữ liệu: sổ đăng ký kiểu layer, schema và kiểu dữ liệu bản 4, hàm chuyển 3 → 4, bất biến §6.4, nhân đôi / xóa / dời cây layer, course mẫu bản 4, `lesson.test.ts`). `formatVersion` 3 → 4. Test: chưa chạy (typecheck, lint, prettier, build qua).
- 15/11/2026: **chạy test 0.7.1**: đơn vị 302/302; trình duyệt 336/337. Đỏ 1 ca: `m5-player` "Xem trước bắt đầu ở slide đang mở…" (kiểm còn đếm 2 slide của course mẫu, nay có 3; lỗi của kiểm). Chưa sửa (đang trong lệnh "chạy test").
- 15/11/2026: **bản 0.7.2** (chỉ sửa kiểm đỏ của 0.7.1: `m5-player` Xem trước đếm 3 slide của course mẫu bản 4; không đổi app). Test: chưa chạy. Đã đẩy nhánh phiên; chưa gộp `main` vì còn kiểm đỏ.
- 15/11/2026: **chạy test 0.7.2: xanh**, đơn vị 302/302, trình duyệt 337/337. Chưa đẩy commit này; chưa gộp `main`.
- 15/11/2026: **người dùng duyệt "đồng ý tất cả"** các Tự quyết và Đề nghị sửa đặc tả 0.7.1, Tự quyết 0.6.25–0.6.27. Đã áp Đề nghị 0.7.1 vào `SPEC.md` (§2.1, §6.2, §6.4, §6.12). Chưa áp Đề nghị 0.6.25 / 0.6.26 vào `SPEC.md`. Không đổi mã, không đổi số phiên bản (vẫn `0.7.2`). Test: không chạy.
- 15/11/2026: **bản 0.7.3** (mốc 7 · đợt 7.2 runtime: luật `slot`, `openTask`, `enterTask` / `leaveTask`, "Khi mở lại" của Task, đóng khung nổi khi đổi Task, lệnh Hiện đáp án / Làm lại; 8 ca vitest mới). Đã đẩy, gộp `main` (`5503553`).
- 15/11/2026: **chạy test 0.7.3**: đơn vị 310/310 (17 tệp), trình duyệt 337/337. Không đổi số phiên bản.
- 15/11/2026: **đóng phiên**: ghi duyệt một phần Tự quyết 0.7.3 (mục 1 có sửa, 2 và 5 duyệt), ghi kết quả chạy test 0.7.3, đính chính "Mở vẫn được" là mục 5. Đẩy nhánh và gộp `main`. Không đổi số phiên bản.
- 15/11/2026 (phiên 4): **0.7.4**, mốc 7 · đợt 7.3 trình soạn (cây lồng, khung bài học khi soạn, Panel bài học / Task, mẫu bố cục, mẫu Task, giữ ngữ cảnh, Alt + ↑ / ↓, "Mở Task"). Test: chưa chạy. Typecheck, lint, prettier, build sạch.
- 15/11/2026: **chạy test 0.7.4**: đơn vị 320/320 (18 tệp), trình duyệt 345/345. Duyệt cả 17 mục "Tự quyết (0.7.4)" theo đề xuất. Không đổi số phiên bản.
- 15/11/2026 (phiên 5): **0.7.5**, mốc 7 · đợt 7.4 trình dạy (khung bài học khi dạy, Focus, thanh Task, Task cắt theo khung, khung nổi trong khung bài học, layer phụ của Task là khung nổi, toàn màn hình, Esc từng tầng, Alt + ↑ / ↓, Lesson plan chỉ đọc, họa tiết nền). Test: chưa chạy. Typecheck, lint, prettier, build sạch.
- 15/11/2026: **chạy test 0.7.5**: đơn vị 324/324 (18 tệp); trình duyệt 353/356, **đỏ 3 ca của `m7-day`** (3b, 3c, 9), đều là lỗi của kiểm (xem khối bàn giao); hồi quy mốc 0–6 và `m7-soan` xanh. Chưa sửa (đang trong lệnh "chạy test"). Không đổi số phiên bản. `main` (`525ee65`) đã chứa bản này.
- 15/11/2026: **đóng phiên 5**: ghi bàn giao (việc kế tiếp: sửa 3 ca đỏ `m7-day` 3b, 3c, 9, chạy test lại, rồi đợt 7.5); Tự quyết và Đề nghị sửa đặc tả 0.7.5 chờ duyệt. Đẩy nhánh phiên và gộp `main`. Không đổi số phiên bản (`0.7.5`).
- 15/11/2026: **0.7.6**, sửa 3 ca đỏ của `e2e/m7-day.spec.ts` (3b bấm Script bằng `dispatchEvent`; 3c so `clip-path` theo dạng rút gọn; 9 bỏ `shell.focus.dim` ghi sẵn trong course mẫu). Chỉ sửa kiểm, không đổi hành vi app. Typecheck sạch; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 15/11/2026: **chạy test 0.7.6**: đơn vị 324/324; trình duyệt 356/356 (gồm `m7-day` 11/11 và hồi quy). Đợt 7.4 xanh.
- 15/11/2026: **đóng phiên 6**: ghi bàn giao (việc kế tiếp: đợt 7.5 Lesson plan / Take note), đẩy nhánh, gộp `main`.
- 15/11/2026: người dùng giao Claude tự quyết "Tự quyết (0.7.5)": chốt cả 14 mục theo đề xuất; ghi việc "viết file Kiểm thử tay mốc 7 sau khi xong mốc" vào bàn giao. Chỉ sửa tài liệu.
- 15/11/2026: người dùng cho phép sửa đặc tả; áp vào `SPEC.md` (bản 1.6) các đề nghị 0.6.25, 0.6.26 và 0.7.5 (§3, §4.3, §5.1, §6.11, §7.2, §8.1, §8.4, §10.2, §10.4, §12.2, §12.4). Chỉ sửa tài liệu.
- 15/11/2026: **đóng phiên 7**: bàn giao đã cập nhật (Tự quyết 0.7.5 chốt, đặc tả bản 1.6); việc kế tiếp: đợt 7.5, rồi 7.6, rồi viết file Kiểm thử tay mốc 7; đẩy nhánh, gộp `main`.
- 15/11/2026 (phiên 8): code mốc 7 · đợt 7.5 Lesson plan và Take note, bản `0.7.7` (kho Take note, trình soạn dùng chung, Panel, soạn khi dạy). Test: chưa chạy (chờ lệnh). Typecheck, lint, build sạch.
- 15/11/2026 (phiên 8): chạy test `0.7.7`: đơn vị 328/328, trình duyệt 363/363, xanh (gồm hồi quy mốc 1–7).
- 15/11/2026 (phiên 8): người dùng duyệt "Tự quyết (0.7.7)" (9 mục) và "Đề nghị sửa đặc tả (0.7.7)"; áp vào `SPEC.md` bản 1.7 (§6.8, §6.12, §11.1).
- 15/11/2026 (phiên 9): mốc 7 · đợt 7.6 hồi quy và nghiệm thu, bản `0.7.8`: rà soát theo §13 mục 6, 6b, 7 (không sửa mã app), thêm `e2e/m7-nghiem-thu.spec.ts` (5 ca), viết `docs/KIEM-THU-TAY-MOC-7.md`. Test: chưa chạy.
- 15/11/2026 (phiên 9): chạy test `0.7.8`: đơn vị 328/328; trình duyệt 368/368 sau sửa 1 ca kiểm mới (lỗi cú pháp trong tệp kiểm); `m2-editor` Ctrl C/V/D/X đỏ một lần rồi xanh (không ổn định).
- 15/11/2026 (phiên 9): đóng phiên: đẩy nhánh, gộp `main`.
- 16/11/2026 (phiên 10): rà soát Panel mốc ≤ 6 theo chuẩn Panel Task (đọc mã, chụp 14 trạng thái); người dùng cho phép sửa đặc tả: áp "Panel card theo cấp" vào `SPEC.md` bản 1.8 (§8.5.1), `CARD-QUIZ-CHI-TIET.md`, `WIREFRAME.md`. Chưa code, số phiên bản giữ `0.7.8`.
- 16/11/2026 (phiên 10): mốc 7 · đợt 7.7 Panel card theo cấp (§8.5.1), bản `0.7.9`: Card › Phần, Quiz Card › Câu › Đáp án, mỗi cấp một Panel; mục gập sẵn riêng của card; Esc và đường dẫn theo cấp; giữ Câu khi đổi Task; thêm `e2e/m7-card-cap.spec.ts` (11 ca), sửa một số ca cũ. Test: chưa chạy.
- 16/11/2026 (phiên 10): chạy test `0.7.9`: đơn vị 328/328; trình duyệt lượt đầu 362/379, sửa 1 lỗi mã (tải tệp ở Panel phần chưa tự bật phần) và 16 ca kiểm theo bố cục mới; sau sửa 379/379.
- 16/11/2026 (phiên 10): người dùng duyệt "Tự quyết (0.7.9)" (8 mục); đẩy nhánh phiên.
- 16/11/2026 (phiên 10): đóng phiên: đẩy nhánh, gộp `main`.
- 16/11/2026 (phiên song song, kiểm tay `0.7.8`): không đổi mã, giữ bản `0.7.8`. Chạy lại toàn bộ bộ kiểm: typecheck sạch, lint 0 lỗi (2 cảnh báo cũ), đơn vị 328/328, trình duyệt 368/368 (ca `m2-editor` Ctrl C/V/D/X xanh, chưa tái diễn); chụp ảnh danh sách course, trình soạn, Xem trước và khung bài học đều đúng, không lỗi console. Dựng tài liệu kiểm tay mốc 7 bản trực tuyến; người dùng kiểm tay xong, đạt toàn bộ mục. Sửa dòng "chưa chạy test" sót ở khối bàn giao. Chờ người dùng duyệt đóng mốc 7. Đóng phiên: đẩy nhánh, gộp `main`.
- 16/11/2026 (phiên 11): đánh giá mốc 7 trên Claude Docs (B2, B3); sửa `SPEC.md` lên bản 1.9; code đợt 7.8 (bố cục menu neo mép slide), 7.9 (trình soạn dùng chung), 7.10 (soạn tại chỗ) trong một lệnh. Phiên bản `0.7.10`. Test: chưa chạy.
- 16/11/2026 (phiên 11): chạy test `0.7.10`: đơn vị 343/343, trình duyệt 387/387 (lần đầu 386/387, sửa chồng nút công cụ bảng ở CSS). Đóng phiên: đẩy nhánh, gộp `main`.
- 16/11/2026 (phiên 12): chạy lại toàn bộ bộ kiểm `0.7.10` (đơn vị 343/343, trình duyệt 387/387, `m2-editor` đạt). Code `0.7.11` (chưa chạy test): Panel cấp Quiz Card gập sẵn thêm "Dạng và mẫu" và "Chấm" (nhóm mục riêng `quiz`, không lẫn Content Card; `Panel.tsx`); thêm kiểm độ dài cấp Quiz Card ≤ 2 màn ở `e2e/m7-card-cap.spec.ts`. Chưa đóng phiên.
- 16/11/2026 (phiên 12): đóng phiên. Ghi nhật ký (`0.7.11` chưa chạy test); đẩy nhánh `claude/mo-phien-j3ytmb` rồi gộp `main`.
- 16/11/2026 (phiên 13): người dùng duyệt tự quyết qua doc "Tự quyết cần duyệt": 0.7.10 mục 1 (mục 2–10 chưa tick); đợt 7.8–7.10 cả 5 mục; 0.7.8 cả 3 mục; 0.7.3 mục 1 (có sửa), 2, 3, 4, 5, 6, 7, 8, 9. Chỉ sửa tài liệu, không code, không đổi phiên bản.
- 16/11/2026 (phiên 12): chạy test `0.7.11`: đơn vị 343/343, trình duyệt 385/387 (hai test giả định mục Quiz Card đang mở). Code `0.7.12` (chưa chạy test): sửa hai test mở mục "Chấm" / "Dạng và mẫu" trước khi thao tác; không đổi mã ứng dụng.
- 16/11/2026 (phiên 12): chạy test `0.7.12`: đơn vị 343/343, trình duyệt 387/387, xanh. Đóng phiên: đẩy nhánh `claude/mo-phien-j3ytmb`, gộp `main`.
- 16/11/2026 (phiên 13): đóng phiên. Không đổi mã, giữ phiên bản `0.7.12`. Việc làm: (1) chuyển doc kiểm thử tay mốc 7 sang Claude Docs; người dùng kiểm xong 103/103, không có lỗi. (2) Doc "Tự quyết cần duyệt": ghi duyệt như dòng phiên 13 ở trên. (3) Đợt dùng thử theo đối tượng: dựng doc Claude Docs https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr (40 đối tượng, nhóm A đến J, mỗi đối tượng có Thao tác, Hạng mục, Quick menu, dòng Ý kiến); đồng bộ 4 lần đến rev 5386 vào `docs/Y-KIEN-DUNG-THU.md` (đã nhập nhóm 0, A, B, C; chưa nhập D đến J; chốt quick menu Đồng dạng / Đồng cỡ áp cho B3 và B4); thêm bước đọc bản chụp vào "Mở phiên" của `CLAUDE.md`. Chưa gom kế hoạch, chưa code. Đã đẩy nhánh `claude/gifted-edison-t1o6c8` và gộp `main`.
- 16/11/2026 (phiên 14): code `0.7.13` (chưa chạy test): đợt dùng thử Nhóm 0, A, B, C theo `docs/KE-HOACH-DUNG-THU.md` (cả 5 đợt, `formatVersion` 5, SPEC 1.10 §4.3). Build, typecheck, lint qua.
- 17/11/2026 (phiên 15): đồng bộ ý kiến dùng thử lần 5 (rev 5675, không có ý kiến mới có chữ; `01cf3b3`); đóng phiên, gộp `main`.
- 16/11/2026 (phiên 14): đóng phiên sau chạy test `0.7.13` (đẩy nhánh, gộp `main`).
- 16/11/2026 (phiên 14): chạy test `0.7.13`: đơn vị 364/364; trình duyệt 391/411 lần đầu, sửa nhãn nút ▲▼ (mã) và 8 test cũ theo giao diện mới; chạy lại 411/411 xanh. Bản giữ `0.7.13`.
- 16/11/2026 (phiên 16): code `0.7.14` (chưa chạy test): đợt D–L 1 theo `docs/KE-HOACH-DOT-D-L.md`: thanh bên kéo đối tượng vào / ra Block khác (`dropInTree`, ba vùng thả), Dán theo đích đang chọn (Block → vào cuối; đối tượng → ngay sau), tay nắm chia hai nửa thanh bên (nhớ tỉ lệ `sc.sidebar.split`), dấu đầu dòng của danh sách trong trình soạn. Kiểm mới `e2e/dot-dl-1.spec.ts` (7 ca). Build, typecheck, lint qua.
- 16/11/2026 (phiên 16): code `0.7.15` (chưa chạy test): đợt D–L 2: bố cục khung bài học (lề 30, cột 80, hở 30; khung mặc định 140, 30, 1640 × 1020; hai cột thẳng mép trên; menu Task trong khung cách 20; ✕ cùng mép trên; bỏ tên bài, nhãn bài, tên Task và mục Bài của Panel); Block gốc chừa dải menu Task 88 (`taskRootBox`); nút "Đặt khung về mặc định"; layer phụ tạo trong Task lấy khung bài học; khung nổi Video / Note / Script trong Task bằng khung bài học. Sửa 3 tệp kiểm cũ theo giao diện mới (`m7-day`, `m7-bo-cuc-soan`, `m7-soan`). Kiểm mới `e2e/dot-dl-2.spec.ts` (5 ca).
- 16/11/2026 (phiên 16): code `0.7.16` (chưa chạy test): đợt D–L 3: trình soạn Lesson plan / Take note / Note: thanh một hàng toàn icon, không còn menu "+" (Kiểu chữ chỉ còn Đoạn, Tiêu đề 1–3; Ảnh / Audio / Video mở bảng nhỏ có Tải lên và ô dán link; Liên kết; Bảng; Bullet có chọn • / 1. và nhớ lần gần nhất; Checklist; khối gập "Dropdown" `<details>`; chip ngày `<time>`; Đường kẻ giữ lại, xem Tự quyết); thang cỡ H3 = 1,1 S, H2 = 1,25 S; ảnh chỉnh chiều cao (`data-h`, % bề rộng trang), nháy đúp để căn (`data-crop`), nút "Vừa ảnh"; ảnh cũ `data-w` đọc như trước. Sửa kiểm cũ (`icon-note`, `m7-bo-cuc-soan`). Kiểm mới: `doc.test.ts`, `rich.test.ts` (thêm ca), `e2e/dot-dl-3.spec.ts` (7 ca).
- 16/11/2026 (phiên 16): code `0.7.17` (chưa chạy test): đợt D–L 4: quick menu của Task (Bố cục, Đổi bên, Nhân đôi, Ẩn khỏi menu, Lưu vào Mẫu của tôi; ⋯ có Áp mẫu, Xóa), neo vào khung bài học khi chưa chọn đối tượng; bảng chọn mẫu Task dạng lưới ảnh thu nhỏ (`TaskTemplateGrid`, dùng cho "+ Task", "+ Task từ mẫu", "Áp mẫu"); nút Panel đổi tên "Lưu vào Mẫu của tôi…"; âm phản hồi đúng / sai: thư viện âm có sẵn `src/lecture/sfx.ts` (5 âm chúc mừng, 3 âm sai, tạo bằng máy), token theme `quiz.soundCorrect` / `quiz.soundWrong`, Panel Quiz Card có hai ô chọn (Theo theme / âm có sẵn / tệp tải lên / Tắt) và nút nghe thử. **Đổi cấu trúc dữ liệu: `formatVersion` 5 → 6** (`feedback.sound` → `feedback.soundCorrect`, `feedback.soundWrong`; hàm chuyển `v5to6`; schema và hai course mẫu đã nâng). Kiểm mới: `sfx.test.ts`, `e2e/dot-dl-4.spec.ts` (6 ca); sửa số bản trong kiểm cũ.
- 16/11/2026 (phiên 16): code `0.7.18` (chưa chạy test): đợt D–L 5: đổi theme khi course có chỉnh riêng thì hỏi "Giữ chỉnh riêng" (mặc định) / "Đưa tất cả về theme" / "Thôi", một bước hoàn tác (`changeTheme`); không có chỉnh riêng thì đổi thẳng. Nút loa một kiểu cho mọi đối tượng (`speakerColors` không còn theo nền từng đối tượng: nền `accent`, đổi sang `ink` / `card` chỉ khi không tách được khỏi `paper`; thêm bóng theo `ink`). Tài liệu `docs/THEME-TOKEN-MAP.md` (thành phần → token). Kiểm quét mã màu viết cứng `src/lecture/tokensScan.test.ts` (hiện 0 chỗ). Kiểm mới `e2e/dot-dl-5.spec.ts` (4 ca); sửa ca nút loa trong `theme.test.ts`. Chưa rà thêm dấu ↺ từng ô ở Panel (các ô đang có `OverrideMark` giữ nguyên).
- 16/11/2026 (phiên 16): code `0.7.19` (chưa chạy test): đợt D–L 6: luật tự cân chỉnh (lệnh "Đồng bộ cỡ chữ trong Block" và cảnh báo ở Panel Block; bóng theo cạnh ngắn; viền / bóng suy từ màu nền chỉnh riêng; 5 bậc màu chủ đạo trong bảng màu; `src/core/autoColor.ts`), mở liên kết trong app cho Lesson plan khi xem (`LinkView.tsx`, `data-open`, ô "Cách mở" ở thanh nổi). Tài liệu `docs/LUAT-THIET-KE.md`. Kiểm mới `autoColor.test.ts`, `e2e/dot-dl-6.spec.ts` (4 ca). Ghi đè khối bàn giao; thêm "Tự quyết (đợt D–L)" (14 mục) và "Đề nghị sửa đặc tả (đợt D–L)".
- 16/11/2026 (phiên 16): `0.7.20` sửa các ca đỏ sau lần "chạy test" đầu của `0.7.14–0.7.19`. **Lỗi mã thật (3):** khối gập mất nội dung khi bấm từ tiêu đề sang nội dung (khóa React đổi làm dựng lại ô, `DocEditor.tsx`); F6 không vào được quick menu khi mới chọn Task (`shortcuts.ts`); nút ✕ của khung nổi layer phụ bị menu Task che (`LessonView.tsx`, dời xuống dưới vùng chừa 88). **Mã tinh chỉnh (1):** bậc màu 4–5 của `tonesOf` rơi vùng chữ nào cũng dưới 4,5 : 1 (đổi `TONE_L` 0,6 / 0,44 → 0,55 / 0,42). **Bài kiểm lỗi thời (còn lại):** Ctrl V chờ 30 ms, hộp thoại là `alertdialog`, mục Chấm gập sẵn, đổi theme nay có hộp hỏi (thêm `themeKeep`), tọa độ Block gốc Task (y 238, h 692), nút loa một kiểu cho mọi nền, `formatVersion` 6. Kết quả: đơn vị 390/390, trình duyệt 444/444, lint 0 lỗi.
- 17/11/2026: thêm `docs/HUONG-DAN-DONG-BO-Y-KIEN.md` (hướng dẫn đồng bộ ý kiến cho phiên sau, tài khoản khác). Không đổi mã, không đổi phiên bản.
- 17/11/2026 (phiên 17): `0.7.21` code cả 5 đợt của `docs/GIAI-PHAP-DONG-BO-10.md` (ô nhập, Hình / Text có kiểu riêng từng khối, màu nút loa theo khối, nút trắng mặc định, màu card theo nền, Bộ màu, panel Quiz Card, lề khung bài học, trình soạn, mở liên kết). **`formatVersion` 6 → 7** (`imageFromV6`, `rootsFromV6`). Build, typecheck, lint qua. Chưa chạy test.
- 17/11/2026 (phiên 17): chốt 6 việc làm chưa trọn của `0.7.21` (Tự quyết 11–16), chờ lệnh "code" (`0.7.22`). Đã đẩy nhánh `claude/gracious-volta-d7xfg1` (người dùng giao tự quyết); chưa gộp `main`.
- 17/11/2026 (phiên 17): `0.7.22` code việc chốt 11–15 (viền / bo ô đáp án theo cạnh ngắn, quét tên màu trong CSS, thanh hover nút nghe trong card, nguồn màu Quiz Card "Không nền", khung nổi Video không nền riêng). Build, typecheck, lint qua. Chưa chạy test.
- 17/11/2026 (phiên 17): chạy test `0.7.22`: đơn vị 406/406, trình duyệt 444/444. Sửa 5 lỗi thật và các kiểm lỗi thời (xem khối Bàn giao). Đồng bộ ý kiến: không có rev mới. Đóng phiên: đẩy nhánh `claude/gracious-volta-d7xfg1`, đẩy `origin/main` bằng fast-forward.
- 17/11/2026 (phiên 18): người dùng duyệt Tự quyết 1–16 của `0.7.21` / `0.7.22` và cho phép sửa đặc tả. Áp hai đề nghị (0.7.21 và D–L) vào `SPEC.md` bản 1.11. Ghi hai lỗi kiểm tay còn mở (hover loa bị che; khung Video chưa lấp đầy khung bài học), chờ lệnh "code". Không code, không đổi phiên bản (vẫn `0.7.22`), đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 17/11/2026 (phiên 18, tiếp): người dùng bỏ vấn đề khung Video khỏi danh sách mở ("có thể tôi sai"); đã xóa khỏi khối Bàn giao. Không đổi mã, không đổi phiên bản.
- 17/11/2026 (phiên 18, tiếp): đọc lại hai doc ý kiến (không đổi rev), lập doc "Checklist việc còn lại sau 0.7.22" (chỉ việc chưa xong). Ghi hover loa vào checklist để gộp vào đợt code kế tiếp. Không đổi mã, không đổi phiên bản.
- 17/11/2026 (phiên 18, tiếp): người dùng tick và viết đề xuất trong doc checklist (rev 2174). Đọc cả 8 ảnh kèm theo; ghi 12 mục vào "Vấn đề chờ lệnh code" (hover loa, ‹ ›, Panel Khối Hình, Panel Quiz Card, Quick menu Hình / Text, Bộ màu, màu chữ Quiz Card, ảnh đáp án, trình soạn, liên kết). Người dùng xác nhận: bỏ câu cụt, vùng soạn liền mạch, Nút giữ viền tự động. Chưa code, không đổi phiên bản.
- 17/11/2026 (phiên 18, tiếp): người dùng ra lệnh "code hết". `0.7.23`: làm 11 việc của checklist rev 2174 (xem "Đợt 0.7.23"), riêng vùng soạn liền mạch chưa làm. Build, typecheck, lint qua. Chưa chạy test (đã chỉnh các kiểm bị ảnh hưởng, chưa chạy).
- 17/11/2026 (phiên 18, tiếp): người dùng ra lệnh "code vùng soạn liền mạch và liên kết bậc 1". `0.7.24`: xem "Đợt 0.7.24". Build, typecheck, lint qua. Chưa chạy test; viết thêm kiểm đơn vị (`doc.test.ts`, `dongBo10.test.ts`) và một kiểm trình duyệt (`dot-dl-3` mục 8), chưa chạy.
- 17/11/2026 (phiên 18, tiếp): người dùng ra lệnh "đồng bộ": đồng bộ lần 11 (doc checklist `Fj36…` rev 2174, doc gốc rev 5675 không đổi) vào `docs/Y-KIEN-DUNG-THU.md`. Chỉ tài liệu, không đổi mã, giữ `0.7.24`.
- 17/11/2026 (phiên 18): đóng phiên. Chạy test `0.7.24`: đơn vị 415/415, trình duyệt 445/445 (lần đầu đỏ 18, sửa 3 lỗi thật và chỉnh kiểm). Đồng bộ lần 11 ý kiến. Đẩy nhánh `claude/wizardly-einstein-isu9h3` và `origin/main`.
- 17/11/2026 (phiên 19): người dùng ra lệnh "code lần lượt tất cả các lần". `0.7.25` (lần 1): nền Quiz Freedom (`formatVersion` 8), Chọn một / Chọn nhiều đủ soạn và dạy, Task không bắt dính, Shift khóa phương. Build, typecheck, lint qua. Chưa chạy test.
- 17/11/2026 (phiên 19, tiếp): `0.7.26` (lần 2): ô trống trong Text (nút "[ ]" trên thanh định dạng chữ) và kiểu Điền. Build, typecheck, lint qua. Chưa chạy test.
- 17/11/2026 (phiên 19, tiếp): `0.7.27` (lần 3): Ghép cặp, Sắp xếp, Phân loại (kéo vật vào vùng khi dạy). Build, typecheck, lint qua. Chưa chạy test.
- 17/11/2026 (phiên 19, tiếp): chạy test `0.7.27`: đơn vị 437/437, trình duyệt 458/459 (đỏ: `icon-note.spec.ts:43`, chập chờn có từ `0.7.24`). Sửa lỗi đo đáp án Freedom và các kiểm cũ chờ số bản 7. Không đổi số phiên bản.
- 17/11/2026 (phiên 19: đóng phiên): đẩy nhánh `claude/inspiring-bardeen-i7kae4` và gộp vào `origin/main` (fast-forward). Gồm thiết kế Quiz Freedom (`bee5e93`, `1ca8a73`) và ba lần code `0.7.25`–`0.7.27`, kèm chạy test (đơn vị 437/437; trình duyệt 458/459, đỏ `icon-note.spec.ts:43` chập chờn có từ `0.7.24`).
- 18/11/2026 (phiên 20): mở phiên; rà FreeQuiz; checklist kiểm tay (doc Claude Docs); người dùng kiểm tay và chốt đề nghị sửa đặc tả FreeQuiz. Lệnh "làm hết các việc": `0.7.28`: đổi tên FreeQuiz (`formatVersion` 9, hàm chuyển 8 → 9), Panel Cấu hình / Câu hỏi, nút Làm lại, Ẩn đáp án, ô Điền giãn, Quick Menu `‹ Câu x/y › Panel`, Content Card làm đáp án, bắt dính trong Task. Lỗi nút Audio trong Task chưa tái hiện được. Build, typecheck, lint qua. Chưa chạy test.
- 18/11/2026 (phiên 20): chạy test `0.7.28`: đơn vị 439/439, trình duyệt 463/464 (đỏ: `icon-note.spec.ts:43`, chập chờn có từ `0.7.24`). Sửa 6 kiểm cứng số bản 8 và 1 kiểm FreeQuiz (dựng card). Không đổi số phiên bản.
- 18/11/2026 (phiên 20: đóng phiên): đẩy nhánh `claude/eager-wozniak-brs0pt` và gộp vào `origin/main`. Gồm đề nghị sửa đặc tả FreeQuiz, `0.7.28` và lần chạy test (đơn vị 439/439; trình duyệt 463/464, đỏ `icon-note.spec.ts:43`). Việc dở: lỗi nút Audio trong Task (cần Task / slide cụ thể), duyệt Tự quyết 0.7.28 và đề nghị sửa đặc tả FreeQuiz.
- 18/11/2026 (phiên 20, sau đóng phiên): người dùng gửi ảnh lỗi nút Audio bị che trong Task Tự do. `0.7.29`: sửa CSS nâng Audio đang phát và Block chứa nó lên trên; kiểm mới `e2e/audio-tren.spec.ts` (đỏ trước, xanh sau). Chưa chạy bộ test đầy đủ.
- 18/11/2026 (phiên 20): chạy test `0.7.29`: đơn vị 439/439, trình duyệt 464/465 (đỏ: `icon-note.spec.ts:43`, chập chờn có từ `0.7.24`). Không đổi số phiên bản.
- 18/11/2026 (phiên 20: đóng phiên lần 2): đẩy nhánh và gộp `origin/main` gồm `0.7.29` (sửa Audio bị che) và kết quả test (đơn vị 439/439; trình duyệt 464/465, đỏ `icon-note.spec.ts:43`). Việc dở: xem khối Bàn giao.
- 18/11/2026 (phiên 21): thảo luận lộ trình hệ thống; viết `docs/DE-XUAT-LO-TRINH-HE-THONG.md` (mốc 8–17, chờ duyệt). Chưa code, không đổi số phiên bản.
- 18/11/2026 (phiên 21): sửa đề xuất lộ trình theo chủ sản phẩm: bỏ bài tập về nhà / giao bài (ngoài phạm vi); mốc 13 thành "Báo cáo buổi dạy", ghi lớp học sang mốc 14.
- 18/11/2026 (phiên 21): bổ sung đề xuất lộ trình: luật "một chạm" trong giờ học; mốc 12 tách 12a (thanh công cụ giảng bài, Trình chiếu; làm được trước máy chủ) và 12b (Quản lớp, lớp học trực tiếp, 6 tính năng một chạm); tài nguyên hai loại; bảng điểm linh hoạt; 2 tự quyết (nét vẽ, tài nguyên tự thêm).
- 18/11/2026 (phiên 21): game đưa vào thanh công cụ giảng bài (game chủ sản phẩm tự thiết kế, đi kèm app); mốc 16 thành "Game trong thanh công cụ giảng bài" với khung game cắm vào thanh công cụ.
- 18/11/2026 (phiên 21): chủ sản phẩm chốt game đồng bộ nội dung theo cách 1 (mỗi game có nội dung riêng cho từng bài). Mốc 16 thành "Mục game": mục riêng ngoài bài giảng; game gắn theo set của bài; giáo viên tìm thêm game (có nội dung cho bài hoặc không cần nội dung bài); tự quyết nạp nội dung bằng bảng / Excel.
- 18/11/2026 (phiên 21): thêm vào đề xuất lộ trình: bài giảng HTML do chủ sản phẩm soạn bằng Articulate Storyline: tải gói lên, phục vụ cùng tên miền, chiếu trong khung với thanh công cụ đè lên, app đóng vai LMS (SCORM / xAPI) để thu dữ liệu không cần sửa bài; "Theo giáo viên" cần trigger JavaScript, để sau.
- 18/11/2026 (phiên 21): chủ sản phẩm đồng ý các giới hạn của bài Storyline (chỉ Tự làm / Khóa màn, "Theo giáo viên" để sau, tải trước gói, link cấm nhúng mở cửa sổ riêng).
- 18/11/2026 (phiên 21): chủ sản phẩm thu gọn bài Storyline: chỉ trình chiếu (tải zip, giải nén, mở tệp trình chiếu). Bỏ khỏi đề xuất: đóng vai LMS, SCORM / xAPI, chạy trên máy học sinh, tải trước.
- 18/11/2026 (phiên 21: đóng phiên): đẩy nhánh và gộp `origin/main` gồm lộ trình hệ thống (`docs/DE-XUAT-LO-TRINH-HE-THONG.md`, chờ duyệt) và nhật ký. Chưa code, chưa sửa `SPEC.md`, không đổi số phiên bản (`0.7.29`). Test: chưa chạy (chỉ tài liệu).
- 18/11/2026 (phiên 22): **bản 0.7.30**: sửa kiểm chập chờn `icon-note.spec.ts:43` và `dung-thu-1.spec.ts` B1-05 (đọc ngay sau thao tác nên đua với lần ghi; đổi sang `expect.poll`). Hover loa (D2 / A5) đã code từ `0.7.23` / `0.7.29`, còn chờ người dùng kiểm tay; ảnh mẫu B2 chờ người dùng trả lời. Typecheck, lint, prettier qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 18/11/2026 (phiên 22): **bản 0.7.31**: sửa lỗi thật của trình soạn: ô "Kiểu khối" đổi nhầm khối khi vừa bấm sang khối khác (nay đọc thẳng vùng chọn). Chạy test: đơn vị 439/439, trình duyệt 465/465.
- 18/11/2026 (phiên 22): **chỉ tài liệu, không đổi mã (giữ `0.7.31`)**: người dùng duyệt lộ trình mốc 8–17 và các "Tự quyết" kèm theo; `SPEC.md` lên bản 2.0, `KE-HOACH-DUNG.md` thay mốc 8, 9 cũ bằng mốc 8–17; thu ý kiến dùng thử (1 lỗi, 6 việc) và tái hiện lỗi khung nhảy; chưa code.
- 18/11/2026 (phiên 22): **chỉ tài liệu (giữ `0.7.31`)**: người dùng ra lệnh "sửa đặc tả"; `SPEC.md` lên bản 2.1 (§5.3 FreeQuiz, §3 chế độ Block của Hình, §5.2 / §8.3 đổi tên menu, §6.5 bố cục mọi cấp Block, §8.4.1 trigger nhanh của Hình, §8.5 ký hiệu tắt Text, §13 mục 17). Chưa code, đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 18/11/2026 (phiên 22): **bản 0.7.32** (lệnh "code đi"): sửa lỗi khung nhảy khi chọn đối tượng thò ra ngoài; đổi tên menu "Note", "Vùng bấm"; FreeQuiz: Quick menu `Câu x/y ▾` + hàng ô tích; ký hiệu tắt `[1]` `[T1]` `(a)` trong Text; popover trigger nhanh của Hình; bố cục mẫu cho Block con trong Task; chế độ Block của Hình. Typecheck, lint, prettier qua; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 18/11/2026: duyệt đóng mốc 7 (chi tiết mục "Duyệt đóng mốc 7" đầu tệp); các mục chờ của mốc 7 đã duyệt, chưa áp SPEC 0.7.23 / 0.7.24; chưa code, không đổi phiên bản.
- 18/11/2026: viết đề xuất kế hoạch mốc 8 (`docs/DE-XUAT-KE-HOACH-MOC-8.md`: phần A tài liệu, phần B 5 đợt `0.8.1`–`0.8.5`, câu hỏi Q1–Q4); chờ duyệt. Chỉ tài liệu, phiên bản 0.7.34 không đổi.
- 18/11/2026: chạy test ở 0.7.34 (lệnh "chạy test"): đơn vị 449/449, trình duyệt 473/473, typecheck sạch. Không đổi mã.
- 18/11/2026: kế hoạch mốc 8 bản 2: áp Q1 (D1 + R2 cho nhật ký thô; người dùng ước 12 GB/năm, giao tự cân nhắc), Q2 (mã lớp + PIN 4 số), Q3, Q4 (đồng ý); thêm 4 mục tiêu con M1–M4, 8 chỗ hở H1–H8, thước đo đạt / không đạt từng đợt. Chờ duyệt. Chỉ tài liệu.
- 18/11/2026: duyệt kế hoạch mốc 8 bản 2. Viết phần A: `docs/KIEN-TRUC.md` (D1 hệ thống + mỗi trường một D1, R2, LiveRoom, CourseLock; phân quyền; hạn lưu; chi phí nháp khoảng $5–6/trường/tháng; Tự quyết K1–K8) và `docs/SU-KIEN-HOC-TAP.md` (14 hành động, có `session.start/end`; ví dụ JSON). Giá Cloudflare tra 18/11/2026. Chờ duyệt. Chỉ tài liệu.
- 18/11/2026: duyệt phần A mốc 8 (`KIEN-TRUC.md`, `SU-KIEN-HOC-TAP.md`, Tự quyết K1–K8). Mốc 8 chờ lệnh "code" đợt 1 (`0.8.1`). Chỉ tài liệu.
- 18/11/2026: code `0.8.1` (lớp sự kiện cục bộ) và `0.8.2` (player phát sự kiện); test xanh đơn vị 471/471, trình duyệt 481/481; 12 Tự quyết đã duyệt.
- 18/11/2026: code `0.8.3` (gói thay đổi bài giảng); test xanh đơn vị 483/483, trình duyệt 481/481; 6 Tự quyết đã duyệt.
- 18/11/2026: code `0.8.4` (bản chạy thử máy chủ: `server/` Worker + `LiveRoom` + D1 + R2 giả lập, `LiveSink`, màn thử `#/thu/gv`, `#/thu/hs`). Test xanh: đơn vị 495/495, máy chủ 12/12, trình duyệt 484/484; 10 Tự quyết đã duyệt.
- 18/11/2026: code `0.8.5` (`LiveSession` ghi `net.connect` / `net.disconnect`, phòng ghi thay khi máy không báo, gửi lại hàng đợi trước `hello`, kiểm mạng `server/test/mang.test.ts`, kiểm tải `npm run test:load`). Test xanh: đơn vị 500/500, máy chủ 15/15, tải 3 lần xanh, trình duyệt 484/484; 5 Tự quyết đã duyệt; `KIEN-TRUC.md` mục 10 có số đo.
- 18/11/2026: đóng phiên 24 (mốc 8 đợt 1–5, `0.8.1`–`0.8.5`, test xanh); đẩy nhánh `claude/ecstatic-maxwell-hhfsbb`, gộp `main`. Chờ người dùng duyệt đóng mốc 8.
- 18/11/2026: người dùng duyệt đóng mốc 8; ghi `seq` dải riêng của phòng và thứ tự gửi lại hàng đợi trước `hello` vào `SU-KIEN-HOC-TAP.md` 2.1 / mục 3 và `KIEN-TRUC.md` 8.2.
- 18/11/2026: code `0.8.6` (dọn 7 tệp prettier và 2 cảnh báo eslint; `Player.tsx` `closeQuick` thành `useCallback`). Test xanh: đơn vị 500/500, máy chủ 15/15, trình duyệt 484/484.
- 18/11/2026: đóng phiên 25 (kiểm tay mốc 7 còn mở đạt, đồng bộ `QUICK-MENU.md`, dọn lint `0.8.6` test xanh); đẩy nhánh, gộp `main`.
- 18/11/2026 (phiên 26): duyệt kế hoạch mốc 9 bản 3 (phương án Y kèm điều kiện không mất tính năng; Q2–Q4 đồng ý). Code `0.9.1` (bộ đo bước `e2e/buoc.ts`, kiểm đo `e2e/m9-do-buoc.spec.ts`, `docs/DO-BUOC-MOC-9.md`). Chưa chạy test.
- 18/11/2026 (phiên 26): code `0.9.2` (bỏ nút Cơ bản ↔ Nâng cao theo phương án Y, mục gập "Hiệu ứng chữ", kiểm `e2e/m9-panel-y.spec.ts`, sửa 3 kiểm cũ; 2 đề nghị sửa đặc tả 8.5 / 8.5.1). Chưa chạy test.
- 18/11/2026 (phiên 26): code `0.9.3` (giới hạn bước `e2e/so-buoc-toi-da.json`, khóa schema `docs/schema/khoa-schema.json` + `src/schemaLock.test.ts`; xác nhận không đổi schema ở mốc 9). Đợt 4 (nghiệm thu bài mẫu 15 phút) làm tay. Chưa chạy test.
- 18/11/2026 (phiên 26): chạy test `0.9.3`: đơn vị 503/503, máy chủ 15/15, trình duyệt 503/503 (lần đầu đỏ 1: bài đo thao tác 7 dùng dữ liệu giả không hiện quick menu, sửa kiểm bằng cách dựng Hình qua thanh công cụ). Số đo thật: 11/11 khớp số đếm tay, giới hạn bước giữ nguyên. Không đổi số phiên bản.
- 18/11/2026 (phiên 26): chủ sản phẩm duyệt tự quyết mốc 9 và đồng ý sửa đặc tả 8.5 / 8.5.1; áp vào `SPEC.md` (chỉ hai mục đó). Chỉ tài liệu, không đổi phiên bản.
- 19/11/2026 (phiên 27): chủ sản phẩm duyệt đóng mốc 9 ("mốc 9 coi như xong"; đợt 4 do chủ sản phẩm coi là xong, chưa có số đo ghi lại). Kế hoạch mốc 10 bản 2 (`docs/DE-XUAT-KE-HOACH-MOC-10.md`): Q1–Q10 tự quyết theo đề xuất, chủ sản phẩm kiểm lại khi mốc 10 xong. Chỉ tài liệu, không đổi phiên bản.
- 19/11/2026 (phiên 27): thảo luận Task chung qua 5 bản thử (Reading B1, Grammar B1, Reading tiểu học, Super Snacks, Grammar 1 và 2); viết lại kế hoạch mốc 10 bản 2 (Task chung, ký hiệu, 20 dạng Task phổ thông, tùy biến thay đối tượng mới, bố cục khôi phục được, chấm đúng có biến thể, thẻ chia nhóm, ô nhập nội dung); tự quyết Q1–Q10, T1–T15; mốc 9 duyệt đóng. Chỉ tài liệu, không đổi phiên bản.
- 19/11/2026 (phiên 29): `0.10.2` tay chia vùng cho Block con lồng bên trong, lề mặc định Block 5; đã chạy test xanh (đơn vị 510/510, máy chủ 15/15, trình duyệt 506/506).
- 19/11/2026 (phiên 29): `0.10.3` tay kéo cho Block gốc Task đang khóa; đã chạy test xanh (đơn vị 510/510, máy chủ 15/15, trình duyệt 507/507).
- 19/11/2026 (phiên 30): `0.10.4` mốc 10 đợt 1: dữ liệu bản 10, gộp tài nguyên trùng, Mẫu của tôi sang IndexedDB kèm tài nguyên; đã chạy test xanh (đơn vị 522/522, máy chủ 15/15, trình duyệt 511/511).
- 19/11/2026 (phiên 30): `0.10.5` mốc 10 đợt 2: ô thay của mẫu, hộp "Điền nội dung", Panel "Nội dung mẫu"; đã chạy test xanh (đơn vị 528/528, máy chủ 15/15, trình duyệt 514/514).
- 19/11/2026 (phiên 30): `0.10.6` mốc 10 đợt 3: Thư viện mẫu chung (cột loại, tìm, lọc thẻ, đổi tên, gắn thẻ, kéo thả; 3 lối vào cũ mở đã lọc); đã chạy test xanh (đơn vị 535/535, máy chủ 15/15, trình duyệt 522/522).
- 19/11/2026 (phiên 30): `0.10.7` mốc 10 đợt 4: Thư viện tài nguyên (lưới, tải lên, đổi tên, nơi dùng, xóa tài nguyên không dùng); đã chạy test xanh (đơn vị 535/535, máy chủ 15/15, trình duyệt 522/522).
- 19/11/2026 (phiên 30): `0.10.8` mốc 10 đợt 5: tùy biến câu hỏi (chấm có biến thể, từ khóa, bỏ qua, gợi ý biến thể; Đúng / Sai 3 ô; ô trống chọn / sửa lỗi; sắp theo từ / ký tự; đồng hồ Task); chưa chạy test.
- 19/11/2026 (phiên 30): `0.10.9` mốc 10 đợt 6: khối và bố cục khôi phục được (4 bố cục, cỡ ảnh, chú thích, khối ẩn không xóa; mẫu Task "Ảnh + câu hỏi"); chưa chạy test.
- 19/11/2026 (phiên 30): chạy test `0.10.8`–`0.10.9`: xanh (đơn vị 559/559, máy chủ 15/15, trình duyệt 534/534); sửa lỗi sao chép bản nháp khi đổi bố cục.
- 19/11/2026 (phiên 30, đóng phiên): không đổi mã, không đổi phiên bản (vẫn `0.10.9`); ghi lại trạng thái, đẩy nhánh và gộp `origin/main`; đề nghị quy trình kiểm (chạy test theo phạm vi, hồi quy đầy đủ khi đóng phiên) chờ duyệt. Local `main` lệch `origin/main`, chưa xử lý.
- 19/11/2026 (phiên 31): `0.10.10` mốc 10 đợt 7: 20 dạng Task phổ thông (ô thay "Các câu hỏi" bằng chữ, bố cục "Bài đọc trái", FreeQuiz sắp theo dòng) và 8 mẫu mới (3 slide, 3 đối tượng có khối nổi, 2 FreeQuiz); đã chạy test: đơn vị 590/590, máy chủ 15/15, trình duyệt 542/542.
