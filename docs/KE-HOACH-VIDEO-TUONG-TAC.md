# Kế hoạch triển khai: Video tương tác (SPEC 3.6 §11.7, §12.4; mốc 12)

Lập 27/11/2026 từ bản `0.12.67`. **Đã duyệt 28/11/2026** (cả hai đề xuất mục 6). Đợt 0–5 đã code (`0.12.68`–`0.12.72`); đợt 2–3 chung `0.12.70`; đợt 0 đạt bốn rủi ro; **đợt 6 (nghiệm thu) chưa làm**. Đặc tả thắng khi mâu thuẫn. Bản phác: `https://claude.ai/artifact/LtMBk2Z6koqcfUwFcV4Yab` (riêng tư).

## 1. Hiện trạng mã

| Đã có, dùng lại | Chỗ |
|---|---|
| Mục video: tải tệp (tối đa 50 MB), đọc từng khúc để tua, quyền, khóa, kiểm duyệt | `server/src/v1/libItems.ts` |
| Cột `library_items.interactive` (không cần di chuyển dữ liệu mới), nhân bản chép theo | `sys/0014`, `libShare.ts` |
| Script: chép lời, canh chữ dán, gợi ý câu (đã nhận dạng câu) | `src/core/audioKit.ts`, `stt.ts`, `server/src/v1/audio.ts` |
| Tô dòng / từ, ngắt / gộp dòng, chữ che | `src/lecture/script.ts`, `ScriptLines.tsx` |
| Khung tương tác: menu, chuyển trang, che chữ, cỡ chữ, đáp án | `src/lecture/frame/`, `Player.tsx`, `Teach.tsx` |
| Quiz Card (nhiều câu, từng câu, Submit, sự kiện) | `src/lecture/card/` |

| Còn thiếu |
|---|
| Đối tượng phát video **tại chỗ** trong khung (đối tượng `video` hiện là nút mở khung nổi); thanh phát chạy trên video |
| Khung có popup, mốc dừng, phóng to; `FrameKind` đang theo nhu cầu Audio |
| Tách tiếng từ video; đường máy chủ nhận phần tiếng cho mọi vai tạo được Video |
| CC, token `caption.*`; màn sửa Video; máy chủ chỉ cho Audio có phần tương tác |

## 2. Thiết kế

### 2.1 Dữ liệu (cột `interactive`, JSON)

```jsonc
{ "v": 1,
  "cover": { "hash": "…", "name": "…", "mime": "image/jpeg", "size": 0 }, // chỉ khi tải ảnh lên
  "script": { "lines": [ { "t0": 0, "t1": 4, "html": "…", "cc": [5] } ], "words": [] },
  "quizMode": "cue",            // "cue" = Quiz trên video | "separate" = Quiz riêng
  "qtype": "one",               // một dạng cho cả quiz: "one" | "many"
  "cues": [ { "id": "c_…", "t": 18.0 } ],
  "quiz": [ { "id": "q_…", "q": "…", "options": ["","","",""], "answer": 0, "line": 3,
              "cue": "c_…", "pos": { "x": 50, "y": 50 } } ] }
```

- `cc`: số thứ tự từ **trong dòng** bắt đầu một cụm phụ đề mới. Gắn theo dòng nên ngắt / gộp / sửa một câu không đụng câu khác, gộp câu thì giữ chỗ ngắt cũ (đúng §12.4). Dòng chưa có `cc` thì chia tự động (≤ 5 chữ).
- Số mốc không lưu, tính theo thời gian. `pos` là phần trăm khung video.
- **Audio:** thêm `qtype`. Dữ liệu cũ không có: một câu nhiều đáp án thì `many`, còn lại `one`; `answer` đổi theo khi đọc.
- Hàm thuần mới `src/core/videoKit.ts`: kiểm / đọc dữ liệu, chia CC, đánh số mốc, gắn câu gợi ý vào mốc cuối câu căn cứ, ghép script nhiều đoạn.

### 2.2 Máy chủ

| Đường | Việc |
|---|---|
| Đọc phần tương tác (đang là của Audio) | Nhận cả Video; trả thêm địa chỉ ảnh bìa |
| `libItemPatch` | Cho Video gửi `interactive`; đổi tệp thì bỏ phần tương tác và ảnh bìa |
| **Mới:** `POST /lib/items/:iid/transcribe` | Nhận **một đoạn tiếng** (≤ 25 MB), quyền như sửa mục, trả script, không lưu |
| Gợi ý câu hỏi | Nhận cả Video |

Không dùng đường chép lời của trình soạn vì nó đòi quyền soạn bài, Vận hành không có.

### 2.3 Tách tiếng (trong trình duyệt, chỉ khi bấm tạo script)

1. Lấy tệp video (tệp vừa chọn, hoặc tải tệp đã lưu).
2. Trình duyệt giải mã tiếng ở 16 kHz, trộn một kênh, chặn biên độ, ghi WAV.
3. Cắt đoạn **tối đa 10 phút** (khoảng 19 MB, dưới giới hạn 25 MB), cắt ở chỗ im nhất gần cuối đoạn để không đứt từ.
4. Gửi lần lượt từng đoạn, cộng thời gian lệch, ghép script. Hủy được; một đoạn lỗi thì báo, giữ script đang có.
5. "Dán chữ": canh bằng `alignPasted` ở trình duyệt trên kết quả đã ghép.

Tệp tiếng chỉ nằm trong bộ nhớ, không lưu. Không đọc được tiếng (video câm, định dạng lạ) thì báo "Không đọc được tiếng của video này. Hãy dán hoặc gõ script."

