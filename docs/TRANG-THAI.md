# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 4 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.7.33` (phiên này, lệnh "code": đổi quy trình mở/đóng phiên, chưa chạy test). Bản đã kiểm xanh gần nhất: `0.7.32` (đơn vị 445/445, trình duyệt 473/473).
- **Mốc:** 0–6 xong. Mốc 7 đang đóng, chờ duyệt. Lộ trình mốc 8–17 đã duyệt 18/11/2026; `SPEC.md` bản 2.1.
- **Việc gần nhất:** đợt 0.7.32 (sửa khung nhảy; đổi tên menu; FreeQuiz Quick menu và Panel; ký hiệu tắt Text; trigger nhanh của Hình; bố cục mọi cấp Block; chế độ Block của Hình). Phiên này: tách nhật ký thành tệp trạng thái ngắn và kho lưu trữ.

## Việc dở dang (bước kế tiếp)
1. Chờ người dùng kiểm tay 6 việc của 0.7.32 và duyệt các mục "Tự quyết" 0.7.21–0.7.32.
2. Đóng mốc 7: duyệt "Đề nghị sửa đặc tả" còn chờ của mốc 7 (0.7.23–0.7.24). Kiểm chập chờn đã xong, kiểm tay đã ổn.
3. Mốc 8 (nền hệ thống) bắt đầu sau khi duyệt đóng mốc 7.
4. Hạn chế 0.7.32: ký hiệu tắt chỉ có ở Text và Nút; chưa kéo cây vào Hình; con không co theo cỡ Hình.
5. Việc nhỏ: đồng bộ `docs/QUICK-MENU.md`; `package-lock.json` còn 0.7.10.
6. Còn mở ở mục D của đề xuất (chốt khi tới mốc): D1 hay Postgres, chỉ tiêu mốc 9, ai nạp nội dung game, danh sách game đầu, nhà cung cấp giọng / AI. Worksheet là repo riêng, bàn sau.

## Thảo luận chưa chốt
- Panel "Cơ bản ↔ Nâng cao" (tạm chưa động vào); bộ kiểu nền / viền / bóng; độ dài Panel cấp Quiz Card; Take note chèn ảnh; dịch vụ chế độ đọc (bậc 2).
- FreeQuiz chưa làm (theo thiết kế): kéo từ vào ô trống; đảo vị trí giữa các câu.

## Chờ người dùng duyệt
- "Tự quyết": xem `docs/nhat-ky/LICH-SU.md`, các mục `## Tự quyết (0.7.x)` từ 0.7.21 đến 0.7.32.
- "Đề nghị sửa đặc tả": mục `## Đề nghị sửa đặc tả (0.7.23)` và `(0.7.24)` trong lịch sử.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`)
- Checklist: `Fj36KZwdsp5pqiPnWZwAwm` rev 2174
- Đồng bộ gần nhất: lần 11 (17/11/2026), xem `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev. Không đổi thì bỏ qua. Có đổi thì chỉ đọc phần chênh lệch. Đồng bộ chỉ khi người dùng nói "đồng bộ".

## Git
- Nhánh làm việc: `claude/admiring-mayer-sxtqcn`.
- Nhật ký cũ ghi phiên 22 đẩy nhánh `claude/peaceful-rubin-ijrqgo`; khác với nhánh hiện tại, cần báo khi mở phiên.
