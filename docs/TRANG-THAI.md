# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục; bản 3.2). Các mốc: `docs/KE-HOACH-DUNG.md`. Mô hình vận hành: `docs/MO-HINH-VAN-HANH.md` (bản chụp rev 25; `SPEC.md` thắng khi lệch). Kiến trúc 3.2: `docs/KIEN-TRUC.md` 12.8.

## Bàn giao
- **Phiên bản app:** `0.12.43` (phiên 50, đợt B). **Test `0.12.42`:** đơn vị 807/809 (2 đỏ do Windows: `courseCheck` CRLF, `tokensScan` đường dẫn `\`); máy chủ 140/140 (`mang`, `phong` báo EPERM khi dọn thư mục tạm); trình duyệt 722 đạt, **3 đỏ**, 4 bỏ qua: 2 ca Học vụ của `m12-ui-khong-tran` (lỗi của test, xem dưới), `m12-ui-quan-ly` Duyệt bài chập chờn (chạy lại 3/3 đạt). Muốn dùng Chrome thật thì đặt `PW_CHROMIUM` (ca webcam cần Chromium của Playwright).
- **Mốc:** 0–10 xong. Mốc 11: chỉ duyệt phần nền. **Mốc 12:** bản 3.0 và 3.2 (`0.12.22`–`0.12.30`) đã code, chạy test; chờ kiểm tay và duyệt mốc.
- **Phiên 49:** sửa UI theo bản phác, 8 đợt `0.12.32`–`0.12.39` (`docs/DE-XUAT-SUA-UI-MOC-12-THEO-BAN-PHAC.md`), thêm `0.12.40`–`0.12.41` sửa ca đỏ; chấm lại 18 màn: 7,7/10 (cũ 5,6). Đổi dữ liệu: `sch/0013_nhan_xet` (`session_comments`), `sys/0011_dien_thoai` (`users.phone`).

## Việc dở dang (bước kế tiếp)
- **Kế hoạch lên 8,5, đã duyệt 26/11:** `docs/KE-HOACH-UI-MOC-12-DAT-8-5.md` (chỗ thiếu từng màn, 6 đợt).
  - **A `0.12.42` đã code, đã chạy test** (`LICH-SU.md` "Đợt A 0.12.42"): màn 9 `storage.load` chờ tài khoản, đọc qua thư viện chung; màn 5 ngăn hết tràn; test mới `e2e/m12-ui-khong-tran.spec.ts`: màn 5, khung xem trước đạt. Còn sửa test: màn 3 chờ khối `gt` nên đỏ khi chưa có giáo trình (cần tự tạo giáo trình). Bản tạm bỏ chỗ chờ đó, chạy trên dữ liệu sạch: đạt 2/2. **Bước kế tiếp:** lệnh "code" (sửa test, đợt B `0.12.43`).
  - B lỗi hiển thị chung · C màn 1, 2, 9 · D 3, 6a–c · E 4, 5, 14, 15 · F 8, 10, 11a–c, 12, 16A (`0.12.43`–`0.12.47`). Sau F: chạy test, chụp và chấm lại.
- **Đã duyệt:** TB ≥ 8,5, không màn < 8; không sửa tên / email ở Admin; thẻ chọn + xác nhận (màn 2, 9); bỏ 2 ô số màn Hôm nay; Thư viện "Xem thêm" sau 24 thẻ; người dùng tự chấm màn 2, 9 sau đợt C, màn 5 nên chấm sau E.
- Cách chụp, chấm lại, e2e cổng riêng: `docs/CHUP-CHAM-LAI-UI.md`. Cổng 5173/8787 là của người dùng, không dùng / tắt.
- Tạm, không commit: `playwright.tam.config.ts`, `vite.tam.config.ts` (nội dung có trong tài liệu trên), `.wrangler/e2e-0.12.39`, `e2e-0.12.40`, `xem-0.12.39`, `chup-0.12.41`.

## Việc khác còn lại
1. **Người dùng kiểm tay** theo `docs/KIEM-TAY-MOC-12.md` (mục Q là 3.2; có mục "Lỗi đã biết"; demo `docs/DEMO.md`), rồi duyệt mốc 12. Diễn tập bước 6; chấm 4 vai (GV ≥ 7.5, VH ≥ 7.5, HV ≥ 7.0, Admin ≥ 7.0).
2. Chưa làm của 3.2: portfolio trong hồ sơ học sinh.
3. Triển khai dữ liệu thật: trên bản `0.12.21` chạy `npm run van-hanh -- sao-luu` trước, rồi `chuyen-32`; cần Cloudflare (Q8).
4. `/lib/running` chậm khi dữ liệu e2e phình; ca `m12-*` chập chờn ở 4 luồng.
5. Bảng bài / mẫu / giáo trình mốc 11 ở kho trường (chỉ đọc): bỏ sau khi chuyển trên máy chủ thật. Làm nóng đệm `0.11.6` (`Teach.tsx`): xem ở mốc 13.
6. Còn mở: mẫu báo cáo chi tiết, bộ khởi đầu, dạy thử; nền mốc 10 (tay chữ / header / Aa / ảnh card / Submit; máy chiếu thật; `DocBlock` K29, K32).

## Chờ duyệt
- Tự quyết `0.12.42`: đọc bài qua thư viện chung cả khi có "Của tôi"; không thêm "thử lại" ở `Teach`; test tràn không bắt chữ cắt "…".
- Tự quyết `0.12.35`–`0.12.39` (`LICH-SU.md`): tệp sản phẩm phải đăng nhập mới mở; Admin không có "Xóa tài khoản"; "Đang dùng ở" không liệt kê từng buổi (đợt C sẽ thêm).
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
- Đóng phiên 49 (26/11/2026): nhánh `claude/mo-phien-ccceb4` đã đẩy, gộp fast-forward vào `main` và đẩy `main` (người dùng đồng ý dù còn các ca đỏ do Windows nêu ở mục Bàn giao). Phiên mới làm từ `main`.
- Thư mục chính còn thay đổi chưa commit ở `package-lock.json` (có sẵn, không đụng). Tệp tạm nói trên nằm ở worktree `mo-phien-ccceb4`.
- Bản cũ của tệp này ở stash `ccceb4-trang-thai-cu-truoc-sua-ui`. Commit bằng biến `GIT_AUTHOR_*`, `GIT_COMMITTER_*` (git chưa đặt danh tính).
