import { readFileSync } from 'node:fs';
import { readCase } from '../src/lib/workbench.mjs';
import { plain } from '../src/lib/ci-summary.mjs';

function location({ path, line, endLine }) {
  if (!path || !line) return path;
  return `${path}:${line}${endLine > line ? `-${endLine}` : ''}`;
}

export function renderCase(file, flags) {
  const format = flags.length ? flags[1] : 'md';
  if (!file || (flags.length && (flags.length !== 2 || flags[0] !== '--format')) || !['md', 'table'].includes(format)) {
    throw new Error('Uso: render <case.json|-> [--format md|table]');
  }
  const input = readFileSync(file === '-' ? 0 : file, 'utf8');
  let data;
  try {
    data = JSON.parse(input);
  } catch {
    throw new Error('JSON inválido. Use um arquivo de caso exportado pelo ForgeLabs.');
  }
  if (data?.schema !== 'forgelab-case-v1') throw new Error('Formato não suportado. Esperado: forgelab-case-v1.');
  const { findings, notes, plan } = readCase(data);
  if (format === 'table') {
    console.table(findings.map((row) => ({
      Check: row.title || row.kind, Location: location(row), Detail: row.detail, Next: row.next,
    })));
    for (const text of [...notes, plan].filter(Boolean)) console.log(text.replace(/[\x00-\x1f\x7f]/g, ' '));
    return;
  }

  const escape = (text) => plain(text, text.length).replace(/@/g, '&#64;');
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
