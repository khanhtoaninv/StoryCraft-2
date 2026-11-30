# Bàn giao: Ảnh tương tác và Map tour (28–29/11/2026)

Tài liệu cho phiên mới. Ảnh tương tác đã code ở `0.12.108` (`LICH-SU.md`); Map tour chưa có mã. Ảnh tương tác đã có ở `SPEC.md` 3.16 §11.7 (30/11/2026, thắng tài liệu này); Map tour: `SPEC.md` 3.17, `KE-HOACH-MAP-TOUR.md`.

## 1. Đọc theo thứ tự
1. Tệp này.
2. [DE-XUAT-ANH-TUONG-TAC.md](DE-XUAT-ANH-TUONG-TAC.md): điều đã chốt.
3. [ban-phac/anh-tuong-tac/README.md](ban-phac/anh-tuong-tac/README.md) và tệp HTML cạnh nó: bố cục, nhãn, hành vi (chạy `ban-phac/mo-tuong-tac.cmd`).
4. `SPEC.md` (bản trên `main`): §1, §8.8, §9, §11.3, §11.6, §11.7 "Cơ chế chung" và Audio, Video; §12.4; §7.5, §7.6; §10.3, §10.4. Dò thêm từ khóa theo `CLAUDE.md` "Đọc đặc tả".
5. Chỉ khi bàn Map tour: [DE-XUAT-MAP-TOUR.md](DE-XUAT-MAP-TOUR.md), [ban-phac/map-tour/README.md](ban-phac/map-tour/README.md).

## 2. Trạng thái
| Loại | Mức chốt | Việc kế |
|---|---|---|
| Ảnh tương tác | 19 điểm đã duyệt 30/11/2026; bản phác HTML đã sửa theo | đã vào SPEC 3.16; kế hoạch code: [KE-HOACH-ANH-TUONG-TAC.md](KE-HOACH-ANH-TUONG-TAC.md); đã code đủ ba đợt `0.12.108` |
| Map tour | mới chốt là loại riêng, bản đồ 3D | còn bàn (câu hỏi mở trong đề xuất) |

## 3. Đề xuất gốc của người dùng (nguyên văn)
> Ảnh tương tác
> Ý tưởng, tôi tải lên 1 bức ảnh đóng vai trò là 1 bài học, vào đó, sẽ gán thêm các icon lên ảnh. Vấn đề là tất cả cùng có thể thu phóng với nhau.
> Các icon này có 3 loại: Icon thông tin và Icon Quiz và Icon Map
> 1/ Icon thông tin
> Các trường bao gồm
> - Ảnh/Video
> - Tille
> - Content: có thể trình bày được như là 1 văn bản (đậm, nghiêng, màu, …)
> Vấn đề là khi ấn vào icon, sẽ ra 1 cửa sổ nhỏ (đóng vai trò là khung nổi hiển thị) có các thông tin này, nếu là icon chỉ có Ảnh/Video thì Ảnh/Video đó sẽ hiển thị toàn khung. Ở ảnh có thêm nút full screen, ấn vào nút thì xem toàn màn hình.
> Các text có thể có cả âm thanh, (ấn gen để có âm thanh)
> 2/ Icon Quiz
> Tôi chưa biết cách làm thế nào để có Quiz.
> Nhưng mỗi Icon khi ấn vào sẽ đưa ra 1 khung nổi (trên nền đen 60%) như kiểu Quiz on Video, ấn vào đó để làm bài.
> 3/ Icon Map
> Kết nối với Google Map.
> Khi có Icon Map, ấn vào để khai báo địa điểm muốn google map trỏ đến. Khi ấn vào Icon thì ra khung map trên ảnh, ấn vào nút phóng trên khung map thì mở toàn màn hình, đồng thời, trong khung map, có thể thu phóng bản đồ để học sinh nhìn rõ hơn

