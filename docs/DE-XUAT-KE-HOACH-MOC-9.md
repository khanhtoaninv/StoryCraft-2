# Đề xuất kế hoạch triển khai mốc 9 · Chuẩn hóa thao tác dựng bài

**Trạng thái:** bản 3, **đã duyệt** (18/11/2026, phiên 26): Q1 phương án Y với điều kiện không mất tính năng nào (mục 1.1); Q2–Q4 đồng ý theo đề xuất. Lệnh "code lần lượt tất cả các đợt": đợt 1–3 (`0.9.1`–`0.9.3`).
- Bản 1 đề xuất 6 đợt, sửa cả 10 thao tác.
- Bản 2 thu gọn theo ý chủ sản phẩm: các thao tác dựng bài đã tối ưu, nên chỉ **đo một lần để có bằng chứng**, **bỏ nút Cơ bản ↔ Nâng cao** (đã kiểm: gần như rỗng) và **xác nhận không đổi schema**.

**Căn cứ:** `KE-HOACH-DUNG.md` khối "Mốc 9"; `SPEC.md` 8.5, 8.5.1; `KIEN-TRUC.md` mục 3, 5; mã `app/Panel.tsx`, `app/quickItems.tsx`, `core/types.ts`.
**Nền hồi quy:** `0.8.6` xanh (đơn vị 500/500, máy chủ 15/15, trình duyệt 484/484).

---

## 1. Kết quả kiểm: Cơ bản ↔ Nâng cao trong toàn app

Cờ `adv` chỉ được dùng ở 4 chỗ trong `Panel.tsx`. **Toàn bộ những gì Nâng cao thêm vào là 8 trường:**

| Trường chỉ hiện ở Nâng cao | Áp cho | Có ở quick menu? |
|---|---|---|
| Viền chữ, Màu viền chữ (khi viền ≠ 0), Bóng chữ | Text, Nút | Không |
| Độ đậm (độ mờ) | Text, Nút, Line, Icon, Audio, Video | Chỉ Nền (tấm che) |
| Đầu nét | Line | **Có** (Line) |
| Rộng nhỏ / lớn nhất, Cao nhỏ / lớn nhất | Mọi con **đang xếp theo luồng** trong Block (kể cả Card) | Không |

| Loại | Nút Cơ bản ↔ Nâng cao đổi được gì |
|---|---|
| Text, Nút | 3–4 hàng (viền chữ, màu viền chữ, bóng chữ, Độ đậm) |
| Line | 2 hàng (Đầu nét, Độ đậm) |
| Icon, Audio, Video | 1 hàng (Độ đậm) |
| Hình, Nền | **Không gì** (Độ đậm luôn hiện sẵn) |
| Hotspot, Block, Content Card, Quiz Card, Quiz đối tượng, FreeQuiz | **Không gì**, trừ min / max khi là con theo luồng |

**Kết luận:**
- Nhận định của chủ sản phẩm đúng. Nút đứng đầu Panel của **mọi** đối tượng nhưng chỉ có tác dụng với 3 nhóm nhỏ ở trên. Mức trùng: **8 trong 14 nhóm đối tượng không thay đổi gì khi bật Nâng cao** (Hình, Nền, Hotspot, Block, Content Card, Quiz Card, Quiz đối tượng tính chung 5 loại, FreeQuiz); 6 nhóm còn lại chỉ đổi 1–4 hàng. Trừ min / max cho con trong Block, Nâng cao chỉ có 5 trường riêng của Text, Nút, Line, Icon, Audio, Video.
- Chú thích trong mã nói Nâng cao còn gồm "lề từng cạnh" và "nhiều nội dung": **đã lỗi thời**, hai mục này hiện luôn.
- Ba bài kiểm trình duyệt đang dựa vào nút: `bo-sung.spec.ts` (dòng 45, 201), `m3-block.spec.ts` (dòng 507, 547). `SPEC.md` nhắc nút ở mục 8.5 (dòng 726) và 8.5.1 (dòng 745).

