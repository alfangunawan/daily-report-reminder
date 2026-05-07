const { describe, it, before } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');
const { initDatabase } = require('../src/database/connection');

const TEST_DB = path.join(process.cwd(), 'data', 'test.db');

let db;

describe('members CRUD', () => {
  let members;

  before(() => {
    if (fs.existsSync(TEST_DB)) {
      fs.unlinkSync(TEST_DB);
    }
    db = initDatabase(TEST_DB);
    members = require('../src/database/members');
  });

  it('should add a member', () => {
    const result = members.addMember(db, 'Test User', '6281234567890');
    assert.strictEqual(result.changes, 1);
  });

  it('should get member by wa_number', () => {
    const member = members.getMemberByNumber(db, '6281234567890');
    assert.strictEqual(member.name, 'Test User');
  });

  it('should list all members', () => {
    const list = members.getAllMembers(db);
    assert.ok(list.length >= 1);
  });

  it('should reject duplicate wa_number', () => {
    assert.throws(() => {
      members.addMember(db, 'Test User 2', '6281234567890');
    });
  });

  it('should delete member', () => {
    const result = members.deleteMember(db, 'Test User');
    assert.strictEqual(result.changes, 1);
  });
});

describe('reports CRUD', () => {
  it('should record confirmation', () => {
    const reports = require('../src/database/reports');
    const members = require('../src/database/members');
    // Add a member first for FK constraint
    const addResult = members.addMember(db, 'Report User', '6289876543210');
    const today = new Date().toISOString().split('T')[0];
    const result = reports.confirmReport(db, addResult.lastInsertRowid, today);
    assert.strictEqual(result.changes, 1);
  });

  it('should get today confirmations', () => {
    const reports = require('../src/database/reports');
    const today = new Date().toISOString().split('T')[0];
    const list = reports.getTodayConfirmations(db, today);
    assert.strictEqual(list.length, 1);
  });

  it('should get pending members', () => {
    const reports = require('../src/database/reports');
    const today = new Date().toISOString().split('T')[0];
    const list = reports.getPendingMembers(db, today);
    // Report User is confirmed, so pending should be Test User (but deleted) + any others
    assert.ok(Array.isArray(list));
  });
});
