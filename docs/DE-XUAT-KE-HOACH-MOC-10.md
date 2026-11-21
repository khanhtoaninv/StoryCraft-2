# Đề xuất kế hoạch triển khai mốc 10 · Thư viện mẫu, Task phổ thông và Task chung

**Trạng thái:** bản 2, **đã tự quyết các câu mở (mục 13), chủ sản phẩm kiểm lại khi mốc 10 xong** (19/11/2026, phiên 27). Chưa code. Mốc 10 chỉ bắt đầu khi mốc 9 được duyệt đóng (sau đợt 4) và có lệnh "code".
**Thay bản 1 (18/11/2026):** bản 1 chỉ có thư viện mẫu và tài nguyên (8 đợt). Bản 2 thêm phần chủ sản phẩm đã chốt trong phiên 27 sau khi thử 5 bản mẫu (mục 1): Task chung, quy ước ký hiệu, 20 dạng Task phổ thông, tùy biến thay cho đối tượng mới, bố cục khôi phục được, chấm đúng có biến thể, gợi ý mẫu từ nội dung.

**Căn cứ:** `KE-HOACH-DUNG.md` khối "Mốc 10"; `SPEC.md` 3, 5.1–5.3, 6.3–6.13, 8.9, 11.2, 11.4, 11.6, 12.2–12.4; `KIEN-TRUC.md` 3, 4.2, 4.3; mã `core/types.ts`, `app/taskOps.ts`, `app/CardLibrary.tsx`, `app/BlockPicker.tsx`, `lecture/card/quizModel.ts`, `lecture/card/freeQuizLogic.ts`.
**Nền hồi quy:** `0.9.3` xanh (đơn vị 503/503, máy chủ 15/15, trình duyệt 503/503).

**Mục tiêu:**
1. Lắp bài từ mẫu nhanh nhất; thay nội dung mà không phải sửa từng đối tượng.
2. Dạng bài tập phổ thông: nhập nội dung, app chọn dạng Task phù hợp.
3. Layer Bài học có **Task chung** (bài đọc, khung ngữ pháp, tranh…) mà mọi Task khai thác được.

---

## 1. Bản mẫu đã thử (ngoài repo, artifact riêng tư)

| Bản | Nội dung | Rút ra |
|---|---|---|
| Reading B1 "Elephants" (bản 2) | Bài đọc 691 từ, đoạn A–F; nối tiêu đề, T/F/NG, tóm tắt; gán bằng chứng bằng bôi chọn; nghe từng câu; máy chiếu; A−/A+ | Ghim cạnh hợp IELTS; bằng chứng phải gán được không cần mã |
| Grammar B1 "Present perfect" | Task chung là bảng ngữ pháp, mỗi Task gọi đúng mục | Task chung không chỉ là bài đọc |
| Reading tiểu học "Ben's pets" | Task chung là truyện tranh 4 khung, khung nổi | Tiểu học dùng khung nổi, chữ to |
| Unit 9 Reading "Super Snacks!" | Số 1–5 theo sách; icon Warm up, Predict, Extend, Recap | Ra quy ước số / icon (mục 4) |
| Unit 9 Grammar 1 "any", Grammar 2 "may" | Task chung là khung ngữ pháp ghim cạnh; trò chơi bảng hai phía | Task đặc biệt cần Task Card; trò chơi hai thiết bị để mốc 16 |

Bản mẫu là trang web mô phỏng, chưa chạy trong app, chưa thử máy chiếu thật, chưa có học sinh dùng.

---

## 2. Quyết định đã chốt trong phiên 27

| # | Quyết định |
|---|---|
| C1 | Giữ thứ tự mốc 10 trước mốc 11. |
| C2 | Mẫu được dựng từ đối tượng nguyên tố của app. Chèn xong là đối tượng thường: sửa nội dung, thành phần, hành vi tự do; mẫu gốc không đổi; muốn giữ bản đã sửa thì lưu "Mẫu của tôi". |
| C3 | **Đưa Task chung vào mốc 10** (phương án B), không tách mốc. |
| C4 | Task chung là **một Task có thuộc tính `shared`**, soạn y như Task, đứng chung danh sách Task ở thanh phải; có **3 chế độ hiện**: khung nổi, ghim cạnh, thay khung, chọn trên Panel. Có thể kèm gợi ý cho câu hỏi. |
| C5 | Task được lấy từ thư viện Task; một số bài có liên kết giữa Task và Task chung. |
| C6 | Ba loại Task: **Task phổ thông** (dạng chung, app chọn mẫu theo nội dung); **Task nhập nội dung / đổi thành phần** (tùy biến trên đối tượng có sẵn); **Task Card** (code riêng) chỉ cho Task rất đặc biệt, **chủ sản phẩm chọn sau**. |
| C7 | Quy ước ký hiệu: **số 1, 2, 3…** chỉ cho Task bài tập (khớp số trong sách); **icon** cho hoạt động mở rộng / hành trình dạy. Một bộ icon **cố định cho cả app**, SVG đơn sắc đổi màu theo theme, **hiện cho cả giáo viên và học sinh**. **Mọi mục ở thanh phải** (kể cả Task chung); Plan và Note ở trái. |
| C8 | App tự đề xuất dạng Task từ nội dung nhập vào: làm bằng **luật**, không dùng AI ở mốc 10. |
| C9 | Dạng phổ thông có lựa chọn **ảnh** (toàn bài: bố cục ngang / dọc; ảnh câu hỏi: mỗi câu một ảnh; ảnh đáp án) và **bố cục trình bày**. |
| C10 | **Bố cục khôi phục được:** nội dung chia thành khối có đánh dấu; đổi bố cục rồi quay lại thì nội dung và cách sắp xếp như cũ. |
| C11 | Đáp ứng mọi dạng phổ thông bằng **tùy biến đối tượng / Task có sẵn, không thêm loại đối tượng mới**. |
| C12 | Đồng hồ là **thuộc tính Task**, không phải đối tượng. |
| C13 | **Chấm đúng tuyệt đối.** Biến thể chấp nhận do người soạn **khai báo khi tạo bài**. Không có chấm "gần đúng". |
| C14 | Thư viện Task có **thẻ chia nhóm** để tìm nhanh; mỗi Task có **ô nhập nội dung**: ở mốc 10 bộ nhận dạng bằng luật điền ô thay và gợi ý thẻ; AI sinh nội dung và thẻ làm ở mốc 15, cắm vào cùng ô thay. |

