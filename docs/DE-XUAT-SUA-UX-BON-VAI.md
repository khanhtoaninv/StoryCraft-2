# Kế hoạch sửa UI/UX theo bốn vai (bản 2, phiên 47, 24/11/2026)

Trạng thái: **chờ duyệt kế hoạch chi tiết**. Đặc tả đã sửa theo bản 3.1 (SPEC §0.3, §9.2, §11.3, §11.5, §16.0); riêng Admin chi tiết (S4) chưa vào SPEC §15.

Nguồn: bốn báo cáo đánh giá trên bản `0.12.16`, dữ liệu demo bước 5:
- Giáo viên 4.4/10: https://claude.ai/artifact/93bwyCShJJaAu7Kw5oFDit
- Điều hành 5.5/10: https://claude.ai/artifact/SYRpwq92LQygHzxe2sMeSw
- Học vụ 4.8/10: https://claude.ai/artifact/QwvaTRsTQtY9VTrpF6i8HY
- Admin 3.1/10: https://claude.ai/artifact/MgTeLfNr84pyGyxTY53rQx

## 0. Chẩn đoán và mục tiêu chung
Lớp, buổi, bài giảng và thư viện chưa nối thành một chuỗi; mỗi vai chỉ thấy một khúc. Mục tiêu sau năm đợt: **một giáo viên vận hành được một lớp thật từ đầu khóa tới cuối khóa trong app** (xem lại hành trình, chuẩn bị buổi, dạy, ghi sổ, lưu sản phẩm của học sinh), và ba vai quản lý xử lý được việc tại chỗ thay vì chỉ nhìn thấy.

Cách làm chung cho mọi đợt:
- Mỗi lượt "code" tăng một số phiên bản; code xong dừng, chờ "chạy test".
- Mỗi đợt có tệp kiểm trình duyệt riêng (`e2e/m12-s0-*.spec.ts`, `e2e/m12-s1-*.spec.ts`…), viết cùng lượt code.
- Sau mỗi đợt: **chấm lại** vai liên quan bằng cùng kịch bản đi thử (scratchpad `walk*.js`), ghi điểm thật vào `LICH-SU.md`. Đợt sau chỉ bắt đầu khi người dùng duyệt đợt trước.
- Giữ dữ liệu cũ: mọi bảng mới có hàm chuyển; bài đã duyệt không đổi.

## 1. Tổng quan các đợt
| Đợt | Mục tiêu một câu | Lượt code | Phiên bản | Điểm dự kiến GV / ĐH / HV / AD |
|---|---|---|---|---|
| S0 | Hết lỗi sai quyền và lối đi cụt; mỗi vai vào đúng trang | 1 | 0.12.17 | 5.2 / 6.0 / 5.3 / 4.0 |
| S1 | Lớp → buổi → bài → tài nguyên nối liền; giáo viên chuẩn bị và dạy từ một chỗ | 4 | 0.12.18–0.12.21 | 7.0 / 6.3 / 6.3 / 4.0 |
| S2 | Điều hành và Học vụ xử lý việc theo người, theo ngày, hàng loạt | 3 | 0.12.22–0.12.24 | 7.2 / 7.8 / 7.3 / 4.0 |
| S3 | Sản phẩm của học sinh (link) gắn vào buổi và hồ sơ | 1 | 0.12.25 | 7.8 / 7.8 / 7.3 / 4.0 |
| S4 | Admin quản trường, tìm tài khoản, nhật ký hệ thống | 1 | 0.12.26 | 7.8 / 7.8 / 7.3 / 7.0 |

Điểm dự kiến là ước đoán để so sánh; điểm thật lấy từ lần chấm lại.

---

## 2. Đợt S0 · Chặn lỗi và gọn luồng (0.12.17)
**Mục tiêu:** không vai nào vào được màn sai quyền hoặc màn trống; giáo viên chỉ còn một lối vào lớp; buổi đã qua vẫn ghi sổ được.
**Thước đo:** 0 lối "Mở" vào trình soạn bài của người khác; địa chỉ gốc đưa đúng trang đầu cho cả 5 vai; demo không còn buổi "Hết bài"; giáo viên ghi sổ một buổi đã qua trong ≤ 4 bấm.

