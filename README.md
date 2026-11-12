# StoryCraft

Trình soạn và trình dạy **bài giảng tương tác** cho giáo viên, chiếu trên màn hình lớp học. Viết bằng React theo đặc tả trong `docs/`.

## Tài liệu
| Tệp | Nội dung |
|---|---|
| `docs/SPEC.md` | Đặc tả sản phẩm (nguồn sự thật) |
| `docs/KE-HOACH-DUNG.md` | Các mốc dựng và tiêu chí nghiệm thu |
| `docs/WIREFRAME.md` | Bố cục các màn hình chính |
| `docs/CARD-QUIZ-CHI-TIET.md` | Chi tiết Content Card và Quiz Card |
| `docs/theme-mac-dinh.json` | Theme mặc định đầy đủ giá trị |
| `docs/schema/course.schema.json` | JSON Schema của course |
| `docs/vi-du/course-mau.json` | Course mẫu hợp lệ (dữ liệu kiểm thử) |
| `docs/NHAT-KY.md` | Nhật ký tiến độ và bàn giao giữa các phiên |
| `CLAUDE.md` | Cách làm việc với repo này |
| `.claude/skills/ui-ux-pro-max/` | Skill thiết kế UI cho giao diện của app |

## Cách chạy
Cần Node 22 trở lên.

```bash
npm install
```
```bash
npm run dev          # chạy bản phát triển
```
```bash
npm run build        # kiểm kiểu + build ra dist/
```
```bash
npm run lint         # ESLint
```
```bash
npm test             # kiểm đơn vị (Vitest)
```
```bash
npm run test:e2e     # kiểm trình duyệt thật (Playwright); tự build và chạy bản xem trước
```

Lần đầu trên máy mới: `npx playwright install chromium`. Nếu đã có Chromium sẵn, đặt `PW_CHROMIUM=<đường dẫn>`.

## Cấu trúc mã
| Thư mục | Nội dung |
|---|---|
| `src/app/` | Khung ứng dụng (thanh trên, thanh bên, màn thao tác, Panel) |
| `src/ui/` | Thành phần và token của UI app (`tokens.css`); không dùng token bài giảng |
| `src/core/` | Dữ liệu course, hàm chỉnh sửa, lưu trữ (từ mốc 1) |
| `src/lecture/` | Giao diện bài giảng và theme (từ mốc 2–4); tách hẳn khỏi `src/ui/` |
| `e2e/` | Kiểm trình duyệt thật |
