const assert = require('node:assert/strict');
const test = require('node:test');
const { once } = require('node:events');
const app = require('../src/app');
const createReservationService = require('../src/services/reservationService');

function fixture() {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const reservations = [{ id: 'reservation-1', patientId: 'patient-1', serviceId: 'service-1', doctorId: 'doctor-1', scheduleId: 'schedule-old', visitType: 'baru', status: 'confirmed', queueNumber: '001' }];
  const queues = [{ id: 'queue-1', reservationId: 'reservation-1', doctorId: 'doctor-1', date, shift: 'pagi', queueNumber: '001', status: 'waiting' }];
  const schedules = [
    { id: 'schedule-old', doctorId: 'doctor-1', date, shift: 'pagi', capacity: 2, bookedCount: 1, isActive: true },
    { id: 'schedule-new', doctorId: 'doctor-2', date, shift: 'siang', capacity: 2, bookedCount: 0, isActive: true },
  ];
  const service = createReservationService({
    reservations: { findById: (id) => reservations.find((item) => item.id === id) || null, findAll: () => reservations, update(id, data) { const item = this.findById(id); Object.assign(item, data); return item; } },
    patients: { findById: () => ({ id: 'patient-1', name: 'Pasien' }) },
    services: { findById: () => ({ id: 'service-1', name: 'Pemeriksaan' }) },
    doctors: { findById: (id) => ({ id, isActive: true }) },
    schedules: {
      findAll: () => schedules,
      findById: (id) => schedules.find((item) => item.id === id) || null,
      tryBook(id, doctorId) { const item = this.findById(id); if (!item) return { outcome: 'not-found' }; if (item.doctorId !== doctorId) return { outcome: 'doctor-mismatch' }; if (!item.isActive) return { outcome: 'inactive' }; if (item.bookedCount >= item.capacity) return { outcome: 'full' }; item.bookedCount += 1; return { outcome: 'booked', schedule: item }; },
      releaseBooking(id) { const item = this.findById(id); if (!item) return null; item.bookedCount = Math.max(0, item.bookedCount - 1); return item; },
    },
    queues: { findByReservationId: (id) => queues.find((item) => item.reservationId === id) || null, findAll: () => queues, update(id, data) { const item = queues.find((value) => value.id === id); Object.assign(item, data); return item; } },
  });
  return { service, reservations, queues, schedules };
}

test('reservation schedule update changes its queue assignment while preserving queue status', async () => {
  const { service, reservations, queues, schedules } = fixture();

  const updated = await service.update('reservation-1', {
    doctorId: 'doctor-2',
    date: queues[0].date,
    shift: 'siang',
  });

  assert.equal(updated.scheduleId, 'schedule-new');
  assert.equal(updated.doctorId, 'doctor-2');
  assert.equal(updated.status, 'confirmed');
  assert.equal(updated.queue.status, 'waiting');
  assert.equal(queues[0].doctorId, 'doctor-2');
  assert.equal(queues[0].shift, 'siang');
  assert.equal(schedules.find((item) => item.id === 'schedule-old').bookedCount, 0);
  assert.equal(schedules.find((item) => item.id === 'schedule-new').bookedCount, 1);
});

