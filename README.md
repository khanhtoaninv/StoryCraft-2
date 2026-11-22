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

### Máy chủ trên máy (mốc 11: tài khoản, trường, lớp, học sinh)
Không cần tài khoản Cloudflare: máy chủ chạy giả lập (Miniflare), dữ liệu ở `.wrangler/`. Mở hai cửa sổ dòng lệnh:

```bash
npm run dev:server   # cửa sổ 1: máy chủ ở http://127.0.0.1:8787
```
```bash
npm run seed:server  # cửa sổ 2: nạp 2 trường thử (in ra email, mật khẩu, mã lớp, PIN)
```
```bash
npm run dev          # cửa sổ 2: app; mở địa chỉ Vite in ra, bấm "Đăng nhập"
```

Tài khoản quản trị hệ thống của riêng bạn: `npm run tao-quan-tri -- <email>` (máy chủ phải đang chạy). Học sinh vào lớp ở `#/hoc`. Chi tiết: `docs/VAN-HANH.md`.

Lần đầu trên máy mới: `npx playwright install chromium`. Nếu đã có Chromium sẵn, đặt `PW_CHROMIUM=<đường dẫn>`.

## Cấu trúc mã
| Thư mục | Nội dung |
|---|---|
| `src/app/` | Khung ứng dụng (thanh trên, thanh bên, màn thao tác, Panel) |
| `src/ui/` | Thành phần và token của UI app (`tokens.css`); không dùng token bài giảng |
| `src/core/` | Dữ liệu course, hàm chỉnh sửa, lưu trữ (từ mốc 1) |
| `src/lecture/` | Giao diện bài giảng và theme (từ mốc 2–4); tách hẳn khỏi `src/ui/` |
| `src/learn/` | Màn học sinh vào lớp (mốc 11), không tải mã trình soạn |
| `server/` | Worker: API v1 (`server/src/v1`), kho SQLite mỗi trường, tệp di chuyển (`server/migrations`) |
| `e2e/` | Kiểm trình duyệt thật |
