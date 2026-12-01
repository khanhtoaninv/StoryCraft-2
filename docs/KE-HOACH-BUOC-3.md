# Kế hoạch bước 3: thanh đầu, màn xem, tạo mới, thêm vào buổi

> **Đã duyệt**, cả 8 đề xuất ở mục 7 (01/12/2026, app `0.12.118`). Đã code `0.12.119`–`0.12.121`, đạt test mức 3; chờ xem tay, duyệt. Căn cứ: `SPEC.md` §11.8 (bản 3.18); `KE-HOACH-CHUAN-UX.md`.
> Đã đọc: `SPEC.md` §9.2, §11.3, §11.5, §11.6 (gồm Thư mục), §11.7 (cơ chế chung, Audio), §11.8, §16.1; bản phác `khung-chung.html` (đầu màn, rời màn, màn xem, hộp "+ Tạo", bộ chọn, "Dùng cho buổi").
> Mã đã xem: `AccountShell.tsx`, `accountRoutes.ts`, `KhoBai.tsx` (menu tạo, thẻ), `LibParts.tsx` (ngăn xem), `ResourceDetail.tsx`, `UseForSession.tsx`, `ResourcePicker.tsx`, `SessionPanel.tsx`, `SessionContent.tsx`, `libUpload.ts`, `TeachShell.tsx` (đầu tệp).

## 1. Ba lần code
Bước này lớn nên chia ba, mỗi lần dừng để xem.

| Lần | Phiên bản | Việc | Áp cho | Cỡ |
|---|---|---|---|---|
| 1 | `0.12.119` | Thanh đầu và đường dẫn: thư viện, thư mục, buổi học, xem, sửa | Mọi loại | V |
| 2 | `0.12.120` | Màn xem gộp hộp "Xem" và trang "Chi tiết"; "Dùng cho buổi" mới | Màn xem: Audio; "Dùng cho buổi": mọi loại | V |
| 3 | `0.12.121` | Hộp "+ Tạo"; bài mới chưa áp dụng; "+ Thêm tài nguyên" từ buổi | Hộp, bộ chọn: mọi loại; vòng đời bài mới: Audio | V |

## 2. Lần 1: thanh đầu và đường dẫn
- Một thành phần chung: **"← Thoát"** · đường dẫn (cấp cha xám bấm được, cấp cuối đậm; màn sửa là ô tên) · lệnh bên phải theo bảng §11.8.
- "Thoát" và Esc (sau khi đóng hết hộp, menu) lùi một bước; ở trang đầu Thư viện thì mờ, giữ chỗ.
- Audio đang sửa: chuyển thanh hiện có sang thanh mới, giữ một cửa rời màn; Hoàn tác, Làm lại thành nút chỉ icon.
- Loại chưa chuyển: có thanh mới (Thoát, đường dẫn), giữ nút "Lưu" và cách sửa cũ; PDF thay đường "Về mục" bằng thanh mới.
- Thư mục: đường dẫn mới vẫn nhận kéo thả (§11.6).
- Thanh trên của app (tên, số bản, tài khoản) giữ ở thư viện, buổi học.

**Tệp:** mới `ScreenHead.tsx`; `AccountShell.tsx`, `KhoBai.tsx`, `LibFolders.tsx`, `ResourceDetail.tsx`, `ResourceEdit.tsx`, `AudioEdit.tsx`, `PdfEdit.tsx`, `SessionPanel.tsx`, `ops.css`.

## 3. Lần 2: màn xem (Audio) và "Dùng cho buổi"
- Bấm thẻ Audio ở Thư viện là mở màn xem; bỏ hộp "Xem" và trang "Chi tiết" **với Audio**.
- Giữa: bản đang dùng, vẽ bằng khung dạy hiện có (khung 1920 × 1080 là bước 4). Thanh đầu: ⋯ · **Dùng cho buổi** · Sửa · Toàn màn hình.
- Phải: panel ba thẻ **Thông tin · Chia sẻ · Nơi dùng**; hẹp hơn 1280 thì thu sẵn, bấm ‹ để mở.
- Phân chỗ phần đang có:

| Đang có | Chuyển vào |
|---|---|
| Biểu mẫu mô tả, khối, chủ đề, thời lượng, tag; set (mục cha, con) | Thông tin |
| Khóa, chế độ hiển thị (Học vụ), Trình duyệt, Rút lại, lý do bị từ chối | Chia sẻ |
| Lesson, buổi, lớp đang dùng | Nơi dùng |
| Nhân bản, Chuyển vào thư mục, Xóa | ⋯ |

- Không có quyền đổi thì chỉ hiện trạng thái.
- Dải "Có thay đổi chưa áp dụng" giữ như bước 2.
- **"Dùng cho buổi":** hộp giữa màn chọn lớp rồi buổi; buổi đã có thì mờ, ghi "Đã có"; thêm xong ở lại màn.
- Ngăn xem ở **Kiểm duyệt** giữ nguyên (việc duyệt, không thuộc §11.8).

