# Đề xuất: kế hoạch sửa UI/UX theo bốn vai (bản 2, phiên 47, 24/11/2026)

Trạng thái: **đã code cả 9 đợt ở `0.12.17` (chưa chạy test)**; **đã duyệt bản 2 (24/11/2026)**: mục tiêu và phạm vi, thêm S5 và tách đợt, học sinh tự gửi link (S3 mục 4), thứ tự S0 → S5. Bản 1 (chẩn đoán, đợt S0–S4, đề nghị sửa đặc tả) đã được duyệt hướng và đã áp vào SPEC bản 3.1. Bản 2 viết lại thành kế hoạch thực hiện chi tiết, đo bằng kịch bản trải nghiệm thay vì danh sách tính năng.

Báo cáo đánh giá gốc (bản `0.12.16`, demo bước 5): Giáo viên 4.4 · Điều hành 5.5 · Học vụ 4.8 · Admin 3.1 (đường link ở bản 1, xem lịch sử git).

## 1. Mục tiêu chung

**Sau đợt cuối, người dùng đăng nhập lần lượt từng vai trên dữ liệu demo và vận hành trọn một "học kỳ thu nhỏ" của trường Hoa Sen**: soạn và duyệt bài → lập giáo trình → lập lớp, lịch → chuẩn bị và dạy buổi → ghi sổ → xử lý sự cố (nghỉ, dạy thay, hết bài, quên chốt) → xem lại hành trình lớp và hồ sơ học sinh. Không gặp ngõ cụt, không phải gõ địa chỉ, không phải hỏi "bước tiếp theo ở đâu".

### Bốn điều kiện "trọn vẹn" (áp cho mọi đợt)
1. **Không ngõ cụt:** màn nào cũng có lối tiếp theo; cảnh báo nào cũng có nút xử lý ngay tại chỗ.
2. **Không lối giả:** việc chưa làm (thuộc mốc sau) không hiện giữa luồng; gom về một chỗ "Sắp có" ghi rõ mốc.
3. **Dữ liệu demo kể được chuyện:** có quá khứ (3 tuần đã dạy: điểm danh, bài về nhà, ghi chú, sản phẩm học sinh), hôm nay (buổi đang tới giờ), tương lai (lịch tới cuối kỳ), và vài sự cố có sẵn để xử lý. Một nút "Đặt lại demo" về trạng thái đầu.
4. **Đo bằng kịch bản:** mỗi đợt có các kịch bản (KB) viết theo bước người dùng; mỗi KB có một kiểm trình duyệt tự động và một lượt đi thử bằng tay kèm chấm lại điểm.

### Phạm vi của chữ "mọi hoạt động"
- **Có trong kế hoạch này:** mọi việc vận hành của 5 vai (Giáo viên, Điều hành, Học vụ, Admin, Học sinh ở mức vào buổi) thuộc mốc 12, cộng phần kéo lên từ mốc 13 (một lối dạy, mở tệp) và mốc 14 (chuẩn bị buổi).
- **Vẫn ở mốc sau, hiện trong "Sắp có":** thanh công cụ vẽ và chiếu PDF / Storyline trong khung (13), máy học sinh theo giáo viên, bảng lớp, hỏi nhanh, bảng điểm thời gian thực (14), báo cáo và cảnh báo sớm (15), phụ đạo (16), game, AI, ghi lớp (17–19).

## 2. Các đợt

Mỗi đợt ghi: mục tiêu (người dùng làm được gì), nội dung, thao tác (kịch bản), kỹ thuật chính, dữ liệu demo, nghiệm thu. Một lượt "code" tăng một số phiên bản; số ở cột "Bản" là dự kiến.