---

## 3. Hiện trạng (đã dò mã)

| Phần | Đã có | Còn thiếu |
|---|---|---|
| Dữ liệu mẫu | `Template { id, name, kind, objects }`, `kind` ∈ `block`, `contentCard`, `quizCard`, `task` | Ô thay, thẻ, loại slide / đối tượng, mẫu không mang tài nguyên, preset dạng Task |
| Mẫu có sẵn | 57 mẫu trong mã: 7 Task (`TASK_TEMPLATES`), 7 Block (`BLOCK_TEMPLATES`), 21 Content Card (`CARD_PRESETS`), 22 Quiz Card (`QUIZ_PRESETS`) | Chưa vào một thư viện chung; chưa có mẫu slide, đối tượng có khối nổi, FreeQuiz |
| Mẫu của tôi | Lưu Block, card, Task vào course và bộ nhớ khóa / giá trị | Tài nguyên không đi theo; bộ nhớ dễ đầy |
| Task | Layer `task` con của Layer Bài học, Block gốc tự do (§6.5), `TaskData { showAnswer, look, hidden }` | Task chung, ký hiệu số / icon, đồng hồ, khối + bố cục |
| Câu hỏi | Quiz Card nhiều kiểu câu, ảnh chung / ảnh câu / ảnh đáp án, bố cục đáp án; FreeQuiz 6 kiểu; Text Entry có danh sách đáp án | Từ khóa, phần "bỏ qua" tùy chỉnh, nhãn lựa chọn 3 ô, ô trống kiểu chọn trong câu / sửa lỗi, sắp xếp theo ký tự |
| Âm | Script của Audio có thời gian từng dòng / từ (§12.4) | Dùng script để tô câu trong Task chung |
| Tài nguyên (§11.6) | `course.library` + `asset:<id>` | Panel thư viện, nơi dùng, xóa không dùng, gộp trùng |
| Xuất / nhập (§11.2) | Cả course | Task; Mẫu của tôi |
| Ctrl K (§8.9), sửa Task bằng code (§12.3) | Chưa có | Toàn bộ |
| Liên kết hai chiều (§12.2) | Bấm card → Panel nhảy đúng mục | Rà đủ 4 ý; liên kết Task ↔ Task chung khi dạy |

**Mức đáp ứng 20 dạng phổ thông bằng đối tượng hiện có:** 11 dạng dựng ngay, 9 dạng cần thêm một tùy biến nhỏ (mục 6, cột "Cần thêm"). Mọi chỗ thiếu đều giải bằng tùy biến (mục 7).

---

## 4. Task chung và quy ước ký hiệu

### 4.1. Task chung
- **Dữ liệu:** `TaskData.shared = { mode: 'float' | 'pin' | 'replace', role?: string }`. Task có `shared` là Task chung; soạn bằng Block gốc và mọi đối tượng như Task thường, dùng được mẫu và ô thay.
- **Vai trò** (`role`): bài đọc, bài nghe, hội thoại, tranh, ngữ pháp, từ vựng, bài mẫu. Task từ thư viện trỏ Task chung **theo vai trò**, không theo id: kéo Task "Đọc tìm chi tiết" vào bài nào thì tự gắn vào bài đọc của bài đó; bài chưa có thì báo và cho tạo Task chung trống.
- **3 chế độ hiện** (chọn trên Panel của Task chung; giáo viên đổi nhanh khi dạy):
  - **Khung nổi:** đè lên Task đang mở; đổi Task thì đóng. Hợp tiểu học, THCS.
  - **Ghim cạnh:** Task co lại, Task chung nằm cạnh và giữ nguyên khi đổi Task. Màn hẹp tự chuyển thành khung nổi. Hợp IELTS, ngữ pháp.
  - **Thay khung:** thay cả khung như Lesson plan, không rời Task đang làm (bài làm giữ nguyên).
- **Giữ trạng thái khi đổi Task:** âm đang phát, vị trí cuộn, cỡ chữ không đặt lại.
- **Gợi ý cho câu hỏi:** câu hỏi trong Task có thể trỏ tới một chỗ trong Task chung (mục 4.3); bấm gợi ý thì mở Task chung và tô chỗ đó.
- **Khi dạy:** A− / A+ cỡ chữ của Task chung; nút nhảy đoạn khi bài có đoạn đánh nhãn (A, B, C…); nút Nghe (mục 4.3).
- Một Layer có thể có nhiều Task chung (câu hỏi Q6).

### 4.2. Ký hiệu số / icon
- `TaskData.mark = { kind: 'num', n?: number } | { kind: 'icon', icon: string }`. Vắng mặt = số tự đánh (hành vi cũ).
- Số tự đánh **chỉ đếm Task loại số**, nên chèn hoạt động icon không làm lệch số. Cho đặt số bắt đầu / số tay để khớp sách (ví dụ Task chung "Listen and read" là số 1).
- **Bộ icon cố định cho cả app** (SVG nét, `currentColor`, màu theo theme), mỗi icon có nhãn ngắn hiện dưới nút và khi rê chuột:

| Icon | Nhãn | Dùng cho |
|---|---|---|
| Ngọn lửa | Warm up | Khởi động |
| Con mắt | Predict | Đoán nội dung |
| Quyển sách | Đọc / Ngữ pháp | Task chung (khi không mang số) |
| Bảng | Present | Giới thiệu kiến thức |
| Biểu đồ | Apply | Vận dụng (khi bước Apply không phải Task của sách) |
| Ngôi sao | Extend | Mở rộng |
| Cờ đích | Wrap up | Kết thúc |
| Vòng lặp | Recap | Ôn lại |