| # | Việc | Màn / tệp chính | Ai thấy khác |
|---|---|---|---|
| 1 | Thư viện: người soạn thấy "Mở"; người khác thấy "Xem" (chạy bài, chỉ đọc) và "Nhân bản về Của tôi". Máy chủ chặn ghi vào bài đã duyệt của người khác (không chỉ ẩn nút). | `KhoBai.tsx`, `libraryItems.ts`, `server/src/v1/library.ts`, `can.ts` | Giáo viên, Học vụ, Admin |
| 2 | Địa chỉ gốc `#/` và logo về `homeOf(vai)`; màn soạn bài trống chỉ mở khi có course. | `accountRoutes.ts`, `App.tsx`, `TopBar.tsx` | Điều hành, Học vụ, Admin |
| 3 | "Lớp của tôi": bỏ thẻ cũ (Mở buổi, Học sinh, Đồng ý, Của lớp, Buổi học); thay bằng **thẻ lớp tóm tắt**: tên, trường, buổi kế (ngày, giờ, bài), tiến độ "buổi 7/20", số em cần chú ý (vắng 2 buổi liền, chưa có đồng ý). Bấm thẻ vào Trang lớp. Bỏ "Mở buổi" ngoài lịch. | `MyClasses.tsx`, `records.ts` (thêm tóm tắt) | Giáo viên |
| 4 | **Ghi sổ bù:** buổi đã qua giờ mà chưa bắt đầu có nút "Ghi sổ buổi này" trong ngăn buổi: điểm danh, bài về nhà, điểm, ghi chú; lưu xong buổi thành "Đã dạy" (ghi kèm cờ "ghi bù"). | `SessionPanel.tsx`, `server/src/v1/sessions.ts` | Giáo viên, dạy thay |
| 5 | Ô "Mốc sau" (13, 15, 16) gom thành một dòng "Sắp có" cuối trang. | `ClassHub.tsx`, `Today.tsx`, `OpsSchool.tsx` | Mọi vai |
| 6 | Điều hành: "Xóa lớp" và đổi khối chuyển vào tab Cài đặt lớp (hỏi xác nhận như cũ). Nhật ký truy cập viết bằng lời ("Cô Lan mở hồ sơ em An, 3 lần, 9:10–9:40"), gộp lượt trùng trong 30 phút, lọc theo người / ngày / học sinh. | `SchoolAdmin.tsx`, `AccessLog.tsx` | Điều hành |
| 7 | Admin: menu đủ mục (Hệ thống, Chờ duyệt, Thư viện, Giáo trình, Tài khoản); hỏi lại khi tắt vai Học vụ / gỡ Điều hành; "Chuyển dữ liệu mốc 11" vào khối "Công cụ" thu gọn cuối trang. | `opsNav.ts`, `AccountPages.tsx` | Admin |
| 8 | Demo: giáo trình đủ lesson cho số buổi của lịch (mỗi lớp ≥ số buổi); buổi đã qua có dữ liệu điểm danh mẫu. | `server/src/v1/demo.ts`, `src/app/demo.ts` | Mọi vai |

**Kiểm (e2e/m12-s0-gon-luong.spec.ts):** giáo viên B không mở được trình soạn bài đã duyệt của A (cả nút lẫn gọi API → 403); `#/` với từng vai ra đúng trang; thẻ lớp hiện buổi kế và dẫn vào Trang lớp; ghi sổ bù một buổi hôm qua → trạng thái "Đã dạy", điểm danh lưu đúng; Admin tắt Học vụ phải qua hộp hỏi; demo bước 5 không có buổi "Hết bài".
**Ngoài phạm vi:** đổi cấu trúc buổi, bộ chọn bài (S1).
**Rủi ro:** e2e cũ dựa vào thẻ lớp cũ (m12-lop-hoc-sinh, m12-hom-nay) phải sửa cùng lượt.

