# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB (nên ~3 KB).
> Lịch sử: `docs/nhat-ky/LICH-SU.md` (tra `grep -n "^## "`). Đặc tả: `docs/SPEC.md` **bản 3.20**. Mốc: `KE-HOACH-DUNG.md`. Kiến trúc: `KIEN-TRUC.md` 12.8–9. Vận hành: `MO-HINH-VAN-HANH.md` (rev 25; `SPEC.md` thắng).

## Bàn giao
- **Phiên bản app:** `0.12.171`; typecheck, lint đạt, **chưa chạy test** cho `.171` (đổi: sửa token chữ trắng bìa thẻ, Set gọn + hộp nổi "Set", khóa đóng ở thẻ của người khác, nút Dùng cho buổi viền mảnh, menu Giáo trình trên Thư viện, trang Tài khoản Admin có sẵn danh sách, hồ sơ kiểu CV cho mọi vai, thêm `sys/0022`). Mức 2 của `.170`: đơn vị 1048/1049 (đỏ: `tokens.test.ts` do `#fff` cứng, đã sửa ở `.171`; `countries.test.ts` thiếu `world-atlas`), máy chủ 228/228, e2e cổng riêng 39 đạt, 1 bỏ qua. Mức 3 gần nhất đạt ở `0.12.159`.
- Course: `formatVersion` 14.
- **Mốc:** 0–10 xong. Mốc 11: duyệt phần nền. **Mốc 12:** đã code tới `0.12.171`; chờ duyệt.

## Việc dở dang (bước kế tiếp)
1. **Chạy test mức 3** (đã đề xuất, người dùng chưa chọn). `.165` đổi cách mở và thoát dùng chung. Mức 2 nếu chọn: `m12-thoat` (mới, chưa chạy lần nào), `m12-ui-chuan-bi`, `m12-ui-dat-8-5`, `m12-giao-trinh`, `m12-lich`, `m12-lich-theo-lop`, `m12-van-hanh`, `m12-mot-loi-day`, `m12-hom-nay`, `m12-vao-buoi`, `m12-thu-vien`, `m12-audio`, `m12-pdf`, `m5-player`. `countries.test.ts` đỏ do thiếu `world-atlas` (môi trường).
2. **Xem tay `.165`** (chưa xem bằng mắt): lớp xem đè (bài App, PDF, Video, Audio), phím Esc thật khi toàn màn hình, hộp Chọn từ giáo trình, "+ Tạo" → Bài HTML trong buổi, đường "Thoát" từ Hôm nay / lịch. PDF ở máy thử từng báo `Invalid workerSrc type` (nghi do môi trường).
3. **Còn hạn chế:** từ trang một mục vào "Sửa" rồi thoát ra Thư viện thì mất chữ tìm.
- `.160`–`.164` (`LICH-SU.md` từng đợt): `.160` cần mức 3 và xem tay cây Giáo trình; `.161`–`.163` chưa chạy test; chưa chụp đối chiếu.
- `.156`–`.159`: chờ xem tay, chụp đối chiếu; trang Unit / tổng quan Giáo trình chưa chuẩn hóa; `WeekGrid` Vận hành còn nút chữ; chọn bài sau khi kéo trong cây theo chỉ số.
- **Chuẩn UX** (làm bước mới mới đọc `BAN-GIAO-CHUAN-UX.md`): `SPEC.md` §11.8, `KE-HOACH-CHUAN-UX.md`. Bước 1, 2 đã duyệt; bước 3, 4, 6, 7 (`.119`–`.137`) chờ xem tay. Bước 9–11 (`.138`–`.142`): chưa mức 3 / chưa chạy test, chưa chụp `pdf.html`, chưa xem tay; PDF ⋯ chưa có Chia sẻ, Xóa. Kế: bước 8 Map tour (vẽ bản phác trước).
- `sys/0020`, `0021`: sao lưu trước khi lên dữ liệu thật.
- Xem tay cũ: Map tour `.116`, Ảnh tương tác `.113`, PDF `.88`, `.107`, HTML `.86`, Thư mục `.90`, Reading `.82`–`.83`, `.50`–`.67`, chấm lại 18 màn, `KIEM-TAY-MOC-12.md` (cập nhật theo SPEC 3.3). Chi tiết: `LICH-SU.md` "Bản lưu mục cũ của TRANG-THAI.md".
- **E2e phải chạy cổng riêng** (`playwright.tam.config.ts`, 4173 / 8887, xem `docs/CHUP-CHAM-LAI-UI.md`): cấu hình gốc dùng lại máy chủ 8787 của người dùng và ghi dữ liệu thử vào đó (phiên 03/12/2026 đã lỡ chạy hai lượt như vậy).
- Theme: người dùng chọn ở Cài đặt › Theme. E2e cổng riêng: `docs/CHUP-CHAM-LAI-UI.md`; 5173/8787 của người dùng. Không commit `*.tam.config.ts`.

