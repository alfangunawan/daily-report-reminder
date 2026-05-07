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
  // participantPn = phone number; fallback to participant (LID), then remoteJid (DM)
  const jid = msg.key.participantPn || msg.key.participant || msg.key.remoteJid;
  return jid?.split('@')[0] || null;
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
