# Kế hoạch kiểm tay mốc 12 (bản `0.12.13`)

> Mục đích: người dùng tự kiểm những gì test tự động không thấy được (cảm giác dùng, bố cục, thao tác thật trên hai trình duyệt, in thẻ, webcam). Ghi vào cột "Kết quả": Đạt / Lỗi (kèm mô tả) / Không rõ.
> Gồm cả **phần nền mốc 11 còn đúng** (C2 của kế hoạch mốc 12: mục A, E, G, H, I, J, L của `KIEM-TAY-MOC-11.md`), viết lại theo vai trò bản 3.0 ở mục N dưới đây.
> Chạy được trên máy sau `git clone`, **không cần Cloudflare** (Cloudflare thật dời theo C4).
> Nguồn: `DE-XUAT-KE-HOACH-MOC-12.md` (tiêu chí từng đợt), `SPEC.md` bản 3.0 §11.3–11.6, §15, §16.0; `KIEN-TRUC.md` mục 12.

## 0. Chuẩn bị
1. `npm ci`
2. Cửa sổ 1: `npm run dev:server`. Muốn làm từ trắng: tắt máy chủ, xóa `.wrangler/state`.
3. Cửa sổ 2: `npm run seed:server`. Dữ liệu có sẵn (mật khẩu chung `matkhau123`):
   - Admin `admin@thu.local`; Học vụ `hocvu@thu.local`.
   - Trường Thử A: `qt-a@thu.local` (Điều hành), `gv-a@thu.local` (giáo viên, chủ nhiệm 3A). Trường B: tương tự `-b`.
   - Lớp 3A: 5 học sinh, PIN `1234`, `2345`, `3456`, `4567`, `5678`. Không còn mã lớp: học sinh vào bằng **mã buổi** khi giáo viên bắt đầu buổi.
4. Cửa sổ 3: `npm run dev`, mở địa chỉ app. Đối chiếu số bản `0.12.13` ở thanh trên.
5. Chuẩn bị: hai trình duyệt (hoặc một thường + một ẩn danh); tệp Excel học sinh (cột Họ tên, Ngày sinh, Phụ huynh, Điện thoại, Lớp; thêm một dòng trùng họ tên + ngày sinh); tệp Excel lịch lớp (tải tệp mẫu ở thẻ "Nhập từ Excel"); một zip Storyline thật; một PDF; webcam; máy in hoặc "In ra PDF".

## A. Vai trò và màn Hệ thống (đợt 1)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| A1 | Đăng nhập lần lượt `gv-a`, `qt-a`, `hocvu`, `admin` | Vào đúng trang đầu: giáo viên → Hôm nay; Điều hành → trường; Học vụ → Chờ duyệt; Admin → Hệ thống | |
| A2 | `admin`, `#/he-thong`: bật công tắc Học vụ cho `qt-a`; "Sửa trường" thêm trường B | `qt-a` giữ hai vai; đăng nhập lại thấy lối Học vụ và Điều hành cả A, B | |
| A3 | "Mời người quản": một link gom Học vụ + Điều hành hai trường; mở link ở cửa sổ ẩn danh | Đặt mật khẩu xong có đủ vai | |
| A4 | Gỡ người Điều hành cuối của một trường | Bị chặn, báo rõ | |
| A5 | `admin`, `hocvu` thử mở trang lớp / hồ sơ học sinh của trường A | Không xem được (K4) | |
| A6 | Sai mật khẩu 5 lần; "Máy dùng chung"; đổi mật khẩu ở máy 1 thì máy 2 bị đăng xuất (nền mốc 11, mục A) | Như mốc 11 | |

