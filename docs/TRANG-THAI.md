# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.9.3` (mốc 9 đợt 3). Bản đã kiểm xanh gần nhất: `0.9.3` (đơn vị 503/503, máy chủ 15/15, trình duyệt 503/503; typecheck sạch; 18/11/2026).
- **Mốc:** 0–9 xong (mốc 8 duyệt đóng 18/11/2026; **mốc 9 duyệt đóng 19/11/2026**, chủ sản phẩm nói "mốc 9 coi như xong"; đợt 4 dựng bài mẫu 15 phút do chủ sản phẩm coi là xong, chưa có số đo ghi lại). **Mốc 10 chưa bắt đầu code**: đang chờ lệnh "code". `SPEC.md` bản 2.2.
- **Việc gần nhất (phiên 26, 18/11/2026):** lệnh "code lần lượt tất cả các đợt": `0.9.1` bộ đo bước (`e2e/buoc.ts`, `e2e/m9-do-buoc.spec.ts`, `docs/DO-BUOC-MOC-9.md`); `0.9.2` bỏ nút Cơ bản ↔ Nâng cao (mục gập "Hiệu ứng chữ", `e2e/m9-panel-y.spec.ts`, sửa 3 kiểm cũ); `0.9.3` giới hạn bước (`e2e/so-buoc-toi-da.json`) và khóa schema (`docs/schema/khoa-schema.json`, `src/schemaLock.test.ts`). Chi tiết `LICH-SU.md`, mục "Đợt 0.9.1"…"Đợt 0.9.3".

## Việc dở dang (bước kế tiếp)
1. **Mốc 10** (kế hoạch bản 2, `docs/DE-XUAT-KE-HOACH-MOC-10.md`): chờ lệnh "code"; đợt 1 `0.10.1` (schema 10, hàm chuyển 9 → 10, Mẫu của tôi sang IndexedDB).
2. Đề nghị sửa đặc tả từ phiên 27 (quy ước số / icon, Task chung, thẻ, chấm có biến thể, bố cục, gợi ý mẫu, Block 7 so với 9 dạng) chưa ghi vào `LICH-SU.md`; ghi khi "đóng phiên".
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
- Nhánh làm việc phiên 26: `claude/gracious-tesla-c9kt5h` (phiên 24, 25 dùng `claude/ecstatic-maxwell-hhfsbb`, đã gộp `main` tới `0.8.6`). Phiên 26 có các commit kế hoạch mốc 9 và `0.9.1`–`0.9.3`, **chưa đẩy** (chờ lệnh "đẩy git" / "đóng phiên").
