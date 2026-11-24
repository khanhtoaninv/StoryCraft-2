# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.12.11` (`0.12.11`: bỏ tài khoản `soan-*` khỏi `seed:server`, chưa chạy test; `0.12.10` đã chạy test; `0.12.9`: sửa hover thanh audio nút loa + ổn định ca `m2-editor`; `0.12.10`: sửa mất giáo trình mới khi tải chậm). Test `0.12.10` (phiên 46): máy chủ 110/110, trình duyệt 676/676, đơn vị 781/781 (lần chạy đầu đỏ 1 ca chưa rõ tên, chạy lại đạt). Test `0.12.9` đỏ `m12-giao-trinh` (đã sửa ở `0.12.10`). Trước đó `0.12.8` (phiên 45): đơn vị 781/781, máy chủ 110/110 (sửa 2 ca lỗi của test mới), trình duyệt 673/674 (ca đỏ `m2-editor` "Ctrl C / V / D / X" chập chờn, chạy riêng 3/3 đạt).
- **Mốc:** 0–10 xong. Mốc 11: chỉ duyệt phần nền. **Mốc 12 (Tổ chức và vận hành):** kế hoạch bản 2 (`docs/DE-XUAT-KE-HOACH-MOC-12.md`, 8 đợt), **đã code đủ 8 đợt**. `SPEC.md` bản 3.0, `KIEN-TRUC.md` mục 12.
- **Việc gần nhất (phiên 47):** `0.12.11` bỏ `soan-a/b` khỏi dữ liệu thử `npm run seed:server` (chỉ còn `qt`, `gv`); kiểm tự động vẫn có giáo viên hai nhờ `POST /dev/seed {second:true}` (`v1Kit.seed`). Doc kiểm tay mới (Claude Docs `5XQLCVCFtF7iScswfDtRhT`) dùng `gv-b` cho D2, D3, E3. **Trước đó (phiên 46):** `0.12.9` sửa thanh audio của nút loa (rê chuột từ nút sang thanh không còn mất thanh; `AudioBadge.tsx` dùng `pointerenter`/`pointerleave` gốc) và làm ổn định ca `m2-editor` bằng `expect.poll`; `0.12.10` sửa giáo trình mới tạo bị mất khi danh sách tải chậm (`GiaoTrinh.tsx` gộp thay vì ghi đè; ca kiểm tải chậm ở `m12-giao-trinh`). Chi tiết: `LICH-SU.md` "Đợt 0.12.9", "Đợt 0.12.10".
- **Trước đó (phiên 45, lệnh "code đợt 8"):** `0.12.8` chuyển dữ liệu mốc 11:
  - `sch/0007_m11_cleanup`: giáo viên thứ hai của lớp (`class_teachers`) thành người dạy thay ở buổi cũ họ đã dạy; buổi cũ còn mở (không mã buổi) kết thúc; bỏ `class_teachers`, cột `classes.join_code`. `sys/0006_m11_convert`: bỏ mã lớp ở `join_codes`; bảng `m11_moves`, `m11_convert`.
  - `server/src/v1/convert.ts`: lệnh chuyển (Admin, `POST /sys/convert`; nút "Chuyển dữ liệu…" ở màn Hệ thống; `npm run van-hanh -- chuyen`): sao lưu trước, chép bài (Hoàn thành → thư viện chung, nháp → Của tôi), Storyline, giáo trình (lesson → tham chiếu dòng bài), mẫu, Take note lên `sys`; báo cáo số dòng trước / sau; chạy lại không chép lần hai.
  - `docs/KIEM-TAY-MOC-12.md` (gồm phần nền mốc 11, C2).
  - Đã đẩy và gộp `main` tới `6070975` (đợt 8 + sửa test).

## Việc dở dang (bước kế tiếp)
1. Test `0.12.10` đã chạy (xem trên). Còn theo dõi ca đơn vị đỏ một lần chưa rõ tên; ca `m12-giao-trinh` lần đỏ 30 s ở dòng 39 chưa tái hiện; ca ca chập chờn `m2-editor` Ctrl C / V / D / X khi cả bộ chạy song song.
2. Người dùng kiểm tay theo `docs/KIEM-TAY-MOC-12.md`, rồi duyệt mốc 12.
3. Tự quyết đợt 1–8 chờ duyệt khi duyệt mốc (`LICH-SU.md` các mục "Đợt 0.12.1"–"Đợt 0.12.8"), gồm T4 làm khác (lệnh chuyển chéo kho chạy theo lệnh Admin, không tự chạy).
4. Bảng bài / mẫu / note / Storyline / giáo trình mốc 11 còn ở kho trường (chỉ đọc): bỏ ở mốc sau, khi đã chuyển trên máy chủ thật.
5. Cần tài khoản Cloudflare (Q8): triển khai Thử, diễn tập khôi phục, chạy lệnh chuyển trên dữ liệu thật; kiểm lại giá / giới hạn.
6. Mã `0.11.6` còn làm nóng bộ nhớ đệm tài nguyên khi mở màn dạy (`Teach.tsx`); xem lại ở mốc 13.
7. Còn mở: mẫu báo cáo chi tiết, bộ khởi đầu, dạy thử 1–2 giáo viên; việc nền mốc 10 (xem tay chữ / header / Aa / ảnh card / Submit; máy chiếu thật; "Chuẩn hóa thông số khối"; `DocBlock` lồng K29, K32).

## Chờ duyệt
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
- Nhánh `claude/loving-allen-0eucoa`: đã đẩy; `main` gộp tới commit đóng phiên 46 (xem `git log -1 main`). Cây sạch.
