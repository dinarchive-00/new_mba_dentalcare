# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.


## Login Frontline

Akun Frontline dikonfigurasi di `backend/.env`, yang diabaikan Git agar rahasia tidak masuk source control. Backend membaca file ini saat mulai. Duplikasi `backend/.env.example` menjadi `backend/.env`, isi kredensial, lalu jalankan `node server.js` dari folder `backend`.

Sesi login menggunakan cookie `HttpOnly` selama 8 jam dan disimpan di memori proses. Restart backend akan mengakhiri semua sesi.

## Migration database Supabase

Backend menggunakan `pg.Pool` yang sudah tersedia di `backend/src/config/database.js`. Untuk Supabase, ambil connection string dari **Project Settings → Database → Connection string → Session pooler**, lalu simpan sebagai `DATABASE_URL` di `backend/.env`. Jaga password tetap rahasia; `backend/.env` diabaikan Git. Placeholder di `backend/.env.example` hanya contoh.

Dari PowerShell pada folder root proyek, siapkan file environment backend:

```powershell
Copy-Item backend/.env.example backend/.env
# Lalu edit backend/.env dan isi DATABASE_URL serta kredensial Frontline.
```

Jika `backend/.env` sudah ada, edit file itu dan tambahkan atau perbarui `DATABASE_URL`; jangan menimpanya. Dari folder `backend`, jalankan:

```powershell
npm run db:status
npm run db:migrate
```

`db:status` membaca tabel migration dan melaporkan migration yang sudah diterapkan atau masih pending. `db:migrate` menjalankan migration menurut awalan numerik nama file: skema inti, status antrean `late`, lalu roster mingguan resmi. Seed inti menambahkan master data demo, sedangkan roster menambahkan 12 dokter dan 28 penugasan mingguan (14 kombinasi hari/shift). Tidak ada tanggal efektif pada pola mingguan, dan migration tidak mengisi pasien, reservasi, atau antrean.

`db:rollback` **jangan digunakan sebagai prosedur pemulihan rutin**. Rollback roster sengaja ditolak karena migration mengubah dokter dan menonaktifkan jadwal demo; gunakan backup terverifikasi atau migration korektif khusus. Rollback status `late` ditolak bila masih ada record dengan status tersebut agar status tidak diam-diam berubah menjadi `waiting`. Rollback skema inti memiliki guard yang menolak jika ada pasien, reservasi, antrean, atau jadwal non-demo. Walaupun guard lolos, rollback inti tetap menghapus tabel beserta seed dan bukan cara memulihkan kondisi sebelumnya.

Tahap ini hanya menyiapkan penyimpanan database. Repository aplikasi tetap menggunakan data in-memory sampai tahap integrasi berikutnya.
