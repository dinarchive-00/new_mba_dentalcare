
const pool = require('../config/masterDatabase');

function mapDoctor(row) {
  return {
    id: row.id,
    branchId: row.branch_id,
    name: row.name,
    specialty: row.specialty,
    isActive: row.is_active,
    serviceIds: row.service_ids || [],
  };
}

function mapService(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    isActive: row.is_active,
  };
}

function createPostgresMasterRepository() {
  async function findDoctors(query = {}) {
    const values = [];
    const conditions = [];

    if (query.branchId) {
      values.push(query.branchId);
      conditions.push(`d.branch_id = $${values.length}`);
    }

    if (query.activeOnly) {
      conditions.push('d.is_active = TRUE');
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    const result = await pool.query(
      `
        SELECT
          d.id,
          d.branch_id,
          d.name,
          d.specialty,
          d.is_active,
          COALESCE(
            ARRAY_AGG(ds.service_id)
              FILTER (WHERE ds.service_id IS NOT NULL),
            ARRAY[]::TEXT[]
          ) AS service_ids
        FROM doctors d
        LEFT JOIN doctor_services ds ON ds.doctor_id = d.id
        ${where}
        GROUP BY d.id
        ORDER BY d.name
      `,
      values
    );

    return result.rows.map(mapDoctor);
  }

  async function findDoctorById(id) {
    const result = await pool.query(
      `
        SELECT
          d.id,
          d.branch_id,
          d.name,
          d.specialty,
          d.is_active,
          COALESCE(
            ARRAY_AGG(ds.service_id)
              FILTER (WHERE ds.service_id IS NOT NULL),
            ARRAY[]::TEXT[]
          ) AS service_ids
        FROM doctors d
        LEFT JOIN doctor_services ds ON ds.doctor_id = d.id
        WHERE d.id = $1
        GROUP BY d.id
      `,
      [id]
    );

    return result.rows[0] ? mapDoctor(result.rows[0]) : null;
  }

  async function findServices() {
    const result = await pool.query(
      `
        SELECT id, name, description, is_active
        FROM services
        ORDER BY id
      `
    );

    return result.rows.map(mapService);
  }

  async function findServiceById(id) {
    const result = await pool.query(
      `
        SELECT id, name, description, is_active
        FROM services
        WHERE id = $1
      `,
      [id]
    );

    return result.rows[0] ? mapService(result.rows[0]) : null;
  }

  return {
    findBranches: async () => {
      const result = await pool.query(
        'SELECT id, name FROM branches ORDER BY name'
      );

      return result.rows.map((row) => ({
        id: row.id,
        name: row.name,
      }));
    },

    doctors: {
      findAll: findDoctors,
      findById: findDoctorById,
    },

    services: {
      findAll: findServices,
      findById: findServiceById,
    },
  };
}

module.exports = createPostgresMasterRepository;