| Đợt | Tên | Lượt code | Bản dự kiến |
|---|---|---|---|
| S0 | Chặn lỗi, gọn luồng | 1 | 0.12.17 |
| S1a | Hành trình lớp và thẻ buổi | 1 | 0.12.18 |
| S1b | Bộ chọn chung và Thư viện dạng thẻ | 1 | 0.12.19 |
| S1c | Tệp và một lối dạy | 1 | 0.12.20 |
| S2a | Hôm nay của Điều hành, trang giáo viên, dạy thay theo khoảng ngày | 1 | 0.12.21 |
| S2b | Lịch có giáo viên, thao tác hàng loạt, giáo trình có số buổi | 1 | 0.12.22 |
| S3 | Sản phẩm học sinh | 1 | 0.12.23 |
| S4 | Admin chi tiết | 1 | 0.12.24 |
| S5 | Diễn tập học kỳ thu nhỏ | 1 | 0.12.25 |

Sau mỗi đợt: "chạy test" (đơn vị, máy chủ, trình duyệt toàn bộ) → đi thử kịch bản của đợt → chấm lại điểm vai liên quan → người dùng duyệt rồi mới sang đợt sau.

---

### Đợt S0 · Chặn lỗi, gọn luồng
**Mục tiêu:** không vai nào bấm nhầm vào chỗ sai hay chỗ trống; giáo viên ghi được sổ cho buổi đã qua.

**Nội dung**
1. Thư viện: chỉ người soạn thấy "Mở" (trình soạn). Người khác thấy "Xem" (chạy bài, chỉ đọc) và "Nhân bản về Của tôi". Bài đã duyệt chỉ sửa qua "Bản mới" và hàng chờ.
2. Địa chỉ gốc, logo và nút về trang đầu đưa mỗi vai về `homeOf()`; màn soạn bài trống chỉ mở khi người dùng chọn soạn.
3. "Lớp của tôi": bỏ thẻ cũ (Mở buổi, Học sinh, Đồng ý, Của lớp, Buổi học), thay bằng thẻ lớp tóm tắt (buổi kế, tiến độ "buổi 8/20", số em cần chú ý) dẫn vào Trang lớp. Bỏ "Mở buổi" ngoài lịch.
4. Ghi sổ bù: buổi đã qua giờ mà chưa bắt đầu có nút "Ghi sổ buổi này" (điểm danh, bài về nhà, điểm, ghi chú) và "Chốt" chuyển thẳng sang Đã dạy, ghi dấu "ghi bù".
5. Các ô "Mốc sau" (13, 15, 16) chuyển về một mục "Sắp có" ở cuối trang hoặc trong menu.
6. Điều hành: "Xóa lớp", đổi khối chuyển vào Cài đặt lớp. Nhật ký truy cập viết bằng lời ("Cô Lan xem hồ sơ em An"), gộp lượt trùng trong 10 phút, lọc theo người / ngày / học sinh.
7. Admin: menu đủ mục (Hệ thống, Chờ duyệt, Thư viện, Giáo trình, Tài khoản); hỏi lại khi gỡ vai; "Chuyển dữ liệu mốc 11" vào mục "Công cụ".
8. Demo: giáo trình đủ bài cho số buổi của lịch; 3 tuần quá khứ có dữ liệu ghi sổ; 1 buổi hôm qua chưa chốt (để thử ghi bù).

**Thao tác (kịch bản)**
- KB0.1 Giáo viên cô Lan: mở Thư viện → bài của Học vụ chỉ có "Xem", "Nhân bản" → Nhân bản → bài nằm ở Của tôi và mở được trình soạn.
- KB0.2 Mỗi vai mở địa chỉ gốc → vào đúng trang đầu (Hôm nay / Trường / Chờ duyệt / Hệ thống).
- KB0.3 Cô Lan: Hôm nay → thẻ lớp 4A → Trang lớp; buổi hôm qua "Chưa ghi sổ" → Ghi sổ buổi này → điểm danh, bài về nhà → Chốt → buổi thành "Đã dạy (ghi bù)".
- KB0.4 Điều hành: Nhật ký → lọc "em An" → thấy câu bằng lời, không lặp.
- KB0.5 Admin: menu có Chờ duyệt → duyệt thay một bài; gỡ vai Học vụ → hộp hỏi lại.

