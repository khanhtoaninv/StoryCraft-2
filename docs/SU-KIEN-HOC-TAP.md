# Chuẩn sự kiện học tập · bản 1

**Trạng thái:** bản 1, **đã duyệt** (18/11/2026, mốc 8 phần A).
**Căn cứ:** `SPEC.md` §17, §20; `KE-HOACH-DUNG.md` mốc 8 mục "Làm" 3–4; `DE-XUAT-KE-HOACH-MOC-8.md` bản 2 (đã duyệt).
**Dùng ở:**
- Player phát sự kiện (mốc 8 đợt 1–2).
- Phòng buổi dạy nhận sự kiện (đợt 4–5).
- Báo cáo (mốc 15), ghi lớp (mốc 19), phân tích (mốc 20); số mốc theo `KE-HOACH-DUNG.md` bản 3.0.

---

## 1. Nguyên tắc
1. **Kiểu xAPI rút gọn:** mỗi sự kiện trả lời "ai, làm gì, với cái gì, kết quả ra sao, lúc nào, trong buổi nào".
2. **Chỉ ghi thêm.**
   - Không sửa, không xóa một sự kiện đã ghi.
   - Xóa chỉ xảy ra khi hết hạn lưu (mục 6), và xóa theo cả buổi, không xóa lẻ.
   - Ghi sai thì ghi thêm sự kiện mới. Ví dụ: giáo viên "làm lại" cho cả lớp thì phát `retry`, không xóa câu trả lời cũ.
3. **Một khuôn cho mọi nơi.** Player trên máy giáo viên, máy học sinh, và bản cục bộ trước mốc 11 đều phát cùng khuôn. Chỉ phần ngữ cảnh (mục 2.2) khác nhau.
4. **Không chứa tên người.** Sự kiện chỉ có id. Tên nằm ở bảng người dùng trên máy chủ, theo phân quyền.
5. **Có số phiên bản khuôn** (`v`). Đổi khuôn theo cách không tương thích thì tăng `v`. Nơi đọc phải đọc được mọi `v` cũ.

## 2. Khuôn sự kiện

### 2.1 Các trường

| Khóa | Kiểu | Bắt buộc | Nghĩa |
|---|---|---|---|
| `v` | số | có | Phiên bản khuôn. Bản này: `1` |
| `id` | chuỗi | có | Id duy nhất của sự kiện (`ev_…`, theo `newId`) |
| `seq` | số | có | Số thứ tự trên **máy phát**, tăng dần trong buổi, bắt đầu từ 1. Dùng để bỏ trùng khi gửi lại (`actor + session + seq` là duy nhất). Sự kiện **phòng ghi thay** cho máy (`net.disconnect`, `x.by = "server"`) dùng dải riêng, từ 1.000.000.001 trở lên, để không trùng `seq` của máy |
| `tc` | số | có | Giờ máy phát (ms từ 1970) |
| `t` | số | máy chủ điền | Giờ máy chủ lúc phòng nhận. Bản cục bộ để `null`. Báo cáo sắp thứ tự theo `t`, nếu không có thì theo `tc` |
| `actor` | chuỗi | có | Id người làm. Trước mốc 11: `"local"` |
| `role` | `"teacher"` \| `"student"` | có | Vai trò trong buổi |
| `school` | chuỗi \| null | có | Id trường. Trước mốc 11: `null` |
| `class` | chuỗi \| null | có | Id lớp. Trước mốc 11: `null` |
| `session` | chuỗi | có | Id buổi dạy. Bản cục bộ: id tạo lúc bấm Dạy |
| `course` | chuỗi | có | Id course |
| `rev` | số | có | `rev` của course lúc dạy |
| `slide` | chuỗi \| null | có | Id slide đang hiện |
| `layer` | chuỗi \| null | khi có | Id layer Task hoặc layer phụ chứa đối tượng |
| `obj` | chuỗi \| null | khi có | Id đối tượng: Quiz Card, Quiz đối tượng, FreeQuiz, Quiz vùng bấm, đối tượng media |
| `q` | chuỗi \| null | khi có | Id câu trong đối tượng (Quiz Card nhiều câu, FreeQuiz nhiều câu). Đối tượng một câu: `"q"` |
| `verb` | chuỗi | có | Hành động (mục 3) |
| `result` | đối tượng \| null | theo `verb` | `{ ok?: boolean, score?: number, max?: number, resp?: unknown }` |
| `attempt` | số \| null | theo `verb` | Lần thử thứ mấy của câu này trong buổi (bắt đầu từ 1) |
| `ms` | số \| null | theo `verb` | Thời gian làm (mục 4) |
| `x` | đối tượng | không | Thông tin thêm theo `verb` (mục 3) |

