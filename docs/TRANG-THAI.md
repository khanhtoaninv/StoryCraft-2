# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB (nên ~3 KB).
> Lịch sử: `docs/nhat-ky/LICH-SU.md` (tra `grep -n "^## "`). Đặc tả: `docs/SPEC.md` **bản 3.20**. Mốc: `KE-HOACH-DUNG.md`. Kiến trúc: `KIEN-TRUC.md` 12.8–9. Vận hành: `MO-HINH-VAN-HANH.md` (rev 25; `SPEC.md` thắng).

## Bàn giao
- **Phiên bản app:** `0.13.15` (mốc 13a; `0.13.15` = Thùng rác, màn Admin Giáo viên / Học sinh / Lớp; `0.13.14` = Admin làm tất (quyền); `0.13.13` = Thoát về Thư viện, tạo tài khoản kèm username; `0.13.12` = bố cục lớp phủ Dạy thử; `0.13.1` = cả năm đợt). Mức 3 `0.13.1` đạt (`LICH-SU.md` "Đợt 0.13.1"). Gộp từ main: `dev:lan` (HTTPS cho máy cùng mạng, VAN-HANH mục 1) và cấu hình triển khai Cloudflare môi trường Thử (VAN-HANH mục 6) đã có trong main.
- Course: `formatVersion` 14.
- **Mốc:** 0–10 xong. Mốc 11: duyệt phần nền. **Mốc 12: đã chốt (03/12/2026, `0.12.175`)**, kèm nợ xem tay (`LICH-SU.md` "Chốt mốc 12"). **Mốc 13a (màn đang dạy): đã code `0.13.1`** theo bản phác đã duyệt (`docs/ban-phac/mo-13a/man-dang-day.html`): mã ở `src/teach/`, đối chiếu và chỗ lệch ở `LICH-SU.md` "Đợt 0.13.1". **Kế: xem tay (âm thanh, hoạt ảnh quay, Alt+kéo nhân đôi, kéo góc, bảng nhỏ, thư viện + Thêm, điểm danh thật), rồi duyệt 13a.**

## Việc dở dang (bước kế tiếp)
0. **`0.13.15` đã code (đợt A, B1–B4); mức 3 đạt (05/12/2026; e2e chạy 4 phần, mỗi phần máy chủ và DB mới)** (`LICH-SU.md` "Đợt 0.13.13" đến "0.13.15"). Lỗi sẵn: `countries.test.ts` (thiếu `world-atlas`). Chờ duyệt: bản phác `docs/ban-phac/admin-tai-khoan/giao-vien-hoc-sinh.html`; các "Đề nghị sửa đặc tả" của 3 đợt. Kế: xem tay giao diện Admin. Chạy e2e đầy đủ phải chia phần (một máy chủ chạy liền hơn ~350 ca thì quá hạn 30 giây hàng loạt).
0b. `0.13.8` mức 2 đạt; nên mức 3 trước khi đẩy (cổng mật khẩu tạm ở `handleV1`). `countries.test` thiếu `world-atlas` (môi trường).
1. **Xem tay 13a** theo danh sách ở mục Bàn giao; hạn chế đã biết ở `LICH-SU.md` "Đợt 0.13.1".
2. **Xem tay `.165`** (chưa xem bằng mắt): lớp xem đè (bài App, PDF, Video, Audio), phím Esc thật khi toàn màn hình, hộp Chọn từ giáo trình, "+ Tạo" → Bài HTML trong buổi, đường "Thoát" từ Hôm nay / lịch.
3. **Còn hạn chế:** từ trang một mục vào "Sửa" rồi thoát ra Thư viện thì mất chữ tìm.
- `.156`–`.164` (`LICH-SU.md`): chờ xem tay; trang Unit / tổng quan Giáo trình chưa chuẩn hóa; `WeekGrid` còn nút chữ.
- **Chuẩn UX** (làm bước mới mới đọc `BAN-GIAO-CHUAN-UX.md`): `SPEC.md` §11.8, `KE-HOACH-CHUAN-UX.md`. Bước 1, 2 đã duyệt; bước 3, 4, 6, 7 (`.119`–`.137`) chờ xem tay. Bước 9–11 (`.138`–`.142`): chưa mức 3 / chưa chạy test, chưa chụp `pdf.html`, chưa xem tay; PDF ⋯ chưa có Chia sẻ, Xóa. Kế: bước 8 Map tour (vẽ bản phác trước).
- `sys/0020`, `0021`: sao lưu trước khi lên dữ liệu thật.
- Xem tay cũ (Map tour, Ảnh tương tác, PDF, HTML, Thư mục, Reading, `KIEM-TAY-MOC-12.md`): `LICH-SU.md` "Bản lưu mục cũ".
- **E2e phải chạy cổng riêng** (`playwright.tam.config.ts`, 4173 / 8887, xem `docs/CHUP-CHAM-LAI-UI.md`): cấu hình gốc dùng lại máy chủ 8787 của người dùng và ghi dữ liệu thử vào đó (phiên 03/12/2026 đã lỡ chạy hai lượt như vậy).
- Không commit `*.tam.config.ts`, `.claude/launch.json`.

