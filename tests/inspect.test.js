import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

const run = 'https://github.com/example/project/actions/runs/123';
const api = 'https://api.github.com/repos/example/project';
const check = (id) => ({ name: 'job-' + id, conclusion: 'failure', check_run_url: api + '/check-runs/' + id });
const metadata = { head_sha: 'a'.repeat(40), run_attempt: 2, conclusion: 'failure' };
const annotations = [
  { annotation_level: 'failure', path: 'src/main.ts', start_line: 72, message: 'TS2322' },
  { annotation_level: 'failure', message: 'AssertionError' },
];

function cli(args, responses) {
  const script = `
    const responses = ${JSON.stringify(responses)};
    globalThis.fetch = async url => {
      console.error('GET', url);
      const { body, status, headers } = responses.shift();
      return Response.json(body, { status, headers });
    };
    await import('./bin/devstart.mjs');
  `;
  return spawnSync(process.execPath, ['--input-type=module', '--eval', script, 'forgelabs', ...args], {
    encoding: 'utf8', env: {},
  });
}

describe('inspect', () => {
  it('rejects an invalid run URL before fetching', () => {
    const result = cli(['inspect', 'https://example.com/actions/runs/123'], []);
    expect(result.status).toBe(2);
    expect(result.stderr).not.toContain('GET ');
    expect(result.stderr).toContain('https://github.com/');
  });

  it('uses the ci annotation path without downloading logs or inventing locations', () => {
    const responses = [
      { body: metadata }, { body: { jobs: [check(1), check(2)] } }, { body: annotations }, { body: [] },
    ];
    const result = cli(['inspect', run], responses);
    expect(result.status).toBe(0);
    expect(result.stderr.trim().split('\n')).toEqual([
      `GET ${api}/actions/runs/123`,
      `GET ${api}/actions/runs/123/attempts/2/jobs?per_page=100&page=1`,
      `GET ${api}/check-runs/1/annotations?per_page=100&page=1`,
      `GET ${api}/check-runs/2/annotations?per_page=100&page=1`,
    ]);
    expect(result.stdout).toBe(cli(['ci', run], responses).stdout);
    expect(result.stdout).toContain('job-1 · src/main.ts:72');
    expect(result.stdout).toContain('job-1 · sem linha confirmada');
    expect(result.stdout).toContain('job-2: sem anotação de falha disponível');
  });

  it.each([
    [429, { 'retry-after': '30' }, '30 segundos'],
    [403, { 'retry-after': '10' }, '10 segundos'],
    [403, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '2000000000' }, '2033-05-18T03:33:20.000Z'],
  ])('gives anonymous callers a safe next step on HTTP %s', (status, headers, wait) => {
    const result = cli(['inspect', run], [{ status, headers, body: { message: 'untrusted text' } }]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain(wait);
    expect(result.stderr).toContain('GH_TOKEN');
    expect(result.stderr).not.toContain('untrusted text');
  });

  it('keeps permission failures distinct from rate limits', () => {
    const result = cli(['inspect', run], [{ status: 403, body: { message: 'Resource not accessible' } }]);
    expect(result.status).toBe(2);
    expect(result.stderr).toBe(`GET ${api}/actions/runs/123\nGitHub API HTTP 403\n`);
  });

  it('keeps earlier evidence and stops fetching after a secondary limit', () => {
    const result = cli(['inspect', run, '--json', '--fail-on-error'], [
      { body: metadata }, { body: { jobs: [check(1), check(2), check(3)] } }, { body: annotations },
      { status: 403, body: { message: 'You have exceeded a secondary rate limit. Untrusted text' } },
    ]);
    expect(result.status).toBe(1);
    expect(result.stderr.match(/^GET /gm)).toHaveLength(4);
    expect(result.stderr).toContain('um minuto');
    expect(result.stderr).not.toContain('Untrusted text');
    const report = JSON.parse(result.stdout);
    expect(report.incomplete).toBe(true);
    expect(report.evidence).toHaveLength(2);
    expect(report.missing.map(row => row.job)).toEqual(['job-2', 'job-3']);
  });
});
