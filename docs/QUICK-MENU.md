# Quick menu · danh sách theo ngữ cảnh (bản thảo thảo luận, 13/11/2026)

Trạng thái: **đã duyệt (13/11/2026), đã vào `SPEC.md` §8.4.1, đã code ở bản 0.6.10 (chưa chạy test).** Chỗ làm khác bảng dưới: xem `docs/NHAT-KY.md` mục "Tự quyết (0.6.10)". Tài liệu này lập danh sách để người dùng duyệt (xem "Quyết định và câu hỏi" và mục 9 cuối tệp).

**Đồng bộ với `SPEC.md` bản 2.2 (18/11/2026).** Khi hai nơi khác nhau thì `SPEC.md` §8.4.1 thắng; tệp này giữ danh sách nút theo ngữ cảnh. Đã chỉnh theo bản 2.2: mục 1 (số nút, popover, thanh định dạng chữ dùng chung, bàn phím), mục 3 (thứ tự nút Hình / Text, nút chèn nhãn, loa), mục 4 (nút "Trong Block", "Nền ▾"), mục 5 (nút "Chấm", đáp án Quiz đối tượng), mục 6 (Task đã làm ở mốc 7). Phần thảo luận ở mục 9–11 giữ nguyên như lúc viết.

## 1. Định nghĩa và quy tắc chung
- **Quick menu** = thanh nút nhỏ **nổi cạnh thứ đang chọn**, chỉ chứa các hành động hay dùng của đúng ngữ cảnh đó. Mẫu tham khảo: thanh nổi khi nháy đúp vào Text (`text-bar`: B / I / U, cỡ, màu).
- Tinh chỉnh sâu vẫn ở Panel; quick menu không thay Panel. Mỗi nút trong menu có tương đương ở Panel hoặc phím tắt.
- **Tối đa 6 nút hiện sẵn**, còn lại gom vào nút `⋯` (mở danh sách). Mỗi nút có độ ưu tiên: thanh đo chỗ có, nút ưu tiên thấp tự vào `⋯`, kể cả khi đối tượng bé hoặc khung nhỏ (SPEC §8.4.1 mục 4). Một cấp, không menu lồng.
- **Popover:** nút cần chọn giá trị (màu, tỉ lệ, đổi ảnh, + Trigger…) mở **một popover** dưới nút; một lúc chỉ một popover; Esc đóng popover trước rồi mới tới menu (mục 5 của SPEC §8.4.1).
- **Thanh định dạng chữ dùng chung** cho mọi chữ sửa tại chỗ (Text, Nút, chữ trên Hình, phần chữ của card, đáp án Quiz): B / I / U, cỡ, màu (Text thêm âm đọc). **Text và Nút** có thêm 3 nút chèn nhãn ký hiệu tắt: ô số, Task, (a) (SPEC §8.4.1 mục 3; §3 "Ký hiệu tắt").
- **Bàn phím:** Shift F10 hoặc phím Menu mở menu dọc; F6 đưa tiêu điểm vào thanh nổi; mũi tên trái / phải đi giữa nút; Enter bấm; Esc trả tiêu điểm về màn thao tác.
- **Thứ tự nhóm trong menu:** [riêng của loại] · [vị trí trong Block, nếu có] · nút `⋯` cuối cùng (luôn có).
- **Vị trí:** phía trên đối tượng, 8 px cách mép; hết chỗ thì lật xuống dưới hoặc vào trong khung; không che tay nắm; ẩn khi đang kéo / đổi cỡ / xoay.
- **Chỉ hiện khi soạn** (không hiện khi dạy, Xem trước), không đổi theo theme bài giảng (thuộc lớp UI của app, §1.2).
- **Nhân đôi, Khóa, Xóa không có nút riêng trong quick menu** (người dùng quyết 13/11/2026): nằm trong `⋯` và menu chuột phải, ngoài ra có phím Ctrl D / Delete và nút Khóa / Xóa trên hàng đối tượng ở thanh bên. Đối tượng đang **khóa**: quick menu chỉ có một nút "Mở khóa" và `⋯` (để không hiện menu rỗng). Course đã Hoàn thành: không hiện.
- Mọi nút đi qua `edit()` (hoàn tác được); xóa vẫn hỏi theo §8.8. Nút bật / tắt dùng `aria-pressed`; menu là `role="toolbar"`, có tên; Esc đóng.
- Ký hiệu cột "Có sẵn": ✓ = đã có lệnh / điều khiển trong app (thanh công cụ, thanh nhanh, Panel); ＋ = cần làm mới.

