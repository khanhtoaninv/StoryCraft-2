# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử: `docs/nhat-ky/LICH-SU.md` (tra `grep -n "^## "`). Đặc tả: `docs/SPEC.md` **bản 3.4** (đọc theo mục). Mốc: `KE-HOACH-DUNG.md`. Kiến trúc: `KIEN-TRUC.md` 12.8, 12.9. Vận hành: `MO-HINH-VAN-HANH.md` (rev 25; `SPEC.md` thắng).

## Bàn giao
- **Phiên bản app:** `0.12.61` (phiên 51, 27/11/2026). **Mức 2 đạt:** đơn vị 827/827, máy chủ 162/162, trình duyệt 6 tệp 48 đạt / 1 bỏ qua. Mức 3 chạy ở `0.12.60`: trình duyệt 738 đạt / 16 đỏ / 3 bỏ qua; chạy lại trên kho sạch còn 1 đỏ (đã sửa ở `0.12.61`). Chrome thật: `PW_CHROMIUM`.
- **Mốc:** 0–10 xong. Mốc 11: chỉ duyệt phần nền. **Mốc 12:** đã code tới `0.12.60` (gồm Audio tương tác, SPEC §11.7); `0.12.61` sửa kéo thả; đã test mức 3 ở `0.12.60`, đã kiểm tay Audio (ra SPEC 3.4), chờ kiểm tay phần còn lại, duyệt mốc.

- **Phiên 51:** `0.12.59` thụt mục con trong set, khung xem trước chung, "Chi tiết" theo mục đang chọn, chủ bài sửa thông tin tại trang Chi tiết, hàng tài nguyên chung (Giáo trình, hộp chọn, trang buổi).
- `0.12.60`: Audio tương tác (ảnh, script, quiz tay / AI; khung dạy `#/au/<id>`); `formatVersion` 11; di chuyển `sys/0014`; thư viện mới `@anthropic-ai/sdk` (**cần `npm install`**).

## Việc dở dang (bước kế tiếp)
0. **Chờ lệnh code đợt 1** của `KE-HOACH-SAU-KIEM-TAY-AUDIO.md` (SPEC 3.4, 4 đợt `0.12.62`–`0.12.65`: hộp giữa màn + "Sửa" → khung Audio → khóa OpenAI ở Admin → theme chung); duyệt 7 điểm tự điền (mục 4). Bổ sung S1–S4 (script) đã đồng ý, chưa vào SPEC.
1. **Xem tay Trang buổi** (đầu ngăn, tab Thông tin) sau `0.12.61`; chạy mức 3 trước khi đẩy git.
   - Audio: thử khóa thật (người dùng tự điền `server/.dev.vars` theo `.dev.vars.example`; mô hình OpenAI `gpt-6-luna` chưa gọi thật) và xem khung dạy trên màn thật.
2. **Xem trên màn thật** (`0.12.50`–`0.12.59`): Lịch dạy, Trang buổi, Thư viện, Giáo trình, hộp chọn. Di chuyển mới: `sys/0012`, `0013`; `sch/0014`, `0015`.
3. **Chụp, chấm lại 18 màn** (1280, 1440) theo `KE-HOACH-UI-MOC-12-DAT-8-5.md`; người dùng tự chấm màn 2, 5, 9. Chuẩn đã duyệt: TB ≥ 8,5, không màn < 8.
4. **Kiểm tay** `KIEM-TAY-MOC-12.md` (viết cho `0.12.41`, **cần cập nhật theo SPEC 3.3** trước khi dùng; demo `DEMO.md`), diễn tập bước 6, chấm 4 vai (GV, VH ≥ 7.5; HV, Admin ≥ 7.0), duyệt mốc 12.
- Cách chụp, e2e cổng riêng: `docs/CHUP-CHAM-LAI-UI.md`. Cổng 5173/8787 là của người dùng, không dùng / tắt. Tạm, không commit: `playwright.tam.config.ts`, `vite.tam.config.ts`.

## Việc khác còn lại
1. Chưa làm của 3.2: portfolio trong hồ sơ học sinh.
2. Triển khai dữ liệu thật: trên bản `0.12.21` chạy `npm run van-hanh -- sao-luu` trước, rồi `chuyen-32`; cần Cloudflare (Q8).
3. Dữ liệu e2e phình làm chậm (chạy trên kho sạch); `m12-van-hanh`, `m12-ui-tran`, `m12-ui-khong-tran` từng đỏ khi chạy song song, chưa rõ nguyên nhân.
4. Bảng bài / mẫu / giáo trình mốc 11 ở kho trường (chỉ đọc): bỏ sau khi chuyển trên máy chủ thật. Làm nóng đệm `0.11.6` (`Teach.tsx`): mốc 13.
5. Còn mở: mẫu báo cáo chi tiết, bộ khởi đầu, dạy thử; nền mốc 10 (tay chữ / header / Aa / ảnh card / Submit; máy chiếu thật; `DocBlock` K29, K32).

## Chờ duyệt
- Tự quyết `0.12.60`; tự quyết và đề nghị sửa đặc tả `0.12.59` (`LICH-SU.md`).
- **7 điểm tự quyết đã ghi vào SPEC 3.3**, cần xác nhận (`LICH-SU.md` "Sửa đặc tả bản 3.3").
- Tự quyết: `0.12.58` (1 và 1 ở "Bàn giao sang phiên mới"), `0.12.57` (10), `0.12.55` (8), `0.12.52` (13), `0.12.51` (12), `0.12.50` (16), `0.12.43`–`0.12.47` ("Đợt B–F").
- Tự quyết `0.12.42`, `0.12.35`–`0.12.39` (tệp sản phẩm phải đăng nhập mới mở; Admin không "Xóa tài khoản").
- Tự quyết `0.12.1`–`0.12.8`, `0.12.15`, `0.12.17`, `0.12.22`–`0.12.30`. Để sau: Phụ đạo (mốc 16), báo cáo (mốc 15), bản điện thoại.

## Thảo luận chưa chốt
- **Tài nguyên tương tác:** Audio đã code (`0.12.60`); còn mở: khung cho Video / Ảnh / PDF (SPEC §11.7), Audio từ chữ, bài từ Text.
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
- Phiên 51: tới `0.12.61` kèm kết quả test, nhánh `claude/mo-phien-ff3a70` **đã gộp `main` cục bộ**. Chưa đẩy.
- Nhánh `claude/mo-phien-5392cb` (phiên 50) **đã gộp `main` cục bộ** tới `0.12.58` kèm bàn giao. **Chưa đẩy** GitHub (`origin/main` còn ở `7d2247a`).
- Thư mục chính còn thay đổi chưa commit ở `package-lock.json` (có sẵn, không đụng).
- Commit bằng biến `GIT_AUTHOR_*`, `GIT_COMMITTER_*` (git chưa đặt danh tính).
