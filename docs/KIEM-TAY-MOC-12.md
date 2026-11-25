# Kế hoạch kiểm tay mốc 12 (bản `0.12.21`)

> Mục đích: người dùng tự kiểm những gì test tự động không thấy được (cảm giác dùng, bố cục, thao tác thật trên hai trình duyệt, in thẻ, webcam). Ghi vào cột "Kết quả": Đạt / Lỗi (kèm mô tả) / Không rõ.
> Gồm cả **phần nền mốc 11 còn đúng** (C2 của kế hoạch mốc 12: mục A, E, G, H, I, J, L của `KIEM-TAY-MOC-11.md`), viết lại theo vai trò bản 3.0 ở mục N dưới đây.
> Chạy được trên máy sau `git clone`, **không cần Cloudflare** (Cloudflare thật dời theo C4).
> Nguồn: `DE-XUAT-KE-HOACH-MOC-12.md` (tiêu chí từng đợt), `DE-XUAT-SUA-UX-BON-VAI.md` (S0–S5, kịch bản và mục tiêu điểm), `SPEC.md` bản 3.1 §9.2, §11.3–11.6, §15, §16.0; `KIEN-TRUC.md` mục 12.
> Bản này thay bản `0.12.14`: giao diện vận hành đã đổi nhiều (menu theo vai, Trang lớp, Hành trình, một lối dạy, Admin chi tiết). Mục A–H giữ mã cũ nhưng viết lại theo luồng mới; mục I–P là phần thêm từ `0.12.15`–`0.12.21`.

## 0. Chuẩn bị
1. `npm ci`
2. Cửa sổ 1: `npm run dev:server`. Muốn làm từ trắng: tắt máy chủ, xóa `.wrangler/state`.
3. Cửa sổ 2, **chọn một trong hai** (mật khẩu chung `matkhau123`):
   - **Dữ liệu thử nhỏ** `npm run seed:server`: Admin `admin@thu.local`; Học vụ `hocvu@thu.local`; Trường Thử A: `qt-a@thu.local` (Điều hành), `gv-a@thu.local` (giáo viên, chủ nhiệm 3A); Trường B: tương tự `-b`. Lớp 3A: 5 học sinh, PIN `1234`, `2345`, `3456`, `4567`, `5678`. Dùng cho mục A–H, N.
   - **Dữ liệu Demo** (kể chuyện trường Hoa Sen, tài khoản `@demo.local`): ở màn đăng nhập bấm "Demo tổng" (hoặc `npm run demo -- tong`; từng bước `npm run demo -- buoc N`). Có 4 giáo viên, 3 lớp (3A, 3B, 4A, mỗi lớp 8 học sinh), thư viện 18 bài Starters + 6 Movers, 2 giáo trình, lịch tới +6 tuần, các buổi đã qua đã dạy (riêng buổi gần nhất của 3A chưa ghi sổ để thử ghi bù), 4A sắp hết bài. Ở màn đăng nhập mỗi tài khoản demo có nút **Vào** (bấm là đăng nhập). Dùng cho mục I–P. **Bước 6 "Diễn tập học kỳ thu nhỏ"** là trường trống để tự làm từ đầu (mục P).
   - Học sinh không còn mã lớp: vào bằng **mã buổi** khi giáo viên bắt đầu buổi.
4. Cửa sổ 3: `npm run dev`, mở địa chỉ app. Đối chiếu số bản `0.12.21` ở thanh trên.
5. Chuẩn bị: hai trình duyệt (hoặc một thường + một ẩn danh); tệp Excel học sinh (cột Họ tên, Ngày sinh, Phụ huynh, Điện thoại, Lớp; thêm một dòng trùng họ tên + ngày sinh); tệp Excel lịch lớp (tải tệp mẫu ở thẻ "Nhập từ Excel"); một zip Storyline thật; một PDF; webcam; máy in hoặc "In ra PDF"; cửa sổ hẹp (đặt chiều rộng ≈ 400 px) để thử bản điện thoại.
6. Khi nạp lại dữ liệu hoặc đổi tài khoản giữa chừng: dùng cửa sổ ẩn danh hoặc nạp lại trang (app chỉ giữ một tài khoản mỗi phiên).

