# Đề xuất mô hình chuẩn hóa thông số khối (màu, viền, bóng, bo)

> Bản 2 (phiên 40, 22/11/2026; đã ghi chốt và tự quyết ở mục 6). Tài liệu thảo luận, **chưa duyệt, chưa code**. Không thay `SPEC.md`; khi duyệt thì ghi "Đề nghị sửa đặc tả" vào `LICH-SU.md`.
> Phạm vi: lớp **bài giảng** (khối trong slide, layer, Task, card). Không áp cho UI của app (Soft Mono, §9).

## 1. Mục tiêu
Người soạn chỉ chọn **màu nền** và **cỡ khối**; mọi thông số còn lại (màu viền, màu bóng, màu chữ trên khối, độ dày viền, độ lớn bóng, bo góc, lề trong) **tự suy ra** từ hai giá trị đó theo một bộ công thức chung cho mọi khối. Chỉnh tay vẫn được và thắng công thức; "Về theme" xóa chỉnh tay.

## 2. Tham khảo chuẩn

### 2.1 Apple (HIG, WWDC25 "Get to know the new design system")
- **Ba kiểu hình** dùng để dựng bố cục đồng tâm: *cố định* (bo không đổi), *viên thuốc* (bo = ½ chiều cao khung), *đồng tâm* (bo = bo của khung cha − khoảng cách từ góc con tới góc cha, tức trừ lề trong).
- Đồng tâm có **bo tối thiểu**: tính ra dưới mức tối thiểu thì dùng mức tối thiểu; tính ra 0 thì góc vuông.
- Nút điều khiển: cỡ nhỏ / vừa dùng chữ nhật bo góc, cỡ lớn dùng viên thuốc.
- Cân thị giác: căn giữa theo toán khi hợp, lệch nhẹ khi cần cân mắt.
- (Theo hiểu biết chung về HIG, chưa trích nguyên văn): đường phân cách là nét mảnh 1 pt; màu ngữ nghĩa (label, secondaryLabel, separator) tự đổi theo nền sáng / tối; độ đậm biểu tượng khớp độ đậm chữ đi cùng.

### 2.2 Material Design 3
- **Thang bo** (bậc rời, không tính liên tục): None 0, Extra small 4, Small 8, Medium 12, Large 16, Extra large 28, Full (viên thuốc). Bản Wear OS có giá trị khác (18 / 26 / 32–36), nên coi các con số là **ví dụ của một thang bậc**, không phải luật.
- **Độ nổi** (theo hiểu biết chung): 6 mức 0 / 1 / 3 / 6 / 8 / 12 dp; bóng gồm hai lớp (bóng chính có hướng và bóng môi trường mờ), mức càng cao thì độ lệch và độ nhòe càng lớn.

### 2.3 Radix Colors (thang 12 bậc từ một sắc)
- Bậc 1–2: nền trang; 3–5: nền thành phần (thường / di chuột / đang chọn); **6: viền mảnh khối không tương tác** (card, thanh, ô cảnh báo); **7: viền khối tương tác**; **8: viền đậm, vòng focus**; 9–10: nền đặc; 11–12: chữ.
- Ý chính: **viền là màu cùng sắc với nền, đậm hơn một bậc xác định**, không phải xám chung.

### 2.4 WCAG 2.2
- Chữ thường ≥ 4,5 : 1, chữ lớn ≥ 3 : 1 (1.4.3).
- Thành phần không phải chữ (viền nút, ô chọn, icon mang nghĩa) ≥ 3 : 1 với màu kề bên (1.4.11). Viền trang trí không bắt buộc.

### 2.5 Không gian màu OKLCH
Đổi độ sáng L trong OKLCH giữ cảm nhận sắc độ ổn định hơn HSL; app đã dùng (`autoColor.ts`: `hexToOklch`, `TONE_L`, `MAX_CHROMA 0,16`).

