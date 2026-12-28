# ai-log.md

> Ghi chú: gói bài tập không kèm `templates/ai-log.md` để sao chép (đã kiểm tra, không
> tồn tại thư mục `templates/` trong `ex04.zip`). File này được soạn thủ công theo đúng
> tinh thần đề bài (ghi lại các lần giao việc cho AI và kết quả). Nếu khóa học có mẫu
> chính thức khác, hãy đối chiếu và chỉnh lại cấu trúc cho khớp trước khi nộp.

## 1. Công cụ AI sử dụng
Claude (trợ lý AI, qua giao diện chat của Anthropic), thao tác trực tiếp trên mã nguồn
và chạy test trong môi trường sandbox có sẵn Node.js 22.

## 2. Nhiệm vụ giao cho agent & kết quả

### Nhiệm vụ 1 — Lập bảng đối chiếu đặc tả ↔ test
- **Giao việc:** đọc `docs/specs/weekly-booking.md` (mục 4, 5) và toàn bộ
  `tests/booking-basics.test.js`, lập bảng mỗi tiêu chí/trường hợp biên ứng với test nào.
- **Kết quả:** bảng ở `answers.md` mục 1, liệt kê 17 dòng, trong đó xác định 7 dòng
  "chưa canh", 4 dòng "canh một phần", 4 dòng "có canh", 2 dòng ngoài phạm vi test API.
- **Người kiểm tra lại:** đã tự mở trực tiếp 3 test (dòng 33-45, 47-54 trong file test)
  để xác nhận agent đọc đúng, không suy diễn sai từ tên test — ghi chú ở đầu mục 1 của
  `answers.md`.

### Nhiệm vụ 2 — Chọn 3 chỗ đáng lo nhất
- **Giao việc:** từ danh sách "chưa canh"/"canh một phần", chọn 3 chỗ rủi ro cao nhất.
- **Kết quả:** chọn (A) hủy "các buổi còn lại" (`scope: 'following'`), (B) đặt "các tuần
  còn trống" (`skipConflicts: true`), (C) cộng ngày qua ranh giới tháng/năm. Lý do chọn
  ghi ở `answers.md` mục 2.

### Nhiệm vụ 3 — Làm hỏng từng chỗ, chạy test, trả code
- **Giao việc:** với mỗi chỗ A/B/C, sửa code để cài một lỗi hợp lý, chạy
  `npm test`, xác nhận bộ test gốc (8 test) vẫn xanh, rồi `git checkout -- <file>`
  trả code nguyên trạng.
- **Kết quả:**
  - A: đổi `date >= ?` thành `date > ?` ở hai câu SQL hủy hàng loạt (`server/index.js`)
    → 8/8 test gốc vẫn xanh (`evidence/01-mutationA-still-green.txt`).
  - B: khi `skipConflicts: true`, chèn `candidateDates` (toàn bộ, kể cả ngày trùng) thay
    vì `availableDates` → 8/8 vẫn xanh (`evidence/02-mutationB-still-green.txt`).
  - C: bỏ `Date.UTC` khi cộng ngày, nối chuỗi số ngày thủ công (`src/date.js`) → 8/8 vẫn
    xanh (`evidence/03-mutationC-still-green.txt`).
  - Sau mỗi lần: `git status` xác nhận code đã về lại baseline trước khi sang bước kế.

### Nhiệm vụ 4 — Viết test cho 3 chỗ đó (không sửa code), làm hỏng lại để xác nhận đỏ
- **Giao việc:** thêm test mới cho đúng 3 chỗ A/B/C, không đụng `server/` hay `src/`;
  sau đó bật lại từng lỗi một để xác nhận test mới báo đỏ.
- **Kết quả:**
  - Thêm `tests/weekly-booking-gaps.test.js` (7 test: 3 cho A, 1 cho B, 2 cho C — mục C
    có 2 test vì kiểm cả trường hợp qua năm và qua tháng 30 ngày).
  - Chạy với code đúng: 14/14 xanh (`evidence/04-new-tests-green-with-correct-code.txt`).
  - Bật lại lỗi A: 3 test gap-A báo đỏ, các test khác vẫn xanh
    (`evidence/05-mutationA-red-with-new-tests.txt`).
  - Bật lại lỗi B: 1 test gap-B báo đỏ, phát hiện tạo dư bản ghi trùng ngày
    (`evidence/06-mutationB-red-with-new-tests.txt`).
  - Bật lại lỗi C: 2 test gap-C báo đỏ, lộ ngày sai định dạng kiểu `2100-04-34`
    (`evidence/07-mutationC-red-with-new-tests.txt`).
  - Trả code về baseline sau mỗi lần; xác nhận `git status` sạch phần `server/` và
    `src/` ở trạng thái nộp bài cuối cùng.

## 3. Giới hạn / việc chưa làm được bằng AI trong môi trường này
- Không có trình duyệt/giao diện đồ họa trong môi trường chạy, nên **không có ảnh chụp
  màn hình thật** của ứng dụng web (ví dụ bấm nút trên UI, hộp thoại xác nhận). Thư mục
  `evidence/` chỉ chứa log văn bản của `npm test`. Bạn cần tự mở ứng dụng
  (`npm run dev` / `npm run build && npm start`) và chụp màn hình các tiêu chí ở mục 5
  của đặc tả (đặc biệt 5.4, 5.7 — thuộc giao diện, không kiểm được qua test API) trước
  khi nộp, nếu đề bài yêu cầu bằng chứng hình ảnh.
- Repo chỉ được chuẩn bị cục bộ (`git init` + 1 commit nền), **chưa được đẩy lên
  GitHub** — AI không có quyền truy cập tài khoản GitHub của bạn để tạo repo/push thay
  bạn. Bạn cần tự tạo repo trên GitHub rồi `git remote add origin <url> && git push`.
