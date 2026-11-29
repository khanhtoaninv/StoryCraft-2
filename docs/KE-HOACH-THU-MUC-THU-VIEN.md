# Kế hoạch: Thư mục trong Thư viện (chờ duyệt, chưa code)

Ngày 29/11/2026. Nguồn: yêu cầu của người dùng ("gom nhóm bằng folder; folder của ai thì người đó lập, xóa, thêm tài nguyên"). Đọc: SPEC §11.3, §11.6, §8.8, `library_*` ở `server/migrations/sys`.

## 1. Mục tiêu và nguyên tắc
- Gom tài nguyên thành nhóm để tìm và quản lý, thay cho một lưới thẻ dài.
- **Thư mục chỉ là lớp sắp xếp.** Không đổi quyền xem, khóa, chia sẻ, kiểm duyệt, giáo trình. Không có nội dung riêng, không "dạy" được.
- **Của ai người đó quản:** chủ lập, đổi tên, xóa thư mục, thêm / bớt / chuyển mục.
- Giữ nguyên tắc "tài nguyên chỉ lưu một nơi": mỗi mục nằm trong **một** thư mục hoặc ở gốc. Muốn nhiều nhóm thì dùng tag (đã có).
- Khác Set: Set là một tài nguyên có con (≤ 30, dạy cả khối). Thư mục là kệ xếp, không giới hạn số mục, lồng được.

## 2. Quyết định đề xuất
| Mục | Đề xuất | Lý do |
|---|---|---|
| Phạm vi | Thư mục có ở **Của tôi** (mọi tài khoản có Thư viện) và **Hệ thống** (Học vụ, Admin quản). **Chung** vẫn phẳng, lọc bằng chip, tag, tác giả | Không đụng luồng công khai, trình duyệt; mỗi tab đã có chủ rõ |
| Riêng tư | Thư mục **không chia sẻ**: người khác không thấy cấu trúc. Mục công khai vẫn hiện ở Chung bình thường | Đơn giản, không lộ cách sắp xếp riêng |
| Lồng nhau | Tối đa **3 cấp** (gốc › A › B › C) | Đủ cho Khối › Unit › Kỹ năng, không rối |
| Số lượng | ≤ 200 thư mục mỗi tài khoản (mỗi tab); ≤ 1.000 mục mỗi thư mục; tên ≤ 60 ký tự, không trùng tên cùng cấp | Chặn lạm dụng (Kahoot cũng đặt giới hạn rõ) |
| Một mục | Nằm một thư mục. Mục con của Set **không** đặt riêng: cả Set theo mục cha | Giữ đúng §11.6 (set cùng chủ, cùng nơi) |
| Tên gọi | "Thư mục" (nút "Thư mục mới") | Quen thuộc; "Set" đã dùng cho bộ có con |
| Xóa thư mục | Hỏi xác nhận (§8.8) nêu số mục và thư mục con. **Mục và thư mục con dời lên một cấp, không bị xóa.** Muốn xóa mục thì chọn mục | An toàn, không mất dữ liệu hàng loạt |
| Đổi chủ | Mục được duyệt sang Hệ thống: thôi ở thư mục của giáo viên, vào gốc Hệ thống (Học vụ xếp lại). Nhân bản: bản sao vào gốc | Hệ thống do Học vụ quản |
| Thùng rác | Phẳng. Khôi phục mục: về thư mục cũ nếu còn, không thì về gốc | Không thêm cấu trúc ở Thùng rác |
| Quyền chuyển mục | Chủ mục chuyển được **cả khi mục đang chia sẻ, chờ duyệt, bị khóa**: chuyển thư mục không đổi nội dung | Không buộc khóa lại chỉ để xếp |

## 3. Giao diện
- **Của tôi / Hệ thống:** hàng thư mục hiện trước lưới thẻ (thẻ thư mục nhỏ hơn thẻ tài nguyên, icon thư mục, tên, số mục). Phía trên: đường dẫn `Của tôi › Unit 3 › Reading`, bấm từng cấp để lên.
- Nút **"+ Tạo mới"** thêm **Thư mục mới** (tạo trong thư mục đang mở). Thư mục có "⋯": Đổi tên, Chuyển vào…, Xóa.
- **Chuyển mục:** kéo thẻ thả lên thư mục hoặc lên đường dẫn; hoặc "⋯" › **Chuyển vào thư mục…** (hộp giữa màn, cây thư mục, §9 bản 3.4). **Chọn nhiều:** ô tick ở thẻ, thanh hành động "Chuyển vào…" cho nhiều mục.
- **Khi đang tìm, lọc chip loại hoặc tag:** quét **mọi** thư mục, hiện phẳng, thẻ ghi đường dẫn nhỏ ("Unit 3 › Reading"); bấm đường dẫn nhảy tới thư mục.
- **Bộ chọn chung** (buổi học, lesson): tab Của tôi có duyệt thư mục như màn Thư viện; tick cả thư mục thì thêm mọi mục trong thư mục (không đệ quy qua thư mục con; hộp báo số mục). Làm ở đợt 4.
- Theo `storycraft-soft-mono`; chỉ icon có nhãn; xóa luôn qua hộp xác nhận; kéo thả có cách bàn phím tương đương (menu "Chuyển vào…").

