# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử: `docs/nhat-ky/LICH-SU.md` (tra `grep -n "^## "`). Đặc tả: `docs/SPEC.md` **bản 3.13**. Mốc: `KE-HOACH-DUNG.md`. Kiến trúc: `KIEN-TRUC.md` 12.8–9. Vận hành: `MO-HINH-VAN-HANH.md` (rev 25; `SPEC.md` thắng).

## Bàn giao
- **Phiên bản app:** `0.12.85` (sửa `demo -- tong`), đạt mức 1: đơn vị 915/915, máy chủ 175/175. `0.12.84` đạt mức 2 (29/11/2026): đơn vị 915/915, máy chủ 175/175, trình duyệt 4/4. Mức 3 ở `0.12.83`: trình duyệt 759 đạt / 1 đỏ (KB2a.2, đã sửa) / 3 bỏ qua.
- Course: `formatVersion` 12.
- **Mốc:** 0–10 xong. Mốc 11: chỉ duyệt phần nền. **Mốc 12:** đã code tới `0.12.84` (phiên 54 chỉ sửa ca kiểm); chờ kiểm tay, duyệt.

## Việc dở dang (bước kế tiếp)
- **Chấm điểm, giao diện Reading** (SPEC 3.12, 3.13): đủ đợt 0–4 (`0.12.82`, `0.12.83`); đạt mức 2; màn mới (`m12-reading-cham`) 6/6; chờ xem tay, duyệt chỗ khác bản phác và tự quyết (`LICH-SU.md` "Đợt 0.12.82", "Đợt 0.12.83"); chấm tay ~10 bài. Chờ xác nhận: "Bản 3.13".
- **Ảnh, in / PDF bài đọc** (SPEC 3.11): code đủ 5 đợt `0.12.81`, đạt mức 2; chờ xem tay, duyệt tự quyết (`LICH-SU.md` "Đợt 0.12.81").
- **Reading** (SPEC 3.9, 3.10; `0.12.79`, `0.12.80`): đạt mức 2; chờ xem tay, thử khóa, ~10 tư liệu thật, duyệt tự quyết (`LICH-SU.md` "Đợt 0.12.79", "Đợt 0.12.80").
- **`0.12.77`–`0.12.78`** (Hoàn tác, mốc, Gen Quiz, khung Script): đạt mức 2; chờ xem tay (cả cảm ứng), duyệt (`LICH-SU.md` "Đợt 0.12.77", "Đợt 0.12.78").
- **Video:** đã code tới `0.12.75`, SPEC 3.7 đã ghi → xem màn thật. Chưa chốt giới hạn tải 50 MB.
0. Người dùng xem tay `0.12.64`–`0.12.67` (khung Audio, kéo tâm / phóng to ảnh; gợi ý câu "Chọn nhiều" bằng khóa thật).
1. Người dùng: khóa OpenAI đã nhập, chạy được; còn chọn theme ở Cài đặt › Theme (chưa chọn thì mọi bài hiện Soft Mono).
   - Xem tay: khung Audio so bản phác, thử khóa thật (mô hình `gpt-6-luna` chưa gọi thật), Trang buổi, hộp giữa màn ở 1280 / 1440, sáng / tối.
2. **Xem trên màn thật** (`0.12.50`–`0.12.59`): Lịch dạy, Trang buổi, Thư viện, Giáo trình, hộp chọn. Di chuyển mới: `sys/0012`, `0013`; `sch/0014`, `0015`.
3. **Chụp, chấm lại 18 màn** (1280, 1440) theo `KE-HOACH-UI-MOC-12-DAT-8-5.md`; người dùng tự chấm màn 2, 5, 9. Chuẩn đã duyệt: TB ≥ 8,5, không màn < 8.
4. **Kiểm tay** `KIEM-TAY-MOC-12.md` (viết cho `0.12.41`, **cần cập nhật theo SPEC 3.3** trước khi dùng; demo `DEMO.md`), diễn tập bước 6, chấm 4 vai (GV, VH ≥ 7.5; HV, Admin ≥ 7.0), duyệt mốc 12.
- E2e cổng riêng: `docs/CHUP-CHAM-LAI-UI.md`. 5173/8787 là của người dùng, không dùng / tắt. Không commit: `playwright.tam.config.ts`, `vite.tam.config.ts`.

