# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.9.2` (mốc 9 đợt 2, bỏ nút Cơ bản ↔ Nâng cao; chưa chạy test). Bản đã kiểm xanh gần nhất: `0.8.6` (đơn vị 500/500, máy chủ 15/15, trình duyệt 484/484; kiểm tải xanh 3 lần ở 0.8.5; typecheck sạch; 18/11/2026).
- **Mốc:** 0–7 xong (người dùng duyệt đóng mốc 7 ngày 18/11/2026). Mốc 8 xong (người dùng duyệt đóng mốc 8 ngày 18/11/2026). Chưa có lệnh sang mốc 9. Lộ trình mốc 8–17 và kế hoạch chi tiết mốc 8 đã duyệt 18/11/2026; `SPEC.md` bản 2.2 (đã áp đề nghị 0.7.23, 0.7.24 và ký hiệu tắt, 18/11/2026).
- **Việc gần nhất:** phiên 25 (đã đóng, 18/11/2026): ghi kiểm tay 0.7.32 và 0.7.21 mục 16 đạt, đồng bộ `QUICK-MENU.md` (chỉ tài liệu). Phiên 24 (đã đóng, 18/11/2026): code + test xanh đợt 1–3 mốc 8 (`0.8.1`–`0.8.3`); code + test xanh đợt 4 (`0.8.4`, máy chủ thử `server/`, màn thử `#/thu/gv`, `#/thu/hs`); code + test xanh đợt 5 (`0.8.5`, sự kiện mạng, kiểm tải, số đo vào `KIEN-TRUC.md` mục 10.5).

## Việc dở dang (bước kế tiếp)
1. (Đã xong 18/11/2026) Kiểm tay 0.7.32 và lỗi 0.7.21 mục 16: người dùng báo đạt; xem `LICH-SU.md`, mục "Ghi nhận kiểm tay mốc 7 còn mở".
2. (Xong) Lỗi 0.7.21 mục 16 đã đóng cùng mục 1.
3. Ký hiệu tắt (0.7.35): người dùng kiểm tay đạt (18/11/2026). Xong; chi tiết `LICH-SU.md`, mục "Đợt 0.7.35".
4. Mốc 8 (kế hoạch `DE-XUAT-KE-HOACH-MOC-8.md` bản 2 đã duyệt): phần A đã duyệt. Đợt 1–5 (`0.8.1`–`0.8.5`) đã code, test xanh, 33 Tự quyết đã duyệt (`LICH-SU.md`, mục "Đợt 0.8.1"…"Đợt 0.8.4"; số đo: 285 byte / sự kiện, 5 sự kiện / slide, gói 198 byte). Đợt 4 là bản chạy thử máy chủ (`server/`, `npm run test:server`). Đợt 5: xem `LICH-SU.md`, mục "Đợt 0.8.5" (độ trễ p95 ≤ 137 ms, mất mạng 30 giây đủ 6/6, nén 16 byte / sự kiện nhưng giữ trần 12 GB / năm). Đã duyệt và ghi `seq` dải riêng của phòng vào `SU-KIEN-HOC-TAP.md` 2.1. Bước kế tiếp: chờ lệnh mốc 9 (đọc `KE-HOACH-DUNG.md` mục mốc 9 khi bắt đầu).
5. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình.
6. (Xong) `docs/QUICK-MENU.md` đã đồng bộ với `SPEC.md` bản 2.2. `package-lock.json` khớp phiên bản.
7. Mục D lộ trình: người dùng đã duyệt (18/11/2026), trừ **game, để bàn ở mốc 16** (ai nạp nội dung, màn nào, danh sách game đầu; dữ liệu game gắn vào bài và hiện ở công cụ quản lớp, chung bảng điểm với Task / Quiz theo tự quyết đã ghi). Xem `LICH-SU.md`, mục "Duyệt mục D lộ trình". Worksheet là repo riêng, bàn sau.

## Chờ duyệt (mục trong `LICH-SU.md`)
- Không còn mục chờ duyệt.

## Thảo luận chưa chốt
- Panel "Cơ bản ↔ Nâng cao" (tạm chưa động vào); bộ kiểu nền / viền / bóng; độ dài Panel cấp Quiz Card; Take note chèn ảnh; dịch vụ chế độ đọc (bậc 2).
- FreeQuiz chưa làm (theo thiết kế): kéo từ vào ô trống; đảo vị trí giữa các câu.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`)
- Checklist: `Fj36KZwdsp5pqiPnWZwAwm` rev 2174
- Đồng bộ gần nhất: lần 11 (17/11/2026), xem `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev. Không đổi thì bỏ qua. Có đổi thì chỉ đọc phần chênh lệch. Đồng bộ chỉ khi người dùng nói "đồng bộ".

## Git
- Nhánh làm việc: `claude/ecstatic-maxwell-hhfsbb`. Đóng phiên 24 và 25: đã đẩy nhánh và gộp `main` (tiến thẳng) tới `0.8.6`.
- Nhật ký cũ ghi phiên 22 đẩy nhánh `claude/peaceful-rubin-ijrqgo`; khác nhánh hiện tại, cần báo khi mở phiên.