- **Thanh phải** xếp theo hành trình bài, ví dụ: Warm up → Predict → 1 → 2 → 3 → Extend → Recap. Plan và Note giữ ở menu trái.
- Icon hiện cho cả giáo viên và học sinh. Bộ icon thêm mục thì sửa danh sách của app, không cho người dùng tải icon riêng.

### 4.3. Liên kết Task ↔ Task chung (khi dạy)
- **Bằng chứng:** người soạn bật "Gán bằng chứng" trong Task chung, chọn câu hỏi rồi bấm hoặc bôi chọn câu trong Task chung. Lưu theo id câu / đoạn. "Hiện đáp án" và "Xem bằng chứng" mở Task chung theo chế độ đang chọn và tô đúng chỗ. Câu "Not Given" tô khung cả đoạn liên quan.
- **Nghe từng câu:** Task chung có Audio kèm Script (§12.4) thì nút Nghe tô câu đang đọc và tự cuộn; bấm đúp một câu để nghe từ câu đó. Chưa có tệp âm thì dùng giọng máy đọc từng câu (tạm).
- **Tô từ khóa:** người soạn đánh dấu từ khóa; nút "Tô từ khóa" làm nổi chúng (chiến lược Scan).
- **Ghép tô mục tiêu:** câu Ghép có tùy chọn tô đoạn đích trong Task chung khi chọn (dạng 5, nối tiêu đề).
- Gộp với rà soát §12.2 (bấm trên màn ↔ Panel) vào cùng đợt.

### 4.4. Mẫu Layer Bài học
- `Template.kind = 'lesson'`: cả Layer Bài học gồm Task chung và danh sách Task (ví dụ Reading: Bài đọc + Warm up, Từ mới, Đọc lướt, Đọc chi tiết, Thảo luận).
- Khi chèn hiện danh sách Task có ô tích để chọn Task giữ; Task bỏ tích không chèn.

---

## 5. Task phổ thông: dạng, ảnh, bố cục

### 5.1. Dạng = preset
- Mỗi dạng là một **preset có tên**: cây đối tượng có sẵn + cấu hình (kiểu câu, kiểu chấm, bố cục, ảnh) + ô thay + **dấu vân tay** (`signature`: hình dạng nội dung đầu vào để app nhận ra).
- 7 mẫu Task mốc 7 trở thành một phần của bộ dạng (giữ id cũ).

### 5.2. Ảnh (3 mức) và bố cục
| Mức | Lựa chọn |
|---|---|
| Ảnh toàn bài | Bố cục ngang (ảnh trên) hoặc dọc (ảnh trái / phải); cỡ nhỏ / vừa / lớn |
| Ảnh câu hỏi | Mỗi câu một ảnh; ảnh trên câu hoặc cạnh câu; bật cho từng câu |
| Ảnh đáp án | Mỗi đáp án là ảnh; số cột 2 / 3 / 4; có kèm chữ hay không |

- Bố cục chung: câu hỏi 1 hay 2 cột; đáp án ngang hay dọc; hiện tất cả câu hay từng câu.
- Ảnh có **chú thích tùy chọn**. Bố cục **không khóa** khi trình chiếu (tự quyết T11).
- Quiz Card đã có gần đủ 3 mức (`quiz.shared`, `questions[i].media`, `optView`): dùng lại, không viết mới.

### 5.3. Khối và bố cục khôi phục được
- Task theo dạng có `TaskData.blocks`: danh sách **khối có id cố định** (ảnh toàn bài, đề, từng câu kèm ảnh câu, từng đáp án kèm ảnh, giải thích, gợi ý). Khối trỏ tới đối tượng thật trong cây.
- `TaskData.layout = { active: string, byLayout: Record<string, LayoutOpts> }`: bố cục chỉ trỏ vào khối; tùy chỉnh của từng bố cục (cột, cỡ ảnh, thứ tự, bên trái / phải) lưu riêng.
- Đổi bố cục chỉ đổi `active` rồi dàn lại cây theo `byLayout[active]`. **Khối không có chỗ ở bố cục mới thì ẩn, không xóa**; Panel báo "n khối đang ẩn ở bố cục này".
- Sửa nội dung ở bố cục nào cũng ghi vào khối, nên mọi bố cục đều thấy.
- Đổi bố cục là **một bước hoàn tác**, qua `edit`.
- Task cũ và Task tự do không có `blocks`: giữ nguyên cây, không có ô đổi bố cục (tự quyết T9).

---

## 6. 20 dạng Task phổ thông

Cột "Cần thêm": "—" là dựng được ngay bằng đối tượng hiện có; còn lại là tùy biến nhỏ ở mục 7.

