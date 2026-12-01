const pool = require('./database');

async function main() {
  try {
    const { rows } = await pool.query('SELECT 1 AS ok, current_database() AS database');
    if (rows[0]?.ok !== 1) throw new Error('Connection check did not return the expected result.');
    process.stdout.write(`Koneksi database berhasil (SELECT 1). Database: ${rows[0].database}.\n`);
  } catch (error) {
    const code = typeof error.code === 'string' ? ` Kode: ${error.code}.` : '';
    process.stderr.write(`Koneksi database gagal.${code} Detail disamarkan untuk melindungi kredensial.\n`);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
