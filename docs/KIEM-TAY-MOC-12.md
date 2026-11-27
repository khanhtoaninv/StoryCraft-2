# Kế hoạch kiểm tay mốc 12 (bản `0.12.41`, mô hình vận hành 3.2)

> **Cũ so với app (27/11/2026):** viết cho `0.12.41`. Từ `0.12.50` đổi Lịch dạy, Trang buổi, Thư viện, Giáo trình, Kiểm duyệt, hộp chọn (`SPEC.md` bản 3.3). Cập nhật tệp này trước khi kiểm tay.

> Mục đích: người dùng tự kiểm những gì test tự động không thấy được (cảm giác dùng, bố cục, thao tác thật trên hai trình duyệt, webcam). Ghi vào cột "Kết quả": Đạt / Lỗi (kèm mô tả) / Không rõ.
> Cập nhật cho giao diện `0.12.32`–`0.12.41` (sửa theo bản phác). Bản `0.12.30` đã thay bản `0.12.21`: mô hình 3.2 (`SPEC.md` bản 3.2; `KIEN-TRUC.md` 12.8 D1–D11; `DE-XUAT-KE-HOACH-MOC-12-BAN-3-2.md`). Mục **Q** (đầu) là phần mới của 3.2, mỗi dòng ghi bước demo cần nạp; các mục A–P giữ mã cũ, đã sửa theo 3.2 (không PIN, không in thẻ, nhãn "Vận hành", mã vào buổi chỉ khi Live). Mục N là phần nền mốc 11 còn đúng.
> Chạy được trên máy sau `git clone`, **không cần Cloudflare**. Kiểm tay **một lần** cho cả giai đoạn 3.2 (T3), sau khi bộ kiểm tự động xanh.

## 0. Chuẩn bị
1. `npm ci`
2. Cửa sổ 1: `npm run dev:server`. Muốn làm từ trắng: tắt máy chủ, xóa `.wrangler/state`.
3. Cửa sổ 2, **chọn một trong hai** (mật khẩu chung `matkhau123`):
   - **Dữ liệu Demo** (trường Hoa Sen, tài khoản `@demo.local`; chi tiết ở `docs/DEMO.md`): ở màn đăng nhập chọn bước rồi "Nạp bước này", hoặc "Nạp dữ liệu Demo tổng" (bước 5); dòng lệnh `npm run demo -- buoc N` / `npm run demo -- tong`. Mỗi tài khoản có nút **Vào**. Dùng cho mục Q và I–P.
   - **Dữ liệu thử nhỏ** `npm run seed:server`: Admin `admin@thu.local`; Học vụ `hocvu@thu.local`; Trường Thử A: `qt-a@thu.local` (Vận hành), `gv-a@thu.local` (giáo viên, chủ nhiệm 3A); Trường B: tương tự `-b`. Lớp 3A có 5 học sinh. Dùng cho mục A–H, N.
   - Học sinh **không có tài khoản, không PIN**: chỉ vào buổi **Live** bằng mã buổi + chọn tên.
4. Cửa sổ 3: `npm run dev`, mở địa chỉ app. Đối chiếu số bản `0.12.41` ở thanh trên.
5. Chuẩn bị: hai trình duyệt (một thường + một ẩn danh); tệp Excel học sinh (cột Họ tên, Ngày sinh, Phụ huynh, Điện thoại, Lớp; thêm một dòng trùng họ tên + ngày sinh); tệp Excel lịch lớp (tải tệp mẫu ở thẻ "Nhập từ Excel"); một zip Storyline; một PDF; webcam; cửa sổ hẹp (≈ 400 px).
6. Đổi tài khoản giữa chừng: dùng cửa sổ ẩn danh hoặc nạp lại trang.