**Kỹ thuật chính:** `KhoBai.tsx` (quyền nút theo người soạn), `accountRoutes.ts` (`#/` → `homeOf`), `MyClasses.tsx` (thẻ tóm tắt), `SessionPanel.tsx` + `server/src/v1/records.ts` (ghi bù: chuyển `planned → done` có cờ `late`), `AccessLog.tsx`, `opsNav.ts` (menu Admin), `server` demo seed.

**Nghiệm thu:** e2e `m12-s0.spec.ts` cho KB0.1–0.5; quyền: người không phải tác giả gọi API sửa bài đã duyệt bị từ chối. Điểm mục tiêu: GV 5.2, ĐH 6.0, HV 5.3, Admin 4.0.

---

### Đợt S1a · Hành trình lớp và thẻ buổi
**Mục tiêu:** mở lớp là thấy cả hành trình: đã dạy gì, kết quả ra sao, sắp dạy gì; mỗi buổi chứa được nhiều mục.

**Nội dung**
1. Tab đầu của Trang lớp là **Hành trình**: dòng thời gian theo tuần, tự cuộn về tuần này; buổi đã qua hiện mặc định; lọc "chỉ buổi chưa ghi sổ".
2. **Thẻ buổi**: ngày giờ, trạng thái (màu theo SPEC §9.2), bài theo lộ trình, các tài nguyên đã gắn, ghi chú chuẩn bị; buổi đã dạy thêm kết quả (có mặt x/y, bài về nhà x/y, điểm nếu là buổi kiểm tra, ghi chú). Bấm thẻ mở ngăn buổi (Trước / Trong / Sau).
3. **Buổi chứa nhiều mục**: bài theo lộ trình điền sẵn; thêm bài, đổi bài, thêm link; sắp thứ tự; xóa mục có hỏi. (Thêm tài nguyên từ thư viện và tệp dùng bộ chọn ở S1b.)
4. Ghi chú chuẩn bị theo buổi.
5. Tab "Buổi học" cũ gộp vào Hành trình; giữ Học sinh, Sổ điểm, Tệp của lớp, Đồng ý, Cài đặt lớp.

**Thao tác**
- KB1a.1 Cô Lan mở 4A → Hành trình cuộn về tuần này → cuộn lên xem 3 tuần trước: mỗi thẻ có kết quả.
- KB1a.2 Thẻ buổi thứ Năm (chưa dạy): bài 7 điền sẵn → "Thêm link" dán link YouTube → viết ghi chú chuẩn bị → đóng, thẻ hiện đủ.
- KB1a.3 Đổi bài: "Đổi bài" → chọn bài 8 → buổi sau tự dời theo lộ trình (hoặc giữ, theo lựa chọn trong hộp hỏi).

**Kỹ thuật chính:** bảng mới `session_items` (buổi, loại: bài / tài nguyên / link, tham chiếu, thứ tự, người thêm, lúc thêm) và `session_prep` (ghi chú); chuyển dữ liệu: buổi hiện có sinh một mục "bài" từ lộ trình. API `GET /classes/:cid/journey?from&to`, `POST/PATCH/DELETE /sessions/:seid/items`. Thành phần mới `ClassJourney.tsx`, `SessionCard.tsx`; `ClassHub.tsx` đổi tab. Dữ liệu course không đổi (không tăng `formatVersion`).

**Nghiệm thu:** e2e `m12-hanh-trinh.spec.ts`; kiểm máy chủ: giáo viên không phải của lớp không thêm được mục; dạy thay thêm được trong thời hạn quyền. Hành trình 60 buổi mở dưới 1 giây.

---

### Đợt S1b · Bộ chọn chung và Thư viện dạng thẻ
**Mục tiêu:** tìm và xem trước được bài, tài nguyên ở mọi nơi; đưa vào buổi bằng 2–3 bấm.

