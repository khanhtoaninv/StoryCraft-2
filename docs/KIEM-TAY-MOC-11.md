# Kế hoạch kiểm tay mốc 11 (bản `0.11.9`)

> Mục đích: người dùng tự kiểm những gì test tự động không thấy được (cảm giác dùng, bố cục, thao tác thật trên hai máy / hai trình duyệt, in thẻ, webcam). Ghi vào cột "Kết quả": Đạt / Lỗi (kèm mô tả) / Không rõ.
> Trạng thái test tự động `0.11.9` (22/11/2026): đơn vị 766/766, máy chủ 71/71, trình duyệt 662/662. Mọi mục dưới đây chạy được trên máy sau `git clone`, **không cần Cloudflare** (trừ phần H).
> Nguồn: `DE-XUAT-KE-HOACH-MOC-11.md` (tiêu chí từng đợt), `VAN-HANH.md`, `KIEN-TRUC.md`.

> **Bản 3.0 (23/11/2026):** kiểm tay mốc 11 chỉ **phần nền**: mục A (đăng nhập), E (bài giảng trên máy chủ, mất mạng), G (đưa dữ liệu lên), H (đồng ý), I (cách ly trường), J (sao lưu), K, L. Các mục B, C, D (khối, lớp, giáo viên, học sinh, vào lớp) và F (Kho bài, Giáo trình) dùng vai trò và tổ chức cũ, sẽ **làm lại theo mô hình mới ở mốc 12**; kiểm nhanh được nhưng không tính là nghiệm thu mốc 11.

## 0. Chuẩn bị
1. `npm ci`
2. Cửa sổ 1: `npm run dev:server` (máy chủ `http://127.0.0.1:8787`). Muốn làm lại từ trắng: tắt máy chủ, xóa thư mục `.wrangler/state`.
3. Cửa sổ 2: `npm run seed:server` (nạp dữ liệu thử, chạy lại không tạo trùng). Dữ liệu có sẵn:
   - Mật khẩu chung `matkhau123`.
   - Quản trị hệ thống `admin@thu.local`.
   - Trường Thử A: `qt-a@thu.local` (quản trị trường), `soan-a@thu.local` (người soạn), `gv-a@thu.local` (giáo viên). Trường B: tương tự `-b`.
   - Lớp 3A: mã lớp `311111` (A) / `322222` (B); 5 học sinh, PIN `1234`, `2345`, `3456`, `4567`, `5678`.
4. Cửa sổ 3: `npm run dev`, mở địa chỉ app in ra. Đối chiếu số bản `0.11.9` ở thanh trên.
5. Chuẩn bị:
   - **Hai trình duyệt khác nhau** (hoặc một cửa sổ thường + một cửa sổ ẩn danh) để giả lập "hai máy".
   - Một tệp danh sách học sinh `.xlsx` hoặc `.csv` có cột "Họ tên" (gợi ý 40 dòng; thêm 1 bản có một dòng thiếu tên và một dòng trùng để thử lỗi).
   - Một tệp danh sách giáo viên có cột Họ tên, Email, Vai trò.
   - Một tệp zip Storyline thật (có `story.html` hoặc `index_lms.html` hoặc `index.html`) và một zip thiếu các tệp đó.
   - Webcam (cho mục D5) và máy in hoặc "In ra PDF" (mục C7).
6. Muốn thử "dữ liệu cũ trên máy" (mục G): trước khi đăng nhập, ở chế độ không đăng nhập, mở `docs/vi-du/course-mau.json`, tạo thêm một Take note và một "Mẫu của tôi".

