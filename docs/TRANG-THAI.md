# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.10.32` (đợt 29: khối nút viền / bóng, màu Auto, nhún khi bấm). **Đã chạy test (22/11/2026):** đơn vị 734/734, máy chủ 15/15, trình duyệt 626/626 (đã sửa 2 kiểm cũ `m10-chuan-hoa-chu-2:55`, `m10-chuan-hoa-chu:137`).
- **Mốc:** 0–10 xong (chủ sản phẩm duyệt đóng mốc 10 ngày 22/11/2026). **Mốc 11 sẵn sàng, chưa code.** `SPEC.md` **bản 2.8**.
- **Việc gần nhất (phiên 41, 22/11/2026):** sửa 2 kiểm đỏ, chạy test xanh; rà mốc 11; viết `DE-XUAT-KE-HOACH-MOC-11.md` bản 2 và `KIEN-TRUC.md` bản 2 (K1′ Durable Object SQLite mỗi trường); chốt Q1–Q10; duyệt tất cả; áp SPEC 2.8.

## Việc dở dang (bước kế tiếp)
0. **Chờ lệnh "code" đợt `0.11.1`** (nền máy chủ thật: API `/api/v1/`, tệp di chuyển `server/migrations/{sys,sch}`, `schoolDb()`, hàm `can()` theo bảng 7.1, `npm run seed:server`). Ràng buộc: clone về PC chạy được, không cần Cloudflare. Chín đợt và thước đo ở `docs/DE-XUAT-KE-HOACH-MOC-11.md`.
1. Việc nền của mốc 10 (không chặn mốc 11): xem tay chữ Gọn / Rất gọn, "Chữ chiếu xa", cuộn khi dạy, "Tách Task tại đây", khung Link, gợi ý vai trò, header, nút Aa, phóng Block, ảnh card, nút Submit; kiểm máy chiếu thật (phiếu 10 câu, ghi `KIEM-THU-TAY.md`).
2. **Chuẩn hóa thông số khối** (`DE-XUAT-CHUAN-HOA-THONG-SO-KHOI.md`; chưa code, chờ lệnh): 4 mức bóng, bo đồng tâm, viền ≥ 3 : 1, lớp mờ chữ trên ảnh; cần quyết cách xử lý mẫu tự lưu.
3. Còn chưa làm: P9 (chế độ đọc màn nhỏ, mốc 12), danh sách lồng trong `DocBlock` (K29), K32 kiểm lại phóng to.
4. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình. `sync.test.ts` #4 dao động, không phải lỗi.
5. Mở phiên sau: kiểm cách đồng bộ rev doc dùng thử (doc `QU5p2pjJRR5U6N1PaQxXyr` không đọc được từ tài khoản phiên 41; cần chia sẻ).

## Chờ duyệt
- Không còn mục chờ duyệt: chủ sản phẩm "duyệt tất cả" (22/11/2026) gồm mốc 10, các tự quyết và đề nghị sửa đặc tả đã áp, mốc 11. Chi tiết trong `LICH-SU.md` (mục "Duyệt mốc 10 và chuẩn bị mốc 11").
- Sẽ hỏi lại khi duyệt đợt: Q4–Q10 mốc 11 (tự quyết theo đề xuất), K1′.

## Thảo luận chưa chốt
- Take note chèn ảnh; chế độ đọc (bậc 2). FreeQuiz: kéo từ vào ô trống, đảo vị trí giữa các câu.
- Đồng hồ vào công cụ Trình chiếu; gợi ý từng câu của Task chung; Game ở mốc 16; Worksheet là repo riêng.
- Kiểm lại giới hạn dung lượng và cách khôi phục của Durable Object SQLite trước khi chạy thật (đợt 9).

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`); checklist `Fj36KZwdsp5pqiPnWZwAwm` rev 2174. Đồng bộ gần nhất: lần 11 (17/11/2026), `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev; không đổi thì bỏ qua. Phiên 36–41 chưa so rev.

## Git
- Phiên 41: nhánh `claude/admiring-ritchie-oiic6u`. Gộp `main` khi có lệnh "đóng phiên".