---

## 3. Đợt S1 · Nối lớp, buổi, bài, thư viện (4 lượt)
**Mục tiêu:** giáo viên mở lớp là thấy cả hành trình; mỗi buổi chứa đủ thứ cần dạy (bài, tài nguyên, ghi chú) và dạy được từ chính buổi đó.
**Thước đo:** từ Hôm nay tới lúc bài đang chiếu và mã buổi hiện ≤ 2 bấm; thêm một tài nguyên thư viện vào buổi ≤ 4 bấm; mở lớp thấy buổi hôm nay không cần cuộn; xem lại kết quả một buổi đã qua ≤ 1 bấm.

### S1a · Hành trình lớp (0.12.18)
- Tab "Buổi học" của Trang lớp thành **Hành trình** (mặc định khi giáo viên mở lớp): dòng thời gian theo tuần, tự cuộn tới hôm nay; tuần có nhãn "Tuần 3 · 18–24/11".
- **Thẻ buổi**: số buổi, ngày giờ, trạng thái (màu theo §9.2), bài theo lộ trình, số tài nguyên, ghi chú chuẩn bị (2 dòng đầu); buổi đã dạy thêm kết quả: có mặt 18/20, bài về nhà, điểm trung bình, ghi chú sau buổi; buổi nghỉ / dạy thay có nhãn.
- Lọc nhanh: Tất cả / Đã dạy / Sắp tới / Chưa chốt. Bấm thẻ mở ngăn buổi (giữ `SessionPanel`).
- Dữ liệu: dùng API sẵn (`classBook`, `sessionRecords`), thêm một API gộp `GET /classes/:cid/journey` trả mọi buổi kèm tóm tắt để không gọi từng buổi.
- Tệp: `ClassHub.tsx`, thành phần mới `ClassJourney.tsx`, `records.ts`.
- Kiểm: thẻ buổi đã dạy hiện đúng số có mặt; mở lớp thì thẻ hôm nay nằm trong khung nhìn; lọc "Chưa chốt" đúng.

### S1b · Buổi chứa nhiều mục và bộ chọn chung (0.12.19)
- **Dữ liệu mới** bảng `session_items` (buổi, loại: bài / tài nguyên / link / tệp của lớp, tham chiếu, thứ tự, người thêm). Bài theo lộ trình điền sẵn thành mục đầu; giáo viên đổi bài khác (có ghi "đổi so với lộ trình"), thêm bài phụ, thêm tài nguyên, xóa (hỏi xác nhận), kéo đổi thứ tự. Hàm chuyển: buổi cũ sinh một mục bài từ lộ trình.
- **Ghi chú chuẩn bị** của buổi (một ô văn bản, tự lưu).
- **Bộ chọn chung** (`PickerDialog.tsx`): nguồn Thư viện / Của tôi / Của lớp / Dán link; tìm theo tên; lọc giáo trình, khối, loại (bài app, PDF, video, link, Storyline); xem trước bên phải; chọn nhiều. Học vụ dùng lại bộ chọn này khi gắn tài nguyên vào lesson ở Giáo trình.
- Quyền: giáo viên chủ nhiệm và dạy thay (trong hạn) sửa mục của buổi chưa chốt; Điều hành chỉ xem.
- Tệp: `SessionPanel.tsx` (phần "Trước buổi"), `PickerDialog.tsx` mới, `GiaoTrinh.tsx`, `server/src/v1/sessions.ts`, `schoolDb.ts` (bảng mới), `KIEN-TRUC.md` mục 12.
- Kiểm: thêm 2 tài nguyên + 1 link vào buổi, đổi thứ tự, tải lại vẫn đúng; đổi bài khác lộ trình thì buổi sau không bị dời sai; giáo viên khác lớp không sửa được (403); Học vụ gắn tài nguyên vào lesson bằng bộ chọn.

