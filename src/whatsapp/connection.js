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