## Việc khác còn lại
1. Portfolio trong hồ sơ học sinh (3.2).
2. Dữ liệu thật: `npm run van-hanh -- sao-luu` rồi `chuyen-32`; cần Cloudflare (Q8).
3. E2e đầy đủ 2 luồng: ~28 ca đỏ lượt đầu, chạy riêng thì đạt; `sync.test.ts` #4 chập chờn.
4. Bảng mốc 11 ở kho trường: bỏ sau khi chuyển máy chủ thật. Làm nóng đệm (`Teach.tsx`): mốc 13.
5. Còn mở: mẫu báo cáo, bộ khởi đầu, dạy thử; nền mốc 10.

## Chờ duyệt
- Ảnh tương tác `.108`–`.113`; 7 điểm tự quyết ở SPEC 3.3.
- Đề nghị sửa SPEC (mới nhất: "Thảo luận: Xong / Chưa xong" ở `LICH-SU.md`): §11.8 (`.162`, `.164`, `.165`: "+ Tạo" trong buổi bớt loại; "Xem" / "Dạy" mở đè; vòng đời buổi theo giờ), §11.5 (`.160`), §11.7 / §11.8 (`.168`: Link YouTube xem trong app; bỏ dòng gợi ý lesson; nút Xem; thanh Thư viện một hàng), định nghĩa và bố cục Set (`.169`: Set chỉ cùng chủ, cha dẫn đầu; ✕ trên cha giải tán; bìa phẳng), `.170` (ô Loại thay chip, tên và thứ tự menu Admin, bìa thẻ màu theo loại, khối cây Giáo trình 36px), `.171`–`.173` (chi tiết ở `LICH-SU.md`). Chưa làm ở hồ sơ: cột trái "lớp phụ trách", "buổi sắp tới", thống kê buổi (mới có trường, vai, số tài nguyên).
- "Tự quyết", "Đề nghị sửa đặc tả" của các đợt `.1`–`.72`, `.140`: "Bản lưu mục cũ" trong `LICH-SU.md`.

## Thảo luận chưa chốt
- Audio từ chữ; Take note chèn ảnh; chế độ đọc; FreeQuiz kéo từ, đảo câu; Game (mốc 17); Worksheet repo riêng; hạn sao lưu, khôi phục `sys`.

## Bản phác (`https://claude.ai/artifact/…`)
- Mốc 13a: tệp HTML trong repo, chưa đăng Artifacts.
- Riêng tư: hộp chọn `1XbSrMKKNogPx1Yq6EJrRr`, Giáo trình `HCJcRciPxk5WE7stXeSEDr`, Kiểm duyệt `9chZvT34UF6X8SDURA4YM8`, Reading `CbdMm4EVyR7v2YPirRhMgc`.
- **Ai có link đều xem được** (hỏi trước khi đăng thêm): Thư viện `ANJQSi4yxivibeBtPxqDu3`, Lịch dạy `7SpQfVATPUcpd65QqZSpd1`.
- 14 màn mốc 12: `8sCAmDPrQAv9ag6sB5rnUK`.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`); checklist `Fj36KZwdsp5pqiPnWZwAwm` rev 2174. Đồng bộ gần nhất: lần 11 (17/11/2026), `docs/Y-KIEN-DUNG-THU.md`.

## Git
- `main` cục bộ ở `0.13.8` (chưa đẩy); nhánh phiên có bản phác và mã `0.13.9`.