## Q. Mô hình 3.2 (đợt `0.12.22`–`0.12.30`)
Tiêu chí (a)–(h) của mốc 12 (`KE-HOACH-DUNG.md`) ghi ở cột đầu.
| # | Demo | Việc | Mong đợi | Kết quả |
|---|---|---|---|---|
| Q1 (h) | 2 | Đăng nhập `vanhanh@`, `quanly@`, `gv.lan@`; xem menu, tiêu đề, thông báo, nhật ký | Mọi chỗ ghi **"Vận hành"**, không còn "Điều hành"; tài khoản một trường không có bộ chọn trường | |
| Q2 | 2 | `vanhanh@`, mục Giáo viên: tạo một giáo viên; bấm tên mở **ngăn bên**: sửa họ tên, số điện thoại ("Lưu thông tin"), gán / gỡ chủ nhiệm, gán dạy thay theo khoảng ngày; **Ngừng** rồi **Mở lại**; xóa giáo viên chưa dạy buổi nào | Làm được trong ngăn; "Xem lịch và buổi dạy" mở trang riêng; hàng "Chờ nhận lời mời" có `gv.tu@`; Xóa không hiện với giáo viên đã dạy (bước 5: cô Lan) | |
| Q3 | 2 | `vanhanh@` thử mở Chờ duyệt, Giáo trình, chấm bài | Không có lối (Vận hành không chấm bài, không đụng giáo trình) | |
| Q4 | 2 | `quanly@`: thấy cả lối Học vụ, Vận hành và Hôm nay của giáo viên; `admin@` bảng "Người quản" (vai, trạng thái, đăng nhập cuối), bấm một người mở ngăn tick vai | Một người hai vai, cũng là giáo viên; tick / bỏ tick vai có hỏi; không còn công tắc trong bảng | |
| Q5 (a) | 4 | `gv.minh@` Của tôi: link "Trò chơi từ vựng" **Riêng tư**; bài Phonics 1 "Chờ duyệt Công khai"; Phonics 2 "Đề nghị sửa" có ghi chú | Đúng ba trạng thái | |
| Q6 (a) | 4 | `hocvu@` Chờ duyệt: chọn Phonics 1, xem trước tự hiện; chọn một trong ba quyết định **Duyệt, hiện Công khai** / **chỉ Theo giáo trình** / **Đề nghị sửa** (ghi chú bắt buộc) rồi "Xác nhận"; xem tab Đã đề nghị sửa, Đã duyệt | Mỗi quyết định ra đúng chế độ; bài Theo giáo trình chỉ giáo viên lớp được gán giáo trình thấy (`gv.nam@` không thấy Starters). Khung xem trước: xem "Lỗi đã biết" | |
| Q7 | 4 | Thư viện: tab **Hệ thống / Của tôi**, hàng lọc Tất cả / Riêng tư / Theo giáo trình / Công khai / Chờ duyệt, ảnh đại diện theo loại, "Dùng ở N lesson", thao tác phụ ở "⋯"; bấm thẻ mở trang **Chi tiết**; Học vụ đổi chế độ ở đó; giáo viên "Trình duyệt công khai" mục của mình | Không nút nào tràn thẻ; "Đang dùng ở" khớp số trên thẻ; đổi chế độ xong giáo viên tải lại thấy theo chế độ mới | |
| Q8 (b) | 4 | `hocvu@` Giáo trình "[Demo] Tiếng Anh 3 - Starters": **cây bên trái** (Level › Unit › Lesson, ô tìm mã / tên), chi tiết bên phải; Unit có **định mức** 4/5/6/8; mã lesson `ST-1-1-1`…; set của lesson 1 và 2 đều trỏ "Bài hát Hello (video)"; lesson 1 có link riêng "Phiếu bài tập Unit 1" | Đúng; tìm `ST-2-2-3` lọc đúng cây; sửa tên / link của "Bài hát Hello" ở Thư viện thì **cả hai set** (và Movers lesson 1) đổi theo | |
| Q9 | 4 | Giáo trình: thêm Level, đổi định mức (gợi ý 4–8, nhận 1–20), sửa mã lesson cho trùng một mã khác | Mã trùng bị chặn, báo rõ; "Lớp đang dùng" liệt kê 3A, 3B (Starters), 4A (Movers) | |
| Q10 (c) | 3 | `vanhanh@`, mục **Học sinh**: em Nguyễn Minh Khang có hai lớp (3A, CLB Nói); Mai Thanh Tùng "→ 3A từ <ngày +7>"; Trịnh Diệp Chi "→ 3A (chờ duyệt)"; Lương Minh Quân "bảo lưu" ở 4A; Lâm Việt Hùng "Đã ngừng học" | Đúng; bấm tên mở ngăn chi tiết: thông tin, các lớp (nút Chuyển / Bảo lưu), yêu cầu chờ duyệt, lịch sử xếp lớp, ghi chú giáo viên (chỉ xem); **không có nút Xóa học sinh** | |
| Q11 (c) | 3 | Duyệt đề nghị chuyển lớp của Trịnh Diệp Chi (thầy Minh đăng ký) | Duyệt / từ chối được; duyệt xong em vào 3A từ ngày đã đăng ký | |
| Q12 (c) | 3 | **Gán lớp**: tick 2 em (bên trái), gán vào CLB Nói từ ngày mai; **Chuyển lớp** 1 em 3A → 3B hôm nay; **Bảo lưu** rồi mở lại 1 em; thử **Ngừng học** tới bước xác nhận | Lớp đích không có lớp mà mọi em đang chọn đã học; em mới gắn "+ Mới"; chọn lớp bằng nút, ngày bằng ô ngày; danh sách lớp và điểm danh buổi đổi theo **ngày hiệu lực** (buổi trước ngày đó vẫn có tên) | |
| Q13 (d) | 4 | `vanhanh@` Lịch lớp 3A: hai giai đoạn (Thứ 2, 4 rồi Thứ 3, 6); 4A có tuần nghỉ; "Thêm giai đoạn", "Dời buổi…" | Buổi đã dạy không mất khi đổi giai đoạn; mỗi buổi có "Unit · buổi n/định mức", vượt định mức đổi màu (không chặn) | |
| Q14 (e) | 5 | `gv.lan@` Trang lớp 3A, khung **"Cần biết trước khi dạy"** | Thấy ngay **3 thẻ buổi gần nhất** và thẻ **"Còn dang dở"**; buổi tới gợi ý **tiếp tục** lesson dạy dở; trang mở ở đầu, không tự cuộn xuống | |
| Q15 (e) | 5 | Tick "Đã dạy xong lesson chính" ở buổi dạy dở; cho nghỉ một buổi tới | Buổi sau gợi ý lesson kế; buổi nghỉ không lấy bài, bài không dời theo ngày | |
| Q16 (f) | 5 | Mở **Chuẩn bị buổi** buổi tới của 3A | "Bắt đầu buổi" ở trên cùng; **Phần 1** thông tin (chế độ buổi là nút chia đoạn Trình chiếu / Live Course / Live Quiz), **Phần 2** ba nhóm **Giáo trình**, **Thư viện** (có "Trò chơi ôn từ vựng gia đình"), **Sản phẩm học sinh** (hộp hai cột, Dán link / Tải lên); hộp giáo trình có ô tìm, nhãn trạng thái lesson, "Đã chọn N mục" | |
| Q17 (g) | 5 | **Trang Sau buổi** của một buổi 3B | Một bảng, mỗi em một hàng: điểm danh **ba biểu tượng** (Có mặt, Muộn, Vắng) kèm chú giải, bài về nhà, nhận xét ngắn; vắng có lý do; không còn "có phép"; Lưu nháp / Chốt buổi luôn thấy | |
| Q18 | 5 | Sau buổi gần nhất của 3A: "Báo cáo buổi" ba nhóm, nhận xét chung **Nháp** → Lưu nháp / **Chốt buổi**; mỗi em "Sao chép" và **"Chia sẻ ảnh"** | Đúng; "Chia sẻ ảnh" ra ảnh PNG (chia sẻ hoặc tải về); các buổi khác đã "Đã chốt" | |
| Q19 | 5 | Bắt đầu buổi ở chế độ **Trình chiếu** | Không có mã vào buổi, có dòng nhắc chọn Live | |
| Q20 | 5 | Chọn **Live Course** ở Chuẩn bị rồi Bắt đầu; trình duyệt 2 `#/hoc`, nhập mã (hoặc quét QR màn giáo viên): lưới tên hiện ngay dưới ô mã; chọn tên, "Vào buổi" | Vào dưới 30 giây, **không hỏi PIN**; tự ghi có mặt. Live Quiz: vào được nhưng không tự ghi có mặt | |
| Q21 | 5 | Lớp 4A: buổi Live Course, Live Quiz ở Hành trình; 4A sắp hết bài | Nhãn chế độ đúng; cảnh báo hết bài như I8 | |
| Q22 | — | Chuyển dữ liệu lên 3.2: trên bản `0.12.21` chạy `npm run van-hanh -- sao-luu`; lên `0.12.30`; `npm run van-hanh -- chuyen-32` | Báo đã sao lưu; bảng mỗi phần "trước → sau" khớp, giáo trình cũ "sửa N"; chạy lần hai: "Đã chuyển từ trước", không đổi gì | |
| Q23 | — | Sau Q22: giáo trình cũ thành Level 1 + định mức Unit (tổng số buổi cũ); điểm danh "có phép" thành Vắng kèm lý do; buổi đang dạy thành Live Course | Đúng; khôi phục bản sao lưu ở Q22 vẫn được (`khoi-phuc`) | |