## 2. Nút `⋯` (gắn cuối mọi menu đối tượng; mở cùng menu với chuột phải, mục 9)
| Nút | Có sẵn | Ghi chú |
|---|---|---|
| Nhân đôi | ✓ | Ctrl D, hoặc Alt + kéo |
| Khóa / Mở khóa | ✓ | |
| Xóa | ✓ | Delete; hỏi xác nhận theo §8.8 |
| Thêm | ＋ | Đưa lên trên cùng / xuống dưới cùng; Tạo layer từ đối tượng (§2.3.3); Thêm trigger "khi bấm"; Về theme; Đổi tên |

## 3. Đối tượng nền tảng
| Ngữ cảnh | Nút hiện sẵn (theo thứ tự) | Trong `⋯` |
|---|---|---|
| **Text, đang sửa chữ** (nháy đúp) | **B · I · U** · A− / A / A+ · màu chữ · âm đọc (Tải lên / Giọng máy) · 3 nút chèn nhãn: ô số, Task, (a) (số tự tăng; bôi đen thì chữ thành nội dung nhãn) | — (đã có `text-bar`) |
| **Text, chỉ chọn** (bản 2.2) | `‹ Text x/y ▾ ›` (danh sách nội dung, "+ Nội dung") · Cỡ · Lề · Màu chữ · Khít cao · Audio · Nghe thử (chỉ khi soạn); nền là một nút "Nền ▾" (mục 4); nút hết chỗ vào `⋯` theo độ ưu tiên | căn dọc · thêm nội dung (tối đa 12) · căn ngang · Sửa chữ (Enter) |
| **Hình** (bản 2.2) | `‹ Hình x/y ▾ ›` (danh sách hình, "+ Hình") · Dạng · Tỉ lệ · Màu nền · Ảnh · Text ("Sửa chữ" / "+ Thêm chữ" trên hình) · Audio · Nghe thử · Trigger · `⋯`. Đổi theo loại của hình đang hiện: Ảnh có Đổi ảnh, Chỉnh khung ảnh; Màu đặc có Màu. "+ Trigger khi bấm" mở popover chia vùng: Quick Trigger cố định (phóng to, hiện Hình / Chữ tiếp theo, mở layer "Bài học"), + Trigger mới, gạch ngang, tối đa 3 trigger mới nhất | viền, bo · hình kế · âm theo hình |
| **Nút** | Sửa chữ · màu nút · kiểu bấm (`fx.press`) · **+ Trigger khi bấm** · Tạo layer | cỡ · âm · trạng thái Click / Selected / Disabled |
| **Line** | Màu · độ dày · đầu nét (tròn / vuông) | góc |
| **Nền** (tấm che) | Màu · độ đậm | Phủ kín khung (khi kín khung thì không dời được) |
| **Audio** | Nghe thử · Tải âm / Giọng máy · vị trí biểu tượng (4 góc) | — |
| **Loa ở góc đối tượng có âm** (bấm biểu tượng loa) | Nghe thử · Đổi âm thanh · Vị trí · Gỡ âm (có hỏi) · ← Đối tượng; Panel mở phần Âm thanh | — |
| **Video** | Tải lên / Link · Tự phát bật / tắt · Nút điều khiển bật / tắt | — |
| **Icon** | Đổi icon · màu · cỡ | — |
| **Hotspot** | Dạng chữ nhật / tròn · **+ Trigger khi bấm** · Tạo layer | — |