## A. Vai trò, menu và màn Hệ thống (đợt 1, S0, S4)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| A1 | Đăng nhập lần lượt `gv-a`, `qt-a`, `hocvu`, `admin`; bấm logo | Vào đúng trang đầu: giáo viên → Hôm nay; Điều hành → Tổng quan trường; Học vụ → Chờ duyệt; Admin → Hệ thống. Logo luôn về đúng trang đầu của vai. Menu trái khác nhau theo vai, mục đang mở được tô | |
| A2 | `admin`, `#/he-thong`: bật công tắc Học vụ cho `qt-a`; "Sửa trường" thêm trường B | `qt-a` giữ hai vai; đăng nhập lại thấy lối Học vụ và Điều hành cả A, B (có bộ chọn trường) | |
| A3 | "Mời người quản": một link gom Học vụ + Điều hành hai trường; mở link ở cửa sổ ẩn danh | Đặt mật khẩu xong có đủ vai | |
| A4 | Gỡ người Điều hành cuối của một trường; gỡ vai Học vụ | Gỡ Điều hành cuối: bị chặn, báo rõ. Gỡ Học vụ: có hỏi lại | |
| A5 | `admin`, `hocvu` thử mở trang lớp / hồ sơ học sinh của trường A | Không xem được (K4); trang báo "không có quyền" kèm nút **Về trang đầu** và **Quay lại** | |
| A6 | Sai mật khẩu 5 lần; "Máy dùng chung"; đổi mật khẩu ở máy 1 thì máy 2 bị đăng xuất (nền mốc 11, mục A) | Như mốc 11 | |
| A7 | Đã đăng nhập, gõ địa chỉ gốc `/` | Về trang đầu theo vai, không rơi vào danh sách bài | |

## B. Thư viện chung, Của tôi, luồng duyệt (đợt 2, S0, S1b)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| B1 | `gv-a` tạo bài (danh sách bài soạn ở menu "Của tôi (soạn bài)", `#/soan`), Nơi lưu "Của tôi"; "Trình duyệt" | Bài khóa nội dung, trạng thái "Chờ duyệt"; "Rút lại" mở khóa | |
| B2 | `hocvu` mở Chờ duyệt: ô số, lọc loại / người soạn, xem trước bài ngay trong màn; "Đề nghị sửa" không ghi chú | Không gửi được; có ghi chú thì gửi được | |
| B3 | `gv-a` thấy ghi chú, sửa, "Trình lại"; `hocvu` "Duyệt" | Bài vào Thư viện chung | |
| B4 | `gv-b` (trường khác) mở Thư viện chung (dạng thẻ; tìm, lọc loại / khối / chủ đề) | Thấy bài vừa duyệt. Bài của người khác chỉ có **Xem** và **Nhân bản về Của tôi** (bản sao nháp); không có Mở / Bản mới | |
| B5 | `gv-a` "Bản mới" từ bài đã duyệt (chỉ chủ bài mới có), sửa, trình, `hocvu` duyệt | Thư viện dùng bản mới; bản cũ vẫn mở được | |
| B6 | "Tệp và link": thêm một link, tải một PDF, một zip Storyline; trình duyệt | Mở bằng trình xem của trình duyệt; Storyline chạy trong khung. Học vụ / Admin tải lên thì vào thẳng thư viện, đã duyệt | |
| B7 | "Của lớp" ở Trang lớp (tab "Tệp của lớp") của `gv-a`: thêm tệp | `qt-a` thấy ở trang lớp; `gv-b` không thấy | |
| B8 | `hocvu` "Gỡ…" một bài đã duyệt: trước khi gỡ có hiện "đang dùng ở N lớp, M giáo trình" | Bài về Đề nghị sửa kèm ghi chú, không mất | |
| B9 | `hocvu` "Sửa mô tả" một bài (khối, chủ đề, thời lượng, mô tả) | Thẻ thư viện đổi theo; lọc theo khối / chủ đề đúng | |