## 4. Diễn tiến quyết định (dòng sau thay dòng trước)
| # | Người dùng | Kết quả |
|---|---|---|
| 1 | đồng ý | Quiz như Quiz trên video, thay mốc thời gian bằng vị trí trên ảnh |
| 2 | ok | Cả 9 đề xuất: icon giữ cỡ khi phóng; icon khác hình, đánh số, đánh dấu đã xem, bật tên; bố cục khung Thông tin; mỗi icon một media; video tải lên và YouTube; một âm mỗi icon, tạo khi bấm Gen; AI gợi ý câu từ chữ icon Thông tin, ra Nháp; một ảnh, tối đa 30 icon; thứ tự Thông tin → Quiz → Map |
| 3 | "chọn OpenStreetMap…" | Bỏ Google Maps |
| 4 | đồng ý các đề xuất | Menu khi dạy, màn sửa, hỏi giữ / bỏ icon khi đổi ảnh; dựng bản phác |
| 5 | "lưu ý cách lấy vị trí, tỷ lệ tầm nhìn…; lấy toạ độ phải có màn preview" | Màn "Chọn vị trí và tầm nhìn", lưu khung nhìn |
| 6 | "về cơ bản đồng ý, đặc biệt hài lòng với việc đổi tên Hoàng sa, Trường sa" | Bản đồ vector, app tự ghi tên hai quần đảo (thay ảnh bản đồ chuẩn) |
| 7 | "tách thành 2 đối tượng tài nguyên… Ảnh tương tác… chỉ cần thấy định vị là được; Map tour: map 3d, có tái hiện không gian" → "Đúng, tách ra" | Map của Ảnh tương tác phẳng; Map tour là loại riêng |
| 8 | "Có, cập nhật" | Bản phác Ảnh tương tác dùng bản đồ vector phẳng |

## 5. Các điểm đã nêu để duyệt
**Đã duyệt cả 19 điểm ngày 30/11/2026:** quyết định ở [DE-XUAT-ANH-TUONG-TAC.md](DE-XUAT-ANH-TUONG-TAC.md) mục 6 (thắng khi lệch mục này). Bảng dưới giữ để biết bối cảnh.

### 5.1 Tự quyết trong bản phác (chờ duyệt)
1. Phóng ảnh tối đa 600 %.
2. Submit bật khi trả lời hết các câu của icon.
3. Câu AI gợi ý phải bấm "Duyệt" mới hiện khi dạy.
4. Chuyển sang "Khi dạy" thì làm lại từ đầu.
5. Map: lưu khung nhìn, khung 16:10, ghim không bắt buộc (đã ghi trong đề xuất, chưa hỏi riêng).
6. Chân khung "Đã xem a/b · Quiz c/d"; thêm icon Map thì mở ngay màn chọn vị trí; nút "Thế giới".

### 5.2 Bản phác lệch đặc tả hiện hành (đặc tả thắng nếu không duyệt khác)
| Chỗ | Bản phác | Đặc tả §11.7 (Audio, Video) | Đề nghị |
|---|---|---|---|
| Menu khung | một nút ☰ mở danh sách | nút viên chỉ icon ở header, tên hiện khi rê | theo đặc tả |
| Cỡ chữ | 85–160 %, bước 15 | 70–200 %, bước 10, A về 100 % | theo đặc tả |
| Bề rộng khung nổi | tối đa 720 | popup bằng một nửa "Chung màn" | theo đặc tả |
| Đổi về "Chọn một" | cắt đáp án không hỏi | hỏi, giữ đáp án đúng đầu | theo đặc tả |
| AI gợi ý | thêm một câu | chọn số câu, độ khó; có câu thì hỏi rồi thay | cần chốt: theo icon hay cả ảnh |
| Màu, hình | viết cứng | token theme (khung dạy), Soft Mono (màn sửa) | theo đặc tả |
| Số câu, đáp án | "1.", ô chữ nhật | nhãn Q1, Q2; ô tròn / vuông quanh A–D | theo đặc tả |

