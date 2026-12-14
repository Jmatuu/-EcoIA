import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.argv[2] ?? 'dist';
const privateCode = [
  'GEMINI_API_KEY', 'GEMINI_TIMEOUT_MS', 'GEMINI_MODEL', 'CLASSIFICATION_PROVIDER',
  'ecoia-private-bundle-canary', 'x-goog-api-key', 'generativelanguage.googleapis.com',
  'features/scanner/server/', 'api/classify+api.ts', 'node_modules/sharp/',
];

for (const platform of ['android', 'ios', 'web']) {
  const base = platform === 'web' ? join(root, 'client') : root;
  const dir = join(base, '_expo', 'static', 'js', platform);
  const files = await readdir(dir, { recursive: true, withFileTypes: true });
  const bundles = files.filter((file) => file.isFile() && /\.(js|hbc)$/.test(file.name));
  assert.ok(bundles.length, 'Falta el bundle para ' + platform);
  let hasResults = false;
  for (const file of bundles) {
    const path = join(file.parentPath, file.name);
    const bundle = await readFile(path);
    const map = await readFile(path + '.map', 'utf8');
    hasResults ||= map.includes('components/classification-results.tsx');
    for (const marker of privateCode) {
      assert.ok(!bundle.includes(marker) && !bundle.includes(Buffer.from(marker, 'utf16le')) && !map.includes(marker),
        'Referencia privada en ' + file.name + ' o su mapa de fuentes');
    }
    const keyPattern = /AIza[\w-]{35}|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/;
    assert.ok(!keyPattern.test(bundle.toString('latin1')) && !keyPattern.test(map),
      'Posible credencial en ' + file.name + ' o su mapa de fuentes');
  }
  assert.ok(hasResults, 'Falta la pantalla de resultados en ' + platform);
  console.log(platform + ' · ' + bundles.length + ' bundles y sus mapas verificados');
}
