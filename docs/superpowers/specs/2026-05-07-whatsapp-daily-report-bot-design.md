# Design Spec — WhatsApp Daily Report Reminder Bot

**Date:** 2026-05-07
**Status:** Approved
**Approach:** Modular (Approach B)

---

## 1. Overview

Self-hosted WhatsApp bot yang kirim reminder daily report ke grup WA kelompok matkul.
- Jadwal reminder otomatis Senin–Jumat
- Konfirmasi via reply WA
- Rekap harian pukul 12.05 WIB
- Command admin dari nomor Alfan

---

## 2. Tech Stack

| Komponen | Teknologi |
|---|---|
| Runtime | Node.js v20+ |
| WA Library | Baileys (@whiskeysockets/baileys) |
| Scheduler | node-cron |
| Database | better-sqlite3 |
| Logging | Winston |
| Process Manager | PM2 |

---

## 3. Project Structure

```
daily-report-reminder/
├── src/
│   ├── index.js              # Entry point
│   ├── config/
│   │   └── index.js          # Env vars, jadwal, admin number
│   ├── database/
│   │   ├── connection.js       # SQLite init & migrations
│   │   ├── members.js        # CRUD members
│   │   └── reports.js        # CRUD daily_reports
│   ├── whatsapp/
│   │   ├── connection.js       # Baileys socket & auth
│   │   └── messaging.js        # Helper kirim pesan
│   ├── scheduler/
│   │   └── jobs.js             # Cron jobs: 07:00, 10:00, 11:30, 12:05
│   ├── handlers/
│   │   ├── commands.js         # !rekap, !status, !anggota, dll
│   │   └── replies.js          # Handle reply konfirmasi
│   └── utils/
│       ├── logger.js           # Winston logger
│       └── formatters.js       # Template pesan, format tanggal
├── data/                       # SQLite DB file
├── logs/                       # Log files
├── .env.example
├── package.json
└── pm2.config.js
```

---

## 4. Database Schema

### Tabel: `members`

| Field | Tipe | Keterangan |
|---|---|---|
| id | INTEGER PK | Auto-increment |
| name | TEXT | Nama anggota |
| wa_number | TEXT UNIQUE | Nomor WA format 628xxx |
| is_active | BOOLEAN | Default TRUE |
| created_at | DATETIME | DEFAULT CURRENT_TIMESTAMP |

### Tabel: `daily_reports`

| Field | Tipe | Keterangan |
|---|---|---|
| id | INTEGER PK | Auto-increment |
| member_id | INTEGER FK | → members.id |
| report_date | DATE | YYYY-MM-DD |
| confirmed_at | DATETIME | Timestamp konfirmasi |
| status | TEXT | `confirmed` / `missed` |

---

## 5. Data Flow

```
Cron Trigger (node-cron)
    │
    ▼
Cek hari aktif dari config
    │
    ▼
Ambil daftar members dari SQLite
    │
    ▼
Kirim pesan reminder ke grup WA via Baileys
    │
    ▼
Anggota reply pesan bot
    │
    ▼
Baileys terima message event → handler cocokkan nomor pengirim dengan members.wa_number
    │
    ▼
Catat konfirmasi ke daily_reports + kirim balasan ke grup
    │
    ▼
12.05 WIB → ambil data konfirmasi hari ini → kirim rekap
```

---

## 6. Scheduler Jobs

| Waktu | Job | Kondisi |
|---|---|---|
| 07:00 WIB | reminder_pagi | Selalu di hari aktif |
| 10:00 WIB | reminder_eskalasi | Hanya jika ada yang belum konfirmasi |
| 11:30 WIB | reminder_final | Hanya jika ada yang belum konfirmasi |
| 12:05 WIB | rekap_harian | Selalu di hari aktif |

Semua WIB. Timezone diset via `TZ=Asia/Jakarta`.

---

## 7. Admin Commands

| Command | Fungsi | Akses |
|---|---|---|
| `!rekap` | Rekap hari ini | Admin only |
| `!status` | Siapa sudah/belum hari ini | Admin only |
| `!anggota` | Daftar anggota | Admin only |
| `!tambah [nama] [nomor]` | Tambah anggota | Admin only |
| `!hapus [nama]` | Hapus anggota | Admin only |
| `!jadwal` | Lihat jadwal aktif | Admin only |
| `!aktif [hari]` | Toggle hari scrum | Admin only |

Nomor non-admin → diabaikan silently atau balas "Tidak diizinkan".

---

## 8. Error Handling

- Baileys disconnect → auto reconnect dengan exponential backoff
- SQLite locked → retry query (better-sqlite3 synchronous, low risk)
- Kirim pesan gagal → log error, tidak crash bot
- Reply dari nomor tidak terdaftar → diabaikan silently

---

## 9. Security

- Admin number di-config via env var `ADMIN_NUMBER`
- Group ID di-config via env var `GROUP_ID`
- No expose command ke nomor non-admin
- Backup DB berkala (diluar scope implementasi — catat di docs)

---

## 10. Environment Variables

```
ADMIN_NUMBER=628xxxxxxxxxx
GROUP_ID=1234567890@g.us
TZ=Asia/Jakarta
LOG_LEVEL=info
```

---

*End of design spec.*