### 5.3 Chưa bàn tới
- Tải ảnh lên có mở ngay màn sửa như Audio, Video không; ảnh chưa gắn icon có nút "Dạy" không, "Xem" còn mở thẻ mới không.
- Ranh giới với đường "ảnh, PDF chuyển thành trang slide" (§10.3 và mốc sau).
- Chọn giọng đọc cho "Gen"; áp quy tắc hỏi xác nhận lần đầu gửi nội dung ra dịch vụ ngoài.
- Giới hạn cỡ video trong icon (tải tệp hiện tối đa 50 MB, chưa chốt).
- Chỗ Admin đổi địa chỉ nguồn bản đồ trong Cài đặt.
- Xem trước cho học sinh không lộ đáp án (áp như Audio).
- Thuộc mốc 12 hay mốc khác (nếu mốc 12, lần code kế là `0.12.84` tính từ `main` ngày 29/11/2026).

## 6. Kết quả khảo sát và nghiên cứu (đã ảnh hưởng quyết định)
- Sản phẩm tương tự: [H5P Image Hotspots](https://h5p.org/image-hotspots), [ThingLink](https://desystemshelp.leeds.ac.uk/thinglink-guides-for-staff-and-students/create-interactive-content/), [Genially](https://genially.com/features/interactions). Bài học: icon không quá to, đánh số, đánh dấu đã xem; nhãn trên hình [giúp làm bài](https://repub.eur.nl/pub/121858/Repub_121858.pdf). Icon tối thiểu 24 px ([WCAG 2.2](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/)), nên từ 44 px.
- Google Maps: cần khóa, bật thanh toán; [điều khoản](https://cloud.google.com/archive/maps-platform/terms-20250303) có mục cấm ứng dụng hướng tới trẻ em (chỉ thấy qua kết quả tìm kiếm, chưa đọc nguyên văn).
- Trên máy người dùng (28/11): `openstreetmap.org` không vào được theo tên miền; `tile.openstreetmap.org`, `nominatim`, `wiki` được. Ảnh bản đồ chuẩn từ chối trang không gửi Referer và ghi tên hai quần đảo bằng chữ Trung → bỏ.
- [OpenFreeMap](https://openfreemap.org/): miễn phí, cho dùng thương mại, phải ghi nguồn, không cam kết hoạt động. Thư viện [MapLibre GL JS](https://maplibre.org/projects/gl-js/) 5.24.1, khoảng 1 MB (nén 269 KB), cần WebGL.
- 3D: dữ liệu địa điểm Việt Nam chỉ đủ dựng khối nhà (số liệu trong đề xuất Map tour).

## 7. Mã app liên quan (khảo sát `main` `83200b0`, app `0.12.83`; kiểm lại trước khi sửa)
| Việc | Chỗ |
|---|---|
| Cột lưu phần tương tác có sẵn | `library_items.interactive` (`server/migrations/sys/0014_audio_tuong_tac.sql`); trần `MAX_INTERACTIVE_BYTES` 900 000 ở `src/core/audioKit.ts` |
| Kiểu dữ liệu, kiểm, đọc | mới, cạnh `src/core/audioKit.ts`, `videoKit.ts` (`checkQuiz`, `questionError`, `suggestPrompt`, `filterSuggestions`); đặt tên tệp không trùng khi bỏ đuôi |
| Chặn loại ảnh khi lưu | `server/src/v1/libItems.ts` `libItemPatch` (chỉ Audio, Video, Reading) |
| Đổi tệp | cùng hàm: Audio, Video bỏ hết phần tương tác; Ảnh cần giữ hoặc bỏ theo lựa chọn |
| Đọc, lưu phần tương tác | `server/src/v1/audio.ts` `mediaItem`, `partsOf`, `libAudioGet`, `libAudioPut` |
| Kiểm theo loại, ghi tệp vào kho mục | `server/src/v1/library.ts` `checkedInteractive` (loại lạ rơi vào nhánh Audio); media trong icon đăng ký như `readingFiles` |
| Loại tệp ảnh | `libItems.ts` `FILE_KINDS.image`: PNG, JPG, GIF, WebP (không SVG) |
| Giọng đọc | `server/src/v1/aiService.ts` `speak` |
| Khung dạy | `src/lecture/frame/registry.ts`, `types.ts` (`FrameKind`), thêm khung ảnh cạnh `videoFrame.ts` (popup, icon số, nền 60 %); `src/player/Player.tsx` dùng `FRAMES` |
| Đường mở | `src/app/KhoBai.tsx` `FRAME_PATH`, `isFramed`, `uploadFile`; `accountRoutes.ts`, `AccountPages.tsx` |
| Buổi dạy | `src/app/TeachShell.tsx`: loại lạ đang rơi vào `AudioPlay` |
| Màn sửa, Hoàn tác | `src/app/ResourceEdit.tsx` (thêm nhánh ảnh); `ResourceDetail.tsx`, `ReviewPreview.tsx`, `libActions.ts` |
| YouTube | `src/lecture/FloatView.tsx`, `youtubeId` ở `ObjectView` |
| Kiểm thử tham khảo | `server/test/m12-audio.test.ts`, `e2e/m12-video*.spec.ts`; ca bản đồ phải giả lập nguồn, không phụ thuộc mạng |

**Rà lại ngày 30/11/2026 (app `0.12.107`):** PDF đã thêm đường riêng ở các chỗ trên. `FRAMES` có Audio, Video, Reading; `FRAME_PATH` chưa có ảnh; `TeachShell` vẫn đưa loại lạ vào `AudioPlay`; `formatVersion` 12; di chuyển mới nhất `sys/0019`. Số dòng, chi tiết khác phải kiểm lại khi lập kế hoạch.

**Chốt thiết kế trước tiên:** khung dạy dựng course tạm hợp lệ schema. Nếu cần loại đối tượng mới (ảnh phóng được, icon, bản đồ) thì đổi `docs/schema/course.schema.json`, tăng `formatVersion` (đang 12) và viết hàm chuyển. §11.7: nền thiếu gì thì thêm vào nền, không vá riêng trong khung. Phóng bằng hai ngón chưa thấy có trong `src/lecture` (rà lúc đầu phiên, trên bản `0.12.81`).

## 8. Kế hoạch gợi ý (chưa duyệt)
| Đợt | Gồm | Xong khi |
|---|---|---|
| 1 | Dữ liệu, máy chủ, màn sửa ảnh, khung dạy thu phóng, icon Thông tin (media, chữ, Gen âm) | tải ảnh, gắn icon, dạy được; icon đi theo ảnh ở mọi mức phóng |
| 2 | Icon Quiz, AI gợi ý, đếm đã làm | câu nháp không hiện; chấm bằng Quiz Card |
| 3 | Icon Map: MapLibre tải khi cần, màn chọn vị trí, cấu hình nguồn | khung đã lưu thấy đủ vùng ở mọi cỡ màn; tên hai quần đảo đúng; mất mạng có báo |

Map: lấy `ISLANDS`, `OWN`, `mapStyle`, `readPlace` trong bản phác làm điểm xuất phát; đóng gói thư viện trong app (không tải từ CDN như bản phác); rà vùng ẩn chữ ở nhiều mức phóng; thử mạng và máy chiếu của lớp.

## 9. Việc cần làm trước lệnh "code"
1. ~~Người dùng xem bản phác, trả lời mục 5.~~ Xong 30/11/2026.
2. ~~Đưa vào `SPEC.md` §11.7, kèm đường dẫn bản phác.~~ Xong 30/11/2026 (bản 3.16).
3. ~~Cập nhật đề xuất, bản phác theo quyết định; ghi nghiệm thu vào `KE-HOACH-DUNG.md`.~~ Xong 30/11/2026.
4. Nhận lệnh "code" kèm đợt cần làm.
