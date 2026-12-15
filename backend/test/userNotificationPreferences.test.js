import assert from 'node:assert/strict';
import test from 'node:test';
import { User } from '../src/models/User.js';

test('notification preferences default to messages and mentions enabled with quiet hours off', () => {
  const user = new User({
    name: 'Test User',
    username: 'test_user',
    email: 'test@example.com',
    passwordHash: 'hash',
  });

  assert.deepEqual(user.notificationPreferences.toObject(), {
    enabled: true,
    mentionsEnabled: true,
    quietHours: {
      enabled: false,
      start: '22:00',
      end: '08:00',
    },
  });
});
