import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { test } from 'node:test';
import { crc32 } from 'node:zlib';

const port = Number(process.argv[2] ?? 8081);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535, 'Puerto local inválido');
const endpoint = `http://127.0.0.1:${port}/api/classify`;
const jpeg = await readFile(new URL('../assets/images/botanical-leaves.jpg', import.meta.url));
const png = await readFile(new URL('../assets/images/favicon.png', import.meta.url));
const maxBytes = 5 * 1024 * 1024;

function post(body, mime = 'image/png', options = {}) {
  return fetch(endpoint, {
    method: 'POST', headers: { 'Content-Type': mime }, body, redirect: 'error', ...options,
  });
}

async function expectError(response, status, code) {
  assert.equal(response.status, status);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const { error } = await response.json();
  assert.equal(error.code, code);
  assert.equal(typeof error.message, 'string');
}

for (const [mime, bytes] of [['image/jpeg', jpeg], ['image/png', png]]) {
  test(`clasificación simulada de ${mime}`, async () => {
    const response = await post(bytes, mime);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const { source, classification } = await response.json();
    assert.deepEqual(source, { provider: 'mock', simulated: true });
    assert.equal(classification.uncertain, true);
    assert.equal(classification.wasteName, null);
    assert.equal(classification.category, null);
    assert.equal(classification.probableMaterial, null);
    assert.equal(classification.recyclability, 'desconocida');
    assert.match(classification.description, /simulación/i);
    assert.deepEqual(classification.instructions, []);
    assert.deepEqual(classification.warnings, []);
  });
}

test('solicitud vacía y tipo ausente o no admitido', async () => {
  await expectError(await post(null), 400, 'MISSING_IMAGE');
  await expectError(await post(png, 'application/json'), 415, 'UNSUPPORTED_MEDIA_TYPE');
  await expectError(await post(png, undefined, { headers: {} }), 415, 'UNSUPPORTED_MEDIA_TYPE');
});

test('tipo declarado distinto, PNG truncado y JPEG con solo marcadores', async () => {
  for (const [mime, bytes] of [
    ['image/jpeg', png], ['image/png', jpeg], ['image/png', png.subarray(0, -2)],
    ['image/jpeg', Buffer.from([255, 216, 0, 255, 217])],
  ]) {
    await expectError(await post(bytes, mime), 422, 'INVALID_IMAGE');
  }
});

test('datos de píxeles corruptos aunque el bloque PNG tenga CRC válido', async () => {
  const corrupt = Buffer.from(png);
  const start = corrupt.indexOf('IDAT');
  const end = start + 4 + corrupt.readUInt32BE(start - 4);
  corrupt.fill(0, start + 4, end);
  corrupt.writeUInt32BE(crc32(corrupt.subarray(start, end)), end);
  await expectError(await post(corrupt), 422, 'INVALID_IMAGE');
});

test('límite de píxeles independiente del tamaño de la subida', async () => {
  const large = Buffer.from(png);
  large.writeUInt32BE(5000, 16);
  large.writeUInt32BE(5000, 20);
  large.writeUInt32BE(crc32(large.subarray(12, 29)), 29);
  await expectError(await post(large), 422, 'INVALID_IMAGE');
});

test('límite de bytes con y sin Content-Length', async () => {
  const oversized = Buffer.alloc(maxBytes + 1);
  await expectError(await post(oversized), 413, 'IMAGE_TOO_LARGE');
  const chunks = Readable.from([oversized.subarray(0, maxBytes), oversized.subarray(maxBytes)]);
  await expectError(await post(chunks, 'image/png', { duplex: 'half' }), 413, 'IMAGE_TOO_LARGE');
});

test('PNG válido de exactamente 5 MiB enviado por partes', async () => {
  // Insert an ancillary chunk before IEND. The pixels and their checksums stay intact.
  const padding = Buffer.alloc(maxBytes - png.length);
  padding.writeUInt32BE(padding.length - 12, 0);
  padding.write('ecOa', 4, 'ascii');
  padding.writeUInt32BE(crc32(padding.subarray(4, -4)), padding.length - 4);
  const chunks = Readable.from([png.subarray(0, -12), padding, png.subarray(-12)]);
  const response = await post(chunks, 'image/png', { duplex: 'half' });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).source.simulated, true);
});

test('GET no admite clasificación', async () => {
  assert.equal((await fetch(endpoint, { redirect: 'error' })).status, 405);
});