## Việc khác còn lại
1. Chưa làm của 3.2: portfolio trong hồ sơ học sinh.
2. Triển khai dữ liệu thật: trên bản `0.12.21` chạy `npm run van-hanh -- sao-luu` trước, rồi `chuyen-32`; cần Cloudflare (Q8).
3. E2e đầy đủ 2 luồng: ~28 ca đỏ lượt đầu (đa số mốc 12), chạy lại riêng thì đạt. `sync.test.ts` #4 (đo tốc độ) chập chờn.
4. Bảng mốc 11 ở kho trường: bỏ sau khi chuyển máy chủ thật. Làm nóng đệm (`Teach.tsx`): mốc 13.
5. Còn mở: mẫu báo cáo, bộ khởi đầu, dạy thử; nền mốc 10 (`DocBlock` K29, K32…).

## Chờ duyệt
- Đề nghị, tự quyết Audio / Video đã vào SPEC 3.7 (`LICH-SU.md` "Sửa đặc tả bản 3.7"). Còn chờ: tự quyết `0.12.62`–`0.12.67`, `0.12.70`–`0.12.72` phần chưa vào SPEC.
- Tự quyết `0.12.62` (8) và đề nghị sửa đặc tả (`LICH-SU.md` "Đợt 0.12.62").
- Tự quyết `0.12.60`, `0.12.63`; tự quyết và đề nghị sửa đặc tả `0.12.59` (`LICH-SU.md`).
- **7 điểm tự quyết đã ghi vào SPEC 3.3**, cần xác nhận (`LICH-SU.md` "Sửa đặc tả bản 3.3").
- Tự quyết: `0.12.58` (1 và 1 ở "Bàn giao sang phiên mới"), `0.12.57` (10), `0.12.55` (8), `0.12.52` (13), `0.12.51` (12), `0.12.50` (16), `0.12.43`–`0.12.47` ("Đợt B–F").
- Tự quyết `0.12.42`, `0.12.35`–`0.12.39` (tệp sản phẩm phải đăng nhập mới mở; Admin không "Xóa tài khoản").
- Tự quyết `0.12.1`–`0.12.8`, `0.12.15`, `0.12.17`, `0.12.22`–`0.12.30`.

## Thảo luận chưa chốt
- **Ảnh tương tác** (đọc `BAN-GIAO-ANH-TUONG-TAC.md`), **Map tour**. Còn mở: PDF, Audio từ chữ.
- Take note chèn ảnh; chế độ đọc. FreeQuiz: kéo từ vào ô trống, đảo vị trí giữa câu.
- Gợi ý từng câu Task chung; Game (mốc 17); Worksheet là repo riêng. Hạn giữ bản sao lưu; khôi phục cả `sys`.

## Bản phác (`https://claude.ai/artifact/…`)
- Riêng tư: hộp chọn `1XbSrMKKNogPx1Yq6EJrRr`, Giáo trình `HCJcRciPxk5WE7stXeSEDr`, Kiểm duyệt `9chZvT34UF6X8SDURA4YM8`.
- **Ai có link đều xem được** (hỏi trước khi đăng thêm): Thư viện `ANJQSi4yxivibeBtPxqDu3`, Lịch dạy `7SpQfVATPUcpd65QqZSpd1`.
- Riêng tư: Reading soạn, chấm, ảnh, in `CbdMm4EVyR7v2YPirRhMgc`.
- 14 màn mốc 12: `8sCAmDPrQAv9ag6sB5rnUK`.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`); checklist `Fj36KZwdsp5pqiPnWZwAwm` rev 2174. Đồng bộ gần nhất: lần 11 (17/11/2026), `docs/Y-KIEN-DUNG-THU.md`.
- Phiên 36–54 chưa so; phiên 54 đọc được doc nhưng kết quả không có số rev.

## Git
- `0.12.85`: nhánh `claude/phien-55-demo-tong`, gộp `main` cục bộ, chưa đẩy.
- Phiên 54 (29/11/2026): đẩy `claude/phien-54-test-muc-3`, gộp vào `main`, **đã đẩy** `main` (tới `0.12.84`).
- Commit bằng biến `GIT_AUTHOR_*`, `GIT_COMMITTER_*`.
