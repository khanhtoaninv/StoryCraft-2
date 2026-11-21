# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.10.19` (mốc 10 đợt 11–13: xuất / nhập Task, mẫu Layer Bài học, Ctrl K, sửa Task bằng code). **Đã code, CHƯA CHẠY TEST** (`tsc -b`, `eslint`, `prettier`, `vite build` sạch). Bản trước `0.10.18` test xanh (đơn vị 662/662, trình duyệt 581/581).
- **Mốc:** 0–9 xong. **Mốc 10:** mọi đợt kế hoạch đã code (`0.10.1`–`0.10.19`; đợt 11–13 gộp vào `0.10.19`). Còn: chạy test `0.10.19`, kiểm tay A / B, duyệt đóng mốc. `SPEC.md` bản 2.5.
- **Việc gần nhất (phiên 37, 21/11/2026):** duyệt và áp đề nghị sửa đặc tả `0.10.12`, `0.10.13` (bản 2.5); code đợt 11–13 (`0.10.19`, thêm 2 khóa schema tùy chọn `task.css`, `template.lesson.triggers`, vẫn `formatVersion` 10). Chi tiết: `LICH-SU.md` "Đợt 0.10.19".
- **Trước đó (phiên 37):** theme bài giảng Soft Mono mặc định, theme cũ thành Ấm áp (`0.10.18`, test xanh). Chi tiết: `LICH-SU.md` "Phiên 37".

## Việc dở dang (bước kế tiếp)
1. **Chạy test `0.10.19`** (lệnh "chạy test"): kiểm mới `taskPack`, `taskCss`, `taskCode`, `cmdkLogic`, `e2e/m10-xuat-nhap.spec.ts`, bước "ctrlk-mau"; kiểm cũ đã sửa `m10-thu-vien` (70 mẫu có sẵn).
2. **Xem tay `0.10.19`:** xuất Task rồi nhập sang course khác; lưu / chèn mẫu bài học (ô tích), mẫu Reading; Ctrl K; hộp "Sửa bằng code" (JSON, CSS).
3. **Xem tay Soft Mono** (UI app sáng / tối; bài giảng Soft Mono và Ấm áp); báo chỗ lệch.
4. **Kiểm tay `0.10.3`–`0.10.13`:** như kế hoạch kiểm tay mốc 10 (doc `DgSL6AHKAnaYEbFdwkznGq`); `0.10.13`: dán đề thật, bài Reading có Task chung, dạy thử trên máy chiếu.
5. **Kiểm tay B** rồi duyệt đóng mốc 10.
6. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình.

## Chờ duyệt (mục trong `LICH-SU.md`)
- **Đợt 0.10.19** (phiên 37): 12 tự quyết (một số bản cho 3 đợt; gói Task kèm Task chung theo vai trò, bỏ trigger trỏ ra ngoài; trùng vai trò dùng bản đang có; chỉ nhận `formatVersion` 10; `task.css`, biến `--t-<màu>`…). Đề nghị sửa đặc tả §8.9, §11.2, §11.4, §12.3.
- **Đã duyệt (phiên 37, sau đóng phiên):** 5 tự quyết theme Soft Mono; đợt `0.10.12` (9 tự quyết), `0.10.13` (17 tự quyết) và đề nghị sửa đặc tả của hai đợt, đã áp `SPEC.md` bản 2.5. Bảng `DE-XUAT-KE-HOACH-MOC-10.md` đã sửa số bản đợt 11–13 (`0.10.19`–`0.10.21`).
- **Còn chờ:** đề nghị sửa đặc tả §11.4 (ẩn mẫu), §6.6 (dạng trình bày) của `0.10.11` chưa tách duyệt (đã ghi vào bản 2.5 gọn); `0.10.2`–`0.10.11`.
- **Đợt 0.10.2–0.10.11** (phiên 29–32): xem các mục "Đợt 0.10.x" trong `LICH-SU.md`.
- **Kế hoạch mốc 10** `docs/DE-XUAT-KE-HOACH-MOC-10.md` bản 2: Q1–Q10 tự quyết theo đề xuất; kiểm lại khi mốc 10 xong.
- **Quy trình kiểm (phiên 30, chưa duyệt):** "chạy test" chỉ chạy kiểm của mốc hiện tại; hồi quy toàn bộ ở "đóng phiên" / "đẩy git".

## Thảo luận chưa chốt
- Bộ kiểu nền / viền / bóng (hoãn); Take note chèn ảnh; chế độ đọc (bậc 2).
- FreeQuiz chưa làm: kéo từ vào ô trống; đảo vị trí giữa các câu.
- Đồng hồ: đưa vào công cụ Trình chiếu (chưa có).
- Gợi ý từng câu (bấm gợi ý của một câu mở Task chung và tô chỗ đó): mới có tô cả Task.
- Game: bàn ở mốc 16. Worksheet là repo riêng, bàn sau.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`)
- Checklist: `Fj36KZwdsp5pqiPnWZwAwm` rev 2174
- Đồng bộ gần nhất: lần 11 (17/11/2026), xem `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev. Không đổi thì bỏ qua. Có đổi thì chỉ đọc phần chênh lệch. Đồng bộ chỉ khi người dùng nói "đồng bộ".
- Phiên 36–37: chưa so rev (chưa đọc doc gốc). Kết quả kiểm tay đợt 8–10 (A1–A15, B1–B7 đạt) đã đồng bộ vào `docs/KIEM-TAY-DOT-8-10.md`.

## Git
- Phiên 37: nhánh `claude/youthful-bardeen-5jrii8`. SPEC bản 2.4 và `0.10.18` đã đẩy, gộp `main`. Sau đó commit cục bộ chưa đẩy: SPEC bản 2.5 (`b058dea`), `0.10.19` đợt 11–13. Đẩy khi "đẩy git" / "đóng phiên".
