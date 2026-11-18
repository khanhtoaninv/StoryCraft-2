# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.7.34` (chỉ đổi tài liệu và test quy trình, chưa chạy test). Bản đã kiểm xanh gần nhất: `0.7.32` (đơn vị 445/445, trình duyệt 473/473).
- **Mốc:** 0–6 xong. Mốc 7 đang đóng, chờ duyệt. Lộ trình mốc 8–17 đã duyệt 18/11/2026; `SPEC.md` bản 2.1.
- **Việc gần nhất:** đợt 0.7.32 (xem mục kiểm tay bên dưới); phiên 23 tách nhật ký thành tệp trạng thái ngắn và kho lưu trữ (0.7.33, 0.7.34).

## Việc dở dang (bước kế tiếp)
1. Người dùng kiểm tay đợt 0.7.32 (chi tiết ở `LICH-SU.md`, mục `## Đợt 0.7.32`):
   - **Lỗi khung nhảy:** chọn đối tượng thò ngoài khung bài, khung chọn không còn nhảy / hiện thanh cuộn.
   - **Việc 1 FreeQuiz:** hai ô tích Nút làm lại / Ẩn đáp án; Quick menu `Câu x/y ▾` và `+ Câu mới`.
   - **Việc 2 đổi tên:** menu "Note" (Nút), "Vùng bấm" (Quiz).
   - **Việc 3 ký hiệu tắt Text:** gõ `[1]`, `[T1]`, `(a)`; Ctrl Z / Backspace hoàn lại. Chưa nối vào Hình / Card / Quiz Card.
   - **Việc 4 trigger nhanh của Hình:** Phóng to, Hình / Chữ tiếp theo, layer Bài học, + Trigger mới, 3 trigger mới nhất.
   - **Việc 5 bố cục mọi cấp Block** (Panel Block và Quick menu `Bố cục ▾`).
   - **Việc 6 chế độ Block của Hình:** bật công tắc, kéo / dán đối tượng vào khung Hình; tắt thì con giữ nguyên.
2. Đóng mốc 7: duyệt các mục chờ ở "Chờ duyệt" bên dưới. Kiểm chập chờn đã xong, kiểm tay mốc 7 đã ổn.
3. Mốc 8 (nền hệ thống) bắt đầu sau khi duyệt đóng mốc 7.
4. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình.
5. Việc nhỏ: đồng bộ `docs/QUICK-MENU.md` với mục 1, 4, 6 của bản 2.1; `package-lock.json` còn 0.7.10.
6. Còn mở ở mục D của đề xuất (chốt khi tới mốc): D1 hay Postgres, chỉ tiêu mốc 9, ai nạp nội dung game, danh sách game đầu, nhà cung cấp giọng / AI. Worksheet là repo riêng, bàn sau.

## Chờ duyệt (mục trong `LICH-SU.md`, số trong ngoặc là số mục)
- "Tự quyết": đợt 0.7.32 (4, nằm trong `## Đợt 0.7.32`), 0.7.28 (5), 0.7.25–0.7.27 (10), 0.7.24 (5), 0.7.23 (8), đợt D–L (14), 0.7.13 (8), 0.7.10 (mục 2–10), và 5 mục cũ 0.6.16–0.6.19 và "kiểm tay lần 4".
- "Đề nghị sửa đặc tả" chưa áp `SPEC.md`: 0.7.23 và 0.7.24.
- Gợi ý: phiên sau đọc từng mục này khi người dùng bắt đầu duyệt, không đọc trước.

## Thảo luận chưa chốt
- Panel "Cơ bản ↔ Nâng cao" (tạm chưa động vào); bộ kiểu nền / viền / bóng; độ dài Panel cấp Quiz Card; Take note chèn ảnh; dịch vụ chế độ đọc (bậc 2).
- FreeQuiz chưa làm (theo thiết kế): kéo từ vào ô trống; đảo vị trí giữa các câu.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`)
- Checklist: `Fj36KZwdsp5pqiPnWZwAwm` rev 2174
- Đồng bộ gần nhất: lần 11 (17/11/2026), xem `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev. Không đổi thì bỏ qua. Có đổi thì chỉ đọc phần chênh lệch. Đồng bộ chỉ khi người dùng nói "đồng bộ".

## Git
- Nhánh làm việc: `claude/admiring-mayer-sxtqcn`. `main` đã gộp tới 0.7.33.
- Nhật ký cũ ghi phiên 22 đẩy nhánh `claude/peaceful-rubin-ijrqgo`; khác nhánh hiện tại, cần báo khi mở phiên.
