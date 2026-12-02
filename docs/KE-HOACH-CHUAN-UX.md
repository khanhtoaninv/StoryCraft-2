# Kế hoạch tổng thể: đồng bộ UI/UX mọi tài nguyên (SPEC §11.8)

> **Đã duyệt cả 6 câu ở mục 6** (01/12/2026, app `0.12.116`). Đã code bước 1–3 (`0.12.121`); trạng thái và bàn giao: `BAN-GIAO-CHUAN-UX.md`. Chuẩn: `SPEC.md` §11.8 (bản 3.18), bản phác `docs/ban-phac/chuan-ux/khung-chung.html`. Đặc tả thắng khi lệch.
> Đã đọc: §11.6, §11.7 (cơ chế chung), §11.8; `DANH-GIA-UX-9-LOAI.md`; mã: `ResourceEdit.tsx`, `editHistory.ts`, `leaveGuard.ts`, `libItems.ts` (`libItemPatch`), `audio.ts`. Chưa đọc kỹ mã màn xem, khung dạy từng loại: cỡ việc dưới đây là ước lượng.

## 1. Đích
- Người mới được hướng dẫn một lần là làm được với mọi loại tài nguyên.
- Mọi loại đạt "Một loại coi là đã chuyển khi" (§11.8).

## 2. Khoảng cách hiện nay
| Việc | Hiện nay | §11.8 |
|---|---|---|
| Lưu | Nút "Lưu" (PDF tự lưu sau 0,8 giây), ghi thẳng bản đang dùng | Tự lưu vào bản đang sửa, "Thoát" áp dụng |
| Hai nơi cùng sửa | Máy chủ không kiểm phiên bản | Kiểm phiên bản, không đè |
| Mục đang chia sẻ | Phải khóa lại mới sửa | Sửa được, giữ trạng thái chia sẻ |
| Xem | Hộp "Xem" và trang "Chi tiết" | Một màn xem |
| Màn sửa | Biểu mẫu; mỗi loại một kiểu | Khung như Xem thử và panel, liên kết hai chiều |
| Mã màn sửa | Chung một `ResourceEdit.tsx`, riêng từng loại | Phần nền chung, mỗi loại khai báo khối |

## 3. Lộ trình: 13 bước
Làm lần lượt. Mỗi bước bắt đầu bằng lệnh "code", xong thì dừng để kiểm (riêng Reading 2–3 lần). Cỡ: N nhỏ, V vừa, L lớn. Sáu quyết định chốt trước khi code đã xong (mục 6).

### Phần 1: làm mẫu bằng Audio
| Bước | Việc | Cỡ | Xong khi |
|---|---|---|---|
| 1 | Cách lưu mới ở máy chủ: bản đang sửa / bản đang dùng, "Áp dụng" / "Bỏ", kiểm phiên bản, quyền sửa mới, giữ tệp cũ 24 giờ, thêm cột D1; vá PDF; kiểm phiên bản cho loại khác. Bật theo từng loại | V | Loại chưa chuyển chạy như cũ; PDF không mất, không bị đè |
| 2 | Audio lưu kiểu mới (giao diện cũ): tự lưu, trạng thái, một cửa rời màn, xung đột, hai thẻ, hoàn tác | V | Hết nút "Lưu"; "Thoát" áp dụng |
| 3 | Thanh đầu, đường dẫn (mọi màn); màn xem chung, hộp "+ Tạo", "Thêm tài nguyên", "Dùng cho buổi" (Audio) | V | Mở, tạo, thêm vào buổi đúng §11.8 |
| 4 | Khung hiển thị 1920 × 1080 cho dạy và Xem thử (khung dài, một màn, hai màn, icon bố cục, "Từng câu") | V | Đúng khung trên máy chiếu |
| 5 | Màn sửa Audio mới: khung giữa, panel thu gọn, chọn hai chiều, quick menu, icon; khối tệp, ảnh trong khung, chữ theo dòng, câu hỏi (2–4 đáp án) | L | Sửa ngay trên khung như bản phác |

Phần nền dùng chung được dựng ở bước 1, 2, 3, 5 và thử ngay trên Audio. Bước 1, 2 chi tiết ở `KE-HOACH-BUOC-1-2.md`; bước 3 ở `KE-HOACH-BUOC-3.md`.

**Cổng duyệt mẫu** (sau bước 5): đối chiếu bản phác, test mức 3, bạn xem tay, 2–3 giáo viên thử. Sửa chuẩn (nếu cần) ở đây rồi mới làm đại trà.

### Phần 2: áp mẫu cho loại còn lại (xếp theo mức dùng lại khối)
Mỗi loại: bản phác màn sửa → duyệt → kế hoạch → "code" → đối chiếu → test → xem tay.

