const { doctors, weeklyAssignments: assignments } = require('../../data/officialDoctorRoster');

exports.up = (pgm) => {
  pgm.sql(`
    INSERT INTO branches (id, name) VALUES ('gunung-anyar', 'Gunung Anyar')
    ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

    ALTER TABLE doctors ALTER COLUMN specialty DROP NOT NULL;
    ALTER TABLE doctors ADD CONSTRAINT doctors_id_branch_unique UNIQUE (id, branch_id);

    CREATE TABLE doctor_weekly_schedules (
      id TEXT PRIMARY KEY,
      branch_id TEXT NOT NULL REFERENCES branches(id),
      doctor_id TEXT NOT NULL REFERENCES doctors(id),
      weekday SMALLINT NOT NULL CHECK (weekday BETWEEN 1 AND 7),
      shift TEXT NOT NULL CHECK (shift IN ('pagi', 'siang')),
      start_time TIME NOT NULL,
      end_time TIME NOT NULL CHECK (end_time > start_time),
      CONSTRAINT doctor_weekly_schedules_doctor_branch_fk
        FOREIGN KEY (doctor_id, branch_id) REFERENCES doctors(id, branch_id),
      UNIQUE (doctor_id, weekday, shift)
    );
    CREATE INDEX doctor_weekly_schedules_branch_weekday_idx
      ON doctor_weekly_schedules(branch_id, weekday, shift);

    UPDATE doctors SET is_active = FALSE WHERE id IN (
      'doctor-demo-001', 'doctor-demo-002', 'doctor-demo-003'
    );
    UPDATE schedules SET is_active = FALSE WHERE doctor_id IN (
      'doctor-demo-001', 'doctor-demo-002', 'doctor-demo-003'
    );
  `);

  const values = doctors.map(({ id, name }) => `('${id}', '${name}')`).join(',');
  pgm.sql(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1
        FROM (VALUES ${values}) AS official(id, name)
        JOIN doctors d ON d.id = official.id
      ) THEN
        RAISE EXCEPTION 'An official roster doctor ID already exists; reconcile existing records before applying this migration.';
      END IF;

      IF EXISTS (
        SELECT 1
        FROM (VALUES ${values}) AS official(id, name)
        JOIN doctors d ON d.branch_id = 'gunung-anyar' AND lower(trim(d.name)) = lower(official.name)
        WHERE d.id <> official.id
      ) THEN
        RAISE EXCEPTION 'A doctor with an official Gunung Anyar name already exists under a different ID; reconcile existing references before seeding.';
      END IF;
    END $$;
  `);

  const doctorValues = doctors.map(({ id, name, branchId, isActive }) => `('${id}', '${branchId}', '${name}', NULL, ${isActive})`).join(',');
  pgm.sql(`
    INSERT INTO doctors (id, branch_id, name, specialty, is_active) VALUES ${doctorValues}
    ON CONFLICT (id) DO UPDATE SET
      branch_id = EXCLUDED.branch_id,
      name = EXCLUDED.name,
      specialty = NULL,
      is_active = TRUE;
  `);

  const assignmentValues = assignments.map((assignment, index) => (
    `('weekly-ga-${String(index + 1).padStart(3, '0')}', '${assignment.branchId}', '${assignment.doctorId}', ${assignment.weekday}, '${assignment.shift}', '${assignment.startTime}', '${assignment.endTime}')`
  )).join(',');
  pgm.sql(`
    INSERT INTO doctor_weekly_schedules (id, branch_id, doctor_id, weekday, shift, start_time, end_time)
    VALUES ${assignmentValues};
  `);
};

exports.down = () => {
  throw new Error(
    'The official roster migration is forward-only. It changes doctor records and disables demo schedules; restore from a verified backup or prepare a dedicated corrective migration instead of rolling it back.',
  );
};
