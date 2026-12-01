const STATUS_TRANSITIONS = Object.freeze({
  confirmed: ['waiting', 'cancelled'],
  waiting: ['present', 'called', 'late', 'cancelled'],
  present: ['called', 'in_progress', 'cancelled'],
  called: ['in_progress', 'late', 'cancelled'],
  in_progress: ['completed'],
  late: ['present'],
  completed: [],
  cancelled: [],
});

module.exports = STATUS_TRANSITIONS;