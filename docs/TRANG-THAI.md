# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`. Mô hình vận hành 3.0 (vai trò, thư viện, lớp, buổi, báo cáo, phụ đạo, quyết định đã chốt): `docs/MO-HINH-VAN-HANH.md` (bản chụp Claude Doc rev 25; `SPEC.md` thắng khi lệch).

## Bàn giao
- **Phiên bản app:** `0.12.18` (sửa 34 ca e2e đỏ của `0.12.17` + 3 lỗi thật, **chưa chạy lại test**). `0.12.17`: sửa UX bốn vai S0 → S5 (đơn vị 794/794, máy chủ 120/120, e2e 667/701 trước khi sửa). `0.12.16`: ca e2e `m12-van-hanh` (chưa chạy test). `0.12.15`: giao diện vận hành A–F, đã test (786/786, 118/118, 675/676).
- **Test gần nhất `0.12.13` (phiên 47, sau gộp `main`; `0.12.14` chưa chạy test):** đơn vị 781/781, máy chủ 118/118 (gồm 8 ca demo), trình duyệt 676/676. Trước gộp có 2 ca chập chờn (chạy riêng đạt): `m2-editor` Ctrl C/V/D/X, `m12-lop-hoc-sinh` nhập học sinh từ tệp (theo dõi).
- **Mốc:** 0–10 xong. Mốc 11: chỉ duyệt phần nền. **Mốc 12 (Tổ chức và vận hành):** kế hoạch bản 2 (`docs/DE-XUAT-KE-HOACH-MOC-12.md`, 8 đợt), **đã code đủ 8 đợt**. `SPEC.md` bản 3.0, `KIEN-TRUC.md` mục 12.
- **Việc gần nhất (phiên 47):** `0.12.17` code cả 9 đợt S0–S5 của `docs/DE-XUAT-SUA-UX-BON-VAI.md` (Hành trình lớp, thẻ buổi, bộ chọn chung, một lối dạy, Hôm nay của Điều hành, dạy thay theo khoảng ngày, hàng loạt, lesson nhiều buổi, sản phẩm học sinh, Admin chi tiết, demo diễn tập); bảng mới `sch/0008`, `sys/0007`. Chi tiết: `LICH-SU.md` "Đợt 0.12.17". Trước đó `0.12.15` (giao diện vận hành A–F; `LICH-SU.md` "Đợt 0.12.15").

## Việc dở dang (bước kế tiếp)
0. **Chạy lại test `0.12.18`** (đơn vị, máy chủ, e2e toàn bộ; gồm `0.12.16` `m12-van-hanh` và 7 tệp e2e mới của S0–S5). Ca cũ có thể đỏ do đổi luồng (Lớp của tôi, tab Hành trình, địa chỉ gốc, Thư viện thẻ, Xóa lớp vào Cài đặt): sửa ca theo luồng mới. Rồi đi tay diễn tập (demo bước 6, thẻ "Hướng dẫn diễn tập"), chấm lại 4 vai (mục tiêu GV ≥ 7.5, ĐH ≥ 7.5, HV ≥ 7.0, Admin ≥ 7.0), duyệt đoạn SPEC §15 "Admin chi tiết" (`LICH-SU.md` "Đợt 0.12.17").
1. Test `0.12.10` đã chạy (xem trên). Còn theo dõi ca đơn vị đỏ một lần chưa rõ tên; ca `m12-giao-trinh` lần đỏ 30 s ở dòng 39 chưa tái hiện.
2. Người dùng kiểm tay theo `docs/KIEM-TAY-MOC-12.md`, rồi duyệt mốc 12.
3. Tự quyết đợt 1–8 chờ duyệt khi duyệt mốc (`LICH-SU.md` các mục "Đợt 0.12.1"–"Đợt 0.12.8"), gồm T4 làm khác (lệnh chuyển chéo kho chạy theo lệnh Admin, không tự chạy).
4. Bảng bài / mẫu / note / Storyline / giáo trình mốc 11 còn ở kho trường (chỉ đọc): bỏ ở mốc sau, khi đã chuyển trên máy chủ thật.
5. Cần tài khoản Cloudflare (Q8): triển khai Thử, diễn tập khôi phục, chạy lệnh chuyển trên dữ liệu thật; kiểm lại giá / giới hạn.
6. Mã `0.11.6` còn làm nóng bộ nhớ đệm tài nguyên khi mở màn dạy (`Teach.tsx`); xem lại ở mốc 13.
7. Còn mở: mẫu báo cáo chi tiết, bộ khởi đầu, dạy thử 1–2 giáo viên; việc nền mốc 10 (xem tay chữ / header / Aa / ảnh card / Submit; máy chiếu thật; "Chuẩn hóa thông số khối"; `DocBlock` lồng K29, K32).

## Chờ duyệt
- `0.12.17`: tự quyết và đề nghị sửa `SPEC.md` §15 "Admin chi tiết", §11 (lesson nhiều buổi), §9 (Sắp có) ở `LICH-SU.md` "Đợt 0.12.17".
- `0.12.15`: tự quyết và đề nghị sửa `SPEC.md` §9, §15 (màu trạng thái, khung màn vận hành) ở `LICH-SU.md` "Đợt 0.12.15". Để sau: Phụ đạo (mốc 16), cảnh báo sớm / báo cáo (mốc 15), Admin chi tiết, bản điện thoại các màn khác.
- Tự quyết `0.12.1`–`0.12.8` (hỏi khi duyệt mốc 12), gồm: Học vụ / Admin gỡ bài thì giải phóng khóa soạn còn sót của chủ bài; lesson của buổi tính khi xem, ghi cố định khi bắt đầu; mã nhánh giữ nguyên; trang đầu theo vai; Storyline mốc 11 vào thư viện chung ở dạng đã duyệt.
- Ảnh phác 14 màn mốc 12: `https://claude.ai/artifact/8sCAmDPrQAv9ag6sB5rnUK`.
- Kế hoạch mốc 12 bản 2, B1–B7, P1–P8, T1–T4: đã duyệt 24/11/2026.

## Thảo luận chưa chốt
- Take note chèn ảnh; chế độ đọc (bậc 2). FreeQuiz: kéo từ vào ô trống, đảo vị trí giữa các câu.
- Gợi ý từng câu của Task chung; Game (mốc 17); Worksheet là repo riêng.
- Hạn giữ bản sao lưu (đang giữ mãi); khôi phục cả `sys` (đang chỉ có tệp).
- Lesson có nhiều mục (ảnh phác Giáo trình) hay một mục (dữ liệu 12.2): đang làm một mục.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`); checklist `Fj36KZwdsp5pqiPnWZwAwm` rev 2174. Đồng bộ gần nhất: lần 11 (17/11/2026), `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev; không đổi thì bỏ qua. Phiên 36–46 chưa so rev (phiên 46 đọc doc nhưng không lấy được số rev).

## Git
- Nhánh `claude/prepare-test-doc-milestone-11-5kka40` và `main` cùng gộp tới commit đóng phiên 45 (xem `git log -1 main`). Cây sạch.
