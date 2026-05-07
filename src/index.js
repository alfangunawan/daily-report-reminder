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

  const db = initDatabase();

  await connectWhatsApp(
    (qr) => {
      logger.info('QR code generated — scan with WhatsApp');
    },
    (msg) => {
      logger.info('Incoming message from JID: %s', msg.key.remoteJid);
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

  initScheduler(db);

  logger.info('Bot is running. Waiting for QR scan...');
}

main().catch((err) => {
  logger.error('Fatal error: %s', err.message);
  process.exit(1);
});
