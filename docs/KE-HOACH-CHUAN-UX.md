# Kế hoạch tổng thể: đồng bộ UI/UX mọi tài nguyên (SPEC §11.8)

> **Đã duyệt cả 6 câu ở mục 6** (01/12/2026, app `0.12.116`). Chưa code. Chuẩn: `SPEC.md` §11.8 (bản 3.18), bản phác `docs/ban-phac/chuan-ux/khung-chung.html`. Đặc tả thắng khi lệch.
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

## 3. Lộ trình
Cỡ: N nhỏ, V vừa, L lớn. Mỗi đợt là một lệnh "code".

### Giai đoạn 0: chốt trước khi code (chỉ thảo luận)
Xong (mục 6).

### Giai đoạn 1: phần nền
| Đợt | Việc | Cỡ | Xong khi |
|---|---|---|---|
| N1 | Máy chủ: bản đang sửa / bản đang dùng, "Áp dụng" / "Bỏ", kiểm phiên bản, quyền sửa mới, giữ tệp cũ 24 giờ; chuyển dữ liệu D1. Bật theo từng loại | L | Loại chưa chuyển chạy như cũ; test máy chủ đạt |
| N2 | Thanh đầu, đường dẫn, màn xem chung, hộp "+ Tạo", "Thêm tài nguyên", "Dùng cho buổi" | L | Mở, tạo, thêm vào buổi đúng §11.8 |
| N3 | Nền màn sửa: tự lưu, trạng thái, một cửa rời màn, xung đột, hai thẻ, hoàn tác; khung giữa, panel thu gọn, chọn hai chiều, quick menu, bộ icon | L | Chạy được trên Audio |

N1 đến N3 làm cùng Audio để thử ngay, không làm nền "mù": N1 ở A1a, nửa lưu của N3 (tự lưu, trạng thái, cửa rời màn, xung đột, hai thẻ, hoàn tác) ở A1b, N2 ở A2, nửa giao diện của N3 ở A4. A1 chi tiết ở `KE-HOACH-A1.md`.

### Giai đoạn 2: Audio (loại mẫu)
| Đợt | Việc | Cỡ |
|---|---|---|
| A1a | N1 ở máy chủ; vá PDF; kiểm phiên bản cho các loại khác | V |
| A1b | Nửa lưu của N3; Audio lưu kiểu mới (còn giao diện cũ) | V |
| A2 | N2 cho Audio: màn xem, tạo mới, thêm vào buổi | V |
| A3 | Khung hiển thị 1920 × 1080 cho dạy và Xem thử (khung dài, một màn, hai màn, icon bố cục, "Từng câu") | V |
| A4 | Nửa giao diện của N3 và màn sửa: khối tệp, ảnh trong khung, chữ theo dòng, câu hỏi (2–4 đáp án) | L |

**Cổng duyệt mẫu:** đối chiếu bản phác, test mức 3, bạn xem tay, 2–3 giáo viên thử. Sửa chuẩn (nếu cần) ở đây rồi mới làm đại trà.

### Giai đoạn 3: đại trà (xếp theo mức dùng lại khối)
Mỗi loại: bản phác màn sửa → duyệt → kế hoạch → "code" → đối chiếu → test → xem tay.

| Thứ tự | Loại | Khối dùng lại | Khối làm mới | Riêng cần chốt | Cỡ |
|---|---|---|---|---|---|
| 1 | Video | tệp, dòng chữ, câu hỏi | mục đặt trên nội dung (mốc) | phụ đề CC, liên kết mốc, câu, chữ | L |
| 2 | Hình ảnh | tệp, mục trên nội dung, câu hỏi | chữ dài | thu phóng riêng; chưa vẽ | V |
| 3 | Map tour | như Hình ảnh | không | công cụ bản đồ đặt đâu | V |
| 4 | Reading | chữ dài, ảnh, dòng chữ, câu hỏi | danh sách mục | bốn bước soạn, in, chấm bài | L (2–3 đợt) |
| 5 | PDF | mục trên nội dung, danh sách | header phụ | công cụ vẽ; xóa nhanh lệch §8.8 | L |
| 6 | Link, HTML, Storyline | tệp | không có vùng sửa | chỉ tên, thông tin, "Đổi tệp" | N (1 đợt) |
| 7 | Bài soạn | thanh đầu, màn xem, tên gọi | không | cách lưu và "Áp dụng" của trình soạn | V |

