# PRD — WhatsApp Daily Report Reminder Bot

**Versi:** 1.0.0  
**Tanggal:** Mei 2026  
**Author:** Alfan (Admin)  
**Status:** Draft

---

## 1. Latar Belakang

Dalam metodologi Scrum, daily standup adalah ritual wajib yang harus dilakukan secara rutin. Untuk konteks kelompok matkul ini, daily report dilakukan minimal 3 kali per minggu (Senin–Jumat), maksimal hingga pukul 12.00 WIB, dan dilaporkan melalui Slack dengan format standar yang telah disepakati.

Permasalahan yang kerap terjadi:
- Anggota tim lupa melaporkan daily report tepat waktu
- Tidak ada mekanisme pengingat otomatis
- Tidak ada visibilitas siapa yang sudah/belum lapor
- Monitoring menjadi proses manual yang tidak efisien

Bot WhatsApp ini hadir sebagai solusi pengingat otomatis berbasis WA, platform komunikasi utama yang sudah digunakan sehari-hari oleh seluruh anggota tim.

---

## 2. Tujuan Produk

- Mengirimkan reminder otomatis kepada seluruh anggota tim di hari-hari scrum (Senin–Jumat, minimal 3x/minggu)
- Memastikan tidak ada anggota yang melewati deadline laporan (12.00 WIB) tanpa notifikasi
- Menyediakan mekanisme konfirmasi sederhana via reply WA setelah anggota sudah lapor di Slack
- Memberikan rekap harian kepada admin tentang siapa yang sudah dan belum lapor
- Mengurangi overhead manual admin dalam memantau kepatuhan laporan harian

---

## 3. Ruang Lingkup

### 3.1 Dalam Lingkup (In Scope)

- Bot WA self-hosted di VPS menggunakan library WhatsApp unofficial (Baileys/whatsapp-web.js)
- Pengiriman reminder ke grup WA kelompok matkul
- Jadwal reminder: Senin–Jumat, minimal 3 hari per minggu (bisa dikonfigurasi admin)
- Jadwal pengiriman: reminder pertama 07.00, eskalasi 10.00, final 11.30, rekap 12.05 WIB
- Mekanisme konfirmasi: anggota cukup reply pesan reminder untuk menandai sudah lapor
- Rekap harian otomatis dikirim ke grup pada pukul 12.05 WIB
- Admin dapat melihat dan mengelola status via command WA
- Konfigurasi anggota dan jadwal hanya bisa dilakukan oleh admin (Alfan)

### 3.2 Di Luar Lingkup (Out of Scope)

- Integrasi langsung dengan Slack API untuk auto-detect laporan (konfirmasi berbasis reply WA)
- Dashboard web atau UI grafis
- Notifikasi via email atau platform lain
- Fitur multi-kelompok atau multi-tenant

---

## 4. Pengguna & Stakeholder

| Role | Siapa | Tanggung Jawab |
|---|---|---|
| Admin | Alfan | Konfigurasi bot, kelola anggota & jadwal, terima rekap |
| Anggota Tim | 4–5 orang kelompok matkul | Menerima reminder, konfirmasi sudah lapor via reply WA |

---

## 5. Kebutuhan Fungsional

### FR-01: Reminder Harian Otomatis

- Bot mengirim pesan reminder ke grup WA setiap hari scrum aktif
- Pesan reminder berisi: nama anggota yang belum konfirmasi, format daily report Slack, dan deadline (12.00 WIB)
- Jadwal hari aktif bisa dikonfigurasi admin (aktif/nonaktif per hari)

### FR-02: Reminder Eskalasi

- Jika ada anggota yang belum konfirmasi pada pukul 10.00 WIB, bot mengirim reminder eskalasi ke grup dengan mention nama anggota tersebut
- Reminder final dikirim pukul 11.30 WIB sebagai peringatan terakhir sebelum deadline
- Anggota yang sudah konfirmasi tidak disebut lagi di pesan eskalasi

### FR-03: Konfirmasi via Reply

- Anggota cukup reply pesan reminder mana saja dari bot di hari itu untuk konfirmasi sudah lapor
- Bot membalas dengan pesan: `✅ [Nama] sudah dicatat. Terima kasih sudah lapor!`
- Sistem mencatat timestamp konfirmasi per anggota per hari
- Reply lebih dari satu kali di hari yang sama tetap direspons bot tapi hanya dicatat satu konfirmasi

### FR-04: Rekap Harian

- Pukul 12.05 WIB, bot mengirim rekap otomatis ke grup berisi daftar yang sudah lapor (✅) dan belum lapor (❌)
- Admin dapat meminta rekap kapan saja dengan command `!rekap`
- Rekap menampilkan tanggal, status per anggota, dan jumlah total yang sudah/belum lapor

### FR-05: Command Admin

