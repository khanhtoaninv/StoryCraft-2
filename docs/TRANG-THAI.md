# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.10.1` (mốc 10, đợt thêm trước đợt 1: nhãn Text + tay nắm chia vùng; đã chạy test xanh). Bản đã kiểm xanh gần nhất: `0.10.1` (đơn vị 510/510, máy chủ 15/15, trình duyệt 505/505; typecheck sạch; 19/11/2026).
- **Mốc:** 0–9 xong (mốc 8 duyệt đóng 18/11/2026; **mốc 9 duyệt đóng 19/11/2026**, chủ sản phẩm nói "mốc 9 coi như xong"; đợt 4 dựng bài mẫu 15 phút do chủ sản phẩm coi là xong, chưa có số đo ghi lại). **Mốc 10 đã bắt đầu**: `0.10.1` (phiên 28) làm trước đợt 1; còn lại chờ lệnh "code". `SPEC.md` bản 2.2.
- **Việc gần nhất (phiên 28, 19/11/2026):** code `0.10.1`: bỏ gõ tắt nhãn và nút Task, thêm ô số viền; tay nắm chia vùng cho Block (Task và thường, các con luôn phủ đầy mẹ, tối thiểu 10%); `formatVersion` 10 (chuyển 9 → 10 chỉ đổi số bản). Chi tiết và đề nghị sửa đặc tả ở `LICH-SU.md`, mục "Đợt 0.10.1". Phiên 27 trước đó: kế hoạch mốc 10 bản 2, mốc 9 duyệt đóng.

## Việc dở dang (bước kế tiếp)
0. **Kiểm tay `0.10.1`:** kéo đường chia trên Task và Block thường, ba nút nhãn; đã có 3 ca trình duyệt cho tay nắm chia vùng (`e2e/m10-chia-vung.spec.ts`); chưa kiểm riêng Task.
1. **Mốc 10** (kế hoạch bản 2, `docs/DE-XUAT-KE-HOACH-MOC-10.md`): chờ lệnh "code"; đợt 1 nay là `0.10.2` (Mẫu của tôi sang IndexedDB; schema 10 đã mở từ `0.10.1`, thêm trường vào cùng bản 10).
2. Chủ sản phẩm duyệt đề nghị sửa đặc tả phiên 27 và phiên 28 (`LICH-SU.md`) trước khi áp vào `SPEC.md`; chọn danh sách Task Card; chốt Block 7 so với 9 dạng.
3. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình (làm sau được, không đổi schema; kế hoạch mốc 10 Q9 để mốc sau).

## Chờ duyệt (mục trong `LICH-SU.md`)
- **Kế hoạch mốc 10** `docs/DE-XUAT-KE-HOACH-MOC-10.md` bản 2 (phiên 27, 19/11/2026): thêm Task chung, quy ước số / icon, 20 dạng Task phổ thông, tùy biến thay đối tượng mới, bố cục khôi phục được, chấm đúng có biến thể, gợi ý mẫu; 13 đợt + 2 đợt tay. Q1–Q10 đã tự quyết theo đề xuất (mục 13), kèm T1–T15; chủ sản phẩm kiểm lại khi mốc 10 xong. Chỉ code sau khi đóng mốc 9 và có lệnh "code".

## Thảo luận chưa chốt
- Bộ kiểu nền / viền / bóng (hoãn, thêm khóa tùy chọn sau); độ dài Panel cấp Quiz Card; Take note chèn ảnh; dịch vụ chế độ đọc (bậc 2).
- FreeQuiz chưa làm (theo thiết kế): kéo từ vào ô trống; đảo vị trí giữa các câu.
- Game: bàn ở mốc 16. Worksheet là repo riêng, bàn sau.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`)
- Checklist: `Fj36KZwdsp5pqiPnWZwAwm` rev 2174
- Đồng bộ gần nhất: lần 11 (17/11/2026), xem `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev. Không đổi thì bỏ qua. Có đổi thì chỉ đọc phần chênh lệch. Đồng bộ chỉ khi người dùng nói "đồng bộ".

## Git
- Nhánh phiên 28: `claude/focused-franklin-tu3vjl` (đã gộp vào chuỗi cũ; chưa đẩy). Nhánh phiên 26: `claude/gracious-tesla-c9kt5h` (phiên 24, 25 dùng `claude/ecstatic-maxwell-hhfsbb`, đã gộp `main` tới `0.8.6`). Phiên 26 có các commit kế hoạch mốc 9 và `0.9.1`–`0.9.3`, **chưa đẩy** (chờ lệnh "đẩy git" / "đóng phiên").
