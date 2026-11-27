# Kế hoạch triển khai: Audio tương tác (SPEC §11.7; mốc 12)

Lập 27/11/2026. **Đã code đợt 0–5 ở `0.12.60`** (cách A), còn đợt 6 (test mức 3, xem tay, thử khóa thật). Đặc tả thắng khi mâu thuẫn. Bản phác: `https://claude.ai/artifact/9aShuBaSWL7vYcRx7S2hT6`.

> **Từ SPEC 3.4:** giao diện khung, màn sửa, khóa dịch vụ (bỏ Claude) và theme làm theo `KE-HOACH-SAU-KIEM-TAY-AUDIO.md`.

**Người dùng chốt 7 câu ở mục 5 (27/11/2026):** (1) code mọi đợt rồi test mức 3; (2) thuộc mốc 12; (3) theo ngôn ngữ script; (4) chọn OpenAI (chi phí vừa) hoặc Claude Haiku 5.5; (5) đổi tệp thì bỏ cả ảnh, script, quiz; (6) có; (7) giữ. Mục 4, 5 dưới đây là bản trước khi chốt.

## 1. Hiện trạng mã

| Đã có, dùng lại | Chỗ |
|---|---|
| Mục audio: tải tệp vào R2, quyền, khóa, kiểm duyệt, Thùng rác | `server/src/v1/libItems.ts`, `library.ts`, `libShare.ts` |
| Dữ liệu script, đọc kết quả Whisper | `src/core/types.ts` (`AudioScript`), `src/core/stt.ts` (`parseTranscription`) |
| Tô dòng, tô từ theo thời gian; soạn script | `src/lecture/script.ts`, `ScriptView.tsx`, `src/app/scriptOps.ts`, `PanelScript.tsx` |
| Quiz Card (nhiều câu cùng trang hoặc từng trang), chấm | `src/lecture/card/quizModel.ts`, `QuizView.tsx` |
| Trình phát bài, lệnh menu đăng ký được | `src/player/Player.tsx`, `runtime.ts` (`TASK_COMMANDS`) |

| Còn thiếu |
|---|
| Chỗ lưu phần tương tác của mục; API máy chủ gọi dịch vụ STT và AI |
| Script đặt cố định trong slide (hiện chỉ có khung nổi); tốc độ phát; menu cấp khung (menu hiện gắn với Task) |
| Mở mục Audio trong khung (hiện mở thẻ mới) |
| `.gitignore` chưa có `.dev.vars` (tệp giữ khóa khi chạy trên máy) |

## 2. Thiết kế

**Dữ liệu** (cột mới `library_items.interactive`, JSON; di chuyển `sys/0014`):

```jsonc
{ "v": 1,
  "image": { "hash": "…", "name": "…", "mime": "image/png" },   // tùy chọn
  "script": { "lines": [], "words": [] },                        // đúng dạng §12.4
  "quiz": [ { "id": "q_…", "q": "…", "options": ["", "", "", ""], "answer": 1,
              "draft": false, "line": 3 } ] }
```

- Không lưu bố cục, tốc độ, cỡ chữ (giáo viên chọn khi dạy, mở lại về mặc định).
- Câu hỏi có id cố định để sự kiện học tập và báo cáo trỏ đúng câu.

**Máy chủ**

| Đường | Việc |
|---|---|
| `GET /lib/items/:iid/interactive` | Đọc, kèm địa chỉ tệp âm và ảnh; theo quyền đọc mục |
| `PUT /lib/items/:iid/interactive` | Lưu; kiểm dạng dữ liệu; quyền như sửa tệp của mục (đang chia sẻ thì khóa lại mới sửa, Hệ thống chỉ Học vụ / Admin, đang chờ duyệt thì không); đổi `content_mark` |
| `POST /lib/items/:iid/script` | `mode: auto \| paste`; đọc tệp từ R2, gọi dịch vụ, trả script, **không tự lưu** |
| `POST /lib/items/:iid/quiz-suggest` | Số câu, độ khó; đọc script gửi lên; trả câu nháp đã lọc, **không tự lưu** |

- Khóa: biến bí mật `OPENAI_API_KEY` (trên máy: `server/.dev.vars`; chạy thật: `wrangler secret`). **Người dùng tự nhập khóa**; không ghi vào repo, không trả về trình duyệt. Địa chỉ dịch vụ và tên mô hình là biến cấu hình, kiểm thử trỏ sang dịch vụ giả.
- Nhân bản, "Nhân bản vào Hệ thống", bản mới phải chép theo `interactive`. Ảnh giữ qua `registerAsset` để người đọc mục đọc được.
- Canh chữ dán: hàm thuần khớp chuỗi từ của chữ dán với từ có thời gian; dòng không khớp thì nội suy; giữ nguyên chữ dán.

**Khung dạy**
- Hàm thuần `audioCourse(mục, tương tác, theme)` dựng course tạm; kiểm hợp lệ theo schema.
- Địa chỉ `#/au/<id>`; "Dạy", xem trước, mở từ buổi và Giáo trình của Audio đều vào đây. Mục Audio không có phần tương tác cũng mở khung (chỉ thanh phát).
- Theme: một hàm `schoolTheme()` trả theme mặc định; khi làm §7.6 chỉ đổi hàm này.

