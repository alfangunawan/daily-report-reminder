const { describe, it } = require('node:test');
const assert = require('node:assert');
const { formatReminder, formatRecap, formatTime } = require('../src/utils/formatters');

describe('formatters', () => {
  it('should format reminder message', () => {
    const msg = formatReminder('Monday', '2026-05-07', ['Alice', 'Bob']);
    assert.ok(msg.includes('DAILY SCRUM'));
    assert.ok(msg.includes('2026-05-07'));
  });

  it('should format recap message', () => {
    const msg = formatRecap('2026-05-07', [{ name: 'Alice', confirmed_at: '2026-05-07T08:30:00' }], [{ name: 'Bob' }]);
    assert.ok(msg.includes('REKAP'));
    assert.ok(msg.includes('Alice'));
    assert.ok(msg.includes('Bob'));
  });

  it('should format time from ISO string', () => {
    const time = formatTime('2026-05-07T08:30:00');
    assert.strictEqual(time, '08:30');
  });
});
