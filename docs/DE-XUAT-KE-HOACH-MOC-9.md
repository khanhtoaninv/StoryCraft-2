# Đề xuất kế hoạch triển khai mốc 9 · Chuẩn hóa thao tác dựng bài

**Trạng thái:** bản 1, **chờ duyệt** (18/11/2026, phiên 26). Chưa code.

**Căn cứ:**
- `KE-HOACH-DUNG.md`, khối "Mốc 9" và "Nguyên tắc chung cho mốc 8–17".
- `SPEC.md` bản 2.2: mục 3, 8.4–8.9, 11.4.
- `KIEN-TRUC.md` mục 3 (ranh giới mã) và mục 5 (gói thay đổi).
- `DE-XUAT-LO-TRINH-HE-THONG.md` mục D ("Chỉ tiêu cụ thể của mốc 9" còn mở).
- Mã hiện tại: `app/Toolbar.tsx`, `app/commands.ts`, `app/taskOps.ts`, `app/Panel.tsx`, `app/quickItems.tsx`, `core/types.ts`.

**Nền hồi quy:** `0.8.6` xanh (đơn vị 500/500, máy chủ 15/15, trình duyệt 484/484).

---

## 1. Đối chiếu 10 thao tác đề xuất với app hiện có

| # | Thao tác (theo kế hoạch) | App hiện có | Nhận xét |
|---|---|---|---|
| 1 | Tạo slide từ mẫu | **Chưa có.** Chỉ có `addSlide`, `duplicateSlide`. Mẫu (`Template.kind`) chỉ gồm `block`, `contentCard`, `quizCard`, `task`. | Mẫu slide thuộc mốc 10. Nếu giữ thì mốc 9 phải làm trước một phần mốc 10. Xem Q1. |
| 2 | Thêm Task | Có: `addTaskFromTemplate` (lưới mẫu Task). | Đo được ngay. |
| 3 | Thêm Text có âm đọc | Có: chèn Text + Panel giọng máy (`PanelSpeech`). | Hai chỗ thao tác khác nhau: ứng viên giảm bước. |
| 4 | Thêm Hình có âm | Có: chèn Hình / dán ảnh + gắn âm. | Như trên. |
| 5 | Tạo Quiz Card | Có: `insertQuiz` + `setCardPreset`. | Panel Card dài (`PanelCard.tsx` 3 134 dòng): ứng viên rà. |
| 6 | Tạo FreeQuiz từ đối tượng đang chọn | Có: `insertFreeQuiz(at, fromSelection)`. | Đo được ngay. |
| 7 | Gắn audio cho đối tượng | Có: mục Âm thanh ở Panel, quick menu. | Trùng Panel ↔ quick menu: ứng viên rà. |
| 8 | Đổi bố cục Block | Có: `BlockPicker`, `setLayout`. | Đo được ngay. |
| 9 | Nhân đôi Task | Có: `duplicateLayer` (thanh bên, Panel Bài học). | Có thể đã ≤ 2 bấm. Chỉ tiêu "giảm 30 %" có thể không đạt được (xem H4). |
| 10 | Đặt trigger mở layer | Có: `addClickTrigger(objId, layerId)`, `PanelInteract`. | Đo được ngay. |

**Kết luận:** 9 / 10 thao tác đã có và đo được ngay. Thao tác 1 chưa có. Panel "Cơ bản ↔ Nâng cao" **đã có nút chuyển trong mã** (`Panel.tsx`, khối Text), nhưng đặc tả chưa chốt phạm vi áp dụng.

## 2. Đánh giá lại mục tiêu

### 2.1 Mục tiêu con
| Mã | Mục tiêu con | Vì sao cần ở mốc 9 |
|---|---|---|
| **M1** | Có **thước đo số bước** khách quan, lặp lại được | Không có số đo đầu thì không chứng minh được "giảm 30 %". |
| **M2** | **Giảm bước** cho 10 thao tác | Mục tiêu chính của mốc. |
| **M3** | **Panel và quick menu gọn, nhất quán** (không ô thừa, không trùng vô lý, mặc định hợp lý) | Mốc 10 đóng gói mẫu theo cấu trúc hiện tại; rối thì mẫu rối theo. |
| **M4** | **Đóng băng cấu trúc dữ liệu đối tượng** | Mốc 10 (mẫu có ô thay) và mốc 11 (máy chủ) dựa trên schema này. |
| **M5** | **Giữ kết quả**: số bước không tăng lại | Hồi quy. |

