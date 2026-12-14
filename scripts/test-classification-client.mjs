import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { setImmediate } from 'node:timers/promises';

// Resolve the feature's extensionless TypeScript imports as Metro does.
const scanner = new URL('../src/features/scanner/', import.meta.url);
const hooks = registerHooks({
  resolve(specifier, context, next) {
    const local = context.parentURL?.startsWith(scanner.href) && specifier.startsWith('./');
    const resolved = next(local ? specifier + '.ts' : specifier, context);
    if (resolved.url.startsWith(scanner.href)) return { ...resolved, format: 'module-typescript' };
    return resolved;
  },
});
const { classificationEndpoint, classifyPhoto } = await import('../src/features/scanner/classification-client.ts');
const { managePhotoReads, readPhotoBytes } = await import('../src/features/scanner/scanner-photo.ts');
hooks.deregister();

const classification = {
  wasteName: null, category: null, probableMaterial: null, recyclability: 'desconocida',
  description: 'Prueba', instructions: [], warnings: [], uncertain: true,
};
const mock = { source: { provider: 'mock', simulated: true }, classification };
const jpeg = Uint8Array.of(255, 216, 255, 217).buffer;
const png = Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10).buffer;
const limit = 5 * 1024 * 1024;

function analyze(send, read = async () => jpeg, signal = new AbortController().signal) {
  return classifyPhoto({ read }, { endpoint: '/api/classify', signal, send });
}

test('web usa el mismo origen y móvil requiere un origen explícito sin credenciales', () => {
  assert.equal(classificationEndpoint('web', 'https://ignored.test', false), '/api/classify');
  assert.equal(classificationEndpoint('android', 'http://10.0.2.2:8081/', true), 'http://10.0.2.2:8081/api/classify');
  assert.equal(classificationEndpoint('ios', 'https://eco.test', false), 'https://eco.test/api/classify');
  for (const origin of [undefined, 'http://eco.test', 'https://user@eco.test', 'https://eco.test/?key=test', 'file:///test']) {
    assert.throws(() => classificationEndpoint('ios', origin, false), /dirección válida/);
  }
});

test('envía bytes JPEG y PNG sin envoltorio, sin redirecciones ni credenciales', async () => {
  for (const [body, mime] of [[jpeg, 'image/jpeg'], [png, 'image/png']]) {
    const result = await analyze(async (url, options) => {
      assert.equal(url, '/api/classify');
      assert.equal(options.method, 'POST');
      assert.equal(options.body, body);
      assert.deepEqual(options.headers, { 'Content-Type': mime });
      assert.equal(options.credentials, 'omit');
      assert.equal(options.redirect, 'error');
      return Response.json(mock);
    }, async () => body);
    assert.deepEqual(result, mock);
  }
});

test('acepta exactamente 5 MiB y rechaza el exceso antes de leer o enviar', async () => {
  const image = new Blob([jpeg, new Uint8Array(limit - jpeg.byteLength)]);
  const send = async () => Response.json(mock);
  assert.deepEqual(await analyze(send, () => readPhotoBytes(image)), mock);
  let reads = 0;
  const large = { size: limit + 1, arrayBuffer() { reads++; } };
  await assert.rejects(analyze(send, () => readPhotoBytes(large)), /5 MiB/);
  assert.equal(reads, 0);
  await assert.rejects(analyze(send, async () => new ArrayBuffer(limit + 1)), /5 MiB/);
  await assert.rejects(analyze(send, async () => new ArrayBuffer(0)), /JPEG o PNG/);
});

test('valida proveedor y clasificación, y descarta campos privados', async () => {
  const source = { provider: 'gemini', simulated: false };
  const result = await analyze(async () => Response.json({ source, classification: { ...classification, extra: true } }));
  assert.deepEqual(result, { source, classification });
  for (const body of [
    null, {}, { ...mock, source: { provider: 'mock', simulated: false } },
    { ...mock, source: { provider: 'gemini', simulated: true } },
    { ...mock, classification: { ...classification, uncertain: false } },
    { ...mock, classification: { ...classification, warnings: [5] } },
    { ...mock, classification: { ...classification, category: 'otra' } },
  ]) {
    await assert.rejects(analyze(async () => Response.json(body)), /respuesta inválida/);
  }
  await assert.rejects(analyze(async () => new Response('<html>')), /respuesta inválida/);
});

test('traduce fallos HTTP, de conexión y lectura sin mostrar los detalles internos', async () => {
  for (const [status, expected] of [[413, /5 MiB/], [422, /otra foto/], [429, /demasiadas/], [500, /disponible/], [504, /demasiado/]]) {
    const response = new Response('private', { status });
    await assert.rejects(analyze(async () => response), expected);
    assert.equal(response.bodyUsed, true);
  }
  const fail = async () => { throw new TypeError('private'); };
  await assert.rejects(analyze(fail), /conexión/);
  await assert.rejects(analyze(fail, fail), /preparar la imagen/);
});

test('cancelar y reintentar comparte la conversión y aplaza la liberación sin enviar la foto descartada', async () => {
  const controller = new AbortController();
  const pending = Promise.withResolvers();
  let calls = 0;
  let reads = 0;
  let releases = 0;
  const photo = managePhotoReads({
    source: 'file:///test.jpg',
    read() { reads++; return pending.promise; },
    release() { releases++; },
  });
  const send = async () => { calls++; };
  const result = analyze(send, photo.read, controller.signal);
  controller.abort();
  await assert.rejects(result, { name: 'AbortError' });
  const retry = new AbortController();
  const second = analyze(send, photo.read, retry.signal);
  retry.abort();
  photo.release();
  await assert.rejects(second, { name: 'AbortError' });
  assert.equal(reads, 1);
  assert.equal(releases, 0);
  pending.resolve(jpeg);
  await setImmediate();
  assert.equal(calls, 0);
  assert.equal(releases, 1);
  photo.release();
  assert.equal(releases, 1);
  await assert.rejects(photo.read(), /disponible/);
});

test('cancelar aborta el transporte e ignora una respuesta tardía', async () => {
  const controller = new AbortController();
  const pending = Promise.withResolvers();
  let signal;
  const result = analyze((_, options) => {
    signal = options.signal;
    return pending.promise;
  }, undefined, controller.signal);
  await setImmediate();
  controller.abort();
  const late = Response.json(mock);
  pending.resolve(late);
  await assert.rejects(result, { name: 'AbortError' });
  assert.equal(signal.aborted, true);
  assert.deepEqual(await late.body.getReader().read(), { done: true, value: undefined });
});

test('el plazo de 45 segundos cubre la lectura de la respuesta', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let signal;
  const result = analyze(async (_, options) => {
    signal = options.signal;
    return { status: 200, json: () => new Promise(() => {}) };
  });
  await setImmediate();
  t.mock.timers.tick(45_000);
  await assert.rejects(result, /tardó demasiado/);
  assert.equal(signal.aborted, true);
});
