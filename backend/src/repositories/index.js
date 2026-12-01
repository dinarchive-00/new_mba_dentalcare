
const createInMemoryRepository = require('./inMemoryRepository');
const createPatientRepository = require('./patientRepository');
const createReservationRepository = require('./reservationRepository');
const createScheduleRepository = require('./scheduleRepository');
const createQueueRepository = require('./queueRepository');
const createPostgresMasterRepository = require('./postgresMasterRepository');

const { weeklyAssignments } = require('../data/officialDoctorRoster');

// Repository Supabase hanya digunakan untuk membaca master data.
const masterRepositories = createPostgresMasterRepository();

function nextDemoScheduleDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  const today = `${values.year}-${values.month}-${values.day}`;
  const [year, month, day] = today.split('-').map(Number);
  const nextDay = new Date(Date.UTC(year, month - 1, day + 1));

  return `${nextDay.getUTCFullYear()}-${String(nextDay.getUTCMonth() + 1).padStart(2, '0')}-${String(nextDay.getUTCDate()).padStart(2, '0')}`;
}

// Jadwal tanggal demonstrasi dipertahankan nonaktif untuk menjaga referensi histori.
const demoScheduleDate = nextDemoScheduleDate();

const scheduleRecords = [
  {
    id: 'schedule-demo-001',
    doctorId: 'doctor-demo-001',
    date: demoScheduleDate,
    shift: 'pagi',
    startTime: '09:00',
    endTime: '10:00',
    capacity: 4,
    bookedCount: 0,
    isActive: false,
  },
  {
    id: 'schedule-demo-002',
    doctorId: 'doctor-demo-001',
    date: demoScheduleDate,
    shift: 'pagi',
    startTime: '10:00',
    endTime: '11:00',
    capacity: 2,
    bookedCount: 0,
    isActive: false,
  },
  {
    id: 'schedule-demo-003',
    doctorId: 'doctor-demo-001',
    date: demoScheduleDate,
    shift: 'siang',
    startTime: '13:00',
    endTime: '14:00',
    capacity: 3,
    bookedCount: 0,
    isActive: false,
  },
  {
    id: 'schedule-demo-004',
    doctorId: 'doctor-demo-002',
    date: demoScheduleDate,
    shift: 'pagi',
    startTime: '09:00',
    endTime: '10:00',
    capacity: 3,
    bookedCount: 0,
    isActive: false,
  },
];

const resourceRepositories = {
  reservations: createReservationRepository(),

  // Master data dokter dan layanan dibaca dari Supabase.
  doctors: masterRepositories.doctors,
  services: masterRepositories.services,

  // Data operasional tetap menggunakan penyimpanan in-memory.
  schedules: createScheduleRepository(scheduleRecords),

  weeklyAssignments: createInMemoryRepository(
    weeklyAssignments.map((assignment, index) => ({
      id: `weekly-${String(index + 1).padStart(3, '0')}`,
      ...assignment,
    }))
  ),

  queues: createQueueRepository(),
  patients: createPatientRepository(),
};

module.exports = { resourceRepositories };