## A. Vai trò, menu và màn Hệ thống
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| A1 | Đăng nhập lần lượt `gv-a`, `qt-a`, `hocvu`, `admin`; bấm logo | Giáo viên → Hôm nay; Vận hành → Tổng quan trường; Học vụ → Chờ duyệt; Admin → Hệ thống. Menu trái theo vai, mục đang mở được tô | |
| A2 | `admin`, `#/he-thong`: bấm `qt-a` trong bảng "Người quản", tick Học vụ; tick thêm Vận hành trường B | `qt-a` giữ hai vai; đăng nhập lại thấy lối Học vụ và Vận hành cả A, B (có bộ chọn trường vì nhiều trường) | |
| A3 | "Mời người quản": một link gom Học vụ + Vận hành hai trường; mở ở cửa sổ ẩn danh | Đặt mật khẩu xong có đủ vai | |
| A4 | Gỡ người Vận hành cuối của một trường; gỡ vai Học vụ | Gỡ Vận hành cuối bị chặn, báo rõ; gỡ Học vụ có hỏi lại | |
| A5 | `admin`, `hocvu` mở trang lớp / hồ sơ học sinh trường A | Không xem được (K4); trang "không có quyền" có **Về trang đầu**, **Quay lại** | |
| A6 | Sai mật khẩu 5 lần; "Máy dùng chung"; đổi mật khẩu máy 1 thì máy 2 đăng xuất | Như mốc 11 | |
| A7 | Đã đăng nhập, gõ địa chỉ gốc `/` | Về trang đầu theo vai | |