| # | Dạng | Dấu vân tay (nội dung đầu vào) | Dựng trên | Cần thêm |
|---|---|---|---|---|
| 1 | Trắc nghiệm một đáp án | Câu hỏi + A/B/C/D | Quiz Card | — |
| 2 | Chọn nhiều đáp án | Câu hỏi + nhiều dòng, nhiều đáp án đúng | Quiz Card | — |
| 3 | Đúng / Sai / Không có thông tin | Danh sách câu + T/F (NG) | Quiz Card | Nhãn lựa chọn 3 ô |
| 4 | Trả lời câu hỏi ngắn | Câu hỏi + đáp án mẫu | Quiz Card Viết / Text Entry | Từ khóa, biến thể |
| 5 | Nối tiêu đề với đoạn | Tiêu đề i, ii… + đoạn A, B… | Quiz Card Ghép + Task chung | Tô mục tiêu khi chọn |
| 6 | Hoàn thành ghi chú / bảng | Ghi chú hoặc bảng có `___` | Block lưới + FreeQuiz Điền | — |
| 7 | Điền chỗ trống gõ tay | Câu có `___` | Quiz Card Điền | — |
| 8 | Điền từ trong khung | Khung từ + đoạn có `___` | Quiz Card kéo từ vào chỗ trống | — |
| 9 | Khoanh từ đúng trong câu | Câu có `(a / b)` | Text + FreeQuiz | Ô trống kiểu chọn trong câu |
| 10 | Nối cặp | Hai cột | Quiz Card Ghép | — |
| 11 | Phân loại vào nhóm | Danh sách mục + tên nhóm | Quiz Card / FreeQuiz `sort` | — |
| 12 | Tìm và sửa lỗi | Câu sai + câu đúng | Text + FreeQuiz | Ô trống kiểu sửa lỗi |
| 13 | Viết lại / hoàn thành câu | Câu gốc → câu đích | Quiz Card Viết | Từ khóa, biến thể |
| 14 | Sắp từ thành câu | Một câu đúng (app xáo từ) | FreeQuiz `order` / Quiz Card | — |
| 15 | Sắp câu thành đoạn | Các câu đánh số | FreeQuiz `order` | — |
| 16 | Sắp chữ cái thành từ | Một từ | FreeQuiz `order` | Đơn vị sắp xếp: ký tự |
| 17 | Nghe và chọn hình / tick | Audio + hình hoặc từ | Quiz Card nghe và chọn | — |
| 18 | Nghe và chép chính tả | Audio + câu chuẩn | Audio + Text Entry | Tắt phần "bỏ qua" (chấm đúng) |
| 19 | Nói theo gợi ý | Tranh / gợi ý | Hình + Text | Đồng hồ Task |
| 20 | Viết đoạn theo đề | Đề + từ gợi ý + bài mẫu | Text + Icon Note bài mẫu | — (thêm từ khóa nếu muốn chấm) |

**Ngoài bộ dạng phổ thông (Task Card, chọn sau):** ô chữ, tìm từ ẩn, thẻ bốc ngẫu nhiên, trò chơi bảng hai phía, bảng tính điểm, bình chọn.

---

## 7. Tùy biến thay cho đối tượng mới

Mọi khóa mới đều **tùy chọn**; vắng mặt = hành vi cũ. Panel chỉ hiện tùy chọn khi đối tượng đang ở kiểu cần nó.

| Tùy biến | Nằm ở | Phục vụ dạng |
|---|---|---|
| **Chấm có biến thể:** danh sách đáp án chấp nhận (mỗi biến thể một dòng); **từ khóa** theo nhóm biến thể (`cave \| caves`), yêu cầu "đủ tất cả" hoặc "ít nhất n"; phần **bỏ qua** do người soạn bật cho từng ô (hoa / thường và khoảng trắng thừa bật sẵn; dấu câu; nháy thẳng = nháy cong) | Text Entry, ô Điền (Quiz Card, FreeQuiz), câu Viết | 4, 7, 13, 18, 20 |
| **Trợ giúp khai báo biến thể:** nhập đáp án thì app gợi ý biến thể phổ biến (`I'm` / `I am`, `3` / `three`) dạng ô tích; chỉ thêm khi người soạn tích | Panel các ô trên | như trên |
| **Nhãn lựa chọn** tùy chỉnh, 2 hoặc 3 ô (True / False / Not Given) | Câu Đúng / Sai | 3 |
| **Kiểu ô trống:** gõ (hiện có) \| chọn trong câu (a / b) \| bấm từ sai rồi gõ lại | Ô trống trong Text (`<span data-blank>`), FreeQuiz `fill` | 9, 12 |
| **Đơn vị sắp xếp:** từ \| ký tự (app xẻ chữ thành thẻ) | FreeQuiz `order` | 14, 15, 16 |
| **Tô mục tiêu khi chọn** (trỏ đoạn có nhãn trong Task chung) | Câu Ghép | 5 |
| **Đồng hồ** `timer { sec, auto, onEnd }` hiện ở menu Task | `TaskData` | 19 và mọi Task |
| **Task chung** `shared`, **ký hiệu** `mark` | `TaskData` | mục 4 |
| **Khối + bố cục** `blocks`, `layout` | `TaskData` | mục 5.3 |

Chấm luôn là đúng hoặc sai, không có mức lưng chừng, không tự chấp nhận sai chính tả.

---

## 8. Ô nhập nội dung và gợi ý mẫu

### 8.1. Ô "Tạo Task từ nội dung"
- Người soạn dán hoặc gõ nội dung thô vào một ô. App so với dấu vân tay của các dạng, đề xuất **1–3 dạng** xếp theo độ khớp, kèm ảnh thu nhỏ và **thẻ gợi ý** (mục 8.3).
- Chọn một dạng thì nội dung tự điền vào ô thay; phần không khớp để trống cho người soạn điền tiếp. Một bước hoàn tác.
- Luật nhận dạng là quy tắc cố định (A/B/C/D, `___`, `(a / b)`, hai cột, T/F…), chạy trên máy, không gửi nội dung ra ngoài.

### 8.2. Đầu ra là giá trị ô thay (để AI cắm vào sau)
- Bộ nhận dạng chỉ làm một việc: **tạo ra danh sách giá trị cho các ô thay (`slots`) của một preset**. Giá trị đi qua hộp "Điền nội dung" (đợt 2) để người soạn xem và sửa trước khi chèn. Không bộ nhận dạng nào chèn thẳng vào bài.
- Nhờ vậy mốc 15 ("AI hỗ trợ soạn", `KE-HOACH-DUNG.md`) chỉ thêm **bộ sinh** thay cho bộ nhận dạng: từ bài đọc thô sinh câu hỏi, đáp án nhiễu, giải thích, bằng chứng, thẻ. Mẫu, thư viện, hộp điền và schema giữ nguyên.
- AI không nằm trong mốc 10. Khi làm ở mốc 15, theo tiền lệ §12.4: khóa của người dùng, hộp xác nhận nói rõ dữ liệu gửi ra ngoài, hủy được, lỗi không làm mất nội dung đã nhập; kết quả luôn qua duyệt; phải vào `SPEC.md` trước.

