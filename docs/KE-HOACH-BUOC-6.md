# Kế hoạch bước 6: chuyển Video sang chuẩn UX (§11.8)

> **Bản sửa sau góp ý** (01/12/2026, app `0.12.128`): màn sửa giữ **hai cột như app**, khung dạy xếp lại. Bản phác lần 2 `docs/ban-phac/chuan-ux/video.html` **chờ duyệt**; chưa code. Căn cứ: `SPEC.md` §11.8 (bản 3.19); `KE-HOACH-CHUAN-UX.md`; `BAN-GIAO-CHUAN-UX.md`.
> Đã đọc: `SPEC.md` §11.7 (cơ chế chung; Audio: tạo và sửa, khi dạy, theo §11.8; Video: tạo và sửa, mốc, khi dạy), §11.8 (mọi mục), §12.4; bản phác `khung-chung.html` (`TYPES`, `content`, `work`, `panelEdit`); `KE-HOACH-BUOC-4.md` (phạm vi).
> Mã đã xem: `VideoEditor.tsx`, `videoKit.ts`, `draftKit.ts`, `libDraft.ts`, một phần `VideoQuizEditor.tsx`, `VideoCueBoard.tsx`, `VideoScriptPanel.tsx`, `videoFrame.ts`, `AudioEdit.tsx`. Chưa đọc kỹ: `videoSync.ts`, `VideoCaptions.tsx`, `StageVideo.tsx`, `PinPopup.tsx`, `ResourceView.tsx`: cỡ việc dưới đây là ước lượng.
> Mở bước này sau khi người dùng xem tay bước 5 và trả lời "ok rồi" (hiểu là duyệt mẫu). Chưa nghe kết quả 2–3 giáo viên thử.

## 1. Phạm vi
- Video đạt các điều chung của §11.8: thanh đầu, màn xem, tạo mới, tự lưu và áp dụng, mục chưa đủ, hoàn tác, quiz 2–4 đáp án.
- **Quy tắc riêng (người dùng chốt):** màn sửa giữ bố cục và cách thao tác của app (hai cột); không dùng khung "Xem thử" làm vùng sửa, không sửa trên khung, không quick menu, không panel thẻ.
- Cách dạy riêng của Video (§11.7) giữ nguyên, trừ cách xếp khung ở mục 3.
- Không đổi schema D1, `formatVersion`. Không làm: YouTube, rẽ nhánh, cảm ứng đầy đủ.

## 2. Màn sửa
| Chỗ | Nội dung | So với app hiện nay |
|---|---|---|
| Thanh đầu | "← Thoát", đường dẫn, ô tên, trạng thái lưu, Hoàn tác, Làm lại, "Xem thử" | Thay khối "Thông tin", chân màn có nút "Lưu" |
| Cột trái | Tên tệp video với nút × (gỡ video) và "Đổi tệp"; video, thanh mốc, "Set Cue"; Quiz trên video · Quiz riêng; Số câu · Độ khó · Dạng · Gen Quiz; thẻ mốc chứa câu hỏi | Như app; tệp video chuyển từ khối trên cùng xuống |
| Cột phải, phần 1 | **Ảnh bìa:** một dòng [Frame đầu] [Tải ảnh bìa]; có ảnh thì tên ảnh ở bên phải nút "Tải ảnh bìa", nút × cuối tên để gỡ (hỏi) | Chuyển từ khối trên cùng sang |
| Cột phải, phần 2 | **Caption · CC**, dòng gom theo mốc, "◆ Mốc N" kéo được, ×, "+ Mốc" | Như app; đổi tên thẻ "Script", "Phụ đề CC", nút "Tạo Caption", "Dán Caption"; mọi chữ "script" trên màn Video ghi là "Caption"; nút xóa, gỡ là chữ / icon đỏ, không vòng tròn |

**Gỡ video (×):** hỏi trước; ảnh bìa, script, phụ đề CC, mốc, quiz mất theo; hoàn tác được. Còn lại tên bài và nút "Tải video lên"; các phần khác mờ, "Xem thử" mờ; chưa có video thì chưa áp dụng được (bản đang dùng giữ nguyên). Máy chủ phải nhận bản đang sửa không có tệp (làm ở lần 1).

