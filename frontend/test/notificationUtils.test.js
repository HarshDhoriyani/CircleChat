import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isWithinQuietHours,
  shouldNotifyForMessage,
  shouldPlayMessageSound,
} from '../src/utils/notificationUtils.js';

test('quiet hours support daytime and overnight ranges', () => {
  assert.equal(
    isWithinQuietHours({ enabled: true, start: '22:00', end: '07:00' }, new Date(2026, 0, 1, 23, 0)),
    true
  );
  assert.equal(
    isWithinQuietHours({ enabled: true, start: '22:00', end: '07:00' }, new Date(2026, 0, 1, 12, 0)),
    false
  );
  assert.equal(
    isWithinQuietHours({ enabled: true, start: '09:00', end: '17:00' }, new Date(2026, 0, 1, 12, 0)),
    true
  );
});

test('mention notifications can remain enabled while general message notifications are off', () => {
  const defaults = {
    isCurrentChat: false,
    isFromMe: false,
    isMuted: false,
    preferences: { enabled: false, mentionsEnabled: true },
  };

  assert.equal(shouldNotifyForMessage({ ...defaults, isMentioned: true }), true);
  assert.equal(shouldNotifyForMessage({ ...defaults, isMentioned: false }), false);
  assert.equal(shouldNotifyForMessage({ ...defaults, isMentioned: true, isMuted: true }), false);
  assert.equal(shouldPlayMessageSound({ ...defaults, isMentioned: true }), true);
  assert.equal(shouldPlayMessageSound({ ...defaults, isMentioned: false }), false);
});
