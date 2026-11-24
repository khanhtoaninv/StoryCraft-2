# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.12.7` (mốc 12 đợt 1–7 đã code; đợt 5–7 **chưa chạy test**). Test trên `0.12.4`: đơn vị 768/768; máy chủ: sửa 4 ca đỏ, chưa chạy lại cả bộ; trình duyệt 663/667 (4 đỏ, chưa sửa).
- **Mốc:** 0–10 xong. Mốc 11: chỉ duyệt phần nền. **Mốc 12 (Tổ chức và vận hành):** kế hoạch bản 2 (`docs/DE-XUAT-KE-HOACH-MOC-12.md`, 8 đợt), đã code đợt 1–7. `SPEC.md` bản 3.0, `KIEN-TRUC.md` mục 12 (đã duyệt 24/11/2026).
- **Việc gần nhất (phiên 45, lệnh "code đợt 5,6,7"):**
  - `0.12.5` lịch lớp, buổi tự sinh, lộ trình nhiều nhánh, buổi nghỉ dời bài, dạy thay có hạn 3 ngày, bảng khung mốc 13–16 (`sch/0006_sessions`, `sys/0005_sessions`; `src/core/schedule.ts`; `server/src/v1/sessions.ts`; `src/app/ClassSchedule.tsx`; nhập lịch từ Excel).
  - `0.12.6` vào buổi bằng mã buổi (chỉ khi `live`), điểm danh tự ghi, QR màn giáo viên, thẻ QR theo P6; bỏ mã lớp (kiểm mốc 11 đổi theo).
  - `0.12.7` màn Hôm nay (`#/hom-nay`, buổi mọi trường, bắt đầu / kết thúc một bấm), lịch tuần (giáo viên, Điều hành), trang đầu theo vai.
  - Đã đẩy và gộp `main` tới `fb63238` (đợt 1–4 + sửa test). Commit đợt 5–7 chưa đẩy.

## Việc dở dang (bước kế tiếp)
1. **Chờ lệnh "chạy test"** cho `0.12.5`–`0.12.7` (đơn vị, máy chủ cả bộ, trình duyệt; `tsc -b`, eslint đã sạch). Kiểm mới: `server/test/m12-{lich,vao-buoi,hom-nay}.test.ts`, `e2e/m12-{lich,vao-buoi,hom-nay}.spec.ts`; nhiều kiểm mốc 11 đổi sang mã buổi.
2. Sửa 4 ca trình duyệt đỏ từ lần chạy `0.12.4`: `m11-mat-mang` (2), `m12-giao-trinh` (nút "Thêm Unit…" vẫn hiện với giáo viên), `m12-thu-vien` (Trình lại sau Đề nghị sửa không thấy ở hàng chờ).
3. Sau đó: đợt `0.12.8` (chuyển dữ liệu mốc 11 gồm `class_teachers` → dạy thay, dọn `classes.join_code` và mã lớp cũ ở `sys.join_codes`, kiểm tay `docs/KIEM-TAY-MOC-12.md`).
4. Tự quyết đợt 1–7 chờ duyệt khi xong mốc (`LICH-SU.md` các mục "Đợt 0.12.1"–"Đợt 0.12.7").
5. Cần tài khoản Cloudflare (Q8): triển khai Thử, diễn tập khôi phục; kiểm lại giá / giới hạn.
6. Mã `0.11.6` còn làm nóng bộ nhớ đệm tài nguyên khi mở màn dạy (`Teach.tsx`); xem lại ở mốc 13.
7. Còn mở: mẫu báo cáo chi tiết, bộ khởi đầu, dạy thử 1–2 giáo viên; việc nền mốc 10 (xem tay chữ / header / Aa / ảnh card / Submit; máy chiếu thật; "Chuẩn hóa thông số khối"; `DocBlock` lồng K29, K32).

## Chờ duyệt
- Tự quyết `0.12.1`–`0.12.7` (hỏi khi duyệt mốc 12), gồm: Học vụ / Admin gỡ bài thì giải phóng khóa soạn còn sót của chủ bài; lesson của buổi tính khi xem, ghi cố định khi bắt đầu; mã nhánh giữ nguyên; trang đầu theo vai.
- Ảnh phác 14 màn mốc 12: `https://claude.ai/artifact/8sCAmDPrQAv9ag6sB5rnUK`.
- Kế hoạch mốc 12 bản 2, B1–B7, P1–P8, T1–T4: đã duyệt 24/11/2026.

## Thảo luận chưa chốt
- Take note chèn ảnh; chế độ đọc (bậc 2). FreeQuiz: kéo từ vào ô trống, đảo vị trí giữa các câu.
- Gợi ý từng câu của Task chung; Game (mốc 17); Worksheet là repo riêng.
- Hạn giữ bản sao lưu (đang giữ mãi); khôi phục cả `sys` (đang chỉ có tệp).
- Lesson có nhiều mục (ảnh phác Giáo trình) hay một mục (dữ liệu 12.2): đang làm một mục.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`); checklist `Fj36KZwdsp5pqiPnWZwAwm` rev 2174. Đồng bộ gần nhất: lần 11 (17/11/2026), `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev; không đổi thì bỏ qua. Phiên 36–45 chưa so rev.

## Git
- Nhánh `claude/prepare-test-doc-milestone-11-5kka40`: `main` đã gộp tới `fb63238`; commit `0.12.5`–`0.12.7` cục bộ, chưa đẩy; chờ lệnh "đẩy git" hoặc "đóng phiên".
