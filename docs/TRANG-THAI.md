# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB (nên ~3 KB).
> Lịch sử: `docs/nhat-ky/LICH-SU.md` (tra `grep -n "^## "`). Đặc tả: `docs/SPEC.md` **bản 3.20**. Mốc: `KE-HOACH-DUNG.md`. Kiến trúc: `KIEN-TRUC.md` 12.8–9. Vận hành: `MO-HINH-VAN-HANH.md` (rev 25; `SPEC.md` thắng).

## Bàn giao
- **Phiên bản app:** `0.12.164`; typecheck, lint đạt; **chưa chạy test** (`.164` đạt mức 2: đơn vị 1043/1043, máy chủ 228/228, e2e 60/60 sau sửa 3 ca; `.160` đạt mức 2; mức 3 gần nhất đạt ở `0.12.159`: đơn vị 1033/1033, máy chủ 225/225, e2e đạt sau sửa 3 ca).
- Course: `formatVersion` 14.
- **Mốc:** 0–10 xong. Mốc 11: duyệt phần nền. **Mốc 12:** đã code tới `0.12.164`; chờ duyệt.

## Việc dở dang (bước kế tiếp)
- **`.164` vòng đời buổi theo giờ (Xem bài / Giảng bài / Thoát, máy chủ tự kết thúc), Trang buổi khung cố định, ô chọn tệp pill** (`LICH-SU.md` "Đợt 0.12.164", đề nghị sửa SPEC §11.8): test mức 2 đạt (lỗi 500 do `settleLive` dùng nhầm kho trường đã sửa), chưa chụp; `countries.test.ts` đỏ do thiếu `world-atlas` (môi trường).
- **`.163` hộp Chọn từ giáo trình: ô xổ xuống, tìm toàn bộ giáo trình của lớp, bỏ "Chưa dạy", sửa viền** (`LICH-SU.md` "Đợt 0.12.163"): chưa chạy test, chưa chụp.
- **`.162` "+ Tạo" đủ 8 loại (`SessionNew`), trang Chọn từ giáo trình (ký hiệu tích xanh / gạch cam, "Học sinh")** (`LICH-SU.md` "Đợt 0.12.162"): chưa chạy test, chưa chụp.
- **`.161` thẻ tài nguyên chỉ ảnh đại diện + tên người tạo** (`LICH-SU.md` "Đợt 0.12.161"): chạy test, chụp đối chiếu Thư viện, hộp chọn, lesson.
- **`.160` cây Giáo trình theo đơn vị giảng dạy** (`LICH-SU.md` "Đợt 0.12.160", đề nghị sửa đặc tả ở mục thảo luận ngay dưới; bản phác `docs/ban-phac/giao-trinh/cay-giao-trinh.html`): chạy **test mức 3** (nhất là máy chủ và e2e Giáo trình, lesson trống nay không vào lộ trình), xem tay (chế độ tối, kéo thả, dấu + ở Unit nhóm, ô liên kết), rồi đưa đề nghị vào SPEC §11.5 khi người dùng duyệt.
- **`.156`–`.159`** (`LICH-SU.md` "Đợt 0.12.156–0.12.159"): lịch theo lớp, Giáo trình, buổi dạy tự thay buổi cũ: chờ xem tay và chụp đối chiếu. Còn: trang Unit / tổng quan Giáo trình chưa chuẩn hóa như trang bài; `WeekGrid` Vận hành còn nút chữ; chọn bài sau khi kéo trong cây theo chỉ số.
- **Chuẩn UX: khi làm bước Chuẩn UX mới đọc `BAN-GIAO-CHUAN-UX.md` (không đọc lúc mở phiên)**. `SPEC.md` §11.8, `KE-HOACH-CHUAN-UX.md` (13 bước). Bước 1, 2 đã duyệt; bước 3, 4 (`.119`–`.124`), 6 (`.129`–`.132`), 7 Hình ảnh (`.133`–`.137`, `BAN-GIAO-BUOC-7.md`, đạt mức 3): chờ xem tay.
- Bước 9 Reading `.138`, bước 10 PDF `.139` (`KE-HOACH-BUOC-9.md`, `-10.md`): chưa mức 3, chưa chụp đối chiếu `pdf.html`, chưa xem tay; PDF ⋯ chưa có Chia sẻ, Xóa. Bước 11 Link, HTML `.140` (`KE-HOACH-BUOC-11.md`), `.141`–`.142` (màn xem chung): chưa chạy test, chưa xem tay.
- **Kế:** test mức 2; bước 8 Map tour (vẽ bản phác trước). `sys/0020`, `0021`: sao lưu trước khi lên dữ liệu thật.
- Xem tay còn lại: Map tour `.116`, Ảnh tương tác `.113`, PDF `.107`, `.88`, HTML `.86`, Thư mục `.90`, Chấm điểm / giao diện Reading `.82`–`.83`, `.64`–`.67`, màn thật `.50`–`.59`, chấm lại 18 màn, `KIEM-TAY-MOC-12.md` (cần cập nhật theo SPEC 3.3). Chi tiết: `LICH-SU.md` mục "Bản lưu mục cũ của TRANG-THAI.md" và các đợt tương ứng.
- Người dùng: chọn theme ở Cài đặt › Theme (chưa chọn thì mọi bài hiện Soft Mono).
- E2e cổng riêng: `docs/CHUP-CHAM-LAI-UI.md`; 5173/8787 của người dùng. Không commit `*.tam.config.ts`.

