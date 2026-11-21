# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.10.12` (mốc 10 đợt 9: sửa lỗi và làm mọi việc còn lại của kế hoạch kiểm tay mốc 10). **Đã chạy test:** đơn vị 619/619; trình duyệt 557/557 (toàn bộ, 21/11/2026).
- **Mốc:** 0–9 xong. **Mốc 10 đang làm**: `0.10.1`–`0.10.12` đã code (đối chiếu từng bản với kế hoạch ở `DE-XUAT-KE-HOACH-MOC-10.md` §10, bảng "Đồng bộ với code"). Còn lại theo kế hoạch: ô nhập / gợi ý (`0.10.13`), Task chung (`0.10.14`–`0.10.15`), liên kết, xuất / nhập, Ctrl K, sửa bằng code (`0.10.16`–`0.10.18`). `SPEC.md` bản 2.2.
- **Việc gần nhất (phiên 33, 21/11/2026):** `0.10.12`: sửa D7-32 (đáp án xáo nhảy chỗ), D6-03 (Panel Cỡ ảnh theo cỡ thật), D7-10 (đối tượng mới chèn sau đối tượng đang chọn, thành khối Thêm), D7-14 (Ghép cặp thẳng hàng), D5-06 / D7-15 (ô gõ đều, thấp), D5-05 (Đúng / Sai 2 ô và 3 ô cùng dạng); D4-03 / D4-08 (tên tệp mở Thư viện tài nguyên, "Chọn từ thư viện"); card Sơ đồ "Hiện dần khi bấm" (Sơ đồ tư duy, Dòng thời gian, Các bước); Bảng từ vựng thành Flashcard; Thư viện tài nguyên có Không dùng, Thùng rác 30 ngày, sắp Tên / Ngày, Lưới / Hàng, Đổi tệp; Quiz Card "Trang câu hỏi"; bỏ Đồng hồ Task. Chi tiết: `LICH-SU.md` "Đợt 0.10.12".

## Việc dở dang (bước kế tiếp)
0. (Đã xong) Chạy test `0.10.12` xanh; xem "Đợt 0.10.12" trong `LICH-SU.md`.
1. **Kiểm tay `0.10.12`:** D7-32 dạy thử FreeQuiz Chọn một; kéo tay chia vùng rồi xem Panel Cỡ ảnh; thêm Text khi đang chọn Quiz Card; dạng 5, 6 trên máy chiếu; Thư viện tài nguyên (thùng rác, Đổi tệp, Chọn từ thư viện); Trang câu hỏi Tự ngắt khi đầy; hiện dần 3 dạng trình bày.
2. **Kiểm tay `0.10.3`–`0.10.11`:** như kế hoạch kiểm tay mốc 10 (doc `DgSL6AHKAnaYEbFdwkznGq`).
3. Chủ sản phẩm duyệt đề nghị sửa đặc tả (`LICH-SU.md`) trước khi áp vào `SPEC.md`.
4. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình.

## Chờ duyệt (mục trong `LICH-SU.md`)
- **Đợt 0.10.12** (phiên 33): 9 tự quyết (cách hiểu D7-10, D6-03; Dòng thời gian / Các bước dùng Flow; Bảng từ vựng dùng Flashcard; hiện dần là tùy chọn card; thùng rác tự dọn khi mở thư viện; Tự ngắt khi đầy; bỏ Đồng hồ). Đề nghị sửa đặc tả §4, §5, §6, §11.6.
- **Đợt 0.10.11** (phiên 32): tự quyết và đề nghị sửa đặc tả §6.6, §11.4.
- **Đợt 0.10.2–0.10.10** (phiên 29–31): xem các mục "Đợt 0.10.x" trong `LICH-SU.md`.
- **Kế hoạch mốc 10** `docs/DE-XUAT-KE-HOACH-MOC-10.md` bản 2: Q1–Q10 tự quyết theo đề xuất; kiểm lại khi mốc 10 xong.
- **Quy trình kiểm (phiên 30, chưa duyệt):** "chạy test" chỉ chạy kiểm của mốc hiện tại; hồi quy toàn bộ ở "đóng phiên" / "đẩy git".

## Thảo luận chưa chốt
- Bộ kiểu nền / viền / bóng (hoãn); Take note chèn ảnh; chế độ đọc (bậc 2).
- FreeQuiz chưa làm: kéo từ vào ô trống; đảo vị trí giữa các câu.
- Đồng hồ: đưa vào công cụ Trình chiếu (chưa có).
- Game: bàn ở mốc 16. Worksheet là repo riêng, bàn sau.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`)
- Checklist: `Fj36KZwdsp5pqiPnWZwAwm` rev 2174
- Đồng bộ gần nhất: lần 11 (17/11/2026), xem `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev. Không đổi thì bỏ qua. Có đổi thì chỉ đọc phần chênh lệch. Đồng bộ chỉ khi người dùng nói "đồng bộ".
- Phiên 32: không so được (doc Claude Docs `DgSL6AHKAnaYEbFdwkznGq` là kế hoạch kiểm tay, không phải doc đợt dùng thử).

## Git
- Nhánh làm việc: `claude/festive-johnson-i4w1bo`. Phiên 34 đóng: đẩy nhánh và gộp `main` (`0.10.12`, kết quả test `b041108`, đồng bộ kế hoạch `fddbc68`).