### 2.2 Ngữ cảnh theo nơi phát

| Nơi phát | `actor` | `role` | `school` / `class` | `session` | `t` |
|---|---|---|---|---|---|
| App cục bộ (mốc 8–10) | `"local"` | `"teacher"` | `null` | Id buổi cục bộ | `null` |
| Máy giáo viên, buổi trực tiếp (mốc 14) | Id giáo viên | `"teacher"` | Có | Id buổi | Máy chủ điền |
| Máy học sinh (mốc 14) | Id học sinh | `"student"` | Có | Id buổi | Máy chủ điền |

### 2.3 Dạng của `result.resp`
`resp` lưu **câu trả lời**, không lưu chữ hiển thị. Nhờ vậy sửa chữ trong bài sau này không làm sai báo cáo.

| Loại câu | `resp` |
|---|---|
| Chọn một | `["<id đáp án>"]` |
| Chọn nhiều | `["<id>", "<id>", …]` |
| Thứ tự | `["<id>", …]` theo thứ tự học sinh xếp |
| Nối | `[["<id trái>", "<id phải>"], …]` |
| Quiz vùng bấm | `["<id vùng>"]` |
| Điền chữ (nếu có) | `["<chữ học sinh gõ>"]` (chỉ câu trả lời, không phải ghi chú tự do) |

## 3. Danh sách hành động (`verb`): 14 loại

| `verb` | Khi nào phát | Trường bắt buộc thêm | `x` |
|---|---|---|---|
| `session.start` | Bắt đầu buổi: bấm Dạy (cục bộ) hoặc giáo viên mở buổi (trực tiếp) | — | `{ mode: "local" \| "live" }` |
| `session.end` | Kết thúc buổi: thoát Dạy, đóng tab, hoặc giáo viên kết thúc buổi | — | `{ reason: "user" \| "close" \| "timeout" }` |
| `slide.enter` | Slide hiện ra | `slide` | `{ from: "<id slide trước>" \| null }` |
| `slide.leave` | Rời slide | `slide`, `ms` (thời gian ở slide) | — |
| `task.open` | Task trở thành Task đang mở | `slide`, `layer` | — |
| `task.close` | Rời Task (sang Task khác, đóng, rời slide) | `slide`, `layer`, `ms` | — |
| `answer` | Học sinh chọn / đổi câu trả lời, **chưa chấm** | `obj`, `q`, `result.resp`, `attempt` | — |
| `submit` | Câu được chấm (bấm Nộp, hoặc tự chấm khi chọn với câu chấm ngay) | `obj`, `q`, `result` (`ok`, `resp`; `score`, `max` nếu có), `attempt`, `ms` | — |
| `retry` | Làm lại câu / Task (nút làm lại, lệnh Task "Làm lại") | `obj` hoặc `layer` | `{ scope: "question" \| "task" }` |
| `reveal` | Mở hoặc tắt đáp án (Hiện đáp án của Task / Quiz) | `obj` hoặc `layer` | `{ on: boolean }` |
| `media.play` | Bắt đầu phát âm / video (nút loa, Text có âm, video) | `obj` | `{ kind: "audio" \| "video" \| "tts", src: "<asset:id \| sfx:tên \| link>" }` |
| `media.stop` | Dừng phát: hết bài, bấm dừng, chuyển sang thứ khác | `obj`, `ms` (thời gian đã phát) | `{ ended: boolean }` |
| `net.connect` | Kết nối tới phòng thành công (lần đầu hoặc nối lại) | — | `{ again: boolean }` |
| `net.disconnect` | Mất kết nối tới phòng (máy phát tự ghi khi biết; phòng ghi thay nếu máy không báo) | — | `{ by: "client" \| "server" }` |

