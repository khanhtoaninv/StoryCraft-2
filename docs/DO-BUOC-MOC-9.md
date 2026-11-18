# Số đo bước thao tác dựng bài · mốc 9

**Nguồn số đo:** `e2e/m9-do-buoc.spec.ts` (bộ đếm `e2e/buoc.ts`). Mỗi thao tác đo 3 lần trên trình duyệt sạch, 3 lần phải ra cùng số. Số thô ghi ở `test-results/do-buoc.jsonl` khi chạy kiểm.
**Trạng thái:** đã chạy test `0.9.3` (18/11/2026): 11 phép đo, mỗi phép 3 lần ra cùng số. Cột "dự kiến" là số đếm tay; cột "đo được" là số thật (bấm / phím / chọn / gõ / đổi Panel).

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
| 1 | Thêm slide mới có Layer Bài học (Q2) | Rê scene › "Thêm slide vào scene"; "Layer mới ▾" › Bài học | 3 | **3 bước**: 3 / 0 / 0 / 0 / 0 |
| 2 | Thêm Task | Panel bài học "+ Task từ mẫu" › Reading | 2 | **2 bước**: 2 / 0 / 0 / 0 / 1 |
| 3 | Thêm Text có âm đọc | Text; nháy đúp, gõ, Esc; quick menu "+ Audio" › chọn tệp | 6 (+1 gõ) | **6 bước**: 4 / 1 / 1 / 1 / 0 |
| 4 | Thêm Hình có âm | Hình; quick menu "+ Audio" › chọn tệp | 3 | **3 bước**: 2 / 0 / 1 / 0 / 0 |
| 5 | Tạo Quiz Card | Quiz Card › mẫu "Chọn ABCD" | 2 | **2 bước**: 2 / 0 / 0 / 0 / 0 |
| 6 | Tạo FreeQuiz từ 3 đối tượng đang chọn | Bấm 3 dòng trong cây (Ctrl); quick menu FreeQuiz | 4 | **4 bước**: 4 / 0 / 0 / 0 / 0 |
| 7 | Gắn audio cho đối tượng có sẵn | Bấm đối tượng; quick menu "+ Audio" › chọn tệp | 3 | **3 bước**: 2 / 0 / 1 / 0 / 0 |
| 8 | Đổi bố cục Block (Block gốc Task, 1 → 2 màn) | Bấm dòng Task; "Bố cục Block gốc" › 2 màn (› xác nhận nếu hỏi) | 3–4 | **4 bước**: 4 / 0 / 0 / 0 / 0 |
| 9 | Nhân đôi Task | Bấm dòng Task; quick menu "Nhân đôi Task" | 2 | **2 bước**: 2 / 0 / 0 / 0 / 0 |
| 10 | Đặt trigger mở layer | Bấm đối tượng; Panel "Tạo layer (bấm thì hiện)" | 2 | **2 bước**: 2 / 0 / 0 / 0 / 0 |
| — | **Bài mẫu chuẩn** (1 slide, 1 bài học, 3 Task, 1 FreeQuiz; chưa tính gõ nội dung) | "Layer mới ▾" › Bài học; 3 × ("+ Task" › Tự do); "Quiz ▾" › FreeQuiz | 10 | **10 bước**: 10 / 0 / 0 / 0 / 0 |

## Nhận xét
- 11 / 11 số đo thật **khớp đúng** số đếm tay; không thao tác nào dài bất thường nên **không sửa thêm thao tác nào** ở mốc 9 (đúng ý chủ sản phẩm: thao tác dựng bài đã tối ưu).
- Thao tác dài nhất: đổi bố cục Block (4 bước, gồm một xác nhận), bài mẫu chuẩn (10 bước), Text có âm đọc (6 bước + 1 lần gõ).
- Đợt 3 (`0.9.3`): giới hạn tối đa nằm ở `e2e/so-buoc-toi-da.json` (Tự quyết T4), bằng đúng số đo thật ở bảng trên. Kiểm đỏ khi số bước vượt giới hạn.