### Đề xuất (phương án Y): bỏ nút, không giấu trường nào
| Trường | Cách xử lý |
|---|---|
| Độ đậm | Hiện luôn ở mọi đối tượng chỉnh được. Hình và Nền đã vậy, nên thành nhất quán. |
| Đầu nét | Hiện luôn ở Line (chỉ 2 lựa chọn). |
| Rộng / cao nhỏ nhất, lớn nhất | Hiện luôn trong mục "Trong Block" (chỉ có với con trong Block). |
| Viền chữ, Bóng chữ | Gộp thành mục gập **"Hiệu ứng chữ"** trong Định dạng của Text và Nút, mặc định đóng. |

Lợi: Panel bớt một hàng đầu, bớt một trạng thái ẩn ("trường đâu mất?"), `SPEC.md` đơn giản hơn. Dữ liệu course **không đổi** (chỉ giao diện), bỏ khóa lưu `panel.advanced`.
Phương án thay thế: **X** = bỏ nút và hiện thẳng 8 trường (Panel Text dài thêm 3–4 hàng); **Z** = giữ nút nhưng chỉ hiện ở Text, Nút, Line, Icon, Audio, Video.

### 1.1. Điều kiện bắt buộc: không mất tính năng nào (chủ sản phẩm, 18/11/2026)
Bỏ nút chỉ được đổi **chỗ hiện** của trường, không được đổi **khả năng chỉnh** hay **dữ liệu**. Cách bảo đảm:
1. **Bản đồ trường trước / sau.** Trước khi sửa, kiểm tay mã `Panel.tsx` và ghi vào `docs/DO-BUOC-MOC-9.md` danh sách mọi trường mà Nâng cao đang mở, theo từng loại đối tượng (đã kiểm 8 trường, mục 1). Sau khi sửa, mỗi trường phải có chỗ hiện tương ứng.
2. **Bài kiểm trình duyệt mới (đợt 2), mỗi loại đối tượng có trường ở Nâng cao:**
   - Text, Nút: mở "Hiệu ứng chữ", đổi Viền chữ, Màu viền chữ, Bóng chữ; Độ đậm. Đọc lại dữ liệu đúng giá trị.
   - Line: Đầu nét, Độ đậm. Icon, Audio, Video: Độ đậm.
   - Con theo luồng trong Block / Card: Rộng, Cao nhỏ nhất / lớn nhất.
   - Hình, Nền, Hotspot, Block, Quiz: Panel **không mất** hàng nào so với hiện tại (so danh sách hàng trước / sau).
3. **Dữ liệu course không đổi:** cùng thao tác thì cùng gói thay đổi (patch). Bài kiểm chạy một chuỗi chỉnh trước và sau, so kết quả giống nhau.
4. **Chỉnh nhiều đối tượng cùng lúc** (chọn nhiều, giá trị lẫn lộn) vẫn chỉnh được 8 trường như cũ.
5. **Quick menu và phím tắt không đổi** (Đầu nét ở quick menu Line vẫn còn).
6. Có trường nào không giữ được thì **dừng và báo**, không tự bỏ.
7. Bài kiểm cũ ở `bo-sung.spec.ts` và `m3-block.spec.ts` được sửa **chỉ phần bấm nút**, không bỏ phần kiểm giá trị.

## 2. Mục tiêu và đợt

| Đợt | Bản | Nội dung | Thước đo đạt / không đạt |
|---|---|---|---|
| **1** | `0.9.1` | **Bộ đo bước** (chỉ bật khi kiểm) cho 10 thao tác và bài mẫu chuẩn; ghi bảng số vào `docs/DO-BUOC-MOC-9.md`. Không đổi hành vi app. | Mỗi thao tác có số đo, chạy 3 lần ra cùng số; bản build thật không có bộ đếm. |
| **2** | `0.9.2` | **Bỏ nút Cơ bản ↔ Nâng cao** theo phương án Y; sửa 3 bài kiểm, ghi "Đề nghị sửa đặc tả". Thao tác nào số đo đợt 1 cho thấy còn dài bất thường thì sửa kèm. | Không còn nút; 8 trường vẫn chỉnh được (bài kiểm mục 1.1 xanh); dữ liệu không đổi; trình duyệt xanh. |
| **3** | `0.9.3` | **Giới hạn bước vào hồi quy** (tệp số bước tối đa mỗi thao tác, lấy từ đợt 1) và **kiểm schema không đổi** (không đổi `formatVersion` 9 nếu chưa ghi nhật ký). | Kiểm đỏ khi bước tăng hoặc schema đổi. |
| **4** | (tay) | **Nghiệm thu:** 1 giáo viên chưa dùng app dựng bài mẫu chuẩn (1 slide, 1 bài học, 3 Task, 1 FreeQuiz) trong 15 phút. | Đạt chỉ tiêu thời gian. |