## B. Thư viện chung, Của tôi, luồng duyệt
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| B1 | `gv-a` tạo bài (`#/soan`), "Trình duyệt Công khai" | Bài khóa nội dung, "Chờ duyệt"; "Rút lại" mở khóa | |
| B2 | `hocvu` Chờ duyệt: lọc, xem trước; "Đề nghị sửa" không ghi chú | Không gửi được; có ghi chú thì gửi được | |
| B3 | `gv-a` sửa, "Trình lại"; `hocvu` "Duyệt, hiện Công khai" | Bài Công khai ở Thư viện | |
| B4 | `gv-b` (trường khác) mở Thư viện | Thấy bài Công khai; bài người khác chỉ **Xem**, **Nhân bản về Của tôi** | |
| B5 | `gv-a` "Bản mới" từ bài đã duyệt, sửa, trình, duyệt | Thư viện dùng bản mới; bản cũ mở được | |
| B6 | "Tệp và link": link, PDF, zip Storyline | Mở trong trình xem; Học vụ tải lên thì vào thẳng, Công khai | |
| B7 | "Của lớp" ở Trang lớp (tab "Tệp của lớp") | `qt-a` thấy; `gv-b` không thấy | |
| B8 | `hocvu` "Gỡ…" bài đã duyệt: hiện "đang dùng ở N lớp, M giáo trình" | Bài về Riêng tư + Đề nghị sửa kèm ghi chú, không mất | |
| B9 | `hocvu` "Sửa mô tả" (khối, chủ đề, thời lượng) | Thẻ đổi theo; lọc đúng | |

