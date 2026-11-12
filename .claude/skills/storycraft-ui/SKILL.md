---
name: storycraft-ui
description: Quy tắc UI của app StoryCraft (thanh bên, thanh công cụ, Panel, hộp thoại, menu). Dùng khi viết hoặc sửa giao diện của app, không dùng cho giao diện bài giảng.
---

# UI của app StoryCraft (rút gọn từ SPEC §9)

Chỉ áp cho **lớp UI của app**. Giao diện bài giảng dùng token theme riêng; hai lớp không dùng chung token.

## Token
- Nguồn duy nhất: `src/ui/tokens.css`, biến `--ui-*`, mỗi token có giá trị sáng và tối (`data-ui-theme`).
- Không mã màu / cỡ cứng trong thành phần; mã màu chỉ nằm ở `tokens.css` (có kiểm tự động).
- Nhóm: `bg surface surfaceAlt border text textMuted accent accentStrong accentText danger warning focus selection`; `space-1…6` (4/8/12/16/24/32); `radius-sm/md` (4/8); `size-xs/sm/md` (12/13/14); `rowH` 28; `kind-<loại>`.
- Chữ / viền màu nhấn trên nền sáng dùng `accentStrong`; nút chính dùng nền `accentStrong` + chữ `accentText`. `accent` (#0D9488) chỉ cho viền, vòng chọn, thành phần không phải chữ.

## Quy tắc
1. Phẳng, nền xám trung tính, một màu nhấn teal; không gradient; bóng nhẹ chỉ cho menu / hộp nổi; bo 4–8 px; viền 1 px.
2. Chữ Plus Jakarta Sans; nhỏ nhất 12 px; Panel 12–13 px; tiêu đề mục 12 px chữ hoa; dòng 1,4–1,5.
3. Mật độ dày: bậc 4 px, hàng 28–32 px (`--ui-rowH`).
4. Icon SVG nét 1,5 px, cỡ 16 / 20 (`src/ui/Icon.tsx`); không emoji. Nút chỉ icon dùng `IconButton` (bắt buộc `label` → aria-label + title).
5. Trạng thái: hover, chọn, khóa, lỗi, đang tải; con trỏ tay; vòng tiêu điểm luôn thấy (`--ui-focus`); chữ tương phản ≥ 4,5 : 1.
6. Vùng bấm ≥ 24 × 24 px (chuột), 44 × 44 px (cảm ứng).
7. Chuyển động 150–200 ms, chỉ phản hồi trạng thái; tắt khi `prefers-reduced-motion`.
8. Sáng / tối theo hệ thống, đổi tay được, nhớ lựa chọn. Trình soạn rộng tối thiểu 1280 px.
9. Màu loại đối tượng không là tín hiệu duy nhất: kèm icon hoặc chữ.
10. Đổi theme bài giảng không được làm đổi điểm ảnh nào của UI app.

Khi mâu thuẫn: quy tắc của `SPEC.md` thắng skill `ui-ux-pro-max`.
