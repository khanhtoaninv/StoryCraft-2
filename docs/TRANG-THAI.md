# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.10.17` (mốc 10: UI app Soft Mono, 3 đợt `0.10.15`–`0.10.17`). **Chưa chạy test.** `tsc -b`, `eslint`, `prettier`, `vite build` sạch. `0.10.14` đã chạy test (phiên 36): đơn vị 656/656, trình duyệt 570/570.
- **Mốc:** 0–9 xong. **Mốc 10 đang làm**: `0.10.1`–`0.10.14` đã code (bảng "Đồng bộ với code" ở `DE-XUAT-KE-HOACH-MOC-10.md` §10). Đã code thêm Soft Mono `0.10.15`–`0.10.17`. Còn lại: đợt 11 mẫu Layer Bài học và xuất / nhập (`0.10.18`), đợt 12 Ctrl K (`0.10.19`), đợt 13 sửa Task bằng code (`0.10.20`), kiểm tay A / B. `SPEC.md` bản 2.3 (§9 Soft Mono đã duyệt).
- **Việc gần nhất (phiên 36, 21/11/2026):** chạy test `0.10.14` xanh; duyệt Soft Mono (SPEC §9 bản 2.3, skill `.claude/skills/storycraft-soft-mono`); code 3 đợt Soft Mono: token / Inter / khối nổi (`0.10.15`), thành phần chung (`0.10.16`), các vùng + khung chọn có viền sáng (`0.10.17`). Chi tiết: `LICH-SU.md` "Đợt 0.10.15–0.10.17". Đợt trước (`0.10.13`, phiên 35): xem `LICH-SU.md`.

## Việc dở dang (bước kế tiếp)
1. **Chạy test `0.10.17`** (chờ lệnh "chạy test"): `src/ui/tokens.test.ts`, `e2e/ui-soft-mono.spec.ts`, `e2e/shell.spec.ts`, `e2e/m4-theme.spec.ts`, rồi toàn bộ. Dễ đỏ: kiểm vị trí / kích thước (thanh trên 44 → 52, hàng thanh bên 28 → 32, lề và khe 8 px), ảnh chụp UI so sánh, chỗ chọn bằng màu. Rồi xem tay sáng / tối. Chưa bàn: theme bài giảng mặc định (`docs/theme-mac-dinh.json`: nền kem `#FFF9EE`, Nunito, chính xanh).
2. **Kiểm tay `0.10.13`:** dán đề thật vào "+ Task từ nội dung"; dựng bài Reading có Task chung ghim cạnh, gán bằng chứng, dạy thử trên máy chiếu (A+, nhảy đoạn, Nghe có Script).
3. **Kiểm tay `0.10.3`–`0.10.12`:** như kế hoạch kiểm tay mốc 10 (doc `DgSL6AHKAnaYEbFdwkznGq`).
4. Chủ sản phẩm duyệt đề nghị sửa đặc tả (`LICH-SU.md`) trước khi áp vào `SPEC.md`.
5. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình.

## Chờ duyệt (mục trong `LICH-SU.md`)
- **Đợt 0.10.15–0.10.17** (phiên 36): 6 tự quyết (Panel giữ hàng 28 và rộng 320; ô màu Quick menu giữ chữ nhật; token `onAccent` / `onDanger` / `halo` / `scrim`; nhãn cỡ trên khung chọn…). Đề nghị sửa §9.3 / skill.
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
- Phiên 36: chưa so rev (chưa đọc doc gốc). Kết quả kiểm tay đợt 8–10 (A1–A15, B1–B7 đạt) đã đồng bộ vào `docs/KIEM-TAY-DOT-8-10.md`.

## Git
- Phiên 36: nhánh `claude/relaxed-clarke-7ox13t`. `0.10.14`, skill Soft Mono, SPEC 2.3 đã đẩy và gộp `main` (e390c1b). `0.10.15`–`0.10.17` chưa đẩy (chờ "đẩy git" / "đóng phiên").
