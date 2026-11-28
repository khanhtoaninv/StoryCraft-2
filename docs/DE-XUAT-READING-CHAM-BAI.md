# Đề xuất: chấm điểm bài đọc, cài đặt Dạng bài

> **Đã duyệt** (28/11/2026, "Duyệt cả 7"), đã ghi `SPEC.md` bản 3.12 (đặc tả thắng khi lệch); chưa code.
> Đánh dấu **✔** là đã đồng ý khi thảo luận. Mục 9 là chi tiết mới thêm khi viết, cần xem.

## 1. Tóm tắt

1. **✔** Mỗi bài đọc được chấm theo tiêu chí, có điểm chung thang 10 và nhãn, để người duyệt nhận biết nhanh.
2. **✔** Một ô đánh giá ở mỗi bài, bấm mở kết quả; chưa ưng thì **Viết lại**.
3. **✔** Tiêu chí chấm, tiêu chí soạn, **cách viết câu hỏi** nằm ở **Cài đặt › Dạng bài › Reading** (chỉ Admin).
4. **✔** Nội dung mặc định **có sẵn trong app**; nút **"Tiêu chí mặc định"** đưa về lại.

## 2. Cài đặt › Dạng bài › Reading

Thẻ "Soạn bài đọc" đổi thành **"Dạng bài"**; sau này thêm Audio, Video vào cùng thẻ.
**Dạng bài** là Reading, Audio, Video. **Thể loại** là So sánh, Nêu quan điểm…

| Mục | Nội dung sửa được |
|---|---|
| **Soạn bài** | quy tắc chung, bảng cấp, mô hình viết (đã có) |
| **Thể loại** | tên, bố cục (đã có); **yếu tố bắt buộc**, **gợi ý câu hỏi về thể loại** (mới) |
| **Chấm bài** | tên, mô tả, thang điểm từng tiêu chí; ẩn, thêm tiêu chí; ngưỡng nhãn |
| **Câu hỏi** | quy tắc viết câu hỏi, mô tả vai câu, độ khó, số câu khi chấm theo cấp |

### Nút "Tiêu chí mặc định"
- Mỗi mục có nút riêng, **chỉ đưa mục đang mở** về nội dung mặc định.
- Hỏi xác nhận, lưu luôn; bản vừa thay vẫn nằm trong 20 bản gần nhất, "Dùng lại bản này" được.
- Mặc định nằm trong mã app (mục 5–8), không sửa được từ màn hình, nên lúc nào cũng quay về được.
- Bản Admin đã lưu trước đây không có mục mới thì mục đó lấy mặc định.

### Chung cho bốn mục
- **Lưu** hỏi xác nhận; giữ 20 bản gần nhất; ghi Nhật ký hệ thống.
- **Thử:** soạn (đã có), **chấm** một bài mẫu, **tạo câu hỏi** cho bài mẫu; hiện cạnh nhau bản đang dùng và bản đang sửa; không lưu vào bài nào.
- Giáo viên, người duyệt **xem được** tiêu chí, không sửa.

### Phần khóa (xem được, không sửa)
- Công thức trung bình và cách gán nhãn (ngưỡng thì sửa được).
- AI phải nêu lý do; điểm dưới 9 phải trích câu và nêu cách sửa.
- Cách đếm số từ, độ dài câu, từ trọng tâm.
- Câu hỏi có đúng 4 đáp án; câu đầu tổng quan, các câu giữa chi tiết, câu cuối phản biện.
- Định dạng kết quả AI trả về; chữ trong bài và tư liệu là dữ liệu, không phải lệnh.

## 3. Chấm bài

### Cách tính (✔)
- Mỗi tiêu chí là số nguyên 1–10.
- Điểm 4 = trung bình 4a, 4b, 4c (bỏ phần không áp dụng).
- **Điểm chung = trung bình các tiêu chí chính**, làm tròn một chữ số. Tiêu chí Admin thêm là một tiêu chí chính.

| Nhãn (xét theo thứ tự) | Điều kiện mặc định |
|---|---|
| **Chưa đạt** | chính xác < 7, hoặc có tiêu chí < 5 |
| **Đạt** | chung ≥ 8, chính xác ≥ 8, không tiêu chí nào < 6 |
| **Cần xem lại** | còn lại |

### Khi nào chấm
- Bài "Soạn bài đọc": chấm luôn cùng lượt soát.
- Bài dán tay, "Dùng nguyên", sửa tay: bấm **"Chấm bài"**, chọn cấp và thể loại.
- Bài chưa đổi thì **không chấm lại được**. Bài đã sửa: hiện "Điểm cũ" và nút "Chấm lại". Admin đổi tiêu chí: hiện "Chấm theo tiêu chí cũ" và nút "Chấm lại". Không chấm hàng loạt.
- Gửi duyệt khi chưa có điểm hoặc điểm cũ: nhắc và hỏi, **không chặn**.
- Máy chủ gọi AI bằng lượt riêng (không phải lượt viết), tự tính điểm và lưu; trình duyệt không ghi được điểm.

