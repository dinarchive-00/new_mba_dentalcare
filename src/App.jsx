import { useEffect, useRef, useState } from 'react'
import {
  LayoutDashboard,
  ClipboardList,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Stethoscope,
  ShieldCheck,
  Activity,
  Smile,
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  UserRound,
  ChevronLeft,
ChevronRight,
CircleHelp,
Settings2,
} from 'lucide-react'
import './App.css'
import './review.css'

const serviceIcons = [
  Stethoscope,
  ShieldCheck,
  Activity,
  Smile,
]

async function getApiData(path, options) {
  const response = await fetch(`/api/${path}`, options)
  if (!response.ok) throw new Error(`Gagal memuat ${path}.`)
  const result = await response.json()
  return result.data
}

async function postApiData(path, payload) {
  const response = await fetch(`/api/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(result.error || 'Permintaan tidak dapat diproses.')
    error.status = response.status
    throw error
  }
  return { status: response.status, data: result.data }
}

async function patchApiData(path, payload) {
  const response = await fetch(`/api/${path}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(result.error || 'Perubahan tidak dapat disimpan.')
    error.status = response.status
    throw error
  }
  return result.data
}

function toRecordList(value) {
  if (!Array.isArray(value)) throw new Error('Format data tidak sesuai. Silakan muat ulang.');
  return value.filter((record) => record && typeof record === 'object' && !Array.isArray(record));
}

function IdentityMismatchDialog({ onClose }) {
  return (
    <div className="identity-dialog-backdrop">
      <section className="identity-dialog" role="alertdialog" aria-modal="true" aria-labelledby="identity-dialog-title" aria-describedby="identity-dialog-description">
        <div className="eyebrow"><span /> VERIFIKASI IDENTITAS</div>
        <h2 id="identity-dialog-title">NIK telah digunakan</h2>
        <p id="identity-dialog-description">NIK ini terdaftar dengan nama yang berbeda. Periksa kembali NIK dan nama lengkap Anda. Jika data tetap tidak cocok, silakan hubungi Frontline.</p>
        <button className="button button-dark" type="button" onClick={onClose}>Periksa kembali <span>?</span></button>
      </section>
    </div>
  )
}


function FrontlineShell({ active, onLogout, onNavigate, children }) {
  const [scheduleOpen, setScheduleOpen] = useState(active === 'schedules' || active === 'reservations')

  return (
    <div className="frontline-shell">
      <aside className="frontline-sidebar">
        <a
          className="frontline-brand"
          href="/frontline/dashboard"
          onClick={(event) => {
            event.preventDefault()
            onNavigate('frontlineDashboard')
          }}
        >
          <span className="frontline-brand-mark">
  <Smile size={23} strokeWidth={1.8} />
</span>
          <span>
            <strong>MBA</strong>
            <small>DENTALCARE</small>
          </span>
        </a>

        <nav aria-label="Navigasi Frontline">
          <a
            className={active === 'dashboard' ? 'is-active' : ''}
            href="/frontline/dashboard"
            onClick={(event) => {
              event.preventDefault()
              onNavigate('frontlineDashboard')
            }}
          >
            <span><LayoutDashboard size={18} strokeWidth={1.8} /></span>
            Dashboard
          </a>

          <a
            className={active === 'queues' ? 'is-active' : ''}
            href="/frontline/queues"
            onClick={(event) => {
              event.preventDefault()
              onNavigate('queues')
            }}
          >
            <span><ClipboardList size={18} strokeWidth={1.8} /></span>
            Daftar Antrean
          </a>

          <button
            className="frontline-nav-group"
            aria-expanded={scheduleOpen}
            onClick={() => setScheduleOpen((open) => !open)}
          >
            <span><CalendarDays size={18} strokeWidth={1.8} /></span>
            Manajemen Jadwal
            <b>
              {scheduleOpen
                ? <ChevronUp size={15} />
                : <ChevronDown size={15} />}
            </b>
          </button>

          {scheduleOpen && (
            <div className="frontline-subnav">
              <a
                href="/frontline/schedules"
                onClick={(event) => {
                  event.preventDefault()
                  onNavigate('scheduleManagement')
                }}
              >
                Jadwal Dokter
              </a>
              <a
                href="/frontline/reservations"
                onClick={(event) => {
                  event.preventDefault()
                  onNavigate('reservations')
                }}
              >
                Reservasi
              </a>
            </div>
          )}
        </nav>

        <button className="frontline-logout" onClick={onLogout}>
          Keluar
        </button>
      </aside>

      <div className="frontline-main">
        <header className="frontline-topbar">
          <strong>MBA Dentalcare</strong>
        </header>
        {children}
      </div>
    </div>
  )
}

function localDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return `${values.year}-${values.month}-${values.day}`
}