**Nội dung**
1. **Bộ chọn chung** (một thành phần): nguồn Thư viện / Của tôi / Của lớp / Link; tìm theo tên; lọc giáo trình, khối, chủ đề, loại; xem trước bên phải; chọn nhiều. Dùng ở thẻ buổi (giáo viên) và giáo trình (Học vụ, thay ô chọn hiện tại).
2. **Thư viện dạng thẻ:** ảnh bìa (slide đầu), khối, chủ đề, thời lượng, mô tả; "Xem trước", "Dùng cho buổi…" (chọn lớp → buổi), "Nhân bản".
3. Học vụ sửa thông tin mô tả của bài; trước khi gỡ thấy "đang dùng ở N lớp, M giáo trình".

**Thao tác**
- KB1b.1 Cô Lan: thẻ buổi → "Thêm tài nguyên" → Thư viện → lọc khối 4, "động vật" → xem trước → chọn 2 mục → thẻ buổi có 3 mục.
- KB1b.2 Cô Lan: Thư viện → thẻ bài "Vòng đời ếch" → "Dùng cho buổi…" → 4A, thứ Năm → mở 4A thấy bài trong thẻ buổi.
- KB1b.3 Học vụ: Giáo trình Khoa học 4 → thêm lesson bằng bộ chọn → sửa mô tả bài trong Thư viện → thử gỡ: thấy "đang dùng ở 3 lớp".

**Kỹ thuật chính:** `ResourcePicker.tsx` (mới), `KhoBai.tsx` dạng lưới thẻ, `GiaoTrinh.tsx` dùng bộ chọn; cột thông tin mô tả trong bảng thư viện (không đụng dữ liệu course); API `GET /library/:id/usage`.

**Nghiệm thu:** e2e `m12-bo-chon.spec.ts`; đếm bấm: từ thẻ buổi tới khi gắn xong một tài nguyên ≤ 4 bấm (không tính gõ tìm).

---

### Đợt S1c · Tệp và một lối dạy
**Mục tiêu:** đưa được tệp của mình vào bài giảng; tới giờ bấm một nút là dạy, dạy xong quay về đúng buổi.

**Nội dung**
1. Giáo viên tải PDF / ảnh / video / link vào **Của tôi** (giới hạn cỡ theo SPEC), gửi duyệt vào thư viện nếu muốn; Học vụ tải thẳng vào thư viện. "Tệp của lớp" gắn được vào buổi qua bộ chọn.
2. Mở tệp ở mức xem (PDF, ảnh, video trong thẻ mới hoặc khung xem đơn giản); chiếu trong khung có thanh công cụ là mốc 13.
3. **Một lối dạy:** "Bắt đầu buổi" (ở Hôm nay và thẻ buổi) → bài đầu của buổi mở toàn màn, mã + QR ở góc, **thanh buổi** nhỏ: danh sách mục của buổi (bấm để chuyển), số học sinh đã vào, "Kết thúc". Kết thúc → về ngăn Sau buổi để ghi sổ và chốt.
4. Học sinh: vào bằng mã + PIN như hiện tại; màn chờ hiện tên bài đang học.

**Thao tác**
- KB1c.1 Cô Lan: Của tôi → Tải lên `phieu-bai-tap.pdf` → thẻ buổi → Thêm tài nguyên → Của tôi → chọn → mở xem được.
- KB1c.2 Cô Lan: Hôm nay → "Bắt đầu buổi" 4A → bài mở, mã hiện → (máy khác) học sinh nhập mã + PIN → số "đã vào 1" tăng → thanh buổi chuyển sang tệp PDF → Kết thúc → Sau buổi: em đã vào có sẵn "có mặt" → ghi bài về nhà → Chốt.
- KB1c.3 Học vụ: Thư viện → Tải lên video → gắn vào lesson của giáo trình.

