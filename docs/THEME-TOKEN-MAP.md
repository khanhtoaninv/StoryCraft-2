# Bảng thành phần theo theme (token)

Mục đích (ý kiến G1, đợt D–L 5): biết **thành phần nào của bài giảng lấy giá trị từ token nào**, để khi làm theme mới (Neo-Brutal, Playful-Game…) chỉ cần đổi tệp JSON của theme là mọi thứ đổi theo. Nguồn: `docs/theme-mac-dinh.json` (theme mặc định, đủ mọi khóa) và mã ở `src/lecture/`.

Quy tắc:
- Thành phần bài giảng **không** viết cứng mã màu / cỡ; kiểm tự động `src/lecture/tokensScan.test.ts` quét điều này.
- Thứ tự áp: theme → chỉnh riêng của Task (`look`) → chỉnh riêng của đối tượng (`style`, `look`). Đối tượng đã chỉnh riêng **không** đổi khi đổi theme; "Về theme" xóa chỉnh riêng (từng ô, cả đối tượng, cả slide, cả course). Đổi theme khi có chỉnh riêng thì app hỏi giữ hay đưa tất cả về theme.
- Giá trị suy ra (bo góc / viền theo cạnh ngắn, chữ Auto theo tương phản, màu nút loa) tính lúc vẽ, không lưu.

## 1. Nhóm token

| Nhóm | Khóa | Ý nghĩa |
|---|---|---|
| `color` | `ink`, `muted`, `paper`, `card`, `line`, `overlay` | Chữ, chữ phụ, nền slide, nền thẻ / khung, đường kẻ, lớp phủ tối |
| `color` | `primary`, `secondary`, `accent`, `reward`, `success`, `danger` và cặp `on…` | Màu theo vai trò và màu chữ đặt trên nó |
| `font` | `heading`, `body`, `quiz` | Phông chữ |
| `weight` | `heading`, `body`, `button`, `quiz` | Độ đậm |
| `text` | `S`, `M`, `L`, `XL` (`pct`, `line`) | Thang cỡ chữ (px ở khung 1080) và giãn dòng |
| `space` | `xs` … `xl` | Khoảng cách, đệm |
| `radius` | `pct`, `max`, `card`, `pill` | Bo góc |
| `border` | `thin`, `thick`, `color` | Viền |
| `shadow` | `none`, `soft`, `solid` | Bóng |
| `button` | `shadow`, `fill`, `text`, `radius` | Nút |
| `image` | `border`, `borderPct`, `rounded`, `shadow` | Hình |
| `card` | `radius`, `border`, `shadow`, `pad`, `gap`, `upper` | Content Card, Quiz Card |
| `frame` | `radius`, `border`, `shadow` | Khung chung của đối tượng có khung |
| `quiz` | `radius`, `okText`, `noText`, `failText`, `accent`, `ok`, `no`, `soundCorrect`, `soundWrong` | Quiz: bo, chữ và màu phản hồi, âm đúng / sai |
| `lesson` | `menuBg`, `menuText`, `menuActiveBg`, `menuActiveText`, `frameBg`, `frameRadius`, `framePad`, `focusDim`, `decor`, `decorOpacity` | Layer Bài học |
| `motion` | `press`, `enter`, `emphasis`, `ambient` (+ `ambientColor`, `pressSound`) | Chuyển động và âm bấm |
| `scene` | `list` | Cảnh nền của layer nền |

## 2. Thành phần → token