## C. Giáo trình (đợt 3, S1b, S2b)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| C1 | `hocvu` tạo giáo trình, 3 unit, gắn bài bằng **"Chọn bài…"** (chọn nhiều, xem trước); đặt mốc giữa kỳ sau unit 2 | Lesson hiện "Lesson n · tên"; dòng mốc đứt nét | |
| C2 | `gv-a` mở Giáo trình | Chỉ xem; không có nút sửa | |
| C3 | Gỡ một bài khỏi thư viện (B8) rồi xem giáo trình | Lesson báo "Thiếu bài" | |
| C4 | Đặt một lesson **2 buổi** (số buổi 1–10), gán giáo trình cho lớp | Lịch lớp có đủ 2 buổi cho lesson đó; nhánh lặp bài theo số buổi | |
| C5 | Gán giáo trình **ngắn hơn lịch** cho lớp | Hỏi đổi các buổi trống sang "Ôn tập" | |
| C6 | Trang đầu Học vụ | Có khối "Giáo trình đang chạy" (lớp nào, tiến độ) và lời báo hết bài của Điều hành | |

## D. Lớp và hồ sơ học sinh (đợt 4, đợt A–F của 0.12.15, S2b)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| D1 | `qt-a` mục Nhập (`#/truong/:sid/nhap`), thẻ "Nhập từ Excel": tệp học sinh có dòng trùng | Xem trước, hỏi gộp; lưu xong in thẻ được | |
| D2 | **Lập lớp 4 bước** (thông tin → giáo trình → lịch → học sinh): lớp 4A, chủ nhiệm `gv-b` (mời `gv-b` vào trường A trước, như G1), hai giáo trình làm hai nhánh, chọn nhánh mặc định, thêm học sinh; lưu một lần | Lớp tạo xong, in được thẻ PIN; bảng lớp có sĩ số, chủ nhiệm, giáo trình, tiến độ buổi, chuyên cần 4 tuần, trạng thái | |
| D3 | Đổi chủ nhiệm 4A sang `gv-a` (ô ở Cài đặt lớp; thử bấm ngay khi trang vừa mở) | Ô khóa tới khi lớp tải xong; hộp hỏi nêu "giáo viên cũ mất quyền ngay"; `gv-b` tải lại không còn lớp | |
| D4 | Chuyển học sinh sang lớp khác: một em, rồi **chọn nhiều** ở bảng học sinh của trường | Hồ sơ, PIN đi theo | |
| D5 | In thẻ (cả lớp, một em, và nhiều em đã chọn) | QR chứa trường + mã học sinh, **không có PIN, không có mã lớp** (P6). Thẻ in theo danh sách chọn cấp PIN mới | |
| D6 | "Lưu trữ lớp…" rồi "Mở lại lớp"; xóa lớp (ở **Cài đặt lớp**) | Lớp lưu trữ chỉ xem; mở lại ghi được; xóa phải hỏi xác nhận | |
| D7 | Hồ sơ học sinh `#/truong/:sid/hs/:stid` (Điều hành, rồi giáo viên chủ nhiệm) | Hai cột: trái hồ sơ (Điều hành sửa được, giáo viên chỉ thẻ thông tin); phải các tab Tổng quan, Chuyên cần, Học tập (điểm, bài về nhà, **sản phẩm**), Ghi chú (thêm nhanh, chỉ thêm không sửa), Lớp | |
| D8 | Bảng học sinh của trường: lọc lớp / khối / tình trạng; xuất CSV; `gv-a` mở "Học sinh của tôi" (`#/hoc-sinh`) | Lọc đúng; CSV mở được; `#/hoc-sinh` ra bảng của giáo viên (không bị nhầm sang màn học sinh `#/hoc`) | |

## E. Lịch, buổi tự sinh, dạy thay (đợt 5, S2a, S2b)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| E1 | `qt-a` Trang lớp 3A, lịch tuần: 2 dòng (Thứ 2, Thứ 5), mỗi dòng một nhánh | Hành trình / Buổi học hiện đủ buổi trong khoảng ngày, lesson theo từng nhánh | |
| E2 | Nghỉ một buổi (có hỏi) | Bài của buổi đó dời sang buổi sau cùng nhánh; khôi phục thì về như cũ | |
| E3 | **Xếp dạy thay theo khoảng ngày** (trang giáo viên, hoặc ngăn buổi): chọn `gv-b` (đã mời vào trường A); thử "gợi ý người rảnh" | `gv-b` thấy các buổi trong khoảng ở Hôm nay; 3 ngày sau buổi thì mất quyền | |
| E4 | "Nhập lịch lớp từ Excel" (tệp mẫu, thêm một dòng sai thứ) | Lỗi theo dòng; sửa xong nhập được | |
| E5 | `gv-a` ở Trang lớp: đổi lesson một buổi; "Đổi bài" | Đổi được; Điều hành thấy. Chưa có hộp "dời buổi sau / giữ" (tự quyết, không tính lỗi) | |
| E6 | Lịch tuần của trường (Điều hành) | Mỗi buổi có tên giáo viên; lọc theo giáo viên; **trùng giờ** được đánh dấu | |
| E7 | Lưới "Lịch và giao bài" (lớp × 4 tuần): chọn nhiều buổi, đặt lesson, cho nghỉ | Áp được cho cả nhóm; ô hết bài tô cam | |

