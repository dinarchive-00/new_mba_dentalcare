const { Pool } = require('pg');

require('./loadEnv');

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL belum tersedia. Pastikan backend/.env dimuat sebelum database.js.');
}

const pool = new Pool({ connectionString });

module.exports = pool;
