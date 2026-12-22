import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import ts from 'typescript';
import { leadFields } from '../src/lib/lead-schema.ts';

const require = createRequire(import.meta.url);

// Load the actual helpers from client modules without booting React or Next.
// Stub only UI and workspace imports that these helpers never call.
function loadClientModule(path, unusedImports = []) {
  const file = new URL(path, import.meta.url);
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
    fileName: file.pathname,
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  new Function('exports', 'require', outputText)(exports, name => unusedImports.includes(name) ? {} : require(name));
  return exports;
}

const { quoteLeadCsvCell } = loadClientModule('../src/components/admin/Leads.tsx', ['@/types/admin', './Store', './UI', '../Skeleton']);
const { imageFileName, readImage } = loadClientModule('../src/components/admin/storage.ts', ['@/lib/admin-schema', '@/data/adminSeed', '@/data/lanyard']);
const { truncateHistoryMessage } = loadClientModule('../src/components/ai-chat/useAIChat.ts');

test('lead names reject zero-width padding and preserve international joiners', () => {
  const fields = { workEmail: 'visitor@example.test' };
  for (const fullName of ['\u200B\u200C\u200D\uFEFF', 'A\u200B\u200D', '\u200B \u200C']) {
    assert.equal(leadFields.safeParse({ ...fields, fullName }).success, false);
  }
  for (const fullName of ['क्\u200Dष', 'علی\u200Cرضا', 'Jean\u00A0Luc', '\uFEFFName\u200D']) {
    assert.equal(leadFields.parse({ ...fields, fullName }).fullName, fullName);
  }
});

test('lead CSV quotes literals and neutralizes hidden and fullwidth formula prefixes', () => {
  for (const input of ['=1', ' +2', '\u200B@x', '\u200D%1', '\uFEFF－1', '＝1', '＋1', '＠x', '％1', '\tName']) {
    assert.equal(quoteLeadCsvCell(input), '"' + "'" + input + '"');
  }
  assert.equal(quoteLeadCsvCell('Ada, "AJ"'), '"Ada, ""AJ"""');
});

test('image uploads reject empty data and signatures inconsistent with the MIME type', async () => {
  await assert.rejects(readImage(new File([], 'empty.png', { type: 'image/png' })), /nonempty/);
  await assert.rejects(readImage(new File(['GIF89a'], 'spoof.png', { type: 'image/png' })), /contents do not match/);
  await assert.rejects(readImage(new File(['not a video'], 'spoof.avif', { type: 'image/avif' })), /contents do not match/);
  assert.equal(imageFileName('C:\\fakepath\\写真\u202E.png'), '写真.png');
  assert.equal(Array.from(imageFileName('🖼'.repeat(150))).length, 120);
});

test('oversized uploaded media filenames are stripped of unsafe characters and capped by code point', () => {
  const name = imageFileName('../photos/<unsafe>\u0000\u202E' + '📷'.repeat(150) + '.png');
  assert.equal(Array.from(name).length, 120);
  assert.match(name, /^unsafe📷+$/u);
  assert.equal(imageFileName('../<>\u0000'), 'Uploaded image');
});

test('history truncation keeps emoji whole within the server length limit', () => {
  assert.equal(truncateHistoryMessage('ab😀cd', 3), 'ab');
  assert.equal(truncateHistoryMessage('ab😀cd', 4), 'ab😀');
  assert.equal(truncateHistoryMessage('😀😃', 3), '😀');
  assert.equal(truncateHistoryMessage('עברית', 5), 'עברית');
});
