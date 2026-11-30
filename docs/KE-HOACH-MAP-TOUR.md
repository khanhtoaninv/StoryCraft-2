# Kế hoạch code: Map tour (lập 30/11/2026, app `0.12.115`)

Chuẩn: `SPEC.md` 3.17 §11.7 "Map tour" (thắng tài liệu này), nghiệm thu ở `KE-HOACH-DUNG.md` mốc 12, bản phác `ban-phac/map-tour/map-tour.html`. **Đã duyệt 30/11/2026** (kế hoạch, M1–M10 và 8 tự quyết của SPEC 3.17). **Đã code cả ba đợt ở `0.12.116`** (`LICH-SU.md` "Đợt 0.12.116").

## 1. Đã chốt
Tách thành loại riêng, chung phần nền; 7 điểm và bản phác (gồm 7 tự quyết): `DE-XUAT-MAP-TOUR.md`.

## 2. Quyết định kỹ thuật (đã duyệt)
| # | Quyết định | Lý do |
|---|---|---|
| M1 | Loại mục mới `maptour`, không có tệp chính (như `reading`). Cột `library_items.kind` là chữ tự do, cột `interactive` có sẵn nên **chưa thấy cần di chuyển D1** | Đi theo đường Reading |
| M2 | Dữ liệu `v:1` ở `core/mapTourKit.ts`: `qtype`, `overview?` (góc), `stops[]` (`id`, `name`, `pin{lat,lng}`, `view{lat,lng,zoom,bearing,pitch}`, `info?`), `quiz[]` (câu như Audio, thêm `stop`). Nội dung thẻ cùng dạng `info` của Ảnh | Dùng lại kiểm, âm, media |
| M3 | Giới hạn: 30 điểm, 50 câu, Tiêu đề ≤ 200, Nội dung ≤ 3.800 ký tự, `MAX_INTERACTIVE_BYTES` | Vừa một lần Gen âm; như Ảnh |
| M4 | `zoom` lưu quy về khung 16:10 rộng 1.000 px; hiện bù `log2(min(rộng, cao × 1,6) / 1000)` trên phần bản đồ không bị thẻ che. Hàm thuần, kiểm đơn vị | Bản phác đã chạy cách này |
| M5 | Nền thêm **một** loại đối tượng `mapTour` (dữ liệu ở `config`); `formatVersion` 13 → **14**, hàm chuyển chỉ đổi số; tăng một lần cho cả ba đợt | Đúng quy tắc đổi cấu trúc |
| M6 | `restyle` thêm lựa chọn giữ khối nhà, mặc định vẫn bỏ. Thành phần bản đồ 3D riêng, dùng chung phần nạp thư viện, kiểu bản đồ, thông báo lỗi | Ảnh tương tác không đổi hành vi |
| M7 | Quiz: mỗi điểm một Quiz Card ẩn, chấm như Ảnh, nhưng **vẽ trong thẻ bên trái** thay khung nổi nền tối. Nền thiếu kiểu đặt này thì thêm vào nền | Bản phác; không viết bộ chấm riêng |
| M8 | Âm theo đường `/lib/items/:iid/speech` sẵn có (mở cho `maptour`); AI Gen đường riêng `/map-quiz`, lời nhắc lấy chữ của điểm | Quyền theo mục, Vận hành dùng được |
| M9 | Tên trong mã đặt khác nhau khi bỏ đuôi (`mapTourKit.ts`, `mapTourFrame.ts`, `MapTourStage.tsx`, `MapTourEditor.tsx`) | `filenames.test.ts` |
| M10 | Mỗi đợt chỉ hiện nút của phần đã làm | §9.2: không nút giả |

## 3. Ba đợt, mỗi đợt một lệnh "code"
**Trước đợt 1:** người dùng chạy bản phác trên **mạng lớp và máy chiếu** (tải được bản đồ, bay 3D đủ mượt).