## 4. Block, con của Block, nhóm, nhiều đối tượng
| Ngữ cảnh | Nút hiện sẵn | Trong `⋯` |
|---|---|---|
| **Block** | Hướng ngang / dọc ✓ · căn (`align`) · **+ Thêm hàng / cột / ô** ✓ · Đặt lại khoảng cách, lề ✓ · **Nền ▾** (popover bảng màu theme, có "Không nền", "Theo theme"; dùng chung với Text) | Lưu vào "Mẫu của tôi" ✓ · Bỏ Block ✓ · cắt phần tràn · xuống dòng · lề / khoảng (số) |
| **Con trong Block** (thêm vào menu của loại đó, nhóm riêng) | Nhóm "Trong Block" là **một nút mở popover** (bản 2.2): ↔ Lấp đầy ngang ✓ · ↕ Lấp đầy dọc ✓ · **Tự do trong Block** ✓ · vị trí trong dòng (trước / sau) · **Ra khỏi Block** (lùi một cấp: lên Block cha, ngay sau Block cũ; không có Block cha thì lên layer đúng chỗ đang hiển thị) | — |
| **Nhóm** (cùng `group`) | Bỏ nhóm ✓ · Đổi tên nhóm ✓ · Vào trong (nháy đúp) ✓ · Gói vào Block ✓ | — |
| **Nhiều đối tượng** | Căn 6 hướng ✓ · Chia đều (từ 3) ✓ · Nhóm lại ✓ · Gói vào Block ✓ | Về theme (có xác nhận) |

## 5. Card
| Ngữ cảnh | Nút hiện sẵn | Trong `⋯` |
|---|---|---|
| **Content Card, chung** | Đổi mẫu (bảng thumbnail) ✓ · Phần bật / tắt (danh sách công tắc) ✓ · điều khiển riêng của dạng (xem dưới) · Lưu vào "Mẫu của tôi" ✓ | scale |
| Card ảnh | + Bố cục dọc / ngang / phủ ảnh · Đổi ảnh | khung ảnh |
| Card thông tin | + Kiểu đánh dấu danh sách | — |
| So sánh | + Số cột (2–4), thêm cột · kiểu đánh dấu · ảnh đầu cột bật / tắt | — |
| Flashcard | + Mặt đang soạn (Trước / Sau) · kiểu lật | — |
| Sơ đồ | + Dạng (Spider / Venn / Tree / Flow) · thêm / bớt nhánh, vòng, bước | hướng (Flow) |
| **Một phần của card** (bấm vào phần) | Sửa chữ · Bật / tắt phần ✓ · ← Card ✓ | phần ảnh: Đổi ảnh, Cắt; phần nút nghe: Tải âm / Giọng máy |
| **Quiz Card, chung** (bản 2.2) | Đổi mẫu ✓ · **+ Thêm câu** ✓ · **Chấm ▾** (một nút mở popover: lượt thử, Submit bật / tắt, xáo bật / tắt, điểm đạt %) · Lưu "Mẫu của tôi" | kiểu phản hồi |
| Quiz Card theo dạng | Chọn đáp án: + Thêm đáp án, đặt đáp án đúng · Ghép / kéo thả: + Thêm cặp, thẻ · Điền / gõ: + Thêm đáp án chấp nhận, phân biệt hoa / thường · Đúng / Sai: + Thêm dòng · Gạch chân: sửa câu `[…]` | — |
| **Quiz đối tượng** (5 loại) | Đáp án đúng · lượt thử · điểm; Quiz vùng bấm: + Hotspot đáp án | số cột, đáp án chấp nhận (Nhập chữ) |
| **Đáp án của Quiz đối tượng** (Chọn một / Chọn nhiều; bấm vào đáp án của quiz đang chọn) | Đặt là đáp án đúng · + Thêm đáp án · Xóa đáp án · ← Quiz | — |
| **Hotspot** của Quiz vùng bấm | Đặt là vùng đúng · ← Quiz | — |
| **Quiz Card nhiều câu** | Ngữ cảnh "câu đang hiện": kiểu câu · thêm đáp án / cặp · đặt đáp án đúng · + Câu · Xóa câu hỏi (có xác nhận). Đang ở một phần của card: nút của cả card vẫn có nhưng nằm trong `⋯` | — |

## 6. Mốc sau (ghi để khỏi sót; không làm ở đợt này)
**Cập nhật bản 2.2:** Task đã làm ở mốc 7: quick menu của Task có 5 nút và `⋯` (SPEC §8.4, chi tiết Panel và thao tác ở §6.8). Bảng dưới là gợi ý ban đầu, **không còn là danh sách chính thức** cho Task; hai dòng sau (Task Quiz, ghi chú Layer Bài học) giữ làm ghi chú.

