import { describe, expect, it } from 'vitest';
import { diagnoseRun } from '../src/lib/ci-diagnostics.mjs';
import { checkEvidence } from '../src/lib/workbench.mjs';

it('matches check owner and repository case-insensitively while preserving the requested path', async () => {
  const run = 'https://github.com/Example/Project/actions/runs/123/attempts/1';
  const responses = [
    { head_sha: 'a'.repeat(40), status: 'completed', conclusion: 'failure' },
    { jobs: [
      { name: 'verify', conclusion: 'failure', check_run_url: 'https://api.github.com/repos/example/project/check-runs/456' },
      { name: 'other', conclusion: 'failure', check_run_url: 'https://api.github.com/repos/example/another/check-runs/789' },
    ] },
    [{ annotation_level: 'failure', path: 'src/Main.ts', start_line: 72, message: 'Unused variable' }],
  ];
  const paths = [];
  const request = async (url) => {
    paths.push(url);
    return { ok: true, json: async () => responses.shift() };
  };
  const report = await diagnoseRun(run, { request });
  expect(paths).toHaveLength(3);
  expect(paths[2]).toBe('https://api.github.com/repos/Example/Project/check-runs/456/annotations?per_page=100&page=1');
  expect(report.evidence).toMatchObject([{ job: 'verify', path: 'src/Main.ts', line: 72, message: 'Unused variable' }]);
  expect(report.missing).toEqual([{ job: 'other', reason: 'no-check' }]);
});

it('keeps workflow directory annotations without inventing a file location', async () => {
  const workflow = '.github/workflows/pages.yml';
  const sha = 'a'.repeat(40);
  const responses = [
    { head_sha: sha, path: workflow, conclusion: 'failure' },
    { jobs: [{ name: 'deploy', conclusion: 'failure', check_run_url: 'https://api.github.com/repos/example/project/check-runs/456' }] },
    ['.github', '.github/workflows', workflow, '.github/work'].map((path) => ({
      annotation_level: 'failure', path, start_line: 20, end_line: 27, message: 'Deployment failed',
    })),
  ];
  const request = async () => ({ ok: true, json: async () => responses.shift() });
  const report = await diagnoseRun('https://github.com/example/project/actions/runs/123', { request });
  expect(report.missing).toEqual([]);
  expect(report.evidence).toHaveLength(4);
  for (const row of report.evidence.slice(0, 2)) {
    expect(row).toMatchObject({ job: 'deploy', message: 'Deployment failed', line: null, endLine: null, source: null });
  }
  expect(report.evidence.map(row => row.path)).toEqual(['.github', '.github/workflows', workflow, '.github/work']);
  for (const row of report.evidence.slice(2)) {
    expect(row.source).toBe(`https://github.com/example/project/blob/${sha}/${row.path}#L20-L27`);
  }
});

describe('failed job without check annotations', () => {
  it('retains the actual failed step and job link without guessing a source location', async () => {
    const run = 'https://github.com/example/project/actions/runs/123';
    const responses = [
      { head_sha: 'a'.repeat(40), run_attempt: 1, status: 'completed', conclusion: 'failure' },
      { jobs: [{ id: 456, name: 'test', conclusion: 'failure', check_run_url: 'https://api.github.com/repos/example/project/check-runs/456', steps: [{ name: 'Run npm test', conclusion: 'failure' }] }] },
      [],
    ];
    const paths = [];
    const request = async (url) => {
      paths.push(url);
      return { ok: true, json: async () => responses.shift() };
    };
    const report = await diagnoseRun(run, { request });
    const caseEvidence = checkEvidence(report, 'en');
    expect(paths).toHaveLength(3);
    expect(caseEvidence.findings).toEqual([]);
    expect(caseEvidence.notes.join(' ')).toContain('Run npm test');
    expect(caseEvidence.notes.join(' ')).toContain(`${run}/job/456`);
    expect(caseEvidence.notes.join(' ')).toContain('configure CI to publish file and line annotations');
  });
});