## C. Giáo trình
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| C1 | `hocvu` tạo giáo trình: Level, 3 Unit có định mức, gắn bài bằng "Chọn bài…"; mốc giữa kỳ sau Unit 2 | Lesson có mã tự điền; dòng mốc đứt nét | |
| C2 | `gv-a` mở Giáo trình | Chỉ xem | |
| C3 | Gỡ một bài khỏi thư viện (B8) rồi xem giáo trình | Lesson báo "Thiếu bài" | |
| C4 | Gán giáo trình cho lớp | Lịch lớp mỗi buổi một lesson theo thứ tự; số buổi theo định mức chỉ để tham khảo | |
| C5 | Gán giáo trình **ngắn hơn lịch** | Hỏi đổi buổi trống sang "Ôn tập" | |
| C6 | Trang đầu Học vụ | Khối "Giáo trình đang chạy"; lời báo hết bài của Vận hành | |

## D. Lớp và hồ sơ học sinh
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| D1 | `qt-a` mục Nhập, "Nhập từ Excel": tệp có dòng trùng | Xem trước, hỏi gộp; **không cấp PIN, không in thẻ** | |
| D2 | Lập lớp (thông tin → giáo trình → lịch → học sinh): lớp 4A, chủ nhiệm `gv-b` | Bảng lớp có sĩ số, chủ nhiệm, giáo trình, tiến độ, chuyên cần | |
| D3 | Đổi chủ nhiệm 4A sang `gv-a` (Cài đặt lớp) | Hộp hỏi nêu "giáo viên cũ mất quyền ngay"; `gv-b` tải lại không còn lớp | |
| D4 | Chuyển học sinh sang lớp khác (mục Học sinh, có ngày hiệu lực) | Hồ sơ đi theo; lịch sử xếp lớp ghi lại | |
| D6 | "Lưu trữ lớp…", "Mở lại lớp"; xóa lớp (Cài đặt lớp) | Lưu trữ chỉ xem; xóa có hỏi | |
| D7 | Hồ sơ học sinh (Vận hành, rồi chủ nhiệm) | Hai cột; tab Tổng quan, Chuyên cần, Học tập (điểm, bài về nhà, sản phẩm), Ghi chú (chỉ thêm), Lớp; **không có dòng PIN** | |
| D8 | Bảng học sinh của trường: lọc lớp / khối / tình trạng (cả "Chưa có lớp", "Đã ngừng học"); xuất CSV; `gv-a` mở `#/hoc-sinh` | Lọc đúng; CSV mở được | |

## E. Lịch, buổi tự sinh, dạy thay
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| E1 | `qt-a` Trang lớp 3A: lịch 2 dòng (Thứ 2, Thứ 5), mỗi dòng một nhánh | Hành trình hiện đủ buổi trong khoảng ngày | |
| E2 | Nghỉ một buổi (có hỏi) | Buổi nghỉ không lấy bài (bản 3.2: bài không dời theo ngày, lesson chưa xong được gợi ý ở buổi sau) | |
| E3 | Xếp dạy thay theo khoảng ngày; "gợi ý người rảnh" | `gv-b` thấy buổi ở Hôm nay; 3 ngày sau buổi thì mất quyền | |
| E4 | "Nhập lịch lớp từ Excel" (thêm một dòng sai thứ) | Lỗi theo dòng | |
| E5 | `gv-a` đổi lesson một buổi | Đổi được; Vận hành thấy | |
| E6 | Lịch tuần của trường | Có tên giáo viên; lọc; trùng giờ được đánh dấu | |
| E7 | Lưới "Lịch và giao bài": chọn nhiều buổi, đặt lesson, cho nghỉ | Áp cho cả nhóm; ô hết bài tô cam | |

## F. Vào buổi bằng mã buổi (chỉ buổi Live)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| F1 | `gv-a` chọn Live Course ở Chuẩn bị, bắt đầu buổi 3A | Mã buổi 6 số + QR | |
| F2 | Trình duyệt 2: `#/hoc`, nhập mã buổi (lưới tên hiện cùng màn), chọn tên, "Vào buổi" | Vào dưới 30 giây; màn chờ "Đang học: <bài>"; Vận hành thấy em có mặt | |
| F3 | Học sinh bấm "Quét QR trên màn hình giáo viên" (webcam) | Mở đúng danh sách tên của buổi | |
| F4 | Kết thúc buổi; học sinh nhập lại mã cũ | Báo mã sai / buổi đã kết thúc | |
| F6 | Học sinh đã vào: ô gửi link sản phẩm | Link `http(s)` gửi được, link khác bị từ chối | |

