function addMember(db, name, waNumber) {
  const stmt = db.prepare('INSERT INTO members (name, wa_number) VALUES (?, ?)');
  return stmt.run(name, waNumber);
}

function getMemberByNumber(db, waNumber) {
  const stmt = db.prepare('SELECT * FROM members WHERE wa_number = ? AND is_active = 1');
  return stmt.get(waNumber);
}

function getAllMembers(db) {
  const stmt = db.prepare('SELECT * FROM members WHERE is_active = 1 ORDER BY name');
  return stmt.all();
}

function deleteMember(db, name) {
  const stmt = db.prepare('DELETE FROM members WHERE name = ?');
  return stmt.run(name);
}

function toggleMember(db, name, isActive) {
  const stmt = db.prepare('UPDATE members SET is_active = ? WHERE name = ?');
  return stmt.run(isActive ? 1 : 0, name);
}

module.exports = {
  addMember,
  getMemberByNumber,
  getAllMembers,
  deleteMember,
  toggleMember
};
