# Số đo bước thao tác dựng bài · mốc 9

**Nguồn số đo:** `e2e/m9-do-buoc.spec.ts` (bộ đếm `e2e/buoc.ts`). Mỗi thao tác đo 3 lần trên trình duyệt sạch, 3 lần phải ra cùng số. Số thô ghi ở `test-results/do-buoc.jsonl` khi chạy kiểm.
**Trạng thái:** đợt 1 (`0.9.1`) đã viết bộ đo; **chưa chạy test**, cột "đo được" điền khi có lệnh "chạy test". Cột "dự kiến" đếm tay theo kịch bản kiểm, để đối chiếu.

## Cách đếm (Tự quyết T1–T3)
- **Bấm:** mỗi lần nhấn nút chuột chính (kể cả bắt đầu kéo; nháy đúp = 2).
- **Phím tắt:** phím không phải nhập chữ (Enter, Esc, Delete, mũi tên… ngoài ô nhập), hoặc có Ctrl / Alt / Meta. Trong ô nhập chỉ tính phím có Ctrl / Alt / Meta, Esc, Tab. Giữ Ctrl / Shift để chọn thêm không tính riêng.
- **Chọn:** chọn tệp trong hộp thoại hệ điều hành, chọn mục trong danh sách thả gốc (bấm mở danh sách tính 1 bấm).
- **Bước = Bấm + Phím tắt + Chọn.** Gõ nội dung đếm riêng ("lần gõ" = số ô đã nhập), vì là việc bắt buộc.
- **Đổi Panel:** số bấm rơi vào điều hướng Panel (đường dẫn cấp, mở / gập mục, thẻ). Đã nằm trong Bấm, ghi riêng để thấy.
- Rê chuột (hover) không tính. Đếm theo **cách nhanh nhất hiện có** (thanh công cụ, quick menu, Panel).

## Bảng số đo

| # | Thao tác | Cách làm (nhanh nhất hiện có) | Dự kiến (bước) | Đo được: bấm / phím / chọn / gõ / đổi Panel |
|---|---|---|---|---|
| 1 | Thêm slide mới có Layer Bài học (Q2) | Rê scene › "Thêm slide vào scene"; "Layer mới ▾" › Bài học | 3 | chưa chạy |
| 2 | Thêm Task | Panel bài học "+ Task từ mẫu" › Reading | 2 | chưa chạy |
| 3 | Thêm Text có âm đọc | Text; nháy đúp, gõ, Esc; quick menu "+ Audio" › chọn tệp | 6 (+1 gõ) | chưa chạy |
| 4 | Thêm Hình có âm | Hình; quick menu "+ Audio" › chọn tệp | 3 | chưa chạy |
| 5 | Tạo Quiz Card | Quiz Card › mẫu "Chọn ABCD" | 2 | chưa chạy |
| 6 | Tạo FreeQuiz từ 3 đối tượng đang chọn | Bấm 3 dòng trong cây (Ctrl); quick menu FreeQuiz | 4 | chưa chạy |
| 7 | Gắn audio cho đối tượng có sẵn | Bấm đối tượng; quick menu "+ Audio" › chọn tệp | 3 | chưa chạy |
| 8 | Đổi bố cục Block (Block gốc Task, 1 → 2 màn) | Bấm dòng Task; "Bố cục Block gốc" › 2 màn (› xác nhận nếu hỏi) | 3–4 | chưa chạy |
| 9 | Nhân đôi Task | Bấm dòng Task; quick menu "Nhân đôi Task" | 2 | chưa chạy |
| 10 | Đặt trigger mở layer | Bấm đối tượng; Panel "Tạo layer (bấm thì hiện)" | 2 | chưa chạy |
| — | **Bài mẫu chuẩn** (1 slide, 1 bài học, 3 Task, 1 FreeQuiz; chưa tính gõ nội dung) | "Layer mới ▾" › Bài học; 3 × ("+ Task" › Tự do); "Quiz ▾" › FreeQuiz | 10 | chưa chạy |

## Nhận xét (điền sau khi chạy)
- Thao tác nào dài bất thường so với dự kiến thì xem xét sửa ở đợt 2.
- Đợt 3 (`0.9.3`): giới hạn tối đa nằm ở `e2e/so-buoc-toi-da.json` (Tự quyết T4), hiện bằng cột "dự kiến"; lần chạy test đầu đối chiếu số đo thật và sửa cho khớp. Kiểm đỏ khi số bước vượt giới hạn.