**Mốc tự dời khi Caption đổi** (người dùng chốt, để quiz không hiện khi câu chưa xong). Áp khi tạo Caption, "Tạo lại từ video", "Dán Caption", sửa dấu câu:
- Mốc nằm giữa câu thì dời về cuối câu đang chứa nó; nằm ở khoảng lặng thì về cuối câu vừa xong; trước câu đầu thì về cuối câu đầu.
- Hai mốc về cùng một chỗ (cách dưới 1 giây): giữ mốc trước, câu hỏi của mốc sau chuyển sang (icon về vị trí mặc định).
- Chung một bước hoàn tác với thay đổi Caption; có mốc dời hoặc gộp thì báo số mốc.
- Gõ tay: dời khi rời ô dòng, không dời theo từng phím.

## 3. Khung khi Xem thử, Toàn màn hình, Dạy
| Đang hiện | Cách xếp |
|---|---|
| Chỉ video | Khung trắng dài (1840 × 818); video cao hết khung (lề 24), giữ tỉ lệ |
| Video và script | Khung trắng dài; cột giữa: video 860 × 484 ở trên, script dưới |
| Chung màn | Hai khung 908: trái video và script chung một khung, phải quiz |
| Lần lượt, trang quiz | Khung trắng dài, quiz ở cột giữa |

**Nốt mốc** hình quả trám (thay hình tròn), số ở giữa: thanh thời gian màn sửa (code lần 3) và thanh phát khi dạy (lần 2). Icon số câu trên video giữ tròn.

**Nút tốc độ** (người dùng chốt): ghi số **0,8 · 1 · 1,2** như bản phác, thay icon rùa, người đi bộ, thỏ; tên "Chậm", "Vừa", "Nhanh" vẫn hiện khi trỏ. Chuẩn hóa luôn **Audio** (code lần 2; thanh phát dùng chung `AudioTrack.tsx`).

## 4. Trình tự code
Sau mỗi lần app vẫn dùng được trọn vẹn.

| Lần | Phiên bản | Việc | Cỡ |
|---|---|---|---|
| 1 | `0.12.129` | Nền: tách tự lưu, xung đột, hai thẻ, rời màn khỏi Audio thành phần chung; máy chủ nhận bản đang sửa của Video; `videoOps.ts`; hàm dời mốc theo Caption. Chưa bật cho Video | V |
| 2 | `0.12.130` | Khung như mục 3; "Xem thử", "Toàn màn hình", "Dạy" theo màn trình chiếu chung; "Từng câu" mặc định; quiz 2–4 khi dạy; nốt mốc quả trám; nút tốc độ ghi số (cả Audio) | V |
| 3 | `0.12.131` | **Bật cách mới:** màn xem, tạo mới, tự lưu; màn sửa như mục 2, mốc tự dời theo Caption; bỏ "Lưu"; sáng, tối, 1024 và 1366; sau đó **mức 3** | L |

## 5. Rủi ro
| Rủi ro | Cách giảm |
|---|---|
| Tách phần lưu làm hỏng Audio | Lần 1 không đổi hành vi; chạy `m12-audio` và test đơn vị của bản đang sửa |
| Video đã lưu kiểu cũ | Bản đang dùng giữ nguyên dạng; không chuyển dữ liệu |
| Quay về bản app cũ sau khi có câu 2–3 đáp án: bản cũ đọc phần tương tác thành trống | Sao lưu trước khi lên dữ liệu thật |
| Tệp video lớn: đổi tệp, tải dở rồi rời màn | Theo khối tệp §11.8; kiểm hủy và lỗi |
| Video dọc hoặc tỉ lệ lạ trong khung mới | Giữ tỉ lệ, vừa trong khung; kiểm ở `videoFrame.test.ts` |

## 6. Kiểm
| Lần | Đơn vị, máy chủ | Trình duyệt liên quan |
|---|---|---|
| 1 | `draftKit`, `videoKit`, `videoOps`, `/draft` của Video | `m12-audio` |
| 2 | `videoFrame` | `m12-video`, `m12-video-khung`, `m12-audio` |
| 3 | `videoOps` | `m12-video` (sửa theo màn mới), `m12-thu-vien`, `m12-mot-loi-day`; sau đó mức 3 |

Xem tay: Unikey, video thật dung lượng lớn, tạo script bằng khóa thật, máy chiếu.

## 7. Quyết định
- Góp ý 01/12/2026 thay các đề xuất cũ về CC, mốc trên thanh phát, kiểu quiz, popup khi soạn, nút xóa mốc và chia năm lần code.
- Còn hiệu lực: câu chưa chọn mốc không chặn "Áp dụng"; ảnh bìa không chỉnh tâm, độ phóng.
- Chưa áp dụng (người dùng chọn chỉ theo đoạn dán lại): nút "Xoá Caption", bỏ ô đang chọn ở khối Script của Audio, gộp thẻ Mốc vào Quiz.
