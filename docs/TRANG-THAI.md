# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục; bản 3.2). Các mốc: `docs/KE-HOACH-DUNG.md`. Mô hình vận hành: `docs/MO-HINH-VAN-HANH.md` (bản chụp rev 25; `SPEC.md` thắng khi lệch). Kiến trúc 3.2: `docs/KIEN-TRUC.md` 12.8.

## Bàn giao
- **Phiên bản app:** `0.12.51` (phiên 50, Thư viện đợt A–C và sửa lỗi `0.12.50`). Test mức 2: đơn vị 812/814 (2 đỏ do Windows), máy chủ 145/146 (1 ca cũ; `mang`, `phong` EPERM), trình duyệt 28 tệp 120 đạt, 0 đỏ, 6 bỏ qua (`LICH-SU.md` "Test mức 2 của 0.12.51"). Test đầy đủ gần nhất `0.12.47`: trình duyệt 731 đạt, **8 đỏ**. Muốn dùng Chrome thật thì đặt `PW_CHROMIUM`.
- **Mốc:** 0–10 xong. Mốc 11: chỉ duyệt phần nền. **Mốc 12:** bản 3.0 và 3.2 (`0.12.22`–`0.12.30`) đã code, chạy test; chờ kiểm tay và duyệt mốc.
- **Phiên 49:** sửa UI theo bản phác (`0.12.32`–`0.12.41`), chấm lại 18 màn: 7,7/10.

## Việc dở dang (bước kế tiếp)
- **Thư viện (`0.12.51`):** đã code cả 3 đợt theo `docs/KE-HOACH-THU-VIEN.md` (khóa thay duyệt, tag, set, "Của tôi", "+ Tạo mới", ☰ course trên máy), **chưa xem trên màn thật**. Di chuyển dữ liệu mới `sys/0012`. Tự quyết: `LICH-SU.md` "Đợt 0.12.51". Còn: sửa ca cũ `m11-bai-giang` và ca KB1b.2 (chờ "code"); mức 3 trước khi đẩy.
- **Lịch dạy và Trang buổi (`0.12.50`):** 2 lỗi và ca `m12-lich` đã sửa ở `0.12.51`, test đạt; chưa xem trên màn thật. Di chuyển `sch/0014`.
- **Kế hoạch UI 8,5 (đã duyệt 26/11):** `docs/KE-HOACH-UI-MOC-12-DAT-8-5.md`. **Đã code cả 6 đợt** A–F `0.12.42`–`0.12.47` (`LICH-SU.md` "Đợt A 0.12.42" và "Đợt B–F", có 11 Tự quyết).
  - **`0.12.48`** (sửa lỗi sau test; chưa chứng minh hết 6 ca chậm) và **`0.12.49`** (lăn chuột): xem `LICH-SU.md`.
  - **Còn lại:** "chạy test", chụp 18 màn ở 1280 và 1440, chấm lại (màn 4, 5, 14, 15 đã đổi ở `0.12.50`).
- **Đã duyệt:** TB ≥ 8,5, không màn < 8; không sửa tên / email ở Admin; thẻ chọn + xác nhận (màn 2, 9); bỏ 2 ô số màn Hôm nay; Thư viện "Xem thêm" sau 24 thẻ; người dùng tự chấm màn 2, 5, 9 sau khi chạy test.
- Cách chụp, chấm lại, e2e cổng riêng: `docs/CHUP-CHAM-LAI-UI.md`. Cổng 5173/8787 là của người dùng, không dùng / tắt.
- Tạm, không commit: `playwright.tam.config.ts`, `vite.tam.config.ts` (nội dung có trong tài liệu trên), `.wrangler/e2e-0.12.39`, `e2e-0.12.40`, `xem-0.12.39`, `chup-0.12.41` (ở worktree `mo-phien-ccceb4`).

## Việc khác còn lại
1. **Người dùng kiểm tay** theo `docs/KIEM-TAY-MOC-12.md` (mục Q là 3.2; có mục "Lỗi đã biết"; demo `docs/DEMO.md`), rồi duyệt mốc 12. Diễn tập bước 6; chấm 4 vai (GV ≥ 7.5, VH ≥ 7.5, HV ≥ 7.0, Admin ≥ 7.0).
2. Chưa làm của 3.2: portfolio trong hồ sơ học sinh.
3. Triển khai dữ liệu thật: trên bản `0.12.21` chạy `npm run van-hanh -- sao-luu` trước, rồi `chuyen-32`; cần Cloudflare (Q8).
4. `/lib/running` và các danh sách chậm khi dữ liệu e2e phình ("Đang tải…" > 10 s); ca `m12-*` chập chờn ở 4 luồng.
5. Bảng bài / mẫu / giáo trình mốc 11 ở kho trường (chỉ đọc): bỏ sau khi chuyển trên máy chủ thật. Làm nóng đệm `0.11.6` (`Teach.tsx`): xem ở mốc 13.
6. Còn mở: mẫu báo cáo chi tiết, bộ khởi đầu, dạy thử; nền mốc 10 (tay chữ / header / Aa / ảnh card / Submit; máy chiếu thật; `DocBlock` K29, K32).

## Chờ duyệt
- Tự quyết `0.12.51` (12 mục), `0.12.50` (16 mục).
- Tự quyết `0.12.43`–`0.12.47` (`LICH-SU.md` "Đợt B–F"): 5 số phiên bản cho một lệnh; màn 3 chưa có "lesson lớp đã dạy chưa" (cần truy vấn); 6b không có set; màn 15 chỉ "Sao chép cả lớp"; 16A giữ chữ "Vào buổi"; …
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
- Phiên 50, nhánh `claude/mo-phien-5392cb`: đến `0.12.49` **đã gộp `main` cục bộ**; sau đó **đã gộp `0.12.50`** (khi test mức 2 chưa xong) và **`0.12.51`** (sau test mức 2, còn 1 ca cũ đỏ); chưa đẩy.
- Thư mục chính còn thay đổi chưa commit ở `package-lock.json` (có sẵn, không đụng).
- Commit bằng biến `GIT_AUTHOR_*`, `GIT_COMMITTER_*` (git chưa đặt danh tính).
