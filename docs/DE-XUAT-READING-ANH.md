# Đề xuất: ảnh trong bài đọc (Reading, bước 3)

**Trạng thái:** người dùng đã chốt ngày 28/11/2026; đã ghi `SPEC.md` bản 3.11 (đặc tả thắng khi lệch), code ở `0.12.81`.

## 1. Hiện có (`0.12.80`, SPEC §11.7)
Ảnh minh họa đứng hàng riêng giữa hai đoạn, ba cỡ Nhỏ / Vừa / Rộng; thêm bằng Tải ảnh lên, Thư viện, AI tạo; ảnh nằm ở danh sách dưới khung chữ.

## 2. Đổi
| Mục | Cách làm |
|---|---|
| Chỗ hiện | Ảnh hiện ngay trong bài, giữa hai đoạn; thao tác trên ảnh |
| Thêm | Dán Ctrl+V hoặc kéo thả tệp: vào dưới đoạn đang có con trỏ. Giữ "Chèn ảnh" (tải lên, Thư viện, AI). Dán thứ có cả chữ thì chỉ lấy chữ |
| Mặc định | Bo góc, có viền, không bóng. Bo = 12 % cạnh ngắn (4–48), viền = cạnh ngắn / 80 (2–6), màu theo theme |
| Bấm ảnh | Khung chọn, tay cầm, quick menu |
| Quick menu | Chỉ **Tỷ lệ** (Gốc, 16:9, 4:3, 1:1, 3:4) và **S · M · L · XL** |
| Cỡ | Theo bề rộng cột chữ: S 40 %, M 60 % (mặc định), L 80 %, XL 100 % |
| Tay cầm | Góc: giữ tỷ lệ. Cạnh: đổi rộng hoặc cao, tỷ lệ thành "Tự do" (rộng : cao 1 : 4 đến 4 : 1). Rộng 20–100 % |
| Nháy đúp | Kéo dời tâm ảnh so với khung; cuộn chuột phóng 100–250 % (không tự phóng, có gợi ý); Esc xong; "Đặt lại" |
| Chú thích | Gõ ngay dưới ảnh |
| Chuyển chỗ | Kéo ảnh lên, xuống giữa các đoạn; bàn phím Alt+↑ / Alt+↓ |
| Xóa | Phím Delete hoặc ✕ ở góc ảnh, có hỏi; Hoàn tác được |
| Thay ảnh | Xóa rồi dán ảnh mới |
| Bảng từ mới | Ô ảnh chỉ thêm dán Ctrl+V |

## 3. Giữ nguyên
Hàng riêng, căn giữa; tối đa 10 ảnh; ảnh không thuộc câu nào. Ảnh gốc không đổi, chỉ lưu bề rộng, tỷ lệ, tâm, độ phóng.

## 4. Khi dạy
Hiện đúng khung đã chỉnh, bo và viền theo theme; bấm phóng to thì xem cả ảnh gốc.

## 5. Dữ liệu
Mỗi ảnh thêm bề rộng (%), tỷ lệ, khung cắt `{x, y, zoom}`; thay `size`. Ảnh cũ giữ bề rộng đang có (40 / 65 / 100 %) và nhận bo, viền mặc định. Khi code: tăng phiên bản dữ liệu bài đọc, viết hàm chuyển cũ → mới.

## 6. Bản phác
`https://claude.ai/artifact/CbdMm4EVyR7v2YPirRhMgc` (riêng tư), màn "6 · Bước 3: trình bày ảnh, từ mới". Trong bản phác, tay cầm chỉ để xem.
