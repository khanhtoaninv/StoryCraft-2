# Biên bản bàn giao: bước 7 chuẩn UX, Hình ảnh (đóng phiên 02/12/2026)

Cho phiên mới. App `0.12.137`. Đặc tả (`SPEC.md`) thắng mọi tài liệu và bản phác. Đọc cùng `TRANG-THAI.md` và `BAN-GIAO-CHUAN-UX.md`.

## 1. Kết quả
- Hình ảnh đã chuyển sang chuẩn §11.8, code xong năm lần (`.133`–`.137`), **test mức 3 đạt** (02/12/2026): đơn vị 1025/1025, máy chủ 213/213, trình duyệt 774 đạt (24 ca đỏ lượt đầu: 2 lỗi thật đã sửa, phần còn lại do dữ liệu cũ của máy chủ thử, chạy lại 60/60 đạt).
- Đã đẩy nhánh `claude/ux-step-4-plan-2e074d` và `main` lên remote (đóng phiên 02/12/2026).
- Chưa có người dùng xem tay, chưa duyệt các điểm tự quyết.

## 2. Việc đã làm
| Lần | Bản | Nội dung |
|---|---|---|
| 1 | `.133` | Dữ liệu `interactive` v:2 (tối đa 5 ảnh, mỗi icon một câu hỏi, khung nhìn riêng từng ảnh); đổi bài cũ `v:1` sang mới khi mở sửa; lệnh sửa; máy chủ; gỡ biểu tượng ngôi sao AI |
| 2 | `.134` | Khung khi dạy: ảnh vừa ngang khung, icon đứng yên khi phóng, nháy đúp phóng, thẻ Info phóng được, câu hỏi chuyển ‹ › |
| 3 | `.135` | Thẻ Audio khi dạy; phần đầu màn sửa (ảnh, Info, chữ H1–H3, B I U, một nút màu) |
| 4 | `.136` | Màn sửa đủ Audio, Quiz, Map; bật tự lưu, "Thoát" áp dụng, màn xem, Toàn màn hình, Dạy; bỏ màn sửa cũ |
| 5 | `.137` | Chụp 1366, 1024, tối, đối chiếu bản phác; sửa chỗ lệch |
| Sau test | (commit `ab6391b`) | Sửa mã màu cứng ở `pinStage.css`; ảnh chưa có tệp giờ có nút gỡ |

Đặc tả đã đọc: `SPEC.md` §11.7 "Ảnh tương tác", §11.8. Kế hoạch: `KE-HOACH-BUOC-7.md`. Chi tiết, 10 điểm tự quyết, 2 đề nghị sửa đặc tả (11), (12): `LICH-SU.md` mục "Đợt 0.12.133–0.12.137".

## 3. Mã chính
- Lõi: `src/core/imageSet.ts` (kiểu, kiểm, đổi bài cũ), `imageOps.ts` (lệnh sửa), `imageFraming.ts` (khung nhìn).
- Khung khi dạy: `src/lecture/SetStage.tsx`, `frame/imageFrame.ts`, `frame/PinPopup.tsx`, `frame/SoundBody.tsx`.
- Màn sửa: `src/app/ImageEdit.tsx` → `SetEditor.tsx` (+ `SetEditStage`, `SetPanel`, `SetKinds`, `SetInfoFields`, `SetQuizCard`, `SetMap`, `useSetWork`, `useMapPick`).
- Máy chủ: `server/src/v1/libDraft.ts`; `src/core/draftKit.ts` (`DRAFT_KINDS` nay gồm audio, video, image).
- Test: `e2e/m12-anh.spec.ts`, `src/core/imageSet.test.ts`, `src/lecture/frame/imageFrame.test.ts`.

## 4. Chưa làm, chưa kiểm
- **Chưa viết ca kiểm tự động** (làm được): kéo icon, tải tệp (ảnh, video, âm) vào thẻ Info và Audio, phóng ảnh trong thẻ Info, cảm ứng (chạm, vuốt, chụm).
- **Chỉ kiểm tay được:** gõ Unikey trong ô Content; AI bằng khóa thật (gợi ý câu, "Gen" Audio); bài cũ thật; chất lượng nội dung AI.
- Xem tay bước 3, 4 (`.119`–`.124`), 6 Video (`.129`–`.132`), 7 Hình ảnh; duyệt các điểm tự quyết.
- **Dữ liệu v:2 không đọc được bằng bản app cũ:** sao lưu trước khi dùng với dữ liệu thật (`sys/0020`, `0021`).

## 5. Việc kế
1. **Đồng bộ thư mục `main`:** nhánh `main` đã tiến tới commit mới nhất nhưng thư mục `D:\Project\Claude Code\StoryCraft-2` còn nội dung cũ (kiểm: không có sửa tay nào ngoài nội dung cũ). Chạy `git -C "D:\Project\Claude Code\StoryCraft-2" reset --hard HEAD` khi chắc.
2. Người dùng xem tay bước 7; tùy chọn: viết thêm ca kiểm nhóm "làm được" ở mục 4.
3. **Bước 8, Map tour** (`KE-HOACH-CHUAN-UX.md`, cỡ V): dùng lại khối của Hình ảnh; việc cần quyết là công cụ bản đồ đặt ở đâu. Theo trình tự: bản phác → duyệt → `KE-HOACH-BUOC-8.md` → "code".
4. Bước 4 (khung 1920 × 1080 cho dạy, Xem thử, Toàn màn hình) vẫn **chưa lập kế hoạch**; bước 9–13 chưa làm.

## 6. Bản phác để tiếp tục
| Tệp | Dùng cho | Trạng thái |
|---|---|---|
| `docs/ban-phac/chuan-ux/khung-chung.html` | **Chuẩn** §11.8, mọi bước | Đã duyệt phần đã vẽ (chủ yếu Audio) |
| `docs/ban-phac/chuan-ux/hinh-anh.html` | Hình ảnh (bước 7) | Đã duyệt 02/12/2026, đã code; bản đồ, tải tệp, AI là giả lập |
| `docs/ban-phac/chuan-ux/video.html` | Video (bước 6) | Chờ duyệt cùng phần xem tay |
| `docs/ban-phac/map-tour/` | Map tour (bước 8) | Bản phác riêng cũ còn đúng phần riêng của loại; **chưa có bản theo chuẩn §11.8**, cần vẽ trước khi lập kế hoạch bước 8 |
| `docs/ban-phac/chuan-ux/pdf-chuan.html` | Chỉ tham khảo | Bản nháp, không phải chuẩn |
| `docs/ban-phac/anh-tuong-tac/`, `reading/`, `html/`, `pdf-tuong-tac.html` | Phần riêng từng loại | Cũ; đối chiếu khi tới bước loại đó |

```powershell
Start-Process docs\ban-phac\chuan-ux\hinh-anh.html
```

Quy tắc người dùng đặt cần nhớ: toàn app **không dùng biểu tượng ngôi sao AI**, không thay thế.

## 7. Môi trường kiểm
- E2e cổng riêng (`docs/CHUP-CHAM-LAI-UI.md`; không dùng 5173/8787). Tệp tạm `playwright.tam.config.ts`, `vite.tam.config.ts` (chưa commit; **không commit**) và junction `node_modules\world-atlas`: xóa khi không cần.
- Nếu e2e đỏ hàng loạt ở màn đăng nhập (trang "Cần đăng nhập"): xóa thư mục lưu tạm `.wrangler/chup-*` rồi chạy lại.