| Ngữ cảnh | Nút gợi ý |
|---|---|
| Task (mốc 7) | 1 / 2 màn · đổi bên · tỉ lệ (30/70…70/30) · chấm điểm (không / đúng sai / điểm) · Nhân đôi · Ẩn khỏi menu |
| Task Quiz (mốc 7) | Chọn Quiz liên kết · Tạo Quiz Card mới · đến Quiz Card |
| Ghi chú của Layer Bài học | định dạng (H1–H3, đậm…) vẫn nằm ở trình soạn trên Panel |

## 7. Ngoài đối tượng (đề xuất, chưa chắc cần)
| Ngữ cảnh | Gợi ý |
|---|---|
| Chuột phải vào chỗ trống của màn thao tác | Dán · Chọn tất cả · Chèn Text / Hình / Block tại điểm bấm |
| Thanh bên (scene, slide, layer, đối tượng) | Menu `⋯` ngay trên hàng (đổi tên F2, nhân đôi, xóa, đưa lên / xuống); khác với quick menu của màn thao tác nên tách việc |
| Mục trong thanh Trash | Giữ như hiện nay: bấm = khôi phục, ✕ = xóa hẳn |

## 8. Việc phải xử lý nếu duyệt (ước lượng cho lệnh "code")
1. Dựng một thành phần `QuickMenu` đăng ký được theo loại (bảng ngữ cảnh → danh sách nút), thay `QuickBar.tsx` (xem Câu hỏi 2).
2. Nâng `text-bar` hiện có (`Stage.tsx`) thành một ngữ cảnh của `QuickMenu`, thêm căn ngang, âm đọc.
3. Viết kiểm tự động cho từng ngữ cảnh ở bảng trên (có hiện, đúng nút, nút làm đúng việc, vị trí không che tay nắm, lật khi sát mép).
4. Sửa `SPEC.md` §8.4 (thay "Thanh thao tác nhanh" bằng Quick menu), `WIREFRAME.md`, `KIEM-THU-TAY.md` sau khi duyệt; `formatVersion` không đổi (không đổi dữ liệu).

## Quyết định và câu hỏi (cập nhật 13/11/2026)
1. **Đã chốt (người dùng đồng ý):** đối tượng khác Text hiện quick menu ngay khi chọn; Text giữ nháy đúp để sửa chữ (thanh nổi hiện lúc đó).
2. **Đã chốt (người dùng đồng ý):** bỏ hẳn thanh thao tác nhanh cố định (`QuickBar.tsx`).
3. **Chuột phải: đang đề xuất, chờ duyệt.** Người dùng yêu cầu tự đối chiếu cách làm của các app; kết quả ở mục 9.
3c. **Đã chốt (13/11/2026, người dùng "đồng ý"):** hướng xử lý G1–G13 ở mục 11, và G14: chuột phải vào đối tượng mở cùng menu với `⋯` (giữ chọn đối tượng), chuột phải vào chỗ trống có menu riêng. Chưa sửa `SPEC.md`, chưa code.
3b. **Đã chốt (13/11/2026):** giữ "Dán kiểu" trong menu chuột phải / `⋯`.
4. **Chưa chốt:** người dùng chưa quyết mức nút và danh sách; đã gửi ảnh minh họa 11 ngữ cảnh (ảnh tạm, không đưa vào repo). Lưu ý khi xem ảnh: bản đầu có thêm 3 nút Nhân đôi, Khóa, Xóa; người dùng đã yêu cầu bỏ 3 nút này khỏi menu (đưa vào `⋯` và chuột phải), còn lại 4–6 nút riêng + `⋯`. Ảnh đã vẽ lại theo đó.

