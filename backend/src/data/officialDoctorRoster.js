const doctors = [
  { id: 'doctor-ga-anisa', name: 'Drg. Anisa', branchId: 'gunung-anyar', isActive: true },
  { id: 'doctor-ga-farah', name: 'Drg. Farah', branchId: 'gunung-anyar', isActive: true },
  { id: 'doctor-ga-jasmine', name: 'Drg. Jasmine', branchId: 'gunung-anyar', isActive: true },
  { id: 'doctor-ga-amelia', name: 'Drg. Amelia', branchId: 'gunung-anyar', isActive: true },
  { id: 'doctor-ga-erika', name: 'Drg. Erika', branchId: 'gunung-anyar', isActive: true },
  { id: 'doctor-ga-fatuur', name: 'Drg. Fatuur', branchId: 'gunung-anyar', isActive: true },
  { id: 'doctor-ga-novi', name: 'Drg. Novi', branchId: 'gunung-anyar', isActive: true },
  { id: 'doctor-ga-nabil', name: 'Drg. Nabil', branchId: 'gunung-anyar', isActive: true },
  { id: 'doctor-ga-yessy', name: 'Drg. Yessy', branchId: 'gunung-anyar', isActive: true },
  { id: 'doctor-ga-iman', name: 'Drg. Iman', branchId: 'gunung-anyar', isActive: true },
  { id: 'doctor-ga-furqan', name: 'Drg. Furqan', branchId: 'gunung-anyar', isActive: true },
  { id: 'doctor-ga-widi', name: 'Drg. Widi', branchId: 'gunung-anyar', isActive: true },
];

const weeklyPattern = [
  [1, 'pagi', ['fatuur', 'yessy']], [1, 'siang', ['novi', 'jasmine']],
  [2, 'pagi', ['furqan', 'fatuur']], [2, 'siang', ['farah', 'widi']],
  [3, 'pagi', ['furqan', 'iman']], [3, 'siang', ['novi', 'jasmine']],
  [4, 'pagi', ['yessy', 'widi']], [4, 'siang', ['yessy', 'amelia']],
  [5, 'pagi', ['erika', 'jasmine']], [5, 'siang', ['jasmine', 'widi']],
  [6, 'pagi', ['novi', 'anisa']], [6, 'siang', ['farah', 'widi']],
  [7, 'pagi', ['yessy', 'nabil']], [7, 'siang', ['nabil', 'erika']],
];

const hours = { pagi: { startTime: '08:00', endTime: '13:00' }, siang: { startTime: '14:00', endTime: '19:00' } };
const doctorIdBySlug = new Map(doctors.map((doctor) => [doctor.id.slice('doctor-ga-'.length), doctor.id]));
const weeklyAssignments = weeklyPattern.flatMap(([weekday, shift, slugs]) => slugs.map((slug) => ({
  branchId: 'gunung-anyar',
  weekday,
  shift,
  doctorId: doctorIdBySlug.get(slug),
  ...hours[shift],
})));

module.exports = { doctors, weeklyAssignments };
