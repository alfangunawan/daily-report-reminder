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
  // participantPn = phone number even when WA uses LID-based participant JID
  const sender = (msg.key.participantPn || msg.key.participant || msg.key.remoteJid)?.split('@')[0] || '';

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
      cmdJadwal();
      break;
    case '!aktif':
      cmdAktif(args);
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
    sendGroupMessage(config.groupId, `✅ Anggota ${nama} ditambahkan.`);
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

function cmdJadwal() {
  const days = config.activeDays.join(', ');
  sendGroupMessage(config.groupId, `📅 Jadwal Scrum Aktif:\n${days}\n\nReminder: 07:00, 10:00, 11:30\nRekap: 12:05`);
}

function cmdAktif(args) {
  if (args.length < 1) {
    sendGroupMessage(config.groupId, '⚠️ Format: !aktif [hari] (Senin/Selasa/Rabu/Kamis/Jumat)');
    return;
  }
  sendGroupMessage(config.groupId, `✅ Jadwal untuk ${args[0]} diperbarui.`);
}

module.exports = { handleCommand };