Ghi chú:
- **Âm phản hồi** đúng / sai, pháo giấy và âm bấm chung của theme **không** phát `media.*`. Đó là phản hồi của hệ thống, không phải học sinh chủ động nghe.
- **`answer` và `submit`:**
  - Câu chấm ngay khi chọn (Chọn một không có nút Nộp, Quiz vùng bấm) phát cả hai, `answer` trước rồi `submit`.
  - Câu có nút Nộp phát `answer` mỗi lần đổi lựa chọn và phát `submit` khi bấm Nộp.
- **`net.*`** chỉ có ở buổi trực tiếp (từ đợt 4). Bản cục bộ không phát. Máy ghi `net.connect` mỗi lần phòng trả `welcome` và `net.disconnect` (`by: "client"`) mỗi lần mất kết nối sau khi đã nối. Máy không báo được thì phòng ghi thay (`by: "server"`; `tc` = `t` = giờ phòng thấy kết nối đóng).

## 4. Cách tính `ms` và `attempt`

### 4.1 `attempt`
- Bắt đầu bằng 1 cho mỗi cặp `obj + q` trong buổi.
- Tăng 1 sau mỗi `retry` của câu đó (hoặc của Task chứa câu).
- `answer` và `submit` sau `retry` mang số mới.
- Quay lại slide mà slide đặt "Khi mở lại: làm lại từ đầu" (`onRevisit ≠ keep`) cũng tính là lần thử mới.

### 4.2 `ms` theo loại

| Loại | `ms` của `submit` tính từ … tới lúc chấm |
|---|---|
| Quiz Card (mỗi câu) | Câu hiện ra lần đầu trong lần thử này: câu đầu tính khi card hiện, câu sau tính khi bấm Tiếp |
| Quiz đối tượng | Đối tượng hiện ra (slide vào, hoặc layer chứa nó mở) |
| FreeQuiz: Chọn một, Chọn nhiều, Thứ tự, Nối | Layer chứa FreeQuiz hiện ra, hoặc câu đó trở thành câu hiện tại nếu FreeQuiz nhiều câu |
| Quiz vùng bấm | Đối tượng Quiz hiện ra |
| Sau `retry` | Lúc `retry` |

| `verb` khác | `ms` |
|---|---|
| `slide.leave` | Từ `slide.enter` cùng slide |
| `task.close` | Từ `task.open` cùng Task |
| `media.stop` | Từ `media.play` cùng đối tượng |

- Thời gian **đếm cả lúc tạm dừng**. Báo cáo cần "thời gian thật trên lớp", không phải thời gian tương tác.
- `ms` lấy theo đồng hồ máy phát (đo hiệu số, nên không phụ thuộc lệch giờ).

## 5. Ví dụ JSON (14 loại)
Ví dụ dùng ngữ cảnh buổi trực tiếp. Đợt 1 dùng chính các ví dụ này làm dữ liệu kiểm (`checkEvent` phải nhận cả 14).