### 8.3. Thẻ gợi ý
- Bộ nhận dạng đề xuất thẻ theo nhóm (mục 8.4) suy từ dạng đã nhận (kỹ năng, dạng bài) và từ nội dung (cấp theo độ dài và độ khó chữ, ước lượng). Người soạn bỏ tích thẻ không cần; thẻ tự do gõ thêm.

### 8.4. Thẻ chia nhóm cho thư viện
Thư viện sẽ lớn dần, nên thẻ chia nhóm để lọc nhanh như bộ lọc mua hàng:

| Nhóm thẻ | Ví dụ |
|---|---|
| Kỹ năng | Đọc, Nghe, Nói, Viết, Từ vựng, Ngữ pháp, Phát âm |
| Dạng bài | Trắc nghiệm, Nối cặp, Điền chỗ trống, Sắp xếp, Phân loại… (khớp 20 dạng ở mục 6) |
| Cấp | Tiểu học, THCS, THPT, IELTS |
| Hành trình | Warm up, Present, Practice, Apply, Extend, Wrap up (khớp bộ icon mục 4.2) |
| Tự do | Giáo viên gõ thêm: tên sách, unit, chủ đề |

- Thẻ của mẫu có sẵn do app gán cố định. Thẻ tự do là chữ gõ kèm **gợi ý các thẻ đã có** (không phân biệt hoa thường), để khỏi sinh "Đọc", "đọc", "Reading" thành ba thẻ.
- Ô tìm vẫn là một ô: khớp tên, thẻ và nội dung mẫu; thêm thanh lọc theo nhóm thẻ.
- Thẻ lưu cùng mẫu (cả Mẫu của tôi), nên mốc 11 đưa lên máy chủ thì thư viện của trường tìm được như trên máy.

---

## 9. Cấu trúc dữ liệu (đổi schema một lần: `formatVersion` 9 → 10)

### 9.1. Mẫu
```ts
interface Template {
  id: string;
  name: string;
  kind: 'block' | 'contentCard' | 'quizCard' | 'object' | 'task' | 'slide' | 'lesson';
  objects?: Obj[];          // block, card, object, task
  slide?: { layers: Layer[]; triggers: Trigger[]; vars?: Slide['vars'] }; // kind = "slide"
  lesson?: { layers: Layer[] }; // kind = "lesson": Layer Bài học + các Task (kể cả Task chung)
  slots?: Slot[];           // ô thay
  tags?: { group: 'skill' | 'form' | 'level' | 'stage' | 'free'; value: string }[]; // thẻ chia nhóm (mục 8.4)
  preset?: string;          // id dạng Task phổ thông (mục 6)
  signature?: Signature;    // dấu vân tay để gợi ý mẫu (mục 8)
  version?: number;         // phiên bản của mẫu có sẵn, để mốc 11 biết mẫu đã cập nhật
  assets?: Record<string, Asset>; // chỉ khi mẫu nằm ngoài course
}
interface Slot {
  id: string;
  label: string;
  kind: 'text' | 'image' | 'audio' | 'answers';
  target: { obj: string; field: string } | { role: string }; // field theo danh sách cố định; role: gắn Task chung theo vai trò
  hint?: string;
}
```
- Giữ 4 `kind` cũ nên mẫu đã lưu vẫn đọc được. `object` = mọi mẫu một đối tượng không phải card / Block (lọc theo `type` gốc).
- **Mẫu cũ không chuyển dữ liệu:** thư viện đọc 4 danh sách trong mã (`TASK_TEMPLATES`, `BLOCK_TEMPLATES`, `CARD_PRESETS`, `QUIZ_PRESETS`) qua một lớp bọc, coi là mẫu chỉ đọc; chèn bằng đúng hàm hiện dùng.
- Mẫu mới của app là tệp dữ liệu trong mã (`src/app/mau/*.json`), không nhúng ảnh (chỗ ảnh là ô thay để trống).

### 9.2. Task
```ts
interface TaskData {
  showAnswer?: boolean; look?: …; hidden?: boolean;      // như cũ
  shared?: { mode: 'float' | 'pin' | 'replace'; role?: string }; // Task chung
  mark?: { kind: 'num'; n?: number } | { kind: 'icon'; icon: string };
  timer?: { sec: number; auto?: boolean; onEnd?: 'stop' | 'next' | 'none' };
  blocks?: { id: string; role: string; obj: string }[];  // khối có id cố định
  layout?: { active: string; byLayout: Record<string, Record<string, unknown>> };
  links?: { q: string; target: string[] }[];             // bằng chứng / gợi ý trỏ vào Task chung
  card?: { kind: string; data: unknown };                // chừa chỗ Task Card, mốc 10 chưa có engine
}
```

### 9.3. Câu hỏi
- Khóa tùy chọn mới trong `quiz` / `config`: `grade { accept[], keywords[][] , need?, ignore { case, space, punct, quotes } }`, `labels[]` (Đúng / Sai), `blankKind` (`type` \| `choose` \| `fix`), `unit` (`word` \| `char`), `highlightTarget`.
- Thẻ ô trống trong Text thêm thuộc tính `data-kind` (`choose` / `fix`) và `data-opts`; thẻ lạ vẫn bị bỏ qua.

### 9.4. Tài nguyên và nơi lưu
- `Asset.hash` (SHA-256 nội dung). Nhập tệp, chèn mẫu, nhập Task trùng `hash` thì dùng lại tài nguyên đang có. Trùng cách đặt tên R2 (`KIEN-TRUC.md` 4.3).
- Mẫu của tôi chuyển sang **IndexedDB** (kho `templates`), mẫu kèm `assets`. Lần đầu mở bản mới tự chép mẫu cũ sang; chép lỗi thì mẫu cũ vẫn ở chỗ cũ.
- Đề nghị bổ sung `KIEN-TRUC.md` 4.2 cho mốc 11: bảng `templates(id, scope, owner_id, kind, name, tags, version, data, updated_at)`, `scope` ∈ `teacher`, `school`, `company`.

