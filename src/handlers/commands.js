const config = require('../config');

const DAY_MAP = {
  senin: 'Monday',
  selasa: 'Tuesday',
  rabu: 'Wednesday',
  kamis: 'Thursday',
  jumat: 'Friday',
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday'
};
const logger = require('../utils/logger');
const { sendGroupMessage } = require('../whatsapp/messaging');
const { getAllMembers, addMember, deleteMember } = require('../database/members');
const { getDailyRecap } = require('../database/reports');
const {
  formatRecap,
  formatStatus,
  formatMemberList
} = require('../utils/formatters');

function isAdmin(sender) {
  return config.adminNumbers.includes(sender);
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
    case '!nonaktif':
      cmdNonaktif(args);
      break;
    case '!help':
      cmdHelp();
      break;
    default:
      sendGroupMessage(config.groupId, '❓ Command tidak dikenal. Ketik *!help* untuk melihat daftar command.');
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
  try {
    const result = deleteMember(db, nama);
    if (result.changes === 0) {
      sendGroupMessage(config.groupId, `⚠️ Anggota "${nama}" tidak ditemukan.`);
    } else {
      sendGroupMessage(config.groupId, `🗑️ Anggota ${nama} berhasil dihapus.`);
    }
  } catch (err) {
    logger.error('Failed to delete member: %s', err.message);
    sendGroupMessage(config.groupId, `❌ Gagal menghapus ${nama}: ${err.message}`);
  }
}

const DAY_NAME_ID = {
  Monday: 'Senin',
  Tuesday: 'Selasa',
  Wednesday: 'Rabu',
  Thursday: 'Kamis',
  Friday: 'Jumat'
};

function cmdJadwal() {
  const days = config.activeDays.map(d => DAY_NAME_ID[d] || d).join(', ');
  const daysEn = config.activeDays.join(', ');
  sendGroupMessage(config.groupId, `📅 *Jadwal Scrum Aktif:*\n${days}\n\n⏰ Reminder: 07:00, 10:00, 11:30\n📊 Rekap: 12:05`);
}

function cmdAktif(args) {
  if (args.length < 1) {
    sendGroupMessage(config.groupId, '⚠️ Format: !aktif [hari] (Senin/Selasa/Rabu/Kamis/Jumat)');
    return;
  }
  const key = args[0].toLowerCase();
  const day = DAY_MAP[key];
  if (!day) {
    sendGroupMessage(config.groupId, `⚠️ Hari tidak dikenal: ${args[0]}. Gunakan: Senin/Selasa/Rabu/Kamis/Jumat`);
    return;
  }
  if (!config.activeDays.includes(day)) {
    config.activeDays.push(day);
    // Sort by day order
    const order = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    config.activeDays.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  }
  const days = config.activeDays.join(', ');
  sendGroupMessage(config.groupId, `✅ ${args[0]} ditambahkan ke jadwal aktif.\n📅 Jadwal sekarang: ${days}`);
}

function cmdNonaktif(args) {
  if (args.length < 1) {
    sendGroupMessage(config.groupId, '⚠️ Format: !nonaktif [hari] (Senin/Selasa/Rabu/Kamis/Jumat)');
    return;
  }
  const key = args[0].toLowerCase();
  const day = DAY_MAP[key];
  if (!day) {
    sendGroupMessage(config.groupId, `⚠️ Hari tidak dikenal: ${args[0]}. Gunakan: Senin/Selasa/Rabu/Kamis/Jumat`);
    return;
  }
  const idx = config.activeDays.indexOf(day);
  if (idx === -1) {
    sendGroupMessage(config.groupId, `ℹ️ ${args[0]} memang tidak ada di jadwal aktif.`);
    return;
  }
  config.activeDays.splice(idx, 1);
  const days = config.activeDays.length > 0 ? config.activeDays.join(', ') : '(kosong)';
  sendGroupMessage(config.groupId, `✅ ${args[0]} dihapus dari jadwal aktif.\n📅 Jadwal sekarang: ${days}`);
}

function cmdHelp() {
  const msg = [
    '📖 *Daftar Command Bot Daily Report*',
    '',
    '📊 *Laporan & Status*',
    '• `!rekap` — Tampilkan rekap laporan hari ini',
    '• `!status` — Lihat siapa yang sudah & belum laporan',
    '',
    '👥 *Manajemen Anggota*',
    '• `!anggota` — Lihat daftar semua anggota',
    '• `!tambah [nama] [nomor]` — Tambah anggota baru',
    '• `!hapus [nama]` — Hapus anggota',
    '',
    '📅 *Jadwal Scrum*',
    '• `!jadwal` — Lihat jadwal hari aktif saat ini',
    '• `!aktif [hari]` — Tambah hari aktif scrum',
    '• `!nonaktif [hari]` — Hapus hari dari jadwal aktif',
    '  _Hari: Senin / Selasa / Rabu / Kamis / Jumat_',
    '',
    '❓ *Lainnya*',
    '• `!help` — Tampilkan pesan ini',
  ].join('\n');
  sendGroupMessage(config.groupId, msg);
}

module.exports = { handleCommand };
