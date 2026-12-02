# Bàn giao: đồng bộ UI/UX mọi tài nguyên (SPEC §11.8)

Cho phiên mới. Viết khi đóng phiên 01/12/2026, app `0.12.121`. Đặc tả thắng mọi tài liệu và bản phác.

## 1. Đích (lời người dùng)
"Triển khai đồng bộ UI UX cho tất cả các tài nguyên thuộc app theo bản phác thảo chuẩn Audio": người mới được hướng dẫn một lần là làm được với cả 9 loại. Đặc tả rút từ loại mẫu phải **phổ quát**, phần riêng để ở mục của loại.

## 2. Đọc theo thứ tự
1. `TRANG-THAI.md`, rồi tệp này.
2. [KE-HOACH-CHUAN-UX.md](KE-HOACH-CHUAN-UX.md): 13 bước, 6 quyết định đã duyệt.
3. `SPEC.md` §11.8 (mọi mục con `#### Vận hành…`, `#### Khối dùng chung…`, "Khai báo theo loại", "còn mở") và §11.7 "Audio: theo §11.8"; §9.2, §8.8 khi sửa UI, xóa.
4. Bản phác (mục 4).
5. Khi cần chi tiết: `KE-HOACH-BUOC-1-2.md`, `KE-HOACH-BUOC-3.md`; `LICH-SU.md` các mục ngày 01/12/2026.

## 3. Đang ở đâu
| Bước | Việc | Trạng thái |
|---|---|---|
| 1 | Lưu bản đang sửa ở máy chủ, vá PDF | `0.12.117`, **đã duyệt** |
| 2 | Audio tự lưu, "Thoát" áp dụng (bố cục cũ) | `0.12.118`, **đã duyệt** |
| 3 | Thanh đầu; màn xem Audio; "+ Tạo", bài mới, "Dùng cho buổi", "+ Thêm tài nguyên" | `0.12.119`–`.121`, đạt mức 3, đã gộp `main`; **chờ người dùng xem tay và duyệt** |
| 4 | Khung 1920 × 1080 cho dạy, Xem thử, Toàn màn hình | **chưa lập kế hoạch** (việc kế) |
| 5 | Màn sửa Audio mới | `0.12.125`–`.128`, đạt mức 3, gộp `main`; người dùng xem tay "ok rồi" (01/12/2026) |
| 6 | Video | `.129`–`.132` (kèm chỉnh Audio), đã code; **chờ xem tay, duyệt** |
| 7 | Hình ảnh | `.133`–`.137` theo `KE-HOACH-BUOC-7.md`, đã code, **đạt mức 3** (02/12/2026), gộp `main` cục bộ; **chờ xem tay, duyệt**. Biên bản: `BAN-GIAO-BUOC-7.md` |
| 9, 10 | Reading `.138`, PDF `.139` (phạm vi hẹp) | đã code; chờ test mức 3, xem tay |
| 11 | Link, HTML | `.140` theo `KE-HOACH-BUOC-11.md`, đã code (không vẽ bản phác mới); test viết chưa chạy; chờ xem tay |
| 8, 12 | Map tour, Bài soạn | chưa; mỗi loại: bản phác → duyệt → kế hoạch → "code" |
| 13 | Nghiệm thu chung | chưa |

**Trình tự mỗi bước:** viết `docs/KE-HOACH-BUOC-<n>.md` (đề xuất, điểm cần quyết) → người dùng duyệt → "code" → đối chiếu bản phác → đề xuất 3 mức test → chạy khi được lệnh → xem tay → duyệt.

## 4. Bản phác
| Tệp | Dùng cho | Ghi chú |
|---|---|---|
| `docs/ban-phac/chuan-ux/khung-chung.html` | **Chuẩn** của §11.8, mọi bước | Một tệp HTML, mở bằng trình duyệt. Người dùng đã duyệt phần đã vẽ |
| `docs/ban-phac/chuan-ux/video.html` | Màn sửa Video, bước 6 | Chờ duyệt (lần 2: màn sửa hai cột, "Xem thử" khung mới). Một tệp, mở bằng trình duyệt |
| `docs/ban-phac/chuan-ux/hinh-anh.html` | Hình ảnh, bước 7 | Đã duyệt 02/12/2026. Một tệp, mở bằng trình duyệt; bản đồ, tải tệp, AI giả lập |
| `docs/ban-phac/chuan-ux/reading.html` | Reading, bước 9 | Đã code `0.12.138`; chờ xem tay. Một tệp, mở bằng trình duyệt |
| `docs/ban-phac/chuan-ux/pdf.html` | PDF, bước 10 (phạm vi hẹp: vào màn, thanh đầu, trạng thái lưu) | Đã code `0.12.139`; chưa chụp đối chiếu. Một tệp, mở bằng trình duyệt |
| `docs/ban-phac/chuan-ux/pdf-chuan.html` | Chỉ tham khảo thảo luận đầu | Bản nháp, **không phải chuẩn**; ghi chép đi kèm: `CHUAN-UX-TAI-NGUYEN.md` (có bảng icon quick menu) |

```powershell
Start-Process docs\ban-phac\chuan-ux\khung-chung.html
```

**Cách dùng `khung-chung.html`:** thanh vàng trên cùng (không thuộc app) chọn mở từ Thư viện hay Buổi học, chọn loại, giả mất mạng, nơi khác vừa sửa, thẻ khác, đóng ngang, chưa có khóa AI.

