# Kế hoạch code: Ảnh tương tác (lập 30/11/2026, app `0.12.107`)

Chuẩn: `SPEC.md` 3.16 §11.7 "Ảnh tương tác" (thắng tài liệu này), nghiệm thu ở `KE-HOACH-DUNG.md` mốc 12, bản phác `ban-phac/anh-tuong-tac/`. **Đã code cả ba đợt ở `0.12.108`** (30/11/2026; chỗ làm khác kế hoạch: `LICH-SU.md` "Đợt 0.12.108"); chưa chạy test.

## 1. Đã chốt
- 19 điểm: `DE-XUAT-ANH-TUONG-TAC.md` mục 6.
- 10 điểm tự quyết khi viết đặc tả: **chốt giữ nguyên cả 10** (30/11/2026, người dùng "Tự quyết đi").

## 2. Quyết định kỹ thuật (tự quyết, chờ duyệt cùng kế hoạch)
| # | Quyết định | Lý do |
|---|---|---|
| K1 | Dữ liệu ở `library_items.interactive`, JSON `v:1` (`src/core/imageKit.ts`): `qtype`, `pins[]` (`id`, `kind`, `x`, `y` 0–100, `name`, `info?`, `map?`), `quiz[]` (câu như Audio, thêm `pin`). Không di chuyển D1 ở đợt 1, 2 | Cột có sẵn; Nhân bản đã chép cột này và tệp của mục |
| K2 | Nền thêm **một** loại đối tượng `imageStage` (ảnh thu phóng kèm icon; dữ liệu ở `config`). `formatVersion` 12 → **13**, hàm chuyển chỉ đổi số. Popup Thông tin, Map vẽ từ dữ liệu icon, không thêm loại | Đúng quy tắc đổi cấu trúc; chỉ tăng một lần cho cả ba đợt |
| K3 | Quiz: mỗi icon một Quiz Card ẩn (`pages: 'one'`), mở bằng `CuePopup` như Video | Dùng lại chấm, Submit từng câu, câu trước / sau |
| K4 | Thu phóng là logic thuần (`lecture/frame/pinView.ts`), trạng thái ở khung; một thành phần vẽ ảnh + icon dùng chung màn sửa và khung dạy | Vị trí icon giống hệt hai nơi; kiểm đơn vị được |
| K5 | Icon: kích cỡ theo khung, tối thiểu 44 px trên màn thật; màu từ token: Thông tin `primary`, Quiz `accent`, Map `secondary` | §7.6, không viết cứng màu |
| K6 | Content: chuỗi chữ định dạng sẵn có (`<b>`, `<i>`, `<span data-color>`), màu chọn trong token theme; Title ≤ 200, Content ≤ 3.800 ký tự | Đổi theme thì màu theo; đọc vừa một lần Gen (4.096) |
| K7 | Âm: lưu kèm chữ đã đọc; khác chữ hiện tại thì "Âm không còn khớp". Gen qua đường riêng của mục `POST /lib/items/:iid/image-speech` | Quyền theo mục, Vận hành dùng được |
| K8 | "Xem khi dạy" dựng course tạm từ bản đang sửa, mở trình dạy chế độ xem trước phủ màn; tệp vừa tải hiện bằng địa chỉ tạm trong trình duyệt | Đúng tự quyết 8; Audio, Video giữ cách cũ (phải Lưu) |
| K9 | Mỗi đợt chỉ hiện nút của loại đã làm (đợt 1: chỉ "+ Thông tin", menu Thông tin và Tên icon, chân "Đã xem a/b"); máy chủ từ chối loại chưa làm | §9.2 quy tắc 14: không nút giả |
| K10 | "Xem" ảnh vẫn mở thẻ mới (như PDF); "Dạy" vào `#/im/<mục>`. Tải ảnh trong hộp chọn của buổi không chuyển sang màn sửa | §11.7; không kéo giáo viên rời buổi |
| K11 | Học sinh không có quyền đọc Thư viện, nên "không lộ đáp án" kiểm bằng: đường đọc trả 403 | Chưa có màn xem trước riêng cho học sinh |
| K12 | Đổi tệp ảnh mà không gửi phần tương tác thì máy chủ bỏ icon (như Audio); màn sửa luôn gửi kèm theo lựa chọn giữ / bỏ | Không để icon lạc trên ảnh khác |

## 3. Đợt 1 (`0.12.108`): ảnh thu phóng, icon Thông tin
Làm theo thứ tự; hết mỗi bước phải qua typecheck.