**Kỹ thuật chính:** dùng lại kho tệp R2 của mốc 11 (`ClassFiles.tsx`, `MyFiles.tsx`); `TeachShell.tsx` (mới) bọc player + thanh buổi; `Today.tsx` nút Bắt đầu; `LearnApp.tsx` màn chờ có tên bài.

**Nghiệm thu:** e2e `m12-mot-loi-day.spec.ts` (hai trình duyệt: giáo viên và học sinh); từ Hôm nay tới bài chạy kèm mã: 1 bấm. Điểm mục tiêu sau S1: GV 7.0, ĐH 6.3, HV 6.3.

---

### Đợt S2a · Điều hành theo người và theo ngày
**Mục tiêu:** Điều hành mở máy là biết hôm nay trường đang thế nào và xử lý được sự cố tại chỗ.

**Nội dung**
1. Tổng quan trường có khối **Hôm nay**: đang dạy, sắp tới, quá giờ chưa bắt đầu, dạy thay hôm nay.
2. Cảnh báo gom theo loại, mỗi loại có nút xử lý: "Nhắc giáo viên chốt" (ghi nhắc lên Hôm nay của giáo viên), "Báo Học vụ" (lớp sắp hết bài, hiện ở trang đầu Học vụ), "Đổi các buổi sang Ôn tập".
3. **Trang một giáo viên:** lịch tuần, số buổi tuần / tháng, lớp chủ nhiệm, đang dạy thay, buổi chưa chốt.
4. **Dạy thay theo khoảng ngày:** từ trang giáo viên → "Xếp dạy thay" → chọn từ ngày – tới ngày → hệ thống liệt kê buổi bị ảnh hưởng và gợi ý người không trùng giờ → chọn người cho từng buổi hoặc một người cho tất cả → lưu.

**Thao tác**
- KB2a.1 Điều hành: Trường → khối Hôm nay: 1 buổi quá giờ → "Nhắc giáo viên chốt" → (đăng nhập cô Lan) Hôm nay có lời nhắc.
- KB2a.2 Điều hành: Giáo viên → thầy Minh → "Xếp dạy thay" 25–29/11 → 6 buổi → gợi ý cô Hoa → lưu → (cô Hoa) Hôm nay có buổi dạy thay.
- KB2a.3 Điều hành: cảnh báo "lớp 5B còn 2 bài" → "Báo Học vụ" → (Học vụ) trang đầu thấy báo.

**Kỹ thuật chính:** `OpsSchool.tsx` (khối Hôm nay), `TeacherPage.tsx` (mới, route `#/truong/:sid/giao-vien/:uid`), API `GET /schools/:sid/today`, `POST /schools/:sid/substitutions/range`, bảng `notices` (nhắc nhở giữa các vai).

**Nghiệm thu:** e2e `m12-dieu-hanh-ngay.spec.ts`; quyền dạy thay mở đúng khoảng và đóng sau 3 ngày (kiểm máy chủ).

---

### Đợt S2b · Lịch, hàng loạt, giáo trình có số buổi
**Mục tiêu:** Điều hành và Học vụ làm việc với nhiều lớp, nhiều em một lúc; giáo trình không còn "hết bài" bất ngờ.

**Nội dung**
1. Lịch tuần trường: ô có tên giáo viên; lọc theo giáo viên; đánh dấu nghỉ, dạy thay, trùng giờ.
2. Hàng loạt: chọn nhiều ô ở lưới Lịch / Giao bài để giao một lần; chọn nhiều em ở danh sách học sinh để chuyển lớp, in thẻ, xuất Excel.
3. Giáo trình: mỗi lesson có số buổi (mặc định 1); khi gán giáo trình ngắn hơn lịch thì báo và đề nghị (thêm buổi Ôn tập / gán giáo trình tiếp).
4. Trang đầu Học vụ: "Giáo trình đang chạy" (số lớp dùng, lớp gần hết bài, lời báo từ Điều hành).

