# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.12.6` (mốc 12 đợt 1–6 đã code; đợt 1–4 chạy trình duyệt 663/667, đợt 5–6 **chưa chạy test**). Test gần nhất `0.11.11` (23/11/2026): đơn vị 766/766, máy chủ 71/71, trình duyệt 662/662.
- **Mốc:** 0–10 xong. Mốc 11: chỉ duyệt phần nền. **Mốc 12 (Tổ chức và vận hành):** kế hoạch bản 2 (`docs/DE-XUAT-KE-HOACH-MOC-12.md`, 8 đợt), đã code đợt 1–4. `SPEC.md` bản 3.0, `KIEN-TRUC.md` mục 12 (đã duyệt 24/11/2026).
- **Việc gần nhất (phiên 44, lệnh "code đợt 1,2,3,4"):**
  - `0.12.1` vai trò và bảng quyền 3.0 (`can.ts` theo bảng 12.4; `sys/0002_roles`; màn Hệ thống của Admin; lời mời gom Học vụ + Điều hành).
  - `0.12.2` thư viện chung, "Của tôi", "Của lớp", luồng Trình duyệt → Duyệt / Đề nghị sửa (`sys/0003_library`, `sch/0004_class_files`; `library.ts`, `libItems.ts`; màn Thư viện chung, Chờ duyệt, Tệp và link).
  - `0.12.3` cây giáo trình chung (`sys/0004_curricula`, `curricula.ts`; lesson tham chiếu `origin_id`, mốc giữa / cuối kỳ).
  - `0.12.4` lớp và hồ sơ học sinh (`sch/0005_classes`: `student_classes`, `homeroom_id`, lưu trữ lớp, nhánh giáo trình; thẻ Học sinh, Nhập từ Excel).
  - Kiểm mới: `server/test/m12-{quyen,vai-tro,thu-vien,giao-trinh,lop-hoc-sinh}.test.ts`, `e2e/m12-{thu-vien,giao-trinh,lop-hoc-sinh}.spec.ts`; kiểm mốc 11 đổi theo mô hình mới (chi tiết từng đợt ở `LICH-SU.md`).

## Việc dở dang (bước kế tiếp)
1. **Chờ lệnh "chạy test"** cho `0.12.1`–`0.12.4` (đơn vị, máy chủ, trình duyệt; `tsc -b`, eslint đã sạch). Kiểm mốc 11 đã sửa theo mô hình mới nhưng chưa chạy: dự kiến có ca đỏ phải chỉnh.
2. Sau đó: đợt `0.12.5` (lịch, lộ trình, buổi tự sinh, dạy thay, bảng khung mốc 13–16), `0.12.6` (vào buổi bằng mã buổi, QR thẻ P6), `0.12.7` (Hôm nay, lịch tuần), `0.12.8` (chuyển dữ liệu mốc 11 gồm `class_teachers` → dạy thay, kiểm tay `docs/KIEM-TAY-MOC-12.md`).
3. Tự quyết đợt 1–4 chờ duyệt khi xong mốc (`LICH-SU.md` các mục "Đợt 0.12.1"–"Đợt 0.12.4").
4. Cần tài khoản Cloudflare (Q8): triển khai Thử, diễn tập khôi phục; kiểm lại giá / giới hạn.
5. Mã `0.11.6` còn làm nóng bộ nhớ đệm tài nguyên khi mở màn dạy (`Teach.tsx`); xem lại ở mốc 13.
6. Còn mở: mẫu báo cáo chi tiết, bộ khởi đầu, dạy thử 1–2 giáo viên; việc nền mốc 10 (xem tay chữ / header / Aa / ảnh card / Submit; máy chiếu thật; "Chuẩn hóa thông số khối"; `DocBlock` lồng K29, K32).

## Chờ duyệt
- Tự quyết `0.12.1`–`0.12.4` (hỏi khi duyệt mốc 12).
- Ảnh phác 14 màn mốc 12: `https://claude.ai/artifact/8sCAmDPrQAv9ag6sB5rnUK` (người dùng đã cho code đợt 1–4).
- Kế hoạch mốc 12 bản 2, B1–B7, P1–P8, T1–T4: đã duyệt 24/11/2026.

## Thảo luận chưa chốt
- Take note chèn ảnh; chế độ đọc (bậc 2). FreeQuiz: kéo từ vào ô trống, đảo vị trí giữa các câu.
- Gợi ý từng câu của Task chung; Game (mốc 17); Worksheet là repo riêng.
- Hạn giữ bản sao lưu (đang giữ mãi); khôi phục cả `sys` (đang chỉ có tệp).
- Lesson có nhiều mục (ảnh phác Giáo trình) hay một mục (dữ liệu 12.2): đang làm một mục.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`); checklist `Fj36KZwdsp5pqiPnWZwAwm` rev 2174. Đồng bộ gần nhất: lần 11 (17/11/2026), `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev; không đổi thì bỏ qua. Phiên 36–44 chưa so rev.

## Git
- Nhánh `claude/prepare-test-doc-milestone-11-5kka40`: commit cục bộ phiên 43–44 (gồm `0.11.11`, kế hoạch mốc 12, `0.12.1`–`0.12.4`) chưa đẩy; chờ lệnh "đẩy git" hoặc "đóng phiên".