| Bước | Loại | Khối dùng lại | Khối làm mới | Riêng cần chốt | Cỡ |
|---|---|---|---|---|---|
| 6 | Video | tệp, dòng chữ, câu hỏi | mục đặt trên nội dung (mốc) | phụ đề CC, liên kết mốc, câu, chữ | L |
| 7 | Hình ảnh | tệp, mục trên nội dung, câu hỏi | chữ dài | thu phóng riêng; chưa vẽ | V |
| 8 | Map tour | như Hình ảnh | không | công cụ bản đồ đặt đâu | V |
| 9 | Reading | chữ dài, ảnh, dòng chữ, câu hỏi | danh sách mục | bốn bước soạn, in, chấm bài | L (2–3 lần code) |
| 10 | PDF | mục trên nội dung, danh sách | header phụ | công cụ vẽ; xóa nhanh lệch §8.8 | L |
| 11 | Link, HTML, Storyline | tệp | không có vùng sửa | chỉ tên, thông tin, "Đổi tệp" | N |
| 12 | Bài soạn | thanh đầu, màn xem, tên gọi | không | cách lưu và "Áp dụng" của trình soạn | V |

> **Ghi chú thứ tự (02/12/2026):** bước 9 (Reading, `.138`) và bước 10 (PDF, `.139`, phạm vi hẹp) đã code trước bước 8 (Map tour); bước 8 vẫn mở, cần vẽ bản phác trước.

### Phần 3: kết thúc
**Bước 13, nghiệm thu chung:**
- Dò chéo mọi loại theo một danh sách thao tác (tạo, xem, sửa, chọn, xóa, thoát, mất mạng, hai thẻ).
- Chấm lại theo cách của `DANH-GIA-UX-9-LOAI.md` (hiện TB 7,9; PDF 6,3).
- Giáo viên thật: tỷ lệ tự làm được, SUS (chưa đo lần nào).
- Gỡ mã cũ (hộp "Xem", "Chi tiết", nút "Lưu", khóa để sửa); cập nhật đặc tả, `KIEM-TAY-MOC-12.md`.

## 4. Việc kèm mỗi bước code
- Tăng phiên bản, đối chiếu bản phác, viết test (chỉ chạy khi bạn ra lệnh).
- Test trình duyệt cũ của màn bị thay phải viết lại.
- Dữ liệu cũ mở được, không mất nội dung.

## 5. Rủi ro
| Rủi ro | Cách giảm |
|---|---|
| Đổi cách lưu làm mất, đè nội dung | Bước 1 làm riêng, bật theo loại, sao lưu trước khi chuyển dữ liệu thật |
| Một thời gian hai cách thao tác cùng tồn tại | Làm liền mạch; không phát cho giáo viên giữa chừng khi chưa qua cổng duyệt |
| Khung mới đổi cả màn dạy | Tách riêng bước 4, xem trên máy chiếu |
| Sửa tại chỗ trên khung dạy chạm nền bài giảng | Thêm chế độ sửa vào nền, test hồi quy bài app |
| Xem tay các bản `0.12.x` còn nợ sẽ bị thay | Chỉ kiểm phần còn giữ (dạy, chấm, dịch vụ ngoài) |
| PDF đang có lỗi mất dữ liệu khi sửa (mất mạng, hai nơi) mà xếp thứ 5 | Vá ở bước 1 (mục 6) |

## 6. Quyết định (đã duyệt theo cột "Đề xuất")
| # | Câu hỏi | Đề xuất |
|---|---|---|
| 1 | Màn xem rộng 1024 làm khung nhỏ | Màn xem hẹp hơn 1280 thì panel thu sẵn, bấm ‹ để mở; màn sửa mở sẵn. Thêm: khung đặt sát trên ở màn xem và màn sửa |
| 2 | Thanh đầu áp cho mọi màn ngay ở bước 3, kể cả loại chưa chuyển? (đặc tả ghi loại chưa chuyển giữ cũ) | Áp ngay thanh đầu; màn xem, sửa đổi theo loại |
| 3 | Thứ tự đại trà | Như bảng phần 2 (bước 6–12) |
| 4 | Lỗi mất dữ liệu của PDF | Vá ở bước 1 (kiểm phiên bản, tự lưu lại), giao diện để đúng lượt |
| 5 | Xếp vào mốc nào | Giữ trong mốc 12 theo đặc tả; duyệt phần mốc 12 cũ sau, tránh kiểm hai lần. Nếu muốn khóa mốc 12 trước thì tách thành mốc riêng |
| 6 | Cảm ứng, chế độ tối (chưa vẽ) | Tối: làm theo Soft Mono ngay trong từng bước; cảm ứng: làm riêng ở bước 13 |