## B. Thư viện chung, Của tôi, luồng duyệt (đợt 2)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| B1 | `gv-a` tạo bài, Nơi lưu "Của tôi"; "Trình duyệt" | Bài khóa nội dung, trạng thái "Chờ duyệt"; "Rút lại" mở khóa | |
| B2 | `hocvu` mở Chờ duyệt, xem bài (chỉ đọc), "Đề nghị sửa" không ghi chú | Không gửi được; có ghi chú thì gửi được | |
| B3 | `gv-a` thấy ghi chú, sửa, "Trình lại"; `hocvu` "Duyệt" | Bài vào Thư viện chung | |
| B4 | `gv-b` (trường khác) mở Thư viện chung | Thấy bài vừa duyệt, Dạy / Xem được; không sửa được | |
| B5 | `gv-a` "Bản mới" từ bài đã duyệt, sửa, trình, `hocvu` duyệt | Thư viện dùng bản mới; bản cũ vẫn mở được | |
| B6 | "Tệp và link": thêm một link, tải một PDF, một zip Storyline; trình duyệt | Mở bằng trình xem của trình duyệt; Storyline chạy trong khung | |
| B7 | "Của lớp" ở thẻ lớp của `gv-a`: thêm tệp | `qt-a` thấy ở trang lớp; `gv-b` không thấy | |
| B8 | `hocvu` "Gỡ…" một bài đã duyệt | Bài về Đề nghị sửa kèm ghi chú, không mất | |

## C. Giáo trình (đợt 3)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| C1 | `hocvu` tạo giáo trình, 3 unit, gắn bài đã duyệt; đặt mốc giữa kỳ sau unit 2 | Lesson hiện "Lesson n · tên"; dòng mốc đứt nét | |
| C2 | `gv-a` mở Giáo trình | Chỉ xem; không có nút sửa | |
| C3 | Gỡ một bài khỏi thư viện (B8) rồi xem giáo trình | Lesson báo "Thiếu bài" | |

## D. Lớp và hồ sơ học sinh (đợt 4)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| D1 | `qt-a` thẻ "Nhập từ Excel": tệp học sinh có dòng trùng | Xem trước, hỏi gộp; lưu xong in thẻ được | |
| D2 | Lập lớp 4A, chọn chủ nhiệm `gv-b` (mời `gv-b` vào trường A trước, như G1), thêm hai giáo trình làm hai nhánh, chọn nhánh mặc định | Bảng lớp có cột Chủ nhiệm, Trạng thái | |
| D3 | Đổi chủ nhiệm 4A sang `gv-a` | Hỏi trước, báo `gv-b` mất quyền; `gv-b` tải lại không còn lớp | |
| D4 | Chuyển một học sinh từ 3A sang 4A | Hồ sơ, PIN đi theo | |
| D5 | In thẻ (cả lớp và một em) | QR chứa trường + mã học sinh, **không có PIN, không có mã lớp** (P6) | |
| D6 | "Lưu trữ lớp…" rồi "Mở lại lớp" | Lớp lưu trữ chỉ xem; mở lại ghi được | |

## E. Lịch, buổi tự sinh, dạy thay (đợt 5)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| E1 | `qt-a` trang lớp 3A, "Lịch tuần": 2 dòng (Thứ 2, Thứ 5), mỗi dòng một nhánh | "Buổi học" hiện đủ buổi trong khoảng ngày, lesson theo từng nhánh | |
| E2 | Nghỉ một buổi (có hỏi) | Bài của buổi đó dời sang buổi sau cùng nhánh; khôi phục thì về như cũ | |
| E3 | Chọn `gv-b` dạy thay một buổi (đã mời vào trường A) | `gv-b` thấy buổi đó ở Hôm nay; 3 ngày sau buổi thì mất quyền | |
| E4 | "Nhập lịch lớp từ Excel" (tệp mẫu, thêm một dòng sai thứ) | Lỗi theo dòng; sửa xong nhập được | |
| E5 | `gv-a` "Lớp của tôi" → "Buổi học": đổi lesson một buổi | Đổi được; Điều hành thấy | |

## F. Vào buổi bằng mã buổi (đợt 6)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| F1 | `gv-a` bắt đầu buổi 3A | Hiện mã buổi 6 số + QR | |
| F2 | Điện thoại / trình duyệt 2: `#/hoc`, nhập mã buổi, chọn tên, PIN | Vào được dưới 30 giây; Điều hành thấy học sinh có mặt | |
| F3 | Quét QR trên màn giáo viên rồi "Quét thẻ" của học sinh | Vào thẳng bước PIN | |
| F4 | Kết thúc buổi; học sinh nhập lại mã cũ | Báo mã sai | |
| F5 | Sai PIN 5 lần | Khóa 1 phút | |

