
const assert = require('node:assert/strict');
const { once } = require('node:events');
const test = require('node:test');
const app = require('../src/app');

test('doctor and service master data are read-only through the API', async () => {
  const server = app.listen(0);
  await once(server, 'listening');

  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  async function request(path, method = 'GET') {
    return fetch(`${baseUrl}${path}`, { method });
  }

  try {
    // 1. GET daftar dokter dan layanan harus berhasil.
    const doctorsResponse = await request('/api/doctors');
    const servicesResponse = await request('/api/services');

    assert.equal(doctorsResponse.status, 200);
    assert.equal(servicesResponse.status, 200);

    const doctors = (await doctorsResponse.json()).data;
    const services = (await servicesResponse.json()).data;

    assert.ok(Array.isArray(doctors));
    assert.ok(Array.isArray(services));
    assert.ok(doctors.length > 0);
    assert.ok(services.length > 0);

    // 2. GET berdasarkan ID harus berhasil.
    const doctorResponse = await request('/api/doctors/doctor-ga-anisa');
    const serviceResponse = await request('/api/services/service-001');

    assert.equal(doctorResponse.status, 200);
    assert.equal(serviceResponse.status, 200);

    const doctor = (await doctorResponse.json()).data;
    const service = (await serviceResponse.json()).data;

    assert.equal(doctor.id, 'doctor-ga-anisa');
    assert.equal(service.id, 'service-001');

    // 3. POST, PUT, dan DELETE tidak boleh tersedia.
    const writeRequests = [
      request('/api/doctors', 'POST'),
      request('/api/doctors/doctor-ga-anisa', 'PUT'),
      request('/api/doctors/doctor-ga-anisa', 'DELETE'),
      request('/api/services', 'POST'),
      request('/api/services/service-001', 'PUT'),
      request('/api/services/service-001', 'DELETE'),
    ];

    const writeResponses = await Promise.all(writeRequests);

    for (const response of writeResponses) {
      assert.equal(response.status, 404);
    }

    // 4. Pastikan data tetap dapat dibaca setelah percobaan operasi tulis.
    const doctorsAfter = await request('/api/doctors');
    const servicesAfter = await request('/api/services');

    assert.equal(doctorsAfter.status, 200);
    assert.equal(servicesAfter.status, 200);

    const doctorsAfterData = (await doctorsAfter.json()).data;
    const servicesAfterData = (await servicesAfter.json()).data;

    assert.equal(doctorsAfterData.length, doctors.length);
    assert.equal(servicesAfterData.length, services.length);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});
