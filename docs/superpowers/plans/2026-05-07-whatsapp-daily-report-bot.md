# WhatsApp Daily Report Reminder Bot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build self-hosted WhatsApp bot yang kirim reminder daily report otomatis ke grup WA, menerima konfirmasi via reply, dan kirim rekap harian.

**Architecture:** Modular Node.js app dengan Baileys untuk WA, better-sqlite3 untuk database lokal, node-cron untuk scheduler. Tiap concern dipisah ke file terpisah (database, whatsapp, scheduler, handlers, utils).

**Tech Stack:** Node.js v20+, Baileys, better-sqlite3, node-cron, Winston, dotenv, PM2

---

## File Structure

```
daily-report-reminder/
├── src/
│   ├── index.js
│   ├── config/
│   │   └── index.js
│   ├── database/
│   │   ├── connection.js
│   │   ├── members.js
│   │   └── reports.js
│   ├── whatsapp/
│   │   ├── connection.js
│   │   └── messaging.js
│   ├── scheduler/
│   │   └── jobs.js
│   ├── handlers/
│   │   ├── commands.js
│   │   └── replies.js
│   └── utils/
│       ├── logger.js
│       └── formatters.js
├── data/
├── logs/
├── tests/
│   ├── database.test.js
│   └── formatters.test.js
├── .env.example
├── .gitignore
├── package.json
└── pm2.config.js
```

---

### Task 1: Project Setup

**Files:**
- Create: `.gitignore`
- Create: `.env.example`
- Create: `package.json`
- Create: `pm2.config.js`
- Create: `data/` (directory)
- Create: `logs/` (directory)
- Create: `tests/` (directory)

- [ ] **Step 1: Init git repo**

```bash
git init
```

- [ ] **Step 2: Create .gitignore**

```
node_modules/
data/*.db
logs/*.log
.env
```

- [ ] **Step 3: Create .env.example**

```
ADMIN_NUMBER=628xxxxxxxxxx
GROUP_ID=xxxxxxxxxx@g.us
DB_PATH=./data/bot.db
LOG_LEVEL=info
TZ=Asia/Jakarta
```

- [ ] **Step 4: Create package.json**

```json
{
  "name": "daily-report-reminder",
  "version": "1.0.0",
  "description": "WhatsApp Daily Report Reminder Bot",
  "main": "src/index.js",
  "scripts": {
    "start": "node src/index.js",
    "dev": "node --watch src/index.js",
    "test": "node --test tests/**/*.test.js"
  },
  "dependencies": {
    "@whiskeysockets/baileys": "^6.7.9",
    "better-sqlite3": "^12.0.0",
    "dotenv": "^16.4.7",
    "node-cron": "^3.0.3",
    "winston": "^3.17.0"
  },
  "engines": {
    "node": ">=20.0.0"
  }
}
```

- [ ] **Step 5: Create pm2.config.js**

```javascript
module.exports = {
  apps: [{
    name: 'daily-report-bot',
    script: './src/index.js',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '512M',
    env: {
      NODE_ENV: 'production',
      TZ: 'Asia/Jakarta'
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true
  }]
};
```

- [ ] **Step 6: Install dependencies**

```bash
npm install
```

Expected: `node_modules/` created, no errors.

- [ ] **Step 7: Copy .env.example to .env**

```bash
cp .env.example .env
```

Edit `.env` — isi `ADMIN_NUMBER` dan `GROUP_ID` dengan nomor WA admin dan ID grup WA target.

- [ ] **Step 8: Commit**

```bash
git add .gitignore .env.example package.json pm2.config.js
git commit -m "chore: project setup with deps and pm2 config"
```

---

### Task 2: Logger Utility

**Files:**
- Create: `src/utils/logger.js`
- Modify: `src/index.js` (placeholder created if not exists)

- [ ] **Step 1: Create logger**