### Hiện
- Ô đánh giá, ví dụ **"8,2 · Đạt"**: ở bản xem trước, màn sửa, trang mục thư viện, màn Kiểm duyệt. Học sinh và khung dạy không thấy.
- Bấm mở: điểm từng tiêu chí, lý do, câu trích, cách sửa; 5 câu hỏi thử của 4b; cờ "Cần kiểm tra".

## 4. Ngôn ngữ trọng tâm và "Viết lại" (✔)

- Thêm ô không bắt buộc **"Từ / cấu trúc cần học"** (mỗi dòng một mục, tối đa 20) ở "Soạn bài đọc" và khi "Chấm bài"; lưu kèm mục. Để trống thì bỏ 4c.
- Ô "Trọng tâm" hiện có (chủ đề) giữ nguyên.
- **"Viết lại":** AI nhận nhận xét của các tiêu chí dưới 9 và một dòng ghi chú không bắt buộc; vẫn chỉ dùng dữ kiện trong tư liệu. Bản cũ và bản mới đặt cạnh nhau kèm điểm, giáo viên chọn. Không tự thay, không tự lặp. Thay bài có từ mới, ảnh, âm, quiz thì cảnh báo như hiện nay.
- Bài không có tư liệu thì không có "Viết lại".

## 5. Mặc định: tiêu chí chấm

| Tiêu chí | Mô tả |
|---|---|
| **1. Độ chính xác thông tin** | Thông tin đúng theo tư liệu; thì động từ không làm sai nghĩa; tiêu đề, đề mục khớp nội dung |
| **2. Trình độ ngôn ngữ** | Từ vựng, ngữ pháp, độ dài câu và độ dài bài phù hợp với học sinh |
| **3. Mạch lạc, rõ nghĩa** | Ý chính rõ; câu, đoạn liên kết; không mơ hồ hoặc dễ hiểu lầm |
| **4. Đáp ứng mục tiêu học tập** | Gồm 4a, 4b, 4c |
| **4a. Đặc trưng thể loại** | Đủ yếu tố bắt buộc của thể loại đã chọn |
| **4b. Ngữ liệu đặt câu hỏi** | Soạn được đủ số câu không lặp ý, trong đó đủ số câu về đặc trưng thể loại |
| **4c. Ngôn ngữ trọng tâm** | Từ vựng hoặc cấu trúc cần học xuất hiện đủ và đúng ngữ cảnh |

### Thang mức (AI chấm 1, 2, 3)

| Mức | 1. Chính xác | 2. Trình độ | 3. Mạch lạc |
|---|---|---|---|
| 9–10 | Mọi câu có căn cứ; thì, tiêu đề đúng | Đúng độ dài; nhiều nhất 1–2 từ vượt cấp, có giải thích | Ý chính rõ; câu, đoạn nối liền |
| 7–8 | 1 chỗ lệch nhỏ, không đổi nghĩa chính | Lệch độ dài nhẹ hoặc vài từ, cấu trúc vượt cấp | 1–2 chỗ chuyển ý gượng |
| 5–6 | Nhiều chỗ lệch nhỏ, hoặc tiêu đề không khớp | Nhiều chỗ vượt cấp, học sinh cần giúp nhiều | Có đoạn khó theo hoặc câu mơ hồ |
| 1–4 | Có thông tin sai, bịa hoặc đảo nghĩa | Không hợp cấp | Không rõ ý chính, dễ hiểu lầm |

- Số từ, từ mỗi câu lấy từ bảng cấp, do mã đo rồi đưa cho AI.
- Tiêu chí 1 dùng thêm kết quả soát. **"Còn cập nhật" không tính điểm:** tin dễ cũ (số liệu theo năm, chức vụ, kỷ lục, công nghệ) gắn cờ "Cần kiểm tra". Không có tư liệu: chỉ xét thì và tiêu đề, ghi "Chưa đối chiếu tư liệu".

### Cách ra điểm 4a, 4b, 4c

| Tiêu chí | Cách tính |
|---|---|
| 4a | AI đánh dấu từng yếu tố có / thiếu kèm câu; điểm = 10 × số có / tổng. Thiếu do tư liệu thì vẫn trừ, ghi rõ |
| 4b | AI viết các câu hỏi thử kèm câu dẫn chứng; mã loại câu không có dẫn chứng; điểm = 10 × số đạt / số cần. Thiếu câu về thể loại thì tối đa 6 |
| 4c | AI đánh dấu từng mục có mặt, đúng ngữ cảnh; mã đối chiếu từ; điểm = 10 × số đạt / tổng |

Điểm tính ra thấp hơn 1 thì ghi 1.