## A. Đăng nhập người lớn (đợt 2)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| A1 | Chưa đăng nhập, mở app | Dùng như bản cũ (soạn, dạy, lưu trên máy); thanh trên có nút "Đăng nhập" | |
| A2 | Bấm "Đăng nhập", vào `gv-a@thu.local` / `matkhau123` | Thanh trên hiện tên và nút "Đăng xuất"; vai trò đúng | |
| A3 | Sai mật khẩu 5 lần liên tiếp | Báo khóa 1 phút; thông báo rõ, không treo | |
| A4 | Tích "Máy dùng chung", đăng nhập, đóng hẳn trình duyệt, mở lại | Phải đăng nhập lại | |
| A5 | Không tích "Máy dùng chung", đóng rồi mở lại | Vẫn đăng nhập | |
| A6 | `#/tai-khoan` đổi mật khẩu trên trình duyệt 1; trình duyệt 2 đang đăng nhập cùng tài khoản, làm một thao tác | Trình duyệt 2 bị đăng xuất; trình duyệt 1 vẫn dùng được | |
| A7 | Bấm "Đăng xuất" | Về trạng thái chưa đăng nhập; chế độ "Trên máy này" vẫn mở được | |
| A8 | Đăng nhập `admin@thu.local`, vào `#/he-thong`, tạo trường mới "Trường Thử C", "Mời quản trị trường" | Hiện link mời để sao chép (không gửi email) | |
| A9 | Mở link mời ở cửa sổ ẩn danh, đặt mật khẩu | Vào được, là quản trị trường C. Mở lại cùng link: báo đã dùng | |
| A10 | Quản trị hệ thống thử mở trang lớp / dữ liệu học sinh của trường A | Không xem được dữ liệu học sinh | |

## B. Trường: khối, lớp, giáo viên (đợt 3)
Đăng nhập `qt-a@thu.local`, vào `#/truong/<id>`.
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| B1 | Thêm khối "Khối 4", thêm lớp "4A" | Lớp có mã 6 số tự sinh; mã không bắt đầu bằng 0 | |
| B2 | Đổi khối của lớp 4A | Đổi được, mã lớp giữ nguyên | |
| B3 | Nhập tệp giáo viên | Xem trước; mỗi người ra một link mời; dòng lỗi báo đúng số dòng | |
| B4 | Mời một giáo viên bằng tay | Có link mời, người được mời vào được với đúng vai trò | |
| B5 | Trang lớp: gán giáo viên vào lớp 4A | Giáo viên đó thấy lớp ở `#/lop`; giáo viên chưa gán thì không thấy | |
| B6 | Xóa khối / lớp / gỡ người | Luôn hỏi xác nhận trước khi xóa | |
| B7 | Đăng nhập `gv-a@thu.local`, thử vào `#/truong/<id>` | Không vào được màn quản trị | |

## C. Học sinh: nhập danh sách, PIN, in thẻ (đợt 3)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| C1 | Trang lớp 4A, nhập học sinh từ tệp 40 dòng | Xem trước đủ 40 dòng; lưu một lần; mỗi học sinh có PIN 4 số | |
| C2 | Nhập tệp có dòng thiếu tên / trùng | Báo đúng dòng; **không lưu gì** | |
| C3 | Thêm một học sinh bằng tay | PIN hiện **một lần**; đóng đi thì không xem lại được | |
| C4 | Đặt lại PIN một học sinh | Tối đa 2 lần bấm; PIN mới hiện; PIN cũ hết dùng | |
| C5 | Đổi tên, xóa học sinh | Đổi được; xóa có hỏi | |
| C6 | "In lại thẻ cả lớp" | Báo rõ là đặt PIN mới cho cả lớp, hỏi lại trước khi làm | |
| C7 | Trang in thẻ (`#/the`), in ra giấy hoặc PDF | 8 thẻ mỗi trang A4; mỗi thẻ có trường, tên, lớp, mã lớp, PIN, QR; đủ thẻ, không bị cắt giữa thẻ; cắt rời được | |
| C8 | Dùng điện thoại quét QR trên thẻ (hoặc mở link QR) | Mở trang học sinh với lớp và tên điền sẵn | |

## D. Học sinh vào lớp (đợt 4)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| D1 | Giáo viên `gv-a` vào `#/lop`, bấm "Mở buổi" | Một chạm là mở; trạng thái buổi hiện rõ | |
| D2 | Trình duyệt 2 (ẩn danh), `#/hoc`, gõ `311111`, chọn tên, PIN | **Bấm đồng hồ: dưới 30 giây từ mở trang tới vào được buổi** | |
| D3 | Gõ sai PIN 5 lần | Khóa 1 phút, báo rõ; giáo viên đặt lại PIN thì mở khóa luôn | |
| D4 | Chưa "Mở buổi" (hoặc sau "Kết thúc buổi"), học sinh vào | Không vào được; sau khi giáo viên kết thúc buổi, phiên học sinh đang mở tự hết (trong vài giây) | |
| D5 | Quét QR bằng webcam ở màn học sinh | Điền sẵn lớp và tên, chỉ còn nhập PIN; hỏi quyền webcam rõ ràng; từ chối webcam thì vẫn dùng được cách gõ | |
| D6 | Nút "Đổi người" | Về màn chọn tên, không mất buổi | |
| D7 | Dùng mã lớp trường B (`322222`) với tên học sinh trường A | Không vào được | |
| D8 | Màn học sinh trên điện thoại | Chữ, nút đủ lớn, không tràn ngang | |

