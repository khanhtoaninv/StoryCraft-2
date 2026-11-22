# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.11.6` (mốc 11 đợt 1–6). **Chưa chạy test** cho `0.11.5`, `0.11.6`. Lần chạy gần nhất (bản `0.11.4`, 22/11/2026): đơn vị 745/745, máy chủ 42/42, trình duyệt 642/643 (m9-do-buoc bước 3 không ổn định, đã sửa ở `0.11.5`).
- **Mốc:** 0–10 xong. **Mốc 11:** đợt 1–6 đã code (`0.11.1`, `0.11.4`, `0.11.6`); đợt 7–9 chưa. Kế hoạch `docs/DE-XUAT-KE-HOACH-MOC-11.md` bản 2, `KIEN-TRUC.md` bản 2 (đã duyệt). `SPEC.md` bản 2.8.
- **Việc gần nhất (phiên 41):** đợt 1–4 (API v1, đăng nhập, quản trị trường, học sinh vào lớp); đợt 5–6 `0.11.6`: bài giảng trên máy chủ (khóa sửa, chỉ xem, gói theo `seq`, bản chụp R2), hàng chờ `outbox` khi mất mạng, bản nháp K2, tài nguyên R2. Chi tiết: `LICH-SU.md` "Đợt 0.11.1–0.11.4", "Đợt 0.11.6".

## Việc dở dang (bước kế tiếp)
0. **Chạy test** đợt 1–6 (lệnh "chạy test"): `npm test`, `npm run test:server` (mới: `m11-bai-giang`; `m11-cach-ly` mở rộng), `npm run test:e2e` (mới: `m11-bai-may-chu`, `m11-mat-mang`; hồi quy, gồm `m9-do-buoc` đã sửa). Rủi ro: kiểm cũ dùng IndexedDB bản 4 (nay bản 5); kiểm m11 cũ đăng nhập rồi về trang chủ (nay danh sách là của trường).
1. Sau khi xanh: đợt 7 `0.11.7` (Kho bài, Giáo trình, Mẫu, Take note, Storyline theo trường).
2. Việc nền mốc 10: xem tay chữ / header / Aa / ảnh card / Submit; kiểm máy chiếu thật; "Chuẩn hóa thông số khối" chưa code.
3. Còn chưa làm: P9 (mốc 12), danh sách lồng `DocBlock` (K29), K32. Hạn chế 0.7.32 giữ nguyên.

## Chờ duyệt
- **Đợt 0.11.6:** 10 tự quyết (tách tài nguyên ở máy chủ, khóa theo tab, quyền theo bảng 7.1, khóa R2 theo `seq`, xóa hẳn chỉ từ Thùng rác…) và đề nghị sửa §11.1, §11.2. Xem `LICH-SU.md`.
- **Đợt 0.11.1–0.11.4:** 14 tự quyết (mã lớp qua `join_codes`, cookie Secure khi HTTPS, PIN PBKDF2 10.000 vòng, quyền thêm `school.read` / `students.*`, PIN chỉ hiện một lần, màn trên hash, trang chủ vẫn cục bộ tới đợt 5, buổi tối giản…) và đề nghị sửa §15, §8.1 / §9. Xem `LICH-SU.md`.
- Hỏi lại khi duyệt mốc 11: Q4–Q10 (tự quyết theo đề xuất), K1′.

## Thảo luận chưa chốt
- Take note chèn ảnh; chế độ đọc (bậc 2). FreeQuiz: kéo từ vào ô trống, đảo vị trí giữa các câu.
- Đồng hồ vào công cụ Trình chiếu; gợi ý từng câu của Task chung; Game ở mốc 16; Worksheet là repo riêng.
- Kiểm lại giới hạn dung lượng và cách khôi phục của Durable Object SQLite trước khi chạy thật (đợt 9).

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`); checklist `Fj36KZwdsp5pqiPnWZwAwm` rev 2174. Đồng bộ gần nhất: lần 11 (17/11/2026), `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev; không đổi thì bỏ qua. Phiên 36–41 chưa so rev (phiên 41: doc không đọc được từ tài khoản này).

## Git
- Phiên 41: nhánh `claude/admiring-ritchie-oiic6u` (đã đẩy tới duyệt mốc 10). Gộp `main` khi có lệnh "đóng phiên".