### S1c · Một lối dạy (0.12.20)
- Ngăn buổi và thẻ buổi hôm nay có một nút chính **"Bắt đầu buổi"**: chuyển buổi sang "Đang dạy", mở mục bài đầu tiên ở chế độ chạy, hiện mã + QR (thu gọn được) và **thanh buổi** mỏng: danh sách mục của buổi (bấm để chuyển bài / mở tài nguyên), đồng hồ buổi, "Kết thúc buổi".
- "Kết thúc buổi" quay về ngăn buổi ở phần "Sau buổi" (điểm danh, bài về nhà, ghi chú) và nhắc chốt.
- Hôm nay của giáo viên: thẻ buổi kế có cùng nút "Bắt đầu buổi" (≤ 2 bấm tới lúc dạy).
- Không làm: bút vẽ, đèn soi, khung trình chiếu PDF (mốc 13).
- Tệp: `Today.tsx`, `SessionPanel.tsx`, thành phần mới `SessionBar.tsx`, `StorylinePlay.tsx` (mở trong cùng khung khi là Storyline).
- Kiểm: đếm số bấm Hôm nay → bài đang chạy = 2; chuyển sang tài nguyên thứ hai qua thanh buổi; kết thúc buổi về đúng phần "Sau buổi".

### S1d · Thư viện dạng thẻ và tệp (0.12.21)
- **Thư viện** đổi sang lưới thẻ: ảnh bìa (tự chụp slide đầu nếu chưa có), khối, chủ đề, thời lượng, loại, mô tả ngắn; lọc theo khối / chủ đề / loại; "Xem trước" (chạy bài chỉ đọc trong hộp lớn); "Dùng cho buổi…" (chọn lớp → buổi, dùng lại bộ chọn S1b ngược chiều).
- **Thông tin mô tả** sửa được bởi người soạn (khi soạn) và Học vụ (bất kỳ lúc nào, không cần bản mới). Gỡ bài khỏi thư viện thì báo "đang dùng ở N lớp, M buổi sắp tới".
- **Tải tệp:** giáo viên tải PDF / ảnh / video / link vào "Của tôi" và "Gửi duyệt" (dùng luồng duyệt có sẵn); Học vụ tải thẳng vào thư viện. Mở xem ở mức mở tệp trong tab / trình xem PDF của trình duyệt (chiếu trong khung là mốc 13).
- "Tệp của lớp" gắn được vào buổi (qua bộ chọn).
- Tệp: `KhoBai.tsx`, `AssetLibrary.tsx`, `MyFiles.tsx`, `ClassFiles.tsx`, `server/src/v1/libItems.ts`, `library.ts`.
- Kiểm: thẻ hiện đủ thông tin; "Dùng cho buổi…" thêm đúng mục vào buổi; gỡ bài đang dùng hiện số lớp; giáo viên tải PDF → gửi duyệt → Học vụ duyệt → có trong thư viện.

**Ngoài phạm vi S1:** máy học sinh theo slide, bảng lớp thời gian thực (mốc 14); thanh công cụ vẽ, chiếu PDF thành slide (mốc 13).

---

## 4. Đợt S2 · Vận hành theo người và ngày (3 lượt)
**Mục tiêu:** Điều hành biết hôm nay trường đang ra sao và xử lý ngay; Học vụ biết giáo trình nào đang chạy và sắp hết bài.
**Thước đo:** xếp dạy thay cho một giáo viên nghỉ 3 ngày ≤ 6 bấm; từ cảnh báo "chưa chốt" tới nhắc giáo viên ≤ 2 bấm; Học vụ thấy lớp sắp hết bài ngay trang đầu.

