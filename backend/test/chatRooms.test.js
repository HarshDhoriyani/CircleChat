import test from 'node:test';
import assert from 'node:assert/strict';
import { Conversation } from '../src/models/Conversation.js';
import { handleChatEvents } from '../src/sockets/chatHandlers.js';
import { SOCKET_EVENTS } from '../src/config/constants.js';

test('leaving while membership is being checked cancels a pending room join', async t => {
  const handlers = new Map();
  const events = [];
  const rooms = new Set();
  const socket = {
    connected: true,
    userId: 'me',
    user: { name: 'Tester' },
    rooms,
    to: room => ({ emit: event => events.push([room, event]) }),
    on: (event, handler) => handlers.set(event, handler),
    join: room => rooms.add(room),
    leave: room => rooms.delete(room),
  };
  const checks = [];
  t.mock.method(Conversation, 'findOne', () => ({
    select: () => new Promise(resolve => checks.push(resolve)),
  }));
  handleChatEvents({}, socket);
  const join = handlers.get(SOCKET_EVENTS.JOIN_CONVERSATION);
  const first = join({ conversationId: 'first' });
  handlers.get(SOCKET_EVENTS.LEAVE_CONVERSATION)({ conversationId: 'first' });
  const second = join({ conversationId: 'second' });
  checks[1]({});
  checks[0]({});
  await Promise.all([first, second]);
  assert.deepEqual([...rooms], ['conv:second']);
  const typing = handlers.get(SOCKET_EVENTS.TYPING_START)({ conversationId: 'second' });
  checks[2]({});
  await typing;
  handlers.get('disconnecting')();
  assert.deepEqual(events, [
    ['conv:second', SOCKET_EVENTS.USER_TYPING],
    ['conv:second', SOCKET_EVENTS.USER_STOP_TYPING],
  ]);
});
