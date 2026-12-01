const path = require('path');
const dotenv = require('dotenv');

const envFile = path.resolve(__dirname, '../../.env');
const result = dotenv.config({ path: envFile, quiet: true });

if (result.error && result.error.code !== 'ENOENT') {
  throw new Error('Gagal membaca konfigurasi environment backend.');
}

module.exports = envFile;
