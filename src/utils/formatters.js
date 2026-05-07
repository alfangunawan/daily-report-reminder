function formatDayName(dateStr) {
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const date = new Date(dateStr);
  return days[date.getDay()];
}

function formatTime(isoString) {
  const date = new Date(isoString);
  return date.toTimeString().slice(0, 5);
}

function formatReminder(dayName, dateStr, memberNames) {
  const dayIndo = formatDayName(dateStr);

  return `📋 DAILY SCRUM — ${dayIndo}, ${dateStr}

Selamat pagi! Jangan lupa daily report di Slack hari ini.
Deadline: 12.00 WIB

Format laporan Slack:
• Kemarin: [apa yang dikerjakan]
• Hari ini: [apa yang akan dikerjakan]
• Kendala: [ada/tidak, jelaskan]

Setelah lapor di Slack, reply pesan ini untuk konfirmasi.`;
}

function formatEscalation(memberNames) {
  const mentions = memberNames.map(n => `• @${n}`).join('\n');
  return `⚠️ REMINDER — Belum Lapor

Anggota berikut belum konfirmasi daily report:
${mentions}

Masih ada waktu s.d. 12.00 WIB.
Segera lapor di Slack lalu reply pesan ini.`;
}

function formatFinal(memberNames) {
  const names = memberNames.join(', ');
  return `🚨 REMINDER TERAKHIR — ${names}

Deadline daily report 30 menit lagi (12.00 WIB).
Segera lapor di Slack sekarang!`;
}

function formatConfirmation(name) {
  return `✅ ${name} sudah dicatat. Terima kasih sudah lapor!`;
}

function formatRecap(dateStr, confirmed, pending) {
  const dayIndo = formatDayName(dateStr);
  const confirmedList = confirmed.map(c => `  • ${c.name} — jam ${formatTime(c.confirmed_at)}`).join('\n') || '  (kosong)';
  const pendingList = pending.map(p => `  • ${p.name}`).join('\n') || '  (kosong)';

  return `📊 REKAP DAILY SCRUM — ${dayIndo}, ${dateStr}

✅ Sudah lapor:
${confirmedList}

❌ Belum lapor:
${pendingList}

Total: ${confirmed.length}/${confirmed.length + pending.length} anggota sudah lapor.`;
}

function formatStatus(confirmed, pending) {
  const confirmedList = confirmed.map(c => `✅ ${c.name}`).join('\n') || '(kosong)';
  const pendingList = pending.map(p => `❌ ${p.name}`).join('\n') || '(kosong)';

  return `📋 STATUS HARI INI\n\nSudah lapor:\n${confirmedList}\n\nBelum lapor:\n${pendingList}`;
}

function formatMemberList(members) {
  const list = members.map((m, i) => `${i + 1}. ${m.name} (${m.wa_number})`).join('\n');
  return `👥 DAFTAR ANGGOTA\n\n${list}\n\nTotal: ${members.length} anggota`;
}

module.exports = {
  formatReminder,
  formatEscalation,
  formatFinal,
  formatConfirmation,
  formatRecap,
  formatStatus,
  formatMemberList,
  formatTime
};
