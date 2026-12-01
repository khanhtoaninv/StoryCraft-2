# Kế hoạch bước 6: chuyển Video sang chuẩn UX (§11.8)

> **Đã duyệt cả 8 đề xuất ở mục 6** (01/12/2026, app `0.12.128`). Chặng A đã vẽ: `docs/ban-phac/chuan-ux/video.html`, **chờ duyệt**; chưa code. Căn cứ: `SPEC.md` §11.8 (bản 3.19); `KE-HOACH-CHUAN-UX.md`; `BAN-GIAO-CHUAN-UX.md`.
> Đã đọc: `SPEC.md` §11.7 (cơ chế chung; Audio: tạo và sửa, khi dạy, theo §11.8; Video: tạo và sửa, mốc, khi dạy), §11.8 (mọi mục), §12.4; bản phác `khung-chung.html` (`TYPES`, `content`, `work`, `panelEdit`); `KE-HOACH-BUOC-4.md` (phạm vi).
> Mã đã xem: `VideoEditor.tsx`, `videoKit.ts`, `draftKit.ts`, `libDraft.ts`, một phần `VideoQuizEditor.tsx`, `VideoCueBoard.tsx`, `VideoScriptPanel.tsx`, `videoFrame.ts`, `AudioEdit.tsx`. Chưa đọc kỹ: `videoSync.ts`, `VideoCaptions.tsx`, `StageVideo.tsx`, `PinPopup.tsx`, `ResourceView.tsx`: cỡ việc dưới đây là ước lượng.
> Mở bước này sau khi người dùng xem tay bước 5 và trả lời "ok rồi" (hiểu là duyệt mẫu). Chưa nghe kết quả 2–3 giáo viên thử.

## 1. Phạm vi
- Video đạt mọi điều của "Một loại coi là đã chuyển khi" (§11.8): thanh đầu, màn xem, tạo mới, tự lưu và áp dụng, mục chưa đủ, màn sửa, quick menu, khối dùng chung.
- Giữ nguyên cách dạy riêng của Video (§11.7 "Video: khi dạy"): hai kiểu quiz, popup, phóng to, cỡ khung.
- Không đổi schema D1, `formatVersion`. Không làm: YouTube, rẽ nhánh, cảm ứng đầy đủ.

## 2. Khác nhau hiện nay
| Việc | Hiện nay | Đích |
|---|---|---|
| Lưu | Nút "Lưu", ghi thẳng bản đang dùng | Tự lưu vào bản đang sửa, "Thoát" áp dụng |
| Xem | Trang Chi tiết | Màn xem chung, "Toàn màn hình", "Dùng cho buổi" |
| Màn sửa | Hai khối biểu mẫu (video và quiz; script và CC) | Khung như "Xem thử" ở giữa, panel **Video · Mốc · Quiz** |
| Xem thử, Toàn màn hình, Dạy | Kiểu cũ (bước 4 mới làm Audio) | Màn trình chiếu chung có thanh đầu |
| Câu hỏi trong khung | "Tất cả" mặc định | "Từng câu" đứng trước và mặc định; icon bố cục một trang, hai trang |
| Đáp án | Cố định 4 | 2–4 |
| Sửa | Ô nhập | Gõ tại chỗ trên khung hoặc ở panel; quick menu |
| Mã lưu, rời màn | Phần dùng được cho bản đang sửa nằm trong `AudioEdit.tsx`; máy chủ chỉ nhận Audio | Tách thành phần chung; máy chủ nhận Video |

## 3. Trình tự
**Chặng A: bản phác** (không code app). Vẽ màn sửa Video thành `docs/ban-phac/chuan-ux/video.html`, theo `khung-chung.html`, đủ: ba thẻ panel, mốc trên thanh thời gian, icon số và popup khi soạn, phụ đề CC, hai kiểu quiz, 1024 và 1366. Bạn duyệt rồi mới code.

**Chặng B: code, năm lần.** Sau mỗi lần app vẫn dùng được trọn vẹn.

| Lần | Phiên bản | Việc | Cỡ |
|---|---|---|---|
| 1 | `0.12.129` | Nền: tách tự lưu, xung đột, hai thẻ, rời màn khỏi Audio thành phần chung; máy chủ nhận bản đang sửa của Video (nhận câu chưa đủ); `videoOps.ts` (hàm thuần cho mọi lệnh sửa). Chưa bật cho Video; Audio chạy như cũ | V |
| 2 | `0.12.130` | "Xem thử", "Toàn màn hình", "Dạy" của Video theo màn trình chiếu chung; "Từng câu" mặc định, icon bố cục; quiz 2–4 đáp án khi dạy | V |
| 3 | `0.12.131` | **Bật cách mới:** màn xem, tạo mới, tự lưu; màn sửa mới: khung (chỉ xem) và panel đủ mọi lệnh; chọn hai chiều; bỏ nút "Lưu" | L |
| 4 | `0.12.132` | Sửa tại chỗ trên khung: dòng chữ, câu, đáp án; ảnh bìa; quick menu; Esc từng lớp, phím | V |
| 5 | `0.12.133` | Mốc: chọn, kéo, thêm, xóa trên thanh thời gian; kéo icon số; phụ đề CC; gỡ mã màn sửa cũ; sáng, tối, 1024 và 1366 | L |

