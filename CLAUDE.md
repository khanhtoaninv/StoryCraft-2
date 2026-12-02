# StoryCraft

## Quy trình phiên
Bốn lệnh của người dùng: **mở phiên**, **code**, **chạy test**, **đóng phiên**. Ngoài lệnh "code", mọi việc là thảo luận và thu thập vấn đề.

### 1. Mở phiên (khi người dùng ra lệnh mở phiên)
Mục tiêu: mở phiên rẻ nhất có thể. Mỗi lượt gọi công cụ gửi lại toàn bộ ngữ cảnh nên **gộp tối đa vào một lượt**; không nạp thêm công cụ, không đọc tệp lớn.
1. **Một lượt duy nhất, chạy song song:** đọc `docs/TRANG-THAI.md` (tệp duy nhất bắt buộc đọc; không đọc `docs/nhat-ky/LICH-SU.md`), `git status`, `git log -10 --oneline`. Lệch với nhật ký thì báo người dùng.
2. **Không đọc** `SPEC.md`, `KE-HOACH-DUNG.md`, `KIEN-TRUC.md`, các tệp `BAN-GIAO-*` khi mở phiên; chỉ đọc khi làm việc cụ thể (cách đọc đặc tả: mục "Đọc đặc tả").
3. **Đợt dùng thử theo đối tượng:** không tự kiểm khi mở phiên (không gọi Claude Docs). Chỉ khi người dùng nói "kiểm ý kiến" hoặc "đồng bộ": so rev doc gốc với `sinceRev` trong `TRANG-THAI.md`, rồi đọc `docs/Y-KIEN-DUNG-THU.md` phần chênh lệch từ `sinceRev` (ý kiến mới và phần "Kiểm tra lại các điều chỉnh đã code"). Không tạo lại doc, không ghi đè dòng Ý kiến của người dùng. Chỉ chép vào bản chụp khi người dùng nói "đồng bộ".
4. Tóm tắt 3–4 dòng: mốc hiện tại, việc đã làm gần nhất, **việc dở dang**, việc chờ người dùng duyệt. Chưa code.

### 2. Code (chỉ khi người dùng ra lệnh)
- Chưa có lệnh "code" thì **không viết / sửa mã**: chỉ thảo luận, hỏi, thu thập và ghi lại vấn đề.
- Sửa tài liệu thảo luận (nhật ký, ghi chú) không tính là code, nhưng không tự sửa `SPEC.md` (xem mục Ghi nhận).
- Khi có lệnh: làm đúng phạm vi người dùng nêu, theo các nguyên tắc bên dưới.
- **Sau mỗi lần code, tăng số phiên bản** theo mục "Phiên bản" bên dưới (trong cùng commit với mã).
- **Code xong thì dừng, chưa chạy test.** Chỉ chạy bộ kiểm (đơn vị, trình duyệt, hồi quy) khi người dùng ra lệnh "chạy test". Trước đó được phép viết tệp kiểm nhưng không chạy; có thể chạy build / typecheck / lint nếu cần để mã biên dịch được, và phải nói rõ là chưa chạy test.
- **Sau mỗi lần code, đề xuất test theo cả ba mức** (mục "Mức test") rồi chờ người dùng chọn.

### 3. Đóng phiên (khi người dùng ra lệnh đóng phiên)
1. **Cập nhật tài liệu** để phiên mới nắm được toàn bộ: mọi nội dung đã thảo luận và đã làm trong phiên được ghi vào đúng tệp liên quan:
   - `docs/TRANG-THAI.md`: ghi đè toàn bộ (mốc, phiên bản, việc đã làm gần nhất, **việc dở dang** kèm bước kế tiếp, thảo luận chưa chốt, việc chờ duyệt, sinceRev). Giữ dưới 6 KB.
   - `docs/nhat-ky/LICH-SU.md`: thêm mục mới cho đợt đã làm (mục "Tự quyết", "Đề nghị sửa đặc tả", dòng lịch sử). Không đọc lại tệp này khi mở phiên.
   - Mục đã duyệt xong thì chuyển khỏi `TRANG-THAI.md` (chỉ để lại tham chiếu tới mục trong `LICH-SU.md`).
   - Quyết định / vấn đề thuộc đặc tả: ghi vào "Đề nghị sửa đặc tả" trong `LICH-SU.md` (không tự sửa `SPEC.md`).
   - Quy trình, quy ước làm việc: ghi vào `CLAUDE.md`.
2. Commit cục bộ (thông điệp theo mục Git).
3. **Đẩy git** lên nhánh phiên, rồi **gộp vào `main`** và đẩy `main`. Lệnh "đóng phiên" là sự cho phép đẩy và gộp; không cần hỏi lại. Gặp xung đột hoặc kiểm đỏ thì dừng và báo, không ép gộp.
4. Báo ngắn: đã ghi gì, commit nào, đã gộp `main` chưa, việc dở dang cho phiên sau.

