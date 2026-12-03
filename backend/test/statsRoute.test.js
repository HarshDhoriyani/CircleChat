import assert from 'node:assert/strict';
import test from 'node:test';
import app from '../src/app.js';

test('stats endpoint reports unavailable when the database is disconnected', async (t) => {
  const server = app.listen(0);
  t.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      })
  );

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/stats`);
  const body = await response.json();

  assert.equal(response.status, 503);
  assert.equal(body.success, false);
  assert.equal(body.status, 'unavailable');
  assert.equal(body.data, undefined);
});
