# Kế hoạch bước 7: chuyển Hình ảnh sang chuẩn UX (§11.8)

> **Đã duyệt** 02/12/2026 cùng 5 đề xuất ở mục 10; **đã code** `.133`–`.137`, đạt test mức 3 (02/12/2026) (lập 02/12/2026, app `0.12.132`). Bản phác **đã duyệt** 02/12/2026: `docs/ban-phac/chuan-ux/hinh-anh.html` (12 lần góp ý). Căn cứ: `SPEC.md` §11.8, §11.7 "Ảnh tương tác"; `BAN-GIAO-CHUAN-UX.md`.
> Đã đọc: `SPEC.md` §11.7 "Ảnh tương tác" (mọi mục), §11.8 (mọi mục).
> Mã đã xem: `imageKit.ts`, `draftKit.ts`, `libDraft.ts`, `imageFrame.ts`, `pinView.ts`, `imageDraft.ts`, `rich.ts`, `AudioEdit.tsx`, `VideoEdit.tsx`; một phần `DraftEdit.tsx`, `PinStage.tsx`, `ResourceView.tsx`, `library.ts`, `audio.ts`, `libItems.ts`, `useAudioWork.ts`. Chưa đọc kỹ: `ImageEditor.tsx`, `ImagePinForm.tsx`, `CardFields.tsx`, `RichField.tsx`, `ImageMapPicker.tsx`, `PinPopup.tsx`, `CountryPanel.tsx`, `MapView.tsx`: cỡ việc là ước lượng.

## 1. Phạm vi
- Hình ảnh đạt các điều chung của §11.8: thanh đầu, màn xem, tạo mới, tự lưu và áp dụng, mục chưa đủ, hoàn tác, màn sửa là khung "Xem thử" kèm panel.
- Thêm: nhiều ảnh (tối đa 5), icon Audio, ảnh luôn vừa ngang khung, mỗi câu một icon.
- Gỡ biểu tượng ngôi sao AI khỏi toàn app (đang có một chỗ ở màn sửa Audio).
- Không đổi schema D1, `formatVersion` của course. Không đổi cách chạy của Map tour, Video.
- Bám bản phác; chỗ bản phác không mô phỏng thì giữ như app: "Đang tải bản đồ…", máy không có WebGL, nguồn bản đồ ở Cài đặt, chụm hai ngón, toàn màn hình của ảnh / video trong thẻ.

## 2. Màn sửa
| Chỗ | Nội dung |
|---|---|
| Thanh đầu | Như §11.8 |
| Header khung | Đổi ảnh 1…5 (khi hơn một ảnh) · nút **Label** bo tròn hai đầu (màn sửa luôn bật) · Hiện đáp án, Làm lại (mờ) · Đặt lại thu phóng |
| Khung | Không hàng chân; kéo xuống hết trang. Xem thử, dạy giữ 16:9 |
| Panel, đầu | Thẻ "Ảnh 1…5" và "+" ("!" khi chưa đủ) |
| Phần **Ảnh** | Tên tệp, × (hỏi), "Tải ảnh lên" (thay ảnh: Hủy / Bỏ icon / Giữ icon). Gỡ ảnh duy nhất: còn ô trống, ẩn Tương tác. Còn nhiều ảnh: gỡ cả thẻ |
| Phần **Tương tác** | Thẻ Info · Audio · Quiz · Map. Mục xếp dọc, kẻ ngăn, thu thả được; nút thêm ở cuối rồi bấm lên ảnh |
| Info | Tên icon; Ảnh / Video (Không có, Ảnh, Video, YouTube); Title; Content: H1 H2 H3, B I U, một nút màu (chữ thường và 5 màu theme); × xoá chữ (Content gỡ luôn âm đọc, có âm thì hỏi); giọng, "Gen Voice" |
| Audio | Tên icon; "Tải Audio" / "Gen Audio" (đổi cách thì hỏi). Tải: "Tạo script tự động" / "Xoá script", "Dán chữ có sẵn", dòng có mốc giờ. Gen: ô Script, giọng, "Gen", dòng tự canh, cảnh báo khi chữ đã khác âm |
| Quiz | Số câu, độ khó, dạng (cả bài), "Gen Quiz" thay câu của ảnh đang chọn (giữ chỗ icon cũ). Mỗi câu một icon Q1, Q2…, 2–4 đáp án, không "Tên icon" |
| Map | Một bản đồ mỗi ảnh. Vào thẻ là chọn vị trí ngay trên ảnh; ô tọa độ / link, "Đi tới", "Thế giới", "Bỏ ghim", "Hủy", "Dùng khung nhìn này". Xong thì còn xem trước và "Sửa vị trí, tầm nhìn". Không chọn quốc gia khi soạn |
| Thẻ nổi trên khung | Giống khi dạy. Bấm phần nào trên thẻ thì panel tới ô đó; chọn ở panel thì thẻ mở và tô đúng chỗ; bấm chữ A–D để đánh dấu đúng. Có × cạnh Title và Content, thùng rác ở thẻ câu hỏi |
| Quick menu | Info: ảnh / video, thùng rác · Audio: tải, thùng rác · Quiz: thùng rác · Map: chọn vị trí, thùng rác |

