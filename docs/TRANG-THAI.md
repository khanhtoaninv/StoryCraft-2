# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.10.10` (mốc 10 đợt 7, **chưa chạy test**). Bản đã kiểm xanh gần nhất: `0.10.9` (đơn vị 559/559, máy chủ 15/15, trình duyệt 534/534; 19/11/2026).
- **Mốc:** 0–9 xong (mốc 9 duyệt đóng 19/11/2026). **Mốc 10 đang làm**: `0.10.1` (nhãn Text, tay chia vùng), `0.10.2`, `0.10.3` (tay kéo Block), `0.10.4`–`0.10.10` (đợt 1–7 của kế hoạch). `SPEC.md` bản 2.2.
- **Việc gần nhất (phiên 31, 19/11/2026):** `0.10.10` đợt 7: 20 dạng Task phổ thông (`taskForms.ts`; nhóm "Dạng phổ thông" ở "+ Task"; ô "Các câu hỏi" viết bằng chữ, `questionText.ts`; bố cục "Bài đọc trái"; FreeQuiz sắp theo dòng; trình bày chung theo token theme) và 8 mẫu mới (3 slide, 3 đối tượng có khối nổi, 2 FreeQuiz). Đã commit cục bộ, chưa đẩy. Chi tiết: `LICH-SU.md` "Đợt 0.10.10". Phiên 30: `0.10.4`–`0.10.9`.

## Việc dở dang (bước kế tiếp)
0. **Kiểm tay `0.10.3`:** đường chia của Block lồng nhau; tay Lề, Khoảng cách của Block gốc Task; Block mới lề 5.
1. **Kiểm tay `0.10.4`:** mẫu card có ảnh dùng ở course khác sau khi mở lại trình duyệt; course bản 9 có ảnh trùng báo đã gộp. `sync.test.ts` #4 thỉnh thoảng nhiễu thời gian.
1a. **Kiểm tay `0.10.5`–`0.10.9`:** ô thay; Thư viện mẫu; Thư viện tài nguyên; chấm có biến thể, đồng hồ Task; đổi bố cục Task "Ảnh + câu hỏi".
1b. **"chạy test" cho `0.10.10`** (kiểm mới: `questionText.test.ts`, `taskForms.test.ts`, `e2e/m10-dang-pho-thong.spec.ts`, "mau-task" ở `m9-do-buoc`; sửa `m10-thu-vien` 86 mẫu). Rồi kiểm tay: chèn vài dạng, điền "Các câu hỏi", xem trình bày trên máy chiếu. Đợt kế: "tay A" rồi đợt 8 (gợi ý mẫu từ nội dung) = `0.10.11`.
2. Chủ sản phẩm duyệt đề nghị sửa đặc tả phiên 27–30 (`LICH-SU.md`) trước khi áp vào `SPEC.md`; chọn danh sách Task Card; chốt Block 7 so với 9 dạng.
3. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình (làm sau, không đổi schema; kế hoạch mốc 10 Q9 để mốc sau).

## Chờ duyệt (mục trong `LICH-SU.md`)
- **Đợt 0.10.10** (phiên 31): 10 tự quyết (danh mục 8 mẫu mới do Claude chọn vì không đọc được doc Q1; một ô chữ cho mọi câu; dạng 6, 9, 12 trên Quiz Card; dạng 15 sắp theo dòng; bố cục "Bài đọc trái"…) và đề nghị sửa đặc tả §5.3, §6.6, §11.4.
- **Đợt 0.10.2–0.10.9** (phiên 29–30): tự quyết và đề nghị sửa đặc tả của từng đợt (§2.9 / §6, §5.1, §5.2, §6.5, §6.6, §6.10, §8.3, §11.4, §11.6): xem mục "Đợt 0.10.2"–"Đợt 0.10.9" trong `LICH-SU.md`.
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
- Mở phiên: so rev hiện tại với sinceRev. Phiên 29–31: chưa so được (phiên 31: doc không chia sẻ với phiên). Không đổi thì bỏ qua. Có đổi thì chỉ đọc phần chênh lệch. Đồng bộ chỉ khi người dùng nói "đồng bộ".

## Git
- Nhánh làm việc phiên 31: `claude/eager-einstein-apo2v8` (phiên 30: `claude/blissful-johnson-5k6cwe`, đã gộp `origin/main` tới `0.10.9`).
- **Local `main` lệch `origin/main`:** local có 50 commit (từ mốc 7, ví dụ `6150457`) không có trên `origin/main`; `origin/main` có 50 commit khác (từ `09771a8`, mốc 10). Chưa xử lý; cần chủ sản phẩm chọn: giữ `origin/main` làm chuẩn, hay khôi phục lịch sử local.
