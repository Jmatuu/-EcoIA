import assert from 'node:assert/strict';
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
});
