# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.7.35` (đã code, **chưa chạy test**: chỉ `tsc`, `eslint`, `prettier` sạch). Bản đã kiểm xanh gần nhất: `0.7.34` (đơn vị 449/449, trình duyệt 473/473; typecheck sạch; 18/11/2026).
- **Mốc:** 0–7 xong (người dùng duyệt đóng mốc 7 ngày 18/11/2026). Mốc 8 chưa bắt đầu. Lộ trình mốc 8–17 và kế hoạch chi tiết mốc 8 đã duyệt 18/11/2026; `SPEC.md` bản 2.2 (đã áp đề nghị 0.7.23, 0.7.24 và ký hiệu tắt, 18/11/2026).
- **Việc gần nhất:** duyệt đóng mốc 7; kế hoạch mốc 8 bản 2 đã duyệt; phần A (`KIEN-TRUC.md`, `SU-KIEN-HOC-TAP.md`, Tự quyết K1–K8) đã duyệt.

## Việc dở dang (bước kế tiếp)
1. Kiểm tay 0.7.32 (18/11/2026): người dùng báo đạt cả 6 việc, **trừ ký hiệu tắt** (mục 3 dưới). Chưa ghi chi tiết từng việc vào `LICH-SU.md`.
2. Lỗi mở `0.7.21` mục 16 (chưa code; xem `LICH-SU.md`, mục 0.7.21).
3. **Ký hiệu tắt (0.7.35, đã code, chưa chạy test):** 3 nút chèn nhãn trên thanh Text / Nút, nhãn theo màu chữ, gõ tắt nhận cả dán / bộ gõ. Bước kế tiếp: lệnh "chạy test", rồi người dùng kiểm tay lại. Chi tiết `LICH-SU.md`, mục "Đợt 0.7.35". Kiểm tay 0.7.32 các việc còn lại: người dùng báo đều ổn.
4. Mốc 8 (kế hoạch `DE-XUAT-KE-HOACH-MOC-8.md` bản 2 đã duyệt): phần A đã duyệt; chờ lệnh "code" đợt 1 (`0.8.1`, lớp sự kiện cục bộ). Mục 10 `KIEN-TRUC.md` là số nháp, đợt 5 thay bằng số đo.
5. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình.
6. Việc nhỏ: đồng bộ `docs/QUICK-MENU.md` với bản 2.2 (mục 1, 4, 6, 8.4.1); `package-lock.json` còn 0.7.10.
7. Còn mở ở mục D của đề xuất (chốt khi tới mốc): D1 hay Postgres, chỉ tiêu mốc 9, ai nạp nội dung game, danh sách game đầu, nhà cung cấp giọng / AI. Worksheet là repo riêng, bàn sau.

## Chờ duyệt (mục trong `LICH-SU.md`)
- Mốc 0.6.x còn chờ: 0.6.16–0.6.19 và "kiểm tay lần 4" (không thuộc mốc 7).
- Gợi ý: phiên sau đọc từng mục khi người dùng bắt đầu duyệt, không đọc trước.

## Thảo luận chưa chốt
- Panel "Cơ bản ↔ Nâng cao" (tạm chưa động vào); bộ kiểu nền / viền / bóng; độ dài Panel cấp Quiz Card; Take note chèn ảnh; dịch vụ chế độ đọc (bậc 2).
- FreeQuiz chưa làm (theo thiết kế): kéo từ vào ô trống; đảo vị trí giữa các câu.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`)
- Checklist: `Fj36KZwdsp5pqiPnWZwAwm` rev 2174
- Đồng bộ gần nhất: lần 11 (17/11/2026), xem `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev. Không đổi thì bỏ qua. Có đổi thì chỉ đọc phần chênh lệch. Đồng bộ chỉ khi người dùng nói "đồng bộ".

## Git
- Nhánh làm việc: `claude/ecstatic-hopper-nhhdvp` (đã sửa từ `claude/admiring-mayer-sxtqcn` theo nhánh thật của phiên 23). `main` đã gộp tới 0.7.33.
- Nhật ký cũ ghi phiên 22 đẩy nhánh `claude/peaceful-rubin-ijrqgo`; khác nhánh hiện tại, cần báo khi mở phiên.
