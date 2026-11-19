# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.10.3` (mốc 10: tay kéo cho Block gốc Task khóa; đã chạy test xanh). Bản đã kiểm xanh gần nhất: `0.10.3` (đơn vị 510/510, máy chủ 15/15, trình duyệt 507/507; typecheck sạch; 19/11/2026).
- **Mốc:** 0–9 xong (mốc 9 duyệt đóng 19/11/2026). **Mốc 10 đã bắt đầu**: `0.10.1` (nhãn Text, tay chia vùng), `0.10.2` và `0.10.3` (phiên 29); còn lại chờ lệnh "code". `SPEC.md` bản 2.2.
- **Việc gần nhất (phiên 29, 19/11/2026):** `0.10.2` tay chia vùng cho Block con lồng + lề mặc định Block 5; `0.10.3` tay kéo (chia vùng, Lề, Khoảng cách) cho Block gốc Task đang khóa (trước đó bị bỏ qua vì `locked`). Chi tiết, tự quyết, đề nghị sửa đặc tả: `LICH-SU.md` mục "Đợt 0.10.2", "Đợt 0.10.3".

## Việc dở dang (bước kế tiếp)
0. **Kiểm tay `0.10.3`:** chọn Block gốc Task và Block thường lồng nhau, xem đường chia của con, cháu có rối không; kéo thử Lề, Khoảng cách của Block gốc Task; tạo Block mới thấy lề 5. Chưa chạy lại toàn bộ bộ trình duyệt một lượt sau hai sửa cuối (507/507 ghép từ hai lần chạy); `m9-do-buoc` ca 7 đỏ một lần khi chạy song song, chạy riêng xanh.
1. **Mốc 10** (kế hoạch bản 2, `docs/DE-XUAT-KE-HOACH-MOC-10.md`): chờ lệnh "code"; đợt 1 nay là `0.10.4` (Mẫu của tôi sang IndexedDB; schema 10 đã mở từ `0.10.1`, thêm trường vào cùng bản 10).
2. Chủ sản phẩm duyệt đề nghị sửa đặc tả phiên 27, 28, 29 (`LICH-SU.md`) trước khi áp vào `SPEC.md`; chọn danh sách Task Card; chốt Block 7 so với 9 dạng.
3. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình (làm sau được, không đổi schema; kế hoạch mốc 10 Q9 để mốc sau).

## Chờ duyệt (mục trong `LICH-SU.md`)
- **Đợt 0.10.2 và 0.10.3** (phiên 29): tự quyết (Block gốc Task có cả tay Lề, Khoảng cách; Block tự khóa vẫn không có tay) (Gói vào Block vẫn lề 0; chọn Block gốc hiện đường của mọi con cháu; lề 5 đặt cứng) và đề nghị sửa đặc tả §2.9 / §6.
- **Kế hoạch mốc 10** `docs/DE-XUAT-KE-HOACH-MOC-10.md` bản 2 (phiên 27): Task chung, quy ước số / icon, 20 dạng Task phổ thông, tùy biến thay đối tượng mới, bố cục khôi phục được, chấm đúng có biến thể, gợi ý mẫu; 13 đợt + 2 đợt tay. Q1–Q10 đã tự quyết theo đề xuất (mục 13), kèm T1–T15; chủ sản phẩm kiểm lại khi mốc 10 xong.

## Thảo luận chưa chốt
- Bộ kiểu nền / viền / bóng (hoãn, thêm khóa tùy chọn sau); độ dài Panel cấp Quiz Card; Take note chèn ảnh; dịch vụ chế độ đọc (bậc 2).
- FreeQuiz chưa làm (theo thiết kế): kéo từ vào ô trống; đảo vị trí giữa các câu.
- Game: bàn ở mốc 16. Worksheet là repo riêng, bàn sau.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`)
- Checklist: `Fj36KZwdsp5pqiPnWZwAwm` rev 2174
- Đồng bộ gần nhất: lần 11 (17/11/2026), xem `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev. Phiên 29: đọc doc nhưng kết quả không hiện số rev nên chưa so được. Không đổi thì bỏ qua. Có đổi thì chỉ đọc phần chênh lệch. Đồng bộ chỉ khi người dùng nói "đồng bộ".

## Git
- Nhánh phiên 29: `claude/gracious-allen-mzg6j2`, đẩy và gộp `main` khi đóng phiên (tới `0.10.3`, có kiểm xanh). Nhánh phiên 28 `claude/focused-franklin-tu3vjl` đã gộp.
