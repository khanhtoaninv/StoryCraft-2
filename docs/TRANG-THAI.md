# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.10.5` (mốc 10 đợt 2: ô thay, hộp "Điền nội dung"; **đã code, chưa chạy test**). Bản đã kiểm xanh gần nhất: `0.10.4` (đơn vị 522/522, máy chủ 15/15, trình duyệt 511/511; typecheck sạch; 19/11/2026).
- **Mốc:** 0–9 xong (mốc 9 duyệt đóng 19/11/2026). **Mốc 10 đang làm**: `0.10.1` (nhãn Text, tay chia vùng), `0.10.2`, `0.10.3` (tay kéo Block), `0.10.4` (đợt 1 của kế hoạch), `0.10.5` (đợt 2). `SPEC.md` bản 2.2.
- **Việc gần nhất (phiên 30, 19/11/2026):** `0.10.4`: schema bản 10 khai đủ khóa của mốc 10 (mẫu, Task chung, chấm có biến thể, `asset.hash`); băm SHA-256 tài nguyên, gộp trùng khi chuyển 9 → 10 (báo số đã gộp), nhập tệp trùng thì dùng lại; IndexedDB bản 4 có kho `templates`, Mẫu của tôi kèm tài nguyên, chép mẫu cũ ở localStorage. `0.10.5`: lưu mẫu thì app đề xuất ô thay (bỏ tích được); chèn mẫu có ô thay hỏi nội dung (Tab, Enter ô cuối = Xong, Bỏ qua, Thôi; một bước hoàn tác); Panel "Nội dung mẫu"; schema thêm `object.slots`. Chi tiết: `LICH-SU.md` mục "Đợt 0.10.4", "Đợt 0.10.5".

## Việc dở dang (bước kế tiếp)
0. **Kiểm tay `0.10.3`:** chọn Block gốc Task và Block thường lồng nhau, xem đường chia của con, cháu có rối không; kéo thử Lề, Khoảng cách của Block gốc Task; tạo Block mới thấy lề 5. Chưa chạy lại toàn bộ bộ trình duyệt một lượt sau hai sửa cuối (507/507 ghép từ hai lần chạy); `m9-do-buoc` ca 7 đỏ một lần khi chạy song song, chạy riêng xanh.
1. **Kiểm tay `0.10.4`:** lưu một mẫu card có ảnh, đóng trình duyệt, mở lại, dùng ở course khác (ảnh còn); mở course bản 9 có ảnh trùng (báo đã gộp). Chưa chạy lại toàn bộ bộ trình duyệt một lượt sau sửa `cai-thien-4` (511/511 ghép từ hai lần chạy); `sync.test.ts` #4 nhiễu thời gian, chạy riêng xanh.
1a. **`0.10.5` chờ "chạy test"** (kiểm mới: `templateSlots.test.ts`, `e2e/m10-o-thay.spec.ts`), rồi kiểm tay: lưu card bỏ tích vài ô, chèn lại điền bằng bàn phím, sửa ở Panel "Nội dung mẫu".
1b. **Mốc 10, đợt kế** (kế hoạch bản 2, mục 10): đợt 3 (thư viện mẫu chung) sẽ là `0.10.6`; số bản trong bảng kế hoạch lệch 3 so với thực tế vì `0.10.1`–`0.10.3` làm việc chen trước.
2. Chủ sản phẩm duyệt đề nghị sửa đặc tả phiên 27, 28, 29 (`LICH-SU.md`) trước khi áp vào `SPEC.md`; chọn danh sách Task Card; chốt Block 7 so với 9 dạng.
3. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình (làm sau được, không đổi schema; kế hoạch mốc 10 Q9 để mốc sau).

## Chờ duyệt (mục trong `LICH-SU.md`)
- **Đợt 0.10.5** (phiên 30): 7 tự quyết (danh sách trường cố định, đề xuất mọi trường có nội dung, ô chữ thô, ô đáp án mỗi dòng một mục, `Obj.slots`, ô `role` để sau, Áp mẫu hỏi trước rồi điền) và đề nghị sửa đặc tả §11.4.
- **Đợt 0.10.4** (phiên 30): 7 tự quyết (SHA-256 tự cài, băm byte thật, nhập trùng dùng lại không hỏi, mẫu Block chỉ trong course, course đã ở bản 10 không gộp lại, gộp giữ id trước và giữ Script, ghi kho lỗi vẫn giữ trong course) và đề nghị sửa đặc tả §11.4, §11.6.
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
- Mở phiên: so rev hiện tại với sinceRev. Phiên 29, 30: đọc doc nhưng kết quả không hiện số rev nên chưa so được. Không đổi thì bỏ qua. Có đổi thì chỉ đọc phần chênh lệch. Đồng bộ chỉ khi người dùng nói "đồng bộ".

## Git
- Nhánh phiên 30: `claude/blissful-johnson-5k6cwe` (commit `0.10.4`, `0.10.5` cục bộ, chưa đẩy; chờ "đẩy git" / "đóng phiên"). Nhánh phiên 29 `claude/gracious-allen-mzg6j2` đã gộp `main` tới `0.10.3`.
