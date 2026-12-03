import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { validateUploadedFile } from '../src/middleware/uploadMiddleware.js';

const validateFile = (file) =>
  new Promise((resolve) => {
    validateUploadedFile({ file }, {}, (error) => resolve(error || null));
  });

test('accepts a JPEG whose bytes match the declared MIME type', async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'circlechat-upload-test-'));
  const filePath = path.join(directory, 'image.bin');
  await writeFile(filePath, Buffer.from([0xff, 0xd8, 0xff, 0x00]));
  t.after(() => rm(directory, { recursive: true, force: true }));

  const error = await validateFile({ path: filePath, mimetype: 'image/jpeg' });

  assert.equal(error, null);
  assert.deepEqual(await readFile(filePath), Buffer.from([0xff, 0xd8, 0xff, 0x00]));
});

test('rejects a file whose bytes do not match its declared MIME type and removes it', async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'circlechat-upload-test-'));
  const filePath = path.join(directory, 'image.bin');
  await writeFile(filePath, Buffer.from('not an image'));
  t.after(() => rm(directory, { recursive: true, force: true }));

  const error = await validateFile({ path: filePath, mimetype: 'image/jpeg' });

  assert.equal(error?.statusCode, 400);
  await assert.rejects(readFile(filePath), { code: 'ENOENT' });
});
