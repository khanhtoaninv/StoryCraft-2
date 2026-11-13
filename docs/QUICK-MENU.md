# Quick menu · danh sách theo ngữ cảnh (bản thảo thảo luận, 13/11/2026)

Trạng thái: **chưa chốt, chưa vào `SPEC.md`, chưa code.** Tài liệu này lập danh sách để người dùng duyệt (xem "Câu hỏi chờ chốt" cuối tệp).

## 1. Định nghĩa và quy tắc chung
- **Quick menu** = thanh nút nhỏ **nổi cạnh thứ đang chọn**, chỉ chứa các hành động hay dùng của đúng ngữ cảnh đó. Mẫu tham khảo: thanh nổi khi nháy đúp vào Text (`text-bar`: B / I / U, cỡ, màu).
- Tinh chỉnh sâu vẫn ở Panel; quick menu không thay Panel. Mỗi nút trong menu có tương đương ở Panel hoặc phím tắt.
- **Tối đa 6–7 nút hiện sẵn**, còn lại gom vào nút `⋯` (mở danh sách). Một cấp, không menu lồng.
- **Thứ tự nhóm trong menu:** [riêng của loại] · [vị trí trong Block, nếu có] · [chung: Nhân đôi, Khóa, Xóa].
- **Vị trí:** phía trên đối tượng, 8 px cách mép; hết chỗ thì lật xuống dưới hoặc vào trong khung; không che tay nắm; ẩn khi đang kéo / đổi cỡ / xoay.
- **Chỉ hiện khi soạn** (không hiện khi dạy, Xem trước), không đổi theo theme bài giảng (thuộc lớp UI của app, §1.2).
- Đối tượng đang **khóa**: chỉ có "Mở khóa" và "Xóa". Course đã Hoàn thành: không hiện.
- Mọi nút đi qua `edit()` (hoàn tác được); xóa vẫn hỏi theo §8.8. Nút bật / tắt dùng `aria-pressed`; menu là `role="toolbar"`, có tên; Esc đóng.
- Ký hiệu cột "Có sẵn": ✓ = đã có lệnh / điều khiển trong app (thanh công cụ, thanh nhanh, Panel); ＋ = cần làm mới.

## 2. Nhóm chung (gắn vào cuối mọi menu đối tượng)
| Nút | Có sẵn | Ghi chú |
|---|---|---|
| Nhân đôi | ✓ | Ctrl D |
| Khóa / Mở khóa | ✓ | |
| Xóa | ✓ | hỏi xác nhận |
| ⋯ Thêm | ＋ | Đưa lên trên cùng / xuống dưới cùng; Tạo layer từ đối tượng (§2.3.3); Thêm trigger "khi bấm"; Về theme; Đổi tên |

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
| **Block** | Hướng ngang / dọc ✓ · căn (`align`) · **+ Thêm hàng / cột / ô** ✓ · Đặt lại khoảng cách, lề ✓ · nền bật / tắt · Nhân đôi · Khóa · Xóa | Lưu vào "Mẫu của tôi" ✓ · Bỏ Block ✓ · cắt phần tràn · xuống dòng · lề / khoảng (số) |
| **Con trong Block** (thêm vào menu của loại đó, nhóm riêng) | ↔ Lấp đầy ngang ✓ · ↕ Lấp đầy dọc ✓ · **Tự do trong Block** ✓ · vị trí trong dòng (trước / sau) ＋ | Ra khỏi Block ＋ |
| **Nhóm** (cùng `group`) | Bỏ nhóm ✓ · Đổi tên nhóm ✓ · Vào trong (nháy đúp) ✓ · Gói vào Block ✓ · Nhân đôi · Khóa · Xóa | — |
| **Nhiều đối tượng** | Căn 6 hướng ✓ · Chia đều (từ 3) ✓ · Nhóm lại ✓ · Gói vào Block ✓ · Nhân đôi · Khóa · Xóa | Về theme (có xác nhận) |

## 5. Card
| Ngữ cảnh | Nút hiện sẵn | Trong `⋯` |
|---|---|---|
| **Content Card, chung** | Đổi mẫu (bảng thumbnail) ✓ · Phần bật / tắt (danh sách công tắc) ✓ · điều khiển riêng của dạng (xem dưới) · Lưu vào "Mẫu của tôi" ✓ | scale · Nhân đôi · Khóa · Xóa |
| Card ảnh | + Bố cục dọc / ngang / phủ ảnh · Đổi ảnh | khung ảnh |
| Card thông tin | + Kiểu đánh dấu danh sách | — |
| So sánh | + Số cột (2–4), thêm cột · kiểu đánh dấu · ảnh đầu cột bật / tắt | — |
| Flashcard | + Mặt đang soạn (Trước / Sau) · kiểu lật | — |
| Sơ đồ | + Dạng (Spider / Venn / Tree / Flow) · thêm / bớt nhánh, vòng, bước | hướng (Flow) |
| **Một phần của card** (bấm vào phần) | Sửa chữ · Bật / tắt phần ✓ · ← Card ✓ | phần ảnh: Đổi ảnh, Cắt; phần nút nghe: Tải âm / Giọng máy |
| **Quiz Card, chung** | Đổi mẫu ✓ · **+ Thêm câu** ✓ · lượt thử · Submit bật / tắt · xáo bật / tắt · Lưu "Mẫu của tôi" | điểm đạt (%) · kiểu phản hồi · Nhân đôi · Khóa · Xóa |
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

## Câu hỏi chờ chốt
1. Đối tượng khác Text hiện quick menu **ngay khi chọn**, hay chỉ khi **nháy đúp**? (Đề xuất: chọn là hiện; Text giữ nháy đúp để sửa chữ, vì nháy đúp Text đã là "sửa tại chỗ".)
2. **Bỏ hẳn** thanh thao tác nhanh cố định, hay giữ song song? (Đề xuất: bỏ, vì trùng việc.)
3. Có làm **chuột phải** mở cùng quick menu / menu chỗ trống (mục 7) không?
4. Mức "6–7 nút + `⋯`" và danh sách nút ở bảng đã đúng ý chưa; nút nào bạn muốn đưa lên / hạ xuống?