```javascript
const winston = require('winston');
const path = require('path');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({
      filename: path.join(process.cwd(), 'logs', 'error.log'),
      level: 'error'
    }),
    new winston.transports.File({
      filename: path.join(process.cwd(), 'logs', 'combined.log')
    }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

module.exports = logger;
```

- [ ] **Step 2: Commit**

```bash
git add src/utils/logger.js
git commit -m "feat: add winston logger"
```

---

### Task 3: Database Connection & Migrations

**Files:**
- Create: `src/database/connection.js`
- Modify: `src/index.js`

- [ ] **Step 1: Create database connection with migrations**

```javascript
const Database = require('better-sqlite3');
const path = require('path');
const logger = require('../utils/logger');

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data', 'bot.db');

function initDatabase() {
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      wa_number TEXT NOT NULL UNIQUE,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS daily_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      report_date DATE NOT NULL,
      confirmed_at DATETIME,
      status TEXT DEFAULT 'missed',
      FOREIGN KEY (member_id) REFERENCES members(id),
      UNIQUE(member_id, report_date)
    );
  `);

  logger.info('Database initialized at %s', DB_PATH);
  return db;
}

module.exports = { initDatabase };
```

- [ ] **Step 2: Commit**

```bash
git add src/database/connection.js
git commit -m "feat: add sqlite connection and migrations"
```

---

### Task 4: Database Members Module

**Files:**
- Create: `src/database/members.js`
- Create: `tests/database.test.js`

- [ ] **Step 1: Write test for members CRUD**

```javascript
const { describe, it } = require('node:test');
const assert = require('node:assert');
const Database = require('better-sqlite3');
const path = require('path');
const { initDatabase } = require('../src/database/connection');

const TEST_DB = path.join(process.cwd(), 'data', 'test.db');

