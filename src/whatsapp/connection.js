const {
  default: makeWASocket,
  DisconnectReason,
  useMultiFileAuthState
} = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const logger = require('../utils/logger');

// Baileys requires Pino-compatible logger (trace/debug/info/warn/error/fatal).
// Winston lacks trace — use a silent adapter that only forwards warn/error.
const baileysLogger = {
  level: 'silent',
  trace: () => {},
  debug: () => {},
  info: () => {},
  warn: (msg) => logger.warn('[baileys] %s', typeof msg === 'object' ? JSON.stringify(msg) : msg),
  error: (msg) => logger.error('[baileys] %s', typeof msg === 'object' ? JSON.stringify(msg) : msg),
  fatal: (msg) => logger.error('[baileys] %s', typeof msg === 'object' ? JSON.stringify(msg) : msg),
  child: () => baileysLogger
};

let sock = null;
let qrCallback = null;

async function connectWhatsApp(onQr = null, onMessage = null) {
  qrCallback = onQr;

  const { state, saveCreds } = await useMultiFileAuthState('./data/auth');

  sock = makeWASocket({
    auth: state,
    logger: baileysLogger
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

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