## Đọc đặc tả
`SPEC.md` rất lớn: đọc đúng mục để đỡ tốn token, nhưng **chất lượng đứng trước tiết kiệm**.
- **Tra mục lục** (`grep -n "^#" docs/SPEC.md`), đọc theo khoảng dòng. Phần đã đọc còn trong phiên và tệp chưa đổi thì không đọc lại; bị nén mất chi tiết thì đọc lại.
- **Luôn đọc** quy tắc chung áp cho việc đang làm: mục 1; 8.8 khi có thao tác xóa; mục 9 khi sửa UI app; mục "chung" của tính năng (ví dụ "Reading: chung", "Cơ chế chung").
- **Dò chéo** trước khi code: tìm từ khóa của việc đó trong toàn `SPEC.md`, mở các mục có kết quả liên quan.
- **Theo tham chiếu:** gặp "§x.y" liên quan thì đọc mục đó.
- **Báo rõ:** kế hoạch code và báo cáo sau khi code liệt kê các mục đặc tả đã đọc.
- **Không đoán:** không chắc thì đọc thêm, kể cả cả khối lớn.
- **Đọc rộng** (cả chương liên quan; cả tệp khi bắt đầu mốc mới) khi đổi cấu trúc dữ liệu hoặc sửa phần dùng chung nhiều tính năng.
- Đặc tả viết thêm: mục con dài đặt tiêu đề `####`, không dùng dòng chữ đậm thay tiêu đề. Không lập bản tóm tắt đặc tả riêng.

## Nguyên tắc làm việc
- **Đặc tả là nguồn sự thật.** Không tự thêm tính năng ngoài đặc tả. Điều đặc tả chưa nói: chọn phương án đơn giản nhất, nhất quán với nguyên tắc ở `SPEC.md` mục 1, ghi vào `docs/nhat-ky/LICH-SU.md` mục "Tự quyết" (kèm lý do) và hỏi lại khi duyệt mốc.
- **Làm từng mốc.** Chỉ làm mốc người dùng chỉ định. Xong mốc thì dừng, báo kết quả và chờ duyệt; không tự sang mốc sau.
- **Nguồn duy nhất là các tài liệu trong repo này.** Chỉ làm việc trong repo này; không gắn thêm repo khác vào phiên.
- **Mọi thay đổi dữ liệu course đi qua hàm chỉnh sửa trung tâm** (`SPEC.md` 1.4). Không sửa thẳng dữ liệu.
- **UI của app** theo `SPEC.md` mục 9 và skill `.claude/skills/storycraft-soft-mono` (tham khảo thêm `ui-ux-pro-max`) (quy tắc của đặc tả thắng khi mâu thuẫn). **Giao diện bài giảng** chỉ lấy giá trị từ token theme; không mã màu / cỡ cứng trong thành phần bài giảng. Hai lớp không dùng chung token.
- **Mọi thao tác xóa phải hỏi xác nhận** (quy tắc đầy đủ ở `SPEC.md` 8.8).
- **Bám bản phác:** màn có bản phác đã duyệt (đặc tả dẫn tới) thì đọc tệp bản phác của màn đó trước khi code (`docs/ban-phac/`); code đúng bố cục, vị trí, nhãn, điều khiển. Code xong chụp từng màn, đối chiếu với bản phác, sửa chỗ lệch; không tự lệch, không bỏ sót phần đã vẽ. Cần lệch thì hỏi. Báo cáo nêu màn đã đối chiếu và chỗ còn khác.
- Dữ liệu course phải hợp lệ với `docs/schema/course.schema.json`; đổi cấu trúc dữ liệu thì cập nhật schema, tăng `formatVersion`, viết hàm chuyển cũ → mới, và ghi vào nhật ký.

## Phiên bản
- Số phiên bản nằm ở `version` trong `package.json`, dạng `0.<mốc>.<n>`: `<mốc>` là mốc đang làm, `<n>` là số lần lệnh "code" đã chạy trong mốc đó (bắt đầu từ 1; sang mốc mới thì `<n>` về 1).
- Mỗi lần code xong: tăng `version` đúng quy tắc trên, và **hiển thị số này trong app** (chữ nhỏ, ở thanh trên; theo `SPEC.md` mục 9 và skill `storycraft-soft-mono`) để người dùng đối chiếu bản đang chạy.
- Ghi số phiên bản vào dòng lịch sử của `docs/nhat-ky/LICH-SU.md`, vào dòng "Phiên bản app" của `docs/TRANG-THAI.md` (test `src/process.test.ts` kiểm hai chỗ khớp nhau), và dòng cuối của thông điệp commit (trước dòng `Test:`).
- Lệnh "chạy test" không đổi số phiên bản.