```json
{"v":1,"id":"ev_a1","seq":1,"tc":1795000000000,"t":1795000000040,"actor":"usr_gv1","role":"teacher","school":"sch_1","class":"cls_6a","session":"ses_9","course":"crs_1","rev":3,"slide":null,"layer":null,"obj":null,"q":null,"verb":"session.start","result":null,"attempt":null,"ms":null,"x":{"mode":"live"}}
{"v":1,"id":"ev_a2","seq":2,"tc":1795000001000,"t":1795000001030,"actor":"usr_gv1","role":"teacher","school":"sch_1","class":"cls_6a","session":"ses_9","course":"crs_1","rev":3,"slide":"sld_1","layer":null,"obj":null,"q":null,"verb":"slide.enter","result":null,"attempt":null,"ms":null,"x":{"from":null}}
{"v":1,"id":"ev_a3","seq":3,"tc":1795000002000,"t":1795000002030,"actor":"usr_gv1","role":"teacher","school":"sch_1","class":"cls_6a","session":"ses_9","course":"crs_1","rev":3,"slide":"sld_1","layer":"lay_t1","obj":null,"q":null,"verb":"task.open","result":null,"attempt":null,"ms":null}
{"v":1,"id":"ev_b1","seq":1,"tc":1795000002500,"t":1795000002560,"actor":"stu_07","role":"student","school":"sch_1","class":"cls_6a","session":"ses_9","course":"crs_1","rev":3,"slide":"sld_1","layer":null,"obj":null,"q":null,"verb":"net.connect","result":null,"attempt":null,"ms":null,"x":{"again":false}}
{"v":1,"id":"ev_b2","seq":2,"tc":1795000005000,"t":1795000005050,"actor":"stu_07","role":"student","school":"sch_1","class":"cls_6a","session":"ses_9","course":"crs_1","rev":3,"slide":"sld_1","layer":"lay_t1","obj":"obj_fq1","q":"q_1","verb":"answer","result":{"resp":["opt_b"]},"attempt":1,"ms":null}
{"v":1,"id":"ev_b3","seq":3,"tc":1795000005000,"t":1795000005050,"actor":"stu_07","role":"student","school":"sch_1","class":"cls_6a","session":"ses_9","course":"crs_1","rev":3,"slide":"sld_1","layer":"lay_t1","obj":"obj_fq1","q":"q_1","verb":"submit","result":{"ok":false,"score":0,"max":1,"resp":["opt_b"]},"attempt":1,"ms":3000}
{"v":1,"id":"ev_b4","seq":4,"tc":1795000007000,"t":1795000007040,"actor":"stu_07","role":"student","school":"sch_1","class":"cls_6a","session":"ses_9","course":"crs_1","rev":3,"slide":"sld_1","layer":"lay_t1","obj":"obj_fq1","q":"q_1","verb":"retry","result":null,"attempt":2,"ms":null,"x":{"scope":"question"}}
{"v":1,"id":"ev_a4","seq":4,"tc":1795000009000,"t":1795000009030,"actor":"usr_gv1","role":"teacher","school":"sch_1","class":"cls_6a","session":"ses_9","course":"crs_1","rev":3,"slide":"sld_1","layer":"lay_t1","obj":null,"q":null,"verb":"reveal","result":null,"attempt":null,"ms":null,"x":{"on":true}}
{"v":1,"id":"ev_a5","seq":5,"tc":1795000010000,"t":1795000010030,"actor":"usr_gv1","role":"teacher","school":"sch_1","class":"cls_6a","session":"ses_9","course":"crs_1","rev":3,"slide":"sld_1","layer":"lay_t1","obj":"obj_au1","q":null,"verb":"media.play","result":null,"attempt":null,"ms":null,"x":{"kind":"audio","src":"asset:ast_3"}}
{"v":1,"id":"ev_a6","seq":6,"tc":1795000014000,"t":1795000014030,"actor":"usr_gv1","role":"teacher","school":"sch_1","class":"cls_6a","session":"ses_9","course":"crs_1","rev":3,"slide":"sld_1","layer":"lay_t1","obj":"obj_au1","q":null,"verb":"media.stop","result":null,"attempt":null,"ms":4000,"x":{"ended":true}}
{"v":1,"id":"ev_b5","seq":5,"tc":1795000015000,"t":1795000045000,"actor":"stu_07","role":"student","school":"sch_1","class":"cls_6a","session":"ses_9","course":"crs_1","rev":3,"slide":"sld_1","layer":null,"obj":null,"q":null,"verb":"net.disconnect","result":null,"attempt":null,"ms":null,"x":{"by":"client"}}
{"v":1,"id":"ev_a7","seq":7,"tc":1795000060000,"t":1795000060030,"actor":"usr_gv1","role":"teacher","school":"sch_1","class":"cls_6a","session":"ses_9","course":"crs_1","rev":3,"slide":"sld_1","layer":"lay_t1","obj":null,"q":null,"verb":"task.close","result":null,"attempt":null,"ms":58000}
{"v":1,"id":"ev_a8","seq":8,"tc":1795000060000,"t":1795000060030,"actor":"usr_gv1","role":"teacher","school":"sch_1","class":"cls_6a","session":"ses_9","course":"crs_1","rev":3,"slide":"sld_1","layer":null,"obj":null,"q":null,"verb":"slide.leave","result":null,"attempt":null,"ms":59000}
{"v":1,"id":"ev_a9","seq":9,"tc":1795002700000,"t":1795002700030,"actor":"usr_gv1","role":"teacher","school":"sch_1","class":"cls_6a","session":"ses_9","course":"crs_1","rev":3,"slide":null,"layer":null,"obj":null,"q":null,"verb":"session.end","result":null,"attempt":null,"ms":null,"x":{"reason":"user"}}
```