## 3. Hiện trạng trong app (rà soát phiên 40)
| Thông số | Đang có | Áp cho |
|---|---|---|
| Màu viền từ nền | `borderFor` (cùng sắc, tối hơn, tách nền ≥ 1,6 : 1) | Khối có nền riêng, ô đáp án Quiz |
| Màu bóng từ nền | `shadowFor`, `tintShadow` (bóng nhòe 35 %) | Khối có nền riêng |
| Màu chữ trên nền | `inkFor` (≥ 4,5 : 1 trong ứng viên đen / trắng) | Card, nhãn, ô số |
| Nền phụ | `subTone` | Tag, ô phụ trong card |
| Bo | `autoRadius` = clamp(round(0,12 s), 4, 48), ≤ s/2 | Nút; ô đáp án; Text / Hình khi tick |
| Viền | `autoBorder` = clamp(round(s/80), 2, 6) | như trên |
| Bóng | `autoShadowScale` = clamp(s/400, 0,5, 2) nhân bóng theme | Text / Hình / Nút |
| Bo phần con card | `calc(--lc-radius × 0,4 / 0,5 / 0,6)` viết cứng | Phần con card / Quiz |
| Khung card / Quiz / Bài học | Token cố định `card.radius 20`, `border 2`, `pad 20`, `gap 12`; `lesson.frameRadius 24`, `framePad 28`; `shell.pad/gap 20` | Không co theo cỡ |

**Khoảng trống:** công thức có nhưng không phủ hết; khung ngoài card, Block, khung Bài học không dùng; bo con không đồng tâm với bo cha; chưa có thang bậc; bóng chỉ một lớp; viền không phân biệt tương tác / trang trí.

## 4. Mô hình đề xuất

### 4.1 Hai giá trị gốc
- **F** = màu nền của khối (nền trong suốt → lấy màu nền nơi khối nằm: Block cha › layer › `color.paper`).
- **s** = cạnh ngắn của khối, đơn vị logic ở khung 1080 (đã chia `u`).
- Phụ: **P** = màu nền bên dưới khối (để tính tương phản viền và bóng).

### 4.2 Màu suy từ F (OKLCH: F = L, C, H)
| Màu | Công thức | Kiểm |
|---|---|---|
| **Viền trang trí** | L' = L − 0,12 (nền sáng, L ≥ 0,6) hoặc L + 0,14 (nền tối); C' = min(C × 1,1, 0,16); H giữ | tách F ≥ 1,6 : 1 (giữ `borderFor`) |
| **Viền tương tác** (Nút, ô đáp án, ô gõ) | như trên, dò tiếp tới khi tách **P** ≥ 3 : 1 | WCAG 1.4.11 |
| **Bóng** | L = 0,25, C = min(C, 0,04), H giữ; độ trong theo mức bóng (§4.5) | nền rất tối (L < 0,3) thì bỏ bóng, dùng viền sáng |
| **Chữ chính** | `inkFor(F, [ink, onPrimary])` ≥ 4,5 : 1 | sẵn có |
| **Chữ phụ** | pha chữ chính với F 30 % (giữ ≥ 4,5 : 1, không đạt thì giảm pha) | |
| **Nền phụ** (tag, ô trong khối) | L ± 0,04 (`subTone`) | |
| **Icon / ô số / ký hiệu** | như chữ chính (ký hiệu theo chữ, §3 hiện có) | ≥ 3 : 1 |
| **Chữ trên ảnh** | không đo được ảnh → thêm **lớp mờ** đen 40–55 % dưới chữ, chữ trắng | |

### 4.3 Bo góc: ba kiểu theo Apple + một thang bậc
- **Cố định theo cỡ** (khối ngoài cùng: Block có nền, card, khung Quiz, Hình, khung Bài học):
  R = snap(clamp(0,12 s, 4, 48)) vào **thang bậc** `0 · 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48`, và ≤ s / 2.
- **Viên thuốc** (Nút cao < 96, chip, tag, nhãn, thanh tiến độ): R = h / 2.
- **Đồng tâm** (mọi khối nằm trong khối có bo: phần con card, ô đáp án, ảnh trong card, Block con có nền):
  R_con = max(R_min, R_cha − pad_cha), R_min = 4. Thay các hệ số cứng 0,4 / 0,5 / 0,6.
- Khối nằm sát mép cha (pad = 0, ví dụ ảnh tràn đầu card) → R_con = R_cha ở góc sát mép, 0 ở góc trong.

### 4.4 Độ dày viền: thang bậc theo s
| s | < 160 | 160–399 | 400–639 | ≥ 640 |
|---|---|---|---|---|
| Viền | 2 | 3 | 4 | 5 (tối đa 6 khi nhấn mạnh) |
Giống `autoBorder` hiện có nhưng **bậc rời** để các khối gần cỡ nhau cùng độ dày. Mảnh nhất 2 (ở khung 1080 ≈ 1 px trên màn 540; dưới mức này máy chiếu không thấy). Viền đang chọn / focus = viền + 2.