### S2a · Hôm nay của Điều hành và cảnh báo có việc xử lý (0.12.22)
- Tổng quan trường thêm khối **Hôm nay**: đang dạy, sắp tới trong 2 giờ, quá giờ chưa bắt đầu, dạy thay hôm nay, lớp nghỉ.
- Cảnh báo gom theo loại, mỗi loại có việc: "Chưa chốt" → **Nhắc giáo viên** (ghi thông báo vào Hôm nay của giáo viên); "Sắp hết bài" → **Báo Học vụ** (vào trang đầu Học vụ) hoặc **Đổi các buổi còn lại sang Ôn tập**; "Chưa có đồng ý" → mở danh sách em.
- Tệp: `OpsSchool.tsx`, `Today.tsx` (nhận nhắc), `server/src/v1/ops.ts` (bảng `notices` nhẹ).
- Kiểm: buổi quá giờ hiện ở khối Hôm nay; nhắc xong giáo viên thấy nhắc ở Hôm nay; đổi sang Ôn tập hết cảnh báo.

### S2b · Trang giáo viên, dạy thay theo khoảng ngày, lịch có giáo viên (0.12.23)
- **Trang một giáo viên** (`#/truong/:sid/giao-vien/:uid`): lịch tuần, số buổi tuần / tháng, lớp chủ nhiệm, đang dạy thay, buổi chưa chốt.
- **Xếp dạy thay theo khoảng ngày:** chọn từ ngày – đến ngày → hiện mọi buổi của giáo viên trong khoảng → mỗi buổi gợi ý người không trùng giờ (ưu tiên đã dạy lớp đó) → chọn chung một người hoặc từng buổi → lưu. Quyền dạy thay tính theo từng buổi (giữ luật 3 ngày).
- **Lịch tuần trường:** tên giáo viên trong ô; lọc theo giáo viên / khối; đánh dấu nghỉ, dạy thay, trùng giờ (trùng giờ màu cảnh báo).
- Tệp: `SchoolPeople.tsx`, mới `TeacherPage.tsx`, `ClassSchedule.tsx`, `server/src/v1/ops.ts`.
- Kiểm: xếp dạy thay 3 ngày (5 buổi) một lần; người được gợi ý không trùng giờ; lịch hiện đúng nhãn dạy thay; giáo viên dạy thay thấy buổi trên Hôm nay của mình.

### S2c · Hàng loạt và giáo trình có số buổi (0.12.24)
- **Hàng loạt:** chọn nhiều ô ở lưới Lịch / Giao bài (kéo hoặc Shift) để giao bài, cho nghỉ, đổi giờ; chọn nhiều em ở danh sách học sinh để chuyển lớp, in thẻ, xuất Excel.
- **Lesson có số buổi** (mặc định 1, Học vụ sửa ở Giáo trình); sinh buổi theo lộ trình tính số buổi. Gán giáo trình cho lớp mà tổng buổi < số buổi lịch thì báo "thiếu N buổi" và cho chọn: thêm giáo trình nhánh / để Ôn tập.
- **Trang đầu Học vụ** thêm khối **Giáo trình đang chạy**: mỗi giáo trình bao nhiêu lớp dùng, lớp nào còn ≤ 3 buổi có bài, lesson nào chưa có tài nguyên; nhận "Báo Học vụ" từ S2a.
- Tệp: `ClassSchedule.tsx`, `SchoolPeople.tsx`, `GiaoTrinh.tsx`, `server/src/v1/curricula.ts`, hàm sinh buổi ở `records.ts` / `sessions.ts`; schema giáo trình thêm `sessions` (có hàm chuyển, mặc định 1).
- Kiểm: lesson 2 buổi chiếm đúng 2 buổi liên tiếp, buổi nghỉ vẫn dời đúng; cảnh báo giáo trình ngắn đúng số; chọn 5 em chuyển lớp một lần; khối "Giáo trình đang chạy" đúng số lớp.

---

## 5. Đợt S3 · Sản phẩm của học sinh (0.12.25)
**Mục tiêu:** giáo viên lưu nhanh link bài làm học sinh gửi (Zalo, Drive, Padlet…) vào đúng buổi, đúng em; xem lại được ở hành trình lớp và hồ sơ học sinh. Không giao bài, không chấm trong app (SPEC §0.3 bản 3.1).
**Thước đo:** dán 20 link của một buổi trong ≤ 1 phút; mỗi link tự khớp đúng em ≥ 90% với tên có trong link / dòng dán.

