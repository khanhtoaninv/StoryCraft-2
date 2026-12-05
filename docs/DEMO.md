# Dữ liệu demo theo tình huống (bản 3.2)

Chạy trên máy (`npm run dev:server`, `npm run dev`). Mật khẩu chung mọi tài khoản demo: `matkhau123`. Mỗi lần nạp xóa demo cũ (tài khoản `@demo.local`, trường `demo-hoasen`, bài và giáo trình demo) rồi dựng lại tới bước chọn; nạp lại cho cùng kết quả; dữ liệu `seed:server` không bị đụng tới. Học sinh **không có tài khoản, không PIN**: vào buổi Live bằng mã buổi + chọn tên. Tên học sinh đều là tên giả.

## Cách nạp
- Màn đăng nhập (`#/dang-nhap`): nút **Nạp dữ liệu Demo tổng** (bước 5), hoặc chọn bước rồi **Nạp bước này**. Danh sách tài khoản demo nằm ngay dưới: bấm **Vào** là đăng nhập luôn.
- Dòng lệnh: `npm run demo` (liệt kê), `npm run demo -- buoc 3`, `npm run demo -- tong`.

## Các bước (cộng dồn 1–5; bước 6 riêng)
| Bước | Trạng thái sau khi nạp | Tình huống kiểm (mục ở `KIEM-TAY-MOC-12.md`) |
|---|---|---|
| 1. Tổ chức mới lập | Chỉ có Admin `admin@` | O |
| 2. Có trường và người | Trường Tiểu học Hoa Sen; Học vụ `hocvu@`; **Vận hành** `vanhanh@`; **Quản lý** `quanly@` (Học vụ + Vận hành, cũng là giáo viên); giáo viên `gv.lan@`, `gv.minh@`, `gv.hoa@`, `gv.nam@`; `gv.tu@` **chờ nhận lời mời** (chưa đăng nhập được); chưa có lớp | Q1–Q4 |
| 3. Có khối, lớp, học sinh | Khối 3, Khối 4; lớp 3A (cô Lan), 3B (thầy Minh), 4A (cô Hoa), mỗi lớp 8 em; lớp phụ **CLB Nói** (cô Hoa). Nguyễn Minh Khang (3A) và Tạ Hà My (4A) **học thêm CLB Nói**; Mai Thanh Tùng **chuyển 3B → 3A sau 7 ngày** (Vận hành đăng ký, đã duyệt); Trịnh Diệp Chi **chờ duyệt chuyển 3B → 3A** (thầy Minh đăng ký); Lương Minh Quân **bảo lưu** ở 4A từ 1 tuần trước; Lâm Việt Hùng **ngừng học** từ 10 ngày trước (còn hồ sơ) | Q10–Q12, D |
| 4. Bài giảng, giáo trình, lịch | 18 bài Starters (cô Lan, duyệt **Theo giáo trình**), 6 bài Movers (cô Hoa, duyệt **Công khai**); thầy Minh: link **Riêng tư**, Phonics 1 **chờ duyệt Công khai**, Phonics 2 **bị trả sửa**; Học vụ: "Bài hát Hello (video)" Công khai dùng ở **ba set** (Starters lesson 1, 2; Movers lesson 1), "Phiếu bài tập Unit 1" là **link riêng** của giáo trình Starters. Giáo trình Starters: Level 1 (Unit 1, 2), Level 2 (Unit 3, 4), định mức 4/5/6/8, mã `ST-1-1-1`…; Movers: 1 Level, 2 Unit, mã `MV-…`. Lịch: 3A **hai giai đoạn** (Thứ 2, 4 tới 8 ngày trước; Thứ 3, 6 từ 7 ngày trước); 3B Thứ 3, 5; 4A Thứ 2, 5 **nghỉ tuần trước**; tới +6 tuần | Q5–Q9, Q13, B, C |
| 5. Đã dạy, có kết quả | Mọi buổi đã qua đã dạy (điểm danh, bài về nhà, điểm buổi thứ 3, kết quả, ghi chú), báo cáo buổi **đã chốt**; riêng 3A: buổi gần nhất đã qua **chưa ghi sổ** (ghi bù), buổi trước đó **dạy dở** (chưa tick xong lesson; báo cáo **nháp**; mục "Thêm nhanh" khi dạy; 5 sản phẩm, Khang và Hân mỗi em 2); buổi tới của 3A có ghi chú chuẩn bị và một trò chơi ở nhóm Thư viện. 3B: điểm danh **đủ ba trạng thái** (vắng có lý do). 4A: buổi đầu **Live Course**, buổi thứ hai **Live Quiz**, còn lại Trình chiếu; sắp hết bài | Q14–Q21, I–L |
| 6. Diễn tập (trường trống) | Như bước 2 (người, lời mời chờ) + 8 bài cô Lan, cô Hoa đã trình **chờ duyệt Công khai**; chưa có lớp, giáo trình, lịch. Tự làm theo thẻ "Hướng dẫn diễn tập" | P |

Thầy Phạm Quốc Nam (`gv.nam@`) không chủ nhiệm lớp nào, dùng để thử dạy thay và thử bài Theo giáo trình không hiện với giáo viên lớp khác.

## Ghi chú
- Chỉ có khi máy chủ chạy với `DEV_TOOLS=1` (mặc định của `dev:server`); bản thật không có đường demo, nút không hiện.
- Bước 6 không có đề nghị chuyển lớp (trường chưa có lớp); đề nghị chờ duyệt có ở bước 3–5.
- Mã: `server/src/v1/demo.ts`; giao diện: `src/app/DemoPanel.tsx`, `src/app/RehearsalGuide.tsx`; kiểm: `server/test/m12-demo.test.ts`.
- 0.13.16: demo có username (ví dụ `co.lan`, `thay.minh`, `admin.demo`) và số điện thoại cho nhân sự; học sinh có ngày sinh, phụ huynh, điện thoại (vài em để trống); từ bước 3 Thùng rác có 1 lớp, 1 học sinh, 1 giáo viên đã xóa; nhật ký hệ thống có dòng `user.profile` và `admin.act`. Nút nạp hiện số giây đã chờ (bước 5 mất 30–50 giây).
