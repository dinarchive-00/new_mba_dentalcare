exports.up = (pgm) => {
  pgm.sql(`
    ALTER TABLE queues DROP CONSTRAINT queues_status_check;
    ALTER TABLE queues ADD CONSTRAINT queues_status_check CHECK (status IN ('waiting', 'present', 'called', 'in_progress', 'completed', 'cancelled', 'late'));
    ALTER TABLE reservations DROP CONSTRAINT reservations_status_check;
    ALTER TABLE reservations ADD CONSTRAINT reservations_status_check CHECK (status IN ('confirmed', 'waiting', 'present', 'called', 'in_progress', 'completed', 'cancelled', 'late'));
  `);
};
exports.down = (pgm) => {
  pgm.sql(`
    DO $$
    BEGIN
      IF EXISTS (SELECT 1 FROM queues WHERE status = 'late')
        OR EXISTS (SELECT 1 FROM reservations WHERE status = 'late') THEN
        RAISE EXCEPTION 'Cannot roll back late status while late records exist. Resolve them explicitly before retrying.';
      END IF;
    END $$;
    ALTER TABLE queues DROP CONSTRAINT queues_status_check;
    ALTER TABLE queues ADD CONSTRAINT queues_status_check CHECK (status IN ('waiting', 'present', 'called', 'in_progress', 'completed', 'cancelled'));
    ALTER TABLE reservations DROP CONSTRAINT reservations_status_check;
    ALTER TABLE reservations ADD CONSTRAINT reservations_status_check CHECK (status IN ('confirmed', 'waiting', 'present', 'called', 'in_progress', 'completed', 'cancelled'));
  `);
};
