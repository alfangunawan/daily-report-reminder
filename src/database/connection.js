const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');

function initDatabase(dbPath) {
  const finalPath = dbPath || process.env.DB_PATH || path.join(process.cwd(), 'data', 'bot.db');
  const dataDir = path.dirname(finalPath);
  fs.mkdirSync(dataDir, { recursive: true });

  const db = new Database(finalPath);

  const journalMode = db.pragma('journal_mode = WAL', { simple: true });
  if (journalMode !== 'wal') {
    logger.warn('Failed to enable WAL mode. Current mode: %s', journalMode);
  }

  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      wa_number TEXT NOT NULL UNIQUE,
      is_active INTEGER DEFAULT 1 CHECK(is_active IN (0, 1)),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS daily_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      report_date DATE NOT NULL,
      confirmed_at DATETIME,
      status TEXT DEFAULT 'missed' CHECK(status IN ('missed', 'confirmed')),
      FOREIGN KEY (member_id) REFERENCES members(id),
      UNIQUE(member_id, report_date)
    );
  `);

  logger.info('Database initialized at %s', finalPath);
  return db;
}

module.exports = { initDatabase };
