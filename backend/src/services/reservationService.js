
const STATUS_TRANSITIONS = require('./statusTransitions');

const VISIT_TYPES = new Set(['baru', 'kontrol']);

function createValidationError(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function createNotFoundError(entity) {
  const error = new Error(`${entity} tidak ditemukan.`);
  error.status = 404;
  return error;
}

function createConflictError(message) {
  const error = new Error(message);
  error.status = 409;
  return error;
}

function createError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function createReservationService({
  reservations,
  patients,
  services,
  doctors,
  schedules,
  queues,
}) {
  return {
    list() {
      return reservations.findAll();
    },

    getById(id) {
      const reservation = reservations.findById(id);
      if (!reservation) throw createNotFoundError('Data');
      return reservation;
    },

    updateStatus(id, nextStatus) {
      const reservation = reservations.findById(id);
      if (!reservation) throw createNotFoundError('Reservasi');

      if (!STATUS_TRANSITIONS[reservation.status]?.includes(nextStatus)) {
        throw createConflictError(
          `Perubahan status ${reservation.status} ke ${nextStatus} tidak diizinkan.`
        );
      }

      const queue = queues.findByReservationId(id);
      if (!queue) throw createNotFoundError('Antrean reservasi');

      if (nextStatus === 'waiting') {
        return reservations.update(id, { status: nextStatus });
      }

      if (!STATUS_TRANSITIONS[queue.status]?.includes(nextStatus)) {
        throw createConflictError(
          `Perubahan status antrean ${queue.status} ke ${nextStatus} tidak diizinkan.`
        );
      }

      queues.update(queue.id, { status: nextStatus });

      if (nextStatus === 'cancelled') {
        schedules.releaseBooking(reservation.scheduleId);
      }

      return reservations.update(id, { status: nextStatus });
    },

    async update(id, payload) {
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw createValidationError('Data perubahan reservasi tidak valid.');
      }

      const reservation = reservations.findById(id);
      if (!reservation) throw createNotFoundError('Reservasi');

      if (['completed', 'cancelled'].includes(reservation.status)) {
        throw createConflictError(
          'Reservasi yang selesai atau dibatalkan tidak dapat diubah.'
        );
      }

      const queue = queues.findByReservationId(id);
      if (!queue) throw createNotFoundError('Antrean reservasi');

      if (['completed', 'cancelled'].includes(queue.status)) {
        throw createConflictError(
          'Antrean yang selesai atau dibatalkan tidak dapat diubah.'
        );
      }

      const doctorId = typeof payload.doctorId === 'string'
        ? payload.doctorId.trim()
        : '';

      const date = typeof payload.date === 'string' ? payload.date : '';
      const shift = payload.shift;

      if (!doctorId) {
        throw createValidationError('Pilih dokter terlebih dahulu.');
      }

      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
        || Number.isNaN(Date.parse(`${date}T00:00:00Z`))
        || new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date
      ) {
        throw createValidationError('Tanggal kunjungan tidak valid.');
      }

      if (!['pagi', 'siang'].includes(shift)) {
        throw createValidationError('Shift harus Pagi atau Siang.');
      }

      if (
        reservation.visitType === 'kontrol'
        && doctorId !== reservation.doctorId
      ) {
        throw createConflictError(
          'Reservasi kontrol harus tetap menggunakan dokter yang sama.'
        );
      }

      // Dokter dibaca secara asynchronous dari Supabase.
      const doctor = await doctors.findById(doctorId);

      if (!doctor || !doctor.isActive) {
        throw createNotFoundError('Dokter aktif');
      }

      const targetSchedule = schedules.findAll().find(
        (schedule) => (
          schedule.doctorId === doctorId
          && schedule.date === date
          && schedule.shift === shift
        )
      );

      if (!targetSchedule || !targetSchedule.isActive) {
        throw createConflictError(
          'Jadwal dokter pada tanggal dan shift tersebut tidak tersedia.'
        );
      }

      const oldSchedule = schedules.findById(reservation.scheduleId);
      if (!oldSchedule) throw createNotFoundError('Jadwal reservasi');

      const scheduleChanged = targetSchedule.id !== oldSchedule.id;

      if (
        scheduleChanged
        && targetSchedule.bookedCount >= targetSchedule.capacity
      ) {
        throw createConflictError(
          'Jadwal dokter sudah penuh. Pilih jadwal lain.'
        );
      }

      let nextQueueNumber = queue.queueNumber;

      const queueGroupChanged = (
        queue.doctorId !== doctorId
        || queue.date !== date
        || queue.shift !== shift
      );

      if (queueGroupChanged) {
        const matchingQueues = queues.findAll().filter(
          (item) => (
            item.id !== queue.id
            && item.doctorId === doctorId
            && item.date === date
            && item.shift === shift
          )
        );

        const usedNumbers = matchingQueues
          .map((item) => Number(item.queueNumber))
          .filter(Number.isFinite);

        nextQueueNumber = String(
          Math.max(0, ...usedNumbers) + 1
        ).padStart(3, '0');
      }

      if (scheduleChanged) {
        const booking = schedules.tryBook(targetSchedule.id, doctorId);

        if (booking.outcome === 'full') {
          throw createConflictError(
            'Jadwal dokter baru saja penuh. Pilih jadwal lain.'
          );
        }

        if (booking.outcome !== 'booked') {
          throw createConflictError(
            'Jadwal dokter tidak lagi tersedia. Muat ulang dan pilih jadwal lain.'
          );
        }
      }

      const previousQueue = { ...queue };
      const previousReservation = { ...reservation };

      try {
        const updatedReservation = reservations.update(id, {
          doctorId,
          scheduleId: targetSchedule.id,
          queueNumber: nextQueueNumber,
        });

        const updatedQueue = queues.update(queue.id, {
          doctorId,
          date,
          shift,
          queueNumber: nextQueueNumber,
        });

        if (!updatedReservation || !updatedQueue) {
          throw createError(
            'Perubahan reservasi tidak dapat disimpan.',
            500
          );
        }

        if (scheduleChanged) {
          schedules.releaseBooking(oldSchedule.id);
        }

        return {
          ...updatedReservation,
          queue: updatedQueue,
        };
      } catch (error) {
        reservations.update(id, previousReservation);
        queues.update(queue.id, previousQueue);

        if (scheduleChanged) {
          schedules.releaseBooking(targetSchedule.id);
        }

        throw error;
      }
    },

    async create(payload) {
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw createValidationError('Body harus berupa objek JSON.');
      }

      const requiredFields = [
        'patientId',
        'serviceId',
        'doctorId',
        'scheduleId',
        'visitType',
      ];

      for (const field of requiredFields) {
        if (
          typeof payload[field] !== 'string'
          || payload[field].trim() === ''
        ) {
          throw createValidationError(
            `Field ${field} wajib diisi sebagai teks.`
          );
        }
      }

      const input = Object.fromEntries(
        requiredFields.map((field) => [field, payload[field].trim()])
      );

      const hasAddress = typeof payload.address === 'string';
      const address = hasAddress ? payload.address.trim() : '';

      if (hasAddress && !address) {
        throw createValidationError('Alamat wajib diisi.');
      }

      if (address.length > 500) {
        throw createValidationError('Alamat maksimal 500 karakter.');
      }

      if (!VISIT_TYPES.has(input.visitType)) {
        throw createValidationError(
          'visitType harus bernilai "baru" atau "kontrol".'
        );
      }

      if (!patients.findById(input.patientId)) {
        throw createNotFoundError('Pasien');
      }

      if (input.visitType === 'kontrol') {
        const previousReservation = reservations.findAll()
          .filter((reservation) => reservation.patientId === input.patientId)
          .sort((a, b) => (
            String(b.createdAt || '').localeCompare(
              String(a.createdAt || '')
            )
          ))[0];

        if (!previousReservation) {
          throw createNotFoundError('Riwayat perawatan');
        }

        if (previousReservation.doctorId !== input.doctorId) {
          throw createConflictError(
            'Reservasi kontrol harus menggunakan dokter dari perawatan sebelumnya. Hubungi Frontline jika perlu pergantian dokter.'
          );
        }
      }

      // Layanan dan dokter dibaca secara asynchronous dari Supabase.
      const service = await services.findById(input.serviceId);

      if (!service) throw createNotFoundError('Layanan');

      if (service.isActive === false) {
        throw createConflictError('Layanan tidak aktif.');
      }

      const doctor = await doctors.findById(input.doctorId);

      if (!doctor) throw createNotFoundError('Dokter');

      if (!doctor.isActive) {
        throw createConflictError('Dokter tidak aktif.');
      }

      const schedule = schedules.findById(input.scheduleId);
      if (!schedule) throw createNotFoundError('Jadwal');

      if (schedule.doctorId !== input.doctorId) {
        throw createValidationError(
          'Dokter tidak sesuai dengan dokter pada jadwal.'
        );
      }

      if (
        typeof schedule.shift !== 'string'
        || schedule.shift.trim() === ''
      ) {
        throw createValidationError(
          'Shift jadwal belum tersedia. Silakan pilih jadwal lain.'
        );
      }

      if (!schedule.isActive) {
        throw createConflictError('Jadwal tidak aktif.');
      }

      if (schedule.bookedCount >= schedule.capacity) {
        throw createConflictError('Jadwal sudah penuh.');
      }

      // Bagian commit tetap sinkron agar pengecekan kapasitas dan
      // pemesanan jadwal tidak terpisah oleh await.
      const booking = schedules.tryBook(
        input.scheduleId,
        input.doctorId
      );

      if (booking.outcome === 'not-found') {
        throw createNotFoundError('Jadwal');
      }

      if (booking.outcome === 'doctor-mismatch') {
        throw createValidationError(
          'Dokter tidak sesuai dengan dokter pada jadwal.'
        );
      }

      if (booking.outcome === 'inactive') {
        throw createConflictError('Jadwal tidak aktif.');
      }

      if (booking.outcome === 'full') {
        throw createConflictError('Jadwal sudah penuh.');
      }

      let reservation;
      let queue;

      try {
        reservation = reservations.create({
          ...input,
          status: 'confirmed',
          createdAt: new Date().toISOString(),
        });

        queue = queues.createForReservation({
          reservationId: reservation.id,
          doctorId: doctor.id,
          date: schedule.date,
          shift: schedule.shift,
          status: 'waiting',
          createdAt: new Date().toISOString(),
        });

        reservation = reservations.update(reservation.id, {
          queueNumber: queue.queueNumber,
        });

        if (hasAddress) {
          const updatedPatient = patients.update(
            input.patientId,
            { address }
          );

          if (!updatedPatient) {
            throw createNotFoundError('Pasien');
          }
        }
      } catch (error) {
        if (queue) queues.remove(queue.id);
        if (reservation) reservations.remove(reservation.id);

        schedules.releaseBooking(input.scheduleId);
        throw error;
      }

      return {
        ...reservation,
        queue: {
          id: queue.id,
          queueNumber: queue.queueNumber,
          doctorId: doctor.id,
          date: schedule.date,
          shift: schedule.shift,
          startTime: schedule.startTime,
          endTime: schedule.endTime,
        },
        doctorName: doctor.name,
        serviceName: service.name,
      };
    },
  };
}

module.exports = createReservationService;
