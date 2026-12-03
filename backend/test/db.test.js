import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import { connectDB, getDbStatus } from '../src/config/db.js';

test('connectDB rejects when MongoDB is unreachable and reports disconnected status', async (t) => {
  const previousUri = process.env.MONGODB_URI;
  process.env.MONGODB_URI = 'mongodb://127.0.0.1:1/circlechat_test';

  t.after(async () => {
    if (previousUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = previousUri;
    await mongoose.disconnect();
  });

  await assert.rejects(connectDB());
  assert.equal(getDbStatus(), false);
});