### 4.5 Bóng: 4 mức, hai lớp
| Mức | Dùng cho | Lớp chính (y / nhòe) | Lớp môi trường (y / nhòe) | Độ trong |
|---|---|---|---|---|
| 0 | Phẳng (mặc định Block, Text) | — | — | — |
| 1 | Nghỉ: card, Nút, Hình có nền | 2 / 6 | 0 / 2 | 12 % / 8 % |
| 2 | Nổi: card đang kéo, Flashcard, thẻ kéo | 6 / 18 | 1 / 4 | 14 % / 8 % |
| 3 | Phủ: khung nổi, layer phụ, Quiz Card mở | 16 / 40 | 2 / 8 | 18 % / 10 % |
Số đo nhân `autoShadowScale(s)` (0,5–2) như hiện có; màu theo §4.2. Bóng đặc (kiểu "clay", `0 6px 0`) giữ là **kiểu riêng** của theme, không nằm trong thang.

### 4.6 Lề trong và khoảng (để bo đồng tâm có nghĩa)
- pad = snap(R × 1, thang `space`), tối thiểu `space.sm`: khối bo lớn thì lề lớn, giữ R_con dương.
- gap giữa con = pad × 0,6 (snap thang `space`).
- Trong trang tài liệu (Task, Note): pad / gap nhân **mật độ** như chữ (đã có cho chữ ở §7.5).

## 5. Áp cho từng khối (đề xuất)
| Khối | Màu | Bo | Viền | Bóng |
|---|---|---|---|---|
| Block (có bật nền) | §4.2 | cố định theo s | trang trí | 0 |
| Text có nền | §4.2 | cố định | trang trí | 0 |
| Hình | §4.2 (ảnh: theo màu nền dưới ảnh) | cố định / tròn | trang trí | 1 khi bật |
| Nút | §4.2 | viên thuốc (h < 96) hoặc cố định | **tương tác** | 1 |
| Icon / Audio / Video | §4.2 | tròn / cố định | tương tác | 1 |
| Content Card khung | §4.2 | cố định theo s | trang trí | 1 |
| Phần con card (tag, chip, ảnh, ô) | nền phụ / theo F | đồng tâm / viên thuốc | trang trí | 0 |
| Quiz Card khung | §4.2 | cố định | trang trí | 1 |
| Ô đáp án, thẻ kéo, ô gõ | §4.2 | đồng tâm (thay `useOptAuto`) | tương tác | 0 / 2 khi kéo |
| Flashcard mặt | §4.2 | đồng tâm với card | trang trí | 2 |
| Khung Bài học | `lesson.frameBg` | cố định theo s khung | trang trí | 1 |
| Nút số Task, menu | §4.2 | viên thuốc / tròn | tương tác | 0 |
| Khung nổi (Note, Video, Script) | nền giấy | cố định | — | 3 |
| Khung Link | (đang giữ px, tự quyết 0.10.21) | — | — | 3 |

## 6. Đã chốt và tự quyết (phiên 40, sau góp ý của người dùng)

### 6.1 Người dùng đã chốt
1. **Màu cơ sở khi nền trong suốt** (thay cho §4.1):
   - **Nền rỗng** (không chọn màu): dùng **màu mặc định của theme** làm nền hiệu lực để tính nền phụ và chữ. Người soạn chỉnh tay màu viền được; khi đã chọn màu viền thì **màu viền trở thành màu cơ sở** để tự tính màu bóng và màu chữ (bóng cùng sắc với viền, chữ theo tương phản với viền / nền hiệu lực).
   - **Nền có độ trong** (alpha < 1): bản chất vẫn có màu nền, **màu đó vẫn là màu cơ sở**. Màu viền, bóng suy từ màu đó (bỏ alpha); riêng phép đo tương phản chữ và viền dùng màu **đã pha** với màu nền bên dưới P.
2. **Phạm vi áp (Q7):** chỉ **course mới và các mẫu trong app** (mẫu hệ thống, mẫu dựng sẵn). **Course cũ không đổi**, không có lệnh "Chuẩn hóa khối" cho course cũ ở đợt này. Ghi nhận: người dùng có thể bổ sung sau nếu cần.