## F. Vào buổi bằng mã buổi (đợt 6, S1c)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| F1 | `gv-a` bắt đầu buổi 3A (ở Hôm nay) | Hiện mã buổi 6 số + QR | |
| F2 | Điện thoại / trình duyệt 2: `#/hoc`, nhập mã buổi, chọn tên, PIN | Vào được dưới 30 giây; màn chờ hiện "Đang học: <bài>"; Điều hành thấy học sinh có mặt | |
| F3 | Quét QR trên màn giáo viên rồi "Quét thẻ" của học sinh | Vào thẳng bước PIN | |
| F4 | Kết thúc buổi; học sinh nhập lại mã cũ | Báo mã sai | |
| F5 | Sai PIN 5 lần | Khóa 1 phút | |
| F6 | Học sinh đã vào buổi: ô dán link sản phẩm (mục L) | Gửi được link `http(s)`, link khác bị từ chối | |

## G. Hôm nay và lịch tuần (đợt 7, đợt E của 0.12.15)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| G1 | Mời `gv-a` làm giáo viên trường B, B lập lịch cho lớp có `gv-a` chủ nhiệm hôm nay | Hôm nay của `gv-a` có buổi của cả A và B, sắp theo giờ | |
| G2 | **Bắt đầu buổi** từ Hôm nay | Một bấm: mở thẳng mục đầu toàn màn (mục J); mã + QR ở góc | |
| G3 | Lịch tuần: tuần trước / này / sau; cửa sổ hẹp | Không vỡ bố cục, máy hẹp xếp một cột | |
| G4 | Dải số đầu trang và Việc tồn | Dải số (buổi hôm nay, đang dạy, chưa chốt, bài cần sửa, tuần này) đúng; Việc tồn có loại + nút xử lý mở thẳng buổi | |
| G5 | Việc tồn: bài bị Đề nghị sửa, buổi qua giờ chưa dạy, **lời nhắc chốt của Điều hành** | Hiện đúng; nhắc có nút "Đã xong" | |
| G6 | Buổi gần nhất của 3A (demo): "Ghi sổ bù" | Buổi thành đã dạy, có cờ "ghi bù"; **không** cấp mã vào buổi | |
| G7 | Cuối mỗi trang vận hành | Có mục "Sắp có" đóng sẵn ghi rõ mốc (13–19); không còn ô "Mốc sau" giữa luồng, không còn tab Báo cáo / Phụ đạo giả | |

## H. Chuyển dữ liệu mốc 11 (đợt 8)
Dữ liệu mốc 11 thật chỉ có nếu máy đã chạy bản `0.11.x` với `.wrangler/state` còn giữ. Có thì làm H1–H6; không có thì chỉ H1, H5 (kiểm tự động `server/test/m12-chuyen.test.ts` đã dựng dữ liệu mốc 11 và kiểm đủ). Công cụ này nằm trong khối **"Công cụ"** (đóng sẵn) ở màn Hệ thống.
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| H1 | `admin`, `#/he-thong`, mở "Công cụ", mục "Chuyển dữ liệu mốc 11", "Chuyển dữ liệu…" (hoặc `npm run van-hanh -- chuyen`) | Hỏi trước; xong báo đã sao lưu; bảng mỗi trường "trước → sau" từng loại, cột Kết quả "Khớp" | |
| H2 | Người soạn cũ mở "Của tôi" | Bài nháp cũ ở đó, mở ra đủ ảnh, âm, hiệu ứng; bài Hoàn thành cũ ở Thư viện chung | |
| H3 | Giáo trình cũ của trường | Có ở màn Giáo trình (tên trùng thì thêm tên trường); lesson trỏ đúng bài | |
| H4 | Mẫu của trường, Take note cũ | Thành "Mẫu của tôi" của chủ mẫu; Take note còn | |
| H5 | Bấm "Chuyển dữ liệu…" lần hai | Không sao lưu lại, không tạo bản trùng, bảng không đổi | |
| H6 | Khôi phục trường từ bản sao lưu ghi ở H1 (`npm run van-hanh -- khoi-phuc <trường> <tệp>`) | Khôi phục được; trường chạy bình thường | |