| Phần cần xem | Hàm trong tệp |
|---|---|
| Bước 4 (khung hiển thị, bố cục, "Từng câu", hàng chân) | `facts`, `layout`, `menu`, `bar`, `quizBox`, `content`, `work`, `fitFrames`, `frameClick` |
| Bước 5 (sửa trên khung, chọn hai chiều, quick menu, panel) | `scriptEdit`, `quizEdit`, `quick`, `placeQuick`, `select`, `follow`, `cover`, `audioPanel`, `panelEdit` |
| Đã code (bước 3) | `head`, `panelView`, `createMenu`, `picker`, `useFor`, `leave` |

Đã vẽ đầy đủ trên **Audio**; loại khác chỉ có thẻ panel ở mức đề xuất. **Chưa vẽ:** Ảnh tương tác, HTML, Link, bài app, kéo thả, chế độ tối, cảm ứng. Bản phác riêng đã duyệt trước đây của từng loại (SPEC §11.7 dẫn tới) vẫn đúng cho phần riêng của loại; §11.8 thắng khi loại chuyển sang.

## 5. Bản đồ mã (bước 1–3)
| Việc | Tệp |
|---|---|
| Loại đã chuyển: `DRAFT_KINDS` (`audio`, `video`, `image`, `link`, `storyline`), `usesDraft`, `isWebKind` | `src/core/draftKit.ts` |
| Link, HTML (bước 11): màn sửa, xem, bản đang sửa có `url`, `pack` | `WebEdit.tsx`, `WebEditor.tsx`, `WebPreview.tsx`, `WebStage.tsx`, `webDraft.ts`; `libDraft.ts` |
| Bản đang sửa, áp dụng, bỏ; bài mới | `server/src/v1/libDraft.ts`, `library.ts` (`notFresh`), `libItems.ts`; `sys/0020`, `sys/0021` |
| Thanh đầu, đường dẫn | `src/app/ScreenHead.tsx`, `libPlace.ts`, `useLibPlace.ts` |
| Màn xem | `ResourceView.tsx`, `resourceText.ts`; `src/player/Player.tsx` (`inline`) |
| Màn sửa Audio (bước 5) | `AudioEdit.tsx` (lưu, rời màn), `AudioEditor.tsx`, `useAudioWork.ts`, `AudioStageEdit.tsx`, `AudioPanel.tsx`, `audioOps.ts`; dùng chung cho loại sau: `EditShell.tsx`, `QuickBar.tsx`, `PictureEdit.tsx`, `lecture/frame/edit/` |
| Tạo, bộ chọn, buổi | `CreateDialog.tsx`, `newItem.ts`, `ResourcePicker.tsx`, `SessionContent.tsx`, `SessionPanel.tsx`, `UseForSession.tsx` |
| Khung Audio khi dạy (**bước 4 đụng tới**) | `src/lecture/frame/audioFrame.ts`, `FrameMenu.tsx`, `src/player/` |

Thêm một loại vào `DRAFT_KINDS` kéo theo: tự lưu, màn xem mới, ẩn "Xem", "+ Tạo" vào thẳng màn sửa. Màn sửa và đường `/draft` của loại đó phải có trước.

## 6. Còn khác bản phác hoặc đặc tả
- Thư viện, Trang buổi giữ thanh trên và thanh bên; Trang buổi vẫn là hộp giữa màn.
- Hộp dùng nút "Đóng" thay dấu ×; bộ chọn giữ bố cục cũ, nút "Thêm N mục"; hộp tạo trong bộ chọn không có nhóm "Soạn trong app".
- "Toàn màn hình" mở màn dạy cũ (bước 4). Màn sửa Audio còn bố cục cũ (bước 5).
- Quiz còn cố định 4 đáp án (`checkQuiz`, `OPTION_COUNT`); đặc tả cho 2–4, làm ở bước 5.

## 7. Chờ duyệt (đều ghi ở `LICH-SU.md`)
- **Tự quyết** của đợt `0.12.119`, `.120`, `.121`.
- **Tự quyết** mục "Duyệt mục 1 và đặt khung sát trên" (2 điểm).
- **Đề nghị sửa đặc tả** chưa vào `SPEC.md`, ở các mục: "Duyệt kế hoạch đợt A1" (tức bước 1), "Duyệt kế hoạch chuẩn UX, mục 2–6", "Duyệt mục 1 và đặt khung sát trên" (trả lời luôn mục "còn mở" về màn xem rộng 1024), "Duyệt kế hoạch bước 3".
- Tiêu đề §11.8 còn ghi "chưa code".

## 8. Chưa kiểm
Test mức 3 đạt (`LICH-SU.md` "Test mức 3 của 0.12.121"). Chưa xem bằng mắt: thanh đầu ở màn sửa Reading, Map tour, Ảnh, Video, PDF; tab "Chia sẻ"; chế độ tối; bộ chọn khi mất mạng; hủy khi đang tải; "Bỏ" bài mới; kéo thả vào thư mục trên đường dẫn; Esc ở màn xem. Chưa nghe báo xem tay: mất mạng thật, mở hai nơi. `sys/0020`, `sys/0021`: **sao lưu trước khi lên dữ liệu thật**.

## 9. Chạy trong worktree (Windows)
- Cổng 5173 / 8787 là của người dùng. Xem tay: 5273 / 8987; e2e: 4173 / 8887 (`CHUP-CHAM-LAI-UI.md`). Test máy chủ, trình duyệt chạy nền.
- Người dùng gọi việc bằng **số bước thường**; đừng đặt mã kiểu N1, A1a.