**Không dùng biểu tượng ngôi sao:** nút tạo bằng AI chỉ ghi chữ. Bỏ "Tạo lại câu này".

## 3. Khung ảnh và icon
- **Ảnh chính** luôn vừa ngang khung (100 %), không thu nhỏ hơn; không có lựa chọn kiểu khung.
- **Nháy đúp** ở màn sửa: kéo để dời tâm, lăn chuột 100–250 %, Esc hoặc nháy đúp để xong. Lưu tâm và độ phóng cho từng ảnh. Ngoài chế độ này ảnh không dời.
- Khi dạy: mở đúng khung đã lưu; kéo, lăn, chụm tới 600 %; nháy đúp phóng gấp đôi, nháy nữa trở về. Không ghi vào bài.
- **Icon đứng yên** khi ảnh phóng hoặc dời; vị trí tính theo khung khi dạy, cỡ giữ nguyên. Màn sửa cao hơn khung dạy: icon bị giữ trong vùng thấy được khi dạy.
- **Ảnh trong thẻ Info:** cùng cách (vừa ngang, nháy đúp, lưu riêng từng icon). Video giữ nguyên.

## 4. Khi dạy
- Không còn hàng chân ("− % +", "Đặt lại", "Đã xem"); không còn bốn nút bật tắt loại icon. Còn dấu ✓ trên icon.
- Menu: ảnh 1…5, Label, Hiện đáp án, Làm lại, Đặt lại thu phóng, A− A A+.
- Thẻ Info và Audio cùng cỡ tối đa; chữ dài cuộn, thanh phát đứng yên, dòng đang đọc tự cuộn tới.
- Thẻ Quiz: hộp "Q1" và câu hỏi cùng hàng đầu; Submit rồi ‹ › khi ảnh có từ hai câu.
- Thẻ Map: như app (quốc gia, "Xem", "Get Info", "Khung ban đầu", toàn màn hình).

## 5. Dữ liệu và máy chủ
- `interactive` lên **`v:2`**: danh sách tối đa 5 ảnh (tệp, khung đã lưu, icon); câu hỏi trỏ tới icon, dạng câu chung cả bài. Ảnh 1 luôn trùng tệp chính của mục (thẻ Thư viện dùng tệp này).
- Icon Audio mới: cách tạo, tệp âm, giọng, chữ đã đọc, dòng có mốc giờ (không lưu mốc từng từ). Content thêm gạch chân và ba cỡ tiêu đề bằng định dạng sẵn có của `rich.ts`.
- Giới hạn: 30 icon Info, Audio, Map mỗi ảnh; 50 câu cả bài; trần `MAX_INTERACTIVE_BYTES` giữ nguyên.
- **Bài cũ (`v:1`)** đọc được ngay, ghi `v:2` khi áp dụng: icon Quiz nhiều câu tách thành các icon cạnh nhau; vị trí đổi từ "theo ảnh" sang "theo khung"; app tự chọn tâm khung để chứa nhiều icon nhất, icon còn nằm ngoài thì kéo vào mép.
- Chưa đủ (chặn áp dụng): thẻ ảnh chưa có tệp, câu hỏi chưa đủ.
- Máy chủ: thêm `image` vào `DRAFT_KINDS`; bản đang sửa nhận ảnh trống; kiểm tệp của mọi ảnh; "Tạo script" nhận tệp âm của icon thuộc mục Hình ảnh.
- Mã dùng chung với Map tour (`checkInfo`, `CardFields`, `PinPopup`): phần mới của Ảnh tách riêng, hành vi Map tour giữ nguyên.

## 6. Trình tự code
Sau mỗi lần app vẫn dùng được trọn vẹn.