### 9.5. Hàm chuyển 9 → 10
- Tính `hash` cho tài nguyên, gộp bản trùng (câu hỏi Q4).
- Không đổi Task, đối tượng, card cũ: khóa mới đều vắng mặt = hành vi cũ.
- Mọi khóa mới khai trong schema ở đợt 1. Đợt sau phát hiện cần khóa nữa thì theo quy tắc đổi schema (tăng bản, hàm chuyển, ghi nhật ký).

---

## 10. Các đợt

**Đồng bộ với code (phiên 34, 21/11/2026).** Bảng dưới là kế hoạch gốc (bản 2). Số bản và nội dung thực tế theo lịch sử code (`LICH-SU.md`, mục "Đợt 0.10.x"):

| Bản thực tế | Đợt kế hoạch | Nội dung đã code | Trạng thái |
|---|---|---|---|
| `0.10.1` | 1 (một phần) | Nhãn Text bỏ gõ tắt, ô số viền; tay nắm chia vùng Block; `formatVersion` 10 | Đã code, đã chạy test |
| `0.10.2` | (ngoài kế hoạch) | Tay chia vùng cho Block con lồng bên trong; lề mặc định Block 5 | Đã code, đã chạy test |
| `0.10.3` | (ngoài kế hoạch) | Tay kéo cho Block gốc Task đang khóa | Đã code, đã chạy test |
| `0.10.4` | 1 | Dữ liệu bản 10 đầy đủ; Mẫu của tôi sang IndexedDB kèm tài nguyên | Đã code, đã chạy test |
| `0.10.5` | 2 | Ô thay của mẫu; hộp "Điền nội dung" | Đã code, đã chạy test |
| `0.10.6` | 3 | Thư viện mẫu chung | Đã code, đã chạy test |
| `0.10.7` | 4 | Thư viện tài nguyên | Đã code, đã chạy test |
| `0.10.8` | 5 | Tùy biến câu hỏi (chấm biến thể, kiểu ô trống, sắp theo ký tự, đồng hồ Task) | Đã code, đã chạy test |
| `0.10.9` | 6 | Khối và bố cục khôi phục được | Đã code, đã chạy test |
| `0.10.10` | 7 | 20 dạng Task phổ thông, 8 mẫu mới | Đã code, đã chạy test |
| `0.10.11` | (ngoài kế hoạch; thay cho đợt 8 cũ) | Gom mẫu trùng (86 → 57) và 12 dạng trình bày thông tin | Đã code, đã chạy test |
| `0.10.12` | (ngoài kế hoạch) | Sửa lỗi kiểm tay (D7-32, D6-03, D7-10, D7-14, D5-06, D7-15, D5-05); liên kết Thư viện tài nguyên; hiện dần trên Sơ đồ; Bảng từ vựng là Flashcard; thùng rác / lọc / Đổi tệp tài nguyên; Trang câu hỏi; bỏ Đồng hồ Task | Đã code, đã chạy test (619/619; 557/557) |
| `0.10.13` | 8, 9, 10 | Ô "Tạo Task từ nội dung" và gợi ý mẫu; Task chung (3 chế độ, A− / A+, nhảy đoạn) và ký hiệu số / icon; liên kết Task ↔ Task chung (vai trò, bằng chứng, từ khóa, Nghe, Ghép tô đoạn) và §12.2 ý 3 | Đã code, chưa chạy test (một lệnh "code" cho ba đợt nên một số bản) |
| `0.10.19` | 11–13 | Mẫu Layer Bài học và xuất / nhập; Ctrl K; sửa Task bằng code | Đã code (phiên 37, một lệnh code nên một số bản), chưa chạy test |
| — | tay A, tay B | Kiểm tay của giáo viên | Chưa làm |

Số bản của đợt 8–13 đã đổi sang số kế tiếp (bảng dưới) vì `0.10.11` và `0.10.12` đã dùng cho việc khác. Nội dung các đợt đó không đổi. Phiên 35: đợt 8–10 code chung một lệnh nên cùng bản `0.10.13`; đợt 11, 12, 13 thành `0.10.14`, `0.10.15`, `0.10.16`.

Mỗi đợt một lệnh "code", số bản `0.10.<n>`. Mỗi đợt có kiểm trình duyệt cho tiêu chí của đợt; "chạy test" chạy lại toàn bộ hồi quy.

