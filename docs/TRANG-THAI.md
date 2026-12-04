# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB (nên ~3 KB).
> Lịch sử: `docs/nhat-ky/LICH-SU.md` (tra `grep -n "^## "`). Đặc tả: `docs/SPEC.md` **bản 3.20**. Mốc: `KE-HOACH-DUNG.md`. Kiến trúc: `KIEN-TRUC.md` 12.8–9. Vận hành: `MO-HINH-VAN-HANH.md` (rev 25; `SPEC.md` thắng).

## Bàn giao
- **Phiên bản app:** `0.13.6` (mốc 13a; `0.13.6` = lệnh `npm run dev:lan` (HTTPS cho máy cùng mạng, VAN-HANH mục 1); `0.13.5` = cấu hình triển khai Cloudflare môi trường Thử (VAN-HANH mục 6), đã deploy https://storycraft-thu.storycraft-pinta.workers.dev; `0.13.4` = sửa lỗi test `0.13.3`, Link trong Dạy thử, Xem bài, header Map, Việc tồn cột phải; chưa chạy test; `0.13.1` = cả năm đợt). **Mức 3 của `0.13.1` đạt (04/12/2026):** đơn vị 1082/1082 (tệp `countries.test` không nạp vì worktree thiếu `world-atlas`, chạy `npm install`), máy chủ 231/231, trình duyệt 785 đạt + 24 ca hết giờ lượt đầu, chạy lại tuần tự 29/29 đạt.
- Course: `formatVersion` 14.
- **Mốc:** 0–10 xong. Mốc 11: duyệt phần nền. **Mốc 12: đã chốt (03/12/2026, `0.12.175`)**, kèm nợ xem tay (`LICH-SU.md` "Chốt mốc 12"). **Mốc 13a (màn đang dạy): đã code `0.13.1`** theo bản phác đã duyệt (`docs/ban-phac/mo-13a/man-dang-day.html`): mã ở `src/teach/`, đối chiếu và chỗ lệch ở `LICH-SU.md` "Đợt 0.13.1". **Kế: xem tay (âm thanh, hoạt ảnh quay, Alt+kéo nhân đôi, kéo góc, bảng nhỏ, thư viện + Thêm, điểm danh thật), rồi duyệt 13a.**

## Việc dở dang (bước kế tiếp)
0. **`0.13.4` chưa chạy test** (mức 2 của `0.13.3`: đơn vị 3 đỏ, trình duyệt 1 đỏ, đã sửa ở `0.13.4`; `sync.test #4` chập chờn, `countries.test` thiếu `world-atlas`). `0.13.3`: trang buổi, Dạy thử, Thông tin của lesson; chi tiết `LICH-SU.md` "Đợt 0.13.3", "Đợt 0.13.4".
1. **Xem tay 13a** theo danh sách ở mục Bàn giao; hạn chế đã biết ở `LICH-SU.md` "Đợt 0.13.1".
2. **Xem tay `.165`** (chưa xem bằng mắt): lớp xem đè (bài App, PDF, Video, Audio), phím Esc thật khi toàn màn hình, hộp Chọn từ giáo trình, "+ Tạo" → Bài HTML trong buổi, đường "Thoát" từ Hôm nay / lịch. PDF ở máy thử từng báo `Invalid workerSrc type` (nghi do môi trường).
3. **Còn hạn chế:** từ trang một mục vào "Sửa" rồi thoát ra Thư viện thì mất chữ tìm.
- `.156`–`.164` (`LICH-SU.md`): chờ xem tay; trang Unit / tổng quan Giáo trình chưa chuẩn hóa; `WeekGrid` còn nút chữ.
- **Chuẩn UX** (làm bước mới mới đọc `BAN-GIAO-CHUAN-UX.md`): `SPEC.md` §11.8, `KE-HOACH-CHUAN-UX.md`. Bước 1, 2 đã duyệt; bước 3, 4, 6, 7 (`.119`–`.137`) chờ xem tay. Bước 9–11 (`.138`–`.142`): chưa mức 3 / chưa chạy test, chưa chụp `pdf.html`, chưa xem tay; PDF ⋯ chưa có Chia sẻ, Xóa. Kế: bước 8 Map tour (vẽ bản phác trước).
- `sys/0020`, `0021`: sao lưu trước khi lên dữ liệu thật.
- Xem tay cũ (Map tour, Ảnh tương tác, PDF, HTML, Thư mục, Reading, chấm lại 18 màn, `KIEM-TAY-MOC-12.md`): `LICH-SU.md` "Bản lưu mục cũ của TRANG-THAI.md".
- **E2e phải chạy cổng riêng** (`playwright.tam.config.ts`, 4173 / 8887, xem `docs/CHUP-CHAM-LAI-UI.md`): cấu hình gốc dùng lại máy chủ 8787 của người dùng và ghi dữ liệu thử vào đó (phiên 03/12/2026 đã lỡ chạy hai lượt như vậy).
- Không commit `*.tam.config.ts`.

## Việc khác còn lại
1. Portfolio trong hồ sơ học sinh (3.2).
2. Dữ liệu thật: `npm run van-hanh -- sao-luu` rồi `chuyen-32`; cần Cloudflare (Q8).
3. E2e đầy đủ 2 luồng: ~28 ca đỏ lượt đầu, chạy riêng thì đạt; `sync.test.ts` #4 chập chờn.
4. Bảng mốc 11 ở kho trường: bỏ sau khi chuyển máy chủ thật. Làm nóng đệm (`Teach.tsx`): mốc 13.
5. Còn mở: mẫu báo cáo, bộ khởi đầu, dạy thử; nền mốc 10.

## Chờ duyệt
- Đề nghị sửa SPEC: §11.8 (`.162`, `.164`, `.165`: "+ Tạo" trong buổi bớt loại; "Xem" / "Dạy" mở đè; vòng đời buổi theo giờ), §11.5 (`.160`), §11.7 / §11.8 (`.168`: Link YouTube xem trong app; bỏ dòng gợi ý lesson; nút Xem; thanh Thư viện một hàng), định nghĩa và bố cục Set (`.169`: Set chỉ cùng chủ, cha dẫn đầu; ✕ trên cha giải tán; bìa phẳng), `.170` (ô Loại thay chip, tên và thứ tự menu Admin, bìa thẻ màu theo loại, khối cây Giáo trình 36px), `.171`–`.173` (chi tiết ở `LICH-SU.md`). Chưa làm ở hồ sơ: cột trái "lớp phụ trách", "buổi sắp tới", thống kê buổi (mới có trường, vai, số tài nguyên).
- Ảnh tương tác `.108`–`.113`; 7 điểm tự quyết ở SPEC 3.3.
- "Tự quyết", "Đề nghị sửa đặc tả" của các đợt `.1`–`.72`, `.140`: "Bản lưu mục cũ" trong `LICH-SU.md`.

## Thảo luận chưa chốt
- Audio từ chữ; Take note chèn ảnh; chế độ đọc; FreeQuiz kéo từ, đảo câu; gợi ý từng câu Task chung; Game (mốc 17); Worksheet repo riêng; hạn sao lưu, khôi phục `sys`.

## Bản phác (`https://claude.ai/artifact/…`)
- Mốc 13a: tệp HTML trong repo, chưa đăng Artifacts.
- Riêng tư: hộp chọn `1XbSrMKKNogPx1Yq6EJrRr`, Giáo trình `HCJcRciPxk5WE7stXeSEDr`, Kiểm duyệt `9chZvT34UF6X8SDURA4YM8`, Reading `CbdMm4EVyR7v2YPirRhMgc`.
- **Ai có link đều xem được** (hỏi trước khi đăng thêm): Thư viện `ANJQSi4yxivibeBtPxqDu3`, Lịch dạy `7SpQfVATPUcpd65QqZSpd1`.
- 14 màn mốc 12: `8sCAmDPrQAv9ag6sB5rnUK`.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`); checklist `Fj36KZwdsp5pqiPnWZwAwm` rev 2174. Đồng bộ gần nhất: lần 11 (17/11/2026), `docs/Y-KIEN-DUNG-THU.md`.

## Git
- Nhánh phiên `claude/admin-page-flow-ui-bdc905` đã gộp vào `main` cục bộ (`.165`); đã đẩy khi đóng phiên 04/12/2026 (nhánh `claude/review-content-plan-485777` gộp `main`).