## E. Bài giảng trên máy chủ (đợt 5, 6)
Hai trình duyệt đều đăng nhập `soan-a@thu.local`, ô "Nơi lưu" ở trang chủ chọn trường.
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| E1 | Trình duyệt 1 tạo bài, thêm vài khối, ghi trạng thái "Đã lưu" | Thanh trạng thái đúng: Đang lưu → Đã lưu | |
| E2 | Trình duyệt 2 mở trang chủ | Thấy bài, có tên người tạo | |
| E3 | Trình duyệt 1 đang sửa; trình duyệt 2 mở cùng bài | Trình duyệt 2 **chỉ xem**, thanh trên ghi "Chỉ xem · <tên> đang sửa" + nút "Thử sửa lại" | |
| E4 | Trình duyệt 1 đóng bài; trình duyệt 2 bấm "Thử sửa lại" (hoặc tự mở lại) | Sửa được; mọi thay đổi của 1 hiện đủ | |
| E5 | Trình duyệt 2 sửa, trình duyệt 1 mở lại bài | Thấy thay đổi của 2 (trong khoảng 2 giây sau khi lưu) | |
| E6 | Trình duyệt 1 đang sửa, tắt tab đột ngột; đợi 2 phút | Trình duyệt 2 sửa được | |
| E7 | Cùng một người mở bài ở hai tab | Tab thứ hai chỉ xem (khóa theo tab) | |
| E8 | Nhân bản, đổi tên, đưa vào Thùng rác, khôi phục, xóa hẳn | Mỗi thao tác đúng; xóa hẳn chỉ với bài đã ở Thùng rác và có hỏi | |
| E9 | Chèn một ảnh lớn rồi lưu; chèn cùng ảnh đó vào bài khác | Ảnh hiện bình thường; mở lại vẫn thấy | |
| E10 | "Xuất" bài có ảnh, mở tệp xuất nhập lại ở "Trên máy này" | Ảnh còn nguyên (tệp xuất tự đủ) | |
| E11 | Bài trên máy chủ, bấm Dạy | Chạy mượt, ảnh / âm hiện đủ; không bị trắng ở lần đầu | |

### E-mạng. Mất mạng khi soạn
Dùng công cụ nhà phát triển của trình duyệt (tab Network → Offline), hoặc rút mạng.
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| E12 | Đang sửa bài, chuyển Offline, sửa khoảng 20 lần | Thanh trên ghi "Mất mạng · đã giữ trên máy"; vẫn sửa được | |
| E13 | Vẫn Offline, tải lại trang (F5) | Mở lại bài còn đủ 20 thay đổi (đăng nhập còn nhớ) | |
| E14 | Bật mạng lại | Tự gửi; trạng thái về "Đã lưu"; trình duyệt 2 mở bài thấy đủ 20 thay đổi, đúng thứ tự | |
| E15 | Trình duyệt 1 Offline và sửa; trong lúc đó trình duyệt 2 (lấy khóa sau khi trình duyệt 1 mất tín hiệu) cũng sửa và lưu; rồi trình duyệt 1 có mạng lại | Phần của trình duyệt 1 được lưu thành bài mới "<tên bài> (bản của <tên>)" và có báo; **bài gốc không bị ghi đè** | |
| E16 | Tạo bài mới khi Offline | Báo lỗi rõ ở trang chủ (đã biết: chưa hỗ trợ, ghi nhận tự quyết 8) | |