| Đợt | Bản | Nội dung | Kiểm chính |
|---|---|---|---|
| 1 | `0.10.1` | **Dữ liệu:** schema 10 (mục 9), hàm chuyển 9 → 10, `khoa-schema.json`, `course-mau.json`; Mẫu của tôi sang IndexedDB kèm tài nguyên | Chuyển dữ liệu, gộp trùng, course cũ mở như trước, mẫu cá nhân dùng ở course khác đủ ảnh |
| 2 | `0.10.2` | **Ô thay:** chèn mẫu có `slots` thì hiện hộp "Điền nội dung" (Tab đi tiếp, Enter ô cuối = Xong, "Bỏ qua" giữ nội dung mẫu); một bước hoàn tác. Lưu Mẫu của tôi: app đề xuất ô thay, người dùng bỏ tích | Chèn, điền, hoàn tác; lưu mẫu kèm ô thay rồi dùng lại |
| 3 | `0.10.3` | **Thư viện mẫu chung:** cột loại (Tất cả, Slide, Bài học, Task, Content Card, Quiz Card, Đối tượng, Block), ô tìm (tên, thẻ, nội dung), thanh lọc theo nhóm thẻ (kỹ năng, dạng bài, cấp, hành trình, tự do; gợi ý thẻ đã có), nhóm "Mẫu có sẵn" (gồm 57 mẫu cũ qua lớp bọc) / "Mẫu của tôi"; ảnh thu nhỏ theo theme; kéo thả hoặc Enter; đổi tên, gắn thẻ, xóa (hỏi). 3 lối vào cũ mở hộp đã lọc | Tìm, lọc theo thẻ, kéo thả, bàn phím; thẻ gõ trùng thẻ cũ (khác hoa thường) không sinh thẻ mới; lối vào cũ đúng số bước |
| 4 | `0.10.4` | **Thư viện tài nguyên (§11.6):** Panel lưới ảnh / âm / video, tải lên, đổi tên, "Nơi dùng", xóa tài nguyên không dùng (hỏi, liệt kê), "Xóa mọi tài nguyên không dùng" (hỏi, nêu số) | Nơi dùng đúng; không xóa được tài nguyên đang dùng |
| 5 | `0.10.5` | **Tùy biến câu hỏi (mục 7):** chấm có biến thể + từ khóa + bỏ qua + trợ giúp khai báo; nhãn lựa chọn 3 ô; kiểu ô trống chọn trong câu / sửa lỗi; sắp xếp theo ký tự; đồng hồ Task | Mỗi tùy biến: đúng / sai đúng như khai báo; dữ liệu cũ chấm như trước |
| 6 | `0.10.6` | **Khối và bố cục (mục 5.2–5.3):** `blocks`, `layout`, ảnh 3 mức, chú thích, khối ẩn không xóa | A → B → A dữ liệu y hệt; đổi bố cục thiếu chỗ, sửa chữ, quay lại: ảnh còn, chữ đã sửa; một bước hoàn tác |
| 7 | `0.10.7` | **20 dạng Task phổ thông** (mục 6) có ô thay, ảnh, bố cục, dấu vân tay; mẫu mới slide (3), đối tượng có khối nổi (3), FreeQuiz (2) | Mỗi dạng chèn + điền + chấm; "mau-task" ≤ 3 bước |
| tay A | — | Giáo viên dựng 1 bài bằng dạng phổ thông, so số bước và thời gian với `DO-BUOC-MOC-9.md` | Ghi kết quả vào `LICH-SU.md` |
| 8 | `0.10.13` | **Ô nhập nội dung và gợi ý mẫu (mục 8):** bộ nhận dạng ra giá trị ô thay, gợi ý thẻ | Mỗi dấu vân tay nhận đúng dạng; kết quả luôn qua hộp Điền; dán → chèn ≤ 3 bước |
| 9 | `0.10.13` | **Task chung và ký hiệu (mục 4.1–4.2):** `shared`, 3 chế độ, giữ trạng thái khi đổi Task, A− / A+, nhảy đoạn; `mark` số / icon, bộ icon SVG, thanh phải theo hành trình; Panel của Task chung | Mỗi chế độ hiện; đổi Task không dừng âm; số không lệch khi chèn icon |
| 10 | `0.10.13` | **Liên kết Task ↔ Task chung (mục 4.3) và §12.2:** vai trò, gán bằng chứng bằng bôi chọn, Xem bằng chứng, nghe từng câu theo Script, tô từ khóa, ghép tô mục tiêu; rà đủ 4 ý §12.2 | Bằng chứng tô đúng; kéo Task sang bài khác tự gắn theo vai trò |
| 11 | `0.10.19` | **Mẫu Layer Bài học (mục 4.4)** và **xuất / nhập (§11.2):** Task (kèm Task chung theo vai trò, tài nguyên) thành `.task.json`; Mẫu của tôi thành `.mau.json`; nhập kiểm `formatVersion`, đổi id, gộp tài nguyên trùng | Xuất → nhập bài khác: id mới, ảnh / âm đủ, trigger chạy, liên kết vai trò còn |
| 12 | `0.10.19` | **Ctrl K (§8.9):** lệnh, nơi, mẫu; mũi tên, Enter, Esc | Mỗi nhóm kết quả; chèn mẫu bằng Ctrl K ≤ 3 bước |
| 13 | `0.10.19` | **Sửa Task bằng code (§12.3):** thẻ Nội dung (JSON) và Trình bày (CSS trong khung Task, chỉ biến theme; cấm `@import`, `url()`, `position: fixed / sticky`, `!important`) | JSON sai không áp; CSS cấm bị bỏ; hoàn tác được |
| tay B | — | Giáo viên dựng lại bài mẫu chuẩn của mốc 9 và một bài Reading có Task chung **bằng mẫu**; so với số đo mốc 9. Rồi duyệt đóng mốc 10 | — |

**Nếu trễ, cắt theo thứ tự:** đợt 13 → đợt 12 → dạng 9, 12, 16 của đợt 7 (cần ô trống kiểu mới) → mẫu Layer Bài học của đợt 11. Phần cắt chuyển sang mốc sau, không đổi schema lại (đã khai ở đợt 1).

---

## 11. Nguyên tắc chung áp cho mốc này
- **Một chạm trong giờ học:** việc mới khi dạy chỉ có Task chung (mở, đổi chế độ, xem bằng chứng, nghe), mỗi việc một chạm.
- **Không thêm loại đối tượng.** Thêm khóa tùy chọn và preset; Task Card để sau.
- **Không đụng bài cũ:** course cũ mở, chạy, chấm như trước; chỉ khác là tài nguyên trùng được gộp.
- **Dữ liệu cá nhân:** không thu dữ liệu học sinh. Mẫu, tài nguyên, bằng chứng do giáo viên soạn, lưu trong course hoặc IndexedDB trên máy.
- **Trợ năng:** thư viện, hộp điền, Ctrl K, đổi bố cục, gán bằng chứng dùng được bằng bàn phím (kéo thả có thay thế Enter); nút chỉ có icon có nhãn.
- **Hiệu năng:** ảnh thu nhỏ vẽ khi cuộn tới; mở thư viện không chậm hơn thư viện card hiện nay.
- **Số bước** (`so-buoc-toi-da.json`): "mau-task" ≤ 3, "ctrl-k-mau" ≤ 3, "goi-y-mau" (dán → chèn) ≤ 3, "mo-task-chung" khi dạy = 1. Số cũ không được tăng.

---

