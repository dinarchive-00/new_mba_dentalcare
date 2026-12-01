const assert = require('node:assert/strict');
const test = require('node:test');
const { once } = require('node:events');
const app = require('../src/app');
const createScheduleService = require('../src/services/scheduleService');
const createInMemoryRepository = require('../src/repositories/inMemoryRepository');

function fixture(bookedCount = 0) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  const tomorrow = date.toISOString().slice(0, 10);
  const schedules = createInMemoryRepository([{ id: 'schedule-1', doctorId: 'doctor-1', date: tomorrow, shift: 'pagi', startTime: '08:00', endTime: '13:00', capacity: 4, bookedCount, isActive: true }]);
  const doctors = createInMemoryRepository([
    { id: 'doctor-1', name: 'Dokter 1', isActive: true },
    { id: 'doctor-2', name: 'Dokter 2', isActive: true },
  ]);
  return { service: createScheduleService(schedules, doctors), schedules, tomorrow };
}

test('schedule update persists doctor, date, shift, and shift hours', async () => {
  const { service, schedules, tomorrow } = fixture();
  const updated = await service.update('schedule-1', { doctorId: 'doctor-2', date: tomorrow, shift: 'siang' });
  assert.deepEqual(updated, {
    id: 'schedule-1', doctorId: 'doctor-2', date: tomorrow, shift: 'siang',
    startTime: '14:00', endTime: '19:00', capacity: 4, bookedCount: 0, isActive: true,
  });
  assert.equal((await schedules.findById('schedule-1')).doctorId, 'doctor-2');
});

test('schedule update rejects conflicts and schedules with reservations', async () => {
  const conflict = fixture();
  await conflict.service.create({ doctorId: 'doctor-2', date: conflict.tomorrow, shift: 'siang' });
  await assert.rejects(conflict.service.update('schedule-1', { doctorId: 'doctor-2', date: conflict.tomorrow, shift: 'siang' }), { status: 409 });

  const booked = fixture(1);
  await assert.rejects(booked.service.update('schedule-1', { doctorId: 'doctor-2', date: booked.tomorrow, shift: 'siang' }), { status: 409 });
  assert.equal((await booked.schedules.findById('schedule-1')).doctorId, 'doctor-1');
});
test('schedule API creates, updates, and returns the updated schedule after reloading', async () => {
  const previousUsername = process.env.FRONTLINE_USERNAME;
  const previousPassword = process.env.FRONTLINE_PASSWORD;
  process.env.FRONTLINE_USERNAME = 'schedule-test-frontline';
  process.env.FRONTLINE_PASSWORD = 'schedule-test-password';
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
    const doctors = (await (await fetch(`${baseUrl}/api/doctors`)).json()).data.filter((doctor) => doctor.isActive);
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const addDays = (count) => { const date = new Date(`${today}T00:00:00Z`); date.setUTCDate(date.getUTCDate() + count); return date.toISOString().slice(0, 10); };
    const date = addDays(2);
    const createdResponse = await fetch(`${baseUrl}/api/schedules`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ doctorId: doctors[0].id, date, shift: 'pagi' }),
    });
    assert.equal(createdResponse.status, 201);
    const created = (await createdResponse.json()).data;
    assert.equal(created.startTime, '08:00');
    assert.equal(created.endTime, '13:00');

    const updatedResponse = await fetch(`${baseUrl}/api/schedules/${encodeURIComponent(created.id)}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ doctorId: doctors[1].id, date: addDays(3), shift: 'siang' }),
    });
    assert.equal(updatedResponse.status, 200);
    const updated = (await updatedResponse.json()).data;
    assert.equal(updated.doctorId, doctors[1].id);
    assert.equal(updated.date, addDays(3));
    assert.equal(updated.shift, 'siang');
    assert.equal(updated.startTime, '14:00');
    assert.equal(updated.endTime, '19:00');

    const reloaded = (await (await fetch(`${baseUrl}/api/schedules`)).json()).data.find((schedule) => schedule.id === created.id);
    assert.deepEqual(reloaded, updated);
  } finally {
    server.close();
    await once(server, 'close');
    if (previousUsername === undefined) delete process.env.FRONTLINE_USERNAME;
    else process.env.FRONTLINE_USERNAME = previousUsername;
    if (previousPassword === undefined) delete process.env.FRONTLINE_PASSWORD;
    else process.env.FRONTLINE_PASSWORD = previousPassword;
  }
});