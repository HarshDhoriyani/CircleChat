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

test('setTokenCookie creates an HttpOnly, JavaScript-inaccessible cookie', (t) => {
  const previousEnv = {
    NODE_ENV: process.env.NODE_ENV,
    COOKIE_EXPIRES_DAYS: process.env.COOKIE_EXPIRES_DAYS,
  };
  process.env.NODE_ENV = 'production';
  process.env.COOKIE_EXPIRES_DAYS = '7';

  t.after(() => {
    for (const [key, value] of Object.entries(previousEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  let cookieName;
  let cookieValue;
  let cookieOptions;
  const res = {
    cookie(name, value, options) {
      cookieName = name;
      cookieValue = value;
      cookieOptions = options;
    },
  };

  authService.setTokenCookie(res, 'signed-token');

  assert.equal(cookieName, 'token');
  assert.equal(cookieValue, 'signed-token');
  assert.equal(cookieOptions.httpOnly, true);
  assert.equal(cookieOptions.secure, true);
  assert.equal(cookieOptions.sameSite, 'none');
});
