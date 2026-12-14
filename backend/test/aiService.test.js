import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCatchMeUpMessageQuery } from '../src/services/aiService.js';

const conversationId = '507f1f77bcf86cd799439011';
const userId = '507f191e810c19729de860ea';
const messageId = '507f1f77bcf86cd799439012';

test('unread summaries can use a pre-read snapshot of message IDs', () => {
  const query = buildCatchMeUpMessageQuery(conversationId, userId, {
    unreadOnly: true,
    unreadMessageIds: [messageId],
  });

  assert.deepEqual(query, {
    conversationId,
    deletedFor: { $ne: userId },
    _id: { $in: [messageId] },
  });
});

test('unread summaries fall back to unread status when no snapshot is provided', () => {
  const query = buildCatchMeUpMessageQuery(conversationId, userId, {
    unreadOnly: true,
  });

  assert.deepEqual(query, {
    conversationId,
    deletedFor: { $ne: userId },
    readBy: { $ne: userId },
  });
});

test('unread message snapshots reject invalid IDs and excessive message counts', () => {
  assert.throws(
    () =>
      buildCatchMeUpMessageQuery(conversationId, userId, {
        unreadOnly: true,
        unreadMessageIds: ['invalid'],
      }),
    { statusCode: 400 }
  );
  assert.throws(
    () =>
      buildCatchMeUpMessageQuery(conversationId, userId, {
        unreadOnly: true,
        unreadMessageIds: Array(61).fill(messageId),
      }),
    { statusCode: 400 }
  );
});
