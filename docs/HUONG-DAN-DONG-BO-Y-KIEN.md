# Hướng dẫn đồng bộ ý kiến dùng thử (cho phiên sau, tài khoản có quyền đọc doc)

## 1. Thông tin cần biết
- Doc gốc (người dùng nhập, KHÔNG tạo lại): https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr
- Đồng bộ gần nhất: lần 5, đọc đến **rev 5675** (17/11/2026). Lần sau đọc **từ rev 5675**.
- Bản chụp trong repo: `docs/Y-KIEN-DUNG-THU.md` (đã có nhóm 0, A, B, C). Nhóm D–J nằm ở `docs/Y-KIEN-NHOM-D-J.md`.
- Doc gốc không mở được từ tài khoản đang dùng (17/11/2026). Tài khoản mới phải có quyền xem doc đó.

## 2. Việc cần làm (trong phiên mới, tài khoản mới)
1. Mở repo `StoryCraft-2`, nhánh `main` (đã có `ee8822b`). Đọc `docs/NHAT-KY.md` mục đầu và `docs/Y-KIEN-DUNG-THU.md`.
2. Đọc doc gốc bằng Claude Docs `read` (tham số `ref` = project, id `QU5p2pjJRR5U6N1PaQxXyr`), lấy các thay đổi **từ rev 5675 trở đi**.
3. Báo người dùng: đã nhập tới đâu, ý kiến mới (có chữ), mục nào chờ kiểm lại.
4. **Chỉ khi người dùng nói "đồng bộ"** mới chép vào `docs/Y-KIEN-DUNG-THU.md`:
   - Không tạo lại doc, không ghi đè dòng "Ý kiến" của người dùng.
   - Thêm dòng "Đồng bộ lần 6" vào đầu mục trạng thái, ghi rev đã đọc (ví dụ `rev 5xxx`).
   - Ý kiến nhóm D–J: ghi vào `docs/Y-KIEN-NHOM-D-J.md` (đã có nội dung).
5. Commit theo CLAUDE.md (không `Test:` nếu chỉ là tài liệu), rồi đẩy git nếu người dùng nói "đẩy git".

## 3. Trạng thái code để đối chiếu
- Phiên bản app trên `main`: `0.7.20` (đơn vị 390/390, trình duyệt 444/444 đã chạy).
- Mốc 7 (đợt D–L 1–6 và sửa đỏ) đã vào `main`.

## 4. Việc chờ người dùng (không làm nếu chưa được duyệt)
- Duyệt 14 mục "Tự quyết (đợt D–L)" trong `docs/NHAT-KY.md`.
- Áp bảng "Đề nghị sửa đặc tả (đợt D–L)" vào `docs/SPEC.md` (bản 1.11) nếu người dùng cho phép.
- Kiểm tay theo "Kiểm tra lại các điều chỉnh đã code" trong `docs/Y-KIEN-NHOM-D-J.md`.
- Kiểm tay mốc 0.7.13 (việc cũ).

## 5. Lưu ý
- Không sửa `docs/SPEC.md` khi chưa được duyệt.
- Không commit file tạm (ảnh, bản chụp).
- Trả lời tiếng Việt, ngắn, nêu kết quả trước.