## 3. Rủi ro lớn: phải thử trước

Đặc tả yêu cầu chạy bằng trình phát bài, nhưng giáo viên đổi script / quiz / bố cục **giữa lúc đang phát**. Dựng lại course có thể làm âm dừng và mất câu đã chọn.

| Cách | Ý tưởng | Đánh giá |
|---|---|---|
| A (đề xuất thử trước) | Course chứa sẵn mọi thành phần; menu chỉ đổi ẩn / hiện, vị trí qua trạng thái chạy | Đúng đặc tả nhất; cần thêm vào nền đối tượng Script và biến bố cục |
| B | Dựng lại course khi đổi, giữ bộ phát âm và trạng thái quiz ở ngoài | Ít sửa nền, dễ lỗi vặt |
| C | Khung riêng ghép thành phần bài giảng, không qua trình phát | Trái §11.7; chỉ xét khi A, B không đạt, và phải sửa đặc tả |

Đối tượng Script mới đổi cấu trúc course: cập nhật `course.schema.json`, `formatVersion` 10 → 11, hàm chuyển, ghi nhật ký.

## 4. Các đợt (mỗi đợt một lệnh "code", tăng phiên bản)

| Đợt | Làm | Xong khi | Kiểm | Cỡ |
|---|---|---|---|---|
| **0. Thử khung** | Dựng course tạm tối thiểu; thử cách A: bật script, đổi bố cục khi đang phát | Âm không dừng, câu đã chọn còn; chốt cách A / B | Đơn vị | Nhỏ |
| **1. Dữ liệu, máy chủ** | Di chuyển, kiểu, đọc / lưu, quyền, nhân bản | Đúng quyền theo từng vai và trạng thái mục | Máy chủ | Vừa |
| **2. Khung dạy** | `audioCourse`, thanh phát, ảnh, script cố định, tốc độ, cỡ chữ, menu, đường mở | Dạy được ngay từ một Audio bất kỳ; tô chữ khớp ở 0,8 / 1 / 1,2 | Đơn vị, trình duyệt | Lớn |
| **3. Tạo / sửa, Script** | Biểu mẫu ở trang Chi tiết và sau khi tải lên; ảnh; script tự sinh, dán chữ, sửa dòng, xóa; `.gitignore` | Không gọi dịch vụ trước khi bấm; khóa không xuống trình duyệt; lỗi không mất dữ liệu | Cả ba loại | Lớn |
| **4. Quiz, bố cục** | Soạn quiz tay; quiz trong khung; Lần lượt / Chung màn; Tất cả / Từng câu; màn hẹp | Câu nháp không hiện; xem trước không lộ đáp án; có sự kiện chấm | Cả ba loại | Lớn |
| **5. Quiz AI** | Gợi ý, nháp, câu căn cứ, tạo lại, lọc câu sai dạng | Hủy được; tạo thêm không ghi đè | Cả ba loại (dịch vụ giả) | Vừa |
| **6. Nghiệm thu** | Đủ tiêu chí ở `KE-HOACH-DUNG.md` mốc 13; xem tay sáng / tối, 1280 / 1440; thử khóa thật một bài | Báo đạt N/N (mức 3) | Mức 3 | Vừa |

- Thứ tự bắt buộc: 0 → 1 → 2 → 3 → 4 → 5 → 6. Sau đợt 2 đã dùng được để dạy; sau đợt 3 có script.
- Kiểm tự động không gọi dịch vụ thật; chất lượng script và câu hỏi người dùng đánh giá bằng tay.

## 5. Cần người dùng quyết trước khi code

| # | Câu hỏi | Đề xuất |
|---|---|---|
| 1 | Mốc 12 chưa duyệt (chờ test mức 3, kiểm tay). Làm Audio ngay hay đóng mốc 12 trước? | Chạy test mức 3 mốc 12 trước, rồi bắt đầu đợt 0 (`0.13.1`) |
| 2 | Làm Audio trước thanh công cụ trình chiếu (các việc khác của mốc 13)? | Có; khung Audio không phụ thuộc thanh công cụ |
| 3 | Ngôn ngữ câu hỏi AI | Theo ngôn ngữ script |
| 4 | Mô hình AI | Chọn ở đợt 5 sau khi tra giá; đặt bằng biến cấu hình |
| 5 | Đổi tệp âm thì script, quiz cũ? | Hỏi: bỏ script (thời gian không còn đúng), giữ quiz |
| 6 | Menu khung có "Hiện đáp án", "Làm lại"? | Có, dùng lại hai lệnh sẵn của Menu Task |
| 7 | Hộp xác nhận "âm thanh được gửi ra dịch vụ ngoài" (§12.4 có ở trình soạn) | Giữ, hỏi lần đầu mỗi tài khoản trên máy đó |

**Cần chuẩn bị:** khóa OpenAI (trước đợt 3); 2–3 tệp nghe thật, gồm một tệp dài và một tệp có nhạc nền.

**Ngoài phạm vi:** theme chung §7.6; Live trên máy học sinh (mốc 14); khung cho Video, Ảnh, PDF; bài tạo từ Text.