## Quy ước mã
- **Tên tệp không được trùng khi bỏ đuôi và hoa thường** (ví dụ `QuickMenu.tsx` và `quickMenu.ts`). Windows / macOS không phân biệt hoa thường nên import không đuôi trỏ nhầm tệp, app không chạy mà Linux / CI không thấy. `src/filenames.test.ts` kiểm điều này. Component đặt tên `PascalCase.tsx`, tệp logic đặt tên khác hẳn (ví dụ `quickLogic.ts`).

## Kiểm thử
- Mỗi mốc có tiêu chí nghiệm thu ở `KE-HOACH-DUNG.md`; viết kiểm tự động chạy trình duyệt thật cho từng tiêu chí.
- Sau khi code xong mốc: báo "đã code, chưa chạy test" và chờ lệnh "chạy test". Khi có lệnh: chạy bộ kiểm của mốc đó và bộ kiểm của các mốc trước (hồi quy). Báo kết quả thật (đạt N/N, lỗi ở đâu); không báo "xong" khi còn kiểm đỏ hoặc chưa chạy.
- Dữ liệu kiểm thử dùng `docs/vi-du/course-mau.json` và course dựng trong test.

### Mức test
| Mức | Gồm | Dùng khi |
|---|---|---|
| **1. Siêu nhanh** | Đơn vị (`npm test`) và máy chủ (`npm run test:server`) | Kiểm nhanh logic, quyền, chuyển dữ liệu |
| **2. Nhanh** | Mức 1 + các tệp test trình duyệt liên quan tới phần vừa sửa | Sau một đợt code |
| **3. Đầy đủ** | Đơn vị, máy chủ, toàn bộ trình duyệt (mốc đang làm và hồi quy các mốc trước) | Trước khi đẩy git, khi duyệt mốc |

- **Đề xuất sau khi code** nêu cho từng mức: gồm gì ở lần sửa này (mức 2 liệt kê tệp test trình duyệt), thời gian ước chừng, bắt được gì, không bắt được gì; kèm một mức nên chọn và lý do.
- "chạy test mức N": chạy đúng mức đó. "chạy test" không nêu mức: mức 3.
- Kết quả ghi rõ mức đã chạy, kể cả ở dòng `Test:` của commit (ví dụ `Test: đạt N/N (mức 2)`). Đạt mức 1 hoặc 2 không thay cho mức 3.
- Phần test tự động không kiểm được (hình thức, thao tác chưa có ca) thì nói rõ để người dùng xem tay.
- **Mọi test (đơn vị, máy chủ, trình duyệt; mọi mức) chạy ngầm** (`run_in_background`), ghi nhật ký ra tệp trong thư mục tạm của phiên; không chạy ở tiền cảnh, không thăm dò (chờ thông báo hoàn tất). Trong lúc chờ vẫn thảo luận và nhận việc mới.
- Test trình duyệt chạy trên cổng riêng (`docs/CHUP-CHAM-LAI-UI.md`), không dùng cổng 5173/8787.

## Ghi nhận
- Sau mỗi việc xong: ghi đè `docs/TRANG-THAI.md` (không chồng nội dung cũ); thêm mục và một dòng lịch sử vào `docs/nhat-ky/LICH-SU.md`.
- Thay đổi hành vi so với đặc tả: không tự sửa `SPEC.md`; ghi vào "Đề nghị sửa đặc tả" trong `LICH-SU.md` và chờ người dùng duyệt.
- `docs/NHAT-KY.md` chỉ là mục lục, không ghi thêm nội dung vào đó.

## Git
- Commit cục bộ khi xong việc, thông điệp ngắn, nêu mốc và nội dung. Dòng cuối thân commit: `Test: chưa chạy | đạt N/N | lỗi: <bộ>`. Commit trước khi người dùng ra lệnh chạy test thì ghi `Test: chưa chạy`.
- Chỉ đẩy git khi người dùng ra lệnh "đóng phiên" hoặc "đẩy git". Gộp `main` khi có một trong hai lệnh đó, hoặc lệnh "gộp main" (chỉ gộp fast-forward vào `main` cục bộ, không đẩy). Không git tag. Không commit tệp tạm (ảnh chụp, bộ nhớ đệm).

## Trả lời
Tiếng Việt, ngắn, nêu kết quả trước. Không dài dòng, không thuật ngữ thừa. Việc trong kế hoạch gọi bằng số bước thường (bước 1, 2, …), không đặt mã kiểu N1, A1a.