## 9. Đối chiếu cách làm của các app khác (tìm trên web 13/11/2026)
Chưa tra được tài liệu về Claude Design / Claude Code; phần Figma chủ yếu từ diễn đàn và bài tham khảo bên thứ ba, không phải tài liệu chính thức.
| App | Cách làm | Rút ra cho StoryCraft |
|---|---|---|
| **Figma** | Chuột phải mở menu ngữ cảnh gọn theo đối tượng (hành động phụ); giao diện UI3 đưa công cụ xuống thanh dưới và đặt hành động của đối tượng ở đầu Panel; Ctrl / Cmd K mở ô tìm hành động. Người dùng phàn nàn khi menu "ngắn" thiếu mục và khi chuột phải làm mất chọn. | Có cả hai tầng: thao tác thường xuyên ở Panel, hành động phụ ở chuột phải. Chuột phải phải giữ chọn đối tượng và hiện rõ đang chọn gì. |
| **Canva** | Thanh nổi (nay là "quick actions") đổi theo loại đối tượng: chữ có font, cỡ, kiểu; ảnh có cắt, hiệu ứng; hình có ô màu; phần còn lại nằm sau nút "thêm" (`⋯`), trên điện thoại là nhấn giữ. | Gần nhất với đề xuất: thanh nổi theo loại + nút `⋯` cho phần còn lại. |
| **Elementor** | Chuột phải vào góc của Container / Widget mở menu: Edit, Duplicate, Add New, Copy, Paste, Paste Style, Reset Style, Save as Template, Structure, Delete. | Hành động "sao chép / dán kiểu / lưu mẫu / cấu trúc" hợp với menu chuột phải hơn là thanh nổi. |

**Kết luận đề xuất cho câu 3: hai lối vào, một nguồn.**
- **Quick menu (thanh nổi):** chỉ nút hay dùng của loại đang chọn, như các bảng ở mục 3–5.
- **Chuột phải và nút `⋯` mở cùng một menu dọc đầy đủ**: Sao chép · Cắt · Dán · Dán kiểu · Nhân đôi · Đưa lên / xuống · Nhóm / Bỏ nhóm · Gói vào Block / Bỏ Block · Tạo layer · Thêm trigger · Lưu vào "Mẫu của tôi" · Về theme · Đổi tên · Khóa · Xóa, kèm phím tắt bên phải. Một danh sách, một chỗ bảo trì, không lệch nhau.
- Chuột phải vào đối tượng thì **chọn đối tượng đó** (không bỏ chọn), vào chỗ trống thì hiện menu của chỗ trống (mục 7).
- "Dán kiểu" là tính năng mới (chưa có trong đặc tả). **Người dùng chọn GIỮ (13/11/2026).** Hành vi: sao chép đối tượng A, chọn B, "Dán kiểu" thì B nhận phần chỉnh riêng về giao diện của A (màu, viền, bóng, bo, cỡ chữ…), giữ nguyên nội dung, vị trí, kích thước, trigger. Cần ghi vào "Đề nghị sửa đặc tả".

## 10. Rà soát độ bao phủ các ngữ cảnh (13/11/2026, tôi tự chấm: 7 / 10)
Cách làm: đối chiếu mục 1–5 với `SPEC.md` mục 2.4, 2.9, 3, 4, 5 (đối tượng, thuộc tính chung, hành vi). Chưa đối chiếu với mã để xác nhận các nút đánh dấu ✓ thật sự có sẵn.

| Nhóm | Điểm | Nhận xét |
|---|---|---|
| 10 ngữ cảnh đối tượng nền tảng (mục 3) | 7,5 | Mỗi loại có nút đúng việc chính. Thiếu việc dùng chung (G1, G2) và Hình chưa tính loại "Màu đặc" (G3). |
| Block, con của Block, nhóm, nhiều đối tượng (mục 4) | 7 | Đủ việc dàn trang. Quá số nút khi cộng nhóm con (G4); chọn nhiều đối tượng cùng loại chưa có nút chung (G5). |
| Card và Quiz (mục 5) | 6 | Phần riêng từng dạng có, nhưng quá số nút (G4), thiếu ngữ cảnh "câu đang chọn" của Quiz nhiều câu (G6) và con của Quiz đối tượng (G7). |
| Quy tắc chung (mục 1) | 6 | Thiếu quy tắc popover (G8), bàn phím (G9), nhiều ngữ cảnh chồng nhau (G4). |

