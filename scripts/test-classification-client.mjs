import assert from 'node:assert/strict';
<<<<<<< HEAD
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Resolve the same extensionless local TypeScript imports as Metro.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('./') && context.parentURL?.endsWith('/classification-client.ts')) {
      return next(specifier + '.ts', context);
    }
    return next(specifier, context);
  },
});
const { classificationEndpoint, createAnalysis } = await import('../src/features/scanner/classification-client.ts');
const { fromBlob } = await import('../src/features/scanner/prepare-photo.ts');
hooks.deregister();

const port = Number(process.argv[2] ?? 8081);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535);
const endpoint = 'http://127.0.0.1:' + port + '/api/classify';
const png = await readFile(new URL('../assets/images/favicon.png', import.meta.url));
const jpeg = await readFile(new URL('../assets/images/botanical-leaves.jpg', import.meta.url));
const valid = {
  source: { provider: 'gemini', simulated: false },
  classification: {
    wasteName: 'Lata', category: 'metal', probableMaterial: 'Aluminio', recyclability: 'condicional',
    description: 'Ejemplo de prueba.', warnings: ['Bordes afilados.'], instructions: [], uncertain: false,
  },
};

function setup(t, send, bytes = png, type = 'image/png', timeout) {
  const photo = fromBlob(new Blob([bytes], { type }));
  const states = [];
  const client = createAnalysis(endpoint, send, (state) => states.push(state), timeout);
  t.after(() => { client.cancel(); photo.release(); });
  return { photo, states, start: () => client.start(photo), cancel: client.cancel };
}

test('web, emuladores, dispositivo privado y configuración de producción', () => {
  const dev = { development: true, hostUri: '192.168.1.10:8088', platform: 'android', device: false };
  assert.equal(classificationEndpoint({ ...dev, platform: 'web' }), '/api/classify');
  assert.equal(classificationEndpoint(dev), 'http://10.0.2.2:8088/api/classify');
  assert.equal(classificationEndpoint({ ...dev, hostUri: '127.0.0.1:8085' }), 'http://127.0.0.1:8085/api/classify');
  assert.equal(classificationEndpoint({ ...dev, platform: 'ios' }), 'http://127.0.0.1:8088/api/classify');
  assert.equal(classificationEndpoint({ ...dev, device: true }), 'http://192.168.1.10:8088/api/classify');
  assert.equal(classificationEndpoint({ ...dev, origin: 'http://localhost:8081' }), 'http://localhost:8081/api/classify');
  assert.equal(classificationEndpoint({ ...dev, origin: 'http://example.org' }), null);
  const prod = { ...dev, development: false };
  assert.equal(classificationEndpoint({ ...prod, origin: 'https://example.org/' }), 'https://example.org/api/classify');
  for (const origin of [undefined, 'http://localhost', 'https://user:pw@example.org', 'https://example.org/api', 'file:///']) {
    assert.equal(classificationEndpoint({ ...prod, origin }), null);
  }
});

for (const [mime, bytes] of [['image/png', png], ['image/jpeg', jpeg]]) {
  test('cliente → servidor mock, envío binario único para ' + mime, async (t) => {
    let calls = 0;
    const { start, states } = setup(t, (url, options) => {
      calls++;
      assert.equal(url, endpoint);
      assert.equal(options.method, 'POST');
      assert.equal(options.headers['Content-Type'], mime);
      assert.deepEqual(options.body, new Uint8Array(bytes));
      return fetch(url, options);
    }, bytes, mime);
    await Promise.all([start(), start()]);
    assert.equal(calls, 1);
    assert.deepEqual(states.map((s) => s.status), ['loading', 'success']);
    assert.deepEqual(states[1].result.source, { provider: 'mock', simulated: true });
    assert.equal(states[1].result.classification.wasteName, null);
  });
}

test('rechazo local antes del envío y rechazo HTTP de píxeles dañados', async (t) => {
  const local = setup(t, assert.fail, jpeg);
  await local.start();
  assert.match(local.states.at(-1).message, /formato/);
  const remote = setup(t, fetch, png.subarray(0, 12));
  await remote.start();
  assert.match(remote.states.at(-1).message, /16 megapíxeles/);
});

test('cancela durante la preparación sin enviar y permite reintentar', async (t) => {
  let calls = 0;
  const { start, cancel, states } = setup(t, () => { calls++; return Response.json(valid); });
  const pending = start();
  cancel();
  await pending;
  assert.equal(calls, 0);
  await start();
  assert.equal(calls, 1);
  assert.deepEqual(states.at(-1).result, valid);
});

test('aborta la petición y una respuesta tardía no reemplaza el reintento', async (t) => {
  const pending = Promise.withResolvers();
  const sent = Promise.withResolvers();
  let calls = 0;
  const { start, cancel, states } = setup(t, (_, { signal }) => {
    if (++calls > 1) return Response.json(valid);
    sent.resolve(signal);
    return pending.promise;
  });
  const first = start();
  const signal = await sent.promise;
  await start();
  assert.equal(calls, 1);
  cancel();
  assert.equal(signal.aborted, true);
  await start();
  pending.resolve(Response.json({}));
  await first;
  assert.deepEqual(states.map((s) => s.status), ['loading', 'loading', 'success']);
});

test('tiempo agotado durante la respuesta, cancelación y reintento', async (t) => {
  let calls = 0;
  const { start, states } = setup(t, (_, { signal }) => {
    if (++calls > 1) return Response.json(valid);
    return { status: 200, json: () => new Promise((_, reject) => signal.addEventListener('abort', reject)) };
  }, png, 'image/png', 40);
  await start();
  assert.match(states.at(-1).message, /tardó/);
  await start();
  assert.equal(states.at(-1).status, 'success');
});

test('red, cuota, JSON inválido y reintento sin mostrar información privada', async (t) => {
  const responses = [
    () => { throw new Error('private-fixture'); },
    () => Response.json({ error: { code: 'PROVIDER_QUOTA', message: 'private-fixture' } }, { status: 429 }),
    () => new Response('private-fixture'),
    () => Response.json({ ...valid, private: 'private-fixture' }),
  ];
  const { start, states } = setup(t, () => responses.shift()());
  for (const pattern of [/conectar/, /límite/, /inválido/]) {
    await start();
    assert.match(states.at(-1).message, pattern);
  }
  await start();
  assert.deepEqual(states.at(-1).result, valid);
  assert.doesNotMatch(JSON.stringify(states), /private-fixture/);
});

test('rechaza proveedores incoherentes y clasificaciones fuera del contrato', async (t) => {
  for (const body of [
    null, {}, { ...valid, source: { provider: 'mock', simulated: false } },
    { ...valid, source: { provider: 'gemini', simulated: true } },
    ...[{ wasteName: null }, { warnings: [42] }, { category: 'inventada' }, { uncertain: 1 }].map(
      (fields) => ({ ...valid, classification: { ...valid.classification, ...fields } }),
    ),
  ]) {
    const { start, states } = setup(t, () => Response.json(body));
    await start();
    assert.equal(states.at(-1).status, 'error');
  }
=======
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
>>>>>>> 2bf92780a947c818b9659e54a58ae6ca8063d6c0
});