Mỗi lệnh "code" tăng `0.9.<n>`. Đợt 4 không có mã.

## 3. Cấu trúc dữ liệu: tự quyết, **không đổi schema ở mốc 9**
Lý do: cả bốn điểm còn treo đều có thể thêm sau bằng **khóa tùy chọn mới** (như `config.blockMode` ở bản 2.1: hàm chuyển không cần đổi dữ liệu cũ). Làm thế thì mẫu và dữ liệu đã lưu vẫn hợp lệ, và mốc 10–11 không phải làm lại.

| Điểm | Quyết | Lý do |
|---|---|---|
| Bộ kiểu nền / viền / bóng đặt tên sẵn | Hoãn | Thêm khóa tham chiếu tùy chọn sau; `style` hiện tại giữ nguyên. |
| Con trong Hình co theo cỡ Hình | Hoãn, làm khi có yêu cầu | Con đã lưu theo tọa độ tương đối khung Hình; co theo cỡ là phép tính khi sửa, không cần dữ liệu mới. Sẽ xác nhận lại ở đợt 3. |
| FreeQuiz kéo từ vào ô trống | Hoãn | Là kiểu câu mới, thêm tùy chọn sau. |
| Timeline (`SPEC.md` 2.8, KHUNG) | Giữ KHUNG | Không có trong lộ trình mốc 8–17. |
| Ô thay của mẫu (mốc 10) | Làm ở mốc 10 | `Template` hiện cho phép khóa phụ nên thêm được. |

Nếu đợt 3 phát hiện điểm nào **bắt buộc** đổi cấu trúc thì dừng và báo, không tự đổi.

## 4. Tự quyết đề nghị (ghi `LICH-SU.md` khi duyệt)
- **T1. Một bước** = một lần bấm chuột (kể cả bắt đầu kéo), một phím tắt, hoặc một lần chọn trong hộp thoại hệ điều hành / danh sách thả gốc (chọn tệp, chọn mục). Chuyển Panel / thẻ là bấm nên đã tính, ghi riêng để thấy. Gõ nội dung đếm riêng là "lần gõ". Lý do: kế hoạch đo ba loại riêng; nội dung bài là việc bắt buộc.
- **T2. Bộ đếm nằm ở phía kiểm** (`e2e/buoc.ts`, tiêm vào trang khi kiểm), nên bản build thật không có dòng mã đếm nào. (Bản 2 ghi "trong app, bật bằng cờ"; đổi khi code đợt 1 vì kiểm chạy trên bản build thật.)
- **T3. Số đo đầu** lấy theo cách nhanh nhất hiện có (thanh công cụ, quick menu hoặc phím tắt). Lý do: không thổi phồng mức giảm.
- **T4. Chỉ tiêu bước:** không đặt "giảm 30 %". Giới hạn bước tối đa = số đo đợt 1 (giữ nguyên, không cho tăng), vì các thao tác đã tối ưu.

## 5. Còn cần chủ sản phẩm chốt
| # | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | Phương án Panel | **Đã chốt: Y**, kèm điều kiện mục 1.1 |
| Q2 | Thao tác 1 "tạo slide từ mẫu" chưa có (mẫu slide thuộc mốc 10): đo "thêm slide mới có sẵn Layer Bài học" thay thế? | Đồng ý |
| Q3 | Ai bấm giờ bài mẫu chuẩn 15 phút (1 giáo viên), khi nào? | Một lần, sau đợt 3 |
| Q4 | Ctrl K giữ ở mốc 10? | Giữ |