test('reservation schedule update rejects unavailable slots without changing existing booking', async () => {
  const { service, reservations, queues, schedules } = fixture();

  await assert.rejects(
    service.update('reservation-1', {
      doctorId: 'doctor-2',
      date: '2099-01-01',
      shift: 'pagi',
    }),
    { status: 409 }
  );

  assert.equal(reservations[0].scheduleId, 'schedule-old');
  assert.equal(queues[0].doctorId, 'doctor-1');
  assert.equal(schedules[0].bookedCount, 1);
});
test('reservation API edits to an available schedule, reloads consistently, and cancels without deleting the record', async () => {
  const previousUsername = process.env.FRONTLINE_USERNAME;
  const previousPassword = process.env.FRONTLINE_PASSWORD;
  process.env.FRONTLINE_USERNAME = 'reservation-test-frontline';
  process.env.FRONTLINE_PASSWORD = 'reservation-test-password';
  const server = app.listen(0);
  await once(server, 'listening');
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    const login = await fetch(`${baseUrl}/api/auth/frontline/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: process.env.FRONTLINE_USERNAME, password: process.env.FRONTLINE_PASSWORD }),
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get('set-cookie').split(';')[0];
    const doctors = (await (await fetch(`${baseUrl}/api/doctors?branchId=gunung-anyar`)).json()).data;
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const addDays = (count) => { const date = new Date(`${today}T00:00:00Z`); date.setUTCDate(date.getUTCDate() + count); return date.toISOString().slice(0, 10); };
    const originalResponse = await fetch(`${baseUrl}/api/schedules`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ doctorId: doctors[0].id, date: today, shift: 'pagi' }),
    });
    assert.equal(originalResponse.status, 201);
    const originalSchedule = (await originalResponse.json()).data;
    const targetDate = addDays(2);
    const targetScheduleResponse = await fetch(`${baseUrl}/api/schedules`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ doctorId: doctors[1].id, date: targetDate, shift: 'siang' }),
    });
    assert.equal(targetScheduleResponse.status, 201);
    const targetSchedule = (await targetScheduleResponse.json()).data;
    const createdResponse = await fetch(`${baseUrl}/api/reservations`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patientId: 'patient-demo-001', serviceId: 'service-001', doctorId: doctors[0].id, scheduleId: originalSchedule.id, visitType: 'baru' }),
    });
    assert.equal(createdResponse.status, 201);
    const created = (await createdResponse.json()).data;

    const updateResponse = await fetch(`${baseUrl}/api/reservations/${encodeURIComponent(created.id)}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ doctorId: doctors[1].id, date: targetDate, shift: 'siang' }),
    });
    assert.equal(updateResponse.status, 200);
    const updated = (await updateResponse.json()).data;
    assert.equal(updated.scheduleId, targetSchedule.id);
    assert.equal(updated.doctorId, doctors[1].id);
    assert.equal(updated.status, 'confirmed');
    assert.equal(updated.queue.status, 'waiting');

    const reservations = (await (await fetch(`${baseUrl}/api/reservations`, { headers: { Cookie: cookie } })).json()).data;
    const reloaded = reservations.find((item) => item.id === created.id);
    assert.equal(reloaded.scheduleId, targetSchedule.id);
    assert.equal(reloaded.status, 'confirmed');
    const queueParams = new URLSearchParams({ doctorId: doctors[1].id, date: targetDate, shift: 'siang', status: 'waiting' });
    const queues = (await (await fetch(`${baseUrl}/api/queues?${queueParams}`, { headers: { Cookie: cookie } })).json()).data;
    assert.equal(queues.find((item) => item.queueId === created.queue.id).status, 'waiting');
    assert.equal(queues.find((item) => item.queueId === created.queue.id).date, targetDate);

    const cancelResponse = await fetch(`${baseUrl}/api/reservations/${encodeURIComponent(created.id)}/status`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ status: 'cancelled' }),
    });
    assert.equal(cancelResponse.status, 200);
    const cancelled = (await cancelResponse.json()).data;
    assert.equal(cancelled.status, 'cancelled');
    const allReservations = (await (await fetch(`${baseUrl}/api/reservations`, { headers: { Cookie: cookie } })).json()).data;
    assert.ok(allReservations.some((item) => item.id === created.id && item.status === 'cancelled'));
    const cancelledQueueParams = new URLSearchParams({ doctorId: doctors[1].id, date: targetDate, shift: 'siang', status: 'cancelled' });
    const cancelledQueues = (await (await fetch(`${baseUrl}/api/queues?${cancelledQueueParams}`, { headers: { Cookie: cookie } })).json()).data;
    assert.ok(cancelledQueues.some((item) => item.queueId === created.queue.id));
  } finally {
    server.close();
    await once(server, 'close');
    if (previousUsername === undefined) delete process.env.FRONTLINE_USERNAME;
    else process.env.FRONTLINE_USERNAME = previousUsername;
    if (previousPassword === undefined) delete process.env.FRONTLINE_PASSWORD;
    else process.env.FRONTLINE_PASSWORD = previousPassword;
  }
});