## F. Kho bài, Giáo trình, Mẫu, Take note, Storyline (đợt 7)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| F1 | Trên một bài (người soạn), bấm "Hoàn thành" | Bài khóa: không sửa được (cả ở menu Đổi tên) | |
| F2 | Bài Hoàn thành mở ra ở trình duyệt 2 | Mở được để dạy; không xin khóa sửa | |
| F3 | "Mở khóa" rồi sửa; "Bản mới" | Mở khóa sửa tiếp được; Bản mới tạo bài mới theo số bản, chỉ chủ bài làm được | |
| F4 | Kho bài (`#/kho`, hoặc menu trình soạn "Kho bài") | Liệt kê bài của trường theo quyền; giáo viên thấy bài Hoàn thành của trường, không thấy nháp của người khác | |
| F5 | Đăng nhập `gv-b`, vào Kho bài | Không thấy bài trường A | |
| F6 | Giáo trình (`#/giao-trinh`): tạo, đổi tên, kéo xếp thứ tự, gỡ bài | Mỗi thao tác đúng; gỡ / xóa có hỏi; mở bài từ giáo trình được | |
| F7 | Người soạn tạo "Mẫu của tôi", bấm chia sẻ cho trường | Giáo viên khác thấy ở thư viện mẫu, nhãn "Của trường · <tên>"; chỉ chủ (hoặc quản trị trường) sửa / xóa; "thôi chia sẻ" thì biến mất | |
| F8 | Viết Take note ở `gv-a`, đăng nhập `gv-b` / `qt-a` | **Không ai khác đọc được** (kể cả quản trị trường) | |
| F9 | Take note ở máy 1, mở máy 2 cùng tài khoản | Thấy cùng note | |
| F10 | Tải lên zip Storyline thật | Tìm đúng tệp khởi chạy; mở được trong bài (`#/sl/<id>`, khung cô lập), chạy như bình thường | |
| F11 | Tải lên zip thiếu tệp khởi chạy | Báo lỗi rõ, không tạo bài | |
| F12 | Chọn bài Storyline khi đăng ký buổi / trong Giáo trình | Chọn được như một loại bài | |

## G. Đưa dữ liệu trên máy lên tài khoản (đợt 8)
Đã chuẩn bị ở mục 0.6 (course mẫu, Take note, Mẫu của tôi nằm trên máy).
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| G1 | Đăng nhập, chọn nơi lưu là trường, Tài khoản → "Đưa dữ liệu trên máy lên tài khoản" (`#/dua-len`) | Liệt kê course (có tùy chọn gồm Thùng rác), Take note, Mẫu của tôi trên máy | |
| G2 | Chọn tất cả, bấm "Đưa lên" | Mỗi mục báo Đạt / Đã có / Lỗi; tài nguyên (ảnh, âm) đi theo | |
| G3 | Mở course vừa đưa lên | Nội dung giống bản trên máy (khối, ảnh, âm, hiệu ứng, đáp án) | |
| G4 | Bấm đưa lên lần hai | Mục đã có báo "Đã có", không tạo bản trùng | |
| G5 | Chuyển lại "Trên máy này" | Dữ liệu trên máy **còn nguyên** (không tự xóa) | |

## H. Đồng ý và nhật ký truy cập (đợt 8)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| H1 | `qt-a`, trang lớp, mục "Đồng ý của phụ huynh": ghi "ghi nhận tương tác" cho cả lớp, **không nhập bằng chứng** | Không lưu được; báo bằng chứng bắt buộc | |
| H2 | Ghi lại, có bằng chứng (chữ) | Lưu được; lớp hiện trạng thái đồng ý | |
| H3 | Thử "ghi âm", "chụp ảnh" | Ghi nhận riêng từng loại; rút lại được | |
| H4 | `gv-a` ("Lớp của tôi" → "Đồng ý") | Thấy có / không; **không thấy bằng chứng** | |
| H5 | Học sinh thiếu đồng ý tương tác vào buổi và làm một bài | Làm bài được bình thường (sự kiện tính là ẩn danh, giáo viên không gắn tên được) | |
| H6 | Học sinh có đồng ý, làm bài | Sự kiện gắn đúng học sinh | |
| H7 | `qt-a` mở "Tài khoản" → "Nhật ký truy cập" (`#/truong/<id>/nhat-ky`) | Có dòng cho: ghi đồng ý, in thẻ, đặt lại PIN, các thao tác xóa | |
| H8 | `gv-a` xem nhật ký | Chỉ thấy phần của mình | |

## I. Cách ly giữa các trường (xuyên suốt)
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| I1 | Đăng nhập `gv-b`, thử dán link bài / lớp / thẻ / ảnh của trường A vào thanh địa chỉ | Không xem được (báo không có quyền / không tìm thấy) | |
| I2 | Với mỗi vai trò (học sinh, giáo viên, người soạn, quản trị trường) của trường B, thử mở `#/truong/<id trường A>` | Bị chặn | |
| I3 | Học sinh trường B dùng mã lớp trường A | Không vào được | |

