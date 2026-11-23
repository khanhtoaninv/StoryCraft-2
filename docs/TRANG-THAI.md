# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.11.10` (mốc 11 đợt 1–9 + sửa 2 lỗi tự kiểm). Test `0.11.10` (23/11/2026): đơn vị 766/766, máy chủ 70/71, trình duyệt 662/662; 1 ca đỏ là nhãn "mốc 14" trong `can.ts` lệch KIEN-TRUC (đã đổi "mốc 19"), cần lệnh "code" sửa. Test `0.11.9` (22/11/2026): đơn vị 766/766, máy chủ 71/71, trình duyệt 662/662.
- **Mốc:** 0–10 xong. **Mốc 11:** đợt 1–9 đã code; từ bản 3.0 **chỉ duyệt phần nền** (máy chủ, đăng nhập, cách ly trường, đồng bộ, R2, sao lưu). `SPEC.md` **bản 3.0** (23/11/2026), `KIEN-TRUC.md` bản 2 + mục 12 (bản 3.0, **đã duyệt 24/11/2026**).
- **Việc gần nhất (phiên 42, chỉ tài liệu):** thảo luận mô hình vận hành (Claude Doc `https://claude.ai/artifact/7efqo9X6FP86afeytmngKw`, tab "Mô hình vận hành (mới)", rev 24), đối chiếu với mốc 11, rồi sửa `SPEC.md` 3.0, `KE-HOACH-DUNG.md` (mốc 11 thu hẹp; mốc 12 Tổ chức và vận hành; 13 Khung trình chiếu; 14 Lớp trực tiếp; 15 Đánh giá và báo cáo; 16 Phụ đạo; 17 Game; 18 Giọng nói và AI; 19 Ghi lớp; 20 Phân tích), `KIEN-TRUC.md` mục 12. Chi tiết: `LICH-SU.md` "Mô hình vận hành bản 3.0".
- Quyết định mới: **không dạy khi mất mạng, bỏ tải trước buổi**; 5 vai trò (Admin, Học vụ, Điều hành, Giáo viên, Học sinh); thư viện chung; buổi theo kế hoạch tự sinh từ lộ trình; phụ đạo là sổ + phiên.

## Việc dở dang (bước kế tiếp)
1. **Cổng sang mốc 12** (`docs/DE-XUAT-KE-HOACH-MOC-12.md` mục 0): C1 test `0.11.10` đã chạy: còn 1 ca đỏ (xem Bàn giao), sửa nhãn trong `can.ts` rồi chạy lại; C2 kiểm tay nền (`KIEM-TAY-MOC-11.md` A, E, G, H, I, J, L); C3 duyệt bảng xếp lại tự quyết mốc 11 (mục 6); C4 chốt dời Cloudflare; C5 duyệt kế hoạch mốc 12 + bổ sung KIEN-TRUC B1–B7 (mục 3). Sau đó: lệnh "code" đợt `0.12.1`.
2. Đánh giá mốc 11 phần nền (phiên 43): 7,5/10; mã đủ, thiếu kiểm chứng (C1, C2) và Cloudflare thật.
3. Cần tài khoản Cloudflare (Q8): triển khai Thử, diễn tập khôi phục (`VAN-HANH.md` 6, 7); kiểm lại giá / giới hạn (`KIEN-TRUC.md` mục 10).
4. Mã `0.11.6` còn làm nóng bộ nhớ đệm tài nguyên khi mở màn dạy (`Teach.tsx`); đặc tả 3.0 bỏ tải trước. Đề nghị giữ, xem lại ở mốc 13.
5. Còn mở: mẫu báo cáo chi tiết từng loại, bộ khởi đầu (một giáo trình mẫu, nhập học sinh và lịch từ Excel), dạy thử 1–2 giáo viên sau khi xong khung trình chiếu và điểm danh.
6. Việc nền mốc 10: xem tay chữ / header / Aa / ảnh card / Submit; kiểm máy chiếu thật; "Chuẩn hóa thông số khối" chưa code. Chưa làm: danh sách lồng `DocBlock` (K29), K32.

## Chờ duyệt
- **Kế hoạch mốc 12 bản 1** (`DE-XUAT-KE-HOACH-MOC-12.md`): 8 đợt `0.12.1`–`0.12.8`, câu hỏi P1–P8, bổ sung KIEN-TRUC B1–B7, tự quyết T1–T4, bảng xếp lại tự quyết mốc 11 (mục 6).
- **Mô hình vận hành bản 3.0:** đã duyệt 24/11/2026 (`SPEC.md` 3.0, `KIEN-TRUC.md` mục 12, K11–K16, số mốc mới). Hết mục chờ duyệt phần này.
- **Mốc 11:** đợt 0.11.9 (14 tự quyết), 0.11.8 (10), 0.11.6 (10), 0.11.1–0.11.4 (14) và đề nghị sửa KIEN-TRUC 4.2, 4.3, 7.1, 7.3, 9.2, 9.3. Hỏi lại khi duyệt: Q4–Q10, K1′. Xem `LICH-SU.md`.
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