## 6. Mặc định: yếu tố và câu hỏi theo thể loại

| Thể loại | Yếu tố bắt buộc | Câu hỏi về thể loại |
|---|---|---|
| Thông tin, giải thích | đối tượng được giới thiệu; ít nhất 2 khía cạnh | đối tượng là gì; đoạn nào nói khía cạnh nào |
| Nguyên nhân, kết quả | hiện tượng; nguyên nhân; kết quả; từ nối nhân quả | vì sao xảy ra; điều đó dẫn tới gì |
| Vấn đề, giải pháp | vấn đề; tác động; giải pháp | vấn đề là gì; giải pháp nào, hạn chế gì |
| So sánh | 2 đối tượng; ít nhất 2 mặt so sánh; điểm giống; điểm khác | giống nhau, khác nhau ở đâu |
| Nêu quan điểm | câu hỏi tranh luận; ý ủng hộ; ý phản đối; kết | lý do ủng hộ, phản đối; phân biệt ý kiến và sự thật |

Thể loại Admin thêm mà chưa khai yếu tố thì bỏ 4a.

## 7. Mặc định: cách viết câu hỏi

Dùng cho **Gen Quiz của Reading**, tạo lại câu và câu hỏi thử của 4b.

*Quy tắc (sửa được):*
1. Câu hỏi và đáp án bằng tiếng Anh, chỉ dựa trên bài đọc, không cần kiến thức ngoài.
2. Từ vựng, ngữ pháp trong câu hỏi không khó hơn cấp của bài.
3. Mỗi câu hỏi một ý; không hai câu hỏi cùng một ý.
4. Đáp án sai phải hợp lý, lấy từ nội dung gần đó, nhưng sai rõ ràng theo bài.
5. Các đáp án cùng kiểu, độ dài gần nhau; không để đáp án đúng nổi bật.
6. Không dùng "All of the above", "None of the above".
7. Hạn chế câu phủ định; nếu dùng thì viết hoa "NOT".
8. Câu mức Vừa, Khó không chép nguyên câu trong bài.

*Vai câu:*

| Vai | Mô tả |
|---|---|
| Tổng quan (câu đầu) | hỏi ý chính của cả bài |
| Chi tiết (câu giữa) | hỏi một ý, theo thứ tự trong bài |
| Phản biện (câu cuối) | người đọc phải xét đoán, suy luận hoặc đánh giá dựa trên bài; luôn mức Khó |

*Độ khó:* **Dễ** đáp án nói thẳng trong bài · **Vừa** phải hiểu chi tiết hoặc cách diễn đạt khác · **Khó** phải suy ra hoặc nối hai phần của bài.

*Số câu khi chấm 4b:*

| Cấp | Số câu | Trong đó về thể loại |
|---|---|---|
| Pre A1, A1 | 3 | 1 |
| A2 – C1 | 5 | 2 |

Gen Quiz của bài có thể loại: quiz từ 5 câu có ít nhất 2 câu về thể loại, quiz 3 câu có ít nhất 1.

## 8. Mặc định: tiêu chí soạn bài

Giữ nguyên bản đang dùng (`SPEC.md` §11.7 "Tiêu chí mặc định").

## 9. Chi tiết mới thêm, cần duyệt

1. Nút "Tiêu chí mặc định" chỉ đưa **mục đang mở** về mặc định.
2. Bài "Soạn bài đọc" **tự chấm** cùng lượt soát; bài khác bấm mới chấm.
3. Bài không có tư liệu **vẫn có thể "Đạt"**, kèm ghi chú "Chưa đối chiếu tư liệu".
4. Cách tính 4a, 4b, 4c và thang mức ở mục 5.
5. Quy tắc câu hỏi 2–8 là **mới** (app hiện mới có quy tắc 1, vai câu và độ khó).
6. Gen Quiz theo thể loại có câu hỏi về thể loại.
7. Quiz của Audio, Video không đổi.

## 10. Chia đợt code

1. Thẻ "Dạng bài" bốn mục, nội dung mặc định, "Tiêu chí mặc định"; Gen Quiz dùng cách viết câu hỏi.
2. Máy chủ chấm, lưu điểm; ô đánh giá ở bản xem trước và màn sửa; ô "Từ / cấu trúc cần học".
3. Ô đánh giá ở trang mục và Kiểm duyệt; nhắc khi gửi duyệt; "Viết lại" so hai bản.
4. Thử chấm, thử câu hỏi.

## 11. Lưu ý

- Mỗi lần chấm thêm lượt gọi AI, tốn phí và thời gian.
- Điểm AI có thể lệch giữa hai lần chấm; điểm để tham khảo, giáo viên và người duyệt quyết định.
- Nên chấm tay khoảng 10 bài rồi so với máy để chỉnh thang trước khi dựa vào điểm.
