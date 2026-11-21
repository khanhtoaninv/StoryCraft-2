# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.10.20` (mốc 10 đợt 14–16: chuẩn hóa chữ, nền thang, Text / Nút / chữ trên Hình theo vai trò, card / Quiz / FreeQuiz theo vai trò). **Đã code, CHƯA CHẠY TEST** (`tsc -b`, `eslint`, `prettier`, `vite build` sạch). Bản trước `0.10.19` test xanh (đơn vị 681/681, trình duyệt 591/591).
- **Mốc:** 0–9 xong. **Mốc 10:** đợt 1–16 đã code (`0.10.1`–`0.10.20`); còn đợt 17–19 chuẩn hóa chữ (kế hoạch `docs/KE-HOACH-CHUAN-HOA-CHU.md`, nay là `0.10.21`–`0.10.23`), kiểm tay A / B, duyệt đóng mốc. `SPEC.md` **bản 2.6** (§7.5 thang chữ theo vai trò).
- **Việc gần nhất (phiên 38, 21/11/2026):** rà soát chữ (`docs/RA-SOAT-CHU.md`), kế hoạch chuẩn hóa chữ, ghi SPEC bản 2.6, code đợt 14–16 (`0.10.20`). Chi tiết: `LICH-SU.md` "Đợt 0.10.20" và "Đề nghị sửa đặc tả" phiên 38.

## Việc dở dang (bước kế tiếp)
1. **Chạy test `0.10.20`** (lệnh "chạy test"): kiểm mới `src/core/typeScale.test.ts`, `e2e/m10-chuan-hoa-chu.spec.ts`. **Dự kiến đỏ** ở kiểm cũ đo cỡ chữ card / nút trên course tạo mới (`m4-theme`, `m6-*`, `m7-*`, `m10-*`…): course mới nay có `type` nên card thân 32 (cũ 24), nút theo khối. Sửa theo từng ca: kiểm cũ thì `delete d.theme.tokens.type` (course cũ), hoặc đổi số chờ.
2. **Xem tay `0.10.20`:** Menu course › Cỡ chữ gốc (32 / 40 / 48 / 56, Gợi ý theo phòng học); Panel Text ô Vai trò; quick menu Text; card / Quiz chữ to hơn (có thể tràn khung cũ, đợt 17 xử lý mật độ).
3. **Code đợt 17–19** khi có lệnh: mật độ tự động + chế độ 2 đủ (mặt Flashcard, ô ảnh, anh em cùng cỡ), nút "Chuẩn hóa chữ" + viết lại mẫu, kiểm toàn diện.
4. **Xem tay `0.10.19`**, Soft Mono, kiểm tay `0.10.3`–`0.10.13`, kiểm tay B rồi duyệt đóng mốc 10.
5. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình.

## Chờ duyệt (mục trong `LICH-SU.md`)
- **Đợt 0.10.20** (phiên 38): 9 tự quyết (một số bản cho 3 đợt; không tăng `version` theme; kích hoạt course cũ bằng chọn cỡ gốc; dòng "cỡ chữ cũ" ở menu thay Panel course; `scale` 1,5 = × 1; Text chèn mới mang vai trò Thân; "Về theme" giữ vai trò; bỏ luật đồng bộ cỡ khi dùng thang mới; mặt Flashcard / ô ảnh để đợt 17).
- **Đợt 0.10.19** (phiên 37): 12 tự quyết (một số bản cho 3 đợt; gói Task kèm Task chung theo vai trò, bỏ trigger trỏ ra ngoài; trùng vai trò dùng bản đang có; chỉ nhận `formatVersion` 10; `task.css`, biến `--t-<màu>`…). Đề nghị sửa đặc tả §8.9, §11.2, §11.4, §12.3.
- **Đã duyệt (phiên 37, sau đóng phiên):** 5 tự quyết theme Soft Mono; đợt `0.10.12` (9 tự quyết), `0.10.13` (17 tự quyết) và đề nghị sửa đặc tả của hai đợt, đã áp `SPEC.md` bản 2.5. Bảng `DE-XUAT-KE-HOACH-MOC-10.md` đã sửa số bản đợt 11–13 (`0.10.19`–`0.10.21`).
- **Còn chờ:** đề nghị sửa đặc tả §11.4 (ẩn mẫu), §6.6 (dạng trình bày) của `0.10.11` chưa tách duyệt (đã ghi vào bản 2.5 gọn); `0.10.2`–`0.10.11`.
- **Đợt 0.10.2–0.10.11** (phiên 29–32): xem các mục "Đợt 0.10.x" trong `LICH-SU.md`.
- **Kế hoạch mốc 10** `docs/DE-XUAT-KE-HOACH-MOC-10.md` bản 2: Q1–Q10 tự quyết theo đề xuất; kiểm lại khi mốc 10 xong.
- **Quy trình kiểm (phiên 30, chưa duyệt):** "chạy test" chỉ chạy kiểm của mốc hiện tại; hồi quy toàn bộ ở "đóng phiên" / "đẩy git".

## Thảo luận chưa chốt
- Bộ kiểu nền / viền / bóng (hoãn); Take note chèn ảnh; chế độ đọc (bậc 2).
- FreeQuiz chưa làm: kéo từ vào ô trống; đảo vị trí giữa các câu.
- Đồng hồ: đưa vào công cụ Trình chiếu (chưa có).
- Gợi ý từng câu (bấm gợi ý của một câu mở Task chung và tô chỗ đó): mới có tô cả Task.
- Game: bàn ở mốc 16. Worksheet là repo riêng, bàn sau.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`)
- Checklist: `Fj36KZwdsp5pqiPnWZwAwm` rev 2174
- Đồng bộ gần nhất: lần 11 (17/11/2026), xem `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev. Không đổi thì bỏ qua. Có đổi thì chỉ đọc phần chênh lệch. Đồng bộ chỉ khi người dùng nói "đồng bộ".
- Phiên 36–37: chưa so rev (chưa đọc doc gốc). Kết quả kiểm tay đợt 8–10 (A1–A15, B1–B7 đạt) đã đồng bộ vào `docs/KIEM-TAY-DOT-8-10.md`.

## Git
- Phiên 38: nhánh `claude/pensive-mayer-8o1oht`, commit cục bộ, **chưa đẩy** (chờ "đẩy git" / "đóng phiên").
- Phiên 37: nhánh `claude/youthful-bardeen-5jrii8`. Mọi việc (SPEC bản 2.5, `0.10.19` đợt 11–13, sửa 3 kiểm) đã đẩy và gộp `main` lúc đóng phiên.