| Command | Fungsi |
|---|---|
| `!rekap` | Melihat rekap hari ini |
| `!status` | Melihat siapa yang sudah/belum konfirmasi saat ini |
| `!anggota` | Melihat daftar anggota terdaftar |
| `!tambah [nama] [nomor]` | Menambah anggota baru (nomor format 628xxx) |
| `!hapus [nama]` | Menghapus anggota dari daftar |
| `!jadwal` | Melihat jadwal scrum aktif |
| `!aktif [hari]` | Toggle aktif/nonaktif hari scrum tertentu |

Semua command hanya bisa dieksekusi dari nomor WA Alfan.

---

## 6. Kebutuhan Non-Fungsional

| Aspek | Ketentuan |
|---|---|
| Ketersediaan | Bot online 24/7 di VPS. Toleransi downtime <1% per bulan |
| Performa | Respons konfirmasi dari anggota diterima & dibalas dalam <5 detik |
| Ketepatan Jadwal | Reminder terkirim dalam toleransi ±1 menit dari jadwal |
| Keamanan | Command admin hanya bisa dijalankan dari nomor WA admin yang terdaftar di config |
| Penyimpanan Data | Data konfirmasi disimpan secara lokal (SQLite) di VPS |
| Maintainability | Konfigurasi anggota dan jadwal bisa diubah tanpa perlu restart bot |
| Logging | Semua aktivitas bot (kirim pesan, terima konfirmasi, error) di-log ke file |

---

## 7. Format & Template Pesan

### 7.1 Reminder Pagi (07.00 WIB)

```
📋 DAILY SCRUM — [Hari, Tanggal]

Selamat pagi! Jangan lupa daily report di Slack hari ini.
Deadline: 12.00 WIB

Format laporan Slack:
• Kemarin: [apa yang dikerjakan]
• Hari ini: [apa yang akan dikerjakan]
• Kendala: [ada/tidak, jelaskan]

Setelah lapor di Slack, reply pesan ini untuk konfirmasi.
```

### 7.2 Reminder Eskalasi (10.00 WIB)

```
⚠️ REMINDER — Belum Lapor

Anggota berikut belum konfirmasi daily report:
• @[Nama1]
• @[Nama2]

Masih ada waktu s.d. 12.00 WIB.
Segera lapor di Slack lalu reply pesan ini.
```

### 7.3 Reminder Final (11.30 WIB)

```
🚨 REMINDER TERAKHIR — [Nama1], [Nama2]

Deadline daily report 30 menit lagi (12.00 WIB).
Segera lapor di Slack sekarang!
```

### 7.4 Balasan Konfirmasi

```
✅ [Nama] sudah dicatat. Terima kasih sudah lapor!
```

### 7.5 Rekap Harian (12.05 WIB)

```
📊 REKAP DAILY SCRUM — [Tanggal]

✅ Sudah lapor:
  • [Nama] — jam [HH:MM]

❌ Belum lapor:
  • [Nama]

Total: [X]/[Total] anggota sudah lapor.
```

---

## 8. Jadwal Pengiriman Reminder

| Waktu | Tipe | Kondisi Trigger |
|---|---|---|
| 07.00 WIB | Reminder Pertama | Dikirim otomatis setiap hari scrum aktif |
| 10.00 WIB | Reminder Eskalasi | Hanya jika masih ada anggota yang belum konfirmasi |
| 11.30 WIB | Reminder Final | Hanya jika masih ada anggota yang belum konfirmasi |
| 12.05 WIB | Rekap Harian | Dikirim otomatis tanpa kondisi |

Hari aktif default: **Senin, Rabu, Jumat** (minimum 3x/minggu). Admin dapat mengaktifkan Selasa/Kamis via command `!aktif`.

---

## 9. Tech Stack & Arsitektur

### 9.1 Stack yang Direkomendasikan

| Komponen | Teknologi | Keterangan |
|---|---|---|
| Runtime | Node.js v20+ | Runtime utama bot |
| WA Library | Baileys (unofficial) | Self-hosted, tidak perlu SIM card extra |
| Scheduler | node-cron | Penjadwalan reminder otomatis |
| Database | SQLite (better-sqlite3) | Simpan data anggota & riwayat konfirmasi |
| Logging | Winston / pino | Log semua aktivitas bot ke file |
| Process Manager | PM2 | Auto-restart jika bot crash di VPS |
| Infrastruktur | VPS Ubuntu (existing) | Dijalankan di VPS yang sudah ada |

### 9.2 Alur Kerja Bot

```
Scheduler (node-cron)
        │
        ▼
Ambil daftar anggota dari SQLite
        │
        ▼
Kirim pesan reminder ke grup WA via Baileys
        │
        ▼
Anggota reply pesan bot
        │
        ▼
Bot deteksi nomor WA pengirim → cocokkan dengan tabel members
        │
        ▼
Catat konfirmasi ke SQLite + kirim balasan ke grup
        │
        ▼
12.05 WIB: ambil data konfirmasi hari ini → kirim rekap ke grup
```

---

## 10. Struktur Database

### Tabel: `members`

