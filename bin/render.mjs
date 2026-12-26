import { closeSync, openSync, readSync } from 'node:fs';
import { MAX_CASE_BYTES, readCase } from '../src/lib/workbench.mjs';
import { plain } from '../src/lib/ci-summary.mjs';

const visibleText = (text) => text.replace(/[\p{Cc}\p{Bidi_Control}]/gu, ' ');

function loadCaseJson(file) {
  const input = Buffer.alloc(MAX_CASE_BYTES + 1);
  const fd = file === '-' ? 0 : openSync(file, 'r');
  let size = 0;
  try {
    while (size < input.length) {
      const read = readSync(fd, input, size, input.length - size, null);
      if (read === 0) break;
      size += read;
    }
  } finally {
    if (file !== '-') closeSync(fd);
  }
  if (size > MAX_CASE_BYTES) throw new Error('O caso deve ter até 5 MB.');
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(input.subarray(0, size)));
  } catch {
    throw new Error('JSON inválido. Use um arquivo de caso exportado pelo ForgeLabs em UTF-8.');
  }
}

function location({ path, line, endLine }) {
  if (!path || !line) return path;
  return `${path}:${line}${endLine > line ? `-${endLine}` : ''}`;
}

export function renderCase(file, flags) {
  const format = flags.length ? flags[1] : 'md';
  if (!file || (flags.length && (flags.length !== 2 || flags[0] !== '--format')) || !['md', 'table'].includes(format)) {
    throw new Error('Uso: render <case.json|-> [--format md|table]');
  }
  const data = loadCaseJson(file);
  if (data?.schema !== 'forgelab-case-v1') throw new Error('Formato não suportado. Esperado: forgelab-case-v1.');
  const { findings, notes, plan } = readCase(data);
  if (format === 'table') {
    console.table(findings.map((row) => ({
      Check: visibleText(row.title || row.kind), Location: visibleText(location(row)),
      Detail: visibleText(row.detail), Next: visibleText(row.next),
    })));
    for (const text of [...notes, plan].filter(Boolean)) console.log(visibleText(text));
    return;
  }

  const escape = (text) => plain(visibleText(text), text.length).replace(/@/g, '&#64;');
  const lines = ['## ForgeLabs', ''];
  for (const row of findings) {
    const where = location(row);
    lines.push(`- **${escape(row.title || row.kind)}**${where ? ` · ${escape(where)}` : ''}: ${escape(row.detail)}`);
    if (row.source) lines.push(`  [Source](<${new URL(row.source).href}>)`);
    if (row.next) lines.push(`  Next: ${escape(row.next)}`);
  }
  if (notes.length) lines.push('', '### Notes', '', ...notes.map((note) => `- ${escape(note)}`));
  if (plan) lines.push('', '### Plan', '', escape(plan));
  console.log(lines.join('\n'));
}