Lỗ hổng cần xử lý trước khi code:
- **G1 Việc dùng chung nhiều nhưng không có nút:** "Ẩn lúc bắt đầu" (`hidden`, rất hay dùng khi gắn trigger hiện / ẩn), "Hiệu ứng vào" (`fx.enter`), "Căn giữa trong khung" cho một đối tượng. Đề xuất đưa vào `⋯`.
- **G2 Text-bar chỉ nêu cho Text:** mọi chữ sửa tại chỗ (Nút, chữ trên Hình, phần chữ của card, đáp án Quiz) cần cùng thanh B / I / U, cỡ, màu. Cần ghi một dòng "text-bar dùng chung cho mọi chữ đang sửa".
- **G3 Hình có hai loại:** "Đổi ảnh" vô nghĩa khi loại là Màu đặc. Menu Hình phải đổi theo loại của hình đang hiện: Ảnh (Đổi ảnh, Chỉnh khung ảnh) hoặc Màu đặc (Màu).
- **G4 Vượt giới hạn 6–7 nút:** Text chỉ chọn (6) + nhóm "con trong Block" (3) = 9; Quiz Card chung (6) + theo dạng (1–2) = 8. Đề xuất: nhóm "Trong Block" gom thành **một** nút mở popover; Quiz Card chuyển "lượt thử / Submit / xáo" vào một nút "Chấm" mở popover.
- **G5 Chọn nhiều đối tượng cùng loại** (ví dụ 3 Text): chỉ có nút dàn trang. Cần hiện thêm nút chung của loại đó (màu chữ, cỡ). Chọn lẫn nhiều loại: chỉ hiện nút chung (§1.1 mục 5).
- **G6 Quiz Card nhiều câu:** chưa có ngữ cảnh "câu đang chọn" (đổi kiểu câu, thêm / bớt đáp án, đặt đáp án đúng cho câu đó). Hiện "+ Thêm đáp án" không rõ áp cho câu nào.
- **G7 Quiz đối tượng:** mỗi đáp án là đối tượng riêng (hộp đáp án, Hotspot, vật kéo, ô đích) nhưng chỉ có một dòng cho cả quiz. Cần ngữ cảnh "đáp án của quiz": đặt đúng / sai, + Thêm đáp án.
- **G8 Nút cần chọn giá trị** (màu, tỉ lệ, đổi ảnh, + Trigger khi bấm) phải mở popover; mục 1 ghi "một cấp, không menu lồng". Cần phát biểu: nút được mở một popover chọn giá trị, chỉ một popover mở một lúc, Esc đóng.
- **G9 Bàn phím:** chưa nói cách vào quick menu bằng phím (đề xuất Shift F10 hoặc phím Menu mở menu dọc; F6 chuyển tiêu điểm tới thanh nổi).
- **G10 (nhỏ):** khung nhỏ (1280 × 720, đối tượng bé): quy tắc khi thanh rộng hơn đối tượng (đã có "lật" nhưng chưa có "thu bớt nút vào `⋯`").

Điểm 7: lên khoảng 9 nếu xử lý G1–G9 trước khi code. Không có thứ nào ở đây buộc đổi dữ liệu; đều là nút và quy tắc hiển thị.

## 11. Vấn đề và giải pháp để nâng điểm quick menu (13/11/2026, sau khi kiểm với mã)
Đối chiếu mã đã sửa hai ghi chú ở mục 3–5: "← Card" chưa có nút (đổi thành ＋); "Co khít chữ" chưa phải nút (hiện là chọn ở Panel hoặc nháy đúp lề). Phần còn lại của dấu ✓ có thật; lệnh tương ứng đã nằm ở `commands.ts`.