**Thao tác**
- KB2b.1 Điều hành: Lịch → lọc cô Lan → thấy trùng giờ đánh dấu đỏ → sửa.
- KB2b.2 Điều hành: Học sinh → chọn 3 em → Chuyển sang 4B → hồ sơ đi theo.
- KB2b.3 Học vụ: Giáo trình → lesson "Thí nghiệm" đặt 2 buổi → lớp 4A dời lịch đúng; trang đầu thấy "5B còn 2 bài".

**Kỹ thuật chính:** `ClassSchedule.tsx`, `SchoolPeople.tsx` (chọn nhiều), `GiaoTrinh.tsx` (số buổi), lộ trình trong `server` (khớp lesson theo số buổi), trang đầu Học vụ (`ChoDuyet.tsx` thêm khối).

**Nghiệm thu:** e2e `m12-hang-loat.spec.ts`; lộ trình hai nhánh có lesson 2 buổi sinh 20 buổi đúng (kiểm đơn vị). Điểm mục tiêu sau S2: ĐH 7.8, HV 7.3.

---

### Đợt S3 · Sản phẩm học sinh
**Mục tiêu:** sản phẩm học sinh gửi (link Padlet, Canva, ảnh trên Drive…) nằm đúng buổi, đúng em.

**Nội dung**
1. Ngăn Sau buổi có ô **Sản phẩm học sinh**: dán một hoặc nhiều dòng "tên em – link" (hoặc dán cả đoạn chat), app tự khớp tên, giáo viên sửa chỗ khớp sai.
2. Hiện ở thẻ buổi (số sản phẩm) và hồ sơ học sinh (dòng thời gian).
3. Không giao bài, không chấm trong app (SPEC §0.3).
4. **Cần quyết:** học sinh tự gửi link từ màn vào buổi (sau khi nhập mã + PIN). Đề nghị: làm, vì là lối ngắn nhất và không cần tài khoản học sinh.

**Thao tác**
- KB3.1 Cô Lan: buổi đã dạy → Sản phẩm học sinh → dán 5 dòng → 4 khớp, 1 sửa tay → lưu → hồ sơ em An có link.
- KB3.2 Học sinh: vào buổi → "Gửi sản phẩm" → dán link → giáo viên thấy ở thẻ buổi.

**Kỹ thuật chính:** bảng `student_works` (buổi, học sinh, link, người thêm, lúc thêm); hàm khớp tên (đơn vị test); `SessionPanel.tsx`, `StudentProfile.tsx`, `LearnApp.tsx`.

**Nghiệm thu:** e2e `m12-san-pham.spec.ts`; link chỉ nhận `http(s)`. Điểm mục tiêu: GV 7.8.

---

### Đợt S4 · Admin chi tiết
**Mục tiêu:** Admin quản được trường và hỗ trợ được bất kỳ tài khoản nào.

**Nội dung**
1. Trang **Trường**: bảng số lớp, giáo viên, học sinh, buổi tuần này, người Điều hành; đổi tên, khóa, lưu trữ (hỏi xác nhận); tạo trường kèm mời Điều hành trong một bước. Chỉ số liệu đếm, không mở dữ liệu học sinh (K4).
2. **Tìm tài khoản** theo email hoặc tên (cả giáo viên): trường, vai, lần đăng nhập cuối; đặt lại mật khẩu (tạo liên kết đặt lại), khóa / mở khóa.
3. **Nhật ký hệ thống:** cấp / gỡ vai, tạo / khóa trường, đặt lại mật khẩu.
4. Cần thêm SPEC §15 phần "Admin chi tiết" trước khi code (sẽ trình đoạn văn để duyệt).

**Thao tác**
- KB4.1 Admin: Trường → "Tạo trường" + email Điều hành → trường mới có lời mời chờ.
- KB4.2 Admin: tìm "gv.nam" → thấy trường Hoa Sen, vai Giáo viên → "Đặt lại mật khẩu" → nhật ký ghi lại.

