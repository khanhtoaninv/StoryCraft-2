# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử: `docs/nhat-ky/LICH-SU.md` (tra `grep -n "^## "`). Đặc tả: `docs/SPEC.md` **bản 3.8** (đọc theo mục). Mốc: `KE-HOACH-DUNG.md`. Kiến trúc: `KIEN-TRUC.md` 12.8, 12.9. Vận hành: `MO-HINH-VAN-HANH.md` (rev 25; `SPEC.md` thắng).

## Bàn giao
- **Phiên bản app:** `0.12.77` (phiên 52, 28/11/2026; **chưa chạy test**). Mức 1 ở `0.12.76`: 854/854, 169/169. Mức 2 ở `0.12.75`: trình duyệt 10/10. Mức 3 gần nhất ở `0.12.73`: 849/849, 169/169, trình duyệt 729 đạt / 20 đỏ / 3 bỏ qua; chạy lại 20 ca đỏ đạt. `PW_CHROMIUM`: Chrome thật.
- Bản này đổi course sang `formatVersion` 12.
- **Mốc:** 0–10 xong. Mốc 11: chỉ duyệt phần nền. **Mốc 12:** đã code tới `0.12.76`; chờ kiểm tay, duyệt mốc.

## Việc dở dang (bước kế tiếp)
- **`0.12.77`** (Hoàn tác, xóa mốc ba nơi, Gen Quiz thay hết, bỏ xóa script, khung Script): **chờ test**, xem tay; 3 tự quyết (`LICH-SU.md` "Đợt 0.12.77").
- **Video:** đã code tới `0.12.75`, SPEC 3.7 đã ghi → xem màn thật. Chưa chốt giới hạn tải 50 MB. Chưa thử MOV.
0. Người dùng xem tay `0.12.64`–`0.12.67` (khung Audio, kéo tâm / phóng to ảnh; gợi ý câu "Chọn nhiều" bằng khóa thật) và xác nhận nút ✕ trên header.
1. Người dùng: khóa OpenAI đã nhập, chạy được; còn chọn theme ở Cài đặt › Theme (chưa chọn thì mọi bài hiện Soft Mono).
   - Xem tay: khung Audio so bản phác, thử khóa thật (mô hình `gpt-6-luna` chưa gọi thật), Trang buổi, hộp giữa màn ở 1280 / 1440, sáng / tối.
2. **Xem trên màn thật** (`0.12.50`–`0.12.59`): Lịch dạy, Trang buổi, Thư viện, Giáo trình, hộp chọn. Di chuyển mới: `sys/0012`, `0013`; `sch/0014`, `0015`.
3. **Chụp, chấm lại 18 màn** (1280, 1440) theo `KE-HOACH-UI-MOC-12-DAT-8-5.md`; người dùng tự chấm màn 2, 5, 9. Chuẩn đã duyệt: TB ≥ 8,5, không màn < 8.
4. **Kiểm tay** `KIEM-TAY-MOC-12.md` (viết cho `0.12.41`, **cần cập nhật theo SPEC 3.3** trước khi dùng; demo `DEMO.md`), diễn tập bước 6, chấm 4 vai (GV, VH ≥ 7.5; HV, Admin ≥ 7.0), duyệt mốc 12.
- Cách chụp, e2e cổng riêng: `docs/CHUP-CHAM-LAI-UI.md`. Cổng 5173/8787 là của người dùng, không dùng / tắt. Tạm, không commit: `playwright.tam.config.ts`, `vite.tam.config.ts`.

## Việc khác còn lại
- `0.12.76`: người dùng xác nhận hết cửa sổ `node.exe` khi test.
1. Chưa làm của 3.2: portfolio trong hồ sơ học sinh.
2. Triển khai dữ liệu thật: trên bản `0.12.21` chạy `npm run van-hanh -- sao-luu` trước, rồi `chuyen-32`; cần Cloudflare (Q8).
3. Chạy đủ bộ e2e vẫn đỏ vài chục ca mốc 12 do quá hạn (chạy lại thì đạt), chưa rõ vì sao; `m11-dang-nhap` "máy dùng chung" chập chờn.
4. Bảng bài / mẫu / giáo trình mốc 11 ở kho trường (chỉ đọc): bỏ sau khi chuyển trên máy chủ thật. Làm nóng đệm `0.11.6` (`Teach.tsx`): mốc 13.
5. Còn mở: mẫu báo cáo chi tiết, bộ khởi đầu, dạy thử; nền mốc 10 (tay chữ / header / Aa / ảnh card / Submit; máy chiếu thật; `DocBlock` K29, K32).

