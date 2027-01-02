import test from 'node:test';
import assert from 'node:assert/strict';
import { cursorFor, readHistory, reconcileHistory } from '../src/utils/history.js';

const row = n => ({
  _id: n.toString(16).padStart(24, '0'),
  createdAt: '2026-01-01T00:00:00.000Z',
});
const signal = () => new AbortController().signal;

test('returning from an outage fills every missed page and preserves the oldest boundary', async () => {
  const pages = [[6, 7], [4, 5], [2, 3]];
  const cursors = [];
  const result = await readHistory(async ({ before }) => {
    cursors.push(before);
    return { data: { messages: pages.shift().map(row), totalPages: pages.length + 1 } };
  }, undefined, cursorFor(row(3)), signal());
  assert.deepEqual(cursors, [undefined, cursorFor(row(6)), cursorFor(row(4))]);
  assert.deepEqual(result, { more: true, messages: [3, 4, 5, 6, 7].map(row) });
});

test('a late response after switching chats is discarded even if transport ignores abort', async () => {
  const controller = new AbortController();
  let finish;
  const request = readHistory(() => new Promise(resolve => { finish = resolve; }),
    undefined, undefined, controller.signal);
  controller.abort();
  finish({ data: { messages: [row(1)], totalPages: 1 } });
  await assert.rejects(request, { name: 'AbortError' });
});

test('earlier pages merge in order without duplicating live messages', () => {
  const existing = [row(3), row(4)];
  assert.deepEqual(reconcileHistory([...existing, row(5)], existing, [1, 2, 3].map(row), true),
    [1, 2, 3, 4, 5].map(row));
});

test('refresh respects concurrent edits, deletions, live arrivals and pending sends', () => {
  const snapshot = [1, 2, 3].map(row);
  const edited = { ...row(1), text: 'edited' };
  const pending = { ...row(5), pending: true };
  const current = [edited, snapshot[2], row(4), pending];
  assert.deepEqual(reconcileHistory(current, snapshot, [row(1), row(2)], false),
    [edited, row(4), pending]);
});