| Bước | Việc | Tệp chính |
|---|---|---|
| 1 Dữ liệu | Kiểu, kiểm, đọc, giới hạn (30 icon, 900.000 byte), danh sách tệp; viết kiểm đơn vị | mới `core/imageKit.ts` |
| 2 Máy chủ | Cho mục ảnh lưu, đọc phần tương tác (`libItemPatch`, `mediaItem`, `partsOf`, `checkedInteractive`); tệp của icon vào kho mục, đọc qua `/part/:hash`; đường Gen âm; kiểu `ImageView` và API phía app | `server/src/v1/libItems.ts`, `audio.ts`, `library.ts`, `reading.ts`, `routeList.ts`; `core/serverLib.ts` |
| 3 Nền | `formatVersion` 13, schema, `khoa-schema.json`, `npm run gen:server`, bài mẫu `docs/vi-du/`, kiểm đang chờ số 12; `imageStage`, `pinView` | `docs/schema/`, `core/types.ts`, `core/migrate.ts`, `lecture/ObjectView.tsx` |
| 4 Khung dạy | `imageCourse`, menu, chân khung, popup Thông tin (ba cách bố trí, toàn màn hình, nút Nghe, đóng thì dừng), Esc từng lớp, Tab / Enter, A− A+ | mới `lecture/frame/imageFrame.ts`, `PinStage.tsx`, `InfoPopup.tsx`; `registry.ts`, `types.ts`, `player/Player.tsx` |
| 5 Đường mở | Tải ảnh mở màn sửa; `#/im/<mục>`; "Dạy" ở Thư viện, Chi tiết, buổi (nay loại lạ rơi vào `AudioPlay`) | `app/KhoBai.tsx`, `accountRoutes.ts`, `AccountPages.tsx`, `TeachShell.tsx`, mới `ImagePlay.tsx` |
| 6 Màn sửa | Đặt, kéo, xóa icon; ô sửa; Hoàn tác (không lùi qua ảnh đã Lưu khác); Lưu, rời màn thì hỏi, khóa khi đang lưu; "Đổi ảnh" Hủy / Bỏ icon / Giữ icon; mọi xóa đều hỏi; màn hẹp xếp dọc | mới `app/ImageEditor.tsx`, `ImagePinForm.tsx`; `ResourceEdit.tsx` |
| 7 Media, âm | Tải ảnh, video (≤ 50 MB), link YouTube; gỡ thì hỏi; Gen chọn giọng, hỏi lần đầu, ba trạng thái; "Xem khi dạy" | như bước 6 |
| 8 Soát | Build, lint, typecheck; chạy app ở cổng riêng 5273 / 8987, chụp màn sửa, khung dạy, popup ở 1280 và 1440, sáng và tối; đối chiếu bản phác, sửa chỗ lệch; ghi tài liệu, tăng phiên bản, commit | |

**Tệp kiểm viết sẵn, chỉ chạy khi có lệnh:** `imageKit.test.ts`, `pinView.test.ts`, `imageFrame.test.ts` (course hợp lệ schema), kiểm chuyển 12 → 13; `server/test/m12-anh.test.ts` (quyền, Vận hành, học sinh 403, giữ / bỏ icon, giới hạn, Nhân bản); `e2e/m12-anh.spec.ts` theo từng ý nghiệm thu đợt 1 (icon đúng chỗ, không đổi cỡ ở 100–600 %; không gọi dịch vụ trước khi bấm; khóa không xuống trình duyệt). Sửa ca cũ đang dựa vào mục ảnh (`m12-thu-vien`).

## 4. Đợt 2: icon Quiz
- `imageKit`: câu gắn icon, 50 câu cả ảnh, đổi dạng câu thì hỏi.
- Màn sửa: "+ Quiz", "+ Câu hỏi", AI Gen (3 / 5 / 8, độ khó, hủy, tạo lại từng câu, hỏi rồi thay câu của icon đó); dùng lại ô soạn câu của Audio.
- Máy chủ: lời nhắc riêng lấy chữ icon Thông tin (không phải câu nghe hiểu, không có "dòng căn cứ"); lọc câu sai dạng.
- Khung: K3, Q1 Q2, ô tròn / vuông, ✓, "Quiz c/d", "Hiện đáp án", "Làm lại".
- Audio, Video không đổi hành vi.

## 5. Đợt 3: icon Map
- **Trước khi code:** người dùng thử trên mạng lớp và máy chiếu (tải được nguồn, chạy được WebGL).
- MapLibre GL JS đóng gói trong app, nạp khi cần; kiểu bản đồ và vùng ẩn chữ lấy từ `ISLANDS`, `mapStyle`, `readPlace` của bản phác, rà ở nhiều mức phóng.
- Màn "Chọn vị trí và tầm nhìn", popup 16:10, báo mất mạng / không có WebGL.
- Admin › Cài đặt › Bản đồ (nơi lưu khảo sát đầu đợt; có thể cần di chuyển D1); kiểm chính sách tải của trình duyệt (CSP) với nguồn bản đồ.
- Kiểm tự động giả lập nguồn, không dùng mạng.

## 6. Rủi ro
| Rủi ro | Cách giữ |
|---|---|
| `formatVersion` 13 chạm khoảng 30 tệp; thẻ trình duyệt cũ còn mở sẽ không lưu được bài tới khi tải lại | Làm gọn ở bước 3, build và rà `grep` số 12 trước khi đi tiếp |
| `player/Player.tsx` dùng chung mọi bài | Chỉ thêm nhánh popup mới và đường báo lệnh của khung; đề xuất mức test 3 trước khi đẩy |
| Chụm hai ngón, kéo cảm ứng khó kiểm tự động | Kiểm logic bằng đơn vị; người dùng thử trên máy cảm ứng |
| Cuộn chuột, phím trong khung dạy đụng chuyển trang | Chặn trong khung ảnh; có ca kiểm Enter / Space / Esc |
| Đợt 1 lớn | Commit tạm theo bước trên nhánh phiên nếu dài |

## 7. Đặc tả đã đọc khi lập
§1, §7.5, §7.6, §8.8, §9, §10.3, §10.4, §11.3, §11.6, §11.7 (Cơ chế chung, Audio, Ảnh), §12.4, §15. Đợt 2 đọc thêm §5; đầu mỗi đợt dò lại từ khóa theo `CLAUDE.md`.

## 8. Ghi nhận ngoài phạm vi (đọc mã, chưa chạy thử)
Tạo âm ở màn PDF gọi `/ai/speech`; đường này chỉ cho giáo viên và Học vụ / Admin, nên **Vận hành** có lẽ bị từ chối dù được tạo mục PDF. Chưa sửa; có thể chuyển sang đường theo mục như K7.
