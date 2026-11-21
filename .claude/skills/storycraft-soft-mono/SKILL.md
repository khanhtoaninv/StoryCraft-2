---
name: storycraft-soft-mono
description: Hệ thiết kế "Soft Mono" (đơn sắc mềm) cho UI app StoryCraft: khối nổi trên nền xám, nút viên thuốc, nút chính đen / trắng, một màu nhấn xanh chỉ cho thao tác trên canvas. Dùng khi viết hoặc sửa giao diện của app (thanh trên, thanh bên, canvas, Panel, menu, hộp thoại), không dùng cho giao diện bài giảng. Đã duyệt (SPEC §9 bản 2.3), thay cho skill `storycraft-ui` cũ.
---

# Soft Mono: UI app StoryCraft

Bản mẫu trực quan: `references/ban-mau.html` (artifact `https://claude.ai/artifact/8JefxvphTKSteaMBByXmdg`). Mẫu và skill này khớp nhau; khi lệch thì skill thắng, rồi sửa mẫu.

**Trạng thái:** đã duyệt 21/11/2026 (SPEC §9 bản 2.3; `LICH-SU.md` mục "Phiên 36: hệ thiết kế Soft Mono"). SPEC §9 thắng khi mâu thuẫn. Mã app chuyển dần qua 3 đợt `0.10.15`–`0.10.17`.

## Ý tưởng
- Khung app **đơn sắc** (đen, trắng, xám trung tính): mọi màu sắc trên màn hình nhường cho bài giảng.
- **Một màu nhấn** (xanh `accent`) chỉ cho thao tác: khung chọn, tay nắm, đường gióng, nhãn cỡ, vòng tiêu điểm, vùng thả, chấm "chỉnh riêng". Không dùng cho nút, chữ, nền mục chọn.
- **Mỗi vùng một nút chính** (nền `primary`): "Dạy" ở thanh trên, "Áp dụng" ở Panel, nút xác nhận ở hộp thoại.
- Chỉ áp cho lớp UI app. Bài giảng dùng token theme riêng; hai lớp không dùng chung token; đổi theme bài giảng không làm đổi điểm ảnh nào của UI app. Slide giữ màu theme ở cả chế độ sáng và tối của app.

## Token (`src/ui/tokens.css`, biến `--ui-*`, sáng / tối theo `data-ui-theme`)
| Token | Sáng | Tối | Dùng cho |
|---|---|---|---|
| `bg` | `#F4F4F5` | `#0A0A0B` | nền ngoài, khe giữa khối |
| `surface` | `#FFFFFF` | `#18181B` | khối, menu, hộp thoại |
| `surfaceAlt` | `#F0F0F2` | `#27272A` | ô nhập, nút phụ, nền canvas, di chuột |
| `surfaceHover` | `#E7E7EA` | `#323238` | di chuột trên nút phụ |
| `border` | `#E4E4E7` | `#2E2E33` | viền khối, nút viền, đường chia |
| `borderStrong` | `#D4D4D8` | `#3F3F46` | viền ô nhập khi di chuột, ô tick trống, công tắc tắt |
| `text` / `textMuted` | `#18181B` / `#6B6B74` | `#FAFAFA` / `#A1A1AA` | chữ / nhãn, số đếm, chữ gợi ý |
| `primary` / `onPrimary` | `#18181B` / `#FFFFFF` | `#FAFAFA` / `#18181B` | nút chính, công cụ đang dùng, công tắc bật, ô tick bật, badge đậm |
| `accent` (= `focus`) | `#0B8CE9` | `#3BADFF` | thao tác (xem trên) |
| `accentSoft` | `#0B8CE9` 14 % | `#3BADFF` 18 % | vòng ngoài ô đang gõ |
| `selection` | `#E9E9EC` | `#2E2E33` | mục đang chọn trong danh sách |
| `danger` / `dangerSoft` | `#DC2626` / `#FEF2F2` | `#F87171` / đỏ 12 % | xóa, lỗi |
| `warning` | `#EA580C` | `#FB923C` | cảnh báo (không làm màu nhấn) |
| `kind-<loại>` | text `#2563EB`, card `#7C3AED`, quiz `#E11D48`, image `#0891B2` | bản sáng hơn | chấm loại đối tượng |
| `shadowPop` | bóng nhẹ | bóng đậm + viền 1 px | chỉ menu, Quick menu, hộp thoại, thông báo |

