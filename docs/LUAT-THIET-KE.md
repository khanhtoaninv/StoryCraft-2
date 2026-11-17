# Luật thiết kế tự thích ứng

Mục đích (ý kiến nhóm K): app tự cân chỉnh theo một bộ luật ổn định, để người soạn không phải chỉnh tay từng chỗ và bài giảng nhất quán. Mỗi luật ghi: phạm vi, công thức, nơi cài, kiểm tự động. Giá trị suy ra tính lúc vẽ, không lưu vào course (SPEC §7.3), trừ khi ghi khác.

Nguyên tắc chung:
1. **Theme là gốc.** Giá trị chưa chỉnh riêng luôn theo token (`docs/THEME-TOKEN-MAP.md`).
2. **Chỉnh riêng thắng luật.** Người soạn đã chọn một giá trị thì luật không ghi đè giá trị đó.
3. **Tương phản là luật bắt buộc.** Chữ ≥ 4,5 : 1 với nền; nét / nút ≥ 3 : 1.
4. **Có giới hạn.** Màu sinh tự động không vượt độ rực tối đa; số đo sinh tự động nằm trong khoảng cho phép.

## 1. Chữ

| Luật | Công thức | Nơi cài | Kiểm |
|---|---|---|---|
| Thang cỡ | 4 bậc `text.S / M / L / XL` của theme (mặc định 33 / 50 / 87 / 120 ở khung 1080) | `src/lecture/style.ts` | `theme.test.ts` |
| Vai trò | **Tiêu đề** = bậc L, XL (hoặc số px từ bậc L trở lên); **Nội dung** = còn lại | `src/core/autoStyle.ts` (`textRole`) | `autoColor.test.ts` |
| Cùng vai trò, cùng cỡ trong một Block | Cỡ đích của mỗi vai trò = cỡ dùng nhiều nhất; bằng nhau thì lấy cỡ lớn hơn | `syncedSizes`; lệnh "Đồng bộ cỡ chữ trong Block" (menu ⋯ của Block, nút ở Panel Block khi có lệch) | `autoColor.test.ts`, `e2e/dot-dl-6` ca 1 |
| Cảnh báo lệch cỡ | Panel Block báo số Text lệch cỡ so với chữ cùng vai trò | `src/app/Panel.tsx` | `e2e/dot-dl-6` ca 1 |
| Chữ nhỏ khi chiếu | Dưới 24 px ở khung 1080 thì báo khi soạn | `style.ts` (`small`) | có sẵn |
| Trình soạn (Lesson plan, Take note, Note) | Đoạn = S; Tiêu đề 3 = 1,1 S; Tiêu đề 2 = 1,25 S; Tiêu đề 1 = M | `FloatView.tsx` (`docSizes`) | `e2e/dot-dl-3` ca 7 |

**Chưa làm:** chữ trong Content Card / Quiz Card co theo `scale` của card (em), chưa quy về vai trò chung với Text đứng ngoài card. Cần bàn riêng (đụng cấu trúc card).

## 2. Hình khối

| Luật | Công thức (`s` = cạnh ngắn, đơn vị logic) | Nơi cài | Kiểm |
|---|---|---|---|
| Bo góc | 12 % `s`, trong 4–48, không quá `s / 2` | `autoStyle.ts` (`autoRadius`) | `autoStyle.test.ts` |
| Viền | `s / 80`, trong 2–6 | `autoBorder` | `autoStyle.test.ts` |
| Bóng | Nhân mọi số đo của bóng theme với `s / 400`, trong 0,5–2 (khối 400 là chuẩn) | `autoShadowScale`, `scaleShadow`; áp ở `style.ts` | `autoColor.test.ts`, `e2e/dot-dl-6` ca 2 |

## 3. Màu