**Dùng lại từ Audio:** `EditShell`, `QuickBar`, `lecture/frame/edit/` (dòng chữ, câu hỏi), `ClearButton`, `GrowField`, `audioLines.ts`.

## 4. Rủi ro
| Rủi ro | Cách giảm |
|---|---|
| Tách phần lưu làm hỏng Audio | Lần 1 không đổi hành vi; chạy `m12-audio` và test đơn vị của bản đang sửa |
| Sau lần 3, mốc và CC mới sửa được ở panel cho tới lần 5 | Panel đủ lệnh ngay lần 3; không phát cho giáo viên giữa chừng |
| Video đã lưu kiểu cũ | Bản đang dùng giữ nguyên dạng; mở màn sửa là đọc được, không chuyển dữ liệu |
| Quay về bản app cũ sau khi có câu 2–3 đáp án: bản cũ đọc phần tương tác thành trống | Sao lưu trước khi lên dữ liệu thật (`sys/0020`, `0021` cũng vậy) |
| Khung đổi theo thẻ làm video tải lại, mất vị trí | Giữ một phần tử video suốt màn sửa; kiểm vị trí phát khi đổi thẻ |
| Tệp video lớn: đổi tệp, tải dở rồi rời màn | Theo khối tệp §11.8; kiểm hủy và lỗi |

## 5. Kiểm
| Lần | Đơn vị, máy chủ | Trình duyệt liên quan |
|---|---|---|
| 1 | `draftKit`, `videoKit`, `videoOps`, `/draft` của Video | `m12-audio` |
| 2 | `videoFrame` | `m12-video`, `m12-video-khung`, `m12-audio` |
| 3 | `videoOps` | `m12-video` (viết lại), `m12-thu-vien`, `m12-mot-loi-day`, `m12-audio` |
| 4 | `videoOps` | `m12-video`, `m12-audio` |
| 5 | không | `m12-video`, `m12-video-khung`, `m12-ui-khong-tran`; sau đó **mức 3** |

Xem tay: Unikey, video thật dung lượng lớn, tạo script bằng khóa thật, máy chiếu.

## 6. Quyết định (đã duyệt theo cột "Đề xuất")
| # | Câu hỏi | Đề xuất | Lý do |
|---|---|---|---|
| 1 | Phụ đề CC đặt đâu? | Trong thẻ **Video**, công tắc "Câu · Phụ đề CC" trên danh sách; chọn CC thì video hiện phụ đề | §11.8: thứ thuộc một phần không thành thẻ riêng |
| 2 | Chọn, kéo mốc ở đâu? | Ngay trên thanh phát ở hàng chân khung (số mốc, kéo được), nút "Đặt mốc" ở thẻ Mốc. **Lệch** quy tắc "hàng chân chỉ để điều khiển", ghi thành quy tắc riêng của Video | Cùng chỗ với số mốc khi dạy, không thêm dải thứ hai |
| 3 | Chọn "Kiểu quiz" ở đâu; "Quiz riêng" thì thẻ Mốc thế nào? | Chọn ở đầu thẻ **Quiz**. "Quiz riêng": thẻ Mốc vẫn có, ghi "Quiz riêng không dùng mốc" (mốc vẫn giữ) | Thẻ đứng yên, dễ nhớ |
| 4 | Soạn Quiz trên video thì khung hiện gì? | Chọn câu: video đứng ở mốc, popup mở để sửa tại chỗ. Chọn mốc: video ở mốc, hiện icon số kéo được (mốc 1 câu thì mở popup) | Đúng màn "Xem thử" |
| 5 | Câu chưa chọn mốc có chặn "Áp dụng"? | Không chặn; giữ cảnh báo "Không hiện khi dạy" đầu danh sách | §11.7 đã cho giữ câu đứng riêng |
| 6 | Ảnh bìa | Chỉ tải lên hoặc "Khung hình đầu" trong thẻ Video; không chỉnh tâm, độ phóng | §11.7 chưa có chỉnh khung ảnh bìa |
| 7 | Nút xóa mốc nhỏ (✕ trên thanh thời gian, cạnh "◆ Mốc N") | Thay bằng quick menu của mốc: **Câu trước · Câu sau · Thêm câu · Xóa (thùng rác)**; vẫn xóa được ở panel; vẫn hỏi | Một cách xóa chung mọi loại |
| 8 | Chia 1 chặng bản phác + 5 lần code? | Đồng ý; mỗi lần bạn ra lệnh "code", hoặc "code cả 5 lần" | Lần 3 là chỗ nên dừng xem tay |

Quyết định 2, 7 đổi so với §11.7, §11.8: đã ghi vào "Đề nghị sửa đặc tả" (`LICH-SU.md`).
