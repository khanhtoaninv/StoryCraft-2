# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.10.11` (mốc 10 đợt 8: gom mẫu trùng trong Thư viện, 12 dạng trình bày thông tin). Đã code, **chưa chạy test**. Lần kiểm xanh gần nhất: `0.10.10`, đơn vị 590/590, máy chủ 15/15, trình duyệt 542/542 (19/11/2026).
- **Mốc:** 0–9 xong (mốc 9 duyệt đóng 19/11/2026). **Mốc 10 đang làm**: `0.10.1`–`0.10.10` (đợt 1–7), `0.10.11` (đợt 8). `SPEC.md` bản 2.2.
- **Việc gần nhất (phiên 32, 20/11/2026):** `0.10.11`: (1) Thư viện ẩn 29 mẫu có sẵn chỉ khác cách hiện (7 Task, 14 Quiz Card, 8 Content Card), gõ đúng tên vẫn ra kèm lời chỉ tới mẫu đại diện; định nghĩa mẫu giữ nguyên; (2) nhóm "Dạng trình bày" 12 dạng (`infoForms.ts`) ở "+ Task" và Thư viện: Hội thoại, Bảng từ vựng, Bảng ngữ pháp, Sơ đồ tư duy, Dòng thời gian, Các bước, Bài đọc có chú giải, Hồ sơ nhân vật, So sánh hai bên, Bài mẫu có đánh dấu, Phát âm, Bài hát / Chant. Đã tự xem 12 mẫu ở chế độ dạy, đã chỉnh cỡ cho vừa khung. Chi tiết: `LICH-SU.md` "Đợt 0.10.11". Commit `2cc9b4e`.

## Việc dở dang (bước kế tiếp)
0. **Chạy test `0.10.11`** (chờ lệnh "chạy test"): bộ mới `src/app/infoForms.test.ts`, `e2e/m10-dang-trinh-bay.spec.ts`; đã sửa số mẫu trong `m10-thu-vien`, `m6-quiz`, `m6-card`. Chưa kiểm tay: chèn Hội thoại / Các bước trên máy chiếu, Panel "Nội dung mẫu" của dạng trình bày.
1. **Kiểm tay `0.10.3`–`0.10.10`:** đường chia Block lồng nhau; mẫu card có ảnh ở course khác; ô thay; Thư viện mẫu / tài nguyên; đổi bố cục "Ảnh + câu hỏi"; chèn vài dạng 20 phổ thông, điền "Các câu hỏi".
2. Chủ sản phẩm duyệt đề nghị sửa đặc tả (`LICH-SU.md`) trước khi áp vào `SPEC.md`.
3. Lỗi chưa sửa: D7-32 (xáo đáp án làm nhảy sai chỗ), D6-03 (Panel không cập nhật cỡ ảnh sau khi kéo tay), D7-10 (đối tượng thêm vào cuối Block gốc, không vào khối). Ô nhập: D5-06, D7-15. Liên kết hai chiều với Thư viện tài nguyên. Thứ tự do chủ sản phẩm chọn.
4. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình (làm sau, không đổi schema).

## Chờ duyệt (mục trong `LICH-SU.md`)
- **Đợt 0.10.11** (phiên 32): tự quyết (hiện dần bằng hiệu ứng vào khi mở Task, không bấm; bong bóng Hội thoại không có đuôi; Các bước dựng từ khối, không dùng card Flow; 7 mẫu Task cũ vẫn hiện ở menu "+ Task"). Đề nghị sửa đặc tả §6.6, §11.4 (danh mục mẫu, nhóm trình bày, vai trò khối "Nội dung").
- **Đợt 0.10.10** (phiên 31): 10 tự quyết và đề nghị sửa đặc tả §5.3, §6.6, §11.4.
- **Đợt 0.10.2–0.10.9** (phiên 29–30): xem mục "Đợt 0.10.2"–"Đợt 0.10.9" trong `LICH-SU.md`.
- **Kế hoạch mốc 10** `docs/DE-XUAT-KE-HOACH-MOC-10.md` bản 2: Q1–Q10 đã tự quyết theo đề xuất (mục 13), kèm T1–T15; chủ sản phẩm kiểm lại khi mốc 10 xong.
- **Quy trình kiểm (phiên 30, chưa duyệt, chưa sửa `CLAUDE.md`):** "chạy test" chỉ chạy kiểm của mốc hiện tại; toàn bộ hồi quy chạy ở "đóng phiên" / "đẩy git". Chờ chủ sản phẩm duyệt.

## Thảo luận chưa chốt
- Đề nghị ngoài đặc tả (chưa duyệt): Trash cho tài nguyên; lọc Thư viện theo tên / ngày, lưới / hàng; Đổi tệp; Trang câu hỏi; bỏ Đồng hồ.
- Hiện dần từng nhánh / mốc / bước khi bấm (Sơ đồ, Dòng thời gian, Các bước): chưa có; cần trigger hoặc cơ chế mới nếu muốn.
- Bộ kiểu nền / viền / bóng (hoãn); Take note chèn ảnh; chế độ đọc (bậc 2).
- FreeQuiz chưa làm: kéo từ vào ô trống; đảo vị trí giữa các câu.
- Game: bàn ở mốc 16. Worksheet là repo riêng, bàn sau.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`)
- Checklist: `Fj36KZwdsp5pqiPnWZwAwm` rev 2174
- Đồng bộ gần nhất: lần 11 (17/11/2026), xem `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev. Không đổi thì bỏ qua. Có đổi thì chỉ đọc phần chênh lệch. Đồng bộ chỉ khi người dùng nói "đồng bộ".
- Phiên 32: không so được (doc Claude Docs `DgSL6AHKAnaYEbFdwkznGq` là kế hoạch kiểm tay, không phải doc đợt dùng thử).

## Git
- Nhánh làm việc phiên 32: `claude/festive-johnson-i4w1bo` (từ `main` tới `0.10.10`).
- Phiên 32 đóng bằng lệnh "đóng phiên": đẩy nhánh và gộp `main` (xem commit đóng phiên).
