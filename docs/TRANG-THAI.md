# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử: `docs/nhat-ky/LICH-SU.md` (tra `grep -n "^## "`). Đặc tả: `docs/SPEC.md` **bản 3.19**. Mốc: `KE-HOACH-DUNG.md`. Kiến trúc: `KIEN-TRUC.md` 12.8–9. Vận hành: `MO-HINH-VAN-HANH.md` (rev 25; `SPEC.md` thắng).

## Bàn giao
- **Phiên bản app:** `0.12.142`, build, lint; **chưa chạy test** (mức 2 gần nhất ở `.140`: 23/24, ca Link mới chập chờn); chưa chạy mức 3.
- Course: `formatVersion` 14.
- **Mốc:** 0–10 xong. Mốc 11: duyệt phần nền. **Mốc 12:** đã code tới `0.12.140`; chờ duyệt.

## Việc dở dang (bước kế tiếp)
- **Chuẩn UX: đọc `BAN-GIAO-CHUAN-UX.md` trước**. `SPEC.md` §11.8, `KE-HOACH-CHUAN-UX.md` (13 bước). Bước 1, 2 đã duyệt; bước 3, 4 (`.119`–`.124`) **chờ xem tay**. Bước 6 (`.129`–`.132`): xem tay. Bước 7 Hình ảnh (`.133`–`.137`): đạt mức 3; **biên bản `BAN-GIAO-BUOC-7.md`**; chờ xem tay, duyệt. **Bước 9 Reading `.138`** và **bước 10 PDF `.139`** (phạm vi hẹp; `KE-HOACH-BUOC-9.md`, `-10.md`; `LICH-SU.md` "Đợt 0.12.138–0.12.139"): code xong, bước 10 đạt mức 2; chưa mức 3, chưa chụp đối chiếu `pdf.html`, chưa xem tay mất mạng / hai thẻ; PDF ⋯ chưa có Chia sẻ, Xóa. **Bước 11 Link, HTML `.140`** (`KE-HOACH-BUOC-11.md`; `LICH-SU.md` "Đợt 0.12.140"): code xong, chưa chạy test, chưa xem tay. Kế: test mức 2; bước 8 Map tour (vẽ bản phác trước). `sys/0020`, `0021`: sao lưu trước khi lên dữ liệu thật.
- **Map tour `.116`** (`LICH-SU.md` "Đợt 0.12.116"): xem tay (mạng lớp, máy chiếu, khóa thật), duyệt.
- **Ảnh tương tác `0.12.113`** (`LICH-SU.md`): Thử tay: bản đồ, ô quốc gia, "Get Info" trên mạng lớp, máy chiếu; tạo âm, AI Gen khóa thật; cảm ứng, YouTube.
- **PDF `0.12.107`:** e2e `m12-pdf` đạt (mức 2); Gen Audio chưa gọi OpenAI thật. Chưa thử phiếu thật, chưa xem tối.
- **`.88`, HTML `.86`:** chờ xem tay.
- **Thư mục `0.12.90`** (SPEC 3.15): đạt mức 3; kế: xem tay.
- **Chấm điểm, giao diện Reading** (SPEC 3.12, 3.13; `0.12.82`, `0.12.83`): đạt mức 2; chờ xem tay, duyệt tự quyết (`LICH-SU.md`); chấm tay ~10 bài.
0. Người dùng xem tay `0.12.64`–`0.12.67` (khung Audio, kéo tâm / phóng to ảnh; gợi ý câu "Chọn nhiều" bằng khóa thật).
1. Người dùng: khóa OpenAI đã nhập, chạy được; còn chọn theme ở Cài đặt › Theme (chưa chọn thì mọi bài hiện Soft Mono).
   - Xem tay: khung Audio, khóa thật (`gpt-6-luna` chưa gọi thật), Trang buổi, hộp giữa màn 1280 / 1440, sáng / tối.