- Bỏ `accentStrong` / `accentText` (thay bằng `primary` / `onPrimary`). `accent` đạt ≥ 3 : 1 trên `surface`; `textMuted` đạt ≥ 4,5 : 1 trên `bg`, `surface`, `surfaceAlt` (kiểm ở `tokens.test.ts`).
- Bo: `radius-sm` 6 (ô tick 4, tay nắm 3), `radius-md` 10 (ô nhập), `radius-lg` 14 (khối), `radius-pill` 999 (nút, badge, ô tìm, Quick menu); menu và hộp thoại 12 / 16; mục trong danh sách / menu 8.
- Khoảng: `space-1…6` = 4 / 8 / 12 / 16 / 24 / 32; khe giữa khối và lề ngoài 8; đệm Panel 14.
- Chữ: **Inter** (dự phòng `system-ui`), cỡ 12 / 13 / 14 / 16, đậm 400 / 500 / 600 / 700; dòng 1,45; số trong ô và cột dùng `tabular-nums`. Không chữ dưới 12 px.
- Hàng `rowH` 32 px; trong Panel và Quick menu `ctlH` 28 px (Panel giữ hàng 28, rộng mặc định 320, kéo 240–480). Token thêm: `onAccent`, `onDanger`, `halo`, `scrim`, `gap`. Mã màu chỉ ở `tokens.css` (có kiểm tự động).

## Bố cục trình soạn
- Lưới: thanh trên cao 52 px trải ngang; dưới là thanh bên 240 px, canvas co giãn, Panel 280 px. Mỗi vùng là một **khối nổi** (`surface`, viền 1 px `border`, bo 14) trên nền `bg`, khe 8 px. Rộng tối thiểu 1280 px.
- Thanh trên: "StoryCraft" (14 px đậm 700), số phiên bản (12 px `textMuted`), breadcrumb (`textMuted`, mục cuối `text`); bên phải Hoàn tác (nút viền), Xem thử (nút phụ), Dạy (nút chính + mũi tên).
- Canvas: dải công cụ trên cùng (đường chia dưới), vùng sân khấu nền `surfaceAlt`, slide ở giữa có bóng nhẹ.

## Thành phần
- **Nút** (cao 32, trong Panel / Quick menu 28, đệm ngang 14 / 12, chữ 13 đậm 500, bo pill, icon 16 cách chữ 6):
  - Chính: nền `primary`, chữ `onPrimary`; di chuột mờ 88 %.
  - Phụ: nền `surfaceAlt` → `surfaceHover`.
  - Viền: nền `surface`, viền `border` → nền `surfaceAlt`.
  - Trong suốt: chỉ hiện nền `surfaceAlt` khi di chuột (công cụ, Quick menu, Hủy).
  - Xóa: kiểu nút viền, chữ / icon `danger`, di chuột nền `dangerSoft`. Nút xác nhận trong hộp xóa: nền `danger`, chữ trắng.
  - Khóa: mờ 40 %, con trỏ cấm.
  - Chỉ icon: tròn 32 (28 trong Quick menu), BẮT BUỘC `IconButton` với `label` (aria-label + title). Công cụ đang dùng: nền `primary`.
  - Nhóm nút: chung một viền pill, ngăn bằng đường 1 px (ví dụ "Sắp xếp | ^").
