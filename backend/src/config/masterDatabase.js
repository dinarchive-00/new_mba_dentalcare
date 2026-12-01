
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

require('./loadEnv');

const connectionString = process.env.MASTER_DATABASE_URL;

if (!connectionString) {
  throw new Error('MASTER_DATABASE_URL belum tersedia.');
}

const caPath = path.resolve(
  __dirname,
  '../../certs/supabase-ca.crt'
);

if (!fs.existsSync(caPath)) {
  throw new Error('Sertifikat Supabase tidak ditemukan.');
}

const ca = fs.readFileSync(caPath, 'utf8');
const url = new URL(connectionString);

// Gunakan CA secara eksplisit agar sertifikat diverifikasi.
url.searchParams.delete('sslmode');

const pool = new Pool({
  connectionString: url.toString(),
  ssl: {
    ca,
    rejectUnauthorized: true,
  },
});

module.exports = pool;
