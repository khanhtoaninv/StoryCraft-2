# Kế hoạch code: chuẩn hóa chữ bài giảng (bản 1, phiên 38, 21/11/2026)

> Nguồn: `docs/RA-SOAT-CHU.md` (rà soát, mục 8–14). Đề nghị sửa đặc tả ghi ở `docs/nhat-ky/LICH-SU.md` mục "Đề nghị sửa đặc tả", phiên 38. **Đợt 14–16 đã code (`0.10.20`, phiên 38, đã chạy test xanh); đợt 17–19 đã code (`0.10.21`, phiên 38, chưa chạy test).**
> Trang minh họa: artifact "Kịch bản chuẩn hóa chữ" (https://claude.ai/artifact/JegmPF4BE4PbW1RsHECiid).

## 1. Đã chốt (người dùng, phiên 38)
- Ba chế độ cỡ chữ: **1 · theo vai trò**, **2 · theo khối chứa** (bắt về bậc thang), **3 · tự do** (không đụng).
- Một thang duy nhất của course, tính từ **cỡ gốc**; chọn ở cài đặt theme: 32 / 40 / 48 / 56, **mặc định 32**.
- Nút "Chuẩn hóa chữ" đưa về chuẩn; sau đó chỉnh tay được (chỉnh riêng).

## 2. Đề xuất cho các mục còn mở (Claude tự quyết theo lời người dùng "tùy bạn đề xuất"; hỏi lại khi duyệt đợt)

**Q1. Course cũ không tự đổi.** Thang mới chỉ áp khi theme của course có nhóm token `type` (course mới, hoặc course cũ sau khi bấm "Chuẩn hóa chữ" / "Cập nhật theme"). Course cũ vẽ đúng như hiện tại; Panel course hiện dòng "Course dùng cỡ chữ cũ · Chuẩn hóa chữ". *Lý do:* §7.4 "không tự đổi"; tránh làm vỡ bài đang dạy.

**Q2. S / M / L / XL cũ không đổi máy móc sang vai trò.** Khi chuẩn hóa, vai trò lấy theo luật nhận biết (Q4); cỡ cũ chỉ dùng làm gợi ý phụ (L, XL → ứng viên tiêu đề). Chưa chuẩn hóa thì giữ cỡ cũ. *Lý do:* cùng là M nhưng có Text là lệnh, có Text là thân.

**Q3. Trang tài liệu hay trang tự do: app tự nhận, không thêm ô chọn kiểu trang.**
- Luôn là trang tài liệu: Task, Task chung, Note, Script, Lesson plan, Take note, layer mở bằng trigger nằm trong Layer Bài học.
- Layer thường: là trang tài liệu nếu có Block (không tính Block gốc rỗng) chứa từ 2 chữ trở lên, hoặc có từ 3 đối tượng chữ (Text, card, Quiz); còn lại là trang tự do.
- Trên trang tự do: Text chưa có vai trò = chế độ 3; Nút = chế độ 2; card vẫn chế độ 1 bên trong.
- Người soạn đổi được từng Text sang "Tự do" (một mục trong ô Vai trò). *Lý do:* ít ô điều khiển nhất, vẫn có lối thoát.

**Q4. Luật gán vai trò khi chuẩn hóa (Text chưa có vai trò):**
1. Text đầu tiên ở khối vai trò "Tiêu đề" (hoặc Text trên cùng của Block gốc) → Tiêu đề 1 (Task) / Tiêu đề lớn (layer thường).
2. Text ở khối "Lệnh", hoặc nghiêng toàn bộ và ngay dưới tiêu đề → Lệnh.
3. Text đậm toàn bộ, ngắn (≤ 6 từ), đứng đầu một Block con → Tiêu đề 3.
4. Text cỡ cũ S, nằm dưới / cạnh Text khác → Phụ nếu ngắn (≤ 12 từ), không thì Thân.
5. Còn lại → Thân.
- Phần card, Quiz: vai trò cố định theo tên phần (bảng ở mục 4, đợt 16).

**Q5. Chế độ 2 gồm:** Nút; chữ trên Hình; mặt Flashcard; ô đáp án dạng ô màu / ảnh / icon của Quiz Card; ô đáp án Text của FreeQuiz có khung cố định; nhãn trong Audio / Video. Luật: cỡ = bậc lớn nhất của thang (mở rộng thêm 24, 30 cho khối nhỏ) không quá **0,45 chiều cao khối** và chữ dài nhất vừa bề ngang; các khối anh em (cùng card, cùng hàng nút, cùng câu FreeQuiz) cùng một cỡ.

**Q6. Mật độ là giá trị suy ra, tính lúc vẽ, không lưu** (§7.3). Chọn mức lớn nhất trong Thoáng 1,15 / Vừa 1 / Gọn 0,85 / Rất gọn 0,72 sao cho: khung không tràn, card bên trong không tràn, không chữ nào phải ngắt giữa từ; đo ở trạng thái **hiện hết** (đối tượng ẩn lúc đầu, Flow hiện dần, mọi trang câu hỏi). Không vừa ở Rất gọn thì **báo tràn**. Người soạn chọn tay được ở Panel Task / layer (`density`), khi đó mới lưu.

**Q7. Co phi tuyến và sàn theo vai trò** (bảng ở mục 3). A− / A+ của Task chung và Note là đổi mật độ của khung đó.

**Q8. Cân font giữa theme:** áp `font-size-adjust` theo chiều cao chữ x của Inter (0,546) cho mọi font bài giảng, để Inter không đổi, Nunito / Lexend cân theo.

**Q9. Khoảng cách chữ, khoảng dòng theo vai trò** (bảng mục 3). Khoảng cách chữ âm nhẹ cho tiêu đề lớn; thân ≥ 1,4 vì dấu tiếng Việt.

**Q10. Ngưỡng cảnh báo chữ nhỏ 24 (§7.4) giữ nguyên**; thêm gợi ý "Phòng học" (DISCAS) ở cài đặt cỡ gốc, chỉ gợi ý.

**Q11. Màn nhỏ khi dạy (tablet, điện thoại): ngoài kế hoạch này**, bàn ở mốc 12 (màn học sinh).

**Q12. Đặt kế hoạch:** làm thành **đợt 14–19 của mốc 10** (bản `0.10.20`–`0.10.25`), sau khi mốc 10 kiểm tay xong. Phương án khác: tách thành mốc riêng sau mốc 10. **Đã chọn (21/11/2026): đợt 14–19 của mốc 10.**

## 3. Thang (token theme `type`, mặc định)
`cỡ(vai trò, d) = max(sàn, gốc × hệ số × d^α)` (px ở khung 1080, nhân `u`).

| Vai trò | Hệ số | α | Sàn | Gốc 32 · Vừa | Đậm | Dòng | Khoảng cách chữ |
|---|---|---|---|---|---|---|---|
| Tiêu đề lớn / Số lớn | 2,5 | 0,6 | 48 | 80 | 700 | 1,1 | −0,02 em |
| Tiêu đề 1 | 1,875 | 0,6 | 40 | 60 | 700 | 1,15 | −0,015 em |
| Tiêu đề 2 | 1,5 | 0,7 | 33 | 48 | 700 | 1,2 | −0,01 em |
| Tiêu đề 3 | 1,25 | 0,8 | 30 | 40 | 600 | 1,25 | 0 |
| Nhấn | 1 | 1 | 26 | 32 | 600 | 1,35 | 0 |
| Thân | 1 | 1 | 26 | 32 | 400 | 1,4 | 0 |
| Lệnh (nghiêng, màu phụ ≥ 4,5 : 1) | 0,92 | 1 | 25 | 29 | 400 | 1,4 | 0 |
| Nhãn / Nút | 0,83 | 1 | 24 | 27 | 600 | 1,2 | 0 |
| Phụ (màu phụ ≥ 4,5 : 1) | 0,75 | 1 | 24 | 24 | 400 | 1,35 | 0 |

Ghi chú: ở gốc 32 các sàn chạm sớm (Thân 26 khi Gọn). Sàn giữ thứ bậc tối thiểu: Thân 26 > Lệnh 25 > Phụ 24.

## 4. Các đợt

### Đợt 14 · `0.10.20` · Nền thang chữ
- `docs/schema`: token theme `type { base, roles{…}, density{…} }` (tùy chọn); `formatVersion` giữ 10 (khóa tùy chọn, như `0.10.19`). Ba theme có sẵn thêm `type` (gốc 32); tăng `version` theme.
- `src/core/typeScale.ts` (hàm thuần): `roleSize(theme, role, density)`, `boxSize(theme, text, box)`, bậc chế độ 2, sàn, α; `usesTypeScale(course)`.
- Cài đặt theme: ô **Cỡ gốc** 32 / 40 / 48 / 56 + gợi ý "Phòng học" (chọn phòng mẫu, hoặc nhập màn và hàng cuối → cỡ gợi ý theo DISCAS); đổi cỡ gốc qua hàm chỉnh sửa trung tâm, một bước hoàn tác.
- Course cũ: không đổi hình; Panel course hiện dòng "Course dùng cỡ chữ cũ".
- **Xong khi:** kiểm đơn vị cho bảng mục 3 (mọi vai trò × 4 mức × 4 gốc, sàn, thứ bậc đơn điệu); kiểm trình duyệt: đổi cỡ gốc → token đổi, hoàn tác về như cũ; course mẫu cũ chụp hình không đổi.

### Đợt 15 · `0.10.21` · Text, Nút, chữ trên Hình theo vai trò
- `style.role` (tùy chọn): `lg | h1 | h2 | h3 | em | body | cmd | label | aux | free`. Course dùng thang mới: Panel và quick menu thay ô S–XL bằng ô **Vai trò** (kèm "Tự do"); ô cỡ số vẫn có (chỉnh riêng, chấm nhỏ, "Về chuẩn").
- Vẽ: Text / Nút có vai trò → `roleSize`; Nút, chữ trên Hình → chế độ 2; nhãn trong dòng giữ em.
- Thay luật "Đồng bộ cỡ chữ trong Block" (`syncedSizes`) bằng vai trò; cập nhật `LUAT-THIET-KE.md`.
- **Xong khi:** đổi vai trò một Text đổi cỡ, đậm, dòng đúng bảng; Nút trong hàng cùng cỡ; course cũ không đổi.

### Đợt 16 · `0.10.22` · Card, Quiz Card, Quiz đối tượng, FreeQuiz theo vai trò
- Bảng vai trò phần card (ví dụ): Content Card tiêu đề → Tiêu đề 2, mô tả / ví dụ / danh sách → Thân, nhãn / chip / thời lượng → Nhãn, số lớn → Số lớn, đầu cột So sánh → Tiêu đề 3, nút gốc Sơ đồ → Tiêu đề 3, gợi ý Flow → Phụ, mặt Flashcard → chế độ 2. Quiz Card: "Quiz", "Câu x/y", chữ A B C D, chip, tên nhóm → Nhãn; câu hỏi → Tiêu đề 2; đáp án, câu điền, từ gạch chân → Thân; ô màu / ảnh → chế độ 2; Submit, Tiếp, Làm lại → Nút; phản hồi → Nhấn; giải thích → Phụ; điểm tổng → Số lớn. FreeQuiz: Submit → Nút, nhãn → Phụ.
- `card.scale` thành hệ số nhân trên thang (mặc định 1 với course dùng thang mới; course cũ giữ 16 × scale).
- Bỏ cỡ cứng trong `card.css`, `quiz.css` (em) khi dùng thang mới; khoảng cách trong card theo cỡ thân.
- **Xong khi:** 21 mẫu Quiz Card và 5 dạng Content Card: không chữ nào dưới sàn, thứ bậc đúng bảng; Submit FreeQuiz = Nút.

### Đợt 17 · `0.10.23` · Mật độ tự động và chế độ 2
- Đo lúc vẽ (khi soạn và khi dạy): Task, Task chung (theo chế độ hiện: khung nổi / ghim / thay khung), Note, Script, layer tài liệu. Đo ở trạng thái hiện hết; không ngắt giữa từ (`overflow-wrap: normal`); báo tràn tính cả nội dung trong card.
- Panel Task / layer: ô **Mật độ** (Tự động · Thoáng · Vừa · Gọn · Rất gọn), lưu `density` khi chọn tay. A− / A+ của Task chung, Note = đổi mật độ khung.
- Chế độ 2: bậc theo khối, đồng cỡ anh em (Q5).
- **Xong khi:** 40 mẫu Task: không tràn hoặc có báo tràn đúng; Task chung ghim không ngắt giữa từ; đổi Task khi dạy không nhảy cỡ do hiện dần.

### Đợt 18 · `0.10.24` · Nút "Chuẩn hóa chữ" và chuyển dữ liệu
- Nút ở Panel đối tượng / Task / Panel bài học / Menu course, và lệnh Ctrl K. Làm: gán vai trò (Q4), xóa cỡ riêng (hỏi "Giữ chỉnh tay" / "Đưa tất cả về chuẩn"), thêm `type` vào theme nếu chưa có. Một bước hoàn tác; báo số chữ đã đổi.
- 40 mẫu Task hệ thống, 12 dạng trình bày, 20 dạng phổ thông, mẫu card: viết lại bằng vai trò. Mẫu của tôi, gói Task nhập: chuẩn hóa khi chèn (có hỏi).
- Vỏ bài học: số Task → Nhãn; khung Link bỏ px cứng (15 / 13 px) → Thân / Phụ; nút loa theo chế độ 2.
- `font-size-adjust` (Q8); khoảng dòng, khoảng cách chữ theo bảng.
- **Xong khi:** chuẩn hóa `course-thu-nghiem.json` → 7 điều kiểm ở đợt 19 đạt; hoàn tác về đúng bản cũ.

### Đợt 19 · `0.10.25` · Kiểm toàn diện
Kiểm trình duyệt chạy trên 40 mẫu Task + 40 layer card + 4 cỡ màn, sau chuẩn hóa: (1) không chữ dưới sàn vai trò; (2) thứ bậc đơn điệu trong trang; (3) không tràn / không cắt trong card (hoặc có báo tràn); (4) không ngắt giữa từ; (5) anh em cùng cỡ; (6) tương phản Lệnh / Phụ / Nhãn ≥ 4,5 : 1 ở mọi theme và bộ màu; (7) đổi theme thì chiều cao chữ x lệch ≤ 3 %. Ghi kết quả vào `LUAT-THIET-KE.md`.

## 5. Rủi ro
- Đổi cách vẽ card đụng nhiều kiểm cũ ghi cứng cỡ (`m6-*`, `m7-*`, `m10-*`): chỉ áp cho course dùng thang mới; course mẫu kiểm cũ giữ thang cũ.
- Đo mật độ lúc vẽ tốn thời gian khi có nhiều Task: đo theo Task đang hiện, ghi nhớ kết quả theo phiên bản dữ liệu.
- Luật gán vai trò (Q4) có thể đoán sai: luôn hỏi trước, có hoàn tác, chỉnh tay được.