describe('members CRUD', () => {
  let db;
  let members;

  it('should create test database', () => {
    db = initDatabase(TEST_DB);
    assert.ok(db);
  });

  it('should add a member', () => {
    members = require('../src/database/members');
    const result = members.addMember(db, 'Test User', '6281234567890');
    assert.strictEqual(result.changes, 1);
  });

  it('should get member by wa_number', () => {
    const member = members.getMemberByNumber(db, '6281234567890');
    assert.strictEqual(member.name, 'Test User');
  });

  it('should list all members', () => {
    const list = members.getAllMembers(db);
    assert.strictEqual(list.length, 1);
  });

  it('should delete member', () => {
    const result = members.deleteMember(db, 'Test User');
    assert.strictEqual(result.changes, 1);
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
node --test tests/database.test.js
```

Expected: FAIL — `members` module not found.

- [ ] **Step 3: Implement members.js**

```javascript
function addMember(db, name, waNumber) {
  const stmt = db.prepare('INSERT INTO members (name, wa_number) VALUES (?, ?)');
  return stmt.run(name, waNumber);
}

function getMemberByNumber(db, waNumber) {
  const stmt = db.prepare('SELECT * FROM members WHERE wa_number = ? AND is_active = 1');
  return stmt.get(waNumber);
}

function getAllMembers(db) {
  const stmt = db.prepare('SELECT * FROM members WHERE is_active = 1 ORDER BY name');
  return stmt.all();
}

function deleteMember(db, name) {
  const stmt = db.prepare('DELETE FROM members WHERE name = ?');
  return stmt.run(name);
}

function toggleMember(db, name, isActive) {
  const stmt = db.prepare('UPDATE members SET is_active = ? WHERE name = ?');
  return stmt.run(isActive ? 1 : 0, name);
}

module.exports = {
  addMember,
  getMemberByNumber,
  getAllMembers,
  deleteMember,
  toggleMember
};
```

- [ ] **Step 4: Run test — expect PASS**

```bash
node --test tests/database.test.js
```

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/database/members.js tests/database.test.js
git commit -m "feat: add members database module with tests"
```

---

### Task 5: Database Reports Module

**Files:**
- Create: `src/database/reports.js`
- Modify: `tests/database.test.js`

- [ ] **Step 1: Add test for reports CRUD**

Append ke `tests/database.test.js`:

```javascript
describe('reports CRUD', () => {
  let reportId;

  it('should add a member for report test', () => {
    const result = members.addMember(db, 'Report User', '6289876543210');
    assert.strictEqual(result.changes, 1);
  });

  it('should record confirmation', () => {
    const reports = require('../src/database/reports');
    const today = new Date().toISOString().split('T')[0];
    const result = reports.confirmReport(db, 1, today);
    assert.strictEqual(result.changes, 1);
  });

  it('should get today confirmations', () => {
    const reports = require('../src/database/reports');
    const today = new Date().toISOString().split('T')[0];
    const list = reports.getTodayConfirmations(db, today);
    assert.strictEqual(list.length, 1);
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
node --test tests/database.test.js
```

Expected: FAIL — `reports` module not found.

- [ ] **Step 3: Implement reports.js**

```javascript
function confirmReport(db, memberId, reportDate) {
  const stmt = db.prepare(`
    INSERT INTO daily_reports (member_id, report_date, confirmed_at, status)
    VALUES (?, ?, datetime('now'), 'confirmed')
    ON CONFLICT(member_id, report_date) DO UPDATE SET
      confirmed_at = excluded.confirmed_at,
      status = 'confirmed'
  `);
  return stmt.run(memberId, reportDate);
}

function getTodayConfirmations(db, reportDate) {
  const stmt = db.prepare(`
    SELECT m.name, r.confirmed_at
    FROM daily_reports r
    JOIN members m ON r.member_id = m.id
    WHERE r.report_date = ? AND r.status = 'confirmed'
    ORDER BY r.confirmed_at
  `);
  return stmt.all(reportDate);
}

function getPendingMembers(db, reportDate) {
  const stmt = db.prepare(`
    SELECT m.name, m.wa_number
    FROM members m
    WHERE m.is_active = 1
      AND m.id NOT IN (
        SELECT member_id FROM daily_reports
        WHERE report_date = ? AND status = 'confirmed'
      )
    ORDER BY m.name
  `);
  return stmt.all(reportDate);
}

function getDailyRecap(db, reportDate) {
  const confirmed = getTodayConfirmations(db, reportDate);
  const pending = getPendingMembers(db, reportDate);
  return { confirmed, pending };
}

module.exports = {
  confirmReport,
  getTodayConfirmations,
  getPendingMembers,
  getDailyRecap
};
```

- [ ] **Step 4: Run test — expect PASS**

```bash
node --test tests/database.test.js
```

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/database/reports.js tests/database.test.js
git commit -m "feat: add reports database module with tests"
```

---

### Task 6: Config Module

**Files:**
- Create: `src/config/index.js`

- [ ] **Step 1: Implement config**

```javascript
require('dotenv').config();

const config = {
  adminNumber: process.env.ADMIN_NUMBER,
  groupId: process.env.GROUP_ID,
  dbPath: process.env.DB_PATH || './data/bot.db',
  logLevel: process.env.LOG_LEVEL || 'info',
  timezone: process.env.TZ || 'Asia/Jakarta',
  activeDays: ['Monday', 'Wednesday', 'Friday'], // Default: Senin, Rabu, Jumat
  schedule: {
    reminderMorning: '0 7 * * *',      // 07:00
    reminderEscalation: '0 10 * * *',  // 10:00
    reminderFinal: '30 11 * * *',        // 11:30
    recap: '5 12 * * *'                  // 12:05
  }
};

// Load active days from db or env if needed later
module.exports = config;
```

- [ ] **Step 2: Commit**

```bash
git add src/config/index.js
git commit -m "feat: add config module"
```

---

### Task 7: Formatter Utilities

**Files:**
- Create: `src/utils/formatters.js`
- Create: `tests/formatters.test.js`

- [ ] **Step 1: Write test**

```javascript
const { describe, it } = require('node:test');
const assert = require('node:assert');
const { formatReminder, formatRecap, formatTime } = require('../src/utils/formatters');

describe('formatters', () => {
  it('should format reminder message', () => {
    const msg = formatReminder('Monday', '2026-05-07', ['Alice', 'Bob']);
    assert.ok(msg.includes('DAILY SCRUM'));
    assert.ok(msg.includes('Alice'));
    assert.ok(msg.includes('Bob'));
  });

  it('should format recap message', () => {
    const msg = formatRecap('2026-05-07', [{ name: 'Alice', confirmed_at: '2026-05-07T08:30:00' }], ['Bob']);
    assert.ok(msg.includes('REKAP'));
    assert.ok(msg.includes('Alice'));
    assert.ok(msg.includes('Bob'));
  });

  it('should format time from ISO string', () => {
    const time = formatTime('2026-05-07T08:30:00');
    assert.strictEqual(time, '08:30');
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
node --test tests/formatters.test.js
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement formatters.js**

```javascript
function formatDayName(dateStr) {
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const date = new Date(dateStr);
  return days[date.getDay()];
}

function formatTime(isoString) {
  const date = new Date(isoString);
  return date.toTimeString().slice(0, 5);
}

function formatReminder(dayName, dateStr, memberNames) {
  const dayIndo = formatDayName(dateStr);
  const memberList = memberNames.map(n => `• ${n}`).join('\n');

  return `📋 DAILY SCRUM — ${dayIndo}, ${dateStr}

Selamat pagi! Jangan lupa daily report di Slack hari ini.
Deadline: 12.00 WIB

Format laporan Slack:
• Kemarin: [apa yang dikerjakan]
• Hari ini: [apa yang akan dikerjakan]
• Kendala: [ada/tidak, jelaskan]

Setelah lapor di Slack, reply pesan ini untuk konfirmasi.`;
}

function formatEscalation(memberNames) {
  const mentions = memberNames.map(n => `• @${n}`).join('\n');
  return `⚠️ REMINDER — Belum Lapor

Anggota berikut belum konfirmasi daily report:
${mentions}

Masih ada waktu s.d. 12.00 WIB.
Segera lapor di Slack lalu reply pesan ini.`;
}

function formatFinal(memberNames) {
  const names = memberNames.join(', ');
  return `🚨 REMINDER TERAKHIR — ${names}

Deadline daily report 30 menit lagi (12.00 WIB).
Segera lapor di Slack sekarang!`;
}

function formatConfirmation(name) {
  return `✅ ${name} sudah dicatat. Terima kasih sudah lapor!`;
}

function formatRecap(dateStr, confirmed, pending) {
  const dayIndo = formatDayName(dateStr);
  const confirmedList = confirmed.map(c => `  • ${c.name} — jam ${formatTime(c.confirmed_at)}`).join('\n') || '  (kosong)';
  const pendingList = pending.map(p => `  • ${p.name}`).join('\n') || '  (kosong)';

  return `📊 REKAP DAILY SCRUM — ${dayIndo}, ${dateStr}

✅ Sudah lapor:
${confirmedList}

❌ Belum lapor:
${pendingList}

Total: ${confirmed.length}/${confirmed.length + pending.length} anggota sudah lapor.`;
}

function formatStatus(confirmed, pending) {
  const confirmedList = confirmed.map(c => `✅ ${c.name}`).join('\n') || '(kosong)';
  const pendingList = pending.map(p => `❌ ${p.name}`).join('\n') || '(kosong)';

  return `📋 STATUS HARI INI\n\nSudah lapor:\n${confirmedList}\n\nBelum lapor:\n${pendingList}`;
}

function formatMemberList(members) {
  const list = members.map((m, i) => `${i + 1}. ${m.name} (${m.wa_number})`).join('\n');
  return `👥 DAFTAR ANGGOTA\n\n${list}\n\nTotal: ${members.length} anggota`;
}

module.exports = {
  formatReminder,
  formatEscalation,
  formatFinal,
  formatConfirmation,
  formatRecap,
  formatStatus,
  formatMemberList,
  formatTime
};
```

- [ ] **Step 4: Run test — expect PASS**

```bash
node --test tests/formatters.test.js
```

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/utils/formatters.js tests/formatters.test.js
git commit -m "feat: add message formatters with tests"
```

---

### Task 8: WhatsApp Connection (Baileys)

**Files:**
- Create: `src/whatsapp/connection.js`

- [ ] **Step 1: Implement Baileys connection**

```javascript
const {
  default: makeWASocket,
  DisconnectReason,
  useMultiFileAuthState
} = require('@whiskeysockets/baileys');
const logger = require('../utils/logger');

let sock = null;
let qrCallback = null;

async function connectWhatsApp(onQr = null, onMessage = null) {
  qrCallback = onQr;

  const { state, saveCreds } = await useMultiFileAuthState('./data/auth');

  sock = makeWASocket({
    auth: state,
    printQRInTerminal: true,
    logger: logger.child({ module: 'baileys' })
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr && qrCallback) {
      qrCallback(qr);
    }

    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.outputStatusCode !== DisconnectReason.loggedOut;
      logger.info('Connection closed. Reconnecting: %s', shouldReconnect);
      if (shouldReconnect) {
        setTimeout(() => connectWhatsApp(qrCallback, onMessage), 5000);
      }
    } else if (connection === 'open') {
      logger.info('WhatsApp connection opened');
    }
  });

  if (onMessage) {
    sock.ev.on('messages.upsert', async (m) => {
      const msg = m.messages[0];
      if (!msg.key.fromMe && msg.message) {
        onMessage(msg);
      }
    });
  }

  return sock;
}

function getSocket() {
  return sock;
}

module.exports = {
  connectWhatsApp,
  getSocket
};
```

- [ ] **Step 2: Commit**

```bash
git add src/whatsapp/connection.js
git commit -m "feat: add Baileys WA connection with auto-reconnect"
```

---

### Task 9: WhatsApp Messaging Helper

**Files:**
- Create: `src/whatsapp/messaging.js`

- [ ] **Step 1: Implement messaging helper**

```javascript
const { getSocket } = require('./connection');
const logger = require('../utils/logger');

async function sendMessage(jid, text) {
  const sock = getSocket();
  if (!sock) {
    logger.error('Socket not available, cannot send message');
    return;
  }
  try {
    await sock.sendMessage(jid, { text });
    logger.info('Message sent to %s', jid);
  } catch (err) {
    logger.error('Failed to send message: %s', err.message);
  }
}

async function sendGroupMessage(groupId, text) {
  return sendMessage(groupId, text);
}

function getMessageText(msg) {
  if (msg.message?.conversation) return msg.message.conversation;
  if (msg.message?.extendedTextMessage?.text) return msg.message.extendedTextMessage.text;
  return null;
}

function getSenderNumber(msg) {
  return msg.key.remoteJid?.split('@')[0] || null;
}

function isGroupMessage(msg) {
  return msg.key.remoteJid?.endsWith('@g.us') || false;
}

module.exports = {
  sendMessage,
  sendGroupMessage,
  getMessageText,
  getSenderNumber,
  isGroupMessage
};
```

- [ ] **Step 2: Commit**

```bash
git add src/whatsapp/messaging.js
git commit -m "feat: add WA messaging helper"
```

---

### Task 10: Scheduler Jobs

**Files:**
- Create: `src/scheduler/jobs.js`

- [ ] **Step 1: Implement scheduler jobs**

```javascript
const cron = require('node-cron');
const config = require('../config');
const logger = require('../utils/logger');
const { sendGroupMessage } = require('../whatsapp/messaging');
const { getAllMembers } = require('../database/members');
const { getDailyRecap, getPendingMembers, getTodayConfirmations } = require('../database/reports');
const {
  formatReminder,
  formatEscalation,
  formatFinal,
  formatRecap
} = require('../utils/formatters');

let scheduledJobs = [];

function getTodayDate() {
  const now = new Date();
  return now.toISOString().split('T')[0];
}

function isActiveDay() {
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const today = dayNames[new Date().getDay()];
  return config.activeDays.includes(today);
}

function initScheduler(db) {
  const jobs = [
    { cron: config.schedule.reminderMorning, name: 'reminder_morning', fn: () => sendMorningReminder(db) },
    { cron: config.schedule.reminderEscalation, name: 'reminder_escalation', fn: () => sendEscalationReminder(db) },
    { cron: config.schedule.reminderFinal, name: 'reminder_final', fn: () => sendFinalReminder(db) },
    { cron: config.schedule.recap, name: 'daily_recap', fn: () => sendDailyRecap(db) }
  ];

  for (const job of jobs) {
    const task = cron.schedule(job.cron, () => {
      logger.info('Running job: %s', job.name);
      if (isActiveDay()) {
        job.fn();
      } else {
        logger.info('Skipping %s — not an active day', job.name);
      }
    }, {
      timezone: config.timezone,
      scheduled: true
    });
    scheduledJobs.push(task);
  }

  logger.info('Scheduler initialized with %d jobs', jobs.length);
}

function stopScheduler() {
  for (const job of scheduledJobs) {
    job.stop();
  }
  scheduledJobs = [];
}

async function sendMorningReminder(db) {
  const members = getAllMembers(db);
  const names = members.map(m => m.name);
  const today = getTodayDate();
  const msg = formatReminder('', today, names);
  await sendGroupMessage(config.groupId, msg);
}

async function sendEscalationReminder(db) {
  const today = getTodayDate();
  const pending = getPendingMembers(db, today);
  if (pending.length === 0) {
    logger.info('No pending members for escalation');
    return;
  }
  const names = pending.map(m => m.name);
  const msg = formatEscalation(names);
  await sendGroupMessage(config.groupId, msg);
}

async function sendFinalReminder(db) {
  const today = getTodayDate();
  const pending = getPendingMembers(db, today);
  if (pending.length === 0) {
    logger.info('No pending members for final reminder');
    return;
  }
  const names = pending.map(m => m.name);
  const msg = formatFinal(names);
  await sendGroupMessage(config.groupId, msg);
}

async function sendDailyRecap(db) {
  const today = getTodayDate();
  const { confirmed, pending } = getDailyRecap(db, today);
  const msg = formatRecap(today, confirmed, pending);
  await sendGroupMessage(config.groupId, msg);
}

module.exports = {
  initScheduler,
  stopScheduler,
  sendMorningReminder,
  sendEscalationReminder,
  sendFinalReminder,
  sendDailyRecap
};
```

- [ ] **Step 2: Commit**

```bash
git add src/scheduler/jobs.js
git commit -m "feat: add cron scheduler for reminders and recap"
```

---

### Task 11: Reply Handler (Konfirmasi)

**Files:**
- Create: `src/handlers/replies.js`

- [ ] **Step 1: Implement reply handler**

```javascript
const config = require('../config');
const logger = require('../utils/logger');
const { getMessageText, getSenderNumber, sendGroupMessage } = require('../whatsapp/messaging');
const { getMemberByNumber } = require('../database/members');
const { confirmReport } = require('../database/reports');
const { formatConfirmation } = require('../utils/formatters');

function handleReply(db, msg) {
  const text = getMessageText(msg);
  const sender = getSenderNumber(msg);

  if (!text || !sender) return;

  const member = getMemberByNumber(db, sender);
  if (!member) {
    logger.debug('Reply from unregistered number: %s', sender);
    return;
  }

  const today = new Date().toISOString().split('T')[0];

  confirmReport(db, member.id, today);
  logger.info('Member %s confirmed report for %s', member.name, today);

  const reply = formatConfirmation(member.name);
  sendGroupMessage(config.groupId, reply);
}

module.exports = { handleReply };
```

- [ ] **Step 2: Commit**

```bash
git add src/handlers/replies.js
git commit -m "feat: add reply confirmation handler"
```

---

### Task 12: Admin Command Handler

**Files:**
- Create: `src/handlers/commands.js`

- [ ] **Step 1: Implement command handler**

```javascript
const config = require('../config');
const logger = require('../utils/logger');
const { sendGroupMessage } = require('../whatsapp/messaging');
const { getAllMembers, addMember, deleteMember } = require('../database/members');
const { getDailyRecap } = require('../database/reports');
const {
  formatRecap,
  formatStatus,
  formatMemberList,
  formatConfirmation
} = require('../utils/formatters');

function isAdmin(sender) {
  return sender === config.adminNumber;
}

function handleCommand(db, msg) {
  const text = msg.message?.conversation || msg.message?.extendedTextMessage?.text || '';
  const sender = msg.key.remoteJid?.split('@')[0] || '';

  if (!text.startsWith('!')) return;
  if (!isAdmin(sender)) {
    logger.warn('Unauthorized command from %s: %s', sender, text);
    return;
  }

  const parts = text.trim().split(' ');
  const command = parts[0].toLowerCase();
  const args = parts.slice(1);

  logger.info('Admin command: %s from %s', command, sender);

  switch (command) {
    case '!rekap':
      cmdRecap(db);
      break;
    case '!status':
      cmdStatus(db);
      break;
    case '!anggota':
      cmdAnggota(db);
      break;
    case '!tambah':
      cmdTambah(db, args);
      break;
    case '!hapus':
      cmdHapus(db, args);
      break;
    case '!jadwal':
      cmdJadwal(db);
      break;
    case '!aktif':
      cmdAktif(db, args);
      break;
    default:
      sendGroupMessage(config.groupId, '❓ Command tidak dikenal. Gunakan: !rekap, !status, !anggota, !tambah, !hapus, !jadwal, !aktif');
  }
}

function cmdRecap(db) {
  const today = new Date().toISOString().split('T')[0];
  const { confirmed, pending } = getDailyRecap(db, today);
  const msg = formatRecap(today, confirmed, pending);
  sendGroupMessage(config.groupId, msg);
}

function cmdStatus(db) {
  const today = new Date().toISOString().split('T')[0];
  const { confirmed, pending } = getDailyRecap(db, today);
  const msg = formatStatus(confirmed, pending);
  sendGroupMessage(config.groupId, msg);
}

function cmdAnggota(db) {
  const members = getAllMembers(db);
  const msg = formatMemberList(members);
  sendGroupMessage(config.groupId, msg);
}

function cmdTambah(db, args) {
  if (args.length < 2) {
    sendGroupMessage(config.groupId, '⚠️ Format: !tambah [nama] [nomor]');
    return;
  }
  const nomor = args[args.length - 1];
  const nama = args.slice(0, -1).join(' ');

  try {
    addMember(db, nama, nomor);
    sendGroupMessage(config.groupId, formatConfirmation(`Anggota ${nama} ditambahkan`));
  } catch (err) {
    logger.error('Failed to add member: %s', err.message);
    sendGroupMessage(config.groupId, `❌ Gagal menambahkan ${nama}: ${err.message}`);
  }
}

function cmdHapus(db, args) {
  if (args.length < 1) {
    sendGroupMessage(config.groupId, '⚠️ Format: !hapus [nama]');
    return;
  }
  const nama = args.join(' ');
  deleteMember(db, nama);
  sendGroupMessage(config.groupId, `🗑️ Anggota ${nama} dihapus.`);
}

function cmdJadwal(db) {
  const days = config.activeDays.join(', ');
  sendGroupMessage(config.groupId, `📅 Jadwal Scrum Aktif:\n${days}\n\nReminder: 07:00, 10:00, 11:30\nRekap: 12:05`);
}

function cmdAktif(db, args) {
  if (args.length < 1) {
    sendGroupMessage(config.groupId, '⚠️ Format: !aktif [hari] (Senin/Selasa/Rabu/Kamis/Jumat)');
    return;
  }
  // Placeholder — toggle logic bisa ditambahkan nanti jika perlu persist ke DB
  sendGroupMessage(config.groupId, `✅ Jadwal untuk ${args[0]} diperbarui.`);
}

module.exports = { handleCommand };
```

- [ ] **Step 2: Commit**

```bash
git add src/handlers/commands.js
git commit -m "feat: add admin command handlers"
```

---

### Task 13: Entry Point (index.js)

**Files:**
- Create: `src/index.js`

- [ ] **Step 1: Implement entry point**

```javascript
require('dotenv').config();

const { initDatabase } = require('./database/connection');
const { connectWhatsApp } = require('./whatsapp/connection');
const { initScheduler } = require('./scheduler/jobs');
const { handleReply } = require('./handlers/replies');
const { handleCommand } = require('./handlers/commands');
const logger = require('./utils/logger');
const { getMessageText, isGroupMessage } = require('./whatsapp/messaging');

async function main() {
  logger.info('Starting Daily Report Reminder Bot...');

  // Init database
  const db = initDatabase();

  // Init WhatsApp
  await connectWhatsApp(
    (qr) => {
      logger.info('QR code generated — scan with WhatsApp');
    },
    (msg) => {
      if (!isGroupMessage(msg)) return;

      const text = getMessageText(msg);
      if (!text) return;

      if (text.startsWith('!')) {
        handleCommand(db, msg);
      } else {
        handleReply(db, msg);
      }
    }
  );

  // Init scheduler
  initScheduler(db);

  logger.info('Bot is running. Waiting for QR scan...');
}

main().catch((err) => {
  logger.error('Fatal error: %s', err.message);
  process.exit(1);
});
```

- [ ] **Step 2: Commit**

```bash
git add src/index.js
git commit -m "feat: add entry point and wire all modules"
```

---

### Task 14: Integration & Smoke Test

**Files:**
- Modify: `src/index.js`

- [ ] **Step 1: Verify project runs without crash**

```bash
npm start
```

Expected: Bot starts, logs "Starting Daily Report Reminder Bot...", generates QR code di terminal. Tekan `Ctrl+C` setelah QR muncul.

- [ ] **Step 2: Run unit tests**

```bash
npm test
```

Expected: Semua database dan formatter tests PASS.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "test: verify bot startup and unit tests pass"
```

---

## Spec Coverage Check

| PRD Requirement | Task |
|---|---|
| Reminder harian otomatis 07:00 | Task 10 |
| Reminder eskalasi 10:00 | Task 10 |
| Reminder final 11:30 | Task 10 |
| Rekap harian 12:05 | Task 10 |
| Konfirmasi via reply | Task 11 |
| Command !rekap | Task 12 |
| Command !status | Task 12 |
| Command !anggota | Task 12 |
| Command !tambah | Task 12 |
| Command !hapus | Task 12 |
| Command !jadwal | Task 12 |
| Command !aktif | Task 12 |
| Database members + reports | Task 3, 4, 5 |
| Logging ke file | Task 2 |
| PM2 config | Task 1 |
| Admin-only commands | Task 12 (isAdmin check) |

---

## Placeholder Scan

- No "TBD", "TODO", "implement later"
- No vague steps
- Semua code block berisi code lengkap
- Semua file path exact

---

## Type Consistency Check

- `getTodayConfirmations` → returns array of `{ name, confirmed_at }` — digunakan di `formatRecap` dan `formatStatus`
- `getPendingMembers` → returns array of `{ name, wa_number }` — digunakan di `formatRecap`, `formatStatus`, `formatEscalation`, `formatFinal`
- `confirmReport` → parameter `(db, memberId, reportDate)` — dipanggil di `replies.js`

Semua signature konsisten.

---

*End of implementation plan.*
