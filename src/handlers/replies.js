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
