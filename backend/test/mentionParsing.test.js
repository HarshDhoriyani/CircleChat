import assert from 'node:assert/strict';
import test from 'node:test';
import { extractMentionUsernames } from '../src/services/chatService.js';

test('extractMentionUsernames finds unique usernames and ignores email addresses', () => {
  assert.deepEqual(
    extractMentionUsernames('Hey @Taylor, ask @taylor and email person@example.com. (@sam_2)'),
    ['taylor', 'sam_2']
  );
});