## G. Hôm nay và lịch tuần (đợt 7)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| G1 | Mời `gv-a` làm giáo viên trường B, B lập lịch cho lớp có `gv-a` chủ nhiệm hôm nay | Hôm nay của `gv-a` có buổi của cả A và B, sắp theo giờ | |
| G2 | Bắt đầu / Kết thúc từ Hôm nay | Một bấm; mã + QR hiện ngay | |
| G3 | Lịch tuần: tuần trước / này / sau; cửa sổ hẹp | Không vỡ bố cục, máy hẹp xếp một cột | |
| G4 | Việc tồn: bài bị Đề nghị sửa, buổi qua giờ chưa dạy | Hiện đúng | |

## H. Chuyển dữ liệu mốc 11 (đợt 8)
Dữ liệu mốc 11 thật chỉ có nếu máy đã chạy bản `0.11.x` với `.wrangler/state` còn giữ. Có thì làm H1–H5; không có thì chỉ H1, H5 (kiểm tự động `server/test/m12-chuyen.test.ts` đã dựng dữ liệu mốc 11 và kiểm đủ).
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| H1 | `admin`, `#/he-thong`, mục "Chuyển dữ liệu mốc 11", "Chuyển dữ liệu…" (hoặc `npm run van-hanh -- chuyen`) | Hỏi trước; xong báo đã sao lưu; bảng mỗi trường "trước → sau" từng loại, cột Kết quả "Khớp" | |
| H2 | Người soạn cũ mở "Của tôi" | Bài nháp cũ ở đó, mở ra đủ ảnh, âm, hiệu ứng; bài Hoàn thành cũ ở Thư viện chung | |
| H3 | Giáo trình cũ của trường | Có ở màn Giáo trình (tên trùng thì thêm tên trường); lesson trỏ đúng bài | |
| H4 | Mẫu của trường, Take note cũ | Thành "Mẫu của tôi" của chủ mẫu; Take note còn | |
| H5 | Bấm "Chuyển dữ liệu…" lần hai | Không sao lưu lại, không tạo bản trùng, bảng không đổi | |
| H6 | Khôi phục trường từ bản sao lưu ghi ở H1 (`npm run van-hanh -- khoi-phuc <trường> <tệp>`) | Khôi phục được; trường chạy bình thường | |

## N. Phần nền mốc 11 còn đúng (C2)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| N1 | Bài "Của tôi" sửa ở trình duyệt 1, mở ở trình duyệt 2 (mốc 11 E) | Thấy ngay; trình duyệt 2 bị khóa sửa khi trình duyệt 1 đang sửa | |
| N2 | Tắt mạng khi soạn, sửa vài chỗ, bật lại (mốc 11 E-mạng) | Không mất thay đổi; gửi lên khi có mạng | |
| N3 | Đưa dữ liệu trên máy lên tài khoản (`#/dua-len`, mốc 11 G) | Course, Take note, Mẫu của tôi lên "Của tôi"; lần hai báo "Đã có" | |
| N4 | Đồng ý của phụ huynh (mốc 11 H): `qt-a` ghi không bằng chứng | Không lưu được; có bằng chứng thì lưu; `gv-a` chỉ thấy có / không | |
| N5 | Nhật ký truy cập: in thẻ, đặt lại PIN, xóa, xem hồ sơ học sinh | Có dòng ở nhật ký của Điều hành | |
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
- Khung trình chiếu, công cụ dạy (mốc 13); bảng điều khiển buổi, sửa điểm danh tay, chia nhóm (mốc 14); nhận xét, báo cáo, cảnh báo sớm (mốc 15); phụ đạo (mốc 16).
- Học sinh vào buổi rồi chỉ thấy "Em đã vào buổi" (T3).
- Gửi email thật, đăng nhập Google, Cloudflare thật.