## G. Hôm nay và lịch tuần
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| G1 | Mời `gv-a` làm giáo viên trường B; B lập lịch lớp có `gv-a` hôm nay | Hôm nay có buổi cả A và B | |
| G2 | **Bắt đầu buổi** từ Hôm nay | Một bấm mở thẳng mục đầu; khi buổi Live có mã + QR ở góc (thu nhỏ được); thanh buổi ở đáy bấm được; "Thoát toàn màn hình" không đóng buổi | |
| G3 | Lịch tuần: tuần trước / này / sau; cửa sổ hẹp | Không vỡ bố cục | |
| G4 | Dải số đầu trang và Việc tồn | Số đúng (ô số bằng 0 thì ẩn); Việc tồn có nút xử lý; có lời chào và lối vào nhanh | |
| G5 | Việc tồn: bài bị Đề nghị sửa, buổi qua giờ, lời nhắc chốt của Vận hành | Hiện đúng; nhắc có "Đã xong" | |
| G6 | Buổi đã qua chưa ghi sổ của 3A (demo bước 5): "Ghi sổ bù" | Buổi thành đã dạy, cờ "ghi bù"; không cấp mã | |
| G7 | Cuối trang vận hành | Mục "Sắp có" ghi rõ mốc (13–19) | |

## H. Chuyển dữ liệu mốc 11
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| H1 | `admin`, `#/he-thong`, "Công cụ" › "Chuyển dữ liệu mốc 11" (hoặc `npm run van-hanh -- chuyen`) | Hỏi trước; báo đã sao lưu; bảng "trước → sau" từng loại "Khớp" | |
| H2 | Người soạn cũ mở "Của tôi" | Bài nháp cũ đủ ảnh, âm; bài Hoàn thành ở Thư viện | |
| H3 | Giáo trình cũ của trường | Có ở màn Giáo trình; lesson trỏ đúng bài | |
| H4 | Mẫu, Take note cũ | Thành "Mẫu của tôi"; Take note còn | |
| H5 | Chạy lần hai | Không sao lưu lại, bảng không đổi | |
| H6 | Khôi phục trường từ bản sao lưu ở H1 | Được; trường chạy bình thường | |

## I. Trang lớp và Hành trình (Demo bước 5)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| I1 | Trang lớp 3A | Tab **Hành trình** (đầu tiên, có "Cần biết trước khi dạy"), Tổng quan, Học sinh, Sổ điểm, Tệp của lớp, Đồng ý, Báo cáo (Sắp có), Cài đặt lớp (chỉ Vận hành) | |
| I2 | Hành trình | Theo tuần, cuộn về tuần này; lọc "chưa ghi sổ"; thẻ buổi có có mặt, bài về nhà, điểm TB, số sản phẩm, nhãn "dạy dở" | |
| I3 | Tổng quan | Ô số, buổi kế, tiến độ, học sinh cần chú ý | |
| I5 | **Trang Sau buổi**: điểm danh ba biểu tượng, "Đánh dấu em còn lại là có mặt", bài về nhà, nhận xét ngắn, điểm (buổi kiểm tra, thang 10) | Lưu được; Sổ điểm, hồ sơ cập nhật | |
| I6 | Ngăn **Trong buổi** khi đang dạy | Điểm danh tự đọc lại; "Vào dạy", "Kết thúc" hoạt động | |
| I7 | `…/lop/:cid?buoi=:seid` | Mở thẳng ngăn buổi | |
| I8 | Lớp 4A (sắp hết bài) | Huy hiệu "Hết bài", cảnh báo ở Tổng quan trường, ô cam ở lưới | |

## J. Một lối dạy
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| J1 | "Bắt đầu buổi" từ Hôm nay hoặc ngăn buổi | Mở thẳng mục đầu toàn màn | |
| J2 | Thanh buổi | Mục của buổi theo thứ tự ba nhóm; "Đã vào n" và mã + QR khi Live | |
| J3 | Mở PDF / video / link trong buổi | Hiện trong khung xem | |
| J4 | **Kết thúc** | Sang trang Sau buổi | |
| J5 | Màn học sinh khi giáo viên đổi mục (buổi Live) | "Đang học: <bài>" đổi theo | |