### 6.2 Tự quyết theo lý thuyết của các mô hình chuẩn (cần duyệt lại)
| Mục | Quyết | Lý do |
|---|---|---|
| Bo khối ngoài (Q2) | R = 12 % cạnh ngắn, kẹp 4–48, **snap vào thang bậc** `0·4·8·12·16·20·24·32·40·48`, ≤ s/2 | Material dùng thang bậc rời để các khối gần cỡ nhau cùng bo, tránh số lẻ; giữ 12 % của app (đã người dùng duyệt 16/11) làm gốc nên khối cũ ít đổi. Không chia S/M/L vì app đã có cạnh ngắn thật |
| Bo con (Q3) | **Đồng tâm** cho mọi khối con có cha bo: R_con = max(4, R_cha − pad_cha); **viên thuốc** cho chip / tag / Nút thấp (h < 96): R = h/2 | Apple WWDC25: bo con = bo cha − khoảng cách góc; thay các hệ số cứng 0,4 / 0,5 / 0,6 |
| Bóng (Q4) | 4 mức (phẳng / nghỉ / nổi / phủ), hai lớp; mỗi loại khối có mức mặc định (§5); người soạn chọn mức, không gõ chuỗi CSS; bóng đặc kiểu "clay" giữ là kiểu riêng của theme | Material: độ nổi theo mức, hai lớp bóng; dễ nhất quán |
| Viền tương tác (Q5) | **Bắt buộc ≥ 3 : 1** với nền bên dưới cho Nút, ô đáp án, ô gõ, ô chọn; viền trang trí giữ ≥ 1,6 : 1 | WCAG 1.4.11; Radix tách viền bậc 6 (trang trí) và 7–8 (tương tác) |
| Lề trong (Q6) | Khung card / Quiz / Bài học: pad = snap(R, thang `space`), tối thiểu `space.sm`; **chỉ áp khi tạo course mới / mẫu**, token theme vẫn là giá trị gốc người soạn đổi được | Giữ bo đồng tâm dương; không đụng course cũ (theo 6.1) |
| Chữ trên ảnh (Q8) | **Mặc định bật lớp mờ** đen 40 % dưới chữ khi chữ nằm trên ảnh; người soạn tắt được | Không đo được màu ảnh nên không bảo đảm 4,5 : 1 bằng tính toán |

## 6.3 Chốt thêm (người dùng, phiên 40)
- **Màu nền hiệu lực khi nền rỗng (tự quyết):** `color.card` cho khối (Text, Hình, Nút, card, ô đáp án…); `color.paper` cho Block gốc, trang và layer. Lý do: `card` là màu mặt khối của theme (đã là nền mặc định của Nút, Audio, Icon), `paper` là nền trang nên khối không nền hòa vào trang.
- **Phạm vi mẫu:** hiện chỉ áp cho **mẫu hệ thống và mẫu dựng sẵn**. **Sau khi chức năng được cập nhật, áp cả "Mẫu của tôi"** (mẫu tự lưu): tức khi mở / chèn mẫu tự lưu thì chuẩn hóa như khối mới, kể cả mẫu đã lưu trước đó. Cách xử lý chi tiết (tự động hay hỏi, giữ chỉnh tay) để quyết khi làm đợt đó.

## 7. Nguồn
- Apple, WWDC25 "Get to know the new design system": https://developer.apple.com/videos/play/wwdc2025/356/
- Apple, SwiftUI `ConcentricRectangle`: https://developer.apple.com/documentation/swiftui/concentricrectangle
- Apple, `Edge.Corner.Style.concentric(minimum:)`: https://developer.apple.com/tutorials/data/documentation/swiftui/edge/corner/style/concentric(minimum:).md
- Ghi chú WWDC25 356: https://wwdcnotes.com/documentation/wwdc25-356-get-to-know-the-new-design-system/
- Corner concentricity in SwiftUI (iOS 26): https://nilcoalescing.com/blog/ConcentricRectangleInSwiftUI
- Concentric border radius (web): https://jakub.kr/work/concentric-border-radius
- Material Design shape: https://material.io/design/shape/applying-shape-to-ui.html
- Material 3 Wear Shapes (giá trị bậc): https://developer.android.com/reference/kotlin/androidx/wear/compose/material3/Shapes
- Radix Colors, Understanding the scale: https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale
- WCAG 2.2 (1.4.3, 1.4.11): https://www.w3.org/TR/WCAG22/
- Mục ghi "theo hiểu biết chung" (thang độ nổi M3 0/1/3/6/8/12 dp, nét mảnh 1 pt của Apple) chưa đối chiếu trang gốc trong phiên này.