## Chờ duyệt
- Đề nghị, tự quyết Audio / Video đã vào SPEC 3.7 (`LICH-SU.md` "Sửa đặc tả bản 3.7"). Còn chờ: tự quyết `0.12.62`–`0.12.67`, `0.12.70`–`0.12.72` phần chưa vào SPEC.
- `0.12.63`: 1 tự quyết.
- Tự quyết `0.12.62` (8) và đề nghị sửa đặc tả (`LICH-SU.md` "Đợt 0.12.62").
- Tự quyết `0.12.60`; tự quyết và đề nghị sửa đặc tả `0.12.59` (`LICH-SU.md`).
- **7 điểm tự quyết đã ghi vào SPEC 3.3**, cần xác nhận (`LICH-SU.md` "Sửa đặc tả bản 3.3").
- Tự quyết: `0.12.58` (1 và 1 ở "Bàn giao sang phiên mới"), `0.12.57` (10), `0.12.55` (8), `0.12.52` (13), `0.12.51` (12), `0.12.50` (16), `0.12.43`–`0.12.47` ("Đợt B–F").
- Tự quyết `0.12.42`, `0.12.35`–`0.12.39` (tệp sản phẩm phải đăng nhập mới mở; Admin không "Xóa tài khoản").
- Tự quyết `0.12.1`–`0.12.8`, `0.12.15`, `0.12.17`, `0.12.22`–`0.12.30`. Để sau: Phụ đạo (mốc 16), báo cáo (mốc 15), bản điện thoại.

## Thảo luận chưa chốt
- **Tài nguyên tương tác:** còn mở: Ảnh / PDF (§11.7), Audio từ chữ, bài từ Text.
- Take note chèn ảnh; chế độ đọc (bậc 2). FreeQuiz: kéo từ vào ô trống, đảo vị trí giữa câu.
- Gợi ý từng câu Task chung; Game (mốc 17); Worksheet là repo riêng. Hạn giữ bản sao lưu; khôi phục cả `sys`.

## Bản phác (`https://claude.ai/artifact/…`)
- Riêng tư: hộp chọn `1XbSrMKKNogPx1Yq6EJrRr`, Giáo trình `HCJcRciPxk5WE7stXeSEDr`, Kiểm duyệt `9chZvT34UF6X8SDURA4YM8`.
- **Ai có link đều xem được** (hỏi trước khi đăng thêm): Thư viện `ANJQSi4yxivibeBtPxqDu3`, Lịch dạy `7SpQfVATPUcpd65QqZSpd1`.
- 14 màn mốc 12: `8sCAmDPrQAv9ag6sB5rnUK`.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`); checklist `Fj36KZwdsp5pqiPnWZwAwm` rev 2174. Đồng bộ gần nhất: lần 11 (17/11/2026), `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev; không đổi thì bỏ qua. Phiên 36–50 chưa so.

## Git
- Phiên 51: đã gộp tới `0.12.67` vào `main` cục bộ (lệnh "gộp main" lần ba, sau test mức 3). **Đã đẩy** nhánh `claude/mo-phien-ff3a70` và `main` lên GitHub (lệnh "đẩy git").
- Phiên 52: đã gộp tới SPEC 3.7 (`0.12.76`) vào `main` và **đã đẩy** nhánh `claude/audio-video-interactive-f16e5a`, `main` (lệnh "đẩy git"). Đã gộp `0.12.77` vào `main` cục bộ, chưa đẩy. Mức 3 chưa chạy từ `0.12.74`.
- Commit bằng biến `GIT_AUTHOR_*`, `GIT_COMMITTER_*` (git chưa đặt danh tính).