## I. Trang lớp và Hành trình (0.12.15 C, 0.12.17 S1a)
Dùng dữ liệu Demo. Đăng nhập Điều hành rồi giáo viên chủ nhiệm 3A.
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| I1 | Mở Trang lớp 3A (`#/truong/:sid/lop/:cid`) | Các tab: **Hành trình** (đầu tiên), Tổng quan, Học sinh, Sổ điểm, Tệp của lớp, Đồng ý, Báo cáo (Sắp có), Cài đặt lớp (chỉ Điều hành) | |
| I2 | Tab Hành trình | Theo tuần, tự cuộn về tuần này; lọc "chỉ buổi chưa ghi sổ" hoạt động; thẻ buổi có có mặt, bài về nhà, điểm TB, số sản phẩm | |
| I3 | Tab Tổng quan | Ô số, buổi kế, tiến độ từng nhánh, học sinh cần chú ý (ngưỡng tạm: chuyên cần < 80%, bài về nhà < 60%, điểm TB < 5) | |
| I4 | Bấm một buổi → ngăn **Trước buổi**: thêm tài nguyên (bộ chọn: Thư viện / Của tôi / Của lớp / Link; tìm, lọc, xem trước, chọn nhiều), sắp thứ tự, bỏ (có hỏi), ghi chú chuẩn bị | Lưu được; mở lại vẫn còn | |
| I5 | Ngăn **Sau buổi**: sửa điểm danh tay, "đánh dấu còn lại có mặt", bài về nhà từng em, điểm buổi kiểm tra (thang 10), ghi chú nhanh | Lưu được; Sổ điểm và hồ sơ em cập nhật theo | |
| I6 | Ngăn **Trong buổi** khi buổi đang dạy | Điểm danh trực tiếp tự đọc lại sau 5 giây; "Vào dạy" và "Kết thúc" hoạt động | |
| I7 | Địa chỉ `…/lop/:cid?buoi=:seid` | Mở thẳng ngăn của buổi đó | |
| I8 | Lớp 4A demo (sắp hết bài) | Huy hiệu "Hết bài" ở Trang lớp, cảnh báo ở Tổng quan trường, ô cam ở lưới giao bài | |

## J. Một lối dạy (0.12.17 S1c)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| J1 | Từ Hôm nay hoặc ngăn buổi bấm **"Bắt đầu buổi"** | Buổi bắt đầu và mở thẳng mục đầu **toàn màn** (`#/day/…`); không qua màn trung gian | |
| J2 | Thanh buổi | Có mục của buổi (đổi qua lại), "Đã vào n", mã buổi + QR ở góc | |
| J3 | Mở PDF / video / link / tệp của lớp trong buổi | Hiện trong khung xem của trình duyệt | |
| J4 | Bấm **Kết thúc** | Về ngăn buổi, tab Sau buổi (không về màn trống) | |
| J5 | Màn học sinh trong lúc giáo viên đổi mục | Màn chờ đổi "Đang học: <bài>" theo mục hiện tại | |

## K. Điều hành theo ngày và theo người (0.12.17 S2a)
Đăng nhập Điều hành Hoa Sen.
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| K1 | Tổng quan trường, khối "Hôm nay" | Đang dạy, sắp tới, buổi quá giờ chưa chốt, dạy thay hôm nay | |
| K2 | Buổi quá giờ: "Nhắc giáo viên chốt" | Giáo viên (người dạy của buổi) thấy lời nhắc ở Việc tồn | |
| K3 | Cảnh báo hết bài: "Báo Học vụ"; "Đổi sang Ôn tập" | Học vụ thấy lời báo ở trang đầu (chỉ tên lớp, số đếm, không dữ liệu học sinh); Ôn tập đổi được | |
| K4 | Trang giáo viên `#/truong/:sid/giao-vien/:uid` | Thấy lịch, lớp, buổi của giáo viên; có "Xếp dạy thay" | |
| K5 | Học vụ gán giáo trình tiếp cho lớp đã báo hết bài | Lớp hết cảnh báo | |
| K6 | Nhật ký truy cập của Điều hành | Viết bằng lời (không còn mã thô, không lặp danh từ); lượt trùng trong 10 phút gộp; lọc theo người / ngày / tên | |