**Nghiệm thu:** e2e `m12-admin.spec.ts`; Admin không đọc được hồ sơ học sinh (kiểm máy chủ). Điểm mục tiêu: Admin 7.0.

---

### Đợt S5 · Diễn tập học kỳ thu nhỏ
**Mục tiêu:** chứng minh mục tiêu chung: đi một vòng 4 tuần qua mọi vai không vấp.

**Nội dung**
1. Demo bước mới "Học kỳ thu nhỏ": trường trống → người dùng tự làm từ đầu theo một danh sách việc hiện trong app (thẻ "Hướng dẫn diễn tập", tắt được). Giữ demo bước 5 có sẵn dữ liệu để xem nhanh.
2. Kịch bản liền mạch (một e2e dài, chạy được tua nhanh ngày giờ):
   - Tuần 0: Admin tạo trường + mời Điều hành; bật Học vụ. Học vụ dựng giáo trình 8 lesson (có 1 lesson 2 buổi), duyệt 2 bài giáo viên gửi. Điều hành nhập giáo viên, học sinh từ Excel, lập 2 lớp, lịch, in thẻ.
   - Tuần 1: giáo viên chuẩn bị buổi (thêm tài nguyên, ghi chú), dạy bằng một lối dạy, học sinh vào bằng mã, ghi sổ, chốt; dán sản phẩm học sinh.
   - Tuần 2: một buổi nghỉ (bài dời), một giáo viên nghỉ 3 ngày (dạy thay theo khoảng), một buổi quên chốt (Điều hành nhắc, giáo viên ghi bù).
   - Tuần 3: lớp sắp hết bài (Điều hành báo Học vụ, Học vụ gán giáo trình tiếp); chuyển 1 em sang lớp khác; đổi chủ nhiệm.
   - Cuối: mỗi vai xem lại: Hành trình lớp, hồ sơ học sinh, nhật ký, trang giáo viên.
3. Sửa các vấp phát hiện trong diễn tập (chỉ sửa nhỏ; việc lớn ghi lại).

**Nghiệm thu:** e2e `m12-dien-tap.spec.ts` xanh; người dùng đi tay đủ 4 tuần; chấm lại cả 4 vai bằng cùng cách đã chấm ở phiên 47, mục tiêu GV ≥ 7.5, ĐH ≥ 7.5, HV ≥ 7.0, Admin ≥ 7.0. Đạt thì trình duyệt mốc 12.

## 3. Các điểm đã quyết (24/11/2026: đồng ý cả bốn điểm đầu; mục 4 duyệt khi tới S4)
1. Mục tiêu chung ở mục 1 và phạm vi "mọi hoạt động" (đặc biệt: phần mốc 13–19 hiện ở "Sắp có").
2. Có thêm đợt S5 (diễn tập) và tách S1, S2 thành a / b / c như trên.
3. S3 mục 4: học sinh tự gửi link sản phẩm từ màn vào buổi.
4. S4: duyệt đoạn SPEC §15 "Admin chi tiết" khi tới đợt.
5. Thứ tự: đề nghị giữ S0 → S1 → S2 → S3 → S4 → S5; có thể đưa S3 lên ngay sau S1a nếu muốn thử sản phẩm học sinh sớm.

## 4. Quan hệ với các mốc
- S0–S5 làm trong mốc 12 (phiên bản `0.12.x`). Phần kéo lên: mốc 14 mục 1 (chuẩn bị buổi) ở S1a–S1b; mốc 13 mục 8 (một chạm vào dạy, phần nhẹ) và mở tệp ở S1c.
- Mốc 13 còn: thanh công cụ trình chiếu, chiếu PDF / Storyline / link trong khung, bộ công cụ lớp học, điện thoại điều khiển. Mốc 14 còn: phần thời gian thực.
