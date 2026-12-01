const { resourceRepositories } = require('../repositories');
const createDoctorService = require('./doctorService');
const createScheduleService = require('./scheduleService');
const createPatientService = require('./patientService');
const createReservationService = require('./reservationService');
const createQueueService = require('./queueService');
const createResourceService = require('./resourceService');

const resourceServices = Object.fromEntries(
  Object.entries(resourceRepositories).map(([name, repository]) => [
    name,
    name === 'doctors'
      ? createDoctorService(repository)
      : name === 'schedules'
        ? createScheduleService(repository, resourceRepositories.doctors, resourceRepositories.weeklyAssignments)
        : name === 'patients'
          ? createPatientService(repository, {
            reservations: resourceRepositories.reservations,
            doctors: resourceRepositories.doctors,
          })
          : name === 'reservations'
            ? createReservationService({
              reservations: repository,
              patients: resourceRepositories.patients,
              services: resourceRepositories.services,
              doctors: resourceRepositories.doctors,
              schedules: resourceRepositories.schedules,
              queues: resourceRepositories.queues,
            })
            : name === 'queues'
              ? createQueueService({
                queues: repository,
                reservations: resourceRepositories.reservations,
                schedules: resourceRepositories.schedules,
                doctors: resourceRepositories.doctors,
                patients: resourceRepositories.patients,
                services: resourceRepositories.services,
              })
              : createResourceService(repository),
  ]),
);

module.exports = { resourceServices };