## 4. Dữ liệu và máy chủ
- Migration mới `server/migrations/sys/00xx_thu_muc.sql`: bảng `library_folders(id, owner, scope 'mine'|'system', parent, name, pos, created_at, updated_at)`; cột `library_items.folder_id` (null = gốc). Không đổi `formatVersion` của course.
- Tuyến: `GET /lib/folders?scope=`, `POST /lib/folders`, `PATCH /lib/folders/:id` (tên, cha, thứ tự), `DELETE /lib/folders/:id`; `PATCH /lib/items/:id {folder}` và `POST /lib/items/move {ids, folder}` (tối đa 100 mục).
- Kiểm ở máy chủ: đúng chủ / đúng scope; không tạo vòng (dời thư mục vào con của chính nó); độ sâu ≤ 3; tên hợp lệ, không trùng; mục con của set không có `folder_id` riêng; mục Hệ thống chỉ Học vụ, Admin chuyển.
- Mã chung: `src/core/folderKit.ts` (kiểm cây, độ sâu, vòng, đường dẫn) dùng cả máy chủ và app, có test đơn vị.
- Khi duyệt sang Hệ thống, xóa người dùng, khôi phục từ Thùng rác: đặt `folder_id` theo bảng ở mục 2.

## 5. Các đợt
| Đợt | Việc | Xong khi |
|---|---|---|
| 0 | Viết "Đề nghị sửa đặc tả" (§11.6 mục "Thư mục"), chờ duyệt | Người dùng duyệt |
| 1 | `folderKit.ts` + migration + tuyến máy chủ + test đơn vị và máy chủ | Quy tắc mục 2 đúng ở máy chủ |
| 2 | Của tôi: thẻ thư mục, đường dẫn, tạo / đổi tên / xóa, chuyển bằng "⋯", tìm phẳng kèm đường dẫn | Dùng được hằng ngày |
| 3 | Kéo thả, chọn nhiều, "Chuyển vào…" cho nhiều mục | Gom nhanh hàng loạt |
| 4 | Tab Hệ thống cho Học vụ, Admin; bộ chọn chung duyệt thư mục; dọn các nhánh luồng duyệt, nhân bản, Thùng rác | Khớp luồng hiện có |
| 5 | Test trình duyệt (e2e), chụp màn đối chiếu bản phác nếu có, kiểm tay | Mức 3 đạt |

Đợt 2–3 có thể gộp nếu ít việc. Bản phác: chưa có, đề nghị vẽ nhanh một màn (lưới có thư mục, đường dẫn, hộp chuyển) trước đợt 2.

## 6. Rủi ro và cách xử
- **Set:** chỉ mục cha vào thư mục, con theo cha. Gỡ khỏi set thì con về gốc. Hiển thị ở thư mục: thẻ cha ghi "Set N" như cũ.
- **Mục chờ duyệt:** vẫn ở thư mục cũ, ai cũng không đổi. Được duyệt thì rời thư mục (mục 2).
- **Hiệu năng:** tải cây thư mục một lần (≤ 200); danh sách mục lọc theo `folder_id` ở máy chủ; tìm quét toàn bộ như hiện nay.
- **Nhầm với tag:** nói rõ trong UI: thư mục là "để đâu", tag là "là gì". Tag vẫn lọc xuyên thư mục.
- **Xóa người dùng:** thư mục xóa theo; mục (nếu còn) về gốc của chủ mục.

## 7. Cần người dùng chốt trước đợt 0
1. Chung giữ phẳng, thư mục chỉ ở Của tôi và Hệ thống?
2. Xóa thư mục thì mục dời lên một cấp (không xóa mục)?
3. Một mục một thư mục, 3 cấp, gọi là "Thư mục"?
4. Chấp nhận thứ tự: đợt 1 máy chủ trước, giao diện sau; tab Hệ thống và bộ chọn ở đợt 4?

## 8. Để sau (chưa làm)
- **Thư mục chung của tổ chức** (kiểu Kahoot "Organization's folders", Quizizz "Share collection" quyền xem / sửa): Hệ thống do Học vụ quản đã đóng vai này; mở rộng cho bộ môn là việc sau.
- **Bộ sưu tập công khai** ở Chung (thư mục chia sẻ chỉ xem) nếu giáo viên cần chia cả nhóm.
- Sắp xếp thư mục bằng kéo; màu thư mục; thư mục thông minh theo tag.
