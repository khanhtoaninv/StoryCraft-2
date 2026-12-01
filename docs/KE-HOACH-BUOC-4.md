# Kế hoạch bước 4: khung hiển thị 1920 × 1080 cho dạy, Xem thử, Toàn màn hình

> **Đã chốt** (lập 01/12/2026, app `0.12.121`; người dùng giao tự quyết 5 điểm ở mục 6; đã code `0.12.122`, `0.12.123`, chưa chạy test). Căn cứ: `SPEC.md` §11.8 (bản 3.18); `KE-HOACH-CHUAN-UX.md`; `BAN-GIAO-CHUAN-UX.md`.
> Đã đọc: `SPEC.md` §11.7 (cơ chế chung, Audio: tạo và sửa, khi dạy, theo §11.8), §11.8; bản phác `khung-chung.html` (`facts`, `layout`, `menu`, `bar`, `quizBox`, `audioPlay`, `fitFrames`, `frameClick`, `head`, `exit`, `render`).
> Mã đã xem: `audioFrame.ts`, `frame/types.ts`, `FrameMenu.tsx`, `Player.tsx` (một phần), `Teach.tsx`, `InteractivePlay.tsx`, `ResourceView.tsx`, `AudioPreview.tsx`, `ScreenHead.tsx`, `TeachShell.tsx` (một phần). Chưa đọc kỹ: `QuizView.tsx`, `AudioPicture.tsx`.
> Chưa làm việc bước 3 còn chờ xem tay, duyệt; bước 4 không phụ thuộc kết quả đó trừ khi bạn yêu cầu sửa màn xem.

## 1. Phạm vi
- Chỉ **Audio** đổi khung. Video, Reading, Ảnh, Map tour dùng chung `FrameMenu` và số đo nhưng giữ như cũ.
- Không đổi dữ liệu, không đổi máy chủ.
- Không làm: sửa tại chỗ, chọn, quick menu, panel màn sửa, quiz 2–4 đáp án (bước 5).

## 2. Khác nhau hiện nay
| Việc | Hiện nay | Đích (§11.8, bản phác) |
|---|---|---|
| Khung nội dung | Ảnh, script nằm trần trên nền, script rộng 1840 | Khung dài 1840, nội dung trong cột 908 (lề trong 24) |
| Chung màn | Trái trần, phải quiz | Hai khung 908 cùng kiểu, cách 24 |
| Ảnh | "Normal" cao 280, hoặc "Fit ngang" | Rộng 860, khung 4:3; có chữ thì cao tối đa 400; chỉ ảnh thì giữa khung |
| Chỉ có tệp | Biểu tượng loa trần | Biểu tượng loa giữa khung dài |
| Câu hỏi | "Tất cả" mặc định, đứng trước | "Từng câu" mặc định, đứng trước |
| Icon bố cục | Hai icon không cùng cỡ | Một trang, hai trang, cao bằng nhau |
| Xem thử | Phủ màn, thanh dưới "Xem trước", "Thoát (Esc)" | Thanh đầu, nhãn "Đang xem thử", khung giữa |
| Toàn màn hình (màn xem) | Mở màn dạy (`#/au/…`), có ghi sự kiện học tập | Thanh đầu, nhãn "Toàn màn hình", toàn màn hình trình duyệt; "Thoát" về màn xem |
| Dạy trong buổi | Thanh dưới của trình dạy chồng trên "Thanh buổi" | Thanh đầu: đường dẫn, "Đang dạy", "Toàn màn hình" |

Đã khớp, giữ nguyên: header, đường kẻ, vùng thân (40, 142, 1840 × 818), hàng chân từ 984, thanh phát, tốc độ, chuyển trang, cỡ chữ, màn hẹp về "Lần lượt".

## 3. Hai lần code

### Lần 1 (`0.12.122`): khung
- `audioFrame.ts`: bố cục mới theo `layout` của bản phác; nền khung (viền, bo góc, bóng) lấy từ token theme, cùng kiểu khung quiz.
- Trạng thái mở khung: "Từng câu"; thứ tự nút "Từng câu", "Tất cả"; icon một trang, hai trang (tên mới trong bộ icon bài giảng, không đổi icon loại khác).
- Ảnh theo quy tắc khung (quyết định 1); khung xem trước ảnh ở màn sửa cũ đổi theo.
- Kiểm: `audioFrame.test.ts`.

