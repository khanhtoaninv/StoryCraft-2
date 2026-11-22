# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.11.8` (mốc 11 đợt 1–7). Chạy test `0.11.7` (22/11/2026): đơn vị 751/751, máy chủ 49/49, trình duyệt 651/652 (`m2-editor` "Ctrl C / V / D / X" đỏ một lần, chạy lại 3 lần xanh: nghi chập chờn). `0.11.8` **chưa chạy test**.
- **Mốc:** 0–10 xong. **Mốc 11:** đợt 1–7 đã code (`0.11.1`, `0.11.4`, `0.11.6`, `0.11.8`); đợt 8–9 chưa. Kế hoạch `docs/DE-XUAT-KE-HOACH-MOC-11.md` bản 2, `KIEN-TRUC.md` bản 2 (đã duyệt). `SPEC.md` bản 2.8.
- **Việc gần nhất (phiên 41):** đợt 1–4 (API v1, đăng nhập, quản trị trường, học sinh vào lớp); đợt 5–6 `0.11.6`: bài giảng trên máy chủ (khóa sửa, chỉ xem, gói theo `seq`, bản chụp R2), hàng chờ `outbox` khi mất mạng, bản nháp K2, tài nguyên R2. Đợt 7 `0.11.8`: Kho bài (Hoàn thành / Mở khóa / Bản mới, khóa cả qua API), Giáo trình, Mẫu của tôi / của trường, Take note theo tài khoản, bài Storyline (zip → R2, khung chiếu cô lập). Chi tiết: `LICH-SU.md` "Đợt 0.11.1–0.11.4", "Đợt 0.11.6", "Đợt 0.11.8".

## Việc dở dang (bước kế tiếp)
0. **Chạy test** `0.11.8` (lệnh "chạy test"): mới `courseLife.test.ts`, `storyline.test.ts`, `server/test/m11-kho.test.ts`, `e2e/m11-kho.spec.ts`; `m11-cach-ly` mở rộng; hồi quy đủ. Theo dõi ca `m2-editor` Ctrl C/V/D/X chập chờn.
1. Sau khi xanh: đợt 8 (đưa dữ liệu trên máy lên tài khoản, Đồng ý, nhật ký truy cập).
2. Việc nền mốc 10: xem tay chữ / header / Aa / ảnh card / Submit; kiểm máy chiếu thật; "Chuẩn hóa thông số khối" chưa code.
3. Còn chưa làm: P9 (mốc 12), danh sách lồng `DocBlock` (K29), K32. Hạn chế 0.7.32 giữ nguyên.

## Chờ duyệt
- **Đợt 0.11.8:** 10 tự quyết (ai sửa Giáo trình, ai chia sẻ mẫu, Bản mới chỉ chủ bài, Storyline bảng riêng / xóa hẳn / khung cô lập / giới hạn cỡ, Take note theo bài, admin không có note…) và đề nghị sửa KIEN-TRUC 4.2 / 7.1, SPEC §16c, §11.3. Xem `LICH-SU.md`.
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