**Tệp:** mới `ResourceView.tsx`; `ResourceDetail.tsx`, `LibParts.tsx`, `LibCards.tsx`, `KhoBai.tsx`, `ResourceInfo.tsx` (gửi số phiên bản, vá chỗ còn thiếu từ bước 1), `UseForSession.tsx`.

## 4. Lần 3: tạo mới, thêm vào buổi
- **"+ Tạo"**: hộp ba nhóm (Soạn trong app · Từ tệp · Từ link, gói), mỗi loại một dòng giải thích; thay menu "+ Tạo mới". Quyền theo §11.6.
- **Audio:** chọn tệp, hiện "Đang tải lên…", hủy được; lỗi hoặc hủy thì không tạo bài; vào thẳng màn sửa, ô tên chọn sẵn.
- **Bài mới chưa áp dụng** (máy chủ, `sys/0021` thêm một cột): không hiện ở bộ chọn, không thêm vào buổi, không chia sẻ, không trình duyệt, chưa vào Kiểm duyệt. "Thoát" hoặc "Áp dụng" thì thành bài thường. Đóng ngang: màn xem có "Áp dụng" / "Bỏ" (bỏ là xóa hẳn, hỏi trước).
- **"+ Thêm tài nguyên"** ở Trang buổi mở bộ chọn chung: mục đã có ghi "Đã có", xem trước trong hộp, mục đã chọn ghim đáy, mất mạng thì báo và giữ lựa chọn.
- "+ Tạo mới" trong bộ chọn: bài vào Của tôi; Audio "Thoát" thì về buổi và được thêm vào buổi.
- Loại chưa chuyển: tạo xong chạy như cũ.

**Tệp:** `server/migrations/sys/0021_*.sql`, `v1/libItems.ts`, `libDraft.ts`, `libReview.ts`, `libShare.ts`, đường thêm mục vào buổi; mới `CreateDialog.tsx`; `KhoBai.tsx`, `libUpload.ts`, `ResourcePicker.tsx`, `ContentPicker.tsx`, `SessionContent.tsx`.

## 5. Kiểm
| Lần | Trình duyệt liên quan | Ghi chú |
|---|---|---|
| 1 | `m12-thu-vien`, `m12-audio`, `m12-pdf`, các tệp dùng đường dẫn, Trang buổi | Đổi thanh đầu chạm nhiều màn: nên chạy mức 3 |
| 2 | `m12-thu-vien`, `m12-thu-vien-the`, `m12-audio`, `m12-sua-cai-dat` | Viết lại ca dùng hộp "Xem", "Chi tiết" cho Audio |
| 3 | Thêm các tệp Trang buổi; test máy chủ cho bài mới chưa áp dụng | Hiện 13 tệp trình duyệt chạm các nút sẽ đổi |

Mỗi lần: đối chiếu ảnh chụp với bản phác ở 1024 và 1366. Chỉ chạy test khi bạn ra lệnh.

## 6. Rủi ro
- Đổi đầu màn làm nhiều test cũ phải viết lại.
- Một thời gian Audio có màn xem mới, loại khác còn hộp "Xem" và "Chi tiết".
- Cột mới ở dữ liệu: sao lưu trước khi lên dữ liệu thật (cùng `sys/0020`).

## 7. Quyết định (đặc tả hoặc bản phác chưa nói, hoặc lệch nhau; đã duyệt theo cột "Đề xuất")
| # | Câu hỏi | Đề xuất |
|---|---|---|
| 1 | Trang buổi đang là **hộp giữa màn** (§9.2 điểm 15), bản phác vẽ là **một màn** có đường dẫn | Giữ hộp, đặt thanh đầu trong hộp (← Thoát · Lớp 3A › buổi · + Thêm tài nguyên). Đổi thành màn riêng để sau |
| 2 | Màn xem, sửa: còn thanh bên trái không (bản phác không có) | Ẩn thanh bên, khung rộng hơn |
| 3 | Trang gốc "Thư viện" | Không làm trang mới: cấp "Thư viện" dẫn về trang Thư viện có các tab |
| 4 | Thanh đầu khi Dạy, Toàn màn hình, Xem thử | Làm ở bước 4 cùng khung 1920 × 1080, tránh sửa màn chiếu hai lần |
| 5 | Bản phác cho panel "Thông tin" chỉ đọc; không còn chỗ sửa mô tả, tag | Người quản mục sửa ngay ở thẻ "Thông tin", trừ **tên** (chỉ đổi ở màn sửa, để không đè bản đang sửa) |
| 6 | Nút trên thẻ Thư viện của Audio | Bỏ "Xem" (bấm thẻ), giữ "Dùng cho buổi", khóa, ⋯ |
| 7 | "Thư mục mới", "Nhập từ JSON", ô "Đưa vào Hệ thống" không có trong bản phác | Giữ: "Thư mục mới" thành nút cạnh "+ Tạo"; hai thứ còn lại ở chân hộp "+ Tạo" |
| 8 | Chia ba lần code | Chia ba |