**Tệp:** `audioFrame.ts`, `types.ts` (khai báo nền khung), `FrameMenu.tsx` hoặc lớp vẽ nền mới, `icons.tsx`, `lecture.css`, `AudioPicture.tsx`.

### Lần 2 (`0.12.123`): ba màn quanh khung
- Một thành phần chung "màn trình chiếu": `ScreenHead` (← Thoát, đường dẫn, nhãn, lệnh) và khung giữa, không có thanh dưới. Dùng được cho loại khác sau này.
- **Xem thử:** mở bằng thành phần này, không tự bật toàn màn hình, mặc định khi dạy, bản đang sửa, bỏ câu chưa đủ. "Thoát" / Esc về màn sửa. (Mở theo thẻ panel đang chọn: bước 5.)
- **Toàn màn hình:** từ màn xem, mở tại chỗ (không đổi địa chỉ), bật toàn màn hình trình duyệt; rời toàn màn hình thì về màn xem; trình duyệt từ chối thì vẫn xem trong cửa sổ.
- **Dạy** (buổi học, mục Audio): thanh đầu "Lớp › Buổi › tên", "Đang dạy", "Toàn màn hình"; "Thoát" về buổi, buổi vẫn đang dạy. "Thanh buổi", mã QR, "Kết thúc" giữ nguyên.

**Tệp:** mới `ShowScreen.tsx`; `Player.tsx`, `Teach.tsx`, `ResourceView.tsx`, `AudioPreview.tsx`, `AudioEdit.tsx`, `TeachShell.tsx`, `AudioPlay.tsx`, `ops.css`, `player.css`.

## 4. Giới hạn
- Khi trình duyệt đang toàn màn hình, phím Esc do trình duyệt giữ: một lần Esc rời toàn màn hình luôn, kể cả khi đang phóng to ảnh. Muốn đóng ảnh thì bấm ✕.

## 5. Kiểm
| Lần | Đơn vị | Trình duyệt liên quan |
|---|---|---|
| 1 | `audioFrame.test.ts` | `m12-audio`, `script-khi-day`; thêm ca đo vị trí khung ở ba cỡ; `m12-video-khung`, `m12-reading`, `m12-anh`, `m12-map-tour` (chắc loại khác không đổi) |
| 2 | không | `m12-audio`, `m12-thu-vien`, `m8-su-kien`, ca Trang buổi / dạy |

Phải xem tay trên máy chiếu: tỷ lệ chữ, khung, toàn màn hình, sáng và tối của giao diện app.

## 6. Quyết định (01/12/2026, tự quyết theo đề xuất)
| # | Câu hỏi | Chốt |
|---|---|---|
| 1 | Quy tắc ảnh mới (860, khung 4:3, cắt theo tâm) áp ngay ở bước 4? Ảnh đang chọn "Normal", nhất là ảnh dọc hoặc rất ngang, sẽ bị cắt trên khung (tệp gốc giữ nguyên) | Áp ngay; màn sửa cũ bỏ lựa chọn "Normal / Fit ngang", giữ kéo tâm và phóng. Nhờ vậy khung dạy đúng chuẩn trước cổng duyệt mẫu |
| 2 | "Toàn màn hình" ở màn xem còn ghi sự kiện học tập không? | Không: đây là xem, không phải dạy; chỉ "Dạy" từ buổi học mới ghi |
| 3 | Mục "Dạy" trong menu ⋯ của thẻ Audio ở Thư viện (§11.8: "Dạy" chỉ khi mở từ buổi) | Với Audio đổi thành "Toàn màn hình", chạy như nút ở màn xem |
| 4 | Thanh dưới trong buổi dạy | Bỏ thanh dưới của trình dạy với Audio (chưa có công cụ nào đăng ký); giữ "Thanh buổi". Thanh đầu chỉ thêm khi mục đang mở là Audio, loại khác làm đúng lượt |
| 5 | Đường `#/au/…` cũ (Giáo trình, bộ chọn, Kiểm duyệt đang mở) | Giữ đường, đổi sang cùng màn "Toàn màn hình"; "Thoát" lùi về nơi đã mở |