**Đã thử (27/11/2026):** Chrome 158 và Edge 158 giải mã được MP4 và WebM dài khoảng 4 giây do trình duyệt tự ghi. **Chưa thử:** Firefox, Safari, MOV, tệp thật, tệp dài.

### 2.4 Khung dạy

- Course tạm `videoCourse(...)`; đường `#/vd/<mục>`; "Dạy", xem trước, mở từ buổi và Giáo trình vào đây.
- Course thêm đối tượng **phát video tại chỗ** (video, CC, icon mốc, nút phóng to): cập nhật schema, `formatVersion` 11 → 12, hàm chuyển.
- Bộ điều khiển phát (`TrackAudio`) có thêm bản chạy trên thẻ video, để thanh phát, tốc độ và tô script dùng nguyên.
- Mỗi mốc là một Quiz Card ẩn; popup chỉ hiện card đó, nên đáp án và sự kiện chấm giữ nguyên khi đóng mở.
- `FrameKind` thêm phần tùy chọn: theo dõi thời gian phát (tới mốc), lớp popup, phím Esc, phóng to. Khung Audio không đổi hành vi.
- Video **không được gỡ khỏi trang** khi sang trang Quiz hay phóng to (chỉ ẩn / đổi chỗ) để giữ vị trí.

### 2.5 Màn sửa

Tách phần Script và Quiz của `AudioEditor.tsx` (680 dòng) thành thành phần dùng chung; thêm `VideoEditor`: tệp, ảnh bìa, hai thẻ Script / CC, kiểu quiz, Set Cue, thẻ mốc, kéo icon. Một nút "Lưu".

## 3. Rủi ro phải thử trước (đợt 0)

| Rủi ro | Cần chứng minh | Không đạt thì |
|---|---|---|
| Video bị dựng lại khi đổi bố cục | Vẫn phát, không mất vị trí | Đặt video ở lớp riêng của khung, ngoài danh sách đối tượng |
| Quiz Card trong popup | Mở đúng câu theo icon, giữ đáp án | Thêm vào nền lệnh chuyển câu cho Quiz Card |
| Dừng đúng mốc ở 1,2× | Lệch dưới 0,2 giây, không bỏ qua mốc | Kiểm theo từng khung hình thay vì sự kiện thời gian |
| Esc khi toàn màn hình | Hiện Esc rời toàn màn hình là thoát Dạy | Giữ nguyên; dùng ✕, bấm nền, nút thu |

## 4. Các đợt (mỗi đợt một lệnh "code", tăng phiên bản)

| Đợt | Làm | Xong khi | Kiểm | Cỡ |
|---|---|---|---|---|
| **0. Thử khung** | Course tối thiểu, phát video tại chỗ, popup một mốc | Chốt cách xử lý 4 rủi ro | Đơn vị, trình duyệt | Nhỏ |
| **1. Dữ liệu, máy chủ** | `videoKit`, quyền, đường mới; **một dạng câu cho Audio** (màn sửa, đọc dữ liệu cũ) | Đúng quyền từng vai; Audio cũ lẫn dạng không mất đáp án | Đơn vị, máy chủ, trình duyệt Audio | Vừa |
| **2. Khung dạy, Quiz riêng** | Thanh phát, script, CC, Lần lượt / Chung màn, phóng to, token `caption.*`, đường mở | Dạy được từ một Video bất kỳ; tô chữ khớp ở 0,8 / 1 / 1,2 | Đơn vị, trình duyệt | Lớn |
| **3. Quiz trên video** | Mốc trên thanh phát, tự dừng, popup, icon, Tiếp tục | Đúng §11.7 cho mốc 1 câu và nhiều câu | Đơn vị, trình duyệt | Vừa |
| **4. Màn sửa, Script** | Tệp, ảnh bìa, tách tiếng, Script / CC, xóa | Không gọi dịch vụ trước khi bấm; lỗi không mất dữ liệu | Cả ba loại (dịch vụ giả) | Lớn |
| **5. Màn sửa, Quiz** | Set Cue, kéo / xóa mốc, thẻ mốc, kéo icon, Gen Quiz | Đánh số lại đúng; câu mất mốc không hiện; nháp không hiện | Cả ba loại | Lớn |
| **6. Nghiệm thu** | Test mức 3; xem tay; khóa thật; video thật | Tiêu chí ở `KE-HOACH-DUNG.md` mốc 12 | Mức 3, tay | Vừa |

- Ca trình duyệt mới: `e2e/m12-video.spec.ts`; video thử do ca kiểm tự tạo, không commit tệp lớn.
- Trước đợt 4, Video chỉ có phần tương tác trong dữ liệu kiểm thử; người dùng xem tay đầy đủ từ đợt 5.

## 5. Tự quyết khi lập kế hoạch (chờ duyệt)
1. Tách tiếng và canh chữ dán làm ở trình duyệt (máy chủ không xử lý được video); không đặt giới hạn thời lượng.
2. CC lưu theo dòng script (`cc`), không đổi dạng script của bài app.
3. Ảnh bìa khung đầu không lưu tệp: trình phát tự hiện khung đầu; ảnh tải lên mới lưu.
4. Video chưa có phần tương tác vẫn mở trong khung (chỉ video và thanh phát), như Audio.

## 6. Cần người dùng chốt
1. **Cách code:** đề xuất code đợt 0 rồi báo kết quả thử; đạt thì code đợt 1–5 liền, sau đó test mức 3. Cách khác: duyệt từng đợt.
2. **Ảnh bìa hiện ở đâu:** đề xuất ở khung dạy / xem trước trước khi phát, và trên thẻ Thư viện khi là ảnh tải lên.