## 12. Tự quyết đề nghị (ghi `LICH-SU.md` khi duyệt)
- **T1.** Một `kind = "object"` cho mọi mẫu một đối tượng; thêm `slide`, `lesson`. Lý do: ít loại, không phải đổi schema mỗi khi có đối tượng mới.
- **T2.** Ô thay trỏ `obj` + `field` theo danh sách cố định, hoặc `role` cho Task chung. Lý do: kiểm được bằng schema, khó trỏ sai.
- **T3.** Mẫu cũ giữ trong mã, vào thư viện qua lớp bọc; mẫu mới là tệp JSON trong mã; ảnh thu nhỏ vẽ theo theme. Lý do: không chuyển dữ liệu cũ, không mất tính năng.
- **T4.** Gộp tài nguyên trùng bằng SHA-256, trùng cách đặt tên R2. Lý do: §11.6 và mốc 11 không đổi dạng.
- **T5.** Ô thay của Mẫu của tôi do app đề xuất, người dùng bỏ tích.
- **T6.** Một hộp Thư viện mẫu chung; 3 lối vào cũ giữ chỗ, mở hộp đã lọc. Lý do: không tăng số bước đã đo ở mốc 9.
- **T7.** Task chung là `TaskData.shared` trên layer Task, không thêm kiểu layer. Lý do: soạn y như Task (C4), dùng lại Block gốc, mẫu, ô thay.
- **T8.** Task trỏ Task chung theo vai trò, không theo id. Lý do: Task trong thư viện dùng lại được giữa các bài.
- **T9.** Task cũ và Task tự do không có `blocks`, không có ô đổi bố cục; chỉ Task tạo từ dạng phổ thông có. Lý do: chuyển cây tự do sang khối dễ sai, không đụng bài cũ.
- **T10.** Present, Predict, Warm up… là icon khi không phải bài tập của sách; bước Apply mà trùng Task của sách thì Task đó mang số. Lý do: quy ước C7.
- **T11.** Bố cục không khóa khi trình chiếu; ảnh có chú thích tùy chọn (đã nêu, chủ sản phẩm chưa phản đối).
- **T12.** Ghim cạnh tự chuyển thành khung nổi khi màn hẹp. Lý do: màn điện thoại không đủ chỗ chia đôi.
- **T13.** Gợi ý mẫu chỉ bằng luật, chạy trên máy. Lý do: C8; không gửi nội dung ra ngoài.
- **T14.** Thẻ chia 5 nhóm (kỹ năng, dạng bài, cấp, hành trình, tự do); thẻ mẫu có sẵn do app gán, thẻ tự do có gợi ý chống trùng. Lý do: thư viện lớn dần cần lọc nhanh.
- **T15.** Đầu ra của bộ nhận dạng là giá trị ô thay, qua hộp Điền, không chèn thẳng. Lý do: mốc 15 cắm bộ sinh AI vào mà không đổi schema.

---

## 13. Câu hỏi đã tự quyết (chủ sản phẩm kiểm lại khi mốc 10 xong)

Chủ sản phẩm giao tự quyết các đề xuất (19/11/2026); kiểm lại lúc nghiệm thu mốc. Mỗi mục ghi quyết định và cách đổi nếu không đồng ý.

| # | Quyết định đã áp dụng | Nếu không đồng ý thì |
|---|---|---|
| Q1 | Duyệt danh mục theo đề xuất trong [tài liệu danh mục](https://claude.ai/artifact/TTvJcGGfYRjRsYKbdLRqVi): giữ cả 57 mẫu cũ ("Giữ"); **ô thay cho 18 mẫu cũ** (7 Task, 5 Content Card, 6 Quiz Card) như tài liệu ghi; **8 mẫu mới** (3 slide, 3 đối tượng có khối nổi, 2 FreeQuiz); FreeQuiz **2 kiểu** (`pickOne`, `order`); **Block giữ 7 dạng** trong code, độ lệch với `SPEC.md` (9 dạng) ghi vào "Đề nghị sửa đặc tả", không sửa mã; thẻ cố định của mẫu có sẵn theo 5 nhóm ở mục 8.4, do app gán; **tên mẫu cũ giữ nguyên** (lẫn Anh – Việt), không đổi để khỏi lệch dữ liệu | Sửa danh mục mẫu, chỉ ảnh hưởng đợt 3 và 7 |
| Q2 | Mẫu của tôi có ô thay theo T5: app đề xuất, người dùng bỏ tích | Bỏ khỏi đợt 2 |
| Q3 | **Cả hai**: hộp "Điền nội dung" lúc chèn và mục "Nội dung mẫu" trong Panel của đối tượng gốc để sửa lại | Chỉ giữ hộp thoại; đợt 2 nhẹ hơn |
| Q4 | Course cũ: **tự gộp** tài nguyên trùng khi chuyển 9 → 10, báo số đã gộp ở thông báo mở bài | Gộp chỉ khi người dùng bấm |
| Q5 | **Giữ cả 20 dạng**; dạng 9, 12, 16 làm cuối đợt 7, cắt được nếu trễ (mục 10) | Cắt xuống 11 dạng dựng ngay |
| Q6 | Một Layer có **tối đa 4 Task chung** (mỗi cái một vai trò) | Giới hạn 1 |
| Q7 | "Chấp nhận câu này" lúc dạy: **để mốc sau** | — |
| Q8 | CSS của Task: **giữ cấm `url()`** ở mốc 10 | Cho `url(asset:…)` ở bản sau |
| Q9 | Các sửa app (con co theo Hình, kéo thả vào Hình, khung cắt ảnh thẻ Ghép, kéo thả cho `order`, bong bóng thoại): **mốc sau**, ghi "Đề nghị sửa đặc tả" | Thêm đợt riêng |
| Q10 | Task Card: **chủ sản phẩm chọn sau**; mốc 10 chỉ chừa `TaskData.card`; trò chơi bảng hai phía, hai thiết bị: mốc 16 | — |

**Quyết định kèm theo (tự quyết T1–T15, mục 12)** cũng chờ kiểm cùng lúc.