### 2.2 Chỗ hở của kế hoạch gốc
| # | Chỗ hở | Hậu quả nếu bỏ qua | Đề xuất |
|---|---|---|---|
| H1 | "Tạo slide từ mẫu" chưa có trong app, thuộc phạm vi mốc 10. | Mốc 9 lấn sang mốc 10, hoặc thao tác 1 không đo được. | Q1. |
| H2 | Chưa định nghĩa **một bước**. | Mỗi lần đo đếm một kiểu, không so được. | Tự quyết T1 (mục 4). |
| H3 | Chưa có **công cụ đo** trong app và bộ kiểm. | Không có số đo đầu. | Đợt 1. |
| H4 | Chỉ tiêu "giảm 30 %" không hợp với thao tác đã ngắn (ví dụ nhân đôi Task). | Không đạt được, hoặc phải làm ngắn giả tạo. | Mỗi thao tác có **trần bước tuyệt đối**; đạt một trong hai là đủ (Q2). |
| H5 | Ô lệnh nhanh **Ctrl K** (§8.9) là cách giảm bước mạnh nhất nhưng đang xếp ở mốc 10. | Mốc 9 chỉ bớt được bằng cách sắp lại Panel. | Q5. |
| H6 | "Ổn định cấu trúc" chưa có danh sách việc cụ thể. Còn các điểm có thể đổi schema: bộ kiểu nền / viền / bóng (§3, "chưa làm"); con trong Hình co theo cỡ (hạn chế 0.7.32); FreeQuiz kéo từ vào ô trống; Timeline (KHUNG §2.8); ô thay của mẫu (mốc 10). | Sau mốc 9 vẫn phải đổi schema. | Đợt 5 chốt từng điểm: làm, hoãn có lý do, hoặc bỏ (Q6). |
| H7 | Bấm giờ 2–3 giáo viên thật cần người, ngoài bộ kiểm tự động. | Tiêu chí 15 phút không có ai kiểm. | Q3. |
| H8 | Ý kiến dùng thử nhóm 0 và A (lề, ô chỉ số, bố cục ‹ Text x / y ›, quick menu dạng icon) chưa đối chiếu đã code đủ chưa. | Rà soát bỏ sót hoặc làm trùng. | Đợt 2 đưa vào bảng rà. |
| H9 | Mọi thao tác mới phải đi qua `store.edit` để sinh gói thay đổi (`KIEN-TRUC.md` 5.1). | Thao tác gộp nhiều bước có thể ghi lệch, không đồng bộ được ở mốc 11. | Thao tác gộp = **một** `store.edit`, một bước hoàn tác. Có kiểm. |

### 2.3 Việc **không** làm ở mốc 9
- Thư viện mẫu, mẫu có ô thay, Thư viện tài nguyên: mốc 10.
- Ctrl K: mốc 10, trừ khi Q5 chọn khác.
- Đối tượng mới, tính năng mới ngoài đặc tả.
- Màn dạy, màn học: mốc 12.

## 3. Các đợt

