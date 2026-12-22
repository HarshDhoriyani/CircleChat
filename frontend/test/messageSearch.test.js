import assert from 'node:assert/strict';
import test from 'node:test';
import { messageMatchesSearch } from '../src/utils/messageSearch.js';

test('message search matches sender names and usernames case-insensitively', () => {
  const message = {
    text: 'Ready for review',
    sender: { name: 'Taylor Reed', username: 'taylor_r' },
  };

  assert.equal(messageMatchesSearch(message, 'TAYLOR'), true);
  assert.equal(messageMatchesSearch(message, 'taylor_r'), true);
});

test('message search retains text and attachment filename matching', () => {
  const message = {
    text: 'Please review this',
    attachments: [{ name: 'release-notes.pdf' }],
  };

  assert.equal(messageMatchesSearch(message, 'review'), true);
  assert.equal(messageMatchesSearch(message, 'release-notes'), true);
});

test('message search ignores empty queries and safely handles missing messages', () => {
  assert.equal(messageMatchesSearch(undefined, 'search'), false);
  assert.equal(messageMatchesSearch({ text: 'message' }, '  '), false);
});
