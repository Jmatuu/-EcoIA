import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import {
  fromBlob, fromPictureRef, fromTemporaryFile, preparePhoto, PhotoError,
} from './scanner-test-support.mjs';

const jpeg = await readFile(new URL('../assets/images/botanical-leaves.jpg', import.meta.url));
const png = await readFile(new URL('../assets/images/favicon.png', import.meta.url));
const maxBytes = 5 * 1024 * 1024;
const blob = (bytes, type = 'image/jpeg') => new Blob([bytes], { type });

function temporary(overrides = {}) {
  return {
    uri: 'file:///cache/camera.jpg', type: 'image/jpeg', size: jpeg.length, exists: true,
    async arrayBuffer() { return new Uint8Array(jpeg).buffer; },
    delete() { assert.ok(this.exists); this.exists = false; },
    ...overrides,
  };
}

test('web conserva la vista previa, comparte lecturas y revoca la URL al descartar', async () => {
  const photo = fromBlob(blob(png, 'image/png'));
  const first = photo.read();
  assert.equal(first, photo.read());
  const image = await first;
  assert.ok(image instanceof ArrayBuffer);
  assert.deepEqual(new Uint8Array(image), new Uint8Array(png));
  assert.equal(first, photo.read());
  assert.equal((await fetch(photo.source)).status, 200);
  photo.release();
  photo.release();
  await assert.rejects(fetch(photo.source));
  await assert.rejects(photo.read(), /descartó/);
});

test('valida MIME y firma, incluidos tipos cruzados y firmas truncadas', async () => {
  for (const input of [
    blob([], 'image/png'), blob(jpeg, ''), blob(png, 'image/gif'), blob(jpeg, 'image/png'),
    blob(png), blob(png.subarray(0, 7), 'image/png'), blob(Uint8Array.of(255, 216, 0)),
  ]) await assert.rejects(preparePhoto(input), PhotoError);
  const body = await preparePhoto(blob(jpeg, 'IMAGE/JPEG; charset=binary'));
  assert.deepEqual(new Uint8Array(body), new Uint8Array(jpeg));
  await assert.rejects(preparePhoto(temporary({ type: 'image/gif', arrayBuffer: assert.fail })), PhotoError);
});

test('acepta exactamente 5 MiB y comprueba el tamaño antes y después de leer', async () => {
  const bytes = new Uint8Array(maxBytes);
  bytes.set(jpeg);
  assert.equal((await preparePhoto(blob(bytes))).byteLength, maxBytes);
  await assert.rejects(preparePhoto(blob(new Uint8Array(maxBytes + 1))), /5 MiB/);
  await assert.rejects(preparePhoto(temporary({ size: maxBytes + 1, arrayBuffer: assert.fail })), /5 MiB/);
  await assert.rejects(preparePhoto(temporary({ arrayBuffer: async () => new ArrayBuffer(maxBytes + 1) })), /5 MiB/);
  await assert.rejects(preparePhoto(temporary({ size: jpeg.length + 1 })), PhotoError);
});

test('Android conserva el archivo de la vista previa hasta que termine la lectura', async () => {
  const file = temporary();
  const photo = fromTemporaryFile(file);
  assert.equal(photo.source, file.uri);
  const reading = photo.read();
  photo.release();
  assert.ok(file.exists);
  assert.deepEqual(new Uint8Array(await reading), new Uint8Array(jpeg));
  assert.equal(file.exists, false);
  photo.release();
});

for (const key of ['url', 'uri']) {
  test('PictureRef con ' + key + ' guarda una vez y limpia solo el archivo intermedio', async () => {
    const file = temporary();
    let saves = 0;
    let releases = 0;
    const picture = {
      async savePictureAsync() { saves++; return { [key]: file.uri }; },
      release() { releases++; },
    };
    const photo = fromPictureRef(picture, (uri) => { assert.equal(uri, file.uri); return file; });
    assert.equal(photo.source, picture);
    const [a, b] = await Promise.all([photo.read(), photo.read()]);
    assert.equal(a, b);
    assert.equal(await photo.read(), a);
    assert.equal(saves, 1);
    assert.equal(releases, 0);
    assert.equal(file.exists, false);
    photo.release();
    photo.release();
    assert.equal(releases, 1);
  });
}

test('limpia tras errores de lectura o validación y permite volver a preparar', async () => {
  const files = [
    temporary({ arrayBuffer: async () => { throw new Error('lectura'); } }),
    temporary({ type: 'image/png' }), temporary(),
  ];
  let i = 0;
  const photo = fromPictureRef({
    async savePictureAsync() { return { uri: files[i].uri }; }, release() {},
  }, () => files[i++]);
  await assert.rejects(photo.read(), /lectura/);
  await assert.rejects(photo.read(), PhotoError);
  assert.deepEqual(new Uint8Array(await photo.read()), new Uint8Array(jpeg));
  assert.ok(files.every((file) => !file.exists));
  photo.release();
});

test('si el borrado falla, se vuelve a intentar al liberar la captura', async () => {
  const file = temporary({ delete() { throw new Error('borrado'); } });
  const photo = fromPictureRef({
    async savePictureAsync() { return { uri: file.uri }; }, release() {},
  }, () => file);
  await assert.rejects(photo.read(), /borrado/);
  file.delete = temporary().delete;
  photo.release();
  assert.equal(file.exists, false);
});

test('no abre ni borra direcciones remotas como archivos temporales', async () => {
  const uri = 'https://example.org/imagen.jpg';
  assert.throws(() => fromTemporaryFile(temporary({ uri, delete: assert.fail })), PhotoError);
  const photo = fromPictureRef({ async savePictureAsync() { return { url: uri }; }, release() {} }, assert.fail);
  await assert.rejects(photo.read(), PhotoError);
  photo.release();
});

test('Android permite reintentar un descarte fallido sin borrar dos veces', () => {
  const file = temporary({ delete() { throw new Error('borrado'); } });
  const photo = fromTemporaryFile(file);
  assert.throws(() => photo.release(), /borrado/);
  file.delete = temporary().delete;
  photo.release();
  photo.release();
  assert.equal(file.exists, false);
});

test('iOS aplaza la liberación durante una conversión que falla', async () => {
  const pending = Promise.withResolvers();
  let releases = 0;
  const photo = fromPictureRef({
    savePictureAsync: () => pending.promise,
    release() { releases++; },
  }, assert.fail);
  const reading = photo.read();
  photo.release();
  assert.equal(releases, 0);
  pending.reject(new Error('conversión'));
  await assert.rejects(reading, /conversión/);
  assert.equal(releases, 1);
  await assert.rejects(photo.read(), /descartó/);
});
