# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục; bản 3.2). Các mốc: `docs/KE-HOACH-DUNG.md`. Mô hình vận hành: `docs/MO-HINH-VAN-HANH.md` (bản chụp rev 25; `SPEC.md` thắng khi lệch). Kế hoạch giai đoạn 3.2: `docs/DE-XUAT-KE-HOACH-MOC-12-BAN-3-2.md`; kiến trúc 3.2: `docs/KIEN-TRUC.md` 12.8.

## Bàn giao
- **Phiên bản app:** `0.12.39` (phiên 49: Vite dev tự khởi động lại khi `package.json` đổi, `strictPort`; **chưa chạy test**, khi chạy cần thử plugin trong repo thật). **Test `0.12.30` (phiên 48):** máy chủ 140/140; đơn vị 806/809 (3 đỏ do Windows: `courseCheck` CRLF, `tokensScan` đường dẫn `\`, `sync` đo tốc độ chập chờn); trình duyệt 699/699 + 2 bỏ qua (687 ở lượt 4 luồng, 12 ca đỏ chập chờn đạt khi chạy riêng). Chạy trên Windows với Chromium của Playwright; muốn dùng Chrome thật thì đặt `PW_CHROMIUM` (ca webcam cần Chromium của Playwright).
- **Mốc:** 0–10 xong. Mốc 11: chỉ duyệt phần nền. **Mốc 12 (Tổ chức và vận hành):** 8 đợt bản 3.0 + **9 đợt bản 3.2 (`0.12.22`–`0.12.30`) đã code đủ và chạy test**; chờ người dùng kiểm tay rồi duyệt mốc.
- **Việc phiên 48:** mô hình 3.2: Vận hành (đổi nhãn, quản giáo viên, "Cũng là giáo viên"); ba chế độ hiển thị + ba quyết định duyệt; giáo trình Level › Unit › Lesson có mã, định mức, set con trỏ; xếp lớp ở mục Học sinh (ngày hiệu lực, bảo lưu, ngừng, chuyển lớp có duyệt, không xóa học sinh); lịch giai đoạn, tiến độ theo lesson, "Cần biết trước khi dạy"; chuẩn bị buổi ba nhóm, chế độ buổi; điểm danh ba trạng thái, mã vào buổi chỉ khi Live, bỏ PIN, Sau buổi; lệnh `npm run van-hanh -- chuyen-32`; demo 3.2. Chi tiết `LICH-SU.md` các dòng `0.12.22`–`0.12.30`.

## Việc dở dang (bước kế tiếp)
0. **Người dùng kiểm tay** theo `docs/KIEM-TAY-MOC-12.md` (mục Q là phần 3.2; demo ở `docs/DEMO.md`), rồi duyệt mốc 12. Diễn tập demo bước 6; chấm lại 4 vai (GV ≥ 7.5, VH ≥ 7.5, HV ≥ 7.0, Admin ≥ 7.0).
1. **Chưa làm của 3.2 (đợt 6–7):** tải tệp cho sản phẩm học sinh (hiện chỉ dán link; cột `kind`, `hash` đã có), chia sẻ ảnh gửi phụ huynh, portfolio trong hồ sơ học sinh.
2. **Triển khai dữ liệu thật:** trên bản `0.12.21` chạy `npm run van-hanh -- sao-luu` trước khi triển khai `0.12.30` (tệp di chuyển chạy khi khởi động nên sao lưu của lệnh chuyển chỉ che phần lệnh đổi), rồi `chuyen-32`; cần Cloudflare (Q8).
3. **Môi trường kiểm:** `/lib/running` đọc mọi trường nên chậm khi `.wrangler/e2e` phình (xóa thư mục này trước lượt e2e đầy đủ); các ca chạy 4 luồng chập chờn ở nhóm `m12-*`, đạt khi chạy riêng.
4. Tự quyết đợt 1–8 (`0.12.1`–`0.12.8`) và đợt 3.2 (`0.12.22`–`0.12.30`) chờ duyệt khi duyệt mốc (`LICH-SU.md`).
5. Bảng bài / mẫu / note / Storyline / giáo trình mốc 11 còn ở kho trường (chỉ đọc): bỏ ở mốc sau khi đã chuyển trên máy chủ thật. Mã `0.11.6` làm nóng bộ nhớ đệm khi mở màn dạy (`Teach.tsx`): xem ở mốc 13.
6. Còn mở: mẫu báo cáo chi tiết, bộ khởi đầu, dạy thử 1–2 giáo viên; việc nền mốc 10 (xem tay chữ / header / Aa / ảnh card / Submit; máy chiếu thật; `DocBlock` lồng K29, K32).

## Chờ duyệt
- Tự quyết `0.12.22`–`0.12.30`: khóa `ops` giữ; "Cũng là giáo viên" áp cho các trường người đó Vận hành; định mức Unit nhận 1–20; xếp lớp mặc định hiệu lực từ 0 giờ hôm nay; bước demo 6 không có đề nghị chuyển lớp; CLB Nói không giáo trình / lịch; chuyển lớp nhiều em một lúc bỏ (từng em).
- `0.12.17`, `0.12.15` còn các mục "Tự quyết" ở `LICH-SU.md`; để sau: Phụ đạo (mốc 16), cảnh báo sớm / báo cáo (mốc 15), bản điện thoại các màn khác.
- Ảnh phác 14 màn mốc 12: `https://claude.ai/artifact/8sCAmDPrQAv9ag6sB5rnUK`.

## Thảo luận chưa chốt
- Take note chèn ảnh; chế độ đọc (bậc 2). FreeQuiz: kéo từ vào ô trống, đảo vị trí giữa các câu.
- Gợi ý từng câu của Task chung; Game (mốc 17); Worksheet là repo riêng.
- Hạn giữ bản sao lưu (đang giữ mãi); khôi phục cả `sys` (đang chỉ có tệp).

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`); checklist `Fj36KZwdsp5pqiPnWZwAwm` rev 2174. Đồng bộ gần nhất: lần 11 (17/11/2026), `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev; không đổi thì bỏ qua. Phiên 36–48 chưa so rev.

## Git
- Nhánh phiên `claude/mo-phien-ccceb4` (worktree `.claude/worktrees/mo-phien-ccceb4`) gộp vào `main` ở commit đóng phiên 48 (xem `git log -1 main`). Cây sạch.
