const {
  default: makeWASocket,
  DisconnectReason,
  useMultiFileAuthState,
  fetchLatestBaileysVersion
} = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const pino = require('pino');
const logger = require('../utils/logger');

// Use real Pino (Baileys' native logger) at silent level — no output but all methods present.
const baileysLogger = pino({ level: 'silent' });

let sock = null;
let qrCallback = null;

async function connectWhatsApp(onQr = null, onMessage = null) {
  qrCallback = onQr;

  const { state, saveCreds } = await useMultiFileAuthState('./data/auth');
  const { version } = await fetchLatestBaileysVersion();
  logger.info('Using WA version: %s', version.join('.'));

  sock = makeWASocket({
    version,
    auth: state,
    logger: baileysLogger
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    logger.info('connection.update keys: %s', Object.keys(update).join(', '));
    if (connection) logger.info('connection state: %s', connection);
    if (lastDisconnect?.error) logger.info('disconnect error: %s | statusCode: %s | output: %s', lastDisconnect.error.message, lastDisconnect.error?.output?.statusCode, JSON.stringify(lastDisconnect.error?.output));

    if (qr) {
      qrcode.generate(qr, { small: true });
      logger.info('QR code generated — scan with WhatsApp');
      if (qrCallback) qrCallback(qr);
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