2. **Xem trên màn thật** `0.12.50`–`0.12.59`. Di chuyển: `sys/0012`, `0013`; `sch/0014`, `0015`.
3. **Chụp, chấm lại 18 màn** (1280, 1440) theo `KE-HOACH-UI-MOC-12-DAT-8-5.md`; người dùng tự chấm màn 2, 5, 9. Chuẩn đã duyệt: TB ≥ 8,5, không màn < 8.
4. **Kiểm tay** `KIEM-TAY-MOC-12.md` (viết cho `0.12.41`, **cần cập nhật theo SPEC 3.3** trước khi dùng; demo `DEMO.md`), diễn tập bước 6, chấm 4 vai (GV, VH ≥ 7.5; HV, Admin ≥ 7.0), duyệt mốc 12.
- E2e cổng riêng: `docs/CHUP-CHAM-LAI-UI.md`; 5173/8787 của người dùng. Không commit `*.tam.config.ts`.

## Việc khác còn lại
1. Chưa làm của 3.2: portfolio trong hồ sơ học sinh.
2. Triển khai dữ liệu thật: trên bản `0.12.21` chạy `npm run van-hanh -- sao-luu` trước, rồi `chuyen-32`; cần Cloudflare (Q8).
3. E2e đầy đủ 2 luồng: ~28 ca đỏ lượt đầu (đa số mốc 12), chạy lại riêng thì đạt. `sync.test.ts` #4 (đo tốc độ) chập chờn.
4. Bảng mốc 11 ở kho trường: bỏ sau khi chuyển máy chủ thật. Làm nóng đệm (`Teach.tsx`): mốc 13.
5. Còn mở: mẫu báo cáo, bộ khởi đầu, dạy thử; nền mốc 10 (`DocBlock` K29, K32…).

## Chờ duyệt
- **Ảnh tương tác** `.108`–`.113`: xem tay, duyệt tự quyết và đặc điểm nước (`countryNotes.txt`); đề nghị `.112`, `.113` vào đặc tả.
- Đề nghị, tự quyết Audio / Video đã vào SPEC 3.7 (`LICH-SU.md` "Sửa đặc tả bản 3.7"). Còn chờ: tự quyết `0.12.62`–`0.12.67`, `0.12.70`–`0.12.72` phần chưa vào SPEC.
- Tự quyết `0.12.62` (8), `0.12.60`, `0.12.63`, `0.12.59` và đề nghị sửa đặc tả.
- **7 điểm tự quyết đã ghi vào SPEC 3.3**, cần xác nhận (`LICH-SU.md` "Sửa đặc tả bản 3.3").
- Tự quyết: `0.12.58` (1 và 1 ở "Bàn giao sang phiên mới"), `.57` (10), `.55` (8), `.52` (13), `.51` (12), `.50` (16), `.43`–`.47` ("Đợt B–F"). `.140`: "Đợt 0.12.140".
- Tự quyết `0.12.1`–`0.12.8`, `.15`, `.17`, `.22`–`.30`, `.35`–`.39`, `.42`.

## Thảo luận chưa chốt
- Audio từ chữ.
- Take note chèn ảnh; chế độ đọc; FreeQuiz kéo từ, đảo câu; gợi ý từng câu Task chung; Game (mốc 17); Worksheet repo riêng; hạn sao lưu, khôi phục `sys`.

## Bản phác (`https://claude.ai/artifact/…`)
- Riêng tư: hộp chọn `1XbSrMKKNogPx1Yq6EJrRr`, Giáo trình `HCJcRciPxk5WE7stXeSEDr`, Kiểm duyệt `9chZvT34UF6X8SDURA4YM8`.
- **Ai có link đều xem được** (hỏi trước khi đăng thêm): Thư viện `ANJQSi4yxivibeBtPxqDu3`, Lịch dạy `7SpQfVATPUcpd65QqZSpd1`.
- Riêng tư: Reading soạn, chấm, ảnh, in `CbdMm4EVyR7v2YPirRhMgc`.
- 14 màn mốc 12: `8sCAmDPrQAv9ag6sB5rnUK`.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`); checklist `Fj36KZwdsp5pqiPnWZwAwm` rev 2174. Đồng bộ gần nhất: lần 11 (17/11/2026), `docs/Y-KIEN-DUNG-THU.md`.

## Git
- Đã đẩy tới `.121`; `main` đã đẩy `.137`; `.138`–`.140` chưa đẩy (đã gộp `main` cục bộ); thư mục `main` chưa đồng bộ (biên bản mục 5).
