import assert from 'node:assert/strict';
import test from 'node:test';
import { Message } from '../src/models/Message.js';
import { chatService } from '../src/services/chatService.js';

const originalFind = Message.find;
const originalCountDocuments = Message.countDocuments;
const originalVerifyMembership = chatService.verifyMembership;

const fetchWithPagination = async (page, limit, t, before) => {
  let filter, sort;
  let actualSkip;
  let actualLimit;
  const query = {
    populate() {
      return this;
    },
    sort(value) {
      sort = value;
      return this;
    },
    skip(value) {
      actualSkip = value;
      return this;
    },
    limit(value) {
      actualLimit = value;
      return Promise.resolve([]);
    },
  };

  Message.find = value => { filter = value; return query; };
  Message.countDocuments = async () => 0;
  chatService.verifyMembership = async () => {};
  t.after(() => {
    Message.find = originalFind;
    Message.countDocuments = originalCountDocuments;
    chatService.verifyMembership = originalVerifyMembership;
  });

  const result = await chatService.getConversationMessages('conversation', 'user', { page, limit, before });
  return { result, actualSkip, actualLimit, filter, sort };
};

test('message pagination uses the capped limit when calculating the offset', async (t) => {
  const { result, actualSkip, actualLimit } = await fetchWithPagination(2, 150, t);

  assert.equal(actualSkip, 100);
  assert.equal(actualLimit, 100);
  assert.equal(result.page, 2);
});

test('message pagination defaults invalid page and limit values safely', async (t) => {
  const { result, actualSkip, actualLimit } = await fetchWithPagination('invalid', 'invalid', t);

  assert.equal(actualSkip, 0);
  assert.equal(actualLimit, 50);
  assert.equal(result.page, 1);
});

test('cursor uses the ID to disambiguate equal timestamps and retains visibility filters', async t => {
  const id = '0123456789abcdef01234567';
  const date = new Date(1700000000000);
  const { filter, sort } = await fetchWithPagination(1, 50, t, date.getTime() + ':' + id);
  assert.deepEqual(sort, { createdAt: -1, _id: -1 });
  assert.deepEqual(filter, {
    conversationId: 'conversation',
    deletedFor: { $ne: 'user' },
    $or: [{ createdAt: { $lt: date } }, { createdAt: date, _id: { $lt: id } }],
  });
});

test('invalid history cursors are rejected', async t => {
  await assert.rejects(fetchWithPagination(1, 50, t, 'invalid'), /Invalid history cursor/);
});