| Luật | Công thức | Nơi cài | Kiểm |
|---|---|---|---|
| Bảng màu từ màu chủ đạo | 5 bậc cùng sắc (OKLCH), độ sáng 0,96 / 0,88 / 0,76 / 0,60 / 0,44; độ rực không quá 0,16 và giảm ở bậc nhạt | `src/core/autoColor.ts` (`tonesOf`); hiện trong bảng màu của app với tên "chủ đạo 1…5" | `autoColor.test.ts` |
| Chữ trên nền | Giữ màu chữ của theme nếu đạt 4,5 : 1; không thì chọn màu tương phản cao nhất trong gần đen / gần trắng của theme. Nền đen → chữ trắng; nền nhạt → chữ đen | `style.ts` (đối tượng), `theme.ts` (`readableOn`, card), `inkFor` | `theme.test.ts`, `autoColor.test.ts` |
| Viền theo nền | Khối có **màu nền chỉnh riêng** mà chưa chọn màu viền: viền cùng sắc, tối hơn nền (nền rất tối thì sáng hơn), tách khỏi nền ≥ 1,6 : 1 | `borderFor`; áp ở `style.ts` | `autoColor.test.ts`, `e2e/dot-dl-6` ca 2 |
| Bóng theo nền | Khối có màu nền chỉnh riêng mà chưa chọn màu bóng: bóng cùng sắc, tối, ít rực (pha trong suốt như bóng theme) | `shadowFor`; áp ở `style.ts` | `autoColor.test.ts` |
| Chọn màu là chỉnh riêng | Chọn bất kỳ màu nào thì lưu mã màu; đổi theme không đổi theo; "Về theme" để trả lại | SPEC §7.3 | có sẵn |

**Chưa làm:** giới hạn "mỗi slide tối đa 3 sắc chính" (cần bộ đếm sắc và cảnh báo); đổi màu chủ đạo ngay trong app (hiện màu chủ đạo là `color.primary` của theme).

## 4. Nút loa (audio)

| Luật | Công thức | Nơi cài | Kiểm |
|---|---|---|---|
| Khối có màu nền (đồng bộ 10, thay luật "một kiểu cho cả slide") | Nền nút = màu nền khối; icon và viền = đen / trắng của theme đạt 4,5 : 1; bóng cùng sắc với nền khối. Trong một slide các nút có thể khác màu nhưng cùng một luật | `theme.ts` (`speakerColors`) | `src/core/dongBo10.test.ts` |
| Khối có ảnh hoặc không nền | Nền `accent`, viền trắng (`onAccent`); `accent` không tách khỏi nền slide (`paper`, < 3 : 1) thì đổi sang `ink` / `card` | như trên | `theme.test.ts` |
| Đang phát | Đảo màu: nền = màu icon, icon = màu nền nút (bỏ nền đỏ) | như trên | `dongBo10.test.ts` |
| Thanh hover | Nền `card`; icon, thanh thời gian, viền = màu viền của nút; < 3 : 1 với `card` thì `ink` | `AudioBadge.tsx` | `dongBo10.test.ts` |

## 4b. Bộ màu chủ đạo (đồng bộ 10)

| Bộ | Chủ đạo | Phụ | Nhấn |
|---|---|---|---|
| Mặc định | màu của theme mặc định | | |
| Biển | `#0E7490` | `#1D4ED8` | `#D97706` |
| Rừng | `#15803D` | `#4D7C0F` | `#B45309` |
| Hoàng hôn | `#C2410C` | `#BE185D` | `#7C3AED` |
| Kẹo ngọt | `#DB2777` | `#7C3AED` | `#0891B2` |
| Trầm | `#334155` | `#475569` | `#B45309` |

Từ 3 màu gốc, `paletteTokens` (`src/core/palette.ts`) sinh đủ token màu trong OKLCH: màu nút giới hạn độ rực `MAX_CHROMA`, đậm dần cho tới khi chữ trắng đạt 4,5 : 1; `paper`, `ink`, `muted`, `line` theo sắc của màu chủ đạo; mọi cặp chữ / nền đạt 4,5 : 1. "Tự chọn màu chủ đạo": phụ / nhấn = xoay sắc độ 150° / 40°.

## 5. Âm phản hồi

| Luật | Công thức | Nơi cài | Kiểm |
|---|---|---|---|
| Mặc định theo theme | `quiz.soundCorrect`, `quiz.soundWrong`; thiếu thì `chime` / `buzz` | `src/lecture/sfx.ts` (`feedbackSound`) | `sfx.test.ts` |
| Tiếng ngắn | Dưới 2 giây, không dừng âm đang phát | `src/player/media.ts` | `sfx.test.ts`, `e2e/dot-dl-4` ca 6 |

## 6. Kiểm chung

- `src/lecture/tokensScan.test.ts`: lớp bài giảng không có mã màu viết cứng.
- Nhập theme: kiểm tương phản các cặp chữ / nền (`theme.ts`, `CONTRAST_PAIRS`).