## L. Sản phẩm học sinh (0.12.17 S3)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| L1 | Ngăn Sau buổi, ô dán "tên em – link" nhiều dòng; bấm "Xem trước" **ngay khi trang vừa mở** | Dòng khớp tên không dấu; dòng chưa khớp sửa tay được (danh sách lớp tải sau vẫn khớp lại) | |
| L2 | Lưu | Danh sách sản phẩm hiện ở buổi; bỏ từng cái có hỏi; thẻ buổi cập nhật số sản phẩm | |
| L3 | Hồ sơ em, tab Học tập | Có danh sách sản phẩm | |
| L4 | Dán dòng có link không phải `http(s)` | Bị từ chối, báo rõ | |
| L5 | Học sinh tự gửi link từ màn vào buổi (F6) | Giáo viên thấy ngay ở Sau buổi | |

## O. Admin chi tiết (0.12.17 S4, SPEC §15)
Đăng nhập `admin`.
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| O1 | `#/he-thong/truong` | Bảng mỗi trường: số lớp, giáo viên, học sinh, buổi tuần này, người Điều hành; **không** có dữ liệu học sinh | |
| O2 | Tạo trường kèm mời Điều hành trong một bước | Có trường và lời mời chờ; số "lời mời chờ" ở ô số đếm đúng (kể cả lời mời Điều hành) | |
| O3 | Đổi tên, **khóa**, lưu trữ, mở lại trường (đều có hỏi) | Trường khóa / lưu trữ: thành viên vào báo bị chặn (423), dữ liệu giữ; mở lại thì vào lại được; trường lưu trữ ẩn khỏi bảng mặc định | |
| O4 | `#/he-thong/tai-khoan` | Tìm theo email / tên (kể cả giáo viên); thấy trường, vai, lần đăng nhập cuối | |
| O5 | Tạo liên kết đặt lại mật khẩu cho một tài khoản; mở ở cửa sổ ẩn danh (`#/dat-lai/:token`) | Đặt được mật khẩu; dùng lại link lần hai bị từ chối; link hết hạn sau 3 ngày | |
| O6 | Khóa / mở khóa một tài khoản | Khóa thì không đăng nhập được; đặt lại mật khẩu xong vẫn khóa tới khi mở | |
| O7 | `#/he-thong/nhat-ky` | Có dòng cho: cấp / gỡ vai, tạo / đổi tên / khóa / lưu trữ trường, đặt lại mật khẩu, khóa tài khoản | |
| O8 | Menu Admin | Có Chờ duyệt, Thư viện, Giáo trình (Admin tự duyệt / xem được) | |

## P. Diễn tập học kỳ thu nhỏ (0.12.17 S5)
Mục tiêu chấm điểm: GV ≥ 7.5, ĐH ≥ 7.5, HV ≥ 7.0, Admin ≥ 7.0 (bản `0.12.16` được chấm 4.4 / 5.5 / 4.8 / 3.1).
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| P1 | Nạp **Demo bước 6** ("Diễn tập học kỳ thu nhỏ", nút ở khung demo) | Trường có người, chưa lớp, 8 bài chờ duyệt | |
| P2 | Thẻ **"Hướng dẫn diễn tập"** theo vai ở mọi màn | Hiện việc cần làm theo vai; tick nhớ trên máy; tắt được | |
| P3 | Tuần 0: Admin tạo trường + mời Điều hành, bật Học vụ; Học vụ dựng giáo trình 8 lesson (có 1 lesson 2 buổi) và duyệt 2 bài; Điều hành nhập giáo viên, học sinh từ Excel, lập 2 lớp, lịch, in thẻ | Không phải gõ địa chỉ, không ngõ cụt | |
| P4 | Tuần 1: giáo viên chuẩn bị buổi, dạy một lối, học sinh vào bằng mã, ghi sổ, chốt; dán sản phẩm | Liền mạch | |
| P5 | Tuần 2: một buổi nghỉ (bài dời); giáo viên nghỉ 3 ngày (dạy thay theo khoảng); một buổi quên chốt (nhắc → ghi bù) | Xử lý được ngay tại chỗ | |
| P6 | Tuần 3: lớp sắp hết bài (Điều hành báo → Học vụ gán tiếp); chuyển 1 em; đổi chủ nhiệm | Như K3, K5, D3, D4 | |
| P7 | Cuối: mỗi vai xem lại Hành trình lớp, hồ sơ học sinh, nhật ký, trang giáo viên | Đủ dữ liệu, đúng quyền | |
| P8 | **Chấm lại 4 vai** theo cách đã chấm ở phiên 47 | Ghi điểm từng vai vào "Lỗi tìm thấy" / nhận xét; đạt mục tiêu thì duyệt mốc 12 | |

