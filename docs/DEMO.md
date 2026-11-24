# Dữ liệu demo theo tình huống

Chạy trên máy (`npm run dev:server`, `npm run dev`). Mật khẩu chung mọi tài khoản demo: `matkhau123`. Mỗi lần nạp xóa demo cũ (tài khoản `@demo.local`, trường `demo-hoasen`, bài và giáo trình demo) rồi dựng lại tới bước chọn; dữ liệu `seed:server` không bị đụng tới.

## Cách nạp
- Màn đăng nhập (`#/dang-nhap`): nút **Nạp dữ liệu Demo tổng** (cả 5 bước), hoặc chọn bước trong danh sách rồi **Nạp bước này**. Danh sách tài khoản demo nằm ngay dưới: bấm **Vào** ở một tài khoản là đăng nhập luôn (không cần nhập; cần đã nạp dữ liệu).
- Dòng lệnh: `npm run demo` (liệt kê), `npm run demo -- buoc 3`, `npm run demo -- tong`.

## Các bước (cộng dồn)
| Bước | Trạng thái sau khi nạp | Đăng nhập thử |
|---|---|---|
| 1. Tổ chức mới lập | Chỉ có Admin, chưa có trường | `admin@demo.local` |
| 2. Có trường và người | Trường Tiểu học Hoa Sen; Học vụ, Điều hành, 4 giáo viên; chưa có lớp | `hocvu@`, `dieuhanh@`, `gv.lan@`, `gv.minh@`, `gv.hoa@`, `gv.nam@` (đều `@demo.local`) |
| 3. Có khối, lớp, học sinh | Khối 3, Khối 4; lớp 3A (cô Lan), 3B (thầy Minh), 4A (cô Hoa); mỗi lớp 8 học sinh | Điều hành xem lớp; PIN học sinh theo thứ tự `1234 2345 3456 4567 5678 6789 7890 8901` |
| 4. Bài giảng, giáo trình, lịch | 12 bài đã duyệt (Starters 1-6 của cô Lan, Movers 1-6 của cô Hoa); 1 bài chờ Học vụ duyệt, 1 bài đang soạn (thầy Minh); 2 giáo trình gán lớp; lịch 2 buổi mỗi tuần | Học vụ xem hàng chờ duyệt; giáo viên xem Hôm nay |
| 5. Đã dạy, có kết quả | 5, 4, 3 buổi đầu của 3A, 3B, 4A đã dạy xong: điểm danh, điểm, kết quả; các buổi sau chưa dạy | Giáo viên mở buổi kế tiếp, học sinh vào bằng mã buổi và PIN |

Thầy Phạm Quốc Nam (`gv.nam@`) không chủ nhiệm lớp nào, dùng để thử dạy thay.

## Ghi chú
- Chỉ có khi máy chủ chạy với `DEV_TOOLS=1` (mặc định của `dev:server`); bản thật không có đường demo, nút không hiện.
- Mã: `server/src/v1/demo.ts`; giao diện: `src/app/DemoPanel.tsx`; kiểm: `server/test/m12-demo.test.ts`.
