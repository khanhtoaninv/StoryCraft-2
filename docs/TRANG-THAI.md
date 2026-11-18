# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.8.3` (đã code, chưa chạy test). Bản đã kiểm xanh gần nhất: `0.8.2` (đơn vị 471/471, trình duyệt 481/481; typecheck sạch; 18/11/2026).
- **Mốc:** 0–7 xong (người dùng duyệt đóng mốc 7 ngày 18/11/2026). Mốc 8 chưa bắt đầu. Lộ trình mốc 8–17 và kế hoạch chi tiết mốc 8 đã duyệt 18/11/2026; `SPEC.md` bản 2.2 (đã áp đề nghị 0.7.23, 0.7.24 và ký hiệu tắt, 18/11/2026).
- **Việc gần nhất:** phiên 23: duyệt đóng mốc 7; kế hoạch mốc 8 và phần A đã duyệt; sửa đặc tả bản 2.2; code `0.7.35` (3 nút chèn nhãn, nhãn theo màu chữ, gõ tắt nhận dán / bộ gõ), test xanh, kiểm tay đạt.

## Việc dở dang (bước kế tiếp)
1. Kiểm tay 0.7.32 (18/11/2026): người dùng báo đạt cả 6 việc, **trừ ký hiệu tắt** (mục 3 dưới). Chưa ghi chi tiết từng việc vào `LICH-SU.md`.
2. Lỗi mở `0.7.21` mục 16 (chưa code; xem `LICH-SU.md`, mục 0.7.21).
3. Ký hiệu tắt (0.7.35): người dùng kiểm tay đạt (18/11/2026). Xong; chi tiết `LICH-SU.md`, mục "Đợt 0.7.35".
4. Mốc 8 (kế hoạch `DE-XUAT-KE-HOACH-MOC-8.md` bản 2 đã duyệt): phần A đã duyệt. **Đợt 1 (`0.8.1`) và đợt 2 (`0.8.2`) đã code và test xanh** (`LICH-SU.md`, mục "Đợt 0.8.1", "Đợt 0.8.2"; số đo: 285 byte / sự kiện, 5 sự kiện / slide; 12 Tự quyết đã duyệt). **Đợt 3 (`0.8.3`, gói thay đổi bài giảng) đã code, chưa chạy test** (mục "Đợt 0.8.3", có Tự quyết chờ duyệt). Bước kế tiếp: lệnh "chạy test", rồi đợt 4 (`0.8.4`). Mục 10 `KIEN-TRUC.md` là số nháp, đợt 5 thay bằng số đo.
5. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình.
6. Việc nhỏ: đồng bộ `docs/QUICK-MENU.md` với bản 2.2 (mục 1, 4, 6, 8.4.1); `package-lock.json` còn 0.7.10.
7. Mục D lộ trình: người dùng đã duyệt (18/11/2026), trừ **game, để bàn ở mốc 16** (ai nạp nội dung, màn nào, danh sách game đầu; dữ liệu game gắn vào bài và hiện ở công cụ quản lớp, chung bảng điểm với Task / Quiz theo tự quyết đã ghi). Xem `LICH-SU.md`, mục "Duyệt mục D lộ trình". Worksheet là repo riêng, bàn sau.

## Chờ duyệt (mục trong `LICH-SU.md`)
- Mốc 0.6.x và kiểm tay lần 4: người dùng đã duyệt (18/11/2026). Không còn mục chờ.

## Thảo luận chưa chốt
- Panel "Cơ bản ↔ Nâng cao" (tạm chưa động vào); bộ kiểu nền / viền / bóng; độ dài Panel cấp Quiz Card; Take note chèn ảnh; dịch vụ chế độ đọc (bậc 2).
- FreeQuiz chưa làm (theo thiết kế): kéo từ vào ô trống; đảo vị trí giữa các câu.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`)
- Checklist: `Fj36KZwdsp5pqiPnWZwAwm` rev 2174
- Đồng bộ gần nhất: lần 11 (17/11/2026), xem `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev. Không đổi thì bỏ qua. Có đổi thì chỉ đọc phần chênh lệch. Đồng bộ chỉ khi người dùng nói "đồng bộ".

## Git
- Nhánh làm việc: `claude/ecstatic-hopper-nhhdvp`. `main` đã gộp tới 0.7.35 (đóng phiên 23).
- Nhật ký cũ ghi phiên 22 đẩy nhánh `claude/peaceful-rubin-ijrqgo`; khác nhánh hiện tại, cần báo khi mở phiên.
