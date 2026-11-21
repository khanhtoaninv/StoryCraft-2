# Trạng thái hiện tại

> Tệp duy nhất bắt buộc đọc khi mở phiên. Ghi đè khi đóng phiên. Giữ dưới 6 KB.
> Lịch sử đầy đủ: `docs/nhat-ky/LICH-SU.md` (tra bằng `grep -n "^## " docs/nhat-ky/LICH-SU.md`). Đặc tả: `docs/SPEC.md` (đọc theo mục). Các mốc: `docs/KE-HOACH-DUNG.md`.

## Bàn giao
- **Phiên bản app:** `0.10.26` (Quick menu phần Ảnh / Audio / Text trong card giống khối độc lập; icon ô số đặc / viền). **Đã chạy test:** đơn vị 709/710 (đỏ: `process.test.ts` quá 6 KB, đã rút `TRANG-THAI.md` xuống 5,8 KB, chạy lại 4/4); trình duyệt 614/616, 2 đỏ.
- **Mốc:** 0–9 xong. **Mốc 10:** đợt 1–24 đã code (`0.10.1`–`0.10.25`); còn chạy test `0.10.25`, kiểm tay, duyệt đóng mốc. `SPEC.md` **bản 2.6**.
- **Việc gần nhất (phiên 39, 21/11/2026):** `0.10.22`–`0.10.25` (header chung, cỡ chữ card, phóng Block cấp 2, phóng ảnh card / Quiz, nút Submit, header soạn cùng nền + tên Task Tiêu đề 1). Đã đẩy và gộp `main` (`baf20d2`). Chi tiết: `LICH-SU.md` "Đợt 0.10.25" … "0.10.22".

## Việc dở dang (bước kế tiếp)
0. **2 kiểm trình duyệt đỏ (chưa sửa, chờ lệnh "code"):** (a) `m10-anh-card.spec.ts:60` ca Quiz, ảnh đầu câu `.lc-pic[data-zoomimg="img"]` không hiện khi dạy dù đã bật `parts.img` (ảnh đáp án đã qua); (b) `m10-header-co-chu.spec.ts:90` ca soạn, không thấy `lesson-header` trong canvas (có thể trình soạn chưa hiện layer bài học sau `newStyle`: sai giả định của kiểm, chưa xác minh). Kiểm mới `m10-quick-card.spec.ts` đạt (lệnh "chạy test"): sửa `card.css` (`#000`), `e2e/m10-anh-card.spec.ts` (bật phần ảnh đầu câu), kiểm mới ca soạn trong `m10-header-co-chu`. Rồi xem tay header, nút phóng, ảnh card, nút Submit.
1. Kiểm `sync.test.ts` #4 đo ~0,2 ms nên đôi khi vượt 20 %: dao động, không phải lỗi.
2. **Xem tay:** header (soạn + dạy, không lớp mờ), nút Aa, nút phóng Block cấp 2, ảnh card / Quiz, cỡ chữ card, nút Submit; Panel "Chữ" (Mật độ, Chuẩn hóa chữ); mẫu Task mới.
3. Còn chưa làm (ghi ở `LUAT-THIET-KE.md` §1): ô Đúng-Sai lớn theo khối, nút loa chế độ 2, Note / Script đo mật độ, đo chiều cao chữ x thật.
4. **Xem tay `0.10.19`–`0.10.20`**, Soft Mono, kiểm tay `0.10.3`–`0.10.13`, kiểm tay B rồi duyệt đóng mốc 10.
5. Hạn chế 0.7.32: kéo thả con trong cây vào Hình chưa có; con không co theo cỡ Hình.

