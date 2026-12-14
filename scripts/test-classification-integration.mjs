import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import { classificationEndpoint, createAnalysis, fromBlob } from './scanner-test-support.mjs';

const port = Number(process.argv[2] ?? 8081);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535);
const endpoint = classificationEndpoint({ platform: 'android', development: true, origin: 'http://127.0.0.1:' + port });
assert.equal(endpoint, 'http://127.0.0.1:' + port + '/api/classify');
const png = await readFile(new URL('../assets/images/favicon.png', import.meta.url));
const jpeg = await readFile(new URL('../assets/images/botanical-leaves.jpg', import.meta.url));

for (const [mime, bytes] of [['image/png', png], ['image/jpeg', jpeg]]) {
  test('cliente → servidor mock, envío binario único para ' + mime, async (t) => {
    let calls = 0;
    const photo = fromBlob(new Blob([bytes], { type: mime }));
    t.after(() => photo.release());
    const states = [];
    const client = createAnalysis(endpoint, (url, options) => {
      calls++;
      assert.equal(url, endpoint);
      assert.equal(options.method, 'POST');
      assert.equal(options.headers['Content-Type'], mime);
      assert.ok(options.body instanceof ArrayBuffer);
      assert.deepEqual(new Uint8Array(options.body), new Uint8Array(bytes));
      assert.equal(options.credentials, 'omit');
      assert.equal(options.redirect, 'error');
      return fetch(url, options);
    }, (state) => states.push(state));
    await Promise.all([client.start(photo), client.start(photo)]);
    assert.equal(calls, 1);
    assert.deepEqual(states.map((s) => s.status), ['loading', 'success']);
    assert.deepEqual(states[1].result.source, { provider: 'mock', simulated: true });
    assert.equal(states[1].result.classification.wasteName, null);
  });
}

test('el servidor rechaza los píxeles dañados aunque la firma sea válida', async (t) => {
  const photo = fromBlob(new Blob([png.subarray(0, 12)], { type: 'image/png' }));
  t.after(() => photo.release());
  const states = [];
  const client = createAnalysis(endpoint, fetch, (state) => states.push(state));
  await client.start(photo);
  assert.match(states.at(-1).message, /16 megapíxeles/);
});
