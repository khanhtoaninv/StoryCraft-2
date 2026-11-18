# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.9.3` (mốc 9 đợt 3; **chưa chạy test** từ `0.9.1`). Bản đã kiểm xanh gần nhất: `0.8.6` (đơn vị 500/500, máy chủ 15/15, trình duyệt 484/484; 18/11/2026).
- **Mốc:** 0–8 xong (mốc 8 duyệt đóng 18/11/2026). **Mốc 9 đang làm**: kế hoạch `docs/DE-XUAT-KE-HOACH-MOC-9.md` bản 3 đã duyệt (phương án Y kèm điều kiện không mất tính năng; Q2–Q4 đồng ý). `SPEC.md` bản 2.2.
- **Việc gần nhất (phiên 26, 18/11/2026):** lệnh "code lần lượt tất cả các đợt": `0.9.1` bộ đo bước (`e2e/buoc.ts`, `e2e/m9-do-buoc.spec.ts`, `docs/DO-BUOC-MOC-9.md`); `0.9.2` bỏ nút Cơ bản ↔ Nâng cao (mục gập "Hiệu ứng chữ", `e2e/m9-panel-y.spec.ts`, sửa 3 kiểm cũ); `0.9.3` giới hạn bước (`e2e/so-buoc-toi-da.json`) và khóa schema (`docs/schema/khoa-schema.json`, `src/schemaLock.test.ts`). Chi tiết `LICH-SU.md`, mục "Đợt 0.9.1"…"Đợt 0.9.3".

## Việc dở dang (bước kế tiếp)
1. **Chạy test** (chờ lệnh): đơn vị, máy chủ, trình duyệt. Sau khi chạy: điền cột "đo được" của `docs/DO-BUOC-MOC-9.md` từ `test-results/do-buoc.jsonl`; sửa `e2e/so-buoc-toi-da.json` cho bằng số đo thật (đang là số đếm tay); thao tác nào dài bất thường thì báo.
2. **Đợt 4 (tay):** một giáo viên chưa dùng app dựng bài mẫu chuẩn (1 slide, 1 bài học, 3 Task, 1 FreeQuiz) trong 15 phút, sau khi test xanh (Q3).
3. Duyệt đóng mốc 9 sau đợt 4.
4. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình (đã xác nhận làm sau được, không đổi schema).

## Chờ duyệt (mục trong `LICH-SU.md`)
- Tự quyết đợt 0.9.1 (3 mục), 0.9.2 (1 mục), 0.9.3 (2 mục); Tự quyết T1–T4 của kế hoạch mốc 9.
- Đề nghị sửa đặc tả 0.9.2: `SPEC.md` 8.5 (dòng 726) và 8.5.1 (dòng 745) bỏ "Cơ bản / Nâng cao", thêm Độ đậm, Hiệu ứng chữ, Đầu nét, min / max.

## Thảo luận chưa chốt
- Bộ kiểu nền / viền / bóng (hoãn, thêm khóa tùy chọn sau); độ dài Panel cấp Quiz Card; Take note chèn ảnh; dịch vụ chế độ đọc (bậc 2).
- FreeQuiz chưa làm (theo thiết kế): kéo từ vào ô trống; đảo vị trí giữa các câu.
- Game: bàn ở mốc 16. Worksheet là repo riêng, bàn sau.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`)
- Checklist: `Fj36KZwdsp5pqiPnWZwAwm` rev 2174
- Đồng bộ gần nhất: lần 11 (17/11/2026), xem `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev. Không đổi thì bỏ qua. Có đổi thì chỉ đọc phần chênh lệch. Đồng bộ chỉ khi người dùng nói "đồng bộ".

## Git
- Nhánh làm việc phiên 26: `claude/gracious-tesla-c9kt5h` (phiên 24, 25 dùng `claude/ecstatic-maxwell-hhfsbb`, đã gộp `main` tới `0.8.6`). Phiên 26 có các commit kế hoạch mốc 9 và `0.9.1`–`0.9.3`, **chưa đẩy** (chờ lệnh "đẩy git" / "đóng phiên").
