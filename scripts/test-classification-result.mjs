import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

// Render the actual TSX with React Native Web. Replace only the native image and symbol views.
const src = new URL('../src/', import.meta.url);
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'react-native') return next('react-native-web', context);
    if (specifier === 'expo-image' || specifier === 'expo-symbols') {
      return { url: new URL(specifier, import.meta.url).href, shortCircuit: true };
    }
    const alias = specifier.startsWith('@/');
    if (alias || (specifier.startsWith('.') && context.parentURL?.startsWith(src.href))) {
      const path = alias ? new URL(specifier.slice(2), src) : new URL(specifier, context.parentURL);
      for (const extension of ['.ts', '.tsx']) {
        const candidate = new URL(path.href + extension);
        if (existsSync(candidate)) return next(candidate.href, context);
      }
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.endsWith('/expo-image')) {
      return { format: 'module', shortCircuit: true, source: `
        import { createElement } from 'react';
        export const Image = props => createElement('img', { src: props.source, alt: props.accessibilityLabel });
      ` };
    }
    if (url.endsWith('/expo-symbols')) {
      return { format: 'module', shortCircuit: true, source: 'export const SymbolView = () => null;' };
    }
    if (!url.startsWith(src.href)) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), 'utf8'), {
      fileName: url,
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { format: 'module', source: outputText, shortCircuit: true };
  },
});
const { ClassificationResult } = await import('../src/features/scanner/components/classification-result.tsx');
hooks.deregister();

const gemini = { provider: 'gemini', simulated: false };
const mock = { provider: 'mock', simulated: true };
const sample = {
  wasteName: 'Frasco', category: 'vidrio', probableMaterial: 'Vidrio transparente',
  recyclability: 'reciclable', description: 'Envase con tapa.', uncertain: false,
  instructions: ['Retira la tapa.', 'Enjuaga el frasco.'], warnings: ['Evita los bordes rotos.'],
};

function render(fields = {}, source = gemini) {
  return renderToStaticMarkup(createElement(ClassificationResult, {
    photo: { source: 'blob:preview' },
    result: { source, classification: { ...sample, ...fields } },
    onScanAgain() {}, onHome() {},
  }));
}

test('la demostración descarta incluso una clasificación simulada con datos completos', () => {
  const html = render({}, mock);
  assert.match(html, /Modo de demostración/);
  assert.match(html, /no identificó el residuo/);
  assert.match(html, /Residuo sin identificar/);
  assert.match(html, /Desconocida/);
  assert.doesNotMatch(html, /Gemini|Frasco|Vidrio|Instrucciones|Advertencias|Reciclable|\d+% de confianza/);
});

test('presenta la foto, la procedencia, los datos, los pasos en orden y las dos acciones', () => {
  const html = render();
  for (const text of ['Análisis de Gemini', 'Frasco', 'Vidrio transparente', 'Envase con tapa.', 'Evita los bordes rotos.']) {
    assert.ok(html.includes(text));
  }
  assert.match(html, /src="blob:preview" alt="Fotografía del residuo"/);
  assert.match(html, />1<.*Retira la tapa.*>2<.*Enjuaga el frasco/s);
  assert.match(html, /aria-label="Escanear otro residuo"/);
  assert.match(html, /aria-label="Volver al inicio"/);
  assert.doesNotMatch(html, /demostración|incierta/);
});

test('identificación incierta con campos nulos y listas vacías', () => {
  const html = render({
    wasteName: null, category: null, probableMaterial: null, uncertain: true,
    recyclability: 'desconocida', instructions: [], warnings: [],
  });
  for (const text of ['Identificación incierta', 'Residuo sin identificar', 'No determinada', 'No determinado', 'Desconocida']) {
    assert.ok(html.includes(text));
  }
  assert.doesNotMatch(html, /Instrucciones|Advertencias|>null<|>undefined</);
});

test('traduce las nueve categorías y los cuatro estados de reciclabilidad', () => {
  const categories = {
    plastico: 'Plástico', papel: 'Papel', carton: 'Cartón', vidrio: 'Vidrio', metal: 'Metal',
    organico: 'Orgánico', electronico: 'Electrónico', peligroso: 'Peligroso', otros: 'Otros',
  };
  for (const [category, label] of Object.entries(categories)) {
    assert.ok(render({ category }).includes('>' + label + '<'));
  }
  for (const [recyclability, label] of Object.entries({
    reciclable: 'Reciclable', condicional: 'Condicional', no_reciclable: 'No reciclable', desconocida: 'Desconocida',
  })) {
    const html = render({ recyclability });
    assert.ok(html.includes('>' + label + '<'));
    assert.match(html, /acepta tu municipio/);
  }
});

test('mantiene las listas extensas y muestra la incertidumbre aunque haya datos', () => {
  const instructions = Array.from({ length: 20 }, (_, i) => 'Paso ' + (i + 1) + ' ' + 'x'.repeat(1950));
  const warnings = instructions.map(text => 'Aviso ' + text);
  const html = render({ instructions, warnings, uncertain: true });
  assert.match(html, /Identificación incierta/);
  assert.match(html, />20</);
  for (const text of [...instructions, ...warnings]) assert.ok(html.includes(text));
});