- **Ô nhập / ô chọn / ô nhiều dòng:** nền `surfaceAlt`, viền trong suốt, bo 10, cao 32 (nhiều dòng 64), đệm 12. Di chuột: viền `borderStrong`. Đang gõ: viền `accent`, vòng 3 px `accentSoft`, nền `surface`. Lỗi: viền `danger` + dòng lỗi 12 px ngay dưới. Nhãn ở trên, 12 px `textMuted` đậm 500, cách 6. Ô tìm: bo pill, kính lúp bên phải.
- **Badge:** pill cao 20, chữ 12 đậm 500; thường nền `surfaceAlt`; đậm nền `primary` ("Theo theme"); cảnh báo viền và chữ `warning`.
- **Chỉnh riêng:** chấm 6 px `accent` trước nhãn ô.
- **Công tắc** 36 × 20 (tắt `borderStrong`, bật `primary` + núm `onPrimary`); **ô tick** 16, bo 4 (bật nền `primary` + dấu `onPrimary`); **radio** 16 (bật viền dày 5 `primary`).
- **Danh sách** (cây Scene / Slide / Layer, menu): hàng 32 (menu 30), bo 8, đệm 10, icon 16 cách 10. Di chuột: nền `surfaceAlt`. Đang chọn: nền `selection` + chữ đậm 600. Khóa: mờ 45 %. Số đếm 12 px `textMuted` sát phải. Chấm loại 8 px sát phải, luôn kèm icon. Slide con thụt 38, chữ `textMuted` (đang mở: `text`).
- **Tiêu đề mục:** 12 px `textMuted` đậm 500, viết thường như chữ thường ("Scene", "Layer"); không chữ hoa.
- **Panel:** đầu Panel = chấm loại + tên (14 đậm) + badge dạng + badge "Theo theme" / "Chỉnh riêng" sát phải. Ô hai cột cách 10. Nhóm cách nhau đường chia 1 px tràn mép. Hàng công tắc cao ≥ 28, nhãn trái, điều khiển phải. Chân Panel: Xóa (trái), Về theme (phụ), Áp dụng (chính, sát phải).
- **Menu chuột phải:** rộng ~240, đệm 4, bo 12, `shadowPop`; mục có icon, phím tắt 12 px `textMuted` sát phải; mục xóa chữ `danger`, ngăn bằng đường chia, nhãn có "…".
- **Quick menu:** thanh pill nổi trên đối tượng, đệm 4, `shadowPop`; nút trong suốt 28; ô màu chữ nhật 13 × 11 trước nhãn (như đồng bộ 10); ngăn nhóm bằng đường 1 px; đóng bằng Esc.
- **Hộp thoại:** rộng ≤ 400, đệm 20, bo 16, `shadowPop`; tiêu đề 16 đậm 600 dạng câu hỏi ("Xóa layer "Thẻ từ"?"); thân 14 `textMuted` nói rõ hậu quả; nút phải: Hủy (phụ) + xác nhận. Xóa luôn qua hộp này (SPEC §8.8).
- **Thông báo nhanh:** pill nền `primary`, chữ `onPrimary`, nút "Hoàn tác" viền theo màu chữ.
- **Cảnh báo tại chỗ:** khung nhỏ có icon `warning`, tiêu đề 13 đậm, mô tả 12.

## Thao tác trên canvas
- Khung chọn: viền 2 px `accent`, cách đối tượng 4 px, **thêm viền sáng 1 px trong và ngoài** để thấy trên mọi nền bài giảng.
- Tay nắm: ô 10 px nền trắng viền 2 px `accent`, bo 3, ở bốn góc (thêm cạnh khi cần).
- Nhãn cỡ: pill `accent` chữ `onAccent` 12 px đậm 600 `tabular-nums`, nằm **trên** khung chọn (không đè tay nắm dưới và thanh Quick menu).
- Đường gióng: nét đứt 1 px `accent`.
- Trên canvas không dùng màu đen / trắng của UI làm tín hiệu chọn.

## Quy tắc chung (giữ từ SPEC §9.2)
1. Phẳng, không gradient; bóng chỉ cho thành phần nổi.
2. Icon SVG nét 1,5, cỡ 16 / 20 (`src/ui/Icon.tsx`, kiểu Lucide); không emoji.
3. Mọi trạng thái: di chuột, chọn, khóa, lỗi, đang tải; con trỏ tay; vòng tiêu điểm 2 px `accent` cách 2 px luôn thấy.
4. Tương phản chữ ≥ 4,5 : 1; viền điều khiển ≥ 3 : 1 khi cần nhận ra (ô nhập ở chế độ tối dựa vào viền khi di chuột / gõ).
5. Vùng bấm ≥ 24 × 24 (chuột), 44 × 44 (cảm ứng).
6. Chuyển động 150 ms, chỉ cho nền / viền / màu / núm công tắc; tắt khi `prefers-reduced-motion`.
7. Sáng / tối theo hệ thống, đổi tay được, nhớ lựa chọn.
8. Màu loại đối tượng không là tín hiệu duy nhất.

## Kiểm trước khi giao
- Không mã màu / cỡ cứng ngoài `tokens.css`.
- Mỗi vùng không quá một nút chính.
- Xem cả sáng và tối; đổi theme bài giảng không đổi UI app.
- Nút chỉ icon có nhãn; Tab đi qua đủ, vòng tiêu điểm thấy rõ.
