import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { setImmediate } from 'node:timers/promises';

import { classificationEndpoint, createAnalysis, fromBlob, fromTemporaryFile } from './scanner-test-support.mjs';

const endpoint = '/api/classify';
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

test('web usa el mismo origen y exige HTTPS en producción', () => {
  const web = { platform: 'web', development: false, origin: 'https://ignored.test' };
  assert.equal(classificationEndpoint({ ...web, webOrigin: 'https://eco.test' }), endpoint);
  assert.equal(classificationEndpoint(web), null);
  assert.equal(classificationEndpoint({ ...web, webOrigin: 'http://localhost:8081' }), null);
  assert.equal(classificationEndpoint({ ...web, development: true, webOrigin: 'http://localhost:8081' }), endpoint);
});

for (const platform of ['android', 'ios']) {
  test(platform + ' requiere un origen explícito y restringe HTTP al desarrollo local', () => {
    const dev = { development: true, platform };
    const prod = { ...dev, development: false };
    for (const origin of ['http://10.0.2.2:8088', 'http://127.0.0.1:8085', 'http://192.168.1.10:8088',
      'http://localhost:8081', 'http://172.16.1.5', 'http://[::1]:8081']) {
      assert.equal(classificationEndpoint({ ...dev, origin }), origin + endpoint);
      assert.equal(classificationEndpoint({ ...prod, origin }), null);
    }
    assert.equal(classificationEndpoint({ ...prod, origin: 'https://example.org/' }), 'https://example.org' + endpoint);
    for (const origin of [undefined, '', 'http://example.org', 'http://172.32.0.1', 'https://user:pw@example.org',
      'https://eco.test/?key=test', 'https://eco.test/#test', 'https://example.org/api', 'https://eco.test/a/..',
      'https://eco.test/?', 'file:///']) {
      assert.equal(classificationEndpoint({ ...dev, origin }), null);
      assert.equal(classificationEndpoint({ ...prod, origin }), null);
    }
  });
}

test('sin servidor configurado no lee ni envía fotos', async () => {
  const states = [];
  const client = createAnalysis(null, assert.fail, (state) => states.push(state));
  await client.start({ read: assert.fail });
  assert.equal(states.length, 1);
  assert.match(states[0].message, /dirección válida/);
});

test('envía el mismo ArrayBuffer JPEG o PNG sin envoltorio, credenciales ni redirecciones', async (t) => {
  for (const [mime, bytes] of [['image/jpeg', jpeg], ['image/png', png]]) {
    const { states, start, photo } = setup(t, async (url, options) => {
      assert.equal(url, endpoint);
      assert.equal(options.method, 'POST');
      assert.deepEqual(options.headers, { 'Content-Type': mime });
      assert.equal(options.credentials, 'omit');
      assert.equal(options.redirect, 'error');
      assert.equal(options.body, body);
      return Response.json(valid);
    }, bytes, mime);
    const body = await photo.read();
    await start();
    assert.deepEqual(states.at(-1).result, valid);
  }
});

test('comprueba el formato y el límite antes del envío', async (t) => {
  let calls = 0;
  const send = async (_, options) => {
    calls++;
    assert.equal(options.body.byteLength, 5 * 1024 * 1024);
    assert.equal(options.headers['Content-Type'], 'image/jpeg');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'error');
    return Response.json(valid);
  };
  const bytes = new Uint8Array(5 * 1024 * 1024);
  bytes.set(jpeg);
  for (const [input, expected] of [[jpeg, /formato/], [new Uint8Array(0), /vacía/],
    [new Uint8Array(bytes.length + 1), /5 MiB/]]) {
    const local = setup(t, send, input);
    await local.start();
    assert.match(local.states.at(-1).message, expected);
  }
  assert.equal(calls, 0);
  const exact = setup(t, send, bytes, 'image/jpeg');
  await exact.start();
  assert.deepEqual(exact.states.at(-1).result, valid);
  assert.equal(calls, 1);
});

test('rechaza bytes inválidos incluso si la lectura entrega un búfer sin validar', async () => {
  const states = [];
  let calls = 0;
  const client = createAnalysis(endpoint, () => { calls++; }, (state) => states.push(state));
  for (const [body, expected] of [
    [new ArrayBuffer(0), /vacía/],
    [new ArrayBuffer(5 * 1024 * 1024 + 1), /5 MiB/],
    [Uint8Array.of(255, 216).buffer, /JPEG o PNG/],
  ]) {
    await client.start({ read: async () => body });
    assert.match(states.at(-1).message, expected);
  }
  assert.equal(calls, 0);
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
  await first;
  const late = Response.json({});
  pending.resolve(late);
  await setImmediate();
  assert.deepEqual(await late.body.getReader().read(), { done: true, value: undefined });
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
    () => Response.json({ ...valid, private: 'private-fixture', classification: { ...valid.classification, extra: true } }),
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
});

test('traduce errores HTTP sin JSON, descarta contenido privado y distingue la lectura local', async (t) => {
  for (const [status, expected] of [[413, /5 MiB/], [422, /otra foto/], [429, /límite/],
    [500, /disponible/], [408, /demasiado/], [504, /demasiado/]]) {
    const response = new Response('private-fixture', { status });
    const { start, states } = setup(t, async () => response);
    await start();
    assert.match(states.at(-1).message, expected);
    assert.equal(response.bodyUsed, true);
    assert.doesNotMatch(JSON.stringify(states), /private-fixture/);
  }
  const states = [];
  const client = createAnalysis(endpoint, assert.fail, (state) => states.push(state));
  await client.start({ read: async () => { throw new Error('private-fixture'); } });
  assert.match(states.at(-1).message, /preparar la foto/);
});

test('cancelar y reintentar comparte la lectura y aplaza la liberación sin enviar la foto descartada', async () => {
  const pending = Promise.withResolvers();
  let calls = 0;
  let reads = 0;
  let releases = 0;
  const photo = fromTemporaryFile({
    uri: 'file:///test.jpg', type: 'image/jpeg', size: jpeg.length, exists: true,
    arrayBuffer() { reads++; return pending.promise; },
    delete() { releases++; },
  });
  const client = createAnalysis(endpoint, () => { calls++; }, () => {});
  const first = client.start(photo);
  client.cancel();
  await first;
  const second = client.start(photo);
  client.cancel();
  photo.release();
  await second;
  assert.equal(reads, 1);
  assert.equal(releases, 0);
  pending.resolve(new Uint8Array(jpeg).buffer);
  await setImmediate();
  assert.equal(calls, 0);
  assert.equal(releases, 1);
  photo.release();
  assert.equal(releases, 1);
  await assert.rejects(photo.read(), /descartó/);
});

test('el plazo de 45 segundos cubre el JSON aunque el transporte ignore la cancelación', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let signal;
  const { start, states } = setup(t, async (_, options) => {
    signal = options.signal;
    return { status: 200, json: () => new Promise(() => {}) };
  });
  const result = start();
  await setImmediate();
  t.mock.timers.tick(45_000);
  await result;
  assert.match(states.at(-1).message, /tardó demasiado/);
  assert.equal(signal.aborted, true);
});
