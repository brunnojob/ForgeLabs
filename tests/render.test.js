import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const file = 'docs/examples/typecheck-case.json';
const sample = readFileSync(file, 'utf8');
const render = (input, ...args) =>
  spawnSync(process.execPath, ['bin/devstart.mjs', 'render', ...args], { input, encoding: 'utf8' });

describe('render a case offline', () => {
  it('renders the same Markdown from a pipe or file, including the verification plan', () => {
    const result = render(sample, '-', '--format', 'md');
    expect(result.status).toBe(0);
    expect(result.stdout).toBe(render('', file).stdout);
    expect(result.stdout).toContain('src/main');
    expect(result.stdout).toContain(':72');
    expect(result.stdout).toContain('Check whether progress');
    expect(result.stdout).toContain('Public example');
    expect(result.stdout).toContain('Hypothesis:');
  });

  it('shows the location and diagnostic in a terminal table', () => {
    const result = render(sample, '-', '--format', 'table');
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('src/main.ts:72');
    expect(result.stdout).toContain('never read');
  });

  it('escapes untrusted Markdown and does not invent a source location', () => {
    const input = JSON.stringify({
      schema: 'forgelab-case-v1', notes: ['missing annotation @team'],
      findings: [{ kind: 'ci', title: '<tag>', detail: '[click](https://example.org)' }],
    });
    const result = render(input, '-');
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('&lt;tag&gt;');
    expect(result.stdout).not.toContain('[click](');
    expect(result.stdout).not.toContain('@team');
    expect(result.stdout).not.toContain(':1');
    expect(result.stdout).toContain('missing annotation');
  });

  it.each([
    ['{', 'md', /JSON/],
    ['{"schema":"forgelab-case-v2"}', 'md', /forgelab-case-v1/],
    [sample, 'html', /md\|table/],
  ])('rejects invalid input or flags (case %#)', (input, format, message) => {
    const result = render(input, '-', '--format', format);
    expect(result.status).toBe(2);
    expect(result.stderr).toMatch(message);
    expect(result.stdout).toBe('');
  });
});
