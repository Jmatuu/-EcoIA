import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { beforeEach, test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

const require = createRequire(import.meta.url);
const { POST } = require(resolve(process.argv[2] ?? 'dist', 'server/_expo/functions/api/classify+api.js'));
const png = await readFile(new URL('../assets/images/favicon.png', import.meta.url));
const result = {
  wasteName: 'Botella de prueba', category: 'vidrio', probableMaterial: 'Vidrio',
  recyclability: 'condicional', description: 'Ejemplo de prueba.',
  instructions: ['Consulta el sistema de recogida local.'], warnings: [], uncertain: false,
};

beforeEach((t) => {
  process.env.CLASSIFICATION_PROVIDER = 'gemini';
  process.env.GEMINI_API_KEY = 'ecoia-test-only';
  delete process.env.GEMINI_TIMEOUT_MS;
  delete process.env.GEMINI_MODEL;
  t.mock.method(globalThis, 'fetch', () => { throw new Error('Transporte de prueba sin configurar'); });
});

function classify() {
  return POST(new Request('http://localhost/api/classify', {
    method: 'POST', headers: { 'Content-Type': 'image/png' }, body: png,
  }));
}

function candidate(parts, finishReason = 'STOP') {
  return { candidates: [{ content: { parts }, finishReason }] };
}

async function expectError(status, code) {
  const response = await classify();
  assert.equal(response.status, status);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const body = await response.json();
  assert.equal(body.error.code, code);
  assert.equal(typeof body.error.message, 'string');
  assert.deepEqual(Object.keys(body), ['error']);
  assert.doesNotMatch(JSON.stringify(body), /private-fixture|ecoia-test-only/);
}

test('envía el JPEG normalizado y entrega solo los campos públicos de una clasificación válida', async () => {
  const parts = [{ thought: true, text: 'private-fixture' }, { text: JSON.stringify({ ...result, private: 'private-fixture' }) }];
  fetch.mock.mockImplementation(() => Response.json(candidate(parts)));
  const response = await classify();
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { source: { provider: 'gemini', simulated: false }, classification: result });
  assert.equal(fetch.mock.callCount(), 1);
  const [url, init] = fetch.mock.calls[0].arguments;
  assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent');
  assert.equal(init.headers['x-goog-api-key'], 'ecoia-test-only');
  assert.equal(init.redirect, 'error');
  const request = JSON.parse(init.body);
  const image = request.contents[0].parts.find((part) => part.inlineData).inlineData;
  assert.equal(image.mimeType, 'image/jpeg');
  assert.equal(Buffer.from(image.data, 'base64').readUInt16BE(), 0xffd8);
  assert.equal(request.generationConfig.responseMimeType, 'application/json');
  assert.deepEqual(request.generationConfig.responseJsonSchema.required.sort(), Object.keys(result).sort());
});

test('admite un resultado incierto y respeta el modelo configurado', async () => {
  process.env.GEMINI_MODEL = 'gemini-test-flash';
  const uncertain = { ...result, category: null, wasteName: null, probableMaterial: null, uncertain: true };
  fetch.mock.mockImplementation(() => Response.json(candidate([{ text: JSON.stringify(uncertain) }])));
  const response = await classify();
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).classification, uncertain);
  assert.match(fetch.mock.calls[0].arguments[0], /\/gemini-test-flash:generateContent$/);
});

for (const [upstream, status, code] of [
  [401, 502, 'PROVIDER_AUTH'], [403, 502, 'PROVIDER_AUTH'],
  [429, 429, 'PROVIDER_QUOTA'], [500, 502, 'PROVIDER_UNAVAILABLE'],
]) {
  test(`HTTP ${upstream} de Gemini produce ${code} sin simulación`, async () => {
    fetch.mock.mockImplementation(() => new Response('private-fixture', { status: upstream }));
    await expectError(status, code);
    assert.equal(fetch.mock.callCount(), 1);
  });
}

test('distingue una clave rechazada con el formato HTTP 400 de Google', async () => {
  fetch.mock.mockImplementation(() => Response.json({ error: { details: [{ reason: 'API_KEY_INVALID' }] } }, { status: 400 }));
  await expectError(502, 'PROVIDER_AUTH');
});

test('detecta bloqueos antes de leer texto del modelo', async () => {
  for (const value of [{ promptFeedback: { blockReason: 'SAFETY' } }, candidate([], 'PROHIBITED_CONTENT')]) {
    fetch.mock.mockImplementation(() => Response.json(value));
    await expectError(422, 'PROVIDER_BLOCKED');
  }
});

test('rechaza respuestas incompletas, JSON inválido y datos fuera del contrato', async () => {
  for (const value of [{}, candidate([]), candidate([{ text: '{}' }], 'MAX_TOKENS'),
    candidate([{ text: 'private-fixture' }]), candidate([{ text: JSON.stringify({ ...result, category: 'otra' }) }])]) {
    fetch.mock.mockImplementation(() => Response.json(value));
    await expectError(502, 'INVALID_PROVIDER_RESPONSE');
  }
  fetch.mock.mockImplementation(() => new Response('private-fixture'));
  await expectError(502, 'INVALID_PROVIDER_RESPONSE');
});

test('un fallo de red se devuelve como error del proveedor', async () => {
  fetch.mock.mockImplementation(() => { throw new TypeError('private-fixture'); });
  await expectError(502, 'PROVIDER_UNAVAILABLE');
});

test('cancela la solicitud al vencer el plazo configurado', async () => {
  process.env.GEMINI_TIMEOUT_MS = '20';
  fetch.mock.mockImplementation(async (_url, { signal }) => {
    await delay(1000, undefined, { signal });
    return Response.json({});
  });
  await expectError(504, 'PROVIDER_TIMEOUT');
  assert.equal(fetch.mock.calls[0].arguments[1].signal.aborted, true);
});

test('una configuración inválida falla antes de contactar al proveedor', async () => {
  for (const [name, value] of [['GEMINI_MODEL', '../otro'], ['GEMINI_TIMEOUT_MS', '0'], ['CLASSIFICATION_PROVIDER', 'otro']]) {
    const original = process.env[name];
    process.env[name] = value;
    await expectError(500, 'PROVIDER_CONFIGURATION');
    if (original === undefined) delete process.env[name];
    else process.env[name] = original;
  }
  delete process.env.GEMINI_API_KEY;
  await expectError(500, 'PROVIDER_CONFIGURATION');
  assert.equal(fetch.mock.callCount(), 0);
});