## Việc khác còn lại
1. Chưa làm của 3.2: portfolio trong hồ sơ học sinh.
2. Dữ liệu thật: `npm run van-hanh -- sao-luu` trước, rồi `chuyen-32`; cần Cloudflare (Q8).
3. E2e đầy đủ 2 luồng: ~28 ca đỏ lượt đầu, chạy lại riêng thì đạt; `sync.test.ts` #4 chập chờn.
4. Bảng mốc 11 ở kho trường: bỏ sau khi chuyển máy chủ thật. Làm nóng đệm (`Teach.tsx`): mốc 13.
5. Còn mở: mẫu báo cáo, bộ khởi đầu, dạy thử; nền mốc 10.

## Chờ duyệt
- Ảnh tương tác `.108`–`.113` (đề nghị `.112`, `.113` vào đặc tả); 7 điểm tự quyết ở SPEC 3.3.
- Các mục "Tự quyết" và "Đề nghị sửa đặc tả" của `.1`–`.8`, `.15`, `.17`, `.22`–`.30`, `.35`–`.63`, `.70`–`.72`, `.140`: danh sách đầy đủ ở "Bản lưu mục cũ" trong `LICH-SU.md`.

## Thảo luận chưa chốt
- Audio từ chữ; Take note chèn ảnh; chế độ đọc; FreeQuiz kéo từ, đảo câu; gợi ý từng câu Task chung; Game (mốc 17); Worksheet repo riêng; hạn sao lưu, khôi phục `sys`.

## Bản phác (`https://claude.ai/artifact/…`)
- Riêng tư: hộp chọn `1XbSrMKKNogPx1Yq6EJrRr`, Giáo trình `HCJcRciPxk5WE7stXeSEDr`, Kiểm duyệt `9chZvT34UF6X8SDURA4YM8`, Reading `CbdMm4EVyR7v2YPirRhMgc`.
- **Ai có link đều xem được** (hỏi trước khi đăng thêm): Thư viện `ANJQSi4yxivibeBtPxqDu3`, Lịch dạy `7SpQfVATPUcpd65QqZSpd1`.
- 14 màn mốc 12: `8sCAmDPrQAv9ag6sB5rnUK`.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`); checklist `Fj36KZwdsp5pqiPnWZwAwm` rev 2174. Đồng bộ gần nhất: lần 11 (17/11/2026), `docs/Y-KIEN-DUNG-THU.md`.

## Git
- `main` đã đẩy tới `.159`; nhánh `claude/admin-page-flow-ui-bdc905` có `.160` (commit cục bộ, chưa đẩy, chưa gộp `main`).
