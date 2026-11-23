# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.12.3` (mốc 12 đợt 1–3: vai trò, bảng quyền 3.0; thư viện chung, Của tôi, Của lớp; cây giáo trình chung; **chưa chạy test**). Test `0.11.11` (23/11/2026): đơn vị 766/766, máy chủ 71/71, trình duyệt 662/662 (xanh hết). Test `0.11.9` (22/11/2026): đơn vị 766/766, máy chủ 71/71, trình duyệt 662/662.
- **Mốc:** 0–10 xong. **Mốc 11:** đợt 1–9 đã code; từ bản 3.0 **chỉ duyệt phần nền** (máy chủ, đăng nhập, cách ly trường, đồng bộ, R2, sao lưu). `SPEC.md` **bản 3.0** (23/11/2026), `KIEN-TRUC.md` bản 2 + mục 12 (bản 3.0, **đã duyệt 24/11/2026**).
- **Việc gần nhất (phiên 42, chỉ tài liệu):** thảo luận mô hình vận hành (Claude Doc `https://claude.ai/artifact/7efqo9X6FP86afeytmngKw`, tab "Mô hình vận hành (mới)", rev 24), đối chiếu với mốc 11, rồi sửa `SPEC.md` 3.0, `KE-HOACH-DUNG.md` (mốc 11 thu hẹp; mốc 12 Tổ chức và vận hành; 13 Khung trình chiếu; 14 Lớp trực tiếp; 15 Đánh giá và báo cáo; 16 Phụ đạo; 17 Game; 18 Giọng nói và AI; 19 Ghi lớp; 20 Phân tích), `KIEN-TRUC.md` mục 12. Chi tiết: `LICH-SU.md` "Mô hình vận hành bản 3.0".
- Quyết định mới: **không dạy khi mất mạng, bỏ tải trước buổi**; 5 vai trò (Admin, Học vụ, Điều hành, Giáo viên, Học sinh); thư viện chung; buổi theo kế hoạch tự sinh từ lộ trình; phụ đạo là sổ + phiên.

## Việc dở dang (bước kế tiếp)
1. **Mốc 12 sẵn sàng:** cổng C1–C5 xong (24/11/2026). Việc kế tiếp: lệnh "code" cho đợt `0.12.1` (vai trò và bảng quyền bản 3.0; `docs/DE-XUAT-KE-HOACH-MOC-12.md` mục 7). Kiểm tay mốc 11 làm cùng mốc 12 (đợt 8); Cloudflare thật dời. **Ảnh phác 14 màn mốc 12** (chờ ý kiến người dùng trước khi code): `https://claude.ai/artifact/8sCAmDPrQAv9ag6sB5rnUK`.
2. Đánh giá mốc 11 phần nền (phiên 43): 7,5/10; mã đủ, thiếu kiểm chứng (C1, C2) và Cloudflare thật.
3. Cần tài khoản Cloudflare (Q8): triển khai Thử, diễn tập khôi phục (`VAN-HANH.md` 6, 7); kiểm lại giá / giới hạn (`KIEN-TRUC.md` mục 10).
4. Mã `0.11.6` còn làm nóng bộ nhớ đệm tài nguyên khi mở màn dạy (`Teach.tsx`); đặc tả 3.0 bỏ tải trước. Đề nghị giữ, xem lại ở mốc 13.
5. Còn mở: mẫu báo cáo chi tiết từng loại, bộ khởi đầu (một giáo trình mẫu, nhập học sinh và lịch từ Excel), dạy thử 1–2 giáo viên sau khi xong khung trình chiếu và điểm danh.
6. Việc nền mốc 10: xem tay chữ / header / Aa / ảnh card / Submit; kiểm máy chiếu thật; "Chuẩn hóa thông số khối" chưa code. Chưa làm: danh sách lồng `DocBlock` (K29), K32.

## Chờ duyệt
- **Kế hoạch mốc 12 bản 2, B1–B7, bảng xếp lại tự quyết mốc 11, P1–P8, T1–T4:** đã duyệt 24/11/2026 (`LICH-SU.md` "Đánh giá mốc 11 và kế hoạch mốc 12").
- **Mô hình vận hành bản 3.0:** đã duyệt 24/11/2026 (`SPEC.md` 3.0, `KIEN-TRUC.md` mục 12, K11–K16, số mốc mới). Hết mục chờ duyệt phần này.
- **Mốc 11:** tự quyết đã xếp lại và duyệt (phần nền duyệt, phần làm lại thay bằng mốc 12); bảng ở kế hoạch mốc 12 mục 6.
- **0.11.10:** sửa quyền `consent.status` trong `PERMS` và màn học sinh trên điện thoại (chưa chạy test).

## Thảo luận chưa chốt
- Take note chèn ảnh; chế độ đọc (bậc 2). FreeQuiz: kéo từ vào ô trống, đảo vị trí giữa các câu.
- Gợi ý từng câu của Task chung; Game (mốc 17); Worksheet là repo riêng.
- Hạn giữ bản sao lưu (đang giữ mãi); khôi phục cả `sys` (đang chỉ có tệp).

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`); checklist `Fj36KZwdsp5pqiPnWZwAwm` rev 2174. Đồng bộ gần nhất: lần 11 (17/11/2026), `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev; không đổi thì bỏ qua. Phiên 36–42 chưa so rev.

## Git
- Phiên 42 đã đóng: nhánh `claude/prepare-test-doc-milestone-11-5kka40` đẩy và gộp vào `main` (gồm `0.11.10`, kế hoạch kiểm tay, đặc tả 3.0 và tài liệu đồng bộ). Phiên sau mở từ `main`.
