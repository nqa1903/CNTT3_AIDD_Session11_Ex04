// Bổ sung test cho 3 chỗ đã xác định là chưa được canh (xem answers.md, mục 2):
//   A. Hủy "các buổi còn lại" trong chuỗi lặp (scope: 'following')
//   B. Đặt "các tuần còn trống" sau khi báo trùng một phần (skipConflicts: true)
//   C. Cộng 7 ngày qua ranh giới tháng/năm khi tạo chuỗi lặp
import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

// --- A. Hủy các buổi còn lại (scope: 'following') ---------------------------

test('[gap-A] hủy các buổi còn lại từ buổi giữa chuỗi: buổi đang chọn và các buổi sau chuyển Đã hủy, buổi trước giữ Đã đặt', async () => {
  const created = await app.book({
    date: '2100-01-04', title: 'Chuỗi A', repeatWeekly: true, weeks: 3,
  });
  assert.equal(created.status, 201);
  assert.deepEqual(created.body.dates, ['2100-01-04', '2100-01-11', '2100-01-18']);

  const bookings = (await app.listBookings()).filter((item) => item.title === 'Chuỗi A');
  const byDate = Object.fromEntries(bookings.map((item) => [item.date, item]));

  const response = await app.api(`/api/bookings/${byDate['2100-01-11'].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(response.status, 200);
  // Chính buổi đang chọn (tuần 2) PHẢI nằm trong danh sách đã hủy — đây là chỗ dễ lệch "> " / ">=".
  assert.ok(response.body.cancelledIds.includes(byDate['2100-01-11'].id));

  const after1 = Object.fromEntries((await app.listBookings()).filter((item) => item.title === 'Chuỗi A').map((item) => [item.date, item]));
  assert.equal(after1['2100-01-04'].status, 'booked'); // buổi trước đó giữ nguyên
  assert.equal(after1['2100-01-11'].status, 'cancelled'); // buổi đang chọn phải đổi
  assert.equal(after1['2100-01-18'].status, 'cancelled'); // buổi sau đó cũng đổi
});

test('[gap-A] hủy các buổi còn lại ở buổi cuối cùng: chỉ buổi cuối đổi, các buổi trước giữ nguyên', async () => {
  const created = await app.book({
    date: '2100-02-01', title: 'Chuỗi A cuối', repeatWeekly: true, weeks: 3,
  });
  assert.equal(created.status, 201);
  const byDate = Object.fromEntries(
    (await app.listBookings()).filter((item) => item.title === 'Chuỗi A cuối').map((item) => [item.date, item]),
  );
  const lastDate = created.body.dates.at(-1);

  const response = await app.api(`/api/bookings/${byDate[lastDate].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.cancelledIds, [byDate[lastDate].id]);

  const after1 = Object.fromEntries(
    (await app.listBookings()).filter((item) => item.title === 'Chuỗi A cuối').map((item) => [item.date, item]),
  );
  for (const date of created.body.dates.slice(0, -1)) {
    assert.equal(after1[date].status, 'booked');
  }
  assert.equal(after1[lastDate].status, 'cancelled');
});

test('[gap-A] hủy các buổi còn lại khi một buổi phía sau đã bị hủy lẻ từ trước: không lỗi, buổi đó vẫn Đã hủy', async () => {
  const created = await app.book({
    date: '2100-03-01', title: 'Chuỗi A lẻ', repeatWeekly: true, weeks: 3,
  });
  assert.equal(created.status, 201);
  const byDate = Object.fromEntries(
    (await app.listBookings()).filter((item) => item.title === 'Chuỗi A lẻ').map((item) => [item.date, item]),
  );
  const [w1, w2, w3] = created.body.dates;

  // Hủy lẻ buổi tuần 3 trước
  const single = await app.api(`/api/bookings/${byDate[w3].id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(single.status, 200);

  // Rồi hủy "các buổi còn lại" từ tuần 1
  const response = await app.api(`/api/bookings/${byDate[w1].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(response.status, 200);

  const after1 = Object.fromEntries(
    (await app.listBookings()).filter((item) => item.title === 'Chuỗi A lẻ').map((item) => [item.date, item]),
  );
  assert.equal(after1[w1].status, 'cancelled');
  assert.equal(after1[w2].status, 'cancelled');
  assert.equal(after1[w3].status, 'cancelled'); // vẫn Đã hủy, không lỗi
});

// --- B. Đặt các tuần còn trống (skipConflicts: true) ------------------------

test('[gap-B] đặt các tuần còn trống chỉ lưu đúng các tuần KHÔNG trùng, không ghi đè/trùng lặp tuần đã có lịch', async () => {
  // Chặn trước tuần giữa (2100-04-08) bằng một lịch đơn khác chủ đề
  const blocker = await app.book({date: '2100-04-08', title: 'Lịch chặn B'});
  assert.equal(blocker.status, 201);

  const response = await app.book({
    date: '2100-04-01', title: 'Chuỗi B', repeatWeekly: true, weeks: 3, skipConflicts: true,
  });
  assert.equal(response.status, 201);
  // Chỉ 2 buổi không trùng được tạo, KHÔNG được chứa ngày đã trùng (2100-04-08)
  assert.equal(response.body.createdCount, 2);
  assert.deepEqual(response.body.dates, ['2100-04-01', '2100-04-15']);
  assert.ok(!response.body.dates.includes('2100-04-08'));

  const createdBookings = (await app.listBookings()).filter((item) => item.title === 'Chuỗi B');
  assert.equal(createdBookings.length, 2);

  // Tuần bị trùng (2100-04-08) không bị đặt đè — vẫn chỉ có 1 lịch 'Lịch chặn B' cho ngày đó
  const dayBookings = (await app.listBookings()).filter((item) => item.date === '2100-04-08');
  assert.equal(dayBookings.length, 1);
  assert.equal(dayBookings[0].title, 'Lịch chặn B');
});

// --- C. Cộng ngày qua ranh giới tháng/năm -----------------------------------

test('[gap-C] chuỗi lặp cộng đúng 7 ngày khi qua ranh giới năm (28/12 -> 04/01 năm sau)', async () => {
  const response = await app.book({
    date: '2100-12-28', title: 'Chuỗi qua năm mới', repeatWeekly: true, weeks: 2,
  });
  assert.equal(response.status, 201);
  assert.deepEqual(response.body.dates, ['2100-12-28', '2101-01-04']);
});

test('[gap-C] chuỗi lặp cộng đúng 7 ngày khi qua ranh giới tháng có 30 ngày', async () => {
  const response = await app.book({
    date: '2100-04-27', title: 'Chuỗi qua tháng', repeatWeekly: true, weeks: 2,
  });
  assert.equal(response.status, 201);
  assert.deepEqual(response.body.dates, ['2100-04-27', '2100-05-04']);
});
