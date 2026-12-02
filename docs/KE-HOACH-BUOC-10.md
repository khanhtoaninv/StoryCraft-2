# Bước 10: chuẩn hóa UI/UX PDF tương tác (đề xuất, chờ duyệt)

Lập 02/12/2026 từ app `0.12.138`. **Chưa code.** Cơ sở: rà soát mã và chụp màn thật ở 1024, 1366, 1920 (màn thông tin, đặt ô, dạy). Đã đọc: SPEC §11.7 "PDF", §11.8 (khai báo theo loại, quy tắc màn sửa), §8.8; `KE-HOACH-PDF-TUONG-TAC.md`, `DANH-GIA-UX-9-LOAI.md`, `CHUAN-UX-TAI-NGUYEN.md`; mã `PdfEdit`, `PdfPanel`, `PdfPlay`, nhánh PDF của `ResourceEdit`.

## 1. Hiện trạng đo được
| Chỗ | Thấy gì |
|---|---|
| Luồng vào | Danh sách → màn thông tin (thẻ Thông tin + thẻ "Phiếu tương tác") → "Sửa file" → màn đặt ô. Ở 1366 các nút "Sửa file", "Xem trước", "Đổi tệp…" nằm dưới màn hình |
| Thanh công cụ (đặt ô) | 1366: "Xóa ô trống" đè lên nút Tìm chỗ trống và Dán đáp án. 1024: xuống hai hàng (85 px), "Xóa ô trống" đè "Tô màu" |
| Panel | Tab "Vùng chọn" đứng trước "Đáp án" nhưng mở mặc định "Đáp án"; khối "Thử nhanh" còn; ba nút lệnh + khóa/ẩn xếp trên danh sách |
| Thanh đầu | Có Hoàn tác, Làm lại, Dạy; không có chỗ báo "Đã tự lưu"; không có Xem thử đúng nghĩa (Dạy mở màn trình chiếu) |
| Màn dạy | Thanh dưới xuống hai hàng ở 1024, 1366; trang đứng yên giữa nền tối |
| Lưu | Đã có tự lưu 0,8 giây, giữ bản trên máy khi mất mạng, kiểm `editRev`, hỏi khi bản đã đổi nơi khác. Ghi thẳng bản đang dùng |

## 2. Phạm vi đã chốt (02/12/2026): chỉ đổi luồng vào, thanh đầu và lưu
Người dùng chốt: bỏ bản phác "Chuẩn UX: PDF tương tác" và các thay đổi thanh công cụ, panel, thanh dạy. **Mọi thứ khác giữ nguyên như app hiện tại.** Chỉ làm một lần "code":
- **Luồng vào:** bỏ màn thông tin trung gian của PDF; danh sách/Thư viện mở thẳng màn đặt ô. Tên sửa ngay ở thanh đầu; mô tả, tag, "Đổi tệp…" ở menu "⋯" của thanh đầu ("Đổi tệp" hỏi trước vì bỏ phần tương tác).
- **Thanh đầu theo chuẩn:** `Thoát | Thư viện › Của tôi › tên`; bên phải: trạng thái lưu ("Đã tự lưu", "Đang lưu…", "Mất mạng · đã giữ trên máy", "Bản đã đổi nơi khác"), Hoàn tác, Làm lại, **Xem thử** (thay nút "Dạy"), số phiên bản.
- **Lưu:** giữ nguyên cơ chế đã vá (tự lưu 0,8 giây, giữ bản trên máy, `editRev`); chỉ đổi cách hiển thị trạng thái.
- **Không đổi:** thanh công cụ, panel, tab, màn dạy `PdfPlay`, thanh dưới, ✕ xóa nhanh, OCR, xuất PDF.

## 3. Còn cần bạn chốt
1. Menu "⋯" đặt mô tả, tag, "Đổi tệp…" như trên có được không?
2. "Xem thử" mở màn dạy hiện có từ trang đang soạn, thoát về đúng chỗ: được không?

## 4. Rủi ro và kiểm
- Khó nhất: tách thanh đầu của `PdfEdit.tsx` (2282 dòng) mà không đụng phần còn lại.
- Kiểm tay thanh đầu ở 1024, 1366, 1920; Tab đi hết; mất mạng và hai thẻ.
- Test: `m12-pdf.spec.ts` viết lại theo luồng mới (không còn `edit-pdf-open`).
- Nghiệm thu theo "Một loại coi là đã chuyển khi" (§11.8).