| # | Vấn đề | Giải pháp |
|---|---|---|
| G1 | Thiếu việc hay dùng: Ẩn lúc bắt đầu, Hiệu ứng vào, Căn giữa trong khung | Thêm vào `⋯` nhóm "Thêm": công tắc `hidden` (`setProps`), popover chọn `fx.enter`, hai nút căn giữa ngang / dọc theo khung slide (`applyGeometry`) |
| G2 | Thanh định dạng chữ chỉ có cho Text | Tách `text-bar` thành thành phần dùng chung, hiện khi `editing` ở bất kỳ chữ nào (Nút, chữ trên Hình, phần chữ card, đáp án Quiz); ghi một dòng vào đặc tả |
| G3 | Menu Hình không theo loại của hình đang hiện | Bộ dựng menu đọc `img.items[i].kind`: Ảnh → Đổi ảnh, Chỉnh khung ảnh; Màu đặc → Màu; Ảnh mẫu → Đổi ảnh / Màu |
| G4 | Vượt giới hạn 6–7 nút (Text 6 + nhóm con trong Block 3; Quiz chung 6 + dạng 2) | Mỗi nút có độ ưu tiên; menu hiện tối đa 6 nút, phần dư tự vào `⋯`. Nhóm "Trong Block" gom thành 1 nút popover (Lấp đầy ngang / dọc, Tự do, Vị trí, Ra khỏi Block). Quiz: 1 nút "Chấm" popover (lượt thử, Submit, xáo, điểm đạt) |
| G5 | Chọn nhiều đối tượng cùng loại chỉ có nút dàn trang | Mỗi nút đăng ký cờ `multi`. Cùng loại: giao các nút `multi` của loại đó + nút chung. Khác loại: chỉ nút chung (căn, chia đều, nhóm, gói, về theme) |
| G6 | Quiz nhiều câu chưa có ngữ cảnh "câu đang chọn" | Thêm ngữ cảnh theo câu đang hiện (đã có chỉ số `showItem`): Kiểu câu (popover), nút thêm đáp án / cặp / nhóm theo kiểu, đặt đáp án đúng, + Câu, Xóa câu (hỏi xác nhận) |
| G7 | Quiz đối tượng: chưa có ngữ cảnh cho từng đáp án | Ngữ cảnh "đáp án của quiz" (đối tượng có quiz cha): Đặt đúng / sai, + Thêm đáp án; chọn quiz cha vẫn có menu riêng |
| G8 | Nút cần chọn giá trị (màu, tỉ lệ, đổi ảnh, + Trigger) mâu thuẫn "không menu lồng" | Quy tắc: nút mở **một popover** dưới nút, chỉ một popover một lúc, Esc đóng popover trước rồi mới tới menu; dùng lại ô màu / Segmented của `ui/fields` |
| G9 | Chưa có đường bàn phím | Shift F10 hoặc phím Menu: mở menu dọc của đối tượng chọn; F6: tiêu điểm vào thanh nổi; mũi tên trái / phải đi giữa các nút (roving tabindex); Enter bấm; Esc trả tiêu điểm về màn thao tác |
| G10 | Khung nhỏ hoặc đối tượng bé, thanh rộng hơn đối tượng | Gộp vào G4: đo bề rộng chỗ có, nút ưu tiên thấp tự vào `⋯`; vẫn lật lên / xuống như đã định |
| G11 | `Esc` ở cấp phần của card bỏ chọn cả card; breadcrumb không có cấp phần | Sửa `escapeLevel()`: có `part` thì chỉ đặt `part = null`; thêm cấp phần vào `Crumbs`; nút "← Card" gọi cùng việc đó |
| G12 | "Co khít chữ" chưa phải nút | Nút gọi `fitTextBox` với cỡ đo từ DOM (`geom`), như nháy đúp lề |
| G13 | "Dán kiểu" (đã chốt giữ) chưa có lệnh | Lệnh mới `pasteStyle`: lấy đối tượng đầu của bộ nhớ sao chép, áp `style`, `states`, `fx` lên đối tượng đang chọn; không đụng nội dung, vị trí, kích thước, trigger, âm; qua `edit()`, một bước hoàn tác; phím gợi ý Ctrl Alt V |
| G14 | Chưa duyệt chuột phải (mục 9) | Cần người dùng duyệt "chuột phải = cùng menu với `⋯`, giữ chọn đối tượng; chỗ trống có menu riêng" |

**Cách dựng để các giải pháp khớp nhau:** một `QuickMenu` đăng ký theo loại (id nút, nhãn, độ ưu tiên, cờ `multi`, hàm áp dụng, hàm hiện / ẩn), thay `QuickBar.tsx`; menu dọc của chuột phải và `⋯` dùng chung danh sách đăng ký đó. Task, Task Quiz, ghi chú (mốc 7) chỉ cần đăng ký thêm.

**Kiểm tự động bắt buộc:** mỗi ngữ cảnh có kiểm "hiện đúng nút, nút làm đúng việc, không che tay nắm, lật khi sát mép, ẩn khi kéo"; thêm kiểm cho G4 (tràn vào `⋯`), G5, G8, G9, G11, G13.

**Điểm dự kiến:** bao phủ 7 → khoảng 9,5 khi xong G1–G13; còn thiếu ở phần chưa có người dùng dùng thử thật và mục G14 chờ duyệt, nên tôi không cam kết 10.