| Lần | Phiên bản | Việc | Cỡ |
|---|---|---|---|
| 1 | `0.12.133` | Nền: `v:2`, đổi bài cũ, `imageOps`, máy chủ (bản đang sửa, tệp, script); gỡ ngôi sao. Chưa bật | L |
| 2 | `0.12.134` | Khung khi dạy: nhiều ảnh, vừa ngang, icon đứng yên, menu, thẻ Info (ảnh phóng được), Quiz, Map | L |
| 3 | `0.12.135` | Thẻ Audio khi dạy; màn sửa mới: khung, phần Ảnh, Info, chữ định dạng. Chưa bật | L |
| 4 | `0.12.136` | Màn sửa: Audio, Quiz, Map; **bật cách mới** (màn xem, tạo mới, tự lưu), bỏ màn sửa cũ | L |
| 5 | `0.12.137` | Đối chiếu từng màn với bản phác; sáng, tối, 1024 và 1366, bàn phím; sau đó **mức 3** | V |

## 7. Rủi ro
| Rủi ro | Cách giảm |
|---|---|
| Ảnh 4:3 lúc 100 % chỉ thấy khoảng 65 % chiều cao, ảnh dọc 3:4 khoảng 37 % (16:9: 87 %) | Hệ quả của "luôn vừa ngang"; chỉnh tâm khung được; nên dùng ảnh ngang rộng |
| Icon bài cũ lệch khỏi vật | Tự chọn tâm khung; bản đang dùng giữ nguyên tới khi áp dụng; xem tay bài thật |
| Icon không chỉ đúng vật khi đang phóng | Đúng yêu cầu "đứng yên"; "Đặt lại thu phóng" về khung đã lưu |
| Quay về bản app cũ sau khi ghi `v:2`: bản cũ thấy ảnh không có icon | Sao lưu trước khi lên dữ liệu thật |
| Làm hỏng Map tour do mã chung | Tách phần mới; chạy `m12-map-tour` ở lần 1, 2, 4 |
| Nội dung vượt trần dung lượng (5 ảnh, nhiều script) | Bỏ mốc từng từ; báo rõ khi vượt |

## 8. Kiểm
| Lần | Đơn vị, máy chủ | Trình duyệt liên quan |
|---|---|---|
| 1 | `imageKit`, `imageOps`, `draftKit`, đường `/draft`, script | `m12-anh`, `m12-audio`, `m12-map-tour` |
| 2 | `imageFrame` | `m12-anh` (sửa theo khung mới), `m12-map-tour` |
| 3 | `imageFrame`, `imageOps` | `m12-anh` |
| 4 | `imageOps` | `m12-anh` (viết lại), `m12-thu-vien`, `m12-van-hanh`, `m12-map-tour` |
| 5 | tất cả | mức 3 |

Xem tay: bài cũ thật, ảnh dọc, tạo âm / script / quiz bằng khóa thật, bản đồ trên mạng lớp, Unikey trong ô Content, máy chiếu, cảm ứng.

## 9. Đề nghị sửa đặc tả (khi duyệt kế hoạch)
- §11.7 "Ảnh tương tác": nhiều ảnh một mục (bỏ khỏi "để sau"); bốn loại icon; thay mục thu phóng (100 % là vừa ngang, icon đứng yên); bỏ hàng chân và nút bật tắt loại icon; mỗi icon Quiz một câu 2–4 đáp án; một bản đồ mỗi ảnh; màn sửa mới thay "Lưu".
- §11.8: bảng icon bỏ "ngôi sao lấp lánh" (không dùng biểu tượng cho thao tác AI); ô chữ dài của Info có dấu ×; "ảnh trong khung": Hình ảnh phóng được cả khi dạy; khai báo Hình ảnh chuyển "đã duyệt".

## 10. Cần người dùng quyết
| # | Câu hỏi | Đề xuất |
|---|---|---|
| 1 | Bài cũ: tự đổi vị trí icon như mục 5, hay giữ cách hiện cũ cho tới khi sửa? | **Tự đổi**: một cách hiển thị duy nhất |
| 2 | Bài cũ có nhiều icon Map trên một ảnh | **Giữ đủ**, dùng được khi dạy, xóa được; còn từ một bản đồ thì không thêm |
| 3 | Giới hạn icon (mục 5): icon Quiz không tính vào 30, chỉ theo 50 câu | **Đồng ý**, để bài cũ không vượt trần sau khi tách |
| 4 | Nút "Toàn màn hình" của ảnh / video trong thẻ (bản phác chưa vẽ) | **Giữ như app** |
| 5 | Bước 6 còn 3 ca kiểm đỏ (lỗi ở ca kiểm), chưa gộp `main` | **Sửa ca kiểm và gộp trước lần 1**, để bước 7 bắt đầu từ nền xanh |
