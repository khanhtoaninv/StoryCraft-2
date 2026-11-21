# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.10.14` (mốc 10: sửa lỗi giao diện Ghim cạnh và hai kiểm đỏ của `0.10.13`). **Chưa chạy test.** `tsc -b`, `eslint`, `prettier` sạch. Lần chạy test `0.10.13`: đơn vị 656/656 (sau sửa dữ liệu dựng); trình duyệt 568 đạt, 2 đỏ (nay đã sửa, chưa chạy lại).
- **Mốc:** 0–9 xong. **Mốc 10 đang làm**: `0.10.1`–`0.10.14` đã code (bảng "Đồng bộ với code" ở `DE-XUAT-KE-HOACH-MOC-10.md` §10). Còn lại: đợt 11 mẫu Layer Bài học và xuất / nhập (`0.10.15`), đợt 12 Ctrl K (`0.10.16`), đợt 13 sửa Task bằng code (`0.10.17`), kiểm tay A / B. `SPEC.md` bản 2.2.
- **Việc gần nhất (phiên 35, 21/11/2026):** `0.10.13`: ô "+ Task từ nội dung…" (bộ nhận dạng 20 dấu vân tay, gợi ý 1–3 dạng, kết quả qua hộp Điền, thẻ gợi ý); Task chung (Khung nổi / Ghim cạnh / Thay khung, một chạm, giữ khi đổi Task, A− / A+, nhảy đoạn); ký hiệu số / icon (8 icon, số không lệch); liên kết Task ↔ Task chung (vai trò, gán bằng chứng, Xem bằng chứng, Tô từ khóa, Nghe từng câu, Ghép tô đoạn đích); §12.2 ý 3 viền sáng từ Panel. Chi tiết: `LICH-SU.md` "Đợt 0.10.13".

## Việc dở dang (bước kế tiếp)
1. **Chạy test `0.10.14`** (chờ lệnh "chạy test"): chạy lại `e2e/m10-task-chung.spec.ts` (2 kiểm đỏ nay đã sửa) rồi toàn bộ; xem ảnh chụp Ghim cạnh (thanh không đè chữ, Task không bị cắt). Kiểm `0.10.13`: kiểm mới `src/core/contentDetect.test.ts`, `src/core/sharedTask.test.ts`, `src/player/sharedRun.test.ts`, `e2e/m10-task-chung.spec.ts`, thao tác đo "goi-y-mau" trong `e2e/m9-do-buoc.spec.ts`; rồi hồi quy toàn bộ. Dự đoán chỗ dễ đỏ: luật nhận dạng (điểm, thứ tự gợi ý), CSS Highlight trong Chromium kiểm, số câu bằng chứng ở Panel.
2. **Kiểm tay `0.10.13`:** dán đề thật vào "+ Task từ nội dung"; dựng bài Reading có Task chung ghim cạnh, gán bằng chứng, dạy thử trên máy chiếu (A+, nhảy đoạn, Nghe có Script).
3. **Kiểm tay `0.10.3`–`0.10.12`:** như kế hoạch kiểm tay mốc 10 (doc `DgSL6AHKAnaYEbFdwkznGq`).
4. Chủ sản phẩm duyệt đề nghị sửa đặc tả (`LICH-SU.md`) trước khi áp vào `SPEC.md`.
5. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình.

## Chờ duyệt (mục trong `LICH-SU.md`)
- **Đợt 0.10.13** (phiên 35): 17 tự quyết (một số bản cho 3 đợt; chỗ đặt ô nội dung; thẻ nhớ trong phiên; Ghim cạnh chia đôi, Task chung bên trái; liên kết dùng `@role` / `@keywords` trong `links`, không đổi schema; lệnh "Xem bằng chứng" ở menu Task…). Đề nghị sửa đặc tả §6.3, §6.8, §6.10, §6.11, §11.4, §11.6, §12.2, §12.4.
- **Đợt 0.10.12** (phiên 33): 9 tự quyết; đề nghị sửa đặc tả §4, §5, §6, §11.6.
- **Đợt 0.10.2–0.10.11** (phiên 29–32): xem các mục "Đợt 0.10.x" trong `LICH-SU.md`.
- **Kế hoạch mốc 10** `docs/DE-XUAT-KE-HOACH-MOC-10.md` bản 2: Q1–Q10 tự quyết theo đề xuất; kiểm lại khi mốc 10 xong.
- **Quy trình kiểm (phiên 30, chưa duyệt):** "chạy test" chỉ chạy kiểm của mốc hiện tại; hồi quy toàn bộ ở "đóng phiên" / "đẩy git".

## Thảo luận chưa chốt
- Bộ kiểu nền / viền / bóng (hoãn); Take note chèn ảnh; chế độ đọc (bậc 2).
- FreeQuiz chưa làm: kéo từ vào ô trống; đảo vị trí giữa các câu.
- Đồng hồ: đưa vào công cụ Trình chiếu (chưa có).
- Gợi ý từng câu (bấm gợi ý của một câu mở Task chung và tô chỗ đó): mới có tô cả Task.
- Game: bàn ở mốc 16. Worksheet là repo riêng, bàn sau.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`)
- Checklist: `Fj36KZwdsp5pqiPnWZwAwm` rev 2174
- Đồng bộ gần nhất: lần 11 (17/11/2026), xem `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev. Không đổi thì bỏ qua. Có đổi thì chỉ đọc phần chênh lệch. Đồng bộ chỉ khi người dùng nói "đồng bộ".
- Phiên 35: doc gốc và checklist không đọc được từ tài khoản này. Đã đồng bộ kết quả kiểm tay đợt 8–10 (A1–A15, B1–B7 đạt) vào `docs/KIEM-TAY-DOT-8-10.md`.

## Git
- Nhánh làm việc phiên 35: `claude/compassionate-shannon-j58irf`. `0.10.13` (269a145) đã đẩy và gộp `main`. `0.10.14` (99bce6c) cũng đã đẩy và gộp `main`; test: đơn vị 656/656, trình duyệt 570/570.