## K. Vận hành theo ngày và theo người (Demo bước 5, `vanhanh@`)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| K1 | Tổng quan trường, khối "Hôm nay" | Đang dạy, sắp tới, quá giờ chưa chốt, dạy thay | |
| K2 | "Nhắc giáo viên chốt" | Giáo viên thấy ở Việc tồn | |
| K3 | Hết bài: "Báo Học vụ"; "Đổi sang Ôn tập" | Học vụ thấy lời báo (không dữ liệu học sinh) | |
| K4 | Trang giáo viên | Lịch, lớp, buổi; "Xếp dạy thay"; Sửa / Ngừng | |
| K5 | Học vụ gán giáo trình tiếp cho lớp hết bài | Hết cảnh báo | |
| K6 | Nhật ký truy cập | Viết bằng lời; gộp lượt trùng; lọc | |

## L. Sản phẩm học sinh
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| L1 | Sau buổi, dán "tên em – link" nhiều dòng; "Xem trước" ngay khi trang mở | Khớp tên không dấu; dòng chưa khớp sửa tay | |
| L2 | Lưu; thêm sản phẩm thứ hai cho một em (có tên hiển thị) | Một em nhiều sản phẩm; bỏ từng cái có hỏi | |
| L3 | Hồ sơ em, tab Học tập | Có danh sách sản phẩm | |
| L4 | Link không `http(s)` | Bị từ chối | |
| L5 | Học sinh tự gửi link (F6) | Giáo viên thấy ở Sau buổi | |

## O. Admin chi tiết (`admin`)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| O1 | `#/he-thong/truong` | Mỗi trường: số lớp, giáo viên, học sinh, buổi tuần, người Vận hành; không dữ liệu học sinh | |
| O2 | Tạo trường kèm mời Vận hành | Có trường và lời mời chờ | |
| O3 | Đổi tên, khóa, lưu trữ, mở lại trường (có hỏi) | Khóa / lưu trữ: thành viên bị chặn (423), dữ liệu giữ | |
| O4 | `#/he-thong/tai-khoan` | Thấy trường, vai, lần đăng nhập cuối, "Cũng là giáo viên" | |
| O5 | Liên kết đặt lại mật khẩu (`#/dat-lai/:token`) | Đặt được; dùng lại bị từ chối; hết hạn sau 3 ngày | |
| O6 | Khóa / mở khóa tài khoản | Khóa thì không đăng nhập được | |
| O7 | `#/he-thong/nhat-ky` | Có dòng cấp / gỡ vai, trường, đặt lại mật khẩu, khóa tài khoản | |
| O8 | Menu Admin | Có Chờ duyệt, Thư viện, Giáo trình | |

## P. Diễn tập học kỳ thu nhỏ (Demo bước 6)
Mục tiêu chấm điểm: GV ≥ 7.5, VH ≥ 7.5, HV ≥ 7.0, Admin ≥ 7.0.
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| P1 | Nạp Demo bước 6 | Trường có người, chưa lớp, 8 bài chờ duyệt Công khai | |
| P2 | Thẻ **"Hướng dẫn diễn tập"** theo vai | Việc cần làm theo vai (đã theo 3.2); tick nhớ trên máy; tắt được | |
| P3 | Tuần 0: Học vụ duyệt bài (ba quyết định), dựng giáo trình Level › Unit có định mức, set dùng chung; Vận hành nhập giáo viên, học sinh, lập 2 lớp, lịch theo giai đoạn, xếp học sinh ở mục Học sinh | Không phải gõ địa chỉ, không ngõ cụt | |
| P4 | Tuần 1: giáo viên chuẩn bị buổi ba nhóm, chọn Live Course, dạy một lối, học sinh vào bằng mã + chọn tên, điểm danh ba biểu tượng, tick xong lesson, chốt buổi | Liền mạch | |
| P5 | Tuần 2: một buổi nghỉ; dạy thay 3 ngày; một buổi quên chốt (nhắc → ghi bù); một lesson dạy dở | Gợi ý tiếp tục lesson dở ở buổi sau | |
| P6 | Tuần 3: lớp sắp hết bài; chuyển 1 em có ngày hiệu lực (giáo viên đăng ký, Vận hành duyệt); bảo lưu 1 em; đổi chủ nhiệm | Như K3, K5, Q11, D3 | |
| P7 | Cuối: mỗi vai xem Hành trình, hồ sơ học sinh, nhật ký, trang giáo viên | Đủ dữ liệu, đúng quyền | |
| P8 | **Chấm lại 4 vai** | Ghi điểm; đạt mục tiêu thì duyệt mốc 12 | |

