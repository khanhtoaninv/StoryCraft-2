# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.10.9` (mốc 10 đợt 5 `0.10.8`, đợt 6 `0.10.9`). Bản đã kiểm xanh gần nhất: `0.10.9` (đơn vị 559/559, máy chủ 15/15, trình duyệt 534/534; typecheck sạch; 19/11/2026).
- **Mốc:** 0–9 xong (mốc 9 duyệt đóng 19/11/2026). **Mốc 10 đang làm**: `0.10.1` (nhãn Text, tay chia vùng), `0.10.2`, `0.10.3` (tay kéo Block), `0.10.4`–`0.10.9` (đợt 1–6 của kế hoạch). `SPEC.md` bản 2.2.
- **Việc gần nhất (phiên 30, 19/11/2026):** `0.10.4` dữ liệu bản 10; `0.10.5` ô thay, hộp "Điền nội dung"; `0.10.6` Thư viện mẫu chung; `0.10.7` Thư viện tài nguyên; `0.10.8` tùy biến câu hỏi (chấm có biến thể, Đúng / Sai 3 ô, ô chọn / sửa lỗi, sắp theo ký tự, đồng hồ Task); `0.10.9` khối và bố cục (4 bố cục, cỡ ảnh, chú thích; mẫu "Ảnh + câu hỏi"). Chi tiết: `LICH-SU.md` mục "Đợt 0.10.4"–"Đợt 0.10.9".
- **Đã đóng phiên 30 (19/11/2026):** đẩy nhánh và gộp `origin/main` (fast-forward tới `0.10.9`). Local `main` đã rẽ khỏi `origin/main` từ trước (xem Git).

## Việc dở dang (bước kế tiếp)
0. **Kiểm tay `0.10.3`:** đường chia của Block lồng nhau; tay Lề, Khoảng cách của Block gốc Task; Block mới lề 5.
1. **Kiểm tay `0.10.4`:** mẫu card có ảnh dùng ở course khác sau khi mở lại trình duyệt; course bản 9 có ảnh trùng báo đã gộp. `sync.test.ts` #4 thỉnh thoảng nhiễu thời gian.
1a. **Kiểm tay `0.10.5`–`0.10.9`:** ô thay; Thư viện mẫu; Thư viện tài nguyên; chấm có biến thể, đồng hồ Task; đổi bố cục Task "Ảnh + câu hỏi".
1b. **Đợt kế:** đợt 7 (20 dạng Task phổ thông) = `0.10.10` khi có lệnh "code".
2. Chủ sản phẩm duyệt đề nghị sửa đặc tả phiên 27–30 (`LICH-SU.md`) trước khi áp vào `SPEC.md`; chọn danh sách Task Card; chốt Block 7 so với 9 dạng.
3. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình (làm sau, không đổi schema; kế hoạch mốc 10 Q9 để mốc sau).

## Chờ duyệt (mục trong `LICH-SU.md`)
- **Đợt 0.10.9** (phiên 30): 6 tự quyết (chụp cách xếp từng bố cục; 4 bố cục; khối ẩn hiện mờ khi soạn; thêm mẫu "Ảnh + câu hỏi", 58 mẫu; chú thích là Text) và đề nghị sửa đặc tả §6.5, §6.6.
- **Đợt 0.10.8** (phiên 30): 9 tự quyết (đúng khi trùng đáp án hoặc đủ từ khóa; Not Given lưu `n:<id>`; cú pháp `[đáp án|từ khác]`; đồng hồ không khóa bài…) và đề nghị sửa đặc tả §5.1, §5.2, §6.10.
- **Đợt 0.10.6, 0.10.7** (phiên 30): tự quyết (mỗi đợt một số bản; 3 lối vào cũ giữ; thẻ người dùng chỉ nhóm Tự do; thư viện tài nguyên là hộp ở menu course; mẫu / thùng rác / theme tính là đang dùng) và đề nghị sửa đặc tả §8.3, §11.4, §11.6.
- **Đợt 0.10.5** (phiên 30): 7 tự quyết (danh sách trường cố định; ô chữ thô; `Obj.slots`; ô `role` để sau; Áp mẫu hỏi trước rồi điền) và đề nghị sửa đặc tả §11.4.
- **Đợt 0.10.4** (phiên 30): 7 tự quyết (SHA-256 tự cài, băm byte thật, nhập trùng dùng lại không hỏi, mẫu Block chỉ trong course, gộp giữ id trước và giữ Script…) và đề nghị sửa đặc tả §11.4, §11.6.
- **Đợt 0.10.2 và 0.10.3** (phiên 29): tự quyết (Block gốc Task có tay Lề, Khoảng cách; Block tự khóa không có tay; lề 5 đặt cứng) và đề nghị sửa đặc tả §2.9 / §6.
- **Kế hoạch mốc 10** `docs/DE-XUAT-KE-HOACH-MOC-10.md` bản 2 (phiên 27): Q1–Q10 đã tự quyết theo đề xuất (mục 13), kèm T1–T15; chủ sản phẩm kiểm lại khi mốc 10 xong.
- **Quy trình kiểm (phiên 30, chưa duyệt, chưa sửa `CLAUDE.md`):** "chạy test" chỉ chạy kiểm của mốc hiện tại, kiểm đơn vị liên quan tệp đã đổi, typecheck và lint, kèm reporter gọn; toàn bộ hồi quy chạy ở "đóng phiên" / "đẩy git". Chờ chủ sản phẩm duyệt; trước đó cần đo thời gian từng bộ.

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
- Nhánh làm việc: `claude/blissful-johnson-5k6cwe` (đã đẩy; gộp `origin/main` tới `0.10.9` khi đóng phiên 30).
- **Local `main` lệch `origin/main`:** local có 50 commit (từ mốc 7, ví dụ `6150457`) không có trên `origin/main`; `origin/main` có 50 commit khác (từ `09771a8`, mốc 10). Chưa xử lý; cần chủ sản phẩm chọn: giữ `origin/main` làm chuẩn, hay khôi phục lịch sử local.