## Chờ duyệt (mục trong `LICH-SU.md`)
- **Đợt 0.10.25** (phiên 39): không tự quyết mới; header soạn dùng thanh header trong suốt.
- **Đợt 0.10.24** (phiên 39): 5 tự quyết (Task chung chỉ tên; ảnh thẻ ghép là ảnh đáp án; đổi Task khi khung phóng mở; `:where` cho nút Quiz; ngưỡng Panel).
- **Đợt 0.10.23** (phiên 39): 1 tự quyết (nút phóng to che nội dung khi Block nhỏ).
- **Đợt 0.10.22** (phiên 39): 10 tự quyết mới khi code; đề nghị sửa đặc tả §3, §6.11, §6.12, §7.5, card.
- **Đợt 0.10.21** (phiên 38): 10 tự quyết (một số bản; đo bằng bản vẽ ẩn; layer nền tính là layer thường; mẫu tự chuẩn hóa khi chèn không hỏi; trang tự do không đổi; A− / A+ = mật độ ±3 bậc; khung Link giữ px; Note không đo mật độ; Quiz Card tràn → báo tràn; điều kiểm 7 thay bằng `font-size-adjust`).
- **Đợt 0.10.20** (phiên 38): 9 tự quyết (một số bản cho 3 đợt; không tăng `version` theme; kích hoạt course cũ bằng chọn cỡ gốc; dòng "cỡ chữ cũ" ở menu thay Panel course; `scale` 1,5 = × 1; Text chèn mới mang vai trò Thân; "Về theme" giữ vai trò; bỏ luật đồng bộ cỡ khi dùng thang mới; mặt Flashcard / ô ảnh để đợt 17).
- **Đợt 0.10.19** (phiên 37): 12 tự quyết; đề nghị sửa đặc tả §8.9, §11.2, §11.4, §12.3 (xem `LICH-SU.md`).
- **Đã duyệt (phiên 37):** theme Soft Mono, đợt `0.10.12`–`0.10.13` (đã áp `SPEC.md` bản 2.5).
- **Còn chờ:** đề nghị sửa đặc tả §11.4 (ẩn mẫu), §6.6 (dạng trình bày) của `0.10.11` chưa tách duyệt (đã ghi vào bản 2.5 gọn); `0.10.2`–`0.10.11`.
- **Đợt 0.10.2–0.10.11** (phiên 29–32): xem các mục "Đợt 0.10.x" trong `LICH-SU.md`.
- **Kế hoạch mốc 10** `docs/DE-XUAT-KE-HOACH-MOC-10.md` bản 2: Q1–Q10 tự quyết theo đề xuất; kiểm lại khi mốc 10 xong.
- **Quy trình kiểm (phiên 30, chưa duyệt):** "chạy test" chỉ chạy kiểm của mốc hiện tại; hồi quy toàn bộ ở "đóng phiên" / "đẩy git".

## Thảo luận chưa chốt
- Bộ kiểu nền / viền / bóng (hoãn); Take note chèn ảnh; chế độ đọc (bậc 2).
- FreeQuiz chưa làm: kéo từ vào ô trống; đảo vị trí giữa các câu.
- Đồng hồ: đưa vào công cụ Trình chiếu (chưa có).
- Gợi ý từng câu (bấm gợi ý của một câu mở Task chung và tô chỗ đó): mới có tô cả Task.
- Game: bàn ở mốc 16. Worksheet là repo riêng, bàn sau.

## Đợt dùng thử theo đối tượng
- sinceRev: 5675 (doc gốc `QU5p2pjJRR5U6N1PaQxXyr`, link `https://claude.ai/artifact/QU5p2pjJRR5U6N1PaQxXyr`)
- Checklist: `Fj36KZwdsp5pqiPnWZwAwm` rev 2174
- Đồng bộ gần nhất: lần 11 (17/11/2026), xem `docs/Y-KIEN-DUNG-THU.md`.
- Mở phiên: so rev hiện tại với sinceRev. Không đổi thì bỏ qua. Có đổi thì chỉ đọc phần chênh lệch. Đồng bộ chỉ khi người dùng nói "đồng bộ".
- Phiên 36–37: chưa so rev (chưa đọc doc gốc). Kết quả kiểm tay đợt 8–10 (A1–A15, B1–B7 đạt) đã đồng bộ vào `docs/KIEM-TAY-DOT-8-10.md`.

## Git
- Phiên 38: nhánh `claude/pensive-mayer-8o1oht`; mọi việc (`0.10.20`, `0.10.21`, kết quả test) đã đẩy và gộp `main` lúc đóng phiên.
- Phiên 37: nhánh `claude/youthful-bardeen-5jrii8`. Mọi việc (SPEC bản 2.5, `0.10.19` đợt 11–13, sửa 3 kiểm) đã đẩy và gộp `main` lúc đóng phiên.
