import { diagnoseRun } from '../src/lib/ci-diagnostics.mjs';

// Two synthetic failing checks in one run. No commit SHA or live source links.
export function diagnoseDemo() {
  const api = 'https://api.github.com/repos/example/demo';
  const run = `${api}/actions/runs/1`;
  const types = `${api}/check-runs/1`;
  const tests = `${api}/check-runs/2`;
  const responses = new Map([
    [run, { status: 'completed', conclusion: 'failure' }],
    [`${run}/jobs`, { jobs: [
      { name: 'typecheck', conclusion: 'failure', check_run_url: types },
      { name: 'unit tests', conclusion: 'failure', check_run_url: tests },
    ] }],
    [`${types}/annotations`, [{
      annotation_level: 'failure', path: 'src/cart.ts', start_line: 12,
      message: "TS2322: Type 'string' is not assignable to type 'number'.",
    }]],
    [`${tests}/annotations`, [{
      annotation_level: 'failure', message: 'AssertionError: expected 3 items, received 2.',
    }]],
  ]);
  return diagnoseRun('https://github.com/example/demo/actions/runs/1', {
    request: async (url) => {
      const [path] = url.split('?');
      if (!responses.has(path)) throw new Error(`Missing demo fixture: ${path}`);
      return { ok: true, json: async () => responses.get(path) };
    },
  });
}
