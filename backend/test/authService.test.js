import assert from 'node:assert/strict';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { authService } from '../src/services/authService.js';

test('hashPassword returns a verifiable hash instead of the original password', async () => {
  const password = 'correct-horse-battery-staple';
  const hash = await authService.hashPassword(password);

  assert.notEqual(hash, password);
  assert.equal(await bcrypt.compare(password, hash), true);
  assert.equal(await bcrypt.compare('incorrect-password', hash), false);
});

test('generateToken signs the current session and token version', (t) => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret-with-at-least-32-characters';
  t.after(() => {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });

  const token = authService.generateToken(
    {
      _id: 'user-id',
      email: 'user@example.com',
      username: 'testuser',
      tokenVersion: 3,
    },
    'session-id'
  );
  const payload = jwt.verify(token, process.env.JWT_SECRET);

  assert.equal(payload.id, 'user-id');
  assert.equal(payload.tokenVersion, 3);
  assert.equal(payload.sessionId, 'session-id');
});