function addLocalDateDays(dateString, days) {
  const [year, month, day] = dateString.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + days))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`
}

function formatClinicDate(dateString) {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(new Date(`${dateString}T00:00:00Z`))
}

function ScheduleManagement({ onLogout, onNavigate }) {
  const today = localDateString()
  const lastDate = addLocalDateDays(today, 13)
  const startOfWeek = (value) => addLocalDateDays(value, -new Date(`${value}T00:00:00Z`).getUTCDay())
  const [weekStart, setWeekStart] = useState(() => startOfWeek(today))
  const [doctors, setDoctors] = useState([])
  const [schedules, setSchedules] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [actionOpen, setActionOpen] = useState(false)
  const [modalMode, setModalMode] = useState('')
  const [editingSchedule, setEditingSchedule] = useState(null)
  const [createForm, setCreateForm] = useState({ date: today, doctorMorning: '', doctorAfternoon: '' })
  const [editForm, setEditForm] = useState({ date: '', shift: '', doctorId: '' })
  const [formError, setFormError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([getApiData('doctors', { signal: controller.signal }), getApiData('schedules', { signal: controller.signal })])
      .then(([doctorData, scheduleData]) => {
        if (!Array.isArray(doctorData) || !Array.isArray(scheduleData)) throw new Error('Format data dokter atau jadwal tidak sesuai.')
        if (!controller.signal.aborted) { setDoctors(doctorData); setSchedules(scheduleData) }
      })
      .catch(() => { if (!controller.signal.aborted) setError('Data dokter atau jadwal gagal dimuat. Periksa koneksi server, lalu muat ulang.') })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [reloadKey])

  const weekDates = Array.from({ length: 7 }, (_, index) => addLocalDateDays(weekStart, index))
  const doctorById = new Map(doctors.map((doctor) => [doctor.id, doctor]))
  const currentSchedules = schedules.filter((schedule) => schedule.isActive)
  const calendarDoctors = [...doctors]
  currentSchedules.forEach((schedule) => {
    if (!calendarDoctors.some((doctor) => doctor.id === schedule.doctorId)) calendarDoctors.push({ id: schedule.doctorId, name: 'Dokter tidak ditemukan' })
  })
  const activeDoctors = doctors.filter((doctor) => doctor.isActive !== false)
  const formatShortDate = (value) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(`${value}T00:00:00Z`))
  const rangeTitle = `${formatShortDate(weekDates[0])} – ${formatShortDate(weekDates[6])} ${weekDates[6].slice(0, 4)}`
  const dayNames = weekDates.map((value) => new Intl.DateTimeFormat('id-ID', { weekday: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(`${value}T00:00:00Z`)))

  function openCreateModal() {
    setCreateForm({ date: today, doctorMorning: '', doctorAfternoon: '' }); setFormError(''); setModalMode('create'); setActionOpen(false)
  }
  function openEditModal(schedule) {
    setEditingSchedule(schedule); setEditForm({ date: schedule.date, shift: schedule.shift, doctorId: schedule.doctorId }); setFormError(''); setModalMode('edit')
  }
  async function handleCreateSchedules(event) {
    event.preventDefault(); setFormError('')
    const { date, doctorMorning, doctorAfternoon } = createForm
    const choices = [doctorMorning && { doctorId: doctorMorning, shift: 'pagi' }, doctorAfternoon && { doctorId: doctorAfternoon, shift: 'siang' }].filter(Boolean)
    if (!choices.length) { setFormError('Pilih setidaknya satu dokter untuk jadwal.'); return }
    if (date < today || date > lastDate) { setFormError(`Tanggal harus berada antara ${formatClinicDate(today)} dan ${formatClinicDate(lastDate)}.`); return }
    setSaving(true); const createdSchedules = []
    try {
      for (const choice of choices) {
        const result = await postApiData('schedules', { ...choice, date })
        if (result.status !== 201 || !result.data?.id || result.data.date !== date || result.data.shift !== choice.shift || result.data.doctorId !== choice.doctorId) throw new Error('Server tidak mengonfirmasi penyimpanan jadwal.')
        createdSchedules.push(result.data)
      }
      setSchedules((current) => [...current, ...createdSchedules]); setModalMode(''); setSuccess('Jadwal berhasil ditambahkan.')
    } catch (requestError) {
      if (createdSchedules.length) setSchedules((current) => [...current, ...createdSchedules])
      setFormError(requestError.status === 409 ? 'Jadwal dokter untuk tanggal dan shift tersebut sudah tersedia.' : requestError.message || 'Jadwal gagal disimpan.')
    } finally { setSaving(false) }
  }
  async function handleUpdateSchedule(event) {
    event.preventDefault(); if (!editingSchedule) return; setFormError('')
    if (!editForm.doctorId) { setFormError('Pilih dokter terlebih dahulu.'); return }
    if (!editForm.date || editForm.date < today || editForm.date > lastDate) { setFormError(`Tanggal harus berada antara ${formatClinicDate(today)} dan ${formatClinicDate(lastDate)}.`); return }
    if (editingSchedule.bookedCount > 0) { setFormError('Jadwal dengan reservasi tidak dapat diubah.'); return }
    setSaving(true)
    try {
      const response = await fetch(`/api/schedules/${encodeURIComponent(editingSchedule.id)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editForm) })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) { const updateError = new Error(payload.error || 'Jadwal gagal diubah.'); updateError.status = response.status; throw updateError }
      const updated = payload.data
      if (!updated?.id || updated.id !== editingSchedule.id || updated.date !== editForm.date || updated.shift !== editForm.shift || updated.doctorId !== editForm.doctorId) throw new Error('Server tidak mengonfirmasi perubahan jadwal dengan benar.')
      setSchedules((current) => current.map((item) => item.id === updated.id ? updated : item)); setModalMode(''); setEditingSchedule(null); setSuccess('Jadwal berhasil diubah.')
    } catch (requestError) { setFormError(requestError.message || 'Jadwal gagal diubah.') }
    finally { setSaving(false) }
  }
  const formatDate = (value) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(new Date(`${value}T00:00:00Z`))

  return (
    <FrontlineShell active="schedules" onLogout={onLogout} onNavigate={onNavigate}>
      <main className="service-page schedule-management-page weekly-schedule-page">
        <section className="weekly-schedule-content">
          <div className="frontline-breadcrumb">Manajemen Jadwal <span>/</span> Jadwal Dokter</div>
          <div className="weekly-schedule-heading"><div><h1>Jadwal Dokter</h1><p>Kalender jadwal praktik mingguan</p></div><div className="schedule-action-menu"><button type="button" className="schedule-action-trigger" aria-expanded={actionOpen} onClick={() => setActionOpen((open) => !open)}>Tindakan <Settings2 size={16} strokeWidth={1.8} /></button>{actionOpen && <div className="schedule-action-options"><button type="button" onClick={openCreateModal}>Tambah Jadwal</button><button type="button" onClick={() => { setActionOpen(false); setSuccess('Pilih blok jadwal pada kalender untuk mengubahnya.') }}>Ubah Jadwal</button></div>}</div></div>
          {success && <p className="schedule-feedback schedule-success" role="status">{success}</p>}{error && <p className="schedule-feedback schedule-error" role="alert">{error}<button type="button" onClick={() => { setLoading(true); setError(''); setReloadKey((value) => value + 1) }}>Muat ulang</button></p>}
          <div className="weekly-calendar-toolbar"><div className="weekly-calendar-navigation"><button
  type="button"
  aria-label="Minggu sebelumnya"
  onClick={() => setWeekStart((current) => addLocalDateDays(current, -7))}
>
  <ChevronLeft size={18} />
</button>

<button
  type="button"
  aria-label="Minggu berikutnya"
  onClick={() => setWeekStart((current) => addLocalDateDays(current, 7))}
>
  <ChevronRight size={18} />
</button><strong>{rangeTitle}</strong><label className="calendar-date-picker" aria-label="Pilih tanggal">
  <CalendarDays size={17} />
  <input
    type="date"
    value={weekStart}
    onChange={(event) => event.target.value && setWeekStart(startOfWeek(event.target.value))}
  />
</label><button type="button" className="today-button" onClick={() => setWeekStart(startOfWeek(today))}>Hari Ini</button></div><span className="calendar-timezone">Waktu Indonesia Barat</span></div>
          {loading && <p className="reservation-message" role="status">Memuat jadwal dokter...</p>}
          {!loading && <div className="weekly-calendar-scroll"><div className="weekly-calendar" role="table" aria-label="Kalender jadwal dokter mingguan"><div className="weekly-calendar-header" role="row"><div className="doctor-column-heading" role="columnheader">Dokter</div>{weekDates.map((value, index) => <div className={`calendar-day-heading ${value === today ? 'is-today' : ''}`} role="columnheader" key={value}><span>{dayNames[index]}</span><strong>{Number(value.slice(8, 10))}</strong><small>{formatShortDate(value)}</small></div>)}</div>{calendarDoctors.map((doctor) => <div className="weekly-calendar-row" role="row" key={doctor.id}><div className="calendar-doctor-name" role="rowheader">{doctor.name}</div>{weekDates.map((value) => { const daySchedules = currentSchedules.filter((schedule) => schedule.doctorId === doctor.id && schedule.date === value).sort((a, b) => (a.shift === 'pagi' ? 0 : 1) - (b.shift === 'pagi' ? 0 : 1) || String(a.startTime).localeCompare(String(b.startTime))); return <div className={`calendar-day-cell ${value === today ? 'is-today' : ''}`} role="cell" key={`${doctor.id}-${value}`}>{daySchedules.map((schedule) => <button type="button" className={`schedule-calendar-block shift-${schedule.shift}`} key={schedule.id} onClick={() => openEditModal(schedule)} aria-label={`Ubah jadwal ${doctor.name}, ${schedule.shift}, ${formatDate(schedule.date)}`}><strong>Shift {schedule.shift === 'pagi' ? 'Pagi' : 'Siang'}</strong><span>{schedule.startTime}&ndash;{schedule.endTime}</span></button>)}</div>})}</div>)}{!calendarDoctors.length && <div className="weekly-calendar-empty">Belum ada data dokter dari API.</div>}</div></div>}
        </section>
        {modalMode && <div className="schedule-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setModalMode('') }}><section className="schedule-modal" role="dialog" aria-modal="true" aria-labelledby="schedule-modal-title"><header><div><h2 id="schedule-modal-title">{modalMode === 'create' ? 'Tambah Jadwal Dokter' : 'Ubah Jadwal Dokter'}</h2><p>{modalMode === 'create' ? 'Masukkan informasi jadwal praktik dokter.' : 'Perbarui jadwal praktik dokter.'}</p></div><button type="button" aria-label="Tutup" onClick={() => setModalMode('')} disabled={saving}>×</button></header>{modalMode === 'create' ? <form onSubmit={handleCreateSchedules}><label className="schedule-modal-field">Tanggal<input type="date" min={today} max={lastDate} value={createForm.date} onChange={(event) => setCreateForm((current) => ({ ...current, date: event.target.value }))} required /></label><div className="schedule-modal-shifts"><div className="schedule-modal-shift morning"><strong>Pagi</strong><span>08.00 &ndash; 13.00</span></div><div className="schedule-modal-shift afternoon"><strong>Siang</strong><span>14.00 &ndash; 19.00</span></div></div><div className="schedule-modal-doctors"><label className="schedule-modal-field">Dokter 1<select value={createForm.doctorMorning} onChange={(event) => setCreateForm((current) => ({ ...current, doctorMorning: event.target.value }))}><option value="">Cari atau pilih dokter...</option>{activeDoctors.map((doctor) => <option value={doctor.id} key={doctor.id}>{doctor.name}</option>)}</select></label><label className="schedule-modal-field">Dokter 2<select value={createForm.doctorAfternoon} onChange={(event) => setCreateForm((current) => ({ ...current, doctorAfternoon: event.target.value }))}><option value="">Cari atau pilih dokter...</option>{activeDoctors.map((doctor) => <option value={doctor.id} key={doctor.id}>{doctor.name}</option>)}</select></label></div>{formError && <p className="schedule-feedback schedule-error" role="alert">{formError}</p>}<footer><button type="button" className="schedule-modal-cancel" onClick={() => setModalMode('')} disabled={saving}>Batal</button><button type="submit" className="schedule-modal-submit" disabled={saving || !activeDoctors.length}>{saving ? 'Menyimpan...' : 'Tambah Jadwal'}</button></footer></form> : <form onSubmit={handleUpdateSchedule}><label className="schedule-modal-field">Tanggal<input type="date" min={today} max={lastDate} value={editForm.date} onChange={(event) => setEditForm((current) => ({ ...current, date: event.target.value }))} required /></label><div className="schedule-modal-shifts"><label className={`schedule-modal-shift morning ${editForm.shift === 'pagi' ? 'selected' : ''}`}><input type="radio" name="edit-shift" value="pagi" checked={editForm.shift === 'pagi'} onChange={(event) => setEditForm((current) => ({ ...current, shift: event.target.value }))} /><strong>Pagi</strong><span>08.00 � 13.00</span></label><label className={`schedule-modal-shift afternoon ${editForm.shift === 'siang' ? 'selected' : ''}`}><input type="radio" name="edit-shift" value="siang" checked={editForm.shift === 'siang'} onChange={(event) => setEditForm((current) => ({ ...current, shift: event.target.value }))} /><strong>Siang</strong><span>14.00 � 19.00</span></label></div><label className="schedule-modal-field">Dokter<select value={editForm.doctorId} onChange={(event) => setEditForm((current) => ({ ...current, doctorId: event.target.value }))} required><option value="">Pilih dokter</option>{activeDoctors.map((doctor) => <option value={doctor.id} key={doctor.id}>{doctor.name}</option>)}</select></label>{editingSchedule?.bookedCount > 0 && <p className="schedule-feedback schedule-error" role="alert">Jadwal ini memiliki reservasi dan tidak dapat diubah.</p>}{formError && <p className="schedule-feedback schedule-error" role="alert">{formError}</p>}<footer><button type="button" className="schedule-modal-cancel" onClick={() => setModalMode('')} disabled={saving}>Batal</button><button type="submit" className="schedule-modal-submit" disabled={saving || editingSchedule?.bookedCount > 0 || !activeDoctors.some((doctor) => doctor.id === editForm.doctorId)}>{saving ? 'Menyimpan...' : 'Ubah'}</button></footer></form>}</section></div>}
      </main>
    </FrontlineShell>
  )
}

