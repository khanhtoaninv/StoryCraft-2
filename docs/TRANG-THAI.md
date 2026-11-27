# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục; bản 3.3). Các mốc: `docs/KE-HOACH-DUNG.md`. Mô hình vận hành: `docs/MO-HINH-VAN-HANH.md` (bản chụp rev 25; `SPEC.md` thắng khi lệch). Kiến trúc 3.2: `docs/KIEN-TRUC.md` 12.8.

## Bàn giao
- **Phiên bản app:** `0.12.57` (phiên 50, 27/11/2026): hộp chọn nội dung mới, **chưa chạy test**. Test gần nhất `0.12.56` **mức 2**: đơn vị 815/815, máy chủ 152/152, trình duyệt `m12-*` 88 đạt / 6 đỏ / 3 bỏ qua, 4 tệp đỏ chạy 1 luồng đạt 20/20. Đầy đủ gần nhất `0.12.47`: 731 đạt, 8 đỏ. Chrome thật: đặt `PW_CHROMIUM`.
- **Mốc:** 0–10 xong. Mốc 11: chỉ duyệt phần nền. **Mốc 12:** bản 3.0 và 3.2 (`0.12.22`–`0.12.30`) đã code, chạy test; chờ kiểm tay và duyệt mốc.
- **Phiên 49:** sửa UI theo bản phác (`0.12.32`–`0.12.41`), chấm lại 18 màn: 7,7/10.

## Việc dở dang (bước kế tiếp)
- **Giáo trình, Thư viện, Kiểm duyệt (`0.12.52`–`0.12.56`):** đã code theo `docs/KE-HOACH-GIAO-TRINH-KIEM-DUYET.md`. Di chuyển `sys/0013`, `sch/0015`. **Còn:** test mức 3, xem trên màn thật. Tự quyết: `LICH-SU.md` "Đợt 0.12.52", "0.12.55".
- **Hộp chọn nội dung (`0.12.57`):** đã code theo bản phác `https://claude.ai/artifact/1XbSrMKKNogPx1Yq6EJrRr`, kèm khôi phục "Nhân bản về Của tôi" với bài Hệ thống. **Còn:** test, xem trên màn thật (`LICH-SU.md` "Đợt 0.12.57").
- **Thư viện (`0.12.51`):** khóa, tag, set, "+ Tạo mới"; di chuyển `sys/0012`. Chưa xem trên màn thật.
- **Lịch dạy và Trang buổi (`0.12.50`):** 2 lỗi và ca `m12-lich` đã sửa ở `0.12.51`, test đạt; chưa xem trên màn thật. Di chuyển `sch/0014`.
- **Kế hoạch UI 8,5 (đã duyệt 26/11):** `docs/KE-HOACH-UI-MOC-12-DAT-8-5.md`. **Đã code cả 6 đợt** A–F `0.12.42`–`0.12.47` (`LICH-SU.md` "Đợt A 0.12.42" và "Đợt B–F", có 11 Tự quyết).
  - **`0.12.48`** (sửa lỗi sau test; chưa chứng minh hết 6 ca chậm) và **`0.12.49`** (lăn chuột): xem `LICH-SU.md`.
  - **Còn lại:** "chạy test", chụp 18 màn ở 1280 và 1440, chấm lại (màn 4, 5, 14, 15 đã đổi ở `0.12.50`).
- **Đã duyệt:** TB ≥ 8,5, không màn < 8; không sửa tên / email ở Admin; thẻ chọn + xác nhận (màn 2, 9); bỏ 2 ô số màn Hôm nay; Thư viện "Xem thêm" sau 24 thẻ; người dùng tự chấm màn 2, 5, 9 sau khi chạy test.
- Cách chụp, chấm lại, e2e cổng riêng: `docs/CHUP-CHAM-LAI-UI.md`. Cổng 5173/8787 là của người dùng, không dùng / tắt.
- Tạm, không commit: `playwright.tam.config.ts`, `vite.tam.config.ts` (nội dung có trong tài liệu trên).

## Việc khác còn lại
1. **Người dùng kiểm tay** theo `docs/KIEM-TAY-MOC-12.md` (mục Q là 3.2; có mục "Lỗi đã biết"; demo `docs/DEMO.md`), rồi duyệt mốc 12. Diễn tập bước 6; chấm 4 vai (GV ≥ 7.5, VH ≥ 7.5, HV ≥ 7.0, Admin ≥ 7.0).
2. Chưa làm của 3.2: portfolio trong hồ sơ học sinh.
3. Triển khai dữ liệu thật: trên bản `0.12.21` chạy `npm run van-hanh -- sao-luu` trước, rồi `chuyen-32`; cần Cloudflare (Q8).
4. Danh sách chậm khi dữ liệu e2e phình (chạy mỗi lượt trên kho sạch); ca `m12-*` chập chờn khi chạy song song.
5. Bảng bài / mẫu / giáo trình mốc 11 ở kho trường (chỉ đọc): bỏ sau khi chuyển trên máy chủ thật. Làm nóng đệm `0.11.6` (`Teach.tsx`): xem ở mốc 13.
6. Còn mở: mẫu báo cáo chi tiết, bộ khởi đầu, dạy thử; nền mốc 10 (tay chữ / header / Aa / ảnh card / Submit; máy chiếu thật; `DocBlock` K29, K32).

## Chờ duyệt
- Tự quyết `0.12.57` (10 mục).
- Tự quyết `0.12.55` (8 mục), `0.12.52` (13 mục), `0.12.51` (12 mục), `0.12.50` (16 mục).
- Tự quyết `0.12.43`–`0.12.47` (`LICH-SU.md` "Đợt B–F").
- Tự quyết `0.12.42`: đọc bài qua thư viện chung cả khi có "Của tôi"; không thêm "thử lại" ở `Teach`; test tràn không bắt chữ cắt "…".
- Tự quyết `0.12.35`–`0.12.39`: tệp sản phẩm phải đăng nhập mới mở; Admin không có "Xóa tài khoản".
- Tự quyết `0.12.1`–`0.12.8`, `0.12.22`–`0.12.30` (`ops` giữ; "Cũng là giáo viên" theo trường mình Vận hành; định mức Unit 1–20; xếp lớp hiệu lực từ 0 giờ; …).
- `0.12.17`, `0.12.15` còn "Tự quyết"; để sau: Phụ đạo (mốc 16), báo cáo (mốc 15), bản điện thoại.
- Ảnh phác 14 màn mốc 12: `https://claude.ai/artifact/8sCAmDPrQAv9ag6sB5rnUK`.

## Thảo luận chưa chốt
- Take note chèn ảnh; chế độ đọc (bậc 2). FreeQuiz: kéo từ vào ô trống, đảo vị trí giữa câu.
- Gợi ý từng câu Task chung; Game (mốc 17); Worksheet là repo riêng.
- Hạn giữ bản sao lưu (đang mãi); khôi phục cả `sys`.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`); checklist `Fj36KZwdsp5pqiPnWZwAwm` rev 2174. Đồng bộ gần nhất: lần 11 (17/11/2026), `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev với sinceRev; không đổi thì bỏ qua. Phiên 36–48 chưa so.

## Git
- Phiên 50, nhánh `claude/mo-phien-5392cb`: đã gộp `main` cục bộ đến `0.12.57`; đặc tả 3.3 và phần sau chưa gộp. Chưa đẩy.
- Thư mục chính còn thay đổi chưa commit ở `package-lock.json` (có sẵn, không đụng).
- Commit bằng biến `GIT_AUTHOR_*`, `GIT_COMMITTER_*` (git chưa đặt danh tính).