Tổng ước lượng: khoảng 13–15 đợt code.

### Giai đoạn 4: nghiệm thu chung
- Dò chéo mọi loại theo một danh sách thao tác (tạo, xem, sửa, chọn, xóa, thoát, mất mạng, hai thẻ).
- Chấm lại theo cách của `DANH-GIA-UX-9-LOAI.md` (hiện TB 7,9; PDF 6,3).
- Giáo viên thật: tỷ lệ tự làm được, SUS (chưa đo lần nào).
- Gỡ mã cũ (hộp "Xem", "Chi tiết", nút "Lưu", khóa để sửa); cập nhật đặc tả, `KIEM-TAY-MOC-12.md`.

## 4. Việc kèm mỗi đợt code
- Tăng phiên bản, đối chiếu bản phác, viết test (chỉ chạy khi bạn ra lệnh).
- Test trình duyệt cũ của màn bị thay phải viết lại.
- Dữ liệu cũ mở được, không mất nội dung.

## 5. Rủi ro
| Rủi ro | Cách giảm |
|---|---|
| Đổi cách lưu làm mất, đè nội dung | N1 riêng một đợt, bật theo loại, sao lưu trước khi chuyển dữ liệu thật |
| Một thời gian hai cách thao tác cùng tồn tại | Làm liền mạch; không phát cho giáo viên giữa chừng khi chưa qua cổng duyệt |
| Khung mới đổi cả màn dạy | Tách đợt A3, xem trên máy chiếu |
| Sửa tại chỗ trên khung dạy chạm nền bài giảng | Thêm chế độ sửa vào nền, test hồi quy bài app |
| Xem tay các bản `0.12.x` còn nợ sẽ bị thay | Chỉ kiểm phần còn giữ (dạy, chấm, dịch vụ ngoài) |
| PDF đang có lỗi mất dữ liệu khi sửa (mất mạng, hai nơi) mà xếp thứ 5 | Vá sớm hoặc đưa PDF lên trước (mục 6) |

## 6. Quyết định (đã duyệt theo cột "Đề xuất")
| # | Câu hỏi | Đề xuất |
|---|---|---|
| 1 | Màn xem rộng 1024 làm khung nhỏ | Màn xem hẹp hơn 1280 thì panel thu sẵn, bấm ‹ để mở; màn sửa mở sẵn. Thêm: khung đặt sát trên ở màn xem và màn sửa |
| 2 | Thanh đầu áp cho mọi màn ngay ở N2, kể cả loại chưa chuyển? (đặc tả ghi loại chưa chuyển giữ cũ) | Áp ngay thanh đầu; màn xem, sửa đổi theo loại |
| 3 | Thứ tự đại trà | Như bảng giai đoạn 3 |
| 4 | Lỗi mất dữ liệu của PDF | Vá trong N1 (kiểm phiên bản, tự lưu lại), giao diện để đúng lượt |
| 5 | Xếp vào mốc nào | Giữ trong mốc 12 theo đặc tả; duyệt phần mốc 12 cũ sau, tránh kiểm hai lần. Nếu muốn khóa mốc 12 trước thì tách thành mốc riêng |
| 6 | Cảm ứng, chế độ tối (chưa vẽ) | Tối: làm theo Soft Mono ngay trong từng đợt; cảm ứng: một đợt riêng ở giai đoạn 4 |
