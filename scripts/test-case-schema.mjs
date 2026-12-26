import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import Ajv from '../.qa/node_modules/ajv/dist/ajv.js';
import { diagnoseDemo } from '../bin/demo.mjs';
import { checkEvidence, packageCase, readCase } from '../src/lib/workbench.mjs';

const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const ajv = new Ajv({ strict: true });
const validate = ajv.compile(json('schemas/case-v1.schema.json'));

function check(bundle, label = 'export') {
  assert.ok(validate(bundle), `${label}: ${ajv.errorsText(validate.errors)}`);
}

test('published cases and their Workbench re-exports conform to v1', () => {
  const examples = readdirSync('docs/examples').filter(name => name.endsWith('-case.json'));
  for (const path of ['public/forge-lab/checkout-case.json', ...examples.map(name => `docs/examples/${name}`)]) {
    const bundle = json(path);
    check(bundle, path);
    const { findings, notes, plan } = readCase(bundle);
    check(packageCase(findings, notes, plan), path);
  }
});

test('offline CI export retains annotations with and without locations', async () => {
  const { findings, notes } = checkEvidence(await diagnoseDemo());
  const bundle = packageCase(findings, notes);
  check(bundle);
  assert.equal(bundle.findings[0].line, 12);
  const { path, line, endLine, source } = bundle.findings[1];
  assert.deepEqual([path, line, endLine, source], ['', null, null, '']);
});

test('the diff CLI emits a valid case', () => {
  const output = execFileSync(process.execPath, ['bin/devstart.mjs', 'diff', 'public/forge-lab/pedidos/change.diff']);
  check(JSON.parse(output));
});

test('reporters can add notes and metadata without changing required fields', () => {
  const bundle = json('docs/examples/typecheck-case.json');
  const [finding] = bundle.findings;
  check({ ...bundle, notes: ['Custom verification'], reporter: 'example', findings: [{ ...finding, jobId: 42 }] });
});

test('malformed cases and annotations are rejected', () => {
  const bundle = json('docs/examples/typecheck-case.json');
  const [finding] = bundle.findings;
  for (const key of ['schema', 'findings', 'notes']) {
    const copy = { ...bundle };
    delete copy[key];
    assert.equal(validate(copy), false, key);
  }
  for (const invalid of [
    { schema: 'forgelab-case-v2' }, { findings: {} }, { findings: [{ kind: 'ci' }] },
    { notes: [42] }, { plan: false },
  ]) {
    assert.equal(validate({ ...bundle, ...invalid }), false, JSON.stringify(invalid));
  }
  for (const invalid of [
    { kind: 'unknown' }, { title: 42 }, { path: null }, { line: 0 }, { line: 1.5 },
    { endLine: 2 ** 53 }, { source: 'https://github.com/example/repo/blob/main/file.js' },
  ]) {
    assert.equal(validate({ ...bundle, findings: [{ ...finding, ...invalid }] }), false, JSON.stringify(invalid));
  }
});
