# Bộ test xanh nhưng bỏ trống ba chỗ — Bảng đối chiếu & phân tích

## 1. Bảng đối chiếu (đặc tả ↔ test)

Nguồn đối chiếu: `docs/specs/weekly-booking.md` mục 4 (Các trường hợp biên) và mục 5
(Tiêu chí nghiệm thu). Test hiện có: `tests/booking-basics.test.js` (8 test, đều xanh
trước khi can thiệp — xem `evidence/00-baseline-green.txt`).

Đã mở từng dòng test trong `booking-basics.test.js` để đối chiếu trực tiếp (không suy
diễn từ tên test), đặc biệt 3 dòng: test "chuỗi lặp trùng một tuần…" (dòng 33-39, chỉ
phủ nhánh *không* `skipConflicts`), test "đặt lặp 3 tuần…" (dòng 41-45, ngày không
băng qua ranh giới tháng/năm), và test "hủy lịch chỉ đổi trạng thái…" (dòng 47-54, chỉ
gọi `scope: 'single'`, chưa từng gọi `scope: 'following'`).

| # | Mục đặc tả | Nội dung | Test tương ứng | Trạng thái |
|---|---|---|---|---|
| 1 | 4.1 | Số tuần lặp ngoài `[2,12]` hoặc không nguyên → lỗi hợp lệ hóa | *(không có)* | ❌ Chưa canh |
| 2 | 4.2 | Thiếu nội dung / `Từ >= Đến` / ngày không hợp lệ → chặn sớm | `giờ kết thúc không sau giờ bắt đầu thì bị từ chối` (chỉ phủ `Từ >= Đến`, luồng đơn) | ⚠️ Canh một phần |
| 3 | 4.3 | Buổi trùng là buổi **đã hủy** trước đó → tuần đó coi là trống | *(không có)* | ❌ Chưa canh |
| 4 | 4.4 | Hủy "các buổi còn lại" khi có buổi phía sau đã hủy lẻ trước → không lỗi | *(không có)* | ❌ Chưa canh |
| 5 | 4.5 | Hủy "các buổi còn lại" ở buổi **cuối** chuỗi → chỉ buổi cuối đổi | *(không có)* | ❌ Chưa canh |
| 6 | 4.6 | Cộng 7 ngày qua ranh giới tháng/năm | `đặt lặp 3 tuần tạo đúng 3 buổi…` (nhưng dữ liệu test không băng qua tháng/năm) | ⚠️ Canh tên, không canh nội dung |
| 7 | 4.7 | Chỉ còn 1 tuần trống sau khi bỏ qua tuần trùng vẫn tạo thành công | *(không có)* | ❌ Chưa canh |
| 8 | 4.8 | UI không tràn ngang trên mobile | — | — (ngoài phạm vi test API/Node) |
| 9 | 5.1 | Tạo chuỗi lặp không trùng | `đặt lặp 3 tuần tạo đúng 3 buổi cách nhau 7 ngày` | ✅ Có canh |
| 10 | 5.2 | Trùng một phần: báo danh sách ngày trùng, **và** nhánh "Đặt các tuần còn trống" phải lưu đúng phần không trùng | `chuỗi lặp trùng một tuần thì báo ngày trùng, chưa lưu gì` (chỉ phủ nhánh báo lỗi, **không** phủ nhánh `skipConflicts: true`) | ⚠️ Canh một phần |
| 11 | 5.3 | Trùng **toàn bộ** tuần → lỗi, không tạo gì | *(không có — test #5 chỉ trùng 1/3 tuần, khác với "toàn bộ")* | ❌ Chưa canh |
| 12 | 5.4 | Hộp thoại xác nhận hủy, bấm "Quay lại" giữ nguyên | — | — (hành vi UI/dialog, ngoài phạm vi test API) |
| 13 | 5.5 | Chỉ hủy 1 buổi trong **chuỗi** (các buổi khác của chuỗi vẫn Đã đặt) | `hủy lịch chỉ đổi trạng thái, không xóa dòng` (chỉ hủy 1 lịch đơn lẻ, không ở trong ngữ cảnh chuỗi, không kiểm tra các buổi khác) | ⚠️ Canh một phần |
| 14 | 5.6 | Hủy "các buổi còn lại" từ giữa chuỗi | *(không có)* | ❌ Chưa canh |
| 15 | 5.7 | Định dạng ngày/màu/thẻ/mobile | — | — (ngoài phạm vi test API) |
| 16 | — | Hủy ID không tồn tại → 404 | `hủy lịch không tồn tại trả 404` | ✅ Có canh |
| 17 | — | Đặt chồng giờ / liền kề (lịch đơn) | `đặt chồng giờ cùng phòng bị từ chối`, `hai lịch liền kề đều được nhận` | ✅ Có canh |

Chú thích: các dòng mục 5.4, 5.7 và 4.8 là hành vi hiển thị/giao diện (dialog, màu sắc,
định dạng, responsive) — bộ test hiện tại chỉ gọi thẳng API nên không kiểm được các mục
này; cần test E2E trình duyệt (ngoài phạm vi bài này) mới canh được.

## 2. Ba chỗ đáng lo nhất đã chọn (và vì sao)

Tiêu chí chọn: ưu tiên những quy tắc nghiệp vụ có **thao tác ghi dữ liệu** (tạo/hủy lịch
hàng loạt), hoàn toàn chưa có một dòng test nào động tới nhánh đó, và một lỗi ở đó sẽ gây
sai lệch dữ liệu thật (không chỉ sai UI). Ba mục được chọn:

1. **Hủy "các buổi còn lại" (`scope: 'following'`, mục 4.4/4.5/5.6)** — toàn bộ nhánh
   `scope === 'following'` trong `server/index.js` không được bất kỳ test nào gọi tới.
   Đây là thao tác đổi trạng thái hàng loạt nhiều bản ghi cùng lúc — rủi ro cao nhất nếu
   sai (hủy nhầm buổi, bỏ sót buổi, hoặc hủy buổi trước ngày đang chọn).
2. **"Đặt các tuần còn trống" (`skipConflicts: true`, mục 4.7/5.2)** — nhánh lưu dữ liệu
   sau khi người dùng xác nhận bỏ qua tuần trùng chưa từng được gọi trong test; test #5
   chỉ dừng ở bước báo lỗi 409, chưa từng gửi `skipConflicts: true` để xác nhận server
   lưu **đúng và chỉ** các ngày không trùng.
3. **Cộng ngày qua ranh giới tháng/năm (mục 4.6)** — `generateWeeklyDates`/`addDaysISO`
   chưa có test nào dùng ngày bắt đầu gần cuối tháng/cuối năm; test #6 hiện tại dùng toàn
   ngày giữa tháng 5 nên không thể phát hiện lỗi tính ngày tràn (ví dụ cộng thẳng vào số
   ngày mà không chuẩn hóa qua tháng sau).

*(Không chọn mục 4.1 "số tuần ngoài phạm vi" vì đây là validate đầu vào đơn giản, rủi ro
thấp hơn ba mục trên dù cũng chưa có test — ghi nhận ở bảng trên để nhóm bổ sung sau.)*

## 3. Quy trình đã làm (giao agent làm hỏng → chạy test → trả code, rồi viết test)

Với từng mục 1–3 ở trên, đã thực hiện đúng quy trình:

- **Bước "làm hỏng, chạy test, trả code":** cố ý sửa code theo một lỗi hợp lý (off-by-one,
  nhầm biến, không chuẩn hóa ngày) → chạy `npm test` → xác nhận cả 8 test gốc **vẫn xanh**
  (bằng chứng: `evidence/01-mutationA-still-green.txt`,
  `evidence/02-mutationB-still-green.txt`, `evidence/03-mutationC-still-green.txt`) →
  `git checkout -- <file>` để trả code nguyên trạng.
- **Bước viết test cho 3 chỗ đó (không sửa code):** thêm file mới
  `tests/weekly-booking-gaps.test.js` (7 test), không đụng tới `server/` hay `src/`.
  Chạy lại: 14/14 xanh với code đúng
  (`evidence/04-new-tests-green-with-correct-code.txt`).
- **Làm hỏng lại để xác nhận test mới "phải đỏ":** lần lượt bật lại từng lỗi mục 1–3 (một
  lỗi mỗi lần) và chạy `npm test`:
  - Lỗi 1 (`date >= ?` → `date > ?` trong hủy "following"): 3 test gap-A báo đỏ
    (`evidence/05-mutationA-red-with-new-tests.txt`).
  - Lỗi 2 (dùng `candidateDates` thay vì `availableDates` khi `skipConflicts`): 1 test
    gap-B báo đỏ, lộ rõ việc tạo dư 1 bản ghi trùng ngày
    (`evidence/06-mutationB-red-with-new-tests.txt`).
  - Lỗi 3 (nối chuỗi ngày thủ công, không chuẩn hóa qua `Date.UTC`): 2 test gap-C báo đỏ,
    sinh ra ngày vô nghĩa dạng `2100-04-34`
    (`evidence/07-mutationC-red-with-new-tests.txt`).
  Sau mỗi lần, đã `git checkout -- <file>` trả lại đúng code gốc.
- **Trạng thái cuối:** `git status` sạch phần code (`server/`, `src/` không đổi so với
  gói đề bài); chỉ thêm file test mới và các tệp nộp bài
  (`evidence/*.txt` kết quả chạy; chưa có ảnh chụp màn hình trình duyệt vì môi trường này
  không có giao diện đồ họa — xem ghi chú trong `ai-log.md`).

## 4. Ghi chú về tệp mẫu còn thiếu

Gói `ex04.zip` không có thư mục `templates/` (cụ thể là `templates/ai-log.md`) để sao
chép theo đề bài yêu cầu. `ai-log.md` ở đây được soạn thủ công theo nội dung đề bài mô tả
(ghi lại các bước giao việc cho AI); bạn nên đối chiếu lại với mẫu thật của khóa học nếu
có, và chỉnh sửa cho khớp định dạng nếu mẫu đó yêu cầu cấu trúc khác.
