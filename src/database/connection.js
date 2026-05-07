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
