# Bước 11: chuẩn hóa UI/UX Link và HTML (đề xuất, chờ duyệt)

Lập 02/12/2026 từ app `0.12.139`. **Đã duyệt cả 3 điểm ở mục 4 và đã code (`0.12.140`)**; kết quả ở `LICH-SU.md` "Đợt 0.12.140". Đã đọc: `SPEC.md` §11.6, §11.8; `KE-HOACH-CHUAN-UX.md`, `KE-HOACH-BUOC-10.md`, `BAN-GIAO-CHUAN-UX.md`; mã `draftKit.ts`, `libDraft.ts`, `libItems.ts` (`libItemCreate`, `libItemPatch`), `ResourceEdit.tsx` (dòng 770–850), `CreateDialog.tsx`, `HtmlAddDialog.tsx`, `ResourceInfo.tsx`.

## 1. Phạm vi đã chốt (02/12/2026)
1. Cả ba loại ở bảng kế hoạch: **Link**, **HTML**, **Storyline**. Trong mã, HTML và Storyline là **một loại** (`kind = 'storyline'`): gói zip, một tệp `.html` lẻ, hoặc trang dán link. Vậy thực chất có **hai loại mã** (`link`, `storyline`), ba cách nhập.
2. **Không vẽ bản phác mới.** Làm gọn như bước 10: dùng khung chung (`khung-chung.html`), chỉ tên, thông tin, "Đổi tệp".
3. **Làm theo cách Audio:** tự lưu vào bản đang sửa, "Thoát" áp dụng, kiểm phiên bản, trạng thái lưu, hai thẻ, hoàn tác. Thêm `link` và `storyline` vào `DRAFT_KINDS`.

## 2. Hiện trạng đo được
| Chỗ | Thấy gì |
|---|---|
| Màn sửa | Một biểu mẫu `ResourceEdit.tsx`: Tên, Địa chỉ link, Mô tả, Tag, nút "Lưu". Link và Storyline **không** có thẻ "Tệp" (dòng 793) |
| Storyline | Ghi chú "Đổi gói: mục Hệ thống dùng Tải gói mới…; mục khác tải lại thành mục mới". Gói tệp của mục thường **không đổi được** (`libItemPatch` dòng 376) |
| Link, Storyline dạng link | Chỉ có `url`, **không có `file`** |
| Bản đang sửa (máy chủ) | `libDraft.ts` giả định mục có **một tệp chính** (`draftItem` đòi `row.file`; `Draft` chỉ có `title`, `file`, `interactive`) |
| Tạo mới | "+ Tạo" nhóm "Từ link, gói" đã có; `fresh: usesDraft(kind)` sẵn, nên tạo xong sẽ vào thẳng màn sửa khi loại được chuyển |
| Khóa để sửa | Link, tệp của mục đang chia sẻ: "khóa lại rồi sửa" (`libItemPatch` dòng 378) |

## 3. Việc làm (một lần "code", `0.12.140`)
**Mở rộng bản đang sửa cho mục không có tệp chính**
- `Draft` thêm `url` (Link, Storyline dạng link) và `pack` (Storyline gói: `files`, `entry`, `size`). `draftItem` không đòi `row.file` với hai loại này.
- `libDraftApply`: áp `url` hoặc `pack`; Storyline gói đổi tệp thì cấp mã chiếu mới (`token`), tệp cũ giữ 24 giờ (`nextPrev`, `filesOf` mở cho tệp của gói).
- Kiểm: Link, Storyline phải có `http(s)://` (`readUrl`); gói qua `readPack`; mục chưa đủ (Link trống) nhận ở bản đang sửa, **không áp dụng được** như ảnh chưa có tệp.
- `checkDraftData`, `DRAFT_KINDS` thêm hai loại. Không cần đổi cột D1 (cột `draft` kiểu chữ đã chứa được); không cần migration mới (cần xác nhận khi code).

**Màn sửa (theo bước 10: thanh đầu + giữ phần còn lại)**
- Thanh đầu: `Thoát | Thư viện › Của tôi › tên`; tên sửa ngay ở đó; bên phải trạng thái lưu, Hoàn tác, Làm lại, **Xem thử**, số phiên bản.
- Thân màn: thẻ Thông tin (Địa chỉ link cho Link và Storyline dạng link; mô tả, tag). "Đổi tệp…" cho Storyline gói (mở lại hộp chọn zip / `.html`, hỏi trước). Bỏ nút "Lưu", bỏ ghi chú "tải lại thành mục mới".
- "Xem thử": mở trang, gói như người học thấy (Storyline dùng đường chiếu cô lập có sẵn; Link mở tab mới).
- Mục đang chia sẻ sửa được, **không cần khóa**; bản đang dùng đổi khi "Thoát" (đúng §11.8).
- Màn xem chung (bước 3) đã hiện Link, Storyline? Kiểm khi code; nếu chưa, hiện panel Thông tin · Chia sẻ · Nơi dùng như Audio.

**Không đổi:** đường chiếu Storyline, `HtmlAddDialog`, kiểm duyệt, nhân bản, chia sẻ.

## 4. Còn cần bạn chốt
1. **"Đổi tệp" cho gói HTML của mục thường:** hiện không được (phải tải lại thành mục mới). Đề xuất **cho đổi** như Audio, vì đặc tả ghi "Đổi tệp"; mục đã chia sẻ cho người học xem được vẫn giữ link cũ nhờ bản đang dùng đến khi "Thoát". Có đồng ý không?
2. **Mô tả, tag của Link, Storyline** (hiện sửa trong biểu mẫu): đề xuất nằm trong thẻ Thông tin và lưu **thẳng** (như Audio ở panel Thông tin), không vào bản đang sửa; chỉ tên, link, gói vào bản đang sửa. Cần đối chiếu mã Audio khi code.
3. **Link chưa đủ** (để trống) khi vừa tạo: "Thoát" mà không có link thì xóa bài mới (như "Bỏ" bài mới) sau khi hỏi. Có đồng ý?

## 5. Rủi ro và kiểm
| Rủi ro | Cách giảm |
|---|---|
| `libDraft.ts` viết cho loại có một tệp; thêm loại không tệp dễ gãy | Tách rõ nhánh `url` / `pack`; test máy chủ cho áp dụng, bỏ, kiểm phiên bản, hai thẻ |
| Đổi gói làm mất đường chiếu cũ giữa chừng | Đổi `token` chỉ khi áp dụng; tệp cũ giữ 24 giờ |
| Mục Hệ thống: luồng "Tải gói mới thay thế" (KD-9) hiện có | Giữ nguyên, không đụng |
| Dữ liệu cũ | Mục cũ không có bản đang sửa, mở bình thường |

**Kiểm:** viết test máy chủ (draft cho `link`, `storyline`) và test trình duyệt mới cho hai loại (hiện chưa có tệp e2e riêng; `storyline.test.ts` chỉ kiểm logic). Đối chiếu `khung-chung.html` (thanh đầu, trạng thái lưu). Xem tay: tạo Link, tạo HTML từ zip, `.html` lẻ, link dán; "Đổi tệp"; mất mạng; hai thẻ; mục đang chia sẻ. Nghiệm thu theo "Một loại coi là đã chuyển khi" (§11.8).
