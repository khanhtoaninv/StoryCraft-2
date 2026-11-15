# Nhật ký kiểm thử

Tệp này **bạn tự sửa được** (Notepad, VS Code, hoặc nút ✏️ trên GitHub). Mỗi lần kiểm thì thêm một dòng vào bảng ở đúng mục. Ghi lỗi chi tiết ở bảng "Lỗi tìm thấy". Danh sách việc cần kiểm tay nằm ở `docs/KIEM-THU-TAY.md`.

**Cách ghi:** ngày `dd/mm/yyyy` · bản = số ở thanh trên của app · kết quả: ✅ đạt, ❌ lỗi, ⏳ chưa kiểm.
**Lưu ý:** sửa xong nhớ `git commit` và `git push` (hoặc báo tôi) để phiên sau thấy; nếu sửa trên GitHub thì phiên sau `git pull` trước.

## 1. Kiểm tay (bạn ghi)
| Ngày | Bản | Máy / trình duyệt | Mục kiểm (trong `KIEM-THU-TAY.md`) | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| | 0.6.12 | Windows / Chrome | 0.6.12 · App chạy được trên Windows | ⏳ | Đã báo "ok rồi" ngày 13/11/2026; điền lại cho đủ |
| | 0.6.12 | | A · Lỗi và thay đổi của 0.6.9 | ⏳ | |
| | 0.6.12 | | B · Quick menu | ⏳ | |
| | 0.6.12 | | C · Hồi quy ngắn | ⏳ | |
| | | | | | |

## 2. Kiểm tự động (tôi ghi khi chạy test)
| Ngày | Bản | Bộ kiểm | Kết quả | Ghi chú |
|---|---|---|---|---|
| 13/11/2026 | 0.6.11 | Đơn vị (toàn bộ) | ✅ 220/220 | Lần đầu đỏ 8 ca trình duyệt, đã sửa |
| 13/11/2026 | 0.6.11 | Trình duyệt (toàn bộ, hồi quy mốc 0–6) | ✅ 256/256 | |
| 13/11/2026 | 0.6.12 | Đơn vị: `filenames.test.ts`, `quickLogic.test.ts` | ✅ 13/13 | Chỉ chạy phần liên quan theo ý người dùng |
| 13/11/2026 | 0.6.12 | Trình duyệt: `quick-menu.spec.ts`, `quick-menu-2.spec.ts` | ✅ 25/25 | Chưa chạy hồi quy đầy đủ |

## 3. Lỗi tìm thấy
| # | Ngày | Bản | Bước tái hiện | Mong đợi | Thực tế | Tình trạng |
|---|---|---|---|---|---|---|
| 1 | 13/11/2026 | 0.6.11 | Chạy `npm run dev` trên Windows | App mở | Báo lỗi `focusQuickBar` (`QuickMenu.tsx` trùng `quickMenu.ts` khi bỏ hoa thường) | Đã sửa ở 0.6.12, người dùng xác nhận chạy được |
| | | | | | | |

## 4. Ghi chú tự do
-