## Việc khác còn lại
1. Portfolio trong hồ sơ học sinh (3.2).
2. Dữ liệu thật: `npm run van-hanh -- sao-luu` rồi `chuyen-32`; cần Cloudflare (Q8).
3. E2e đầy đủ 2 luồng: ~28 ca đỏ lượt đầu, chạy riêng thì đạt; `sync.test.ts` #4 chập chờn.
4. Bảng mốc 11 ở kho trường: bỏ sau khi chuyển máy chủ thật. Làm nóng đệm (`Teach.tsx`): mốc 13.
5. Còn mở: mẫu báo cáo, bộ khởi đầu, dạy thử; nền mốc 10.

## Chờ duyệt
- Đề nghị sửa SPEC: §11.8 (`.162`, `.164`, `.165`: "+ Tạo" trong buổi bớt loại; "Xem" / "Dạy" mở đè; vòng đời buổi theo giờ), §11.5 (`.160`), §11.7 / §11.8 (`.168`: Link YouTube xem trong app; bỏ dòng gợi ý lesson; nút Xem; thanh Thư viện một hàng), định nghĩa và bố cục Set (`.169`: Set chỉ cùng chủ, cha dẫn đầu; ✕ trên cha giải tán; bìa phẳng), `.170` (ô Loại thay chip, tên và thứ tự menu Admin, bìa thẻ màu theo loại, khối cây Giáo trình 36px), `.171` (dòng "Set" dạng link mở hộp nổi, khóa đóng ở mục của người khác, nút viền mảnh, trang Tài khoản Admin, hồ sơ kiểu CV; chi tiết ở `LICH-SU.md`). Chưa làm ở hồ sơ: cột trái "lớp phụ trách", "buổi sắp tới", thống kê buổi (mới có trường, vai, số tài nguyên).
- Ảnh tương tác `.108`–`.113`; 7 điểm tự quyết ở SPEC 3.3.
- "Tự quyết", "Đề nghị sửa đặc tả" của các đợt `.1`–`.72`, `.140`: "Bản lưu mục cũ" trong `LICH-SU.md`.

## Thảo luận chưa chốt
- Audio từ chữ; Take note chèn ảnh; chế độ đọc; FreeQuiz kéo từ, đảo câu; gợi ý từng câu Task chung; Game (mốc 17); Worksheet repo riêng; hạn sao lưu, khôi phục `sys`.

## Bản phác (`https://claude.ai/artifact/…`)
- Riêng tư: hộp chọn `1XbSrMKKNogPx1Yq6EJrRr`, Giáo trình `HCJcRciPxk5WE7stXeSEDr`, Kiểm duyệt `9chZvT34UF6X8SDURA4YM8`, Reading `CbdMm4EVyR7v2YPirRhMgc`.
- **Ai có link đều xem được** (hỏi trước khi đăng thêm): Thư viện `ANJQSi4yxivibeBtPxqDu3`, Lịch dạy `7SpQfVATPUcpd65QqZSpd1`.
- 14 màn mốc 12: `8sCAmDPrQAv9ag6sB5rnUK`.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`); checklist `Fj36KZwdsp5pqiPnWZwAwm` rev 2174. Đồng bộ gần nhất: lần 11 (17/11/2026), `docs/Y-KIEN-DUNG-THU.md`.

## Git
- Nhánh phiên `claude/admin-page-flow-ui-bdc905` đã gộp vào `main` cục bộ (`.165`); **chưa đẩy** phần sau `.159`.
