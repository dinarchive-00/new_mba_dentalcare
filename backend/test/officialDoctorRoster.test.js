const assert = require('node:assert/strict');
const { once } = require('node:events');
const test = require('node:test');
const app = require('../src/app');
const { doctors: officialDoctors, weeklyAssignments } = require('../src/data/officialDoctorRoster');
const createInMemoryRepository = require('../src/repositories/inMemoryRepository');
const createDoctorService = require('../src/services/doctorService');

test('official roster has 12 active, uniquely identified Gunung Anyar doctors and 28 weekly assignments', () => {
  assert.equal(officialDoctors.length, 12);
  assert.equal(new Set(officialDoctors.map((doctor) => doctor.id)).size, 12);
  assert.equal(new Set(officialDoctors.map((doctor) => doctor.name.toLocaleLowerCase('id'))).size, 12);
  assert.ok(officialDoctors.every((doctor) => doctor.isActive && doctor.branchId === 'gunung-anyar'));
  assert.equal(weeklyAssignments.length, 28);
  assert.equal(new Set(weeklyAssignments.map(({ weekday, shift }) => `${weekday}:${shift}`)).size, 14);
  assert.ok(weeklyAssignments.every((entry) => officialDoctors.some((doctor) => doctor.id === entry.doctorId)));
  assert.ok(weeklyAssignments.every((entry) => (
    entry.startTime === (entry.shift === 'pagi' ? '08:00' : '14:00')
    && entry.endTime === (entry.shift === 'pagi' ? '13:00' : '19:00')
  )));
});

test('weekly assignments preserve the poster cases with two shifts for the same doctor', () => {
  const assignmentsFor = (weekday, doctorName) => {
    const doctor = officialDoctors.find((item) => item.name === doctorName);
    return weeklyAssignments.filter((item) => item.weekday === weekday && item.doctorId === doctor.id).map((item) => item.shift).sort();
  };
  assert.deepEqual(assignmentsFor(4, 'Drg. Yessy'), ['pagi', 'siang']);
  assert.deepEqual(assignmentsFor(5, 'Drg. Jasmine'), ['pagi', 'siang']);
  assert.deepEqual(assignmentsFor(7, 'Drg. Nabil'), ['pagi', 'siang']);
});

test('doctor service lists only active doctors in the requested branch', async () => {
  const repository = createInMemoryRepository([
    ...officialDoctors,
    { id: 'legacy-demo', name: 'Dokter Demonstrasi', branchId: 'gunung-anyar', isActive: false },
    { id: 'other-branch', name: 'Dokter Cabang Lain', branchId: 'other', isActive: true },
  ]);
  const service = createDoctorService(repository);
  const doctors = await service.list({ branchId: 'gunung-anyar' });
  assert.equal(doctors.length, 12);
  assert.ok(doctors.every((doctor) => doctor.isActive && doctor.branchId === 'gunung-anyar'));
});

test('patient doctors and weekly schedule APIs return branch data and only the selected doctor schedule', async () => {
  const server = app.listen(0);
  await once(server, 'listening');
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    const doctorsResponse = await fetch(`${baseUrl}/api/doctors?branchId=gunung-anyar`);
    assert.equal(doctorsResponse.status, 200);
    const doctors = (await doctorsResponse.json()).data;
    assert.equal(doctors.length, 12);
    assert.ok(doctors.every((doctor) => doctor.isActive && doctor.branchId === 'gunung-anyar'));
    assert.ok(doctors.every((doctor) => !doctor.name.includes('Demonstrasi')));

    const doctor = doctors.find((item) => item.name === 'Drg. Yessy');
    const response = await fetch(`${baseUrl}/api/schedules/weekly?doctorId=${encodeURIComponent(doctor.id)}`);
    assert.equal(response.status, 200);
    const schedules = (await response.json()).data;
    assert.ok(schedules.length > 0);
    assert.ok(schedules.every((schedule) => schedule.doctorId === doctor.id && schedule.doctorName === doctor.name));
    assert.deepEqual(schedules.filter((schedule) => schedule.weekday === 4).map((schedule) => schedule.shift).sort(), ['pagi', 'siang']);
  } finally {
    server.close();
    await once(server, 'close');
  }
});
