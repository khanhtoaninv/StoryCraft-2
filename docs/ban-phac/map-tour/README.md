# Bản phác Map tour (đã duyệt 30/11/2026)

Tệp: [map-tour.html](map-tour.html), vẽ ngày 30/11/2026 theo 7 điểm đã duyệt ([đề xuất](../../DE-XUAT-MAP-TOUR.md) mục 2.1). Mở bằng `../mo-map-tour.cmd` (cần Python, mạng, máy có WebGL). Dữ liệu mẫu trong bộ nhớ. Là mã bản phác, không phải mã app, không chép mã màu.

Đặc tả: `SPEC.md` 3.17 §11.7 "Map tour" (**thắng khi lệch**; khác: AI Gen thay câu của điểm sau khi hỏi, bản phác chỉ thêm câu mẫu).

## Màn
- **Khi dạy:** một hàng điều khiển; bản đồ 3D phủ khung; thẻ nội dung bên trái (ảnh / video, chữ, Nghe, quiz từng câu); điểm đánh số, có quiz thì vuông đỏ, ✓ khi xong.
- **Tạo và sửa:** trái là công cụ, bản đồ khung 16:10, Hoàn tác / Làm lại / Xem khi dạy / Lưu; phải là tên bài, dạng câu, Toàn cảnh, danh sách điểm (kéo hoặc nút lên, xuống), nội dung và quiz của điểm.
- "Thử bài trống": màn khi chưa có điểm.

## Tự quyết trong bản phác (duyệt cùng bản phác)
1. Ghim của điểm mới đặt ở giữa khung; "Dời ghim" rồi bấm lên bản đồ. "Cập nhật góc nhìn" không dời ghim.
2. Màn soạn có ô "Dán tọa độ hoặc link Google Maps" + "Đi tới", nút xoay, nghiêng, 3D; "Đặt làm Toàn cảnh" (chưa đặt thì dùng góc điểm 1).
3. Khung dạy gộp một hàng (tên, đã xem / quiz, tham quan, 3D, Bay quanh, Tên điểm, Hiện đáp án, Làm lại, cỡ chữ, toàn màn hình); không có hàng chân.
4. Tự tham quan dừng ở điểm có quiz chưa làm hết. "Đi tiếp": điểm đang đứng chưa đọc xong hoặc chưa làm quiz thì ở lại điểm đó. Tạm dừng khi đang bay thì tới nơi không đọc. Đóng thẻ không mất vị trí.
5. "Đã xem" tính khi máy quay tới điểm.
6. AI Gen đặt ở từng điểm, lấy chữ của **điểm đó** (câu ra Nháp, Lưu thì dùng).
7. Dạng câu (Chọn một / Chọn nhiều) đặt một lần cho cả bài. Chưa đặt trần tổng số câu.

## Giả lập, chưa kiểm
- Chữ, câu hỏi là mẫu **chưa kiểm nội dung**; ảnh, video, âm, AI, Lưu đều giả lập. Màu viết cứng thay token.
- Đã chạy bằng Chrome không giao diện (1366×800 và 1024×700), không lỗi script. Chưa thử: kéo, xoay bản đồ bằng chuột, kéo đổi thứ tự, Dời ghim, Đi tới, Bay quanh, toàn màn hình, mất mạng, máy không có WebGL, máy chiếu của lớp.
- Ở góc toàn cảnh, các điểm gần nhau đè lên nhau.

## Bản thử cũ (29/11/2026)
[ban-do-3d.html](ban-do-3d.html): thử dựng 3D ở Văn Miếu, Huế, Big Ben, Biển Đông. Bản mới thay bản này về bố cục và hành vi.
