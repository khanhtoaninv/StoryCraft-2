# Nhật ký tiến độ

## Bàn giao phiên sau (ghi đè mỗi lần cập nhật)
- **Mốc:** 0 (Khởi tạo) đã code xong, **chờ người dùng duyệt**. Chưa sang mốc 1.
- **Đã làm:** repo Vite + React 19 + TypeScript; ESLint, Prettier, Vitest, Playwright; CI GitHub Actions; bộ token UI sáng / tối (`src/ui/tokens.css`); khung ứng dụng rỗng theo WIREFRAME §1 (thanh trên 44 px, thanh bên 240 px, thanh công cụ, màn thao tác 16:9, Panel 320 px; thu / mở, kéo đổi độ rộng, nhớ lựa chọn); `SKILL.md` UI riêng (`.claude/skills/storycraft-ui/`); README mục "Cách chạy".
- **Kiểm:** build sạch; lint sạch; đơn vị đạt 10/10; trình duyệt đạt 12/12 (1280 × 720 và 1920 × 1080, sáng / tối, thu mở, kéo, bàn phím). Chưa có mốc trước nên chưa có hồi quy.
- **Việc dở dang:** không. Bước kế tiếp: người dùng duyệt mốc 0 và các mục "Tự quyết" bên dưới, rồi ra lệnh làm mốc 1 (dữ liệu, lưu trữ, hoàn tác).
- **Thảo luận chưa chốt:** không.
- **Chờ người dùng duyệt:** mốc 0; các mục "Tự quyết"; quy tắc mới "code xong chờ lệnh chạy test".

## Tự quyết (kèm lý do)
- **Mã ở gốc repo** (`src/`, `package.json`), tên mã tiếng Anh, chú thích và chữ giao diện tiếng Việt. Đã được người dùng đồng ý.
- **Vite + React 19 + TS strict; Vitest; Playwright.** Phổ biến, ít cấu hình. Chưa thêm thư viện trạng thái; quyết ở mốc 1 theo nhu cầu.
- **Thêm token `ui.accentStrong` và đổi cặp nút chính.** Màu nhấn bắt buộc `#0D9488` chỉ đạt 3,7 : 1 với chữ trắng và 3,9 : 1 với chữ tối, không đạt AA 4,5 : 1 cho chữ. Vì vậy: `accent` (#0D9488) chỉ dùng cho viền, vòng chọn, thành phần không phải chữ; chữ / nút chính dùng `accentStrong` (#0F766E sáng, #2DD4BF tối) kèm `accentText`. Có kiểm tương phản tự động. **Hỏi lại khi duyệt.**
- **Chế độ sáng / tối:** mở lần đầu theo hệ thống, nút đổi tay, nhớ trong `localStorage` (khóa `sc.*`). Độ rộng và trạng thái thu / mở thanh bên, Panel cũng lưu ở đó (đây là tùy chọn UI, không phải dữ liệu course).
- **Phạm vi độ rộng:** thanh bên 180–400 px, Panel 240–480 px (đặc tả chỉ nói "kéo được"). Kéo bằng chuột hoặc mũi tên (Shift = bước lớn).
- **Font:** gói `@fontsource-variable/plus-jakarta-sans` (có tiếng Việt) để chạy ngoại tuyến.
- **Thanh công cụ ở mốc 0 để trống**, các nút Hoàn tác / Làm lại / Xem trước / Hoàn thành / Menu course hiện nhưng khóa (làm ở mốc sau).
- **Playwright** dùng Chromium cài sẵn nếu có (`/opt/pw-browsers/chromium` hoặc `PW_CHROMIUM`); CI tự `playwright install`.

## Đề nghị sửa đặc tả
- §9.2.2 và §9.3: thêm token `ui.accentStrong` cho chữ / nút chính, vì `#0D9488` không đạt tương phản AA 4,5 : 1 với chữ (chỉ ~3,8 : 1). Đang áp dụng tạm trong mã, chờ duyệt.

## Lịch sử
- 12/11/2026: đổi quy trình làm việc trong `CLAUDE.md` thành ba lệnh mở phiên / code / đóng phiên; chưa code.
- 12/11/2026: đổi tên khối "Trạng thái hiện tại" thành "Bàn giao phiên sau" (giữ một tệp nhật ký, không thêm Handout).
- 12/11/2026: mốc 0 xong (khung ứng dụng, token UI, bộ kiểm, CI). Test: đơn vị 10/10, trình duyệt 12/12. Chờ duyệt.
- 12/11/2026: thêm quy tắc: code xong chờ lệnh "chạy test" mới chạy kiểm (`CLAUDE.md`).