### Đợt 1: điểm và góc nhìn
| Bước | Việc | Tệp chính |
|---|---|---|
| 1 Dữ liệu | Kiểu, kiểm, đọc, giới hạn, quy đổi góc nhìn | mới `core/mapTourKit.ts` |
| 2 Máy chủ | Loại `maptour`: tạo không tệp, lưu / đọc phần tương tác, Nhân bản, quyền, học sinh 403 | `server/src/v1/library.ts`, `libItems.ts`, `audio.ts`, `core/serverLib.ts`, `npm run gen:server` |
| 3 Nền | `formatVersion` 14, schema, hàm chuyển, bài mẫu, `mapTour`, bản đồ 3D (M6) | `docs/schema/`, `core/types.ts`, `core/migrate.ts`, `lecture/map/`, `core/mapKit.ts` |
| 4 Khung dạy | Hàng điều khiển (tham quan bằng tay, Toàn cảnh, 3D, Bay quanh, Tên điểm, toàn màn hình), điểm đánh số, thẻ chỉ có tiêu đề, Page Up / Down, Esc | mới `lecture/frame/mapTourFrame.ts`, `MapTourStage.tsx`; `registry.ts`, `types.ts`, `player/Player.tsx` |
| 5 Đường mở | "+ Tạo mới", chip loại, hình loại, "Dạy", "Xem", Chi tiết, Kiểm duyệt, bộ chọn của buổi và lesson, màn dạy trong buổi | `app/KhoBai.tsx`, `accountRoutes.ts`, `AccountPages.tsx`, `ContentPicker.tsx`, `ResourceDetail.tsx`, `ReviewPreview.tsx`, `KiemDuyet.tsx`, `TeachShell.tsx`, `libActions.ts` |
| 6 Màn sửa | Thêm, xóa, sắp điểm; góc nhìn, ghim, Toàn cảnh; ô tọa độ; Hoàn tác; Lưu; "Xem khi dạy" | mới `app/MapTourEditor.tsx`; `ResourceEdit.tsx` |

### Đợt 2: nội dung thẻ và tự tham quan
Media (ảnh, video ≤ 50 MB, YouTube), Tiêu đề, Nội dung định dạng, Gen âm và ba trạng thái; thẻ khi dạy, "Nghe", toàn màn hình media, A− A A+; "Tự tham quan" / "Tạm dừng" / "Đi tiếp", "Đã xem a/b", ✓, "Làm lại". Logic chuyến đi là hàm thuần, kiểm đơn vị. Dùng lại ô sửa media, chữ, âm của Ảnh bằng cách tách phần chung, không chép.

### Đợt 3: quiz
Dạng câu, "+ Câu hỏi", AI Gen theo điểm, giới hạn 50 câu; quiz trong thẻ (M7), Submit từng câu, "Quiz c/d", "Hiện đáp án"; tự tham quan dừng ở điểm còn câu.

Mỗi đợt kết thúc: build, lint, typecheck; chạy app ở cổng 5273 / 8987, chụp màn, đối chiếu bản phác; viết kiểm, chưa chạy; tăng phiên bản; commit.

**Tệp kiểm viết sẵn, chỉ chạy khi có lệnh:** `mapTourKit.test.ts`, `mapTourFrame.test.ts` (course hợp lệ schema), chuyển 13 → 14; `server/test/m12-map-tour.test.ts`; `e2e/m12-map-tour.spec.ts` (giả lập nguồn bản đồ, không dùng mạng). Sửa ca cũ đếm loại mục và số `formatVersion` 13.

## 4. Rủi ro
| Rủi ro | Cách giữ |
|---|---|
| Máy lớp yếu, bay 3D giật | Thử trước đợt 1; có nút tắt 3D |
| Kiểm tự động không dựng được 3D thật | Kiểm logic bằng đơn vị; e2e giả lập nguồn; người dùng xem tay trên máy chiếu |
| Điểm gần nhau đè lên nhau ở Toàn cảnh | Chuyển bằng nút trước / sau; chưa làm gom điểm (đề xuất sau nếu cần) |
| Thêm loại mục chạm nhiều màn | Rà mọi chỗ liệt kê loại (`grep` `'reading'`, `'image'`) trước bước 5 |
| `formatVersion` 14; thẻ trình duyệt cũ phải tải lại | Làm gọn ở bước 3, rà số 13 |
| `player/Player.tsx` dùng chung mọi bài | Chỉ thêm nhánh mới; đề xuất test mức 3 trước khi đẩy |

## 5. Đặc tả đã đọc khi lập
§11.3, §11.6, §11.7 (Cơ chế chung, Ảnh tương tác), phần khóa dịch vụ ở §12.4, thẻ Cài đặt ở §15. Đầu đợt 1 đọc thêm §1, §5, §7.5, §7.6, §8.8, §9, §10.3 và dò lại từ khóa theo `CLAUDE.md`.
