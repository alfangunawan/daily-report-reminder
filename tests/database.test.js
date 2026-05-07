const { describe, it, before } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { initDatabase } = require('../src/database/connection');

const TEST_DB = path.join(process.cwd(), 'data', 'test.db');

describe('members CRUD', () => {
  let db;
  let members;

  before(() => {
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
