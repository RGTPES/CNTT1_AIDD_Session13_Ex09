import {after, before, describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {startServer} from './server-helper.js';

describe('Booking API characterization (pre-refactor)', () => {
  let server;

  before(async () => {
    server = await startServer();
  });

  after(async () => {
    await server.stop();
  });

  it('GET /api/rooms without date returns ordered rooms without bookedSlots', async () => {
    const res = await server.api('/api/rooms');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body));
    assert.ok(res.body.length > 0);
    for (const room of res.body) {
      assert.equal(room.bookedSlots, undefined);
    }
    const ids = res.body.map((r) => r.id);
    assert.deepEqual(ids, [...ids].sort((a, b) => a - b));
  });

  it('POST /api/bookings with repeatWeekly returns 409 when all candidate weeks conflict', async () => {
    const dates = ['2031-03-03', '2031-03-10'];
    for (const date of dates) {
      const created = await server.api('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          roomId: 1,
          owner: 'Hà',
          title: `Chặn ${date}`,
          date,
          startTime: '15:00',
          endTime: '16:00',
        }),
      });
      assert.equal(created.status, 201);
    }

    const res = await server.api('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: 1,
        owner: 'Nam',
        title: 'Lặp trùng hết',
        date: '2031-03-03',
        startTime: '15:00',
        endTime: '16:00',
        repeatWeekly: true,
        weeks: 2,
        skipConflicts: true,
      }),
    });
    assert.equal(res.status, 409);
    assert.equal(res.body.error, 'Tất cả các tuần được chọn đều đã có lịch đặt');
  });

  it('POST /api/bookings/:id/cancel with empty body cancels a single booking', async () => {
    const createRes = await server.api('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: 2,
        owner: 'Nam',
        title: 'Hủy bằng POST rỗng',
        date: '2031-03-17',
        startTime: '09:00',
        endTime: '10:00',
      }),
    });
    assert.equal(createRes.status, 201);

    const list = (await server.api('/api/bookings?owner=Nam')).body;
    const target = list.find((b) => b.title === 'Hủy bằng POST rỗng' && b.date === '2031-03-17');
    assert.ok(target);

    const cancelRes = await server.api(`/api/bookings/${target.id}/cancel`, {
      method: 'POST',
      body: '',
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.status, 'cancelled');
    assert.deepEqual(cancelRes.body.cancelledIds, [target.id]);
  });

  it('returns 400 on malformed JSON for cancel and reschedule endpoints', async () => {
    const cancelRes = await server.api('/api/bookings/1/cancel', {
      method: 'PATCH',
      body: '{bad',
    });
    assert.equal(cancelRes.status, 400);
    assert.equal(cancelRes.body.error, 'Dữ liệu không hợp lệ');

    const rescheduleRes = await server.api('/api/bookings/1/reschedule', {
      method: 'PATCH',
      body: '{bad',
    });
    assert.equal(rescheduleRes.status, 400);
    assert.equal(rescheduleRes.body.error, 'Dữ liệu không hợp lệ');
  });

  it('cancelling an already-cancelled future booking preserves current 200 behavior with empty cancelledIds', async () => {
    const createRes = await server.api('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: 3,
        owner: 'Nam',
        title: 'Hủy hai lần',
        date: '2031-03-24',
        startTime: '13:00',
        endTime: '14:00',
      }),
    });
    assert.equal(createRes.status, 201);

    const list = (await server.api('/api/bookings?owner=Nam')).body;
    const target = list.find((b) => b.title === 'Hủy hai lần' && b.date === '2031-03-24');
    assert.ok(target);

    const first = await server.api(`/api/bookings/${target.id}/cancel`, {
      method: 'PATCH',
      body: JSON.stringify({scope: 'single'}),
    });
    assert.equal(first.status, 200);
    assert.deepEqual(first.body.cancelledIds, [target.id]);

    const second = await server.api(`/api/bookings/${target.id}/cancel`, {
      method: 'PATCH',
      body: JSON.stringify({scope: 'single'}),
    });
    assert.equal(second.status, 200);
    assert.equal(second.body.status, 'cancelled');
    assert.deepEqual(second.body.cancelledIds, []);
  });
});
