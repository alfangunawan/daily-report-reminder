function confirmReport(db, memberId, reportDate) {
  const stmt = db.prepare(`
    INSERT INTO daily_reports (member_id, report_date, confirmed_at, status)
    VALUES (?, ?, datetime('now'), 'confirmed')
    ON CONFLICT(member_id, report_date) DO UPDATE SET
      confirmed_at = excluded.confirmed_at,
      status = 'confirmed'
  `);
  return stmt.run(memberId, reportDate);
}

function getTodayConfirmations(db, reportDate) {
  const stmt = db.prepare(`
    SELECT m.name, r.confirmed_at
    FROM daily_reports r
    JOIN members m ON r.member_id = m.id
    WHERE r.report_date = ? AND r.status = 'confirmed'
    ORDER BY r.confirmed_at
  `);
  return stmt.all(reportDate);
}

function getPendingMembers(db, reportDate) {
  const stmt = db.prepare(`
    SELECT m.name, m.wa_number
    FROM members m
    WHERE m.is_active = 1
      AND m.id NOT IN (
        SELECT member_id FROM daily_reports
        WHERE report_date = ? AND status = 'confirmed'
      )
    ORDER BY m.name
  `);
  return stmt.all(reportDate);
}

function getDailyRecap(db, reportDate) {
  const confirmed = getTodayConfirmations(db, reportDate);
  const pending = getPendingMembers(db, reportDate);
  return { confirmed, pending };
}

module.exports = {
  confirmReport,
  getTodayConfirmations,
  getPendingMembers,
  getDailyRecap
};