- Ngăn buổi phần "Sau buổi" có ô **Sản phẩm học sinh**: dán nhiều dòng (mỗi dòng "tên em – link" hoặc chỉ link); app tự khớp theo tên trong lớp, dòng không khớp để giáo viên chọn em bằng tay; một em có nhiều link.
- Hiện ở thẻ buổi (Hành trình: "12 sản phẩm") và hồ sơ học sinh (mục "Sản phẩm", theo buổi). Link mở tab mới; không nhúng, không tải tệp về máy chủ.
- Dữ liệu: bảng `student_works` (buổi, học sinh, link, nhãn, người thêm, lúc thêm); xóa phải hỏi; nhật ký truy cập ghi khi xem hồ sơ như cũ.
- Tệp: `SessionPanel.tsx`, `StudentProfile.tsx`, `ClassJourney.tsx`, `records.ts`, `schoolDb.ts`.
- Kiểm: dán 5 dòng lẫn khớp / không khớp, gán tay dòng còn lại; hồ sơ em hiện đúng link; giáo viên lớp khác không xem được.
- **Để sau (cần quyết):** học sinh tự gửi link qua màn vào buổi.

---

## 6. Đợt S4 · Admin chi tiết (0.12.26)
**Cần trước:** sửa SPEC §15 thêm phần Admin chi tiết (người dùng duyệt).
**Mục tiêu:** Admin quản được trường và hỗ trợ được tài khoản bất kỳ mà không chạm dữ liệu học sinh.
**Thước đo:** tìm một giáo viên theo email và đặt lại mật khẩu ≤ 4 bấm; tạo trường kèm mời Điều hành trong một hộp.

- **Trang Trường:** bảng có số lớp, giáo viên, học sinh (chỉ số đếm), buổi tuần này, người Điều hành; đổi tên, khóa, lưu trữ (hỏi xác nhận); tạo trường kèm email Điều hành.
- **Tìm tài khoản** theo email / tên (cả giáo viên): trường, vai, lần đăng nhập cuối; đặt lại mật khẩu (gửi liên kết / mật khẩu tạm), khóa / mở khóa.
- **Nhật ký hệ thống:** cấp / gỡ vai, tạo / khóa trường, đặt lại mật khẩu; lọc theo người và ngày.
- Tệp: `AccountPages.tsx` tách `AdminSchools.tsx`, `AdminAccounts.tsx`, `AdminLog.tsx`; `server/src/sysStore.ts`, `can.ts`.
- Kiểm: Admin không xem được tên học sinh qua mọi API mới; khóa tài khoản thì đăng nhập bị chặn; nhật ký ghi đủ các thao tác trên.

---

## 7. Quan hệ với các mốc
- S0, S2: trong mốc 12.
- S1: kéo mốc 14 mục 1 (chuẩn bị buổi) và phần nhẹ mốc 13 mục 8 (một chạm vào dạy) lên. Mốc 13 còn thanh công cụ, khung chiếu PDF / Storyline / link, bộ công cụ lớp học. Mốc 14 còn phần thời gian thực.
- S3: đặc tả đã cho phép (bản 3.1).
- S4: cần sửa SPEC §15 trước.
- Mốc 12 nghiệm thu sau S2 (S3, S4 có thể làm trước hoặc sau nghiệm thu, tùy người dùng).

## 8. Cần người dùng quyết
1. Thứ tự: S0 → S1 → S2 → S3 → S4 như trên, hay đưa S3 lên ngay sau S1 (giáo viên dùng sớm)?
2. S1b đổi bài khác lộ trình: các buổi sau **giữ nguyên** bài theo lộ trình (đề nghị) hay **dời** theo bài đã dạy?
3. S2a "Nhắc giáo viên": chỉ trong app (đề nghị) hay cả email?
4. S3: có cho học sinh tự gửi link ngay ở đợt này không (đề nghị: để sau).
5. S4: có làm trong mốc 12 không, hay để sau nghiệm thu mốc 12.
