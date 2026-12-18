import assert from 'node:assert/strict';
import test from 'node:test';
import { Message } from '../src/models/Message.js';
import { chatService } from '../src/services/chatService.js';

const originalFind = Message.find;
const originalCountDocuments = Message.countDocuments;
const originalVerifyMembership = chatService.verifyMembership;

const fetchWithPagination = async (page, limit, t) => {
  let actualSkip;
  let actualLimit;
  const query = {
    populate() {
      return this;
    },
    sort() {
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

  Message.find = () => query;
  Message.countDocuments = async () => 0;
  chatService.verifyMembership = async () => {};
  t.after(() => {
    Message.find = originalFind;
    Message.countDocuments = originalCountDocuments;
    chatService.verifyMembership = originalVerifyMembership;
  });

  const result = await chatService.getConversationMessages('conversation', 'user', { page, limit });
  return { result, actualSkip, actualLimit };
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