| Đợt | Bản | Nội dung | Phục vụ | Thước đo đạt / không đạt |
|---|---|---|---|---|
| **1** | `0.9.1` | **Bộ đo bước.** Bộ đếm chỉ bật khi kiểm (`window.__steps`): bấm chuột, phím, lần đổi Panel. Mỗi thao tác trong danh sách có một kịch bản kiểm trình duyệt chạy bằng cách nhanh nhất hiện có. Kịch bản "bài mẫu chuẩn" (1 slide, 1 bài học, 3 Task, 1 FreeQuiz). Ghi bảng số đo đầu vào `docs/DO-BUOC-MOC-9.md`. **Không đổi hành vi app.** | M1 | Mỗi thao tác có số đo; chạy 3 lần ra cùng số; bản build thật không có bộ đếm. |
| **2** | (tài liệu) | **Rà soát.** Bảng từng đối tượng × Panel × quick menu: ô thừa, ô trùng, mặc định chưa hợp lý, bước thừa; đối chiếu ý kiến dùng thử nhóm 0, A–C (H8); phạm vi Panel Cơ bản ↔ Nâng cao. Mỗi đề xuất ghi: thao tác được giảm, số bước dự kiến, có đổi đặc tả không. Ghi `docs/RA-SOAT-MOC-9.md`. | M2, M3 | Chủ sản phẩm duyệt bảng rà trước khi code đợt 3. |
| **3** | `0.9.2` | **Sửa nhóm chèn và nội dung:** thao tác 3, 4, 7, 8 (Text / Hình có âm, gắn audio, bố cục Block). | M2, M3 | Số bước đạt chỉ tiêu Q2; hoàn tác một bước mỗi thao tác. |
| **4** | `0.9.3` | **Sửa nhóm card, quiz, Task, trigger:** thao tác 2, 5, 6, 9, 10 (và 1 theo Q1). | M2, M3 | Như đợt 3. |
| **5** | `0.9.4` | **Ổn định cấu trúc:** chốt từng điểm H6; nếu đổi dữ liệu thì tăng `formatVersion`, cập nhật schema, viết hàm chuyển. Thêm kiểm "schema không đổi khi chưa ghi nhật ký". **Ngân sách bước** (tệp số bước tối đa mỗi thao tác) vào bộ hồi quy. | M4, M5 | Kiểm ngân sách đỏ khi số bước tăng; course mẫu mở được sau hàm chuyển. |
| **6** | (kiểm tay) | **Nghiệm thu thật:** 1 giáo viên chưa dùng app dựng bài mẫu chuẩn; bấm giờ 2–3 giáo viên. | M2 | Đạt chỉ tiêu thời gian Q2. |

Mỗi đợt có số phiên bản: tăng theo lệnh "code", không theo số thứ tự đợt. Đợt 2 và đợt 6 không có mã.

## 4. Tự quyết đề nghị (ghi `LICH-SU.md` khi duyệt)
- **T1. Một bước** = một lần bấm chuột (kể cả bắt đầu kéo), hoặc một phím tắt, hoặc một lần chuyển Panel / thẻ. Gõ nội dung (chữ, số) đếm riêng là "lần gõ", không tính vào số bước. Lý do: kế hoạch đo ba loại riêng; nội dung bài là việc bắt buộc, không giảm được.
- **T2. Bộ đếm nằm trong app**, chỉ bật bằng cờ kiểm, không vào bản build thật. Lý do: đếm đúng thao tác người dùng thật, không phụ thuộc cách viết kịch bản kiểm.
- **T3. Số đo đầu** lấy theo cách nhanh nhất hiện có (thanh công cụ, quick menu hoặc phím tắt), không lấy cách chậm. Lý do: không thổi phồng mức giảm.

## 5. Câu hỏi cần chủ sản phẩm chốt
| # | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | Thao tác 1 "tạo slide từ mẫu" chưa có trong app (mẫu slide thuộc mốc 10). | Thay bằng **"thêm slide mới có sẵn Layer Bài học"**; mẫu slide để mốc 10. |
| Q2 | Chỉ tiêu: giảm ≥ 30 % **hoặc** trần bước tuyệt đối mỗi thao tác? Bài mẫu chuẩn 15 phút? | Đạt một trong hai. Trần đặt sau đợt 1 khi có số đo. Giữ 15 phút. |
| Q3 | Ai bấm giờ (2–3 giáo viên), khi nào? | Một lần sau đợt 1 (số đầu), một lần sau đợt 4 (số cuối). |
| Q4 | Panel Cơ bản ↔ Nâng cao: áp cho mọi đối tượng, giữ riêng Text, hay bỏ? | Quyết sau bảng rà đợt 2. |
| Q5 | Ctrl K làm ở mốc 9 hay giữ ở mốc 10? | Giữ mốc 10. Mốc 9 tập trung sắp lại Panel / quick menu. |
| Q6 | Các điểm có thể đổi schema (H6): bộ kiểu nền / viền / bóng, con trong Hình co theo cỡ, FreeQuiz kéo từ, Timeline. | Chốt ở đợt 5; mặc định hoãn những gì không cần cho mốc 10–11. |
| Q7 | Danh sách 10 thao tác: giữ, thay, thêm? | Giữ 9, thay số 1 theo Q1. |