| Field | Tipe | Keterangan |
|---|---|---|
| id | INTEGER PK | Auto-increment |
| name | TEXT | Nama anggota |
| wa_number | TEXT UNIQUE | Nomor WA format 628xxx |
| is_active | BOOLEAN | Aktif/nonaktif di sistem |
| created_at | DATETIME | Timestamp pendaftaran |

### Tabel: `daily_reports`

| Field | Tipe | Keterangan |
|---|---|---|
| id | INTEGER PK | Auto-increment |
| member_id | INTEGER FK | Referensi ke tabel members |
| report_date | DATE | Tanggal laporan (YYYY-MM-DD) |
| confirmed_at | DATETIME | Timestamp konfirmasi via WA |
| status | TEXT | `confirmed` / `missed` |

---

## 11. User Stories

| # | Sebagai | Saya ingin... | Sehingga... |
|---|---|---|---|
| US-01 | Anggota tim | Menerima reminder WA setiap pagi hari scrum | Saya tidak lupa daily report |
| US-02 | Anggota tim | Konfirmasi sudah lapor cukup dengan reply WA | Prosesnya mudah tanpa langkah ekstra |
| US-03 | Anggota tim | Diingatkan lagi jika belum lapor sampai jam 10 | Saya sempat lapor sebelum deadline |
| US-04 | Admin | Melihat rekap siapa yang sudah/belum lapor | Saya bisa monitoring tanpa tanya satu per satu |
| US-05 | Admin | Menambah/hapus anggota via command WA | Tidak perlu ubah kode atau restart bot |
| US-06 | Admin | Mengatur hari-hari scrum aktif | Bot hanya mengirim reminder di hari yang relevan |

---

## 12. Kriteria Penerimaan (Acceptance Criteria)

### AC-01: Reminder Terkirim Tepat Waktu

- Reminder pagi terkirim ke grup WA antara 07.00–07.01 WIB
- Reminder eskalasi hanya terkirim jika masih ada anggota yang belum konfirmasi
- Bot tidak mengirim reminder di hari Sabtu, Minggu, atau hari scrum yang dinonaktifkan

### AC-02: Konfirmasi Berfungsi

- Setiap reply dari nomor WA anggota terdaftar pada hari scrum aktif dianggap sebagai konfirmasi
- Bot merespons konfirmasi dalam <5 detik
- Konfirmasi ganda di hari yang sama tidak duplikat di database

### AC-03: Rekap Akurat

- Rekap 12.05 WIB menampilkan status yang akurat sesuai database
- Command `!rekap` menghasilkan output yang sama dengan rekap otomatis

### AC-04: Command Admin Aman

- Command admin (prefix `!`) hanya bisa dieksekusi dari nomor WA Alfan
- Jika nomor lain mencoba command admin, bot tidak merespons atau membalas "Tidak diizinkan"

---

## 13. Risiko & Mitigasi

| Risiko | Tingkat | Mitigasi |
|---|---|---|
| Akun WA di-ban karena penggunaan unofficial API | Tinggi | Gunakan nomor WA terpisah khusus bot. Batasi frekuensi pesan. |
| Bot crash / VPS restart menyebabkan reminder tidak terkirim | Sedang | Gunakan PM2 untuk auto-restart. Tambahkan health check sederhana. |
| Anggota ganti nomor WA tanpa notifikasi admin | Rendah | Admin update via `!hapus` + `!tambah`. Dokumentasikan SOP-nya. |
| Reply dari nomor tidak terdaftar memicu error | Rendah | Bot hanya proses reply dari nomor di tabel members. Nomor lain diabaikan silently. |

---

## 14. Milestone & Timeline

| Fase | Deliverable | Estimasi Durasi |
|---|---|---|
| Fase 1 | Setup proyek, koneksi WA, kirim pesan manual ke grup | 3–5 hari |
| Fase 2 | Scheduler reminder pagi & eskalasi, database SQLite | 3–5 hari |
| Fase 3 | Mekanisme konfirmasi via reply + balasan bot | 2–3 hari |
| Fase 4 | Rekap harian otomatis + command admin | 2–3 hari |
| Fase 5 | Testing, bug fix, deploy final ke VPS dengan PM2 | 2–3 hari |
| **Total** | — | **±2–3 minggu** |

---

## 15. Catatan Tambahan

- Library Baileys yang digunakan adalah unofficial WhatsApp API. Penggunaan untuk keperluan internal kelompok masih dalam toleransi pribadi, namun tetap ada risiko akun di-ban.
- Disarankan menggunakan **nomor WA terpisah** (bukan nomor pribadi Alfan) sebagai nomor bot untuk meminimalisir risiko.
- Data anggota dan riwayat laporan harus di-backup secara berkala dari VPS.
- Jika di masa depan dibutuhkan integrasi Slack API (auto-detect laporan tanpa reply WA), bisa ditambahkan sebagai Fase 6.

---

*PRD ini merupakan dokumen living — dapat diperbarui sesuai kebutuhan tim.*