| Thành phần | Phần | Token |
|---|---|---|
| Slide / layer nền | Nền | `color.paper`; cảnh nền `scene.list` (màu theo vai trò); nền động `motion.ambient`, `motion.ambientColor` |
| Layer phụ | Lớp phủ, khung nổi | `color.overlay` |
| Text | Chữ | `color.ink`; phông `font.body` / `font.heading`; cỡ `text.S…XL`; độ đậm `weight.*` |
| Text | Nền, viền, bo, bóng (khi bật) | `color.*` theo ô chọn; `border.*`; `radius.*`; `shadow.*` |
| Hình (màu / ảnh) | Nền màu mặc định | `color.secondary` |
| Hình | Viền, bo, bóng | `image.border`, `image.borderPct`, `image.rounded`, `image.shadow`; công thức tự động theo cạnh ngắn (`src/core/autoStyle.ts`) |
| Nút | Nền, chữ, bo, bóng | `button.fill`, `button.text`, `button.radius`, `button.shadow`; chữ `weight.button`; hiệu ứng bấm `motion.press`, âm `motion.pressSound` |
| Hotspot | Vùng bấm | Không vẽ màu (trong suốt khi dạy) |
| Block | Khoảng, lề | `space.*`; nền / viền nếu bật: `color.*`, `border.*`, `radius.*` |
| Icon, Line | Màu nét | `color.ink` hoặc màu chọn |
| Audio (đối tượng), nút loa ở góc | Nền, biểu tượng, viền, bóng | `color.accent` (đổi sang `ink` / `card` khi không tách được khỏi `color.paper`), `color.onAccent`, đang phát `color.danger` / `color.onDanger`; bóng theo `color.ink` |
| Content Card | Khung | `card.radius`, `card.border`, `card.shadow`, `card.pad`, `card.gap`; nền `color.card` |
| Content Card | Tiêu đề, đoạn văn, nhãn | `font.heading`, `font.body`, `text.*`, `color.ink`, `color.muted`; viết hoa `card.upper`; màu nhấn Auto theo tương phản |
| Quiz Card, Quiz | Khung và đáp án | `card.*`, `quiz.radius`, `font.quiz`, `weight.quiz`, `quiz.accent` |
| Quiz Card, Quiz | Phản hồi | Chữ `quiz.okText`, `quiz.noText`, `quiz.failText`; màu `quiz.ok`, `quiz.no`; âm `quiz.soundCorrect`, `quiz.soundWrong`; pháo giấy dùng màu theme |
| Icon Note, khung Note, Script | Khung, chữ | `color.card`, `color.ink`, `color.line`, `radius.card`, `text.S` / `text.M`, `font.heading`, `font.body` |
| Khung nổi (Video, ảnh phóng to) | Nền tối, nút | `color.overlay`; nút điều khiển theo `color.card` / `color.ink` |
| Video trong khung tương tác | Phụ đề CC | `caption.text`, `caption.edge` (viền, bóng), `caption.mark` (nền chữ đang đọc); vắng mặt thì trắng, đen, vàng |
| Video trong khung tương tác | Nền tối ở mốc, popup, icon số | `color.overlay`, `color.primary`, `color.onPrimary`, `color.card` |
| Layer Bài học | Menu trái, menu phải, ✕, menu Task | `lesson.menuBg`, `lesson.menuText`, `lesson.menuActiveBg`, `lesson.menuActiveText`; chữ `font.body`, `weight.button`, `text.M` |
| Layer Bài học | Khung nội dung | `lesson.frameBg`, `lesson.frameRadius`, `lesson.framePad`; viền `border.thick`, `color.line` |
| Layer Bài học | Focus, họa tiết nền | `lesson.focusDim`, `color.overlay`; `lesson.decor`, `lesson.decorOpacity` |
| Lesson plan, Take note | Chữ, tiêu đề, bảng, đường kẻ | `text.S` (đoạn), 1,1 S / 1,25 S (tiêu đề 3 / 2), `text.M` (tiêu đề 1); `font.heading`, `font.body`; `color.ink`, `color.muted`, `color.line`; `space.sm`; `radius.card` |
| Hiệu ứng | Vào, nhấn mạnh, bấm | `motion.enter`, `motion.emphasis`, `motion.press` |

## 3. Việc còn lại để theme mới "tự đồng bộ" hoàn toàn

- Thêm token cho kiểu bóng đặc lệch (Neo-Brutal): độ lệch và màu bóng đặc hiện nằm trong chuỗi `shadow.solid`; nên tách `shadow.offset`.
- Thêm token kiểu chữ nút (viết hoa, giãn chữ) nếu theme cần.
- Làm một theme mẫu thứ ba để kiểm bảng này (đã chốt để đợt sau, mục A10 của `docs/KE-HOACH-DOT-D-L.md`).