function ReservationList({ onLogout, onNavigate }) {
  const [reservations, setReservations] = useState([])
  const [patients, setPatients] = useState([])
  const [services, setServices] = useState([])
  const [doctors, setDoctors] = useState([])
  const [schedules, setSchedules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedReservation, setSelectedReservation] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    setLoading(true)
    setError('')

    Promise.all([
      getApiData('reservations', { signal: controller.signal }),
      getApiData('patients', { signal: controller.signal }),
      getApiData('services', { signal: controller.signal }),
      getApiData('doctors', { signal: controller.signal }),
      getApiData('schedules', { signal: controller.signal }),
    ])
      .then(([reservationData, patientData, serviceData, doctorData, scheduleData]) => {
        if (controller.signal.aborted) return

        setReservations(toRecordList(reservationData))
        setPatients(toRecordList(patientData))
        setServices(toRecordList(serviceData))
        setDoctors(toRecordList(doctorData))
        setSchedules(toRecordList(scheduleData))
      })
      .catch((requestError) => {
        if (controller.signal.aborted) return
        setError(requestError.status === 401
          ? 'Sesi Frontline berakhir. Silakan login kembali.'
          : 'Daftar reservasi gagal dimuat. Periksa koneksi server, lalu coba lagi.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [reloadKey])

  const patientById = new Map(patients.map((item) => [item.id, item]))
  const serviceById = new Map(services.map((item) => [item.id, item]))
  const doctorById = new Map(doctors.map((item) => [item.id, item]))
  const scheduleById = new Map(schedules.map((item) => [item.id, item]))

  const statusLabels = {
    confirmed: 'Dikonfirmasi',
    waiting: 'Menunggu',
    present: 'Hadir',
    called: 'Dipanggil',
    in_progress: 'Sedang dilayani',
    late: 'Terlambat',
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
  }

  const formatDate = (value) => {
    if (!value) return '-'
    const date = new Date(`${value}T00:00:00Z`)
    if (Number.isNaN(date.getTime())) return '-'
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'long',
      timeZone: 'Asia/Jakarta',
    }).format(date)
  }

  const normalizedSearch = search.trim().toLocaleLowerCase('id')

  const filteredReservations = reservations.filter((reservation) => {
    const patient = patientById.get(reservation.patientId)
    const service = serviceById.get(reservation.serviceId)
    const doctor = doctorById.get(reservation.doctorId)
    const schedule = scheduleById.get(reservation.scheduleId)

    const searchableText = [
      reservation.id,
      reservation.queueNumber,
      patient?.name,
      patient?.nik,
      service?.name,
      doctor?.name,
    ].filter(Boolean).join(' ').toLocaleLowerCase('id')

    const matchesSearch = searchableText.includes(normalizedSearch)
    const matchesStatus = !statusFilter || reservation.status === statusFilter

    return matchesSearch && matchesStatus
  })

  const confirmedCount = reservations.filter((item) => item.status === 'confirmed').length
  const completedCount = reservations.filter((item) => item.status === 'completed').length
  const cancelledCount = reservations.filter((item) => item.status === 'cancelled').length

  return (
    <FrontlineShell active="reservations" onLogout={onLogout} onNavigate={onNavigate}>
      <main className="service-page reservation-page">
        <section className="reservation-content">
          <div className="frontline-breadcrumb">
            Frontline <span>/</span> Manajemen Reservasi
          </div>

          <div className="schedule-management-heading">
            <div>
              <h1>Daftar Reservasi</h1>
              <p>Kelola dan pantau reservasi pasien klinik.</p>
            </div>
            <button
              type="button"
              className="reload-button"
              onClick={() => setReloadKey((value) => value + 1)}
              disabled={loading}
            >
              {loading ? 'Memuat...' : 'Muat Ulang'}
            </button>
          </div>

          <div className="reservation-summary">
            <article>
              <span>Total Reservasi</span>
              <strong>{reservations.length}</strong>
            </article>
            <article>
              <span>Dikonfirmasi</span>
              <strong>{confirmedCount}</strong>
            </article>
            <article>
              <span>Selesai</span>
              <strong>{completedCount}</strong>
            </article>
          </div>

          <div className="reservation-filters">
            <label className="reservation-search">
              Cari reservasi
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Nama pasien, NIK, atau nomor reservasi..."
              />
            </label>

            <label className="reservation-filter">
              Status reservasi
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="">Semua status</option>
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
          </div>

          {loading && (
            <p className="reservation-message" role="status">
              Memuat daftar reservasi...
            </p>
          )}

          {!loading && error && (
            <p className="reservation-message reservation-error" role="alert">
              {error}
            </p>
          )}

          {!loading && !error && filteredReservations.length === 0 && (
            <p className="reservation-message">
              {reservations.length
                ? 'Tidak ada reservasi yang sesuai dengan pencarian atau filter.'
                : 'Belum ada data reservasi.'}
            </p>
          )}

          {!loading && !error && filteredReservations.length > 0 && (
            <div className="reservation-table-wrap">
              <table className="reservation-table">
                <thead>
                  <tr>
                    <th>No. Reservasi</th>
                    <th>Pasien</th>
                    <th>Layanan</th>
                    <th>Dokter</th>
                    <th>Tanggal</th>
                    <th>Shift</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReservations.map((reservation) => {
                    const patient = patientById.get(reservation.patientId)
                    const service = serviceById.get(reservation.serviceId)
                    const doctor = doctorById.get(reservation.doctorId)
                    const schedule = scheduleById.get(reservation.scheduleId)

                    return (
                      <tr key={reservation.id}>
                        <td>
                          {reservation.id}
                          <small>
                            {reservation.queueNumber
                              ? `Antrean A${String(reservation.queueNumber).padStart(3, '0')}`
                              : 'Belum ada nomor antrean'}
                          </small>
                        </td>
                        <td>{patient?.name || 'Data pasien tidak ditemukan'}</td>
                        <td>{service?.name || '-'}</td>
                        <td>{doctor?.name || '-'}</td>
                        <td>{formatDate(schedule?.date)}</td>
                        <td>
                          {schedule?.shift === 'pagi'
                            ? 'Pagi'
                            : schedule?.shift === 'siang'
                              ? 'Siang'
                              : schedule?.shift || '-'}
                        </td>
                        <td>
                          <span className={`reservation-status is-${reservation.status}`}>
                            {statusLabels[reservation.status] || reservation.status}
                          </span>
                        </td>
                        <td>
                          <button
                            className="reservation-detail-button"
                            type="button"
                            onClick={() => setSelectedReservation(reservation)}
                          >
                            Detail
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {selectedReservation && (() => {
          const reservation = selectedReservation
          const patient = patientById.get(reservation.patientId)
          const service = serviceById.get(reservation.serviceId)
          const doctor = doctorById.get(reservation.doctorId)
          const schedule = scheduleById.get(reservation.scheduleId)

          return (
            <div
              className="identity-dialog-backdrop"
              role="presentation"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) setSelectedReservation(null)
              }}
            >
              <section
                className="reservation-detail"
                role="dialog"
                aria-modal="true"
                aria-labelledby="reservation-detail-title"
              >
                <div className="reservation-detail-heading">
                  <div>
                    <div className="frontline-breadcrumb">Detail Reservasi</div>
                    <h2 id="reservation-detail-title">Informasi Reservasi</h2>
                  </div>
                  <button
                    type="button"
                    className="reservation-detail-close"
                    onClick={() => setSelectedReservation(null)}
                    aria-label="Tutup detail"
                  >
                    ×
                  </button>
                </div>

                <dl>
                  <div><dt>Nomor reservasi</dt><dd>{reservation.id}</dd></div>
                  <div><dt>Nama pasien</dt><dd>{patient?.name || '-'}</dd></div>
                  <div><dt>NIK</dt><dd>{patient?.nik || '-'}</dd></div>
                  <div><dt>Nomor telepon</dt><dd>{patient?.phone || '-'}</dd></div>
                  <div><dt>Layanan</dt><dd>{service?.name || '-'}</dd></div>
                  <div><dt>Dokter</dt><dd>{doctor?.name || '-'}</dd></div>
                  <div><dt>Tanggal kunjungan</dt><dd>{formatDate(schedule?.date)}</dd></div>
                  <div><dt>Shift</dt><dd>{schedule?.shift || '-'}</dd></div>
                  <div><dt>Jenis kunjungan</dt><dd>{reservation.visitType === 'kontrol' ? 'Kontrol' : 'Pasien baru'}</dd></div>
                  <div><dt>Nomor antrean</dt><dd>{reservation.queueNumber ? `A${String(reservation.queueNumber).padStart(3, '0')}` : '-'}</dd></div>
                  <div><dt>Status reservasi</dt><dd>{statusLabels[reservation.status] || reservation.status}</dd></div>
                  <div><dt>Dibuat pada</dt><dd>{reservation.createdAt ? new Date(reservation.createdAt).toLocaleString('id-ID') : '-'}</dd></div>
                </dl>

                <button
                  type="button"
                  className="button button-dark"
                  onClick={() => setSelectedReservation(null)}
                >
                  Tutup
                </button>
              </section>
            </div>
          )
        })()}
      </main>
    </FrontlineShell>
  )
}

function FrontlineLogin({ onBack, onSuccess }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const response = await fetch('/api/auth/frontline/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error || 'Login gagal. Silakan coba lagi.')
      if (result.data?.role !== 'frontline') throw new Error('Server tidak mengonfirmasi role Frontline.')
      onSuccess()
    } catch (requestError) {
      setError(requestError.message || 'Server tidak dapat dihubungi. Periksa koneksi lalu coba lagi.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="service-page frontline-login-page">
      <header className="service-page-header"><button className="back-button" onClick={onBack} aria-label="Kembali ke beranda">?</button><span>Login Frontline</span></header>
      <section className="frontline-login-card">
        <div className="brand-mark login-brand-mark">?</div>
        <div className="eyebrow"><span /> AREA FRONTLINE</div>
        <h1>Selamat datang<br /><em>kembali.</em></h1>
        <p className="service-page-intro">Masuk untuk mengelola jadwal dokter dan reservasi pasien.</p>
        <form className="frontline-login-form" onSubmit={handleSubmit}>
          <label>Nama pengguna<input name="username" autoComplete="username" required value={username} onChange={(event) => setUsername(event.target.value)} /></label>
          <label>Kata sandi<input name="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-dark" type="submit" disabled={submitting}>{submitting ? 'Memeriksa...' : 'Masuk sebagai Frontline'} <span>?</span></button>
        </form>
      </section>
    </main>
  )
}


function FrontlineDashboard({ onHome, onReservations, onSchedules, onQueues, onLogout, onNavigate }) {
  return (
    <FrontlineShell active="dashboard" onLogout={onLogout} onNavigate={onNavigate}>
      <main className="service-page frontline-dashboard-page">
        <section className="frontline-dashboard-content">
          <h1>Hallo, Selamat Datang!</h1>
          <p>Berikut ringkasan aktivitas klinik hari ini</p>
        </section>
      </main>
    </FrontlineShell>
  )
}

function RegisteredQueueView({ onBack }) {
  const [entries, setEntries] = useState([]);
  const [doctorFilter, setDoctorFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentQueueNumbers, setCurrentQueueNumbers] = useState([]);
  const [currentLoading, setCurrentLoading] = useState(false);
  const [currentError, setCurrentError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    getApiData('queues/registered', { signal: controller.signal })
      .then((data) => {
        if (!Array.isArray(data)) throw new Error('Format data antrean tidak sesuai.');
        if (!controller.signal.aborted) setEntries(data);
      })
      .catch(() => { if (!controller.signal.aborted) setError('Informasi antrean gagal dimuat. Silakan coba lagi.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!doctorFilter || !dateFilter) {
      setCurrentQueueNumbers([]);
      setCurrentLoading(false);
      setCurrentError('');
      return undefined;
    }

    const controller = new AbortController();
    let requestInFlight = false;
    let firstRequest = true;
    setCurrentQueueNumbers([]);
    setCurrentError('');
    setCurrentLoading(true);

    async function loadCurrentQueues() {
      if (requestInFlight || controller.signal.aborted) return;
      requestInFlight = true;
      if (firstRequest) setCurrentLoading(true);
      const params = new URLSearchParams({ doctorId: doctorFilter, date: dateFilter });
      try {
        const data = await getApiData(`queues/current?${params.toString()}`, { signal: controller.signal });
        if (!Array.isArray(data)) throw new Error('Format data antrean aktif tidak sesuai.');
        if (!controller.signal.aborted) {
          setCurrentQueueNumbers(data);
          setCurrentError('');
        }
      } catch {
        if (!controller.signal.aborted) {
          setCurrentQueueNumbers([]);
          setCurrentError('Nomor antrean yang sedang dilayani gagal dimuat.');
        }
      } finally {
        requestInFlight = false;
        firstRequest = false;
        if (!controller.signal.aborted) setCurrentLoading(false);
      }
    }

    loadCurrentQueues();
    const intervalId = window.setInterval(loadCurrentQueues, 5000);
    return () => {
      window.clearInterval(intervalId);
      controller.abort();
    };
  }, [doctorFilter, dateFilter]);

  const doctors = [...new Map(entries.map((entry) => [entry.doctorId, entry.doctorName])).entries()];
  const dates = [...new Set(entries.map((entry) => entry.date))].sort();
  const visibleEntries = entries.filter((entry) => (
    (!doctorFilter || entry.doctorId === doctorFilter)
    && (!dateFilter || entry.date === dateFilter)
  ));

  return (
    <main className="service-page registered-queues-page">
      <header className="service-page-header"><button className="back-button" onClick={onBack}>Kembali</button><span>Antrean Terdaftar</span></header>
      <section className="registered-queues-content">
        <div className="eyebrow"><span /> INFORMASI KUNJUNGAN</div>
        <h1>Antrean <em>Terdaftar</em></h1>
        <p className="service-page-intro">Lihat jumlah antrean berdasarkan dokter dan tanggal dalam periode reservasi yang tersedia.</p>
        <div className="registered-queue-filters">
          <label>Dokter<select value={doctorFilter} onChange={(event) => setDoctorFilter(event.target.value)} disabled={loading || doctors.length === 0}><option value="">Semua dokter</option>{doctors.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
          <label>Tanggal<select value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} disabled={loading || dates.length === 0}><option value="">Semua tanggal tersedia</option>{dates.map((date) => <option key={date} value={date}>{formatClinicDate(date)}</option>)}</select></label>
          {(doctorFilter || dateFilter) && <button className="clear-reservation-filters" type="button" onClick={() => { setDoctorFilter(''); setDateFilter(''); }}>Hapus filter</button>}
        </div>
        <section className="current-queue-panel" aria-live="polite" aria-label="Antrean yang sedang dilayani">
          <div className="eyebrow"><span /> ANTREAN SAAT INI</div>
          <h2>Nomor antrean yang sedang dilayani</h2>
          {(!doctorFilter || !dateFilter) && <p>Pilih dokter dan tanggal untuk melihat antrean yang sedang dilayani.</p>}
          {doctorFilter && dateFilter && currentLoading && <p role="status">Memuat nomor antrean...</p>}
          {doctorFilter && dateFilter && !currentLoading && currentError && <p className="reservation-error" role="alert">{currentError}</p>}
          {doctorFilter && dateFilter && !currentLoading && !currentError && currentQueueNumbers.length === 0 && <p>Belum ada antrean yang sedang dilayani untuk dokter dan tanggal ini.</p>}
          {doctorFilter && dateFilter && !currentError && currentQueueNumbers.length > 0 && <div className="current-queue-numbers">{currentQueueNumbers.map((number, index) => <strong className="current-queue-number" key={`${number}-${index}`}>A{String(number).padStart(3, '0')}</strong>)}</div>}
          {doctorFilter && dateFilter && <small className="current-queue-context">{doctors.find(([id]) => id === doctorFilter)?.[1]} � {formatClinicDate(dateFilter)} � diperbarui otomatis setiap 5 detik</small>}
        </section>
        {loading && <p className="reservation-message" role="status">Memuat informasi antrean...</p>}
        {!loading && error && <p className="reservation-message reservation-error" role="alert">{error}</p>}
        {!loading && !error && entries.length === 0 && <p className="reservation-message">Belum ada jadwal reservasi tersedia.</p>}
        {!loading && !error && entries.length > 0 && visibleEntries.length === 0 && <p className="reservation-message">Tidak ada antrean untuk dokter dan tanggal yang dipilih.</p>}
        {!loading && !error && visibleEntries.length > 0 && <div className="registered-queue-list">{visibleEntries.map((entry) => <article className="registered-queue-card" key={`${entry.doctorId}:${entry.date}`}><div><span>Dokter</span><strong>{entry.doctorName}</strong></div><div><span>Tanggal</span><strong>{formatClinicDate(entry.date)}</strong></div><div className="registered-queue-count"><span>Antrean terdaftar</span><strong>{entry.registeredCount}</strong></div></article>)}</div>}
        <p className="registered-queue-privacy">Halaman ini hanya menampilkan nomor antrean yang sedang dilayani dan jumlah antrean terdaftar. Identitas pasien lain tidak ditampilkan.</p>
      </section>
    </main>
  );
}


const FRONTLINE_PATHS = {
  frontlineLogin: '/frontline',
  frontlineDashboard: '/frontline/dashboard',
  reservations: '/frontline/reservations',
  queues: '/frontline/queues',
  scheduleManagement: '/frontline/schedules',
}

const FRONTLINE_QUEUE_STATUS_TRANSITIONS = {
  waiting: ['present', 'late'], present: ['in_progress'], called: ['in_progress', 'late'],
  in_progress: ['completed'], late: ['present'], completed: [], cancelled: [],
}

function QueueManagement({ onLogout, onNavigate }) {
  const [doctors, setDoctors] = useState([])
  const [doctorId, setDoctorId] = useState('')
  const [date, setDate] = useState('')
  const [shift, setShift] = useState('')
  const [queues, setQueues] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [queueSearch, setQueueSearch] = useState('')
  const [selectedQueue, setSelectedQueue] = useState(null)
  const [patientDetails, setPatientDetails] = useState(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('')
  const [statusSaving, setStatusSaving] = useState(false)
  const [statusError, setStatusError] = useState('')
  const queueRequestsInFlight = useRef(new Set())

  useEffect(() => {
    const controller = new AbortController()
    getApiData('doctors', { signal: controller.signal })
      .then((data) => { if (!Array.isArray(data)) throw new Error('Format data dokter tidak sesuai.'); if (!controller.signal.aborted) setDoctors(data) })
      .catch(() => { if (!controller.signal.aborted) setError('Daftar dokter gagal dimuat.') })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams()
    if (doctorId) params.set('doctorId', doctorId)
    if (date) params.set('date', date)
    if (shift) params.set('shift', shift)
    getApiData(`queues${params.size ? `?${params.toString()}` : ''}`, { signal: controller.signal })
      .then((data) => { if (!Array.isArray(data)) throw new Error('Format data antrean tidak sesuai.'); if (!controller.signal.aborted) setQueues(data) })
      .catch(() => { if (!controller.signal.aborted) setError('Daftar antrean gagal dimuat. Periksa koneksi server, lalu coba lagi.') })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [doctorId, date, shift])

  function updateQueueFilter(setter, value) { setLoading(true); setError(''); setter(value) }

  const statusLabels = { waiting: 'Menunggu', present: 'Hadir', called: 'Dipanggil', in_progress: 'Dilayani', completed: 'Selesai', cancelled: 'Dibatalkan', late: 'Terlambat' }
  const statusOptions = [{ value: 'present', label: 'Hadir' }, { value: 'in_progress', label: 'Dilayani' }, { value: 'completed', label: 'Selesai' }, { value: 'late', label: 'Terlambat' }]
  const allowedStatusOptions = statusOptions.filter((option) => FRONTLINE_QUEUE_STATUS_TRANSITIONS[selectedQueue?.status]?.includes(option.value))
  const normalizedQueueSearch = queueSearch.trim().toLocaleLowerCase('id')
  const filteredQueues = queues.filter((queue) => String(queue.patientName || '').toLocaleLowerCase('id').includes(normalizedQueueSearch))
  const doctorById = new Map(doctors.map((doctor) => [doctor.id, doctor]))

  async function openQueueDetails(queue) {
    setSelectedQueue(queue); setSelectedStatus(queue.status); setPatientDetails(null); setDetailError(''); setStatusError(''); setDetailsLoading(true)
    try {
      const [reservations, patients, services, schedules] = await Promise.all([getApiData('reservations'), getApiData('patients'), getApiData('services'), getApiData('schedules')])
      const reservation = reservations.find((item) => item.id === queue.reservationId)
      setPatientDetails({ patient: patients.find((item) => item.id === reservation?.patientId), schedule: schedules.find((item) => item.id === reservation?.scheduleId), service: services.find((item) => item.id === reservation?.serviceId) })
    } catch { setDetailError('Detail pasien gagal dimuat. Silakan tutup lalu coba lagi.') }
    finally { setDetailsLoading(false) }
  }

  async function saveQueueStatus() {
    if (!selectedQueue || !FRONTLINE_QUEUE_STATUS_TRANSITIONS[selectedQueue.status]?.includes(selectedStatus)) return
    if (queueRequestsInFlight.current.has(selectedQueue.queueId)) return
    queueRequestsInFlight.current.add(selectedQueue.queueId); setStatusSaving(true); setStatusError('')
    try {
      const updated = await patchApiData(`queues/${encodeURIComponent(selectedQueue.queueId)}/status`, { status: selectedStatus })
      if (updated.id !== selectedQueue.queueId || updated.status !== selectedStatus) throw new Error('Status antrean tidak terkonfirmasi oleh server.')
      setQueues((current) => current.map((item) => item.queueId === selectedQueue.queueId ? { ...item, status: updated.status } : item))
      setSelectedQueue((current) => ({ ...current, status: updated.status }))
    } catch (requestError) {
      setStatusError(requestError.status === 400 && /transisi status/i.test(requestError.message)
        ? 'Perubahan dari ' + (statusLabels[selectedQueue.status] || selectedQueue.status) + ' ke ' + (statusLabels[selectedStatus] || selectedStatus) + ' tidak diizinkan. Pilih status berikutnya yang tersedia.'
        : requestError.message || 'Status gagal disimpan. Silakan coba lagi.')
    } finally { queueRequestsInFlight.current.delete(selectedQueue.queueId); setStatusSaving(false) }
  }

  const formatDate = (value) => value ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(new Date(`${value}T00:00:00Z`)) : '-'
  return (
    <FrontlineShell active="queues" onLogout={onLogout} onNavigate={onNavigate}>
      <main className="service-page reservation-page queue-management-page"><section className="reservation-content queue-content">
        <div className="frontline-breadcrumb">Frontline <span>/</span> Daftar Antrean</div><h1>Daftar Antrean</h1>
        <div className="reservation-filters queue-filters queue-filter-bar">
          <label className="reservation-filter">Tanggal pelayanan<input type="date" value={date} onChange={(event) => updateQueueFilter(setDate, event.target.value)} /></label>
          <label className="reservation-filter">Dokter<select value={doctorId} onChange={(event) => updateQueueFilter(setDoctorId, event.target.value)}><option value="">Semua dokter</option>{doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.name}</option>)}</select></label>
          <label className="reservation-filter">Shift<select value={shift} onChange={(event) => updateQueueFilter(setShift, event.target.value)}><option value="">Semua shift</option><option value="pagi">Pagi</option><option value="siang">Siang</option></select></label>
          <label className="reservation-filter queue-patient-search">Cari pasien<input type="search" value={queueSearch} onChange={(event) => setQueueSearch(event.target.value)} placeholder="Cari nama pasien..." /></label>
        </div>
        {loading && <p className="reservation-message" role="status">Memuat daftar antrean...</p>}{!loading && error && <p className="reservation-message reservation-error" role="alert">{error}</p>}
        {!loading && !error && filteredQueues.length === 0 && <p className="reservation-message queue-empty-state">{queues.length ? 'Tidak ada antrean yang sesuai dengan filter.' : 'Belum ada data antrean.'}</p>}
        {!loading && !error && filteredQueues.length > 0 && <div className="reservation-table-wrap queue-table-wrap"><table className="reservation-table queue-table"><thead><tr><th>No. Antrean</th><th>Tanggal</th><th>Pasien</th><th>Dokter</th><th>Layanan</th><th>Shift</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{filteredQueues.map((queue) => <tr key={queue.queueId}><td>A{String(queue.queueNumber).padStart(3, '0')}</td><td>{formatDate(queue.date)}</td><td>{queue.patientName || 'Data pasien tidak ditemukan'}</td><td>{doctorById.get(queue.doctorId)?.name || '-'}</td><td>{queue.serviceName || '-'}</td><td>{queue.shift === 'pagi' ? 'Pagi' : queue.shift === 'siang' ? 'Siang' : queue.shift || '-'}</td><td><span className={`reservation-status queue-status status-${queue.status}`}>{statusLabels[queue.status] || queue.status}</span></td><td><button className="reservation-detail-button" type="button" onClick={() => openQueueDetails(queue)}>Detail</button></td></tr>)}</tbody></table></div>}
      </section>
      {selectedQueue && <div className="queue-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedQueue(null) }}><section className="queue-detail-modal" role="dialog" aria-modal="true" aria-labelledby="queue-detail-title"><header className="queue-modal-header"><h2 id="queue-detail-title">Detail Pasien</h2><button type="button" className="reservation-detail-close" onClick={() => setSelectedQueue(null)} aria-label="Tutup detail">x</button></header>{detailsLoading && <p className="reservation-message" role="status">Memuat detail pasien...</p>}{detailError && <p className="reservation-message reservation-error" role="alert">{detailError}</p>}{!detailsLoading && patientDetails && <><dl className="queue-detail-list"><div><dt>Nama pasien</dt><dd>{patientDetails.patient?.name || selectedQueue.patientName || '-'}</dd></div><div><dt>NIK</dt><dd>{patientDetails.patient?.nik || '-'}</dd></div><div><dt>Nomor telepon</dt><dd>{patientDetails.patient?.phone || '-'}</dd></div><div><dt>Tanggal reservasi</dt><dd>{formatDate(patientDetails.schedule?.date || selectedQueue.date)}</dd></div><div><dt>Shift</dt><dd>{selectedQueue.shift || '-'}</dd></div><div><dt>Dokter</dt><dd>{doctorById.get(selectedQueue.doctorId)?.name || '-'}</dd></div><div><dt>Layanan</dt><dd>{patientDetails.service?.name || '-'}</dd></div><div><dt>Status antrean</dt><dd>{statusLabels[selectedQueue.status] || selectedQueue.status}</dd></div></dl><label className="queue-status-edit">Status antrean<select value={selectedStatus} onChange={(event) => { setSelectedStatus(event.target.value); setStatusError('') }} disabled={statusSaving}><option value={selectedQueue.status}>{statusLabels[selectedQueue.status] || selectedQueue.status}</option>{allowedStatusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>{statusError && <p className="form-error" role="alert">{statusError}</p>}<footer className="queue-modal-actions"><button type="button" className="queue-cancel-button" onClick={() => setSelectedQueue(null)} disabled={statusSaving}>Batalkan</button><button type="button" className="queue-save-button" onClick={saveQueueStatus} disabled={statusSaving || selectedStatus === selectedQueue.status}>{statusSaving ? 'Menyimpan...' : 'Simpan Perubahan'}</button></footer></>}</section></div>}
      </main>
    </FrontlineShell>
  )
}
function pageFromPath(pathname) {
  const match = Object.entries(FRONTLINE_PATHS).find(([, path]) => path === pathname)
  return match?.[0] || 'home'
}

function App() {
  const bookingToday = localDateString()
  const bookingLastDate = addLocalDateDays(bookingToday, 6)
  const [menuOpen, setMenuOpen] = useState(false)
  const [page, setPageState] = useState(() => pageFromPath(window.location.pathname))
  function setPage(nextPage) {
    setPageState(nextPage)
    const nextPath = FRONTLINE_PATHS[nextPage] || '/'
    if (window.location.pathname !== nextPath) window.history.pushState({ page: nextPage }, '', nextPath)
  }
  const [visitDate, setVisitDate] = useState('')
  const [selectedTime, setSelectedTime] = useState('')
  const [services, setServices] = useState([])
  const [doctors, setDoctors] = useState([])
  const [selectedService, setSelectedService] = useState(null)
  const [selectedDoctor, setSelectedDoctor] = useState(null)
  const [schedules, setSchedules] = useState([])
  const [weeklySchedules, setWeeklySchedules] = useState([])
  const [selectedSchedule, setSelectedSchedule] = useState(null)
  const [schedulesLoading, setSchedulesLoading] = useState(false)
  const [schedulesError, setSchedulesError] = useState('')
  const [servicesLoading, setServicesLoading] = useState(true)
  const [doctorsLoading, setDoctorsLoading] = useState(true)
  const [servicesError, setServicesError] = useState('')
  const [doctorsError, setDoctorsError] = useState('')
  const [patientId, setPatientId] = useState('')
  const [patientForm, setPatientForm] = useState({ name: '', nik: '', phone: '', address: '', email: '', notes: '' })
  const [patientIdentityStatus, setPatientIdentityStatus] = useState('unverified')
  const [patientIdentityMessage, setPatientIdentityMessage] = useState('')
  const [identityMismatchOpen, setIdentityMismatchOpen] = useState(false)
  const [patientIdentityLoading, setPatientIdentityLoading] = useState(false)
  const [visitType, setVisitType] = useState('baru')
  const [controlLookup, setControlLookup] = useState({ nik: '', name: '' })
  const [reservationDraft, setReservationDraft] = useState(null)
  const [controlLookupError, setControlLookupError] = useState('')
  const [controlLookupLoading, setControlLookupLoading] = useState(false)
  const [reservationSubmitting, setReservationSubmitting] = useState(false)
  const [reservationError, setReservationError] = useState('')
  const [reservationConfirmation, setReservationConfirmation] = useState(null)
  const [frontlineAuthStatus, setFrontlineAuthStatus] = useState('checking')
  const reservationInProgress = useRef(false)

  useEffect(() => {
    const handlePopState = () => setPageState(pageFromPath(window.location.pathname))
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    fetch('/api/auth/session', { credentials: 'same-origin' })
      .then((response) => response.ok ? response.json() : null)
      .then((result) => { setFrontlineAuthStatus(result?.data?.role === 'frontline' ? 'authenticated' : 'unauthenticated') })
      .catch(() => setFrontlineAuthStatus('unauthenticated'))
  }, [])

  function openFrontlinePage() {
    setMenuOpen(false)
    setPage(frontlineAuthStatus === 'authenticated' ? 'frontlineDashboard' : 'frontlineLogin')
  }

  async function handleFrontlineLogout() {
    await fetch('/api/auth/frontline/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => null)
    setFrontlineAuthStatus('unauthenticated')
    setPage('frontlineLogin')
  }

  useEffect(() => {
    getApiData('services')
      .then(setServices)
      .catch(() => setServicesError('Layanan gagal dimuat. Silakan muat ulang halaman.'))
      .finally(() => setServicesLoading(false))
    getApiData('doctors?branchId=gunung-anyar')
      .then(setDoctors)
      .catch(() => setDoctorsError('Dokter gagal dimuat. Silakan muat ulang halaman.'))
      .finally(() => setDoctorsLoading(false))
  }, [])

  useEffect(() => {
    if (!selectedDoctor?.id) return undefined

    const controller = new AbortController()
    const query = new URLSearchParams({ doctorId: selectedDoctor.id })
    const endpoint = visitDate
      ? `schedules/availability?${query.toString()}&date=${encodeURIComponent(visitDate)}`
      : `schedules?${query.toString()}`

    getApiData("schedules/weekly?" + query.toString(), { signal: controller.signal })
      .then((data) => { if (!controller.signal.aborted) setWeeklySchedules(data.filter((item) => item.doctorId === selectedDoctor.id)) })
      .catch(() => { if (!controller.signal.aborted) setSchedulesError('Pola jadwal dokter gagal dimuat. Silakan coba lagi.') })
    getApiData(endpoint, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return
        setSchedules(data.filter((schedule) => (
          schedule.doctorId === selectedDoctor.id
          && schedule.isActive
          && schedule.bookedCount < schedule.capacity
          && schedule.date >= bookingToday
          && schedule.date <= bookingLastDate
          && (!visitDate || schedule.date === visitDate)
        )))
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setSchedulesError('Jadwal gagal dimuat. Silakan coba lagi.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setSchedulesLoading(false)
      })

    return () => controller.abort()
  }, [selectedDoctor, visitDate, bookingToday, bookingLastDate])

  const visibleSchedules = schedules.filter((schedule) => (
    schedule.doctorId === selectedDoctor?.id
    && (!visitDate || schedule.date === visitDate)
  ))

  const serviceListStatus = servicesLoading
    ? <p role="status">Memuat layanan...</p>
    : servicesError || (services.length === 0 ? <p>Layanan belum tersedia.</p> : null)
  const doctorListStatus = doctorsLoading
    ? <p role="status">Memuat dokter...</p>
    : doctorsError || (doctors.length === 0 ? <p>Dokter belum tersedia.</p> : null)

  function handlePrepareReservationReview(event) {
    event.preventDefault()
    if (patientIdentityStatus !== 'existing' && patientIdentityStatus !== 'new') {
      setReservationError('Identifikasi pasien terlebih dahulu berdasarkan NIK dan nama lengkap.')
      return
    }
    if (patientIdentityStatus === 'existing' && !patientId) {
      setReservationError('Data pasien belum terhubung. Silakan identifikasi ulang.')
      return
    }
    setReservationDraft(Object.fromEntries(Object.entries(patientForm).map(([key, value]) => [key, value.trim()])))
    setReservationError('')
    setPage('review')
  }

  function handlePatientIdentityChange(field, value) {
    setPatientForm((current) => ({ ...current, [field]: value }))
    if (field === 'name' || field === 'nik') {
      setIdentityMismatchOpen(false)
      setPatientId('')
      setPatientIdentityStatus('unverified')
      setPatientIdentityMessage('NIK atau nama berubah. Silakan identifikasi ulang.')
    }
  }

  async function handlePatientIdentify() {
    setIdentityMismatchOpen(false)
    setPatientIdentityLoading(true)
    setPatientIdentityMessage('')
    setPatientIdentityStatus('unverified')
    setPatientId('')
    try {
      const result = await postApiData('patients/identify', {
        nik: patientForm.nik.trim(),
        name: patientForm.name.trim(),
      })
      if (result.data?.found && result.data.patient?.id) {
        setPatientId(result.data.patient.id)
        setPatientForm((current) => ({
          ...current,
          name: result.data.patient.name,
          nik: result.data.patient.nik,
          phone: result.data.patient.phone || current.phone,
          address: result.data.patient.address || current.address,
        }))
        setPatientIdentityStatus('existing')
        setPatientIdentityMessage('Data pasien ditemukan. Reservasi akan menggunakan record pasien yang sudah ada.')
      } else {
        setPatientIdentityStatus('new')
        setPatientIdentityMessage('Data pasien belum terdaftar. Record pasien baru akan dibuat saat reservasi dikirim.')
      }
    } catch (error) {
      setPatientIdentityStatus(error.status === 409 ? 'mismatch' : 'unverified')
      if (error.status === 409) setIdentityMismatchOpen(true)
      setPatientIdentityMessage(error.status === 409
        ? error.message
        : error.status === 400
          ? error.message
          : 'Identifikasi pasien gagal. Silakan coba lagi.')
    } finally {
      setPatientIdentityLoading(false)
    }
  }

  async function handleReservationSubmit() {
    if (reservationInProgress.current) return

    const patient = {
      nik: String(reservationDraft?.nik || '').trim(),
      name: String(reservationDraft?.name || '').trim(),
      phone: String(reservationDraft?.phone || '').trim(),
      address: String(reservationDraft?.address || '').trim(),
    }

    if (!selectedService?.id || !selectedDoctor?.id || !selectedSchedule?.id
      || selectedSchedule.doctorId !== selectedDoctor.id
      || selectedSchedule.date !== visitDate) {
      setReservationError('Pilihan layanan, dokter, atau jadwal belum lengkap. Silakan periksa kembali.')
      return
    }
    if (!/^\d{16}$/.test(patient.nik)) {
      setReservationError('NIK harus terdiri dari 16 digit.')
      return
    }
    if (!/^08\d{8,11}$/.test(patient.phone)) {
      setReservationError('Nomor telepon harus diawali 08 dan terdiri dari 10�13 digit.')
      return
    }
    if (!['baru', 'kontrol'].includes(visitType)) {
      setReservationError('Pilih jenis kunjungan yang tersedia.')
      return
    }

    reservationInProgress.current = true
    setReservationSubmitting(true)
    setReservationError('')
    try {
      let currentPatientId = patientId
      if (!currentPatientId) {
        if (patientIdentityStatus !== 'new') {
          throw new Error('Pasien belum teridentifikasi. Identifikasi ulang sebelum membuat record baru.')
        }
        const patientResponse = await postApiData('patients', patient)
        if (patientResponse.status !== 201 || !patientResponse.data?.id) {
          throw new Error('Data pasien tidak berhasil dibuat.')
        }
        currentPatientId = patientResponse.data.id
        setPatientId(currentPatientId)
      }

      const reservationResponse = await postApiData('reservations', {
        patientId: currentPatientId,
        serviceId: selectedService.id,
        doctorId: selectedDoctor.id,
        scheduleId: selectedSchedule.id,
        visitType,
        address: patient.address,
      })
      const savedReservation = reservationResponse.data
      if (reservationResponse.status !== 201 || !savedReservation?.id
        || !savedReservation.queue?.queueNumber || !savedReservation.queue?.doctorId
        || !savedReservation.queue?.date || !savedReservation.queue?.shift
        || savedReservation.doctorId !== selectedDoctor.id
        || savedReservation.scheduleId !== selectedSchedule.id) {
        const error = new Error('Server belum mengembalikan nomor antrean dan detail reservasi yang lengkap. Silakan coba lagi.')
        error.status = 502
        throw error
      }
      setReservationConfirmation(savedReservation)
      setPage('success')
    } catch (error) {
      if (error.status === 400) {
        setReservationError(`Periksa data yang dimasukkan. ${error.message}`)
      } else if (error.status === 404) {
        setReservationError('Data pasien, layanan, dokter, atau jadwal tidak ditemukan. Silakan pilih kembali.')
      } else if (error.status === 409 && /penuh/i.test(error.message)) {
        setReservationError('Jadwal baru saja penuh. Silakan kembali dan pilih jadwal lain.')
      } else if (error.status === 409 && /NIK sudah terdaftar/i.test(error.message)) {
        setReservationError('NIK sudah terdaftar. Identifikasi ulang sebelum melanjutkan.')
        if (/nama lengkap tidak cocok/i.test(error.message)) {
          setPatientId('')
          setPatientIdentityStatus('mismatch')
          setPatientIdentityMessage(error.message)
          setIdentityMismatchOpen(true)
          setPage('form')
        }
      } else if (error.status === 409) {
        setReservationError(error.message)
      } else if (error.status) {
        setReservationError(error.message)
      } else {
        setReservationError('Koneksi ke server gagal. Data formulir tetap tersimpan; silakan coba lagi.')
      }
    } finally {
      reservationInProgress.current = false
      setReservationSubmitting(false)
    }
  }

  async function handleControlLookup(event) {
    event.preventDefault()
    setControlLookupError('')
    setControlLookupLoading(true)
    try {
      const result = await postApiData('patients/lookup-control', controlLookup)
      if (!result.data?.patientId || !result.data?.doctor?.id) throw new Error('Data dokter sebelumnya tidak lengkap.')
      setPatientId(result.data.patientId)
      setPatientForm((current) => ({
        ...current,
        nik: controlLookup.nik.trim(),
        name: result.data.patientName,
        phone: result.data.patientPhone || current.phone,
        address: result.data.patientAddress || current.address,
      }))
      setPatientIdentityStatus('existing')
      setPatientIdentityMessage('Data pasien ditemukan. Reservasi akan menggunakan record pasien yang sudah ada.')
      setSelectedDoctor(result.data.doctor)
      setSchedules([])
      setSelectedSchedule(null)
      setSelectedTime('')
      setVisitDate('')
      setSchedulesError('')
      setSchedulesLoading(true)
      setPage('previousDoctor')
    } catch (error) {
      setControlLookupError(error.status === 404 ? error.message : 'Pencarian data gagal. Silakan coba lagi.')
      if (/nama lengkap tidak cocok/i.test(error.message)) setIdentityMismatchOpen(true)
    } finally {
      setControlLookupLoading(false)
    }
  }

  if (['frontlineLogin', 'frontlineDashboard', 'scheduleManagement', 'reservations', 'queues'].includes(page) && frontlineAuthStatus === 'checking') return null
  if (page === 'registeredQueues') return <RegisteredQueueView onBack={() => setPage('home')} />
  if (page === 'frontlineLogin') return frontlineAuthStatus === 'authenticated' ? <FrontlineDashboard onHome={() => setPage('home')} onReservations={() => setPage('reservations')} onQueues={() => setPage('queues')} onSchedules={() => setPage('scheduleManagement')} onLogout={handleFrontlineLogout} onNavigate={setPage} /> : <FrontlineLogin onBack={() => setPage('home')} onSuccess={() => { setFrontlineAuthStatus('authenticated'); setPage('frontlineDashboard') }} />
  if (page === 'frontlineDashboard') return frontlineAuthStatus === 'authenticated' ? <FrontlineDashboard onHome={() => setPage('home')} onReservations={() => setPage('reservations')} onQueues={() => setPage('queues')} onSchedules={() => setPage('scheduleManagement')} onLogout={handleFrontlineLogout} onNavigate={setPage} /> : <FrontlineLogin onBack={() => setPage('home')} onSuccess={() => { setFrontlineAuthStatus('authenticated'); setPage('frontlineDashboard') }} />
  if (page === 'scheduleManagement') return frontlineAuthStatus === 'authenticated' ? <ScheduleManagement onBack={() => setPage('frontlineDashboard')} onLogout={handleFrontlineLogout} onNavigate={setPage} /> : <FrontlineLogin onBack={() => setPage('home')} onSuccess={() => { setFrontlineAuthStatus('authenticated'); setPage('scheduleManagement') }} />
  if (page === 'reservations') return frontlineAuthStatus === 'authenticated' ? <ReservationList onBack={() => setPage('frontlineDashboard')} onLogout={handleFrontlineLogout} onNavigate={setPage} /> : <FrontlineLogin onBack={() => setPage('home')} onSuccess={() => { setFrontlineAuthStatus('authenticated'); setPage('reservations') }} />
  if (page === 'queues') return frontlineAuthStatus === 'authenticated' ? <QueueManagement onBack={() => setPage('frontlineDashboard')} onLogout={handleFrontlineLogout} onNavigate={setPage} /> : <FrontlineLogin onBack={() => setPage('home')} onSuccess={() => { setFrontlineAuthStatus('authenticated'); setPage('queues') }} />

  if (page === 'services') return (
    <main className="service-page">
      <header className="service-page-header"><button className="back-button" onClick={() => setPage('home')}>?</button><span>Pilih Layanan</span><span className="step-count">01 / 04</span></header>
      <section className="service-page-content service-choice-content"><label>Jenis kunjungan<select value={visitType} onChange={(event) => { setVisitType(event.target.value); setPatientId(''); setSelectedDoctor(null) }}><option value="baru">Pasien baru</option><option value="kontrol">Kontrol</option></select></label><div className="booking-service-list">{serviceListStatus}{!servicesLoading && !servicesError && services.map((service, index) => <button className="booking-service-card" key={service.id} onClick={() => { setSelectedService(service); setSelectedDoctor(null); setSchedules([]); setSelectedSchedule(null); setSelectedTime(''); setVisitDate(''); setSchedulesError(''); setSchedulesLoading(false); setPage(visitType === 'kontrol' ? 'controlLookup' : 'doctors') }}><span className="booking-service-icon">
  {(() => {
    const Icon = serviceIcons[index % serviceIcons.length]
    return <Icon size={24} strokeWidth={1.7} />
  })()}
</span><span className="booking-service-copy"><strong>{service.name}</strong><small>{service.description}</small></span><span className="booking-service-arrow">?</span></button>)}</div></section>
    </main>
  )
  if (page === 'controlLookup') return <main className="service-page"><header className="service-page-header"><button className="back-button" onClick={() => setPage('services')}>?</button><span>Data Kunjungan Kontrol</span><span className="step-count">02 / 04</span></header><section className="service-page-content"><div className="eyebrow"><span /> VERIFIKASI PASIEN</div><h1>Temukan data<br /><em>perawatan Anda.</em></h1><p className="service-page-intro">Masukkan NIK dan nama lengkap sesuai data yang tersimpan.</p><form className="reservation-form" onSubmit={handleControlLookup}><label>NIK<input required inputMode="numeric" pattern="[0-9]{16}" maxLength="16" value={controlLookup.nik} onChange={(event) => setControlLookup({ ...controlLookup, nik: event.target.value })} /></label><label>Nama lengkap<input required value={controlLookup.name} onChange={(event) => setControlLookup({ ...controlLookup, name: event.target.value })} /></label>{controlLookupError && <p className="form-error" role="alert">{controlLookupError}</p>}<button className="button button-dark continue-button" disabled={controlLookupLoading}>{controlLookupLoading ? 'Mencari...' : 'Cari Data Pasien'} <span>?</span></button></form></section>{identityMismatchOpen && <IdentityMismatchDialog onClose={() => setIdentityMismatchOpen(false)} />}</main>
  if (page === 'previousDoctor') return <main className="service-page"><header className="service-page-header"><button className="back-button" onClick={() => setPage('controlLookup')}>?</button><span>Dokter Kontrol</span><span className="step-count">02 / 04</span></header><section className="service-page-content"><div className="eyebrow"><span /> INFORMASI PERAWATAN SEBELUMNYA</div><h1>Kontrol dengan<br /><em>dokter yang sama.</em></h1><article className="booking-service-card" aria-label="Dokter kontrol"><span className="doctor-avatar">{selectedDoctor?.name?.split(' ').slice(-2).map((part) => part[0]).join('').toUpperCase()}</span><span className="booking-service-copy"><strong>{selectedDoctor?.name}</strong><small>{selectedDoctor?.specialty}</small></span><span className="booking-service-arrow">?</span></article><p className="service-page-intro">Dokter kontrol ditentukan dari reservasi sebelumnya. Jika perlu diganti, silakan hubungi Frontline.</p><button className="button button-dark continue-button" onClick={() => setPage('schedule')}>Lihat Jadwal <span>?</span></button></section></main>
  if (page === 'doctors') return <main className="service-page"><header className="service-page-header"><button className="back-button" onClick={() => setPage('services')}>?</button><span>Pilih Dokter</span><span className="step-count">02 / 04</span></header><section className="service-page-content"><div className="eyebrow"><span /> DOKTER KAMI</div><h1>Temukan dokter<br /><em>pilihan Anda.</em></h1><p className="service-page-intro">Pilih dokter untuk melanjutkan reservasi.</p><div className="booking-service-list">{doctorListStatus}{!doctorsLoading && !doctorsError && doctors.map((doctor)=><button className="booking-service-card" key={doctor.id} onClick={()=>{if(selectedDoctor?.id!==doctor.id){setSelectedDoctor(doctor);setSchedules([]);setWeeklySchedules([]);setSelectedSchedule(null);setSelectedTime('');setSchedulesError('');setSchedulesLoading(true)}setPage('schedule')}}><span className="doctor-avatar">{doctor.name.split(' ').slice(-2).map((part)=>part[0]).join('').toUpperCase()}</span><span className="booking-service-copy"><strong>{doctor.name}</strong>{doctor.specialty && <small>{doctor.specialty}</small>}</span><span className="booking-service-arrow">?</span></button>)}</div></section></main>
  if (page === 'schedule') return (
    <main className="service-page">
      <header className="service-page-header"><button className="back-button" onClick={() => setPage(visitType === 'kontrol' ? 'previousDoctor' : 'doctors')}>?</button><span>{visitType === 'kontrol' ? 'Jadwal Dokter Kontrol' : 'Pilih Jadwal'}</span><span className="step-count">03 / 04</span></header>
      <section className="service-page-content">
        <div className="eyebrow"><span /> JADWAL KUNJUNGAN</div>
        <h1>Kapan Anda<br /><em>ingin berkunjung?</em></h1>
        <p className="service-page-intro">Pilih tanggal dan waktu yang tersedia.</p>
        <section className="patient-weekly-pattern" aria-label={"Pola praktik mingguan " + (selectedDoctor?.name || 'dokter')}><h2>Pola Praktik Mingguan &mdash; {selectedDoctor?.name}</h2><p>Pola ini adalah informasi hari praktik. Slot reservasi tersedia setelah jadwal bertanggal diterbitkan.</p>{weeklySchedules.length > 0 ? <ul>{weeklySchedules.map((item) => <li key={item.weekday + '-' + item.shift}><strong>{['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'][item.weekday]}</strong><span>{item.shift === 'pagi' ? 'Pagi' : 'Siang'} &middot; {item.startTime}&ndash;{item.endTime}</span></li>)}</ul> : <p>Dokter ini belum memiliki pola praktik mingguan.</p>}</section>
        <label className="date-label" htmlFor="visit-date">Tanggal kunjungan</label>
        <input className="date-input" id="visit-date" type="date" min={bookingToday} max={bookingLastDate} required value={visitDate} onChange={(event) => { setVisitDate(event.target.value); setSchedules([]); setSelectedSchedule(null); setSelectedTime(''); setSchedulesError(''); setSchedulesLoading(true) }} />
        <p className="schedule-date-note">Jadwal yang dapat dipilih tersedia hari ini hingga {formatClinicDate(bookingLastDate)}.</p>
        <div className="time-label">Pilih waktu</div>
        <div className="time-options">
          {schedulesLoading && <p role="status">Memuat jadwal...</p>}
          {!schedulesLoading && schedulesError && <p role="alert">{schedulesError}</p>}
          {!schedulesLoading && !schedulesError && !visitDate && visibleSchedules.length === 0 && <p>Pilih tanggal untuk melihat jadwal tersedia.</p>}
          {!schedulesLoading && !schedulesError && visitDate && visibleSchedules.length === 0 && <p>Tidak ada jadwal tersedia untuk dokter dan tanggal ini.</p>}
          {!schedulesLoading && !schedulesError && visibleSchedules.map((schedule) => {
            const time = `${schedule.startTime}�${schedule.endTime}`
            return <button type="button" key={schedule.id} disabled={!visitDate} aria-pressed={selectedSchedule?.id === schedule.id} className={selectedSchedule?.id === schedule.id ? 'time-option selected' : 'time-option'} onClick={() => { setSelectedSchedule(schedule); setSelectedTime(schedule.id) }}>{time}</button>
          })}
        </div>
        <button className="button button-dark continue-button" disabled={!visitDate || !selectedTime || selectedSchedule?.doctorId !== selectedDoctor?.id} onClick={() => setPage('form')}>Lanjutkan <span>?</span></button>
      </section>
    </main>
  )
  if (page === 'form') return <main className="service-page"><header className="service-page-header"><button className="back-button" onClick={()=>setPage('schedule')}>?</button><span>Form Reservasi</span><span className="step-count">04 / 05</span></header><section className="service-page-content"><div className="eyebrow"><span /> DETAIL PASIEN</div><h1>Lengkapi data<br /><em>kunjungan Anda.</em></h1><p className="service-page-intro">Kami akan menghubungi Anda untuk konfirmasi reservasi.</p><form className="reservation-form" onSubmit={handlePrepareReservationReview}>
    <label>Nama lengkap<input name="name" required value={patientForm.name} readOnly={visitType === 'kontrol' && patientIdentityStatus === 'existing'} placeholder="Masukkan nama lengkap" onChange={(event) => handlePatientIdentityChange('name', event.target.value)} /></label>
    <label>NIK<input name="nik" required inputMode="numeric" pattern="[0-9]{16}" maxLength="16" value={patientForm.nik} readOnly={visitType === 'kontrol' && patientIdentityStatus === 'existing'} placeholder="Masukkan 16 digit NIK" onChange={(event) => handlePatientIdentityChange('nik', event.target.value)} /></label>
    {visitType !== 'kontrol' && <div className="patient-identification"><button type="button" className="review-secondary" onClick={handlePatientIdentify} disabled={patientIdentityLoading || !patientForm.name.trim() || !/^\d{16}$/.test(patientForm.nik.trim())}>{patientIdentityLoading ? 'Memeriksa...' : 'Identifikasi Pasien'}</button>{patientIdentityMessage && <p className={`patient-identification-message ${patientIdentityStatus === 'mismatch' ? 'is-error' : ''}`} role={patientIdentityStatus === 'mismatch' ? 'alert' : 'status'}>{patientIdentityMessage}</p>}</div>}
    <label>Nomor telepon<input name="phone" required type="tel" value={patientForm.phone} placeholder="08xxxxxxxxxx" onChange={(event) => handlePatientIdentityChange('phone', event.target.value)} /></label>
    <label>Alamat<input name="address" required maxLength="500" value={patientForm.address} placeholder="Masukkan alamat lengkap" onChange={(event) => handlePatientIdentityChange('address', event.target.value)} /></label>
    <label>Email<input name="email" required type="email" value={patientForm.email} placeholder="nama@email.com" onChange={(event) => handlePatientIdentityChange('email', event.target.value)} /></label>
    <label>Jenis kunjungan<input value={visitType === 'kontrol' ? 'Kontrol' : 'Pasien baru'} readOnly /></label>
    <label>Keluhan / Catatan<textarea name="notes" required rows="4" value={patientForm.notes} placeholder="Ceritakan keluhan atau catatan tambahan" onChange={(event) => handlePatientIdentityChange('notes', event.target.value)} /></label>
    {reservationError && <p className="form-error" role="alert">{reservationError}</p>}
    <button className="button button-dark continue-button" type="submit">Tinjau Reservasi <span>?</span></button>
    </form></section>{identityMismatchOpen && <IdentityMismatchDialog onClose={() => setIdentityMismatchOpen(false)} />}</main>
  if (page === 'review') return <main className="service-page"><header className="service-page-header"><button className="back-button" onClick={() => setPage('form')} aria-label="Kembali ke data pasien">?</button><span>Periksa Reservasi</span><span className="step-count">05 / 05</span></header><section className="service-page-content"><div className="eyebrow"><span /> RINGKASAN RESERVASI</div><h1>Periksa kembali<br /><em>pilihan Anda.</em></h1><p className="service-page-intro">Pastikan informasi berikut sudah benar sebelum reservasi dikirim.</p><section className="confirmation-card" aria-label="Ringkasan reservasi"><dl><div><dt>Tindakan</dt><dd>{selectedService?.name || '�'}</dd></div><div><dt>Jenis kunjungan</dt><dd>{visitType === 'kontrol' ? 'Kontrol' : 'Pasien baru'}</dd></div><div><dt>Dokter</dt><dd>{selectedDoctor?.name || '�'}</dd></div><div><dt>Tanggal</dt><dd>{visitDate ? formatClinicDate(visitDate) : '�'}</dd></div><div><dt>Shift</dt><dd>{selectedSchedule?.shift ? `${selectedSchedule.shift[0].toUpperCase()}${selectedSchedule.shift.slice(1)}` : '�'}</dd></div><div><dt>Jam</dt><dd>{selectedSchedule ? `${selectedSchedule.startTime}�${selectedSchedule.endTime}` : '�'}</dd></div></dl></section><section className="confirmation-card" aria-label="Data pasien yang digunakan"><div className="queue-number-label">DATA PASIEN</div><dl><div><dt>Nama</dt><dd>{reservationDraft?.name || '�'}</dd></div><div><dt>NIK</dt><dd>{reservationDraft?.nik || '�'}</dd></div><div><dt>Telepon</dt><dd>{reservationDraft?.phone || '�'}</dd></div><div><dt>Alamat</dt><dd>{reservationDraft?.address || '�'}</dd></div><div><dt>Email</dt><dd>{reservationDraft?.email || '�'}</dd></div><div><dt>Keluhan / Catatan</dt><dd>{reservationDraft?.notes || '�'}</dd></div></dl></section>{reservationError && <p className="form-error" role="alert">{reservationError}</p>}<div className="review-actions"><button className="button button-dark" onClick={handleReservationSubmit} disabled={reservationSubmitting}>{reservationSubmitting ? 'Mengirim...' : 'Kirim Reservasi'} <span>?</span></button><button className="review-secondary" onClick={() => setPage('form')} disabled={reservationSubmitting}>Ubah data pasien</button><button className="review-secondary" onClick={() => setPage('schedule')} disabled={reservationSubmitting}>Ubah jadwal</button></div></section></main>
  if (page === 'success') return <main className="service-page success-page"><div className="success-check">?</div><h1>Reservasi<br /><em>berhasil!</em></h1><p>Reservasi Anda sudah tercatat.</p>{reservationConfirmation && <section className="confirmation-card" aria-label="Ringkasan konfirmasi"><div className="queue-number-label">NOMOR ANTREAN</div><strong className="queue-number">A{String(reservationConfirmation.queue.queueNumber).padStart(3, '0')}</strong><dl><div><dt>Kode reservasi</dt><dd>{reservationConfirmation.id}</dd></div><div><dt>Layanan</dt><dd>{reservationConfirmation.serviceName || selectedService?.name || '?'}</dd></div><div><dt>Dokter</dt><dd>{selectedDoctor?.name || '?'}</dd></div><div><dt>Tanggal</dt><dd>{new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(`${reservationConfirmation.queue.date}T00:00:00`))}</dd></div><div><dt>Shift</dt><dd>{reservationConfirmation.queue.shift}</dd></div><div><dt>Jam</dt><dd>{reservationConfirmation.queue.startTime}{reservationConfirmation.queue.endTime ? `?${reservationConfirmation.queue.endTime}` : ''}</dd></div></dl></section>}<p>Terima kasih. Tim kami akan segera menghubungi Anda.</p><button className="button button-dark" onClick={()=>setPage('home')}>Kembali ke Beranda <span>?</span></button></main>
  return (
    <div className="app">
      <header className="header">
        <a className="brand" href="#home" aria-label="MBA Dentalcare, beranda">
          <span className="brand-mark">?</span>
          <span><strong>MBA</strong><small>DENTALCARE</small></span>
        </a>
        <button className="menu-toggle" aria-label="Buka menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>?</button>
        <nav className={menuOpen ? 'nav nav-open' : 'nav'}>
          <a href="#home" onClick={() => setMenuOpen(false)}>Beranda</a>
          <a href="#layanan" onClick={() => setMenuOpen(false)}>Layanan</a>
          <a href="#tentang" onClick={() => setMenuOpen(false)}>Tentang Kami</a>
          <a href="#antrean-terdaftar" onClick={(event) => { event.preventDefault(); setMenuOpen(false); setPage('registeredQueues') }}>Antrean Terdaftar</a>
          <a href="#kontak" onClick={() => setMenuOpen(false)}>Kontak</a>
          <a className="nav-cta" href="#reservasi" onClick={(event) => { event.preventDefault(); setPage("services"); setMenuOpen(false) }}>Buat Reservasi <ArrowRight size={16} /></a>
        </nav>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <div className="eyebrow"><span /> KLINIK GIGI KELUARGA</div>
            <h1>Senyum lebih sehat,<br /><em>dimulai dari sini.</em></h1>
            <p className="hero-copy">Perawatan gigi yang nyaman dan penuh perhatian untuk Anda dan keluarga. Temukan dokter yang tepat dan atur kunjungan dengan mudah.</p>
            <div className="hero-actions">
              <a className="button button-dark" href="#reservasi" onClick={(event) => { event.preventDefault(); setPage("services") }}>Reservasi Sekarang <ArrowRight size={16} /></a>
              <a className="text-link" href="#layanan">Lihat layanan <ArrowRight size={16} /></a>
            </div>
            <div className="social-proof"><div className="avatars">
  <span><UserRound size={16} /></span>
  <span><UserRound size={16} /></span>
  <span><UserRound size={16} /></span>
</div><p><strong>Perawatan ramah untuk semua</strong><br />Senyum sehat, hati tenang.</p></div>
          </div>
          <div className="hero-art" aria-label="Ilustrasi senyum sehat" role="img">
            <div className="sun-disc" />
            <div className="sparkle sparkle-one"><Sparkles size={30} /></div>
<div className="sparkle sparkle-two"><Sparkles size={23} /></div>
<div className="sparkle sparkle-three"><Sparkles size={26} /></div>
            <div className="tooth"><span className="tooth-eye eye-left"/><span className="tooth-eye eye-right"/><span className="tooth-cheek cheek-left"/><span className="tooth-cheek cheek-right"/><span className="tooth-smile"/></div>
            <div className="art-caption"><span className="caption-icon"><Smile size={18} /></span><span><strong>Senyum sehat,</strong><br/>percaya diri setiap hari</span></div>
            <div className="art-stamp">CARE<br/><b>WITH</b><br/>A SMILE</div>
          </div>
        </section>

        <section className="services section-wrap" id="layanan">
          <div className="section-heading"><div><div className="eyebrow"><span /> PERAWATAN UNTUK ANDA</div><h2>Layanan yang bikin<br/><em>senyum nyaman.</em></h2></div><a className="all-services" href="#reservasi">Jelajahi semua layanan
<span><ArrowRight size={16} strokeWidth={1.8} /></span></a></div>
          <div className="service-list">{serviceListStatus}{!servicesLoading && !servicesError && services.map((service, index) => <a className="service-card" href="#reservasi" onClick={(event) => { event.preventDefault(); setSelectedService(service); setPage('services') }} key={service.id}><div className="service-top"><span className="service-icon">
  {(() => {
    const Icon = serviceIcons[index % serviceIcons.length]
    return <Icon size={28} strokeWidth={1.7} />
  })()}
</span><span className="service-number">0{index + 1}</span></div><h3>{service.name}</h3><p>{service.description}</p><span className="service-arrow">
  <ArrowUpRight size={18} strokeWidth={1.8} />
</span></a>)}</div>
        </section>

        <section className="about" id="tentang">
          <div className="about-logo" role="img" aria-label="Logo resmi M. Budi A. Dental Care">
            <svg viewBox="0 0 360 290" aria-hidden="true">
              <g fill="#d89a35">
                <path d="M180 22l5 13 13 5-13 5-5 13-5-13-13-5 13-5zM225 4l4 10 10 4-10 4-4 10-4-10-10-4 10-4zM243 68l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/>
                <path d="M62 111c14-49 54-68 91-56 25 8 41-12 68-6 22 5 31 20 46 11-4 21-22 29-33 44-12 16-9 34-24 57l-26 38c-8-18-18-29-32-28-14 1-23 15-27 36l-31-33c-21-22-41-37-54-63 8 4 15 7 22 8z"/>
                <path fill="#fff15a" d="M76 99c10-38 40-59 73-49 28 8 42-10 68-6 13 2 23 9 32 12-13 9-29 10-45 21-20 14-47 22-77 26-21 3-38 0-51-4z"/>
              </g>
              <text x="180" y="239" textAnchor="middle" fill="#30291f" fontFamily="Georgia,serif" fontSize="39" letterSpacing="1">M. BUDI A.</text>
              <text x="180" y="273" textAnchor="middle" fill="#30291f" fontFamily="Georgia,serif" fontSize="20" letterSpacing="1.5">DENTAL CARE</text>
            </svg>
          </div>
          <div className="about-copy"><div className="eyebrow"><span /> TENTANG KAMI</div><h2>Merawat senyum<br /><em>sepenuh hati.</em></h2><p>M. Budi A. Dental Care hadir untuk memberikan perawatan gigi yang nyaman dan penuh perhatian bagi setiap anggota keluarga.</p><a href="#layanan" className="all-services">
  Kenali layanan kami <span><ArrowRight size={16} /></span>
</a></div>
        </section>
        <section className="booking" id="reservasi"><div className="booking-copy"><div className="eyebrow"><span /> MULAI PERJALANAN SENYUM SEHAT</div><h2>Waktunya merawat<br/>senyum <em>Anda.</em></h2><p>Pilih layanan dan jadwal yang cocok. Tim kami siap menyambut Anda.</p></div><a className="button button-light" href="#reservasi" onClick={(event) => { event.preventDefault(); setPage("services") }}>Atur Reservasi <ArrowRight size={16} /></a></section>
      </main>
      <footer id="kontak"><a className="brand" href="#home"><span className="brand-mark">
  <Smile size={21} strokeWidth={1.8} />
</span><span><strong>MBA</strong><small>DENTALCARE</small></span></a><p>Merawat senyum, sepenuh hati.</p><span>© 2026 MBA Dentalcare</span><a className="frontline-footer-link" href="#frontline-login" onClick={(event) => { event.preventDefault(); openFrontlinePage() }}>Area Frontline</a></footer>
    </div>
  )
}

export default App