Ghi chú về ví dụ `net.disconnect` (`ev_b5`): `t` muộn hơn `tc` 30 giây vì máy học sinh ghi lúc mất mạng và chỉ gửi được khi nối lại. Phòng giữ nguyên `tc`, còn `t` là lúc phòng nhận.

## 6. Lưu, gửi, hạn lưu

| Nơi | Cách lưu | Hạn lưu |
|---|---|---|
| Máy (IndexedDB, kho `events`) | Ghi theo lô (mỗi 1 giây hoặc mỗi 50 sự kiện). Buổi trực tiếp: giữ tới khi có `ack` | Bản cục bộ: 90 ngày. Buổi trực tiếp: xóa ngay khi đã có `ack` và buổi đã kết thúc |
| Phòng buổi dạy (Durable Object) | Ghi vào bộ nhớ bền **trước** khi trả `ack` | Tới khi buổi kết thúc và đã chép sang R2 + D1, thêm 7 ngày dự phòng |
| R2 (nhật ký thô) | Một tệp mỗi buổi: `events/<trường>/<năm học>/<buổi>.ndjson.gz` | Mặc định 2 năm học; trường đặt được (mục 6 `KIEN-TRUC.md`) |
| D1 (tổng hợp) | Một dòng mỗi học sinh × câu × buổi: lần thử cuối, đúng / sai, điểm, số lần thử, tổng `ms` | Theo hạn của dữ liệu học tập trong `KIEN-TRUC.md` |

**Bỏ trùng:**
- Phòng nhận sự kiện có `actor + session + seq` đã có thì bỏ qua, nhưng vẫn trả `ack`.
- Máy gửi lại mọi sự kiện chưa có `ack` theo đúng thứ tự `seq`.

## 7. Không ghi
- Chữ gõ tự do trong Take note, ghi chú của giáo viên.
- Tọa độ chuột / chạm, thao tác kéo dở.
- Tên, ảnh, giọng nói của người dùng (giọng nói và ảnh lớp thuộc mốc 14, lưu riêng, theo §19).
- Thao tác trong **màn soạn**. Màn soạn không phát sự kiện học tập; thay đổi bài giảng đi theo "gói thay đổi" (`KIEN-TRUC.md` mục 4).

## 8. Dữ liệu cá nhân

| Hạng mục | Nội dung |
|---|---|
| Thu gì | Học sinh / giáo viên nào (id), làm gì, câu trả lời, đúng / sai, thời gian, trong buổi / lớp / bài nào |
| Ai xem | Giáo viên của buổi: lớp mình. Quản trị trường: theo quyền (`KIEN-TRUC.md` mục 6). Học sinh: không xem nhật ký thô |
| Lưu bao lâu | Mục 6 ở trên. Quá hạn tự xóa theo cả buổi; mỗi lần xóa ghi nhật ký truy cập |
| Điều kiện | Chỉ thu ở lớp mà trường đã ghi nhận đồng ý loại "tương tác" (§20). Thiếu đồng ý thì máy học sinh vẫn chạy bài nhưng không gửi sự kiện có `actor` thật (dùng `actor = "anon"`) |
