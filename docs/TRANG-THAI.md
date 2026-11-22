# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.10.32` (đợt 29: khối nút viền / bóng, màu Auto, nhún khi bấm). **Đã chạy test (22/11/2026, bản gộp `main`):** đơn vị 734/734, máy chủ 15/15, trình duyệt 624/626; 2 đỏ là kiểm cũ chưa cập nhật theo đợt 24: `m10-chuan-hoa-chu-2:44` (Gọn Thân kỳ vọng 27,2, nay 28,04) và `m10-chuan-hoa-chu:129` (dòng H1 kỳ vọng 1,15, nay 1,22). Hai ca đỏ cũ `m10-anh-card:60`, `m10-header-co-chu:90` nay đạt.
- **Mốc:** 0–9 xong. **Mốc 10:** đợt 1–29 đã code (`0.10.1`–`0.10.32`); còn chạy test, kiểm tay, duyệt đóng mốc. `SPEC.md` **bản 2.7** (đã áp đề nghị của 0.10.27–0.10.32).
- **Việc gần nhất (phiên 40, 22/11/2026):** rà soát khối và thông số; viết `DE-XUAT-CHUAN-HOA-THONG-SO-KHOI.md` (màu / viền / bóng / bo theo Apple, Material, Radix; đã chốt nền trong suốt, nền hiệu lực `card` / `paper`, chỉ course mới và mẫu); `DE-XUAT-NANG-CHUAN-CHU.md`; code `0.10.27`–`0.10.31` (xem `LICH-SU.md` "Đợt 0.10.27–0.10.31"). Sau đó code `0.10.32` (Auto, viền / bóng sẵn, nhún; `LICH-SU.md` "Đợt 0.10.32").

## Việc dở dang (bước kế tiếp)
0. **Sửa 2 kiểm đỏ** (`m10-chuan-hoa-chu-2.spec.ts:44`: 27,2 → 28,04; `m10-chuan-hoa-chu.spec.ts:129`: `60 * 1.15` → `60 * 1.22`; lỗi kiểm, không phải lỗi app), rồi chạy lại.
1. **Xem tay:** chữ Gọn / Rất gọn, "Chữ chiếu xa", cuộn khi dạy, "Tách Task tại đây", khung Link, gợi ý vai trò; header, nút Aa, phóng Block, ảnh card, nút Submit.
2. **Kiểm máy chiếu thật** (đề xuất nâng chuẩn chữ P6.3): phiếu 10 câu, ghi vào `KIEM-THU-TAY.md`.
3. **Chuẩn hóa thông số khối** (chưa code, chờ lệnh): 4 mức bóng hai lớp, bo đồng tâm (Apple), thang bậc bo, viền bấm được ≥ 3 : 1, lớp mờ chữ trên ảnh, lề theo bo; áp course mới, mẫu hệ thống; sau đó áp "Mẫu của tôi". Cần quyết cách xử lý mẫu tự lưu.
4. Còn chưa làm: P9 (chế độ đọc màn nhỏ, mốc 12), danh sách lồng trong `DocBlock` (K29), K32 kiểm lại phóng to.
5. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình. `sync.test.ts` #4 dao động, không phải lỗi.

## Chờ duyệt (mục trong `LICH-SU.md`)
- **Card Đọc** (phiên 39, gộp từ `main`, ghi trong `LICH-SU.md` là "Đợt 0.10.27" và sửa kiểm `0.10.28`): 7 tự quyết chờ duyệt; xem tay cần khóa OpenAI. Số `0.10.27`–`0.10.28` của phiên 39 trùng số đợt `0.10.27`–`0.10.31` của phiên 40; phân biệt bằng tên đợt. App nay là `0.10.32` gồm cả hai.
- **Đợt 0.10.32** (phiên 40): 3 tự quyết (Auto = giá trị `"auto"`; nút trong card dùng CSS `:active`; khối cũ không đổi).
- **Đợt 0.10.27–0.10.31** (phiên 40): 8 tự quyết (khoảng bậc là hằng; `far` / `dyn` tùy chọn, theme cũ giữ `track`; Note / Script không đo mật độ; bảng hàng đầu đậm; …) và đề nghị sửa đặc tả §7.5, §6.5, §6.11, §2.3, §8.5.
- **Đợt 0.10.2–0.10.26** (phiên 29–39): xem các mục "Đợt 0.10.x" trong `LICH-SU.md`; mới nhất `0.10.26` (Quick menu trong card, icon ô số), `0.10.25`–`0.10.22` (header, cỡ chữ card, phóng Block).
- **Đề nghị sửa đặc tả §11.4 (ẩn mẫu), §6.6 (dạng trình bày)** của `0.10.11` chưa tách duyệt.
- **Kế hoạch mốc 10** `docs/DE-XUAT-KE-HOACH-MOC-10.md` bản 2: Q1–Q10 tự quyết theo đề xuất; kiểm lại khi mốc 10 xong.
- **Quy trình kiểm (phiên 30, chưa duyệt):** "chạy test" chỉ chạy kiểm của mốc hiện tại; hồi quy toàn bộ ở "đóng phiên" / "đẩy git".

## Thảo luận chưa chốt
- Bộ kiểu nền / viền / bóng: nay có đề xuất ở `DE-XUAT-CHUAN-HOA-THONG-SO-KHOI.md`; chờ lệnh "code".
- Take note chèn ảnh; chế độ đọc (bậc 2). FreeQuiz: kéo từ vào ô trống, đảo vị trí giữa các câu.
- Đồng hồ vào công cụ Trình chiếu; gợi ý từng câu của Task chung; Game ở mốc 16; Worksheet là repo riêng.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`); checklist `Fj36KZwdsp5pqiPnWZwAwm` rev 2174. Đồng bộ gần nhất: lần 11 (17/11/2026), `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev; không đổi thì bỏ qua. Phiên 36–40 chưa so rev.

## Git
- Phiên 40: nhánh `claude/friendly-wozniak-25oe6n` đã đẩy đến `0.10.32` và đã gộp `main` (gộp tay: giữ Card Đọc của `main`, `version` 0.10.32, tính lại hash schema).