## J. Sao lưu và khôi phục (đợt 9)
Dùng lệnh `npm run van-hanh -- ...` (máy chủ đang chạy; đăng nhập bằng `admin@thu.local` / `matkhau123`). Mã trường lấy ở `#/he-thong`.
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| J1 | Tạo vài dữ liệu trường A (một bài, một học sinh, một Take note); chạy `sao-luu` | Báo đã sao lưu | |
| J2 | `ds-sao-luu <mã trường A>` | Thấy bản vừa tạo, mới nhất đứng đầu | |
| J3 | Sửa / xóa vài dữ liệu trường A (làm "hỏng") | | |
| J4 | `khoa <mã A> bat` | Ở app, thử lưu / thêm học sinh: báo rõ "Trường đang được khôi phục dữ liệu"; xem vẫn được; học sinh vào lớp báo không vào được | |
| J5 | `khoi-phuc <mã A>` (trả lời đồng ý) | Dữ liệu về như lúc sao lưu; `khoa ... tat` (hoặc tự mở lại) thì ghi được trở lại | |
| J6 | Kiểm trường B | **Không đổi gì** | |
| J7 | `qt-a` xem nhật ký truy cập | Có dòng khôi phục | |
| J8 | Ảnh / âm trong bài trường A sau khôi phục | Hiện đủ | |

## K. Cloudflare thật (tùy chọn, cần tài khoản; chưa làm được ở phiên 41)
Làm theo `VAN-HANH.md` mục 6 và 7. Ghi kết quả vào mục "Lỗi tìm thấy" bên dưới.
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| K1 | Triển khai môi trường Thử (`npm run deploy:thu`) | Chạy được; đăng nhập quản trị hệ thống tạo bằng `tao-quan-tri` | |
| K2 | Diễn tập sao lưu → khôi phục trên môi trường Thử | Như mục J | |
| K3 | Kiểm lại giá và giới hạn Cloudflare (`KIEN-TRUC.md` mục 10); thử khôi phục theo thời điểm của Durable Object | Ghi lại con số và cách dùng | |

## L. Hồi quy ngắn: chế độ cục bộ và bản cũ
| # | Việc | Mong đợi | Kết quả |
|---|---|---|---|
| L1 | Không đăng nhập: tạo bài, thêm khối, hiệu ứng, Dạy, Trình chiếu | Như bản `0.10.32`; không cần máy chủ | |
| L2 | Tắt `npm run dev:server`, mở app không đăng nhập | App vẫn dùng bình thường | |
| L3 | Tắt máy chủ khi đang đăng nhập | Báo rõ trạng thái mất kết nối, không mất bài đang soạn | |
| L4 | Thanh trên: số bản, nút Đăng nhập / tên + Đăng xuất, ô "Nơi lưu" | Bố cục không vỡ ở cửa sổ hẹp; theo kiểu Soft Mono | |
| L5 | Thử vài việc mốc trước: Task chung, Take note ở chế độ cục bộ, Quick menu | Không lỗi mới | |

## M. Dùng thử thật (khoảng 30 phút)
1. Dựng một trường nhỏ từ tệp Excel của bạn (1 lớp thật, 10 học sinh); in thẻ.
2. Tạo một bài từ giáo trình đang dạy, lưu lên máy chủ, đưa vào Giáo trình.
3. Mở buổi, cho 2–3 điện thoại / máy vào lớp bằng QR hoặc mã + PIN, đo thời gian vào.
4. Dạy thử một đoạn; ghi chỗ vướng, thao tác thừa, chỗ khó hiểu ở màn đăng nhập / quản trị.
5. Ghi điều muốn đổi vào "Thảo luận chưa chốt".

## Lỗi tìm thấy
- Ghi mã mục (ví dụ E15), thao tác, kết quả thấy, kết quả mong đợi, ảnh chụp càng tốt.
- Sau khi kiểm, báo lại để vào phiên mở "code" sửa.

## Chưa có ở mốc 11 (đừng tính là lỗi)
- Gửi email mời thật (link mời chỉ hiện để sao chép).
- Tạo bài mới trên máy chủ khi mất mạng.
- Hạn giữ bản sao lưu (đang giữ mãi); khôi phục cả dữ liệu hệ thống `sys` (hiện chỉ có tệp và kho trường).
- Ghi âm, chụp ảnh học sinh (mốc 14); công cụ giảng bài và lớp trực tiếp đầy đủ (mốc 12).