## N. Phần nền mốc 11 còn đúng (C2)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| N1 | Bài "Của tôi" sửa ở trình duyệt 1, mở ở trình duyệt 2 (mốc 11 E) | Thấy ngay; trình duyệt 2 bị khóa sửa khi trình duyệt 1 đang sửa | |
| N2 | Tắt mạng khi soạn, sửa vài chỗ, bật lại (mốc 11 E-mạng) | Không mất thay đổi; gửi lên khi có mạng | |
| N3 | Đưa dữ liệu trên máy lên tài khoản (`#/dua-len`, mốc 11 G) | Course, Take note, Mẫu của tôi lên "Của tôi"; lần hai báo "Đã có" | |
| N4 | Đồng ý của phụ huynh (mốc 11 H): `qt-a` ghi không bằng chứng | Không lưu được; có bằng chứng thì lưu; `gv-a` chỉ thấy có / không | |
| N5 | Nhật ký truy cập: in thẻ, đặt lại PIN, xóa, xem hồ sơ học sinh | Có dòng ở nhật ký của Điều hành (viết bằng lời, xem K6) | |
| N6 | Cách ly (mốc 11 I): `gv-b`, `qt-b` dán link lớp / học sinh / tệp "Của lớp" của trường A | Bị chặn. Thư viện chung và giáo trình thì xem được (ngoại lệ đúng) | |
| N7 | Sao lưu / khôi phục (mốc 11 J): `npm run van-hanh -- sao-luu`, sửa dữ liệu A, `khoi-phuc` | Về như lúc sao lưu; trường B không đổi; ảnh, âm còn | |
| N8 | Không đăng nhập (mốc 11 L): tạo bài, Dạy, Trình chiếu; tắt máy chủ | App vẫn dùng bình thường | |

## M. Dùng thử thật (khoảng 30 phút)
1. Dựng một trường từ Excel (1 lớp thật, 10 học sinh, lịch 2 buổi / tuần); in thẻ.
2. Học vụ dựng giáo trình 2 unit từ bài đã duyệt; gắn vào lớp.
3. Giáo viên mở Hôm nay, bắt đầu buổi; 2–3 điện thoại vào bằng QR / mã buổi + PIN; đo thời gian.
4. Ghi chỗ vướng, thao tác thừa vào "Thảo luận chưa chốt".

## Lỗi tìm thấy
- Ghi mã mục (ví dụ E2), thao tác, kết quả thấy, kết quả mong đợi, ảnh chụp càng tốt.

## Chưa có ở mốc 12 (đừng tính là lỗi)
- Khung trình chiếu, công cụ dạy (mốc 13); bảng điều khiển buổi thời gian thực, chia nhóm (mốc 14); nhận xét, báo cáo, cảnh báo sớm tự tính (mốc 15); phụ đạo (mốc 16). Các ô này nằm trong "Sắp có" và chưa bấm được.
- Học sinh vào buổi rồi chỉ thấy "Em đã vào buổi" và "Đang học: <bài>" (T3).
- Thẻ thư viện chưa có ảnh bìa từ slide đầu (hiện loại mục); thư viện chưa nhận ảnh (ảnh dùng ở "Tệp của lớp").
- "Đổi bài" ở thẻ buổi chưa có hộp "dời buổi sau / giữ".
- Gửi email thật, đăng nhập Google, Cloudflare thật.
- Các tự quyết `0.12.1`–`0.12.17` còn chờ duyệt: ghi ở `nhat-ky/LICH-SU.md` các mục "Đợt 0.12.x". Gặp chỗ lệch với tự quyết thì ghi vào "Lỗi tìm thấy" kèm mã mục.
