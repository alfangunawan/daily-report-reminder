require('dotenv').config();

const config = {
  adminNumbers: (process.env.ADMIN_NUMBERS || '').split(',').map(n => n.trim()).filter(Boolean),
  groupId: process.env.GROUP_ID,
  dbPath: process.env.DB_PATH || './data/bot.db',
  logLevel: process.env.LOG_LEVEL || 'info',
  timezone: process.env.TZ || 'Asia/Jakarta',
  activeDays: ['Monday', 'Wednesday', 'Friday'],
  schedule: {
    reminderMorning: '0 7 * * *',
    reminderEscalation: '0 10 * * *',
    reminderFinal: '30 11 * * *',
    recap: '5 12 * * *'
  }
};

module.exports = config;
