# Quick menu · danh sách theo ngữ cảnh (bản thảo thảo luận, 13/11/2026)

Trạng thái: **chưa chốt, chưa vào `SPEC.md`, chưa code.** Tài liệu này lập danh sách để người dùng duyệt (xem "Quyết định và câu hỏi" và mục 9 cuối tệp).

## 1. Định nghĩa và quy tắc chung
- **Quick menu** = thanh nút nhỏ **nổi cạnh thứ đang chọn**, chỉ chứa các hành động hay dùng của đúng ngữ cảnh đó. Mẫu tham khảo: thanh nổi khi nháy đúp vào Text (`text-bar`: B / I / U, cỡ, màu).
- Tinh chỉnh sâu vẫn ở Panel; quick menu không thay Panel. Mỗi nút trong menu có tương đương ở Panel hoặc phím tắt.
- **Tối đa 6–7 nút hiện sẵn**, còn lại gom vào nút `⋯` (mở danh sách). Một cấp, không menu lồng.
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
| **Text, đang sửa chữ** (nháy đúp) | **B · I · U** · A− / A / A+ · màu chữ · âm đọc (Tải lên / Giọng máy) | — (đã có `text-bar`; thêm âm đọc) |
| **Text, chỉ chọn** | Sửa chữ (Enter) · cỡ S / M / L / XL · căn ngang (trái / giữa / phải) · màu chữ · co khít chữ ✓ · nền khối bật / tắt | căn dọc · thêm nội dung (tối đa 12) · âm đọc |
| **Hình** | Đổi ảnh (tải lên / thư viện / ảnh mẫu) · Chỉnh khung ảnh · tỉ lệ (1:1, 4:3, 3:4, 16:9, tự do) · dạng chữ nhật / tròn · + Thêm hình (nhiều hình) | hình kế · chữ trên hình · âm theo hình · viền, bo |
| **Nút** | Sửa chữ · màu nút · kiểu bấm (`fx.press`) · **+ Trigger khi bấm** · Tạo layer | cỡ · âm · trạng thái Click / Selected / Disabled |
| **Line** | Màu · độ dày · đầu nét (tròn / vuông) | góc |
| **Nền** (tấm che) | Màu · độ đậm | Phủ kín khung (khi kín khung thì không dời được) |
| **Audio** | Nghe thử · Tải âm / Giọng máy · vị trí biểu tượng (4 góc) | — |
| **Video** | Tải lên / Link · Tự phát bật / tắt · Nút điều khiển bật / tắt | — |
| **Icon** | Đổi icon · màu · cỡ | — |
| **Hotspot** | Dạng chữ nhật / tròn · **+ Trigger khi bấm** · Tạo layer | — |

## 4. Block, con của Block, nhóm, nhiều đối tượng
| Ngữ cảnh | Nút hiện sẵn | Trong `⋯` |
|---|---|---|
| **Block** | Hướng ngang / dọc ✓ · căn (`align`) · **+ Thêm hàng / cột / ô** ✓ · Đặt lại khoảng cách, lề ✓ · nền bật / tắt | Lưu vào "Mẫu của tôi" ✓ · Bỏ Block ✓ · cắt phần tràn · xuống dòng · lề / khoảng (số) |
| **Con trong Block** (thêm vào menu của loại đó, nhóm riêng) | ↔ Lấp đầy ngang ✓ · ↕ Lấp đầy dọc ✓ · **Tự do trong Block** ✓ · vị trí trong dòng (trước / sau) ＋ | Ra khỏi Block ＋ |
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
| **Quiz Card, chung** | Đổi mẫu ✓ · **+ Thêm câu** ✓ · lượt thử · Submit bật / tắt · xáo bật / tắt · Lưu "Mẫu của tôi" | điểm đạt (%) · kiểu phản hồi |
| Quiz Card theo dạng | Chọn đáp án: + Thêm đáp án, đặt đáp án đúng · Ghép / kéo thả: + Thêm cặp, thẻ · Điền / gõ: + Thêm đáp án chấp nhận, phân biệt hoa / thường · Đúng / Sai: + Thêm dòng · Gạch chân: sửa câu `[…]` | — |
| **Quiz đối tượng** (5 loại) | Đáp án đúng · lượt thử · điểm; Quiz vùng bấm: + Hotspot đáp án | số cột, đáp án chấp nhận (Nhập chữ) |

## 6. Mốc sau (ghi để khỏi sót; không làm ở đợt này)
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
- "Dán kiểu" là tính năng mới (chưa có trong đặc tả); nếu không muốn thì bỏ khỏi danh sách.