## N. Phần nền mốc 11 còn đúng
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| N1 | Bài "Của tôi" sửa ở trình duyệt 1, mở ở trình duyệt 2 | Thấy ngay; trình duyệt 2 bị khóa sửa | |
| N2 | Tắt mạng khi soạn, sửa, bật lại | Không mất thay đổi | |
| N3 | `#/dua-len` | Lên "Của tôi"; lần hai báo "Đã có" | |
| N4 | Đồng ý của phụ huynh: ghi không bằng chứng | Không lưu được; có bằng chứng thì lưu; giáo viên chỉ thấy có / không | |
| N5 | Nhật ký truy cập: xếp lớp, chuyển lớp, xem hồ sơ học sinh | Có dòng ở nhật ký của Vận hành | |
| N6 | Cách ly: `gv-b`, `qt-b` dán link lớp / học sinh / tệp của trường A | Bị chặn; Thư viện Công khai và giáo trình thì xem được | |
| N7 | `npm run van-hanh -- sao-luu`, sửa dữ liệu A, `khoi-phuc` | Về như lúc sao lưu; trường B không đổi | |
| N8 | Không đăng nhập: tạo bài, Dạy, Trình chiếu; tắt máy chủ | App vẫn dùng bình thường | |

## M. Dùng thử thật (khoảng 30 phút)
1. Dựng một trường từ Excel (1 lớp thật, 10 học sinh, lịch 2 buổi / tuần, hai giai đoạn).
2. Học vụ dựng giáo trình 2 Unit có định mức từ bài đã duyệt; gắn vào lớp.
3. Giáo viên chuẩn bị buổi, chọn Live Course, bắt đầu; 2–3 điện thoại vào bằng QR / mã buổi + chọn tên; đo thời gian.
4. Ghi chỗ vướng vào "Thảo luận chưa chốt".

## Lỗi đã biết ở `0.12.41` (đừng ghi lại, chờ sửa)
- Chờ duyệt (Q6, B2): khung xem trước bài giảng báo "Không tìm thấy course"; bấm "Xem trước toàn màn hình" để xem.
- Chuẩn bị buổi (Q16): cột phải (tiến độ Unit, ghi chú chuẩn bị) bị cắt mép phải ở màn rộng 1280.
- Gán lớp, Chuyển lớp: danh sách tên còn dấu chấm đầu dòng.
- Chi tiết tài nguyên, Học vụ: thẻ "Thao tác" trống.
- Giáo trình, đang chọn một Unit: các nút của hàng lesson xuống dòng không đều.
- Hộp chọn từ giáo trình: lesson đã dạy vẫn ghi "Chưa chiếu" kèm "Để buổi sau"; "Thêm vào buổi" bấm được khi đã chọn 0 mục.

## Lỗi tìm thấy
- Ghi mã mục (ví dụ Q14), thao tác, kết quả thấy, kết quả mong đợi, ảnh chụp càng tốt.

## Chưa có ở mốc 12 (đừng tính là lỗi)
- Live Course / Live Quiz thật (mốc 14): ở mốc 12 chỉ có vào buổi bằng mã + chọn tên; Live Quiz không tự ghi có mặt.
- Khung trình chiếu, công cụ dạy (mốc 13); nhận xét, báo cáo, cảnh báo sớm tự tính (mốc 15); phụ đạo (mốc 16).
- Portfolio trong hồ sơ học sinh.
- Gửi email thật, đăng nhập Google, Cloudflare thật.
- Các tự quyết `0.12.1`–`0.12.39` còn chờ duyệt: ghi ở `nhat-ky/LICH-SU.md`. Gặp chỗ lệch thì ghi vào "Lỗi tìm thấy" kèm mã mục.
