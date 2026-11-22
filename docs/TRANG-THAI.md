# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.11.9` (mốc 11 đợt 1–9). Chạy test `0.11.8` (22/11/2026): đơn vị 757/757, máy chủ 58/58, trình duyệt 660/660. `0.11.9` **chưa chạy test**.
- **Mốc:** 0–10 xong. **Mốc 11:** đợt 1–9 đã code (`0.11.1`, `0.11.4`, `0.11.6`, `0.11.8`, `0.11.9`). Kế hoạch `docs/DE-XUAT-KE-HOACH-MOC-11.md` bản 2, `KIEN-TRUC.md` bản 2 (đã duyệt). `SPEC.md` bản 2.8.
- **Việc gần nhất (phiên 41):** đợt 1–7 (API v1, đăng nhập, quản trị trường, học sinh, bài giảng trên máy chủ, mất mạng, R2, Kho bài, Giáo trình, Mẫu, Take note, Storyline). Đợt 8 + 9 `0.11.9`: màn "Đưa dữ liệu trên máy lên tài khoản" (`#/dua-len`), Đồng ý theo lớp (thiếu đồng ý tương tác → `actor = anon`), nhật ký truy cập; môi trường `[env.thu]` / `[env.that]`, sao lưu hằng tuần (R2 `backup/` + bucket dự phòng), khôi phục một trường (bảo trì → nạp → kiểm chéo R2), lệnh `npm run van-hanh`. Chi tiết: `LICH-SU.md` "Đợt 0.11.9", "Đợt 0.11.8", "Đợt 0.11.6", "Đợt 0.11.1–0.11.4"; vận hành `docs/VAN-HANH.md`.

## Việc dở dang (bước kế tiếp)
0. **Chạy test** `0.11.9` (lệnh "chạy test"): mới `consentRules.test.ts`, `localUpload.test.ts`, `server/test/m11-dong-y.test.ts`, `server/test/m11-sao-luu.test.ts`, `e2e/m11-dua-len.spec.ts`; hồi quy đủ. Theo dõi ca `m2-editor` Ctrl C/V/D/X chập chờn.
1. Cần tài khoản Cloudflare (người dùng, Q8): một lần triển khai Thử và diễn tập khôi phục (`VAN-HANH.md` mục 6, 7; ghi `KIEM-THU-TAY.md`); kiểm lại giá / giới hạn (`KIEN-TRUC.md` mục 10) và khôi phục theo thời điểm của Durable Object.
2. Duyệt mốc 11 (xem "Chờ duyệt"), rồi mốc 12.
3. Việc nền mốc 10: xem tay chữ / header / Aa / ảnh card / Submit; kiểm máy chiếu thật; "Chuẩn hóa thông số khối" chưa code.
4. Còn chưa làm: P9 (mốc 12), danh sách lồng `DocBlock` (K29), K32. Hạn chế 0.7.32 giữ nguyên.

## Chờ duyệt
- **Đợt 0.11.9:** 14 tự quyết (một số phiên bản cho hai đợt, đồng ý theo lớp + một dòng nhật ký mỗi lần ghi, bằng chứng là chữ, `anon` do máy chủ quyết, quyền `consent.status`, thao tác ghi nhật ký, đưa lên không ghi đè, sao lưu JSON, khôi phục giữ nhật ký / khớp mã lớp / lấy lại tệp từ bucket dự phòng, chưa có hạn giữ bản sao lưu…) và đề nghị sửa KIEN-TRUC 4.3 / 7.1 / 7.3 / 9.2 / 9.3, SPEC §20, §11.1. Xem `LICH-SU.md`.
- **Đợt 0.11.8:** 10 tự quyết (ai sửa Giáo trình, ai chia sẻ mẫu, Bản mới chỉ chủ bài, Storyline bảng riêng / xóa hẳn / khung cô lập / giới hạn cỡ, Take note theo bài…) và đề nghị sửa KIEN-TRUC 4.2 / 7.1, SPEC §16c, §11.3.
- **Đợt 0.11.6:** 10 tự quyết và đề nghị sửa §11.1, §11.2. **Đợt 0.11.1–0.11.4:** 14 tự quyết và đề nghị sửa §15, §8.1 / §9. Xem `LICH-SU.md`.
- Hỏi lại khi duyệt mốc 11: Q4–Q10 (tự quyết theo đề xuất), K1′.

## Thảo luận chưa chốt
- Take note chèn ảnh; chế độ đọc (bậc 2). FreeQuiz: kéo từ vào ô trống, đảo vị trí giữa các câu.
- Đồng hồ vào công cụ Trình chiếu; gợi ý từng câu của Task chung; Game ở mốc 16; Worksheet là repo riêng.
- Hạn giữ bản sao lưu (đang giữ mãi); khôi phục cả `sys` (đang chỉ có tệp).

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`); checklist `Fj36KZwdsp5pqiPnWZwAwm` rev 2174. Đồng bộ gần nhất: lần 11 (17/11/2026), `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev; không đổi thì bỏ qua. Phiên 36–41 chưa so rev (phiên 41: doc không đọc được từ tài khoản này).

## Git
- Phiên 41: nhánh `claude/admiring-ritchie-oiic6u`; `main` đã gộp tới `3cd64fa` (0.11.8). Commit ghi test 0.11.8 và commit 0.11.9 chưa đẩy: đẩy khi có lệnh "đẩy git" hoặc "đóng phiên".
